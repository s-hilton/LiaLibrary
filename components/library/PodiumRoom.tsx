import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { Atmosphere, Glow, hearthFire } from '@/components/library/Atmosphere';
import { Backdrop } from '@/components/library/Backdrop';
import { Depth } from '@/components/library/Depth';
import { FilmGrain } from '@/components/library/materials';
import { RoomDecorTray, RoomItemsLayer } from '@/components/library/RoomDecor';
import { RoomLife } from '@/components/library/RoomLife';
import { PodiumStage } from '@/components/library/PodiumStage';
import { FriendLetters } from '@/components/library/FriendLetters';
import { ReleaseBubbles } from '@/components/library/ReleaseBubbles';
import { backdropFloorY, floorOnScreen as wallLineOnScreen, roomWidth, WALL_SCALE } from '@/components/library/roomFrame';
import { TopBar } from '@/components/library/TopBar';
import { notify } from '@/lib/confirm';
import { PALETTES, shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { Icon } from '@/components/ui';
import { useDecoratingTray } from '@/lib/decoratingNow';
import { useFriends } from '@/lib/friends';
import { useLibrary } from '@/lib/library';
import { justReleased, useToday } from '@/lib/releases';
import { useTopRoom } from '@/lib/safeArea';
import { useTourTarget } from '@/lib/tour';
import { useDecorUndo } from '@/lib/useDecorUndo';
import { currentStreak } from '@/lib/streak';
import { readingNow, type Visit } from '@/lib/visit';

/**
 * The reading room: the podium is the focal point against a themed backdrop. The room has a fixed
 * shape (see ROOM_ASPECT), so decorations keep their places however wide the window is. When the
 * window is narrower than the room (a phone, a shrunk browser tab) it shows the middle of the room,
 * and you swipe or scroll sideways to see the rest. The top bar and Decorate button stay put.
 *
 * With `visit`, it's a friend's podium room instead, to look round: nothing in it can be changed,
 * and their letters and release bubbles are theirs alone.
 */
export function PodiumRoom({ visit }: { visit?: Visit }) {
  const own = useLibrary();
  const { updateDesign, updateBook } = own;
  const library = visit ? visit.library : own.library;
  const design = visit ? visit.design : own.design;
  const books = visit ? visit.books : own.books;
  const readingBooks = useMemo(() => (visit ? readingNow(visit.books) : own.readingBooks), [visit, own.readingBooks]);
  // A visitor can bring one of the floating books down onto the podium to look at; it isn't saved.
  const [visitSettled, setVisitSettled] = useState<string | null>(null);
  const settledId = visitSettled ?? library?.current_book_id;
  const currentBook = visit ? (readingBooks.length === 1 ? readingBooks[0] : readingBooks.find((b) => b.id === settledId) ?? null) : own.currentBook;
  const settleBook = visit ? async (id: string) => setVisitSettled(id) : own.settleBook;
  const today = useToday();
  // Friend requests are letters that float in the room until opened.
  const friends = useFriends();
  const { accept, remove } = friends;
  const letters = visit ? [] : friends.letters;
  // Books you were waiting for that have just come out float by in bubbles until popped (or for a week).
  const [popped, setPopped] = useState<Set<string>>(() => new Set());
  const newlyOut = visit ? [] : books.filter((b) => justReleased(b, today) && !popped.has(b.id));
  const popBubble = (id: string) => {
    setPopped((s) => new Set(s).add(id)); // gone at once; saved in the background
    updateBook(id, { release_popped: true }).catch(() => setPopped((s) => { const next = new Set(s); next.delete(id); return next; }));
  };
  const [size, setSize] = useState({ width: 0, height: 0 });
  const params = useLocalSearchParams<{ decorate?: string }>();
  const [decoratingOwn, setDecorating] = useState(!!params.decorate && !visit);
  const decorating = decoratingOwn && !visit;
  // The walkthrough points at the podium and the Decorate button (lib/tour.tsx); not in a friend's room.
  const stageRef = useTourTarget('podium', !visit);
  const decorateRef = useTourTarget('decorate-room', !visit && !decorating);
  // "Decorate the room" from Customize passes a fresh ?decorate= value each time.
  const [seenDecorate, setSeenDecorate] = useState(params.decorate);
  if (params.decorate !== seenDecorate) {
    setSeenDecorate(params.decorate);
    if (params.decorate && !visit) setDecorating(true);
  }
  const [selected, setSelected] = useState<string | null>(null);
  const [trayH, setTrayH] = useState(0);
  /** A decoration is being dragged: the room holds still meanwhile. */
  const [draggingItem, setDraggingItem] = useState(false);
  const topRoom = useTopRoom();
  // While decorating, the top bar steps aside and the room shrinks a little so all of it shows between
  // the tray and the top of the screen, with the top of the room well clear of the status bar, notch
  // and Dynamic Island, where things can't be picked up.
  const decorTop = decorating ? topRoom : 0;
  const zoom = decorating && trayH && size.height ? Math.max(0.5, (size.height - trayH - 8 - decorTop) / size.height) : 1;
  const featureShown = !design.roomHide.feature;
  // The backdrop is drawn a little larger than the screen, so its floor line on screen is a little lower.
  const floorOnScreen = size.height ? wallLineOnScreen(size.height) / size.height : 0.75;
  const decor = useDecorUndo(design, updateDesign, ['roomItems', 'roomHide', 'rug', 'curtains']);
  useDecoratingTray(decorating);
  const save = (change: Parameters<typeof updateDesign>[0]) => decor.save(change).catch((e) => notify('Couldn’t save the room', (e as Error).message));
  const undo = () => {
    setSelected(null);
    decor.undo().catch((e) => notify('Couldn’t undo', (e as Error).message));
  };
  // The room's own width, which sets where things in it go, and the stage: the room, or the whole
  // window when that's wider (the wall carries on to the sides). Both depend on height alone.
  const roomW = size.height ? roomWidth(size.height) : size.width;
  const stageW = Math.max(size.width, roomW);
  // What scrolls: the stage as it's drawn. While decorating it's shrunk, so the scrolling shrinks with
  // it and stops at the ends of the room rather than running on past them into bare wall.
  const contentW = Math.max(size.width, stageW * zoom);
  const scrolls = contentW > size.width + 1;
  const scroller = useRef<ScrollViewInstance>(null);
  const scrollX = useRef(0);
  const [topH, setTopH] = useState(0);
  /** Whether there's more room to the left or right, once you've scrolled; until then you're in the middle. */
  const [scrolledEdges, setEdges] = useState<{ left: boolean; right: boolean } | null>(null);
  const edges = scrolls ? (scrolledEdges ?? { left: true, right: true }) : { left: false, right: false };
  const centre = (contentW - size.width) / 2;
  // Start (and stay, as the window changes) looking at the middle of the room, where the podium is.
  useEffect(() => {
    scrollX.current = centre;
    if (scrolls) scroller.current?.scrollTo({ x: centre, animated: false });
  }, [centre, scrolls]);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollX.current = e.nativeEvent.contentOffset.x;
    const next = { left: scrollX.current > 8, right: scrollX.current < contentW - size.width - 8 };
    if (next.left !== scrolledEdges?.left || next.right !== scrolledEdges?.right) setEdges(next);
  };
  /** Scroll most of a screen's width to one side. */
  const look = (dir: -1 | 1) =>
    scroller.current?.scrollTo({ x: Math.max(0, Math.min(contentW - size.width, scrollX.current + dir * size.width * 0.6)), animated: true });
  const roomLeft = (stageW - roomW) / 2;
  /** Where a point on screen (scrolled into view) is in the room, as a fraction of its width. */
  const inRoom = (screenX: number) => (stageW / 2 + (scrollX.current + screenX - contentW / 2) / zoom - roomLeft) / roomW;
  /** The part of the room's width on screen, as fractions of it. */
  const visibleRange = () => ({ from: Math.max(0, inRoom(0)), to: Math.min(1, inRoom(size.width)) });

  const items = (
    <RoomItemsLayer
      design={design}
      width={roomW}
      height={size.height}
      decorating={decorating}
      zoom={zoom}
      selected={selected}
      onSelect={setSelected}
      onDragging={setDraggingItem}
      books={books}
      // Same as tapping a book on any of your bookcases (BookcaseScreen).
      onBookPress={(b) => (visit ? visit.onBookPress(b, true) : router.push({ pathname: '/book/[id]', params: { id: b.id, from: 'shelf' } }))}
      onMove={(moves) =>
        // One brought forward or sent back keeps its place among the others as it moves up or down.
        save((d) => ({ ...d, roomItems: d.roomItems.map((it) => { const m = moves.find((mv) => mv.id === it.id); return m ? { ...it, x: m.x, y: m.y, ...(it.z != null ? { z: it.z + (m.y - it.y) } : {}) } : it; }) }))
      }
    />
  );
  const placed = <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, bottom: 0, left: roomLeft, width: roomW }}>{items}</View>;
  const p = PALETTES[design.palette];
  const floorY = backdropFloorY(size.height);
  const below = size.height * 0.16; // podium base stands on the rug
  // Fit the podium (with an open book on it) under the plaque, caption and floating books.
  const fitsHeight = (size.height - below - 175 - 130 - 45) / 1.62;
  const podiumW = Math.max(120, Math.min(230, Math.max(150, size.width * 0.44), fitsHeight));

  return (
    <View style={{ flex: 1, backgroundColor: p.wall, overflow: 'hidden' }} onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      <ScrollView
        ref={scroller}
        horizontal
        // While a decoration is being dragged, a sideways drag moves it rather than the view.
        scrollEnabled={scrolls && !(decorating && draggingItem)}
        // and it doesn't bounce past the ends of the room while you're arranging it
        bounces={!decorating}
        overScrollMode={decorating ? 'never' : 'auto'}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={32}
        contentOffset={{ x: centre, y: 0 }}
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{ width: contentW, height: size.height }}>
      <View style={{ position: 'absolute', left: (contentW - stageW) / 2, top: 0, width: stageW, height: size.height, transformOrigin: '50% 0%', transform: [{ translateY: decorTop }, { scale: zoom }] }}>
      {/* The far wall: where you walk in from the door. */}
      {stageW > 0 && (
        <Depth fill scale={WALL_SCALE} enterZoom={0.3}>
          {/* the sky, snow and swaying trees are seen through the window, behind its frame and curtains */}
          <Backdrop design={design} width={stageW} height={size.height} floorY={floorY} live part="back" />
          <RoomLife design={design} width={stageW} height={size.height} floorY={floorY} />
          {featureShown && <Atmosphere backdrop={design.backdrop} width={stageW} height={size.height} floorY={floorY} outside />}
          <Backdrop design={design} width={stageW} height={size.height} floorY={floorY} live part="front" />
          {design.backdrop === 'hearth' && featureShown ? (
            <Glow {...hearthFire(stageW, size.height, floorY)} color="#ff9a3c" strength={0.6} flicker />
          ) : (
            <Glow x={stageW / 2} y={floorY - size.height * 0.14} r={Math.max(stageW, size.height) * 0.42} color="#ffe2a8" strength={0.16} />
          )}
          <Atmosphere backdrop={design.backdrop} width={stageW} height={size.height} floorY={floorY} wall={!featureShown} />
        </Depth>
      )}
      {/* Paintings, furniture and the rest, in front of the wall and behind the podium. */}
      {!decorating && stageW > 0 && (
        <Depth fill enterZoom={0.2}>
          {placed}
        </Depth>
      )}
      {/* The podium's shadow on the floor, so it stands in the room rather than floating over it. */}
      {stageW > 0 && (
        <Depth fill enterZoom={0.14}>
          <Svg width={stageW} height={size.height} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <RadialGradient id="podiumShadow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#000" stopOpacity={0.75} />
                <Stop offset="0.55" stopColor="#000" stopOpacity={0.4} />
                <Stop offset="1" stopColor="#000" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={stageW / 2} cy={size.height - below - 4} rx={podiumW * 0.7} ry={Math.max(10, podiumW * 0.08)} fill="url(#podiumShadow)" />
          </Svg>
        </Depth>
      )}
      {/* Room for the top bar, which floats over the room and doesn't scroll with it. */}
      <View style={{ height: topH }} />

      {/* The podium and its books, a little nearer than the wall. */}
      <Depth enterZoom={0.14} style={{ flex: 1 }}>
        <View style={[styles.plaque, { borderColor: '#d8aa36', backgroundColor: shade(p.wallTrim, -0.25) + 'e6' }]}>
          <Text style={[styles.name, { color: p.ink }]} numberOfLines={1}>{library?.name}</Text>
          <Text style={[styles.username, { color: p.ink }]}>@{library?.username}</Text>
        </View>

        {currentBook && (
          <Pressable onPress={() => (visit ? visit.onBookPress(currentBook) : router.push({ pathname: '/book/[id]', params: { id: currentBook.id } }))} style={styles.caption}>
            <Text style={styles.title} numberOfLines={1}>{currentBook.title}</Text>
            {!!currentBook.author && <Text style={styles.author} numberOfLines={1}>{currentBook.author}</Text>}
          </Pressable>
        )}

        <View ref={stageRef} style={[styles.stage, { paddingBottom: below }]}>
          <PodiumStage
            design={design}
            palette={p}
            reading={readingBooks}
            settled={currentBook}
            podiumWidth={podiumW}
            onSettle={(b) => settleBook(b.id).catch((e) => notify('Couldn’t move the book', (e as Error).message))}
            onSettledPress={(b) => (visit ? visit.onBookPress(b) : router.push({ pathname: '/progress', params: { id: b.id } }))}
            onEmptyPress={() => !visit && router.navigate('/tbr')}
            emptyText={visit ? `${library?.name ?? 'They'} isn’t reading anything right now.` : undefined}
            streak={design.readingStreak && library ? currentStreak(library, today) : null}
          />
        </View>
      </Depth>

      {/* A few soft motes right in front of the reader. */}
      {stageW > 0 && (
        <Depth fill enterZoom={0.5}>
          <Atmosphere backdrop={design.backdrop} width={stageW} height={size.height} floorY={floorY} near />
        </Depth>
      )}
      <FilmGrain />
      {/* While decorating, the things in the room come to the front so they can be dragged. */}
      {decorating && placed}
      </View>
      </ScrollView>
      {!decorating && letters.length > 0 && (
        <FriendLetters letters={letters} width={size.width} height={size.height} to={library?.name ?? 'you'} palette={p} onAccept={(f) => accept(f.user_id)} onDecline={(f) => remove(f.user_id)} />
      )}
      {!decorating && <ReleaseBubbles books={newlyOut} width={size.width} height={size.height} top={topH} palette={p} onPop={(b) => popBubble(b.id)} />}
      {/* Hidden (but kept, so the room keeps its layout) while decorating: things near the top stay reachable. */}
      <View pointerEvents={decorating ? 'none' : 'box-none'} style={[styles.topBar, decorating && { opacity: 0 }]} onLayout={(e) => setTopH(e.nativeEvent.layout.height)}>
        {visit ? visit.topBar : <TopBar showHome={false} />}
      </View>
      {/* There's more of the room to this side: swipe, or tap the arrow (handy with a mouse). */}
      {!decorating && edges.left && (
        <Pressable onPress={() => look(-1)} style={[styles.edge, { left: 0 }]} hitSlop={10} accessibilityRole="button" accessibilityLabel="Look left">
          <Icon name="chevron-left" size={30} color={p.ink} style={textShadow} />
        </Pressable>
      )}
      {!decorating && edges.right && (
        <Pressable onPress={() => look(1)} style={[styles.edge, { right: 0 }]} hitSlop={10} accessibilityRole="button" accessibilityLabel="Look right">
          <Icon name="chevron-right" size={30} color={p.ink} style={textShadow} />
        </Pressable>
      )}

      {decorating ? (
        <View style={styles.trayWrap} onLayout={(e) => setTrayH(e.nativeEvent.layout.height)}>
          <RoomDecorTray design={design} selected={selected} onSelect={setSelected} updateDesign={save} floorFraction={floorOnScreen} visibleRange={visibleRange} roomSize={{ width: roomW, height: size.height }} canUndo={decor.canUndo} onUndo={undo} onDone={() => { decor.finish(); setDecorating(false); setSelected(null); }} />
        </View>
      ) : visit ? null : (
        <Pressable ref={decorateRef} onPress={() => setDecorating(true)} style={[styles.decorate, { borderColor: p.ink, backgroundColor: shade(p.wallTrim, -0.25) + 'cc' }]} accessibilityRole="button" accessibilityLabel="Decorate the room">
          <Icon name="flower-tulip-outline" size={16} color={p.ink} />
          <Text style={{ color: p.ink, fontWeight: '600' }}>Decorate</Text>
        </Pressable>
      )}
    </View>
  );
}

const textShadow = { textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } };

const styles = StyleSheet.create({
  plaque: { alignSelf: 'center', borderWidth: 2, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 6, alignItems: 'center', maxWidth: '86%' },
  name: { fontFamily: serif, fontSize: 22, fontWeight: '700' },
  username: { fontSize: 11, opacity: 0.75 },
  caption: { alignSelf: 'center', alignItems: 'center', marginTop: 10, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(20,14,10,0.45)', maxWidth: '86%' },
  title: { color: '#f6efe2', fontFamily: serif, fontSize: 18, fontWeight: '700', ...textShadow },
  author: { color: '#f6efe2', fontFamily: serif, fontStyle: 'italic', opacity: 0.9, ...textShadow },
  stage: { flex: 1 },
  decorate: { position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  trayWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  topBar: { position: 'absolute', left: 0, right: 0, top: 0 },
  edge: { position: 'absolute', top: '46%', padding: 4, opacity: 0.6 },
});
