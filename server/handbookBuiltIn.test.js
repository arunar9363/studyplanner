import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Markdown from 'react-markdown'
import { getBuiltInHandbookReply } from '../src/lib/handbookBuiltIn.js'
import { HANDBOOKS } from '../src/lib/handbooks.js'
import {
  BACKEND_TRACK, BUSINESS_ANALYSIS_TRACK, DATA_ANALYSIS_TRACK, DATA_ENGINEERING_TRACK,
  DEVOPS_TRACK, FRONTEND_TRACK, normalizeLearningTrack, QA_TRACK,
} from '../src/lib/tracks.js'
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
      if ([
        'data-engineer', 'qa-engineer', 'devops-cloud-engineer',
        'frontend-engineer', 'backend-engineer', 'business-analyst',
      ].includes(bookId)) {
        assert.equal(chapter.topics.length, 6, chapter.title)
        assert.equal(chapter.questions.length, 5, chapter.title)
      }
      for (const [action, count] of [['explain', chapter.topics.length], ['answers', chapter.questions.length]]) {
        const label = `${title} ${chapter.title} ${action}`
        assert.ok(count > 0, label)
        const reply = await getBuiltInHandbookReply(chapter, action)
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
  const reply = (await getBuiltInHandbookReply(chapter, 'explain')).slice(0, 4500)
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

for (const [bookId, track, assets, drillPrefix = 'sql'] of [
  ['data-analyst', DATA_ANALYSIS_TRACK, ['data-analyst-retail-pulse.sql']],
  ['data-engineer', DATA_ENGINEERING_TRACK, ['data-analyst-retail-pulse.sql', 'data-engineer-retail-pipeline.sql']],
  ['qa-engineer', QA_TRACK, ['qa-engineer-order-desk.mjs', 'qa-engineer-order-desk.test.mjs', 'qa-engineer-order-ledger.sql']],
  ['devops-cloud-engineer', DEVOPS_TRACK, [
    'devops-cloud-release-desk.mjs', 'devops-cloud-release-desk.test.mjs',
    'devops-cloud-release-desk.Dockerfile', 'devops-cloud-release-desk.k8s.yaml',
  ], 'troubleshoot-'],
  ['frontend-engineer', FRONTEND_TRACK, [
    'frontend-retail-storefront.tsx', 'frontend-retail-storefront.css', 'frontend-retail-catalog.json',
  ], 'ui-drill-'],
  ['backend-engineer', BACKEND_TRACK, [
    'backend-service-desk.mjs', 'backend-service-desk.test.mjs',
  ], 'service-drill-'],
  ['business-analyst', BUSINESS_ANALYSIS_TRACK, [
    'business-analyst-retail-returns-case.md', 'business-analyst-retail-returns-uat.csv',
  ], 'case-drill-'],
]) {
  test(`${books[bookId]} publishes both roadmaps and every item in its preparation checklist`, async () => {
    const book = HANDBOOKS.find(({ id }) => id === bookId)
    assert.equal(book.track, track)
    assert.equal(normalizeLearningTrack(book.track), book.track)
    const html = await readFile(new URL(`../public/handbooks/${bookId}.html`, import.meta.url), 'utf8')
    const ids = Array.from(html.matchAll(/<input type="checkbox" data-id="([^"]+)"/g), ([, id]) => id)
    assert.equal(ids.length, book.checks)
    assert.equal(new Set(ids).size, ids.length)
    assert.equal(ids.filter((id) => id.startsWith('practice')).length, 50)
    assert.equal(ids.filter((id) => id.startsWith(drillPrefix)).length, 25)

    for (const [title, count] of [['21-day plan', 21], ['Emergency 7-day plan', 7]]) {
      const table = html.match(new RegExp(`<h3>${title}</h3>\\s*<p>[^<]+</p>\\s*<div class="tablewrap">([\\s\\S]+?)</div>`))[1]
      const days = Array.from(table.matchAll(/<tr><td>(\d+)<\/td><td>[^<]+<\/td><\/tr>/g), ([, day]) => Number(day))
      assert.deepEqual(days, Array.from({ length: count }, (_, index) => index + 1))
    }
    assert.match(html, /<h3>Daily routine<\/h3>\s*<p>[^<]+<\/p>/)
    assert.deepEqual(Array.from(html.matchAll(/href="([^"]+)" data-handbook-download download/g), ([, asset]) => asset), assets)
    const downloads = await Promise.all(assets.map((asset) =>
      readFile(new URL(`../public/handbooks/${asset}`, import.meta.url))))
    assert.ok(downloads.every((asset) => asset.length > 0))
  })
}

test('Business Analyst returns requirements and UAT scenarios trace both ways', async () => {
  const [analysis, matrix, chapters] = await Promise.all([
    readFile(new URL('../public/handbooks/business-analyst-retail-returns-case.md', import.meta.url), 'utf8'),
    readFile(new URL('../public/handbooks/business-analyst-retail-returns-uat.csv', import.meta.url), 'utf8'),
    publishedChapters('business-analyst'),
  ])
  const scenarios = new Map(Array.from(matrix.matchAll(/^(UAT-\d+),([\w|-]+),/gm),
    ([, id, requirements]) => [id, requirements.split('|').sort()]))
  assert.equal(scenarios.size, 14)
  for (const [scenario, expected] of scenarios) {
    const requirements = Array.from(analysis.matchAll(/^\| (FR-\d+) \|[^\n]+$/gm))
      .filter(([row]) => row.includes(scenario))
      .map(([, id]) => id)
    assert.deepEqual(requirements.sort(), expected, scenario)
  }
  const db = new DatabaseSync(':memory:')
  try {
    assert.deepEqual({ ...db.prepare(chapters[12].reference).get() }, {
      returns: 4, inquiries: 3, inquiries_per_100: 75,
    })
  } finally {
    db.close()
  }
})

test('QA Engineer ledger exercises expose the documented fixture discrepancies', async () => {
  const [ledger, chapters] = await Promise.all([
    readFile(new URL('../public/handbooks/qa-engineer-order-ledger.sql', import.meta.url), 'utf8'),
    publishedChapters('qa-engineer'),
  ])
  const db = new DatabaseSync(':memory:')
  try {
    db.exec(ledger)
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
    const totals = db.prepare(chapters[8].reference).all()
    assert.deepEqual(totals.map(({ order_id, total_cents, expected_cents }) =>
      [order_id, total_cents, expected_cents]).sort(([a], [b]) => a - b), [
      [105, 2500, 1250], [106, 1250, null],
    ])
    const cancellations = db.prepare(`
      SELECT o.order_id, COUNT(e.event_id) AS cancellations
      FROM qa_orders AS o
      LEFT JOIN qa_order_events AS e ON e.order_id = o.order_id AND e.event_type = 'canceled'
      WHERE o.status = 'canceled'
      GROUP BY o.order_id
      HAVING COUNT(e.event_id) <> 1
      ORDER BY o.order_id
    `).all()
    assert.deepEqual(cancellations.map(({ order_id, cancellations }) => [order_id, cancellations]), [[102, 2], [104, 0]])
  } finally {
    db.close()
  }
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

test('Retail Pulse pipeline reconciles, repeats, backfills late refunds and rejects invalid amounts', async () => {
  const [seed, pipeline, chapters] = await Promise.all([
    readFile(new URL('../public/handbooks/data-analyst-retail-pulse.sql', import.meta.url), 'utf8'),
    readFile(new URL('../public/handbooks/data-engineer-retail-pipeline.sql', import.meta.url), 'utf8'),
    publishedChapters('data-engineer'),
  ])
  const marchBackfill = pipeline.replace("'2025-11-01', '2026-06-01'", "'2026-03-01', '2026-04-01'")
  assert.notEqual(marchBackfill, pipeline)

  const db = new DatabaseSync(':memory:')
  try {
    db.exec(seed)
    db.exec(pipeline)
    const factQuery = db.prepare('SELECT * FROM de_order_fact ORDER BY order_id')
    const martQuery = db.prepare('SELECT * FROM de_monthly_channel ORDER BY report_month, region, channel')
    const runsQuery = db.prepare('SELECT COUNT(*) AS count FROM de_pipeline_runs')
    const facts = factQuery.all()
    const mart = martQuery.all()
    assert.equal(facts.length, 194)
    assert.equal(mart.length, 61)
    assert.equal(facts.reduce((sum, row) => sum + row.net_cents, 0), 2626064)
    assert.equal(mart.reduce((sum, row) => sum + row.net_cents, 0), 2626064)
    assert.equal(mart.reduce((sum, row) => sum + row.order_count, 0), 194)

    db.exec(pipeline)
    assert.deepEqual(factQuery.all(), facts)
    assert.deepEqual(martQuery.all(), mart)
    assert.equal(runsQuery.get().count, 2)

    db.exec(`INSERT INTO refunds (refund_id, order_item_id, refund_date, refund_amount)
             VALUES (5001, 14, '2026-04-20', 1.00)`)
    db.exec(marchBackfill)
    const repairedFacts = factQuery.all()
    const repairedMart = martQuery.all()
    const order = facts.find((row) => row.order_id === 7)
    assert.deepEqual(repairedFacts, facts.map((row) => row === order
      ? Object.assign(Object.create(null), row, { refund_cents: row.refund_cents + 100, net_cents: row.net_cents - 100 })
      : row))
    for (const [index, row] of mart.entries()) {
      const repaired = repairedMart[index]
      if (row.report_month === '2026-03' && row.region === order.region && row.channel === order.channel) {
        assert.deepEqual({ ...repaired }, { ...row, refund_cents: row.refund_cents + 100, net_cents: row.net_cents - 100 })
      } else {
        assert.deepEqual(repaired, row)
      }
    }
    assert.equal(runsQuery.get().count, 3)
    assert.deepEqual(db.prepare(chapters[15].reference).all(), [])
    assert.deepEqual(db.prepare(chapters[18].reference).all(), [])
    assert.equal(db.prepare(chapters[19].reference).all().length, 3)

    db.exec(`INSERT INTO refunds (refund_id, order_item_id, refund_date, refund_amount)
             VALUES (5002, 14, '2026-04-21', 100.00)`)
    assert.throws(() => db.exec(marchBackfill), /line_amounts_valid/)
    db.exec('ROLLBACK')
    assert.deepEqual(factQuery.all(), repairedFacts)
    assert.deepEqual(martQuery.all(), repairedMart)
    assert.equal(runsQuery.get().count, 3)
  } finally {
    db.close()
  }
})
