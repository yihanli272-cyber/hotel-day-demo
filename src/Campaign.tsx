import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { HotelDay } from './HotelDay'
import { Explore } from './Explore'
import { Compare } from './Compare'
import { Icon } from './Icons'
import './style.css'

const chapters = [
  {id: 'day', name: 'The Hotel Day'},
  {id: 'explore', name: 'Explore the Hotel'},
  {id: 'compare', name: 'A Better Way'},
]
const portrait = '(max-width: 700px) and (max-aspect-ratio: 6/5), (max-aspect-ratio: 4/5)'

function DemoLink() {
  return (
    <a className="action demo" href="https://www.smartorder.ai/request-a-demo/" target="_blank" rel="noopener noreferrer">
      Book a demo <Icon name="external" size={17} />
    </a>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState('')
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) setCurrent(entry.target.id)
      }
    }, { rootMargin: '-22% 0px -72% 0px' })
    document.querySelectorAll('main > section').forEach(section => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    function dismiss(event: Event) {
      if (!(event.target as Element).closest('header')) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <header>
      <div className="nav-wrap">
        <a href="#home" className="brand" aria-label="Smart Order home" onClick={() => setOpen(false)}>
          <img src="/smart-order.svg" alt="Smart Order" />
        </a>
        <button className="menu" ref={toggle} onClick={() => setOpen(!open)}
          aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="chapters">
          <Icon name={open ? 'close' : 'menu'} size={23} />
        </button>
        <nav id="chapters" aria-label="Chapters" className={open ? 'open' : ''}>
          {chapters.map(({id, name}) => (
            <a key={id} href={'#' + id} aria-current={current === id ? 'location' : undefined}
              onClick={() => setOpen(false)}>{name}</a>
          ))}
        </nav>
        <DemoLink />
      </div>
    </header>
  )
}

function Hero() {
  const hero = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animations = gsap.context(() => {
      gsap.from('.hero-text > *', {
        opacity: 0, y: 15, duration: 0.75, stagger: 0.085, ease: 'power3.out', clearProps: 'opacity,transform',
      })
      gsap.from('.hero-photo', {scale: 1.035, duration: 2.4, ease: 'power2.out', clearProps: 'transform'})
    }, hero)
    return () => animations.revert()
  }, [])
  return (
    <section id="home" className="hero" aria-labelledby="title" ref={hero}>
      <picture>
        <source media={portrait} srcSet="/hotel-mobile.webp" />
        <img className="hero-photo" src="/hotel.webp" alt="A white hotel with curved balconies and a sculptural pine reflected in a still pool" fetchPriority="high" />
      </picture>
      <div className="hero-text">
        <p className="eyebrow">A Hotel Day, Reimagined</p>
        <h1 id="title">A better day<br />starts here.</h1>
        <p className="subtitle">Reimagining the way hotels work.</p>
        <a className="action" href="#day">Explore the day <Icon name="down" size={19} /></a>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="closing" id="closing" aria-labelledby="ending">
      <picture>
        <source media={portrait} srcSet="/night-mobile.webp" />
        <img src="/night.webp" alt="" loading="lazy" />
      </picture>
      <div className="closing-copy">
        <h2 id="ending">Less complexity.<br />More hospitality.</h2>
        <p>Smart Order brings everyday hotel work together so your team can focus on your guests.</p>
        <DemoLink />
      </div>
    </section>
  )
}

export function Campaign() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <HotelDay />
        <Explore />
        <Compare />
        <Closing />
      </main>
      <footer className="nav-wrap">
        <img className="brand" src="/smart-order.svg" alt="Smart Order" />
        <a href="#home">Back to top <Icon name="up" size={16} /></a>
      </footer>
    </>
  )
}

