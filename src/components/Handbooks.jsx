import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, LampDesk, Pause, Play } from 'lucide-react'
import serifFont from '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2?url'
import readerStyles from '../handbook-reader.css?raw'
import paletteStyles from '../palettes.css?raw'
import wandStyles from '../wand-cursor.css?raw'
import '../wand-cursor.css'
import { fetchHandbook, HANDBOOKS, handbookAssetPath } from '../lib/handbooks'
import { loadHandbookContent } from '../lib/handbookBuiltIn'
import { handbookCodeLabel } from '../lib/handbookCode'
import { getReadingLocation, getReadingPath, markReadingAnchors, parseReadingPosition, restoreReadingPosition } from '../lib/handbookPosition'
import { addHandbookPrompts } from '../lib/handbookPrompts'
import { revisionKey } from '../lib/handbookRevision'
import { updateWorkspace, useWorkspace } from '../lib/workspace'
import { attachWandCursor } from '../lib/wandCursor'
import { PageHeading } from './ui'

const HandbookTutor = lazy(() => import('./HandbookTutor'))

function subscribeProgress(listener) {
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}

function HandbookCard({ book, Heading }) {
  const done = useSyncExternalStore(subscribeProgress, () => {
    try {
      const state = JSON.parse(localStorage.getItem(book.storageKey)) || {}
      return Math.min(book.checks, Object.values(state).filter((checked) => checked === true).length)
    } catch {
      return 0
    }
  })
  return (
    <article className="handbook-card" data-book={book.id}>
      <div className="handbook-cover">
        <BookOpen size={20} strokeWidth={1.6} />
        <Heading>{book.title}</Heading>
      </div>
      <div className="handbook-card-body">
        <p>{book.description}</p>
        <small>{book.practice}</small>
        <div className="handbook-card-progress">
          <progress value={done} max={book.checks} aria-label={book.title + ' checklist progress'} />
          <span>{done} / {book.checks} checked</span>
        </div>
        <a className="secondary-link" href={'#handbooks/' + book.id}>Open handbook <ArrowRight size={16} /></a>
      </div>
    </article>
  )
}

export function HandbookShelf({ onHome = false, autoScroll = true }) {
  const Heading = onHome ? 'h3' : 'h2'
  const scroller = useRef(null)
  const [playing, setPlaying] = useState(() => onHome && autoScroll && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    if (!onHome) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    function respectMotionPreference(event) {
      if (event.matches) setPlaying(false)
    }
    motion.addEventListener('change', respectMotionPreference)
    return () => motion.removeEventListener('change', respectMotionPreference)
  }, [onHome])

  useEffect(() => {
    const row = scroller.current
    if (!onHome || !row || !playing) return
    let endReached = 0
    const timer = window.setInterval(() => {
      if (document.hidden || row.matches(':hover, :focus-within')) {
        endReached = 0
        return
      }
      const end = row.scrollWidth - row.clientWidth
      if (end <= 0) return
      if (row.scrollLeft < end - 1) {
        row.scrollLeft += 1
        endReached = 0
        return
      }
      const now = performance.now()
      if (!endReached) endReached = now
      if (now - endReached >= 2200) {
        row.scrollLeft = 0
        endReached = 0
      }
    }, 32)
    return () => window.clearInterval(timer)
  }, [onHome, playing])

  return (
    <section className={onHome ? 'handbook-shelf home-shelf' : 'handbook-shelf'} aria-label="Interview handbooks">
      {onHome && (
        <header className="handbook-shelf-heading">
          <h2>Interview handbooks</h2>
          <div className="handbook-shelf-actions">
            <button type="button" className="secondary-link" aria-controls="overview-handbooks"
              onClick={() => setPlaying((current) => !current)}>
              {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
              {playing ? 'Pause scrolling' : 'Play scrolling'}
            </button>
            <a className="secondary-link" href="#handbooks">View library <ArrowRight size={15} /></a>
          </div>
        </header>
      )}
      <div className={onHome ? 'handbook-grid handbook-scroll-row' : 'handbook-grid'}
        ref={onHome ? scroller : null} id={onHome ? 'overview-handbooks' : undefined}
        role={onHome ? 'region' : undefined} aria-label={onHome ? 'Scrollable handbook cards' : undefined}
        tabIndex={onHome ? 0 : undefined} onPointerDown={onHome ? () => setPlaying(false) : undefined}
        onWheel={onHome ? (event) => { if (event.deltaX || event.shiftKey) setPlaying(false) } : undefined}>
        {HANDBOOKS.map((book) => <HandbookCard key={book.id} book={book} Heading={Heading} />)}
      </div>
    </section>
  )
}

