import * as THREE from 'three'
import { batch, bead, block, flat, item, mat, mesh, paint, panel, soft, star } from './craft'
import { bed } from './furnish'

const sides = [-1, 1]
const brass = mat('#efb75f', .28, .62)
const molding = mat('#672d1c', .41)
const drape = mat('#0c5460', .87)

function cedar() {
  const map = paint(512, 512, context => {
    context.fillStyle = '#75351d'
    context.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 600; i++) {
      const x = i * .88
      context.strokeStyle = i % 3 === 0 ? '#42160838' : '#ffc17d12'
      context.lineWidth = i % 11 === 0 ? 3 : 1
      context.beginPath()
      context.moveTo(x, 0)
      context.bezierCurveTo(x + 3 * Math.cos(i / 6), 95, x + 4 * Math.sin(i / 9), 310, x, 512)
      context.stroke()
    }
    context.fillStyle = '#28130e83'
    for (let x = 0; x < 512; x += 32) context.fillRect(x, 0, 1.5, 512)
    const vignette = context.createLinearGradient(0, 0, 0, 512)
    vignette.addColorStop(0, '#290c0877')
    vignette.addColorStop(.18, '#290c0800')
    vignette.addColorStop(.72, '#290c0800')
    vignette.addColorStop(1, '#290c08b0')
    context.fillStyle = vignette
    context.fillRect(0, 0, 512, 512)
  })
  return new THREE.MeshStandardMaterial({ map, roughness: .5, bumpMap: map, bumpScale: .012 })
}

function windowView(room: THREE.Group) {
  const sky = new THREE.TextureLoader().load('/aurora.webp')
  sky.colorSpace = THREE.SRGBColorSpace
  const glass = new THREE.MeshBasicMaterial({ map: sky, toneMapped: false })
  block(room, molding, 3.13, 1.6, .14, 0, 2.24, -1.55, .035)
  panel(room, glass, 3.01, 1.46, 0, 2.24, -1.475)
  block(room, molding, 3, .041, .041, 0, 2.37, -1.446, .008)
  block(room, molding, 3.25, .08, .24, 0, 1.48, -1.41, .022)
  block(room, brass, 3.27, .032, .032, 0, 3.035, -1.35, .012)
  for (const side of sides) {
    block(room, molding, .047, 1.48, .046, .455 * side, 2.24, -1.451, .01)
    bead(room, brass, .053, 1.64 * side, 3.035, -1.35)
    const curtain = new THREE.PlaneGeometry(.47, 1.63, 40, 18)
    const vertices = curtain.getAttribute('position')
    for (let i = 0; i < vertices.count; i++) {
      const u = vertices.getX(i), v = vertices.getY(i)
      const tie = Math.exp(-((v + .405) ** 2) / .022)
      const fold = Math.sin(u * 52)
      vertices.setXYZ(i, u * (1 - .29 * tie), v + .012 * fold, .045 * fold * (1 - .68 * tie))
    }
    curtain.computeVertexNormals()
    mesh(room, curtain, drape, 1.35 * side, 2.22, -1.335)
    block(room, brass, .365, .046, .11, 1.35 * side, 1.815, -1.325, .021)
  }
}

function plaque(room: THREE.Group) {
  block(room, brass, 1.22, .52, .102, 0, -.117, 1.789, .051)
  block(room, '#ffda98', 1.17, .472, .054, 0, -.117, 1.842, .027)
  const number = paint(448, 192, context => {
    context.fillStyle = '#2b1921'
    context.font = 'bold 149px Inter, Arial'
    context.textAlign = 'center'
    context.fillText('14', 224, 150)
  })
  const ink = new THREE.MeshBasicMaterial({ map: number, transparent: true, depthWrite: false })
  panel(room, ink, 1.05, .45, 0, -.117, 1.871)
  for (const side of sides) bead(room, brass, .028, side * .466, -.117, 1.87)
}

