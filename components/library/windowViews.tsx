// The views through the room's windows, each painted into a box (x, y, w, h). The caller clips
// them to the window's shape. Each returns its gradients (`defs`) and its picture (`body`).
import type { ReactNode } from 'react';
import { Circle, ClipPath, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { shade } from '@/lib/design';

type View = { defs: ReactNode; body: ReactNode };

/** Seeded pseudo-random numbers so stars and trees stay put between renders. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

function vgrad(id: string, stops: [number, string][]) {
  return (
    <LinearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([o, c]) => (
        <Stop key={o} offset={o} stopColor={c} />
      ))}
    </LinearGradient>
  );
}

/** A rolling ridge across the box at height `at` (0 top .. 1 bottom), filled down to the bottom. */
function ridge(x: number, y: number, w: number, h: number, at: number, bumps: number[], seed = 0) {
  const pts = bumps.map((b, i) => [x + (i / (bumps.length - 1)) * w, y + h * (at - b)]);
  let d = `M${x} ${y + h} L${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1];
    const [nx, ny] = pts[i];
    d += ` Q ${(px + nx) / 2 + seed} ${py} ${(px + nx) / 2} ${(py + ny) / 2} T ${nx} ${ny}`;
  }
  return `${d} L${x + w} ${y + h} Z`;
}

/** A jagged mountain range with snow on its peaks: `peaks` are [x fraction, height fraction] pairs.
 *  With `shadow`, the flank of each peak away from the light is shaded. */
function range(x: number, y: number, w: number, h: number, base: number, peaks: [number, number][], rock: string, snow: string, shadow?: string) {
  const pts = peaks.map(([fx, fh]) => [x + w * fx, y + h * (base - fh)] as const);
  const d = `M${x} ${y + h} L${x} ${y + h * base} ${pts.map(([px, py]) => `L${px} ${py}`).join(' ')} L${x + w} ${y + h * base} L${x + w} ${y + h} Z`;
  const shades = shadow
    ? pts.slice(0, -1).map(([px, py], i) => {
        const [nx, ny] = pts[i + 1];
        if (ny <= py) return null;
        return <Path key={`f${i}`} d={`M${px} ${py} L${nx} ${ny} L${px + (nx - px) * 0.25} ${y + h * (base + 0.04)} Z`} fill={shadow} opacity={0.75} />;
      })
    : null;
  const caps = pts
    .filter((_, i) => peaks[i][1] > 0.12)
    .map(([px, py], i) => {
      const c = h * 0.05;
      return <Path key={i} d={`M${px} ${py} L${px + c * 1.1} ${py + c} L${px + c * 0.6} ${py + c * 0.8} L${px + c * 0.3} ${py + c * 1.4} L${px} ${py + c * 0.9} L${px - c * 0.4} ${py + c * 1.3} L${px - c * 0.6} ${py + c * 0.8} L${px - c * 1.1} ${py + c} Z`} fill={snow} />;
    });
  return (
    <G>
      <Path d={d} fill={rock} />
      {shades}
      {caps}
    </G>
  );
}

/** A vertical gradient of one colour, from clear to `peak` opacity at `at` and back to clear. */
function veil(id: string, color: string, peak: number, at = 0.5) {
  return (
    <LinearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor={color} stopOpacity={0} />
      <Stop offset={at} stopColor={color} stopOpacity={peak} />
      <Stop offset="1" stopColor={color} stopOpacity={0} />
    </LinearGradient>
  );
}

/**
 * The outline of a spruce: tiers of drooping boughs, widest at the bottom, on a short trunk.
 * `half` draws only the right side (for shading the side away from the light).
 */
export function sprucePath(cx: number, base: number, w: number, h: number, half = false) {
  const n = 7;
  const top = base - h;
  const foot = base - h * 0.08;
  const step = (foot - top) / n;
  const tip = (i: number) => (i === 0 ? 0 : (w / 2) * Math.pow(i / n, 0.8));
  const tierY = (i: number) => top + step * i;
  let right = `M${cx} ${top}`;
  for (let i = 1; i <= n; i++) {
    const hw = tip(i);
    const inner = hw * 0.42;
    const yy = tierY(i);
    right += ` L${cx + inner} ${yy - step * 0.55} Q ${cx + hw * 0.75} ${yy - step * 0.15} ${cx + hw} ${yy + step * 0.12}`;
  }
  const tw = Math.max(0.8, w * 0.05);
  if (half) return `${right} Q ${cx + tip(n) * 0.5} ${foot} ${cx} ${foot} Z`;
  let left = '';
  for (let i = n; i >= 1; i--) {
    const hw = tip(i);
    const inner = hw * 0.42;
    const yy = tierY(i);
    left += ` Q ${cx - hw * 0.75} ${yy - step * 0.15} ${cx - inner} ${yy - step * 0.55} L${cx - tip(i - 1)} ${yy - step + (i > 1 ? step * 0.12 : 0)}`;
  }
  return `${right} Q ${cx + tip(n) * 0.5} ${foot} ${cx + tw} ${foot} L${cx + tw} ${base} L${cx - tw} ${base} L${cx - tw} ${foot} Q ${cx - tip(n) * 0.5} ${foot} ${cx - tip(n)} ${tierY(n) + step * 0.12}${left} Z`;
}

/** A spruce, lit from the left, with snow on its boughs if `snow` is given. */
export function spruce(cx: number, base: number, w: number, h: number, color: string, key: string | number, snow?: string) {
  const n = 7;
  const step = (h * 0.92) / n;
  return (
    <G key={key}>
      <Path d={sprucePath(cx, base, w, h)} fill={color} />
      <Path d={sprucePath(cx, base, w, h, true)} fill="#000" opacity={0.22} />
      {snow &&
        Array.from({ length: n }, (_, k) => {
          const i = k + 1;
          const hw = (w / 2) * Math.pow(i / n, 0.8);
          const yy = base - h + step * i;
          return <Path key={i} d={`M${cx - hw * 0.85} ${yy} Q ${cx - hw * 0.3} ${yy - step * 0.75} ${cx} ${yy - step * 0.8} Q ${cx + hw * 0.3} ${yy - step * 0.7} ${cx + hw * 0.8} ${yy + step * 0.05} Q ${cx} ${yy - step * 0.35} ${cx - hw * 0.85} ${yy} Z`} fill={snow} />;
        })}
    </G>
  );
}

/** A row of little spruces along a ridge line, for a far-off forest. */
function treeLine(x: number, w: number, baseAt: (fx: number) => number, size: number, color: string, count: number, seed: number) {
  const r = rng(seed);
  return Array.from({ length: count }, (_, i) => {
    const fx = (i + r() * 0.8) / count;
    const th = size * (0.7 + r() * 0.6);
    return <Path key={i} d={sprucePath(x + w * fx, baseAt(fx) + th * 0.08, th * 0.5, th)} fill={color} />;
  });
}

/** A crescent moon, horns to the right, with its glow. */
function crescent(cx: number, cy: number, r: number, light: string) {
  return <Path d={`M${cx} ${cy - r} A ${r} ${r} 0 1 0 ${cx} ${cy + r} A ${r * 0.72} ${r} 0 1 1 ${cx} ${cy - r} Z`} fill={light} />;
}

/** A full moon with soft grey seas on its face. */
function fullMoon(cx: number, cy: number, r: number, light: string, seas: string, key = 'moon') {
  return (
    <G key={key}>
      <Circle cx={cx} cy={cy} r={r} fill={light} />
      <Ellipse cx={cx - r * 0.3} cy={cy - r * 0.2} rx={r * 0.3} ry={r * 0.22} fill={seas} opacity={0.55} />
      <Ellipse cx={cx + r * 0.25} cy={cy + r * 0.1} rx={r * 0.22} ry={r * 0.3} fill={seas} opacity={0.45} />
      <Ellipse cx={cx - r * 0.1} cy={cy + r * 0.42} rx={r * 0.18} ry={r * 0.12} fill={seas} opacity={0.4} />
      <Circle cx={cx + r * 0.42} cy={cy - r * 0.38} r={r * 0.08} fill={seas} opacity={0.4} />
      <Circle cx={cx} cy={cy} r={r * 0.96} fill="none" stroke="#ffffff" strokeWidth={r * 0.06} opacity={0.35} />
    </G>
  );
}

/** Brighter stars drawn as four-pointed glints. */
function glints(x: number, y: number, w: number, h: number, n: number, seed: number, size: number) {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const gx = x + r() * w;
    const gy = y + r() * h;
    const k = size * (0.6 + r() * 0.8);
    return <Path key={i} d={`M${gx} ${gy - k} Q ${gx} ${gy} ${gx + k} ${gy} Q ${gx} ${gy} ${gx} ${gy + k} Q ${gx} ${gy} ${gx - k} ${gy} Q ${gx} ${gy} ${gx} ${gy - k} Z`} fill="#fffbe8" opacity={0.85} />;
  });
}

/** Where the live overlay makes things sparkle and shine in each view, as fractions of its box. */
export type SkySpec = {
  twinkles: [number, number, number][]; // fx, fy, size (fraction of the box's width)
  shine?: { fx: number; fy: number; r: number; kind: 'sun' | 'moon'; color: string };
};

function scatter(seed: number, n: number, x0: number, x1: number, y0: number, y1: number, size: number): [number, number, number][] {
  const r = rng(seed);
  return Array.from({ length: n }, () => [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), size * (0.6 + r() * 0.8)]);
}

export const SKY = {
  moonlit: { twinkles: [...scatter(61, 12, 0.05, 0.95, 0.04, 0.38, 0.03), ...scatter(62, 6, 0.1, 0.9, 0.8, 0.97, 0.018)], shine: { fx: 0.7, fy: 0.15, r: 0.1, kind: 'moon', color: '#fff6d5' } },
  castle: { twinkles: scatter(63, 14, 0.05, 0.95, 0.03, 0.45, 0.035), shine: { fx: 0.22, fy: 0.13, r: 0.075, kind: 'moon', color: '#fff2c8' } },
  forest: { twinkles: [...scatter(64, 5, 0.2, 0.8, 0.06, 0.22, 0.03), ...scatter(65, 6, 0.3, 0.7, 0.72, 0.78, 0.02)], shine: { fx: 0.52, fy: 0.47, r: 0.08, kind: 'sun', color: '#ffe0a0' } },
  harvest: { twinkles: scatter(66, 8, 0.1, 0.9, 0.06, 0.3, 0.03), shine: { fx: 0.58, fy: 0.4, r: 0.22, kind: 'moon', color: '#ffc060' } },
  blossom: { twinkles: scatter(67, 9, 0.25, 0.85, 0.72, 0.92, 0.022), shine: { fx: 0.8, fy: 0.18, r: 0.05, kind: 'sun', color: '#fffbe0' } },
  seaside: { twinkles: scatter(68, 12, 0.18, 0.44, 0.56, 0.78, 0.018), shine: { fx: 0.3, fy: 0.4, r: 0.04, kind: 'sun', color: '#fff6d0' } },
  country_day: { twinkles: scatter(69, 4, 0.4, 0.6, 0.66, 0.9, 0.012), shine: { fx: 0.74, fy: 0.2, r: 0.05, kind: 'sun', color: '#fffbe6' } },
  country_dusk: { twinkles: scatter(70, 4, 0.4, 0.6, 0.66, 0.9, 0.012), shine: { fx: 0.3, fy: 0.5, r: 0.05, kind: 'sun', color: '#ffe0a0' } },
  country_night: { twinkles: scatter(71, 12, 0.03, 0.97, 0.03, 0.45, 0.025), shine: { fx: 0.74, fy: 0.2, r: 0.05, kind: 'moon', color: '#f6f0d4' } },
} satisfies Record<string, SkySpec>;
export type SkyName = keyof typeof SKY;

/** A small cottage with a lit window and a chimney. */
function cottage(cx: number, base: number, s: number, wall: string, roof: string, lit: boolean, snow?: boolean) {
  return (
    <G>
      <Rect x={cx - 14 * s} y={base - 16 * s} width={28 * s} height={16 * s} fill={wall} />
      <Path d={`M${cx - 18 * s} ${base - 15 * s} L${cx} ${base - 30 * s} L${cx + 18 * s} ${base - 15 * s} Z`} fill={roof} />
      {snow && <Path d={`M${cx - 18 * s} ${base - 15 * s} L${cx} ${base - 30 * s} L${cx + 18 * s} ${base - 15 * s} L${cx + 14 * s} ${base - 17 * s} L${cx} ${base - 27 * s} L${cx - 14 * s} ${base - 17 * s} Z`} fill="#eef4fb" />}
      <Rect x={cx + 7 * s} y={base - 32 * s} width={4 * s} height={9 * s} fill={roof} />
      <Rect x={cx - 9 * s} y={base - 11 * s} width={6 * s} height={6 * s} fill={lit ? '#ffd66b' : '#9cb8cc'} />
      <Rect x={cx + 3 * s} y={base - 11 * s} width={6 * s} height={11 * s} fill={lit ? '#6a4630' : '#7a5236'} />
      {lit && <Circle cx={cx - 6 * s} cy={base - 8 * s} r={9 * s} fill="#ffd66b" opacity={0.18} />}
    </G>
  );
}

function stars(x: number, y: number, w: number, h: number, n: number, seed: number) {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => <Circle key={i} cx={x + r() * w} cy={y + r() * h} r={0.4 + r() * 1.3} fill="#fffbe8" opacity={0.45 + r() * 0.55} />);
}

/** A radial glow, from `color` at the centre fading to nothing. */
function glow(id: string, color: string, strength = 0.9) {
  return (
    <RadialGradient key={id} id={id} cx="50%" cy="50%" r="50%">
      <Stop offset="0" stopColor={color} stopOpacity={strength} />
      <Stop offset="0.4" stopColor={color} stopOpacity={strength * 0.35} />
      <Stop offset="1" stopColor={color} stopOpacity={0} />
    </RadialGradient>
  );
}

/** A heaped cumulus cloud, shaded underneath and lit on top. */
function cloud(cx: number, cy: number, size: number, lit: string, shadow: string, key: string | number, opacity = 1) {
  const puffs: [number, number, number][] = [
    [-0.55, 0.05, 0.32],
    [-0.25, -0.18, 0.42],
    [0.12, -0.3, 0.5],
    [0.45, -0.1, 0.38],
    [0.72, 0.06, 0.26],
  ];
  return (
    <G key={key} opacity={opacity}>
      <Ellipse cx={cx + size * 0.08} cy={cy + size * 0.12} rx={size * 0.95} ry={size * 0.2} fill={shadow} />
      {puffs.map(([dx, dy, r], i) => (
        <Circle key={`s${i}`} cx={cx + dx * size} cy={cy + dy * size + size * 0.04} r={r * size} fill={shadow} />
      ))}
      {puffs.map(([dx, dy, r], i) => (
        <Circle key={`l${i}`} cx={cx + dx * size - r * size * 0.18} cy={cy + dy * size - r * size * 0.16} r={r * size * 0.82} fill={lit} />
      ))}
    </G>
  );
}

/** A broad-leaved tree: trunk, a shadowed crown and sunlit clumps on one side. */
export function tree(tx: number, base: number, r: number, dark: string, mid: string, light: string, key: string | number) {
  return (
    <G key={key}>
      <Path d={`M${tx - r * 0.12} ${base} L${tx - r * 0.06} ${base - r * 1.2} L${tx + r * 0.06} ${base - r * 1.2} L${tx + r * 0.12} ${base} Z`} fill="#3a2a1c" />
      <Ellipse cx={tx} cy={base + r * 0.05} rx={r * 1.1} ry={r * 0.16} fill="#000" opacity={0.18} />
      <Circle cx={tx - r * 0.5} cy={base - r * 1.25} r={r * 0.6} fill={dark} />
      <Circle cx={tx + r * 0.5} cy={base - r * 1.3} r={r * 0.62} fill={dark} />
      <Circle cx={tx} cy={base - r * 1.75} r={r * 0.7} fill={mid} />
      <Circle cx={tx - r * 0.35} cy={base - r * 1.5} r={r * 0.5} fill={mid} />
      <Circle cx={tx - r * 0.2} cy={base - r * 1.95} r={r * 0.38} fill={light} />
      <Circle cx={tx - r * 0.6} cy={base - r * 1.45} r={r * 0.28} fill={light} />
      <Circle cx={tx + r * 0.25} cy={base - r * 1.65} r={r * 0.22} fill={light} opacity={0.7} />
    </G>
  );
}

/** Countryside in the manner of a landscape painting: distant mountains, a river winding through
 *  patchwork fields to a village with a church, an old stone bridge, trees and a meadow of flowers. */
export function countryside(x: number, y: number, w: number, h: number, id: (n: string) => string, time: 'day' | 'dusk' | 'night' = 'day'): View {
  const night = time === 'night';
  const dusk = time === 'dusk';
  const tone = (c: string, n: string, d: string) => (night ? n : dusk ? d : c);
  const s = Math.max(0.45, w / 220);
  const r = rng(29);
  const X = (f: number) => x + w * f;
  const Y = (f: number) => y + h * f;
  const sky: [number, string][] = night
    ? [[0, '#0a1030'], [0.6, '#243066'], [1, '#3c4a80']]
    : dusk
      ? [[0, '#4a4a90'], [0.35, '#a07aa8'], [0.6, '#f0a090'], [0.8, '#fcc88a']]
      : [[0, '#4f93d4'], [0.4, '#8ec0e6'], [0.62, '#e4eef0'], [0.8, '#f4ecd8']];
  const sunX = X(dusk ? 0.3 : 0.74);
  const sunY = Y(dusk ? 0.5 : 0.2);
  const hill2 = `M${x} ${Y(0.62)} Q ${X(0.2)} ${Y(0.55)} ${X(0.42)} ${Y(0.6)} T ${X(0.78)} ${Y(0.57)} T ${X(1)} ${Y(0.6)} L${X(1)} ${Y(0.76)} L${x} ${Y(0.76)} Z`;
  const hill3 = `M${x} ${Y(0.7)} Q ${X(0.3)} ${Y(0.62)} ${X(0.55)} ${Y(0.7)} T ${X(1)} ${Y(0.66)} L${X(1)} ${Y(0.86)} L${x} ${Y(0.86)} Z`;
  // The river: one smooth curve from the far valley, widening as it comes nearer.
  const bez = (t: number) => {
    const u = 1 - t;
    const P = [[0.53, 0.6], [0.38, 0.72], [0.7, 0.8], [0.4, 1.03]];
    const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [X(P.reduce((a, q, i) => a + q[0] * k[i], 0)), Y(P.reduce((a, q, i) => a + q[1] * k[i], 0))] as const;
  };
  const half = (t: number) => w * (0.004 + t * t * 0.09);
  const steps = Array.from({ length: 25 }, (_, i) => i / 24);
  const river = `M${steps.map((t) => `${bez(t)[0] - half(t)} ${bez(t)[1]}`).join(' L')} L${steps
    .slice()
    .reverse()
    .map((t) => `${bez(t)[0] + half(t)} ${bez(t)[1]}`)
    .join(' L')} Z`;
  const glint = `M${steps.slice(4, 22).map((t) => `${bez(t)[0] + half(t) * 0.3} ${bez(t)[1]}`).join(' L')}`;
  const [bridgeX, bridgeY] = bez(0.5);
  const bridgeHalf = half(0.5) * 1.8;
  const bands = ['#d8b85a', '#8ab45a', '#c8a048', '#a4c46a', '#e0c878', '#7aa44c', '#c4b060', '#94b860'];
  const flowers = Array.from({ length: Math.round(60 * Math.min(1.6, s)) }, (_, i) => {
    const fx = r();
    const fy = 0.88 + r() * 0.12;
    const c = ['#d8342a', '#f4f0e8', '#f4d040', '#c86ab8', '#e84a3a'][i % 5];
    return <Circle key={i} cx={X(fx)} cy={Y(fy)} r={(0.8 + r() * 1.4) * s * (0.6 + (fy - 0.88) * 4)} fill={tone(c, '#3a4a5a', c)} opacity={night ? 0.5 : 0.9} />;
  });
  const grass = Array.from({ length: Math.round(70 * Math.min(1.6, s)) }, (_, i) => {
    const gx = X(r());
    const gy = Y(0.9 + r() * 0.1);
    const lean = (r() - 0.5) * 6 * s;
    return <Path key={i} d={`M${gx} ${gy} q ${lean * 0.4} ${-4 * s} ${lean} ${-(6 + r() * 6) * s}`} stroke={tone(i % 2 ? '#4a7a30' : '#7aa84a', '#1a2a20', '#5a6a38')} strokeWidth={0.8 * s} fill="none" />;
  });
  const lit = night || dusk;
  return {
    defs: [
      vgrad(id('wvSky'), sky),
      glow(id('wvSun'), tone('#fff8d8', '#e8ecff', '#ffd890')),
      vgrad(id('wvRiver'), night ? [[0, '#5a6aa0'], [1, '#1c2a50']] : dusk ? [[0, '#f8c08a'], [1, '#8a7aa8']] : [[0, '#e8f2f6'], [1, '#6aa0c8']]),
      vgrad(id('wvMeadow'), [[0, tone('#7aae48', '#1c3020', '#7a8a48')], [1, tone('#4e8a32', '#101e16', '#4a5a30')]]),
      <ClipPath key="c2" id={id('wvHill2')}>
        <Path d={hill2} />
      </ClipPath>,
      <ClipPath key="c3" id={id('wvHill3')}>
        <Path d={hill3} />
      </ClipPath>,
    ],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        {night && stars(x, y, w, h * 0.5, 50, 9)}
        <Circle cx={sunX} cy={sunY} r={w * 0.3} fill={`url(#${id('wvSun')})`} />
        <Circle cx={sunX} cy={sunY} r={Math.min(w, h) * 0.05} fill={tone('#fffbe6', '#f6f0d4', '#fff0b8')} />
        {!night && (
          <>
            {cloud(X(0.2), Y(0.16), w * 0.11, tone('#ffffff', '#fff', '#ffe0d0'), tone('#c4d0e0', '#fff', '#b88aa8'), 'c1')}
            {cloud(X(0.52), Y(0.1), w * 0.08, tone('#ffffff', '#fff', '#ffd8c8'), tone('#c8d4e2', '#fff', '#b08aa8'), 'c2', 0.95)}
            {cloud(X(0.9), Y(0.34), w * 0.07, tone('#fbfbff', '#fff', '#ffd0b0'), tone('#ccd6e4', '#fff', '#a888a8'), 'c3', 0.9)}
            <Ellipse cx={X(0.4)} cy={Y(0.4)} rx={w * 0.2} ry={h * 0.012} fill={tone('#ffffff', '#fff', '#ffd0b8')} opacity={0.6} />
            <Ellipse cx={X(0.72)} cy={Y(0.44)} rx={w * 0.16} ry={h * 0.01} fill={tone('#ffffff', '#fff', '#ffd0b8')} opacity={0.5} />
          </>
        )}
        {/* far mountains, pale with distance */}
        {range(x, y, w, h, 0.56, [[0.05, 0.08], [0.18, 0.16], [0.3, 0.1], [0.44, 0.2], [0.58, 0.12], [0.7, 0.18], [0.86, 0.09], [0.96, 0.13]], tone('#a8b8d0', '#2c3860', '#b098b8'), tone('#f4f6fa', '#8a96b8', '#ffe4dc'))}
        <Rect x={x} y={Y(0.48)} width={w} height={h * 0.1} fill={tone('#e8f0f4', '#3a4878', '#fcd0b0')} opacity={0.35} />
        {/* distant blue-green hills */}
        <Path d={ridge(x, y, w, h, 0.6, [0.02, 0.05, 0.03, 0.06, 0.02, 0.04])} fill={tone('#8aaab0', '#22344a', '#9a8aa0')} />
        {/* patchwork fields with hedgerows */}
        <Path d={hill2} fill={tone('#9ac06a', '#1e3428', '#8a9060')} />
        <G clipPath={`url(#${id('wvHill2')})`} opacity={night ? 0.35 : 1}>
          {bands.map((c, i) => (
            <Path key={i} d={`M${X(i * 0.14 - 0.1)} ${Y(0.76)} L${X(i * 0.14 + 0.02)} ${Y(0.54)} L${X(i * 0.14 + 0.15)} ${Y(0.54)} L${X(i * 0.14 + 0.03)} ${Y(0.76)} Z`} fill={tone(c, '#2a3a30', c)} opacity={dusk ? 0.8 : 1} />
          ))}
          {bands.map((_, i) => (
            <Path key={`h${i}`} d={`M${X(i * 0.14 - 0.1)} ${Y(0.76)} L${X(i * 0.14 + 0.02)} ${Y(0.54)}`} stroke={tone('#3a6428', '#0e1a12', '#3a4a28')} strokeWidth={2.2 * s} strokeDasharray={`${0.1} ${2.4 * s}`} strokeLinecap="round" />
          ))}
          <Path d={`M${x} ${Y(0.68)} Q ${X(0.5)} ${Y(0.63)} ${X(1)} ${Y(0.67)}`} stroke={tone('#3a6428', '#0e1a12', '#3a4a28')} strokeWidth={2.4 * s} strokeDasharray={`${0.1} ${2.4 * s}`} strokeLinecap="round" fill="none" />
        </G>
        {/* a village: church with its spire, cottages clustered round it */}
        {(() => {
          const vx = X(0.24);
          const vb = Y(0.62);
          const k = s * 0.9;
          const wall = tone('#efe4cc', '#4a4650', '#e8c8b0');
          const roof = tone('#a8503a', '#2a2030', '#8a4038');
          const win = lit ? '#ffd66b' : '#6a7a88';
          return (
            <G>
              <Rect x={vx} y={vb - 9 * k} width={16 * k} height={9 * k} fill={wall} />
              <Path d={`M${vx - 1 * k} ${vb - 9 * k} L${vx + 8 * k} ${vb - 14 * k} L${vx + 17 * k} ${vb - 9 * k} Z`} fill={tone('#7a7a86', '#22202c', '#6a5a6a')} />
              <Rect x={vx + 14 * k} y={vb - 18 * k} width={6 * k} height={18 * k} fill={wall} />
              <Path d={`M${vx + 13.5 * k} ${vb - 18 * k} L${vx + 17 * k} ${vb - 30 * k} L${vx + 20.5 * k} ${vb - 18 * k} Z`} fill={tone('#6a6a78', '#1c1a26', '#5a4a5a')} />
              <Rect x={vx + 16 * k} y={vb - 15 * k} width={2 * k} height={3 * k} fill={win} />
              {[[-14, 0.9], [-24, 0.75], [24, 0.85], [33, 0.7]].map(([dx, kk], i) => (
                <G key={i}>
                  <Rect x={vx + dx * k} y={vb - 7 * k * kk + i * 0.6 * k} width={9 * k * kk} height={7 * k * kk} fill={wall} />
                  <Path d={`M${vx + (dx - 1) * k} ${vb - 7 * k * kk + i * 0.6 * k} L${vx + (dx + 4.5 * kk) * k} ${vb - 12 * k * kk + i * 0.6 * k} L${vx + (dx + 10 * kk) * k} ${vb - 7 * k * kk + i * 0.6 * k} Z`} fill={roof} />
                  <Rect x={vx + (dx + 2) * k} y={vb - 5 * k * kk + i * 0.6 * k} width={2 * k} height={2 * k} fill={win} />
                </G>
              ))}
              {[-30, -6, 42].map((dx, i) => tree(vx + dx * k, vb + 1 * k, 4.5 * k, tone('#2e5a2a', '#0c1810', '#3a4a2a'), tone('#4a7a36', '#142218', '#566038'), tone('#6a9a48', '#1a2a1e', '#8a8048'), `vt${i}`))}
            </G>
          );
        })()}
        {/* nearer hill with a row of poplars and grazing sheep */}
        <Path d={hill3} fill={tone('#78a848', '#16281c', '#6a7a44')} />
        <G clipPath={`url(#${id('wvHill3')})`}>
          {Array.from({ length: 5 }, (_, i) => (
            <Path key={i} d={`M${X(0.58 + i * 0.09)} ${Y(0.86)} L${X(0.66 + i * 0.09)} ${Y(0.62)}`} stroke={tone('#8ab858', '#1a2c20', '#7a8a4a')} strokeWidth={w * 0.035} opacity={0.6} />
          ))}
        </G>
        {Array.from({ length: 6 }, (_, i) => (
          <Ellipse key={i} cx={X(0.66 + i * 0.045)} cy={Y(0.645 - i * 0.004)} rx={w * 0.009} ry={h * 0.05} fill={tone('#2e5426', '#0c160e', '#36442a')} />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <Ellipse key={i} cx={X(0.62 + r() * 0.3)} cy={Y(0.72 + r() * 0.05)} rx={1.8 * s} ry={1.2 * s} fill={tone('#f8f6ee', '#5a5a66', '#f0dcd0')} />
        ))}
        {/* the meadow in front, with a big oak and a fence */}
        <Path d={`M${x} ${Y(0.84)} Q ${X(0.25)} ${Y(0.8)} ${X(0.5)} ${Y(0.86)} T ${X(1)} ${Y(0.82)} L${X(1)} ${Y(1)} L${x} ${Y(1)} Z`} fill={`url(#${id('wvMeadow')})`} />
        {/* the river and its old stone bridge */}
        <Path d={river} fill={`url(#${id('wvRiver')})`} />
        <Path d={river} stroke={tone('#5a7a3a', '#0c1810', '#4a5030')} strokeWidth={1.2 * s} fill="none" opacity={0.6} />
        <Path d={glint} stroke="#ffffff" strokeWidth={0.9 * s} fill="none" opacity={night ? 0.25 : 0.55} />
        {(() => {
          const bx = bridgeX;
          const by = bridgeY;
          const bw = bridgeHalf;
          const stone = tone('#b8ac98', '#3a3a48', '#c8a890');
          return (
            <G>
              <Path d={`M${bx - bw} ${by + 2 * s} Q ${bx} ${by - 7 * s} ${bx + bw} ${by + 2 * s} L${bx + bw} ${by + 5 * s} L${bx + bw * 0.6} ${by + 5 * s} Q ${bx} ${by - 3 * s} ${bx - bw * 0.6} ${by + 5 * s} L${bx - bw} ${by + 5 * s} Z`} fill={stone} />
              <Path d={`M${bx - bw} ${by + 2 * s} Q ${bx} ${by - 7 * s} ${bx + bw} ${by + 2 * s}`} stroke={shade(stone, -0.3)} strokeWidth={0.9 * s} fill="none" />
              <Path d={`M${bx - bw * 0.6} ${by + 5 * s} Q ${bx} ${by - 3 * s} ${bx + bw * 0.6} ${by + 5 * s} Q ${bx} ${by + 10 * s} ${bx - bw * 0.6} ${by + 5 * s} Z`} fill={shade(stone, -0.4)} opacity={0.45} />
            </G>
          );
        })()}
        {tree(X(0.12), Y(0.9), w * 0.07, tone('#24481e', '#08120a', '#2e3a22'), tone('#3e6e2c', '#0e1a10', '#4a5430'), tone('#6a9c40', '#16261a', '#9a8a48'), 'oak')}
        {tree(X(0.88), Y(0.86), w * 0.045, tone('#24481e', '#08120a', '#2e3a22'), tone('#3e6e2c', '#0e1a10', '#4a5430'), tone('#6a9c40', '#16261a', '#9a8a48'), 'oak2')}
        <Path d={`M${X(0.62)} ${Y(0.9)} L${X(1)} ${Y(0.87)}`} stroke={tone('#6a4a30', '#1a1410', '#5a3a28')} strokeWidth={1.2 * s} />
        <Path d={`M${X(0.62)} ${Y(0.93)} L${X(1)} ${Y(0.905)}`} stroke={tone('#6a4a30', '#1a1410', '#5a3a28')} strokeWidth={1.2 * s} />
        {Array.from({ length: 5 }, (_, i) => (
          <Rect key={i} x={X(0.64 + i * 0.085)} y={Y(0.885 - i * 0.006)} width={1.8 * s} height={h * 0.06} fill={tone('#5a3e28', '#140e0a', '#4a3020')} />
        ))}
        {grass}
        {flowers}
      </G>
    ),
  };
}

