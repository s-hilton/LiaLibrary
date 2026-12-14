-- shareable_cover() (20261224000000_community_books.sql) with a fixed search path, as the database
-- advisor asks of every function. It only uses built-in operators, so an empty path is enough.
alter function public.shareable_cover(text) set search_path = '';
