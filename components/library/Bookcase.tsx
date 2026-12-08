import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { bookcaseLook, mute, PALETTES, shade, type BookcaseStyleId, type Design, type Knickknack } from '@/lib/design';
import type { Book, ShelfKey } from '@/lib/types';

import { KnickknackArt, KNICKKNACK_HEIGHT, KNICKKNACK_WIDTH } from './Knickknack';
import { TexturePattern } from './Texture';
import { Spine, spineMetrics } from './Spine';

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
};

/** Where every shelf sits for a given shape, width and number of shelves. */
export function geometry(style: BookcaseStyleId, width: number, rowCount: number, rowH: number): Geometry {
  const pitch = rowH + BOARD;
  const frameW = width;
  const frameX = 0;
  const post = style === 'stepped' ? 10 : 14;
  const innerX = frameX + post;
  const innerW = frameW - post * 2;
  const rect = (top: number) => Array.from({ length: rowCount }, (_, r) => ({ x: innerX, y: top + r * pitch, w: innerW }));

  switch (style) {
    case 'stepped': {
      // A leaning ladder shelf: the rails splay out, so lower shelves are wider.
      const top = 14;
      const step = Math.min(18, innerW * 0.05);
      const rows = Array.from({ length: rowCount }, (_, r) => {
        const inset = (rowCount - 1 - r) * step + step * 0.5;
        return { x: innerX + inset, y: top + r * pitch, w: innerW - inset * 2 };
      });
      const bodyBottom = top + rowCount * pitch;
      return { style, width, height: bodyBottom + 14, frameX, frameW, post, top, bodyBottom, rows };
    }
    default: {
      // Height of everything above the first shelf opening.
      const top =
        style === 'arched' ? Math.min(84, frameW * 0.2) + 16
        : style === 'gothic' ? 100
        : style === 'tower' ? Math.min(104, frameW * 0.28) + 26
        : style === 'round' ? 72
        : 38;
      const bodyBottom = top + rowCount * pitch + 4;
      const drawers = style === 'apothecary' ? 72 : 0;
      return { style, width, height: bodyBottom + drawers + 30, frameX, frameW, post, top, bodyBottom, rows: rect(top) };
    }
  }
}

type Item = { type: 'book'; book: Book; width: number } | { type: 'knick'; k: Knickknack; width: number };
type Page = Item[][];

/**
 * The bookcase has a fixed number of shelves. Books fill them left to right (around any
 * decorations); when they are full, the rest go onto the next "page" of empty shelves.
 */
function layout(style: BookcaseStyleId, width: number, books: Book[], knicks: Knickknack[], rowH: number, minRows: number, design: Design) {
  const scale = (rowH * 0.8) / KNICKKNACK_HEIGHT;
  const palette = PALETTES[design.palette];
  const kWidth = (k: Knickknack) => KNICKKNACK_WIDTH[k.kind] * scale + 6;
  const bWidth = (b: Book) => spineMetrics(b, palette, rowH).width + 2;
  const rowCount = Math.max(minRows, knicks.reduce((m, k) => Math.max(m, k.row), -1) + 1);
  const lastKnickPage = knicks.reduce((m, k) => Math.max(m, k.page ?? 0), 0);
  const geo = geometry(style, width, rowCount, rowH);

  const pages: Page[] = [];
  let bi = 0;
  for (let p = 0; p === 0 || bi < books.length || p <= lastKnickPage; p++) {
    const page: Page = [];
    for (let r = 0; r < rowCount; r++) {
      const here = knicks.filter((k) => (k.page ?? 0) === p && k.row === r).sort((a, b) => a.slot - b.slot);
      let free = geo.rows[r].w - PAD * 2 - here.reduce((s, k) => s + kWidth(k), 0);
      const items: Item[] = [];
      // An empty shelf always takes at least one book, so a very wide spine can't stall the fill.
      while (bi < books.length && (bWidth(books[bi]) <= free || (items.length === 0 && here.length === 0))) {
        free -= bWidth(books[bi]);
        items.push({ type: 'book', book: books[bi], width: bWidth(books[bi]) });
        bi++;
      }
      for (const k of here) items.splice(Math.min(k.slot, items.length), 0, { type: 'knick', k, width: kWidth(k) });
      page.push(items);
    }
    pages.push(page);
    if (width < 60 || p > 5000) break;
  }
  return { geo, pages, scale };
}

