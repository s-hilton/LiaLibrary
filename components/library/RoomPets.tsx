// Pets and magical creatures for the podium room: cats in many coats, dogs of many breeds, a bunny,
// a parrot, a goldfish, a tortoise and a hedgehog, and dragons, a phoenix, a griffin, a unicorn and a
// nine-tailed fox. Each is drawn in its own unit box (PET_SIZE), facing left (an item can be flipped),
// as one connected animal: head on neck, legs under body, ears and horns growing from the head and
// tails from the rump, shaded from a lit back to a darker belly. They breathe, flicker, swim or
// sparkle on looping clocks.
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

/** Rows of overlapping little arcs: scales (or, smaller and softer, feathers). */
function scaleRows([x0, y0, x1, y1]: [number, number, number, number], step: number, h = step * 0.55) {
  let d = '';
  for (let row = 0, y = y0; y < y1; row++, y += step * 0.7) {
    for (let x = x0 - (row % 2 ? step / 2 : 0); x < x1; x += step) d += `M${r1(x)} ${r1(y)}q${r1(step / 2)} ${r1(h)} ${r1(step)} 0`;
  }
  return d;
}

/** Shared soft shading: a shadow where one part tucks under another, and light along a back. */
function shadeDefs(id: Id) {
  return (
    <>
      <RadialGradient id={id('ao')} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor="#000" stopOpacity={0.42} />
        <Stop offset="1" stopColor="#000" stopOpacity={0} />
      </RadialGradient>
      <RadialGradient id={id('glow')} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor="#fff" stopOpacity={0.55} />
        <Stop offset="1" stopColor="#fff" stopOpacity={0} />
      </RadialGradient>
    </>
  );
}
const ao = (id: Id, cx: number, cy: number, rx: number, ry: number, o = 1) => <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={url(id('ao'))} opacity={o} />;
const glow = (id: Id, cx: number, cy: number, rx: number, ry: number, o = 1) => <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={url(id('glow'))} opacity={o} />;
/** Where an animal's body meets the floor: a tight, dark line of shadow inside the softer one. */
const contact = (cx: number, cy: number, rx: number) => <Ellipse cx={cx} cy={cy} rx={rx} ry={1.3} fill="#000" opacity={0.32} />;
/** A sleeping eye: the lid closed in a soft crescent, thicker in the middle, its outer corner a little lifted. */
const lid = (x: number, y: number, w: number, color: string, outer: 'left' | 'right' = 'right') => {
  const lift = w * 0.12;
  const [y0, y1] = outer === 'right' ? [y, y - lift] : [y - lift, y];
  return <Path d={`M${x} ${y0} Q${x + w / 2} ${y + w * 0.42} ${x + w} ${y1} Q${x + w / 2} ${y + w * 0.2} ${x} ${y0} Z`} fill={color} stroke={color} strokeWidth={w * 0.05} strokeLinejoin="round" />;
};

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

/** A point on a cubic Bézier curve. */
function bez(p: [number, number][], t: number): [number, number] {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]];
}

// ---- cats (74 × 40): curled up asleep, head tucked on its paws, tail wrapped round the front ------

type CatCoat = {
  fur: string;
  points?: string;
  stripes?: string;
  patches?: { color: string; cx: number; cy: number; rx: number; ry: number }[];
  /** Muzzle, chest and paws, when they're paler. */
  bib?: string;
  paws?: string;
  lids: string;
  nose: string;
  dark?: boolean;
};

const CATS: Record<CatKind, CatCoat> = {
  cat: { fur: '#3a3330', lids: '#c9b88a', nose: '#6a4a4a', dark: true },
  cat_tuxedo: { fur: '#242022', bib: '#f6f2ea', paws: '#f6f2ea', lids: '#a89a8a', nose: '#d98a8a', dark: true },
  cat_ginger: { fur: '#d9843a', stripes: '#a95a1c', bib: '#f6dcb4', lids: '#6a3a14', nose: '#d97a6a' },
  cat_white: { fur: '#f3eee6', lids: '#8a7a70', nose: '#e8a0a0' },
  cat_grey: { fur: '#868c96', lids: '#3e4248', nose: '#7a6a70' },
  cat_tabby: { fur: '#8f6e4c', stripes: '#4e3a28', bib: '#d6c2a2', lids: '#3a2a1a', nose: '#b06a5a' },
  cat_calico: {
    fur: '#f6f0e6',
    patches: [
      { color: '#d9843a', cx: 50, cy: 12, rx: 11, ry: 7 },
      { color: '#2e2826', cx: 66, cy: 24, rx: 7, ry: 9 },
      { color: '#2e2826', cx: 36, cy: 16, rx: 6, ry: 5 },
      { color: '#d9843a', cx: 23, cy: 19, rx: 6, ry: 4.5 },
    ],
    lids: '#6a5a50',
    nose: '#e8a0a0',
  },
  cat_siamese: { fur: '#efe2c8', points: '#4a3428', lids: '#c9b88a', nose: '#5a3a30' },
};

// one soft curve from the shoulders over the back to the hip; a broad head with cheek tufts and a rounded muzzle
const CAT_BODY = 'M18 38 L61 38 C69.6 38 73.4 32.4 72.6 25.6 C71.8 17.6 64.6 11 55 10.2 C46 9.4 36 10.4 29.4 14.6 C23 18.8 19 27 18 38 Z';
const CAT_HEAD = 'M6.6 29.4 C5.8 25 7.6 20.6 11.6 18.4 C14.6 16.8 19.6 16.6 23 18 C26.6 19.6 28.6 23 28.4 27 C28.3 29 27.6 30.8 26.6 32.2 L27.8 33.8 L25.4 33.6 C23.6 35.2 20.6 36.2 17.4 36.2 C14.6 36.2 12.6 35.6 11 34.4 C9.4 34.6 8 34 7.4 32.8 C6.8 31.8 6.6 30.6 6.6 29.4 Z';
const CAT_TAIL = 'M68 29 C75 35 71 40.5 58 40.5 L30 40.5 C25 40.5 22 39.6 22 38.2 C22 37 25 36.7 30 36.8 L56 37 C64 37 67 34.5 65.5 30.5 Z';

function catArt(c: CatCoat, id: Id): Art {
  const ends = c.points ?? c.fur;
  const paws = c.paws ?? c.points ?? c.fur;
  return {
    defs: (
      <>
        {bodyGrad(id('fur'), c.fur, 0.16, -0.2, [9, 41])}
        {bodyGrad(id('tail'), ends, 0.1, -0.2, [28, 41])}
        <ClipPath id={id('body')}><Path d={CAT_BODY} /></ClipPath>
        <ClipPath id={id('head')}><Path d={CAT_HEAD} /></ClipPath>
        <ClipPath id={id('tailc')}><Path d={CAT_TAIL} /></ClipPath>
        {c.points && (
          <RadialGradient id={id('mask')} cx="35%" cy="65%" r="55%">
            <Stop offset="0" stopColor={c.points} stopOpacity={1} />
            <Stop offset="0.55" stopColor={c.points} stopOpacity={0.9} />
            <Stop offset="1" stopColor={c.points} stopOpacity={0} />
          </RadialGradient>
        )}
      </>
    ),
    still: <>{shadow(40, 38.5, 35, 3)}{contact(42, 39.6, 28)}</>,
    body: (
      <>
        <Path d={CAT_BODY} fill={url(id('fur'))} />
        <G clipPath={url(id('body'))}>
          {c.patches?.slice(0, 3).map((p, i) => <Path key={i} d={blob(p.cx, p.cy, p.rx, p.ry, 11 + i)} fill={p.color} />)}
          {c.stripes && [34, 41, 48, 55, 62].map((x) => <Path key={x} d={`M${x} 8 q 3.5 7 0.5 13`} stroke={c.stripes} strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.75} />)}
          {/* the curve of its hind leg, and the shadow its head casts */}
          <Path d="M63 38 C55 34 55 22 65 19" stroke={shade(c.fur, c.dark ? 0.3 : -0.35)} strokeWidth={0.9} fill="none" opacity={0.6} />
          {ao(id, 64, 30, 6, 9, 0.5)}
          <Path d="M35 11.6 C38.4 16 39.4 22 38.4 28" stroke={shade(c.fur, c.dark ? 0.3 : -0.35)} strokeWidth={0.6} fill="none" opacity={0.45} />
          {ao(id, 40, 22, 3, 9, 0.35)}
          {ao(id, 26, 30, 9, 9)}
          {glow(id, 47, 11, 20, 3.6, 0.7)}
        </G>
        {/* tail wrapped round the front, to just under its chin */}
        <Path d={CAT_TAIL} fill={url(id('tail'))} />
        {c.stripes && [36, 44, 52].map((x) => <Path key={x} d={`M${x} 36.9 l -1 3.6`} stroke={c.stripes} strokeWidth={1.6} opacity={0.8} />)}
        {c.patches && <Path d="M30 40.5 C25 40.5 22 39.6 22 38.2 C22 37 25 36.7 30 36.8 Z" fill={c.patches[0].color} />}
        {/* chest and front paws, under the head */}
        {c.bib && <Ellipse cx={25} cy={35.5} rx={5} ry={3} fill={c.bib} />}
        <Path d="M8.4 38.4 C8 36.4 10 35 13 35 L19 35.2 C19.8 36.8 19.4 39.4 17.6 39.8 L10 39.8 C9 39.8 8.5 39.2 8.4 38.4 Z" fill={paws} />
        <Path d="M17.4 39.2 C17.2 37.6 18.8 36.6 21.4 36.6 L26 36.8 C26.6 38.2 26.2 40.2 24.6 40.4 L18.6 40.4 C17.8 40.4 17.4 39.9 17.4 39.2 Z" fill={shade(paws, -0.06)} />
        <Path d="M9.8 38.2 l0.2 1.6 M11.8 38.4 l0.2 1.4 M13.8 38.4 l0.1 1.4" stroke={shade(paws, c.dark && !c.paws ? 0.35 : -0.35)} strokeWidth={0.5} />
        {/* ears, set into the head */}
        <Path d="M8.6 23.6 C7.6 19.6 7.2 15.6 7.8 11.8 C10.8 13.2 13.6 15.6 15.6 18.4 Z" fill={c.points ?? c.fur} />
        <Path d="M19 17.6 C21 14.4 23.4 11.6 26.2 10.2 C27 14 27.2 18 26.8 21.8 Z" fill={shade(c.points ?? c.fur, -0.08)} />
        <Path d="M9.7 21.4 C9.1 18.6 8.9 16 9.2 14.2 C11 15.2 12.6 16.6 13.8 18.4 Z" fill="#e6a3a0" opacity={0.75} />
        <Path d="M20.6 17.8 C22 15.6 23.6 13.6 25.2 12.4 C25.6 15.2 25.6 17.8 25.4 20.4 Z" fill="#e6a3a0" opacity={0.65} />
        <Path d={CAT_HEAD} fill={url(id('fur'))} />
        <G clipPath={url(id('head'))}>
          {c.patches?.slice(3, 4).map((p, i) => <Path key={i} d={blob(p.cx, p.cy, p.rx, p.ry, 21 + i)} fill={p.color} />)}
          {c.points && <Ellipse cx={13} cy={29} rx={9} ry={8} fill={url(id('mask'))} />}
          {c.stripes && <Path d="M15 18.2 l0.3 3.4 M18 17.6 l0 3.8 M21 18.4 l-0.3 3.4" stroke={c.stripes} strokeWidth={1.2} strokeLinecap="round" />}
          <Ellipse cx={12.5} cy={31.4} rx={5.5} ry={3.6} fill={c.bib ?? shade(c.fur, 0.3)} opacity={c.bib ? 1 : 0.35} />
          {glow(id, 19, 20.6, 7, 3, 0.6)}
          {ao(id, 17, 37, 10, 3, 0.35)}
        </G>
        {lid(8.4, 25.8, 3.8, c.lids, 'left')}
        {lid(15, 25.6, 3.8, c.lids)}
        <Path d="M9.6 21 l1 -3 M10.8 21.4 l0.8 -2.6 M21.6 18.6 l1.4 -2.6 M22.6 19.6 l1.4 -2.4" stroke="#fff" strokeWidth={0.35} opacity={0.6} />
        <Ellipse cx={11.3} cy={31.4} rx={2.2} ry={1.6} fill={c.bib ?? shade(c.fur, 0.2)} opacity={c.bib ? 1 : 0.55} />
        <Ellipse cx={14.5} cy={31.4} rx={2.2} ry={1.6} fill={c.bib ?? shade(c.fur, 0.2)} opacity={c.bib ? 1 : 0.55} />
        <Path d="M11 33.2 C11.8 34.4 14 34.4 14.8 33.2" stroke={shade(c.fur, c.dark ? 0.3 : -0.3)} strokeWidth={0.4} fill="none" opacity={0.7} />
        <Path d="M11.8 29.4 C11.8 28.8 14 28.8 14 29.4 C14 30 13.4 30.6 12.9 30.8 C12.4 30.6 11.8 30 11.8 29.4 Z" fill={c.nose} />
        <Path d="M12.9 30.8 q-0.5 1.2 -1.6 1.2 M12.9 30.8 q0.5 1.2 1.6 1.2" stroke={c.dark && !c.bib ? '#8a7a70' : shade(c.fur, -0.45)} strokeWidth={0.45} fill="none" />
        <Path d="M10 31 l-7 -1.4 M10 31.8 l-7 0.4 M15.8 31 l6 -1 M15.8 31.8 l6 0.2" stroke={c.dark ? '#bdb2a4' : '#ffffff'} strokeWidth={0.35} opacity={0.7} />
      </>
    ),
  };
}

