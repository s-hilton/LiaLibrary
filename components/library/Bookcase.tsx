import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { bookcaseLook, PALETTES, shade, type BookcaseStyleId, type Design, type Knickknack } from '@/lib/design';
import type { Book, ShelfKey } from '@/lib/types';

import { KnickknackArt, KNICKKNACK_HEIGHT, KNICKKNACK_WIDTH } from './Knickknack';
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
  const frameW = style === 'tower' ? Math.min(width, Math.max(150, width * 0.66)) : width;
  const frameX = (width - frameW) / 2;
  const post = style === 'floating' ? 0 : style === 'round' ? 14 : 12;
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
      const step = Math.min(26, frameW * 0.07, rowCount > 1 ? (innerW * 0.42) / (rowCount - 1) : 26);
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
        : 28;
      const bodyBottom = top + rowCount * pitch + 6;
      const drawers = style === 'apothecary' ? 64 : 0;
      return { style, width, height: bodyBottom + drawers + 22, frameX, frameW, post, top, bodyBottom, rows: rect(top) };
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

/** The carcass: outline, wood shading and grain, back panel, shelf boards and trim. */
function Frame({ geo, wood, back, rowH }: { geo: Geometry; wood: Wood; back: string; rowH: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const { style, width, height, frameX: fx, frameW: fw, post, top, bodyBottom, rows } = geo;
  const cx = fx + fw / 2;
  const ix = fx + post;
  const iw = fw - post * 2;
  const woodFill = `url(#${id('wood')})`;
  const boardFill = `url(#${id('board')})`;

  // Outer silhouette and the opening (back panel) for each shape.
  let outer = '';
  let inner = '';
  const trim: ReactNode[] = [];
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
      // finial, side pinnacles and a trefoil window in the arch
      trim.push(<Path key="f" d={`M${cx} 0 L${cx + 5} 16 L${cx - 5} 16 Z`} fill={wood.light} />);
      trim.push(<Circle key="fb" cx={cx} cy={16} r={4} fill={wood.base} stroke={wood.dark} />);
      for (const x of [fx + post / 2, fx + fw - post / 2]) trim.push(<Path key={`p${x}`} d={`M${x} ${14 + g * 0.5} L${x + 7} ${14 + g * 0.72} L${x - 7} ${14 + g * 0.72} Z`} fill={wood.light} stroke={wood.dark} strokeWidth={1} />);
      const ty = 14 + g * 0.55;
      const tr = Math.min(12, iw * 0.06);
      for (const [dx, dy] of [[0, -tr], [-tr, tr * 0.6], [tr, tr * 0.6]]) trim.push(<Circle key={`t${dx}${dy}`} cx={cx + dx} cy={ty + dy} r={tr} fill={shade(back, -0.3)} stroke={wood.base} strokeWidth={3} />);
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
      trim.push(<Circle key="sb" cx={cx} cy={6} r={4.5} fill="#c9a24a" />);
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

  const grainLines = style === 'floating' ? [] : Array.from({ length: Math.ceil(fw / 7) }, (_, i) => fx + 3 + i * 7);
  const plank = Math.max(28, Math.min(46, iw / 6));

  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={id('wood')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={wood.light} />
          <Stop offset="0.25" stopColor={wood.base} />
          <Stop offset="0.8" stopColor={wood.base} />
          <Stop offset="1" stopColor={wood.dark} />
        </LinearGradient>
        <LinearGradient id={id('board')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={wood.light} />
          <Stop offset="0.35" stopColor={wood.base} />
          <Stop offset="1" stopColor={wood.dark} />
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
        <ClipPath id={id('clip')}>
          <Path d={inner || 'M0 0'} />
        </ClipPath>
      </Defs>

      {style !== 'floating' && (
        <>
          {/* carcass + grain */}
          <Path d={outer} fill={woodFill} stroke={wood.dark} strokeWidth={1.5} />
          <G opacity={0.16}>
            {grainLines.map((x, i) => (
              <Path key={i} d={`M${x} 0 Q ${x + (i % 3) - 1} ${height * 0.3} ${x + ((i * 7) % 5) - 2} ${height * 0.55} T ${x} ${height}`} stroke={wood.dark} strokeWidth={1} fill="none" />
            ))}
          </G>
          {/* back panel with plank seams */}
          <Path d={inner} fill={`url(#${id('back')})`} />
          <G clipPath={`url(#${id('clip')})`}>
            {Array.from({ length: Math.ceil(fw / plank) }, (_, i) => (
              <Line key={i} x1={fx + post + (i + 1) * plank} y1={0} x2={fx + post + (i + 1) * plank} y2={height} stroke="#000" strokeOpacity={0.18} strokeWidth={1} />
            ))}
            {/* shadow cast by each board above */}
            {rows.map((row, r) => (
              <Rect key={r} x={row.x} y={row.y} width={row.w} height={10} fill="#000" opacity={0.25} />
            ))}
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
              <Rect x={row.x} y={y} width={row.w} height={BOARD} rx={2} fill={boardFill} />
              {[0.15, 0.85].map((f) => (
                <Path key={f} d={`M${row.x + row.w * f - 3} ${y + BOARD} h6 v10 l-6 6 Z`} fill={wood.dark} />
              ))}
            </G>
          );
        }
        return (
          <G key={r}>
            <Rect x={row.x - 1} y={y} width={row.w + 2} height={BOARD} fill={boardFill} />
            <Line x1={row.x} y1={y + 1} x2={row.x + row.w} y2={y + 1} stroke={wood.light} strokeOpacity={0.8} />
          </G>
        );
      })}

      {trim}

      {/* plinth with feet */}
      {style !== 'floating' && style !== 'round' && (
        <G>
          <Rect x={fx - 4} y={height - 22} width={fw + 8} height={12} rx={2} fill={woodFill} stroke={wood.dark} strokeWidth={1} />
          <Rect x={fx - 6} y={height - 12} width={22} height={12} rx={2} fill={wood.dark} />
          <Rect x={fx + fw - 16} y={height - 12} width={22} height={12} rx={2} fill={wood.dark} />
        </G>
      )}
    </Svg>
  );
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
          <Circle cx={dx + cw / 2} cy={dy + rh - 6} r={3} fill="#c9a24a" />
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
