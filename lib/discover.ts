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

/** A cover was found, there is none to find, or the lookup failed (offline, slow, or asked to wait). */
export type CoverLookup = { url: string } | 'none' | 'failed';

async function getJson<T>(url: string): Promise<T | 'failed'> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), COVER_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: abort.signal });
    return res.ok ? ((await res.json()) as T) : 'failed';
  } catch {
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}

async function openLibraryCover(title: string, author: string): Promise<CoverLookup> {
  const params = new URLSearchParams({ title, limit: '5', fields: 'cover_i' });
  if (author) params.set('author', author);
  const json = await getJson<{ docs?: { cover_i?: number }[] }>(`https://openlibrary.org/search.json?${params}`);
  if (json === 'failed') return 'failed';
  const id = json.docs?.find((d) => d.cover_i)?.cover_i;
  return id ? { url: `https://covers.openlibrary.org/b/id/${id}-M.jpg` } : 'none';
}

/** Google Books has far more indie and ebook-only titles than Open Library. No key is needed. */
async function googleBooksCover(title: string, author: string): Promise<CoverLookup> {
  const q = `intitle:"${title.replace(/"/g, '')}"` + (author ? ` inauthor:"${author.replace(/"/g, '')}"` : '');
  const params = new URLSearchParams({ q, maxResults: '5', printType: 'books', fields: 'items(volumeInfo/imageLinks)' });
  const json = await getJson<{ items?: { volumeInfo?: { imageLinks?: { thumbnail?: string; smallThumbnail?: string } } }[] }>(
    `https://www.googleapis.com/books/v1/volumes?${params}`
  );
  if (json === 'failed') return 'failed';
  const links = json.items?.find((i) => i.volumeInfo?.imageLinks)?.volumeInfo?.imageLinks;
  const url = links?.thumbnail ?? links?.smallThumbnail;
  // Served over http with a page-curl effect; ask for https and a flat cover.
  return url ? { url: url.replace(/^http:/, 'https:').replace(/&edge=curl/, '') } : 'none';
}

/**
 * Looks for a book's cover on Open Library, then on Google Books. 'failed' means one of them
 * couldn't be asked (offline, slow, or too many requests), so it's worth trying again later.
 */
export async function lookUpCover(title: string, author?: string | null): Promise<CoverLookup> {
  const t = forSearch(title);
  const a = forSearch(author ?? '');
  if (!t) return 'none';
  const ol = await openLibraryCover(t, a);
  if (ol !== 'none' && ol !== 'failed') return ol;
  const gb = await googleBooksCover(t, a);
  if (gb !== 'none' && gb !== 'failed') return gb;
  return ol === 'failed' || gb === 'failed' ? 'failed' : 'none';
}

/** The cover of a book, or null when none is found or the lookup fails. Never throws. */
export async function findCover(title: string, author?: string | null): Promise<string | null> {
  const r = await lookUpCover(title, author);
  return typeof r === 'object' ? r.url : null;
}
