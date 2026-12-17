import * as T from 'three'
import { item, mesh, paint, soft } from './craft'

const { PI, cos, sin } = Math
const { smoothstep, clamp } = T.MathUtils

// A full dial texture is shared by both leaves so the numeral meets at the hinge.
function dial(digit: 0 | 1) {
  const map = paint(512, 512, context => {
    // Diffuse shading along the rounded edge and on either side of the axle.
    const coating = context.createLinearGradient(0, 0, 0, 512)
    coating.addColorStop(0, digit ? '#3177ea' : '#8ce7cb')
    coating.addColorStop(.47, digit ? '#0c52c8' : '#60d9b9')
    coating.addColorStop(.5, digit ? '#103779' : '#359d93')
    coating.addColorStop(.55, digit ? '#115ed6' : '#6be8c9')
    coating.addColorStop(1, digit ? '#114bb5' : '#58c7af')
    context.fillStyle = coating
    context.fillRect(0, 0, 512, 512)
    context.fillStyle = digit ? '#f4faff' : '#092750'
    context.font = '800 390px Inter, Arial, sans-serif'
    const text = String(digit)
    const metrics = context.measureText(text)
    const centerX = 256 + (metrics.actualBoundingBoxLeft - metrics.actualBoundingBoxRight) / 2
    const centerY = 256 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
    context.shadowBlur = 6
    context.shadowOffsetY = 3
    context.shadowColor = digit ? '#062f6999' : '#edfffc88'
    context.fillText(text, centerX, centerY)
  })
  return new T.MeshStandardMaterial({
    map, roughness: .48, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .14,
  })
}

function leafGeometry(top: boolean) {
  const shape = new T.Shape()
  shape.moveTo(-1.04, .045)
  shape.lineTo(1.04, .045)
  shape.lineTo(1.04, .82)
  shape.quadraticCurveTo(1.04, 1.04, .82, 1.04)
  shape.lineTo(-.82, 1.04)
  shape.quadraticCurveTo(-1.04, 1.04, -1.04, .82)
  shape.closePath()

  const geometry = new T.ExtrudeGeometry(shape, {
    depth: .024, bevelSize: .024, bevelThickness: .022, bevelSegments: 3,
  })
  if (!top) geometry.rotateZ(PI)
  const { uv, position } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .5 + position.getX(i) / 2.13, .5 + position.getY(i) / 2.13)
  }
  return geometry
}

function casing(width: number, radius: number, depth: number) {
  const half = width / 2
  const edge = half - radius
  const path = new T.Shape()
  path.moveTo(-edge, -half)
  path.lineTo(edge, -half)
  path.quadraticCurveTo(half, -half, half, -edge)
  path.lineTo(half, edge)
  path.quadraticCurveTo(half, half, edge, half)
  path.lineTo(-edge, half)
  path.quadraticCurveTo(-half, half, -half, edge)
  path.lineTo(-half, -edge)
  path.quadraticCurveTo(-half, -half, -edge, -half)
  return new T.ExtrudeGeometry(path, {
    depth, bevelSize: .035, bevelThickness: .035, bevelSegments: 4,
  }).center()
}

// Outline of the local Smart Order symbol, in the coordinate system of mark.svg.
function brandMark() {
  const outline = new T.Shape()
  outline.moveTo(118.2, 47.45)
  outline.bezierCurveTo(109.4, 16.6, 73.3, 8.2, 50.9, 30.5)
  outline.lineTo(33.93, 47.48)
  outline.bezierCurveTo(23.94, 57.47, 38.96, 72.48, 48.95, 62.49)
  outline.lineTo(66.1, 45.34)
  outline.bezierCurveTo(83.92, 27.96, 111.24, 54.61, 93.74, 71.92)
  outline.lineTo(90.09, 75.57)
  outline.lineTo(72.47, 57.95)
  outline.quadraticCurveTo(69.23, 54.71, 65.99, 57.95)
  outline.lineTo(57.45, 66.49)
  outline.quadraticCurveTo(54.21, 69.73, 57.45, 72.97)
  outline.lineTo(86.85, 102.37)
  outline.quadraticCurveTo(90.09, 105.61, 93.33, 102.37)
  outline.lineTo(135.85, 59.86)
  outline.bezierCurveTo(145.84, 49.87, 130.82, 34.84, 120.83, 44.83)
  outline.closePath()
  return new T.ExtrudeGeometry(outline, {
    depth: 8, bevelSize: 1.3, bevelThickness: 1.3, bevelSegments: 4,
  }).center().scale(.018, .018, .018).rotateX(PI)
}

