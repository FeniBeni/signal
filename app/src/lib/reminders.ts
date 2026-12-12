// Health check-in reminders: keep the functional graphs fed with at least
// two check-ins a week. Reminder days are chosen by the person (default Monday
// and Thursday). A reminder is due when a reminder day has passed with no
// check-in since that day started.
import { addDays, startOfDay } from './dates'
import type { AppState } from './types'

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const DEFAULT_REMINDERS: { enabled: boolean; days: number[]; browser?: boolean } = { enabled: true, days: [1, 4] }
export const WEEKLY_TARGET = 2

export function checkinReminder(state: AppState, now: Date) {
  const cfg = state.reminders ?? DEFAULT_REMINDERS
  const today = startOfDay(now)
  const last = [...state.checkins].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  const lastAt = last ? new Date(last.createdAt) : null
  const monday = addDays(today, -((today.getDay() + 6) % 7))
  const thisWeek = state.checkins.filter((c) => new Date(c.createdAt) >= monday).length

  // Most recent reminder day on or before today.
  let dueSince: Date | null = null
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, -i)
    if (cfg.days.includes(d.getDay())) {
      dueSince = d
      break
    }
  }
  let next: Date | null = null
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today, i)
    if (cfg.days.includes(d.getDay())) {
      next = d
      break
    }
  }
  const due = cfg.enabled && cfg.days.length > 0 && (!lastAt || (!!dueSince && lastAt < dueSince))
  const daysSince = lastAt ? Math.round((today.getTime() - startOfDay(lastAt).getTime()) / 86_400_000) : null
  return { due, thisWeek, target: WEEKLY_TARGET, daysSince, next, enabled: cfg.enabled, days: cfg.days }
}

export const reminderText = (r: ReturnType<typeof checkinReminder>) =>
  r.daysSince === null
    ? 'Take your first health check-in. It takes under a minute and starts your graphs.'
    : `Time for your health check-in: ${r.thisWeek} of ${r.target} done this week, last one ${r.daysSince === 0 ? 'today' : r.daysSince === 1 ? 'yesterday' : `${r.daysSince} days ago`}. It keeps your graphs up to date.`
