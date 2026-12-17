// Pets and magical creatures for the podium room: cats in many coats, dogs of many breeds, a bunny,
// a parrot, a goldfish, a tortoise and a hedgehog, and dragons, a phoenix, a griffin, a unicorn and a
// nine-tailed fox. Like the rest of RoomItems each is drawn in its own unit box (PET_SIZE), facing
// left (an item can be flipped), and breathes, flickers, swims or sparkles on a looping clock.
// The first cat and dog ('cat', 'dog') are drawn in RoomItems and RoomItemsMore.
import { useId, type ReactNode } from 'react';
import { Animated } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { shade, type RoomItemKind } from '@/lib/design';

import { LiveFlame, useLoop } from './RoomLife';

export type CatKind = 'cat_ginger' | 'cat_white' | 'cat_grey' | 'cat_tabby' | 'cat_calico' | 'cat_siamese' | 'cat_tuxedo';
export type DogKind = 'dog_golden' | 'dog_black_lab' | 'dog_dachshund' | 'dog_corgi' | 'dog_dalmatian' | 'dog_pug' | 'dog_poodle' | 'dog_husky' | 'dog_beagle';
export type SmallPetKind = 'bunny' | 'parrot' | 'goldfish' | 'tortoise' | 'hedgehog';
export type MagicKind = 'dragon_emerald' | 'dragon_ruby' | 'dragon_midnight' | 'phoenix' | 'griffin' | 'unicorn' | 'kitsune';
export type PetKind = Extract<RoomItemKind, CatKind | DogKind | SmallPetKind | MagicKind>;

const CAT_BOX = { w: 74, h: 40 };

// ---- cats ----------------------------------------------------------------------------------------

type CatCoat = {
  fur: string;
  /** The soft light along its back. */
  sheen: string;
  /** Ears, face mask and tail, when they differ (a Siamese's points). */
  points?: string;
  stripes?: string;
  /** Patches of other colours: [colour, x, y, rx, ry] as fractions of the box. */
  patches?: [string, number, number, number, number][];
  chest?: string;
  paws?: string;
  /** Its closed eyes. */
  lids: string;
};

const CATS: Record<CatKind, CatCoat> = {
  cat_ginger: { fur: '#d9843a', sheen: '#f0a85e', stripes: '#a95a1c', chest: '#f6dcb4', lids: '#6a3a14' },
  cat_white: { fur: '#f3eee6', sheen: '#ffffff', lids: '#8a7a70' },
  cat_grey: { fur: '#8a909a', sheen: '#a8aeb8', lids: '#3e4248' },
  cat_tabby: { fur: '#8f6e4c', sheen: '#b08f6a', stripes: '#4e3a28', chest: '#d6c2a2', lids: '#3a2a1a' },
  cat_calico: {
    fur: '#f6f0e6',
    sheen: '#ffffff',
    patches: [
      ['#d9843a', 0.62, 0.48, 0.16, 0.16],
      ['#2e2826', 0.8, 0.62, 0.1, 0.18],
      ['#2e2826', 0.42, 0.42, 0.08, 0.12],
      ['#d9843a', 0.22, 0.42, 0.08, 0.12],
    ],
    lids: '#6a5a50',
  },
  cat_siamese: { fur: '#efe2c8', sheen: '#fbf2de', points: '#4a3428', lids: '#c9b88a' },
  cat_tuxedo: { fur: '#232021', sheen: '#3a3436', chest: '#f6f2ea', paws: '#f6f2ea', lids: '#a89a8a' },
};

/** Triangle points pulled toward their middle: the pink inside an ear. */
function inner(pts: [number, number][], k = 0.5) {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return 'M' + pts.map(([x, y]) => `${cx + (x - cx) * k} ${cy + (y - cy) * k}`).join(' L') + ' Z';
}

function catArt(c: CatCoat, w: number, h: number): { still: ReactNode; body: ReactNode } {
  const tail = c.points ?? c.fur;
  const ear1: [number, number][] = [[w * 0.1, h * 0.46], [w * 0.1, h * 0.22], [w * 0.2, h * 0.38]];
  const ear2: [number, number][] = [[w * 0.22, h * 0.38], [w * 0.3, h * 0.2], [w * 0.32, h * 0.44]];
  const tri = (pts: [number, number][]) => 'M' + pts.map(([x, y]) => `${x} ${y}`).join(' L') + ' Z';
  return {
    still: (
      <>
        <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 2} ry={3.5} fill="#000" opacity={0.3} />
        <Path d={`M${w * 0.12} ${h * 0.86} Q ${w * 0.02} ${h * 0.96} ${w * 0.3} ${h - 3} L${w * 0.86} ${h - 3} Q ${w * 1.02} ${h * 0.9} ${w * 0.8} ${h * 0.86}`} stroke={tail} strokeWidth={6} fill="none" strokeLinecap="round" />
      </>
    ),
    body: (
      <>
        <Ellipse cx={w * 0.52} cy={h * 0.62} rx={w * 0.4} ry={h * 0.36} fill={c.fur} />
        <Ellipse cx={w * 0.5} cy={h * 0.48} rx={w * 0.24} ry={h * 0.15} fill={c.sheen} opacity={0.6} />
        {c.patches?.map(([col, x, y, rx, ry], i) => <Ellipse key={i} cx={w * x} cy={h * y} rx={w * rx} ry={h * ry} fill={col} />)}
        {c.stripes &&
          [0.44, 0.54, 0.64, 0.74].map((f) => (
            <Path key={f} d={`M${w * f} ${h * 0.28} q 3 ${h * 0.12} 0 ${h * 0.26}`} stroke={c.stripes} strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={0.75} />
          ))}
        {c.chest && <Ellipse cx={w * 0.27} cy={h * 0.8} rx={w * 0.1} ry={h * 0.14} fill={c.chest} />}
        {c.paws && [0.15, 0.28].map((f) => <Ellipse key={f} cx={w * f} cy={h - 5} rx={4.5} ry={3} fill={c.paws} />)}
        <Path d={tri(ear1)} fill={c.points ?? c.fur} />
        <Path d={tri(ear2)} fill={c.points ?? c.fur} />
        <Path d={inner(ear1)} fill="#e6a3a0" opacity={0.7} />
        <Path d={inner(ear2)} fill="#e6a3a0" opacity={0.7} />
        <Circle cx={w * 0.2} cy={h * 0.6} r={h * 0.25} fill={c.fur} />
        {c.patches && <Ellipse cx={w * 0.24} cy={h * 0.46} rx={w * 0.08} ry={h * 0.09} fill={c.patches[0][0]} />}
        {c.points && <Ellipse cx={w * 0.18} cy={h * 0.64} rx={h * 0.17} ry={h * 0.16} fill={c.points} opacity={0.85} />}
        {c.chest && c.paws && <Path d={`M${w * 0.2} ${h * 0.66} L${w * 0.15} ${h * 0.85} L${w * 0.26} ${h * 0.85} Z`} fill={c.chest} />}
        {c.stripes && <Path d={`M${w * 0.17} ${h * 0.4} l 0 3 M${w * 0.21} ${h * 0.39} l 0 3.4 M${w * 0.25} ${h * 0.41} l 0 3`} stroke={c.stripes} strokeWidth={1.4} strokeLinecap="round" />}
        <Path d={`M${w * 0.12} ${h * 0.6} q 3 2 6 0 M${w * 0.22} ${h * 0.6} q 3 2 6 0`} stroke={c.lids} strokeWidth={1.1} fill="none" />
        <Path d={`M${w * 0.8} ${h * 0.82} Q ${w * 0.6} ${h * 0.98} ${w * 0.3} ${h * 0.86}`} stroke={shade(tail, -0.18)} strokeWidth={5} fill="none" strokeLinecap="round" />
        {c.stripes && <Path d={`M${w * 0.62} ${h * 0.9} l -1 4 M${w * 0.5} ${h * 0.9} l -1 4 M${w * 0.4} ${h * 0.88} l -1 4`} stroke={c.stripes} strokeWidth={1.6} opacity={0.8} />}
      </>
    ),
  };
}

