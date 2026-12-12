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
  disc: {
    symptoms: ['Back pain that started with bending, lifting or twisting', 'Often worse sitting, bending or coughing', 'May spread into the buttock or leg'],
    selfCare: ['Keep gently active; short, frequent walks usually help more than bed rest', 'Change position often and avoid sitting for long stretches', 'Heat may ease muscle spasm', PHARMACIST],
    seeSomeone: 'If leg pain is severe or lasts more than a few weeks, or you get weakness. Numbness around the groin or bladder/bowel changes need urgent care.',
    riskId: 'low-back',
  },
  stenosis: {
    symptoms: ['Heavy, aching or tingling legs after walking a while', 'Eases when you sit down or lean forward (for example on a shopping trolley)', 'More common after 50'],
    selfCare: ['Regular walking within comfort, with rests', 'Cycling or exercises done leaning forward are often easier', 'Keep a note of how far you can walk before symptoms start'],
    seeSomeone: 'Worth discussing with a GP, especially if walking distance is shrinking or you notice weakness.',
  },
  'shoulder-instability': {
    symptoms: ['A feeling that the shoulder slips or is loose', 'Clicking or a dead-arm feeling with overhead movements', 'Often after an earlier dislocation or in overhead sports'],
    selfCare: ['Avoid the positions that make it feel unstable for now', 'Shoulder-strengthening exercises are the usual first treatment, ideally guided by a physiotherapist'],
    seeSomeone: 'If it has fully come out of joint, keeps slipping, or you notice numbness or weakness in the arm.',
    riskId: 'shoulder-dislocation',
  },
  'olecranon-bursitis': {
    symptoms: ['A soft, squashy swelling at the tip of the elbow', 'Usually only mildly painful', 'Often after leaning on the elbow a lot'],
    selfCare: ['Avoid leaning on the elbow; use padding if you have to', 'A cold pack for 15–20 minutes a few times a day', 'Let it settle; many improve within weeks'],
    seeSomeone: 'Promptly if it is hot, red, very painful or you have a fever, as it can become infected.',
  },
  'de-quervain': {
    symptoms: ['Pain and swelling on the thumb side of the wrist', 'Worse gripping, pinching, lifting a baby or using a phone', 'Sharp pain with the thumb tucked into a fist'],
    selfCare: ['Rest the thumb from the movements that trigger it where you can', 'A thumb splint from a pharmacy can help, especially at night', 'Cold packs to ease swelling'],
    seeSomeone: 'If it hasn’t improved after a few weeks of rest and a splint.',
  },
  'thumb-oa': {
    symptoms: ['Aching at the base of the thumb', 'Worse pinching, opening jars or turning keys', 'Stiffness and sometimes a bony bump'],
    selfCare: ['Gadgets for jars, taps and keys reduce strain', 'Gentle thumb and hand exercises keep it moving', 'Warmth can ease stiffness; a splint can help during flare-ups'],
    seeSomeone: 'If pain limits everyday tasks or the thumb becomes weak or misshapen.',
  },
  'trigger-finger': {
    symptoms: ['A finger or thumb that clicks, catches or locks when bent', 'A tender lump at the base of the finger on the palm side', 'Often worse in the morning'],
    selfCare: ['Rest from repetitive gripping', 'Gentle finger stretches', 'A small finger splint at night can help'],
    seeSomeone: 'If the finger locks and is hard to straighten, or it isn’t improving.',
  },
  'inflammatory-arthritis': {
    symptoms: ['Painful, swollen, stiff joints, often the same joints on both hands', 'Morning stiffness lasting more than 30 minutes', 'Tiredness or feeling generally unwell'],
    selfCare: ['Keep a note of which joints are affected and how long stiffness lasts', 'Gentle movement and warmth can ease stiffness'],
    seeSomeone: 'See a GP soon: early assessment and treatment make a real difference.',
  },
  'hip-impingement': {
    symptoms: ['Pain in the groin or front of the hip', 'Clicking, catching or locking', 'Worse with deep bending, sitting low or twisting'],
    selfCare: ['Avoid deep squats and very low chairs for now', 'Keep active with movements that don’t trigger it, such as swimming or flat walking'],
    seeSomeone: 'If it keeps catching or limits sport or daily life; a physiotherapist or sports doctor can assess it.',
  },
  hamstring: {
    symptoms: ['Sudden pain at the back of the thigh during sprinting or kicking', 'Tenderness or bruising', 'Pain when stretching or bending the knee against resistance'],
    selfCare: ['Rest from running for the first days, then build back gradually', 'Cold packs early on, gentle movement as pain allows', 'Return to sport step by step; re-injury is common if you rush'],
    seeSomeone: 'If you felt a pop, there is large bruising, or you can’t walk normally.',
    riskId: 'hamstring',
  },
  claudication: {
    symptoms: ['Calf pain, cramp or tiredness after walking a set distance', 'Eases within minutes of resting', 'Cold feet or weak pulses in the feet'],
    selfCare: ['Regular walking, stopping when it hurts and starting again, can improve walking distance', 'Not smoking is the single most helpful step'],
    seeSomeone: 'Book a GP appointment: they can check the circulation in your legs. A cold, pale or numb foot needs urgent care.',
  },
  'night-cramps': {
    symptoms: ['Sudden, tight, painful calf muscle at night', 'Lasts seconds to minutes', 'The muscle may feel sore afterwards'],
    selfCare: ['Stretch the calf by pulling your toes towards you during a cramp', 'Regular calf stretches before bed', 'Drink enough through the day'],
    seeSomeone: 'If cramps are frequent, disturb your sleep a lot, or come with swelling or weakness.',
  },
  'patellar-tendinopathy': {
    symptoms: ['Pain just below the kneecap', 'Worse jumping, running, squatting or on stairs', 'Often stiff after rest'],
    selfCare: ['Reduce jumping and running load for a while rather than stopping completely', 'Gradual strengthening of the thigh muscles helps most people'],
    seeSomeone: 'If it doesn’t improve with reduced load over several weeks; a physiotherapist can guide loading exercises.',
  },
  acl: {
    symptoms: ['A pop at the time of a twist or landing', 'Swelling within a few hours', 'The knee feels unstable or gives way'],
    selfCare: ['Rest, cold packs and keeping the leg raised in the first days', 'Avoid twisting and sport until it has been assessed'],
    seeSomeone: 'See a GP or sports doctor soon after the injury; early assessment guides the best recovery plan.',
    riskId: 'acl',
  },
  'bakers-cyst': {
    symptoms: ['A swelling or tight feeling behind the knee', 'Often linked to another knee problem such as arthritis', 'May be more noticeable when standing'],
    selfCare: ['Treating the underlying knee problem usually settles it', 'Cold packs and rest from activities that aggravate the knee'],
    seeSomeone: 'Urgently if the calf suddenly becomes swollen, red or painful, as this needs checking for a clot.',
  },
  'ankle-instability': {
    symptoms: ['The ankle keeps giving way, especially on uneven ground', 'A history of more than one sprain', 'Ongoing aching or swelling'],
    selfCare: ['Balance exercises (for example standing on one leg) and calf strengthening', 'Supportive footwear on uneven ground; an ankle brace for sport'],
    seeSomeone: 'If it keeps giving way despite exercises; a physiotherapist or sports doctor can help.',
    riskId: 'ankle-sprain',
  },
  mortons: {
    symptoms: ['Burning or tingling between the toes, often the third and fourth', 'A feeling of standing on a pebble', 'Worse in tight or high-heeled shoes'],
    selfCare: ['Wider, low-heeled shoes with room for the toes', 'Take shoes off and massage the foot when it flares', 'Soft insoles or pads can help'],
    seeSomeone: 'If it doesn’t settle with footwear changes; a podiatrist can advise.',
  },
  gout: {
    symptoms: ['Sudden, very painful joint, often the big toe', 'Red, hot and swollen skin over the joint', 'Often starts at night'],
    selfCare: ['Rest and raise the foot; keep bedsheets off it', 'Cold packs and plenty of water', 'Limiting alcohol and sugary drinks can reduce attacks'],
    seeSomeone: 'See a GP soon to confirm it. Urgently if you have a fever or feel unwell, as a hot joint can also be an infection.',
  },
  neuropathy: {
    symptoms: ['Tingling, numbness or burning, starting in the toes of both feet', 'Can slowly spread up the feet', 'Balance may feel less steady'],
    selfCare: ['Check your feet daily for cuts or sores you may not feel', 'Wear well-fitting shoes and avoid walking barefoot'],
    seeSomeone: 'Book a GP appointment: simple blood tests can find treatable causes.',
  },
  cluster: {
    symptoms: ['Severe pain around or behind one eye', 'Lasts from 15 minutes to a few hours, often at the same time of day', 'Watery or red eye, blocked nose or drooping eyelid on the same side'],
    selfCare: ['Keep a diary of when attacks happen', 'Avoid alcohol during a cluster period, as it often triggers attacks'],
    seeSomeone: 'See a GP: specific treatments exist and can be very effective.',
  },
  'medication-overuse': {
    symptoms: ['Headaches on most days', 'Using pain relief on 10–15 or more days a month', 'Headaches that return as the pain relief wears off'],
    selfCare: ['Keep a headache and pain-relief diary', 'Don’t stop suddenly without advice'],
    seeSomeone: 'Talk to a GP or pharmacist, who can help you plan how to reduce pain relief safely.',
  },
  cervicogenic: {
    symptoms: ['Headache that starts in the neck and spreads forward', 'Usually on one side', 'Worse with certain neck positions'],
    selfCare: ['Regular breaks from screens and gentle neck movements', 'Check your screen height and pillow'],
    seeSomeone: 'If headaches are frequent or getting worse; a physiotherapist can assess the neck.',
    riskId: 'neck',
  },
  gallstones: {
    symptoms: ['Pain under the right ribs or upper middle tummy', 'Often after fatty meals, lasting from minutes to hours', 'May spread to the back or right shoulder'],
    selfCare: ['Smaller, lower-fat meals may reduce attacks', 'Note when attacks happen and what you ate'],
    seeSomeone: 'See a GP. Urgently if you have a fever, yellow skin or eyes, or pain that doesn’t ease.',
  },
  'inguinal-hernia': {
    symptoms: ['A lump in the groin that gets bigger when you cough, strain or stand', 'An ache or dragging feeling, worse at the end of the day', 'The lump may go back in when lying down'],
    selfCare: ['Avoid heavy lifting and straining until it has been checked', 'Treat constipation so you are not straining'],
    seeSomeone: 'See a GP. Urgently if the lump becomes painful, hard or will not go back in, or you are being sick.',
  },
  meralgia: {
    symptoms: ['Burning, tingling or numbness on the outer thigh', 'Worse standing or walking, eased by sitting', 'No weakness in the leg'],
    selfCare: ['Loose clothing and belts around the hips', 'Avoid standing for long periods while it settles'],
    seeSomeone: 'If it does not settle in a few weeks, spreads, or you notice weakness.',
  },
}
