# SIGNAL — Conditra Hacks · Master Product & Development Brief

> Single source of truth for the project. All developers and AI agents read this before implementing anything.

## 1. Project overview

- **Project name:** SIGNAL (working name)
- **Industry:** Digital Health, Longevity, Preventive Healthcare & AI
- **Tagline:** Understand your body today. Protect your health tomorrow.
- **Mission:** Make preventive healthcare more accessible, intuitive and continuous by helping individuals understand how their physical health evolves throughout their lives.

SIGNAL is an AI-powered longevity platform that transforms an interactive human body map into a living, personalized health record. It connects physical discomfort, recurring symptoms, daily functioning, lifestyle observations and preventive healthcare into one continuous experience.

It does not replace medical professionals: it bridges everyday life and professional healthcare.

## 2. The problem

Healthcare is predominantly reactive.

- People forget when symptoms first appeared.
- Individuals struggle to recognize recurring health concerns.
- Symptoms are documented inconsistently or not at all.
- Online medical searches generate unnecessary anxiety.
- Professionals have limited visibility between appointments.
- Preventive recommendations are frequently overlooked.
- Symptom checkers focus on isolated interactions, not long-term health.

Most people have no structured record of how their physical health has evolved.

## 3. Our solution

Users select a body region, answer a short questionnaire and create a health observation. SIGNAL organizes this into a longitudinal record, provides trustworthy educational resources, identifies descriptive patterns and schedules follow-ups.

**Product loop:** Observe → Document → Understand → Follow up → Take appropriate action

## 4. Connection to longevity (healthspan)

1. **Health awareness** — clearer understanding of how health changes over time.
2. **Preventive engagement** — complete preventive actions, seek attention for persistent concerns.
3. **Functional health** — self-reported mobility, sleep, energy, everyday activities.
4. **Continuity of care** — structured information between appointments.

SIGNAL must not claim to extend lifespan, prevent specific diseases or calculate biological age.

## 5. Core features

### A — Interactive Human Body Map (central interface)
- Anatomically recognizable illustration, front and back views, selectable regions.
- Desktop + mobile responsive; markers for previous observations.
- Distinction between active, improving and resolved observations.
- Accessible text-based alternative to the map.
- Regions: head, neck, shoulders, arms, elbows, wrists & hands, chest, abdomen, upper back, lower back, hips, thighs, knees, calves, ankles, feet.
- Selecting a region opens a contextual panel: history + "add observation".
- Colors = user-reported progression, never severity or medical risk.

### B — Intelligent Health Check-In
Short adaptive questionnaire: what, onset, intensity 0–10, constant/occasional, happened before, routine changes, daily interference, improving/unchanged/worsening, already discussed with a professional. Stored as a structured observation. MVP: predefined logic. Potentially urgent symptoms are never routed to a delayed follow-up; emergency guidance always accessible.

### C — AI Health Intelligence
Summarizes observations, recurring symptoms, period comparisons, intensity/frequency changes, functional impact, missing info, questions for professionals, trusted resources.

Must never: diagnose, invent probabilities, prescribe, claim causation, say care is unnecessary, invent references, predict life expectancy, produce biological age / risk scores.

### D — Longitudinal Health Memory (core differentiator)
Chronological view, filter by region, recurring symptoms, period comparison, discomfort trends, consultations, resolve, notes, past follow-ups. Weekly / monthly / yearly views.

### E — Intelligent Follow-Up System
"You recorded knee discomfort three days ago. How are you feeling today?" → Resolved / Improved / Unchanged / Worsened + intensity + functioning. Each follow-up joins the observation's history. MVP: simulated notifications. Timing must never imply waiting is medically safe.

### F — Functional Health Dashboard
Mobility, energy, sleep, daily activity, comfort, everyday tasks, preventive engagement. No aggregated longevity score: transparent individual indicators. Demo data labeled fictional.

### G — Preventive Care Companion
Reminders, user-recorded screenings, calendar, completed actions, trusted resources. MVP: fictional schedule, no autonomous recommendations.

### H — Professional Consultation Report
Regions, first observation date, frequency, discomfort changes, functional impact, notes, follow-ups, consultations, questions. Patient-reported vs professional findings clearly separated. Printable / PDF.

## 6. Demo persona — Alex
Fictional 45-year-old office worker with recurring lower-back discomfort: records observations, follow-ups, sees the pattern, generates a report, shares it in consultation, keeps documenting.

## 7. Positioning
Differentiation = integration of body map + persistent history + descriptive AI + functional monitoring + follow-up + preventive care + consultation summaries. No claim that individual features are unprecedented.

