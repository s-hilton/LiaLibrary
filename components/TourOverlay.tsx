// What you see while the walkthrough plays (lib/tour.tsx): the screen dims, the button being
// explained is ringed in the accent colour, and a card beside it says what it does, with
// Back / Next and a Skip button. It walks you to each screen it talks about, and back again after.
import { router, usePathname, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { PALETTES } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { useTour, type Rect, type TourStep } from '@/lib/tour';

const TABS = new Set(['/', '/tbr']);
/** Room left around the ringed button. */
const PAD = 8;
/** How long to keep looking for a button: a turn between bookcases takes about a second. */
const LOOK_MS = 3000;
const TICK_MS = 120;

/** Takes you to a screen the walkthrough talks about, the way you'd get there yourself. */
function walkTo(route: TourStep["route"], pathname: string) {
  if (pathname === route) return;
  if (TABS.has(route)) {
    // Back out of any screen on top, then turn to the podium or the bookcase.
    if (router.canDismiss()) router.dismissAll();
    router.navigate(route as Href);
    return;
  }
  // Another page opens on top of the room; close any other page first so Back still leads home.
  if (router.canDismiss()) router.dismissAll();
  setTimeout(() => router.push(route as Href), 0);
}

export function TourOverlay() {
  const tour = useTour();
  const { running } = tour;
  const { design } = useLibrary();
  const p = PALETTES[design.palette];
  const win = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const step = running?.steps[running.index];
  // Where the button being explained is (null: nowhere, the card alone); undefined while still looking.
  const [found, setFound] = useState<{ step: TourStep; rect: Rect | null } | null>(null);
  const rect = found && found.step === step ? found.rect : undefined;

  // Walk to the step's screen.
  useEffect(() => {
    if (step) walkTo(step.route, pathname);
    // Only when the step changes: if you're already there, stay put.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Find the button, once the screen has finished moving.
  const { locate } = tour;
  useEffect(() => {
    if (!step) return;
    const setRect = (r: Rect | null) => setFound({ step, rect: r });
    let cancelled = false;
    let last: Rect | null = null;
    const started = Date.now();
    const look = async () => {
      if (cancelled) return;
      Keyboard.dismiss(); // a page that opens with its keyboard up would hide the card
      if (!step.target) {
        // Nothing to ring: give the page a moment to arrive, then show the card.
        if (Date.now() - started >= 450) return setRect(null);
        return void setTimeout(look, TICK_MS);
      }
      const r = await locate(step.target, win);
      if (cancelled) return;
      const still = r && last && Math.abs(r.x - last.x) < 1 && Math.abs(r.y - last.y) < 1 && Math.abs(r.width - last.width) < 1 && Math.abs(r.height - last.height) < 1;
      if (still) return setRect(r);
      if (Date.now() - started > LOOK_MS) return setRect(r); // whatever we have (or nothing: the card alone)
      last = r;
      setTimeout(look, TICK_MS);
    };
    const t = setTimeout(look, TICK_MS);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [step, locate, win]);

  if (!running || !step) return null;

  const last = running.index === running.steps.length - 1;
  const whole = running.part === 'all';
  const finish = () => {
    tour.stop();
    walkTo(running.returnTo ?? '/', pathname);
  };

  // The ring, kept on screen.
  const hole = rect
    ? (() => {
        const x = Math.max(4, rect.x - PAD);
        const y = Math.max(4, rect.y - PAD);
        const r = Math.min(win.width - 4, rect.x + rect.width + PAD);
        const b = Math.min(win.height - 4, rect.y + rect.height + PAD);
        return { x, y, width: Math.max(0, r - x), height: Math.max(0, b - y) };
      })()
    : null;

  // The card goes on whichever side of the ring has more room; without a ring, near the bottom.
  const cardW = Math.min(440, win.width - 24);
  const left = hole ? Math.min(Math.max(12, hole.x + hole.width / 2 - cardW / 2), win.width - cardW - 12) : (win.width - cardW) / 2;
  const top = insets.top + 12;
  const bottom = insets.bottom + 12;
  let place: { top?: number; bottom?: number };
  if (!hole) place = { bottom: bottom + 40 };
  else {
    const above = hole.y - top;
    const below = win.height - (hole.y + hole.height) - bottom;
    if (Math.max(above, below) < 230) place = { bottom }; // a big target: the card sits over its lower part
    else if (below >= above) place = { top: hole.y + hole.height + 14 };
    else place = { bottom: win.height - hole.y + 14 };
  }

  const dim = 'rgba(12,8,4,0.68)';
  const looking = rect === undefined;

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      {/* Catches every touch, so nothing behind changes while you read. */}
      <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} />
      {hole ? (
        <>
          <View pointerEvents="none" style={[styles.dim, { backgroundColor: dim, left: 0, top: 0, right: 0, height: hole.y }]} />
          <View pointerEvents="none" style={[styles.dim, { backgroundColor: dim, left: 0, top: hole.y + hole.height, right: 0, bottom: 0 }]} />
          <View pointerEvents="none" style={[styles.dim, { backgroundColor: dim, left: 0, top: hole.y, width: hole.x, height: hole.height }]} />
          <View pointerEvents="none" style={[styles.dim, { backgroundColor: dim, left: hole.x + hole.width, top: hole.y, right: 0, height: hole.height }]} />
          <View pointerEvents="none" style={[styles.ring, { borderColor: p.accent, left: hole.x - 3, top: hole.y - 3, width: hole.width + 6, height: hole.height + 6 }]} />
        </>
      ) : (
        // No button to point at: the page shows through a lighter dim, so you can see what's described.
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: step.target || looking ? dim : 'rgba(12,8,4,0.4)' }]} />
      )}

      {!looking && (
        <View style={[styles.card, { width: cardW, left, backgroundColor: p.paper, borderColor: p.accent }, place]}>
          <View style={styles.head}>
            <Text style={[styles.count, { color: p.paperInk }]}>
              Step {running.index + 1} of {running.steps.length}
            </Text>
            {!last && (
              <Pressable onPress={finish} hitSlop={10} accessibilityRole="button" accessibilityLabel={whole ? 'Skip the walkthrough' : 'Close'}>
                <Text style={[styles.skip, { color: p.paperInk }]}>{whole ? 'Skip walkthrough' : 'Close'}</Text>
              </Pressable>
            )}
          </View>
          <Text style={[styles.title, { color: p.paperInk }]} accessibilityRole="header">
            {step.title}
          </Text>
          <Text style={[styles.body, { color: p.paperInk }]}>{step.body}</Text>
          <View style={styles.buttons}>
            {running.index > 0 ? <Button label="Back" kind="secondary" icon="arrow-left" onPress={() => tour.go(running.index - 1)} style={styles.button} /> : <View style={styles.button} />}
            <Button label={last ? (whole ? 'Finish' : 'Done') : 'Next'} icon={last ? 'check' : 'arrow-right'} onPress={last ? finish : () => tour.go(running.index + 1)} style={styles.button} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { position: 'absolute' },
  ring: { position: 'absolute', borderWidth: 3, borderRadius: 14 },
  card: {
    position: 'absolute',
    borderRadius: 16,
    borderWidth: 2,
    padding: 18,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  count: { fontSize: 13, opacity: 0.7 },
  skip: { fontSize: 15, fontWeight: '600', textDecorationLine: 'underline', opacity: 0.85 },
  title: { fontFamily: serif, fontSize: 22, fontWeight: '700' },
  body: { fontSize: 17, lineHeight: 24 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 6 },
  button: { flex: 1 },
});
