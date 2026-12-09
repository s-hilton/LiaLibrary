import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { mute, shade, WOODS, type Design } from '@/lib/design';

/** Height of the podium drawing for a given top-surface width. */
export const podiumHeight = (design: Design, width: number) => (design.podium.style === 'stand' ? width * 0.72 : width * 0.95);

/** The furniture under the current book. `width` is the top surface. */
export function PodiumArt({ design, width }: { design: Design; width: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const u = (n: string) => `url(#${id(n)})`;
  const raw = WOODS[design.podium.wood];
  const wood = { base: mute(raw.base, 0.05), dark: mute(raw.dark, 0.05), light: mute(raw.light, 0.05) };
  const w = width;
  const h = podiumHeight(design, width);
  const cx = w / 2;

  const defs = (
    <Defs>
      {/* turned wood: dark rims, a polished highlight left of centre */}
      <LinearGradient id={id('w')} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor={shade(wood.dark, -0.3)} />
        <Stop offset="0.22" stopColor={wood.base} />
        <Stop offset="0.36" stopColor={shade(wood.light, 0.1)} />
        <Stop offset="0.55" stopColor={wood.base} />
        <Stop offset="0.85" stopColor={wood.dark} />
        <Stop offset="1" stopColor={shade(wood.dark, -0.4)} />
      </LinearGradient>
      <LinearGradient id={id('t')} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={shade(wood.light, 0.15)} />
        <Stop offset="0.3" stopColor={wood.base} />
        <Stop offset="1" stopColor={shade(wood.dark, -0.25)} />
      </LinearGradient>
      <LinearGradient id={id('under')} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#000" stopOpacity={0.45} />
        <Stop offset="1" stopColor="#000" stopOpacity={0} />
      </LinearGradient>
      <RadialGradient id={id('floor')} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor="#000" stopOpacity={0.55} />
        <Stop offset="1" stopColor="#000" stopOpacity={0} />
      </RadialGradient>
      <LinearGradient id={id('gloss')} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#fff" stopOpacity={0} />
        <Stop offset="0.35" stopColor="#fff" stopOpacity={0.22} />
        <Stop offset="0.6" stopColor="#fff" stopOpacity={0} />
      </LinearGradient>
    </Defs>
  );

  if (design.podium.style === 'pedestal') {
    return (
      <Svg width={w} height={h}>
        {defs}
        <Ellipse cx={cx} cy={h - 4} rx={w * 0.5} ry={9} fill={u('floor')} />
        {/* top slab: edge, then the moulding under it */}
        <Rect x={w * 0.03} y={0} width={w * 0.94} height={h * 0.06} rx={4} fill={u('t')} />
        <Rect x={w * 0.03} y={0} width={w * 0.94} height={h * 0.06} rx={4} fill={u('gloss')} />
        <Rect x={w * 0.1} y={h * 0.06} width={w * 0.8} height={h * 0.04} fill={u('w')} />
        <Rect x={w * 0.1} y={h * 0.06} width={w * 0.8} height={h * 0.02} fill={u('under')} />
        <Path d={`M${w * 0.14} ${h * 0.1} Q ${cx} ${h * 0.2} ${w * 0.86} ${h * 0.1} Z`} fill={u('w')} />
        {/* fluted column */}
        <Path d={`M${cx - w * 0.15} ${h * 0.14} L${cx + w * 0.15} ${h * 0.14} L${cx + w * 0.11} ${h * 0.8} L${cx - w * 0.11} ${h * 0.8} Z`} fill={u('w')} />
        {[-0.09, -0.045, 0, 0.045, 0.09].map((f) => (
          <G key={f}>
            <Path d={`M${cx + w * f} ${h * 0.18} L${cx + w * f * 0.72} ${h * 0.76}`} stroke="#000" strokeOpacity={0.28} strokeWidth={2.2} strokeLinecap="round" />
            <Path d={`M${cx + w * f + 1.6} ${h * 0.18} L${cx + w * f * 0.72 + 1.3} ${h * 0.76}`} stroke="#fff" strokeOpacity={0.1} strokeWidth={1} strokeLinecap="round" />
          </G>
        ))}
        <Rect x={cx - w * 0.15} y={h * 0.14} width={w * 0.3} height={h * 0.05} fill={u('under')} />
        <Rect x={cx - w * 0.17} y={h * 0.13} width={w * 0.34} height={h * 0.03} rx={2} fill={u('w')} />
        <Rect x={w * 0.22} y={h * 0.79} width={w * 0.56} height={h * 0.06} rx={2} fill={u('w')} />
        <Rect x={w * 0.12} y={h * 0.85} width={w * 0.76} height={h * 0.1} rx={3} fill={u('t')} />
        <Rect x={w * 0.12} y={h * 0.85} width={w * 0.76} height={h * 0.1} rx={3} fill={u('gloss')} />
      </Svg>
    );
  }

  if (design.podium.style === 'stand') {
    return (
      <Svg width={w} height={h}>
        {defs}
        <Ellipse cx={cx} cy={h - 3} rx={w * 0.52} ry={8} fill={u('floor')} />
        {[0.1, 0.9].map((f) => (
          <Path key={f} d={`M${w * f - 6} ${h * 0.2} Q ${w * f + (f < 0.5 ? -10 : 10)} ${h * 0.6} ${w * f + (f < 0.5 ? -4 : 4)} ${h} L${w * f + (f < 0.5 ? 6 : -6)} ${h} Q ${w * f} ${h * 0.6} ${w * f + 6} ${h * 0.2} Z`} fill={u('w')} />
        ))}
        <Rect x={w * 0.1} y={h * 0.62} width={w * 0.8} height={5} rx={2} fill={u('t')} />
        <Rect x={w * 0.04} y={h * 0.08} width={w * 0.92} height={h * 0.12} fill={u('w')} />
        <Rect x={w * 0.04} y={h * 0.08} width={w * 0.92} height={h * 0.03} fill={u('under')} />
        {/* drawer with a recessed edge and a brass pull */}
        <Rect x={w * 0.36} y={h * 0.105} width={w * 0.28} height={h * 0.075} rx={1.5} fill="#000" opacity={0.25} />
        <Rect x={w * 0.365} y={h * 0.11} width={w * 0.27} height={h * 0.065} rx={1.5} fill={u('w')} />
        <Circle cx={cx} cy={h * 0.143} r={2.6} fill="#b8944e" />
        <Circle cx={cx - 0.8} cy={h * 0.138} r={0.9} fill="#fff" opacity={0.6} />
        <Rect x={0} y={0} width={w} height={h * 0.08} rx={3} fill={u('t')} />
        <Rect x={0} y={0} width={w} height={h * 0.08} rx={3} fill={u('gloss')} />
      </Svg>
    );
  }

  // lectern: angled reading slope on a carved panelled body
  return (
    <Svg width={w} height={h}>
      {defs}
      <Ellipse cx={cx} cy={h - 3} rx={w * 0.48} ry={9} fill={u('floor')} />
      <Ellipse cx={cx} cy={h * 0.93} rx={w * 0.36} ry={h * 0.05} fill={u('t')} />
      <Rect x={w * 0.24} y={h * 0.85} width={w * 0.52} height={h * 0.05} fill={u('w')} />
      <Path d={`M${w * 0.16} ${h * 0.2} L${w * 0.84} ${h * 0.2} L${w * 0.74} ${h * 0.86} L${w * 0.26} ${h * 0.86} Z`} fill={u('w')} />
      {/* recessed panel: shadow along the top and left, light on the lower right */}
      <Path d={`M${w * 0.25} ${h * 0.27} L${w * 0.75} ${h * 0.27} L${w * 0.68} ${h * 0.78} L${w * 0.32} ${h * 0.78} Z`} fill="#000" opacity={0.18} />
      <Path d={`M${w * 0.32} ${h * 0.78} L${w * 0.25} ${h * 0.27} L${w * 0.75} ${h * 0.27}`} stroke="#000" strokeOpacity={0.3} strokeWidth={2} fill="none" />
      <Path d={`M${w * 0.75} ${h * 0.27} L${w * 0.68} ${h * 0.78} L${w * 0.32} ${h * 0.78}`} stroke="#fff" strokeOpacity={0.1} strokeWidth={2} fill="none" />
      {/* carved emblem */}
      <G>
        <Circle cx={cx} cy={h * 0.455} r={w * 0.07} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={2} />
        <Circle cx={cx} cy={h * 0.45} r={w * 0.07} fill="none" stroke={wood.light} strokeOpacity={0.45} strokeWidth={1.4} />
        <Path d={`M${cx} ${h * 0.38} L${cx} ${h * 0.52} M${cx - w * 0.07} ${h * 0.45} L${cx + w * 0.07} ${h * 0.45}`} stroke={wood.light} strokeOpacity={0.4} strokeWidth={1.2} />
      </G>
      <Rect x={w * 0.06} y={h * 0.17} width={w * 0.88} height={h * 0.035} fill={u('w')} />
      <Rect x={w * 0.06} y={h * 0.17} width={w * 0.88} height={h * 0.02} fill={u('under')} />
      <Path d={`M0 ${h * 0.03} L${w} ${h * 0.03} L${w * 0.94} ${h * 0.17} L${w * 0.06} ${h * 0.17} Z`} fill={u('t')} />
      <Path d={`M0 ${h * 0.03} L${w} ${h * 0.03} L${w * 0.94} ${h * 0.17} L${w * 0.06} ${h * 0.17} Z`} fill={u('gloss')} />
      <Rect x={w * 0.02} y={h * 0.01} width={w * 0.96} height={h * 0.025} rx={2} fill={u('w')} />
    </Svg>
  );
}