// ---- dogs ----------------------------------------------------------------------------------------

type Breed = {
  w: number;
  h: number;
  fur: string;
  /** Muzzle, paws and chest. */
  light: string;
  ear: string;
  ears: 'floppy' | 'long' | 'pointy' | 'fold';
  tail: 'wrap' | 'feather' | 'whip' | 'stub' | 'curl' | 'plume' | 'pompom';
  /** A darker face (a pug's). */
  mask?: string;
  /** A black saddle on its back (a beagle's). */
  saddle?: string;
  spots?: string;
  chest?: string;
  fluffy?: boolean;
  head?: number;
  snout?: number;
  lids?: string;
};

const DOGS: Record<DogKind, Breed> = {
  dog_golden: { w: 104, h: 52, fur: '#d9a457', light: '#efc988', ear: '#c48a3e', ears: 'floppy', tail: 'feather' },
  dog_black_lab: { w: 104, h: 52, fur: '#2a2624', light: '#3d3633', ear: '#1d1a18', ears: 'floppy', tail: 'whip', lids: '#8a7a6a' },
  dog_dachshund: { w: 112, h: 38, fur: '#7a3f1d', light: '#a8643a', ear: '#5a2c12', ears: 'long', tail: 'whip', snout: 1.4, head: 1.05 },
  dog_corgi: { w: 92, h: 46, fur: '#d98a3d', light: '#fbf1e2', ear: '#d98a3d', ears: 'pointy', tail: 'stub', chest: '#fbf1e2' },
  dog_dalmatian: { w: 104, h: 50, fur: '#f6f3ee', light: '#ffffff', ear: '#2a2624', ears: 'floppy', tail: 'whip', spots: '#2a2624' },
  dog_pug: { w: 74, h: 44, fur: '#d8c09a', light: '#e6d2b0', ear: '#3a302a', ears: 'fold', tail: 'curl', mask: '#3a302a', snout: 0.6, head: 1.1, lids: '#a8988a' },
  dog_poodle: { w: 86, h: 54, fur: '#f1e8de', light: '#fbf6f0', ear: '#e6dacc', ears: 'long', tail: 'pompom', fluffy: true, snout: 1.15 },
  dog_husky: { w: 104, h: 52, fur: '#6f7780', light: '#f2f2f0', ear: '#5a616a', ears: 'pointy', tail: 'plume', mask: '#f2f2f0', chest: '#f2f2f0' },
  dog_beagle: { w: 92, h: 46, fur: '#c88a48', light: '#fbf5ea', ear: '#9a5e28', ears: 'long', tail: 'whip', saddle: '#2c2420', chest: '#fbf5ea' },
};

/** Spots for a dalmatian, as [x, y, r] fractions of the box (r of its height). */
const DOG_SPOTS: [number, number, number][] = [
  [0.45, 0.44, 0.06], [0.58, 0.36, 0.05], [0.7, 0.52, 0.065], [0.53, 0.68, 0.045], [0.84, 0.6, 0.05],
  [0.38, 0.66, 0.04], [0.65, 0.78, 0.05], [0.78, 0.4, 0.04], [0.9, 0.74, 0.04],
];

