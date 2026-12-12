# Agent rules — SIGNAL

Read `docs/product/BRIEF.md` before any change; it is the single source of truth.

## Repo organisation (mandatory)
- Every file goes in its folder: code `app/`, DB `supabase/`, design `design/`, docs `docs/{product,decisions,team}`, tools `scripts/`. Nothing loose at root except README, CLAUDE.md, config files.
- New folder → add a short README.md saying what it holds; update the root README table.
- Architecture decision → `docs/decisions/NNN-title.md`.
- Each meaningful step → one line in `docs/team/PROGRESS.md`.

## Product rules
- Stack: React + TypeScript + Tailwind, body map, Supabase, LLM API server-side only.
- Never add definitive diagnoses, probabilities, risk scores or biological age. Exception (decision 002): a curated, unranked list of *possible conditions to discuss* may be shown, always labelled "not a diagnosis", linked to a trusted source, paired with "who to talk to", and never for chest symptoms or urgent flags. The AI summary stays descriptive only. Decision 004: the Risk & prevention page may show published recurrence figures, each with its source, framed as findings about groups of people (never a personal risk score), for conditions the user adds; possible-condition cards may list typical symptoms and general self-care (no named medicines or doses).
- Synthetic data only; label demo data as fictional.
- No secrets in the repo.
- Work on a feature branch; merge to `main` only when tested.
