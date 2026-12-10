import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { HANDBOOKS } from '../lib/handbooks'
import { prepareHandbookSearch, searchHandbooks } from '../lib/handbookSearch'
import { Dialog } from './ui'

const pageSize = 12

export default function HandbookSearch({ onClose, onOpenResult }) {
  const [index, setIndex] = useState(null)
  const [query, setQuery] = useState('')
  const [bookId, setBookId] = useState('')
  const [visibleCount, setVisibleCount] = useState(pageSize)
  const [failed, setFailed] = useState(false)
  const results = useMemo(() => index ? searchHandbooks(index, query, bookId) : [], [index, query, bookId])

  useEffect(() => {
    let active = true
    import('virtual:handbook-search-index').then(({ default: chapters }) => {
      if (active) setIndex(prepareHandbookSearch(chapters))
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => { active = false }
  }, [])

  const hasQuery = Boolean(query.trim())
  let status = 'Search by a topic or interview question.'
  if (!index) status = 'Loading handbook index…'
  else if (hasQuery) {
    status = results.length
      ? results.length + (results.length === 1 ? ' matching chapter' : ' matching chapters')
      : 'No chapters match. Try another keyword or choose a different role.'
  }

  return (
    <Dialog title="Search handbooks" className="handbook-search-dialog" onClose={onClose}>
      <form role="search" className="handbook-search-form" onSubmit={(event) => {
        event.preventDefault()
        const first = results[0]
        if (first) onOpenResult(first)
      }}>
        <label className="handbook-search-keywords">
          <span>Keywords</span>
          <span className="handbook-search-input">
            <Search size={18} aria-hidden="true" />
            <input type="search" data-dialog-autofocus placeholder="Search handbooks and topics"
              value={query} maxLength={120} onChange={(event) => {
                setQuery(event.target.value)
                setVisibleCount(pageSize)
              }} />
          </span>
        </label>
        <label className="handbook-search-role">
          <span>Role</span>
          <select value={bookId} onChange={(event) => {
            setBookId(event.target.value)
            setVisibleCount(pageSize)
          }}>
            <option value="">All roles</option>
            {HANDBOOKS.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
          </select>
        </label>
      </form>
      {failed
        ? <p className="handbook-search-status" role="alert">Search couldn’t load. Close and reopen it to try again.</p>
        : <p className="handbook-search-status" role="status">{status}</p>}
      {!!results.length && (
        <ul className="handbook-search-results" aria-label="Matching chapters">
          {results.slice(0, visibleCount).map((result) => (
            <li key={result.href}>
              <a href={result.href} onClick={(event) => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
                event.preventDefault()
                onOpenResult(result)
              }}>
                <span>
                  <small className="handbook-result-role">{result.bookTitle}</small>
                  <strong>{result.chapterTitle}</strong>
                  {result.match && <small className="handbook-result-match">{result.match.kind} · {result.match.label}</small>}
                </span>
                <ArrowRight size={17} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {results.length > visibleCount && (
        <button type="button" className="button button-outline handbook-search-more"
          onClick={() => setVisibleCount((count) => count + pageSize)}>
          Show more chapters
        </button>
      )}
    </Dialog>
  )
}
