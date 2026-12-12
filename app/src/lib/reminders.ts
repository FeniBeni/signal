// Health check-in reminders that follow what is happening.
// - Baseline: at least one check-in a week, on the person's preferred day(s).
// - Heightened: every 2 days while something is being watched (a wearable alert
//   to keep an eye on or discuss with a doctor, or an observation getting worse).
// - Event questions: each new wearable alert asks one quick, specific question
//   ("Your resting heart rate is up. How do you feel?") until it is answered.
import { addDays, startOfDay } from './dates'
import type { AppState } from './types'
import type { WearableAlert } from './wearables'

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const DEFAULT_REMINDERS: { enabled: boolean; days: number[]; browser?: boolean } = { enabled: true, days: [1] }
export const MIN_DAYS = 1
const HEIGHTENED_EVERY = 2

export interface EventQuestion {
  alertId: string
  question: string
  options: string[]
  /** Answers that need a safety message. */
  urgent?: { match: RegExp; message: string }
}

/** One quick question per wearable alert, worded around what was detected. */
export function eventQuestionFor(a: WearableAlert): EventQuestion {
  const id = a.id
  if (id.startsWith('strain'))
    return { alertId: id, question: 'Your watch shows your resting heart rate is up and your body may be under strain. How do you feel?', options: ['Fine', 'Tired', 'Cold or sore throat', 'Feverish', 'Stressed or slept badly', 'Drank alcohol'] }
  if (id.startsWith('spo2'))
    return { alertId: id, question: 'Your watch recorded low oxygen on some nights. Do you snore or wake up tired?', options: ['No', 'I snore', 'I wake up tired', 'Someone saw me stop breathing', 'Not sure'] }
  if (id.startsWith('rhythm'))
    return {
      alertId: id,
      question: 'Your watch flagged an irregular rhythm. Did you notice anything?',
      options: ['Nothing', 'Fluttering or racing heart', 'Dizziness', 'Breathless', 'Chest pain or pressure', 'Fainted'],
      urgent: { match: /Chest pain|Fainted/, message: 'Chest pain or fainting with an irregular rhythm needs urgent care: call 15 (SAMU) or 112.' },
    }
  if (id.startsWith('bp'))
    return { alertId: id, question: 'Your blood pressure has been higher. Has anything changed recently?', options: ['Nothing I know of', 'More stress', 'More salt or alcohol', 'Less exercise', 'New medicine', 'Headaches'] }
  if (id.startsWith('steps'))
    return { alertId: id, question: 'You have been moving less lately. What is holding you back?', options: ['Pain', 'Busy or tired', 'Weather', 'Low mood', 'Nothing, just less'] }
  if (id.startsWith('sleep'))
    return { alertId: id, question: 'You have been sleeping less. What is behind it?', options: ['Work', 'Stress or worry', 'Pain', 'Family', 'Late screens', 'Not sure'] }
  if (id.startsWith('vo2'))
    return { alertId: id, question: 'Your cardio fitness has dipped. Would you like to be more active?', options: ['Yes, help me plan', 'Not right now', 'I have a reason (injury, illness)'] }
  return { alertId: id, question: `${a.title}. How do you feel?`, options: ['Fine', 'Not great', 'Not sure'] }
}

export function checkinPlan(state: AppState, now: Date, alerts: WearableAlert[]) {
  const cfg = state.reminders ?? DEFAULT_REMINDERS
  const today = startOfDay(now)
  const last = [...state.checkins].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  const lastAt = last ? new Date(last.createdAt) : null
  const daysSince = lastAt ? Math.round((today.getTime() - startOfDay(lastAt).getTime()) / 86_400_000) : null
  const monday = addDays(today, -((today.getDay() + 6) % 7))
  const thisWeek = state.checkins.filter((c) => new Date(c.createdAt) >= monday).length

  const watched = alerts.filter((a) => a.level !== 'info')
  const worsening = state.observations.filter((o) => o.status === 'active' && o.trend === 'worsening')
  const heightened = watched.length > 0 || worsening.length > 0
  const topic = (id: string) => (id.startsWith('spo2') ? 'your night-time oxygen' : id.startsWith('rhythm') ? 'your heart rhythm' : id.startsWith('bp') ? 'your blood pressure' : id.startsWith('strain') ? 'signs of strain' : 'a change in your data')
  const reason = watched.length ? topic(watched[0].id) : worsening.length ? 'an entry getting worse' : ''

  // Baseline: due once a preferred day has passed this week with no check-in, or after 7 days.
  const preferredPassed = cfg.days.some((d) => {
    const offset = (today.getDay() - d + 7) % 7
    return addDays(today, -offset) >= monday
  })
  const baselineDue = daysSince === null || daysSince >= 7 || (thisWeek === 0 && preferredPassed)
  const due = cfg.enabled && (heightened ? daysSince === null || daysSince >= HEIGHTENED_EVERY : baselineDue)

  let next: Date | null = null
  if (heightened) next = lastAt ? addDays(startOfDay(lastAt), HEIGHTENED_EVERY) : today
  else
    for (let i = 1; i <= 7; i++) {
      const d = addDays(today, i)
      if (cfg.days.includes(d.getDay())) {
        next = d
        break
      }
    }

  const answered = state.alertResponses ?? {}
  const events = alerts.filter((a) => !answered[a.id]).map(eventQuestionFor)

  return { due, heightened, reason, thisWeek, daysSince, next, enabled: cfg.enabled, days: cfg.days, events, everyDays: heightened ? HEIGHTENED_EVERY : 7 }
}

export type CheckinPlan = ReturnType<typeof checkinPlan>

export const reminderText = (r: CheckinPlan) => {
  const last = r.daysSince === null ? 'none yet' : r.daysSince === 0 ? 'today' : r.daysSince === 1 ? 'yesterday' : `${r.daysSince} days ago`
  return r.heightened ? `Every ${r.everyDays} days while we watch ${r.reason} · last one ${last}` : `Weekly check-in · last one ${last}`
}
