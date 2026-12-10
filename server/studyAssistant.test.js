import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import { currentOrigin } from '../src/lib/siteOrigins.js'
import { createStudyHandler } from './studyAssistant.js'

test('study requests accept the new StudyDesk origin and reject other cross-site origins', async () => {
  const handler = createStudyHandler({})

  async function submit(origin) {
    const request = Readable.from([Buffer.from(JSON.stringify({ mode: 'doubt', text: 'What is a Promise?' }))])
    request.method = 'POST'
    request.headers = { 'sec-fetch-site': 'cross-site', 'content-type': 'application/json', origin }
    let status
    await handler(request, {
      writeHead(code) { status = code },
      end() {},
    })
    return status
  }

  // A trusted request reaches the configuration check without calling Groq.
  assert.equal(await submit(currentOrigin), 503)
  assert.equal(await submit('https://untrusted.example'), 403)
})
