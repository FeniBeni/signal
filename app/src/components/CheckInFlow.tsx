import { AlertTriangle, ArrowLeft, Check, Phone } from 'lucide-react'
import { useMemo, useState } from 'react'
import { daysBetween, isoDate, addDays, relativeDays } from '../lib/dates'
import { regionById, regionPhrase } from '../lib/regions'
import { recoveryPlan } from '../lib/recovery'
import { EMERGENCY_NUMBERS, redFlagsFor } from '../lib/safety'
import { uid, useStore } from '../lib/store'
import type { Frequency, FunctionalImpact, HealthObservation, Side, Trend, YesNoUnsure } from '../lib/types'
import { answerFlags, formatAnswer, labelOf, LIFE_IDS, questionsFor, whyOf, type Answers, type Ctx, type Later, type Person, type Question } from '../lib/questions'
import { useWearables } from '../lib/useWearables'
import type { UserCondition } from '../lib/types'
import { formatResult, selfTestsFor } from '../lib/selftests'
import { CoursePlan } from './CoursePlan'
import { PossibleConditionsCard } from './PossibleConditions'
import { ProfessionalSuggestionCard } from './ProfessionalSuggestion'
import { SelfTestCard } from './SelfTestCard'
import { Button, Chip, cx, inputCls } from './ui'

const SENSATIONS = ['Ache', 'Sharp pain', 'Stiffness', 'Tingling or numbness', 'Swelling', 'Weakness', 'Skin change', 'Other']
const ONSET = [
  { id: 'today', label: 'Today', days: 0 },
  { id: 'days', label: 'In the last few days', days: 3 },
  { id: 'weeks', label: '1–4 weeks ago', days: 14 },
  { id: 'month', label: 'Over a month ago', days: 45 },
]
const ROUTINE = ['New exercise', 'More desk time', 'Less exercise', 'Less sleep', 'More stress', 'Travel', 'Minor knock or strain', 'Nothing I can think of']
const IMPACT: Array<{ id: FunctionalImpact; label: string; hint: string }> = [
  { id: 'none', label: 'Not at all', hint: 'I can do everything as usual' },
  { id: 'mild', label: 'A little', hint: 'Noticeable, but I manage' },
  { id: 'moderate', label: 'Quite a bit', hint: 'Some tasks are harder or avoided' },
  { id: 'severe', label: 'A lot', hint: 'It stops me doing everyday things' },
]

type Step = 'safety' | 'what' | 'details' | 'when' | 'intensity' | 'impact' | 'context' | 'personal' | 'selftest' | 'review'

/** Which body area a condition the person added refers to. */
const conditionRegion = (c: UserCondition) => {
  const t = `${c.riskId} ${c.label}`.toLowerCase()
  return /ankle/.test(t) ? 'ankles' : /wrist|carpal|hand/.test(t) ? 'wrists-hands' : /knee|acl|menisc/.test(t) ? 'knees' : /low.?back|lumbar|sciatica/.test(t) ? 'lower-back' : /neck/.test(t) ? 'neck' : /shoulder/.test(t) ? 'shoulders' : /elbow/.test(t) ? 'elbows' : /hamstring|thigh/.test(t) ? 'thighs' : /plantar|heel|foot/.test(t) ? 'feet' : /hip/.test(t) ? 'hips' : /calf|achilles/.test(t) ? 'calves' : ''
}

interface Props {
  regionId: string
  initialSide: Side
  onDone: (observation?: HealthObservation) => void
  onCancel: () => void
}

