import { useState } from 'react'
import { Check, ClipboardList, Pencil, Play, Plus, Search } from 'lucide-react'
import { dayKey, formatDay, makeId, PRIORITIES } from '../lib/study'
import { GENERAL_TRACK, TRACKS } from '../lib/tracks'
import { updateWorkspace } from '../lib/workspace'
import { Dialog, EmptyState, PageHeading, TrackLabel, TrackOptions } from './ui'

function compareTasks(first, second) {
  return Number(Boolean(first.completedAt)) - Number(Boolean(second.completedAt))
    || first.date.localeCompare(second.date)
    || PRIORITIES.indexOf(second.priority) - PRIORITIES.indexOf(first.priority)
}

export function TaskList({ tasks, today, onEdit, onFocus, showDate = false, limit = tasks.length }) {
  return (
    <ul className="task-list">
      {[...tasks].sort(compareTasks).slice(0, limit).map((task) => (
        <li key={task.id} className={task.completedAt ? 'task-row is-done' : 'task-row'}>
          <button
            type="button"
            className="task-check"
            aria-pressed={Boolean(task.completedAt)}
            aria-label={'Complete ' + task.title}
            onClick={() => {
              const now = Date.now()
              updateWorkspace((workspace) => ({
                ...workspace,
                tasks: workspace.tasks.map((item) => item.id === task.id
                  ? { ...item, completedAt: item.completedAt ? null : now }
                  : item),
              }))
            }}
          >
            {task.completedAt && <Check size={14} strokeWidth={2.6} />}
          </button>
          <div className="task-info">
            <strong>{task.title}</strong>
            <div className="task-meta">
              <TrackLabel track={task.subject} />
              {task.priority === 'High' && <span className="priority-label">High priority</span>}
              {showDate && <span className={!task.completedAt && task.date < today ? 'priority-label' : ''}>{task.date === today ? 'Today' : formatDay(task.date)}</span>}
            </div>
          </div>
          {onFocus && !task.completedAt && <button className="icon-button" title="Focus on task" aria-label={'Focus on ' + task.title} onClick={() => onFocus(task)}><Play size={16} /></button>}
          <button className="icon-button" title="Edit task" aria-label={'Edit ' + task.title} onClick={() => onEdit(task)}><Pencil size={15} /></button>
        </li>
      ))}
    </ul>
  )
}

export function TaskEditor({ task, onClose }) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  return (
    <Dialog title={task.id ? 'Edit task' : 'New task'} onClose={onClose}>
      <form className="form-stack" onSubmit={(event) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const title = fields.get('title').trim()
        if (!title) {
          const input = event.currentTarget.elements.title
          input.setCustomValidity('Enter a task title.')
          input.reportValidity()
          return
        }
        const changes = {
          title,
          subject: fields.get('subject'),
          date: fields.get('date'),
          priority: fields.get('priority'),
          notes: fields.get('notes').trim(),
        }
        const id = task.id || makeId()
        updateWorkspace((workspace) => {
          const roadmapStep = task.roadmapStep
          if (!task.id && roadmapStep && workspace.tasks.some((item) => item.roadmapStep === roadmapStep)) return workspace
          return {
            ...workspace,
            tasks: task.id
              ? workspace.tasks.map((item) => item.id === id ? { ...item, ...changes } : item)
              : [...workspace.tasks, { ...changes, id, completedAt: null, roadmapStep }],
          }
        })
        onClose()
      }}>
        <label>Task<input name="title" defaultValue={task.title} required maxLength={120} placeholder="E.g. Write integration tests for the task API" onInput={(event) => event.currentTarget.setCustomValidity('')} /></label>
        <div className="form-columns">
          <label>Track<select name="subject" defaultValue={task.subject || GENERAL_TRACK}><TrackOptions /></select></label>
          <label>Priority<select name="priority" defaultValue={task.priority || 'Normal'}>{PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}</select></label>
        </div>
        <label>Due date<input type="date" name="date" required defaultValue={task.date || dayKey()} /></label>
        <label>Notes <small>Optional</small><textarea name="notes" maxLength={1000} rows={3} defaultValue={task.notes} /></label>
        {confirmDelete && <p className="notice notice-danger" role="status">Delete this task permanently?</p>}
        <div className="dialog-actions">
          {task.id && <button type="button" className="button button-danger push-left" onClick={() => {
            if (!confirmDelete) {
              setConfirmDelete(true)
              return
            }
            updateWorkspace((workspace) => ({ ...workspace, tasks: workspace.tasks.filter((item) => item.id !== task.id) }))
            onClose()
          }}>{confirmDelete ? 'Confirm delete' : 'Delete task'}</button>}
          <button type="button" className="button button-outline" onClick={onClose}>Cancel</button>
          <button className="button button-primary" type="submit">Save task</button>
        </div>
      </form>
    </Dialog>
  )
}

export default function Planner({ tasks, today, onNew, onEdit, onFocus }) {
  const [filter, setFilter] = useState('Open')
  const [track, setTrack] = useState('All tracks')
  const [search, setSearch] = useState('')
  const matches = tasks.filter((task) => {
    if (track !== 'All tracks' && task.subject !== track) return false
    if (filter === 'Open' && task.completedAt) return false
    if (filter === 'Done' && !task.completedAt) return false
    if (filter === 'Today' && (task.date > today || task.completedAt)) return false
    return (task.title + ' ' + task.notes).toLowerCase().includes(search.trim().toLowerCase())
  })
  return (
    <>
      <PageHeading title="Planner" action={<button className="button button-primary" onClick={onNew}><Plus size={18} /> New task</button>} />
      <section className="panel planner-sheet">
        <div className="panel-header">
          <h2>Study tasks</h2>
          <small>{tasks.filter((task) => !task.completedAt).length} open</small>
        </div>
        <div className="filters">
          <div className="segmented" aria-label="Task status">
            {['Open', 'Today', 'Done', 'All'].map((value) => <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>)}
          </div>
          <label className="search-field"><Search size={17} /><input aria-label="Search tasks" type="search" placeholder="Search tasks" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <select aria-label="Filter tasks by track" value={track} onChange={(event) => setTrack(event.target.value)}>
            {['All tracks', ...TRACKS].map((value) => <option key={value}>{value}</option>)}
          </select>
        </div>
        {matches.length ? <TaskList tasks={matches} today={today} showDate onEdit={onEdit} onFocus={onFocus} /> : (
          <EmptyState icon={ClipboardList} title={tasks.length ? 'No matching tasks' : 'Your planner is empty'} description={tasks.length ? 'Try another filter or search.' : 'Add a coding exercise, project milestone, or review task.'}>
            {!tasks.length && <button className="text-button" onClick={onNew}><Plus size={16} /> Add a task</button>}
          </EmptyState>
        )}
      </section>
    </>
  )
}
