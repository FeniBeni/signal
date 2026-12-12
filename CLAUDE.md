# Agent rules — SIGNAL

Read `docs/BRIEF.md` before any change; it is the single source of truth.

- Stack: React + TypeScript + Tailwind, SVG body map, Supabase, LLM API server-side only.
- Never add medical claims, diagnoses, risk scores or biological age.
- Synthetic data only; label demo data as fictional.
- No secrets in the repo; keys live in `.env` / Supabase secrets.
- Work on a feature branch; merge to `main` only when tested.
- Append each meaningful step to `docs/PROGRESS.md` (date, who, what).
