-- A genre and a 1–5 star rating on each book, for the In Depth stats.
-- Both are optional: existing books keep working and show as "No genre" / "Not rated".

alter table public.books
  add column genre text check (char_length(trim(genre)) between 1 and 40),
  add column rating smallint check (rating between 1 and 5);
