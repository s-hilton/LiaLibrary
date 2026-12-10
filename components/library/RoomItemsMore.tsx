// More things for the podium room: wall art, furniture, plants, lights and curios. Each is drawn in
// its own unit box (MORE_ITEM_SIZE) like the rest of RoomItems, with its moving parts (flames,
// twinkling lights, a pendulum, a sleeping dog's breath) as live overlays.
import type { ReactNode } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, ClipPath, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { shade, type Palette, type RoomItemKind, type Wood } from '@/lib/design';

import { LiveFlame, useLoop } from './RoomLife';

export type MoreKind = Extract<
  RoomItemKind,
  | 'portrait' | 'tapestry' | 'old_map' | 'wreath' | 'wall_shelf' | 'moon_phases' | 'fairy_lights' | 'hanging_plant' | 'sun_mirror'
  | 'floor_lamp' | 'grandfather_clock' | 'desk' | 'chaise' | 'pouf' | 'trunk' | 'harp' | 'telescope' | 'birdcage'
  | 'fern' | 'fiddle_fig' | 'monstera' | 'pampas' | 'dog' | 'gramophone' | 'cauldron' | 'pillar_candles'
>;

export const MORE_ITEM_SIZE: Record<MoreKind, { w: number; h: number }> = {
  portrait: { w: 66, h: 86 },
  tapestry: { w: 92, h: 124 },
  old_map: { w: 108, h: 80 },
  wreath: { w: 72, h: 80 },
  wall_shelf: { w: 108, h: 72 },
  moon_phases: { w: 130, h: 44 },
  fairy_lights: { w: 160, h: 48 },
  hanging_plant: { w: 60, h: 130 },
  sun_mirror: { w: 84, h: 84 },
  floor_lamp: { w: 56, h: 172 },
  grandfather_clock: { w: 58, h: 184 },
  desk: { w: 132, h: 118 },
  chaise: { w: 150, h: 82 },
  pouf: { w: 62, h: 44 },
  trunk: { w: 98, h: 66 },
  harp: { w: 72, h: 152 },
  telescope: { w: 84, h: 134 },
  birdcage: { w: 62, h: 164 },
  fern: { w: 86, h: 98 },
  fiddle_fig: { w: 84, h: 182 },
  monstera: { w: 100, h: 122 },
  pampas: { w: 70, h: 156 },
  dog: { w: 96, h: 48 },
  gramophone: { w: 76, h: 104 },
  cauldron: { w: 82, h: 88 },
  pillar_candles: { w: 72, h: 76 },
};

export const isMoreKind = (k: RoomItemKind): k is MoreKind => k in MORE_ITEM_SIZE;

const GOLD = '#d1a23e';
const GOLD_DARK = '#8a6416';
const BRASS = '#c9a24a';

type Ctx = { id: (n: string) => string; p: Palette; wood: Wood; scale: number; clock: Animated.Value };

/** A soft floor shadow under a standing thing. */
const floorShadow = (w: number, h: number, rx = w / 2 - 4) => <Ellipse cx={w / 2} cy={h - 2} rx={rx} ry={3.5} fill="#000" opacity={0.3} />;
/** A shadow behind something hung on the wall. */
const wallShadow = (d: string) => <Path d={d} fill="#000" opacity={0.22} transform="translate(2 3)" />;

/** A leaf with a midrib, from (x, y) at `angle` degrees. */
function Leaf({ x, y, len, wide, angle, color, rib = true }: { x: number; y: number; len: number; wide: number; angle: number; color: string; rib?: boolean }) {
  return (
    <G transform={`rotate(${angle} ${x} ${y})`}>
      <Path d={`M${x} ${y} Q ${x - wide} ${y - len * 0.55} ${x} ${y - len} Q ${x + wide} ${y - len * 0.55} ${x} ${y} Z`} fill={color} />
      {rib && <Line x1={x} y1={y} x2={x} y2={y - len * 0.92} stroke={shade(color, -0.35)} strokeWidth={0.7} />}
    </G>
  );
}

