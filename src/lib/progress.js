import { useEffect, useState } from 'react'
import { totalMinutes } from './study'

const ownerKey = 'studydesk.progress-owner'

function readOwnerToken() {
  try {
    const existing = localStorage.getItem(ownerKey)
    if (/^[a-f0-9]{64}$/.test(existing || '')) return existing
    const bytes = crypto.getRandomValues(new Uint8Array(32))
    const token = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(ownerKey, token)
    return token
  } catch {
    throw new Error('Enable browser storage to save your share key.')
  }
}

async function requestProgress(key, options) {
  const query = new URLSearchParams({ key })
  let response
  try {
    response = await fetch('/api/progress?' + query, {
      ...options,
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new Error('Could not reach progress sharing. Check your connection and try again.')
  }
  const body = await response.json().catch(() => null)
  if (!response.ok || !body) {
    throw Object.assign(new Error(body?.error || 'Progress sharing is unavailable right now.'), { status: response.status })
  }
  return body
}

export function summarizeProgress(tasks, sessions) {
  return {
    focusMinutes: Math.round(totalMinutes(sessions)),
    completedTasks: tasks.filter((task) => task.completedAt).length,
    studySessions: sessions.length,
  }
}

function publishProgress(key, name, summary, revision) {
  return requestProgress(key, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + readOwnerToken() },
    body: JSON.stringify({ name, summary, revision }),
  })
}

export function loadFriendProgress(key) {
  return requestProgress(key)
}

export async function openProgressProfile(key, name, summary, revision) {
  try {
    await publishProgress(key, name, summary, revision)
    return { key, name }
  } catch (error) {
    if (error.status !== 409) throw error
    const profile = await loadFriendProgress(key)
    if (profile.name.toLowerCase() !== name.toLowerCase()) {
      throw new Error('Use the display name saved with this key, or choose a new key.', { cause: error })
    }
    return { key, name: profile.name, savedSummary: profile.summary }
  }
}

export function useProgressSync(key, { name, summary, revision, viewOnly }) {
  const [status, setStatus] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const publishName = viewOnly ? null : name
  const publishSummary = viewOnly ? null : summary
  const publishRevision = viewOnly ? null : revision

  useEffect(() => {
    if (!key) return
    let active = true
    async function sync() {
      try {
        const result = viewOnly
          ? await loadFriendProgress(key)
          : await publishProgress(key, publishName, publishSummary, publishRevision)
        if (active) setStatus({ key, revision: publishRevision, profile: viewOnly ? result : undefined })
      } catch (error) {
        if (active) setStatus((previous) => ({
          key,
          revision: publishRevision,
          profile: viewOnly && previous?.key === key ? previous.profile : undefined,
          error: error.message,
        }))
      }
    }
    void sync()
    window.addEventListener('online', sync)
    return () => {
      active = false
      window.removeEventListener('online', sync)
    }
  }, [key, publishName, publishSummary, publishRevision, viewOnly, attempt])

  const current = status?.key === key && status.revision === publishRevision ? status : null
  return {
    error: current?.error,
    profile: current?.profile,
    retry: () => setAttempt((previous) => previous + 1),
  }
}
