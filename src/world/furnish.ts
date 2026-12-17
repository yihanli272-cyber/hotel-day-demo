import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Local measurements are in metres. The front of each piece faces +Z.
type Paint = T.MeshStandardMaterial
type Pen = CanvasRenderingContext2D
const pi = Math.PI
const sides = [-1, 1]
const finish = (color: number, roughness = .75, metalness = 0, emissive = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, emissive })
const walnut = finish(0x48221f, .39)
const edge = finish(0x663129, .36)
const brass = finish(0xffc15d, .27, .55, 0x522303)
const bronze = finish(0xb26731, .35, .45, 0x381302)
const ink = finish(0x13233c, .45)
const pine = finish(0x104545)
const velvet = finish(0x227271, .91)
const sea = finish(0x48a7a1)
const red = finish(0xbd3237)
const wine = finish(0x83192b)
const linen = finish(0xfff5df, .95)
const flax = finish(0xe4c4a0)
const stitch = finish(0xf5bc61)
const graphite = finish(0x162131, .32, .22)
const slate = finish(0x40516a, .42, .21)

// All illustrated details are drawn locally and shared across copies.
function painted(w: number, h: number, draw: (c: Pen) => void, glow = 0) {
  let mat: Paint
  return () => {
    if (mat) return mat
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext('2d')!)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    mat = new T.MeshStandardMaterial({ map, roughness: .48 })
    if (glow) {
      mat.emissiveMap = map
      mat.emissive.setHex(0xffffff)
      mat.emissiveIntensity = glow
    }
    return mat
  }
}

const cherry = painted(512, 256, c => {
  c.fillStyle = '#9d4630'
  c.fillRect(0, 0, 512, 256)
  for (let i = -20; i < 340; i++) {
    c.beginPath()
    for (let x = 0; x <= 512; x += 4) {
      const wave = Math.sin(x / 60 + i / 39) * 5 + Math.sin(x / 18 + i / 12)
      c.lineTo(x, .8 * i + wave + Math.sin(i * 67))
    }
    c.strokeStyle = i % 3 ? '#5c160b21' : '#ffa3702b'
    c.lineWidth = i % 7 ? .65 : 2
    c.stroke()
  }
})

function group(parent: T.Group, x: number, y: number, z: number, yaw = 0) {
  const part = new T.Group()
  part.position.set(x, y, z)
  part.rotation.y = yaw
  parent.add(part)
  return part
}

function mesh(parent: T.Group, geo: T.BufferGeometry, mat: Paint, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

function box(g: T.Group, mat: Paint, x: number, y: number, z: number,
  w: number, h: number, d: number, r = .018, n = r > .02 ? 2 : 1) {
  const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, n, r) : new T.BoxGeometry(w, h, d)
  return mesh(g, geo, mat, x, y, z)
}

function turn(g: T.Group, mat: Paint, x: number, y: number, z: number, profile: number[][], res = 24) {
  return mesh(g, new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), res), mat, x, y, z)
}

function disk(g: T.Group, mat: Paint, x: number, y: number, z: number, r: number, h: number, top = r) {
  return mesh(g, new T.CylinderGeometry(top, r, h, 1 + Math.max(15, Math.ceil(92 * r))), mat, x, y, z)
}

function orb(g: T.Group, mat: Paint, x: number, y: number, z: number, r: number) {
  return mesh(g, new T.SphereGeometry(r, 14, 9), mat, x, y, z)
}

function ring(g: T.Group, mat: Paint, x: number, y: number, z: number, r: number, tube: number) {
  return mesh(g, new T.TorusGeometry(r, tube, 5, r < .1 ? 20 : 30), mat, x, y, z)
}

