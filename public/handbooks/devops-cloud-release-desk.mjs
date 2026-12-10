// Release Desk deployment lab. Run locally with Node.js 22 or later.
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function createReleaseDesk({ version = 'local', startupDelayMs = 0, now = Date.now } = {}) {
  const readyAt = now() + startupDelayMs
  let draining = false

  function send(response, status, body, headers = {}) {
    response.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    })
    response.end(JSON.stringify(body))
  }

  const server = createServer((request, response) => {
    if (request.method !== 'GET') {
      return send(response, 405, { error: 'method_not_allowed' }, { Allow: 'GET' })
    }

    const path = request.url.split('?')[0]
    const ready = !draining && now() >= readyAt

    if (path === '/healthz') return send(response, 200, { status: 'alive' })
    if (path === '/readyz') {
      return send(response, ready ? 200 : 503, { status: ready ? 'ready' : 'unavailable' })
    }
    if (path === '/') {
      return ready
        ? send(response, 200, { service: 'release-desk', version })
        : send(response, 503, { error: 'unavailable' })
    }
    return send(response, 404, { error: 'not_found' })
  })

  return {
    server,
    beginDrain() { draining = true },
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8080)
  const host = process.env.HOST ?? '127.0.0.1'
  const version = process.env.RELEASE_VERSION ?? 'local'
  const startupDelayMs = Number(process.env.STARTUP_DELAY_MS ?? 0)

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535.')
  }
  if (!Number.isInteger(startupDelayMs) || startupDelayMs < 0) {
    throw new Error('STARTUP_DELAY_MS must be a nonnegative integer.')
  }

  const { server, beginDrain } = createReleaseDesk({ version, startupDelayMs })
  server.listen(port, host, () => {
    console.log(JSON.stringify({ event: 'listening', host, port, version }))
  })

  let shuttingDown = false
  function shutdown(signal) {
    if (shuttingDown) return
    shuttingDown = true
    beginDrain()
    console.log(JSON.stringify({ event: 'draining', signal, version }))
    const deadline = setTimeout(() => server.closeAllConnections(), 9000)
    deadline.unref()
    server.close((error) => {
      clearTimeout(deadline)
      if (error) process.exitCode = 1
    })
  }

  process.once('SIGTERM', () => shutdown('SIGTERM'))
  process.once('SIGINT', () => shutdown('SIGINT'))
}
