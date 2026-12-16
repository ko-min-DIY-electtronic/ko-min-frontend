import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'

const visibilityListeners = new WeakMap<Element, (visible: boolean) => void>()
let viewportObserver: IntersectionObserver | undefined

function observeNearViewport(element: Element, onChange: (visible: boolean) => void) {
  viewportObserver ??= new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) visibilityListeners.get(target)?.(isIntersecting)
  }, { rootMargin: '650px 0px' })

  visibilityListeners.set(element, onChange)
  viewportObserver.observe(element)
  return () => {
    viewportObserver?.unobserve(element)
    visibilityListeners.delete(element)
  }
}

export default function WindowedChunk({ children, className, spacerClassName, spacerStyle, browseLabel }: {
  children: ReactNode
  className: string
  spacerClassName: string
  spacerStyle: CSSProperties
  browseLabel: string
}) {
  const chunk = useRef<HTMLDivElement>(null)
  const focusDestination = useRef<'first' | 'last' | null>(null)
  const [nearViewport, setNearViewport] = useState(() => typeof IntersectionObserver === 'undefined')
  const [hasFocus, setHasFocus] = useState(false)
  const [width, setWidth] = useState(0)
  const [measuredSize, setMeasuredSize] = useState<{ width: number; height: number }>()
  const showContent = nearViewport || hasFocus

  useEffect(() => {
    if (!chunk.current || typeof IntersectionObserver === 'undefined') return
    return observeNearViewport(chunk.current, setNearViewport)
  }, [])

  useLayoutEffect(() => {
    const node = chunk.current
    if (!node) return

    if (showContent && focusDestination.current) {
      const controls = node.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
      const destination = focusDestination.current
      focusDestination.current = null
      const control = destination === 'first' ? controls[0] : controls[controls.length - 1]
      control?.focus()
    }

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setWidth(width)
      if (showContent) setMeasuredSize({ width, height })
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [showContent])

  function showForKeyboard(previous: EventTarget | null) {
    const enteredFromBelow = previous instanceof Node
      && Boolean((chunk.current?.compareDocumentPosition(previous) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING)
    focusDestination.current = enteredFromBelow ? 'last' : 'first'
    setHasFocus(true)
  }

  return (
    <div
      className={className}
      ref={chunk}
      onFocusCapture={(event) => {
        if (showContent) setHasFocus(true)
        else showForKeyboard(event.relatedTarget)
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false)
      }}
    >
      {showContent ? (
        children
      ) : (
        <div className={spacerClassName} style={{
          ...spacerStyle,
          blockSize: measuredSize?.width === width ? measuredSize?.height : undefined,
        }}>
          <button className="windowed-chunk__enter" type="button" onClick={() => showForKeyboard(null)}>
            {browseLabel}
          </button>
        </div>
      )}
    </div>
  )
}
