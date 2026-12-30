import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createScene } from './scene/index.js'
import poster from './assets/poster.webp'

// Ảnh tĩnh chụp từ chính cảnh 3D, nằm sẵn trong khung. Cảnh 3D thay vào khi đã sẵn sàng,
// nên trang không bao giờ trắng và không cần màn hình chờ.
export function Stage({ step, open, reduced }) {
  const canvas = useRef(null), slot = useRef(null), engine = useRef(null), latest = useRef({ step, open })
  const [live, setLive] = useState(false)
  latest.current = { step, open }

  const place = (animate) => {
    const box = canvas.current.getBoundingClientRect(), s = slot.current.getBoundingClientRect()
    engine.current?.place(box.width, box.height,
      { x: s.left - box.left + s.width / 2, y: s.top - box.top + s.height / 2, size: s.height }, animate)
  }

  useEffect(() => {
    if (reduced) return
    let gone = false, inside = true
    const node = canvas.current
    const running = () => engine.current?.run(inside && !document.hidden)
    const drop = () => {
      engine.current?.dispose()
      engine.current = null
      if (!gone) setLive(false)
    }
    const lost = (e) => { e.preventDefault(); drop() }
    const watch = new IntersectionObserver(([e]) => { inside = e.isIntersecting; running() })
    const resize = new ResizeObserver(() => place(false))
    const point = (e) => {
      if (e.pointerType !== 'touch') engine.current?.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1)
    }
    // Để trình duyệt vẽ xong khung đầu tiên rồi mới dựng 3D.
    const start = setTimeout(async () => {
      try {
        const scene = createScene(node)
        engine.current = scene
        place(false)
        await scene.warm()
        if (gone || engine.current !== scene) return
        scene.open(latest.current.open)
        if (latest.current.step) scene.beat(latest.current.step)
        place(false)
        setLive(true)
        running()
        watch.observe(node)
        resize.observe(node)
        window.addEventListener('pointermove', point)
        document.addEventListener('visibilitychange', running)
        document.fonts.ready.then(() => { if (!gone) place(false) })
      } catch { drop() }
    }, 30)
    node.addEventListener('webglcontextlost', lost)
    return () => {
      gone = true
      clearTimeout(start)
      watch.disconnect()
      resize.disconnect()
      window.removeEventListener('pointermove', point)
      document.removeEventListener('visibilitychange', running)
      node.removeEventListener('webglcontextlost', lost)
      drop()
    }
  }, [reduced])

  useLayoutEffect(() => { engine.current?.beat(step) }, [step])
  useLayoutEffect(() => {
    engine.current?.open(open)
    place(open)
  }, [open])

  return <div className={'scene' + (live ? ' live' : '')}>
    <canvas ref={canvas} aria-hidden="true" />
    <div className="slot" ref={slot} role="img" aria-label="Chai xịt tinh dầu Sả Java 10 ml">
      <img className="poster" src={poster} alt="" draggable="false" />
      {!live && step >= 2 && <span className={'mist mist-' + step} />}
    </div>
  </div>
}
