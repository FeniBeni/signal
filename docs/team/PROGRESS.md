# Progress log

| Date | Who | What |
|---|---|---|
| 2026-12-12 | Claude Code (Dastan) | Repo initialised: brief, README, agent rules, .gitignore |
| 2026-12-12 | Claude Code (Dastan) | Member 2 = Dastan (frontend, body map, assistant), branch feat/frontend-design |
| 2026-12-12 | Claude Code (Dastan) | Repo reorganised into docs/ app/ supabase/ design/ scripts/ with READMEs |
| 2026-12-12 | Claude Code (Walker) | Full MVP in app/ on feat/mvp-walker: body map, check-in with urgent-symptom screen, timeline, follow-ups + simulated time, functional dashboard, preventive care, printable report, settings; fictional demo data |
| 2026-12-12 | Claude Code (Walker) | supabase/migrations/0001_init.sql (schema + RLS) and supabase/functions/summarize scaffold; decision 001 |
| 2026-12-12 | Claude Code (Walker) | Decision: Dastan's body map supersedes ours; swap contract and list of screens to keep in docs/team/INTEGRATION.md |
| 2026-12-12 | Claude Code (Walker) | Decision: feat/mvp-walker build is the base version of the app (supersedes earlier note); INTEGRATION.md updated |
| 2026-12-12 | Claude Code (Walker) | Body map made the centrepiece: large front+back hero on Overview, full-height map on Body Map page (BodyMapExplorer) |
| 2026-12-12 | Claude Code (Walker) | After saving an observation: "Who you could talk to" card suggesting a type of professional (GP, physio, podiatrist…) from region/sensation/impact; prototype rules in app/src/lib/routing.ts, need clinical review |
| 2026-12-12 | Claude Code (Walker) | Adaptive region-specific questions, optional functional self-checks (CDC chair stand etc.) with instructions and tracking, and an unranked "possible conditions to discuss" list with NHS links; decision 002, migration 0002, CLAUDE.md rule updated |
| 2026-12-12 | Claude Code (Walker) | Clinical white redesign (cool white surfaces, hairlines, teal accent) and interactive 3D body (three.js, drag to rotate, click to select, view presets; lazy-loaded, 2D fallback without WebGL) |
| 2026-12-12 | Claude Code (Walker) | Nearby practitioners under "who to talk to" with demo in-app booking (fictional practitioners, labelled), appointments in Preventive Care/Overview, real Doctolib search link per specialty and city; city in Settings |
| 2026-12-12 | Claude Code (Walker) | Follow-ups now automatic: a recovery plan per observation (strain, injury, overuse, nerve, headache, abdominal, skin, recurring) with check-ins at worst point / easing / settled / safety review, course-aware feedback; app/src/lib/recovery.ts; storage key bumped to v2 |
| 2026-12-12 | Claude Code (Walker) | « Sauge organique » visual style applied to the existing pages (palette, 22px cards, no gradients, sage logo); Élias companion integrated bottom-right; fixed mobile horizontal overflow on grid pages; decision 003 |
| 2026-12-12 | Claude Code (Walker) | Risk & prevention page (cited recurrence figures + prevention for user-added conditions) and symptoms / general self-care / when to see someone on each possible condition; decision 004; CLAUDE.md rule updated |
| 2026-12-12 | Claude Code (Walker) | Élias chat resets when it is closed (button, Escape, tapping Élias) or when the user leaves the current screen; late replies are dropped |
- 12/12 — GLB male/female body models integrated into the body map (decision 005); Élias 'Ask about this region' bridge.
- 12/12 — 3D body tinted by status (worsening/active/improving/resolved) with a colour key; demo lower back marked worsening; store key v5.
- 12/12 — 3D body: removed colour key and resolved tint/labels.
- 12/12 — Check-in questions branch on earlier answers, raise urgent/soon safety flags, and refine possible conditions (decision 006).
- 12/12 — Wearables page: 11 measurements, 30d–6m graphs vs personal baseline, irregularity detection and alerts with possible causes to discuss (decision 007).
- 12/12 — Check-in personalised from history, past injuries, wearables, age/sex; new final step from strength/impact/trend; no question cap (decision 006 addendum).
- 12/12 — Health check-in reminders, at least 2 a week (Overview banner, bell, toast, optional browser notification; days in Settings) — decision 008.
- 12/12 — Reminders now adaptive: weekly baseline, every 2 days while something is watched, quick event questions from wearable alerts (decision 008 update). Page text trimmed.
- 12/12 — Check-in questions shown one at a time; each answer decides the next (no fixed count); demo Skip fills a random answer.
