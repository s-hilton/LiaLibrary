import { useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { bookcaseLook, PALETTES, shade, type Design, type Knickknack } from '@/lib/design';
import type { Book, ShelfKey } from '@/lib/types';

import { KnickknackArt, KNICKKNACK_HEIGHT, KNICKKNACK_WIDTH } from './Knickknack';
import { Spine, spineMetrics } from './Spine';

type Props = {
  shelf: ShelfKey;
  books: Book[];
  design: Design;
  /** Height of one shelf opening; smaller for previews. */
  rowHeight?: number;
  minRows?: number;
  onBookPress?: (book: Book) => void;
  /** Knickknack editing: tap to select. */
  selectedKnickknack?: string | null;
  onKnickknackPress?: (k: Knickknack) => void;
};

const POST = 12;
const BOARD = 10;
const PAD = 6;

type Item = { type: 'book'; book: Book; width: number } | { type: 'knick'; k: Knickknack; width: number };

/** Fill shelves left to right, leaving room for the knickknacks placed on each row. */
export function layoutRows(books: Book[], knicks: Knickknack[], innerWidth: number, rowHeight: number, minRows: number, design: Design) {
  const scale = (rowHeight * 0.8) / KNICKKNACK_HEIGHT;
  const palette = PALETTES[design.palette];
  const kWidth = (k: Knickknack) => KNICKKNACK_WIDTH[k.kind] * scale + 6;
  const bWidth = (b: Book) => spineMetrics(b, palette, rowHeight).width + 2;
  const maxKnickRow = knicks.reduce((m, k) => Math.max(m, k.row), -1);
  const rows: Item[][] = [];
  let bi = 0;
  for (let r = 0; bi < books.length || r < minRows || r <= maxKnickRow; r++) {
    const here = knicks.filter((k) => k.row === r).sort((a, b) => a.slot - b.slot);
    let free = innerWidth - here.reduce((s, k) => s + kWidth(k), 0);
    const items: Item[] = [];
    while (bi < books.length && bWidth(books[bi]) <= free) {
      free -= bWidth(books[bi]);
      items.push({ type: 'book', book: books[bi], width: bWidth(books[bi]) });
      bi++;
    }
    for (const k of here) items.splice(Math.min(k.slot, items.length), 0, { type: 'knick', k, width: kWidth(k) });
    rows.push(items);
    if (r > 200) break; // safety net for absurdly narrow layouts
  }
  return { rows, scale };
}

/** Rows exactly as <Bookcase> will draw them at this width (used for moving knickknacks). */
export function bookcaseRows(shelf: ShelfKey, books: Book[], design: Design, width: number, rowHeight = 120, minRows = 4) {
  const post = bookcaseLook(design, shelf).style === 'floating' ? 0 : POST;
  const knicks = design.knickknacks.filter((k) => k.shelf === shelf);
  return layoutRows(books, knicks, Math.max(0, width - post * 2 - PAD * 2), rowHeight, minRows, design).rows;
}

export function Bookcase({ shelf, books, design, rowHeight = 120, minRows = 4, onBookPress, selectedKnickknack, onKnickknackPress }: Props) {
  const [width, setWidth] = useState(0);
  const look = bookcaseLook(design, shelf);
  const palette = PALETTES[design.palette];
  const floating = look.style === 'floating';
  const post = floating ? 0 : POST;
  const inner = Math.max(0, width - post * 2 - PAD * 2);
  const knicks = design.knickknacks.filter((k) => k.shelf === shelf);
  const { rows, scale } = layoutRows(books, knicks, inner, rowHeight, minRows, design);
  const topHeight = look.style === 'arched' || look.style === 'gothic' ? Math.min(90, width * 0.22) : floating ? 0 : 22;

  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.floor(e.nativeEvent.layout.width));

  return (
    <View onLayout={onLayout} style={styles.wrap}>
      {width > 0 && (
        <>
          <Top style={look.style} width={width} height={topHeight} wood={look.wood} back={look.back} />
          <View
            style={[
              styles.body,
              !floating && { backgroundColor: look.back, borderLeftWidth: post, borderRightWidth: post, borderColor: look.wood.base },
            ]}>
            {rows.map((items, r) => (
              <View key={r}>
                <View style={[styles.row, { height: rowHeight, paddingHorizontal: PAD }]}>
                  {items.map((it) =>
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
                        style={[
                          styles.knick,
                          selectedKnickknack === it.k.id && { backgroundColor: 'rgba(255,215,120,0.35)', borderColor: '#ffd778' },
                        ]}>
                        <KnickknackArt kind={it.k.kind} scale={scale} accent={palette.accent} />
                      </Pressable>
                    )
                  )}
                </View>
                <Board width={width} floating={floating} wood={look.wood} />
              </View>
            ))}
          </View>
          {look.style === 'apothecary' && <Drawers width={width} wood={look.wood} />}
          {!floating && <View style={[styles.plinth, { backgroundColor: look.wood.dark }]} />}
        </>
      )}
    </View>
  );
}

