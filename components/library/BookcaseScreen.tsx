import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui';
import { bookcaseLook, KNICKKNACK_GROUPS, KNICKKNACKS, PALETTES, shade, type Knickknack, type KnickknackGroup, type KnickknackKind } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { shelfBooks, shelfLabel } from '@/lib/queries';
import type { ShelfKey } from '@/lib/types';

import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Atmosphere } from './Atmosphere';
import { Backdrop } from './Backdrop';
import { Bookcase, bookcaseFills, fitBookcase, geometry } from './Bookcase';
import { BookScroll } from './BookScroll';
import { Depth } from './Depth';
import { FilmGrain } from './materials';
import { KnickknackArt } from './Knickknack';
import { floorOnScreen, WALL_SCALE, backdropFloorY } from './roomFrame';
import { TopBar } from './TopBar';

function Ctl({ icon, label, bg, color, onPress }: { icon: IconName; label: string; bg: string; color: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.ctl, { backgroundColor: bg }]} accessibilityLabel={label}>
      <Icon name={icon} size={22} color={color} />
    </Pressable>
  );
}

const newId = () => Math.random().toString(36).slice(2, 10);

const ROW_HEIGHT = 100; // until the space is measured
const SHELVES = 5;
const MAX_WIDTH = 1100; // how wide a bookcase grows on a big screen
const MIN_ROW = 70; // the shortest a shelf gets before a tall bookcase stands further forward instead
const SINK = 34; // how far in front of the wall the bookcase stands: floor showing beside its feet
const GUTTER = 26; // room beside the bookcase for the arrows

function Arrow({ dir, disabled, onPress, bg, color }: { dir: -1 | 1; disabled: boolean; onPress: () => void; bg: string; color: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Previous shelves' : 'Next shelves'}
      accessibilityState={{ disabled }}
      hitSlop={8}
      style={[styles.arrow, { backgroundColor: bg, opacity: disabled ? 0.35 : 1 }, dir < 0 ? { left: 0 } : { right: 0 }]}>
      <Icon name={dir < 0 ? 'chevron-left' : 'chevron-right'} size={26} color={color} />
    </Pressable>
  );
}

