// Your own pictures for framed photos in the podium room. They're shrunk to a sensible size and kept
// in the private room-photos storage bucket, in a folder of your own; the room shows them through
// short-lived signed links.
import * as DocumentPicker from 'expo-document-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useEffect, useState } from 'react';

import { supabase } from './supabase';

const BUCKET = 'room-photos';
/** The longest side a stored photo keeps: plenty for a frame on the wall. */
const MAX_SIDE = 1200;
const LINK_SECONDS = 60 * 60 * 24 * 7;

const decode = (b64: string) => {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
};

/**
 * Lets you choose a picture, shrinks it and stores it. Resolves to its path in storage, or null if
 * you closed the picker. Throws a readable message if it couldn't be saved.
 */
export async function pickRoomPhoto(userId: string): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
  if (res.canceled || !res.assets[0]) return null;
  let image;
  try {
    image = await ImageManipulator.manipulate(res.assets[0].uri).renderAsync();
    const longest = Math.max(image.width, image.height);
    if (longest > MAX_SIDE) {
      image = await ImageManipulator.manipulate(image)
        .resize(image.width >= image.height ? { width: MAX_SIDE } : { height: MAX_SIDE })
        .renderAsync();
    }
  } catch {
    throw new Error('That file couldn’t be opened as a picture. Try a JPEG or PNG photo.');
  }
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.82, base64: true });
  if (!saved.base64) throw new Error('That picture couldn’t be read.');
  const path = `${userId}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, decode(saved.base64), { contentType: 'image/jpeg' });
  if (error) throw new Error(`The photo couldn’t be saved: ${error.message}`);
  return path;
}

/** Deletes a stored photo you no longer use. Quietly does nothing if that fails. */
export async function deleteRoomPhoto(path: string | undefined) {
  if (path) await supabase.storage.from(BUCKET).remove([path]).catch(() => undefined);
}

const links = new Map<string, { url: string; until: number }>();

/** A link to show a stored photo, or null while it's on its way (or if there is none). */
export function useRoomPhotoUrl(path: string | undefined): string | null {
  // The link fetched for this photo; until it arrives, one remembered from earlier (still valid for an hour at least).
  const [loaded, setLoaded] = useState<{ path: string; url: string } | null>(null);
  useEffect(() => {
    if (!path) return;
    const hit = links.get(path);
    if (hit && hit.until > Date.now()) return;
    let gone = false;
    supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, LINK_SECONDS)
      .then(({ data }) => {
        if (!data?.signedUrl) return;
        links.set(path, { url: data.signedUrl, until: Date.now() + (LINK_SECONDS - 3600) * 1000 });
        if (!gone) setLoaded({ path, url: data.signedUrl });
      });
    return () => {
      gone = true;
    };
  }, [path]);
  if (!path) return null;
  return loaded?.path === path ? loaded.url : (links.get(path)?.url ?? null);
}
