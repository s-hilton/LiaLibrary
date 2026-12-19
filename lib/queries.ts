// Pure helpers for filtering and summarising books (no network, easy to test).
import type { BookSort } from './design';
import { bookSeries, gatherSeries } from './series';
import { CUSTOM_SHELF_COLUMN, CUSTOM_SHELVES, type Book, type BookStatus, type CustomShelf, type Library, type ShelfKey } from './types';

export const STATUS_LABEL: Record<BookStatus, string> = {
  tbr: 'TBR',
  reading: 'Reading',
  read: 'Read',
  dnf: 'DNF',
  custom: 'Custom',
  custom2: 'Custom',
  custom3: 'Custom',
};

export const isCustomShelf = (s: string): s is CustomShelf => (CUSTOM_SHELVES as readonly string[]).includes(s);

/** Your own bookcases that exist (have a name), in the order they sit along the bottom. */
export const customShelves = (library: Library | null | undefined): { shelf: CustomShelf; name: string }[] =>
  CUSTOM_SHELVES.flatMap((shelf) => {
    const name = library?.[CUSTOM_SHELF_COLUMN[shelf]];
    return name ? [{ shelf, name }] : [];
  });

/** In the order they were added, so new books go onto the empty shelves after the last one, except that
 * books of one series stand together, in series order (see lib/series.ts). */
export const shelfBooks = (books: Book[], shelf: ShelfKey) =>
  gatherSeries(
    books
      .filter((b) => b.status === shelf)
      .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.title.localeCompare(b.title))
  );

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

/** A title as a library files it: without a leading "The", "A" or "An". */
export const titleKey = (title: string) => title.trim().replace(/^(the|an?)\s+/i, '');

const SUFFIX = /^(jr|sr|ii|iii|iv|phd|md)\.?$/i;
/** An author's last name for sorting, then the rest of their name: "Sarah J. Maas" → "Maas", "Sarah J."; "Maas, Sarah J." too. */
export function authorKey(author: string): [string, string] {
  const name = author.split(/\s*(?:&|\band\b|;)\s*/i)[0]?.trim() ?? ''; // the first of several authors
  if (name.includes(',')) {
    const [last, ...rest] = name.split(',');
    const first = rest.join(',').trim();
    if (first && !SUFFIX.test(first)) return [last.trim(), first];
  }
  const words = name.replace(/,/g, ' ').split(/\s+/).filter(Boolean);
  while (words.length > 1 && SUFFIX.test(words[words.length - 1])) words.pop();
  const last = words.pop() ?? '';
  return [last, words.join(' ')];
}

/**
 * A bookcase's books in the order it's set to (the filter button on the bookcase): as they were added,
 * by title, or by author's last name: each author's series first, A to Z, every series in its own order,
 * then the author's books outside a series, A to Z. Free move starts from the order they were added;
 * where each book stands is then up to you (Bookcase.tsx).
 */
export function arrangeBooks(books: Book[], shelf: ShelfKey, sort: BookSort = 'added') {
  const onShelf = shelfBooks(books, shelf);
  if (sort === 'title') return [...onShelf].sort((a, b) => collator.compare(titleKey(a.title), titleKey(b.title)));
  if (sort === 'author') {
    const keyed = onShelf.map((b) => ({ b, k: authorKey(b.author ?? ''), s: bookSeries(b) }));
    keyed.sort((x, y) => {
      if (!x.k[0] !== !y.k[0]) return x.k[0] ? -1 : 1; // books with no author go last
      return (
        collator.compare(x.k[0], y.k[0]) ||
        collator.compare(x.k[1], y.k[1]) ||
        Number(!x.s) - Number(!y.s) || // the author's series before their other books
        collator.compare(x.s?.key ?? '', y.s?.key ?? '') ||
        (x.s?.number ?? Infinity) - (y.s?.number ?? Infinity) ||
        collator.compare(titleKey(x.b.title), titleKey(y.b.title))
      );
    });
    // A series written by more than one author stays in one piece, where its first book stands.
    return gatherSeries(keyed.map((x) => x.b));
  }
  return onShelf;
}

