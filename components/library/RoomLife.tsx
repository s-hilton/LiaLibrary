// The moving parts of a room, drawn over its still backdrop: candle flames that flicker, a fire
// that burns in the hearth, fir trees that sway in the wind, and rain or snow outside the window.
// Everything runs off looping clocks, on the native driver where there is one, and keeps still when
// the system Reduce Motion setting is on.
import { useEffect, useId, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, Path, RadialGradient, Stop } from 'react-native-svg';

import { WOODS, type Design } from '@/lib/design';
import { nativeDriver, useMotion } from '@/lib/motion';

import { forestTrees, roomSpots, type Flame, type RoomWindow, type Scene } from './Backdrop';
import { SKY, sprucePath } from './windowViews';

const CYCLE_MS = 24000; // every animation repeats a whole number of times per cycle, so loops are seamless

/** A value that runs 0 → 1 over `ms`, over and over. Stays at 0 when motion is reduced or `still`. */
export function useLoop(ms = CYCLE_MS, still = false) {
  const { reduced } = useMotion();
  const [clock] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced || still) return;
    const loop = Animated.loop(Animated.timing(clock, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: nativeDriver }));
    loop.start();
    return () => loop.stop();
  }, [clock, ms, reduced, still]);
  return clock;
}

/** How far through its own repeat something is: `speed` repeats per clock cycle, offset by `phase`. */
function local(clock: Animated.Value, speed: number, phase: number) {
  return Animated.modulo(Animated.add(Animated.multiply(clock, speed), phase), 1);
}

const FLICKER = [0, 0.11, 0.23, 0.31, 0.44, 0.56, 0.63, 0.77, 0.88, 1];

/**
 * A candle flame that flickers and leans. (x, y) is the middle of the flame and `size` its height
 * at rest; it is drawn a little taller so it always covers the still flame painted underneath.
 */
export function LiveFlame({ x, y, size, clock, speed = 20, phase = 0, halo = true }: Flame & { clock: Animated.Value; speed?: number; phase?: number; halo?: boolean }) {
  const t = local(clock, speed, phase);
  const w = size * 0.72;
  const h = size * 1.5;
  const at = (out: number[] | string[]) => t.interpolate({ inputRange: FLICKER, outputRange: out as number[] });
  return (
    <>
      {halo && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.halo,
            { left: x - size * 1.6, top: y - size * 1.8, width: size * 3.2, height: size * 3.2, opacity: at([0.16, 0.24, 0.14, 0.22, 0.18, 0.26, 0.15, 0.21, 0.13, 0.16]) },
          ]}
        />
      )}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: x - w / 2,
          top: y + size / 2 - h,
          width: w,
          height: h,
          transformOrigin: '50% 100%',
          transform: [
            { scaleY: at([1, 1.16, 0.96, 1.1, 1.02, 1.2, 0.97, 1.08, 0.99, 1]) },
            { scaleX: at([1, 0.9, 1.05, 0.94, 1, 0.88, 1.04, 0.95, 1.02, 1]) },
            { skewX: at(['0deg', '5deg', '-3deg', '2deg', '-5deg', '3deg', '-2deg', '4deg', '-1deg', '0deg']) },
          ],
        }}>
        <Svg width={w} height={h} viewBox="0 0 10 20">
          <Path d="M5 0 C 8.5 6 10 11 10 14.5 A 5 5 0 0 1 0 14.5 C 0 11 1.5 6 5 0 Z" fill="#ffb238" />
          <Path d="M5 6 C 7 9.5 7.6 12.5 7.6 15 A 2.6 2.6 0 0 1 2.4 15 C 2.4 12.5 3 9.5 5 6 Z" fill="#fff3bf" />
          <Path d="M5 15.2 A 1.4 1.4 0 0 1 5 18 A 1.4 1.4 0 0 1 5 15.2 Z" fill="#6aa8ff" opacity={0.55} />
        </Svg>
      </Animated.View>
    </>
  );
}

