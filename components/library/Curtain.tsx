// Curtains for the room's windows. `drape` is a fabric curtain hung from a rod and held back with a
// tie: gathered pleats along the top, deep folds that pinch in at the tie and fall open again to a
// weighted hem, lit from the window side. `curtains` hangs a pair (or a swag, pelmet or café
// curtain) in one of the styles the reader can choose, on its rod.
import { useId, type ReactNode } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { shade, type CurtainStyleId } from '@/lib/design';

type Drape = {
  /** x of the curtain's outer edge (the side away from the window). */
  outer: number;
  /** 1 when the curtain hangs to the right of `outer` (the left-hand curtain), -1 for the right-hand one. */
  dir: 1 | -1;
  /** How wide the curtain spreads at the rod. */
  width: number;
  top: number;
  bottom: number;
  /** Where the tie-back gathers it in, as a fraction of the way down. */
  tie?: number;
  color: string;
  tieColor?: string;
  /** A unique id for its gradients. */
  id: string;
};

export function drape({ outer, dir, width, top, bottom, tie = 0.56, color, tieColor = '#c9a24a', id }: Drape): ReactNode {
  const X = (u: number) => outer + dir * u;
  const len = bottom - top;
  const tieY = top + len * tie;
  const gather = width * 0.3; // how wide the curtain is where it is tied
  const flare = width * 0.62; // how wide it falls open at the hem
  const folds = Math.max(5, Math.round(width / 9));
  // The edge nearest the window: sweeping in to the tie, then out to the hem.
  const inner = `L${X(width)} ${top} C ${X(width * 0.98)} ${top + len * 0.25} ${X(gather * 1.6)} ${tieY - len * 0.1} ${X(gather)} ${tieY} C ${X(gather * 1.05)} ${tieY + len * 0.18} ${X(flare * 0.95)} ${bottom - len * 0.12} ${X(flare)} ${bottom}`;
  const hem = Array.from({ length: folds }, (_, k) => {
    const a = flare - (flare + 6) * (k / folds);
    const b = flare - (flare + 6) * ((k + 1) / folds);
    return `Q ${X((a + b) / 2)} ${bottom + (k % 2 ? 2.5 : -1.5)} ${X(b)} ${bottom}`;
  }).join(' ');
  const body = `M${X(0)} ${top} ${inner} ${hem} C ${X(-4)} ${bottom - len * 0.2} ${X(-1)} ${tieY + len * 0.1} ${X(0)} ${tieY} Z`;
  // Each fold runs from its place along the rod, in through the tie, and out across the hem.
  const foldPath = (t: number) => {
    const tx = X(width * t);
    const gx = X(gather * t);
    const bx = X(-6 + (flare + 6) * t);
    return `M${tx} ${top} C ${tx} ${top + len * 0.22} ${X(gather * t * 1.4 + width * t * 0.1)} ${tieY - len * 0.12} ${gx} ${tieY} C ${X(gather * t * 1.05)} ${tieY + len * 0.16} ${bx} ${bottom - len * 0.14} ${bx} ${bottom}`;
  };
  const lit = shade(color, 0.22);
  const deep = shade(color, -0.38);
  return (
    <G>
      <Defs>
        <LinearGradient id={`${id}sheen`} x1={dir > 0 ? '0' : '1'} y1="0" x2={dir > 0 ? '1' : '0'} y2="0">
          <Stop offset="0" stopColor={shade(color, -0.3)} />
          <Stop offset="0.6" stopColor={color} />
          <Stop offset="1" stopColor={lit} />
        </LinearGradient>
        <LinearGradient id={`${id}fall`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.18} />
          <Stop offset="0.12" stopColor="#000" stopOpacity={0} />
          <Stop offset="0.85" stopColor="#000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.2} />
        </LinearGradient>
      </Defs>
      {/* the shadow it casts on the wall */}
      <Path d={body} fill="#000" opacity={0.16} transform={`translate(${dir * 5} 4)`} />
      <Path d={body} fill={`url(#${id}sheen)`} />
      {/* folds: a shadowed trough beside each lit ridge */}
      {Array.from({ length: folds - 1 }, (_, k) => {
        const t = (k + 1) / folds;
        return (
          <G key={k}>
            <Path d={foldPath(t)} stroke={deep} strokeWidth={Math.max(1.5, width / folds) * 0.7} strokeLinecap="round" fill="none" opacity={0.45} />
            <Path d={foldPath(t + 0.35 / folds)} stroke={lit} strokeWidth={Math.max(0.8, width / folds) * 0.28} strokeLinecap="round" fill="none" opacity={0.6} />
          </G>
        );
      })}
      <Path d={body} fill={`url(#${id}fall)`} />
      {/* the gathered heading under the rod */}
      {Array.from({ length: folds * 2 }, (_, k) => {
        const u = (width * (k + 0.5)) / (folds * 2);
        return <Ellipse key={k} cx={X(u)} cy={top + 3} rx={width / (folds * 4)} ry={4} fill={k % 2 ? deep : lit} opacity={0.45} />;
      })}
      {/* the tie-back, wrapped round the gathered fabric, with a tassel */}
      <Path d={`M${X(-3)} ${tieY - 4} Q ${X(gather * 0.5)} ${tieY - 7} ${X(gather + 3)} ${tieY - 3} L${X(gather + 3)} ${tieY + 4} Q ${X(gather * 0.5)} ${tieY} ${X(-3)} ${tieY + 3} Z`} fill={tieColor} />
      <Path d={`M${X(-3)} ${tieY - 4} Q ${X(gather * 0.5)} ${tieY - 7} ${X(gather + 3)} ${tieY - 3}`} stroke={shade(tieColor, 0.35)} strokeWidth={1} fill="none" />
      <Path d={`M${X(-3)} ${tieY + 3} Q ${X(gather * 0.5)} ${tieY} ${X(gather + 3)} ${tieY + 4}`} stroke={shade(tieColor, -0.4)} strokeWidth={1} fill="none" />
      <Circle cx={X(gather + 4)} cy={tieY} r={3} fill={shade(tieColor, -0.15)} />
      <Path d={`M${X(gather + 4)} ${tieY + 2} l 0 6`} stroke={shade(tieColor, -0.3)} strokeWidth={1} />
      <Path d={`M${X(gather + 4)} ${tieY + 7} q -3.5 6 -3 13 l 6 0 q 0.5 -7 -3 -13 Z`} fill={tieColor} />
      <Path d={`M${X(gather + 2.5)} ${tieY + 11} l -0.5 8 M${X(gather + 4)} ${tieY + 10} l 0 10 M${X(gather + 5.5)} ${tieY + 11} l 0.5 8`} stroke={shade(tieColor, -0.35)} strokeWidth={0.6} />
    </G>
  );
}

