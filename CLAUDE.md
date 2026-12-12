# Agent rules — SIGNAL

Read `docs/product/BRIEF.md` before any change; it is the single source of truth.

## Repo organisation (mandatory)
- Every file goes in its folder: code `app/`, DB `supabase/`, design `design/`, docs `docs/{product,decisions,team}`, tools `scripts/`. Nothing loose at root except README, CLAUDE.md, config files.
- New folder → add a short README.md saying what it holds; update the root README table.
- Architecture decision → `docs/decisions/NNN-title.md`.
- Each meaningful step → one line in `docs/team/PROGRESS.md`.

## Product rules
- Stack: React + TypeScript + Tailwind, body map, Supabase, LLM API server-side only.
- Never add medical claims, diagnoses, risk scores or biological age.
- Synthetic data only; label demo data as fictional.
- No secrets in the repo.
- Work on a feature branch; merge to `main` only when tested.
