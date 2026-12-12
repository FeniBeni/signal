// Region-specific, adaptive follow-up questions for the check-in.
// Each question can depend on the sensation or on earlier answers, so people
// only see what is relevant. Answers are descriptive (where, when, what makes
// it worse) and are stored on the observation as `details`.

export type Answers = Record<string, string | string[]>

export interface Question {
  id: string
  label: string
  multi?: boolean
  options: string[]
  /** Show only when this returns true. */
  when?: (ctx: { sensation: string; answers: Answers }) => boolean
}

const has = (a: Answers, id: string, v: string) => (Array.isArray(a[id]) ? (a[id] as string[]).includes(v) : a[id] === v)
const isNerve = (s: string) => /tingling|numb|weakness/i.test(s)
const isStiff = (s: string) => /stiff/i.test(s)

const WORSE_GENERIC: Question = {
  id: 'worse_when',
  label: 'When is it worse?',
  multi: true,
  options: ['Morning', 'Evening', 'At night', 'Sitting', 'Standing', 'Walking', 'During activity', 'After activity', 'No clear pattern'],
}

export const REGION_QUESTIONS: Record<string, Question[]> = {
  'lower-back': [
    { id: 'spread', label: 'Does it spread anywhere?', options: ['Stays in the back', 'Into the buttock', 'Down the leg, above the knee', 'Down the leg, below the knee'] },
    { id: 'spread_side', label: 'Which leg?', options: ['Left', 'Right', 'Both'], when: ({ answers }) => /leg/.test(String(answers.spread ?? '')) },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Sitting', 'Standing', 'Bending forward', 'Leaning back', 'Lifting', 'Mornings', 'At night', 'No clear pattern'] },
    { id: 'morning_stiffness', label: 'How long does morning stiffness last?', options: ['Under 30 minutes', '30 minutes or more', 'No morning stiffness'], when: ({ sensation }) => isStiff(sensation) },
    { id: 'eases_with', label: 'What helps?', multi: true, options: ['Moving around', 'Resting', 'Heat', 'Stretching', 'Nothing so far'] },
  ],
  'upper-back': [
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Sitting at a desk', 'Looking at a phone', 'Deep breaths', 'Lifting', 'Twisting', 'No clear pattern'] },
    { id: 'eases_with', label: 'What helps?', multi: true, options: ['Moving around', 'Resting', 'Heat', 'Stretching', 'Nothing so far'] },
  ],
  neck: [
    { id: 'spread', label: 'Does it spread anywhere?', options: ['Stays in the neck', 'Into the shoulder', 'Down the arm', 'Up into the head'] },
    { id: 'arm_side', label: 'Which arm?', options: ['Left', 'Right', 'Both'], when: ({ answers }) => has(answers, 'spread', 'Down the arm') },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Screen time', 'Turning the head', 'Looking up', 'Sleeping position', 'Stress', 'No clear pattern'] },
  ],
  shoulders: [
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Raising the arm overhead', 'Reaching behind the back', 'Lying on that side', 'Carrying', 'Sport', 'No clear pattern'] },
    { id: 'night', label: 'Does it wake you at night?', options: ['Yes', 'Sometimes', 'No'] },
  ],
  arms: [WORSE_GENERIC],
  elbows: [
    { id: 'where', label: 'Which part of the elbow?', options: ['Outer side', 'Inner side', 'Back', 'Hard to say'] },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Gripping', 'Lifting', 'Typing or using a mouse', 'Sport', 'Leaning on it', 'No clear pattern'] },
  ],
  'wrists-hands': [
    { id: 'fingers', label: 'Which fingers are affected?', options: ['Thumb, index and middle', 'Ring and little finger', 'Whole hand', 'Not the fingers'], when: ({ sensation }) => isNerve(sensation) },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Typing or using a mouse', 'Phone use', 'Gripping', 'At night', 'Mornings', 'No clear pattern'] },
    { id: 'shake_relief', label: 'Does shaking or moving the hand ease it?', options: ['Yes', 'No', "Haven't noticed"], when: ({ sensation }) => isNerve(sensation) },
  ],
  chest: [
    { id: 'related_to', label: 'Does it seem linked to anything?', multi: true, options: ['Pressing on the area', 'Certain movements', 'Eating', 'Breathing in', 'Nothing I can tell'] },
  ],
  abdomen: [
    { id: 'where', label: 'Where exactly?', options: ['Upper', 'Around the belly button', 'Lower', 'One side', 'All over'] },
    { id: 'related_to', label: 'Does it seem linked to anything?', multi: true, options: ['Meals', 'Certain foods', 'Bowel movements', 'Periods', 'Stress', 'Nothing I can tell'] },
  ],
  head: [
    { id: 'where', label: 'Where do you feel it?', options: ['Forehead', 'Temples', 'Back of the head', 'One side', 'All over', 'Behind the eyes'] },
    { id: 'how_often', label: 'How often does it happen?', options: ['First time', 'A few times a month', 'Weekly', 'Several times a week', 'Daily'] },
    { id: 'linked_to', label: 'Does it seem linked to anything?', multi: true, options: ['Screen time', 'Little sleep', 'Stress', 'Skipped meals', 'Not drinking enough', 'Alcohol', 'Nothing I can tell'] },
  ],
  hips: [
    { id: 'where', label: 'Where exactly?', options: ['Groin / front', 'Outer side', 'Buttock', 'Hard to say'] },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Walking', 'Stairs', 'Sitting long', 'Getting up from a chair', 'Lying on that side', 'No clear pattern'] },
  ],
  thighs: [WORSE_GENERIC],
  knees: [
    { id: 'started', label: 'How did it start?', options: ['After a twist or fall', 'After more exercise', 'Gradually', "Don't know"] },
    { id: 'mechanical', label: 'Have you noticed any of these?', multi: true, options: ['Swelling', 'Locking or catching', 'Giving way', 'Clicking', 'None of these'] },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Stairs', 'Squatting', 'Running', 'Kneeling', 'Sitting long', 'No clear pattern'] },
  ],
  calves: [WORSE_GENERIC],
  ankles: [
    { id: 'started', label: 'How did it start?', options: ['After a twist or fall', 'After more exercise', 'Gradually', "Don't know"] },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['Walking', 'Uneven ground', 'Running', 'End of the day', 'No clear pattern'] },
  ],
  feet: [
    { id: 'where', label: 'Where exactly?', options: ['Heel', 'Arch', 'Ball of the foot', 'Toes', 'Top of the foot'] },
    { id: 'worse_when', label: 'What makes it worse?', multi: true, options: ['First steps in the morning', 'After standing long', 'Walking', 'Certain shoes', 'Running', 'No clear pattern'] },
  ],
}

export const questionsFor = (regionId: string, sensation: string, answers: Answers) =>
  (REGION_QUESTIONS[regionId] ?? [WORSE_GENERIC]).filter((q) => !q.when || q.when({ sensation, answers }))

export const formatAnswer = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join(', ') : v ?? '')

/** Short labels for reports and details. */
export const questionLabel = (regionId: string, id: string) =>
  (REGION_QUESTIONS[regionId] ?? [WORSE_GENERIC]).find((q) => q.id === id)?.label ?? id