/** A straight curtain panel hanging open from rings on a rod, its folds falling to a soft hem. */
function panel({ outer, dir, width, top, bottom, color, id, sheer }: { outer: number; dir: 1 | -1; width: number; top: number; bottom: number; color: string; id: string; sheer?: boolean }): ReactNode {
  const X = (u: number) => outer + dir * u;
  const len = bottom - top;
  const folds = Math.max(4, Math.round(width / 10));
  const hem = Array.from({ length: folds }, (_, k) => {
    const a = width - (width + 3) * (k / folds);
    const b = width - (width + 3) * ((k + 1) / folds);
    return `Q ${X((a + b) / 2)} ${bottom + (k % 2 ? 3 : -1)} ${X(b)} ${bottom}`;
  }).join(' ');
  const body = `M${X(-2)} ${top} L${X(width)} ${top} C ${X(width * 1.02)} ${top + len * 0.35} ${X(width * 0.95)} ${top + len * 0.7} ${X(width * 0.98)} ${bottom} ${hem} C ${X(-4)} ${top + len * 0.6} ${X(-1)} ${top + len * 0.3} ${X(-2)} ${top} Z`;
  const lit = shade(color, 0.22);
  const deep = shade(color, -0.38);
  const op = sheer ? 0.55 : 1;
  return (
    <G opacity={op}>
      <Defs>
        <LinearGradient id={`${id}sheen`} x1={dir > 0 ? '0' : '1'} y1="0" x2={dir > 0 ? '1' : '0'} y2="0">
          <Stop offset="0" stopColor={shade(color, -0.28)} />
          <Stop offset="0.55" stopColor={color} />
          <Stop offset="1" stopColor={lit} />
        </LinearGradient>
        <LinearGradient id={`${id}fall`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.2} />
          <Stop offset="0.1" stopColor="#000" stopOpacity={0} />
          <Stop offset="0.88" stopColor="#000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.18} />
        </LinearGradient>
      </Defs>
      {!sheer && <Path d={body} fill="#000" opacity={0.15} transform={`translate(${dir * 5} 4)`} />}
      <Path d={body} fill={`url(#${id}sheen)`} />
      {Array.from({ length: folds - 1 }, (_, k) => {
        const t = (k + 1) / folds;
        const fx = X(width * t);
        const sway = dir * (k % 2 ? 1.5 : -1.5);
        return (
          <G key={k}>
            <Path d={`M${fx} ${top + 4} C ${fx + sway} ${top + len * 0.4} ${fx - sway} ${top + len * 0.7} ${fx + sway * 0.5} ${bottom}`} stroke={deep} strokeWidth={Math.max(1.4, width / folds) * 0.55} strokeLinecap="round" fill="none" opacity={sheer ? 0.25 : 0.42} />
            <Path d={`M${fx + dir * 3} ${top + 4} C ${fx + dir * 3 + sway} ${top + len * 0.4} ${fx + dir * 3 - sway} ${top + len * 0.7} ${fx + dir * 3 + sway * 0.5} ${bottom}`} stroke={lit} strokeWidth={Math.max(0.8, width / folds) * 0.22} strokeLinecap="round" fill="none" opacity={0.55} />
          </G>
        );
      })}
      <Path d={body} fill={`url(#${id}fall)`} />
      {/* the pinch-pleated heading */}
      {Array.from({ length: folds }, (_, k) => (
        <Ellipse key={k} cx={X((width * (k + 0.5)) / folds)} cy={top + 4} rx={width / (folds * 3)} ry={4} fill={deep} opacity={0.3} />
      ))}
    </G>
  );
}

