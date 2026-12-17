import { useId, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { Icon } from './Icons'
import type { TaskVisual } from './world/taskFocus'
import './task.css'

const pages = ['Front Desk', 'Room Management', 'Distribution', 'Hotel Operations']
const arrivals = [
  { name: 'Leo Park', room: 15 },
  { name: 'Mia Chen', room: 12 },
]
const reports = [
  { day: 'Yesterday', query: 'How full was the hotel yesterday?', rooms: 12 },
  { day: 'Two days ago', query: 'How full was the hotel two days ago?', rooms: 9 },
]
const sites = ['Booking.com', 'Agoda', 'Expedia']
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Result({ rooms }: { rooms: number }) {
  const percent = useRef<HTMLSpanElement>(null)
  const target = Math.round(rooms / 15 * 100)
  useLayoutEffect(() => {
    if (reduced) return
    const tween = gsap.fromTo(percent.current, { textContent: 0 }, {
      textContent: target, snap: { textContent: 1 }, duration: .86, ease: 'power1.inOut',
    })
    return () => { tween.kill() }
  }, [target])
  return <><span ref={percent}>{target}</span>% occupancy</>
}

type TaskProps = {
  index: number
  done: boolean
  onClose: () => void
  onComplete: () => void
  play: (cue: 'tap' | 'complete') => void
  present: (visual: TaskVisual) => void
}

export function Task({ index, done, onClose, onComplete, present, play }: TaskProps) {
  const [finished, setFinished] = useState(done)
  const [room, setRoom] = useState(done ? 12 : 0)
  const [synced, setSynced] = useState(done)
  const [day, setDay] = useState(0)
  const page = useRef<HTMLElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const id = useId()
  const report = reports[day]

  useLayoutEffect(() => {
    const previous = document.activeElement
    page.current?.focus({ preventScroll: true })
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])

  useLayoutEffect(() => {
    const anchor = frame.current!
    const container = page.current!
    const refresh = () => present({
      index, frame: anchor, room, finished, synced, occupied: finished ? report.rooms : 0,
    })
    refresh()
    const observer = new ResizeObserver(refresh)
    observer.observe(anchor)
    observer.observe(container)
    container.addEventListener('scroll', refresh)
    return () => {
      observer.disconnect()
      container.removeEventListener('scroll', refresh)
    }
  }, [present, index, room, finished, synced, report])

  function complete() {
    play(finished ? 'tap' : 'complete')
    setFinished(true)
    if (!done && !finished) onComplete()
  }

  function replay() {
    play('tap')
    setRoom(0)
    setSynced(false)
    setFinished(false)
    page.current?.focus({ preventScroll: true })
  }

  const heading = [
    finished ? 'Checked in.' : 'Guest check-in',
    'Room 14',
    'A better way to work.',
    finished ? <Result rooms={report.rooms} /> : 'AI Desktop',
  ][index]
  const description = [
    finished ? 'Mia Chen’s stay now appears in the Smart Order calendar.' :
      'Mia Chen has arrived. Select her key to check her room status.',
    finished ? 'The front desk can now see that room 14 is ready.' :
      'Housekeeping is done. Update the Smart Order calendar.',
    synced ? 'Channel Manager syncs availability across all three connected sites.' :
      'The last room just sold. Each booking site still needs a manual update.',
    finished ? report.rooms + ' of 15 rooms were occupied. AI Desktop retrieved the selected report.' :
      'Ask AI Desktop to look up a past occupancy report.',
  ][index]
  const showAction = index !== 2 || finished

  return (
    <section className="task-focus" ref={page} aria-labelledby={id} tabIndex={-1} data-task={index}>
      <button type="button" className="task-close" onClick={onClose} aria-label="Close task">
        <Icon name="close" size={21} />
      </button>
      <div className="task-layout">
        <div className="task-intro">
          <div className="task-category">{pages[index]}</div>
          <h2 id={id} key={String(finished && index !== 2)}>{heading}</h2>
          <p key={description} className="task-description" aria-live="polite">{description}</p>
        </div>

        <div className="task-figure">
          <div ref={frame} className="task-stage">
            {index === 0 && !finished && <div className="key-choices" role="group" aria-label="Today’s arrivals">
              {arrivals.map(booking => (
                <button key={booking.room} type="button" aria-pressed={booking.room === room}
                  aria-label={booking.name + ', room ' + booking.room} onClick={() => { play('tap'); setRoom(booking.room) }}>
                  <span>{booking.name}</span>
                </button>
              ))}
            </div>}
            {index === 2 && <div className="channel-labels">
              {sites.map(site => <div key={site}><strong>{site}</strong>
                <span className={synced ? 'ready' : ''} key={String(synced)}>
                  {synced ? <><Icon name="check" size={16} /> Sold out</> : '1 available'}
                </span>
              </div>)}
            </div>}
          </div>
        </div>

        <div className="task-interaction">
          {index === 0 && (
            <div className="room-feedback" role="status">
              {room > 0 && <span key={room} className={room === 12 ? 'ready' : 'attention'}>
                {finished ? 'Room 12 · In house' : room === 12 ? 'Room 12 · Clean and ready' : 'Room 15 belongs to Leo Park. Try again.'}
              </span>}
            </div>
          )}
          {index === 1 && <div className="room-feedback" role="status">
            <span key={String(finished)} className={finished ? 'ready' : 'attention'}>
              {finished ? 'Clean' : 'Dirty'} in calendar
            </span>
          </div>}
          {index === 2 && <div className="task-options" role="group" aria-label="Compare sold-out updates">
            <button type="button" aria-pressed={!synced} onClick={() => { play('tap'); setSynced(false) }}>Before Smart Order</button>
            <button type="button" aria-pressed={synced} onClick={() => { setSynced(true); complete() }}>With Smart Order</button>
          </div>}
          {index === 3 && <>
            <div className="task-options" role="group" aria-label="Report date">
              {reports.map(({ day: date }, i) => <button key={date} type="button" aria-pressed={day === i}
                onClick={() => { play('tap'); if (day !== i) { setDay(i); setFinished(false) } }}>{date}</button>)}
            </div>
            <div className="report-question" key={day} role="status">
              {finished ? 'NORTH · Simulated report' : <q>{report.query}</q>}
            </div>
          </>}
          <div className="task-actions">
            {showAction && (finished ? <>
              <button type="button" className="task-primary" onClick={onClose}>Continue <Icon name="next" /></button>
              <button type="button" className="task-replay" onClick={replay}>Replay</button>
            </> : (
              <button type="button" className="task-primary" disabled={index === 0 && room !== 12} onClick={complete}>
                {index === 0 ? 'Check in guest' : index === 1 ? 'Mark room 14 clean' : 'Ask AI Desktop'}
                <Icon name={index === 1 ? 'check' : 'next'} size={20} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
