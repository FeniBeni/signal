import { BookOpen, ChevronDown, ExternalLink, HeartHandshake, Stethoscope } from 'lucide-react'
import { useState } from 'react'
import { CONDITION_INFO } from '../lib/conditionInfo'
import { possibleConditions, type PossibleCondition } from '../lib/conditions'
import { riskById } from '../lib/risk'
import { useStore } from '../lib/store'
import type { HealthObservation } from '../lib/types'
import { AddConditionModal } from '../pages/RiskPage'
import { cx } from './ui'

/** Educational list of possible conditions. Never a diagnosis, never ranked. */
export function PossibleConditionsCard({ observation, compact }: { observation: HealthObservation; compact?: boolean }) {
  const r = possibleConditions(observation)
  if (!r.items.length && !r.withheldReason) return null
  return (
    <div className={cx('rounded-[22px] border border-line bg-surface', compact ? 'p-4' : 'p-5')}>
      <div className="flex items-center gap-2 text-navy-700">
        <BookOpen size={16} />
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em]">Possible conditions to discuss</p>
      </div>
      {r.withheldReason ? (
        <p className="mt-3 text-[14px] leading-relaxed text-navy-700">{r.withheldReason}</p>
      ) : (
        <>
          <p className="mt-2 text-[13px] text-navy-500">Conditions sometimes linked to what you described, in no particular order. This is not a diagnosis. Many other causes are possible, and only a professional can tell.</p>
          <ul className="mt-3 space-y-2">
            {r.items.map((c, i) => (
              <ConditionItem key={c.id} c={c} defaultOpen={!compact && i === 0} />
            ))}
          </ul>
          <p className="mt-3 text-[11px] leading-relaxed text-navy-400">Self-care notes are general information of the kind given in public health guidance, not a treatment plan or medical advice. Prototype content, not yet clinically reviewed.</p>
        </>
      )}
    </div>
  )
}

function ConditionItem({ c, defaultOpen }: { c: PossibleCondition; defaultOpen?: boolean }) {
  const { state } = useStore()
  const [open, setOpen] = useState(!!defaultOpen)
  const [adding, setAdding] = useState(false)
  const info = CONDITION_INFO[c.id]
  const risk = info?.riskId ? riskById(info.riskId) : undefined
  const alreadyAdded = !!risk && (state.conditions ?? []).some((x) => x.riskId === risk.id)
  return (
    <li className="rounded-[16px] border border-line">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-start justify-between gap-3 p-3.5 text-left" aria-expanded={open}>
        <span className="min-w-0">
          <span className="block text-[14px] font-semibold text-navy-900">{c.name}</span>
          <span className="mt-0.5 block text-[12px] text-navy-400">Listed because you mentioned: {c.matched}</span>
        </span>
        <ChevronDown size={16} className={cx('mt-0.5 shrink-0 text-navy-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="animate-fade-up space-y-3 border-t border-line px-3.5 pb-3.5 pt-3">
          <p className="text-[13px] leading-relaxed text-navy-700">{c.plain}</p>
          {info && (
            <>
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-navy-400">Typical symptoms</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-navy-700">
                  {info.symptoms.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[12px] bg-canvas p-3">
                <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-teal-700">
                  <HeartHandshake size={13} /> General self-care often suggested
                </p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[13px] text-navy-900">
                  {info.selfCare.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <p className="flex gap-1.5 text-[13px] text-navy-700">
                <Stethoscope size={14} className="mt-0.5 shrink-0 text-amber-600" />
                <span>
                  <span className="font-medium">See a professional </span>
                  {info.seeSomeone.charAt(0).toLowerCase() + info.seeSomeone.slice(1)}
                </span>
              </p>
            </>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12px] font-medium text-teal-700 hover:underline" aria-label={`Read about ${c.name} on the NHS website`}>
              NHS information <ExternalLink size={11} />
            </a>
            {risk &&
              (alreadyAdded ? (
                <span className="text-[12px] text-navy-400">In your conditions</span>
              ) : (
                <button onClick={() => setAdding(true)} className="text-[12px] font-medium text-teal-700 hover:underline">
                  Diagnosed by a professional? Add to my conditions
                </button>
              ))}
          </div>
        </div>
      )}
      {risk && <AddConditionModal open={adding} onClose={() => setAdding(false)} preset={{ riskId: risk.id, label: c.name.replace(/ \(.*\)$/, '') }} />}
    </li>
  )
}