function dogArt(b: Breed): { still: ReactNode; body: ReactNode } {
  const { w, h } = b;
  const hr = h * 0.25 * (b.head ?? 1);
  const hx = hr * 1.85;
  const hy = h - hr - 5;
  const right = w - 6;
  const bcx = (hx + right) / 2 + 3;
  const brx = (right - hx) / 2 + 2;
  const bry = h * 0.33;
  const bcy = h - bry - 3;
  const snout = b.snout ?? 1;
  const mx = hx - hr * (0.75 + 0.3 * snout);
  const my = hy + hr * 0.3;
  const mrx = hr * 0.6 * snout;
  const mry = hr * 0.5;
  const lids = b.lids ?? '#2a1a12';
  const top = bcy - bry;

  let tail: ReactNode = null;
  let tailFront: ReactNode = null;
  switch (b.tail) {
    case 'wrap':
    case 'feather':
      tail = <Path d={`M${right - 2} ${bcy} Q ${w + 2} ${h - 2} ${w * 0.6} ${h - 4}`} stroke={b.fur} strokeWidth={b.tail === 'feather' ? 9 : 7} fill="none" strokeLinecap="round" />;
      if (b.tail === 'feather') tailFront = <Path d={`M${right - 4} ${h - 6} Q ${w * 0.78} ${h - 1} ${w * 0.62} ${h - 4}`} stroke={b.light} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.7} />;
      break;
    case 'whip':
      tail = <Path d={`M${right - 4} ${bcy + 2} Q ${w + 4} ${h - 4} ${w * 0.72} ${h - 3}`} stroke={b.fur} strokeWidth={4} fill="none" strokeLinecap="round" />;
      if (b.saddle) tailFront = <Circle cx={w * 0.73} cy={h - 3} r={2.4} fill={b.light} />;
      break;
    case 'stub':
      tailFront = <Ellipse cx={right - 1} cy={top + bry * 0.55} rx={4} ry={3.4} fill={b.fur} />;
      break;
    case 'curl':
      tailFront = <Path d={`M${right - 8} ${top + 5} a 5.5 5.5 0 1 1 7 6`} stroke={shade(b.fur, -0.06)} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
      break;
    case 'plume':
      tailFront = (
        <G>
          <Path d={`M${right - 2} ${bcy - 2} Q ${w + 2} ${top - 8} ${right - 26} ${top + 2}`} stroke={b.fur} strokeWidth={10} fill="none" strokeLinecap="round" />
          <Path d={`M${right - 4} ${bcy - 4} Q ${w - 2} ${top - 4} ${right - 22} ${top + 3}`} stroke={b.light} strokeWidth={3.5} fill="none" strokeLinecap="round" opacity={0.8} />
        </G>
      );
      break;
    case 'pompom':
      tailFront = (
        <G>
          <Line x1={right - 6} y1={top + 6} x2={right + 1} y2={top - 3} stroke={b.fur} strokeWidth={3} strokeLinecap="round" />
          <Circle cx={right + 1} cy={top - 5} r={6} fill={b.fur} />
          <Circle cx={right - 1} cy={top - 7} r={3} fill={b.light} opacity={0.7} />
        </G>
      );
      break;
  }

  const ears = (back: boolean): ReactNode => {
    switch (b.ears) {
      case 'pointy':
        return back ? (
          <G>
            <Path d={`M${hx - hr * 0.15} ${hy - hr * 0.7} L${hx + hr * 0.1} ${hy - hr * 1.85} L${hx + hr * 0.55} ${hy - hr * 0.55} Z`} fill={b.ear} />
            <Path d={`M${hx + hr * 0.45} ${hy - hr * 0.6} L${hx + hr * 0.8} ${hy - hr * 1.7} L${hx + hr * 1.05} ${hy - hr * 0.35} Z`} fill={shade(b.ear, -0.12)} />
            <Path d={inner([[hx - hr * 0.05, hy - hr * 0.75], [hx + hr * 0.1, hy - hr * 1.65], [hx + hr * 0.4, hy - hr * 0.65]], 0.6)} fill="#e6b0a6" opacity={0.75} />
          </G>
        ) : null;
      case 'fold':
        return back ? null : (
          <G>
            <Path d={`M${hx - hr * 0.1} ${hy - hr * 0.9} L${hx - hr * 0.65} ${hy - hr * 0.5} L${hx + hr * 0.1} ${hy - hr * 0.45} Z`} fill={b.ear} />
            <Path d={`M${hx + hr * 0.55} ${hy - hr * 0.85} L${hx + hr * 1.05} ${hy - hr * 0.35} L${hx + hr * 0.5} ${hy - hr * 0.35} Z`} fill={b.ear} />
          </G>
        );
      case 'floppy':
      case 'long': {
        if (back) return null;
        const drop = b.ears === 'long' ? 1.45 : 0.9;
        const ear = (
          <Path
            d={`M${hx + hr * 0.25} ${hy - hr * 0.85} Q ${hx + hr * 1.15} ${hy - hr * 0.6} ${hx + hr * 0.85} ${hy + hr * drop} Q ${hx + hr * 0.25} ${hy + hr * (drop - 0.55)} ${hx + hr * 0.05} ${hy - hr * 0.6} Z`}
            fill={b.ear}
          />
        );
        return b.fluffy ? (
          <G>
            {ear}
            {[0, 0.5, 1].map((t) => (
              <Circle key={t} cx={hx + hr * (0.4 + 0.45 * t)} cy={hy + hr * (-0.3 + (drop + 0.2) * t)} r={hr * 0.42} fill={b.ear} />
            ))}
          </G>
        ) : (
          ear
        );
      }
    }
  };

  return {
    still: (
      <>
        <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 2} ry={3.5} fill="#000" opacity={0.3} />
        {tail}
      </>
    ),
    body: (
      <>
        <Ellipse cx={bcx} cy={bcy} rx={brx} ry={bry} fill={b.fur} />
        {b.fluffy &&
          [200, 225, 250, 275, 300, 325, 350, 15].map((a) => {
            const r = (a * Math.PI) / 180;
            return <Circle key={a} cx={bcx + Math.cos(r) * brx * 0.9} cy={bcy + Math.sin(r) * bry * 0.9} r={bry * 0.42} fill={b.fur} />;
          })}
        <Ellipse cx={bcx + 2} cy={top + bry * 0.4} rx={brx * 0.6} ry={bry * 0.32} fill={b.fluffy ? b.light : shade(b.fur, 0.18)} opacity={0.55} />
        {b.saddle && <Ellipse cx={bcx + 6} cy={top + bry * 0.55} rx={brx * 0.62} ry={bry * 0.6} fill={b.saddle} />}
        {b.spots && DOG_SPOTS.map(([x, y, r], i) => <Circle key={i} cx={w * x} cy={h * y} r={h * r} fill={b.spots} />)}
        {tailFront}
        {ears(true)}
        {/* its front paws, and its head resting on them */}
        <Ellipse cx={hx - hr * 0.5} cy={h - 6} rx={hr * 1.2} ry={4} fill={b.light} />
        {b.chest && <Ellipse cx={hx + hr * 0.7} cy={h - hr * 0.7} rx={hr * 0.8} ry={hr * 0.75} fill={b.chest} />}
        <Ellipse cx={hx} cy={hy} rx={hr * 1.2} ry={hr} fill={b.fur} />
        {b.fluffy && <Circle cx={hx + hr * 0.1} cy={hy - hr * 0.95} r={hr * 0.6} fill={b.fur} />}
        {b.saddle && <Path d={`M${hx - hr * 0.3} ${hy - hr} Q ${hx - hr * 0.15} ${hy} ${hx - hr * 0.5} ${hy + hr * 0.7}`} stroke={b.light} strokeWidth={hr * 0.3} fill="none" strokeLinecap="round" />}
        {b.mask && b.mask === b.light && <Ellipse cx={hx - hr * 0.45} cy={hy + hr * 0.35} rx={hr * 0.75} ry={hr * 0.55} fill={b.mask} />}
        {b.mask && b.mask === b.light && <Path d={`M${hx - hr * 0.55} ${hy - hr * 0.45} q ${hr * 0.25} ${-hr * 0.2} ${hr * 0.5} 0`} stroke={b.mask} strokeWidth={2} fill="none" />}
        <Ellipse cx={mx} cy={my} rx={mrx} ry={mry} fill={b.mask && b.mask !== b.light ? b.mask : b.light} />
        {b.spots && <Circle cx={hx + hr * 0.4} cy={hy - hr * 0.3} r={h * 0.035} fill={b.spots} />}
        <Ellipse cx={mx - mrx + 2.4} cy={my - mry * 0.3} rx={2.8} ry={2.3} fill="#1e1410" />
        {b.mask && b.mask !== b.light && <Path d={`M${mx - mrx * 0.4} ${my + mry * 0.1} q ${mrx * 0.4} ${mry * 0.5} ${mrx * 0.9} 0`} stroke="#1e1410" strokeWidth={0.9} fill="none" />}
        {ears(false)}
        <Path d={`M${hx - hr * 0.45} ${hy - hr * 0.15} q 3 2 6 0`} stroke={lids} strokeWidth={1.1} fill="none" />
      </>
    ),
  };
}

// ---- other pets ----------------------------------------------------------------------------------

function bunnyArt(w: number, h: number): { still: ReactNode; body: ReactNode } {
  const fur = '#a98d76';
  const light = '#d9c6b2';
  return {
    still: <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 3} ry={3.2} fill="#000" opacity={0.3} />,
    body: (
      <>
        <Ellipse cx={w * 0.58} cy={h * 0.64} rx={w * 0.38} ry={h * 0.33} fill={fur} />
        <Ellipse cx={w * 0.6} cy={h * 0.48} rx={w * 0.22} ry={h * 0.12} fill={light} opacity={0.45} />
        <Circle cx={w * 0.93} cy={h * 0.62} r={h * 0.11} fill="#f8f4ee" />
        <Ellipse cx={w * 0.78} cy={h - 6} rx={w * 0.14} ry={4} fill={shade(fur, -0.1)} />
        <Circle cx={w * 0.3} cy={h * 0.56} r={h * 0.25} fill={fur} />
        <Ellipse cx={w * 0.2} cy={h * 0.66} rx={h * 0.1} ry={h * 0.09} fill={light} />
        <Ellipse cx={w * 0.13} cy={h * 0.62} rx={1.8} ry={1.4} fill="#d98a92" />
        {/* lop ears hanging down beside its face */}
        <Ellipse cx={w * 0.42} cy={h * 0.58} rx={h * 0.1} ry={h * 0.26} fill={shade(fur, -0.12)} transform={`rotate(-14 ${w * 0.42} ${h * 0.58})`} />
        <Ellipse cx={w * 0.42} cy={h * 0.6} rx={h * 0.05} ry={h * 0.18} fill="#d9a8a0" opacity={0.55} transform={`rotate(-14 ${w * 0.42} ${h * 0.6})`} />
        <Path d={`M${w * 0.2} ${h * 0.5} q 2.5 1.8 5 0`} stroke="#3a2a20" strokeWidth={1} fill="none" />
        <Ellipse cx={w * 0.24} cy={h - 5} rx={w * 0.11} ry={3.4} fill={light} />
      </>
    ),
  };
}

