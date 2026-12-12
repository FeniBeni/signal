// Automatic follow-up plans based on the TYPICAL course of the kind of
// problem the person recorded. The user doesn't pick reminder dates: check-ins
// land on the milestones that matter (when it's usually at its worst, when it
// should be getting better, when it's often settled) plus a "see someone if
// not better by" safety net.
//
// Timeframes are general patterns, the kind given in public health guidance
// (e.g. NHS pages on back pain, sprains and strains, tendon problems,
// headaches). They are prototypes and need clinical review. Everyone's
// recovery differs; the plan never says that waiting is safe.
import { addDays, daysBetween, startOfDay } from './dates'
import { regionPhrase } from './regions'
import type { FollowUpKind, HealthObservation } from './types'

export type CourseId = 'strain' | 'injury' | 'overuse' | 'nerve' | 'headache' | 'abdominal' | 'skin' | 'recurring' | 'chest' | 'general'

export interface Milestone {
  kind: FollowUpKind
  day: number // days after onset
  label: string
}

export interface Checkpoint {
  kind: FollowUpKind
  date: Date
  prompt: string
}

export interface RecoveryPlan {
  course: CourseId
  title: string // "Typical course for a recent back strain"
  summary: string
  milestones: Milestone[]
  checkpoints: Checkpoint[]
  reviewBy: Date | null
  onset: Date
}

interface CourseDef {
  title: (where: string) => string
  summary: string
  peak?: number
  improving?: number
  settled?: number
  review: number
  extra?: number[] // extra check-in days after onset
}

const COURSES: Record<CourseId, CourseDef> = {
  strain: { title: (w) => `Typical course for recent ${w} strain or ache`, summary: 'This kind of discomfort is often at its worst in the first couple of days, starts easing within about a week and has often settled within a few weeks.', peak: 2, improving: 7, settled: 21, review: 21, extra: [14] },
  injury: { title: (w) => `Typical course after ${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w} twist or knock`, summary: 'After a twist or knock, pain and swelling are usually worst over the first two to three days, start improving within one to two weeks, and can take up to six weeks or more to fully settle.', peak: 3, improving: 10, settled: 42, review: 10, extra: [21] },
  overuse: { title: (w) => `Typical course for ${w} overuse discomfort`, summary: 'Overuse and tendon-related discomfort tends to change slowly. It often takes a few weeks to start improving and several weeks to settle, especially if the triggering activity continues.', improving: 21, settled: 84, review: 42, extra: [7, 14] },
  nerve: { title: () => 'Typical course for tingling or numbness', summary: 'Tingling or numbness that comes and goes can ease when the trigger (posture, pressure, repetitive work) changes. If it persists or spreads, it should be checked.', improving: 14, review: 14, extra: [4, 7] },
  headache: { title: () => 'Typical course for a headache', summary: 'Most common headaches ease within hours to a few days. Headaches that keep coming back are worth tracking and discussing.', peak: 0, improving: 1, settled: 3, review: 7 },
  abdominal: { title: () => 'Typical course for abdominal discomfort', summary: 'Common tummy discomfort often settles within a few days. Pain that persists, keeps returning or gets worse should be checked.', improving: 2, settled: 7, review: 3 },
  skin: { title: () => 'Typical course for a skin change', summary: 'Many minor skin changes settle within one to two weeks. A change that grows, bleeds or doesn’t settle should be checked.', improving: 7, settled: 14, review: 14 },
  recurring: { title: (w) => `Plan for recurring ${w} discomfort`, summary: 'Because this has been going on for a while or keeps coming back, regular check-ins build a clear picture to share with a professional.', review: 7, extra: [14, 21, 28] },
  chest: { title: () => 'Chest symptoms', summary: 'Chest symptoms should be assessed by a doctor rather than tracked over time.', review: 1 },
  general: { title: (w) => `Typical course for ${w} discomfort`, summary: 'Many everyday aches settle within a couple of weeks. Check-ins help you see whether it is following that pattern.', improving: 7, settled: 14, review: 14 },
}

const MSK = new Set(['neck', 'shoulders', 'arms', 'elbows', 'wrists-hands', 'upper-back', 'lower-back', 'hips', 'thighs', 'knees', 'calves', 'ankles', 'feet'])

export function courseFor(o: HealthObservation, priorInRegion: number): CourseId {
  const d = o.details ?? {}
  const list = (k: string) => (Array.isArray(d[k]) ? (d[k] as string[]) : d[k] ? [String(d[k])] : [])
  const ageDays = daysBetween(o.onsetDate, o.createdAt)
  if (o.regionId === 'chest') return 'chest'
  if (o.regionId === 'head') return /Weekly|Several|Daily/.test(String(d.how_often ?? '')) ? 'recurring' : 'headache'
  if (o.regionId === 'abdomen') return priorInRegion >= 2 ? 'recurring' : 'abdominal'
  if (/skin/i.test(o.sensation)) return 'skin'
  if (/tingling|numb|weakness/i.test(o.sensation)) return 'nerve'
  if (ageDays > 42 || priorInRegion >= 2) return 'recurring'
  if (/twist or fall/.test(String(d.started ?? '')) || o.routineChanges.includes('Minor knock or strain')) return 'injury'
  const overuseTrigger = list('worse_when').some((w) => /Gripping|Typing|Phone|Running|Sport|overhead|Stairs|First steps/.test(w))
  if (MSK.has(o.regionId) && (overuseTrigger || ['elbows', 'shoulders', 'feet'].includes(o.regionId)) && ageDays > 7) return 'overuse'
  if (MSK.has(o.regionId)) return 'strain'
  return 'general'
}

