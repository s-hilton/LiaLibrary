// The door to the library, drawn: its shape, wood or paint with real grain, what's on its face
// (raised panels, planks with iron straps, ledged boards, glass panes or carving), its hinges,
// handle and knocker, and a name plaque. Used by the door that opens at launch and its previews.
import { useId, type ReactNode } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { HARDWARE, shade, WOODS, type Design, type DoorPlaqueId, type DoorStyleId } from '@/lib/design';
import { serif } from '@/lib/fonts';

import { lightDefs, woodDefs } from './materials';

export type LeafSide = 'full' | 'left' | 'right';
type Door = Design['door'];

/**
 * A door leaf's outline, `w` by `h`, inset by `o` on the sides and top (for the line panels follow).
 * A double door's leaves are the two halves of one gently arched pair.
 */
export function leafPath(style: DoorStyleId, w: number, h: number, side: LeafSide, o = 0) {
  const W = w - o * 2;
  const H = h - o;
  const p = (x: number, y: number) => `${(x + o).toFixed(1)} ${(y + o).toFixed(1)}`;
  if (style === 'double') {
    return side === 'left'
      ? `M${p(0, H)} L${p(0, W * 0.35)} Q ${p(W * 0.4, W * 0.05)} ${p(W, 0)} L${p(W, H)} Z`
      : `M${p(0, 0)} Q ${p(W * 0.6, W * 0.05)} ${p(W, W * 0.35)} L${p(W, H)} L${p(0, H)} Z`;
  }
  if (style === 'arched') return `M${p(0, H)} L${p(0, W / 2)} A ${W / 2} ${W / 2} 0 0 1 ${p(W, W / 2)} L${p(W, H)} Z`;
  if (style === 'gothic') return `M${p(0, H)} L${p(0, W * 0.6)} Q ${p(0, W * 0.15)} ${p(W / 2, 0)} Q ${p(W, W * 0.15)} ${p(W, W * 0.6)} L${p(W, H)} Z`;
  if (style === 'tudor') {
    const r = W * 0.24;
    return `M${p(0, H)} L${p(0, r)} Q ${p(0, r * 0.3)} ${p(W * 0.3, r * 0.12)} L${p(W / 2, 0)} L${p(W * 0.7, r * 0.12)} Q ${p(W, r * 0.3)} ${p(W, r)} L${p(W, H)} Z`;
  }
  if (style === 'ogee') {
    return `M${p(0, H)} L${p(0, W * 0.55)} Q ${p(0, W * 0.3)} ${p(W * 0.25, W * 0.26)} Q ${p(W * 0.46, W * 0.22)} ${p(W / 2, 0)} Q ${p(W * 0.54, W * 0.22)} ${p(W * 0.75, W * 0.26)} Q ${p(W, W * 0.3)} ${p(W, W * 0.55)} L${p(W, H)} Z`;
  }
  return `M${p(0, 0)} L${p(W, 0)} L${p(W, H)} L${p(0, H)} Z`;
}

/** Outline of the whole doorway (both leaves together for double doors). */
export function doorwayPath(style: DoorStyleId, w: number, h: number) {
  if (style === 'double') return `M0 ${h} L0 ${w * 0.175} Q ${w * 0.2} ${w * 0.025} ${w / 2} 0 Q ${w * 0.8} ${w * 0.025} ${w} ${w * 0.175} L${w} ${h} Z`;
  return leafPath(style, w, h, 'full');
}

/** How far down a leaf's edges its shaped top reaches: below this the leaf is full width. */
function shoulder(style: DoorStyleId, w: number) {
  return style === 'arched' ? w / 2 : style === 'gothic' ? w * 0.6 : style === 'tudor' ? w * 0.24 : style === 'ogee' ? w * 0.55 : style === 'double' ? w * 0.35 : 0;
}

const metalOf = (door: Door) => HARDWARE[door.hardware].color;

/** Gradients for metal hardware and glass, made once per drawing. */
function hardwareDefs(id: (s: string) => string, metal: string) {
  return [
    <LinearGradient key="m" id={id('metal')} x1="0" y1="0" x2="1" y2="1">
      <Stop offset="0" stopColor={shade(metal, 0.5)} />
      <Stop offset="0.45" stopColor={metal} />
      <Stop offset="1" stopColor={shade(metal, -0.45)} />
    </LinearGradient>,
    <RadialGradient key="k" id={id('knob')} cx="38%" cy="32%" r="70%">
      <Stop offset="0" stopColor={shade(metal, 0.75)} />
      <Stop offset="0.35" stopColor={metal} />
      <Stop offset="1" stopColor={shade(metal, -0.5)} />
    </RadialGradient>,
    <RadialGradient key="g" id={id('glass')} cx="50%" cy="78%" r="85%">
      <Stop offset="0" stopColor="#ffd98a" stopOpacity={0.95} />
      <Stop offset="0.45" stopColor="#c27a2a" stopOpacity={0.9} />
      <Stop offset="1" stopColor="#2a160a" />
    </RadialGradient>,
    <LinearGradient key="s" id={id('sheen')} x1="0" y1="0" x2="1" y2="1">
      <Stop offset="0" stopColor="#fff" stopOpacity={0} />
      <Stop offset="0.42" stopColor="#fff" stopOpacity={0} />
      <Stop offset="0.5" stopColor="#fff" stopOpacity={0.22} />
      <Stop offset="0.58" stopColor="#fff" stopOpacity={0} />
      <Stop offset="1" stopColor="#fff" stopOpacity={0} />
    </LinearGradient>,
  ];
}

