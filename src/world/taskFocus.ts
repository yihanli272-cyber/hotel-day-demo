import * as T from 'three'
import { createKeys } from './taskKeys'
import { createSuite } from './taskSuite'
import { createChannels } from './taskChannels'
import { createReport } from './taskReport'

export type TaskVisual = {
  index: number
  frame: HTMLElement
  room: number
  finished: boolean
  synced: boolean
  occupied: number
}

function nightSky() {
  const sky = new T.Scene()
  const uniforms = {
    time: { value: 0 }, fade: { value: 0 }, aspect: { value: 1 },
    center: { value: new T.Vector2() }, violet: { value: 0 },
  }
  const ink = new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }
    `,
    fragmentShader: `
      varying vec2 coord;
      uniform float time, fade, aspect, violet;
      uniform vec2 center;
      float seed(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float stars(vec2 p,float grid,float phase){
        vec2 cell = p*grid;
        vec2 id = floor(cell);
        float rand=seed(id+phase);
        vec2 delta=fract(cell)-vec2(.16+rand*.68,.14+seed(id.yx+8.)*.72);
        float size=(.009+.02*rand)*grid/20.;
        float d=dot(delta,delta)/(size*size);
        return smoothstep(.67,1.,rand)*(.62+.26*sin(time*1.2+rand*179.))
                    *(.78*exp(-d)+.09*exp(-d*.045));
      }
      float strands(float d,float spread,float freq){
        float width=max(.0004,fwidth(d));
        float band=abs(d)*freq;
        float line=abs(fract(band+.5)-.5);
        float thread=1.-smoothstep(.0,max(.07,width*freq),line);
        float edge=1.-smoothstep(spread*.36,spread,abs(d));
        return edge*(thread*.72+.068);
      }
      void main(){
        vec2 uv=coord;
        vec2 size=vec2(aspect,1.);
        vec2 local=(uv-center)*size;
        float glow=exp(-2.45*dot(local,local));
        float horizon=exp(-14.*pow(abs(uv.y-.31+.05*uv.x),2.));
        vec3 top=vec3(.008,.025,.111);
        vec3 middle=mix(vec3(.015,.194,.48),vec3(.068,.116,.396),violet);
        vec3 c=mix(top,middle,1.-smoothstep(.30,.99,uv.y));
        c+=mix(vec3(.015,.205,.35),vec3(.293,.271,.495),violet)*horizon*(.3+.6*glow);
        c*=.4+.60*smoothstep(-.07,.36,uv.y);
        c.b+=violet*.25*(1.-smoothstep(.0,.27,uv.y));
        c+=vec3(.025,.074,.16)*glow;
        c*=.84+.16*uv.x;
        vec2 sky=uv*size+vec2(time*.002,time*.0017);
        float star=stars(sky,19.,1.)+stars(sky*1.73,18.,8.)*.63;
        c+=vec3(.7,.83,1.)*star*(.77-.34*horizon);
        float lower=uv.y-.029-.29*pow(abs(uv.x-.67),2.)-.024*sin(time*.64+6.*uv.x);
        float upper=uv.y-.85-.38*(1.-uv.x)+.04*cos(time*.4+uv.x*5.);
        float band=strands(lower,.042+.08*uv.x,78.)*(.68-.51*sin(uv.x*3.14))
                  +strands(upper,.072,91.)*.4;
        float glint=pow(.5+.5*sin(time*1.4-uv.x*6.4),6.);
        c+=mix(vec3(.27,.70,1.),vec3(.89,.65,.88),glint)*band*(.54+.4*glint)*(1.-.65*violet);
        c+=(seed(gl_FragCoord.xy)-.5)/255.;
        gl_FragColor=vec4(c,fade);
      }
    `,
  })
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), ink)
  screen.frustumCulled = false
  sky.add(screen)
  return { sky, uniforms, screen }
}

export function createTaskFocus(environment: T.Texture, reduced: boolean) {
  const studio = new T.Scene()
  studio.environment = environment
  const lens = new T.PerspectiveCamera(32, 1, .1, 48)
  lens.position.set(0, 0, 12)
  const { sky, uniforms, screen } = nightSky()
  const key = new T.DirectionalLight(0xffe4c3, 2.1)
  key.position.set(-4, 7, 6)
  const rim = new T.DirectionalLight(0x95cbff, 2.6)
  rim.position.set(5, 2, -4)
  studio.add(new T.HemisphereLight(0xfff3e6, 0x6d7db5, 1.1), key, rim)

  const pivot = new T.Group()
  studio.add(pivot)
  let keys: ReturnType<typeof createKeys> | undefined
  let suite: ReturnType<typeof createSuite> | undefined
  let channels: ReturnType<typeof createChannels> | undefined
  let report: ReturnType<typeof createReport> | undefined
  let current: TaskVisual | undefined
  let progress = 0
  let age = 0
  let fromX = 0
  let fromY = 0
  let frameRect: DOMRect
  function present(next: TaskVisual) {
    if (next.index !== current?.index) {
      pivot.clear()
      switch (next.index) {
        case 0: keys ??= createKeys(); pivot.add(keys.group); break
        case 1: suite ??= createSuite(); pivot.add(suite.group); break
        case 2: channels ??= createChannels(); pivot.add(channels.group); break
        case 3: report ??= createReport(); pivot.add(report.group); break
      }
      age = 0
    }
    current = next
    frameRect = next.frame.getBoundingClientRect()
    uniforms.violet.value = next.index === 1 || next.index === 3 ? 1 : 0
    studio.environmentIntensity = next.index === 1 ? .42 : 1.05
    key.position.x = next.index === 1 ? 4 : -4
  }

  function advance(active: boolean, delta: number) {
    if (!current) return false
    progress = reduced ? Number(active) : T.MathUtils.clamp(
      progress + delta * (active ? 1 / .86 : -1 / .43), 0, 1,
    )
    if (!active && progress === 0) {
      current = undefined
      return false
    }
    return progress >= 1
  }

  // Move from the station's projected position to the live HTML hit targets.
  function render(renderer: T.WebGLRenderer, width: number, height: number, delta: number, anchor: T.Vector3) {
    if (!current || progress === 0) return
    const { index, room, finished, synced, occupied } = current
    if (age === 0) {
      fromX = T.MathUtils.clamp(anchor.x, -.87, .87)
      fromY = T.MathUtils.clamp(anchor.y, -.75, .75)
    }
    age += delta
    const time = reduced ? 0 : age
    const ease = T.MathUtils.smootherstep(progress, .02, 1)
    const slide = T.MathUtils.smoothstep(progress, .1, .97)
    const size = Math.min(frameRect.width, frameRect.height * 10 / 7)
    const x = frameRect.left + frameRect.width / 2
    const y = frameRect.top + frameRect.height / 2
    const offsetX = T.MathUtils.lerp(-fromX * width / 2, width / 2 - x, slide)
    const offsetY = T.MathUtils.lerp(fromY * height / 2, height / 2 - y, slide)
    lens.fov = 2 * T.MathUtils.radToDeg(Math.atan(5 * height / (12 * size)))
    lens.setViewOffset(width, height, offsetX, offsetY, width, height)
    uniforms.aspect.value = width / height
    uniforms.center.value.set(x / width, 1 - y / height)
    uniforms.fade.value = T.MathUtils.smoothstep(progress, .06, .86)
    uniforms.time.value = time
    pivot.scale.setScalar(ease * (1 + .058 * Math.sin(slide * Math.PI)))
    pivot.rotation.set(.26 * (1 - slide), (index === 1 ? .78 : -.76) * (1 - slide), .12 * (1 - slide))
    if (index === 0) keys!.update(time, delta, room, finished, reduced)
    if (index === 1) suite!.update(time, delta, finished, reduced)
    if (index === 2) channels!.update(time, delta, synced, reduced)
    if (index === 3) report!.update(time, delta, occupied, reduced)

    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(sky, lens)
    const exposure = renderer.toneMappingExposure
    if (index === 0 || index === 1) renderer.toneMappingExposure = index === 0 ? .82 : .64
    renderer.render(studio, lens)
    renderer.toneMappingExposure = exposure
    renderer.autoClear = true
  }
  function resize() {
    if (current?.frame.isConnected) frameRect = current.frame.getBoundingClientRect()
  }
  function dispose() {
    screen.geometry.dispose()
    screen.material.dispose()
    for (const model of [keys, suite, channels, report]) {
      model?.group.traverse(object => {
        if (object instanceof T.Mesh || object instanceof T.Sprite || object instanceof T.Line) {
          object.geometry.dispose()
          for (const material of [object.material].flat()) {
            material.map?.dispose()
            material.dispose()
          }
        }
      })
    }
  }
  return { present, advance, render, resize, dispose }
}
