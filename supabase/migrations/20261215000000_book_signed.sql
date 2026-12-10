-- A signed copy, and (optionally) where it was signed: "Book signing at Waterstones", "YALC 2026".

alter table public.books
  add column signed boolean not null default false,
  add column signed_where text check (char_length(signed_where) <= 120);
