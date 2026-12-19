import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type PanResponderGestureState, type ScrollViewInstance, type ViewStyle } from 'react-native';

import { useDragHandlers, type DragCallbacks } from '@/lib/useDragHandlers';
import { useKeptScroll } from '@/lib/useKeptScroll';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { bookcaseLook, PALETTES, ROOM_BOOKCASE_SHELVES, shade, WOODS, type BookcaseStyleId, type BookPlace, type Design, type Knickknack, type KnickknackKind, type RoomShelfThing } from '@/lib/design';
import { justReleased, useToday } from '@/lib/releases';
import type { Book, ShelfKey } from '@/lib/types';

import { KnickknackArt, KNICKKNACK_HEIGHT, KNICKKNACK_WIDTH } from './Knickknack';
import { lightDefs, Texture, woodDefs } from './materials';
import { Cover, coverMetrics } from './Cover';

const BOARD = 10;
const PAD = 6;

type Wood = { base: string; dark: string; light: string };
type RowBox = { x: number; y: number; w: number };
type Geometry = {
  style: BookcaseStyleId;
  width: number;
  height: number;
  frameX: number;
  frameW: number;
  post: number;
  top: number; // y where the first shelf opening starts
  bodyBottom: number; // y below the last board
  rows: RowBox[];
  outline?: { outer: string; inner: string }; // traced silhouette for curved, organic shapes
  lift?: number; // y where a traced body starts (room above is for a canopy, cap, etc.)
};

/**
 * Shapes traced from a width profile: `half(y)` is the half-width of the body at height y.
 * head: space between the body's top and the first shelf. arch: rounded top of the opening.
 */
