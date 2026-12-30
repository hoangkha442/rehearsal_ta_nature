import * as T from 'three'

// Hơi sương thật: giải phương trình chất lưu 2D trên GPU (stable fluids).
// Không có nét vẽ sẵn nào, hương tự cuộn, loãng và trôi theo dòng khí.
// Vận tốc tính theo "chiều cao màn hình mỗi giây". Kênh r là sương phía sau chai, g là phía trước.
export const MAX = 6
const PAD = 1.45 // vùng tính rộng hơn màn hình, để hơi bay ra ngoài thay vì đụng mép
const vertexShader = 'varying vec2 k; void main(){ k = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }'
const NOISE = `
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }`
// Nguồn hương là một đoạn thẳng nối vị trí khung trước với khung này nên không bị đứt chấm.
const SOURCES = `
  uniform vec4 path[${MAX}]; uniform vec4 push[${MAX}]; uniform vec4 fill[${MAX}]; uniform float ratio;
  float near(int i, vec2 k){ vec2 s = vec2(ratio, 1.), p = k * s, a = path[i].xy * s, b = path[i].zw * s, d = b - a;
    float t = clamp(dot(p - a, d) / max(dot(d, d), 1e-8), 0., 1.); vec2 q = p - a - d * t; return exp(-dot(q, q) / max(push[i].z * push[i].z, 1e-8)); }`