export function moreItem(kind: MoreKind, ctx: Ctx): { art: ReactNode; live?: ReactNode; defs?: ReactNode } {
  const { id, p, wood, scale, clock } = ctx;
  const { w, h } = MORE_ITEM_SIZE[kind];
  const url = (n: string) => `url(#${id(n)})`;
  const cx = w / 2;

  switch (kind) {
    case 'portrait': {
      const frame = `M${cx} 1 A ${cx - 1} ${h / 2 - 1} 0 1 0 ${cx} ${h - 1} A ${cx - 1} ${h / 2 - 1} 0 1 0 ${cx} 1 Z`;
      return {
        defs: (
          <RadialGradient id={id('bg')} cx="50%" cy="35%" r="65%">
            <Stop offset="0" stopColor="#5e4a3a" />
            <Stop offset="1" stopColor="#1e1612" />
          </RadialGradient>
        ),
        art: (
          <G>
            {wallShadow(frame)}
            <Path d={frame} fill={GOLD} stroke={GOLD_DARK} strokeWidth={1.2} />
            <Ellipse cx={cx} cy={h / 2} rx={cx - 7} ry={h / 2 - 7} fill={url('bg')} stroke={GOLD_DARK} strokeWidth={1} />
            {/* a lady in a high-collared gown, hair up */}
            <Path d={`M${cx - 20} ${h - 10} Q ${cx - 18} ${h * 0.62} ${cx} ${h * 0.6} Q ${cx + 18} ${h * 0.62} ${cx + 20} ${h - 10} Z`} fill={shade(p.accent, -0.2)} />
            <Path d={`M${cx - 6} ${h * 0.6} L${cx} ${h * 0.7} L${cx + 6} ${h * 0.6} Z`} fill="#f3e6d0" />
            <Rect x={cx - 3} y={h * 0.5} width={6} height={h * 0.1} fill="#e8c8a8" />
            <Ellipse cx={cx} cy={h * 0.42} rx={9} ry={11} fill="#efd2b2" />
            <Path d={`M${cx - 10} ${h * 0.43} Q ${cx - 12} ${h * 0.26} ${cx} ${h * 0.27} Q ${cx + 12} ${h * 0.26} ${cx + 10} ${h * 0.43} Q ${cx + 6} ${h * 0.33} ${cx} ${h * 0.33} Q ${cx - 6} ${h * 0.33} ${cx - 10} ${h * 0.43} Z`} fill="#4a2c1c" />
            <Circle cx={cx} cy={h * 0.23} r={6} fill="#4a2c1c" />
            <Circle cx={cx} cy={h * 0.67} r={1.6} fill={GOLD} />
            <Ellipse cx={cx - 8} cy={h * 0.25} rx={4} ry={10} fill="#fff" opacity={0.08} transform={`rotate(-25 ${cx - 8} ${h * 0.25})`} />
          </G>
        ),
      };
    }

    case 'tapestry': {
      const top = 8;
      const bot = h - 14;
      const flowers: ReactNode[] = [];
      for (let i = 0; i < 26; i++) {
        const fx = 12 + ((i * 37) % (w - 24));
        const fy = top + 12 + ((i * 53) % (bot - top - 24));
        flowers.push(<Circle key={i} cx={fx} cy={fy} r={1.6} fill={['#f3e2b0', '#d8606a', '#a8c8e8', '#f0f0e0'][i % 4]} />);
      }
      return {
        art: (
          <G>
            {wallShadow(`M6 ${top} H${w - 6} V${bot} H6 Z`)}
            <Path d={`M6 ${top} H${w - 6} L${w - 5} ${bot} Q ${cx} ${bot + 3} 5 ${bot} Z`} fill="#24432e" />
            <Rect x={10} y={top + 4} width={w - 20} height={bot - top - 8} fill="none" stroke={shade(p.accent, -0.1)} strokeWidth={4} />
            <Rect x={10} y={top + 4} width={w - 20} height={bot - top - 8} fill="none" stroke="#e8d29a" strokeWidth={0.8} strokeDasharray="2 2" />
            {flowers}
            {/* a tree with a deer beneath it */}
            <Rect x={cx - 2.5} y={top + 40} width={5} height={42} fill="#6a4a2a" />
            <Circle cx={cx} cy={top + 34} r={20} fill="#4f7a3a" />
            <Circle cx={cx - 10} cy={top + 30} r={10} fill="#5f8e44" />
            <Circle cx={cx + 9} cy={top + 38} r={9} fill="#5f8e44" />
            {[[-8, 26], [6, 30], [-2, 42], [10, 22]].map(([dx, dy], i) => <Circle key={i} cx={cx + dx} cy={top + dy} r={2.2} fill="#d8505a" />)}
            <Path d={`M${cx - 22} ${bot - 22} q 4 -9 14 -8 l 6 -6 l 2 2 l -4 7 q 2 6 -2 9 l 0 8 l -2 0 l -1 -7 l -9 0 l -1 7 l -2 0 Z`} fill="#c89a5a" />
            <Rect x={1} y={2} width={w - 2} height={6} rx={3} fill={wood.dark} />
            <Circle cx={2} cy={5} r={4} fill={wood.dark} />
            <Circle cx={w - 2} cy={5} r={4} fill={wood.dark} />
            {Array.from({ length: 10 }, (_, i) => (
              <Line key={i} x1={8 + i * ((w - 16) / 9)} y1={bot + 1} x2={8 + i * ((w - 16) / 9)} y2={h - 2} stroke="#e8d29a" strokeWidth={1.4} />
            ))}
          </G>
        ),
      };
    }

    case 'old_map': {
      const edge = `M6 8 Q ${cx} 4 ${w - 6} 8 L${w - 4} ${h - 8} Q ${cx} ${h - 3} 4 ${h - 8} Z`;
      return {
        defs: (
          <RadialGradient id={id('parch')} cx="50%" cy="50%" r="60%">
            <Stop offset="0.5" stopColor="#efdcb0" />
            <Stop offset="1" stopColor="#b88a4e" />
          </RadialGradient>
        ),
        art: (
          <G>
            {wallShadow(edge)}
            <Path d={edge} fill={url('parch')} />
            <Path d={`M14 30 q 10 -12 22 -6 q 8 8 2 20 q -6 10 -16 6 q -12 -4 -8 -20 Z`} fill="#c8a466" stroke="#7a5a2a" strokeWidth={0.8} />
            <Path d={`M54 20 q 18 -6 30 4 q 10 12 -2 22 q -6 16 -20 10 q -14 -6 -12 -20 q 0 -10 4 -16 Z`} fill="#c8a466" stroke="#7a5a2a" strokeWidth={0.8} />
            <Path d={`M40 56 q 6 -4 10 2 q 2 6 -6 6 q -6 -2 -4 -8 Z`} fill="#c8a466" stroke="#7a5a2a" strokeWidth={0.8} />
            <Path d={`M10 50 C 30 60 60 70 90 56`} stroke="#8a2a20" strokeWidth={0.9} strokeDasharray="2 2" fill="none" />
            {/* compass rose */}
            <G transform={`translate(${w - 22} ${h - 24})`}>
              <Circle r={9} fill="none" stroke="#6a4a22" strokeWidth={0.8} />
              <Path d="M0 -11 L2 0 L0 11 L-2 0 Z M-11 0 L0 -2 L11 0 L0 2 Z" fill="#6a4a22" />
              <Path d="M0 -11 L2 0 L-2 0 Z" fill="#8a2a20" />
            </G>
            <Path d={`M70 64 q 4 -3 8 0 q 4 3 8 0`} stroke="#5a7a8a" strokeWidth={0.8} fill="none" />
            <Path d={`M24 66 q 4 -3 8 0 q 4 3 8 0`} stroke="#5a7a8a" strokeWidth={0.8} fill="none" />
            <Rect x={0} y={4} width={w} height={5} rx={2.5} fill={wood.dark} />
            <Rect x={0} y={h - 9} width={w} height={5} rx={2.5} fill={wood.dark} />
          </G>
        ),
      };
    }

    case 'wreath': {
      const r = 26;
      const c = { x: cx, y: 32 };
      return {
        art: (
          <G>
            <Circle cx={c.x + 2} cy={c.y + 3} r={r + 4} fill="none" stroke="#000" strokeWidth={10} opacity={0.15} />
            {Array.from({ length: 28 }, (_, i) => {
              const a = (i / 28) * 360;
              const rad = (a * Math.PI) / 180;
              const lx = c.x + Math.cos(rad) * r;
              const ly = c.y + Math.sin(rad) * r;
              return <Leaf key={i} x={lx} y={ly} len={13} wide={5} angle={a + (i % 2 ? 40 : 140)} color={i % 3 ? '#3f7a3a' : '#2e5f2c'} rib={false} />;
            })}
            {Array.from({ length: 9 }, (_, i) => {
              const rad = (i / 9) * Math.PI * 2 + 0.3;
              return <Circle key={`b${i}`} cx={c.x + Math.cos(rad) * (r + 1)} cy={c.y + Math.sin(rad) * (r + 1)} r={2.4} fill="#c8283a" />;
            })}
            {/* a bow at the bottom with trailing ribbons */}
            <Path d={`M${c.x} ${c.y + r} l -12 -7 l 0 12 Z M${c.x} ${c.y + r} l 12 -7 l 0 12 Z`} fill={p.accent} />
            <Path d={`M${c.x - 2} ${c.y + r + 2} l -6 ${h - c.y - r - 4} l 5 -3 Z M${c.x + 2} ${c.y + r + 2} l 6 ${h - c.y - r - 4} l -5 -3 Z`} fill={shade(p.accent, -0.15)} />
            <Circle cx={c.x} cy={c.y + r} r={3.2} fill={shade(p.accent, -0.25)} />
          </G>
        ),
      };
    }

    case 'wall_shelf': {
      const sy = h - 16;
      return {
        art: (
          <G>
            <Rect x={4} y={sy + 2} width={w - 8} height={8} fill="#000" opacity={0.2} />
            {/* a jar, a trailing plant, a little book stack and a candle */}
            <Rect x={10} y={sy - 26} width={16} height={26} rx={3} fill="#cfe2e6" opacity={0.7} />
            <Rect x={12} y={sy - 18} width={12} height={17} rx={2} fill="#c8a24e" opacity={0.85} />
            <Rect x={9} y={sy - 30} width={18} height={5} rx={1.5} fill={wood.dark} />
            <Path d={`M${cx - 10} ${sy} L${cx + 10} ${sy} L${cx + 8} ${sy - 14} L${cx - 8} ${sy - 14} Z`} fill="#b5583a" />
            {[[-8, -18, -30], [0, -22, 0], [8, -18, 30], [-4, -14, -70], [6, -12, 80]].map(([dx, dy, a], i) => (
              <Leaf key={i} x={cx + dx} y={sy + dy + 6} len={12} wide={4.5} angle={a} color={i % 2 ? '#4f8a3a' : '#5f9c44'} rib={false} />
            ))}
            <Path d={`M${cx + 9} ${sy - 12} q 6 14 2 30 M${cx - 9} ${sy - 12} q -8 12 -4 26`} stroke="#4f8a3a" strokeWidth={1.4} fill="none" />
            {[0, 1, 2].map((k) => <Circle key={k} cx={cx + 11 + (k % 2 ? 1 : -1)} cy={sy + 2 + k * 8} r={2.6} fill="#5f9c44" />)}
            {[0, 1, 2].map((k) => <Rect key={`b${k}`} x={w - 38 + (k === 1 ? 2 : 0)} y={sy - 6 - k * 6} width={22 - k * 2} height={5.5} rx={1} fill={p.spines[(k * 2) % p.spines.length]} />)}
            <Rect x={w - 14} y={sy - 18} width={6} height={18} fill="#f4ead7" />
            {/* shelf board and brackets */}
            <Rect x={2} y={sy} width={w - 4} height={6} rx={1} fill={wood.base} stroke={wood.dark} strokeWidth={0.8} />
            <Rect x={2} y={sy} width={w - 4} height={1.4} fill={wood.light} opacity={0.6} />
            {[16, w - 20].map((bx) => <Path key={bx} d={`M${bx} ${sy + 6} L${bx + 4} ${sy + 6} L${bx + 4} ${h - 2} Q ${bx + 4} ${sy + 8} ${bx - 8} ${sy + 6} Z`} fill={wood.dark} />)}
          </G>
        ),
        live: <LiveFlame x={(w - 11) * scale} y={(sy - 23) * scale} size={9 * scale} clock={clock} speed={20} />,
      };
    }

    case 'moon_phases': {
      const n = 7;
      const moons = Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n;
        const x = 2 + (w - 4) * t;
        const y0 = 6 + 12 * 4 * t * (1 - t) * 0.95;
        return { x, y0, y: y0 + 16 + (i % 2 ? 4 : 0), lit: i <= 3 ? i / 3 : (6 - i) / 3, side: i < 3 ? -1 : 1, full: i === 3 };
      });
      return {
        defs: (
          <>
            {moons.map((m, i) => (
              <ClipPath key={i} id={id(`moon${i}`)}>
                <Circle cx={m.x} cy={m.y} r={7} />
              </ClipPath>
            ))}
          </>
        ),
        art: (
          <G>
            <Path d={`M2 6 Q ${cx} 18 ${w - 2} 6`} stroke={GOLD_DARK} strokeWidth={1} fill="none" />
            {moons.map((m, i) => (
              <G key={i}>
                <Line x1={m.x} y1={m.y0} x2={m.x} y2={m.y - 7} stroke={GOLD_DARK} strokeWidth={0.7} />
                <Circle cx={m.x} cy={m.y} r={7} fill="#f2e2a8" />
                {/* the dark of the moon slides off one side as it waxes, then back over the other */}
                {!m.full && (
                  <G clipPath={url(`moon${i}`)}>
                    <Circle cx={m.x + m.side * m.lit * 14} cy={m.y} r={7.4} fill="#2a2440" />
                  </G>
                )}
                <Circle cx={m.x} cy={m.y} r={7} fill="none" stroke={GOLD} strokeWidth={0.9} />
              </G>
            ))}
          </G>
        ),
      };
    }

    case 'fairy_lights': {
      const bulbs = 13;
      const pts = Array.from({ length: bulbs }, (_, i) => {
        const t = i / (bulbs - 1);
        const swag = (t * 3) % 1;
        return { x: 4 + (w - 8) * t, y: 6 + Math.sin(swag * Math.PI) * 26 };
      });
      const wire = `M4 6 ${[0, 1, 2].map((k) => `Q ${4 + ((w - 8) * (k + 0.5)) / 3} ${6 + 52} ${4 + ((w - 8) * (k + 1)) / 3} 6`).join(' ')}`;
      const colors = ['#ffd77a', '#ffb3c6', '#a8e0ff', '#c8ffb0', '#ffe9a8'];
      return {
        art: (
          <G>
            <Path d={wire} stroke="#3a3a2a" strokeWidth={1} fill="none" />
            {pts.map((b, i) => <Rect key={i} x={b.x - 1.2} y={b.y - 1} width={2.4} height={3} fill="#5a5a4a" />)}
          </G>
        ),
        live: (
          <>
            {pts.map((b, i) => (
              <Twinkle key={i} x={(b.x) * scale} y={(b.y + 5) * scale} r={3.4 * scale} color={colors[i % colors.length]} clock={clock} phase={(i * 0.37) % 1} />
            ))}
          </>
        ),
      };
    }

    case 'hanging_plant': {
      const potY = 70;
      return {
        art: (
          <G>
            <Circle cx={cx} cy={3} r={2.5} fill="none" stroke="#8a7a5a" strokeWidth={1.2} />
            {/* macramé cords gathering under the pot */}
            {[-1, 0, 1].map((k) => <Path key={k} d={`M${cx} 5 L${cx + k * 16} ${potY - 4} L${cx + k * 6} ${potY + 22}`} stroke="#e8dcc0" strokeWidth={1.5} fill="none" />)}
            {[30, 46].map((y) => <Path key={y} d={`M${cx - ((y - 5) / (potY - 9)) * 16} ${y} L${cx + ((y - 5) / (potY - 9)) * 16} ${y}`} stroke="#e8dcc0" strokeWidth={0.8} strokeDasharray="1.5 1.5" />)}
            <Path d={`M${cx - 15} ${potY} L${cx + 15} ${potY} Q ${cx + 13} ${potY + 22} ${cx} ${potY + 22} Q ${cx - 13} ${potY + 22} ${cx - 15} ${potY} Z`} fill="#e9e1d2" />
            <Rect x={cx - 16} y={potY - 3} width={32} height={4} rx={2} fill="#d9cfbe" />
            {/* trailing pothos vines */}
            {[-12, -4, 5, 13].map((dx, i) => {
              const len = 34 + (i % 2) * 18;
              return (
                <G key={dx}>
                  <Path d={`M${cx + dx} ${potY} q ${dx * 0.4} ${len * 0.5} ${dx * 0.2} ${len}`} stroke="#3f7a34" strokeWidth={1} fill="none" />
                  {Array.from({ length: 5 }, (_, k) => {
                    const t = (k + 1) / 5;
                    return <Leaf key={k} x={cx + dx + dx * 0.4 * t * (1 - t) * 2} y={potY + len * t} len={9} wide={4.5} angle={k % 2 ? 150 : 210} color={k % 2 ? '#5a9a44' : '#4a8a38'} rib={false} />;
                  })}
                </G>
              );
            })}
            {[-50, -20, 10, 40].map((a, i) => <Leaf key={`t${i}`} x={cx + (i - 1.5) * 4} y={potY} len={14} wide={6} angle={a} color={i % 2 ? '#5a9a44' : '#6aaa4e'} />)}
          </G>
        ),
      };
    }

    case 'sun_mirror': {
      const r0 = 16;
      return {
        defs: (
          <LinearGradient id={id('glass')} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#eef2f4" />
            <Stop offset="1" stopColor="#8a9aa6" />
          </LinearGradient>
        ),
        art: (
          <G>
            {Array.from({ length: 24 }, (_, i) => {
              const a = (i / 24) * Math.PI * 2;
              const len = i % 2 ? cx - 8 : cx - 2;
              return <Line key={i} x1={cx + Math.cos(a) * r0} y1={cx + Math.sin(a) * r0} x2={cx + Math.cos(a) * len} y2={cx + Math.sin(a) * len} stroke={i % 2 ? GOLD_DARK : GOLD} strokeWidth={i % 2 ? 1.6 : 2.4} strokeLinecap="round" />;
            })}
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <Circle key={`d${i}`} cx={cx + Math.cos(a) * (cx - 2)} cy={cx + Math.sin(a) * (cx - 2)} r={2} fill={GOLD} />;
            })}
            <Circle cx={cx + 1.5} cy={cx + 2} r={r0 + 3} fill="#000" opacity={0.2} />
            <Circle cx={cx} cy={cx} r={r0 + 3} fill={GOLD} stroke={GOLD_DARK} strokeWidth={1} />
            <Circle cx={cx} cy={cx} r={r0} fill={url('glass')} />
            <Path d={`M${cx - 9} ${cx - 3} L${cx - 2} ${cx - 10} M${cx - 8} ${cx + 3} L${cx + 4} ${cx - 9}`} stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.6} />
          </G>
        ),
      };
    }

    case 'floor_lamp': {
      const shadeC = shade(p.accent, 0.35);
      return {
        art: (
          <G>
            {floorShadow(w, h, 16)}
            <Rect x={cx - 1.5} y={46} width={3} height={h - 56} fill={BRASS} />
            <Rect x={cx - 0.5} y={46} width={1} height={h - 56} fill="#fff6d0" opacity={0.5} />
            {[80, 120].map((y) => <Ellipse key={y} cx={cx} cy={y} rx={4} ry={2.5} fill={BRASS} />)}
            <Path d={`M${cx - 16} ${h - 3} Q ${cx} ${h - 16} ${cx + 16} ${h - 3} Z`} fill={BRASS} stroke={GOLD_DARK} strokeWidth={0.8} />
            {/* a fringed shade */}
            <Path d={`M${cx - 12} 8 L${cx + 12} 8 L${cx + 24} 46 L${cx - 24} 46 Z`} fill={shadeC} stroke={shade(shadeC, -0.3)} strokeWidth={1} />
            <Path d={`M${cx - 12} 8 L${cx - 4} 8 L${cx - 10} 46 L${cx - 24} 46 Z`} fill="#fff" opacity={0.18} />
            {Array.from({ length: 13 }, (_, i) => <Line key={i} x1={cx - 23 + i * 3.8} y1={46} x2={cx - 23 + i * 3.8} y2={53} stroke={shade(shadeC, -0.25)} strokeWidth={1} />)}
            <Rect x={cx - 24} y={45} width={48} height={2.5} fill={shade(shadeC, -0.35)} />
          </G>
        ),
        live: <Glow x={cx * scale} y={34 * scale} r={46 * scale} color="#ffd88a" />,
      };
    }

    case 'grandfather_clock': {
      const face = 30;
      return {
        defs: (
          <LinearGradient id={id('case')} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={wood.dark} />
            <Stop offset="0.35" stopColor={wood.light} />
            <Stop offset="1" stopColor={wood.dark} />
          </LinearGradient>
        ),
        art: (
          <G>
            {floorShadow(w, h)}
            {/* hood with a broken-arch top, waist with the pendulum window, plinth */}
            <Path d={`M4 ${face + 22} L4 ${face - 8} Q 4 6 ${cx} 4 Q ${w - 4} 6 ${w - 4} ${face - 8} L${w - 4} ${face + 22} Z`} fill={url('case')} stroke={wood.dark} strokeWidth={1} />
            <Circle cx={cx} cy={3} r={3} fill={GOLD} />
            <Rect x={9} y={face + 22} width={w - 18} height={h - face - 46} fill={url('case')} stroke={wood.dark} strokeWidth={1} />
            <Rect x={4} y={h - 26} width={w - 8} height={22} fill={url('case')} stroke={wood.dark} strokeWidth={1} />
            <Rect x={2} y={h - 6} width={w - 4} height={4} fill={wood.dark} />
            <Rect x={cx - 10} y={face + 34} width={20} height={h - face - 76} rx={10} fill="#1a120c" stroke={GOLD_DARK} strokeWidth={1} />
            <Circle cx={cx} cy={face} r={18} fill={GOLD} />
            <Circle cx={cx} cy={face} r={15.5} fill="#f7f0de" stroke={GOLD_DARK} strokeWidth={0.8} />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <Line key={i} x1={cx + Math.sin(a) * 12} y1={face - Math.cos(a) * 12} x2={cx + Math.sin(a) * 14.5} y2={face - Math.cos(a) * 14.5} stroke="#2a211b" strokeWidth={i % 3 ? 0.6 : 1.3} />;
            })}
            <Line x1={cx} y1={face} x2={cx + 5} y2={face - 7} stroke="#2a211b" strokeWidth={1.4} strokeLinecap="round" />
            <Line x1={cx} y1={face} x2={cx - 2} y2={face - 11} stroke="#2a211b" strokeWidth={1} strokeLinecap="round" />
          </G>
        ),
        live: <Pendulum x={cx * scale} y={(face + 38) * scale} len={(h - face - 90) * scale} bob={6 * scale} />,
      };
    }

    case 'desk': {
      const top = 52;
      return {
        art: (
          <G>
            {floorShadow(w, h)}
            {/* a candle, an open book, an inkwell and quill on the desk */}
            <Rect x={14} y={top - 22} width={7} height={22} fill="#f4ead7" />
            <Ellipse cx={17.5} cy={top - 1} rx={8} ry={2.5} fill={BRASS} />
            <Path d={`M${cx - 20} ${top - 2} Q ${cx - 10} ${top - 8} ${cx} ${top - 3} Q ${cx + 10} ${top - 8} ${cx + 20} ${top - 2} L${cx + 20} ${top} L${cx - 20} ${top} Z`} fill="#f6efe0" stroke="#c9b48a" strokeWidth={0.6} />
            <Line x1={cx} y1={top - 3} x2={cx} y2={top} stroke="#c9b48a" strokeWidth={0.6} />
            <Rect x={w - 30} y={top - 9} width={10} height={9} rx={2} fill="#1e2a3a" />
            <Path d={`M${w - 25} ${top - 9} Q ${w - 14} ${top - 30} ${w - 6} ${top - 38} Q ${w - 14} ${top - 26} ${w - 24} ${top - 9} Z`} fill="#f4f0e6" stroke="#bdb6a6" strokeWidth={0.5} />
            {/* desk top, drawers and turned legs */}
            <Rect x={2} y={top} width={w - 4} height={7} rx={1.5} fill={wood.light} stroke={wood.dark} strokeWidth={1} />
            <Rect x={8} y={top + 7} width={w - 16} height={22} fill={wood.base} stroke={wood.dark} strokeWidth={1} />
            {[0, 1, 2].map((k) => (
              <G key={k}>
                <Rect x={12 + k * ((w - 24) / 3)} y={top + 10} width={(w - 24) / 3 - 4} height={16} rx={1} fill={shade(wood.base, 0.06)} stroke={wood.dark} strokeWidth={0.7} />
                <Circle cx={12 + k * ((w - 24) / 3) + ((w - 24) / 3 - 4) / 2} cy={top + 18} r={1.8} fill={BRASS} />
              </G>
            ))}
            {[10, w - 16].map((lx) => <Path key={lx} d={`M${lx} ${top + 29} L${lx + 6} ${top + 29} L${lx + 4.5} ${h - 3} L${lx + 1.5} ${h - 3} Z`} fill={wood.dark} />)}
          </G>
        ),
        live: <LiveFlame x={17.5 * scale} y={(top - 28) * scale} size={10 * scale} clock={clock} speed={21} />,
      };
    }

    case 'chaise': {
      const f = p.accent;
      return {
        defs: (
          <LinearGradient id={id('velvet')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={shade(f, 0.15)} />
            <Stop offset="1" stopColor={shade(f, -0.3)} />
          </LinearGradient>
        ),
        art: (
          <G>
            {floorShadow(w, h)}
            {/* scrolled head end on the left, a low back sweeping down to the foot */}
            <Path d={`M8 ${h - 22} L8 ${h * 0.3} Q 6 8 22 10 Q 32 12 30 26 Q 28 34 22 32 L22 ${h * 0.42} Q ${w * 0.5} ${h * 0.34} ${w - 10} ${h * 0.5} L${w - 6} ${h - 22} Z`} fill={url('velvet')} />
            <Path d={`M22 26 Q 26 16 20 15 Q 14 16 15 24`} stroke={shade(f, -0.4)} strokeWidth={1.5} fill="none" />
            <Rect x={10} y={h * 0.55} width={w - 18} height={h * 0.2} rx={7} fill={shade(f, 0.05)} />
            {[0.3, 0.5, 0.7].map((t) => <Circle key={t} cx={w * t} cy={h * 0.47} r={1.4} fill={shade(f, -0.45)} />)}
            <Path d={`M10 ${h * 0.75} L${w - 8} ${h * 0.75}`} stroke={GOLD} strokeWidth={1.4} />
            <Rect x={6} y={h - 23} width={w - 12} height={8} rx={3} fill={wood.base} stroke={wood.dark} strokeWidth={0.8} />
            {[12, w * 0.5 - 3, w - 18].map((lx) => <Path key={lx} d={`M${lx} ${h - 15} Q ${lx + 3} ${h - 8} ${lx + 1} ${h - 3} L${lx + 5} ${h - 3} Q ${lx + 7} ${h - 9} ${lx + 6} ${h - 15} Z`} fill={wood.dark} />)}
            {/* a little cushion */}
            <Ellipse cx={34} cy={h * 0.5} rx={11} ry={8} fill={shade(f, 0.3)} transform={`rotate(-15 34 ${h * 0.5})`} />
          </G>
        ),
      };
    }

    case 'pouf': {
      const f = shade(p.accent, -0.05);
      return {
        art: (
          <G>
            {floorShadow(w, h)}
            <Path d={`M4 14 Q 4 6 ${cx} 6 Q ${w - 4} 6 ${w - 4} 14 L${w - 6} ${h - 8} Q ${cx} ${h - 2} 6 ${h - 8} Z`} fill={shade(f, -0.15)} />
            <Ellipse cx={cx} cy={13} rx={cx - 4} ry={8} fill={shade(f, 0.12)} />
            {[[-14, 12], [0, 10], [14, 12], [-7, 16], [7, 16]].map(([dx, y], i) => <Circle key={i} cx={cx + dx} cy={y} r={1.3} fill={shade(f, -0.4)} />)}
            {[0.25, 0.5, 0.75].map((t) => <Path key={t} d={`M${w * t} 20 Q ${w * t + 1} ${h * 0.6} ${w * t} ${h - 6}`} stroke={shade(f, -0.35)} strokeWidth={0.8} opacity={0.6} fill="none" />)}
            <Path d={`M6 ${h - 9} Q ${cx} ${h - 3} ${w - 6} ${h - 9}`} stroke={GOLD} strokeWidth={1.4} fill="none" />
          </G>
        ),
      };
    }

    case 'trunk': {
      const leather = '#6b3e22';
      return {
        art: (
          <G>
            {floorShadow(w, h)}
            <Path d={`M4 22 Q 4 6 ${cx} 6 Q ${w - 4} 6 ${w - 4} 22 Z`} fill={shade(leather, 0.08)} stroke="#3a2010" strokeWidth={1} />
            <Rect x={4} y={22} width={w - 8} height={h - 26} fill={leather} stroke="#3a2010" strokeWidth={1} />
            <Rect x={4} y={21} width={w - 8} height={3} fill="#3a2010" />
            {[w * 0.28, w * 0.72].map((sx) => <Rect key={sx} x={sx - 4} y={6} width={8} height={h - 10} fill="#c8a878" stroke="#8a6a3a" strokeWidth={0.6} />)}
            {[[4, 22], [w - 12, 22], [4, h - 12], [w - 12, h - 12]].map(([x, y], i) => <Rect key={i} x={x} y={y} width={8} height={8} fill={BRASS} />)}
            <Rect x={cx - 6} y={18} width={12} height={10} rx={1.5} fill={BRASS} stroke={GOLD_DARK} strokeWidth={0.6} />
            <Circle cx={cx} cy={24} r={1.4} fill="#3a2010" />
            {/* travel labels */}
            <Rect x={14} y={30} width={14} height={10} rx={1} fill="#e8d8a8" transform="rotate(-8 21 35)" />
            <Circle cx={w - 22} cy={42} r={6} fill="#c84a3a" opacity={0.85} />
          </G>
        ),
      };
    }

    case 'harp': {
      return {
        art: (
          <G>
            {floorShadow(w, h, 20)}
            {/* strings, then the gilt column, neck and soundboard */}
            {Array.from({ length: 11 }, (_, i) => {
              const t = i / 10;
              const x = 18 + t * (w - 30);
              const top = 30 + Math.sin(t * Math.PI) * -14 + t * 10;
              return <Line key={i} x1={x} y1={top} x2={x} y2={h - 18 - t * (h - 60)} stroke={i % 3 === 0 ? '#c8382a' : '#f2ead6'} strokeWidth={0.7} />;
            })}
            <Path d={`M12 ${h - 8} L12 22 Q 10 8 20 8`} stroke={GOLD} strokeWidth={7} fill="none" strokeLinecap="round" />
            <Path d={`M12 ${h - 8} L12 22`} stroke="#fff3c0" strokeWidth={1.5} opacity={0.6} />
            <Path d={`M16 12 Q ${w * 0.5} 6 ${w * 0.6} 30 Q ${w * 0.72} 48 ${w - 6} 36`} stroke={GOLD} strokeWidth={6} fill="none" strokeLinecap="round" />
            <Path d={`M14 ${h - 12} L${w - 6} 38 L${w - 2} 44 L22 ${h - 6} Z`} fill={wood.base} stroke={GOLD_DARK} strokeWidth={1} />
            <Rect x={4} y={h - 10} width={30} height={7} rx={2} fill={GOLD} stroke={GOLD_DARK} strokeWidth={0.8} />
            <Circle cx={20} cy={8} r={4} fill={GOLD} />
          </G>
        ),
      };
    }

    case 'telescope': {
      return {
        defs: (
          <LinearGradient id={id('tube')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#f2d68a" />
            <Stop offset="0.4" stopColor={BRASS} />
            <Stop offset="1" stopColor="#7a5a1a" />
          </LinearGradient>
        ),
        art: (
          <G>
            {floorShadow(w, h, 30)}
            <Path d={`M${cx} 66 L12 ${h - 3} M${cx} 66 L${w - 12} ${h - 3} M${cx} 66 L${cx + 2} ${h - 3}`} stroke={wood.dark} strokeWidth={3.5} strokeLinecap="round" />
            <Path d={`M${cx - 14} ${h - 40} L${cx + 16} ${h - 40}`} stroke={wood.base} strokeWidth={1.5} />
            <Circle cx={cx} cy={64} r={5} fill={BRASS} />
            <G transform={`rotate(-32 ${cx} 58)`}>
              <Rect x={cx - 40} y={52} width={72} height={11} rx={2} fill={url('tube')} />
              <Rect x={cx + 30} y={49} width={10} height={17} rx={2} fill={url('tube')} stroke="#7a5a1a" strokeWidth={0.6} />
              <Rect x={cx - 48} y={54.5} width={10} height={6} rx={1} fill={url('tube')} />
              {[cx - 20, cx + 4].map((x) => <Rect key={x} x={x} y={51} width={3} height={13} fill="#7a5a1a" />)}
              <Ellipse cx={cx + 40} cy={57.5} rx={1.6} ry={8} fill="#2a3a4a" />
            </G>
          </G>
        ),
      };
    }

    case 'birdcage': {
      const cageTop = 14;
      const cageBot = 82;
      return {
        art: (
          <G>
            {floorShadow(w, h, 16)}
            <Rect x={cx - 1.6} y={cageBot} width={3.2} height={h - cageBot - 10} fill={GOLD_DARK} />
            <Path d={`M${cx} ${h - 14} L${cx - 16} ${h - 3} M${cx} ${h - 14} L${cx + 16} ${h - 3} M${cx} ${h - 14} L${cx} ${h - 3}`} stroke={GOLD_DARK} strokeWidth={2.4} strokeLinecap="round" />
            {/* a little bird on its perch */}
            <Line x1={cx - 14} y1={cageBot - 22} x2={cx + 14} y2={cageBot - 22} stroke={wood.dark} strokeWidth={1.5} />
            <Ellipse cx={cx - 2} cy={cageBot - 29} rx={8} ry={6} fill="#f2c94a" />
            <Circle cx={cx + 5} cy={cageBot - 34} r={4.5} fill="#f2c94a" />
            <Path d={`M${cx + 9} ${cageBot - 35} l 4 1 l -4 1.5 Z`} fill="#e08a2a" />
            <Circle cx={cx + 6} cy={cageBot - 35} r={0.9} fill="#1a1a1a" />
            <Path d={`M${cx - 9} ${cageBot - 29} l -8 4 l 7 0 Z`} fill="#d8a830" />
            <Path d={`M${cx - 6} ${cageBot - 30} q 4 -3 8 0`} stroke="#d8a830" strokeWidth={1.2} fill="none" />
            {/* the gilt bars of the domed cage */}
            {Array.from({ length: 9 }, (_, i) => {
              const t = i / 8;
              const x = cx - 22 + t * 44;
              return <Path key={i} d={`M${x} ${cageBot} L${x} ${cageTop + 24} Q ${x + (cx - x) * 0.3} ${cageTop + 4} ${cx} ${cageTop}`} stroke={GOLD} strokeWidth={1} fill="none" />;
            })}
            <Ellipse cx={cx} cy={cageBot} rx={24} ry={4} fill={GOLD} stroke={GOLD_DARK} strokeWidth={0.8} />
            <Path d={`M${cx - 22} ${cageTop + 26} L${cx + 22} ${cageTop + 26}`} stroke={GOLD} strokeWidth={1.2} />
            <Circle cx={cx} cy={cageTop - 4} r={4} fill="none" stroke={GOLD} strokeWidth={1.5} />
          </G>
        ),
      };
    }

    case 'fern': {
      const base = { x: cx, y: h - 30 };
      const fronds = [-75, -55, -35, -15, 5, 25, 45, 65, 85, -95, 105];
      return {
        art: (
          <G>
            {floorShadow(w, h, 18)}
            {fronds.map((a, i) => {
              const len = 40 + ((i * 7) % 12);
              const rad = ((a - 90) * Math.PI) / 180;
              const ex = base.x + Math.cos(rad) * len;
              const ey = base.y + Math.sin(rad) * len * 0.8 + (Math.abs(a) > 60 ? 18 : 0);
              const mx = base.x + Math.cos(rad) * len * 0.5;
              const my = base.y + Math.sin(rad) * len * 0.5 - 6;
              return (
                <G key={i}>
                  <Path d={`M${base.x} ${base.y} Q ${mx} ${my} ${ex} ${ey}`} stroke="#3f7a30" strokeWidth={1.2} fill="none" />
                  {Array.from({ length: 9 }, (_, k) => {
                    const t = (k + 1) / 10;
                    const px = (1 - t) * (1 - t) * base.x + 2 * (1 - t) * t * mx + t * t * ex;
                    const py = (1 - t) * (1 - t) * base.y + 2 * (1 - t) * t * my + t * t * ey;
                    const l = 7 * (1 - t * 0.6);
                    return (
                      <G key={k}>
                        <Line x1={px} y1={py} x2={px + Math.cos(rad - 1.1) * l} y2={py + Math.sin(rad - 1.1) * l} stroke={i % 2 ? '#5aa040' : '#4a8f36'} strokeWidth={2.2} strokeLinecap="round" />
                        <Line x1={px} y1={py} x2={px + Math.cos(rad + 1.1) * l} y2={py + Math.sin(rad + 1.1) * l} stroke={i % 2 ? '#4a8f36' : '#5aa040'} strokeWidth={2.2} strokeLinecap="round" />
                      </G>
                    );
                  })}
                </G>
              );
            })}
            <Path d={`M${cx - 18} ${h - 32} L${cx + 18} ${h - 32} L${cx + 13} ${h - 3} L${cx - 13} ${h - 3} Z`} fill="#c8b9a0" />
            <Rect x={cx - 20} y={h - 35} width={40} height={6} rx={2} fill="#d8cab2" />
            {[0, 1, 2].map((k) => <Path key={k} d={`M${cx - 17 + k} ${h - 24 + k * 7} L${cx + 17 - k} ${h - 24 + k * 7}`} stroke="#a89878" strokeWidth={0.8} />)}
          </G>
        ),
      };
    }

    case 'fiddle_fig': {
      const leaves: [number, number, number, number][] = [
        [cx, 26, -10, 28], [cx - 14, 36, -55, 26], [cx + 14, 40, 50, 26], [cx - 4, 52, -20, 24], [cx + 6, 60, 35, 26],
        [cx - 16, 64, -70, 22], [cx + 18, 72, 75, 22], [cx - 6, 80, -35, 22], [cx + 4, 92, 20, 20], [cx - 12, 96, -60, 20], [cx + 14, 104, 65, 20],
      ];
      return {
        art: (
          <G>
            {floorShadow(w, h, 22)}
            <Path d={`M${cx} ${h - 34} Q ${cx - 4} 100 ${cx + 2} 30`} stroke="#6a4a2a" strokeWidth={3} fill="none" />
            {leaves.map(([x, y, a, len], i) => (
              <G key={i} transform={`rotate(${a} ${x} ${y + len * 0.1})`}>
                <Path d={`M${x} ${y + len * 0.1} Q ${x - len * 0.55} ${y - len * 0.3} ${x - len * 0.2} ${y - len * 0.8} Q ${x} ${y - len} ${x + len * 0.2} ${y - len * 0.8} Q ${x + len * 0.55} ${y - len * 0.3} ${x} ${y + len * 0.1} Z`} fill={i % 2 ? '#2f6a2c' : '#3c7c34'} />
                <Line x1={x} y1={y + len * 0.1} x2={x} y2={y - len * 0.85} stroke="#8ab86a" strokeWidth={0.8} opacity={0.7} />
              </G>
            ))}
            {/* a woven basket */}
            <Path d={`M${cx - 22} ${h - 36} L${cx + 22} ${h - 36} L${cx + 18} ${h - 3} L${cx - 18} ${h - 3} Z`} fill="#c8a46a" />
            {Array.from({ length: 5 }, (_, k) => <Path key={k} d={`M${cx - 21 + k * 0.8} ${h - 30 + k * 6} L${cx + 21 - k * 0.8} ${h - 30 + k * 6}`} stroke="#9a7840" strokeWidth={1.2} />)}
            {Array.from({ length: 8 }, (_, k) => <Path key={`v${k}`} d={`M${cx - 18 + k * 5.2} ${h - 36} L${cx - 15 + k * 4.4} ${h - 3}`} stroke="#9a7840" strokeWidth={0.7} opacity={0.6} />)}
            <Rect x={cx - 23} y={h - 38} width={46} height={4} rx={2} fill="#b8925a" />
          </G>
        ),
      };
    }

    case 'monstera': {
      const leaf = (x: number, y: number, a: number, s: number, key: number) => (
        <G key={key} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
          <Path d="M0 0 C -16 -4 -22 -22 -10 -34 C -2 -40 10 -38 16 -30 C 24 -18 16 -4 0 0 Z" fill={key % 2 ? '#2f6e34' : '#3a7e3c'} />
          {/* the splits in the leaf, cut through to the wall behind */}
          {[[-15, -13], [-16, -23], [-8, -33], [10, -31], [17, -21], [12, -9]].map(([sx, sy], i) => (
            <Path key={`c${i}`} d={`M${sx * 1.05} ${sy * 1.05} L${sx * 0.45} ${sy * 0.6}`} stroke={shade(p.wall, -0.2)} strokeWidth={2.2} strokeLinecap="round" />
          ))}
          <Path d="M0 0 Q 2 -18 0 -36" stroke="#8ab86a" strokeWidth={0.8} fill="none" opacity={0.7} />
        </G>
      );
      return {
        art: (
          <G>
            {floorShadow(w, h, 22)}
            {[[-30, 30], [-10, 60], [15, 45], [35, 70]].map(([dx, top], i) => <Path key={i} d={`M${cx} ${h - 30} Q ${cx + dx * 0.4} ${top + 20} ${cx + dx} ${top}`} stroke="#4a7a34" strokeWidth={1.6} fill="none" />)}
            {leaf(cx - 30, 32, -40, 1.1, 1)}
            {leaf(cx + 35, 30, 50, 1, 2)}
            {leaf(cx - 10, 26, -8, 1.2, 3)}
            {leaf(cx + 15, 48, 25, 1, 4)}
            {leaf(cx - 26, 58, -70, 0.9, 5)}
            <Path d={`M${cx - 20} ${h - 32} L${cx + 20} ${h - 32} Q ${cx + 18} ${h - 3} ${cx} ${h - 3} Q ${cx - 18} ${h - 3} ${cx - 20} ${h - 32} Z`} fill={shade(p.accent, 0.1)} />
            <Path d={`M${cx - 18} ${h - 30} Q ${cx - 14} ${h - 8} ${cx - 4} ${h - 5}`} stroke="#fff" strokeWidth={2} opacity={0.25} fill="none" />
          </G>
        ),
      };
    }

    case 'pampas': {
      const vaseTop = h - 56;
      return {
        art: (
          <G>
            {floorShadow(w, h, 16)}
            {[-28, -14, 0, 14, 26].map((a, i) => {
              const len = 70 + (i % 2) * 18;
              const rad = ((a - 90) * Math.PI) / 180;
              const ex = cx + Math.cos(rad) * len;
              const ey = vaseTop + Math.sin(rad) * len;
              return (
                <G key={i}>
                  <Line x1={cx} y1={vaseTop + 4} x2={ex} y2={ey} stroke="#b8a37a" strokeWidth={1} />
                  {Array.from({ length: 7 }, (_, k) => {
                    const t = 0.55 + k * 0.07;
                    return <Ellipse key={k} cx={cx + Math.cos(rad) * len * t} cy={vaseTop + Math.sin(rad) * len * t} rx={7 - Math.abs(k - 3)} ry={4} fill={k % 2 ? '#f0e2c6' : '#e6d2ae'} opacity={0.9} transform={`rotate(${a} ${cx + Math.cos(rad) * len * t} ${vaseTop + Math.sin(rad) * len * t})`} />;
                  })}
                </G>
              );
            })}
            <Path d={`M${cx - 6} ${vaseTop} L${cx + 6} ${vaseTop} Q ${cx + 8} ${vaseTop + 12} ${cx + 18} ${vaseTop + 28} Q ${cx + 22} ${h - 8} ${cx + 10} ${h - 3} L${cx - 10} ${h - 3} Q ${cx - 22} ${h - 8} ${cx - 18} ${vaseTop + 28} Q ${cx - 8} ${vaseTop + 12} ${cx - 6} ${vaseTop} Z`} fill="#e8dfd0" />
            <Path d={`M${cx - 14} ${vaseTop + 30} Q ${cx - 16} ${h - 14} ${cx - 8} ${h - 6}`} stroke="#fff" strokeWidth={2.4} opacity={0.5} fill="none" />
            <Path d={`M${cx + 14} ${vaseTop + 30} Q ${cx + 16} ${h - 14} ${cx + 8} ${h - 6}`} stroke="#b8ab96" strokeWidth={2.4} opacity={0.5} fill="none" />
          </G>
        ),
      };
    }

    case 'dog':
      return { art: null, live: <SleepingDog w={w} h={h} scale={scale} /> };

    case 'gramophone': {
      return {
        defs: (
          <RadialGradient id={id('horn')} cx="70%" cy="40%" r="70%">
            <Stop offset="0" stopColor="#f6dc8a" />
            <Stop offset="0.6" stopColor={BRASS} />
            <Stop offset="1" stopColor="#6a4a14" />
          </RadialGradient>
        ),
        art: (
          <G>
            {floorShadow(w, h)}
            <Rect x={8} y={h - 34} width={w - 22} height={30} rx={2} fill={wood.base} stroke={wood.dark} strokeWidth={1} />
            <Rect x={12} y={h - 30} width={w - 30} height={22} rx={1} fill="none" stroke={wood.light} strokeWidth={0.8} opacity={0.6} />
            <Ellipse cx={cx - 4} cy={h - 35} rx={24} ry={4} fill="#1a1a1a" />
            <Ellipse cx={cx - 4} cy={h - 35} rx={7} ry={1.4} fill={p.accent} />
            <Path d={`M${w - 22} ${h - 36} L${w - 22} ${h - 50} Q ${w - 22} ${h - 58} ${w - 30} ${h - 60}`} stroke={BRASS} strokeWidth={3} fill="none" />
            {/* the flared horn */}
            <Path d={`M${w - 32} ${h - 58} Q ${w - 40} ${h - 66} ${w - 46} ${h - 80} Q ${w - 30} 2 ${w - 2} 8 Q ${w - 6} 30 ${w - 26} ${h - 64} Q ${w - 28} ${h - 60} ${w - 32} ${h - 58} Z`} fill={url('horn')} stroke="#7a5a1a" strokeWidth={0.8} />
            <Path d={`M${w - 46} ${h - 80} Q ${w - 30} 2 ${w - 2} 8`} stroke="#fff3c0" strokeWidth={1} opacity={0.6} fill="none" />
            <Path d={`M${w - 40} 22 Q ${w - 20} 14 ${w - 6} 16`} stroke="#7a5a1a" strokeWidth={0.6} opacity={0.6} fill="none" />
            <Path d={`M${w - 42} 38 Q ${w - 24} 26 ${w - 10} 26`} stroke="#7a5a1a" strokeWidth={0.6} opacity={0.6} fill="none" />
          </G>
        ),
      };
    }

    case 'cauldron': {
      const rim = 34;
      return {
        defs: (
          <>
            <RadialGradient id={id('iron')} cx="35%" cy="35%" r="70%">
              <Stop offset="0" stopColor="#5a5652" />
              <Stop offset="1" stopColor="#151312" />
            </RadialGradient>
            <RadialGradient id={id('brew')} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#c8ff7a" />
              <Stop offset="1" stopColor="#3f9a2a" />
            </RadialGradient>
          </>
        ),
        art: (
          <G>
            {floorShadow(w, h, 26)}
            {/* logs and embers under it */}
            <Rect x={cx - 24} y={h - 12} width={48} height={7} rx={3.5} fill="#4a2c1a" transform={`rotate(-8 ${cx} ${h - 8})`} />
            <Rect x={cx - 24} y={h - 12} width={48} height={7} rx={3.5} fill="#5a341e" transform={`rotate(8 ${cx} ${h - 8})`} />
            <Ellipse cx={cx} cy={h - 12} rx={16} ry={5} fill="#ff7a2a" opacity={0.6} />
            {[cx - 22, cx + 18].map((x) => <Path key={x} d={`M${x} ${h - 30} L${x + (x < cx ? -3 : 3)} ${h - 10} L${x + 4} ${h - 30} Z`} fill="#1a1716" />)}
            <Path d={`M${cx - 32} ${rim} Q ${cx - 36} ${h - 14} ${cx} ${h - 16} Q ${cx + 36} ${h - 14} ${cx + 32} ${rim} Z`} fill={url('iron')} />
            <Ellipse cx={cx} cy={rim} rx={34} ry={7} fill="#2a2725" />
            <Ellipse cx={cx} cy={rim + 1} rx={29} ry={5} fill={url('brew')} />
            {[[-10, 0, 3], [6, 1, 2.2], [14, -1, 1.6], [-2, 2, 1.4]].map(([dx, dy, r], i) => <Circle key={i} cx={cx + dx} cy={rim + dy} r={r} fill="#e6ffb0" opacity={0.8} />)}
            <Path d={`M${cx - 30} ${rim + 8} Q ${cx - 26} ${rim + 26} ${cx - 16} ${rim + 34}`} stroke="#fff" strokeWidth={2} opacity={0.12} fill="none" />
          </G>
        ),
        live: (
          <>
            <Glow x={cx * scale} y={(rim - 6) * scale} r={30 * scale} color="#9cff6a" />
            <Bubbles x={cx * scale} y={rim * scale} scale={scale} />
          </>
        ),
      };
    }

    case 'pillar_candles': {
      const candles = [
        { x: 16, hgt: 30, wd: 16 },
        { x: cx + 2, hgt: 48, wd: 18 },
        { x: w - 16, hgt: 22, wd: 15 },
      ];
      return {
        defs: (
          <LinearGradient id={id('wax')} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#d8ccb4" />
            <Stop offset="0.3" stopColor="#fbf4e6" />
            <Stop offset="1" stopColor="#c8bca4" />
          </LinearGradient>
        ),
        art: (
          <G>
            {floorShadow(w, h)}
            <Ellipse cx={cx} cy={h - 5} rx={cx - 2} ry={4} fill={BRASS} />
            {candles.map((c, i) => (
              <G key={i}>
                <Rect x={c.x - c.wd / 2} y={h - 6 - c.hgt} width={c.wd} height={c.hgt} rx={2} fill={url('wax')} />
                <Ellipse cx={c.x} cy={h - 6 - c.hgt} rx={c.wd / 2} ry={2.2} fill="#fffaf0" />
                <Path d={`M${c.x - c.wd / 2 + 1} ${h - 6 - c.hgt} q 0 6 1.6 8 q 1.6 -2 1 -8 z`} fill="#fbf3e2" />
                <Rect x={c.x - 0.4} y={h - 10 - c.hgt} width={0.8} height={4} fill="#2b2018" />
              </G>
            ))}
          </G>
        ),
        live: (
          <>
            {candles.map((c, i) => (
              <LiveFlame key={i} x={c.x * scale} y={(h - 16 - c.hgt) * scale} size={11 * scale} clock={clock} speed={[19, 22, 20][i]} phase={i * 0.33} />
            ))}
          </>
        ),
      };
    }
  }
}

