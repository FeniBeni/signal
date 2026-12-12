// Adaptive, branching follow-up questions for the check-in.
// Every answer can open more specific follow-ups (placed right after the
// question that triggered them), so two people who tap the same body area
// get different, more personal question paths. Answers are descriptive and
// stored on the observation as `details`. Some answers raise a safety flag
// (urgent = seek care now, soon = see a doctor within a day or two).
// Hackathon prototype: question wording and flags need clinical review.

export type Answers = Record<string, string | string[]>

/** What SIGNAL already knows about the person, used to personalise questions. */
export interface Person {
  sex?: 'female' | 'male' | 'other'
  ageBand?: string
  side?: string
  /** Earlier entries for the same body area, newest first. */
  prior: { daysAgo: number; when: string; sensation: string; intensity: number; status: string }[]
  /** Past injuries or conditions the person added for this area. */
  history: { label: string; side?: string; since?: string }[]
  wearable: { sleepHours?: number; stepsDropPct?: number; strain?: boolean }
}

/** Answers from the later check-in steps (strength, pattern, impact, trend). */
export interface Later {
  intensity: number
  frequency: string
  impact: string
  trend: string
  previous: string
  onsetDays: number
}

export type Ctx = { sensation: string; answers: Answers; regionId: string; person?: Person; later?: Later }

export interface AnswerFlag {
  match: string | RegExp
  level: 'urgent' | 'soon'
  message: string
}

export interface Question {
  id: string
  /** Plain text, or built from what we know (earlier entries, past injuries, wearables…). */
  label: string | ((ctx: Ctx) => string)
  /** Static label for reports when `label` is personalised. */
  short?: string
  /** 'after' = asked at the end, once strength, impact and trend are known. */
  stage?: 'after'
  multi?: boolean
  options: string[]
  /** Show only when this returns true. */
  when?: (ctx: Ctx) => boolean
  /** Short "why we ask" line, shown under the question when it was opened by an earlier answer. */
  why?: string | ((ctx: Ctx) => string)
  flags?: AnswerFlag[]
}

export const labelOf = (q: Question, ctx: Ctx) => (typeof q.label === 'function' ? q.label(ctx) : q.label)
export const whyOf = (q: Question, ctx: Ctx) => (typeof q.why === 'function' ? q.why(ctx) : q.why)

/* ----------------------------------------------------------------- helpers */

const val = (a: Answers, id: string) => (Array.isArray(a[id]) ? (a[id] as string[]) : a[id] ? [a[id] as string] : [])
export const has = (a: Answers, id: string, v: string | RegExp) => val(a, id).some((x) => (typeof v === 'string' ? x === v : v.test(x)))
const answered = (a: Answers, id: string) => val(a, id).length > 0
const isNerve = (s: string) => /tingling|numb|weakness|burning/i.test(s)
const isStiff = (s: string) => /stiff/i.test(s)
const MSK = new Set(['neck', 'shoulders', 'arms', 'elbows', 'wrists-hands', 'upper-back', 'lower-back', 'hips', 'thighs', 'knees', 'calves', 'ankles', 'feet'])
const LIMBS = new Set(['shoulders', 'arms', 'elbows', 'wrists-hands', 'hips', 'thighs', 'knees', 'calves', 'ankles', 'feet'])
const injured = (a: Answers) => has(a, 'started', /twist or fall|knock/)

const URGENT_CARE = 'Please seek urgent care now: call 15 (SAMU) or 112, or go to an emergency department. Do not wait for a follow-up in SIGNAL.'
const SEE_SOON = 'Please book to see a doctor within the next day or two, sooner if it gets worse.'

/* ------------------------------------------------------- shared: how it began */

const START: Question[] = [
  {
    id: 'started',
    label: 'How did it start?',
    options: ['Suddenly, during a movement', 'After a twist or fall', 'After a knock or blow', 'After more exercise', 'Gradually', 'Woke up with it', "Don't know"],
  },
  {
    id: 'doing',
    label: 'What were you doing when it started?',
    why: 'You said it came on suddenly.',
    options: ['Lifting something heavy', 'Bending or twisting', 'Sport or exercise', 'Reaching or stretching', 'Getting up', 'Nothing in particular'],
    when: ({ answers }) => has(answers, 'started', 'Suddenly, during a movement'),
  },
  {
    id: 'after_injury',
    label: 'Straight afterwards, could you…',
    why: 'You said it started with an injury.',
    options: ['Carry on as normal', 'Carry on, but it hurt', 'Had to stop', "Couldn't put weight on it or use it"],
    when: ({ answers }) => injured(answers),
    flags: [{ match: "Couldn't put weight on it or use it", level: 'soon', message: `Not being able to put weight on or use a limb after an injury can mean a fracture and is worth an X-ray. ${SEE_SOON} A minor-injury unit can usually see you the same day.` }],
  },
  {
    id: 'pop',
    label: 'Did you hear or feel a pop or crack?',
    why: 'You said it started with an injury.',
    options: ['Yes', 'No', 'Not sure'],
    when: ({ answers, regionId }) => injured(answers) && LIMBS.has(regionId),
  },
  {
    id: 'swelling_when',
    label: 'Did swelling or bruising appear?',
    why: 'Swelling and how fast it appears says a lot after an injury.',
    options: ['Within a few hours', 'The next day', 'Neither'],
    when: ({ answers, regionId }) => injured(answers) && LIMBS.has(regionId),
  },
  {
    id: 'deformity',
    label: 'Does the area look out of shape, or is there a wound with bone visible?',
    options: ['Yes', 'No'],
    when: ({ answers, regionId }) => injured(answers) && LIMBS.has(regionId),
    flags: [{ match: 'Yes', level: 'urgent', message: `A limb that looks out of shape after an injury needs to be seen straight away. ${URGENT_CARE}` }],
  },
  {
    id: 'training_change',
    label: 'What changed in your exercise?',
    why: 'You said it started after more exercise.',
    multi: true,
    options: ['More distance or time', 'More speed or intensity', 'A new sport or activity', 'New shoes or equipment', 'Back after a break', 'Harder surface or hills'],
    when: ({ answers }) => has(answers, 'started', 'After more exercise'),
  },
]

