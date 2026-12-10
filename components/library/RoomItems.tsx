// Things that can be placed in the podium room: paintings, a mirror, a clock, a window, candles,
// a fireplace, furniture, a plant, a globe, books and a cat. Each is drawn in its own unit box
// (ROOM_ITEM_SIZE) and scaled; the parts that move (flames, fire, the clock's second hand, the
// lamp's glow, the plant's leaves, the cat's breathing, the weather) run off looping clocks.
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { PALETTES, shade, WOODS, type Design, type RoomItemKind } from '@/lib/design';

import { paintingScene } from './paintings';
import { Fire, LiveFlame, useLoop, Weather } from './RoomLife';

/** Each item's drawing box, in px at its usual size in a phone-wide room. */
export const ROOM_ITEM_SIZE: Record<RoomItemKind, { w: number; h: number }> = {
  landscape: { w: 96, h: 74 },
  still_life: { w: 70, h: 90 },
  seascape: { w: 104, h: 72 },
  mirror: { w: 62, h: 90 },
  wall_clock: { w: 56, h: 56 },
  window: { w: 100, h: 132 },
  sconce: { w: 30, h: 64 },
  fireplace: { w: 170, h: 150 },
  armchair: { w: 110, h: 104 },
  side_table: { w: 62, h: 122 },
  plant: { w: 64, h: 124 },
  globe: { w: 56, h: 104 },
  book_stack: { w: 60, h: 48 },
  candelabra: { w: 54, h: 150 },
  cat: { w: 74, h: 40 },
};

const GOLD = '#d1a23e';
const GOLD_DARK = '#8a6416';

/** A gilt frame around a painting. */
function Framed({ kind, w, h }: { kind: 'landscape' | 'still_life' | 'seascape'; w: number; h: number }) {
  const b = 7;
  return (
    <G>
      <Rect x={1.5} y={3} width={w - 1} height={h - 3} rx={2} fill="#000" opacity={0.25} />
      <Rect x={0} y={0} width={w - 1} height={h - 2} rx={2} fill={GOLD} stroke={GOLD_DARK} strokeWidth={1.2} />
      <Rect x={2.5} y={2.5} width={w - 6} height={h - 7} rx={1} fill="none" stroke="#f6dc8a" strokeWidth={1} opacity={0.8} />
      {paintingScene(kind, b, b, w - 1 - b * 2, h - 2 - b * 2)}
      <Rect x={b} y={b} width={w - 1 - b * 2} height={h - 2 - b * 2} fill="none" stroke={GOLD_DARK} strokeWidth={1.2} />
    </G>
  );
}

/** The sky outside the little window, by the reader's own time of day. */
function skyNow() {
  const hour = new Date().getHours();
  if (hour >= 8 && hour < 17) return { top: '#6fb2e6', bottom: '#cfe8f6', night: false, sun: '#fff3b0' };
  if ((hour >= 17 && hour < 20) || (hour >= 6 && hour < 8)) return { top: '#6a6aa8', bottom: '#f4a878', night: false, sun: '#ffd27a' };
  return { top: '#0e1534', bottom: '#2b3466', night: true, sun: '#f6f0d4' };
}

