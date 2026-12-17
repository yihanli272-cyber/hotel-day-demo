import * as T from 'three'
import { bead, block, flat, item, mat, mesh, panel, rug, sign, soft, star, timber, batch, paint } from './craft'
import { bed, office, channels, reception, lounge } from './furnish'
import { tree, fireplace } from './winter'

export const stations = [
  { name:'Front Desk',x:0,z:-3.4,y:1.86,stand:[0,-1.83] },
  { name:'Room Management',x:-7.45,z:-4.8,y:1.95,stand:[-7.45,-2.35] },
  { name:'Distribution',x:7.45,z:-4.4,y:1.82,stand:[7.45,-2.65] },
  { name:'Hotel Operations',x:5.78,z:1.92,y:1.85,stand:[4.34,3.66] },
]
// x, z, half-width, half-depth, camera-blocking height
export const solids = [
  [0,-3.4,2.32,.57,1.16], [0,-5.95,4.2,.44,2.5],
  [-7.45,-4.92,1.95,1.34,1.26],[7.45,-4.4,1.32,.54,1.15],
  [5.78,1.92,1.36,1.18,1.22],[-4.11,-.02,.83,.83,3.2],
  [-7.2,5.25,1.37,.51,1],[-7.2,3.45,.74,.74,.61],[-10.38,2,.51,1.54,3],
  [-4.21,-4.03,.25,2.3,5],[4.21,-4.03,.25,2.3,5],
  [-9.86,-1.94,.9,.23,5],[9.86,-1.94,.9,.23,5],
  [-5.02,-1.94,.8,.23,5],[5.02,-1.94,.8,.23,5],
  [10.52,4.8,.38,2,4.2], [6.8,9.35,1.46,.61,1.1],[-6.8,9.35,1.46,.61,1.1],
]
const PI=Math.PI
const sides=[-1,1]
const oak='#613027', trim='#3d1e20', gold=mat('#e8aa52',.3,.48)
const bulb = new T.MeshBasicMaterial({color:0xffe9b0})
const ivory = new T.MeshBasicMaterial({color:0xffce70})
export function lodge(scene:T.Scene) {
  const home=new T.Group()
  const wall=timber(false)
  const board=timber(true)
  const forest = new T.TextureLoader().load('/aurora.webp')
  forest.colorSpace=T.SRGBColorSpace
  const vista=new T.MeshBasicMaterial({map:forest})
  const cloth=rug(false,false)
  const shade=soft('#160510',.85)
  const glow=soft('#ff8e29',.59,true)
  const flare=new T.SpriteMaterial({map:glow.map,color:'#ffb351',opacity:.65,blending:T.AdditiveBlending,depthWrite:false})
  const shadow=(x:number,z:number,w:number,d:number)=>flat(home,shade,w,d,x,.026,z)
  function bloom(x:number,y:number,z:number,size:number){
    const s=item(scene,new T.Sprite(flare),x,y,z)
    s.scale.setScalar(size)
  }
  function light(x:number,y:number,z:number,power:number,distance:number,color=0xffb161){
    return item(scene,new T.PointLight(color,power,distance,1.7),x,y,z)
  }
  flat(home,board,21.62,16.52,0,0,2)
  // Bake soft contact and corner shadows once, keeping lights inexpensive on mobile.
  const ambient=paint(1080,825,c=>{
    c.fillStyle='#190a12'
    for(const blur of [30,8]){
      c.filter='blur('+blur+'px)'
      c.globalAlpha=blur===30?.66:.49
      for(const [x,z,w,d] of solids){
        if(x===5.78||x===7.45)continue
        c.fillRect(540+(x-w)*50,312.5+(z-d)*50,100*w,100*d)
      }
      c.strokeStyle='#210d15'
      c.lineWidth=blur
      c.strokeRect(0,0,1080,825)
    }
  })
  flat(home,new T.MeshBasicMaterial({map:ambient,transparent:true,depthWrite:false}),21.6,16.5,0,.021,2)
  flat(home,rug(true,true),4.15,12.9,0,.016,3.75)
  flat(home,cloth,5.44,4.44,-7.45,.013,3.42)
  for(const s of sides)flat(home,cloth,5.04,3.78,s*7.45,.014,-4)
  block(home,wall,21.7,.24,16.6,0,5.39,2)
  for(let z=-5.8;z<10.3;z+=2.6){
    block(home,trim,21.6,.24,.26,0,5.11,z,.028)
    block(home,oak,21.6,.06,.33,0,4.98,z)
  }
  function walls(x:number,z:number,w:number,angle:number){
    const g=item(home,new T.Group(),x,0,z,angle)
    block(g,wall,w,5.34,.18,0,2.66,-.09)
    block(g,'#164343',w,3.58,.045,0,3.07,.001)
    for(let i=-w/2+.42;i<w/2;i+=.84)block(g,trim,.042,1.3,.036,i,.64,.02)
    for(const y of [.11,1.19,4.9])block(g,oak,w,.145,.12,0,y,.04,.018)
    for(const y of [1.27,4.79])block(g,gold,w,.024,.13,0,y,.04)
    return g
  }
  const north=walls(0,-6.25,21.6,0)
  const left=walls(-10.8,2,16.5,PI/2)
  const right=walls(10.8,2,16.5,-PI/2)
  function windowBay(g:T.Group,x:number,width:number) {
    const b=item(g,new T.Group(),x,2.76,.13)
    block(b,trim,width+.24,3.9,.16,0,0,0,.045)
    panel(b,vista,width,3.66,0,0,.084)
    for(const s of sides) {
      block(b,oak,.13,3.85,.18,s*width/2,0,.13,.022)
      block(b,oak,width+.36,.14,.33,0,s*1.85,.13,.028)
      block(b,gold,width+.3,.027,.34,0,s*1.78,.14)
      block(b,trim,.067,3.68,.065,s*width/6,0,.12)
      for(let j=0;j<4;j++){
        const drape=mesh(b,new T.CylinderGeometry(.113,.094,3.76,12),'#842d38',s*(width/2-.115*j),.02,.215)
        drape.scale.z=.82
      }
      block(b,gold,.54,.095,.32,s*(width/2-.16),-.54,.2,.035)
    }
    block(b,trim,width,.065,.06,0,.58,.12)
    block(b,trim,width,.052,.06,0,-.58,.12)
  }
  for(const s of sides) {
    windowBay(north,7.48*s,4.95)
    windowBay(north,3.23*s,1.46)
    const rear=walls(6.45*s,10.25,8.7,PI)
    windowBay(rear,0,6.4)
    block(home,wall,.26,5.22,4.44,4.21*s,2.61,-4)
    block(home,oak,.18,5.16,4.42,4.21*s,2.58,-4)
    // Paired portals connect the lobby to the guest suite and the booking office.
    const gate=item(home,new T.Group(),7.45*s,0,-1.94)
    for(const k of sides){
      block(gate,wall,1.57,5.25,.31,k*2.58,2.62,0)
      block(gate,trim,.23,4.56,.46,k*1.83,2.25,0,.035)
      for(const y of [.14,3.72])block(gate,gold,.28,.065,.49,k*1.83,y,0,.018)
      block(gate,oak,.33,.19,.53,k*1.83,3.83,0,.032)
      const strut=block(gate,oak,1.18,.23,.27,k*1.5,3.63,0,.025)
      strut.rotation.z=-k*.795
      block(gate,gold,.065,3.5,.05,k*2.935,2.23,.168)
      block(gate,gold,.085,.45,.14,k*2.57,2.42,.22)
      block(gate,bulb,.22,.46,.22,k*2.57,2.73,.33,.058)
      for(const y of [2.49,2.97])block(gate,gold,.26,.061,.26,k*2.57,y,.33,.028)
      panel(gate,glow,1.7,2.3,k*2.57,2.73,.19)
      bloom(s*7.45+k*2.57,2.73,-1.37,.83)
    }
    block(gate,wall,6.74,1.19,.36,0,4.67,0)
    block(gate,trim,6.76,.25,.52,0,4.08,0,.034)
    star(gate,ivory,.22,0,4.45,.234)
    for(const k of sides)block(gate,gold,1.24,.027,.02,k*.99,4.45,.236)
  }
  windowBay(left,5.85,3.2); windowBay(left,-5.53,3.6)
  windowBay(right,-5.87,3.2); windowBay(right,-.78,3.58)
  // Doors open as the exterior camera crosses the threshold.
  const doors=sides.map(s=>{
    const door=item(scene,new T.Group(),1.05*s,0,10.22)
    block(door,oak,2.1,4.72,.16,0,2.36,0)
    for(const side of sides){
      for(const row of [1.24,2.38,3.52])block(door,bulb,.85,1.01,.17,side*.464,row,0)
    }
    panel(door,vista,1.82,3.42,0,2.39,-.095,PI)
    for(const y of [1.82,2.97])block(door,trim,2,.11,.08,0,y,-.1)
    block(door,trim,.115,3.46,.08,0,2.39,-.1)
    block(door,gold,.076,.62,.16,-s*.904,1.37,-.17,.03)
    block(home,trim,.25,5.27,.31,s*2.11,2.6,10.19)
    return door
  })
  block(home,trim,4.41,.75,.3,0,4.89,10.19)
  // The camera begins outside and passes through the working front doors.
  block(home,wall,13,2.5,.22,0,5.87,10.25)
  panel(home,sign('N O R T H',768,154,102),3.22,.64,0,4.92,10.38)
  star(home,bulb,.51,0,5.88,10.4)
  block(home,'#98badc',18,.11,9,0,-.058,14.8)
  for(const s of sides){
    block(home,oak,.34,5.33,.5,s*2.14,2.66,10.34,.04)
    block(home,bulb,.29,.71,.24,s*2.52,2.62,10.61,.06)
    for(const y of [2.25,3])block(home,gold,.37,.072,.38,s*2.52,y,10.62,.019)
    bloom(s*2.52,2.64,10.8,1.85)
    for(let i=0;i<6;i++)bead(home,ivory,.05,s*(.3+i*.39),5.43,10.42)
  }
  // The key wall uses the same star, colors and key tags as the front counter.
  block(north,wall,4.88,4.76,.16,0,2.43,.15)
  block(north,trim,4.04,2.42,.19,0,2.23,.28,.055)
  for(let i=0;i<8;i++)block(north,oak,.052,2.42,.29,(i-3.5)*.55,2.24,.41)
  for(let j=0;j<5;j++)block(north,oak,3.93,.06,.33,0,1.08+j*.575,.4)
  for(let j=0;j<4;j++)for(let i=0;i<7;i++) {
    if((i*7+j*3)%5===1)continue
    const x=(i-3)*.55,y=1.3+j*.575
    bead(north,gold,.042,x,y+.155,.51)
    block(north,j===1?'#133564':'#ffe1aa',.16,.232,.045,x,y,.51,.019).rotation.z=-.12
    bead(north,gold,.026,x,y+.052,.537)
  }
  panel(north,sign('N O R T H',768,154,102),2.34,.47,0,3.88,.35)
  star(north,bulb,.39,0,4.57,.35)
  bloom(0,4.57,-5.76,1.5)
  block(north,oak,7.92,.94,.6,0,.47,.38,.04)
  block(north,trim,7.98,.1,.77,0,.99,.41,.03)
  function garland(g:T.Group,w:number,y:number,z:number,swags:number) {
    const points=[]
    const n=swags*14
    for(let i=0;i<=n;i++){
      const x=w*(i/n-.5), h=y-.49*Math.abs(Math.sin(i/n*PI*swags))
      points.push(new T.Vector3(x,h,z))
      bead(g,bulb,.035,x,h-.052,z)
      panel(g,glow,.38,.38,x,h-.052,z+.043)
    }
    mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points),n*2,.012,5),gold,0,0,0)
  }
  garland(north,8.2,4.84,.72,2)
  for(const s of sides)garland(item(home,new T.Group(),s*7.45,0,-1.55),6.21,5.05,0,2)
  function pendant(x:number,z:number,y:number,r:number){
    const lamp=item(home,new T.Group(),x,y,z)
    block(lamp,gold,.035,5.2-y,.035,0,(5.2-y)/2,0)
    mesh(lamp,new T.CylinderGeometry(r*.63,r,r*.97,40),bulb,0,0,0)
    for(const s of sides)mesh(lamp,new T.CylinderGeometry(r*(s>0?.65:1.02),r*(s>0?.65:1.02),.045,40),gold,0,s*r*.488,0)
    bead(lamp,ivory,.105,0,-r*.51,0)
    bloom(x,y-.25,z,1.55)
    flat(home,glow,4,4,x,5.04,z).rotation.x=PI/2
  }
  for(const x of [-2.75,2.75])pendant(x,-3.77,3.78,.39)
  for(const x of [-7.35,7.35])for(const z of [2.4,7.55])pendant(x,z,3.96,.48)
  item(home,reception(),0,0,-3.4)
  bloom(-1.84,1.8,-3.44,.92)
  shadow(0,-3.44,7.14,2.6)
  item(home,bed(),-7.45,0,-4.8)
  shadow(-7.45,-4.8,5.42,4.4)
  item(home,channels(),7.45,0,-4.4)
  shadow(7.45,-4.4,4.3,2.35)
  item(home,office(),5.78,0,1.92,-.75)
  flat(home,soft('#1e0c16',.46),4.48,2.72,5.78,.026,1.92).rotation.set(-PI/2,-.75,0,'YXZ')
  bloom(6.58,1.43,2.6,1.1)
  bloom(6.47,1.43,-4.38,1.15)
  for(const s of sides)bloom(-7.45+s*1.56,1.33,-5.58,.95)
  item(home,tree(),-4.11,0,-.02)
  bloom(-4.11,3.1,.09,.96)
  shadow(-4.11,0,3.28,2.86)
  item(home,fireplace(),-10.3,0,2,PI/2)
  bloom(-9.8,.64,2,1.58)
  item(home,lounge(),-7.2,0,5.25,PI)
  shadow(-7.2,5.25,4.18,1.9)
  for(const s of sides){
    item(home,lounge(),6.8*s,0,9.35,PI)
    shadow(6.8*s,9.35,4.2,2)
  }
  mesh(home,new T.CylinderGeometry(.72,.7,.086,40),oak,-7.2,.5,3.45)
  mesh(home,new T.CylinderGeometry(.69,.69,.047,40),gold,-7.2,.45,3.45)
  mesh(home,new T.CylinderGeometry(.32,.48,.46,32),trim,-7.2,.23,3.45)
  shadow(-7.2,3.45,2,1.8)
  for(let i=0;i<3;i++){
    const book=block(home,['#e6b459','#235960','#a62e22'][i],.49,.063,.34,-7.34,.58+.066*i,3.45,.014)
    book.rotation.y=.22*i
  }
  // Library shelves near the manager's desk.
  const shelf=item(home,new T.Group(),10.39,0,4.8,-PI/2)
  block(shelf,trim,3.6,4.23,.4,0,2.11,0)
  for(let j=0;j<6;j++){
    block(shelf,oak,3.62,.1,.61,0,.42+j*.688,.07,.022)
    for(let i=0;i<21;i++){
      const h=.32+Math.random()*.23
      const m=['#186267','#993e31','#172a4d','#b06634','#624233'][Math.floor(Math.random()*5)]
      block(shelf,m,.143,h,.25,(i-10)*.162,.47+j*.688+h/2,.23)
      block(shelf,gold,.133,.02,.025,(i-10)*.162,.55+j*.688,.36)
    }
  }
  scene.add(batch(home))
  scene.add(new T.HemisphereLight(0xffeada,0xa78398,.64))
  const fill=item(scene,new T.DirectionalLight(0xffd7aa,.76),4,8,5)
  fill.target.position.set(0,0,-3)
  light(-.8,3.44,-3.5,24,7)
  light(-6.4,3,-3.65,14,5)
  light(6.82,3.1,-4.07,15,6)
  light(5.7,3.38,2.7,16,7.2)
  light(-3.08,2.68,1,8.25,6)
  const hearth=light(-9.33,1.1,2,8,5,0xff7727)
  light(0,3.85,5.94,11.5,8,0xffcf96)
  return {doors,hearth}
}
