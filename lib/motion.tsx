// Shared motion for the whole app: where the reader is "looking" (phone tilt, or the mouse on
// desktop), the walk into the room after the door opens, and the system Reduce Motion setting.
import { DeviceMotion } from 'expo-sensors';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';

/** Animations that only touch transform and opacity can run on the UI thread, except on web. */
export const nativeDriver = Platform.OS !== 'web';

type Motion = {
  /** Where the reader is looking, each roughly -1..1 (x: left/right, y: up/down). Rests at 0. */
  look: { x: Animated.Value; y: Animated.Value };
  /** 0 while the door is still opening, 1 once the reader has walked into the room. */
  entrance: Animated.Value;
  /** Begin the walk into the room. */
  enter: () => void;
  /** The system's Reduce Motion setting is on: keep everything still. */
  reduced: boolean;
};

const MotionContext = createContext<Motion | null>(null);

const TILT_RANGE = 0.32; // radians of tilt (about 18 degrees) for a full look to one side
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export function MotionProvider({ children }: { children: ReactNode }) {
  const [look] = useState(() => ({ x: new Animated.Value(0), y: new Animated.Value(0) }));
  const [entrance] = useState(() => new Animated.Value(1));
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);

  // Ease the look toward its target every frame, and stop the loop once it has caught up.
  useEffect(() => {
    if (reduced) {
      look.x.setValue(0);
      look.y.setValue(0);
      return;
    }
    let target = { x: 0, y: 0 };
    let now = { x: 0, y: 0 };
    let frame: number | null = null;
    const step = () => {
      now = { x: now.x + (target.x - now.x) * 0.12, y: now.y + (target.y - now.y) * 0.12 };
      look.x.setValue(now.x);
      look.y.setValue(now.y);
      const settled = Math.abs(target.x - now.x) < 0.002 && Math.abs(target.y - now.y) < 0.002;
      frame = settled ? null : requestAnimationFrame(step);
    };
    const aim = (x: number, y: number) => {
      target = { x: clamp(x), y: clamp(y) };
      if (frame === null) frame = requestAnimationFrame(step);
    };

    let stop = () => {};
    if (Platform.OS === 'web') {
      // Desktop: the room follows the mouse. Touch screens on web keep still.
      if (typeof window !== 'undefined') {
        const move = (e: PointerEvent) => {
          if (e.pointerType !== 'mouse') return;
          aim((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        };
        const leave = () => aim(0, 0);
        window.addEventListener('pointermove', move);
        document.addEventListener('pointerleave', leave);
        stop = () => {
          window.removeEventListener('pointermove', move);
          document.removeEventListener('pointerleave', leave);
        };
      }
    } else {
      // Phones: tilt to look around. However the phone is held counts as "straight ahead",
      // because the resting angle slowly follows the way it is being held.
      let rest: { beta: number; gamma: number } | null = null;
      let sub: { remove: () => void } | null = null;
      let cancelled = false;
      DeviceMotion.isAvailableAsync()
        .then((ok) => {
          if (!ok || cancelled) return;
          DeviceMotion.setUpdateInterval(50);
          sub = DeviceMotion.addListener(({ rotation }) => {
            if (!rotation) return;
            const { beta, gamma } = rotation;
            rest = rest ? { beta: rest.beta + (beta - rest.beta) * 0.01, gamma: rest.gamma + (gamma - rest.gamma) * 0.01 } : { beta, gamma };
            aim((gamma - rest.gamma) / TILT_RANGE, (beta - rest.beta) / TILT_RANGE);
          });
        })
        .catch(() => {});
      stop = () => {
        cancelled = true;
        sub?.remove();
      };
    }
    return () => {
      stop();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [look, reduced]);

  const [motion] = useState<Omit<Motion, 'reduced'>>(() => ({
    look,
    entrance,
    enter: () => {
      entrance.setValue(0);
      // Not on the native driver: it shares transforms with `look`, which is set from JS every frame.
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
