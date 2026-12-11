import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import {
  BookOpen, CalendarDays, ClipboardList, Info, LayoutGrid, Library, Map, Menu, Moon,
  NotebookPen, PanelLeftClose, PanelLeftOpen, Search, Settings, Sun, Timer, TrendingUp,
} from 'lucide-react'
import Dashboard from './components/Dashboard'
import Planner, { TaskEditor } from './components/Planner'
import Roadmap from './components/Roadmap'
import Handbooks from './components/Handbooks'
import HandbookSearch from './components/HandbookSearch'
import Focus from './components/Focus'
import Progress from './components/Progress'
import { FriendComparison, ProgressProfileSetup } from './components/FriendProgress'
import AIStudyMode from './components/AIStudyMode'
import About from './components/About'
import Journal from './components/Journal'
import WorkspaceSettings from './components/WorkspaceSettings'
import { Dialog } from './components/ui'
import { parseReadingPosition, restoreReadingPosition } from './lib/handbookPosition'
import { summarizeProgress, useProgressSync } from './lib/progress'
import { formatDay } from './lib/study'
import { configureTimer, useTimer, useToday } from './lib/timer'
import { updateWorkspace, useWorkspace } from './lib/workspace'
import './App.css'

const pages = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'planner', label: 'Planner', icon: ClipboardList },
  { id: 'roadmap', label: 'Roadmaps', icon: Map },
  { id: 'handbooks', label: 'Handbooks', icon: Library },
  { id: 'focus', label: 'Focus timer', icon: Timer },
  { id: 'tools', label: 'Study tools', icon: BookOpen },
  { id: 'progress', label: 'Progress', icon: TrendingUp },
  { id: 'journal', label: 'Journal', icon: NotebookPen },
  { id: 'about', label: 'About', icon: Info },
]

function getRoute() {
  const [hash, bookId, mode, section, offset, prompt] = window.location.hash.slice(1).split('/')
  const page = pages.find(({ id }) => id === hash)?.id || 'overview'
  const chapter = mode === 'chapter' && /^s\d+$/.test(section ?? '') ? section : undefined
  return {
    page,
    bookId,
    mode,
    sectionId: chapter ?? (mode === 'schedule' || section === 'schedule' ? 'schedule' : undefined),
    readingPosition: mode === 'read' || mode === 'resume' ? parseReadingPosition(section, offset, prompt) : null,
  }
}

function Navigation({ page, onNavigate, compact = false }) {
  return (
    <nav className="sidebar-nav" aria-label="Workspace">
      {pages.map(({ id, label, icon: Icon }) => (
        <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}
          title={compact ? label : undefined} onClick={onNavigate}>
          <Icon size={18} strokeWidth={1.8} aria-hidden="true" /><span className="sidebar-label">{label}</span>
        </a>
      ))}
    </nav>
  )
}

const darkScheme = '(prefers-color-scheme: dark)'

function subscribeDeviceTheme(listener) {
  const media = window.matchMedia(darkScheme)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}

function devicePrefersDark() {
  return window.matchMedia(darkScheme).matches
}

