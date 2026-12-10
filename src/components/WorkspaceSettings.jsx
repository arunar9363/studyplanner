import { PALETTES } from '../lib/palettes'
import { MINUTE } from '../lib/study'
import { LEARNING_TRACKS } from '../lib/tracks'
import { updateWorkspace } from '../lib/workspace'
import { Dialog } from './ui'

export default function WorkspaceSettings({ settings, viewOnly, onClose }) {
  function save(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const preferences = {
      name: fields.get('name').trim(),
      weeklyGoal: Number(fields.get('weeklyGoal')),
      learningTrack: fields.get('learningTrack'),
      theme: fields.get('theme'),
      handbookTextSize: fields.get('handbookTextSize'),
      sidebarCollapsed: fields.has('sidebarCollapsed'),
      focusMinutes: Number(fields.get('focusMinutes')),
      breakMinutes: Number(fields.get('breakMinutes')),
      showContinue: fields.has('showContinue'),
      showRevision: fields.has('showRevision'),
      handbookAutoScroll: fields.has('handbookAutoScroll'),
    }

    updateWorkspace((workspace) => {
      const { timer } = workspace
      const duration = timer.mode === 'break' ? 'breakMinutes' : 'focusMinutes'
      const changeIdleDefault = !timer.deadline && !timer.id && timer.minutes === workspace.settings[duration]
      const minutes = preferences[duration]
      return {
        ...workspace,
        settings: { ...workspace.settings, ...preferences },
        timer: changeIdleDefault ? { ...timer, minutes, remaining: minutes * MINUTE } : timer,
      }
    })
    onClose()
  }

  function selectPalette(palette) {
    updateWorkspace((workspace) => ({
      ...workspace,
      settings: { ...workspace.settings, palette },
    }))
  }

  return (
    <Dialog title="Workspace settings" onClose={onClose} className="workspace-settings">
      <form className="form-stack workspace-settings-form" onSubmit={save}>
        <div className="workspace-settings-groups">
          <fieldset className="workspace-settings-group settings-palette">
            <legend>Hogwarts colors</legend>
            <p className="field-note">Applies immediately.</p>
            <div className="settings-palette-options">
              {PALETTES.map(({ id, name, colors: [primary, secondary] }) => (
                <label className="settings-palette-option" key={id}>
                  <input type="radio" name="palette" value={id} checked={settings.palette === id} onChange={() => selectPalette(id)} />
                  <span className="settings-palette-swatch" style={{ '--swatch-primary': primary, '--swatch-secondary': secondary }} aria-hidden="true" />
                  {name}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="workspace-settings-group">
            <legend>Study preferences</legend>
            <div className="workspace-settings-fields">
              <label>Display name
                <input name="name" maxLength={36} defaultValue={settings.name} placeholder="Your name"
                  autoComplete="nickname" required pattern=".*\S.*" readOnly={viewOnly} />
              </label>
              <label>Weekly focus goal (minutes)
                <input type="number" name="weeklyGoal" min="15" max="10080" required defaultValue={settings.weeklyGoal} />
              </label>
              <label>Learning track
                <select name="learningTrack" defaultValue={settings.learningTrack}>
                  {LEARNING_TRACKS.map((track) => <option key={track}>{track}</option>)}
                </select>
              </label>
            </div>
          </fieldset>

          <fieldset className="workspace-settings-group">
            <legend>Appearance</legend>
            <div className="workspace-settings-fields">
              <label>Theme
                <select name="theme" defaultValue={settings.theme}>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">Use device theme</option>
                </select>
              </label>
              <label>Handbook text size
                <select name="handbookTextSize" defaultValue={settings.handbookTextSize}>
                  <option value="standard">Standard</option>
                  <option value="large">Large</option>
                  <option value="extra-large">Extra large</option>
                </select>
              </label>
              <label className="settings-toggle"><input name="sidebarCollapsed" type="checkbox" defaultChecked={settings.sidebarCollapsed} /> Compact sidebar</label>
            </div>
          </fieldset>

          <fieldset className="workspace-settings-group">
            <legend>Focus timer defaults</legend>
            <div className="workspace-settings-fields">
              <label>Focus duration (minutes)
                <input name="focusMinutes" type="number" min="1" max="180" step="1" defaultValue={settings.focusMinutes} required />
              </label>
              <label>Break duration (minutes)
                <input name="breakMinutes" type="number" min="1" max="180" step="1" defaultValue={settings.breakMinutes} required />
              </label>
            </div>
          </fieldset>

          <fieldset className="workspace-settings-group">
            <legend>Overview</legend>
            <div className="workspace-settings-fields">
              <label className="settings-toggle"><input name="showContinue" type="checkbox" defaultChecked={settings.showContinue !== false} /> Show Continue studying</label>
              <label className="settings-toggle"><input name="showRevision" type="checkbox" defaultChecked={settings.showRevision !== false} /> Show Revise today</label>
              <label className="settings-toggle"><input name="handbookAutoScroll" type="checkbox" defaultChecked={settings.handbookAutoScroll !== false} /> Auto-scroll handbook cards</label>
            </div>
          </fieldset>
        </div>
        <div className="dialog-actions workspace-settings-actions">
          <button type="button" className="button button-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="button button-primary">Save settings</button>
        </div>
      </form>
    </Dialog>
  )
}
