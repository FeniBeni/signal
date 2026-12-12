// Wearable measurements (smartwatch, ring, connected cuff) and irregularity detection.
//
// Data here is SYNTHETIC: a fictional 6-month history for the demo profile, with a few
// irregularities built in so the detection can be shown. Real device connections
// (Apple Health, Health Connect, Garmin, Fitbit, Oura, Withings…) are not wired up.
//
// Detection compares recent days with the person's OWN usual range (personal baseline),
// looks for sustained shifts and slow trends over months, and checks a few published
// thresholds (e.g. home blood pressure). Alerts are descriptive, never a diagnosis or a
// score; "possible causes to discuss" follow team decision 002 (unranked, trusted link,
// who to talk to). Prototype rules: clinical review needed.
import { addDays, isoDate, startOfDay } from './dates'

export type MetricId = 'rhr' | 'hrv' | 'spo2' | 'resp' | 'temp' | 'sleep' | 'steps' | 'active' | 'vo2' | 'bpSys' | 'bpDia'

export interface MetricDef {
  id: MetricId
  name: string
  short: string
  unit: string
  source: string
  decimals: number
  /** Which way is concerning. */
  bad: 'up' | 'down' | 'both'
  /** Smallest change worth calling out vs the personal baseline (absolute units). */
  minShift: number
  group: 'Heart' | 'Breathing & temperature' | 'Sleep' | 'Activity & fitness' | 'Blood pressure'
  explain: string
}

export const METRICS: MetricDef[] = [
  { id: 'rhr', name: 'Resting heart rate', short: 'Resting HR', unit: 'bpm', source: 'Watch / ring', decimals: 0, bad: 'up', minShift: 4, group: 'Heart', explain: 'Your heart rate at complete rest, usually measured overnight. A rise of several beats over a few days can happen with illness, stress, alcohol, poor sleep or hard training.' },
  { id: 'hrv', name: 'Heart rate variability', short: 'HRV', unit: 'ms', source: 'Watch / ring', decimals: 0, bad: 'down', minShift: 6, group: 'Heart', explain: 'Small variations between heartbeats (RMSSD, overnight). Higher usually means better recovery. It varies a lot between people, so only your own trend matters.' },
  { id: 'spo2', name: 'Blood oxygen at night', short: 'SpO₂', unit: '%', source: 'Watch / ring', decimals: 1, bad: 'down', minShift: 1.2, group: 'Breathing & temperature', explain: 'Average oxygen saturation during sleep. Most healthy people are between 95 and 100%. Wrist and finger sensors can read low if the device is loose.' },
  { id: 'resp', name: 'Breathing rate at night', short: 'Breathing', unit: 'br/min', source: 'Watch / ring', decimals: 1, bad: 'up', minShift: 1.2, group: 'Breathing & temperature', explain: 'Breaths per minute during sleep. It is usually very stable for a person; a rise can accompany illness.' },
  { id: 'temp', name: 'Skin temperature change', short: 'Skin temp', unit: '°C', source: 'Ring / watch', decimals: 2, bad: 'up', minShift: 0.35, group: 'Breathing & temperature', explain: 'Night-time skin temperature compared with your usual. It shifts with the menstrual cycle, room temperature and illness.' },
  { id: 'sleep', name: 'Sleep duration', short: 'Sleep', unit: 'h', source: 'Watch / ring', decimals: 1, bad: 'down', minShift: 0.6, group: 'Sleep', explain: 'Total time asleep per night. Most adults need 7 to 9 hours.' },
  { id: 'steps', name: 'Daily steps', short: 'Steps', unit: 'steps', source: 'Watch / phone', decimals: 0, bad: 'down', minShift: 1500, group: 'Activity & fitness', explain: 'Steps per day. Long-term drops often follow pain, illness, a change of routine or low mood.' },
  { id: 'active', name: 'Active minutes', short: 'Active min', unit: 'min', source: 'Watch', decimals: 0, bad: 'down', minShift: 10, group: 'Activity & fitness', explain: 'Minutes of moderate or vigorous activity per day. Guidelines suggest about 150 minutes a week.' },
  { id: 'vo2', name: 'Cardio fitness (VO₂ max estimate)', short: 'VO₂ max', unit: 'ml/kg/min', source: 'Watch', decimals: 1, bad: 'down', minShift: 1.5, group: 'Activity & fitness', explain: 'An estimate of aerobic fitness from heart rate during walks and runs. It changes slowly over months.' },
  { id: 'bpSys', name: 'Blood pressure (systolic)', short: 'Systolic', unit: 'mmHg', source: 'Cuff / watch', decimals: 0, bad: 'up', minShift: 8, group: 'Blood pressure', explain: 'The top number. Home readings averaging 135/85 or higher are above the usual home threshold.' },
  { id: 'bpDia', name: 'Blood pressure (diastolic)', short: 'Diastolic', unit: 'mmHg', source: 'Cuff / watch', decimals: 0, bad: 'up', minShift: 5, group: 'Blood pressure', explain: 'The bottom number.' },
]

