-- An optional edition or version for a book ("Special edition", "Signed", "Audiobook"). Two copies
-- of a book can share a bookcase only if their editions differ; otherwise the app merges them.

alter table public.books add column edition text check (char_length(trim(edition)) between 1 and 60);
