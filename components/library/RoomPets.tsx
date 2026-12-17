// Pets and magical creatures for the podium room: cats in many coats, dogs of many breeds, a bunny,
// a parrot, a goldfish, a tortoise and a hedgehog, and dragons, a phoenix, a griffin, a unicorn and a
// nine-tailed fox. Each is drawn in its own unit box (PET_SIZE) in a picture-book style: a soft ink
// outline, a big head turned toward you resting on its paws, eyes closed in sleepy curves, rosy
// cheeks, and a body curled up behind. They breathe, flicker, swim or sparkle on looping clocks.
import { useId, type ReactNode } from 'react';
import { Animated } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { shade, type RoomItemKind } from '@/lib/design';

import { LiveFlame, useLoop } from './RoomLife';

export type CatKind = 'cat' | 'cat_ginger' | 'cat_white' | 'cat_grey' | 'cat_tabby' | 'cat_calico' | 'cat_siamese' | 'cat_tuxedo';
export type DogKind = 'dog' | 'dog_golden' | 'dog_black_lab' | 'dog_dachshund' | 'dog_corgi' | 'dog_dalmatian' | 'dog_pug' | 'dog_poodle' | 'dog_husky' | 'dog_beagle';
export type SmallPetKind = 'bunny' | 'parrot' | 'goldfish' | 'tortoise' | 'hedgehog';
export type DragonKind = 'dragon_emerald' | 'dragon_ruby' | 'dragon_midnight';
export type MagicKind = DragonKind | 'phoenix' | 'griffin' | 'unicorn' | 'kitsune';
export type PetKind = Extract<RoomItemKind, CatKind | DogKind | SmallPetKind | MagicKind>;

type Id = (n: string) => string;
type Art = { defs?: ReactNode; still?: ReactNode; body: ReactNode };

/**
 * Light along the back, darker toward the belly: what makes a flat shape read as a body. Given the
 * animal's top and bottom, every part (body, neck, head, legs) shares the one light, with no seams.
 */
function bodyGrad(id: string, color: string, light = 0.16, dark = -0.2, span?: [number, number]) {
  return (
    <LinearGradient id={id} x1="0" y1={span ? span[0] : 0} x2="0" y2={span ? span[1] : 1} gradientUnits={span ? 'userSpaceOnUse' : 'objectBoundingBox'}>
      <Stop offset="0" stopColor={shade(color, light)} />
      <Stop offset="0.55" stopColor={color} />
      <Stop offset="1" stopColor={shade(color, dark)} />
    </LinearGradient>
  );
}

const url = (id: string) => `url(#${id})`;
const shadow = (cx: number, cy: number, rx: number, ry = 3) => <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#000" opacity={0.3} />;

