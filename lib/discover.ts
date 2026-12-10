// Discover search, backed by the free Open Library catalog (https://openlibrary.org/developers/api).
export const GENRES = [
  'Romance', 'Fantasy', 'Romantasy', 'Contemporary', 'Historical fiction', 'Paranormal',
  'Thriller', 'Mystery', 'Horror', 'Science fiction', 'Young adult', 'Literary fiction',
];
export const TROPES = [
  'Enemies to lovers', 'Friends to lovers', 'Fake dating', 'Forced proximity', 'Grumpy sunshine',
  'Slow burn', 'Second chance', 'Found family', 'Hurt/comfort', 'Fated mates', 'Morally grey',
  'Forbidden love', 'Marriage of convenience', 'Only one bed',
];

export type DiscoverResult = {
  key: string;
  title: string;
  author: string;
  year: number | null;
  pages: number | null;
  coverUrl: string | null;
};

const quote = (s: string) => `"${s.replace(/"/g, '')}"`;

/** Every selected genre, trope and tag must match; free text narrows further. */
export function buildQuery(subjects: string[], text: string) {
  const parts = subjects.map((s) => `subject:${quote(s.toLowerCase().replace('/', ' '))}`);
  if (text.trim()) parts.push(text.trim());
  return parts.join(' AND ');
}

export async function searchBooks(subjects: string[], text: string, signal?: AbortSignal): Promise<DiscoverResult[]> {
  const q = buildQuery(subjects, text);
  if (!q) return [];
  const url =
    'https://openlibrary.org/search.json?limit=40&fields=key,title,author_name,first_publish_year,number_of_pages_median,cover_i&q=' +
    encodeURIComponent(q);
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Search failed (${res.status})`);
  const json = (await res.json()) as {
    docs: { key: string; title: string; author_name?: string[]; first_publish_year?: number; number_of_pages_median?: number; cover_i?: number }[];
  };
  return json.docs.map((d) => ({
    key: d.key,
    title: d.title,
    author: d.author_name?.join(', ') ?? '',
    year: d.first_publish_year ?? null,
    pages: d.number_of_pages_median ?? null,
    coverUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null,
  }));
}

export type FoundBook = DiscoverResult & {
  /** One of the app's genres, when Open Library files the book under it. */
  genre: string | null;
};

/** The app's genre for a list of Open Library subjects ("Fantasy fiction" → "Fantasy"), or null. */
export function genreFromSubjects(subjects: string[]): string | null {
  const words = subjects.map((s) => s.trim().toLowerCase());
  const has = (re: RegExp) => words.some((w) => re.test(w));
  if (has(/\bromantasy\b|romantic fantasy/)) return 'Romantasy';
  if (has(/\b(young adult|juvenile fiction|ya)\b/)) return 'Young adult';
  if (has(/science fiction|\bsci-?fi\b/)) return 'Science fiction';
  if (has(/historical fiction/)) return 'Historical fiction';
  if (has(/\bparanormal\b|vampires|werewolves/)) return 'Paranormal';
  if (has(/\bfantasy\b/)) return 'Fantasy';
  if (has(/\bromance\b|love stories/)) return 'Romance';
  if (has(/\bthriller|suspense\b/)) return 'Thriller';
  if (has(/\bmystery|detective\b/)) return 'Mystery';
  if (has(/\bhorror\b/)) return 'Horror';
  return null;
}

/** Finds books by title, author or ISBN, best matches first, for adding one to your library. */
export async function findBooks(text: string, signal?: AbortSignal): Promise<FoundBook[]> {
  const q = text.trim();
  if (!q) return [];
  const isbn = q.replace(/[-\s]/g, '');
  const params = new URLSearchParams({
    q: /^(\d{9}[\dxX]|\d{13})$/.test(isbn) ? `isbn:${isbn}` : q,
    limit: '20',
    fields: 'key,title,author_name,first_publish_year,number_of_pages_median,cover_i,subject',
  });
  const res = await fetch(`https://openlibrary.org/search.json?${params}`, { signal });
  if (!res.ok) throw new Error(`Search failed (${res.status})`);
  const json = (await res.json()) as {
    docs: { key: string; title: string; author_name?: string[]; first_publish_year?: number; number_of_pages_median?: number; cover_i?: number; subject?: string[] }[];
  };
  return json.docs.map((d) => ({
    key: d.key,
    title: d.title,
    author: d.author_name?.join(', ') ?? '',
    year: d.first_publish_year ?? null,
    pages: d.number_of_pages_median ?? null,
    coverUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null,
    genre: genreFromSubjects(d.subject ?? []),
  }));
}

