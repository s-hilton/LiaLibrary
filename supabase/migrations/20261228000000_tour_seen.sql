-- When the reader finished (or skipped) the walkthrough of their library. A new library starts
-- without one, so the walkthrough plays the first time its owner walks in; libraries that already
-- exist are marked as seen, so readers who know their way round aren't shown it.

alter table public.libraries add column if not exists tour_seen_at timestamptz;

update public.libraries set tour_seen_at = now() where tour_seen_at is null;
