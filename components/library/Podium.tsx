import { useId } from 'react';
import type { ReactNode } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';

import { shade, WOODS, type Design } from '@/lib/design';

import { ContactShadow, lightDefs, Texture, woodDefs } from './materials';

/** Height of the podium drawing for a given top-surface width. */
export const podiumHeight = (design: Design, width: number) => (design.podium.style === 'stand' ? width * 0.72 : width * 0.95);

const rect = (x: number, y: number, w: number, h: number, r = 0) => {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${x + rr} ${y} H${x + w - rr} Q${x + w} ${y} ${x + w} ${y + rr} V${y + h - rr} Q${x + w} ${y + h} ${x + w - rr} ${y + h} H${x + rr} Q${x} ${y + h} ${x} ${y + h - rr} V${y + rr} Q${x} ${y} ${x + rr} ${y} Z`;
};

/** The furniture under the current book. `width` is the top surface. */
export function PodiumArt({ design, width }: { design: Design; width: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const wood = WOODS[design.podium.wood];
  const mat = woodDefs(`pw${uid}`, wood, 7);
  const light = lightDefs(`pl${uid}`);
  const w = width;
  const h = podiumHeight(design, width);
  const cx = w / 2;
  const edge = shade(wood.dark, -0.25);

  // Each piece is clipped to its own outline so the wood's texture stays inside it.
  const clips: ReactNode[] = [];
  /** A piece of wood: its colour, the wood's texture along the grain, then light across it (`down` for tops and rails, `round` for turned parts). */
  const piece = (d: string, k: string, { along = 'v', lit = 'across', stroke = true }: { along?: 'v' | 'h'; lit?: 'across' | 'down' | 'round'; stroke?: boolean } = {}) => {
    const clipId = `pc${k.replace(/[^a-zA-Z0-9]/g, '')}${uid}`;
    clips.push(
      <ClipPath key={clipId} id={clipId}>
        <Path d={d} />
      </ClipPath>
    );
    return (
      <G key={k}>
        <Path d={d} fill={wood.base} />
        <Texture name={along === 'h' ? 'woodAcross' : 'wood'} x={0} y={0} width={w} height={h} clip={`url(#${clipId})`} opacity={0.7} />
        <Path d={d} fill={light[lit]} />
        {stroke && <Path d={d} fill="none" stroke={edge} strokeWidth={1} strokeOpacity={0.8} />}
      </G>
    );
  };
  /** A thin bright line where a moulding's top edge catches the light. */
  const catchLight = (x1: number, x2: number, y: number, k: string) => <Path key={k} d={`M${x1} ${y} H${x2}`} stroke="#fff4d8" strokeOpacity={0.45} strokeWidth={1} />;

  const defs = (
    <Defs>
      {mat.defs}
      {light.defs}
    </Defs>
  );

  if (design.podium.style === 'pedestal') {
    return (
      <Svg width={w} height={h}>
        {defs}
        <ContactShadow soft={light.soft} cx={cx} cy={h - 3} rx={w * 0.4} ry={5} />
        {/* base */}
        {piece(rect(w * 0.12, h * 0.86, w * 0.76, h * 0.1, 4), 'base', { along: 'h', lit: 'down' })}
        {catchLight(w * 0.13, w * 0.87, h * 0.86 + 1, 'bl')}
        {piece(rect(w * 0.22, h * 0.8, w * 0.56, h * 0.06, 2), 'plinth', { along: 'h', lit: 'down' })}
        {/* fluted column */}
        {piece(`M${cx - w * 0.15} ${h * 0.14} L${cx + w * 0.15} ${h * 0.14} L${cx + w * 0.11} ${h * 0.8} L${cx - w * 0.11} ${h * 0.8} Z`, 'col', { lit: 'round' })}
        {[-0.08, -0.03, 0.02, 0.07].map((f) => (
          <G key={f}>
            <Path d={`M${cx + w * f} ${h * 0.17} L${cx + w * f * 0.75} ${h * 0.77}`} stroke="#000" strokeOpacity={0.35} strokeWidth={2.2} strokeLinecap="round" />
            <Path d={`M${cx + w * f + 1.4} ${h * 0.17} L${cx + w * f * 0.75 + 1.2} ${h * 0.77}`} stroke="#fff4d8" strokeOpacity={0.18} strokeWidth={1} />
          </G>
        ))}
        {/* capital and top */}
        {piece(`M${w * 0.14} ${h * 0.1} Q ${cx} ${h * 0.2} ${w * 0.86} ${h * 0.1} Z`, 'apron', { along: 'h', lit: 'down' })}
        {piece(rect(cx - w * 0.17, h * 0.13, w * 0.34, h * 0.035, 2), 'cap', { along: 'h', lit: 'down' })}
        {piece(rect(w * 0.1, h * 0.06, w * 0.8, h * 0.04), 'rail', { along: 'h', lit: 'down' })}
        {piece(rect(w * 0.03, 0, w * 0.94, h * 0.06, 5), 'top', { along: 'h', lit: 'down' })}
        {catchLight(w * 0.05, w * 0.95, 1, 'tl')}
        <Defs>{clips}</Defs>
      </Svg>
    );
  }

  if (design.podium.style === 'stand') {
    return (
      <Svg width={w} height={h}>
        {defs}
        <ContactShadow soft={light.soft} cx={cx} cy={h - 2} rx={w * 0.44} ry={4} />
        {[0.1, 0.9].map((f) =>
          piece(`M${w * f - 6} ${h * 0.2} Q ${w * f + (f < 0.5 ? -10 : 10)} ${h * 0.6} ${w * f + (f < 0.5 ? -4 : 4)} ${h} L${w * f + (f < 0.5 ? 6 : -6)} ${h} Q ${w * f} ${h * 0.6} ${w * f + 6} ${h * 0.2} Z`, `leg${f}`, { lit: 'round' })
        )}
        {piece(rect(w * 0.1, h * 0.62, w * 0.8, 5, 2), 'stretcher', { along: 'h', lit: 'down' })}
        {piece(rect(w * 0.04, h * 0.08, w * 0.92, h * 0.12), 'apron', { along: 'h' })}
        {/* drawer */}
        {piece(rect(w * 0.42, h * 0.1, w * 0.16, h * 0.06, 2), 'drawer', { along: 'h', lit: 'down' })}
        <Circle cx={cx} cy={h * 0.13} r={2.6} fill="#c9a24a" />
        <Circle cx={cx - 0.8} cy={h * 0.13 - 0.8} r={0.9} fill="#fff6d0" />
        {piece(rect(0, 0, w, h * 0.08, 3), 'top', { along: 'h', lit: 'down' })}
        {catchLight(2, w - 2, 1, 'tl')}
        <Defs>{clips}</Defs>
      </Svg>
    );
  }

  // lectern: angled reading slope on a carved panelled body
  return (
    <Svg width={w} height={h}>
      {defs}
      <ContactShadow soft={light.soft} cx={cx} cy={h * 0.95} rx={w * 0.38} ry={h * 0.045} />
      {piece(`M${cx - w * 0.36} ${h * 0.93} A ${w * 0.36} ${h * 0.05} 0 1 0 ${cx + w * 0.36} ${h * 0.93} A ${w * 0.36} ${h * 0.05} 0 1 0 ${cx - w * 0.36} ${h * 0.93} Z`, 'foot', { along: 'h', lit: 'down' })}
      {piece(rect(w * 0.24, h * 0.86, w * 0.52, h * 0.04), 'plinth', { along: 'h', lit: 'down' })}
      {/* body with a sunken, carved panel */}
      {piece(`M${w * 0.16} ${h * 0.2} L${w * 0.84} ${h * 0.2} L${w * 0.74} ${h * 0.86} L${w * 0.26} ${h * 0.86} Z`, 'body')}
      <Path d={`M${w * 0.25} ${h * 0.27} L${w * 0.75} ${h * 0.27} L${w * 0.68} ${h * 0.78} L${w * 0.32} ${h * 0.78} Z`} fill="#000" opacity={0.22} />
      <Path d={`M${w * 0.25} ${h * 0.27} L${w * 0.75} ${h * 0.27}`} stroke="#000" strokeOpacity={0.45} strokeWidth={2} />
      <Path d={`M${w * 0.32} ${h * 0.78} L${w * 0.68} ${h * 0.78}`} stroke="#fff4d8" strokeOpacity={0.3} strokeWidth={1.2} />
      <G>
        <Circle cx={cx} cy={h * 0.45} r={w * 0.07} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={2.4} />
        <Circle cx={cx - 0.8} cy={h * 0.45 - 0.8} r={w * 0.07} fill="none" stroke={wood.light} strokeOpacity={0.6} strokeWidth={1.4} />
        <Path d={`M${cx} ${h * 0.38} L${cx} ${h * 0.52} M${cx - w * 0.07} ${h * 0.45} L${cx + w * 0.07} ${h * 0.45}`} stroke={wood.light} strokeOpacity={0.55} strokeWidth={1.4} />
      </G>
      {piece(rect(w * 0.06, h * 0.17, w * 0.88, h * 0.03), 'rail', { along: 'h', lit: 'down' })}
      {/* the sloping top, with its book ledge */}
      {piece(`M0 ${h * 0.03} L${w} ${h * 0.03} L${w * 0.94} ${h * 0.17} L${w * 0.06} ${h * 0.17} Z`, 'slope', { along: 'h', lit: 'down' })}
      {piece(rect(w * 0.02, h * 0.01, w * 0.96, h * 0.025, 2), 'ledge', { along: 'h', lit: 'down' })}
      {catchLight(w * 0.03, w * 0.97, h * 0.01 + 0.8, 'tl')}
      <Defs>{clips}</Defs>
    </Svg>
  );
}

