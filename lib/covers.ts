// Finds covers for books that don't have one, quietly in the background while the library is open,
// picking up where it left off next time. After a big Goodreads import it works through every book:
//
// 1. All of them at once against the shared memory of covers (lib/coverCache.ts), which every
//    library teaches: any book someone else has already found a cover for gets it straight away.
//    Books imported from Goodreads are also asked about all at once on Hardcover (lib/hardcover.ts),
//    by Goodreads ID, once a visit: even ones the catalogues found nothing for before, since Hardcover
//    has most of the indie books they miss.
// 2. The rest in the catalogues, a few books at a time, so even a library of several hundred
//    books is done within minutes. A catalogue that turns the app away only means those books get
//    another look on a later visit, never that the rest are left unlooked-for.
import { useEffect, useRef } from 'react';

import { cachedCovers } from './coverCache';
import { goodreadsIdOf, lookUpCover } from './discover';
import { hardcoverCovers } from './hardcover';
import { useLibrary } from './library';
import type { Book } from './types';

/** A book with no cover found is looked for again after this long (catalogues add covers over time). */
const RETRY_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
/** Books looked up in the catalogues at the same time. */
const WORKERS = 3;
/** Pause between one worker's books, to stay inside the catalogues' limits. */
const GAP_MS = 300;
/** After a failed lookup (offline or slow), that worker waits this long before its next book. */
const BACKOFF_MS = 5 * 1000;
/** This many failures in a row means offline: leave the rest for the next visit. */
const MAX_FAILURES = 4;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const needsCover = (b: Book, now = Date.now()) =>
  !b.cover_url && (!b.cover_checked_at || now - Date.parse(b.cover_checked_at) > RETRY_AFTER_MS);

export function useCoverFinder() {
  const { books, library, updateBook } = useLibrary();
  /** The run in progress, if any. */
  const running = useRef<object | null>(null);
  /** Books already looked at this visit, so a failure can't loop. */
  const tried = useRef(new Set<string>());
  /** Books already asked about in the shared memory this visit. */
  const remembered = useRef(new Set<string>());
  const latest = useRef({ books, updateBook, userId: library?.user_id });
  useEffect(() => {
    latest.current = { books, updateBook, userId: library?.user_id };
  });

  const userId = library?.user_id;

  // Hardcover by Goodreads ID: every Goodreads book still without a cover, in one request a visit.
  const hardcoverAsked = useRef(new Set<string>());
  // Changes whenever a Goodreads book gains or loses its cover; the effect skips the ones already asked about.
  const hardcoverWaiting = books.filter((b) => !b.cover_url && goodreadsIdOf(b.source_key)).length;
  useEffect(() => {
    if (!userId || !hardcoverWaiting) return;
    const wanted = latest.current.books.filter((b) => !b.cover_url && goodreadsIdOf(b.source_key) && !hardcoverAsked.current.has(b.id));
    if (!wanted.length) return;
    wanted.forEach((b) => hardcoverAsked.current.add(b.id));
    // Each cover saved changes the count above; that must not stop this run, only signing out does.
    const stopped = () => latest.current.userId !== userId;
    (async () => {
      const covers = await hardcoverCovers(wanted.map((b) => goodreadsIdOf(b.source_key)!));
      if (!covers || stopped()) return;
      const hits = wanted.flatMap((b) => {
        const url = covers.get(goodreadsIdOf(b.source_key)!);
        return url ? [[b.id, url] as const] : [];
      });
      for (let i = 0; i < hits.length && !stopped(); i += 10) {
        await Promise.all(
          hits.slice(i, i + 10).map(([id, url]) => {
            // Only if it's still without one: the catalogue search may have found one meanwhile.
            const now = latest.current.books.find((b) => b.id === id);
            return now && !now.cover_url ? latest.current.updateBook(id, { cover_url: url, cover_checked_at: new Date().toISOString() }).catch(() => {}) : null;
          })
        );
      }
    })();
  }, [userId, hardcoverWaiting]);
  // A run starts whenever books are waiting and none is in progress (a new book, or an import, adds to
  // the count); it carries on through the library's updates and picks up books added meanwhile.
  const waiting = books.filter((b) => needsCover(b)).length;

  // A run belongs to one signed-in reader: signing out (or switching account) stops it.
  useEffect(
    () => () => {
      running.current = null;
    },
    [userId]
  );

  useEffect(() => {
    if (!userId || !waiting || running.current) return;
    const run = {};
    running.current = run;
    const isStopped = () => running.current !== run;
    const save = (id: string, url: string | null) =>
      latest.current
        .updateBook(id, url ? { cover_url: url, cover_checked_at: new Date().toISOString() } : { cover_checked_at: new Date().toISOString() })
        .catch(() => {});

    (async () => {
      // 1. Everything waiting, against the shared memory, in one go.
      const fresh = latest.current.books.filter((b) => needsCover(b) && !remembered.current.has(b.id));
      fresh.forEach((b) => remembered.current.add(b.id));
      if (fresh.length) {
        const urls = await cachedCovers(fresh);
        if (isStopped()) return;
        const hits = fresh.map((b, i) => [b, urls[i]] as const).filter(([, url]) => url);
        for (const [b] of hits) tried.current.add(b.id);
        for (let i = 0; i < hits.length && !isStopped(); i += 10) {
          await Promise.all(hits.slice(i, i + 10).map(([b, url]) => save(b.id, url)));
        }
      }

      // 2. The rest in the catalogues, newest first, so books you've just added get covers soonest.
      let failures = 0;
      const next = () => {
        const b = [...latest.current.books].reverse().find((x) => needsCover(x) && !tried.current.has(x.id));
        if (b) tried.current.add(b.id);
        return b;
      };
      const worker = async () => {
        for (let book = next(); book && !isStopped() && failures < MAX_FAILURES; book = next()) {
          const found = await lookUpCover(book.title, book.author, goodreadsIdOf(book.source_key));
          if (isStopped()) return;
          if (found === 'failed') {
            // Not marked as looked for, so it's tried again on the next visit.
            failures++;
            await sleep(BACKOFF_MS);
            continue;
          }
          failures = 0;
          // 'later': not marked as looked for either, so it's tried again next visit.
          if (found !== 'later') await save(book.id, found === 'none' ? null : found.url);
          await sleep(GAP_MS);
        }
      };
      await Promise.all(Array.from({ length: WORKERS }, worker));
    })().finally(() => {
      if (running.current === run) running.current = null;
    });
    // No clean-up here: a save changes `waiting`, and that must not stop the run in progress.
  }, [userId, waiting]);
}
