import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { Icon } from './Icons'

const sites = ['Booking.com', 'Agoda', 'Expedia']

export function Flow({connected}: {connected: boolean}) {
  const graph = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animations = gsap.context(() => {
      gsap.fromTo('.routes path', {strokeDashoffset: 1}, {
        strokeDashoffset: 0, duration: 0.55, ease: 'power2.inOut', stagger: connected ? 0 : 0.14,
      })
      gsap.from('.endpoint', {
        opacity: 0, y: 7, duration: 0.38, delay: 0.22, stagger: connected ? 0 : 0.14,
      })
    }, graph)
    return () => animations.revert()
  }, [connected])

  return (
    <div className={'flow' + (connected ? ' connected' : '')} ref={graph} aria-hidden="true">
      <div className="source">
        {connected ? <img src="/smart-order.svg" alt="" /> : <><Icon name="hotel" size={25} />Front desk</>}
      </div>
      <svg className="routes" viewBox="0 0 600 96" fill="none" preserveAspectRatio="none">
        {connected ? (
          <g key="sync">
            <path pathLength="1" d="M300 0V96" />
            <path pathLength="1" d="M300 0V22Q300 48 274 48H126Q100 48 100 74V96" />
            <path pathLength="1" d="M300 0V22Q300 48 326 48H474Q500 48 500 74V96" />
          </g>
        ) : (
          <g key="manual">
            <path pathLength="1" d="M262 0C262 46 100 36 100 96" />
            <path pathLength="1" d="M300 0V96" />
            <path pathLength="1" d="M338 0C338 46 500 36 500 96" />
          </g>
        )}
      </svg>
      <div className="endpoints">
        {sites.map((site, i) => (
          <div key={site} className="endpoint">
            <div className="endpoint-icon"><Icon name={connected ? 'check' : 'edit'} /></div>
            <strong>{site}</strong>
            <span>{connected ? 'Synced' : 'Manual edit ' + (i + 1)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Compare() {
  const [connected, setConnected] = useState(false)
  return (
    <section id="compare" className="chapter compare" aria-labelledby="compare-heading">
      <div className="wrap">
        <h2 id="compare-heading">A better way.</h2>
        <p className="question">The last room just sold. How do booking sites find out?</p>
        <div className="switch" role="group" aria-label="Compare availability updates">
          <button aria-pressed={!connected} onClick={() => setConnected(false)}>Before</button>
          <button aria-pressed={connected} onClick={() => setConnected(true)}>With Smart Order</button>
        </div>
        <Flow connected={connected} />
        <div aria-live="polite" className="comparison-copy">
          <div key={String(connected)} className="fade">
            <h3>{connected ? 'One booking. Every connected site.' : 'One booking. Three separate edits.'}</h3>
            <p className="body-copy">{connected
              ? 'Smart Order’s Channel Manager syncs availability across connected booking sites in real time.'
              : 'The front desk opens each booking site and marks the room as sold out, one site at a time.'}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
