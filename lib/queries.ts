// Pure helpers for filtering and summarising books (no network, easy to test).
import type { Book, BookStatus, ShelfKey } from './types';

export const STATUS_LABEL: Record<BookStatus, string> = {
  tbr: 'TBR',
  reading: 'Reading',
  read: 'Read',
  dnf: 'DNF',
  custom: 'Custom',
};

export const shelfBooks = (books: Book[], shelf: ShelfKey) =>
  books
    .filter((b) => b.status === shelf)
    // In the order they were added, so new books go onto the empty shelves after the last one.
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.title.localeCompare(b.title));

export type BookFilter = {
  author?: string; // case-insensitive "contains"
  statuses?: BookStatus[];
  spice?: number[]; // exact spice levels; empty = any
  tagIds?: string[]; // book must have ALL of these
  owned?: boolean | null;
  text?: string; // title or author
};

export function filterBooks(books: Book[], f: BookFilter) {
  const author = f.author?.trim().toLowerCase();
  const text = f.text?.trim().toLowerCase();
  return books.filter(
    (b) =>
      (!author || b.author.toLowerCase().includes(author)) &&
      (!text || b.title.toLowerCase().includes(text) || b.author.toLowerCase().includes(text)) &&
      (!f.statuses?.length || f.statuses.includes(b.status)) &&
      (!f.spice?.length || (b.spice != null && f.spice.includes(b.spice))) &&
      (!f.tagIds?.length || f.tagIds.every((t) => b.tagIds.includes(t))) &&
      (f.owned == null || b.owned === f.owned)
  );
}

export const finishedBooks = (books: Book[]) => books.filter((b) => b.status === 'read');

/**
 * Authors with at least one finished book carrying ALL the selected tags.
 * With no tags selected, every author you've finished a book by.
 */
export function authorsRead(books: Book[], tagIds: string[]) {
  const byAuthor = new Map<string, { author: string; matching: Book[]; finished: number }>();
  for (const b of finishedBooks(books)) {
    const name = b.author.trim() || 'Unknown author';
    const entry = byAuthor.get(name.toLowerCase()) ?? { author: name, matching: [], finished: 0 };
    entry.finished++;
    if (tagIds.every((t) => b.tagIds.includes(t))) entry.matching.push(b);
    byAuthor.set(name.toLowerCase(), entry);
  }
  return [...byAuthor.values()]
    .filter((e) => e.matching.length > 0)
    .sort((a, b) => a.author.localeCompare(b.author));
}

export const sameAuthor = (b: Book, name: string) =>
  (b.author.trim() || 'Unknown author').toLowerCase() === name.trim().toLowerCase();

export function finishedByYear(books: Book[]) {
  const counts = new Map<string, number>();
  for (const b of finishedBooks(books)) {
    const year = b.finished_on?.slice(0, 4) ?? 'No date';
    counts.set(year, (counts.get(year) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => (a.year === 'No date' ? 1 : b.year === 'No date' ? -1 : b.year.localeCompare(a.year)));
}

export const finishedThisYear = (books: Book[], year = new Date().getFullYear()) =>
  finishedBooks(books).filter((b) => b.finished_on?.startsWith(String(year))).length;

export type Tally = { label: string; count: number };

/** Count books into labelled groups, most first; `none` collects books with no value. */
function tally(books: Book[], keys: (b: Book) => string[], none: string): Tally[] {
  const counts = new Map<string, number>();
  for (const b of books) {
    const ks = keys(b);
    for (const k of ks.length ? ks : [none]) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => (a.label === none ? 1 : b.label === none ? -1 : b.count - a.count || a.label.localeCompare(b.label)));
}

/** Books finished in `year` (by finish date). */
export const finishedIn = (books: Book[], year: number) => finishedBooks(books).filter((b) => b.finished_on?.startsWith(String(year)));

/** The In Depth stats for a set of books: genres, tags, star ratings and spice. */
export function bookBreakdown(books: Book[], tagNames: Map<string, string>) {
  const rated = books.filter((b) => b.rating != null);
  const level = (key: 'rating' | 'spice', from: number) =>
    [5, 4, 3, 2, 1, 0].filter((n) => n >= from).map((n) => ({ level: n, count: books.filter((b) => b[key] === n).length }));
  return {
    total: books.length,
    genres: tally(books, (b) => (b.genre ? [b.genre] : []), 'No genre'),
    tags: tally(books, (b) => b.tagIds.map((t) => tagNames.get(t)).filter((n): n is string => !!n), 'No tags'),
    ratings: level('rating', 1),
    unrated: books.length - rated.length,
    averageRating: rated.length ? rated.reduce((sum, b) => sum + (b.rating ?? 0), 0) / rated.length : null,
    spice: level('spice', 0),
    noSpice: books.filter((b) => b.spice == null).length,
  };
}

/** Mirrors create_library() in the database so setup can preview the username. */
export function usernameFromName(name: string) {
  let base = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  base = base.slice(0, 30).replace(/^_+|_+$/g, '');
  if (base.length < 3) base = `library_${base}`.replace(/_+$/, '');
  return base;
}

/** Reading progress as a 0–100 number, or null if none saved. */
export function progressPercent(b: Book) {
  if (b.progress_percent != null) return b.progress_percent;
  if (b.progress_page != null && b.total_pages) return Math.min(100, (b.progress_page / b.total_pages) * 100);
  return null;
}

export const hasProgress = (b: Book) => b.progress_page != null || b.progress_percent != null;

export function isValidDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
}

export const shelfLabel = (shelf: ShelfKey, customName: string | null | undefined) =>
  shelf === 'custom' ? customName || 'My bookcase' : STATUS_LABEL[shelf];
