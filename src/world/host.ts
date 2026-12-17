import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Point = [number, number, number]
const { sin, cos, PI, abs, pow, exp } = Math
const signedPow = (v: number, exponent: number) => Math.sign(v) * pow(abs(v), exponent)

// A fine, deterministic nap for the wool uniform and sculpted hair.
function felt() {
  const size = 128
  const pixels = new Uint8Array(size * size * 4)
  let seed = 245
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (1664525 * seed + 1013904223) >>> 0
    const v = 216 + (seed >>> 27)
    pixels.set([v, v, v, 255], i)
  }
  const texture = new T.DataTexture(pixels, size, size)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(3, 2)
  texture.needsUpdate = true
  return texture
}

export function createHost() {
  const group = new T.Group()
  group.name = 'Hotel host'
  const nap = felt()
  const wool = new T.MeshStandardMaterial({ vertexColors: true, roughness: .91, map: nap })
  const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: .76 })
  const brass = new T.MeshStandardMaterial({
    vertexColors: true, metalness: .42, roughness: .23, emissive: 0x72360a, emissiveIntensity: .45,
  })
  const enamel = new T.MeshStandardMaterial({ vertexColors: true, roughness: .22 })
  const shine = new T.MeshBasicMaterial({ vertexColors: true })
  const navy = 0x12325a, blue = 0x1767c4, pale = 0xbcf3ff, gold = 0xffc15e
  const hair = 0x42242a, peach = 0xffae80

  function joint(parent: T.Group, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  const torso = joint(group)
  const headPivot = joint(torso, 0, 1.04)
  const head = joint(headPivot, 0, -1.04)
  const eyes = joint(head, 0, 1.161)

  // Bake local transforms and colours per joint, then draw each finish once.
  const parts = new Map<T.Group, Map<T.Material, T.BufferGeometry[]>>()
  function part(parent: T.Group, g: T.BufferGeometry, tint: number, material: T.Material) {
    if (!parts.has(parent)) parts.set(parent, new Map())
    const finishes = parts.get(parent)!
    if (!finishes.has(material)) finishes.set(material, [])
    if (!g.hasAttribute('color')) {
      const rgb = new T.Color(tint)
      const values = new Float32Array(g.attributes.position.count * 3)
      for (let i = 0; i < values.length; i += 3) rgb.toArray(values, i)
      g.setAttribute('color', new T.BufferAttribute(values, 3))
    }
    if (!g.index) g.setIndex(Array.from({length:g.attributes.position.count},(_,i) => i))
    finishes.get(material)!.push(g)
    return g
  }
  function ball(parent: T.Group, tint: number, at: Point, radii: Point, mat: T.Material, spin = 0, n = 16) {
    const g = new T.SphereGeometry(1, n, Math.round(n * .65))
    return part(parent, g.scale(...radii).rotateZ(spin).translate(...at), tint, mat)
  }
  function piping(parent: T.Group, tint: number, radius: number, path: Point[], mat: T.Material, closed = false, segments = 18) {
    const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)), closed)
    return part(parent, new T.TubeGeometry(curve, segments, radius, 7, closed), tint, mat)
  }
  function ring(parent: T.Group, tint: number, x: number, y: number, rx: number, rz: number, width: number, mat: T.Material) {
    const g = new T.TorusGeometry(rx, width, 7, 32)
    part(parent, g.rotateX(PI / 2).scale(1, 1, rz / rx).translate(x, y, 0), tint, mat)
  }

  // Slightly flattened face with round cheeks. The same surface equation
  // positions the embroidered smile and freckles just above the skin.
  const centerY = 1.245
  function surface(x: number, y: number) {
    const v = signedPow((y - centerY) / .297, 1 / .84)
    const u = x / (.344 * (1 - .07 * v))
    return .324 * (1 - .04 * v) * pow(Math.max(0, 1 - u*u - v*v), .4)
  }
  const face = new T.SphereGeometry(1, 64, 44)
  const vertices = face.attributes.position
  const dyes = new Float32Array(vertices.count * 3)
  const rose = new T.Color(0xf25643)
  for (let i = 0; i < vertices.count; i++) {
    const v = vertices.getY(i)
    const x = vertices.getX(i) * .344 * (1 - .07 * v)
    const y = centerY + signedPow(v, .84) * .297
    const z = signedPow(vertices.getZ(i), .8) * .324 * (1 - .04 * v)
    vertices.setXYZ(i, x, y, z)
    const blush = z <= 0 ? 0 : .87 * exp(-(((abs(x) - .202) / .082) ** 2 + ((y - 1.127) / .061) ** 2))
    new T.Color(peach).lerp(rose, blush).multiplyScalar(1 - .17 * abs(v)).toArray(dyes, i * 3)
  }
  face.setAttribute('color', new T.BufferAttribute(dyes, 3))
  face.computeVertexNormals()
  part(head, face, peach, skin)
  ball(head, 0xf7835f, [0, 1.126, .321], [.046, .035, .041], skin, 0, 24)
  const smile: Point[] = []
  for (let i = -4; i <= 4; i++) {
    const x = i * .015, y = 1.064 + i * i * .00093
    smile.push([x, y, surface(x,y) + .001])
  }
  piping(head, 0x63242a, .005, smile, skin)

  // Curve the hairline from the forehead past the ears and into the nape.
  // Roll the edge inward for a soft silhouette against the face.
  const cap = new T.SphereGeometry(1, 64, 28)
  const capPos = cap.attributes.position
  for (let i = 0; i < capPos.count; i++) {
    const az = Math.atan2(capPos.getX(i), capPos.getZ(i))
    const t = Math.acos(capPos.getY(i)) / PI
    const end = 1.30 + .08 * (1 - cos(az))
      + .32 * T.MathUtils.smoothstep(abs(az), .66, 1.42)
      + .69 * T.MathUtils.smoothstep(abs(az), 1.40, 2.13)
    const fold = Math.max(0, (t - .86) / .14)
    const theta = Math.min(t / .86, 1) * end + .042 * sin(fold * PI)
    const r = sin(theta) * (1 - .31 * fold * fold + .008 * cos(az * 8 + theta))
    capPos.setXYZ(i, .378 * sin(az) * r, 1.245 + .36 * cos(theta), .361 * cos(az) * r - .015)
  }
  cap.computeVertexNormals()
  part(head, cap, hair, wool)
  ball(head, hair, [-.036, 1.596, -.114], [.187, .152, .168], wool, -.1, 32)
  ball(head, 0x4c292b, [-.042, 1.605, -.133], [.161, .143, .16], wool, -.24, 28)
  const tie = new T.TorusGeometry(.165, .008, 8, 40)
  part(head, tie.rotateX(1.59).rotateZ(-.08).translate(-.034, 1.512, -.124), gold, brass)
  for (const left of [true, false]) {
    const lock = new T.SphereGeometry(1, 36, 22)
    const p = lock.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), w = p.getZ(i)
      const x = left ? -.123 + .231 * u : .212 + .146 * u
      const y = left ? 1.394 + .091*u + v*.111 : 1.411 - .124*u + v*.109
      const z = left ? .296 - .212*(x/.35)**2 + w*.101 : .269 - .168*(x/.35)**2 + w*.114
      p.setXYZ(i,x,y,z)
    }
    lock.computeVertexNormals()
    part(head, lock, left ? 0x44252a : 0x49282a, wool)
  }

  for (const side of [-1, 1]) {
    ball(head, hair, [side * .311, 1.292, .015], [.060, .144, .115], wool, side * .16, 20)
    ball(head, peach, [side * .335, 1.164, .01], [.055, .062, .045], skin)
    ball(head, gold, [side * .356, 1.107, .042], [.024, .025, .024], brass)
    ball(head, 0xfff3c8, [side * .355, 1.118, .061], [.006, .006, .005], shine, 0, 8)
    for (const [dx, y, size] of [[.19,1.134,.0045],[.218,1.115,.004],[.237,1.141,.005],[.205,1.105,.003]]) {
      const x = dx * side
      ball(head, 0xae4433, [x, y, surface(x,y) + .001], [size, size, size], skin, 0, 8)
    }
    const x = side * .128, z = surface(x, 1.161)
    ball(eyes, 0x190f1a, [x, 0, z], [.0265, .033, .020], enamel, 0, 20)
    ball(eyes, 0xfffcf4, [x - .008, .013, z + .017], [.0067,.008,.005], shine, 0, 10)
    ball(eyes, 0xfff2d5, [x + .01, -.006, z + .019], [.0028,.003,.002], shine, 0, 8)
    const rim = new T.TorusGeometry(.123, .0078, 8, 48)
    const angle = side * .34
    part(head, rim.rotateY(angle).translate(side * .144, 1.164, .348), gold, brass)
    const glint = new T.TorusGeometry(.121, .0029, 5, 24, 1.27)
    part(head, glint.rotateZ(1.24).translate(0,0,.007).rotateY(angle).translate(side * .144, 1.164, .348), 0xfff6ce, shine)
    piping(head, gold, .005, [
      [side * .258, 1.18, .309], [side * .304, 1.202, .223],
      [side * .358, 1.229, .066], [side * .347, 1.203, -.01],
    ], brass)
  }
  piping(head, gold, .006, [[-.029,1.18,.388],[0,1.191,.39],[.029,1.18,.388]], brass)

  // Tailored uniform with curved hem, satin cravat and brass eight-point pin.
  const outline = [
    [0,.351],[.203,.351],[.244,.355],[.263,.363],[.269,.38],[.263,.425],
    [.237,.62],[.246,.773],[.246,.825],[.232,.867],[.192,.899],[.14,.921],[.111,.942],[.1,.982],[0,.987],
  ]
  const coat = new T.LatheGeometry(outline.map(([r,y]) => new T.Vector2(r,y)), 44)
  part(torso, coat.scale(1,1,.796), blue, wool)
  ring(torso, navy, 0, .39, .265, .211, .007, wool)
  ring(torso, 0x568cda, 0, .409, .266, .212, .0027, wool)
  piping(torso, 0x154684, .004, [[0,.394,.21],[0,.58,.193],[0,.683,.19],[0,.79,.196]], wool)
  for (const y of [.489,.602,.715]) {
    ball(torso, gold, [0, y, y < .5 ? .203 : .193], [.018,.018,.011], brass)
  }
  for (const side of [-1, 1]) {
    piping(torso, 0x144e99, .009, [[side*.117,.495,.18],[side*.175,.518,.145],[side*.205,.53,.117]], wool)
    piping(torso, pale, .037, [
      [0,.758,.195],[side*.119,.861,.159],[side*.17,.927,.035],
      [side*.155,.937,-.106],[side*.085,.907,-.15],[0,.9,-.157],
    ], wool, false, 28)
  }
  ball(torso, 0x7ed6ff, [0,.762,.207], [.052,.052,.046], wool)
  const pin = new T.Shape()
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8, r = i % 2 ? .021 : .048
    if (!i) pin.moveTo(0,r)
    else pin.lineTo(r*sin(a),r*cos(a))
  }
  pin.closePath()
  const star = new T.ExtrudeGeometry(pin, {depth:.006, bevelSegments:1, bevelSize:.0015, bevelThickness:.002})
  part(torso, star.rotateY(.49).translate(.144,.762,.16), gold, brass)
  const tails = joint(torso, -.052, .899, -.161)
  ball(tails, 0x91dffd, [0,0,-.015], [.047,.044,.039], wool)
  ball(tails, pale, [-.022,-.062,-.04], [.036,.097,.019], wool, -.42)
  ball(tails, 0x82d1f8, [.024,-.083,-.044], [.034,.111,.017], wool, .26)
  piping(torso, 0x104c99, .003, [[0,.36,-.206],[0,.536,-.197],[0,.645,-.19],[0,.846,-.187]], wool)

  const limbs = [-1,1].map(side => {
    const arm = joint(torso, side*.241,.814)
    const leg = joint(group, side*.121,.401)
    ball(arm, blue, [0,-.123,0], [.093,.212,.096], wool, 0, 22)
    ball(arm, blue, [0,-.249,.005], [.08,.102,.086], wool)
    ring(arm, navy, 0,-.289,.073,.078,.011,wool)
    ring(arm, gold, 0,-.276,.078,.084,.004,brass)
    ball(arm, peach, [0,-.359,.01], [.07,.083,.074],skin)
    ball(arm, peach, [-side*.024,-.346,.071], [.033,.045,.032],skin)
    ball(leg, navy, [0,-.111,0],[.094,.173,.096],wool)
    ball(leg, 0x372635, [0,-.228,0], [.097,.115,.095],skin)
    ring(leg, 0x634035, 0,-.186,.091,.09,.011,skin)
    ball(leg, 0x39232b, [0,-.302,.039],[.105,.087,.142],skin)
    ball(leg, 0x1d1828, [0,-.368,.037],[.11,.033,.149],skin)
    return {side, arm, leg}
  })

  for (const [parent, finishes] of parts) {
    for (const [material, pieces] of finishes) {
      const geometry = mergeGeometries(pieces)
      const mesh = new T.Mesh(geometry, material)
      mesh.castShadow = material === wool || material === skin
      parent.add(mesh)
      for (const piece of pieces) piece.dispose()
    }
  }

  const pixels = new Uint8Array(64 * 64 * 4).fill(255)
  for (let i = 0; i < 4096; i++) {
    const d = ((i % 64 - 31.5) ** 2 + ((i >> 6) - 31.5) ** 2) / 1024
    pixels[i*4 + 3] = Math.round(148 * Math.max(0, 1 - d) ** 3.5)
  }
  const shadowMap = new T.DataTexture(pixels,64,64)
  shadowMap.magFilter = shadowMap.minFilter = T.LinearFilter
  shadowMap.needsUpdate = true
  const contact = new T.Mesh(new T.PlaneGeometry(1.31,1.09), new T.MeshBasicMaterial({
    color:0x180d1d, transparent:true, depthWrite:false, map:shadowMap,
  }))
  contact.rotation.x = -PI / 2
  contact.position.y = .032
  group.add(contact)

  function update(seconds: number, travel: number, speed: number) {
    const step = travel * 4.8
    const swing = sin(step) * speed
    const breathe = sin(seconds * 2.32) * (1 - speed)
    torso.position.y = .005 * breathe + .026 * abs(swing)
    torso.position.x = .018 * swing
    torso.rotation.y = -.095 * swing
    torso.rotation.x = .048 * speed
    headPivot.rotation.set(-.036 - .025 * speed + .013 * breathe, .065 * swing + .053 * sin(seconds * 1.32), .027 * swing + .023 * sin(seconds * 1.1))
    tails.rotation.z = -.26 * swing
    tails.rotation.x = .07 + speed * (.28 + .22 * sin(step - .48))
    const blink = ((seconds + .3) % 4.4) - 2
    eyes.scale.y = 1 - .94 * exp(-blink * blink * 280)
    for (const {side, arm, leg} of limbs) {
      arm.rotation.x = .6 * side * swing - .07
      arm.rotation.z = side * (.191 + .026 * breathe + .037 * speed)
      leg.rotation.x = -.58 * side * swing
      // Compensate for the curved boot sole as weight rolls from heel to toe.
      const c = cos(leg.rotation.x), s = sin(leg.rotation.x)
      const ground = .368*c + .037*s + Math.hypot(.033*c, .149*s)
      leg.position.y = ground + Math.max(0, side*cos(step)) * .068 * speed
    }
    // The raised boot meets the floor as cos(step) changes sign.
    return Math.floor(step / PI + .5)
  }
  update(0,0,0)
  return { group, update }
}