function star(g: T.Group, mat: Paint, x: number, y: number, z: number, r: number) {
  const path = new T.Shape()
  for (let i = 0; i < 16; i++) {
    const a = i * pi / 8
    const d = r * (i % 2 ? .36 : i % 4 ? .77 : 1)
    const u = d * Math.cos(a), v = d * Math.sin(a)
    if (i) path.lineTo(u, v)
    else path.moveTo(u, v)
  }
  path.closePath()
  return mesh(g, new T.ExtrudeGeometry(path, { depth: r * .035, bevelSize: r * .02,
    bevelThickness: r * .015, bevelSegments: 1 }), mat, x, y, z)
}

const silk = painted(512, 128, c => {
  const light = c.createLinearGradient(0, 0, 0, 128)
  light.addColorStop(0, '#ffad49')
  light.addColorStop(.36, '#fff3cb')
  light.addColorStop(.91, '#ffe3a0')
  light.addColorStop(1, '#ffc067')
  c.fillStyle = light
  c.fillRect(0, 0, 512, 128)
  c.fillStyle = '#ad561423'
  for (let i = 0; i < 512; i += 8) c.fillRect(i, 0, 2, 128)
}, 1.1)

function lamp(parent: T.Group, x: number, y: number, z: number, scale = 1) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(scale)
  turn(g, brass, 0, 0, 0, [[0, 0], [.158, 0], [.17, .012], [.17, .025],
    [.156, .034], [.117, .043], [.065, .069], [.042, .101], [.021, .13],
    [.02, .402], [.041, .426], [.041, .456], [.018, .475], [.012, .746], [0, .746]])
  disk(g, pine, 0, .023, 0, .175, .01)
  turn(g, pine, 0, 0, 0, [[.04, .09], [.067, .116], [.078, .152],
    [.077, .188], [.066, .218], [.035, .28], [.03, .325], [.016, .335]])
  for (const h of [.094, .31, .336]) disk(g, brass, 0, h, 0, h < .2 ? .055 : .04, .012)
  disk(g, silk(), 0, .57, 0, .255, .316, .145)
  for (const [h, r] of [[.411, .255], [.432, .249], [.727, .145], [.709, .151]]) {
    ring(g, brass, 0, h, 0, r, .0055).rotation.x = pi / 2
  }
  orb(g, brass, 0, .75, 0, .025)
}

function books(parent: T.Group, x: number, y: number, z: number, count = 3) {
  for (let i = 0; i < count; i++) {
    const g = group(parent, x, y + i * .079, z, [.08, -.17, .045, .19][i % 4])
    const cover = [wine, pine, ink, red][i % 4]
    const w = .428 - i * .027
    box(g, flax, 0, .04, -.008, w - .012, .063, .28, .006, 1)
    for (const h of [.006, .074]) box(g, cover, 0, h, 0, w, .012, .3, .005, 1)
    box(g, cover, 0, .04, .14, w, .079, .035, .017)
    for (const s of sides) {
      box(g, brass, s * (w / 2 - .044), .04, .157, .012, .061, .004, .002, 1)
    }
    box(g, brass, 0, .04, .157, .123, .006, .003, 0)
  }
}

function bell(parent: T.Group, x: number, y: number, z: number) {
  const g = group(parent, x, y, z)
  turn(g, walnut, 0, 0, 0, [[0, 0], [.17, 0], [.179, .012], [.175, .04],
    [.156, .052], [.15, .063], [0, .063]], 44)
  for (const h of [.011, .046]) ring(g, brass, 0, h, 0, h > .04 ? .164 : .177, .005).rotation.x = pi / 2
  turn(g, brass, 0, 0, 0, [[0, .062], [.128, .062], [.151, .077], [.151, .087],
    [.143, .092], [.14, .117], [.128, .147], [.111, .172], [.084, .195],
    [.05, .21], [.022, .215], [.014, .22], [.014, .248], [.046, .251],
    [.049, .264], [.043, .273], [0, .275]], 56)
  disk(g, bronze, 0, .095, 0, .145, .004)
}

