import { useEffect, useRef, useState } from 'react'
import { BookOpen, MessageSquareText, Trash2 } from 'lucide-react'
import { formatDay, makeId } from '../lib/study'
import { updateWorkspace } from '../lib/workspace'
import { requestStudy } from '../services/studyApi'
import { Dialog, EmptyState, PageHeading, TrackLabel } from './ui'

export default function Journal({ entries, today, track, active }) {
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(null)
  const [error, setError] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const request = useRef(null)

  useEffect(() => () => request.current?.abort(), [])

  async function reflect(entry) {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setPending(entry.id)
    setError(null)
    try {
      const reflection = await requestStudy('journal', entry.text, controller.signal, entry.track)
      if (!controller.signal.aborted) {
        updateWorkspace((workspace) => ({
          ...workspace,
          journal: workspace.journal.map((item) => item.id === entry.id ? { ...item, reflection } : item),
        }))
      }
    } catch (error) {
      if (!controller.signal.aborted) setError({ id: entry.id, message: error.message })
    } finally {
      request.current = null
      setPending(null)
    }
  }

  return (
    <div hidden={!active}>
      <PageHeading title="Study journal" />
      <div className="journal-layout">
        <section className="panel journal-compose">
          <header className="panel-header"><div><h2>New entry</h2><p>{formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p></div><BookOpen size={19} /></header>
          <form className="form-stack tool-form" onSubmit={(event) => {
            event.preventDefault()
            if (!draft.trim()) return
            const entry = { id: makeId(), date: today, track, text: draft.trim() }
            updateWorkspace((workspace) => ({ ...workspace, journal: [entry, ...workspace.journal] }))
            setDraft('')
          }}>
            <label>How did today’s study go?<textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={4000} rows={5} placeholder="What did you build, what got stuck, and what will you try next?" required /></label>
            <div className="spread journal-save"><p className="field-note">Entries are saved in this browser.</p><button className="button button-primary" disabled={!draft.trim()}>Save entry</button></div>
          </form>
        </section>
        <section className="panel journal-history">
          <header className="panel-header"><h2>Past entries</h2><small>{entries.length}</small></header>
          {entries.length ? (
            <ul className="journal-list">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <div className="spread">
                    <strong>{formatDay(entry.date, { day: 'numeric', month: 'long', year: 'numeric' })}</strong>
                    <button className="icon-button" title="Delete entry" aria-label="Delete entry" onClick={() => setDeleteId(entry.id)}><Trash2 size={16} /></button>
                  </div>
                  {entry.track && <TrackLabel track={entry.track} />}
                  <p>{entry.text}</p>
                  {entry.reflection ? <div className="feedback"><strong>Groq reflection</strong><p>{entry.reflection}</p></div> : (
                    <button className="text-button" title="Send this entry to Groq" onClick={() => reflect(entry)} disabled={Boolean(pending)}><MessageSquareText size={16} /> {pending === entry.id ? 'Requesting reflection…' : 'Ask Groq to reflect'}</button>
                  )}
                  {error?.id === entry.id && <p className="notice notice-danger" role="alert">{error.message}</p>}
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={BookOpen} title="No entries yet" />}
        </section>
      </div>
      {active && deleteId && <Dialog title="Delete journal entry?" onClose={() => setDeleteId(null)}>
        <p className="field-note">The entry and any saved reflection will be permanently removed.</p>
        <div className="dialog-actions">
          <button className="button button-outline" onClick={() => setDeleteId(null)}>Cancel</button>
          <button className="button button-danger" onClick={() => {
            if (pending === deleteId) request.current?.abort()
            updateWorkspace((workspace) => ({ ...workspace, journal: workspace.journal.filter((entry) => entry.id !== deleteId) }))
            setDeleteId(null)
          }}>Delete entry</button>
        </div>
      </Dialog>}
    </div>
  )
}
