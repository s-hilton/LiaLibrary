import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';

import { Icon, type IconName } from '@/components/ui';
import { notify } from '@/lib/confirm';
import { bookcaseLook, type BookSort, KNICKKNACK_GROUPS, KNICKKNACKS, PALETTES, shade, type Knickknack, type KnickknackGroup, type KnickknackKind } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useDecoratingTray } from '@/lib/decoratingNow';
import { useKeptScroll } from '@/lib/useKeptScroll';
import { usePinchSteps } from '@/lib/usePinchSteps';
import { useLibrary } from '@/lib/library';
import { useDecorUndo } from '@/lib/useDecorUndo';
import { useTourTarget } from '@/lib/tour';
import { arrangeBooks, shelfLabel } from '@/lib/queries';
import type { ShelfKey } from '@/lib/types';
import type { Visit } from '@/lib/visit';

import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Atmosphere } from './Atmosphere';
import { Backdrop } from './Backdrop';
import { ArrangeSheet } from './ArrangeSheet';
import { Bookcase, bookcaseShelves, placesOf, decorationRoom, fitBookcase, geometry, shelfIndexOf, shelfPosition } from './Bookcase';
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

/**
 * Whether a layout is of the screen on show. On the web, a screen covered by another (a book's page)
 * is hidden and measures 0 wide; taking that as its size would take the bookcase apart and build it
 * again on the way back, scrolled to the top and with its book list rolled up.
 */
const shown = (e: LayoutChangeEvent) => e.nativeEvent.layout.width > 0;

const newId = () => Math.random().toString(36).slice(2, 10);

const ROW_HEIGHT = 100; // until the space is measured
const SHELVES = 5;
const PHONE_WIDTH = 600; // narrower than this is a phone
const SHORT_SCREEN = 600; // below the top bar, a space shorter than this (a phone on its side, a Duo or Fold opened wide) is laid out like a phone
const READABLE_ROW = 110; // the shortest a shelf gets on any screen before the bookcase grows taller or shows a shelf fewer, so covers are easy to make out
const FEWEST_SHELVES = 2;
// Pinching (or the zoom buttons) shows anywhere from ZOOM_MIN to ZOOM_MAX shelves in the frame, with
// as many books on each as fit at that size. Zoomed in, the shelves may grow past the usual tallest.
const ZOOM_MIN = 2;
const ZOOM_MAX = 6;
const ZOOM_MIN_ROW = 44;
const ZOOM_MAX_ROW = 360;
const zoomKey = (shelf: ShelfKey) => `bookcase-zoom:${shelf}`;
/** Each bookcase's zoom, kept while the app is open (and saved, for next time). */
const keptZoom = new Map<string, number>();
const FOOT_ROOM = 84; // when the bookcase stands forward, room under it for the book-list scroll in the corner
const MAX_WIDTH = 1100; // how wide a bookcase grows on a big screen
const MIN_ROW = 70; // the shortest a shelf gets before a tall bookcase stands further forward instead
const SINK = 34; // how far in front of the wall the bookcase stands: floor showing beside its feet
const GUTTER = 6; // a little wall showing beside the bookcase
const PLATE_OVERLAP = 14; // on a phone, how far the name plate comes down over the bookcase's top

