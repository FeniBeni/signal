import { CalendarPlus, CheckCircle2, ChevronRight, MessageSquarePlus, Stethoscope, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { daysBetween, formatDate, relativeDays } from '../lib/dates'
import { followUpsFor, latestIntensity } from '../lib/insights'
import { regionById, sideLabel } from '../lib/regions'
import { courseFeedback, recoveryPlan } from '../lib/recovery'
import { FOLLOWUP_CAVEAT } from '../lib/safety'
import { CoursePlan } from './CoursePlan'
import { useStore } from '../lib/store'
import type { FollowUp, FunctionalImpact, HealthObservation, Progression } from '../lib/types'
import { formatAnswer, questionLabel } from '../lib/questions'
import { formatResult, selfTestsFor, SELF_TESTS } from '../lib/selftests'
import { PossibleConditionsCard } from './PossibleConditions'
import { ProfessionalSuggestionCard } from './ProfessionalSuggestion'
import { SelfTestCard } from './SelfTestCard'
import { TrendChart } from './TrendChart'
import { Button, Chip, cx, Field, inputCls, IntensityBadge, Modal, StatusPill } from './ui'

export const IMPACT_LABEL: Record<FunctionalImpact, string> = { none: 'No daily impact', mild: 'Mild daily impact', moderate: 'Moderate daily impact', severe: 'Severe daily impact' }
export const PROGRESSION_LABEL: Record<Progression, string> = { resolved: 'Resolved', improved: 'Improved', unchanged: 'Unchanged', worsened: 'Worsened' }

export function observationTitle(o: HealthObservation) {
  const r = regionById(o.regionId)
  const s = sideLabel(o.side)
  if (o.side === 'left' || o.side === 'right') return `${s} ${r.single ?? r.name.toLowerCase()}`
  return `${r.name}${o.side === 'both' ? ' (both sides)' : ''}`
}

export function ObservationRow({ o, onOpen }: { o: HealthObservation; onOpen: () => void }) {
  const { state, now } = useStore()
  const li = latestIntensity(o, state.followUps)
  return (
    <button onClick={onOpen} className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-canvas">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-medium text-navy-900 first-letter:uppercase">{observationTitle(o)}</span>
          <StatusPill status={o.status} />
        </div>
        <p className="mt-0.5 truncate text-[13px] text-navy-500">
          {o.sensation} · recorded {relativeDays(o.createdAt, now)}
          {o.description ? ` · ${o.description}` : ''}
        </p>
      </div>
      <IntensityBadge value={li} />
      <ChevronRight size={16} className="text-navy-300 transition-transform group-hover:translate-x-0.5" />
    </button>
  )
}

export function ObservationDetail({ observation, onClose }: { observation: HealthObservation | null; onClose: () => void }) {
  const { state, dispatch, now, notify } = useStore()
  const [note, setNote] = useState('')
  const [showConsult, setShowConsult] = useState(false)
  const [respond, setRespond] = useState<FollowUp | null>(null)
  const o = observation ? state.observations.find((x) => x.id === observation.id) ?? null : null
  if (!o) return null
  const fus = followUpsFor(state, o.id)
  const pending = fus.find((f) => f.status === 'scheduled')
  const points = [
    { date: o.createdAt, value: o.intensity },
    ...fus.filter((f) => f.status === 'completed' && f.intensity !== undefined).map((f) => ({ date: f.completedAt!, value: f.intensity! })),
  ]
  const consults = state.consultations.filter((c) => c.observationIds.includes(o.id))

  return (
    <>
      <Modal open={!respond && !showConsult} onClose={onClose} title={observationTitle(o).replace(/^./, (c) => c.toUpperCase())} wide>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={o.status} />
          <span className="text-[13px] text-navy-500">
            Started {formatDate(o.onsetDate)} · recorded {relativeDays(o.createdAt, now)}
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Fact k="Experience" v={o.sensation} />
          <Fact k="Pattern" v={o.frequency === 'constant' ? 'Constant' : 'Comes and goes'} />
          <Fact k="At first entry" v={IMPACT_LABEL[o.functionalImpact]} />
        </div>
        {o.description && <p className="mt-4 rounded-xl bg-canvas p-3.5 text-[14px] text-navy-700">“{o.description}”</p>}
        {o.routineChanges.length > 0 && <p className="mt-3 text-[13px] text-navy-500">Routine changes noted: {o.routineChanges.join(', ')}</p>}
        {o.details && Object.keys(o.details).length > 0 && (
          <dl className="mt-4 grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2">
            {Object.entries(o.details).map(([k, v]) => (
              <div key={k}>
                <dt className="text-navy-500">{questionLabel(o.regionId, k)}</dt>
                <dd className="font-medium text-navy-900">{formatAnswer(v)}</dd>
              </div>
            ))}
          </dl>
        )}
        <SelfTestHistory observation={o} />

        {o.status !== 'resolved' && (
          <div className="mt-5">
            <CoursePlan plan={recoveryPlan(o, state.observations.filter((x) => x.regionId === o.regionId && x.id !== o.id && x.createdAt < o.createdAt).length, now)} now={now} followUps={fus} compact />
          </div>
        )}

        {o.status !== 'resolved' && (
          <div className="mt-5 space-y-3">
            <PossibleConditionsCard observation={o} compact />
            <ProfessionalSuggestionCard observation={o} compact />
          </div>
        )}

        {points.length > 1 && (
          <div className="mt-6">
            <p className="mb-2 text-[13px] font-medium text-navy-700">Reported intensity over time</p>
            <TrendChart series={[{ label: 'Intensity', color: '#2f7f78', points }]} min={0} max={10} height={150} yTicks={[0, 5, 10]} ariaLabel="Reported intensity over time" />
          </div>
        )}

        <div className="mt-6">
          <p className="mb-2 text-[13px] font-medium text-navy-700">History</p>
          <ol className="relative space-y-3 border-l border-line pl-5">
            <TimelineItem date={o.createdAt} title={`Observation recorded · ${o.intensity}/10`} body={IMPACT_LABEL[o.functionalImpact]} />
            {fus.map((f) =>
              f.status === 'completed' ? (
                <TimelineItem key={f.id} date={f.completedAt!} title={`Follow-up · ${PROGRESSION_LABEL[f.progression!]}${f.intensity !== undefined ? ` · ${f.intensity}/10` : ''}`} body={f.notes} tone="teal" />
              ) : f.status === 'scheduled' ? (
                <TimelineItem key={f.id} date={f.scheduledAt} title={new Date(f.scheduledAt) <= now ? 'Follow-up due' : 'Follow-up scheduled'} tone="amber" />
              ) : null,
            )}
            {consults.map((c) => (
              <TimelineItem key={c.id} date={c.date} title={`Consultation · ${c.professional}`} body={c.notes} tone="navy" />
            ))}
            {o.notes.map((n) => (
              <TimelineItem key={n.id} date={n.createdAt} title="Note" body={n.text} />
            ))}
          </ol>
        </div>

        <div className="mt-6 flex gap-2">
          <input className={inputCls} placeholder="Add a personal note…" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && note.trim() && (dispatch({ type: 'ADD_NOTE', observationId: o.id, text: note.trim() }), setNote(''))} />
          <Button
            disabled={!note.trim()}
            onClick={() => {
              dispatch({ type: 'ADD_NOTE', observationId: o.id, text: note.trim() })
              setNote('')
            }}
          >
            <MessageSquarePlus size={16} /> Add
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
          {pending && new Date(pending.scheduledAt) <= now && (
            <Button variant="primary" onClick={() => setRespond(pending)}>
              Check in now
            </Button>
          )}
          {o.status !== 'resolved' && !pending && (
            <Button
              variant="soft"
              onClick={() => {
                dispatch({ type: 'SCHEDULE_FOLLOWUP', observationId: o.id, inDays: 3 })
                notify('Follow-up scheduled', 'We will check in with you in 3 days.')
              }}
            >
              <CalendarPlus size={16} /> Follow up in 3 days
            </Button>
          )}
          <Button onClick={() => setShowConsult(true)}>
            <Stethoscope size={16} /> Record consultation
          </Button>
          {o.status !== 'resolved' ? (
            <Button
              onClick={() => {
                dispatch({ type: 'UPDATE_OBSERVATION', id: o.id, patch: { status: 'resolved' } })
                notify('Marked as resolved')
              }}
            >
              <CheckCircle2 size={16} /> Mark resolved
            </Button>
          ) : (
            <Button onClick={() => dispatch({ type: 'UPDATE_OBSERVATION', id: o.id, patch: { status: 'active' } })}>Reopen</Button>
          )}
          <Button
            variant="ghost"
            className="ml-auto text-alert-600"
            onClick={() => {
              if (confirm('Delete this observation and its follow-ups? This cannot be undone.')) {
                dispatch({ type: 'DELETE_OBSERVATION', id: o.id })
                onClose()
              }
            }}
          >
            <Trash2 size={16} /> Delete
          </Button>
        </div>
      </Modal>
      <FollowUpResponse followUp={respond} onClose={() => setRespond(null)} />
      <ConsultationForm open={showConsult} observation={o} onClose={() => setShowConsult(false)} />
    </>
  )
}

