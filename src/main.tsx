import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { gsap } from 'gsap'
import { Icon } from './Icons'
import { Task } from './Task'
import { createHotelAudio, type Cue } from './sound'
import type { Tour } from './world/walk'
import './walk.css'

const names = ['Front Desk','Room Management','Distribution','Hotel Operations']
const icons = ['bell','bed','globe','reports'] as const
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Snow() {
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const canvas=ref.current!
    const ctx=canvas.getContext('2d')!
    let frame=0,previous=performance.now()
    const flakes=Array.from({length:210},()=>({
      x:Math.random(),y:Math.random(),depth:Math.random()**3,s:Math.random()*6.28,
    }))
    function draw(now:number){
      const w=canvas.clientWidth,h=canvas.clientHeight
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      const dt=Math.min(.05,(now-previous)/1000);previous=now
      ctx.clearRect(0,0,w,h)
      ctx.fillStyle='#fff7eb'
      for(const flake of flakes){
        const {depth,s}=flake
        flake.y+=dt*(.019+depth*.081)
        flake.x-=dt*(.009+depth*.021)
        if(flake.y>1.01)flake.y=-.01
        if(flake.x<-.01)flake.x=1.01
        const x=flake.x*w+Math.cos(s+now*.0005)*depth*23
        ctx.globalAlpha=.42-depth*.23+.15*Math.sin(now*.001+s)
        ctx.beginPath()
        ctx.arc(x,flake.y*h,.68+depth*2,0,2*Math.PI);ctx.fill()
      }
      if(!reduced)frame=requestAnimationFrame(draw)
    }
    draw(previous)
    return ()=>cancelAnimationFrame(frame)
  },[])
  return <canvas className="snow" ref={ref} aria-hidden />
}

function CompassStar() {
  return <svg className="north-star" width="44" height="44" viewBox="0 0 40 40" aria-hidden="true">
    <path fill="currentColor" d="M20 0 23 14 32 8 26 17 40 20 26 23 32 32 23 26 20 40 17 26 8 32 14 23 0 20 14 17 8 8 17 14Z" />
    <path fill="#fff6d9" d="M20 0v20l-3-6zM40 20H20l6-3zM20 40V20l3 6zM0 20h20l-6 3z"/>
  </svg>
}

function Hints(){
  return <div className="hints">
    <span><b>{['W','A','S','D'].map(l=><kbd key={l}>{l}</kbd>)}</b> Move</span>
    <i /><span><Icon name="mouse" size={23}/> Drag to look</span>
    <i /><span><kbd>E</kbd> Interact</span>
  </div>
}

function Joystick({input}:{input:(x:number,z:number)=>void}) {
  function drag(e:PointerEvent<HTMLDivElement>){
    const base=e.currentTarget
    if(e.type==='pointerdown')base.setPointerCapture(e.pointerId)
    if(!base.hasPointerCapture(e.pointerId))return
    const b=base.getBoundingClientRect()
    const x=e.clientX-b.left-b.width/2, z=e.clientY-b.top-b.height/2
    const k=Math.max(32,Math.hypot(x,z))
    base.style.setProperty('--stick', 'translate('+x/k*32+'px,'+z/k*32+'px)')
    input(x/k,z/k)
  }
  return <div className="joystick" aria-label="Movement joystick" onPointerDown={drag} onPointerMove={drag}
    onLostPointerCapture={e=>{e.currentTarget.style.removeProperty('--stick');input(0,0)}}><span /></div>
}

