// Simple, widely used self-checks of FUNCTION (strength, mobility, balance).
// They give people a number they can track over time and share with a
// professional. They are not diagnostic tests, and results are compared only
// with the person's own previous results, never with "normal" scores.
//
// Sources for the protocols:
// - 30-Second Chair Stand: CDC STEADI (cdc.gov/steadi)
// - Single-leg stance: common balance test used in physiotherapy and in the
//   CDC STEADI 4-Stage Balance Test
// - Heel-raise test, fingertip-to-floor, reach tests: standard physiotherapy
//   mobility/strength checks
// Selection rules are hackathon prototypes and need clinical review.
import type { Answers } from './questions'
import type { FunctionalImpact } from './types'

export interface SelfTest {
  id: string
  name: string
  measures: string
  duration: string
  youNeed: string
  steps: string[]
  record: { kind: 'count'; unit: string; max: number } | { kind: 'choice'; options: string[] }
  safety: string
  balance?: boolean
  source?: string
}

export const SELF_TESTS: Record<string, SelfTest> = {
  chair_stand: {
    id: 'chair_stand',
    name: '30-second chair stand',
    measures: 'Leg strength and endurance',
    duration: '30 seconds',
    youNeed: 'A sturdy chair without wheels, placed against a wall, and a timer',
    steps: [
      'Sit in the middle of the chair, feet flat on the floor, shoulder-width apart.',
      'Cross your arms over your chest, hands on opposite shoulders.',
      'Start the timer. Stand up fully, then sit back down.',
      'Repeat as many times as you comfortably can in 30 seconds.',
      'Count each full stand. If you are more than halfway up at 30 seconds, count it.',
    ],
    record: { kind: 'count', unit: 'stands', max: 40 },
    safety: 'Stop if pain increases sharply or you feel dizzy. Have someone nearby if you feel unsteady.',
    source: 'CDC STEADI 30-Second Chair Stand',
  },
  single_leg: {
    id: 'single_leg',
    name: 'Single-leg balance',
    measures: 'Balance and ankle, knee and hip control',
    duration: 'Up to 30 seconds per leg',
    youNeed: 'A timer, and a wall or counter within reach',
    steps: [
      'Stand next to a counter or wall, without holding it.',
      'Lift one foot off the floor and start the timer.',
      'Stop the timer when your foot touches down or you grab the support. Stop at 30 seconds.',
      'Record the time for the affected side.',
    ],
    record: { kind: 'count', unit: 'seconds', max: 30 },
    safety: 'Always keep support within reach. Skip this if you have had recent falls or dizziness.',
    balance: true,
    source: 'Based on the CDC STEADI balance test',
  },
  heel_raise: {
    id: 'heel_raise',
    name: 'Heel-raise test',
    measures: 'Calf strength and endurance',
    duration: 'About 1 minute',
    youNeed: 'A wall or counter for fingertip support',
    steps: [
      'Stand on the affected leg, fingertips lightly on a wall for balance.',
      'Rise up onto your toes as high as you can, then lower slowly.',
      'Keep a steady pace, about one rise every two seconds.',
      'Count how many full rises you can do before the height drops or it becomes uncomfortable (stop at 25).',
    ],
    record: { kind: 'count', unit: 'rises', max: 25 },
    safety: 'Stop if pain increases sharply. Skip it right after an ankle injury.',
    balance: true,
  },
  forward_bend: {
    id: 'forward_bend',
    name: 'Forward bend reach',
    measures: 'Back and hamstring flexibility',
    duration: 'Under a minute',
    youNeed: 'Some floor space',
    steps: [
      'Stand with feet together and knees straight but not locked.',
      'Slowly bend forward, letting your arms hang towards the floor.',
      'Go only as far as is comfortable. Do not bounce.',
      'Note where your fingertips reach, then slowly roll back up.',
    ],
    record: { kind: 'choice', options: ['Above the knees', 'Knees', 'Mid-shin', 'Ankles', 'Floor'] },
    safety: 'Move slowly and stop at the first sharp pain or if pain spreads down the leg.',
  },
  neck_turn: {
    id: 'neck_turn',
    name: 'Neck turn check',
    measures: 'Neck rotation',
    duration: 'Under a minute',
    youNeed: 'A chair',
    steps: [
      'Sit upright with your shoulders still.',
      'Slowly turn your head to look over one shoulder, as far as is comfortable.',
      'Repeat on the other side.',
      'Note how far you can turn towards the side that bothers you most.',
    ],
    record: { kind: 'choice', options: ['Chin reaches the shoulder', 'About three quarters', 'About half', 'Less than half'] },
    safety: 'Move slowly. Stop if you feel dizzy or pain spreads into the arm.',
  },
  arm_raise: {
    id: 'arm_raise',
    name: 'Overhead arm raise',
    measures: 'Shoulder range of movement',
    duration: 'Under a minute',
    youNeed: 'Space to raise your arms',
    steps: [
      'Stand with your back against a wall.',
      'Slowly raise the affected arm forward and up, thumb pointing up.',
      'Go as high as is comfortable.',
      'Note where your hand reaches.',
    ],
    record: { kind: 'choice', options: ['Touches the wall above the head', 'Straight up, not touching', 'Head height', 'Shoulder height', 'Below shoulder height'] },
    safety: 'Stop if pain increases sharply.',
  },
  back_reach: {
    id: 'back_reach',
    name: 'Behind-the-back reach',
    measures: 'Shoulder mobility',
    duration: 'Under a minute',
    youNeed: 'Nothing',
    steps: [
      'Reach the affected arm behind your back, palm facing out.',
      'Slide your hand up your spine as far as is comfortable.',
      'Note where your thumb reaches.',
    ],
    record: { kind: 'choice', options: ['Between the shoulder blades', 'Bra line / mid-back', 'Lower back', 'Waist', 'Buttock'] },
    safety: 'Stop if pain increases sharply.',
  },
  grip_fist: {
    id: 'grip_fist',
    name: 'Open-and-close hand test',
    measures: 'Hand and finger function',
    duration: '15 seconds',
    youNeed: 'A timer',
    steps: [
      'Rest your forearm on a table, palm up.',
      'Start the timer. Make a full fist, then open your fingers fully.',
      'Repeat as many times as you comfortably can in 15 seconds.',
      'Count the full fists.',
    ],
    record: { kind: 'count', unit: 'fists', max: 60 },
    safety: 'Stop if pain increases sharply.',
  },
}

