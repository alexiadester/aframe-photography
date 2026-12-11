import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { balletPhotoSizes } from '../data/balletPhotos'
import './BalletConcert.css'

// Private proofing gallery. Not linked from the menu and hidden from search
// engines, so only people with the link can find it.

const PRICE_PER_PHOTO = 10 // Rand
const WHATSAPP_DISPLAY = '083 600 2843'
const WHATSAPP_INTL = '27836002843' // same number in international format for wa.me links
const STORAGE_KEY = 'aframe-ballet-selection'

const pad = (n: number) => String(n).padStart(3, '0')
const photos = balletPhotoSizes.map(([w, h], i) => ({
  n: i + 1,
  w,
  h,
  thumb: `/ballet-photos/thumbs/${pad(i + 1)}.jpg`,
  full: `/ballet-photos/full/${pad(i + 1)}.jpg`,
}))

function loadSelection(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : []
  } catch {
    return []
  }
}

export default function BalletConcert() {
  const [active, setActive] = useState<number | null>(null)
  const [selected, setSelected] = useState<number[]>(loadSelection)
  const [copied, setCopied] = useState(false)
  const [posterOpen, setPosterOpen] = useState(false)

  useEffect(() => {
    if (!posterOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPosterOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [posterOpen])
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  // Keep this page out of search results.
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    const prevTitle = document.title
    document.title = 'Ballet Concert | A-Frame Photography'
    return () => {
      meta.remove()
      document.title = prevTitle
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selected))
    } catch {
      /* storage unavailable, selection just won't persist */
    }
  }, [selected])

  const sortedSelection = useMemo(() => [...selected].sort((a, b) => a - b), [selected])

  const toggle = (n: number) =>
    setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]))

  const next = useCallback(
    () => setActive((i) => (i === null ? null : (i + 1) % photos.length)),
    [],
  )
  const prev = useCallback(
    () => setActive((i) => (i === null ? null : (i - 1 + photos.length) % photos.length)),
    [],
  )

  // Keyboard controls + lock page scroll while the viewer is open.
  useEffect(() => {
    if (active === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [active, next, prev])

  // Preload the neighbouring photos so swiping feels instant.
  useEffect(() => {
    if (active === null) return
    for (const offset of [1, -1, 2]) {
      const p = photos[(active + offset + photos.length) % photos.length]
      const img = new Image()
      img.src = p.full
    }
  }, [active])

  const onTouchStart = (e: React.TouchEvent) => {
    // Two fingers = pinch zoom, not a swipe.
    if (e.touches.length > 1) {
      touchStart.current = null
      return
    }
    const t = e.touches[0]
    touchStart.current = { x: t.clientX, y: t.clientY }
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current || e.touches.length > 0) {
      touchStart.current = null
      return
    }
    // Don't flick to the next photo while the page is pinch-zoomed in.
    if (window.visualViewport && window.visualViewport.scale > 1.05) {
      touchStart.current = null
      return
    }
    const t = e.changedTouches[0]
    const dx = t.clientX - touchStart.current.x
    const dy = t.clientY - touchStart.current.y
    touchStart.current = null
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next()
      else prev()
    } else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) {
      setActive(null)
    }
  }

  const numbersText = sortedSelection.join(', ')
  const whatsappOrder = `https://wa.me/${WHATSAPP_INTL}?text=${encodeURIComponent(
    `Hi Alexia, I would like to order the following ballet concert photos (${selected.length} x R${PRICE_PER_PHOTO} = R${selected.length * PRICE_PER_PHOTO}):\n${numbersText}`,
  )}`
  const whatsappGeneral = `https://wa.me/${WHATSAPP_INTL}?text=${encodeURIComponent(
    'Hi Alexia, I would like to order the following ballet concert photos: ',
  )}`

  const copyNumbers = async () => {
    try {
      await navigator.clipboard.writeText(numbersText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Copy your photo numbers:', numbersText)
    }
  }

  const current = active === null ? null : photos[active]

  return (
    <>
      <section className="section--tight ballet-header">
        <div className="container text-center">
          <span className="eyebrow">Ballet Concert</span>
          <h1>28 November 2026</h1>

          <button
            className="showcase-credit"
            onClick={() => setPosterOpen(true)}
            aria-label="View the Ballet Showcase 2026 poster"
          >
            <img
              src="/ballet-photos/showcase-poster-small.jpg"
              alt="Andrea Khoury Studio of Dancing, Ballet Showcase 2026 poster"
              width={480}
              height={681}
            />
          </button>
          <p className="ballet-header__intro">
            Browse the photos below and note the numbers of the ones you love. Tap a photo
            to view it full screen and swipe to flick through. You can also tap the heart
            on any photo to add it to your list.
          </p>

          <div className="ballet-order">
            <p className="ballet-order__price">
              Photos are <strong>R{PRICE_PER_PHOTO} per photo</strong>.
            </p>
            <p className="ballet-order__how">
              To order, WhatsApp Alexia on{' '}
              <a href={whatsappGeneral} target="_blank" rel="noreferrer">
                {WHATSAPP_DISPLAY}
              </a>{' '}
              with the numbers of the photos you would like.
            </p>
            <a className="btn ballet-order__btn" href={whatsappGeneral} target="_blank" rel="noreferrer">
              WhatsApp Alexia
            </a>
          </div>

          <p className="ballet-header__count">{photos.length} photos</p>
        </div>
      </section>

      <section className="ballet-section">
        <div className="ballet-grid">
          {photos.map((p, i) => {
            const isSel = selected.includes(p.n)
            return (
              <figure className={`ballet-tile ${isSel ? 'is-selected' : ''}`} key={p.n}>
                <button
                  className="ballet-tile__open"
                  onClick={() => setActive(i)}
                  aria-label={`View photo ${p.n}`}
                >
                  <img src={p.thumb} alt={`Ballet concert photo ${p.n}`} width={p.w} height={p.h} loading="lazy" decoding="async" />
                </button>
                <figcaption className="ballet-tile__bar">
                  <span className="ballet-tile__num">{p.n}</span>
                  <button
                    className={`heart ${isSel ? 'is-on' : ''}`}
                    onClick={() => toggle(p.n)}
                    aria-pressed={isSel}
                    aria-label={isSel ? `Remove photo ${p.n} from my list` : `Add photo ${p.n} to my list`}
                  >
                    {isSel ? '♥' : '♡'}
                  </button>
                </figcaption>
              </figure>
            )
          })}
        </div>
      </section>

      {selected.length > 0 && active === null && (
        <div className="ballet-selbar" role="region" aria-label="Your selected photos">
          <div className="ballet-selbar__text">
            <strong>
              {selected.length} photo{selected.length === 1 ? '' : 's'} selected, R
              {selected.length * PRICE_PER_PHOTO}
            </strong>
            <span>{numbersText}</span>
          </div>
          <div className="ballet-selbar__actions">
            <button className="btn btn--small btn--outline" onClick={copyNumbers}>
              {copied ? 'Copied!' : 'Copy numbers'}
            </button>
            <a className="btn btn--small" href={whatsappOrder} target="_blank" rel="noreferrer">
              WhatsApp my order
            </a>
            <button
              className="ballet-selbar__clear"
              onClick={() => {
                if (window.confirm('Clear all selected photos?')) setSelected([])
              }}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {posterOpen && (
        <div
          className="poster-view"
          role="dialog"
          aria-modal="true"
          aria-label="Ballet Showcase 2026 poster"
          onClick={() => setPosterOpen(false)}
        >
          <button className="viewer__close poster-view__close" aria-label="Close">
            &times;
          </button>
          <img
            src="/ballet-photos/showcase-poster.jpg"
            alt="Andrea Khoury Studio of Dancing, Ballet Showcase 2026 poster"
          />
        </div>
      )}

      {current && active !== null && (
        <div
          className="viewer"
          role="dialog"
          aria-modal="true"
          aria-label={`Photo ${current.n} of ${photos.length}`}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div className="viewer__top">
            <span className="viewer__num">
              Photo <strong>{current.n}</strong> of {photos.length}
            </span>
            <button className="viewer__close" onClick={() => setActive(null)} aria-label="Close">
              &times;
            </button>
          </div>

          <div className="viewer__stage" onClick={() => setActive(null)}>
            <img
              key={current.n}
              src={current.full}
              alt={`Ballet concert photo ${current.n}`}
              className="viewer__img"
              onClick={(e) => e.stopPropagation()}
              draggable={false}
            />
          </div>

          <button className="viewer__nav viewer__nav--prev" onClick={prev} aria-label="Previous photo">
            &#8249;
          </button>
          <button className="viewer__nav viewer__nav--next" onClick={next} aria-label="Next photo">
            &#8250;
          </button>

          <div className="viewer__bottom">
            <button
              className={`viewer__select ${selected.includes(current.n) ? 'is-on' : ''}`}
              onClick={() => toggle(current.n)}
            >
              {selected.includes(current.n)
                ? `♥ Photo ${current.n} is on my list`
                : `♡ Add photo ${current.n} to my list`}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
