import * as T from 'three'
import { bead, block, item, mat, mesh, paint, panel, star } from './craft'

const { PI, sin, cos } = Math
const tau = 2 * PI
const brass = new T.MeshStandardMaterial({
  color: 0xffbf5a, roughness: .24, metalness: .47, emissive: 0x562706,
})
const garnet = mat('#b32435', .32)
const honey = mat('#db9038', .45)
const wood = mat('#642d22', .51)
const walnut = mat('#401e1b', .47)
const charcoal = mat('#251922')
const light = new T.MeshBasicMaterial({color: 0xffefd0})
const amber = new T.MeshBasicMaterial({color: 0xffb53e})
const dot = new T.SphereGeometry(1, 8, 5)

function bulb(g: T.Group, m: T.Material, x: number, y: number, z: number, radius: number) {
  mesh(g, dot, m, x, y, z).scale.setScalar(radius)
}

function gift(root: T.Group, angle: number, w: number, h: number, red: boolean) {
  const g = item(root, new T.Group(), .74*sin(angle), 0, .74*cos(angle), angle + .23)
  const box = red ? garnet : honey, ribbon = red ? brass : garnet
  block(g, box, w, h, w, 0,h/2,0, .019)
  block(g, box, w+.021,.067,w+.021, 0,h-.018,0,.012)
  for (const yaw of [0,PI/2]) {
    block(g, ribbon, .062, h+.017,w+.029, 0,h/2+.012,0,.006).rotation.y = yaw
  }
  for (const side of [-1,1]) {
    const loop = new T.TorusGeometry(w*.14,.014,5,16)
    loop.scale(1,.57,1.57).rotateZ(.45*side)
    mesh(g, loop, ribbon, side*w*.129, h+.063,0)
  }
  bulb(g,ribbon,0,h+.048,0,.031)
}

// Each tier has a rounded lip. The garlands and ornaments follow the same
// surface as the foliage so they stay in place from every camera angle.
export function tree() {
  const root = new T.Group()
  const nap = paint(512,192, c => {
    const shade = c.createLinearGradient(0,0,0,192)
    shade.addColorStop(0,'#092729')
    shade.addColorStop(.55,'#15584c')
    shade.addColorStop(.8,'#247660')
    shade.addColorStop(1,'#0d3c38')
    c.fillStyle = shade
    c.fillRect(0,0,512,192)
    for (let i=0; i<38000; i++) {
      c.fillStyle = i%2 ? '#05142117' : '#fffdda0f'
      c.fillRect(i*7919.253%512, i*319.418%192,1,2)
    }
  })
  const pine = new T.MeshStandardMaterial({map:nap, roughness:1, bumpMap:nap,bumpScale:.006})
  mesh(root,new T.CylinderGeometry(.141,.164,.62,16),wood,0,.31,0)
  mesh(root,new T.CylinderGeometry(.69,.71,.04,32),garnet,0,.023,0)
  const tiers = [
    [.96,.36,1.01,26], [.813,.84,.94,23], [.681,1.28,.90,19],
    [.542,1.69,.81,16], [.417,2.04,.72,12], [.289,2.36,.758,8],
  ]
  tiers.forEach(([width,base,height,count],level) => {
    function foliage(a:number,t:number, offset=0) {
      const lip = .011 * sin(a*11+level) + .012 * sin(a*6-level)
      const r = width*(1 - .928*t + .018*sin(9*a+t*3)) + offset
      return new T.Vector3(r*sin(a),base+height*(.11+.89*t)+lip*(1-t),r*cos(a))
    }
    const ring = new T.LatheGeometry([
      [0,-.12],[.85,-.12],[.96,-.093],[.995,-.048],[1,0],
      [.99,.022],[.9,.12],[.63,.4],[.39,.66],[.15,.9],[.063,.986],[0,1],
    ].map(([x,y])=>new T.Vector2(x,y)),44)
    const p = ring.attributes.position
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i), t=p.getY(i), z=p.getZ(i)
      const a=Math.atan2(x,z), shape=foliage(a,t)
      const r = Math.hypot(x,z) * (width + .017*sin(a*9+t*3))
      p.setXYZ(i,r*sin(a),shape.y,r*cos(a))
    }
    ring.computeVertexNormals()
    mesh(root,ring,pine,0,0,0)
    const scallops = 6 - Math.floor(level*.66)
    const garland = (a:number) => foliage(a,.237+.081*cos(scallops*a+level),.014)
    const curve = new T.CatmullRomCurve3(Array.from({length:64},(_,i)=>garland(i*tau/64)),true)
    mesh(root,new T.TubeGeometry(curve,count*4,.007,4,true),brass,0,0,0)
    const ornaments = Math.round(count/2)
    for (let i=0;i<count;i++) {
      const a = (i+level*.24)*tau/count, v = garland(a)
      bulb(root,i%4===1 ? amber : light,v.x,v.y,v.z,.026)
    }
    for (let i=0;i<ornaments;i++) {
      const a=(i + level*.565 + .25) * tau/ornaments
      const v=foliage(a,.045,.033)
      const hook=garland(a)
      const line = new T.LineCurve3(v,hook)
      mesh(root,new T.TubeGeometry(line,1,.0035,4,false),brass,0,0,0)
      if ((i+level)%3 === 0) {
        star(root,brass,.078,v.x,v.y,v.z).rotation.set(-.35,a,0,'YXZ')
      } else {
        bulb(root,i%2===0 ? garnet : brass,v.x,v.y,v.z,.056)
        bulb(root,brass,v.x,v.y+.049,v.z,.016)
      }
    }
  })
  star(root,brass,.22,0,3.13,-.017)
  star(root,amber,.194,0,3.13,-.004)
  star(root,light,.158,0,3.13,.01)
  gift(root,.20,.33,.267,true)
  gift(root,-.524,.41,.33,false)
  gift(root,1.135,.413,.345,false)
  gift(root,1.858,.29,.23,true)
  gift(root,-1.5,.387,.314,true)
  gift(root,3,.43,.30,false)
  return root
}

