import { useState } from 'react'
import { Users } from 'lucide-react'
import { createProgressProfile, generateShareKey, loadFriendProgress, openProgressProfile } from '../lib/progress'
import { NEW_SHARE_KEY_LENGTH, NEW_SHARE_KEY_PATTERN, SHARE_KEY_PATTERN } from '../lib/shareKey'
import { currentOrigin, transferPath } from '../lib/siteOrigins'
import { formatMinutes } from '../lib/study'

const metrics = [
  { id: 'focusMinutes', label: 'Study time', format: formatMinutes },
  { id: 'completedTasks', label: 'Tasks completed', format: String },
  { id: 'studySessions', label: 'Study sessions', format: String },
]

export function ProgressProfileSetup({ name, summary, revision, onSave }) {
  const [opening, setOpening] = useState(false)
  const [key, setKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function changeKey(value) {
    setKey(value)
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    const displayName = new FormData(event.currentTarget).get('name').trim()
    const saveProfile = opening ? openProgressProfile : createProgressProfile
    setSaving(true)
    setError('')
    try {
      onSave(await saveProfile(key.trim(), displayName, summary, revision))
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
        <h1 id="profile-entry-title">{opening ? 'Open your study profile' : 'Create your study profile'}</h1>
        <form className="form-stack" onSubmit={submit} aria-busy={saving}>
          <p className="field-note">{opening ? 'Enter your saved display name and 4- or 6-digit share key.' : 'Choose or generate a 6-digit share key.'}</p>
          <label>Display name<input name="name" autoComplete="nickname" defaultValue={name} maxLength={36} pattern=".*\S.*" required disabled={saving} /></label>
          <label>Share key
            <input name="key" value={key} onChange={(event) => changeKey(event.target.value)} inputMode="numeric" autoComplete="off"
              placeholder={opening ? '4 or 6 digits' : '6 digits'} pattern={opening ? SHARE_KEY_PATTERN : NEW_SHARE_KEY_PATTERN}
              maxLength={NEW_SHARE_KEY_LENGTH} required disabled={saving} />
          </label>
          {!opening && <button className="button button-outline" type="button" onClick={() => changeKey(generateShareKey())} disabled={saving}>Generate key</button>}
          {error && <p className="notice notice-danger" role="alert">{error}</p>}
          <button className="button button-primary" disabled={saving}>
            {opening ? (saving ? 'Opening…' : 'Open profile') : (saving ? 'Creating…' : 'Create profile')}
          </button>
          <button className="text-button" type="button" disabled={saving} onClick={() => {
            setOpening(!opening)
            changeKey('')
          }}>{opening ? 'Create a new profile' : 'Open an existing profile'}</button>
        </form>
        {window.location.origin === currentOrigin && (
          <a className="text-button" href={transferPath}>Restore data from the previous StudyDesk URL</a>
        )}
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
          <label>Friend’s key<input name="friendKey" inputMode="numeric" autoComplete="off" placeholder="4 or 6 digits" pattern={SHARE_KEY_PATTERN} maxLength={NEW_SHARE_KEY_LENGTH} required disabled={loading} /></label>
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