export const metricById = (id: MetricId) => METRICS.find((m) => m.id === id)!

export interface Point {
  date: string
  value: number
}
export type Series = Record<MetricId, Point[]>

export interface WearableEvent {
  date: string
  kind: 'irregular-rhythm'
  label: string
}

/* ------------------------------------------------------------ synthetic data */

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r())

export const DAYS = 180

/** Fictional 6-month history ending today (simulated clock), with built-in irregularities. */
export function demoSeries(now: Date): { series: Series; events: WearableEvent[] } {
  const end = startOfDay(now)
  const r = rng(45)
  const series = Object.fromEntries(METRICS.map((m) => [m.id, [] as Point[]])) as Series
  for (let i = DAYS - 1; i >= 0; i--) {
    const day = addDays(end, -i)
    const date = isoDate(day)
    const weekend = day.getDay() === 0 || day.getDay() === 6
    const t = (DAYS - 1 - i) / (DAYS - 1) // 0 → 1 over the window
    const ill = i <= 3 ? [0.6, 1, 1, 0.8][3 - i] ?? 0 : 0 // last 4 days: body fighting something
    const recentStrain = i <= 28 ? 1 : 0 // last 4 weeks: shorter sleep
    const backFlare = i <= 42 ? Math.min(1, (42 - i) / 21) : 0 // activity drop with the back flare

    series.rhr.push({ date, value: 60.5 + gauss(r) * 1.4 + (weekend ? -0.6 : 0) + ill * 7.5 + recentStrain * 0.8 })
    series.hrv.push({ date, value: 47 + gauss(r) * 4.5 + (weekend ? 2 : 0) - ill * 15 - recentStrain * 3 })
    series.resp.push({ date, value: 14.1 + gauss(r) * 0.35 + ill * 2.2 })
    series.temp.push({ date, value: gauss(r) * 0.13 + ill * 0.62 })
    const lowNight = [17, 10, 6].includes(i)
    series.spo2.push({ date, value: Math.min(99.5, 96.4 + gauss(r) * 0.5 - (lowNight ? 3.9 : 0) - ill * 0.6) })
    series.sleep.push({ date, value: Math.max(3.5, 7.15 + gauss(r) * 0.5 + (weekend ? 0.5 : 0) - recentStrain * 0.95 + ill * 0.4) })
    series.steps.push({ date, value: Math.max(800, 8400 + gauss(r) * 1700 + (weekend ? 1500 : 0) - backFlare * 3300 - ill * 2500) })
    series.active.push({ date, value: Math.max(0, 39 + gauss(r) * 11 + (weekend ? 12 : 0) - backFlare * 20 - ill * 20) })
    if (i % 7 === 0) series.vo2.push({ date, value: 41.6 - t * 2.1 + gauss(r) * 0.25 })
    if (i % 3 === 0) {
      series.bpSys.push({ date, value: 123 + t * 14 + gauss(r) * 4 })
      series.bpDia.push({ date, value: 78 + t * 8.5 + gauss(r) * 3 })
    }
  }
  const events: WearableEvent[] = [{ date: isoDate(addDays(end, -9)), kind: 'irregular-rhythm', label: 'Irregular rhythm notification (watch)' }]
  return { series, events }
}

/* --------------------------------------------------------------- statistics */

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : NaN
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1)

export interface Baseline {
  median: number
  sd: number
  low: number
  high: number
}