function tortoiseArt(w: number, h: number): { still: ReactNode; body: ReactNode } {
  const shell = '#7a6a3a';
  const plate = '#a08a48';
  const skin = '#9aa06a';
  return {
    still: (
      <>
        <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 3} ry={3.2} fill="#000" opacity={0.3} />
        {[0.3, 0.72].map((f) => <Ellipse key={f} cx={w * f} cy={h - 5} rx={6} ry={4} fill={skin} />)}
      </>
    ),
    body: (
      <>
        <Path d={`M${w * 0.16} ${h * 0.84} Q ${w * 0.18} ${h * 0.08} ${w * 0.52} ${h * 0.1} Q ${w * 0.88} ${h * 0.1} ${w * 0.9} ${h * 0.84} Z`} fill={shell} />
        {[[0.36, 0.44], [0.52, 0.32], [0.68, 0.44], [0.44, 0.66], [0.6, 0.66]].map(([x, y]) => (
          <Path key={`${x}${y}`} d={`M${w * x - 6} ${h * y} l3 -5 h6 l3 5 l-3 5 h-6 Z`} fill={plate} stroke={shade(shell, -0.3)} strokeWidth={0.8} />
        ))}
        <Path d={`M${w * 0.14} ${h * 0.84} L${w * 0.92} ${h * 0.84}`} stroke={shade(plate, 0.1)} strokeWidth={2.5} strokeLinecap="round" />
        {/* its head, poking out from under the shell */}
        <Path d={`M${w * 0.2} ${h * 0.58} Q ${w * 0.04} ${h * 0.44} ${w * 0.01} ${h * 0.64} Q ${w * 0.02} ${h * 0.82} ${w * 0.2} ${h * 0.82} Z`} fill={skin} />
        <Path d={`M${w * 0.05} ${h * 0.58} q 2.4 1.6 4.8 0`} stroke="#2a2a1a" strokeWidth={1} fill="none" />
        <Path d={`M${w * 0.02} ${h * 0.7} q 3 1.4 6 0.4`} stroke={shade(skin, -0.3)} strokeWidth={0.8} fill="none" />
      </>
    ),
  };
}

function hedgehogArt(w: number, h: number): { still: ReactNode; body: ReactNode } {
  const spines = '#6a5440';
  const tips = '#d8c8b0';
  const n = 9;
  const spikes = Array.from({ length: n }, (_, i) => {
    const a = Math.PI * (1.05 + (0.95 * i) / (n - 1));
    const x = w * 0.58 + Math.cos(a) * w * 0.36;
    const y = h * 0.7 + Math.sin(a) * h * 0.56;
    const x2 = w * 0.58 + Math.cos(a) * w * 0.46;
    const y2 = h * 0.7 + Math.sin(a) * h * 0.72;
    return `M${x - 3} ${y} L${x2} ${y2} L${x + 3} ${y}`;
  }).join(' ');
  return {
    still: <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 3} ry={3} fill="#000" opacity={0.3} />,
    body: (
      <>
        <Path d={spikes} fill={spines} />
        <Ellipse cx={w * 0.58} cy={h * 0.68} rx={w * 0.36} ry={h * 0.5} fill={spines} />
        {[[0.5, 0.4], [0.64, 0.34], [0.76, 0.48], [0.58, 0.56], [0.44, 0.58], [0.72, 0.66]].map(([x, y]) => (
          <Path key={`${x}${y}`} d={`M${w * x} ${h * y} l2 -4`} stroke={tips} strokeWidth={1.2} strokeLinecap="round" />
        ))}
        <Path d={`M${w * 0.3} ${h * 0.5} Q ${w * 0.06} ${h * 0.66} ${w * 0.04} ${h * 0.82} Q ${w * 0.2} ${h * 0.96} ${w * 0.36} ${h * 0.92} Z`} fill="#e4d2b8" />
        <Circle cx={w * 0.05} cy={h * 0.8} r={2} fill="#1e1410" />
        <Path d={`M${w * 0.16} ${h * 0.7} q 2 1.4 4 0`} stroke="#3a2a1a" strokeWidth={1} fill="none" />
      </>
    ),
  };
}

/** A tall stand with a crossbar, for a bird to perch on. */
function perch(w: number, h: number, barY: number, metal: string) {
  return (
    <G>
      <Ellipse cx={w / 2} cy={h - 2} rx={w * 0.36} ry={3.2} fill="#000" opacity={0.3} />
      <Path d={`M${w * 0.22} ${h - 3} Q ${w / 2} ${h - 14} ${w * 0.78} ${h - 3} Z`} fill={metal} stroke={shade(metal, -0.35)} strokeWidth={1} />
      <Rect x={w / 2 - 2} y={barY} width={4} height={h - barY - 8} fill={metal} />
      <Rect x={w * 0.1} y={barY - 2} width={w * 0.8} height={4} rx={2} fill={metal} stroke={shade(metal, -0.35)} strokeWidth={0.6} />
      <Circle cx={w * 0.1} cy={barY} r={3} fill={metal} />
      <Circle cx={w * 0.9} cy={barY} r={3} fill={metal} />
    </G>
  );
}

