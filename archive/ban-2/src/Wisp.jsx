import { useEffect, useRef } from 'react'

const vertex = 'attribute vec2 p; varying vec2 k; void main(){ k = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }'
// Vài sợi hương bốc lên từ sản phẩm, mỗi mùi một màu, một nhịp và một độ mảnh.
const fragment = `precision highp float; varying vec2 k; uniform float t, fine, ratio; uniform vec3 colour;
  void main(){
    float y = k.y, x = (k.x - .5) * ratio, a = 0.;
    for (int i = 0; i < 4; i++) {
      float n = float(i), rise = max(0., y - .2), q = y * (3.5 + n * .6) - t * (.55 + n * .08) + n * 2.1;
      float path = (.34 * sin(q) + .1 * sin(q * 2. + n)) * rise + (n - 1.5) * .34 * rise;
      float w = (.016 + .12 * rise * rise) / fine, d = (x - path) / w;
      float sheet = .5 + .5 * sin(d * 2.2 + q * 1.4);
      a += exp(-d * d * .8) * (.3 + .7 * sheet) * .6;
    }
    a *= smoothstep(.2, .42, y) * smoothstep(1.02, .76, y);
    a = 1. - exp(-a * 1.25);
    gl_FragColor = vec4(colour * a, a) * .72;
  }`

export function Wisp({ colour, pace, fine }) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false })
    if (!gl) return
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type)
      gl.shaderSource(s, source)
      gl.compileShader(s)
      gl.attachShader(program, s)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0)
    const at = (name) => gl.getUniformLocation(program, name)
    const time = at('t'), ratio = at('ratio')
    gl.uniform3fv(at('colour'), colour)
    gl.uniform1f(at('fine'), fine)
    let frame, inside = false
    const draw = (now) => {
      const w = Math.round(canvas.clientWidth * 0.75), h = Math.round(canvas.clientHeight * 0.75)
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      gl.viewport(0, 0, w, h)
      gl.uniform1f(time, (now / 1000) * pace)
      gl.uniform1f(ratio, w / Math.max(1, h))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      frame = inside ? requestAnimationFrame(draw) : 0
    }
    const watch = new IntersectionObserver(([e]) => {
      inside = e.isIntersecting
      cancelAnimationFrame(frame)
      if (inside) frame = requestAnimationFrame(draw)
    })
    watch.observe(canvas)
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [])
  return <canvas className="wisp" ref={ref} aria-hidden="true" />
}