function buildReader(source, { theme, palette, textSize, lumos }, book) {
  const document = new DOMParser().parseFromString(source, 'text/html')
  const aside = document.querySelector('aside')
  if (!aside?.querySelector('nav') || !document.querySelector('main')) throw new Error('Invalid handbook')

  document.documentElement.dataset.theme = theme
  document.documentElement.dataset.palette = palette
  document.documentElement.dataset.textSize = textSize
  document.documentElement.dataset.lumos = lumos
  document.head.querySelectorAll('style').forEach((style) => style.remove())
  const style = document.createElement('style')
  const font = new URL(serifFont, window.location.href).href
  style.textContent = '@font-face{font-family:Instrument Serif;src:url("' + font + '") format("woff2");font-display:swap}' + paletteStyles + readerStyles + wandStyles
  document.head.append(style)

  for (const link of document.querySelectorAll('a[data-handbook-download]')) {
    link.href = new URL(handbookAssetPath(link.getAttribute('href')), window.location.href).href
  }

  const outline = document.createElement('div')
  outline.className = 'chapter-outline'
  outline.append(...aside.childNodes)
  aside.insertAdjacentHTML('beforeend', `
    <div class="reader-mobile-bar">
      <button type="button" class="reader-chapters-toggle" aria-haspopup="dialog" aria-controls="reader-chapters" aria-expanded="false">Chapters</button>
      <span class="reader-current-chapter"></span>
    </div>
    <div class="reader-chapter-progress" hidden>
      <span></span><progress aria-label="Chapter checklist progress"></progress>
    </div>
  `)
  aside.append(outline)
  document.body.insertAdjacentHTML('beforeend', `
    <dialog class="reader-chapter-sheet" id="reader-chapters" aria-labelledby="reader-chapters-title">
      <header><h2 id="reader-chapters-title">Chapters</h2><form method="dialog"><button type="submit">Close</button></form></header>
      <div class="reader-chapter-sheet-body"></div>
    </dialog>
    <div class="reader-wand" aria-hidden="true"><span class="reader-wand-light"></span></div>
  `)

  addHandbookPrompts(document, book)
  markReadingAnchors(document)
  for (const block of document.querySelectorAll('main pre:not(.chapter-prompt-text)')) {
    const wrapper = document.createElement('div')
    wrapper.className = 'reader-code'
    wrapper.innerHTML = '<div class="reader-code-header"><span></span><button type="button" data-copy-code>Copy code</button></div><span class="reader-code-status" role="status"></span>'
    wrapper.querySelector('.reader-code-header span').textContent = handbookCodeLabel(block.querySelector('code')?.className)
    block.before(wrapper)
    wrapper.insertBefore(block, wrapper.lastElementChild)
    block.tabIndex = 0
  }

  const script = document.createElement('script')
  script.textContent = `
    (() => {
      const outline = document.querySelector('.chapter-outline');
      const aside = document.querySelector('aside');
      const toggle = document.querySelector('.reader-chapters-toggle');
      const sheet = document.getElementById('reader-chapters');
      const compact = matchMedia('(max-width: 820px)');
      function setOutline() {
        if (compact.matches) {
          sheet.querySelector('.reader-chapter-sheet-body').append(outline);
        } else {
          if (sheet.open) sheet.close();
          aside.append(outline);
        }
      }
      setOutline();
      compact.addEventListener('change', setOutline);
      toggle.addEventListener('click', () => {
        sheet.showModal();
        toggle.setAttribute('aria-expanded', 'true');
        (sheet.querySelector('[aria-current="location"]') || sheet.querySelector('nav a'))?.focus();
      });
      sheet.addEventListener('close', () => toggle.setAttribute('aria-expanded', 'false'));
      sheet.addEventListener('click', (event) => {
        if (event.target === sheet || event.target.closest('nav a[href^="#"]')) sheet.close();
      });

      document.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-copy-prompt], [data-copy-code]');
        if (!button) return;
        const isCode = button.hasAttribute('data-copy-code');
        const note = button.closest(isCode ? '.reader-code' : '.chapter-prompt');
        const content = note.querySelector(isCode ? 'pre' : '.chapter-prompt-text');
        const status = note.querySelector(isCode ? '.reader-code-status' : '.chapter-prompt-status');
        try {
          await navigator.clipboard.writeText(content.textContent);
          status.textContent = isCode ? 'Code copied.' : 'Prompt copied.';
        } catch {
          const selection = window.getSelection();
          if (selection) {
            const range = document.createRange();
            range.selectNodeContents(content);
            selection.removeAllRanges();
            selection.addRange(range);
          }
          status.textContent = 'Text selected. Copy it using your browser menu.';
        }
      });
    })();
  `
  document.body.append(script)

  return '<!doctype html>' + document.documentElement.outerHTML
}