// ---- dogs: lying down asleep, head on outstretched front legs (drawn on a 100 × 50 dog and fitted
// to each breed's box, which stretches a dachshund long and squashes a pug short) -------------------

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
  saddle?: string;
  spots?: string;
  /** A husky's pale face under a darker cap. */
  face?: string;
  fluffy?: boolean;
  snout?: number;
  lids?: string;
};

const DOGS: Record<DogKind, Breed> = {
  dog: { w: 96, h: 48, fur: '#b5824e', muzzle: '#c99a68', ear: '#7a5230', ears: 'floppy', tail: 'wrap' },
  dog_golden: { w: 104, h: 52, fur: '#d9a457', muzzle: '#e6b874', ear: '#c48a3e', ears: 'floppy', tail: 'feather', chest: '#ecc88a' },
  dog_black_lab: { w: 104, h: 52, fur: '#2a2624', ear: '#1d1a18', ears: 'floppy', tail: 'whip', lids: '#8a7a6a' },
  dog_dachshund: { w: 112, h: 38, fur: '#7a3f1d', muzzle: '#8a4a24', ear: '#5a2c12', ears: 'long', tail: 'whip' },
  dog_corgi: { w: 92, h: 46, fur: '#d98a3d', muzzle: '#fbf1e2', chest: '#fbf1e2', paws: '#fbf1e2', ear: '#d98a3d', ears: 'pointy', tail: 'stub' },
  dog_dalmatian: { w: 104, h: 50, fur: '#f6f3ee', ear: '#2a2624', ears: 'floppy', tail: 'whip', spots: '#2a2624' },
  dog_pug: { w: 74, h: 44, fur: '#d8c09a', muzzle: '#3a302a', ear: '#3a302a', ears: 'fold', tail: 'curl', snout: 0.45, lids: '#a8988a' },
  dog_poodle: { w: 86, h: 54, fur: '#f1e8de', ear: '#e9ddd0', ears: 'long', tail: 'pompom', fluffy: true },
  dog_husky: { w: 104, h: 52, fur: '#6f7780', muzzle: '#f2f2f0', face: '#f2f2f0', chest: '#f2f2f0', paws: '#f2f2f0', ear: '#5a616a', ears: 'pointy', tail: 'plume' },
  dog_beagle: { w: 92, h: 46, fur: '#c88a48', muzzle: '#fbf5ea', chest: '#fbf5ea', paws: '#fbf5ea', ear: '#9a5e28', ears: 'long', tail: 'whip', saddle: '#2c2420' },
};

// withers, one easy line along the back, then the round of the hips; a skull with a forehead
const DOG_BODY = 'M28 31 C29 22.6 35 16.8 45 15.8 C57 14.6 71 14.4 81.6 16.2 C90 17.6 95.6 24 96 32 C96.4 40.4 91.6 47 84 47 L36 47 C30 47 27.2 41 28 31 Z';
// a little larger than life, the way a picture book draws a dog's head, swelling from where it meets the neck
const HEAD_T = 'translate(27 40) scale(1.12) translate(-27 -40)';
const DOG_HEAD = 'M15 28 C15 22 19.6 18.4 25.6 18.4 C31.6 18.4 35.8 22.6 35.6 28.6 C35.4 34.6 31 39.6 24.6 39.8 C20 39.8 16.4 37.4 15.4 33.6 C15 32 15 30 15 28 Z';
// the thigh down to the hock, which rests on the floor
const DOG_HAUNCH = 'M70 47 C66 41 66.4 32 72 28.4 C78 24.6 87 25.6 91 31 C94 35.4 93.4 41 90.4 44 L93 46.6 C93.6 47.6 92.6 48.4 91 48.4 L80 48.4 C76 48.4 72 48 70 47 Z';
const DOG_NECK = 'M46 20 C35 19 26.5 23 24 31 L30 44.4 L48 41 Z';
const DOG_LEG = 'M47 39 C47.6 44 45.6 47.6 42 49 L22 49 L22.4 45 L33 44.6 C37.6 44.2 41 42 43 38.4 Z';
const DOG_FAR_LEG = 'M41 37 C41.6 42 39.6 45.6 36 47 L16 47 L16.4 43 L27 42.6 C31.6 42.2 35 40 37 36.4 Z';
const DOG_SPOTS: [number, number, number][] = [
  [46, 22, 2.2], [56, 18, 1.8], [64, 27, 2.4], [52, 34, 1.6], [76, 22, 2], [84, 32, 2.2], [72, 38, 1.8], [40, 32, 1.6], [90, 40, 1.6], [62, 42, 1.4],
];

