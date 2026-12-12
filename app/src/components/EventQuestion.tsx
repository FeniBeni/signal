import { Radio } from 'lucide-react'
import { useState } from 'react'
import type { EventQuestion } from '../lib/reminders'
import { useStore } from '../lib/store'
import { Button, Chip, cx } from './ui'

/** One quick question tied to something the wearables detected. */
export function EventQuestionCard({ q, compact, onFullCheckin }: { q: EventQuestion; compact?: boolean; onFullCheckin?: () => void }) {
  const { dispatch, notify } = useStore()
  const [picked, setPicked] = useState<string[]>([])
  const [urgent, setUrgent] = useState('')
  const toggle = (o: string) => setPicked((p) => (p.includes(o) ? p.filter((x) => x !== o) : [...p, o]))
  const save = () => {
    dispatch({ type: 'RESPOND_ALERT', id: q.alertId, answers: picked })
    if (q.urgent && picked.some((p) => q.urgent!.match.test(p))) {
      setUrgent(q.urgent.message)
      notify('Please seek care now', q.urgent.message)
    } else notify('Thanks, noted', 'Added to your history.')
  }
  if (urgent) return <p className="rounded-xl border border-alert-600 bg-alert-100 p-3 text-[13px] font-medium text-alert-700" role="alert">{urgent}</p>
  return (
    <div className={cx('rounded-[16px] border border-teal-200 bg-teal-50', compact ? 'p-3' : 'p-4')}>
      <p className="flex items-start gap-2 text-[13.5px] font-medium leading-snug text-navy-900">
        <Radio size={15} className="mt-0.5 shrink-0 text-teal-600" />
        {q.question}
      </p>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {q.options.map((o) => (
          <Chip key={o} selected={picked.includes(o)} onClick={() => toggle(o)}>
            {o}
          </Chip>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="primary" disabled={!picked.length} onClick={save}>
          Save
        </Button>
        {onFullCheckin && (
          <Button size="sm" variant="ghost" onClick={onFullCheckin}>
            Full check-in
          </Button>
        )}
      </div>
    </div>
  )
}
