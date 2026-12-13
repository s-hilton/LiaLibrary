// In the podium room, each book you were waiting for that has just come out floats by in a soap
// bubble: its cover, drifting gently, caught in a shimmering bubble. Tap it and the bubble pops.
// Otherwise it floats there for a week (lib/releases.ts).
import { useEffect, useId, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import type { Palette } from '@/lib/design';
import { nativeDriver, useMotion } from '@/lib/motion';
import type { Book } from '@/lib/types';

import { BookCover } from './BookOnPodium';

/** The most bubbles shown at once; the rest wait their turn. */
const MAX_BUBBLES = 6;

type Props = {
  books: Book[];
  width: number;
  height: number;
  /** Where the room starts below the top bar. */
  top: number;
  palette: Palette;
  onPop: (book: Book) => void;
};

export function ReleaseBubbles({ books, width, height, top, palette, onPop }: Props) {
  if (!width || !height || !books.length) return null;
  const size = Math.round(Math.max(78, Math.min(120, width * 0.2)));
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {books.slice(0, MAX_BUBBLES).map((b, i) => {
        // Either side of the podium, one above another, clear of the plaque in the middle.
        const left = i % 2 === 0;
        const x = (left ? width * 0.14 : width * 0.86) - size / 2;
        const y = top + 50 + Math.floor(i / 2) * (size + 24) + (left ? 0 : size * 0.35);
        if (y + size > height - 60) return null;
        return <Bubble key={b.id} book={b} index={i} size={size} x={Math.max(6, Math.min(width - size - 6, x))} y={y} palette={palette} onPop={onPop} />;
      })}
    </View>
  );
}

/** Droplets flung out when a bubble pops. */
const DROPS = 10;

function Bubble({ book, index, size, x, y, palette, onPop }: { book: Book; index: number; size: number; x: number; y: number; palette: Palette; onPop: (b: Book) => void }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { reduced } = useMotion();
  const [drift] = useState(() => new Animated.Value(0));
  const [appear] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(0));
  const [popping, setPopping] = useState(false);

  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: reduced ? 0 : 700, delay: reduced ? 0 : index * 250, easing: Easing.out(Easing.back(1.6)), useNativeDriver: nativeDriver }).start();
    if (reduced) return;
    // Each bubble bobs at its own pace, so they never move in step.
    const loop = Animated.loop(Animated.timing(drift, { toValue: 1, duration: 5200 + index * 700, easing: Easing.linear, useNativeDriver: nativeDriver }));
    loop.start();
    return () => loop.stop();
  }, [appear, drift, index, reduced]);

  const press = () => {
    if (popping) return;
    setPopping(true);
    Animated.timing(pop, { toValue: 1, duration: reduced ? 1 : 380, easing: Easing.out(Easing.quad), useNativeDriver: nativeDriver }).start(() => onPop(book));
  };

  // A full turn of a circle, sampled, so the bob is smooth and loops without a jump.
  const wave = (amp: number, phase: number) => {
    const inputRange = Array.from({ length: 13 }, (_, i) => i / 12);
    return drift.interpolate({ inputRange, outputRange: inputRange.map((t) => amp * Math.sin((t + phase) * Math.PI * 2)) });
  };
  const coverW = size * 0.46;
  const r = size / 2;

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: x, top: y, width: size, height: size }}>
      {/* The bubble, floating */}
      <Animated.View
        style={{
          width: size,
          height: size,
          opacity: Animated.multiply(appear, pop.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, 0, 0] })),
          transform: [
            { translateY: wave(9, index * 0.37) },
            { translateX: wave(5, index * 0.21 + 0.25) },
            { scale: Animated.multiply(appear, pop.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, 1.3, 1.3] })) },
          ],
        }}>
        <Pressable
          onPress={press}
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={`${book.title} is out now! Tap to pop the bubble.`}>
          <View style={styles.centre}>
            <Animated.View style={{ transform: [{ rotate: wave(6, index * 0.5).interpolate({ inputRange: [-6, 6], outputRange: ['-6deg', '6deg'] }) }] }}>
              <View style={styles.coverShadow}>
                <BookCover book={book} width={coverW} palette={palette} />
              </View>
            </Animated.View>
          </View>
          {/* The film of the bubble over the cover: clear in the middle, rainbow-tinted at the rim. */}
          <Svg width={size} height={size} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <RadialGradient id={`film${uid}`} cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#ffffff" stopOpacity={0} />
                <Stop offset="0.72" stopColor="#ffffff" stopOpacity={0.04} />
                <Stop offset="0.9" stopColor="#bfe8ff" stopOpacity={0.22} />
                <Stop offset="1" stopColor="#ffffff" stopOpacity={0.5} />
              </RadialGradient>
              <LinearGradient id={`rim${uid}`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#ff9ad5" stopOpacity={0.85} />
                <Stop offset="0.35" stopColor="#fff3a8" stopOpacity={0.7} />
                <Stop offset="0.65" stopColor="#8ef0ff" stopOpacity={0.8} />
                <Stop offset="1" stopColor="#b69bff" stopOpacity={0.85} />
              </LinearGradient>
            </Defs>
            <Circle cx={r} cy={r} r={r - 1.5} fill={`url(#film${uid})`} stroke={`url(#rim${uid})`} strokeWidth={1.6} />
            {/* light caught on the curve: a bright window top-left, a softer arc bottom-right */}
            <Ellipse cx={r * 0.58} cy={r * 0.5} rx={r * 0.2} ry={r * 0.11} fill="#ffffff" opacity={0.75} transform={`rotate(-35 ${r * 0.58} ${r * 0.5})`} />
            <Circle cx={r * 0.86} cy={r * 0.34} r={r * 0.04} fill="#ffffff" opacity={0.8} />
            <Path d={`M ${r * 1.62} ${r * 1.12} A ${r * 0.72} ${r * 0.72} 0 0 1 ${r * 1.1} ${r * 1.64}`} stroke="#ffffff" strokeOpacity={0.45} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          </Svg>
        </Pressable>
      </Animated.View>

      {/* The pop: droplets flung out from the rim, fading as they go. */}
      {popping &&
        Array.from({ length: DROPS }, (_, i) => {
          const a = (i / DROPS) * Math.PI * 2 + 0.3;
          const reach = r * (1.05 + (i % 3) * 0.18);
          const d = 4 + (i % 3) * 1.5;
          return (
            <Animated.View
              key={i}
              pointerEvents="none"
              style={[
                styles.drop,
                {
                  width: d,
                  height: d,
                  borderRadius: d / 2,
                  left: r - d / 2,
                  top: r - d / 2,
                  opacity: pop.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 0] }),
                  transform: [
                    { translateX: pop.interpolate({ inputRange: [0, 1], outputRange: [Math.cos(a) * r * 0.85, Math.cos(a) * reach] }) },
                    { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [Math.sin(a) * r * 0.85, Math.sin(a) * reach + 8] }) },
                  ],
                },
              ]}
            />
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  coverShadow: { boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.35)', borderRadius: 2 },
  drop: { position: 'absolute', backgroundColor: 'rgba(225, 245, 255, 0.95)', borderWidth: 0.5, borderColor: 'rgba(255, 170, 220, 0.9)' },
});
