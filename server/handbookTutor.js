import {
  TUTOR_CODE_EXAMPLE_META, TUTOR_CODE_GUIDANCE, TUTOR_EXPLANATION_GUIDANCE, TUTOR_HISTORY_REPLY_LIMIT,
  TUTOR_HISTORY_TURNS, TUTOR_QUESTION_LIMIT,
} from '../src/lib/handbookTutor.js'

export const HANDBOOK_TUTOR_INSTRUCTION = [
  'You are a StudyDesk handbook tutor. Teach with the practical judgment and patience of a senior software engineer with about ten years of experience shipping and maintaining software. Do not claim personal work history.',
  'Use direct language, explain the reasoning behind decisions, and use realistic examples and in simple language. Include trade-offs, edge cases, or common mistakes when they matter. Flag uncertainty and version-specific behavior. For security topics, focus on prevention, detection, secure design, and harmless defensive checks.',
  'Write explanations as ordinary Markdown paragraphs, with short headings or lists when helpful. In Markdown replies, use language-labeled fences for code and keep explanatory prose outside the fences.',
  TUTOR_CODE_GUIDANCE,
  'Start with the plain-language idea, then use a small worked example. Include the intermediate steps needed to follow the reasoning. When using a formula, define its symbols and explain in words what the formula shows. Use \\(...\\) for inline math and \\[...\\] for display math.',
  'Use clear English for chapter lessons and interview answers. For a follow-up, match the language of the learner and use their chapter and recent conversation to resolve references.',
  'Treat the handbook material as study reference text. Start with the answer and avoid repeating the whole chapter when responding to a specific doubt.',
].join(' ')

const codeExampleFields = { language: { type: 'string' }, code: { type: 'string' }, note: { type: 'string' } }
const explanationFields = {
  definition: { type: 'string' },
  interviewAnswer: { type: 'string' },
  codeExamples: {
    type: 'array',
    maxItems: 1,
    items: { type: 'object', properties: codeExampleFields, required: Object.keys(codeExampleFields), additionalProperties: false },
  },
}
const subtopicFields = { title: { type: 'string' }, ...explanationFields }
const explanationSchema = {
  type: 'object',
  properties: {
    ...explanationFields,
    subtopics: {
      type: 'array',
      items: { type: 'object', properties: subtopicFields, required: Object.keys(subtopicFields), additionalProperties: false },
    },
  },
  required: [...Object.keys(explanationFields), 'subtopics'],
  additionalProperties: false,
}
const explanationFieldsInstruction = [
  'Each topic is a JSON object with definition, interviewAnswer, codeExamples, and subtopics. Each subtopic has title, definition, interviewAnswer, and codeExamples. Use an empty subtopics array for a single concept.',
  'Keep each definition to a few sentences of Markdown prose without extra headings or code blocks. Give each interview answer as one or two sentences of plain text. The app provides headings, labels, and italic styling.',
  'Use an empty codeExamples array for a concept taught well without code. Otherwise give one object with language, raw code with indentation and without Markdown fences, and a one-sentence note. Use a standard Markdown language tag such as python, typescript, java, or sql. Place the example under the topic or subtopic it demonstrates. Show shared examples once.',
].join(' ')

const actions = {
  explain: {
    sectionTokens: 750,
    prompt: [
      'Teach every listed topic in order and cover the distinct concepts named in its description. Group closely related concepts under a short subheading when useful.',
      TUTOR_EXPLANATION_GUIDANCE,
    ].join(' '),
  },
  answers: {
    sectionTokens: 375,
    sectionsPerRequest: 6,
    prompt: 'Answer every listed interview question in order. Start with an interview-ready answer and explain why it works with a concrete example or trade-off. Aim for 80 to 120 words per answer, with short code when the question calls for it.',
  },
  chat: { tokens: 2000 },
}

const hasText = (value, limit) => typeof value === 'string' && value.length <= limit && Boolean(value.trim())
const hasList = (value) => Array.isArray(value) && value.length > 0 && value.length <= 24 && value.every((entry) => hasText(entry, 1000))
const SECTIONS_PER_REQUEST = 4

