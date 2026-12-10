// Pictures for the paintings on the room's walls.
import type { ReactNode } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

import { sprucePath, tree } from './windowViews';

/**
 * The picture inside a painting's frame, drawn into the box (x, y, w, h). Plain shapes only, so it
 * can go inside any Svg (the room's backdrop uses it for the paintings in the chandelier hall).
 */
export function paintingScene(kind: 'landscape' | 'still_life' | 'seascape', x: number, y: number, w: number, h: number): ReactNode {
  if (kind === 'landscape')
    return (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill="#8fc0e4" />
        <Rect x={x} y={y + h * 0.3} width={w} height={h * 0.3} fill="#d6e8f2" opacity={0.7} />
        <Circle cx={x + w * 0.74} cy={y + h * 0.24} r={Math.min(w, h) * 0.09} fill="#fff1b8" />
        <Ellipse cx={x + w * 0.3} cy={y + h * 0.18} rx={w * 0.14} ry={h * 0.04} fill="#fff" opacity={0.8} />
        <Path d={`M${x} ${y + h * 0.62} L${x + w * 0.22} ${y + h * 0.32} L${x + w * 0.38} ${y + h * 0.5} L${x + w * 0.58} ${y + h * 0.26} L${x + w * 0.82} ${y + h * 0.54} L${x + w} ${y + h * 0.44} L${x + w} ${y + h * 0.66} L${x} ${y + h * 0.66} Z`} fill="#7c8fae" />
        <Path d={`M${x + w * 0.52} ${y + h * 0.31} L${x + w * 0.58} ${y + h * 0.26} L${x + w * 0.64} ${y + h * 0.33} L${x + w * 0.6} ${y + h * 0.32} L${x + w * 0.57} ${y + h * 0.35} Z`} fill="#f4f6fa" />
        <Path d={`M${x} ${y + h * 0.64} Q ${x + w * 0.3} ${y + h * 0.54} ${x + w * 0.62} ${y + h * 0.64} T ${x + w} ${y + h * 0.6} L${x + w} ${y + h} L${x} ${y + h} Z`} fill="#6f9c55" />
        <Path d={`M${x + w * 0.35} ${y + h * 0.74} Q ${x + w * 0.62} ${y + h * 0.7} ${x + w * 0.9} ${y + h * 0.76} Q ${x + w * 0.66} ${y + h * 0.84} ${x + w * 0.38} ${y + h * 0.8} Z`} fill="#7fb6da" />
        <Path d={`M${x} ${y + h * 0.84} Q ${x + w * 0.4} ${y + h * 0.78} ${x + w} ${y + h * 0.9} L${x + w} ${y + h} L${x} ${y + h} Z`} fill="#4c7a38" />
        {[0.06, 0.15, 0.24].map((f, i) => (
          <G key={f}>
            <Path d={sprucePath(x + w * f, y + h * 0.86, w * 0.11, h * (0.3 + (i % 2) * 0.06))} fill={i === 1 ? '#2a4e28' : '#355f2e'} />
            <Path d={sprucePath(x + w * f, y + h * 0.86, w * 0.11, h * (0.3 + (i % 2) * 0.06), true)} fill="#000" opacity={0.2} />
          </G>
        ))}
        {tree(x + w * 0.82, y + h * 0.84, Math.min(w, h) * 0.1, '#2e5426', '#4a7a36', '#7aa84a', 'oak')}
        {[0.5, 0.58, 0.66].map((f, i) => (
          <Ellipse key={i} cx={x + w * f} cy={y + h * (0.88 + (i % 2) * 0.03)} rx={Math.max(0.8, w * 0.012)} ry={Math.max(0.6, w * 0.008)} fill={['#e04a3a', '#f6f0e0', '#f4d040'][i]} />
        ))}
      </G>
    );
  if (kind === 'still_life')
    return (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill="#3a302a" />
        <Ellipse cx={x + w * 0.4} cy={y + h * 0.35} rx={w * 0.5} ry={h * 0.4} fill="#5a4a3a" opacity={0.6} />
        <Rect x={x} y={y + h * 0.76} width={w} height={h * 0.24} fill="#6e4a2c" />
        <Rect x={x} y={y + h * 0.76} width={w} height={h * 0.03} fill="#8a6440" />
        {/* stems, then the vase */}
        {[[-0.16, 0.22], [0, 0.12], [0.15, 0.2], [-0.06, 0.3], [0.08, 0.32]].map(([dx, top], i) => (
          <Line key={i} x1={x + w * 0.45} y1={y + h * 0.55} x2={x + w * (0.45 + dx)} y2={y + h * top} stroke="#4e7a3a" strokeWidth={Math.max(1, w * 0.015)} />
        ))}
        {[[-0.18, 0.4], [0.2, 0.38]].map(([dx, yy], i) => (
          <Ellipse key={i} cx={x + w * (0.45 + dx)} cy={y + h * yy} rx={w * 0.07} ry={h * 0.025} fill="#5e8c44" transform={`rotate(${i ? -30 : 30} ${x + w * (0.45 + dx)} ${y + h * yy})`} />
        ))}
        {[
          [-0.16, 0.22, '#e04a4a'],
          [0, 0.12, '#f6d04a'],
          [0.15, 0.2, '#f2f0ea'],
          [-0.06, 0.3, '#f08aa8'],
          [0.08, 0.32, '#e86a3a'],
        ].map(([dx, top, c], i) => (
          <G key={i}>
            <Circle cx={x + w * (0.45 + (dx as number))} cy={y + h * (top as number)} r={Math.min(w, h) * 0.085} fill={c as string} />
            <Circle cx={x + w * (0.45 + (dx as number))} cy={y + h * (top as number)} r={Math.min(w, h) * 0.03} fill="#5a3a1a" opacity={0.7} />
          </G>
        ))}
        <Path d={`M${x + w * 0.36} ${y + h * 0.52} Q ${x + w * 0.26} ${y + h * 0.66} ${x + w * 0.34} ${y + h * 0.78} L${x + w * 0.56} ${y + h * 0.78} Q ${x + w * 0.64} ${y + h * 0.66} ${x + w * 0.54} ${y + h * 0.52} Z`} fill="#3f6f92" />
        <Path d={`M${x + w * 0.35} ${y + h * 0.56} Q ${x + w * 0.31} ${y + h * 0.66} ${x + w * 0.37} ${y + h * 0.75}`} stroke="#9cc6e0" strokeWidth={Math.max(1, w * 0.02)} fill="none" opacity={0.6} />
        {/* an apple and a pear beside it */}
        <Circle cx={x + w * 0.74} cy={y + h * 0.74} r={Math.min(w, h) * 0.07} fill="#c8352c" />
        <Circle cx={x + w * 0.72} cy={y + h * 0.72} r={Math.min(w, h) * 0.02} fill="#fff" opacity={0.5} />
        <Path d={`M${x + w * 0.16} ${y + h * 0.78} Q ${x + w * 0.08} ${y + h * 0.77} ${x + w * 0.11} ${y + h * 0.7} Q ${x + w * 0.14} ${y + h * 0.64} ${x + w * 0.16} ${y + h * 0.62} Q ${x + w * 0.19} ${y + h * 0.66} ${x + w * 0.22} ${y + h * 0.71} Q ${x + w * 0.24} ${y + h * 0.77} ${x + w * 0.16} ${y + h * 0.78} Z`} fill="#c9b444" />
      </G>
    );
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h * 0.6} fill="#c8d8e6" />
      <Rect x={x} y={y + h * 0.3} width={w} height={h * 0.3} fill="#f0d2a8" opacity={0.75} />
      <Ellipse cx={x + w * 0.25} cy={y + h * 0.2} rx={w * 0.16} ry={h * 0.06} fill="#fff" opacity={0.85} />
      <Ellipse cx={x + w * 0.7} cy={y + h * 0.14} rx={w * 0.12} ry={h * 0.045} fill="#fff" opacity={0.7} />
      <Rect x={x} y={y + h * 0.58} width={w} height={h * 0.42} fill="#3d6d94" />
      {[0.66, 0.76, 0.88].map((f, i) => (
        <Path key={f} d={`M${x + w * (0.05 + i * 0.1)} ${y + h * f} q ${w * 0.04} ${-h * 0.03} ${w * 0.08} 0 t ${w * 0.08} 0 M${x + w * (0.55 - i * 0.05)} ${y + h * (f + 0.04)} q ${w * 0.04} ${-h * 0.03} ${w * 0.08} 0 t ${w * 0.08} 0`} stroke="#e4f2fa" strokeWidth={Math.max(0.8, w * 0.012)} fill="none" opacity={0.8} />
      ))}
      {/* a ship under full sail */}
      <Path d={`M${x + w * 0.38} ${y + h * 0.6} L${x + w * 0.66} ${y + h * 0.6} L${x + w * 0.6} ${y + h * 0.68} L${x + w * 0.43} ${y + h * 0.68} Z`} fill="#5a3420" />
      <Line x1={x + w * 0.47} y1={y + h * 0.6} x2={x + w * 0.47} y2={y + h * 0.2} stroke="#3a2416" strokeWidth={Math.max(0.8, w * 0.01)} />
      <Line x1={x + w * 0.57} y1={y + h * 0.6} x2={x + w * 0.57} y2={y + h * 0.26} stroke="#3a2416" strokeWidth={Math.max(0.8, w * 0.01)} />
      <Path d={`M${x + w * 0.41} ${y + h * 0.24} Q ${x + w * 0.47} ${y + h * 0.3} ${x + w * 0.53} ${y + h * 0.24} L${x + w * 0.53} ${y + h * 0.38} Q ${x + w * 0.47} ${y + h * 0.42} ${x + w * 0.41} ${y + h * 0.38} Z`} fill="#f6efe0" />
      <Path d={`M${x + w * 0.4} ${y + h * 0.41} Q ${x + w * 0.47} ${y + h * 0.47} ${x + w * 0.54} ${y + h * 0.41} L${x + w * 0.54} ${y + h * 0.56} Q ${x + w * 0.47} ${y + h * 0.59} ${x + w * 0.4} ${y + h * 0.56} Z`} fill="#f6efe0" />
      <Path d={`M${x + w * 0.52} ${y + h * 0.3} Q ${x + w * 0.57} ${y + h * 0.35} ${x + w * 0.62} ${y + h * 0.3} L${x + w * 0.62} ${y + h * 0.54} Q ${x + w * 0.57} ${y + h * 0.57} ${x + w * 0.52} ${y + h * 0.54} Z`} fill="#ece2cc" />
      <Path d={`M${x + w * 0.57} ${y + h * 0.26} l ${w * 0.06} ${h * 0.02} l ${-w * 0.06} ${h * 0.02} Z`} fill="#b8362c" />
      <Path d={`M${x + w * 0.78} ${y + h * 0.3} q ${w * 0.02} ${-h * 0.03} ${w * 0.04} 0 q ${w * 0.02} ${-h * 0.03} ${w * 0.04} 0`} stroke="#3a4a5a" strokeWidth={Math.max(0.8, w * 0.01)} fill="none" />
    </G>
  );
}