/** The coast at golden hour: heaped clouds, sun glitter on the sea, a lighthouse on its cliff,
 *  boats under sail, foam running up a sandy cove, rocks and dune grass. */
export function seasideCove(x: number, y: number, w: number, h: number, id: (n: string) => string): View {
  const s = Math.max(0.5, w / 220);
  const r = rng(41);
  const X = (f: number) => x + w * f;
  const Y = (f: number) => y + h * f;
  const horizon = Y(0.52);
  const shore = Y(0.8);
  const sunX = X(0.3);
  const sunY = Y(0.4);
  const glitter = Array.from({ length: 46 }, (_, i) => {
    const t = r();
    const gy = horizon + 2 + t * (shore - horizon - 6);
    const spread = w * (0.02 + t * 0.12);
    const gx = sunX + (r() - 0.5) * 2 * spread;
    return <Ellipse key={i} cx={gx} cy={gy} rx={(1.5 + t * 6) * s * (0.5 + r())} ry={(0.4 + t * 0.6) * s} fill="#fff6dc" opacity={0.45 + r() * 0.5} />;
  });
  const waves = Array.from({ length: 50 }, (_, i) => {
    const t = r();
    const wy = horizon + 4 + t * t * (shore - horizon - 6);
    const wx = X(r());
    const len = (3 + t * 14) * s;
    return <Path key={i} d={`M${wx} ${wy} q ${len / 2} ${-len * 0.18} ${len} 0`} stroke={i % 3 ? '#d6eef4' : '#1e5a78'} strokeWidth={(0.5 + t) * s * 0.8} fill="none" opacity={0.35 + t * 0.4} />;
  });
  const dune = Array.from({ length: 34 }, (_, i) => {
    const gx = i < 20 ? X(0.62 + r() * 0.38) : X(r() * 0.18);
    const gy = Y(0.95 + r() * 0.06);
    const lean = (r() - 0.3) * 10 * s;
    return <Path key={i} d={`M${gx} ${gy} q ${lean * 0.3} ${-6 * s} ${lean} ${-(9 + r() * 10) * s}`} stroke={i % 3 ? '#8a9450' : '#b4b46a'} strokeWidth={0.9 * s} fill="none" />;
  });
  const lx = X(0.84);
  const ltop = Y(0.42);
  const lh = h * 0.2;
  const tw = w * 0.022;
  return {
    defs: [
      vgrad(id('wvSky'), [[0, '#5e98cc'], [0.38, '#a8c8e0'], [0.52, '#f8dcb8']]),
      glow(id('wvSun'), '#fff2c8', 0.95),
      vgrad(id('wvSea'), [[0, '#a6c8d8'], [0.25, '#5a98b8'], [1, '#246684']]),
      vgrad(id('wvSand'), [[0, '#e8cc98'], [1, '#d4b07c']]),
      vgrad(id('wvCliff'), [[0, '#a8927a'], [1, '#6a5646']]),
    ],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        <Circle cx={sunX} cy={sunY} r={w * 0.36} fill={`url(#${id('wvSun')})`} />
        <Circle cx={sunX} cy={sunY} r={w * 0.04} fill="#fffbea" />
        {cloud(X(0.12), Y(0.14), w * 0.1, '#ffffff', '#c0c6d8', 'c1')}
        {cloud(X(0.5), Y(0.2), w * 0.13, '#fff8ee', '#c4bccc', 'c2')}
        {cloud(X(0.86), Y(0.12), w * 0.09, '#ffffff', '#c8ccdc', 'c3', 0.95)}
        {cloud(X(0.66), Y(0.36), w * 0.06, '#fff0e0', '#d0b8c0', 'c4', 0.85)}
        <Ellipse cx={X(0.45)} cy={Y(0.46)} rx={w * 0.22} ry={h * 0.01} fill="#ffe8d0" opacity={0.7} />
        <Ellipse cx={X(0.15)} cy={Y(0.48)} rx={w * 0.14} ry={h * 0.008} fill="#ffe8d0" opacity={0.6} />
        {/* a far island and headland, hazy with distance */}
        <Path d={`M${X(0.02)} ${horizon} Q ${X(0.08)} ${horizon - h * 0.04} ${X(0.14)} ${horizon - h * 0.025} Q ${X(0.18)} ${horizon - h * 0.03} ${X(0.22)} ${horizon} Z`} fill="#9aaec4" opacity={0.85} />
        <Path d={`M${X(0.58)} ${horizon} Q ${X(0.66)} ${horizon - h * 0.06} ${X(0.76)} ${horizon - h * 0.08} L${X(1)} ${horizon - h * 0.1} L${X(1)} ${horizon} Z`} fill="#8ea2b8" opacity={0.9} />
        {/* the sea */}
        <Rect x={x} y={horizon} width={w} height={shore - horizon + 2} fill={`url(#${id('wvSea')})`} />
        <Rect x={x} y={horizon} width={w} height={0.8 * s} fill="#ffffff" opacity={0.6} />
        {waves}
        {glitter}
        {/* boats under sail, one far off, one nearer with its reflection */}
        <Path d={`M${X(0.62)} ${Y(0.555)} l ${4 * s} 0 l ${-0.6 * s} ${1 * s} l ${-2.8 * s} 0 Z M${X(0.62) + 2 * s} ${Y(0.553)} l 0 ${-7 * s} l ${3 * s} ${6.5 * s} Z`} fill="#f4f0e8" opacity={0.8} />
        {(() => {
          const bx = X(0.44);
          const by = Y(0.64);
          return (
            <G>
              <Path d={`M${bx - 10 * s} ${by} L${bx + 12 * s} ${by} L${bx + 8 * s} ${by + 4 * s} L${bx - 7 * s} ${by + 4 * s} Z`} fill="#7a3a2a" />
              <Path d={`M${bx} ${by - 1 * s} L${bx} ${by - 24 * s} L${bx + 12 * s} ${by - 2 * s} Z`} fill="#fbf6ea" />
              <Path d={`M${bx - 1.5 * s} ${by - 1 * s} L${bx - 1.5 * s} ${by - 19 * s} L${bx - 10 * s} ${by - 2 * s} Z`} fill="#efe2c8" />
              <Path d={`M${bx} ${by - 1 * s} L${bx} ${by - 24 * s} L${bx + 3 * s} ${by - 6 * s} Z`} fill="#d8ccb8" opacity={0.6} />
              <Path d={`M${bx - 8 * s} ${by + 5 * s} L${bx + 10 * s} ${by + 5 * s} L${bx + 4 * s} ${by + 14 * s} L${bx - 2 * s} ${by + 14 * s} Z`} fill="#ffffff" opacity={0.18} />
            </G>
          );
        })()}
        {/* the cliff and lighthouse */}
        <Path d={`M${X(0.68)} ${shore} L${X(0.7)} ${Y(0.6)} L${X(0.74)} ${Y(0.5)} L${X(0.78)} ${Y(0.44)} L${X(0.9)} ${Y(0.42)} L${X(1)} ${Y(0.43)} L${X(1)} ${shore} Z`} fill={`url(#${id('wvCliff')})`} />
        <Path d={`M${X(0.72)} ${Y(0.56)} L${X(0.76)} ${Y(0.5)} L${X(0.79)} ${Y(0.58)} L${X(0.76)} ${Y(0.7)} L${X(0.71)} ${Y(0.72)} Z`} fill="#c4ae92" opacity={0.7} />
        <Path d={`M${X(0.82)} ${Y(0.5)} L${X(0.88)} ${Y(0.48)} L${X(0.9)} ${Y(0.62)} L${X(0.84)} ${Y(0.7)} Z`} fill="#5a4838" opacity={0.6} />
        <Path d={`M${X(0.9)} ${Y(0.46)} L${X(0.96)} ${Y(0.47)} L${X(0.98)} ${Y(0.66)} L${X(0.92)} ${Y(0.74)} Z`} fill="#b09a80" opacity={0.6} />
        {[0.5, 0.57, 0.64, 0.71].map((f, i) => (
          <Path key={i} d={`M${X(0.7 + (0.78 - f) * 0.1)} ${Y(f)} Q ${X(0.85)} ${Y(f - 0.015)} ${X(1)} ${Y(f + 0.01)}`} stroke={i % 2 ? '#5a4838' : '#c8b498'} strokeWidth={0.9 * s} fill="none" opacity={0.55} />
        ))}
        <Path d={`M${X(0.68)} ${shore} L${X(0.7)} ${Y(0.6)} L${X(0.74)} ${Y(0.5)} L${X(0.76)} ${Y(0.55)} L${X(0.73)} ${Y(0.66)} L${X(0.72)} ${shore} Z`} fill="#3e3228" opacity={0.35} />
        <Path d={`M${X(0.77)} ${Y(0.45)} Q ${X(0.84)} ${Y(0.41)} ${X(0.9)} ${Y(0.415)} T ${X(1)} ${Y(0.425)} L${X(1)} ${Y(0.45)} Q ${X(0.88)} ${Y(0.44)} ${X(0.78)} ${Y(0.47)} Z`} fill="#8aa058" />
        <Path d={`M${X(0.68)} ${shore} Q ${X(0.72)} ${shore - 3 * s} ${X(0.76)} ${shore - 1 * s} T ${X(0.86)} ${shore - 2 * s} T ${X(1)} ${shore - 1 * s}`} stroke="#ffffff" strokeWidth={1.4 * s} fill="none" opacity={0.85} />
        <Rect x={X(0.9)} y={ltop - 7 * s} width={w * 0.06} height={7 * s} fill="#f2ead8" />
        <Path d={`M${X(0.895)} ${ltop - 7 * s} L${X(0.93)} ${ltop - 12 * s} L${X(0.965)} ${ltop - 7 * s} Z`} fill="#7a3a2a" />
        <Path d={`M${lx - tw} ${ltop} L${lx - tw * 0.7} ${ltop - lh} L${lx + tw * 0.7} ${ltop - lh} L${lx + tw} ${ltop} Z`} fill="#faf6ec" />
        {[0.2, 0.55].map((f) => (
          <Path key={f} d={`M${lx - tw * (1 - f * 0.3)} ${ltop - lh * f} L${lx - tw * (1 - (f + 0.16) * 0.3)} ${ltop - lh * (f + 0.16)} L${lx + tw * (1 - (f + 0.16) * 0.3)} ${ltop - lh * (f + 0.16)} L${lx + tw * (1 - f * 0.3)} ${ltop - lh * f} Z`} fill="#c0392b" />
        ))}
        <Path d={`M${lx + tw * 0.2} ${ltop} L${lx + tw * 0.25} ${ltop - lh} L${lx + tw * 0.7} ${ltop - lh} L${lx + tw} ${ltop} Z`} fill="#000" opacity={0.12} />
        <Rect x={lx - tw * 1.1} y={ltop - lh - 1.5 * s} width={tw * 2.2} height={1.5 * s} fill="#2a2a30" />
        <Circle cx={lx} cy={ltop - lh - 5 * s} r={w * 0.05} fill="#fff2b0" opacity={0.25} />
        <Rect x={lx - tw * 0.55} y={ltop - lh - 7 * s} width={tw * 1.1} height={5.5 * s} fill="#ffe680" />
        <Path d={`M${lx - tw * 0.8} ${ltop - lh - 7 * s} L${lx} ${ltop - lh - 12 * s} L${lx + tw * 0.8} ${ltop - lh - 7 * s} Z`} fill="#2a2a30" />
        {/* the sandy cove: wet sand, running foam, rocks and dune grass */}
        <Path d={`M${x} ${shore - 2 * s} Q ${X(0.2)} ${shore + 3 * s} ${X(0.45)} ${shore} T ${X(0.7)} ${shore + 2 * s} L${X(1)} ${shore + 4 * s} L${X(1)} ${Y(1)} L${x} ${Y(1)} Z`} fill={`url(#${id('wvSand')})`} />
        <Path d={`M${x} ${shore - 2 * s} Q ${X(0.2)} ${shore + 3 * s} ${X(0.45)} ${shore} T ${X(0.7)} ${shore + 2 * s} L${X(1)} ${shore + 4 * s} L${X(1)} ${shore + 8 * s} Q ${X(0.5)} ${shore + 4 * s} ${x} ${shore + 7 * s} Z`} fill="#b89a70" opacity={0.6} />
        <Path d={`M${x} ${shore - 1 * s} Q ${X(0.1)} ${shore + 3 * s} ${X(0.2)} ${shore + 1 * s} T ${X(0.4)} ${shore + 1.5 * s} T ${X(0.6)} ${shore + 2 * s} T ${X(0.8)} ${shore + 3 * s} T ${X(1)} ${shore + 3.5 * s}`} stroke="#ffffff" strokeWidth={1.6 * s} fill="none" />
        <Path d={`M${X(0.05)} ${shore + 4 * s} Q ${X(0.15)} ${shore + 6 * s} ${X(0.25)} ${shore + 4 * s} M${X(0.5)} ${shore + 5 * s} Q ${X(0.6)} ${shore + 7 * s} ${X(0.7)} ${shore + 5.5 * s}`} stroke="#ffffff" strokeWidth={0.8 * s} fill="none" opacity={0.6} />
        {[[0.1, 0.9, 9], [0.2, 0.93, 6], [0.04, 0.95, 7], [0.58, 0.88, 4]].map(([fx, fy, k], i) => (
          <G key={i}>
            <Path d={`M${X(fx) - k * s} ${Y(fy)} Q ${X(fx) - k * s} ${Y(fy) - k * 0.9 * s} ${X(fx)} ${Y(fy) - k * s} Q ${X(fx) + k * 1.1 * s} ${Y(fy) - k * 0.8 * s} ${X(fx) + k * 1.2 * s} ${Y(fy)} Z`} fill="#6a6460" />
            <Path d={`M${X(fx) - k * 0.6 * s} ${Y(fy) - k * 0.5 * s} Q ${X(fx) - k * 0.3 * s} ${Y(fy) - k * 0.95 * s} ${X(fx) + k * 0.3 * s} ${Y(fy) - k * 0.9 * s}`} stroke="#a8a098" strokeWidth={1.2 * s} fill="none" />
          </G>
        ))}
        {Array.from({ length: 14 }, (_, i) => {
          const ry = Y(0.86 + (i % 7) * 0.02);
          const rx = X(0.25 + ((i * 37) % 100) / 300 + (i > 6 ? 0.2 : 0));
          return <Path key={`rp${i}`} d={`M${rx} ${ry} q ${6 * s} ${-1.5 * s} ${12 * s} 0 t ${12 * s} 0`} stroke="#c4a070" strokeWidth={0.7 * s} fill="none" opacity={0.6} />;
        })}
        {[[0.34, 0.92, '#f2c0b0'], [0.48, 0.96, '#f6e8d0'], [0.52, 0.9, '#e8b090']].map(([fx, fy, c], i) => (
          <Path key={`sh${i}`} d={`M${X(fx as number) - 2.5 * s} ${Y(fy as number)} q ${2.5 * s} ${-4.5 * s} ${5 * s} 0 Z`} fill={c as string} />
        ))}
        {dune}
        {[[0.3, 0.16], [0.36, 0.22], [0.6, 0.27]].map(([gx, gy], i) => (
          <Path key={i} d={`M${X(gx) - 5 * s} ${Y(gy)} q ${2.5 * s} ${-3 * s} ${5 * s} 0 q ${2.5 * s} ${-3 * s} ${5 * s} 0`} stroke="#4a5060" strokeWidth={1 * s} fill="none" />
        ))}
      </G>
    ),
  };
}