function parrotArt(w: number, h: number, id: (n: string) => string): { still: ReactNode; body: ReactNode; defs: ReactNode } {
  const barY = h * 0.42;
  const cx = w * 0.46;
  return {
    defs: (
      <LinearGradient id={id('macaw')} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#e0302a" />
        <Stop offset="1" stopColor="#b01e22" />
      </LinearGradient>
    ),
    still: (
      <>
        {perch(w, h, barY, '#c9a24a')}
        {/* its long tail hangs down behind the bar */}
        <Path d={`M${cx + 2} ${barY - 6} L${cx + 10} ${barY + 54} L${cx + 15} ${barY + 52} L${cx + 8} ${barY - 6} Z`} fill="#2a5cc0" />
        <Path d={`M${cx - 2} ${barY - 6} L${cx + 3} ${barY + 46} L${cx + 8} ${barY + 44} L${cx + 4} ${barY - 6} Z`} fill="#c8282a" />
      </>
    ),
    body: (
      <>
        <Ellipse cx={cx} cy={barY - 18} rx={w * 0.2} ry={20} fill={`url(#${id('macaw')})`} />
        {/* its wing: red, yellow and blue */}
        <Path d={`M${cx + 2} ${barY - 32} Q ${cx + 16} ${barY - 24} ${cx + 12} ${barY + 2} Q ${cx + 2} ${barY - 10} ${cx + 2} ${barY - 32} Z`} fill="#f2c230" />
        <Path d={`M${cx + 5} ${barY - 18} Q ${cx + 15} ${barY - 10} ${cx + 12} ${barY + 4} Q ${cx + 4} ${barY - 4} ${cx + 5} ${barY - 18} Z`} fill="#2a5cc0" />
        <Circle cx={cx - 2} cy={barY - 42} r={11} fill="#e0302a" />
        <Ellipse cx={cx - 6} cy={barY - 41} rx={5.5} ry={6} fill="#f6f0e6" />
        <Path d={`M${cx - 9} ${barY - 41} q 2 1.4 4 0`} stroke="#2a1a12" strokeWidth={1} fill="none" />
        <Path d={`M${cx - 10} ${barY - 46} Q ${cx - 22} ${barY - 44} ${cx - 18} ${barY - 34} Q ${cx - 15} ${barY - 38} ${cx - 10} ${barY - 37} Z`} fill="#2a2420" />
        <Path d={`M${cx - 10} ${barY - 46} Q ${cx - 20} ${barY - 45} ${cx - 18} ${barY - 38}`} stroke="#e8e0d0" strokeWidth={1.2} fill="none" />
        {/* its feet round the bar */}
        {[-4, 4].map((dx) => <Path key={dx} d={`M${cx + dx - 3} ${barY - 1} q 3 5 6 0`} stroke="#7a6a6a" strokeWidth={2} fill="none" />)}
      </>
    ),
  };
}

// ---- magical creatures ---------------------------------------------------------------------------

const DRAGONS: Record<'dragon_emerald' | 'dragon_ruby' | 'dragon_midnight', { scales: string; belly: string; wing: string; horn: string }> = {
  dragon_emerald: { scales: '#2f8a5a', belly: '#c8d88a', wing: '#1f6a44', horn: '#efe6cc' },
  dragon_ruby: { scales: '#a8283a', belly: '#f0c07a', wing: '#7a1a2a', horn: '#2a2020' },
  dragon_midnight: { scales: '#2e3a78', belly: '#9ab0e0', wing: '#5a3a8a', horn: '#e6d28a' },
};

function dragonArt(kind: keyof typeof DRAGONS, w: number, h: number): { still: ReactNode; body: ReactNode } {
  const d = DRAGONS[kind];
  const bcx = w * 0.58;
  const bcy = h * 0.62;
  const brx = w * 0.32;
  const bry = h * 0.32;
  const top = bcy - bry;
  const spines = Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI * (1.15 + i * 0.11);
    const x = bcx + Math.cos(a) * brx;
    const y = bcy + Math.sin(a) * bry;
    return `M${x - 4} ${y + 2} L${x + Math.cos(a) * 6} ${y + Math.sin(a) * 9} L${x + 4} ${y + 2} Z`;
  }).join(' ');
  return {
    still: (
      <>
        <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 4} ry={4} fill="#000" opacity={0.3} />
        {/* the tail sweeps round behind it and along the floor in front, to a spade at the tip */}
        <Path d={`M${bcx + brx - 6} ${bcy + 6} Q ${w + 4} ${h - 2} ${w * 0.7} ${h - 5} L${w * 0.36} ${h - 5}`} stroke={d.scales} strokeWidth={9} fill="none" strokeLinecap="round" />
        <Path d={`M${w * 0.38} ${h - 5} l -8 -6 l -6 6 l 6 6 Z`} fill={shade(d.scales, -0.15)} />
      </>
    ),
    body: (
      <>
        <Path d={spines} fill={d.horn} opacity={0.9} />
        <Ellipse cx={bcx} cy={bcy} rx={brx} ry={bry} fill={d.scales} />
        {/* scales along its back */}
        {[0.42, 0.52, 0.62, 0.72].map((f, i) => (
          <Path key={f} d={`M${w * f - 5} ${top + 10 + (i % 2) * 3} q 5 5 10 0`} stroke={shade(d.scales, -0.25)} strokeWidth={1.2} fill="none" />
        ))}
        {/* the folded wing */}
        <Path d={`M${bcx - brx * 0.4} ${top + 8} L${bcx + brx * 0.2} ${top - 12} L${bcx + brx * 0.8} ${top + 4} Q ${bcx + brx * 0.55} ${bcy + 2} ${bcx + brx * 0.25} ${bcy + 6} Q ${bcx} ${bcy - 4} ${bcx - brx * 0.4} ${top + 8} Z`} fill={d.wing} />
        <Path d={`M${bcx + brx * 0.2} ${top - 12} L${bcx + brx * 0.25} ${bcy + 6} M${bcx + brx * 0.2} ${top - 12} L${bcx - brx * 0.05} ${bcy - 2} M${bcx + brx * 0.2} ${top - 12} L${bcx + brx * 0.55} ${bcy}`} stroke={shade(d.wing, -0.3)} strokeWidth={1.4} />
        <Circle cx={bcx + brx * 0.2} cy={top - 12} r={2.4} fill={d.horn} />
        <Ellipse cx={bcx + brx * 0.55} cy={bcy + bry * 0.35} rx={brx * 0.35} ry={bry * 0.55} fill={shade(d.scales, -0.1)} />
        <Path d={`M${bcx + brx * 0.3} ${h - 4} l -4 -3 m 4 3 l 0 -4 m 0 4 l 4 -3`} stroke={d.horn} strokeWidth={1.4} />
        {/* neck down to its head, resting on the floor */}
        <Path d={`M${bcx - brx * 0.7} ${bcy - bry * 0.5} Q ${w * 0.3} ${h * 0.5} ${w * 0.22} ${h * 0.7} L${w * 0.24} ${h - 6} Q ${w * 0.36} ${h - 4} ${bcx - brx * 0.6} ${bcy + bry * 0.7} Z`} fill={d.scales} />
        <Path d={`M${w * 0.26} ${h - 7} Q ${w * 0.34} ${h * 0.74} ${bcx - brx * 0.8} ${bcy + bry * 0.2}`} stroke={d.belly} strokeWidth={5} fill="none" opacity={0.85} />
        <Ellipse cx={w * 0.24} cy={h - 7} rx={w * 0.08} ry={4} fill={shade(d.scales, -0.12)} />
        <Path d={`M${w * 0.28} ${h * 0.66} Q ${w * 0.18} ${h * 0.56} ${w * 0.05} ${h * 0.72} Q ${w * 0.02} ${h * 0.8} ${w * 0.08} ${h * 0.84} L${w * 0.28} ${h * 0.86} Z`} fill={d.scales} />
        <Path d={`M${w * 0.04} ${h * 0.79} L${w * 0.26} ${h * 0.82}`} stroke={shade(d.scales, -0.35)} strokeWidth={1} />
        <Circle cx={w * 0.06} cy={h * 0.74} r={1.3} fill="#1a1010" />
        <Path d={`M${w * 0.14} ${h * 0.68} q 3 2 6 0`} stroke="#1a1010" strokeWidth={1.2} fill="none" />
        {/* horns sweeping back */}
        <Path d={`M${w * 0.2} ${h * 0.62} Q ${w * 0.26} ${h * 0.42} ${w * 0.36} ${h * 0.4} Q ${w * 0.28} ${h * 0.48} ${w * 0.24} ${h * 0.64} Z`} fill={d.horn} />
        <Path d={`M${w * 0.24} ${h * 0.64} Q ${w * 0.32} ${h * 0.5} ${w * 0.4} ${h * 0.5} Q ${w * 0.32} ${h * 0.56} ${w * 0.28} ${h * 0.68} Z`} fill={shade(d.horn, -0.15)} />
      </>
    ),
  };
}