interface Ctx {
  regionId: string
  sensation: string
  intensity: number
  impact: FunctionalImpact | ''
  trend: string
  answers: Answers
}

/** Pick 0–2 self-checks that fit what the person reported. */
export function selfTestsFor(c: Ctx): { tests: SelfTest[]; skipReason?: string } {
  if (['chest', 'abdomen', 'head'].includes(c.regionId)) return { tests: [], skipReason: 'There is no self-check for this area. A professional is the right person to assess it.' }
  if (c.intensity >= 7 || c.impact === 'severe' || c.trend === 'worsening')
    return { tests: [], skipReason: "We're not suggesting a self-check because you described strong or worsening discomfort. Please rest and consider contacting a professional." }
  const injured = /twist or fall/.test(String(c.answers.started ?? ''))
  const unstable = Array.isArray(c.answers.mechanical) && (c.answers.mechanical as string[]).includes('Giving way')
  const balanceOk = !injured && !unstable

  const ids: string[] = (() => {
    switch (c.regionId) {
      case 'lower-back':
        return ['forward_bend', 'chair_stand']
      case 'upper-back':
        return ['arm_raise']
      case 'neck':
        return ['neck_turn']
      case 'shoulders':
        return ['arm_raise', 'back_reach']
      case 'arms':
      case 'elbows':
      case 'wrists-hands':
        return ['grip_fist']
      case 'hips':
      case 'thighs':
        return ['chair_stand', 'single_leg']
      case 'knees':
        return injured ? [] : ['chair_stand', 'single_leg']
      case 'calves':
        return ['heel_raise']
      case 'ankles':
      case 'feet':
        return injured ? [] : ['single_leg', 'heel_raise']
      default:
        return []
    }
  })()

  const tests = ids.map((id) => SELF_TESTS[id]).filter((t) => balanceOk || !t.balance)
  if (!tests.length) return { tests: [], skipReason: 'Because this started with an injury or the joint gives way, we are not suggesting a self-check. Consider having it looked at.' }
  return { tests: tests.slice(0, 2) }
}

export const formatResult = (testId: string, value: string | number) => {
  const t = SELF_TESTS[testId]
  if (!t) return String(value)
  return t.record.kind === 'count' ? `${value} ${t.record.unit}` : String(value)
}
