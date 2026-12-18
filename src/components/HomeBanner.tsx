import { useRef, useState } from 'react'
import { Link } from 'react-router'
import fallbackImage from '../assets/komin-banner.jpg'
import type { Banner } from '../data/products'
import CatalogImage from './CatalogImage'

const fallback = {
  id: '',
  title: 'ကိုမင်း D.I.Y ပစ္စည်းများ',
  description: 'အကောင်းဆုံး ပစ္စည်းများကို ရှာဖွေဝယ်ယူပါ',
  image: fallbackImage,
}

export default function HomeBanner({ banners }: { banners: Banner[] }) {
  const items = banners.length ? banners : [fallback]
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const multiple = items.length > 1

  function goTo(index: number) {
    const viewport = track.current
    if (!viewport) return

    const next = Math.min(items.length - 1, Math.max(0, index))
    viewport.scrollTo({ left: next * viewport.clientWidth })
  }

  return (
    <section className="home-banner" aria-label="အထူးကြော်ငြာများ">
      <div
        className="home-banner__track"
        ref={track}
        tabIndex={multiple ? 0 : undefined}
        onScroll={(event) => {
          const { scrollLeft, clientWidth } = event.currentTarget
          if (clientWidth) setActive(Math.max(0, Math.min(items.length - 1, Math.round(scrollLeft / clientWidth))))
        }}
        onKeyDown={(event) => {
          if (!multiple || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
          event.preventDefault()
          goTo(active + (event.key === 'ArrowRight' ? 1 : -1))
        }}
      >
        {items.map(({ id, title, description, image }, index) => (
          <article className="home-banner__slide" key={id || 'fallback'} inert={index !== active} aria-hidden={index !== active}>
            <div className="home-banner__card">
              <CatalogImage src={image ?? fallbackImage} sizes="(max-width: 43.75rem) calc(100vw - 20px), (min-width: 73rem) 68rem, 100vw" priority={index === 0} />
              <div className="home-banner__copy">
                <h2>{title || fallback.title}</h2>
                <p>{description || fallback.description}</p>
                {id && <Link className="home-banner__action" to={'/banner/' + encodeURIComponent(id)}>မြန်မြန်ဝယ်မယ်</Link>}
              </div>
            </div>
          </article>
        ))}
      </div>
      {multiple && (
        <div className="home-banner__controls">
          {items.map(({ id }, index) => (
            <button key={id} type="button" aria-label={'ကြော်ငြာ ' + (index + 1)}
              aria-current={index === active ? 'true' : undefined} onClick={() => goTo(index)}>
              <span aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
