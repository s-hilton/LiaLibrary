// Finding the same book twice on one bookcase, and merging the copies into one. Pure functions only.
//
// The same book may sit on different bookcases, but never twice on one, unless the copies are
// different versions: a different edition ("Special edition", "Signed"), set on the book or named
// in its title.
import { hasProgress } from './queries';
import type { Book } from './types';

/** Words that make a bracketed part of a title name a version rather than a series. */
const VERSION_WORDS = /edition|deluxe|special|collector|anniversary|illustrated|signed|sprayed|exclusive|limited|annotated|hardcover|hardback|paperback|audio|ebook|kindle|bonus|omnibus|box(ed)? ?set|translation|\buk\b|\bus\b/i;
/** A bracketed part that only says where a book sits in its series: "(Shadow War Academy Book 2)", "(…, #1)". */
const SERIES_NOTE = /#\s*\d|\bbook\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b|\bseries\b|\bvol(ume)?\.?\s*\d|\bnovella\b/i;

const squash = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '');

/** A title with series notes taken off the end, so "Shadow Fated (Shadow War Academy Book 2)" matches "Shadow Fated". */
export function titleKey(title: string): string {
  let t = title.trim();
  for (;;) {
    const m = t.match(/\s*[([]([^()[\]]*)[)\]]\s*$/);
    if (!m || VERSION_WORDS.test(m[1]) || !SERIES_NOTE.test(m[1])) break;
    t = t.slice(0, m.index).trim();
  }
  return squash(t);
}

/** Copies with the same key on the same bookcase are the same book. */
export const duplicateKey = (b: Pick<Book, 'title' | 'author' | 'edition'>) =>
  `${titleKey(b.title)}|${squash(b.author)}|${squash(b.edition ?? '')}`;

/** Every set of copies of one book on one bookcase (each set has two or more). */
export function duplicateGroups(books: Book[]): Book[][] {
  const groups = new Map<string, Book[]>();
  for (const b of books) {
    if (!titleKey(b.title)) continue;
    const k = `${b.status}|${duplicateKey(b)}`;
    groups.set(k, [...(groups.get(k) ?? []), b]);
  }
  return [...groups.values()].filter((g) => g.length > 1);
}

/** How much a copy holds, to keep the fullest one. */
const richness = (b: Book) =>
  (b.cover_url ? 2 : 0) + (b.rating != null ? 2 : 0) + (hasProgress(b) ? 2 : 0) +
  b.tagIds.length + (b.spice != null ? 1 : 0) + (b.genre ? 1 : 0) + (b.total_pages ? 1 : 0) + (b.finished_on ? 1 : 0) + (b.owned ? 1 : 0) + (b.signed ? 1 : 0);

/**
 * Which copy to keep (the one on the podium, else the fullest, else the first added) and what to
 * fill in on it from the others: anything it lacks, every tag, the furthest reading progress, and
 * owned if any copy is owned.
 */
export function planMerge(group: Book[], podiumId: string | null) {
  const sorted = [...group].sort((a, b) => (b.id === podiumId ? 1 : 0) - (a.id === podiumId ? 1 : 0) || richness(b) - richness(a) || a.created_at.localeCompare(b.created_at));
  const [keep, ...drop] = sorted;
  const patch: Partial<Book> = {};
  const fill = <K extends 'cover_url' | 'rating' | 'spice' | 'genre' | 'total_pages' | 'finished_on' | 'source_key'>(k: K) => {
    if (keep[k] != null) return;
    const from = drop.find((b) => b[k] != null);
    if (from) (patch as Record<K, Book[K]>)[k] = from[k];
  };
  (['cover_url', 'rating', 'spice', 'genre', 'total_pages', 'finished_on', 'source_key'] as const).forEach(fill);
  if (!keep.owned && drop.some((b) => b.owned)) patch.owned = true;
  const signed = [keep, ...drop].find((b) => b.signed && b.signed_where) ?? [keep, ...drop].find((b) => b.signed);
  if (signed && (!keep.signed || (!keep.signed_where && signed.signed_where))) {
    patch.signed = true;
    patch.signed_where = signed.signed_where;
  }
  const all = [keep, ...drop];
  if (all.some((b) => b.multiple_copies)) {
    const counts = all.map((b) => b.copy_count).filter((n): n is number => n != null);
    const links = [...new Set(all.flatMap((b) => b.copy_links))].slice(0, 20);
    const count = counts.length ? Math.max(...counts) : null;
    if (!keep.multiple_copies || count !== keep.copy_count || links.length !== keep.copy_links.length) {
      patch.multiple_copies = true;
      patch.copy_count = count;
      patch.copy_links = links;
    }
  }
  // Reading progress: whichever copy was read most recently.
  const latest = [keep, ...drop].filter((b) => b.progress_updated_at).sort((a, b) => b.progress_updated_at!.localeCompare(a.progress_updated_at!))[0];
  if (latest && latest.id !== keep.id) {
    patch.progress_page = latest.progress_page;
    patch.progress_percent = latest.progress_percent;
    patch.progress_minutes = latest.progress_minutes;
    patch.progress_time_kind = latest.progress_time_kind;
    if (latest.total_minutes != null) patch.total_minutes = latest.total_minutes;
    patch.progress_updated_at = latest.progress_updated_at;
  }
  const tagIds = [...new Set([keep, ...drop].flatMap((b) => b.tagIds))];
  return { keep, drop, patch, tagIds };
}
