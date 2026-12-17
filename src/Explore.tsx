import { useState } from 'react'
import { spaces } from './story'
import { Icon } from './Icons'

export function Explore() {
  const [active, setActive] = useState(0)

  function showSpace(index: number) {
    setActive(index)
    requestAnimationFrame(() => {
      document.getElementById('space-' + index)?.parentElement?.scrollIntoView({block: 'nearest'})
    })
  }

  return (
    <section id="explore" className="chapter explore" aria-labelledby="explore-heading">
      <div className="wrap">
        <div className="chapter-heading">
          <h2 id="explore-heading">Explore the hotel.</h2>
          <p>Select a hotspot to see how Smart Order helps.</p>
        </div>
        <div className="architecture">
          <div className="model">
            <img src="/cutaway.webp" alt="Cutaway view of the front desk, offices and suites on three floors" loading="lazy" />
            {spaces.map(({x, y, name}, i) => (
              <button className="spot" key={name} style={{left: x + '%', top: y + '%'}}
                aria-label={name} aria-pressed={i === active} aria-controls="departments"
                onClick={() => showSpace(i)}>
                <span>{i === active ? <i /> : <Icon name="plus" />}</span>
              </button>
            ))}
          </div>
          <div className="departments" id="departments" aria-live="polite">
            {spaces.map(({name, scenario, capability}, i) => (
              <div className="department" key={name}>
                <h3>
                  <button aria-expanded={i === active} aria-controls={'space-' + i}
                    aria-disabled={i === active} onClick={() => showSpace(i)}>
                    {name}<Icon name="chevron" />
                  </button>
                </h3>
                <div className="department-copy" id={'space-' + i} hidden={i !== active}>
                  <p className="scenario">{scenario}</p>
                  <p className="body-copy">{capability}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
