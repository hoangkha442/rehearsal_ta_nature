import * as T from 'three'
import shadeArt from '../assets/shade.webp'
import { makeBottle } from './bottle'
import { makePlants } from './plants'
import { makeSpray } from './spray'

export const RELEASE = 1500 // ms, từ lần chạm 3 đến khi chuyển cảnh
export const TRAVEL = 1300 // ms, chai về vị trí đầu trang
const SKIP = 700 // ms, khi bấm Bỏ qua
const TURN = 1.05 // góc xoay đầu xịt sang trái, về phía slogan
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const glide = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10) }
const follow = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt))

// Phòng chụp nhỏ chỉ để soi bóng lên thủy tinh và nhựa.
function studio(renderer) {
  const room = new T.Scene()
  const panel = (w, h, power, x, y, z, tone = '#fff6e8') => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(tone).multiplyScalar(power), side: T.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  room.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: '#8b8475', side: T.BackSide })))
  panel(4, 12, 9, -8, 2, 4.5)
  panel(1.4, 11, 7, 8.5, 2, 3)
  panel(9, 9, 3.4, 0, 11, 2)
  panel(3, 8, 3, 6, 1, -8, '#ffd9a0')
  panel(16, 5, 0.9, 0, -8, 3, '#f1dfbd')
  const pmrem = new T.PMREMGenerator(renderer)
  const map = pmrem.fromScene(room, 0.02).texture
  pmrem.dispose()
  return map
}