/** Personal usual range from days 8–60 before today (robust median ± 2 SD). */
export function baselineOf(points: Point[], now: Date, m: MetricDef): Baseline | null {
  const end = startOfDay(now).getTime()
  const win = points.filter((p) => {
    const age = (end - new Date(p.date).getTime()) / 86_400_000
    return age >= 8 && age <= 60
  })
  if (win.length < 6) return null
  const med = median(win.map((p) => p.value))
  const mad = median(win.map((p) => Math.abs(p.value - med))) * 1.4826
  const sd = Math.max(mad, m.minShift / 3)
  const low = med - 2 * sd
  return { median: med, sd, low: ["steps", "active", "sleep"].includes(m.id) ? Math.max(0, low) : low, high: med + 2 * sd }
}

export function rolling(points: Point[], days = 7): Point[] {
  return points.map((p, i) => {
    const t = new Date(p.date).getTime()
    const win = points.slice(0, i + 1).filter((q) => t - new Date(q.date).getTime() < days * 86_400_000)
    return { date: p.date, value: mean(win.map((q) => q.value)) }
  })
}

/** Days whose value is outside the usual range in the concerning direction. */
export function isOutlier(v: number, b: Baseline, m: MetricDef) {
  const up = v > b.high && v - b.median >= m.minShift
  const down = v < b.low && b.median - v >= m.minShift
  return m.bad === 'up' ? up : m.bad === 'down' ? down : up || down
}

export const fmt = (m: MetricDef, v: number) =>
  m.id === 'steps' ? Math.round(v).toLocaleString('en-GB') : m.id === 'temp' ? `${v >= 0 ? '+' : ''}${v.toFixed(2)}` : v.toFixed(m.decimals)

/* ------------------------------------------------------------------ alerts */

export interface PossibleCause {
  name: string
  plain: string
  url: string
}

export interface WearableAlert {
  id: string
  level: 'info' | 'watch' | 'doctor'
  title: string
  body: string
  since: string
  metrics: MetricId[]
  possible: PossibleCause[]
  who: string
  tips: string[]
}

const nhs = (q: string) => `https://www.nhs.uk/search/results?q=${encodeURIComponent(q)}`
const recent = (pts: Point[], now: Date, days: number) => pts.filter((p) => (startOfDay(now).getTime() - new Date(p.date).getTime()) / 86_400_000 < days)
const between = (pts: Point[], now: Date, fromAge: number, toAge: number) =>
  pts.filter((p) => {
    const age = (startOfDay(now).getTime() - new Date(p.date).getTime()) / 86_400_000
    return age >= fromAge && age <= toAge
  })

