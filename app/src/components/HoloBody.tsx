// SIGNAL's 3D body (team package in src/features/body-map), wrapped behind the
// same contract as the 2D BodyFigure: our region ids, status map, onSelect.
// Adds the Male / Female model choice, saved in the profile.
import { MessageCircleQuestion, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { BodyViewerHandle } from '../features/body-map/bodyScene'
import { PAIRED, type Selection } from '../features/body-map/regions'
import { askEliasAbout } from '../features/assistant/bridge'
import { regionById } from '../lib/regions'
import { useStore } from '../lib/store'
import type { BodyView, HealthObservation, ObservationStatus, Side } from '../lib/types'
import { cx } from './ui'

const MODELS = { male: 'models/body.gltf.json?v=5', female: 'models/body-female.gltf.json?v=5' } as const

// Mesh region keys (team package) ↔ SIGNAL region ids.
const TO_SIGNAL: Record<string, string> = {
  head: 'head', neck: 'neck', shoulder: 'shoulders', upperArm: 'arms', elbow: 'elbows', forearm: 'arms', hand: 'wrists-hands',
  chest: 'chest', abdomen: 'abdomen', upperBack: 'upper-back', lowerBack: 'lower-back', hip: 'hips', thigh: 'thighs',
  knee: 'knees', calf: 'calves', ankle: 'ankles', foot: 'feet',
}
// Body colours by display state. 'worsening' = an active observation whose last follow-up said it got worse.
export type BodyState = 'worsening' | ObservationStatus
export const BODY_STATE: Record<BodyState, { label: string; color: string }> = {
  worsening: { label: 'Worsening', color: '#ef5a4c' },
  active: { label: 'Active', color: '#f2b04f' },
  improving: { label: 'Improving', color: '#5fcf8f' },
  resolved: { label: 'Resolved', color: '#8fa3b8' },
}
const RANK: Record<BodyState, number> = { worsening: 4, active: 3, improving: 2, resolved: 1 }
const stateOf = (o: HealthObservation): BodyState => (o.status === 'active' && o.trend === 'worsening' ? 'worsening' : o.status)

/** Per mesh region (key + side) → strongest display state among the observations there. */
function bodyStates(observations: HealthObservation[]) {
  const out = new Map<string, { key: string; side: 'left' | 'right' | 'center'; state: BodyState }>()
  const put = (key: string, side: 'left' | 'right' | 'center', state: BodyState) => {
    const id = `${key}:${side}`
    const cur = out.get(id)
    if (!cur || RANK[state] > RANK[cur.state]) out.set(id, { key, side, state })
  }
  for (const o of observations) {
    const meshKeys = o.regionId === 'arms' ? ['upperArm', 'forearm'] : TO_MESH[o.regionId] ? [TO_MESH[o.regionId]] : []
    const st = stateOf(o)
    for (const key of meshKeys) {
      if (!PAIRED.has(key)) put(key, 'center', st)
      else {
        if (o.side !== 'right') put(key, 'left', st) // left, both, center (unspecified) → left
        if (o.side !== 'left') put(key, 'right', st)
      }
    }
  }
  return [...out.values()]
}

const TO_MESH: Record<string, string> = { ...Object.fromEntries(Object.entries(TO_SIGNAL).map(([k, v]) => [v, k])), arms: 'upperArm' }

interface Props {
  status: Record<string, ObservationStatus>
  selected?: { regionId: string; side?: Side } | null
  onSelect?: (regionId: string, side: Side) => void
  initialView?: BodyView
  className?: string
  onError?: () => void
}

export default function HoloBody({ status, selected, onSelect, initialView = 'front', className, onError }: Props) {
  const { state, dispatch } = useStore()
  const model = state.profile.bodyModel ?? 'male'
  const host = useRef<HTMLDivElement>(null)
  const viewer = useRef<BodyViewerHandle | null>(null)
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState<string | null>(null)
  const [view, setView] = useState<BodyView>(initialView)
  const viewRef = useRef(view)
  viewRef.current = view
  const selRef = useRef(selected)
  selRef.current = selected
  const cb = useRef(onSelect)
  cb.current = onSelect

  const toMesh = (s: Props['selected']): Selection | null => {
    if (!s) return null
    const key = TO_MESH[s.regionId]
    if (!key) return null
    const side = s.side === 'left' || s.side === 'right' ? s.side : 'center'
    return { key, side: regionById(s.regionId).bilateral ? (side === 'center' ? 'right' : side) : 'center' }
  }

  useEffect(() => {
    let cancelled = false
    setReady(false)
    import('../features/body-map/bodyScene')
      .then(({ createBodyViewer }) => {
        if (cancelled || !host.current) return
        viewer.current = createBodyViewer(host.current, {
          modelUrl: MODELS[model],
          initialView: viewRef.current,
          onReady: () => {
            setReady(true)
            viewer.current?.select(toMesh(selRef.current))
          },
          onError: () => onError?.(),
          onSelect: (sel) => {
            if (!sel) return
            const regionId = TO_SIGNAL[sel.key]
            if (regionId) cb.current?.(regionId, sel.side as Side)
          },
          onHover: (sel) => setHover(sel ? label(sel) : null),
        })
      })
      .catch(() => onError?.())
    return () => {
      cancelled = true
      viewer.current?.dispose()
      viewer.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model])

  useEffect(() => {
    if (ready) viewer.current?.select(toMesh(selected))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.regionId, selected?.side, ready])

  const goTo = (v: BodyView) => {
    setView(v)
    viewer.current?.setView(v)
  }

  const states = useMemo(() => bodyStates(state.observations), [state.observations])
  useEffect(() => {
    if (ready) viewer.current?.setStatus(states.map((e) => ({ key: e.key, side: e.side, color: BODY_STATE[e.state].color })))
  }, [states, ready])

  const regionState = useMemo(() => {
    const m: Record<string, BodyState> = {}
    for (const o of state.observations) {
      const st = stateOf(o)
      if (!m[o.regionId] || RANK[st] > RANK[m[o.regionId]]) m[o.regionId] = st
    }
    return m
  }, [state.observations])
  const recorded = Object.entries(regionState).sort((a, b) => RANK[b[1]] - RANK[a[1]])
  void status

  return (
    <div className={cx('relative overflow-hidden rounded-[18px] bg-[#0b1220]', className)}>
      <div ref={host} className="absolute inset-0" role="img" aria-label="3D body. Drag to turn, tap where it hurts. A list view is available as an alternative." />

      {!ready && <div className="absolute inset-0 flex items-center justify-center text-[13px] text-slate-300">Loading 3D body…</div>}

      {/* Front / Back */}
      <div className="absolute left-3 top-3 flex rounded-full bg-white/10 p-1 backdrop-blur">
        {(['front', 'back'] as BodyView[]).map((v) => (
          <button key={v} onClick={() => goTo(v)} aria-pressed={view === v} className={cx('min-h-[32px] rounded-full px-3 text-[12px] font-medium capitalize', view === v ? 'bg-white text-[#0b1220]' : 'text-slate-200 hover:text-white')}>
            {v}
          </button>
        ))}
      </div>

      {/* Male / Female */}
      <div className="absolute right-3 top-3 flex rounded-full bg-white/10 p-1 backdrop-blur" role="radiogroup" aria-label="Body model">
        {(['male', 'female'] as const).map((m) => (
          <button key={m} role="radio" aria-checked={model === m} onClick={() => dispatch({ type: 'SET_BODY_MODEL', model: m })} className={cx('min-h-[32px] rounded-full px-3 text-[12px] font-medium capitalize', model === m ? 'bg-white text-[#0b1220]' : 'text-slate-200 hover:text-white')}>
            {m}
          </button>
        ))}
      </div>

      <div className="pointer-events-none absolute left-3 top-14 flex flex-col gap-1 rounded-xl bg-white/5 px-2.5 py-2 backdrop-blur" aria-label="Colour key">
        {(Object.keys(BODY_STATE) as BodyState[]).map((k) => (
          <span key={k} className="flex items-center gap-1.5 text-[11px] text-slate-200">
            <span className="h-2 w-2 rounded-full" style={{ background: BODY_STATE[k].color }} />
            {BODY_STATE[k].label}
          </span>
        ))}
      </div>

      {hover && <div className="pointer-events-none absolute left-1/2 top-14 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1 text-[12px] font-medium text-[#0b1220]">{hover}</div>}

      {/* What's recorded (the mesh highlights only the selected area) */}
      {recorded.length > 0 && (
        <div className="absolute bottom-3 left-3 max-w-[60%] space-y-1">
          {recorded.slice(0, 4).map(([id, st]) => (
            <button key={id} onClick={() => cb.current?.(id, 'center')} className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-100 backdrop-blur hover:bg-white/20">
              <span className="h-2 w-2 rounded-full" style={{ background: BODY_STATE[st].color }} />
              {regionById(id).name} · {BODY_STATE[st].label.toLowerCase()}
            </button>
          ))}
        </div>
      )}

      <div className="absolute bottom-3 right-3 flex gap-1.5">
        {selected && (
          <button
            onClick={() => askEliasAbout(`I have discomfort in my ${regionById(selected.regionId).name.toLowerCase()}. How should I describe and track it?`)}
            className="flex min-h-[32px] items-center gap-1.5 rounded-full bg-white/10 px-3 text-[12px] font-medium text-slate-100 backdrop-blur hover:bg-white/20"
          >
            <MessageCircleQuestion size={14} /> Ask Élias
          </button>
        )}
        <button onClick={() => goTo('front')} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 backdrop-blur hover:bg-white/20" aria-label="Reset view">
          <RotateCcw size={13} />
        </button>
      </div>
    </div>
  )
}

function label(sel: Selection) {
  const id = TO_SIGNAL[sel.key]
  if (!id) return ''
  const r = regionById(id)
  if (sel.side === 'center' || !r.bilateral) return r.name
  return `${sel.side === 'left' ? 'Left' : 'Right'} ${r.single ?? r.name.toLowerCase()}`
}
