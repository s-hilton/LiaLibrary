import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/** Where each remembered list was last scrolled to, for as long as the app stays open. */
const kept = new Map<string, number>();
/** How long after coming back to keep trying to put the position back, while the list fills in. */
const RESTORE_MS = 1500;

type Scrollable = {
  scrollTo?: (to: { y: number; animated?: boolean }) => void;
  scrollToOffset?: (to: { offset: number; animated?: boolean }) => void;
};

function scrollBack(view: Scrollable | null, y: number) {
  if (!view) return;
  if (view.scrollToOffset) view.scrollToOffset({ offset: y, animated: false });
  else view.scrollTo?.({ y, animated: false });
}

/**
 * Keeps a scrolling list where you left it when you open something on top of it (a book) and come
 * back. On the web the screen underneath is hidden while it's covered, and Safari forgets how far a
 * hidden list was scrolled, so it would otherwise come back at the top. The position is noted as you
 * scroll and put back each time the screen comes into view again.
 *
 * Give the returned `ref` and `onScroll` to a ScrollView or FlatList. `key` names the list (one per
 * bookcase, say); leave it out to remember nothing.
 */
export function useKeptScroll<T extends Scrollable>(key: string | undefined) {
  const ref = useRef<T>(null);
  /** False while the screen is covered, so a reset to the top while hidden isn't noted as yours. */
  const showing = useRef(true);
  /** A position still to put back, should the list not have been tall enough for it yet. */
  const pending = useRef<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!key) return;
      const y = kept.get(key) ?? 0;
      pending.current = y > 0 ? y : null;
      // Wait a frame: the screen has only just been shown again.
      const frame = requestAnimationFrame(() => {
        if (pending.current != null) scrollBack(ref.current, pending.current);
        showing.current = true;
      });
      // If it still can't get there (fewer books now), give up and note wherever you scroll next.
      const giveUp = setTimeout(() => (pending.current = null), RESTORE_MS);
      return () => {
        cancelAnimationFrame(frame);
        clearTimeout(giveUp);
        showing.current = false;
      };
    }, [key])
  );

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!key || !showing.current) return;
    const y = e.nativeEvent.contentOffset.y;
    // Scrolling to the spot we asked for (or past it) means it's been put back.
    if (pending.current != null && y >= pending.current - 1) pending.current = null;
    if (pending.current == null) kept.set(key, y);
  };

  /** Try again once there's enough to scroll through: the list may have filled in late. */
  const onContentSizeChange = () => {
    if (key && pending.current != null && showing.current) scrollBack(ref.current, pending.current);
  };

  return { ref, onScroll, onContentSizeChange };
}
