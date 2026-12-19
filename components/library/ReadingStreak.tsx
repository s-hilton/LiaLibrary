import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { podiumHeight } from '@/components/library/Podium';
import type { Design } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { STREAK_MAX } from '@/lib/streak';

const native = Platform.OS !== 'web';
const SLOTS = 5;
const BRASS = '#c9a24a';
const BRASS_DARK = '#8a6a26';
const CARD = '#f4ecd8';
const INK = '#2a1d14';

/** How far down the podium's front the sign hangs from: under the lectern's rail, the pedestal's rail, the stand's apron. */
const HOOK: Record<Design['podium']['style'], number> = { lectern: 0.2, pedestal: 0.1, stand: 0.2 };

/**
 * The reading streak: a little manual flip counter hanging by two cords from the front of the
 * podium, a brass plate saying "Reading Streak" over five number cards on rings. Slots the count
 * doesn't reach show 0. When the count changes, the old cards flip up over their rings.
 */
export function ReadingStreak({ design, podiumWidth, count }: { design: Design; podiumWidth: number; count: number }) {
  const w = podiumWidth;
  const h = podiumHeight(design, w);
  // On a phone's narrower podium the sign keeps a readable size, overlapping the podium's sides a little.
  const signW = Math.min(w * 0.8, Math.max(w * 0.62, 128));
  const pad = Math.max(3, signW * 0.04);
  const gap = Math.max(2, signW * 0.025);
  const cardW = (signW - pad * 2 - gap * (SLOTS - 1)) / SLOTS;
  const cardH = cardW * 1.38;
  const plateH = Math.max(12, signW * 0.15);
  const cord = Math.max(5, h * 0.05);
  // The cards only turn while you can see them: a day logged on the progress screen flips over
  // once you're back at the podium, a moment after you arrive, and the sign rocks on its cords.
  const focused = useIsFocused();
  const [shownCount, setShownCount] = useState(count);
  const [swing] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!focused || count === shownCount) return;
    const t = setTimeout(() => {
      setShownCount(count);
      swing.setValue(1);
      Animated.spring(swing, { toValue: 0, friction: 2.2, tension: 40, useNativeDriver: native }).start();
    }, 650);
    return () => clearTimeout(t);
  }, [focused, count, shownCount, swing]);
  const digits = String(Math.max(0, Math.min(STREAK_MAX, Math.floor(shownCount)))).padStart(SLOTS, '0').split('');

  return (
    <Animated.View
      pointerEvents="none"
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Reading streak: ${count} ${count === 1 ? 'day' : 'days'}`}
      style={[
        styles.sign,
        {
          top: h * HOOK[design.podium.style],
          left: (w - signW) / 2,
          width: signW,
          transformOrigin: 'top',
          transform: [{ rotate: swing.interpolate({ inputRange: [-1, 1], outputRange: ['-3deg', '3deg'] }) }],
        },
      ]}>
      {/* the two cords, from little brass screws in the podium down to the plate */}
      <Svg width={signW} height={cord + 2}>
        {[signW * 0.18, signW * 0.82].map((x) => (
          <Path key={x} d={`M${x} 2 L${x} ${cord + 2}`} stroke="#3a2a1c" strokeWidth={1.3} strokeLinecap="round" />
        ))}
        {[signW * 0.18, signW * 0.82].map((x) => (
          <Circle key={`s${x}`} cx={x} cy={2} r={1.8} fill={BRASS} stroke={BRASS_DARK} strokeWidth={0.6} />
        ))}
      </Svg>
      <View style={[styles.board, { padding: pad, paddingTop: pad * 0.7, borderRadius: pad }]}>
        <View style={[styles.plate, { height: plateH, borderRadius: plateH * 0.25 }]}>
          <Text style={[styles.label, { fontSize: plateH * 0.56 }]} numberOfLines={1} adjustsFontSizeToFit>
            Reading Streak
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap, marginTop: pad * 0.8 }}>
          {digits.map((d, i) => (
            <FlipCard key={i} digit={d} width={cardW} height={cardH} delay={(SLOTS - 1 - i) * 140} />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

/** One number card on its two rings. A new number shows the old card flipping up and over. */
function FlipCard({ digit, width, height, delay }: { digit: string; width: number; height: number; delay: number }) {
  const [shown, setShown] = useState(digit);
  const [old, setOld] = useState<string | null>(null);
  const [flip] = useState(() => new Animated.Value(0));
  if (digit !== shown) {
    setOld(shown);
    setShown(digit);
  }

  useEffect(() => {
    if (old === null) return;
    flip.setValue(0);
    const anim = Animated.sequence([
      Animated.delay(delay),
      Animated.timing(flip, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
    ]);
    anim.start(({ finished }) => finished && setOld(null));
    return () => anim.stop();
  }, [old, flip, delay]);

  return (
    <View style={{ width, height: height + 3 }}>
      <Card digit={shown} width={width} height={height} />
      {old !== null && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backfaceVisibility: 'hidden',
              transformOrigin: 'top',
              opacity: flip.interpolate({ inputRange: [0, 0.45, 0.5, 1], outputRange: [1, 1, 0, 0] }),
              transform: [{ perspective: 300 }, { rotateX: flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-180deg'] }) }],
            },
          ]}>
          <Card digit={old} width={width} height={height} />
        </Animated.View>
      )}
      {/* the rings stay put in front of the cards */}
      <View style={[styles.rings, { width }]} pointerEvents="none">
        {[0.28, 0.72].map((f) => (
          <View key={f} style={[styles.ring, { left: width * f - 2.5 }]} />
        ))}
      </View>
    </View>
  );
}

function Card({ digit, width, height }: { digit: string; width: number; height: number }) {
  return (
    <View style={[styles.card, { width, height, marginTop: 3, borderRadius: Math.max(1.5, width * 0.08) }]}>
      <Text style={[styles.digit, { fontSize: height * 0.7, lineHeight: height * 0.95 }]}>{digit}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sign: { position: 'absolute', alignItems: 'center' },
  board: {
    alignSelf: 'stretch',
    marginTop: -1,
    backgroundColor: '#2b1e15',
    borderWidth: 1,
    borderColor: BRASS_DARK,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  plate: { backgroundColor: BRASS, borderWidth: 1, borderColor: BRASS_DARK, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  label: { color: INK, fontFamily: serif, fontWeight: '700', letterSpacing: 0.4 },
  card: {
    backgroundColor: CARD,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#a89270',
    overflow: 'hidden',
  },
  digit: { color: INK, fontFamily: serif, fontWeight: '700', textAlign: 'center', includeFontPadding: false },
  rings: { position: 'absolute', top: 0, height: 7 },
  ring: { position: 'absolute', top: 0, width: 5, height: 7, borderRadius: 3, borderWidth: 1.2, borderColor: BRASS, backgroundColor: 'transparent' },
});
