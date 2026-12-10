import { useSyncExternalStore } from 'react'
import { normalizeLastHandbook } from './handbookPosition'
import { readRevisionItems } from './handbookRevision'
import { normalizePalette } from './palettes'
import { isShareKey } from './shareKey'
import { newTimer } from './study'
import { normalizeLearningTrack, normalizeTrack, SOFTWARE_TRACK } from './tracks'

const KEY = 'studydesk.workspace'
const defaults = {
  tasks: [],
  sessions: [],
  journal: [],
  lastHandbook: null,
  revisionItems: [],
  progressCode: '',
  savedProgressSummary: null,
  progressRevision: 0,
  settings: {
    name: '',
    theme: 'light',
    palette: 'classic',
    weeklyGoal: 300,
    learningTrack: SOFTWARE_TRACK,
    sidebarCollapsed: false,
    handbookTextSize: 'standard',
    focusMinutes: 25,
    breakMinutes: 5,
    showContinue: true,
    showRevision: true,
    handbookAutoScroll: true,
  },
  timer: newTimer(),
}
const listeners = new Set()
let snapshot = { data: defaults, storageError: false }
let lastValue

function withTrack(record) {
  const subject = normalizeTrack(record.subject)
  return record.subject === subject ? record : { ...record, subject }
}

function readTimerMinutes(value, fallback) {
  return Number.isInteger(value) && value >= 1 && value <= 180 ? value : fallback
}

function refresh() {
  try {
    const value = localStorage.getItem(KEY)
    if (value === lastValue) return snapshot
    lastValue = value
    const saved = JSON.parse(value) ?? {}
    const savedProgressSummary = saved.savedProgressSummary
    snapshot = {
      data: {
        tasks: Array.isArray(saved.tasks) ? saved.tasks.map(withTrack) : [],
        sessions: Array.isArray(saved.sessions) ? saved.sessions.map(withTrack) : [],
        journal: Array.isArray(saved.journal) ? saved.journal : [],
        lastHandbook: normalizeLastHandbook(saved.lastHandbook),
        revisionItems: readRevisionItems(saved.revisionItems),
        progressCode: isShareKey(saved.progressCode) ? saved.progressCode : '',
        savedProgressSummary: ['focusMinutes', 'completedTasks', 'studySessions'].every((metric) =>
          Number.isSafeInteger(savedProgressSummary?.[metric]) && savedProgressSummary[metric] >= 0) ? savedProgressSummary : null,
        progressRevision: Number.isSafeInteger(saved.progressRevision) ? saved.progressRevision : 0,
        settings: {
          ...defaults.settings,
          ...saved.settings,
          theme: ['dark', 'system'].includes(saved.settings?.theme) ? saved.settings.theme : 'light',
          palette: normalizePalette(saved.settings?.palette),
          learningTrack: normalizeLearningTrack(saved.settings?.learningTrack),
          handbookTextSize: ['large', 'extra-large'].includes(saved.settings?.handbookTextSize) ? saved.settings.handbookTextSize : 'standard',
          focusMinutes: readTimerMinutes(saved.settings?.focusMinutes, defaults.settings.focusMinutes),
          breakMinutes: readTimerMinutes(saved.settings?.breakMinutes, defaults.settings.breakMinutes),
        },
        timer: withTrack({ ...defaults.timer, ...saved.timer }),
      },
      storageError: false,
    }
  } catch {
    snapshot = { ...snapshot, storageError: true }
  }
  return snapshot
}

function publish() {
  listeners.forEach((listener) => listener())
}

function onStorage(event) {
  if ((event.key === KEY || event.key === null) && !snapshot.storageError) {
    refresh()
    publish()
  }
}

function subscribe(listener) {
  listeners.add(listener)
  if (listeners.size === 1) window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', onStorage)
  }
}

function getSnapshot() {
  return snapshot
}

refresh()

function commit(update) {
  const current = snapshot.storageError ? snapshot.data : refresh().data
  const updated = update(current)
  if (updated === current) return
  const progressChanged = updated.tasks !== current.tasks || updated.sessions !== current.sessions
    || updated.settings.name !== current.settings.name || updated.progressCode !== current.progressCode
  const data = { ...updated, progressRevision: current.progressRevision + Number(progressChanged) }
  try {
    const value = JSON.stringify(data)
    localStorage.setItem(KEY, value)
    lastValue = value
    snapshot = { data, storageError: false }
  } catch {
    snapshot = { data, storageError: true }
  }
  publish()
}

export function updateWorkspace(update) {
  if (navigator.locks) {
    void navigator.locks.request(KEY, () => commit(update))
  } else {
    commit(update)
  }
}

export function useWorkspace() {
  return useSyncExternalStore(subscribe, getSnapshot)
}
