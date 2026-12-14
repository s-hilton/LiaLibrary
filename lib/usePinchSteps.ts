import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, type GestureResponderEvent } from 'react-native';

/** How far the fingers move apart (or together) for one step in or out. */
const STEP = 1.22;

const spread = (e: GestureResponderEvent) => {
  const [a, b] = e.nativeEvent.touches;
  return a && b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0;
};

/**
 * Pinch in steps: two fingers spreading apart call `onStep(1)` (zoom in) each time they've spread a
 * little further, and pinching together calls `onStep(-1)`. One finger is left alone, so the shelves
 * still scroll. On the web it also stops the browser zooming the whole page instead, and takes a
 * trackpad pinch (or ctrl + scroll wheel) on a computer the same way.
 *
 * Spread the returned `handlers` on the View to pinch, and pass `attach` to it as its ref.
 */
export function usePinchSteps(onStep: (dir: 1 | -1) => void) {
  const step = useRef(onStep);
  useEffect(() => {
    step.current = onStep;
  }, [onStep]);
  const base = useRef(0);
  // The pinched View's element on the web, set by `attach` (a callback ref) once it's mounted.
  const [node, setNode] = useState<unknown>(null);

  const responder = useMemo(() => {
    const twoFingers = (e: GestureResponderEvent) => e.nativeEvent.touches.length >= 2;
    const track = (e: GestureResponderEvent) => {
      const d = spread(e);
      if (!d) return;
      if (!base.current) base.current = d;
      else if (d / base.current >= STEP) {
        base.current = d;
        step.current(1);
      } else if (base.current / d >= STEP) {
        base.current = d;
        step.current(-1);
      }
    };
    return PanResponder.create({
      onStartShouldSetPanResponderCapture: twoFingers,
      onMoveShouldSetPanResponderCapture: twoFingers,
      onPanResponderGrant: (e) => {
        base.current = spread(e);
      },
      onPanResponderMove: track,
      onPanResponderRelease: () => {
        base.current = 0;
      },
      onPanResponderTerminate: () => {
        base.current = 0;
      },
      onPanResponderTerminationRequest: () => false,
    });
  }, []);

  // The web: keep the browser's own page zoom out of the way, and take a trackpad pinch.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = node as HTMLElement | null;
    if (!el || typeof el.addEventListener !== 'function') return;
    let wheel = 0;
    let quietTimer: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return; // a trackpad pinch arrives as a ctrl + wheel
      e.preventDefault();
      wheel -= e.deltaY;
      clearTimeout(quietTimer);
      quietTimer = setTimeout(() => (wheel = 0), 250);
      if (Math.abs(wheel) >= 40) {
        step.current(wheel > 0 ? 1 : -1);
        wheel = 0;
      }
    };
    const stop = (e: Event) => e.preventDefault(); // Safari's own pinch-to-zoom
    const twoTouches = (e: TouchEvent) => {
      if (e.touches.length >= 2) e.preventDefault();
    };
    // Fingers still scroll, but a pinch is ours rather than the browser's page zoom.
    const touchAction = el.style.touchAction;
    el.style.touchAction = 'pan-x pan-y';
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('gesturestart', stop);
    el.addEventListener('gesturechange', stop);
    el.addEventListener('touchmove', twoTouches, { passive: false });
    return () => {
      clearTimeout(quietTimer);
      el.style.touchAction = touchAction;
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('gesturestart', stop);
      el.removeEventListener('gesturechange', stop);
      el.removeEventListener('touchmove', twoTouches);
    };
  }, [node]);

  return { attach: setNode, handlers: responder.panHandlers };
}
