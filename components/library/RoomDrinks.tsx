// Drinks for the podium room: coffee, tea, a teapot, a latte, hot chocolate, a matcha latte, iced
// coffee, coffee to go, a French press and a glass of wine. Each is drawn in its own unit box
// (DRINK_SIZE) like the rest of RoomItems, standing on its base with a contact shadow, handles
// joined to the body, and soft steam rising off the hot ones. They're meant to sit on a table or
// desk; see drinkSurfaces() for where.
import { useId, type ReactNode } from 'react';
import { Animated } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { shade, type Palette, type RoomItem, type RoomItemKind } from '@/lib/design';

import { useLoop } from './RoomLife';

export type DrinkKind = Extract<
  RoomItemKind,
  'coffee' | 'tea' | 'teapot' | 'latte' | 'hot_chocolate' | 'matcha_latte' | 'iced_coffee' | 'coffee_to_go' | 'french_press' | 'wine'
>;

export const DRINK_SIZE: Record<DrinkKind, { w: number; h: number }> = {
  coffee: { w: 46, h: 40 },
  tea: { w: 50, h: 40 },
  teapot: { w: 66, h: 54 },
  latte: { w: 36, h: 58 },
  hot_chocolate: { w: 50, h: 60 },
  matcha_latte: { w: 52, h: 36 },
  iced_coffee: { w: 34, h: 70 },
  coffee_to_go: { w: 32, h: 56 },
  french_press: { w: 50, h: 72 },
  wine: { w: 30, h: 64 },
};

export const isDrinkKind = (k: RoomItemKind): k is DrinkKind => k in DRINK_SIZE;

/** A drink's size when it's put down: about right next to a desk or a lamp table. */
export const DRINK_SCALE = 0.6;

const CHINA = '#f6f1e7';
const CHINA_EDGE = '#d9cfbd';

type Ctx = { id: (n: string) => string; p: Palette; scale: number };

/** Light from the left across something round. */
const roundShade = (id: string, color: string, depth = 0.3) => (
  <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
    <Stop offset="0" stopColor={shade(color, -depth)} />
    <Stop offset="0.28" stopColor={shade(color, 0.22)} />
    <Stop offset="0.5" stopColor={color} />
    <Stop offset="1" stopColor={shade(color, -depth * 1.5)} />
  </LinearGradient>
);

/** Clear glass: mostly see-through, with a bright streak down one side. */
const glassShade = (id: string) => (
  <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
    <Stop offset="0" stopColor="#ffffff" stopOpacity={0.18} />
    <Stop offset="0.16" stopColor="#ffffff" stopOpacity={0.5} />
    <Stop offset="0.28" stopColor="#ffffff" stopOpacity={0.08} />
    <Stop offset="0.85" stopColor="#ffffff" stopOpacity={0.06} />
    <Stop offset="1" stopColor="#ffffff" stopOpacity={0.32} />
  </LinearGradient>
);

/** The soft shadow a thing casts right where it stands. */
const contact = (cx: number, y: number, rx: number, ry = 1.8, o = 0.35) => <Ellipse cx={cx} cy={y} rx={rx} ry={ry} fill="#000" opacity={o} />;

/** A saucer whose top is at `y`. */
const saucer = (cx: number, y: number, rx: number) => (
  <G>
    {contact(cx, y + 2.6, rx + 1, 2.2, 0.3)}
    <Path d={`M${cx - rx} ${y} Q ${cx - rx + 2} ${y + 3.2} ${cx} ${y + 3.2} Q ${cx + rx - 2} ${y + 3.2} ${cx + rx} ${y} Z`} fill={CHINA_EDGE} />
    <Ellipse cx={cx} cy={y} rx={rx} ry={3} fill={CHINA} />
    <Ellipse cx={cx} cy={y + 0.3} rx={rx * 0.5} ry={1.4} fill="#e9e1d1" />
  </G>
);

/**
 * A china cup standing at `bottom`, with its rim at `top`: the handle joined to the right side, the
 * drink just below the rim and a thin band of china showing inside.
 */