const postcard = painted(512, 300, c => {
  c.fillStyle = '#152e62'
  c.fillRect(0, 0, 512, 300)
  for (let i = 0; i < 28; i++) {
    c.beginPath()
    for (let x = 0; x <= 512; x += 2)
      c.lineTo(x, 44 + 26 * Math.sin((x + i) / 46) + i * 1.58 + 4 * Math.sin(x * 5))
    c.strokeStyle = i < 10 ? '#b39aff8c' : '#89ffe7bb'
    c.lineWidth = 4
    c.stroke()
  }
  c.fillStyle = '#fffaee'
  for (let i = 0; i < 90; i++) c.fillRect((i * 311) % 512, (i * i * 127) % 164, i % 3 + 1, 3)
  for (let i = 0; i < 6; i++) {
    c.beginPath()
    c.moveTo(i * 97 - 135, 235)
    c.lineTo(i * 97, 89 + (i * 13) % 36)
    c.lineTo(i * 97 + 145, 235)
    c.fillStyle = '#b5d7ee'
    c.fill()
  }
  c.fillStyle = '#f4f8fc'
  c.fillRect(0, 217, 512, 85)
  c.fillStyle = '#c65338'
  c.fillRect(159, 172, 194, 63)
  c.fillStyle = '#ffc45e'
  for (let x = 173; x < 350; x += 29) c.fillRect(x, 188, 13, 23)
  c.fillStyle = '#a33230'
  c.fillRect(241, 195, 29, 40)
  c.fillStyle = '#fff5d9'
  c.beginPath()
  c.moveTo(140, 178)
  c.lineTo(203, 134)
  c.lineTo(310, 134)
  c.lineTo(371, 178)
  c.fill()
  for (const [x, y] of [[18, 55], [73, 93], [131, 140], [388, 132], [452, 80], [504, 29]]) {
    for (let j = 0; j < 6; j++) {
      const top = y + j * (233 - y) / 7, w = 17 + j * 4
      c.beginPath()
      c.moveTo(x - w, top + 47)
      c.lineTo(x, top)
      c.lineTo(x + w, top + 47)
      c.strokeStyle = '#fff'
      c.lineWidth = 7
      c.fillStyle = '#155060'
      c.fill()
      c.stroke()
    }
  }
}, .14)

const keyTag = painted(128, 192, c => {
  c.fillStyle = '#152745'
  c.fillRect(0, 0, 128, 192)
  c.fillStyle = '#ffe4a0'
  c.font = 'bold 94px Georgia, serif'
  c.textAlign = 'center'
  c.fillText('12', 64, 124)
  c.fillRect(32, 151, 64, 3)
})

function stationery(parent: T.Group, x: number, y: number, z: number) {
  const card = group(parent, x, y, z, -.13)
  box(card, linen, 0, .004, 0, .55, .008, .33, .003)
  mesh(card, new T.PlaneGeometry(.539, .317), postcard(), 0, .009, 0).rotation.x = -pi / 2
  const key = group(parent, x + .58, y, z, -.42)
  box(key, brass, 0, .017, 0, .2, .034, .308, .017)
  box(key, ink, 0, .035, 0, .177, .015, .284, .007)
  mesh(key, new T.PlaneGeometry(.167, .26), keyTag(), 0, .044, 0).rotation.x = -pi / 2
  star(key, brass, 0, .045, -.098, .03).rotation.x = -pi / 2
  ring(key, brass, 0, .017, -.203, .063, .009).rotation.x = pi / 2
  box(key, brass, .17, .009, -.212, .236, .018, .033, .008)
  for (const t of [.231, .272]) box(key, brass, t, .009, -.188, .026, .018, .054, .006)
}

