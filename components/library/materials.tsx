// Shared materials for the drawn furniture: wood with real grain, light falling across a surface,
// and soft shadows. Put the result of `woodDefs`/`lightDefs` inside an <Svg>'s <Defs>, then fill
// shapes with the ids they return.
import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ellipse, G, Image as SvgImage, LinearGradient, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';

import { shade } from '@/lib/design';

type Wood = { base: string; dark: string; light: string };

/** Tiny deterministic random source, so grain doesn't move between renders. */
function seeded(seed: number) {
  let t = Math.floor(seed) >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const TILE_W = 54;
const TILE_H = 180;

/** One tile of long-grain wood running top to bottom; it repeats seamlessly in both directions. */
function grainTile(wood: Wood, seed: number): ReactNode[] {
  const r = seeded(seed);
  const out: ReactNode[] = [<Rect key="bg" x={0} y={0} width={TILE_W} height={TILE_H} fill={wood.base} />];
  // broad bands of lighter and darker wood
  for (let i = 0; i < 4; i++) {
    const x = r() * TILE_W;
    const w = 6 + r() * 12;
    out.push(<Rect key={`band${i}`} x={x - w / 2} y={0} width={w} height={TILE_H} fill={r() < 0.5 ? wood.dark : wood.light} opacity={0.1 + r() * 0.12} />);
  }
  // grain lines: gentle waves whose period divides the tile height, so the tile repeats cleanly
  const n = 11;
  for (let i = 0; i < n; i++) {
    const x0 = 2 + (i + r() * 0.8) * ((TILE_W - 4) / n);
    const amp = 0.8 + r() * 2.6;
    const k = 1 + Math.floor(r() * 2);
    const ph = r() * Math.PI * 2;
    let d = '';
    for (let y = 0; y <= TILE_H; y += 6) {
      const x = x0 + amp * Math.sin((y / TILE_H) * Math.PI * 2 * k + ph);
      d += `${y === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y}`;
    }
    const light = r() < 0.22;
    out.push(<Path key={`g${i}`} d={d} fill="none" stroke={light ? wood.light : shade(wood.dark, -0.15)} strokeOpacity={light ? 0.3 : 0.25 + r() * 0.3} strokeWidth={0.7 + r() * 1.5} />);
  }
  // pores: short dark flecks along the grain
  for (let i = 0; i < 26; i++) {
    const x = r() * TILE_W;
    const y = r() * TILE_H;
    out.push(<Rect key={`p${i}`} x={x} y={y} width={0.6} height={2 + r() * 4} fill={wood.dark} opacity={0.25} />);
  }
  return out;
}

/**
 * Defs for one wood: `grain` runs up and down (posts, panels), `grainH` runs side to side (boards,
 * rails). `seed` varies the figure, so two pieces of furniture don't look stamped from one plank.
 */
export function woodDefs(prefix: string, wood: Wood, seed = 1) {
  const tile = grainTile(wood, seed);
  return {
    grain: `url(#${prefix}grain)`,
    grainH: `url(#${prefix}grainH)`,
    defs: [
      <Pattern key="v" id={`${prefix}grain`} patternUnits="userSpaceOnUse" width={TILE_W} height={TILE_H}>
        {tile}
      </Pattern>,
      <Pattern key="h" id={`${prefix}grainH`} patternUnits="userSpaceOnUse" width={TILE_W} height={TILE_H} patternTransform="rotate(90)">
        {tile}
      </Pattern>,
    ],
  };
}

/**
 * Light falling from the upper left: `across` brightens the left of a shape and darkens the right,
 * `down` brightens the top and darkens the bottom, `round` makes a turned or curved surface (a
 * column, a book spine) read as round. `soft` is a contact shadow. Fill a copy of a shape with
 * these on top of its material.
 */
export function lightDefs(prefix: string) {
  return {
    across: `url(#${prefix}across)`,
    down: `url(#${prefix}down)`,
    round: `url(#${prefix}round)`,
    soft: `url(#${prefix}soft)`,
    defs: [
      <LinearGradient key="a" id={`${prefix}across`} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#fff6e0" stopOpacity={0.2} />
        <Stop offset="0.3" stopColor="#fff6e0" stopOpacity={0} />
        <Stop offset="0.7" stopColor="#000" stopOpacity={0} />
        <Stop offset="1" stopColor="#000" stopOpacity={0.32} />
      </LinearGradient>,
      <LinearGradient key="d" id={`${prefix}down`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#fff6e0" stopOpacity={0.22} />
        <Stop offset="0.35" stopColor="#fff6e0" stopOpacity={0} />
        <Stop offset="1" stopColor="#000" stopOpacity={0.3} />
      </LinearGradient>,
      <LinearGradient key="r" id={`${prefix}round`} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#000" stopOpacity={0.35} />
        <Stop offset="0.28" stopColor="#fff6e0" stopOpacity={0.22} />
        <Stop offset="0.42" stopColor="#fff6e0" stopOpacity={0.05} />
        <Stop offset="0.8" stopColor="#000" stopOpacity={0.15} />
        <Stop offset="1" stopColor="#000" stopOpacity={0.45} />
      </LinearGradient>,
      <RadialGradient key="s" id={`${prefix}soft`} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor="#000" stopOpacity={0.55} />
        <Stop offset="0.55" stopColor="#000" stopOpacity={0.22} />
        <Stop offset="1" stopColor="#000" stopOpacity={0} />
      </RadialGradient>,
    ],
  };
}

/** A soft shadow on the floor under something standing there. Needs `lightDefs` in the same Svg. */
export function ContactShadow({ soft, cx, cy, rx, ry, opacity = 1 }: { soft: string; cx: number; cy: number; rx: number; ry: number; opacity?: number }) {
  return (
    <G opacity={opacity}>
      <Ellipse cx={cx} cy={cy} rx={rx * 1.25} ry={ry * 1.6} fill={soft} />
      <Ellipse cx={cx} cy={cy} rx={rx * 0.8} ry={ry * 0.8} fill={soft} />
    </G>
  );
}

/** A thin bright line along the top edge of a moulding and a dark one along its bottom. */
export function edgeLines(x: number, y: number, w: number, h: number) {
  return [
    <Rect key="hi" x={x} y={y} width={w} height={Math.min(1.2, h / 3)} fill="#fff3d6" opacity={0.35} />,
    <Rect key="lo" x={x} y={y + h - Math.min(1.5, h / 3)} width={w} height={Math.min(1.5, h / 3)} fill="#000" opacity={0.35} />,
  ];
}

/**
 * Photographic material textures (made by scripts/make_textures.py). Each is colourless light and
 * shade, so it gives any coloured shape underneath the look of the material.
 */
export const TEXTURES = {
  wood: require('../../assets/textures/wood.png'),
  woodAcross: require('../../assets/textures/wood-across.png'),
  plaster: require('../../assets/textures/plaster.png'),
  weave: require('../../assets/textures/weave.png'),
  paper: require('../../assets/textures/paper.png'),
  cloth: require('../../assets/textures/cloth.png'),
  grain: require('../../assets/textures/grain.png'),
};
export type TextureName = keyof typeof TEXTURES;

/** A texture stretched (keeping its proportions) over a box in an Svg, optionally clipped to a shape. */
export function Texture({ name, x, y, width, height, clip, opacity = 1 }: { name: TextureName; x: number; y: number; width: number; height: number; clip?: string; opacity?: number }) {
  return <SvgImage href={TEXTURES[name]} x={x} y={y} width={width} height={height} preserveAspectRatio="xMidYMid slice" clipPath={clip} opacity={opacity} />;
}

/** A texture repeated at its own size, for fine materials like a weave. Put it in <Defs> and fill with url(#id). */
export function texturePattern(id: string, name: TextureName, size: number) {
  return (
    <Pattern key={id} id={id} patternUnits="userSpaceOnUse" width={size} height={size}>
      <SvgImage href={TEXTURES[name]} x={0} y={0} width={size} height={size} />
    </Pattern>
  );
}

/** Fine film grain over a whole screen: the texture that makes a picture read as a photograph. */
export function FilmGrain({ opacity = 0.07 }: { opacity?: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      <Image source={TEXTURES.grain} resizeMode="repeat" style={StyleSheet.absoluteFill} />
    </View>
  );
}
