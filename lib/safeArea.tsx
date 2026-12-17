// Keeps every bar's buttons clear of the notch, Dynamic Island, camera, status bar and home indicator
// on the web and the home-screen app (on iPhone, iPad and Android alike).
//
// The app is drawn edge to edge, under the status bar (viewport-fit=cover and a black-translucent
// status bar: see public/index.html and scripts/web-app.js), and the top and bottom bars move their
// buttons in by the "safe area insets" the device reports. In a browser those come from CSS env(),
// read once by react-native-safe-area-context. But a home-screen app on iPhone can report no safe
// area at all while it starts up, and only the right one later (or only after a rotation), so the
// buttons ended up under the clock and the Dynamic Island, where they can't be tapped.
//
// So on the web this reads the device's safe area again, at the start, for the first few seconds,
// on rotation and whenever the app comes back to the front, and never lets it be less than the
// device's own status bar and home indicator when the app is drawn under them (running full screen
// from the home screen). Every bar, header and sheet that asks for the insets gets the corrected
// ones. On iOS and Android builds the system's own insets are right, and are used as they are.
import { useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { Platform } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';

const NONE: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

/** The safe area the browser reports now, read straight from CSS env(). */
function cssInsets(): EdgeInsets {
  if (typeof document === 'undefined' || !document.body) return NONE;
  const probe = document.createElement('div');
  const s = probe.style;
  s.position = 'fixed';
  s.visibility = 'hidden';
  s.pointerEvents = 'none';
  s.top = s.left = '0';
  s.width = s.height = '0';
  s.paddingTop = 'env(safe-area-inset-top)';
  s.paddingRight = 'env(safe-area-inset-right)';
  s.paddingBottom = 'env(safe-area-inset-bottom)';
  s.paddingLeft = 'env(safe-area-inset-left)';
  document.body.appendChild(probe);
  const c = window.getComputedStyle(probe);
  const px = (v: string) => Math.round(parseFloat(v) || 0);
  const insets = { top: px(c.paddingTop), right: px(c.paddingRight), bottom: px(c.paddingBottom), left: px(c.paddingLeft) };
  probe.remove();
  return insets;
}

/** Running from the home screen (or installed), drawn full screen rather than in a browser tab. */
function fullScreenApp() {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || ['standalone', 'fullscreen'].some((m) => window.matchMedia?.(`(display-mode: ${m})`).matches);
}

/**
 * Whether the app is drawn right up to the top of the screen, under the status bar: a home-screen app
 * on iPhone (its status bar is see-through), or an Android app or browser drawn edge to edge. A page
 * that starts below the status bar, as most Android browsers and installed apps do, needs no room
 * kept for it.
 */
function underStatusBar() {
  const portrait = window.innerHeight >= window.innerWidth;
  const long = Math.max(window.screen.width, window.screen.height);
  const short = Math.min(window.screen.width, window.screen.height);
  const screenH = portrait ? long : short;
  return screenH - window.innerHeight < 4;
}

/**
 * The least room the device's own status bar, camera and home indicator take, when the app is drawn
 * under them: used when the device reports less (or none) while it starts up. In a browser tab the
 * browser keeps its own bars clear, so there's nothing to add.
 */
function deviceFloor(): EdgeInsets {
  if (typeof window === 'undefined' || !fullScreenApp()) return NONE;
  const ua = window.navigator.userAgent;
  const portrait = window.innerHeight >= window.innerWidth;
  const long = Math.max(window.screen.width, window.screen.height);
  const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && window.navigator.maxTouchPoints > 1);
  if (/iPhone|iPod/.test(ua)) {
    // Taller iPhones have a notch or Dynamic Island and a home indicator instead of a button.
    const island = long >= 852; // iPhone 14 Pro and later: the Dynamic Island
    const notch = long >= 812; // iPhone X and later
    if (portrait) return { top: island ? 59 : notch ? 47 : 20, bottom: notch ? 34 : 0, left: 0, right: 0 };
    // On its side the status bar goes, and the notch or island sits at one end (either one).
    const side = island ? 59 : notch ? 47 : 0;
    return { top: 0, bottom: notch ? 21 : 0, left: side, right: side };
  }
  if (!underStatusBar()) return NONE;
  if (iPad) return { top: 24, bottom: 20, left: 0, right: 0 };
  // Android (a phone, a Fold, a Surface Duo): a status bar, often with the camera in it, across the
  // top, and the gesture bar or buttons along the bottom. On its side, the camera is at one end.
  if (/Android/.test(ua)) return portrait ? { top: 32, bottom: 20, left: 0, right: 0 } : { top: 24, bottom: 20, left: 32, right: 32 };
  return NONE;
}

