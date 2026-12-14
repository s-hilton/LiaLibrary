-- Friends: ask to visit someone's library, and once they say yes, look round it (read only).
--
-- A request is a row from the reader asking (requester) to the one asked (addressee), pending until
-- the one asked accepts it (then the two are friends, both ways) or declines it (the row goes).
-- Either friend can unfriend by deleting the row; the one asking can take a pending request back.

create type public.friendship_status as enum ('pending', 'accepted');

create table public.friendships (
  requester uuid not null default auth.uid() references auth.users (id) on delete cascade,
  addressee uuid not null references auth.users (id) on delete cascade,
  status public.friendship_status not null default 'pending',
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  primary key (requester, addressee),
  check (requester <> addressee)
);

-- One friendship per pair, whichever of the two asked.
create unique index friendships_pair_idx on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index friendships_addressee_idx on public.friendships (addressee, status);

alter table public.friendships enable row level security;

create policy "Friendships: see your own" on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester, addressee));
create policy "Friendships: ask" on public.friendships for insert to authenticated
  with check (requester = (select auth.uid()) and status = 'pending' and accepted_at is null);
-- Only the one asked can accept; nothing else about a request can change.
create policy "Friendships: accept" on public.friendships for update to authenticated
  using (addressee = (select auth.uid()) and status = 'pending')
  with check (addressee = (select auth.uid()) and status = 'accepted');
create policy "Friendships: decline, take back or unfriend" on public.friendships for delete to authenticated
  using ((select auth.uid()) in (requester, addressee));

create or replace function public.friendship_accepted_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'accepted' and old.status <> 'accepted' then
    new.accepted_at := now();
  end if;
  new.requester := old.requester;
  new.addressee := old.addressee;
  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger friendships_accepted_at before update on public.friendships
  for each row execute function public.friendship_accepted_at();

-- The readers the signed-in reader is friends with. Security definer, so the policies below can ask
-- without the friendships policy being checked again; used as `user_id in (select ...)`, so it runs
-- once per query rather than once per row.
create or replace function public.my_friend_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select case when f.requester = auth.uid() then f.addressee else f.requester end
  from public.friendships f
  where f.status = 'accepted' and auth.uid() in (f.requester, f.addressee);
$$;

revoke all on function public.my_friend_ids() from public, anon;
grant execute on function public.my_friend_ids() to authenticated;

-- Friends can look at each other's library, books and tags, but only look: these are select
-- policies, and every change still needs the "Own ..." policies, which only match your own rows.
create policy "Friends: see library" on public.libraries for select to authenticated
  using (user_id in (select public.my_friend_ids()));
create policy "Friends: see books" on public.books for select to authenticated
  using (user_id in (select public.my_friend_ids()));
create policy "Friends: see tags" on public.tags for select to authenticated
  using (user_id in (select public.my_friend_ids()));
create policy "Friends: see book tags" on public.book_tags for select to authenticated
  using (user_id in (select public.my_friend_ids()));

-- Find a library to send a request to, by its name or @username. Only the name and username of
-- others are shown, and whether you're friends already or have a request between you.
create or replace function public.search_libraries(q text)
returns table (user_id uuid, name text, username text, friendship text)
language sql stable security definer set search_path = '' as $$
  with term as (select lower(trim(both from ltrim(trim(q), '@'))) as t)
  select l.user_id, l.name, l.username,
    case
      when f.status = 'accepted' then 'friends'
      when f.requester = auth.uid() then 'sent'
      when f.addressee = auth.uid() then 'received'
      else 'none'
    end
  from term, public.libraries l
  left join public.friendships f
    on (f.requester = auth.uid() and f.addressee = l.user_id) or (f.addressee = auth.uid() and f.requester = l.user_id)
  where auth.uid() is not null
    and l.user_id <> auth.uid()
    and char_length(term.t) >= 2
    and (l.username like '%' || replace(replace(term.t, '%', ''), '_', '\_') || '%'
      or lower(l.name) like '%' || replace(replace(term.t, '%', ''), '_', '\_') || '%')
  order by (l.username = term.t) desc, (l.username like term.t || '%') desc, l.username
  limit 20;
$$;

revoke all on function public.search_libraries(text) from public, anon;
grant execute on function public.search_libraries(text) to authenticated;

-- Everyone you're friends with or have a request with, and their library's name and username
-- (which you couldn't otherwise read until you're friends).
create or replace function public.my_friendships()
returns table (user_id uuid, name text, username text, status text, incoming boolean, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select l.user_id, l.name, l.username, f.status::text, f.addressee = auth.uid(), f.created_at
  from public.friendships f
  join public.libraries l on l.user_id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where auth.uid() in (f.requester, f.addressee)
  order by f.created_at desc;
$$;

revoke all on function public.my_friendships() from public, anon;
grant execute on function public.my_friendships() to authenticated;
