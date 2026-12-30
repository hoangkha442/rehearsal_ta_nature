import * as T from 'three'

// Lá sả dựng bằng hình học: mỗi lá là một dải cong, gập nhẹ theo gân giữa.
// Gió chạy trong vertex shader nên cả khóm chỉ là một lần vẽ.
const BLADES = [
  // góc quanh gốc, cao, vươn ngang, rủ, rộng, độ non
  [-1.9, 2.3, 1.05, 0.55, 0.058, 0.2], [-1.62, 2.75, 0.7, 0.3, 0.056, 0.5], [-1.35, 2.1, 1.35, 0.8, 0.06, 0.1],
  [-1.72, 1.6, 1.5, 1.05, 0.052, 0.7], [-2.2, 1.9, 0.75, 0.35, 0.05, 0.9], [-1.15, 1.45, 1.15, 0.75, 0.05, 0.4],
  [-1.5, 3.05, 0.42, 0.2, 0.052, 0.8], [-1.95, 1.25, 1.62, 1.0, 0.046, 0.3], [-1.05, 2.5, 0.5, 0.2, 0.052, 0.6],
  [1.7, 2.2, 0.95, 0.5, 0.056, 0.4], [1.95, 1.7, 1.3, 0.85, 0.054, 0.8], [1.45, 2.65, 0.55, 0.25, 0.054, 0.2],
  [1.3, 1.35, 1.25, 0.85, 0.048, 0.6], [2.15, 1.35, 0.85, 0.5, 0.046, 0.1], [1.62, 1.15, 1.6, 0.95, 0.046, 0.9],
]

function bladeGeometry() {
  const N = 30, position = [], normal = [], info = [], index = []
  const p = new T.Vector3(), q = new T.Vector3(), t = new T.Vector3(), side = new T.Vector3(), n = new T.Vector3()
  BLADES.forEach(([angle, high, reach, droop, width, young], b) => {
    const s = Math.sign(angle)
    const root = new T.Vector3(s * (0.2 + 0.05 * (b % 3)), 0, -0.44 - 0.07 * (b % 4))
    const dir = new T.Vector3(Math.sin(angle), 0, Math.cos(angle) * 0.6)
    const at = (u, out) => out.copy(root).addScaledVector(dir, reach * Math.pow(u, 1.75))
      .setY(high * (u - (droop / 2) * Math.pow(u, 3.2)) * 0.92)
    const base = position.length / 3
    for (let i = 0; i <= N; i++) {
      const u = i / N
      at(u, p)
      t.subVectors(at(Math.min(1, u + 0.01), q), at(Math.max(0, u - 0.01), n)).normalize()
      side.set(0.35 * s, 0, 1).cross(t).normalize()
      n.crossVectors(t, side).normalize()
      const w = width * Math.pow(Math.sin(Math.PI * Math.min(1, 0.14 + 0.86 * u)), 0.62) * (1 - Math.pow(u, 5))
      for (const e of [-1, 0, 1]) {
        position.push(p.x + side.x * e * w, p.y + side.y * e * w, p.z + side.z * e * w + (e ? 0 : -0.012))
        normal.push(n.x + side.x * e * 0.55, n.y + side.y * e * 0.55, n.z + side.z * e * 0.55)
        info.push(u, e, young, b * 1.7)
      }
      if (i < N) for (const o of [0, 1]) {
        const a = base + i * 3 + o
        index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('info', new T.Float32BufferAttribute(info, 4))
  g.setIndex(index)
  return g
}

export function makePlants(clock, gust) {
  const root = new T.Group()
  const blades = new T.Mesh(bladeGeometry(), new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { clock, gust },
    vertexShader: `attribute vec4 info; uniform float clock, gust; varying vec4 k; varying vec3 n; varying float high;
      void main(){ k = info; vec3 p = position; float bend = info.x * info.x;
        float breeze = sin(clock * 1.1 + info.w + p.y * .8) * .035 + sin(clock * 2.3 + info.w * 2.) * .012;
        float kick = gust * (sign(p.x) * .22 + .07 * sin(clock * 13. + info.w));
        p.x += bend * (breeze + kick); p.y -= bend * abs(kick) * .25; p.z += bend * breeze * .6;
        n = normalize(normalMatrix * normal); high = p.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec4 k; varying vec3 n; varying float high; void main(){
        vec3 m = normalize(n); if(!gl_FrontFacing) m = -m;
        float light = dot(m, normalize(vec3(-.55, .7, .45)));
        vec3 root = vec3(.80, .86, .58), leaf = mix(vec3(.24, .47, .19), vec3(.46, .64, .23), k.z), tip = mix(vec3(.38, .56, .20), vec3(.68, .72, .32), k.z);
        vec3 c = mix(root, leaf, smoothstep(.0, .2, k.x)); c = mix(c, tip, smoothstep(.55, 1., k.x));
        c *= .72 + .34 * smoothstep(-.6, .9, light);
        c += vec3(.24, .24, .06) * smoothstep(.0, -.8, light);          // ánh sáng xuyên lá
        c += (1. - smoothstep(.03, .13, abs(k.y))) * vec3(.13, .14, .07); // gân giữa
        c *= .97 + .03 * sin(k.y * 34.);
        c *= mix(.62, 1., smoothstep(0., .45, high));
        gl_FragColor = vec4(c, 1.); }`,
  }))
  blades.frustumCulled = false
  root.add(blades)

  // Vài nhánh sả tươi nằm cạnh chai
  const profile = new T.SplineCurve([[0.004, 0], [0.05, 0.002], [0.072, 0.07], [0.082, 0.2], [0.064, 0.42], [0.05, 0.75], [0.044, 1.18], [0.042, 1.3], [0.004, 1.302]].map((a) => new T.Vector2(...a)))
  const stalk = new T.LatheGeometry(profile.getPoints(46), 28)
  const colour = [], c = new T.Color(), y = stalk.attributes.position
  const steps = [[0, '#f2e6cf'], [0.035, '#eccfc9'], [0.2, '#f4ecd6'], [0.5, '#e3e6b4'], [0.9, '#b3c873'], [1.31, '#86a84c']].map(([a, b]) => [a, new T.Color(b)])
  for (let i = 0; i < y.count; i++) {
    const h = y.getY(i)
    let j = 0
    while (j < steps.length - 2 && h > steps[j + 1][0]) j++
    c.lerpColors(steps[j][1], steps[j + 1][1], T.MathUtils.clamp((h - steps[j][0]) / (steps[j + 1][0] - steps[j][0]), 0, 1))
    colour.push(c.r, c.g, c.b)
  }
  stalk.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  const skin = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 })
  for (const [x, h, z, yaw, scale] of [[0.52, 0.066, 0.42, 1.36, 0.72], [0.56, 0.062, 0.2, 1.2, 0.68], [0.55, 0.166, 0.31, 1.3, 0.62]]) {
    const m = new T.Mesh(stalk, skin)
    m.rotation.set(0, yaw - Math.PI / 2, -Math.PI / 2, 'YXZ')
    m.position.set(x, h, z)
    m.scale.setScalar(scale)
    m.castShadow = m.receiveShadow = true
    root.add(m)
  }
  return root
}