/** A winter night: northern lights and a full moon over snowy peaks, a spruce wood, a frozen pond
 *  and a cottage with its window lit and smoke rising from the chimney. */
export function moonlitSnow(x: number, y: number, w: number, h: number, id: (n: string) => string): View {
  const s = w / 200;
  const r = rng(11);
  const X = (f: number) => x + w * f;
  const Y = (f: number) => y + h * f;
  const m = SKY.moonlit.shine;
  const ground = (fx: number) => Y(0.74 - Math.sin(fx * Math.PI * 1.6) * 0.015);
  return {
    defs: [
      vgrad(id('wvSky'), [[0, '#060a22'], [0.4, '#16225a'], [0.62, '#33498a'], [0.75, '#5a74b0']]),
      vgrad(id('wvSnow'), [[0, '#e8eef9'], [1, '#a4b6da']]),
      glow(id('wvMoon'), '#e8eeff', 0.7),
      veil(id('wvAurora'), '#5ef0b0', 0.5, 0.65),
      veil(id('wvAurora2'), '#7ab8ff', 0.35, 0.6),
      glow(id('wvLamp'), '#ffcf6a', 0.8),
      vgrad(id('wvIce'), [[0, '#9ab0dc'], [1, '#6a82b8']]),
    ],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        {/* northern lights: soft curtains with fine vertical rays */}
        <Path d={`M${x} ${Y(0.32)} C ${X(0.3)} ${Y(0.18)} ${X(0.55)} ${Y(0.36)} ${X(1)} ${Y(0.16)} L${X(1)} ${Y(0.3)} C ${X(0.55)} ${Y(0.48)} ${X(0.3)} ${Y(0.3)} ${x} ${Y(0.44)} Z`} fill={`url(#${id('wvAurora')})`} />
        <Path d={`M${x} ${Y(0.2)} C ${X(0.25)} ${Y(0.12)} ${X(0.6)} ${Y(0.26)} ${X(1)} ${Y(0.08)} L${X(1)} ${Y(0.18)} C ${X(0.6)} ${Y(0.34)} ${X(0.25)} ${Y(0.2)} ${x} ${Y(0.3)} Z`} fill={`url(#${id('wvAurora2')})`} />
        {Array.from({ length: 30 }, (_, i) => {
          const fx = i / 29;
          const top = 0.22 - fx * 0.1 + Math.sin(fx * 7) * 0.03;
          return <Line key={i} x1={X(fx)} y1={Y(top)} x2={X(fx)} y2={Y(top + 0.12)} stroke="#a8ffd8" strokeWidth={1.2 * s} opacity={0.12 + r() * 0.12} />;
        })}
        {stars(x, y, w, h * 0.55, 90, 3)}
        {glints(x, y, w, h * 0.4, 8, 4, 3 * s)}
        <Circle cx={X(m.fx)} cy={Y(m.fy)} r={w * 0.4} fill={`url(#${id('wvMoon')})`} />
        {fullMoon(X(m.fx), Y(m.fy), w * m.r, '#fff8e2', '#dcd2b0')}
        {/* far peaks, then nearer, with moonlit snow and shadowed flanks */}
        {range(x, y, w, h, 0.62, [[0.04, 0.1], [0.18, 0.22], [0.3, 0.14], [0.46, 0.28], [0.6, 0.16], [0.78, 0.25], [0.94, 0.12]], '#4a5a92', '#dfe8f8', '#33406e')}
        <Rect x={x} y={Y(0.56)} width={w} height={h * 0.08} fill="#c8d8ff" opacity={0.12} />
        {range(x, y, w, h, 0.7, [[0.0, 0.06], [0.14, 0.12], [0.32, 0.07], [0.56, 0.11], [0.74, 0.06], [0.9, 0.1]], '#3c4c80', '#cfdcf2', '#2c3862')}
        {treeLine(x, w, ground, h * 0.06, '#1c2e48', 26, 12)}
        <Path d={`M${x} ${ground(0)} ${Array.from({ length: 11 }, (_, i) => `L${X(i / 10)} ${ground(i / 10)}`).join(' ')} L${X(1)} ${Y(1)} L${x} ${Y(1)} Z`} fill={`url(#${id('wvSnow')})`} />
        {/* the frozen pond, the moon caught in it */}
        <Ellipse cx={X(0.64)} cy={Y(0.85)} rx={w * 0.22} ry={h * 0.04} fill={`url(#${id('wvIce')})`} />
        <Ellipse cx={X(0.64)} cy={Y(0.85)} rx={w * 0.22} ry={h * 0.04} fill="none" stroke="#f0f6ff" strokeWidth={1.2 * s} opacity={0.7} />
        <Ellipse cx={X(m.fx - 0.04)} cy={Y(0.85)} rx={w * 0.03} ry={h * 0.022} fill="#fff6d5" opacity={0.45} />
        <Path d={`M${X(0.46)} ${Y(0.86)} L${X(0.56)} ${Y(0.84)} M${X(0.66)} ${Y(0.87)} L${X(0.8)} ${Y(0.85)}`} stroke="#ffffff" strokeWidth={0.6 * s} opacity={0.5} />
        {/* blue shadows on the snow */}
        <Path d={`M${x} ${Y(0.8)} Q ${X(0.2)} ${Y(0.78)} ${X(0.4)} ${Y(0.81)}`} stroke="#8a9ccc" strokeWidth={3 * s} fill="none" opacity={0.4} />
        {/* the cottage, smoke curling up, its light on the snow */}
        <Ellipse cx={X(0.26)} cy={Y(0.85)} rx={w * 0.14} ry={h * 0.03} fill={`url(#${id('wvLamp')})`} />
        {cottage(X(0.26), Y(0.84), Math.max(0.6, s * 1.3), '#6a4a3a', '#3a2a3a', true, true)}
        <Path d={`M${X(0.26) + 9 * s * 1.3} ${Y(0.84) - 32 * s * 1.3} c ${-4 * s} ${-8 * s} ${6 * s} ${-12 * s} ${2 * s} ${-20 * s} c ${-4 * s} ${-8 * s} ${8 * s} ${-12 * s} ${4 * s} ${-22 * s}`} stroke="#c8d0e8" strokeWidth={3.5 * s} strokeLinecap="round" fill="none" opacity={0.35} />
        {/* a fence half-buried in the drift */}
        {Array.from({ length: 6 }, (_, i) => (
          <Rect key={i} x={X(0.02 + i * 0.07)} y={Y(0.9 - i * 0.008)} width={1.8 * s} height={h * 0.05} fill="#4a3a36" />
        ))}
        <Path d={`M${X(0.02)} ${Y(0.915)} L${X(0.38)} ${Y(0.875)}`} stroke="#4a3a36" strokeWidth={1.2 * s} />
        {spruce(X(0.86), Y(0.93), w * 0.16, h * 0.3, '#16302e', 'n1', '#e8f0fa')}
        {spruce(X(0.97), Y(0.96), w * 0.12, h * 0.22, '#122a28', 'n2', '#e8f0fa')}
        {spruce(X(0.46), Y(0.79), w * 0.07, h * 0.12, '#1a3434', 'n3', '#e8f0fa')}
        {spruce(X(0.52), Y(0.8), w * 0.05, h * 0.09, '#1a3434', 'n4', '#e8f0fa')}
        <Path d={`M${x} ${Y(0.95)} Q ${X(0.35)} ${Y(0.9)} ${X(0.7)} ${Y(0.96)} T ${X(1)} ${Y(0.95)} L${X(1)} ${Y(1)} L${x} ${Y(1)} Z`} fill="#f2f6fd" />
        <Path d={`M${x} ${Y(0.95)} Q ${X(0.35)} ${Y(0.9)} ${X(0.7)} ${Y(0.96)}`} stroke="#9aacd4" strokeWidth={1.5 * s} fill="none" opacity={0.6} />
      </G>
    ),
  };
}

