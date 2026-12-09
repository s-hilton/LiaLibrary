// Catalog of everything the library can look like, plus helpers that resolve
// the effective style of each piece (room-wide defaults + per-bookcase overrides).
import type { ShelfKey } from './types';

export type WoodId = 'oak' | 'walnut' | 'cherry' | 'mahogany' | 'ebony' | 'birch' | 'maple' | 'whitewash';
export type PaletteId = 'hearth' | 'scholar' | 'moss' | 'nocturne' | 'linen' | 'confection';
export type BookcaseStyleId =
  | 'classic' | 'arched' | 'gothic' | 'tower' | 'round' | 'stepped' | 'apothecary' | 'floating'
  | 'cathedral' | 'coffin' | 'keyhole' | 'sweetheart' | 'ogee' | 'rococo' | 'tree' | 'mushroom' | 'castle' | 'cottage';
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
  oak: { name: 'Oak', base: '#c08550', dark: '#8f5a2c', light: '#e0a96e' },
  walnut: { name: 'Walnut', base: '#64402a', dark: '#402616', light: '#8a5a3c' },
  cherry: { name: 'Cherry', base: '#a04428', dark: '#702a18', light: '#c4633e' },
  mahogany: { name: 'Mahogany', base: '#7c2616', dark: '#54180c', light: '#a43a24' },
  ebony: { name: 'Ebony', base: '#2e211e', dark: '#181010', light: '#4c3530' },
  birch: { name: 'Birch', base: '#e4c792', dark: '#c4a066', light: '#f6e2b8' },
  maple: { name: 'Maple', base: '#d69a4e', dark: '#ac722e', light: '#eebc78' },
  whitewash: { name: 'Whitewash', base: '#efe4d2', dark: '#d2bfa2', light: '#fcf6ec' },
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
    wall: '#f2d2a2', wallTrim: '#d6995a', floor: '#82441f', ink: '#3a1c0c',
    paper: '#fff4e0', paperInk: '#3a1c0c', accent: '#cc3a1e',
    spines: ['#cc3a1e', '#ec8a24', '#6f8f2a', '#9e2616', '#f4b82e', '#24708e', '#c0582a'],
  },
  scholar: {
    name: 'Scholar',
    wall: '#3e2a1f', wallTrim: '#6e4a2e', floor: '#2b190e', ink: '#f6e6c4',
    paper: '#f7ebd0', paperInk: '#2b190e', accent: '#dca42c',
    spines: ['#8e1824', '#155c38', '#1c3a74', '#cc9626', '#663818', '#7c2452', '#1f5e5c'],
  },
  moss: {
    name: 'Moss',
    wall: '#c6deaa', wallTrim: '#86ad5a', floor: '#604222', ink: '#1c3414',
    paper: '#f4f9e6', paperInk: '#1c3414', accent: '#4a8e22',
    spines: ['#4a8e22', '#9cc83e', '#175e2c', '#e4b630', '#8e5826', '#3aa88a', '#d0562e'],
  },
  nocturne: {
    name: 'Nocturne',
    wall: '#261530', wallTrim: '#4a2a5c', floor: '#140a18', ink: '#f2dcf8',
    paper: '#f4e6f6', paperInk: '#261530', accent: '#cc1c4c',
    spines: ['#cc1c4c', '#62288e', '#1e1432', '#901838', '#9e68d6', '#22407e', '#dc88b4'],
  },
  linen: {
    name: 'Linen',
    wall: '#f5efe4', wallTrim: '#dfd0b8', floor: '#c4a27a', ink: '#2a2824',
    paper: '#ffffff', paperInk: '#2a2824', accent: '#3f8494',
    spines: ['#e6d6ba', '#7aa8b4', '#d4a676', '#355c68', '#f2e6ce', '#bc8a5a', '#2a3a40'],
  },
  confection: {
    name: 'Confection',
    wall: '#fcdbe8', wallTrim: '#f2acc6', floor: '#ddae88', ink: '#4c1c36',
    paper: '#fff6fa', paperInk: '#4c1c36', accent: '#e4447c',
    spines: ['#f888b0', '#84ccf4', '#ffd458', '#b690f4', '#74deae', '#e4447c', '#ffac74'],
  },
};

