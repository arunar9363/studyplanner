import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { remarkHandbookMarkdown } from '../lib/handbookMarkdown'
import StudyResponse from './StudyResponse'

const remarkPlugins = [[remarkMath, { singleDollarTextMath: false }], remarkHandbookMarkdown]
const rehypePlugins = [[rehypeKatex, { output: 'mathml', trust: false }]]

export default function HandbookResponse({ text }) {
  return <StudyResponse text={text} remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} />
}
