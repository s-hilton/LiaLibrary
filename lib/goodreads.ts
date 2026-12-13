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
  /** Books already in your library with no finish date, and the date Goodreads has for them. */
  dates: { id: string; finished_on: string }[];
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

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const monthNumber = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;

function isoDate(y: number, mo: number, d: number): string | null {
  if (y < 100) y += y < 70 ? 2000 : 1900;
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (!mo || date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * A Goodreads date as YYYY-MM-DD, or null when it isn't a real date. Goodreads writes "2023/05/14", but a file
 * opened and saved again in Excel, Numbers or Google Sheets can hold "5/14/2023", "14/05/2023", "2023-05-14 00:00:00"
 * or "May 14, 2023". `dayFirst` reads "05/06/2023" as 5 June rather than May 6.
 */
export function goodreadsDate(s: string, dayFirst = false): string | null {
  const t = s.trim();
  let m = t.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})(?:[ T].*)?$/);
  if (m) return isoDate(Number(m[1]), Number(m[2]), Number(m[3]));
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})(?:[ T].*)?$/);
  if (m) {
    const [a, b, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
    return dayFirst || a > 12 ? isoDate(y, b, a) : isoDate(y, a, b);
  }
  m = t.match(/^([a-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})$/i); // May 14, 2023
  if (m) return isoDate(Number(m[3]), monthNumber(m[1]), Number(m[2]));
  m = t.match(/^(\d{1,2})[\s-]+([a-z]{3,})\.?[\s-]+(\d{2}|\d{4})$/i); // 14 May 2023, 14-May-23
  if (m) return isoDate(Number(m[3]), monthNumber(m[2]), Number(m[1]));
  return null;
}

/** True when the file's slash dates are written day first: some "first number" is over 12 and none of the second is. */
function datesAreDayFirst(values: string[]): boolean {
  let dayFirst = false;
  for (const v of values) {
    const m = v.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-]\d{2,4}/);
    if (!m) continue;
    if (Number(m[2]) > 12) return false;
    if (Number(m[1]) > 12) dayFirst = true;
  }
  return dayFirst;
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
 * `undated` maps the keys of books already in the library that are read but have no finish date to their ids,
 * so importing the file again fills those dates in.
 */
export function readGoodreadsExport(text: string, existing: Set<string>, undated: Map<string, string> = new Map()): GoodreadsImport {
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

  const dayFirst = at.read >= 0 && datesAreDayFirst(rows.map((r) => r[at.read] ?? ''));
  const seen = new Set(existing);
  const books: ImportBook[] = [];
  const dates: GoodreadsImport['dates'] = [];
  const dated = new Set<string>();
  let duplicates = 0;
  for (const r of rows) {
    const get = (i: number) => (i >= 0 ? (r[i] ?? '').trim() : '');
    const title = withoutSeries(get(at.title)).slice(0, 300).trim();
    if (!title) continue;
    const author = get(at.author).slice(0, 200);
    const sourceKey = get(at.id) ? `goodreads:${get(at.id)}` : `goodreads:${bookKey(title, author)}`;
    const readOn = goodreadsDate(get(at.read), dayFirst);
    if (seen.has(sourceKey) || seen.has(bookKey(title, author))) {
      duplicates++;
      const id = undated.get(sourceKey) ?? undated.get(bookKey(title, author));
      if (id && readOn && !dated.has(id)) {
        dated.add(id);
        dates.push({ id, finished_on: readOn });
      }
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
      finished_on: status === 'read' ? readOn : null,
      total_pages: pages > 0 ? pages : null,
      owned: Number(get(at.owned)) > 0,
      genre,
      source_key: sourceKey,
      shelves,
    });
  }
  return { books, duplicates, dates };
}