function cup({ c, top, bottom, rim, base, body, drink, band, handle = shade(CHINA, -0.08) }: { c: number; top: number; bottom: number; rim: number; base: number; body: string; drink: ReactNode; band?: string; handle?: string }) {
  const mid = top + (bottom - top) * 0.62;
  const edge = (y: number) => {
    // The cup's right edge at height y, close enough for joining the handle.
    const t = Math.min(1, Math.max(0, (y - top) / (bottom - top)));
    return c + rim - (rim - base) * t * t;
  };
  const h1 = top + (bottom - top) * 0.2;
  const h2 = top + (bottom - top) * 0.72;
  return (
    <G>
      {contact(c, bottom + 0.2, base + 1, 1.3, 0.22)}
      {/* the handle, its ends tucked into the cup so it's one piece */}
      <Path d={`M${edge(h1) - 3} ${h1} C ${edge(h1) + 9} ${h1 - 2} ${edge(h2) + 10} ${h2 - 1} ${edge(h2) - 3} ${h2}`} stroke={shade(handle, -0.12)} strokeWidth={4} fill="none" strokeLinecap="round" />
      <Path d={`M${edge(h1) - 3} ${h1} C ${edge(h1) + 9} ${h1 - 2} ${edge(h2) + 10} ${h2 - 1} ${edge(h2) - 3} ${h2}`} stroke={handle} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <Path d={`M${c - rim} ${top} L${c + rim} ${top} C ${c + rim} ${mid} ${c + base + 2} ${bottom} ${c} ${bottom} C ${c - base - 2} ${bottom} ${c - rim} ${mid} ${c - rim} ${top} Z`} fill={body} />
      {band && <Path d={`M${c - rim + 0.6} ${top + 3.5} L${c + rim - 0.6} ${top + 3.5} L${c + rim - 1.2} ${top + 6} L${c - rim + 1.2} ${top + 6} Z`} fill={band} opacity={0.9} />}
      {/* the rim, the inside wall and the drink */}
      <Ellipse cx={c} cy={top} rx={rim} ry={rim * 0.2} fill={shade(CHINA, -0.12)} />
      {drink}
      <Ellipse cx={c} cy={top} rx={rim} ry={rim * 0.2} fill="none" stroke="#fffdf8" strokeWidth={0.9} />
    </G>
  );
}

/** The surface of a drink inside a rim of half-width `rim` at `top`. */
const surface = (c: number, top: number, rim: number, fill: string) => <Ellipse cx={c} cy={top + 0.9} rx={rim - 1.4} ry={rim * 0.2 - 0.6} fill={fill} />;