const COVER_TIMEOUT_MS = 8000;

/** "Chosen (Nightmare Misfits Book 2)" → "Chosen"; "Maria  Warren" → "Maria Warren". */
const forSearch = (s: string) => s.replace(/\s*[([][^()[\]]*[)\]]\s*$/, '').replace(/\s+/g, ' ').trim();

/**
 * The title as catalogues usually list it: no subtitle or series note.
 * "Midnight Bane: A Dark Paranormal Academy Romance" → "Midnight Bane";
 * "Whispers of Power: Diremount University Book 1" → "Whispers of Power".
 */
export const shortTitle = (s: string) => {
  const t = forSearch(s);
  const cut = t.split(/\s*[:–—]\s+|\s+-\s+/)[0].replace(/,?\s+(book|volume|vol\.?|part)\s+\d+$/i, '').trim();
  return cut.length >= 3 ? cut : t;
};

/** Letters and digits only, lower case: for comparing titles and names the way people read them. */
const plain = (s: string) => s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * A cover was found; there is none to find; the lookup failed (offline or slow), so stop for now;
 * or not every catalogue could be asked this time (one turned us away), so look again on a later visit.
 */
export type CoverLookup = { url: string } | 'none' | 'failed' | 'later';

async function getJson<T>(url: string): Promise<T | 'failed' | 'busy'> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), COVER_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: abort.signal });
    if (res.status === 429 || res.status === 403) return 'busy'; // over a limit or quota: asking again now won't help
    return res.ok ? ((await res.json()) as T) : 'failed';
  } catch {
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}

type OpenLibraryDoc = { cover_i?: number; title?: string; author_name?: string[] };
const olCover = (id: number) => ({ url: `https://covers.openlibrary.org/b/id/${id}-M.jpg` });

/** Whether a catalogue's author is ours. Surnames are what catalogues agree on ("K.C. Kean", "K. C. Kean" and "Kean, K.C."). */
function sameAuthor(authors: string[] | undefined, author: string) {
  if (!author) return true;
  const surname = plain(author).split(' ').pop() ?? '';
  return (authors ?? []).some((a) => plain(a).split(' ').includes(surname));
}

/** Whether a catalogue's book is the one we mean: the same title (give or take a subtitle) by the same author. */
function sameBook(found: { title?: string; authors?: string[] }, title: string, author: string) {
  const want = plain(shortTitle(title));
  const got = plain(shortTitle(found.title ?? ''));
  if (!want || !got || !(got === want || got.startsWith(want + ' ') || want.startsWith(got + ' '))) return false;
  return sameAuthor(found.authors, author);
}

/** `check`: 'book' needs the title and author to match; 'author' only the author (an ID search is exact, but titles differ between catalogues). */
async function openLibrarySearch(params: Record<string, string>, title: string, author: string, check: 'book' | 'author'): Promise<CoverLookup | 'busy'> {
  const q = new URLSearchParams({ ...params, limit: '10', fields: 'cover_i,title,author_name' });
  const json = await getJson<{ docs?: OpenLibraryDoc[] }>(`https://openlibrary.org/search.json?${q}`);
  if (json === 'failed' || json === 'busy') return json;
  const doc = json.docs?.find((d) => d.cover_i && (check === 'author' ? sameAuthor(d.author_name, author) : sameBook({ title: d.title, authors: d.author_name }, title, author)));
  return doc?.cover_i ? olCover(doc.cover_i) : 'none';
}

/** Once Open Library asks us to slow down, give it a minute. */
let openLibraryBusyUntil = 0;
const OPEN_LIBRARY_REST_MS = 60 * 1000;

/** Asks Open Library each way in turn until one finds the cover. */
async function openLibraryTries(attempts: [Record<string, string>, 'book' | 'author'][], title: string, author: string): Promise<CoverLookup | 'busy'> {
  let failed = false;
  for (const [params, check] of attempts) {
    if (Date.now() < openLibraryBusyUntil) return 'busy';
    const r = await openLibrarySearch(params, title, author, check);
    if (r === 'busy') {
      openLibraryBusyUntil = Date.now() + OPEN_LIBRARY_REST_MS;
      return 'busy';
    }
    if (r === 'failed') failed = true;
    else if (r !== 'none') return r;
  }
  return failed ? 'failed' : 'none';
}

