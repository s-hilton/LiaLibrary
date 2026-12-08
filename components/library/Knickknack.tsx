import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { shade, type KnickknackKind } from '@/lib/design';

export const KNICKKNACK_WIDTH: Record<KnickknackKind, number> = {
  candle: 26, plant: 44, bookend: 22, lantern: 34, teacup: 40, crystal: 30, skull: 36, hourglass: 26,
};

export const KNICKKNACK_HEIGHT = 80;

/** Horizontal shading for anything round: shadowed sides, a soft highlight left of centre. */
function Round({ id, color, lit = 0.22 }: { id: string; color: string; lit?: number }) {
  return (
    <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
      <Stop offset="0" stopColor={shade(color, -0.45)} />
      <Stop offset="0.3" stopColor={shade(color, lit)} />
      <Stop offset="0.55" stopColor={color} />
      <Stop offset="1" stopColor={shade(color, -0.5)} />
    </LinearGradient>
  );
}

/** Small decorations that sit on a shelf, drawn on an 80-unit-tall canvas and scaled. */
export function KnickknackArt({ kind, scale = 1, accent }: { kind: KnickknackKind; scale?: number; accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const u = (n: string) => `url(#${id(n)})`;
  const w = KNICKKNACK_WIDTH[kind];
  const h = KNICKKNACK_HEIGHT;
  const brass = '#a8864f';
  const cx = w / 2;

  return (
    <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`}>
      <Defs>
        <Round id={id('brass')} color={brass} lit={0.35} />
        <Round id={id('wax')} color="#e9dcc2" lit={0.25} />
        <Round id={id('pot')} color={shade(accent, -0.1)} />
        <Round id={id('iron')} color="#3a3633" lit={0.3} />
        <Round id={id('porcelain')} color="#efe8dc" lit={0.3} />
        <Round id={id('stone')} color="#7d7468" lit={0.25} />
        <Round id={id('wood')} color="#6b4a2f" lit={0.25} />
        <RadialGradient id={id('glow')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#ffd98a" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#ffb347" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={id('flame')} x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0" stopColor="#7fa0d8" />
          <Stop offset="0.18" stopColor="#fff4cf" />
          <Stop offset="0.6" stopColor="#ffc451" />
          <Stop offset="1" stopColor="#e86f1a" stopOpacity={0.2} />
        </LinearGradient>
        <RadialGradient id={id('bone')} cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#f3ecdc" />
          <Stop offset="0.6" stopColor="#d9ccb0" />
          <Stop offset="1" stopColor="#9c8c6e" />
        </RadialGradient>
        <LinearGradient id={id('glass')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.12} />
          <Stop offset="0.25" stopColor="#ffffff" stopOpacity={0.45} />
          <Stop offset="0.4" stopColor="#ffffff" stopOpacity={0.08} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0.2} />
        </LinearGradient>
        <LinearGradient id={id('amethyst')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#d4c0ec" />
          <Stop offset="0.5" stopColor="#8e6bb8" />
          <Stop offset="1" stopColor="#4b3270" />
        </LinearGradient>
        <LinearGradient id={id('leaf')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7ea25e" />
          <Stop offset="1" stopColor="#2f4f25" />
        </LinearGradient>
        <RadialGradient id={id('shadow')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#000" stopOpacity={0.5} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </RadialGradient>
      </Defs>

      {/* contact shadow on the shelf */}
      <Ellipse cx={cx} cy={h - 1.5} rx={w / 2} ry={2.5} fill={u('shadow')} />

      {kind === 'candle' && (
        <G>
          <Circle cx={cx} cy={h - 50} r={13} fill={u('glow')} />
          <Path d={`M${cx} ${h - 60} C ${cx + 3.5} ${h - 53}, ${cx + 3} ${h - 47}, ${cx} ${h - 46} C ${cx - 3} ${h - 47}, ${cx - 3.5} ${h - 53}, ${cx} ${h - 60} Z`} fill={u('flame')} />
          <Rect x={cx - 0.5} y={h - 47} width={1} height={3} fill="#2a2018" />
          <Rect x={cx - 5} y={h - 44} width={10} height={33} rx={1.5} fill={u('wax')} />
          {/* a drip and the lit, slightly translucent top */}
          <Path d={`M${cx + 1} ${h - 44} q 1.5 6 0 9 q -1 2 -1.5 0 q 0 -4 -0.5 -9 Z`} fill="#f4ead7" opacity={0.9} />
          <Ellipse cx={cx} cy={h - 44} rx={5} ry={1.4} fill="#fff6e0" opacity={0.8} />
          <Ellipse cx={cx} cy={h - 11} rx={11} ry={2.6} fill={shade(brass, -0.3)} />
          <Rect x={2} y={h - 12} width={w - 4} height={3} rx={1.5} fill={u('brass')} />
          <Rect x={cx - 3} y={h - 9} width={6} height={6} fill={u('brass')} />
          <Ellipse cx={cx} cy={h - 3} rx={8} ry={2} fill={u('brass')} />
        </G>
      )}
      {kind === 'plant' && (
        <G>
          <Path d={`M${cx} ${h - 22} C ${cx - 18} ${h - 40}, ${cx - 20} ${h - 60}, ${cx - 4} ${h - 62} C ${cx - 6} ${h - 48}, ${cx - 2} ${h - 32}, ${cx} ${h - 22}`} fill={u('leaf')} />
          <Path d={`M${cx} ${h - 22} C ${cx + 18} ${h - 36}, ${cx + 20} ${h - 54}, ${cx + 6} ${h - 58} C ${cx + 6} ${h - 44}, ${cx + 2} ${h - 30}, ${cx} ${h - 22}`} fill={u('leaf')} opacity={0.85} />
          <Path d={`M${cx} ${h - 22} C ${cx - 2} ${h - 40}, ${cx + 2} ${h - 58}, ${cx} ${h - 70} C ${cx + 5} ${h - 56}, ${cx + 4} ${h - 38}, ${cx} ${h - 22}`} fill={shade('#3d6630', -0.1)} />
          {/* leaf veins */}
          <Path d={`M${cx - 1} ${h - 24} Q ${cx - 9} ${h - 42} ${cx - 5} ${h - 60} M${cx + 1} ${h - 24} Q ${cx + 9} ${h - 40} ${cx + 5} ${h - 56}`} stroke="#c9dcae" strokeOpacity={0.35} strokeWidth={0.6} fill="none" />
          <Path d={`M${cx - 12} ${h - 24} L${cx + 12} ${h - 24} L${cx + 9} ${h - 1} L${cx - 9} ${h - 1} Z`} fill={u('pot')} />
          <Rect x={cx - 14} y={h - 27} width={28} height={5} rx={1.5} fill={u('pot')} />
          <Rect x={cx - 14} y={h - 22.5} width={28} height={1.2} fill="#000" opacity={0.25} />
          <Ellipse cx={cx} cy={h - 26.5} rx={12} ry={1.6} fill="#3b2a1d" />
        </G>
      )}
      {kind === 'bookend' && (
        <G>
          <Rect x={2} y={h * 0.32} width={9} height={h * 0.68} rx={1} fill={u('stone')} />
          <Rect x={2} y={h - 6} width={w - 2} height={6} rx={1} fill={u('stone')} />
          <Circle cx={6.5} cy={h * 0.32} r={5.5} fill={u('stone')} />
          <Circle cx={5} cy={h * 0.3} r={2} fill="#fff" opacity={0.18} />
        </G>
      )}
      {kind === 'lantern' && (
        <G>
          <Circle cx={cx} cy={h - 26} r={18} fill={u('glow')} />
          <Path d={`M${cx - 6} ${h - 52} Q ${cx} ${h - 63} ${cx + 6} ${h - 52}`} stroke="#2e2b28" strokeWidth={1.8} fill="none" />
          <Path d={`M4 ${h - 44} L${w - 4} ${h - 44} L${w - 8} ${h - 52} L8 ${h - 52} Z`} fill={u('iron')} />
          <Rect x={6} y={h - 44} width={w - 12} height={36} fill="#f2c46a" opacity={0.75} />
          <Ellipse cx={cx} cy={h - 22} rx={2.6} ry={5.5} fill={u('flame')} />
          <Rect x={6} y={h - 44} width={w - 12} height={36} fill={u('glass')} />
          <Rect x={6} y={h - 44} width={2.4} height={36} fill={u('iron')} />
          <Rect x={w - 8.4} y={h - 44} width={2.4} height={36} fill={u('iron')} />
          <Rect x={3} y={h - 8} width={w - 6} height={7} rx={1} fill={u('iron')} />
        </G>
      )}
      {kind === 'teacup' && (
        <G>
          <Ellipse cx={cx} cy={h - 3.5} rx={w / 2 - 1} ry={3} fill={u('porcelain')} />
          <Path d={`M${w - 12} ${h - 22} Q ${w - 1} ${h - 22} ${w - 13} ${h - 11}`} stroke="#d8cfc1" strokeWidth={3} fill="none" />
          <Path d={`M7 ${h - 26} L${w - 11} ${h - 26} Q ${w - 12} ${h - 6} ${cx - 2} ${h - 6} Q 8 ${h - 6} 7 ${h - 26} Z`} fill={u('porcelain')} />
          <Ellipse cx={cx - 2} cy={h - 26} rx={(w - 18) / 2} ry={2} fill="#6b4a2f" />
          <Rect x={8} y={h - 22} width={w - 20} height={2} fill={accent} opacity={0.8} />
          <Path d={`M${cx - 4} ${h - 30} q 3 -5 0 -10 q -3 -5 0 -10`} stroke="#ffffff" strokeOpacity={0.3} strokeWidth={1.2} fill="none" />
        </G>
      )}
      {kind === 'crystal' && (
        <G>
          <Ellipse cx={cx} cy={h - 4} rx={w / 2 - 2} ry={3.5} fill={u('stone')} />
          <Path d={`M${cx} ${h - 46} L${cx + 8} ${h - 28} L${cx + 3} ${h - 6} L${cx - 4} ${h - 6} L${cx - 8} ${h - 28} Z`} fill={u('amethyst')} />
          <Path d={`M${cx} ${h - 46} L${cx + 8} ${h - 28} L${cx + 3} ${h - 6} L${cx} ${h - 26} Z`} fill="#000" opacity={0.25} />
          <Path d={`M${cx} ${h - 46} L${cx - 3} ${h - 30} L${cx - 8} ${h - 28} Z`} fill="#fff" opacity={0.35} />
          <Path d={`M${cx - 10} ${h - 24} L${cx - 5} ${h - 16} L${cx - 8} ${h - 6} L${cx - 13} ${h - 13} Z`} fill={u('amethyst')} opacity={0.9} />
        </G>
      )}
      {kind === 'skull' && (
        <G>
          <Path d={`M6 ${h - 22} Q 6 ${h - 45} ${cx} ${h - 45} Q ${w - 6} ${h - 45} ${w - 6} ${h - 22} Q ${w - 8} ${h - 16} ${w - 11} ${h - 14} L11 ${h - 14} Q 8 ${h - 16} 6 ${h - 22} Z`} fill={u('bone')} />
          <Path d={`M11 ${h - 15} L${w - 11} ${h - 15} L${w - 12} ${h - 5} Q ${cx} ${h - 2} 12 ${h - 5} Z`} fill={u('bone')} />
          {/* sockets: deep, soft-edged */}
          <Ellipse cx={cx - 7} cy={h - 27} rx={4.8} ry={5} fill="#241c17" />
          <Ellipse cx={cx + 7} cy={h - 27} rx={4.8} ry={5} fill="#241c17" />
          <Ellipse cx={cx - 7} cy={h - 29.5} rx={4.6} ry={1.6} fill="#7a6a52" opacity={0.5} />
          <Ellipse cx={cx + 7} cy={h - 29.5} rx={4.6} ry={1.6} fill="#7a6a52" opacity={0.5} />
          <Path d={`M${cx} ${h - 22} l -2.4 4.5 q 2.4 1 4.8 0 z`} fill="#2b2420" />
          {[-6, -2, 2, 6].map((x) => (
            <Rect key={x} x={cx + x - 0.4} y={h - 13} width={0.8} height={6} fill="#6d604c" opacity={0.7} />
          ))}
          <Path d={`M10 ${h - 36} Q ${cx - 4} ${h - 44} ${cx + 4} ${h - 42}`} stroke="#fff" strokeOpacity={0.35} strokeWidth={1.2} fill="none" />
        </G>
      )}
      {kind === 'hourglass' && (
        <G>
          <Path d={`M6 ${h - 46} L${w - 6} ${h - 46} L${cx + 2} ${h - 25} L${w - 6} ${h - 4} L6 ${h - 4} L${cx - 2} ${h - 25} Z`} fill="#cfdde3" opacity={0.25} />
          <Path d={`M8 ${h - 4} L${w - 8} ${h - 4} L${cx} ${h - 15} Z`} fill="#d9b46a" />
          <Path d={`M10.5 ${h - 40} L${w - 10.5} ${h - 40} L${cx} ${h - 28} Z`} fill="#d9b46a" />
          <Rect x={cx - 0.4} y={h - 26} width={0.8} height={11} fill="#d9b46a" opacity={0.8} />
          <Path d={`M6 ${h - 46} L${w - 6} ${h - 46} L${cx + 2} ${h - 25} L${w - 6} ${h - 4} L6 ${h - 4} L${cx - 2} ${h - 25} Z`} fill={u('glass')} />
          <Rect x={2} y={h - 50} width={w - 4} height={4} rx={1} fill={u('wood')} />
          <Rect x={2} y={h - 4} width={w - 4} height={4} rx={1} fill={u('wood')} />
          <Rect x={3} y={h - 46} width={1.6} height={42} fill={u('wood')} />
          <Rect x={w - 4.6} y={h - 46} width={1.6} height={42} fill={u('wood')} />
        </G>
      )}
    </Svg>
  );
}
