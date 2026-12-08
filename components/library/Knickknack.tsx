import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import type { KnickknackKind } from '@/lib/design';

export const KNICKKNACK_WIDTH: Record<KnickknackKind, number> = {
  candle: 26, plant: 44, bookend: 22, lantern: 34, teacup: 40, crystal: 30, skull: 36, hourglass: 26,
};

export const KNICKKNACK_HEIGHT = 80;

/** Small decorations that sit on a shelf, drawn on an 80-unit-tall canvas and scaled. */
export function KnickknackArt({ kind, scale = 1, accent }: { kind: KnickknackKind; scale?: number; accent: string }) {
  const w = KNICKKNACK_WIDTH[kind];
  const h = KNICKKNACK_HEIGHT;
  return (
    <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`}>
      {kind === 'candle' && (
        <>
          <Ellipse cx={w / 2} cy={h - 22 - h * 0.35} rx={4} ry={7} fill="#ffcf5a" />
          <Ellipse cx={w / 2} cy={h - 20 - h * 0.35} rx={2} ry={4} fill="#fff3c4" />
          <Rect x={w / 2 - 5} y={h - 12 - h * 0.35} width={10} height={h * 0.35} rx={2} fill="#f4ead7" />
          <Rect x={2} y={h - 12} width={w - 4} height={4} rx={2} fill="#b08d57" />
          <Rect x={w / 2 - 3} y={h - 8} width={6} height={8} fill="#b08d57" />
        </>
      )}
      {kind === 'plant' && (
        <>
          <Path d={`M${w / 2} ${h - 22} C ${w / 2 - 18} ${h - 40}, ${w / 2 - 20} ${h - 60}, ${w / 2 - 4} ${h - 62} C ${w / 2 - 6} ${h - 48}, ${w / 2 - 2} ${h - 32}, ${w / 2} ${h - 22}`} fill="#4f7a3a" />
          <Path d={`M${w / 2} ${h - 22} C ${w / 2 + 18} ${h - 36}, ${w / 2 + 20} ${h - 54}, ${w / 2 + 6} ${h - 58} C ${w / 2 + 6} ${h - 44}, ${w / 2 + 2} ${h - 30}, ${w / 2} ${h - 22}`} fill="#6b9a4a" />
          <Path d={`M${w / 2} ${h - 22} C ${w / 2 - 2} ${h - 40}, ${w / 2 + 2} ${h - 58}, ${w / 2} ${h - 70} C ${w / 2 + 5} ${h - 56}, ${w / 2 + 4} ${h - 38}, ${w / 2} ${h - 22}`} fill="#3d6630" />
          <Path d={`M${w / 2 - 13} ${h - 24} L${w / 2 + 13} ${h - 24} L${w / 2 + 9} ${h} L${w / 2 - 9} ${h} Z`} fill={accent} />
          <Rect x={w / 2 - 15} y={h - 27} width={30} height={5} rx={2} fill={accent} opacity={0.85} />
        </>
      )}
      {kind === 'bookend' && (
        <>
          <Rect x={2} y={h * 0.35} width={8} height={h * 0.65} fill="#7a6a58" />
          <Rect x={2} y={h - 6} width={w - 2} height={6} fill="#5f5243" />
          <Circle cx={6} cy={h * 0.35} r={5} fill="#8f7d68" />
        </>
      )}
      {kind === 'lantern' && (
        <>
          <Path d={`M${w / 2 - 6} ${h - 52} Q ${w / 2} ${h - 62} ${w / 2 + 6} ${h - 52}`} stroke="#2e2e2e" strokeWidth={2} fill="none" />
          <Path d={`M4 ${h - 44} L${w - 4} ${h - 44} L${w - 8} ${h - 52} L8 ${h - 52} Z`} fill="#2e2e2e" />
          <Rect x={6} y={h - 44} width={w - 12} height={36} fill="#ffd77a" opacity={0.85} />
          <Ellipse cx={w / 2} cy={h - 24} rx={3} ry={6} fill="#ff9d2e" />
          <Rect x={6} y={h - 44} width={2.5} height={36} fill="#2e2e2e" />
          <Rect x={w - 8.5} y={h - 44} width={2.5} height={36} fill="#2e2e2e" />
          <Rect x={3} y={h - 8} width={w - 6} height={8} fill="#2e2e2e" />
        </>
      )}
      {kind === 'teacup' && (
        <>
          <Ellipse cx={w / 2} cy={h - 3} rx={w / 2 - 1} ry={3} fill="#e8dfd0" />
          <Path d={`M7 ${h - 26} L${w - 11} ${h - 26} Q ${w - 12} ${h - 6} ${w / 2 - 2} ${h - 6} Q 8 ${h - 6} 7 ${h - 26} Z`} fill="#f6f1e7" />
          <Path d={`M${w - 12} ${h - 22} Q ${w - 1} ${h - 22} ${w - 13} ${h - 12}`} stroke="#f6f1e7" strokeWidth={3} fill="none" />
          <Rect x={8} y={h - 22} width={w - 20} height={3} fill={accent} />
          <Path d={`M${w / 2 - 4} ${h - 30} q 3 -5 0 -10 q -3 -5 0 -10`} stroke="#ffffff" strokeOpacity={0.6} strokeWidth={1.5} fill="none" />
        </>
      )}
      {kind === 'crystal' && (
        <>
          <Path d={`M${w / 2} ${h - 44} L${w / 2 + 8} ${h - 28} L${w / 2} ${h - 6} L${w / 2 - 8} ${h - 28} Z`} fill="#b59ad6" />
          <Path d={`M${w / 2} ${h - 44} L${w / 2 + 8} ${h - 28} L${w / 2} ${h - 6} Z`} fill="#8f6fbf" />
          <Path d={`M${w / 2 - 10} ${h - 24} L${w / 2 - 5} ${h - 16} L${w / 2 - 9} ${h - 6} L${w / 2 - 14} ${h - 14} Z`} fill="#cbb6e6" />
          <Ellipse cx={w / 2} cy={h - 4} rx={w / 2 - 2} ry={4} fill="#6d5a4a" />
        </>
      )}
      {kind === 'skull' && (
        <>
          <Path d={`M6 ${h - 22} Q 6 ${h - 44} ${w / 2} ${h - 44} Q ${w - 6} ${h - 44} ${w - 6} ${h - 22} L${w - 10} ${h - 14} L10 ${h - 14} Z`} fill="#ece4d2" />
          <Rect x={11} y={h - 15} width={w - 22} height={11} rx={3} fill="#ece4d2" />
          <Ellipse cx={w / 2 - 7} cy={h - 27} rx={4.5} ry={5} fill="#2b2420" />
          <Ellipse cx={w / 2 + 7} cy={h - 27} rx={4.5} ry={5} fill="#2b2420" />
          <Path d={`M${w / 2} ${h - 21} l -2 4 h 4 z`} fill="#2b2420" />
          {[ -6, -2, 2, 6 ].map((x) => (
            <Rect key={x} x={w / 2 + x - 0.5} y={h - 12} width={1} height={6} fill="#b5ab98" />
          ))}
        </>
      )}
      {kind === 'hourglass' && (
        <>
          <Rect x={2} y={h - 50} width={w - 4} height={4} fill="#7a5a36" />
          <Rect x={2} y={h - 4} width={w - 4} height={4} fill="#7a5a36" />
          <Path d={`M6 ${h - 46} L${w - 6} ${h - 46} L${w / 2 + 2} ${h - 25} L${w - 6} ${h - 4} L6 ${h - 4} L${w / 2 - 2} ${h - 25} Z`} fill="#dfeaf0" opacity={0.7} />
          <Path d={`M8 ${h - 4} L${w - 8} ${h - 4} L${w / 2} ${h - 14} Z`} fill="#e0b867" />
          <Path d={`M10 ${h - 40} L${w - 10} ${h - 40} L${w / 2} ${h - 28} Z`} fill="#e0b867" />
        </>
      )}
    </Svg>
  );
}
