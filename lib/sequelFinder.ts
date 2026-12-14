// "More to come": keeps an eye out, while the library is open, for the next book after ones you've read
// and marked as having more to come (books.sequel_awaited_at). Once a catalogue lists it, it's saved in
// books.sequel_found and shown in Discover, under "Waiting for what's next".
//
// Asks Hardcover (lib/hardcover.ts), which lists series and their order and has indie and upcoming
// books early:
//   1. finds the book you read, to learn its series and its place in it;
//   2. in a series: the next book in it (the lowest place after yours that isn't in your library);
//      no series: a book by the same author that is announced after you asked, or not out yet.
import { useEffect, useRef } from 'react';

import { forSearch, hardcoverQuery, plain, sameAuthor, sameBook, shortTitle } from './discover';
import { hardcoverSearch, type HardcoverBook } from './hardcover';
import { useLibrary } from './library';
import { isReleased, localDate, normalizeReleaseDate } from './releases';
import type { Book, SequelFound } from './types';

/** Still waiting for news: ask again this often. */
const RECHECK_MS = 3 * 24 * 60 * 60 * 1000;
/** Found already: look again now and then for a firmer date or a cover. */
const FOUND_RECHECK_MS = 7 * 24 * 60 * 60 * 1000;
/** Pause between Hardcover requests, inside its limit of about one a second. */
const GAP_MS = 1100;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function needsSequelCheck(b: Book, now = Date.now()) {
  if (!b.sequel_awaited_at) return false;
  const checked = b.sequel_checked_at ? Date.parse(b.sequel_checked_at) : 0;
  return now - checked > (b.sequel_found ? FOUND_RECHECK_MS : RECHECK_MS);
}

const titleKey = (t: string) => plain(shortTitle(forSearch(t)));
const dateOf = (b: HardcoverBook) => normalizeReleaseDate(b.release_date ?? (b.release_year ? String(b.release_year) : null));

/** The same book listed twice (editions): the first, which Hardcover ranks highest. */
function distinct(books: HardcoverBook[]) {
  const seen = new Set<string>();
  return books.filter((b) => {
    const k = titleKey(b.title);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

const toFound = (b: HardcoverBook, author: string): SequelFound => ({
  title: b.title,
  author: b.authors[0] ?? author,
  released: dateOf(b),
  cover: b.cover && /^https:\/\//.test(b.cover) ? b.cover : null,
  series: b.series ?? null,
  position: b.series_position ?? null,
  key: b.id ? `hardcover:${b.id}` : `title:${titleKey(b.title)}`,
});

/**
 * The next book after `book`, as Hardcover lists it: found, not listed yet (null), or 'failed' if
 * Hardcover couldn't be asked. `owned` holds the title keys of every book in your library.
 */
export async function findSequel(book: Book, owned: Set<string>, today = localDate()): Promise<SequelFound | null | 'failed'> {
  const author = forSearch(book.author ?? '');
  const self = await hardcoverSearch(hardcoverQuery(book.title, book.author), 10);
  if (!self) return 'failed';
  const me = self.find((b) => sameBook(b, forSearch(book.title), author));
  const mine = titleKey(book.title);
  const isNew = (b: HardcoverBook) => sameAuthor(b.authors, author) && titleKey(b.title) !== mine && !owned.has(titleKey(b.title));

  if (me?.series) {
    await sleep(GAP_MS);
    const found = await hardcoverSearch(`${me.series} ${author}`.trim(), 25);
    if (!found) return 'failed';
    const series = plain(me.series);
    const after = me.series_position ?? -Infinity;
    const next = distinct(found)
      .filter((b) => isNew(b) && b.series && plain(b.series) === series && b.series_position != null && b.series_position > after)
      .sort((a, b) => a.series_position! - b.series_position!)[0];
    return next ? toFound(next, book.author) : null;
  }

  // No series: a book by the same author announced since you asked, or still to come.
  if (!author) return null;
  await sleep(GAP_MS);
  const found = await hardcoverSearch(author, 25);
  if (!found) return 'failed';
  const since = (book.sequel_awaited_at ?? '').slice(0, 10);
  const mineDate = me ? dateOf(me) : book.release_date;
  const next = distinct(found)
    .filter((b) => {
      const d = dateOf(b);
      if (!isNew(b) || !d || d.length < 7) return false; // a year alone is too vague to call it new
      return (!isReleased(d, today) || d >= since) && (!mineDate || d > mineDate);
    })
    .sort((a, b) => dateOf(a)!.localeCompare(dateOf(b)!))[0];
  return next ? toFound(next, book.author) : null;
}

export function useSequelFinder() {
  const { books, library, updateBook } = useLibrary();
  const running = useRef<object | null>(null);
  /** Books already asked about this visit, so a failure can't loop. */
  const tried = useRef(new Set<string>());
  const latest = useRef({ books, updateBook });
  useEffect(() => {
    latest.current = { books, updateBook };
  });

  const userId = library?.user_id;
  // eslint-disable-next-line react-hooks/refs, react-hooks/purity
  const anyWaiting = books.some((b) => needsSequelCheck(b, Date.now()) && !tried.current.has(b.id));

  useEffect(
    () => () => {
      running.current = null;
    },
    [userId]
  );

  useEffect(() => {
    if (!userId || !anyWaiting || running.current) return;
    const run = {};
    running.current = run;
    const isStopped = () => running.current !== run;

    (async () => {
      const queue = latest.current.books.filter((b) => needsSequelCheck(b) && !tried.current.has(b.id));
      queue.forEach((b) => tried.current.add(b.id));
      for (const b of queue) {
        if (isStopped()) return;
        const owned = new Set(latest.current.books.map((x) => titleKey(x.title)));
        const found = await findSequel(b, owned);
        if (isStopped()) return;
        if (found === 'failed') return; // offline or busy: try again next visit
        const now = latest.current.books.find((x) => x.id === b.id);
        if (!now?.sequel_awaited_at) continue; // you stopped watching meanwhile
        // Something found before stays, unless this look found something (a firmer date, say).
        const patch = { sequel_checked_at: new Date().toISOString(), ...(found ? { sequel_found: found } : {}) };
        await latest.current.updateBook(b.id, patch).catch(() => {});
        await sleep(GAP_MS);
      }
    })().finally(() => {
      if (running.current === run) running.current = null;
    });
  }, [userId, anyWaiting]);
}