function landscape() {
  const map = paint(768,464,c => {
    const sky=c.createLinearGradient(0,0,0,382)
    sky.addColorStop(0,'#091837')
    sky.addColorStop(.44,'#245689')
    sky.addColorStop(.78,'#ff967e')
    sky.addColorStop(1,'#ffe0ae')
    c.fillStyle=sky
    c.fillRect(0,0,768,464)
    c.fillStyle='#ffefc5'
    for(let i=1;i<=205;i++){
      const x=i*109.37%768,y=(i*232.723)%249
      c.fillRect(x,y,1+i%3,1+i%3)
    }
    for (let i=0;i<768;i++) {
      const y=132+25*sin(i/85)+15*sin(i/54)
      const ribbon=c.createLinearGradient(0,y-143,0,y)
      ribbon.addColorStop(0,'#47d3fd00')
      ribbon.addColorStop(.9,'#3cffda88')
      ribbon.addColorStop(1,'#b7ffde00')
      c.fillStyle=ribbon
      c.fillRect(i,y-119+23*sin(i/11),1,143)
    }
    c.fillStyle='#fff2c3'
    c.beginPath(); c.arc(513,181,46,0,tau);c.fill()
    function shape(fill:string,points:number[][]) {
      c.fillStyle=fill
      c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill()
    }
    for (const [x,y,w] of [[62,191,188],[357,205,167],[715,146,213],[243,112,259],[576,238,195]]) {
      const u=366-y
      shape('#2b5085',[[x-w,366],[x-w*.41,y+.47*u],[x,y],[x+w,366]])
      shape('#18355b',[[x,y],[x-w*.13,y+u*.57],[x+w*.07,366],[x+w,366]])
      shape('#ffdcc3',[[x-w*.53,y+.57*u],[x,y],[x+w*.45,y+u*.45],[x+w*.09,y+.28*u],[x-w*.07,y+.44*u],[x-w*.1,y+.264*u]])
      shape('#abc7dc',[[x,y],[x+w*.45,y+u*.45],[x+w*.09,y+.28*u],[x-w*.07,y+.44*u]])
    }
    shape('#e7e1d1',[[0,321],[409,362],[768,309],[768,464],[0,464]])
    shape('#80a8ca',[[340,355],[635,363],[570,397],[631,404],[296,464],[159,464],[476,392],[433,376]])
    for (let i=0;i<62;i++) {
      const x=i*137%768, y=367+sin(x/80)*23-30
      const h=27+(i%7)*8 + (Math.abs(x-370)>285 ? i%5*30 : 0)
      for(let j=0;j<3;j++) {
        const r=h*(.18-.027*j), b=y-j*h*.22
        shape(i%2?'#0c2549':'#103c56',[[x-r,b],[x,b-h*.55],[x+r,b]])
      }
    }
    for (let i=0;i<81000;i++) {
      c.fillStyle=i%2 ? '#fff2bb16' : '#0d192515'
      c.fillRect(i*117.91%768,i*711.87%464,2,2)
    }
  })
  return new T.MeshStandardMaterial({map, roughness:.85,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.23})
}

function flame(g:T.Group,x:number,y:number,z:number,w:number,h:number,lightColor:T.Material, tilt:number) {
  const geo=new T.LatheGeometry([[0,0],[.66,.05],[.93,.19],[1,.27],[.93,.44],[.73,.58],[.48,.69],[.31,.78],[.14,.92],[.07,.98],[0,1]].map(([a,b])=>new T.Vector2(a*w,b*h)),12)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const t=p.getY(i)/h
    p.setX(i,p.getX(i)+tilt*t*t+.28*w*sin(5*t))
  }
  mesh(g,geo,lightColor,x,y,z)
}

