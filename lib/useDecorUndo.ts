// Undo for decorating: remembers the decoration parts of the design before each change, so the
// Undo button can step back through them. The history lasts for one decorating session.
import { useEffect, useRef, useState } from 'react';

import type { Design } from './design';
import { deleteRoomPhoto } from './roomPhotos';

type DecorKey = 'knickknacks' | 'roomItems' | 'roomHide' | 'rug' | 'curtains';
type Snapshot = Partial<Pick<Design, DecorKey>>;
type Change = (d: Design) => Design;

const photosIn = (d: Snapshot | Design) => (d.roomItems ?? []).flatMap((it) => (it.photo ? [it.photo] : []));

/**
 * `save` replaces `updateDesign` while decorating; `undo` takes back the last change. Photos that
 * stop being used aren't deleted straight away (an undo may bring them back): `finish` deletes them
 * when decorating ends, and so does leaving the screen.
 */
export function useDecorUndo(design: Design, updateDesign: (change: Change) => Promise<void>, keys: DecorKey[]) {
  const [past, setPast] = useState<Snapshot[]>([]);
  /** Every photo used at some point this session. */
  const seen = useRef(new Set<string>());
  const latest = useRef(design);
  useEffect(() => {
    latest.current = design;
  });

  const pick = (d: Design): Snapshot => Object.fromEntries(keys.map((k) => [k, d[k]]));

  const save = (change: Change) => {
    const before = design;
    const next = change(before);
    if (keys.every((k) => next[k] === before[k])) return updateDesign(() => next);
    [...photosIn(before), ...photosIn(next)].forEach((p) => seen.current.add(p));
    const snapshot = pick(before);
    setPast((all) => [...all.slice(-99), snapshot]);
    return updateDesign(() => next).catch((e) => {
      setPast((all) => all.filter((s) => s !== snapshot)); // it never happened
      throw e;
    });
  };

  const undo = () => {
    const last = past[past.length - 1];
    if (!last) return Promise.resolve();
    setPast((all) => all.slice(0, -1));
    return updateDesign((d) => ({ ...d, ...last })).catch((e) => {
      setPast((all) => [...all, last]);
      throw e;
    });
  };

  /** Ends the session: forgets the history and deletes photos nothing uses any more. */
  const finish = () => {
    const inUse = new Set(photosIn(latest.current));
    seen.current.forEach((p) => !inUse.has(p) && deleteRoomPhoto(p));
    seen.current = new Set();
    setPast([]);
  };

  // Leaving the screen part-way also ends the session.
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });
  useEffect(() => () => finishRef.current(), []);

  return { save, undo, canUndo: past.length > 0, finish };
}
