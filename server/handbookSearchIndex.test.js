import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { HANDBOOKS } from '../src/lib/handbooks.js'
import { prepareHandbookSearch, searchHandbooks } from '../src/lib/handbookSearch.js'
import { buildHandbookSearchEntries } from './handbookSearchIndex.js'

const chapters = (await Promise.all(HANDBOOKS.map(async (book) => {
  const source = await readFile(new URL(`../public/handbooks/${book.id}.html`, import.meta.url), 'utf8')
  return buildHandbookSearchEntries(book, source)
}))).flat()
const index = prepareHandbookSearch(chapters)

test('every published handbook contributes its chapter titles, topics and questions', () => {
  for (const book of HANDBOOKS) {
    const entries = chapters.filter(({ bookId }) => bookId === book.id)
    assert.deepEqual(entries.map(({ chapterId }) => chapterId), Array.from({ length: 20 }, (_, i) => 's' + (i + 1)))
    assert.ok(entries.every(({ chapterTitle, topics, questions }) => chapterTitle && topics.length && questions.length), book.title)
  }
})

test('keyword search spans books and the role filter returns deep links to matching chapters', () => {
  const results = searchHandbooks(index, '  SQL Joins  ')
  const matchedBooks = new Set(results.map(({ bookId }) => bookId))
  for (const id of ['data-analyst', 'data-engineer', 'backend-engineer']) assert.ok(matchedBooks.has(id), id)

  const backend = searchHandbooks(index, 'SQL JOIN', 'backend-engineer')
  assert.ok(backend.length > 0)
  assert.ok(backend.every(({ bookId }) => bookId === 'backend-engineer'))
  assert.ok(backend.some(({ href }) => href === '#handbooks/backend-engineer/chapter/s7'))
})

test('interview questions are searchable and blank or unmatched searches have no results', () => {
  const [result] = searchHandbooks(index, 'What does a token bucket permit?', 'backend-engineer')
  assert.equal(result.chapterId, 's10')
  assert.deepEqual(result.match, { kind: 'Interview question', label: 'What does a token bucket permit?' })
  assert.deepEqual(searchHandbooks(index, ''), [])
  assert.deepEqual(searchHandbooks(index, '---'), [])
  assert.deepEqual(searchHandbooks(index, 'unfindablewordabc'), [])
})
