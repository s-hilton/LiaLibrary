// Finds covers for books that don't have one, quietly in the background while the library is open:
// one book at a time, so the catalogues aren't flooded, and picking up where it left off next time.
// After a big Goodreads import it works through every book; a catalogue that turns it away only
// means those books get another look on a later visit, never that the rest are left unlooked-for.
import { useEffect, useRef } from 'react';

import { goodreadsIdOf, lookUpCover } from './discover';
import { useLibrary } from './library';
import type { Book } from './types';

/** A book with no cover found is looked for again after this long (catalogues add covers over time). */
const RETRY_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
/** Pause between books, to stay well inside the catalogues' limits. */
const GAP_MS = 600;
/** After a failed lookup (offline, or asked to slow down), wait this long before the next book. */
const BACKOFF_MS = 5 * 1000;
/** This many failures in a row means offline: leave the rest for the next visit. */
const MAX_FAILURES = 3;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const needsCover = (b: Book, now = Date.now()) =>
  !b.cover_url && (!b.cover_checked_at || now - Date.parse(b.cover_checked_at) > RETRY_AFTER_MS);

export function useCoverFinder() {
  const { books, library, updateBook } = useLibrary();
  /** The run in progress, if any. */
  const running = useRef<object | null>(null);
  /** Books already looked at this visit, so a failure can't loop. */
  const tried = useRef(new Set<string>());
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
    (async () => {
      let failures = 0;
      for (;;) {
        // Newest first: books you've just added or imported get their covers soonest.
        const next = [...latest.current.books].reverse().find((b) => needsCover(b) && !tried.current.has(b.id));
        if (!next || stopped) break;
        tried.current.add(next.id);
        const found = await lookUpCover(next.title, next.author, goodreadsIdOf(next.source_key));
        if (stopped) break;
        if (found === 'failed') {
          // Not marked as looked for, so it's tried again on the next visit; carry on with the others.
          if (++failures >= MAX_FAILURES) break;
          await sleep(BACKOFF_MS);
          continue;
        }
        failures = 0;
        if (found === 'later') {
          // Not marked as looked for, so it's tried again next visit; the rest carry on now.
          await sleep(GAP_MS);
          continue;
        }
        const patch = found === 'none' ? { cover_checked_at: new Date().toISOString() } : { cover_url: found.url, cover_checked_at: new Date().toISOString() };
        await latest.current.updateBook(next.id, patch).catch(() => {});
        await sleep(GAP_MS);
      }
      if (running.current === run) running.current = null;
    })();
    return () => {
      stopped = true;
      if (running.current === run) running.current = null;
    };
  }, [userId, anyWaiting]);
}
