# 006 — Branching check-in questions and answer-based safety flags

**Status:** accepted · 12/12/2026

- Check-in questions now branch: each answer can open more specific follow-ups (shown right after it, with a short "why we ask" line). Shared blocks for muscles and joints: how it started (injury, sudden movement, more exercise → follow-ups), nerve symptoms, and day-to-day life (work pattern, activity, sport, sleep, what was tried, goal).
- Region-specific chains, e.g. back pain spreading to the leg → what is felt in the leg, leg vs back, cough, walking tolerance; thumb-side wrist pain → thumb-in-fist movement; knee swelling → how fast; headache → character, aura, duration, days of pain relief.
- Some answers raise a **safety flag** (`urgent`: seek care now, 15/112; `soon`: see a doctor within a day or two): e.g. bladder/bowel changes with back pain, a swollen warm calf, thunderclap headache, a limb out of shape after injury, new weakness. Flags show live in the check-in, on review and after saving; an urgent flag withholds the possible-conditions list and routing moves to a GP with "soon" timing.
- Possible conditions use the richer answers (23 new entries, e.g. disc-related pain, spinal stenosis, De Quervain's, trigger finger, ACL injury, Morton's neuroma, gout, cluster headache, medication-overuse headache, gallstones), each with a "listed because" reason built from the user's own answers. Still unranked, labelled "not a diagnosis" (decision 002).
- Prototype wording: needs clinical review.

## Addendum — personalised questions (no cap)

- Questions now use what SIGNAL already knows (`Person`): earlier entries for the same area ("You recorded ache in your lower back 4 days ago (6/10). Is this the same problem?" → how it compares, how often it came back, triggers, what helped last time), conditions the person added for that area (same place? rehab finished? weaker since?), wearables (shorter sleep → why; steps down → because of this?; strain pattern → do you feel unwell?), age group and sex (cycle link, pregnancy → bleeding/one-sided pain flag, testicle pain flag, thinning bones over 50, scalp/jaw signs with a new headache over 50).
- Age group and sex are asked once inside the check-in if unknown and saved to the profile (also editable in Settings).
- New final step **"A few more, just for you"** built from strength, impact and trend: positions that ease severe pain, what it stops you doing → days off work → can work be adapted, what made it worse and how fast, what is helping, earlier episodes and what a professional said, mood/worry when it lasts over 6 weeks, and the person's own concerns and expectations for an appointment.
- New possible conditions: inguinal hernia, meralgia paraesthetica. More flags (urgent: arm pain with exertion, possible ectopic pregnancy, sudden testicle pain, giant cell arteritis signs; soon: biceps rupture, thinning bones, rapidly worsening).
