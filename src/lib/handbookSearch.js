function searchTerms(text) {
  const words = text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
    .match(/[\p{L}\p{N}]+[+#]*/gu) ?? []
  return words.map((word) =>
    word.length > 3 && word.endsWith('s') && !/(ss|us)$/.test(word) ? word.slice(0, -1) : word)
}

function searchField(label, value, kind, weight) {
  const words = searchTerms(value)
  return { label, kind, weight, words: new Set(words), phrase: ' ' + words.join(' ') + ' ' }
}

export function prepareHandbookSearch(chapters) {
  return chapters.map(({ topics, questions, ...chapter }) => {
    const heading = searchField(chapter.chapterTitle, chapter.chapterTitle, null, 6)
    const role = searchField(chapter.bookTitle, chapter.bookTitle, null, 1)
    const fields = [
      ...topics.map(([label, description]) => searchField(label, label + ' ' + description, 'Topic', 4)),
      ...questions.map((question) => searchField(question, question, 'Interview question', 3)),
    ]
    const terms = new Set([heading, role, ...fields].flatMap((field) => Array.from(field.words)))
    return { chapter, heading, role, fields, terms }
  })
}

export function handbookChapterPath(bookId, chapterId) {
  return '#handbooks/' + bookId + '/chapter/' + chapterId
}

export function searchHandbooks(index, query, bookId = '') {
  const words = searchTerms(query)
  if (!words.length) return []
  const terms = Array.from(new Set(words))
  const phrase = ' ' + words.join(' ') + ' '

  function score(field) {
    const count = terms.filter((term) => field.words.has(term)).length
    const bonus = words.length > 1 && field.phrase.includes(phrase) ? 2 : 0
    return (count + bonus) * field.weight
  }

  const matches = []
  for (const entry of index) {
    if ((bookId && entry.chapter.bookId !== bookId) || !terms.every((term) => entry.terms.has(term))) continue
    let best = null
    let bestScore = 0
    for (const field of entry.fields) {
      const value = score(field)
      if (value > bestScore) {
        best = field
        bestScore = value
      }
    }
    matches.push({
      ...entry.chapter,
      href: handbookChapterPath(entry.chapter.bookId, entry.chapter.chapterId),
      match: best ? { label: best.label, kind: best.kind } : null,
      score: score(entry.heading) + score(entry.role) + bestScore,
    })
  }
  return matches.sort((left, right) => right.score - left.score
    || left.bookTitle.localeCompare(right.bookTitle)
    || Number(left.chapterId.slice(1)) - Number(right.chapterId.slice(1)))
}
