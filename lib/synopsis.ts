// Synopses for the books in a library, looked up the first time a book is opened (lib/discover.ts)
// and remembered on this device, so a book's page shows it straight away next time.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { librarySynopsis } from './discover';

/** How long a book with no synopsis found waits before it's looked for again. */
const RETRY_MS = 7 * 24 * 60 * 60 * 1000;

type Saved = { text: string | null; at: number };
const memory = new Map<string, Saved>();
const storageKey = (key: string) => `synopsis:${key}`;
/** Worth showing as it is: a synopsis, or a "none found" recent enough not to look again yet. */
const isFresh = (s: Saved | null | undefined): s is Saved => !!s && (!!s.text || Date.now() - s.at < RETRY_MS);

type Wanted = { title: string; author: string; source_key: string | null };
/** One book's synopsis whoever owns it: the same book has the same blurb. */
const keyOf = (b: Wanted) => b.source_key || `${b.title.trim().toLowerCase()}|${b.author.trim().toLowerCase()}`;

/** A book's synopsis: 'loading' while it's looked up, then the text, or null if none was found. */
export function useSynopsis(book: Wanted | null): string | null | 'loading' {
  const key = book ? keyOf(book) : null;
  const [found, setFound] = useState<{ key: string; text: string | null } | null>(null);
  const known = key ? memory.get(key) : undefined;

  useEffect(() => {
    if (!book || !key) return;
    const cached = memory.get(key);
    if (isFresh(cached)) return;
    const abort = new AbortController();
    (async () => {
      const raw = await AsyncStorage.getItem(storageKey(key)).catch(() => null);
      const stored = raw ? (JSON.parse(raw) as Saved) : null;
      if (isFresh(stored)) {
        memory.set(key, stored);
        if (!abort.signal.aborted) setFound({ key, text: stored.text });
        return;
      }
      const text = await librarySynopsis(book, abort.signal);
      const saved = { text, at: Date.now() };
      memory.set(key, saved);
      AsyncStorage.setItem(storageKey(key), JSON.stringify(saved)).catch(() => {});
      if (!abort.signal.aborted) setFound({ key, text });
    })().catch(() => {
      if (!abort.signal.aborted) setFound({ key, text: null });
    });
    return () => abort.abort();
    // The book's identity is its key; a new object for the same book doesn't look it up again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!key) return null;
  if (isFresh(known)) return known.text;
  return found?.key === key ? found.text : 'loading';
}