function freshLinen() {
  const rolls = new THREE.Group()
  const towel = mat('#fffaf2', .98)
  const piping = mat('#d1c5b3', 1)
  const navy = mat('#0e3155', .72)
  for (const [x, y] of [[-.164, .15], [.164, .15], [0, .414]]) {
    const roll = item(rolls, new THREE.Group(), x, y, 0)
    mesh(roll, new THREE.CylinderGeometry(.157, .157, .43, 32), towel, 0, 0, 0).rotation.x = Math.PI / 2
    mesh(roll, new THREE.CylinderGeometry(.16, .16, .085, 32), navy, 0, 0, .06).rotation.x = Math.PI / 2
    mesh(roll, new THREE.TorusGeometry(.144, .014, 8, 36), towel, 0, 0, .211)
    const spiral = Array.from({ length: 56 }, (_, i) => {
      const angle = .23 * i, radius = .014 + .00218 * i
      return new THREE.Vector3(radius * Math.cos(angle), radius * Math.sin(angle), .216)
    })
    mesh(roll, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), 56, .006, 5), piping, 0, 0, 0)
  }
  flat(rolls, soft('#221728', .44), 1.1, .79, 0, .017, 0)
  return batch(rolls)
}

export function createSuite() {
  const group = new THREE.Group()
  const pivot = item(group, new THREE.Group(), 0, 0, 0)
  const interior = item(pivot, new THREE.Group(), 0, -1.26, 0)
  const room = new THREE.Group()
  const wood = cedar()
  block(room, '#11233a', 4.78, .185, 3.57, 0, -.195, 0, .052)
  block(room, brass, 4.78, .032, 3.57, 0, -.109, 0, .016)
  block(room, wood, 4.8, .095, 3.59, 0, -.05, 0, .034)
  block(room, wood, 4.79, 3.37, .16, 0, 1.675, -1.71, .035)
  block(room, molding, 4.84, .117, .224, 0, 3.34, -1.71, .033)
  block(room, molding, 4.74, .123, .138, 0, .071, -1.584, .029)
  block(room, wood, .13, 3.36, 1.38, -2.324, 1.675, -.944, .03)
  block(room, molding, .18, .117, 1.42, -2.324, 3.34, -.944, .03)
  star(room, brass, .134, 0, 3.166, -1.56)
  windowView(room)
  plaque(room)
  flat(room, '#104149', 3.32, 2.95, 0, .006, .084)
  for (const side of sides) {
    for (const offset of [1.438, 1.508, 1.578]) flat(room, '#e8bb78', .031, 2.95, side * offset, .009, .084)
    flat(room, soft('#1c0911', .83), 1.51, 1.27, side * 1.56, .012, -.808)
    item(interior, new THREE.PointLight(0xffaf52, 1.05, 2.4, 1.8), side * 1.562, 1.26, -.814)
  }
  flat(room, soft('#1c0911', .92), 4.34, 3.92, 0, .012, 0)
  room.add(bed())
  interior.add(batch(room))
  const linen = item(interior, freshLinen(), 0, .865, .755)
  const light = new THREE.MeshBasicMaterial({ color: '#fff5be' })
  const glints = [[-.73, 1.38], [.74, 1.66], [.44, 1.13]].map(([x, y]) =>
    star(interior, light, .12, x, y, .88))

  pivot.scale.setScalar(1.34)
  let progress = 0
  function update(time: number, delta: number, clean: boolean, reduceMotion: boolean) {
    const target = clean ? 1 : 0
    progress = reduceMotion ? target : THREE.MathUtils.clamp(progress + (clean ? 1 : -1) * delta / .9, 0, 1)
    const settle = THREE.MathUtils.smootherstep(progress, 0, .65)
    const bob = reduceMotion ? 0 : Math.sin(time * .85)
    pivot.position.y = .14 + .045 * bob
    pivot.rotation.set(.25 + .008 * bob, -.415 + .044 * bob + .17 * settle, 0)
    linen.visible = progress > 0
    linen.scale.setScalar(settle)
    linen.position.y = .865 + (1 - settle) * .54
    for (const [i, sparkle] of glints.entries()) {
      const phase = THREE.MathUtils.clamp((progress - .25 - i * .12) * 2, 0, 1)
      sparkle.visible = phase > 0 && phase < 1
      sparkle.rotation.z = phase * 1.13
      sparkle.scale.setScalar(Math.sin(phase * Math.PI))
    }
  }
  update(0, 0, false, true)
  return { group, update }
}