export function drinkItem(kind: DrinkKind, { id, p, scale }: Ctx): { art: ReactNode; live?: ReactNode; defs?: ReactNode } {
  const { w, h } = DRINK_SIZE[kind];
  const url = (n: string) => `url(#${id(n)})`;
  const cx = w / 2;
  const steam = (x: number, y: number, spread: number) => <DrinkSteam x={x} y={y} spread={spread} scale={scale} />;

  switch (kind) {
    case 'coffee': {
      const c = cx - 4;
      const top = h - 26;
      const bottom = h - 7;
      return {
        defs: roundShade(id('china'), CHINA, 0.2),
        art: (
          <G>
            {saucer(cx, bottom, w / 2 - 3)}
            {cup({ c, top, bottom, rim: 12, base: 7, body: url('china'), drink: <>{surface(c, top, 12, '#8a5530')}<Ellipse cx={c} cy={top + 1.1} rx={8.5} ry={1.4} fill="#3b2314" /></> })}
          </G>
        ),
        live: steam(c, top + 1, 7),
      };
    }

    case 'tea': {
      const c = cx - 4;
      const top = h - 23;
      const bottom = h - 7;
      return {
        defs: roundShade(id('china'), CHINA, 0.2),
        art: (
          <G>
            {saucer(cx, bottom, w / 2 - 3)}
            {cup({ c, top, bottom, rim: 15, base: 7, body: url('china'), band: p.accent, drink: <>{surface(c, top, 15, '#a8561c')}<Ellipse cx={c - 3} cy={top + 0.6} rx={7} ry={1} fill="#d08a3e" opacity={0.6} /></> })}
            {/* the tea bag's string over the rim, and its tag against the cup */}
            <Path d={`M${c - 5} ${top + 1} Q ${c - 11} ${top - 2} ${c - 14.2} ${top} Q ${c - 13.6} ${top + 4} ${c - 12.6} ${top + 7.5}`} stroke="#efe6d2" strokeWidth={0.6} fill="none" />
            <Rect x={c - 15.6} y={top + 7.5} width={6} height={6.6} rx={0.8} fill="#f4e7c8" stroke="#c9b48a" strokeWidth={0.5} transform={`rotate(-8 ${c - 12.6} ${top + 7.5})`} />
            <Rect x={c - 14.5} y={top + 9.8} width={3.6} height={1.1} fill={p.accent} transform={`rotate(-8 ${c - 12.6} ${top + 7.5})`} />
          </G>
        ),
        live: steam(c, top + 1, 9),
      };
    }

    case 'teapot': {
      const cy = h - 22;
      const bottom = h - 3;
      return {
        defs: roundShade(id('china'), CHINA, 0.26),
        art: (
          <G>
            {contact(cx, bottom, 15, 2.2)}
            {/* spout and handle, joined to the body behind it */}
            <Path d={`M${cx - 12} ${cy + 6} Q ${cx - 24} ${cy + 4} ${cx - 27} ${cy - 12} L${cx - 30} ${cy - 16} Q ${cx - 27} ${cy - 18} ${cx - 24} ${cy - 15} Q ${cx - 20} ${cy - 3} ${cx - 10} ${cy - 4} Z`} fill={url('china')} stroke={CHINA_EDGE} strokeWidth={0.6} />
            <Path d={`M${cx + 13} ${cy - 10} C ${cx + 32} ${cy - 14} ${cx + 32} ${cy + 10} ${cx + 13} ${cy + 8}`} stroke={shade(CHINA, -0.2)} strokeWidth={5} fill="none" strokeLinecap="round" />
            <Path d={`M${cx + 13} ${cy - 10} C ${cx + 32} ${cy - 14} ${cx + 32} ${cy + 10} ${cx + 13} ${cy + 8}`} stroke={shade(CHINA, -0.06)} strokeWidth={3} fill="none" strokeLinecap="round" />
            {/* a foot ring, then the body sitting on it */}
            <Path d={`M${cx - 10} ${bottom - 3} L${cx + 10} ${bottom - 3} L${cx + 11} ${bottom} L${cx - 11} ${bottom} Z`} fill={shade(CHINA, -0.14)} />
            <Ellipse cx={cx} cy={cy} rx={19} ry={16.5} fill={url('china')} />
            <Path d={`M${cx - 18.6} ${cy - 2} Q ${cx} ${cy + 3} ${cx + 18.6} ${cy - 2} L${cx + 18.2} ${cy + 2} Q ${cx} ${cy + 7} ${cx - 18.2} ${cy + 2} Z`} fill={p.accent} opacity={0.85} />
            {[0, 72, 144, 216, 288].map((a) => (
              <Circle key={a} cx={cx + 2 + 2.3 * Math.cos((a * Math.PI) / 180)} cy={cy + 9 + 2.3 * Math.sin((a * Math.PI) / 180)} r={1.5} fill={shade(p.accent, 0.35)} />
            ))}
            <Circle cx={cx + 2} cy={cy + 9} r={0.9} fill="#f1c24a" />
            {/* lid seated in the opening, and its knob */}
            <Ellipse cx={cx} cy={cy - 14.5} rx={10.5} ry={2.8} fill={shade(CHINA, -0.18)} />
            <Path d={`M${cx - 9.5} ${cy - 15} Q ${cx} ${cy - 22} ${cx + 9.5} ${cy - 15} Q ${cx} ${cy - 13.2} ${cx - 9.5} ${cy - 15} Z`} fill={url('china')} />
            <Path d={`M${cx - 2.2} ${cy - 19.6} Q ${cx} ${cy - 25} ${cx + 2.2} ${cy - 19.6} Z`} fill={p.accent} />
            <Ellipse cx={cx - 8} cy={cy - 5} rx={3.5} ry={6} fill="#ffffff" opacity={0.4} />
          </G>
        ),
        live: steam(cx - 28.5, cy - 16, 3),
      };
    }

    case 'latte': {
      const bottom = h - 6;
      const top = h - 46;
      const side = (y: number) => 6 + ((y - top) / (bottom - top)) * 2.2; // the glass narrows a little to its base
      const band = (y1: number, y2: number, fill: string) => <Path d={`M${side(y1) + 1} ${y1} L${w - side(y1) - 1} ${y1} L${w - side(y2) - 1} ${y2} L${side(y2) + 1} ${y2} Z`} fill={fill} />;
      const foam = top + 6;
      return {
        defs: (
          <>
            {glassShade(id('glass'))}
            <LinearGradient id={id('milk')} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ecd8b8" />
              <Stop offset="1" stopColor="#b98657" />
            </LinearGradient>
          </>
        ),
        art: (
          <G>
            {saucer(cx, bottom, w / 2 - 1)}
            {contact(cx, bottom, cx - side(bottom), 1.4, 0.3)}
            {/* espresso settled at the bottom, milky coffee, then foam */}
            {band(foam, foam + 6, '#f8f0e2')}
            {band(foam + 6, bottom - 10, url('milk'))}
            {band(bottom - 10, bottom - 1.5, '#5a341c')}
            <Ellipse cx={cx} cy={foam} rx={cx - side(foam) - 1} ry={2.6} fill="#fbf5ea" />
            <Path d={`M${cx} ${foam + 1.8} C ${cx - 6} ${foam - 1} ${cx - 3.5} ${foam - 3.2} ${cx} ${foam - 1.2} C ${cx + 3.5} ${foam - 3.2} ${cx + 6} ${foam - 1} ${cx} ${foam + 1.8} Z`} fill="#b07a4a" />
            {/* a long spoon standing in it */}
            <Line x1={cx + 3} y1={foam + 1} x2={cx + 9} y2={top - 10} stroke="#aeb3b8" strokeWidth={1.8} strokeLinecap="round" />
            <Line x1={cx + 3} y1={foam + 1} x2={cx + 9} y2={top - 10} stroke="#e8ebee" strokeWidth={0.6} strokeLinecap="round" />
            {/* the glass and its thick base */}
            <Path d={`M${side(top)} ${top} L${w - side(top)} ${top} L${w - side(bottom)} ${bottom} L${side(bottom)} ${bottom} Z`} fill={url('glass')} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={0.7} />
            <Rect x={side(bottom)} y={bottom - 2} width={w - side(bottom) * 2} height={2} fill="#ffffff" opacity={0.35} />
            <Ellipse cx={cx} cy={top} rx={cx - side(top)} ry={2.3} fill="none" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={0.7} />
          </G>
        ),
        live: steam(cx - 1, foam, 7),
      };
    }

    case 'hot_chocolate': {
      const bottom = h - 3;
      const top = h - 33;
      const left = 5;
      const right = w - 15;
      const mid = (left + right) / 2;
      const mug = p.accent;
      return {
        defs: roundShade(id('mug'), mug, 0.3),
        art: (
          <G>
            {contact(mid + 3, bottom, (right - left) / 2 + 4)}
            {/* a chunky handle joined to the mug */}
            <Path d={`M${right - 3} ${top + 6} C ${w + 1} ${top + 4} ${w + 1} ${top + 25} ${right - 3} ${top + 23}`} stroke={shade(mug, -0.3)} strokeWidth={6} fill="none" strokeLinecap="round" />
            <Path d={`M${right - 3} ${top + 6} C ${w + 1} ${top + 4} ${w + 1} ${top + 25} ${right - 3} ${top + 23}`} stroke={shade(mug, -0.08)} strokeWidth={3.6} fill="none" strokeLinecap="round" />
            <Path d={`M${left} ${top} L${right} ${top} L${right} ${bottom - 3} Q ${right} ${bottom} ${right - 3} ${bottom} L${left + 3} ${bottom} Q ${left} ${bottom} ${left} ${bottom - 3} Z`} fill={url('mug')} />
            <Ellipse cx={mid} cy={top} rx={(right - left) / 2} ry={3} fill={shade(mug, -0.25)} />
            <Ellipse cx={mid} cy={top + 0.6} rx={(right - left) / 2 - 1.4} ry={2.2} fill="#4a2a18" />
            {/* whipped cream piled up out of the mug, marshmallows and a dusting of cocoa */}
            <Path d={`M${left + 1} ${top + 1} Q ${left - 2} ${top - 6} ${left + 5} ${top - 8} Q ${left + 4} ${top - 16} ${left + 12} ${top - 16} Q ${left + 15} ${top - 24} ${left + 20} ${top - 17} Q ${left + 28} ${top - 17} ${left + 26} ${top - 9} Q ${right + 3} ${top - 7} ${right - 1} ${top + 1} Q ${mid} ${top + 3} ${left + 1} ${top + 1} Z`} fill="#fffaf2" />
            <Path d={`M${left + 5} ${top - 8} Q ${left + 14} ${top - 5} ${left + 26} ${top - 9} M${left + 12} ${top - 16} Q ${left + 18} ${top - 13} ${left + 22} ${top - 17}`} stroke="#e8dcc8" strokeWidth={1} fill="none" />
            {[[left + 4, top - 3, '#ffd6e2'], [right - 5, top - 3, '#ffffff'], [left + 16, top - 10, '#ffd6e2'], [left + 9, top - 12, '#ffffff']].map(([x, y, c], i) => (
              <Rect key={i} x={(x as number) - 2.5} y={(y as number) - 2.1} width={5} height={4.2} rx={1.4} fill={c as string} stroke="#e3cfc0" strokeWidth={0.4} />
            ))}
            {[[left + 11, top - 6], [left + 19, top - 12], [left + 24, top - 7], [left + 14, top - 14], [left + 7, top - 5]].map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={0.65} fill="#6a3a1c" />
            ))}
            <Rect x={left + 3} y={top + 5} width={3.5} height={bottom - top - 10} rx={1.75} fill="#ffffff" opacity={0.2} />
          </G>
        ),
        live: steam(left + 16, top - 16, 5),
      };
    }

    case 'matcha_latte': {
      const c = cx - 4;
      const top = h - 22;
      const bottom = h - 7;
      return {
        defs: roundShade(id('china'), '#efe6d6', 0.22),
        art: (
          <G>
            {saucer(cx, bottom, w / 2 - 3)}
            {cup({
              c,
              top,
              bottom,
              rim: 17,
              base: 8,
              body: url('china'),
              handle: shade('#efe6d6', -0.06),
              drink: (
                <>
                  {surface(c, top, 17, '#7fa83a')}
                  <Path d={`M${c - 7} ${top + 1} Q ${c} ${top - 2} ${c + 7} ${top + 1} Q ${c} ${top + 3.2} ${c - 7} ${top + 1} Z`} fill="#f3f6e4" />
                  <Line x1={c - 6} y1={top + 1} x2={c + 6} y2={top + 1} stroke="#9cbf55" strokeWidth={0.5} />
                </>
              ),
            })}
          </G>
        ),
        live: steam(c, top + 1, 10),
      };
    }

    case 'iced_coffee': {
      const bottom = h - 3;
      const top = h - 52;
      const side = (y: number) => 4 + ((y - top) / (bottom - top)) * 3;
      const level = top + 7;
      return {
        defs: (
          <>
            {glassShade(id('glass'))}
            <LinearGradient id={id('drink')} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ead7b8" />
              <Stop offset="0.35" stopColor="#b9875a" />
              <Stop offset="1" stopColor="#5e3a20" />
            </LinearGradient>
          </>
        ),
        art: (
          <G>
            {contact(cx, bottom, cx - side(bottom) + 2)}
            {/* the straw goes in first so the glass and drink sit over its lower end */}
            <G transform={`rotate(12 ${cx + 3} ${level})`}>
              <Rect x={cx + 1} y={top - 14} width={3.2} height={44} fill="#ffffff" />
              {[0, 1, 2, 3, 4, 5, 6].map((k) => <Rect key={k} x={cx + 1} y={top - 14 + k * 6.4} width={3.2} height={2.6} fill={p.accent} />)}
            </G>
            <Path d={`M${side(level) + 0.6} ${level} L${w - side(level) - 0.6} ${level} L${w - side(bottom) - 0.6} ${bottom - 1.5} L${side(bottom) + 0.6} ${bottom - 1.5} Z`} fill={url('drink')} opacity={0.92} />
            <Ellipse cx={cx} cy={level} rx={cx - side(level) - 0.6} ry={1.8} fill="#efdcc0" />
            <Path d={`M${side(level + 8)} ${level + 10} Q ${cx} ${level + 4} ${w - side(level + 8)} ${level + 12}`} stroke="#f4e8d4" strokeWidth={1.3} fill="none" opacity={0.7} />
            {[[cx - 5, level + 3, -12], [cx + 5, level + 6, 10], [cx - 2, level + 13, 4]].map(([x, y, r], i) => (
              <Rect key={i} x={x - 4.2} y={y - 4.2} width={8.4} height={8.4} rx={1.6} fill="#ffffff" opacity={0.4} stroke="#ffffff" strokeOpacity={0.8} strokeWidth={0.5} transform={`rotate(${r} ${x} ${y})`} />
            ))}
            <Path d={`M${side(top)} ${top} L${w - side(top)} ${top} L${w - side(bottom)} ${bottom} L${side(bottom)} ${bottom} Z`} fill={url('glass')} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={0.7} />
            <Rect x={side(bottom)} y={bottom - 2.5} width={w - side(bottom) * 2} height={2.5} fill="#ffffff" opacity={0.35} />
            <Ellipse cx={cx} cy={top} rx={cx - side(top)} ry={2.2} fill="none" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={0.7} />
            {[[8, level + 24], [25, level + 18], [10, level + 33], [23, level + 31], [17, level + 38]].map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={0.85} fill="#ffffff" opacity={0.7} />
            ))}
          </G>
        ),
      };
    }

    case 'coffee_to_go': {
      const bottom = h - 3;
      const top = h - 42;
      const side = (y: number) => 4 + ((y - top) / (bottom - top)) * 4.5;
      const s1 = top + 13;
      const s2 = top + 28;
      return {
        defs: (
          <>
            {roundShade(id('cup'), '#f7f2ea', 0.18)}
            {roundShade(id('sleeve'), '#b88a56', 0.3)}
            {roundShade(id('lid'), '#3a2c24', 0.4)}
          </>
        ),
        art: (
          <G>
            {contact(cx, bottom, cx - side(bottom) + 2)}
            <Path d={`M${side(top)} ${top} L${w - side(top)} ${top} L${w - side(bottom)} ${bottom} L${side(bottom)} ${bottom} Z`} fill={url('cup')} />
            <Ellipse cx={cx} cy={bottom} rx={cx - side(bottom)} ry={1} fill="#d9d1c2" />
            <Path d={`M${side(s1) - 0.4} ${s1} L${w - side(s1) + 0.4} ${s1} L${w - side(s2) + 0.4} ${s2} L${side(s2) - 0.4} ${s2} Z`} fill={url('sleeve')} />
            <Circle cx={cx} cy={(s1 + s2) / 2} r={4.4} fill={p.accent} />
            <Path d={`M${cx - 2} ${(s1 + s2) / 2 + 2} Q ${cx} ${(s1 + s2) / 2 - 4} ${cx + 2} ${(s1 + s2) / 2 + 2}`} stroke="#fff4dc" strokeWidth={1} fill="none" />
            {/* the lid pressed onto the rim */}
            <Rect x={side(top) - 1.6} y={top - 3} width={w - 2 * side(top) + 3.2} height={4.5} rx={2} fill={url('lid')} />
            <Path d={`M${side(top) + 0.5} ${top - 3} L${side(top) + 3} ${top - 8} L${w - side(top) - 3} ${top - 8} L${w - side(top) - 0.5} ${top - 3} Z`} fill={url('lid')} />
            <Ellipse cx={cx + 4.5} cy={top - 7.6} rx={2.2} ry={0.7} fill="#140c08" />
          </G>
        ),
        live: steam(cx + 4.5, top - 8, 2),
      };
    }

    case 'french_press': {
      const bottom = h - 4;
      const top = h - 56;
      const left = 6;
      const right = w - 18;
      const mid = (left + right) / 2;
      const steel = '#b9bec4';
      return {
        defs: (
          <>
            {glassShade(id('glass'))}
            {roundShade(id('steel'), steel, 0.35)}
            <LinearGradient id={id('brew')} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#6b4022" />
              <Stop offset="1" stopColor="#24140b" />
            </LinearGradient>
          </>
        ),
        art: (
          <G>
            {contact(mid + 4, bottom, (right - left) / 2 + 6)}
            {/* a black handle bolted to the frame at top and bottom */}
            <Path d={`M${right} ${top + 8} L${right + 7} ${top + 8} Q ${w - 2} ${top + 9} ${w - 2} ${top + 16} L${w - 2} ${bottom - 18} Q ${w - 2} ${bottom - 12} ${right + 7} ${bottom - 12} L${right} ${bottom - 12}`} stroke="#2a2420" strokeWidth={5} fill="none" strokeLinejoin="round" />
            {/* coffee, with the mesh pressed down near the top */}
            <Rect x={left} y={top + 14} width={right - left} height={bottom - top - 16} fill={url('brew')} />
            <Rect x={left} y={top + 12} width={right - left} height={3} fill="#c9a06a" opacity={0.7} />
            <Rect x={left} y={top + 10} width={right - left} height={2} fill={steel} />
            <Rect x={mid - 1} y={top - 12} width={2} height={22} fill={steel} />
            <Circle cx={mid} cy={top - 13} r={3.4} fill="#2a2420" />
            {/* the glass in its steel frame, a pouring lip on the lid, and feet */}
            <Rect x={left} y={top} width={right - left} height={bottom - top - 2} fill={url('glass')} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={0.6} />
            <Path d={`M${left - 1.5} ${top - 3} L${right + 1.5} ${top - 3} L${right + 1.5} ${top + 2} L${left - 1.5} ${top + 2} Z`} fill={url('steel')} />
            <Path d={`M${left - 1.5} ${top - 3} Q ${left - 6} ${top - 3.5} ${left - 6.5} ${top - 1} L${left - 1.5} ${top + 1} Z`} fill={url('steel')} />
            <Rect x={left - 1.5} y={bottom - 5} width={right - left + 3} height={4} rx={1} fill={url('steel')} />
            {[left + 1, right - 4].map((x) => <Rect key={x} x={x} y={bottom - 1.5} width={3} height={1.5} fill="#6e747a" />)}
            {[left - 1, right - 1].map((x) => <Rect key={x} x={x} y={top + 2} width={2} height={bottom - top - 7} fill={url('steel')} />)}
          </G>
        ),
        live: steam(left - 4, top - 2, 2),
      };
    }

    case 'wine': {
      const bowlTop = 10;
      const bowlBot = 33;
      const bottom = h - 3;
      return {
        defs: (
          <>
            {glassShade(id('glass'))}
            <LinearGradient id={id('wine')} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#a3203a" />
              <Stop offset="1" stopColor="#4a0716" />
            </LinearGradient>
          </>
        ),
        art: (
          <G>
            {contact(cx, bottom, 10)}
            {/* the wine in the bottom of the bowl */}
            <Path d={`M${cx - 11.4} ${bowlTop + 12} L${cx + 11.4} ${bowlTop + 12} Q ${cx + 10} ${bowlBot} ${cx} ${bowlBot} Q ${cx - 10} ${bowlBot} ${cx - 11.4} ${bowlTop + 12} Z`} fill={url('wine')} />
            <Ellipse cx={cx} cy={bowlTop + 12} rx={11.4} ry={2} fill="#7a1028" />
            {/* bowl, stem and foot in one piece of glass */}
            <Path
              d={`M${cx - 10} ${bowlTop} Q ${cx - 14} ${bowlTop + 14} ${cx - 11} ${bowlTop + 18} Q ${cx - 7} ${bowlBot + 1} ${cx - 1.2} ${bowlBot + 2} L${cx - 1} ${bottom - 3} Q ${cx - 9} ${bottom - 2} ${cx - 9} ${bottom} L${cx + 9} ${bottom} Q ${cx + 9} ${bottom - 2} ${cx + 1} ${bottom - 3} L${cx + 1.2} ${bowlBot + 2} Q ${cx + 7} ${bowlBot + 1} ${cx + 11} ${bowlTop + 18} Q ${cx + 14} ${bowlTop + 14} ${cx + 10} ${bowlTop} Z`}
              fill={url('glass')}
              stroke="#ffffff"
              strokeOpacity={0.6}
              strokeWidth={0.7}
            />
            <Ellipse cx={cx} cy={bowlTop} rx={10} ry={1.8} fill="none" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={0.7} />
            <Path d={`M${cx - 8} ${bowlTop + 4} Q ${cx - 10} ${bowlTop + 12} ${cx - 7} ${bowlTop + 18}`} stroke="#ffffff" strokeWidth={1.2} opacity={0.6} fill="none" />
          </G>
        ),
      };
    }
  }
}

