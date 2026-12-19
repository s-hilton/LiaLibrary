// Reads a library export from Goodreads, StoryGraph, LibraryThing, Hardcover, BookWyrm, Libib or any
// reading tracker or spreadsheet that saves a .csv with at least a title column, and turns each row into
// a book for this library. Columns are found by name, whatever the app calls them. Pure functions only:
// no network, no database.
import { GENRES } from './discover';
import { duplicateKey } from './duplicates';
import { seriesOf } from './series';
import type { BookStatus } from './types';

export type ImportBook = {
  title: string;
  author: string;
  /** The bookcase it goes on: read, reading, TBR, DNF, or one of your own bookcases when a shelf has its name. */
  status: BookStatus;
  /** 0.5–5 stars, in half-star steps. */
  rating: number | null;
  finished_on: string | null;
  /** When you started it, if the file says (StoryGraph's dates read, or a "Date Started" column). */
  started_on: string | null;
  total_pages: number | null;
  owned: boolean;
  genre: string | null;
  /** A cover picture from the file, when it has one. */
  cover_url: string | null;
  source_key: string;
  /** The series named in the file's title ("(A Court of Thorns and Roses, #1)"), which is taken off the title. */
  series: string | null;
  series_position: number | null;
  /** Your other shelves and tags from the file, named the way tags are written here ("Enemies to lovers"). */
  shelves: string[];
};

/** Dates to fill in on a book already in your library: only the ones it doesn't have yet. */
export type ImportDates = { id: string; finished_on?: string; started_on?: string };

/** What the import needs to know about a book already in your library, to fill in its missing dates. */
export type KnownBook = { id: string; status: BookStatus; started_on: string | null; finished_on: string | null };

/** The app the file came from, when its columns give it away. */
export type ImportSource = 'Goodreads' | 'StoryGraph' | 'LibraryThing' | 'Hardcover' | 'BookWyrm' | 'Libib' | null;

export type ReadingImport = {
  source: ImportSource;
  /** Books to add, in the order the file lists them. */
  books: ImportBook[];
  /** Books already in your library (or listed twice in the file), left out. */
  duplicates: number;
  /** Books already in your library missing a finish or start date, and the dates the file has for them. */
  dates: ImportDates[];
  /** Books whose row says nothing about whether they were read: they went on the `unsure` bookcase asked for. */
  unsure: number;
  /** Which columns were understood, for the preview ("rating", "read date"…). */
  understood: string[];
};

/** The separator of a CSV: commas, or the semicolons or tabs some spreadsheets save with. */
function separatorOf(text: string): string {
  const firstLine = text.replace(/"[^"]*"/g, '').split(/\r?\n/, 1)[0] ?? '';
  const counts = [',', ';', '\t'].map((c) => [c, firstLine.split(c).length] as const);
  return counts.reduce((best, c) => (c[1] > best[1] ? c : best))[0];
}

/** Splits CSV text into rows of cells. Handles quoted cells with separators, quotes ("") and line breaks. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, ''); // byte-order mark
  const sep = separatorOf(src);
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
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

/** Goodreads and others add the series to the title: "A Court of Thorns and Roses (A Court of Thorns and Roses, #1)". */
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
 * A date as YYYY-MM-DD, or null when it isn't a real date. Goodreads writes "2023/05/14", others "2023-05-14", and a file
 * opened and saved again in Excel, Numbers or Google Sheets can hold "5/14/2023", "14/05/2023", "2023-05-14 00:00:00"
 * or "May 14, 2023". `dayFirst` reads "05/06/2023" as 5 June rather than May 6.
 */