/** A castle on its hill under the Milky Way: towers and pennants, lit windows, lanterns up the
 *  winding road, and a little town below with smoke rising from its chimneys. */
export function castleNight(x: number, y: number, w: number, h: number, id: (n: string) => string): View {
  const s = w / 160;
  const r = rng(5);
  const X = (f: number) => x + w * f;
  const Y = (f: number) => y + h * f;
  const m = SKY.castle.shine;
  const cx = X(0.62);
  const hill = Y(0.62);
  const stone = '#1c1538';
  const rim = '#6a58a0';
  const roof = '#2e1e50';
  const win = '#ffd66b';
  const tower = (dx: number, tw: number, th: number, key: string) => (
    <G key={key}>
      <Rect x={cx + dx * s} y={hill - th * s} width={tw * s} height={th * s + 4 * s} fill={stone} />
      <Rect x={cx + dx * s} y={hill - th * s} width={1.2 * s} height={th * s} fill={rim} opacity={0.7} />
      <Path d={`M${cx + (dx - 2) * s} ${hill - th * s} L${cx + (dx + tw / 2) * s} ${hill - (th + tw * 1.8) * s} L${cx + (dx + tw + 2) * s} ${hill - th * s} Z`} fill={roof} />
      <Path d={`M${cx + (dx - 2) * s} ${hill - th * s} L${cx + (dx + tw / 2) * s} ${hill - (th + tw * 1.8) * s}`} stroke={rim} strokeWidth={0.8 * s} opacity={0.8} />
      <Path d={`M${cx + (dx + tw / 2) * s} ${hill - (th + tw * 1.8) * s} l 0 ${-6 * s} l ${5 * s} ${2 * s} l ${-5 * s} ${1.6 * s}`} stroke="#8a7ab0" strokeWidth={0.5 * s} fill="#e04a6a" />
      <Path d={`M${cx + (dx + tw / 2 - 1) * s} ${hill - (th - 6) * s} a ${1 * s} ${1 * s} 0 0 1 ${2 * s} 0 l 0 ${3 * s} l ${-2 * s} 0 Z`} fill={win} />
      <Circle cx={cx + (dx + tw / 2) * s} cy={hill - (th - 7.5) * s} r={4 * s} fill={win} opacity={0.15} />
    </G>
  );
  const road = (t: number) => {
    const u = 1 - t;
    return [u * u * X(0.3) + 2 * u * t * X(0.85) + t * t * (cx - 4 * s), u * u * Y(0.92) + 2 * u * t * Y(0.78) + t * t * (hill + 2 * s)] as const;
  };
  const band = Array.from({ length: 90 }, (_, i) => {
    const t = r();
    const off = (r() - 0.5) * (r() - 0.5) * 0.5;
    return <Circle key={i} cx={X(t)} cy={Y(0.45 - t * 0.4 + off)} r={(0.3 + r() * 0.7) * s} fill="#fff6ff" opacity={0.3 + r() * 0.6} />;
  });
  return {
    defs: [
      vgrad(id('wvSky'), [[0, '#080620'], [0.4, '#22185a'], [0.7, '#4e3486'], [0.92, '#9a6aa8']]),
      glow(id('wvMoon'), '#fff2c8', 0.6),
      glow(id('wvMilky'), '#d8c8ff', 0.35),
      vgrad(id('wvHill'), [[0, '#2e2458'], [1, '#140f2a']]),
      veil(id('wvMist'), '#c8b0e8', 0.35),
    ],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        {/* the Milky Way, a hazy band thick with stars */}
        <Ellipse cx={X(0.5)} cy={Y(0.25)} rx={w * 0.75} ry={h * 0.07} fill={`url(#${id('wvMilky')})`} transform={`rotate(${(-Math.atan2(h * 0.4, w) * 180) / Math.PI} ${X(0.5)} ${Y(0.25)})`} />
        {band}
        {stars(x, y, w, h * 0.6, 70, 5)}
        {glints(x, y, w, h * 0.45, 7, 6, 3 * s)}
        <Circle cx={X(m.fx)} cy={Y(m.fy)} r={w * 0.25} fill={`url(#${id('wvMoon')})`} />
        {crescent(X(m.fx), Y(m.fy), w * m.r, '#fff6d8')}
        <Path d={ridge(x, y, w, h, 0.74, [0.06, 0.12, 0.07, 0.1, 0.04])} fill="#4a3a7e" />
        {treeLine(x, w, (fx) => Y(0.7 - Math.sin(fx * Math.PI) * 0.06), h * 0.035, '#3a2c68', 30, 14)}
        <Rect x={x} y={Y(0.66)} width={w} height={h * 0.14} fill={`url(#${id('wvMist')})`} />
        {/* the castle's hill, moonlight catching its left shoulder */}
        <Path d={`M${X(0.22)} ${Y(1)} Q ${X(0.4)} ${Y(0.7)} ${cx - 34 * s} ${hill + 2 * s} L${cx + 34 * s} ${hill + 2 * s} Q ${X(0.9)} ${Y(0.68)} ${X(1)} ${Y(0.76)} L${X(1)} ${Y(1)} Z`} fill={`url(#${id('wvHill')})`} />
        <Path d={`M${X(0.3)} ${Y(0.86)} Q ${X(0.42)} ${Y(0.7)} ${cx - 34 * s} ${hill + 2 * s}`} stroke={rim} strokeWidth={1.2 * s} fill="none" opacity={0.5} />
        {[[0.36, 0.86], [0.42, 0.8], [0.88, 0.74], [0.95, 0.78]].map(([fx, fy], i) => (
          <G key={i}>
            <Circle cx={X(fx)} cy={Y(fy) - 5 * s} r={5 * s} fill="#160f2c" />
            <Circle cx={X(fx) + 4 * s} cy={Y(fy) - 3 * s} r={4 * s} fill="#160f2c" />
            <Circle cx={X(fx) - 2 * s} cy={Y(fy) - 8 * s} r={2.5 * s} fill="#2a2052" />
          </G>
        ))}
        {/* curtain wall, towers and the keep */}
        <Rect x={cx - 30 * s} y={hill - 16 * s} width={60 * s} height={20 * s} fill={stone} />
        {Array.from({ length: 8 }, (_, i) => <Rect key={i} x={cx - 30 * s + i * 8 * s} y={hill - 20 * s} width={4.5 * s} height={4 * s} fill={stone} />)}
        <Path d={`M${cx - 4 * s} ${hill + 4 * s} L${cx - 4 * s} ${hill - 6 * s} a ${4 * s} ${4 * s} 0 0 1 ${8 * s} 0 L${cx + 4 * s} ${hill + 4 * s} Z`} fill="#ffb84a" opacity={0.85} />
        {tower(-36, 10, 40, 't1')}
        {tower(26, 10, 46, 't2')}
        {tower(-20, 8, 30, 't3')}
        {tower(14, 8, 34, 't4')}
        <Rect x={cx - 9 * s} y={hill - 56 * s} width={18 * s} height={42 * s} fill={stone} />
        <Rect x={cx - 9 * s} y={hill - 56 * s} width={1.4 * s} height={42 * s} fill={rim} opacity={0.7} />
        <Path d={`M${cx - 11 * s} ${hill - 56 * s} L${cx} ${hill - 80 * s} L${cx + 11 * s} ${hill - 56 * s} Z`} fill={roof} />
        <Path d={`M${cx} ${hill - 80 * s} L${cx} ${hill - 88 * s} L${cx + 7 * s} ${hill - 85 * s} L${cx} ${hill - 83 * s}`} stroke="#8a7ab0" strokeWidth={0.6 * s} fill="#e04a6a" />
        {[[-5, -48], [2, -48], [-5, -38], [2, -38], [-1.5, -28]].map(([dx, dy], i) => (
          <G key={i}>
            <Circle cx={cx + (dx + 1.5) * s} cy={hill + (dy + 2) * s} r={4 * s} fill={win} opacity={0.14} />
            <Path d={`M${cx + dx * s} ${hill + (dy + 4) * s} L${cx + dx * s} ${hill + (dy + 1.5) * s} a ${1.5 * s} ${1.5 * s} 0 0 1 ${3 * s} 0 L${cx + (dx + 3) * s} ${hill + (dy + 4) * s} Z`} fill={win} />
          </G>
        ))}
        {/* the road up, lanterns along it */}
        <Path d={`M${road(0)[0]} ${road(0)[1]} Q ${X(0.85)} ${Y(0.78)} ${road(1)[0]} ${road(1)[1]}`} stroke="#4a3a6a" strokeWidth={2.2 * s} fill="none" opacity={0.8} />
        {[0.15, 0.35, 0.55, 0.75, 0.9].map((t) => (
          <G key={t}>
            <Circle cx={road(t)[0]} cy={road(t)[1] - 2 * s} r={4 * s} fill={win} opacity={0.18} />
            <Circle cx={road(t)[0]} cy={road(t)[1] - 2 * s} r={0.9 * s} fill="#ffe8a0" />
          </G>
        ))}
        <Rect x={x} y={Y(0.84)} width={w} height={h * 0.1} fill={`url(#${id('wvMist')})`} />
        {/* the town below: two rows of roofs, chimneys and lit windows */}
        {[0, 1].map((row) =>
          Array.from({ length: 8 }, (_, i) => {
            const hx = x + w * (i / 7.5 - 0.03 + row * 0.06);
            const hb = Y(0.93 + row * 0.06);
            const hw = (12 + ((i * 7) % 5) * 2) * s;
            const hh = (9 + ((i * 3) % 4) * 3) * s;
            const col = row ? '#120d26' : '#1e1740';
            return (
              <G key={`${row}-${i}`}>
                <Rect x={hx} y={hb - hh} width={hw} height={hh + 8 * s} fill={col} />
                <Path d={`M${hx - 2 * s} ${hb - hh} L${hx + hw / 2} ${hb - hh - 8 * s} L${hx + hw + 2 * s} ${hb - hh} Z`} fill={col} />
                <Rect x={hx + hw * 0.7} y={hb - hh - 8 * s} width={2.4 * s} height={6 * s} fill={col} />
                {i % 3 === 0 && <Path d={`M${hx + hw * 0.7 + 1.2 * s} ${hb - hh - 9 * s} c ${-3 * s} ${-4 * s} ${3 * s} ${-6 * s} ${0} ${-11 * s}`} stroke="#8a7aa8" strokeWidth={2 * s} fill="none" opacity={0.3} strokeLinecap="round" />}
                <Rect x={hx + 3 * s} y={hb - hh + 3 * s} width={2.5 * s} height={3 * s} fill={win} opacity={(i + row) % 3 === 2 ? 0.3 : 1} />
                {i % 2 === 0 && <Rect x={hx + hw - 6 * s} y={hb - hh + 3 * s} width={2.5 * s} height={3 * s} fill={win} />}
              </G>
            );
          }),
        )}
      </G>
    ),
  };
}