/** One tongue of the hearth fire, rising from `bottom` and licking up `height` px. */
function Tongue({ x, bottom, width, height, color, clock, speed, phase }: { x: number; bottom: number; width: number; height: number; color: string; clock: Animated.Value; speed: number; phase: number }) {
  const t = local(clock, speed, phase);
  const at = (out: number[] | string[]) => t.interpolate({ inputRange: FLICKER, outputRange: out as number[] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x - width / 2,
        top: bottom - height,
        width,
        height,
        transformOrigin: '50% 100%',
        transform: [
          { scaleY: at([1, 1.22, 0.86, 1.12, 0.94, 1.28, 0.9, 1.15, 0.96, 1]) },
          { scaleX: at([1, 0.88, 1.08, 0.93, 1.05, 0.86, 1.06, 0.92, 1.03, 1]) },
          { skewX: at(['0deg', '7deg', '-5deg', '4deg', '-8deg', '5deg', '-3deg', '6deg', '-2deg', '0deg']) },
        ],
      }}>
      <Svg width={width} height={height} viewBox="0 0 32 60" preserveAspectRatio="none">
        <Path d="M2 60 C -1 42 8 30 15 0 C 19 20 34 36 30 60 Z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

/** The fire in the hearth: overlapping tongues of flame, each flickering in its own rhythm. */
export function Fire({ cx, floorY, ow, clock, scale = 1 }: { cx: number; floorY: number; ow: number; clock: Animated.Value; scale?: number }) {
  const bottom = floorY - 6 * scale;
  const tongues = [
    { f: -0.26, h: 54, color: '#e8582a', speed: 22, phase: 0.1 },
    { f: 0.24, h: 58, color: '#e8582a', speed: 25, phase: 0.6 },
    { f: -0.12, h: 76, color: '#ff7a2f', speed: 27, phase: 0.35 },
    { f: 0.1, h: 80, color: '#ff7a2f', speed: 23, phase: 0.8 },
    { f: 0, h: 92, color: '#ffb347', speed: 29, phase: 0.2 },
    { f: -0.05, h: 60, color: '#ffd36b', speed: 31, phase: 0.5 },
    { f: 0.03, h: 48, color: '#fff1a8', speed: 26, phase: 0.05 },
  ];
  return (
    <>
      {tongues.map((tg, i) => (
        <Tongue key={i} x={cx + ow * tg.f} bottom={bottom} width={tg.h * 0.5 * scale} height={tg.h * scale} color={tg.color} clock={clock} speed={tg.speed} phase={tg.phase} />
      ))}
    </>
  );
}

/** The fir trees outside the forest window, swaying in the wind, with the window's bars over them. */
function SwayingTrees({ forest, glass, design, clock }: { forest: { cx: number; cy: number; rr: number }; glass: RoomWindow; design: Design; clock: Animated.Value }) {
  const trees = forestTrees(forest.cx, forest.cy, forest.rr);
  const r = glass.w / 2;
  return (
    <View pointerEvents="none" style={[styles.clip, { left: glass.x, top: glass.y, width: glass.w, height: glass.h, borderRadius: r }]}>
      {trees.map((tr, i) => {
        const w = tr.h * 0.64;
        const lean = 1.5 + tr.layer * 1.5; // the nearer rows sway further
        const t = local(clock, 2 + (i % 2), (i * 0.07) % 1);
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: tr.x - w / 2 - glass.x,
              top: tr.base - tr.h - glass.y,
              width: w,
              height: tr.h,
              transformOrigin: '50% 100%',
              transform: [{ skewX: t.interpolate({ inputRange: [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1], outputRange: ['0deg', `${lean}deg`, `${lean * 0.4}deg`, `${lean * 1.3}deg`, `${lean * 0.2}deg`, `${-lean * 0.5}deg`, '0deg'] }) }],
            }}>
            <Svg width={w} height={tr.h} viewBox={`0 0 ${w} ${tr.h}`}>
              <Path d={sprucePath(w / 2, tr.h, w * 0.875, tr.h)} fill={tr.color} />
              <Path d={sprucePath(w / 2, tr.h, w * 0.875, tr.h, true)} fill="#000" opacity={0.22} />
            </Svg>
          </Animated.View>
        );
      })}
      <Svg width={glass.w} height={glass.h} style={StyleSheet.absoluteFill}>
        {[0, 45, 90, 135].map((a) => {
          const dx = Math.cos((a * Math.PI) / 180) * r;
          const dy = Math.sin((a * Math.PI) / 180) * r;
          return <Line key={a} x1={r + dx} y1={r + dy} x2={r - dx} y2={r - dy} stroke={WOODS[design.wood].dark} strokeWidth={3} />;
        })}
      </Svg>
    </View>
  );
}