function griffinArt(w: number, h: number): { still: ReactNode; body: ReactNode } {
  const lion = '#c89a5a';
  const feathers = '#f3eee4';
  const wing = '#7a5232';
  const beak = '#e8b23a';
  const bcy = h * 0.66;
  return {
    still: (
      <>
        <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 4} ry={4} fill="#000" opacity={0.3} />
        <Path d={`M${w * 0.88} ${bcy} Q ${w + 2} ${h - 4} ${w * 0.66} ${h - 4}`} stroke={lion} strokeWidth={4} fill="none" strokeLinecap="round" />
        <Ellipse cx={w * 0.64} cy={h - 4} rx={5} ry={3.6} fill={shade(lion, -0.35)} />
      </>
    ),
    body: (
      <>
        <Ellipse cx={w * 0.6} cy={bcy} rx={w * 0.32} ry={h * 0.3} fill={lion} />
        <Ellipse cx={w * 0.78} cy={bcy + 6} rx={w * 0.12} ry={h * 0.22} fill={shade(lion, -0.08)} />
        <Ellipse cx={w * 0.78} cy={h - 5} rx={w * 0.1} ry={4} fill={shade(lion, 0.1)} />
        {/* the folded wing, feathered */}
        <Path d={`M${w * 0.36} ${h * 0.42} Q ${w * 0.56} ${h * 0.12} ${w * 0.84} ${h * 0.34} Q ${w * 0.8} ${h * 0.6} ${w * 0.62} ${h * 0.7} Q ${w * 0.46} ${h * 0.66} ${w * 0.36} ${h * 0.42} Z`} fill={wing} />
        {[0.46, 0.56, 0.66, 0.76].map((f, i) => (
          <Path key={f} d={`M${w * f} ${h * (0.36 + i * 0.03)} q ${w * 0.03} ${h * 0.14} ${-w * 0.02} ${h * 0.26}`} stroke={shade(wing, 0.25)} strokeWidth={1.2} fill="none" />
        ))}
        {/* the eagle's chest and talons in front */}
        <Ellipse cx={w * 0.33} cy={h * 0.7} rx={w * 0.13} ry={h * 0.24} fill={feathers} />
        {[0.22, 0.34].map((f) => (
          <G key={f}>
            <Ellipse cx={w * f} cy={h - 6} rx={w * 0.06} ry={4} fill="#e8b23a" />
            <Path d={`M${w * f - 6} ${h - 4} l -2 2 M${w * f - 2} ${h - 3} l -1 2.4 M${w * f + 2} ${h - 3} l 0 2.4`} stroke="#2a2018" strokeWidth={1.2} />
          </G>
        ))}
        {/* its head held up, eyes closed, with tufted ears */}
        <Path d={`M${w * 0.24} ${h * 0.6} Q ${w * 0.2} ${h * 0.3} ${w * 0.28} ${h * 0.2} L${w * 0.4} ${h * 0.5} Z`} fill={feathers} />
        <Circle cx={w * 0.24} cy={h * 0.24} r={h * 0.15} fill={feathers} />
        <Path d={`M${w * 0.26} ${h * 0.12} L${w * 0.3} ${h * 0.02} L${w * 0.32} ${h * 0.14} Z M${w * 0.3} ${h * 0.14} L${w * 0.36} ${h * 0.06} L${w * 0.35} ${h * 0.18} Z`} fill={shade(feathers, -0.12)} />
        <Path d={`M${w * 0.16} ${h * 0.2} Q ${w * 0.08} ${h * 0.22} ${w * 0.1} ${h * 0.34} Q ${w * 0.13} ${h * 0.29} ${w * 0.17} ${h * 0.3} Z`} fill={beak} />
        <Path d={`M${w * 0.2} ${h * 0.22} q 2.5 2 5 0`} stroke="#2a2018" strokeWidth={1.2} fill="none" />
        <Path d={`M${w * 0.19} ${h * 0.19} l 6 -1`} stroke={shade(feathers, -0.3)} strokeWidth={1} />
      </>
    ),
  };
}

function unicornArt(w: number, h: number, id: (n: string) => string): { still: ReactNode; body: ReactNode; defs: ReactNode } {
  const coat = '#f8f5f2';
  const shadeCoat = '#e2dce6';
  const mane = ['#f4a6c8', '#c7a6f0', '#9ccaf2', '#a8e6cf'];
  const hoof = '#d9b65a';
  const bcy = h * 0.7;
  return {
    defs: (
      <LinearGradient id={id('horn')} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor="#fff2b8" />
        <Stop offset="1" stopColor="#d1a23e" />
      </LinearGradient>
    ),
    still: (
      <>
        <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 4} ry={4} fill="#000" opacity={0.3} />
        {mane.map((c, i) => (
          <Path key={c} d={`M${w * 0.9} ${bcy - 6 + i * 2} Q ${w + 4} ${h - 6} ${w * (0.82 - i * 0.03)} ${h - 3}`} stroke={c} strokeWidth={3.4} fill="none" strokeLinecap="round" />
        ))}
      </>
    ),
    body: (
      <>
        <Ellipse cx={w * 0.6} cy={bcy} rx={w * 0.32} ry={h * 0.26} fill={coat} />
        <Ellipse cx={w * 0.62} cy={bcy + 8} rx={w * 0.26} ry={h * 0.14} fill={shadeCoat} opacity={0.6} />
        {/* legs folded under, with golden hooves */}
        {[[0.42, 0], [0.8, 1]].map(([f, back]) => (
          <G key={f}>
            <Path d={`M${w * f} ${h - 14} Q ${w * (f - 0.08)} ${h - 12} ${w * (f - 0.08)} ${h - 6} L${w * (f - 0.02)} ${h - 5}`} stroke={back ? shadeCoat : coat} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Ellipse cx={w * (f - 0.005)} cy={h - 5} rx={3.6} ry={3} fill={hoof} />
          </G>
        ))}
        {/* the neck and head held up */}
        <Path d={`M${w * 0.44} ${bcy - 4} Q ${w * 0.3} ${h * 0.44} ${w * 0.3} ${h * 0.28} L${w * 0.44} ${h * 0.3} Q ${w * 0.46} ${h * 0.5} ${w * 0.56} ${bcy - 10} Z`} fill={coat} />
        <Path d={`M${w * 0.36} ${h * 0.22} Q ${w * 0.22} ${h * 0.2} ${w * 0.14} ${h * 0.34} Q ${w * 0.12} ${h * 0.44} ${w * 0.2} ${h * 0.44} Q ${w * 0.32} ${h * 0.42} ${w * 0.4} ${h * 0.36} Z`} fill={coat} />
        <Ellipse cx={w * 0.16} cy={h * 0.4} rx={w * 0.04} ry={h * 0.05} fill="#f0d8de" />
        <Circle cx={w * 0.145} cy={h * 0.39} r={1} fill="#8a6a70" />
        <Path d={`M${w * 0.24} ${h * 0.29} q 3 2 6 0`} stroke="#5a4a5a" strokeWidth={1.2} fill="none" />
        <Path d={`M${w * 0.24} ${h * 0.29} l -1 2 M${w * 0.27} ${h * 0.305} l -0.4 2.2 M${w * 0.3} ${h * 0.29} l 0.6 2`} stroke="#5a4a5a" strokeWidth={0.8} />
        <Path d={`M${w * 0.35} ${h * 0.2} L${w * 0.38} ${h * 0.08} L${w * 0.4} ${h * 0.22} Z`} fill={coat} stroke={shadeCoat} strokeWidth={0.8} />
        {/* the spiral horn */}
        <Path d={`M${w * 0.27} ${h * 0.2} L${w * 0.2} ${h * 0.0} L${w * 0.31} ${h * 0.18} Z`} fill={`url(#${id('horn')})`} />
        {[0.05, 0.1, 0.15].map((f) => <Line key={f} x1={w * (0.21 + f * 0.22)} y1={h * f + 1} x2={w * (0.24 + f * 0.3)} y2={h * f - 1} stroke="#b08a2e" strokeWidth={0.8} />)}
        {/* the mane, in pastel strands down its neck */}
        {mane.map((c, i) => (
          <Path key={c} d={`M${w * (0.36 + i * 0.02)} ${h * 0.16} Q ${w * (0.5 + i * 0.02)} ${h * 0.3} ${w * (0.46 + i * 0.03)} ${h * (0.5 + i * 0.04)}`} stroke={c} strokeWidth={4} fill="none" strokeLinecap="round" />
        ))}
      </>
    ),
  };
}

