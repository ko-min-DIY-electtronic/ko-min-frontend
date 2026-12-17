interface ListPosition {
  top: number
  railLeft: number
  href: string | null
  section: string | null
}

const positions = new Map<string, ListPosition>()

export function rememberProductLink(key: string, link: HTMLAnchorElement) {
  if (positions.size >= 20) positions.delete(positions.keys().next().value ?? '')
  positions.set(key, {
    top: window.scrollY,
    railLeft: link.closest('[data-product-rail]')?.scrollLeft ?? 0,
    href: link.getAttribute('href'),
    section: link.closest('section[aria-labelledby]')?.getAttribute('aria-labelledby') ?? null,
  })
}

export function restoreProductLink(key: string, main: HTMLElement | null) {
  const position = positions.get(key)
  if (!position || !main) return
  positions.delete(key)
  const target = position
  const content = main

  const deadline = performance.now() + 12_000
  const controller = new AbortController()
  let frame = requestAnimationFrame(restore)
  function stop() {
    cancelAnimationFrame(frame)
    controller.abort()
  }
  window.addEventListener('wheel', stop, { passive: true, signal: controller.signal })
  window.addEventListener('touchstart', stop, { passive: true, signal: controller.signal })

  function restore() {
    if (Math.abs(window.scrollY - target.top) > 1) window.scrollTo(0, target.top)
    const links = content.querySelectorAll<HTMLAnchorElement>('a[data-product-link]')
    for (const link of links) {
      const section = link.closest('section[aria-labelledby]')?.getAttribute('aria-labelledby') ?? null
      if (link.getAttribute('href') !== target.href || section !== target.section) continue
      const rail = link.closest('[data-product-rail]')
      if (rail) rail.scrollLeft = target.railLeft
      const box = link.getBoundingClientRect()
      if (box.bottom <= 0 || box.top >= window.innerHeight) link.scrollIntoView({ block: 'center' })
      link.focus({ preventScroll: true })
      stop()
      return
    }
    if (performance.now() < deadline) frame = requestAnimationFrame(restore)
    else stop()
  }
  return stop
}
