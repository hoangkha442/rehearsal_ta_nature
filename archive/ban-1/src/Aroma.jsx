import { useEffect, useRef } from 'react'
import * as THREE from 'three'

// One scene unit is the bottle height. The emitter stays in the air at the
// original nozzle position when the camera reframes the product.
function createSpray(canvas, context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true })
  renderer.setClearColor(0, 0)
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1.2, 1.2, .52, -.78, .1, 10)
  camera.position.z = 3
  const density = { value: 1 }
  const geometry = new THREE.BufferGeometry()
  // A shared particle cloud. Large translucent sprites represent the mist,
  // smaller ones are individually lit droplets suspended in it.
  const seeds = new Float32Array(3200 * 3)
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random()
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3))
  const vertexShader = `
    uniform float elapsed, strength, resolution;
    varying float alpha, vapor, light;
    void main() {
      vec3 s = position;
      vapor = step(.91, s.z);
      float depth = fract(s.z * 17.3);
      float age = max(0., elapsed - .155 * s.z * s.z);
      float life = age / (.62 + .63 * depth + .19 * vapor);
      float angle = 6.283185 * s.x;
      vec2 dir = vec2(cos(angle), .53 * sin(angle));
      float spread = pow(s.y, .68);
      // Air drag slows the fine droplets first. The outer edge breaks up
      // as the plume drifts, with heavier drops settling toward the ground.
      float distanceOut = (1. - exp(-age * (4.8 - 1.8 * depth))) * spread * strength;
      vec2 p = dir * distanceOut;
      p.x += age * (.12 + .11 * depth) + .042 * sin(p.y * 15. + age * 4.) * distanceOut;
      p.y += .025 * sin(10. * p.x + age * 5.) * distanceOut
           + .13 * age * vapor - (.08 + .16 * depth) * age * age
           - .031 * smoothstep(0., .085, elapsed) * strength;
      float bokeh = pow(depth, 14.);
      float diameter = mix(.002 + .003 * s.y + .013 * bokeh, .08 + .25 * spread + age * .14, vapor);
      gl_PointSize = max(1., diameter * resolution * (.35 + .65 * smoothstep(0., .24, age)));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, depth, 1.);
      light = fract(s.z * 59.);
      alpha = smoothstep(.0, .14, age) * (1. - smoothstep(.21, 1., life))
            * (1. - smoothstep(.92, 1.16, abs(p.x))) * (1. - smoothstep(.34, .52, p.y))
            * mix(.73 - .35 * bokeh, .135, vapor) * strength;
    }`
  const fragmentShader = `
    varying float alpha, vapor, light;
    void main() {
      float d = length(gl_PointCoord - .5) * 2.;
      float softness = mix(1. - smoothstep(.14, 1., d), exp(-5. * d * d), vapor);
      vec3 shadow = mix(vec3(.81,.63,.39), vec3(.97,.83,.58), vapor);
      vec3 color = mix(shadow, vec3(1.,.998,.967), smoothstep(.025, .37, light));
      gl_FragColor = vec4(color, alpha * softness);
    }`
  const pulses = [.51, 1].map(strength => {
    const material = new THREE.ShaderMaterial({
      uniforms: { elapsed: {value: 2}, resolution: density, strength: {value: strength} },
      transparent: true, depthWrite: false, vertexShader, fragmentShader
    })
    const cloud = new THREE.Points(geometry, material)
    cloud.frustumCulled = false
    scene.add(cloud)
    return {cloud, start: -Infinity}
  })
  function resize() {
    const w = Math.min(1520, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)))
    density.value = w / 2.4
    if (canvas.width !== w) renderer.setSize(w, Math.round(w * 1.3 / 2.4), false)
  }
  resize()
  renderer.render(scene, camera) // compile before the first press
  let frame
  function render(now) {
    let active = false
    for (const {cloud, start} of pulses) {
      const age = (now - start) / 1150
      cloud.visible = age < 1.6
      if (cloud.visible) {
        cloud.material.uniforms.elapsed.value = Math.max(0, age)
        active = true
      }
    }
    renderer.render(scene, camera)
    if (active) frame = requestAnimationFrame(render)
    else canvas.style.visibility = 'hidden'
  }
  function play(step) {
    cancelAnimationFrame(frame)
    if (step < 2) {
      for (const pulse of pulses) pulse.start = -Infinity
      canvas.style.visibility = 'hidden'
      return
    }
    resize()
    const now = performance.now()
    pulses[step - 2].start = now + 25
    canvas.style.visibility = 'visible'
    render(now)
  }
  return { play, dispose() {
    cancelAnimationFrame(frame)
    geometry.dispose()
    for (const {cloud} of pulses) cloud.material.dispose()
    renderer.dispose()
  }}
}

export function Aroma({step, reduced}) {
  const ref = useRef(null)
  const engine = useRef(null)
  useEffect(() => {
    if (reduced) return
    const canvas = ref.current
    function fallback() {
      canvas.hidden = true
      engine.current?.dispose()
      engine.current = null
    }
    canvas.hidden = false
    canvas.addEventListener('webglcontextlost', fallback)
    try {
      const gl = canvas.getContext('webgl2', {alpha:true, antialias:false})
      if (gl) engine.current = createSpray(canvas, gl)
      else fallback()
    } catch { fallback() }
    return () => {
      canvas.removeEventListener('webglcontextlost', fallback)
      fallback()
    }
  }, [reduced])
  useEffect(() => { engine.current?.play(step) }, [step])
  return <div className="spray" aria-hidden="true">
    <canvas ref={ref}/>
    {step >= 2 && <div className="mist-fallback" key={step} />}
  </div>
}
