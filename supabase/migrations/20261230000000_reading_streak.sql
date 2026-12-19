-- The reading streak on the front of the podium: how many days in a row the reader has logged
-- progress on a book they're currently reading, and the last day they did, by their own
-- calendar. A streak whose last day is older than yesterday has lapsed and shows as 0.
alter table public.libraries
  add column if not exists streak_count integer not null default 0 check (streak_count >= 0),
  add column if not exists streak_day date;
