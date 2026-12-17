-- Reading progress as time, for audiobooks or anyone who'd rather go by the clock: either the time
-- left to go or the time already read/listened, in minutes, and optionally how long the whole book is.
alter table public.books
  add column if not exists progress_minutes integer check (progress_minutes >= 0),
  add column if not exists progress_time_kind text check (progress_time_kind in ('left', 'elapsed')),
  add column if not exists total_minutes integer check (total_minutes > 0);