const PROMPTS: Record<FollowUpKind, (where: string, c: CourseId) => string> = {
  peak: (w) => `This is around when ${w} discomfort like yours is usually at its worst. How does it compare with when you recorded it?`,
  improving: (w, c) => (c === 'nerve' ? `It's been about two weeks. Is the ${w} tingling any less frequent?` : `By now, ${w} discomfort like this is usually starting to ease. Is it getting better?`),
  settled: (w) => `Discomfort like this has often settled by now. Has your ${w} discomfort gone?`,
  review: (w) => `Safety check: if your ${w} discomfort isn't clearly improving by now, it's a good time to talk to a professional. How is it?`,
  weekly: (w) => `Weekly check-in on your ${w}. How has it been this week?`,
  manual: (w) => `How is your ${w} discomfort today?`,
}

export function recoveryPlan(o: HealthObservation, priorInRegion: number, now: Date): RecoveryPlan {
  const course = courseFor(o, priorInRegion)
  const def = COURSES[course]
  const where = regionPhrase(o.regionId)
  const onset = startOfDay(new Date(o.onsetDate))
  const strong = o.intensity >= 7 || o.functionalImpact === 'severe' || o.trend === 'worsening'

  const milestones: Milestone[] = []
  if (def.peak !== undefined) milestones.push({ kind: 'peak', day: def.peak, label: def.peak === 0 ? 'Usually worst on the first day' : `Usually at its worst around day ${def.peak}` })
  if (def.improving !== undefined) milestones.push({ kind: 'improving', day: def.improving, label: `Usually easing by day ${def.improving}` })
  if (def.settled !== undefined) milestones.push({ kind: 'settled', day: def.settled, label: def.settled >= 28 ? `Often settled by week ${Math.round(def.settled / 7)}` : `Often settled by day ${def.settled}` })
  // Strong or worsening discomfort brings the safety-net review forward.
  const reviewDay = strong ? Math.min(def.review, daysBetween(onset, now) + 3) : def.review
  milestones.push({ kind: 'review', day: reviewDay, label: `See a professional if not improving by day ${reviewDay}` })
  milestones.sort((a, b) => a.day - b.day)

  // Check-ins: one per future milestone, plus course-specific extras; never in the past, never two on one day.
  const raw: Array<{ kind: FollowUpKind; day: number }> = [
    ...milestones.map((m) => ({ kind: m.kind, day: m.day })),
    ...(def.extra ?? []).map((day) => ({ kind: (course === 'recurring' ? 'weekly' : 'manual') as FollowUpKind, day })),
  ]
  if (course === 'recurring') raw.push({ kind: 'weekly', day: daysBetween(onset, now) + 7 })
  const tomorrow = startOfDay(addDays(now, 1))
  const seen = new Set<string>()
  const checkpoints: Checkpoint[] = []
  for (const r of raw.sort((a, b) => a.day - b.day)) {
    let date = startOfDay(addDays(onset, r.day))
    if (course === 'recurring' && r.kind !== 'weekly') date = startOfDay(addDays(now, r.day))
    if (date < tomorrow) {
      // A milestone already passed: keep only the review safety net, moved to tomorrow.
      if (r.kind !== 'review') continue
      date = tomorrow
    }
    date.setHours(9, 0, 0, 0)
    const key = date.toDateString()
    if (seen.has(key)) continue
    seen.add(key)
    checkpoints.push({ kind: r.kind, date, prompt: PROMPTS[r.kind](where, course) })
  }
  if (!checkpoints.length) checkpoints.push({ kind: 'manual', date: new Date(tomorrow.setHours(9, 0, 0, 0)), prompt: PROMPTS.manual(where, course) })

  const reviewMilestone = milestones.find((m) => m.kind === 'review')
  return {
    course,
    title: def.title(where),
    summary: def.summary,
    milestones,
    checkpoints: checkpoints.slice(0, 5),
    reviewBy: reviewMilestone ? addDays(onset, reviewMilestone.day) : null,
    onset,
  }
}

/** Compare a follow-up answer with where the typical course would be. */
export function courseFeedback(kind: FollowUpKind | undefined, progression: string): { tone: 'ok' | 'watch'; text: string } | null {
  if (!kind || kind === 'manual' || kind === 'weekly') return progression === 'worsened' ? { tone: 'watch', text: 'It is getting worse. Consider contacting a professional rather than waiting for the next check-in.' } : null
  if (progression === 'resolved') return { tone: 'ok', text: 'Glad it has settled. Remaining check-ins for this entry have been cancelled.' }
  if (kind === 'peak') return progression === 'worsened' ? { tone: 'watch', text: 'Some worsening around this point is common, but if it is severe or getting much worse, contact a professional.' } : { tone: 'ok', text: 'That fits the usual pattern. The next check-in is when it should start easing.' }
  if (kind === 'improving') return progression === 'improved' ? { tone: 'ok', text: 'That matches the usual course.' } : { tone: 'watch', text: 'It is easing more slowly than usual. Consider booking an appointment, especially if it affects daily life.' }
  if (kind === 'settled') return progression === 'improved' ? { tone: 'ok', text: 'Nearly there. If it hasn’t fully settled soon, mention it at an appointment.' } : { tone: 'watch', text: 'It hasn’t settled when it often would have. It is worth getting it checked.' }
  if (kind === 'review') return progression === 'improved' ? { tone: 'ok', text: 'Good to see improvement. Keep an eye on it.' } : { tone: 'watch', text: 'It isn’t clearly improving. Please talk to a professional. You can book from this observation.' }
  return null
}