type WoodColors = { base: string; dark: string; light: string };

function Board({ width, floating, wood }: { width: number; floating: boolean; wood: WoodColors }) {
  return (
    <View style={{ height: BOARD, backgroundColor: wood.base, borderTopWidth: 2, borderTopColor: wood.light, marginHorizontal: floating ? 4 : 0 }}>
      {floating && (
        <>
          <View style={[styles.bracket, { left: width * 0.12, backgroundColor: wood.dark }]} />
          <View style={[styles.bracket, { right: width * 0.12, backgroundColor: wood.dark }]} />
        </>
      )}
    </View>
  );
}

function Top({ style, width, height, wood, back }: { style: string; width: number; height: number; wood: WoodColors; back: string }) {
  if (height === 0) return null;
  if (style === 'arched' || style === 'gothic') {
    const w = width, h = height;
    const outer =
      style === 'arched'
        ? `M0 ${h} L0 ${h * 0.55} Q ${w / 2} ${-h * 0.5} ${w} ${h * 0.55} L${w} ${h} Z`
        : `M0 ${h} L0 ${h * 0.7} Q ${w * 0.18} ${h * 0.15} ${w / 2} 0 Q ${w * 0.82} ${h * 0.15} ${w} ${h * 0.7} L${w} ${h} Z`;
    const p = POST;
    const innerPath =
      style === 'arched'
        ? `M${p} ${h} L${p} ${h * 0.62} Q ${w / 2} ${-h * 0.25} ${w - p} ${h * 0.62} L${w - p} ${h} Z`
        : `M${p} ${h} L${p} ${h * 0.75} Q ${w * 0.2} ${h * 0.3} ${w / 2} ${p * 1.2} Q ${w * 0.8} ${h * 0.3} ${w - p} ${h * 0.75} L${w - p} ${h} Z`;
    return (
      <Svg width={w} height={h} style={{ marginBottom: -1 }}>
        <Path d={outer} fill={wood.base} />
        <Path d={innerPath} fill={back} />
      </Svg>
    );
  }
  return (
    <View style={{ height, marginHorizontal: -6 }}>
      <View style={{ flex: 1, backgroundColor: wood.base, borderTopWidth: 4, borderTopColor: wood.light, borderBottomWidth: 4, borderBottomColor: wood.dark }} />
    </View>
  );
}

function Drawers({ width, wood }: { width: number; wood: WoodColors }) {
  const count = Math.max(2, Math.min(4, Math.floor(width / 110)));
  return (
    <View style={[styles.drawers, { backgroundColor: wood.base, borderColor: wood.dark }]}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.drawer, { borderColor: wood.dark, backgroundColor: shade(wood.base, 0.06) }]}>
          <Svg width={14} height={14}>
            <Rect x={1} y={5} width={12} height={4} rx={2} fill="#c9a24a" />
          </Svg>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  body: {},
  row: { flexDirection: 'row', alignItems: 'flex-end', overflow: 'hidden' },
  knick: { alignSelf: 'flex-end', marginHorizontal: 3, borderWidth: 1, borderColor: 'transparent', borderRadius: 6 },
  bracket: { position: 'absolute', top: BOARD - 2, width: 6, height: 14 },
  plinth: { height: 14, marginHorizontal: -4 },
  drawers: { flexDirection: 'row', gap: 6, padding: 6, borderLeftWidth: POST, borderRightWidth: POST, height: 56 },
  drawer: { flex: 1, borderWidth: 2, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
});
