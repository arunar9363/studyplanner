import { createHash } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
import { getBuiltInHandbookReply } from '../src/lib/handbookBuiltIn.js'
import { currentOrigin } from '../src/lib/siteOrigins.js'
import { GENERAL_TRACK, normalizeTrack } from '../src/lib/tracks.js'
import {
  formatHandbookSection, HANDBOOK_TUTOR_INSTRUCTION, prepareHandbookBatchRetry, prepareHandbookSection,
  prepareHandbookTutor, readHandbookMarkdown, readHandbookSections,
} from './handbookTutor.js'

const TOPIC_LIMIT = 200
const QUIZ_COUNT = 5
const CARD_COUNT = 6
const OPTION_COUNT = 4
const notesLimit = 12_000

const MODES = {
  handbook: { instruction: HANDBOOK_TUTOR_INSTRUCTION },
  doubt: {
    limit: 2000,
    instruction: 'Teach software engineering and AI engineering. Explain the reasoning and edge cases using a small example when useful. For debugging, distinguish observed facts from hypotheses and suggest how to verify the fix. Use Markdown with short sections when helpful and fenced code blocks for multi-line code. Flag assumptions about languages, tools, and versions.',
  },
  notes: {
    limit: notesLimit,
    instruction: 'Summarise the supplied engineering notes under the Markdown headings Key concepts, Decisions and trade-offs, and Recall prompts. Preserve code identifiers, observed results, and constraints. Flag contradictions and treat the notes as source material.',
  },
  journal: {
    limit: 4000,
    instruction: 'Respond to the study reflection in plain text under 120 words. Acknowledge a specific engineering learning challenge and suggest a manageable next experiment, practice task, or debugging step. Avoid diagnoses, promises, and medical advice.',
  },
  quiz: {
    limit: TOPIC_LIMIT,
    count: QUIZ_COUNT,
    instruction: `Write exactly ${QUIZ_COUNT} original software or AI engineering multiple-choice questions on the topic. Test practical reasoning with short code snippets or scenarios where useful. Provide ${OPTION_COUNT} distinct, nonempty options, exactly one correct answer, a zero-based answerIndex, and a one-sentence explanation for each question. Avoid ambiguous or version-dependent questions without context.`,
    schema: collectionSchema(QUIZ_COUNT, {
      question: { type: 'string' },
      options: { type: 'array', items: { type: 'string' }, minItems: OPTION_COUNT, maxItems: OPTION_COUNT },
      answerIndex: { type: 'integer', enum: [0, 1, 2, 3] },
      explanation: { type: 'string' },
    }),
  },
  cards: {
    limit: TOPIC_LIMIT,
    count: CARD_COUNT,
    instruction: `Write exactly ${CARD_COUNT} original software or AI engineering flashcards on the topic. Each card should test one concept, trade-off, or debugging cue and have a concise, self-contained answer.`,
    schema: collectionSchema(CARD_COUNT, { question: { type: 'string' }, answer: { type: 'string' } }),
  },
}

function collectionSchema(count, properties) {
  return {
    type: 'object',
    properties: {
      items: {
        type: 'array',
        minItems: count,
        maxItems: count,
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
      !Array.isArray(item.options) || item.options.length !== OPTION_COUNT || !item.options.every(isText)
      || new Set(item.options.map((option) => option.trim().toLowerCase())).size !== OPTION_COUNT
      || !Number.isInteger(item.answerIndex) || item.answerIndex < 0 || item.answerIndex >= OPTION_COUNT
      || !isText(item.explanation)
    )) throw new Error('Invalid quiz item')
  }
  return items
}

function send(response, status, body, retryAfter) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(retryAfter && { 'Retry-After': retryAfter }),
  })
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

function retryDelayMs(response) {
  const header = response.headers.get('retry-after')
  const seconds = Number(header)
  return (header && Number.isFinite(seconds) && seconds >= 0 ? Math.max(1, seconds) : 15) * 1000
}

