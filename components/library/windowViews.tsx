// The views through the room's windows, each painted into a box (x, y, w, h). The caller clips
// them to the window's shape. Each returns its gradients (`defs`) and its picture (`body`).
import type { ReactNode } from 'react';
import { Circle, ClipPath, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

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

/** A jagged mountain range with snow on its peaks: `peaks` are [x fraction, height fraction] pairs. */
function range(x: number, y: number, w: number, h: number, base: number, peaks: [number, number][], rock: string, snow: string) {
  const pts = peaks.map(([fx, fh]) => [x + w * fx, y + h * (base - fh)] as const);
  const d = `M${x} ${y + h} L${x} ${y + h * base} ${pts.map(([px, py]) => `L${px} ${py}`).join(' ')} L${x + w} ${y + h * base} L${x + w} ${y + h} Z`;
  const caps = pts
    .filter((_, i) => peaks[i][1] > 0.12)
    .map(([px, py], i) => {
      const c = h * 0.05;
      return <Path key={i} d={`M${px} ${py} L${px + c * 1.1} ${py + c} L${px + c * 0.4} ${py + c * 0.8} L${px} ${py + c * 1.2} L${px - c * 0.5} ${py + c * 0.8} L${px - c * 1.1} ${py + c} Z`} fill={snow} />;
    });
  return (
    <G>
      <Path d={d} fill={rock} />
      {caps}
    </G>
  );
}

/** A fir tree standing on (tx, base), `th` tall. */
function fir(tx: number, base: number, th: number, color: string, snow?: string) {
  const tiers = [0, 0.3, 0.55];
  return (
    <G key={`${tx}-${base}`}>
      <Rect x={tx - th * 0.04} y={base - th * 0.12} width={th * 0.08} height={th * 0.12} fill="#2a1c14" />
      {tiers.map((t, i) => {
        const top = base - th + t * th * 0.9;
        const half = th * (0.2 + i * 0.07);
        const bot = base - th * 0.1 - (2 - i) * th * 0.14;
        return (
          <G key={i}>
            <Path d={`M${tx} ${top} L${tx + half} ${bot} L${tx - half} ${bot} Z`} fill={color} />
            {snow && <Path d={`M${tx} ${top} L${tx + half * 0.45} ${top + (bot - top) * 0.45} L${tx - half * 0.45} ${top + (bot - top) * 0.45} Z`} fill={snow} />}
          </G>
        );
      })}
    </G>
  );
}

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

/** A winter night: moon over snowy hills, firs and a cottage with its window lit. */
export function moonlitSnow(x: number, y: number, w: number, h: number, id: (n: string) => string): View {
  const r = rng(11);
  return {
    defs: [vgrad(id('wvSky'), [[0, '#0b1230'], [0.55, '#23306a'], [1, '#5b6fa8']]), vgrad(id('wvSnow'), [[0, '#dfe8f6'], [1, '#9fb2d4']])],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        {stars(x, y, w, h * 0.5, 40, 3)}
        <Circle cx={x + w * 0.7} cy={y + h * 0.2} r={w * 0.2} fill="#fff6d5" opacity={0.08} />
        <Circle cx={x + w * 0.7} cy={y + h * 0.2} r={w * 0.1} fill="#fff6d5" />
        <Circle cx={x + w * 0.67} cy={y + h * 0.18} r={w * 0.018} fill="#e8dfb8" />
        <Circle cx={x + w * 0.73} cy={y + h * 0.23} r={w * 0.025} fill="#e8dfb8" />
        {range(x, y, w, h, 0.66, [[0.08, 0.1], [0.22, 0.24], [0.34, 0.14], [0.5, 0.3], [0.64, 0.16], [0.8, 0.26], [0.94, 0.1]], '#5a6ca4', '#e4ecf8')}
        <Path d={ridge(x, y, w, h, 0.74, [0.04, 0.1, 0.06, 0.12, 0.03])} fill={`url(#${id('wvSnow')})`} />
        {Array.from({ length: 7 }, (_, i) => fir(x + w * (0.05 + i * 0.15 + r() * 0.04), y + h * (0.7 + r() * 0.04), h * (0.1 + r() * 0.05), '#1d3a3a', '#dfe8f6'))}
        <Path d={ridge(x, y, w, h, 0.88, [0.02, 0.06, 0.03, 0.05])} fill="#eef3fb" />
        {cottage(x + w * 0.32, y + h * 0.86, Math.max(0.6, w / 160), '#7a5a46', '#4a3040', true, true)}
        {[0.72, 0.88].map((f) => fir(x + w * f, y + h * 0.9, h * 0.16, '#16302f', '#eef3fb'))}
      </G>
    ),
  };
}

