// Release dates: when a book came (or comes) out, and the "it's out now!" moment for books you put on a
// bookcase before their release day. Pure helpers here; the background lookup is in lib/releaseFinder.ts.
//
// A date is kept as precisely as it's known: '2027', '2027-03' or '2027-03-04'.
import { useEffect, useState } from 'react';

import type { Book } from './types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** How long a book that just came out glows on its shelf and floats in a bubble in the podium room. */
export const RELEASE_NOTICE_MS = 7 * 24 * 60 * 60 * 1000;

/** Today's date where you are, as YYYY-MM-DD. */
export const localDate = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Whether a string is a release date this app keeps: 2027, 2027-03 or 2027-03-04 (a real day). */
export function isReleaseDate(s: string) {
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(s);
  if (!m) return false;
  const [, y, mo, d] = m;
  if (mo && (Number(mo) < 1 || Number(mo) > 12)) return false;
  if (d) {
    const date = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
    return date.getUTCDate() === Number(d) && date.getUTCMonth() === Number(mo) - 1;
  }
  return true;
}

/** The exact day, when it's known. */
export const isExactDay = (s: string | null | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

/**
 * A catalogue's date as one of ours: Google's "2027-03-04", "2027-03" or "2027"; Hardcover's
 * "2027-03-04"; anything with a time after it. Null when it can't be read.
 */
export function normalizeReleaseDate(raw: string | null | undefined): string | null {
  const m = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?/.exec(raw?.trim() ?? '');
  if (!m || Number(m[1]) < 1000) return null;
  const parts = [m[1], m[2]?.padStart(2, '0'), m[3]?.padStart(2, '0')].filter(Boolean);
  // A month without a day, or a day without a month, as the catalogue gave it.
  for (let n = parts.length; n > 0; n--) {
    const s = parts.slice(0, n).join('-');
    if (isReleaseDate(s)) return s;
  }
  return null;
}

/**
 * Whether the book is out by `today`. A year or month alone counts as out once it begins, and an
 * unknown date as out (it's nearly always an older book).
 */
export const isReleased = (date: string | null | undefined, today = localDate()) => !date || date.slice(0, 10) <= today;

/** "4 Mar 2027", "Mar 2027" or "2027". */
export function formatReleaseDate(date: string) {
  const [y, m, d] = date.split('-');
  if (!m) return y;
  const month = MONTHS[Number(m) - 1] ?? m;
  return d ? `${Number(d)} ${month} ${y}` : `${month} ${y}`;
}

/** "Out 4 Mar 2027" for a book still to come, "Released 2015" for one that's out. */
export const releaseLabel = (date: string, today = localDate()) =>
  `${isReleased(date, today) ? 'Released' : 'Out'} ${formatReleaseDate(date)}`;

/**
 * Whether you shelved the book before it came out, or on its release day: you were waiting for it.
 * Only an exact day counts, so the notice comes on the day itself.
 */
export const waitedFor = (b: Pick<Book, 'release_date' | 'created_at'>) =>
  isExactDay(b.release_date) && !!b.created_at && b.release_date >= localDate(new Date(b.created_at));

/**
 * Whether the book you were waiting for is newly out: it glows on its shelf and floats in a bubble in
 * the podium room, for a week from when the app first saw it was out, or until you pop the bubble.
 */
export function justReleased(b: Book, today = localDate(), now = Date.now()) {
  if (b.release_popped || !waitedFor(b) || !isReleased(b.release_date, today)) return false;
  return !b.release_noticed_at || now - Date.parse(b.release_noticed_at) < RELEASE_NOTICE_MS;
}

/**
 * The columns to save for a new release date. A date moved into the future (a delay, or a typo put
 * right) starts the wait over, so the book's release day is celebrated when it comes.
 */
export function releasePatch(date: string | null, manual: boolean, today = localDate()) {
  return {
    release_date: date,
    release_manual: manual,
    ...(date && !isReleased(date, today) ? { release_noticed_at: null, release_popped: false } : {}),
  };
}

/** Today's date, kept current: it changes at midnight while the app is open. */
export function useToday() {
  const [today, setToday] = useState(localDate);
  useEffect(() => {
    const timer = setInterval(() => setToday(localDate()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);
  return today;
}
