// Daily measurements (heart rate, blood pressure, sleep) and weekly tracking.
// FICTIONAL demo values only. Values are shown as recorded, with their unit,
// never labelled "normal"/"abnormal" and never interpreted as medical advice.
import { addDays, daysBetween, startOfDay } from './dates'
import type { AppState, Measurement, MeasurementType } from './types'

export const MEASURE_META: Record<MeasurementType, { label: string; unit: string; short: string }> = {
  heart_rate: { label: 'Rythme cardiaque', unit: 'bpm', short: 'Pouls' },
  blood_pressure: { label: 'Tension', unit: 'mmHg', short: 'Tension' },
  sleep: { label: 'Sommeil', unit: '', short: 'Sommeil' },
}

export const formatSleep = (minutes: number) => `${Math.floor(minutes / 60)}h${String(Math.round(minutes % 60)).padStart(2, '0')}`

export function formatMeasure(m: Measurement): { value: string; unit: string } {
  if (m.type === 'blood_pressure') return { value: `${m.value}/${m.value2 ?? '—'}`, unit: 'mmHg' }
  if (m.type === 'sleep') return { value: formatSleep(m.value), unit: '' }
  return { value: String(m.value), unit: 'bpm' }
}

export const latest = (state: AppState, type: MeasurementType, day?: Date) =>
  [...(state.measurements ?? [])]
    .filter((m) => m.type === type && (!day || daysBetween(m.at, day) === 0))
    .sort((a, b) => b.at.localeCompare(a.at))[0]

/**
 * Weekly tracking: share of the week's expected entries that were filled in.
 * Expected = 3 daily measures × 7 days + follow-up check-ins that came due
 * this week. Done = measures recorded + those check-ins completed.
 */
export function weeklyTracking(state: AppState, now: Date) {
  const start = startOfDay(addDays(now, -6))
  const inWeek = (iso: string) => new Date(iso) >= start && new Date(iso) <= now
  const ms = (state.measurements ?? []).filter((m) => inWeek(m.at))
  const filled = new Set(ms.map((m) => `${startOfDay(new Date(m.at)).toDateString()}:${m.type}`)).size
  // A day counts as "renseigné" when all three daily measures were recorded.
  const perDay = new Map<string, Set<string>>()
  for (const m of ms) {
    const k = startOfDay(new Date(m.at)).toDateString()
    perDay.set(k, (perDay.get(k) ?? new Set()).add(m.type))
  }
  const completeDays = [...perDay.values()].filter((t) => t.size === 3).length
  const dueFus = state.followUps.filter((f) => inWeek(f.scheduledAt) && f.status !== 'skipped')
  const doneFus = dueFus.filter((f) => f.status === 'completed').length
  const expected = 21 + dueFus.length
  const percent = expected ? Math.round(((filled + doneFus) / expected) * 100) : 0
  return { percent: Math.min(100, percent), daysLogged: completeDays }
}

export const trackingHeadline = (p: number) =>
  p >= 70 ? 'Vous avancez à votre rythme.' : p >= 40 ? 'Chaque jour compte.' : p > 0 ? 'Reprenons doucement.' : 'Commencez quand vous voulez.'

/** Fictional week of measures: 5 of the last 7 days filled in, today included. */
export function demoMeasurements(today: Date): Measurement[] {
  const out: Measurement[] = []
  const base = startOfDay(today)
  const at = (d: number, h: number, m: number) => {
    const x = addDays(base, -d)
    x.setHours(h, m, 0, 0)
    return x.toISOString()
  }
  const days: Array<[number, number, number, number, number]> = [
    // daysAgo, hr, sys, dia, sleep minutes
    [0, 72, 118, 76, 462],
    [1, 70, 121, 78, 431],
    [2, 74, 119, 77, 405],
    [4, 69, 117, 75, 448],
    [5, 71, 122, 79, 418],
  ]
  let i = 0
  // A partly filled day (pulse only).
  out.push({ id: `m_demo_${++i}`, type: 'heart_rate', value: 73, at: at(3, 19, 10), source: 'device' })
  for (const [d, hr, sys, dia, sl] of days) {
    out.push({ id: `m_demo_${++i}`, type: 'sleep', value: sl, at: at(d, 7, 5), source: 'device' })
    out.push({ id: `m_demo_${++i}`, type: 'blood_pressure', value: sys, value2: dia, at: at(d, 8, 42), source: 'manual' })
    out.push({ id: `m_demo_${++i}`, type: 'heart_rate', value: hr, at: at(d, d === 0 ? 9 : 18, d === 0 ? 12 : 30), source: 'device' })
  }
  return out
}
