import * as THREE from 'three'

// Traced from your icon (1024px coordinates)
const PIECES = [
  { pts: [[405,192],[506,192],[250,621],[412,623],[384,727],[66,727]], from: '#c88bff', to: '#6a22d9', side: '#3b1583' },
  { pts: [[506,192],[640,385],[578,465],[430,323]], from: '#6b6fe0', to: '#3438a8', side: '#211c6e' },
  { pts: [[426,400],[665,727],[524,727],[453,622],[498,577],[312,577]], from: '#8a5cf0', to: '#2a22c4', side: '#1b1678' },
  { pts: [[762,282],[915,282],[729,497],[913,730],[743,730],[575,497]], from: '#5ed3f5', to: '#2b4fc4', side: '#173078' },
]

// Circuit traces: each list is one line with a node at its end
const TRACES = [
  [[95,698],[215,698],[240,675],[350,675]], [[130,672],[190,672],[215,650],[355,650]],
  [[170,710],[300,710],[318,695],[370,695]], [[150,640],[215,540],[215,500]],
  [[470,260],[540,345],[540,385]], [[500,250],[590,370],[590,410]],
  [[620,500],[760,690],[850,690]], [[650,485],[775,655],[870,660]], [[690,520],[690,560],[720,600]],
]

const at = (x, y, z) => new THREE.Vector3((x - 490) / 200, (460 - y) / 200, z)

// Every part of the hologram shares this: scan lines, glitch slices, flicker
export function holoMaterial(uniforms, { alpha = 1, points = 0, solid = false } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { ...uniforms, alpha: { value: alpha }, size: { value: points } },
    vertexShader: `uniform float time; uniform float glitch; uniform float scatter; uniform float size;
      varying vec3 p; varying vec3 n; varying vec3 v;
      float rnd(float x){ return fract(sin(x * 91.7) * 43758.5); }
      void main(){ p = position; vec3 q = position;
        float slice = floor(q.y * 9.0) + floor(time * 14.0);
        q.x += step(0.8, rnd(slice)) * (rnd(slice + 3.0) - 0.5) * glitch;
        ${points ? 'q += (vec3(rnd(q.x + q.y), rnd(q.y + q.z + 1.0), rnd(q.x - q.y + 2.0)) - 0.5) * scatter * 6.0;' : ''}
        vec4 m = modelViewMatrix * vec4(q, 1.0); v = -m.xyz; n = normalMatrix * normal;
        gl_PointSize = size * 9.0 / -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float time; uniform float alpha; varying vec3 p; varying vec3 n; varying vec3 v;
      void main(){
        vec3 c = mix(vec3(0.72,0.36,1.0), vec3(0.2,0.8,1.0), smoothstep(-1.8, 1.8, p.x));
        float scan = 0.55 + 0.45 * step(0.45, fract(p.y * 16.0 - time * 1.6));
        float sweep = smoothstep(0.16, 0.0, abs(p.y - (mod(time * 1.2, 5.0) - 2.5)));
        float a = alpha;
        ${solid ? 'float rim = 1.0 - abs(dot(normalize(n), normalize(v))); a *= (0.55 + rim) * scan; vec2 g = abs(fract(p.xy * 7.0) - 0.5); a += step(0.46, max(g.x, g.y)) * 0.08;' : ''}
        a = (a + sweep * alpha) * (0.93 + 0.07 * sin(time * 37.0));
        gl_FragColor = vec4(c + sweep * 0.6, a); }`,
  })
}

// Flat brand colours: no lights, sweeps or glow on the logo
export function createKernelLogo() {
  const logo = new THREE.Group()
  const flat = (points, color, opacity) => logo.add(new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, opacity, transparent: true })
  ))

  PIECES.forEach(({ pts, from, to, side }) => {
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2((x - 490) / 200, (460 - y) / 200)))
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: false })
    geometry.translate(0, 0, -0.2)

    // Top-to-bottom gradient taken from your icon
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox
    const position = geometry.attributes.position
    const top = new THREE.Color(from)
    const bottom = new THREE.Color(to)
    const colors = []
    for (let i = 0; i < position.count; i++) {
      const c = bottom.clone().lerp(top, (position.getY(i) - min.y) / (max.y - min.y))
      colors.push(c.r, c.g, c.b)
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))

    logo.add(new THREE.Mesh(geometry, [
      new THREE.MeshBasicMaterial({ vertexColors: true }),
      new THREE.MeshBasicMaterial({ color: side }),
    ]))
    const edges = new THREE.EdgesGeometry(geometry)
    logo.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xaebcff, opacity: 0.45, transparent: true })))
  })

  const circuits = TRACES.flatMap(line =>
    line.slice(1).flatMap((p, i) => [at(...line[i], 0.205), at(...p, 0.205)]))
  flat(circuits, 0xbed2ff, 0.5)
  return logo
}
