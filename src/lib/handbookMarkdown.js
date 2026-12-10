import { TUTOR_CODE_EXAMPLE_META } from './handbookTutor.js'

const literalNodes = new Set(['code', 'inlineCode', 'math', 'inlineMath', 'html'])
const explanationLabel = /^(?:\*\*[^*]+(?::\*\*|\*\*:)|__[^_]+(?::__|__:))/

function literalRanges(node) {
  if (literalNodes.has(node.type) && node.position) return [node.position]
  return node.children?.flatMap(literalRanges) ?? []
}

function normalizeTex(text) {
  return text
    .replace(/\\\[([\s\S]+?)\\\]/g, (original, equation) =>
      equation.trim() ? '\n\n$$\n' + equation.trim() + '\n$$\n\n' : original)
    .replace(/\\\(([^\r\n]+?)\\\)/g, (original, equation) =>
      equation.trim() ? '$$' + equation.trim() + '$$' : original)
}

function normalizeOutsideCode(tree, source) {
  let normalized = ''
  let cursor = 0
  for (const { start, end } of literalRanges(tree)) {
    normalized += normalizeTex(source.slice(cursor, start.offset))
    normalized += source.slice(start.offset, end.offset)
    cursor = end.offset
  }
  return normalized + normalizeTex(source.slice(cursor))
}

function isProseBlock({ lang, meta, value }) {
  if (meta === TUTOR_CODE_EXAMPLE_META) return false
  if (lang && !/^(markdown|md)$/i.test(lang)) return false
  if (/^\s*\\\[[\s\S]+\\\]\s*$/.test(value)) return true

  const sentences = value.split(/\r?\n/)
    .map((line) => line.trim().replace(/^(?:[-+*]|\d+\.|>)\s+/, ''))
    .filter((line) => /^(?:\*\*|__)?\p{L}/u.test(line)
      && (line.match(/\p{L}+/gu)?.length ?? 0) >= 6
      && (/[.!?]$/.test(line) || explanationLabel.test(line)))
  return sentences.length >= 2 || (sentences.length === 1 && (Boolean(lang) || explanationLabel.test(sentences[0])))
}

// Tutor replies sometimes fence or indent prose. Reparse those blocks as Markdown.
export function remarkHandbookMarkdown() {
  const parser = this

  function repair(tree, source, remaining) {
    const normalized = normalizeOutsideCode(tree, source)
    const root = normalized === source ? tree : parser.parse(normalized)
    if (!remaining) return root

    function unwrap(parent) {
      parent.children = parent.children.flatMap((node) => {
        if (node.type === 'code' && isProseBlock(node)) {
          return repair(parser.parse(node.value), node.value, remaining - 1).children
        }
        if (node.children) unwrap(node)
        return [node]
      })
    }

    unwrap(root)
    return root
  }

  return (tree, file) => repair(tree, String(file), 2)
}
