import { ArrowRight, BookOpen, Map, Plus } from 'lucide-react'
import { HANDBOOKS } from '../lib/handbooks'
import { currentStreak, dayKey, formatDay, formatMinutes, totalMinutes, weekOf } from '../lib/study'
import { TaskList } from './Planner'
import { HandbookShelf } from './Handbooks'
import { HandbookRevision } from './HandbookRevision'

export function StudyChart({ sessions, days, today }) {
  const minutesByDay = days.map((day) => totalMinutes(sessions.filter((session) => session.date === day)))
  const max = Math.max(60, Math.ceil(Math.max(...minutesByDay) / 60) * 60)
  const ticks = [max, max * 2 / 3, max / 3, 0]
  return (
    <figure className="study-chart" aria-label="Daily focus time in minutes">
      <div className="chart-axis" aria-hidden="true">{ticks.map((tick) => <span key={tick}>{tick ? tick + 'm' : '0'}</span>)}</div>
      <div className="chart-grid">
        <div className="chart-lines" aria-hidden="true">{ticks.map((tick) => <span key={tick} />)}</div>
        {days.map((day, index) => (
          <div className={'chart-column' + (day === today ? ' chart-today' : '')} key={day} aria-label={formatDay(day) + ', ' + minutesByDay[index] + ' minutes'} role="img" title={formatDay(day) + ' · ' + formatMinutes(minutesByDay[index])}>
            <div className="chart-track"><span className={minutesByDay[index] ? 'chart-bar' : 'chart-zero'} style={{ '--value': (minutesByDay[index] / max * 100) + '%' }} /></div>
            <span className="chart-day">{formatDay(day, { weekday: 'short' })}</span>
          </div>
        ))}
      </div>
    </figure>
  )
}

export default function Dashboard({ workspace, today, onNew, onEdit }) {
  const { tasks, sessions, settings, lastHandbook } = workspace
  const lastBook = HANDBOOKS.find(({ id }) => id === lastHandbook?.bookId)
  const days = weekOf(today)
  const minutes = totalMinutes(sessions.filter((session) => days.includes(session.date)))
  const completedThisWeek = tasks.filter((task) => task.completedAt && days.includes(dayKey(new Date(task.completedAt)))).length
  const due = tasks.filter((task) => task.date === today || (task.date < today && !task.completedAt))
  const complete = due.filter((task) => task.completedAt).length
  const streak = currentStreak(sessions, today)

  return (
    <div className="desk">
      <header className="desk-heading">
        <div>
          <p className="desk-date"><time dateTime={today}>{formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' })}</time></p>
          <h1>Today’s desk</h1>
        </div>
        <div className="desk-actions">
          <a className="secondary-link" href="#roadmap"><Map size={16} /> {settings.learningTrack}</a>
          <button className="button button-primary" onClick={onNew}><Plus size={17} /> New task</button>
        </div>
      </header>

      {lastBook && settings.showContinue !== false && (
        <section className="panel continue-study" data-book={lastBook.id} aria-labelledby="continue-study-title">
          <span className="continue-study-icon"><BookOpen size={20} aria-hidden="true" /></span>
          <div>
            <h2 id="continue-study-title">Continue studying</h2>
            <p><strong>{lastBook.title}</strong>{lastHandbook.chapter && <span>{lastHandbook.chapter}</span>}</p>
          </div>
          <a className="button button-outline" href={'#handbooks/' + lastBook.id + (lastHandbook.path ? '/resume' + lastHandbook.path : '')}>
            Continue <ArrowRight size={15} aria-hidden="true" />
          </a>
        </section>
      )}

      {settings.showRevision !== false && <HandbookRevision items={workspace.revisionItems} today={today} />}
      <HandbookShelf key={settings.handbookAutoScroll !== false ? 'auto' : 'manual'} onHome autoScroll={settings.handbookAutoScroll !== false} />

      <div className="desk-grid">
        <section className="panel today-sheet" aria-label="Today’s plan">
          <header className="panel-header">
            <h2>Today’s plan</h2>
            {due.length > 0 && <small>{complete} / {due.length} done</small>}
          </header>
          {due.length ? <TaskList tasks={due} limit={4} today={today} showDate onEdit={onEdit} /> : (
            <div className="plan-empty">
              <button className="plan-add" type="button" onClick={onNew}><span><Plus size={14} /></span> Add your first task for today</button>
            </div>
          )}
          <footer className="sheet-footer">
            <a className="secondary-link" href="#planner">Open planner <ArrowRight size={15} /></a>
            {due.length > 4 && <small>Showing 4 of {due.length} tasks</small>}
          </footer>
        </section>

        <section className="panel week-sheet" aria-label="This week">
          <header className="panel-header">
            <div><h2>This week</h2><p>{formatDay(days[0])} – {formatDay(days[6])}</p></div>
            <a className="secondary-link" href="#progress">View progress <ArrowRight size={15} /></a>
          </header>
          <StudyChart sessions={sessions} days={days} today={today} />
          <dl className="week-totals">
            <div>
              <dt>Focus time <small>Goal {formatMinutes(settings.weeklyGoal)}</small></dt>
              <dd><span>{formatMinutes(minutes)}</span><progress className="week-goal" value={Math.min(minutes, settings.weeklyGoal)} max={settings.weeklyGoal} aria-label="Weekly focus goal" /></dd>
            </div>
            <div><dt>Tasks completed</dt><dd>{completedThisWeek}</dd></div>
            <div><dt>Study streak</dt><dd>{streak} {streak === 1 ? 'day' : 'days'}</dd></div>
          </dl>
        </section>
      </div>
    </div>
  )
}
