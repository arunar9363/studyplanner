export function attachWandCursor(surface, wand, initialPointer) {
  const view = surface.ownerDocument.defaultView
  if (!view || !wand) return undefined
  const finePointer = view.matchMedia('(any-pointer: fine)')

  function hideWand() {
    surface.classList.remove('has-wand-cursor')
  }

  function moveWand(event) {
    const nativeCursor = event.target.closest('iframe, textarea, input:not([type=checkbox]), select, [contenteditable=true]')
    if (!finePointer.matches || !['mouse', 'pen'].includes(event.pointerType) || nativeCursor) {
      hideWand()
      return
    }
    wand.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`
    surface.classList.add('has-wand-cursor')
  }

  surface.addEventListener('pointermove', moveWand, { passive: true })
  surface.addEventListener('pointerover', moveWand, { passive: true })
  surface.addEventListener('pointerleave', hideWand)
  view.addEventListener('blur', hideWand)
  if (initialPointer) moveWand(initialPointer)
  return () => {
    hideWand()
    surface.removeEventListener('pointermove', moveWand)
    surface.removeEventListener('pointerover', moveWand)
    surface.removeEventListener('pointerleave', hideWand)
    view.removeEventListener('blur', hideWand)
  }
}
