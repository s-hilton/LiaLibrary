// Catalog of everything the library can look like, plus helpers that resolve
// the effective style of each piece (room-wide defaults + per-bookcase overrides).
import type { ShelfKey } from './types';

export type WoodId = 'oak' | 'walnut' | 'cherry' | 'mahogany' | 'ebony' | 'birch' | 'maple' | 'whitewash' | 'rosewood' | 'driftwood';
export type PaletteId =
  | 'hearth' | 'scholar' | 'moss' | 'nocturne' | 'linen' | 'confection'
  | 'tide' | 'cauldron' | 'regency' | 'blossom' | 'celestial' | 'harvest' | 'velvet' | 'meadow' | 'lagoon' | 'deco';
export type BookcaseStyleId =
  | 'classic' | 'arched' | 'gothic' | 'tower' | 'round' | 'stepped' | 'apothecary' | 'floating'
  | 'cathedral' | 'coffin' | 'keyhole' | 'sweetheart' | 'ogee' | 'rococo' | 'tree' | 'mushroom' | 'castle' | 'cottage'
  | 'revival' | 'cloister' | 'lancet' | 'victorian';
export type DoorStyleId = 'panel' | 'arched' | 'double' | 'gothic' | 'tudor' | 'ogee' | 'dutch';
/** What's on the face of the door: its panels, boards or glass. */
export type DoorFaceId = 'raised' | 'planks' | 'braced' | 'glass' | 'carved';
export type DoorHandleId = 'knob' | 'lever' | 'ring' | 'pull';
export type DoorKnockerId = 'none' | 'ring' | 'lion' | 'wreath';
export type DoorPlaqueId = 'none' | 'brass' | 'wood' | 'enamel' | 'slate';
export type PodiumStyleId = 'lectern' | 'pedestal' | 'stand';
export type SpineStyleId = 'plain' | 'banded' | 'gilded' | 'leather';
export type HardwareId = 'brass' | 'iron' | 'silver' | 'bronze' | 'copper' | 'black' | 'pewter';
export type VibeId =
  | 'cozy_cottage' | 'dark_academia' | 'enchanted_forest' | 'gothic_romance' | 'modern_minimal' | 'fairytale'
  | 'seaside' | 'hedge_witch' | 'regency' | 'cherry_blossom' | 'celestial' | 'autumn_harvest' | 'vampire' | 'fae_garden' | 'mermaid' | 'art_deco';
export type DaggerStyleId = 'classic' | 'ornate' | 'kris' | 'stiletto';
export type MetalId = 'steel' | 'silver' | 'gold' | 'bronze' | 'obsidian';
export type GripId = 'leather' | 'black' | 'crimson' | 'bone' | 'emerald';
export type GemId = 'none' | 'ruby' | 'emerald' | 'sapphire' | 'amethyst';
export type BackdropId = 'hearth' | 'arched_window' | 'forest' | 'rose_window' | 'gallery' | 'starry' | 'seaside' | 'harvest_moon' | 'chandelier' | 'blossom' | 'sunburst';
export type RoomItemKind =
  | 'landscape' | 'still_life' | 'seascape' | 'mirror' | 'wall_clock' | 'window' | 'sconce'
  | 'photo_frame' | 'arched_window' | 'round_window' | 'tall_window' | 'gothic_window' | 'stained_window'
  | 'fireplace' | 'armchair' | 'side_table' | 'plant' | 'globe' | 'book_stack' | 'candelabra' | 'cat'
  | 'portrait' | 'tapestry' | 'old_map' | 'wreath' | 'wall_shelf' | 'moon_phases' | 'fairy_lights' | 'hanging_plant' | 'sun_mirror'
  | 'floor_lamp' | 'grandfather_clock' | 'bookcase' | 'desk' | 'chaise' | 'pouf' | 'trunk' | 'harp' | 'telescope' | 'birdcage'
  | 'fern' | 'fiddle_fig' | 'monstera' | 'pampas' | 'dog' | 'gramophone' | 'cauldron' | 'pillar_candles'
  | 'coffee' | 'tea' | 'teapot' | 'latte' | 'hot_chocolate' | 'matcha_latte' | 'iced_coffee' | 'coffee_to_go' | 'french_press' | 'wine'
  | 'cat_ginger' | 'cat_white' | 'cat_grey' | 'cat_tabby' | 'cat_calico' | 'cat_siamese' | 'cat_tuxedo'
  | 'dog_golden' | 'dog_black_lab' | 'dog_dachshund' | 'dog_corgi' | 'dog_dalmatian' | 'dog_pug' | 'dog_poodle' | 'dog_husky' | 'dog_beagle'
  | 'bunny' | 'parrot' | 'goldfish' | 'tortoise' | 'hedgehog'
  | 'dragon_emerald' | 'dragon_ruby' | 'dragon_midnight' | 'phoenix' | 'griffin' | 'unicorn' | 'kitsune';
export type RoomItemGroup = 'wall' | 'furniture' | 'plants' | 'lights' | 'curios' | 'pets' | 'magical' | 'drinks';
export type RugId =
  | 'none' | 'persian' | 'oushak' | 'braided' | 'sheepskin' | 'kilim' | 'moroccan'
  | 'celestial' | 'aubusson' | 'checker' | 'deco_fan' | 'moss' | 'shell';
export type CurtainStyleId = 'none' | 'tied' | 'panels' | 'sheer' | 'swag' | 'cafe' | 'pelmet';