/** One of your bookcases, or with `visit`, one of a friend's, to look at but not change. */
export function BookcaseScreen({ shelf, visit }: { shelf: ShelfKey; visit?: Visit }) {
  const own = useLibrary();
  const { updateDesign } = own;
  // Visiting a friend: their books in their design, to look at but not change.
  const books = visit ? visit.books : own.books;
  const design = visit ? visit.design : own.design;
  const library = visit ? visit.library : own.library;
  /** Names this bookcase's zoom and scroll, so a friend's are kept apart from yours. */
  const keyFor = visit ? `visit:${visit.id}:${shelf}` : shelf;
  const params = useLocalSearchParams<{ decorate?: string }>();
  const [decoratingOwn, setDecorating] = useState(!!params.decorate && !visit);
  const decorating = decoratingOwn && !visit;
  // The walkthrough points at the bookcase and its buttons (lib/tour.tsx); not at a friend's.
  const caseRef = useTourTarget('bookcase', !visit);
  const arrangeRef = useTourTarget('arrange', !visit);
  const decorateRef = useTourTarget('decorate-case', !visit);
  // "Decorate this bookcase" from Customize passes a fresh ?decorate= value each time.
  const [seenDecorate, setSeenDecorate] = useState(params.decorate);
  if (params.decorate !== seenDecorate) {
    setSeenDecorate(params.decorate);
    if (params.decorate && !visit) setDecorating(true);
  }
  const [selected, setSelected] = useState<string | null>(null);
  const [group, setGroup] = useState<KnickknackGroup>('classics');
  const [width, setWidth] = useState(0);
  const [screenH, setScreenH] = useState(0); // the whole screen, top bar included
  const [area, setArea] = useState({ y: 0, width: 0, height: 0 }); // below the top bar
  const [fullHeight, setFullHeight] = useState(0); // that space at its tallest, before the decorating tray takes some
  const [caseTop, setCaseTop] = useState(0); // where the bookcase starts, below its plaque
  const [caseBottom, setCaseBottom] = useState(0); // where the bookcase meets the floor, in the scroll content
  const [contentH, setContentH] = useState(0);
  const palette = PALETTES[design.palette];
  // The little filter button: how the books are ordered, or free move, where you drag them about.
  const order = design.bookOrder[shelf];
  const sort: BookSort = order?.sort ?? 'added';
  const onShelf = arrangeBooks(books, shelf, sort);
  const [arranging, setArranging] = useState(false);
  const [movingBooks, setMovingBooks] = useState(false);
  const moving = movingBooks && sort === 'free' && !visit;
  const label = shelfLabel(shelf, library);
  const shelfBack = bookcaseLook(design, shelf).back;

  // The frame shows five shelves, sized so the bookcase reaches from under its plaque down to the
  // floor; the shelves inside scroll up and down past them, as many as the books need. The floor
  // meets the wall at the same height on screen as in the podium room, so turning from one to the
  // other the floor runs on level; the bookcase stands a little in front of that line.
  const wallLine = screenH ? floorOnScreen(screenH) - area.y : 0; // in the scroll content, before scrolling
  const caseFloor = wallLine + SINK;
  // A tall bookcase (an arched or gothic top) that won't fit above that spot with shelves of a
  // usable height stands further forward on the floor instead, so it never rides up over its plaque.
  // Covers are only as big as the shelves are tall, and nobody should have to squint at them, on any
  // screen: a phone, a tablet, or a Duo or Fold opened out wide but not tall. So where five shelves
  // would come out shorter than READABLE_ROW, the bookcase first stands further forward, reaching down
  // to just above the book-list scroll so it's as tall as the screen allows, and then shows a shelf
  // or more fewer (the rest scroll past) until the shelves are tall enough.
  const phone = area.width > 0 && (area.width < PHONE_WIDTH || (fullHeight > 0 && fullHeight < SHORT_SCREEN));
  const tallFloor = fullHeight ? Math.max(caseFloor, fullHeight - FOOT_ROOM) : caseFloor;
  const fitWith = (n: number, floorAt: number, minRow = MIN_ROW, maxRow?: number) => {
    const shortest = geometry(bookcaseLook(design, shelf).style, width, n, minRow).height;
    const room = Math.max(floorAt - caseTop, shortest);
    return { room, ...fitBookcase(shelf, design, width, room, n, minRow, maxRow) };
  };
  // Zoomed by a pinch: that many shelves, standing forward only if it needs to for readable covers.
  const [zoomRows, setZoomRows] = useState<number | null>(() => keptZoom.get(keyFor) ?? null);
  useEffect(() => {
    if (keptZoom.has(keyFor) || keyFor !== shelf) return; // a friend's bookcase's zoom isn't saved
    AsyncStorage.getItem(zoomKey(shelf))
      .then((v) => {
        const n = Number(v);
        if (n >= ZOOM_MIN && n <= ZOOM_MAX) {
          keptZoom.set(shelf, n);
          setZoomRows(n);
        }
      })
      .catch(() => {});
  }, [shelf, keyFor]);
  const best = (() => {
    if (!width || !caseTop) return null;
    if (zoomRows != null) {
      const standing = fitWith(zoomRows, caseFloor, ZOOM_MIN_ROW, ZOOM_MAX_ROW);
      return !phone && standing.rowHeight >= READABLE_ROW ? standing : fitWith(zoomRows, tallFloor, ZOOM_MIN_ROW, ZOOM_MAX_ROW);
    }
    if (!phone) {
      const standing = fitWith(SHELVES, caseFloor);
      if (standing.rowHeight >= READABLE_ROW) return standing;
    }
    for (let n = SHELVES; n > FEWEST_SHELVES; n--) {
      const f = fitWith(n, tallFloor);
      if (f.rowHeight >= READABLE_ROW) return f;
    }
    return fitWith(FEWEST_SHELVES, tallFloor);
  })();
  const room = best?.room ?? 0;
  const fit = best && room > 0 ? best : { rows: SHELVES, rowHeight: ROW_HEIGHT };
  const shelfCount = fit.rows;
  const rowHeight = fit.rowHeight;
  /** Pinch out (1) for fewer, bigger shelves; pinch in (-1) for more, smaller ones. */
  const zoom = useCallback(
    (dir: 1 | -1) => {
      if (decorating) return;
      const next = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, shelfCount - dir));
      if (next === shelfCount) return;
      keptZoom.set(keyFor, next);
      setZoomRows(next);
      if (keyFor === shelf) AsyncStorage.setItem(zoomKey(shelf), String(next)).catch(() => {});
    },
    [decorating, shelfCount, shelf, keyFor]
  );
  const { attach: pinchArea, handlers: pinchHandlers } = usePinchSteps(zoom);
  const shelves = width ? bookcaseShelves(shelf, onShelf, design, width, rowHeight, shelfCount) : [];
  const { ref: pageRef, onScroll: onPageScroll, onContentSizeChange: onPageSize } = useKeptScroll<ScrollViewInstance>(`bookcase:${keyFor}`);
  const saveOrder = (next: { sort: BookSort; places?: Record<string, { s: number; i: number }> }) =>
    updateDesign((d) => ({ ...d, bookOrder: { ...d.bookOrder, [shelf]: { ...d.bookOrder[shelf], ...next } } })).catch((e) => notify('Couldn’t arrange the books', (e as Error).message));
  const chooseSort = (next: BookSort) => {
    setArranging(false);
    if (next !== 'free') {
      setMovingBooks(false);
      if (next !== sort) saveOrder({ sort: next }); // free-move places are kept, for going back to them
      return;
    }
    // Free move starts from the books where they stand now (or where you last left them), then you drag.
    if (sort !== 'free') saveOrder({ sort: 'free', places: order?.places && Object.keys(order.places).length ? order.places : placesOf(shelves) });
    if (decorating) {
      decor.finish();
      setDecorating(false);
      setSelected(null);
    }
    setMovingBooks(true);
  };
  const [topShelf, setTopShelf] = useState(0); // the shelf at the top of the frame, as the shelves scroll
  const chosen = design.knickknacks.find((k) => k.id === selected) ?? null;

  const decor = useDecorUndo(design, updateDesign, ['knickknacks']);
  useDecoratingTray(decorating);
  const save = (change: (all: Knickknack[]) => Knickknack[]) =>
    decor.save((d) => ({ ...d, knickknacks: change(d.knickknacks) })).catch((e) => notify('Couldn’t save the decorations', (e as Error).message));
  const undo = () => {
    setSelected(null);
    decor.undo().catch((e) => notify('Couldn’t undo', (e as Error).message));
  };

  /** A decoration's stored position for shelf `index`, counting down from the top. */
  const at = (index: number) => shelfPosition(index);
  /** The shelf a decoration is drawn on: one that didn't fit on its own shelf is drawn on the next one down. */
  const drawnShelf = (k: Knickknack) => {
    const i = shelves.findIndex((items) => items.some((it) => it.type === 'knick' && it.k.id === k.id));
    return i >= 0 ? i : shelfIndexOf(k);
  };
  const decorRoom = width ? decorationRoom(shelf, design, width, rowHeight, shelfCount) : null;
  /** Whether a decoration of `kind` fits on shelf `index` beside the ones already there (leaving out `except`). */
  const fitsOn = (index: number, kind: KnickknackKind, except?: string) => {
    if (!decorRoom) return true;
    const used = (shelves[index] ?? []).reduce((sum, it) => sum + (it.type === 'knick' && it.k.id !== except ? it.width : 0), 0);
    return used + decorRoom.widthOf(kind) <= decorRoom.shelfWidth;
  };
  /** The nearest shelf from `from` going `step` (1 down, -1 up) with room; past the last shelf there's always an empty one. */
  const shelfWithRoom = (from: number, step: 1 | -1, kind: KnickknackKind, except?: string) => {
    for (let i = from; i >= 0 && i < shelves.length; i += step) if (fitsOn(i, kind, except)) return i;
    return step === 1 ? Math.max(from, shelves.length) : null;
  };

  const add = (kind: KnickknackKind) => {
    // On the shelf at the top of the frame, so it appears where you're looking; if that one is full of
    // decorations, on the next shelf down with room (the shelves scroll to it).
    const index = shelfWithRoom(Math.min(topShelf, Math.max(0, shelves.length - 1)), 1, kind)!;
    const k: Knickknack = { id: newId(), kind, shelf, ...at(index), slot: shelves[index]?.length ?? 0 };
    save((all) => [...all, k]);
    setSelected(k.id);
  };

  const move = (dx: number, dy: number) => {
    if (!chosen) return;
    const index = drawnShelf(chosen);
    const rowItems = shelves[index] ?? [];
    const current = Math.max(0, rowItems.findIndex((it) => it.type === 'knick' && it.k.id === chosen.id));
    // Pin every decoration on this shelf to where it is drawn now, so positions stay unambiguous.
    const drawnAt = new Map<string, number>();
    rowItems.forEach((it, i) => it.type === 'knick' && drawnAt.set(it.k.id, i));
    const pin = (k: Knickknack) => (drawnAt.has(k.id) ? { ...k, slot: drawnAt.get(k.id)! } : k);

    if (dy === 0) {
      const target = Math.max(0, Math.min(rowItems.length - 1, current + dx));
      if (target === current) return;
      const neighbour = rowItems[target];
      save((all) =>
        all.map((k) => {
          if (k.id === chosen.id) return { ...k, ...at(index), slot: target };
          if (neighbour.type === 'knick' && k.id === neighbour.k.id) return { ...k, slot: current };
          return pin(k);
        })
      );
    } else {
      // Skip shelves already full of decorations, so it never runs off the edge of one.
      const to = shelfWithRoom(index + dy, dy > 0 ? 1 : -1, chosen.kind, chosen.id);
      if (to == null) {
        notify('No room above', 'The shelves above are full of decorations. Move or remove one to make room.');
        return;
      }
      if (to === index) return;
      save((all) => all.map((k) => (k.id === chosen.id ? { ...k, ...at(to), slot: current } : pin(k))));
    }
  };

  const remove = () => {
    if (!chosen) return;
    save((all) => all.filter((k) => k.id !== chosen.id));
    setSelected(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.wall }} onLayout={(e) => shown(e) && setScreenH(e.nativeEvent.layout.height)}>
      {/* The wall carries on up behind the top bar, as it does in the podium room. */}
      {screenH > 0 && area.width > 0 && area.y > 0 && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: area.width, height: area.y, overflow: 'hidden' }}>
          <View style={{ width: area.width, height: screenH, transform: [{ scale: WALL_SCALE }] }}>
            <Backdrop design={design} width={area.width} height={screenH} floorY={backdropFloorY(screenH)} bare />
          </View>
        </View>
      )}
      {visit ? visit.topBar : <TopBar />}
      <View ref={pinchArea} {...pinchHandlers} style={{ flex: 1 }} onLayout={(e) => {
        if (!shown(e)) return;
        const { y, width: w, height: h } = e.nativeEvent.layout;
        setArea({ y, width: w, height: h });
        setFullHeight((was) => (w !== area.width ? h : Math.max(was, h)));
      }}>
      <Depth style={{ flex: 1 }}>
      <ScrollView
        ref={pageRef}
        onScroll={onPageScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[styles.content, { minHeight: area.height }]}
        onContentSizeChange={(_, h) => {
          setContentH(h);
          onPageSize();
        }}>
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
        {/* On a phone the name is a slim plate fixed to the top of the bookcase, so the bookcase can
            have the room a separate row would take and stand as tall as the screen allows. */}
        <View style={[styles.titleRow, phone && styles.titleRowPhone]}>
          <View style={[styles.plaque, phone && styles.plaquePhone, { backgroundColor: shade(palette.wallTrim, -0.1), borderColor: '#d8aa36' }]}>
            {phone ? (
              <Text style={[styles.plaqueText, styles.plaqueTextPhone, { color: palette.ink }]} numberOfLines={1}>
                {label}
                <Text style={[styles.plaqueCount, { color: palette.ink }]}>  ·  {moving ? 'drag to move' : `${onShelf.length} ${onShelf.length === 1 ? 'book' : 'books'}`}</Text>
              </Text>
            ) : (
              <>
                <Text style={[styles.plaqueText, { color: palette.ink }]}>{label}</Text>
                <Text style={[styles.plaqueCount, { color: palette.ink }]}>
                  {onShelf.length} {onShelf.length === 1 ? 'book' : 'books'}
                  {moving ? '  ·  drag a book to any shelf' : shelves.length > shelfCount ? `  ·  scroll the shelves for more` : ''}
                </Text>
              </>
            )}
          </View>
          {/* A tiny filter button: put the books in order, or move them about freely. */}
          {phone && !decorating && !moving && !visit && (
            <Pressable ref={arrangeRef} onPress={() => setArranging(true)} style={[styles.decorate, styles.filterPhone, { borderColor: palette.ink, backgroundColor: shade(palette.wallTrim, -0.1) }]} accessibilityRole="button" accessibilityLabel="Arrange books">
              <Icon name="filter-variant" size={16} color={palette.ink} />
            </Pressable>
          )}
          {/* On a phone you pinch to zoom; a bigger screen (maybe with a mouse) has buttons too. */}
          {!phone && !decorating && (
            <View style={styles.zoomButtons}>
              {!moving && !visit && (
                <Pressable ref={arrangeRef} onPress={() => setArranging(true)} style={[styles.zoomButton, { borderColor: palette.ink }]} accessibilityRole="button" accessibilityLabel="Arrange books">
                  <Icon name="filter-variant" size={18} color={palette.ink} />
                </Pressable>
              )}
              <Pressable onPress={() => zoom(-1)} disabled={shelfCount >= ZOOM_MAX} style={[styles.zoomButton, { borderColor: palette.ink }, shelfCount >= ZOOM_MAX && styles.zoomOff]} accessibilityRole="button" accessibilityLabel="Zoom out: more shelves, smaller books">
                <Icon name="magnify-minus-outline" size={18} color={palette.ink} />
              </Pressable>
              <Pressable onPress={() => zoom(1)} disabled={shelfCount <= ZOOM_MIN} style={[styles.zoomButton, { borderColor: palette.ink }, shelfCount <= ZOOM_MIN && styles.zoomOff]} accessibilityRole="button" accessibilityLabel="Zoom in: fewer shelves, bigger books">
                <Icon name="magnify-plus-outline" size={18} color={palette.ink} />
              </Pressable>
            </View>
          )}
          {visit ? null : moving ? (
            <Pressable
              onPress={() => setMovingBooks(false)}
              style={[styles.decorate, phone && styles.decoratePhone, { borderColor: palette.ink, backgroundColor: phone ? shade(palette.wallTrim, -0.1) : undefined }]}
              accessibilityRole="button"
              accessibilityLabel="Done moving books">
              <Icon name="check" size={16} color={palette.ink} />
              <Text style={{ color: palette.ink, fontWeight: '600' }}>Done</Text>
            </Pressable>
          ) : (
          <Pressable
            ref={decorateRef}
            onPress={() => {
              if (decorating) decor.finish();
              setDecorating(!decorating);
              setSelected(null);
            }}
            style={[styles.decorate, phone && styles.decoratePhone, { borderColor: palette.ink, backgroundColor: phone ? shade(palette.wallTrim, -0.1) : undefined }]}
            accessibilityRole="button"
            accessibilityLabel={decorating ? 'Done decorating' : 'Decorate'}>
            <Icon name={decorating ? 'check' : 'flower-tulip-outline'} size={16} color={palette.ink} />
            {(!phone || decorating) && <Text style={{ color: palette.ink, fontWeight: '600' }}>{decorating ? 'Done' : 'Decorate'}</Text>}
          </Pressable>
          )}
        </View>

        {/* The bookcase's feet always rest at the same spot on the floor, however tall it is. */}
        <View style={[styles.caseSlot, room > 0 && { height: room }]} onLayout={(e) => {
          if (!shown(e)) return;
          setCaseTop(e.nativeEvent.layout.y);
          setCaseBottom(e.nativeEvent.layout.y + e.nativeEvent.layout.height);
        }}>
        <View style={styles.caseRow}>
          <View ref={caseRef} style={styles.case} onLayout={(e) => shown(e) && setWidth(Math.floor(e.nativeEvent.layout.width))}>
          <Bookcase
            shelf={shelf}
            books={onShelf}
            design={design}
            rowHeight={rowHeight}
            rows={shelfCount}
            keepScroll={`shelves:${keyFor}`}
            onTopShelfChange={setTopShelf}
            revealShelf={chosen ? drawnShelf(chosen) : null}
            moving={moving}
            onPlaces={(places) => saveOrder({ sort: 'free', places })}
            onBookPress={decorating || moving ? undefined : (b) => (visit ? visit.onBookPress(b, true) : router.push({ pathname: '/book/[id]', params: { id: b.id, from: 'shelf' } }))}
            selectedKnickknack={selected}
            onKnickknackPress={decorating ? (k) => setSelected(k.id === selected ? null : k.id) : undefined}
          />
          </View>
        </View>
        </View>

        {onShelf.length === 0 && !decorating && (
          <Text style={[styles.empty, { color: palette.ink }]}>
            {visit
              ? 'No books on this bookcase yet.'
              : shelf === 'tbr'
              ? 'Nothing on your TBR yet. Tap the star to discover books, or the book-plus icon to add one.'
              : `No books here yet. Books marked “${label}” will be shelved here.`}
          </Text>
        )}
      </ScrollView>
      </Depth>

      <FilmGrain />

      {/* The scroll lists exactly the books on this bookcase. */}
      {!decorating && area.width > 0 && <BookScroll books={onShelf} title={label} keepAs={visit ? keyFor : undefined} design={design} width={area.width} height={area.height} onBookPress={visit?.onBookPress} />}
      </View>

      <ArrangeSheet open={arranging} sort={sort} palette={palette} onChoose={chooseSort} onMoveBooks={() => chooseSort('free')} onClose={() => setArranging(false)} />

      {decorating && (
        <View style={[styles.tray, { backgroundColor: shade(palette.paper, -0.03), borderTopColor: palette.wallTrim }]}>
          <View style={styles.trayHead}>
            <View style={{ flex: 1 }}>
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
            </View>
            <Pressable
              onPress={undo}
              disabled={!decor.canUndo}
              style={[styles.undo, { borderColor: palette.wallTrim }, !decor.canUndo && { opacity: 0.4 }]}
              accessibilityRole="button"
              accessibilityLabel="Undo"
              accessibilityState={{ disabled: !decor.canUndo }}>
              <Icon name="undo" size={16} color={palette.paperInk} />
              <Text style={{ color: palette.paperInk, fontWeight: '600', fontSize: 13 }}>Undo</Text>
            </Pressable>
          </View>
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
  // On a phone: one slim line, centred, overlapping the bookcase's top rail like a nameplate.
  titleRowPhone: { justifyContent: 'center', marginBottom: -PLATE_OVERLAP, zIndex: 2, minHeight: 32 },
  plaquePhone: { paddingHorizontal: 12, paddingVertical: 3, maxWidth: '70%' },
  plaqueTextPhone: { fontSize: 17 },
  filterPhone: { position: 'absolute', left: GUTTER, paddingHorizontal: 8 },
  decoratePhone: { position: 'absolute', right: GUTTER, paddingHorizontal: 8 },
  zoomButtons: { flexDirection: 'row', gap: 6, marginLeft: 'auto', marginRight: 8 },
  zoomButton: { borderWidth: 1, borderRadius: 16, padding: 6 },
  zoomOff: { opacity: 0.35 },
  decorate: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  caseSlot: { width: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  caseRow: { width: '100%', maxWidth: MAX_WIDTH + GUTTER * 2, paddingHorizontal: GUTTER, justifyContent: 'center' },
  case: { width: '100%' },
  empty: { marginTop: 18, textAlign: 'center', opacity: 0.8, maxWidth: 420 },
  tray: { borderTopWidth: 2, padding: 10 },
  trayHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 8 },
  ctlRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, flexWrap: 'wrap' },
  ctl: { padding: 8, borderRadius: 8 },
  kinds: { gap: 8 },
  kind: { alignItems: 'center', borderWidth: 1, borderRadius: 8, padding: 6, minWidth: 64 },
  kindArt: { height: 56, justifyContent: 'flex-end' },
  tabs: { gap: 6, marginBottom: 8 },
  tab: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4 },
});
