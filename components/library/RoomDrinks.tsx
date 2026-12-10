// Drinks for the podium room: coffee, tea, a teapot, a latte, hot chocolate, a matcha latte, iced
// coffee, coffee to go, a French press and a glass of wine. Each is drawn in its own unit box
// (DRINK_SIZE) like the rest of RoomItems; hot ones have steam curling up off them.
import type { ReactNode } from 'react';
import { Circle, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { shade, type Palette, type RoomItemKind } from '@/lib/design';

import { Steam } from './Knickknack';

export type DrinkKind = Extract<
  RoomItemKind,
  'coffee' | 'tea' | 'teapot' | 'latte' | 'hot_chocolate' | 'matcha_latte' | 'iced_coffee' | 'coffee_to_go' | 'french_press' | 'wine'
>;

export const DRINK_SIZE: Record<DrinkKind, { w: number; h: number }> = {
  coffee: { w: 46, h: 40 },
  tea: { w: 48, h: 42 },
  teapot: { w: 66, h: 54 },
  latte: { w: 40, h: 58 },
  hot_chocolate: { w: 48, h: 60 },
  matcha_latte: { w: 52, h: 38 },
  iced_coffee: { w: 36, h: 70 },
  coffee_to_go: { w: 34, h: 58 },
  french_press: { w: 46, h: 72 },
  wine: { w: 30, h: 64 },
};

export const isDrinkKind = (k: RoomItemKind): k is DrinkKind => k in DRINK_SIZE;

const CHINA = '#f6f1e7';
const COFFEE = '#3b2314';
const CREMA = '#9a6438';

type Ctx = { id: (n: string) => string; p: Palette; scale: number };

/** Light from the left across something round. */
const roundShade = (id: string, color: string, depth = 0.3) => (
  <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
    <Stop offset="0" stopColor={shade(color, -depth)} />
    <Stop offset="0.3" stopColor={shade(color, 0.25)} />
    <Stop offset="0.55" stopColor={color} />
    <Stop offset="1" stopColor={shade(color, -depth * 1.4)} />
  </LinearGradient>
);

/** Clear glass: mostly see-through, with a bright streak down one side. */
const glassShade = (id: string) => (
  <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
    <Stop offset="0" stopColor="#ffffff" stopOpacity={0.12} />
    <Stop offset="0.18" stopColor="#ffffff" stopOpacity={0.55} />
    <Stop offset="0.3" stopColor="#ffffff" stopOpacity={0.08} />
    <Stop offset="0.85" stopColor="#ffffff" stopOpacity={0.05} />
    <Stop offset="1" stopColor="#ffffff" stopOpacity={0.35} />
  </LinearGradient>
);

/** A soft shadow where it stands. */
const shadow = (w: number, h: number, rx = w / 2 - 2) => <Ellipse cx={w / 2} cy={h - 1.5} rx={rx} ry={2.6} fill="#000" opacity={0.32} />;

/** A saucer, centred at `cx`. */
const saucer = (cx: number, y: number, rx: number) => (
  <G>
    <Ellipse cx={cx} cy={y} rx={rx} ry={3.8} fill="#d6ccb9" />
    <Ellipse cx={cx} cy={y - 0.9} rx={rx - 2.5} ry={2.7} fill={CHINA} />
    <Ellipse cx={cx} cy={y - 0.9} rx={rx * 0.45} ry={1.3} fill="#e4dccb" />
  </G>
);

export function drinkItem(kind: DrinkKind, { id, p, scale }: Ctx): { art: ReactNode; live?: ReactNode; defs?: ReactNode } {
  const { w, h } = DRINK_SIZE[kind];
  const url = (n: string) => `url(#${id(n)})`;
  const cx = w / 2;
  const steam = (x: number, y: number) => <Steam x={x * scale} y={y * scale} scale={scale} />;

  switch (kind) {
    case 'coffee': {
      const top = h - 28;
      const c = cx - 3;
      return {
        defs: roundShade(id('china'), CHINA, 0.22),
        art: (
          <G>
            {shadow(w, h)}
            {saucer(cx, h - 4, w / 2 - 2)}
            <Path d={`M${w - 13} ${top + 5} Q ${w - 1} ${top + 5} ${w - 13} ${top + 17}`} stroke="#e6ddcc" strokeWidth={3.4} fill="none" />
            <Path d={`M${c - 14} ${top} L${c + 14} ${top} L${c + 12} ${h - 10} Q ${c} ${h - 6} ${c - 12} ${h - 10} Z`} fill={url('china')} />
            <Ellipse cx={c} cy={top} rx={14} ry={3} fill={CREMA} />
            <Ellipse cx={c} cy={top + 0.4} rx={11.5} ry={2.2} fill={COFFEE} />
            <Ellipse cx={c} cy={top} rx={14} ry={3} fill="none" stroke="#fffaf0" strokeWidth={0.9} />
          </G>
        ),
        live: steam(c, top),
      };
    }

    case 'tea': {
      const top = h - 26;
      const c = cx - 3;
      return {
        defs: roundShade(id('china'), CHINA, 0.22),
        art: (
          <G>
            {shadow(w, h)}
            {saucer(cx, h - 4, w / 2 - 2)}
            <Path d={`M${w - 12} ${top + 4} Q ${w} ${top + 4} ${w - 13} ${top + 15}`} stroke="#e6ddcc" strokeWidth={3.2} fill="none" />
            {/* a wide, flared teacup with a coloured band */}
            <Path d={`M${c - 17} ${top} L${c + 17} ${top} Q ${c + 14} ${h - 7} ${c} ${h - 7} Q ${c - 14} ${h - 7} ${c - 17} ${top} Z`} fill={url('china')} />
            <Path d={`M${c - 15.6} ${top + 5} L${c + 15.6} ${top + 5} L${c + 14.6} ${top + 7.5} L${c - 14.6} ${top + 7.5} Z`} fill={p.accent} opacity={0.85} />
            <Ellipse cx={c} cy={top} rx={17} ry={3.2} fill="#a8561c" />
            <Ellipse cx={c - 3} cy={top - 0.4} rx={9} ry={1.3} fill="#d08a3e" opacity={0.6} />
            <Ellipse cx={c} cy={top} rx={17} ry={3.2} fill="none" stroke="#fffaf0" strokeWidth={0.9} />
            {/* the tea bag's string and tag over the side */}
            <Path d={`M${c - 6} ${top} Q ${c - 14} ${top - 3} ${c - 17} ${top + 1} L${c - 18} ${top + 9}`} stroke="#efe6d2" strokeWidth={0.7} fill="none" />
            <Rect x={c - 21.5} y={top + 9} width={7} height={8} rx={0.8} fill="#f4e7c8" stroke="#c9b48a" strokeWidth={0.5} />
            <Rect x={c - 20} y={top + 11.5} width={4} height={1.2} fill={p.accent} />
          </G>
        ),
        live: steam(c, top),
      };
    }

    case 'teapot': {
      const cy = h - 22;
      return {
        defs: roundShade(id('china'), CHINA, 0.28),
        art: (
          <G>
            {shadow(w, h, 20)}
            {/* spout and handle behind the body */}
            <Path d={`M${cx - 15} ${cy + 4} Q ${cx - 26} ${cy + 2} ${cx - 28} ${cy - 14} L${cx - 31} ${cy - 17} L${cx - 26} ${cy - 18} Q ${cx - 20} ${cy - 4} ${cx - 12} ${cy - 4} Z`} fill={url('china')} stroke="#d6ccb9" strokeWidth={0.6} />
            <Path d={`M${cx + 15} ${cy - 9} Q ${cx + 30} ${cy - 10} ${cx + 26} ${cy + 3} Q ${cx + 23} ${cy + 10} ${cx + 15} ${cy + 9}`} stroke="#e6ddcc" strokeWidth={4} fill="none" strokeLinecap="round" />
            <Ellipse cx={cx} cy={cy} rx={19} ry={17} fill={url('china')} />
            <Rect x={cx - 11} y={h - 7} width={22} height={4} rx={1.5} fill="#ddd3c1" />
            {/* a painted band and a little flower */}
            <Path d={`M${cx - 18.6} ${cy - 2} Q ${cx} ${cy + 3} ${cx + 18.6} ${cy - 2} L${cx + 18.2} ${cy + 2} Q ${cx} ${cy + 7} ${cx - 18.2} ${cy + 2} Z`} fill={p.accent} opacity={0.85} />
            {[0, 72, 144, 216, 288].map((a) => (
              <Circle key={a} cx={cx + 2 + 2.4 * Math.cos((a * Math.PI) / 180)} cy={cy + 9 + 2.4 * Math.sin((a * Math.PI) / 180)} r={1.6} fill={shade(p.accent, 0.35)} />
            ))}
            <Circle cx={cx + 2} cy={cy + 9} r={1} fill="#f1c24a" />
            {/* lid and knob */}
            <Ellipse cx={cx} cy={cy - 15} rx={10} ry={2.8} fill="#e6ddcc" />
            <Path d={`M${cx - 8.5} ${cy - 15.5} Q ${cx} ${cy - 23} ${cx + 8.5} ${cy - 15.5} Z`} fill={url('china')} />
            <Circle cx={cx} cy={cy - 22} r={2.6} fill={p.accent} />
            <Ellipse cx={cx - 7} cy={cy - 6} rx={4} ry={6} fill="#ffffff" opacity={0.45} />
          </G>
        ),
        live: steam(cx - 29, cy - 17),
      };
    }

    case 'latte': {
      const top = h - 44;
      const bot = h - 6;
      const side = (y: number) => 7 + ((y - top) / (bot - top)) * 2; // the glass narrows a little to its foot
      const band = (y1: number, y2: number, fill: string) => (
        <Path d={`M${side(y1)} ${y1} L${w - side(y1)} ${y1} L${w - side(y2)} ${y2} L${side(y2)} ${y2} Z`} fill={fill} />
      );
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
            {shadow(w, h, 14)}
            {/* foam, milky coffee, and the espresso settled at the bottom */}
            {band(top + 2, top + 9, '#f8f0e2')}
            {band(top + 9, bot - 11, url('milk'))}
            {band(bot - 11, bot - 1, '#5a341c')}
            <Ellipse cx={cx} cy={top + 2} rx={cx - side(top + 2)} ry={3} fill="#fbf5ea" />
            {/* a heart poured into the foam */}
            <Path d={`M${cx} ${top + 4} C ${cx - 7} ${top + 1} ${cx - 4} ${top - 1.6} ${cx} ${top + 0.6} C ${cx + 4} ${top - 1.6} ${cx + 7} ${top + 1} ${cx} ${top + 4} Z`} fill="#b07a4a" />
            {/* the glass */}
            <Path d={`M${side(top - 4)} ${top - 4} L${w - side(top - 4)} ${top - 4} L${w - side(bot)} ${bot} Q ${cx} ${bot + 3} ${side(bot)} ${bot} Z`} fill={url('glass')} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={0.7} />
            <Ellipse cx={cx} cy={top - 4} rx={cx - side(top - 4)} ry={2.6} fill="none" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={0.7} />
            {/* a long spoon leaning in it */}
            <Line x1={cx + 5} y1={top + 4} x2={cx + 13} y2={top - 14} stroke="#c8ccd0" strokeWidth={1.6} strokeLinecap="round" />
            <Ellipse cx={w / 2 - 1} cy={h - 3} rx={cx - 3} ry={2.6} fill="#d6ccb9" />
          </G>
        ),
        live: steam(cx - 2, top),
      };
    }

    case 'hot_chocolate': {
      const top = h - 34;
      const right = w - 12;
      const mug = shade(p.accent, -0.05);
      return {
        defs: roundShade(id('mug'), mug, 0.3),
        art: (
          <G>
            {shadow(w, h)}
            <Path d={`M${right - 1} ${top + 7} Q ${w + 1} ${top + 7} ${w - 2} ${top + 17} Q ${w - 4} ${top + 25} ${right - 1} ${top + 25}`} stroke={shade(mug, -0.15)} strokeWidth={4.2} fill="none" />
            <Rect x={5} y={top} width={right - 5} height={h - 3 - top} rx={4} fill={url('mug')} />
            <Ellipse cx={(right + 5) / 2} cy={top} rx={(right - 5) / 2} ry={3} fill="#4a2a18" />
            {/* whipped cream piled up, with marshmallows and a dusting of cocoa */}
            <Path
              d={`M7 ${top} Q 4 ${top - 7} 11 ${top - 9} Q 10 ${top - 17} 18 ${top - 17} Q 21 ${top - 25} 26 ${top - 18} Q 34 ${top - 18} 32 ${top - 10} Q 39 ${top - 8} 35 ${top} Z`}
              fill="#fffaf2"
            />
            <Path d={`M11 ${top - 9} Q 20 ${top - 6} 32 ${top - 10} M18 ${top - 17} Q 24 ${top - 14} 28 ${top - 18}`} stroke="#e8dcc8" strokeWidth={1} fill="none" />
            {[[9, top - 4, '#ffd6e2'], [29, top - 5, '#ffffff'], [22, top - 11, '#ffd6e2'], [14, top - 13, '#ffffff']].map(([x, y, c], i) => (
              <Rect key={i} x={(x as number) - 2.6} y={(y as number) - 2.2} width={5.2} height={4.4} rx={1.4} fill={c as string} stroke="#e3cfc0" strokeWidth={0.4} />
            ))}
            {[[17, top - 7], [25, top - 13], [31, top - 9], [20, top - 15], [12, top - 6]].map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={0.7} fill="#6a3a1c" />
            ))}
            <Rect x={9} y={top + 6} width={4} height={h - 14 - top} rx={2} fill="#ffffff" opacity={0.22} />
          </G>
        ),
        live: steam(22, top - 18),
      };
    }

    case 'matcha_latte': {
      const top = h - 24;
      const c = cx - 3;
      return {
        defs: roundShade(id('china'), '#efe6d6', 0.25),
        art: (
          <G>
            {shadow(w, h)}
            {saucer(cx, h - 4, w / 2 - 2)}
            <Path d={`M${w - 11} ${top + 3} Q ${w} ${top + 3} ${w - 12} ${top + 13}`} stroke="#ddd2bf" strokeWidth={3.2} fill="none" />
            {/* a round, wide cup */}
            <Path d={`M${c - 19} ${top} Q ${c - 19} ${h - 7} ${c} ${h - 7} Q ${c + 19} ${h - 7} ${c + 19} ${top} Z`} fill={url('china')} />
            <Ellipse cx={c} cy={top} rx={19} ry={3.6} fill="#7fa83a" />
            {/* a leaf of milk poured on top */}
            <Path d={`M${c - 8} ${top + 0.4} Q ${c} ${top - 3.4} ${c + 8} ${top + 0.4} Q ${c} ${top + 3} ${c - 8} ${top + 0.4} Z`} fill="#f3f6e4" />
            <Line x1={c - 7} y1={top + 0.4} x2={c + 7} y2={top + 0.4} stroke="#9cbf55" strokeWidth={0.6} />
            <Ellipse cx={c} cy={top} rx={19} ry={3.6} fill="none" stroke="#fffaf0" strokeWidth={0.9} />
          </G>
        ),
        live: steam(c, top),
      };
    }

    case 'iced_coffee': {
      const top = h - 52;
      const bot = h - 4;
      const side = (y: number) => 5 + ((y - top) / (bot - top)) * 3;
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
            {shadow(w, h, 13)}
            <Path d={`M${side(top + 6)} ${top + 6} L${w - side(top + 6)} ${top + 6} L${w - side(bot)} ${bot} L${side(bot)} ${bot} Z`} fill={url('drink')} />
            <Path d={`M${side(top + 14)} ${top + 16} Q ${cx} ${top + 10} ${w - side(top + 14)} ${top + 18}`} stroke="#f4e8d4" strokeWidth={1.4} fill="none" opacity={0.8} />
            {/* ice */}
            {[[cx - 6, top + 8, -12], [cx + 4, top + 12, 10], [cx - 3, top + 20, 4]].map(([x, y, r], i) => (
              <Rect key={i} x={x - 4.5} y={y - 4.5} width={9} height={9} rx={1.6} fill="#ffffff" opacity={0.45} stroke="#ffffff" strokeOpacity={0.8} strokeWidth={0.5} transform={`rotate(${r} ${x} ${y})`} />
            ))}
            {/* a striped straw */}
            <G transform={`rotate(14 ${cx + 2} ${top + 20})`}>
              <Rect x={cx} y={top - 14} width={3.4} height={34} fill="#ffffff" />
              {[0, 1, 2, 3, 4, 5].map((k) => <Rect key={k} x={cx} y={top - 14 + k * 6} width={3.4} height={2.6} fill={p.accent} />)}
            </G>
            <Path d={`M${side(top)} ${top} L${w - side(top)} ${top} L${w - side(bot)} ${bot} L${side(bot)} ${bot} Z`} fill={url('glass')} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={0.7} />
            <Ellipse cx={cx} cy={top} rx={cx - side(top)} ry={2.4} fill="none" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={0.7} />
            {/* beads of water on the cold glass */}
            {[[9, top + 30], [26, top + 24], [12, top + 40], [24, top + 38], [18, top + 44]].map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={0.9} fill="#ffffff" opacity={0.7} />
            ))}
          </G>
        ),
      };
    }

    case 'coffee_to_go': {
      const top = h - 44;
      const bot = h - 3;
      const side = (y: number) => 4 + ((y - top) / (bot - top)) * 5;
      const sleeve = [top + 14, top + 30];
      return {
        defs: (
          <>
            {roundShade(id('cup'), '#f7f2ea', 0.2)}
            {roundShade(id('sleeve'), '#b88a56', 0.3)}
            {roundShade(id('lid'), '#3a2c24', 0.4)}
          </>
        ),
        art: (
          <G>
            {shadow(w, h, 12)}
            <Path d={`M${side(top)} ${top} L${w - side(top)} ${top} L${w - side(bot)} ${bot} L${side(bot)} ${bot} Z`} fill={url('cup')} />
            <Path d={`M${side(sleeve[0])} ${sleeve[0]} L${w - side(sleeve[0])} ${sleeve[0]} L${w - side(sleeve[1])} ${sleeve[1]} L${side(sleeve[1])} ${sleeve[1]} Z`} fill={url('sleeve')} />
            <Circle cx={cx} cy={(sleeve[0] + sleeve[1]) / 2} r={4.6} fill={p.accent} />
            <Path d={`M${cx - 2} ${(sleeve[0] + sleeve[1]) / 2 + 2} Q ${cx} ${(sleeve[0] + sleeve[1]) / 2 - 4} ${cx + 2} ${(sleeve[0] + sleeve[1]) / 2 + 2}`} stroke="#fff4dc" strokeWidth={1} fill="none" />
            {/* the lid */}
            <Rect x={side(top) - 2} y={top - 4} width={w - 2 * side(top) + 4} height={5} rx={2} fill={url('lid')} />
            <Path d={`M${side(top) + 1} ${top - 4} L${side(top) + 4} ${top - 9} L${w - side(top) - 4} ${top - 9} L${w - side(top) - 1} ${top - 4} Z`} fill={url('lid')} />
            <Ellipse cx={cx + 5} cy={top - 8.6} rx={2.4} ry={0.8} fill="#140c08" />
          </G>
        ),
        live: steam(cx + 5, top - 9),
      };
    }

    case 'french_press': {
      const top = h - 54;
      const bot = h - 7;
      const left = 7;
      const right = w - 13;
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
            {shadow(w, h)}
            {/* handle */}
            <Path d={`M${right} ${top + 8} L${w - 3} ${top + 8} L${w - 3} ${bot - 12} L${right} ${bot - 12}`} stroke="#2a2420" strokeWidth={4} fill="none" strokeLinejoin="round" />
            {/* coffee, with the mesh pressed down near the top */}
            <Rect x={left} y={top + 14} width={right - left} height={bot - top - 14} fill={url('brew')} />
            <Rect x={left} y={top + 12} width={right - left} height={3} fill="#c9a06a" opacity={0.7} />
            <Rect x={left} y={top + 10} width={right - left} height={2} fill={steel} />
            {/* plunger rod and knob */}
            <Rect x={(left + right) / 2 - 1} y={top - 12} width={2} height={22} fill={steel} />
            <Circle cx={(left + right) / 2} cy={top - 13} r={3.4} fill="#2a2420" />
            {/* the glass, its steel lid and spout, and the frame round it */}
            <Rect x={left} y={top} width={right - left} height={bot - top} fill={url('glass')} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={0.6} />
            <Rect x={left - 1.5} y={top - 3} width={right - left + 3} height={5} rx={1.5} fill={url('steel')} />
            <Path d={`M${left - 1.5} ${top - 1} L${left - 5} ${top - 3} L${left - 1.5} ${top + 2} Z`} fill={steel} />
            <Rect x={left - 1.5} y={bot - 2} width={right - left + 3} height={5} rx={1.5} fill={url('steel')} />
            {[left - 1, right - 1].map((x) => <Rect key={x} x={x} y={top + 2} width={2} height={bot - top - 4} fill={url('steel')} />)}
          </G>
        ),
        live: steam(left - 4, top - 3),
      };
    }

    case 'wine': {
      const bowlTop = 10;
      const bowlBot = 32;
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
            {shadow(w, h, 10)}
            {/* the wine in the bottom of the bowl */}
            <Path d={`M${cx - 11.4} ${bowlTop + 12} L${cx + 11.4} ${bowlTop + 12} Q ${cx + 10} ${bowlBot} ${cx} ${bowlBot} Q ${cx - 10} ${bowlBot} ${cx - 11.4} ${bowlTop + 12} Z`} fill={url('wine')} />
            <Ellipse cx={cx} cy={bowlTop + 12} rx={11.4} ry={2} fill="#7a1028" />
            {/* the glass: bowl, stem and foot */}
            <Path d={`M${cx - 10} ${bowlTop} Q ${cx - 14} ${bowlTop + 14} ${cx - 11} ${bowlTop + 18} Q ${cx - 7} ${bowlBot + 1} ${cx} ${bowlBot + 1} Q ${cx + 7} ${bowlBot + 1} ${cx + 11} ${bowlTop + 18} Q ${cx + 14} ${bowlTop + 14} ${cx + 10} ${bowlTop} Z`} fill={url('glass')} stroke="#ffffff" strokeOpacity={0.6} strokeWidth={0.7} />
            <Ellipse cx={cx} cy={bowlTop} rx={10} ry={1.8} fill="none" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={0.7} />
            <Rect x={cx - 1} y={bowlBot + 1} width={2} height={h - bowlBot - 7} fill="#ffffff" opacity={0.6} />
            <Ellipse cx={cx} cy={h - 5} rx={9} ry={2.2} fill="#ffffff" opacity={0.55} stroke="#ffffff" strokeOpacity={0.8} strokeWidth={0.5} />
            <Path d={`M${cx - 8} ${bowlTop + 4} Q ${cx - 10} ${bowlTop + 12} ${cx - 7} ${bowlTop + 18}`} stroke="#ffffff" strokeWidth={1.2} opacity={0.6} fill="none" />
          </G>
        ),
      };
    }
  }
}
