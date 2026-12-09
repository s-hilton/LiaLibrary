// Catalog of everything the library can look like, plus helpers that resolve
// the effective style of each piece (room-wide defaults + per-bookcase overrides).
import type { ShelfKey } from './types';

export type WoodId = 'oak' | 'walnut' | 'cherry' | 'mahogany' | 'ebony' | 'birch' | 'maple' | 'whitewash';
export type PaletteId = 'hearth' | 'scholar' | 'moss' | 'nocturne' | 'linen' | 'confection';
export type BookcaseStyleId = 'classic' | 'arched' | 'gothic' | 'tower' | 'round' | 'stepped' | 'apothecary';
export type DoorStyleId = 'panel' | 'arched' | 'double' | 'gothic';
export type PodiumStyleId = 'lectern' | 'pedestal' | 'stand';
export type SpineStyleId = 'plain' | 'banded' | 'gilded' | 'leather';
export type HardwareId = 'brass' | 'iron' | 'silver';
export type VibeId = 'cozy_cottage' | 'dark_academia' | 'enchanted_forest' | 'gothic_romance' | 'modern_minimal' | 'fairytale';
export type DaggerStyleId = 'classic' | 'ornate' | 'kris' | 'stiletto';
export type MetalId = 'steel' | 'silver' | 'gold' | 'bronze' | 'obsidian';
export type GripId = 'leather' | 'black' | 'crimson' | 'bone' | 'emerald';
export type GemId = 'none' | 'ruby' | 'emerald' | 'sapphire' | 'amethyst';
export type BackdropId = 'hearth' | 'arched_window' | 'forest' | 'rose_window' | 'gallery' | 'starry';
export type KnickknackKind = 'candle' | 'plant' | 'bookend' | 'lantern' | 'teacup' | 'crystal' | 'skull' | 'hourglass';

export type BookcaseDesign = {
  matchRoom: boolean;
  style: BookcaseStyleId;
  wood: WoodId;
  paint: string | null; // null = natural wood
};

export type Knickknack = {
  id: string;
  kind: KnickknackKind;
  shelf: ShelfKey;
  row: number; // which shelf board, 0 = top
  slot: number; // position among the items on that row
  page?: number; // which fill of the bookcase (0 = first); missing means 0
};

export type Design = {
  vibe: VibeId;
  wood: WoodId;
  palette: PaletteId;
  bookcaseStyle: BookcaseStyleId;
  door: { style: DoorStyleId; wood: WoodId; paint: string | null; hardware: HardwareId };
  podium: { style: PodiumStyleId; wood: WoodId };
  spines: { style: SpineStyleId };
  dagger: { style: DaggerStyleId; metal: MetalId; grip: GripId; gem: GemId };
  backdrop: BackdropId;
  bookcases: Partial<Record<ShelfKey, BookcaseDesign>>;
  knickknacks: Knickknack[];
};

export type Wood = { name: string; base: string; dark: string; light: string };
export const WOODS: Record<WoodId, Wood> = {
  oak: { name: 'Oak', base: '#b5835a', dark: '#8a5f3c', light: '#d2a57c' },
  walnut: { name: 'Walnut', base: '#5d4037', dark: '#3e2a23', light: '#7b5a4c' },
  cherry: { name: 'Cherry', base: '#8e4a35', dark: '#663224', light: '#ad6a52' },
  mahogany: { name: 'Mahogany', base: '#6b2b1f', dark: '#4a1c14', light: '#8c4434' },
  ebony: { name: 'Ebony', base: '#2e2522', dark: '#1a1412', light: '#463935' },
  birch: { name: 'Birch', base: '#dcc7a1', dark: '#b9a27a', light: '#efe0c2' },
  maple: { name: 'Maple', base: '#c99c64', dark: '#a37844', light: '#e0bb88' },
  whitewash: { name: 'Whitewash', base: '#e8e1d6', dark: '#c9bfb0', light: '#f7f3ec' },
};

