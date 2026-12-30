import * as T from 'three'
import labelArt from '../assets/label.webp'

// Chai xịt 10 ml, dựng theo tỉ lệ ảnh sản phẩm. Cả chai cao 3 đơn vị, đáy ở y = 0.
const v2 = (list) => list.map(([x, y]) => new T.Vector2(x, y))
const smooth = (list, n) => new T.SplineCurve(v2(list)).getPoints(n)

const GLASS = [
  ...v2([[0, 0.012], [0.3, 0.012], [0.335, 0]]),
  ...smooth([[0.35, 0], [0.392, 0.014], [0.415, 0.05], [0.42, 0.1]], 8),
  ...smooth([[0.42, 1.14], [0.418, 1.19], [0.398, 1.27], [0.355, 1.35], [0.317, 1.415], [0.304, 1.46]], 22),
  ...smooth([[0.306, 1.475], [0.33, 1.492], [0.336, 1.52], [0.33, 1.548], [0.306, 1.562]], 10),
  ...v2([[0.3, 1.57], [0.3, 1.66]]),
]

// Thủy tinh nâu: tối ở mép, ánh hổ phách ở giữa nơi ánh sáng xuyên qua.
function amberGlass() {
  const material = new T.MeshPhysicalMaterial({ color: '#170803', roughness: 0.09, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.15 })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying float vHigh;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y;')
    shader.fragmentShader = 'varying float vHigh;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      {
        float face = clamp(dot(normalize(vViewPosition), normal), 0., 1.);
        float oil = 1. - smoothstep(1.262, 1.276, vHigh + .012 * (1. - face));
        float through = pow(face, 2.2) * (.35 + .65 * smoothstep(1.02, 1.2, vHigh));
        vec3 amber = mix(vec3(.60, .185, .022), vec3(.40, .10, .012), oil);
        totalEmissiveRadiance += amber * through * (1. - .55 * smoothstep(1.36, 1.5, vHigh));
        totalEmissiveRadiance += vec3(.9, .36, .06) * .55 * exp(-pow((vHigh - 1.268) / .007, 2.)) * face;
      }`)
  }
  return material
}

// Vỏ nắp trong: viền xám để thấy được trên nền kem, hai vệt sáng dọc.
function clearPlastic(glaze) {
  return new T.ShaderMaterial({
    uniforms: { glaze }, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `varying vec3 n; varying float y; void main(){ n = normalize(normalMatrix * normal); y = position.y;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float glaze; varying vec3 n; varying float y; void main(){
      vec3 m = normalize(n); if(!gl_FrontFacing) m = -m;
      float rim = pow(1. - abs(m.z), 2.4);
      float glint = smoothstep(.1, .0, abs(m.x + .62)) * .75 + smoothstep(.05, .0, abs(m.x - .74)) * .6 + smoothstep(.45, 1., m.y) * .6;
      glint *= gl_FrontFacing ? 1. : .25;
      vec3 c = mix(vec3(.56, .58, .56), vec3(1.), clamp(glint, 0., 1.));
      gl_FragColor = vec4(c, glaze * clamp(.045 + rim * .62 + glint * .62, 0., .92)); }`,
  })
}

function ribbed(radius, height, ribs) {
  const geometry = new T.CylinderGeometry(radius, radius, height, ribs * 6, 1, true)
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const wave = Math.cos(Math.atan2(p.getX(i), p.getZ(i)) * ribs)
    const r = radius + 0.0065 * Math.tanh(wave * 2.2)
    const k = r / Math.hypot(p.getX(i), p.getZ(i))
    p.setX(i, p.getX(i) * k)
    p.setZ(i, p.getZ(i) * k)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function makeBottle(maxAnisotropy) {
  const root = new T.Group()
  const add = (parent, geometry, material, y = 0, z = 0) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(0, y, z)
    m.castShadow = true
    parent.add(m)
    return m
  }
  const lathe = (points, n = 96) => new T.LatheGeometry(v2(points), n)
  const black = new T.MeshPhysicalMaterial({ color: '#0d0e10', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 })
  const soft = new T.MeshPhysicalMaterial({ color: '#1b1d22', roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.3 })

  add(root, new T.LatheGeometry(GLASS, 128), amberGlass())

  const art = new T.TextureLoader().load(labelArt)
  art.colorSpace = T.SRGBColorSpace
  art.anisotropy = maxAnisotropy
  const label = add(root, new T.CylinderGeometry(0.4225, 0.4225, 1.038, 128, 1, true, Math.PI),
    new T.MeshPhysicalMaterial({ map: art, roughness: 0.6, clearcoat: 0.22, clearcoatRoughness: 0.35, envMapIntensity: 0.8 }), 0.625)
  label.castShadow = false

  // Cổ xoáy
  add(root, lathe([[0.3, 1.575], [0.352, 1.575], [0.36, 1.583], [0.36, 1.625], [0.35, 1.635], [0.34, 1.64]]), black)
  add(root, ribbed(0.35, 0.49, 60), black, 1.88)
  add(root, lathe([[0.352, 2.12], [0.349, 2.135], [0.338, 2.145], [0.28, 2.147]]), black)

  // Đầu xịt, nhún xuống khi mở hương
  const pump = new T.Group()
  root.add(pump)
  add(pump, lathe([[0.278, 2.14], [0.276, 2.385], [0.268, 2.4], [0.236, 2.402]]), soft)
  add(pump, lathe([[0.234, 2.4], [0.228, 2.845], [0.222, 2.868], [0.205, 2.882], [0, 2.886]]), soft)
  const face = add(pump, new T.CylinderGeometry(0.082, 0.086, 0.02, 48), new T.MeshStandardMaterial({ color: '#7d8084', roughness: 0.5 }), 2.752, 0.226)
  face.rotation.x = Math.PI / 2
  const hole = add(pump, new T.CylinderGeometry(0.015, 0.015, 0.022, 20), new T.MeshStandardMaterial({ color: '#2b2d31' }), 2.752, 0.228)
  hole.rotation.x = Math.PI / 2

  const lid = new T.Group(), glaze = { value: 1 }
  root.add(lid)
  lid.position.y = 2.15
  const shell = add(lid, lathe([[0.31, 0], [0.305, 0.78], [0.3, 0.818], [0.28, 0.842], [0.24, 0.85], [0, 0.85]]), clearPlastic(glaze))
  shell.castShadow = false
  shell.renderOrder = 6

  // Vệt sáng lướt qua thân ở lần chạm đầu
  const sheen = new T.Mesh(new T.LatheGeometry(GLASS.slice(8).map((p) => new T.Vector2(p.x + 0.006, p.y)), 128), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { sweep: { value: -2 }, glow: { value: 0 } },
    vertexShader: `varying vec3 n; varying float y; void main(){ n = normalize(normalMatrix * normal); y = position.y;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float sweep, glow; varying vec3 n; varying float y; void main(){
      float at = normalize(n).x - sweep + (y - .8) * .22;
      float a = (exp(-at * at * 11.) * .5 + exp(-pow(at + .34, 2.) * 60.) * .22) * glow;
      gl_FragColor = vec4(1., .985, .93, a); }`,
  }))
  sheen.renderOrder = 5
  sheen.visible = false
  root.add(sheen)
  return { root, pump, lid, glaze, sheen }
}
