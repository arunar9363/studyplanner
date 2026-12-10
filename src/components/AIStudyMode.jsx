import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, CircleHelp, FileText, Layers, ListChecks, RotateCcw } from 'lucide-react'
import { PageHeading, TrackPicker } from './ui'
import { practice } from '../lib/practice'
import {
  AI_TRACK, BACKEND_TRACK, BUSINESS_ANALYSIS_TRACK, DATA_ANALYSIS_TRACK,
  DATA_ENGINEERING_TRACK, DEVOPS_TRACK, FRONTEND_TRACK, QA_TRACK, SOFTWARE_TRACK,
} from '../lib/tracks'
import { requestStudy } from '../services/studyApi'

const StudyResponse = lazy(() => import('./StudyResponse'))

const tools = [
  { id: 'quiz', label: 'Practice quiz', icon: ListChecks, prompt: 'Quiz topic', action: 'Generate quiz', limit: 200 },
  { id: 'cards', label: 'Flashcards', icon: Layers, prompt: 'Flashcard topic', action: 'Generate flashcards', limit: 200 },
  { id: 'doubt', label: 'Ask a question', icon: CircleHelp, prompt: 'Your question', action: 'Ask Groq', limit: 2000 },
  { id: 'notes', label: 'Summarise notes', icon: FileText, prompt: 'Your notes', action: 'Summarise notes', limit: 12000 },
]

const examples = {
  [SOFTWARE_TRACK]: {
    quiz: 'E.g. Data structures and Big O',
    cards: 'E.g. Database transactions',
    doubt: 'E.g. How do I make a POST request safe to retry?',
    notes: 'Paste your design notes, code review notes, or what you learned while debugging.',
  },
  [AI_TRACK]: {
    quiz: 'E.g. Model evaluation metrics',
    cards: 'E.g. Embeddings and semantic search',
    doubt: 'E.g. How can I tell whether retrieval is causing incorrect answers?',
    notes: 'Paste your experiment notes, evaluation results, or model design notes.',
  },
  [DATA_ANALYSIS_TRACK]: {
    quiz: 'E.g. SQL window functions and ranking',
    cards: 'E.g. Data quality and reconciliation',
    doubt: 'E.g. How do I check whether a join inflated sales totals?',
    notes: 'Paste your metric definitions, analysis notes, or experiment results.',
  },
  [DATA_ENGINEERING_TRACK]: {
    quiz: 'E.g. Change data capture and incremental loads',
    cards: 'E.g. Airflow retries and backfills',
    doubt: 'E.g. How can I replay a late refund without duplicating a fact row?',
    notes: 'Paste your pipeline design, validation results, or incident notes.',
  },
  [QA_TRACK]: {
    quiz: 'E.g. Boundary values and state transitions',
    cards: 'E.g. Playwright locators and assertions',
    doubt: 'E.g. How do I verify that a retried order request creates only one order?',
    notes: 'Paste your test plan, defect evidence, or automation notes.',
  },
  [DEVOPS_TRACK]: {
    quiz: 'E.g. Kubernetes probes and rollout troubleshooting',
    cards: 'E.g. Terraform state, locking and drift',
    doubt: 'E.g. Why does a Pod report healthy but receive no traffic?',
    notes: 'Paste your infrastructure design, rollout evidence, or incident notes.',
  },
  [FRONTEND_TRACK]: {
    quiz: 'E.g. React state and browser rendering',
    cards: 'E.g. Accessibility and Core Web Vitals',
    doubt: 'E.g. How do I keep an older search request from replacing a newer result?',
    notes: 'Paste your component design, browser trace, or accessibility notes.',
  },
  [BACKEND_TRACK]: {
    quiz: 'E.g. Database transactions and request idempotency',
    cards: 'E.g. PostgreSQL indexes and cursor pagination',
    doubt: 'E.g. How can I protect an update from an older ticket version?',
    notes: 'Paste your API contract, service design, or troubleshooting notes.',
  },
  [BUSINESS_ANALYSIS_TRACK]: {
    quiz: 'E.g. Requirements, process mapping and UAT',
    cards: 'E.g. Acceptance criteria, priorities and traceability',
    doubt: 'E.g. How can I distinguish a failed UAT case from a new requirement?',
    notes: 'Paste your stakeholder notes, requirements, or pilot evaluation.',
  },
}

