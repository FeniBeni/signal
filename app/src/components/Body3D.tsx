// Interactive 3D body built from simple shapes (no external model files).
// Drag to rotate, scroll or pinch to zoom, click a body part to select it.
// Same contract as the 2D BodyFigure: status map, selected region, onSelect.
import { RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { regionById } from '../lib/regions'
import type { ObservationStatus, Side } from '../lib/types'
import { cx } from './ui'

const COLORS = {
  base: new THREE.Color('#ffffff'),
  hover: new THREE.Color('#bfe6ea'),
  selected: new THREE.Color('#0d7480'),
  active: new THREE.Color('#f0a54a'),
  improving: new THREE.Color('#36b5bb'),
  resolved: new THREE.Color('#d6e5dc'),
}

type Part = { regionId: string; side: Side; geometry: THREE.BufferGeometry; position?: THREE.Vector3; scale?: THREE.Vector3; quaternion?: THREE.Quaternion }

const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z)

function capsule(a: THREE.Vector3, b: THREE.Vector3, r: number): Omit<Part, 'regionId' | 'side'> {
  const dir = b.clone().sub(a)
  const len = Math.max(0.001, dir.length())
  const geometry = new THREE.CapsuleGeometry(r, len, 8, 24)
  const quaternion = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), dir.normalize())
  return { geometry, position: a.clone().add(b).multiplyScalar(0.5), quaternion }
}

function sphere(c: THREE.Vector3, r: number, s?: THREE.Vector3): Omit<Part, 'regionId' | 'side'> {
  return { geometry: new THREE.SphereGeometry(r, 32, 24), position: c, scale: s }
}

// Smooth torso silhouette (radius, height), turned around the vertical axis.
const LOWER_TORSO: Array<[number, number]> = [
  [0.0, 0.84], [0.1, 0.845], [0.15, 0.87], [0.168, 0.92], [0.166, 0.97], [0.152, 1.03], [0.143, 1.08], [0.142, 1.1],
]
const UPPER_TORSO: Array<[number, number]> = [
  [0.142, 1.1], [0.148, 1.16], [0.163, 1.23], [0.178, 1.3], [0.186, 1.35], [0.182, 1.39], [0.162, 1.425], [0.12, 1.45], [0.07, 1.465], [0.0, 1.47],
]

/** Half of a torso section: front (+z) or back (-z). */
function torsoHalf(profile: Array<[number, number]>, front: boolean): Omit<Part, 'regionId' | 'side'> {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y))
  const g = new THREE.LatheGeometry(pts, 48, front ? -Math.PI / 2 : Math.PI / 2, Math.PI)
  g.computeVertexNormals()
  return { geometry: g, scale: v(1, 1, 0.64) }
}

function buildParts(): Part[] {
  const P: Part[] = []
  const add = (regionId: string, side: Side, p: Omit<Part, 'regionId' | 'side'>) => P.push({ regionId, side, ...p })
  add('head', 'center', sphere(v(0, 1.635, 0.005), 0.098, v(0.88, 1.14, 1.02)))
  add('neck', 'center', { geometry: new THREE.CylinderGeometry(0.046, 0.056, 0.13, 32), position: v(0, 1.5) })
  add('chest', 'center', torsoHalf(UPPER_TORSO, true))
  add('upper-back', 'center', torsoHalf(UPPER_TORSO, false))
  add('abdomen', 'center', torsoHalf(LOWER_TORSO, true))
  add('lower-back', 'center', torsoHalf(LOWER_TORSO, false))
  for (const s of [1, -1]) {
    // Facing the camera (+z): the person's left side is +x.
    const side: Side = s > 0 ? 'left' : 'right'
    const x = (n: number) => n * s
    add('shoulders', side, sphere(v(x(0.192), 1.375), 0.066, v(1.05, 0.95, 0.95)))
    add('arms', side, capsule(v(x(0.222), 1.32), v(x(0.252), 1.1), 0.046))
    add('elbows', side, sphere(v(x(0.258), 1.07), 0.044))
    add('arms', side, capsule(v(x(0.262), 1.04), v(x(0.282), 0.85), 0.039))
    add('wrists-hands', side, { ...capsule(v(x(0.286), 0.815), v(x(0.292), 0.7), 0.034), scale: v(0.9, 1, 0.6) })
    add('hips', side, sphere(v(x(0.088), 0.885), 0.088, v(1, 0.85, 0.8)))
    add('thighs', side, capsule(v(x(0.092), 0.85), v(x(0.098), 0.53), 0.07))
    add('knees', side, sphere(v(x(0.099), 0.49), 0.058))
    add('calves', side, capsule(v(x(0.099), 0.455), v(x(0.1), 0.13), 0.052))
    add('ankles', side, sphere(v(x(0.1), 0.095), 0.038))
    add('feet', side, { ...capsule(v(x(0.1), 0.042, -0.025), v(x(0.112), 0.034, 0.13), 0.036), scale: v(1, 0.75, 1) })
  }
  return P
}