/** A starry night over a castle on a hill, with a little town below, its windows lit. */
export function castleNight(x: number, y: number, w: number, h: number, id: (n: string) => string): View {
  const s = w / 160;
  const cx = x + w * 0.62;
  const hill = y + h * 0.7;
  const stone = '#15102c';
  return {
    defs: [vgrad(id('wvSky'), [[0, '#120d34'], [0.5, '#3a2a78'], [1, '#8a6ab0']])],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        {stars(x, y, w, h * 0.6, 60, 5)}
        <Circle cx={x + w * 0.24} cy={y + h * 0.16} r={w * 0.08} fill="#fff6d5" />
        <Circle cx={x + w * 0.28} cy={y + h * 0.145} r={w * 0.075} fill="#1a1440" />
        <Path d={ridge(x, y, w, h, 0.72, [0.06, 0.14, 0.08, 0.12, 0.04])} fill="#6a58a8" />
        <Path d={ridge(x, y, w, h, 0.78, [0.02, 0.08, 0.12, 0.08, 0.02])} fill="#3c3072" />
        {/* the castle: curtain wall, two towers with pointed roofs and a tall keep */}
        <Rect x={cx - 26 * s} y={hill - 18 * s} width={52 * s} height={22 * s} fill={stone} />
        {Array.from({ length: 7 }, (_, i) => <Rect key={i} x={cx - 26 * s + i * 8 * s} y={hill - 22 * s} width={4.5 * s} height={4 * s} fill={stone} />)}
        {[-30, 24].map((dx) => (
          <G key={dx}>
            <Rect x={cx + dx * s} y={hill - 40 * s} width={9 * s} height={44 * s} fill={stone} />
            <Path d={`M${cx + (dx - 2) * s} ${hill - 40 * s} L${cx + (dx + 4.5) * s} ${hill - 56 * s} L${cx + (dx + 11) * s} ${hill - 40 * s} Z`} fill="#2a1a48" />
            <Rect x={cx + (dx + 3) * s} y={hill - 32 * s} width={3 * s} height={5 * s} fill="#ffd66b" />
          </G>
        ))}
        <Rect x={cx - 8 * s} y={hill - 52 * s} width={16 * s} height={36 * s} fill={stone} />
        <Path d={`M${cx - 10 * s} ${hill - 52 * s} L${cx} ${hill - 74 * s} L${cx + 10 * s} ${hill - 52 * s} Z`} fill="#2a1a48" />
        <Path d={`M${cx} ${hill - 74 * s} L${cx} ${hill - 82 * s} L${cx + 6 * s} ${hill - 79 * s} L${cx} ${hill - 77 * s}`} stroke="#c8a0e0" strokeWidth={0.8 * s} fill="#e04a6a" />
        {[[-4, -44], [2, -44], [-1, -32], [-18, -10], [10, -10]].map(([dx, dy], i) => (
          <Rect key={i} x={cx + dx * s} y={hill + dy * s} width={3 * s} height={4.5 * s} fill="#ffd66b" />
        ))}
        {/* the town at the foot of the hill */}
        <Path d={ridge(x, y, w, h, 0.9, [0.02, 0.05, 0.03, 0.04])} fill="#1a1436" />
        {Array.from({ length: 6 }, (_, i) => {
          const hx = x + w * (0.04 + i * 0.16);
          const hb = y + h * 0.92;
          const hw = 16 * s;
          return (
            <G key={i}>
              <Rect x={hx} y={hb - 12 * s} width={hw} height={14 * s} fill="#1a1436" />
              <Path d={`M${hx - 2 * s} ${hb - 12 * s} L${hx + hw / 2} ${hb - 22 * s} L${hx + hw + 2 * s} ${hb - 12 * s} Z`} fill="#1a1436" />
              <Rect x={hx + 4 * s} y={hb - 8 * s} width={3 * s} height={3.5 * s} fill="#ffcf5a" />
              {i % 2 === 0 && <Rect x={hx + 10 * s} y={hb - 8 * s} width={3 * s} height={3.5 * s} fill="#ffcf5a" />}
            </G>
          );
        })}
      </G>
    ),
  };
}

