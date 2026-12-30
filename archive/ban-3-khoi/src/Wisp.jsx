import { useEffect, useRef } from 'react'
import * as T from 'three'
import { makeMist } from './scene/mist'

// Cùng bộ mô phỏng hơi sương như màn mở. Chỉ có một khung vẽ, thẻ nào được chọn thì khung chuyển sang thẻ đó.
let engine
function getEngine() {
  if (engine !== undefined) return engine
  engine = null
  try {
    const canvas = document.createElement('canvas')
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: false, depth: false })
    renderer.setClearColor(0, 0)
    if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) return engine
    const mist = makeMist(renderer, 0.6), scene = new T.Scene()
    scene.add(mist.back)
    engine = { canvas, renderer, mist, scene, camera: new T.Camera() }
    canvas.addEventListener('webglcontextlost', () => canvas.remove())
  } catch { /* không có WebGL: thẻ chỉ còn mảng màu */ }
  return engine
}

export function Wisp({ pace, spread, power }) {
  const host = useRef(null)
  useEffect(() => {
    const box = host.current
    let frame = 0, last = 0, time = 0, before = null, on = false, w = 0, h = 0
    const draw = (now) => {
      const { renderer, mist, scene, camera } = engine
      const dt = Math.min(0.04, (now - last) / 1000)
      last = now
      time += dt * pace
      const cw = Math.max(1, box.clientWidth), ch = Math.max(1, box.clientHeight)
      if (Math.abs(cw - w) > 1 || Math.abs(ch - h) > 1) {
        // Trong lúc thẻ đang nở rộng chỉ đổi khung hiển thị, bộ mô phỏng đổi cỡ sau
        w = cw; h = ch
        renderer.setPixelRatio(1)
        renderer.setSize(w, h, false)
        mist.resize(w, h)
      }
      // Hơi thoát ra sau vai chai rồi bốc lên, hướng gió đổi rất chậm
      const swell = Math.min(1, time / 1.2) * power
      const to = { x: 0.5 + 0.07 * Math.sin(time * 0.8), y: 0.52 }
      const lean = Math.sin(time * 0.55) + 0.5 * Math.sin(time * 1.27 + 2)
      if (dt) mist.step(dt, time, [{ from: before || to, to, vx: 0.22 * spread * lean * pace, vy: 0.34 * pace, r: 0.045 * spread, open: 1.2, back: 7 * swell }], 0.38)
      before = to
      renderer.clear()
      renderer.render(scene, camera)
      frame = on ? requestAnimationFrame(draw) : 0
    }
    const play = () => {
      cancelAnimationFrame(frame)
      if (!on || !getEngine()) return
      if (engine.canvas.parentNode !== box) { box.append(engine.canvas); engine.mist.clear() }
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }
    const watch = new IntersectionObserver(([e]) => { on = e.isIntersecting; play() })
    watch.observe(box)
    // Chuẩn bị sẵn khi trang đã yên, để lúc cuộn xuống không khựng
    const ready = setTimeout(getEngine, 5000)
    return () => { on = false; clearTimeout(ready); cancelAnimationFrame(frame); watch.disconnect() }
  }, [])
  return <span className="wisp" ref={host} aria-hidden="true" />
}
