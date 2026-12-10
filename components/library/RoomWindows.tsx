// Windows for the podium room: the plain sash window, an arched one, a round one, a tall paned one,
// a pointed gothic one in stone and a stained-glass one. Each looks out on the same countryside, at
// the reader's own time of day, with the room's weather in the glass.
import type { ReactNode } from 'react';
import type { Animated } from 'react-native';
import { Circle, ClipPath, Ellipse, FeGaussianBlur, Filter, G, Line, Path, Rect } from 'react-native-svg';

import { curtainColor, shade, type Design, type RoomItemKind, type Wood } from '@/lib/design';

import { curtains } from './Curtain';
import { SkyLife, Weather } from './RoomLife';
import { countryside } from './windowViews';

export type WindowKind = Extract<RoomItemKind, 'window' | 'arched_window' | 'round_window' | 'tall_window' | 'gothic_window' | 'stained_window'>;

export const WINDOW_SIZE: Record<WindowKind, { w: number; h: number }> = {
  window: { w: 100, h: 132 },
  arched_window: { w: 96, h: 150 },
  round_window: { w: 90, h: 90 },
  tall_window: { w: 80, h: 172 },
  gothic_window: { w: 76, h: 160 },
  stained_window: { w: 90, h: 144 },
};

export const isWindowKind = (k: RoomItemKind): k is WindowKind => k in WINDOW_SIZE;

/** The time of day outside, by the reader's own clock. */
export function timeNow(): 'day' | 'dusk' | 'night' {
  const hour = new Date().getHours();
  if (hour >= 8 && hour < 17) return 'day';
  if ((hour >= 17 && hour < 20) || (hour >= 6 && hour < 8)) return 'dusk';
  return 'night';
}

type Shape = 'rect' | 'arch' | 'round' | 'pointed';

