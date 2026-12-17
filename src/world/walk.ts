import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createHost } from './host'
import { lodge, solids, stations } from './lodge'
import { createTaskFocus, type TaskVisual } from './taskFocus'

const {min,max,abs,sin,cos,hypot,atan2,PI} = Math
const clamp=T.MathUtils.clamp
const damp=T.MathUtils.damp
type Pair=[number,number]
export type Tour = {
  enter():void
  walkTo(index:number):void
  pause(value:boolean,task:number):void
  present(visual: TaskVisual):void
  joystick(x:number,z:number):void
  stop():void
}
type Events = {
  near:(i:number)=>void
  task:(i:number)=>void
  ready:()=>void
  arrived:()=>void
  walking:(i:number)=>void
  footfall:(carpet:boolean)=>void
}

function free(x:number,z:number,r=.31,y=0) {
  return abs(x)<10.45-r && z> -5.93+r && z<9.98-r &&
    !solids.some(([cx,cz,w,d,h])=>h>y&&abs(x-cx)<w+r&&abs(z-cz)<d+r)
}
function clear(a:Pair,b:Pair) {
  const steps=Math.ceil(hypot(a[0]-b[0],a[1]-b[1])*12)
  for(let i=1;i<=steps;i++){
    if(!free(a[0]+(b[0]-a[0])*i/steps,a[1]+(b[1]-a[1])*i/steps))return false
  }
  return true
}
// Route clicks through the same walkable space and openings as keyboard input.
function path(start:Pair, goal:Pair):Pair[] {
  if(clear(start,goal))return [goal]
  const frontier=[start], parent=[-1], visited=new Set<number>()
  for(let i=0;i<frontier.length;i++){
    const point=frontier[i]
    if(hypot(point[0]-goal[0],point[1]-goal[1])<.52 && clear(point,goal)){
      const route=[goal]
      for(let j=i;j>=0;j=parent[j])route.unshift(frontier[j])
      const result:Pair[]=[]
      for(let from=0;from<route.length-1;){
        let to=route.length-1
        while(to>from+1&&!clear(route[from],route[to]))to--
        result.push(route[to]);from=to
      }
      return result
    }
    for(const [dx,dz] of [[.3,0],[-.3,0],[0,.3],[0,-.3]]){
      const x=point[0]+dx,z=point[1]+dz,key=Math.round(x*10)*1000+Math.round(z*10)
      if(!visited.has(key)&&free(x,z)){
        visited.add(key);frontier.push([x,z]);parent.push(i)
      }
    }
  }
  return []
}

