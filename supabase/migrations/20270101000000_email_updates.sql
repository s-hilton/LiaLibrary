-- Email updates: the reader gets an email when
--   * a book they were waiting for comes out (shelved before its release day, the same books that get
--     the "out now" bubble: lib/releases.ts waitedFor), on its release day, even if the app is closed;
--   * Discover's "Waiting for what's next" finds the next book after one they're watching
--     (books.sequel_found, filled in by lib/sequelFinder.ts).
-- The email-updates edge function sends them. pg_cron calls it every 15 minutes; it groups whatever is
-- due into one email per reader and marks those books as emailed.
--
-- One-time setup, outside this file (secrets don't belong in a migration):
--   * Vault secret 'email_updates_url': https://<project-ref>.supabase.co/functions/v1/email-updates
--   * Vault secret 'email_updates_secret': a random string, so only the scheduled job can make the
--     function send (it checks with is_email_cron_secret below). Made inside the database, unseen:
--       select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'email_updates_secret');
--   * Edge function secrets RESEND_API_KEY and EMAIL_FROM (e.g. "Lore <updates@yourdomain.com>"),
--     and optionally APP_URL (the web app's address, for the links in the email).

-- Whether the reader wants these emails (they can turn them off in Customize, or from any email).
alter table public.libraries add column email_updates boolean not null default true;

-- What has been emailed already, so nothing is sent twice.
--   release_emailed_at: when the "it's out" email went (cleared if the date moves into the future).
--   sequel_emailed_key: sequel_found->>'key' of the next book last emailed about.
alter table public.books
  add column release_emailed_at timestamptz,
  add column sequel_emailed_key text;

-- Nothing already out or already found counts as news: only what happens from now on is emailed.
update public.books set release_emailed_at = now()
  where release_date ~ '^\d{4}-\d{2}-\d{2}$' and release_date <= to_char(now(), 'YYYY-MM-DD');
update public.books set sequel_emailed_key = sequel_found->>'key' where sequel_found is not null;

-- A release day moved into the future (a delay) starts the wait over, as releasePatch does in the app.
create or replace function public.reset_release_email() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.release_date is distinct from old.release_date
     and (new.release_date is null or new.release_date > to_char(now(), 'YYYY-MM-DD')) then
    new.release_emailed_at := null;
  end if;
  return new;
end;
$$;

create trigger books_reset_release_email
  before update of release_date on public.books
  for each row execute function public.reset_release_email();

-- The secret in each email's unsubscribe link. Its own table, because friends can read libraries.
create table public.email_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  token uuid not null unique default gen_random_uuid()
);
alter table public.email_tokens enable row level security;
-- No policies: only the edge function (service role) reads it.

create index books_release_email_idx on public.books (release_date)
  where release_emailed_at is null and release_date is not null;
create index books_sequel_email_idx on public.books (user_id)
  where sequel_found is not null and sequel_awaited_at is not null;

-- Everything due to be emailed, with where to send it. Only for the edge function.
--   kind 'release': a book you were waiting for is out (released in the last week, so a late run or a
--     date found after the day still tells you, but an old book never does).
--   kind 'sequel': the next book after one you're watching was found, and you haven't heard about it.
create or replace function public.email_notices()
returns table (user_id uuid, email text, library_name text, token uuid, kind text, book_id uuid,
               title text, author text, release_date text, next jsonb)
language sql security definer set search_path = '' as $$
  with due as (
    select b.user_id, 'release'::text as kind, b.id, b.title, b.author, b.release_date, null::jsonb as next
    from public.books b
    where b.release_emailed_at is null
      and b.release_date ~ '^\d{4}-\d{2}-\d{2}$'
      and b.release_date <= to_char(now(), 'YYYY-MM-DD')
      and b.release_date >= to_char(now() - interval '7 days', 'YYYY-MM-DD')
      and b.release_date >= to_char(b.created_at, 'YYYY-MM-DD')
      and b.status not in ('read', 'dnf')
      and not b.release_popped
    union all
    select b.user_id, 'sequel', b.id, b.title, b.author, b.release_date, b.sequel_found
    from public.books b
    where b.sequel_awaited_at is not null
      and b.sequel_found is not null
      and b.sequel_emailed_key is distinct from b.sequel_found->>'key'
      and not exists ( -- already in your library: nothing to tell
        select 1 from public.books o
        where o.user_id = b.user_id
          and (o.source_key = b.sequel_found->>'key' or lower(o.title) = lower(b.sequel_found->>'title'))
      )
  )
  select d.user_id, u.email::text, l.name, t.token, d.kind, d.id, d.title, d.author, d.release_date, d.next
  from due d
  join public.libraries l on l.user_id = d.user_id and l.email_updates
  join auth.users u on u.id = d.user_id and u.email is not null and u.email_confirmed_at is not null
  left join public.email_tokens t on t.user_id = d.user_id
  order by d.user_id, d.kind, d.title
$$;

revoke all on function public.email_notices() from public, anon, authenticated;
grant execute on function public.email_notices() to service_role;
revoke all on function public.reset_release_email() from public, anon, authenticated;

-- Every 15 minutes, ask the edge function to send what's due (pg_net, so the database never waits).
create extension if not exists pg_net;
create extension if not exists pg_cron;

create or replace function public.run_email_updates() returns void
language plpgsql security definer set search_path = '' as $$
declare
  fn_url text := (select decrypted_secret from vault.decrypted_secrets where name = 'email_updates_url');
  fn_secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'email_updates_secret');
begin
  if fn_url is null or fn_secret is null then
    return; -- not set up yet
  end if;
  perform net.http_post(
    url := fn_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', fn_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end;
$$;

revoke all on function public.run_email_updates() from public, anon, authenticated;

-- Whether a request really came from the job above. Only for the edge function.
create or replace function public.is_email_cron_secret(secret text) returns boolean
language sql stable security definer set search_path = '' as $$
  -- $1, not "secret": the view has a column of that name (the encrypted value).
  select exists (select 1 from vault.decrypted_secrets s where s.name = 'email_updates_secret' and s.decrypted_secret = $1)
$$;
revoke all on function public.is_email_cron_secret(text) from public, anon, authenticated;
grant execute on function public.is_email_cron_secret(text) to service_role;

select cron.schedule('email-updates', '*/15 * * * *', 'select public.run_email_updates()');
