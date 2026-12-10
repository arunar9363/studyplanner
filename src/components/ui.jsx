import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { LEARNING_TRACKS, TRACKS } from '../lib/tracks'

export function Dialog({ title, onClose, children, className }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    const previousFocus = document.activeElement
    element.showModal()
    element.querySelector('[data-dialog-autofocus]')?.focus()
    return () => {
      element.close()
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus()
      }
    }
  }, [])
  return (
    <dialog ref={dialog} className={className ? 'dialog ' + className : 'dialog'} aria-label={title} onCancel={(event) => {
      event.preventDefault()
      onClose()
    }}>
      <div className="dialog-heading">
        <h2>{title}</h2>
        <button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button>
      </div>
      {children}
    </dialog>
  )
}

export function PageHeading({ title, description, action }) {
  return (
    <div className="page-heading">
      <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {action}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, children }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={22} strokeWidth={1.6} /></div>
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {children}
    </div>
  )
}

export function TrackOptions() {
  return TRACKS.map((track) => <option key={track}>{track}</option>)
}

export function TrackLabel({ track }) {
  return <span className="track-label" data-track={track}><i />{track}</span>
}

export function TrackPicker({ track, onChange }) {
  return (
    <div className="track-picker" role="group" aria-label="Learning track">
      {LEARNING_TRACKS.map((option) => (
        <button type="button" key={option} aria-pressed={track === option} onClick={() => onChange(option)}>{option}</button>
      ))}
    </div>
  )
}
