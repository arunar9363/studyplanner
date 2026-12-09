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

export function getReadingPath(document) {
  if (!document.defaultView?.scrollY) return ''
  const inset = readingInset(document)
  let closest
  for (const block of document.querySelectorAll(anchorSelector)) {
    const bounds = block.getBoundingClientRect()
    if (bounds.height > 0 && bounds.top <= inset && (!closest || bounds.top >= closest.bounds.top)) {
      closest = { block, bounds }
    }
  }
  if (!closest) return ''

  const { block, bounds } = closest
  const offset = Math.round(Math.min(1, (inset - bounds.top) / bounds.height) * progressScale)
  const prompt = block.matches('details.chapter-prompt[open]') ? '/open' : ''
  return '/' + encodeURIComponent(block.id) + '/' + offset + prompt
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
