import Svg, { Ellipse, Path, Rect } from 'react-native-svg';

import { WOODS, type Design } from '@/lib/design';

/** The furniture under the current book. Width is the top surface. */
export function PodiumArt({ design, width }: { design: Design; width: number }) {
  const wood = WOODS[design.podium.wood];
  const w = width;
  const h = w * 0.95;
  const cx = w / 2;
  switch (design.podium.style) {
    case 'pedestal':
      return (
        <Svg width={w} height={h}>
          <Rect x={w * 0.05} y={0} width={w * 0.9} height={h * 0.07} rx={4} fill={wood.base} />
          <Rect x={w * 0.12} y={h * 0.07} width={w * 0.76} height={h * 0.05} fill={wood.dark} />
          <Path d={`M${cx - w * 0.14} ${h * 0.12} L${cx + w * 0.14} ${h * 0.12} L${cx + w * 0.1} ${h * 0.82} L${cx - w * 0.1} ${h * 0.82} Z`} fill={wood.base} />
          {[0.3, 0.45, 0.6].map((f) => (
            <Rect key={f} x={cx - w * 0.1} y={h * f} width={w * 0.2} height={3} fill={wood.dark} opacity={0.5} />
          ))}
          <Rect x={w * 0.2} y={h * 0.82} width={w * 0.6} height={h * 0.08} fill={wood.dark} />
          <Rect x={w * 0.12} y={h * 0.9} width={w * 0.76} height={h * 0.1} rx={3} fill={wood.base} />
        </Svg>
      );
    case 'stand':
      return (
        <Svg width={w} height={h * 0.75}>
          <Rect x={0} y={0} width={w} height={h * 0.06} rx={3} fill={wood.base} />
          <Rect x={w * 0.04} y={h * 0.06} width={w * 0.92} height={h * 0.04} fill={wood.dark} />
          <Path d={`M${w * 0.12} ${h * 0.1} L${w * 0.06} ${h * 0.75} L${w * 0.12} ${h * 0.75} L${w * 0.2} ${h * 0.1} Z`} fill={wood.base} />
          <Path d={`M${w * 0.88} ${h * 0.1} L${w * 0.94} ${h * 0.75} L${w * 0.88} ${h * 0.75} L${w * 0.8} ${h * 0.1} Z`} fill={wood.base} />
          <Rect x={w * 0.12} y={h * 0.5} width={w * 0.76} height={4} fill={wood.dark} />
        </Svg>
      );
    default: // lectern
      return (
        <Svg width={w} height={h}>
          <Path d={`M0 ${h * 0.02} L${w} ${h * 0.02} L${w * 0.94} ${h * 0.16} L${w * 0.06} ${h * 0.16} Z`} fill={wood.base} />
          <Rect x={w * 0.06} y={h * 0.16} width={w * 0.88} height={h * 0.03} fill={wood.dark} />
          <Path d={`M${w * 0.18} ${h * 0.19} L${w * 0.82} ${h * 0.19} L${w * 0.72} ${h * 0.86} L${w * 0.28} ${h * 0.86} Z`} fill={wood.base} />
          <Path d={`M${w * 0.26} ${h * 0.26} L${w * 0.74} ${h * 0.26} L${w * 0.67} ${h * 0.78} L${w * 0.33} ${h * 0.78} Z`} fill={wood.dark} opacity={0.45} />
          <Ellipse cx={cx} cy={h * 0.93} rx={w * 0.36} ry={h * 0.06} fill={wood.dark} />
        </Svg>
      );
  }
}