## 8. Target market
First segment: adults 30–65 with recurring physical discomfort who want to keep mobility and functional health. Later: prevention/longevity clinics, insurers, mutuals, care networks, employer wellness.

## 9. Business model (hypothesis)
- **Free:** body map, observations, history, essential follow-ups, safety info.
- **Plus — €4.99/month:** advanced visualization, summaries, reports.
- **Organizations — €2/member/month:** aggregated, privacy-preserving engagement only.
Safety guidance never paywalled. Employers never see individual records. Never sell health data.

## 10. Design direction
Calm, human, scientifically credible. Off-white background, deep navy type, muted teal/sage accents, soft amber for attention, generous whitespace, subtle shadows, restrained animation, high contrast.
Avoid: heavy gradients, chatbot UI, futuristic medical graphics, card overload, clutter, fear-inducing language, unvalidated scores.

**Navigation:** Overview · Body Map · Health Timeline · Follow-Ups · Preventive Care · Reports · Settings

## 11. Technical architecture
Lovable · React + TypeScript · Tailwind · SVG body map · Supabase (auth + DB + Edge Functions) · LLM API (server-side) · GitHub · Codex / Claude Code.
One shared repo; feature branches; only tested changes merged into `main`.

## 12. Database
- `profiles` (id, display_name, created_at, preferences)
- `body_regions` (id, name, side, body_view, category)
- `health_observations` (id, user_id, body_region_id, description, onset_date, reported_intensity, frequency, functional_impact, status, created_at, updated_at)
- `follow_ups` (id, observation_id, user_id, scheduled_at, completed_at, reported_intensity, progression, notes, status)
- `functional_checkins` (id, user_id, mobility_rating, energy_rating, sleep_quality, daily_functioning, created_at)
- `preventive_actions` (id, user_id, title, description, source, scheduled_date, status)
- `health_summaries` (id, user_id, summary_text, observation_references, generated_at)

RLS on all user-owned tables. API keys server-side only. Never commit credentials. Synthetic data only.

## 13. Safety, privacy, regulation
Communicate AI limits; never substitute for professional assessment; trustworthy sources; professionally reviewed emergency pathways before real use; data minimization; delete/export; access control. Commercial version would need GDPR, French HDS and EU MDR review. Hackathon = proof of concept.

## 14. Team
1. **Product Lead & Integration** — vision, repo, architecture, contracts, safety, pitch.
2. **Frontend & Body Map** — SVG map, views, selection, questionnaire, responsive.
3. **Backend & AI** — Supabase, schema, storage, AI summaries, security.
4. **Longevity Experience & Follow-Ups** — timeline, check-ins, dashboard, follow-ups, report.

## 15. MVP priorities
- **P0:** body map · create observation · persistent history · follow-up · basic AI summary · safety boundaries · polished end-to-end demo.
- **P1:** functional dashboard · charts · consultation report · preventive calendar · front/back views.
- **P2:** animations · extra anatomy · multilingual · dark mode · report customization.
- **Not today:** wearables, hospital integrations, diagnosis, medication, biological age, disease prediction, subscriptions, real patients, 3D.

## 16. Demo scenario (90 s – 2 min)
Dashboard with fictional history → body map → lower back → questionnaire → timeline → AI summary → simulated follow-up → dashboard change → consultation report → long-term vision.

## 17. Success metrics
Observation completion, follow-up completion, retention, preventive engagement, perceived usefulness, report usefulness for professionals, AI summary accuracy, safety failures. Engagement ≠ clinical outcomes.

## 18. Long-term vision
Lifelong personal health memory: validated wearables, EHR connections, professional collaboration, verified preventive pathways, multilingual, clinically reviewed decision support (subject to regulation).

## 19. Pitch
Traditional healthcare is episodic. Our lives are continuous. SIGNAL bridges that gap. We are not replacing doctors — we create continuity between individuals and healthcare professionals. Longevity is about living healthier for longer.

## 20. Mandatory rules for developers and AI agents
1. Understand the feature's role in the user journey.
2. Inspect the existing repo and architecture first.
3. Reuse shared components and data structures.
4. Don't modify unrelated files.
5. Keep naming and styling consistent.
6. Never introduce unsupported medical claims.
7. Test normal behavior, errors and edge cases.
8. Ensure mobile and desktop compatibility.
9. Document important architectural decisions.
10. Communicate integration requirements to the team.

No unnecessary dependencies. Never claim a feature works unless tested. One unified product, not four prototypes.

*Built by Conditra Hacks.*
