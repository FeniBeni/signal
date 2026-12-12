// "Possible conditions": an educational, NON-DIAGNOSTIC list of common
// conditions that are sometimes associated with what a person recorded.
// Team decision 002: shown unranked, with no probabilities or scores, always
// next to "who to talk to", and never for chest symptoms or urgent flags.
// Each entry links to the NHS website search so information comes from a
// trusted public source. Rules are hackathon prototypes: clinical review needed.
import type { HealthObservation } from './types'
import { answerFlags } from './questions'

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
/** Builds a 'matched' reason from the parts that apply. */
const join = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(', ')

const RULES: Rule[] = [
  // Back
  { id: 'nonspecific-back', name: 'Non-specific back pain (muscle or ligament strain)', plain: 'The most common kind of back pain. It is linked to strain or posture rather than a specific injury and usually improves with time and movement.', regions: ['lower-back', 'upper-back'], test: (o) => (sens(o, /ache|pain|stiff/i) ? 'back ache or stiffness' : false) },
  { id: 'sciatica', name: 'Sciatica', plain: 'Irritation of the sciatic nerve, which can cause pain, tingling or numbness running from the lower back down the leg.', regions: ['lower-back'], test: (_o, d) => (d.has('spread', /below the knee/) || (d.has('spread', /leg/) && (d.has('leg_feel', /Tingling|Numbness|Burning/) || d.has('leg_worse', 'The leg'))) ? join('pain spreading down the leg', d.has('leg_feel', /Tingling|Numbness/) && 'with tingling or numbness', d.has('leg_worse', 'The leg') && 'leg worse than back', d.has('cough', 'Yes') && 'worse when coughing') : false) },
  { id: 'disc', name: 'Disc-related back pain (for example a slipped or bulging disc)', plain: 'A disc between the vertebrae can bulge and press on nearby nerves. Often starts with bending or lifting and can be worse when sitting, bending or coughing. Most improve within weeks.', regions: ['lower-back'], test: (_o, d) => (d.has('doing', /Lifting|Bending/) && (d.has('worse_when', /Sitting|Bending/) || d.has('cough', 'Yes')) ? join('started while lifting or bending', d.has('worse_when', /Sitting|Bending/) && 'worse sitting or bending', d.has('cough', 'Yes') && 'worse when coughing') : false) },
  { id: 'stenosis', name: 'Lumbar spinal stenosis', plain: 'Narrowing of the space around the nerves in the lower back, more common after 50. Legs feel heavy or painful when walking and ease when sitting or bending forward.', regions: ['lower-back'], test: (_o, d) => (d.has('walk_legs', 'Yes') ? 'legs heavy when walking, easing when sitting or leaning forward' : false) },
  { id: 'postural', name: 'Posture-related back or neck pain', plain: 'Discomfort linked to long periods sitting or looking at screens, often eased by movement and workstation changes.', regions: ['lower-back', 'upper-back', 'neck'], test: (o, d) => (o.routineChanges.includes('More desk time') || d.has('worse_when', /Sitting|Screen/) ? 'worse with sitting or desk time' : false) },
  { id: 'inflammatory-back', name: 'Inflammatory back pain (for example axial spondyloarthritis)', plain: 'Less common. Back stiffness that lasts a long time in the morning and improves with movement. A doctor can check for it.', regions: ['lower-back'], test: (_o, d) => (d.has('morning_stiffness', '30 minutes or more') && d.has('eases_with', 'Moving around') ? 'long morning stiffness that eases with movement' : false) },
  // Neck & shoulders
  { id: 'neck-strain', name: 'Neck strain', plain: 'Strained neck muscles, often from posture, sleeping position or stress. Usually improves within a few weeks.', regions: ['neck'], test: (o) => (sens(o, /ache|pain|stiff/i) ? 'neck ache or stiffness' : false) },
  { id: 'cervical-radiculopathy', name: 'Trapped or irritated nerve in the neck', plain: 'A nerve in the neck can cause pain, tingling or weakness that travels into the arm.', regions: ['neck'], test: (_o, d) => (d.has('spread', 'Down the arm') ? 'pain spreading down the arm' : false) },
  { id: 'rotator-cuff', name: 'Rotator cuff tendinopathy', plain: 'Irritation of the shoulder tendons, often painful when raising the arm or lying on that side.', regions: ['shoulders'], test: (_o, d) => (d.has('worse_when', /overhead|Lying on that side/) || d.has('arc', 'Yes') ? join(d.has('arc', 'Yes') ? 'painful arc partway up' : 'worse raising the arm or lying on it', d.has('night', /Yes|Sometimes/) && 'wakes you at night') : false) },
  { id: 'frozen-shoulder', name: 'Frozen shoulder', plain: 'Gradual stiffness and pain that limit how far the shoulder can move, even when someone else moves it.', regions: ['shoulders'], test: (o, d) => (d.has('stiff_both', 'Yes, it is stuck') || (sens(o, /stiff/i) && d.has('reach', /help|No/)) ? join('stiff even when moved for you', d.has('started', 'Gradually') && 'came on gradually') : false) },
  { id: 'shoulder-instability', name: 'Shoulder instability', plain: 'The shoulder joint can feel loose or slip, often after an earlier injury or in overhead sports.', regions: ['shoulders'], test: (_o, d) => (d.has('clicking', 'Feels like it slips out') ? 'feels like it slips out' : false) },
  // Arm, elbow, wrist
  { id: 'tennis-elbow', name: 'Tennis elbow', plain: 'Overuse of the forearm muscles causing pain on the outer side of the elbow, often with gripping.', regions: ['elbows'], test: (_o, d) => (d.has('where', 'Outer side') ? join('outer elbow pain', d.has('grip', 'Yes') && 'gripping hurts', d.has('repetitive', /work|Racket|Climbing|Hobbies/i) && 'repeated arm movements') : false) },
  { id: 'golfers-elbow', name: "Golfer's elbow", plain: 'Similar to tennis elbow but on the inner side of the elbow.', regions: ['elbows'], test: (_o, d) => (d.has('where', 'Inner side') ? join('inner elbow pain', d.has('grip', 'Yes') && 'gripping hurts') : false) },
  { id: 'olecranon-bursitis', name: 'Elbow bursitis', plain: 'A fluid-filled sac at the tip of the elbow becomes swollen, often from leaning on it. If it is hot and red, see a doctor promptly.', regions: ['elbows'], test: (_o, d) => (d.has('olecranon', 'Yes') ? 'soft swelling at the tip of the elbow' : false) },
  { id: 'carpal-tunnel', name: 'Carpal tunnel syndrome', plain: 'Pressure on a nerve in the wrist causing tingling or numbness in the thumb, index and middle fingers, often worse at night.', regions: ['wrists-hands'], test: (o, d) => (sens(o, /tingling|numb/i) && (d.has('fingers', 'Thumb, index and middle') || d.has('worse_when', 'At night')) ? join(d.has('fingers', 'Thumb, index and middle') ? 'tingling in the thumb, index and middle fingers' : 'tingling at night', d.has('shake_relief', 'Yes') && 'eased by shaking the hand', d.has('worse_when', 'At night') && 'worse at night') : false) },
  { id: 'de-quervain', name: "De Quervain's tenosynovitis", plain: 'Irritated tendons on the thumb side of the wrist, painful with gripping and thumb movements. Common in new parents and with phone use.', regions: ['wrists-hands'], test: (_o, d) => (d.has('thumb_fist', /Yes|little/) || (d.has('where_hand', 'Thumb side of the wrist') && d.has('worse_when', /Lifting a baby|Phone|Gripping/)) ? join('pain on the thumb side of the wrist', d.has('thumb_fist', 'Yes, sharply') && 'sharp with the thumb-in-fist movement', d.has('worse_when', 'Lifting a baby or child') && 'worse lifting a child') : false) },
  { id: 'thumb-oa', name: 'Thumb base osteoarthritis', plain: 'Wear in the joint at the base of the thumb, causing aching with pinching, opening jars or turning keys. More common after 50.', regions: ['wrists-hands'], test: (_o, d) => (d.has('where_hand', 'Base of the thumb') ? 'pain at the base of the thumb' : false) },
  { id: 'trigger-finger', name: 'Trigger finger', plain: 'A finger tendon catches as it slides, so the finger clicks or locks when bent.', regions: ['wrists-hands'], test: (_o, d) => (d.has('finger_lock', 'Yes') ? 'finger catches or locks when bent' : false) },
  { id: 'inflammatory-arthritis', name: 'Inflammatory arthritis (for example rheumatoid arthritis)', plain: 'Less common. Swollen, stiff joints, often the same ones on both hands, with stiffness lasting more than 30 minutes in the morning. Worth checking early with a doctor.', regions: ['wrists-hands'], test: (_o, d) => (d.has('hand_stiff', '30 minutes or more') && d.has('both_hands', /Both hands|Swollen/) ? 'long morning stiffness in swollen or both-hand joints' : false) },
  { id: 'ulnar-nerve', name: 'Ulnar nerve irritation', plain: 'A nerve running past the elbow can cause tingling in the ring and little fingers.', regions: ['wrists-hands', 'elbows'], test: (o, d) => (sens(o, /tingling|numb/i) && d.has('fingers', 'Ring and little finger') ? 'tingling in the ring and little fingers' : false) },
  { id: 'rsi', name: 'Repetitive strain injury', plain: 'Pain in the hands, wrists or forearms from repeated movements such as typing.', regions: ['wrists-hands', 'arms', 'elbows'], test: (o, d) => (d.has('worse_when', /Typing|Phone/) || o.routineChanges.includes('More desk time') ? 'linked to typing or desk work' : false) },
  // Hip & legs
  { id: 'hip-oa', name: 'Hip osteoarthritis', plain: 'Wear in the hip joint, often felt in the groin and worse with walking or stairs. More common with age.', regions: ['hips'], test: (_o, d) => (d.has('where', 'Groin / front') && !d.has('hip_click', 'Yes') ? join('groin or front-of-hip pain', d.has('socks', 'Yes') && 'harder to put on socks', d.has('hip_stiff', /Under|30/) && 'stiff after rest') : false) },
  { id: 'hip-impingement', name: 'Hip impingement or labral tear', plain: 'The hip joint pinches or the cartilage rim is irritated, causing groin pain with clicking or catching, often in active people.', regions: ['hips'], test: (_o, d) => (d.has('where', 'Groin / front') && d.has('hip_click', 'Yes') ? 'groin pain with clicking or catching' : false) },
  { id: 'trochanteric', name: 'Outer hip pain (greater trochanteric pain syndrome)', plain: 'Irritated tendons or bursa on the outer hip, often sore when lying on that side.', regions: ['hips'], test: (_o, d) => (d.has('where', 'Outer side') || d.has('worse_when', 'Lying on that side') ? join('outer hip pain', d.has('outer_tender', 'Yes') && 'tender to press', d.has('worse_when', /Lying on that side|Crossing/) && 'sore lying on it or crossing legs') : false) },
  { id: 'muscle-strain', name: 'Muscle strain', plain: 'An overstretched or slightly torn muscle, usually after activity. Typically improves over days to weeks.', regions: ['thighs', 'calves', 'arms'], test: (o) => (o.routineChanges.includes('New exercise') || o.routineChanges.includes('Minor knock or strain') || sens(o, /ache|pain/i) ? 'pain after activity or strain' : false) },
  { id: 'hamstring', name: 'Hamstring strain', plain: 'A strain of the muscles at the back of the thigh, usually during sprinting or kicking.', regions: ['thighs'], test: (_o, d) => (d.has('where_thigh', 'Back (hamstring)') && (d.has('doing', 'Sport or exercise') || d.has('started', /Suddenly|exercise/)) ? 'back of thigh, started during activity' : false) },
  { id: 'claudication', name: 'Reduced blood flow to the legs (peripheral arterial disease)', plain: 'Calf pain that comes on after walking a set distance and eases with rest can be caused by narrowed arteries. A doctor can check the pulses in your feet.', regions: ['calves'], test: (_o, d) => (d.has('walk_cramp', 'Yes') ? 'pain after walking a set distance, easing with rest' : false) },
  { id: 'night-cramps', name: 'Night-time leg cramps', plain: 'Sudden, painful tightening of the calf muscles at night. Common and usually harmless; stretching before bed may help.', regions: ['calves'], test: (_o, d) => (d.has('cramp_night', /Often|Sometimes/) ? 'cramps at night' : false) },
  { id: 'shin-splints', name: 'Shin splints', plain: 'Pain along the shin bone, common after increasing running or exercise.', regions: ['calves'], test: (o, d) => (o.routineChanges.includes('New exercise') || d.has('worse_when', /activity/) ? 'linked to more exercise' : false) },
  // Knee
  { id: 'pfps', name: "Runner's knee (patellofemoral pain)", plain: 'Pain around or behind the kneecap, often worse on stairs, squatting or after running.', regions: ['knees'], test: (_o, d) => ((d.has('where_knee', /Front|All over/) || !d.has('where_knee', /./)) && (d.has('worse_when', /Stairs|Squatting|Running|Sitting long/) || d.has('started', 'After more exercise')) ? join('pain around the kneecap', d.has('worse_when', /Stairs|Squatting/) && 'worse on stairs or squatting', d.has('training_change', /./) && 'after a change in training') : false) },
  { id: 'patellar-tendinopathy', name: "Jumper's knee (patellar tendinopathy)", plain: 'Pain in the tendon just below the kneecap, linked to jumping, running and sports with quick changes of direction.', regions: ['knees'], test: (_o, d) => (d.has('where_knee', 'Just below the kneecap') ? join('pain just below the kneecap', d.has('worse_when', /Jumping|Running/) && 'worse jumping or running') : false) },
  { id: 'knee-oa', name: 'Knee osteoarthritis', plain: 'Wear in the knee joint that causes pain and stiffness, more common with age.', regions: ['knees'], test: (o, d) => ((d.has('started', 'Gradually') || sens(o, /stiff/i)) && !d.has('started', /twist|exercise/) ? join('gradual onset', d.has('knee_stiff', 'Under 30 minutes') && 'short morning stiffness', d.has('where_knee', 'Inner side') && 'inner knee') : false) },
  { id: 'meniscus', name: 'Meniscus tear', plain: 'A tear in the knee cartilage, often after a twist. Pain on the inner or outer side, with catching, locking or swelling over the next day.', regions: ['knees'], test: (_o, d) => (d.has('mechanical', /Locking/) || (d.has('started', 'After a twist or fall') && d.has('where_knee', /Inner|Outer/)) ? join('pain on one side of the knee', d.has('mechanical', /Locking/) && 'locking or catching', d.has('swell_speed', 'Over the next day') && 'swelling over the next day') : false) },
  { id: 'acl', name: 'Ligament injury (for example ACL)', plain: 'A ligament inside the knee can tear with a twist or landing, often with a pop, quick swelling and the knee giving way. Worth assessing early.', regions: ['knees'], test: (_o, d) => (d.has('pop', 'Yes') && (d.has('swell_speed', 'Within 2 hours') || d.has('mechanical', 'Giving way')) ? join('a pop at the time', d.has('swell_speed', 'Within 2 hours') && 'swelling within hours', d.has('mechanical', 'Giving way') && 'giving way') : false) },
  { id: 'bakers-cyst', name: "Baker's cyst", plain: 'A fluid-filled swelling behind the knee, often linked to another knee problem. A sudden calf swelling with it should be checked.', regions: ['knees'], test: (_o, d) => (d.has('baker', 'Yes') ? 'lump or tightness behind the knee' : false) },
  // Ankle & foot
  { id: 'ankle-sprain', name: 'Ankle sprain', plain: 'Stretched or torn ankle ligaments, usually after rolling the ankle.', regions: ['ankles'], test: (_o, d) => (d.has('started', 'After a twist or fall') ? join('started after a twist or fall', d.has('where_ankle', 'Outer side') && 'outer ankle', d.has('swelling_when', 'Within a few hours') && 'swelling within hours') : false) },
  { id: 'ankle-instability', name: 'Chronic ankle instability', plain: 'After repeated sprains the ankle can stay loose and keep giving way. Balance and strength exercises often help.', regions: ['ankles'], test: (_o, d) => (d.has('gives_way', /Often|Sometimes/) && d.has('prev_sprains', /Once|Several/) ? 'gives way, with earlier sprains' : false) },
  { id: 'achilles', name: 'Achilles tendinopathy', plain: 'Pain and stiffness in the tendon at the back of the ankle, often linked to running.', regions: ['ankles', 'calves'], test: (o, d) => (d.has('where_ankle', 'Back (Achilles tendon)') || ((d.has('worse_when', 'Running') || o.routineChanges.includes('New exercise')) && !d.has('where_ankle', /Outer|Inner|Front/)) ? join(d.has('where_ankle', /Achilles/) ? 'pain at the back of the ankle' : 'linked to running', d.has('achilles_am', 'Yes') && 'stiff first thing', d.has('training_change', /./) && 'after a change in training') : false) },
  { id: 'plantar-fasciitis', name: 'Plantar fasciitis (plantar heel pain)', plain: 'Pain under the heel, typically worst with the first steps in the morning.', regions: ['feet'], test: (_o, d) => (d.has('where', 'Heel') || d.has('worse_when', 'First steps in the morning') ? 'heel pain or worse with first steps' : false) },
  { id: 'metatarsalgia', name: 'Metatarsalgia', plain: 'Pain in the ball of the foot, often linked to footwear or standing a lot.', regions: ['feet'], test: (_o, d) => (d.has('where', 'Ball of the foot') && !d.has('between_toes', 'Yes') ? join('pain in the ball of the foot', d.has('shoes', 'Heels') && 'often in heels') : false) },
  { id: 'mortons', name: "Morton's neuroma", plain: 'A thickened nerve between the toes, causing burning or tingling, like standing on a pebble. Often eased by wider shoes.', regions: ['feet'], test: (_o, d) => (d.has('between_toes', 'Yes') ? 'burning between the toes, like a pebble' : false) },
  { id: 'gout', name: 'Gout', plain: 'Sudden, very painful swelling of a joint, often the big toe, caused by uric acid crystals. A doctor can confirm it and help prevent attacks.', regions: ['feet'], test: (_o, d) => (d.has('big_toe', 'Yes') ? 'red, hot, swollen big toe joint' : false) },
  { id: 'neuropathy', name: 'Peripheral neuropathy', plain: 'Damage to the nerves in the feet, often starting in the toes of both feet. It has several causes, some treatable, so it is worth checking with a doctor.', regions: ['feet'], test: (_o, d) => (d.has('feet_pattern', 'Both feet, starting in the toes') ? 'tingling or numbness starting in the toes of both feet' : false) },
  // Head
  { id: 'tension-headache', name: 'Tension-type headache', plain: 'The most common headache, often felt as a band of pressure across the forehead, linked to stress, posture or screens.', regions: ['head'], test: (_o, d) => ((d.has('char', 'Tight band or pressure') || d.has('where', /Forehead|All over|Back of the head/) || d.has('linked_to', /Stress|Screen/)) && !d.has('char', 'Throbbing or pulsing') ? join(d.has('char', 'Tight band or pressure') ? 'band-like pressure' : 'forehead or all over', d.has('linked_to', /Stress|Screen/) && 'linked to stress or screens') : false) },
  { id: 'migraine', name: 'Migraine', plain: 'Recurring, often one-sided headaches that can come with sensitivity to light or sound, or nausea.', regions: ['head'], test: (_o, d) => (d.has('where', 'One side') || d.has('char', 'Throbbing or pulsing') || d.has('with', /sick|Light|Noise|Zigzags/) ? join(d.has('where', 'One side') ? 'one-sided' : d.has('char', 'Throbbing or pulsing') ? 'throbbing' : 'headache', d.has('with', /sick|Light|Noise/) && 'with nausea or light/noise sensitivity', d.has('with', /Zigzags/) && 'with visual aura', d.has('linked_to', 'Periods') && 'linked to periods') : false) },
  { id: 'cluster', name: 'Cluster headache', plain: 'Rare but severe headaches around one eye, lasting under a few hours, often with a watery eye or blocked nose on that side. They come in clusters over weeks.', regions: ['head'], test: (_o, d) => (d.has('with', /Watery eye/) && (d.has('length', 'Under an hour') || d.has('where', /One side|Behind the eyes/)) ? 'one-sided with a watery eye or blocked nose' : false) },
  { id: 'medication-overuse', name: 'Medication-overuse headache', plain: 'Taking pain relief on many days a month can itself keep headaches going. A doctor or pharmacist can help plan how to cut down safely.', regions: ['head'], test: (_o, d) => (d.has('relief_days', /10 to 15|More than 15/) ? 'pain relief on 10 or more days a month' : false) },
  { id: 'cervicogenic', name: 'Headache coming from the neck (cervicogenic headache)', plain: 'Pain that starts in the neck and spreads to the head, often one-sided and linked to neck posture.', regions: ['neck'], test: (_o, d) => (d.has('head_start', 'Yes') ? 'headaches that start at the neck' : false) },
  { id: 'lifestyle-headache', name: 'Headaches linked to sleep, fluids or meals', plain: 'Headaches can be triggered by too little sleep, not drinking enough, skipped meals or alcohol.', regions: ['head'], test: (_o, d) => (d.has('linked_to', /sleep|drinking|meals|Alcohol/) ? 'linked to sleep, fluids, meals or alcohol' : false) },
  { id: 'eye-strain', name: 'Eye strain', plain: 'Long screen sessions can cause aching around the eyes and forehead.', regions: ['head'], test: (_o, d) => (d.has('where', 'Behind the eyes') || d.has('linked_to', 'Screen time') ? 'behind the eyes or screen-related' : false) },
  // Abdomen
  { id: 'indigestion', name: 'Indigestion or acid reflux', plain: 'Burning or discomfort in the upper abdomen or chest, often after eating or lying down.', regions: ['abdomen'], test: (_o, d) => (d.has('where', 'Upper') || d.has('char', 'Burning') || d.has('related_to', /Meals/) ? join(d.has('char', 'Burning') ? 'burning' : 'upper abdomen', d.has('related_to', /Meals/) && 'after meals') : false) },
  { id: 'gallstones', name: 'Gallstones', plain: 'Stones in the gallbladder can cause pain under the right ribs, often after fatty meals, sometimes spreading to the back.', regions: ['abdomen'], test: (_o, d) => (d.has('which_side', 'Right') && d.has('related_to', /Fatty|Meals/) ? 'right-sided, after (fatty) meals' : false) },
  { id: 'ibs', name: 'Irritable bowel syndrome (IBS)', plain: 'A common long-term condition causing cramps, bloating and changes in bowel habits, often linked to food or stress.', regions: ['abdomen'], test: (_o, d) => (d.has('related_to', /Bowel|Stress|foods/) || d.has('bowel', 'Alternating') ? join(d.has('bowel', 'Alternating') ? 'bowel habits that alternate' : 'linked to bowel movements, food or stress', d.has('eases_bowel', 'Yes') && 'eases after the toilet', d.has('char', /Cramping|Bloated/) && 'cramping or bloating') : false) },
  { id: 'constipation', name: 'Constipation', plain: 'Infrequent or difficult bowel movements, which can cause lower abdominal discomfort.', regions: ['abdomen'], test: (_o, d) => (d.has('bowel', 'Harder or less often') || (d.has('where', 'Lower') && d.has('related_to', 'Bowel movements')) ? 'harder or less frequent bowel movements' : false) },
  { id: 'inguinal-hernia', name: 'Inguinal hernia', plain: 'Part of the bowel or fatty tissue pushes through a weak spot in the groin, causing a lump that gets bigger when coughing or standing. A painful lump that will not go back in needs urgent care.', regions: ['abdomen', 'hips'], test: (_o, d) => (d.has('groin_lump', 'Yes') ? 'a groin lump that grows when you cough or stand' : false) },
  { id: 'meralgia', name: 'Meralgia paraesthetica', plain: 'A trapped skin nerve causing burning or numbness on the outer thigh, often linked to tight clothing, belts or weight changes.', regions: ['thighs'], test: (_o, d) => (d.has('thigh_outer_burn', 'Yes') ? 'burning or numb patch on the outer thigh' : false) },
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
  const urgent = answerFlags(o.regionId, o.sensation, o.details ?? {}).find((f) => f.level === 'urgent')
  if (urgent) {
    return { items: [], withheldReason: 'Some of your answers suggest this should be checked urgently, so we are not listing possible causes. Please seek care now: call 15 (SAMU) or 112, or go to an emergency department.' }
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
