# 002 — Possible conditions, professional routing and self-checks

## Context
After saving an observation, users want to know what it might be, who to see and what they can check themselves. The brief forbids definitive diagnoses, probabilities and unvalidated scores. A commercial version would also fall under EU medical device rules.

## Decision (Walker, product)
- **Adaptive questions** (`app/src/lib/questions.ts`): region-specific follow-up questions that appear based on the sensation and on earlier answers (for example "which leg?" only if pain spreads down the leg). Stored as `details` on the observation.
- **Possible conditions** (`app/src/lib/conditions.ts`): at most 4 common conditions sometimes linked to what was recorded, **unranked, no likelihoods**, each with a plain description, the reason it is listed, and a link to NHS information. Labelled "not a diagnosis". Withheld for chest symptoms. The urgent-symptom screen still runs first, and urgent answers never reach this step.
- **Who to talk to** (`app/src/lib/routing.ts`): a type of professional (GP, physiotherapist, podiatrist, pharmacist…) with timing guidance, following the French care pathway.
- **Self-checks** (`app/src/lib/selftests.ts`): optional, well-known *function* tests (30-second chair stand from CDC STEADI, single-leg balance, heel raises, forward bend, reach tests, hand open/close) with step-by-step instructions and safety notes. Not offered for chest, abdomen or head, with strong or worsening discomfort, or after an injury or instability (for balance tests). Results are compared only with the user's own previous results, never with norms, and can be repeated at follow-ups.

## Consequences
- Moves SIGNAL closer to a symptom checker. Pitch it as "helps you prepare for the conversation with a professional", not "tells you what you have".
- All rule sets are prototypes and **must be reviewed by clinicians** before real-world use.
- Supabase: `health_observations.details jsonb`, `health_observations.self_tests jsonb`, `follow_ups.self_tests jsonb` (migration 0002).

## Addendum — nearby practitioners and booking
- `app/src/lib/providers.ts` lists **fictional** practitioners with simulated availability; the in-app booking is a demo and is labelled as such.
- Real booking needs a partner integration (e.g. Doctolib's partner programme). Until then, each list links to Doctolib's public search for the same specialty and city (Google Maps for pharmacies and occupational health).
- We don't show real practitioners' names next to a booking that can't actually book.

## Addendum — automatic follow-up plans
- Users no longer choose reminder dates. `app/src/lib/recovery.ts` picks a typical course from what was recorded (region, sensation, onset, injury, triggers, recurrence, intensity) and schedules check-ins at its milestones: usually at its worst, usually easing, often settled, and a "see a professional if not improving by" safety net. Strong or worsening discomfort brings the safety net forward.
- Follow-up answers are compared with the expected course ("easing more slowly than usual, consider booking"). Resolving cancels remaining check-ins, and worsening adds a check-in within 2 days.
- Timeframes are general patterns (public health guidance level), shown with "usually/often" and a disclaimer; clinical review needed.
