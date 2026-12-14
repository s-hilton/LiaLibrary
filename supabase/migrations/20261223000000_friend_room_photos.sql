-- Friends can see the photos in each other's podium room frames when visiting (read only: adding,
-- changing and deleting photos stay limited to your own folder).

create policy "Friends' room photos: read" on storage.objects for select to authenticated
  using (
    bucket_id = 'room-photos'
    and (storage.foldername(name))[1] in (select f::text from public.my_friend_ids() as f)
  );
