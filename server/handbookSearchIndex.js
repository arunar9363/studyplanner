import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parse } from 'parse5'
import { HANDBOOKS } from '../src/lib/handbooks.js'

const moduleId = 'virtual:handbook-search-index'
const resolvedModuleId = '\0' + moduleId

function attribute(node, name) {
  return node.attrs?.find((entry) => entry.name === name)?.value
}

function hasClass(node, name) {
  return attribute(node, 'class')?.split(/\s+/).includes(name)
}

function* elements(node) {
  for (const child of node.childNodes ?? []) {
    if (child.tagName) yield child
    yield* elements(child)
  }
}

function textContent(node) {
  return node?.nodeName === '#text' ? node.value : (node?.childNodes ?? []).map(textContent).join('')
}

function plainText(node) {
  return textContent(node).replace(/\s+/g, ' ').trim()
}

export function buildHandbookSearchEntries(book, html) {
  const document = parse(html)
  const main = Array.from(elements(document)).find((node) => node.tagName === 'main')
  if (!main) return []
  return Array.from(elements(main)).flatMap((section) => {
    const chapterId = attribute(section, 'id')
    if (section.tagName !== 'section' || !hasClass(section, 'module') || !/^s\d+$/.test(chapterId ?? '')) return []

    const descendants = Array.from(elements(section))
    const chapterTitle = plainText(descendants.find((node) => node.tagName === 'h2'))
    if (!chapterTitle) return []

    const topics = descendants.filter((node) => hasClass(node, 'topic')).flatMap((topic) => {
      const label = plainText(topic.childNodes.find((node) => node.tagName === 'label'))
      const description = plainText(topic.childNodes.find((node) => node.tagName === 'p'))
      return label ? [[label, description]] : []
    })
    const questions = descendants.filter((node) => hasClass(node, 'questions')).flatMap((block) =>
      Array.from(elements(block)).filter((node) => node.tagName === 'li').map(plainText).filter(Boolean))
    return [{ bookId: book.id, bookTitle: book.title, chapterId, chapterTitle, topics, questions }]
  })
}

export function handbookSearchIndex() {
  let directory
  return {
    name: 'studydesk-handbook-search',
    configResolved(config) {
      directory = resolve(config.publicDir, 'handbooks')
    },
    resolveId(id) {
      if (id === moduleId) return resolvedModuleId
    },
    async load(id) {
      if (id !== resolvedModuleId) return
      const chapters = await Promise.all(HANDBOOKS.map(async (book) => {
        const filename = resolve(directory, book.id + '.html')
        this.addWatchFile(filename)
        return buildHandbookSearchEntries(book, await readFile(filename, 'utf8'))
      }))
      return 'export default ' + JSON.stringify(chapters.flat())
    },
  }
}