function Quiz({ questions }) {
  const [answers, setAnswers] = useState([])
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState(null)
  const checked = answers.length > index
  const question = questions[index]
  const score = answers.filter((answer, step) => answer === questions[step].answerIndex).length

  if (!question) return (
    <div className="quiz-result">
      <span className="stat-icon tone-ink"><ListChecks size={23} /></span>
      <h3>{score} / {questions.length} correct</h3>
      <button className="button button-outline" onClick={() => { setAnswers([]); setIndex(0) }}><RotateCcw size={16} /> Try again</button>
    </div>
  )

  return (
    <div className="practice-body">
      <div className="result-progress"><span>Question {index + 1} of {questions.length}</span><progress aria-label="Quiz progress" value={answers.length} max={questions.length} /></div>
      <fieldset className="quiz-options">
        <legend>{question.question}</legend>
        {question.options.map((option, optionIndex) => {
          const isCorrect = checked && optionIndex === question.answerIndex
          const isIncorrect = checked && !isCorrect && answers[index] === optionIndex
          const state = isCorrect ? ' option-correct' : isIncorrect ? ' option-incorrect' : ''
          return (
            <label className={'quiz-option' + state} key={optionIndex}>
              <input type="radio" name="quiz-answer" checked={(checked ? answers[index] : selected) === optionIndex} disabled={checked} onChange={() => setSelected(optionIndex)} />
              <span>{option}</span>{isCorrect && <small>Correct answer</small>}{isIncorrect && <small>Your answer</small>}
            </label>
          )
        })}
      </fieldset>
      {checked && <p className="feedback" role="status">{question.explanation}</p>}
      <button className="button button-primary" disabled={selected === null} onClick={() => {
        if (!checked) {
          setAnswers([...answers, selected])
        } else {
          setIndex(index + 1)
          setSelected(null)
        }
      }}>{checked ? (answers.length === questions.length ? 'See result' : 'Next question') : 'Check answer'} <ArrowRight size={16} /></button>
    </div>
  )
}

function Flashcards({ cards }) {
  const [index, setIndex] = useState(0)
  const [revealed, reveal] = useState(false)
  function move(change) {
    setIndex(index + change)
    reveal(false)
  }
  return (
    <div className="practice-body">
      <div className="result-progress"><span>Card {index + 1} of {cards.length}</span><progress aria-label="Deck position" value={index + 1} max={cards.length} /></div>
      <div className="flashcard">
        <h3>{cards[index].question}</h3>
        {revealed && <p role="status">{cards[index].answer}</p>}
        <button className="button button-outline" onClick={() => reveal(!revealed)}>{revealed ? 'Hide answer' : 'Reveal answer'}</button>
      </div>
      <div className="spread">
        <button className="button button-outline" onClick={() => move(-1)} disabled={index === 0}><ChevronLeft size={16} /> Previous</button>
        <button className="button button-outline" onClick={() => move(1)} disabled={index === cards.length - 1}>Next <ChevronRight size={16} /></button>
      </div>
    </div>
  )
}