function App() {
  const { data: workspace, storageError } = useWorkspace()
  const { settings, tasks, timer, sessions, journal, progressCode, progressRevision, savedProgressSummary } = workspace
  const [{ page, bookId, mode, sectionId, readingPosition }, setRoute] = useState(getRoute)
  const [modal, setModal] = useState(null)
  const today = useToday()
  const remaining = useTimer(timer)
  const summary = useMemo(() => summarizeProgress(tasks, sessions), [tasks, sessions])
  const hasProfile = Boolean(progressCode && settings.name?.trim())
  const viewOnly = Boolean(savedProgressSummary)
  const progressSync = useProgressSync(hasProfile ? progressCode : '', {
    name: settings.name, summary, revision: progressRevision, viewOnly,
  })
  const profileName = progressSync.profile?.name ?? settings.name
  const deviceDark = useSyncExternalStore(subscribeDeviceTheme, devicePrefersDark)
  const dark = settings.theme === 'system' ? deviceDark : settings.theme === 'dark'
  const theme = dark ? 'dark' : 'light'
  const sidebarCollapsed = settings.sidebarCollapsed === true
  const sidebarAction = sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
  const SidebarIcon = sidebarCollapsed ? PanelLeftOpen : PanelLeftClose
  const timerStatus = timer.mode === 'focus' ? 'Focus session in progress' : 'Break in progress'
  const storageStatus = storageError ? 'Storage unavailable' : 'Stored on this device'
  const initials = profileName ? profileName.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join('').toUpperCase() : 'S'

  useEffect(() => {
    function syncPage() {
      setRoute(getRoute())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', syncPage)
    return () => window.removeEventListener('hashchange', syncPage)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.palette = settings.palette
  }, [theme, settings.palette])

  const track = settings.learningTrack
  const onNew = () => setModal({ type: 'task', task: { date: today, subject: track } })
  const onPlan = (task) => setModal({ type: 'task', task })
  const onEdit = (task) => setModal({ type: 'task', task })
  const onSettings = () => setModal({ type: 'settings' })
  const closeModal = () => setModal(null)

  function openHandbookResult({ href, chapterId }) {
    closeModal()
    if (window.location.hash !== href) {
      window.location.hash = href
      return
    }
    const reader = document.querySelector('.handbook-frame')?.contentDocument
    if (reader) restoreReadingPosition(reader, { anchor: chapterId, progress: 0 })
  }

  function saveProgressProfile({ key, name, savedSummary = null }) {
    updateWorkspace((current) => ({
      ...current,
      settings: { ...current.settings, name },
      progressCode: key,
      savedProgressSummary: savedSummary,
    }))
    if (savedSummary && !window.location.hash) window.location.hash = 'progress'
  }

  if (!hasProfile) {
    return <ProgressProfileSetup name={settings.name} summary={summary} revision={progressRevision} onSave={saveProgressProfile} />
  }

  function selectTrack(learningTrack) {
    updateWorkspace((current) => current.settings.learningTrack === learningTrack
      ? current
      : { ...current, settings: { ...current.settings, learningTrack } })
  }

  function focusTask(task) {
    if (!timer.deadline) configureTimer({ mode: 'focus', minutes: timer.mode === 'focus' ? timer.minutes : settings.focusMinutes, subject: task.subject, label: task.title })
    window.location.hash = 'focus'
  }

  if (page === 'handbooks' && mode === 'read') {
    return <main className="handbook-full-page"><Handbooks bookId={bookId} theme={theme} palette={settings.palette} textSize={settings.handbookTextSize}
      sectionId={sectionId} readingPosition={readingPosition} fullPage /></main>
  }

  return (
    <div className="app-shell" data-sidebar-collapsed={sidebarCollapsed}>
      <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); document.getElementById('main-content').focus() }}>Skip to content</a>
      <aside className="sidebar" id="workspace-sidebar">
        <a className="brand" href="#overview" title={sidebarCollapsed ? 'StudyDesk home' : undefined}>
          <img className="brand-mark" src="/studydesk.png" width="47" height="47" alt="" />
          <span className="sidebar-label"><strong>StudyDesk</strong><small>Engineering planner</small></span>
        </a>
        <div className="sidebar-body">
          <Navigation page={page} compact={sidebarCollapsed} />
        </div>
        <div className="sidebar-bottom">
          {timer.deadline && <a href="#focus" className="active-timer" title={sidebarCollapsed ? timerStatus : undefined}>
            <span className="sidebar-status-dot" aria-hidden="true" /><span className="sidebar-label">{timerStatus}</span>
          </a>}
          <button type="button" className="sidebar-setting" title={sidebarCollapsed ? 'Settings' : undefined} onClick={onSettings}>
            <Settings size={18} strokeWidth={1.8} aria-hidden="true" /><span className="sidebar-label">Settings</span>
          </button>
          <small className="local-status" title={sidebarCollapsed ? storageStatus : undefined}>
            <span className="sidebar-status-dot" aria-hidden="true" /><span className="sidebar-label">{storageStatus}</span>
          </small>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-start">
            <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setModal({ type: 'navigation' })}><Menu size={21} /></button>
            <button type="button" className="icon-button sidebar-toggle bordered" aria-label={sidebarAction}
              title={sidebarAction} aria-controls="workspace-sidebar" aria-expanded={!sidebarCollapsed}
              onClick={() => updateWorkspace((current) => ({
                ...current,
                settings: { ...current.settings, sidebarCollapsed: current.settings.sidebarCollapsed !== true },
              }))}>
              <SidebarIcon size={19} strokeWidth={1.8} aria-hidden="true" />
            </button>
            <strong className="current-page">{pages.find(({ id }) => id === page).label}</strong>
            <a className="mobile-brand" href="#overview" aria-label="StudyDesk home"><img src="/studydesk.png" width="32" height="32" alt="" /><span>StudyDesk</span></a>
          </div>
          <div className="top-actions">
            {page !== 'overview' && <span className="top-date"><CalendarDays size={15} /> {formatDay(today)}</span>}
            <button type="button" className="handbook-search-trigger" aria-label="Search handbooks and topics"
              aria-haspopup="dialog" title="Search handbooks and topics" onClick={() => setModal({ type: 'handbook-search' })}>
              <Search size={17} aria-hidden="true" /><span>Search handbooks and topics</span>
            </button>
            <button className="icon-button theme-button" title={dark ? 'Light mode' : 'Dark mode'} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => {
              updateWorkspace((current) => ({ ...current, settings: { ...current.settings, theme: dark ? 'light' : 'dark' } }))
            }}>{dark ? <Sun size={19} /> : <Moon size={18} />}</button>
            <button className="avatar" onClick={onSettings} aria-label="Workspace settings" title={profileName || 'Workspace settings'}>{initials}</button>
          </div>
        </header>
        <main className="content" id="main-content" tabIndex="-1">
          {storageError && <p className="notice notice-danger" role="alert">Browser storage is unavailable. New changes may be lost when you reload.</p>}
          {page === 'overview' && <Dashboard workspace={workspace} today={today} onNew={onNew} onEdit={onEdit} />}
          {page === 'planner' && <Planner tasks={tasks} today={today} onNew={onNew} onEdit={onEdit} onFocus={focusTask} />}
          {page === 'roadmap' && <Roadmap bookId={bookId} track={track} short={mode === '7-day'} tasks={tasks} today={today} onPlan={onPlan} />}
          {page === 'handbooks' && <Handbooks bookId={bookId} theme={theme} palette={settings.palette} textSize={settings.handbookTextSize}
            sectionId={sectionId} readingPosition={readingPosition} />}
          {page === 'focus' && <Focus timer={timer} remaining={remaining} focusMinutes={settings.focusMinutes} breakMinutes={settings.breakMinutes} />}
          {page === 'progress' && <Progress sessions={sessions} today={today} track={track} comparisonFirst={viewOnly} comparison={
            <FriendComparison ownKey={progressCode} savedProfile={viewOnly} summary={progressSync.profile?.summary ?? savedProgressSummary ?? summary} sync={progressSync} />
          } />}
          <AIStudyMode active={page === 'tools'} track={track} onTrackChange={selectTrack} />
          <Journal entries={journal} today={today} track={track} active={page === 'journal'} />
          {page === 'about' && <About profileKey={progressCode} profileName={profileName} onOpenSettings={onSettings} />}
        </main>
        <footer className="app-footer">
          <p>© {new Date().getFullYear()} StudyPlanner. All rights reserved.</p>
          <p>
            Made with <span className="app-footer-heart" role="img" aria-label="love">♥</span> by{' '}
            <a href="https://www.linkedin.com/in/arun-pratap-singh-944491292/" target="_blank" rel="noopener noreferrer">Arun P.S.</a>
          </p>
        </footer>
      </div>
      {modal?.type === 'task' && <TaskEditor task={modal.task} onClose={closeModal} />}
      {modal?.type === 'settings' && <WorkspaceSettings settings={{ ...settings, name: profileName }} viewOnly={viewOnly} onClose={closeModal} />}
      {modal?.type === 'navigation' && <Dialog title="StudyDesk" onClose={closeModal}><Navigation page={page} onNavigate={closeModal} /></Dialog>}
      {modal?.type === 'handbook-search' && <HandbookSearch onClose={closeModal} onOpenResult={openHandbookResult} />}
    </div>
  )
}

export default App