/**
 * Soft steam rising out of a hot drink: faint, widening wisps that start at the surface and thin
 * out as they climb. (x, y) is the middle of the drink's surface, `spread` how wide it is.
 */
function DrinkSteam({ x, y, spread, scale }: { x: number; y: number; spread: number; scale: number }) {
  const clock = useLoop(5200);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const W = (spread * 2 + 10) * scale;
  const H = 26 * scale;
  return (
    <>
      {[0, 1, 2].map((k) => {
        const t = Animated.modulo(Animated.add(clock, k / 3), 1);
        const dx = (k - 1) * spread * 0.45;
        return (
          <Animated.View
            key={k}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: (x + dx) * scale - W / 2,
              top: y * scale - H,
              width: W,
              height: H,
              transformOrigin: '50% 100%',
              opacity: t.interpolate({ inputRange: [0, 0.15, 0.55, 1], outputRange: [0, 0.55, 0.3, 0] }),
              transform: [
                { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [2 * scale, -8 * scale] }) },
                { scaleX: t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.5] }) },
                { skewX: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [k === 1 ? '-4deg' : '4deg', '0deg', k === 1 ? '8deg' : '-8deg'] }) },
              ],
            }}>
            <Svg width={W} height={H} viewBox="0 0 20 26">
              <Defs>
                <LinearGradient id={`st${k}${uid}`} x1="0" y1="1" x2="0" y2="0">
                  <Stop offset="0" stopColor="#ffffff" stopOpacity={0.9} />
                  <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Path d="M10 26 C 6 21 14 17 10 12 C 7 8 12 4 10 0" stroke={`url(#st${k}${uid})`} strokeWidth={3.2} fill="none" strokeLinecap="round" />
            </Svg>
          </Animated.View>
        );
      })}
    </>
  );
}

