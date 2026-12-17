import * as T from 'three'
import { batch, block, item, mesh, paint, panel, star } from './craft'

const eyelet = 1.49

function tagPlate(width: number, height: number, depth: number, bevel: number) {
  const x = width / 2
  const y = height / 2
  const radius = width * .24
  const outline = new T.Shape()
  outline.moveTo(-x + radius, -y)
  outline.lineTo(x - radius, -y)
  outline.absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0)
  outline.lineTo(x, y - radius)
  outline.absarc(x - radius, y - radius, radius, 0, Math.PI / 2)
  outline.lineTo(-x + radius, y)
  outline.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI)
  outline.lineTo(-x, -y + radius)
  outline.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5)
  const hole = new T.Path()
  hole.absarc(0, eyelet, .146, 0, Math.PI * 2, true)
  outline.holes.push(hole)
  return new T.ExtrudeGeometry(outline, {
    depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10,
  })
}

// The room numbers are solid inlays, including the rounded edge of each stroke.
function numeral(digit: 1 | 2 | 5) {
  const shape = new T.Shape()
  if (digit === 1) {
    shape.moveTo(0, .79)
    shape.lineTo(.32, 1)
    shape.lineTo(.55, 1)
    shape.lineTo(.55, 0)
    shape.lineTo(.26, 0)
    shape.lineTo(.26, .68)
    shape.lineTo(.11, .59)
  } else if (digit === 2) {
    shape.moveTo(.02, 0)
    shape.lineTo(.02, .216)
    shape.lineTo(.394, .535)
    shape.bezierCurveTo(.63, .738, .35, .89, .168, .652)
    shape.lineTo(0, .814)
    shape.bezierCurveTo(.176, 1.105, .782, 1.09, .782, .714)
    shape.quadraticCurveTo(.78, .543, .589, .392)
    shape.lineTo(.412, .24)
    shape.lineTo(.784, .24)
    shape.lineTo(.784, 0)
  } else {
    shape.moveTo(0, .14)
    shape.lineTo(.154, .32)
    shape.bezierCurveTo(.337, .17, .51, .208, .51, .334)
    shape.bezierCurveTo(.51, .438, .354, .475, .21, .4)
    shape.lineTo(.056, .481)
    shape.lineTo(.088, 1)
    shape.lineTo(.736, 1)
    shape.lineTo(.736, .76)
    shape.lineTo(.306, .76)
    shape.lineTo(.296, .625)
    shape.bezierCurveTo(.52, .697, .79, .618, .79, .343)
    shape.bezierCurveTo(.79, -.041, .29, -.118, 0, .14)
  }
  shape.closePath()
  return new T.ExtrudeGeometry(shape, {
    depth: .047, bevelThickness: .011, bevelSize: .012, bevelSegments: 3,
  })
}

function leather() {
  const grain = paint(384, 384, context => {
    const pixels = context.createImageData(384, 384)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const value = 195 + Math.random() * 60
      pixels.data.set([value, value, value, 255], i)
    }
    context.putImageData(pixels, 0, 0)
  })
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.repeat.setScalar(.42)
  return new T.MeshStandardMaterial({
    color: 0x102b4c, roughness: .72, metalness: .12, envMapIntensity: .42,
    map: grain, bumpMap: grain, bumpScale: .013,
  })
}