/* --------------------------------------------------------- shared: nerves */

const NERVE: Question[] = [
  {
    id: 'nerve_pattern',
    label: 'Is the tingling or numbness constant, or does it come and go?',
    why: 'You described a nerve-type feeling.',
    options: ['Constant', 'Comes and goes', 'Only in certain positions'],
    when: ({ sensation, answers }) => isNerve(sensation) || has(answers, 'leg_feel', /Tingling|Numbness/) || has(answers, 'arm_feel', /Tingling|Numbness/),
  },
  {
    id: 'weakness',
    label: 'Have you noticed any weakness?',
    multi: true,
    why: 'Weakness helps tell how much a nerve is involved.',
    options: ['Dropping things', 'Foot catching or tripping', 'Hard to grip or do buttons', 'No weakness'],
    when: ({ sensation, answers }) => isNerve(sensation) || has(answers, 'spread', /leg|arm/i),
    flags: [{ match: /Dropping|Foot catching|Hard to grip/, level: 'soon', message: `New weakness should be checked by a doctor. ${SEE_SOON}` }],
  },
]

/* ---------------------------------------------- shared: daily life and goals */

const LIFE: Question[] = [
  { id: 'day', label: 'What does a typical day involve for you?', options: ['Mostly sitting', 'Mostly on my feet', 'Physical or manual work', 'Driving a lot', 'A mix'] },
  {
    id: 'activity',
    label: 'How active are you in a normal week?',
    options: ['Hardly at all', 'Walking and light activity', 'Exercise 1–2 times', 'Exercise 3 or more times', 'Training for an event'],
  },
  {
    id: 'sport',
    label: 'What kind of exercise?',
    why: 'You said you exercise regularly.',
    multi: true,
    options: ['Running', 'Gym or weights', 'Cycling', 'Racket sports', 'Team sports', 'Swimming', 'Yoga or pilates', 'Climbing', 'Other'],
    when: ({ answers }) => has(answers, 'activity', /Exercise|Training/),
  },
  {
    id: 'sleep',
    label: 'Does it affect your sleep?',
    options: ['No', 'Hard to get comfortable', 'Wakes me when I move', 'Wakes me even when I keep still'],
    flags: [{ match: 'Wakes me even when I keep still', level: 'soon', message: `Pain that wakes you even when you are still, especially in the back, should be checked. ${SEE_SOON}` }],
  },
  {
    id: 'tried',
    label: 'What have you tried so far?',
    multi: true,
    options: ['Rest', 'Ice or heat', 'Stretching or exercises', 'Pain relief from a pharmacy', 'Seeing a professional', 'Nothing yet'],
  },
  {
    id: 'tried_effect',
    label: 'Did it help?',
    why: 'Knowing what helped makes your notes more useful for a professional.',
    options: ['Clearly helped', 'A little', 'Not at all', 'Made it worse'],
    when: ({ answers }) => answered(answers, 'tried') && !has(answers, 'tried', 'Nothing yet'),
  },
  {
    id: 'goal',
    label: 'What would you most like to get back to?',
    options: ['Sleeping well', 'Work', 'Sport or exercise', 'Walking comfortably', 'Looking after others', 'Everyday tasks'],
  },
]

/* ----------------------------------------- personal: earlier entries, past injuries */

const regionWord = (id: string) =>
  ({ 'lower-back': 'lower back', 'upper-back': 'upper back', 'wrists-hands': 'wrist or hand', shoulders: 'shoulder', elbows: 'elbow', hips: 'hip', thighs: 'thigh', knees: 'knee', calves: 'calf', ankles: 'ankle', feet: 'foot', arms: 'arm' })[id] ?? id
const lastPrior = (c: Ctx) => c.person?.prior[0]
const priorRecent = (c: Ctx) => !!lastPrior(c) && lastPrior(c)!.daysAgo <= 120

const HISTORY: Question[] = [
  {
    id: 'same_as_before',
    short: 'Same as the earlier entry?',
    label: (c) => {
      const p = lastPrior(c)!
      return `You recorded ${p.sensation.toLowerCase()} in your ${regionWord(c.regionId)} ${p.when} (${p.intensity}/10, ${p.status}). Is this…`
    },
    why: 'From your earlier entries.',
    options: ['The same problem, still going', 'The same problem, back again', 'Something different'],
    when: (c) => priorRecent(c),
  },
  {
    id: 'same_feel',
    short: 'Compared with last time',
    label: 'Compared with last time, it feels…',
    why: 'You said it is the same problem.',
    options: ['Milder', 'About the same', 'Worse', 'Different in character'],
    when: ({ answers }) => has(answers, 'same_as_before', /^The same problem/),
  },
  {
    id: 'recur_count',
    label: 'How many times has it come back in the past year?',
    why: 'You said it has come back.',
    options: ['This is the 2nd time', '3 or 4 times', '5 times or more'],
    when: ({ answers }) => has(answers, 'same_as_before', 'The same problem, back again'),
  },
  {
    id: 'recur_trigger',
    label: 'Did something set it off this time?',
    why: 'Spotting triggers is the key to preventing the next episode.',
    multi: true,
    options: ['The same thing as before', 'Long sitting', 'Lifting or carrying', 'Sport or exercise', 'Stress', 'Poor sleep', 'Nothing obvious'],
    when: ({ answers }) => has(answers, 'same_as_before', 'The same problem, back again'),
  },
  {
    id: 'last_helped',
    label: 'Last time, what helped it settle?',
    why: 'What worked before often works again.',
    multi: true,
    options: ['It settled by itself', 'Exercises or stretches', 'Physiotherapy', 'Rest', 'Heat or ice', 'Pain relief from a pharmacy', 'Nothing really helped'],
    when: ({ answers }) => has(answers, 'same_as_before', 'The same problem, back again'),
  },
  {
    id: 'old_injury',
    short: 'Linked to an earlier injury?',
    label: (c) => {
      const h = c.person!.history[0]
      return `You noted ${/^[aeiou]/i.test(h.label) ? 'an' : 'a'} ${h.label.toLowerCase()}${h.side ? ` (${h.side} side)` : ''}${h.since ? ` in ${h.since.slice(0, 4)}` : ''}. Is this in the same place?`
    },
    why: 'From the conditions you added.',
    options: ['Yes, same place', 'Close to it', 'No, unrelated'],
    when: (c) => (c.person?.history.length ?? 0) > 0,
  },
  {
    id: 'old_rehab',
    label: 'Did you finish rehab or exercises for that injury back then?',
    why: 'Unfinished rehab is one of the most common reasons an old injury flares up.',
    options: ['Yes, fully', 'Partly', 'No rehab'],
    when: ({ answers }) => has(answers, 'old_injury', /same place|Close/),
  },
  {
    id: 'old_since',
    label: 'Since that injury, has it felt weaker, stiffer or less stable?',
    options: ['Yes, often', 'Sometimes', 'No, it felt normal'],
    when: ({ answers }) => has(answers, 'old_injury', /same place|Close/),
  },
]

