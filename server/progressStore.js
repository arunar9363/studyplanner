import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { MongoClient } from 'mongodb'

function openMongo(uri, databaseName, username, password) {
  const options = { maxPoolSize: 4, serverSelectionTimeoutMS: 5000 }
  if (username && password) options.auth = { username, password }
  const client = new MongoClient(uri, options)
  const collection = client.db(databaseName).collection('progress_profiles')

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
    async publish({ code, ownerHash, name, summary, revision }) {
      let profile = await findProfile(code)
      if (!profile) {
        try {
          await collection.insertOne({ _id: code, code, ownerHash, name, summary, revision })
          return true
        } catch (error) {
          if (error.code !== 11000) throw error
          profile = await findProfile(code)
          if (!profile) throw error
        }
      }

      if (profile.ownerHash !== ownerHash) return false
      if (profile.revision < revision) {
        await collection.updateOne(
          { _id: profile._id, ownerHash, revision: { $lt: revision } },
          { $set: { name, summary, revision } },
        )
      }
      return true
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
  const find = database.prepare('SELECT name, summary FROM studydesk_progress WHERE code = ?')
  const publish = database.prepare('INSERT INTO studydesk_progress (code, owner_hash, name, summary, revision) VALUES (?, ?, ?, ?, ?) ON CONFLICT(code) DO UPDATE SET name=excluded.name, summary=excluded.summary, revision=excluded.revision WHERE studydesk_progress.owner_hash=excluded.owner_hash AND studydesk_progress.revision < excluded.revision')
  const owned = database.prepare('SELECT code FROM studydesk_progress WHERE code = ? AND owner_hash = ?')

  return {
    // Keep the database alive for the lifetime of its prepared statements.
    database,
    async find(code) {
      const row = find.get(code)
      return row && { name: row.name, summary: JSON.parse(row.summary) }
    },
    async publish({ code, ownerHash, name, summary, revision }) {
      try {
        publish.run(code, ownerHash, name, JSON.stringify(summary), revision)
      } catch (error) {
        if (error.code === 'ERR_SQLITE_CONSTRAINT_PRIMARYKEY') return false
        throw error
      }
      return Boolean(owned.get(code, ownerHash))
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
  }
}
