import { useRef, useState } from 'react'
import CatalogImage from './CatalogImage'

export default function ProductImageGallery({ images, name, tags }: { images: string[]; name: string; tags: string[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const slides = images.length ? images : [null]
  const hasMultiple = slides.length > 1

  function goTo(index: number) {
    const viewport = track.current
    if (!viewport) return

    const next = Math.max(0, Math.min(index, slides.length - 1))
    viewport.scrollTo({ left: next * viewport.clientWidth })
    setActive(next)
  }

  return (
    <div className="product-gallery" role="group" aria-label="Product photos">
      <div
        ref={track}
        className="product-gallery__track"
        tabIndex={hasMultiple ? 0 : undefined}
        onScroll={(event) => {
          const { clientWidth, scrollLeft } = event.currentTarget
          if (clientWidth) setActive(Math.max(0, Math.min(Math.round(scrollLeft / clientWidth), slides.length - 1)))
        }}
        onKeyDown={(event) => {
          if (!hasMultiple || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return

          event.preventDefault()
          goTo(active + (event.key === 'ArrowRight' ? 1 : -1))
        }}
      >
        {slides.map((src, index) => (
          <div className="product-gallery__slide" aria-hidden={index !== active} key={src ?? 'empty'}>
            <CatalogImage
              src={src}
              alt={name + ' — photo ' + (index + 1)}
              sizes="(min-width: 58rem) 38rem, 94vw"
              priority={index === 0}
            />
          </div>
        ))}
      </div>

      {tags.length > 0 && (
        <ul className="product-gallery__tags">
          {tags.slice(0, 2).map((tag) => <li key={tag}>{tag}</li>)}
        </ul>
      )}
      {images.length > 0 && (
        <div className="product-gallery__indicators" aria-hidden="true">
          {images.map((src, index) => <span key={src} data-active={index === active || undefined} />)}
        </div>
      )}
      {hasMultiple && (
        <>
          <button
            className="product-gallery__arrow product-gallery__arrow--previous"
            type="button"
            aria-label="Previous photo"
            disabled={active === 0}
            onClick={() => goTo(active - 1)}
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            className="product-gallery__arrow product-gallery__arrow--next"
            type="button"
            aria-label="Next photo"
            disabled={active === slides.length - 1}
            onClick={() => goTo(active + 1)}
          >
            <span aria-hidden="true">›</span>
          </button>
          <span className="product-gallery__count" aria-live="polite">
            {active + 1} / {slides.length}
          </span>
        </>
      )}
    </div>
  )
}