export function makeMist(renderer, detail = 1) {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new T.Scene()
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  scene.add(quad)
  const vec4s = () => Array.from({ length: MAX }, () => new T.Vector4())
  const u = {
    ratio: { value: 1 }, dt: { value: 0.016 }, clock: { value: 0 }, path: { value: vec4s() }, push: { value: vec4s() }, fill: { value: vec4s() },
    flow: { value: null }, dye: { value: null }, pressure: { value: null }, field: { value: null }, curl: { value: null }, copy: { value: null }, cell: { value: new T.Vector2() }, fade: { value: 0.3 },
  }
  const pass = (body, extra = '') => new T.ShaderMaterial({
    uniforms: u, vertexShader, depthTest: false, depthWrite: false, blending: T.NoBlending,
    fragmentShader: `varying vec2 k; uniform sampler2D flow, dye, pressure, field, curl, copy; uniform vec2 cell; uniform float dt, clock, fade; ${SOURCES} ${extra} void main(){ ${body} }`,
  })
  const steps = {
    copy: pass('gl_FragColor = texture2D(copy, k);'),
    flow: pass(`
      vec2 v = texture2D(flow, k - texture2D(flow, k).xy * dt / vec2(ratio, 1.)).xy;
      v *= exp(-dt * .55);
      for (int i = 0; i < ${MAX}; i++) v += (push[i].xy - v * step(1e-6, abs(push[i].x) + abs(push[i].y)) * .5) * near(i, k) * min(1., dt * 9.);
      vec2 d = texture2D(dye, k).rg; float smoke = d.r + d.g;
      v.y += smoke * .1 * dt;                                 // hơi ấm bốc lên
      // Không khí luôn hơi lay động: hai cỡ xoáy, trôi rất chậm
      float e = .05;
      for (int o = 0; o < 2; o++) {
        vec2 p = k * vec2(ratio, 1.) * (o == 0 ? 5. : 12.) + vec2(float(o) * 7.3 + clock * .1, -clock * .16);
        float n = noise(p);
        v += vec2(noise(p + vec2(0., e)) - n, n - noise(p + vec2(e, 0.))) / e * dt * (o == 0 ? .3 : .2) * min(1., smoke * 5.);
      }
      vec2 edge = smoothstep(vec2(0.), vec2(.02), k) * smoothstep(vec2(1.), vec2(.98), k);
      gl_FragColor = vec4(v * edge.x * edge.y, 0., 1.);`, NOISE),
    curl: pass(`
      float a = texture2D(flow, k + vec2(cell.x, 0.)).y - texture2D(flow, k - vec2(cell.x, 0.)).y - texture2D(flow, k + vec2(0., cell.y)).x + texture2D(flow, k - vec2(0., cell.y)).x;
      gl_FragColor = vec4(a * .5, 0., 0., 1.);`),
    swirl: pass(`
      float l = abs(texture2D(curl, k - vec2(cell.x, 0.)).r), r = abs(texture2D(curl, k + vec2(cell.x, 0.)).r), b = abs(texture2D(curl, k - vec2(0., cell.y)).r), t = abs(texture2D(curl, k + vec2(0., cell.y)).r);
      vec2 g = vec2(t - b, l - r); g /= length(g) + 1e-4;
      gl_FragColor = vec4(texture2D(flow, k).xy + g * texture2D(curl, k).r * dt * 1.8, 0., 1.);`),
    field: pass(`
      float d = texture2D(flow, k + vec2(cell.x, 0.)).x - texture2D(flow, k - vec2(cell.x, 0.)).x + texture2D(flow, k + vec2(0., cell.y)).y - texture2D(flow, k - vec2(0., cell.y)).y;
      d *= .5; for (int i = 0; i < ${MAX}; i++) d -= push[i].w * near(i, k) * cell.y;  // chỗ hương nở ra
      gl_FragColor = vec4(d, 0., 0., 1.);`),
    pressure: pass(`
      float p = texture2D(pressure, k + vec2(cell.x, 0.)).r + texture2D(pressure, k - vec2(cell.x, 0.)).r + texture2D(pressure, k + vec2(0., cell.y)).r + texture2D(pressure, k - vec2(0., cell.y)).r;
      vec2 inside = step(cell * 1.5, k) * step(k, 1. - cell * 1.5); // mép hở
      gl_FragColor = vec4((p - texture2D(field, k).r) * .25 * inside.x * inside.y, 0., 0., 1.);`),
    settle: pass(`
      vec2 g = vec2(texture2D(pressure, k + vec2(cell.x, 0.)).r - texture2D(pressure, k - vec2(cell.x, 0.)).r, texture2D(pressure, k + vec2(0., cell.y)).r - texture2D(pressure, k - vec2(0., cell.y)).r);
      gl_FragColor = vec4(texture2D(flow, k).xy - g * .5, 0., 1.);`),
    dye: pass(`
      vec2 at = k - texture2D(flow, k).xy * dt / vec2(ratio, 1.);
      vec2 d = texture2D(dye, at).rg * step(0., at.x) * step(at.x, 1.) * step(0., at.y) * step(at.y, 1.);
      // Khuếch tán nhẹ để mép hơi luôn tan vào không khí
      vec2 o = cell * .75; vec2 soft = (texture2D(dye, at + vec2(o.x, 0.)).rg + texture2D(dye, at - vec2(o.x, 0.)).rg + texture2D(dye, at + vec2(0., o.y)).rg + texture2D(dye, at - vec2(0., o.y)).rg) * .25;
      d = max(vec2(0.), mix(d, soft, min(.5, dt * 1.6)) * exp(-dt * fade) - dt * .003);
      for (int i = 0; i < ${MAX}; i++) { // hương thoát ra không đều, dòng khí sẽ kéo chỗ đặc thành sợi
        float grain = noise(k * vec2(ratio, 1.) * .8 / push[i].z + vec2(clock * 1.7, -clock * 2.3) + float(i) * 5.);
        d += fill[i].xy * near(i, k) * dt * smoothstep(.3, .85, grain) * 2.4; }
      gl_FragColor = vec4(min(d, vec2(3.)), 0., 1.);`, NOISE),
  }
  let targets = null
  const target = (w, h) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter })
  const free = () => targets && Object.values(targets).flat().forEach((t) => t.dispose())
  const run = (material, to) => { quad.material = material; renderer.setRenderTarget(to); renderer.render(scene, camera) }
  const swap = (name) => { targets[name].reverse(); u[name].value = targets[name][0].texture }

  const view = {
    dye: u.dye, texel: { value: new T.Vector2() }, spot: { value: new T.Vector3() }, size: { value: new T.Vector2(1, 1) },
  }
  // Tô khối cho sương: mặt đón nắng trắng, mặt khuất ngả xanh rất nhẹ.
  const layer = (channel, strength, keep) => {
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: view, vertexShader, transparent: true, depthTest: false, depthWrite: false,
      fragmentShader: `varying vec2 k; uniform sampler2D dye; uniform vec2 texel, size; uniform vec3 spot;
        float at(vec2 p){ return texture2D(dye, (p - .5) / ${PAD} + .5).${channel}; }
        void main(){
          float d = at(k), wide = 0.; vec2 g = vec2(0.);
          for (int i = 1; i <= 3; i++) { vec2 s = texel * float(i) * 6.;
            g += vec2(at(k + vec2(s.x, 0.)) - at(k - vec2(s.x, 0.)), at(k + vec2(0., s.y)) - at(k - vec2(0., s.y))) / float(i); }
          float a = .88 * (1. - exp(-d * .8));
          float light = clamp(.66 + dot(g, vec2(.62, -.78)) * 1.3 / (.5 + d), 0., 1.);
          vec3 c = mix(vec3(.84, .91, .83), vec3(1., 1., .985), smoothstep(.1, .7, light));
          ${keep ? `vec2 p = (gl_FragCoord.xy - spot.xy) / spot.z; // giữ nhãn luôn đọc được
          a *= 1. - .8 * smoothstep(.2, .12, abs(p.x)) * smoothstep(-.04, -.14, p.y);` : ''}
          gl_FragColor = vec4(c, a * ${strength}); }`,
    }))
    m.frustumCulled = false
    m.renderOrder = channel === 'r' ? 1 : 0
    return m
  }
  const back = layer('r', '.95', false), front = layer('g', '.8', true)

  return {
    back, front, view,
    resize(w, h) {
      const tall = Math.round((w > h ? 760 : 960) * detail), dw = Math.round((tall * w) / h / 8) * 8
      if (targets && targets.dye[0].width === dw && targets.dye[0].height === tall) return
      const old = targets
      const fw = Math.round(dw / 5), fh = Math.round(tall / 5)
      targets = { dye: [target(dw, tall), target(dw, tall)], flow: [target(fw, fh), target(fw, fh)], pressure: [target(fw, fh), target(fw, fh)], field: target(fw, fh), curl: target(fw, fh) }
      for (const n of ['dye', 'flow', 'pressure']) u[n].value = targets[n][0].texture
      u.field.value = targets.field.texture
      u.curl.value = targets.curl.texture
      u.cell.value.set(1 / fw, 1 / fh)
      view.texel.value.set(1 / dw, 1 / tall)
      u.ratio.value = w / h
      this.clear()
      if (old) {
        // Giữ lại làn hơi đang có khi khung đổi cỡ
        for (const n of ['dye', 'flow']) { u.copy.value = old[n][0].texture; run(steps.copy, targets[n][0]) }
        renderer.setRenderTarget(null)
        Object.values(old).flat().forEach((t) => t.dispose())
      }
    },
    clear() {
      if (!targets) return
      const { r, g, b } = renderer.getClearColor(new T.Color()), a = renderer.getClearAlpha()
      renderer.setClearColor(0, 0)
      for (const t of Object.values(targets).flat()) { renderer.setRenderTarget(t); renderer.clear() }
      renderer.setRenderTarget(null)
      renderer.setClearColor(new T.Color(r, g, b), a)
    },
    // sources: [{ from, to, vx, vy, r, open, back, front }], tọa độ 0–1 tính từ góc dưới trái
    step(dt, clock, sources, fade) {
      u.dt.value = Math.min(dt, 1 / 30)
      u.clock.value = clock
      u.fade.value = fade
      for (let i = 0; i < MAX; i++) {
        const s = sources[i]
        if (s) {
          const in_ = (n) => (n - 0.5) / PAD + 0.5
          u.path.value[i].set(in_(s.from.x), in_(s.from.y), in_(s.to.x), in_(s.to.y))
          u.push.value[i].set(s.vx / PAD, s.vy / PAD, s.r / PAD, s.open || 0)
          u.fill.value[i].set(s.back || 0, s.front || 0, 0, 0)
        } else { u.path.value[i].set(-9, -9, -9, -9); u.push.value[i].set(0, 0, 0.001, 0); u.fill.value[i].set(0, 0, 0, 0) }
      }
      run(steps.flow, targets.flow[1]); swap('flow')
      run(steps.curl, targets.curl)
      run(steps.swirl, targets.flow[1]); swap('flow')
      run(steps.field, targets.field)
      for (let i = 0; i < 16; i++) { run(steps.pressure, targets.pressure[1]); swap('pressure') }
      run(steps.settle, targets.flow[1]); swap('flow')
      run(steps.dye, targets.dye[1]); swap('dye')
      renderer.setRenderTarget(null)
    },
    dispose: free,
  }
}

