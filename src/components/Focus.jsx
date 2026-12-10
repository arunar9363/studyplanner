import { Coffee, Timer } from 'lucide-react'
import TimerDisplay from './TimerDisplay'
import { configureTimer } from '../lib/timer'
import { PageHeading, TrackOptions } from './ui'

export default function Focus({ timer, remaining, focusMinutes, breakMinutes }) {
  const isFocus = timer.mode === 'focus'
  return (
    <>
      <PageHeading title="Focus timer" />
      <div className="focus-grid">
        <section className="clock-panel timer-panel" aria-label="Study timer">
          <div className="segmented">
            <button aria-pressed={isFocus} disabled={Boolean(timer.deadline)} onClick={() => configureTimer({ mode: 'focus', minutes: focusMinutes })}><Timer size={15} /> Focus</button>
            <button aria-pressed={!isFocus} disabled={Boolean(timer.deadline)} onClick={() => configureTimer({ mode: 'break', minutes: breakMinutes })}><Coffee size={15} /> Break</button>
          </div>
          <TimerDisplay timer={timer} remaining={remaining} />
        </section>
        <section className="panel">
          <div className="panel-header"><h2>Session settings</h2></div>
          <form className="form-stack settings-form" key={timer.mode} onSubmit={(event) => event.preventDefault()}>
            <fieldset disabled={Boolean(timer.deadline)}>
              <legend>Duration</legend>
              <div className="segmented duration-options">
                {(isFocus ? [25, 45, 60] : [5, 10, 15]).map((minutes) => <button type="button" aria-pressed={timer.minutes === minutes} key={minutes} onClick={() => configureTimer({ minutes })}>{minutes} min</button>)}
              </div>
              <label>Custom minutes<input key={timer.minutes} name="minutes" type="number" min="1" max="180" step="1" defaultValue={timer.minutes} onBlur={(event) => {
                const input = event.currentTarget
                if (input.value && input.validity.valid) {
                  const minutes = input.valueAsNumber
                  if (minutes !== timer.minutes) configureTimer({ minutes })
                } else {
                  input.value = timer.minutes
                }
              }} onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  event.currentTarget.blur()
                }
              }} /></label>
              {isFocus && (
                <>
                  <label>Track<select value={timer.subject} onChange={(event) => configureTimer({ subject: event.target.value })}><TrackOptions /></select></label>
                  <label>Topic <small>Optional</small><input value={timer.label} maxLength={120} placeholder="E.g. Compare retrieval settings" onChange={(event) => configureTimer({ label: event.target.value })} /></label>
                </>
              )}
            </fieldset>
            <p className="field-note">Completed focus blocks are saved to your study history.</p>
          </form>
        </section>
      </div>
    </>
  )
}