const screens = ['Reservations', 'Channel Manager', 'Performance'].map((heading, mode) =>
  painted(640, 368, c => {
    c.fillStyle = '#101f43'
    c.fillRect(0, 0, 640, 368)
    c.fillStyle = '#19438a'
    c.fillRect(0, 0, 640, 74)
    c.fillStyle = '#f4faff'
    c.font = 'bold 30px Arial'
    c.fillText(heading, 34, 48)
    c.fillStyle = '#9fc6ff'
    c.font = 'bold 22px Arial'
    c.fillText('Smart Order', 470, 47)
    if (mode === 1) {
      for (let i = 0; i < 3; i++) {
        const y = i * 83 + 137
        c.strokeStyle = '#388bff'
        c.lineWidth = 6
        c.beginPath()
        c.moveTo(178, 220)
        c.bezierCurveTo(300, 220, 300, y, 412, y)
        c.stroke()
        c.fillStyle = '#1a3977'
        c.beginPath()
        c.roundRect(400, y - 28, 185, 56, 16)
        c.fill()
        c.fillStyle = '#76dcd7'
        c.beginPath()
        c.arc(433, y, 11, 0, 2 * pi)
        c.fill()
        c.fillStyle = '#99bffe'
        c.fillRect(465, y - 4, 87, 8)
      }
      c.fillStyle = '#2183ff'
      c.beginPath()
      c.arc(155, 220, 72, 0, 2 * pi)
      c.fill()
      c.fillStyle = 'white'
      c.font = 'bold 32px Arial'
      c.fillText('PMS', 119, 232)
      return
    }
    for (let i = 0; i < 6; i++) {
      c.fillStyle = '#234377'
      c.fillRect(28, 110 + i * 42, 584, 3)
    }
    if (mode === 2) {
      for (const [i, value] of [80, 63, 112, 155, 148, 82, 138, 176, 124, 101, 149, 184].entries()) {
        c.fillStyle = i % 3 === 0 ? '#74dedf' : '#287ef1'
        c.beginPath()
        c.roundRect(41 + 47 * i, 320 - value, 35, value, 6)
        c.fill()
      }
    } else {
      for (let i = 0; i < 5; i++) {
        c.fillStyle = '#7ca0cb'
        c.fillRect(39, 128 + i * 42, 62, 7)
        c.fillStyle = ['#4688fe', '#6bced4', '#e0ad5b'][i % 3]
        c.beginPath()
        c.roundRect(130 + (i * 122) % 270, 118 + i * 42, i % 2 ? 195 : 124, 25, 8)
        c.fill()
      }
    }
  }, .5))

const keys = painted(800, 200, c => {
  c.fillStyle = '#3b465d'
  c.fillRect(0, 0, 800, 200)
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 16; col++) {
      const space = row === 4 && col === 5
      c.beginPath()
      c.roundRect(col * 50 + 3, row * 40 + 3, space ? 294 : 44, 34, 5)
      c.fillStyle = '#101b2d'
      c.fill()
      if (space) col += 5
      else {
        c.fillStyle = '#8f9fbb'
        c.fillRect(col * 50 + 16, row * 40 + 13, 8, 7)
      }
    }
  }
})
function terminal(parent: T.Group, mode: number, x: number, y: number, z: number, yaw = 0) {
  const g = group(parent, x, y, z, yaw)
  const desktop = mode === 0
  const h = desktop ? .14 : .025
  if (desktop) {
    box(g, graphite, 0, .019, -.074, .39, .038, .245)
    box(g, slate, 0, .12, -.128, .133, .22, .051)
    box(g, slate, 0, .018, .257, .72, .036, .194)
  } else {
    box(g, slate, 0, .016, 0, .808, .031, .491, .015)
    box(g, graphite, 0, .032, .144, .224, .005, .136, .002)
  }
  const panel = group(g, 0, h, desktop ? -.059 : -.229)
  panel.rotation.x = desktop ? -.1 : -.218
  box(panel, graphite, 0, .252, 0, .808, .505, .039, .019, 3)
  mesh(panel, new T.PlaneGeometry(.756, .438), screens[mode](), 0, .259, .02)
  const keyZ = desktop ? .257 : -.087
  box(g, graphite, 0, desktop ? .038 : .033, keyZ, .687, .008, .18, .003, 1)
  mesh(g, new T.PlaneGeometry(.677, .176), keys(), 0, desktop ? .043 : .038, keyZ).rotation.x = -pi / 2
}

