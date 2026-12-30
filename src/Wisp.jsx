import { useEffect, useRef } from 'react'
import * as T from 'three'
import { makeSpray } from './scene/spray'

// Cùng loại giọt nước như màn mở: chọn thẻ thì sương li ti hiện ra quanh sản phẩm rồi lơ lửng.
// Chỉ có một khung vẽ, thẻ nào được chọn thì khung chuyển sang thẻ đó.
let engine
function getEngine() {
  if (engine !== undefined) return engine
  engine = null
  try {
    const canvas = document.createElement('canvas')
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: false, depth: false })
    renderer.setClearColor(0, 0)
    const spray = makeSpray(0.12), scene = new T.Scene(), camera = new T.PerspectiveCamera(20, 1, 1, 40)
    camera.position.z = 15
    scene.add(spray.haze, spray.drops)
    renderer.compile(scene, camera)
    engine = { canvas, renderer, spray, scene, camera }
    canvas.addEventListener('webglcontextlost', () => canvas.remove())
  } catch { /* không có WebGL: thẻ chỉ còn mảng màu */ }
  return engine
}

export function Wisp({ power }) {
  const host = useRef(null)
  useEffect(() => {
    const box = host.current, at = new T.Vector3()
    let frame = 0, last = 0, time = 0, owed = 0, on = false, w = 0, h = 0
    const draw = (now) => {
      const { renderer, spray, scene, camera } = engine
      const dt = Math.min(0.04, (now - last) / 1000)
      last = now
      time += dt
      const cw = Math.max(1, box.clientWidth), ch = Math.max(1, box.clientHeight)
      if (cw !== w || ch !== h) {
        w = cw; h = ch
        const ratio = Math.min(window.devicePixelRatio || 1, 2)
        renderer.setPixelRatio(ratio)
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.fov = (360 / Math.PI) * Math.atan(1.5 / 15) // khung cao 3 đơn vị
        camera.updateProjectionMatrix()
        spray.u.scale.value = (h * ratio) / 3
        spray.u.screen.value.set(w * ratio, h * ratio)
      }
      spray.step(dt, time)
      // Đợt đầu dày hơn một chút, sau đó thỉnh thoảng thêm vài giọt li ti
      const first = time < 1.6 ? Math.sin((Math.PI * time) / 1.6) ** 2 : 0
      owed += dt * power * (12 + 190 * first)
      for (; owed > 1; owed--) spray.puff(at.set((Math.random() - 0.5) * 1.7, 0.1 + Math.random() * 0.95, 0), 1, 0.25, 0.35)
      renderer.render(scene, camera)
      frame = on ? requestAnimationFrame(draw) : 0
    }
    const play = () => {
      cancelAnimationFrame(frame)
      if (!on || !getEngine()) return
      if (engine.canvas.parentNode !== box) { box.append(engine.canvas); engine.spray.clear() }
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }
    const watch = new IntersectionObserver(([e]) => { on = e.isIntersecting; play() }, { threshold: 0.3 })
    watch.observe(box)
    // Chuẩn bị sẵn khi trang đã yên, để lúc cuộn xuống không khựng
    const ready = setTimeout(getEngine, 5000)
    return () => { on = false; clearTimeout(ready); cancelAnimationFrame(frame); watch.disconnect() }
  }, [])
  return <span className="wisp" ref={host} aria-hidden="true" />
}
