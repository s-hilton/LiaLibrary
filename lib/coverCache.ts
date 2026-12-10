// The shared memory of covers (supabase/migrations/20261218000000_cover_cache.sql): every cover any
// library has found, looked up by Goodreads ID or by title and author. Covers are learned there by the
// database itself whenever a book gets one; the app only asks.
import { supabase } from './supabase';

type Wanted = { title: string; author: string | null; source_key: string | null };

/** How many books to ask about in one request. */
const CHUNK = 500;

/** The remembered cover for each book, in order (null where none is known). Never throws: unknown just means null. */
export async function cachedCovers(books: Wanted[]): Promise<(string | null)[]> {
  const out: (string | null)[] = books.map(() => null);
  for (let start = 0; start < books.length; start += CHUNK) {
    const chunk = books.slice(start, start + CHUNK).map((b) => ({ title: b.title, author: b.author ?? '', source_key: b.source_key ?? '' }));
    const { data, error } = await supabase.rpc('cached_covers', { books: chunk });
    if (error || !Array.isArray(data)) continue;
    for (const row of data as { i: number; cover_url: string | null }[]) {
      if (row.cover_url) out[start + row.i - 1] = row.cover_url; // the database counts from 1
    }
  }
  return out;
}
