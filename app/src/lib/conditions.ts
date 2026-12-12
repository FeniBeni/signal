// "Possible conditions": an educational, NON-DIAGNOSTIC list of common
// conditions that are sometimes associated with what a person recorded.
// Team decision 002: shown unranked, with no probabilities or scores, always
// next to "who to talk to", and never for chest symptoms or urgent flags.
// Each entry links to the NHS website search so information comes from a
// trusted public source. Rules are hackathon prototypes: clinical review needed.
import type { HealthObservation } from './types'

export interface PossibleCondition {
  id: string
  name: string
  plain: string
  matched: string // what in the record put it on the list
  url: string
}

const nhs = (q: string) => `https://www.nhs.uk/search/results?q=${encodeURIComponent(q)}`

interface Rule {
  id: string
  name: string
  plain: string
  regions: string[]
  test?: (o: HealthObservation, d: Det) => string | false // returns the "matched" reason, or false
}

type Det = { has: (k: string, v: string | RegExp) => boolean }

const sens = (o: HealthObservation, re: RegExp) => re.test(o.sensation)

const RULES: Rule[] = [
  // Back
  { id: 'nonspecific-back', name: 'Non-specific back pain (muscle or ligament strain)', plain: 'The most common kind of back pain. It is linked to strain or posture rather than a specific injury and usually improves with time and movement.', regions: ['lower-back', 'upper-back'], test: (o) => (sens(o, /ache|pain|stiff/i) ? 'back ache or stiffness' : false) },
  { id: 'sciatica', name: 'Sciatica', plain: 'Irritation of the sciatic nerve, which can cause pain, tingling or numbness running from the lower back down the leg.', regions: ['lower-back'], test: (_o, d) => (d.has('spread', /leg/) ? 'pain spreading down the leg' : false) },
  { id: 'postural', name: 'Posture-related back or neck pain', plain: 'Discomfort linked to long periods sitting or looking at screens, often eased by movement and workstation changes.', regions: ['lower-back', 'upper-back', 'neck'], test: (o, d) => (o.routineChanges.includes('More desk time') || d.has('worse_when', /Sitting|Screen/) ? 'worse with sitting or desk time' : false) },
  { id: 'inflammatory-back', name: 'Inflammatory back pain (for example axial spondyloarthritis)', plain: 'Less common. Back stiffness that lasts a long time in the morning and improves with movement. A doctor can check for it.', regions: ['lower-back'], test: (_o, d) => (d.has('morning_stiffness', '30 minutes or more') && d.has('eases_with', 'Moving around') ? 'long morning stiffness that eases with movement' : false) },
  // Neck & shoulders
  { id: 'neck-strain', name: 'Neck strain', plain: 'Strained neck muscles, often from posture, sleeping position or stress. Usually improves within a few weeks.', regions: ['neck'], test: (o) => (sens(o, /ache|pain|stiff/i) ? 'neck ache or stiffness' : false) },
  { id: 'cervical-radiculopathy', name: 'Trapped or irritated nerve in the neck', plain: 'A nerve in the neck can cause pain, tingling or weakness that travels into the arm.', regions: ['neck'], test: (_o, d) => (d.has('spread', 'Down the arm') ? 'pain spreading down the arm' : false) },
  { id: 'rotator-cuff', name: 'Rotator cuff tendinopathy', plain: 'Irritation of the shoulder tendons, often painful when raising the arm or lying on that side.', regions: ['shoulders'], test: (_o, d) => (d.has('worse_when', /overhead|Lying on that side/) ? 'worse raising the arm or lying on it' : false) },
  { id: 'frozen-shoulder', name: 'Frozen shoulder', plain: 'Gradual stiffness and pain that limit how far the shoulder can move.', regions: ['shoulders'], test: (o, d) => (sens(o, /stiff/i) || d.has('worse_when', 'Reaching behind the back') ? 'stiffness or limited reach' : false) },
  // Arm, elbow, wrist
  { id: 'tennis-elbow', name: 'Tennis elbow', plain: 'Overuse of the forearm muscles causing pain on the outer side of the elbow, often with gripping.', regions: ['elbows'], test: (_o, d) => (d.has('where', 'Outer side') || d.has('worse_when', 'Gripping') ? 'outer elbow pain or worse when gripping' : false) },
  { id: 'golfers-elbow', name: "Golfer's elbow", plain: 'Similar to tennis elbow but on the inner side of the elbow.', regions: ['elbows'], test: (_o, d) => (d.has('where', 'Inner side') ? 'inner elbow pain' : false) },
  { id: 'carpal-tunnel', name: 'Carpal tunnel syndrome', plain: 'Pressure on a nerve in the wrist causing tingling or numbness in the thumb, index and middle fingers, often worse at night.', regions: ['wrists-hands'], test: (o, d) => (sens(o, /tingling|numb/i) && (d.has('fingers', 'Thumb, index and middle') || d.has('worse_when', 'At night')) ? 'tingling in the thumb-side fingers or at night' : false) },
  { id: 'ulnar-nerve', name: 'Ulnar nerve irritation', plain: 'A nerve running past the elbow can cause tingling in the ring and little fingers.', regions: ['wrists-hands', 'elbows'], test: (o, d) => (sens(o, /tingling|numb/i) && d.has('fingers', 'Ring and little finger') ? 'tingling in the ring and little fingers' : false) },
  { id: 'rsi', name: 'Repetitive strain injury', plain: 'Pain in the hands, wrists or forearms from repeated movements such as typing.', regions: ['wrists-hands', 'arms', 'elbows'], test: (o, d) => (d.has('worse_when', /Typing|Phone/) || o.routineChanges.includes('More desk time') ? 'linked to typing or desk work' : false) },
  // Hip & legs
  { id: 'hip-oa', name: 'Hip osteoarthritis', plain: 'Wear in the hip joint, often felt in the groin and worse with walking or stairs. More common with age.', regions: ['hips'], test: (_o, d) => (d.has('where', 'Groin / front') ? 'groin or front-of-hip pain' : false) },
  { id: 'trochanteric', name: 'Outer hip pain (greater trochanteric pain syndrome)', plain: 'Irritated tendons or bursa on the outer hip, often sore when lying on that side.', regions: ['hips'], test: (_o, d) => (d.has('where', 'Outer side') || d.has('worse_when', 'Lying on that side') ? 'outer hip pain or sore lying on it' : false) },
  { id: 'muscle-strain', name: 'Muscle strain', plain: 'An overstretched or slightly torn muscle, usually after activity. Typically improves over days to weeks.', regions: ['thighs', 'calves', 'arms'], test: (o) => (o.routineChanges.includes('New exercise') || o.routineChanges.includes('Minor knock or strain') || sens(o, /ache|pain/i) ? 'pain after activity or strain' : false) },
  { id: 'shin-splints', name: 'Shin splints', plain: 'Pain along the shin bone, common after increasing running or exercise.', regions: ['calves'], test: (o, d) => (o.routineChanges.includes('New exercise') || d.has('worse_when', /activity/) ? 'linked to more exercise' : false) },
  // Knee
  { id: 'pfps', name: "Runner's knee (patellofemoral pain)", plain: 'Pain around or behind the kneecap, often worse on stairs, squatting or after running.', regions: ['knees'], test: (_o, d) => (d.has('worse_when', /Stairs|Squatting|Running/) || d.has('started', 'After more exercise') ? 'worse on stairs, squatting or after exercise' : false) },
  { id: 'knee-oa', name: 'Knee osteoarthritis', plain: 'Wear in the knee joint that causes pain and stiffness, more common with age.', regions: ['knees'], test: (o, d) => (d.has('started', 'Gradually') || sens(o, /stiff/i) ? 'gradual onset or stiffness' : false) },
  { id: 'meniscus', name: 'Meniscus or ligament injury', plain: 'Damage to the cartilage or ligaments in the knee, often after a twist. Can cause swelling, locking or giving way.', regions: ['knees'], test: (_o, d) => (d.has('started', 'After a twist or fall') || d.has('mechanical', /Locking|Giving way/) ? 'twist, locking or giving way' : false) },
  // Ankle & foot
  { id: 'ankle-sprain', name: 'Ankle sprain', plain: 'Stretched or torn ankle ligaments, usually after rolling the ankle.', regions: ['ankles'], test: (_o, d) => (d.has('started', 'After a twist or fall') ? 'started after a twist or fall' : false) },
  { id: 'achilles', name: 'Achilles tendinopathy', plain: 'Pain and stiffness in the tendon at the back of the ankle, often linked to running.', regions: ['ankles', 'calves'], test: (o, d) => (d.has('worse_when', 'Running') || o.routineChanges.includes('New exercise') ? 'linked to running or more exercise' : false) },
  { id: 'plantar-fasciitis', name: 'Plantar fasciitis (plantar heel pain)', plain: 'Pain under the heel, typically worst with the first steps in the morning.', regions: ['feet'], test: (_o, d) => (d.has('where', 'Heel') || d.has('worse_when', 'First steps in the morning') ? 'heel pain or worse with first steps' : false) },
  { id: 'metatarsalgia', name: 'Metatarsalgia', plain: 'Pain in the ball of the foot, often linked to footwear or standing a lot.', regions: ['feet'], test: (_o, d) => (d.has('where', 'Ball of the foot') ? 'pain in the ball of the foot' : false) },
  // Head
  { id: 'tension-headache', name: 'Tension-type headache', plain: 'The most common headache, often felt as a band of pressure across the forehead, linked to stress, posture or screens.', regions: ['head'], test: (_o, d) => (d.has('where', /Forehead|All over|Back of the head/) || d.has('linked_to', /Stress|Screen/) ? 'band-like or stress/screen-related' : false) },
  { id: 'migraine', name: 'Migraine', plain: 'Recurring, often one-sided headaches that can come with sensitivity to light or sound, or nausea.', regions: ['head'], test: (_o, d) => (d.has('where', 'One side') ? 'one-sided headache' : false) },
  { id: 'lifestyle-headache', name: 'Headaches linked to sleep, fluids or meals', plain: 'Headaches can be triggered by too little sleep, not drinking enough, skipped meals or alcohol.', regions: ['head'], test: (_o, d) => (d.has('linked_to', /sleep|drinking|meals|Alcohol/) ? 'linked to sleep, fluids, meals or alcohol' : false) },
  { id: 'eye-strain', name: 'Eye strain', plain: 'Long screen sessions can cause aching around the eyes and forehead.', regions: ['head'], test: (_o, d) => (d.has('where', 'Behind the eyes') || d.has('linked_to', 'Screen time') ? 'behind the eyes or screen-related' : false) },
  // Abdomen
  { id: 'indigestion', name: 'Indigestion', plain: 'Discomfort in the upper abdomen, often after eating.', regions: ['abdomen'], test: (_o, d) => (d.has('where', 'Upper') || d.has('related_to', /Meals|foods/) ? 'upper abdomen or after meals' : false) },
  { id: 'ibs', name: 'Irritable bowel syndrome (IBS)', plain: 'A common long-term condition causing cramps, bloating and changes in bowel habits, often linked to food or stress.', regions: ['abdomen'], test: (_o, d) => (d.has('related_to', /Bowel|Stress|foods/) ? 'linked to bowel movements, food or stress' : false) },
  { id: 'constipation', name: 'Constipation', plain: 'Infrequent or difficult bowel movements, which can cause lower abdominal discomfort.', regions: ['abdomen'], test: (_o, d) => (d.has('where', 'Lower') && d.has('related_to', 'Bowel movements') ? 'lower abdomen, linked to bowel movements' : false) },
  { id: 'period-pain', name: 'Period pain', plain: 'Cramping lower abdominal pain linked to menstrual periods.', regions: ['abdomen'], test: (_o, d) => (d.has('related_to', 'Periods') ? 'linked to periods' : false) },
]

