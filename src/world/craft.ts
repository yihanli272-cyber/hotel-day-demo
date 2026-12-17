import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function paint(w:number, h:number, fn:(ctx:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  fn(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

const finishes=new Map<string,T.MeshStandardMaterial>()
export function mat(color:string, roughness=.68, metalness=0) {
  const key=color+roughness+metalness
  if(!finishes.has(key)) finishes.set(key,new T.MeshStandardMaterial({color,roughness,metalness}))
  return finishes.get(key)!
}
export function item<TObj extends T.Object3D>(parent:T.Object3D,obj:TObj,x:number,y:number,z:number,angle=0) {
  obj.position.set(x,y,z)
  obj.rotation.y=angle
  parent.add(obj)
  return obj
}
type Surface=T.Material|string
export function mesh(parent:T.Object3D,geo:T.BufferGeometry,m:Surface,x:number,y:number,z:number,angle=0) {
  return item(parent,new T.Mesh(geo,typeof m==='string'?mat(m):m),x,y,z,angle)
}
const unit=new T.BoxGeometry()
export function block(p:T.Object3D,m:Surface,w:number,h:number,d:number,x:number,y:number,z:number,r=0) {
  if(r) return mesh(p,new RoundedBoxGeometry(w,h,d,1,r),m,x,y,z)
  const out=mesh(p,unit,m,x,y,z)
  out.scale.set(w,h,d)
  return out
}
const orb=new T.SphereGeometry(1,12,8)
export function bead(p:T.Object3D,m:Surface,r:number,x:number,y:number,z:number) {
  const out=mesh(p,orb,m,x,y,z)
  out.scale.setScalar(r)
  return out
}
export function panel(p:T.Object3D,m:Surface,w:number,h:number,x:number,y:number,z:number,a=0) {
  return mesh(p,new T.PlaneGeometry(w,h),m,x,y,z,a)
}
export function flat(p:T.Object3D,m:Surface,w:number,d:number,x:number,y:number,z:number) {
  const floor=panel(p,m,w,d,x,y,z)
  floor.rotation.x=-Math.PI/2
  return floor
}
export function sign(message:string, w=1024, h=192, size=94) {
  const map=paint(w,h,c=>{
    c.fillStyle='#14213a'
    c.fillRect(0,0,w,h)
    c.strokeStyle='#c99a54'
    c.lineWidth=5
    c.strokeRect(9,9,w-18,h-18)
    c.lineWidth=1.8
    c.strokeRect(17,17,w-34,h-34)
    c.font='bold '+size+'px Georgia, serif'
    c.fillStyle='#ffdda1'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText(message,w/2,h*.54,w-55)
  })
  return new T.MeshBasicMaterial({map})
}
export function star(p:T.Object3D,m:Surface,r:number,x:number,y:number,z:number) {
  const shape=new T.Shape()
  for(let i=0;i<16;i++){
    const k=r*(i%2?.32:i%4?.74:1)
    const a=i*Math.PI/8
    shape[i?'lineTo':'moveTo'](k*Math.sin(a),k*Math.cos(a))
  }
  shape.closePath()
  return mesh(p,new T.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:false}),m,x,y,z)
}
export function timber(floor:boolean){
  const map=paint(1024,1024,c=>{
    const colors=floor?['#94583e','#915a43','#905138','#965437','#955e45']:['#602f25','#653326','#6d342a','#623024','#5d3025']
    c.fillStyle='#351b16'; c.fillRect(0,0,1024,1024)
    for(let row=0;row<16;row++){
      const y=64*row
      for(let i=-1;i<2;i++){
        const x=i*660+((row*317)%660)
        c.fillStyle=colors[Math.floor(Math.random()*5)]
        c.fillRect(x,y,658,63)
        for(let k=0;k<95;k++){
          c.strokeStyle=k%3?'rgba(61,18,7,.09)':'rgba(255,194,140,.09)'
          c.lineWidth=Math.random()*1.8
          const a=y+Math.random()*58+2
          c.beginPath(); c.moveTo(x,a);c.bezierCurveTo(x+75,a-5,x+310,a+Math.random()*9-4,x+658,a+1);c.stroke()
        }
        c.fillStyle='#ffdcc023'
        c.fillRect(x+1,y+1,656,1)
      }
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(floor?4:2,floor?3:1)
  return new T.MeshStandardMaterial({map,roughness:.6,bumpMap:map,bumpScale:.025})
}

export function rug(red:boolean, long:boolean) {
  const w=768,h=long?2048:640
  const map=paint(w,h,c=>{
    c.fillStyle=red?'#922a30':'#175452'
    c.fillRect(0,0,w,h)
    c.strokeStyle='#d39554'
    for(const b of [6,14,42,48,54]){
      c.lineWidth=b===14?5:2
      c.strokeRect(b,b,w-b*2,h-b*2)
    }
    function diamond(x:number,y:number,r:number) {
      c.beginPath()
      c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath();c.fill()
    }
    c.fillStyle='#e9bf7b'
    for(let i=30;i<w-20;i+=22){diamond(i,29,5);diamond(i,h-29,5)}
    for(let i=30;i<h-20;i+=22){diamond(29,i,5);diamond(w-29,i,5)}
    c.fillStyle='#fce9c31a'
    for(let i=96;i<w-64;i+=72) for(let j=95;j<h-76;j+=72)diamond(i,j,6)
    c.translate(w/2,h/2)
    c.fillStyle='#efbb6c'
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4)
      c.beginPath()
      c.moveTo(0,-150); c.lineTo(21,-47); c.lineTo(0,-17); c.lineTo(-21,-47); c.fill()
    }
    for(let r of [171,179,186]){c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke()}
    for(let i=0;i<110000;i++){c.fillStyle=i%2?'#ffffff0c':'#210e1022';c.fillRect(Math.random()*w-w/2,Math.random()*h-h/2,2,2)}
  })
  return new T.MeshStandardMaterial({map,roughness:1})
}
export function soft(color:string,opacity:number,glow=false){
  const map=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,1,64,64,64)
    g.addColorStop(0,'white')
    g.addColorStop(.44,glow?'#ffffff33':'#ffffffa0')
    g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  return new T.MeshBasicMaterial({map,color,opacity,transparent:true,depthWrite:false,blending:glow?T.AdditiveBlending:T.NormalBlending})
}

// Static pieces share a draw call for each finish. Moving parts stay separate.
export function batch(group:T.Group){
  group.updateMatrixWorld(true)
  const merged = new T.Group()
  const buckets=new Map<T.Material,T.BufferGeometry[]>()
  group.traverse(o=>{
    if(!(o instanceof T.Mesh)||Array.isArray(o.material)) return
    const g:T.BufferGeometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    for (const key of Object.keys(g.attributes)) if(!['position','normal','uv'].includes(key)) g.deleteAttribute(key)
    if(!g.attributes.normal)g.computeVertexNormals()
    if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
    g.applyMatrix4(o.matrixWorld)
    if(!buckets.has(o.material))buckets.set(o.material,[])
    buckets.get(o.material)!.push(g)
  })
  for (const [m,gs] of buckets){
    const geom=mergeGeometries(gs)
    const o=new T.Mesh(geom,m)
    o.receiveShadow=true
    merged.add(o)
    gs.forEach(g=>g.dispose())
  }
  return merged
}