function attachChapterTutors(document, book) {
  const chapters = []
  for (const section of document.querySelectorAll('main section.module[id]')) {
    const questionBlock = section.querySelector('.questions')
    const title = section.querySelector('h2')?.textContent.trim()
    const topics = [...section.querySelectorAll('.topic')].map((topic) =>
      [...topic.children].map((part) => part.textContent.trim()).filter(Boolean).join(' — '))
    const questionItems = [...(questionBlock?.querySelectorAll('ol > li') ?? [])]
    const questions = questionItems.map((item) => item.textContent.trim())
    if (!title || !topics.length || !questions.length) continue

    const reference = [...section.querySelectorAll(':scope > .reader-code > pre')].map((code) => code.textContent.trim()).join('\n\n')
    const explain = document.createElement('div')
    const answers = document.createElement('div')
    const chat = document.createElement('div')
    explain.className = 'chapter-tutor-action'
    answers.className = 'chapter-tutor-action'
    questionBlock.before(explain)
    questionBlock.append(answers)
    questionBlock.after(chat)
    chapters.push({ id: section.id, context: { book: book.title, title, topics, questions, reference }, questionItems, explain, answers, chat })
  }
  return chapters
}

function ReadingProgress({ document, bookId, anchor, progress = 0, promptOpen = false }) {
  useEffect(() => {
    const view = document.defaultView
    if (!view) return undefined
    let active = true
    let ready = false
    let timer
    let currentSection
    const links = document.querySelectorAll('.chapter-outline nav a[href^="#"]')
    const currentTitle = document.querySelector('.reader-current-chapter')
    const progressPanel = document.querySelector('.reader-chapter-progress')
    const progressLabel = progressPanel.querySelector('span')
    const meter = progressPanel.querySelector('progress')

    function updateMeter() {
      const checks = currentSection?.querySelectorAll('input[type="checkbox"][data-id]')
      progressPanel.hidden = !checks?.length
      if (progressPanel.hidden) return
      const checked = [...checks].filter((checkbox) => checkbox.checked).length
      meter.max = checks.length
      meter.value = checked
      progressLabel.textContent = `${checked} of ${checks.length} topics checked`
    }

    function savePosition() {
      window.clearTimeout(timer)
      if (!ready || !document.defaultView) return
      const { path, chapter, chapterId } = getReadingLocation(document)
      const section = document.getElementById(chapterId)
      if (section !== currentSection) {
        currentSection = section
        currentTitle.textContent = chapter
        for (const link of links) {
          if (link.getAttribute('href') === '#' + chapterId) link.setAttribute('aria-current', 'location')
          else link.removeAttribute('aria-current')
        }
        updateMeter()
      }
      updateWorkspace((workspace) => {
        const last = workspace.lastHandbook
        if (last?.bookId === bookId && last.path === path && last.chapter === chapter) return workspace
        return { ...workspace, lastHandbook: { bookId, path, chapter } }
      })
    }

    function onScroll() {
      window.clearTimeout(timer)
      timer = window.setTimeout(savePosition, 240)
    }

    void document.fonts.ready.then(() => {
      if (!active) return
      if (anchor) restoreReadingPosition(document, { anchor, progress, promptOpen })
      ready = true
      savePosition()
    })
    view.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('change', updateMeter)
    window.addEventListener('hashchange', savePosition)
    window.addEventListener('pagehide', savePosition)
    return () => {
      active = false
      window.clearTimeout(timer)
      view.removeEventListener('scroll', onScroll)
      document.removeEventListener('change', updateMeter)
      window.removeEventListener('hashchange', savePosition)
      window.removeEventListener('pagehide', savePosition)
    }
  }, [document, bookId, anchor, progress, promptOpen])
  return null
}

