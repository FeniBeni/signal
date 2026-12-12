import { List, PersonStanding, Plus, RefreshCcw, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { regionPattern } from '../lib/insights'
import { REGIONS, regionById } from '../lib/regions'
import { useStore } from '../lib/store'
import type { BodyView, HealthObservation, ObservationStatus, Side } from '../lib/types'
import { webglAvailable } from '../lib/webgl'
import { BodyFigure, useRegionStatus } from './BodyFigure'

const HoloBody = lazy(() => import('./HoloBody'))
import { CheckInFlow } from './CheckInFlow'
import { ObservationDetail, ObservationRow } from './Observation'
import { Button, Card, cx, Modal, STATUS_META, StatusPill } from './ui'

export function Legend({ className }: { className?: string }) {
  return (
    <div className={cx('flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[12px] text-navy-500', className)}>
      {(Object.keys(STATUS_META) as ObservationStatus[]).map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_META[s].fill, boxShadow: `inset 0 0 0 1px ${STATUS_META[s].stroke}` }} />
          {STATUS_META[s].label}
        </span>
      ))}
      <span className="text-navy-400">Colours show your reported progress, not medical severity.</span>
    </div>
  )
}

interface Props {
  /** hero: front + back side by side (Overview). page: one large view with a toggle (Body Map page). */
  variant: 'hero' | 'page'
  initialRegion?: string | null
  initialView?: BodyView
  openCheckIn?: boolean
  onSelectionChange?: (regionId: string | null, view: BodyView) => void
  /** Extra content shown in the side panel when no region is selected. */
  idleExtra?: ReactNode
}

/**
 * The body map as the centre of the screen, with the selected region's history
 * and "Add observation" beside it.
 */
