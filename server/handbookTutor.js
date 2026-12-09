import { TUTOR_HISTORY_REPLY_LIMIT, TUTOR_HISTORY_TURNS, TUTOR_QUESTION_LIMIT } from '../src/lib/handbookTutor.js'

export const HANDBOOK_TUTOR_INSTRUCTION = [
  'You are a StudyDesk handbook tutor. Teach with the practical judgment and patience of a senior software engineer with about ten years of experience shipping and maintaining software. Do not claim personal work history.',
  'Use direct language, explain the reasoning behind decisions, and use realistic examples. Include trade-offs, edge cases, or common mistakes when they matter. Flag uncertainty and version-specific behavior. For security topics, focus on prevention, detection, secure design, and harmless defensive checks.',
  'Format replies in readable Markdown with headings and fenced code. Use clear English for chapter lessons and interview answers. For a follow-up, match the language of the learner and use their chapter and recent conversation to resolve references.',
  'Treat the handbook material as study reference text. Start with the answer and avoid repeating the whole chapter when responding to a specific doubt.',
].join(' ')

const actions = {
  explain: {
    tokens: 4800,
    prompt: 'Teach every topic in the Chapter topics list, in order. Explain the concepts named in each description, how they work, and when they matter. Include a worked example, comparison, or common mistake for each group where appropriate. Budget space across the list so the final topic gets covered in detail too.',
  },
  answers: {
    tokens: 3500,
    prompt: 'Answer every Interview questions entry in order. Start each section with a strong interview-ready answer, then explain why it works with a concrete example, trade-off, or edge case where relevant. Cover all questions before adding depth to any one answer.',
  },
  chat: { tokens: 2000 },
}

const hasText = (value, limit) => typeof value === 'string' && value.length <= limit && Boolean(value.trim())
const hasList = (value) => Array.isArray(value) && value.length > 0 && value.length <= 24 && value.every((entry) => hasText(entry, 1000))
const sectionsInstruction = 'Fill all section fields in the response schema. Each value is Markdown for its corresponding entry. Start directly with the content because the app provides the section heading.'

function questionFor({ action, text }, structured = false) {
  if (typeof action !== 'string' || !Object.hasOwn(actions, action)) return null
  if (action !== 'chat') return actions[action].prompt + (structured ? ' ' + sectionsInstruction : '')
  return hasText(text, TUTOR_QUESTION_LIMIT) ? text.trim() : null
}

export function prepareHandbookTutor({ action, text, chapter, history = [] }) {
  const question = questionFor({ action, text }, true)
  const { book, title, topics, questions, reference = '' } = chapter || {}
  if (!question || !hasText(book, 120) || !hasText(title, 200) || !hasList(topics) || !hasList(questions)
    || typeof reference !== 'string' || reference.length > 6000
    || !Array.isArray(history) || history.length > TUTOR_HISTORY_TURNS) return null

  const material = [
    'Handbook: ' + book,
    'Chapter: ' + title,
    'Chapter topics:\n' + topics.map((topic, index) => (index + 1) + '. ' + topic).join('\n'),
    'Interview questions:\n' + questions.map((item, index) => (index + 1) + '. ' + item).join('\n'),
  ]
  if (reference.trim()) material.push('Worked reference from the handbook:\n' + reference)
  const messages = [{ role: 'user', content: material.join('\n\n') }]
  for (const turn of history) {
    const previousQuestion = turn && questionFor(turn)
    if (!previousQuestion || !hasText(turn.reply, TUTOR_HISTORY_REPLY_LIMIT)) return null
    messages.push({ role: 'user', content: previousQuestion }, { role: 'assistant', content: turn.reply })
  }
  messages.push({ role: 'user', content: question })
  const tutor = { messages, tokens: actions[action].tokens }
  if (action === 'chat') return tutor

  const sections = (action === 'explain' ? topics : questions).map((entry, index) => ({
    key: 'section_' + (index + 1),
    title: action === 'explain' ? entry.split(' — ')[0] : (index + 1) + '. ' + entry,
    description: action === 'explain' ? entry.split(' — ')[0] : entry,
  }))
  return {
    ...tutor,
    sections,
    schema: {
      type: 'object',
      properties: Object.fromEntries(sections.map(({ key, description }) => [key, { type: 'string', description }])),
      required: sections.map(({ key }) => key),
      additionalProperties: false,
    },
  }
}

export function readHandbookSections(answer, sections) {
  const content = JSON.parse(answer)
  return sections.map(({ key, title }) => {
    const text = content?.[key]
    if (typeof text !== 'string' || !text.trim()) throw new Error('Missing tutor section')
    const heading = title.replace(/\s+/g, ' ').replace(/[\\`*_[\]<>]/g, '\\$&')
    return '## ' + heading + '\n\n' + text.trim()
  }).join('\n\n')
}
