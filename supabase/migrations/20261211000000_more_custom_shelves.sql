-- Up to three bookcases of your own instead of one. The first keeps its existing name column and
-- book status ('custom'); the second and third get their own.
-- Adding enum values can't share a transaction with using them, and nothing here uses them.

alter type public.book_status add value if not exists 'custom2';
alter type public.book_status add value if not exists 'custom3';

alter table public.libraries
  add column custom_shelf_name_2 text check (char_length(trim(custom_shelf_name_2)) between 1 and 20),
  add column custom_shelf_name_3 text check (char_length(trim(custom_shelf_name_3)) between 1 and 20);
