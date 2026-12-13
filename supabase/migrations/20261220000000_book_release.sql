-- When a book was (or will be) released, and the "it's out now!" notice for books you shelved before
-- their release day.
--   release_date: '2027', '2027-03' or '2027-03-04', as precisely as it's known.
--   release_manual: you typed the date yourself, so the background lookup leaves it alone.
--   release_checked_at: when the date was last looked up (also set when none was found).
--   release_noticed_at: when the app first saw a book you were waiting for come out. The bubble in the
--     podium room, and the glow on the shelf, last a week from then.
--   release_popped: you popped that bubble, so the notice is over early.

alter table public.books
  add column release_date text check (release_date ~ '^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$'),
  add column release_manual boolean not null default false,
  add column release_checked_at timestamptz,
  add column release_noticed_at timestamptz,
  add column release_popped boolean not null default false;
