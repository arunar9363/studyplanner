import { createHash } from 'node:crypto'
import { createProgressStore } from './progressStore.js'

const keyPattern = /^\d{4}$/
const tokenPattern = /^[a-f0-9]{64}$/
const metrics = ['focusMinutes', 'completedTasks', 'studySessions']

function reply(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  response.end(JSON.stringify(body))
}

async function readPayload(request) {
  let text = ''
  for await (const chunk of request) {
    text += chunk
    if (text.length > 2048) throw new Error('Request too large')
  }
  return JSON.parse(text)
}

export function createProgressHandler(options) {
  const store = createProgressStore(options)
  let lookupWindow = 0
  const lookups = new Map()

  function allowLookup(request) {
    const window = Math.floor(Date.now() / 60_000)
    if (window !== lookupWindow) {
      lookupWindow = window
      lookups.clear()
    }
    const client = options.behindProxy
      ? request.headers['x-forwarded-for']?.split(',').at(-1)?.trim() || request.socket.remoteAddress
      : request.socket.remoteAddress
    const count = lookups.get(client) || 0
    if (count >= 30) return false
    lookups.set(client, count + 1)
    return true
  }

  return async (request, response) => {
    const code = new URL(request.url, 'http://localhost').searchParams.get('key') || ''
    if (!keyPattern.test(code)) return reply(response, 400, { error: 'Enter exactly four digits.' })

    try {
      if (request.method === 'GET') {
        if (!allowLookup(request)) return reply(response, 429, { error: 'Too many lookups. Try again in a minute.' })
        const profile = await store.find(code)
        return profile
          ? reply(response, 200, profile)
          : reply(response, 404, { error: 'No study profile found for this key.' })
      }

      if (request.method !== 'PUT') {
        response.setHeader('Allow', 'GET, PUT')
        return reply(response, 405, { error: 'Method not allowed.' })
      }

      const token = request.headers.authorization?.replace(/^Bearer /, '') || ''
      if (!tokenPattern.test(token)) return reply(response, 401, { error: 'This browser could not save the profile.' })
      if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
        return reply(response, 415, { error: 'Send a JSON request.' })
      }

      const payload = await readPayload(request).catch(() => null)
      const name = typeof payload?.name === 'string' ? payload.name.trim() : ''
      const revision = payload?.revision
      const summary = Object.fromEntries(metrics.map((metric) => [metric, payload?.summary?.[metric]]))
      if (!name || name.length > 36 || !Number.isSafeInteger(revision) || revision < 0
        || Object.values(summary).some((value) => !Number.isSafeInteger(value) || value < 0)) {
        return reply(response, 400, { error: 'Check the name and progress values.' })
      }

      const ownerHash = createHash('sha256').update(token).digest('hex')
      const saved = await store.publish({ code, ownerHash, name, summary, revision })
      return saved
        ? reply(response, 200, { saved: true })
        : reply(response, 409, { error: 'That key is already in use. Choose another four digits.' })
    } catch (error) {
      console.error('StudyDesk progress request failed:', error.name, error.code || 'no-code')
      return reply(response, 503, { error: 'Progress sharing is unavailable right now. You can keep studying locally.' })
    }
  }
}
