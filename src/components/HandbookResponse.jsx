import { createContext, useContext } from 'react'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { handbookCodeLabel } from '../lib/handbookCode'
import { remarkHandbookMarkdown } from '../lib/handbookMarkdown'
import StudyResponse from './StudyResponse'

const remarkPlugins = [[remarkMath, { singleDollarTextMath: false }], remarkHandbookMarkdown]
const rehypePlugins = [[rehypeKatex, { output: 'mathml', trust: false }]]
const BookmarkContext = createContext(null)

function nodeText(node) {
  return node.value ?? node.children?.map(nodeText).join('') ?? ''
}

function remarkMarkInterviewSamples() {
  return (tree) => {
    let topic = ''
    for (const [index, block] of tree.children.entries()) {
      if (block.type === 'heading') topic = nodeText(block)
      const sample = tree.children[index + 1]
      if (topic && block.type === 'paragraph' && nodeText(block) === 'For interviews' && sample?.type === 'paragraph') {
        sample.data = { ...sample.data, hProperties: { 'data-revision-topic': topic } }
      }
    }
  }
}

function remarkRevealInterviewAnswers() {
  return (tree) => {
    const blocks = []
    let card
    for (const block of tree.children) {
      if (block.type === 'heading' && block.depth === 2 && /^\d+\.\s/.test(nodeText(block))) {
        const summary = { type: 'paragraph', data: { hName: 'summary' }, children: block.children }
        card = { type: 'blockquote', data: { hName: 'details', hProperties: { className: ['interview-answer-card'] } }, children: [summary] }
        blocks.push(card)
      } else {
        (card?.children ?? blocks).push(block)
      }
    }
    tree.children = blocks
  }
}

function InterviewParagraph({ node, children }) {
  const renderBookmark = useContext(BookmarkContext)
  const topic = node.properties['data-revision-topic']
  if (!topic || !renderBookmark) return <p>{children}</p>
  return <div className="interview-sample"><p>{children}</p>{renderBookmark(topic, nodeText(node))}</div>
}

function InterviewSummary({ children }) {
  return (
    <summary>
      <span>{children}</span>
      <span className="interview-answer-reveal" aria-hidden="true">Reveal answer</span>
      <span className="interview-answer-hide" aria-hidden="true">Hide answer</span>
    </summary>
  )
}

function InterviewCode({ node, children }) {
  const languageClass = node.children.find(({ tagName }) => tagName === 'code')?.properties?.className?.join(' ')
  return (
    <div className="reader-code">
      <div className="reader-code-header">
        <span>{handbookCodeLabel(languageClass)}</span>
        <button type="button" data-copy-code>Copy code</button>
      </div>
      <pre tabIndex={0}>{children}</pre>
      <span className="reader-code-status" role="status" />
    </div>
  )
}

const actionPlugins = {
  explain: [...remarkPlugins, remarkMarkInterviewSamples],
  answers: [...remarkPlugins, remarkRevealInterviewAnswers],
}
const markdownComponents = { p: InterviewParagraph, summary: InterviewSummary, pre: InterviewCode }

export default function HandbookResponse({ text, action, renderBookmark }) {
  return (
    <BookmarkContext.Provider value={renderBookmark}>
      <StudyResponse text={text} remarkPlugins={actionPlugins[action] ?? remarkPlugins} rehypePlugins={rehypePlugins}
        markdownComponents={markdownComponents} />
    </BookmarkContext.Provider>
  )
}