export function BodyMapExplorer({ variant, initialRegion = null, initialView = 'back', openCheckIn = false, onSelectionChange, idleExtra }: Props) {
  const { state, now } = useStore()
  const [view, setView] = useState<BodyView>(initialView)
  const [mode, setMode] = useState<'map' | 'list'>('map')
  const [selected, setSelected] = useState<{ regionId: string; side: Side } | null>(initialRegion ? { regionId: initialRegion, side: 'center' } : null)
  const [checkIn, setCheckIn] = useState(false)
  const [detail, setDetail] = useState<HealthObservation | null>(null)
  const status = useRegionStatus(state.observations)
  const [use3D, setUse3D] = useState(() => webglAvailable())

  useEffect(() => {
    if (openCheckIn && selected) setCheckIn(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const select = (regionId: string, side: Side, v: BodyView = view) => {
    setSelected({ regionId, side })
    onSelectionChange?.(regionId, v)
  }

  const regionObs = useMemo(
    () => (selected ? state.observations.filter((o) => o.regionId === selected.regionId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : []),
    [state.observations, selected],
  )
  const region = selected ? regionById(selected.regionId) : null
  const pattern = selected ? regionPattern(state, selected.regionId, now) : null
  const counts = useMemo(() => {
    const open = state.observations.filter((o) => o.status !== 'resolved')
    return { open: open.length, regions: new Set(open.map((o) => o.regionId)).size }
  }, [state.observations])

  // Figure height: fill the viewport below the header, never tiny.
  const stageCls = variant === 'hero' ? 'h-[62vh] min-h-[420px] sm:h-[calc(100vh-250px)] sm:min-h-[520px] sm:max-h-[860px]' : 'h-[64vh] min-h-[440px] sm:h-[calc(100vh-235px)] sm:min-h-[540px] sm:max-h-[900px]'
  // On phones the width decides the size; from sm up the figure fills the viewport height.
  const figureCls =
    variant === 'hero'
      ? 'h-auto w-full max-w-[220px] sm:max-w-none sm:w-auto sm:h-[calc(100vh-290px)] sm:min-h-[460px] sm:max-h-[820px]'
      : 'h-auto w-full max-w-[300px] sm:max-w-none sm:w-auto sm:h-[calc(100vh-285px)] sm:min-h-[480px] sm:max-h-[860px]'

  const panel = (
    <div className="flex h-full flex-col">
      {!region ? (
        <div className="flex h-full flex-col">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">Your body</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">Where do you notice something?</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-navy-500">Tap a region on the body to see its history or record a new observation.</p>
          {idleExtra}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-canvas p-3.5">
              <p className="text-[12px] text-navy-500">Open observations</p>
              <p className="mt-0.5 text-2xl font-semibold tabular-nums">{counts.open}</p>
            </div>
            <div className="rounded-xl bg-canvas p-3.5">
              <p className="text-[12px] text-navy-500">Regions involved</p>
              <p className="mt-0.5 text-2xl font-semibold tabular-nums">{counts.regions}</p>
            </div>
          </div>
          <div className="mt-5 space-y-1">
            <p className="mb-1 text-[12px] font-medium text-navy-500">Recently recorded</p>
            {[...state.observations]
              .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
              .slice(0, 4)
              .map((o) => (
                <button
                  key={o.id}
                  onClick={() => select(o.regionId, o.side, regionById(o.regionId).views[0] === 'back' ? 'back' : view)}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-canvas"
                >
                  <span className="text-navy-700">{regionById(o.regionId).name}</span>
                  <StatusPill status={o.status} />
                </button>
              ))}
          </div>
        </div>
      ) : (
        <div className="animate-fade-up flex h-full flex-col" key={region.id}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">Region</p>
              <h2 className="mt-0.5 text-xl font-semibold tracking-tight">
                {selected && selected.side !== 'center' && region.bilateral ? `${selected.side === 'left' ? 'Left' : 'Right'} ${region.single ?? region.name.toLowerCase()}` : region.name}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {status[region.id] && <StatusPill status={status[region.id]!} />}
              <button
                onClick={() => {
                  setSelected(null)
                  onSelectionChange?.(null, view)
                }}
                className="rounded-md p-1 text-navy-400 hover:bg-navy-100"
                aria-label="Clear selection"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {pattern && regionObs.length > 0 && <p className="mt-3 rounded-xl bg-canvas p-3.5 text-[13px] leading-relaxed text-navy-700">{pattern.sentence}</p>}

          <Button variant="primary" className="mt-4 w-full" size="lg" onClick={() => setCheckIn(true)}>
            <Plus size={18} /> Add observation
          </Button>

          <div className="mt-5 min-h-0 flex-1">
            <p className="mb-1 text-[13px] font-medium text-navy-700">
              History <span className="text-navy-400">· {regionObs.length}</span>
            </p>
            {regionObs.length === 0 ? (
              <p className="py-4 text-[13px] text-navy-500">Nothing recorded here yet.</p>
            ) : (
              <div className="-mx-3 max-h-[46vh] overflow-y-auto">
                {regionObs.map((o) => (
                  <ObservationRow key={o.id} o={o} onOpen={() => setDetail(o)} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <>
      <Card className="overflow-hidden">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Map stage */}
          <div className="relative bg-surface p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              {variant === 'page' && mode === 'map' && !use3D ? (
                <div className="flex rounded-lg bg-canvas p-1 ring-1 ring-line">
                  {(['front', 'back'] as BodyView[]).map((v) => (
                    <button
                      key={v}
                      onClick={() => setView(v)}
                      aria-pressed={view === v}
                      className={cx('rounded-md px-4 py-1.5 text-[13px] font-medium capitalize', view === v ? 'bg-surface text-navy-900 shadow-soft' : 'text-navy-500')}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] font-medium text-navy-500">{mode === 'map' ? (use3D ? 'Drag to turn · tap where it hurts' : 'Tap any region · 3D body needs WebGL, which this viewer has turned off') : 'All regions'}</p>
              )}
              <div className="flex items-center gap-1">
                {variant === 'page' && mode === 'map' && !use3D && (
                  <button onClick={() => setView(view === 'front' ? 'back' : 'front')} className="mr-2 hidden items-center gap-1.5 text-[12px] font-medium text-navy-500 hover:text-navy-900 sm:flex">
                    <RefreshCcw size={13} /> Turn around
                  </button>
                )}
                <div className="flex rounded-lg border border-line bg-surface p-0.5" role="tablist" aria-label="Display mode">
                  <button role="tab" aria-selected={mode === 'map'} onClick={() => setMode('map')} className={cx('flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium', mode === 'map' ? 'bg-teal-600 text-white' : 'text-navy-500')}>
                    <PersonStanding size={14} /> Map
                  </button>
                  <button role="tab" aria-selected={mode === 'list'} onClick={() => setMode('list')} className={cx('flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium', mode === 'list' ? 'bg-teal-600 text-white' : 'text-navy-500')}>
                    <List size={14} /> List
                  </button>
                </div>
              </div>
            </div>

            {mode === 'map' ? (
              use3D ? (
                <Suspense fallback={<div className={cx('mt-2 flex items-center justify-center text-[13px] text-navy-400', stageCls)}>Loading 3D body…</div>}>
                  <HoloBody
                    status={status}
                    selected={selected}
                    onSelect={(r, s) => select(r, s)}
                    initialView={initialView}
                    onError={() => setUse3D(false)}
                    className={cx('mt-2', stageCls)}
                  />
                </Suspense>
              ) : variant === 'hero' ? (
                <div className="mt-2 flex items-start justify-center gap-2 sm:gap-8">
                  {(['front', 'back'] as BodyView[]).map((v) => (
                    <figure key={v} className="flex min-w-0 flex-col items-center">
                      <BodyFigure view={v} status={status} selected={selected} onSelect={(r, s) => select(r, s, v)} className={figureCls} />
                      <figcaption className="-mt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-navy-400">{v}</figcaption>
                    </figure>
                  ))}
                </div>
              ) : (
                <div className="mt-2 flex justify-center">
                  <BodyFigure key={view} view={view} status={status} selected={selected} onSelect={(r, s) => select(r, s)} className={cx('animate-fade-up', figureCls)} />
                </div>
              )
            ) : (
              <RegionList status={status} selected={selected?.regionId} onSelect={(id) => select(id, 'center')} />
            )}
            <Legend className="mt-3" />
          </div>

          {/* Region panel */}
          <aside className="border-t border-line p-5 lg:border-l lg:border-t-0">{panel}</aside>
        </div>
      </Card>

      <Modal open={checkIn && !!selected} onClose={() => setCheckIn(false)} title={`New observation · ${region?.name ?? ''}`}>
        {selected && <CheckInFlow regionId={selected.regionId} initialSide={selected.side} onDone={() => setCheckIn(false)} onCancel={() => setCheckIn(false)} />}
      </Modal>
      <ObservationDetail observation={detail} onClose={() => setDetail(null)} />
    </>
  )
}

function RegionList({ status, selected, onSelect }: { status: Record<string, ObservationStatus>; selected?: string; onSelect: (id: string) => void }) {
  const groups = [
    { id: 'head-neck', label: 'Head & neck' },
    { id: 'upper-limb', label: 'Shoulders & arms' },
    { id: 'torso', label: 'Torso' },
    { id: 'lower-limb', label: 'Hips & legs' },
  ] as const
  return (
    <div className="mt-4 space-y-5">
      <p className="text-[13px] text-navy-500">Text-based alternative to the body map.</p>
      {groups.map((g) => (
        <div key={g.id}>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">{g.label}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {REGIONS.filter((r) => r.category === g.id).map((r) => (
              <button
                key={r.id}
                onClick={() => onSelect(r.id)}
                aria-pressed={selected === r.id}
                className={cx('flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-[14px] transition-colors', selected === r.id ? 'border-teal-600 ring-1 ring-teal-600' : 'border-line hover:border-line-strong')}
              >
                {r.name}
                {status[r.id] ? <StatusPill status={status[r.id]} /> : <span className="text-[12px] text-navy-300">—</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