/** Pages of rows exactly as <Bookcase> will draw them at this width (used for moving knickknacks). */
export function bookcasePages(shelf: ShelfKey, books: Book[], design: Design, width: number, rowHeight = 120, minRows = 4) {
  const knicks = design.knickknacks.filter((k) => k.shelf === shelf);
  return layout(bookcaseLook(design, shelf).style, width, books, knicks, rowHeight, minRows, design).pages;
}

/** Width the arrows take on each side when a bookcase has more than one fill. */
export const ARROW_SPACE = 34;

type Props = {
  shelf: ShelfKey;
  books: Book[];
  design: Design;
  rowHeight?: number;
  minRows?: number;
  /** Show the shelf arrows and allow sliding between fills. Previews pass false and show the first fill. */
  paging?: boolean;
  onPageChange?: (page: number) => void;
  onBookPress?: (book: Book) => void;
  selectedKnickknack?: string | null;
  onKnickknackPress?: (k: Knickknack) => void;
};

const native = Platform.OS !== 'web';

/**
 * Where each bookcase was left, kept across screen remounts (e.g. after adding a book) so a
 * fill that appeared while you were away still slides into view when you come back.
 */
const remembered = new Map<string, { page: number; pages: number; books: number }>();

export function Bookcase({ shelf, books, design, rowHeight = 120, minRows = 4, paging = true, onPageChange, onBookPress, selectedKnickknack, onKnickknackPress }: Props) {
  const [width, setWidth] = useState(0);
  const memory = paging ? remembered.get(shelf) : undefined;
  const [page, setPage] = useState(memory?.page ?? 0);
  const [seen, setSeen] = useState<{ pages: number; books: number } | null>(memory ? { pages: memory.pages, books: memory.books } : null);
  const [pos] = useState(() => new Animated.Value(memory?.page ?? 0));
  const aoId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const look = bookcaseLook(design, shelf);
  const palette = PALETTES[design.palette];
  const knicks = design.knickknacks.filter((k) => k.shelf === shelf);
  // Hidden screens report a width of 0; keep the last real width so nothing re-lays out meanwhile.
  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 0) setWidth(w);
  };

  // `width` is the whole space; with more than one fill, the arrows take a column on each side.
  const full = width ? layout(look.style, width, books, knicks, rowHeight, minRows, design) : null;
  const laid = full && paging && full.pages.length > 1 ? layout(look.style, width - ARROW_SPACE * 2, books, knicks, rowHeight, minRows, design) : full;
  const pageCount = paging && laid ? laid.pages.length : 1;

  // When a new book spills onto fresh shelves, slide over to them. Clamp if books were removed.
  if (laid && (seen?.pages !== pageCount || seen?.books !== books.length)) {
    setSeen({ pages: pageCount, books: books.length });
    if (seen && pageCount > seen.pages && books.length > seen.books) setPage(pageCount - 1);
    else if (page > pageCount - 1) setPage(pageCount - 1);
  }
  const shown = Math.min(page, pageCount - 1);

  useEffect(() => {
    const anim = Animated.timing(pos, { toValue: shown, duration: 480, easing: Easing.inOut(Easing.cubic), useNativeDriver: native });
    anim.start();
    onPageChange?.(shown);
    return () => anim.stop();
  }, [pos, shown, onPageChange]);

  useEffect(() => {
    if (paging && seen) remembered.set(shelf, { page: shown, ...seen });
  }, [paging, shelf, shown, seen]);

  const arrows = pageCount > 1;
  const go = (d: number) => setPage(Math.max(0, Math.min(pageCount - 1, shown + d)));

  return (
    <View style={styles.wrap} onLayout={onLayout}>
      <View style={styles.sideBySide}>
        {arrows && <Arrow dir={-1} disabled={shown === 0} color={palette.accent} onPress={() => go(-1)} />}
        <View style={[styles.body, laid && { height: laid.geo.height }]}>
          {laid && (
            <>
              <Frame geo={laid.geo} wood={look.wood} back={look.back} rowH={rowHeight} />
              {laid.geo.rows.map((box, r) => (
                // The frame stays put; each shelf's contents slide sideways inside its opening.
                <View key={r} style={[styles.row, { left: box.x, top: box.y, width: box.w, height: rowHeight }]}>
                  <Animated.View style={[styles.strip, { width: box.w * pageCount, transform: [{ translateX: Animated.multiply(pos, -box.w) }] }]}>
                    {laid.pages.slice(0, pageCount).map((pg, p) =>
                      Math.abs(p - shown) > 1 ? null : (
                        <View key={p} style={[styles.pageRow, { left: p * box.w, width: box.w }]}>
                          {pg[r].map((it) =>
                            it.type === 'book' ? (
                              <Spine
                                key={it.book.id}
                                book={it.book}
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
                                <KnickknackArt kind={it.k.kind} scale={laid.scale} accent={palette.accent} />
                              </Pressable>
                            )
                          )}
                        </View>
                      )
                    )}
                  </Animated.View>
                  {/* the board above shades the tops of the books; the corners stay dim */}
                  <Svg pointerEvents="none" width={box.w} height={rowHeight} style={StyleSheet.absoluteFill}>
                    <Defs>
                      <LinearGradient id={`ao${r}${aoId}`} x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor="#000" stopOpacity={0.45} />
                        <Stop offset="0.3" stopColor="#000" stopOpacity={0.08} />
                        <Stop offset="0.85" stopColor="#000" stopOpacity={0} />
                        <Stop offset="1" stopColor="#000" stopOpacity={0.18} />
                      </LinearGradient>
                    </Defs>
                    <Rect x={0} y={0} width={box.w} height={rowHeight} fill={`url(#ao${r}${aoId})`} />
                  </Svg>
                </View>
              ))}
            </>
          )}
        </View>
        {arrows && <Arrow dir={1} disabled={shown === pageCount - 1} color={palette.accent} onPress={() => go(1)} />}
      </View>
      {arrows && (
        <Text style={[styles.pageLabel, { color: palette.ink }]}>
          Shelves {shown + 1} of {pageCount}
        </Text>
      )}
    </View>
  );
}