function dogArt(b: Breed, id: Id): Art {
  const paws = b.paws ?? b.fur;
  const muzzle = b.muzzle ?? b.fur;
  const k = b.snout ?? 1;
  // the muzzle and nose, pulled in toward the face for a short-nosed breed
  const sx = (x: number) => 17 - (17 - x) * k;
  // down from the forehead (the stop), along the bridge of the nose, round the lips to the jaw
  const MUZZLE = `M18.6 24.2 C17.6 25.6 16.8 26.6 15.6 27.2 C${sx(11)} 27.6 ${sx(6.4)} 29 ${sx(4)} 31.6 C${sx(2.6)} 33.4 ${sx(2.8)} 36.6 ${sx(5.4)} 38 C${sx(8)} 39.4 ${sx(13)} 39.8 20 39.8 C22.6 36 22.4 28.6 18.6 24.2 Z`;
  const fluff = b.fluffy ? b.fur : null;
  const coat = url(id('fur'));
  let back: ReactNode = null;
  let front: ReactNode = null;
  switch (b.tail) {
    case 'wrap':
      front = <Path d="M92 37 C101 43 98 49.4 82 49.4 L60 49.4 C57 49.4 57 46.6 60 46.6 L80 46.6 C90 46.6 92 43 89 39 Z" fill={coat} />;
      break;
    case 'feather':
      front = (
        <G>
          <Path d="M92 34 C101 38 101 48.5 88 49.2 L68 49.4 C66 47 70 45.5 76 45 C84 44.5 89 42 90 38 Z" fill={coat} />
          <Path d="M90 44 C86 47 80 48 72 48.4 M94 42 C91 46.5 86 48 80 48.8" stroke={shade(b.fur, 0.2)} strokeWidth={0.7} fill="none" opacity={0.5} />
        </G>
      );
      break;
    case 'whip':
      front = (
        <G>
          <Path d="M93 37 C100 41 100 48 90 48.8 L76 49.2 C74.5 49.2 74.5 47.6 76 47.6 L89 47.2 C96 46.4 95 42 91 39.5 Z" fill={coat} />
          {b.saddle && <Ellipse cx={76.5} cy={48.4} rx={2.2} ry={1} fill={b.chest} />}
        </G>
      );
      break;
    case 'stub':
      back = <Ellipse cx={94.5} cy={29} rx={3.4} ry={3.2} fill={b.fur} />;
      break;
    case 'curl':
      front = <Path d="M88 21 C86 15 94 12.5 96.5 17 C98.5 21 95 24 92 22.5" stroke={shade(b.fur, -0.05)} strokeWidth={3.6} fill="none" strokeLinecap="round" />;
      break;
    case 'plume':
      front = (
        <G>
          <Path d="M91 28 C103 30 103 47 88 49.2 L70 49.4 C68 47 72 45.4 78 45 C86 44 90 40 90 34 Z" fill={coat} />
          <Path d="M96 40 C94 45.5 88 47.6 76 48.4" stroke={b.chest} strokeWidth={1.4} opacity={0.85} strokeLinecap="round" fill="none" />
        </G>
      );
      break;
    case 'pompom':
      back = (
        <G>
          <Path d="M92 28 L97.5 19" stroke={b.fur} strokeWidth={2.4} strokeLinecap="round" />
          <Circle cx={98} cy={17.5} r={4.6} fill={b.fur} />
          <Circle cx={97} cy={16.2} r={2.2} fill="#fff" opacity={0.6} />
        </G>
      );
      break;
  }

  const ear =
    b.ears === 'floppy' ? (
      <G>
        <Path d="M27 19 C33 18 36.5 23 36 30 C35.6 35 33.4 38.6 30.6 38 C28.6 33 26 26 27 19 Z" fill={b.ear} />
        <Path d="M29 21 C31 26 32 31 31.4 36.4 M31.6 20.6 C33.6 25 34.6 30 33.6 35" stroke={shade(b.ear, b.ear === '#1d1a18' || b.ear === '#2a2624' ? 0.3 : -0.3)} strokeWidth={0.5} fill="none" opacity={0.6} />
      </G>
    ) : b.ears === 'long' ? (
      <G>
        <Path d="M27 19 C33.5 18 37.4 24 37 33 C36.6 41 34.4 46.6 30.6 46 C28 39 26 27 27 19 Z" fill={b.ear} />
        <Path d="M29 21 C31.4 28 32.4 36 31.6 44 M31.8 20.8 C34.2 27 35.2 34 34.2 42" stroke={shade(b.ear, -0.3)} strokeWidth={0.5} fill="none" opacity={0.6} />
      </G>
    ) : b.ears === 'fold' ? (
      <G>
        <Path d="M26.4 19.4 C29.4 17.6 33.4 18.4 34.8 21.6 C34.6 24.4 32.6 26 30.4 25.4 C30 23 28.6 20.8 26.4 19.4 Z" fill={b.ear} />
        <Path d="M18.4 20.8 C20 18.4 23.4 17.8 25.6 19.2 C24 20.8 22.8 23 22.6 25.2 C20.6 24.6 19 23 18.4 20.8 Z" fill={shade(b.ear, 0.06)} />
      </G>
    ) : null;

  return {
    defs: (
      <>
        {bodyGrad(id('fur'), b.fur, 0.16, -0.2, [14, 49])}
        <ClipPath id={id('body')}><Path d={DOG_BODY} /></ClipPath>
        <ClipPath id={id('head')}><Path d={DOG_HEAD} /></ClipPath>
        <ClipPath id={id('coat')}>
          <Path d={DOG_BODY} />
          <Path d={DOG_HAUNCH} />
          <Path d={DOG_NECK} />
        </ClipPath>
      </>
    ),
    still: <>{shadow(b.w / 2, b.h - 1.6, b.w / 2 - 3, 3)}{contact(b.w * 0.55, b.h - 0.6, b.w * 0.36)}</>,
    body: (
      <G transform={`scale(${b.w / 100} ${b.h / 50})`}>
        {back}
        <Path d={DOG_BODY} fill={coat} />
        {fluff &&
          [[34, 24], [42, 18.5], [52, 16], [62, 15.4], [72, 16], [82, 19], [90, 25], [94, 34], [93, 42], [86, 46], [40, 44]].map(([x, y]) => (
            <Circle key={`${x}${y}`} cx={x} cy={y} r={5} fill={coat} stroke={shade(b.fur, -0.12)} strokeWidth={0.4} />
          ))}
        <G clipPath={url(id('body'))}>
          {b.saddle && <Ellipse cx={66} cy={18} rx={24} ry={10} fill={b.saddle} />}
          {b.spots && DOG_SPOTS.map(([x, y, r]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={b.spots} />)}
        </G>
        {/* hind leg, folded beside it */}
        <Path d="M72 47 C65 41 66 29 78 27.5 C88 26.5 93 35 91 43 C90.5 46 88 47 85 47 Z" fill={coat} />
        {b.spots && [[80, 34, 1.8], [86, 40, 1.4]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill={b.spots} />)}
        <Path d="M70.6 46.4 C66.6 40.6 67 32 72.4 28.6 C78 25 86.6 26 90.6 31.2 C93.6 35.4 93 40.6 90.4 44" stroke={shade(b.fur, b.fur === '#2a2624' ? 0.3 : -0.3)} strokeWidth={0.8} fill="none" opacity={0.55} />
        {/* the hind foot, reaching forward from the hock */}
        <Path d="M80 48.4 C73 48.4 66.6 48.2 64 47.4 C62.2 46.6 62.8 44.8 65.4 44.6 C68.6 44.4 73.6 45 78 45.8 Z" fill={coat} />
        <Path d="M68 48.2 C65.4 48.2 63.4 47.8 62.8 47 C62.4 46 63.4 45 65.4 45 C66.8 45 68 45.6 68.6 46.4 Z" fill={paws} />
        <Path d="M64.6 46.4 l0 1.4 M66.2 46.6 l0 1.4" stroke={shade(paws, -0.4)} strokeWidth={0.4} />
        {fluff && <Circle cx={65} cy={46} r={3.2} fill={coat} stroke={shade(b.fur, -0.12)} strokeWidth={0.4} />}
        {front}
        {/* the far front leg, then the near one: elbow, forearm, then the paw with its toes */}
        <Path d={DOG_FAR_LEG} fill={coat} />
        <Path d={DOG_FAR_LEG} fill="#000" opacity={0.14} />
        <Path d={DOG_LEG} fill={coat} />
        <Path d="M45.6 41 C44.6 43.4 42.6 44.8 40 45.4" stroke={shade(b.fur, b.fur === '#2a2624' ? 0.3 : -0.3)} strokeWidth={0.6} fill="none" opacity={0.6} />
        <Path d="M17.4 47.2 C17.4 45.4 19.6 44.6 22.6 44.8 L25.6 45 L25.6 49 L19.6 49 C18.2 49 17.4 48.4 17.4 47.2 Z" fill={paws} />
        <Path d="M11.6 45.2 C11.6 43.4 13.8 42.6 16.6 42.8 L19.6 43 L19.6 47 L13.8 47 C12.4 47 11.6 46.4 11.6 45.2 Z" fill={shade(paws, -0.1)} />
        <Path d="M19.2 47.4 l0.4 1.6 M21.2 47.2 l0.3 1.8 M13.4 45.4 l0.4 1.6 M15.4 45.2 l0.3 1.8" stroke={shade(paws, b.fur === '#2a2624' && !b.paws ? 0.4 : -0.4)} strokeWidth={0.45} />
        {fluff && <><Circle cx={15} cy={44.8} r={3.4} fill={coat} stroke={shade(b.fur, -0.12)} strokeWidth={0.4} /><Circle cx={21} cy={46.8} r={3.6} fill={coat} stroke={shade(b.fur, -0.12)} strokeWidth={0.4} /></>}
        {/* neck and chest */}
        <Path d="M46 20 C35 19 26.5 23 24 31 L30 44.4 L48 41 Z" fill={coat} />
        {b.chest && <Path d="M30 44.4 C27 38 29.6 31 35.4 29.6 C40 32 42 37.6 41 43.6 Z" fill={b.chest} />}
        <G clipPath={url(id('coat'))}>
          {ao(id, 70, 42, 6, 8, 0.5)}
          {ao(id, 33, 41, 10, 5, 0.4)}
          <Path d="M39.6 18.6 C44.6 24 47 31.6 46.4 39.6" stroke={shade(b.fur, b.fur === '#2a2624' ? 0.3 : -0.3)} strokeWidth={0.7} fill="none" opacity={0.45} />
          <Path d="M48 44.6 C56 42.6 63 42.4 68.6 44" stroke={shade(b.fur, b.fur === '#2a2624' ? 0.3 : -0.3)} strokeWidth={0.6} fill="none" opacity={0.4} />
          {ao(id, 46, 30, 4, 12, 0.2)}
          {glow(id, 62, 17, 24, 3.6, 0.7)}
        </G>
        {b.ears === 'pointy' && (
          <G transform={HEAD_T}>
            <Path d="M23.6 21 C23.6 16 24.4 11.4 26 8.4 C28.4 11 30.6 14.8 31.8 19 Z" fill={b.ear} />
            <Path d="M29.4 19.8 C31 16 33 12 35.2 9.6 C36.2 13.4 36.4 18 35.8 22.4 Z" fill={shade(b.ear, -0.12)} />
            <Path d="M25.4 19.4 C25.4 16 25.8 13.2 26.6 11.4 C28 13.2 29.2 15.6 30 18.2 Z" fill="#e8b4aa" opacity={0.8} />
          </G>
        )}
        <G transform={HEAD_T}>
        <Path d={DOG_HEAD} fill={coat} />
        {fluff && <><Circle cx={24} cy={19} r={6} fill={coat} stroke={shade(b.fur, -0.12)} strokeWidth={0.4} /><Circle cx={30} cy={20} r={5} fill={coat} stroke={shade(b.fur, -0.12)} strokeWidth={0.4} /></>}
        <G clipPath={url(id('head'))}>
          {b.face && <Path d="M13 29 C16.5 34.5 21 37.5 27 38.6 C31 38.6 34 36.4 36 32 C30.6 32.6 26.4 30.6 23.4 27.4 C20.4 29.2 17 29.8 13 29 Z" fill={b.face} />}
          {b.saddle && <Path d="M21 17 C22 23 22 30 20 37" stroke={b.chest} strokeWidth={3} fill="none" />}
          {b.spots && <Circle cx={28} cy={25} r={1.4} fill={b.spots} />}
          {k < 1 && <Ellipse cx={19} cy={31} rx={6} ry={5} fill={muzzle} opacity={0.55} />}
          {glow(id, 26, 21, 8, 3, 0.6)}
          {b.ears !== 'pointy' && ao(id, 31, 30, 4.4, 8, 0.4)}
        </G>
        <Path d={MUZZLE} fill={muzzle} />
        {k < 1 && <Path d="M15.6 27 q2 -1.6 4.4 -0.6 M15.2 29.4 q2.4 -1 4.6 0" stroke={shade(b.fur, -0.35)} strokeWidth={0.6} fill="none" />}
        <Path d={`M${sx(3)} 33.2 C${sx(3)} 31.8 ${sx(5.8)} 31.6 ${sx(6.6)} 32.8 C${sx(7.2)} 34 ${sx(5.8)} 35.2 ${sx(4.4)} 35 C${sx(3.4)} 34.8 ${sx(3)} 34 ${sx(3)} 33.2 Z`} fill="#1e1410" />
        <Ellipse cx={sx(4.4)} cy={32.6} rx={0.9} ry={0.5} fill="#fff" opacity={0.45} />
        <Path d={`M${sx(4.6)} 34.6 l0.3 -0.9`} stroke="#000" strokeWidth={0.6} opacity={0.6} />
        <Path d={`M${sx(4.6)} 36.2 C${sx(8)} 37.6 ${sx(12)} 37.6 ${sx(16)} 36.4`} stroke={shade(muzzle, k < 1 || b.fur === '#2a2624' ? 0.3 : -0.35)} strokeWidth={0.5} fill="none" opacity={0.7} />
        <Path d={`M${sx(5)} 37 Q${sx(9)} 38.8 ${sx(14)} 37.6`} stroke={k < 1 || b.fur === '#2a2624' ? '#8a7a6a' : shade(muzzle, -0.45)} strokeWidth={0.6} fill="none" />
        {ear}
        {fluff && b.ears === 'long' && [[32, 26], [33, 33], [32, 40]].map(([x, y]) => <Circle key={y} cx={x} cy={y} r={4} fill={b.ear} />)}
        {b.spots && <Circle cx={32} cy={30} r={1.5} fill="#55504c" />}
        {lid(19.6, 26.6, 4.2, b.lids ?? '#2a1a12', 'left')}
        <Path d="M18.8 25 q2.8 -1.4 5.8 -0.2" stroke={shade(b.face ?? b.fur, -0.3)} strokeWidth={0.5} fill="none" opacity={0.7} />
        {b.face && <Ellipse cx={22.8} cy={22.2} rx={1.6} ry={0.9} fill={b.face} />}
        </G>
      </G>
    ),
  };
}

// ---- other pets ----------------------------------------------------------------------------------

/** A lop-eared bunny sitting in a loaf (58 × 44). */
const BUNNY_BODY = 'M10 40.6 C8 30 14 20 26 18 C40 16 52 22 54 32 C55.4 38 52 41 46 41 L14 41 C11.6 41 10.2 41 10 40.6 Z';
const BUNNY_HEAD = 'M6 28 C6 20 12 15 19 15 C26 15 30 20 30 27 C30 33 25 37 18 37 C11 37 6 34 6 28 Z';

function bunnyArt(id: Id): Art {
  const fur_ = '#a98d76';
  const light = '#e2d2c0';
  return {
    defs: (
      <>
        {bodyGrad(id('fur'), fur_, 0.16, -0.2, [15, 42])}
        <ClipPath id={id('coat')}><Path d={BUNNY_BODY} /></ClipPath>
        <ClipPath id={id('headc')}><Path d={BUNNY_HEAD} /></ClipPath>
      </>
    ),
    still: <>{shadow(30, 42, 26, 2.8)}{contact(32, 41.4, 22)}</>,
    body: (
      <>
        <Circle cx={53.4} cy={30} r={4.6} fill="#f8f4ee" />
        <Path d={BUNNY_BODY} fill={url(id('fur'))} />
        <G clipPath={url(id('coat'))}>
          {ao(id, 26, 33, 7, 8)}
          {glow(id, 36, 19, 16, 3.4, 0.7)}
        </G>
        <Path d="M44 40 C38 36 40 27 48 26" stroke={shade(fur_, -0.3)} strokeWidth={0.8} fill="none" opacity={0.6} />
        <Path d="M46 41.6 L30 41.6 C28 41.6 28 39 30 38.8 L44 38.2 Z" fill={shade(fur_, -0.04)} />
        <Ellipse cx={13} cy={40.6} rx={5} ry={2} fill={light} />
        <Ellipse cx={20} cy={41} rx={4} ry={1.8} fill={shade(light, -0.08)} />
        <Path d={BUNNY_HEAD} fill={url(id('fur'))} />
        <Ellipse cx={10.6} cy={29.6} rx={4.4} ry={3.2} fill={light} opacity={0.8} />
        <G clipPath={url(id('headc'))}>
          {glow(id, 18, 18, 7, 3, 0.6)}
          {ao(id, 24, 30, 4, 8, 0.8)}
        </G>
        {/* the lop ear, hanging from the crown down past its cheek */}
        <Path d="M17 16 C24 13.6 29.4 17 29.4 22 C30 29 28.4 36 25.6 38.2 C22.4 38.8 21.4 35 21.4 30 C21.4 25 19 20 17 16 Z" fill={shade(fur_, -0.1)} />
        <Path d="M20.6 19 C25 18.4 27 21 27.2 25 C27.4 30 26.4 34 25.2 35.6 C23.8 34.6 23.4 31 23.5 28 C23.5 24 22 21 20.6 19 Z" fill="#dba8a0" opacity={0.5} />
        <Path d="M19 18 C22 23 23 30 23.6 37 M26.8 19 C28.4 25 28.4 31 27 36.4" stroke={shade(fur_, -0.3)} strokeWidth={0.45} fill="none" opacity={0.6} />
        {lid(13, 23.4, 4.2, '#3a2a20', 'left')}
        <Path d="M6.2 27.6 l2.2 0 l-1.1 1.3 Z" fill="#d98a92" />
        <Path d="M7.3 28.9 l0 1.2 M7.3 30.1 q-1 0.6 -1.8 0 M7.3 30.1 q1 0.6 1.8 0" stroke="#6a4a40" strokeWidth={0.45} fill="none" />
        <Path d="M6 29.4 l-5 -1 M6 30.2 l-5 0.5" stroke="#fff" strokeWidth={0.35} opacity={0.7} />
      </>
    ),
  };
}

/** A tortoise, head out, under its domed shell (74 × 40). */
function tortoiseArt(id: Id): Art {
  const shell = '#86703c';
  const scute = '#a88d4c';
  const seam = shade(shell, -0.4);
  const skin = '#a0a66e';
  const SHELL = 'M10 31 C10 15 22 6 38 6 C54 6 66 15 66 31 Z';
  const HEAD = 'M22 24 C17 22.6 13.4 21.6 9.4 21.6 C4.8 21.6 1.6 24.4 1.6 27.8 C1.6 31.2 4.4 33 8 33 C12 33 16.4 32.6 22 33.4 Z';
  // a near leg: a short round pillar with three blunt nails
  const leg = (x: number, c: string) => (
    <G key={x}>
      <Path d={`M${x} 32 C${x - 0.8} 35.6 ${x - 0.6} 38.4 ${x + 0.6} 39.4 L${x + 8} 39.4 C${x + 9.2} 38.4 ${x + 9.4} 35.6 ${x + 8.6} 32 Z`} fill={c} />
      {[1.8, 4.3, 6.8].map((d) => <Ellipse key={d} cx={x + d} cy={39.1} rx={0.75} ry={0.45} fill="#d8cca8" />)}
    </G>
  );
  return {
    defs: (
      <>
        <RadialGradient id={id('shell')} cx="40%" cy="20%" r="85%">
          <Stop offset="0" stopColor={shade(shell, 0.22)} />
          <Stop offset="1" stopColor={shade(shell, -0.22)} />
        </RadialGradient>
        <RadialGradient id={id('scute')} cx="45%" cy="35%" r="60%">
          <Stop offset="0" stopColor={shade(scute, 0.18)} />
          <Stop offset="1" stopColor={scute} stopOpacity={0} />
        </RadialGradient>
        {bodyGrad(id('skin'), skin, 0.14, -0.16, [20, 40])}
        <ClipPath id={id('shellClip')}><Path d={SHELL} /></ClipPath>
      </>
    ),
    still: <>{shadow(37, 38.4, 33, 2.8)}{contact(38, 39.4, 26)}</>,
    body: (
      <>
        {/* far legs, tail, then the head on its neck */}
        <G transform="translate(4 0) scale(0.95 1)">
          {leg(27, shade(skin, -0.22))}
          {leg(45, shade(skin, -0.22))}
          <Path d="M65 30 C68 30.6 70.6 32 71.4 33.6 C69 34.4 66.6 34 64.6 33.4 Z" fill={url(id('skin'))} />
        </G>
        <Path d={HEAD} fill={url(id('skin'))} />
        <Path d="M13.4 22.4 C14.6 25.6 14.6 29.6 13.4 32.6 M16.8 22.8 C17.8 25.8 17.8 29.4 16.8 32.6" stroke={shade(skin, -0.25)} strokeWidth={0.5} fill="none" opacity={0.7} />
        {glow(id, 7, 24, 5, 2, 0.6)}
        <Circle cx={2.8} cy={26.4} r={0.45} fill="#3a3a22" />
        <Path d="M2 29.8 C3.6 30.8 6 31 8.4 30.2" stroke={shade(skin, -0.45)} strokeWidth={0.55} fill="none" strokeLinecap="round" />
        <Ellipse cx={8.4} cy={28.8} rx={1.6} ry={1} fill="#e6a090" opacity={0.35} />
        {lid(4.8, 25.6, 3, '#2a2a1a', 'left')}
        {/* the shell: a high dome in plates, each a little brighter at its heart */}
        <G transform="translate(4 0) scale(0.95 1)">
        <Path d={SHELL} fill={url(id('shell'))} />
        <G clipPath={url(id('shellClip'))}>
          {[[38, 13, 7, 5], [26, 16, 5.6, 4], [50, 16, 5.6, 4], [19, 26, 5, 4], [31, 26, 5.4, 4], [45, 26, 5.4, 4], [57, 26, 5, 4]].map(([x, y, rx, ry]) => (
            <Ellipse key={`${x}${y}`} cx={x} cy={y} rx={rx} ry={ry} fill={url(id('scute'))} />
          ))}
          <Path
            d="M12 22 C22 18.6 54 18.6 64 22 M31.6 6.4 C32.4 10 32.4 15 31.6 19.2 M44.4 6.4 C43.6 10 43.6 15 44.4 19.2 M20 10.4 C21.6 13.4 22 16.6 21.6 20.2 M56 10.4 C54.4 13.4 54 16.6 54.4 20.2 M25 19.6 C24.4 23.4 24.6 27.6 25.6 31 M38 19 C37.6 23 37.6 27 38 31 M51 19.6 C51.6 23.4 51.4 27.6 50.4 31"
            stroke={seam}
            strokeWidth={0.9}
            strokeLinecap="round"
            fill="none"
          />
          {glow(id, 32, 11, 14, 4, 0.7)}
          {ao(id, 38, 31.6, 30, 3, 0.6)}
        </G>
        {/* the rim, in little plates */}
        <Path d="M8 30.4 C8 33.2 10 34.8 13 34.8 L63 34.8 C66 34.8 68 33.2 68 30.4 Z" fill={shade(scute, -0.06)} />
        <Path d="M16 34.8 v-3.6 M23 34.8 v-3.6 M30 34.8 v-3.6 M38 34.8 v-3.6 M46 34.8 v-3.6 M53 34.8 v-3.6 M60 34.8 v-3.6" stroke={seam} strokeWidth={0.6} opacity={0.8} />
        <Path d="M9 31.4 C20 32 56 32 67 31.4" stroke={shade(scute, 0.25)} strokeWidth={0.6} fill="none" opacity={0.7} />
        {/* near legs, in front of the rim */}
        {leg(13, url(id('skin')))}
        {leg(55, url(id('skin')))}
        </G>
      </>
    ),
  };
}

/** A row of soft spikes round an oval from angle a0 to a1 (in degrees), each pointing outward. */
function spikes(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number, len: number) {
  const at = (deg: number, out: number): string => {
    const a = (deg * Math.PI) / 180;
    return `${r1(cx + Math.cos(a) * (rx + out))} ${r1(cy + Math.sin(a) * (ry + out))}`;
  };
  const step = (a1 - a0) / n;
  let d = `M${cx} ${cy} L${at(a0, 0)}`;
  for (let i = 0; i < n; i++) {
    const m = a0 + step * (i + 0.5);
    // a little lean toward the tail, the way a hedgehog's prickles lie
    d += ` Q${at(m - step * 0.15, len * 0.5)} ${at(m + step * 0.25, len)} Q${at(m + step * 0.45, len * 0.35)} ${at(a0 + step * (i + 1), 0)}`;
  }
  return `${d} Z`;
}

/** A hedgehog, nose down, prickles up (56 × 36). */
function hedgehogArt(id: Id): Art {
  const rows: [number, number, number, number, string][] = [
    // rx, ry, spikes, length, colour: the outer row darkest, each row in front of it paler
    [22, 22, 15, 5.6, '#4e3c2c'],
    [18.6, 18.6, 13, 5, '#6c5440'],
    [14.6, 14.4, 10, 4.6, '#8a7056'],
    [10.4, 10, 7, 4, '#a68a6a'],
  ];
  const row = ([rx, ry, n, len, c]: (typeof rows)[number], i: number) => (
    <Path key={i} d={spikes(33, 33.4, rx, ry, 200, 356, n, len)} fill={c} stroke={c} strokeWidth={0.6} strokeLinejoin="round" />
  );
  return {
    defs: (
      <>
        {bodyGrad(id('face'), '#ead8bc', 0.06, -0.12, [16, 35])}
      </>
    ),
    still: <>{shadow(30, 34.4, 25, 2.4)}{contact(30, 34.6, 22)}</>,
    body: (
      <>
        {rows.map(row)}
        {glow(id, 33, 14, 12, 4, 0.35)}
        <Ellipse cx={45} cy={34.2} rx={3.4} ry={1.4} fill="#5a4030" />
        <Ellipse cx={22} cy={34.4} rx={3.2} ry={1.4} fill="#5a4030" />
        {/* its face: a pale pointed snout, a round ear, a button nose */}
        <Path d="M23 15.4 C15.6 17.4 8 23 3.8 28.2 C2.6 29.8 3.2 32.4 5.6 32.8 C11 33.6 18 34.4 24.6 34.2 C25.6 31 24.4 28.6 25.4 25.6 C26.4 22.4 25.6 18 23 15.4 Z" fill={url(id('face'))} />
        <Circle cx={18.6} cy={19.2} r={2.4} fill="#d8bf9c" />
        <Circle cx={18.6} cy={19.4} r={1.3} fill="#b8987a" />
        <Ellipse cx={13.6} cy={28.6} rx={2.2} ry={1.3} fill="#e8a090" opacity={0.4} />
        <Circle cx={3.6} cy={29.8} r={1.9} fill="#2a1c14" />
        <Circle cx={3.1} cy={29.2} r={0.55} fill="#fff" opacity={0.5} />
        <Path d="M5.4 31.6 C6.6 32.4 8.2 32.4 9.2 31.8" stroke="#a88a6c" strokeWidth={0.45} fill="none" strokeLinecap="round" />
        {lid(10.6, 23.8, 3.2, '#3a2a1a', 'left')}
      </>
    ),
  };
}

/** A tall stand with a crossbar, for a bird to perch on. */
function perch(w: number, h: number, barY: number, metal: string) {
  return (
    <G>
      {shadow(w / 2, h - 2, w * 0.36, 3.2)}
      <Path d={`M${w * 0.22} ${h - 3} Q ${w / 2} ${h - 14} ${w * 0.78} ${h - 3} Z`} fill={metal} stroke={shade(metal, -0.35)} strokeWidth={1} />
      <Rect x={w / 2 - 2} y={barY} width={4} height={h - barY - 8} fill={metal} />
      <Rect x={w * 0.1} y={barY - 2} width={w * 0.8} height={4} rx={2} fill={metal} stroke={shade(metal, -0.35)} strokeWidth={0.6} />
      <Circle cx={w * 0.1} cy={barY} r={3} fill={metal} />
      <Circle cx={w * 0.9} cy={barY} r={3} fill={metal} />
    </G>
  );
}

const PARROT = 'M22 32 C20 24 25 17 32 17 C39 17 42 23 41 30 C45 37 45 48 41 56 C39 61 35 64 30 64 C24 64 21 58 21 50 C21 42 23 38 22 32 Z';

/** A scarlet macaw on its perch (62 × 150). */
function parrotArt(id: Id): Art {
  const barY = 63;
  return {
    defs: (
      <>
        {bodyGrad(id('red'), '#d92a26', 0.12, -0.2)}
        {bodyGrad(id('blue'), '#2a5cc0', 0.1, -0.2)}
        <ClipPath id={id('pc')}><Path d={PARROT} /></ClipPath>
      </>
    ),
    still: perch(62, 150, barY, '#c9a24a'),
    body: (
      <>
        {/* long tail feathers, growing from under the body and hanging past the bar */}
        <Path d="M27 50 L36 50 L38 112 C38 116 33.6 116.4 33 112 Z" fill={url(id('red'))} />
        <Path d="M31 54 L36 54 L42 108 C42 111 38.6 111.6 38 108.6 Z" fill={url(id('blue'))} />
        <Path d="M33.4 56 L35 110" stroke={shade('#d92a26', -0.35)} strokeWidth={0.6} />
        {/* body, head and beak as one */}
        <Path d={PARROT} fill={url(id('red'))} />
        <G clipPath={url(id('pc'))}>
          <Path d={scaleRows([18, 30, 46, 64], 4.4)} stroke={shade('#d92a26', -0.35)} strokeWidth={0.4} fill="none" opacity={0.25} />
          {glow(id, 28, 22, 6, 4, 0.6)}
          {ao(id, 40, 46, 4, 14, 0.6)}
        </G>
        {/* wing: red shoulder, yellow band, blue flight feathers */}
        <Path d="M31 32 C40 31 45 40 43 52 C42 58 39 62 36 64 C33 56 31 46 31 32 Z" fill="#c8282a" />
        <Path d="M33 40 C40 40 43 46 42.6 52 C39 50 35 47 33 40 Z" fill="#f2c230" />
        <Path d="M34 48 C40 49 42.6 53 42 58 C41 62 38.4 65 36 66 C35 60 34 54 34 48 Z" fill={url(id('blue'))} />
        <Path d="M35 50 l2.6 14 M37 49.4 l3 12 M39 49 l2.6 9 M34 42 l4 6 M36 41 l4.6 5" stroke={shade('#2a5cc0', -0.35)} strokeWidth={0.5} />
        <Path d="M33 41 q4 -1 8 2 M33.6 45 q4 -1 8.4 2" stroke={shade('#f2c230', -0.3)} strokeWidth={0.4} fill="none" />
        {/* white face patch with fine feather lines */}
        <Path d="M24 26 C24 22 28 20.6 31 22 C33 25 32.6 30 29.6 32 C26.6 32.4 24 30 24 26 Z" fill="#f6f0e6" />
        <Path d="M25.4 28.6 l3 0.6 M25.6 30.4 l2.6 0.4" stroke="#c8b8a8" strokeWidth={0.4} />
        {lid(26.4, 25.4, 3.4, '#2a1a12', 'left')}
        {/* the hooked beak */}
        <Path d="M24.6 23 C19 22 14.4 25 14.6 30 C14.8 33.6 17 35.6 19 35.6 C18.4 32 19.6 30 22 29.6 C23.4 29.4 24.6 30 25.4 30.8 Z" fill="#2a2420" />
        <Path d="M24.4 23.4 C20 23 16 25.4 15.6 29.4" stroke="#e8e0d0" strokeWidth={1.2} fill="none" />
        <Path d="M22 29.8 C21 31.6 20.6 33.6 21.4 35" stroke="#4a4440" strokeWidth={0.6} fill="none" />
        {[-4, 3].map((dx) => <Path key={dx} d={`M${30 + dx} ${barY - 3} q 1.6 5 4 0.4`} stroke="#6a5a5a" strokeWidth={2} fill="none" strokeLinecap="round" />)}
      </>
    ),
  };
}

// ---- magical creatures ---------------------------------------------------------------------------

const DRAGONS: Record<DragonKind, { scales: string; belly: string; wing: string; horn: string }> = {
  dragon_emerald: { scales: '#2f8a5a', belly: '#c8d88a', wing: '#1f6a44', horn: '#efe6cc' },
  dragon_ruby: { scales: '#a8283a', belly: '#f0c07a', wing: '#741a2a', horn: '#3a2a2a' },
  dragon_midnight: { scales: '#2e3a78', belly: '#9ab0e0', wing: '#4e3484', horn: '#e6d28a' },
};

const DRAGON_HAUNCH = 'M104 74 C96 62 100 44 116 42 C130 41 138 54 134 66 C133 71 129 74 124 74 Z';
const DRAGON_NECK = 'M58 30 C45 30 34 38 30 50 L27 64 L48 66 L58 46 Z';
const DRAGON_HEAD = 'M42 50 C38 44 29 41.6 20 43.6 C12 45.4 6 50 4 55.6 C2.6 59.6 4 63.6 9 64.6 L30 66 C38 66 43 61 42 55 Z';
const DRAGON_TAIL = 'M134 58 C146 66 142 77 124 77 L48 77 C44 77 44 73.6 48 73.6 L120 73.4 C131 73 135 66 131.6 61 Z';
const DRAGON_BODY = 'M40 50 C44 30 62 20 86 20 C112 20 134 32 138 52 C140 66 132 74 120 74 L52 74 C42 74 37 62 40 50 Z';

/** A dragon curled up asleep like a great cat, wing folded along its back (150 × 78). */
function dragonArt(kind: DragonKind, id: Id): Art {
  const d = DRAGONS[kind];
  // spines along its neck and back, following the line of its top
  const ridge: [number, number][] = [[34, 44], [44, 26], [70, 18], [100, 22]];
  const ridge2: [number, number][] = [[100, 22], [122, 26], [136, 40], [138, 54]];
  const spikes = [...[0.15, 0.32, 0.5, 0.68, 0.86].map((t) => bez(ridge, t)), ...[0.2, 0.45, 0.7].map((t) => bez(ridge2, t))]
    .map(([x, y], i) => `M${x - 3.6} ${y + 2.4} L${x + 1} ${y - (i < 5 ? 7 : 6)} L${x + 4} ${y + 2.6} Z`)
    .join(' ');
  const scales = url(id('scales'));
  return {
    defs: (
      <>
        {bodyGrad(id('scales'), d.scales, 0.18, -0.22, [20, 78])}
        {bodyGrad(id('wing'), d.wing, 0.12, -0.18, [16, 50])}
        <ClipPath id={id('body')}><Path d={DRAGON_BODY} /><Path d={DRAGON_HAUNCH} /></ClipPath>
        <ClipPath id={id('front')}><Path d={DRAGON_NECK} /><Path d={DRAGON_HEAD} /><Path d={DRAGON_TAIL} /></ClipPath>
      </>
    ),
    still: <>{shadow(76, 76, 72, 3.2)}{contact(86, 77, 56)}</>,
    body: (
      <>
        <Path d={spikes} fill={d.horn} />
        <Path d={DRAGON_BODY} fill={scales} />
        <G clipPath={url(id('body'))}>
          {[[60, 34], [72, 30], [84, 34], [96, 30], [66, 44], [80, 46], [92, 42]].map(([x, y]) => (
            <Path key={`${x}${y}`} d={`M${x - 4} ${y} q4 4 8 0`} stroke={shade(d.scales, -0.3)} strokeWidth={0.8} fill="none" />
          ))}
        </G>
        {/* the hind leg, folded, with its clawed foot */}
        <Path d="M104 74 C96 62 100 44 116 42 C130 41 138 54 134 66 C133 71 129 74 124 74 Z" fill={scales} />
        <Path d="M104 73 C97 62 101 44 116 42 C129 41 137 52 134 64" stroke={shade(d.scales, -0.35)} strokeWidth={0.9} fill="none" opacity={0.6} />
        <G clipPath={url(id('body'))}>
          <Path d={scaleRows([36, 18, 142, 76], 5)} stroke={shade(d.scales, -0.4)} strokeWidth={0.5} fill="none" opacity={0.18} />
          {ao(id, 96, 50, 32, 7, 0.7)}
          {ao(id, 50, 60, 12, 12, 0.6)}
          {glow(id, 84, 23, 30, 4, 0.6)}
        </G>
        <Path d="M102 75.6 C95 75.6 88 75 86 73.2 C85 71.6 87 70 90 70.2 L104 71 Z" fill={shade(d.scales, -0.08)} />
        <Path d="M86.4 74.8 l-2.4 0.4 l2 -2 M88.4 75.4 l-2.2 1 l1.6 -2.2" stroke={d.horn} strokeWidth={0.9} fill="none" />
        {/* the folded wing: arm and long finger-bones lying back along its side, membrane between */}
        <Path d="M60 36 L80 18 L122 28 L126 42 Q117 41 113 47 Q105 45 99 49 Q90 46 84 50 Q72 44 60 36 Z" fill={url(id('wing'))} />
        <Path d="M60 36 L80 18 L122 28 M80 18 L126 42 M80 18 L113 47 M80 18 L99 49 M80 18 L84 50" stroke={shade(d.wing, -0.35)} strokeWidth={1.3} fill="none" strokeLinejoin="round" />
        <Path d="M80 18 l-1.6 -4.4 l3.6 3.4 Z" fill={d.horn} />
        {/* the tail, round the back and along the floor in front, to a spade */}
        <Path d="M134 58 C146 66 142 77 124 77 L48 77 C44 77 44 73.6 48 73.6 L120 73.4 C131 73 135 66 131.6 61 Z" fill={scales} />
        <Path d="M48.6 75.4 L41 71.4 L33 75.4 L41 77.8 Z" fill={shade(d.scales, -0.15)} />
        {/* neck down to its head, chin on its front feet */}
        <Path d="M58 30 C45 30 34 38 30 50 L27 64 L48 66 L58 46 Z" fill={scales} />
        <Path d="M30 62 C33 50 41 40 54 34" stroke={d.belly} strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.9} />
        {[0.2, 0.4, 0.6, 0.8].map((t) => {
          const [x, y] = bez([[30, 62], [33, 50], [41, 40], [54, 34]], t);
          return <Path key={t} d={`M${x - 3} ${y - 1.4} l5 2.8`} stroke={shade(d.belly, -0.25)} strokeWidth={0.6} />;
        })}
        <Path d="M50 59 L22 65 C16 66 15 73.2 21 74.2 L54 74.4 Z" fill={shade(d.scales, -0.14)} />
        <Path d="M56 62 L30 68 C24 69 23.6 76 29.4 76.6 L58 76.6 Z" fill={scales} />
        <Path d="M22 75.6 l-3 0.4 l2.4 -2.4 M25 76.4 l-2.6 0.8 l2 -2.4" stroke={d.horn} strokeWidth={0.9} fill="none" />
        {ao(id, 30, 66, 16, 4)}
        <Path d={DRAGON_HEAD} fill={scales} />
        <G clipPath={url(id('front'))}>
          <Path d={scaleRows([0, 28, 150, 78], 3.6)} stroke={shade(d.scales, -0.4)} strokeWidth={0.45} fill="none" opacity={0.18} />
          {glow(id, 22, 45, 12, 2.6, 0.6)}
        </G>
        <Path d="M6 60.6 C14 61.8 24 62 34 61" stroke={shade(d.scales, -0.4)} strokeWidth={0.9} fill="none" />
        <Path d="M9 63.6 l1.4 -2.4 l1.2 2.6 M14 64.2 l1.2 -2.6 l1.2 2.6" fill="#f6f0e0" />
        <Ellipse cx={8.6} cy={54.4} rx={1.4} ry={0.9} fill="#1a1010" />
        <Path d="M24.6 47.6 C27.6 45.8 32 45.8 35.4 47.4" stroke={shade(d.scales, -0.35)} strokeWidth={1.4} fill="none" strokeLinecap="round" />
        {lid(26.6, 49.2, 5.4, '#1a1010', 'left')}
        <Path d="M6.4 53 q2 -1.6 4.4 -0.6" stroke={shade(d.scales, -0.45)} strokeWidth={0.7} fill="none" />
        {/* horns, sweeping back from the crown */}
        <Path d="M36.4 48 C39 41 44 35.6 51 33 C46.4 37.6 43 42.6 41.4 49.4 Z" fill={shade(d.horn, -0.16)} />
        <Path d="M31 46.6 C33 39.6 37.6 33.6 44.6 30.4 C40.6 35.4 37.6 40.6 36.4 47.6 Z" fill={d.horn} />
        <Path d="M33.4 42.4 l2 0.8 M36 37.6 l1.8 1 M39.4 34 l1.6 1.2" stroke={shade(d.horn, -0.3)} strokeWidth={0.6} />
      </>
    ),
  };
}