function blotter(g: T.Group, w: number, top: number) {
  box(g, pine, 0, top + .008, 0, w, .016, .787, .008)
  for (const s of sides) {
    box(g, brass, 0, top + .016, s * .368, w - .055, .002, .005, 0)
    box(g, brass, s * (w / 2 - .028), top + .016, 0, .005, .002, .736, 0)
  }
}

export function reception() {
  const g = new T.Group()
  g.name = 'Concierge'
  box(g, walnut, 0, .476, 0, 4.36, .95, .894, .068, 3)
  box(g, cherry(), 0, .071, 0, 4.45, .142, .969, .042)
  box(g, brass, 0, .144, 0, 4.421, .018, .944, .009)
  // Individually rounded reeds catch light as the camera passes the counter.
  const reed = new T.CylinderGeometry(.054, .054, .776, 10, 1, true, -pi / 2, pi)
  reed.scale(1, 1, .78)
  for (let i = -18; i <= 18; i++) mesh(g, reed, cherry(), i * .114, .54, .444)
  box(g, edge, 0, .93, 0, 4.445, .089, .974, .037)
  box(g, brass, 0, .978, 0, 4.49, .029, 1.011, .014)
  box(g, cherry(), 0, 1.043, 0, 4.6, .114, 1.15, .048, 4)
  disk(g, brass, 0, .536, .49, .318, .037).rotation.x = pi / 2
  disk(g, pine, 0, .536, .515, .298, .025).rotation.x = pi / 2
  ring(g, brass, 0, .536, .53, .266, .005)
  star(g, brass, 0, .536, .529, .205)
  blotter(g, 2.994, 1.1)
  lamp(g, -1.84, 1.1, -.037, 1.22)
  terminal(g, 0, -.875, 1.117, -.103, .245)
  stationery(g, -.045, 1.117, .035)
  bell(g, 1.226, 1.117, .148)
  books(g, 1.863, 1.1, -.022, 4)
  return g
}

const atlas = painted(768, 384, c => {
  c.fillStyle = '#143963'
  c.fillRect(0, 0, 768, 384)
  c.fillStyle = '#438885'
  c.strokeStyle = '#efb36b'
  c.lineWidth = 2
  for (const land of [
    [32, 66, 118, 47, 136, 65, 199, 57, 259, 92, 227, 110, 197, 143, 171, 149,
      203, 189, 154, 159, 118, 140, 116, 100, 78, 72, 50, 90],
    [210, 175, 265, 184, 286, 224, 256, 271, 227, 316, 218, 249, 191, 206],
    [247, 48, 294, 21, 335, 42, 275, 83],
    [352, 136, 374, 105, 410, 84, 405, 59, 476, 76, 546, 46, 694, 64, 745, 80,
      695, 100, 631, 136, 594, 171, 611, 202, 552, 157, 530, 195, 509, 156,
      467, 183, 434, 143, 413, 151, 399, 114],
    [341, 171, 365, 136, 436, 147, 452, 187, 484, 184, 451, 225, 445, 251,
      407, 267, 395, 206, 350, 203],
    [622, 234, 652, 210, 664, 230, 689, 222, 702, 259, 685, 275, 662, 251, 627, 267]
  ]) {
    c.beginPath()
    for (let i = 0; i < land.length; i += 2) c.lineTo(land[i], land[i + 1])
    c.closePath()
    c.fill()
    c.stroke()
  }
  c.fillStyle = '#ffda927a'
  for (let i = 0; i < 768; i += 48) c.fillRect(i, 0, 1.4, 384)
  for (let j = 0; j < 384; j += 48) c.fillRect(0, j, 768, 1.4)
}, .08)

