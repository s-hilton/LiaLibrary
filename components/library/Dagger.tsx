import { useId } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { GEMS, GRIPS, METALS, shade, type Design } from '@/lib/design';

/** Height of the drawing in viewBox units; width is 64. The blade enters the surface at ENTRY_Y. */
export const DAGGER_VIEW = { width: 64, height: 132 };
export const ENTRY_Y = 118;

/**
 * A dagger pointing down, its blade sunk into the surface below at ENTRY_Y.
 * `count` is engraved on the blade.
 */
export function Dagger({ dagger, count, height, stabbed = true }: { dagger: Design['dagger']; count: number | string; height: number; stabbed?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const metal = METALS[dagger.metal];
  const grip = GRIPS[dagger.grip].color;
  const gem = GEMS[dagger.gem].color;
  const scale = height / DAGGER_VIEW.height;
  const cx = 32;
  const guardY = 46;
  const bladeTop = guardY + 8;
  // When stabbed, the blade runs on past the surface and is clipped there, so it looks buried.
  const tipY = stabbed ? 150 : 130;
  const half = dagger.style === 'stiletto' ? 8 : 12; // blade half-width at the guard

  // Blade outline: straight taper, or wavy for the kris.
  let blade: string;
  if (dagger.style === 'kris') {
    const waves = 4;
    const seg = (tipY - bladeTop) / waves;
    let left = `M${cx - half} ${bladeTop}`;
    for (let i = 0; i < waves; i++) {
      const w = half * (1 - (i + 1) / (waves + 1));
      left += ` Q ${cx - w - 5} ${bladeTop + seg * (i + 0.5)} ${cx - w} ${bladeTop + seg * (i + 1)}`;
    }
    let right = '';
    for (let i = waves - 1; i >= 0; i--) {
      const w = half * (1 - i / (waves + 1));
      right += ` Q ${cx + w + 5} ${bladeTop + seg * (i + 0.5)} ${cx + w} ${bladeTop + seg * i}`;
    }
    blade = `${left} L${cx} ${tipY + 6} L${cx + half * (1 / (waves + 1))} ${tipY}${right} Z`;
  } else {
    blade = `M${cx - half} ${bladeTop} L${cx + half} ${bladeTop} L${cx + half * 0.75} ${tipY - 22} L${cx} ${tipY + 8} L${cx - half * 0.75} ${tipY - 22} Z`;
  }

  // Cross-guard shapes.
  const guard =
    dagger.style === 'ornate'
      ? `M6 ${guardY + 2} C 6 ${guardY - 8}, 14 ${guardY - 6}, 14 ${guardY} L50 ${guardY} C 50 ${guardY - 6}, 58 ${guardY - 8}, 58 ${guardY + 2} C 58 ${guardY + 10}, 50 ${guardY + 10}, 50 ${guardY + 8} L14 ${guardY + 8} C 14 ${guardY + 10}, 6 ${guardY + 10}, 6 ${guardY + 2} Z`
      : dagger.style === 'kris'
        ? `M12 ${guardY + 8} Q 10 ${guardY - 2} 22 ${guardY} L48 ${guardY - 2} Q 56 ${guardY + 4} 46 ${guardY + 8} Z`
        : dagger.style === 'stiletto'
          ? `M18 ${guardY} L46 ${guardY} L44 ${guardY + 7} L20 ${guardY + 7} Z`
          : `M8 ${guardY + 1} L56 ${guardY + 1} L54 ${guardY + 7} L10 ${guardY + 7} Z`;

  const digits = String(count);
  // Fit the count across the blade: the stiletto's is narrower, and long counts get smaller type.
  const bladeWidth = dagger.style === 'stiletto' ? 14 : 22;
  const fontSize = Math.min(17, dagger.style === 'stiletto' ? 13 : 17, (bladeWidth / (digits.length * 0.62)));

  return (
    <Svg width={DAGGER_VIEW.width * scale} height={DAGGER_VIEW.height * scale} viewBox={`0 0 ${DAGGER_VIEW.width} ${DAGGER_VIEW.height}`}>
      <Defs>
        <LinearGradient id={id('blade')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={metal.dark} />
          <Stop offset="0.45" stopColor={metal.light} />
          <Stop offset="0.55" stopColor={metal.base} />
          <Stop offset="1" stopColor={metal.dark} />
        </LinearGradient>
        <LinearGradient id={id('metal')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={metal.light} />
          <Stop offset="0.5" stopColor={metal.base} />
          <Stop offset="1" stopColor={metal.dark} />
        </LinearGradient>
        <LinearGradient id={id('grip')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={shade(grip, 0.25)} />
          <Stop offset="0.5" stopColor={grip} />
          <Stop offset="1" stopColor={shade(grip, -0.35)} />
        </LinearGradient>
        <ClipPath id={id('above')}>
          <Rect x={0} y={0} width={DAGGER_VIEW.width} height={stabbed ? ENTRY_Y : DAGGER_VIEW.height} />
        </ClipPath>
      </Defs>

      {stabbed && <Ellipse cx={cx} cy={ENTRY_Y + 4} rx={18} ry={4} fill="#000" opacity={0.3} />}

      {/* blade */}
      <G clipPath={`url(#${id('above')})`}>
        <Path d={blade} fill={`url(#${id('blade')})`} stroke={metal.dark} strokeWidth={0.8} />
        {dagger.style !== 'kris' && <Path d={`M${cx} ${bladeTop + 30} L${cx} ${Math.min(tipY - 6, ENTRY_Y)}`} stroke={metal.dark} strokeOpacity={0.35} strokeWidth={1.2} />}
      </G>
      {/* engraved count: dark cut with a bright lower lip */}
      <SvgText x={cx + 0.6} y={bladeTop + 24.6} fontSize={fontSize} fontWeight="bold" fill={metal.light} fillOpacity={0.7} textAnchor="middle" fontFamily="Georgia, serif">
        {digits}
      </SvgText>
      <SvgText x={cx} y={bladeTop + 24} fontSize={fontSize} fontWeight="bold" fill={metal.engrave} textAnchor="middle" fontFamily="Georgia, serif">
        {digits}
      </SvgText>

      {/* where the blade bites into the surface */}
      {stabbed && (
        <G>
          <Path d={`M${cx - half * 0.9} ${ENTRY_Y} L${cx + half * 0.9} ${ENTRY_Y}`} stroke="#000" strokeWidth={3} strokeLinecap="round" opacity={0.75} />
          <Path d={`M${cx - half * 0.9} ${ENTRY_Y} l-7 -3 M${cx - half * 0.9} ${ENTRY_Y} l-6 5 M${cx + half * 0.9} ${ENTRY_Y} l7 -4 M${cx + half * 0.9} ${ENTRY_Y} l5 6`} stroke="#000" strokeOpacity={0.55} strokeWidth={1.2} strokeLinecap="round" />
        </G>
      )}

      {/* guard */}
      <Path d={guard} fill={`url(#${id('metal')})`} stroke={metal.dark} strokeWidth={0.8} />
      {dagger.style === 'ornate' && <Circle cx={cx} cy={guardY + 4} r={3.5} fill={gem ?? metal.light} stroke={metal.dark} strokeWidth={0.6} />}

      {/* grip with wrapping */}
      <Rect x={cx - 5.5} y={16} width={11} height={guardY - 16} rx={3} fill={`url(#${id('grip')})`} />
      {Array.from({ length: 6 }, (_, i) => (
        <Path key={i} d={`M${cx - 5.5} ${19 + i * 4.5} L${cx + 5.5} ${22 + i * 4.5}`} stroke={shade(grip, -0.45)} strokeWidth={1} opacity={0.7} />
      ))}
      <Rect x={cx - 7} y={14} width={14} height={4} rx={1.5} fill={`url(#${id('metal')})`} />

      {/* pommel */}
      {dagger.style === 'kris' ? (
        <Path d={`M${cx - 6} 15 Q ${cx - 9} 4 ${cx + 2} 2 Q ${cx + 10} 4 ${cx + 6} 15 Z`} fill={`url(#${id('metal')})`} stroke={metal.dark} strokeWidth={0.8} />
      ) : (
        <Circle cx={cx} cy={9} r={dagger.style === 'stiletto' ? 5 : 7} fill={`url(#${id('metal')})`} stroke={metal.dark} strokeWidth={0.8} />
      )}
      {gem && <Circle cx={cx} cy={9} r={dagger.style === 'ornate' ? 3.5 : 3} fill={gem} stroke={shade(gem, -0.4)} strokeWidth={0.6} />}
      {gem && <Circle cx={cx - 1} cy={8} r={1} fill="#fff" opacity={0.8} />}
    </Svg>
  );
}