type Profile = {
  lift: (fw: number) => number;
  head: (fw: number) => number;
  foot: number;
  post: number;
  arch: (iw: number) => number;
  half: (y: number, top: number, bottom: number, fw: number) => number;
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
const PROFILES: Partial<Record<BookcaseStyleId, Profile>> = {
  coffin: {
    lift: () => 4, head: () => 36, foot: 12, post: 12, arch: () => 0,
    half: (y, t, b, fw) => {
      const f = (y - t) / (b - t);
      return (fw / 2) * (f < 0.24 ? lerp(0.62, 1, f / 0.24) : lerp(1, 0.7, (f - 0.24) / 0.76));
    },
  },
  keyhole: {
    lift: () => 2, head: (fw) => fw * 0.2, foot: 22, post: 12, arch: () => 0,
    half: (y, t, b, fw) => {
      const r = fw * 0.36;
      const cy = t + r;
      const circle = Math.abs(y - cy) < r ? Math.sqrt(r * r - (y - cy) ** 2) : 0;
      const neck = cy + r * 0.3;
      const flare = y >= neck ? lerp(fw * 0.22, fw / 2, (y - neck) / Math.min(b - neck, fw * 0.9)) : 0; // then straight sides
      return Math.max(circle, flare);
    },
  },
  tree: {
    lift: (fw) => Math.min(110, fw * 0.3), head: () => 30, foot: 4, post: 14, arch: (iw) => Math.min(70, iw * 0.32),
    half: (y, t, b, fw) => {
      const wave = 0.8 + 0.04 * Math.sin(y / 23) + 0.025 * Math.sin(y / 9 + 1);
      const roots = y > b - 46 ? ((y - (b - 46)) / 46) ** 2 * 0.2 : 0;
      return Math.min(fw / 2, (fw / 2) * (wave + roots));
    },
  },
  mushroom: {
    lift: (fw) => Math.min(120, fw * 0.34), head: () => 22, foot: 4, post: 12, arch: (iw) => Math.min(56, iw * 0.28),
    half: (y, t, b, fw) => {
      const f = (y - t) / (b - t);
      return (fw / 2) * (0.72 + Math.sin(Math.PI * f) * 0.05 + (f > 0.86 ? ((f - 0.86) / 0.14) * 0.2 : 0));
    },
  },
};

function traced(style: BookcaseStyleId, spec: Profile, width: number, rowCount: number, rowH: number): Geometry {
  const pitch = rowH + BOARD;
  const fw = width;
  const cx = fw / 2;
  const post = spec.post;
  const lift = spec.lift(fw);
  const arch = spec.arch(fw - post * 2);
  const head = Math.max(spec.head(fw), post + arch * 0.75);
  const top = lift + head;
  const bottom = top + rowCount * pitch + 6;
  const half = (y: number) => spec.half(y, lift, bottom, fw);
  const innerTop = lift + post;
  const innerHalf = (y: number) => {
    let h = half(y) - post;
    if (arch > 0 && y < innerTop + arch) {
      const d = (innerTop + arch - y) / arch;
      h = Math.min(h, d >= 1 ? 0 : (fw / 2 - post) * Math.sqrt(1 - d * d));
    }
    return Math.max(0, h);
  };
  const trace = (y0: number, y1: number, h: (y: number) => number) => {
    const n = 64;
    const ys = Array.from({ length: n + 1 }, (_, i) => y0 + ((y1 - y0) * i) / n);
    const left = ys.map((y) => `${(cx - h(y)).toFixed(1)} ${y.toFixed(1)}`);
    const right = ys.reverse().map((y) => `${(cx + h(y)).toFixed(1)} ${y.toFixed(1)}`);
    return `M${left.join(' L')} L${right.join(' L')} Z`;
  };
  const rows = Array.from({ length: rowCount }, (_, i) => {
    const y = top + i * pitch;
    const hw = Math.max(0, Math.min(innerHalf(y + 4), innerHalf(y + pitch)) - 3);
    return { x: cx - hw, y, w: hw * 2 };
  });
  return {
    style, width, height: bottom + spec.foot, frameX: 0, frameW: fw, post, top, bodyBottom: bottom, rows, lift,
    outline: { outer: trace(lift, bottom, half), inner: trace(innerTop, bottom - 6, innerHalf) },
  };
}

/** Where every shelf sits for a given shape, width and number of shelves. */
export function geometry(style: BookcaseStyleId, width: number, rowCount: number, rowH: number): Geometry {
  const pitch = rowH + BOARD;
  const frameW = style === 'tower' ? Math.min(width, Math.max(150, width * 0.66)) : width;
  const frameX = (width - frameW) / 2;
  const spec = PROFILES[style];
  if (spec) return traced(style, spec, width, rowCount, rowH);
  const post = style === 'floating' ? 0 : style === 'round' ? 14 : style === 'castle' ? 24 : style === 'revival' ? 16 : style === 'cloister' ? 14 : 12;
  const innerX = frameX + post;
  const innerW = frameW - post * 2;
  const rect = (top: number) => Array.from({ length: rowCount }, (_, r) => ({ x: innerX, y: top + r * pitch, w: innerW }));

  switch (style) {
    case 'floating': {
      const rows = Array.from({ length: rowCount }, (_, r) => ({ x: 4, y: r * pitch + 6, w: width - 8 }));
      return { style, width, height: rowCount * pitch + 20, frameX: 0, frameW: width, post, top: 6, bodyBottom: rowCount * pitch + 6, rows };
    }
    case 'round': {
      const rowsH = rowCount * pitch;
      const height = Math.max(rowsH + rowH * 1.4 + post * 2, frameW);
      const r = frameW / 2 - post;
      const capTop = post + r;
      const capBottom = height - post - r;
      const halfAt = (y: number) => {
        const d = y < capTop ? capTop - y : y > capBottom ? y - capBottom : 0;
        return d >= r ? 0 : Math.sqrt(r * r - d * d);
      };
      const top = (height - rowsH) / 2;
      const rows = Array.from({ length: rowCount }, (_, i) => {
        const y = top + i * pitch;
        const hw = Math.max(0, Math.min(halfAt(y), halfAt(y + pitch)) - 4);
        return { x: frameX + frameW / 2 - hw, y, w: hw * 2 };
      });
      return { style, width, height: height + 16, frameX, frameW, post, top, bodyBottom: height, rows };
    }
    case 'stepped': {
      const crest = 20;
      const step = Math.min(26, frameW * 0.07, rowCount > 1 ? (innerW * 0.2) / (rowCount - 1) : 26); // top shelf keeps 60% of the width
      const rows = Array.from({ length: rowCount }, (_, r) => {
        const inset = (rowCount - 1 - r) * step;
        return { x: innerX + inset, y: crest + r * pitch, w: innerW - inset * 2 };
      });
      const bodyBottom = crest + rowCount * pitch + 6;
      return { style, width, height: bodyBottom + 20, frameX, frameW, post, top: crest, bodyBottom, rows };
    }
    default: {
      const top =
        style === 'arched' ? Math.min(96, frameW * 0.24)
        : style === 'gothic' ? Math.min(130, frameW * 0.36) + 14
        : style === 'tower' ? frameW * 0.42 + 18
        : style === 'cathedral' ? Math.min(180, frameW * 0.5) + 16
        : style === 'ogee' ? Math.min(150, frameW * 0.42) + 8
        : style === 'sweetheart' ? Math.min(90, frameW / 4) + 16
        : style === 'rococo' ? 70
        : style === 'castle' ? 76
        : style === 'cottage' ? Math.min(130, frameW * 0.36) + 12
        : style === 'revival' ? Math.max(84, Math.min(104, frameW * 0.26) + 24)
        : style === 'cloister' ? 80
        : style === 'lancet' ? Math.min(120, (frameW - 24) * 0.38) + 26
        : style === 'victorian' ? 98
        : 28;
      const bodyBottom = top + rowCount * pitch + 6;
      const drawers = style === 'apothecary' ? 64 : 0;
      return { style, width, height: bodyBottom + drawers + 22, frameX, frameW, post, top, bodyBottom, rows: rect(top) };
    }
  }
}

type Item = { type: 'book'; book: Book; width: number } | { type: 'knick'; k: Knickknack; width: number };
type Measure = { kWidth: (k: Knickknack) => number; bWidth: (b: Book) => number; scale: number };

function measure(design: Design, rowH: number): Measure {
  const scale = (rowH * 0.8) / KNICKKNACK_HEIGHT;
  const palette = PALETTES[design.palette];
  return {
    scale,
    kWidth: (k) => KNICKKNACK_WIDTH[k.kind] * scale + 6,
    bWidth: (b) => coverMetrics(b, palette, rowH).width + 4,
  };
}

const fillOf = (k: Knickknack) => k.fill ?? 0;

/**
 * Put decorations, then books (from `start`), on one shelf `w` wide. `here` is in the order to try them:
 * decorations that don't fit come back in `spill`, to go on the next shelf, so nothing ever runs past the
 * edge of the shelf. (A shelf with no other decoration takes one, however wide.)
 */
function fillRow(w: number, books: Book[], start: number, here: Knickknack[], m: Measure) {
  let free = w - PAD * 2;
  const placed: Knickknack[] = [];
  const spill: Knickknack[] = [];
  for (const k of here) {
    if (m.kWidth(k) <= free || !placed.length) {
      placed.push(k);
      free -= m.kWidth(k);
    } else spill.push(k);
  }
  const items: Item[] = [];
  let bi = start;
  while (bi < books.length && m.bWidth(books[bi]) <= free) {
    free -= m.bWidth(books[bi]);
    items.push({ type: 'book', book: books[bi], width: m.bWidth(books[bi]) });
    bi++;
  }
  for (const k of placed) items.splice(Math.min(k.slot, items.length), 0, { type: 'knick', k, width: m.kWidth(k) });
  // A shelf the next book didn't fit on is full: its books spread out to the frame rather than stop short of it.
  return { items, next: bi, spill, full: bi < books.length };
}

const bySlot = (a: Knickknack, b: Knickknack) => a.slot - b.slot;
/** Decorations that spilled off the shelf above go first, at the left end, then this shelf's own. */
const shelfDecor = (carried: Knickknack[], own: Knickknack[]) => [...carried.map((k) => ({ ...k, slot: -1 })), ...[...own].sort(bySlot)];

/** Put books (from `start`) on the shelves of a bookcase, around their decorations. */
function fillShelves(geo: Geometry, books: Book[], start: number, knicks: Knickknack[], m: Measure) {
  const rows: Item[][] = [];
  const full: boolean[] = [];
  let bi = start;
  let carry: Knickknack[] = [];
  geo.rows.forEach((box, r) => {
    const { items, next, spill, full: isFull } = fillRow(box.w, books, bi, shelfDecor(carry, knicks.filter((k) => k.row === r)), m);
    rows.push(items);
    full.push(isFull);
    bi = next;
    carry = spill;
  });
  return { rows, full, next: bi, leftover: carry.length };
}

/** Growing layout (previews): add shelves until every book fits. Shows the first fill's decorations. */
function layout(style: BookcaseStyleId, width: number, books: Book[], knicks: Knickknack[], rowH: number, minRows: number, design: Design) {
  const m = measure(design, rowH);
  const first = knicks.filter((k) => fillOf(k) === 0);
  const maxKnickRow = first.reduce((mx, k) => Math.max(mx, k.row), -1);
  for (let count = Math.max(minRows, maxKnickRow + 1); ; count++) {
    const geo = geometry(style, width, count, rowH);
    const { rows, full, next, leftover } = fillShelves(geo, books, 0, first, m);
    if ((next >= books.length && !leftover) || count > 400 || width < 60) return { geo, rows, full, scale: m.scale };
  }
}

/**
 * Decorations are stored as a set of shelves and a shelf in that set, from when bookcases slid sideways
 * between sets of five: set 2, shelf 1 is the shelf just below set 1's last. Always counted in fives,
 * however many shelves the frame shows, so a decoration stays on its shelf on a phone and a big screen.
 */
const STORED_SET = 5;
/** Which shelf a decoration is on, counting down from the top of a scrolling bookcase. */
export const shelfIndexOf = (k: Knickknack) => fillOf(k) * STORED_SET + k.row;
/** The stored position for shelf `index` of a scrolling bookcase. */
export const shelfPosition = (index: number) => ({ fill: Math.floor(index / STORED_SET), row: index % STORED_SET });

/**
 * The window a scrolling bookcase's shelves move through: as wide as every shelf opening it
 * passes, so no book ever pokes out past the frame.
 */
function shelfWindow(geo: Geometry) {
  const left = Math.max(...geo.rows.map((r) => r.x));
  const right = Math.min(...geo.rows.map((r) => r.x + r.w));
  return { x: left, w: Math.max(0, right - left), top: geo.rows[0]?.y ?? geo.top };
}

type Places = Record<string, BookPlace>;

/**
 * With free move, each shelf's own books in their places; books not given a place yet (added since)
 * go at the end of the last shelf in use. Shelves are counted from the top, 0 first.
 */
function freeShelves(books: Book[], places: Places) {
  const own = new Map<number, { b: Book; i: number; o: number }[]>();
  const loose: Book[] = [];
  let last = 0;
  books.forEach((b, o) => {
    const p = places[b.id];
    if (!p || !(p.s >= 0)) return loose.push(b);
    own.set(p.s, [...(own.get(p.s) ?? []), { b, i: p.i, o }]);
    last = Math.max(last, p.s);
  });
  const byShelf = new Map([...own].map(([s, list]) => [s, list.sort((x, y) => x.i - y.i || x.o - y.o).map((x) => x.b)]));
  if (loose.length) byShelf.set(last, [...(byShelf.get(last) ?? []), ...loose]);
  return { byShelf, last };
}

/**
 * Scrolling layout: the frame shows `rowCount` shelves, and the shelves inside it run on down as far
 * as the books need, at least as many as the frame shows.
 *
 * With `places` (free move) each book stands on its own shelf; a shelf with more than fit passes the
 * rest on to the front of the next shelf down, so books never overlap and are always on a shelf. One
 * empty shelf is kept below the last one in use, to move books onto.
 */
function scrollLayout(style: BookcaseStyleId, width: number, books: Book[], knicks: Knickknack[], rowH: number, rowCount: number, design: Design, places?: Places | null) {
  const m = measure(design, rowH);
  const geo = geometry(style, width, rowCount, rowH);
  const win = shelfWindow(geo);
  const lastDecorated = knicks.reduce((mx, k) => Math.max(mx, shelfIndexOf(k)), -1);
  const shelves: Item[][] = [];
  const full: boolean[] = [];
  let carry: Knickknack[] = [];
  if (places) {
    const { byShelf, last } = freeShelves(books, places);
    let passed: Book[] = [];
    for (let r = 0; r < rowCount || passed.length || r <= last + 1 || r <= lastDecorated || carry.length; r++) {
      const here = [...passed, ...(byShelf.get(r) ?? [])];
      const { items, next, spill, full: isFull } = fillRow(win.w, here, 0, shelfDecor(carry, knicks.filter((k) => shelfIndexOf(k) === r)), m);
      shelves.push(items);
      full.push(isFull);
      carry = spill;
      passed = here.slice(next);
      // A shelf too narrow for even one book would run on forever; stop once nothing more fits.
      if (next === 0 && passed.length && r > last + 1 && r >= lastDecorated && !carry.length) break;
      if (r > 5000) break;
    }
    return { geo, win, shelves, full, scale: m.scale };
  }
  let bi = 0;
  for (let r = 0; r < rowCount || bi < books.length || r <= lastDecorated || carry.length; r++) {
    const { items, next, spill, full: isFull } = fillRow(win.w, books, bi, shelfDecor(carry, knicks.filter((k) => shelfIndexOf(k) === r)), m);
    shelves.push(items);
    full.push(isFull);
    carry = spill;
    // A shelf too narrow for even one book would run on forever; stop once nothing more fits.
    if (next === bi && bi < books.length && r >= lastDecorated && r >= rowCount && !carry.length) break;
    bi = next;
    if (r > 5000) break;
  }
  return { geo, win, shelves, full, scale: m.scale };
}

/** With free move, the places books are kept in on this bookcase; null when it's sorted instead. */
export function freePlaces(design: Design, shelf: ShelfKey): Places | null {
  const order = design.bookOrder[shelf];
  return order?.sort === 'free' ? (order.places ?? {}) : null;
}

/** Every book's place as drawn: its shelf, and where it stands among that shelf's books. */
export function placesOf(shelves: Item[][]): Places {
  const out: Places = {};
  shelves.forEach((items, s) => {
    let i = 0;
    for (const it of items) if (it.type === 'book') out[it.book.id] = { s, i: i++ };
  });
  return out;
}

/** Where each item on a shelf starts, left to right, as the row draws them (spread out to the frame when full). */
function itemLefts(items: Item[], shelfW: number, isFull: boolean) {
  const used = items.reduce((sum, it) => sum + it.width, 0);
  const gap = isFull && items.length > 1 ? Math.max(0, (shelfW - PAD * 2 - used) / (items.length - 1)) : 0;
  let x = PAD;
  return items.map((it) => {
    const left = x;
    x += it.width + gap;
    return left;
  });
}

/** Rows exactly as <Bookcase> will draw them at this width (used for moving knickknacks). */
export function bookcaseRows(shelf: ShelfKey, books: Book[], design: Design, width: number, rowHeight = 120, minRows = 4) {
  const knicks = design.knickknacks.filter((k) => k.shelf === shelf);
  return layout(bookcaseLook(design, shelf).style, width, books, knicks, rowHeight, minRows, design).rows;
}

/** Every shelf of a scrolling bookcase, top to bottom (used for decorating, and to start free move from what's shown). */
export function bookcaseShelves(shelf: ShelfKey, books: Book[], design: Design, width: number, rowHeight: number, rowCount: number) {
  const knicks = design.knickknacks.filter((k) => k.shelf === shelf);
  return scrollLayout(bookcaseLook(design, shelf).style, width, books, knicks, rowHeight, rowCount, design, freePlaces(design, shelf)).shelves;
}

/**
 * How much room decorations have on each shelf of a scrolling bookcase, and how wide one of a kind is,
 * so a new or moved decoration can go on a shelf it fits on.
 */
export function decorationRoom(shelf: ShelfKey, design: Design, width: number, rowHeight: number, rowCount: number) {
  const m = measure(design, rowHeight);
  const win = shelfWindow(geometry(bookcaseLook(design, shelf).style, width, rowCount, rowHeight));
  return { shelfWidth: win.w - PAD * 2, widthOf: (kind: Knickknack['kind']) => KNICKKNACK_WIDTH[kind] * m.scale + 6 };
}

/**
 * The row height at which a bookcase of `rows` shelves is as tall as `maxHeight`, so the bookcase
 * fills the space exactly. Kept between `minRow` and `maxRow` so the books stay a sensible size.
 */
export function fitBookcase(shelf: ShelfKey, design: Design, width: number, maxHeight: number, rows = 5, minRow = 70, maxRow = 160) {
  const style = bookcaseLook(design, shelf).style;
  let lo = minRow;
  let hi = maxRow;
  if (geometry(style, width, rows, lo).height > maxHeight) return { rows, rowHeight: minRow };
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (geometry(style, width, rows, mid).height <= maxHeight) lo = mid;
    else hi = mid;
  }
  return { rows, rowHeight: Math.floor(lo) };
}