function globe(parent: T.Group, x: number, y: number, z: number) {
  const g = group(parent, x, y, z)
  turn(g, brass, 0, 0, 0, [[0, 0], [.137, 0], [.142, .015], [.127, .029],
    [.052, .046], [.022, .072], [.022, .143], [0, .143]])
  const axis = group(g, 0, .39, 0, -.52)
  axis.rotation.z = -.411
  disk(axis, brass, 0, 0, 0, .015, .54)
  ring(axis, brass, 0, 0, 0, .255, .012)
  mesh(axis, new T.SphereGeometry(.225, 32, 20), atlas()).rotation.y = -1.94
}

function writingDesk(mode: 1 | 2) {
  const g = new T.Group()
  const variant = mode === 1 ? 1 : -1
  g.name = variant === 1 ? 'Channel desk' : 'Manager’s desk'
  for (const x of [-1.119, 1.119]) {
    for (const z of [-.364, .364]) {
      turn(g, edge, x, 0, z, [[0, 0], [.048, 0], [.071, .063], [.054, .103],
        [.048, .145], [.076, .399], [.067, .486], [.091, .511], [.096, .594], [0, .594]], 20)
      for (const h of [.039, .49]) disk(g, brass, x, h, z, h > .1 ? .081 : .064, .025)
    }
  }
  box(g, walnut, 0, .635, 0, 2.457, .214, .89, .038)
  for (let i = -1; i <= 1; i++) {
    const x = .795 * i
    box(g, cherry(), x, .63, .441, .768, .18, .058)
    box(g, edge, x, .63, .47, .709, .123, .01, .005)
    disk(g, brass, x, .63, .482, .028, .023).rotation.x = pi / 2
    orb(g, brass, x, .63, .5, .038).scale.z = .64
  }
  box(g, brass, 0, .738, 0, 2.542, .022, .977, .01)
  box(g, cherry(), 0, .789, 0, 2.6, .087, 1.05, .036)
  blotter(g, 1.369, .8325)
  terminal(g, mode, 0, .849, .044, -.083 * variant)
  lamp(g, -.981 * variant, .8325, -.059, .985)
  if (mode === 1) globe(g, .962, .8325, -.055)
  else books(g, -.969, .8325, -.057, 4)
  // Fountain pen and cap
  const pen = group(g, .542, .865, .081, -.26)
  disk(pen, ink, 0, 0, 0, .016, .365).rotation.x = pi / 2
  for (const z of [-.178, -.047, .179]) disk(pen, brass, 0, 0, z, .017, .016).rotation.x = pi / 2
  return g
}

export const channels = () => writingDesk(1)
export const office = () => writingDesk(2)

// Inflate a stitched rectangle. Pinch the corners and leave shallow puckers
// along the seams so that the cushions hold their shape in profile too.
function pillow(g: T.Group, mat: Paint, x: number, y: number, z: number,
  w: number, h: number, d: number, embroidered = false) {
  const part = group(g, x, y, z)
  const geo = new T.BoxGeometry(2, 2, 2, 12, 12, 6)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i)
    const s = Math.pow(a ** 6 + b ** 6 + c ** 6, -1 / 6)
    const edge = Math.max(Math.abs(a), Math.abs(b))
    const puff = 1 - .18 * (a * a + b * b) + .055 * edge ** 3 * Math.sin(12 * a - 17 * b)
    p.setXYZ(i, a * w * .5 * s * (.961 + .092 * b ** 2),
      b * h * .5 * s * (.956 + .096 * a ** 2), c * d * .5 * s * puff)
  }
  geo.computeVertexNormals()
  mesh(part, geo, mat)
  if (embroidered) {
    const radius = Math.min(w, h) * .289
    const badge = star(part, stitch, 0, 0, d * .502, radius)
    const positions = badge.geometry.attributes.position
    for (let j = 0; j < positions.count; j++) {
      const u = 2 * positions.getX(j) / w, v = 2 * positions.getY(j) / h
      positions.setZ(j, positions.getZ(j) - d * .089 * (u * u + v * v))
    }
    badge.geometry.computeVertexNormals()
  }
  return part
}