export function selfTestHistory(state: { followUps: FollowUp[] }, o: HealthObservation) {
  const rows: Array<{ testId: string; value: string | number; at: string }> = [...(o.selfTests ?? [])]
  for (const f of state.followUps) if (f.observationId === o.id && f.selfTests) rows.push(...f.selfTests)
  return rows.sort((a, b) => a.at.localeCompare(b.at))
}

function SelfTestHistory({ observation }: { observation: HealthObservation }) {
  const { state } = useStore()
  const rows = selfTestHistory(state, observation)
  if (!rows.length) return null
  const byTest = new Map<string, typeof rows>()
  for (const r of rows) byTest.set(r.testId, [...(byTest.get(r.testId) ?? []), r])
  return (
    <div className="mt-5">
      <p className="mb-2 text-[13px] font-medium text-navy-700">Self-check results</p>
      <div className="space-y-2">
        {[...byTest.entries()].map(([id, rs]) => (
          <div key={id} className="rounded-xl border border-line px-3.5 py-2.5">
            <p className="text-[13px] font-medium">{SELF_TESTS[id]?.name ?? id}</p>
            <p className="mt-0.5 text-[13px] text-navy-500">
              {rs.map((r, i) => (
                <span key={i}>
                  {i > 0 && <span className="mx-1.5 text-navy-300">→</span>}
                  <span className="font-medium text-navy-900">{formatResult(id, r.value)}</span> <span className="text-[11px]">({formatDate(r.at)})</span>
                </span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl border border-line px-3.5 py-2.5">
      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-navy-400">{k}</p>
      <p className="mt-0.5 text-[14px] text-navy-900">{v}</p>
    </div>
  )
}

export function TimelineItem({ date, title, body, tone = 'sage' }: { date: string; title: string; body?: string; tone?: 'sage' | 'teal' | 'amber' | 'navy' }) {
  const dot = { sage: 'bg-sage-400', teal: 'bg-teal-500', amber: 'bg-amber-500', navy: 'bg-navy-700' }[tone]
  return (
    <li className="relative">
      <span className={cx('absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-surface', dot)} />
      <p className="text-[12px] text-navy-400">{formatDate(date)}</p>
      <p className="text-[14px] font-medium text-navy-900">{title}</p>
      {body && <p className="text-[13px] text-navy-500">{body}</p>}
    </li>
  )
}

export function FollowUpResponse({ followUp, onClose }: { followUp: FollowUp | null; onClose: () => void }) {
  const { state, dispatch, now, notify } = useStore()
  const o = followUp ? state.observations.find((x) => x.id === followUp.observationId) : undefined
  const [progression, setProgression] = useState<Progression | ''>('')
  const [intensity, setIntensity] = useState<number | null>(null)
  const [impact, setImpact] = useState<FunctionalImpact | ''>('')
  const [notes, setNotes] = useState('')
  const [results, setResults] = useState<Record<string, string | number>>({})
  if (!followUp || !o) return null
  const previous = selfTestHistory(state, o)
  const repeatIds = [...new Set(previous.map((r) => r.testId))]
  const canRepeat = repeatIds.length > 0 && selfTestsFor({ regionId: o.regionId, sensation: o.sensation, intensity: intensity ?? latestIntensity(o, state.followUps), impact: impact || o.functionalImpact, trend: progression === 'worsened' ? 'worsening' : 'unchanged', answers: o.details ?? {} }).tests.length > 0
  const current = intensity ?? latestIntensity(o, state.followUps)
  const reset = () => {
    setProgression('')
    setIntensity(null)
    setImpact('')
    setNotes('')
    setResults({})
  }
  const submit = () => {
    dispatch({
      type: 'COMPLETE_FOLLOWUP',
      id: followUp.id,
      progression: progression as Progression,
      intensity: progression === 'resolved' ? 0 : current,
      functionalImpact: progression === 'resolved' ? 'none' : ((impact || o.functionalImpact) as FunctionalImpact),
      notes: notes.trim() || undefined,
      selfTests: Object.entries(results).map(([testId, value]) => ({ testId, value, at: now.toISOString() })),
    })
    notify('Follow-up saved', progression === 'resolved' ? 'Marked as resolved. Glad to hear it.' : 'Added to this observation’s history.')
    reset()
    onClose()
  }
  return (
    <Modal open onClose={() => (reset(), onClose())} title="Follow-up check-in">
      {followUp.kind && followUp.kind !== 'manual' && (
        <p className="mb-2 inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-teal-700">
          Day {daysBetween(o.onsetDate, now)} · {{ peak: 'worst-point check', improving: 'should be easing', settled: 'often settled by now', review: 'safety check', weekly: 'weekly check-in' }[followUp.kind]}
        </p>
      )}
      <p className="text-[15px] text-navy-900">
        {followUp.prompt ?? (
          <>
            You recorded <span className="font-medium">{observationTitle(o).toLowerCase()}</span> discomfort {relativeDays(o.createdAt, now)}. How are you feeling today?
          </>
        )}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {(['resolved', 'improved', 'unchanged', 'worsened'] as Progression[]).map((p) => (
          <Chip key={p} selected={progression === p} onClick={() => setProgression(p)} className="!rounded-xl py-2.5">
            {PROGRESSION_LABEL[p]}
          </Chip>
        ))}
      </div>
      {progression && progression !== 'resolved' && (
        <div className="animate-fade-up mt-5 space-y-5">
          <Field label="Current intensity" hint={`${current}/10`}>
            <input type="range" min={0} max={10} value={current} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full" aria-label="Current intensity" />
          </Field>
          <div>
            <p className="mb-2 text-[13px] font-medium text-navy-700">Effect on everyday activities</p>
            <div className="flex flex-wrap gap-2">
              {(['none', 'mild', 'moderate', 'severe'] as FunctionalImpact[]).map((i) => (
                <Chip key={i} selected={(impact || o.functionalImpact) === i} onClick={() => setImpact(i)}>
                  {i[0].toUpperCase() + i.slice(1)}
                </Chip>
              ))}
            </div>
          </div>
          <Field label="Anything that changed?" hint="optional">
            <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Better after a walk" />
          </Field>
          {canRepeat && progression !== 'worsened' && (
            <div>
              <p className="mb-2 text-[13px] font-medium text-navy-700">Repeat your self-check <span className="font-normal text-navy-400">(optional)</span></p>
              <div className="space-y-2">
                {repeatIds.map((id) => {
                  const last = [...previous].reverse().find((r) => r.testId === id)
                  return (
                    <SelfTestCard
                      key={id}
                      test={SELF_TESTS[id]}
                      value={results[id]}
                      defaultOpen={false}
                      previous={last ? formatResult(id, last.value) : undefined}
                      onChange={(v) =>
                        setResults((r) => {
                          const n = { ...r }
                          if (v === undefined) delete n[id]
                          else n[id] = v
                          return n
                        })
                      }
                    />
                  )
                })}
              </div>
            </div>
          )}
          <p className="text-[12px] text-navy-400">{FOLLOWUP_CAVEAT}</p>
        </div>
      )}
      {progression &&
        (() => {
          const fb = courseFeedback(followUp.kind, progression)
          return fb ? (
            <p className={cx('animate-fade-up mt-4 rounded-xl p-3 text-[13px] text-navy-900', fb.tone === 'ok' ? 'bg-teal-50 ring-1 ring-teal-200' : 'bg-amber-100 ring-1 ring-amber-200')}>{fb.text}</p>
          ) : null
        })()}
      <div className="mt-6 flex justify-between border-t border-line pt-4">
        <Button
          variant="ghost"
          onClick={() => {
            dispatch({ type: 'SKIP_FOLLOWUP', id: followUp.id })
            reset()
            onClose()
          }}
        >
          Skip
        </Button>
        <Button variant="primary" disabled={!progression} onClick={submit}>
          Save check-in
        </Button>
      </div>
    </Modal>
  )
}

export function ConsultationForm({ open, observation, onClose }: { open: boolean; observation?: HealthObservation; onClose: () => void }) {
  const { state, dispatch, now, notify } = useStore()
  const [date, setDate] = useState(now.toISOString().slice(0, 10))
  const [professional, setProfessional] = useState('General practitioner')
  const [notes, setNotes] = useState('')
  const [ids, setIds] = useState<string[]>(observation ? [observation.id] : [])
  const open_ = state.observations.filter((o) => o.status !== 'resolved' || ids.includes(o.id))
  return (
    <Modal open={open} onClose={onClose} title="Record a consultation">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date">
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Professional">
            <input className={inputCls} value={professional} onChange={(e) => setProfessional(e.target.value)} />
          </Field>
        </div>
        <div>
          <p className="mb-2 text-[13px] font-medium text-navy-700">Related observations</p>
          <div className="flex flex-wrap gap-2">
            {open_.map((o) => (
              <Chip key={o.id} selected={ids.includes(o.id)} onClick={() => setIds((x) => (x.includes(o.id) ? x.filter((y) => y !== o.id) : [...x, o.id]))}>
                <span className="first-letter:uppercase">{observationTitle(o)}</span>
              </Chip>
            ))}
          </div>
        </div>
        <Field label="What you'd like to remember" hint="your own words">
          <textarea className={cx(inputCls, 'min-h-[80px]')} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <p className="text-[12px] text-navy-400">Recorded by you. SIGNAL stores this as patient-reported information, not as a medical record.</p>
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={!professional.trim()}
          onClick={() => {
            dispatch({ type: 'ADD_CONSULTATION', consultation: { date, professional: professional.trim(), notes: notes.trim(), observationIds: ids } })
            notify('Consultation recorded')
            setNotes('')
            onClose()
          }}
        >
          Save
        </Button>
      </div>
    </Modal>
  )
}
