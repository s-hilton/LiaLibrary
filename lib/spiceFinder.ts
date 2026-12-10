// Fills in spice levels for books that don't have one, quietly in the background while the library is open:
// one book at a time (Readark asks for about one request a second), newest first, picking up where it left off.
import { useEffect, useRef } from 'react';

import { useLibrary } from './library';
import { findSpice, needsSpice, spiceInFlight, spicePatch } from './spice';

/** Pause between books, inside Readark's one-a-second request. */
const GAP_MS = 1100;
/** After a failed lookup (offline, busy), wait this long before the next book. */
const BACKOFF_MS = 5 * 1000;
/** This many failures in a row means offline or not set up: leave the rest for the next visit. */
const MAX_FAILURES = 3;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function useSpiceFinder() {
  const { books, library, updateBook } = useLibrary();
  const running = useRef<object | null>(null);
  /** Books already looked at this visit, so a failure can't loop. */
  const tried = useRef(new Set<string>());
  const latest = useRef({ books, updateBook });
  useEffect(() => {
    latest.current = { books, updateBook };
  });

  const userId = library?.user_id;
  const anyWaiting = books.some((b) => needsSpice(b) && !tried.current.has(b.id));

  useEffect(() => {
    if (!userId || !anyWaiting || running.current) return;
    const run = {};
    running.current = run;
    let stopped = false;
    (async () => {
      let failures = 0;
      for (;;) {
        // Newest first: books you've just added or imported get theirs soonest.
        const next = [...latest.current.books]
          .reverse()
          .find((b) => needsSpice(b) && !tried.current.has(b.id) && !spiceInFlight.has(b.id));
        if (!next || stopped) break;
        tried.current.add(next.id);
        spiceInFlight.add(next.id);
        const found = await findSpice(next.title, next.author).finally(() => spiceInFlight.delete(next.id));
        if (stopped) break;
        const patch = spicePatch(found);
        if (!patch) {
          if (++failures >= MAX_FAILURES) break;
          await sleep(BACKOFF_MS);
          continue;
        }
        failures = 0;
        // Only if it's still unset: you may have chosen a level while this was looking.
        const now = latest.current.books.find((b) => b.id === next.id);
        if (now && now.spice == null) await latest.current.updateBook(next.id, patch).catch(() => {});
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