const jacquard = painted(1024, 256, c => {
  c.fillStyle = '#b63039'
  c.fillRect(0, 0, 1024, 256)
  for (let i = 0; i < 256; i += 3) {
    c.fillStyle = '#7e142035'
    c.fillRect(0, i, 1024, 1)
  }
  for (const j of [22, 218]) {
    c.fillStyle = '#73172a'
    c.fillRect(0, j, 1024, 16)
    c.fillStyle = '#ffba63'
    c.fillRect(0, j - 6, 1024, 3)
    c.fillRect(0, j + 18, 1024, 3)
    for (let k = 0; k < 1024; k += 16) {
      c.save()
      c.translate(k + 8, j + 8)
      c.rotate(pi / 4)
      c.fillRect(-4, -4, 8, 8)
      c.restore()
    }
  }
  c.fillStyle = '#ffd293'
  for (let k = 0; k < 1024; k += 128) {
    c.beginPath()
    for (let i = 0; i < 16; i++) {
      const a = i * pi / 8, r = i % 2 ? 19 : i % 4 ? 40 : 55
      c.lineTo(k + 64 + r * Math.cos(a), 128 + r * Math.sin(a))
    }
    c.fill()
    c.fillRect(k - 4, 124, 8, 8)
  }
})

function arch(g: T.Group, mat: Paint, w: number, h: number, z: number, thick: number) {
  const outline = new T.Shape()
  outline.moveTo(-w, .2)
  outline.lineTo(w, .2)
  outline.lineTo(w, h - .397)
  outline.bezierCurveTo(w, h - .118, w * .5, h, 0, h)
  outline.bezierCurveTo(-w * .5, h, -w, h - .118, -w, h - .397)
  outline.closePath()
  mesh(g, new T.ExtrudeGeometry(outline, { depth: thick, bevelThickness: .021,
    bevelSize: .025, bevelSegments: 3, curveSegments: 12 }), mat, 0, 0, z)
}

function nightstand(parent: T.Group, s: number) {
  const g = group(parent, s * 1.562, 0, -.776)
  box(g, walnut, 0, .077, 0, .534, .154, .512, .03)
  box(g, cherry(), 0, .38, 0, .599, .576, .595, .04)
  for (const y of [.244, .512]) {
    box(g, edge, 0, y, .296, .533, .246, .042, .02)
    box(g, cherry(), 0, y, .317, .48, .208, .028, .014)
    disk(g, brass, 0, y, .337, .045, .016).rotation.x = pi / 2
    orb(g, brass, 0, y, .36, .035)
  }
  box(g, brass, 0, .672, 0, .639, .022, .63, .011)
  box(g, cherry(), 0, .71, 0, .675, .062, .665, .029)
  lamp(g, 0, .741, -.035, .948)
}

// The quilt, turned-back sheet and woven runner use a common drape.
// The runner follows the duvet all the way over the sides.
function cover(parent: T.Group, mat: Paint, z: number, length: number,
  centerY: number, thickness: number, width: number) {
  const geo = new T.BoxGeometry(2, 2, 2, 32, 4, length > 1 ? 16 : 8)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i), t = p.getZ(i)
    const station = z + length * t / 2
    const gather = Math.sin(station * 22 + u * 9) + .41 * Math.sin(station * 43 - u * 17)
    const hem = Math.max(0, (Math.abs(u) - .796) / .204)
    const drape = 1 - Math.cos(hem * pi / 2)
    const edge = (1 - .22 * v ** 2 * t ** 6)
    const roll = Math.sign(u) * (.796 + .161 * Math.sin(hem * pi / 2))
    const x = width / 2 * (hem ? roll : u)
    const y = centerY + v * thickness * .5 * edge - (.33 + .47 * (centerY - .68)) * drape
    const puff = .011 * Math.cos(u * 19 + station * 1.3) + .007 * gather
    p.setXYZ(i, x + Math.sign(u) * hem * (.014 * gather + .033 * v),
      y + puff + .009 * Math.sin(4 * u + 12 * station),
      station + .009 * Math.sin(9 * u + z) - .027 * t ** 7 * v ** 2)
  }
  geo.computeVertexNormals()
  mesh(parent, geo, mat)
}

