// Sending a friend request: your letter is written out, folds in three, is sealed into an envelope,
// and slips under the door of the library you're asking to visit.
import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { PALETTES, resolveDesign, type Design } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { nativeDriver, useMotion } from '@/lib/motion';

import { DoorPreview } from './Door';
import { Envelope, INK, LetterPaper, PAPER, PAPER_DARK } from './FriendLetters';

const READ_MS = 900; // a moment to see the letter before it folds
const FOLD_MS = 700;
const SEAL_MS = 450;
const CARRY_MS = 900; // the envelope comes down to the floor in front of the door
const SLIP_MS = 750; // and slides under it
const DONE_MS = 1600; // "on its way" shows this long before it closes by itself

/** The library you're writing to; door is their front door as search found it. */
type Recipient = { name: string; username: string; door?: Pick<Partial<Design>, 'vibe' | 'door'> | null };

type Props = {
  /** The library you're writing to, or null when no letter is being sent. */
  to: Recipient | null;
  /** Your own library, signing the letter, and whose colours the scene is in. */
  from: { name: string; username: string };
  design: Design;
  onDone: () => void;
};

export function SendLetter({ to, from, design, onDone }: Props) {
  return (
    <Modal visible={!!to} transparent animationType="fade" onRequestClose={onDone}>
      {to && <Scene key={to.username} to={to} from={from} design={design} onDone={onDone} />}
    </Modal>
  );
}

