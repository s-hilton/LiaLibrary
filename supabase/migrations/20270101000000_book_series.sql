-- Which series a book is in and its place there, so bookcases sorted by author keep each series
-- together and in order (lib/queries.ts arrangeBooks, lib/series.ts).
--   series: the series' name, e.g. "A Court of Thorns and Roses"; null when it's in none (or not known).
--   series_position: its number in the series (1, 2, 2.5…); null when the catalogue gives none.
--   series_checked_at: when the series was last looked up (lib/seriesFinder.ts), or set by hand or by
--     an import, so the background lookup leaves it alone. Null: not looked up yet.

alter table public.books
  add column series text check (series is null or char_length(trim(series)) between 1 and 200),
  add column series_position numeric(6, 2) check (series_position is null or series_position >= 0),
  add column series_checked_at timestamptz;
