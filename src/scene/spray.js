import * as T from 'three'

// Tia xịt: từng giọt nước được tính riêng. Giọt rời lỗ xịt rất nhanh, bị không khí hãm lại,
// lơ lửng theo luồng gió nhẹ, rơi chậm rồi bay hơi. Giọt nhỏ dừng sớm và treo lâu, giọt to bay xa và rơi nhanh hơn.
const rand = (a, b) => a + Math.random() * (b - a)
const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random())

function cloud(max, material) {
  const at = new Float32Array(max * 3), speed = new Float32Array(max * 3), look = new Float32Array(max * 3)
  const life = Array.from({ length: max }, () => ({ age: 1, span: 0, size: 0, grow: 0, drag: 1, fall: 0, power: 0, lean: 0 }))
  const g = new T.BufferGeometry()
  const attributes = [['position', at], ['speed', speed], ['look', look]].map(([name, data]) => {
    const a = new T.BufferAttribute(data, 3)
    a.setUsage(T.DynamicDrawUsage)
    g.setAttribute(name, a)
    return a
  })
  for (let i = 0; i < max; i++) look[i * 3 + 2] = Math.random()
  const points = new T.Points(g, material)
  points.frustumCulled = false
  let next = 0, alive = 0
  return {
    points,
    add(p, v, options, early = 0) {
      const i = next, j = i * 3
      next = (next + 1) % max
      Object.assign(life[i], options, { age: early, lean: Math.sign(v[0]) * (0.2 + 1.6 * Math.random()) })
      for (let n = 0; n < 3; n++) { speed[j + n] = v[n]; at[j + n] = p[n] + v[n] * early }
    },
    step(dt, t, shiftX, shiftY) {
      alive = 0
      for (let i = 0; i < max; i++) {
        const o = life[i], j = i * 3
        if (o.age >= o.span) { look[j + 1] = 0; continue }
        alive++
        o.age += dt
        const x = at[j], y = at[j + 1], z = at[j + 2], free = Math.min(1, o.age * 0.9)
        // Gió trong phòng: hai cỡ, không nguồn không hút nên không gom giọt thành sợi
        const wx = 0.1 * Math.sin(1.3 * y + 0.5 * t + z) + 0.05 * Math.sin(3.1 * y - 0.7 * t + 2 + 2 * z) - 0.05
        const wy = 0.07 * Math.sin(1.1 * x - 0.4 * t + 1 + z) + 0.04 * Math.sin(2.9 * x + 0.6 * t + z) - o.fall
        const k = 1 - Math.exp(-o.drag * dt)
        const spread = 0.3 * free * Math.exp(-o.age * 0.6) // luồng khí còn đẩy đám sương nở ra
        speed[j] += (wx * free + spread * o.lean - speed[j]) * k
        speed[j + 1] += (wy * free - speed[j + 1]) * k
        speed[j + 2] -= speed[j + 2] * k
        at[j] = x + speed[j] * dt + shiftX
        at[j + 1] = y + speed[j + 1] * dt + shiftY
        at[j + 2] = z + speed[j + 2] * dt
        const q = Math.min(1, o.age / o.span)
        look[j] = o.size * (1 - 0.35 * q) + o.grow * (1 - Math.exp(-o.age * 1.7))
        look[j + 1] = o.power * Math.min(1, o.age * 30) * (1 - q) ** 1.4
      }
      points.visible = alive > 0
      if (alive) for (const a of attributes) a.needsUpdate = true
    },
    clear() { for (const o of life) o.span = 0; points.visible = false },
  }
}