function HandbookDocument({ book, theme, palette, textSize, lumos, sectionId, readingPosition }) {
  const { data: { revisionItems } } = useWorkspace()
  const saved = useMemo(() => new Set(revisionItems.map(revisionKey)), [revisionItems])
  const frame = useRef(null)
  const appearance = useRef({ theme, palette, textSize, lumos })
  const [source, setSource] = useState(null)
  const [failed, setFailed] = useState(false)
  const [reader, setReader] = useState(null)
  const [preparedContent, setPreparedContent] = useState(undefined)

  useEffect(() => {
    const request = new AbortController()
    let url
    async function load() {
      try {
        const html = await fetchHandbook(book.id, request.signal)
        if (request.signal.aborted) return
        url = URL.createObjectURL(new Blob([buildReader(html, appearance.current, book)], { type: 'text/html' }))
        setSource(url)
      } catch {
        if (!request.signal.aborted) setFailed(true)
      }
    }
    void load()
    void loadHandbookContent(book.title).catch(() => null).then((content) => {
      if (!request.signal.aborted) setPreparedContent(content)
    })
    return () => {
      request.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [book])

  function initializeReader() {
    const document = frame.current?.contentDocument
    if (!document?.querySelector('main')) return
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.palette = palette
    document.documentElement.dataset.textSize = textSize
    document.documentElement.dataset.lumos = lumos
    if (reader?.document !== document) {
      setReader({ document, chapters: attachChapterTutors(document, book) })
    }
  }

  useEffect(() => {
    appearance.current = { theme, palette, textSize, lumos }
    const document = frame.current?.contentDocument
    if (!document) return
    const { dataset } = document.documentElement
    dataset.theme = theme
    dataset.palette = palette
    if (dataset.textSize === textSize && dataset.lumos === String(lumos)) return
    const { path } = getReadingLocation(document)
    const chapterSheet = document.querySelector('.reader-chapter-sheet[open]')
    if (lumos && chapterSheet) chapterSheet.close()
    dataset.textSize = textSize
    dataset.lumos = lumos
    const position = parseReadingPosition(...path.slice(1).split('/'))
    if (position) restoreReadingPosition(document, position)
  }, [theme, palette, textSize, lumos])

  useEffect(() => {
    if (!lumos || !reader) return undefined
    const document = reader.document
    return attachWandCursor(document.documentElement, document.querySelector('.reader-wand'))
  }, [lumos, reader])

  if (failed) return <p className="notice notice-danger" role="alert">The handbook couldn’t load. Reopen it from the library to try again.</p>
  if (!source) return <div className="handbook-loading" role="status">Opening handbook…</div>

  const anchor = readingPosition?.anchor ?? sectionId
  return (
    <>
      <iframe ref={frame} className="handbook-frame" title={book.title + ' interview handbook'} src={anchor ? source + '#' + anchor : source} onLoad={initializeReader} />
      {reader && (
        <>
          <ReadingProgress document={reader.document} bookId={book.id} anchor={anchor}
            progress={readingPosition?.progress} promptOpen={readingPosition?.promptOpen} />
          <Suspense fallback={null}>
            {preparedContent !== undefined && reader.chapters.map((chapter) =>
              <HandbookTutor key={chapter.id} chapter={chapter} bookId={book.id} track={book.track}
                preparedContent={preparedContent} saved={saved} />)}
          </Suspense>
        </>
      )}
    </>
  )
}

function HandbookReader({ book, theme, palette, textSize, sectionId, readingPosition, fullPage = false }) {
  const reader = useRef(null)
  const wand = useRef(null)
  const entryPointer = useRef(null)
  const [lumos, setLumos] = useState(false)
  const fullPagePath = '#handbooks/' + book.id + '/read'

  useEffect(() => {
    if (!lumos) return undefined
    return attachWandCursor(reader.current, wand.current, entryPointer.current)
  }, [lumos])

  function toggleLumos(event) {
    entryPointer.current = !lumos && event.detail ? {
      target: event.target,
      pointerType: event.nativeEvent.pointerType || 'mouse',
      clientX: event.clientX,
      clientY: event.clientY,
    } : null
    setLumos(!lumos)
  }

  function syncFullPageLink(event) {
    const document = reader.current?.querySelector('.handbook-frame')?.contentDocument
    if (document?.querySelector('main')) event.currentTarget.href = fullPagePath + getReadingPath(document)
  }

  return (
    <section ref={reader} className={fullPage ? 'handbook-reader handbook-reader-full' : 'handbook-reader'} aria-label={book.title}>
      <div className="reader-wand" aria-hidden="true" ref={wand}><span className="reader-wand-light" /></div>
      <header className="handbook-reader-bar">
        <a className="secondary-link" href="#handbooks"><ArrowLeft size={16} /> All handbooks</a>
        <h1>{book.title}</h1>
        <div className="handbook-reader-actions">
          <button type="button" className="button button-outline lumos-switch" aria-label="Lumos Reading Mode"
            aria-pressed={lumos} onClick={toggleLumos}>
            <LampDesk size={16} aria-hidden="true" /> {lumos ? 'Exit Lumos' : 'Lumos'}
          </button>
          <label className="handbook-text-size">Text size
            <select value={textSize} onChange={(event) => {
              const handbookTextSize = event.currentTarget.value
              updateWorkspace((workspace) => ({ ...workspace, settings: { ...workspace.settings, handbookTextSize } }))
            }}>
              <option value="standard">Standard</option>
              <option value="large">Large</option>
              <option value="extra-large">Extra large</option>
            </select>
          </label>
          {!lumos && <a className="secondary-link" href={'#roadmap/' + book.id}>View roadmap <ArrowRight size={15} /></a>}
          {!fullPage && !lumos && (
            <a className="button button-primary" href={fullPagePath + (sectionId ? '/' + sectionId + '/0' : '')}
              target="_blank" rel="noopener noreferrer" onPointerDown={syncFullPageLink} onClick={syncFullPageLink} onFocus={syncFullPageLink}>
              Open full page <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          )}
        </div>
      </header>
      <HandbookDocument key={book.id} book={book} theme={theme} palette={palette} textSize={textSize}
        lumos={lumos} sectionId={sectionId} readingPosition={readingPosition} />
    </section>
  )
}

export default function Handbooks({ bookId, theme, palette = 'classic', textSize = 'standard', sectionId, readingPosition, fullPage = false }) {
  const book = HANDBOOKS.find(({ id }) => id === bookId)
  if (book) return <HandbookReader book={book} theme={theme} palette={palette} textSize={textSize} sectionId={sectionId} readingPosition={readingPosition} fullPage={fullPage} />

  return (
    <>
      <PageHeading title="Interview handbooks" />
      <HandbookShelf />
    </>
  )
}