export function detectAlerts(series: Series, events: WearableEvent[], now: Date): WearableAlert[] {
  const alerts: WearableAlert[] = []
  const shifted: Partial<Record<MetricId, { days: number; delta: number; since: string }>> = {}

  // 1) Sustained shift vs personal baseline: at least 3 of the last 5 days outside the usual range.
  for (const m of METRICS.filter((x) => !['vo2', 'bpSys', 'bpDia'].includes(x.id))) {
    const b = baselineOf(series[m.id], now, m)
    if (!b) continue
    const last5 = recent(series[m.id], now, 5)
    const out = last5.filter((p) => isOutlier(p.value, b, m))
    if (out.length >= 3) shifted[m.id] = { days: out.length, delta: mean(out.map((p) => p.value)) - b.median, since: out[0].date }
  }

  // Combined "body under strain" pattern (heart, breathing, temperature).
  const strain = (['rhr', 'hrv', 'resp', 'temp'] as MetricId[]).filter((id) => shifted[id])
  if (strain.length >= 2) {
    const parts = strain.map((id) => {
      const m = metricById(id)
      const s = shifted[id]!
      return `${m.short} ${s.delta > 0 ? 'up' : 'down'} ${fmt(m, Math.abs(s.delta)).replace('+', '')} ${m.unit}`
    })
    alerts.push({
      id: `strain-${strain.join('-')}`,
      level: 'watch',
      title: 'Your body may be under strain',
      body: `Over the last few days several night-time measurements moved outside your usual range together: ${parts.join(', ')}. This combination often shows up at the start of an infection, or after poor sleep, alcohol, stress or hard training.`,
      since: strain.map((id) => shifted[id]!.since).sort()[0],
      metrics: strain,
      possible: [
        { name: 'A viral infection (for example a cold, flu or COVID-19)', plain: 'Resting heart rate, breathing rate and skin temperature often rise a day or two before symptoms.', url: nhs('cold flu covid symptoms') },
        { name: 'Poor recovery (stress, short sleep, alcohol or overtraining)', plain: 'Heart rate variability drops and resting heart rate rises when the body has not recovered.', url: nhs('stress sleep') },
      ],
      who: 'Usually nothing to do but rest. A GP if you feel unwell, have a high temperature for more than a few days, or are short of breath.',
      tips: ['Take it easy and prioritise sleep for a few days', 'Drink enough fluids and skip hard training', 'Note any symptoms in SIGNAL so you can see if they match'],
    })
  }

  // Low oxygen nights.
  const spo2Low = recent(series.spo2, now, 30).filter((p) => p.value < 93)
  if (spo2Low.length >= 2) {
    alerts.push({
      id: 'spo2-low-nights',
      level: 'doctor',
      title: `Low blood oxygen on ${spo2Low.length} nights this month`,
      body: `Your night-time average was below 93% on ${spo2Low.length} nights in the last 30 days (lowest ${Math.min(...spo2Low.map((p) => p.value)).toFixed(1)}%), while it is usually around ${baselineOf(series.spo2, now, metricById('spo2'))?.median.toFixed(1) ?? '96'}%. Sensors can read low if the device is loose, but repeated low nights are worth mentioning to a doctor, especially if you snore or feel tired during the day.`,
      since: spo2Low[0].date,
      metrics: ['spo2', 'sleep'],
      possible: [
        { name: 'Obstructive sleep apnoea', plain: 'Breathing repeatedly pauses during sleep, lowering oxygen. Common, under-diagnosed and treatable; signs include loud snoring and daytime sleepiness.', url: nhs('sleep apnoea') },
        { name: 'A sensor reading issue', plain: 'A loose strap, cold hands or sleeping on the arm can cause falsely low readings.', url: nhs('pulse oximeter') },
      ],
      who: 'GP, who can arrange a sleep study if needed.',
      tips: ['Wear the device snugly on the next nights to confirm', 'Ask a partner whether you snore or pause breathing', 'Avoid alcohol close to bedtime'],
    })
  }
  if (shifted.spo2 && !alerts.some((a) => a.id === 'spo2-low-nights')) {
    alerts.push({ id: 'spo2-shift', level: 'watch', title: 'Night-time oxygen lower than usual', body: 'Your night-time blood oxygen has been below your usual range on several of the last nights.', since: shifted.spo2.since, metrics: ['spo2'], possible: [], who: 'A GP if it continues or you feel breathless.', tips: ['Check the device fits snugly'] })
  }

  // Irregular rhythm event.
  for (const e of events.filter((x) => x.kind === 'irregular-rhythm' && (startOfDay(now).getTime() - new Date(x.date).getTime()) / 86_400_000 <= 30)) {
    alerts.push({
      id: `rhythm-${e.date}`,
      level: 'doctor',
      title: 'Your watch flagged an irregular heart rhythm',
      body: 'Your watch sent an irregular rhythm notification. These notifications are not a diagnosis, but a doctor should check your heart rhythm, ideally with an ECG. Seek urgent care if you have chest pain, fainting or breathlessness.',
      since: e.date,
      metrics: ['rhr'],
      possible: [{ name: 'Atrial fibrillation', plain: 'An irregular, often fast heartbeat. It can come and go, sometimes without symptoms, and is treatable. It matters because it raises the chance of stroke.', url: nhs('atrial fibrillation') }],
      who: 'GP (they may refer you to a cardiologist, cardiologue).',
      tips: ['If your watch can record an ECG, record one and save it', 'Note any palpitations, dizziness or breathlessness and when they happen'],
    })
  }

  // 2) Slow trends over months: last 30 days vs the first 30 days of the window.
  const trend = (id: MetricId) => {
    const first = between(series[id], now, DAYS - 30, DAYS)
    const last = recent(series[id], now, 30)
    return first.length && last.length ? { from: mean(first.map((p) => p.value)), to: mean(last.map((p) => p.value)) } : null
  }

  const bp = { sys: trend('bpSys'), dia: trend('bpDia') }
  if (bp.sys && bp.dia && (bp.sys.to >= 135 || bp.dia.to >= 85)) {
    alerts.push({
      id: 'bp-high',
      level: 'doctor',
      title: 'Blood pressure has crept up to above the home threshold',
      body: `Your average over the last 30 days is ${Math.round(bp.sys.to)}/${Math.round(bp.dia.to)} mmHg, up from ${Math.round(bp.sys.from)}/${Math.round(bp.dia.from)} six months ago. Home readings averaging 135/85 or more are above the usual threshold used by doctors.`,
      since: recent(series.bpSys, now, 30)[0]?.date ?? isoDate(now),
      metrics: ['bpSys', 'bpDia'],
      possible: [{ name: 'High blood pressure (hypertension)', plain: 'Very common and usually without symptoms. It is confirmed with repeated readings and is very treatable; lifestyle changes help a lot.', url: nhs('high blood pressure') }],
      who: 'GP or pharmacist for a blood pressure check.',
      tips: ['Measure twice, morning and evening, seated after 5 minutes of rest, for a week', 'Cut down on salt and alcohol, and keep active', 'Bring your readings to the appointment (SIGNAL Reports can include them)'],
    })
  }

  const steps = trend('steps')
  if (steps && steps.to < steps.from * 0.75) {
    alerts.push({
      id: 'steps-down',
      level: 'info',
      title: `You are moving about ${Math.round((1 - steps.to / steps.from) * 100)}% less than a few months ago`,
      body: `Daily steps averaged ${fmt(metricById('steps'), steps.to)} over the last 30 days, compared with ${fmt(metricById('steps'), steps.from)} six months ago. The drop started around the time you recorded more lower-back discomfort.`,
      since: recent(series.steps, now, 42)[0]?.date ?? isoDate(now),
      metrics: ['steps', 'active'],
      possible: [],
      who: 'A physiotherapist can help you get moving again comfortably if pain is holding you back.',
      tips: ['Short, frequent walks are often easier on the back than one long one', 'Set a small daily step goal and build up week by week'],
    })
  }

  const vo2 = trend('vo2')
  if (vo2 && vo2.from - vo2.to >= metricById('vo2').minShift) {
    alerts.push({
      id: 'vo2-down',
      level: 'info',
      title: 'Cardio fitness has drifted down',
      body: `Your VO₂ max estimate went from ${vo2.from.toFixed(1)} to ${vo2.to.toFixed(1)} ml/kg/min over six months. Cardio fitness is one of the strongest markers of long-term health, and it responds well to regular brisk activity.`,
      since: recent(series.vo2, now, 30)[0]?.date ?? isoDate(now),
      metrics: ['vo2'],
      possible: [],
      who: 'No appointment needed. A sports doctor or physiotherapist can help plan a safe return to exercise.',
      tips: ['Aim for 150 minutes of moderate activity a week', 'Include some activity that makes you breathe harder'],
    })
  }

  const sleep = recent(series.sleep, now, 28)
  if (sleep.length && mean(sleep.map((p) => p.value)) < 6.5) {
    alerts.push({
      id: 'sleep-short',
      level: 'info',
      title: 'Shorter sleep for the past month',
      body: `You have averaged ${mean(sleep.map((p) => p.value)).toFixed(1)} hours a night over the last 4 weeks, below the 7 to 9 hours most adults need and below your own usual ${baselineOf(series.sleep, addDays(now, -28), metricById('sleep'))?.median.toFixed(1) ?? '7'} h.`,
      since: sleep[0].date,
      metrics: ['sleep', 'hrv'],
      possible: [],
      who: 'A GP if poor sleep continues or you feel very tired during the day.',
      tips: ['Keep a regular bedtime and wake time, even at weekends', 'Avoid screens and caffeine late in the day'],
    })
  }

  const order = { doctor: 0, watch: 1, info: 2 }
  return alerts.sort((a, b) => order[a.level] - order[b.level])
}