/** A raised-and-fielded panel: a flat field framed by bevels catching light from the upper left. */
function RaisedPanel({ x, y, w, h, u, field, keyName }: { x: number; y: number; w: number; h: number; u: number; field: string; keyName: string }) {
  if (w <= 2 || h <= 2) return null;
  const b = Math.max(1.5, Math.min(w, h) * 0.16, 0);
  const pts = (a: number[]) => a.map((n) => n.toFixed(1)).join(' ');
  return (
    <G key={keyName}>
      {/* the moulding the panel sits in: a shadow on its upper and left side */}
      <Rect x={x - 1.5 * u} y={y - 1.5 * u} width={w + 3 * u} height={h + 3 * u} fill="#000" opacity={0.28} />
      <Rect x={x} y={y} width={w + 1.2 * u} height={h + 1.2 * u} fill="#fff4dc" opacity={0.12} />
      <Rect x={x} y={y} width={w} height={h} fill={field} />
      <Polygon points={pts([x, y, x + w, y, x + w - b, y + b, x + b, y + b])} fill="#fff6e0" opacity={0.2} />
      <Polygon points={pts([x, y, x + b, y + b, x + b, y + h - b, x, y + h])} fill="#fff6e0" opacity={0.1} />
      <Polygon points={pts([x, y + h, x + b, y + h - b, x + w - b, y + h - b, x + w, y + h])} fill="#000" opacity={0.3} />
      <Polygon points={pts([x + w, y, x + w, y + h, x + w - b, y + h - b, x + w - b, y + b])} fill="#000" opacity={0.2} />
      {/* the crisp edge where the bevel meets the field */}
      <Rect x={x + b} y={y + b} width={Math.max(0, w - b * 2)} height={Math.max(0, h - b * 2)} fill="none" stroke="#000" strokeOpacity={0.18} strokeWidth={0.8 * u} />
    </G>
  );
}

/** A carved rosette: petals round a boss. */
function Rosette({ cx, cy, r, keyName }: { cx: number; cy: number; r: number; keyName: string }) {
  return (
    <G key={keyName}>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <Ellipse key={i} cx={cx + Math.cos(a) * r * 0.55} cy={cy + Math.sin(a) * r * 0.55} rx={r * 0.42} ry={r * 0.22} transform={`rotate(${(a * 180) / Math.PI} ${cx + Math.cos(a) * r * 0.55} ${cy + Math.sin(a) * r * 0.55})`} fill="#000" opacity={0.16} />;
      })}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 - 0.12;
        return <Ellipse key={`l${i}`} cx={cx + Math.cos(a) * r * 0.5} cy={cy + Math.sin(a) * r * 0.5} rx={r * 0.3} ry={r * 0.12} transform={`rotate(${(a * 180) / Math.PI} ${cx + Math.cos(a) * r * 0.5} ${cy + Math.sin(a) * r * 0.5})`} fill="#fff6e0" opacity={0.26} />;
      })}
      <Circle cx={cx} cy={cy} r={r * 0.24} fill="#000" opacity={0.3} />
      <Circle cx={cx - r * 0.05} cy={cy - r * 0.05} r={r * 0.16} fill="#fff6e0" opacity={0.3} />
    </G>
  );
}

/** A round-headed arch carved into a panel's field: a groove dark on its lower side, catching light above. */
function CarvedArch({ x, y, w, h, u, keyName }: { x: number; y: number; w: number; h: number; u: number; keyName: string }) {
  const r = w / 2;
  const d = `M${x} ${y + h} L${x} ${y + r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} L${x + w} ${y + h} Z`;
  return (
    <G key={keyName}>
      <Path d={d} fill="none" stroke="#000" strokeOpacity={0.4} strokeWidth={2.2 * u} transform={`translate(${0.8 * u} ${0.8 * u})`} />
      <Path d={d} fill="none" stroke="#fff6e0" strokeOpacity={0.28} strokeWidth={1.2 * u} />
      <Path d={d} fill="#000" opacity={0.08} />
    </G>
  );
}

/** Upright boards with dark joints, each a slightly different tone, as a plank door is made. */
function Boards({ w, h, n, u }: { w: number; h: number; n: number; u: number }) {
  const bw = w / n;
  return (
    <G>
      {Array.from({ length: n }, (_, i) => (
        <G key={i}>
          <Rect x={i * bw} y={0} width={bw} height={h} fill={i % 2 ? '#000' : '#fff6e0'} opacity={[0.04, 0.06, 0.03, 0.08, 0.05][i % 5]} />
          {i > 0 && <Rect x={i * bw - 0.9 * u} y={0} width={1.8 * u} height={h} fill="#000" opacity={0.45} />}
          {i > 0 && <Rect x={i * bw + 0.9 * u} y={0} width={0.9 * u} height={h} fill="#fff6e0" opacity={0.16} />}
        </G>
      ))}
    </G>
  );
}