/** A painting, mirror, clock, window, candle, fireplace or piece of furniture, `scale` times its usual size. */
export function RoomItemArt({ kind, design, scale = 1 }: { kind: RoomItemKind; design: Design; scale?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const { w, h } = ROOM_ITEM_SIZE[kind];
  const W = w * scale;
  const H = h * scale;
  const p = PALETTES[design.palette];
  const wood = WOODS[design.wood];
  const clock = useLoop();

  let art: ReactNode = null;
  let live: ReactNode = null;
  let defs: ReactNode = null;

  switch (kind) {
    case 'landscape':
    case 'still_life':
    case 'seascape':
      art = <Framed kind={kind} w={w} h={h} />;
      break;
    case 'mirror':
      defs = (
        <LinearGradient id={id('glass')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#e8eef2" />
          <Stop offset="0.5" stopColor="#a9b8c2" />
          <Stop offset="1" stopColor="#6e7e8a" />
        </LinearGradient>
      );
      art = (
        <G>
          <Ellipse cx={w / 2 + 1.5} cy={h / 2 + 2} rx={w / 2 - 1} ry={h / 2 - 1} fill="#000" opacity={0.25} />
          <Ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 1} ry={h / 2 - 1} fill={GOLD} stroke={GOLD_DARK} strokeWidth={1.2} />
          <Ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 7} ry={h / 2 - 7} fill={`url(#${id('glass')})`} stroke={GOLD_DARK} strokeWidth={1} />
          <Path d={`M${w * 0.28} ${h * 0.3} L${w * 0.46} ${h * 0.16} M${w * 0.26} ${h * 0.44} L${w * 0.6} ${h * 0.18}`} stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.55} />
          <Circle cx={w / 2} cy={3} r={3.5} fill={GOLD} stroke={GOLD_DARK} strokeWidth={0.8} />
        </G>
      );
      break;
    case 'wall_clock': {
      const c = w / 2;
      art = (
        <G>
          <Circle cx={c + 1.5} cy={c + 2} r={c - 1} fill="#000" opacity={0.25} />
          <Circle cx={c} cy={c} r={c - 1} fill={wood.base} stroke={wood.dark} strokeWidth={1.5} />
          <Circle cx={c} cy={c} r={c - 6} fill="#f7f0de" stroke={wood.dark} strokeWidth={1} />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            const r0 = c - 9 - (i % 3 === 0 ? 3 : 0);
            return <Line key={i} x1={c + Math.sin(a) * r0} y1={c - Math.cos(a) * r0} x2={c + Math.sin(a) * (c - 8)} y2={c - Math.cos(a) * (c - 8)} stroke="#2a211b" strokeWidth={i % 3 === 0 ? 1.6 : 0.9} />;
          })}
        </G>
      );
      live = <ClockHands size={W} />;
      break;
    }
    case 'window': {
      const sky = skyNow();
      defs = (
        <LinearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={sky.top} />
          <Stop offset="1" stopColor={sky.bottom} />
        </LinearGradient>
      );
      const gx = 10;
      const gy = 10;
      const gw = w - 20;
      const gh = h - 26;
      art = (
        <G>
          <Rect x={2} y={3} width={w - 2} height={h - 3} fill="#000" opacity={0.2} />
          <Rect x={0} y={0} width={w - 2} height={h - 8} fill={wood.base} stroke={wood.dark} strokeWidth={1.2} />
          <Rect x={gx} y={gy} width={gw} height={gh} fill={`url(#${id('sky')})`} />
          {sky.night &&
            [[0.2, 0.15], [0.5, 0.1], [0.78, 0.22], [0.35, 0.3], [0.65, 0.36], [0.15, 0.42]].map(([fx, fy], i) => (
              <Circle key={i} cx={gx + gw * fx} cy={gy + gh * fy} r={0.9} fill="#fffbe8" />
            ))}
          <Circle cx={gx + gw * 0.72} cy={gy + gh * 0.2} r={7} fill={sky.sun} />
          <Path d={`M${gx} ${gy + gh * 0.78} Q ${gx + gw * 0.35} ${gy + gh * 0.66} ${gx + gw * 0.6} ${gy + gh * 0.76} T ${gx + gw} ${gy + gh * 0.72} L${gx + gw} ${gy + gh} L${gx} ${gy + gh} Z`} fill={sky.night ? '#1c2a26' : '#6f9c55'} />
          {[0.18, 0.3].map((f) => (
            <Path key={f} d={`M${gx + gw * f} ${gy + gh * 0.58} l 7 ${gh * 0.2} l -14 0 Z`} fill={sky.night ? '#14201c' : '#3d6b30'} />
          ))}
          <Line x1={gx + gw / 2} y1={gy} x2={gx + gw / 2} y2={gy + gh} stroke={wood.dark} strokeWidth={3.5} />
          <Line x1={gx} y1={gy + gh * 0.48} x2={gx + gw} y2={gy + gh * 0.48} stroke={wood.dark} strokeWidth={3.5} />
          <Rect x={gx} y={gy} width={gw} height={gh} fill="none" stroke="#000" strokeOpacity={0.3} strokeWidth={2} />
          <Path d={`M${gx + gw * 0.1} ${gy + gh} L${gx + gw * 0.5} ${gy} L${gx + gw * 0.62} ${gy} L${gx + gw * 0.22} ${gy + gh} Z`} fill="#fff" opacity={0.08} />
          <Rect x={-4} y={h - 14} width={w + 6} height={9} rx={1.5} fill={wood.light} stroke={wood.dark} strokeWidth={1} />
          {/* tied-back curtains */}
          <Path d={`M-2 0 Q ${w * 0.2} ${h * 0.3} 4 ${h * 0.55} Q -6 ${h * 0.75} -2 ${h - 14} L-10 ${h - 14} L-10 0 Z`} fill={p.accent} opacity={0.95} />
          <Path d={`M${w} 0 Q ${w * 0.8} ${h * 0.3} ${w - 6} ${h * 0.55} Q ${w + 4} ${h * 0.75} ${w} ${h - 14} L${w + 8} ${h - 14} L${w + 8} 0 Z`} fill={p.accent} opacity={0.95} />
        </G>
      );
      if (design.weather !== 'clear')
        live = <Weather kind={design.weather} glass={{ x: gx * scale, y: gy * scale, w: gw * scale, h: gh * scale, shape: 'rect' }} clock={clock} />;
      break;
    }
    case 'sconce':
      art = (
        <G>
          <Ellipse cx={w / 2} cy={h * 0.62} rx={6} ry={12} fill={GOLD} stroke={GOLD_DARK} strokeWidth={1} />
          <Path d={`M${w / 2} ${h * 0.68} Q ${w / 2 + 2} ${h * 0.8} ${w / 2} ${h * 0.86}`} stroke={GOLD_DARK} strokeWidth={2} fill="none" />
          <Path d={`M${w / 2 - 10} ${h * 0.52} L${w / 2 + 10} ${h * 0.52} L${w / 2 + 6} ${h * 0.58} L${w / 2 - 6} ${h * 0.58} Z`} fill={GOLD} stroke={GOLD_DARK} strokeWidth={0.8} />
          <Rect x={w / 2 - 3} y={h * 0.24} width={6} height={h * 0.28} rx={1} fill="#f4ead7" />
          <Rect x={w / 2 - 0.4} y={h * 0.2} width={0.8} height={h * 0.05} fill="#2b2018" />
        </G>
      );
      live = <LiveFlame x={(w / 2) * scale} y={h * 0.15 * scale} size={11 * scale} clock={clock} speed={21} />;
      break;
    case 'fireplace': {
      const ow = w * 0.56;
      const oh = h * 0.56;
      art = (
        <G>
          <Rect x={4} y={h * 0.14} width={w - 8} height={h * 0.86} fill="#8b8178" stroke="#5f5750" strokeWidth={1.5} />
          {Array.from({ length: 6 }, (_, row) =>
            Array.from({ length: 7 }, (_, col) => (
              <Rect key={`${row}-${col}`} x={6 + col * ((w - 12) / 6.5) - (row % 2) * 10} y={h * 0.16 + row * (h * 0.14)} width={(w - 12) / 7} height={h * 0.11} rx={2} fill={shade('#8b8178', ((row * 7 + col) % 5) * 0.05 - 0.1)} opacity={0.9} />
            ))
          )}
          <Path d={`M${w / 2 - ow / 2} ${h} L${w / 2 - ow / 2} ${h - oh + ow * 0.2} Q ${w / 2} ${h - oh - ow * 0.18} ${w / 2 + ow / 2} ${h - oh + ow * 0.2} L${w / 2 + ow / 2} ${h} Z`} fill="#1a1210" />
          <Ellipse cx={w / 2} cy={h - 6} rx={ow * 0.42} ry={oh * 0.35} fill="#ff8a3a" opacity={0.35} />
          <Rect x={w / 2 - ow * 0.34} y={h - 10} width={ow * 0.68} height={7} rx={3.5} fill="#4a2c1a" />
          <Rect x={0} y={h * 0.08} width={w} height={h * 0.09} rx={2} fill={wood.base} stroke={wood.dark} strokeWidth={1.2} />
          <Rect x={4} y={h * 0.17} width={w - 8} height={4} fill={wood.dark} />
        </G>
      );
      live = <Fire cx={(w / 2) * scale} floorY={(h - 4) * scale} ow={ow * scale} clock={clock} scale={0.48 * scale} />;
      break;
    }
    case 'armchair': {
      const fabric = p.accent;
      defs = (
        <LinearGradient id={id('velvet')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={shade(fabric, -0.3)} />
          <Stop offset="0.35" stopColor={shade(fabric, 0.12)} />
          <Stop offset="1" stopColor={shade(fabric, -0.35)} />
        </LinearGradient>
      );
      art = (
        <G>
          <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 2} ry={4} fill="#000" opacity={0.3} />
          <Path d={`M${w * 0.14} ${h * 0.62} L${w * 0.14} ${h * 0.2} Q ${w * 0.14} ${h * 0.02} ${w / 2} ${h * 0.02} Q ${w * 0.86} ${h * 0.02} ${w * 0.86} ${h * 0.2} L${w * 0.86} ${h * 0.62} Z`} fill={`url(#${id('velvet')})`} />
          {[0.3, 0.5, 0.7].map((f) => <Circle key={f} cx={w * f} cy={h * 0.3} r={1.6} fill={shade(fabric, -0.45)} />)}
          <Rect x={w * 0.16} y={h * 0.56} width={w * 0.68} height={h * 0.16} rx={6} fill={shade(fabric, 0.08)} />
          {[0, 1].map((side) => (
            <G key={side}>
              <Rect x={side ? w * 0.8 : w * 0.02} y={h * 0.42} width={w * 0.18} height={h * 0.4} rx={8} fill={`url(#${id('velvet')})`} />
              <Ellipse cx={side ? w * 0.89 : w * 0.11} cy={h * 0.44} rx={w * 0.09} ry={5} fill={shade(fabric, 0.15)} />
            </G>
          ))}
          <Rect x={w * 0.04} y={h * 0.78} width={w * 0.92} height={h * 0.08} rx={3} fill={shade(fabric, -0.25)} />
          {[0.1, 0.86].map((f) => (
            <Path key={f} d={`M${w * f} ${h * 0.86} L${w * (f + 0.04)} ${h * 0.86} L${w * (f + 0.035)} ${h - 3} L${w * (f + 0.005)} ${h - 3} Z`} fill={wood.dark} />
          ))}
        </G>
      );
      break;
    }
    case 'side_table':
      art = (
        <G>
          <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 6} ry={3.5} fill="#000" opacity={0.3} />
          {/* lamp */}
          <Path d={`M${w / 2 - 15} ${h * 0.3} L${w / 2 - 9} ${h * 0.06} L${w / 2 + 9} ${h * 0.06} L${w / 2 + 15} ${h * 0.3} Z`} fill="#f6e6c0" stroke="#c9a96a" strokeWidth={1} />
          <Rect x={w / 2 - 1.5} y={h * 0.3} width={3} height={h * 0.12} fill={GOLD_DARK} />
          <Ellipse cx={w / 2} cy={h * 0.45} rx={8} ry={5} fill={GOLD} />
          {/* table */}
          <Ellipse cx={w / 2} cy={h * 0.5} rx={w / 2 - 2} ry={5} fill={wood.light} stroke={wood.dark} strokeWidth={1} />
          <Rect x={4} y={h * 0.5} width={w - 8} height={5} fill={wood.base} />
          <Rect x={w / 2 - 3} y={h * 0.54} width={6} height={h * 0.36} fill={wood.base} />
          <Path d={`M${w / 2} ${h * 0.88} L${w * 0.14} ${h - 3} M${w / 2} ${h * 0.88} L${w * 0.86} ${h - 3}`} stroke={wood.dark} strokeWidth={3} strokeLinecap="round" />
        </G>
      );
      live = <LampGlow x={(w / 2) * scale} y={h * 0.2 * scale} r={34 * scale} />;
      break;
    case 'plant':
      art = (
        <G>
          <Ellipse cx={w / 2} cy={h - 2} rx={w * 0.3} ry={3.5} fill="#000" opacity={0.3} />
          <Path d={`M${w * 0.24} ${h * 0.7} L${w * 0.76} ${h * 0.7} L${w * 0.68} ${h - 3} L${w * 0.32} ${h - 3} Z`} fill="#b5583a" />
          <Rect x={w * 0.21} y={h * 0.68} width={w * 0.58} height={h * 0.06} rx={2} fill="#c86a48" />
        </G>
      );
      live = <SwayingLeaves w={w} h={h} scale={scale} />;
      break;
    case 'globe':
      defs = (
        <RadialGradient id={id('sea')} cx="38%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#8cc4e6" />
          <Stop offset="1" stopColor="#2a5f8e" />
        </RadialGradient>
      );
      art = (
        <G>
          <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 6} ry={3.5} fill="#000" opacity={0.3} />
          <Circle cx={w / 2} cy={h * 0.3} r={w * 0.36} fill={`url(#${id('sea')})`} />
          <Path d={`M${w * 0.3} ${h * 0.2} q 6 -6 12 0 q 4 6 -2 12 q -4 8 -10 4 q -4 -8 0 -16 Z M${w * 0.55} ${h * 0.28} q 8 -2 10 6 q -2 10 -8 10 q -6 -6 -2 -16 Z`} fill="#6fa25a" />
          <Path d={`M${w / 2} ${h * 0.3 - w * 0.44} A ${w * 0.44} ${w * 0.44} 0 0 1 ${w / 2} ${h * 0.3 + w * 0.44}`} stroke={GOLD} strokeWidth={2.5} fill="none" />
          <Rect x={w / 2 - 2} y={h * 0.3 + w * 0.44} width={4} height={h * 0.18} fill={wood.base} />
          <Path d={`M${w / 2} ${h * 0.72} L${w * 0.16} ${h - 3} M${w / 2} ${h * 0.72} L${w * 0.84} ${h - 3} M${w / 2} ${h * 0.72} L${w / 2} ${h - 3}`} stroke={wood.dark} strokeWidth={3} strokeLinecap="round" />
        </G>
      );
      break;
    case 'book_stack': {
      const colors = p.spines;
      art = (
        <G>
          <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 2} ry={3} fill="#000" opacity={0.3} />
          {[0, 1, 2, 3].map((i) => {
            const bh = 10;
            const by = h - 4 - (i + 1) * bh;
            const off = [0, 4, -3, 2][i];
            const bw = w - 8 - [0, 6, 2, 10][i];
            return (
              <G key={i}>
                <Rect x={(w - bw) / 2 + off} y={by} width={bw} height={bh - 1} rx={1.5} fill={colors[(i * 2) % colors.length]} />
                <Rect x={(w - bw) / 2 + off + 3} y={by + 1.5} width={bw - 6} height={bh - 4} fill="#f2ead6" opacity={i % 2 ? 0 : 0.85} />
                <Rect x={(w - bw) / 2 + off} y={by + 3} width={bw} height={1.2} fill={GOLD} opacity={0.8} />
              </G>
            );
          })}
        </G>
      );
      break;
    }
    case 'candelabra':
      art = (
        <G>
          <Ellipse cx={w / 2} cy={h - 2} rx={w * 0.32} ry={3.5} fill="#000" opacity={0.3} />
          <Path d={`M${w * 0.22} ${h - 3} Q ${w / 2} ${h * 0.9} ${w * 0.78} ${h - 3} Z`} fill={GOLD} stroke={GOLD_DARK} strokeWidth={1} />
          <Rect x={w / 2 - 2} y={h * 0.3} width={4} height={h * 0.62} fill={GOLD} />
          {[0.5, 0.7].map((f) => <Ellipse key={f} cx={w / 2} cy={h * f} rx={4} ry={3} fill={GOLD} stroke={GOLD_DARK} strokeWidth={0.6} />)}
          <Path d={`M${w * 0.14} ${h * 0.24} Q ${w * 0.14} ${h * 0.34} ${w / 2} ${h * 0.34} Q ${w * 0.86} ${h * 0.34} ${w * 0.86} ${h * 0.24}`} stroke={GOLD} strokeWidth={3} fill="none" />
          {[0.14, 0.5, 0.86].map((f) => (
            <G key={f}>
              <Rect x={w * f - 6} y={h * 0.22} width={12} height={4} rx={2} fill={GOLD} />
              <Rect x={w * f - 2.5} y={h * (f === 0.5 ? 0.06 : 0.1)} width={5} height={h * (f === 0.5 ? 0.16 : 0.12)} fill="#f4ead7" />
            </G>
          ))}
        </G>
      );
      live = (
        <>
          {[0.14, 0.5, 0.86].map((f, i) => (
            <LiveFlame key={f} x={w * f * scale} y={(h * (f === 0.5 ? 0.06 : 0.1) - 5) * scale} size={10 * scale} clock={clock} speed={[19, 22, 20][i]} phase={i * 0.3} />
          ))}
        </>
      );
      break;
    case 'cat':
      live = <SleepingCat w={w} h={h} scale={scale} />;
      break;
  }

  return (
    <View style={{ width: W, height: H }} pointerEvents="none">
      {art && (
        <Svg width={W} height={H} viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
          <Defs>{defs}</Defs>
          {art}
        </Svg>
      )}
      {live}
    </View>
  );
}