export function CheckInFlow({ regionId, initialSide, onDone, onCancel }: Props) {
  const { state, dispatch, now, notify } = useStore()
  const region = regionById(regionId)
  const prior = useMemo(() => state.observations.filter((o) => o.regionId === regionId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [state.observations, regionId])

  const [flags, setFlags] = useState<string[]>([])
  const [emergency, setEmergency] = useState(false)
  const [side, setSide] = useState<Side>(region.bilateral ? (initialSide === 'center' ? 'right' : initialSide) : 'center')
  const [sensation, setSensation] = useState('')
  const [description, setDescription] = useState('')
  const [onset, setOnset] = useState<string>('')
  const [customDate, setCustomDate] = useState('')
  const [previous, setPrevious] = useState<YesNoUnsure | ''>(prior.length ? 'yes' : '')
  const [intensity, setIntensity] = useState(4)
  const [frequency, setFrequency] = useState<Frequency | ''>('')
  const [impact, setImpact] = useState<FunctionalImpact | ''>('')
  const [trend, setTrend] = useState<Trend | ''>('')
  const [routine, setRoutine] = useState<string[]>([])
  const [discussed, setDiscussed] = useState<boolean | null>(null)
  const [saved, setSaved] = useState<HealthObservation | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [results, setResults] = useState<Record<string, string | number>>({})
  const wear = useWearables()
  const [confirmed, setConfirmed] = useState<string[]>([])
  const [editing, setEditing] = useState<string | null>(null)

  // Adaptive path: skip questions whose answers we already know.
  const startedToday = onset === 'today' || (onset === 'custom' && customDate === isoDate(now))
  // Everything SIGNAL already knows, used to personalise the questions.
  const person: Person = useMemo(() => {
    const last = (pts: { date: string; value: number }[], days: number) => pts.filter((p) => (now.getTime() - new Date(p.date).getTime()) / 86_400_000 <= days)
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1)
    const sleep = last(wear.series.sleep, 28).map((p) => p.value)
    const stepsNow = avg(last(wear.series.steps, 30).map((p) => p.value))
    const stepsThen = avg(wear.series.steps.slice(0, 30).map((p) => p.value))
    return {
      sex: state.profile.sex,
      ageBand: state.profile.ageBand,
      side,
      prior: prior.map((o) => ({ daysAgo: daysBetween(o.createdAt, now), when: relativeDays(o.createdAt, now), sensation: o.sensation, intensity: o.intensity, status: o.status })),
      history: (state.conditions ?? []).filter((c) => conditionRegion(c) === regionId && (!region.bilateral || side === 'both' || !c.side || c.side === 'both' || c.side === side)).map((c) => ({ label: c.label, side: c.side, since: c.since })),
      wearable: {
        sleepHours: sleep.length ? avg(sleep) : undefined,
        stepsDropPct: stepsThen ? Math.max(0, Math.round((1 - stepsNow / stepsThen) * 100)) : undefined,
        strain: wear.alerts.some((a) => a.id.startsWith('strain')),
      },
    }
  }, [state.profile.sex, state.profile.ageBand, state.conditions, prior, side, regionId, region.bilateral, now, wear])
  const visibleQuestions = questionsFor(regionId, sensation, answers, person)
  const onsetDate = onset === 'custom' ? customDate : isoDate(addDays(now, -(ONSET.find((o) => o.id === onset)?.days ?? 0)))
  const later: Later = { intensity, frequency: frequency || 'occasional', impact: impact || 'none', trend: trend || 'unchanged', previous: previous || 'unsure', onsetDays: onsetDate ? Math.max(0, daysBetween(onsetDate, now)) : 0 }
  const ctx: Ctx = { sensation, answers, regionId, person, later }
  const afterQuestions = impact ? questionsFor(regionId, sensation, answers, person, 'after', later) : []
  const shownAnswers: Answers = Object.fromEntries(
    [...visibleQuestions, ...afterQuestions].map((q) => [q.id, answers[q.id]]).filter(([, v]) => (Array.isArray(v) ? v.length > 0 : !!v)),
  )
  const detailFlags = answerFlags(regionId, sensation, shownAnswers)
  const isDone = (q: Question) => {
    const v = answers[q.id]
    const has = Array.isArray(v) ? v.length > 0 : !!v
    return has && (!q.multi || confirmed.includes(q.id))
  }
  const currentOf = (qs: Question[]) => qs.find((q) => q.id === editing) ?? qs.find((q) => !isDone(q))
  const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
  /** Demo helper: answer every remaining question at random (follow-ups included) in one go. */
  const skipQuestion = (stage: 'details' | 'after') => {
    const acc: Answers = { ...answers }
    const conf = new Set(confirmed)
    let any = false
    for (let i = 0; i < 80; i++) {
      const qs = questionsFor(regionId, sensation, acc, person, stage, later)
      const q = qs.find((x) => {
        const v = acc[x.id]
        const has = Array.isArray(v) ? v.length > 0 : !!v
        return !has || (x.multi && !conf.has(x.id))
      })
      if (!q) break
      const safe = q.options.filter((o) => !(q.flags ?? []).some((f) => (typeof f.match === 'string' ? f.match === o : f.match.test(o))))
      const o = pick(safe.length ? safe : q.options)
      const v = acc[q.id]
      if (!(Array.isArray(v) ? v.length : v)) acc[q.id] = q.multi ? [o] : o
      if (q.multi) conf.add(q.id)
      any = true
    }
    setAnswers(acc)
    setConfirmed([...conf])
    setEditing(null)
    return any
  }
  /** Demo helper: fill the current step at random and continue. */
  const skipStep = () => {
    if (step === 'details' || step === 'personal') {
      if (!skipQuestion(step === 'details' ? 'details' : 'after')) go(1)
      return
    }
    if (step === 'what') setSensation(pick(SENSATIONS.slice(0, 6)))
    if (step === 'when') {
      setOnset(pick(ONSET).id)
      if (!prior.length) setPrevious(pick(['yes', 'no', 'unsure'] as YesNoUnsure[]))
    }
    if (step === 'intensity') {
      setIntensity(2 + Math.floor(Math.random() * 6))
      setFrequency(pick(['occasional', 'constant'] as Frequency[]))
    }
    if (step === 'impact') {
      setImpact(pick(IMPACT).id)
      setTrend(pick(['improving', 'unchanged', 'worsening'] as Trend[]))
    }
    if (step === 'context') {
      setRoutine([pick(ROUTINE)])
      setDiscussed(Math.random() < 0.3)
    }
    setTimeout(() => go(1), 0)
  }
  const selfCheck = selfTestsFor({ regionId, sensation, intensity, impact, trend, answers })
  const showSelfTest = selfCheck.tests.length > 0 || (!!selfCheck.skipReason && !['chest', 'abdomen', 'head'].includes(regionId))
  const steps: Step[] = ['safety', 'what', 'details', 'when', 'intensity', 'impact', 'context', ...(afterQuestions.length ? (['personal'] as Step[]) : []), ...(showSelfTest ? (['selftest'] as Step[]) : []), 'review']
  const [step, setStep] = useState<Step>('safety')
  const idx = steps.indexOf(step)
  const go = (dir: 1 | -1) => setStep(steps[Math.min(steps.length - 1, Math.max(0, (idx < 0 ? steps.length - 1 : idx) + dir))])
  const setAnswer = (id: string, v: string, multi?: boolean) => {
    if (!multi) setEditing(null)
    setAnswers((a) => {
      if (!multi) return { ...a, [id]: a[id] === v ? '' : v }
      const cur = Array.isArray(a[id]) ? (a[id] as string[]) : []
      const exclusive = /^(No clear pattern|None of these|Nothing so far|Nothing I can tell|No weakness|Nothing yet|No|Not much|I feel fine|Not sure)$/
      const next = cur.includes(v) ? cur.filter((x) => x !== v) : exclusive.test(v) ? [v] : [...cur.filter((x) => !exclusive.test(x)), v]
      return { ...a, [id]: next }
    })
  }

  const highIntensityHint = intensity >= 8 && (frequency === 'constant' || trend === 'worsening' || impact === 'severe')

  const canNext: Record<Step, boolean> = {
    safety: true,
    what: !!sensation,
    details: true,
    selftest: true,
    when: !!onset && (onset !== 'custom' || !!customDate) && (prior.length > 0 || !!previous),
    intensity: !!frequency,
    impact: !!impact && (startedToday || !!trend),
    context: discussed !== null,
    personal: true,
    review: true,
  }

  const buildObservation = (): HealthObservation => {
    const nowIso = now.toISOString()
    return {
      id: uid('obs'),
      regionId,
      side,
      sensation,
      description: description.trim(),
      onsetDate,
      intensity,
      frequency: frequency as Frequency,
      previousEpisodes: (previous || 'unsure') as YesNoUnsure,
      routineChanges: routine.filter((r) => r !== 'Nothing I can think of'),
      functionalImpact: impact as FunctionalImpact,
      trend: (trend || 'unchanged') as Trend,
      discussedWithProfessional: !!discussed,
      status: trend === 'improving' ? 'improving' : 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
      notes: [],
      details: shownAnswers,
      selfTests: selfCheck.tests.filter((t) => results[t.id] !== undefined).map((t) => ({ testId: t.id, value: results[t.id], at: nowIso })),
    }
  }
  const draftPlan = step === 'review' && sensation && frequency && impact ? recoveryPlan(buildObservation(), prior.length, now) : null

  const save = () => {
    const observation = buildObservation()
    const age = shownAnswers.about_age as string | undefined
    const sx = shownAnswers.about_sex as string | undefined
    if (age || sx) dispatch({ type: 'SET_PROFILE_FACTS', ageBand: age, sex: sx === 'Female' ? 'female' : sx === 'Male' ? 'male' : sx ? 'other' : undefined })
    const plan = recoveryPlan(observation, prior.length, now)
    dispatch({ type: 'ADD_OBSERVATION', observation, checkpoints: plan.checkpoints.map((c) => ({ kind: c.kind, date: c.date.toISOString(), prompt: c.prompt })) })
    const first = plan.checkpoints[0]
    notify('Observation saved', first ? `First check-in: ${first.date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}.` : 'Added to your health timeline.')
    setSaved(observation)
  }

  if (saved)
    return (
      <div className="animate-fade-up">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-100 text-teal-700">
            <Check size={17} />
          </span>
          <div>
            <h3 className="text-[17px] font-semibold tracking-tight">Observation saved</h3>
            <p className="text-[13px] text-navy-500">
              Check-ins have been scheduled automatically from the expected course.
            </p>
          </div>
        </div>
        <FlagNotes flags={answerFlags(saved.regionId, saved.sensation, saved.details ?? {})} />
        <div className="mt-5 space-y-3">
          <PossibleConditionsCard observation={saved} />
          <ProfessionalSuggestionCard observation={saved} />
        </div>
        <div className="mt-6 flex justify-end border-t border-line pt-4">
          <Button variant="primary" onClick={() => onDone(saved)}>
            Done
          </Button>
        </div>
      </div>
    )

  if (emergency) return <EmergencyPanel onBack={() => setEmergency(false)} onClose={onCancel} />

  const flagList = redFlagsFor(regionId)

  return (
    <div className="flex h-full flex-col">
      {/* progress */}
      <div className="mb-5 flex items-center gap-3">
        {idx > 0 ? (
          <button onClick={() => go(-1)} className="rounded-md p-1 text-navy-500 hover:bg-navy-100" aria-label="Previous question">
            <ArrowLeft size={18} />
          </button>
        ) : (
          <span className="w-[26px]" />
        )}
        <div className="flex flex-1 gap-1" aria-hidden>
          {steps.map((s, i) => (
            <span key={s} className={cx('h-1 flex-1 rounded-full transition-colors', i <= idx ? 'bg-teal-500' : 'bg-navy-100')} />
          ))}
        </div>

      </div>

      <div key={step} className="animate-fade-up flex-1">
        {step === 'safety' && (
          <Q title="First, a quick safety check" sub="Are you experiencing any of these right now?">
            <div className="space-y-2">
              {flagList.map((f) => (
                <label key={f.id} className={cx('flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-[14px] transition-colors', flags.includes(f.id) ? 'border-alert-600 bg-alert-100' : 'border-line hover:border-line-strong')}>
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 accent-[#b4473a]"
                    checked={flags.includes(f.id)}
                    onChange={(e) => setFlags((x) => (e.target.checked ? [...x, f.id] : x.filter((y) => y !== f.id)))}
                  />
                  <span className="text-navy-900">{f.label}</span>
                </label>
              ))}
            </div>
            <p className="mt-3 text-[12px] text-navy-400">Prototype screening list. Not yet reviewed by a clinician.</p>
          </Q>
        )}

        {step === 'what' && (
          <Q title="What are you experiencing?" sub={`${region.name}${region.bilateral ? '' : ''}`}>
            {region.bilateral && (
              <div className="mb-5">
                <p className="mb-2 text-[13px] font-medium text-navy-700">Which side?</p>
                <div className="flex flex-wrap gap-2">
                  {(['left', 'right', 'both'] as Side[]).map((s) => (
                    <Chip key={s} selected={side === s} onClick={() => setSide(s)}>
                      {s === 'both' ? 'Both' : s[0].toUpperCase() + s.slice(1)}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {SENSATIONS.map((s) => (
                <Chip key={s} selected={sensation === s} onClick={() => setSensation(s)}>
                  {s}
                </Chip>
              ))}
            </div>
            <textarea
              className={cx(inputCls, 'mt-4 min-h-[84px] resize-none')}
              placeholder="In your own words (optional) — e.g. 'Dull ache after sitting for long periods'"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={400}
            />
          </Q>
        )}

        {step === 'details' && (
          <Q title={`About your ${region.name.toLowerCase()}`} sub="Questions adapt to your answers and history. Skip any you're unsure about.">
            <QuestionFlow questions={visibleQuestions} current={currentOf(visibleQuestions)} ctx={ctx} answers={answers} onAnswer={setAnswer} onNext={(id) => { setConfirmed((c) => [...c, id]); setEditing(null) }} onEdit={setEditing} onSkip={() => { skipQuestion('details'); setTimeout(() => go(1), 0) }} onFinish={() => go(1)} />
            <FlagNotes flags={detailFlags} />
          </Q>
        )}

        {step === 'personal' && (
          <Q title="A few more, just for you" sub="Based on how strong it is and how it's changing.">
            <QuestionFlow questions={afterQuestions} current={currentOf(afterQuestions)} ctx={ctx} answers={answers} onAnswer={setAnswer} onNext={(id) => { setConfirmed((c) => [...c, id]); setEditing(null) }} onEdit={setEditing} onSkip={() => { skipQuestion('after'); setTimeout(() => go(1), 0) }} onFinish={() => go(1)} />
            <FlagNotes flags={detailFlags} />
          </Q>
        )}

        {step === 'selftest' && (
          <Q title="Optional: a quick self-check" sub="A quick test to compare over time. Optional.">
            {selfCheck.tests.length === 0 ? (
              <p className="rounded-xl bg-amber-100 p-3.5 text-[14px] text-navy-900 ring-1 ring-amber-200">{selfCheck.skipReason}</p>
            ) : (
              <div className="space-y-3">
                {selfCheck.tests.map((t, i) => (
                  <SelfTestCard
                    key={t.id}
                    test={t}
                    value={results[t.id]}
                    defaultOpen={i === 0}
                    onChange={(v) =>
                      setResults((r) => {
                        const n = { ...r }
                        if (v === undefined) delete n[t.id]
                        else n[t.id] = v
                        return n
                      })
                    }
                  />
                ))}
                <p className="text-[12px] text-navy-400">Measures function, not cause. Compared only with your own results.</p>
              </div>
            )}
          </Q>
        )}

        {step === 'when' && (
          <Q title="When did it begin?">
            <div className="grid gap-2 sm:grid-cols-2">
              {ONSET.map((o) => (
                <Chip key={o.id} selected={onset === o.id} onClick={() => setOnset(o.id)} className="!rounded-xl py-2.5 text-left">
                  {o.label}
                </Chip>
              ))}
              <Chip selected={onset === 'custom'} onClick={() => setOnset('custom')} className="!rounded-xl py-2.5 text-left">
                Pick a date
              </Chip>
            </div>
            {onset === 'custom' && (
              <input type="date" className={cx(inputCls, 'mt-3 max-w-xs')} max={isoDate(now)} value={customDate} onChange={(e) => setCustomDate(e.target.value)} aria-label="Start date" />
            )}
            {prior.length > 0 ? (
              <div className="mt-6 rounded-xl bg-teal-50 p-3.5 text-[13px] text-teal-700 ring-1 ring-teal-100">
                You've recorded {regionPhrase(regionId)} discomfort {prior.length === 1 ? 'once' : `${prior.length} times`} before, most recently {relativeDays(prior[0].createdAt, now)}. This entry will be linked to that history.
              </div>
            ) : (
              <div className="mt-6">
                <p className="mb-2 text-[13px] font-medium text-navy-700">Has this happened before?</p>
                <div className="flex flex-wrap gap-2">
                  {(['yes', 'no', 'unsure'] as YesNoUnsure[]).map((v) => (
                    <Chip key={v} selected={previous === v} onClick={() => setPrevious(v)}>
                      {v === 'unsure' ? 'Not sure' : v[0].toUpperCase() + v.slice(1)}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
          </Q>
        )}

        {step === 'intensity' && (
          <Q title="How intense is it right now?" sub="0 is no discomfort, 10 is the worst you can imagine.">
            <div className="rounded-2xl border border-line p-5">
              <div className="flex items-baseline justify-center gap-1">
                <span className="text-5xl font-semibold tabular-nums tracking-tight">{intensity}</span>
                <span className="text-lg text-navy-400">/10</span>
              </div>
              <input type="range" min={0} max={10} step={1} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="mt-4 w-full" aria-label="Intensity from 0 to 10" />
              <div className="mt-1 flex justify-between text-[11px] text-navy-400">
                <span>None</span>
                <span>Moderate</span>
                <span>Worst imaginable</span>
              </div>
            </div>
            <p className="mb-2 mt-6 text-[13px] font-medium text-navy-700">Is it constant or does it come and go?</p>
            <div className="flex flex-wrap gap-2">
              <Chip selected={frequency === 'constant'} onClick={() => setFrequency('constant')}>
                Constant
              </Chip>
              <Chip selected={frequency === 'occasional'} onClick={() => setFrequency('occasional')}>
                Comes and goes
              </Chip>
            </div>
          </Q>
        )}

        {step === 'impact' && (
          <Q title="Does it interfere with your daily activities?">
            <div className="space-y-2">
              {IMPACT.map((i) => (
                <button
                  key={i.id}
                  onClick={() => setImpact(i.id)}
                  aria-pressed={impact === i.id}
                  className={cx('flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition-colors', impact === i.id ? 'border-teal-600 ring-1 ring-teal-600' : 'border-line hover:border-line-strong')}
                >
                  <span>
                    <span className="block text-[14px] font-medium">{i.label}</span>
                    <span className="block text-[12px] text-navy-500">{i.hint}</span>
                  </span>
                  {impact === i.id && <Check size={16} className="text-teal-600" />}
                </button>
              ))}
            </div>
            {!startedToday && (
              <>
                <p className="mb-2 mt-6 text-[13px] font-medium text-navy-700">Since it started, is it…</p>
                <div className="flex flex-wrap gap-2">
                  {(['improving', 'unchanged', 'worsening'] as Trend[]).map((t) => (
                    <Chip key={t} selected={trend === t} onClick={() => setTrend(t)}>
                      {t[0].toUpperCase() + t.slice(1)}
                    </Chip>
                  ))}
                </div>
              </>
            )}
          </Q>
        )}

        {step === 'context' && (
          <Q title="Has anything changed in your routine recently?" sub="Optional. Pick any that apply.">
            <div className="flex flex-wrap gap-2">
              {ROUTINE.map((r) => (
                <Chip
                  key={r}
                  selected={routine.includes(r)}
                  onClick={() =>
                    setRoutine((x) => (r === 'Nothing I can think of' ? ['Nothing I can think of'] : x.includes(r) ? x.filter((y) => y !== r) : [...x.filter((y) => y !== 'Nothing I can think of'), r]))
                  }
                >
                  {r}
                </Chip>
              ))}
            </div>
            <p className="mb-2 mt-6 text-[13px] font-medium text-navy-700">Have you already discussed it with a healthcare professional?</p>
            <div className="flex gap-2">
              <Chip selected={discussed === true} onClick={() => setDiscussed(true)}>
                Yes
              </Chip>
              <Chip selected={discussed === false} onClick={() => setDiscussed(false)}>
                Not yet
              </Chip>
            </div>
          </Q>
        )}

        {step === 'review' && (
          <Q title="Review and save">
            <dl className="divide-y divide-line rounded-xl border border-line text-[14px]">
              <Row k="Region" v={`${region.name}${side !== 'center' ? ` · ${side === 'both' ? 'both sides' : side}` : ''}`} />
              <Row k="Experience" v={sensation + (description ? ` — “${description}”` : '')} />
              <Row k="Started" v={onsetDate ? `${relativeDays(onsetDate, now)}` : '—'} />
              <Row k="Intensity" v={`${intensity}/10 · ${frequency === 'constant' ? 'constant' : 'comes and goes'}`} />
              <Row k="Daily impact" v={IMPACT.find((i) => i.id === impact)?.label ?? '—'} />
              {!startedToday && <Row k="Trend" v={trend || '—'} />}
              {routine.length > 0 && <Row k="Routine changes" v={routine.join(', ')} />}
              {[...visibleQuestions, ...afterQuestions]
                .filter((q) => (Array.isArray(answers[q.id]) ? (answers[q.id] as string[]).length > 0 : !!answers[q.id]))
                .map((q) => (
                  <Row key={q.id} k={(q.short ?? labelOf(q, ctx)).replace(/\?$/, '')} v={formatAnswer(answers[q.id])} />
                ))}
              {selfCheck.tests
                .filter((t) => results[t.id] !== undefined)
                .map((t) => (
                  <Row key={t.id} k={t.name} v={formatResult(t.id, results[t.id])} />
                ))}
            </dl>
            <FlagNotes flags={detailFlags} />

            {highIntensityHint && (
              <div className="mt-4 flex gap-3 rounded-xl bg-amber-100 p-3.5 text-[13px] text-navy-900 ring-1 ring-amber-200">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
                <p>Strong discomfort that's affecting you: consider contacting a doctor or pharmacist today.</p>
              </div>
            )}

            {draftPlan && (
              <div className="mt-5">
                <CoursePlan plan={draftPlan} now={now} />
              </div>
            )}
          </Q>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        {step === 'safety' ? (
          flags.length > 0 ? (
            <Button variant="danger" onClick={() => setEmergency(true)}>
              Get urgent guidance
            </Button>
          ) : (
            <Button variant="primary" onClick={() => go(1)}>
              None of these — continue
            </Button>
          )
        ) : step === 'review' ? (
          <Button variant="primary" onClick={save}>
            <Check size={16} /> Save observation
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            {!['selftest', 'details', 'personal'].includes(step) && (
              <Button variant="ghost" onClick={skipStep} title="Demo: fills a random answer and moves on">
                Skip <span className="text-[11px] font-normal text-navy-400">(demo)</span>
              </Button>
            )}
            <Button variant="primary" disabled={!canNext[step]} onClick={() => go(1)}>
              {step === 'selftest' && Object.keys(results).length === 0 ? 'Skip' : 'Continue'}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function Q({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[19px] font-semibold tracking-tight text-navy-900">{title}</h3>
      {sub && <p className="mt-1 text-[13px] text-navy-500">{sub}</p>}
      <div className="mt-5">{children}</div>
    </div>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-4 px-4 py-2.5">
      <dt className="w-32 shrink-0 text-navy-500">{k}</dt>
      <dd className="text-navy-900 first-letter:uppercase">{v}</dd>
    </div>
  )
}

export function EmergencyPanel({ onBack, onClose }: { onBack?: () => void; onClose: () => void }) {
  return (
    <div className="animate-fade-up">
      <div className="rounded-2xl bg-alert-100 p-5 ring-1 ring-alert-600/30">
        <div className="flex items-center gap-2 text-alert-700">
          <AlertTriangle size={20} />
          <h3 className="text-[18px] font-semibold">This may need urgent attention</h3>
        </div>
        <p className="mt-2 text-[14px] text-navy-900">
          What you selected can be a sign of something that needs care now. Please don't wait for a follow-up reminder. Contact emergency services, or a doctor right away if you're unsure.
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {EMERGENCY_NUMBERS.map((n) => (
            <a key={n.number} href={`tel:${n.number}`} className="flex items-center gap-3 rounded-xl bg-surface p-3 ring-1 ring-alert-600/20 hover:ring-alert-600/50">
              <Phone size={18} className="text-alert-600" />
              <span>
                <span className="block text-[18px] font-semibold leading-none">{n.number}</span>
                <span className="mt-1 block text-[11px] text-navy-500">{n.label}</span>
              </span>
            </a>
          ))}
        </div>
      </div>
      <p className="mt-4 text-[12px] text-navy-400">
        SIGNAL doesn't record this as an ordinary observation or schedule a delayed follow-up. Prototype guidance: these escalation rules must be reviewed by clinicians before real-world use.
      </p>
      <div className="mt-6 flex justify-between border-t border-line pt-4">
        {onBack ? (
          <Button variant="ghost" onClick={onBack}>
            I selected this by mistake
          </Button>
        ) : (
          <span />
        )}
        <Button onClick={onClose}>Close</Button>
      </div>
    </div>
  )
}

export const daysSince = (iso: string, now: Date) => daysBetween(iso, now)

function FlagNotes({ flags }: { flags: { level: 'urgent' | 'soon'; message: string }[] }) {
  if (!flags.length) return null
  return (
    <div className="mt-5 space-y-2" role="alert">
      {flags.map((f) => (
        <div key={f.message} className={cx('rounded-xl border p-3 text-[13px] leading-relaxed', f.level === 'urgent' ? 'border-alert-600 bg-alert-100 text-alert-700' : 'border-amber-200 bg-amber-100 text-amber-600')}>
          <span className="font-semibold">{f.level === 'urgent' ? 'Seek care now. ' : 'See a doctor soon. '}</span>
          {f.message}
        </div>
      ))}
    </div>
  )
}

function QuestionFlow({
  questions,
  current,
  ctx,
  answers,
  onAnswer,
  onNext,
  onEdit,
  onSkip,
  onFinish,
}: {
  questions: Question[]
  current?: Question
  ctx: Ctx
  answers: Answers
  onAnswer: (id: string, v: string, multi?: boolean) => void
  onNext: (id: string) => void
  onEdit: (id: string) => void
  onSkip: () => void
  onFinish: () => void
}) {
  const done = questions.filter((q) => q !== current && (Array.isArray(answers[q.id]) ? (answers[q.id] as string[]).length > 0 : !!answers[q.id]))
  const why = current ? whyOf(current, ctx) : undefined
  return (
    <div>
      {done.length > 0 && (
        <ul className="mb-4 space-y-1">
          {done.map((q) => (
            <li key={q.id}>
              <button onClick={() => onEdit(q.id)} className="flex w-full items-baseline gap-2 rounded-lg px-2 py-1 text-left text-[12.5px] hover:bg-canvas" title="Change this answer">
                <span className="min-w-0 flex-1 truncate text-navy-400">{(q.short ?? labelOf(q, ctx)).replace(/\?$/, '')}</span>
                <span className="shrink-0 font-medium text-navy-700">{formatAnswer(answers[q.id])}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {current ? (
        <div key={current.id} className={cx('animate-fade-up rounded-[16px] border p-4', typeof current.label === 'function' ? 'border-amber-200 bg-amber-100/40' : 'border-line bg-surface')}>
          {LIFE_IDS.has(current.id) && <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">About you</p>}
          <p className="text-[15px] font-medium leading-snug text-navy-900">
            {labelOf(current, ctx)}
            {current.multi && <span className="ml-1 text-[12px] font-normal text-navy-400">(pick any)</span>}
          </p>
          {why && <p className="mt-1 text-[12px] text-navy-400">{why}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {current.options.map((o) => (
              <Chip key={o} selected={current.multi ? Array.isArray(answers[current.id]) && (answers[current.id] as string[]).includes(o) : answers[current.id] === o} onClick={() => onAnswer(current.id, o, current.multi)}>
                {o}
              </Chip>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2">
            {current.multi && (
              <Button size="sm" variant="primary" disabled={!(Array.isArray(answers[current.id]) && (answers[current.id] as string[]).length)} onClick={() => onNext(current.id)}>
                Next
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={onSkip} title="Demo: answers the remaining questions at random">
              Skip to end <span className="text-[11px] font-normal text-navy-400">(demo)</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="animate-fade-up rounded-[16px] border border-teal-200 bg-teal-50 p-4">
          <p className="text-[14px] font-medium text-navy-900">That's everything we need here.</p>
          <Button size="sm" variant="primary" className="mt-3" onClick={onFinish}>
            Continue
          </Button>
        </div>
      )}
    </div>
  )
}
