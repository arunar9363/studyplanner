import { GENERAL_TRACK } from './tracks'
export const PRIORITIES = ['Low', 'Normal', 'High']
export const MINUTE = 60_000

export function dayKey(date = new Date()) {
  const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
  return parts.map((part) => String(part).padStart(2, '0')).join('-')
}

export function asDate(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(key, days) {
  const date = asDate(key)
  date.setDate(date.getDate() + days)
  return dayKey(date)
}

export function weekOf(key) {
  const monday = addDays(key, -((asDate(key).getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index))
}

export function formatDay(key, options = { day: 'numeric', month: 'short' }) {
  return asDate(key).toLocaleDateString('en-IN', options)
}

export function formatMinutes(minutes) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return rest + ' min'
  return rest ? hours + 'h ' + rest + 'm' : hours + 'h'
}

export function totalMinutes(sessions) {
  return sessions.reduce((total, session) => total + session.minutes, 0)
}

export function currentStreak(sessions, today) {
  const dates = new Set(sessions.map((session) => session.date))
  let day = dates.has(today) ? today : addDays(today, -1)
  let streak = 0
  while (dates.has(day)) {
    streak += 1
    day = addDays(day, -1)
  }
  return streak
}

export function newTimer(mode = 'focus', minutes = 25) {
  return { mode, minutes, remaining: minutes * MINUTE, subject: GENERAL_TRACK, label: '', deadline: null, id: null }
}

export function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
}