/** Seeded pseudo-random numbers so the drops and flakes keep their places between renders. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

/** The rounding that clips a View to a window's glass. */
function glassShape(glass: RoomWindow) {
  return glass.shape === 'round' ? { borderRadius: glass.w / 2 } : glass.shape === 'arch' ? { borderTopLeftRadius: glass.w / 2, borderTopRightRadius: glass.w / 2 } : null;
}

/** A four-pointed glint. */
function Glint({ size, color = '#fffdf0' }: { size: number; color?: string }) {
  const k = size / 2;
  return (
    <Svg width={size} height={size}>
      <Path d={`M${k} 0 Q ${k} ${k} ${size} ${k} Q ${k} ${k} ${k} ${size} Q ${k} ${k} 0 ${k} Q ${k} ${k} ${k} 0 Z`} fill={color} />
      <Circle cx={k} cy={k} r={k * 0.22} fill="#ffffff" />
    </Svg>
  );
}

/**
 * The sky's live touches through a window: stars (or sun on the water) that twinkle, and a sun
 * whose rays turn slowly and pulse, or a moon whose halo breathes.
 */
export function SkyLife({ scene, glass, clock }: { scene: Scene; glass: RoomWindow; clock: Animated.Value }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const spec = SKY[scene.sky];
  const shine = spec.shine;
  const ox = scene.x - glass.x;
  const oy = scene.y - glass.y;
  const pulse = local(clock, 6, 0);
  return (
    <View pointerEvents="none" style={[styles.clip, glassShape(glass), { left: glass.x, top: glass.y, width: glass.w, height: glass.h }]}>
      {shine && (() => {
        const sx = ox + scene.w * shine.fx;
        const sy = oy + scene.h * shine.fy;
        const sr = scene.w * shine.r;
        const R = shine.kind === 'sun' ? Math.min(Math.max(sr * 6, scene.w * 0.26), scene.w * 0.36) : sr * 2.6;
        const rays = shine.kind === 'sun';
        return (
          <>
            <Animated.View
              style={{
                position: 'absolute',
                left: sx - R,
                top: sy - R,
                width: R * 2,
                height: R * 2,
                opacity: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: rays ? [0.55, 0.9, 0.55] : [0.5, 0.85, 0.5] }),
                transform: [{ scale: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.94, 1.06, 0.94] }) }],
              }}>
              <Svg width={R * 2} height={R * 2}>
                <Defs>
                  <RadialGradient id={`halo${uid}`} cx="50%" cy="50%" r="50%">
                    <Stop offset={String(Math.min(0.9, sr / R))} stopColor={shine.color} stopOpacity={rays ? 0.7 : 0.5} />
                    <Stop offset="1" stopColor={shine.color} stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Circle cx={R} cy={R} r={R} fill={`url(#halo${uid})`} />
              </Svg>
            </Animated.View>
            {rays && (
              <Animated.View
                style={{
                  position: 'absolute',
                  left: sx - R,
                  top: sy - R,
                  width: R * 2,
                  height: R * 2,
                  opacity: 0.45,
                  transform: [{ rotate: local(clock, 1, 0).interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
                }}>
                <Svg width={R * 2} height={R * 2}>
                  <Defs>
                    <RadialGradient id={`ray${uid}`} cx="50%" cy="50%" r="50%">
                      <Stop offset={String(Math.min(0.9, sr / R))} stopColor={shine.color} stopOpacity={0.9} />
                      <Stop offset="1" stopColor={shine.color} stopOpacity={0} />
                    </RadialGradient>
                  </Defs>
                  {Array.from({ length: 12 }, (_, i) => {
                    const a = (i / 12) * Math.PI * 2;
                    const spread = i % 2 ? 0.05 : 0.09;
                    const len = i % 2 ? R * 0.75 : R;
                    return (
                      <Path
                        key={i}
                        d={`M${R} ${R} L${R + Math.cos(a - spread) * len} ${R + Math.sin(a - spread) * len} L${R + Math.cos(a + spread) * len} ${R + Math.sin(a + spread) * len} Z`}
                        fill={`url(#ray${uid})`}
                      />
                    );
                  })}
                </Svg>
              </Animated.View>
            )}
          </>
        );
      })()}
      {spec.twinkles.map(([fx, fy, size], i) => {
        const g = Math.max(5, scene.w * size);
        const t = local(clock, [9, 11, 13, 7][i % 4], (i * 0.29) % 1);
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: ox + scene.w * fx - g / 2,
              top: oy + scene.h * fy - g / 2,
              width: g,
              height: g,
              opacity: t.interpolate({ inputRange: [0, 0.15, 0.3, 1], outputRange: [0, 1, 0, 0] }),
              transform: [{ scale: t.interpolate({ inputRange: [0, 0.15, 0.3, 1], outputRange: [0.3, 1, 0.3, 0.3] }) }, { rotate: '0deg' }],
            }}>
            <Glint size={g} />
          </Animated.View>
        );
      })}
    </View>
  );
}

