-- When you started reading a book: set by the app the day a book goes onto Currently Reading,
-- left blank for imported books. With finished_on it gives how long a book took to read and
-- which books you were reading on any day (the In Depth stats).
alter table public.books
  add column if not exists started_on date;
