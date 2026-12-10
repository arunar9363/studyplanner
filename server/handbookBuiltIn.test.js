import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Markdown from 'react-markdown'
import { getBuiltInHandbookReply } from '../src/lib/handbookBuiltIn.js'
import { HANDBOOKS } from '../src/lib/handbooks.js'
import { DATA_ANALYSIS_TRACK, normalizeLearningTrack } from '../src/lib/tracks.js'
import { createStudyHandler } from './studyAssistant.js'

const books = Object.fromEntries(HANDBOOKS.map(({ id, title }) => [id, title]))

function htmlText(html) {
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
  return html.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|apos|nbsp|#\d+|#x[0-9a-f]+);/gi, (entity, name) => {
    if (name.startsWith('#x')) return String.fromCodePoint(Number.parseInt(name.slice(2), 16))
    if (name.startsWith('#')) return String.fromCodePoint(Number(name.slice(1)))
    return entities[name] ?? entity
  }).trim()
}

async function publishedChapters(bookId) {
  const html = await readFile(new URL(`../public/handbooks/${bookId}.html`, import.meta.url), 'utf8')
  return Array.from(html.matchAll(/<section class="module" id="s\d+"[^>]*>([\s\S]*?)<\/section>/g), ([, section]) => ({
    book: books[bookId],
    title: htmlText(section.match(/<h2>(.*?)<\/h2>/s)[1]),
    topics: Array.from(section.matchAll(/<div class="topic">[\s\S]*?<span>(.*?)<\/span><\/label><p>(.*?)<\/p>/gs),
      ([, title, details]) => `${htmlText(title)} — ${htmlText(details)}`),
    questions: Array.from(section.match(/<div class="questions">([\s\S]*?)<\/div>/)[1].matchAll(/<li>(.*?)<\/li>/gs),
      ([, question]) => htmlText(question)),
    reference: Array.from(section.matchAll(/<pre[^>]*>(.*?)<\/pre>/gs), ([, code]) => htmlText(code)).join('\n\n'),
  }))
}

async function requestStudy(handler, chapter, action, extra = {}) {
  let status
  let data
  await handler({
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: { mode: 'handbook', chapter, action, ...extra },
  }, {
    writeHead(code) { status = code },
    end(body) { data = JSON.parse(body) },
  })
  return { status, data }
}

for (const [bookId, title] of Object.entries(books)) {
  test(`${title} has prepared explanations and answers for every published chapter`, async () => {
    const chapters = await publishedChapters(bookId)
    const handler = createStudyHandler({})
    assert.equal(chapters.length, 20)

    for (const chapter of chapters) {
      for (const [action, count] of [['explain', chapter.topics.length], ['answers', chapter.questions.length]]) {
        const label = `${title} ${chapter.title} ${action}`
        assert.ok(count > 0, label)
        const reply = getBuiltInHandbookReply(chapter, action)
        assert.ok(reply, label)
        const markup = renderToStaticMarkup(createElement(Markdown, {}, reply))
        assert.equal((markup.match(/<h2>/g) || []).length, count, label)
        if (action === 'explain') {
          assert.equal((markup.match(/<strong>Definition<\/strong>/g) || []).length, count, label)
          assert.equal((markup.match(/<strong>For interviews<\/strong>/g) || []).length, count, label)
          assert.equal((markup.match(/<em>/g) || []).length, count, label)
          if (chapter.reference) assert.match(markup, /<pre><code/, label)
        }
        assert.deepEqual(await requestStudy(handler, chapter, action), { status: 200, data: { result: reply } }, label)
      }
    }
  })
}

test('follow-up doubts still use Groq with the prepared lesson in chat history', async (t) => {
  const [chapter] = await publishedChapters('ai-engineer')
  const reply = getBuiltInHandbookReply(chapter, 'explain').slice(0, 4500)
  const askGroq = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions')
    const payload = JSON.parse(options.body)
    assert.deepEqual(payload.messages.at(-2), { role: 'assistant', content: reply })
    assert.deepEqual(payload.messages.at(-1), { role: 'user', content: 'Can you give another example?' })
    return Response.json({ choices: [{ finish_reason: 'stop', message: { content: 'Here is another example.' } }] })
  })

  const followUp = await requestStudy(createStudyHandler({ apiKey: 'mock-key' }), chapter, 'chat', {
    text: 'Can you give another example?', history: [{ action: 'explain', text: '', reply }],
  })
  assert.deepEqual(followUp, { status: 200, data: { result: 'Here is another example.' } })
  assert.equal(askGroq.mock.callCount(), 1)
})

test('Data Analyst publishes both roadmaps and every item in its preparation checklist', async () => {
  const book = HANDBOOKS.find(({ id }) => id === 'data-analyst')
  assert.equal(book.track, DATA_ANALYSIS_TRACK)
  assert.equal(normalizeLearningTrack(book.track), book.track)
  const html = await readFile(new URL('../public/handbooks/data-analyst.html', import.meta.url), 'utf8')
  const ids = Array.from(html.matchAll(/<input type="checkbox" data-id="([^"]+)"/g), ([, id]) => id)
  assert.equal(ids.length, book.checks)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(ids.filter((id) => id.startsWith('practice')).length, 50)
  assert.equal(ids.filter((id) => id.startsWith('sql')).length, 25)

  for (const [title, count] of [['21-day plan', 21], ['Emergency 7-day plan', 7]]) {
    const table = html.match(new RegExp(`<h3>${title}</h3>\\s*<p>[^<]+</p>\\s*<div class="tablewrap">([\\s\\S]+?)</div>`))[1]
    const days = Array.from(table.matchAll(/<tr><td>(\d+)<\/td><td>[^<]+<\/td><\/tr>/g), ([, day]) => Number(day))
    assert.deepEqual(days, Array.from({ length: count }, (_, index) => index + 1))
  }
  assert.match(html, /<h3>Daily routine<\/h3>\s*<p>[^<]+<\/p>/)
  assert.match(html, /href="data-analyst-retail-pulse\.sql" data-handbook-download download/)
})

test('Retail Pulse seed loads and reconciles to the handbook controls', async () => {
  const sql = await readFile(new URL('../public/handbooks/data-analyst-retail-pulse.sql', import.meta.url), 'utf8')
  const dataQuality = (await publishedChapters('data-analyst')).find(({ title }) => title.startsWith('09 ·'))
  const db = new DatabaseSync(':memory:')
  try {
    db.exec(sql)
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
    const totals = db.prepare(`
      SELECT COUNT(*) AS orders, COUNT(DISTINCT order_id) AS distinct_orders,
             ROUND(SUM(gross_sales), 2) AS gross_sales,
             ROUND(SUM(discount_amount), 2) AS discounts,
             ROUND(SUM(refunded), 2) AS refunds,
             ROUND(SUM(net_sales), 2) AS sales,
             ROUND(SUM(net_sales - recorded_item_cost), 2) AS margin
      FROM order_finance
    `).get()
    assert.deepEqual({ ...totals }, {
      orders: 194, distinct_orders: 194, gross_sales: 28603.80, discounts: 806.45,
      refunds: 1536.71, sales: 26260.64, margin: 12382.64,
    })
    const invalidRefunds = db.prepare(dataQuality.reference).all()
    assert.deepEqual(invalidRefunds, [])
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM sessions').get().count, 420)
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM experiment_users').get().count, 60)
  } finally {
    db.close()
  }
})
