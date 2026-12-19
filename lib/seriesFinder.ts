// Series in the background, while the library is open: which series each book is in and its number
// there (books.series, books.series_position), so a bookcase sorted by author keeps each series
// together and in order (lib/queries.ts arrangeBooks). Quickest first:
//   a. a series named in the book's own title, "Order (Nightmare Misfits Book 3)": no lookup needed;
//   b. books imported from Goodreads, all at once on Hardcover by Goodreads ID (exact);
//   c. the rest on Hardcover, twenty searches to a request.
// A series typed in by hand, or kept from an import, is never changed (series_checked_at is set then).
import { useEffect, useRef } from 'react';

import { forSearch, goodreadsIdOf, hardcoverQuery, sameBook } from './discover';
import { hardcoverSearchMany, hardcoverSeries, SEARCH_BATCH, type HardcoverBook } from './hardcover';
import { useLibrary } from './library';
import { seriesOf } from './series';
import type { Book } from './types';

/** Pause between Hardcover requests, inside its limit of about one a second. */
const HARDCOVER_GAP_MS = 1100;
/** Books saved at the same time. */
const SAVE_BATCH = 10;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Looked up once: after that a book in no series stays so, and a series you clear stays cleared. */
export const needsSeries = (b: Book) => !b.series && !b.series_checked_at;

type Found = { name: string; position: number | null } | null;

/** Our book's series among Hardcover's search results: the series, null if it's in none, undefined if not found. */
function seriesAmong(found: HardcoverBook[], book: Book): Found | undefined {
  const hit = found.find((h) => sameBook({ title: h.title, authors: h.authors }, forSearch(book.title), forSearch(book.author ?? '')));
  if (!hit) return undefined;
  return hit.series?.trim() ? { name: hit.series.trim().slice(0, 200), position: hit.series_position ?? null } : null;
}

export function useSeriesFinder() {
  const { books, library, updateBook } = useLibrary();
  const running = useRef<object | null>(null);
  /** Books already looked at this visit, so a failure can't loop. */
  const tried = useRef(new Set<string>());
  const latest = useRef({ books, updateBook });
  useEffect(() => {
    latest.current = { books, updateBook };
  });

  const userId = library?.user_id;
  // eslint-disable-next-line react-hooks/refs
  const anyWaiting = books.some((b) => needsSeries(b) && !tried.current.has(b.id));

  // A run belongs to one signed-in reader: signing out (or switching account) stops it.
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

    /** Saves what was found (null: in no series), unless a series was set meanwhile. */
    const save = async (id: string, found: Found) => {
      const now = latest.current.books.find((b) => b.id === id);
      if (!now || now.series) return;
      const checked = { series_checked_at: new Date().toISOString() };
      await latest.current.updateBook(id, found ? { series: found.name, series_position: found.position, ...checked } : checked).catch(() => {});
    };
    const saveAll = async (found: [string, Found][]) => {
      for (let i = 0; i < found.length && !isStopped(); i += SAVE_BATCH) {
        await Promise.all(found.slice(i, i + SAVE_BATCH).map(([id, f]) => save(id, f)));
      }
    };

    (async () => {
      let queue = latest.current.books.filter((b) => needsSeries(b) && !tried.current.has(b.id));
      queue.forEach((b) => tried.current.add(b.id));
      const settle = async (found: [string, Found][]) => {
        await saveAll(found);
        const done = new Set(found.map(([id]) => id));
        queue = queue.filter((b) => !done.has(b.id));
      };

      // a. Named in the title.
      await settle(queue.flatMap((b) => {
        const s = seriesOf(b.title);
        return s ? [[b.id, { name: s.name, position: s.number }] as [string, Found]] : [];
      }));

      // b. Goodreads books on Hardcover, all at once. A book Hardcover knows but lists in no series is
      // left for the search, which may still find one.
      const goodreads = queue.filter((b) => goodreadsIdOf(b.source_key));
      if (goodreads.length && !isStopped()) {
        const series = await hardcoverSeries(goodreads.map((b) => goodreadsIdOf(b.source_key)!));
        if (isStopped()) return;
        if (series) {
          await settle(goodreads.flatMap((b) => {
            const s = series.get(goodreadsIdOf(b.source_key)!);
            return s ? [[b.id, s] as [string, Found]] : [];
          }));
          await sleep(HARDCOVER_GAP_MS);
        }
      }

      // c. The rest on Hardcover, a batch of searches to a request. Not found there: in no series.
      const searched = [...queue];
      for (let i = 0; i < searched.length && !isStopped(); i += SEARCH_BATCH) {
        const batch = searched.slice(i, i + SEARCH_BATCH);
        const results = await hardcoverSearchMany(batch.map((b) => hardcoverQuery(b.title, b.author)));
        if (isStopped()) return;
        if (!results) return; // Hardcover can't be asked: try again next visit
        await saveAll(batch.map((b, j) => [b.id, seriesAmong(results[j], b) ?? null] as [string, Found]));
        await sleep(HARDCOVER_GAP_MS);
      }
    })().finally(() => {
      if (running.current === run) running.current = null;
    });
  }, [userId, anyWaiting]);
}
