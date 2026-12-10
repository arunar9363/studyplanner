import { createHash } from 'node:crypto'
import { FEEDBACK_CATEGORIES, FEEDBACK_FEED_LIMIT, FEEDBACK_LIMIT } from '../src/lib/feedback.js'
import { isShareKey } from '../src/lib/shareKey.js'
import { currentOrigin } from '../src/lib/siteOrigins.js'

const requestIdPattern = /^[a-z0-9-]{8,64}$/

function reply(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(body))
}

async function readFeedback(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += bytes.length
    if (size > 8192) throw new Error('Feedback request too large')
    chunks.push(bytes)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

// Keep the share key and request details out of the public feed.
const publicPost = ({ _id, name, category, message, postedAt }) => ({ id: _id, name, category, message, postedAt })

export function createFeedbackHandler(store, { behindProxy = false } = {}) {
  let minute = 0
  const attempts = new Map()

  function allowPost(request) {
    const now = Math.floor(Date.now() / 60_000)
    if (minute !== now) {
      minute = now
      attempts.clear()
    }
    const address = request.socket.remoteAddress
    const client = behindProxy ? request.headers['x-forwarded-for']?.split(',').at(-1)?.trim() || address : address
    const count = attempts.get(client) || 0
    if (count >= 12) return false
    attempts.set(client, count + 1)
    return true
  }

  return async (request, response) => {
    try {
      if (request.method === 'GET') {
        const posts = await store.listFeedback(FEEDBACK_FEED_LIMIT)
        return reply(response, 200, { posts: posts.map(publicPost) })
      }
      if (request.method !== 'POST') {
        response.setHeader('Allow', 'GET, POST')
        return reply(response, 405, { error: 'Method not allowed.' })
      }
      if (request.headers['sec-fetch-site'] === 'cross-site' && request.headers.origin !== currentOrigin) {
        return reply(response, 403, { error: 'Open StudyDesk to post feedback.' })
      }
      if (!(request.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
        return reply(response, 415, { error: 'Send a JSON request.' })
      }
      const { profileKey, profileName, requestId, category, message } = await readFeedback(request).catch(() => null) || {}
      const text = typeof message === 'string' ? message.trim() : ''
      if (!isShareKey(profileKey)
        || typeof profileName !== 'string' || !profileName.trim() || profileName.length > 36
        || typeof requestId !== 'string' || !requestIdPattern.test(requestId)
        || typeof category !== 'string' || !Object.hasOwn(FEEDBACK_CATEGORIES, category)
        || !text || text.length > FEEDBACK_LIMIT) {
        return reply(response, 400, { error: 'Choose a category and enter feedback within the character limit.' })
      }
      if (!allowPost(request)) return reply(response, 429, { error: 'Too many feedback requests. Try again in a minute.' })

      const profile = await store.find(profileKey)
      if (typeof profile?.name !== 'string' || profile.name.toLowerCase() !== profileName.trim().toLowerCase()) {
        return reply(response, 403, { error: 'Your study profile could not be verified. Try again after it has synced.' })
      }
      const id = createHash('sha256').update(profileKey + ':' + requestId).digest('hex')
      const post = await store.saveFeedback({ _id: id, name: profile.name, category, message: text, postedAt: new Date().toISOString() })
      return reply(response, 201, { post: publicPost(post) })
    } catch (error) {
      console.error('StudyDesk feedback request failed:', error.name, error.code || 'no-code')
      return reply(response, 503, { error: 'Feedback is temporarily unavailable. Please try again.' })
    }
  }
}
