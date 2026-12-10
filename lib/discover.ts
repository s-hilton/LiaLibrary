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

const COVER_TIMEOUT_MS = 8000;

/**
 * The cover of a real edition of a book, looked up on Open Library by title (and author, when given).
 * Resolves to null when nothing has a cover, the search is slow, or the device is offline: never throws.
 */
export async function findCover(title: string, author?: string | null): Promise<string | null> {
  if (!title.trim()) return null;
  const params = new URLSearchParams({ title: title.trim(), limit: '5', fields: 'cover_i' });
  if (author?.trim()) params.set('author', author.trim());
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), COVER_TIMEOUT_MS);
  try {
    const res = await fetch(`https://openlibrary.org/search.json?${params}`, { signal: abort.signal });
    if (!res.ok) return null;
    const json = (await res.json()) as { docs?: { cover_i?: number }[] };
    const id = json.docs?.find((d) => d.cover_i)?.cover_i;
    return id ? `https://covers.openlibrary.org/b/id/${id}-M.jpg` : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Looks up covers for many books, a few at a time so Open Library isn't flooded, calling `onCover` as each is found.
 * Never throws: a book with no cover found keeps its drawn one.
 */
export async function findCovers(
  books: { id: string; title: string; author: string }[],
  onCover: (id: string, coverUrl: string) => Promise<unknown>,
  parallel = 3
) {
  const queue = [...books];
  const worker = async () => {
    for (let b = queue.shift(); b; b = queue.shift()) {
      const url = await findCover(b.title, b.author);
      if (url) await onCover(b.id, url).catch(() => {});
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
}