/** A soft glow that gently breathes. */
function Glow({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  const t = useLoop(6000);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x - r,
        top: y - r,
        width: r * 2,
        height: r * 2,
        borderRadius: r,
        backgroundColor: color,
        opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.13, 0.22, 0.13] }),
      }}
    />
  );
}

/** One fairy light, glowing brighter and dimmer on its own rhythm. */
function Twinkle({ x, y, r, color, clock, phase }: { x: number; y: number; r: number; color: string; clock: Animated.Value; phase: number }) {
  const t = Animated.modulo(Animated.add(Animated.multiply(clock, 3), phase), 1);
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={{ position: 'absolute', left: x - r * 3, top: y - r * 3, width: r * 6, height: r * 6, borderRadius: r * 3, backgroundColor: color, opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.08, 0.3, 0.08] }) }}
      />
      <Animated.View
        pointerEvents="none"
        style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2.4, borderRadius: r, backgroundColor: color, opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.65, 1, 0.65] }) }}
      />
    </>
  );
}

/** The grandfather clock's pendulum, swinging slowly. */
function Pendulum({ x, y, len, bob }: { x: number; y: number; len: number; bob: number }) {
  const t = useLoop(2400);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x - bob,
        top: y,
        width: bob * 2,
        height: len,
        alignItems: 'center',
        transformOrigin: '50% 0%',
        transform: [{ rotate: t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: ['0deg', '9deg', '0deg', '-9deg', '0deg'] }) }],
      }}>
      <View style={{ width: Math.max(1, bob * 0.25), flex: 1, backgroundColor: '#b08d47' }} />
      <View style={{ width: bob * 2, height: bob * 2, borderRadius: bob, backgroundColor: '#d8aa36', borderWidth: 1, borderColor: '#8a6416' }} />
    </Animated.View>
  );
}