/** Sunset over the mountains and a still lake, with mist on the water and birds heading home.
 *  The window's swaying spruces are drawn over this. */
export function forestDusk(x: number, y: number, w: number, h: number, id: (n: string) => string): View {
  const s = w / 200;
  const X = (f: number) => x + w * f;
  const Y = (f: number) => y + h * f;
  const sun = SKY.forest.shine;
  return {
    defs: [
      vgrad(id('wvSky'), [[0, '#2a3474'], [0.3, '#7a5296'], [0.5, '#e47e7e'], [0.62, '#fbb072'], [0.72, '#fdd8a0']]),
      glow(id('wvSun'), '#ffd890', 0.95),
      vgrad(id('wvLake'), [[0, '#f8c48a'], [0.4, '#d88a8a'], [1, '#5a4a7e']]),
      veil(id('wvMist'), '#ffe8e0', 0.45),
    ],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        {stars(x, y, w, h * 0.22, 14, 7)}
        <Circle cx={X(sun.fx)} cy={Y(sun.fy)} r={w * 0.45} fill={`url(#${id('wvSun')})`} />
        <Circle cx={X(sun.fx)} cy={Y(sun.fy)} r={w * sun.r} fill="#fff2c4" />
        {/* long sunset clouds, lit from beneath */}
        {[[0.3, 0.3, 0.22], [0.72, 0.24, 0.18], [0.5, 0.42, 0.26], [0.2, 0.48, 0.14], [0.82, 0.46, 0.16]].map(([fx, fy, rx], i) => (
          <G key={i}>
            <Ellipse cx={X(fx)} cy={Y(fy)} rx={w * rx} ry={h * 0.018} fill="#8a5a8e" opacity={0.7} />
            <Ellipse cx={X(fx) + w * 0.02} cy={Y(fy) + h * 0.008} rx={w * rx * 0.8} ry={h * 0.008} fill="#ffc890" opacity={0.85} />
          </G>
        ))}
        {range(x, y, w, h, 0.62, [[0.02, 0.12], [0.16, 0.24], [0.3, 0.14], [0.4, 0.2], [0.62, 0.12], [0.76, 0.26], [0.92, 0.14]], '#8a6a9e', '#fbe0e4', '#6a5080')}
        <Rect x={x} y={Y(0.54)} width={w} height={h * 0.12} fill={`url(#${id('wvMist')})`} />
        {range(x, y, w, h, 0.68, [[0.0, 0.08], [0.2, 0.12], [0.38, 0.06], [0.6, 0.1], [0.8, 0.07], [1, 0.1]], '#5a4a7e', '#c8a8c8', '#463a68')}
        {treeLine(x, w, (fx) => Y(0.7 - Math.sin(fx * Math.PI * 2) * 0.01), h * 0.05, '#2e2a52', 36, 21)}
        {/* the lake, the sun's path across it */}
        <Rect x={x} y={Y(0.7)} width={w} height={h * 0.12} fill={`url(#${id('wvLake')})`} />
        {Array.from({ length: 9 }, (_, i) => (
          <Rect key={i} x={X(sun.fx) - w * (0.02 + i * 0.006)} y={Y(0.705 + i * 0.012)} width={w * (0.04 + i * 0.012)} height={h * 0.004} fill="#fff2c4" opacity={0.75 - i * 0.06} />
        ))}
        {[0.73, 0.76, 0.79].map((f, i) => (
          <Path key={i} d={`M${X(0.08 + i * 0.1)} ${Y(f)} l ${w * 0.12} 0 M${X(0.66 - i * 0.05)} ${Y(f + 0.01)} l ${w * 0.14} 0`} stroke="#fde0c0" strokeWidth={0.6 * s} opacity={0.5} />
        ))}
        <Rect x={x} y={Y(0.66)} width={w} height={h * 0.12} fill={`url(#${id('wvMist')})`} />
        <Path d={ridge(x, y, w, h, 0.84, [0.03, 0.06, 0.02, 0.05])} fill="#1e3430" />
        {/* birds */}
        {[[0.32, 0.34, 1], [0.38, 0.31, 0.8], [0.42, 0.35, 0.7], [0.66, 0.38, 0.6]].map(([fx, fy, k], i) => (
          <Path key={i} d={`M${X(fx) - 5 * s * k} ${Y(fy)} q ${2.5 * s * k} ${-3 * s * k} ${5 * s * k} 0 q ${2.5 * s * k} ${-3 * s * k} ${5 * s * k} 0`} stroke="#3a2a4a" strokeWidth={1 * s} fill="none" />
        ))}
      </G>
    ),
  };
}