export type BookFilter = {
  author?: string; // case-insensitive "contains"
  statuses?: BookStatus[];
  spice?: number[]; // exact spice levels; empty = any
  tagIds?: string[]; // book must have ALL of these
  owned?: boolean | null;
  signed?: boolean; // only signed copies
  multipleCopies?: boolean; // only books you have more than one copy of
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
      (f.owned == null || b.owned === f.owned) &&
      (!f.signed || b.signed) &&
      (!f.multipleCopies || b.multiple_copies)
  );
}

export const finishedBooks = (books: Book[]) => books.filter((b) => b.status === 'read');

/**
 * Authors with at least one finished book carrying ALL the selected tags (and signed, with `signedOnly`).
 * With no filters, every author you've finished a book by.
 */
export function authorsRead(books: Book[], tagIds: string[], signedOnly = false) {
  const byAuthor = new Map<string, { author: string; matching: Book[]; finished: number }>();
  for (const b of finishedBooks(books)) {
    const name = b.author.trim() || 'Unknown author';
    const entry = byAuthor.get(name.toLowerCase()) ?? { author: name, matching: [], finished: 0 };
    entry.finished++;
    if (tagIds.every((t) => b.tagIds.includes(t)) && (!signedOnly || b.signed)) entry.matching.push(b);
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

/** Count books into labelled groups, most first; `none` collects books with no value and goes last. */
export function tally(books: Book[], keys: (b: Book) => string[], none: string): Tally[] {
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

export const RATING_STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
export const LENGTHS = [
  { label: 'Under 300 pages', test: (n: number) => n < 300 },
  { label: '300–499 pages', test: (n: number) => n >= 300 && n < 500 },
  { label: '500+ pages', test: (n: number) => n >= 500 },
];

/** The In Depth stats for a set of books. */
export function bookBreakdown(books: Book[], tagNames: Map<string, string>) {
  const rated = books.filter((b) => b.rating != null);
  const paged = books.filter((b) => b.total_pages != null);
  const pages = paged.reduce((sum, b) => sum + (b.total_pages ?? 0), 0);
  return {
    total: books.length,
    pages,
    averagePages: paged.length ? Math.round(pages / paged.length) : null,
    averageRating: rated.length ? rated.reduce((sum, b) => sum + (b.rating ?? 0), 0) / rated.length : null,
    genres: tally(books, (b) => (b.genre ? [b.genre] : []), 'No genre'),
    tags: tally(books, (b) => b.tagIds.map((t) => tagNames.get(t)).filter((n): n is string => !!n), 'No tags'),
    ratings: RATING_STEPS.map((step) => ({ step, count: rated.filter((b) => b.rating === step).length })),
    unrated: books.length - rated.length,
    lengths: [
      ...LENGTHS.map((l) => ({ label: l.label, count: paged.filter((b) => l.test(b.total_pages ?? 0)).length })),
      { label: 'No page count', count: books.length - paged.length },
    ],
    spice: [0, 1, 2, 3, 4, 5].map((level) => ({ level, count: books.filter((b) => b.spice === level).length })),
    noSpice: books.filter((b) => b.spice == null).length,
    byMonth: Array.from({ length: 12 }, (_, m) => books.filter((b) => Number(b.finished_on?.slice(5, 7)) === m + 1).length),
  };
}

/** Mirrors username_base() in the database (used by create_library and rename_library) so the username can be previewed. */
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
  if (b.progress_minutes != null && b.total_minutes) {
    const done = b.progress_time_kind === 'left' ? b.total_minutes - b.progress_minutes : b.progress_minutes;
    return Math.max(0, Math.min(100, (done / b.total_minutes) * 100));
  }
  if (b.progress_minutes != null && b.progress_time_kind === 'left' && b.progress_minutes === 0) return 100;
  return null;
}

export const hasProgress = (b: Book) => b.progress_page != null || b.progress_percent != null || b.progress_minutes != null;

/** Minutes as "3h 20m", "45m" or "2h". */
export function formatMinutes(m: number) {
  const h = Math.floor(m / 60);
  const min = Math.round(m % 60);
  return h ? (min ? `${h}h ${min}m` : `${h}h`) : `${min}m`;
}

/** Saved progress in words, short: "p. 112 of 320", "3h 20m left", "5h in" or "45%". Null if none. */
export function progressLabel(b: Book) {
  if (b.progress_page != null) return `p. ${b.progress_page}${b.total_pages ? ` of ${b.total_pages}` : ''}`;
  if (b.progress_minutes != null) return `${formatMinutes(b.progress_minutes)} ${b.progress_time_kind === 'left' ? 'left' : 'in'}`;
  const pct = progressPercent(b);
  return pct == null ? null : `${Math.round(pct)}%`;
}

export function isValidDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
}

/** What a shelf (or a book's status) is called: one of yours goes by the name you gave it. */
export const shelfLabel = (shelf: BookStatus, library: Library | null | undefined) =>
  isCustomShelf(shelf) ? library?.[CUSTOM_SHELF_COLUMN[shelf]] || 'My bookcase' : STATUS_LABEL[shelf];

// ---- Reading dates: how long a book took, and what you were reading on any day ----

/** 'YYYY-MM-DD' as a day count, so two dates can be subtracted (no time zones involved). */
const dayIndex = (d: string) => Math.round(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))) / 86400000);

