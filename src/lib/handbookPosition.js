const anchorSelector = '[data-reading-anchor]'
const progressScale = 1000

export function markReadingAnchors(document) {
  document.querySelectorAll('main > .hero, main > section[id], main > section > *, main .questions li, main .tablewrap tr, main > .chapter-prompt, main > footer')
    .forEach((block, index) => {
      block.id ||= 'reading-' + index
      block.setAttribute('data-reading-anchor', '')
    })
}

export function parseReadingPosition(anchor, offset, prompt) {
  if (!/^[a-z0-9_-]{1,80}$/i.test(anchor ?? '') || !/^\d{1,4}$/.test(offset ?? '')) return null
  const progress = Number(offset) / progressScale
  if (progress > 1) return null
  return { anchor, progress, promptOpen: prompt === 'open' }
}

function readingInset(document) {
  const style = document.defaultView.getComputedStyle(document.documentElement)
  return Number.parseFloat(style.scrollPaddingTop) || 0
}

export function getReadingLocation(document) {
  const start = { path: '', chapter: '', chapterId: '' }
  if (!document.defaultView?.scrollY) return start
  const inset = readingInset(document)
  let closest
  for (const block of document.querySelectorAll(anchorSelector)) {
    const bounds = block.getBoundingClientRect()
    if (bounds.height > 0 && bounds.top <= inset && (!closest || bounds.top >= closest.bounds.top)) {
      closest = { block, bounds }
    }
  }
  if (!closest) return start

  const { block, bounds } = closest
  const offset = Math.round(Math.min(1, (inset - bounds.top) / bounds.height) * progressScale)
  const prompt = block.matches('details.chapter-prompt[open]') ? '/open' : ''
  const section = block.closest('section') ?? (block.matches('.chapter-prompt') ? block.previousElementSibling : null)
  return {
    path: '/' + encodeURIComponent(block.id) + '/' + offset + prompt,
    chapter: section?.querySelector('h2')?.textContent.trim() ?? '',
    chapterId: section?.id ?? '',
  }
}

export function getReadingPath(document) {
  return getReadingLocation(document).path
}

export function normalizeLastHandbook(value) {
  if (typeof value?.bookId !== 'string' || !/^[a-z0-9-]+$/.test(value.bookId)) return null
  const path = typeof value.path === 'string' && value.path.startsWith('/') &&
    parseReadingPosition(...value.path.slice(1).split('/')) ? value.path : ''
  return { bookId: value.bookId, path, chapter: typeof value.chapter === 'string' ? value.chapter : '' }
}

export function restoreReadingPosition(document, { anchor, progress, promptOpen }) {
  const block = document.getElementById(anchor)
  const view = document.defaultView
  if (!view || !block?.matches(anchorSelector)) return
  if (promptOpen && block.matches('details.chapter-prompt')) block.open = true
  const bounds = block.getBoundingClientRect()
  const top = view.scrollY + bounds.top + bounds.height * progress - readingInset(document)
  view.scrollTo({ top: Math.max(0, top), behavior: 'instant' })
}