export function bed() {
  const g = new T.Group()
  g.name = 'Pine suite'
  box(g, walnut, 0, .154, .027, 1.991, .308, 2.248, .067)
  box(g, cherry(), 0, .265, .026, 2.158, .211, 2.388, .067, 3)
  box(g, brass, 0, .348, .026, 2.16, .026, 2.389, .013)
  box(g, flax, 0, .473, .029, 2.099, .251, 2.342, .102, 3)
  box(g, linen, 0, .534, .03, 2.105, .221, 2.359, .103, 3)
  arch(g, cherry(), 1.173, 1.662, -1.253, .11)
  arch(g, brass, 1.114, 1.603, -1.138, .024)
  arch(g, pine, 1.09, 1.579, -1.107, .045)
  arch(g, velvet, 1.047, 1.534, -1.061, .048)
  star(g, brass, 0, 1.37, -.993, .124)
  for (const s of sides) {
    nightstand(g, s)
    for (let i = 0; i < 4; i++) {
      orb(g, pine, s * (.26 + i * .206), 1.303 - .014 * i ** 2, -.989, .024).scale.z = .552
    }
    const back = pillow(g, linen, .507 * s, .908, -.727, 1.016, .616, .348)
    back.rotation.set(-.425, -.082 * s, .047 * s)
    const front = pillow(g, wine, .402 * s, .906, -.441, .504, .478, .233, true)
    front.rotation.set(-.273, -.104 * s, -.139 * s)
  }
  cover(g, linen, .458, 1.56, .68, .192, 2.408)
  cover(g, flax, -.119, .344, .787, .112, 2.467)
  cover(g, linen, -.143, .294, .813, .116, 2.488)
  cover(g, jacquard(), .77, .573, .82, .093, 2.521)
  return g
}

export function lounge() {
  const g = new T.Group()
  g.name = 'Fireside sofa'
  for (const x of [-1.092, 1.092]) {
    for (const z of [-.331, .331]) {
      disk(g, walnut, x, .099, z, .062, .198, .086)
      disk(g, brass, x, .028, z, .064, .056, .07)
    }
  }
  box(g, walnut, 0, .179, 0, 2.526, .097, .841, .045)
  box(g, brass, 0, .215, 0, 2.53, .023, .85, .011)
  box(g, pine, 0, .327, 0, 2.628, .224, .963, .105, 3)
  box(g, pine, 0, .719, -.341, 2.532, .866, .297, .146, 4).rotation.x = -.044
  for (const s of sides) {
    box(g, velvet, 1.178 * s, .566, 0, .34, .539, .974, .166, 4)
    box(g, velvet, .506 * s, .503, .103, 1.004, .206, .79, .097, 3)
    const back = pillow(g, velvet, s * .531, .832, -.133, 1.103, .659, .307)
    back.rotation.x = -.167
    const cushion = pillow(g, red, s * .761, .784, .119, .502, .476, .197, true)
    cushion.rotation.set(-.26, -.381 * s, -.245 * s)
    for (const x of [.289, .734]) orb(g, pine, s * x, .93, -.005, .023).scale.z = .48
  }
  const lumbar = pillow(g, sea, 0, .714, .16, .658, .301, .201)
  lumbar.rotation.x = -.19
  return g
}
