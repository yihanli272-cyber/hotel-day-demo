import { useState, type PointerEvent } from 'react'
import { scenes } from './story'
import { Icon } from './Icons'

const photos = {
  hotel: 'The hotel overlooking a mountain lake at daybreak',
  night: 'The softly lit hotel reflected in the pool at night',
  lobby: 'Sunlight crossing the hotel reception desk',
  suite: 'A freshly made bed in a suite overlooking the lake',
  terrace: 'The quiet hotel terrace overlooking the lake at sunset',
}

const clock = (minutes: number) => [Math.floor(minutes / 60), minutes % 60]
  .map(n => String(n).padStart(2, '0')).join(':')

export function HotelDay() {
  const [minutes, setMinutes] = useState(8 * 60)
  const hour = Math.floor(minutes / 60) % 24
  const scene = scenes.filter(item => item.start <= hour).at(-1)!
  const light = hour < 6 || hour >= 21 ? 'moon' : hour < 8 || hour >= 18 ? 'twilight' : 'sun'

  // Track short touch drags that fall inside the native slider's thumb.
  function scrub(event: PointerEvent<HTMLInputElement>) {
    if (event.pointerType !== 'touch') return
    const input = event.currentTarget
    if (event.type === 'pointerdown') input.setPointerCapture(event.pointerId)
    if (!input.hasPointerCapture(event.pointerId)) return
    const track = input.parentElement!.getBoundingClientRect()
    const fraction = Math.max(0, Math.min(1, (event.clientX - track.left) / track.width))
    setMinutes(Math.round(fraction * 96) * 15)
  }

  return (
    <section id="day" className="chapter day" aria-labelledby="day-heading">
      <div className="wrap">
        <div className="chapter-heading">
          <h2 id="day-heading">The hotel day.</h2>
          <p id="day-hint">Drag the timeline to follow one room through the day.</p>
        </div>
        <div className="moment">
          <div className="scenes">
            {Object.entries(photos).map(([name, alt]) => (
              <img key={name} src={'/' + name + '.webp'} alt={alt} loading="lazy"
                aria-hidden={name !== scene.image} className={name === scene.image ? 'visible' : ''} />
            ))}
          </div>
          <div className="moment-description">
            <div className="time"><Icon name={light} size={30} />{clock(minutes)}</div>
            <div key={scene.start} className="fade" aria-live="polite">
              <h3>{scene.title}</h3>
              <p className="body-copy">{scene.text}</p>
            </div>
          </div>
        </div>
        <div className="timeline">
          <div className="ruler" aria-hidden="true">
            {Array.from({length: 97}, (_, index) => (
              <i key={index} className={index * 15 <= minutes ? 'past' : ''} />
            ))}
          </div>
          <input type="range" aria-label="Hotel time" aria-describedby="day-hint"
            min="0" max="1440" step="15" value={minutes}
            aria-valuetext={clock(minutes) + ' — ' + scene.title}
            onPointerDown={scrub} onPointerMove={scrub}
            onChange={event => setMinutes(event.currentTarget.valueAsNumber)} />
          <div className="hours">
            {[0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => (
              <button key={h} onClick={() => setMinutes(h * 60)}>{clock(h * 60)}</button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
