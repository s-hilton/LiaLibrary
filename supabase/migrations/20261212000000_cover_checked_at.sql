-- When the app last looked for a book's cover and found none, so it tries again now and then
-- rather than every time the library opens. Null: not looked for yet.

alter table public.books add column cover_checked_at timestamptz;
