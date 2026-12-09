import { useEffect, useState } from 'react'
import { dayKey, makeId, MINUTE } from './study'
import { updateWorkspace } from './workspace'

export function startTimer() {
  const now = Date.now()
  updateWorkspace((workspace) => {
    const timer = workspace.timer
    if (timer.deadline || timer.remaining <= 0) return workspace
    return { ...workspace, timer: { ...timer, id: timer.id || makeId(), deadline: now + timer.remaining } }
  })
}

function finishTimer(workspace) {
  const timer = workspace.timer
  const session = {
    id: timer.id,
    date: dayKey(new Date(timer.deadline)),
    endedAt: timer.deadline,
    minutes: timer.minutes,
    subject: timer.subject,
    label: timer.label,
  }
  const sessions = timer.mode === 'focus' && !workspace.sessions.some(({ id }) => id === timer.id)
    ? [session, ...workspace.sessions]
    : workspace.sessions
  return { ...workspace, sessions, timer: { ...timer, deadline: null, remaining: 0 } }
}

export function pauseTimer() {
  const now = Date.now()
  updateWorkspace((workspace) => {
    const timer = workspace.timer
    if (!timer.deadline) return workspace
    if (timer.deadline <= now) return finishTimer(workspace)
    return { ...workspace, timer: { ...timer, deadline: null, remaining: timer.deadline - now } }
  })
}

export function configureTimer(changes) {
  updateWorkspace((workspace) => {
    const timer = workspace.timer
    if (timer.deadline) return workspace
    const next = { ...timer, ...changes }
    if (changes.minutes !== undefined || changes.mode !== undefined) {
      next.remaining = next.minutes * MINUTE
      next.id = null
    }
    return { ...workspace, timer: next }
  })
}

export function resetTimer() {
  updateWorkspace((workspace) => {
    const timer = workspace.timer
    const current = timer.deadline && timer.deadline <= Date.now() ? finishTimer(workspace) : workspace
    return { ...current, timer: { ...timer, remaining: timer.minutes * MINUTE, deadline: null, id: null } }
  })
}

export function useTimer(timer) {
  const [clock, setClock] = useState(Date.now)
  const deadline = timer.deadline
  useEffect(() => {
    if (!deadline) return undefined
    function tick() {
      const now = Date.now()
      setClock(now)
      if (now >= deadline) {
        updateWorkspace((workspace) => workspace.timer.deadline === deadline ? finishTimer(workspace) : workspace)
      }
    }
    tick()
    const interval = window.setInterval(tick, 250)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', tick)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [deadline])

  return deadline ? Math.min(timer.remaining, Math.max(0, deadline - clock)) : timer.remaining
}

export function useToday() {
  const [today, setToday] = useState(dayKey)
  useEffect(() => {
    const refresh = () => setToday(dayKey())
    const interval = window.setInterval(refresh, 15_000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return today
}
