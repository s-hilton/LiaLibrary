// Covers from Hardcover (https://hardcover.app), the reader-built catalogue with the best coverage of
// indie romance and fantasy, which Open Library and Google Books often miss. Asked through the
// `hardcover` edge function (supabase/functions/hardcover), which keeps the Hardcover key server-side.
import { supabase } from './supabase';

/** How many Goodreads IDs to ask about in one request (the function takes up to 500). */
const CHUNK = 400;

type HardcoverBook = {
  id?: number;
  title: string;
  authors: string[];
  cover: string | null;
  release_date: string | null;
  release_year: number | null;
  series?: string | null;
  series_position?: number | null;
};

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
 * Hardcover's release dates for books imported from Goodreads, by Goodreads ID: exact, and many at
 * once. A map of ID → date ('2027-03-04', or the year alone); null if Hardcover couldn't be asked.
 */
export async function hardcoverReleases(goodreadsIds: string[]): Promise<Map<string, string> | null> {
  const out = new Map<string, string>();
  for (let i = 0; i < goodreadsIds.length; i += CHUNK) {
    const res = await call<{ releases?: Record<string, string> }>({ action: 'releases', goodreads_ids: goodreadsIds.slice(i, i + CHUNK) });
    if (!res) return i === 0 ? null : out;
    for (const [id, date] of Object.entries(res.releases ?? {})) if (typeof date === 'string') out.set(id, date);
  }
  return out;
}

/**
 * The series of books imported from Goodreads, by Goodreads ID: exact, and many at once. A map of
 * ID → series and place (only books Hardcover has in a series); null if Hardcover couldn't be asked.
 */
export async function hardcoverSeries(goodreadsIds: string[]): Promise<Map<string, { name: string; position: number | null }> | null> {
  const out = new Map<string, { name: string; position: number | null }>();
  for (let i = 0; i < goodreadsIds.length; i += CHUNK) {
    const res = await call<{ series?: Record<string, { name?: unknown; position?: unknown }> }>({ action: 'series', goodreads_ids: goodreadsIds.slice(i, i + CHUNK) });
    if (!res) return i === 0 ? null : out;
    for (const [id, s] of Object.entries(res.series ?? {})) {
      if (typeof s?.name === 'string' && s.name.trim()) out.set(id, { name: s.name.trim(), position: typeof s.position === 'number' ? s.position : null });
    }
  }
  return out;
}

/** One Hardcover search, up to `limit` books (25 at most); null if Hardcover couldn't be asked. */
export async function hardcoverSearch(q: string, limit = 25): Promise<HardcoverBook[] | null> {
  const res = await call<{ books?: HardcoverBook[] }>({ action: 'search', q, limit });
  return Array.isArray(res?.books) ? res.books : null;
}

/** How many searches Hardcover is sent in one request (the function takes up to 20). */
export const SEARCH_BATCH = 20;

/** Several Hardcover searches in one request: each query's books, in order; null if Hardcover couldn't be asked. */
export async function hardcoverSearchMany(queries: string[]): Promise<HardcoverBook[][] | null> {
  const res = await call<{ results?: HardcoverBook[][] }>({ action: 'search_many', queries: queries.slice(0, SEARCH_BATCH) });
  return Array.isArray(res?.results) && res.results.length === Math.min(queries.length, SEARCH_BATCH) ? res.results : null;
}

export type { HardcoverBook };