export type Palette = {
  name: string;
  wall: string;
  wallTrim: string;
  floor: string;
  ink: string; // text drawn on the wall
  paper: string; // cards and forms
  paperInk: string;
  accent: string;
  spines: string[];
};
export const PALETTES: Record<PaletteId, Palette> = {
  hearth: {
    name: 'Hearth',
    wall: '#e9d8bf', wallTrim: '#c7ab86', floor: '#7a5134', ink: '#3b2618',
    paper: '#fbf4e8', paperInk: '#3b2618', accent: '#b5452f',
    spines: ['#b5452f', '#d08a3c', '#6e7c4a', '#8a3b2b', '#e2b25c', '#4f6d7a', '#a8643c'],
  },
  scholar: {
    name: 'Scholar',
    wall: '#3a3128', wallTrim: '#5a4a3a', floor: '#2a1f17', ink: '#efe3cc',
    paper: '#f3ead8', paperInk: '#2a1f17', accent: '#d1a54c',
    spines: ['#9a2c33', '#2f6446', '#2d4677', '#c99a3e', '#74492f', '#a3864f', '#603d6b'],
  },
  moss: {
    name: 'Moss',
    wall: '#cfd8c0', wallTrim: '#9aa883', floor: '#5b4a35', ink: '#26331f',
    paper: '#f4f6ec', paperInk: '#26331f', accent: '#5f7d3a',
    spines: ['#5f7d3a', '#a3b86c', '#2f4a2a', '#c9a64a', '#7b5a3a', '#8fb3a0', '#b86b4b'],
  },
  nocturne: {
    name: 'Nocturne',
    wall: '#221b26', wallTrim: '#3b2d40', floor: '#151016', ink: '#eadcf0',
    paper: '#efe6f0', paperInk: '#221b26', accent: '#a3263c',
    spines: ['#c22f4a', '#6c3a88', '#353150', '#962f4e', '#a68ccc', '#36547e', '#d9a9c2'],
  },
  linen: {
    name: 'Linen',
    wall: '#f1eee8', wallTrim: '#d8d2c6', floor: '#b8a58c', ink: '#2e2c28',
    paper: '#ffffff', paperInk: '#2e2c28', accent: '#6f93a0',
    spines: ['#e2d6c2', '#8fb0bd', '#d4b48a', '#5f7f88', '#ece2cf', '#c08c6a', '#4b5d66'],
  },
  confection: {
    name: 'Confection',
    wall: '#f7e4ea', wallTrim: '#e7c3cf', floor: '#d1b49a', ink: '#4a2c3a',
    paper: '#fff8fb', paperInk: '#4a2c3a', accent: '#d46a8c',
    spines: ['#f2a7bd', '#b8d8e8', '#f6d68e', '#c7b5e6', '#a8dcc0', '#d46a8c', '#f3c3a1'],
  },
};

