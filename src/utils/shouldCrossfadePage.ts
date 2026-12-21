export function shouldCrossfadePage() {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
