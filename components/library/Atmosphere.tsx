// The living air of a room: dust drifting in the light, embers rising from the hearth, fireflies,
// falling petals and leaves, twinkling stars, and candlelight that flickers.
// Every particle runs off one looping clock, on the native driver where there is one.
import { useEffect, useId, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import type { BackdropId } from '@/lib/design';
import { nativeDriver, useMotion } from '@/lib/motion';

type Kind = 'dust' | 'embers' | 'fireflies' | 'petals' | 'leaves' | 'sparkles';

const CYCLE_MS = 24000; // the clock's period; every particle repeats a whole number of times per cycle

/** Seeded pseudo-random numbers so the particles keep their places between renders. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

type Spec = {
  kind: Kind;
  x: number;
  y: number;
  size: number;
  color: string;
  /** Times the particle repeats per clock cycle: 1 is slowest. */
  speed: number;
  phase: number;
  /** Sideways sway, in px. */
  sway: number;
  /** Distance travelled over one repeat, in px (up for dust and embers, down for petals). */
  travel: number;
  opacity: number;
  spin: number;
  /** Seen through the window's glass (stars, glints on the sea): drawn behind its frame and curtains. */
  outside?: boolean;
};

type Area = { x: number; y: number; w: number; h: number };

/** Where things happen in each backdrop. Mirrors the layout in Backdrop.tsx. */
function layout(W: number, H: number, floorY: number) {
  const cx = W / 2;
  const wainTop = floorY - Math.min(110, H * 0.13);
  const featureTop = Math.max(90, H * 0.1);
  const featureBottom = wainTop - 4;
  const fw = Math.min(W * 0.56, 340);
  return { cx, wainTop, featureTop, featureBottom, fw };
}

function particles(backdrop: BackdropId, W: number, H: number, floorY: number, near: boolean, wall: boolean): Spec[] {
  const r = rng(near ? 97 : 31);
  const { cx, featureTop, featureBottom, fw } = layout(W, H, floorY);
  const room: Area = { x: 0, y: H * 0.08, w: W, h: floorY - H * 0.08 };
  const out: Spec[] = [];
  const add = (kind: Kind, n: number, area: Area, look: Partial<Spec> & { colors: string[] }, sizes: [number, number], speeds: number[]) => {
    for (let i = 0; i < n; i++)
      out.push({
        kind,
        x: area.x + r() * area.w,
        y: area.y + r() * area.h,
        size: sizes[0] + r() * (sizes[1] - sizes[0]),
        color: look.colors[Math.floor(r() * look.colors.length)],
        speed: speeds[Math.floor(r() * speeds.length)],
        phase: r(),
        sway: (look.sway ?? 10) * (0.5 + r()),
        travel: (look.travel ?? 80) * (0.6 + r() * 0.8),
        opacity: (look.opacity ?? 0.6) * (0.6 + r() * 0.4),
        spin: r() < 0.5 ? -1 : 1,
      });
  };

  // In front of everything: a few large, soft motes close to the reader.
  if (near) {
    const warm = backdrop === 'hearth' || backdrop === 'harvest_moon' || backdrop === 'chandelier' || backdrop === 'sunburst';
    add('dust', 5, { x: 0, y: H * 0.15, w: W, h: H * 0.75 }, { colors: [warm ? '#ffe2a8' : '#f4efe0'], travel: 120, sway: 22, opacity: 0.22 }, [7, 12], [1]);
    return out;
  }

  const dust = (n: number, colors = ['#fff2cc', '#ffe4a0'], area = room) => add('dust', n, area, { colors, travel: 90, sway: 14, opacity: 0.55 }, [1.6, 3.2], [1, 2]);
  const sparkles = (n: number, area: Area, colors = ['#fffbe8', '#ffe9a8']) => add('sparkles', n, area, { colors, opacity: 0.95 }, [2, 3.6], [3, 4, 5]);
  const throughGlass = (from: number) => out.slice(from).forEach((p) => (p.outside = true));

  // A plain wall (the bookcase screens) has no fire or window, so only things that float free.
  if (wall) {
    if (backdrop === 'blossom' || backdrop === 'harvest_moon' || backdrop === 'forest') return particles(backdrop, W, H, floorY, false, false).filter((p) => p.kind !== 'dust');
    dust(12, backdrop === 'arched_window' || backdrop === 'starry' ? ['#e6edff', '#fff6dc'] : undefined);
    return out;
  }

  switch (backdrop) {
    case 'hearth':
      add('embers', 20, { x: cx - fw * 0.24, y: floorY - 70, w: fw * 0.48, h: 50 }, { colors: ['#ffb347', '#ff7a2f', '#ffd36b'], travel: 230, sway: 14, opacity: 1 }, [2.4, 4.2], [2, 3]);
      dust(8, ['#ffe2b0']);
      break;
    case 'forest':
      add('fireflies', 12, { x: W * 0.06, y: H * 0.2, w: W * 0.88, h: floorY - H * 0.2 }, { colors: ['#e9ff8a', '#c8f56a'], travel: 40, sway: 28, opacity: 1 }, [3, 4.5], [1, 2]);
      break;
    case 'blossom':
      add('petals', 16, { x: -20, y: -30, w: W + 40, h: 1 }, { colors: ['#ffc2d6', '#ffd9e6', '#f7a8c4'], travel: H + 60, sway: 34, opacity: 0.95 }, [9, 13], [1, 2]);
      break;
    case 'harvest_moon':
      add('leaves', 14, { x: -20, y: -30, w: W + 40, h: 1 }, { colors: ['#f08a2c', '#d9482a', '#f2b33d', '#c9702e'], travel: H + 60, sway: 40, opacity: 1 }, [13, 17], [1, 2]);
      dust(5, ['#ffd9a0']);
      break;
    case 'starry': {
      const w = fw * 0.72;
      sparkles(16, { x: cx - w / 2 + 6, y: featureTop + w * 0.3, w: w - 12, h: (featureBottom - featureTop) * 0.75 - w * 0.3 });
      throughGlass(0);
      dust(6, ['#dfe7ff']);
      break;
    }
    case 'arched_window':
      dust(14, ['#e6edff', '#fff6dc']);
      break;
    case 'seaside': {
      const w = Math.min(W * 0.66, 420);
      const y = featureTop + 10;
      const h = Math.min(featureBottom - y - 8, w * 0.72);
      sparkles(10, { x: cx - w / 2 + 8, y: y + h * 0.6, w: w - 16, h: h * 0.2 }, ['#ffffff', '#e8fbff']);
      throughGlass(0);
      dust(8, ['#fffaf0']);
      break;
    }
    case 'chandelier':
      sparkles(14, { x: cx - Math.min(fw * 0.32, 120) - 10, y: featureTop + 16, w: Math.min(fw * 0.32, 120) * 2 + 20, h: 70 }, ['#fff6d0', '#ffffff', '#ffe08a']);
      dust(10);
      break;
    case 'sunburst': {
      const w = Math.min(W * 0.7, 380);
      sparkles(12, { x: cx - w / 2, y: featureTop, w, h: (featureBottom - featureTop) * 0.8 }, ['#ffe9a8', '#fff6d0']);
      dust(8);
      break;
    }
    case 'rose_window':
      dust(16, ['#ffd0e0', '#cfe0ff', '#fff0b8']);
      break;
    default:
      dust(14);
  }
  return out;
}

