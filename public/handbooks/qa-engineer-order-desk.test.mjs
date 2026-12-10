import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import { createOrderDesk } from './qa-engineer-order-desk.mjs'

async function startFixture(t) {
  const server = createOrderDesk()
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  }))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  return (path, options) => fetch(base + path, { signal: AbortSignal.timeout(5000), ...options })
}

function place(api, quantity, key) {
  return api('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ quantity }),
  })
}

for (const [quantity, status, cents] of [
  [0, 400], [1, 201, 1250], [2, 201, 2500], [4, 201, 5000],
  [5, 201, 6250], [6, 400], [2.5, 400], ['2', 400], [undefined, 400],
]) {
  test(`quantity ${JSON.stringify(quantity)} returns ${status}`, async (t) => {
    const api = await startFixture(t)
    const response = await place(api, quantity, 'quantity-test')
    assert.equal(response.status, status)
    const body = await response.json()
    const list = await (await api('/api/orders')).json()

    if (status === 201) {
      assert.equal(response.headers.get('location'), '/api/orders/' + body.id)
      assert.deepEqual(body, { id: 'ORD-1', quantity, totalCents: cents, status: 'placed' })
      assert.deepEqual(list.orders, [body])
    } else {
      assert.equal(body.error.code, 'invalid_quantity')
      assert.deepEqual(list.orders, [])
    }
  })
}

test('concurrent identical retries create a single order and preserve its identity', async (t) => {
  const api = await startFixture(t)
  const results = await Promise.all([place(api, 2, 'retry-key'), place(api, 2, 'retry-key')])
  assert.deepEqual(results.map((response) => response.status).sort(), [200, 201])
  const [first, replay] = await Promise.all(results.map((response) => response.json()))
  assert.deepEqual(replay, first)
  const conflict = await place(api, 3, 'retry-key')
  assert.equal(conflict.status, 409)
  assert.equal((await conflict.json()).error.code, 'key_conflict')
  assert.deepEqual(await (await api('/api/orders')).json(), { orders: [first] })
})

test('cancel changes order status and repeating it keeps the same state', async (t) => {
  const api = await startFixture(t)
  const created = await (await place(api, 2, 'cancel-key')).json()
  const path = '/api/orders/' + created.id
  const expected = { ...created, status: 'canceled' }

  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await api(path + '/cancel', { method: 'POST' })
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), expected)
  }
  assert.deepEqual(await (await api(path)).json(), expected)
  const missing = await api('/api/orders/ORD-999/cancel', { method: 'POST' })
  assert.equal(missing.status, 404)
  assert.equal((await missing.json()).error.code, 'not_found')
  assert.deepEqual(await (await api('/api/orders')).json(), { orders: [expected] })
})

test('the browser lab serves a labeled order form and status region', async (t) => {
  const api = await startFixture(t)
  const response = await api('/')
  assert.equal(response.status, 200)
  const html = await response.text()
  assert.match(html, /<label for="quantity">Quantity<\/label>/)
  assert.match(html, /<button type="submit">Place order<\/button>/)
  assert.match(html, /role="status"/)
})
