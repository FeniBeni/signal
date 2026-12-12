-- Adaptive question answers and self-check results (decision 002).
alter table public.health_observations
  add column if not exists details jsonb not null default '{}'::jsonb,
  add column if not exists self_tests jsonb not null default '[]'::jsonb;

alter table public.follow_ups
  add column if not exists self_tests jsonb not null default '[]'::jsonb;