const GRIFFIN_LION = 'M44 60 C48 44 64 36 86 36 C110 36 128 46 132 64 C134 80 126 88 114 88 L56 88 C46 88 41 76 44 60 Z';
const GRIFFIN_HAUNCH = 'M98 88 C90 76 94 58 110 56 C124 55 132 68 128 80 C127 85 123 88 118 88 Z';
const GRIFFIN_WING = 'M52 46 C64 30 86 26 112 34 C122 37 128 44 126 52 C116 55 104 58 92 62 C78 66 62 62 52 46 Z';
const GRIFFIN_CHEST = 'M30 34 C40 30 52 36 56 48 C60 62 58 78 52 88 L30 88 C26 76 26 52 30 34 Z';
const GRIFFIN_NECK = 'M30 52 C27 42 29 30 35 22 L52 25 C47 34 47 44 54 54 Z';
const GRIFFIN_HEAD = 'M28 20 C28 12 34 7 42 7 C50 7 55 13 54 21 C53 28 47 32 40 32 C33 32 28 27 28 20 Z';

/** A griffin lying like a sphinx: lion behind, eagle in front, head held up (140 × 92). */
function griffinArt(id: Id): Art {
  const lion = '#c89a5a';
  const white = '#f3eee4';
  const wing = '#7a5232';
  const gold = '#e8b23a';
  return {
    defs: (
      <>
        {bodyGrad(id('lion'), lion, 0.16, -0.2, [36, 92])}
        {bodyGrad(id('white'), white, 0.05, -0.14, [7, 92])}
        {bodyGrad(id('wing'), wing, 0.15, -0.2, [28, 64])}
        <ClipPath id={id('lionc')}><Path d={GRIFFIN_LION} /><Path d={GRIFFIN_HAUNCH} /></ClipPath>
        <ClipPath id={id('whitec')}><Path d={GRIFFIN_CHEST} /><Path d={GRIFFIN_NECK} /><Path d={GRIFFIN_HEAD} /></ClipPath>
        <ClipPath id={id('wingc')}><Path d={GRIFFIN_WING} /></ClipPath>
      </>
    ),
    still: <>{shadow(72, 89.6, 66, 3.2)}{contact(80, 90, 52)}</>,
    body: (
      <>
        <Path d="M128 72 C140 80 138 90 124 90.4 L106 90.4" stroke={lion} strokeWidth={3} fill="none" strokeLinecap="round" />
        <Path d="M108 90.4 C104 92 98 91.6 97 89.4 C99 87.6 104 87.4 108 88.6 Z" fill={shade(lion, -0.4)} />
        <Path d="M44 60 C48 44 64 36 86 36 C110 36 128 46 132 64 C134 80 126 88 114 88 L56 88 C46 88 41 76 44 60 Z" fill={url(id('lion'))} />
        <Path d="M98 88 C90 76 94 58 110 56 C124 55 132 68 128 80 C127 85 123 88 118 88 Z" fill={url(id('lion'))} />
        <Path d="M98 87 C91 76 95 58 110 56 C123 55 131 66 128 78" stroke={shade(lion, -0.3)} strokeWidth={0.9} fill="none" opacity={0.6} />
        <Path d="M96 89.6 C88 89.6 82 89 80 87 C79 85.4 81 84 84 84.2 L98 85 Z" fill={shade(lion, 0.06)} />
        <G clipPath={url(id('lionc'))}>
          {ao(id, 90, 64, 34, 6, 0.5)}
          {ao(id, 56, 70, 8, 16, 0.8)}
        </G>
        {/* folded wing, rows of feathers along its back */}
        <Path d="M52 46 C64 30 86 26 112 34 C122 37 128 44 126 52 C116 55 104 58 92 62 C78 66 62 62 52 46 Z" fill={url(id('wing'))} />
        <G clipPath={url(id('wingc'))}>
          <Path d={scaleRows([50, 26, 128, 46], 4.6)} stroke={shade(wing, 0.3)} strokeWidth={0.5} fill="none" opacity={0.35} />
          {/* the long flight feathers, layered along the bottom of the wing */}
          {[60, 70, 80, 90, 100, 110, 120].map((x, i) => (
            <Path key={x} d={`M${x - 4} ${56 - i * 0.6} C${x + 2} ${60 - i * 0.8} ${x + 8} ${60 - i * 1.2} ${x + 12} ${56 - i * 1.4}`} stroke={shade(wing, -0.3)} strokeWidth={0.8} fill="none" opacity={0.7} />
          ))}
          {glow(id, 86, 32, 26, 4, 0.6)}
        </G>
        <Path d="M62 44 C76 36 96 34 116 40 M70 52 C84 44 102 42 122 47" stroke={shade(wing, 0.28)} strokeWidth={0.9} fill="none" />
        {/* eagle's feathered chest, forelegs and talons */}
        <Path d="M30 34 C40 30 52 36 56 48 C60 62 58 78 52 88 L30 88 C26 76 26 52 30 34 Z" fill={url(id('white'))} />
        {[[36, 50], [44, 56], [36, 64], [46, 70], [38, 78]].map(([x, y]) => <Path key={`${x}${y}`} d={`M${x - 4} ${y} q4 3 8 0`} stroke="#d8d0c2" strokeWidth={0.7} fill="none" />)}
        <Path d="M42 77 C36 79 30 81 26 83.6 L28 88.4 L44 88 Z" fill={url(id('white'))} />
        <Path d="M42 77 C36 79 30 81 26 83.6 L28 88.4 L44 88 Z" fill="#000" opacity={0.05} />
        <Path d="M27 83.4 C23 84 18.4 85.6 16.6 87.6 C16 88.8 17.4 89.4 19.4 89 L29 88.4 Z" fill={shade(gold, -0.14)} />
        <Path d="M50 80 C44 82 38 84.4 34 86.6 L35 91 L52 90.6 Z" fill={url(id('white'))} />
        <Path d="M35 86.4 C30.6 87 25.6 88.4 23.6 90.2 C23 91.4 24.4 92 26.4 91.6 L36 91 Z" fill={gold} />
        <Path d="M27 89 l1 2.4 M30 88.4 l0.8 2.6 M33 88 l0.6 2.8" stroke={shade(gold, -0.3)} strokeWidth={0.5} />
        <Path d="M24 90.4 l-3 1.4 M25.4 91.4 l-2.4 1.6 M17 88 l-3 1.2 M18.4 88.8 l-2.6 1.4" stroke="#2a2018" strokeWidth={1.1} strokeLinecap="round" />
        {/* neck up to its head, eyes closed, ear tufts at the back */}
        <Path d="M30 52 C27 42 29 30 35 22 L52 25 C47 34 47 44 54 54 Z" fill={url(id('white'))} />
        <Path d="M46 11 L56 2.4 L54 14 Z" fill={shade(white, -0.14)} />
        <Path d="M49 15 L60 8 L56 19 Z" fill={shade(white, -0.22)} />
        <Path d="M28 20 C28 12 34 7 42 7 C50 7 55 13 54 21 C53 28 47 32 40 32 C33 32 28 27 28 20 Z" fill={url(id('white'))} />
        <Path d="M30.6 14.6 C24 13.6 18 17 17 23 C16.6 27 18 30 20 31 C20 27 22 25 25 24.2 C28 24 31 25 33 26 Z" fill={gold} />
        <Path d="M17 23 C16.6 27 18 30 20 31 C19.6 28.4 19.6 26.6 20.6 25.4 Z" fill="#3a2a10" />
        <Path d="M30 15 C31.4 18 31.6 22 30.6 25" stroke={shade(gold, -0.3)} strokeWidth={0.7} fill="none" />
        <G clipPath={url(id('whitec'))}>
          <Path d={scaleRows([24, 34, 60, 90], 4)} stroke="#c8bfae" strokeWidth={0.4} fill="none" opacity={0.3} />
          {ao(id, 46, 33, 10, 5, 0.35)}
          {ao(id, 52, 56, 6, 14, 0.25)}
          {glow(id, 42, 9, 9, 3, 0.7)}
        </G>
        <Path d="M35 14.4 C38 12.6 42 12.6 45 14" stroke="#b8ac98" strokeWidth={1.2} fill="none" strokeLinecap="round" />
        {lid(35.4, 15.8, 5.2, '#2a2018', 'left')}
      </>
    ),
  };
}

