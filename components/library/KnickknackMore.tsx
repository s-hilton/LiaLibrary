// More things to set on the shelves: plants, crystals, little animals and curios. Each is drawn on
// the same 80-unit-tall canvas as the rest of the knick-knacks, standing on the shelf at its foot.
import type { ReactNode } from 'react';
import { Circle, ClipPath, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { shade, type KnickknackKind } from '@/lib/design';

export type MoreKnick = Exclude<KnickknackKind, 'candle' | 'plant' | 'bookend' | 'lantern' | 'teacup' | 'crystal' | 'skull' | 'hourglass'>;

export const MORE_KNICK_WIDTH: Record<MoreKnick, number> = {
  succulent: 34, cactus: 30, trailing_ivy: 42, snake_plant: 30, bonsai: 48, flower_vase: 26, mushrooms: 38,
  amethyst: 40, rose_quartz: 32, quartz_points: 36, selenite: 20, geode: 40, crystal_ball: 36,
  cat: 36, owl: 30, raven: 40, frog: 34, bunny: 30, fox: 44, snail: 36,
  potions: 42, globe: 34, snow_globe: 32, music_box: 40, inkwell: 34, photo: 34, seashell: 36, pumpkin: 38,
  moon_lamp: 34, bust: 34, tarot: 40, perfume: 36, pocket_watch: 34, jar_lights: 28,
};

export const isMoreKnick = (k: KnickknackKind): k is MoreKnick => k in MORE_KNICK_WIDTH;

const BRASS = '#c9a24a';

type Ctx = { w: number; h: number; id: (n: string) => string; accent: string };

/** Gradients the drawings below share; put inside the knick-knack's <Defs>. */
export function moreKnickDefs(id: (n: string) => string) {
  const cyl = (name: string, color: string, sheen = 0.45) => (
    <LinearGradient id={id(name)} x1="0" y1="0" x2="1" y2="0">
      <Stop offset="0" stopColor={shade(color, -0.35)} />
      <Stop offset="0.28" stopColor={shade(color, sheen)} />
      <Stop offset="0.5" stopColor={color} />
      <Stop offset="1" stopColor={shade(color, -0.45)} />
    </LinearGradient>
  );
  const ball = (name: string, light: string, mid: string, dark: string) => (
    <RadialGradient id={id(name)} cx="36%" cy="32%" r="72%">
      <Stop offset="0" stopColor={light} />
      <Stop offset="0.55" stopColor={mid} />
      <Stop offset="1" stopColor={dark} />
    </RadialGradient>
  );
  return (
    <>
      {cyl('terracotta', '#b5583a', 0.35)}
      {cyl('ceramic', '#efe9df', 0.2)}
      {cyl('mBrass', BRASS, 0.6)}
      {cyl('mWood', '#7a5232', 0.4)}
      {cyl('jar', '#dcebee', 0.5)}
      {ball('marble', '#ffffff', '#e8e4dc', '#a8a196')}
      {ball('crystalBall', '#ffffff', '#c8d8f0', '#6a7aa8')}
      {ball('moonGlow', '#fffbe8', '#f2e6b8', '#c8b47a')}
      {ball('pumpkin', '#ffb45a', '#e87a1e', '#a8480c')}
      {ball('catFur', '#4a4448', '#25222a', '#0e0c10')}
      {ball('raven', '#3a3a4a', '#1a1a22', '#08080c')}
      {ball('frogSkin', '#a8dc6a', '#5aa83a', '#2e6a22')}
      {ball('foxFur', '#f2a050', '#d8682a', '#8a3a14')}
      {ball('rose', '#fde0e4', '#f2b6c0', '#c8788a')}
      {ball('geodeIn', '#d8c8ff', '#7a4ac8', '#2a1458')}
      {/* the inside of the jar of lights (28 wide), so its wire stays inside the glass */}
      <ClipPath id={id('jarClip')}>
        <Rect x={4} y={45} width={20} height={33} rx={3} />
      </ClipPath>
      <RadialGradient id={id('nebula')} cx="55%" cy="55%" r="50%">
        <Stop offset="0" stopColor="#ffffff" stopOpacity={0.9} />
        <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
      </RadialGradient>
    </>
  );
}

/** A small pot standing on the shelf, `top` units up from it. */
const pot = (cx: number, h: number, wTop: number, top: number, fill: string, accent?: string) => (
  <G>
    <Path d={`M${cx - wTop / 2} ${h - top} L${cx + wTop / 2} ${h - top} L${cx + wTop * 0.38} ${h - 1} L${cx - wTop * 0.38} ${h - 1} Z`} fill={fill} />
    {accent && <Path d={`M${cx - wTop / 2} ${h - top} L${cx + wTop / 2} ${h - top} L${cx + wTop * 0.38} ${h - 1} L${cx - wTop * 0.38} ${h - 1} Z`} fill={accent} opacity={0.3} />}
    <Rect x={cx - wTop / 2 - 1.5} y={h - top - 4} width={wTop + 3} height={5} rx={1.5} fill={fill} />
    <Rect x={cx - wTop / 2 - 1.5} y={h - top - 4} width={wTop + 3} height={1} fill="#fff" opacity={0.3} />
  </G>
);

/** A crystal point with a lit face, a mid face and a shadowed face. */
const point = (x: number, base: number, wd: number, ht: number, lean: number, c: { lit: string; mid: string; dark: string }, key?: string | number) => {
  const tipX = x + lean;
  const tipY = base - ht;
  return (
    <G key={key}>
      <Path d={`M${x - wd / 2} ${base} L${x - wd / 2 + lean * 0.8} ${tipY + ht * 0.22} L${tipX} ${tipY} L${x + lean * 0.2} ${base} Z`} fill={c.lit} />
      <Path d={`M${x + lean * 0.2} ${base} L${tipX} ${tipY} L${x + wd / 2 + lean * 0.8} ${tipY + ht * 0.22} L${x + wd / 2} ${base} Z`} fill={c.mid} />
      <Path d={`M${tipX} ${tipY} L${x + wd / 2 + lean * 0.8} ${tipY + ht * 0.22} L${x + wd / 2} ${base} L${x + wd * 0.35} ${base} Z`} fill={c.dark} />
    </G>
  );
};

export function moreKnick(kind: MoreKnick, { w, h, id, accent }: Ctx): ReactNode {
  const cx = w / 2;
  const url = (n: string) => `url(#${id(n)})`;
  const shadow = <Ellipse cx={cx} cy={h - 1} rx={w / 2 - 1} ry={2.2} fill="#000" opacity={0.35} />;

  switch (kind) {
    // ---- plants ----
    case 'succulent': {
      const leaves = [-80, -50, -20, 10, 40, 70, 100, -105, 125, -130];
      return (
        <>
          {shadow}
          {pot(cx, h, 22, 14, url('terracotta'), accent)}
          {leaves.map((a, i) => (
            <G key={i} transform={`rotate(${a} ${cx} ${h - 19})`}>
              <Path d={`M${cx} ${h - 19} Q ${cx - 5} ${h - 27} ${cx} ${h - 34} Q ${cx + 5} ${h - 27} ${cx} ${h - 19} Z`} fill={i % 2 ? '#8fb8a8' : '#a6cbb8'} />
              <Path d={`M${cx - 1} ${h - 33} L${cx} ${h - 35} L${cx + 1} ${h - 33} Z`} fill="#d8788a" />
            </G>
          ))}
          {[0, 72, 144, 216, 288].map((a) => (
            <G key={`c${a}`} transform={`rotate(${a} ${cx} ${h - 22})`}>
              <Path d={`M${cx} ${h - 22} Q ${cx - 3} ${h - 26} ${cx} ${h - 30} Q ${cx + 3} ${h - 26} ${cx} ${h - 22} Z`} fill="#c2ddc8" />
            </G>
          ))}
        </>
      );
    }
    case 'cactus':
      return (
        <>
          {shadow}
          <Path d={`M${cx - 5} ${h - 16} L${cx - 5} ${h - 48} Q ${cx} ${h - 56} ${cx + 5} ${h - 48} L${cx + 5} ${h - 16} Z`} fill="#4f8a4a" />
          <Path d={`M${cx - 5} ${h - 30} L${cx - 10} ${h - 30} Q ${cx - 13} ${h - 30} ${cx - 13} ${h - 34} L${cx - 13} ${h - 42} Q ${cx - 10} ${h - 46} ${cx - 8} ${h - 42} L${cx - 8} ${h - 35} L${cx - 5} ${h - 35} Z`} fill="#5a9a52" />
          <Path d={`M${cx + 5} ${h - 24} L${cx + 9} ${h - 24} L${cx + 9} ${h - 37} Q ${cx + 11} ${h - 41} ${cx + 13} ${h - 37} L${cx + 13} ${h - 22} Q ${cx + 13} ${h - 20} ${cx + 10} ${h - 20} L${cx + 5} ${h - 20} Z`} fill="#4a8244" />
          {[-2.5, 0, 2.5].map((dx) => <Line key={dx} x1={cx + dx} y1={h - 50} x2={cx + dx} y2={h - 17} stroke="#2e5a2c" strokeWidth={0.5} opacity={0.6} />)}
          {[0, 1, 2, 3, 4, 5].map((k) => <Circle key={k} cx={cx + (k % 2 ? 3 : -3)} cy={h - 46 + k * 5} r={0.5} fill="#f2f2e0" />)}
          <Circle cx={cx - 1} cy={h - 53} r={2.4} fill="#f2789a" />
          <Circle cx={cx + 1.6} cy={h - 52} r={2} fill="#f898b4" />
          {pot(cx, h, 18, 12, url('ceramic'))}
          <Rect x={cx - 7} y={h - 9} width={14} height={2} fill={accent} opacity={0.8} />
        </>
      );
    case 'trailing_ivy': {
      const vines = [
        { x: cx - 9, len: 26, sway: -6 },
        { x: cx - 3, len: 34, sway: -2 },
        { x: cx + 5, len: 30, sway: 4 },
        { x: cx + 10, len: 22, sway: 8 },
      ];
      return (
        <>
          {shadow}
          {[-60, -30, 0, 25, 55].map((a, i) => (
            <G key={a} transform={`rotate(${a} ${cx} ${h - 40})`}>
              <Path d={`M${cx} ${h - 40} Q ${cx - 4} ${h - 46} ${cx} ${h - 52} Q ${cx + 4} ${h - 46} ${cx} ${h - 40} Z`} fill={i % 2 ? '#4f8f3c' : '#5fa046'} />
            </G>
          ))}
          {pot(cx, h - 18, 20, 18, url('terracotta'), accent)}
          {/* a little stack it stands on, so the ivy can trail down */}
          <Rect x={cx - 13} y={h - 18} width={26} height={8} rx={1} fill={shade(accent, -0.2)} />
          <Rect x={cx - 12} y={h - 10} width={24} height={9} rx={1} fill="#5a6e86" />
          <Rect x={cx - 11} y={h - 17} width={22} height={6} fill="#f2ead6" opacity={0.8} />
          {vines.map((v, i) => (
            <G key={i}>
              <Path d={`M${v.x} ${h - 40} Q ${v.x + v.sway} ${h - 40 + v.len * 0.5} ${v.x + v.sway * 0.6} ${h - 40 + v.len}`} stroke="#3f7a30" strokeWidth={0.8} fill="none" />
              {Array.from({ length: 5 }, (_, k) => {
                const t = (k + 1) / 5;
                const lx = v.x + v.sway * Math.sin(t * Math.PI * 0.8);
                const ly = h - 40 + v.len * t;
                return (
                  <Path key={k} d={`M${lx} ${ly} l ${k % 2 ? 3 : -3} -1.5 l ${k % 2 ? 1 : -1} 3 l ${k % 2 ? -1.5 : 1.5} 2 Z`} fill={k % 2 ? '#4f8f3c' : '#6aac4e'} />
                );
              })}
            </G>
          ))}
        </>
      );
    }
    case 'snake_plant':
      return (
        <>
          {shadow}
          {[
            [-7, 52, -10], [-2, 66, -3], [3, 60, 5], [8, 46, 12], [0, 40, 0],
          ].map(([dx, ht, lean], i) => (
            <G key={i}>
              <Path d={`M${cx + dx - 3} ${h - 16} Q ${cx + dx - 3 + lean * 0.3} ${h - 16 - ht * 0.6} ${cx + dx + lean} ${h - 16 - ht} Q ${cx + dx + 3 + lean * 0.3} ${h - 16 - ht * 0.6} ${cx + dx + 3} ${h - 16} Z`} fill={i % 2 ? '#2f6a34' : '#3a7a3c'} stroke="#d8c85a" strokeWidth={0.8} />
              {[0.3, 0.5, 0.7].map((t) => <Line key={t} x1={cx + dx - 2 + lean * t} y1={h - 16 - ht * t} x2={cx + dx + 2 + lean * t} y2={h - 16 - ht * t - 1} stroke="#8ab86a" strokeWidth={0.8} opacity={0.6} />)}
            </G>
          ))}
          {pot(cx, h, 22, 15, url('ceramic'))}
        </>
      );
    case 'bonsai':
      return (
        <>
          {shadow}
          <Path d={`M${cx - 2} ${h - 10} Q ${cx - 8} ${h - 20} ${cx - 2} ${h - 26} Q ${cx + 6} ${h - 32} ${cx + 2} ${h - 40}`} stroke="#5a3a24" strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d={`M${cx - 4} ${h - 23} Q ${cx - 12} ${h - 26} ${cx - 16} ${h - 32}`} stroke="#5a3a24" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <Path d={`M${cx + 3} ${h - 30} Q ${cx + 10} ${h - 30} ${cx + 15} ${h - 35}`} stroke="#5a3a24" strokeWidth={2} fill="none" strokeLinecap="round" />
          {[[cx - 14, h - 36, 9, 5], [cx + 14, h - 38, 8, 4.5], [cx + 2, h - 44, 11, 6], [cx - 6, h - 42, 7, 4]].map(([x, y, rx, ry], i) => (
            <G key={i}>
              <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#3f7a34" />
              <Ellipse cx={x - 2} cy={y - 1.5} rx={rx * 0.7} ry={ry * 0.55} fill="#5a9a44" />
            </G>
          ))}
          <Path d={`M4 ${h - 11} L${w - 4} ${h - 11} L${w - 8} ${h - 2} L8 ${h - 2} Z`} fill={shade(accent, -0.15)} />
          <Rect x={2} y={h - 13} width={w - 4} height={3} rx={1} fill={shade(accent, 0.1)} />
          <Ellipse cx={cx - 8} cy={h - 12.5} rx={4} ry={1.2} fill="#7a9a6a" />
        </>
      );
    case 'flower_vase':
      return (
        <>
          {shadow}
          {[[-6, 50, -12], [0, 60, 0], [6, 46, 12]].map(([dx, ht, a], i) => (
            <G key={i}>
              <Path d={`M${cx} ${h - 22} Q ${cx + dx * 0.5} ${h - ht * 0.6} ${cx + dx} ${h - ht}`} stroke="#4a7a34" strokeWidth={1} fill="none" />
              <Path d={`M${cx + dx * 0.4} ${h - ht * 0.6} q ${a > 0 ? 5 : -5} -1 ${a > 0 ? 6 : -6} -5 q ${a > 0 ? -4 : 4} 0 ${a > 0 ? -6 : 6} 5 Z`} fill="#5a9a44" />
              {[0, 1, 2, 3, 4].map((k) => {
                const b = (k / 5) * Math.PI * 2;
                return <Circle key={k} cx={cx + dx + Math.cos(b) * 2.6} cy={h - ht + Math.sin(b) * 2.6} r={2.4} fill={i === 1 ? accent : shade(accent, 0.45)} />;
              })}
              <Circle cx={cx + dx} cy={h - ht} r={1.4} fill="#f6d46a" />
            </G>
          ))}
          <Path d={`M${cx - 3} ${h - 28} L${cx + 3} ${h - 28} L${cx + 3} ${h - 22} Q ${cx + 10} ${h - 16} ${cx + 9} ${h - 7} Q ${cx + 8} ${h - 1} ${cx} ${h - 1} Q ${cx - 8} ${h - 1} ${cx - 9} ${h - 7} Q ${cx - 10} ${h - 16} ${cx - 3} ${h - 22} Z`} fill={url('jar')} opacity={0.85} />
          <Path d={`M${cx - 8} ${h - 10} Q ${cx} ${h - 8} ${cx + 8} ${h - 10} Q ${cx + 8} ${h - 2} ${cx} ${h - 2} Q ${cx - 8} ${h - 2} ${cx - 8} ${h - 10} Z`} fill="#a8d0d8" opacity={0.6} />
          <Path d={`M${cx - 6} ${h - 18} Q ${cx - 7} ${h - 10} ${cx - 4} ${h - 5}`} stroke="#fff" strokeWidth={1.2} opacity={0.7} fill="none" />
        </>
      );
    case 'mushrooms': {
      const cap = (x: number, base: number, r: number, stem: number, key: number) => (
        <G key={key}>
          <Path d={`M${x - r * 0.3} ${base} Q ${x - r * 0.35} ${base - stem * 0.6} ${x - r * 0.22} ${base - stem} L${x + r * 0.22} ${base - stem} Q ${x + r * 0.35} ${base - stem * 0.6} ${x + r * 0.3} ${base} Z`} fill="#f4ecdc" />
          <Path d={`M${x - r} ${base - stem + 1} Q ${x - r} ${base - stem - r * 1.1} ${x} ${base - stem - r * 1.1} Q ${x + r} ${base - stem - r * 1.1} ${x + r} ${base - stem + 1} Z`} fill="#d42e2a" />
          <Path d={`M${x - r * 0.7} ${base - stem - r * 0.5} Q ${x - r * 0.5} ${base - stem - r} ${x} ${base - stem - r * 1}`} stroke="#ff7a6a" strokeWidth={1} opacity={0.6} fill="none" />
          {[[-0.5, -0.4], [0.2, -0.75], [0.55, -0.3], [-0.1, -0.25]].map(([dx, dy], i) => <Circle key={i} cx={x + dx * r} cy={base - stem + dy * r} r={r * 0.14} fill="#fffaf0" />)}
        </G>
      );
      return (
        <>
          {shadow}
          <Path d={`M3 ${h - 1} Q 4 ${h - 8} ${cx} ${h - 8} Q ${w - 4} ${h - 8} ${w - 3} ${h - 1} Z`} fill="#4f7a34" />
          {[4, 9, 15, 22, 28, 33].map((x, i) => <Circle key={i} cx={x} cy={h - 5 - (i % 2) * 2} r={2.2} fill={i % 2 ? '#5f8c3c' : '#3d6227'} />)}
          {cap(cx + 8, h - 5, 7, 12, 1)}
          {cap(cx - 6, h - 5, 10, 18, 2)}
          {cap(cx + 13, h - 3, 4, 6, 3)}
        </>
      );
    }

    // ---- crystals ----
    case 'amethyst': {
      const c = { lit: '#dcc8f4', mid: '#9a72d0', dark: '#5a3890' };
      return (
        <>
          {shadow}
          <Path d={`M3 ${h - 1} Q 2 ${h - 12} 10 ${h - 14} Q ${cx} ${h - 18} ${w - 8} ${h - 13} Q ${w - 2} ${h - 10} ${w - 3} ${h - 1} Z`} fill="#7a7068" />
          <Path d={`M5 ${h - 5} Q 8 ${h - 12} ${cx} ${h - 13} Q ${w - 8} ${h - 12} ${w - 5} ${h - 5}`} stroke="#9a9088" strokeWidth={1} fill="none" />
          {point(cx - 10, h - 9, 8, 22, -5, c, 1)}
          {point(cx + 10, h - 9, 8, 24, 6, c, 2)}
          {point(cx - 2, h - 10, 11, 36, -1, c, 3)}
          {point(cx + 5, h - 9, 7, 18, 3, c, 4)}
          {point(cx - 14, h - 6, 6, 12, -6, c, 5)}
          <Path d={`M${cx - 4} ${h - 40} L${cx - 6} ${h - 28}`} stroke="#fff" strokeWidth={0.8} opacity={0.8} />
        </>
      );
    }
    case 'rose_quartz':
      return (
        <>
          {shadow}
          <Path d={`M${cx - 9} ${h - 1} L${cx + 9} ${h - 1} L${cx + 6} ${h - 6} L${cx - 6} ${h - 6} Z`} fill={url('mBrass')} />
          <Path d={`M${cx} ${h - 8} C ${cx - 18} ${h - 18} ${cx - 14} ${h - 34} ${cx - 6} ${h - 33} C ${cx - 2} ${h - 33} ${cx} ${h - 30} ${cx} ${h - 28} C ${cx} ${h - 30} ${cx + 2} ${h - 33} ${cx + 6} ${h - 33} C ${cx + 14} ${h - 34} ${cx + 18} ${h - 18} ${cx} ${h - 8} Z`} fill={url('rose')} />
          <Path d={`M${cx - 9} ${h - 27} Q ${cx - 10} ${h - 31} ${cx - 6} ${h - 31}`} stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.85} fill="none" />
          <Path d={`M${cx - 4} ${h - 22} L${cx + 3} ${h - 18}`} stroke="#fff" strokeWidth={0.6} opacity={0.5} />
        </>
      );
    case 'quartz_points': {
      const c = { lit: '#ffffff', mid: '#dfe9f0', dark: '#a8b8c8' };
      return (
        <>
          {shadow}
          <Ellipse cx={cx} cy={h - 3} rx={w / 2 - 2} ry={3.5} fill="#8a8580" />
          <G opacity={0.92}>
            {point(cx - 9, h - 3, 9, 28, -7, c, 1)}
            {point(cx + 9, h - 3, 9, 30, 7, c, 2)}
            {point(cx, h - 3, 12, 44, 0, c, 3)}
          </G>
          {[cx - 12, cx + 2, cx + 11].map((x, i) => <Path key={i} d={`M${x} ${h - 8} l 1 -${6 + i * 3}`} stroke="#c8d8e8" strokeWidth={0.6} />)}
          <Circle cx={cx - 2} cy={h - 38} r={1} fill="#fff" />
        </>
      );
    }
    case 'selenite':
      return (
        <>
          {shadow}
          <Path d={`M${cx - 7} ${h - 1} L${cx - 6} ${h - 52} L${cx} ${h - 62} L${cx + 6} ${h - 52} L${cx + 7} ${h - 1} Z`} fill="#f6f4ee" />
          <Path d={`M${cx - 7} ${h - 1} L${cx - 6} ${h - 52} L${cx} ${h - 62} L${cx - 1} ${h - 1} Z`} fill="#ffffff" />
          <Path d={`M${cx + 2} ${h - 1} L${cx + 1} ${h - 58} L${cx + 6} ${h - 52} L${cx + 7} ${h - 1} Z`} fill="#d8d4ca" />
          {[-4.5, -2, 3, 5].map((dx) => <Line key={dx} x1={cx + dx} y1={h - 50} x2={cx + dx * 1.05} y2={h - 2} stroke="#c8c2b6" strokeWidth={0.5} opacity={0.7} />)}
          <Ellipse cx={cx} cy={h - 30} rx={9} ry={30} fill="#fffbe8" opacity={0.18} />
        </>
      );
    case 'geode':
      return (
        <>
          {shadow}
          <Path d={`M${cx} ${h - 38} C ${cx + 22} ${h - 38} ${cx + 21} ${h - 1} ${cx + 14} ${h - 1} L${cx - 14} ${h - 1} C ${cx - 21} ${h - 1} ${cx - 22} ${h - 38} ${cx} ${h - 38} Z`} fill="#8a7462" />
          <Path d={`M${cx} ${h - 34} C ${cx + 17} ${h - 34} ${cx + 17} ${h - 4} ${cx + 11} ${h - 4} L${cx - 11} ${h - 4} C ${cx - 17} ${h - 4} ${cx - 17} ${h - 34} ${cx} ${h - 34} Z`} fill="#f2eef4" />
          <Path d={`M${cx} ${h - 31} C ${cx + 14} ${h - 31} ${cx + 14} ${h - 6} ${cx + 9} ${h - 6} L${cx - 9} ${h - 6} C ${cx - 14} ${h - 6} ${cx - 14} ${h - 31} ${cx} ${h - 31} Z`} fill={url('geodeIn')} />
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * Math.PI * 2;
            return <Path key={i} d={`M${cx + Math.cos(a) * 11} ${h - 18 + Math.sin(a) * 11} l ${-Math.cos(a) * 4} ${-Math.sin(a) * 4} l ${Math.sin(a) * 1.5} ${-Math.cos(a) * 1.5} Z`} fill="#c8b0f4" opacity={0.8} />;
          })}
          {[[-4, -22], [5, -14], [-2, -10], [3, -24]].map(([dx, dy], i) => <Circle key={i} cx={cx + dx} cy={h + dy} r={0.9} fill="#fff" />)}
        </>
      );
    case 'crystal_ball':
      return (
        <>
          {shadow}
          <Path d={`M${cx - 12} ${h - 1} L${cx + 12} ${h - 1} L${cx + 8} ${h - 10} L${cx - 8} ${h - 10} Z`} fill={url('mWood')} />
          {[-1, 1].map((s) => <Path key={s} d={`M${cx + s * 8} ${h - 10} Q ${cx + s * 13} ${h - 14} ${cx + s * 10} ${h - 19}`} stroke={BRASS} strokeWidth={2} fill="none" strokeLinecap="round" />)}
          <Circle cx={cx} cy={h - 27} r={15} fill={url('crystalBall')} opacity={0.95} />
          <Path d={`M${cx - 9} ${h - 22} Q ${cx - 2} ${h - 34} ${cx + 8} ${h - 26} Q ${cx + 2} ${h - 20} ${cx - 9} ${h - 22} Z`} fill={accent} opacity={0.45} />
          <Circle cx={cx + 2} cy={h - 26} r={7} fill={url('nebula')} opacity={0.7} />
          {[[-6, -32], [6, -30], [-1, -20], [9, -22]].map(([dx, dy], i) => <Circle key={i} cx={cx + dx} cy={h + dy} r={0.7} fill="#fff" />)}
          <Ellipse cx={cx - 6} cy={h - 35} rx={4} ry={2.4} fill="#fff" opacity={0.75} transform={`rotate(-35 ${cx - 6} ${h - 35})`} />
        </>
      );

    // ---- animals ----
    case 'cat':
      return (
        <>
          {shadow}
          <Path d={`M${cx + 8} ${h - 3} Q ${w + 2} ${h - 6} ${w - 3} ${h - 20} Q ${w - 6} ${h - 26} ${w - 2} ${h - 30}`} stroke={url('catFur')} strokeWidth={3.4} fill="none" strokeLinecap="round" />
          <Path d={`M${cx - 11} ${h - 1} Q ${cx - 14} ${h - 22} ${cx - 6} ${h - 30} L${cx + 6} ${h - 30} Q ${cx + 13} ${h - 22} ${cx + 11} ${h - 1} Z`} fill={url('catFur')} />
          <Circle cx={cx} cy={h - 34} r={9} fill={url('catFur')} />
          <Path d={`M${cx - 8} ${h - 38} L${cx - 8} ${h - 47} L${cx - 2} ${h - 41} Z M${cx + 8} ${h - 38} L${cx + 8} ${h - 47} L${cx + 2} ${h - 41} Z`} fill="#25222a" />
          <Path d={`M${cx - 6.6} ${h - 40} L${cx - 6.6} ${h - 44.5} L${cx - 3.6} ${h - 41.5} Z`} fill="#d88a9a" opacity={0.6} />
          <Ellipse cx={cx - 3.4} cy={h - 35} rx={2} ry={2.4} fill="#f2d24a" />
          <Ellipse cx={cx + 3.4} cy={h - 35} rx={2} ry={2.4} fill="#f2d24a" />
          <Ellipse cx={cx - 3.4} cy={h - 35} rx={0.6} ry={1.9} fill="#1a1a1a" />
          <Ellipse cx={cx + 3.4} cy={h - 35} rx={0.6} ry={1.9} fill="#1a1a1a" />
          <Path d={`M${cx - 1} ${h - 31.5} L${cx + 1} ${h - 31.5} L${cx} ${h - 30.5} Z`} fill="#d88a9a" />
          <Path d={`M${cx - 4} ${h - 1} L${cx - 4} ${h - 10} M${cx + 4} ${h - 1} L${cx + 4} ${h - 10}`} stroke="#000" strokeWidth={0.6} opacity={0.5} />
          <Rect x={cx - 6} y={h - 26} width={12} height={2} rx={1} fill={accent} />
          <Circle cx={cx} cy={h - 23.5} r={1.4} fill={BRASS} />
        </>
      );
    case 'owl':
      return (
        <>
          {shadow}
          <Rect x={2} y={h - 7} width={w - 4} height={6} rx={3} fill={url('mWood')} />
          <Ellipse cx={4} cy={h - 4} rx={2} ry={3} fill="#c8a478" />
          <Path d={`M${cx - 11} ${h - 7} Q ${cx - 14} ${h - 30} ${cx - 10} ${h - 40} L${cx - 9} ${h - 46} L${cx - 5} ${h - 41} Q ${cx} ${h - 43} ${cx + 5} ${h - 41} L${cx + 9} ${h - 46} L${cx + 10} ${h - 40} Q ${cx + 14} ${h - 30} ${cx + 11} ${h - 7} Z`} fill="#8a6440" />
          <Ellipse cx={cx} cy={h - 19} rx={7} ry={10} fill="#d8b888" />
          {[0, 1, 2].map((r) => [-3, 0, 3].map((dx) => <Path key={`${r}${dx}`} d={`M${cx + dx - 1.4} ${h - 24 + r * 5} q 1.4 1.6 2.8 0`} stroke="#8a6440" strokeWidth={0.7} fill="none" />))}
          {[-5, 5].map((dx) => (
            <G key={dx}>
              <Circle cx={cx + dx} cy={h - 34} r={4.6} fill="#f2e6c8" />
              <Circle cx={cx + dx} cy={h - 34} r={2.8} fill="#f0b22a" />
              <Circle cx={cx + dx} cy={h - 34} r={1.5} fill="#1a1208" />
              <Circle cx={cx + dx - 0.7} cy={h - 34.8} r={0.5} fill="#fff" />
            </G>
          ))}
          <Path d={`M${cx - 1.6} ${h - 31} L${cx + 1.6} ${h - 31} L${cx} ${h - 27.5} Z`} fill="#c8902a" />
          <Path d={`M${cx - 11} ${h - 30} Q ${cx - 15} ${h - 18} ${cx - 9} ${h - 9}`} stroke="#6a4a2c" strokeWidth={2} fill="none" />
          <Path d={`M${cx + 11} ${h - 30} Q ${cx + 15} ${h - 18} ${cx + 9} ${h - 9}`} stroke="#6a4a2c" strokeWidth={2} fill="none" />
          {[-3, 3].map((dx) => <Path key={dx} d={`M${cx + dx - 2} ${h - 7} l 1 -2 l 1 2 l 1 -2 l 1 2`} stroke="#c8902a" strokeWidth={0.8} fill="none" />)}
        </>
      );
    case 'raven':
      return (
        <>
          {shadow}
          <Path d={`M${cx - 4} ${h - 1} L${cx - 3} ${h - 10} M${cx + 2} ${h - 1} L${cx + 2} ${h - 10}`} stroke="#2a2a2a" strokeWidth={1.4} />
          <Path d={`M${cx - 4} ${h - 1} l -3 0 M${cx + 2} ${h - 1} l 3 0`} stroke="#2a2a2a" strokeWidth={1} />
          {/* tail, body, folded wing and head */}
          <Path d={`M${w - 4} ${h - 6} L${cx + 6} ${h - 14} L${cx + 6} ${h - 18} Z`} fill="#14141c" />
          <Path d={`M${cx - 12} ${h - 26} Q ${cx - 12} ${h - 10} ${cx} ${h - 9} Q ${cx + 12} ${h - 10} ${cx + 12} ${h - 18} Q ${cx + 6} ${h - 30} ${cx - 6} ${h - 32} Z`} fill={url('raven')} />
          <Path d={`M${cx - 6} ${h - 26} Q ${cx + 4} ${h - 28} ${cx + 13} ${h - 15} Q ${cx + 2} ${h - 14} ${cx - 4} ${h - 18} Z`} fill="#22222e" />
          <Path d={`M${cx - 2} ${h - 24} Q ${cx + 6} ${h - 24} ${cx + 10} ${h - 17}`} stroke="#5a6a8a" strokeWidth={0.7} opacity={0.7} fill="none" />
          <Circle cx={cx - 9} cy={h - 32} r={6.5} fill={url('raven')} />
          <Path d={`M${cx - 14} ${h - 34} L${cx - 22} ${h - 31} L${cx - 14} ${h - 29.5} Z`} fill="#2a2a32" />
          <Circle cx={cx - 10} cy={h - 33.5} r={1.3} fill="#e8c86a" />
          <Circle cx={cx - 10} cy={h - 33.5} r={0.6} fill="#000" />
          <Path d={`M${cx - 12} ${h - 37} Q ${cx - 8} ${h - 39} ${cx - 5} ${h - 36}`} stroke="#4a5a7a" strokeWidth={0.6} fill="none" />
        </>
      );
    case 'frog':
      return (
        <>
          {shadow}
          <Ellipse cx={cx} cy={h - 9} rx={13} ry={8} fill={url('frogSkin')} />
          <Ellipse cx={cx} cy={h - 7} rx={8} ry={5} fill="#d8eaa8" />
          {[-1, 1].map((s) => (
            <G key={s}>
              <Ellipse cx={cx + s * 12} cy={h - 4} rx={6} ry={3.2} fill="#5aa83a" />
              <Path d={`M${cx + s * 6} ${h - 1} l ${s * 2} -3 l ${s * 2} 3`} stroke="#3a7a2a" strokeWidth={1.2} fill="#5aa83a" />
              <Circle cx={cx + s * 6} cy={h - 18} r={4.4} fill={url('frogSkin')} />
              <Circle cx={cx + s * 6} cy={h - 18.5} r={2.8} fill="#f8f4e0" />
              <Circle cx={cx + s * 6.4} cy={h - 18.5} r={1.5} fill="#1a1a1a" />
            </G>
          ))}
          <Path d={`M${cx - 5} ${h - 12} Q ${cx} ${h - 9} ${cx + 5} ${h - 12}`} stroke="#2e6a22" strokeWidth={0.8} fill="none" />
          {/* a tiny crown */}
          <Path d={`M${cx - 4} ${h - 20} L${cx - 4} ${h - 25} L${cx - 2} ${h - 22.5} L${cx} ${h - 26} L${cx + 2} ${h - 22.5} L${cx + 4} ${h - 25} L${cx + 4} ${h - 20} Z`} fill="#f2c84a" stroke="#a8801a" strokeWidth={0.5} />
          <Circle cx={cx} cy={h - 21.5} r={0.9} fill={accent} />
        </>
      );
    case 'bunny':
      return (
        <>
          {shadow}
          <Ellipse cx={cx + 2} cy={h - 11} rx={11} ry={10} fill="#f6f0e6" />
          <Circle cx={cx + 12} cy={h - 11} r={3.4} fill="#ffffff" />
          <Circle cx={cx - 5} cy={h - 23} r={7.5} fill="#f6f0e6" />
          {[[-8, -1], [-3, 2]].map(([dx, tilt], i) => (
            <G key={i} transform={`rotate(${-12 + tilt * 8} ${cx + dx} ${h - 28})`}>
              <Ellipse cx={cx + dx} cy={h - 38} rx={2.8} ry={10} fill="#f6f0e6" />
              <Ellipse cx={cx + dx} cy={h - 37} rx={1.4} ry={7} fill="#f2c0c8" />
            </G>
          ))}
          <Circle cx={cx - 8} cy={h - 24} r={1.2} fill="#2a1a1a" />
          <Circle cx={cx - 11.6} cy={h - 21} r={1} fill="#e898a8" />
          <Ellipse cx={cx - 2} cy={h - 2} rx={4} ry={2} fill="#ece4d6" />
          <Ellipse cx={cx + 6} cy={h - 18} rx={6} ry={3} fill="#fff" opacity={0.6} />
          <Path d={`M${cx - 6} ${h - 16} q 3 3 7 1`} stroke={accent} strokeWidth={1.6} fill="none" />
        </>
      );
    case 'fox':
      return (
        <>
          {shadow}
          {/* curled up asleep, the brush of its tail wrapped round its nose */}
          <Ellipse cx={cx + 2} cy={h - 10} rx={18} ry={9.5} fill={url('foxFur')} />
          <Path d={`M${cx + 18} ${h - 8} Q ${cx + 10} ${h + 1} ${cx - 12} ${h - 2} Q ${cx - 20} ${h - 4} ${cx - 17} ${h - 9}`} stroke="#e07a32" strokeWidth={7} fill="none" strokeLinecap="round" />
          <Path d={`M${cx - 12} ${h - 2.5} Q ${cx - 20} ${h - 4} ${cx - 17} ${h - 9}`} stroke="#fbf4ea" strokeWidth={7} fill="none" strokeLinecap="round" />
          <Ellipse cx={cx - 8} cy={h - 13} rx={8} ry={6} fill={url('foxFur')} />
          <Path d={`M${cx - 14} ${h - 13} Q ${cx - 18} ${h - 10} ${cx - 15} ${h - 8} L${cx - 10} ${h - 10} Z`} fill="#fbf4ea" />
          <Path d={`M${cx - 12} ${h - 17} L${cx - 14} ${h - 24} L${cx - 8} ${h - 18} Z M${cx - 5} ${h - 18} L${cx - 4} ${h - 25} L${cx - 1} ${h - 17} Z`} fill="#c85a22" />
          <Path d={`M${cx - 12.5} ${h - 18} L${cx - 13.4} ${h - 21.6} L${cx - 10} ${h - 18.6} Z`} fill="#2a1a14" />
          <Path d={`M${cx - 11} ${h - 13.5} q 1.6 1.2 3.2 0`} stroke="#2a1a14" strokeWidth={0.8} fill="none" />
          <Circle cx={cx - 16} cy={h - 9.6} r={1} fill="#1a1a1a" />
        </>
      );
    case 'snail':
      return (
        <>
          {shadow}
          <Path d={`M3 ${h - 1} Q 2 ${h - 6} 8 ${h - 6} L${w - 8} ${h - 6} Q ${w - 3} ${h - 6} ${w - 4} ${h - 1} Z`} fill="#c8b8a0" />
          <Path d={`M7 ${h - 5} Q 4 ${h - 14} 6 ${h - 18} M10 ${h - 6} Q 10 ${h - 15} 12 ${h - 17}`} stroke="#b8a890" strokeWidth={1.2} fill="none" />
          <Circle cx={6} cy={h - 18} r={1.2} fill="#5a4a3a" />
          <Circle cx={12} cy={h - 17.5} r={1.2} fill="#5a4a3a" />
          <Circle cx={cx + 3} cy={h - 15} r={11} fill="#c8844a" />
          <Path d={`M${cx + 3} ${h - 15} m -1 0 a 1.6 1.6 0 1 1 3 1 a 3.6 3.6 0 1 1 -6 -3 a 6 6 0 1 1 10 6 a 9 9 0 1 1 -14 -9`} stroke="#7a4a22" strokeWidth={1.2} fill="none" />
          <Path d={`M${cx - 4} ${h - 22} Q ${cx + 1} ${h - 26} ${cx + 6} ${h - 25}`} stroke="#f2c08a" strokeWidth={1.4} opacity={0.7} fill="none" />
        </>
      );

    // ---- curios ----
    case 'potions':
      return (
        <>
          {shadow}
          {/* a tall flask, a round bottle and a little vial, each with its own brew */}
          <Path d={`M7 ${h - 46} L13 ${h - 46} L13 ${h - 30} L17 ${h - 22} L17 ${h - 2} L3 ${h - 2} L3 ${h - 22} L7 ${h - 30} Z`} fill={url('jar')} opacity={0.75} />
          <Path d={`M3.6 ${h - 18} L16.4 ${h - 18} L16.4 ${h - 2.6} L3.6 ${h - 2.6} Z`} fill="#3aa86a" opacity={0.85} />
          <Rect x={6.5} y={h - 51} width={7} height={6} rx={1} fill="#a87a4a" />
          <Rect x={4} y={h - 14} width={12} height={7} fill="#efe2c0" />
          <Line x1={6} y1={h - 11} x2={14} y2={h - 11} stroke="#5a4a2a" strokeWidth={0.6} />
          <Circle cx={cx + 3} cy={h - 13} r={11} fill={url('jar')} opacity={0.75} />
          <Path d={`M${cx - 7.6} ${h - 10} A 11 11 0 0 0 ${cx + 13.6} ${h - 10} Z`} fill={accent} opacity={0.85} />
          <Rect x={cx} y={h - 30} width={6} height={7} fill={url('jar')} opacity={0.8} />
          <Rect x={cx - 0.5} y={h - 33} width={7} height={4} rx={1} fill="#a87a4a" />
          <Path d={`M${cx - 4} ${h - 17} Q ${cx - 4} ${h - 21} ${cx} ${h - 22}`} stroke="#fff" strokeWidth={1.2} opacity={0.7} fill="none" />
          <Rect x={w - 10} y={h - 22} width={7} height={20} rx={2} fill={url('jar')} opacity={0.8} />
          <Rect x={w - 9.5} y={h - 12} width={6} height={9.5} rx={1.5} fill="#8a4ad8" opacity={0.9} />
          <Rect x={w - 10.5} y={h - 25} width={8} height={4} rx={1} fill="#a87a4a" />
          <Circle cx={w - 6.5} cy={h - 9} r={0.8} fill="#fff" />
        </>
      );
    case 'globe':
      return (
        <>
          {shadow}
          <Path d={`M${cx - 10} ${h - 1} L${cx + 10} ${h - 1} L${cx + 6} ${h - 5} L${cx - 6} ${h - 5} Z`} fill={url('mWood')} />
          <Rect x={cx - 1.2} y={h - 14} width={2.4} height={9} fill={url('mBrass')} />
          <Circle cx={cx} cy={h - 30} r={13} fill="#4a8ec4" />
          <Path d={`M${cx - 9} ${h - 37} q 5 -4 9 0 q 3 5 -2 8 q -3 6 -7 3 q -3 -5 0 -11 Z M${cx + 3} ${h - 30} q 6 -1 7 4 q -1 7 -6 7 q -4 -4 -1 -11 Z`} fill="#7ab45a" />
          <Circle cx={cx - 4} cy={h - 35} r={5} fill="#fff" opacity={0.2} />
          <Path d={`M${cx} ${h - 46} A 16 16 0 0 1 ${cx} ${h - 14}`} stroke={BRASS} strokeWidth={2} fill="none" />
        </>
      );
    case 'snow_globe':
      return (
        <>
          {shadow}
          <Path d={`M${cx - 13} ${h - 1} L${cx + 13} ${h - 1} L${cx + 10} ${h - 10} L${cx - 10} ${h - 10} Z`} fill={url('mWood')} />
          <Rect x={cx - 11} y={h - 11} width={22} height={2.5} rx={1} fill={url('mBrass')} />
          <Circle cx={cx} cy={h - 24} r={13} fill="#cfe4f2" opacity={0.55} />
          <Path d={`M${cx - 11} ${h - 15} Q ${cx} ${h - 19} ${cx + 11} ${h - 15} L${cx + 9} ${h - 11} L${cx - 9} ${h - 11} Z`} fill="#ffffff" />
          <Path d={`M${cx} ${h - 34} L${cx - 6} ${h - 22} L${cx - 3} ${h - 22} L${cx - 7} ${h - 16} L${cx + 7} ${h - 16} L${cx + 3} ${h - 22} L${cx + 6} ${h - 22} Z`} fill="#2f6a3a" />
          <Rect x={cx - 1} y={h - 16} width={2} height={2} fill="#6a4a2a" />
          <Circle cx={cx} cy={h - 34.5} r={1.2} fill="#f2d24a" />
          {[[-7, -30], [6, -32], [-4, -26], [8, -24], [2, -36], [-9, -22]].map(([dx, dy], i) => <Circle key={i} cx={cx + dx} cy={h + dy} r={0.8} fill="#fff" />)}
          <Path d={`M${cx - 9} ${h - 28} Q ${cx - 8} ${h - 34} ${cx - 3} ${h - 35}`} stroke="#fff" strokeWidth={1.6} opacity={0.8} fill="none" strokeLinecap="round" />
        </>
      );
    case 'music_box':
      return (
        <>
          {shadow}
          {/* open lid with a mirror, and a tiny dancer on the turntable */}
          <Path d={`M4 ${h - 18} L${w - 4} ${h - 18} L${w - 6} ${h - 40} L6 ${h - 40} Z`} fill={shade(accent, -0.2)} />
          <Path d={`M8 ${h - 21} L${w - 8} ${h - 21} L${w - 9} ${h - 37} L9 ${h - 37} Z`} fill="#c8d4dc" />
          <Path d={`M12 ${h - 24} L18 ${h - 34}`} stroke="#fff" strokeWidth={1.4} opacity={0.6} />
          <Rect x={2} y={h - 18} width={w - 4} height={17} rx={1.5} fill={accent} />
          <Rect x={2} y={h - 18} width={w - 4} height={3} fill={shade(accent, 0.2)} />
          <Path d={`M8 ${h - 10} q ${cx - 8} -6 ${w - 16} 0`} stroke={BRASS} strokeWidth={1} fill="none" />
          <Circle cx={cx} cy={h - 8} r={1.6} fill={BRASS} />
          <Ellipse cx={cx} cy={h - 18} rx={6} ry={1.4} fill={BRASS} />
          <Line x1={cx} y1={h - 18} x2={cx} y2={h - 24} stroke="#f2e6d6" strokeWidth={0.8} />
          <Path d={`M${cx - 5} ${h - 24} Q ${cx} ${h - 27} ${cx + 5} ${h - 24} Q ${cx} ${h - 25} ${cx - 5} ${h - 24} Z`} fill="#f8c8d4" />
          <Path d={`M${cx - 1.2} ${h - 25} L${cx + 1.2} ${h - 25} L${cx + 0.8} ${h - 30} L${cx - 0.8} ${h - 30} Z`} fill="#f8c8d4" />
          <Circle cx={cx} cy={h - 31.5} r={1.6} fill="#f2d6b8" />
          <Path d={`M${cx} ${h - 29} L${cx + 4} ${h - 33}`} stroke="#f2d6b8" strokeWidth={0.7} />
        </>
      );
    case 'inkwell':
      return (
        <>
          {shadow}
          <Path d={`M${cx + 2} ${h - 16} Q ${cx + 6} ${h - 40} ${w - 2} ${h - 66} Q ${cx + 2} ${h - 46} ${cx + 4} ${h - 16} Z`} fill="#f6f2e8" stroke="#c8c0b0" strokeWidth={0.5} />
          {Array.from({ length: 8 }, (_, i) => {
            const t = 0.2 + i * 0.09;
            const x = cx + 3 + (w - 2 - cx - 3) * t * 0.9;
            const y = h - 16 - 50 * t;
            return <Line key={i} x1={x} y1={y} x2={x - 5} y2={y + 4} stroke="#d8d0c0" strokeWidth={0.5} />;
          })}
          <Line x1={cx + 3} y1={h - 14} x2={w - 3} y2={h - 64} stroke="#a8a090" strokeWidth={0.6} />
          <Path d={`M${cx - 11} ${h - 1} L${cx + 11} ${h - 1} L${cx + 9} ${h - 14} L${cx + 4} ${h - 17} L${cx - 4} ${h - 17} L${cx - 9} ${h - 14} Z`} fill="#1e2a3a" />
          <Path d={`M${cx - 8} ${h - 13} L${cx - 9} ${h - 3}`} stroke="#5a7a9a" strokeWidth={1.4} opacity={0.6} />
          <Rect x={cx - 4} y={h - 20} width={8} height={3.5} rx={1} fill={url('mBrass')} />
        </>
      );
    case 'photo':
      return (
        <>
          {shadow}
          <Path d={`M${cx} ${h - 30} L${cx + 6} ${h - 1}`} stroke={BRASS} strokeWidth={1.4} />
          <Rect x={2} y={h - 42} width={w - 4} height={36} rx={2} fill={url('mBrass')} />
          <Rect x={5} y={h - 39} width={w - 10} height={30} fill="#efe2c8" />
          <Rect x={7} y={h - 37} width={w - 14} height={26} fill="#a8b8c0" />
          {/* two figures in an old sepia photograph */}
          <Rect x={7} y={h - 37} width={w - 14} height={26} fill="#c8a478" opacity={0.6} />
          <Circle cx={cx - 4} cy={h - 28} r={3} fill="#5a4030" />
          <Path d={`M${cx - 9} ${h - 11} Q ${cx - 9} ${h - 24} ${cx - 4} ${h - 24} Q ${cx + 1} ${h - 24} ${cx + 1} ${h - 11} Z`} fill="#5a4030" />
          <Circle cx={cx + 5} cy={h - 26} r={2.6} fill="#6a4a36" />
          <Path d={`M${cx + 1} ${h - 11} Q ${cx + 1} ${h - 22} ${cx + 5} ${h - 22} Q ${cx + 9} ${h - 22} ${cx + 10} ${h - 11} Z`} fill="#7a5a44" />
          <Path d={`M5 ${h - 39} L${w - 5} ${h - 9}`} stroke="#fff" strokeWidth={0.8} opacity={0.25} />
        </>
      );
    case 'seashell':
      return (
        <>
          {shadow}
          <Path d={`M${cx} ${h - 4} L${cx - 15} ${h - 14} Q ${cx - 16} ${h - 30} ${cx} ${h - 30} Q ${cx + 16} ${h - 30} ${cx + 15} ${h - 14} Z`} fill="#f6c8b8" />
          {[-12, -8, -4, 0, 4, 8, 12].map((dx, i) => (
            <Path key={dx} d={`M${cx} ${h - 4} L${cx + dx * 1.2} ${h - 28 + Math.abs(dx) * 0.9}`} stroke={i % 2 ? '#e8a898' : '#fde0d4'} strokeWidth={2.4} strokeLinecap="round" />
          ))}
          <Path d={`M${cx - 15} ${h - 14} Q ${cx - 16} ${h - 30} ${cx} ${h - 30} Q ${cx + 16} ${h - 30} ${cx + 15} ${h - 14}`} stroke="#d8988a" strokeWidth={1} fill="none" />
          <Path d={`M${cx - 5} ${h - 2} L${cx - 3} ${h - 7} L${cx + 3} ${h - 7} L${cx + 5} ${h - 2} Z`} fill="#e8a898" />
          {/* a pearl */}
          <Circle cx={cx + 12} cy={h - 4} r={3} fill="#f8f4f0" />
          <Circle cx={cx + 11} cy={h - 5} r={1} fill="#fff" />
        </>
      );
    case 'pumpkin':
      return (
        <>
          {shadow}
          <Ellipse cx={cx - 9} cy={h - 13} rx={10} ry={12} fill={url('pumpkin')} />
          <Ellipse cx={cx + 9} cy={h - 13} rx={10} ry={12} fill={url('pumpkin')} />
          <Ellipse cx={cx} cy={h - 13} rx={10} ry={12.5} fill={url('pumpkin')} />
          {[-12, -4, 4, 12].map((dx) => <Path key={dx} d={`M${cx + dx} ${h - 24} Q ${cx + dx * 1.2} ${h - 13} ${cx + dx} ${h - 2}`} stroke="#b4500c" strokeWidth={0.8} fill="none" opacity={0.7} />)}
          <Path d={`M${cx - 1} ${h - 24} Q ${cx - 2} ${h - 31} ${cx + 3} ${h - 33} L${cx + 4} ${h - 31} Q ${cx + 1} ${h - 29} ${cx + 2} ${h - 24} Z`} fill="#5a6a2a" />
          <Path d={`M${cx + 2} ${h - 27} q 8 -6 12 0 q -6 4 -12 0 Z`} fill="#6a8a34" />
          <Path d={`M${cx - 2} ${h - 27} q -6 -2 -8 -6`} stroke="#6a8a34" strokeWidth={0.8} fill="none" />
          <Ellipse cx={cx - 4} cy={h - 18} rx={3} ry={5} fill="#fff" opacity={0.2} />
        </>
      );
    case 'moon_lamp':
      return (
        <>
          {shadow}
          <Path d={`M${cx - 10} ${h - 1} L${cx + 10} ${h - 1} L${cx + 7} ${h - 7} L${cx - 7} ${h - 7} Z`} fill={url('mWood')} />
          <Circle cx={cx} cy={h - 24} r={22} fill="#fff6c8" opacity={0.18} />
          <Circle cx={cx} cy={h - 22} r={14} fill={url('moonGlow')} />
          {[[-5, -26, 3], [4, -18, 2.2], [6, -28, 1.6], [-3, -16, 1.4], [-8, -20, 1.2]].map(([dx, dy, r], i) => <Circle key={i} cx={cx + dx} cy={h + dy} r={r} fill="#d8c890" opacity={0.6} />)}
        </>
      );
    case 'bust':
      return (
        <>
          {shadow}
          <Rect x={cx - 11} y={h - 12} width={22} height={11} fill={url('marble')} />
          <Rect x={cx - 13} y={h - 14} width={26} height={3} rx={1} fill="#efebe4" />
          <Rect x={cx - 13} y={h - 3} width={26} height={2.5} rx={1} fill="#d8d2c8" />
          {/* shoulders, neck and a laurelled head */}
          <Path d={`M${cx - 15} ${h - 14} Q ${cx - 15} ${h - 26} ${cx - 5} ${h - 28} L${cx + 5} ${h - 28} Q ${cx + 15} ${h - 26} ${cx + 15} ${h - 14} Z`} fill={url('marble')} />
          <Path d={`M${cx - 10} ${h - 20} Q ${cx} ${h - 17} ${cx + 12} ${h - 24}`} stroke="#c8c2b6" strokeWidth={0.8} fill="none" />
          <Rect x={cx - 3.5} y={h - 34} width={7} height={8} fill={url('marble')} />
          <Ellipse cx={cx} cy={h - 42} rx={8} ry={10} fill={url('marble')} />
          <Path d={`M${cx - 8} ${h - 42} L${cx - 10.5} ${h - 39} L${cx - 8} ${h - 38}`} fill="#e8e4dc" />
          <Path d={`M${cx - 8} ${h - 47} Q ${cx} ${h - 54} ${cx + 8} ${h - 46}`} stroke="#d8d2c8" strokeWidth={3} fill="none" />
          {[-6, -2, 2, 6].map((dx) => <Ellipse key={dx} cx={cx + dx} cy={h - 49.5 + Math.abs(dx) * 0.4} rx={2} ry={1.1} fill="#8aa078" transform={`rotate(${dx * 6} ${cx + dx} ${h - 49.5})`} />)}
          <Path d={`M${cx - 4} ${h - 43} q 1.4 -1 2.8 0 M${cx + 1.2} ${h - 43} q 1.4 -1 2.8 0`} stroke="#a8a196" strokeWidth={0.6} fill="none" />
          <Path d={`M${cx - 1} ${h - 41} l -0.8 3 l 1.8 0`} stroke="#a8a196" strokeWidth={0.6} fill="none" />
        </>
      );
    case 'tarot': {
      const card = (x: number, y: number, a: number, face: boolean, key: number) => (
        <G key={key} transform={`rotate(${a} ${x + 8} ${y + 26})`}>
          <Rect x={x} y={y} width={16} height={26} rx={1.5} fill={face ? '#f6eedc' : '#2a2050'} stroke={BRASS} strokeWidth={0.8} />
          {face ? (
            <G>
              <Circle cx={x + 8} cy={y + 11} r={4} fill="#e8b23a" />
              {Array.from({ length: 8 }, (_, i) => {
                const r = (i / 8) * Math.PI * 2;
                return <Line key={i} x1={x + 8 + Math.cos(r) * 5} y1={y + 11 + Math.sin(r) * 5} x2={x + 8 + Math.cos(r) * 7} y2={y + 11 + Math.sin(r) * 7} stroke="#e8b23a" strokeWidth={0.8} />;
              })}
              <Rect x={x + 3} y={y + 20} width={10} height={2} fill="#8a6a3a" opacity={0.6} />
            </G>
          ) : (
            <G>
              <Rect x={x + 2} y={y + 2} width={12} height={22} rx={1} fill="none" stroke={BRASS} strokeWidth={0.5} />
              <Circle cx={x + 8} cy={y + 13} r={3} fill="none" stroke={BRASS} strokeWidth={0.6} />
              <Path d={`M${x + 8} ${y + 7} l 1 2 l -1 1 l -1 -1 Z`} fill={BRASS} />
            </G>
          )}
        </G>
      );
      return (
        <>
          {shadow}
          {card(4, h - 30, -14, false, 1)}
          {card(10, h - 31, -2, false, 2)}
          {card(w - 20, h - 28, 12, true, 3)}
          <Rect x={2} y={h - 4} width={w - 4} height={3} rx={1} fill={shade(accent, -0.3)} />
        </>
      );
    }
    case 'perfume':
      return (
        <>
          {shadow}
          {/* a faceted bottle with an atomizer bulb, and a small round one */}
          <Path d={`M3 ${h - 1} L3 ${h - 22} L8 ${h - 30} L16 ${h - 30} L21 ${h - 22} L21 ${h - 1} Z`} fill={accent} opacity={0.55} />
          <Path d={`M3 ${h - 22} L8 ${h - 30} L12 ${h - 30} L12 ${h - 1} L3 ${h - 1} Z`} fill="#fff" opacity={0.25} />
          <Path d={`M5 ${h - 4} L5 ${h - 20}`} stroke="#fff" strokeWidth={1} opacity={0.7} />
          <Rect x={9} y={h - 35} width={6} height={5} fill={url('mBrass')} />
          <Path d={`M15 ${h - 33} Q ${w - 6} ${h - 36} ${w - 8} ${h - 30}`} stroke="#c8a24a" strokeWidth={0.8} fill="none" />
          <Ellipse cx={w - 7} cy={h - 27} rx={4} ry={5} fill="#d84a6a" />
          <Circle cx={w - 8} cy={h - 29} r={1.2} fill="#fff" opacity={0.5} />
          <Circle cx={w - 8} cy={h - 9} r={8} fill="#cfe4f2" opacity={0.65} />
          <Circle cx={w - 8} cy={h - 9} r={5.5} fill="#f2c8a8" opacity={0.6} />
          <Rect x={w - 10.5} y={h - 20} width={5} height={4} fill={url('mBrass')} />
          <Circle cx={w - 8} cy={h - 21.5} r={2.6} fill={url('mBrass')} />
        </>
      );
    case 'pocket_watch':
      return (
        <>
          {shadow}
          <Path d={`M${cx + 6} ${h - 2} Q ${cx + 16} ${h - 4} ${w - 2} ${h - 10}`} stroke={BRASS} strokeWidth={1.4} strokeDasharray="1.6 1" fill="none" />
          <Path d={`M${cx} ${h - 1} L${cx - 8} ${h - 1} L${cx - 2} ${h - 12} Z`} fill={url('mWood')} />
          <Circle cx={cx} cy={h - 20} r={12} fill={url('mBrass')} />
          <Circle cx={cx} cy={h - 20} r={9.5} fill="#fbf6e8" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <Circle key={i} cx={cx + Math.sin(a) * 7.5} cy={h - 20 - Math.cos(a) * 7.5} r={i % 3 ? 0.4 : 0.8} fill="#2a211b" />;
          })}
          <Line x1={cx} y1={h - 20} x2={cx + 3} y2={h - 24} stroke="#2a211b" strokeWidth={1} strokeLinecap="round" />
          <Line x1={cx} y1={h - 20} x2={cx - 1} y2={h - 27} stroke="#2a211b" strokeWidth={0.7} strokeLinecap="round" />
          <Rect x={cx - 2} y={h - 35} width={4} height={4} rx={1} fill={url('mBrass')} />
          <Circle cx={cx} cy={h - 37} r={2.4} fill="none" stroke={BRASS} strokeWidth={1.2} />
          <Path d={`M${cx - 7} ${h - 25} Q ${cx - 5} ${h - 29} ${cx - 1} ${h - 29}`} stroke="#fff" strokeWidth={1.2} opacity={0.7} fill="none" />
        </>
      );
    case 'jar_lights':
      return (
        <>
          {shadow}
          <Rect x={cx - 11} y={h - 36} width={22} height={35} rx={4} fill={url('jar')} opacity={0.55} />
          <G clipPath={url('jarClip')}>
            <Path d={`M${cx - 10} ${h - 8} Q ${cx} ${h - 18} ${cx + 9} ${h - 12} Q ${cx - 2} ${h - 4} ${cx - 8} ${h - 24} Q ${cx + 4} ${h - 30} ${cx + 8} ${h - 22}`} stroke="#5a5a4a" strokeWidth={0.6} fill="none" />
          </G>
          <Rect x={cx - 12} y={h - 42} width={24} height={7} rx={1.5} fill={url('mBrass')} />
          {[0, 1, 2].map((k) => <Line key={k} x1={cx - 12} y1={h - 40 + k * 2} x2={cx + 12} y2={h - 40 + k * 2} stroke="#8a6a2a" strokeWidth={0.4} />)}
          <Path d={`M${cx - 8} ${h - 32} L${cx - 8} ${h - 6}`} stroke="#fff" strokeWidth={1.4} opacity={0.6} strokeLinecap="round" />
        </>
      );
  }
}

/** Where the little lights in the jar sit, for the twinkling overlay. */
export const JAR_LIGHTS: [number, number][] = [[-7, -9], [-1, -15], [7, -12], [-6, -24], [2, -27], [7, -21], [-2, -7]];