export function fireplace() {
  const g=new T.Group()
  const stones=['#905b46','#ae7757','#91654d','#b98963','#986045']
  const iron=mat('#2a1e20',.59,.39)
  const ivory=mat('#f3d9b1')
  block(g,walnut,2.7,3.62,.19,0,1.81,-.252,.024)
  for(let i=-5;i<=5;i++) block(g,wood,.225,1.93,.055,i*.232,2.575,-.141,.01)
  block(g,walnut,2.79,.115,.262,0,3.594,-.212,.016)
  block(g,brass,2.71,.018,.281,0,3.53,-.202)
  block(g,walnut,2.62,1.46,.24,0,.73,-.139,.019)
  block(g,charcoal,1.799,1.035,.099,0,.659,-.003,.024)
  const hearth=paint(256,128,c=>{
    const glow=c.createRadialGradient(128,103,7,128,103,122)
    glow.addColorStop(0,'#ff871c');glow.addColorStop(.52,'#cc3412');glow.addColorStop(1,'#1a0c16')
    c.fillStyle=glow;c.fillRect(0,0,256,128)
    c.strokeStyle='#19041444';c.lineWidth=2
    for(let j=0;j<9;j++) for(let i=-1;i<6;i++) c.strokeRect(i*48+(j%2)*24,j*17,48,17)
  })
  panel(g,new T.MeshBasicMaterial({map:hearth}),1.69,1.032,0,.686,.049)
  block(g,stones[1],2.83,.127,.691,0,.068,0,.03)
  block(g,iron,1.704,.072,.312,0,.185,.166,.015)
  for(const s of [-1,1]) {
    for (let i=0;i<6;i++) {
      block(g,stones[(i*3+s+5)%5],.428,.176,.482,s*1.037,.223+i*.18,.03,.03)
    }
    block(g,wood,.167,1.237,.519,s*1.255,.749,.02,.019)
    block(g,walnut,.239,.244,.59,s*1.255,.216,.028,.019)
    block(g,brass,.224,.024,.59,s*1.255,.344,.035,.009)
    block(g,walnut,.233,.18,.589,s*1.255,1.241,.026,.017)
    for(const dx of [-.03,.03]) block(g,brass,.012,.72,.02,s*1.255+dx,.753,.279)
  }
  for(let i=-2;i<=2;i++) block(g,stones[(i+3)%5],.453,.21,.486,i*.457,1.263,.026,.024)
  block(g,wood,2.83,.145,.594,0,1.414,.002,.019)
  block(g,brass,2.898,.025,.642,0,1.497,0,.009)
  block(g,walnut,2.978,.105,.685,0,1.561,0,.018)
  star(g,brass,.123,0,1.267,.267)
  const painting=landscape()
  block(g,walnut,2.067,1.339,.114,0,2.635,-.065,.03)
  block(g,brass,2.02,1.292,.125,0,2.635,-.045,.022)
  block(g,walnut,1.94,1.212,.077,0,2.635,-.007,.011)
  block(g,brass,1.898,1.169,.074,0,2.635,0,.009)
  panel(g,painting,1.856,1.122,0,2.635,.039)
  for (const s of [-1,1]) {
    for (const [x,h,z] of [[1.168,.38,.027],[1.006,.245,.14],[1.294,.178,.169]]) {
      mesh(g,new T.CylinderGeometry(.098,.091,.046,16),brass,s*x,1.639,z)
      mesh(g,new T.CylinderGeometry(.059,.065,h,16),ivory,s*x,1.65+h/2,z)
      flame(g,s*x,1.65+h,z,.028,.102,light,s*.012)
    }
  }
  const fire=new T.MeshBasicMaterial({map:paint(16,128,c=>{
    const glow=c.createLinearGradient(0,0,0,128)
    glow.addColorStop(0,'#ff4a00');glow.addColorStop(.44,'#ff9523')
    glow.addColorStop(.74,'#ffcf36');glow.addColorStop(1,'#fffada')
    c.fillStyle=glow;c.fillRect(0,0,16,128)
  })})
  for(let i=0;i<7;i++){
    const x=(i-3)*.19,h=.36+.332*(1-Math.abs(x))+.107*sin(i*4.6)
    flame(g,x,.274,.14,.147,h,fire,.105*cos(i))
    flame(g,x,.26,.201,.099,h*(.55+.1*sin(i*2)),fire,.10*sin(i))
    if(i%2) flame(g,x,.267,.235,.086,h*.362,light,.057*cos(i))
  }
  for(const s of [-1,1]) {
    const log=mesh(g,new T.CylinderGeometry(.092,.103,.9,16),walnut,s*.285,.331,.248)
    log.rotation.z=PI*.5-s*.213
  }
  block(g,iron,1.624,.047,.06,0,.299,.329,.011)
  for(let i=-5;i<=5;i++){
    block(g,iron,.026,.227,.04,i*.147,.293,.33,.009)
    bulb(g,brass,i*.147,.413,.329,.024)
  }
  return g
}
