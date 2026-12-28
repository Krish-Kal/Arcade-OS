import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Folder, Gamepad2, Grid3X3, Settings2 } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { createKernelLogo } from './kernelLogo'

const NODES = [['Apps', 'apps', Grid3X3], ['Files', 'files', Folder], ['Games', 'games', Gamepad2], ['Settings', 'settings', Settings2]]
const TAU = Math.PI * 2
const VIOLET = 0x8b5cf6, BLUE = 0x5b8cff, ICE = 0xdce6ff

export default function KernelCore({ onNavigate }) {
  const mount = useRef(null)
  const labels = useRef([])
  const counts = { apps: useStore(s => s.apps?.length), games: useStore(s => s.games?.length) }

  useEffect(() => {
    const el = mount.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      return undefined
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
    camera.position.set(0, 0.5, 8.6)
    camera.lookAt(0, -0.15, 0)

    const paint = (color, opacity) => ({ color, opacity, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    const group = (parent, z = 0) => {
      const g = new THREE.Group()
      g.position.z = z
      parent.add(g)
      return g
    }
    const band = (parent, inner, outer, color, opacity, start = 0, length = TAU, segments) => {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(inner, outer, segments || Math.max(3, Math.ceil(length * 30)), 1, start, length),
        new THREE.MeshBasicMaterial(paint(color, opacity))
      )
      parent.add(mesh)
      return mesh
    }

    // Dial: a face, three violet arcs, the seconds and two outer arcs
    const dial = group(scene, -0.9)
    // Clear in the middle, tinted toward the rim like a glass globe
    dial.add(new THREE.Mesh(
      new THREE.CircleGeometry(1.62, 128),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        vertexShader: `varying vec2 p; void main(){ p = position.xy / 1.62;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `varying vec2 p; void main(){
          float rim = pow(length(p), 3.0);
          gl_FragColor = vec4(mix(vec3(0.09,0.12,0.28), vec3(0.36,0.45,0.95), rim), 0.18 + rim * 0.3); }`,
      })
    ))
    band(dial, 1.62, 1.632, ICE, 0.4)
    const inner = group(dial, 0.1)
    for (let i = 0; i < 3; i++) band(inner, 1.75, 1.782, VIOLET, 0.85, (i * TAU) / 3, 1.5)
    const cells = Array.from({ length: 60 }, (_, i) =>
      band(dial, 1.99, 2.07, BLUE, 0.16, Math.PI / 2 - ((i + 1) * TAU) / 60 + 0.022, TAU / 60 - 0.044))
    const outer = group(dial, -0.25)
    band(outer, 2.3, 2.31, BLUE, 0.35)
    for (let i = 0; i < 2; i++) band(outer, 2.43, 2.463, BLUE, 0.85, i * Math.PI + 0.55, 0.9)

    const kernel = createKernelLogo()
    kernel.scale.setScalar(0.55)
    scene.add(kernel)

    // One orbit with a bead
    const tilt = group(scene)
    tilt.rotation.set(1.3, 0.3, 0)
    const orbit = group(tilt)
    band(orbit, 1.828, 1.84, ICE, 0.5, 0, 4.6)
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 20, 20), new THREE.MeshBasicMaterial(paint(ICE, 1)))
    bead.position.set(1.84 * Math.cos(4.6), 1.84 * Math.sin(4.6), 0)
    orbit.add(bead)

    // Glass projector: pad, fading beam and turning digital rings
    const base = group(scene)
    base.position.y = -2.55
    const floor = group(base)
    floor.rotation.x = -Math.PI / 2

    // Glass pad with a bright rim
    band(floor, 0, 1.1, BLUE, 0.14)
    band(floor, 1.085, 1.1, ICE, 0.9)
    band(floor, 0, 0.42, VIOLET, 0.3)
    band(floor, 0.42, 0.435, ICE, 0.7)

    // Beam: rises from the pad and melts into the dial
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.08, 2.3, 96, 1, true),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: `varying vec2 p; void main(){ p = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `varying vec2 p; void main(){
          float fade = pow(1.0 - p.y, 1.7);
          float stripe = 0.85 + 0.15 * sin(p.x * 300.0);
          gl_FragColor = vec4(mix(vec3(0.36,0.55,1.0), vec3(0.55,0.36,0.96), p.y), fade * stripe * 0.26); }`,
      })
    )
    beam.position.y = 1.15
    base.add(beam)

    // A ring of dashes that turns on its own
    const ring = (radius, width, count, fill, color, opacity, speed) => {
      const g = group(floor)
      for (let i = 0; i < count; i++) band(g, radius, radius + width, color, opacity, (i * TAU) / count, (TAU / count) * fill)
      g.children[0].onBeforeRender = () => { g.rotation.z = performance.now() * speed }
      return g
    }
    ring(1.22, 0.012, 3, 0.7, VIOLET, 0.9, 0.0004)
    ring(1.62, 0.008, 90, 0.4, ICE, 0.45, -0.0001)
    ring(1.8, 0.02, 4, 0.35, BLUE, 0.9, 0.00025)

    // Data cells: a light runs around them, and a click lights them all
    const ticks = ring(1.36, 0.11, 48, 0.55, 0x5ed3f5, 0.25, 0).children

    let width = 1
    let height = 1
    const resize = () => {
      width = el.clientWidth || 1
      height = el.clientHeight || 1
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.zoom = Math.min(1, camera.aspect / 0.92)
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()

    const canvas = renderer.domElement
    let drag = null, spin = 0, pulse = 0, angle = 0.6, px = 0, py = 0
    canvas.onpointerdown = e => { drag = e.clientX; pulse = 1; canvas.setPointerCapture(e.pointerId) }
    canvas.onpointermove = e => {
      const box = canvas.getBoundingClientRect()
      px = (e.clientX - box.left) / box.width - 0.5
      py = (e.clientY - box.top) / box.height - 0.5
      if (drag === null) return
      spin = (e.clientX - drag) * 0.008
      angle += spin
      drag = e.clientX
    }
    canvas.onpointerup = canvas.onpointercancel = () => { drag = null }
    canvas.onpointerleave = () => { px = py = 0 }

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const spot = new THREE.Vector3()
    renderer.setAnimationLoop(ms => {
      if (document.hidden) return
      const t = calm ? 0 : ms / 1000
      if (drag === null) { spin *= 0.95; angle += spin + (calm ? 0 : 0.002) }
      pulse *= 0.93
      dial.rotation.y += (px * 0.35 - dial.rotation.y) * 0.06
      dial.rotation.x += (py * 0.25 - dial.rotation.x) * 0.06
      dial.scale.setScalar(1 + pulse * 0.05)
      inner.rotation.z = angle * 0.8 + t * 0.08
      outer.rotation.z = -angle * 0.5 - t * 0.04
      const second = new Date().getSeconds()
      cells.forEach((cell, i) => { cell.material.opacity = i === second ? 1 : i < second ? 0.65 : 0.16 })
      orbit.rotation.z = t * 0.35 + angle
      const lit = Math.floor(t * 8) % ticks.length
      ticks.forEach((tick, i) => { tick.material.opacity = i === lit ? 1 : 0.2 })
      kernel.position.y = Math.sin(t * 1.4) * 0.05
      kernel.rotation.set(-0.05, Math.sin(t * 0.6) * 0.42 + spin * 5, 0)

      labels.current.forEach((node, i) => {
        if (!node) return
        const a = angle + (i * TAU) / NODES.length
        spot.set(Math.sin(a) * 2.6, -1.2, Math.cos(a) * 1.8).project(camera)
        const front = (Math.cos(a) + 1) / 2
        node.style.transform = `translate(-50%,-50%) translate(${(spot.x + 1) * width / 2}px, ${(1 - spot.y) * height / 2}px) scale(${0.85 + front * 0.2})`
        node.style.opacity = 0.55 + front * 0.45
        node.style.zIndex = Math.round(front * 10)
      })
      renderer.render(scene, camera)
    })

    return () => {
      renderer.setAnimationLoop(null)
      observer.disconnect()
      scene.traverse(o => {
        o.geometry?.dispose()
        ;[o.material].flat().forEach(m => m?.dispose())
      })
      renderer.dispose()
      canvas.remove()
    }
  }, [])

  return (
    <div style={{ position: 'relative', height: 520, overflow: 'hidden' }}>
      <div ref={mount} style={{
        position: 'absolute', inset: 0, cursor: 'grab', touchAction: 'none',
        WebkitMaskImage: 'linear-gradient(transparent, #000 7%, #000 94%, transparent)',
        maskImage: 'linear-gradient(transparent, #000 7%, #000 94%, transparent)',
      }} />
      {NODES.map(([label, page, Icon], i) => (
        <button
          key={page}
          ref={node => { labels.current[i] = node }}
          onClick={() => onNavigate(page)}
          style={{
            position: 'absolute', left: 0, top: 0, display: 'flex', alignItems: 'center', gap: 8,
            padding: '9px 16px', borderRadius: 99, whiteSpace: 'nowrap',
            border: '1px solid rgba(190,205,255,.3)',
            background: 'linear-gradient(160deg, rgba(139,156,255,.22), rgba(20,28,66,.28))',
            backdropFilter: 'blur(10px) saturate(160%)', WebkitBackdropFilter: 'blur(10px) saturate(160%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22), 0 0 18px rgba(91,140,255,.18)',
            color: '#f2f5ff', fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}
        >
          <Icon size={14} color="#9fb0ff" />
          {label}
          {counts[page] > 0 && <span style={{ color: '#9fb2e8', fontWeight: 500 }}>{counts[page]}</span>}
        </button>
      ))}
    </div>
  )
}