/**
 * Moving particles over (or in front of) a room. Fills its parent; touches pass through.
 * With `outside`, only what is seen through the window (stars, glints on the sea), to go between
 * <Backdrop part="back" /> and <Backdrop part="front" />; without it, everything else.
 */
export function Atmosphere({ backdrop, width, height, floorY, near, wall, outside }: { backdrop: BackdropId; width: number; height: number; floorY: number; near?: boolean; wall?: boolean; outside?: boolean }) {
  const { reduced } = useMotion();
  const [clock] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.timing(clock, { toValue: 1, duration: CYCLE_MS, easing: Easing.linear, useNativeDriver: nativeDriver }));
    loop.start();
    return () => loop.stop();
  }, [clock, reduced]);

  if (reduced || width <= 0) return null;
  const specs = particles(backdrop, width, height, floorY, !!near, !!wall).filter((s) => !!s.outside === !!outside);
  if (!specs.length) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {specs.map((s, i) => (
        <Particle key={i} spec={s} clock={clock} />
      ))}
    </View>
  );
}

function Particle({ spec: s, clock }: { spec: Spec; clock: Animated.Value }) {
  // How far through its own repeat this particle is, 0..1.
  const t = Animated.modulo(Animated.add(Animated.multiply(clock, s.speed), s.phase), 1);
  const at = (input: number[], output: number[] | string[]) => t.interpolate({ inputRange: input, outputRange: output as number[] });
  const swayX = at([0, 0.25, 0.5, 0.75, 1], [0, s.sway, 0, -s.sway, 0]);
  const base = { position: 'absolute' as const, left: s.x - s.size / 2, top: s.y - s.size / 2 };

  switch (s.kind) {
    case 'dust':
    case 'embers':
      return (
        <Animated.View
          style={[
            base,
            styles.dot,
            {
              width: s.size,
              height: s.size,
              backgroundColor: s.color,
              opacity: at([0, 0.2, 0.75, 1], [0, s.opacity, s.opacity * (s.kind === 'embers' ? 0.6 : 1), 0]),
              transform: [{ translateX: swayX }, { translateY: at([0, 1], [0, -s.travel]) }, { scale: s.kind === 'embers' ? at([0, 1], [1, 0.4]) : 1 }],
            },
          ]}
        />
      );
    case 'fireflies':
      return (
        <Animated.View
          style={[
            base,
            {
              opacity: at([0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1], [0.05, 0.05, 1, 0.9, 0.1, 0.1, 1, 0.05]),
              transform: [{ translateX: swayX }, { translateY: at([0, 0.33, 0.66, 1], [0, -s.travel, s.travel * 0.4, 0]) }],
            },
          ]}>
          <View style={[styles.halo, { width: s.size * 5, height: s.size * 5, left: -s.size * 2, top: -s.size * 2, backgroundColor: s.color }]} />
          <View style={[styles.dot, { width: s.size, height: s.size, backgroundColor: s.color }]} />
        </Animated.View>
      );
    case 'petals':
    case 'leaves':
      return (
        <Animated.View
          style={[
            base,
            {
              width: s.size,
              height: s.size * 0.62,
              backgroundColor: s.color,
              borderTopLeftRadius: s.size,
              borderBottomRightRadius: s.size,
              borderTopRightRadius: s.kind === 'petals' ? s.size * 0.3 : 1,
              borderBottomLeftRadius: s.kind === 'petals' ? s.size * 0.3 : 1,
              opacity: at([0, 0.04, 0.9, 1], [0, s.opacity, s.opacity, 0]),
              transform: [
                { translateX: at([0, 0.25, 0.5, 0.75, 1], [0, s.sway, s.sway * 0.2, -s.sway * 0.6, s.sway * 0.4]) },
                { translateY: at([0, 1], [0, s.travel]) },
                { rotate: at([0, 1], ['0deg', `${s.spin * 300}deg`]) },
                { scaleX: at([0, 0.25, 0.5, 0.75, 1], [1, 0.35, 1, 0.35, 1]) }, // turning over as it falls
              ],
            },
          ]}
        />
      );
    case 'sparkles':
      return (
        <Animated.View
          style={[
            base,
            styles.dot,
            {
              width: s.size,
              height: s.size,
              backgroundColor: s.color,
              shadowColor: s.color,
              shadowOpacity: 1,
              shadowRadius: s.size * 1.5,
              shadowOffset: { width: 0, height: 0 },
              opacity: at([0, 0.4, 0.5, 0.6, 1], [0.1, 0.25, s.opacity, 0.25, 0.1]),
              transform: [{ scale: at([0, 0.4, 0.5, 0.6, 1], [0.6, 0.8, 1.5, 0.8, 0.6]) }],
            },
          ]}
        />
      );
  }
}