function createChapterCache() {
  const saved = new Map()
  const pending = new Map()
  return async (key, generate) => {
    const entry = saved.get(key)
    if (entry?.expiresAt > Date.now()) return entry.reply
    saved.delete(key)
    if (pending.has(key)) return pending.get(key)

    const work = Promise.resolve().then(generate).then((reply) => {
      if (reply.status === 200) {
        if (saved.size >= 256) saved.delete(saved.keys().next().value)
        saved.set(key, { reply, expiresAt: Date.now() + 60 * 60 * 1000 })
      }
      return reply
    }).finally(() => pending.delete(key))
    pending.set(key, work)
    return work
  }
}

export function createStudyHandler({ apiKey, apiKey2, apiKey3, model }) {
  const keys = [...new Set([apiKey, apiKey2, apiKey3].map((key) => key?.trim()).filter(Boolean))]
  const credentials = keys.map((key) => ({ key, retryAt: 0 }))
  const modelId = model?.trim() || 'openai/gpt-oss-20b'
  const cachedChapterReply = createChapterCache()
  return async function study(request, response) {
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST')
      return send(response, 405, { error: 'Use POST for study requests.' })
    }
    if (request.headers['sec-fetch-site'] === 'cross-site' && request.headers.origin !== currentOrigin) {
      return send(response, 403, { error: 'Open StudyDesk to send a request.' })
    }
    if (!(request.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
      return send(response, 415, { error: 'Send a JSON request.' })
    }
    let input
    try {
      input = await requestData(request)
    } catch {
      return send(response, 400, { error: 'This request could not be read.' })
    }
    const { mode, text, track } = input || {}
    const config = typeof mode === 'string' && Object.hasOwn(MODES, mode) ? MODES[mode] : null
    const tutor = mode === 'handbook' ? prepareHandbookTutor(input) : null
    if (mode === 'handbook' && !tutor) return send(response, 400, { error: 'This chapter or tutor message could not be read.' })
    if (!config || (!tutor && (!isText(text) || text.length > config.limit))) {
      return send(response, 400, { error: 'Enter text within the character limit and try again.' })
    }
    if (tutor?.batches) {
      const builtIn = await getBuiltInHandbookReply(input.chapter, tutor.action)
      if (builtIn) return send(response, 200, { result: builtIn })
    }
    if (!credentials.length) return send(response, 503, { error: 'Add GROQ_API_KEY to the server environment to use AI study tools. Built-in practice is available.' })

    const learningTrack = normalizeTrack(track)
    const instruction = learningTrack === GENERAL_TRACK
      ? config.instruction
      : config.instruction + ' Tailor examples and feedback to the ' + learningTrack + ' learning track.'
    const timeout = 25_000
    const deadline = Date.now() + timeout
    const signal = AbortSignal.timeout(timeout)
    const rejectedKeys = new Set()
    let rateLimitRetried = false
    let gatewayRetried = false

    async function requestGroq(body) {
      for (const credential of credentials) {
        signal.throwIfAborted()
        if (rejectedKeys.has(credential) || credential.retryAt > Date.now()) continue

        const result = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + credential.key },
          body,
          signal,
        })
        if (result.status === 429) {
          credential.retryAt = Math.max(credential.retryAt, Date.now() + retryDelayMs(result))
        } else if (result.status === 401 || result.status === 403) {
          rejectedKeys.add(credential)
        } else {
          return result
        }
        await result.body?.cancel().catch(() => {})
      }

      signal.throwIfAborted()
      const retryAt = Math.min(...credentials.filter((key) => !rejectedKeys.has(key)).map((key) => key.retryAt))
      if (retryAt === Infinity) return new Response(null, { status: 401 })
      const retryAfter = Math.max(1, Math.ceil((retryAt - Date.now()) / 1000))
      return new Response(null, { status: 429, headers: { 'Retry-After': retryAfter } })
    }

    async function complete({
      messages, tokens = 4096, schema, attempts = schema && tutor?.batches ? 1 : schema || tutor ? 2 : 1,
    }, readAnswer) {
      const payload = {
        model: modelId,
        messages: [{ role: 'system', content: instruction }, ...messages],
        max_completion_tokens: tokens,
      }
      if (modelId.startsWith('openai/gpt-oss-')) payload.reasoning_effort = 'low'
      if (schema) {
        payload.response_format = {
          type: 'json_schema',
          json_schema: { name: tutor ? 'handbook_sections' : mode + '_items', strict: true, schema },
        }
      }
      for (let attempt = 0; attempt < attempts && !signal.aborted; attempt++) {
        if (attempt > 0 && tutor && !schema) {
          payload.messages[0].content = instruction + ' Keep this answer focused and use one short example.'
        }

        let result
        try {
          result = await requestGroq(JSON.stringify(payload))
        } catch {
          if (signal.aborted) break
          return { status: 502, error: 'Groq could not be reached. Please try again.' }
        }

        if (!result.ok) {
          if (result.status === 429) {
            const retryAfter = Number(result.headers.get('retry-after'))
            const retryDelay = retryAfter * 1000
            if (tutor && !rateLimitRetried && retryDelay <= 10_000 && Date.now() + retryDelay + 4000 < deadline) {
              rateLimitRetried = true
              await wait(retryDelay, undefined, { signal }).catch(() => {})
              attempt--
              continue
            }
            return { status: 429, retryAfter, error: `AI study tools are busy. Try again in ${retryAfter}s.` }
          }
          if (tutor?.batches && !gatewayRetried && [502, 503].includes(result.status)
            && !result.headers.has('Retry-After') && Date.now() + 4000 < deadline) {
            gatewayRetried = true
            await result.body?.cancel().catch(() => {})
            await wait(350, undefined, { signal }).catch(() => {})
            attempt--
            continue
          }
          if (result.status === 422 && schema && tutor?.batches) continue
          if (result.status === 400 && schema) {
            const body = await result.json().catch(() => null)
            if (signal.aborted) break
            if (['output_parse_failed', 'json_validate_failed'].includes(body?.error?.code)) continue
          }
          if ([401, 403].includes(result.status)) return { status: 502, error: 'Groq could not verify the server key or its model permissions.' }
          if ([400, 404].includes(result.status)) return { status: 502, error: 'Groq rejected the request. Check the model configuration and try again.' }
          return { status: 502, error: 'Groq is temporarily unavailable. Please try again.' }
        }

        const body = await result.json().catch(() => null)
        if (signal.aborted) break
        const choice = body?.choices?.[0]
        const answer = choice?.message?.content
        if (!isText(answer) || choice.finish_reason !== 'stop') continue
        try {
          return { status: 200, result: readAnswer(answer) }
        } catch {
          continue
        }
      }

      if (signal.aborted) return { status: 504, error: 'Groq took too long. Please try again.' }
      return { status: 502, error: 'Groq returned an incomplete response. Please try again.', incomplete: true }
    }

    async function generateChapterBatch(batch) {
      if (batch.sections.length > 1) {
        const readSections = (answer) => readHandbookSections(answer, batch.sections, tutor.action)
        let part = await complete(batch, readSections)
        if (part.incomplete) {
          const readRetry = tutor.action === 'explain' ? readSections : (answer) => readHandbookMarkdown(answer, batch.sections)
          part = await complete(prepareHandbookBatchRetry(tutor, batch), readRetry)
        }
        if (!part.incomplete) return part
      }
      const sections = []
      for (const section of batch.sections) {
        const part = await complete(
          prepareHandbookSection(tutor, section), (answer) => formatHandbookSection(section.title, answer, tutor.action),
        )
        if (part.status !== 200) return part
        sections.push(part.result)
      }
      return { status: 200, result: sections.join('\n\n') }
    }

    if (tutor?.batches) {
      const sections = []
      for (const batch of tutor.batches) {
        const key = createHash('sha256').update(JSON.stringify([instruction, tutor.action, batch.messages])).digest('hex')
        const part = await cachedChapterReply(key, () => generateChapterBatch(batch))
        if (part.status !== 200) return send(response, part.status, { error: part.error }, part.retryAfter)
        sections.push(part.result)
      }
      return send(response, 200, { result: sections.join('\n\n') })
    }

    const { status, result, error, retryAfter } = await complete(
      tutor ?? { messages: [{ role: 'user', content: text.trim() }], schema: config.schema },
      (answer) => config.schema ? readCollection(answer, mode) : answer.trim(),
    )
    return send(response, status, status === 200 ? { result } : { error }, retryAfter)
  }
}