/** The clock's hands at the reader's own time; the second hand sweeps round. */
function ClockHands({ size }: { size: number }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, []);
  const sweep = useLoop(60000);
  const [start] = useState(() => new Date().getSeconds() / 60);
  const c = size / 2;
  const hand = (deg: number | Animated.AnimatedInterpolation<string>, len: number, thick: number, color: string) => (
    <Animated.View
      style={{
        position: 'absolute',
        left: c - thick / 2,
        top: c - len,
        width: thick,
        height: len,
        borderRadius: thick,
        backgroundColor: color,
        transformOrigin: '50% 100%',
        transform: [{ rotate: typeof deg === 'number' ? `${deg}deg` : deg }],
      }}
    />
  );
  const minutes = now.getMinutes() + now.getSeconds() / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  return (
    <>
      {hand(hours * 30, size * 0.22, Math.max(2, size * 0.05), '#2a211b')}
      {hand(minutes * 6, size * 0.32, Math.max(1.5, size * 0.035), '#2a211b')}
      {hand(Animated.modulo(Animated.add(sweep, start), 1).interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }), size * 0.34, 1, '#b8362c')}
      <View style={{ position: 'absolute', left: c - 2.5, top: c - 2.5, width: 5, height: 5, borderRadius: 3, backgroundColor: '#2a211b' }} />
    </>
  );
}