const UNI_BODY = 'M40 70 C44 54 60 48 84 48 C108 48 126 56 130 72 C132 88 124 96 112 96 L54 96 C44 96 38 84 40 70 Z';
const UNI_HAUNCH = 'M96 96 C88 84 92 66 108 64 C122 63 130 76 126 88 C125 93 121 96 116 96 Z';
const UNI_NECK = 'M46 32 C46 44 51 55 60 64 L88 50 C76 44 66 30 60 12 Z';
const UNI_HEAD = 'M60 16 C53 9.6 43 9.6 36 14 C29 18.6 22 25 17.6 30.6 C15 34 15.4 38.6 18.6 40.2 C21.6 41.6 26 40.4 30 38.4 C33.4 40.2 38 40.2 42 37.8 C47.4 34.6 54 30.4 60.6 26 Z';

/** A unicorn lying with its legs folded, head up (140 × 100). */
function unicornArt(id: Id): Art {
  const coat = '#f8f5f2';
  const mane = ['#f4a6c8', '#c7a6f0', '#9ccaf2', '#a8e6cf'];
  const hoof = '#d9b65a';
  return {
    defs: (
      <>
        {bodyGrad(id('coat'), coat, 0.02, -0.12, [10, 98])}
        <LinearGradient id={id('horn')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#fff2b8" />
          <Stop offset="1" stopColor="#d1a23e" />
        </LinearGradient>
        <ClipPath id={id('coatc')}><Path d={UNI_BODY} /><Path d={UNI_HAUNCH} /><Path d={UNI_NECK} /><Path d={UNI_HEAD} /></ClipPath>
      </>
    ),
    still: <>{shadow(74, 97.6, 66, 3.2)}{contact(80, 97.8, 50)}</>,
    body: (
      <>
        {/* the tail flows back from its rump and along the floor */}
        {mane.map((c, i) => (
          <Path key={c} d={`M126 ${70 + i * 2} C${140 - i} ${80 + i} ${138 - i * 2} 97 ${118 - i * 3} 97.6`} stroke={c} strokeWidth={3.4} fill="none" strokeLinecap="round" />
        ))}
        <Path d="M40 70 C44 54 60 48 84 48 C108 48 126 56 130 72 C132 88 124 96 112 96 L54 96 C44 96 38 84 40 70 Z" fill={url(id('coat'))} />
        <Path d="M96 96 C88 84 92 66 108 64 C122 63 130 76 126 88 C125 93 121 96 116 96 Z" fill={url(id('coat'))} />
        <Path d="M96 95 C89 84 93 66 108 64 C121 63 129 74 126 86" stroke="#d8d0dc" strokeWidth={0.9} fill="none" />
        <Path d="M94 97.6 C86 97.6 78 97 74 95.6 C72 94 74 92.6 78 92.8 L94 93.6 Z" fill={shade(coat, -0.06)} />
        <Ellipse cx={74} cy={95.2} rx={3.4} ry={2.6} fill={hoof} />
        {/* front legs folded under its chest */}
        <Path d="M58 84 C50 84 43 86 41 90 L47 92.4 L60 90 Z" fill={shade(coat, -0.05)} />
        <Ellipse cx={42} cy={91} rx={3.2} ry={2.4} fill={shade(hoof, -0.1)} />
        <Path d="M54 85 C45 87.6 37 90 35 94 C34 97 37 98.6 41 98 L58 97 Z" fill={url(id('coat'))} />
        <Path d="M50 88.6 C47 90 46 93 47.4 96" stroke="#ddd4de" strokeWidth={0.7} fill="none" />
        <Ellipse cx={36.4} cy={96.4} rx={3.6} ry={2.6} fill={hoof} />
        {/* neck and head */}
        <Path d={UNI_NECK} fill={url(id('coat'))} />
        {/* the mane: soft locks in turn falling from the crest of the neck */}
        {Array.from({ length: 8 }, (_, i) => {
          const [x, y] = bez([[60, 12], [64, 28], [74, 42], [90, 50]], 0.08 + i * 0.12);
          const c = mane[i % mane.length];
          return <Path key={i} d={`M${r1(x - 3)} ${r1(y - 3)} C${r1(x - 9)} ${r1(y + 4)} ${r1(x - 7)} ${r1(y + 11)} ${r1(x - 3)} ${r1(y + 14)} C${r1(x - 3)} ${r1(y + 8)} ${r1(x + 2)} ${r1(y + 3)} ${r1(x + 4)} ${r1(y)} Z`} fill={c} />;
        })}
        <G transform="translate(0 2.4) translate(60 26) scale(1.12) translate(-60 -26)">
        <Path d="M54 14 L58.4 3.4 L61.4 15.4 Z" fill={coat} stroke="#e2dae4" strokeWidth={0.6} />
        <Path d="M56 12.6 L58.2 6.6 L59.6 13.4 Z" fill="#f0c8d6" />
        <Path d={UNI_HEAD} fill={url(id('coat'))} />
        <Path d="M30.4 38.2 C33 34 38 31.6 44 32.6" stroke="#d8d0dc" strokeWidth={0.7} fill="none" />
        <G clipPath={url(id('coatc'))}>
          {ao(id, 44, 36, 10, 5, 0.3)}
          {ao(id, 92, 80, 8, 16, 0.15)}
          {glow(id, 90, 52, 30, 4, 0.8)}
        </G>
        <Ellipse cx={19.6} cy={36} rx={4.6} ry={3.8} fill="#efdfe6" />
        <Ellipse cx={18.4} cy={35} rx={1} ry={0.7} fill="#8a6a70" />
        <Path d="M17.6 38.6 q2.4 0.8 4.6 0" stroke="#b8a0aa" strokeWidth={0.6} fill="none" />
        {lid(40, 19.6, 5.6, '#5a4a5a', 'left')}
        <Path d="M39 17.8 q3.6 -2 7.6 -0.4" stroke="#d8d0dc" strokeWidth={0.6} fill="none" />
        {/* the spiral horn, rising from its forehead */}
        <Path d="M42.6 14.6 L35 0.8 L49 11.8 Z" fill={url(id('horn'))} />
        {[0.25, 0.45, 0.65].map((t) => (
          <Line key={t} x1={42.6 + (35 - 42.6) * t} y1={14.6 + (0.8 - 14.6) * t} x2={49 + (35 - 49) * t} y2={11.8 + (0.8 - 11.8) * t} stroke="#b08a2e" strokeWidth={0.8} />
        ))}
        {/* a forelock, tumbling over its brow beside the horn */}
        <Path d="M52 10.6 C47 12 44.6 15.6 45.4 20.4 C47.4 17.6 49.6 16.4 52.6 16 Z" fill={mane[0]} />
        <Path d="M55 11.6 C51.4 14 50.4 17.4 51.4 21 C53 18.4 55 17.2 57.6 17 Z" fill={mane[1]} />
        </G>
      </>
    ),
  };
}

/** A kitsune: a white fox curled asleep, nine tails fanned behind it (120 × 70). */
function kitsuneArt(id: Id): Art {
  const fur = '#f6f0e6';
  const mark = '#c83a3a';
  const base = { x: 84, y: 52 };
  const tails = Array.from({ length: 9 }, (_, i) => ({ a: -158 + i * 14.5, len: 40 + (i % 2 ? 3 : 0) }));
  return {
    defs: (
      <>
        {bodyGrad(id('fur'), fur, 0.02, -0.1, [28, 69])}
        <ClipPath id={id('bodyc')}><Path d="M30 66 C28 54 38 44 56 42 C74 40 92 46 96 58 C98 64 94 68 86 68 L36 68 C32 68 30 67.6 30 66 Z" /></ClipPath>
        <LinearGradient id={id('tail')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={fur} />
          <Stop offset="0.65" stopColor={fur} />
          <Stop offset="0.82" stopColor="#f0c070" />
          <Stop offset="1" stopColor="#e8963a" />
        </LinearGradient>
      </>
    ),
    still: <>{shadow(56, 67.6, 50, 3)}{contact(56, 68.4, 40)}</>,
    body: (
      <>
        {/* nine bushy tails, all from the one rump */}
        {tails.map(({ a, len }, i) => (
          <Path
            key={i}
            d={`M0 0 C${len * 0.25} -9 ${len * 0.6} -11 ${len * 0.94} -4 C${len * 1.02} -1.6 ${len * 1.02} 1.6 ${len * 0.94} 3.6 C${len * 0.6} 9 ${len * 0.25} 7 0 0 Z`}
            fill={url(id('tail'))}
            stroke="#e0d4c2"
            strokeWidth={0.5}
            transform={`translate(${base.x} ${base.y}) rotate(${a})`}
          />
        ))}
        <Path d="M30 66 C28 54 38 44 56 42 C74 40 92 46 96 58 C98 64 94 68 86 68 L36 68 C32 68 30 67.6 30 66 Z" fill={url(id('fur'))} />
        <G clipPath={url(id('bodyc'))}>
          {ao(id, 84, 46, 14, 6, 0.25)}
          {ao(id, 42, 58, 10, 8, 0.3)}
        </G>
        <Path d="M74 68 C68 62 70 50 82 49 C92 48.6 97 56 95 64" stroke="#d8ccba" strokeWidth={0.9} fill="none" />
        <Path d="M76 69 C70 69 64 68.4 62 67 C61 65.6 63 64.6 66 64.8 L78 65.4 Z" fill={shade(fur, -0.04)} />
        {/* front paws, under its chin */}
        <Path d="M42 61 L16 63.4 C12 63.8 12 67.8 16 68.2 L44 68.2 Z" fill={url(id('fur'))} />
        <Path d="M42 62.6 L18 65.4 C15 65.8 15 68.4 18 68.6 L44 68.6 Z" fill="#000" opacity={0.06} />
        <Path d="M14 66.4 l0 1.4 M16.2 66.8 l0 1.4" stroke="#c8bca8" strokeWidth={0.5} />
        {/* ears, with red tips */}
        <Path d="M23.4 45 L21 28 L32 40.6 Z" fill={fur} />
        <Path d="M30.4 41.6 L36 27.4 L40.4 44.6 Z" fill={shade(fur, -0.06)} />
        <Path d="M21 28 L22.2 34 L25.6 32.6 Z M36 27.4 L35.4 33.6 L38.4 34 Z" fill={mark} />
        <Path d="M24.4 41 L22.8 32.4 L29 39.6 Z" fill="#efc0c0" opacity={0.7} />
        {/* head: skull and long pointed snout */}
        <Path d="M20 47 C22 40.6 30 38 36.6 40 C43 42 45 50 42 56 C39 61 33 63 26.6 62 C20 61 18 53 20 47 Z" fill={url(id('fur'))} />
        <Path d="M24 50 C18 50 10 52.4 5 56 C3.4 57.4 4.4 59.2 6.6 59.2 C12 59.6 20 60 27 61 Z" fill={url(id('fur'))} />
        <Ellipse cx={5.2} cy={57.4} rx={1.8} ry={1.4} fill="#2a1a1a" />
        <Path d="M6.4 59.2 Q14 60.6 22 60" stroke="#c8bca8" strokeWidth={0.6} fill="none" />
        {ao(id, 36, 50, 5, 6, 0.2)}
        {lid(23, 47.6, 5.4, '#3a2a2a', 'left')}
        <Path d="M29.6 47.6 C31.4 46.8 32.8 45.8 33.6 44.4" stroke={mark} strokeWidth={0.9} fill="none" strokeLinecap="round" opacity={0.8} />
        <Path d="M27.4 41 C26.8 42.4 27 43.6 28 44.6 C29 43.6 29.2 42.4 28.6 41 Z" fill={mark} opacity={0.85} />
      </>
    ),
  };
}

/** A phoenix on a golden perch, its tail-streamers hanging in flames (76 × 160). */
function phoenixArt(id: Id): Art & { flames: [number, number, number][] } {
  const barY = 80, cx = 35;
  const streamer = (dx: number, len: number, wid: number) =>
    `M${cx - 2} ${barY - 10} C${cx + dx * 0.4} ${barY + len * 0.4} ${cx + dx * 0.9} ${barY + len * 0.7} ${cx + dx} ${barY + len} C${cx + dx * 0.9 - wid} ${barY + len * 0.7} ${cx + dx * 0.3 - wid} ${barY + len * 0.4} ${cx - 6} ${barY - 8} Z`;
  return {
    defs: (
      <>
        <ClipPath id={id('pbody')}><Path d="M28 50 C26 42 30 36 37 36 C44 36 47 42 45 49 C50 56 50 68 46 76 C43 81 38 83 33 82 C27 80 25 72 26 64 C27 58 29 55 28 50 Z" /></ClipPath>
        <LinearGradient id={id('plume')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ff5a1f" />
          <Stop offset="0.6" stopColor="#ffb02a" />
          <Stop offset="1" stopColor="#ffe68a" />
        </LinearGradient>
        {bodyGrad(id('body'), '#e8481c', 0.2, -0.15)}
        <RadialGradient id={id('glow')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#ffb040" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#ffb040" stopOpacity={0} />
        </RadialGradient>
      </>
    ),
    still: (
      <>
        <Circle cx={cx} cy={barY - 26} r={46} fill={url(id('glow'))} />
        {perch(76, 160, barY, '#d1a23e')}
      </>
    ),
    body: (
      <>
        {/* streamers growing from under its tail and hanging down past the bar */}
        <Path d={streamer(-14, 64, 6)} fill={url(id('plume'))} />
        <Path d={streamer(16, 70, 6)} fill={url(id('plume'))} />
        <Path d={streamer(2, 76, 8)} fill={url(id('plume'))} />
        {/* body, head and neck as one */}
        <Path d="M28 50 C26 42 30 36 37 36 C44 36 47 42 45 49 C50 56 50 68 46 76 C43 81 38 83 33 82 C27 80 25 72 26 64 C27 58 29 55 28 50 Z" fill={url(id('body'))} />
        <G clipPath={url(id('pbody'))}><Path d={scaleRows([26, 46, 48, 82], 4.4)} stroke="#a82a0a" strokeWidth={0.4} fill="none" opacity={0.22} /></G>
        <Path d="M36 52 C46 52 52 62 49 74 C48 79 45 82 41 84 C38 76 36 64 36 52 Z" fill="#ff8a1f" />
        <Path d="M40 58 C46 60 48 66 47 74 M38.6 64 C43 66 45 70 44 78" stroke="#ffd24a" strokeWidth={1} fill="none" />
        <Path d="M29.4 44 L20 47 L29.6 49.6 Z" fill="#e8b23a" />
        {lid(32, 44.2, 3.8, '#5a1a0a', 'left')}
        {/* a crest of flame-feathers from its crown */}
        {[[-5, -16], [0, -19], [5, -15]].map(([dx, dy]) => (
          <Path key={dx} d={`M${cx - 2} 39 Q${cx + dx - 4} ${36 + dy + 6} ${cx + dx} ${36 + dy} Q${cx + dx + 3} ${36 + dy + 8} ${cx + 3} 39 Z`} fill="#ffb02a" />
        ))}
        {[-4, 3].map((dx) => <Path key={dx} d={`M${cx + dx} ${barY - 3} q1.6 5 4 0.4`} stroke="#8a5a2a" strokeWidth={2} fill="none" strokeLinecap="round" />)}
      </>
    ),
    // flames flickering at the tips of its streamers and crest: [x, y, size]
    flames: [
      [cx + 2, barY + 76, 9],
      [cx - 14, barY + 64, 8],
      [cx + 16, barY + 70, 8],
      [cx, 36 - 21, 7],
    ],
  };
}

// ---- sizes and drawing ---------------------------------------------------------------------------

const CAT_BOX = { w: 74, h: 40 };

export const PET_SIZE: Record<PetKind, { w: number; h: number }> = {
  ...(Object.fromEntries(Object.keys(CATS).map((k) => [k, CAT_BOX])) as Record<CatKind, { w: number; h: number }>),
  ...(Object.fromEntries(Object.entries(DOGS).map(([k, b]) => [k, { w: b.w, h: b.h }])) as Record<DogKind, { w: number; h: number }>),
  bunny: { w: 58, h: 44 },
  parrot: { w: 62, h: 150 },
  goldfish: { w: 66, h: 66 },
  tortoise: { w: 74, h: 40 },
  hedgehog: { w: 56, h: 36 },
  dragon_emerald: { w: 150, h: 78 },
  dragon_ruby: { w: 150, h: 78 },
  dragon_midnight: { w: 150, h: 78 },
  phoenix: { w: 76, h: 160 },
  griffin: { w: 140, h: 92 },
  unicorn: { w: 140, h: 100 },
  kitsune: { w: 120, h: 70 },
};

export const isPetKind = (k: RoomItemKind): k is PetKind => k in PET_SIZE;

/** Something that breathes: a still part (its shadow, a perch), a body that rises and falls, and anything moving over it. */
function Breathing({ w, h, scale, ms = 3800, amount = 0.045, art, over }: { w: number; h: number; scale: number; ms?: number; amount?: number; art: Art; over?: ReactNode }) {
  const t = useLoop(ms);
  const box = { position: 'absolute' as const, left: 0, top: 0, width: w * scale, height: h * scale };
  return (
    <>
      <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={[box, { overflow: 'visible' }]}>
        {art.defs && <Defs>{art.defs}</Defs>}
        {art.still}
      </Svg>
      <Animated.View style={[box, { transformOrigin: '50% 100%', transform: [{ scaleY: t.interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 1 + amount, 1] }) }] }]}>
        <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
          {art.defs && <Defs>{art.defs}</Defs>}
          {art.body}
        </Svg>
      </Animated.View>
      {over}
    </>
  );
}

/** Wisps rising from a dragon's nostrils as it sleeps. */
function Smoke({ x, y, scale }: { x: number; y: number; scale: number }) {
  const t = useLoop(3600);
  return (
    <>
      {[0, 0.5].map((phase) => {
        const p = Animated.modulo(Animated.add(t, phase), 1);
        return (
          <Animated.View
            key={phase}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: (x - 5) * scale,
              top: (y - 5) * scale,
              width: 10 * scale,
              height: 10 * scale,
              borderRadius: 5 * scale,
              backgroundColor: '#d8d4cc',
              opacity: p.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.3, 0] }),
              transform: [
                { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, -24 * scale] }) },
                { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [0, -6 * scale] }) },
                { scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1.3] }) },
              ],
            }}
          />
        );
      })}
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
  const breathe = (art: Art, ms: number, amount?: number, over?: ReactNode) => (
    <Breathing w={w} h={h} scale={scale} ms={ms} amount={amount} art={{ ...art, defs: <>{art.defs}{shadeDefs(id)}</> }} over={over} />
  );
  if (kind in CATS) return breathe(catArt(CATS[kind as CatKind], id), 3600);
  if (kind in DOGS) return breathe(dogArt(DOGS[kind as DogKind], id), 4200);
  if (kind in DRAGONS) return breathe(dragonArt(kind as DragonKind, id), 5200, 0.04, <Smoke x={6} y={52} scale={scale} />);
  switch (kind) {
    case 'bunny':
      return breathe(bunnyArt(id), 2400, 0.04);
    case 'tortoise':
      return breathe(tortoiseArt(id), 6000, 0.025);
    case 'hedgehog':
      return breathe(hedgehogArt(id), 3000, 0.05);
    case 'parrot':
      return breathe(parrotArt(id), 3000, 0.012);
    case 'goldfish':
      return <Goldfish w={w} h={h} scale={scale} />;
    case 'griffin':
      return breathe(griffinArt(id), 4800, 0.03);
    case 'unicorn':
      return breathe(unicornArt(id), 4600, 0.03, <Sparkles scale={scale} spots={[[30, 4], [24, 14], [44, 1], [52, 6], [20, 4]]} />);
    case 'kitsune':
      return breathe(kitsuneArt(id), 4000, 0.04, <FoxFire scale={scale} spots={[[8, 22], [112, 16]]} />);
    case 'phoenix': {
      const { flames, ...art } = phoenixArt(id);
      return breathe(art, 3200, 0.015, <PhoenixFlames flames={flames} scale={scale} />);
    }
  }
  return null;
}