export function readDate(s: string, dayFirst = false): string | null {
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


/** Column names squashed for matching: "Read Status" → "readstatus", "Owned?" → "owned". */
const squashHeader = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Each thing a row can say, and the names trackers give its column, best first. */
const COLUMNS = {
  goodreadsId: ['bookid'],
  title: ['title', 'booktitle', 'name', 'bookname'],
  author: ['author', 'authors', 'authortext', 'authorname', 'authorfirstlast', 'creators', 'creator', 'writer', 'writers', 'by'],
  authorLastFirst: ['authorlf', 'primaryauthor', 'authorlastfirst', 'authorsort'],
  isbn: ['isbn13', 'isbn', 'isbnuid', 'isbn10', 'ean', 'upc'],
  rating: ['myrating', 'starrating', 'rating', 'yourrating', 'userrating', 'stars', 'score'],
  pages: ['numberofpages', 'pages', 'pagecount', 'numpages'],
  startDate: ['datestarted', 'startdate', 'startedon', 'started', 'startdatereading', 'startedreading', 'datebegun', 'began', 'begun', 'datestartedreading'],
  /** Every read, as ranges: StoryGraph's "Dates Read" ("2022/01/03-2022/01/09, 2023/05/01-2023/05/14"). */
  readRanges: ['datesread', 'readdates'],
  readDate: ['dateread', 'lastdateread', 'datefinished', 'finishdate', 'finisheddate', 'finishedon', 'datecompleted', 'completed', 'completeddate', 'enddate', 'readdate', 'finished'],
  status: ['exclusiveshelf', 'readstatus', 'readingstatus', 'status', 'shelf', 'state', 'readstate'],
  shelves: ['bookshelves', 'shelves', 'tags', 'collections', 'lists', 'labels'],
  genre: ['genre', 'genres', 'category', 'categories'],
  owned: ['ownedcopies', 'owned', 'own', 'iownthis', 'inlibrary', 'owns'],
  cover: ['cover', 'coverurl', 'coverimage', 'coverimageurl', 'image', 'imageurl', 'thumbnail', 'thumbnailurl', 'picture'],
} as const;

type Columns = Record<keyof typeof COLUMNS, number> & {
  /** Every shelf-like column: LibraryThing has both Collections and Tags. */
  allShelves: number[];
};

function findColumns(header: string[]): Columns {
  const names = header.map(squashHeader);
  const at = { allShelves: names.flatMap((n, i) => ((COLUMNS.shelves as readonly string[]).includes(n) ? [i] : [])) } as Columns;
  for (const key of Object.keys(COLUMNS) as (keyof typeof COLUMNS)[]) {
    at[key] = -1;
    for (const want of COLUMNS[key]) {
      const i = names.indexOf(want);
      if (i >= 0) {
        at[key] = i;
        break;
      }
    }
  }
  return at;
}

function sourceOf(header: string[]): ImportSource {
  const has = (n: string) => header.some((h) => squashHeader(h) === n);
  if (has('exclusiveshelf') && has('bookid')) return 'Goodreads';
  if (has('readstatus') && (has('starrating') || has('moods'))) return 'StoryGraph';
  if (has('primaryauthor') || (has('collections') && has('booktitle'))) return 'LibraryThing';
  if (has('authortext') || has('openlibrarykey')) return 'BookWyrm';
  if (has('creators') && has('status')) return 'Libib';
  if (has('hardcoverbookid') || has('hardcoverid')) return 'Hardcover';
  return null;
}

/** What a shelf or status name says about a book, if anything. */
function statusWord(value: string): Extract<BookStatus, 'tbr' | 'reading' | 'read' | 'dnf'> | null {
  const w = shelfWords(value);
  if (/\bdnf\b|did not finish|didnt finish|abandon|gave up|unfinished|not finish|stopped/.test(w)) return 'dnf';
  if (/^(currently )?reading$|^in progress$|^started$|^paused$|^on hold$|^now reading$|^re ?reading$/.test(w)) return 'reading';
  if (/^(to read|to be read|tbr|want to read|wanted|not (yet )?read|not begun|not started|unread|planned|planning to read|plan to read|wishlist|wish list|up next|queued?)$/.test(w)) return 'tbr';
  if (/^(read|finished|completed|complete|done|have read|already read|read but unowned)$/.test(w)) return 'read';
  return null;
}

/** Shelves that only say where the book is, or that every book of an export is on, so they don't become tags. */
const IGNORED_SHELVES = /^(your library|all books|my books|library|owned|owned books|books i own)$/;

/** "Maas, Sarah J." → "Sarah J. Maas". */
const firstLast = (name: string) => {
  const m = name.match(/^([^,]+),\s*([^,]+)$/);
  return m ? `${m[2].trim()} ${m[1].trim()}` : name;
};

const yes = (v: string) => /^(y|yes|true|x|✓|✔|owned|own)$/i.test(v) || Number(v) > 0;

/** The last date in a cell, for a read-date column that lists more than one ("2022/01/09, 2023/05/14"). */
function lastDateIn(cell: string, dayFirst: boolean): string | null {
  const whole = readDate(cell, dayFirst);
  if (whole || !cell.trim()) return whole;
  const parts = cell.match(/\d{4}[/.-]\d{1,2}[/.-]\d{1,2}|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/g) ?? [];
  const dates = parts.map((p) => readDate(p, dayFirst)).filter((d): d is string => !!d).sort();
  return dates[dates.length - 1] ?? null;
}

const DATE_IN_TEXT = /\d{4}[/.-]\d{1,2}[/.-]\d{1,2}|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/g;

type Read = { start: string | null; end: string | null };

/**
 * Every read in a cell of ranges, as StoryGraph writes them: "2022/01/03-2022/01/09, 2023/05/01-2023/05/14".
 * A range left open ("2024/03/01-") is a read still going: a start and no end. A lone date is a finish.
 */
export function readsIn(cell: string, dayFirst: boolean): Read[] {
  const reads: Read[] = [];
  for (const part of cell.split(/[,;]/)) {
    const dates = (part.match(DATE_IN_TEXT) ?? []).map((d) => readDate(d, dayFirst));
    if (dates.some((d) => !d)) continue;
    const [a, b] = dates as string[];
    const read: Read | null = b ? { start: a, end: b } : a ? (/[-–]\s*$/.test(part) ? { start: a, end: null } : { start: null, end: a }) : null;
    if (read && !(read.start && read.end && read.start > read.end)) reads.push(read);
  }
  return reads;
}

/** The newest of those reads: one still going, else the one that ended last. */
function lastRead(reads: Read[]): Read | null {
  let last: Read | null = null;
  for (const read of reads) {
    if (!last || (last.end && (!read.end || read.end >= last.end))) last = read;
  }
  return last;
}

/**
 * The start date to keep for a book on this shelf, from the start and end of its latest read: a finished book
 * keeps the start of the read that finished it, a book you're reading keeps the start of a read still going,
 * and a TBR book keeps none.
 */
function startFor(status: BookStatus, start: string | null, end: string | null): string | null {
  if (!start || status === 'tbr') return null;
  if (end && start > end) return null;
  if (status === 'reading') return end ? null : start;
  if (status === 'read') return end ? start : null;
  return start;
}

/** A rating as 0.5–5 stars in half steps; 0 means "not rated". Ratings out of 10 or 100 are scaled down. */
function starsFrom(value: string, outOf: number): number | null {
  const n = parseFloat(value.replace(',', '.'));
  if (!(n > 0)) return null;
  const stars = Math.round(((n * 5) / outOf) * 2) / 2;
  return stars >= 0.5 && stars <= 5 ? stars : null;
}

const cleanIsbn = (v: string) => v.replace(/[^0-9Xx]/g, '').toUpperCase();
const coverUrl = (v: string) => (/^https?:\/\/\S+$/i.test(v.trim()) && !/nophoto|no[-_]?cover|placeholder/i.test(v) ? v.trim() : null);

const SOURCE_PREFIX: Record<NonNullable<ImportSource>, string> = {
  Goodreads: 'goodreads', StoryGraph: 'storygraph', LibraryThing: 'librarything', Hardcover: 'hardcover', BookWyrm: 'bookwyrm', Libib: 'libib',
};

export type ReadOptions = {
  /** bookKey()s and source keys already in the library, so a second import adds only new books. */
  existing: Set<string>;
  /** Books already in the library by bookKey() and source key, so a finish or start date they lack gets filled in. */
  known?: Map<string, KnownBook>;
  /** Your own bookcases by name: a shelf in the file with the same name puts the book there. */
  customShelves?: { status: BookStatus; name: string }[];
  /** Where a book goes when its row doesn't say whether it was read. */
  unsure?: 'read' | 'tbr';
};

/** Reads a library export from any reading tracker. Throws when the file has no title column. */
export function readReadingExport(text: string, options: ReadOptions): ReadingImport {
  const { existing, known = new Map(), customShelves = [], unsure: unsureStatus = 'tbr' } = options;
  const allRows = parseCsv(text);
  // Some files start with a line or two about the export; the header is the first row with a title column.
  const headerAt = allRows.slice(0, 10).findIndex((r) => findColumns(r).title >= 0);
  if (headerAt < 0) {
    throw new Error('This file has no Title column, so its books can’t be read. Choose the .csv export from your reading app, or a spreadsheet with Title and Author columns.');
  }
  const header = allRows[headerAt];
  const rows = allRows.slice(headerAt + 1);
  const at = findColumns(header);
  const source = sourceOf(header);
  const prefix = source ? SOURCE_PREFIX[source] : 'csv';

  const ratings = at.rating >= 0 ? rows.map((r) => parseFloat((r[at.rating] ?? '').replace(',', '.'))).filter((n) => n > 0) : [];
  const top = Math.max(0, ...ratings);
  const outOf = top > 10 ? 100 : top > 5 ? 10 : 5;
  const dateColumns = [at.readDate, at.startDate, at.readRanges].filter((i) => i >= 0);
  const dayFirst = datesAreDayFirst(rows.flatMap((r) => dateColumns.flatMap((i) => (r[i] ?? '').split(/[-–,]\s*(?=\d{1,2}[/.])/))));
  const customByName = new Map(customShelves.filter((c) => c.name.trim()).map((c) => [shelfWords(c.name), c.status]));

  const understood = (
    [
      [at.author >= 0 || at.authorLastFirst >= 0, 'author'],
      [at.status >= 0 || at.shelves >= 0, 'shelf'],
      [at.readDate >= 0 || at.readRanges >= 0, 'read date'],
      [at.startDate >= 0 || at.readRanges >= 0, 'start date'],
      [at.rating >= 0, 'rating'],
      [at.cover >= 0, 'cover'],
      [at.pages >= 0, 'page count'],
      [at.owned >= 0, 'owned copies'],
      [at.shelves >= 0, 'tags'],
    ] as const
  ).flatMap(([ok, what]) => (ok ? [what] : []));

  const seen = new Set(existing);
  const books: ImportBook[] = [];
  const dates: ReadingImport['dates'] = [];
  const dated = new Set<string>();
  let duplicates = 0;
  let unsure = 0;
  for (const r of rows) {
    const get = (i: number) => (i >= 0 ? (r[i] ?? '').trim() : '');
    const fullTitle = get(at.title);
    const title = withoutSeries(fullTitle).slice(0, 300).trim();
    const inSeries = title !== fullTitle.trim() ? seriesOf(fullTitle) : null;
    if (!title) continue;
    const author = (get(at.author) || firstLast(get(at.authorLastFirst))).slice(0, 200).trim();
    const key = bookKey(title, author);
    const isbn = cleanIsbn(get(at.isbn));
    const sourceKey =
      source === 'Goodreads' && get(at.goodreadsId) ? `goodreads:${get(at.goodreadsId)}` : `${prefix}:${isbn.length >= 10 ? `isbn${isbn}` : key}`;
    const reads = readsIn(get(at.readRanges), dayFirst);
    const ranges = lastRead(reads);
    const readOn = lastDateIn(get(at.readDate), dayFirst) ?? ranges?.end ?? null;
    // The latest read's start, and the end that goes with it: from the ranges, else a start date column.
    const startCell = readDate(get(at.startDate), dayFirst);
    const read = ranges?.start ? ranges : startCell ? { start: startCell, end: readOn } : null;
    if (seen.has(sourceKey) || seen.has(key)) {
      duplicates++;
      const mine = known.get(sourceKey) ?? known.get(key);
      if (mine && !dated.has(mine.id)) {
        const fill: ImportDates = { id: mine.id };
        if (mine.status === 'read' && !mine.finished_on && readOn) fill.finished_on = readOn;
        const finished = mine.finished_on ?? fill.finished_on ?? null;
        // A finished book takes the start of the read that ended on its finish date (an earlier read, for a
        // reread), not of some other read.
        const same = mine.status === 'read' && finished ? (reads.find((r) => r.end === finished && r.start) ?? (read?.end === finished ? read : null)) : read;
        const start = mine.started_on ? null : startFor(mine.status, same?.start ?? null, same?.end ?? null);
        if (start && (!finished || start <= finished)) fill.started_on = start;
        if (fill.finished_on || fill.started_on) {
          dated.add(mine.id);
          dates.push(fill);
        }
      }
      continue;
    }
    seen.add(sourceKey);
    seen.add(key);

    // The shelf: the status column first, then any shelf or collection that names one.
    const statusCell = get(at.status);
    const shelfNames = [
      ...(statusCell ? [statusCell] : []),
      ...at.allShelves.flatMap((i) => get(i).split(/[,;|]/)).map((x) => x.trim()).filter(Boolean),
    ];
    let status: BookStatus | null = null;
    let custom: BookStatus | null = null;
    for (const name of shelfNames) {
      custom ??= customByName.get(shelfWords(name)) ?? null;
      status ??= statusWord(name);
    }
    const stars = starsFrom(get(at.rating), outOf);
    if (!status) {
      // No shelf says: a read date or a rating means it was read; otherwise it goes where you chose.
      if (readOn || stars) status = 'read';
      else if (custom) status = custom;
      else {
        status = unsureStatus;
        unsure++;
      }
    }
    // One of your own bookcases wins over TBR or read, but a book you're reading or gave up on stays there.
    if (custom && status !== 'reading' && status !== 'dnf') status = custom;

    // Other shelves and the genre column: the first that names a genre becomes the genre, the rest become tags.
    let genre: string | null = null;
    for (const g of get(at.genre).split(/[,;|]/)) genre ??= shelfGenre(g) ?? null;
    const shelves: string[] = [];
    for (const name of shelfNames) {
      const w = shelfWords(name);
      if (!w || statusWord(name) || customByName.has(w) || IGNORED_SHELVES.test(w)) continue;
      const g = shelfGenre(name);
      if (g) genre ??= g;
      else {
        const tag = shelfTag(name);
        if (tag && !shelves.some((t) => norm(t) === norm(tag))) shelves.push(tag);
      }
    }

    const pages = parseInt(get(at.pages).replace(/[^0-9]/g, ''), 10);
    const finishedOn = status === 'tbr' || status === 'reading' || status === 'dnf' ? null : readOn;
    const startedOn = startFor(status, read?.start ?? null, read?.end ?? null);
    books.push({
      title,
      author,
      status,
      rating: stars,
      finished_on: finishedOn,
      started_on: startedOn && (!finishedOn || startedOn <= finishedOn) ? startedOn : null,
      total_pages: pages > 0 && pages < 100000 ? pages : null,
      owned: at.owned >= 0 && yes(get(at.owned)),
      genre,
      cover_url: coverUrl(get(at.cover)),
      source_key: sourceKey,
      series: inSeries?.name.slice(0, 200) || null,
      series_position: inSeries?.number ?? null,
      shelves,
    });
  }
  return { source, books, duplicates, dates, unsure, understood };
}
