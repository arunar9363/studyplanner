import { ArrowRight, Bookmark, Check } from 'lucide-react'
import { revisionKey } from '../lib/handbookRevision'
import { HANDBOOKS } from '../lib/handbooks'
import { updateWorkspace } from '../lib/workspace'

export function RevisionBookmark({ item, saved }) {
  const key = revisionKey(item)
  const pressed = saved.has(key)

  function toggleBookmark() {
    updateWorkspace((workspace) => ({
      ...workspace,
      revisionItems: workspace.revisionItems.some((entry) => revisionKey(entry) === key)
        ? workspace.revisionItems.filter((entry) => revisionKey(entry) !== key)
        : [...workspace.revisionItems, item],
    }))
  }

  return (
    <button type="button" className="revision-bookmark" aria-pressed={pressed}
      aria-label={`Save ${item.kind} for revision: ${item.title}`} onClick={toggleBookmark}>
      <Bookmark size={14} aria-hidden="true" /> {pressed ? 'Saved' : 'Save'}
    </button>
  )
}

export function HandbookRevision({ items, today }) {
  const available = items.flatMap((item) => {
    const book = HANDBOOKS.find(({ id }) => id === item.bookId)
    return book ? [{ ...item, bookTitle: book.title }] : []
  })
  if (!available.length) return null

  const due = available.filter((item) => item.reviewedOn !== today)
    .sort((first, second) => (first.reviewedOn ?? '').localeCompare(second.reviewedOn ?? ''))

  function markReviewed(key) {
    updateWorkspace((workspace) => ({
      ...workspace,
      revisionItems: workspace.revisionItems.map((item) =>
        revisionKey(item) === key ? { ...item, reviewedOn: today } : item),
    }))
  }

  return (
    <section className="panel handbook-revision" aria-labelledby="handbook-revision-title">
      <header className="panel-header">
        <h2 id="handbook-revision-title">Revise today</h2>
        <small aria-live="polite">{due.length ? `${due.length} to review` : 'Caught up for today'}</small>
      </header>
      {due.length > 0 && (
        <ul className="revision-list">
          {due.slice(0, 3).map((item) => {
            const key = revisionKey(item)
            return (
              <li className="revision-item" key={key}>
                <small>{item.bookTitle}</small>
                <p>{item.title}</p>
                {item.answer && (
                  <details className="revision-answer">
                    <summary>Reveal answer</summary>
                    <p><em>{item.answer}</em></p>
                  </details>
                )}
                <div className="revision-actions">
                  <a className="secondary-link" href={'#handbooks/' + item.bookId + '/chapter/' + item.chapterId}>
                    Open chapter <ArrowRight size={14} aria-hidden="true" />
                  </a>
                  <button className="text-button" type="button" onClick={() => markReviewed(key)}>
                    <Check size={15} aria-hidden="true" /> Mark reviewed
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
