import { Check, Pause, Play, RotateCcw } from 'lucide-react'
import { formatMinutes, MINUTE } from '../lib/study'
import { pauseTimer, resetTimer, startTimer } from '../lib/timer'

export default function TimerDisplay({ timer, remaining }) {
  const running = Boolean(timer.deadline)
  const started = timer.remaining < timer.minutes * MINUTE
  const done = remaining === 0
  const isFocus = timer.mode === 'focus'
  const seconds = Math.ceil(remaining / 1000)
  const display = [Math.floor(seconds / 60), seconds % 60].map((value) => String(value).padStart(2, '0')).join(':')
  const length = timer.minutes * MINUTE
  const status = done ? 'Complete' : running ? (isFocus ? 'Focusing' : 'On a break') : started ? 'Paused' : 'Ready'
  const action = running ? 'Pause' : done ? 'New session' : started ? 'Resume' : 'Start timer'

  return (
    <div className="clock">
      <div className="clock-readout">
        <strong role="timer" aria-label="Time remaining">{display}</strong>
        <span className="clock-state" data-running={running}><i />{status}</span>
      </div>
      <progress className="clock-progress" aria-label="Session elapsed" value={length - remaining} max={length} />
      <div className="timer-actions">
        <button className="button clock-button" onClick={running ? pauseTimer : done ? resetTimer : startTimer}>
          {running ? <Pause size={16} /> : <Play size={15} />}{action}
        </button>
        <button className="icon-button clock-reset" title="Reset timer" aria-label="Reset timer" onClick={resetTimer}><RotateCcw size={17} /></button>
      </div>
      {done && <p className="session-success" role="status"><Check size={16} /> {isFocus ? formatMinutes(timer.minutes) + ' logged to Progress' : 'Break complete'}</p>}
    </div>
  )
}