/** A soft warm glow around a lamp that gently breathes. */
function LampGlow({ x, y, r }: { x: number; y: number; r: number }) {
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
        backgroundColor: '#ffd88a',
        opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.14, 0.24, 0.14] }),
      }}
    />
  );
}

/** A potted plant's leaves, swaying a little in the air of the room. */
function SwayingLeaves({ w, h, scale }: { w: number; h: number; scale: number }) {
  const t = useLoop(7000);
  const leaves = [
    [-50, 0.62, 0.42],
    [-25, 0.52, 0.5],
    [-5, 0.48, 0.56],
    [18, 0.5, 0.52],
    [42, 0.58, 0.46],
    [-38, 0.4, 0.34],
    [30, 0.4, 0.36],
  ];
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: w * scale,
        height: h * 0.72 * scale,
        transformOrigin: '50% 100%',
        transform: [{ skewX: t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: ['0deg', '3deg', '0deg', '-2.5deg', '0deg'] }) }],
      }}>
      <Svg width={w * scale} height={h * 0.72 * scale} viewBox={`0 0 ${w} ${h * 0.72}`} style={{ overflow: 'visible' }}>
        {leaves.map(([deg, len, wide], i) => {
          const L = h * (len as number);
          return (
            <G key={i} transform={`rotate(${deg} ${w / 2} ${h * 0.7})`}>
              <Path d={`M${w / 2} ${h * 0.7} Q ${w / 2 - w * (wide as number) * 0.45} ${h * 0.7 - L * 0.6} ${w / 2} ${h * 0.7 - L} Q ${w / 2 + w * (wide as number) * 0.45} ${h * 0.7 - L * 0.6} ${w / 2} ${h * 0.7} Z`} fill={i % 2 ? '#3f7a34' : '#5a9a44'} />
              <Line x1={w / 2} y1={h * 0.7} x2={w / 2} y2={h * 0.7 - L * 0.95} stroke="#2e5a26" strokeWidth={0.8} />
            </G>
          );
        })}
      </Svg>
    </Animated.View>
  );
}