/** Somewhere on a piece of furniture a drink can be set down: x as a fraction of its width, y its top. */
const TOPS: Partial<Record<RoomItemKind, { y: number; from: number; to: number }[]>> = {
  // y counts down from the top of the item's box (see ROOM_ITEM_SIZE), from/to across its width.
  desk: [{ y: 52, from: 0.17, to: 0.33 }, { y: 52, from: 0.66, to: 0.76 }],
  side_table: [{ y: 61, from: 0.14, to: 0.34 }, { y: 61, from: 0.66, to: 0.86 }],
  trunk: [{ y: 7, from: 0.3, to: 0.7 }],
};

type Sizes = (kind: RoomItemKind, item?: RoomItem) => { w: number; h: number };
type Room = { width: number; height: number; unit: number };

/** The flat tops in the room, in fractions of the room: where drinks can stand. */
export function drinkSurfaces(items: RoomItem[], size: Sizes, room: Room) {
  return items.flatMap((it) =>
    (TOPS[it.kind] ?? []).map((t) => {
      const { w, h } = size(it.kind, it);
      const s = room.unit * it.scale;
      const left = it.x * room.width - (w * s) / 2;
      const [a, b] = it.flip ? [1 - t.to, 1 - t.from] : [t.from, t.to];
      return {
        owner: it,
        y: (it.y * room.height - (h - t.y) * s) / room.height,
        from: (left + a * w * s) / room.width,
        to: (left + b * w * s) / room.width,
      };
    })
  );
}