/** Open Library by Goodreads ID: exact, for books imported from Goodreads. */
const openLibraryById = (title: string, author: string, goodreadsId: string | null) =>
  goodreadsId ? openLibraryTries([[{ q: `id_goodreads:${goodreadsId}` }, 'author']], title, author) : Promise.resolve<CoverLookup>('none');

/** Open Library by title and author, then a looser search whose results must still match both. */
function openLibraryByTitle(title: string, author: string) {
  const short = shortTitle(title);
  return openLibraryTries(
    [
      [author ? { title: short, author } : { title: short }, 'book'],
      [{ q: author ? `${short} ${author}` : short }, 'book'],
    ],
    title,
    author
  );
}

/**
 * Google Books has far more indie and ebook-only titles than Open Library. Without a key, every app
 * shares one small daily allowance that is often used up; with EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY set
 * (a key from Google Cloud with the Books API turned on), this app gets its own.
 */
const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY;
/** Once Google Books turns us away, leave it alone for a while rather than ask for every book. */
let googleBusyUntil = 0;
const GOOGLE_REST_MS = 60 * 60 * 1000;

async function googleBooksCover(title: string, author: string): Promise<CoverLookup | 'busy'> {
  if (Date.now() < googleBusyUntil) return 'busy';
  const short = shortTitle(title);
  const q = `intitle:"${short.replace(/"/g, '')}"` + (author ? ` inauthor:"${author.replace(/"/g, '')}"` : '');
  const params = new URLSearchParams({ q, maxResults: '10', printType: 'books', fields: 'items(volumeInfo(title,authors,imageLinks))' });
  if (GOOGLE_KEY) params.set('key', GOOGLE_KEY);
  type Item = { volumeInfo?: { title?: string; authors?: string[]; imageLinks?: { thumbnail?: string; smallThumbnail?: string } } };
  const json = await getJson<{ items?: Item[] }>(`https://www.googleapis.com/books/v1/volumes?${params}`);
  if (json === 'busy') {
    googleBusyUntil = Date.now() + GOOGLE_REST_MS;
    return 'busy';
  }
  if (json === 'failed') return 'failed';
  const links = json.items?.find((i) => i.volumeInfo?.imageLinks && sameBook(i.volumeInfo, title, author))?.volumeInfo?.imageLinks;
  const url = links?.thumbnail ?? links?.smallThumbnail;
  // Served over http with a page-curl effect; ask for https and a flat cover.
  return url ? { url: url.replace(/^http:/, 'https:').replace(/&edge=curl/, '') } : 'none';
}

/**
 * Looks for a book's cover on Open Library, then on Google Books.
 * 'failed': a catalogue couldn't be reached (offline or slow). 'later': one turned us away (over its
 * limit), so this book is worth another look on a later visit, but the others can carry on now.
 */
export async function lookUpCover(title: string, author?: string | null, goodreadsId?: string | null): Promise<CoverLookup> {
  const t = forSearch(title);
  const a = forSearch(author ?? '');
  if (!t) return 'none';
  // Quickest first: the exact Goodreads match, then Google Books (fast, and strong on indie titles),
  // then Open Library's slower title search.
  const byId = await openLibraryById(t, a, goodreadsId ?? null);
  if (typeof byId === 'object') return byId;
  const gb = await googleBooksCover(t, a);
  if (typeof gb === 'object') return gb;
  const byTitle = await openLibraryByTitle(t, a);
  if (typeof byTitle === 'object') return byTitle;
  const ol = byId === 'busy' || byTitle === 'busy' ? 'busy' : byId === 'failed' || byTitle === 'failed' ? 'failed' : 'none';
  if (ol === 'failed' && gb === 'failed') return 'failed';
  if (ol === 'none' && gb === 'none') return 'none';
  // Without a key of its own, Google Books' shared allowance is nearly always used up, so asking
  // again on every visit would only repeat Open Library's answer: settle for it until the usual retry.
  if (ol === 'none' && gb === 'busy' && !GOOGLE_KEY) return 'none';
  return 'later';
}

/** The Goodreads book ID from a book's source key ("goodreads:12345"), if it came from a Goodreads import. */
export const goodreadsIdOf = (sourceKey: string | null | undefined) => sourceKey?.match(/^goodreads:(\d+)$/)?.[1] ?? null;

/** The cover of a book, or null when none is found or the lookup fails. Never throws. */
export async function findCover(title: string, author?: string | null): Promise<string | null> {
  const r = await lookUpCover(title, author);
  return typeof r === 'object' ? r.url : null;
}