function Scene({ to, from, design, onDone }: { to: Recipient; from: { name: string; username: string }; design: Design; onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const { reduced } = useMotion();
  const p = PALETTES[design.palette];
  // Their own front door, as search found it (a plain, friendly one if it isn't known).
  const [theirDoor] = useState(() => resolveDesign(to.door ?? undefined).door);
  const [fold] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [seal] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [carry] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [slip] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [finished, setFinished] = useState(reduced); // with Reduce Motion, it's simply sent

  // The door stands on the floor in the lower part of the screen; the letter starts above it.
  const floorY = H * 0.8;
  const doorW = Math.min(W * 0.4, 170, (floorY - H * 0.08) / 2.3);
  const doorH = doorW * 2;
  const doorTop = floorY - doorH;
  const letterW = Math.min(W - 48, 340);
  const letterTop = Math.max(24, H * 0.1);
  const letterH = Math.min(H * 0.4, 210);
  const envW = doorW * 0.6;
  const envH = envW * 0.66;
  // Where the envelope comes to rest, lying on the floor just in front of the door.
  const restLeft = (W - envW) / 2;
  const restTop = floorY + 6;
  // Where it is as the letter is sealed into it: where the letter was, as big as the folded letter.
  const sealScale = (letterW * 0.8) / envW;
  const sealDy = letterTop + letterH / 2 - (restTop + envH / 2);

  useEffect(() => {
    if (reduced) {
      const t = setTimeout(onDone, DONE_MS);
      return () => clearTimeout(t);
    }
    let t: ReturnType<typeof setTimeout> | undefined;
    const play = Animated.sequence([
      Animated.delay(READ_MS),
      Animated.timing(fold, { toValue: 1, duration: FOLD_MS, easing: Easing.inOut(Easing.cubic), useNativeDriver: nativeDriver }),
      Animated.timing(seal, { toValue: 1, duration: SEAL_MS, easing: Easing.out(Easing.quad), useNativeDriver: nativeDriver }),
      Animated.timing(carry, { toValue: 1, duration: CARRY_MS, easing: Easing.inOut(Easing.cubic), useNativeDriver: nativeDriver }),
      Animated.timing(slip, { toValue: 1, duration: SLIP_MS, easing: Easing.in(Easing.quad), useNativeDriver: nativeDriver }),
    ]);
    play.start(({ finished: done }) => {
      if (!done) return;
      setFinished(true);
      t = setTimeout(onDone, DONE_MS);
    });
    return () => {
      play.stop();
      clearTimeout(t);
    };
  }, [fold, seal, carry, slip, reduced, onDone]);

  return (
    <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: p.wall }]} onPress={finished ? onDone : undefined} accessibilityLabel={`Your letter to ${to.name} is on its way`}>
      {/* their door, on the floor */}
      <View style={[styles.floor, { top: floorY, backgroundColor: p.floor }]} />
      <View style={{ position: 'absolute', left: (W - doorW) / 2, top: doorTop }}>
        <DoorPreview design={{ ...design, door: theirDoor }} width={doorW} name={to.name} />
      </View>
      <View style={[styles.step, { left: (W - doorW) / 2 - 8, top: floorY - 2, width: doorW + 16 }]} />

      {/* The letter, written out, then folding in three. */}
      <Animated.View
        style={[
          styles.letter,
          {
            left: (W - letterW) / 2,
            top: letterTop,
            width: letterW,
            minHeight: letterH,
            opacity: seal.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0, 0] }),
            transform: [
              { scaleX: fold.interpolate({ inputRange: [0, 1], outputRange: [1, 0.8] }) },
              { scaleY: fold.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.62, 0.3] }) },
            ],
          },
        ]}>
        <Animated.View style={{ gap: 10, opacity: fold.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0, 0] }) }}>
          <LetterPaper to={to.name} fromName={from.name} fromUsername={from.username}>
            <Text style={styles.sign}>Yours, {from.name}</Text>
          </LetterPaper>
        </Animated.View>
        <Animated.View style={[styles.crease, { top: '33%', opacity: fold.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.6] }) }]} />
        <Animated.View style={[styles.crease, { top: '66%', opacity: fold.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.6] }) }]} />
      </Animated.View>

      {/* Sealed into its envelope, then carried down to the floor in front of the door. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Animated.View
          style={{
            position: 'absolute',
            left: restLeft,
            top: restTop,
            opacity: Animated.multiply(seal, slip.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] })),
            transform: [
              { translateY: carry.interpolate({ inputRange: [0, 1], outputRange: [sealDy, 0] }) },
              { translateY: slip.interpolate({ inputRange: [0, 1], outputRange: [0, -(envH * 0.55 + 10)] }) },
              { scale: carry.interpolate({ inputRange: [0, 1], outputRange: [sealScale, 1] }) },
              // lying flat on the floor, seen from above at a slant
              { scaleY: carry.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0.55] }) },
              { scale: slip.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }) },
            ],
          }}>
          <Envelope width={envW} />
        </Animated.View>
      </View>
      {/* The door again, in front, once the envelope starts sliding under it: the part that has gone
          under is hidden, and the part still on the floor shows. */}
      <Animated.View
        pointerEvents="none"
        style={{ position: 'absolute', left: (W - doorW) / 2, top: doorTop, width: doorW, height: doorH, overflow: 'hidden', opacity: slip.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, 1, 1] }) }}>
        <DoorPreview design={{ ...design, door: theirDoor }} width={doorW} name={to.name} />
      </Animated.View>

      {finished && (
        <View style={[styles.done, { top: letterTop }]}>
          <Text style={[styles.doneTitle, { color: p.ink }]}>Your letter is on its way</Text>
          <Text style={[styles.doneSub, { color: p.ink }]}>It’s waiting for {to.name} in their library. Once they let you in, you can visit.</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  step: { position: 'absolute', height: 8, borderRadius: 2, backgroundColor: '#8a8277' },
  letter: { position: 'absolute', backgroundColor: PAPER, borderWidth: 1, borderColor: PAPER_DARK, borderRadius: 4, padding: 22, boxShadow: '0px 10px 24px rgba(0, 0, 0, 0.35)' },
  sign: { fontFamily: serif, fontSize: 17, fontStyle: 'italic', color: INK, marginTop: 4 },
  crease: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: PAPER_DARK },
  done: { position: 'absolute', left: 24, right: 24, alignItems: 'center', gap: 8 },
  doneTitle: { fontFamily: serif, fontSize: 24, fontWeight: '700', textAlign: 'center' },
  doneSub: { fontSize: 15, textAlign: 'center', opacity: 0.85, maxWidth: 360 },
});
