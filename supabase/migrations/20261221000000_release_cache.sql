-- A shared memory of release dates, like the one for covers (20261218000000_cover_cache.sql): a date
-- any library's lookup finds is remembered under the book's Goodreads ID and its title and author, so
-- every other library with that book gets it at once, without asking the catalogues.
--
-- Only dates the lookup found are learned, never ones typed by hand. A more exact date replaces a
-- vaguer one ('2027' → '2027-03-04'), and a newer exact date replaces an older one (a release day that
-- moved). Readers never touch the table: dates are learned by a trigger on books and read through
-- cached_releases().

create table public.release_cache (
  key text primary key,
  release_date text not null check (release_date ~ '^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$'),
  updated_at timestamptz not null default now()
);

alter table public.release_cache enable row level security;
-- No policies: only the functions below (which run as the table's owner) can read or write it.

create or replace function public.learn_release() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.release_date is not null and not new.release_manual then
    insert into public.release_cache as c (key, release_date)
    select k, new.release_date
    from unnest(array[public.cover_goodreads_key(new.source_key), public.cover_title_key(new.title, new.author)]) as k
    where k is not null and k !~ '^title:\|' and k !~ '^title:[^|]*\|$'
    on conflict (key) do update
      set release_date = excluded.release_date, updated_at = now()
      where length(excluded.release_date) > length(c.release_date)
         or (length(excluded.release_date) = 10 and excluded.release_date <> c.release_date);
  end if;
  return new;
end;
$$;

create trigger books_learn_release
  after insert or update of release_date on public.books
  for each row when (new.release_date is not null)
  execute function public.learn_release();

-- Release dates for many books at once, in the order asked: by Goodreads ID first, then by title and
-- author. `books` is a JSON array of {"source_key", "title", "author"}; null where nothing is remembered.
create or replace function public.cached_releases(books jsonb) returns table (i int, release_date text)
language sql stable security definer set search_path = public as $$
  select b.i::int, coalesce(g.release_date, t.release_date)
  from jsonb_array_elements(case when jsonb_array_length(books) <= 5000 then books else '[]'::jsonb end)
    with ordinality as b(item, i)
  left join public.release_cache g on g.key = public.cover_goodreads_key(b.item->>'source_key')
  left join public.release_cache t on t.key = public.cover_title_key(b.item->>'title', b.item->>'author')
$$;

revoke all on function public.cached_releases(jsonb) from public, anon;
grant execute on function public.cached_releases(jsonb) to authenticated;
revoke all on function public.learn_release() from public, anon, authenticated;

-- Start with every date already found in anyone's library (the most exact one for each book).
insert into public.release_cache (key, release_date)
select k, release_date
from (
  select distinct on (k) k, release_date
  from public.books,
    unnest(array[public.cover_goodreads_key(source_key), public.cover_title_key(title, author)]) as k
  where release_date is not null and not release_manual
    and k is not null and k !~ '^title:\|' and k !~ '^title:[^|]*\|$'
  order by k, length(release_date) desc, created_at
) seed
on conflict (key) do nothing;
