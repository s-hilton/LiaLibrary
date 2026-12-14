// Covers you add yourself, for books the catalogues have no cover for: found on Google Images and
// pasted in (the picture itself or a link to it), or chosen from your photos. Every one is stored as a
// copy in the public book-covers bucket (supabase/migrations/20261224000000_community_books.sql), so
// it never breaks when the website it came from changes, and so it can be shared with other readers
// who have the same book.
import * as DocumentPicker from 'expo-document-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { supabase } from './supabase';

const BUCKET = 'book-covers';
/** The longest side a stored cover keeps: sharp on the largest cover the app shows. */
const MAX_SIDE = 900;

/** Google Images, searching for this book's cover. */
export const googleImagesUrl = (title: string, author: string) =>
  `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${title.trim()} ${author.trim()} book cover`.replace(/\s+/g, ' ').trim())}`;

const decode = (b64: string) => {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
};

const newName = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}.jpg`;

/** Shrinks a picture (any address the image manipulator can open: a file, a data: or blob: link) and stores it. */
async function storePicture(uri: string): Promise<string> {
  const { data: who } = await supabase.auth.getUser();
  const userId = who.user?.id;
  if (!userId) throw new Error('Sign in to add a cover.');
  let image;
  try {
    image = await ImageManipulator.manipulate(uri).renderAsync();
    if (Math.max(image.width, image.height) > MAX_SIDE) {
      image = await ImageManipulator.manipulate(image)
        .resize(image.width >= image.height ? { width: MAX_SIDE } : { height: MAX_SIDE })
        .renderAsync();
    }
  } catch {
    throw new Error('That couldn’t be opened as a picture. Try a JPEG or PNG.');
  }
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true });
  if (!saved.base64) throw new Error('That picture couldn’t be read.');
  const path = `${userId}/${newName()}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, decode(saved.base64), { contentType: 'image/jpeg' });
  if (error) throw new Error(`The cover couldn’t be saved: ${error.message}`);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Lets you choose a picture from your photos or files and stores it. Null if you closed the picker. */
export async function pickCoverPhoto(): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
  if (res.canceled || !res.assets[0]) return null;
  return storePicture(res.assets[0].uri);
}

/** Stores a picture that was pasted in (web: an image copied from Google Images). */
export async function saveCoverFile(file: Blob): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    return await storePicture(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** True for text that could be a link to a picture (or a picture itself, as a data: link). */
export const looksLikeImageLink = (text: string) => /^(https?:\/\/\S+|data:image\/[a-z+]+;base64,\S+)$/i.test(text.trim());

/**
 * Stores a copy of the picture a link points to. A data: link (what Google Images sometimes copies)
 * is the picture itself; anything else is fetched by the save-cover edge function, since browsers
 * can't fetch pictures from most websites. Resolves to the stored copy's link; throws a readable message.
 */
export async function saveCoverLink(link: string): Promise<string> {
  const text = link.trim();
  if (/^data:image\//i.test(text)) return storePicture(text);
  if (!/^https?:\/\//i.test(text)) throw new Error('That doesn’t look like a link to a picture.');
  const { data, error } = await supabase.functions.invoke('save-cover', { body: { url: text } });
  if (error) throw new Error('The cover couldn’t be saved right now. Check your connection and try again.');
  if (data?.error) throw new Error(String(data.error));
  if (typeof data?.url !== 'string') throw new Error('The cover couldn’t be saved right now. Try again.');
  return data.url;
}