/** A repeatable random sequence, so an animal's fur lies the same way every time it's drawn. */
function rng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Shared soft shading: light along a back. */
function shadeDefs(id: Id) {
  return (
    <>
      <RadialGradient id={id('glow')} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor="#fff" stopOpacity={0.55} />
        <Stop offset="1" stopColor="#fff" stopOpacity={0} />
      </RadialGradient>
    </>
  );
}
const glow = (id: Id, cx: number, cy: number, rx: number, ry: number, o = 1) => <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={url(id('glow'))} opacity={o} />;
/** A soft, uneven patch round (cx, cy): the shape of a real marking, not a perfect oval. */
function blob(cx: number, cy: number, rx: number, ry: number, seed: number) {
  const r = rng(seed);
  const n = 7;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 0.8 + r() * 0.35;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
  // a closed curve through every point (Catmull-Rom, as Béziers)
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    d += ` C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return `${d} Z`;
}

// ---- the house style: picture-book animals with a soft ink outline, big heads turned to face you,
// eyes closed in sleepy curves, rosy cheeks, flat colour shaded gently from back to belly ----------

/** The outline for a coat: the coat's own colour, much darker. */
const inkOf = (c: string) => shade(c, -0.58);
/** Fill with an ink outline. */
const inked = (ink: string, w = 0.95) => ({ stroke: ink, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });
/** A closed, sleeping eye: one soft downward curve. */
const sleepy = (x: number, y: number, w: number, ink: string, sw = 1.15) => (
  <Path d={`M${x} ${y} Q${x + w / 2} ${y + w * 0.5} ${x + w} ${y}`} stroke={ink} strokeWidth={sw} fill="none" strokeLinecap="round" />
);
const blush = (cx: number, cy: number, rx = 2.6, ry = 1.5, color = '#ff7a7a') => <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={color} opacity={0.38} />;
/** A soft shadow on the floor under it. */
const floor = (cx: number, cy: number, rx: number, ry = 3) => <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#000" opacity={0.16} />;
/** Little flicks of fur, in a darker shade of the coat. */
const tufts = (d: string, c: string, o = 0.7) => <Path d={d} stroke={c} strokeWidth={0.7} fill="none" strokeLinecap="round" opacity={o} />;
/** A button nose and a little "w" of a mouth, centred on x. */
function snout(x: number, y: number, s: number, nose: string, ink: string) {
  return (
    <>
      <Path d={`M${x - 1.6 * s} ${y} C${x - 1.6 * s} ${y - s} ${x + 1.6 * s} ${y - s} ${x + 1.6 * s} ${y} C${x + 1.6 * s} ${y + 0.9 * s} ${x + 0.5 * s} ${y + 1.6 * s} ${x} ${y + 1.6 * s} C${x - 0.5 * s} ${y + 1.6 * s} ${x - 1.6 * s} ${y + 0.9 * s} ${x - 1.6 * s} ${y} Z`} fill={nose} {...inked(ink, 0.5)} />
      <Ellipse cx={x - 0.5 * s} cy={y - 0.2 * s} rx={0.5 * s} ry={0.3 * s} fill="#fff" opacity={0.45} />
      <Path d={`M${x} ${y + 1.6 * s} v${0.7 * s} M${x - 2 * s} ${y + 2.6 * s} C${x - 1.2 * s} ${y + 3.5 * s} ${x - 0.2 * s} ${y + 3.3 * s} ${x} ${y + 2.3 * s} C${x + 0.2 * s} ${y + 3.3 * s} ${x + 1.2 * s} ${y + 3.5 * s} ${x + 2 * s} ${y + 2.6 * s}`} stroke={ink} strokeWidth={0.8} fill="none" strokeLinecap="round" />
    </>
  );
}
/** A foreleg: a rounded column from the chest (behind the head, which hides its top) down to its paw. */
const leg = (x: number, top: number, bottom: number, w: number, fill: string, ink: string) => (
  <Path d={`M${x - w} ${bottom} L${x - w} ${top + w} Q${x - w} ${top} ${x} ${top} Q${x + w} ${top} ${x + w} ${top + w} L${x + w} ${bottom} Z`} fill={fill} {...inked(ink)} />
);
/** A front paw resting on the floor, toes toward you. */
function paw(cx: number, cy: number, rx: number, ry: number, fill: string, ink: string) {
  return (
    <G>
      <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} {...inked(ink)} />
      <Path d={`M${cx - rx * 0.3} ${cy + ry} v${-ry * 0.7} M${cx + rx * 0.3} ${cy + ry} v${-ry * 0.7}`} stroke={ink} strokeWidth={0.8} strokeLinecap="round" />
    </G>
  );
}
/** A row of round bumps along an oval from angle a0 to a1 (degrees): a hedgehog's prickles, a feather ruff. */
function scallops(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number, bump: number) {
  const at = (deg: number, out: number) => {
    const a = (deg * Math.PI) / 180;
    return `${r1(cx + Math.cos(a) * (rx + out))} ${r1(cy + Math.sin(a) * (ry + out))}`;
  };
  const step = (a1 - a0) / n;
  let d = `M${cx} ${cy} L${at(a0, 0)}`;
  for (let i = 0; i < n; i++) d += ` Q${at(a0 + step * (i + 0.5), bump * 2.2)} ${at(a0 + step * (i + 1), 0)}`;
  return `${d} Z`;
}
/** A feather, tail or flame-plume: fat in the middle, from a root to a pointed tip. */
function plume([bx, by]: [number, number], [tx, ty]: [number, number], w: number, bend = 0) {
  const L = Math.hypot(tx - bx, ty - by);
  const dx = (tx - bx) / L, dy = (ty - by) / L;
  const nx = -dy, ny = dx;
  const p = (along: number, side: number) => `${r1(bx + dx * along * L + nx * (side + bend * Math.sin(along * Math.PI)))} ${r1(by + dy * along * L + ny * (side + bend * Math.sin(along * Math.PI)))}`;
  return `M${p(0, w * 0.45)} C${p(0.35, w)} ${p(0.75, w * 0.8)} ${p(1, 0)} C${p(0.75, -w * 0.8)} ${p(0.35, -w)} ${p(0, -w * 0.45)} Z`;
}
/** The last part of a plume, from `from` of the way along to its tip: a fox's white tail-tip, a flame's yellow heart. */
function plumeTip([bx, by]: [number, number], [tx, ty]: [number, number], w: number, from: number, bend = 0) {
  const L = Math.hypot(tx - bx, ty - by);
  const dx = (tx - bx) / L, dy = (ty - by) / L;
  const nx = -dy, ny = dx;
  const p = (along: number, side: number) => `${r1(bx + dx * along * L + nx * (side + bend * Math.sin(along * Math.PI)))} ${r1(by + dy * along * L + ny * (side + bend * Math.sin(along * Math.PI)))}`;
  const half = (t: number) => w * (t < 0.55 ? 1 : 0.8 * (1 - (t - 0.55) / 0.45) + 0.2);
  return `M${p(from, half(from))} C${p(from + (1 - from) * 0.4, half(from) * 0.95)} ${p(0.92, w * 0.35)} ${p(1, 0)} C${p(0.92, -w * 0.35)} ${p(from + (1 - from) * 0.4, -half(from) * 0.95)} ${p(from, -half(from))} Q${p(from + 0.06, 0)} ${p(from, half(from))} Z`;
}

// ---- cats (74 × 48): curled up asleep, head on its paws, tail wrapped round the front -----------

type CatCoat = {
  fur: string;
  /** A Siamese's darker ears, face, paws and tail. */
  points?: string;
  stripes?: string;
  patches?: { color: string; cx: number; cy: number; rx: number; ry: number }[];
  /** Muzzle, chest and paws, when they're paler. */
  bib?: string;
  paws?: string;
  nose: string;
  dark?: boolean;
};

const CATS: Record<CatKind, CatCoat> = {
  cat: { fur: '#3a3330', nose: '#6a4a4a', dark: true },
  cat_tuxedo: { fur: '#242022', bib: '#f6f2ea', paws: '#f6f2ea', nose: '#d98a8a', dark: true },
  cat_ginger: { fur: '#d9843a', stripes: '#a95a1c', bib: '#f6dcb4', nose: '#d97a6a' },
  cat_white: { fur: '#f3eee6', nose: '#e8a0a0' },
  cat_grey: { fur: '#868c96', nose: '#7a6a70' },
  cat_tabby: { fur: '#8f6e4c', stripes: '#4e3a28', bib: '#d6c2a2', nose: '#b06a5a' },
  cat_calico: {
    fur: '#f6f0e6',
    patches: [
      { color: '#d9843a', cx: 48, cy: 15, rx: 10, ry: 6 },
      { color: '#2e2826', cx: 64, cy: 26, rx: 6, ry: 8 },
      { color: '#2e2826', cx: 33, cy: 15, rx: 5, ry: 4 },
      { color: '#d9843a', cx: 13, cy: 20, rx: 6, ry: 5 },
    ],
    nose: '#e8a0a0',
  },
  cat_siamese: { fur: '#efe2c8', points: '#4a3428', nose: '#5a3a30' },
};

const CAT_BODY = 'M15 43 C9 31 18 14 38 12 C58 10 72 20 72 32 C72 39.6 67 43 61 43 Z';
const CAT_HAUNCH = 'M47 43 C43 34 48 23.6 58.6 22.6 C67 21.8 72 27.6 71 34.6 C70.4 39.6 67 43 62 43 Z';
const CAT_TAIL = 'M68 37.6 C75.4 41.6 72.6 47.4 62 47.4 L34 47.4 C29.4 47.4 28.8 43.4 32.8 43.2 L60 43.4 C66 43.4 68.4 41.4 66.2 39 Z';
const CAT_HEAD = 'M5.6 31 C4.6 21 11.6 14.6 22 14.6 C32.4 14.6 39.4 21 38.4 31 C38 33.4 37 35.4 35.6 37 L37.2 38.6 L34 38.8 C31.4 41 27.2 42.2 22 42.2 C16.8 42.2 12.6 41 10 38.8 L6.8 38.6 L8.4 37 C7 35.4 6 33.4 5.6 31 Z';

function catArt(c: CatCoat, id: Id): Art {
  const ink = c.dark ? '#121012' : inkOf(c.fur);
  const lids = c.dark || c.points ? '#e8dcc4' : ink;
  const ends = c.points ?? c.fur;
  const paws = c.paws ?? c.points ?? c.fur;
  const pale = c.bib ?? (c.dark ? shade(c.fur, 0.12) : shade(c.fur, 0.3));
  const marks = c.stripes ?? shade(c.fur, -0.14);
  const ear = (d: string, inner: string) => (
    <>
      <Path d={d} fill={ends} {...inked(ink)} />
      <Path d={inner} fill="#f2aaa6" opacity={0.85} />
    </>
  );
  return {
    defs: (
      <>
        {bodyGrad(id('fur'), c.fur, 0.1, -0.12, [10, 48])}
        {bodyGrad(id('tail'), ends, 0.08, -0.12, [36, 48])}
        <ClipPath id={id('body')}><Path d={CAT_BODY} /><Path d={CAT_HAUNCH} /></ClipPath>
        <ClipPath id={id('head')}><Path d={CAT_HEAD} /></ClipPath>
        <ClipPath id={id('tailc')}><Path d={CAT_TAIL} /></ClipPath>
      </>
    ),
    still: floor(40, 46, 36, 3),
    body: (
      <>
        <Path d={CAT_BODY} fill={url(id('fur'))} {...inked(ink)} />
        <Path d={CAT_HAUNCH} fill={url(id('fur'))} {...inked(ink)} />
        <G clipPath={url(id('body'))}>
          {c.patches?.slice(0, 3).map((p, i) => <Path key={i} d={blob(p.cx, p.cy, p.rx, p.ry, 11 + i)} fill={p.color} />)}
          {c.stripes && [30, 39, 49].map((x) => <Path key={x} d={`M${x} 11 C${x + 4} 18 ${x + 4} 26 ${x + 1} 34`} stroke={c.stripes} strokeWidth={3.2} strokeLinecap="round" fill="none" opacity={0.55} />)}
          {c.stripes && <Path d="M56 24 C60 27 62 32 61 38 M64 23 C67 27 68 31 67 36" stroke={c.stripes} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.55} />}
          {glow(id, 44, 13, 18, 3, 0.55)}
        </G>
        <Path d={CAT_HAUNCH} fill="none" {...inked(ink)} />
        {tufts('M41 16.4 q1.6 -1.2 3.2 0 M52 15.4 q1.6 -1.2 3.2 0', marks, c.dark ? 0.9 : 0.6)}
        {/* the tail, wrapped along the front */}
        <Path d={CAT_TAIL} fill={url(id('tail'))} {...inked(ink)} />
        {c.stripes && <G clipPath={url(id('tailc'))}><Path d="M42 42 v6 M50 42 v6 M58 42 v6" stroke={c.stripes} strokeWidth={2.4} opacity={0.6} /></G>}
        {c.patches && <G clipPath={url(id('tailc'))}><Path d="M28 42 h8 v6 h-8 Z" fill={c.patches[0].color} /></G>}
        {leg(15.4, 34, 43.4, 4, paws, ink)}
        {leg(28.6, 34, 43.6, 4, paws, ink)}
        {/* ears, then the head turned toward you */}
        {ear('M8.6 25 C7.4 18 8.2 11.4 10.6 7.6 C14.8 9.4 18.2 12.6 19.8 16.4 Z', 'M10.6 20.6 C10.2 16.4 10.6 13 11.8 10.8 C14 12.2 15.6 13.8 16.6 15.8 Z')}
        {ear('M35.4 25 C36.6 18 35.8 11.4 33.4 7.6 C29.2 9.4 25.8 12.6 24.2 16.4 Z', 'M33.4 20.6 C33.8 16.4 33.4 13 32.2 10.8 C30 12.2 28.4 13.8 27.4 15.8 Z')}
        <Path d={CAT_HEAD} fill={url(id('fur'))} {...inked(ink)} />
        <G clipPath={url(id('head'))}>
          {c.patches?.slice(3).map((p, i) => <Path key={i} d={blob(p.cx, p.cy, p.rx, p.ry, 21 + i)} fill={p.color} />)}
          {c.points && <Path d="M12 33 C12 27.6 16.6 25.4 22 25.4 C27.4 25.4 32 27.6 32 33 C32 38.6 27.6 42.6 22 42.6 C16.4 42.6 12 38.6 12 33 Z" fill={c.points} opacity={0.88} />}
          {c.stripes && <Path d="M18.6 15.6 l0.8 4.4 M22 15 v4.8 M25.4 15.6 l-0.8 4.4 M6 27 l4 0.6 M6.4 31 l3.6 -0.2 M38 27 l-4 0.6 M37.6 31 l-3.6 -0.2" stroke={c.stripes} strokeWidth={1.4} strokeLinecap="round" opacity={0.75} />}
          {!c.points && <Path d="M13 35 C13 31 17 29.6 22 31.4 C27 29.6 31 31 31 35 C31 39.6 27 42.4 22 42.4 C17 42.4 13 39.6 13 35 Z" fill={pale} opacity={c.bib ? 1 : 0.7} />}
          {glow(id, 20, 18, 9, 3, 0.6)}
        </G>
        {sleepy(12.4, 28, 5.6, lids)}
        {sleepy(26, 28, 5.6, lids)}
        {blush(12.6, 33.4)}
        {blush(31.4, 33.4)}
        {snout(22, 32, 0.95, c.nose, c.dark && !c.bib ? '#d8c8b8' : ink)}
        <Path d="M11 34 L4.4 33 M11.2 35.8 L5 36.8 M33 34 L39.6 33 M32.8 35.8 L39 36.8" stroke={c.dark && !c.bib ? '#cfc4b4' : ink} strokeWidth={0.45} opacity={0.6} strokeLinecap="round" />
        {/* front paws, under its chin */}
        {paw(15.4, 43.4, 5, 2.8, paws, ink)}
        {paw(28.6, 43.6, 5, 2.8, paws, ink)}
      </>
    ),
  };
}

// ---- dogs: curled up asleep, chin on its front paws, facing you (drawn on a 100 × 62 dog and fitted
// to each breed's box, which stretches a dachshund long and squashes a pug short) ------------------

type Breed = {
  w: number;
  h: number;
  fur: string;
  ear: string;
  ears: 'floppy' | 'long' | 'pointy' | 'fold';
  tail: 'wrap' | 'feather' | 'whip' | 'stub' | 'curl' | 'plume' | 'pompom';
  muzzle?: string;
  chest?: string;
  paws?: string;
  /** A white stripe down the forehead. */
  blaze?: string;
  saddle?: string;
  spots?: string;
  /** A husky's pale face under a darker cap. */
  face?: string;
  fluffy?: boolean;
  dark?: boolean;
};

const DOGS: Record<DogKind, Breed> = {
  dog: { w: 90, h: 56, fur: '#b5824e', muzzle: '#c99a68', ear: '#7a5230', ears: 'floppy', tail: 'wrap' },
  dog_golden: { w: 96, h: 60, fur: '#d9a457', muzzle: '#e6b874', ear: '#c48a3e', ears: 'floppy', tail: 'feather' },
  dog_black_lab: { w: 96, h: 60, fur: '#2a2624', ear: '#1d1a18', ears: 'floppy', tail: 'whip', dark: true },
  dog_dachshund: { w: 104, h: 52, fur: '#7a3f1d', muzzle: '#8a4a24', ear: '#5a2c12', ears: 'long', tail: 'whip' },
  dog_corgi: { w: 90, h: 56, fur: '#d98a3d', muzzle: '#fbf1e2', chest: '#fbf1e2', paws: '#fbf1e2', blaze: '#fbf1e2', ear: '#d98a3d', ears: 'pointy', tail: 'stub' },
  dog_dalmatian: { w: 96, h: 60, fur: '#f6f3ee', ear: '#2a2624', ears: 'floppy', tail: 'whip', spots: '#2a2624' },
  dog_pug: { w: 78, h: 52, fur: '#d8c09a', muzzle: '#3a302a', ear: '#3a302a', ears: 'fold', tail: 'curl' },
  dog_poodle: { w: 86, h: 58, fur: '#f1e8de', ear: '#e9ddd0', ears: 'long', tail: 'pompom', fluffy: true },
  dog_husky: { w: 96, h: 60, fur: '#6f7780', muzzle: '#f2f2f0', face: '#f2f2f0', chest: '#f2f2f0', paws: '#f2f2f0', ear: '#5a616a', ears: 'pointy', tail: 'plume' },
  dog_beagle: { w: 90, h: 56, fur: '#c88a48', muzzle: '#fbf5ea', chest: '#fbf5ea', paws: '#fbf5ea', blaze: '#fbf5ea', ear: '#9a5e28', ears: 'long', tail: 'whip', saddle: '#2c2420' },
};

const DOG_BODY = 'M24 57 C18 41 30 22 54 19 C76 16 94 26 96 42 C97 51.6 92 57 84 57 Z';
const DOG_HAUNCH = 'M63 57 C57 47 61 32 75.6 30 C88 28.4 96 37 94.4 47 C93.6 53 89.4 57 84 57 Z';
const DOG_HEAD = 'M11 40 C9 27 18.6 18.6 32 18.6 C45.4 18.6 55 27 53 40 C52 49.4 43.4 55 32 55 C20.6 55 12 49.4 11 40 Z';
const DOG_SPOTS: [number, number, number][] = [
  [44, 24, 2.4], [56, 21, 2], [66, 26, 2.6], [78, 22, 2.2], [88, 30, 2.4], [80, 40, 2], [70, 46, 1.8], [90, 48, 1.8], [58, 34, 1.8],
];
/** Mirror a path drawn for the left of the head onto the right (the head is centred on x = 32). */
const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${r1(64 - Number(x))} ${y}`);