/** A long iron strap hinge from the hinge edge, ending in a round finial, held by rivets. */
function StrapHinge({ y, w, u, fromLeft, metal, keyName }: { y: number; w: number; u: number; fromLeft: boolean; metal: string; keyName: string }) {
  const t = Math.max(2.5, 8 * u);
  const len = w * 0.78;
  const x0 = fromLeft ? 0 : w;
  const dir = fromLeft ? 1 : -1;
  const end = x0 + dir * len;
  const d = `M${x0} ${y - t / 2} L${end - dir * t} ${y - t * 0.32} L${end - dir * t} ${y + t * 0.32} L${x0} ${y + t / 2} Z`;
  return (
    <G key={keyName}>
      <Path d={d} fill="#000" opacity={0.3} transform={`translate(${u} ${1.5 * u})`} />
      <Path d={d} fill={metal} />
      <Circle cx={end - dir * t * 0.4} cy={y} r={t * 0.62} fill={metal} />
      {Array.from({ length: 4 }, (_, i) => {
        const x = x0 + dir * (t + (i * (len - t * 2)) / 3);
        return (
          <G key={i}>
            <Circle cx={x} cy={y} r={t * 0.17} fill="#000" opacity={0.45} />
            <Circle cx={x - t * 0.05} cy={y - t * 0.06} r={t * 0.09} fill="#fff" opacity={0.35} />
          </G>
        );
      })}
    </G>
  );
}

/** A plank laid across the boards (the ledges of a ledged-and-braced door), lit from above. */
function Ledge({ x, y, w, h, grain, keyName }: { x: number; y: number; w: number; h: number; grain: string; keyName: string }) {
  return (
    <G key={keyName}>
      <Rect x={x} y={y + h} width={w} height={h * 0.22} fill="#000" opacity={0.3} />
      <Rect x={x} y={y} width={w} height={h} fill={grain} />
      <Rect x={x} y={y} width={w} height={h * 0.14} fill="#fff6e0" opacity={0.25} />
      <Rect x={x} y={y + h * 0.82} width={w} height={h * 0.18} fill="#000" opacity={0.22} />
    </G>
  );
}

function Keyhole({ x, y, u, metal }: { x: number; y: number; u: number; metal: string }) {
  return (
    <G>
      <Ellipse cx={x} cy={y} rx={3.6 * u} ry={5.6 * u} fill={metal} stroke="#000" strokeOpacity={0.3} strokeWidth={0.5 * u} />
      <Circle cx={x} cy={y - 1.2 * u} r={1.2 * u} fill="#120a05" />
      <Path d={`M${x - 0.8 * u} ${y - 1 * u} L${x + 0.8 * u} ${y - 1 * u} L${x + 1.2 * u} ${y + 2.6 * u} L${x - 1.2 * u} ${y + 2.6 * u} Z`} fill="#120a05" />
    </G>
  );
}

/** The handle on the latch edge: knob, lever, iron ring latch or a bar pull, with a keyhole. */
function Handle({ x, y, u, toward, door, metal, knob }: { x: number; y: number; u: number; toward: 1 | -1; door: Door; metal: string; knob: string }) {
  const rim = shade(metalOf(door), -0.5);
  switch (door.handle) {
    case 'lever':
      return (
        <G>
          <Rect x={x - 4.5 * u} y={y - 16 * u} width={9 * u} height={40 * u} rx={4.5 * u} fill={metal} stroke={rim} strokeWidth={0.5 * u} />
          <Circle cx={x} cy={y} r={3.4 * u} fill={knob} />
          <Rect x={toward > 0 ? x : x - 22 * u} y={y - 2.4 * u} width={22 * u} height={4.8 * u} rx={2.4 * u} fill="#000" opacity={0.3} transform={`translate(${u} ${2 * u})`} />
          <Rect x={toward > 0 ? x : x - 22 * u} y={y - 2.4 * u} width={22 * u} height={4.8 * u} rx={2.4 * u} fill={knob} />
          <Circle cx={x} cy={y + 15 * u} r={1.3 * u} fill="#120a05" />
          <Rect x={x - 0.8 * u} y={y + 15 * u} width={1.6 * u} height={3.4 * u} fill="#120a05" />
        </G>
      );
    case 'ring':
      return (
        <G>
          <Circle cx={x} cy={y} r={6 * u} fill={metal} stroke={rim} strokeWidth={0.5 * u} />
          <Circle cx={x + u} cy={y + 12.5 * u} r={9 * u} fill="none" stroke="#000" strokeOpacity={0.3} strokeWidth={2.8 * u} />
          <Circle cx={x} cy={y + 11 * u} r={9 * u} fill="none" stroke={knob} strokeWidth={2.8 * u} />
          <Circle cx={x} cy={y} r={2.4 * u} fill={knob} />
          <Keyhole x={x} y={y + 30 * u} u={u} metal={metal} />
        </G>
      );
    case 'pull':
      return (
        <G>
          <Rect x={x - 2.4 * u + 1.5 * u} y={y - 26 * u + 2 * u} width={4.8 * u} height={56 * u} rx={2.4 * u} fill="#000" opacity={0.3} />
          <Circle cx={x} cy={y - 20 * u} r={2.6 * u} fill={metal} />
          <Circle cx={x} cy={y + 24 * u} r={2.6 * u} fill={metal} />
          <Rect x={x - 2.4 * u} y={y - 26 * u} width={4.8 * u} height={56 * u} rx={2.4 * u} fill={metal} stroke={rim} strokeWidth={0.4 * u} />
          <Rect x={x - 1 * u} y={y - 24 * u} width={1.2 * u} height={52 * u} rx={0.6 * u} fill="#fff" opacity={0.35} />
          <Circle cx={x} cy={y + 40 * u} r={3.4 * u} fill={knob} />
          <Rect x={x - 0.6 * u} y={y + 37.6 * u} width={1.2 * u} height={4.8 * u} fill="#120a05" opacity={0.7} />
        </G>
      );
    default:
      return (
        <G>
          <Circle cx={x} cy={y} r={7.5 * u} fill={metal} stroke={rim} strokeWidth={0.5 * u} />
          <Circle cx={x + 1.2 * u} cy={y + 2 * u} r={6 * u} fill="#000" opacity={0.3} />
          <Circle cx={x} cy={y} r={6 * u} fill={knob} />
          <Keyhole x={x} y={y + 17 * u} u={u} metal={metal} />
        </G>
      );
  }
}