/** Dusk behind layered blue mountains, with mist drifting low. The firs are drawn over this. */
export function forestDusk(x: number, y: number, w: number, h: number, id: (n: string) => string): View {
  return {
    defs: [vgrad(id('wvSky'), [[0, '#3b4a86'], [0.45, '#c07aa0'], [0.75, '#f4b07a'], [1, '#fbd9a0']])],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        {stars(x, y, w, h * 0.25, 10, 7)}
        <Circle cx={x + w * 0.5} cy={y + h * 0.56} r={w * 0.12} fill="#ffe3a8" opacity={0.95} />
        <Circle cx={x + w * 0.5} cy={y + h * 0.56} r={w * 0.22} fill="#ffe3a8" opacity={0.18} />
        <Path d={`M${x} ${y + h * 0.6} L${x + w * 0.18} ${y + h * 0.4} L${x + w * 0.3} ${y + h * 0.5} L${x + w * 0.46} ${y + h * 0.33} L${x + w * 0.62} ${y + h * 0.48} L${x + w * 0.78} ${y + h * 0.36} L${x + w} ${y + h * 0.55} L${x + w} ${y + h} L${x} ${y + h} Z`} fill="#7a6a9e" />
        <Path d={`M${x + w * 0.42} ${y + h * 0.36} L${x + w * 0.46} ${y + h * 0.33} L${x + w * 0.51} ${y + h * 0.38} L${x + w * 0.48} ${y + h * 0.37} L${x + w * 0.46} ${y + h * 0.39} Z M${x + w * 0.75} ${y + h * 0.38} L${x + w * 0.78} ${y + h * 0.36} L${x + w * 0.82} ${y + h * 0.39} Z`} fill="#f6eef6" opacity={0.85} />
        <Path d={ridge(x, y, w, h, 0.66, [0.06, 0.12, 0.04, 0.1, 0.05])} fill="#4e5a86" />
        <Rect x={x} y={y + h * 0.6} width={w} height={h * 0.08} fill="#fbe0c0" opacity={0.25} />
        <Path d={ridge(x, y, w, h, 0.82, [0.02, 0.05, 0.03, 0.04])} fill="#2c4a3a" />
      </G>
    ),
  };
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
function tree(tx: number, base: number, r: number, dark: string, mid: string, light: string, key: string | number) {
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

/** Harvest night: a huge moon over the hills, a bare tree, a fence and pumpkins. */
export function harvestNight(x: number, y: number, w: number, h: number, id: (n: string) => string): View {
  const dark = '#1a0e1c';
  const s = w / 160;
  return {
    defs: [vgrad(id('wvSky'), [[0, '#2a1640'], [0.5, '#7a2e5a'], [1, '#e8843a']])],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        {stars(x, y, w, h * 0.3, 14, 13)}
        <Circle cx={x + w * 0.58} cy={y + h * 0.42} r={w * 0.32} fill="#f8a848" opacity={0.16} />
        <Circle cx={x + w * 0.58} cy={y + h * 0.42} r={w * 0.22} fill="#f6b452" />
        <Circle cx={x + w * 0.52} cy={y + h * 0.36} r={w * 0.035} fill="#e09a3c" />
        <Circle cx={x + w * 0.65} cy={y + h * 0.47} r={w * 0.05} fill="#e09a3c" />
        <Path d={ridge(x, y, w, h, 0.72, [0.02, 0.07, 0.04, 0.08, 0.03])} fill="#3a1a2e" />
        <Path d={ridge(x, y, w, h, 0.82, [0.03, 0.06, 0.02, 0.05])} fill={dark} />
        {/* a bare tree */}
        <Path
          d={`M${x + w * 0.2} ${y + h * 0.84} L${x + w * 0.22} ${y + h * 0.5} M${x + w * 0.215} ${y + h * 0.6} L${x + w * 0.1} ${y + h * 0.42} M${x + w * 0.218} ${y + h * 0.55} L${x + w * 0.34} ${y + h * 0.4} M${x + w * 0.22} ${y + h * 0.5} L${x + w * 0.18} ${y + h * 0.34} M${x + w * 0.29} ${y + h * 0.46} L${x + w * 0.33} ${y + h * 0.33} M${x + w * 0.14} ${y + h * 0.48} L${x + w * 0.07} ${y + h * 0.47}`}
          stroke={dark}
          strokeWidth={3 * s}
          strokeLinecap="round"
          fill="none"
        />
        {/* a fence along the field */}
        <Path d={`M${x + w * 0.4} ${y + h * 0.8} L${x + w} ${y + h * 0.78}`} stroke={dark} strokeWidth={1.6 * s} />
        {Array.from({ length: 6 }, (_, i) => <Rect key={i} x={x + w * (0.42 + i * 0.11)} y={y + h * 0.76} width={2 * s} height={h * 0.07} fill={dark} />)}
        {[[0.45, 1], [0.6, 1.3], [0.78, 0.9]].map(([f, k], i) => (
          <G key={i}>
            <Ellipse cx={x + w * f} cy={y + h * 0.9} rx={7 * s * k} ry={5 * s * k} fill="#d8742a" />
            <Ellipse cx={x + w * f} cy={y + h * 0.9} rx={3 * s * k} ry={5 * s * k} fill="#e8883a" />
            <Rect x={x + w * f - 0.8 * s} y={y + h * 0.9 - 7 * s * k} width={1.6 * s} height={3 * s} fill="#3a5a2a" />
          </G>
        ))}
      </G>
    ),
  };
}