/** How many days a finished book took, counting the first and last days (started and finished the same day = 1). */
export function readDays(b: Book): number | null {
  if (b.status !== 'read' || !b.started_on || !b.finished_on || b.finished_on < b.started_on) return null;
  return dayIndex(b.finished_on) - dayIndex(b.started_on) + 1;
}

export const daysLabel = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

/** How long your finished books took: those with both a start and a finish date. */
export function readingTimes(books: Book[]) {
  const timed = books
    .map((b) => ({ book: b, days: readDays(b) }))
    .filter((t): t is { book: Book; days: number } => t.days != null)
    .sort((a, b) => (b.book.finished_on ?? '').localeCompare(a.book.finished_on ?? ''));
  const total = timed.reduce((sum, t) => sum + t.days, 0);
  const paged = timed.filter((t) => t.book.total_pages);
  const byDays = [...timed].sort((a, b) => a.days - b.days);
  return {
    timed,
    averageDays: timed.length ? total / timed.length : null,
    fastest: byDays[0] ?? null,
    slowest: byDays.length > 1 ? byDays[byDays.length - 1] : null,
    pagesPerDay: paged.length ? paged.reduce((s, t) => s + (t.book.total_pages ?? 0), 0) / paged.reduce((s, t) => s + t.days, 0) : null,
  };
}

/**
 * When a book was being read: from its start date to its finish date, or to today while you're
 * still reading it. A finished book with no start date (an import) shows on its finish day only.
 */
export type ReadingSpan = { book: Book; start: string; end: string; finished: boolean; startKnown: boolean; ongoing: boolean };

export function readingSpan(b: Book, today: string): ReadingSpan | null {
  if (b.started_on && b.status === 'reading') return { book: b, start: b.started_on, end: today, finished: false, startKnown: true, ongoing: true };
  if (b.status !== 'read' || !b.finished_on) return null;
  if (b.started_on && b.started_on <= b.finished_on) return { book: b, start: b.started_on, end: b.finished_on, finished: true, startKnown: true, ongoing: false };
  return { book: b, start: b.finished_on, end: b.finished_on, finished: true, startKnown: false, ongoing: false };
}

const pad2 = (n: number) => String(n).padStart(2, '0');
/** 'YYYY-MM-DD' for a day of a month (month 0–11). */
export const dateOf = (year: number, month: number, day: number) => `${year}-${pad2(month + 1)}-${pad2(day)}`;

/** The reading that touches a month (month 0–11), in the order it began. */
export function monthReading(books: Book[], year: number, month: number, today: string) {
  const first = dateOf(year, month, 1);
  const last = dateOf(year, month, new Date(year, month + 1, 0).getDate());
  return books
    .map((b) => readingSpan(b, today))
    .filter((s): s is ReadingSpan => !!s && s.start <= last && s.end >= first && s.start <= today)
    .sort((a, b) => a.start.localeCompare(b.start) || a.book.title.localeCompare(b.book.title));
}

/** The first year anything was read in (by start or finish date), for picking a month to look at. */
export function firstReadingYear(books: Book[], fallback: number) {
  const years = books.flatMap((b) => [b.started_on, b.status === 'read' ? b.finished_on : null]).filter((d): d is string => !!d).map((d) => Number(d.slice(0, 4)));
  return years.length ? Math.min(fallback, ...years) : fallback;
}