/** Something placed in the podium room. Positions are fractions of the room, so they fit any screen. */
export type RoomItem = {
  id: string;
  kind: RoomItemKind;
  /** Centre, as a fraction of the room's width. */
  x: number;
  /** Bottom edge, as a fraction of the room's height. */
  y: number;
  /** 1 = the item's usual size. */
  scale: number;
  flip?: boolean;
  /** A framed photo's picture: its path in the room-photos storage bucket. */
  photo?: string;
  /** A framed photo's frame. */
  frame?: PhotoFrameId;
  /** A framed photo turned on its side, wider than it is tall. */
  landscape?: boolean;
  /**
   * A bookcase's shelves, top to bottom (ROOM_BOOKCASE_SHELVES of them): each a row of covers from your
   * read books and knick-knacks, as many as fit on that shelf.
   */
  shelves?: RoomShelfThing[][];
  /**
   * Where it's drawn among the others, if it's been brought forward or sent back: in the same units
   * as `y`, which sets the order otherwise (lower in the room is nearer).
   */
  z?: number;
};

/** Something on a room bookcase's shelf: one of your books (by id) or a knick-knack. */
export type RoomShelfThing = { book: string } | { knick: KnickknackKind };
/** A room bookcase always has this many shelves. */
export const ROOM_BOOKCASE_SHELVES = 4;

export type PhotoFrameId = 'gilded' | 'wood' | 'black' | 'white' | 'silver' | 'oval';
export const PHOTO_FRAMES: Record<PhotoFrameId, string> = {
  gilded: 'Gilded',
  wood: 'Wooden',
  black: 'Black',
  white: 'White',
  silver: 'Silver',
  oval: 'Gold oval',
};

export type WeatherId = 'clear' | 'rain' | 'snow';
export type KnickknackKind =
  | 'candle' | 'plant' | 'bookend' | 'lantern' | 'teacup' | 'crystal' | 'skull' | 'hourglass'
  // plants
  | 'succulent' | 'cactus' | 'trailing_ivy' | 'snake_plant' | 'bonsai' | 'flower_vase' | 'mushrooms'
  // crystals
  | 'amethyst' | 'rose_quartz' | 'crystal_ball' | 'quartz_points' | 'selenite' | 'geode'
  // animals
  | 'cat' | 'owl' | 'raven' | 'frog' | 'bunny' | 'fox' | 'snail'
  // curios
  | 'potions' | 'globe' | 'snow_globe' | 'music_box' | 'inkwell' | 'photo' | 'seashell' | 'pumpkin'
  | 'moon_lamp' | 'bust' | 'tarot' | 'perfume' | 'pocket_watch' | 'jar_lights';
export type KnickknackGroup = 'classics' | 'plants' | 'crystals' | 'animals' | 'curios';

export type BookcaseDesign = {
  matchRoom: boolean;
  style: BookcaseStyleId;
  wood: WoodId;
  paint: string | null; // null = natural wood
};

/** How the books on a bookcase are put in order (the little filter button on each bookcase). */
export type BookSort = 'added' | 'title' | 'author' | 'free';
/** With free move, where a book stands: shelf `s` (0 = the top shelf), and its place `i` on that shelf. */
export type BookPlace = { s: number; i: number };
export type BookOrder = { sort: BookSort; places?: Record<string, BookPlace> };

export type Knickknack = {
  id: string;
  kind: KnickknackKind;
  shelf: ShelfKey;
  row: number; // which shelf board, 0 = top
  slot: number; // position among the items on that row
  fill?: number; // which set of shelves it sits on when a bookcase has slid on (0 = the first)
};

