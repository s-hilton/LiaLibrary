-- A shared memory of book covers, so the app gets better with every library.
--
-- Whenever any reader's book gets a cover from a catalogue (Open Library or Google Books), it is
-- remembered here under the book's Goodreads ID and under its title and author. When someone imports
-- from Goodreads, every book already remembered gets its cover at once, without asking the catalogues.
--
-- Readers never see or touch this table directly: covers are learned by a trigger on books, and read
-- through cached_covers(), which only answers "what's the cover for these books?".

create table public.cover_cache (
  key text primary key,
  cover_url text not null check (cover_url ~ '^https://(covers\.openlibrary\.org|books\.google\.com|books\.googleusercontent\.com)/'),
  created_at timestamptz not null default now()
);

alter table public.cover_cache enable row level security;
-- No policies: only the functions below (which run as the table's owner) can read or write it.

/** The same book's key whatever the series note or subtitle: "Chosen: A Novel (Misfits Book 2)" by "K.C. Kean" → "title:chosen|kckean". */
create or replace function public.cover_title_key(title text, author text) returns text
language sql immutable as $$
  select 'title:' ||
    regexp_replace(lower(replace(
      split_part(regexp_replace(coalesce(title, ''), '\s*[\(\[][^\(\)\[\]]*[\)\]]\s*$', ''), ': ', 1),
    '&', ' and ')), '[^a-z0-9]', '', 'g')
    || '|' ||
    regexp_replace(lower(coalesce(author, '')), '[^a-z0-9]', '', 'g')
$$;

create or replace function public.cover_goodreads_key(source_key text) returns text
language sql immutable as $$
  select case when source_key ~ '^goodreads:[0-9]+$' then source_key end
$$;

-- Learn a cover whenever a book gets one. The first cover found for a book is kept.
create or replace function public.learn_cover() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.cover_url ~ '^https://(covers\.openlibrary\.org|books\.google\.com|books\.googleusercontent\.com)/' then
    insert into public.cover_cache (key, cover_url)
    select k, new.cover_url
    from unnest(array[public.cover_goodreads_key(new.source_key), public.cover_title_key(new.title, new.author)]) as k
    where k is not null and k !~ '^title:\|' and k !~ '^title:[^|]*\|$'
    on conflict (key) do nothing;
  end if;
  return new;
end;
$$;

create trigger books_learn_cover
  after insert or update of cover_url on public.books
  for each row when (new.cover_url is not null)
  execute function public.learn_cover();

-- Covers for many books at once, in the order asked: by Goodreads ID first, then by title and author.
-- `books` is a JSON array of {"source_key", "title", "author"}; null where nothing is remembered.
create or replace function public.cached_covers(books jsonb) returns table (i int, cover_url text)
language sql stable security definer set search_path = public as $$
  select b.i::int, coalesce(g.cover_url, t.cover_url)
  from jsonb_array_elements(case when jsonb_array_length(books) <= 5000 then books else '[]'::jsonb end)
    with ordinality as b(item, i)
  left join public.cover_cache g on g.key = public.cover_goodreads_key(b.item->>'source_key')
  left join public.cover_cache t on t.key = public.cover_title_key(b.item->>'title', b.item->>'author')
$$;

revoke all on function public.cached_covers(jsonb) from public, anon;
grant execute on function public.cached_covers(jsonb) to authenticated;
revoke all on function public.learn_cover() from public, anon, authenticated;

-- Start with every cover already found in anyone's library.
insert into public.cover_cache (key, cover_url)
select k, cover_url
from (
  select distinct on (k) k, cover_url
  from public.books,
    unnest(array[public.cover_goodreads_key(source_key), public.cover_title_key(title, author)]) as k
  where cover_url ~ '^https://(covers\.openlibrary\.org|books\.google\.com|books\.googleusercontent\.com)/'
    and k is not null and k !~ '^title:\|' and k !~ '^title:[^|]*\|$'
  order by k, created_at
) seed
on conflict (key) do nothing;