function App() {
  const surface=useRef<HTMLCanvasElement>(null)
  const markers=useRef<HTMLDivElement>(null)
  const world=useRef<Tour|null>(null)
  const audio=useRef<ReturnType<typeof createHotelAudio>|null>(null)
  const [soundOn,setSoundOn]=useState(false)
  const [phase,setPhase]=useState<'outside'|'entering'|'inside'>('outside')
  const [ready,setReady]=useState(false)
  const [pending,setPending]=useState(false)
  const [failed,setFailed]=useState(false)
  const [active,setActive]=useState(-1)
  const [near,setNear]=useState(-1)
  const [walking,setWalking]=useState(-1)
  const [guide,setGuide]=useState(false)
  const [full,setFull]=useState(false)
  const [done,setDone]=useState<number[]>([])
  const [celebrate,setCelebrate]=useState(false)
  const celebrated=useRef(false)
  const inside=phase==='inside'
  const playing=inside&&!guide&&active<0&&!celebrate
  const play=(name:Cue)=>audio.current?.play(name)
  function toggleSound(){
    const failed=()=>{
      audio.current?.dispose()
      audio.current=null
      setSoundOn(false)
    }
    try {
      audio.current??=createHotelAudio(failed)
      setSoundOn(audio.current.toggle())
    } catch { failed() }
  }
  const showTask=(n:number)=>{play('focus');setActive(n);setGuide(false)}
  const leaveTask=()=>{play('back');setActive(-1)}
  const toggleGuide=()=>{play('tap');setGuide(!guide)}
  useEffect(()=>{
    let mounted=true
    import('./world/walk').then(({startTour})=>{
      if(!mounted)return
      world.current=startTour(surface.current!,Array.from(markers.current!.children) as HTMLElement[],{
        task:showTask,near:i=>{setNear(i);if(i>=0)play('near')},
        footfall:carpet=>play(carpet?'carpet':'wood'),
        ready:()=>setReady(true),arrived:()=>setPhase('inside'),walking:setWalking,
      })
    }).catch(error=>{console.error(error);if(mounted)setFailed(true)})
    function changed(){setFull(!!document.fullscreenElement)}
    document.addEventListener('fullscreenchange',changed)
    return ()=>{mounted=false;world.current?.stop();audio.current?.dispose();document.removeEventListener('fullscreenchange',changed)}
  },[])
  useEffect(()=>{
    if(!pending||!ready)return
    play('enter')
    setPhase('entering')
    const t=gsap.timeline({onComplete:()=>world.current?.enter()})
    t.to('.arrival-copy,.arrival .hints,.touch-copy',{opacity:0,y:-14,duration:reduced?0:.3})
      .to('.exterior',{opacity:0,duration:reduced?0:.68,ease:'power2.in'},0)
    return ()=>{t.kill()}
  },[pending,ready])
  useLayoutEffect(()=>{world.current?.pause(guide||active!==-1||celebrate,active)},[guide,active,celebrate])
  useEffect(()=>{
    function exit(e:KeyboardEvent) {
      if(e.key!=='Escape')return
      if(active!==-1)leaveTask()
      else if(celebrate)setCelebrate(false)
      else setGuide(false)
    }
    window.addEventListener('keydown',exit)
    return ()=>window.removeEventListener('keydown',exit)
  },[active,celebrate])
  function go(i:number){
    if(i!==near)play('tap')
    setGuide(false)
    world.current?.pause(false,-1)
    world.current?.walkTo(i)
  }
  const finished=done.length===4
  const outside=phase==='outside'
  const overlay=active>=0||guide||celebrate
  const soundButton=(
    <button type="button" className="sound-toggle" aria-pressed={soundOn}
      aria-label="Sound" title={soundOn?'Mute sound':'Turn on sound'} onClick={toggleSound}>
      <Icon name={soundOn?'sound':'silent'} size={19}/>
      {outside&&!overlay&&<span>Sound {soundOn?'on':'off'}</span>}
    </button>
  )
  return (
    <main className={'walk '+phase+(active>=0?' focusing':'')}>
      <canvas className="world" ref={surface} aria-label="North Hotel, walkable 3D lobby" />
      <div className="cinema" />
      {!inside&&<div className="arrival">
        <div className="exterior">
          <picture>
            <source media="(aspect-ratio < 10/9)" srcSet="/north-mobile.webp" />
            <img src="/north.webp" alt="Two travelers on a snowy path leading to the glowing entrance of the North Hotel." fetchPriority="high"/>
          </picture>
          <Snow />
        </div>
        <div className="arrival-copy">
          <div className="crest"><CompassStar /></div>
          <h1>A Hotel Day,<br/><em>Reimagined</em></h1>
          <p>Bring hospitality back to people.</p>
          {failed ? <p role="alert">Enable hardware acceleration in your browser and reload to explore in 3D.</p> :
           <button className="enter" disabled={pending} onClick={()=>setPending(true)}>
             {pending&&!ready?'Preparing the lobby…':'Enter the hotel'}<Icon name="next" size={22}/>
           </button>}
        </div>
        <Hints />
        <p className="touch-copy">Use the joystick to move · Swipe to look</p>
      </div>}
      <div className="top">
        <img className="brand-logo" src="/smart-order.svg" alt="Smart Order" />
        {inside&&<button className="progress" disabled={active!==-1||celebrate} aria-expanded={guide} onClick={toggleGuide}>
          <div><b>Hotel exploration</b><span>{done.length} / 4 tasks completed</span></div>
          <div className="bars">{names.map((name,i)=><i title={name} className={done.includes(i)?'complete':''} key={name}/>)}</div>
        </button>}
        {active===-1&&!celebrate&&phase!=='entering'&&<div className="tools">
          {!overlay&&soundButton}
          <button className="guide-btn" aria-label={inside?'Hotel guide':'How to play'} onClick={toggleGuide} aria-expanded={guide}>
            <Icon name={inside?'compass':'info'} size={19}/><span>{inside?'Hotel guide':'How to play'}</span>
          </button>
          {document.fullscreenEnabled&&<button className="full" aria-label={full?'Exit fullscreen':'Fullscreen'} onClick={()=>{
            play('tap')
            if(full)void document.exitFullscreen()
            else void document.documentElement.requestFullscreen().catch(()=>{})
          }}><Icon name={full?'shrink':'full'} size={19}/></button>}
        </div>}
      </div>
      {(active>=0||phase==='entering')&&soundButton}
      <div className="markers" ref={markers} hidden={!playing}>
        {names.map((name,index)=><button key={name} aria-label={name}
          className={'marker '+(done.includes(index)?'solved ':'')+(near===index?'close ':'')+(walking===index?'walking':'')}
          onClick={()=>go(index)}>
          <span><Icon name={done.includes(index)?'check':icons[index]} size={21}/></span>
          <b>{name}</b>
        </button>)}
      </div>
      {playing&&<>
        <Hints />
        <Joystick input={(x,z)=>world.current?.joystick(x,z)}/>
        {walking!==-1?<div className="prompt going">Walking to {names[walking]}…</div>:near!==-1?
          <button className="prompt" onClick={()=>go(near)}>
            <small>{names[near]}</small>
            <span className="press">Press <kbd>E</kbd> to explore</span>
            <span className="tap">Tap to explore</span>
          </button>:<div className="touch-instruction">Swipe to look · Tap a marker to walk</div>}
      </>}
      {guide&&<div className="scrim" onClick={()=>setGuide(false)}>
        <section className="guide" onClick={e=>e.stopPropagation()} aria-label="Guide">
          {soundButton}
          <button className="dismiss" aria-label="Close guide" onClick={toggleGuide}><Icon name="close"/></button>
          <CompassStar/>
          <h2>{inside?'Hotel guide':'How to play'}</h2>
          <p>{outside?'Step into the role of the hotel manager. Explore four workstations in the lodge to complete your shift.':'Choose a workstation to walk there.'}</p>
          {inside&&<div className="directory">{names.map((name,i)=><button key={name} onClick={()=>go(i)}>
            <Icon name={icons[i]}/>{name}<Icon name={done.includes(i)?'check':'next'}/></button>)}</div>}
          <p className="guide-text">Move with WASD, arrow keys or the joystick. Drag to look around. Press E nearby or select a marker to walk over and explore.</p>
          <small>Independent concept for Smart Order</small>
        </section>
      </div>}
      {active!==-1&&world.current&&
        <Task key={active} index={active} done={done.includes(active)} present={world.current.present} play={play}
          onComplete={()=>setDone(d=>d.includes(active)?d:[...d,active])}
          onClose={()=>{leaveTask();if(finished&&!celebrated.current){celebrated.current=true;setCelebrate(true)}}} />
      }
      {celebrate&&<div className="scrim">
        <section className="guide finale">
          {soundButton}
          <CompassStar />
          <small>4 / 4 tasks completed</small>
          <h2>Bring hospitality<br/>back to people.</h2>
          <p>From the first check-in to the final report, Smart Order connects the work behind each stay.</p>
          <a className="enter" href="https://www.smartorder.ai/request-a-demo/" target="_blank" rel="noopener noreferrer">Book a demo <Icon name="external"/></a>
          <button className="resume" onClick={()=>{play('tap');setCelebrate(false)}}>Keep exploring</button>
        </section>
      </div>}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
