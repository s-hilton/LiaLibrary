// Shared motion for the whole app: the walk into the room after the door opens, and the system
// Reduce Motion setting. The room itself stays put; only things in it (flames, dust, leaves) move.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';

/** Animations that only touch transform and opacity can run on the UI thread, except on web. */
export const nativeDriver = Platform.OS !== 'web';

type Motion = {
  /** 0 while the door is still opening, 1 once the reader has walked into the room. */
  entrance: Animated.Value;
  /** Hold the room where the walk in starts (while it's seen through the opening door). */
  hold: () => void;
  /** Begin the walk into the room. */
  enter: () => void;
  /** The system's Reduce Motion setting is on: keep everything still. */
  reduced: boolean;
};

const MotionContext = createContext<Motion | null>(null);

export function MotionProvider({ children }: { children: ReactNode }) {
  const [entrance] = useState(() => new Animated.Value(1));
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);

  const [motion] = useState<Omit<Motion, 'reduced'>>(() => ({
    entrance,
    hold: () => entrance.setValue(0),
    enter: () => {
      entrance.setValue(0);
      // Not on the native driver: it shares a transform with the arrival zoom, which runs in JS.
      // It starts while the doorway still fills the screen, so hold briefly and then glide, so that
      // most of the step forward happens once the room can be seen.
      Animated.timing(entrance, { toValue: 1, delay: 250, duration: 2000, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
    },
  }));

  return <MotionContext.Provider value={{ ...motion, reduced }}>{children}</MotionContext.Provider>;
}

export function useMotion(): Motion {
  const m = useContext(MotionContext);
  if (!m) throw new Error('useMotion must be used inside MotionProvider');
  return m;
}