/** A gnarled branch and its twigs, splitting as it goes. */
function branch(x0: number, y0: number, angle: number, len: number, width: number, depth: number, r: () => number, color: string, out: ReactNode[]) {
  const x1 = x0 + Math.cos(angle) * len;
  const y1 = y0 - Math.sin(angle) * len;
  const bend = (r() - 0.5) * len * 0.5;
  out.push(<Path key={out.length} d={`M${x0} ${y0} Q ${(x0 + x1) / 2 + bend} ${(y0 + y1) / 2 - bend * 0.3} ${x1} ${y1}`} stroke={color} strokeWidth={width} strokeLinecap="round" fill="none" />);
  if (depth <= 0) return;
  const spread = 0.35 + r() * 0.35;
  branch(x1, y1, angle + spread, len * (0.62 + r() * 0.15), width * 0.62, depth - 1, r, color, out);
  branch(x1, y1, angle - spread * (0.8 + r() * 0.4), len * (0.58 + r() * 0.15), width * 0.6, depth - 1, r, color, out);
}

/** A ribbed pumpkin sitting on (cx, base). */
function pumpkin(cx: number, base: number, k: number, key: string | number, carved = false) {
  const cy = base - k * 0.55;
  return (
    <G key={key}>
      <Ellipse cx={cx} cy={base} rx={k * 1.1} ry={k * 0.18} fill="#000" opacity={0.3} />
      <Ellipse cx={cx - k * 0.45} cy={cy} rx={k * 0.55} ry={k * 0.55} fill="#c8601e" />
      <Ellipse cx={cx + k * 0.45} cy={cy} rx={k * 0.55} ry={k * 0.55} fill="#c8601e" />
      <Ellipse cx={cx} cy={cy} rx={k * 0.6} ry={k * 0.6} fill="#e07a2a" />
      <Ellipse cx={cx - k * 0.15} cy={cy - k * 0.15} rx={k * 0.18} ry={k * 0.35} fill="#f09a48" opacity={0.6} />
      <Path d={`M${cx} ${cy - k * 0.55} q ${k * 0.05} ${-k * 0.25} ${k * 0.22} ${-k * 0.32}`} stroke="#4a5a2a" strokeWidth={k * 0.14} strokeLinecap="round" fill="none" />
      {carved && (
        <G>
          <Circle cx={cx} cy={cy} r={k * 1.4} fill="#ffb040" opacity={0.15} />
          <Path d={`M${cx - k * 0.45} ${cy - k * 0.05} l ${k * 0.15} ${-k * 0.25} l ${k * 0.15} ${k * 0.25} Z M${cx + k * 0.15} ${cy - k * 0.05} l ${k * 0.15} ${-k * 0.25} l ${k * 0.15} ${k * 0.25} Z`} fill="#ffd860" />
          <Path d={`M${cx - k * 0.45} ${cy + k * 0.15} q ${k * 0.45} ${k * 0.35} ${k * 0.9} 0 l ${-k * 0.15} ${k * 0.08} l ${-k * 0.1} ${-k * 0.06} l ${-k * 0.12} ${k * 0.08} l ${-k * 0.12} ${-k * 0.08} l ${-k * 0.12} ${k * 0.08} Z`} fill="#ffd860" />
        </G>
      )}
    </G>
  );
}

