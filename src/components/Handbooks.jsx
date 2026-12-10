import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Pause, Play } from 'lucide-react'
import serifFont from '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2?url'
import readerStyles from '../handbook-reader.css?raw'
import { fetchHandbook, HANDBOOKS, handbookAssetPath } from '../lib/handbooks'
import { getReadingPath, markReadingAnchors, restoreReadingPosition } from '../lib/handbookPosition'
import { addHandbookPrompts } from '../lib/handbookPrompts'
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

export function HandbookShelf({ onHome = false }) {
  const Heading = onHome ? 'h3' : 'h2'
  const scroller = useRef(null)
  const [playing, setPlaying] = useState(() => onHome && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)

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

function buildReader(source, theme, book) {
  const document = new DOMParser().parseFromString(source, 'text/html')
  const aside = document.querySelector('aside')
  if (!aside?.querySelector('nav') || !document.querySelector('main')) throw new Error('Invalid handbook')

  document.documentElement.dataset.theme = theme
  document.head.querySelectorAll('style').forEach((style) => style.remove())
  const style = document.createElement('style')
  const font = new URL(serifFont, window.location.href).href
  style.textContent = '@font-face{font-family:Instrument Serif;src:url("' + font + '") format("woff2");font-display:swap}' + readerStyles.trimStart()
  document.head.append(style)

  for (const link of document.querySelectorAll('a[data-handbook-download]')) {
    link.href = new URL(handbookAssetPath(link.getAttribute('href')), window.location.href).href
  }

  const details = document.createElement('details')
  details.className = 'chapter-outline'
  const summary = document.createElement('summary')
  summary.textContent = 'Contents'
  details.append(summary, ...aside.childNodes)
  aside.append(details)

  addHandbookPrompts(document, book)
  markReadingAnchors(document)

  const script = document.createElement('script')
  script.textContent = `
    (() => {
      const outline = document.querySelector('.chapter-outline');
      const compact = matchMedia('(max-width: 820px)');
      function setOutline() { outline.open = !compact.matches }
      setOutline();
      compact.addEventListener('change', setOutline);
      outline.addEventListener('click', (event) => {
        if (compact.matches && event.target.closest('a[href^="#"]')) outline.open = false;
      });

      document.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-copy-prompt]');
        if (!button) return;
        const note = button.closest('.chapter-prompt');
        const prompt = note.querySelector('.chapter-prompt-text');
        const status = note.querySelector('.chapter-prompt-status');
        try {
          await navigator.clipboard.writeText(prompt.textContent);
          status.textContent = 'Prompt copied.';
        } catch {
          const selection = window.getSelection();
          if (selection) {
            const range = document.createRange();
            range.selectNodeContents(prompt);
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
    const questions = [...(questionBlock?.querySelectorAll('ol > li') ?? [])].map((item) => item.textContent.trim())
    if (!title || !topics.length || !questions.length) continue

    const reference = [...section.querySelectorAll(':scope > pre')].map((code) => code.textContent.trim()).join('\n\n')
    const explain = document.createElement('div')
    const answers = document.createElement('div')
    const chat = document.createElement('div')
    explain.className = 'chapter-tutor-action'
    answers.className = 'chapter-tutor-action'
    questionBlock.before(explain)
    questionBlock.append(answers)
    questionBlock.after(chat)
    chapters.push({ id: section.id, context: { book: book.title, title, topics, questions, reference }, explain, answers, chat })
  }
  return chapters
}

function ResumeReading({ document, anchor, progress = 0, promptOpen = false }) {
  useEffect(() => {
    let active = true
    void document.fonts.ready.then(() => {
      if (active) restoreReadingPosition(document, { anchor, progress, promptOpen })
    })
    return () => { active = false }
  }, [document, anchor, progress, promptOpen])
  return null
}

function HandbookDocument({ book, theme, sectionId, readingPosition }) {
  const frame = useRef(null)
  const currentTheme = useRef(theme)
  const [source, setSource] = useState(null)
  const [failed, setFailed] = useState(false)
  const [reader, setReader] = useState(null)

  useEffect(() => {
    const request = new AbortController()
    let url
    async function load() {
      try {
        const html = await fetchHandbook(book.id, request.signal)
        if (request.signal.aborted) return
        url = URL.createObjectURL(new Blob([buildReader(html, currentTheme.current, book)], { type: 'text/html' }))
        setSource(url)
      } catch {
        if (!request.signal.aborted) setFailed(true)
      }
    }
    load()
    return () => {
      request.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [book])

  function initializeReader() {
    const document = frame.current?.contentDocument
    if (!document?.querySelector('main')) return
    document.documentElement.dataset.theme = theme
    if (reader?.document !== document) {
      setReader({ document, chapters: attachChapterTutors(document, book) })
    }
  }

  useEffect(() => {
    currentTheme.current = theme
    const document = frame.current?.contentDocument
    if (document) document.documentElement.dataset.theme = theme
  }, [theme])

  if (failed) return <p className="notice notice-danger" role="alert">The handbook couldn’t load. Reopen it from the library to try again.</p>
  if (!source) return <div className="handbook-loading" role="status">Opening handbook…</div>

  const anchor = readingPosition?.anchor ?? sectionId
  return (
    <>
      <iframe ref={frame} className="handbook-frame" title={book.title + ' interview handbook'} src={anchor ? source + '#' + anchor : source} onLoad={initializeReader} />
      {reader && (
        <Suspense fallback={null}>
          {reader.chapters.map((chapter) => <HandbookTutor key={chapter.id} chapter={chapter} track={book.track} />)}
          {anchor && <ResumeReading document={reader.document} anchor={anchor}
            progress={readingPosition?.progress} promptOpen={readingPosition?.promptOpen} />}
        </Suspense>
      )}
    </>
  )
}

function HandbookReader({ book, theme, sectionId, readingPosition, fullPage = false }) {
  const reader = useRef(null)
  const fullPagePath = '#handbooks/' + book.id + '/read'

  function syncFullPageLink(event) {
    const document = reader.current?.querySelector('.handbook-frame')?.contentDocument
    if (document?.querySelector('main')) event.currentTarget.href = fullPagePath + getReadingPath(document)
  }

  return (
    <section ref={reader} className={fullPage ? 'handbook-reader handbook-reader-full' : 'handbook-reader'} aria-label={book.title}>
      <header className="handbook-reader-bar">
        <a className="secondary-link" href="#handbooks"><ArrowLeft size={16} /> All handbooks</a>
        <h1>{book.title}</h1>
        <div className="handbook-reader-actions">
          <a className="secondary-link" href={'#roadmap/' + book.id}>View roadmap <ArrowRight size={15} /></a>
          {!fullPage && (
            <a className="button button-primary" href={fullPagePath + (sectionId ? '/' + sectionId : '')}
              target="_blank" rel="noopener noreferrer" onPointerDown={syncFullPageLink} onClick={syncFullPageLink} onFocus={syncFullPageLink}>
              Open full page <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          )}
        </div>
      </header>
      <HandbookDocument key={book.id} book={book} theme={theme} sectionId={sectionId} readingPosition={readingPosition} />
    </section>
  )
}

export default function Handbooks({ bookId, theme, sectionId, readingPosition, fullPage = false }) {
  const book = HANDBOOKS.find(({ id }) => id === bookId)
  if (book) return <HandbookReader book={book} theme={theme} sectionId={sectionId} readingPosition={readingPosition} fullPage={fullPage} />

  return (
    <>
      <PageHeading title="Interview handbooks" />
      <HandbookShelf />
    </>
  )
}
