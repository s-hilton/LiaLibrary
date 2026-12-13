// Covers from Hardcover (https://hardcover.app), the reader-built catalogue with the best coverage of
// indie romance and fantasy, which Open Library and Google Books often miss. Asked through the
// `hardcover` edge function (supabase/functions/hardcover), which keeps the Hardcover key server-side.
import { supabase } from './supabase';

/** How many Goodreads IDs to ask about in one request (the function takes up to 500). */
const CHUNK = 400;

type HardcoverBook = { title: string; authors: string[]; cover: string | null; release_date: string | null; release_year: number | null };

async function call<T>(body: Record<string, unknown>): Promise<T | null> {
  try {
    const { data, error } = await supabase.functions.invoke('hardcover', { body });
    return error || !data ? null : (data as T);
  } catch {
    return null;
  }
}

/**
 * Hardcover's covers for books imported from Goodreads, by Goodreads ID: exact, and many at once.
 * Returns a map of ID → cover URL for those Hardcover has; null if Hardcover couldn't be asked
 * (offline, busy, or the function's key isn't set up).
 */
export async function hardcoverCovers(goodreadsIds: string[]): Promise<Map<string, string> | null> {
  const out = new Map<string, string>();
  for (let i = 0; i < goodreadsIds.length; i += CHUNK) {
    const res = await call<{ covers?: Record<string, string> }>({ action: 'covers', goodreads_ids: goodreadsIds.slice(i, i + CHUNK) });
    if (!res) return i === 0 ? null : out;
    for (const [id, url] of Object.entries(res.covers ?? {})) if (/^https:\/\//.test(url)) out.set(id, url);
  }
  return out;
}

/**
 * Searches Hardcover for a book and returns the cover of the first result `isSame` accepts, 'none'
 * if there's no such book or it has no cover, or 'failed' if Hardcover couldn't be asked.
 */
export async function hardcoverSearchCover(
  query: string,
  isSame: (found: { title: string; authors: string[] }) => boolean
): Promise<{ url: string } | 'none' | 'failed'> {
  const res = await call<{ books?: HardcoverBook[] }>({ action: 'search', q: query, limit: 10 });
  if (!res) return 'failed';
  const hit = (res.books ?? []).find((b) => b.cover && /^https:\/\//.test(b.cover) && isSame(b));
  return hit?.cover ? { url: hit.cover } : 'none';
}

/**
 * Searches Hardcover for a book and returns its release date ('2027-03-04', or the year alone when
 * that's all Hardcover knows) from the first result `isSame` accepts; 'none' if there's no such book or
 * no date, or 'failed' if Hardcover couldn't be asked.
 */
export async function hardcoverSearchRelease(
  query: string,
  isSame: (found: { title: string; authors: string[] }) => boolean
): Promise<{ date: string } | 'none' | 'failed'> {
  const res = await call<{ books?: HardcoverBook[] }>({ action: 'search', q: query, limit: 10 });
  if (!res) return 'failed';
  const hit = (res.books ?? []).find((b) => (b.release_date || b.release_year) && isSame(b));
  const date = hit ? (hit.release_date ?? (hit.release_year ? String(hit.release_year) : null)) : null;
  return date ? { date } : 'none';
}
