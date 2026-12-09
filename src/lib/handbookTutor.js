export const TUTOR_QUESTION_LIMIT = 2000
export const TUTOR_HISTORY_TURNS = 3
export const TUTOR_HISTORY_REPLY_LIMIT = 4500

export function recentTutorHistory(turns) {
  return turns.slice(-TUTOR_HISTORY_TURNS).map(({ action, text, reply }) => {
    if (reply.length <= TUTOR_HISTORY_REPLY_LIMIT) return { action, text, reply }
    const edge = Math.floor(TUTOR_HISTORY_REPLY_LIMIT / 2) - 24
    return { action, text, reply: reply.slice(0, edge) + '\n\n[Earlier reply abridged]\n\n' + reply.slice(-edge) }
  })
}
