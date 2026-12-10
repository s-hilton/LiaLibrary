import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { Atmosphere, Glow, hearthFire } from '@/components/library/Atmosphere';
import { Backdrop } from '@/components/library/Backdrop';
import { Depth } from '@/components/library/Depth';
import { FilmGrain } from '@/components/library/materials';
import { RoomDecorTray, RoomItemsLayer } from '@/components/library/RoomDecor';
import { RoomLife } from '@/components/library/RoomLife';
import { PodiumStage } from '@/components/library/PodiumStage';
import { backdropFloorY, floorOnScreen as wallLineOnScreen, WALL_SCALE } from '@/components/library/roomFrame';
import { TopBar } from '@/components/library/TopBar';
import { notify } from '@/lib/confirm';
import { PALETTES, shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { Icon } from '@/components/ui';
import { useLibrary } from '@/lib/library';

/** The reading room: the podium is the focal point against a themed backdrop. */
export default function RoomScreen() {
  const { library, design, readingBooks, currentBook, settleBook, updateDesign } = useLibrary();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const params = useLocalSearchParams<{ decorate?: string }>();
  const [decorating, setDecorating] = useState(!!params.decorate);
  // "Decorate the room" from Customize passes a fresh ?decorate= value each time.
  const [seenDecorate, setSeenDecorate] = useState(params.decorate);
  if (params.decorate !== seenDecorate) {
    setSeenDecorate(params.decorate);
    if (params.decorate) setDecorating(true);
  }
  const [selected, setSelected] = useState<string | null>(null);
  const [trayH, setTrayH] = useState(0);
  // While decorating, the room shrinks a little so all of it shows above the tray.
  const zoom = decorating && trayH && size.height ? Math.max(0.5, (size.height - trayH - 8) / size.height) : 1;
  const featureShown = !design.roomHide.feature;
  // The backdrop is drawn a little larger than the screen, so its floor line on screen is a little lower.
  const floorOnScreen = size.height ? wallLineOnScreen(size.height) / size.height : 0.75;
  const save = (change: Parameters<typeof updateDesign>[0]) => updateDesign(change).catch((e) => notify('Couldn’t save the room', (e as Error).message));
  const items = (
    <RoomItemsLayer
      design={design}
      width={size.width}
      height={size.height}
      decorating={decorating}
      zoom={zoom}
      selected={selected}
      onSelect={setSelected}
      onMove={(id, x, y) => save((d) => ({ ...d, roomItems: d.roomItems.map((it) => (it.id === id ? { ...it, x, y } : it)) }))}
    />
  );
  const p = PALETTES[design.palette];
  const floorY = backdropFloorY(size.height);
  const below = size.height * 0.16; // podium base stands on the rug
  // Fit the podium (with an open book on it) under the plaque, caption and floating books.
  const fitsHeight = (size.height - below - 175 - 130 - 45) / 1.62;
  const podiumW = Math.max(120, Math.min(230, Math.max(150, size.width * 0.44), fitsHeight));

  return (
    <View style={{ flex: 1, backgroundColor: p.wall, overflow: 'hidden' }} onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      <View style={{ position: 'absolute', left: 0, top: 0, width: size.width, height: size.height, transformOrigin: '50% 0%', transform: [{ scale: zoom }] }}>
      {/* The far wall: where you walk in from the door. */}
      {size.width > 0 && (
        <Depth fill scale={WALL_SCALE} enterZoom={0.3}>
          {/* the sky, snow and swaying trees are seen through the window, behind its frame and curtains */}
          <Backdrop design={design} width={size.width} height={size.height} floorY={floorY} live part="back" />
          <RoomLife design={design} width={size.width} height={size.height} floorY={floorY} />
          {featureShown && <Atmosphere backdrop={design.backdrop} width={size.width} height={size.height} floorY={floorY} outside />}
          <Backdrop design={design} width={size.width} height={size.height} floorY={floorY} live part="front" />
          {design.backdrop === 'hearth' && featureShown ? (
            <Glow {...hearthFire(size.width, size.height, floorY)} color="#ff9a3c" strength={0.6} flicker />
          ) : (
            <Glow x={size.width / 2} y={floorY - size.height * 0.14} r={Math.max(size.width, size.height) * 0.42} color="#ffe2a8" strength={0.16} />
          )}
          <Atmosphere backdrop={design.backdrop} width={size.width} height={size.height} floorY={floorY} wall={!featureShown} />
        </Depth>
      )}
      {/* Paintings, furniture and the rest, in front of the wall and behind the podium. */}
      {!decorating && size.width > 0 && (
        <Depth fill enterZoom={0.2}>
          {items}
        </Depth>
      )}
      {/* The podium's shadow on the floor, so it stands in the room rather than floating over it. */}
      {size.width > 0 && (
        <Depth fill enterZoom={0.14}>
          <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <RadialGradient id="podiumShadow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#000" stopOpacity={0.75} />
                <Stop offset="0.55" stopColor="#000" stopOpacity={0.4} />
                <Stop offset="1" stopColor="#000" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={size.width / 2} cy={size.height - below - 4} rx={podiumW * 0.7} ry={Math.max(10, podiumW * 0.08)} fill="url(#podiumShadow)" />
          </Svg>
        </Depth>
      )}
      <TopBar showHome={false} />

      {/* The podium and its books, a little nearer than the wall. */}
      <Depth enterZoom={0.14} style={{ flex: 1 }}>
        <View style={[styles.plaque, { borderColor: '#d8aa36', backgroundColor: shade(p.wallTrim, -0.25) + 'e6' }]}>
          <Text style={[styles.name, { color: p.ink }]} numberOfLines={1}>{library?.name}</Text>
          <Text style={[styles.username, { color: p.ink }]}>@{library?.username}</Text>
        </View>

        {currentBook && (
          <Pressable onPress={() => router.push({ pathname: '/book/[id]', params: { id: currentBook.id } })} style={styles.caption}>
            <Text style={styles.title} numberOfLines={1}>{currentBook.title}</Text>
            {!!currentBook.author && <Text style={styles.author} numberOfLines={1}>{currentBook.author}</Text>}
          </Pressable>
        )}

        <View style={[styles.stage, { paddingBottom: below }]}>
          <PodiumStage
            design={design}
            palette={p}
            reading={readingBooks}
            settled={currentBook}
            podiumWidth={podiumW}
            onSettle={(b) => settleBook(b.id).catch((e) => notify('Couldn’t move the book', (e as Error).message))}
            onSettledPress={(b) => router.push({ pathname: '/progress', params: { id: b.id } })}
            onEmptyPress={() => router.navigate('/tbr')}
          />
        </View>
      </Depth>

      {/* A few soft motes right in front of the reader. */}
      {size.width > 0 && (
        <Depth fill enterZoom={0.5}>
          <Atmosphere backdrop={design.backdrop} width={size.width} height={size.height} floorY={floorY} near />
        </Depth>
      )}
      <FilmGrain />
      {/* While decorating, the things in the room come to the front so they can be dragged. */}
      {decorating && items}
      </View>

      {decorating ? (
        <View style={styles.trayWrap} onLayout={(e) => setTrayH(e.nativeEvent.layout.height)}>
          <RoomDecorTray design={design} selected={selected} onSelect={setSelected} updateDesign={save} floorFraction={floorOnScreen} onDone={() => { setDecorating(false); setSelected(null); }} />
        </View>
      ) : (
        <Pressable onPress={() => setDecorating(true)} style={[styles.decorate, { borderColor: p.ink, backgroundColor: shade(p.wallTrim, -0.25) + 'cc' }]} accessibilityRole="button" accessibilityLabel="Decorate the room">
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
});
