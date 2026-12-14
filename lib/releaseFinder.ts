// Release dates in the background, while the library is open:
//
// 1. Looks up the release date of every book without one (and looks again now and then at books
//    still to come, since release days move). A date you typed yourself is never changed. It works
//    in bulk, quickest first, so a whole library takes about a minute rather than an hour:
//    a. every book at once against the shared memory of dates any library has found
//       (lib/releaseCache.ts);
//    b. every book imported from Goodreads at once on Hardcover, by Goodreads ID;
//    c. the rest on Hardcover, twenty searches to a request;
//    d. only books Hardcover has no exact day for, on Google Books and Open Library, a few at a time.
// 2. Notices when a book you were waiting for comes out, which starts its week of glowing on the
//    shelf and floating in a bubble in the podium room (lib/releases.ts).
import { useEffect, useRef } from 'react';

import { goodreadsIdOf, hardcoverQuery, releaseAmong, releaseFromOtherCatalogues } from './discover';
import { hardcoverReleases, hardcoverSearchMany, SEARCH_BATCH } from './hardcover';
import { useLibrary } from './library';
import { cachedReleases } from './releaseCache';
import { isExactDay, isReleased, localDate, normalizeReleaseDate, releasePatch, useToday, waitedFor } from './releases';
import type { Book } from './types';

/** A book whose date wasn't found is looked for again after this long (catalogues fill in over time). */
const RETRY_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
/** A book still to come is checked this often, in case its release day moved. */
const UPCOMING_RECHECK_MS = 3 * 24 * 60 * 60 * 1000;
/** Pause between Hardcover requests, inside its limit of about one a second. */
const HARDCOVER_GAP_MS = 1100;
/** Books looked up on Google Books and Open Library at the same time, and the pause between one worker's books. */
const WORKERS = 3;
const GAP_MS = 300;
/** After a failed lookup (offline, busy), that worker waits this long before its next book. */
const BACKOFF_MS = 5 * 1000;
/** This many failures in a row means offline: leave the rest for the next visit. */
const MAX_FAILURES = 4;
/** Dates saved at the same time. */
const SAVE_BATCH = 10;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function needsReleaseDate(b: Book, now = Date.now(), today = localDate()) {
  if (b.release_manual) return false;
  const checked = b.release_checked_at ? Date.parse(b.release_checked_at) : 0;
  if (!b.release_date) return now - checked > RETRY_AFTER_MS;
  return !isReleased(b.release_date, today) && now - checked > UPCOMING_RECHECK_MS;
}