export function makeSpray(amount = 1) {
  const u = { scale: { value: 200 }, screen: { value: new T.Vector2(1, 1) } }
  const shared = { transparent: true, depthWrite: false, uniforms: u }
  const drops = cloud(Math.round(7200 * amount), new T.ShaderMaterial({
    ...shared,
    vertexShader: `attribute vec3 speed, look; uniform float scale; uniform vec2 screen; varying float a, wide, full, seed; varying vec2 way;
      void main(){
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.), q = projectionMatrix * modelViewMatrix * vec4(position + speed * .011, 1.);
        way = (q.xy / q.w - p.xy / p.w) * .5 * screen;                  // vệt nhòe khi giọt bay nhanh
        float want = look.x * scale * 15. / p.w; wide = max(want, 1.7);
        float trail = min(length(way), 40.); way = trail > .01 ? normalize(way) * trail : vec2(0.);
        full = wide + trail + 1.; seed = look.z;
        a = look.y * min(1., want / 1.7) * wide / (wide + trail * .55);
        gl_PointSize = full; gl_Position = look.y > 0. ? p : vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying float a, wide, full, seed; varying vec2 way;
      void main(){
        vec2 p = (gl_PointCoord - .5) * vec2(1., -1.) * full, d = p - way * clamp(dot(p, way) / max(dot(way, way), 1e-4), -.5, .5);
        float r = length(d) / (wide * .5), body = smoothstep(1.15, .55, r);
        vec3 c = vec3(1.);
        if (wide > 5.) {                                                // giọt đủ to: nhìn ra nước, viền sẫm và đốm sáng
          vec2 n = d / (wide * .5); float edge = smoothstep(.45, 1., r);
          c = mix(vec3(.97, 1., .97), vec3(.50, .66, .52), edge * (.55 + .45 * n.y));
          float spark = smoothstep(.34, .1, length(n - vec2(-.32, .36)));
          c = mix(c, vec3(1.), spark); body = smoothstep(1.05, .9, r) * mix(.42 + .5 * edge, 1., spark);
        }
        gl_FragColor = vec4(c, a * body); }`,
  }))
  const haze = cloud(Math.round(300 * amount), new T.ShaderMaterial({
    ...shared,
    vertexShader: `attribute vec3 look; uniform float scale; varying float a, seed;
      void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); a = look.y; seed = look.z;
        gl_PointSize = 2. * look.x * scale * 15. / p.w; gl_Position = look.y > 0. ? p : vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying float a, seed;
      void main(){ vec2 p = gl_PointCoord * 2. - 1.; float d = dot(p, p); if (d > 1.) discard;
        float grain = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.99, 78.23)) + seed) * 43758.5);
        gl_FragColor = vec4(1., 1., .995, a * (exp(-d * 3.2) - .04) * (.8 + .4 * grain)); }`,
  }))
  haze.points.renderOrder = 7
  drops.points.renderOrder = 8
  const side = new T.Vector3(), up = new T.Vector3()
  const cone = (dir, open, v) => {
    side.set(0, 1, 0).cross(dir).normalize()
    up.copy(dir).cross(side)
    const a = normal() * open, b = normal() * open
    return ['x', 'y', 'z'].map((n) => (dir[n] + side[n] * a + up[n] * b) * v)
  }
  let owedDrops = 0, owedHaze = 0
  return {
    u, drops: drops.points, haze: haze.points,
    // Phun trong `dt` giây từ điểm `p` theo hướng `dir`. `flow` 0–1 là lực nhấn, `reach` là tầm bay, `open` là độ xòe.
    jet(p, dir, dt, flow, reach, open = 1) {
      const from = [p.x, p.y, p.z], push = reach * (0.45 + 0.55 * flow)
      owedDrops += 7200 * amount * flow * dt
      owedHaze += 330 * amount * flow * dt
      for (; owedDrops > 1; owedDrops--) {
        const big = Math.random() ** 22, late = Math.random() < 0.08, far = Math.random()
        drops.add(from, cone(dir, (0.13 + 0.12 * Math.random()) * open, push * (4.5 + 6 * far)), {
          size: 0.006 + 0.008 * Math.random() ** 2 + 0.02 * big, grow: 0, drag: 5.8 - 3.9 * far * Math.random() - 0.6 * big,
          fall: 0.04 + 0.13 * Math.random() + 0.6 * big, span: late ? rand(5, 9) : rand(1.5, 5.6), power: rand(0.5, 1),
        }, Math.random() * dt)
      }
      for (; owedHaze > 1; owedHaze--) {
        haze.add(from, cone(dir, 0.14 * open, push * rand(4, 10.5)), {
          size: 0.03, grow: rand(0.4, 0.95), drag: rand(2.6, 4.6), fall: 0.04, span: rand(0.9, 3), power: rand(0.035, 0.085),
        }, Math.random() * dt)
      }
    },
    // Vài giọt li ti tỏa ra quanh một điểm
    puff(p, count, wide, v) {
      for (let i = 0; i < count; i++) {
        const turn = rand(0, 6.2832), r = Math.sqrt(Math.random())
        drops.add([p.x + Math.cos(turn) * wide * r, p.y + rand(-0.5, 0.5) * wide, p.z + Math.sin(turn) * wide * r],
          [Math.cos(turn) * v * rand(0.3, 1), v * rand(0, 0.9), Math.sin(turn) * v * rand(0.3, 1)],
          { size: rand(0.008, 0.017), grow: 0, drag: rand(1.6, 3), fall: rand(0.02, 0.09), span: rand(1.4, 4), power: rand(0.5, 1) })
      }
    },
    step(dt, t, x = 0, y = 0) { drops.step(dt, t, x, y); haze.step(dt, t, x, y) },
    clear() { drops.clear(); haze.clear() },
  }
}
