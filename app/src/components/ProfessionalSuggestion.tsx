import { CalendarPlus, Info, Stethoscope } from 'lucide-react'
import { useState } from 'react'
import { addDays, isoDate } from '../lib/dates'
import { regionPhrase } from '../lib/regions'
import { suggestProfessional } from '../lib/routing'
import { useStore } from '../lib/store'
import type { HealthObservation } from '../lib/types'
import { NearbyProviders } from './NearbyProviders'
import { Button, cx } from './ui'

/** "Who you could talk to" card, shown after saving and in observation details. */
export function ProfessionalSuggestionCard({ observation, compact }: { observation: HealthObservation; compact?: boolean }) {
  const { dispatch, now, notify } = useStore()
  const [added, setAdded] = useState(false)
  const r = suggestProfessional(observation)

  return (
    <div className={cx('rounded-2xl border border-teal-200 bg-teal-50', compact ? 'p-4' : 'p-5')}>
      <div className="flex items-center gap-2 text-teal-700">
        <Stethoscope size={17} />
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em]">Who you could talk to</p>
      </div>

      <div className="mt-3">
        <p className="text-[17px] font-semibold text-navy-900">{r.primary.title}</p>
        <p className="text-[12px] text-navy-500">{r.primary.local}</p>
        <p className="mt-1.5 text-[14px] leading-relaxed text-navy-700">{r.primary.why}</p>
      </div>

      {r.alternatives.length > 0 && (
        <ul className="mt-3 space-y-2 border-t border-teal-200 pt-3">
          {r.alternatives.map((a) => (
            <li key={a.id} className="text-[13px] leading-snug">
              <span className="font-medium text-navy-900">{a.title}</span>
              <span className="text-navy-400"> · {a.local}</span>
              <span className="block text-navy-500">{a.why}</span>
            </li>
          ))}
        </ul>
      )}

      <NearbyProviders type={r.primary.id} label={r.primary.title} observation={observation} limit={compact ? 2 : 3} />

      <p className={cx('mt-3 rounded-lg px-3 py-2 text-[13px]', r.timing === 'soon' ? 'bg-amber-100 text-navy-900 ring-1 ring-amber-200' : 'bg-surface text-navy-700')}>{r.timingLabel}</p>

      {!compact && (
        <Button
          size="sm"
          variant="secondary"
          className="mt-3"
          disabled={added}
          onClick={() => {
            dispatch({
              type: 'ADD_PREVENTIVE',
              action: {
                title: `Talk to a ${r.primary.title.toLowerCase()} about ${regionPhrase(observation.regionId)} discomfort`,
                description: 'Bring the SIGNAL consultation report.',
                scheduledDate: isoDate(addDays(now, r.timing === 'soon' ? 3 : 14)),
                source: 'Reminder created from an observation',
              },
            })
            setAdded(true)
            notify('Reminder added', 'You can find it in Preventive Care.')
          }}
        >
          <CalendarPlus size={14} /> {added ? 'Reminder added' : 'Add a reminder to book'}
        </Button>
      )}

      <p className="mt-3 flex gap-1.5 text-[11px] leading-relaxed text-navy-400">
        <Info size={12} className="mt-0.5 shrink-0" />
        {r.basedOn} This suggests who to talk to, not what is wrong. Prototype guidance, not yet clinically reviewed.
      </p>
    </div>
  )
}
