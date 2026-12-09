import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { MongoClient } from 'mongodb'

function openMongo(uri, databaseName, username, password) {
  const connection = new URL(uri)
  connection.username = username
  connection.password = password
  const client = new MongoClient(connection.toString(), { maxPoolSize: 4, serverSelectionTimeoutMS: 5000 })
  const collection = client.db(databaseName).collection('progress_profiles')

  return client.connect().then(() => ({
    async find(code) {
      return collection.findOne({ code }, { projection: { _id: 0, name: 1, summary: 1 } })
    },
    async publish({ code, ownerHash, name, summary, revision }) {
      const result = await collection.updateOne(
        { code, ownerHash, revision: { $lt: revision } },
        { $set: { name, summary, revision }, $setOnInsert: { code, ownerHash } },
        { upsert: true },
      ).catch(async (error) => {
        if (error.code !== 11000) throw error
        return null
      })

      if (result) return true
      return Boolean(await collection.findOne({ code, ownerHash }, { projection: { _id: 1 } }))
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