/** A knocker (iron ring, lion's head holding a ring) or a wreath, hung at eye level. */
function Knocker({ x, y, u, door, metal, knob, top }: { x: number; y: number; u: number; door: Door; metal: string; knob: string; top: number }) {
  const rim = shade(HARDWARE[door.knockerMetal ?? door.hardware].color, -0.5);
  if (door.knocker === 'ring') {
    return (
      <G>
        <Circle cx={x} cy={y} r={6.5 * u} fill={metal} stroke={rim} strokeWidth={0.5 * u} />
        <Circle cx={x} cy={y + 30 * u} r={3 * u} fill={knob} />
        <Circle cx={x + 1.2 * u} cy={y + 16 * u} r={14 * u} fill="none" stroke="#000" strokeOpacity={0.3} strokeWidth={3.4 * u} />
        <Circle cx={x} cy={y + 14.5 * u} r={14 * u} fill="none" stroke={knob} strokeWidth={3.4 * u} />
        <Circle cx={x} cy={y} r={2.8 * u} fill={knob} />
      </G>
    );
  }
  if (door.knocker === 'lion') {
    const r = 15 * u;
    return (
      <G>
        <Circle cx={x + 1.5 * u} cy={y + 2 * u} r={r} fill="#000" opacity={0.3} />
        <Circle cx={x} cy={y} r={r} fill={metal} />
        {Array.from({ length: 18 }, (_, i) => {
          const a = (i / 18) * Math.PI * 2;
          return <Path key={i} d={`M${x + Math.cos(a) * r * 0.62} ${y + Math.sin(a) * r * 0.62} L${x + Math.cos(a) * r * 0.98} ${y + Math.sin(a) * r * 0.98}`} stroke={rim} strokeOpacity={0.55} strokeWidth={1.1 * u} />;
        })}
        <Ellipse cx={x} cy={y + r * 0.05} rx={r * 0.56} ry={r * 0.64} fill={knob} />
        {/* brow, eyes, muzzle */}
        <Path d={`M${x - r * 0.38} ${y - r * 0.18} Q ${x} ${y - r * 0.4} ${x + r * 0.38} ${y - r * 0.18}`} stroke={rim} strokeWidth={1 * u} fill="none" opacity={0.7} />
        <Circle cx={x - r * 0.2} cy={y - r * 0.08} r={r * 0.07} fill="#120a05" />
        <Circle cx={x + r * 0.2} cy={y - r * 0.08} r={r * 0.07} fill="#120a05" />
        <Path d={`M${x - r * 0.12} ${y + r * 0.12} L${x + r * 0.12} ${y + r * 0.12} L${x} ${y + r * 0.26} Z`} fill={rim} opacity={0.8} />
        <Path d={`M${x} ${y + r * 0.26} L${x} ${y + r * 0.36} M${x - r * 0.18} ${y + r * 0.42} Q ${x} ${y + r * 0.3} ${x + r * 0.18} ${y + r * 0.42}`} stroke={rim} strokeWidth={0.9 * u} fill="none" opacity={0.7} />
        {/* the ring in its mouth */}
        <Circle cx={x + 1.2 * u} cy={y + r * 1.02 + 2 * u} r={r * 0.78} fill="none" stroke="#000" strokeOpacity={0.3} strokeWidth={3 * u} />
        <Circle cx={x} cy={y + r * 1.02} r={r * 0.78} fill="none" stroke={knob} strokeWidth={3 * u} />
      </G>
    );
  }
  if (door.knocker === 'wreath') {
    const r = 22 * u;
    const greens = ['#2f5e2f', '#3f7a3a', '#24502a', '#4b8a44'];
    return (
      <G>
        {/* the ribbon it hangs from, over the top of the door */}
        <Rect x={x - 1.6 * u} y={top} width={3.2 * u} height={Math.max(0, y - r - top)} fill="#a5232b" />
        <Circle cx={x + 2 * u} cy={y + 3 * u} r={r} fill="none" stroke="#000" strokeOpacity={0.28} strokeWidth={r * 0.55} />
        {Array.from({ length: 30 }, (_, i) => {
          const a = (i / 30) * Math.PI * 2;
          const rr = r + ((i * 7) % 5 - 2) * u;
          const cx = x + Math.cos(a) * rr;
          const cy = y + Math.sin(a) * rr;
          return <Ellipse key={i} cx={cx} cy={cy} rx={r * 0.3} ry={r * 0.13} transform={`rotate(${(a * 180) / Math.PI + 50 + (i % 3) * 25} ${cx} ${cy})`} fill={greens[i % greens.length]} />;
        })}
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2 + 0.3;
          return <Circle key={`b${i}`} cx={x + Math.cos(a) * r * (0.92 + (i % 2) * 0.2)} cy={y + Math.sin(a) * r * (0.92 + (i % 2) * 0.2)} r={2.2 * u} fill="#c8262f" />;
        })}
        {/* the bow */}
        <Path d={`M${x} ${y + r} Q ${x - 12 * u} ${y + r - 9 * u} ${x - 11 * u} ${y + r + 3 * u} Q ${x - 6 * u} ${y + r + 5 * u} ${x} ${y + r} Q ${x + 6 * u} ${y + r + 5 * u} ${x + 11 * u} ${y + r + 3 * u} Q ${x + 12 * u} ${y + r - 9 * u} ${x} ${y + r} Z`} fill="#b7232c" />
        <Path d={`M${x - 1.5 * u} ${y + r + 1.5 * u} L${x - 7 * u} ${y + r + 17 * u} L${x - 3 * u} ${y + r + 15 * u} Z M${x + 1.5 * u} ${y + r + 1.5 * u} L${x + 7 * u} ${y + r + 17 * u} L${x + 3 * u} ${y + r + 15 * u} Z`} fill="#8f1a22" />
        <Circle cx={x} cy={y + r + 1 * u} r={2.4 * u} fill="#8f1a22" />
      </G>
    );
  }
  return null;
}

