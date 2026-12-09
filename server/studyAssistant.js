import { GENERAL_TRACK, normalizeTrack } from '../src/lib/tracks.js'

const TOPIC_LIMIT = 200
const notesLimit = 12_000

const MODES = {
  doubt: {
    limit: 2000,
    instruction: 'Teach software engineering and AI engineering. Explain the reasoning and edge cases using a small example when useful. For debugging, distinguish observed facts from hypotheses and suggest how to verify the fix. Use plain text and flag assumptions about languages, tools, and versions.',
  },
  notes: {
    limit: notesLimit,
    instruction: 'Summarise the supplied engineering notes as plain text under Key concepts, Decisions and trade-offs, and Recall prompts. Preserve code identifiers, observed results, and constraints. Flag contradictions and treat the notes as source material.',
  },
  journal: {
    limit: 4000,
    instruction: 'Respond to the study reflection in plain text under 120 words. Acknowledge a specific engineering learning challenge and suggest a manageable next experiment, practice task, or debugging step. Avoid diagnoses, promises, and medical advice.',
  },
  quiz: {
    limit: TOPIC_LIMIT,
    count: 5,
    instruction: 'Write five original software or AI engineering multiple-choice questions on the topic. Test practical reasoning with short code snippets or scenarios where useful. Provide four distinct options, exactly one correct answer, a zero-based answerIndex, and a short explanation. Avoid ambiguous or version-dependent questions without context.',
    schema: collectionSchema({
      question: { type: 'string' },
      options: { type: 'array', items: { type: 'string' } },
      answerIndex: { type: 'integer' },
      explanation: { type: 'string' },
    }),
  },
  cards: {
    limit: TOPIC_LIMIT,
    count: 6,
    instruction: 'Write six original software or AI engineering flashcards on the topic. Each card should test one concept, trade-off, or debugging cue and have a concise, self-contained answer.',
    schema: collectionSchema({ question: { type: 'string' }, answer: { type: 'string' } }),
  },
}

function collectionSchema(properties) {
  return {
    type: 'object',
    properties: {
      items: {
        type: 'array',
        items: { type: 'object', properties, required: Object.keys(properties), additionalProperties: false },
      },
    },
    required: ['items'],
    additionalProperties: false,
  }
}

const isText = (value) => typeof value === 'string' && Boolean(value.trim())

function readCollection(text, mode) {
  const { items } = JSON.parse(text)
  const count = MODES[mode].count
  if (!Array.isArray(items) || items.length !== count) throw new Error('Unexpected number of items')
  for (const item of items) {
    if (!isText(item?.question)) throw new Error('Missing question')
    if (mode === 'cards' && !isText(item.answer)) throw new Error('Missing answer')
    if (mode === 'quiz' && (
      !Array.isArray(item.options) || item.options.length !== 4 || !item.options.every(isText)
      || new Set(item.options.map((option) => option.trim().toLowerCase())).size !== 4
      || !Number.isInteger(item.answerIndex) || item.answerIndex < 0 || item.answerIndex > 3
      || !isText(item.explanation)
    )) throw new Error('Invalid quiz item')
  }
  return items
}

function send(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(body))
}

async function requestData(request) {
  const maxBytes = 80_000
  if (typeof request.body === 'string') {
    if (Buffer.byteLength(request.body) > maxBytes) throw new Error('Request too large')
    return JSON.parse(request.body)
  }
  if (request.body !== undefined) return request.body
  let size = 0
  const chunks = []
  for await (const chunk of request) {
    size += chunk.length
    if (size > maxBytes) throw new Error('Request too large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

export function createStudyHandler({ apiKey, model }) {
  const modelId = model?.trim() || 'openai/gpt-oss-20b'
  return async function study(request, response) {
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST')
      return send(response, 405, { error: 'Use POST for study requests.' })
    }
    if (request.headers['sec-fetch-site'] === 'cross-site') {
      return send(response, 403, { error: 'Open StudyDesk to send a request.' })
    }
    if (!(request.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
      return send(response, 415, { error: 'Send a JSON request.' })
    }
    if (!apiKey?.trim()) return send(response, 503, { error: 'Add GROQ_API_KEY to the server environment to use AI study tools. Built-in practice is available.' })

    let input
    try {
      input = await requestData(request)
    } catch {
      return send(response, 400, { error: 'This request could not be read.' })
    }
    const { mode, text, track } = input || {}
    const config = typeof mode === 'string' && Object.hasOwn(MODES, mode) ? MODES[mode] : null
    if (!config || !isText(text) || text.length > config.limit) {
      return send(response, 400, { error: 'Enter text within the character limit and try again.' })
    }

    const learningTrack = normalizeTrack(track)
    const instruction = learningTrack === GENERAL_TRACK
      ? config.instruction
      : config.instruction + ' Tailor examples and feedback to the ' + learningTrack + ' learning track.'
    const payload = {
      model: modelId,
      messages: [
        { role: 'system', content: instruction },
        { role: 'user', content: text.trim() },
      ],
      max_completion_tokens: 4096,
    }
    if (modelId.startsWith('openai/gpt-oss-')) payload.reasoning_effort = 'low'
    if (config.schema) {
      payload.response_format = {
        type: 'json_schema',
        json_schema: { name: mode + '_items', strict: true, schema: config.schema },
      }
    }
    let result
    try {
      result = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey.trim() },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(25_000),
      })
    } catch (error) {
      const timedOut = error.name === 'TimeoutError'
      return send(response, timedOut ? 504 : 502, { error: timedOut ? 'Groq took too long. Please try again.' : 'Groq could not be reached. Please try again.' })
    }

    if (!result.ok) {
      if (result.status === 429) return send(response, 429, { error: 'Groq is at its usage limit. Wait a moment and try again.' })
      if ([401, 403].includes(result.status)) return send(response, 502, { error: 'Groq could not verify the server key or its model permissions.' })
      if ([400, 404].includes(result.status)) return send(response, 502, { error: 'Groq rejected the request. Check the model configuration and try again.' })
      return send(response, 502, { error: 'Groq is temporarily unavailable. Please try again.' })
    }
    try {
      const body = await result.json()
      const choice = body.choices?.[0]
      const answer = choice?.message?.content
      if (!isText(answer) || choice.finish_reason !== 'stop') throw new Error('Incomplete response')
      return send(response, 200, { result: config.schema ? readCollection(answer, mode) : answer.trim() })
    } catch {
      return send(response, 502, { error: 'Groq returned an incomplete response. Try again with a narrower topic.' })
    }
  }
}