export type Design = {
  vibe: VibeId;
  wood: WoodId;
  palette: PaletteId;
  bookcaseStyle: BookcaseStyleId;
  door: {
    style: DoorStyleId;
    wood: WoodId;
    paint: string | null;
    hardware: HardwareId;
    face: DoorFaceId;
    handle: DoorHandleId;
    knocker: DoorKnockerId;
    /** A name plate on the door (on the wall above a double door). */
    plaque: DoorPlaqueId;
    /** What the plaque says; empty means the library's name. */
    plaqueText: string;
    /** The knocker's own metal; null means the same as the handle. */
    knockerMetal: HardwareId | null;
    /** The plaque's colour and its lettering's; null means the plaque material's own. */
    plaqueColor: string | null;
    plaqueInk: string | null;
  };
  podium: { style: PodiumStyleId; wood: WoodId };
  spines: { style: SpineStyleId };
  dagger: { style: DaggerStyleId; metal: MetalId; grip: GripId; gem: GemId };
  backdrop: BackdropId;
  /** What falls past the room's window, if it has one. */
  weather: WeatherId;
  /** Paintings, furniture and other things placed in the podium room. */
  roomItems: RoomItem[];
  /** Parts of the theme's room the reader has taken out: its centrepiece (fireplace, window...) and rug. */
  roomHide: { feature?: boolean; rug?: boolean };
  /** The rug in front of the podium. */
  rug: RugId;
  /** Curtains on every window in the room (the backdrop's and any placed ones); none until added. */
  curtains: { style: CurtainStyleId; color: string | null };
  bookcases: Partial<Record<ShelfKey, BookcaseDesign>>;
  knickknacks: Knickknack[];
  /** How each bookcase's books are ordered; a bookcase not listed is in the order they were added. */
  bookOrder: Partial<Record<ShelfKey, BookOrder>>;
  /** The reading streak counter hanging on the front of the podium; on unless turned off in Settings. */
  readingStreak: boolean;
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
  rosewood: { name: 'Rosewood', base: '#8e3a36', dark: '#602220', light: '#b85c52' },
  driftwood: { name: 'Driftwood', base: '#bcae98', dark: '#8e806c', light: '#dcd2c0' },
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
  tide: {
    name: 'Tide',
    wall: '#cde8ee', wallTrim: '#7ab6c8', floor: '#b8926c', ink: '#103a4a',
    paper: '#f6fbfc', paperInk: '#103a4a', accent: '#e0603e',
    spines: ['#1f6f8b', '#e0603e', '#f2c14e', '#22a094', '#0f3d5e', '#f08a6c', '#86c6d8'],
  },
  cauldron: {
    name: 'Cauldron',
    wall: '#2c2038', wallTrim: '#4a3654', floor: '#1e1610', ink: '#f0e0c0',
    paper: '#f2e8d6', paperInk: '#2c2038', accent: '#de8226',
    spines: ['#5e2872', '#3c6e2c', '#de8226', '#7c1c3a', '#2a4a60', '#b8a034', '#8c4826'],
  },
  regency: {
    name: 'Regency',
    wall: '#1c4a3a', wallTrim: '#2c6a54', floor: '#3a2416', ink: '#f8e8c4',
    paper: '#fcf4e2', paperInk: '#1c2a22', accent: '#dcaa2c',
    spines: ['#821a2c', '#1a4a90', '#dcaa2c', '#0c5c44', '#5c2872', '#ecdab0', '#b44a26'],
  },
  blossom: {
    name: 'Blossom',
    wall: '#f9d8e2', wallTrim: '#e8a0b6', floor: '#a8725a', ink: '#4a1c34',
    paper: '#fff7f9', paperInk: '#4a1c34', accent: '#c82c6a',
    spines: ['#f48cb0', '#c82c6a', '#76b064', '#f8d4e0', '#904488', '#ecb044', '#4e8a78'],
  },
  celestial: {
    name: 'Celestial',
    wall: '#161e4c', wallTrim: '#283472', floor: '#0e1230', ink: '#f4e6c0',
    paper: '#f2f0fc', paperInk: '#161e4c', accent: '#e6b434',
    spines: ['#2a3a90', '#e6b434', '#8a66da', '#1a1a3c', '#cab8f4', '#3878cc', '#b4286c'],
  },
  harvest: {
    name: 'Harvest',
    wall: '#f2c47e', wallTrim: '#c8762e', floor: '#6c3a18', ink: '#3a1806',
    paper: '#fff2d8', paperInk: '#3a1806', accent: '#cc4416',
    spines: ['#dc6418', '#8c1a24', '#e6aa26', '#3a5c22', '#ac4e18', '#5c2812', '#cc8a34'],
  },
  velvet: {
    name: 'Velvet',
    wall: '#4c0c18', wallTrim: '#721424', floor: '#140808', ink: '#f8dcc8',
    paper: '#f9ece4', paperInk: '#2a0810', accent: '#d8a628',
    spines: ['#a00c26', '#1a0e12', '#d8a628', '#4c082c', '#721424', '#2a2a34', '#c8344a'],
  },
  meadow: {
    name: 'Meadow',
    wall: '#e6dcf6', wallTrim: '#b8a2e4', floor: '#8c6a46', ink: '#2c2248',
    paper: '#fbf9ff', paperInk: '#2c2248', accent: '#7a50cc',
    spines: ['#b496ec', '#84d8ae', '#f8dc70', '#f4a2c8', '#7a50cc', '#64aedc', '#a4d86a'],
  },
  lagoon: {
    name: 'Lagoon',
    wall: '#0e5a66', wallTrim: '#1a7c86', floor: '#083a42', ink: '#e4fcf6',
    paper: '#eefbfa', paperInk: '#083a42', accent: '#e464a8',
    spines: ['#20b2a8', '#8c46cc', '#e464a8', '#f2d274', '#0e3a6c', '#74dad0', '#c8a4f4'],
  },
  deco: {
    name: 'Deco',
    wall: '#15171c', wallTrim: '#2c2e34', floor: '#0a0a0c', ink: '#f2dc9c',
    paper: '#f8f2e2', paperInk: '#15171c', accent: '#d8aa36',
    spines: ['#0c5c44', '#d8aa36', '#1c1c1e', '#821a2c', '#ece2c6', '#1a3a6e', '#5c4a36'],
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
  revival: 'Gothic Revival',
  cloister: 'Cloister',
  lancet: 'Lancet',
  victorian: 'Victorian crest',
};
/** Shapes grouped by mood, for the shape picker. */
export const BOOKCASE_GROUPS: { name: string; styles: BookcaseStyleId[] }[] = [
  { name: 'Gothic', styles: ['gothic', 'revival', 'lancet', 'cloister', 'victorian', 'cathedral', 'coffin', 'keyhole'] },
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
  seaside: 'Seaside window',
  harvest_moon: 'Harvest moon',
  chandelier: 'Chandelier hall',
  blossom: 'Blossom window',
  sunburst: 'Gilded sunburst',
};
export const ROOM_ITEMS: Record<RoomItemKind, { name: string; place: 'wall' | 'floor'; group: RoomItemGroup }> = {
  landscape: { name: 'Landscape painting', place: 'wall', group: 'wall' },
  still_life: { name: 'Flower painting', place: 'wall', group: 'wall' },
  seascape: { name: 'Sea painting', place: 'wall', group: 'wall' },
  portrait: { name: 'Portrait', place: 'wall', group: 'wall' },
  tapestry: { name: 'Tapestry', place: 'wall', group: 'wall' },
  old_map: { name: 'Old map', place: 'wall', group: 'wall' },
  mirror: { name: 'Mirror', place: 'wall', group: 'wall' },
  sun_mirror: { name: 'Sunburst mirror', place: 'wall', group: 'wall' },
  wall_clock: { name: 'Clock', place: 'wall', group: 'wall' },
  window: { name: 'Window', place: 'wall', group: 'wall' },
  arched_window: { name: 'Arched window', place: 'wall', group: 'wall' },
  round_window: { name: 'Round window', place: 'wall', group: 'wall' },
  tall_window: { name: 'Tall window', place: 'wall', group: 'wall' },
  gothic_window: { name: 'Gothic window', place: 'wall', group: 'wall' },
  stained_window: { name: 'Stained glass', place: 'wall', group: 'wall' },
  photo_frame: { name: 'Framed photo', place: 'wall', group: 'wall' },
  wreath: { name: 'Wreath', place: 'wall', group: 'wall' },
  moon_phases: { name: 'Moon phases', place: 'wall', group: 'wall' },
  wall_shelf: { name: 'Wall shelf', place: 'wall', group: 'wall' },
  armchair: { name: 'Armchair', place: 'floor', group: 'furniture' },
  chaise: { name: 'Chaise longue', place: 'floor', group: 'furniture' },
  pouf: { name: 'Tufted pouf', place: 'floor', group: 'furniture' },
  desk: { name: 'Writing desk', place: 'floor', group: 'furniture' },
  side_table: { name: 'Lamp table', place: 'floor', group: 'furniture' },
  trunk: { name: 'Steamer trunk', place: 'floor', group: 'furniture' },
  grandfather_clock: { name: 'Grandfather clock', place: 'floor', group: 'furniture' },
  bookcase: { name: 'Bookcase', place: 'floor', group: 'furniture' },
  book_stack: { name: 'Book stack', place: 'floor', group: 'furniture' },
  plant: { name: 'Plant', place: 'floor', group: 'plants' },
  fern: { name: 'Fern', place: 'floor', group: 'plants' },
  fiddle_fig: { name: 'Fiddle-leaf fig', place: 'floor', group: 'plants' },
  monstera: { name: 'Monstera', place: 'floor', group: 'plants' },
  pampas: { name: 'Pampas vase', place: 'floor', group: 'plants' },
  hanging_plant: { name: 'Hanging plant', place: 'wall', group: 'plants' },
  sconce: { name: 'Wall candle', place: 'wall', group: 'lights' },
  fairy_lights: { name: 'Fairy lights', place: 'wall', group: 'lights' },
  candelabra: { name: 'Candle stand', place: 'floor', group: 'lights' },
  pillar_candles: { name: 'Pillar candles', place: 'floor', group: 'lights' },
  floor_lamp: { name: 'Floor lamp', place: 'floor', group: 'lights' },
  fireplace: { name: 'Fireplace', place: 'floor', group: 'lights' },
  globe: { name: 'Globe', place: 'floor', group: 'curios' },
  telescope: { name: 'Telescope', place: 'floor', group: 'curios' },
  harp: { name: 'Harp', place: 'floor', group: 'curios' },
  gramophone: { name: 'Gramophone', place: 'floor', group: 'curios' },
  birdcage: { name: 'Birdcage', place: 'floor', group: 'curios' },
  cauldron: { name: 'Cauldron', place: 'floor', group: 'curios' },
  cat: { name: 'Black cat', place: 'floor', group: 'pets' },
  cat_tuxedo: { name: 'Tuxedo cat', place: 'floor', group: 'pets' },
  cat_ginger: { name: 'Ginger cat', place: 'floor', group: 'pets' },
  cat_white: { name: 'White cat', place: 'floor', group: 'pets' },
  cat_grey: { name: 'Grey cat', place: 'floor', group: 'pets' },
  cat_tabby: { name: 'Tabby cat', place: 'floor', group: 'pets' },
  cat_calico: { name: 'Calico cat', place: 'floor', group: 'pets' },
  cat_siamese: { name: 'Siamese cat', place: 'floor', group: 'pets' },
  dog: { name: 'Sleeping pup', place: 'floor', group: 'pets' },
  dog_golden: { name: 'Golden retriever', place: 'floor', group: 'pets' },
  dog_black_lab: { name: 'Black lab', place: 'floor', group: 'pets' },
  dog_dachshund: { name: 'Dachshund', place: 'floor', group: 'pets' },
  dog_corgi: { name: 'Corgi', place: 'floor', group: 'pets' },
  dog_dalmatian: { name: 'Dalmatian', place: 'floor', group: 'pets' },
  dog_pug: { name: 'Pug', place: 'floor', group: 'pets' },
  dog_poodle: { name: 'Poodle', place: 'floor', group: 'pets' },
  dog_husky: { name: 'Husky', place: 'floor', group: 'pets' },
  dog_beagle: { name: 'Beagle', place: 'floor', group: 'pets' },
  bunny: { name: 'Lop bunny', place: 'floor', group: 'pets' },
  parrot: { name: 'Parrot on a perch', place: 'floor', group: 'pets' },
  goldfish: { name: 'Goldfish bowl', place: 'floor', group: 'pets' },
  tortoise: { name: 'Tortoise', place: 'floor', group: 'pets' },
  hedgehog: { name: 'Hedgehog', place: 'floor', group: 'pets' },
  dragon_emerald: { name: 'Emerald dragon', place: 'floor', group: 'magical' },
  dragon_ruby: { name: 'Ruby dragon', place: 'floor', group: 'magical' },
  dragon_midnight: { name: 'Midnight dragon', place: 'floor', group: 'magical' },
  phoenix: { name: 'Phoenix', place: 'floor', group: 'magical' },
  griffin: { name: 'Griffin', place: 'floor', group: 'magical' },
  unicorn: { name: 'Unicorn', place: 'floor', group: 'magical' },
  kitsune: { name: 'Nine-tailed fox', place: 'floor', group: 'magical' },
  coffee: { name: 'Coffee', place: 'floor', group: 'drinks' },
  tea: { name: 'Cup of tea', place: 'floor', group: 'drinks' },
  teapot: { name: 'Teapot', place: 'floor', group: 'drinks' },
  latte: { name: 'Latte', place: 'floor', group: 'drinks' },
  hot_chocolate: { name: 'Hot chocolate', place: 'floor', group: 'drinks' },
  matcha_latte: { name: 'Matcha latte', place: 'floor', group: 'drinks' },
  iced_coffee: { name: 'Iced coffee', place: 'floor', group: 'drinks' },
  coffee_to_go: { name: 'Coffee to go', place: 'floor', group: 'drinks' },
  french_press: { name: 'French press', place: 'floor', group: 'drinks' },
  wine: { name: 'Glass of wine', place: 'floor', group: 'drinks' },
};
export const ROOM_ITEM_GROUPS: Record<RoomItemGroup, string> = {
  wall: 'Wall',
  furniture: 'Furniture',
  plants: 'Plants',
  lights: 'Lights & fire',
  curios: 'Curios',
  pets: 'Pets',
  magical: 'Magical creatures',
  drinks: 'Drinks',
};

export const RUGS: Record<RugId, string> = {
  none: 'No rug',
  persian: 'Persian medallion',
  oushak: 'Faded rose',
  braided: 'Braided rag',
  sheepskin: 'Sheepskin',
  kilim: 'Kilim',
  moroccan: 'Moroccan shag',
  celestial: 'Sun & moon',
  aubusson: 'Rose garden',
  checker: 'Checkerboard',
  deco_fan: 'Deco fan',
  moss: 'Mossy meadow',
  shell: 'Scallop shell',
};
/** The rug each vibe starts with. */
export const VIBE_RUGS: Record<VibeId, RugId> = {
  cozy_cottage: 'braided',
  dark_academia: 'persian',
  enchanted_forest: 'moss',
  gothic_romance: 'persian',
  modern_minimal: 'moroccan',
  fairytale: 'aubusson',
  seaside: 'shell',
  hedge_witch: 'kilim',
  regency: 'aubusson',
  cherry_blossom: 'oushak',
  celestial: 'celestial',
  autumn_harvest: 'kilim',
  vampire: 'persian',
  fae_garden: 'moss',
  mermaid: 'shell',
  art_deco: 'deco_fan',
};

export const CURTAIN_STYLES: Record<CurtainStyleId, string> = {
  none: 'No curtains',
  tied: 'Tied-back drapes',
  panels: 'Long panels',
  sheer: 'Sheer voile',
  swag: 'Swag & tails',
  pelmet: 'Pelmet & drapes',
  cafe: 'Café curtain',
};
/** Curtain fabrics; null is the room's own accent colour. */
export const CURTAIN_COLORS: { name: string; color: string | null }[] = [
  { name: 'Room colour', color: null },
  { name: 'Ivory', color: '#efe6d2' },
  { name: 'Blush', color: '#e9b2bc' },
  { name: 'Dusty rose', color: '#b86a78' },
  { name: 'Burgundy', color: '#6e1626' },
  { name: 'Mustard', color: '#c8952c' },
  { name: 'Sage', color: '#8ea47a' },
  { name: 'Emerald', color: '#155c40' },
  { name: 'Dusty blue', color: '#7d98b4' },
  { name: 'Navy', color: '#1f2c58' },
  { name: 'Lavender', color: '#a693c8' },
  { name: 'Plum', color: '#4e2050' },
  { name: 'Charcoal', color: '#33302e' },
];
export const curtainColor = (design: Design) => design.curtains.color ?? PALETTES[design.palette].accent;

export const WEATHER: Record<WeatherId, string> = {
  clear: 'Clear',
  rain: 'Rain',
  snow: 'Snow',
};
export const DOOR_STYLES: Record<DoorStyleId, string> = {
  panel: 'Panelled',
  arched: 'Arched',
  double: 'Double',
  gothic: 'Gothic',
  tudor: 'Tudor',
  ogee: 'Ogee',
  dutch: 'Dutch',
};
export const DOOR_FACES: Record<DoorFaceId, string> = {
  raised: 'Raised panels',
  planks: 'Planks & iron straps',
  braced: 'Ledged & braced',
  glass: 'Glass panes',
  carved: 'Carved',
};
export const DOOR_HANDLES: Record<DoorHandleId, string> = {
  knob: 'Knob',
  lever: 'Lever',
  ring: 'Ring latch',
  pull: 'Bar pull',
};
export const DOOR_KNOCKERS: Record<DoorKnockerId, string> = {
  none: 'No knocker',
  ring: 'Ring knocker',
  lion: 'Lion knocker',
  wreath: 'Wreath',
};
export const DOOR_PLAQUES: Record<DoorPlaqueId, string> = {
  none: 'No plaque',
  brass: 'Brass',
  wood: 'Carved wood',
  enamel: 'Enamel',
  slate: 'Slate',
};
/** The face, handle and extras a door has until you choose: planks and a ring latch suit the old-world shapes. */
export function doorExtras(style: DoorStyleId): Omit<Design['door'], 'style' | 'wood' | 'paint' | 'hardware'> {
  const rustic = style === 'arched' || style === 'gothic' || style === 'tudor';
  return { face: rustic ? 'planks' : 'raised', handle: rustic ? 'ring' : 'knob', knocker: 'none', plaque: 'none', plaqueText: '', knockerMetal: null, plaqueColor: null, plaqueInk: null };
}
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
  bronze: { name: 'Bronze', color: '#9a6a32' },
  copper: { name: 'Copper', color: '#c06a3e' },
  black: { name: 'Black', color: '#1d1d1f' },
  pewter: { name: 'Pewter', color: '#8d9096' },
};
/** Colours for the lettering on a door's plaque. */
export const PLAQUE_INKS: { name: string; color: string }[] = [
  { name: 'Gold', color: '#e6c15a' },
  { name: 'Silver', color: '#e4e4e8' },
  { name: 'White', color: '#f7f3ea' },
  { name: 'Black', color: '#1d1a17' },
  { name: 'Brown', color: '#3b2a0c' },
  { name: 'Red', color: '#a5232b' },
];
export const PAINTS: { name: string; color: string | null }[] = [
  { name: 'Natural', color: null },
  { name: 'Sage', color: '#7c9e5e' },
  { name: 'Navy', color: '#203872' },
  { name: 'Black', color: '#1f1c1b' },
  { name: 'Cream', color: '#f4e4bc' },
  { name: 'Oxblood', color: '#741824' },
  { name: 'Blush', color: '#f2a4bc' },
  { name: 'Teal', color: '#16807c' },
  { name: 'Plum', color: '#5e2472' },
  { name: 'Mustard', color: '#d8a22a' },
  { name: 'Forest', color: '#1f5a34' },
  { name: 'Coral', color: '#e8705a' },
  { name: 'Lilac', color: '#b49aea' },
  { name: 'Gold', color: '#d4a83a' },
];
export const KNICKKNACKS: Record<KnickknackKind, { name: string; group: KnickknackGroup }> = {
  candle: { name: 'Candle', group: 'classics' },
  lantern: { name: 'Lantern', group: 'classics' },
  bookend: { name: 'Bookend', group: 'classics' },
  teacup: { name: 'Teacup', group: 'classics' },
  hourglass: { name: 'Hourglass', group: 'classics' },
  skull: { name: 'Skull', group: 'classics' },
  plant: { name: 'Plant', group: 'plants' },
  succulent: { name: 'Succulent', group: 'plants' },
  cactus: { name: 'Cactus', group: 'plants' },
  trailing_ivy: { name: 'Trailing ivy', group: 'plants' },
  snake_plant: { name: 'Snake plant', group: 'plants' },
  bonsai: { name: 'Bonsai', group: 'plants' },
  flower_vase: { name: 'Bud vase', group: 'plants' },
  mushrooms: { name: 'Toadstools', group: 'plants' },
  crystal: { name: 'Crystal', group: 'crystals' },
  amethyst: { name: 'Amethyst cluster', group: 'crystals' },
  rose_quartz: { name: 'Rose quartz', group: 'crystals' },
  quartz_points: { name: 'Quartz points', group: 'crystals' },
  selenite: { name: 'Selenite tower', group: 'crystals' },
  geode: { name: 'Geode', group: 'crystals' },
  crystal_ball: { name: 'Crystal ball', group: 'crystals' },
  cat: { name: 'Cat', group: 'animals' },
  owl: { name: 'Owl', group: 'animals' },
  raven: { name: 'Raven', group: 'animals' },
  frog: { name: 'Frog', group: 'animals' },
  bunny: { name: 'Bunny', group: 'animals' },
  fox: { name: 'Fox', group: 'animals' },
  snail: { name: 'Snail', group: 'animals' },
  potions: { name: 'Potions', group: 'curios' },
  globe: { name: 'Globe', group: 'curios' },
  snow_globe: { name: 'Snow globe', group: 'curios' },
  music_box: { name: 'Music box', group: 'curios' },
  inkwell: { name: 'Quill & ink', group: 'curios' },
  photo: { name: 'Photo frame', group: 'curios' },
  seashell: { name: 'Seashell', group: 'curios' },
  pumpkin: { name: 'Pumpkin', group: 'curios' },
  moon_lamp: { name: 'Moon lamp', group: 'curios' },
  bust: { name: 'Marble bust', group: 'curios' },
  tarot: { name: 'Tarot cards', group: 'curios' },
  perfume: { name: 'Perfume', group: 'curios' },
  pocket_watch: { name: 'Pocket watch', group: 'curios' },
  jar_lights: { name: 'Jar of lights', group: 'curios' },
};
export const KNICKKNACK_GROUPS: Record<KnickknackGroup, string> = {
  classics: 'Classics',
  plants: 'Plants',
  crystals: 'Crystals',
  animals: 'Animals',
  curios: 'Curios',
};

