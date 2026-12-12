import { CalendarClock, Route } from 'lucide-react'
import { addDays, daysBetween, formatShort } from '../lib/dates'
import type { RecoveryPlan } from '../lib/recovery'
import type { FollowUp } from '../lib/types'
import { cx } from './ui'

const KIND_LABEL: Record<string, string> = {
  peak: 'Worst point check',
  improving: 'Should be easing',
  settled: 'Often settled',
  review: 'Safety check',
  weekly: 'Weekly check-in',
  manual: 'Check-in',
}

/**
 * Expected course of recovery on a timeline (onset → settled), with the
 * automatic check-ins and, when given, today's position and completed check-ins.
 */
export function CoursePlan({ plan, now, followUps, compact }: { plan: RecoveryPlan; now: Date; followUps?: FollowUp[]; compact?: boolean }) {
  const lastDay = Math.max(...plan.milestones.map((m) => m.day), daysBetween(plan.onset, plan.checkpoints[plan.checkpoints.length - 1]?.date ?? now), daysBetween(plan.onset, now), 1)
  const span = Math.ceil(lastDay * 1.08)
  const pct = (d: number) => `${Math.min(100, Math.max(0, (d / span) * 100))}%`
  const today = daysBetween(plan.onset, now)
  const done = (followUps ?? []).filter((f) => f.status === 'completed')
  const upcoming = (followUps ?? []).filter((f) => f.status === 'scheduled')
  const checkins = followUps ? upcoming.map((f) => ({ kind: f.kind ?? 'manual', date: new Date(f.scheduledAt) })) : plan.checkpoints

  return (
    <div className={cx('rounded-2xl border border-line bg-white', compact ? 'p-4' : 'p-5')}>
      <div className="flex items-center gap-2 text-navy-700">
        <Route size={16} />
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em]">Expected course & check-ins</p>
      </div>
      <p className="mt-2 text-[15px] font-semibold text-navy-900">{plan.title}</p>
      {!compact && <p className="mt-1 text-[13px] leading-relaxed text-navy-500">{plan.summary}</p>}

      {/* timeline */}
      <div className="relative mb-2 mt-9 h-2">
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-amber-200 via-teal-100 to-sage-100" />
        {plan.milestones.map((m) => (
          <div key={m.kind} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: pct(m.day) }}>
            <span className={cx('block h-3.5 w-3.5 rounded-full border-2 border-white', m.kind === 'review' ? 'bg-alert-600' : m.kind === 'peak' ? 'bg-amber-500' : m.kind === 'improving' ? 'bg-teal-500' : 'bg-sage-400')} />
          </div>
        ))}
        {done.map((f) => (
          <span key={f.id} className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-navy-700" style={{ left: pct(daysBetween(plan.onset, f.completedAt!)) }} title="Completed check-in" />
        ))}
        {today >= 0 && today <= span && (
          <div className="absolute -top-7 -translate-x-1/2 text-center" style={{ left: pct(today) }}>
            <span className="rounded bg-navy-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">Today</span>
            <span className="mx-auto mt-0.5 block h-5 w-px bg-navy-900" />
          </div>
        )}
      </div>
      <div className="flex justify-between text-[11px] text-navy-400">
        <span>Started {formatShort(plan.onset)}</span>
        <span>{formatShort(addDays(plan.onset, span))}</span>
      </div>

      <ul className="mt-4 grid gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-2">
        {plan.milestones.map((m) => (
          <li key={m.kind} className="flex items-center gap-2">
            <span className={cx('h-2 w-2 shrink-0 rounded-full', m.kind === 'review' ? 'bg-alert-600' : m.kind === 'peak' ? 'bg-amber-500' : m.kind === 'improving' ? 'bg-teal-500' : 'bg-sage-400')} />
            <span className="text-navy-700">{m.label}</span>
            <span className="ml-auto text-[12px] tabular-nums text-navy-400">{formatShort(addDays(plan.onset, m.day))}</span>
          </li>
        ))}
      </ul>

      {checkins.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <p className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-navy-700">
            <CalendarClock size={14} /> {followUps ? 'Upcoming check-ins' : 'We’ll check in automatically on'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {checkins.map((c, i) => (
              <span key={i} className="rounded-lg bg-canvas px-2.5 py-1 text-[12px] text-navy-700">
                <span className="font-medium">{c.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span> · {KIND_LABEL[c.kind]}
              </span>
            ))}
          </div>
        </div>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-navy-400">
        General timeframes for this kind of problem. Your recovery may differ. A check-in date isn't advice that it's safe to wait: if something changes or worries you, contact a professional sooner.
      </p>
    </div>
  )
}
