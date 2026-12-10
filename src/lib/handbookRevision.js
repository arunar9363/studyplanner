export function revisionKey({ bookId, chapterId, kind, title }) {
  return JSON.stringify([bookId, chapterId, kind, title])
}

export function readRevisionItems(value) {
  if (!Array.isArray(value)) return []
  return value.filter((item) => item && typeof item.bookId === 'string' && /^[a-z0-9-]+$/.test(item.bookId)
    && typeof item.chapterId === 'string' && /^s\d+$/.test(item.chapterId)
    && ['question', 'answer'].includes(item.kind) && typeof item.title === 'string' && item.title.trim()
    && (item.kind !== 'answer' || typeof item.answer === 'string'))
    .map((item) => ({ ...item, reviewedOn: typeof item.reviewedOn === 'string' ? item.reviewedOn : '' }))
}
