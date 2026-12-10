-- A genre and a star rating on each book, for the In Depth stats.
-- Ratings go from half a star to five, in half-star steps (0.5, 1, 1.5 … 5).
-- Both are optional: existing books keep working and show as "No genre" / "Not rated".

alter table public.books
  add column genre text check (char_length(trim(genre)) between 1 and 40),
  add column rating numeric(2, 1) check (rating between 0.5 and 5 and rating * 2 = round(rating * 2));