const bigger = (a: EdgeInsets, b: EdgeInsets): EdgeInsets => ({
  top: Math.max(a.top, b.top),
  right: Math.max(a.right, b.right),
  bottom: Math.max(a.bottom, b.bottom),
  left: Math.max(a.left, b.left),
});
const same = (a: EdgeInsets, b: EdgeInsets) => a.top === b.top && a.right === b.right && a.bottom === b.bottom && a.left === b.left;

/** How long after starting (and after each rotation or return to the app) to keep looking again. */
const SETTLE_MS = 3000;
const LOOK_EVERY_MS = 250;

/** Gives everything inside the corrected safe area (on the web; elsewhere, the system's own). */
export function SafeAreaFix({ children }: PropsWithChildren) {
  const reported = useSafeAreaInsets();
  const [found, setFound] = useState<EdgeInsets>(NONE);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const look = () => {
      const next = bigger(cssInsets(), deviceFloor());
      setFound((was) => (same(was, next) ? was : next));
    };
    // Keep looking for a few seconds: the device may only report its safe area once it has settled.
    let timer: ReturnType<typeof setInterval> | undefined;
    let until = 0;
    const settle = () => {
      look();
      until = Date.now() + SETTLE_MS;
      if (timer) return;
      timer = setInterval(() => {
        look();
        if (Date.now() > until) {
          clearInterval(timer);
          timer = undefined;
        }
      }, LOOK_EVERY_MS);
    };
    const onVisible = () => document.visibilityState === 'visible' && settle();
    settle();
    window.addEventListener('resize', settle);
    window.addEventListener('orientationchange', settle);
    window.addEventListener('pageshow', settle);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', settle);
      window.removeEventListener('orientationchange', settle);
      window.removeEventListener('pageshow', settle);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const insets = useMemo(() => bigger(reported, found), [reported, found]);
  if (Platform.OS !== 'web') return <>{children}</>;
  return <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>;
}


/** Room kept at each side of a top bar on a touch screen, whose corners are rounded (the Surface Duo's very much so). */
const CORNER_ROOM = 22;

const touchScreen = () =>
  Platform.OS !== 'web' || (typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || window.navigator.maxTouchPoints > 0));

/**
 * How far down from the very top of the screen the first button goes: past the safe area (the notch,
 * Dynamic Island, status bar and camera), and then a good deal further on a touch screen, so nothing
 * you tap sits in the corner your thumb can't reach comfortably, nor in the blur iOS draws under the
 * status bar.
 */
export function useTopRoom() {
  const insets = useSafeAreaInsets();
  if (!touchScreen()) return insets.top + 6;
  return insets.top + (insets.top >= 40 ? 30 : insets.top > 0 ? 24 : 16);
}

/**
 * The padding a bar along the top of the screen gives its buttons: the room above (useTopRoom), and at
 * the sides room clear of the screen's rounded corners, which the safe area doesn't count.
 */
export function useTopBarPadding() {
  const insets = useSafeAreaInsets();
  const top = useTopRoom();
  const corner = touchScreen() ? CORNER_ROOM : 0;
  return {
    paddingTop: top,
    paddingLeft: Math.max(insets.left, corner) + 8,
    paddingRight: Math.max(insets.right, corner) + 8,
  };
}
