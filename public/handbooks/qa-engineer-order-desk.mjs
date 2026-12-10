// Order Desk QA fixture. Run with Node.js 22+ and open http://127.0.0.1:4175.
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const page = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Order Desk QA Lab</title>
<style>
  body { margin: 32px auto; padding: 0 16px; max-width: 38rem; color: #24222b; font: 1rem/1.5 system-ui, sans-serif; }
  form, li { padding: 12px 0; }
  label, small { display: block; }
  button, input { font: inherit; padding: 8px; }
  button { cursor: pointer; }
  :focus-visible { outline: 3px solid #2854a1; outline-offset: 3px; }
  #error { color: #8d281b; }
</style>
<main>
  <h1>Order Desk</h1>
  <p>Practice placing and canceling orders. Each item costs USD 12.50.</p>
  <form id="order-form">
    <label for="quantity">Quantity</label>
    <small id="quantity-help">Enter a whole number from 1 to 5.</small>
    <input id="quantity" name="quantity" type="number" min="1" max="5" step="1" required aria-describedby="quantity-help">
    <button type="submit">Place order</button>
  </form>
  <p role="status" id="status"></p>
  <p role="alert" id="error"></p>
  <h2>Orders</h2>
  <ul aria-label="Orders" id="orders"></ul>
</main>
<script>
  const form = document.querySelector('#order-form')
  const quantityInput = document.querySelector('#quantity')
  const submit = form.querySelector('button')
  const list = document.querySelector('#orders')
  const statusMessage = document.querySelector('#status')
  const errorMessage = document.querySelector('#error')
  let pendingSubmission

  async function request(path, options) {
    const response = await fetch(path, options)
    const result = await response.json()
    if (!response.ok) throw new Error(result.error.message)
    return result
  }

  async function refresh() {
    const { orders } = await request('/api/orders')
    const items = orders.map((order) => {
      const item = document.createElement('li')
      const price = 'USD ' + (order.totalCents / 100).toFixed(2)
      item.textContent = order.id + ' · ' + order.quantity + ' items · ' + price + ' · ' + order.status + ' '
      if (order.status === 'placed') {
        const cancel = document.createElement('button')
        cancel.type = 'button'
        cancel.textContent = 'Cancel ' + order.id
        cancel.addEventListener('click', async () => {
          cancel.disabled = true
          errorMessage.textContent = ''
          try {
            await request('/api/orders/' + order.id + '/cancel', { method: 'POST' })
            await refresh()
            quantityInput.focus()
            statusMessage.textContent = 'Canceled ' + order.id
          } catch (error) {
            errorMessage.textContent = error.message
            cancel.disabled = false
          }
        })
        item.append(cancel)
      }
      return item
    })
    list.replaceChildren(...items)
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (submit.disabled) return
    const quantity = quantityInput.valueAsNumber
    if (pendingSubmission?.quantity !== quantity) {
      pendingSubmission = { quantity, key: crypto.randomUUID() }
    }
    submit.disabled = true
    statusMessage.textContent = ''
    errorMessage.textContent = ''
    try {
      const order = await request('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': pendingSubmission.key },
        body: JSON.stringify({ quantity }),
      })
      await refresh()
      statusMessage.textContent = 'Placed ' + order.id
      pendingSubmission = undefined
      form.reset()
    } catch (error) {
      errorMessage.textContent = error.message
    } finally {
      submit.disabled = false
    }
  })

  refresh().catch((error) => { errorMessage.textContent = error.message })
</script>
</html>`

function json(response, status, body, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
  response.end(JSON.stringify(body))
}

function sendError(response, status, code, message) {
  json(response, status, { error: { code, message } })
}

async function readJson(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size <= 4096) chunks.push(chunk)
  }
  return size <= 4096 ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : undefined
}

export function createOrderDesk() {
  const orders = new Map()
  const submissions = new Map()

  async function placeOrder(request, response) {
    const mediaType = request.headers['content-type']?.split(';')[0].trim().toLowerCase()
    if (mediaType !== 'application/json') {
      return sendError(response, 415, 'unsupported_media_type', 'Send a JSON request.')
    }
    const key = request.headers['idempotency-key']?.trim()
    if (!key) return sendError(response, 400, 'missing_key', 'Provide an idempotency key.')

    const input = await readJson(request).catch(() => undefined)
    const quantity = input?.quantity
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) {
      return sendError(response, 400, 'invalid_quantity', 'Enter a whole number from 1 to 5.')
    }

    const existing = orders.get(submissions.get(key))
    if (existing) {
      if (existing.quantity !== quantity) {
        return sendError(response, 409, 'key_conflict', 'This submission key belongs to a different quantity.')
      }
      return json(response, 200, existing)
    }

    const id = 'ORD-' + (orders.size + 1)
    const order = { id, quantity, totalCents: quantity * 1250, status: 'placed' }
    orders.set(id, order)
    submissions.set(key, id)
    json(response, 201, order, { Location: '/api/orders/' + id })
  }

  return createServer(async (request, response) => {
    const path = request.url.split('?')[0]
    const isGet = request.method === 'GET'
    if (isGet && path === '/') {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      return response.end(page)
    }
    if (path === '/api/orders') {
      if (isGet) return json(response, 200, { orders: [...orders.values()] })
      if (request.method === 'POST') return placeOrder(request, response)
    }

    const match = path.match(/^\/api\/orders\/(ORD-\d+)(\/cancel)?$/)
    if (match) {
      const [, id, action] = match
      const order = orders.get(id)
      if (order && isGet && !action) return json(response, 200, order)
      if (order && request.method === 'POST' && action) {
        order.status = 'canceled'
        return json(response, 200, order)
      }
    }
    return sendError(response, 404, 'not_found', 'The requested resource was not found.')
  })
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createOrderDesk().listen(4175, '127.0.0.1', () => {
    console.log('Order Desk is ready at http://127.0.0.1:4175')
  })
}
