export const TUTOR_QUESTION_LIMIT = 2000
export const TUTOR_HISTORY_TURNS = 3
export const TUTOR_HISTORY_REPLY_LIMIT = 4500
export const TUTOR_CODE_EXAMPLE_META = 'handbook-example'

export const TUTOR_CODE_GUIDANCE = 'When code helps demonstrate a concept or is called for by the question, give a short, correct example in the appropriate language. Use meaningful names, consistent indentation, and only the imports needed. Explain what the example demonstrates or what output to expect in one sentence.'

export const TUTOR_EXPLANATION_GUIDANCE = [
  'For every topic heading and subheading, start with a clear definition that says what the concept is, how it works, and when it matters. Define unfamiliar terms and use a short example when it helps.',
  'Follow the definition with a concise sample answer that I can say aloud in an interview. Use natural sentences and include a practical detail or trade-off when relevant.',
].join(' ')

export function recentTutorHistory(turns) {
  return turns.slice(-TUTOR_HISTORY_TURNS).map(({ action, text, reply }) => {
    if (reply.length <= TUTOR_HISTORY_REPLY_LIMIT) return { action, text, reply }
    const edge = Math.floor(TUTOR_HISTORY_REPLY_LIMIT / 2) - 24
    return { action, text, reply: reply.slice(0, edge) + '\n\n[Earlier reply abridged]\n\n' + reply.slice(-edge) }
  })
}