/* --------------------------------------------------- personal: about you, wearables */

const ABOUT: Question[] = [
  {
    id: 'about_age',
    label: 'Which age group are you in?',
    why: 'Some causes are more common at different ages. Asked once, saved to your profile.',
    options: ['Under 30', '30–49', '50–64', '65 or over'],
    when: ({ person }) => !!person && !person.ageBand,
  },
  {
    id: 'about_sex',
    label: 'Which best describes you?',
    why: 'A few questions differ, for example about periods or pregnancy. Asked once, saved to your profile.',
    options: ['Female', 'Male', 'Prefer not to say'],
    when: ({ person }) => !!person && !person.sex,
  },
]

const isFemale = (c: Ctx) => c.person?.sex === 'female' || has(c.answers, 'about_sex', 'Female')
const isMale = (c: Ctx) => c.person?.sex === 'male' || has(c.answers, 'about_sex', 'Male')
const older = (c: Ctx) => /50|65/.test(c.person?.ageBand ?? '') || has(c.answers, 'about_age', /50|65/)

const WEARABLE: Question[] = [
  {
    id: 'w_sleep',
    short: 'Behind the shorter sleep',
    label: (c) => `Your watch shows shorter sleep this month (about ${c.person!.wearable.sleepHours!.toFixed(1)} h a night). What is behind it?`,
    why: 'From your wearable data.',
    multi: true,
    options: ['Work or study', 'Stress or worry', 'This pain wakes me', 'Children or family', 'Late screens', 'Not sure'],
    when: ({ person }) => (person?.wearable.sleepHours ?? 9) < 6.8,
  },
  {
    id: 'w_steps',
    short: 'Behind the drop in steps',
    label: (c) => `You are walking about ${c.person!.wearable.stepsDropPct}% less than a few months ago. Is that because of this?`,
    why: 'From your wearable data.',
    options: ['Yes, mostly', 'Partly', 'No, other reasons'],
    when: ({ person, regionId }) => (person?.wearable.stepsDropPct ?? 0) >= 20 && MSK.has(regionId),
  },
  {
    id: 'w_unwell',
    short: 'Feeling unwell?',
    label: 'Your watch shows signs your body may be fighting something (higher resting heart rate, faster breathing). How do you feel?',
    why: 'From your wearable data.',
    multi: true,
    options: ['Cold or sore throat', 'Feverish or shivery', 'Unusually tired', 'Aching all over', 'I feel fine'],
    when: ({ person }) => !!person?.wearable.strain,
  },
]

/* -------------------------------------------- personal: sex- and age-specific */

const SPECIFIC: Question[] = [
  {
    id: 'cycle_link',
    label: 'Does it change with your menstrual cycle?',
    why: 'Some back, hip, tummy and head symptoms follow the cycle.',
    options: ['Worse before or during periods', 'No link I can tell', 'Not applicable'],
    when: (c) => isFemale(c) && ['lower-back', 'abdomen', 'head', 'hips'].includes(c.regionId),
  },
  {
    id: 'pregnant',
    label: 'Could you be pregnant?',
    why: 'It changes which causes are possible and what advice is safe.',
    options: ['Yes', 'No', 'Not sure'],
    when: (c) => isFemale(c) && ['abdomen', 'lower-back', 'head', 'hips'].includes(c.regionId),
    flags: [],
  },
  {
    id: 'preg_bleed',
    label: 'Any vaginal bleeding or one-sided tummy pain?',
    why: 'You said you could be pregnant.',
    options: ['Yes', 'No'],
    when: (c) => isFemale(c) && has(c.answers, 'pregnant', /Yes|Not sure/) && ['abdomen', 'lower-back'].includes(c.regionId),
    flags: [{ match: 'Yes', level: 'urgent', message: `Tummy pain or bleeding when you could be pregnant needs same-day assessment to rule out an ectopic pregnancy. ${URGENT_CARE}` }],
  },
  {
    id: 'groin_lump',
    label: 'Is there a lump in the groin that gets bigger when you cough or stand?',
    why: 'You pointed to the lower tummy or one side.',
    options: ['Yes', 'No', 'Not sure'],
    when: (c) => ['abdomen', 'hips'].includes(c.regionId) && (has(c.answers, 'where', /Lower|One side|Groin/)),
    flags: [],
  },
  {
    id: 'testicle',
    label: 'Any pain or swelling in a testicle?',
    options: ['Yes, sudden', 'Yes, gradual', 'No'],
    when: (c) => isMale(c) && c.regionId === 'abdomen' && has(c.answers, 'where', /Lower|One side/),
    flags: [{ match: 'Yes, sudden', level: 'urgent', message: `Sudden testicle pain needs emergency assessment (it can be a twisted testicle). ${URGENT_CARE}` }],
  },
  {
    id: 'bones',
    label: 'Have you been told you have thinning bones (osteoporosis), or used steroid tablets for a long time?',
    why: 'Over 50, this makes a small fracture after a minor strain more likely.',
    options: ['Yes', 'No', 'Not sure'],
    when: (c) => older(c) && ['lower-back', 'upper-back', 'hips', 'wrists-hands'].includes(c.regionId),
    flags: [{ match: 'Yes', level: 'soon', message: `With thinning bones, new back, hip or wrist pain should be checked for a fracture. ${SEE_SOON}` }],
  },
  {
    id: 'gca',
    label: 'Is your scalp tender (for example brushing your hair), or does your jaw ache when chewing?',
    why: 'Over 50, a new headache with these signs needs to be checked quickly.',
    options: ['Yes', 'No'],
    when: (c) => older(c) && c.regionId === 'head',
    flags: [{ match: 'Yes', level: 'urgent', message: `A new headache over 50 with scalp tenderness or jaw pain when chewing should be seen the same day (to check for giant cell arteritis, which can affect sight). ${URGENT_CARE}` }],
  },
]