function dogArt(b: Breed, id: Id): Art {
  const ink = b.dark ? '#0e0c0b' : inkOf(b.fur);
  const lids = b.dark ? '#b8a898' : ink;
  const paws = b.paws ?? b.fur;
  const muzzle = b.muzzle ?? shade(b.fur, b.dark ? 0.1 : 0.25);
  const coat = url(id('fur'));
  const marks = shade(b.fur, b.dark ? 0.2 : -0.16);
  const out = inked(ink, 1.05);

  let back: ReactNode = null;
  let front: ReactNode = null;
  switch (b.tail) {
    case 'wrap':
      front = <Path d="M90 49 C100 53 98 60.6 86 60.6 L66 60.6 C62 60.6 62 56.6 66 56.6 L84 56.6 C91 56.6 93 53 89 50 Z" fill={coat} {...out} />;
      break;
    case 'feather':
      front = <Path d="M89 47 C102 50 101 61.6 86 61.6 L82 60 L78 61.8 L74 60 L70 61.6 L65 60.6 C61.6 59.6 62 56.6 66 56.4 L84 56.2 C91 55.8 93 52 88.6 49 Z" fill={coat} {...out} />;
      break;
    case 'whip':
      front = <Path d="M92 49 C99.6 53 97.4 59.6 87 59.6 L68 59.6 C65.4 59.6 65.4 57 68 57 L86 57 C92 57 93.6 54 90.4 51 Z" fill={coat} {...out} />;
      break;
    case 'stub':
      back = <Circle cx={95} cy={38} r={4.4} fill={coat} {...out} />;
      break;
    case 'curl':
      front = (
        <G>
          <Path d="M86 28 C83.6 20 93.4 17.4 95.6 22.6 C97.4 27 93 30 90 27.6" stroke={ink} strokeWidth={6.2} fill="none" strokeLinecap="round" />
          <Path d="M86 28 C83.6 20 93.4 17.4 95.6 22.6 C97.4 27 93 30 90 27.6" stroke={b.fur} strokeWidth={4} fill="none" strokeLinecap="round" />
        </G>
      );
      break;
    case 'plume':
      front = (
        <G>
          <Path d="M90 38 C104 36 105 58 90 59.6 L70 60 C65.6 59.4 66.6 56 72 55.6 C82 55 90 51 90 44 Z" fill={coat} {...out} />
          <Path d="M98 46 C97 53 92 57 76 58.2" stroke={b.chest} strokeWidth={2.6} fill="none" strokeLinecap="round" />
        </G>
      );
      break;
    case 'pompom':
      back = (
        <G>
          <Path d="M92 34 L97 24" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />
          <Path d="M92 34 L97 24" stroke={b.fur} strokeWidth={1.8} strokeLinecap="round" />
          <Circle cx={97.4} cy={21} r={5.4} fill={coat} {...out} />
        </G>
      );
      break;
  }

  const earL =
    b.ears === 'floppy' ? 'M15 23 C8 24 3.6 33 4.6 43.6 C5.4 50 10.6 51.4 14 47.4 C16.6 41.4 17.6 33 20.4 25.4 Z'
    : b.ears === 'long' ? 'M15 23 C7 24 2.6 36 3.6 48 C4.4 55.4 10 56.4 13.6 52 C16.4 44 17.6 34 20.4 25.4 Z'
    : b.ears === 'fold' ? 'M14 21.4 C10.4 20 7.4 22.6 7.8 27 C10.6 28.4 14.4 27.4 17.4 24.4 Z'
    : 'M13.6 30 C11.6 21 12.6 13 15.6 8 C21 11 25.6 15 27.8 21 Z';
  const ears = (
    <>
      {[earL, mirror(earL)].map((d, i) => <Path key={i} d={d} fill={i ? b.ear : shade(b.ear, 0.04)} {...out} />)}
      {b.ears === 'pointy' && ['M16.2 24.6 C15.6 19.4 16 15.4 17.4 12.4 C20.2 14.4 22.8 17 24.2 20.4 Z', mirror('M16.2 24.6 C15.6 19.4 16 15.4 17.4 12.4 C20.2 14.4 22.8 17 24.2 20.4 Z')].map((d) => <Path key={d} d={d} fill="#f2b0a8" opacity={0.85} />)}
      {b.ears !== 'pointy' && b.ears !== 'fold' && tufts('M10 36 q1.4 4 0.4 8 M54 36 q-1.4 4 -0.4 8', shade(b.ear, -0.25), 0.6)}
      {b.fluffy && [[8, 40], [7, 47], [10, 52], [56, 40], [57, 47], [54, 52]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={3.8} fill={b.ear} {...out} />)}
    </>
  );

  return {
    defs: (
      <>
        {bodyGrad(id('fur'), b.fur, 0.1, -0.12, [16, 60])}
        <ClipPath id={id('body')}><Path d={DOG_BODY} /><Path d={DOG_HAUNCH} /></ClipPath>
        <ClipPath id={id('head')}><Path d={DOG_HEAD} /></ClipPath>
      </>
    ),
    still: floor(b.w / 2, b.h - 2, b.w / 2 - 2, 3),
    body: (
      <G transform={`scale(${b.w / 100} ${b.h / 62})`}>
        {back}
        {b.fluffy && [[30, 28], [38, 21], [48, 17.6], [58, 16.6], [68, 16.6], [78, 18.6], [87, 23], [93, 30], [96, 39], [96, 48]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={5.6} fill={coat} {...out} />)}
        <Path d={DOG_BODY} fill={coat} {...(b.fluffy ? {} : out)} />
        <G clipPath={url(id('body'))}>
          {b.saddle && <Path d={blob(68, 22, 22, 10, 5)} fill={b.saddle} />}
          {b.spots && DOG_SPOTS.map(([x, y, r]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={b.spots} />)}
          {glow(id, 58, 20, 22, 3.4, 0.55)}
        </G>
        <Path d={DOG_HAUNCH} fill="none" {...out} />
        {tufts('M44 25 q2 -1.4 4 0 M56 22 q2 -1.4 4 0 M78 33 q2 -1.4 4 0 M70 21 q2 -1.4 4 0', marks)}
        <Ellipse cx={60} cy={57} rx={6.4} ry={3} fill={paws} {...out} />
        {front}
        {b.chest && <G clipPath={url(id('body'))}><Path d="M46 40 C53 36 61 40 61 48 C61 53 57 57 51 57 C47.6 52 45.4 46.6 46 40 Z" fill={b.chest} /></G>}
        {leg(18.6, 42, 55.4, 5.6, b.paws ?? coat, ink)}
        {leg(45.4, 42, 55.6, 5.6, b.paws ?? coat, ink)}
        {b.ears === 'pointy' && ears}
        {b.fluffy && [[20, 22], [27, 17], [34, 15.6], [41, 17], [46, 22]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={5.4} fill={coat} {...out} />)}
        <Path d={DOG_HEAD} fill={coat} {...out} />
        <G clipPath={url(id('head'))}>
          {b.face && <Path d="M10 40 C15 33 24 32 32 35.6 C40 32 49 33 54 40 L54 56 L10 56 Z" fill={b.face} />}
          {b.blaze && <Path d="M29.4 18 C28.8 25 28.6 31 26.6 38 L37.4 38 C35.4 31 35.2 25 34.6 18 Z" fill={b.blaze} />}
          {b.spots && <><Circle cx={42} cy={25} r={1.8} fill={b.spots} /><Circle cx={22} cy={27} r={1.4} fill={b.spots} /></>}
          {glow(id, 30, 22, 10, 3, 0.6)}
        </G>
        {b.face && <><Ellipse cx={24.4} cy={31} rx={2} ry={1.2} fill={b.face} /><Ellipse cx={39.6} cy={31} rx={2} ry={1.2} fill={b.face} /></>}
        <Path d="M21.6 45 C21.6 39.4 26.6 37.4 32 39.4 C37.4 37.4 42.4 39.4 42.4 45 C42.4 50.6 38 53.6 32 53.6 C26 53.6 21.6 50.6 21.6 45 Z" fill={muzzle} {...inked(ink, 0.8)} />
        {b.ears !== 'pointy' && ears}
        {sleepy(19.6, 36, 7, lids, 1.3)}
        {sleepy(37.4, 36, 7, lids, 1.3)}
        {blush(18.6, 44.4, 3, 1.8)}
        {blush(45.4, 44.4, 3, 1.8)}
        {snout(32, 42.4, 1.5, '#2a1e1a', b.ears === 'fold' || b.dark ? '#d8c8b8' : ink)}
        {paw(18.6, 55.4, 7, 3.6, paws, ink)}
        {paw(45.4, 55.6, 7, 3.6, paws, ink)}
      </G>
    ),
  };
}

// ---- other pets ----------------------------------------------------------------------------------

/** A lop-eared bunny sitting in a loaf, facing you (58 × 46). */
function bunnyArt(id: Id): Art {
  const fur = '#a98d76';
  const ink = inkOf(fur);
  const earL = 'M10.4 18.6 C5 18.6 2.4 25.6 2.8 33.6 C3.2 38.6 7 40.2 9.6 37 C11.6 31.6 12 24.6 14.2 20 Z';
  const innerL = 'M8.6 21.6 C6.4 23.6 5.4 28.6 5.8 33.4 C7 34 8 33 8.6 31.4 C9.6 28 10 25 11 22.2 Z';
  const mx = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${r1(42 - Number(x))} ${y}`);
  return {
    defs: <>{bodyGrad(id('fur'), fur, 0.1, -0.12, [14, 46])}</>,
    still: floor(30, 44, 27, 2.6),
    body: (
      <>
        <Path d="M13 43 C9 30 18 18 34 17 C48 16 56 26 55 34.6 C54.6 40 51 43 46 43 Z" fill={url(id('fur'))} {...inked(ink)} />
        <Circle cx={54} cy={31} r={4.6} fill="#fbf6f0" {...inked(ink)} />
        <Ellipse cx={45} cy={43} rx={7.4} ry={2.6} fill={shade(fur, 0.08)} {...inked(ink)} />
        {tufts('M34 20.6 q1.6 -1.2 3.2 0 M44 22 q1.6 -1.2 3.2 0', shade(fur, -0.2))}
        {leg(15, 34, 42.6, 3.4, '#f6ece2', ink)}
        {leg(27, 34, 42.6, 3.4, '#f6ece2', ink)}
        <Path d="M5.6 30 C4.6 21 11.6 15.6 21 15.6 C30.4 15.6 37.4 21 36.4 30 C36 37 30 41.6 21 41.6 C12 41.6 6 37 5.6 30 Z" fill={url(id('fur'))} {...inked(ink)} />
        <Ellipse cx={21} cy={34} rx={6} ry={4} fill="#f6ece2" />
        {[earL, mx(earL)].map((d) => <Path key={d} d={d} fill={shade(fur, -0.04)} {...inked(ink)} />)}
        {[innerL, mx(innerL)].map((d) => <Path key={d} d={d} fill="#eab4ac" opacity={0.8} />)}
        {sleepy(12.6, 27.4, 5.2, ink)}
        {sleepy(24.2, 27.4, 5.2, ink)}
        {blush(12.4, 32.6)}
        {blush(29.6, 32.6)}
        {snout(21, 31.6, 0.85, '#e8908a', ink)}
        {paw(15, 42.6, 4.4, 2.4, '#f6ece2', ink)}
        {paw(27, 42.6, 4.4, 2.4, '#f6ece2', ink)}
      </>
    ),
  };
}

/** A tortoise, head out, under its domed shell (74 × 46). */
function tortoiseArt(id: Id): Art {
  const shell = '#86703c';
  const skin = '#a0a66e';
  const ink = inkOf(shell);
  const SHELL = 'M20 37 C20 19 32 9 46 9 C60 9 72 19 72 37 Z';
  const leg = (x: number, c: string) => (
    <G key={x}>
      <Path d={`M${x} 38 C${x - 0.6} 41.4 ${x} 43.4 ${x + 1} 43.8 L${x + 7.4} 43.8 C${x + 8.4} 43.4 ${x + 9} 41.4 ${x + 8.4} 38 Z`} fill={c} {...inked(ink)} />
      <Path d={`M${x + 2.6} 43.8 v-1.4 M${x + 5.2} 43.8 v-1.4`} stroke={ink} strokeWidth={0.7} strokeLinecap="round" />
    </G>
  );
  return {
    defs: (
      <>
        {bodyGrad(id('shell'), shell, 0.16, -0.14, [9, 37])}
        {bodyGrad(id('skin'), skin, 0.08, -0.1, [18, 44])}
        <ClipPath id={id('shellc')}><Path d={SHELL} /></ClipPath>
      </>
    ),
    still: floor(40, 44.4, 34, 2.6),
    body: (
      <>
        {leg(34, shade(skin, -0.12))}
        {leg(52, shade(skin, -0.12))}
        <Path d="M70 33 C73 33.4 75 35 75.6 37 C73.4 37.6 71 37.2 69 36.4 Z" fill={skin} {...inked(ink)} />
        <Path d="M18 28 L30 27 L30 38 L18 38 Z" fill={url(id('skin'))} {...inked(ink)} />
        <Path d="M3.4 31 C2.6 23.6 7.8 18.6 15 18.6 C22.2 18.6 26.6 23.6 26 31 C25.6 37 20.8 40.4 15 40.4 C8.8 40.4 4 37 3.4 31 Z" fill={url(id('skin'))} {...inked(ink)} />
        {sleepy(7.4, 28, 4.4, ink)}
        {sleepy(16.4, 28, 4.4, ink)}
        {blush(7.6, 33.4, 2.2, 1.3)}
        {blush(22, 33.4, 2.2, 1.3)}
        <Path d="M10.6 34 C12.4 36 15.6 36 17.4 34" stroke={ink} strokeWidth={0.9} fill="none" strokeLinecap="round" />
        <Path d="M13 31.4 h0.01 M15.4 31.4 h0.01" stroke={ink} strokeWidth={1} strokeLinecap="round" />
        <Path d={SHELL} fill={url(id('shell'))} {...inked(ink, 1.2)} />
        <G clipPath={url(id('shellc'))}>
          {[[46, 16, 8, 5.4], [34, 22, 5.6, 4.4], [58, 22, 5.6, 4.4], [27, 32, 4.6, 3.4], [40, 31, 5.4, 4], [52, 31, 5.4, 4], [65, 32, 4.6, 3.4]].map(([x, y, rx, ry]) => (
            <Ellipse key={`${x}${y}`} cx={x} cy={y} rx={rx} ry={ry} fill="#a88d4c" {...inked(shade(shell, -0.3), 0.8)} />
          ))}
          {glow(id, 42, 13, 14, 3.4, 0.6)}
        </G>
        <Path d="M17 36 C17 39 19 40.4 22 40.4 L70 40.4 C73 40.4 75 39 75 36 Z" fill="#9a8448" {...inked(ink)} />
        {leg(22, url(id('skin')))}
        {leg(62, url(id('skin')))}
      </>
    ),
  };
}

/** A hedgehog curled in its prickles, its face toward you (56 × 42). */
function hedgehogArt(id: Id): Art {
  const spines = '#6a5440';
  const face = '#e4d2b8';
  const ink = inkOf(spines);
  return {
    defs: <>{bodyGrad(id('spines'), spines, 0.12, -0.12, [12, 40])}</>,
    still: floor(30, 40.6, 26, 2.4),
    body: (
      <>
        <Path d={scallops(29, 39, 25, 26, 180, 360, 13, 2.2)} fill={url(id('spines'))} {...inked(ink)} />
        {[[30, 19], [38, 16.6], [46, 20], [50.6, 28], [42, 27], [34, 28], [46, 35], [52, 38.6], [38, 36]].map(([x, y]) => (
          <Path key={`${x}${y}`} d={`M${x + 1.2} ${y} C${x - 0.8} ${y - 0.2} ${x - 1.6} ${y + 2.2} ${x} ${y + 3}`} stroke={shade(spines, -0.28)} strokeWidth={1} fill="none" strokeLinecap="round" />
        ))}
        {[9.6, 30.4].map((x) => (
          <G key={x}>
            <Circle cx={x} cy={21.6} r={3.8} fill="#c8b090" {...inked(ink)} />
            <Circle cx={x} cy={22} r={1.9} fill="#a8907a" />
          </G>
        ))}
        {leg(14, 32, 40.8, 3, shade(face, -0.04), ink)}
        {leg(26, 32, 40.8, 3, shade(face, -0.04), ink)}
        <Path d="M4.6 33 C3.8 24.4 10.6 19 20 19 C29.4 19 36.2 24.4 35.4 33 C35 38.4 28.6 40.8 20 40.8 C11.4 40.8 5 38.4 4.6 33 Z" fill={face} {...inked(ink)} />
        {sleepy(11.4, 29.6, 5, ink)}
        {sleepy(23.6, 29.6, 5, ink)}
        {blush(11, 34.4)}
        {blush(29, 34.4)}
        {snout(20, 33.4, 0.95, '#4a2e1e', ink)}
        {paw(14, 40.8, 3.8, 2, shade(face, -0.04), ink)}
        {paw(26, 40.8, 3.8, 2, shade(face, -0.04), ink)}
      </>
    ),
  };
}

/** A tall stand with a crossbar, for a bird to perch on. */
function perch(w: number, h: number, barY: number, metal: string) {
  const ink = shade(metal, -0.45);
  return (
    <G>
      {floor(w / 2, h - 2.4, w * 0.36, 3.2)}
      <Path d={`M${w * 0.26} ${h - 3} Q ${w / 2} ${h - 14} ${w * 0.74} ${h - 3} Z`} fill={metal} {...inked(ink)} />
      <Rect x={w / 2 - 2} y={barY} width={4} height={h - barY - 8} fill={metal} {...inked(ink, 0.9)} />
      <Rect x={w * 0.12} y={barY - 2} width={w * 0.76} height={4} rx={2} fill={metal} {...inked(ink, 0.9)} />
    </G>
  );
}

/** A scarlet macaw asleep on its perch (62 × 150). */
function parrotArt(id: Id): Art {
  const barY = 72;
  const red = '#e8342c';
  const ink = inkOf(red);
  return {
    defs: <>{bodyGrad(id('body'), red, 0.12, -0.12, [20, 72])}</>,
    still: perch(62, 150, barY, '#d8aa4a'),
    body: (
      <>
        {/* long tail feathers, hanging past the bar */}
        <Path d={plume([32, 64], [30, 122], 4.6)} fill={red} {...inked(ink)} />
        <Path d={plume([35, 64], [40, 114], 4.2)} fill="#3a78d8" {...inked(ink)} />
        <Path d="M18 37 C18 26 24 20 32 20 C41 20 46 27 46 37 C48 45 48 55 44 63 C41 69 37 72 32 72 C26 72 21 68 20 60 C19 52 18 45 18 37 Z" fill={url(id('body'))} {...inked(ink)} />
        {/* the folded wing: yellow, then green, then blue flight feathers */}
        <Path d="M30 43 C38 39 46 45 46 55 C46 63 42 71 36 78 C32 68 28 56 30 43 Z" fill="#3a78d8" {...inked(ink)} />
        <Path d="M30 43 C37 40 44 43 45.4 50 C40 51 34.6 51.6 30.4 52.6 Z" fill="#f4c430" {...inked(ink, 0.8)} />
        <Path d="M30.4 52.6 C35 51.4 40.6 51 45.6 50.6 C46 54 45.6 57 45 59.4 C40 59 35 59.6 31.4 60.6 Z" fill="#4ab05a" {...inked(ink, 0.8)} />
        <Path d="M33 63 C36 65 39 66 42 65.4 M33.6 68 C36 70 38.6 70.6 40.6 70" stroke={shade('#3a78d8', -0.4)} strokeWidth={0.8} fill="none" />
        {/* its face: a pale patch round the eye, and a big curved beak */}
        <Ellipse cx={25} cy={33} rx={6} ry={4.6} fill="#fbf6f0" />
        {sleepy(21.6, 32, 5, ink)}
        <Path d="M20 31 C13 30 9.4 35 10.2 40.6 C10.6 43 12.4 43.6 13.6 42.4 C13.6 39 16 37 20.6 37.6 Z" fill="#f4ece0" {...inked('#3a3230')} />
        <Path d="M20.6 37.6 C17 37.4 15 39.4 15.6 42 C17.6 43 20.6 42 22 40 Z" fill="#3a3230" />
        {[-4, 3].map((dx) => <Path key={dx} d={`M${32 + dx} ${barY - 1} q1.6 4 4 0.4`} stroke="#6a6060" strokeWidth={2} fill="none" strokeLinecap="round" />)}
      </>
    ),
  };
}

// ---- magical creatures ---------------------------------------------------------------------------

const DRAGONS: Record<DragonKind, { scales: string; membrane: string; horn: string; spikes: string }> = {
  dragon_emerald: { scales: '#2f8a5a', membrane: '#1f6a44', horn: '#efe6cc', spikes: '#c8d88a' },
  dragon_ruby: { scales: '#a8283a', membrane: '#741a2a', horn: '#3a2a2a', spikes: '#f0c07a' },
  dragon_midnight: { scales: '#2e3a78', membrane: '#4e3484', horn: '#e6d28a', spikes: '#9ab0e0' },
};

/** A little dragon flat out asleep: big head on its paws, wings up, tail curling away (150 × 86). */
function dragonArt(kind: DragonKind, id: Id): Art {
  const d = DRAGONS[kind];
  const ink = inkOf(d.scales);
  const lids = ink;
  const BODY = 'M34 80 C28 61 42 45 68 43.6 C96 42 118 50 122 65 C124 73 120 80 112 80 Z';
  const HAUNCH = 'M93 79 C87 69 91 57 103 56 C113 55 120 63 118 72 C117 77 113.4 79 109.6 79 Z';
  const HEAD = 'M11 63.4 C9 49.4 19 39.4 34 39.4 C49 39.4 59 49.4 57 63.4 C56 73.4 47 80.4 34 80.4 C21 80.4 12 73.4 11 63.4 Z';
  const ridge: [number, number][] = [[52, 47.4], [58, 45.6], [66, 46.4], [74, 45], [82, 44.4], [90, 44.6], [98, 45.6], [106, 48], [113, 51.6], [118.6, 56.6], [126, 67.4], [133, 70.6], [139, 74.6]];
  const wing = (bone: string, membrane: string, fingers: string, col: string) => (
    <G>
      <Path d={membrane} fill={col} {...inked(ink)} />
      <Path d={fingers} stroke={ink} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <Path d={fingers} stroke={d.scales} strokeWidth={1} fill="none" strokeLinecap="round" />
      <Path d={bone} stroke={ink} strokeWidth={4.6} fill="none" strokeLinecap="round" />
      <Path d={bone} stroke={d.scales} strokeWidth={2.4} fill="none" strokeLinecap="round" />
    </G>
  );
  return {
    defs: (
      <>
        {bodyGrad(id('scales'), d.scales, 0.12, -0.12, [37, 80])}
        <ClipPath id={id('body')}><Path d={BODY} /><Path d={HAUNCH} /></ClipPath>
        <ClipPath id={id('head')}><Path d={HEAD} /></ClipPath>
      </>
    ),
    still: floor(76, 82.4, 70, 3.4),
    body: (
      <>
        {/* wings held up over its back: the far one, then the near one */}
        {wing('M62 48 C61 34 66 20 78 9', 'M62 48 C61 34 66 20 78 9 C76 17 76.6 23 79 29 C75 29.6 73.4 33 74 37.4 C70 37.6 68 41.6 69 47 Z', 'M68 30 L79 29 M66 38 L74 37.4', shade(d.membrane, -0.12))}
        {wing('M78 50 C84 38 91 28 99 24 C113 18 127 15.6 144 16', 'M78 50 C84 38 91 28 99 24 C113 18 127 15.6 144 16 C137 20 133 26 131 34 C125 32 119 34 117 40.4 C111 38.4 105 42 105 48.6 C97 46.6 89 48.6 83 54 Z', 'M99 24 L131 34 M99 24 L117 40.4 M99 24 L105 48.6', d.membrane)}
        {ridge.map(([x, y]) => <Path key={x} d={`M${x - 2.8} ${y + 4} L${x} ${y - 4} L${x + 2.8} ${y + 4} Z`} fill={d.spikes} {...inked(ink, 0.8)} />)}
        <Path d="M113 66 C127 66 140 70 146.6 78.4 C148 81 146.4 82.8 144 81 C137.4 75.6 126 74.6 112 77 Z" fill={url(id('scales'))} {...inked(ink)} />
        <Path d={BODY} fill={url(id('scales'))} {...inked(ink)} />
        <Path d={HAUNCH} fill={url(id('scales'))} {...inked(ink)} />
        <G clipPath={url(id('body'))}>
          {[[70, 60, 1.4], [78, 55, 1.1], [86, 62, 1.6], [96, 52, 1.2], [104, 62, 1.4], [110, 70, 1.1], [64, 70, 1.2], [80, 70, 1.4]].map(([x, y, r]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={shade(d.scales, -0.2)} />)}
          {glow(id, 84, 47, 22, 3.4, 0.5)}
        </G>
        <Path d="M48 60 C58 58 64 66 62.6 80.4 L48 80.4 Z" fill={url(id('scales'))} {...inked(ink)} />
        <Path d="M22 58 C14 58 9.4 66 10.6 80.4 L24 80.4 Z" fill={url(id('scales'))} {...inked(ink)} />
        <Ellipse cx={98} cy={80.2} rx={7.6} ry={3.2} fill={d.scales} {...inked(ink)} />
        <Path d="M92.4 81.6 l-1 1.6 M96 82.4 l-0.6 1.6 M99.6 82.4 l0 1.6" stroke={d.horn} strokeWidth={1} strokeLinecap="round" />
        {/* head, resting on the floor against its shoulder: horns sweeping back, a crest of little spikes between them */}
        <G transform="translate(0 2.4)">
        <Path d="M18 48 C11 39 11 28 15.6 20 C18 28 23 34 30 41 Z" fill={d.horn} {...inked(ink)} />
        <Path d="M42 41 C47 33 52 28 58.6 25.6 C57.4 32 55.4 39 51.4 47 Z" fill={d.horn} {...inked(ink)} />
        <Path d="M16.6 30 l3 -1 M17.6 34 l3.4 -1.4 M51 33 l2.4 1.6 M49.6 36.6 l2.4 1.4" stroke={ink} strokeWidth={0.7} strokeLinecap="round" />
        {[[27, 39.6], [32, 38.4], [37, 38.4], [42, 39.6]].map(([x, y]) => <Path key={x} d={`M${x - 2.4} ${y + 4} L${x} ${y - 3.6} L${x + 2.4} ${y + 4} Z`} fill={d.spikes} {...inked(ink, 0.8)} />)}
        <Path d={HEAD} fill={url(id('scales'))} {...inked(ink)} />
        <G clipPath={url(id('head'))}>
          {[[24, 46, 1], [40, 44, 1.2], [46, 50, 0.9], [20, 52, 0.9]].map(([x, y, r]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={shade(d.scales, -0.2)} />)}
          {glow(id, 32, 41, 12, 3, 0.6)}
        </G>
        {sleepy(20, 59, 8, lids, 1.4)}
        {sleepy(39.6, 59, 8, lids, 1.4)}
        {blush(18.6, 66, 3.4, 2, '#ff6a4a')}
        {blush(49.4, 66, 3.4, 2, '#ff6a4a')}
        <Path d="M30.6 67 h0.01 M37.4 67 h0.01" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
        <Path d="M27 71.4 C30.6 74 37.4 74 41 71.4" stroke={ink} strokeWidth={1} fill="none" strokeLinecap="round" />
        </G>
        {/* front paws with little claws */}
        {[15, 56].map((x) => (
          <G key={x}>
            <Ellipse cx={x} cy={80} rx={7.4} ry={3.6} fill={d.scales} {...inked(ink)} />
            <Path d={`M${x - 4.4} ${83} l-1 1.6 M${x - 1} ${83.8} l-0.4 1.6 M${x + 2.6} ${83.6} l0.4 1.6`} stroke={d.horn} strokeWidth={1} strokeLinecap="round" />
          </G>
        ))}
      </>
    ),
  };
}

/** A griffin lying down: lion behind, eagle in front, wings folded up, its feathered face toward you (140 × 96). */
function griffinArt(id: Id): Art {
  const lion = '#c89a5a';
  const white = '#f3eee4';
  const wing = '#7a5232';
  const gold = '#e8b23a';
  const ink = inkOf(lion);
  return {
    defs: (
      <>
        {bodyGrad(id('lion'), lion, 0.1, -0.12, [54, 92])}
        {bodyGrad(id('white'), white, 0.04, -0.1, [26, 70])}
        {bodyGrad(id('wing'), wing, 0.14, -0.1, [14, 64])}
      </>
    ),
    still: floor(72, 91.6, 66, 3.4),
    body: (
      <>
        {/* wings folded up behind: the far one, then the near one, each with a lighter row of coverts */}
        <Path d="M58 62 C52 48 54 33 64 22 C67 20 70 22 69.4 26 C72.4 27 73 30 71.4 33 C74 34.6 74 38 72 40 C73.6 43 72.4 47 70 49 Z" fill={shade(wing, -0.1)} {...inked(ink)} />
        <Path d="M66 62 C64 45 72 29 90 21 C100 17 112 17 119 21 C115 22.6 113 24.4 113 26.4 C117 26.4 119 28.4 119 30.4 C113 30.4 111 32.4 111 34.4 C115 34.4 117 36.4 117 38.4 C111 38.4 107 40.4 105 44.4 C101 48.4 93 56 87 62 Z" fill={url(id('wing'))} {...inked(ink)} />
        <Path d="M68.4 57 C68.4 45 76 33 90 27 C98 24 104 24 108 25 C100 31 92 39 86 49 C82 53 76 57 72 61 Z" fill={shade(wing, 0.2)} {...inked(ink, 0.8)} />
        <Path d="M76 47 C80 43 84 41 88 40 M78 52 C82 49 86 47 90 46" stroke={shade(wing, -0.2)} strokeWidth={0.8} fill="none" strokeLinecap="round" />
        {/* the lion: tail with its tuft, body, haunch and hind paw */}
        <Path d="M122 82 C132 82 138 75 136.4 67" stroke={ink} strokeWidth={4} fill="none" strokeLinecap="round" />
        <Path d="M122 82 C132 82 138 75 136.4 67" stroke={lion} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        <Path d={plume([136.4, 69], [135, 58], 3.4)} fill="#8a5a30" {...inked(ink)} />
        <Path d="M44 92 C40 74 54 60 80 58 C104 56 124 64 128 78 C130 86 126 92 118 92 Z" fill={url(id('lion'))} {...inked(ink)} />
        <Path d="M98 92 C92 82 96 70 108 69 C118 68 126 75 124 84 C123 89 120 92 116 92 Z" fill={url(id('lion'))} {...inked(ink)} />
        {tufts('M84 62 q2 -1.4 4 0 M100 63 q2 -1.4 4 0', shade(lion, -0.2))}
        <Ellipse cx={102} cy={92} rx={7} ry={3} fill={lion} {...inked(ink)} />
        {/* the eagle: feathered legs down to its feet, a ruff, ear-tufts, a white head and a hooked golden beak */}
        <Path d="M12 92 C9 76 16 62 34 60 C50 58 62 64 64 76 C65 82 64 88 62 92 Z" fill={url(id('white'))} {...inked(ink)} />
        <Path d="M24 76 l3 2.4 l3 -2.4 M38 74 l3 2.4 l3 -2.4 M30 84 l3 2.4 l3 -2.4 M46 82 l3 2.4 l3 -2.4" stroke={shade(white, -0.3)} strokeWidth={0.8} fill="none" strokeLinecap="round" />
        <Path d={scallops(36, 54, 23, 18, 10, 170, 8, 2)} fill={url(id('white'))} {...inked(ink)} />
        {['M19 37 C14 31 14 24 16.6 19.4 C21 23.4 24.4 27.6 26.4 32 Z', 'M53 37 C58 31 58 24 55.4 19.4 C51 23.4 47.6 27.6 45.6 32 Z'].map((p) => <Path key={p} d={p} fill="#e6dccb" {...inked(ink)} />)}
        <Path d="M14 52 C12 38 22 28.6 36 28.6 C50 28.6 60 38 58 52 C57 61.4 48 67.6 36 67.6 C24 67.6 15 61.4 14 52 Z" fill={url(id('white'))} {...inked(ink)} />
        {glow(id, 34, 33, 10, 3, 0.6)}
        {sleepy(21.6, 47, 7, ink, 1.3)}
        {sleepy(43.4, 47, 7, ink, 1.3)}
        {blush(21, 55.4, 3, 1.8)}
        {blush(51, 55.4, 3, 1.8)}
        <Path d="M29.6 52 C29.6 48.4 42.4 48.4 42.4 52 C42.4 58 38.6 63 36 66 C33.4 63 29.6 58 29.6 52 Z" fill={gold} {...inked(shade(gold, -0.5))} />
        <Path d="M32.6 52.6 h0.01 M39.4 52.6 h0.01" stroke={shade(gold, -0.55)} strokeWidth={1.2} strokeLinecap="round" />
        {/* yellow eagle's feet, talons curled */}
        {[20, 52].map((x) => (
          <G key={x}>
            <Path d={`M${x - 7.4} 92 C${x - 8.4} 88.6 ${x - 5.4} 86.6 ${x} 86.6 C${x + 5.4} 86.6 ${x + 8.4} 88.6 ${x + 7.4} 92 Z`} fill={gold} {...inked(shade(gold, -0.5))} />
            <Path d={`M${x - 4} 92 l-0.6 1.8 M${x} 92.4 l0 1.8 M${x + 4} 92 l0.6 1.8`} stroke="#3a2a1a" strokeWidth={1.2} strokeLinecap="round" />
          </G>
        ))}
      </>
    ),
  };
}

/** A unicorn lying down, head bowed asleep, a long rainbow mane and tail flowing round it (140 × 104). */
function unicornArt(id: Id): Art {
  const coat = '#f8f5f2';
  const mane = ['#f4a6c8', '#c7a6f0', '#9ccaf2', '#a8e6cf'];
  const strand = '#b48ac8';
  const hoof = '#6a5e74';
  const ink = '#b8a6bc';
  return {
    defs: (
      <>
        {bodyGrad(id('coat'), coat, 0.02, -0.08, [20, 104])}
        <LinearGradient id={id('horn')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#fff8d8" />
          <Stop offset="1" stopColor="#e8c060" />
        </LinearGradient>
        <LinearGradient id={id('mane')} x1="0" y1="0" x2="1" y2="1">
          {mane.map((c, i) => <Stop key={c} offset={i / (mane.length - 1)} stopColor={c} />)}
        </LinearGradient>
      </>
    ),
    still: floor(76, 101, 64, 3.2),
    body: (
      <>
        {/* the tail, sweeping round in front along the floor */}
        <Path d="M124 82 C138 86 140 98 124 100.6 C112 102.6 100 100.4 86 102.6 C90 98.4 100 96 109 96 C119 96 123 92 120 86 Z" fill={url(id('mane'))} {...inked(ink)} />
        <Path d="M128 88 C132 94 126 99 114 99.4 M122 92 C120 96 112 97.6 100 99" stroke={strand} strokeWidth={0.8} fill="none" strokeLinecap="round" opacity={0.7} />
        <Path d="M48 94 C44 78 56 64 80 62 C104 60 124 68 128 82 C130 90 126 96 118 96 Z" fill={url(id('coat'))} {...inked(ink)} />
        <Path d="M96 96 C90 86 94 72 108 70 C120 69 128 78 126 88 C125 93 122 96 118 96 Z" fill={url(id('coat'))} {...inked(ink)} />
        {/* a star and a moon on its flank */}
        <Path d="M106 80 l1 2.4 l2.6 0.2 l-2 1.6 l0.7 2.6 l-2.3 -1.4 l-2.3 1.4 l0.7 -2.6 l-2 -1.6 l2.6 -0.2 Z" fill="#e8c060" />
        <Path d="M114 74 C111.4 74.6 110.6 78 112.4 79.6 C110 79.4 109 76.4 110.6 74.6 C111.6 73.6 113 73.4 114 74 Z" fill="#e8c060" />
        {/* legs: one folded under, one stretched out in front, with dark hooves */}
        <Path d="M64 92 C59 94 59 99.6 63.4 100.8 L78 100.8 C80.4 100.6 80.4 97 78 96.4 Z" fill={coat} {...inked(ink)} />
        <Path d="M77 96.4 C80.6 96.2 82.4 98.6 80.6 100.8 L77 100.8 Z" fill={hoof} {...inked(ink)} />
        <Path d="M90 100 C86 100 85 97 88 96 L96 96 L96 100 Z" fill={hoof} {...inked(ink)} />
        <Path d="M60 88 C52 92.6 42 96 32 97.6 C28 98.4 27.4 102 30.4 102.4 L38 102.4 C46 101.6 55 99 63 95 Z" fill={url(id('coat'))} {...inked(ink)} />
        <Path d="M24 97 C20.6 97.6 20.6 102 23.6 102.4 L29.6 102.4 L29.6 96.6 Z" fill={hoof} {...inked(ink)} />
        {/* neck and bowed head */}
        <Path d="M52 82 C46 68 44 54 48 42 L64 37 C64 49 68 59 78 63 Z" fill={url(id('coat'))} {...inked(ink)} />
        <Path d="M50 27 C50 21 52 16 55 13 C57 17 57.4 23 55.6 29 Z" fill={coat} {...inked(ink)} />
        <Path d="M51.6 25 C51.6 21 52.6 18 54.4 16 C55.4 19 55.4 22 54.6 25 Z" fill="#f6c0d4" />
        <Path d="M56 33 C52 25 44 23 38 26 C32 29 26 37 21 45 C18.4 49 19 53 22.6 54 C26 55 30 53 33 50.6 C38 47 46 43 52 41 Z" fill={url(id('coat'))} {...inked(ink)} />
        <Path d="M21 45 C18.4 49 19 53 22.6 54 C26 55 30 53 31.4 51 C28.6 47 25 45 21 45 Z" fill="#c8bccc" {...inked(ink)} />
        <Path d="M23.4 49.6 h0.01" stroke="#6a5e74" strokeWidth={1.2} strokeLinecap="round" />
        {sleepy(33.6, 36, 6, '#5a4a62', 1.2)}
        <Path d="M34.6 39 l-1.2 1.6 M36.8 39.8 l-0.6 1.8" stroke="#5a4a62" strokeWidth={0.8} strokeLinecap="round" />
        {blush(40, 42, 2.6, 1.6, '#ff9ab8')}
        {/* the horn, from its forehead */}
        <Path d="M41.4 30 L36 6 L49 27 Z" fill={url(id('horn'))} {...inked('#c8a040', 0.8)} />
        <Path d="M40.4 22 L45 20.6 M39 16 L42.6 15 M37.6 11 L40 10.4" stroke="#c8a040" strokeWidth={0.8} strokeLinecap="round" />
        {/* the mane: long and wavy, from its crown down over its shoulder */}
        <Path d="M52 22 C62 21 69 29 67 39 C73 45 77 50 75 58 C81 62 85 69 80 77 C77 71 72 67 66 65 C68 71 66 77 60 79 C60 71 58 65 54 61 C56 53 56 47 52 41 C54 35 54 28 52 22 Z" fill={url(id('mane'))} {...inked(ink)} />
        <Path d="M56 27 C62 33 62 41 60 48 C66 54 70 60 70 68 M60 25 C66 31 67 38 66 44" stroke={strand} strokeWidth={0.8} fill="none" strokeLinecap="round" opacity={0.75} />
        <Path d="M58 34 C61 38 61 42 60 45" stroke="#fff" strokeWidth={1} fill="none" strokeLinecap="round" opacity={0.6} />
        <Path d="M51 21 C45 21 41 25 41 30 C44 27.6 48 27.6 50.6 30 C51 27 51.6 24 51 21 Z" fill={url(id('mane'))} {...inked(ink)} />
      </>
    ),
  };
}

/** A kitsune: a white fox curled asleep facing you, nine tails fanned out behind it (120 × 76). */
function kitsuneArt(id: Id): Art {
  const fur = '#f6f0e6';
  const tip = '#f0a040';
  const red = '#c83a3a';
  const ink = '#b49a84';
  const base: [number, number] = [82, 54];
  const tails = Array.from({ length: 9 }, (_, i) => {
    const a = ((-150 + i * 16) * Math.PI) / 180;
    const L = 46 - Math.abs(i - 4) * 1.4;
    return [base[0] + Math.cos(a) * L, base[1] + Math.sin(a) * L * 0.95] as [number, number];
  });
  return {
    defs: <>{bodyGrad(id('fur'), fur, 0.02, -0.08, [30, 70])}</>,
    still: floor(56, 73, 52, 3),
    body: (
      <>
        {tails.map((t, i) => (
          <G key={i}>
            <Path d={plume(base, t, 6.4, 2.4)} fill={url(id('fur'))} {...inked(ink)} />
            <Path d={plumeTip(base, t, 6.4, 0.7, 2.4)} fill={tip} />
          </G>
        ))}
        <Path d="M28 70 C22 54 34 40 56 38 C76 36 92 46 92 58 C92 66 86 70 80 70 Z" fill={url(id('fur'))} {...inked(ink)} />
        <Path d="M66 70 C62 62 66 52 76 51 C86 50 92 57 90 64 C89 68 86 70 82 70 Z" fill={url(id('fur'))} {...inked(ink)} />
        <Ellipse cx={66} cy={70.4} rx={6} ry={2.6} fill={fur} {...inked(ink)} />
        {leg(23, 58, 70, 4.4, fur, ink)}
        {leg(41, 58, 70.2, 4.4, fur, ink)}
        {/* the head turned toward you: tall ears with red insides, red markings */}
        {['M16 50 C13 40 13 30 16 23 C22 27 27 33 29 40 Z', mirror('M16 50 C13 40 13 30 16 23 C22 27 27 33 29 40 Z')].map((d) => <Path key={d} d={d} fill={fur} {...inked(ink)} />)}
        {['M17.6 43 C16.6 37 16.8 31 18 28 C21 31 23.6 34 25 37.6 Z', mirror('M17.6 43 C16.6 37 16.8 31 18 28 C21 31 23.6 34 25 37.6 Z')].map((d) => <Path key={d} d={d} fill={red} opacity={0.85} />)}
        <Path d="M13 57 C11 45 19 37 32 37 C45 37 53 45 51 57 C50 61 47.6 64 44.6 66 C41 69 36.6 70.4 32 70.4 C27.4 70.4 23 69 19.4 66 C16.4 64 14 61 13 57 Z" fill={url(id('fur'))} {...inked(ink)} />
        <Path d="M32 41 C30.6 43 30.6 45 32 46.4 C33.4 45 33.4 43 32 41 Z" fill={red} />
        <Path d="M17.4 59 l4.6 -1.6 M46.6 59 l-4.6 -1.6" stroke={red} strokeWidth={1.4} strokeLinecap="round" />
        {sleepy(21, 53, 6.4, '#6a4a3a', 1.2)}
        {sleepy(36.6, 53, 6.4, '#6a4a3a', 1.2)}
        {blush(20, 61, 2.6, 1.6)}
        {blush(44, 61, 2.6, 1.6)}
        {snout(32, 59.6, 1, '#3a2a24', '#8a6a5a')}
        {paw(23, 70, 5.4, 2.8, fur, ink)}
        {paw(41, 70.2, 5.4, 2.8, fur, ink)}
      </>
    ),
  };
}

/** A phoenix asleep on its stand, wings of flame held up, tail-plumes trailing down (110 × 150). */
function phoenixArt(id: Id): Art & { flames: [number, number, number][] } {
  const barY = 94, cx = 55;
  const red = '#e8481c';
  const ink = '#9a2a0e';
  const wing = (side: 1 | -1) => {
    const x = (v: number) => cx + side * (cx - v);
    const rows: [string, [number, number], [number, number][], number][] = [
      [red, [46, 60], [[4, 30], [8, 17], [16, 8], [27, 5]], 5.4],
      ['#ff8a1e', [47, 61], [[13, 38], [17, 26], [24, 17], [33, 14]], 5],
      ['#ffc93a', [48, 62], [[24, 47], [27, 37], [32, 29], [39, 26]], 4.4],
    ];
    return rows.map(([c, [rx, ry], tips, w]) =>
      tips.map(([tx, ty], i) => <Path key={`${side}${c}${i}`} d={plume([x(rx), ry], [x(tx), ty], w, side * -1.6)} fill={c} {...inked(ink, 0.9)} />)
    );
  };
  const tail: [number, number][] = [[32, 142], [44, 148], [58, 149], [72, 145]];
  return {
    defs: (
      <>
        <LinearGradient id={id('plume')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ff5a1f" />
          <Stop offset="0.6" stopColor="#ffa02a" />
          <Stop offset="1" stopColor="#ffd860" />
        </LinearGradient>
        {bodyGrad(id('body'), red, 0.14, -0.1, [26, 96])}
        <RadialGradient id={id('halo')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#ffb040" stopOpacity={0.4} />
          <Stop offset="1" stopColor="#ffb040" stopOpacity={0} />
        </RadialGradient>
      </>
    ),
    still: (
      <>
        <Circle cx={cx} cy={50} r={52} fill={url(id('halo'))} />
        {perch(110, 150, barY, '#d8aa4a')}
      </>
    ),
    body: (
      <>
        {tail.map((t, i) => <Path key={i} d={plume([cx + (i - 1.5) * 2, 88], t, 5.4, (i - 1.5) * 2)} fill={url(id('plume'))} {...inked(ink, 0.9)} />)}
        {wing(-1)}
        {wing(1)}
        <Path d="M42 70 C40 58 46 49 55 49 C64 49 70 58 68 70 C67 84 62 94 55 96 C48 94 43 84 42 70 Z" fill={url(id('body'))} {...inked(ink)} />
        <Path d="M48 66 C48 58 51.6 55 55 55 C58.4 55 62 58 62 66 C62 78 58 87 55 89 C52 87 48 78 48 66 Z" fill="#ffc93a" {...inked(ink, 0.8)} />
        <Path d="M51.6 66 l3.4 2 l3.4 -2 M51.6 73 l3.4 2 l3.4 -2 M52.6 80 l2.4 1.6 l2.4 -1.6" stroke="#f08a1e" strokeWidth={0.8} fill="none" strokeLinecap="round" />
        {/* a crest of flame-feathers, then the head facing you */}
        <Path d={plume([52, 31], [44, 10], 4)} fill="#ff8a1e" {...inked(ink, 0.9)} />
        <Path d={plume([56, 30], [58, 6], 4.4)} fill="#ffc93a" {...inked(ink, 0.9)} />
        <Path d={plume([58, 31], [70, 14], 4)} fill="#ff8a1e" {...inked(ink, 0.9)} />
        <Path d="M42 41 C42 33 48 28 55 28 C62 28 68 33 68 41 C68 49 62 54 55 54 C48 54 42 49 42 41 Z" fill={url(id('body'))} {...inked(ink)} />
        <Path d="M45 46 C47 52 52 54.6 55 54.6 C58 54.6 63 52 65 46 C62 48 58 48.6 55 47.6 C52 48.6 48 48 45 46 Z" fill="#ffc93a" />
        {sleepy(44.6, 38.6, 5.6, '#5a1a0a')}
        {sleepy(59.8, 38.6, 5.6, '#5a1a0a')}
        {blush(46, 44.4, 2.4, 1.4, '#ffd040')}
        {blush(64, 44.4, 2.4, 1.4, '#ffd040')}
        <Path d="M52 42 C52 40 58 40 58 42 C58 45 56 47 55 48.4 C54 47 52 45 52 42 Z" fill="#f4bc38" {...inked('#8a5a10', 0.8)} />
        {[-5, 3].map((dx) => <Path key={dx} d={`M${cx + dx} ${barY - 2} q1.4 4.4 3.6 0.6`} stroke="#8a5a2a" strokeWidth={2} fill="none" strokeLinecap="round" />)}
      </>
    ),
    // flames flickering at the tips of its tail-plumes and crest: [x, y, size]
    flames: [
      [44, 148, 8],
      [58, 149, 8],
      [32, 142, 7],
      [72, 145, 7],
      [58, 6, 7],
    ],
  };
}

// ---- sizes and drawing ---------------------------------------------------------------------------

const CAT_BOX = { w: 74, h: 48 };

export const PET_SIZE: Record<PetKind, { w: number; h: number }> = {
  ...(Object.fromEntries(Object.keys(CATS).map((k) => [k, CAT_BOX])) as Record<CatKind, { w: number; h: number }>),
  ...(Object.fromEntries(Object.entries(DOGS).map(([k, b]) => [k, { w: b.w, h: b.h }])) as Record<DogKind, { w: number; h: number }>),
  bunny: { w: 58, h: 46 },
  parrot: { w: 62, h: 150 },
  goldfish: { w: 66, h: 66 },
  tortoise: { w: 76, h: 46 },
  hedgehog: { w: 56, h: 42 },
  dragon_emerald: { w: 150, h: 86 },
  dragon_ruby: { w: 150, h: 86 },
  dragon_midnight: { w: 150, h: 86 },
  phoenix: { w: 110, h: 150 },
  griffin: { w: 140, h: 96 },
  unicorn: { w: 140, h: 104 },
  kitsune: { w: 120, h: 76 },
};

export const isPetKind = (k: RoomItemKind): k is PetKind => k in PET_SIZE;

/** Something that breathes: a still part (its shadow, a perch), a body that rises and falls, and anything moving over it. */
function Breathing({ w, h, scale, ms = 3800, amount = 0.045, art, over, footY = h, attached }: { w: number; h: number; scale: number; ms?: number; amount?: number; art: Art; over?: ReactNode; footY?: number; attached?: ReactNode }) {
  const t = useLoop(ms);
  const box = { position: 'absolute' as const, left: 0, top: 0, width: w * scale, height: h * scale };
  return (
    <>
      <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={[box, { overflow: 'visible' }]}>
        {art.defs && <Defs>{art.defs}</Defs>}
        {art.still}
      </Svg>
      <Animated.View style={[box, { transformOrigin: `50% ${(footY / h) * 100}%`, transform: [{ scaleY: t.interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 1 + amount, 1] }) }] }]}>
        <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
          {art.defs && <Defs>{art.defs}</Defs>}
          {art.body}
        </Svg>
        {/* things that grow from the body, like flames on its feathers, rise and fall with it */}
        {attached}
      </Animated.View>
      {over}
    </>
  );
}

/** Little stars that twinkle in turn, round a unicorn's horn. */
function Sparkles({ spots, scale, color = '#fff6c8' }: { spots: [number, number][]; scale: number; color?: string }) {
  const t = useLoop(2400);
  return (
    <>
      {spots.map(([x, y], i) => {
        const p = Animated.modulo(Animated.add(t, i / spots.length), 1);
        const s = 7 * scale;
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: x * scale - s / 2,
              top: y * scale - s / 2,
              width: s,
              height: s,
              opacity: p.interpolate({ inputRange: [0, 0.2, 0.4, 1], outputRange: [0, 1, 0, 0] }),
              transform: [{ scale: p.interpolate({ inputRange: [0, 0.2, 0.4, 1], outputRange: [0.3, 1, 0.3, 0.3] }) }],
            }}>
            <Svg width={s} height={s} viewBox="0 0 10 10">
              <Path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" fill={color} />
            </Svg>
          </Animated.View>
        );
      })}
    </>
  );
}

/** Blue fox-fire bobbing beside a kitsune. */
function FoxFire({ spots, scale }: { spots: [number, number][]; scale: number }) {
  const t = useLoop(4000);
  return (
    <>
      {spots.map(([x, y], i) => {
        const p = Animated.modulo(Animated.add(t, i * 0.37), 1);
        const s = 12 * scale;
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: x * scale - s / 2,
              top: y * scale - s / 2,
              width: s,
              height: s,
              opacity: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.55, 0.95, 0.55] }),
              transform: [{ translateY: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -6 * scale, 0] }) }],
            }}>
            <Svg width={s} height={s} viewBox="0 0 12 12">
              <Circle cx={6} cy={7} r={5.5} fill="#7ad0ff" opacity={0.35} />
              <Path d="M6 1 Q 9.5 5 8.6 8 Q 7.5 10.6 6 10.6 Q 4.5 10.6 3.4 8 Q 2.5 5 6 1 Z" fill="#8ae0ff" />
              <Path d="M6 4.5 Q 7.6 7 7 8.6 Q 6 9.8 5 8.6 Q 4.4 7 6 4.5 Z" fill="#e8fbff" />
            </Svg>
          </Animated.View>
        );
      })}
    </>
  );
}

/** A goldfish going round its bowl. */
function Goldfish({ w, h, scale }: { w: number; h: number; scale: number }) {
  const t = useLoop(7000);
  // and it breathes as it swims: its body swelling a touch with each gulp
  const breath = useLoop(1600);
  const uid = useId().replace(/:/g, '');
  const fw = 16;
  return (
    <>
      <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <RadialGradient id={`water${uid}`} cx="40%" cy="35%" r="70%">
            <Stop offset="0" stopColor="#d8f2ff" stopOpacity={0.55} />
            <Stop offset="1" stopColor="#5aa8d8" stopOpacity={0.55} />
          </RadialGradient>
        </Defs>
        {shadow(w / 2, h - 2, w * 0.36, 3.2)}
        <Circle cx={w / 2} cy={h * 0.54} r={w * 0.44} fill={`url(#water${uid})`} />
        <Path d={`M${w * 0.18} ${h * 0.86} Q ${w / 2} ${h * 0.96} ${w * 0.82} ${h * 0.86} L${w * 0.78} ${h * 0.92} Q ${w / 2} ${h} ${w * 0.22} ${h * 0.92} Z`} fill="#c8a878" />
        {[0.3, 0.42, 0.6, 0.7].map((f, i) => <Circle key={f} cx={w * f} cy={h * 0.9} r={1.8} fill={['#e0c8a0', '#a08060', '#f0e0c0', '#8a7058'][i]} />)}
        <Path d={`M${w * 0.66} ${h * 0.9} Q ${w * 0.6} ${h * 0.7} ${w * 0.68} ${h * 0.56} M${w * 0.68} ${h * 0.9} Q ${w * 0.74} ${h * 0.72} ${w * 0.7} ${h * 0.62}`} stroke="#4a9a4a" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      </Svg>
      <Animated.View
        style={{
          position: 'absolute',
          left: (w / 2 - fw / 2) * scale,
          top: h * 0.46 * scale,
          width: fw * scale,
          height: 10 * scale,
          transform: [
            { translateX: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-11 * scale, 11 * scale, -11 * scale] }) },
            { translateY: t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, -3 * scale, 0, 3 * scale, 0] }) },
            // it turns round at each side of the bowl
            { scaleX: t.interpolate({ inputRange: [0, 0.48, 0.52, 0.96, 1], outputRange: [-1, -1, 1, 1, -1] }) },
          ],
        }}>
        <Animated.View style={{ transform: [{ scaleY: breath.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.08, 1] }) }, { scaleX: breath.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0.97, 1] }) }] }}>
        <Svg width={fw * scale} height={10 * scale} viewBox={`0 0 ${fw} 10`}>
          <Path d="M10 5 C11.6 3 14 1.2 16 1.4 C15 3.4 15 6.6 16 8.6 C14 8.8 11.6 7 10 5 Z" fill="#ff8a2a" />
          <Path d="M1 5 C1 2.6 4 1.4 7 1.4 C9.6 1.4 11.6 3.2 11.6 5 C11.6 6.8 9.6 8.6 7 8.6 C4 8.6 1 7.4 1 5 Z" fill="#ff7a1a" />
          <Path d="M5 1.8 C6.4 0 8.6 0 9.6 1.8 Z M6 8.2 C7 9.8 8.6 9.8 9.4 8.2 Z" fill="#ff9a3a" />
          <Circle cx={3.4} cy={4.4} r={0.9} fill="#1a1010" />
        </Svg>
        </Animated.View>
      </Animated.View>
      <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        {/* the glass, in front of the fish */}
        <Circle cx={w / 2} cy={h * 0.54} r={w * 0.44} fill="none" stroke="#e8f4fa" strokeWidth={1.4} opacity={0.8} />
        <Path d={`M${w * 0.22} ${h * 0.38} Q ${w * 0.26} ${h * 0.24} ${w * 0.38} ${h * 0.2}`} stroke="#fff" strokeWidth={2.4} opacity={0.6} fill="none" strokeLinecap="round" />
        <Ellipse cx={w / 2} cy={h * 0.15} rx={w * 0.24} ry={3} fill="none" stroke="#e8f4fa" strokeWidth={1.6} opacity={0.9} />
        <Line x1={w * 0.2} y1={h * 0.3} x2={w * 0.8} y2={h * 0.3} stroke="#d8f2ff" strokeWidth={1} opacity={0.7} />
      </Svg>
    </>
  );
}