export const BOOKCASE_STYLES: Record<BookcaseStyleId, string> = {
  classic: 'Classic',
  arched: 'Arched',
  gothic: 'Gothic spire',
  tower: 'Domed tower',
  round: 'Round',
  stepped: 'Tiered',
  apothecary: 'Apothecary',
  floating: 'Floating shelves',
  cathedral: 'Cathedral',
  coffin: 'Coffin',
  keyhole: 'Keyhole',
  sweetheart: 'Sweetheart',
  ogee: 'Onion arch',
  rococo: 'Rococo scroll',
  tree: 'Hollow tree',
  mushroom: 'Toadstool',
  castle: 'Castle',
  cottage: 'Cottage',
};
/** Shapes grouped by mood, for the shape picker. */
export const BOOKCASE_GROUPS: { name: string; styles: BookcaseStyleId[] }[] = [
  { name: 'Gothic', styles: ['gothic', 'cathedral', 'coffin', 'keyhole'] },
  { name: 'Romantic', styles: ['sweetheart', 'ogee', 'rococo', 'arched'] },
  { name: 'Enchanted', styles: ['tree', 'mushroom', 'tower', 'round'] },
  { name: 'Fairytale & cozy', styles: ['castle', 'cottage', 'apothecary'] },
  { name: 'Timeless', styles: ['classic', 'stepped', 'floating'] },
];
export const DAGGER_STYLES: Record<DaggerStyleId, string> = {
  classic: 'Classic',
  ornate: 'Ornate',
  kris: 'Wavy kris',
  stiletto: 'Stiletto',
};
export const METALS: Record<MetalId, { name: string; base: string; light: string; dark: string; engrave: string }> = {
  steel: { name: 'Steel', base: '#aeb6bf', light: '#eef2f6', dark: '#5f6872', engrave: '#2f353c' },
  silver: { name: 'Silver', base: '#cfd3d8', light: '#ffffff', dark: '#8a9098', engrave: '#3a3f46' },
  gold: { name: 'Gold', base: '#e2b432', light: '#ffeb9c', dark: '#946816', engrave: '#4a3608' },
  bronze: { name: 'Bronze', base: '#c47834', light: '#f2b874', dark: '#743e14', engrave: '#33190a' },
  obsidian: { name: 'Obsidian', base: '#2c2a35', light: '#77758c', dark: '#0f0e14', engrave: '#e3c46a' },
};
export const GRIPS: Record<GripId, { name: string; color: string }> = {
  leather: { name: 'Leather', color: '#7c4420' },
  black: { name: 'Black', color: '#24211f' },
  crimson: { name: 'Crimson', color: '#921a2c' },
  bone: { name: 'Bone', color: '#e6dac0' },
  emerald: { name: 'Emerald', color: '#14724a' },
};
export const GEMS: Record<GemId, { name: string; color: string | null }> = {
  none: { name: 'None', color: null },
  ruby: { name: 'Ruby', color: '#e0123a' },
  emerald: { name: 'Emerald', color: '#12bc62' },
  sapphire: { name: 'Sapphire', color: '#2258e4' },
  amethyst: { name: 'Amethyst', color: '#9c3ce4' },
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
  brass: { name: 'Brass', color: '#d8aa36' },
  iron: { name: 'Iron', color: '#3a3a3a' },
  silver: { name: 'Silver', color: '#c8c8cc' },
};
export const PAINTS: { name: string; color: string | null }[] = [
  { name: 'Natural', color: null },
  { name: 'Sage', color: '#7c9e5e' },
  { name: 'Navy', color: '#203872' },
  { name: 'Black', color: '#1f1c1b' },
  { name: 'Cream', color: '#f4e4bc' },
  { name: 'Oxblood', color: '#741824' },
  { name: 'Blush', color: '#f2a4bc' },
  { name: 'Teal', color: '#16807c' },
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
    preset: { wood: 'birch', palette: 'linen', bookcaseStyle: 'floating', door: { style: 'panel', wood: 'birch', paint: null, hardware: 'silver' }, podium: { style: 'stand', wood: 'birch' }, spines: { style: 'plain' }, dagger: { style: 'stiletto', metal: 'silver', grip: 'black', gem: 'none' }, backdrop: 'gallery' },
  },
  fairytale: {
    name: 'Fairytale', blurb: 'Whitewashed shelves and sugared pastels',
    preset: { wood: 'whitewash', palette: 'confection', bookcaseStyle: 'arched', door: { style: 'arched', wood: 'whitewash', paint: '#f2a4bc', hardware: 'brass' }, podium: { style: 'lectern', wood: 'whitewash' }, spines: { style: 'banded' }, dagger: { style: 'ornate', metal: 'gold', grip: 'bone', gem: 'sapphire' }, backdrop: 'starry' },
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
  const style = custom ? own.style : design.bookcaseStyle;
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