/* -------------------- personal: asked at the end, once strength, impact and trend are known */

const AFTER: Question[] = [
  {
    id: 'cope',
    stage: 'after',
    label: (c) => `You rated it ${c.later!.intensity}/10. At its worst, can you find any position that eases it?`,
    short: 'Any position that eases it?',
    options: ['Yes', 'Only by lying still', 'Nothing helps at all'],
    when: ({ later }) => (later?.intensity ?? 0) >= 7,
    flags: [{ match: 'Nothing helps at all', level: 'soon', message: `Severe pain that nothing eases should be assessed by a doctor. ${SEE_SOON}` }],
  },
  {
    id: 'stopped',
    stage: 'after',
    label: 'What has it stopped you doing?',
    why: (c) => `You said it has a ${c.later!.impact} effect on daily life.`,
    multi: true,
    options: ['Working', 'Sleeping', 'Exercise or sport', 'Driving', 'Caring for others', 'Housework', 'Seeing friends'],
    when: ({ later }) => later?.impact === 'moderate' || later?.impact === 'severe',
  },
  {
    id: 'work_days',
    stage: 'after',
    label: 'How many days off work or study so far?',
    why: 'You said it has stopped you working.',
    options: ['None', '1–2 days', '3–7 days', 'More than a week'],
    when: ({ answers }) => has(answers, 'stopped', 'Working'),
  },
  {
    id: 'work_adapt',
    stage: 'after',
    label: 'Could your work be adapted for a while?',
    why: 'Staying at work with changes often helps recovery more than time off.',
    options: ['Yes, I can adjust it', 'Maybe, I would need to ask', 'No'],
    when: ({ answers }) => has(answers, 'stopped', 'Working') || has(answers, 'day', /Physical|feet|Driving/),
  },
  {
    id: 'worse_why',
    stage: 'after',
    label: 'What do you think made it worse?',
    why: 'You said it is getting worse.',
    multi: true,
    options: ['More activity', 'Less activity', 'Work', 'Stress', 'A new movement or knock', 'Poor sleep', 'Nothing obvious'],
    when: ({ later }) => later?.trend === 'worsening',
  },
  {
    id: 'worse_speed',
    stage: 'after',
    label: 'How quickly is it getting worse?',
    why: 'You said it is getting worse.',
    options: ['Over hours', 'Over days', 'Over weeks'],
    when: ({ later }) => later?.trend === 'worsening',
    flags: [{ match: 'Over hours', level: 'soon', message: `Symptoms that get worse over hours should be assessed promptly, today if possible. ${SEE_SOON}` }],
  },
  {
    id: 'better_what',
    stage: 'after',
    label: 'What do you think is helping?',
    why: 'You said it is improving. Worth noting so you can repeat it.',
    multi: true,
    options: ['Time', 'Keeping active', 'Exercises', 'Rest', 'Heat or ice', 'Changes at work', 'Treatment from a professional'],
    when: ({ later }) => later?.trend === 'improving',
  },
  {
    id: 'prev_often',
    stage: 'after',
    label: 'How often has this happened before?',
    why: 'You said you have had this before.',
    options: ['Once or twice', 'About once a year', 'Several times a year'],
    when: ({ later, person }) => later?.previous === 'yes' && !(person?.prior.length),
  },
  {
    id: 'prev_told',
    stage: 'after',
    label: 'Did a professional ever tell you what it was?',
    why: 'You said you have had this before.',
    options: ['Yes, and this feels the same', 'Yes, but this feels different', 'No'],
    when: ({ later }) => later?.previous === 'yes',
  },
  {
    id: 'long_mood',
    stage: 'after',
    label: (c) => `It has been going on for about ${Math.round(c.later!.onsetDays / 7)} weeks. How is it affecting you?`,
    short: 'How long-lasting symptoms affect you',
    multi: true,
    options: ['Not much', 'I worry about it', 'It gets me down', 'I avoid moving in case it gets worse', 'It affects my relationships or work'],
    when: ({ later }) => (later?.onsetDays ?? 0) >= 42,
  },
  {
    id: 'worry',
    stage: 'after',
    label: 'What worries you most about it?',
    why: 'Saying it out loud helps a professional address what matters to you.',
    multi: true,
    options: ['That it will not go away', 'That something serious is wrong', 'Missing work or sport', 'Making it worse by moving', 'Not being able to care for others', 'Not much'],
  },
  {
    id: 'hope',
    stage: 'after',
    label: 'If you see a professional, what would you most like from them?',
    multi: true,
    options: ['An explanation of what it is', 'Reassurance', 'Exercises to do', 'Advice on pain relief', 'A scan or referral', 'Advice about work or sport'],
  },
]

/* ---------------------------------------------------------------- regions */

const WORSE_GENERIC: Question = {
  id: 'worse_when',
  label: 'When is it worse?',
  multi: true,
  options: ['Morning', 'Evening', 'At night', 'Sitting', 'Standing', 'Walking', 'During activity', 'After activity', 'No clear pattern'],
}

