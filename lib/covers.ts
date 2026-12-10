// Finds covers for books that don't have one, quietly in the background while the library is open,
// picking up where it left off next time. After a big Goodreads import it works through every book:
//
// 1. All of them at once against the shared memory of covers (lib/coverCache.ts), which every
//    library teaches: any book someone else has already found a cover for gets it straight away.
// 2. The rest in the catalogues, a few books at a time, so even a library of several hundred
//    books is done within minutes. A catalogue that turns the app away only means those books get
//    another look on a later visit, never that the rest are left unlooked-for.
import { useEffect, useRef } from 'react';

import { cachedCovers } from './coverCache';
import { goodreadsIdOf, lookUpCover } from './discover';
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
  const latest = useRef({ books, updateBook });
  useEffect(() => {
    latest.current = { books, updateBook };
  });

  const userId = library?.user_id;
  // Starts when there's something to look for; runs until done, through the library's updates.
  const anyWaiting = books.some((b) => needsCover(b) && !tried.current.has(b.id));

  useEffect(() => {
    if (!userId || !anyWaiting || running.current) return;
    const run = {};
    running.current = run;
    let stopped = false;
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
        if (stopped) return;
        const hits = fresh.map((b, i) => [b, urls[i]] as const).filter(([, url]) => url);
        for (const [b, url] of hits) tried.current.add(b.id);
        for (let i = 0; i < hits.length && !stopped; i += 10) {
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
        for (let book = next(); book && !stopped && failures < MAX_FAILURES; book = next()) {
          const found = await lookUpCover(book.title, book.author, goodreadsIdOf(book.source_key));
          if (stopped) return;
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
    return () => {
      stopped = true;
      if (running.current === run) running.current = null;
    };
  }, [userId, anyWaiting]);
}