export function startTour(canvas:HTMLCanvasElement,markers:HTMLElement[],events:Events):Tour {
  const render = new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  render.setClearColor(0x112344)
  render.toneMapping=T.ACESFilmicToneMapping
  render.toneMappingExposure=1.14
  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(58,1,.055,65)
  scene.fog=new T.FogExp2(0x412134,.028)
  const gen=new T.PMREMGenerator(render)
  const studio=new RoomEnvironment()
  const env=gen.fromScene(studio,.04)
  scene.environment=env.texture
  scene.environmentIntensity=.24
  gen.dispose()
  studio.dispose()
  const {doors,hearth}=lodge(scene)
  const host=createHost()
  scene.add(host.group)
  const pos=host.group.position
  pos.set(0,0,8.36)
  host.group.rotation.y=PI
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const focus = createTaskFocus(env.texture, reduced)
  const focusOrigin = new T.Vector3()
  const keys=new Set<string>()
  const point=new T.Vector3()
  const clock=new T.Clock()
  let active=false,paused=false,task=-1,stopped=false,entering=false,transition=0
  let seconds=0,distance=0,pace=0,near=-1,route:Pair[]=[],destination=-1
  let yaw=0,pitch=.213,face=PI,camYaw=0,camPitch=.213,detail=0
  let stickX=0,stickZ=0,drag=-1,lastX=0,lastY=0,frame=0,w=0,h=0,pixel=1
  let frames=0,frameTime=0,entryGrace=0
  let lastContact=0

  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    pixel=min(window.devicePixelRatio,1.65,Math.sqrt(1900000/(w*h)))
    render.setPixelRatio(pixel);render.setSize(w,h,false)
    cam.aspect=w/h
    cam.fov=cam.aspect<.88?68:cam.aspect>2?54:58
    cam.updateProjectionMatrix()
    focus.resize()
  }
  resize()
  function release(){keys.clear(); stickX=stickZ=0;drag=-1}
  function cancelWalk(){
    if(destination!==-1)events.walking(-1)
    destination=-1;route=[]
  }
  function down(e:KeyboardEvent) {
    if(!active||paused||entering||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='KeyE'&&!e.repeat&&near!==-1){cancelWalk();events.task(near);return}
    if(['KeyA','KeyD','KeyS','KeyW','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
      e.preventDefault();cancelWalk();keys.add(e.code)
    }
  }
  const up=(e:KeyboardEvent)=>keys.delete(e.code)
  function dragStart(e:PointerEvent){
    if(!active||paused||entering||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag=e.pointerId;lastX=e.clientX;lastY=e.clientY
  }
  function look(e:PointerEvent){
    if(e.pointerId!==drag||paused)return
    yaw-=(e.clientX-lastX)*min(.008,5.6/w)
    pitch=clamp(pitch+(e.clientY-lastY)*.005,-.12,.77)
    lastX=e.clientX;lastY=e.clientY
  }
  function dragEnd(e:PointerEvent){if(e.pointerId===drag)drag=-1}
  const abort=new AbortController()
  const opts={signal:abort.signal}
  window.addEventListener('resize',resize,opts)
  window.addEventListener('keydown',down,opts)
  window.addEventListener('keyup',up,opts)
  window.addEventListener('blur',release,opts)
  canvas.addEventListener('pointerdown',dragStart,opts)
  canvas.addEventListener('pointermove',look,opts)
  canvas.addEventListener('lostpointercapture',dragEnd,opts)
  function walk(dt:number) {
    const key=(a:string,b:string)=>+(keys.has(a)||keys.has(b))
    const lr=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+stickX
    const fb=key('KeyS','ArrowDown')-key('KeyW','ArrowUp')+stickZ
    const amount=max(1,hypot(lr,fb))
    let dx=(lr*cos(yaw)+fb*sin(yaw))*dt*3.55/amount
    let dz=(fb*cos(yaw)-lr*sin(yaw))*dt*3.55/amount
    if(route.length){
      const [x,z]=route[0], d=hypot(x-pos.x,z-pos.z)
      const step=min(1,dt*4.3/max(d,.001))
      dx=(x-pos.x)*step;dz=(z-pos.z)*step
      if(d<.045)route.shift()
    }
    if(!free(pos.x+dx,pos.z))dx=0
    if(!free(pos.x,pos.z+dz))dz=0
    pos.x+=dx;pos.z+=dz
    const speed=hypot(dx,dz)
    if(speed>.0001){face=atan2(dx,dz);distance+=speed}
    pace=damp(pace,min(1,speed/max(.001,dt*2.8)),15,dt)
    let closest=-1,best=2.95
    stations.forEach(({x,z,stand},i)=>{
      const d=hypot(pos.x-x,pos.z-z)
      if(d<best&&hypot(pos.x-stand[0],pos.z-stand[1])<3.15){
        best=d;closest=i
      }
    })
    if(closest!==near){near=closest;events.near(near)}
    if(destination!==-1&&!route.length){
      const target=destination
      cancelWalk()
      if(closest===target)events.task(target)
    }
  }
  const angle=(a:number,b:number)=>atan2(sin(a-b),cos(a-b))
  function camera(dt:number){
    detail=damp(detail,task>=0?1:0,6.8,dt)
    let heading=yaw
    if(task>=0)heading=task===3?-.64:.09
    camYaw+=angle(heading,camYaw)*(1-Math.exp(-15*dt))
    camPitch=damp(camPitch,task>=0?.14:pitch,12,dt)
    const radius=(cam.aspect<.92?4.25:3.85)-detail*1.88
    const height=1.39+.05*detail
    let r=radius
    const sx=sin(camYaw)*cos(camPitch),sz=cos(camYaw)*cos(camPitch)
    if(!entering){
      for(let l=.12;l<radius;l+=.085){
        if(!free(pos.x+sx*l,pos.z+sz*l,.15,height+sin(camPitch)*l-.27)){r=l;break}
      }
    }
    const eye=entering?15.85-(15.85-pos.z-radius*sz)*transition:pos.z+r*sz
    cam.position.set(pos.x+r*sx,entering?2.35-transition*.14:height+sin(camPitch)*r,eye)
    cam.lookAt(pos.x,height+(entering?1.31*(1-transition):0),pos.z)
    const stacked=w<=760&&h>=w||w/h<=.75
    if(detail>.001&&!stacked)cam.setViewOffset(w,h,Math.min(w*.237,242)*detail,0,w,h)
    else if(detail>.001)cam.setViewOffset(w,h,0,Math.min(h*.315,275)*detail,w,h)
    else if(cam.view?.enabled)cam.clearViewOffset()
    host.group.visible=r>.82
    cam.updateMatrixWorld()
    markers.forEach((marker,i)=>{
      const {x,y,z}=stations[i]
      point.set(x,y,z).project(cam)
      const visible=point.z<1&&point.z>-1&&abs(point.x)<.99&&point.y<.89&&point.y>-.79&&!entering&&task<0
      marker.style.visibility=visible?'visible':'hidden'
      if(visible){
        const px=clamp((1+point.x)*w*.5,75,w-75)
        const py=(1-point.y)*h*.5
        marker.style.transform='translate3d('+px.toFixed(1)+'px,'+py.toFixed(1)+'px,0) translate(-50%,-100%)'
      }
    })
  }
  function loop() {
    if(stopped||!active)return
    frame=requestAnimationFrame(loop)
    const raw=clock.getDelta(),dt=min(.055,raw)
    seconds+=dt
    if(entering){
      entryGrace+=dt
      const t=min(1,entryGrace/(reduced?.1:1.8))
      transition=t*t*(3-2*t)
      const opening=clamp((t-.12)*2.65,0,1)-clamp((t-.84)*6.25,0,1)
      doors.forEach((door,i)=>door.position.x=(i?1:-1)*(1.05+opening*1.92))
      const nz=8.36-transition*2.9
      distance+=abs(pos.z-nz);pos.z=nz
      pace=sin(PI*t)
      if(t===1){entering=false;events.arrived()}
    }else if(!paused)walk(dt)
    else pace=damp(pace,0,18,dt)
    const body=task>=0?camYaw+.29:face
    host.group.rotation.y+=angle(body,host.group.rotation.y)*(1-Math.exp(-12*dt))
    const contact=host.update(seconds,distance,pace)
    if(contact!==lastContact){
      lastContact=contact
      if(!paused && pace>.08){
        const carpet=abs(pos.x)<2.075 && abs(pos.z-3.75)<6.45 ||
          abs(pos.x+7.45)<2.72 && abs(pos.z-3.42)<2.22 ||
          abs(abs(pos.x)-7.45)<2.52 && abs(pos.z+4)<1.89
        events.footfall(carpet)
      }
    }
    hearth.intensity=8+Math.sin(seconds*4)*.52+sin(seconds*13)*.26
    camera(dt)
    if (!focus.advance(task >= 0, dt)) render.render(scene,cam)
    if (task >= 0) {
      const station = stations[task]
      focusOrigin.set(station.x, station.y - .65, station.z).project(cam)
    }
    focus.render(render, w, h, dt, focusOrigin)
    if(raw<.25){
      frameTime+=raw;frames++
      if(frames>=52){
        if(frameTime/frames>.038&&pixel>.73){
          pixel=max(.72,pixel*.82);render.setPixelRatio(pixel)
        }
        frames=0;frameTime=0
      }
    }
  }
  cam.position.set(0,2.35,15.85)
  cam.lookAt(0,2.7,pos.z)
  render.render(scene,cam)
  events.ready()
  return {
    present: focus.present,
    enter(){if(active)return;active=true;entering=true;clock.start();loop()},
    walkTo(index){
      if(paused||entering||!active)return
      release()
      if(near===index){cancelWalk();events.task(index);return}
      route=path([pos.x,pos.z],stations[index].stand as Pair)
      if(!route.length)return
      destination=index;events.walking(index)
      pitch=.25;yaw=index===3?-.64:0
    },
    pause(value,index){paused=value;task=index;release();if(value)cancelWalk()},
    joystick(x,z){stickX=x;stickZ=z;if(hypot(x,z)>.1)cancelWalk()},
    stop(){
      stopped=true;cancelAnimationFrame(frame);abort.abort()
      scene.traverse(o=>{
        if(o instanceof T.Mesh||o instanceof T.Sprite){
          o.geometry.dispose()
          const list=Array.isArray(o.material)?o.material:[o.material]
          list.forEach(m=>{m.map?.dispose();m.dispose()})
        }
      })
      focus.dispose()
      env.dispose();render.dispose()
    }
  }
}