// Vài đốm sáng nhỏ trôi rất chậm trong làn hương
export function makeMotes(clock) {
  const N = 150, seed = new Float32Array(N * 4)
  for (let i = 0; i < N * 4; i++) seed[i] = Math.random()
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3))
  g.setAttribute('seed', new T.BufferAttribute(seed, 4))
  const u = { clock, age: { value: 0 }, scale: { value: 200 } }
  const motes = new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec4 seed; uniform float age, clock, scale; varying float a, blur; void main(){
      float t = max(0., age - .3 - .9 * seed.w), g = 1. - exp(-t * (.55 + .5 * seed.y)), turn = seed.x * 6.283;
      float r = g * (.4 + 2.9 * seed.y);
      vec3 p = vec3(cos(turn) * r * 1.2, 2.75 + sin(turn) * r * .6 + t * (.05 + .1 * seed.z), .3 + (seed.w - .5) * 1.4 * g);
      p.x += .16 * sin(clock * .5 + seed.z * 20.) * g; p.y += .1 * sin(clock * .6 + seed.x * 30.) * g;
      blur = pow(seed.z, 5.);
      a = smoothstep(0., .8, t) * exp(-t * (.28 + .3 * seed.x)) * (.7 + .3 * sin(clock * 1.6 + seed.w * 40.)) * mix(1., .38, blur);
      gl_PointSize = scale * mix(.03 + .035 * seed.x, .17, blur);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying float a, blur; void main(){ float d = length(gl_PointCoord - .5) * 2.;
      float dot = smoothstep(.42, .0, d) + .45 * exp(-d * d * 4.) * smoothstep(1., .7, d), disc = smoothstep(1., .5, d) * .7;
      gl_FragColor = vec4(1., 1., .96, a * mix(dot, disc, blur)); }`,
  }))
  motes.frustumCulled = false
  motes.renderOrder = 8
  return { motes, u }
}