function Arrow({ dir, disabled, color, onPress }: { dir: 1 | -1; disabled: boolean; color: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Previous shelves' : 'Next shelves'}
      accessibilityState={{ disabled }}
      style={[styles.arrow, { backgroundColor: color, opacity: disabled ? 0.3 : 1 }]}>
      <MaterialCommunityIcons name={dir < 0 ? 'chevron-left' : 'chevron-right'} size={24} color="#fff" />
    </Pressable>
  );
}

/** The carcass: wood shapes, textured grain, back panel, shelf boards, mouldings and base. */
function Frame({ geo, wood: raw, back, rowH }: { geo: Geometry; wood: Wood; back: string; rowH: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const u = (n: string) => `url(#${id(n)})`;
  // Real timber is less saturated than a swatch.
  const wood = { base: mute(raw.base, 0.2), dark: mute(raw.dark, 0.2), light: mute(raw.light, 0.2) };
  const { style, width, height, frameX: fx, frameW: fw, post, top, bodyBottom, rows } = geo;
  const cx = fx + fw / 2;
  const ix = fx + post;
  const iw = fw - post * 2;
  const cabinet = style !== 'stepped';

  // Every wooden surface is collected here (shape + fill), then textured in one pass.
  const parts: { d: string; fill: string; key: string }[] = [];
  const add = (key: string, d: string, fill = u('face')) => parts.push({ key, d, fill });
  const box = (x: number, y: number, w: number, h: number) => `M${x} ${y} h${w} v${h} h${-w} Z`;
  const extras: ReactNode[] = []; // non-wood details drawn last (shadows, brass)
  let opening = ''; // the back panel's outline

  const bodyTop = top - 10; // top rail above the first opening
  const plinthY = height - 30;

  /** Stacked crown moulding: cap, cove, fillet, then a dentil band. */
  const crown = (x: number, w: number, y: number, key: string, dentils = true) => {
    add(`${key}cap`, box(x - 10, y, w + 20, 7), u('top'));
    add(`${key}cove`, box(x - 6, y + 7, w + 12, 9), u('cove'));
    add(`${key}fil`, box(x - 3, y + 16, w + 6, 4), u('top'));
    if (dentils) {
      const n = Math.floor((w - 6) / 11);
      for (let i = 0; i < n; i++) extras.push(<Rect key={`${key}d${i}`} x={x + 4 + i * 11} y={y + 21} width={6} height={5} fill="#000" opacity={0.28} />);
    }
  };

  if (cabinet) {
    const carcass =
      style === 'arched'
        ? `M${fx} ${plinthY} V${top * 0.62} Q ${cx} ${-top * 0.28} ${fx + fw} ${top * 0.62} V${plinthY} Z`
        : style === 'gothic' ? box(fx, 44, fw, plinthY - 44)
        : box(fx, bodyTop - 20, fw, plinthY - bodyTop + 20);
    add('carcass', carcass);
    opening =
      style === 'arched'
        ? `M${ix} ${bodyBottom - 4} V${top + 6} Q ${cx} ${top * 0.18} ${ix + iw} ${top + 6} V${bodyBottom - 4} Z`
        : box(ix, top, iw, bodyBottom - top - 4);

    if (style === 'arched') {
      // arch moulding and keystone
      extras.push(<Path key="archm" d={`M${fx + 5} ${top * 0.66} Q ${cx} ${-top * 0.18} ${fx + fw - 5} ${top * 0.66}`} stroke="#fff" strokeOpacity={0.14} strokeWidth={2} fill="none" />);
      add('key', `M${cx - 10} 2 L${cx + 10} 2 L${cx + 7} ${top * 0.36} L${cx - 7} ${top * 0.36} Z`, u('top'));
    } else if (style === 'round') {
      // breakfront: raised centre crown with a low pediment, wings stepped down
      const cw = fw * 0.46;
      crown(fx, fw, 32, 'wing');
      crown(cx - cw / 2, cw, 18, 'mid');
      add('ped', `M${cx - cw / 2 - 8} 19 L${cx} 1 L${cx + cw / 2 + 8} 19 Z`, u('top'));
      add('frieze', box(cx - cw / 2, 44, cw, bodyTop - 44), u('face'));
      for (let i = 0; i < Math.floor(cw / 9); i++) extras.push(<Rect key={`fl${i}`} x={cx - cw / 2 + 4 + i * 9} y={46} width={3} height={bodyTop - 48} rx={1.5} fill="#000" opacity={0.22} />);
    } else if (style === 'gothic') {
      crown(fx, fw, 22, 'c', false);
      // carved frieze of pointed arches
      const n = Math.max(4, Math.round(iw / 26));
      const aw = iw / n;
      for (let i = 0; i < n; i++) {
        const ax = ix + i * aw + 3;
        const w2 = aw - 6;
        const d = `M${ax} ${bodyTop - 4} V${58 + w2 * 0.5} Q ${ax} 56 ${ax + w2 / 2} 52 Q ${ax + w2} 56 ${ax + w2} ${58 + w2 * 0.5} V${bodyTop - 4} Z`;
        extras.push(<Path key={`ga${i}`} d={d} fill="#000" opacity={0.32} />);
        extras.push(<Path key={`gb${i}`} d={d} fill="none" stroke="#fff" strokeOpacity={0.1} strokeWidth={1.2} />);
      }
      // corner finials
      for (const x of [fx + 8, fx + fw - 8]) add(`fin${x}`, `M${x - 5} 22 Q ${x - 5} 6 ${x} 0 Q ${x + 5} 6 ${x + 5} 22 Z`, u('top'));
    } else if (style === 'tower') {
      // bonnet top: a broken swan-neck pediment with an urn finial
      crown(fx, fw, bodyTop - 26, 'c');
      const py = bodyTop - 26;
      const gap = fw * 0.07;
      const rise = Math.min(py - 14, fw * 0.17);
      for (const side of [-1, 1]) {
        const ox = side < 0 ? fx - 6 : fx + fw + 6; // outer corner
        const ex = cx + side * gap; // scroll end, near the centre
        const inward = -side;
        // an S-shaped board, ~10px thick, rising from the corner to the scroll
        add(
          `neck${side}`,
          `M${ox} ${py} C ${ox + inward * fw * 0.22} ${py}, ${ex - inward * fw * 0.12} ${py - rise * 0.1}, ${ex} ${py - rise} ` +
            `L${ex + side * 14} ${py - rise + 12} C ${ex - inward * fw * 0.08} ${py - rise * 0.05 + 16}, ${ox + inward * fw * 0.2} ${py + 14}, ${ox} ${py + 14} Z`,
          u('top')
        );
        extras.push(<Circle key={`ros${side}`} cx={ex + side * 4} cy={py - rise + 4} r={6} fill={wood.dark} />);
        extras.push(<Circle key={`ros2${side}`} cx={ex + side * 4 - 1} cy={py - rise + 3} r={2.5} fill="#c9a24a" opacity={0.85} />);
      }
      add('urnb', box(cx - 8, py - 8, 16, 8), u('top'));
      add('urn', `M${cx - 9} ${py - 8} Q ${cx - 12} ${py - 26} ${cx} ${py - 30} Q ${cx + 12} ${py - 26} ${cx + 9} ${py - 8} Z`, u('top'));
      add('flame', `M${cx} ${py - 44} Q ${cx + 5} ${py - 36} ${cx} ${py - 30} Q ${cx - 5} ${py - 36} ${cx} ${py - 44} Z`, u('top'));
    } else {
      crown(fx, fw, 0, 'c');
    }

    // plinth: moulded base on bracket feet
    add('plinth', box(fx - 5, plinthY, fw + 10, 16), u('top'));
    add('torus', box(fx - 7, plinthY - 4, fw + 14, 5), u('cove'));
    for (const x of [fx - 5, fx + fw - 23]) add(`foot${x}`, `M${x} ${plinthY + 16} h28 v6 q -6 8 -14 8 q -8 0 -14 -8 Z`, u('face'));
    extras.push(<Rect key="skirt" x={fx + 24} y={plinthY + 16} width={fw - 48} height={4} fill="#000" opacity={0.3} />);
    if (style === 'apothecary') extras.push(<Drawers key="dr" x={fx} y={bodyBottom} w={fw} h={70} />);
  }

  if (style === 'stepped') {
    // splayed side rails
    const first = rows[0];
    const last = rows[rows.length - 1];
    add('railL', `M${first.x - post} 2 L${first.x} 2 L${last.x} ${height - 2} L${last.x - post - 4} ${height - 2} Z`);
    add('railR', `M${first.x + first.w} 2 L${first.x + first.w + post} 2 L${last.x + last.w + post + 4} ${height - 2} L${last.x + last.w} ${height - 2} Z`);
  }

  // shelf boards
  rows.forEach((row, r) => {
    const y = row.y + rowH;
    add(`b${r}`, box(row.x - 1, y, row.w + 2, BOARD), u('edge'));
  });

  const plank = Math.max(28, Math.min(46, iw / 6));

  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={id('face')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={shade(wood.dark, -0.15)} />
          <Stop offset="0.04" stopColor={wood.light} />
          <Stop offset="0.3" stopColor={wood.base} />
          <Stop offset="0.85" stopColor={wood.base} />
          <Stop offset="0.97" stopColor={wood.dark} />
          <Stop offset="1" stopColor={shade(wood.dark, -0.3)} />
        </LinearGradient>
        <LinearGradient id={id('top')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(wood.light, 0.12)} />
          <Stop offset="0.45" stopColor={wood.base} />
          <Stop offset="1" stopColor={shade(wood.dark, -0.15)} />
        </LinearGradient>
        <LinearGradient id={id('cove')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(wood.dark, -0.35)} />
          <Stop offset="0.6" stopColor={wood.base} />
          <Stop offset="1" stopColor={shade(wood.light, 0.15)} />
        </LinearGradient>
        <LinearGradient id={id('edge')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(wood.light, 0.18)} />
          <Stop offset="0.2" stopColor={wood.light} />
          <Stop offset="0.55" stopColor={wood.base} />
          <Stop offset="1" stopColor={shade(wood.dark, -0.25)} />
        </LinearGradient>
        <LinearGradient id={id('back')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(back, -0.45)} />
          <Stop offset="0.5" stopColor={shade(back, -0.12)} />
          <Stop offset="1" stopColor={shade(back, -0.05)} />
        </LinearGradient>
        <LinearGradient id={id('fall')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.7} />
          <Stop offset="0.35" stopColor="#000" stopOpacity={0.25} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={id('drop')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.4} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={id('sideL')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#000" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={id('sideR')} x1="1" y1="0" x2="0" y2="0">
          <Stop offset="0" stopColor="#000" stopOpacity={0.6} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </LinearGradient>
        <RadialGradient id={id('floor')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#000" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </RadialGradient>
        <TexturePattern id={id('grain')} kind="wood" scale={0.5} />
        <TexturePattern id={id('grainBack')} kind="wood" scale={0.7} x={37} />
        <ClipPath id={id('wood')}>
          {parts.map((p) => (
            <Path key={p.key} d={p.d} />
          ))}
        </ClipPath>
        <ClipPath id={id('open')}>
          <Path d={opening || 'M0 0'} />
        </ClipPath>
      </Defs>

      <Ellipse cx={cx} cy={height - 3} rx={fw * 0.6} ry={8} fill={u('floor')} />

      {/* wood parts with their shading, then the grain texture over all of them */}
      {parts.map((p) => (
        <Path key={p.key} d={p.d} fill={p.fill} />
      ))}
      <Rect x={0} y={0} width={width} height={height} fill={u('grain')} clipPath={u('wood')} />

      {cabinet && (
        <G>
          {/* the recessed back panel, its own planks and the shade the shelves cast on it */}
          <Path d={opening} fill={u('back')} />
          <G clipPath={u('open')}>
            <Rect x={0} y={0} width={width} height={height} fill={u('grainBack')} opacity={0.8} />
            {Array.from({ length: Math.ceil(iw / plank) }, (_, i) => (
              <Rect key={i} x={ix + (i + 1) * plank} y={0} width={1} height={height} fill="#000" opacity={0.35} />
            ))}
            {rows.map((row, r) => (
              <G key={r}>
                <Rect x={row.x} y={row.y - 10} width={row.w} height={rowH * 0.6} fill={u('fall')} />
                <Rect x={row.x} y={row.y} width={Math.min(28, row.w * 0.1)} height={rowH} fill={u('sideL')} />
                <Rect x={row.x + row.w - Math.min(32, row.w * 0.12)} y={row.y} width={Math.min(32, row.w * 0.12)} height={rowH} fill={u('sideR')} />
              </G>
            ))}
          </G>
          {/* boards sit in front of the back panel */}
          {rows.map((row, r) => (
            <G key={`bf${r}`}>
              <Rect x={row.x - 1} y={row.y + rowH - 2} width={row.w + 2} height={2} fill="#000" opacity={0.35} />
              <Rect x={row.x - 1} y={row.y + rowH} width={row.w + 2} height={BOARD} fill={u('edge')} />
              <Rect x={row.x - 1} y={row.y + rowH} width={row.w + 2} height={BOARD} fill={u('grain')} />
              <Rect x={row.x} y={row.y + rowH} width={row.w} height={0.8} fill="#fff" opacity={0.25} />
            </G>
          ))}
          {/* inner edges of the stiles catch a little light */}
          <Rect x={ix - 1.5} y={top} width={1.5} height={bodyBottom - top - 4} fill="#000" opacity={0.4} />
          <Rect x={ix + iw} y={top} width={1.5} height={bodyBottom - top - 4} fill="#fff" opacity={0.08} />
        </G>
      )}
      {extras}
    </Svg>
  );
}

function Drawers({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const cols = Math.max(2, Math.min(4, Math.floor(w / 100)));
  const cw = (w - 28 - (cols - 1) * 6) / cols;
  const rh = (h - 18) / 2;
  const cells: ReactNode[] = [];
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < cols; c++) {
      const dx = x + 14 + c * (cw + 6);
      const dy = y + 6 + r * (rh + 5);
      cells.push(
        <G key={`${r}${c}`}>
          {/* the gap around each drawer front, a lit top edge, a brass label holder and pull */}
          <Rect x={dx - 1.5} y={dy - 1.5} width={cw + 3} height={rh + 3} rx={2} fill="#000" opacity={0.45} />
          <Rect x={dx} y={dy} width={cw} height={1} fill="#fff" opacity={0.15} />
          <Rect x={dx + cw / 2 - 13} y={dy + 4} width={26} height={9} rx={1} fill="#a8864f" />
          <Rect x={dx + cw / 2 - 11} y={dy + 5.5} width={22} height={6} fill="#ece2c9" />
          <Circle cx={dx + cw / 2} cy={dy + rh - 7} r={3.6} fill="#8a6c38" />
          <Circle cx={dx + cw / 2 - 1} cy={dy + rh - 8} r={1.3} fill="#f3dc9e" opacity={0.8} />
        </G>
      );
    }
  return <G>{cells}</G>;
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  sideBySide: { flexDirection: 'row', alignItems: 'center' },
  body: { flex: 1 },
  row: { position: 'absolute', overflow: 'hidden' },
  strip: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  pageRow: { position: 'absolute', top: 0, bottom: 0, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: PAD },
  arrow: { width: ARROW_SPACE - 6, height: ARROW_SPACE - 6, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginHorizontal: 3, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 3 },
  pageLabel: { textAlign: 'center', fontSize: 12, opacity: 0.75, marginTop: 6 },
  knick: { alignSelf: 'flex-end', marginHorizontal: 3, borderWidth: 1, borderColor: 'transparent', borderRadius: 6 },
  knickSelected: { backgroundColor: 'rgba(255,215,120,0.35)', borderColor: '#ffd778' },
});
