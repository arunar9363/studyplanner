import { useEffect, useRef, useState } from 'react'
import { BookOpen, ChartNoAxesCombined, CircleCheck, CodeXml, Heart, Layers, Lightbulb, MessageSquarePlus, Send, SlidersHorizontal, Wrench } from 'lucide-react'
import { FEEDBACK_CATEGORIES, FEEDBACK_FEED_LIMIT, FEEDBACK_LIMIT } from '../lib/feedback'
import { studyApiUrl } from '../lib/siteOrigins'
import { makeId } from '../lib/study'
import { PageHeading } from './ui'

const postDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' })
const feedbackIcons = { feature: Lightbulb, improvement: SlidersHorizontal, issue: Wrench, appreciation: Heart }
const feedbackHues = { feature: '82deg', improvement: '232deg', issue: '32deg', appreciation: '345deg' }
const buildSteps = [
  {
    icon: BookOpen,
    title: 'From a handbook to a daily plan',
    text: 'I used React to build the planner, focus timer, journal, and study tools, with Vite handling the development server and production build. The roadmaps use the 7-day and 21-day schedules from the interview handbooks. When you complete a linked task in the planner, the roadmap reflects that progress.',
  },
  {
    icon: Layers,
    title: 'Practice alongside the material',
    text: 'I added built-in quizzes and flashcards for quick practice and connected Groq through a server endpoint for custom study help. The chapter tutor uses the topics and interview questions from the chapter you are reading. You can ask follow-ups in the same conversation when an example or trade-off needs a closer look.',
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Progress you can keep and share',
    text: 'I kept planner tasks, focus history, and journal entries in the browser. Shared study totals and feedback are stored on the server. The live app uses MongoDB Atlas, and local development can use SQLite.',
  },
]

