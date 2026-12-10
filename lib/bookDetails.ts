// What Discover shows when you tap a book: its synopsis and what readers make of it, gathered from
// whichever catalogue it came from and filled in from the other where that one is silent.
import { GOOGLE_KEY, sameBook } from './discover';

export type BookDetails = {
  synopsis: string | null;
  /** Average reader rating out of 5, and how many ratings it's from. */
  rating: number | null;
  ratingCount: number | null;
  /** Open Library readers: how many want to read it, are reading it, have read it. */
  wantToRead: number | null;
  reading: number | null;
  haveRead: number | null;
  pages: number | null;
  published: string | null;
  publisher: string | null;
  /** Subjects as the catalogue files them ("Fantasy", "Vampires", …), a handful at most. */
  subjects: string[];
  /** Where the details came from, for crediting them. */
  sources: ('Open Library' | 'Google Books')[];
};

const TIMEOUT_MS = 10000;

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T | null> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  const stop = () => abort.abort();
  signal?.addEventListener('abort', stop);
  try {
    const res = await fetch(url, { signal: abort.signal });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

/** Catalogue descriptions come as HTML (Google) or Markdown-ish text with source notes (Open Library). Plain paragraphs only. */
export function cleanSynopsis(text: string | null | undefined): string | null {
  if (!text) return null;
  const t = text
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*p\s*>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // [link text](url) → link text
    .replace(/\r/g, '')
    .split(/\n-{3,}\n|\n\*\*Contains\*\*|\n\(\[source\]/i)[0] // Open Library's trailing "----------" notes and sources
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return t || null;
}

const empty = (): BookDetails => ({
  synopsis: null,
  rating: null,
  ratingCount: null,
  wantToRead: null,
  reading: null,
  haveRead: null,
  pages: null,
  published: null,
  publisher: null,
  subjects: [],
  sources: [],
});

/** Fills in only what `into` is missing. */
function merge(into: BookDetails, from: Partial<BookDetails>, source: BookDetails['sources'][number]) {
  let used = false;
  for (const k of Object.keys(from) as (keyof BookDetails)[]) {
    if (k === 'sources') continue;
    const v = from[k];
    const has = Array.isArray(into[k]) ? (into[k] as string[]).length > 0 : into[k] != null;
    const gives = Array.isArray(v) ? v.length > 0 : v != null;
    if (!has && gives) {
      (into as Record<string, unknown>)[k] = v;
      used = true;
    }
  }
  if (used && !into.sources.includes(source)) into.sources.push(source);
}

const pickSubjects = (list: string[] | undefined) =>
  [...new Set((list ?? []).flatMap((s) => s.split('/')).map((s) => s.trim()).filter((s) => s && s.length < 40 && !/^fiction$|general|^nyt:|accessible book|protected daisy|in library|large type/i.test(s)))].slice(0, 6);

async function openLibraryWork(workKey: string, signal?: AbortSignal): Promise<Partial<BookDetails>> {
  type Work = { description?: string | { value?: string }; subjects?: string[]; first_publish_date?: string };
  const [work, ratings, shelves] = await Promise.all([
    getJson<Work>(`https://openlibrary.org${workKey}.json`, signal),
    getJson<{ summary?: { average?: number; count?: number } }>(`https://openlibrary.org${workKey}/ratings.json`, signal),
    getJson<{ counts?: { want_to_read?: number; currently_reading?: number; already_read?: number } }>(`https://openlibrary.org${workKey}/bookshelves.json`, signal),
  ]);
  const description = typeof work?.description === 'string' ? work.description : work?.description?.value;
  const count = ratings?.summary?.count ?? 0;
  return {
    synopsis: cleanSynopsis(description),
    rating: count > 0 && ratings?.summary?.average ? ratings.summary.average : null,
    ratingCount: count > 0 ? count : null,
    wantToRead: shelves?.counts?.want_to_read ?? null,
    reading: shelves?.counts?.currently_reading ?? null,
    haveRead: shelves?.counts?.already_read ?? null,
    published: work?.first_publish_date ?? null,
    subjects: pickSubjects(work?.subjects),
  };
}

type GoogleVolumeInfo = {
  title?: string;
  authors?: string[];
  description?: string;
  averageRating?: number;
  ratingsCount?: number;
  pageCount?: number;
  publishedDate?: string;
  publisher?: string;
  categories?: string[];
};

const fromGoogle = (v: GoogleVolumeInfo | undefined): Partial<BookDetails> =>
  v
    ? {
        synopsis: cleanSynopsis(v.description),
        rating: v.ratingsCount ? (v.averageRating ?? null) : null,
        ratingCount: v.ratingsCount || null,
        pages: v.pageCount || null,
        published: v.publishedDate ?? null,
        publisher: v.publisher ?? null,
        subjects: pickSubjects(v.categories),
      }
    : {};

const withKey = (params: URLSearchParams) => {
  if (GOOGLE_KEY) params.set('key', GOOGLE_KEY);
  return params;
};

async function googleVolume(id: string, signal?: AbortSignal) {
  const json = await getJson<{ volumeInfo?: GoogleVolumeInfo }>(`https://www.googleapis.com/books/v1/volumes/${encodeURIComponent(id)}?${withKey(new URLSearchParams())}`, signal);
  return fromGoogle(json?.volumeInfo);
}

/** The same book on Google Books, found by title and author, for whatever Open Library doesn't say. */
async function googleByTitle(title: string, author: string, signal?: AbortSignal) {
  const q = `intitle:"${title.replace(/"/g, '')}"` + (author ? ` inauthor:"${author.split(',')[0].replace(/"/g, '')}"` : '');
  const params = withKey(new URLSearchParams({ q, maxResults: '5', printType: 'books' }));
  const json = await getJson<{ items?: { volumeInfo?: GoogleVolumeInfo }[] }>(`https://www.googleapis.com/books/v1/volumes?${params}`, signal);
  return fromGoogle(json?.items?.find((i) => i.volumeInfo && sameBook(i.volumeInfo, title, author.split(',')[0]))?.volumeInfo);
}

/** The same book on Open Library, found by title and author, for its reader counts and ratings. */
async function openLibraryByTitle(title: string, author: string, signal?: AbortSignal) {
  const params = new URLSearchParams({ title, limit: '5', fields: 'key,title,author_name' });
  if (author) params.set('author', author.split(',')[0]);
  const json = await getJson<{ docs?: { key: string; title?: string; author_name?: string[] }[] }>(`https://openlibrary.org/search.json?${params}`, signal);
  const doc = json?.docs?.find((d) => sameBook({ title: d.title, authors: d.author_name }, title, author.split(',')[0]));
  return doc ? openLibraryWork(doc.key, signal) : {};
}

/**
 * A book's details from the catalogue its Discover result came from (`key` is an Open Library work
 * like "/works/OL123W" or "google:<volume id>"), filled in from the other catalogue.
 * Never throws: whatever can't be found is left empty.
 */
export async function getBookDetails(key: string, title: string, author: string, signal?: AbortSignal): Promise<BookDetails> {
  const details = empty();
  const fromOpenLibrary = key.startsWith('/works/');
  const google = key.match(/^google:(.+)$/)?.[1];
  const [own, other] = await Promise.all([
    fromOpenLibrary ? openLibraryWork(key, signal) : google ? googleVolume(google, signal) : Promise.resolve({}),
    fromOpenLibrary ? googleByTitle(title, author, signal) : openLibraryByTitle(title, author, signal),
  ]);
  merge(details, own, fromOpenLibrary ? 'Open Library' : 'Google Books');
  merge(details, other, fromOpenLibrary ? 'Google Books' : 'Open Library');
  return details;
}
