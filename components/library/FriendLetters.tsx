// Friend requests are letters. The sender sees theirs fold into an envelope and slip under a door
// (SendLetter.tsx); the one asked finds it floating in their podium room, sealed with wax, and when
// they tap it the envelope opens and the letter unfolds, to let them in or not.
import { useEffect, useId, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Easing, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { notify } from '@/lib/confirm';
import type { Palette } from '@/lib/design';
import { serif } from '@/lib/fonts';
import type { Friendship } from '@/lib/friends';
import { nativeDriver, useMotion } from '@/lib/motion';

export const PAPER = '#f3e6c8';
export const PAPER_DARK = '#d9c39a';
export const INK = '#4a3218';
const WAX = '#a3221d';

/**
 * An envelope, `width` wide (two thirds as tall), seen from the back. Sealed: flap down, wax seal.
 * `open`: the flap is up and away, and the letter shows inside.
 */
export function Envelope({ width, open }: { width: number; open?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const w = width;
  const h = width * 0.66;
  const r = w * 0.09;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Defs>
        <LinearGradient id={`paper${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#fbf1da" />
          <Stop offset="1" stopColor={PAPER} />
        </LinearGradient>
        <LinearGradient id={`flap${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={PAPER_DARK} />
          <Stop offset="1" stopColor="#e8d6b0" />
        </LinearGradient>
      </Defs>
      <Rect x={0.75} y={0.75} width={w - 1.5} height={h - 1.5} rx={3} fill={`url(#paper${uid})`} stroke={PAPER_DARK} strokeWidth={1.5} />
      {open && (
        <>
          {/* inside the envelope: its shadowed back, and the top of the folded letter */}
          <Path d={`M1 1 L${w - 1} 1 L${w - 1} ${h * 0.7} L1 ${h * 0.7} Z`} fill="#bda57a" />
          <Rect x={w * 0.1} y={h * 0.08} width={w * 0.8} height={h * 0.7} rx={2} fill="#fbf6ea" stroke={PAPER_DARK} strokeWidth={1} />
          {/* the front pocket over it */}
          <Path d={`M1 ${h * 0.34} L${w / 2} ${h * 0.62} L${w - 1} ${h * 0.34} L${w - 1} ${h - 1} L1 ${h - 1} Z`} fill={`url(#paper${uid})`} stroke={PAPER_DARK} strokeWidth={1.2} strokeLinejoin="round" />
        </>
      )}
      {/* the side and bottom folds */}
      <Path d={`M1 ${h - 1} L${w / 2} ${h * 0.5} L${w - 1} ${h - 1}`} fill="none" stroke={PAPER_DARK} strokeWidth={1.2} />
      {/* the flap, folded down to the seal */}
      {!open && (
      <>
      <Path d={`M1 1 L${w / 2} ${h * 0.56} L${w - 1} 1 Z`} fill={`url(#flap${uid})`} stroke="#c7ad7d" strokeWidth={1.2} strokeLinejoin="round" />
      {/* the wax seal: a blob with a pressed ring and a little book in it */}
      <G>
        <Circle cx={w / 2} cy={h * 0.54} r={r * 1.15} fill={WAX} opacity={0.55} />
        <Circle cx={w / 2} cy={h * 0.54} r={r} fill={WAX} />
        <Circle cx={w / 2} cy={h * 0.54} r={r * 0.68} fill="none" stroke="#6e1410" strokeWidth={Math.max(1, r * 0.12)} />
        <Path
          d={`M${w / 2} ${h * 0.54 - r * 0.25} Q${w / 2 - r * 0.22} ${h * 0.54 - r * 0.36} ${w / 2 - r * 0.42} ${h * 0.54 - r * 0.25} V${h * 0.54 + r * 0.3} Q${w / 2 - r * 0.22} ${h * 0.54 + r * 0.2} ${w / 2} ${h * 0.54 + r * 0.3} Q${w / 2 + r * 0.22} ${h * 0.54 + r * 0.2} ${w / 2 + r * 0.42} ${h * 0.54 + r * 0.3} V${h * 0.54 - r * 0.25} Q${w / 2 + r * 0.22} ${h * 0.54 - r * 0.36} ${w / 2} ${h * 0.54 - r * 0.25} Z`}
          fill="#e45a4f"
          opacity={0.8}
        />
        <Circle cx={w / 2 - r * 0.35} cy={h * 0.54 - r * 0.4} r={r * 0.18} fill="#fff" opacity={0.35} />
      </G>
      </>
      )}
    </Svg>
  );
}

/** The most letters floating at once; the rest wait their turn behind the last one. */
const MAX_LETTERS = 3;

type Props = {
  letters: Friendship[];
  width: number;
  height: number;
  /** Your library's name, to address the letter to. */
  to: string;
  palette: Palette;
  onAccept: (f: Friendship) => Promise<void>;
  onDecline: (f: Friendship) => Promise<void>;
};

/** Letters floating low in the podium room, to the left of the podium; tap one to open it. */
export function FriendLetters({ letters, width, height, to, palette, onAccept, onDecline }: Props) {
  const [opened, setOpened] = useState<Friendship | null>(null);
  if (!width || !height) return null;
  const size = Math.round(Math.max(64, Math.min(96, width * 0.16)));
  const shown = letters.slice(0, MAX_LETTERS);
  const more = letters.length - shown.length;
  // `opened` may have been answered elsewhere (on the Friends page) meanwhile.
  const open = opened && letters.find((l) => l.user_id === opened.user_id) ? opened : null;
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {shown.map((f, i) => {
        const x = Math.max(8, Math.min(width * 0.3 - size / 2, width / 2 - size * 1.6)) - i * size * 0.18;
        const y = height - size * 0.66 - 64 - i * (size * 0.66 + 22);
        return <FloatingLetter key={f.user_id} letter={f} index={i} size={size} x={x} y={y} more={i === shown.length - 1 ? more : 0} onOpen={() => setOpened(f)} />;
      })}
      <LetterSheet letter={open} to={to} palette={palette} onClose={() => setOpened(null)} onAccept={onAccept} onDecline={onDecline} />
    </View>
  );
}

function FloatingLetter({ letter, index, size, x, y, more, onOpen }: { letter: Friendship; index: number; size: number; x: number; y: number; more: number; onOpen: () => void }) {
  const { reduced } = useMotion();
  const [drift] = useState(() => new Animated.Value(0));
  const [appear] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: reduced ? 0 : 800, delay: reduced ? 0 : 600 + index * 300, easing: Easing.out(Easing.back(1.4)), useNativeDriver: nativeDriver }).start();
    if (reduced) return;
    const loop = Animated.loop(Animated.timing(drift, { toValue: 1, duration: 4600 + index * 900, easing: Easing.linear, useNativeDriver: nativeDriver }));
    loop.start();
    return () => loop.stop();
  }, [appear, drift, index, reduced]);

  // A full turn of a circle, sampled, so the float is smooth and loops without a jump.
  const wave = (amp: number, phase: number) => {
    const inputRange = Array.from({ length: 13 }, (_, i) => i / 12);
    return drift.interpolate({ inputRange, outputRange: inputRange.map((t) => amp * Math.sin((t + phase) * Math.PI * 2)) });
  };
  const tilt = wave(7, index * 0.3 + 0.1).interpolate({ inputRange: [-7, 7], outputRange: ['-7deg', '7deg'] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity: appear,
        transform: [{ translateY: wave(10, index * 0.41) }, { translateX: wave(4, index * 0.23 + 0.25) }, { rotate: tilt }, { scale: appear }],
      }}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`A letter from ${letter.name} (@${letter.username}). Tap to open it.`} style={styles.letter}>
        <Envelope width={size} />
        <Text style={styles.from} numberOfLines={1}>@{letter.username}</Text>
        {more > 0 && (
          <View style={styles.more}>
            <Text style={styles.moreText}>+{more}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/** The words of a friend request, on a sheet of letter paper. Used by both sender and receiver. */
export function LetterPaper({ to, fromName, fromUsername, children }: { to: string; fromName: string; fromUsername: string; children?: ReactNode }) {
  return (
    <>
      <Text style={styles.dear}>Dear {to},</Text>
      <Text style={styles.body}>
        <Text style={{ fontWeight: '700' }}>{fromName}</Text> (@{fromUsername}) would like to be friends, and to visit your library.
      </Text>
      <Text style={styles.body}>Friends can look round each other’s bookcases, but can’t add or change anything.</Text>
      {children}
    </>
  );
}

const OPEN_MS = 450; // the seal breaks and the flap lifts
const RISE_MS = 550; // the folded letter comes up out of the envelope
const UNFOLD_MS = 650; // and unfolds

/** The letter, opened: the envelope opens, the letter rises out of it and unfolds, with the answer. */
function LetterSheet({ letter, to, palette, onClose, onAccept, onDecline }: { letter: Friendship | null; to: string; palette: Palette; onClose: () => void; onAccept: (f: Friendship) => Promise<void>; onDecline: (f: Friendship) => Promise<void> }) {
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null);
  const answer = async (kind: 'accept' | 'decline') => {
    if (!letter) return;
    setBusy(kind);
    try {
      await (kind === 'accept' ? onAccept : onDecline)(letter);
      onClose();
    } catch (e) {
      notify(kind === 'accept' ? 'Couldn’t accept' : 'Couldn’t decline', (e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  return (
    <Modal visible={!!letter} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close the letter">
        {letter && (
          <Unfolding key={letter.user_id}>
            <LetterPaper to={to} fromName={letter.name} fromUsername={letter.username}>
              <Text style={styles.sign}>Will you let them in?</Text>
              <View style={styles.buttons}>
                <Pressable onPress={() => answer('accept')} disabled={!!busy} style={[styles.button, { backgroundColor: palette.accent }]} accessibilityRole="button">
                  {busy === 'accept' ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Let them in</Text>}
                </Pressable>
                <Pressable onPress={() => answer('decline')} disabled={!!busy} style={[styles.button, styles.decline]} accessibilityRole="button">
                  {busy === 'decline' ? <ActivityIndicator color={INK} /> : <Text style={[styles.buttonText, { color: INK }]}>No, thank you</Text>}
                </Pressable>
              </View>
              <Pressable onPress={onClose} style={styles.later} accessibilityRole="button">
                <Text style={{ color: INK, opacity: 0.7, textDecorationLine: 'underline' }}>Decide later</Text>
              </Pressable>
            </LetterPaper>
          </Unfolding>
        )}
      </Pressable>
    </Modal>
  );
}

/** Plays the envelope opening and the letter unfolding, then holds the letter (its children) open. */
function Unfolding({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const { reduced } = useMotion();
  const [open] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [rise] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [unfold] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const envW = Math.min(width - 80, 260);
  const envH = envW * 0.66;

  useEffect(() => {
    if (reduced) return;
    const play = Animated.sequence([
      Animated.delay(150),
      Animated.timing(open, { toValue: 1, duration: OPEN_MS, easing: Easing.out(Easing.quad), useNativeDriver: nativeDriver }),
      Animated.timing(rise, { toValue: 1, duration: RISE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }),
      Animated.timing(unfold, { toValue: 1, duration: UNFOLD_MS, easing: Easing.inOut(Easing.cubic), useNativeDriver: nativeDriver }),
    ]);
    play.start();
    return () => play.stop();
  }, [open, rise, unfold, reduced]);

  return (
    <View style={styles.unfoldArea} pointerEvents="box-none">
      {/* The envelope: sealed, then open, then dropping away as the letter unfolds. */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.envelopeAt,
          {
            opacity: unfold.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.6, 0] }),
            transform: [{ translateY: unfold.interpolate({ inputRange: [0, 1], outputRange: [0, envH * 0.8] }) }, { scale: unfold.interpolate({ inputRange: [0, 1], outputRange: [1, 0.85] }) }],
          },
        ]}>
        <Animated.View style={{ opacity: open.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }}>
          <Envelope width={envW} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: open }]}>
          <Envelope width={envW} open />
        </Animated.View>
      </Animated.View>
      {/* The letter: folded in three as it comes out, then opening out to full size. */}
      <Animated.View
        style={[
          styles.paper,
          {
            opacity: rise.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 1] }),
            transform: [
              { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [envH * 0.15, -envH * 0.35] }) },
              { translateY: unfold.interpolate({ inputRange: [0, 1], outputRange: [0, envH * 0.35] }) },
              { scaleX: unfold.interpolate({ inputRange: [0, 1], outputRange: [Math.min(1, (envW * 0.8) / Math.min(width - 40, 420)), 1] }) },
              { scaleY: unfold.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.3, 0.62, 1] }) },
            ],
          },
        ]}>
        <Pressable onPress={() => {}}>
          <Animated.View style={{ opacity: unfold.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 0, 1] }), gap: 10 }}>{children}</Animated.View>
        </Pressable>
        {/* the creases where it was folded, fading as it flattens out */}
        <Animated.View pointerEvents="none" style={[styles.crease, { top: '33%', opacity: unfold.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.12] }) }]} />
        <Animated.View pointerEvents="none" style={[styles.crease, { top: '66%', opacity: unfold.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.12] }) }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  letter: { alignItems: 'center', boxShadow: '0px 10px 14px rgba(0, 0, 0, 0.3)', borderRadius: 4 },
  from: { marginTop: 4, color: '#f6efe2', fontSize: 11, fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4, maxWidth: 120 },
  more: { position: 'absolute', top: -8, right: -8, backgroundColor: WAX, borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  moreText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  paper: { width: '100%', maxWidth: 420, backgroundColor: PAPER, borderRadius: 4, padding: 24, borderWidth: 1, borderColor: PAPER_DARK, boxShadow: '0px 12px 30px rgba(0, 0, 0, 0.4)' },
  unfoldArea: { width: '100%', maxWidth: 420, alignItems: 'center', justifyContent: 'center' },
  envelopeAt: { position: 'absolute', alignSelf: 'center' },
  crease: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: PAPER_DARK },
  dear: { fontFamily: serif, fontSize: 20, fontStyle: 'italic', color: INK },
  body: { fontFamily: serif, fontSize: 16, lineHeight: 23, color: INK },
  sign: { fontFamily: serif, fontSize: 17, fontStyle: 'italic', color: INK, marginTop: 4 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 8, flexWrap: 'wrap' },
  button: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 14, minHeight: 42 },
  decline: { borderWidth: 1, borderColor: PAPER_DARK, backgroundColor: '#fbf3df' },
  buttonText: { color: '#fff', fontWeight: '700' },
  later: { alignSelf: 'center', marginTop: 4, padding: 4 },
});
