import { TUTOR_HISTORY_REPLY_LIMIT, TUTOR_HISTORY_TURNS, TUTOR_QUESTION_LIMIT } from '../src/lib/handbookTutor.js'

export const HANDBOOK_TUTOR_INSTRUCTION = [
  'You are a StudyDesk handbook tutor. Teach with the practical judgment and patience of a senior software engineer with about ten years of experience shipping and maintaining software. Do not claim personal work history.',
  'Use direct language, explain the reasoning behind decisions, and use realistic examples and in simple language. Include trade-offs, edge cases, or common mistakes when they matter. Flag uncertainty and version-specific behavior. For security topics, focus on prevention, detection, secure design, and harmless defensive checks.',
  'Write explanations as ordinary Markdown paragraphs, with short headings or lists when helpful. Use a language-labeled code fence only around actual code. Keep prose outside fences and without leading indentation. and keep in simple language.',
  'Start with the plain-language idea, then use a small worked example. Include the intermediate steps needed to follow the reasoning. When using a formula, define its symbols and explain in words what the formula shows. Use \\(...\\) for inline math and \\[...\\] for display math.',
  'Use clear English for chapter lessons and interview answers. For a follow-up, match the language of the learner and use their chapter and recent conversation to resolve references.',
  'Treat the handbook material as study reference text. Start with the answer and avoid repeating the whole chapter when responding to a specific doubt.',
].join(' ')

const actions = {
  explain: {
    sectionTokens: 525,
    prompt: 'Teach every listed topic in order. Explain the concepts in its description, how they work, and when they matter. Aim for 120 to 180 words per topic. Use short worked examples, comparisons, or common mistakes where they help.',
  },
  answers: {
    sectionTokens: 375,
    prompt: 'Answer every listed interview question in order. Start with an interview-ready answer and explain why it works with a concrete example or trade-off. Aim for 80 to 120 words per answer, with short code when the question calls for it.',
  },
  chat: { tokens: 2000 },
}

const hasText = (value, limit) => typeof value === 'string' && value.length <= limit && Boolean(value.trim())
const hasList = (value) => Array.isArray(value) && value.length > 0 && value.length <= 24 && value.every((entry) => hasText(entry, 1000))
const SECTIONS_PER_REQUEST = 4
const sectionsInstruction = 'Return a JSON object with exactly the section keys shown in the list. Each value is a Markdown string. Start directly with the content because the app provides the section heading.'

function questionFor({ action, text }) {
  if (typeof action !== 'string' || !Object.hasOwn(actions, action)) return null
  if (action !== 'chat') return actions[action].prompt
  return hasText(text, TUTOR_QUESTION_LIMIT) ? text.trim() : null
}

function chapterBatches(action, entries, context) {
  const config = actions[action]
  const sections = entries.map((entry, index) => ({
    key: 'section_' + (index + 1),
    title: action === 'explain' ? entry.split(' — ')[0] : (index + 1) + '. ' + entry,
    entry,
  }))
  const batchCount = Math.ceil(sections.length / SECTIONS_PER_REQUEST)
  return Array.from({ length: batchCount }, (_, index) => {
    const start = Math.floor(index * sections.length / batchCount)
    const end = Math.floor((index + 1) * sections.length / batchCount)
    const batch = sections.slice(start, end)
    const material = batch.map(({ key, entry }) => key + ': ' + entry).join('\n')
    return {
      sections: batch,
      messages: [{ role: 'user', content: [context, material, config.prompt, sectionsInstruction].join('\n\n') }],
      tokens: batch.length * config.sectionTokens + 350,
      schema: {
        type: 'object',
        properties: Object.fromEntries(batch.map(({ key }) => [key, { type: 'string' }])),
        required: batch.map(({ key }) => key),
        additionalProperties: false,
      },
    }
  })
}

export function prepareHandbookTutor({ action, text, chapter, history = [] }) {
  const question = questionFor({ action, text })
  const { book, title, topics, questions, reference = '' } = chapter || {}
  if (!question || !hasText(book, 120) || !hasText(title, 200) || !hasList(topics) || !hasList(questions)
    || typeof reference !== 'string' || reference.length > 6000
    || !Array.isArray(history) || history.length > TUTOR_HISTORY_TURNS) return null

  const context = ['Handbook: ' + book, 'Chapter: ' + title]
  if (reference.trim()) context.push('Worked reference from the handbook:\n' + reference)
  if (action !== 'chat') {
    const entries = action === 'explain' ? topics : questions
    const source = context.join('\n\n')
    return { action, source, batches: chapterBatches(action, entries, source) }
  }

  const material = [
    ...context,
    'Chapter topics:\n' + topics.map((topic, index) => (index + 1) + '. ' + topic).join('\n'),
    'Interview questions:\n' + questions.map((item, index) => (index + 1) + '. ' + item).join('\n'),
  ]
  const messages = [{ role: 'user', content: material.join('\n\n') }]
  for (const turn of history) {
    const previousQuestion = turn && questionFor(turn)
    if (!previousQuestion || !hasText(turn.reply, TUTOR_HISTORY_REPLY_LIMIT)) return null
    messages.push({ role: 'user', content: previousQuestion }, { role: 'assistant', content: turn.reply })
  }
  messages.push({ role: 'user', content: question })
  return { messages, tokens: actions.chat.tokens }
}

export function prepareHandbookSection({ action, source }, { entry }) {
  const config = actions[action]
  return {
    messages: [{
      role: 'user',
      content: [source, entry, config.prompt, 'Cover this single entry in Markdown. Start with the content. The app provides the heading.'].join('\n\n'),
    }],
    tokens: config.sectionTokens + 850,
  }
}

export function prepareHandbookBatchRetry({ action, source }, { sections, tokens }) {
  const material = sections.map(({ key, entry }) => '[' + key + '] ' + entry).join('\n')
  const format = 'Start each entry with its marker on a separate line, for example [' + sections[0].key + ']. Use each requested marker exactly once, in order. Follow each marker with Markdown for that entry. The app provides the heading.'
  return {
    messages: [{ role: 'user', content: [source, material, actions[action].prompt, format].join('\n\n') }],
    tokens: tokens + 250,
    attempts: 1,
  }
}

export function formatHandbookSection(title, text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Missing tutor section')
  const heading = title.replace(/\s+/g, ' ').replace(/[\\`*_[\]<>]/g, '\\$&')
  return '## ' + heading + '\n\n' + text.trim()
}

export function readHandbookSections(answer, sections) {
  const content = JSON.parse(answer)
  return sections.map(({ key, title }) => formatHandbookSection(title, content?.[key])).join('\n\n')
}

export function readHandbookMarkdown(answer, sections) {
  const markers = [...answer.matchAll(/^\[(section_\d+)\][ \t]*\r?$/gm)]
  if (markers.length !== sections.length) throw new Error('Missing tutor section')
  return sections.map(({ key, title }, index) => {
    const marker = markers[index]
    if (marker[1] !== key) throw new Error('Unexpected tutor section')
    const text = answer.slice(marker.index + marker[0].length, markers[index + 1]?.index)
    return formatHandbookSection(title, text)
  }).join('\n\n')
}
