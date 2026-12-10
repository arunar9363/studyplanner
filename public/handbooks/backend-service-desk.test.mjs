import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createServiceDesk } from './backend-service-desk.mjs'

async function start(t, config) {
  const server = createServiceDesk(config).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  const close = () => new Promise((resolve, reject) => {
    if (!server.listening) return resolve()
    server.close((problem) => problem ? reject(problem) : resolve())
  })
  t.after(close)
  return { call: (path, options) => fetch(base + path, { signal: AbortSignal.timeout(5000), ...options }), close }
}

function create(call, title, key) {
  return call('/tickets', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ title }),
  })
}

function closeTicket(call, id, version) {
  return call('/tickets/' + id, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'closed', version }),
  })
}

test('creates a normalized ticket and reads it through Location', async (t) => {
  const { call } = await start(t)
  const response = await create(call, ' Printer offline ', 'case-a')
  assert.equal(response.status, 201)
  assert.equal(response.headers.get('location'), '/tickets/1')
  const ticket = await response.json()
  assert.deepEqual(ticket, { id: 1, title: 'Printer offline', status: 'open', version: 1 })
  assert.deepEqual(await (await call('/tickets/1')).json(), ticket)
})

test('concurrent retries use one identity and reject conflicting input', async (t) => {
  const { call } = await start(t)
  const responses = await Promise.all([create(call, 'Printer offline', 'repeat'), create(call, 'Printer offline', 'repeat')])
  assert.deepEqual(responses.map((response) => response.status).sort(), [200, 201])
  const [first, second] = await Promise.all(responses.map((response) => response.json()))
  assert.deepEqual(first, second)
  const conflict = await create(call, 'Another issue', 'repeat')
  assert.equal(conflict.status, 409)
  assert.equal((await conflict.json()).error.code, 'key_conflict')
  assert.deepEqual((await (await call('/tickets')).json()).tickets, [first])
})

test('closing a ticket advances its version and rejects stale writes', async (t) => {
  const { call } = await start(t)
  const placed = await (await create(call, 'Printer offline', 'case-a')).json()
  const result = await closeTicket(call, placed.id, 1)
  assert.equal(result.status, 200)
  const closed = await result.json()
  assert.deepEqual(closed, { ...placed, status: 'closed', version: 2 })
  const stale = await closeTicket(call, placed.id, 1)
  assert.equal(stale.status, 409)
  assert.equal((await stale.json()).error.code, 'stale_version')
  assert.deepEqual(await (await call('/tickets/1')).json(), closed)
})

test('pagination has bounded size and resumes after the last ID', async (t) => {
  const { call } = await start(t)
  for (const [index, title] of ['First', 'Second', 'Third'].entries()) {
    assert.equal((await create(call, title, 'key-' + index)).status, 201)
  }
  const first = await (await call('/tickets?limit=2')).json()
  assert.deepEqual(first.tickets.map((ticket) => ticket.id), [1, 2])
  assert.equal(first.nextAfter, 2)
  const second = await (await call('/tickets?limit=2&after=' + first.nextAfter)).json()
  assert.deepEqual(second.tickets.map((ticket) => ticket.id), [3])
  assert.equal(second.nextAfter, null)
  assert.equal((await call('/tickets?limit=51')).status, 400)
})

test('bad input and missing resources produce safe errors and no insertion', async (t) => {
  const { call } = await start(t)
  const invalid = await create(call, '   ', 'case-a')
  assert.equal(invalid.status, 400)
  assert.equal((await invalid.json()).error.code, 'invalid_title')
  const malformed = await call('/tickets', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'malformed' }, body: '{',
  })
  assert.equal(malformed.status, 400)
  assert.equal((await malformed.json()).error.code, 'invalid_json')
  assert.equal((await call('/tickets/999')).status, 404)
  assert.deepEqual((await (await call('/tickets')).json()).tickets, [])
})

test('a file-backed restart keeps tickets and idempotency keys', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'service-desk-'))
  try {
    const databasePath = join(directory, 'lab.db')
    const first = await start(t, { databasePath })
    const created = await (await create(first.call, 'Persistent ticket', 'keep')).json()
    await first.close()
    const second = await start(t, { databasePath })
    try {
      const replay = await create(second.call, 'Persistent ticket', 'keep')
      assert.equal(replay.status, 200)
      assert.deepEqual(await replay.json(), created)
    } finally {
      await second.close()
    }
  } finally {
    await rm(join(directory, 'lab.db'), { force: true })
    await rmdir(directory)
  }
})
