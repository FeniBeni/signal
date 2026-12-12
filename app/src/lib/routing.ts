import { answerFlags } from './questions'
// Suggests which TYPE of healthcare professional a person could talk to about
// what they recorded. It's routing guidance, not a diagnosis: it is based only
// on body region, the kind of sensation and the reported effect on daily life.
//
// IMPORTANT: prototype rules written for the hackathon (French care pathway:
// the GP / médecin traitant is the usual first point of contact). They have
// NOT been reviewed by a clinician and must be before any real-world use.
import { regionPhrase } from './regions'
import type { HealthObservation } from './types'

export interface ProfessionalSuggestion {
  id: string
  title: string // e.g. "Physiotherapist"
  local: string // French name
  why: string
}

export interface RoutingResult {
  timing: 'soon' | 'routine' | 'self-care'
  timingLabel: string
  primary: ProfessionalSuggestion
  alternatives: ProfessionalSuggestion[]
  basedOn: string
}

const P = {
  gp: { id: 'gp', title: 'General practitioner', local: 'Médecin généraliste / médecin traitant' },
  physio: { id: 'physio', title: 'Physiotherapist', local: 'Kinésithérapeute' },
  pharmacist: { id: 'pharmacist', title: 'Pharmacist', local: 'Pharmacien' },
  podiatrist: { id: 'podiatrist', title: 'Podiatrist', local: 'Pédicure-podologue' },
  dermatologist: { id: 'dermatologist', title: 'Dermatologist', local: 'Dermatologue' },
  sports: { id: 'sports', title: 'Sports medicine doctor', local: 'Médecin du sport' },
  occupational: { id: 'occupational', title: 'Occupational health doctor', local: 'Médecin du travail' },
} as const

const MSK = new Set(['neck', 'shoulders', 'arms', 'elbows', 'wrists-hands', 'upper-back', 'lower-back', 'hips', 'thighs', 'knees', 'calves', 'ankles'])

