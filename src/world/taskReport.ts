import * as T from 'three'

/** The illuminated AI Desktop sphere seen in the film. Lights on the orbit
 * represent occupied rooms in the selected illustrative report. */
export function createReport() {
  const group = new T.Group()
  const orb = new T.Group()
  group.add(orb)
  const surface = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 eyeNormal;
      varying vec3 localNormal;
      void main() {
        eyeNormal = normalMatrix * normal;
        localNormal = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 eyeNormal;
      varying vec3 localNormal;
      float shine(vec3 n, vec3 source, float hardness) {
        return pow(max(0.,dot(n,normalize(source))),hardness);
      }
      void main() {
        vec3 n = normalize(eyeNormal);
        vec3 p = normalize(localNormal);
        float height = n.y * .5 + .5 + n.x * .048;
        vec3 c = mix(vec3(.13,.70,.98), vec3(.25,.32,.92), smoothstep(-.05,.32,height));
        c = mix(c, vec3(.84,.46,.84), smoothstep(.19,.58,height));
        c = mix(c, vec3(1.,.53,.29), smoothstep(.45,.99,height));
        float fresnel = pow(1.-max(0.,n.z),2.1);
        c += vec3(.48,.76,1.) * fresnel * (.43 - n.x*.17);
        c += vec3(.83,.91,1.) * shine(n,vec3(-.95,.14,.21),18.) * .77;
        c += vec3(1.,.67,.63) * shine(n,vec3(.96,.19,.25),46.) * .42;
        c += vec3(.24,.36,.4) * shine(n,vec3(-.27,.35,1.),15.);
        c += vec3(.16,.18,.20) * shine(n,vec3(-.4,.44,1.),156.);
        c += vec3(.23,.29,.47) * shine(n,vec3(.18,-.92,.4),44.);
        vec2 eyeDistance=vec2(abs(p.x)-.224,max(0., abs(p.y)-.088));
        float d = length(eyeDistance);
        float face = smoothstep(.3,.8,p.z);
        c += face * vec3(.43,.39,.43)*exp(-10.*d);
        c = mix(c,vec3(1.),face*(1.-smoothstep(.056,.071,d)));
        gl_FragColor=vec4(c,1.);
      }
    `,
  })
  orb.add(new T.Mesh(new T.SphereGeometry(2.24, 80, 56), surface))

  const orbit = new T.Group()
  group.add(orbit)
  const lit = new T.MeshBasicMaterial({ color: 0xffda91, toneMapped: false })
  const dark = new T.MeshStandardMaterial({ color: 0x355593, metalness: .42 })
  const ring = new T.MeshBasicMaterial({
    transparent: true, opacity: .4, color: 0xa4d6ff, depthWrite: false,
  })
  orbit.add(new T.Mesh(new T.TorusGeometry(3.15, .009, 6, 112), ring))
  const dot = new T.SphereGeometry(.108, 20, 14)
  const markers = Array.from({ length: 15 }, (_, i) => {
    const theta = 2 * Math.PI * i / 15
    const bead = new T.Mesh<T.SphereGeometry, T.Material>(dot, dark)
    bead.position.set(Math.sin(theta) * 3.15, Math.cos(theta) * 3.15, 0)
    orbit.add(bead)
    return bead
  })
  let reveal = 0
  function update(time: number, delta: number, occupied: number, reduced: boolean) {
    const target = occupied > 0 ? 1 : 0
    reveal = reduced ? target : T.MathUtils.clamp(reveal + delta * (target ? 1.18 : -2.6), 0, 1)
    const open = T.MathUtils.smoothstep(reveal, 0, .72)
    orb.scale.setScalar(1 - .18 * open)
    orb.position.y = reduced ? 0 : .095 * Math.sin(time * 1.45)
    orb.rotation.set(.035, -.18 + (reduced ? 0 : Math.sin(time * .91) * .09), -.065 + open * .17)
    orbit.visible = reveal > 0
    orbit.scale.setScalar(.62 + .38 * open)
    ring.opacity = .39 * open
    orbit.rotation.set(-.29, .14, -.26 * (1 - open))
    markers.forEach((bead, i) => {
      const strength = T.MathUtils.smoothstep(reveal * 17 - i, 0, 2)
      bead.scale.setScalar((i < occupied ? 1.12 : .76) * strength)
      bead.material = i < occupied ? lit : dark
    })
  }
  return { group, update }
}
