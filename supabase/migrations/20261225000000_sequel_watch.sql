-- "More to come": for a book you've read whose next book isn't announced yet, the app keeps an eye out
-- and shows the next book in Discover once a catalogue lists it.
--   sequel_awaited_at: when you asked to be told (null: not watching).
--   sequel_checked_at: when the catalogues were last asked.
--   sequel_found: the next book once found: {"title", "author", "released", "cover", "series", "position", "key"}.

alter table public.books
  add column sequel_awaited_at timestamptz,
  add column sequel_checked_at timestamptz,
  add column sequel_found jsonb check (sequel_found is null or jsonb_typeof(sequel_found) = 'object');