/** Bubbles rising out of the cauldron and popping. */
function Bubbles({ x, y, scale }: { x: number; y: number; scale: number }) {
  const t = useLoop(2600);
  return (
    <>
      {[0, 1, 2].map((k) => {
        const p = Animated.modulo(Animated.add(t, k / 3), 1);
        const s = (3 + k) * scale;
        return (
          <Animated.View
            key={k}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: x + (k - 1) * 12 * scale - s,
              top: y - s,
              width: s * 2,
              height: s * 2,
              borderRadius: s,
              borderWidth: 1,
              borderColor: '#e6ffb0',
              backgroundColor: 'rgba(200,255,140,0.35)',
              opacity: p.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 0.9, 0.6, 0] }),
              transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, -22 * scale] }) }],
            }}
          />
        );
      })}
    </>
  );
}

/** A dog curled up asleep on the floor, breathing slowly. */
function SleepingDog({ w, h, scale }: { w: number; h: number; scale: number }) {
  const t = useLoop(4200);
  const fur = '#b5824e';
  const dark = '#7a5230';
  return (
    <>
      <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 2} ry={3.5} fill="#000" opacity={0.3} />
        {/* the tail curled round the front */}
        <Path d={`M${w * 0.88} ${h * 0.7} Q ${w * 0.98} ${h * 0.95} ${w * 0.6} ${h - 4}`} stroke={fur} strokeWidth={7} fill="none" strokeLinecap="round" />
      </Svg>
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: w * scale,
          height: h * scale,
          transformOrigin: '50% 100%',
          transform: [{ scaleY: t.interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 1.045, 1] }) }],
        }}>
        <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`}>
          <Ellipse cx={w * 0.56} cy={h * 0.62} rx={w * 0.38} ry={h * 0.34} fill={fur} />
          <Ellipse cx={w * 0.58} cy={h * 0.5} rx={w * 0.24} ry={h * 0.14} fill="#c99a68" opacity={0.6} />
          {/* head resting on its paws, ear flopped over */}
          <Ellipse cx={w * 0.2} cy={h - 7} rx={w * 0.14} ry={4} fill="#c99a68" />
          <Ellipse cx={w * 0.22} cy={h * 0.64} rx={w * 0.15} ry={h * 0.24} fill={fur} />
          <Ellipse cx={w * 0.1} cy={h * 0.74} rx={w * 0.08} ry={h * 0.13} fill="#c99a68" />
          <Ellipse cx={w * 0.05} cy={h * 0.7} rx={3} ry={2.4} fill="#2a1a12" />
          <Path d={`M${w * 0.26} ${h * 0.44} Q ${w * 0.36} ${h * 0.5} ${w * 0.32} ${h * 0.86} Q ${w * 0.26} ${h * 0.7} ${w * 0.24} ${h * 0.5} Z`} fill={dark} />
          <Path d={`M${w * 0.14} ${h * 0.6} q 3 2 6 0`} stroke="#2a1a12" strokeWidth={1} fill="none" />
        </Svg>
      </Animated.View>
    </>
  );
}
