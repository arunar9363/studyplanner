import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Markdown from 'react-markdown'
import { getBuiltInHandbookReply } from '../src/lib/handbookBuiltIn.js'
import { createStudyHandler } from './studyAssistant.js'

const books = {
  'ai-engineer': 'AI Engineer',
  'ai-full-stack-engineer': 'AI Full Stack Engineer',
  'java-software-engineer': 'Java Software Engineer',
}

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
