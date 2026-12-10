// Reads the CSV that Goodreads makes from My Books → Import and export → Export Library,
// and turns each row into a book for this library. Pure functions only: no network, no database.
import { GENRES } from './discover';
import { duplicateKey } from './duplicates';
import type { BookStatus } from './types';

export type ImportBook = {
  title: string;
  author: string;
  status: Extract<BookStatus, 'tbr' | 'reading' | 'read' | 'dnf'>;
  rating: number | null;
  finished_on: string | null;
  total_pages: number | null;
  owned: boolean;
  genre: string | null;
  source_key: string;
  /** Your other Goodreads shelves, named the way tags are written here ("Enemies to lovers"). */
  shelves: string[];
};

export type GoodreadsImport = {
  /** Books to add, in the order Goodreads listed them. */
  books: ImportBook[];
  /** Books already in your library (or listed twice in the file), left out. */
  duplicates: number;
};

/** Splits CSV text into rows of cells. Handles quoted cells with commas, quotes ("") and line breaks. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^﻿/, ''); // byte-order mark
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const norm = (s: string) => s.trim().toLowerCase();
/** The key two copies of a book share (see lib/duplicates.ts); imports have no edition. */
export const bookKey = (title: string, author: string) => duplicateKey({ title, author, edition: null });

/** Goodreads adds the series to the title: "A Court of Thorns and Roses (A Court of Thorns and Roses, #1)". */
export const withoutSeries = (title: string) => title.replace(/\s*\([^()]*#\s*\d[^()]*\)\s*$/, '').trim() || title.trim();

/** "2023/05/14" → "2023-05-14"; anything else that isn't a real date → null. */
export function goodreadsDate(s: string): string | null {
  const m = s.trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return `${m[1]}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

const DEFAULT_SHELVES = new Set(['read', 'to-read', 'currently-reading']);
const isDnfShelf = (shelf: string) => /\bdnf\b|did-?not-?finish|abandon|gave-?up|unfinished|not-?finish/.test(shelf);

const shelfWords = (shelf: string) => norm(shelf).replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
const GENRE_ALIASES: Record<string, string> = {
  'sci fi': 'Science fiction', scifi: 'Science fiction', sf: 'Science fiction', 'science fiction': 'Science fiction',
  ya: 'Young adult', 'young adult': 'Young adult', historical: 'Historical fiction', 'historical fiction': 'Historical fiction',
  'romantic fantasy': 'Romantasy', 'contemporary romance': 'Contemporary', 'literary': 'Literary fiction',
};
/** The genre a shelf name stands for, if it's one of the app's genres ("sci-fi" → "Science fiction"). */
export function shelfGenre(shelf: string): string | null {
  const w = shelfWords(shelf);
  const single = w.replace(/s$/, '');
  return GENRE_ALIASES[w] ?? GENRE_ALIASES[single] ?? GENRES.find((g) => g.toLowerCase() === w || g.toLowerCase() === single) ?? null;
}

/** "enemies-to-lovers" → "Enemies to lovers", cut to the 40 characters a tag may have. */
export function shelfTag(shelf: string): string {
  const w = shelfWords(shelf).slice(0, 40).trim();
  return w.charAt(0).toUpperCase() + w.slice(1);
}

function shelfStatus(exclusive: string): ImportBook['status'] {
  if (exclusive === 'read') return 'read';
  if (exclusive === 'currently-reading') return 'reading';
  if (isDnfShelf(exclusive)) return 'dnf';
  return 'tbr';
}

/**
 * Reads a Goodreads library export. Throws when the file isn't one.
 * `existing` holds bookKey()s and source keys already in the library, so a second import adds only new books.
 */
export function readGoodreadsExport(text: string, existing: Set<string>): GoodreadsImport {
  const [header, ...rows] = parseCsv(text);
  const col = (name: string) => header?.findIndex((h) => norm(h) === norm(name)) ?? -1;
  const at = {
    id: col('Book Id'),
    title: col('Title'),
    author: col('Author'),
    rating: col('My Rating'),
    pages: col('Number of Pages'),
    read: col('Date Read'),
    shelves: col('Bookshelves'),
    exclusive: col('Exclusive Shelf'),
    owned: col('Owned Copies'),
  };
  if (at.title < 0 || at.exclusive < 0) {
    throw new Error('This doesn’t look like a Goodreads export. Choose the .csv file from Goodreads’ “Export Library”.');
  }

  const seen = new Set(existing);
  const books: ImportBook[] = [];
  let duplicates = 0;
  for (const r of rows) {
    const get = (i: number) => (i >= 0 ? (r[i] ?? '').trim() : '');
    const title = withoutSeries(get(at.title)).slice(0, 300).trim();
    if (!title) continue;
    const author = get(at.author).slice(0, 200);
    const sourceKey = get(at.id) ? `goodreads:${get(at.id)}` : `goodreads:${bookKey(title, author)}`;
    if (seen.has(sourceKey) || seen.has(bookKey(title, author))) {
      duplicates++;
      continue;
    }
    seen.add(sourceKey);
    seen.add(bookKey(title, author));

    const exclusive = norm(get(at.exclusive)) || 'to-read';
    const status = shelfStatus(exclusive);
    const stars = Number(get(at.rating));
    const pages = parseInt(get(at.pages), 10);

    // Other shelves: the first that names a genre becomes the genre, the rest become tags.
    let genre: string | null = null;
    const shelves: string[] = [];
    const shelfNames = get(at.shelves).split(',').map(norm).filter(Boolean);
    if (!DEFAULT_SHELVES.has(exclusive) && status !== 'dnf') shelfNames.unshift(exclusive); // keep a custom exclusive shelf as a tag
    for (const s of shelfNames) {
      if (DEFAULT_SHELVES.has(s) || (status === 'dnf' && s === exclusive)) continue;
      const g = shelfGenre(s);
      if (g && !genre) genre = g;
      else if (!g) {
        const tag = shelfTag(s);
        if (tag && !shelves.some((t) => norm(t) === norm(tag))) shelves.push(tag);
      }
    }

    books.push({
      title,
      author,
      status,
      rating: stars >= 1 && stars <= 5 ? Math.round(stars) : null, // Goodreads uses 0 for "not rated"
      finished_on: status === 'read' ? goodreadsDate(get(at.read)) : null,
      total_pages: pages > 0 ? pages : null,
      owned: Number(get(at.owned)) > 0,
      genre,
      source_key: sourceKey,
      shelves,
    });
  }
  return { books, duplicates };
}