export function createScene(canvas, { still = false } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: still })
  renderer.setClearColor(0, 0)
  renderer.autoClear = false
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = true
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(20, 1, 1, 60)
  scene.environment = studio(renderer)
  scene.environmentIntensity = 0.72
  const sun = new T.DirectionalLight('#fff1d8', 1.75)
  sun.position.set(-4.5, 7.5, 5.5)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3.5, bottom: -3, near: 1, far: 20 })
  sun.shadow.radius = 7
  sun.shadow.bias = -0.0008
  sun.shadow.normalBias = 0.02
  scene.add(sun)

  const clock = { value: 0 }, gust = { value: 0 }
  const { root: bottle, pump, lid, glaze, sheen } = makeBottle(renderer.capabilities.getMaxAnisotropy())
  const plants = makePlants(clock, gust)
  const spray = makeSpray()
  scene.add(bottle, plants, spray.haze, spray.drops)

  // Bệ tròn màu kem
  const stone = new T.MeshStandardMaterial({ color: '#fdfbf6', roughness: 0.95, envMapIntensity: 0.9 })
  const plinth = new T.Mesh(new T.LatheGeometry([[1.47, -0.2], [1.48, -0.19], [1.48, -0.03], [1.468, -0.008], [1.44, 0], [0, 0]].map((p) => new T.Vector2(...p)), 128), stone)
  plinth.receiveShadow = true
  scene.add(plinth)
  const blob = (w, d, y, strength) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { strength: { value: strength } },
      vertexShader: 'varying vec2 k; void main(){ k = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 k; uniform float strength; void main(){ float d = length(k); gl_FragColor = vec4(.32, .19, .07, strength * pow(max(0., 1. - d), 1.7)); }',
    }))
    m.rotation.x = -Math.PI / 2
    m.position.y = y
    scene.add(m)
    return m
  }
  const contact = blob(1.35, 1.2, 0.004, 0.75)
  contact.renderOrder = 1
  const under = blob(4.6, 4, -0.2, 0.42)
  under.position.x = 0.22
  under.renderOrder = -1

  // Nắng ấm và bóng lá trên tường, vẽ phủ toàn màn phía sau mọi thứ.
  const shade = new T.TextureLoader().load(shadeArt)
  const wall = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { clock, gust, shade: { value: shade }, spot: { value: new T.Vector3() }, size: { value: new T.Vector2(1, 1) }, fresh: { value: 0 }, lit: { value: still ? 1 : 0 } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D shade; uniform vec3 spot; uniform vec2 size; uniform float clock, gust, fresh, lit;
      float leaves(vec2 p, float t){ p.x += .012 * sin(t + p.y * 5.) + gust * .02 * sin(p.y * 9. + t * 6.); return texture2D(shade, clamp(p, 0., 1.)).a * smoothstep(0., .08, p.x) * smoothstep(1., .92, p.x) * smoothstep(0., .4, p.y) * smoothstep(1., .96, p.y); }
      void main(){
        vec2 p = (gl_FragCoord.xy - spot.xy) / spot.z;       // 1 = chiều cao chai, gốc ở giữa chai
        float d = length(p * vec2(.8, 1.));
        float sun = exp(-d * d * 2.6) * .55;
        // Mảng xanh non lan dần từ cổ chai, mép rất mềm
        float r = length((p - vec2(0., .22)) * vec2(.72, .95)), reach = .35 + 1.25 * fresh;
        float green = fresh * .92 * (1. - smoothstep(reach * .1, reach, r));
        vec3 c = mix(vec3(1., .972, .89), mix(vec3(.84, .905, .79), vec3(.725, .835, .695), green * .6), clamp(green * 2.2, 0., 1.));
        float a = max(sun * (1. - green), green);
        float s = leaves(mat2(.94, .34, -.34, .94) * (p - vec2(-1.36, -.42)) * vec2(.62, 1.05), clock * .7) * .8
                + leaves(mat2(-.97, .26, .26, .97) * (p - vec2(1.5, -.2)) * vec2(.52, .86), clock * .6 + 2.) * .6;
        s *= .15 * smoothstep(-.62, -.2, p.y);
        c = mix(c, mix(vec3(.50, .45, .26), vec3(.30, .47, .36), fresh), s / max(s + a, .001)); a = a + s * (1. - a);
        // Hòa vào nền kem ở mép dưới của khung
        a *= smoothstep(0., .2, gl_FragCoord.y / size.y) * lit;
        a += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 200.;
        gl_FragColor = vec4(c, clamp(a, 0., 1.)); }`,
  }))
  wall.frustumCulled = false
  const behind = new T.Scene()
  behind.add(wall)

  let width = 1, height = 1, density = 1
  const shot = { x: 0, y: 0, size: 1 }, from = { ...shot }, to = { ...shot }
  let moved = -1e9, opened = false
  const beats = [-1e9, -1e9, -1e9]
  let step = 0, px = 0, py = 0, mx = 0, my = 0, last = 0, frame = 0, running = false, slow = 0, fire = 1e12, popped = false
  const before = { x: 0, y: 0 }

  // Đặt chai đúng vào khung DOM: chiều cao 3 đơn vị khớp với `size` px, phối cảnh không đổi theo màn hình.
  const D = 15
  function aim() {
    camera.fov = (360 / Math.PI) * Math.atan((1.5 * height) / (shot.size * D))
    camera.aspect = width / height
    camera.position.set(0, 1.5 + 1.35, Math.sqrt(D * D - 1.35 * 1.35))
    camera.lookAt(0, 1.5, 0)
    camera.setViewOffset(width, height, width / 2 - shot.x, height / 2 - shot.y, width, height)
    const ratio = renderer.getPixelRatio()
    wall.material.uniforms.spot.value.set(shot.x * ratio, (height - shot.y) * ratio, shot.size * ratio)
    wall.material.uniforms.size.value.set(width * ratio, height * ratio)
    spray.u.scale.value = (shot.size * ratio) / 3
    spray.u.screen.value.set(width * ratio, height * ratio)
  }

  const nozzle = new T.Vector3(), aim3 = new T.Vector3()
  const spring = (stiff, damp) => ({ x: 0, v: 0, step(to, dt) { for (let i = 0; i < 3; i++) { this.v += ((to - this.x) * stiff * stiff - 2 * damp * stiff * this.v) * (dt / 3); this.x += this.v * (dt / 3) } return this.x } })
  const tilt = spring(5.2, 0.42), sway = spring(3.4, 0.3), press = spring(13, 0.85), uncap = spring(4.6, 1), turn = spring(4.2, 0.95)
  const bell = (t, long) => (t > 0 && t < long ? Math.sin((Math.PI * t) / long) ** 2 : 0)

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    clock.value += dt
    const k = glide(0, step === 3 ? TRAVEL : SKIP, now - moved)
    for (const key of ['x', 'y', 'size']) shot[key] = from[key] + (to[key] - from[key]) * k
    const [t1, t2, t3] = beats.map((t) => (now - t) / 1000)
    mx = follow(mx, px, 3, dt)
    my = follow(my, py, 3, dt)

    // Mọi chuyển động đi qua lò xo: nhịp sau nối vào nhịp trước, không bao giờ khựng lại.
    // `tf` tính từ lúc bắt đầu phun. Chạm dồn thì chờ nắp ra khỏi đầu xịt đã.
    const tf = step === 3 ? (now - fire) / 1000 : -1e6
    const lean = tilt.step(-0.17 * bell(t1, 0.9) + 0.05 * bell(t2, 1.1) - 0.045 * bell(tf + 0.1, 1.5), dt)
    const sail = Math.sin(Math.PI * k) * (opened ? 1 : 0)
    bottle.rotation.z = lean - 0.04 * sail
    bottle.rotation.y = mx * 0.24 + 0.09 * Math.sin(clock.value * 0.45) * (still ? 0 : 1) + lean * 0.7
    bottle.position.y = 0.05 * sail
    const shine = clamp(t1 / 1.25)
    sheen.visible = shine < 1
    sheen.material.uniforms.sweep.value = -1.5 + 3 * glide(0, 1, shine)
    sheen.material.uniforms.glow.value = Math.sin(Math.PI * shine)

    // Chạm 2: nắp nhấc khỏi chai rồi mờ đi, đầu xịt xoay sang bên. Xịt xong thì xoay về, đậy nắp lại như cũ.
    const using = step === 2 ? !opened : step === 3
    const off = uncap.step(using && tf < 3.6 ? 1 : 0, dt)
    lid.position.set(0.22 * off * off, 2.15 + 0.95 * off, 0)
    lid.rotation.z = -0.2 * off * off
    lid.visible = off < 0.97
    glaze.value = 1 - glide(0.4, 0.95, off)
    pump.rotation.y = -(width < height ? 0.62 : TURN) * turn.step(using && tf < 3 ? 1 : 0, dt)

    // Chạm 3: đầu bơm nhún xuống, tia nước phun ra, tay thả thì đầu bơm từ từ nổi lên.
    pump.position.y = -0.075 * press.step(tf > -0.18 && tf < 0.9 ? 1 : 0, dt)
    gust.value = sway.step(0.1 * bell(t1, 1) + 0.24 * bell(t2, 1.5) + 0.5 * bell(tf, 2.2), dt)

    // Nền ngả dần sang xanh non để giọt nước trắng hiện ra
    const wash = wall.material.uniforms.fresh
    wash.value = follow(wash.value, opened ? 0.62 : [0, 0.22, 0.62, 1][step], step === 3 && !opened ? 1.9 : 1.15, dt)

    const { lit } = wall.material.uniforms
    if (running) lit.value = follow(lit.value, 1, 1.6, dt) // nắng lên dần khi cảnh 3D thay ảnh tĩnh
    aim()
    camera.position.x += mx * 0.35
    camera.position.y -= my * 0.18
    camera.lookAt(0, 1.5, 0)
    camera.updateMatrixWorld()
    if (dt > 0) {
      bottle.updateMatrixWorld(true)
      // Chai di chuyển thì giọt nước vẫn ở lại trong không khí
      const unit = shot.size / 3
      const flow = glide(0, 0.16, tf) * (1 - glide(0.6, 1.1, tf))
      spray.step(dt, clock.value, (-(shot.x - before.x) / unit) * 0.8, ((shot.y - before.y) / unit) * 0.8)
      if (flow > 0.01) {
        pump.localToWorld(nozzle.set(0, 2.752, 0.25))
        pump.localToWorld(aim3.set(0, 2.752 + 0.1, 1.25)).sub(nozzle).normalize()
        spray.jet(nozzle, aim3, dt * (width < height ? 0.7 : 1), flow, clamp(shot.x / unit / 3.2, 0.62, 1), width < height ? 1.75 : 1.35)
      }
      if (popped && t2 > 0.22) { popped = false; spray.puff(bottle.localToWorld(nozzle.set(0, 2.6, 0)), 70, 0.3, 0.75) }
    }
    before.x = shot.x; before.y = shot.y
    paint()

    // Máy yếu: giảm độ nét thay vì giật.
    if (!still && dt > 0.028) { if (++slow > 40 && density > 0.55) { density *= 0.8; slow = 0; resolution() } } else slow = Math.max(0, slow - 1)
  }
  function paint() {
    renderer.clear()
    renderer.render(behind, camera)
    renderer.render(scene, camera)
  }
  function loop(now) {
    if (!running) return
    draw(now)
    frame = requestAnimationFrame(loop)
  }
  function resolution() {
    renderer.setPixelRatio(still || Math.min(window.devicePixelRatio || 1, 2) * density)
    renderer.setSize(width, height, false)
  }
  const now = () => performance.now()
  return {
    // `slot` là khung chai trong DOM, tính từ góc trên trái của canvas.
    place(w, h, slot, animate) {
      if (w !== width || h !== height) { width = w; height = h; resolution() }
      Object.assign(from, shot)
      Object.assign(to, slot)
      moved = animate ? now() : -1e9
      if (!animate) { Object.assign(shot, slot); before.x = shot.x; before.y = shot.y }
    },
    beat(n) {
      step = n
      if (n) {
        beats[n - 1] = now()
        if (n === 2) popped = true
        if (n === 3) fire = Math.max(now() + 220, beats[1] + 750)
      } else {
        beats.fill(-1e9)
        fire = 1e12
        popped = false
        spray.clear()
        for (const s of [tilt, sway, press, uncap, turn]) s.x = s.v = 0
      }
    },
    open(value) { opened = value },
    point(x, y) { px = x; py = y },
    run(on) {
      if (on === running) return
      running = on
      cancelAnimationFrame(frame)
      if (on) { last = now(); frame = requestAnimationFrame(loop) }
    },
    // Dịch shader và tải ảnh trước khi hiện, để lần chạm đầu không khựng.
    async warm() {
      await Promise.all([shade, bottle.children[1].material.map].map((t) => new Promise((done) => {
        const check = () => (t.image?.complete && t.image.naturalWidth ? done() : setTimeout(check, 16))
        check()
      })))
      spray.haze.visible = spray.drops.visible = true
      sheen.visible = true
      aim()
      renderer.compile(scene, camera)
      paint()
      last = now()
      draw(last)
    },
    only({ bottle: b = true, plants: p = true, wall: w = true, plinth: s = true, shadow = true }) {
      bottle.visible = b; plants.visible = p; wall.visible = w; plinth.visible = s; under.visible = contact.visible = shadow
    },
    draw: () => draw(now()),
    dispose() { running = false; cancelAnimationFrame(frame); renderer.dispose() },
  }
}
