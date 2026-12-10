// The views through the room's windows, each painted into a box (x, y, w, h). The caller clips
// them to the window's shape. Each returns its gradients (`defs`) and its picture (`body`).
import type { ReactNode } from 'react';
import { Circle, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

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

/** Countryside: patchwork fields, hedgerows, a farmhouse, and the sky for the time of day. */
export function countryside(x: number, y: number, w: number, h: number, id: (n: string) => string, time: 'day' | 'dusk' | 'night' = 'day'): View {
  const night = time === 'night';
  const dusk = time === 'dusk';
  const sky: [number, string][] = night ? [[0, '#0b1232'], [1, '#2c3870']] : dusk ? [[0, '#5a5aa0'], [0.6, '#e8909a'], [1, '#f8c27a']] : [[0, '#5ea8e4'], [1, '#d4ecf8']];
  const tone = (c: string, n: string, d: string) => (night ? n : dusk ? d : c);
  const s = Math.max(0.5, w / 200);
  return {
    defs: [vgrad(id('wvSky'), sky)],
    body: (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('wvSky')})`} />
        {night && stars(x, y, w, h * 0.5, 30, 9)}
        <Circle cx={x + w * 0.78} cy={y + h * 0.22} r={Math.min(w, h) * 0.07} fill={night ? '#f6f0d4' : dusk ? '#ffd27a' : '#fff4c0'} />
        {!night &&
          [[0.2, 0.18, 0.12], [0.5, 0.12, 0.09], [0.36, 0.28, 0.07]].map(([cx, cy, r], i) => (
            <G key={i} opacity={dusk ? 0.7 : 0.95}>
              <Ellipse cx={x + w * cx} cy={y + h * cy} rx={w * r} ry={h * r * 0.35} fill={dusk ? '#f6c8c0' : '#ffffff'} />
              <Circle cx={x + w * (cx - r * 0.3)} cy={y + h * (cy - r * 0.18)} r={w * r * 0.4} fill={dusk ? '#f6c8c0' : '#ffffff'} />
              <Circle cx={x + w * (cx + r * 0.25)} cy={y + h * (cy - r * 0.25)} r={w * r * 0.5} fill={dusk ? '#f6c8c0' : '#ffffff'} />
            </G>
          ))}
        <Path d={ridge(x, y, w, h, 0.58, [0.04, 0.1, 0.06, 0.12, 0.05])} fill={tone('#8fb0c8', '#2a3656', '#9a86b0')} />
        <Path d={ridge(x, y, w, h, 0.68, [0.02, 0.08, 0.04, 0.06, 0.03])} fill={tone('#8cc06a', '#1f3a2c', '#7a8a5a')} />
        {/* patchwork fields with hedgerows between them */}
        <Path d={`M${x} ${y + h * 0.72} Q ${x + w * 0.5} ${y + h * 0.64} ${x + w} ${y + h * 0.7} L${x + w} ${y + h * 0.8} Q ${x + w * 0.5} ${y + h * 0.74} ${x} ${y + h * 0.82} Z`} fill={tone('#e2c86a', '#2a3a26', '#c8a060')} />
        <Path d={`M${x} ${y + h * 0.82} Q ${x + w * 0.5} ${y + h * 0.74} ${x + w} ${y + h * 0.8} L${x + w} ${y + h} L${x} ${y + h} Z`} fill={tone('#6fae4e', '#18301f', '#6a8048')} />
        <Path d={`M${x + w * 0.55} ${y + h} Q ${x + w * 0.5} ${y + h * 0.86} ${x + w * 0.62} ${y + h * 0.76}`} stroke={tone('#e8d4a0', '#4a4a3a', '#d8b888')} strokeWidth={4 * s} fill="none" />
        {[[0.12, 0.7], [0.2, 0.71], [0.86, 0.68], [0.93, 0.69]].map(([fx, fy], i) => (
          <G key={i}>
            <Rect x={x + w * fx - 1.2 * s} y={y + h * fy - 2 * s} width={2.4 * s} height={7 * s} fill="#4a3020" />
            <Circle cx={x + w * fx} cy={y + h * fy - 6 * s} r={7 * s} fill={tone('#3f7a34', '#122218', '#4a5a34')} />
          </G>
        ))}
        {cottage(x + w * 0.66, y + h * 0.74, s * 1.1, tone('#f2ead8', '#5a5048', '#e0c8b0'), tone('#b0402c', '#2a1c20', '#8a3a30'), night || dusk)}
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
