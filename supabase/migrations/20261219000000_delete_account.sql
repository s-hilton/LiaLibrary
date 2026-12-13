-- Lets a reader delete their own account. Removing the auth user cascades to everything of theirs:
-- their library, books, tags and book tags (all reference auth.users on delete cascade).
-- Room photos live in storage, which can't be deleted from SQL: the app removes those first.

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
