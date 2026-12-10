// Service Desk API lab for Node.js 22.14 or later. Binds to loopback when started directly.
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

function send(response, status, body, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  })
  response.end(JSON.stringify(body))
}

async function readJson(request) {
  const media = request.headers['content-type']?.split(';')[0].trim().toLowerCase()
  if (media !== 'application/json') throw new ApiError(415, 'expected_json', 'Send a JSON request.')
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size <= 4096) chunks.push(chunk)
  }
  if (size > 4096) throw new ApiError(413, 'body_too_large', 'The limit is 4096 bytes.')
  let value
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new ApiError(400, 'invalid_json', 'Send valid JSON.')
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'invalid_body', 'Send a JSON object.')
  }
  return value
}

function integer(value, min, max) {
  const result = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN
  if (!Number.isSafeInteger(result) || result < min || result > max) {
    throw new ApiError(400, 'invalid_number', 'Use a whole number in the documented range.')
  }
  return result
}

export function createServiceDesk({ databasePath = ':memory:' } = {}) {
  const db = new DatabaseSync(databasePath)
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 2000;
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
      version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
    );
    CREATE TABLE IF NOT EXISTS ticket_creations (
      idempotency_key TEXT PRIMARY KEY NOT NULL,
      ticket_id INTEGER NOT NULL UNIQUE REFERENCES tickets(id),
      title TEXT NOT NULL
    );
  `)
  const find = db.prepare('SELECT id, title, status, version FROM tickets WHERE id = ?')
  const page = db.prepare('SELECT id, title, status, version FROM tickets WHERE id > ? ORDER BY id LIMIT ?')
  const existing = db.prepare('SELECT ticket_id, title FROM ticket_creations WHERE idempotency_key = ?')
  const add = db.prepare('INSERT INTO tickets (title) VALUES (?)')
  const remember = db.prepare('INSERT INTO ticket_creations VALUES (?, ?, ?)')
  const closeTicket = db.prepare(`
    UPDATE tickets SET status = 'closed', version = version + 1
    WHERE id = ? AND version = ? AND status = 'open'
    RETURNING id, title, status, version
  `)

  function createTicket(title, key) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const previous = existing.get(key)
      if (previous && previous.title !== title) {
        throw new ApiError(409, 'key_conflict', 'This key belongs to another ticket request.')
      }
      const id = previous ? previous.ticket_id : add.run(title).lastInsertRowid
      if (!previous) remember.run(key, id, title)
      const ticket = find.get(id)
      db.exec('COMMIT')
      return { ticket, replay: Boolean(previous) }
    } catch (problem) {
      db.exec('ROLLBACK')
      throw problem
    }
  }

  const server = createServer({ requestTimeout: 15_000, headersTimeout: 5000 }, async (request, response) => {
    try {
      const url = new URL(request.url, 'http://127.0.0.1')
      if (url.pathname === '/healthz' && request.method === 'GET') {
        return send(response, 200, { status: 'ok' })
      }
      if (url.pathname === '/tickets' && request.method === 'GET') {
        const after = integer(url.searchParams.get('after') ?? '0', 0, Number.MAX_SAFE_INTEGER)
        const limit = integer(url.searchParams.get('limit') ?? '20', 1, 50)
        const tickets = page.all(after, limit + 1)
        const hasMore = tickets.length > limit
        if (hasMore) tickets.pop()
        return send(response, 200, { tickets, nextAfter: hasMore ? tickets.at(-1).id : null })
      }
      if (url.pathname === '/tickets' && request.method === 'POST') {
        const key = request.headers['idempotency-key']?.trim()
        if (!key || key.length > 100) throw new ApiError(400, 'invalid_key', 'Provide an idempotency key of 1 to 100 characters.')
        const { title: candidate } = await readJson(request)
        const title = typeof candidate === 'string' ? candidate.trim() : ''
        if (!title || title.length > 120) throw new ApiError(400, 'invalid_title', 'Enter a title of 1 to 120 characters.')
        const { ticket, replay } = createTicket(title, key)
        return send(response, replay ? 200 : 201, ticket, { Location: '/tickets/' + ticket.id })
      }
      const match = url.pathname.match(/^\/tickets\/([1-9]\d*)$/)
      if (match && ['GET', 'PATCH'].includes(request.method)) {
        const id = integer(match[1], 1, Number.MAX_SAFE_INTEGER)
        if (request.method === 'GET') {
          const ticket = find.get(id)
          if (!ticket) throw new ApiError(404, 'not_found', 'Ticket not found.')
          return send(response, 200, ticket)
        }
        const { status, version } = await readJson(request)
        if (status !== 'closed' || !Number.isSafeInteger(version) || version < 1) {
          throw new ApiError(400, 'invalid_update', 'Provide status closed and the current ticket version.')
        }
        const ticket = closeTicket.get(id, version)
        if (ticket) return send(response, 200, ticket)
        const current = find.get(id)
        if (!current) throw new ApiError(404, 'not_found', 'Ticket not found.')
        if (current.version !== version) throw new ApiError(409, 'stale_version', 'Reload the ticket and check its state.')
        throw new ApiError(409, 'invalid_transition', 'Only an open ticket can be closed.')
      }
      throw new ApiError(404, 'not_found', 'Resource not found.')
    } catch (problem) {
      if (problem instanceof ApiError) {
        return send(response, problem.status, { error: { code: problem.code, message: problem.message } })
      }
      console.error(problem)
      send(response, 500, { error: { code: 'server_error', message: 'The request could not be completed.' } })
    }
  })
  server.once('close', () => db.close())
  return server
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = integer(process.env.PORT ?? '4185', 1, 65535)
  const server = createServiceDesk({ databasePath: process.env.TICKET_DB ?? 'service-desk.db' })
  server.listen(port, '127.0.0.1', () => console.log('Service Desk API at http://127.0.0.1:' + port))
  process.once('SIGTERM', () => server.close())
  process.once('SIGINT', () => server.close())
}
