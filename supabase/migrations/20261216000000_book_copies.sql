-- More than one copy of a book: how many (optional) and links for the copies (shop pages, photos…).

alter table public.books
  add column multiple_copies boolean not null default false,
  add column copy_count smallint check (copy_count between 2 and 999),
  add column copy_links text[] not null default '{}' check (cardinality(copy_links) <= 20);