/** Swags of fabric draped across the top of a window, from rosette to rosette. */
function swags({ left, right, top, depth, color, id }: { left: number; right: number; top: number; depth: number; color: string; id: string }): ReactNode {
  const n = right - left > 260 ? 3 : 2;
  const sw = (right - left) / n;
  return (
    <G>
      <Defs>
        <LinearGradient id={`${id}swag`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(color, -0.3)} />
          <Stop offset="0.6" stopColor={color} />
          <Stop offset="1" stopColor={shade(color, 0.2)} />
        </LinearGradient>
      </Defs>
      {Array.from({ length: n }, (_, i) => {
        const a = left + i * sw;
        const b = a + sw;
        const m = (a + b) / 2;
        return (
          <G key={i}>
            <Path d={`M${a} ${top} Q ${m} ${top + depth * 2.1} ${b} ${top} Q ${m} ${top + depth * 0.7} ${a} ${top} Z`} fill="#000" opacity={0.15} transform="translate(2 4)" />
            <Path d={`M${a} ${top} Q ${m} ${top + depth * 2.1} ${b} ${top} Q ${m} ${top + depth * 0.7} ${a} ${top} Z`} fill={`url(#${id}swag)`} />
            {[0.95, 1.3, 1.65].map((f) => (
              <Path key={f} d={`M${a + 4} ${top + 2} Q ${m} ${top + depth * f} ${b - 4} ${top + 2}`} stroke={shade(color, -0.4)} strokeWidth={1.4} fill="none" opacity={0.45} />
            ))}
            <Path d={`M${a + 6} ${top + 3} Q ${m} ${top + depth * 1.85} ${b - 6} ${top + 3}`} stroke={shade(color, 0.3)} strokeWidth={1} fill="none" opacity={0.5} />
          </G>
        );
      })}
      {Array.from({ length: n + 1 }, (_, i) => (
        <G key={`r${i}`}>
          <Circle cx={left + i * sw} cy={top + 1} r={7} fill={shade(color, -0.2)} />
          <Circle cx={left + i * sw} cy={top + 1} r={4} fill={shade(color, 0.15)} />
          <Circle cx={left + i * sw - 1} cy={top} r={1.5} fill="#fff" opacity={0.4} />
        </G>
      ))}
    </G>
  );
}