// ---- A bookcase standing in the podium room ----
// Always the same size and four shelves, in the room's bookcase style and wood, so changing your
// bookcases changes it too. What's on each shelf is chosen for it alone; whatever no longer fits
// (a narrower style, say) waits off the shelf until there's room again.

/** Its drawing box, in the room's units (an item of usual size). */
export const ROOM_BOOKCASE_SIZE = { w: 150, h: 270 };

function roomBookcaseLook(design: Design) {
  const wood = WOODS[design.wood];
  return { style: design.bookcaseStyle, wood, back: shade(wood.dark, -0.35) };
}

export type RoomShelfItem = { thing: RoomShelfThing; index: number; width: number; book?: Book };

/**
 * How a room bookcase's shelves come out in the room's current bookcase style: each shelf's things
 * in order, as many as fit (`shown`), how many wait off it (`hidden`), and the room left (`free`, px).
 */
export function roomBookcaseLayout(design: Design, books: Book[], shelves: RoomShelfThing[][] = []) {
  const { w, h } = ROOM_BOOKCASE_SIZE;
  const { style } = roomBookcaseLook(design);
  // The shelves as tall as will let the whole bookcase fit its box.
  let lo = 22;
  let hi = 54;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (geometry(style, w, ROOM_BOOKCASE_SHELVES, mid).height <= h) lo = mid;
    else hi = mid;
  }
  const rowH = Math.floor(lo);
  const geo = geometry(style, w, ROOM_BOOKCASE_SHELVES, rowH);
  const m = measure(design, rowH);
  const byId = new Map(books.map((b) => [b.id, b]));
  const knickWidth = (kind: KnickknackKind) => KNICKKNACK_WIDTH[kind] * m.scale + 6;
  const rows = geo.rows.map((box, r) => {
    let free = box.w - PAD * 2;
    const shown: RoomShelfItem[] = [];
    let hidden = 0;
    (shelves[r] ?? []).forEach((thing, index) => {
      const book = 'book' in thing ? byId.get(thing.book) : undefined;
      if ('book' in thing && !book) return; // a book since deleted
      const width = book ? m.bWidth(book) : knickWidth((thing as { knick: KnickknackKind }).knick);
      if (width <= free && !hidden) {
        shown.push({ thing, index, width, book });
        free -= width;
      } else hidden++;
    });
    return { shown, hidden, free, width: box.w - PAD * 2 };
  });
  return {
    geo,
    rowH,
    scale: m.scale,
    rows,
    /** Whether a book or knick-knack would still fit on shelf `r`. */
    fits: (r: number, thing: RoomShelfThing) => {
      const row = rows[r];
      if (!row || row.hidden) return false;
      const book = 'book' in thing ? byId.get(thing.book) : undefined;
      const width = book ? m.bWidth(book) : 'knick' in thing ? knickWidth(thing.knick) : Infinity;
      return width <= row.free;
    },
  };
}

/** A room bookcase drawn at its usual size (ROOM_BOOKCASE_SIZE); scale it from outside. */
export function RoomBookcaseArt({ design, books, shelves, selectedShelf, onShelfPress, onBookPress }: { design: Design; books: Book[]; shelves?: RoomShelfThing[][]; selectedShelf?: number; onShelfPress?: (r: number) => void; /** Its books can be tapped, as on any other bookcase. */ onBookPress?: (book: Book) => void }) {
  const { w, h } = ROOM_BOOKCASE_SIZE;
  const look = roomBookcaseLook(design);
  const palette = PALETTES[design.palette];
  const { geo, rowH, scale, rows } = roomBookcaseLayout(design, books, shelves);
  return (
    <View pointerEvents="box-none" style={{ width: w, height: h }}>
      {/* Standing on the floor: the bookcase's foot at the bottom of its box, whatever its shape. */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: (w - geo.width) / 2, top: h - geo.height, width: geo.width, height: geo.height }}>
        <Frame geo={geo} wood={look.wood} back={look.back} rowH={rowH} accent={palette.accent} />
        {rows.map((row, r) => {
          const box = geo.rows[r];
          return (
            <View key={r} pointerEvents={onBookPress && !onShelfPress ? 'box-none' : 'none'} style={[styles.row, { left: box.x, top: box.y, width: box.w, height: rowH, paddingHorizontal: PAD }]}>
              {row.shown.map((it) =>
                it.book ? (
                  <Cover key={it.index} book={it.book} palette={palette} spineStyle={design.spines.style} shelfHeight={rowH} bare onPress={onBookPress && !onShelfPress ? () => onBookPress(it.book!) : undefined} />
                ) : (
                  <View key={it.index} style={styles.knick}>
                    <KnickknackArt kind={(it.thing as { knick: KnickknackKind }).knick} scale={scale} accent={palette.accent} />
                  </View>
                )
              )}
            </View>
          );
        })}
        {onShelfPress &&
          geo.rows.map((box, r) => (
            <Pressable
              key={`p${r}`}
              onPress={() => onShelfPress(r)}
              accessibilityRole="button"
              accessibilityLabel={`Shelf ${r + 1}`}
              accessibilityState={{ selected: selectedShelf === r }}
              style={[styles.shelfPick, { left: box.x - 2, top: box.y - 2, width: box.w + 4, height: rowH + BOARD + 2 }, selectedShelf === r && styles.shelfPicked]}
            />
          ))}
      </View>
    </View>
  );
}

type Props = {
  shelf: ShelfKey;
  books: Book[];
  design: Design;
  rowHeight?: number;
  minRows?: number;
  /** Shelves the frame shows; the shelves inside scroll up and down past them. Omit to grow instead. */
  rows?: number;
  /** Called with the shelf at the top of the frame as the shelves scroll. */
  onTopShelfChange?: (index: number) => void;
  /** A shelf to keep in view: the shelves scroll to it if it's out of the frame (a decoration being moved). */
  revealShelf?: number | null;
  onBookPress?: (book: Book) => void;
  /** Names the shelves' scroll, so it stays where it was when you come back from a book. Omit to start at the top. */
  keepScroll?: string;
  selectedKnickknack?: string | null;
  onKnickknackPress?: (k: Knickknack) => void;
  /** Free move: books can be picked up and dragged to any shelf (a scrolling bookcase only). */
  moving?: boolean;
  /** Where every book now stands, after one was moved. */
  onPlaces?: (places: Places) => void;
};

/** How near the top or bottom of the frame a dragged book scrolls the shelves, as a share of a shelf. */
const EDGE = 0.35;
const EDGE_EVERY_MS = 450;

type Drag = {
  book: Book;
  /** Where in the book it was picked up. */
  grabX: number;
  grabY: number;
  /** The finger, in the shelves' own coordinates (top of the first shelf = 0), and where it started. */
  x: number;
  y: number;
  x0: number;
  y0: number;
  /** How far the shelves were scrolled when it was picked up, and now. */
  scroll0: number;
  scroll: number;
  /** The shelf it would go on, and its place among that shelf's books. */
  target: { s: number; j: number } | null;
};

/** A book that can be picked up and dragged: the move goes to `onMove`, the drop to `onEnd`. */
function DragHandle({ children, ...callbacks }: { children: ReactNode } & DragCallbacks) {
  const { handlers } = useDragHandlers(callbacks);
  return (
    <View {...handlers} style={grabbable}>
      {children}
    </View>
  );
}

/** On the web, dragging a book with the mouse doesn't select the titles it passes over. */
const noSelect = { userSelect: 'none' } as unknown as ViewStyle;
/** On the web, a finger on a book drags it rather than scrolling the page. */
const grabbable = { alignSelf: 'flex-end', touchAction: 'none', cursor: 'grab' } as unknown as ViewStyle;