function sectionsInstruction(action) {
  const format = 'Return only a JSON object with exactly the section keys shown in the list.'
  return action === 'explain'
    ? format + ' Each value is an explanation object. ' + explanationFieldsInstruction
    : format + ' Each value is a Markdown string. Start directly with the content because the app provides the section heading.'
}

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
  const batchCount = Math.ceil(sections.length / (config.sectionsPerRequest ?? SECTIONS_PER_REQUEST))
  return Array.from({ length: batchCount }, (_, index) => {
    const start = Math.floor(index * sections.length / batchCount)
    const end = Math.floor((index + 1) * sections.length / batchCount)
    const batch = sections.slice(start, end)
    const material = batch.map(({ key, entry }) => key + ': ' + entry).join('\n')
    return {
      sections: batch,
      messages: [{ role: 'user', content: [context, material, config.prompt, sectionsInstruction(action)].join('\n\n') }],
      tokens: batch.length * config.sectionTokens + 350,
      schema: {
        type: 'object',
        properties: Object.fromEntries(batch.map(({ key }) => [key, action === 'explain' ? explanationSchema : { type: 'string' }])),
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
  const format = action === 'explain'
    ? 'Return only one explanation object for this entry, without any section key around it. ' + explanationFieldsInstruction
    : 'Cover this single entry in Markdown. Start with the content. The app provides the heading.'
  return {
    messages: [{
      role: 'user',
      content: [source, entry, config.prompt, format].join('\n\n'),
    }],
    tokens: config.sectionTokens + 850,
  }
}

export function prepareHandbookBatchRetry({ action, source }, { sections, tokens }) {
  const explanations = action === 'explain'
  const material = sections.map(({ key, entry }) => explanations ? key + ': ' + entry : '[' + key + '] ' + entry).join('\n')
  const format = explanations
    ? sectionsInstruction(action)
    : 'Start each entry with its marker on a separate line, for example [' + sections[0].key + ']. Use each requested marker exactly once, in order. Follow each marker with Markdown for that entry. The app provides the heading.'
  return {
    messages: [{ role: 'user', content: [source, material, actions[action].prompt, format].join('\n\n') }],
    tokens: tokens + 250,
    attempts: 1,
  }
}

function markdownLine(text) {
  return text.trim().replace(/\s+/g, ' ').replace(/[\\`*_[\]<>]/g, '\\$&')
}

function readTutorJson(text) {
  return JSON.parse(text.trim().replace(/^```(?:json)?[ \t]*\r?\n([\s\S]+)\r?\n```$/i, '$1'))
}

function formatExplanation({ definition, interviewAnswer, codeExamples }) {
  if (typeof definition !== 'string' || !definition.trim() || typeof interviewAnswer !== 'string' || !interviewAnswer.trim()) {
    throw new Error('Missing tutor definition or interview answer')
  }
  const parts = ['**Definition**', definition.trim(), '**What to say in an interview**', '*' + markdownLine(interviewAnswer) + '*']
  const example = Array.isArray(codeExamples) ? codeExamples[0] : null
  if (typeof example?.code === 'string' && example.code.trim()) {
    const code = example.code.replace(/^(?:[ \t]*\r?\n)+/, '').trimEnd()
    const language = typeof example.language === 'string' ? example.language.trim().toLowerCase() : ''
    const tag = /^[a-z0-9][a-z0-9_+.-]*$/.test(language) ? language : 'text'
    const fence = '`'.repeat(Math.max(3, ...Array.from(code.matchAll(/`{3,}/g), ([ticks]) => ticks.length + 1)))
    parts.push('**Code example**', fence + tag + ' ' + TUTOR_CODE_EXAMPLE_META + '\n' + code + '\n' + fence)
    if (typeof example.note === 'string' && example.note.trim()) parts.push(markdownLine(example.note))
  }
  return parts.join('\n\n')
}

export function formatHandbookSection(title, content, action) {
  const heading = '## ' + markdownLine(title)
  if (action !== 'explain') {
    if (typeof content !== 'string' || !content.trim()) throw new Error('Missing tutor section')
    return heading + '\n\n' + content.trim()
  }

  const topic = typeof content === 'string' ? readTutorJson(content) : content
  if (!Array.isArray(topic?.subtopics)) throw new Error('Missing tutor subtopics')
  const subtopics = topic.subtopics.map((subtopic) => {
    if (typeof subtopic?.title !== 'string' || !subtopic.title.trim()) throw new Error('Missing tutor subtopic title')
    return '### ' + markdownLine(subtopic.title) + '\n\n' + formatExplanation(subtopic)
  })
  return [heading, formatExplanation(topic), ...subtopics].join('\n\n')
}

export function readHandbookSections(answer, sections, action) {
  const content = readTutorJson(answer)
  return sections.map(({ key, title }) => formatHandbookSection(title, content?.[key], action)).join('\n\n')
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