const PLAQUE_LOOK: Record<Exclude<DoorPlaqueId, 'none'>, { face: [string, string, string]; ink: string; rim: string; screws?: string }> = {
  brass: { face: ['#f6dc8e', '#c99a35', '#8a661b'], ink: '#3b2a0c', rim: '#6e5014', screws: '#9b7826' },
  wood: { face: ['#7a4e2c', '#5a3519', '#3c220f'], ink: '#e6c063', rim: '#2a170a' },
  enamel: { face: ['#2b4a78', '#1d3557', '#13243d'], ink: '#f7f3ea', rim: '#f7f3ea', screws: '#c8c8cc' },
  slate: { face: ['#4a4f55', '#36393e', '#26282c'], ink: '#ecebe4', rim: '#1b1c1f' },
};

/** A name plate: brass, carved wood, enamel or slate, with the library's name on it. */
export function PlaqueArt({ kind, text, x, y, w, h, prefix, color, ink }: { kind: Exclude<DoorPlaqueId, 'none'>; text: string; x: number; y: number; w: number; h: number; prefix: string; color?: string | null; ink?: string | null }) {
  const own = PLAQUE_LOOK[kind];
  // A colour you chose replaces the material's own, keeping its finish (shine, rim, screws).
  const look = {
    ...own,
    face: color ? ([shade(color, 0.3), color, shade(color, -0.35)] as [string, string, string]) : own.face,
    rim: color && kind !== 'enamel' ? shade(color, -0.5) : own.rim,
    ink: ink ?? own.ink,
  };
  const label = text.trim() || 'Library';
  const size = Math.max(4, Math.min(h * 0.46, (w * 1.75) / Math.max(5, label.length)));
  const r = kind === 'slate' ? h * 0.08 : h * 0.22;
  return (
    <G>
      <Defs>
        <LinearGradient id={`${prefix}pf`} x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0" stopColor={look.face[0]} />
          <Stop offset="0.5" stopColor={look.face[1]} />
          <Stop offset="1" stopColor={look.face[2]} />
        </LinearGradient>
      </Defs>
      <Rect x={x + h * 0.05} y={y + h * 0.08} width={w} height={h} rx={r} fill="#000" opacity={0.35} />
      <Rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${prefix}pf)`} stroke={look.rim} strokeWidth={Math.max(0.5, h * 0.03)} />
      <Rect x={x + h * 0.1} y={y + h * 0.1} width={w - h * 0.2} height={h * 0.8} rx={r * 0.7} fill="none" stroke={kind === 'enamel' ? look.rim : '#000'} strokeOpacity={kind === 'enamel' ? 0.9 : 0.25} strokeWidth={Math.max(0.4, h * 0.035)} />
      {kind !== 'slate' && <Rect x={x + h * 0.14} y={y + h * 0.12} width={w - h * 0.28} height={h * 0.16} rx={h * 0.08} fill="#fff" opacity={kind === 'wood' ? 0.06 : 0.22} />}
      {look.screws &&
        [x + h * 0.26, x + w - h * 0.26].map((sx) => (
          <G key={sx}>
            <Circle cx={sx} cy={y + h / 2} r={h * 0.075} fill={look.screws} stroke="#000" strokeOpacity={0.35} strokeWidth={h * 0.015} />
            <Path d={`M${sx - h * 0.05} ${y + h / 2} L${sx + h * 0.05} ${y + h / 2}`} stroke="#000" strokeOpacity={0.45} strokeWidth={h * 0.02} />
          </G>
        ))}
      {/* engraved (brass, slate), gilded (wood) or fired (enamel) lettering */}
      {kind !== 'enamel' && (
        <SvgText x={x + w / 2} y={y + h / 2 + size * 0.36 + h * 0.02} fontSize={size} fontFamily={serif} fontWeight="700" textAnchor="middle" fill={kind === 'brass' ? '#fff3c4' : '#000'} opacity={kind === 'brass' ? 0.5 : 0.4}>
          {label}
        </SvgText>
      )}
      <SvgText x={x + w / 2} y={y + h / 2 + size * 0.36} fontSize={size} fontFamily={serif} fontWeight="700" textAnchor="middle" fill={look.ink} letterSpacing={size * 0.04}>
        {label}
      </SvgText>
    </G>
  );
}

/**
 * One leaf of the door (the whole door, or half of a double door), `w` by `h`. `u` scales the
 * hardware: 1 for a door about 200 wide. `name` is what an empty plaque says.
 */
export function DoorLeaf({ door, w, h, side, u, name }: { door: Door; w: number; h: number; side: LeafSide; u: number; name: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (s: string) => `d${uid}${s}`;
  const wood = WOODS[door.wood];
  const paint = door.paint;
  const mat = paint ? { base: paint, dark: shade(paint, -0.2), light: shade(paint, 0.1) } : wood;
  const grain = woodDefs(id('w'), mat, w + (side === 'right' ? 7 : 3));
  const light = lightDefs(id('l'));
  const metalColor = metalOf(door);
  const knockerColor = HARDWARE[door.knockerMetal ?? door.hardware].color;
  const metal = `url(#${id('metal')})`;
  const knob = `url(#${id('knob')})`;
  const style = door.style;
  const dutch = style === 'dutch';
  const hingeLeft = side !== 'right';
  const full = side === 'full';
  const sh = shoulder(style, w);
  const st = Math.max(3, w * (full ? 0.13 : 0.17)); // stiles and rails
  const fy = (f: number) => h * f;
  const outlinePath = leafPath(style, w, h, side);
  const face = door.face;

  // Panels, in rows between the rails; the top row follows the shape of the door's head.
  const cols = full ? 2 : 1;
  const mull = st * 0.8;
  const colW = (w - st * 2 - mull * (cols - 1)) / cols;
  const colX = (c: number) => st + c * (colW + mull);
  const lowRow: [number, number] = dutch ? [fy(0.56), fy(0.89)] : [fy(0.62), fy(0.89)];
  const panelRows: [number, number][] =
    face === 'carved' ? (dutch ? [[st, fy(0.45)], lowRow] : [[st, fy(0.24)], [fy(0.28), fy(0.89)]])
    : dutch ? [[st, fy(0.45)], lowRow]
    : [[st, fy(0.3)], [fy(0.34), fy(0.56)], lowRow];
  const field = paint ? grain.grain : grain.grain;

  const panels = (rows: [number, number][]) =>
    rows.map(([y0, y1], r) =>
      Array.from({ length: cols }, (_, c) => {
        const p = <RaisedPanel key={`${r}-${c}`} keyName={`${r}-${c}`} x={colX(c)} y={y0} w={colW} h={y1 - y0} u={u} field={field} />;
        return r === 0 ? (
          <G key={`${r}-${c}`} clipPath={`url(#${id('head')})`}>
            {p}
          </G>
        ) : (
          p
        );
      })
    );

  const boards = full ? 5 : 3;
  let faceArt: ReactNode = null;
  if (face === 'raised') faceArt = panels(panelRows);
  else if (face === 'carved') {
    faceArt = (
      <>
        {panels(panelRows)}
        {Array.from({ length: cols }, (_, c) => {
          const cx = colX(c) + colW / 2;
          const [h0, h1] = panelRows[0];
          const [t0, t1] = panelRows[1];
          return (
            <G key={`carve${c}`}>
              <Rosette keyName="r" cx={cx} cy={Math.max(h0 + (h1 - h0) * 0.6, sh * 0.8)} r={Math.min(colW, h1 - h0) * 0.26} />
              <CarvedArch keyName="a" x={cx - colW * 0.3} y={t0 + (t1 - t0) * 0.12} w={colW * 0.6} h={(t1 - t0) * 0.62} u={u} />
              <Rosette keyName="r3" cx={cx} cy={t1 - (t1 - t0) * 0.13} r={colW * 0.16} />
            </G>
          );
        })}
      </>
    );
  } else if (face === 'glass') {
    const g0 = st;
    const g1 = dutch ? fy(0.45) : fy(0.56);
    const gx = st;
    const gw = w - st * 2;
    const across = full ? 3 : 2;
    const down = dutch ? 3 : 4;
    const bar = Math.max(1.2, 2.4 * u);
    faceArt = (
      <>
        <G clipPath={`url(#${id('head')})`}>
          <Rect x={gx - 1.5 * u} y={g0 - 1.5 * u} width={gw + 3 * u} height={g1 - g0 + 3 * u} fill="#000" opacity={0.35} />
          <Rect x={gx} y={g0} width={gw} height={g1 - g0} fill={`url(#${id('glass')})`} />
          {/* shelves of books glimpsed through the glass */}
          {[0.35, 0.62, 0.88].map((f) => (
            <Rect key={f} x={gx} y={g0 + (g1 - g0) * f} width={gw} height={Math.max(1, 1.6 * u)} fill="#1c0f06" opacity={0.35} />
          ))}
          <Rect x={gx} y={g0} width={gw} height={g1 - g0} fill={`url(#${id('sheen')})`} />
          {Array.from({ length: across - 1 }, (_, i) => (
            <Rect key={`v${i}`} x={gx + ((i + 1) * gw) / across - bar / 2} y={g0} width={bar} height={g1 - g0} fill={grain.grain} />
          ))}
          {Array.from({ length: down - 1 }, (_, i) => (
            <G key={`h${i}`}>
              <Rect x={gx} y={g0 + ((i + 1) * (g1 - g0)) / down - bar / 2} width={gw} height={bar} fill={grain.grainH} />
              <Rect x={gx} y={g0 + ((i + 1) * (g1 - g0)) / down - bar / 2} width={gw} height={bar * 0.3} fill="#fff6e0" opacity={0.25} />
            </G>
          ))}
        </G>
        {Array.from({ length: cols }, (_, c) => (
          <RaisedPanel key={`low${c}`} keyName={`low${c}`} x={colX(c)} y={lowRow[0]} w={colW} h={lowRow[1] - lowRow[0]} u={u} field={field} />
        ))}
      </>
    );
  } else if (face === 'planks') {
    faceArt = (
      <>
        <Boards w={w} h={h} n={boards} u={u} />
        {[Math.max(fy(0.15), sh * 0.55 + 10 * u), fy(dutch ? 0.62 : 0.8)].map((y) => (
          <StrapHinge key={y} keyName={`s${y}`} y={y} w={w} u={u} fromLeft={hingeLeft} metal={metal} />
        ))}
        {/* clavos: iron nail heads holding the boards to the battens behind */}
        {[fy(0.38), fy(0.5)].flatMap((y) =>
          Array.from({ length: boards }, (_, i) => (
            <G key={`n${y}${i}`}>
              <Circle cx={(i + 0.5) * (w / boards)} cy={y} r={2.2 * u} fill={metalColor} opacity={0.9} />
              <Circle cx={(i + 0.5) * (w / boards) - 0.6 * u} cy={y - 0.6 * u} r={0.9 * u} fill="#fff" opacity={0.35} />
            </G>
          ))
        )}
      </>
    );
  } else if (face === 'braced') {
    const lh = fy(0.065);
    const ys = dutch ? [fy(0.08), fy(0.38), fy(0.58), fy(0.86)] : [fy(0.1), fy(0.47), fy(0.84)];
    const bw = lh * 0.9;
    const braces = ys.slice(0, -1).map((top, i) => {
      if (dutch && i === 1) return null; // the split between the halves
      const bottom = ys[i + 1];
      const xA = hingeLeft ? w * 0.06 : w * 0.94; // low on the hinge side
      const xB = hingeLeft ? w * 0.94 : w * 0.06; // high on the latch side
      const yA = bottom;
      const yB = top + lh;
      const d = `M${xA} ${yA} L${xA + (hingeLeft ? bw : -bw)} ${yA} L${xB} ${yB} L${xB - (hingeLeft ? bw : -bw)} ${yB} Z`;
      return (
        <G key={`b${i}`}>
          <Path d={d} fill="#000" opacity={0.3} transform={`translate(0 ${lh * 0.18})`} />
          <Path d={d} fill={grain.grain} />
          <Path d={d} fill="#fff6e0" opacity={0.08} />
        </G>
      );
    });
    faceArt = (
      <>
        <Boards w={w} h={h} n={boards} u={u} />
        {braces}
        {ys.map((y) => (
          <Ledge key={y} keyName={`l${y}`} x={0} y={y} w={w} h={lh} grain={grain.grainH} />
        ))}
        {ys.map((y) => (
          <StrapHinge key={`t${y}`} keyName={`t${y}`} y={y + lh / 2} w={w * 0.4} u={u * 0.8} fromLeft={hingeLeft} metal={metal} />
        ))}
      </>
    );
  }

  // The latch side: handle, and at eye level the knocker (or wreath) and plaque.
  const latchX = hingeLeft ? w - (face === 'planks' || face === 'braced' ? w * 0.12 : st * 0.55) : face === 'planks' || face === 'braced' ? w * 0.12 : st * 0.55;
  const handleY = fy(dutch ? 0.56 : 0.53);
  const hasPlaque = door.plaque !== 'none' && full;
  const plaqueW = w * 0.58;
  const plaqueH = Math.max(6, plaqueW * 0.26);
  const plaqueY = Math.max(fy(0.19), sh * 0.75 + 4 * u);
  const knockerX = full ? w / 2 : hingeLeft ? w * 0.6 : w * 0.4;
  const knockerY =
    door.knocker === 'wreath' ? (hasPlaque ? plaqueY + plaqueH + 30 * u : Math.max(fy(0.28), sh + 26 * u))
    : face === 'glass' ? fy(dutch ? 0.66 : 0.68)
    : hasPlaque ? plaqueY + plaqueH + 22 * u
    : Math.max(fy(0.34), sh + 16 * u);

  const hingeEdge = hingeLeft ? 0 : w;
  const butt = face !== 'planks' && face !== 'braced';

  return (
    <Svg width={w} height={h}>
      <Defs>
        {grain.defs}
        {light.defs}
        {hardwareDefs(id, metalColor)}
        {hardwareDefs((s) => id(`k${s}`), knockerColor)}
        <ClipPath id={id('leaf')}>
          <Path d={outlinePath} />
        </ClipPath>
        <ClipPath id={id('head')}>
          <Path d={leafPath(style, w, h, side, st)} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id('leaf')})`}>
        <Rect x={0} y={0} width={w} height={h} fill={grain.grain} />
        {paint && <Rect x={0} y={0} width={w} height={h} fill={paint} opacity={0.6} />}
        {faceArt}
        {dutch && (
          <G>
            {/* the two halves of a Dutch door, and the little shelf on the lower one */}
            <Rect x={0} y={fy(0.5) - 1.2 * u} width={w} height={2.4 * u} fill="#000" opacity={0.5} />
            <Rect x={0} y={fy(0.5) + 1.2 * u} width={w} height={5 * u} fill={grain.grainH} />
            <Rect x={0} y={fy(0.5) + 1.2 * u} width={w} height={1.5 * u} fill="#fff6e0" opacity={0.3} />
            <Rect x={0} y={fy(0.5) + 6.2 * u} width={w} height={2.4 * u} fill="#000" opacity={0.35} />
          </G>
        )}
        {/* light from the upper left across the whole leaf, and wear darkening the bottom */}
        <Rect x={0} y={0} width={w} height={h} fill={light.across} opacity={0.8} />
        <Rect x={0} y={0} width={w} height={h} fill={light.down} opacity={0.6} />
        {/* a kick plate along the bottom of panelled doors */}
        {(face === 'raised' || face === 'glass') && door.hardware === 'brass' && (
          <G>
            <Rect x={st * 0.5} y={fy(0.925)} width={w - st} height={fy(0.035)} fill={metal} />
            <Rect x={st * 0.5} y={fy(0.925)} width={w - st} height={Math.max(0.5, 0.8 * u)} fill="#fff" opacity={0.4} />
          </G>
        )}
      </G>
      <Path d={outlinePath} fill="none" stroke={shade(mat.dark, -0.35)} strokeWidth={Math.max(1, 2 * u)} />
      {butt &&
        [Math.max(fy(0.12), sh + 8 * u), fy(0.5), fy(0.86)].map((y) => (
          <G key={y}>
            <Rect x={hingeEdge - (hingeLeft ? 0 : 4 * u)} y={y} width={4 * u} height={16 * u} rx={1.5 * u} fill={metal} />
            <Rect x={hingeEdge - (hingeLeft ? 0 : 4 * u)} y={y + 7.5 * u} width={4 * u} height={u} fill="#000" opacity={0.35} />
          </G>
        ))}
      {hasPlaque && <PlaqueArt kind={door.plaque as Exclude<DoorPlaqueId, 'none'>} text={door.plaqueText || name} x={(w - plaqueW) / 2} y={plaqueY} w={plaqueW} h={plaqueH} prefix={id('p')} color={door.plaqueColor} ink={door.plaqueInk} />}
      <Knocker x={knockerX} y={knockerY} u={u} door={door} metal={`url(#${id('kmetal')})`} knob={`url(#${id('kknob')})`} top={0} />
      <Handle x={latchX} y={handleY} u={u} toward={hingeLeft ? -1 : 1} door={door} metal={metal} knob={knob} />
    </Svg>
  );
}

/** A plaque on its own (above a double door), `w` wide. */
export function WallPlaque({ door, name, w }: { door: Door; name: string; w: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (door.plaque === 'none') return null;
  const h = w * 0.26;
  return (
    <Svg width={w + h * 0.1} height={h * 1.1}>
      <PlaqueArt kind={door.plaque} text={door.plaqueText || name} x={0} y={0} w={w} h={h} prefix={`wp${uid}`} color={door.plaqueColor} ink={door.plaqueInk} />
    </Svg>
  );
}