/**
 * A small solid silhouette of your podium (lectern, pedestal or stand), for the button that takes
 * you back to it. Drawn on a 24-unit square, like the app's other icons.
 */
export function PodiumIcon({ style, size = 26, color }: { style: Design['podium']['style']; size?: number; color: string }) {
  const shapes: Record<Design['podium']['style'], string[]> = {
    // sloping top with its ledge, a tapering body, a plinth and a round foot
    lectern: [
      'M0.5 1.2 H23.5 V2.2 L22.4 5.2 H1.6 L0.5 2.2 Z',
      'M3.9 5.6 H20.1 L17.8 20.4 H6.2 Z',
      'M5.8 20.7 H18.2 V21.6 H5.8 Z',
      'M3.6 22.6 A8.4 1.3 0 1 0 20.4 22.6 A8.4 1.3 0 1 0 3.6 22.6 Z',
    ],
    // a wide top over a fluted column on a stepped base
    pedestal: [
      'M1 1 H23 V2.6 H1 Z',
      'M3.4 2.6 H20.6 V3.5 H3.4 Z',
      'M3.9 3.5 Q12 6.3 20.1 3.5 Z',
      'M8.2 4.4 H15.8 L14.7 19.2 H9.3 Z',
      'M5.4 19.2 H18.6 V20.6 H5.4 Z',
      'M3 20.8 H21 V23.2 H3 Z',
    ],
    // a table top and apron on two curving legs joined by a stretcher
    stand: [
      'M0.5 4 H23.5 V5.7 H0.5 Z',
      'M1.4 5.7 H22.6 V8.6 H1.4 Z',
      'M1.7 8.6 H4.3 Q3.4 15 4.4 22 H2.6 Q1.2 15 1.7 8.6 Z',
      'M22.3 8.6 H19.7 Q20.6 15 19.6 22 H21.4 Q22.8 15 22.3 8.6 Z',
      'M3.2 15.4 H20.8 V16.6 H3.2 Z',
    ],
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {shapes[style].map((d) => (
        <Path key={d} d={d} fill={color} />
      ))}
    </Svg>
  );
}
