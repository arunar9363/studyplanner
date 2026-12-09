import { useState } from 'react'
import { Users } from 'lucide-react'
import { loadFriendProgress, openProgressProfile } from '../lib/progress'
import { formatMinutes } from '../lib/study'

const metrics = [
  { id: 'focusMinutes', label: 'Study time', format: formatMinutes },
  { id: 'completedTasks', label: 'Tasks completed', format: String },
  { id: 'studySessions', label: 'Study sessions', format: String },
]

export function ProgressProfileSetup({ name, summary, revision, onSave }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const name = fields.get('name').trim()
    const key = fields.get('key').trim()
    setSaving(true)
    setError('')
    try {
      onSave(await openProgressProfile(key, name, summary, revision))
    } catch (error) {
      setError(error.message)
      setSaving(false)
    }
  }

  return (
    <main className="profile-entry">
      <section className="panel profile-entry-card" aria-labelledby="profile-entry-title">
        <div className="profile-entry-brand">
          <img className="brand-mark" src="/studydesk.png" width="36" height="36" alt="" />
          <strong>StudyDesk</strong>
        </div>
        <h1 id="profile-entry-title">Open your study profile</h1>
        <form className="form-stack" onSubmit={submit} aria-busy={saving}>
          <p className="field-note">Use the same display name and four-digit share key to open an existing profile, or choose a new key to get started.</p>
          <label>Display name<input name="name" autoComplete="nickname" defaultValue={name} maxLength={36} pattern=".*\S.*" required disabled={saving} /></label>
          <label>Your four-digit key<input name="key" inputMode="numeric" autoComplete="off" placeholder="e.g. 0427" pattern="[0-9]{4}" maxLength={4} required disabled={saving} /></label>
          {error && <p className="notice notice-danger" role="alert">{error}</p>}
          <button className="button button-primary" disabled={saving}>{saving ? 'Opening…' : 'Continue'}</button>
        </form>
      </section>
    </main>
  )
}

export function FriendComparison({ ownKey, savedProfile, summary, sync }) {
  const [friend, setFriend] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function compare(event) {
    event.preventDefault()
    const code = new FormData(event.currentTarget).get('friendKey').trim()
    setFriend(null)
    if (code === ownKey) {
      setError('Enter your friend’s key to compare.')
      return
    }
    setError('')
    setLoading(true)
    try {
      setFriend(await loadFriendProgress(code))
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="panel spaced-panel comparison-panel" aria-labelledby="comparison-title">
      <div className="panel-header">
        <div>
          <h2 id="comparison-title">{savedProfile ? 'Saved study progress' : 'Compare with a friend'}</h2>
          <p>Your share key <strong className="share-key">{ownKey}</strong></p>
        </div>
        <Users size={20} />
      </div>
      <div className="comparison-body">
        {savedProfile && <p className="field-note">Your saved all-time totals are below. New activity is saved on this device.</p>}
        {sync.error && <div className="notice notice-danger" role="status">{sync.error} <button className="text-button" type="button" onClick={sync.retry}>Retry sync</button></div>}
        <form className="form-stack comparison-form" onSubmit={compare}>
          <label>Friend’s key<input name="friendKey" inputMode="numeric" autoComplete="off" placeholder="e.g. 0427" pattern="[0-9]{4}" maxLength={4} required disabled={loading} /></label>
          <button className="button button-primary" disabled={loading}>{loading ? 'Comparing…' : 'Compare'}</button>
        </form>
        {error && <p className="notice notice-danger" role="alert">{error}</p>}
        {(friend || savedProfile) && (
          <table className="comparison-table" aria-label={friend ? 'Study totals compared' : 'Saved study totals'}>
            <thead><tr><th scope="col">All-time progress</th><th scope="col">You</th>{friend && <th scope="col">{friend.name}</th>}</tr></thead>
            <tbody>
              {metrics.map(({ id, label, format }) => (
                <tr key={id}><th scope="row">{label}</th><td>{format(summary[id])}</td>{friend && <td>{format(friend.summary[id])}</td>}</tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}