export function Bookcase({ shelf, books, design, rowHeight = 120, minRows = 4, rows: rowCount, onTopShelfChange, revealShelf, onBookPress, keepScroll, selectedKnickknack, onKnickknackPress, moving, onPlaces }: Props) {
  const [width, setWidth] = useState(0);
  const look = bookcaseLook(design, shelf);
  const palette = PALETTES[design.palette];
  const knicks = design.knickknacks.filter((k) => k.shelf === shelf);
  // A hidden screen (covered by a book's page, on the web) measures 0 wide: keep the last real width,
  // or the shelves would be taken down and put back scrolled to the top.
  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 0) setWidth(w);
  };
  const { ref: scroller, onScroll: keepOnScroll, onContentSizeChange } = useKeptScroll<ScrollViewInstance>(keepScroll);
  const offset = useRef(0);
  const pitch = rowHeight + BOARD;
  const today = useToday();
  const [dragging, setDrag] = useState<Drag | null>(null);
  const drag = moving ? dragging : null; // put away when free move ends
  const lastEdgeScroll = useRef(0);

  useEffect(() => {
    if (revealShelf == null || rowCount === undefined) return;
    const top = Math.round(offset.current / pitch);
    if (revealShelf < top) scroller.current?.scrollTo({ y: revealShelf * pitch, animated: true });
    else if (revealShelf > top + rowCount - 1) scroller.current?.scrollTo({ y: (revealShelf - rowCount + 1) * pitch, animated: true });
  }, [revealShelf, rowCount, pitch, scroller]);

  if (!width) return <View onLayout={onLayout} style={styles.wrap} />;

  const { scale } = measure(design, rowHeight);
  const renderItem = (it: Item) =>
    it.type === 'book' ? (
      <Cover
        key={it.book.id}
        book={it.book}
        glowing={justReleased(it.book, today)}
        palette={palette}
        spineStyle={design.spines.style}
        shelfHeight={rowHeight}
        onPress={onBookPress ? () => onBookPress(it.book) : undefined}
      />
    ) : (
      <Pressable
        key={it.k.id}
        disabled={!onKnickknackPress}
        onPress={() => onKnickknackPress?.(it.k)}
        accessibilityLabel={`${it.k.kind} decoration`}
        style={[styles.knick, selectedKnickknack === it.k.id && styles.knickSelected]}>
        <KnickknackArt kind={it.k.kind} scale={scale} accent={palette.accent} />
      </Pressable>
    );
  const renderItems = (items: Item[]) => items.map(renderItem);

  // Free move. A book being dragged is taken off its shelf; the shelf and place it's over are where it
  // would go, and the books there make room for it: drawn with it there as it moves, saved on the drop.
  const stored = freePlaces(design, shelf);
  const layoutWith = (list: Book[], places: Places | null) => scrollLayout(look.style, width, list, knicks, rowHeight, rowCount ?? 1, design, places);
  /** Every book's place with `book` put on shelf `s` at place `j`, the rest as they stand without it. */
  const placedAt = (book: Book, s: number, j: number) => {
    const without = layoutWith(books.filter((b) => b.id !== book.id), stored ?? {}).shelves;
    const ids = without.map((items) => items.flatMap((it) => (it.type === 'book' ? [it.book.id] : [])));
    while (ids.length <= s) ids.push([]);
    ids[s].splice(j, 0, book.id);
    const out: Places = {};
    ids.forEach((list, si) => list.forEach((id, i) => (out[id] = { s: si, i })));
    return out;
  };
  /** The shelf and place under the finger at (x, y), among the books as they stand without `book`. */
  const targetAt = (book: Book, x: number, y: number) => {
    const base = layoutWith(books.filter((b) => b.id !== book.id), stored ?? {});
    const s = Math.max(0, Math.min(base.shelves.length - 1, Math.floor(y / pitch)));
    const items = base.shelves[s];
    const lefts = itemLefts(items, base.win.w, base.full[s]);
    const k = items.filter((it, i) => lefts[i] + it.width / 2 < x).length;
    return { s, j: items.slice(0, k).filter((it) => it.type === 'book').length };
  };
  const startDrag = (book: Book, s: number, left: number, grabX: number, grabY: number) => {
    const h = coverMetrics(book, palette, rowHeight).height;
    const x = left + 2 + grabX;
    const y = s * pitch + (rowHeight - h) + grabY;
    setDrag({ book, grabX, grabY, x, y, x0: x, y0: y, scroll0: offset.current, scroll: offset.current, target: null });
  };
  const moveDrag = (g: PanResponderGestureState, now: number) => {
    if (!drag || rowCount === undefined) return;
    const scroll = offset.current;
    const x = drag.x0 + g.dx;
    const y = drag.y0 + g.dy + (scroll - drag.scroll0);
    // Held near the top or bottom of the frame, the shelves scroll a shelf at a time.
    const inFrame = y - scroll;
    if (now - lastEdgeScroll.current > EDGE_EVERY_MS && (inFrame < pitch * EDGE || inFrame > rowCount * pitch - pitch * EDGE)) {
      lastEdgeScroll.current = now;
      scroller.current?.scrollTo({ y: Math.max(0, scroll + (inFrame < pitch * EDGE ? -pitch : pitch)), animated: true });
    }
    setDrag({ ...drag, x, y, scroll, target: targetAt(drag.book, x, y) });
  };
  const endDrag = (drop: boolean) => {
    if (drop && drag?.target) {
      // Saved as drawn, so a book passed on to the next shelf down is kept there.
      onPlaces?.(placesOf(layoutWith(books, placedAt(drag.book, drag.target.s, drag.target.j)).shelves));
    }
    setDrag(null);
  };

  if (rowCount === undefined) {
    const { geo, rows, full } = layout(look.style, width, books, knicks, rowHeight, minRows, design);
    return (
      <View onLayout={onLayout} style={[styles.wrap, { height: geo.height }]}>
        <Frame geo={geo} wood={look.wood} back={look.back} rowH={rowHeight} accent={palette.accent} />
        {rows.map((items, r) => {
          const box = geo.rows[r];
          return (
            <View key={r} style={[styles.row, { left: box.x, top: box.y, width: box.w, height: rowHeight, paddingHorizontal: PAD }, full[r] && styles.fullRow]}>
              {renderItems(items)}
            </View>
          );
        })}
      </View>
    );
  }

  // The frame stays put; the shelves, boards and all, scroll up and down inside it a shelf at a time.
  const shown = drag?.target ? placedAt(drag.book, drag.target.s, drag.target.j) : stored;
  const { geo, win, shelves, full } = scrollLayout(look.style, width, books, knicks, rowHeight, rowCount, design, shown);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    keepOnScroll(e);
    offset.current = e.nativeEvent.contentOffset.y;
    onTopShelfChange?.(Math.max(0, Math.round(offset.current / pitch)));
  };

  return (
    <View onLayout={onLayout} style={[styles.wrap, { height: geo.height }]}>
      <Frame geo={geo} wood={look.wood} back={look.back} rowH={rowHeight} accent={palette.accent} slidingBoards />
      <View style={[styles.clip, { left: win.x, top: win.top, width: win.w, height: rowCount * pitch }]}>
        <ScrollView
          ref={scroller}
          nestedScrollEnabled
          scrollEnabled={!drag}
          snapToInterval={pitch}
          decelerationRate="fast"
          showsVerticalScrollIndicator={shelves.length > rowCount}
          scrollEventThrottle={100}
          onScroll={onScroll}
          onContentSizeChange={onContentSizeChange}
          accessibilityLabel={`${shelves.length} shelves`}>
          {moving ? (
            // Moving books: every book is placed on its own, not inside its shelf, so the one in hand
            // stays the same as it passes from shelf to shelf, and the others slide over to make room.
            <View style={[noSelect, { width: win.w, height: shelves.length * pitch }]}>
              {shelves.map((_, r) => (
                <View key={`board${r}`} style={[styles.placed, { top: r * pitch + rowHeight, left: 0 }]}>
                  <Board wood={look.wood} floating={look.style === 'floating'} width={win.w} />
                </View>
              ))}
              {shelves.flatMap((items, r) => {
                const lefts = itemLefts(items, win.w, full[r]);
                return items.map((it, k) => (
                  <View key={it.type === 'book' ? it.book.id : it.k.id} style={[styles.placed, styles.standing, { top: r * pitch, left: lefts[k], height: rowHeight }]}>
                    {it.type === 'book' ? (
                      <DragHandle onStart={(gx, gy) => startDrag(it.book, r, lefts[k], gx, gy)} onMove={moveDrag} onEnd={endDrag}>
                        {/* While it's being dragged, a faint copy shows where it will land. */}
                        <View style={drag?.book.id === it.book.id && styles.landing}>{renderItem(it)}</View>
                      </DragHandle>
                    ) : (
                      renderItem(it)
                    )}
                  </View>
                ));
              })}
            </View>
          ) : (
            shelves.map((items, r) => (
              <View key={r} style={{ width: win.w, height: pitch }}>
                <View style={[styles.panelBooks, { height: rowHeight, paddingHorizontal: PAD }, full[r] && styles.fullRow]}>{renderItems(items)}</View>
                <Board wood={look.wood} floating={look.style === 'floating'} width={win.w} />
              </View>
            ))
          )}
        </ScrollView>
        {/* The book in hand, following the finger (or the mouse). */}
        {drag && (
          <View pointerEvents="none" style={[styles.inHand, { left: drag.x - drag.grabX - 2, top: drag.y - drag.scroll - drag.grabY - (rowHeight - coverMetrics(drag.book, palette, rowHeight).height) }]}>
            <View style={{ height: rowHeight, justifyContent: 'flex-end' }}>
              <Cover book={drag.book} palette={palette} spineStyle={design.spines.style} shelfHeight={rowHeight} />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

/** A shelf board that scrolls with its books. */
function Board({ wood, floating, width }: { wood: Wood; floating: boolean; width: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const mat = woodDefs(`b${uid}`, wood, width);
  const light = lightDefs(`bl${uid}`);
  const r = floating ? 2 : 0;
  return (
    <View style={styles.board}>
      <Svg width={width} height={BOARD + 6}>
        <Defs>
          {mat.defs}
          {light.defs}
          <LinearGradient id={`bs${uid}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity={0.45} />
            <Stop offset="1" stopColor="#000" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={BOARD} rx={r} fill={wood.base} />
        <Texture name="woodAcross" x={0} y={-40} width={width} height={BOARD + 80} opacity={0.6} />
        <Rect x={0} y={0} width={width} height={BOARD} rx={r} fill={light.down} />
        <Rect x={0} y={0.5} width={width} height={1} fill={wood.light} opacity={0.9} />
        <Rect x={0} y={BOARD - 1.5} width={width} height={1.5} fill={wood.dark} opacity={0.8} />
        <Rect x={floating ? 4 : 0} y={BOARD} width={floating ? width - 8 : width} height={6} fill={`url(#bs${uid})`} />
      </Svg>
    </View>
  );
}

/** The carcass: outline, wood shading and grain, back panel, shelf boards and trim. */
function Frame({ geo, wood, back, rowH, accent, slidingBoards }: { geo: Geometry; wood: Wood; back: string; rowH: number; accent: string; slidingBoards?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const { style, width, height, frameX: fx, frameW: fw, post, top, bodyBottom, rows } = geo;
  const cx = fx + fw / 2;
  const ix = fx + post;
  const iw = fw - post * 2;
  const woodMat = woodDefs(id('m'), wood, fw * 3 + rows.length);
  const light = lightDefs(id('l'));
  const woodFill = woodMat.grain;
  const boardFill = woodMat.grainH;

  // Outer silhouette and the opening (back panel) for each shape.
  let outer = geo.outline?.outer ?? '';
  let inner = geo.outline?.inner ?? '';
  const trim: ReactNode[] = [];
  const under: ReactNode[] = []; // drawn behind the carcass (chimneys, roots...)
  const rand = seeded(fw * 7 + rows.length);
  const capColor = isGreen(accent) ? '#cc3a2a' : accent; // a green toadstool would vanish into the leaves
  switch (style) {
    case 'arched': {
      const a = top;
      outer = `M${fx} ${bodyBottom} L${fx} ${a} A ${fw / 2} ${a} 0 0 1 ${fx + fw} ${a} L${fx + fw} ${bodyBottom} Z`;
      inner = `M${ix} ${bodyBottom - 6} L${ix} ${a} A ${iw / 2} ${a - post} 0 0 1 ${ix + iw} ${a} L${ix + iw} ${bodyBottom - 6} Z`;
      trim.push(<Path key="k" d={`M${cx - 9} ${-1} L${cx + 9} ${-1} L${cx + 6} ${post + 8} L${cx - 6} ${post + 8} Z`} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      trim.push(<Path key="m" d={`M${ix + 4} ${a} A ${iw / 2 - 4} ${a - post - 4} 0 0 1 ${ix + iw - 4} ${a}`} fill="none" stroke={wood.dark} strokeOpacity={0.5} strokeWidth={2} />);
      break;
    }
    case 'gothic': {
      const g = top - 14;
      outer = `M${fx} ${bodyBottom} L${fx} ${14 + g * 0.72} Q ${fx + fw * 0.08} ${14 + g * 0.2} ${cx} 14 Q ${fx + fw * 0.92} ${14 + g * 0.2} ${fx + fw} ${14 + g * 0.72} L${fx + fw} ${bodyBottom} Z`;
      inner = `M${ix} ${bodyBottom - 6} L${ix} ${14 + g * 0.78} Q ${ix + iw * 0.1} ${14 + g * 0.32} ${cx} ${14 + post * 1.4} Q ${ix + iw * 0.9} ${14 + g * 0.32} ${ix + iw} ${14 + g * 0.78} L${ix + iw} ${bodyBottom - 6} Z`;
      // finial, side pinnacles
      trim.push(<Path key="f" d={`M${cx} 0 L${cx + 5} 16 L${cx - 5} 16 Z`} fill={wood.light} />);
      trim.push(<Circle key="fb" cx={cx} cy={16} r={4} fill={wood.base} stroke={wood.dark} />);
      for (const x of [fx + post / 2, fx + fw - post / 2]) trim.push(<Path key={`p${x}`} d={`M${x} ${14 + g * 0.5} L${x + 7} ${14 + g * 0.72} L${x - 7} ${14 + g * 0.72} Z`} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      break;
    }
    case 'tower': {
      const dh = top - 18;
      const base = top;
      outer = `M${fx} ${bodyBottom} L${fx} ${base} L${fx + fw} ${base} L${fx + fw} ${bodyBottom} Z`;
      inner = `M${ix} ${bodyBottom - 6} L${ix} ${base + 18} Q ${ix} ${base + 4} ${ix + 14} ${base + 4} L${ix + iw - 14} ${base + 4} Q ${ix + iw} ${base + 4} ${ix + iw} ${base + 18} L${ix + iw} ${bodyBottom - 6} Z`;
      const dome = `M${fx - 6} ${base} C ${fx - 6} ${base - dh * 0.55}, ${cx - fw * 0.12} ${base - dh * 0.5}, ${cx} ${base - dh} C ${cx + fw * 0.12} ${base - dh * 0.5}, ${fx + fw + 6} ${base - dh * 0.55}, ${fx + fw + 6} ${base} Z`;
      trim.push(<Path key="d" d={dome} fill={`url(#${id('dome')})`} stroke={wood.dark} strokeWidth={1.5} />);
      for (const f of [-0.3, 0, 0.3]) trim.push(<Path key={`r${f}`} d={`M${cx + fw * f} ${base} Q ${cx + fw * f * 0.6} ${base - dh * 0.6} ${cx} ${base - dh}`} stroke={wood.dark} strokeOpacity={0.45} fill="none" />);
      trim.push(<Line key="sp" x1={cx} y1={base - dh} x2={cx} y2={2} stroke={wood.dark} strokeWidth={2} />);
      trim.push(<Circle key="sb" cx={cx} cy={6} r={4.5} fill="#d8aa36" />);
      trim.push(<Rect key="band" x={fx - 6} y={base - 4} width={fw + 12} height={8} rx={2} fill={wood.dark} />);
      break;
    }
    case 'round': {
      const r = fw / 2;
      outer = roundRect(fx, 0, fw, bodyBottom, r);
      inner = roundRect(ix, post, iw, bodyBottom - post * 2, r - post);
      trim.push(<Path key="ring" d={roundRect(ix - 4, post - 4, iw + 8, bodyBottom - post * 2 + 8, r - post + 4)} fill="none" stroke={wood.light} strokeOpacity={0.6} strokeWidth={1.5} />);
      // little stand
      trim.push(<Path key="stand" d={`M${cx - fw * 0.28} ${height} L${cx - fw * 0.18} ${bodyBottom - 4} L${cx + fw * 0.18} ${bodyBottom - 4} L${cx + fw * 0.28} ${height} Z`} fill={wood.dark} />);
      break;
    }
    case 'stepped': {
      // Build a ziggurat outline from each shelf's width.
      const left: string[] = [];
      const right: string[] = [];
      rows.forEach((row, r) => {
        const y0 = r === 0 ? 0 : row.y;
        const y1 = row.y + rowH + BOARD;
        left.push(`L${row.x - post} ${y0} L${row.x - post} ${y1}`);
        right.unshift(`L${row.x + row.w + post} ${y1} L${row.x + row.w + post} ${y0}`);
      });
      const last = rows[rows.length - 1];
      outer = `M${rows[0].x - post} 0 ${left.join(' ')} L${last.x - post} ${bodyBottom} L${last.x + last.w + post} ${bodyBottom} ${right.join(' ')} Z`;
      inner = rows.map((row) => `M${row.x} ${row.y} h${row.w} v${rowH + BOARD} h${-row.w} Z`).join(' ');
      trim.push(<Rect key="crest" x={rows[0].x - post - 5} y={0} width={rows[0].w + post * 2 + 10} height={8} rx={2} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      break;
    }
    case 'floating':
      break;
    case 'cathedral': {
      const g = top - 16;
      const sh = 16 + g * 0.8;
      outer = `M${fx} ${bodyBottom} L${fx} ${sh} Q ${fx} ${16 + g * 0.12} ${cx} 16 Q ${fx + fw} ${16 + g * 0.12} ${fx + fw} ${sh} L${fx + fw} ${bodyBottom} Z`;
      inner = `M${ix} ${bodyBottom - 6} L${ix} ${sh + 4} Q ${ix} ${16 + g * 0.2} ${cx} ${16 + post * 1.6} Q ${ix + iw} ${16 + g * 0.2} ${ix + iw} ${sh + 4} L${ix + iw} ${bodyBottom - 6} Z`;
      // flanking pinnacles with crockets
      const pw = 18;
      for (const x of [fx - 5, fx + fw - pw + 5]) {
        const y0 = 16 + g * 0.42;
        trim.push(<Rect key={`pt${x}`} x={x} y={y0} width={pw} height={bodyBottom - y0} fill={woodFill} stroke={wood.dark} strokeWidth={1} />);
        trim.push(<Path key={`ps${x}`} d={`M${x - 2} ${y0} L${x + pw / 2} ${y0 - g * 0.38} L${x + pw + 2} ${y0} Z`} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
        for (let k = 1; k <= 3; k++) {
          const yy = y0 - (g * 0.38 * k) / 4;
          const off = (pw / 2 + 2) * (1 - k / 4);
          trim.push(<Circle key={`pc${x}${k}`} cx={x + pw / 2 - off - 1} cy={yy} r={2.2} fill={wood.light} stroke={wood.dark} strokeWidth={0.6} />);
          trim.push(<Circle key={`pd${x}${k}`} cx={x + pw / 2 + off + 1} cy={yy} r={2.2} fill={wood.light} stroke={wood.dark} strokeWidth={0.6} />);
        }
        trim.push(<Rect key={`pw${x}`} x={x + pw / 2 - 2.5} y={y0 + 14} width={5} height={22} rx={2.5} fill={shade(back, -0.3)} />);
      }
      // rose window in the arch
      const ry = 16 + g * 0.55;
      const rr = Math.min(g * 0.24, iw * 0.15);
      trim.push(<Circle key="rw" cx={cx} cy={ry} r={rr} fill={shade(back, -0.35)} stroke={wood.base} strokeWidth={4} />);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        trim.push(<Circle key={`rp${k}`} cx={cx + Math.cos(a) * rr * 0.55} cy={ry + Math.sin(a) * rr * 0.55} r={rr * 0.3} fill="none" stroke={wood.base} strokeWidth={2} />);
      }
      trim.push(<Circle key="rc" cx={cx} cy={ry} r={rr * 0.2} fill={wood.light} />);
      trim.push(<Path key="f" d={`M${cx} 0 L${cx + 5} 18 L${cx - 5} 18 Z`} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
      trim.push(<Rect key="fx" x={cx - 7} y={5} width={14} height={3} fill={wood.light} />);
      break;
    }
    case 'ogee': {
      const a = top;
      const h = a - 6;
      outer = `M${fx} ${bodyBottom} L${fx} ${a} C ${fx} ${a - h * 0.8} ${cx - fw * 0.02} ${a - h * 0.5} ${cx} 6 C ${cx + fw * 0.02} ${a - h * 0.5} ${fx + fw} ${a - h * 0.8} ${fx + fw} ${a} L${fx + fw} ${bodyBottom} Z`;
      inner = `M${ix} ${bodyBottom - 6} L${ix} ${a + 4} C ${ix} ${a - h * 0.7} ${cx - iw * 0.03} ${a - h * 0.42} ${cx} ${6 + post * 2} C ${cx + iw * 0.03} ${a - h * 0.42} ${ix + iw} ${a - h * 0.7} ${ix + iw} ${a + 4} L${ix + iw} ${bodyBottom - 6} Z`;
      trim.push(<Path key="m" d={`M${ix + 5} ${a + 4} C ${ix + 5} ${a - h * 0.62} ${cx - iw * 0.04} ${a - h * 0.36} ${cx} ${6 + post * 2 + 9} C ${cx + iw * 0.04} ${a - h * 0.36} ${ix + iw - 5} ${a - h * 0.62} ${ix + iw - 5} ${a + 4}`} fill="none" stroke={wood.light} strokeOpacity={0.45} strokeWidth={2} />);
      trim.push(<Line key="sp" x1={cx} y1={0} x2={cx} y2={10} stroke={wood.dark} strokeWidth={2} />);
      trim.push(<Circle key="b" cx={cx} cy={4} r={4} fill="#d8aa36" stroke={wood.dark} strokeWidth={0.8} />);
      for (const x of [fx, fx + fw]) trim.push(<Circle key={`k${x}`} cx={x} cy={a} r={5} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      break;
    }
    case 'sweetheart': {
      const a = top;
      const rx = fw / 4;
      const ryy = a - 16;
      outer = `M${fx} ${bodyBottom} L${fx} ${a} A ${rx} ${ryy} 0 0 1 ${cx} ${a} A ${rx} ${ryy} 0 0 1 ${fx + fw} ${a} L${fx + fw} ${bodyBottom} Z`;
      const irx = rx - post;
      const iry = ryy - post;
      inner = `M${ix} ${bodyBottom - 6} L${ix} ${a} A ${irx} ${iry} 0 0 1 ${cx - post} ${a} L${cx} ${a + post * 1.4} L${cx + post} ${a} A ${irx} ${iry} 0 0 1 ${ix + iw} ${a} L${ix + iw} ${bodyBottom - 6} Z`;
      trim.push(<Path key="m" d={`M${ix + 5} ${a} A ${irx - 5} ${iry - 5} 0 0 1 ${cx - post - 5} ${a} M${cx + post + 5} ${a} A ${irx - 5} ${iry - 5} 0 0 1 ${ix + iw - 5} ${a}`} fill="none" stroke={wood.light} strokeOpacity={0.5} strokeWidth={2} />);
      trim.push(<Path key="h" d={heart(cx, a - 12, 11)} fill={accent} stroke={shade(accent, -0.35)} strokeWidth={1.2} />);
      trim.push(<Path key="hs" d={heart(cx - 3, a - 15, 3)} fill="#fff" opacity={0.45} />);
      for (const x of [fx + rx, fx + fw - rx]) trim.push(<Circle key={`r${x}`} cx={x} cy={16 + 4} r={4} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
      break;
    }
    case 'rococo': {
      outer = `M${fx} ${top - 4} H${fx + fw} V${height - 22} H${fx} Z`;
      inner = `M${ix} ${top + 14} Q ${ix} ${top} ${ix + 16} ${top} H${ix + iw - 16} Q ${ix + iw} ${top} ${ix + iw} ${top + 14} V${bodyBottom - 6} H${ix} Z`;
      const cy0 = top - 16;
      trim.push(<Rect key="c" x={fx - 8} y={cy0} width={fw + 16} height={12} rx={3} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      for (const side of [-1, 1]) {
        const x0 = cx + side * (fw / 2 - 6);
        const x1 = cx + side * fw * 0.13;
        const d = `M${x0} ${cy0} C ${x0 - side * fw * 0.08} ${cy0 - 46} ${x1 + side * fw * 0.14} ${cy0 - 54} ${x1} ${cy0 - 30}`;
        trim.push(<Path key={`s${side}`} d={d} fill="none" stroke={wood.dark} strokeWidth={11} strokeLinecap="round" />);
        trim.push(<Path key={`t${side}`} d={d} fill="none" stroke={wood.base} strokeWidth={7} strokeLinecap="round" />);
        trim.push(<Circle key={`v${side}`} cx={x1} cy={cy0 - 30} r={7} fill={wood.light} stroke={wood.dark} strokeWidth={1.2} />);
        trim.push(<Circle key={`w${side}`} cx={x1} cy={cy0 - 30} r={3} fill="none" stroke={wood.dark} strokeWidth={1} />);
        // carved swag across the top of the opening
        trim.push(<Path key={`g${side}`} d={`M${cx} ${top + 4} Q ${cx + side * iw * 0.22} ${top + 22} ${cx + side * (iw / 2 - 18)} ${top + 4}`} fill="none" stroke={wood.dark} strokeOpacity={0.45} strokeWidth={2.5} strokeLinecap="round" />);
      }
      trim.push(<Path key="sh" d={`M${cx - 15} ${cy0 - 2} Q ${cx - 18} ${cy0 - 44} ${cx} ${cy0 - 50} Q ${cx + 18} ${cy0 - 44} ${cx + 15} ${cy0 - 2} Z`} fill={wood.light} stroke={wood.dark} strokeWidth={1.2} />);
      for (const f of [-0.6, -0.2, 0.2, 0.6]) trim.push(<Line key={`sl${f}`} x1={cx} y1={cy0 - 4} x2={cx + f * 16} y2={cy0 - 44} stroke={wood.dark} strokeOpacity={0.5} strokeWidth={1} />);
      trim.push(<Path key="h" d={heart(cx, top + 6, 6)} fill={accent} />);
      break;
    }
    case 'castle': {
      const bt = top - 22;
      outer = `M${fx} ${bt} H${fx + fw} V${height - 22} H${fx} Z`;
      inner = `M${ix} ${bodyBottom - 6} V${top + iw * 0.12} Q ${ix} ${top} ${ix + iw * 0.12} ${top} H${ix + iw * 0.88} Q ${ix + iw} ${top} ${ix + iw} ${top + iw * 0.12} V${bodyBottom - 6} Z`;
      const mw = 16;
      const n = Math.max(2, Math.floor((iw - 8) / (mw * 1.8)));
      const gap = (iw - n * mw) / (n + 1);
      for (let i = 0; i < n; i++) trim.push(<Rect key={`m${i}`} x={ix + gap + i * (mw + gap)} y={bt - 14} width={mw} height={16} fill={woodFill} stroke={wood.dark} strokeWidth={1} />);
      const tw = post + 10;
      for (const [k, x] of [[0, fx - 6], [1, fx + fw - tw + 6]] as const) {
        const ty = bt - 22;
        trim.push(<Rect key={`t${k}`} x={x} y={ty} width={tw} height={bodyBottom - ty} fill={woodFill} stroke={wood.dark} strokeWidth={1} />);
        trim.push(<Path key={`r${k}`} d={`M${x - 5} ${ty} L${x + tw / 2} 14 L${x + tw + 5} ${ty} Z`} fill={accent} stroke={shade(accent, -0.4)} strokeWidth={1} />);
        trim.push(<Line key={`fp${k}`} x1={x + tw / 2} y1={14} x2={x + tw / 2} y2={1} stroke={wood.dark} strokeWidth={1.5} />);
        trim.push(<Path key={`fl${k}`} d={`M${x + tw / 2} 1 L${x + tw / 2 + (k ? -12 : 12)} 4 L${x + tw / 2} 7 Z`} fill={accent} />);
        for (const yy of [ty + 16, ty + 60]) if (yy + 16 < bodyBottom) trim.push(<Rect key={`w${k}${yy}`} x={x + tw / 2 - 3} y={yy} width={6} height={16} rx={3} fill={shade(back, -0.4)} />);
      }
      break;
    }
    case 'cottage': {
      const a = top;
      outer = `M${fx} ${height - 22} L${fx} ${a} L${cx} 14 L${fx + fw} ${a} L${fx + fw} ${height - 22} Z`;
      inner = `M${ix} ${a + 4} H${ix + iw} V${bodyBottom - 6} H${ix} Z`;
      const roofY = (x: number) => 4 + (Math.abs(x - cx) / (fw / 2 + 16)) * (a + 4);
      const chx = cx + fw * 0.24;
      under.push(<Rect key="ch" x={chx} y={roofY(chx + 18) - 30} width={20} height={34} fill={shade(accent, -0.25)} stroke={shade(accent, -0.5)} strokeWidth={1} />);
      under.push(<Rect key="cc" x={chx - 3} y={roofY(chx + 18) - 34} width={26} height={6} fill={shade(accent, -0.45)} />);
      trim.push(<Path key="roof" d={`M${fx - 16} ${a + 6} L${cx} 4 L${fx + fw + 16} ${a + 6}`} fill="none" stroke={shade(accent, -0.4)} strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" />);
      trim.push(<Path key="roof2" d={`M${fx - 16} ${a + 6} L${cx} 4 L${fx + fw + 16} ${a + 6}`} fill="none" stroke={accent} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />);
      const wr = Math.min(16, a * 0.17);
      const wy = 14 + (a - 14) * 0.58;
      trim.push(<Circle key="win" cx={cx} cy={wy} r={wr} fill="#ffd778" stroke={wood.dark} strokeWidth={3} />);
      trim.push(<Line key="w1" x1={cx - wr} y1={wy} x2={cx + wr} y2={wy} stroke={wood.dark} strokeWidth={2} />);
      trim.push(<Line key="w2" x1={cx} y1={wy - wr} x2={cx} y2={wy + wr} stroke={wood.dark} strokeWidth={2} />);
      trim.push(<Rect key="eave" x={fx - 4} y={a} width={fw + 8} height={6} fill={wood.dark} />);
      break;
    }
    case 'revival': {
      const c = top - 18; // cornice line
      outer = `M${fx} ${height - 22} V${c} L${cx} 18 L${fx + fw} ${c} V${height - 22} Z`;
      inner = `M${ix} ${top} H${ix + iw} V${bodyBottom - 6} H${ix} Z`;
      // gable moulding with crockets and a finial
      trim.push(<Path key="gm" d={`M${fx - 8} ${c + 2} L${cx} 13 L${fx + fw + 8} ${c + 2}`} fill="none" stroke={wood.dark} strokeWidth={8} strokeLinejoin="round" />);
      trim.push(<Path key="gl" d={`M${fx - 8} ${c + 2} L${cx} 13 L${fx + fw + 8} ${c + 2}`} fill="none" stroke={wood.light} strokeWidth={4} strokeLinejoin="round" />);
      for (let k = 1; k <= 4; k++)
        for (const side of [-1, 1]) {
          const f = k / 5;
          trim.push(<Circle key={`cr${k}${side}`} cx={cx + side * (fw / 2 + 8) * f} cy={13 + (c + 2 - 13) * f - 5} r={3} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
        }
      trim.push(<Path key="fin" d={`M${cx} 0 L${cx + 5} 10 L${cx} 14 L${cx - 5} 10 Z`} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
      trim.push(<Rect key="cb" x={fx - 6} y={c} width={fw + 12} height={9} rx={1} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      trim.push(<Rect key="cb2" x={fx} y={c + 9} width={fw} height={top - c - 9} fill={woodFill} />);
      // pinnacle posts up both sides
      for (const x of [fx - 3, fx + fw - post - 3]) {
        const py = c - 26;
        trim.push(<Rect key={`pp${x}`} x={x} y={py} width={post + 6} height={bodyBottom - py} fill={woodFill} stroke={wood.dark} strokeWidth={1} />);
        trim.push(<Line key={`pl${x}`} x1={x + (post + 6) / 2} y1={py + 8} x2={x + (post + 6) / 2} y2={bodyBottom - 10} stroke={wood.dark} strokeOpacity={0.4} strokeWidth={2} />);
        trim.push(<Path key={`ps${x}`} d={`M${x - 2} ${py} L${x + (post + 6) / 2} ${py - 30} L${x + post + 8} ${py} Z`} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
        trim.push(<Circle key={`pb${x}`} cx={x + (post + 6) / 2} cy={py - 31} r={3} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
      }
      break;
    }
    case 'cloister': {
      const openTop = 30;
      outer = `M${fx} 8 H${fx + fw} V${height - 22} H${fx} Z`;
      inner = `M${ix} ${openTop} H${ix + iw} V${bodyBottom - 6} H${ix} Z`;
      trim.push(<Rect key="c1" x={fx - 8} y={0} width={fw + 16} height={12} rx={2} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      trim.push(<Rect key="c2" x={fx - 3} y={12} width={fw + 6} height={8} fill={wood.dark} opacity={0.6} />);
      // arcade of pointed tracery arches hanging under the cornice
      const n = Math.max(3, Math.round(iw / 52));
      const aw = iw / n;
      const by = top - 2;
      const ah = by - openTop;
      trim.push(<Rect key="band" x={ix} y={openTop} width={iw} height={ah} fill={woodFill} />);
      for (let i = 0; i < n; i++) {
        const x0 = ix + i * aw + 4;
        const x1 = ix + (i + 1) * aw - 4;
        const sy = by - ah * 0.2;
        const ap = openTop + 6;
        trim.push(<Path key={`a${i}`} d={`M${x0} ${by} L${x0} ${sy} C ${x0} ${sy - (sy - ap) * 0.6} ${(x0 + x1) / 2 - aw * 0.12} ${ap + 4} ${(x0 + x1) / 2} ${ap} C ${(x0 + x1) / 2 + aw * 0.12} ${ap + 4} ${x1} ${sy - (sy - ap) * 0.6} ${x1} ${sy} L${x1} ${by} Z`} fill={shade(back, -0.15)} stroke={wood.dark} strokeWidth={1.2} />);
        if (i > 0) trim.push(<Circle key={`ro${i}`} cx={ix + i * aw} cy={openTop + 9} r={3.5} fill={shade(back, -0.3)} stroke={wood.light} strokeWidth={1} />);
        if (i > 0) trim.push(<Rect key={`cl${i}`} x={ix + i * aw - 2} y={sy} width={4} height={by - sy} fill={wood.light} />);
      }
      // colonnettes on the sides
      for (const x of [fx + 2, fx + fw - post + 2]) {
        trim.push(<Rect key={`col${x}`} x={x + 2} y={openTop} width={post - 8} height={bodyBottom - openTop} rx={2} fill={wood.light} opacity={0.55} />);
        trim.push(<Rect key={`cap${x}`} x={x - 1} y={openTop - 4} width={post - 2} height={7} rx={1} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
        trim.push(<Rect key={`bas${x}`} x={x - 1} y={bodyBottom - 10} width={post - 2} height={7} rx={1} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
      }
      break;
    }
    case 'lancet': {
      const h = top - 26;
      const ap = top - h;
      outer = `M${fx} 10 H${fx + fw} V${height - 22} H${fx} Z`;
      const arch = (x: number, w: number, a: number) =>
        `M${x} ${bodyBottom - 6} L${x} ${top} C ${x} ${top - h * 0.62} ${x + w / 2 - w * 0.2} ${a + h * 0.14} ${x + w / 2} ${a} C ${x + w / 2 + w * 0.2} ${a + h * 0.14} ${x + w} ${top - h * 0.62} ${x + w} ${top} L${x + w} ${bodyBottom - 6} Z`;
      inner = arch(ix, iw, ap);
      trim.push(<Path key="m" d={arch(ix + 5, iw - 10, ap + 7)} fill="none" stroke={wood.light} strokeOpacity={0.45} strokeWidth={2} />);
      trim.push(<Rect key="c" x={fx - 6} y={0} width={fw + 12} height={12} rx={2} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      // corner finials and a fleur on top
      for (const x of [fx, fx + fw]) {
        trim.push(<Circle key={`fb${x}`} cx={x} cy={4} r={5} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
      }
      trim.push(<Path key="key" d={`M${cx - 8} 12 L${cx + 8} 12 L${cx + 5} ${ap + 4} L${cx - 5} ${ap + 4} Z`} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
      break;
    }
    case 'victorian': {
      const c = top - 16;
      outer = `M${fx} ${c} H${fx + fw} V${height - 22} H${fx} Z`;
      inner = `M${ix} ${bodyBottom - 6} V${top + 16} Q ${ix} ${top} ${ix + 16} ${top} H${ix + iw - 16} Q ${ix + iw} ${top} ${ix + iw} ${top + 16} V${bodyBottom - 6} Z`;
      // pointed, scrolled crest
      const l = fx + fw * 0.1;
      const r = fx + fw * 0.9;
      const crest = `M${l} ${c} C ${l + fw * 0.1} ${c - 4} ${cx - fw * 0.28} ${c - 46} ${cx - fw * 0.12} ${c - 52} C ${cx - fw * 0.04} ${c - 56} ${cx - 6} ${c - 64} ${cx} 4 C ${cx + 6} ${c - 64} ${cx + fw * 0.04} ${c - 56} ${cx + fw * 0.12} ${c - 52} C ${cx + fw * 0.28} ${c - 46} ${r - fw * 0.1} ${c - 4} ${r} ${c} Z`;
      trim.push(<Path key="cr" d={crest} fill={woodFill} stroke={wood.dark} strokeWidth={1.5} />);
      trim.push(<Path key="crl" d={`M${l + 14} ${c - 3} C ${l + fw * 0.12} ${c - 8} ${cx - fw * 0.26} ${c - 42} ${cx - fw * 0.12} ${c - 47}`} fill="none" stroke={wood.light} strokeWidth={2} strokeOpacity={0.6} />);
      trim.push(<Path key="crr" d={`M${r - 14} ${c - 3} C ${r - fw * 0.12} ${c - 8} ${cx + fw * 0.26} ${c - 42} ${cx + fw * 0.12} ${c - 47}`} fill="none" stroke={wood.light} strokeWidth={2} strokeOpacity={0.6} />);
      for (const x of [l, r]) trim.push(<Circle key={`v${x}`} cx={x} cy={c - 5} r={5} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      trim.push(<Rect key="c1" x={fx - 8} y={c} width={fw + 16} height={10} rx={2} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      // corner finials and brackets under the cornice
      for (const x of [fx, fx + fw]) {
        trim.push(<Rect key={`fp${x}`} x={x - 2} y={c - 16} width={4} height={16} fill={wood.dark} />);
        trim.push(<Path key={`fb${x}`} d={`M${x} ${c - 26} L${x + 5} ${c - 16} L${x - 5} ${c - 16} Z`} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
      }
      for (const x of [ix, ix + iw]) {
        const s = x === ix ? 1 : -1;
        trim.push(<Path key={`br${x}`} d={`M${x} ${c + 10} h${s * 18} q ${-s * 2} 14 ${-s * 18} 22 Z`} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
      }
      break;
    }
    case 'coffin': {
      const lid = geo.lift ?? 4;
      const y = lid + (top - lid) / 2;
      trim.push(<Rect key="cv" x={cx - 3} y={y - 12} width={6} height={22} rx={1} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
      trim.push(<Rect key="ch" x={cx - 9} y={y - 6} width={18} height={6} rx={1} fill={wood.light} stroke={wood.dark} strokeWidth={0.8} />);
      const fy = bodyBottom;
      for (const f of [-0.22, 0.22]) trim.push(<Rect key={`f${f}`} x={cx + fw * f - 9} y={fy - 2} width={18} height={height - fy + 2} rx={3} fill={wood.dark} />);
      break;
    }
    case 'keyhole': {
      const r = fw * 0.36;
      trim.push(<Circle key="ring" cx={cx} cy={(geo.lift ?? 2) + r} r={r - post - 4} fill="none" stroke={wood.light} strokeOpacity={0.5} strokeWidth={1.5} />);
      trim.push(<Circle key="b" cx={cx} cy={(geo.lift ?? 2) + 2} r={4} fill="#d8aa36" stroke={wood.dark} strokeWidth={0.8} />);
      break;
    }
    case 'tree': {
      const lift = geo.lift ?? 0;
      // roots spreading on the floor
      for (const side of [-1, 1])
        for (let k = 0; k < 2; k++) {
          const x0 = cx + side * fw * (0.3 + k * 0.1);
          under.push(<Path key={`rt${side}${k}`} d={`M${x0} ${bodyBottom - 30} Q ${x0 + side * 16} ${bodyBottom - 6} ${x0 + side * (30 + k * 10)} ${height}`} stroke={wood.dark} strokeWidth={7 - k * 2} strokeLinecap="round" fill="none" />);
        }
      // branches reaching into the canopy
      for (const side of [-1, 1]) trim.push(<Path key={`br${side}`} d={`M${cx + side * fw * 0.2} ${lift + 14} Q ${cx + side * fw * 0.3} ${lift * 0.6} ${cx + side * fw * 0.44} ${lift * 0.3}`} stroke={wood.dark} strokeWidth={7} strokeLinecap="round" fill="none" />);
      const greens = ['#2e6e26', '#3f8a2e', '#5aa83a', '#79c04a'];
      for (let layer = 0; layer < 4; layer++)
        for (let k = 0; k < 9; k++) {
          const x = fx + fw * (0.06 + (k / 8) * 0.88) + (rand() - 0.5) * 18;
          const y = lift * (0.25 + 0.5 * rand()) + layer * 4 - (1 - Math.abs(k / 8 - 0.5) * 2) * lift * 0.18;
          const r = fw * (0.07 + rand() * 0.04) * (1 - layer * 0.15);
          trim.push(<Circle key={`l${layer}${k}`} cx={x} cy={Math.max(r + 2, y + 8)} r={r} fill={greens[layer]} />);
        }
      for (let k = 0; k < 6; k++) trim.push(<Circle key={`ff${k}`} cx={fx + fw * (0.1 + rand() * 0.8)} cy={lift * (0.2 + rand() * 0.8)} r={1.8} fill="#f7f39a" opacity={0.9} />);
      // knot and a vine down the trunk
      trim.push(<Path key="vine" d={`M${cx - fw * 0.38} ${lift + 20} Q ${cx - fw * 0.44} ${lift + (bodyBottom - lift) * 0.3} ${cx - fw * 0.4} ${lift + (bodyBottom - lift) * 0.55}`} stroke="#3f8a2e" strokeWidth={2.5} fill="none" />);
      for (let k = 0; k < 5; k++) {
        const yy = lift + 30 + k * ((bodyBottom - lift) * 0.1);
        trim.push(<Path key={`vl${k}`} d={`M${cx - fw * 0.41} ${yy} q -9 -2 -12 4 q 7 3 12 -4 Z`} fill="#5aa83a" />);
      }
      break;
    }
    case 'mushroom': {
      const capB = (geo.lift ?? 0) + 6;
      trim.push(<Path key="gill" d={`M${fx + 8} ${capB - 2} Q ${cx} ${capB + 18} ${fx + fw - 8} ${capB - 2} Z`} fill={shade(wood.light, -0.1)} stroke={wood.dark} strokeWidth={1} />);
      const cap = `M${fx} ${capB} C ${fx} ${capB * 0.2} ${fx + fw * 0.18} 2 ${cx} 2 C ${fx + fw * 0.82} 2 ${fx + fw} ${capB * 0.2} ${fx + fw} ${capB} Q ${cx} ${capB - 12} ${fx} ${capB} Z`;
      trim.push(<Path key="cap" d={cap} fill={`url(#${id('cap')})`} stroke={shade(capColor, -0.45)} strokeWidth={1.5} />);
      const spots: [number, number, number][] = [[0.22, 0.55, 0.06], [0.42, 0.3, 0.07], [0.62, 0.5, 0.05], [0.8, 0.62, 0.045], [0.33, 0.78, 0.035], [0.55, 0.12, 0.035], [0.12, 0.82, 0.03]];
      for (const [fxp, fyp, fr] of spots) trim.push(<Circle key={`sp${fxp}`} cx={fx + fw * fxp} cy={capB * fyp} r={fw * fr} fill="#fff6e0" opacity={0.92} />);
      // little round window and grass tufts
      trim.push(<Path key="grass" d={`M${fx + fw * 0.08} ${height} l4 -12 l3 12 l4 -16 l3 16 l4 -10 l2 10 M${fx + fw * 0.84} ${height} l4 -14 l3 14 l4 -10 l3 10`} stroke="#4a9030" strokeWidth={2} fill="none" />);
      break;
    }
    default: {
      // classic / apothecary: straight carcass with crown moulding
      outer = `M${fx} ${top - 4} H${fx + fw} V${height - 22} H${fx} Z`;
      inner = `M${ix} ${top} H${ix + iw} V${bodyBottom - 6} H${ix} Z`;
      trim.push(<Rect key="c1" x={fx - 8} y={0} width={fw + 16} height={10} rx={2} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      trim.push(<Rect key="c2" x={fx - 3} y={10} width={fw + 6} height={top - 12} fill={woodFill} />);
      const dentils = Math.floor((fw - 8) / 12);
      for (let i = 0; i < dentils; i++) trim.push(<Rect key={`d${i}`} x={fx + 4 + i * 12} y={top - 12} width={7} height={6} fill={wood.dark} opacity={0.55} />);
      if (style === 'apothecary') trim.push(<Drawers key="dr" x={fx} y={bodyBottom} w={fw} h={64} wood={wood} />);
    }
  }


  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        {woodMat.defs}
        {light.defs}
        {/* shadow falling down the back panel from the board above, and in from the sides */}
        <LinearGradient id={id('drop')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.55} />
          <Stop offset="0.35" stopColor="#000" stopOpacity={0.22} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={id('sideL')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#000" stopOpacity={0.5} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={id('sideR')} x1="1" y1="0" x2="0" y2="0">
          <Stop offset="0" stopColor="#000" stopOpacity={0.35} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={id('back')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(back, -0.35)} />
          <Stop offset="0.5" stopColor={back} />
          <Stop offset="1" stopColor={shade(back, 0.08)} />
        </LinearGradient>
        <LinearGradient id={id('dome')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={wood.light} />
          <Stop offset="0.45" stopColor={wood.base} />
          <Stop offset="1" stopColor={wood.dark} />
        </LinearGradient>
        <LinearGradient id={id('cap')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(capColor, 0.25)} />
          <Stop offset="1" stopColor={shade(capColor, -0.2)} />
        </LinearGradient>
        <ClipPath id={id('boards')}>
          {rows.map((row, r) => (
            <Rect key={r} x={row.x - 1} y={row.y + rowH} width={row.w + 2} height={BOARD} rx={style === 'floating' ? 2 : 0} />
          ))}
        </ClipPath>
        <ClipPath id={id('outer')}>
          <Path d={outer || 'M0 0'} />
        </ClipPath>
        <ClipPath id={id('clip')}>
          <Path d={inner || 'M0 0'} />
        </ClipPath>
      </Defs>

      {under}
      {style !== 'floating' && (
        <>
          {/* carcass: grained wood, lit from the upper left */}
          <Path d={outer} fill={wood.base} />
          <Texture name="wood" x={fx - 10} y={0} width={fw + 20} height={height} clip={`url(#${id('outer')})`} opacity={0.6} />
          <Path d={outer} fill={light.across} />
          <Path d={outer} fill={light.down} opacity={0.6} />
          <Path d={outer} fill="none" stroke={shade(wood.dark, -0.2)} strokeWidth={1.5} />
          {/* back panel: a plain colour, in shadow at the sides and under each board */}
          <Path d={inner} fill={`url(#${id('back')})`} />
          <G clipPath={`url(#${id('clip')})`}>
            {rows.map((row, r) => (
              <Rect key={r} x={row.x} y={row.y} width={row.w} height={Math.min(34, rowH * 0.3)} fill={`url(#${id('drop')})`} />
            ))}
            <Rect x={ix} y={0} width={16} height={height} fill={`url(#${id('sideL')})`} />
            <Rect x={ix + iw - 12} y={0} width={12} height={height} fill={`url(#${id('sideR')})`} />
          </G>
        </>
      )}

      {/* shelf boards */}
      {rows.map((row, r) => {
        const y = row.y + rowH;
        if (style === 'floating') {
          return (
            <G key={r}>
              <Rect x={row.x + 4} y={y + BOARD} width={row.w - 8} height={8} fill="#000" opacity={0.18} rx={4} />
              {!slidingBoards && (
                <>
                  <Rect x={row.x} y={y} width={row.w} height={BOARD} rx={2} fill={boardFill} />
                  <Rect x={row.x} y={y} width={row.w} height={BOARD} rx={2} fill={light.down} />
                </>
              )}
              {[0.15, 0.85].map((f) => (
                <Path key={f} d={`M${row.x + row.w * f - 3} ${y + BOARD} h6 v10 l-6 6 Z`} fill={wood.dark} />
              ))}
            </G>
          );
        }
        // When shelves slide, the boards travel with the books (see <Board>), not with the frame.
        if (slidingBoards) return null;
        return (
          <G key={r}>
            <Rect x={row.x - 1} y={y} width={row.w + 2} height={BOARD} fill={wood.base} />
            <Rect x={row.x - 1} y={y} width={row.w + 2} height={BOARD} fill={light.down} />
            <Line x1={row.x} y1={y + 0.5} x2={row.x + row.w} y2={y + 0.5} stroke={wood.light} strokeOpacity={0.9} />
            <Rect x={row.x} y={y + BOARD} width={row.w} height={5} fill={`url(#${id('drop')})`} />
          </G>
        );
      })}

      {!slidingBoards && <Texture name="woodAcross" x={fx - 10} y={0} width={fw + 20} height={height} clip={`url(#${id('boards')})`} opacity={0.6} />}

      {trim}

      {/* plinth with feet */}
      {!NO_PLINTH.includes(style) && (
        <G>
          <Rect x={fx - 4} y={height - 22} width={fw + 8} height={12} rx={2} fill={boardFill} />
          <Rect x={fx - 4} y={height - 22} width={fw + 8} height={12} rx={2} fill={light.down} stroke={wood.dark} strokeWidth={1} />
          <Rect x={fx - 6} y={height - 12} width={22} height={12} rx={2} fill={wood.dark} />
          <Rect x={fx + fw - 16} y={height - 12} width={22} height={12} rx={2} fill={wood.dark} />
        </G>
      )}
    </Svg>
  );
}

const NO_PLINTH: BookcaseStyleId[] = ['floating', 'round', 'coffin', 'tree', 'mushroom'];

function heart(x: number, y: number, s: number) {
  return `M${x} ${y + s * 0.9} C ${x - s * 1.3} ${y + s * 0.1} ${x - s * 0.8} ${y - s * 0.9} ${x} ${y - s * 0.25} C ${x + s * 0.8} ${y - s * 0.9} ${x + s * 1.3} ${y + s * 0.1} ${x} ${y + s * 0.9} Z`;
}

function isGreen(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return g > r * 1.1 && g > b * 1.1;
}

/** Tiny deterministic random source, so decorations don't jump around between renders. */
function seeded(seed: number) {
  let t = Math.floor(seed) >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function roundRect(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${x + rr} ${y} H${x + w - rr} A ${rr} ${rr} 0 0 1 ${x + w} ${y + rr} V${y + h - rr} A ${rr} ${rr} 0 0 1 ${x + w - rr} ${y + h} H${x + rr} A ${rr} ${rr} 0 0 1 ${x} ${y + h - rr} V${y + rr} A ${rr} ${rr} 0 0 1 ${x + rr} ${y} Z`;
}

function Drawers({ x, y, w, h, wood }: { x: number; y: number; w: number; h: number; wood: Wood }) {
  const cols = Math.max(2, Math.min(4, Math.floor(w / 100)));
  const cw = (w - 16 - (cols - 1) * 6) / cols;
  const rh = (h - 16) / 2;
  const cells: ReactNode[] = [];
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < cols; c++) {
      const dx = x + 8 + c * (cw + 6);
      const dy = y + 6 + r * (rh + 4);
      cells.push(
        <G key={`${r}${c}`}>
          <Rect x={dx} y={dy} width={cw} height={rh} rx={2} fill={shade(wood.base, 0.06)} stroke={wood.dark} strokeWidth={1.5} />
          <Rect x={dx + cw / 2 - 12} y={dy + 4} width={24} height={8} rx={1} fill="#efe6cf" stroke="#b49b6a" strokeWidth={0.8} />
          <Circle cx={dx + cw / 2} cy={dy + rh - 6} r={3} fill="#d8aa36" />
        </G>
      );
    }
  return <G>{cells}</G>;
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  row: { position: 'absolute', flexDirection: 'row', alignItems: 'flex-end', overflow: 'hidden' },
  knick: { alignSelf: 'flex-end', marginHorizontal: 3, borderWidth: 1, borderColor: 'transparent', borderRadius: 6 },
  clip: { position: 'absolute', overflow: 'hidden' },
  fullRow: { justifyContent: 'space-between' },
  panelBooks: { flexDirection: 'row', alignItems: 'flex-end', overflow: 'hidden' },
  board: { height: BOARD, overflow: 'visible', zIndex: 1 },
  landing: { opacity: 0.3 },
  placed: { position: 'absolute' },
  standing: { justifyContent: 'flex-end' },
  inHand: { position: 'absolute', zIndex: 10, transform: [{ scale: 1.06 }, { rotate: '-3deg' }], shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  shelfPick: { position: 'absolute', borderRadius: 4, borderWidth: 2, borderColor: 'transparent' },
  shelfPicked: { borderColor: '#ffd778', backgroundColor: 'rgba(255,215,120,0.18)' },
  knickSelected: { backgroundColor: 'rgba(255,215,120,0.35)', borderColor: '#ffd778' },
});