function kitsuneArt(w: number, h: number): { still: ReactNode; body: ReactNode } {
  const fur = '#f6f0e6';
  const tip = '#e8a24a';
  const mark = '#c83a3a';
  const base = { x: w * 0.74, y: h * 0.7 };
  return {
    still: (
      <>
        <Ellipse cx={w / 2} cy={h - 2} rx={w / 2 - 4} ry={3.6} fill="#000" opacity={0.3} />
        {/* nine tails fanned out behind */}
        {Array.from({ length: 9 }, (_, i) => {
          const a = -150 + i * 15;
          const r = (a * Math.PI) / 180;
          const len = h * 0.62;
          const x = base.x + Math.cos(r) * len * 0.55;
          const y = base.y + Math.sin(r) * len * 0.55;
          const tx = base.x + Math.cos(r) * len * 0.92;
          const ty = base.y + Math.sin(r) * len * 0.92;
          return (
            <G key={i}>
              <Ellipse cx={x} cy={y} rx={len * 0.5} ry={h * 0.085} fill={fur} stroke="#e0d6c6" strokeWidth={0.6} transform={`rotate(${a} ${x} ${y})`} />
              <Ellipse cx={tx} cy={ty} rx={len * 0.13} ry={h * 0.07} fill={tip} transform={`rotate(${a} ${tx} ${ty})`} />
            </G>
          );
        })}
      </>
    ),
    body: (
      <>
        <Ellipse cx={w * 0.56} cy={h * 0.74} rx={w * 0.28} ry={h * 0.22} fill={fur} />
        <Ellipse cx={w * 0.3} cy={h - 5} rx={w * 0.12} ry={3.6} fill={fur} stroke="#e0d6c6" strokeWidth={0.6} />
        <Path d={`M${w * 0.16} ${h * 0.56} L${w * 0.18} ${h * 0.3} L${w * 0.25} ${h * 0.5} Z M${w * 0.27} ${h * 0.5} L${w * 0.33} ${h * 0.3} L${w * 0.36} ${h * 0.56} Z`} fill={fur} />
        <Path d={`M${w * 0.18} ${h * 0.31} L${w * 0.2} ${h * 0.4} M${w * 0.33} ${h * 0.31} L${w * 0.33} ${h * 0.4}`} stroke={mark} strokeWidth={2} strokeLinecap="round" />
        <Ellipse cx={w * 0.27} cy={h * 0.66} rx={w * 0.12} ry={h * 0.17} fill={fur} />
        <Path d={`M${w * 0.18} ${h * 0.62} Q ${w * 0.06} ${h * 0.72} ${w * 0.06} ${h * 0.78} Q ${w * 0.14} ${h * 0.8} ${w * 0.22} ${h * 0.76} Z`} fill={fur} />
        <Circle cx={w * 0.065} cy={h * 0.77} r={1.6} fill="#2a1a1a" />
        <Path d={`M${w * 0.18} ${h * 0.62} q 3 2 6 0`} stroke={mark} strokeWidth={1.4} fill="none" />
        <Path d={`M${w * 0.27} ${h * 0.53} l 0 4`} stroke={mark} strokeWidth={1.6} strokeLinecap="round" />
      </>
    ),
  };
}

