// Fills in spice levels for books that don't have one, quietly in the background while the library is open:
// one book at a time (Readark asks for about one request a second), newest first, picking up where it left off.
import { useEffect, useRef } from 'react';

import { useLibrary } from './library';
import { estimateSpice, needsSpice, readark, spiceInFlight, spicePatch, type SpiceLookup } from './spice';

/** Pause between books, inside Readark's one-a-second request. */
const GAP_MS = 1100;
/** After an AI estimate, wait longer: Gemini's free tier allows only a few requests a minute. */
const ESTIMATE_GAP_MS = 13 * 1000;
/** After a failed lookup (offline, busy), wait this long before the next book. */
const BACKOFF_MS = 5 * 1000;
/** This many Readark failures in a row means offline: leave the rest for the next visit. */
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
      // Once the estimate fails (not set up, or busy), Readark alone carries on for the rest of the visit.
      let estimateDown = false;
      let estimated = false; // whether the last lookup asked for an estimate
      /** Readark's rating, else an estimate; 'skip' leaves the book for a later visit without counting as a failure. */
      const lookUp = async (title: string, author: string): Promise<SpiceLookup | 'skip'> => {
        const rated = await readark(title, author);
        if (rated !== 'none') return rated;
        if (estimateDown) return 'skip';
        estimated = true;
        const estimate = await estimateSpice(title, author);
        if (estimate !== 'failed') return estimate;
        estimateDown = true;
        return 'skip';
      };
      for (;;) {
        // Newest first: books you've just added or imported get theirs soonest.
        const next = [...latest.current.books]
          .reverse()
          .find((b) => needsSpice(b) && !tried.current.has(b.id) && !spiceInFlight.has(b.id));
        if (!next || stopped) break;
        tried.current.add(next.id);
        spiceInFlight.add(next.id);
        estimated = false;
        const found = await lookUp(next.title, next.author).finally(() => spiceInFlight.delete(next.id));
        if (stopped) break;
        if (found === 'skip') {
          await sleep(GAP_MS);
          continue;
        }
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
        await sleep(estimated ? ESTIMATE_GAP_MS : GAP_MS);
      }
      if (running.current === run) running.current = null;
    })();
    return () => {
      stopped = true;
      if (running.current === run) running.current = null;
    };
  }, [userId, anyWaiting]);
}