export function useReleaseFinder() {
  const { books, library, updateBook } = useLibrary();
  const today = useToday();
  const running = useRef<object | null>(null);
  /** Books already looked at this visit, so a failure can't loop. */
  const tried = useRef(new Set<string>());
  /** Books already marked as noticed this visit. */
  const noticed = useRef(new Set<string>());
  const latest = useRef({ books, updateBook });
  useEffect(() => {
    latest.current = { books, updateBook };
  });

  const userId = library?.user_id;
  // Read during render on purpose: the sets only stop a failed lookup from being retried this visit.
  // eslint-disable-next-line react-hooks/refs, react-hooks/purity
  const anyWaiting = books.some((b) => needsReleaseDate(b, Date.now(), today) && !tried.current.has(b.id));

  // A run belongs to one signed-in reader: signing out (or switching account) stops it.
  useEffect(
    () => () => {
      running.current = null;
    },
    [userId]
  );

  // 1. Look up dates. A run starts whenever books are waiting and none is in progress, and carries on
  // through the library's updates (each date saved changes `anyWaiting`, which mustn't stop it).
  useEffect(() => {
    if (!userId || !anyWaiting || running.current) return;
    const run = {};
    running.current = run;
    const isStopped = () => running.current !== run;
    const current = (id: string) => latest.current.books.find((b) => b.id === id);

    /** Saves what was found for a book (null: nothing), unless you typed a date meanwhile. */
    const save = async (id: string, found: string | null) => {
      const now = current(id);
      if (!now || now.release_manual) return;
      const checked = { release_checked_at: new Date().toISOString() };
      const date = normalizeReleaseDate(found);
      // A book that already has a date only takes a new one that's exact to the day (a moved release
      // day), never a vaguer one.
      const take = date && date !== now.release_date && (!now.release_date || isExactDay(date));
      await latest.current.updateBook(id, take ? { ...releasePatch(date, false), ...checked } : checked).catch(() => {});
    };
    const saveAll = async (found: [string, string | null][]) => {
      for (let i = 0; i < found.length && !isStopped(); i += SAVE_BATCH) {
        await Promise.all(found.slice(i, i + SAVE_BATCH).map(([id, date]) => save(id, date)));
      }
    };

    (async () => {
      let books = latest.current.books.filter((b) => needsReleaseDate(b) && !tried.current.has(b.id));
      books.forEach((b) => tried.current.add(b.id));
      /** Books settled with an exact day leave the queue; the rest go on to the next step. */
      const settle = async (found: Map<string, string>) => {
        const exact = [...found].filter(([, d]) => isExactDay(normalizeReleaseDate(d)));
        await saveAll(exact);
        const done = new Set(exact.map(([id]) => id));
        books = books.filter((b) => !done.has(b.id));
      };
      /** The best date heard of so far for books still in the queue (a year, say), kept for the last step. */
      const partial = new Map<string, string>();
      const note = (found: Map<string, string>) => {
        for (const [id, d] of found) if (!isExactDay(normalizeReleaseDate(d))) partial.set(id, d);
      };

      // a. The shared memory.
      if (books.length) {
        const dates = await cachedReleases(books);
        if (isStopped()) return;
        const found = new Map(books.flatMap((b, i) => (dates[i] ? [[b.id, dates[i]!] as const] : [])));
        note(found);
        await settle(found);
      }

      // b. Goodreads books on Hardcover, all at once.
      const goodreads = books.filter((b) => goodreadsIdOf(b.source_key));
      if (goodreads.length && !isStopped()) {
        const dates = await hardcoverReleases(goodreads.map((b) => goodreadsIdOf(b.source_key)!));
        if (isStopped()) return;
        if (dates) {
          const found = new Map(goodreads.flatMap((b) => {
            const d = dates.get(goodreadsIdOf(b.source_key)!);
            return d ? [[b.id, d] as const] : [];
          }));
          note(found);
          await settle(found);
        }
      }

      // c. The rest on Hardcover, a batch of searches to a request.
      const searched = [...books];
      for (let i = 0; i < searched.length && !isStopped(); i += SEARCH_BATCH) {
        const batch = searched.slice(i, i + SEARCH_BATCH);
        const results = await hardcoverSearchMany(batch.map((b) => hardcoverQuery(b.title, b.author)));
        if (isStopped()) return;
        if (!results) break; // Hardcover can't be asked: the other catalogues take the rest
        const found = new Map(batch.flatMap((b, j) => {
          const d = releaseAmong(results[j], b.title, b.author);
          return d ? [[b.id, d] as const] : [];
        }));
        note(found);
        await settle(found);
        await sleep(HARDCOVER_GAP_MS);
      }

      // d. Whatever is left on Google Books and Open Library, a few at a time.
      let failures = 0;
      const queue = [...books];
      const worker = async () => {
        for (let b = queue.shift(); b && !isStopped() && failures < MAX_FAILURES; b = queue.shift()) {
          const found = await releaseFromOtherCatalogues(b.title, b.author, partial.get(b.id) ?? null);
          if (isStopped()) return;
          if (found === 'failed') {
            // Not marked as looked for, so it's tried again on the next visit.
            failures++;
            await sleep(BACKOFF_MS);
            continue;
          }
          failures = 0;
          await save(b.id, found === 'none' ? null : found.date);
          await sleep(GAP_MS);
        }
      };
      await Promise.all(Array.from({ length: WORKERS }, worker));
    })().finally(() => {
      if (running.current === run) running.current = null;
    });
  }, [userId, anyWaiting]);

  // 2. Notice books you were waiting for that are out now: their week of celebration starts today.
  // eslint-disable-next-line react-hooks/refs
  const newlyOut = books.filter((b) => waitedFor(b) && isReleased(b.release_date, today) && !b.release_noticed_at && !b.release_popped && !noticed.current.has(b.id));
  const newlyOutKey = newlyOut.map((b) => b.id).join(',');
  useEffect(() => {
    if (!userId || !newlyOutKey) return;
    const at = new Date().toISOString();
    for (const id of newlyOutKey.split(',')) {
      noticed.current.add(id);
      latest.current.updateBook(id, { release_noticed_at: at }).catch(() => noticed.current.delete(id));
    }
  }, [userId, newlyOutKey]);
}