/**
 * Where a drink dropped at (x, y) comes to rest: on a table top or desk it's near, or where it was
 * dropped. Also says which piece of furniture it stands on, so it can be drawn in front of it.
 */
export function restDrink(x: number, y: number, items: RoomItem[], size: Sizes, room: Room, self?: string) {
  const near = 26 / room.height;
  const spot = drinkSurfaces(items.filter((it) => it.id !== self), size, room).find((s) => x >= s.from - 0.01 && x <= s.to + 0.01 && Math.abs(y - s.y) < near);
  return spot ? { x: Math.max(spot.from, Math.min(spot.to, x)), y: spot.y, on: spot.owner } : { x, y, on: null };
}

/** The piece of furniture a drink at (x, y) is standing on, if any. */
export function standingOn(drink: RoomItem, items: RoomItem[], size: Sizes, room: Room) {
  return drinkSurfaces(items.filter((it) => it.id !== drink.id), size, room).find((s) => drink.x >= s.from - 0.005 && drink.x <= s.to + 0.005 && Math.abs(drink.y - s.y) < 0.004)?.owner ?? null;
}

/** A free spot on a table top or desk for a new drink of `kind`, if the room has one. */
export function spotForDrink(kind: DrinkKind, items: RoomItem[], size: Sizes, room: Room) {
  const width = (it: { kind: RoomItemKind; scale: number }) => (size(it.kind).w * room.unit * it.scale) / room.width;
  const mine = width({ kind, scale: DRINK_SCALE });
  const drinks = items.filter((it) => isDrinkKind(it.kind));
  for (const s of drinkSurfaces(items, size, room)) {
    for (let x = s.from; x <= s.to + 0.0001; x += mine / 3) {
      const clear = drinks.every((d) => Math.abs(d.y - s.y) > 0.004 || Math.abs(d.x - x) >= (width(d) + mine) / 2 - mine * 0.15);
      if (clear) return { x, y: s.y };
    }
  }
  return null;
}