/** Spring: a snow-capped mountain over a still lake, blossom trees on the shore. */
export function blossomLake(x: number, y: number, w: number, h: number, id: (n: string) => string): View {
  const peakX = x + w * 0.5;
  return {
    defs: [vgrad(id('wvSky'), [[0, '#9ec8ec'], [0.6, '#fde4ec'], [1, '#fff3e8']]), vgrad(id('wvLake'), [[0, '#a8cfe8'], [1, '#6a9ec8']])],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        <Ellipse cx={x + w * 0.25} cy={y + h * 0.2} rx={w * 0.14} ry={h * 0.035} fill="#fff" opacity={0.85} />
        <Path d={`M${x} ${y + h * 0.62} L${peakX} ${y + h * 0.22} L${x + w} ${y + h * 0.62} Z`} fill="#8a98c0" />
        <Path d={`M${peakX - w * 0.12} ${y + h * 0.315} L${peakX} ${y + h * 0.22} L${peakX + w * 0.12} ${y + h * 0.315} L${peakX + w * 0.06} ${y + h * 0.3} L${peakX + w * 0.02} ${y + h * 0.33} L${peakX - w * 0.04} ${y + h * 0.3} Z`} fill="#ffffff" />
        <Path d={ridge(x, y, w, h, 0.64, [0.02, 0.06, 0.03, 0.05, 0.02])} fill="#7aa86a" />
        <Rect x={x} y={y + h * 0.64} width={w} height={h * 0.36} fill={`url(#${id('wvLake')})`} />
        <Path d={`M${x} ${y + h * 0.64} L${peakX} ${y + h * 0.95} L${x + w} ${y + h * 0.64} Z`} fill="#8a98c0" opacity={0.3} />
        {[0.72, 0.8, 0.88].map((f) => (
          <Rect key={f} x={x + w * (0.2 + f * 0.2)} y={y + h * f} width={w * 0.18} height={1.2} fill="#ffffff" opacity={0.6} />
        ))}
        {[[0.12, 0.66, 1], [0.24, 0.67, 0.8], [0.86, 0.66, 1.1]].map(([fx, fy, k], i) => (
          <G key={i}>
            <Rect x={x + w * fx - 1.5} y={y + h * fy - h * 0.06 * k} width={3} height={h * 0.07 * k} fill="#5a3226" />
            <Circle cx={x + w * fx} cy={y + h * fy - h * 0.08 * k} r={h * 0.05 * k} fill="#f8b4cc" />
            <Circle cx={x + w * fx - h * 0.03 * k} cy={y + h * fy - h * 0.06 * k} r={h * 0.035 * k} fill="#fbc8d8" />
            <Circle cx={x + w * fx + h * 0.03 * k} cy={y + h * fy - h * 0.065 * k} r={h * 0.035 * k} fill="#f4a0bc" />
          </G>
        ))}
      </G>
    ),
  };
}