export function BookcaseScreen({ shelf }: { shelf: ShelfKey }) {
  const { books, design, library, updateDesign } = useLibrary();
  const params = useLocalSearchParams<{ decorate?: string }>();
  const [decorating, setDecorating] = useState(!!params.decorate);
  // "Decorate this bookcase" from Customize passes a fresh ?decorate= value each time.
  const [seenDecorate, setSeenDecorate] = useState(params.decorate);
  if (params.decorate !== seenDecorate) {
    setSeenDecorate(params.decorate);
    if (params.decorate) setDecorating(true);
  }
  const [selected, setSelected] = useState<string | null>(null);
  const [group, setGroup] = useState<KnickknackGroup>('classics');
  const [width, setWidth] = useState(0);
  const [screenH, setScreenH] = useState(0); // the whole screen, top bar included
  const [area, setArea] = useState({ y: 0, width: 0, height: 0 }); // below the top bar
  const [caseTop, setCaseTop] = useState(0); // where the bookcase starts, below its plaque
  const [caseBottom, setCaseBottom] = useState(0); // where the bookcase meets the floor, in the scroll content
  const [contentH, setContentH] = useState(0);
  const palette = PALETTES[design.palette];
  const onShelf = shelfBooks(books, shelf);
  const label = shelfLabel(shelf, library?.custom_shelf_name);
  const shelfBack = bookcaseLook(design, shelf).back;

  // Each bookcase keeps a fixed number of shelves (as many as fit on screen). Books that don't
  // fit go onto the next fill: fresh empty shelves that slide in while the frame stays put.
  // Five shelves, sized so the bookcase reaches from under its plaque down to the floor. The floor
  // meets the wall at the same height on screen as in the podium room, so turning from one to the
  // other the floor runs on level; the bookcase stands a little in front of that line.
  const wallLine = screenH ? floorOnScreen(screenH) - area.y : 0; // in the scroll content, before scrolling
  const caseFloor = wallLine + SINK;
  // A tall bookcase (an arched or gothic top) that won't fit above that spot with shelves of a
  // usable height stands further forward on the floor instead, so it never rides up over its plaque.
  const shortest = width ? geometry(bookcaseLook(design, shelf).style, width, SHELVES, MIN_ROW).height : 0;
  const room = caseTop ? Math.max(caseFloor - caseTop, shortest) : 0;
  const fit = width && caseTop && room > 0 ? fitBookcase(shelf, design, width, room, SHELVES, MIN_ROW) : { rows: SHELVES, rowHeight: ROW_HEIGHT };
  const shelfCount = fit.rows;
  const rowHeight = fit.rowHeight;
  const fills = width ? bookcaseFills(shelf, onShelf, design, width, rowHeight, shelfCount) : [[]];
  const last = fills.length - 1;
  const [picked, setPicked] = useState<number | null>(null); // null until the bookcase is measured: show the newest fill
  const fill = Math.min(picked ?? last, last);
  // When the bookcase fills up and a new set of shelves starts, slide to it. Books are usually
  // added on another screen, so wait until this one is showing again to make the slide visible.
  const focused = useIsFocused();
  const [seenFills, setSeenFills] = useState(0);
  const [newFill, setNewFill] = useState(false);
  if (width && fills.length !== seenFills) {
    if (seenFills && fills.length > seenFills) setNewFill(true);
    if (picked === null) setPicked(seenFills ? Math.min(seenFills - 1, last) : last);
    setSeenFills(fills.length);
  }
  if (newFill && focused) {
    setNewFill(false);
    setPicked(last);
  }
  const rows = fills[fill] ?? [];
  const chosen = design.knickknacks.find((k) => k.id === selected) ?? null;

  const save = (change: (all: Knickknack[]) => Knickknack[]) =>
    updateDesign((d) => ({ ...d, knickknacks: change(d.knickknacks) }));

  const add = (kind: KnickknackKind) => {
    const k: Knickknack = { id: newId(), kind, shelf, fill, row: 0, slot: rows[0]?.length ?? 0 };
    save((all) => [...all, k]);
    setSelected(k.id);
  };

  const move = (dx: number, dy: number) => {
    if (!chosen) return;
    const rowItems = rows[chosen.row] ?? [];
    const current = Math.max(0, rowItems.findIndex((it) => it.type === 'knick' && it.k.id === chosen.id));
    // Pin every decoration on this row to where it is drawn now, so positions stay unambiguous.
    const drawnAt = new Map<string, number>();
    rowItems.forEach((it, i) => it.type === 'knick' && drawnAt.set(it.k.id, i));
    const pin = (k: Knickknack) => (drawnAt.has(k.id) ? { ...k, slot: drawnAt.get(k.id)! } : k);

    if (dy === 0) {
      const target = Math.max(0, Math.min(rowItems.length - 1, current + dx));
      if (target === current) return;
      const neighbour = rowItems[target];
      save((all) =>
        all.map((k) => {
          if (k.id === chosen.id) return { ...k, slot: target };
          if (neighbour.type === 'knick' && k.id === neighbour.k.id) return { ...k, slot: current };
          return pin(k);
        })
      );
    } else {
      const row = Math.max(0, Math.min(rows.length - 1, chosen.row + dy));
      if (row === chosen.row) return;
      save((all) => all.map((k) => (k.id === chosen.id ? { ...k, row, slot: current } : pin(k))));
    }
  };

  const remove = () => {
    if (!chosen) return;
    save((all) => all.filter((k) => k.id !== chosen.id));
    setSelected(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.wall }} onLayout={(e) => setScreenH(e.nativeEvent.layout.height)}>
      {/* The wall carries on up behind the top bar, as it does in the podium room. */}
      {screenH > 0 && area.width > 0 && area.y > 0 && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: area.width, height: area.y, overflow: 'hidden' }}>
          <View style={{ width: area.width, height: screenH, transform: [{ scale: WALL_SCALE }] }}>
            <Backdrop design={design} width={area.width} height={screenH} floorY={backdropFloorY(screenH)} bare />
          </View>
        </View>
      )}
      <TopBar />
      <View style={{ flex: 1 }} onLayout={(e) => setArea({ y: e.nativeEvent.layout.y, width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      <Depth style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[styles.content, { minHeight: area.height }]} onContentSizeChange={(_, h) => setContentH(h)}>
        {/* The room the bookcase stands in: the same wall and floor as the podium room, drawn the
            same size and at the same height on screen, so the walls join up as you turn. The bookcase
            stands on the floor a little in front of the wall, so the skirting board meets the floor
            behind it and floorboards show beside its feet. It scrolls with the bookcase. */}
        {caseBottom > 0 && contentH > 0 && area.width > 0 && screenH > 0 && (() => {
          const roomH = Math.max(contentH, area.height);
          const left = area.width / 2 - width / 2;
          const shadowTop = caseTop + (wallLine - caseTop) * 0.3; // below any arched or carved top
          return (
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: area.width, height: roomH }}>
              {/* more floor, should the shelves scroll past the bottom of the screen */}
              <View style={{ position: 'absolute', left: 0, right: 0, top: wallLine, height: roomH - wallLine, backgroundColor: palette.floor }} />
              <View style={{ position: 'absolute', left: 0, top: -area.y, width: area.width, height: screenH, transform: [{ scale: WALL_SCALE }] }}>
                <Backdrop design={design} width={area.width} height={screenH} floorY={backdropFloorY(screenH)} bare />
              </View>
              <Svg width={area.width} height={caseBottom + 30} style={StyleSheet.absoluteFill}>
                <Defs>
                  <RadialGradient id="caseShadow" cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor="#000" stopOpacity={0.55} />
                    <Stop offset="0.7" stopColor="#000" stopOpacity={0.2} />
                    <Stop offset="1" stopColor="#000" stopOpacity={0} />
                  </RadialGradient>
                  <LinearGradient id="wallShadow" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#000" stopOpacity={0} />
                    <Stop offset="1" stopColor="#000" stopOpacity={0.09} />
                  </LinearGradient>
                  <LinearGradient id="floorShadow" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#000" stopOpacity={0.45} />
                    <Stop offset="1" stopColor="#000" stopOpacity={0.15} />
                  </LinearGradient>
                </Defs>
                {/* the bookcase's shadow on the wall behind it, softest at the edges */}
                {[18, 11, 5].map((spread) => (
                  <Rect key={spread} x={left - spread} y={shadowTop} width={width + spread * 2} height={wallLine - shadowTop} rx={spread} fill="url(#wallShadow)" />
                ))}
                {/* the floor in its shade, between the wall and its feet */}
                <Path d={`M${left - 6} ${wallLine} L${left + width + 6} ${wallLine} L${left + width + 2} ${caseBottom} L${left - 2} ${caseBottom} Z`} fill="url(#floorShadow)" />
                {/* where it rests on the floor */}
                <Ellipse cx={area.width / 2} cy={caseBottom} rx={width / 2 + 22} ry={12} fill="url(#caseShadow)" />
                <Rect x={left + 2} y={caseBottom - 3} width={width - 4} height={5} rx={2.5} fill="#000" opacity={0.45} />
              </Svg>
              <Atmosphere backdrop={design.backdrop} width={area.width} height={wallLine} floorY={wallLine} wall />
            </View>
          );
        })()}
        <View style={styles.titleRow}>
          <View style={[styles.plaque, { backgroundColor: shade(palette.wallTrim, -0.1), borderColor: '#d8aa36' }]}>
            <Text style={[styles.plaqueText, { color: palette.ink }]}>{label}</Text>
            <Text style={[styles.plaqueCount, { color: palette.ink }]}>
              {onShelf.length} {onShelf.length === 1 ? 'book' : 'books'}
              {fills.length > 1 ? `  ·  shelves ${fill + 1} of ${fills.length}` : ''}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setDecorating((v) => !v);
              setSelected(null);
            }}
            style={[styles.decorate, { borderColor: palette.ink }]}
            accessibilityRole="button">
            <Icon name={decorating ? 'check' : 'flower-tulip-outline'} size={16} color={palette.ink} />
            <Text style={{ color: palette.ink, fontWeight: '600' }}>{decorating ? 'Done' : 'Decorate'}</Text>
          </Pressable>
        </View>

        {/* The bookcase's feet always rest at the same spot on the floor, however tall it is. */}
        <View style={[styles.caseSlot, room > 0 && { height: room }]} onLayout={(e) => {
          setCaseTop(e.nativeEvent.layout.y);
          setCaseBottom(e.nativeEvent.layout.y + e.nativeEvent.layout.height);
        }}>
        <View style={styles.caseRow}>
          <View style={styles.case} onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
          <Bookcase
            shelf={shelf}
            books={onShelf}
            design={design}
            rowHeight={rowHeight}
            rows={shelfCount}
            fill={fill}
            onBookPress={decorating ? undefined : (b) => router.push({ pathname: '/book/[id]', params: { id: b.id } })}
            selectedKnickknack={selected}
            onKnickknackPress={decorating ? (k) => setSelected(k.id === selected ? null : k.id) : undefined}
          />
          </View>
          {fills.length > 1 && (
            <>
              <Arrow dir={-1} disabled={fill === 0} onPress={() => { setPicked(fill - 1); setSelected(null); }} bg={shade(palette.wallTrim, -0.2)} color={palette.ink} />
              <Arrow dir={1} disabled={fill === last} onPress={() => { setPicked(fill + 1); setSelected(null); }} bg={shade(palette.wallTrim, -0.2)} color={palette.ink} />
            </>
          )}
        </View>
        </View>

        {onShelf.length === 0 && !decorating && (
          <Text style={[styles.empty, { color: palette.ink }]}>
            {shelf === 'tbr'
              ? 'Nothing on your TBR yet. Tap the star to discover books, or the book-plus icon to add one.'
              : `No books here yet. Books marked “${label}” will be shelved here.`}
          </Text>
        )}
      </ScrollView>
      </Depth>

      <FilmGrain />

      {/* The scroll lists exactly the books on this bookcase. */}
      {!decorating && area.width > 0 && <BookScroll books={onShelf} title={label} design={design} width={area.width} height={area.height} />}
      </View>

      {decorating && (
        <View style={[styles.tray, { backgroundColor: shade(palette.paper, -0.03), borderTopColor: palette.wallTrim }]}>
          {chosen ? (
            <View style={styles.ctlRow}>
              <Text style={{ color: palette.paperInk, fontWeight: '700', marginRight: 6 }}>{KNICKKNACKS[chosen.kind].name}</Text>
              <Ctl bg={palette.paper} color={palette.paperInk} icon="arrow-left" label="Move left" onPress={() => move(-1, 0)} />
              <Ctl bg={palette.paper} color={palette.paperInk} icon="arrow-right" label="Move right" onPress={() => move(1, 0)} />
              <Ctl bg={palette.paper} color={palette.paperInk} icon="arrow-up" label="Move up a shelf" onPress={() => move(0, -1)} />
              <Ctl bg={palette.paper} color={palette.paperInk} icon="arrow-down" label="Move down a shelf" onPress={() => move(0, 1)} />
              <Ctl bg={palette.paper} color={palette.paperInk} icon="trash-can-outline" label="Remove" onPress={remove} />
            </View>
          ) : (
            <Text style={{ color: palette.paperInk, opacity: 0.7, marginBottom: 6 }}>Tap a decoration on the shelves to move it, or add one:</Text>
          )}
          <ScrollView horizontal contentContainerStyle={styles.tabs} showsHorizontalScrollIndicator={false}>
            {(Object.keys(KNICKKNACK_GROUPS) as KnickknackGroup[]).map((g) => {
              const on = g === group;
              return (
                <Pressable key={g} onPress={() => setGroup(g)} style={[styles.tab, { borderColor: on ? palette.accent : palette.wallTrim, backgroundColor: on ? palette.accent : 'transparent' }]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: on ? '#fff' : palette.paperInk }}>{KNICKKNACK_GROUPS[g]}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <ScrollView horizontal contentContainerStyle={styles.kinds} showsHorizontalScrollIndicator={false}>
            {(Object.keys(KNICKKNACKS) as KnickknackKind[]).filter((kind) => KNICKKNACKS[kind].group === group).map((kind) => (
              <Pressable key={kind} onPress={() => add(kind)} style={[styles.kind, { borderColor: palette.wallTrim, backgroundColor: shelfBack }]} accessibilityLabel={`Add ${KNICKKNACKS[kind].name}`}>
                <View style={styles.kindArt}>
                  <KnickknackArt kind={kind} scale={0.7} accent={palette.accent} />
                </View>
                <Text style={{ fontSize: 11, color: '#f3e9d6' }} numberOfLines={1}>{KNICKKNACKS[kind].name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 8, paddingHorizontal: 4, alignItems: 'center' },
  titleRow: { width: '100%', maxWidth: MAX_WIDTH, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  plaque: { borderWidth: 2, borderRadius: 6, paddingHorizontal: 14, paddingVertical: 6 },
  plaqueText: { fontFamily: serif, fontSize: 22, fontWeight: '700' },
  plaqueCount: { fontSize: 12, opacity: 0.75 },
  decorate: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  caseSlot: { width: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  caseRow: { width: '100%', maxWidth: MAX_WIDTH + GUTTER * 2, paddingHorizontal: GUTTER, justifyContent: 'center' },
  case: { width: '100%' },
  arrow: { position: 'absolute', width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#d8aa36' },
  empty: { marginTop: 18, textAlign: 'center', opacity: 0.8, maxWidth: 420 },
  tray: { borderTopWidth: 2, padding: 10 },
  ctlRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, flexWrap: 'wrap' },
  ctl: { padding: 8, borderRadius: 8 },
  kinds: { gap: 8 },
  kind: { alignItems: 'center', borderWidth: 1, borderRadius: 8, padding: 6, minWidth: 64 },
  kindArt: { height: 56, justifyContent: 'flex-end' },
  tabs: { gap: 6, marginBottom: 8 },
  tab: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4 },
});
