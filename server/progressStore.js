import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { MongoClient } from 'mongodb'

function openMongo(uri, databaseName, username, password) {
  const options = { maxPoolSize: 4, serverSelectionTimeoutMS: 5000 }
  if (username && password) options.auth = { username, password }
  const client = new MongoClient(uri, options)
  const database = client.db(databaseName)
  const collection = database.collection('progress_profiles')
  const feedback = database.collection('study_feedback')

  async function findProfile(code) {
    const profile = await collection.findOne({ _id: code })
    if (profile) return profile

    // Older profiles used generated IDs. Keep the first owner's latest saved revision.
    const first = await collection.findOne({ code }, { sort: { _id: 1 } })
    if (!first || first._id === code) return first

    return collection.findOne(
      { code, ownerHash: first.ownerHash },
      { sort: { revision: -1, _id: 1 } },
    )
  }

  return client.connect().then(() => ({
    async find(code) {
      const profile = await findProfile(code)
      return profile && { name: profile.name, summary: profile.summary }
    },
    async publish({ code, ownerHash, name, summary, revision, allowCreate }) {
      let profile = await findProfile(code)
      if (!profile) {
        if (!allowCreate) return 'missing'
        try {
          await collection.insertOne({ _id: code, code, ownerHash, name, summary, revision })
          return 'saved'
        } catch (error) {
          if (error.code !== 11000) throw error
          profile = await findProfile(code)
          if (!profile) throw error
        }
      }

      if (profile.ownerHash !== ownerHash) return 'conflict'
      if (profile.revision < revision) {
        await collection.updateOne(
          { _id: profile._id, ownerHash, revision: { $lt: revision } },
          { $set: { name, summary, revision } },
        )
      }
      return 'saved'
    },
    async listFeedback(limit) {
      return feedback.find().sort({ postedAt: -1, _id: -1 }).limit(limit).toArray()
    },
    async saveFeedback(post) {
      try {
        await feedback.insertOne(post)
        return post
      } catch (error) {
        if (error.code !== 11000) throw error
        const saved = await feedback.findOne({ _id: post._id })
        if (!saved) throw error
        return saved
      }
    },
  })).catch(async (error) => {
    await client.close()
    throw error
  })
}

async function openLocal(databaseFile) {
  const { DatabaseSync } = await import('node:sqlite')
  mkdirSync(dirname(databaseFile), { recursive: true })
  const database = new DatabaseSync(databaseFile)
  database.exec('PRAGMA busy_timeout = 5000')
  database.exec('CREATE TABLE IF NOT EXISTS studydesk_progress (code TEXT PRIMARY KEY, owner_hash TEXT NOT NULL, name TEXT NOT NULL, summary TEXT NOT NULL, revision INTEGER NOT NULL)')
  database.exec('CREATE TABLE IF NOT EXISTS studydesk_feedback (id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, message TEXT NOT NULL, posted_at TEXT NOT NULL)')
  const find = database.prepare('SELECT name, summary FROM studydesk_progress WHERE code = ?')
  const publish = database.prepare('INSERT INTO studydesk_progress (code, owner_hash, name, summary, revision) VALUES (?, ?, ?, ?, ?) ON CONFLICT(code) DO UPDATE SET name=excluded.name, summary=excluded.summary, revision=excluded.revision WHERE studydesk_progress.owner_hash=excluded.owner_hash AND studydesk_progress.revision < excluded.revision')
  const findOwner = database.prepare('SELECT owner_hash FROM studydesk_progress WHERE code = ?')
  const update = database.prepare('UPDATE studydesk_progress SET name = ?, summary = ?, revision = ? WHERE code = ? AND owner_hash = ? AND revision < ?')
  const feedbackFields = 'id AS _id, name, category, message, posted_at AS postedAt'
  const latestFeedback = database.prepare('SELECT ' + feedbackFields + ' FROM studydesk_feedback ORDER BY posted_at DESC, id DESC LIMIT ?')
  const findFeedback = database.prepare('SELECT ' + feedbackFields + ' FROM studydesk_feedback WHERE id = ?')
  const saveFeedback = database.prepare('INSERT INTO studydesk_feedback (id, name, category, message, posted_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')

  return {
    // Keep the database alive for the lifetime of its prepared statements.
    database,
    async find(code) {
      const row = find.get(code)
      return row && { name: row.name, summary: JSON.parse(row.summary) }
    },
    async publish({ code, ownerHash, name, summary, revision, allowCreate }) {
      const totals = JSON.stringify(summary)
      if (allowCreate) {
        publish.run(code, ownerHash, name, totals, revision)
        return findOwner.get(code)?.owner_hash === ownerHash ? 'saved' : 'conflict'
      }

      const profile = findOwner.get(code)
      if (!profile) return 'missing'
      if (profile.owner_hash !== ownerHash) return 'conflict'
      update.run(name, totals, revision, code, ownerHash, revision)
      return 'saved'
    },
    async listFeedback(limit) {
      return latestFeedback.all(limit)
    },
    async saveFeedback({ _id, name, category, message, postedAt }) {
      saveFeedback.run(_id, name, category, message, postedAt)
      return findFeedback.get(_id)
    },
  }
}

export function createProgressStore({
  mongoUri,
  mongoDatabase = 'StudyPlanner',
  mongoUsername,
  mongoPassword,
  databaseFile = resolve('.study-data/progress.sqlite'),
  requireMongo = false,
}) {
  let opening

  function getStore() {
    if (requireMongo && (!mongoUri || !mongoUsername || !mongoPassword)) {
      throw new Error('MongoDB is not configured')
    }
    opening ??= (mongoUri
      ? openMongo(mongoUri, mongoDatabase, mongoUsername, mongoPassword)
      : openLocal(databaseFile)).catch((error) => {
      opening = undefined
      throw error
    })
    return opening
  }

  return {
    async find(code) {
      return (await getStore()).find(code)
    },
    async publish(profile) {
      return (await getStore()).publish(profile)
    },
    async listFeedback(limit) {
      return (await getStore()).listFeedback(limit)
    },
    async saveFeedback(post) {
      return (await getStore()).saveFeedback(post)
    },
  }
}