export const BOOKCASE_STYLES: Record<BookcaseStyleId, string> = {
  classic: 'Classic',
  arched: 'Arched top',
  gothic: 'Gothic Revival',
  tower: 'Bonnet top',
  round: 'Breakfront',
  stepped: 'Ladder shelf',
  apothecary: 'Drawer base',
};
export const DAGGER_STYLES: Record<DaggerStyleId, string> = {
  classic: 'Classic',
  ornate: 'Ornate',
  kris: 'Wavy kris',
  stiletto: 'Stiletto',
};
export const METALS: Record<MetalId, { name: string; base: string; light: string; dark: string; engrave: string }> = {
  steel: { name: 'Steel', base: '#aeb6bf', light: '#eef2f6', dark: '#5f6872', engrave: '#2f353c' },
  silver: { name: 'Silver', base: '#cfd3d8', light: '#ffffff', dark: '#8a9098', engrave: '#3a3f46' },
  gold: { name: 'Gold', base: '#d4ad45', light: '#fbe7a1', dark: '#8a6a1c', engrave: '#4a3608' },
  bronze: { name: 'Bronze', base: '#b4743a', light: '#e8b47a', dark: '#6b3f18', engrave: '#33190a' },
  obsidian: { name: 'Obsidian', base: '#2c2a35', light: '#77758c', dark: '#0f0e14', engrave: '#e3c46a' },
};
export const GRIPS: Record<GripId, { name: string; color: string }> = {
  leather: { name: 'Leather', color: '#6b4226' },
  black: { name: 'Black', color: '#24211f' },
  crimson: { name: 'Crimson', color: '#7a1f2b' },
  bone: { name: 'Bone', color: '#e6dac0' },
  emerald: { name: 'Emerald', color: '#1f5a3e' },
};
export const GEMS: Record<GemId, { name: string; color: string | null }> = {
  none: { name: 'None', color: null },
  ruby: { name: 'Ruby', color: '#c0122f' },
  emerald: { name: 'Emerald', color: '#18a058' },
  sapphire: { name: 'Sapphire', color: '#1f4fc0' },
  amethyst: { name: 'Amethyst', color: '#8b3fc0' },
};
export const BACKDROPS: Record<BackdropId, string> = {
  hearth: 'Hearth',
  arched_window: 'Moonlit window',
  forest: 'Forest window',
  rose_window: 'Rose window',
  gallery: 'Gallery window',
  starry: 'Starry tower',
};
export const DOOR_STYLES: Record<DoorStyleId, string> = {
  panel: 'Panelled',
  arched: 'Arched',
  double: 'Double',
  gothic: 'Gothic',
};
export const PODIUM_STYLES: Record<PodiumStyleId, string> = {
  lectern: 'Lectern',
  pedestal: 'Pedestal',
  stand: 'Book stand',
};
export const SPINE_STYLES: Record<SpineStyleId, string> = {
  plain: 'Plain',
  banded: 'Banded',
  gilded: 'Gilded',
  leather: 'Leather',
};
export const HARDWARE: Record<HardwareId, { name: string; color: string }> = {
  brass: { name: 'Brass', color: '#c9a24a' },
  iron: { name: 'Iron', color: '#3a3a3a' },
  silver: { name: 'Silver', color: '#c8c8cc' },
};
export const PAINTS: { name: string; color: string | null }[] = [
  { name: 'Natural', color: null },
  { name: 'Sage', color: '#8a9a7b' },
  { name: 'Navy', color: '#2c3a55' },
  { name: 'Black', color: '#1f1c1b' },
  { name: 'Cream', color: '#efe6d2' },
  { name: 'Oxblood', color: '#5e1f24' },
  { name: 'Blush', color: '#e3b7c0' },
  { name: 'Teal', color: '#2f6b6b' },
];
export const KNICKKNACKS: Record<KnickknackKind, string> = {
  candle: 'Candle',
  plant: 'Plant',
  bookend: 'Bookend',
  lantern: 'Lantern',
  teacup: 'Teacup',
  crystal: 'Crystal',
  skull: 'Skull',
  hourglass: 'Hourglass',
};

export const VIBES: Record<VibeId, { name: string; blurb: string; preset: Pick<Design, 'wood' | 'palette' | 'bookcaseStyle' | 'door' | 'podium' | 'spines' | 'dagger' | 'backdrop'> }> = {
  cozy_cottage: {
    name: 'Cozy Cottage', blurb: 'Warm oak, candlelight, well-loved spines',
    preset: { wood: 'oak', palette: 'hearth', bookcaseStyle: 'classic', door: { style: 'panel', wood: 'oak', paint: null, hardware: 'brass' }, podium: { style: 'lectern', wood: 'oak' }, spines: { style: 'plain' }, dagger: { style: 'classic', metal: 'steel', grip: 'leather', gem: 'none' }, backdrop: 'hearth' },
  },
  dark_academia: {
    name: 'Dark Academia', blurb: 'Walnut, gilt lettering, old leather',
    preset: { wood: 'walnut', palette: 'scholar', bookcaseStyle: 'arched', door: { style: 'double', wood: 'walnut', paint: null, hardware: 'brass' }, podium: { style: 'pedestal', wood: 'walnut' }, spines: { style: 'gilded' }, dagger: { style: 'ornate', metal: 'gold', grip: 'black', gem: 'ruby' }, backdrop: 'arched_window' },
  },
  enchanted_forest: {
    name: 'Enchanted Forest', blurb: 'Mossy greens and cherry wood',
    preset: { wood: 'cherry', palette: 'moss', bookcaseStyle: 'arched', door: { style: 'arched', wood: 'cherry', paint: null, hardware: 'iron' }, podium: { style: 'stand', wood: 'cherry' }, spines: { style: 'banded' }, dagger: { style: 'kris', metal: 'bronze', grip: 'emerald', gem: 'emerald' }, backdrop: 'forest' },
  },
  gothic_romance: {
    name: 'Gothic Romance', blurb: 'Ebony, candle smoke, crimson',
    preset: { wood: 'ebony', palette: 'nocturne', bookcaseStyle: 'gothic', door: { style: 'gothic', wood: 'ebony', paint: null, hardware: 'iron' }, podium: { style: 'pedestal', wood: 'ebony' }, spines: { style: 'leather' }, dagger: { style: 'ornate', metal: 'obsidian', grip: 'crimson', gem: 'amethyst' }, backdrop: 'rose_window' },
  },
  modern_minimal: {
    name: 'Modern Minimal', blurb: 'Pale birch, quiet neutrals',
    preset: { wood: 'birch', palette: 'linen', bookcaseStyle: 'classic', door: { style: 'panel', wood: 'birch', paint: null, hardware: 'silver' }, podium: { style: 'stand', wood: 'birch' }, spines: { style: 'plain' }, dagger: { style: 'stiletto', metal: 'silver', grip: 'black', gem: 'none' }, backdrop: 'gallery' },
  },
  fairytale: {
    name: 'Fairytale', blurb: 'Whitewashed shelves and sugared pastels',
    preset: { wood: 'whitewash', palette: 'confection', bookcaseStyle: 'arched', door: { style: 'arched', wood: 'whitewash', paint: '#e3b7c0', hardware: 'brass' }, podium: { style: 'lectern', wood: 'whitewash' }, spines: { style: 'banded' }, dagger: { style: 'ornate', metal: 'gold', grip: 'bone', gem: 'sapphire' }, backdrop: 'starry' },
  },
};

