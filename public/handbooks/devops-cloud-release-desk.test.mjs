import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import { createReleaseDesk } from './devops-cloud-release-desk.mjs'

async function startReleaseDesk(t, config) {
  const { server, beginDrain } = createReleaseDesk(config)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  }))
  const base = 'http://127.0.0.1:' + server.address().port
  return {
    request: (path, options) => fetch(base + path, { signal: AbortSignal.timeout(5000), ...options }),
    beginDrain,
  }
}

test('a ready deployment exposes its configured release version', async (t) => {
  const { request } = await startReleaseDesk(t, { version: 'v1' })
  const response = await request('/')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { service: 'release-desk', version: 'v1' })
})

test('startup keeps the service alive while readiness waits', async (t) => {
  let clock = 10_000
  const { request } = await startReleaseDesk(t, { startupDelayMs: 5000, now: () => clock })

  const health = await request('/healthz')
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { status: 'alive' })
  const waiting = await request('/readyz')
  assert.equal(waiting.status, 503)
  assert.deepEqual(await waiting.json(), { status: 'unavailable' })
  assert.equal((await request('/')).status, 503)

  clock += 5000
  const readiness = await request('/readyz')
  assert.equal(readiness.status, 200)
  assert.deepEqual(await readiness.json(), { status: 'ready' })
})

test('draining rejects new traffic while liveness stays healthy', async (t) => {
  const { request, beginDrain } = await startReleaseDesk(t, { version: 'v2' })
  assert.equal((await request('/readyz')).status, 200)
  beginDrain()
  assert.equal((await request('/readyz')).status, 503)
  assert.equal((await request('/healthz')).status, 200)
  const traffic = await request('/')
  assert.equal(traffic.status, 503)
  assert.deepEqual(await traffic.json(), { error: 'unavailable' })
})

test('revisions can be compared without sharing configuration', async (t) => {
  const oldRelease = await startReleaseDesk(t, { version: 'v1' })
  const newRelease = await startReleaseDesk(t, { version: 'v2' })
  assert.equal((await (await oldRelease.request('/')).json()).version, 'v1')
  assert.equal((await (await newRelease.request('/')).json()).version, 'v2')
})

test('unknown paths and unsupported methods have explicit responses', async (t) => {
  const { request } = await startReleaseDesk(t)
  const missing = await request('/unknown')
  assert.equal(missing.status, 404)
  assert.deepEqual(await missing.json(), { error: 'not_found' })
  const unsupported = await request('/', { method: 'POST' })
  assert.equal(unsupported.status, 405)
  assert.equal(unsupported.headers.get('allow'), 'GET')
})