const PRESETS = [
  { id: 'front', label: 'Front', azimuth: 0 },
  { id: 'back', label: 'Back', azimuth: Math.PI },
  { id: 'left', label: 'Left', azimuth: Math.PI / 2 },
  { id: 'right', label: 'Right', azimuth: -Math.PI / 2 },
] as const

interface Props {
  status: Record<string, ObservationStatus>
  selected?: { regionId: string; side?: Side } | null
  onSelect?: (regionId: string, side: Side) => void
  initialView?: 'front' | 'back'
  className?: string
  onError?: () => void
}

export default function Body3D({ status, selected, onSelect, initialView = 'front', className, onError }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const api = useRef<{ paint: () => void; goTo: (az: number) => void; reset: () => void } | null>(null)
  const stateRef = useRef({ status, selected, onSelect, hovered: null as THREE.Mesh | null })
  const [hover, setHover] = useState<{ x: number; y: number; label: string } | null>(null)
  const [hint, setHint] = useState(true)

  stateRef.current.status = status
  stateRef.current.selected = selected
  stateRef.current.onSelect = onSelect

  useEffect(() => {
    const wrap = wrapRef.current!
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      onError?.()
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.toneMappingExposure = 1.0
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.touchAction = 'none'
    wrap.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50)
    const target = v(0, 0.86, 0)
    const dist = 4.35
    camera.position.set(Math.sin(initialView === 'back' ? Math.PI : 0) * dist, 1.0, Math.cos(initialView === 'back' ? Math.PI : 0) * dist)

    // Soft clinical lighting
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd9e2ec, 2.1))
    const key = new THREE.DirectionalLight(0xffffff, 1.9)
    key.position.set(2.5, 4, 3)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0xcfeff2, 1.1)
    rim.position.set(-3, 2.5, -3)
    scene.add(rim)
    const fill = new THREE.DirectionalLight(0xffffff, 0.5)
    fill.position.set(-2, 1, 3)
    scene.add(fill)

    // Contact shadow
    const sc = document.createElement('canvas')
    sc.width = sc.height = 128
    const sctx = sc.getContext('2d')!
    const grad = sctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(15,27,45,0.22)')
    grad.addColorStop(1, 'rgba(15,27,45,0)')
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 128, 128)
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }))
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.001
    scene.add(shadow)

    // Body
    const body = new THREE.Group()
    const meshes: THREE.Mesh[] = []
    for (const p of buildParts()) {
      const mat = new THREE.MeshPhysicalMaterial({ color: COLORS.base.clone(), roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color('#dff3f5'), emissive: new THREE.Color(0x000000) })
      const m = new THREE.Mesh(p.geometry, mat)
      if (p.position) m.position.copy(p.position)
      if (p.scale) m.scale.copy(p.scale)
      if (p.quaternion) m.quaternion.copy(p.quaternion)
      m.userData = { regionId: p.regionId, side: p.side }
      body.add(m)
      meshes.push(m)
    }
    scene.add(body)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(target)
    controls.enablePan = false
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.rotateSpeed = 0.7
    controls.minDistance = 2.2
    controls.maxDistance = 5.5
    controls.minPolarAngle = 1.05
    controls.maxPolarAngle = 1.95
    controls.update()

    const paint = () => {
      const { status: st, selected: sel, hovered } = stateRef.current
      for (const m of meshes) {
        const { regionId, side } = m.userData as { regionId: string; side: Side }
        const key = side === 'center' ? regionId : `${regionId}:${side}`
        const s = st[key]
        const mat = m.material as THREE.MeshPhysicalMaterial
        const isSel = !!sel && sel.regionId === regionId && (side === 'center' || !sel.side || sel.side === 'center' || sel.side === 'both' || sel.side === side)
        const col = isSel ? COLORS.selected : s ? COLORS[s] : COLORS.base
        mat.color.copy(col)
        mat.emissive.set(0x000000)
        mat.emissiveIntensity = 0
        if (m === hovered && !isSel) {
          if (!s) mat.color.copy(COLORS.hover)
          mat.emissive.copy(COLORS.selected)
          mat.emissiveIntensity = 0.12
        }
        if (isSel) {
          mat.emissive.copy(COLORS.selected)
          mat.emissiveIntensity = 0.25
        }
      }
    }
    paint()

    // Camera tweening for the view presets
    let tween: { from: number; to: number; t: number } | null = null
    const azimuth = () => Math.atan2(camera.position.x - target.x, camera.position.z - target.z)
    const goTo = (az: number) => {
      const from = azimuth()
      let to = az
      while (to - from > Math.PI) to -= Math.PI * 2
      while (to - from < -Math.PI) to += Math.PI * 2
      tween = { from, to, t: 0 }
    }
    const reset = () => {
      goTo(0)
      const d = camera.position.clone().sub(target).setY(0).normalize().multiplyScalar(dist)
      camera.position.set(target.x + d.x, 1.0, target.z + d.z)
    }
    api.current = { paint, goTo, reset }

    // Picking
    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const pick = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      return (ray.intersectObjects(meshes, false)[0]?.object as THREE.Mesh | undefined) ?? null
    }
    let down: { x: number; y: number } | null = null
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY }
      setHint(false)
    }
    const onUp = (e: PointerEvent) => {
      if (!down) return
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y)
      down = null
      if (moved > 6) return
      const m = pick(e)
      if (m && stateRef.current.onSelect) {
        const { regionId, side } = m.userData as { regionId: string; side: Side }
        stateRef.current.onSelect(regionId, side)
      }
    }
    const onMove = (e: PointerEvent) => {
      if (down) return
      const m = pick(e)
      if (m !== stateRef.current.hovered) {
        stateRef.current.hovered = m
        paint()
      }
      renderer.domElement.style.cursor = m ? 'pointer' : 'grab'
      if (m) {
        const { regionId, side } = m.userData as { regionId: string; side: Side }
        const reg = regionById(regionId)
        const r = wrap.getBoundingClientRect()
        setHover({ x: e.clientX - r.left, y: e.clientY - r.top, label: side === 'center' ? reg.name : `${side === 'left' ? 'Left' : 'Right'} ${reg.single ?? reg.name.toLowerCase()}` })
      } else setHover(null)
    }
    const onLeave = () => {
      stateRef.current.hovered = null
      paint()
      setHover(null)
    }
    const el = renderer.domElement
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)

    const resize = () => {
      const w = wrap.clientWidth
      const h = wrap.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      renderer.domElement.style.width = `${w}px`
      renderer.domElement.style.height = `${h}px`
      camera.aspect = w / h
      // Keep the whole body in view on narrow screens.
      camera.fov = w / h < 0.6 ? 34 : 28
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    resize()

    let raf = 0
    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(wrap)
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (!visible) return
      if (tween) {
        tween.t = Math.min(1, tween.t + 0.045)
        const k = 1 - Math.pow(1 - tween.t, 3)
        const az = tween.from + (tween.to - tween.from) * k
        const flat = Math.hypot(camera.position.x - target.x, camera.position.z - target.z)
        camera.position.x = target.x + Math.sin(az) * flat
        camera.position.z = target.z + Math.cos(az) * flat
        if (tween.t >= 1) tween = null
      }
      controls.update()
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      controls.dispose()
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      for (const m of meshes) {
        m.geometry.dispose()
        ;(m.material as THREE.Material).dispose()
      }
      renderer.dispose()
      el.remove()
      api.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    api.current?.paint()
  }, [status, selected])

  return (
    <div className={cx('relative select-none', className)}>
      <div ref={wrapRef} className="absolute inset-0" role="img" aria-label="Interactive 3D body. Drag to rotate, click a body part to select it. A list view is available as an alternative." />
      {hover && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[130%] whitespace-nowrap rounded-md bg-navy-900 px-2 py-1 text-[12px] font-medium text-white shadow-lift" style={{ left: hover.x, top: hover.y }}>
          {hover.label}
        </div>
      )}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-white/90 p-1 shadow-soft backdrop-blur">
        {PRESETS.map((p) => (
          <button key={p.id} onClick={() => api.current?.goTo(p.azimuth)} className="rounded-full px-3 py-1 text-[12px] font-medium text-navy-500 transition-colors hover:bg-canvas hover:text-navy-900">
            {p.label}
          </button>
        ))}
        <button onClick={() => api.current?.reset()} className="rounded-full p-1.5 text-navy-400 hover:bg-canvas hover:text-navy-900" aria-label="Reset view" title="Reset view">
          <RotateCcw size={13} />
        </button>
      </div>
      {hint && (
        <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-3 py-1 text-[12px] text-navy-500 shadow-soft">
          Drag to rotate · click a body part
        </div>
      )}
    </div>
  )
}