export function designFromVibe(vibe: VibeId): Design {
  const p = VIBES[vibe].preset;
  return { vibe, ...p, door: { ...p.door }, podium: { ...p.podium }, spines: { ...p.spines }, dagger: { ...p.dagger }, bookcases: {}, knickknacks: [] };
}

/** Fill in anything missing (older rows, partial JSON) with the vibe's defaults. */
export function resolveDesign(partial: Partial<Design> | null | undefined): Design {
  const vibe = partial?.vibe && VIBES[partial.vibe] ? partial.vibe : 'cozy_cottage';
  const base = designFromVibe(vibe);
  return {
    ...base,
    ...partial,
    vibe,
    door: { ...base.door, ...partial?.door },
    podium: { ...base.podium, ...partial?.podium },
    spines: { ...base.spines, ...partial?.spines },
    dagger: { ...base.dagger, ...partial?.dagger },
    backdrop: partial?.backdrop && BACKDROPS[partial.backdrop] ? partial.backdrop : base.backdrop,
    bookcaseStyle: partial?.bookcaseStyle && BOOKCASE_STYLES[partial.bookcaseStyle] ? partial.bookcaseStyle : base.bookcaseStyle,
    bookcases: partial?.bookcases ?? {},
    knickknacks: partial?.knickknacks ?? [],
  };
}

export function bookcaseLook(design: Design, shelf: ShelfKey) {
  const own = design.bookcases[shelf];
  const custom = own && !own.matchRoom;
  // Saved designs may name a style that no longer exists (e.g. the old wall shelves).
  const wanted = custom ? own.style : design.bookcaseStyle;
  const style: BookcaseStyleId = BOOKCASE_STYLES[wanted] ? wanted : 'classic';
  const wood = WOODS[custom ? own.wood : design.wood];
  const paint = custom ? own.paint : null;
  return {
    style,
    wood: paint ? { name: 'Painted', base: paint, dark: shade(paint, -0.25), light: shade(paint, 0.2) } : wood,
    back: shade(paint ?? wood.dark, -0.35),
  };
}

/** Lighten (amount > 0) or darken (amount < 0) a #rrggbb colour. */
export function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

/**
 * Pull a colour towards a warm grey: real cloth and leather are never fully saturated.
 * amount 0 = unchanged, 1 = all grey; a negative amount makes the colour richer instead.
 */
export function mute(hex: string, amount = 0.18) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const grey = [lum * 1.04, lum, lum * 0.92];
  const mix = (v: number, t: number) => Math.max(0, Math.min(255, Math.round(v + (t - v) * amount)));
  return '#' + ((1 << 24) | (mix(r, grey[0]) << 16) | (mix(g, grey[1]) << 8) | mix(b, grey[2])).toString(16).slice(1);
}

/** Whether light text reads better than dark text on this colour. */
export function isDark(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum < 140;
}

export function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