export const VIBES: Record<VibeId, { name: string; blurb: string; preset: Pick<Design, 'wood' | 'palette' | 'bookcaseStyle' | 'podium' | 'spines' | 'dagger' | 'backdrop'> & { door: Pick<Design['door'], 'style' | 'wood' | 'paint' | 'hardware'> & Partial<Design['door']> } }> = {
  cozy_cottage: {
    name: 'Cozy Cottage', blurb: 'Warm oak, candlelight, well-loved spines',
    preset: { wood: 'oak', palette: 'hearth', bookcaseStyle: 'classic', door: { style: 'panel', wood: 'oak', paint: null, hardware: 'brass' }, podium: { style: 'lectern', wood: 'oak' }, spines: { style: 'plain' }, dagger: { style: 'classic', metal: 'steel', grip: 'leather', gem: 'none' }, backdrop: 'hearth' },
  },
  dark_academia: {
    name: 'Dark Academia', blurb: 'Walnut, gilt lettering, old leather',
    preset: { wood: 'walnut', palette: 'scholar', bookcaseStyle: 'arched', door: { style: 'double', wood: 'walnut', paint: null, hardware: 'brass', face: 'carved', handle: 'lever', plaque: 'brass' }, podium: { style: 'pedestal', wood: 'walnut' }, spines: { style: 'gilded' }, dagger: { style: 'ornate', metal: 'gold', grip: 'black', gem: 'ruby' }, backdrop: 'arched_window' },
  },
  enchanted_forest: {
    name: 'Enchanted Forest', blurb: 'Mossy greens and cherry wood',
    preset: { wood: 'cherry', palette: 'moss', bookcaseStyle: 'arched', door: { style: 'arched', wood: 'cherry', paint: null, hardware: 'iron' }, podium: { style: 'stand', wood: 'cherry' }, spines: { style: 'banded' }, dagger: { style: 'kris', metal: 'bronze', grip: 'emerald', gem: 'emerald' }, backdrop: 'forest' },
  },
  gothic_romance: {
    name: 'Gothic Romance', blurb: 'Ebony, candle smoke, crimson',
    preset: { wood: 'ebony', palette: 'nocturne', bookcaseStyle: 'gothic', door: { style: 'gothic', wood: 'ebony', paint: null, hardware: 'iron', knocker: 'lion' }, podium: { style: 'pedestal', wood: 'ebony' }, spines: { style: 'leather' }, dagger: { style: 'ornate', metal: 'obsidian', grip: 'crimson', gem: 'amethyst' }, backdrop: 'rose_window' },
  },
  modern_minimal: {
    name: 'Modern Minimal', blurb: 'Pale birch, quiet neutrals',
    preset: { wood: 'birch', palette: 'linen', bookcaseStyle: 'floating', door: { style: 'panel', wood: 'birch', paint: null, hardware: 'silver', face: 'glass', handle: 'pull' }, podium: { style: 'stand', wood: 'birch' }, spines: { style: 'plain' }, dagger: { style: 'stiletto', metal: 'silver', grip: 'black', gem: 'none' }, backdrop: 'gallery' },
  },
  fairytale: {
    name: 'Fairytale', blurb: 'Whitewashed shelves and sugared pastels',
    preset: { wood: 'whitewash', palette: 'confection', bookcaseStyle: 'arched', door: { style: 'arched', wood: 'whitewash', paint: '#f2a4bc', hardware: 'brass' }, podium: { style: 'lectern', wood: 'whitewash' }, spines: { style: 'banded' }, dagger: { style: 'ornate', metal: 'gold', grip: 'bone', gem: 'sapphire' }, backdrop: 'starry' },
  },  seaside: {
    name: 'Seaside Cottage', blurb: 'Driftwood, sea glass and coral',
    preset: { wood: 'driftwood', palette: 'tide', bookcaseStyle: 'cottage', door: { style: 'dutch', wood: 'driftwood', paint: '#16807c', hardware: 'silver', face: 'braced', handle: 'ring', plaque: 'enamel' }, podium: { style: 'stand', wood: 'driftwood' }, spines: { style: 'banded' }, dagger: { style: 'stiletto', metal: 'silver', grip: 'bone', gem: 'sapphire' }, backdrop: 'seaside' },
  },
  hedge_witch: {
    name: 'Hedge Witch', blurb: 'Drying herbs, amber candles, a harvest moon',
    preset: { wood: 'walnut', palette: 'cauldron', bookcaseStyle: 'mushroom', door: { style: 'arched', wood: 'walnut', paint: null, hardware: 'iron' }, podium: { style: 'lectern', wood: 'walnut' }, spines: { style: 'leather' }, dagger: { style: 'kris', metal: 'bronze', grip: 'leather', gem: 'amethyst' }, backdrop: 'harvest_moon' },
  },
  regency: {
    name: 'Regency Ballroom', blurb: 'Emerald damask, gilt and candlelight',
    preset: { wood: 'mahogany', palette: 'regency', bookcaseStyle: 'rococo', door: { style: 'double', wood: 'mahogany', paint: null, hardware: 'brass', face: 'carved', knocker: 'ring' }, podium: { style: 'pedestal', wood: 'mahogany' }, spines: { style: 'gilded' }, dagger: { style: 'ornate', metal: 'gold', grip: 'emerald', gem: 'emerald' }, backdrop: 'chandelier' },
  },
  cherry_blossom: {
    name: 'Cherry Blossom', blurb: 'Rosewood, petals and paper lanterns',
    preset: { wood: 'rosewood', palette: 'blossom', bookcaseStyle: 'ogee', door: { style: 'arched', wood: 'rosewood', paint: null, hardware: 'brass' }, podium: { style: 'stand', wood: 'rosewood' }, spines: { style: 'plain' }, dagger: { style: 'stiletto', metal: 'gold', grip: 'crimson', gem: 'ruby' }, backdrop: 'blossom' },
  },
  celestial: {
    name: 'Celestial', blurb: 'Midnight blue, gold stars and moonlight',
    preset: { wood: 'ebony', palette: 'celestial', bookcaseStyle: 'keyhole', door: { style: 'arched', wood: 'ebony', paint: '#203872', hardware: 'brass' }, podium: { style: 'pedestal', wood: 'ebony' }, spines: { style: 'gilded' }, dagger: { style: 'ornate', metal: 'gold', grip: 'black', gem: 'sapphire' }, backdrop: 'starry' },
  },
  autumn_harvest: {
    name: 'Autumn Harvest', blurb: 'Pumpkin, mustard and a crackling fire',
    preset: { wood: 'maple', palette: 'harvest', bookcaseStyle: 'cottage', door: { style: 'panel', wood: 'maple', paint: null, hardware: 'iron', face: 'braced', handle: 'ring', knocker: 'wreath' }, podium: { style: 'lectern', wood: 'maple' }, spines: { style: 'leather' }, dagger: { style: 'classic', metal: 'bronze', grip: 'leather', gem: 'none' }, backdrop: 'hearth' },
  },
  vampire: {
    name: "Vampire's Parlor", blurb: 'Blood-red velvet, ebony and gold',
    preset: { wood: 'ebony', palette: 'velvet', bookcaseStyle: 'coffin', door: { style: 'gothic', wood: 'ebony', paint: null, hardware: 'brass' }, podium: { style: 'pedestal', wood: 'ebony' }, spines: { style: 'gilded' }, dagger: { style: 'ornate', metal: 'gold', grip: 'crimson', gem: 'ruby' }, backdrop: 'chandelier' },
  },
  fae_garden: {
    name: 'Fae Garden', blurb: 'Lilac, mint and a hollow tree',
    preset: { wood: 'birch', palette: 'meadow', bookcaseStyle: 'tree', door: { style: 'arched', wood: 'birch', paint: '#b49aea', hardware: 'silver' }, podium: { style: 'stand', wood: 'birch' }, spines: { style: 'banded' }, dagger: { style: 'kris', metal: 'silver', grip: 'emerald', gem: 'amethyst' }, backdrop: 'forest' },
  },
  mermaid: {
    name: 'Mermaid Lagoon', blurb: 'Deep teal, pearl and pink shells',
    preset: { wood: 'whitewash', palette: 'lagoon', bookcaseStyle: 'sweetheart', door: { style: 'arched', wood: 'whitewash', paint: '#16807c', hardware: 'silver' }, podium: { style: 'stand', wood: 'whitewash' }, spines: { style: 'banded' }, dagger: { style: 'kris', metal: 'silver', grip: 'bone', gem: 'amethyst' }, backdrop: 'seaside' },
  },
  art_deco: {
    name: 'Art Deco', blurb: 'Black lacquer, gold and emerald',
    preset: { wood: 'ebony', palette: 'deco', bookcaseStyle: 'stepped', door: { style: 'double', wood: 'ebony', paint: null, hardware: 'brass', face: 'glass', handle: 'pull', plaque: 'brass' }, podium: { style: 'pedestal', wood: 'ebony' }, spines: { style: 'gilded' }, dagger: { style: 'stiletto', metal: 'gold', grip: 'black', gem: 'emerald' }, backdrop: 'sunburst' },
  },
};