export default function AIStudyMode({ active, track, onTrackChange }) {
  const [mode, setMode] = useState('quiz')
  const [drafts, setDrafts] = useState({})
  const [results, setResults] = useState({})
  const [pending, setPending] = useState(null)
  const [error, setError] = useState(null)
  const controller = useRef(null)
  const tool = tools.find(({ id }) => id === mode)
  const ToolIcon = tool.icon
  const view = track + '/' + mode
  const text = drafts[view] || ''
  const result = results[view]
  const loading = pending === view
  const isPractice = mode === 'quiz' || mode === 'cards'

  useEffect(() => () => controller.current?.abort(), [])

  function cancel() {
    controller.current?.abort()
    controller.current = null
    setPending(null)
  }

  function show(items, title, generated = false) {
    setResults((previous) => ({ ...previous, [view]: { id: (previous[view]?.id || 0) + 1, items, title, generated } }))
  }

  function openSet(title, questions) {
    cancel()
    setError(null)
    const items = mode === 'quiz' ? questions : questions.map(({ question, explanation }) => ({ question, answer: explanation }))
    show(items, title)
  }

  function writeDraft(event) {
    const value = event.target.value
    setDrafts((previous) => ({ ...previous, [view]: value }))
  }

  async function generate(event) {
    event.preventDefault()
    if (loading || !text.trim()) return
    controller.current?.abort()
    const request = new AbortController()
    controller.current = request
    setPending(view)
    setError(null)
    try {
      const response = await requestStudy(mode, text.trim(), request.signal, track)
      if (!request.signal.aborted) show(response, isPractice ? text.trim() : mode === 'notes' ? 'Notes summary' : 'Explanation', true)
    } catch (error) {
      if (!request.signal.aborted) setError({ view, message: error.message || 'Request failed. Please try again.' })
    } finally {
      if (controller.current === request) {
        controller.current = null
        setPending(null)
      }
    }
  }

  return (
    <div className="study-workbook" hidden={!active}>
      <PageHeading title="Study tools" />
      <TrackPicker track={track} onChange={(next) => {
        if (next === track) return
        cancel()
        setError(null)
        onTrackChange(next)
      }} />
      <div className="tool-nav" aria-label="Study tools">
        {tools.map(({ id, label, icon: Icon }) => (
          <button key={id} aria-pressed={mode === id} onClick={() => {
            if (mode === id) return
            cancel()
            setError(null)
            setMode(id)
          }}><Icon size={19} /> {label}</button>
        ))}
      </div>
      <section className="panel practice-sheet">
        {isPractice && (
          <div className="built-in">
            <div><h2><BookOpen size={18} /> Built-in practice</h2><p>Pick a topic. Each set has three {mode === 'quiz' ? 'questions' : 'cards'}.</p></div>
            <div className="inline-actions">
              {Object.entries(practice[track]).map(([title, questions]) => (
                <button className="button button-outline" type="button" key={title} onClick={() => openSet(title, questions)}>{title}</button>
              ))}
            </div>
          </div>
        )}
        <form className="form-stack tool-form" onSubmit={generate}>
          <label>{tool.prompt}
            {isPractice ? (
              <input value={text} maxLength={tool.limit} onChange={writeDraft} placeholder={examples[track][mode]} required />
            ) : (
              <textarea value={text} rows={mode === 'notes' ? 7 : 4} maxLength={tool.limit} onChange={writeDraft} placeholder={examples[track][mode]} required />
            )}
          </label>
          <div className="inline-actions">
            <button className="button button-primary" disabled={loading || !text.trim()}>{loading ? 'Working…' : tool.action}</button>
            {loading && <button type="button" className="button button-outline" onClick={cancel}>Cancel</button>}
          </div>
          {error?.view === view && <p className="notice notice-danger" role="alert">{error.message}</p>}
          {!isPractice && <p className="field-note">Submitted text is sent to Groq.</p>}
        </form>
      </section>
      {result && (
        <section className={isPractice ? 'panel spaced-panel' : 'panel spaced-panel study-response'} aria-label={result.title}>
          <header className="panel-header">
            {!isPractice && <span className="stat-icon tone-ink"><ToolIcon size={18} aria-hidden="true" /></span>}
            <div><h2>{result.title}</h2><p>{result.generated ? 'Generated by Groq' : 'Built-in practice'}</p></div>
          </header>
          {mode === 'quiz' && <Quiz key={view + result.id} questions={result.items} />}
          {mode === 'cards' && <Flashcards key={view + result.id} cards={result.items} />}
          {!isPractice && (
            <Suspense fallback={<p className="response-copy" role="status">Loading response…</p>}>
              <StudyResponse text={result.items} />
            </Suspense>
          )}
        </section>
      )}
    </div>
  )
}
