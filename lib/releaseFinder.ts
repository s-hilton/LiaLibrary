// Release dates in the background, while the library is open:
//
// 1. Looks up the release date of every book without one (and looks again now and then at books
//    still to come, since release days move), one book at a time, newest first. A date you typed
//    yourself is never changed.
// 2. Notices when a book you were waiting for comes out, which starts its week of glowing on the
//    shelf and floating in a bubble in the podium room (lib/releases.ts).
import { useEffect, useRef } from 'react';

import { lookUpReleaseDate } from './discover';
import { useLibrary } from './library';
import { isExactDay, isReleased, localDate, releasePatch, useToday, waitedFor } from './releases';
import type { Book } from './types';

/** A book whose date wasn't found is looked for again after this long (catalogues fill in over time). */
const RETRY_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
/** A book still to come is checked this often, in case its release day moved. */
const UPCOMING_RECHECK_MS = 3 * 24 * 60 * 60 * 1000;
/** Pause between books, inside Hardcover's limit of about one request a second. */
const GAP_MS = 1200;
/** After a failed lookup (offline, busy), wait this long before the next book. */
const BACKOFF_MS = 5 * 1000;
/** This many failures in a row means offline: leave the rest for the next visit. */
const MAX_FAILURES = 3;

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
  const anyWaiting = books.some((b) => needsReleaseDate(b, Date.now(), today) && !tried.current.has(b.id));

  // 1. Look up dates.
  useEffect(() => {
    if (!userId || !anyWaiting || running.current) return;
    const run = {};
    running.current = run;
    let stopped = false;
    (async () => {
      let failures = 0;
      for (;;) {
        const next = [...latest.current.books].reverse().find((b) => needsReleaseDate(b) && !tried.current.has(b.id));
        if (!next || stopped) break;
        tried.current.add(next.id);
        const found = await lookUpReleaseDate(next.title, next.author);
        if (stopped) break;
        if (found === 'failed') {
          if (++failures >= MAX_FAILURES) break;
          await sleep(BACKOFF_MS);
          continue;
        }
        failures = 0;
        // Only if you haven't typed a date in the meantime.
        const now = latest.current.books.find((b) => b.id === next.id);
        if (now && !now.release_manual) {
          const checked = { release_checked_at: new Date().toISOString() };
          // A book still to come only takes a new date that's exact to the day (a moved release day),
          // never a vaguer one.
          const date = found === 'none' ? null : found.date;
          const take = date && date !== now.release_date && (!now.release_date || isExactDay(date));
          await latest.current.updateBook(next.id, take ? { ...releasePatch(date, false), ...checked } : checked).catch(() => {});
        }
        await sleep(GAP_MS);
      }
      if (running.current === run) running.current = null;
    })();
    return () => {
      stopped = true;
      if (running.current === run) running.current = null;
    };
  }, [userId, anyWaiting]);

  // 2. Notice books you were waiting for that are out now: their week of celebration starts today.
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