/** A cat curled up asleep, breathing slowly. */
function SleepingCat({ w, h, scale }: { w: number; h: number; scale: number }) {
  const t = useLoop(3600);
  const fur = '#3a3330';
  return (
    <>
      <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 2} ry={3.5} fill="#000" opacity={0.3} />
        <Path d={`M${w * 0.12} ${h * 0.86} Q ${w * 0.02} ${h * 0.96} ${w * 0.3} ${h - 3} L${w * 0.86} ${h - 3} Q ${w * 1.02} ${h * 0.9} ${w * 0.8} ${h * 0.86}`} stroke={fur} strokeWidth={6} fill="none" strokeLinecap="round" />
      </Svg>
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: w * scale,
          height: h * scale,
          transformOrigin: '50% 100%',
          transform: [{ scaleY: t.interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 1.05, 1] }) }],
        }}>
        <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`}>
          <Ellipse cx={w * 0.52} cy={h * 0.62} rx={w * 0.4} ry={h * 0.36} fill={fur} />
          <Ellipse cx={w * 0.46} cy={h * 0.5} rx={w * 0.22} ry={h * 0.16} fill="#4a423e" opacity={0.6} />
          <Circle cx={w * 0.2} cy={h * 0.6} r={h * 0.25} fill={fur} />
          <Path d={`M${w * 0.1} ${h * 0.46} L${w * 0.1} ${h * 0.22} L${w * 0.2} ${h * 0.38} Z M${w * 0.22} ${h * 0.38} L${w * 0.3} ${h * 0.2} L${w * 0.32} ${h * 0.44} Z`} fill={fur} />
          <Path d={`M${w * 0.12} ${h * 0.6} q 3 2 6 0 M${w * 0.22} ${h * 0.6} q 3 2 6 0`} stroke="#c9b88a" strokeWidth={1} fill="none" />
          <Path d={`M${w * 0.8} ${h * 0.82} Q ${w * 0.6} ${h * 0.98} ${w * 0.3} ${h * 0.86}`} stroke="#2a2422" strokeWidth={5} fill="none" strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </>
  );
}
