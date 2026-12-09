import { useEffect, useState } from 'react'
import { ArrowRight, Check, Plus } from 'lucide-react'
import { fetchHandbook, HANDBOOKS } from '../lib/handbooks'
import { readHandbookSchedule } from '../lib/roadmaps'
import { addDays, formatDay } from '../lib/study'
import { PageHeading } from './ui'

function roadmapPath(bookId, short) {
  return '#roadmap/' + bookId + (short ? '/7-day' : '')
}

function PlanDays({ book, plan, routine, tasks, today, onPlan }) {
  const taskByStep = new Map(tasks.map((task) => [task.roadmapStep, task]))
  const days = plan.days.map((day) => {
    const id = 'handbook:' + book.id + ':' + plan.length + ':' + day.number
    return { ...day, id, task: taskByStep.get(id) }
  })
  const scheduled = days.find((day) => day.task?.date)
  const [start, setStart] = useState(() => scheduled ? addDays(scheduled.task.date, 1 - scheduled.number) : today)
  const done = days.filter((day) => day.task?.completedAt).length
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, index) => days.slice(index * 7, index * 7 + 7))

  return (
    <section className="panel roadmap-sheet" aria-label={book.title + ' ' + plan.title}>
      <header className="panel-header">
        <div>
          <h2>{plan.title}</h2>
          {plan.note && <p>{plan.note}</p>}
        </div>
        <div className="roadmap-status">
          <span>{done} of {days.length} days complete</span>
          <progress aria-label="Roadmap completion" max={days.length} value={done} />
        </div>
      </header>
      <div className="roadmap-start">
        <label className="roadmap-date">Start date <input type="date" min="1900-01-01" max="9999-12-11" value={start} required onChange={(event) => {
          if (event.target.validity.valid) setStart(event.target.value)
        }} /></label>
        <p>New planner tasks use this date and the day’s position in the plan.</p>
      </div>
      {routine && (
        <details className="roadmap-routine">
          <summary>Daily routine from the handbook</summary>
          <p>{routine}</p>
        </details>
      )}
      <div className="roadmap-weeks">
        {weeks.map((week, index) => (
          <section key={week[0].number} className="roadmap-week" aria-label={'Week ' + (index + 1)}>
            {weeks.length > 1 && <h3>Week {index + 1}<small>Days {week[0].number}–{week.at(-1).number}</small></h3>}
            <ol className="roadmap-list" start={week[0].number}>
              {week.map((day) => {
                const date = day.task?.date || addDays(start, day.number - 1)
                return (
                  <li key={day.id}>
                    <div className="roadmap-step">
                      <div>
                        <div className="roadmap-day"><span>Day {day.number}</span><time dateTime={date}>{formatDay(date)}</time></div>
                        <p className="roadmap-focus">{day.focus}</p>
                      </div>
                      {day.task?.completedAt ? (
                        <span className="roadmap-done"><Check size={16} /> Complete</span>
                      ) : day.task ? (
                        <a className="secondary-link" href="#planner">In planner <ArrowRight size={14} /></a>
                      ) : (
                        <button className="button button-outline" type="button" onClick={() => onPlan({
                          date,
                          subject: book.track,
                          title: day.focus,
                          notes: book.title + ' handbook · ' + plan.title + ' · Day ' + day.number,
                          roadmapStep: day.id,
                        })}><Plus size={16} /> Add to planner</button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </div>
    </section>
  )
}

function HandbookPlan({ book, short, tasks, today, onPlan }) {
  const [schedule, setSchedule] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const request = new AbortController()
    fetchHandbook(book.id, request.signal)
      .then((source) => {
        if (!request.signal.aborted) setSchedule(readHandbookSchedule(source))
      })
      .catch(() => {
        if (!request.signal.aborted) setFailed(true)
      })
    return () => request.abort()
  }, [book.id, attempt])

  if (failed) return (
    <div className="notice notice-danger" role="alert">
      <p>The handbook’s study schedule couldn’t load.</p>
      <button className="text-button" type="button" onClick={() => {
        setFailed(false)
        setAttempt((previous) => previous + 1)
      }}>Try again</button>
    </div>
  )
  if (!schedule) return <p className="field-note" role="status">Opening study plan…</p>

  const plan = short ? schedule.short : schedule.full
  return <PlanDays key={plan.length} book={book} plan={plan} routine={schedule.routine} tasks={tasks} today={today} onPlan={onPlan} />
}

export default function Roadmap({ bookId, track, short, tasks, today, onPlan }) {
  const book = HANDBOOKS.find(({ id }) => id === bookId) || HANDBOOKS.find((source) => source.track === track)
  return (
    <div className="study-workbook">
      <PageHeading title="Interview roadmaps" action={<a className="secondary-link" href={'#handbooks/' + book.id + '/schedule'}>Open handbook schedule <ArrowRight size={15} /></a>} />
      <nav className="track-picker" aria-label="Handbook roadmaps">
        {HANDBOOKS.map((source) => (
          <a key={source.id} href={roadmapPath(source.id, short)} aria-current={source.id === book.id ? 'page' : undefined}>{source.title}</a>
        ))}
      </nav>
      <nav className="roadmap-duration" aria-label="Plan duration">
        <a href={roadmapPath(book.id, false)} aria-current={!short ? 'page' : undefined}>21-day plan</a>
        <a href={roadmapPath(book.id, true)} aria-current={short ? 'page' : undefined}>7-day plan</a>
      </nav>
      <HandbookPlan key={book.id} book={book} short={short} tasks={tasks} today={today} onPlan={onPlan} />
    </div>
  )
}