function PhoenixFlames({ flames, scale }: { flames: [number, number, number][]; scale: number }) {
  const clock = useLoop();
  return (
    <>
      {flames.map(([x, y, s], i) => (
        <LiveFlame key={i} x={x * scale} y={y * scale} size={s * scale} clock={clock} speed={[19, 22, 20, 23][i % 4]} phase={i * 0.27} halo={false} />
      ))}
    </>
  );
}

/** One of the pets or magical creatures, alive. */
export function Pet({ kind, scale }: { kind: PetKind; scale: number }) {
  const uid = useId().replace(/:/g, '');
  const id: Id = (n) => `${n}${uid}`;
  const { w, h } = PET_SIZE[kind];
  // a bird on a stand breathes from its feet on the bar, so it never lifts off it
  const breathe = (art: Art, ms: number, amount?: number, over?: ReactNode, footY?: number, attached?: ReactNode) => (
    <Breathing w={w} h={h} scale={scale} ms={ms} amount={amount} art={{ ...art, defs: <>{art.defs}{shadeDefs(id)}</> }} over={over} footY={footY} attached={attached} />
  );
  if (kind in CATS) return breathe(catArt(CATS[kind as CatKind], id), 3600);
  if (kind in DOGS) return breathe(dogArt(DOGS[kind as DogKind], id), 4200);
  if (kind in DRAGONS) return breathe(dragonArt(kind as DragonKind, id), 5200, 0.04);
  switch (kind) {
    case 'bunny':
      return breathe(bunnyArt(id), 2400, 0.04);
    case 'tortoise':
      return breathe(tortoiseArt(id), 6000, 0.025);
    case 'hedgehog':
      return breathe(hedgehogArt(id), 3000, 0.05);
    case 'parrot':
      return breathe(parrotArt(id), 3000, 0.035, undefined, 72);
    case 'goldfish':
      return <Goldfish w={w} h={h} scale={scale} />;
    case 'griffin':
      return breathe(griffinArt(id), 4800, 0.03);
    case 'unicorn':
      return breathe(unicornArt(id), 4600, 0.03, <Sparkles scale={scale} spots={[[24, 14], [28, 2], [60, 8], [70, 18], [14, 26]]} />);
    case 'kitsune':
      return breathe(kitsuneArt(id), 4000, 0.04, <FoxFire scale={scale} spots={[[8, 30], [112, 62]]} />);
    case 'phoenix': {
      const { flames, ...art } = phoenixArt(id);
      return breathe(art, 3200, 0.035, undefined, 94, <PhoenixFlames flames={flames} scale={scale} />);
    }
  }
  return null;
}
