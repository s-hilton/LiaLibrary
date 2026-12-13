// Whether a decorating tray is open on the screen you're looking at. The bottom bar's dagger stands
// up over the bottom of the screen, so it steps aside while a tray is there to be clicked.
import { useIsFocused } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';

let open = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Call in a screen with a decorating tray: counts it while it's decorating and on screen. */
export function useDecoratingTray(decorating: boolean) {
  const focused = useIsFocused();
  const on = decorating && focused;
  useEffect(() => {
    if (!on) return;
    open++;
    notify();
    return () => {
      open--;
      notify();
    };
  }, [on]);
}

/** True while a decorating tray is open on screen. */
export const useTrayOpen = () => useSyncExternalStore(subscribe, () => open > 0, () => false);