function connection(parent: T.Group, side: number) {
  const route = new T.CubicBezierCurve3(
    new T.Vector3(side * .16, 1.94, -.52),
    new T.Vector3(side * .83, 1.26, -.48),
    new T.Vector3(side * 3.36, 1.74, -.54),
    new T.Vector3(side * 3.33, -.06, -.29),
  )
  const neon = new T.MeshBasicMaterial({ color: 0x91fff7, toneMapped: false })
  const wire = new T.TubeGeometry(route, 48, .021, 6, false)
  mesh(parent, wire, neon, 0, 0, 0)
  const filaments = new T.MeshBasicMaterial({
    color: 0x58baff, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
  })
  for (const offset of [-.095, .095]) {
    mesh(parent, wire, filaments, offset, Math.abs(side) * offset, -.035)
  }
  const head = mesh(parent, new T.SphereGeometry(.065, 12, 10), neon, 0, 0, 0)
  const halo = mesh(head, new T.PlaneGeometry(.8, .8), soft('#68fafa', .94, true), 0, 0, 0)

  return (amount: number, time: number, still: boolean) => {
    wire.setDrawRange(0, Math.floor(amount * 48) * 36)
    const pulse = still ? 1 : amount < 1 ? amount : (time * .52) % 1
    head.visible = amount > 0 && pulse < .95
    if (head.visible) route.getPointAt(pulse, head.position)
    filaments.opacity = amount * .55
    halo.scale.setScalar(.85 + pulse * .5)
  }
}

export function createChannels() {
  const group = new T.Group()
  const navy = new T.MeshStandardMaterial({ color: 0x0a234b, roughness: .32, metalness: .34 })
  const rim = new T.MeshStandardMaterial({ color: 0x98c5ef, roughness: .22, metalness: .68 })
  const axle = new T.MeshStandardMaterial({ color: 0xc5def8, roughness: .21, metalness: .8 })
  const white = new T.MeshStandardMaterial({
    color: 0xf4fcff, roughness: .32, emissive: 0x9dcaff, emissiveIntensity: .44,
  })
  const mark = mesh(group, brandMark(), white, 0, 2.22, .04)
  mesh(mark, new T.PlaneGeometry(4, 3.5), soft('#449fff', .41, true), 0, 0, -.24)

  const top = leafGeometry(true)
  const bottom = leafGeometry(false)
  const blue = dial(1)
  const mint = dial(0)
  const caseGeometry = casing(2.36, .32, .33)
  const edgeGeometry = casing(2.34, .31, .048)
  const wellGeometry = casing(2.23, .26, .06)
  const hingeGeometry = new T.CylinderGeometry(.071, .071, .225, 20).rotateZ(PI / 2)
  const capGeometry = new T.CylinderGeometry(.083, .083, .026, 20).rotateZ(PI / 2)

  const counters = [-1, 0, 1].map(side => {
    const body = item(group, new T.Group(), side * 3.33, -1.08, side ? -.24 : .01)
    mesh(body, caseGeometry, navy, 0, 0, -.08)
    mesh(body, edgeGeometry, rim, 0, 0, .083)
    mesh(body, wellGeometry, navy, 0, 0, .119)
    for (const edge of [-1, 1]) {
      mesh(body, hingeGeometry, axle, edge * 1.12, 0, .256)
      mesh(body, capGeometry, navy, edge * 1.019, 0, .256)
    }

    // Expose the mint top and cover the blue bottom with the same physical flap.
    mesh(body, top, mint, 0, 0, .169)
    mesh(body, bottom, blue, 0, 0, .169)
    const flap = item(body, new T.Group(), 0, 0, .272)
    mesh(flap, top, blue, 0, 0, .022)
    mesh(flap, bottom, mint, 0, 0, -.022).rotation.x = PI
    return { body, flap, side, drawLink: connection(group, side) }
  })

  let progress = 0
  function update(time: number, delta: number, synced: boolean, reduceMotion: boolean) {
    const t = reduceMotion ? 0 : time
    progress = reduceMotion ? Number(synced) : clamp(progress + (synced ? delta : -delta) * 1.06, 0, 1)
    const joined = smoothstep(progress, 0, .38)
    mark.visible = joined > 0
    mark.scale.setScalar(joined)
    mark.position.y = 2.22 + .04 * sin(1.7 * t) - (1 - joined) * .38
    mark.rotation.y = .18 * sin(t * 1.2) + (1 - joined) * .85
    for (const { body, flap, side, drawLink } of counters) {
      const shift = Math.abs(side) * .08
      drawLink(smoothstep(progress, .14, .52 + shift), t, reduceMotion)
      const fold = smoothstep(progress, .42 + shift, .92 + shift)
      flap.rotation.x = fold * PI
      body.rotation.x = .105 + .11 * sin(fold * PI)
      body.rotation.y = -.108 * side + .026 * sin(t * 1.45 + side)
      body.rotation.z = -.038 * side * (1 - joined)
      body.position.y = -1.08 + (1 - joined) * (side ? .52 : .94) + .052 * sin(t * 1.65 + side)
    }
  }
  return { group, update }
}
