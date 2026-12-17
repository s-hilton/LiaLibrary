-- Library search also returns each library's front door (just the door and the vibe it falls back
-- on, not the rest of the design), so a friend request is seen slipping under their real door.
-- The return type changes, so the function is dropped and made again.

drop function if exists public.search_libraries(text);

create function public.search_libraries(q text)
returns table (user_id uuid, name text, username text, friendship text, door jsonb)
language sql stable security definer set search_path = '' as $$
  with term as (select lower(trim(both from ltrim(trim(q), '@'))) as t)
  select l.user_id, l.name, l.username,
    case
      when f.status = 'accepted' then 'friends'
      when f.requester = auth.uid() then 'sent'
      when f.addressee = auth.uid() then 'received'
      else 'none'
    end,
    jsonb_strip_nulls(jsonb_build_object('vibe', l.design -> 'vibe', 'door', l.design -> 'door'))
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
