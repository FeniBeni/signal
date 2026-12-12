// Educational detail for each "possible condition": typical symptoms and
// GENERAL self-care information of the kind found in public health guidance
// (e.g. NHS condition pages). It is not a treatment plan: no medicines or
// doses are named, and every entry says when to see a professional.
// Prototype content: needs clinical review before real-world use.

export interface ConditionInfo {
  symptoms: string[]
  selfCare: string[]
  seeSomeone: string
  riskId?: string // links to RISK_DB in risk.ts
}

const PHARMACIST = 'Ask a pharmacist which pain relief, if any, is suitable for you.'

export const CONDITION_INFO: Record<string, ConditionInfo> = {
  'nonspecific-back': {
    symptoms: ['Ache or stiffness in the back, often after lifting, bending or long sitting', 'Pain that changes with position or movement', 'No numbness, weakness or bladder/bowel changes'],
    selfCare: ['Keep moving and continue daily activities as much as you can; long bed rest tends to slow recovery', 'Gentle stretches and regular walks', 'Heat (a warm pack or bath) may ease stiffness', PHARMACIST],
    seeSomeone: 'If it isn’t improving after a few weeks, keeps coming back, or you get numbness, weakness, fever or bladder/bowel changes (urgent).',
    riskId: 'low-back',
  },
  sciatica: {
    symptoms: ['Pain spreading from the lower back or buttock down one leg, sometimes below the knee', 'Tingling, pins and needles or numbness in the leg or foot', 'Often worse when sitting, coughing or sneezing'],
    selfCare: ['Stay as active as you comfortably can; short walks are often better than resting in bed', 'Gentle back and leg stretches', 'Heat may help with muscle tension', PHARMACIST],
    seeSomeone: 'If it lasts more than a few weeks, is severe, or comes with weakness. Numbness around the groin or bladder/bowel changes need urgent care.',
    riskId: 'low-back',
  },
  postural: {
    symptoms: ['Aching in the neck, shoulders or back that builds through the day', 'Eases with movement or after a break', 'Linked to long periods at a desk or on a phone'],
    selfCare: ['Take a short movement break every 30–60 minutes', 'Set up your screen at eye level and your chair so feet rest flat', 'Gentle shoulder rolls and neck stretches'],
    seeSomeone: 'If it persists for several weeks despite changes, or spreads into an arm or leg.',
    riskId: 'low-back',
  },
  'inflammatory-back': {
    symptoms: ['Back stiffness lasting 30 minutes or more in the morning', 'Improves with exercise, not with rest', 'May wake you in the second half of the night; often starts before age 45'],
    selfCare: ['Regular movement and exercise help many people with this pattern', 'Keep a record of morning stiffness to share with your doctor'],
    seeSomeone: 'This pattern is worth discussing with a GP, who can arrange tests if needed.',
  },
  'neck-strain': {
    symptoms: ['Pain and stiffness in the neck, sometimes into the shoulders', 'Hard to turn the head fully', 'Often after sleeping awkwardly, posture or stress'],
    selfCare: ['Keep the neck gently moving; avoid a neck collar', 'Heat or a warm shower may ease stiffness', 'Check your pillow height and screen position', PHARMACIST],
    seeSomeone: 'If it hasn’t improved after a few weeks, or comes with arm weakness, numbness or after an injury.',
    riskId: 'neck',
  },
  'cervical-radiculopathy': {
    symptoms: ['Neck pain spreading into the shoulder, arm or hand', 'Tingling, numbness or weakness in the arm or fingers'],
    selfCare: ['Gentle neck movement within comfort', 'Avoid positions that bring on the arm symptoms', PHARMACIST],
    seeSomeone: 'See a GP, especially if there is weakness or symptoms keep spreading.',
    riskId: 'neck',
  },
  'rotator-cuff': {
    symptoms: ['Pain on the outer upper arm when lifting the arm, especially overhead', 'Pain lying on that side at night', 'Weakness when reaching'],
    selfCare: ['Relative rest: avoid the movements that hurt, but keep the shoulder moving gently', 'Gradual strengthening exercises are the usual approach (a physiotherapist can guide them)', 'Ice or heat for comfort', PHARMACIST],
    seeSomeone: 'If it isn’t easing after 2 weeks, or you can’t lift your arm.',
  },
  'frozen-shoulder': {
    symptoms: ['Gradually worsening shoulder pain and stiffness', 'Difficulty reaching behind your back or overhead', 'Can last months, often in stages'],
    selfCare: ['Gentle range-of-movement exercises within comfort', 'Heat before stretching', PHARMACIST],
    seeSomeone: 'A GP or physiotherapist can confirm it and guide exercises.',
  },
  'tennis-elbow': {
    symptoms: ['Pain on the outer side of the elbow', 'Worse when gripping, lifting or twisting the wrist', 'Sometimes weaker grip'],
    selfCare: ['Rest from the activity that triggers it', 'Ice packs for short periods may help pain', 'Gradual forearm strengthening once pain settles', PHARMACIST],
    seeSomeone: 'If it doesn’t improve after a few weeks of self-care.',
    riskId: 'tennis-elbow',
  },
  'golfers-elbow': {
    symptoms: ['Pain on the inner side of the elbow', 'Worse when gripping or bending the wrist'],
    selfCare: ['Rest from the triggering activity', 'Ice packs for short periods', 'Gradual strengthening once pain settles', PHARMACIST],
    seeSomeone: 'If it doesn’t improve after a few weeks of self-care.',
  },
  'carpal-tunnel': {
    symptoms: ['Tingling, numbness or pain in the thumb, index and middle fingers', 'Often worse at night, may wake you', 'Shaking the hand may ease it; possible weaker grip'],
    selfCare: ['A wrist splint worn at night is a common first step (a pharmacist or GP can advise)', 'Take breaks from repetitive hand movements', 'Avoid bending the wrist for long periods'],
    seeSomeone: 'If symptoms persist for a few weeks, or there is weakness or constant numbness.',
    riskId: 'carpal-tunnel',
  },
  'ulnar-nerve': {
    symptoms: ['Tingling or numbness in the ring and little fingers', 'Often worse when the elbow is bent for long periods'],
    selfCare: ['Avoid leaning on the elbow', 'Try not to keep the elbow tightly bent (including at night)'],
    seeSomeone: 'If it persists or there is hand weakness.',
  },
  rsi: {
    symptoms: ['Aching, tingling or stiffness in the hands, wrists or forearms', 'Linked to repetitive tasks such as typing'],
    selfCare: ['Regular breaks and varied tasks', 'Check keyboard, mouse and chair set-up', 'Gentle stretches'],
    seeSomeone: 'If it persists or affects your work or sleep.',
  },
  'hip-oa': {
    symptoms: ['Pain in the groin or front of the hip', 'Stiffness, especially after rest', 'Worse with walking or stairs'],
    selfCare: ['Regular low-impact exercise (walking, cycling, swimming)', 'Strengthening exercises for the hip and leg muscles', 'Pace activities through the day', PHARMACIST],
    seeSomeone: 'If it limits daily life or is getting worse.',
  },
  trochanteric: {
    symptoms: ['Pain on the outer side of the hip', 'Sore lying on that side', 'Worse climbing stairs or after sitting cross-legged'],
    selfCare: ['Avoid lying on the painful side; a pillow between the knees can help', 'Avoid crossing your legs', 'Gradual strengthening exercises'],
    seeSomeone: 'If it doesn’t improve after a few weeks.',
  },
  'muscle-strain': {
    symptoms: ['Pain and tenderness in a muscle, usually after activity', 'Possible swelling or bruising', 'Pain when stretching or using the muscle'],
    selfCare: ['Rest the area for the first couple of days, then start gentle movement', 'Ice wrapped in a towel for up to 20 minutes at a time in the first days', 'Gradual return to activity as pain allows', PHARMACIST],
    seeSomeone: 'If you can’t use the limb, heard a pop with sudden severe pain, or it isn’t improving after 2 weeks.',
    riskId: 'hamstring',
  },
  'shin-splints': {
    symptoms: ['Pain along the inner edge of the shin bone', 'Comes on during or after running or exercise'],
    selfCare: ['Reduce or pause running and switch to low-impact exercise', 'Ice for short periods', 'Increase training gradually and check footwear'],
    seeSomeone: 'If pain is in one specific spot, present at rest, or not improving after a few weeks.',
  },
  pfps: {
    symptoms: ['Pain around or behind the kneecap', 'Worse on stairs, squatting, kneeling or after sitting long'],
    selfCare: ['Reduce the activities that hurt for a while', 'Strengthening exercises for the thigh and hip muscles', 'Ice for short periods after activity'],
    seeSomeone: 'If it persists for several weeks or the knee swells.',
  },
  'knee-oa': {
    symptoms: ['Knee pain and stiffness, often worse after rest', 'Swelling or creaking at times', 'More common with age'],
    selfCare: ['Stay active with low-impact exercise', 'Strengthening exercises for the thigh muscles', 'Pace activities', PHARMACIST],
    seeSomeone: 'If it limits daily life or is getting worse.',
  },
  meniscus: {
    symptoms: ['Knee pain after a twist', 'Swelling, catching, locking or giving way'],
    selfCare: ['Rest and avoid twisting movements', 'Ice and elevation in the first days'],
    seeSomeone: 'A knee that locks, gives way or swells after a twist should be examined.',
    riskId: 'acl',
  },
  'ankle-sprain': {
    symptoms: ['Pain, swelling and bruising around the ankle after rolling it', 'Difficulty putting weight on it'],
    selfCare: ['In the first days: rest, ice wrapped in a towel, compression and elevation', 'Start gentle movement as soon as you can', 'Balance and strengthening exercises help prevent re-sprains', PHARMACIST],
    seeSomeone: 'If you can’t put weight on it, it is very swollen or misshapen, or isn’t improving after a few days (urgent if you can’t walk at all).',
    riskId: 'ankle-sprain',
  },
  achilles: {
    symptoms: ['Pain and stiffness at the back of the heel or lower calf', 'Worse in the morning or at the start of exercise'],
    selfCare: ['Reduce running and jumping for a while', 'Gradual calf-strengthening exercises', 'Supportive footwear'],
    seeSomeone: 'If it doesn’t improve, or if you felt a sudden snap (urgent).',
  },
  'plantar-fasciitis': {
    symptoms: ['Pain under the heel', 'Worst with the first steps in the morning or after resting', 'Eases with gentle walking but returns after long standing'],
    selfCare: ['Supportive shoes with cushioned heels; avoid walking barefoot on hard floors', 'Calf and foot stretches', 'Reduce long periods of standing where possible', PHARMACIST],
    seeSomeone: 'If it hasn’t improved after a few weeks of self-care.',
    riskId: 'plantar',
  },
  metatarsalgia: {
    symptoms: ['Pain in the ball of the foot', 'Worse when standing, walking or in thin-soled or high-heeled shoes'],
    selfCare: ['Wide, cushioned shoes; avoid high heels', 'Rest the foot when possible', 'Cushioned insoles may help'],
    seeSomeone: 'If it persists after changing footwear.',
  },
  'tension-headache': {
    symptoms: ['A dull band of pressure across the forehead or around the head', 'Tight neck or shoulder muscles', 'Usually doesn’t stop normal activities'],
    selfCare: ['Regular meals, drinks and sleep', 'Screen breaks and posture checks', 'Relaxation and regular exercise', PHARMACIST],
    seeSomeone: 'If headaches are frequent, change pattern, or come with other symptoms. A sudden, very severe headache is an emergency.',
  },
  migraine: {
    symptoms: ['Moderate to severe throbbing headache, often on one side', 'Sensitivity to light or sound, nausea', 'Some people have visual changes (aura) before'],
    selfCare: ['Rest in a quiet, dark room during an attack', 'A diary of possible triggers (sleep, meals, stress, alcohol)', PHARMACIST],
    seeSomeone: 'If attacks are frequent or disabling. Sudden severe headache, weakness or confusion is an emergency.',
  },
  'lifestyle-headache': {
    symptoms: ['Headache linked to too little sleep, not drinking enough, skipped meals or alcohol'],
    selfCare: ['Drink water regularly', 'Regular meals and sleep', 'Moderate alcohol'],
    seeSomeone: 'If headaches persist despite these changes.',
  },
  'eye-strain': {
    symptoms: ['Tired, sore eyes and aching around the forehead after screen use', 'Blurred vision that improves with rest'],
    selfCare: ['Every 20 minutes, look at something far away for about 20 seconds', 'Adjust screen brightness and distance', 'Have your eyes tested if it is your first time or it’s been a while'],
    seeSomeone: 'An optician can check your eyes. Sudden vision changes need urgent care.',
  },
  indigestion: {
    symptoms: ['Discomfort or burning in the upper abdomen or chest after eating', 'Feeling full or bloated, burping'],
    selfCare: ['Smaller meals, eaten slowly', 'Avoid eating late in the evening', 'Note trigger foods (fatty, spicy, alcohol, coffee)', 'A pharmacist can advise on remedies'],
    seeSomeone: 'If it is frequent, or with difficulty swallowing, weight loss or vomiting.',
  },
  ibs: {
    symptoms: ['Cramps or stomach pain, often eased by going to the toilet', 'Bloating', 'Diarrhoea, constipation, or both'],
    selfCare: ['A food and symptom diary', 'Regular meals; adjust fibre gradually', 'Stress management and regular exercise'],
    seeSomeone: 'A GP should confirm IBS. Weight loss, bleeding or new symptoms over 50 need checking.',
  },
  constipation: {
    symptoms: ['Fewer bowel movements than usual', 'Hard stools, straining', 'Lower tummy discomfort or bloating'],
    selfCare: ['Drink plenty of fluids', 'Increase fibre gradually (fruit, vegetables, wholegrains)', 'Stay active', 'A pharmacist can advise if it continues'],
    seeSomeone: 'If it lasts more than a couple of weeks, or with blood or weight loss.',
  },
  'period-pain': {
    symptoms: ['Cramping pain in the lower tummy around periods', 'Sometimes back or thigh ache'],
    selfCare: ['A heat pad or warm bath', 'Gentle exercise', PHARMACIST],
    seeSomeone: 'If pain is severe, changes, or stops you doing daily activities.',
  },
}