/** Rain or snow falling past the window, seen through the glass. */
export function Weather({ kind, glass, clock }: { kind: 'rain' | 'snow'; glass: RoomWindow; clock: Animated.Value }) {
  const r = rng(kind === 'rain' ? 41 : 43);
  const shape = glassShape(glass);
  const count = Math.round((glass.w * glass.h) / (kind === 'rain' ? 1400 : 1800));
  const drops = Array.from({ length: Math.min(70, Math.max(18, count)) }, () => ({ x: r() * (glass.w + 20) - 10, phase: r(), a: r(), b: r() }));
  return (
    <View pointerEvents="none" style={[styles.clip, shape, { left: glass.x, top: glass.y, width: glass.w, height: glass.h }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: kind === 'rain' ? 'rgba(30,40,60,0.22)' : 'rgba(225,235,255,0.08)' }]} />
      {drops.map((d, i) => {
        if (kind === 'rain') {
          const len = 9 + d.a * 9;
          const t = local(clock, [26, 30, 34][i % 3], d.phase);
          return (
            <Animated.View
              key={i}
              style={{
                position: 'absolute',
                left: d.x,
                top: -len,
                width: 1.3,
                height: len,
                borderRadius: 1,
                backgroundColor: 'rgba(210,225,255,0.6)',
                transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, glass.h + len * 2] }) }, { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, -glass.h * 0.12] }) }, { rotate: '7deg' }],
              }}
            />
          );
        }
        const s = 2 + d.a * 2.6;
        const t = local(clock, [1, 2, 2, 3][i % 4], d.phase);
        const sway = 6 + d.b * 10;
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: d.x,
              top: -s,
              width: s,
              height: s,
              borderRadius: s,
              backgroundColor: '#ffffff',
              opacity: 0.55 + d.b * 0.4,
              transform: [
                { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, glass.h + s * 2] }) },
                { translateX: t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, sway, 0, -sway, 0] }) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}

/**
 * Everything that moves in a room's backdrop. Sits between <Backdrop live part="back" /> and
 * <Backdrop live part="front" />, filling the same area, so it shows through the window's glass only.
 * With `still`, it is drawn as a single frame (for small previews, where many rooms show at once).
 */
export function RoomLife({ design, width, height, floorY, still }: { design: Design; width: number; height: number; floorY: number; still?: boolean }) {
  const clock = useLoop(undefined, still);
  if (width <= 0 || design.roomHide?.feature) return null;
  const spots = roomSpots(design.backdrop, width, height, floorY);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {spots.scene && spots.glass && design.weather === 'clear' && <SkyLife scene={spots.scene} glass={spots.glass} clock={clock} />}
      {spots.glass && design.weather !== 'clear' && <Weather kind={design.weather} glass={spots.glass} clock={clock} />}
      {spots.forest && spots.glass && <SwayingTrees forest={spots.forest} glass={spots.glass} design={design} clock={clock} />}
      {spots.fire && <Fire {...spots.fire} clock={clock} />}
      {spots.flames.map((f, i) => (
        <LiveFlame key={i} {...f} clock={clock} speed={[18, 20, 22, 19, 21, 23][i % 6]} phase={(i * 0.37) % 1} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  halo: { position: 'absolute', borderRadius: 999, backgroundColor: '#ffcf5a' },
  clip: { position: 'absolute', overflow: 'hidden' },
});