const SPINE_SYSTEMIC: Question = {
  id: 'systemic',
  label: 'Alongside this, have you had any of these?',
  multi: true,
  options: ['Fever or night sweats', 'Weight loss without trying', 'Feeling generally unwell', 'None of these'],
  flags: [{ match: /Fever|Weight loss|unwell/, level: 'soon', message: `Back or neck pain together with fever, weight loss or feeling unwell should be checked by a doctor. ${SEE_SOON}` }],
}

export const REGION_QUESTIONS: Record<string, Question[]> = {
  'lower-back': [
    { id: 'spread', label: 'Does it spread anywhere?', options: ['Stays in the back', 'Into the buttock', 'Down the leg, above the knee', 'Down the leg, below the knee'] },
    { id: 'spread_side', label: 'Which leg?', why: 'You said it spreads down the leg.', options: ['Left', 'Right', 'Both'], when: ({ answers }) => has(answers, 'spread', /leg/) },
    { id: 'leg_feel', label: 'What do you feel in the leg?', multi: true, why: 'You said it spreads down the leg.', options: ['Pain', 'Tingling or pins and needles', 'Numbness', 'Weakness', 'Burning'], when: ({ answers }) => has(answers, 'spread', /leg/) },
    { id: 'leg_worse', label: 'Which is worse, the leg or the back?', options: ['The leg', 'About the same', 'The back'], when: ({ answers }) => has(answers, 'spread', /leg/) },
    { id: 'cough', label: 'Does coughing or sneezing send it shooting down the leg?', options: ['Yes', 'No', 'Not sure'], when: ({ answers }) => has(answers, 'spread', /leg/) },
    { id: 'walk_legs', label: 'Do your legs get heavy or painful after walking a while, easing when you sit or lean forward?', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'spread', /leg|buttock/) },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Sitting', 'Standing', 'Bending forward', 'Leaning back', 'Lifting', 'Mornings', 'At night', 'No clear pattern'] },
    { id: 'better_pos', label: 'Which position feels best?', why: 'You said sitting or bending makes it worse.', options: ['Walking or standing', 'Lying down', 'Leaning back', 'Nothing really'], when: ({ answers }) => has(answers, 'worse_when', /Sitting|Bending/) },
    { id: 'morning_stiffness', label: 'How long does morning stiffness last?', options: ['Under 30 minutes', '30 minutes or more', 'No morning stiffness'], when: ({ sensation, answers }) => isStiff(sensation) || has(answers, 'worse_when', 'Mornings') },
    { id: 'eases_with', label: 'What helps?', multi: true, options: ['Moving around', 'Resting', 'Heat', 'Stretching', 'Nothing so far'] },
    {
      id: 'cauda',
      label: 'Have you noticed any of these?',
      multi: true,
      options: ['Numbness around the genitals or between the buttocks', 'New trouble passing urine or controlling bladder or bowels', 'Numbness or weakness in both legs', 'None of these'],
      flags: [{ match: /genitals|bladder|both legs/, level: 'urgent', message: `These symptoms with back pain can mean pressure on the nerves at the base of the spine (cauda equina), which needs emergency assessment. ${URGENT_CARE}` }],
    },
    SPINE_SYSTEMIC,
  ],
  'upper-back': [
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Sitting at a desk', 'Looking at a phone', 'Deep breaths', 'Lifting', 'Twisting', 'No clear pattern'] },
    {
      id: 'breath',
      label: 'Are you also short of breath, or does it feel tight across the chest?',
      why: 'You said deep breaths make it worse.',
      options: ['Yes', 'No'],
      when: ({ answers }) => has(answers, 'worse_when', 'Deep breaths'),
      flags: [{ match: 'Yes', level: 'urgent', message: `Upper back pain with breathlessness or chest tightness needs to be checked straight away. ${URGENT_CARE}` }],
    },
    { id: 'point', label: 'Can you point to one spot, or is it more spread out?', options: ['One spot', 'Between the shoulder blades', 'Spread out'] },
    { id: 'eases_with', label: 'What helps?', multi: true, options: ['Moving around', 'Resting', 'Heat', 'Stretching', 'Nothing so far'] },
    SPINE_SYSTEMIC,
  ],
  neck: [
    { id: 'spread', label: 'Does it spread anywhere?', options: ['Stays in the neck', 'Into the shoulder', 'Down the arm', 'Up into the head'] },
    { id: 'arm_side', label: 'Which arm?', why: 'You said it spreads down the arm.', options: ['Left', 'Right', 'Both'], when: ({ answers }) => has(answers, 'spread', 'Down the arm') },
    { id: 'arm_feel', label: 'What do you feel in the arm?', multi: true, why: 'You said it spreads down the arm.', options: ['Pain', 'Tingling or pins and needles', 'Numbness', 'Weakness'], when: ({ answers }) => has(answers, 'spread', 'Down the arm') },
    { id: 'head_start', label: 'Do headaches seem to start at the neck and move forward?', why: 'You said it spreads into the head.', options: ['Yes', 'No', 'Not sure'], when: ({ answers }) => has(answers, 'spread', 'Up into the head') },
    { id: 'turn', label: 'Can you turn your head fully to both sides?', options: ['Yes', 'Partly', 'Hardly at all'] },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Screen time', 'Turning the head', 'Looking up', 'Sleeping position', 'Stress', 'No clear pattern'] },
    {
      id: 'neck_fever',
      label: 'Do you also have a high temperature, a bad headache, or does light hurt your eyes?',
      options: ['Yes', 'No'],
      when: ({ sensation, answers }) => isStiff(sensation) || has(answers, 'turn', 'Hardly at all'),
      flags: [{ match: 'Yes', level: 'urgent', message: `A stiff neck with fever, a bad headache or sensitivity to light needs urgent assessment. ${URGENT_CARE}` }],
    },
    SPINE_SYSTEMIC,
  ],
  shoulders: [
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Raising the arm overhead', 'Reaching behind the back', 'Lying on that side', 'Carrying', 'Sport', 'No clear pattern'] },
    { id: 'arc', label: 'Is it most painful partway up as you raise your arm, then easier near the top?', why: 'You said raising the arm hurts.', options: ['Yes', 'No', 'Not sure'], when: ({ answers }) => has(answers, 'worse_when', 'Raising the arm overhead') },
    { id: 'reach', label: 'Can you lift the arm all the way up on its own?', options: ['Yes', 'Only with help from the other arm', 'No'] },
    { id: 'stiff_both', label: 'Is the shoulder stiff even when someone else lifts the arm for you?', why: 'You said you can’t lift it fully on its own.', options: ['Yes, it is stuck', 'No, it goes up with help', 'Not tried'], when: ({ answers }) => has(answers, 'reach', /help|No/) },
    { id: 'night', label: 'Does it wake you at night?', options: ['Yes', 'Sometimes', 'No'] },
    { id: 'clicking', label: 'Does it click, catch or feel like it slips?', options: ['Clicks', 'Catches', 'Feels like it slips out', 'None of these'] },
  ],
  arms: [
    { id: 'where_arm', label: 'Where in the arm?', options: ['Upper arm', 'Forearm', 'Along the whole arm'] },
    { id: 'arm_neck', label: 'Does moving your neck change it?', why: 'Pain along the whole arm can come from the neck.', options: ['Yes', 'No', 'Not sure'], when: ({ answers }) => has(answers, 'where_arm', 'Along the whole arm') },
    { id: 'biceps', label: 'Did you feel a sudden pop at the front of the upper arm, or is there a new bulge?', why: 'You pointed to the upper arm.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'where_arm', 'Upper arm'), flags: [{ match: 'Yes', level: 'soon', message: `A pop with a new bulge in the upper arm can be a torn biceps tendon, which is best assessed within days. ${SEE_SOON}` }] },
    { id: 'arm_exertion', label: 'Does it come on with exertion and spread from the chest or jaw?', options: ['Yes', 'No'], flags: [{ match: 'Yes', level: 'urgent', message: `Arm pain with exertion or spreading from the chest or jaw can come from the heart. ${URGENT_CARE}` }] },
    WORSE_GENERIC,
  ],
  elbows: [
    { id: 'where', label: 'Which part of the elbow?', options: ['Outer side', 'Inner side', 'Back', 'Hard to say'] },
    { id: 'grip', label: 'Does gripping a cup or shaking hands hurt?', why: 'You pointed to the side of the elbow.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'where', /Outer|Inner/) },
    { id: 'olecranon', label: 'Is there a soft swelling at the tip of the elbow?', why: 'You pointed to the back of the elbow.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'where', 'Back') },
    { id: 'repetitive', label: 'Do you do a lot of repeated arm or wrist movements?', multi: true, options: ['At work', 'Racket sports or golf', 'Climbing or gym', 'Hobbies (gardening, DIY, music)', 'No'] },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Gripping', 'Lifting', 'Typing or using a mouse', 'Sport', 'Leaning on it', 'No clear pattern'] },
  ],
  'wrists-hands': [
    { id: 'fingers', label: 'Which fingers are affected?', options: ['Thumb, index and middle', 'Ring and little finger', 'Whole hand', 'Not the fingers'], when: ({ sensation }) => isNerve(sensation) },
    { id: 'shake_relief', label: 'Does shaking or moving the hand ease it?', why: 'You described tingling or numbness.', options: ['Yes', 'No', "Haven't noticed"], when: ({ sensation }) => isNerve(sensation) },
    { id: 'where_hand', label: 'Where is it worst?', options: ['Base of the thumb', 'Thumb side of the wrist', 'Little-finger side of the wrist', 'Finger joints', 'Palm'], when: ({ sensation }) => !isNerve(sensation) },
    { id: 'thumb_fist', label: 'Does it hurt to make a fist with your thumb tucked inside, then bend the wrist towards the little finger?', why: 'You pointed to the thumb side of the wrist.', options: ['Yes, sharply', 'A little', 'No', "Haven't tried"], when: ({ answers }) => has(answers, 'where_hand', 'Thumb side of the wrist') },
    { id: 'finger_lock', label: 'Does a finger catch, click or lock when you bend it?', why: 'You pointed to the fingers or palm.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'where_hand', /Finger joints|Palm/) },
    { id: 'hand_stiff', label: 'Are your finger joints stiff in the morning?', why: 'You pointed to the finger joints.', options: ['Under 30 minutes', '30 minutes or more', 'No'], when: ({ answers }) => has(answers, 'where_hand', 'Finger joints') },
    { id: 'both_hands', label: 'Are the same joints affected on both hands, or are they swollen?', options: ['Both hands', 'Swollen joints', 'Both hands and swollen', 'No'], when: ({ answers }) => has(answers, 'where_hand', 'Finger joints') },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Typing or using a mouse', 'Phone use', 'Gripping', 'At night', 'Mornings', 'Lifting a baby or child', 'No clear pattern'] },
  ],
  chest: [
    {
      id: 'exertion',
      label: 'Does it come on with exertion, like walking uphill or climbing stairs?',
      options: ['Yes', 'No', 'Not sure'],
      flags: [{ match: /Yes|Not sure/, level: 'urgent', message: `Chest discomfort that comes on with exertion needs prompt medical assessment. If it is happening now or spreading to the arm, jaw or back, ${URGENT_CARE.toLowerCase()}` }],
    },
    { id: 'related_to', label: 'Does it seem linked to anything?', multi: true, options: ['Pressing on the area', 'Certain movements', 'Eating', 'Breathing in', 'Nothing I can tell'] },
  ],
  abdomen: [
    { id: 'where', label: 'Where exactly?', options: ['Upper', 'Around the belly button', 'Lower', 'One side', 'All over'] },
    { id: 'which_side', label: 'Which side?', why: 'You said it’s on one side.', options: ['Right', 'Left'], when: ({ answers }) => has(answers, 'where', 'One side') },
    { id: 'char', label: 'What does it feel like?', options: ['Cramping', 'Burning', 'Sharp', 'Dull ache', 'Bloated'] },
    { id: 'related_to', label: 'Does it seem linked to anything?', multi: true, options: ['Meals', 'Fatty foods', 'Certain foods', 'Bowel movements', 'Periods', 'Stress', 'Nothing I can tell'] },
    { id: 'bowel', label: 'Any change in your bowel habits?', options: ['Looser', 'Harder or less often', 'Alternating', 'No change'] },
    { id: 'eases_bowel', label: 'Does going to the toilet ease it?', why: 'You noticed a change in bowel habits.', options: ['Yes', 'No', 'Sometimes'], when: ({ answers }) => answered(answers, 'bowel') && !has(answers, 'bowel', 'No change') },
    {
      id: 'abdo_red',
      label: 'Have you had any of these?',
      multi: true,
      options: ['Blood in poo or black, tarry poo', 'Vomiting blood', 'Severe pain that keeps getting worse', 'Weight loss without trying', 'None of these'],
      flags: [
        { match: /Blood|Vomiting|Severe/, level: 'urgent', message: `These symptoms need urgent assessment. ${URGENT_CARE}` },
        { match: 'Weight loss without trying', level: 'soon', message: `Unexplained weight loss with tummy symptoms should be checked. ${SEE_SOON}` },
      ],
    },
  ],
  head: [
    { id: 'where', label: 'Where do you feel it?', options: ['Forehead', 'Temples', 'Back of the head', 'One side', 'All over', 'Behind the eyes'] },
    { id: 'char', label: 'What does it feel like?', options: ['Tight band or pressure', 'Throbbing or pulsing', 'Stabbing', 'Dull ache'] },
    { id: 'how_often', label: 'How often does it happen?', options: ['First time', 'A few times a month', 'Weekly', 'Several times a week', 'Daily'] },
    { id: 'length', label: 'How long does each one last?', options: ['Under an hour', 'A few hours', 'Most of the day', 'More than a day'], when: ({ answers }) => answered(answers, 'how_often') && !has(answers, 'how_often', 'First time') },
    { id: 'with', label: 'Does it come with any of these?', multi: true, options: ['Feeling sick', 'Light bothers me', 'Noise bothers me', 'Zigzags or flashing lights before it', 'Watery eye or blocked nose on one side', 'None of these'] },
    { id: 'relief_days', label: 'On how many days a month do you take pain relief for it?', why: 'You said it happens often.', options: ['Fewer than 10', '10 to 15', 'More than 15'], when: ({ answers }) => has(answers, 'how_often', /Weekly|Several|Daily/) },
    { id: 'linked_to', label: 'Does it seem linked to anything?', multi: true, options: ['Screen time', 'Little sleep', 'Stress', 'Skipped meals', 'Not drinking enough', 'Alcohol', 'Periods', 'Nothing I can tell'] },
    {
      id: 'head_red',
      label: 'Has any of this happened?',
      multi: true,
      options: ['It came on suddenly, like a thunderclap', 'It is the worst headache I have ever had', 'New weakness, confusion or trouble speaking', 'It started after a head injury', 'None of these'],
      flags: [{ match: /thunderclap|worst|weakness|head injury/, level: 'urgent', message: `A sudden, severe headache, or one with weakness, confusion or after a head injury, needs emergency assessment. ${URGENT_CARE}` }],
    },
  ],
  hips: [
    { id: 'where', label: 'Where exactly?', options: ['Groin / front', 'Outer side', 'Buttock', 'Hard to say'] },
    { id: 'socks', label: 'Is putting on socks or shoes on that side harder than before?', why: 'You pointed to the groin or front of the hip.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'where', 'Groin / front') },
    { id: 'hip_click', label: 'Does the hip click, catch or lock?', why: 'You pointed to the groin or front of the hip.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'where', 'Groin / front') },
    { id: 'outer_tender', label: 'Is it tender when you press on the bony point of the outer hip?', why: 'You pointed to the outer hip.', options: ['Yes', 'No', 'Not sure'], when: ({ answers }) => has(answers, 'where', 'Outer side') },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Walking', 'Stairs', 'Sitting long', 'Getting up from a chair', 'Lying on that side', 'Crossing the legs', 'No clear pattern'] },
    { id: 'hip_stiff', label: 'Is it stiff in the morning or after sitting?', options: ['Under 30 minutes', '30 minutes or more', 'No'] },
  ],
  thighs: [
    { id: 'where_thigh', label: 'Where in the thigh?', options: ['Front', 'Back (hamstring)', 'Inner (groin muscle)', 'Outer side'] },
    { id: 'thigh_bruise', label: 'Is there bruising, or a dent in the muscle?', why: 'You said it started suddenly or with an injury.', options: ['Bruising', 'A dent', 'Both', 'Neither'], when: ({ answers }) => has(answers, 'started', /Suddenly|twist|knock/) },
    { id: 'thigh_outer_burn', label: 'Is it a burning or numb patch on the outer thigh, worse with tight belts or standing?', why: 'You pointed to the outer thigh.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'where_thigh', 'Outer side') },
    WORSE_GENERIC,
  ],
  knees: [
    { id: 'where_knee', label: 'Where in the knee?', options: ['Front / around the kneecap', 'Just below the kneecap', 'Inner side', 'Outer side', 'Back of the knee', 'All over'] },
    { id: 'mechanical', label: 'Have you noticed any of these?', multi: true, options: ['Swelling', 'Locking or catching', 'Giving way', 'Clicking', 'None of these'] },
    { id: 'swell_speed', label: 'How quickly did it swell?', why: 'You noticed swelling.', options: ['Within 2 hours', 'Over the next day', 'It comes and goes'], when: ({ answers }) => has(answers, 'mechanical', 'Swelling') },
    { id: 'straighten', label: 'Can you fully straighten the knee?', why: 'You noticed locking or catching.', options: ['Yes', 'No, it gets stuck', 'Only with pain'], when: ({ answers }) => has(answers, 'mechanical', 'Locking or catching') },
    { id: 'baker', label: 'Is there a lump or tight feeling behind the knee?', why: 'You pointed to the back of the knee.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'where_knee', 'Back of the knee') },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Stairs', 'Squatting', 'Running', 'Jumping', 'Kneeling', 'Sitting long', 'No clear pattern'] },
    { id: 'knee_stiff', label: 'Is it stiff in the morning?', options: ['Under 30 minutes', '30 minutes or more', 'No'], when: ({ answers }) => has(answers, 'started', /Gradually|Don't know/) || answered(answers, 'worse_when') },
  ],
  calves: [
    WORSE_GENERIC,
    {
      id: 'calf_swollen',
      label: 'Is the calf swollen, warm, red or tender compared with the other leg?',
      options: ['Yes', 'No'],
      flags: [{ match: 'Yes', level: 'urgent', message: `A swollen, warm, red or tender calf can be a sign of a blood clot (DVT) and needs same-day assessment. ${URGENT_CARE}` }],
    },
    { id: 'travel', label: 'Any recent long journey, operation, or time mostly in bed?', why: 'You said the calf looks swollen or warm.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'calf_swollen', 'Yes') },
    { id: 'walk_cramp', label: 'Does it come on after walking a set distance and ease within minutes of resting?', options: ['Yes', 'No'] },
    { id: 'cramp_night', label: 'Do you get sudden, tight cramps at night?', options: ['Often', 'Sometimes', 'No'] },
  ],
  ankles: [
    { id: 'where_ankle', label: 'Where in the ankle?', options: ['Outer side', 'Inner side', 'Back (Achilles tendon)', 'Front'] },
    { id: 'achilles_am', label: 'Is the back of the ankle stiff for the first steps in the morning?', why: 'You pointed to the Achilles tendon.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'where_ankle', 'Back (Achilles tendon)') },
    { id: 'gives_way', label: 'Does the ankle feel like it gives way?', options: ['Often', 'Sometimes', 'No'] },
    { id: 'prev_sprains', label: 'Have you sprained this ankle before?', options: ['Never', 'Once', 'Several times'] },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Walking', 'Uneven ground', 'Running', 'Stairs', 'End of the day', 'No clear pattern'] },
  ],
  feet: [
    { id: 'where', label: 'Where exactly?', options: ['Heel', 'Arch', 'Ball of the foot', 'Toes', 'Top of the foot'], when: ({ sensation }) => !isNerve(sensation) },
    { id: 'big_toe', label: 'Is the big toe joint red, hot, swollen and very painful to touch?', why: 'You pointed to the toes.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'where', 'Toes'), flags: [{ match: 'Yes', level: 'soon', message: `A red, hot, swollen joint should be seen by a doctor, urgently if you also have a fever. ${SEE_SOON}` }] },
    { id: 'between_toes', label: 'Do you feel burning or tingling between the toes, like a pebble in the shoe?', why: 'You pointed to the ball of the foot.', options: ['Yes', 'No'], when: ({ answers }) => has(answers, 'where', 'Ball of the foot') },
    { id: 'feet_pattern', label: 'Where did the tingling or numbness start?', why: 'You described a nerve-type feeling.', options: ['Both feet, starting in the toes', 'One foot only', 'Hard to say'], when: ({ sensation }) => isNerve(sensation) },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['First steps in the morning', 'After standing long', 'Walking', 'Certain shoes', 'Running', 'No clear pattern'] },
    { id: 'shoes', label: 'What do you usually wear on your feet?', options: ['Supportive trainers', 'Flat shoes', 'Heels', 'Work or safety boots', 'Barefoot a lot'] },
  ],
}

/** Ids of the "about you and your day" questions, shown in their own section. */
export const LIFE_IDS = new Set([...ABOUT, ...WEARABLE, ...LIFE].map((q) => q.id))

/* ------------------------------------------------------------ assembling */

function allFor(regionId: string): Question[] {
  const region = REGION_QUESTIONS[regionId] ?? [WORSE_GENERIC]
  const life = MSK.has(regionId) ? LIFE : regionId === 'head' ? LIFE.filter((q) => ['day', 'sleep', 'tried', 'tried_effect'].includes(q.id)) : LIFE.filter((q) => ['tried', 'tried_effect'].includes(q.id))
  const list = [...HISTORY, ...(MSK.has(regionId) ? START : []), ...region, ...(MSK.has(regionId) ? NERVE : []), ...SPECIFIC, ...ABOUT, ...WEARABLE, ...life, ...AFTER]
  const seen = new Set<string>()
  return list.filter((q) => (seen.has(q.id) ? false : (seen.add(q.id), true)))
}

/**
 * Questions to show now. `stage` 'details' = asked right after choosing the sensation;
 * 'after' = asked at the end, using strength, impact and trend (`later`).
 */
export const questionsFor = (regionId: string, sensation: string, answers: Answers, person?: Person, stage: 'details' | 'after' = 'details', later?: Later) =>
  allFor(regionId).filter((q) => (stage === 'after' ? q.stage === 'after' : q.stage !== 'after') && (!q.when || q.when({ sensation, answers, regionId, person, later })))

/** Safety flags raised by answers (pass only the answers of questions that were shown). */
export function answerFlags(regionId: string, _sensation: string, answers: Answers) {
  const out: { level: 'urgent' | 'soon'; message: string; question: string }[] = []
  for (const q of allFor(regionId)) {
    for (const f of q.flags ?? []) {
      if (has(answers, q.id, f.match) && !out.some((o) => o.message === f.message)) out.push({ level: f.level, message: f.message, question: q.short ?? (typeof q.label === 'string' ? q.label : q.id) })
    }
  }
  return out.sort((a, b) => (a.level === b.level ? 0 : a.level === 'urgent' ? -1 : 1))
}

export const formatAnswer = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join(', ') : v ?? '')

/** Short labels for reports and details. */
export const questionLabel = (regionId: string, id: string) => {
  const q = allFor(regionId).find((x) => x.id === id)
  return q ? q.short ?? (typeof q.label === 'string' ? q.label : id) : id
}
