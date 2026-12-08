import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { WOODS, type Design } from '@/lib/design';

/** Height of the podium drawing for a given top-surface width. */
export const podiumHeight = (design: Design, width: number) => (design.podium.style === 'stand' ? width * 0.72 : width * 0.95);

/** The furniture under the current book. `width` is the top surface. */
export function PodiumArt({ design, width }: { design: Design; width: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const wood = WOODS[design.podium.wood];
  const w = width;
  const h = podiumHeight(design, width);
  const cx = w / 2;
  const fill = `url(#${id('w')})`;
  const top = `url(#${id('t')})`;

  const defs = (
    <Defs>
      <LinearGradient id={id('w')} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor={wood.light} />
        <Stop offset="0.3" stopColor={wood.base} />
        <Stop offset="0.75" stopColor={wood.base} />
        <Stop offset="1" stopColor={wood.dark} />
      </LinearGradient>
      <LinearGradient id={id('t')} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={wood.light} />
        <Stop offset="1" stopColor={wood.dark} />
      </LinearGradient>
    </Defs>
  );

  if (design.podium.style === 'pedestal') {
    return (
      <Svg width={w} height={h}>
        {defs}
        <Ellipse cx={cx} cy={h - 4} rx={w * 0.42} ry={6} fill="#000" opacity={0.3} />
        <Rect x={w * 0.03} y={0} width={w * 0.94} height={h * 0.06} rx={5} fill={top} stroke={wood.dark} />
        <Rect x={w * 0.1} y={h * 0.06} width={w * 0.8} height={h * 0.04} fill={wood.dark} />
        <Path d={`M${w * 0.14} ${h * 0.1} Q ${cx} ${h * 0.2} ${w * 0.86} ${h * 0.1} Z`} fill={wood.base} />
        {/* fluted column */}
        <Path d={`M${cx - w * 0.15} ${h * 0.14} L${cx + w * 0.15} ${h * 0.14} L${cx + w * 0.11} ${h * 0.8} L${cx - w * 0.11} ${h * 0.8} Z`} fill={fill} />
        {[-0.08, -0.03, 0.02, 0.07].map((f) => (
          <Path key={f} d={`M${cx + w * f} ${h * 0.17} L${cx + w * f * 0.75} ${h * 0.77}`} stroke={wood.dark} strokeOpacity={0.45} strokeWidth={2} />
        ))}
        <Rect x={cx - w * 0.17} y={h * 0.13} width={w * 0.34} height={h * 0.035} rx={2} fill={wood.light} opacity={0.7} />
        <Rect x={w * 0.22} y={h * 0.8} width={w * 0.56} height={h * 0.06} rx={2} fill={wood.dark} />
        <Rect x={w * 0.12} y={h * 0.86} width={w * 0.76} height={h * 0.1} rx={4} fill={top} stroke={wood.dark} />
      </Svg>
    );
  }

  if (design.podium.style === 'stand') {
    return (
      <Svg width={w} height={h}>
        {defs}
        <Ellipse cx={cx} cy={h - 3} rx={w * 0.44} ry={5} fill="#000" opacity={0.3} />
        <Rect x={0} y={0} width={w} height={h * 0.08} rx={3} fill={top} stroke={wood.dark} />
        <Rect x={w * 0.04} y={h * 0.08} width={w * 0.92} height={h * 0.12} fill={fill} />
        <Rect x={w * 0.42} y={h * 0.1} width={w * 0.16} height={h * 0.06} rx={2} fill={wood.dark} />
        <Circle cx={cx} cy={h * 0.13} r={2.5} fill="#c9a24a" />
        {[0.1, 0.9].map((f) => (
          <Path key={f} d={`M${w * f - 6} ${h * 0.2} Q ${w * f + (f < 0.5 ? -10 : 10)} ${h * 0.6} ${w * f + (f < 0.5 ? -4 : 4)} ${h} L${w * f + (f < 0.5 ? 6 : -6)} ${h} Q ${w * f} ${h * 0.6} ${w * f + 6} ${h * 0.2} Z`} fill={fill} />
        ))}
        <Rect x={w * 0.1} y={h * 0.62} width={w * 0.8} height={5} rx={2} fill={wood.dark} />
      </Svg>
    );
  }

  // lectern: angled reading slope on a carved panelled body
  return (
    <Svg width={w} height={h}>
      {defs}
      <Ellipse cx={cx} cy={h - 4} rx={w * 0.4} ry={6} fill="#000" opacity={0.3} />
      <Path d={`M0 ${h * 0.03} L${w} ${h * 0.03} L${w * 0.94} ${h * 0.17} L${w * 0.06} ${h * 0.17} Z`} fill={top} stroke={wood.dark} />
      <Rect x={w * 0.02} y={h * 0.01} width={w * 0.96} height={h * 0.025} rx={2} fill={wood.dark} />
      <Rect x={w * 0.06} y={h * 0.17} width={w * 0.88} height={h * 0.03} fill={wood.dark} />
      <Path d={`M${w * 0.16} ${h * 0.2} L${w * 0.84} ${h * 0.2} L${w * 0.74} ${h * 0.86} L${w * 0.26} ${h * 0.86} Z`} fill={fill} stroke={wood.dark} />
      <Path d={`M${w * 0.25} ${h * 0.27} L${w * 0.75} ${h * 0.27} L${w * 0.68} ${h * 0.78} L${w * 0.32} ${h * 0.78} Z`} fill={wood.dark} opacity={0.35} />
      <G opacity={0.7}>
        <Circle cx={cx} cy={h * 0.45} r={w * 0.07} fill="none" stroke={wood.light} strokeWidth={2} />
        <Path d={`M${cx} ${h * 0.38} L${cx} ${h * 0.52} M${cx - w * 0.07} ${h * 0.45} L${cx + w * 0.07} ${h * 0.45}`} stroke={wood.light} strokeWidth={1.5} />
      </G>
      <Rect x={w * 0.24} y={h * 0.86} width={w * 0.52} height={h * 0.04} fill={wood.dark} />
      <Ellipse cx={cx} cy={h * 0.93} rx={w * 0.36} ry={h * 0.05} fill={top} stroke={wood.dark} />
    </Svg>
  );
}