async function requestFeedback(signal, payload) {
  const response = await fetch(studyApiUrl('/api/feedback'), {
    ...(payload && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok || !body) throw new Error(body?.error || 'Feedback is unavailable right now. Please try again.')
  return body
}

function BuildStory() {
  return (
    <article className="panel about-story">
      <header className="panel-header">
        <h2>How and why I built StudyDesk</h2>
        <CodeXml size={21} aria-hidden="true" />
      </header>
      <div className="about-story-body">
        <p>I built StudyDesk because interview prep can get scattered across reading lists, practice questions, and to-do apps. I wanted one place where you can decide what to study today, practise it, and know where to pick up tomorrow.</p>
        <ol className="about-steps" role="list" aria-label="How I built StudyDesk">
          {buildSteps.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <span className="about-step-icon"><Icon size={18} aria-hidden="true" /></span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </article>
  )
}

export default function About({ profileKey, profileName }) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reload, setReload] = useState(0)
  const [category, setCategory] = useState('feature')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)
  const pending = useRef(null)
  const lastDraft = useRef(null)
  const feedbackField = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    requestFeedback(controller.signal).then(({ posts }) => {
      if (!controller.signal.aborted) setPosts(posts)
    }).catch((error) => {
      if (!controller.signal.aborted) setLoadError(error.message)
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [reload])

  useEffect(() => () => pending.current?.abort(), [])

  function retryFeed() {
    setLoadError('')
    setLoading(true)
    setReload((version) => version + 1)
  }

  async function submit(event) {
    event.preventDefault()
    const text = message.trim()
    if (!text || text.length > FEEDBACK_LIMIT || pending.current || loading) return

    const draft = lastDraft.current
    const requestId = draft?.category === category && draft.message === text ? draft.requestId : makeId()
    lastDraft.current = { category, message: text, requestId }
    const controller = new AbortController()
    pending.current = controller
    setSaving(true)
    setResult(null)
    try {
      const { post } = await requestFeedback(controller.signal, { profileKey, profileName, category, message: text, requestId })
      if (controller.signal.aborted) return
      setPosts((current) => [post, ...current.filter(({ id }) => id !== post.id)].slice(0, FEEDBACK_FEED_LIMIT))
      setMessage('')
      lastDraft.current = null
      setResult({ message: 'Thank you for submitting your valuable feedback!' })
      if (loadError) retryFeed()
    } catch (error) {
      if (!controller.signal.aborted) setResult({ message: error.message, error: true })
    } finally {
      if (pending.current === controller) pending.current = null
      if (!controller.signal.aborted) setSaving(false)
    }
  }

  return (
    <div className="about-page">
      <div className="about-intro">
        <PageHeading title="About StudyDesk" description="A workspace for software engineering and AI engineering interview preparation."
          action={<button className="button about-intro-action" type="button" onClick={() => {
            feedbackField.current?.focus({ preventScroll: true })
            feedbackField.current?.scrollIntoView({ block: 'center' })
          }}><MessageSquarePlus size={17} aria-hidden="true" /> Share feedback</button>} />
      </div>
      <div className="about-grid">
        <BuildStory />
        <section className="panel about-feedback" aria-labelledby="about-feedback-title">
          <header className="panel-header">
            <div>
              <h2 id="about-feedback-title">Help improve StudyDesk</h2>
              <p>Please take a moment to fill out the feedback form and share your suggestions. What should I add next, improve, or fix?</p>
            </div>
            <MessageSquarePlus size={21} aria-hidden="true" />
          </header>
          <form className="form-stack about-feedback-form" onSubmit={submit} aria-busy={saving}>
            <fieldset className="about-categories" disabled={saving}>
              <legend>Feedback type</legend>
              <div className="about-category-grid">
                {Object.entries(FEEDBACK_CATEGORIES).map(([key, label]) => {
                  const Icon = feedbackIcons[key]
                  return (
                    <label className="about-category feedback-tone" key={key} style={{ '--feedback-hue': feedbackHues[key] }}>
                      <input type="radio" name="feedback-category" value={key} checked={category === key} onChange={() => setCategory(key)} />
                      <Icon size={17} aria-hidden="true" />
                      <span>{label}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
            <label>Your feedback
              <textarea ref={feedbackField} rows={5} value={message} onChange={(event) => setMessage(event.target.value)}
                maxLength={FEEDBACK_LIMIT} disabled={saving} required />
              <small>{FEEDBACK_LIMIT.toLocaleString('en-IN')} characters maximum</small>
            </label>
            <p className="field-note">Other StudyDesk users can see your post under the name <strong>{profileName}</strong>.</p>
            {result?.error && <p className="notice notice-danger" role="alert">{result.message}</p>}
            <div>
              <div role="status">
                {result && !result.error && (
                  <div className="notice about-feedback-success feedback-tone">
                    <CircleCheck size={22} aria-hidden="true" />
                    <strong>{result.message}</strong>
                  </div>
                )}
              </div>
              <button className="button button-primary" disabled={saving || loading || !message.trim()}>
                {saving ? 'Posting…' : 'Post feedback'} <Send size={16} aria-hidden="true" />
              </button>
            </div>
          </form>
        </section>
      </div>
      <section className="panel spaced-panel about-posts" aria-labelledby="recent-feedback-title">
        <header className="panel-header"><h2 id="recent-feedback-title">Recent feedback</h2></header>
        {loading && <p className="about-feed-note" role="status">Loading feedback…</p>}
        {loadError && (
          <div className="about-feed-note">
            <p role="alert">{loadError}</p>
            <button className="text-button" type="button" onClick={retryFeed}>Reload feedback</button>
          </div>
        )}
        {!loading && !loadError && !posts.length && <p className="about-feed-note">Be the first to share an idea or point out something to improve.</p>}
        {posts.length > 0 && (
          <ul className="about-post-list">
            {posts.map(({ id, name, category, message, postedAt }, index) => (
              <li className="about-post feedback-tone" key={id} style={{ '--feedback-hue': ((228 + index * 137.5) % 360) + 'deg' }}>
                <div className="about-post-meta">
                  <span className="about-post-initial" aria-hidden="true">{Array.from(name)[0]?.toUpperCase()}</span>
                  <div className="about-post-author">
                    <strong>{name}</strong>
                    <span className="about-post-category">{FEEDBACK_CATEGORIES[category]}</span>
                  </div>
                  <time dateTime={postedAt}>{postDate.format(new Date(postedAt))}</time>
                </div>
                <p>{message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
