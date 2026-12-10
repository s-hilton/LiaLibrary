// A fabric curtain hung from a rod and held back with a tie: gathered pleats along the top, deep
// folds that pinch in at the tie and fall open again to a weighted hem, lit from the window side.
import type { ReactNode } from 'react';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { shade } from '@/lib/design';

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
