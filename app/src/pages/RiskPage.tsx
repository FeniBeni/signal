import { ExternalLink, Info, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button, Card, Chip, Empty, Field, inputCls, Modal, PageHeader, SectionTitle } from '../components/ui'
import { regionPattern } from '../lib/insights'
import { regionById } from '../lib/regions'
import { RISK_DB, riskById } from '../lib/risk'
import { useStore } from '../lib/store'
import type { UserCondition } from '../lib/types'

export function RiskPage() {
  const { state, now, dispatch } = useStore()
  const [adding, setAdding] = useState(false)
  const conditions = state.conditions ?? []

  // The person's own recurring patterns (descriptive, from their records).
  const patterns = useMemo(
    () =>
      [...new Set(state.observations.map((o) => o.regionId))]
        .map((r) => regionPattern(state, r, now))
        .filter((p): p is NonNullable<typeof p> => !!p && p.recurring),
    [state, now],
  )

  return (
    <div>
      <PageHeader
        title="Risk & prevention"
        subtitle="What research says about conditions coming back, for the conditions and past injuries you've added, and what helps prevent it."
        action={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add a condition
          </Button>
        }
      />

      <div className="mb-6 flex gap-3 rounded-[18px] border border-line bg-surface p-4 text-[13px] leading-relaxed text-navy-700">
        <Info size={17} className="mt-0.5 shrink-0 text-teal-600" />
        <p>
          The figures below come from published studies and describe <strong>groups of people</strong> in those studies. They are not a calculation of your personal risk, which depends on many factors such as age, activity and treatment. A healthcare professional can tell you what applies to you.
        </p>
      </div>

      {conditions.length === 0 ? (
        <Card className="p-6">
          <Empty
            icon={<ShieldCheck size={28} strokeWidth={1.5} />}
            title="No conditions added yet"
            body="Add a condition a professional has diagnosed, or a past injury such as a broken bone or sprain, to see what research says about recurrence and prevention."
            action={
              <Button variant="primary" onClick={() => setAdding(true)}>
                Add a condition
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-5">
          {conditions.map((c) => (
            <ConditionRisk key={c.id} c={c} onRemove={() => dispatch({ type: 'REMOVE_CONDITION', id: c.id })} />
          ))}
        </div>
      )}

      {patterns.length > 0 && (
        <Card className="mt-6 p-5 sm:p-6">
          <SectionTitle title="From your own records" subtitle="Patterns in what you've recorded. Descriptive only." />
          <ul className="mt-4 space-y-3">
            {patterns.map((p) => (
              <li key={p.regionId} className="rounded-[16px] bg-canvas p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-navy-400">{regionById(p.regionId).name}</p>
                <p className="mt-1 text-[14px] leading-relaxed text-navy-900">{p.sentence}</p>
                {!conditions.some((c) => (p.regionId === 'lower-back' && c.riskId === 'low-back') || (p.regionId === 'neck' && c.riskId === 'neck')) && (
                  <p className="mt-2 text-[12px] text-navy-500">If a professional has given this a diagnosis, add it above to see research on recurrence.</p>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <AddConditionModal open={adding} onClose={() => setAdding(false)} />
    </div>
  )
}

function ConditionRisk({ c, onRemove }: { c: UserCondition; onRemove: () => void }) {
  const r = riskById(c.riskId)
  if (!r) return null
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold tracking-tight">
            {c.side && c.side !== 'both' ? `${c.side === 'left' ? 'Left' : 'Right'} ${c.label.toLowerCase()}` : c.label}
          </h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            {c.source === 'diagnosed' ? 'Diagnosed by a professional' : 'Self-reported'}
            {c.since ? ` · since ${c.since}` : ''}
            {c.notes ? ` · ${c.notes}` : ''}
          </p>
        </div>
        <button onClick={onRemove} className="flex min-h-[36px] items-center gap-1 rounded-full px-2 text-[12px] text-navy-400 hover:bg-canvas hover:text-alert-600" aria-label={`Remove ${c.label}`}>
          <Trash2 size={14} /> Remove
        </button>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {r.facts.map((f, i) => (
          <div key={i} className="rounded-[16px] border border-line p-4">
            <p className="text-[26px] font-bold leading-none tracking-tight text-teal-700 tabular-nums">{f.figure}</p>
            <p className="mt-2 text-[14px] leading-relaxed text-navy-900">{f.text}</p>
            <a href={f.source.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-teal-700 hover:underline">
              {f.source.label} <ExternalLink size={11} />
            </a>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[12px] text-navy-400">{r.caveat}</p>

      <div className="mt-4 rounded-[16px] bg-canvas p-4">
        <p className="text-[13px] font-semibold text-navy-900">What helps reduce the chance of it coming back</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[14px] text-navy-700">
          {r.prevention.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    </Card>
  )
}

export function AddConditionModal({ open, onClose, preset }: { open: boolean; onClose: () => void; preset?: { riskId: string; label: string } }) {
  const { dispatch, notify } = useStore()
  const [riskId, setRiskId] = useState(preset?.riskId ?? '')
  const [label, setLabel] = useState(preset?.label ?? '')
  const [side, setSide] = useState<'' | 'left' | 'right' | 'both'>('')
  const [since, setSince] = useState('')
  const [source, setSource] = useState<'diagnosed' | 'self-reported'>('diagnosed')
  const [notes, setNotes] = useState('')
  const reset = () => {
    setRiskId(preset?.riskId ?? '')
    setLabel(preset?.label ?? '')
    setSide('')
    setSince('')
    setNotes('')
    setSource('diagnosed')
  }
  return (
    <Modal open={open} onClose={() => (reset(), onClose())} title="Add a condition or past injury">
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-[13px] font-medium text-navy-700">Condition</p>
          <div className="flex flex-wrap gap-2">
            {RISK_DB.map((r) => (
              <Chip key={r.id} selected={riskId === r.id} onClick={() => (setRiskId(r.id), setLabel(r.name.replace(/ \(.*\)$/, '')))}>
                {r.name}
              </Chip>
            ))}
          </div>
          {riskId && <p className="mt-2 text-[12px] text-navy-400">Includes: {riskById(riskId)?.examples}</p>}
        </div>
        {riskId && (
          <>
            <Field label="How would you describe it?" hint="e.g. Broken shin bone">
              <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} />
            </Field>
            <div>
              <p className="mb-2 text-[13px] font-medium text-navy-700">Side</p>
              <div className="flex flex-wrap gap-2">
                {(['left', 'right', 'both'] as const).map((s) => (
                  <Chip key={s} selected={side === s} onClick={() => setSide(side === s ? '' : s)}>
                    {s[0].toUpperCase() + s.slice(1)}
                  </Chip>
                ))}
                <Chip selected={side === ''} onClick={() => setSide('')}>
                  Not applicable
                </Chip>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Since" hint="year or month">
                <input className={inputCls} value={since} onChange={(e) => setSince(e.target.value)} placeholder="2023" />
              </Field>
              <div>
                <p className="mb-2 text-[13px] font-medium text-navy-700">Source</p>
                <div className="flex gap-2">
                  <Chip selected={source === 'diagnosed'} onClick={() => setSource('diagnosed')}>
                    Diagnosed
                  </Chip>
                  <Chip selected={source === 'self-reported'} onClick={() => setSource('self-reported')}>
                    Self-reported
                  </Chip>
                </div>
              </div>
            </div>
            <Field label="Notes" hint="optional">
              <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What happened, treatment received…" />
            </Field>
          </>
        )}
        <p className="text-[12px] text-navy-400">SIGNAL doesn't diagnose. Only add conditions a professional has diagnosed or past injuries you know you had.</p>
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="ghost" onClick={() => (reset(), onClose())}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={!riskId || !label.trim()}
          onClick={() => {
            dispatch({ type: 'ADD_CONDITION', condition: { riskId, label: label.trim(), side: side || undefined, since: since.trim() || undefined, source, notes: notes.trim() || undefined } })
            notify('Condition added', 'See Risk & prevention for research on recurrence.')
            reset()
            onClose()
          }}
        >
          Add
        </Button>
      </div>
    </Modal>
  )
}