export function suggestProfessional(o: HealthObservation): RoutingResult {
  const where = regionPhrase(o.regionId)
  const strong = o.intensity >= 7 || o.functionalImpact === 'severe' || o.trend === 'worsening'
  const mild = o.intensity <= 3 && (o.functionalImpact === 'none' || o.functionalImpact === 'mild') && o.trend !== 'worsening'
  const nerve = /tingling|numb|weakness/i.test(o.sensation)
  const skin = /skin/i.test(o.sensation)
  const swelling = /swelling/i.test(o.sensation)
  const d = o.details ?? {}
  const list = (k: string) => (Array.isArray(d[k]) ? (d[k] as string[]) : d[k] ? [String(d[k])] : [])
  const exercise = o.routineChanges.includes('New exercise') || o.routineChanges.includes('Minor knock or strain') || list('started').includes('After more exercise') || list('training_change').length > 0 || list('activity').includes('Training for an event')
  const desk = o.routineChanges.includes('More desk time') || list('day').includes('Mostly sitting')
  const unstableKnee = list('mechanical').some((m) => m === 'Locking or catching' || m === 'Giving way')
  const afterInjury = /twist or fall|knock/.test(String(d.started ?? ''))
  const radiating = /below the knee|Down the arm/.test(String(d.spread ?? ''))
  const morningHeel = o.regionId === 'feet' && list('worse_when').includes('First steps in the morning')

  const basedOn = `Based on what you recorded: ${o.sensation.toLowerCase()} in the ${where} area, ${o.intensity}/10, ${o.functionalImpact === 'none' ? 'no' : o.functionalImpact} effect on daily activities${o.trend === 'worsening' ? ', getting worse' : ''}.`

  let primary: ProfessionalSuggestion
  const alternatives: ProfessionalSuggestion[] = []

  // Torso-front and head entries always start with a GP.
  if (o.regionId === 'chest' || o.regionId === 'abdomen' || o.regionId === 'head') {
    primary = { ...P.gp, why: `A GP is the right first contact for ${where} symptoms. They can examine you and refer you on if needed.` }
    if (mild) alternatives.push({ ...P.pharmacist, why: 'For advice on mild, short-lived discomfort.' })
  } else if (skin) {
    primary = { ...P.gp, why: 'A GP can look at a skin change first and refer you to a dermatologist if needed.' }
    alternatives.push({ ...P.dermatologist, why: 'A skin specialist, usually seen after a GP referral in France.' })
  } else if ((o.regionId === 'knees' || o.regionId === 'ankles') && (unstableKnee || afterInjury)) {
    primary = { ...P.gp, why: `Because it ${afterInjury ? 'started after a twist or fall' : 'locks or gives way'}, have the ${where} examined by a GP first. They can refer you to a sports doctor or for imaging if needed.` }
    alternatives.push({ ...P.sports, why: 'Specialises in joint and sport injuries.' })
  } else if (radiating) {
    primary = { ...P.gp, why: 'Because it spreads into the limb, a GP should take a look first. They can then guide you to physiotherapy or a specialist.' }
    alternatives.push({ ...P.physio, why: 'Often helpful once a GP has assessed it, usually on prescription in France.' })
  } else if (nerve) {
    primary = { ...P.gp, why: 'Tingling, numbness or weakness is worth having a GP assess. They can arrange tests or a specialist referral if needed.' }
    if (desk && (o.regionId === 'wrists-hands' || o.regionId === 'elbows' || o.regionId === 'neck')) {
      alternatives.push({ ...P.occupational, why: 'You noted more desk time. They can look at your workstation set-up.' })
    }
  } else if (o.regionId === 'feet') {
    primary = { ...P.podiatrist, why: morningHeel ? 'A foot specialist can look at heel discomfort that is worst with the first steps of the day, and advise on footwear and insoles.' : 'A foot specialist for recurring foot discomfort, footwear and gait.' }
    alternatives.push({ ...P.gp, why: 'If it persists, follows an injury or comes with swelling.' })
  } else if (MSK.has(o.regionId)) {
    if (swelling || strong) {
      primary = { ...P.gp, why: `With ${swelling ? 'swelling' : 'strong or worsening discomfort'}, start with a GP, who can examine the ${where} and prescribe physiotherapy if useful.` }
      alternatives.push({ ...P.physio, why: 'Often the next step for movement-related discomfort, usually on prescription in France.' })
    } else {
      primary = { ...P.physio, why: `A physiotherapist specialises in movement, posture and recovery for ${where} discomfort.` }
      alternatives.push({ ...P.gp, why: 'Your usual first contact, and in France often needed to prescribe physiotherapy sessions.' })
    }
    if (exercise) alternatives.push({ ...P.sports, why: 'You noted a change in exercise. They can advise on training load and safe return.' })
    if (desk && !exercise) alternatives.push({ ...P.occupational, why: 'You noted more desk time. They can look at your workstation set-up.' })
  } else {
    primary = { ...P.gp, why: 'Your GP is the usual first point of contact and can refer you on.' }
  }

  if (mild && primary.id !== 'pharmacist' && !alternatives.some((a) => a.id === 'pharmacist')) {
    alternatives.push({ ...P.pharmacist, why: 'For quick advice on mild discomfort without an appointment.' })
  }

  const flags = answerFlags(o.regionId, o.sensation, d)
  const urgentFlag = flags.some((f) => f.level === 'urgent')
  const soonFlag = flags.some((f) => f.level === 'soon')
  if ((urgentFlag || soonFlag) && primary.id !== 'gp') {
    alternatives.unshift(primary)
    primary = { ...P.gp, why: 'Some of your answers are worth a doctor checking first. They can then guide you to the right specialist or therapist.' }
  }
  const timing: RoutingResult['timing'] = strong || urgentFlag || soonFlag ? 'soon' : mild ? 'self-care' : 'routine'
  const timingLabel = urgentFlag
    ? 'Some of your answers need urgent care: call 15 (SAMU) or 112, or go to an emergency department now.'
    : soonFlag
      ? 'Based on your answers, book to see a doctor within the next day or two, sooner if it gets worse.'
      : timing === 'soon'
      ? 'Consider booking an appointment in the next few days, or sooner if it gets worse.'
      : timing === 'routine'
        ? 'Worth mentioning at an appointment, especially if it continues or comes back.'
        : 'If it continues, comes back or changes, consider talking to a professional.'

  return { timing, timingLabel, primary, alternatives: alternatives.slice(0, 2), basedOn }
}