export function createKeys() {
  const group = new T.Group()
  const leatherFace = leather()
  const gold = new T.MeshStandardMaterial({ color: 0xe69838, metalness: .86, roughness: .21 })
  const trim = new T.MeshStandardMaterial({ color: 0xffcf73, metalness: .73, roughness: .22 })
  const edge = new T.MeshStandardMaterial({ color: 0x713909, metalness: .72, roughness: .42 })
  const enamel = new T.MeshStandardMaterial({ color: 0xffe3ad, metalness: .19, roughness: .37 })
  const recess = new T.MeshStandardMaterial({ color: 0x0a1023, roughness: .94 })
  const wordmark = new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, color: 0xffdd98,
    map: paint(512, 96, context => {
      context.fillStyle = '#fff'
      context.font = 'bold 82px Inter, Arial, sans-serif'
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      for (const [i, letter] of Array.from('NORTH').entries()) {
        context.fillText(letter, 56 + 100 * i, 49)
      }
    }),
  })

  function makeTag(second: 2 | 5) {
    const tag = new T.Group()
    mesh(tag, tagPlate(2.71, 3.91, .22, .085), gold, 0, 0, -.138)
    mesh(tag, tagPlate(2.63, 3.83, .045, .028), edge, 0, 0, .158)
    mesh(tag, tagPlate(2.56, 3.76, .032, .035), trim, 0, 0, .18)
    mesh(tag, tagPlate(2.47, 3.67, .031, .032), leatherFace, 0, 0, .2)
    mesh(tag, new T.TorusGeometry(.154, .044, 12, 48), gold, 0, eyelet, .265)
    star(tag, trim, .322, 0, .861, .261)
    for (const side of [-1, 1]) {
      block(tag, gold, .59, .02, .016, side * .69, .861, .269)
    }
    for (const [digit, x] of [[1, -.915], [second, -.012]] as const) {
      const inlay = numeral(digit)
      mesh(tag, inlay, recess, x + .014, -.83, .211).scale.setScalar(1.2)
      mesh(tag, inlay, enamel, x, -.79, .26).scale.setScalar(1.2)
    }
    panel(tag, wordmark, 1.15, .215, 0, -1.378, .266)
    return batch(tag)
  }

  function makeKey() {
    const key = new T.Group()
    mesh(key, new T.TorusGeometry(.37, .088, 16, 64), gold, 0, 0, 0)
    mesh(key, new T.TorusGeometry(.37, .022, 10, 64), trim, 0, 0, .078)
    block(key, gold, 1.48, .189, .194, 1.09, 0, 0, .043)
    block(key, trim, 1.34, .034, .028, 1.13, .027, .092, .012)
    block(key, gold, .17, .274, .234, .53, 0, 0, .033)
    block(key, trim, .062, .256, .246, .638, 0, 0, .022)
    block(key, gold, .195, .313, .159, 1.359, -.176, 0, .023)
    block(key, gold, .194, .382, .159, 1.72, -.211, 0, .023)
    return batch(key)
  }

  const keys = ([-1, 1] as const).map(side => {
    const assembly = item(group, new T.Group(), side * 2.1, 0, 0)
    const tag = item(assembly, makeTag(side === -1 ? 5 : 2), 0, -.63, 0)
    const link = mesh(assembly, new T.TorusGeometry(.53, .048, 12, 72), trim, 0, 1.39, .12)
    const key = item(assembly, makeKey(), 0, 2.15, .1)
    return { side, assembly, tag, link, key, selected: 0 }
  })
  let handover = 0

  function update(time: number, delta: number, room: number, finished: boolean, reduceMotion: boolean) {
    const goal = finished ? 1 : 0
    const step = delta / .88
    handover = reduceMotion ? goal : T.MathUtils.clamp(goal, handover - step, handover + step)
    const progress = T.MathUtils.smoothstep(handover, 0, 1)
    const swing = Math.sin(progress * Math.PI)
    for (const entry of keys) {
      const { side, assembly, tag, link, key } = entry
      const correct = side === 1
      const choice = room === (correct ? 12 : 15) ? 1 : room === 0 ? 0 : -1
      entry.selected = reduceMotion ? choice : T.MathUtils.damp(entry.selected, choice, 8, delta)
      const emphasis = entry.selected * (1 - progress)
      const motion = reduceMotion ? 0 : Math.sin(time * 1.54 + side)
      const sway = reduceMotion ? 0 : Math.cos(time * 1.09 + side)
      const inward = correct ? 1 - progress : 1
      const scale = correct ? 1 : 1 - T.MathUtils.smoothstep(handover, 0, .65)
      assembly.visible = scale > .001
      assembly.scale.setScalar(scale)
      assembly.position.set(
        side * 2.1 * inward,
        .075 * motion + .105 * emphasis + swing * .21,
        emphasis * .68 + (correct ? 1.16 : -3) * progress,
      )
      assembly.rotation.set(
        -.1 + .065 * sway,
        side * (.182 - emphasis * .12) + motion * .09 + swing * .48,
        -side * .083 + .033 * sway + swing * .15,
      )
      tag.rotation.z = .025 * motion - swing * .08
      link.rotation.y = .94 + .07 * motion
      key.rotation.set(.2 * side + .085 * motion, .073 * side, .079 * motion + swing * .52)
      key.scale.x = side
    }
  }
  return { group, update }
}
