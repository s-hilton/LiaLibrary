import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Atmosphere, Glow, hearthFire } from '@/components/library/Atmosphere';
import { Backdrop } from '@/components/library/Backdrop';
import { Depth } from '@/components/library/Depth';
import { FilmGrain } from '@/components/library/materials';
import { RoomLife } from '@/components/library/RoomLife';
import { PodiumStage } from '@/components/library/PodiumStage';
import { TopBar } from '@/components/library/TopBar';
import { notify } from '@/lib/confirm';
import { PALETTES, shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';

/** The reading room: the podium is the focal point against a themed backdrop. */
export default function RoomScreen() {
  const { library, design, readingBooks, currentBook, settleBook } = useLibrary();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const p = PALETTES[design.palette];
  const floorY = size.height * 0.72;
  const below = size.height * 0.16; // podium base stands on the rug
  // Fit the podium (with an open book on it) under the plaque, caption and floating books.
  const fitsHeight = (size.height - below - 175 - 130 - 45) / 1.62;
  const podiumW = Math.max(120, Math.min(230, Math.max(150, size.width * 0.44), fitsHeight));

  return (
    <View style={{ flex: 1, backgroundColor: p.wall }} onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      {/* The far wall: where you walk in from the door. */}
      {size.width > 0 && (
        <Depth fill scale={1.1} enterZoom={0.3} arriveZoom={0.06}>
          <Backdrop design={design} width={size.width} height={size.height} floorY={floorY} live />
          <RoomLife design={design} width={size.width} height={size.height} floorY={floorY} />
          {design.backdrop === 'hearth' ? (
            <Glow {...hearthFire(size.width, size.height, floorY)} color="#ff9a3c" strength={0.6} flicker />
          ) : (
            <Glow x={size.width / 2} y={floorY - size.height * 0.14} r={Math.max(size.width, size.height) * 0.42} color="#ffe2a8" strength={0.16} />
          )}
          <Atmosphere backdrop={design.backdrop} width={size.width} height={size.height} floorY={floorY} />
        </Depth>
      )}
      <TopBar showHome={false} />

      {/* The podium and its books, a little nearer than the wall. */}
      <Depth enterZoom={0.14} arriveZoom={0.03} style={{ flex: 1 }}>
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
});
