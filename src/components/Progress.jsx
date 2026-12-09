import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Plus } from 'lucide-react'
import { addDays, asDate, dayKey, formatDay, formatMinutes, makeId, totalMinutes, weekOf } from '../lib/study'
import { updateWorkspace } from '../lib/workspace'
import { StudyChart } from './Dashboard'
import { Dialog, EmptyState, PageHeading, TrackLabel, TrackOptions } from './ui'

function moveMonth(key, change) {
  const date = asDate(key)
  date.setDate(1)
  date.setMonth(date.getMonth() + change)
  return dayKey(date)
}

function Calendar({ month, selected, today, changeMonth, select, sessions }) {
  const first = moveMonth(month, 0)
  const days = Array.from({ length: 42 }, (_, index) => addDays(weekOf(first)[0], index))
  const activeDates = new Set(sessions.map((session) => session.date))
  const prefix = first.slice(0, 7)
  return (
    <section className="panel log-sheet">
      <div className="panel-header">
        <h2>{formatDay(first, { month: 'long', year: 'numeric' })}</h2>
        <div className="inline-actions">
          <button className="icon-button bordered" aria-label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeft size={17} /></button>
          <button className="icon-button bordered" aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={17} /></button>
        </div>
      </div>
      <div className="calendar-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((letter, index) => <span key={index} className="calendar-weekday" aria-hidden="true">{letter}</span>)}
        {days.map((date) => (
          <button
            key={date}
            className={date.startsWith(prefix) ? '' : 'outside-month'}
            aria-label={formatDay(date, { day: 'numeric', month: 'long', year: 'numeric' }) + (activeDates.has(date) ? ', study logged' : '')}
            aria-current={date === today ? 'date' : undefined}
            aria-pressed={date === selected}
            onClick={() => select(date)}
          >
            {asDate(date).getDate()}{activeDates.has(date) && <i />}
          </button>
        ))}
      </div>
    </section>
  )
}

function LogEditor({ date, today, track, onClose, onSave }) {
  return (
    <Dialog title="Log study time" onClose={onClose}>
      <form className="form-stack" onSubmit={(event) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const date = fields.get('date')
        const session = { id: makeId(), date, endedAt: Date.now(), minutes: Number(fields.get('minutes')), subject: fields.get('subject'), label: fields.get('label').trim() }
        updateWorkspace((workspace) => ({ ...workspace, sessions: [session, ...workspace.sessions] }))
        onSave(date)
      }}>
        <label>Date<input name="date" type="date" defaultValue={date > today ? today : date} max={today} required /></label>
        <div className="form-columns">
          <label>Minutes<input name="minutes" type="number" min="1" max="720" defaultValue="25" required /></label>
          <label>Track<select name="subject" defaultValue={track}><TrackOptions /></select></label>
        </div>
        <label>Topic <small>Optional</small><input name="label" maxLength={120} /></label>
        <div className="dialog-actions"><button className="button button-primary">Save session</button></div>
      </form>
    </Dialog>
  )
}

export default function Progress({ sessions, today, track, comparison, comparisonFirst }) {
  const [selected, select] = useState(today)
  const [month, setMonth] = useState(today)
  const [editorOpen, setEditorOpen] = useState(false)
  const dailySessions = sessions.filter((session) => session.date === selected)
  const days = weekOf(selected)
  const selectDate = (date) => {
    select(date)
    setMonth(date)
  }
  return (
    <>
      <PageHeading title="Study log" action={<button className="button button-primary" onClick={() => setEditorOpen(true)}><Plus size={18} /> Log study time</button>} />
      {comparisonFirst && comparison}
      <div className={comparisonFirst ? 'dashboard-grid progress-grid spaced-panel' : 'dashboard-grid progress-grid'}>
        <section className="panel log-sheet">
          <div className="panel-header">
            <div><h2>Weekly activity</h2><p>{formatDay(days[0])} – {formatDay(days[6])}</p></div>
            <strong className="value-inline">{formatMinutes(totalMinutes(sessions.filter((session) => days.includes(session.date))))}</strong>
          </div>
          <StudyChart sessions={sessions} days={days} today={today} />
        </section>
        <Calendar month={month} selected={selected} today={today} sessions={sessions} select={selectDate} changeMonth={(change) => selectDate(moveMonth(month, change))} />
      </div>
      {!comparisonFirst && comparison}
      <section className="panel spaced-panel">
        <div className="panel-header"><div><h2>{formatDay(selected, { weekday: 'long', month: 'long', day: 'numeric' })}</h2><p>{formatMinutes(totalMinutes(dailySessions))} logged</p></div><CalendarDays size={19} /></div>
        {dailySessions.length ? (
          <ul className="task-list">
            {dailySessions.map((session) => <li className="task-row" key={session.id}><span className="stat-icon tone-ink"><Clock3 size={17} /></span><div className="task-info"><strong>{session.label || 'Study session'}</strong><TrackLabel track={session.subject} /></div><strong>{formatMinutes(session.minutes)}</strong></li>)}
          </ul>
        ) : <EmptyState icon={Clock3} title="No study time logged" description="Completed focus sessions appear here." />}
      </section>
      {editorOpen && <LogEditor date={selected} today={today} track={track} onClose={() => setEditorOpen(false)} onSave={(date) => { selectDate(date); setEditorOpen(false) }} />}
    </>
  )
}