/** A café curtain: a short gathered curtain over the lower half of a window, on a rod of its own. */
function cafe({ left, right, top, bottom, color, id }: { left: number; right: number; top: number; bottom: number; color: string; id: string }): ReactNode {
  const w = right - left;
  const folds = Math.max(6, Math.round(w / 12));
  // the hem, scalloped by the gathers, from right to left
  const hem = Array.from({ length: folds }, (_, k) => {
    const a = right - (w * k) / folds;
    const b = right - (w * (k + 1)) / folds;
    return `Q ${(a + b) / 2} ${bottom + (k % 2 ? 3 : -1)} ${b} ${bottom}`;
  }).join(' ');
  return (
    <G>
      <Defs>
        <LinearGradient id={`${id}cafe`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(color, -0.12)} />
          <Stop offset="1" stopColor={shade(color, 0.12)} />
        </LinearGradient>
      </Defs>
      <Path d={`M${left} ${top} L${right} ${top} L${right} ${bottom} ${hem} Z`} fill={`url(#${id}cafe)`} opacity={0.94} />
      {Array.from({ length: folds - 1 }, (_, k) => {
        const fx = left + (w * (k + 1)) / folds;
        return <Path key={k} d={`M${fx} ${top + 3} L${fx + (k % 2 ? 1 : -1)} ${bottom}`} stroke={shade(color, -0.35)} strokeWidth={Math.max(1.2, w / folds) * 0.4} opacity={0.35} />;
      })}
      {/* a band of trim along the hem */}
      <Path d={`M${left} ${bottom - 7} L${right} ${bottom - 7}`} stroke={shade(color, -0.3)} strokeWidth={2} opacity={0.5} />
      <Path d={`M${left - 6} ${top} L${right + 6} ${top}`} stroke="#8a6a2a" strokeWidth={3} strokeLinecap="round" />
      {Array.from({ length: folds + 1 }, (_, k) => <Circle key={k} cx={left + (w * k) / folds} cy={top} r={2.4} fill="none" stroke="#b08d47" strokeWidth={1.2} />)}
    </G>
  );
}

type Rod = { base: string; dark: string; light: string };

/**
 * Curtains for a window whose frame spans x..x+w and y..y+h: the chosen style in the chosen
 * fabric, with its rod (or pelmet) above. `margin` is how far the curtains hang out past the frame.
 */
