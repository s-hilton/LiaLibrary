// Spice levels for books: Readark's free ratings first, then an AI estimate from what's said about the book online.
// Readark (https://readark.app/developers/) rates dark romance 1–5 and asks for a visible credit link where its
// ratings are shown, and for about one request a second. The estimate comes from the `estimate-spice` edge function.
import { supabase } from './supabase';

/** Where a book's spice came from: Readark, an AI estimate, or (null) you. */
export type SpiceSource = 'readark' | 'ai';

/** A spice level was found, nothing could be found, or the lookup failed (offline, busy, or not set up). */
export type SpiceLookup = { spice: number; source: SpiceSource; note?: string } | 'none' | 'failed';

export const READARK_URL = 'https://readark.app';
const READARK_API = 'https://readark.app/wp-json/readark/v1/books';
const TIMEOUT_MS = 12 * 1000;

type ReadarkBook = { title: string; author?: string; authors?: { name: string }[]; spice?: number };

/** Lowercase letters and digits only, single-spaced: for comparing titles and names. */
const plain = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** A title without its subtitle or series note: "Saving Grace: A Paranormal Romance (State of Grace)" → "saving grace". */
export const mainTitle = (title: string) => plain(title.replace(/\s*[([].*$/, '').replace(/\s*:.*$/, '') || title);

/** Surnames are enough to tell authors apart, and survive "K.C. Kean" vs "KC Kean". */
const surname = (name: string) => plain(name).split(' ').filter(Boolean).pop() ?? '';

/** Whether a Readark entry is this book: same main title, and (when we know the author) the same author. */
export function sameBook(entry: ReadarkBook, title: string, author: string) {
  if (mainTitle(entry.title) !== mainTitle(title)) return false;
  const want = surname(author);
  if (!want) return true;
  const names = [entry.author ?? '', ...(entry.authors ?? []).map((a) => a.name)];
  return names.some((n) => surname(n) === want);
}

/** Readark's own spice rating only (no estimate): quick, for browsing books you don't have yet. */
export const readarkSpice = (title: string, author: string) => readark(title, author);

async function readark(title: string, author: string): Promise<SpiceLookup> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const q = new URLSearchParams({ search: mainTitle(title), per_page: '20' });
    const res = await fetch(`${READARK_API}?${q}`, { signal: abort.signal });
    if (!res.ok) return 'failed';
    const data = (await res.json()) as { books?: ReadarkBook[] };
    // 0 means Readark hasn't rated it yet.
    const match = (data.books ?? []).find((b) => sameBook(b, title, author) && (b.spice ?? 0) > 0);
    return match ? { spice: Math.round(match.spice!), source: 'readark' } : 'none';
  } catch {
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}

async function estimate(title: string, author: string): Promise<SpiceLookup> {
  try {
    const { data, error } = await supabase.functions.invoke('estimate-spice', { body: { title, author } });
    if (error || !data) return 'failed';
    const { spice, note } = data as { spice: number | null; note?: string };
    if (spice == null) return 'none';
    return { spice: Math.max(0, Math.min(5, Math.round(spice))), source: 'ai', note };
  } catch {
    return 'failed';
  }
}

/** Looks a book's spice up on Readark, and estimates it when Readark doesn't have it. */
export async function findSpice(title: string, author: string): Promise<SpiceLookup> {
  const rated = await readark(title, author);
  if (rated !== 'none') return rated;
  return estimate(title, author);
}

/** A book with no spice found is looked for again after this long (new reviews and ratings appear). */
const RETRY_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

export const needsSpice = (b: { spice: number | null; spice_checked_at: string | null }, now = Date.now()) =>
  b.spice == null && (!b.spice_checked_at || now - Date.parse(b.spice_checked_at) > RETRY_AFTER_MS);

/** Books being looked up right now (by the background finder or straight after adding), so none is done twice. */
export const spiceInFlight = new Set<string>();

/** The columns to save for a lookup's result, or null to leave the book as it is and try again later. */
export function spicePatch(found: SpiceLookup) {
  const now = new Date().toISOString();
  if (found === 'failed') return null;
  if (found === 'none') return { spice_checked_at: now };
  return { spice: found.spice, spice_source: found.source, spice_checked_at: now };
}