/** Harvest night: a great amber moon over stubble fields, haystacks and corn shocks, an old tree
 *  with an owl in it, a scarecrow, a rail fence and pumpkins, one of them carved and glowing. */
export function harvestNight(x: number, y: number, w: number, h: number, id: (n: string) => string): View {
  const s = w / 160;
  const X = (f: number) => x + w * f;
  const Y = (f: number) => y + h * f;
  const m = SKY.harvest.shine;
  const dark = '#1a0e1c';
  const limbs: ReactNode[] = [];
  const rb = rng(17);
  branch(X(0.18), Y(0.86), Math.PI / 2 + 0.08, h * 0.2, 5 * s, 5, rb, dark, limbs);
  return {
    defs: [
      vgrad(id('wvSky'), [[0, '#160c2c'], [0.4, '#4e1c4c'], [0.68, '#b44a3a'], [0.85, '#ec9a4a']]),
      glow(id('wvMoon'), '#ffb860', 0.8),
      <RadialGradient key="md" id={id('wvMoonDisc')} cx="45%" cy="40%" r="60%">
        <Stop offset="0" stopColor="#ffe8a8" />
        <Stop offset="0.7" stopColor="#f6b452" />
        <Stop offset="1" stopColor="#e08a34" />
      </RadialGradient>,
      vgrad(id('wvField'), [[0, '#3a1a2a'], [1, '#1e0e18']]),
    ],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        {stars(x, y, w, h * 0.3, 30, 13)}
        <Circle cx={X(m.fx)} cy={Y(m.fy)} r={w * 0.55} fill={`url(#${id('wvMoon')})`} />
        <Circle cx={X(m.fx)} cy={Y(m.fy)} r={w * m.r} fill={`url(#${id('wvMoonDisc')})`} />
        <Ellipse cx={X(m.fx - 0.06)} cy={Y(m.fy - 0.05)} rx={w * 0.06} ry={w * 0.045} fill="#d88a3a" opacity={0.45} />
        <Ellipse cx={X(m.fx + 0.07)} cy={Y(m.fy + 0.04)} rx={w * 0.05} ry={w * 0.07} fill="#d88a3a" opacity={0.4} />
        <Ellipse cx={X(m.fx - 0.02)} cy={Y(m.fy + 0.1)} rx={w * 0.04} ry={w * 0.025} fill="#d88a3a" opacity={0.35} />
        {/* wisps of cloud drifting over the moon */}
        <Ellipse cx={X(0.5)} cy={Y(0.36)} rx={w * 0.3} ry={h * 0.012} fill="#4a1c3c" opacity={0.6} />
        <Ellipse cx={X(0.7)} cy={Y(0.47)} rx={w * 0.22} ry={h * 0.01} fill="#4a1c3c" opacity={0.5} />
        <Ellipse cx={X(0.52)} cy={Y(0.37)} rx={w * 0.26} ry={h * 0.004} fill="#ffb070" opacity={0.5} />
        <Path d={ridge(x, y, w, h, 0.7, [0.02, 0.06, 0.04, 0.07, 0.03])} fill="#5a2438" />
        {treeLine(x, w, (fx) => Y(0.68 - Math.sin(fx * Math.PI * 1.3) * 0.03), h * 0.035, '#3a1428', 22, 31)}
        <Path d={ridge(x, y, w, h, 0.78, [0.03, 0.05, 0.02, 0.05])} fill={`url(#${id('wvField')})`} />
        {Array.from({ length: 12 }, (_, i) => (
          <Path key={i} d={`M${X(0.5)} ${Y(0.76)} L${X(-0.6 + i * 0.2)} ${Y(1)}`} stroke="#5a2a32" strokeWidth={0.8 * s} opacity={0.5} />
        ))}
        {/* haystacks and corn shocks, rimmed with moonlight */}
        {[[0.66, 0.79, 1], [0.84, 0.8, 0.75]].map(([fx, fy, k], i) => (
          <G key={i}>
            <Path d={`M${X(fx) - 14 * s * k} ${Y(fy)} Q ${X(fx) - 13 * s * k} ${Y(fy) - 16 * s * k} ${X(fx)} ${Y(fy) - 17 * s * k} Q ${X(fx) + 13 * s * k} ${Y(fy) - 16 * s * k} ${X(fx) + 14 * s * k} ${Y(fy)} Z`} fill="#4a2420" />
            <Path d={`M${X(fx) - 13 * s * k} ${Y(fy) - 4 * s * k} Q ${X(fx) - 11 * s * k} ${Y(fy) - 15 * s * k} ${X(fx)} ${Y(fy) - 17 * s * k}`} stroke="#d88a4a" strokeWidth={1.2 * s} fill="none" opacity={0.7} />
            {[-8, -3, 2, 7].map((d) => (
              <Path key={d} d={`M${X(fx) + d * s * k} ${Y(fy)} q ${1 * s} ${-6 * s * k} ${2 * s} ${-10 * s * k}`} stroke="#6a3428" strokeWidth={0.6 * s} fill="none" />
            ))}
          </G>
        ))}
        {[0.42, 0.52].map((fx, i) => (
          <G key={i}>
            <Path d={`M${X(fx) - 6 * s} ${Y(0.8)} L${X(fx)} ${Y(0.8) - 18 * s} L${X(fx) + 6 * s} ${Y(0.8)} Z`} fill="#3a1c1c" />
            {[-4, -2, 0, 2, 4].map((d) => (
              <Path key={d} d={`M${X(fx)} ${Y(0.8) - 18 * s} L${X(fx) + d * s * 1.5} ${Y(0.8)}`} stroke="#7a3e2a" strokeWidth={0.5 * s} />
            ))}
            <Path d={`M${X(fx) - 3 * s} ${Y(0.8) - 9 * s} L${X(fx) + 3 * s} ${Y(0.8) - 9 * s}`} stroke="#c87a3a" strokeWidth={0.8 * s} />
          </G>
        ))}
        {/* the scarecrow */}
        {(() => {
          const sx = X(0.76);
          const sb = Y(0.86);
          return (
            <G>
              <Path d={`M${sx} ${sb} L${sx} ${sb - 30 * s} M${sx - 13 * s} ${sb - 22 * s} L${sx + 13 * s} ${sb - 22 * s}`} stroke={dark} strokeWidth={1.6 * s} />
              <Path d={`M${sx - 12 * s} ${sb - 23 * s} L${sx - 6 * s} ${sb - 25 * s} L${sx + 6 * s} ${sb - 25 * s} L${sx + 12 * s} ${sb - 23 * s} L${sx + 9 * s} ${sb - 19 * s} L${sx + 5 * s} ${sb - 21 * s} L${sx + 6 * s} ${sb - 10 * s} L${sx + 2 * s} ${sb - 12 * s} L${sx} ${sb - 9 * s} L${sx - 3 * s} ${sb - 12 * s} L${sx - 6 * s} ${sb - 10 * s} L${sx - 5 * s} ${sb - 21 * s} L${sx - 9 * s} ${sb - 19 * s} Z`} fill={dark} />
              <Circle cx={sx} cy={sb - 29 * s} r={3.5 * s} fill={dark} />
              <Path d={`M${sx - 7 * s} ${sb - 31 * s} L${sx + 7 * s} ${sb - 31 * s} L${sx + 3 * s} ${sb - 32 * s} L${sx + 1 * s} ${sb - 38 * s} L${sx - 3 * s} ${sb - 32 * s} Z`} fill={dark} />
            </G>
          );
        })()}
        {/* the old tree, an owl on its bough */}
        {limbs}
        <Path d={`M${X(0.18) - 6 * s} ${Y(0.87)} Q ${X(0.18) - 2 * s} ${Y(0.8)} ${X(0.18)} ${Y(0.76)} Q ${X(0.18) + 3 * s} ${Y(0.8)} ${X(0.18) + 7 * s} ${Y(0.87)} Z`} fill={dark} />
        {(() => {
          const ox = X(0.27);
          const oy = Y(0.62);
          return (
            <G>
              <Ellipse cx={ox} cy={oy} rx={4 * s} ry={5.5 * s} fill={dark} />
              <Path d={`M${ox - 4 * s} ${oy - 4 * s} l ${1 * s} ${-4 * s} l ${2 * s} ${3 * s} Z M${ox + 4 * s} ${oy - 4 * s} l ${-1 * s} ${-4 * s} l ${-2 * s} ${3 * s} Z`} fill={dark} />
              <Circle cx={ox - 1.6 * s} cy={oy - 2 * s} r={1.1 * s} fill="#ffd040" />
              <Circle cx={ox + 1.6 * s} cy={oy - 2 * s} r={1.1 * s} fill="#ffd040" />
            </G>
          );
        })()}
        {/* the rail fence */}
        {Array.from({ length: 5 }, (_, i) => (
          <Rect key={i} x={X(0.36 + i * 0.13)} y={Y(0.84 + i * 0.008)} width={2 * s} height={h * 0.08} fill={dark} transform={`rotate(${(i % 2 ? 4 : -3)} ${X(0.36 + i * 0.13)} ${Y(0.88)})`} />
        ))}
        <Path d={`M${X(0.34)} ${Y(0.86)} L${X(1)} ${Y(0.9)} M${X(0.34)} ${Y(0.895)} L${X(1)} ${Y(0.935)}`} stroke={dark} strokeWidth={1.4 * s} />
        <Path d={ridge(x, y, w, h, 0.92, [0.02, 0.04, 0.01, 0.03])} fill={dark} />
        {pumpkin(X(0.42), Y(0.96), 7 * s, 'p1')}
        {pumpkin(X(0.56), Y(0.95), 9 * s, 'p2', true)}
        {pumpkin(X(0.7), Y(0.97), 6 * s, 'p3')}
        {pumpkin(X(0.82), Y(0.96), 5 * s, 'p4')}
      </G>
    ),
  };
}

