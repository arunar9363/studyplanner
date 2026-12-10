import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const components = {
  h1: 'h3',
  h2: 'h3',
  h3: 'h4',
  h4: 'h5',
  h5: 'h6',
  pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
  table: ({ children }) => (
    <div className="response-table" role="region" aria-label="Response table" tabIndex={0}>
      <table>{children}</table>
    </div>
  ),
}

export default function StudyResponse({ text, remarkPlugins = [], rehypePlugins, markdownComponents }) {
  return (
    <div className="response-copy">
      <Markdown remarkPlugins={[remarkGfm, ...remarkPlugins]} rehypePlugins={rehypePlugins}
        components={markdownComponents ? { ...components, ...markdownComponents } : components} skipHtml disallowedElements={['img']}>
        {text}
      </Markdown>
    </div>
  )
}
