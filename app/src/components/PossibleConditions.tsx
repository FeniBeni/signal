import { BookOpen, ExternalLink } from 'lucide-react'
import { possibleConditions } from '../lib/conditions'
import type { HealthObservation } from '../lib/types'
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
          <ul className="mt-3 divide-y divide-line">
            {r.items.map((c) => (
              <li key={c.id} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[14px] font-medium text-navy-900">{c.name}</p>
                  <a href={c.url} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 text-[12px] font-medium text-teal-700 hover:underline" aria-label={`Read about ${c.name} on the NHS website`}>
                    NHS info <ExternalLink size={11} />
                  </a>
                </div>
                {!compact && <p className="mt-0.5 text-[13px] leading-relaxed text-navy-700">{c.plain}</p>}
                <p className="mt-0.5 text-[12px] text-navy-400">Listed because you mentioned: {c.matched}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