/** The outline of a pane of `shape` filling the box. */
function outline(shape: Shape, x: number, y: number, w: number, h: number) {
  const r = w / 2;
  switch (shape) {
    case 'rect':
      return `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
    case 'arch':
      return `M${x} ${y + h} V${y + r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h} Z`;
    case 'round':
      return `M${x + r} ${y} A ${r} ${r} 0 1 1 ${x + r} ${y + w} A ${r} ${r} 0 1 1 ${x + r} ${y} Z`;
    case 'pointed':
      return `M${x} ${y + h} V${y + w * 0.85} Q ${x} ${y + w * 0.2} ${x + r} ${y} Q ${x + w} ${y + w * 0.2} ${x + w} ${y + w * 0.85} V${y + h} Z`;
  }
}

type Ctx = { id: (n: string) => string; wood: Wood; design: Design; scale: number; clock: Animated.Value };

export function windowItem(kind: WindowKind, { id, wood, design, scale, clock }: Ctx): { art: ReactNode; defs: ReactNode; live: ReactNode } {
  const { w, h } = WINDOW_SIZE[kind];
  const time = timeNow();
  const stone = { base: '#b9b1a5', dark: '#7c746a', light: '#d6cfc4' };

  // The glass, the frame round it, whether it has a sill, and how the sky moves in it.
  const spec = {
    window: { shape: 'rect', b: 10, sill: true, frame: wood.base, edge: wood.dark, curtains: true },
    arched_window: { shape: 'arch', b: 9, sill: true, frame: wood.base, edge: wood.dark, curtains: true },
    round_window: { shape: 'round', b: 9, sill: false, frame: wood.base, edge: wood.dark, curtains: false },
    tall_window: { shape: 'rect', b: 8, sill: true, frame: '#f1ebe0', edge: '#bdb3a2', curtains: true },
    gothic_window: { shape: 'pointed', b: 9, sill: true, frame: stone.base, edge: stone.dark, curtains: false },
    stained_window: { shape: 'arch', b: 8, sill: true, frame: stone.base, edge: stone.dark, curtains: false },
  }[kind] as { shape: Shape; b: number; sill: boolean; frame: string; edge: string; curtains: boolean };

  const { b, shape } = spec;
  const gx = b;
  const gy = b;
  const gw = w - b * 2;
  const gh = h - b - (spec.sill ? 16 : b);
  const pane = outline(shape, gx, gy, gw, gh);
  const outer = outline(shape, 0, 0, w, spec.sill ? h - 8 : h);
  const view = countryside(gx, gy, gw, gh, id, time);
  const sillWood = shape === 'pointed' || kind === 'stained_window' ? stone : wood;
  const bar = kind === 'tall_window' ? '#e8e0d2' : spec.edge;

  // What divides the glass.
  let bars: ReactNode = null;
  if (kind === 'window') {
    bars = (
      <>
        <Line x1={gx + gw / 2} y1={gy} x2={gx + gw / 2} y2={gy + gh} stroke={bar} strokeWidth={3.5} />
        <Line x1={gx} y1={gy + gh * 0.48} x2={gx + gw} y2={gy + gh * 0.48} stroke={bar} strokeWidth={3.5} />
      </>
    );
  } else if (kind === 'arched_window') {
    const r = gw / 2;
    const c = { x: gx + r, y: gy + r };
    bars = (
      <>
        <Line x1={c.x} y1={gy} x2={c.x} y2={gy + gh} stroke={bar} strokeWidth={3} />
        <Line x1={gx} y1={c.y} x2={gx + gw} y2={c.y} stroke={bar} strokeWidth={3} />
        <Line x1={gx} y1={gy + r + (gh - r) * 0.55} x2={gx + gw} y2={gy + r + (gh - r) * 0.55} stroke={bar} strokeWidth={3} />
        {[45, 135].map((a) => (
          <Line key={a} x1={c.x} y1={c.y} x2={c.x + r * Math.cos((a * Math.PI) / 180)} y2={c.y - r * Math.sin((a * Math.PI) / 180)} stroke={bar} strokeWidth={2.4} />
        ))}
        <Circle cx={c.x} cy={c.y} r={r * 0.3} fill="none" stroke={bar} strokeWidth={2.4} />
      </>
    );
  } else if (kind === 'round_window') {
    const r = gw / 2;
    bars = (
      <>
        <Line x1={gx + r} y1={gy} x2={gx + r} y2={gy + gw} stroke={bar} strokeWidth={3} />
        <Line x1={gx} y1={gy + r} x2={gx + gw} y2={gy + r} stroke={bar} strokeWidth={3} />
        <Circle cx={gx + r} cy={gy + r} r={r * 0.42} fill="none" stroke={bar} strokeWidth={2.6} />
      </>
    );
  } else if (kind === 'tall_window') {
    bars = (
      <>
        <Line x1={gx + gw / 2} y1={gy} x2={gx + gw / 2} y2={gy + gh} stroke={bar} strokeWidth={3} />
        {[0.25, 0.5, 0.75].map((f) => <Line key={f} x1={gx} y1={gy + gh * f} x2={gx + gw} y2={gy + gh * f} stroke={bar} strokeWidth={f === 0.5 ? 3.6 : 2.4} />)}
      </>
    );
  } else if (kind === 'gothic_window') {
    // Diamond leading, and a stone mullion splitting it into two lancets.
    const lines: ReactNode[] = [];
    for (let k = -gh; k < gw + gh; k += 11) {
      lines.push(<Line key={`a${k}`} x1={gx + k} y1={gy} x2={gx + k - gh} y2={gy + gh} stroke="#2e2a26" strokeWidth={0.7} opacity={0.75} />);
      lines.push(<Line key={`b${k}`} x1={gx + k - gh} y1={gy} x2={gx + k} y2={gy + gh} stroke="#2e2a26" strokeWidth={0.7} opacity={0.75} />);
    }
    bars = (
      <>
        {lines}
        <Rect x={gx + gw / 2 - 2} y={gy + gw * 0.5} width={4} height={gh - gw * 0.5} fill={stone.base} stroke={stone.dark} strokeWidth={0.6} />
        <Circle cx={gx + gw / 2} cy={gy + gw * 0.42} r={gw * 0.16} fill="none" stroke={stone.base} strokeWidth={3} />
      </>
    );
  } else if (kind === 'stained_window') {
    // Coloured panes in lead, with a rose at the top of the arch.
    const colors = ['#b8243a', '#2a5ab8', '#e0a62a', '#2f8a52', '#7a3a9a', '#d8642a'];
    const r = gw / 2;
    const rows = 6;
    const panes: ReactNode[] = [];
    const rowH = (gh - r) / rows;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < 3; col++) {
        panes.push(<Rect key={`${row}-${col}`} x={gx + (gw / 3) * col} y={gy + r + rowH * row} width={gw / 3} height={rowH} fill={colors[(row * 2 + col * 5) % colors.length]} opacity={0.72} />);
      }
    }
    const c = { x: gx + r, y: gy + r };
    const petals = Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 8);
    bars = (
      <>
        {panes}
        <Path d={`M${gx} ${c.y} A ${r} ${r} 0 0 1 ${gx + gw} ${c.y} Z`} fill="#2a5ab8" opacity={0.6} />
        {petals.map((a, k) => (
          <Path key={k} d={`M${c.x} ${c.y} L${c.x + r * Math.cos(-a)} ${c.y + r * Math.sin(-a)} A ${r} ${r} 0 0 0 ${c.x + r * Math.cos(-a - Math.PI / 8)} ${c.y + r * Math.sin(-a - Math.PI / 8)} Z`} fill={colors[k % colors.length]} opacity={0.75} stroke="#1e1a18" strokeWidth={1} />
        ))}
        <Circle cx={c.x} cy={c.y} r={r * 0.28} fill="#f1c24a" opacity={0.85} stroke="#1e1a18" strokeWidth={1.2} />
        {[1, 2].map((k) => <Line key={k} x1={gx + (gw / 3) * k} y1={c.y} x2={gx + (gw / 3) * k} y2={gy + gh} stroke="#1e1a18" strokeWidth={1.2} />)}
        {Array.from({ length: rows + 1 }, (_, k) => <Line key={`r${k}`} x1={gx} y1={gy + r + rowH * k} x2={gx + gw} y2={gy + r + rowH * k} stroke="#1e1a18" strokeWidth={1.2} />)}
      </>
    );
  }

  const defs = (
    <>
      {view.defs}
      <ClipPath id={id('pane')}>
        <Path d={pane} />
      </ClipPath>
      <Filter id={id('soft')} x="-5%" y="-5%" width="110%" height="110%">
        <FeGaussianBlur stdDeviation={0.45} />
      </Filter>
    </>
  );

  const art = (
    <G>
      <Path d={outer} fill="#000" opacity={0.2} transform="translate(2 3)" />
      <Path d={outer} fill={spec.frame} stroke={spec.edge} strokeWidth={1.2} />
      {/* a moulding round the opening */}
      <Path d={outline(shape, gx - 3, gy - 3, gw + 6, gh + 6)} fill="none" stroke={shade(spec.frame, 0.25)} strokeWidth={1} opacity={0.8} />
      <G clipPath={`url(#${id('pane')})`}>
        <G filter={`url(#${id('soft')})`}>{view.body}</G>
        {bars}
        <Path d={`M${gx + gw * 0.1} ${gy + gh} L${gx + gw * 0.5} ${gy} L${gx + gw * 0.62} ${gy} L${gx + gw * 0.22} ${gy + gh} Z`} fill="#fff" opacity={0.08} />
      </G>
      <Path d={pane} fill="none" stroke="#000" strokeOpacity={0.3} strokeWidth={2} />
      {kind === 'round_window' && <Ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 1} ry={h / 2 - 1} fill="none" stroke={shade(wood.light, 0.1)} strokeWidth={1.2} opacity={0.7} />}
      {spec.sill && <Rect x={-4} y={h - 14} width={w + 6} height={9} rx={1.5} fill={sillWood.light} stroke={sillWood.dark} strokeWidth={1} />}
      {/* the room's curtains, drawn at twice size and halved so the fabric's detail suits a small window */}
      {spec.curtains && (
        <G transform="scale(0.5)">
          {curtains({ style: design.curtains.style, color: curtainColor(design), x: 0, y: 20, w: w * 2 - 4, h: h * 2 - 52, id: id('cu'), rod: wood, margin: 20 })}
        </G>
      )}
    </G>
  );

  // Coloured glass hides the sky; the others show it moving, or the room's weather.
  let live: ReactNode = null;
  if (kind !== 'stained_window') {
    const glass = { x: gx * scale, y: gy * scale, w: gw * scale, h: gh * scale, shape: shape === 'round' ? ('round' as const) : shape === 'rect' ? ('rect' as const) : ('arch' as const) };
    live =
      design.weather !== 'clear' ? (
        <Weather kind={design.weather} glass={glass} clock={clock} />
      ) : (
        <SkyLife scene={{ ...glass, sky: `country_${time}` }} glass={glass} clock={clock} />
      );
  }
  return { art, defs, live };
}
