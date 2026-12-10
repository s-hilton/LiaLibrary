-- Where a book's spice level came from, so filled-in levels can be credited and told apart from yours:
-- 'readark' (Readark's ratings), 'ai' (an AI estimate from what's said online), or null (you set it).
-- spice_checked_at: when the app last looked for one and found nothing, so it doesn't ask every visit.

alter table public.books
  add column spice_source text check (spice_source in ('readark', 'ai')),
  add column spice_checked_at timestamptz;
