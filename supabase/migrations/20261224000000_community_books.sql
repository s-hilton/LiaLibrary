-- Books the catalogues can't find, added by readers themselves, so the next reader can find them.
--
-- 1. book-covers: a public storage bucket for covers people add themselves (a picture they chose, or
--    one fetched from a link by the save-cover edge function). Each person uploads into a folder named
--    after their user id; anyone can look at a cover, as with the catalogues' covers. Covers stay when
--    the account that added them is deleted, since other libraries may show them too.
-- 2. community_books: a book's public details (title, author, cover, pages, genre, release date) as a
--    reader added it by hand. Never anyone's shelves, ratings, spice, tags or notes, and never who added
--    it. Learned by a trigger on books; searched through search_community_books(). The first reader to
--    add a book keeps it up to date with their own edits; others only fill in what's missing.
-- 3. The shared memory of covers (20261218000000_cover_cache.sql) also learns covers added this way,
--    so every library with that book gets the cover.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('book-covers', 'book-covers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

-- Public bucket: covers are read through their public links, so there's no read policy (which would
-- also let anyone list the files).
create policy "Own book covers: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'book-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Own book covers: delete" on storage.objects for delete to authenticated
  using (bucket_id = 'book-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);

/** Covers that are safe to share with every library: the catalogues' and the ones stored in book-covers. */
create or replace function public.shareable_cover(url text) returns boolean
language sql immutable as $$
  select coalesce(url ~ '^https://(covers\.openlibrary\.org|books\.google\.com|books\.googleusercontent\.com)/'
    or url ~ '^https://yrcbrfupbitviarjlwtx\.supabase\.co/storage/v1/object/public/book-covers/[0-9a-f-]+/[A-Za-z0-9._-]+$', false)
$$;

alter table public.cover_cache drop constraint if exists cover_cache_cover_url_check;
alter table public.cover_cache add constraint cover_cache_cover_url_check check (public.shareable_cover(cover_url));

create or replace function public.learn_cover() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.shareable_cover(new.cover_url) then
    insert into public.cover_cache (key, cover_url)
    select k, new.cover_url
    from unnest(array[public.cover_goodreads_key(new.source_key), public.cover_title_key(new.title, new.author)]) as k
    where k is not null and k !~ '^title:\|' and k !~ '^title:[^|]*\|$'
    on conflict (key) do nothing;
  end if;
  return new;
end;
$$;

create table public.community_books (
  -- cover_title_key(title, author): one entry per book whatever its subtitle or series note.
  key text primary key,
  title text not null check (length(title) between 1 and 300),
  author text not null check (length(author) between 1 and 200),
  cover_url text check (cover_url is null or public.shareable_cover(cover_url)),
  total_pages int check (total_pages > 0),
  genre text,
  release_date text check (release_date ~ '^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$'),
  -- Whose edits keep it up to date. Never returned to anyone.
  added_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.community_books enable row level security;
-- No policies: only the functions below (which run as the table's owner) can read or write it.

-- Learn a book whenever a reader adds or edits one by hand (no catalogue's key) with a title and author.
create or replace function public.learn_community_book() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  k text := public.cover_title_key(new.title, new.author);
  cover text := case when public.shareable_cover(new.cover_url) then new.cover_url end;
begin
  if new.source_key is not null and new.source_key !~ '^lore:' then return new; end if;
  if k ~ '^title:\|' or k ~ '^title:[^|]*\|$' then return new; end if;
  insert into public.community_books as c (key, title, author, cover_url, total_pages, genre, release_date, added_by)
  values (k, left(trim(new.title), 300), left(trim(new.author), 200), cover, new.total_pages, new.genre, new.release_date, new.user_id)
  on conflict (key) do update set
    -- The first reader's own edits change it; anyone else only fills in what's missing.
    title = case when c.added_by = new.user_id then excluded.title else c.title end,
    author = case when c.added_by = new.user_id then excluded.author else c.author end,
    cover_url = case when c.added_by = new.user_id then coalesce(excluded.cover_url, c.cover_url) else coalesce(c.cover_url, excluded.cover_url) end,
    total_pages = case when c.added_by = new.user_id then coalesce(excluded.total_pages, c.total_pages) else coalesce(c.total_pages, excluded.total_pages) end,
    genre = case when c.added_by = new.user_id then coalesce(excluded.genre, c.genre) else coalesce(c.genre, excluded.genre) end,
    release_date = case when c.added_by = new.user_id then coalesce(excluded.release_date, c.release_date) else coalesce(c.release_date, excluded.release_date) end,
    added_by = coalesce(c.added_by, new.user_id),
    updated_at = now();
  return new;
end;
$$;

create trigger books_learn_community_book
  after insert or update of title, author, cover_url, total_pages, genre, release_date on public.books
  for each row when (new.source_key is null or new.source_key ~ '^lore:')
  execute function public.learn_community_book();

-- Readers' books matching every word typed (in the title or the author), best matches first.
create or replace function public.search_community_books(q text)
returns table (key text, title text, author text, cover_url text, total_pages int, genre text, release_date text)
language sql stable security definer set search_path = public as $$
  with words as (
    select array_agg(w) as ws
    from unnest(regexp_split_to_array(lower(trim(coalesce(q, ''))), '\s+')) as w
    where w <> ''
  )
  select c.key, c.title, c.author, c.cover_url, c.total_pages, c.genre, c.release_date
  from public.community_books c, words
  where length(trim(coalesce(q, ''))) between 2 and 200
    and not exists (
      select 1 from unnest(words.ws) as w
      where strpos(lower(c.title || ' ' || c.author), w) = 0
    )
  order by (lower(c.title) = lower(trim(q))) desc, (c.cover_url is not null) desc, c.updated_at desc
  limit 10
$$;

revoke all on function public.search_community_books(text) from public, anon;
grant execute on function public.search_community_books(text) to authenticated;
revoke all on function public.learn_community_book() from public, anon, authenticated;
