// The shared memory of release dates (supabase/migrations/20261221000000_release_cache.sql): every
// date any library's lookup has found, by Goodreads ID or by title and author. Dates are learned there
// by the database itself whenever a book gets one; the app only asks.
import { supabase } from './supabase';

type Wanted = { title: string; author: string | null; source_key: string | null };

/** How many books to ask about in one request. */
const CHUNK = 500;

/** The remembered release date for each book, in order (null where none is known). Never throws. */
export async function cachedReleases(books: Wanted[]): Promise<(string | null)[]> {
  const out: (string | null)[] = books.map(() => null);
  for (let start = 0; start < books.length; start += CHUNK) {
    const chunk = books.slice(start, start + CHUNK).map((b) => ({ title: b.title, author: b.author ?? '', source_key: b.source_key ?? '' }));
    const { data, error } = await supabase.rpc('cached_releases', { books: chunk });
    if (error || !Array.isArray(data)) continue;
    for (const row of data as { i: number; release_date: string | null }[]) {
      if (row.release_date) out[start + row.i - 1] = row.release_date; // the database counts from 1
    }
  }
  return out;
}