export function curtains({ style, color, x, y, w, h, id, rod, margin }: { style: CurtainStyleId; color: string; x: number; y: number; w: number; h: number; id: string; rod: Rod; margin?: number }): ReactNode {
  if (style === 'none') return null;
  const ext = margin ?? Math.max(30, Math.min(48, w * 0.16));
  const top = y - 10;
  const sill = y + h + 6;
  const rodLeft = x - ext - 4;
  const rodRight = x + w + ext + 4;
  const rodBar =
    style === 'pelmet' ? null : (
      <G>
        <Rect x={rodLeft} y={top - 4} width={rodRight - rodLeft} height={Math.max(4, ext * 0.16)} rx={3} fill={rod.dark} />
        <Rect x={rodLeft} y={top - 3} width={rodRight - rodLeft} height={1.5} rx={1} fill={rod.light} opacity={0.5} />
        {[rodLeft - 5, rodRight + 5].map((fx) => (
          <G key={fx}>
            <Circle cx={fx} cy={top - 1} r={Math.max(4, ext * 0.14)} fill={rod.dark} />
            <Circle cx={fx - 1.5} cy={top - 2.5} r={Math.max(1.5, ext * 0.05)} fill={rod.light} opacity={0.6} />
          </G>
        ))}
      </G>
    );
  const sheerColor = shade(color, 0.55);
  switch (style) {
    case 'tied':
      return (
        <G>
          {drape({ outer: x - ext, dir: 1, width: ext + w * 0.2, top, bottom: sill, color, id: `${id}l` })}
          {drape({ outer: x + w + ext, dir: -1, width: ext + w * 0.2, top, bottom: sill, color, id: `${id}r` })}
          {rodBar}
        </G>
      );
    case 'panels':
    case 'sheer': {
      const sheer = style === 'sheer';
      const width = ext + w * (sheer ? 0.3 : 0.1);
      const bottom = sill + Math.min(40, h * 0.12);
      return (
        <G>
          {panel({ outer: x - ext, dir: 1, width, top, bottom, color: sheer ? sheerColor : color, id: `${id}l`, sheer })}
          {panel({ outer: x + w + ext, dir: -1, width, top, bottom, color: sheer ? sheerColor : color, id: `${id}r`, sheer })}
          {rodBar}
        </G>
      );
    }
    case 'swag':
      return (
        <G>
          {panel({ outer: x - ext, dir: 1, width: ext + w * 0.06, top, bottom: sill + Math.min(40, h * 0.12), color, id: `${id}l` })}
          {panel({ outer: x + w + ext, dir: -1, width: ext + w * 0.06, top, bottom: sill + Math.min(40, h * 0.12), color, id: `${id}r` })}
          {rodBar}
          {swags({ left: x - ext * 0.6, right: x + w + ext * 0.6, top, depth: Math.min(h * 0.12, 34), color, id: `${id}s` })}
        </G>
      );
    case 'pelmet': {
      const ph = Math.max(18, Math.min(40, h * 0.13));
      const left = x - ext - 8;
      const right = x + w + ext + 8;
      const scallops = Math.max(3, Math.round((right - left) / 46));
      const sw = (right - left) / scallops;
      const edge = Array.from({ length: scallops }, (_, k) => `Q ${right - sw * (k + 0.5)} ${top + ph + 12} ${right - sw * (k + 1)} ${top + ph}`).join(' ');
      return (
        <G>
          {drape({ outer: x - ext, dir: 1, width: ext + w * 0.2, top: top + ph * 0.5, bottom: sill, color, id: `${id}l` })}
          {drape({ outer: x + w + ext, dir: -1, width: ext + w * 0.2, top: top + ph * 0.5, bottom: sill, color, id: `${id}r` })}
          <Path d={`M${left} ${top - 8} L${right} ${top - 8} L${right} ${top + ph} ${edge} Z`} fill="#000" opacity={0.18} transform="translate(0 4)" />
          <Path d={`M${left} ${top - 8} L${right} ${top - 8} L${right} ${top + ph} ${edge} Z`} fill={shade(color, -0.08)} />
          <Path d={`M${right} ${top + ph - 4} ${edge.replace(/Q ([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)/g, (_, qx, qy, ex, ey) => `Q ${qx} ${Number(qy) - 4} ${ex} ${Number(ey) - 4}`)}`} stroke="#d8b25a" strokeWidth={2} fill="none" />
          <Rect x={left} y={top - 8} width={right - left} height={4} fill={shade(color, 0.2)} opacity={0.6} />
          {Array.from({ length: scallops + 1 }, (_, k) => (
            <G key={k}>
              <Path d={`M${right - sw * k} ${top + ph} l 0 6`} stroke="#b08d47" strokeWidth={1} />
              <Path d={`M${right - sw * k} ${top + ph + 5} q -3 5 -2.5 10 l 5 0 q 0.5 -5 -2.5 -10 Z`} fill="#d8b25a" />
            </G>
          ))}
        </G>
      );
    }
    case 'cafe':
      return cafe({ left: x + 2, right: x + w - 2, top: y + h * 0.52, bottom: y + h - 2, color: shade(color, 0.25), id: `${id}c` });
  }
}

/** A little window with the given curtains, for pickers. */
export function CurtainSwatch({ style, color, rod, width = 72 }: { style: CurtainStyleId; color: string; rod: Rod; width?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const view = { x: -46, y: -30, w: 212, h: 170 };
  return (
    <Svg width={width} height={(width * view.h) / view.w} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}>
      <Rect x={0} y={0} width={120} height={110} fill="#a9cfe8" />
      <Rect x={0} y={70} width={120} height={40} fill="#8cbf7a" />
      <Path d="M0 110 L120 0" stroke="#fff" strokeWidth={14} opacity={0.15} />
      <Path d="M60 0 V110 M0 50 H120" stroke={rod.dark} strokeWidth={5} />
      <Rect x={0} y={0} width={120} height={110} fill="none" stroke={rod.base} strokeWidth={8} />
      <Rect x={-8} y={106} width={136} height={8} rx={2} fill={rod.light} />
      {curtains({ style, color, x: 0, y: 0, w: 120, h: 110, id: `sw${uid}`, rod, margin: 30 })}
    </Svg>
  );
}