export function designFromVibe(vibe: VibeId): Design {
  const p = VIBES[vibe].preset;
  return { vibe, ...p, door: { ...doorExtras(p.door.style), ...p.door }, podium: { ...p.podium }, spines: { ...p.spines }, dagger: { ...p.dagger }, weather: 'clear', roomItems: [], roomHide: {}, rug: VIBE_RUGS[vibe], curtains: { style: 'none', color: null }, bookcases: {}, knickknacks: [], bookOrder: {}, readingStreak: true };
}

/** Fill in anything missing (older rows, partial JSON) with the vibe's defaults. */
export function resolveDesign(partial: Partial<Design> | null | undefined): Design {
  const vibe = partial?.vibe && VIBES[partial.vibe] ? partial.vibe : 'cozy_cottage';
  const base = designFromVibe(vibe);
  return {
    ...base,
    ...partial,
    vibe,
    door: (() => {
      // A door chosen before faces and handles could be: the extras that suit its shape.
      const style = partial?.door?.style && DOOR_STYLES[partial.door.style] ? partial.door.style : base.door.style;
      const door = { ...base.door, ...(style !== base.door.style ? doorExtras(style) : {}), ...partial?.door, style };
      const extras = doorExtras(style);
      return {
        ...door,
        face: DOOR_FACES[door.face] ? door.face : extras.face,
        handle: DOOR_HANDLES[door.handle] ? door.handle : extras.handle,
        knocker: DOOR_KNOCKERS[door.knocker] ? door.knocker : 'none',
        plaque: DOOR_PLAQUES[door.plaque] ? door.plaque : 'none',
        plaqueText: typeof door.plaqueText === 'string' ? door.plaqueText : '',
        hardware: HARDWARE[door.hardware] ? door.hardware : base.door.hardware,
        knockerMetal: door.knockerMetal && HARDWARE[door.knockerMetal] ? door.knockerMetal : null,
        plaqueColor: typeof door.plaqueColor === 'string' ? door.plaqueColor : null,
        plaqueInk: typeof door.plaqueInk === 'string' ? door.plaqueInk : null,
      };
    })(),
    podium: { ...base.podium, ...partial?.podium },
    spines: { ...base.spines, ...partial?.spines },
    dagger: { ...base.dagger, ...partial?.dagger },
    backdrop: partial?.backdrop && BACKDROPS[partial.backdrop] ? partial.backdrop : base.backdrop,
    weather: partial?.weather && WEATHER[partial.weather] ? partial.weather : base.weather,
    bookcaseStyle: partial?.bookcaseStyle && BOOKCASE_STYLES[partial.bookcaseStyle] ? partial.bookcaseStyle : base.bookcaseStyle,
    bookcases: partial?.bookcases ?? {},
    knickknacks: (partial?.knickknacks ?? []).filter((k) => KNICKKNACKS[k.kind]),
    roomItems: (partial?.roomItems ?? []).filter((it) => ROOM_ITEMS[it.kind]),
    bookOrder: partial?.bookOrder && typeof partial.bookOrder === 'object' ? partial.bookOrder : {},
    roomHide: partial?.roomHide ?? {},
    readingStreak: partial?.readingStreak !== false,
    // Before rugs could be chosen, taking the rug out was a switch of its own.
    rug: partial?.rug && RUGS[partial.rug] ? partial.rug : partial?.roomHide?.rug ? 'none' : base.rug,
    curtains: {
      style: partial?.curtains?.style && CURTAIN_STYLES[partial.curtains.style] ? partial.curtains.style : 'none',
      color: partial?.curtains?.color ?? null,
    },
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