function phoenixArt(w: number, h: number, id: (n: string) => string): { still: ReactNode; body: ReactNode; defs: ReactNode; flames: [number, number, number][] } {
  const barY = h * 0.5;
  const cx = w * 0.46;
  const tail = (dx: number, len: number, c: string) => (
    <Path key={`${dx}${c}`} d={`M${cx + 4} ${barY - 6} Q ${cx + dx} ${barY + len * 0.5} ${cx + dx * 1.4} ${barY + len} Q ${cx + dx * 0.6} ${barY + len * 0.5} ${cx} ${barY - 4} Z`} fill={c} />
  );
  return {
    defs: (
      <>
        <LinearGradient id={id('plume')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ff5a1f" />
          <Stop offset="0.6" stopColor="#ffb02a" />
          <Stop offset="1" stopColor="#ffe68a" />
        </LinearGradient>
        <RadialGradient id={id('glow')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#ffb040" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#ffb040" stopOpacity={0} />
        </RadialGradient>
      </>
    ),
    still: (
      <>
        <Circle cx={cx} cy={barY - 26} r={w * 0.62} fill={`url(#${id('glow')})`} />
        {perch(w, h, barY, '#d1a23e')}
        {tail(-10, 62, `url(#${id('plume')})`)}
        {tail(14, 68, `url(#${id('plume')})`)}
        {tail(2, 74, `url(#${id('plume')})`)}
      </>
    ),
    body: (
      <>
        <Ellipse cx={cx} cy={barY - 16} rx={w * 0.17} ry={18} fill="#e8401c" />
        <Path d={`M${cx - 2} ${barY - 30} Q ${cx + 22} ${barY - 26} ${cx + 16} ${barY + 2} Q ${cx + 4} ${barY - 8} ${cx - 2} ${barY - 30} Z`} fill="#ff8a1f" />
        <Path d={`M${cx + 4} ${barY - 20} Q ${cx + 16} ${barY - 14} ${cx + 14} ${barY - 2}`} stroke="#ffd24a" strokeWidth={1.4} fill="none" />
        <Circle cx={cx - 3} cy={barY - 38} r={9} fill="#ff6a1f" />
        <Path d={`M${cx - 11} ${barY - 40} L${cx - 19} ${barY - 36} L${cx - 11} ${barY - 34} Z`} fill="#e8b23a" />
        <Path d={`M${cx - 8} ${barY - 39} q 2 1.4 4 0`} stroke="#5a1a0a" strokeWidth={1} fill="none" />
        {/* a crest of flame-feathers */}
        {[[-4, -56], [1, -58], [6, -54]].map(([dx, dy]) => (
          <Path key={dx} d={`M${cx - 3} ${barY - 44} Q ${cx + dx - 3} ${barY + dy + 6} ${cx + dx} ${barY + dy} Q ${cx + dx + 2} ${barY + dy + 8} ${cx + 1} ${barY - 44} Z`} fill="#ffb02a" />
        ))}
        {[-4, 4].map((dx) => <Path key={dx} d={`M${cx + dx - 3} ${barY - 1} q 3 5 6 0`} stroke="#8a5a2a" strokeWidth={2} fill="none" />)}
      </>
    ),
    // flames flickering at the tips of its tail and crest: [x, y, size]
    flames: [
      [cx + 2 * 1.4, barY + 74, 9],
      [cx - 10 * 1.4, barY + 62, 8],
      [cx + 14 * 1.4, barY + 68, 8],
      [cx + 1, barY - 60, 7],
    ],
  };
}

// ---- sizes and drawing ---------------------------------------------------------------------------

export const PET_SIZE: Record<PetKind, { w: number; h: number }> = {
  cat_ginger: CAT_BOX,
  cat_white: CAT_BOX,
  cat_grey: CAT_BOX,
  cat_tabby: CAT_BOX,
  cat_calico: CAT_BOX,
  cat_siamese: CAT_BOX,
  cat_tuxedo: CAT_BOX,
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

/** Something that breathes: a still part (shadow, tail on the floor), a body that rises and falls, and anything moving over it. */
function Breathing({ w, h, scale, ms = 3800, amount = 0.045, still, body, defs, over }: { w: number; h: number; scale: number; ms?: number; amount?: number; still: ReactNode; body: ReactNode; defs?: ReactNode; over?: ReactNode }) {
  const t = useLoop(ms);
  const box = { position: 'absolute' as const, left: 0, top: 0, width: w * scale, height: h * scale };
  return (
    <>
      <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={[box, { overflow: 'visible' }]}>
        {defs && <Defs>{defs}</Defs>}
        {still}
      </Svg>
      <Animated.View style={[box, { transformOrigin: '50% 100%', transform: [{ scaleY: t.interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 1 + amount, 1] }) }] }]}>
        <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
          {defs && <Defs>{defs}</Defs>}
          {body}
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
              opacity: p.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.5, 0] }),
              transform: [
                { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, -24 * scale] }) },
                { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [0, -6 * scale] }) },
                { scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.8] }) },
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
        <Ellipse cx={w / 2} cy={h - 2} rx={w * 0.36} ry={3.2} fill="#000" opacity={0.3} />
        <Circle cx={w / 2} cy={h * 0.54} r={w * 0.44} fill={`url(#water${uid})`} />
        <Path d={`M${w * 0.18} ${h * 0.86} Q ${w / 2} ${h * 0.96} ${w * 0.82} ${h * 0.86} L${w * 0.78} ${h * 0.92} Q ${w / 2} ${h} ${w * 0.22} ${h * 0.92} Z`} fill="#c8a878" />
        {[0.3, 0.42, 0.6, 0.7].map((f) => <Circle key={f} cx={w * f} cy={h * 0.9} r={1.8} fill={['#e0c8a0', '#a08060', '#f0e0c0', '#8a7058'][Math.round(f * 10) % 4]} />)}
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
        <Svg width={fw * scale} height={10 * scale} viewBox={`0 0 ${fw} 10`}>
          <Path d="M11 5 L16 1.5 L15 5 L16 8.5 Z" fill="#ff8a2a" />
          <Ellipse cx={7} cy={5} rx={6} ry={3.6} fill="#ff7a1a" />
          <Path d="M6 1.8 Q 8 0 9 2" fill="#ff9a3a" />
          <Circle cx={3.4} cy={4.4} r={0.9} fill="#1a1010" />
        </Svg>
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

/** One of the pets or magical creatures, alive. */
export function Pet({ kind, scale }: { kind: PetKind; scale: number }) {
  const uid = useId().replace(/:/g, '');
  const id = (n: string) => `${n}${uid}`;
  const { w, h } = PET_SIZE[kind];
  if (kind in CATS) return <Breathing w={w} h={h} scale={scale} ms={3600} {...catArt(CATS[kind as CatKind], w, h)} />;
  if (kind in DOGS) return <Breathing w={w} h={h} scale={scale} ms={4200} {...dogArt(DOGS[kind as DogKind])} />;
  if (kind in DRAGONS) {
    const art = dragonArt(kind as keyof typeof DRAGONS, w, h);
    return <Breathing w={w} h={h} scale={scale} ms={5200} amount={0.05} {...art} over={<Smoke x={w * 0.04} y={h * 0.72} scale={scale} />} />;
  }
  switch (kind) {
    case 'bunny':
      return <Breathing w={w} h={h} scale={scale} ms={2400} amount={0.04} {...bunnyArt(w, h)} />;
    case 'tortoise':
      return <Breathing w={w} h={h} scale={scale} ms={6000} amount={0.025} {...tortoiseArt(w, h)} />;
    case 'hedgehog':
      return <Breathing w={w} h={h} scale={scale} ms={3000} amount={0.05} {...hedgehogArt(w, h)} />;
    case 'parrot':
      return <Breathing w={w} h={h} scale={scale} ms={3000} amount={0.012} {...parrotArt(w, h, id)} />;
    case 'goldfish':
      return <Goldfish w={w} h={h} scale={scale} />;
    case 'griffin':
      return <Breathing w={w} h={h} scale={scale} ms={4800} amount={0.03} {...griffinArt(w, h)} />;
    case 'unicorn':
      return (
        <Breathing
          w={w}
          h={h}
          scale={scale}
          ms={4600}
          amount={0.03}
          {...unicornArt(w, h, id)}
          over={<Sparkles scale={scale} spots={[[w * 0.12, h * 0.04], [w * 0.3, h * -0.04], [w * 0.16, h * 0.18], [w * 0.36, h * 0.1], [w * 0.08, h * 0.24]]} />}
        />
      );
    case 'kitsune':
      return <Breathing w={w} h={h} scale={scale} ms={4000} amount={0.04} {...kitsuneArt(w, h)} over={<FoxFire scale={scale} spots={[[w * 0.06, h * 0.28], [w * 0.94, h * 0.2]]} />} />;
    case 'phoenix': {
      const { flames, ...art } = phoenixArt(w, h, id);
      return <Breathing w={w} h={h} scale={scale} ms={3200} amount={0.015} {...art} over={<PhoenixFlames flames={flames} scale={scale} />} />;
    }
  }
  return null;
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