export interface ConditionsResult {
  items: PossibleCondition[]
  withheldReason?: string
}

export function possibleConditions(o: HealthObservation): ConditionsResult {
  if (o.regionId === 'chest') {
    return { items: [], withheldReason: 'We don’t list possible causes for chest symptoms. Some need prompt medical assessment, so please speak to a doctor.' }
  }
  const det = o.details ?? {}
  const d: Det = {
    has: (k, v) => {
      const val = det[k]
      const arr = Array.isArray(val) ? val : val ? [val] : []
      return arr.some((x) => (typeof v === 'string' ? x === v : v.test(x)))
    },
  }
  const items: PossibleCondition[] = []
  for (const r of RULES) {
    if (!r.regions.includes(o.regionId)) continue
    const m = r.test ? r.test(o, d) : 'region'
    if (m) items.push({ id: r.id, name: r.name, plain: r.plain, matched: m, url: nhs(r.name.replace(/\(.*\)/, '').trim()) })
  }
  // Prefer specific matches over the generic catch-alls, keep max 4, no ranking shown.
  const generic = new Set(['nonspecific-back', 'neck-strain', 'muscle-strain'])
  const specific = items.filter((i) => !generic.has(i.id))
  const out = [...specific.slice(0, 3), ...items.filter((i) => generic.has(i.id))].slice(0, 4)
  return { items: out }
}
