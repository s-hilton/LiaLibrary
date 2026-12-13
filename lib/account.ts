// Deleting your account: your room photos first (storage can't be cleared from the database), then the
// account itself, which takes your library, books and tags with it.
import { supabase } from './supabase';

const PHOTOS = 'room-photos';

async function deleteAllRoomPhotos(userId: string) {
  for (;;) {
    const { data, error } = await supabase.storage.from(PHOTOS).list(userId, { limit: 100 });
    if (error) throw new Error(`Your room photos couldn’t be deleted: ${error.message}`);
    if (!data?.length) return;
    const { error: removeError } = await supabase.storage.from(PHOTOS).remove(data.map((f) => `${userId}/${f.name}`));
    if (removeError) throw new Error(`Your room photos couldn’t be deleted: ${removeError.message}`);
  }
}

/** Deletes the signed-in account and everything in it for good, then signs out. */
export async function deleteAccount(userId: string) {
  await deleteAllRoomPhotos(userId);
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw new Error(`Your account couldn’t be deleted: ${error.message}`);
  // The account is gone, so only this device's session needs clearing.
  await supabase.auth.signOut({ scope: 'local' });
}