/** A cherry tree in full bloom: a dark crooked trunk under heaped clouds of blossom. */
function cherry(tx: number, base: number, k: number, key: string | number, lean = 0) {
  const r = rng(Math.round(tx * 7 + base));
  const top = base - k * 1.2;
  const crown: ReactNode[] = [];
  const pinks = ['#f6a8c4', '#f9bfd4', '#fcd6e2', '#ee90b0', '#fde8ee'];
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI;
    const d = r();
    const px = tx + lean * k * 0.4 + Math.cos(a) * k * 0.9 * d * 1.2;
    const py = top - Math.sin(a) * k * 0.5 * d;
    crown.push(<Circle key={i} cx={px} cy={py} r={k * (0.18 + r() * 0.16)} fill={pinks[i % 5]} opacity={0.92} />);
  }
  return (
    <G key={key}>
      <Path d={`M${tx - k * 0.08} ${base} Q ${tx - k * 0.02} ${base - k * 0.6} ${tx + lean * k * 0.4} ${top} M${tx} ${base - k * 0.6} Q ${tx + k * 0.3} ${base - k * 0.8} ${tx + k * 0.55} ${top + k * 0.1} M${tx - k * 0.04} ${base - k * 0.45} Q ${tx - k * 0.4} ${base - k * 0.7} ${tx - k * 0.6} ${top + k * 0.15}`} stroke="#4a2a26" strokeWidth={k * 0.09} strokeLinecap="round" fill="none" />
      <Ellipse cx={tx + lean * k * 0.4} cy={top + k * 0.05} rx={k * 1.05} ry={k * 0.4} fill="#d87a9e" opacity={0.6} />
      {crown}
    </G>
  );
}

/** Spring: a snow-capped volcano over a mirror-still lake, a vermilion gate standing in the water,
 *  cherry trees in bloom on the shore, a rowing boat and petals drifting on the surface. */
export function blossomLake(x: number, y: number, w: number, h: number, id: (n: string) => string): View {
  const s = w / 200;
  const r = rng(23);
  const X = (f: number) => x + w * f;
  const Y = (f: number) => y + h * f;
  const sun = SKY.blossom.shine;
  const shore = Y(0.64);
  const peak = (flip: boolean) => {
    const f = (v: number) => (flip ? shore + (shore - Y(v)) * 0.9 : Y(v));
    return `M${X(0.02)} ${f(0.64)} Q ${X(0.28)} ${f(0.56)} ${X(0.42)} ${f(0.28)} L${X(0.46)} ${f(0.24)} L${X(0.54)} ${f(0.24)} L${X(0.58)} ${f(0.28)} Q ${X(0.72)} ${f(0.56)} ${X(0.98)} ${f(0.64)} Z`;
  };
  const cap = (flip: boolean) => {
    const f = (v: number) => (flip ? shore + (shore - Y(v)) * 0.9 : Y(v));
    return `M${X(0.4)} ${f(0.31)} L${X(0.46)} ${f(0.24)} L${X(0.54)} ${f(0.24)} L${X(0.6)} ${f(0.31)} L${X(0.57)} ${f(0.33)} L${X(0.55)} ${f(0.3)} L${X(0.53)} ${f(0.36)} L${X(0.5)} ${f(0.31)} L${X(0.47)} ${f(0.37)} L${X(0.45)} ${f(0.31)} L${X(0.43)} ${f(0.34)} Z`;
  };
  return {
    defs: [
      vgrad(id('wvSky'), [[0, '#6aa8e0'], [0.35, '#b4d4f0'], [0.55, '#f6dce8'], [0.64, '#fff0ea']]),
      glow(id('wvSun'), '#fffbe0', 0.9),
      vgrad(id('wvLake'), [[0, '#d8e4f4'], [0.3, '#9ec0e0'], [1, '#5a8ab8']]),
      vgrad(id('wvMount'), [[0, '#7a86b8'], [1, '#a4a4cc']]),
      veil(id('wvMist'), '#ffffff', 0.55),
    ],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        <Circle cx={X(sun.fx)} cy={Y(sun.fy)} r={w * 0.3} fill={`url(#${id('wvSun')})`} />
        <Circle cx={X(sun.fx)} cy={Y(sun.fy)} r={w * sun.r} fill="#fffdf0" />
        {cloud(X(0.2), Y(0.18), w * 0.09, '#ffffff', '#d8d4e8', 'c1', 0.9)}
        {cloud(X(0.62), Y(0.1), w * 0.06, '#ffffff', '#dcd8ec', 'c2', 0.8)}
        {/* the mountain, shadowed on its right flank, snow streaking down from the crater */}
        <Path d={peak(false)} fill={`url(#${id('wvMount')})`} />
        <Path d={`M${X(0.54)} ${Y(0.24)} L${X(0.58)} ${Y(0.28)} Q ${X(0.72)} ${Y(0.56)} ${X(0.98)} ${Y(0.64)} L${X(0.6)} ${Y(0.64)} Q ${X(0.56)} ${Y(0.4)} ${X(0.54)} ${Y(0.24)} Z`} fill="#5a6494" opacity={0.35} />
        <Path d={cap(false)} fill="#ffffff" />
        {[0.44, 0.48, 0.52, 0.56].map((fx, i) => (
          <Path key={i} d={`M${X(fx)} ${Y(0.32)} l ${(fx - 0.5) * w * 0.06} ${h * (0.05 + (i % 2) * 0.03)}`} stroke="#ffffff" strokeWidth={1.2 * s} strokeLinecap="round" opacity={0.8} />
        ))}
        <Rect x={x} y={Y(0.46)} width={w} height={h * 0.1} fill={`url(#${id('wvMist')})`} />
        {/* the far shore, a band of woods */}
        <Path d={ridge(x, y, w, h, 0.645, [0.01, 0.025, 0.015, 0.03, 0.01])} fill="#6a8a70" />
        {Array.from({ length: 34 }, (_, i) => (
          <Circle key={i} cx={X(i / 33)} cy={Y(0.625 + (r() - 0.5) * 0.01)} r={(2 + r() * 2) * s} fill={i % 4 === 0 ? '#e8a8c0' : '#5a7a62'} />
        ))}
        {/* the lake, the mountain upside down in it */}
        <Rect x={x} y={shore} width={w} height={Y(1) - shore} fill={`url(#${id('wvLake')})`} />
        <Path d={peak(true)} fill="#8a96c4" opacity={0.3} />
        <Path d={cap(true)} fill="#ffffff" opacity={0.22} />
        {Array.from({ length: 16 }, (_, i) => {
          const ly = shore + (Y(1) - shore) * (0.1 + r() * 0.9);
          const lx = X(r());
          return <Path key={i} d={`M${lx} ${ly} l ${w * (0.04 + r() * 0.08)} 0`} stroke="#ffffff" strokeWidth={0.7 * s} opacity={0.5} />;
        })}
        {/* the gate in the water, and its reflection */}
        {[false, true].map((flip) => {
          const gx = X(0.3);
          const gb = Y(0.82);
          const g = (v: number) => (flip ? gb + v * 0.8 : gb - v);
          const red = '#c8382a';
          return (
            <G key={String(flip)} opacity={flip ? 0.35 : 1}>
              <Rect x={gx - 12 * s} y={Math.min(g(0), g(26 * s))} width={2.4 * s} height={26 * s * (flip ? 0.8 : 1)} fill={red} />
              <Rect x={gx + 10 * s} y={Math.min(g(0), g(26 * s))} width={2.4 * s} height={26 * s * (flip ? 0.8 : 1)} fill={red} />
              <Rect x={gx - 15 * s} y={g(flip ? 20 * s : 22 * s)} width={30 * s} height={2 * s} fill={red} />
              <Path d={`M${gx - 19 * s} ${g(27 * s)} Q ${gx} ${g(25 * s)} ${gx + 19 * s} ${g(27 * s)} L${gx + 17 * s} ${g(29.5 * s)} Q ${gx} ${g(28 * s)} ${gx - 17 * s} ${g(29.5 * s)} Z`} fill="#2a1a1a" />
            </G>
          );
        })}
        <Path d={`M${X(0.3) - 16 * s} ${Y(0.82)} l ${32 * s} 0`} stroke="#ffffff" strokeWidth={0.8 * s} opacity={0.6} />
        {/* a rowing boat */}
        <Path d={`M${X(0.62) - 10 * s} ${Y(0.86)} L${X(0.62) + 10 * s} ${Y(0.86)} L${X(0.62) + 7 * s} ${Y(0.88)} L${X(0.62) - 8 * s} ${Y(0.88)} Z`} fill="#7a4a30" />
        <Path d={`M${X(0.62) - 4 * s} ${Y(0.86)} l ${-8 * s} ${4 * s}`} stroke="#5a3a28" strokeWidth={0.7 * s} />
        <Path d={`M${X(0.62) - 8 * s} ${Y(0.89)} L${X(0.62) + 7 * s} ${Y(0.89)}`} stroke="#5a4a6a" strokeWidth={1.2 * s} opacity={0.3} />
        {/* petals on the water */}
        {Array.from({ length: 24 }, (_, i) => (
          <Ellipse key={i} cx={X(r())} cy={Y(0.7 + r() * 0.3)} rx={1.3 * s} ry={0.7 * s} fill="#fbc8d8" opacity={0.85} />
        ))}
        {/* the near shore and the blossom trees */}
        <Path d={`M${x} ${Y(0.9)} Q ${X(0.1)} ${Y(0.86)} ${X(0.22)} ${Y(0.94)} L${X(0.22)} ${Y(1)} L${x} ${Y(1)} Z`} fill="#6a8a50" />
        <Path d={`M${X(0.76)} ${Y(0.95)} Q ${X(0.9)} ${Y(0.84)} ${X(1)} ${Y(0.86)} L${X(1)} ${Y(1)} L${X(0.76)} ${Y(1)} Z`} fill="#6a8a50" />
        {cherry(X(0.1), Y(0.92), w * 0.16, 'k1', 0.3)}
        {cherry(X(0.9), Y(0.88), w * 0.14, 'k2', -0.3)}
        {cherry(X(0.8), Y(0.92), w * 0.08, 'k3')}
      </G>
    ),
  };
}
