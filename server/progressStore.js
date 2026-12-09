import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import pg from 'pg'

const schema = `
  CREATE TABLE IF NOT EXISTS studydesk_progress (
    code TEXT PRIMARY KEY,
    owner_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    summary TEXT NOT NULL,
    revision BIGINT NOT NULL
  )
`

const save = `
  INSERT INTO studydesk_progress (code, owner_hash, name, summary, revision)
  VALUES ($1, $2, $3, $4, $5)
  ON CONFLICT (code) DO UPDATE SET
    name = excluded.name, summary = excluded.summary, revision = excluded.revision
  WHERE studydesk_progress.owner_hash = excluded.owner_hash
    AND studydesk_progress.revision < excluded.revision
  RETURNING code
`

async function openStore(databaseUrl, databaseFile) {
  if (databaseUrl) {
    const pool = new pg.Pool({ connectionString: databaseUrl, max: 4, connectionTimeoutMillis: 5000 })
    pool.on('error', () => console.error('StudyDesk progress database lost an idle connection.'))
    try {
      await pool.query(schema)
    } catch (error) {
      await pool.end()
      throw error
    }
    return async (sql, args) => (await pool.query(sql, args)).rows[0]
  }

  const { DatabaseSync } = await import('node:sqlite')
  mkdirSync(dirname(databaseFile), { recursive: true })
  const database = new DatabaseSync(databaseFile)
  database.exec('PRAGMA busy_timeout = 5000')
  database.exec(schema)
  return (sql, args) => database.prepare(sql).get(Object.fromEntries(
    args.map((value, index) => ['$' + (index + 1), value]),
  ))
}

export function createProgressStore({ databaseUrl, databaseFile = resolve('.study-data/progress.sqlite'), requireDatabase }) {
  let opening

  async function query(sql, args) {
    if (requireDatabase && !databaseUrl) throw new Error('Progress database is not configured')
    opening ??= openStore(databaseUrl, databaseFile).catch((error) => {
      opening = undefined
      throw error
    })
    return (await opening)(sql, args)
  }

  return {
    async find(code) {
      const row = await query('SELECT name, summary FROM studydesk_progress WHERE code = $1', [code])
      return row && { name: row.name, summary: JSON.parse(row.summary) }
    },
    async publish({ code, ownerHash, name, summary, revision }) {
      const saved = await query(save, [code, ownerHash, name, JSON.stringify(summary), revision])
      if (saved) return true
      // The same browser may retry a request that was already applied.
      return Boolean(await query('SELECT code FROM studydesk_progress WHERE code = $1 AND owner_hash = $2', [code, ownerHash]))
    },
  }
}
