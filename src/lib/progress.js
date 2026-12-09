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
  if (!response.ok || !body) throw new Error(body?.error || 'Progress sharing is unavailable right now.')
  return body
}

export function summarizeProgress(tasks, sessions) {
  return {
    focusMinutes: Math.round(totalMinutes(sessions)),
    completedTasks: tasks.filter((task) => task.completedAt).length,
    studySessions: sessions.length,
  }
}

export function publishProgress(key, name, summary, revision) {
  return requestProgress(key, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + readOwnerToken() },
    body: JSON.stringify({ name, summary, revision }),
  })
}

export function loadFriendProgress(key) {
  return requestProgress(key)
}

export function useProgressSync(key, name, summary, revision) {
  const [status, setStatus] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!key) return
    let active = true
    async function sync() {
      try {
        await publishProgress(key, name, summary, revision)
        if (active) setStatus({ revision })
      } catch (error) {
        if (active) setStatus({ revision, error: error.message })
      }
    }
    void sync()
    window.addEventListener('online', sync)
    return () => {
      active = false
      window.removeEventListener('online', sync)
    }
  }, [key, name, summary, revision, attempt])

  return {
    error: status?.revision === revision ? status.error : undefined,
    retry: () => setAttempt((previous) => previous + 1),
  }
}
