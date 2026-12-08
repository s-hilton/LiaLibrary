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