/**
 * A pool of warm light that breathes, and flickers like a flame when `flicker` is set.
 * Centred at (x, y) with radius `r`.
 */
export function Glow({ x, y, r, color = '#ffcf7a', strength = 0.35, flicker }: { x: number; y: number; r: number; color?: string; strength?: number; flicker?: boolean }) {
  const { reduced } = useMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [clock] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.timing(clock, { toValue: 1, duration: CYCLE_MS / 4, easing: Easing.linear, useNativeDriver: nativeDriver }));
    loop.start();
    return () => loop.stop();
  }, [clock, reduced]);

  const opacity = reduced
    ? 1
    : flicker
      ? Animated.modulo(Animated.multiply(clock, 6), 1).interpolate({
          inputRange: [0, 0.12, 0.2, 0.34, 0.5, 0.58, 0.7, 0.86, 1],
          outputRange: [0.85, 1, 0.78, 0.95, 0.7, 0.92, 1, 0.8, 0.85],
        })
      : clock.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.7, 1, 0.7] });

  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, opacity }}>
      <Svg width={r * 2} height={r * 2}>
        <Defs>
          <RadialGradient id={`glow${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={strength} />
            <Stop offset="0.5" stopColor={color} stopOpacity={strength * 0.35} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={r} cy={r} rx={r} ry={r} fill={`url(#glow${uid})`} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dot: { borderRadius: 99 },
  halo: { position: 'absolute', borderRadius: 99, opacity: 0.22 },
});

/** Where the hearth's fire burns, for its flickering glow. */
export function hearthFire(W: number, H: number, floorY: number) {
  const { cx } = layout(W, H, floorY);
  const ow = Math.min(W * 0.78, 440) * 0.52; // the fireplace opening, as drawn in Backdrop.tsx
  return { x: cx, y: floorY - 34, r: ow * 0.85 };
}
