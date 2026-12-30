import * as T from 'three'

// Hương trên nền kem phải đậm hơn nền mới thấy được: dùng mật ong, hổ phách và xanh lá,
// sương trắng sẽ chìm mất. Mỗi dải là một mặt lụa mỏng, độ mờ thay đổi theo nếp gấp.
const FOLDS = `
  float silk(float v, float u, float seed, float t){
    float w = v + .22 * sin(u * 7. + seed * 9. + t) + .1 * sin(u * 17. - t * 1.7 + seed * 4.);
    float a = pow(.5 + .5 * sin(w * 5.2 + seed * 6.), 3.);
    float b = pow(.5 + .5 * sin(w * 11. - u * 4. + seed * 3.), 6.);
    return .16 + .62 * a + .5 * b;
  }`

function strips(count, along = 150, across = 10) {
  const uv = [], seeds = [], index = []
  for (let s = 0; s < count; s++) {
    const base = uv.length / 3, r = [0, 1, 2, 3].map((k) => (Math.sin(s * 127.1 + k * 311.7 + 1.3) * 43758.5453) % 1).map(Math.abs)
    for (let i = 0; i <= along; i++) for (let j = 0; j <= across; j++) {
      uv.push(i / along, (j / across) * 2 - 1, s / count)
      seeds.push(...r)
      if (i < along && j < across) {
        const a = base + i * (across + 1) + j
        index.push(a, a + 1, a + across + 1, a + 1, a + across + 2, a + across + 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(uv, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(seeds, 4))
  g.setIndex(index)
  return g
}
const ribbon = (geometry, uniforms, path, colour) => {
  const m = new T.Mesh(geometry, new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms,
    vertexShader: `attribute vec4 seed; varying vec4 s; varying vec2 k; varying float id, life; uniform float clock, coil, burst, calm;
      ${path}
      void main(){ s = seed; k = position.xy; id = position.z; float u = position.x;
        vec3 a = (modelViewMatrix * vec4(at(u), 1.)).xyz; float w = wide(u);
        // Hướng bề ngang đổi rất êm, nên dải xoắn như lụa mà không bao giờ gãy mép
        float b = turn(u); vec3 side = vec3(-sin(b), cos(b), .25);
        a += side * position.y * w;
        life = 1.; gl_Position = projectionMatrix * vec4(a, 1.); }`,
    fragmentShader: `varying vec4 s; varying vec2 k; varying float id; uniform float clock, coil, burst, calm; ${FOLDS}
      void main(){ float edge = 1. - k.y * k.y; edge *= edge; float a = edge * silk(k.y, k.x, s.x, clock * .8); vec3 c; ${colour} }`,
  }))
  m.frustumCulled = false
  m.renderOrder = 7
  return m
}

export function makeAroma(clock) {
  const root = new T.Group()
  const u = { clock, coil: { value: 0 }, burst: { value: 0 }, calm: { value: 0 }, scale: { value: 200 } }

  // Lần chạm 2: ba dải mảnh cuộn quanh cổ chai, có đoạn khuất sau chai.
  const coil = ribbon(strips(3, 170, 6), u, `
    vec3 at(float u){ float a = u * 11.5 + seed.y * 1.4 + position.z * 6.28 - clock * .7 - 2.6 * coil;
      float open = burst * (1.2 + 1.6 * u);
      float r = .43 + .13 * sin(u * 3.1) + .05 * sin(u * 9. + clock) + open;
      return vec3(cos(a) * r, 1.42 + u * (1.25 + .25 * seed.z) + .05 * sin(a * 2.) + burst * u * .9, sin(a) * r); }
    float wide(float u){ return (.06 + .07 * u) * (1. + 2.5 * burst); }
    float turn(float u){ return .35 * sin(u * 6. + seed.x * 6.); }`, `
      float head = coil * 1.12;
      a *= smoothstep(head, head - .16, k.x) * smoothstep(0., .1, k.x) * smoothstep(1., .72, k.x);
      a *= 1.15 * (1. - smoothstep(.06, .4, burst));
      c = mix(vec3(.80, .47, .13), vec3(.96, .74, .32), smoothstep(.2, .9, a));
      gl_FragColor = vec4(c, clamp(a, 0., .92));`)

  // Lần chạm 3: các dải lớn nở từ đầu xịt ra khắp màn hình rồi loãng dần.
  const plume = ribbon(strips(13), u, `
    float grow(){ return 1. - exp(-burst * 3.1); }
    vec3 at(float u){ float g = grow(), a = position.z * 6.283 + seed.x * .7 + u * (1.5 + seed.y * 1.5) * (seed.z > .5 ? 1. : -1.) + burst * .32;
      float r = g * (.12 + (1.5 + 2.5 * seed.w) * pow(max(u, 0.), 1.1));
      float up = g * u * (.05 + .8 * seed.y) - g * u * u * .5 * seed.z + burst * .13 * u;
      return vec3(cos(a) * r * 1.25 + .1 * sin(u * 8. + clock * .9 + seed.x * 6.) * g, 2.6 + up + sin(a) * r * .66 + .08 * sin(u * 11. - clock + seed.w * 7.) * g, sin(a * 1.3) * r * .4 + .25); }
    float wide(float u){ return (.03 + .46 * pow(max(u, 0.), .75) * (.5 + seed.w)) * grow(); }
    float turn(float u){ return seed.x * 3.14 + u * 1.6 * (seed.y - .5) + .4 * sin(u * 4. + clock * .5); }`, `
      a *= smoothstep(0., .05, k.x) * smoothstep(1., .45, k.x);
      a *= smoothstep(0., .1, burst) * exp(-burst * .95) * 1.15;
      vec3 honey = mix(vec3(.83, .50, .14), vec3(.97, .78, .38), smoothstep(.1, .6, a)), leaf = mix(vec3(.38, .53, .22), vec3(.70, .77, .42), smoothstep(.1, .6, a));
      c = mix(honey, leaf, step(.68, s.z));
      gl_FragColor = vec4(c, clamp(a, 0., .8));`)

  // Làn khói còn vương lại ở đầu trang
  const calm = ribbon(strips(2, 130, 8), u, `
    vec3 at(float u){ float t = clock * .55 + seed.x * 6.;
      float loose = pow(max(u, 0.), 1.25);
      // "Lan xa": từ sau cổ chai trôi về phía slogan
      return vec3(-u * 5.6, 2.35 + .5 * u + (.42 * sin(u * 5. - t) + .14 * sin(u * 11. - t * 1.6)) * loose * (.6 + seed.y), -.55); }
    float wide(float u){ return .03 + .34 * u * (.6 + .6 * seed.z); }
    float turn(float u){ return .5 * sin(u * 5. - clock * .4 + seed.x * 6.); }`, `
      a *= smoothstep(0., .1, k.x) * smoothstep(1., .3, k.x) * calm * .62;
      c = mix(vec3(.80, .50, .18), vec3(.95, .76, .40), smoothstep(.1, .7, a));
      gl_FragColor = vec4(c, clamp(a, 0., .7));`)

  // Hạt sáng
  const N = 620, start = new Float32Array(N * 3), seed = new Float32Array(N * 4)
  for (let i = 0; i < N * 4; i++) seed[i] = Math.random()
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(start, 3))
  g.setAttribute('seed', new T.BufferAttribute(seed, 4))
  const motes = new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec4 seed; uniform float burst, clock, scale; varying float a, tint, blur; void main(){
      float age = max(0., burst - .12 * seed.w), g = 1. - exp(-age * (2.2 + 2.6 * seed.y));
      float t = seed.x * 6.283, r = g * (.3 + 3.3 * pow(seed.y, .8));
      vec3 p = vec3(cos(t) * r * 1.15, 2.7 + sin(t) * r * .62 + age * (.12 + .3 * seed.z), .3 + (seed.w - .5) * 1.6 * g);
      p.x += .12 * sin(clock * .9 + seed.z * 20.) * g; p.y += .08 * sin(clock * 1.2 + seed.x * 30.) * g;
      blur = pow(seed.z, 7.); tint = seed.w;
      a = smoothstep(0., .06, age) * exp(-age * (.75 + 1.1 * seed.x)) * (.65 + .35 * sin(clock * 5. + seed.w * 40.)) * mix(1., .4, blur);
      gl_PointSize = scale * mix(.022 + .038 * seed.x, .19, blur);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying float a, tint, blur; void main(){ float d = length(gl_PointCoord - .5) * 2.;
      float core = smoothstep(.55, .1, d), halo = exp(-d * d * 5.) * .5, disc = smoothstep(1., .3, d) * .55;
      vec3 c = blur > .35 ? vec3(1., .86, .52) : tint > .8 ? vec3(.45, .60, .25) : mix(vec3(.80, .46, .10), vec3(.98, .80, .40), core * tint * 1.2);
      gl_FragColor = vec4(c, a * mix(max(core, halo * (1. - smoothstep(.8, 1., d))), disc, step(.35, blur))); }`,
  }))
  motes.frustumCulled = false
  motes.renderOrder = 8
  root.add(coil, plume, calm, motes)
  return {
    root, u,
    show(step, burst) {
      coil.visible = u.coil.value > 0 && burst < 1.1
      plume.visible = burst > 0 && burst < 6
      motes.visible = burst > 0 && burst < 7
      calm.visible = u.calm.value > 0.01
    },
  }
}
