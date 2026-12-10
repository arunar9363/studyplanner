import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, ListChecks, MessageCircle, Send, X } from 'lucide-react'
import { getBuiltInHandbookReply } from '../lib/handbookBuiltIn'
import { recentTutorHistory, TUTOR_QUESTION_LIMIT } from '../lib/handbookTutor'
import { requestHandbookTutor } from '../services/studyApi'

const HandbookResponse = lazy(() => import('./HandbookResponse'))

const actions = {
  explain: { button: 'See explanations for these topics', label: 'Topic explanations', icon: BookOpen },
  answers: { button: 'See interview answers', label: 'Interview answers', icon: ListChecks },
}

function scrollToTurn(thread, index) {
  const turn = thread?.querySelector('[data-tutor-turn="' + index + '"]')
  turn?.scrollIntoView({ block: 'start' })
}

function revealChat(heading) {
  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView({ block: 'start' })
}

function secondsUntil(retryAt) {
  return Math.max(0, Math.ceil(((retryAt ?? 0) - Date.now()) / 1000))
}

export default function HandbookTutor({ chapter, track }) {
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState([])
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(null)
  const [error, setError] = useState(null)
  const [retrySeconds, setRetrySeconds] = useState(0)
  const [selectedTurn, setSelectedTurn] = useState(0)
  const request = useRef(null)
  const heading = useRef(null)
  const thread = useRef(null)
  const followUp = useRef(null)
  const opener = useRef(null)
  const panelId = 'chapter-tutor-' + chapter.id
  const retryAt = error?.retryAt
  const isCoolingDown = retrySeconds > 0
  const builtIn = {
    explain: getBuiltInHandbookReply(chapter.context, 'explain'),
    answers: getBuiltInHandbookReply(chapter.context, 'answers'),
  }

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (open) revealChat(heading.current)
  }, [open])
  useEffect(() => {
    if (open && selectedTurn > 0) scrollToTurn(thread.current, selectedTurn)
  }, [open, selectedTurn, pending, turns.length])
  useEffect(() => {
    if (!retryAt) return undefined
    const timer = window.setInterval(() => {
      const seconds = secondsUntil(retryAt)
      setRetrySeconds(seconds)
      if (!seconds) window.clearInterval(timer)
    }, 250)
    return () => window.clearInterval(timer)
  }, [retryAt])

  async function ask(message) {
    if (request.current || secondsUntil(retryAt)) return
    const controller = new AbortController()
    request.current = controller
    setPending(message)
    setError(null)
    setRetrySeconds(0)
    setSelectedTurn(turns.length)
    try {
      const history = message.action === 'chat' ? recentTutorHistory(turns) : []
      const reply = await requestHandbookTutor(chapter.context, track, message, history, controller.signal)
      if (controller.signal.aborted) return
      setTurns((previous) => [...previous, { ...message, reply }])
      if (message.action === 'chat') setDraft('')
    } catch (problem) {
      if (!controller.signal.aborted) {
        setError({ message, description: problem.message, retryAt: problem.retryAt })
        setRetrySeconds(secondsUntil(problem.retryAt))
      }
    } finally {
      if (request.current === controller) {
        request.current = null
        setPending(null)
      }
    }
  }

  function openAction(action, button) {
    opener.current = button
    if (open) revealChat(heading.current)
    setOpen(true)
    const previous = turns.findIndex((turn) => turn.action === action)
    if (previous >= 0) {
      setSelectedTurn(previous)
      if (previous > 0) scrollToTurn(thread.current, previous)
    } else if (builtIn[action]) {
      setSelectedTurn(turns.length)
      setTurns((current) => [...current, { action, text: '', reply: builtIn[action] }])
    } else {
      void ask({ action, text: '' })
    }
  }

  function closeChat() {
    setOpen(false)
    opener.current?.focus()
  }

  return (
    <>
      {Object.entries(actions).map(([action, { button, icon: Icon }]) => createPortal(
        <button type="button" data-tutor-action={action} aria-controls={panelId} aria-expanded={open}
          disabled={!builtIn[action] && !turns.some((turn) => turn.action === action)
            && (isCoolingDown || Boolean(pending && pending.action !== action))}
          onClick={(event) => openAction(action, event.currentTarget)}>
          <Icon size={16} aria-hidden="true" /> {button}
        </button>,
        chapter[action],
        action,
      ))}
      {createPortal(
        <div className="chapter-tutor" id={panelId} hidden={!open} role="region" aria-labelledby={panelId + '-title'}>
          {open && (
            <>
              <header className="chapter-tutor-header">
                <div>
                  <h3 id={panelId + '-title'} tabIndex={-1} ref={heading}>Chapter tutor</h3>
                  <p>{chapter.context.title}</p>
                </div>
                <div className="chapter-tutor-header-actions">
                  <button type="button" className="chapter-tutor-jump" onClick={() => {
                    followUp.current?.focus({ preventScroll: true })
                    followUp.current?.scrollIntoView({ block: 'center' })
                  }}><MessageCircle size={16} aria-hidden="true" /> Ask a follow-up</button>
                  <button type="button" className="chapter-tutor-close" onClick={closeChat} aria-label="Close chapter tutor"><X size={18} aria-hidden="true" /></button>
                </div>
              </header>
              <div className="chapter-tutor-thread" role="region" aria-label="Chapter conversation" ref={thread}>
                {turns.map(({ action, text, reply }, index) => (
                  <article className="chapter-tutor-turn" key={index} data-tutor-turn={index}>
                    <div className="chapter-tutor-message">{actions[action]?.label ?? text}</div>
                    <Suspense fallback={<p role="status">Formatting the reply…</p>}><HandbookResponse text={reply} /></Suspense>
                  </article>
                ))}
                {pending && (
                  <div className="chapter-tutor-turn" data-tutor-turn={turns.length}>
                    <div className="chapter-tutor-message">{actions[pending.action]?.label ?? pending.text}</div>
                    <p className="chapter-tutor-status" role="status">Groq is preparing your reply…</p>
                  </div>
                )}
              </div>
              {error && (
                <div className="chapter-tutor-error">
                  <p role="alert">{isCoolingDown ? 'The chapter tutor is busy. Retry when the timer ends.' : retryAt ? 'You can retry your request.' : error.description}</p>
                  <button type="button" disabled={isCoolingDown} onClick={() => ask(error.message)}>
                    {isCoolingDown ? `Retry in ${retrySeconds}s` : 'Retry'}
                  </button>
                </div>
              )}
              <form className="chapter-tutor-form" onSubmit={(event) => {
                event.preventDefault()
                if (draft.trim()) void ask({ action: 'chat', text: draft.trim() })
              }}>
                <label htmlFor={panelId + '-question'}>Ask a follow-up</label>
                <textarea id={panelId + '-question'} ref={followUp} value={draft} onChange={(event) => setDraft(event.target.value)}
                  disabled={pending?.action === 'chat'} maxLength={TUTOR_QUESTION_LIMIT} rows={2}
                  placeholder="What would this look like in a real project?" required />
                <div className="chapter-tutor-form-actions">
                  <small>Chapter context and chat messages are sent to Groq.</small>
                  <button className="chapter-tutor-send" type="submit" disabled={Boolean(pending) || isCoolingDown || !draft.trim()}>
                    Send <Send size={15} aria-hidden="true" />
                  </button>
                </div>
              </form>
            </>
          )}
        </div>,
        chapter.chat,
      )}
    </>
  )
}
