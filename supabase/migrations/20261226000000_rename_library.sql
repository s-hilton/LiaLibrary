-- Renaming your library changes your username to match, as when the library was made
-- (create_library in 20261208000000_library.sql): "The Midnight Stacks!" -> "the_midnight_stacks", or
-- "the_midnight_stacks_4821" if someone else has it. Usernames stay unique (libraries.username is
-- unique). Friends, letters and requests go by user_id, so they follow you to the new username.

create or replace function public.username_base(p_name text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  base text;
begin
  base := trim(both '_' from regexp_replace(lower(trim(p_name)), '[^a-z0-9]+', '_', 'g'));
  base := trim(both '_' from left(base, 30));
  if char_length(base) < 3 then
    base := trim(both '_' from 'library_' || base);
  end if;
  return base;
end;
$$;

-- Whether a username is free for you: nobody else has it (your own counts as free).
create or replace function public.username_available(p_username text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (
    select 1 from public.libraries
    where username = lower(trim(p_username)) and user_id <> auth.uid()
  )
$$;

create or replace function public.rename_library(p_name text)
returns public.libraries
language plpgsql security invoker set search_path = '' as $$
declare
  base text;
  candidate text;
  current_username text;
  attempts integer := 0;
  renamed public.libraries;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to rename your library';
  end if;
  if char_length(trim(coalesce(p_name, ''))) not between 1 and 60 then
    raise exception 'Your library name should be 1 to 60 characters.';
  end if;

  select username into current_username from public.libraries where user_id = auth.uid();
  if not found then
    raise exception 'This account has no library yet';
  end if;

  base := public.username_base(p_name);
  -- A name that gives the username you already have (or it with digits) keeps it.
  if current_username = base or current_username ~ ('^' || base || '_\d{4}$') then
    candidate := current_username;
  else
    candidate := base;
  end if;

  loop
    begin
      update public.libraries set name = trim(p_name), username = candidate
      where user_id = auth.uid()
      returning * into renamed;
      return renamed;
    exception when unique_violation then
      attempts := attempts + 1;
      if attempts > 25 then
        raise exception 'Could not find a free username for "%"', p_name;
      end if;
      candidate := base || '_' || (1000 + floor(random() * 9000))::integer;
    end;
  end loop;
end;
$$;

revoke all on function public.username_base(text) from public, anon;
grant execute on function public.username_base(text) to authenticated;
revoke all on function public.username_available(text) from public, anon;
grant execute on function public.username_available(text) to authenticated;
revoke all on function public.rename_library(text) from public, anon;
grant execute on function public.rename_library(text) to authenticated;
