import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Bookcase } from '@/components/library/Bookcase';
import { BookCover, OpenBook } from '@/components/library/BookOnPodium';
import { PodiumArt } from '@/components/library/Podium';
import { TopBar } from '@/components/library/TopBar';
import { PALETTES, shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { hasProgress, shelfBooks } from '@/lib/queries';

export default function RoomScreen() {
  const { library, design, books, currentBook } = useLibrary();
  const { width } = useWindowDimensions();
  const p = PALETTES[design.palette];
  const roomW = Math.min(width, 900);
  const podiumW = Math.min(220, roomW * 0.42);
  const sideW = Math.max(90, (roomW - podiumW - 48) / 2);
  const open = currentBook && hasProgress(currentBook);

  return (
    <View style={{ flex: 1, backgroundColor: p.wall }}>
      <View pointerEvents="none" style={[styles.floor, { backgroundColor: p.floor }]} />
      <TopBar showHome={false} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.plaque, { borderColor: '#c9a24a', backgroundColor: shade(p.wallTrim, -0.1) }]}>
          <Text style={[styles.name, { color: p.ink }]} numberOfLines={2}>{library?.name}</Text>
          <Text style={[styles.username, { color: p.ink }]}>@{library?.username}</Text>
        </View>

        <View style={[styles.room, { width: roomW }]}>
          <Pressable style={{ width: sideW }} onPress={() => router.navigate('/read')} accessibilityLabel="Go to the Read bookcase">
            <Bookcase shelf="read" books={shelfBooks(books, 'read')} design={design} rowHeight={48} minRows={4} />
          </Pressable>

          <View style={[styles.podium, { width: podiumW }]}>
            {currentBook ? (
              <Pressable
                onPress={() => router.push({ pathname: '/progress', params: { id: currentBook.id } })}
                accessibilityRole="button"
                accessibilityLabel={`${currentBook.title}. Tap to log progress`}
                style={styles.bookSpot}>
                {open ? (
                  <OpenBook book={currentBook} width={podiumW * 0.95} palette={p} />
                ) : (
                  <BookCover book={currentBook} width={podiumW * 0.5} palette={p} />
                )}
              </Pressable>
            ) : (
              <Pressable onPress={() => router.navigate('/tbr')} style={[styles.emptyBook, { borderColor: p.ink }]}>
                <Text style={[styles.emptyText, { color: p.ink }]}>The podium is empty.{'\n'}Pick a book from your TBR and tap “Start reading”.</Text>
              </Pressable>
            )}
            <PodiumArt design={design} width={podiumW} />
          </View>

          <Pressable style={{ width: sideW }} onPress={() => router.navigate('/tbr')} accessibilityLabel="Go to the TBR bookcase">
            <Bookcase shelf="tbr" books={shelfBooks(books, 'tbr')} design={design} rowHeight={48} minRows={4} />
          </Pressable>
        </View>

        {currentBook && (
          <View style={styles.caption}>
            <Text style={[styles.title, { color: p.ink }]}>{currentBook.title}</Text>
            {!!currentBook.author && <Text style={[styles.author, { color: p.ink }]}>{currentBook.author}</Text>}
            <Text style={[styles.hint, { color: p.ink }]}>
              {open ? 'Tap the book to update your progress' : 'Tap the book to log your first page'}
            </Text>
            <Pressable onPress={() => router.push({ pathname: '/book/[id]', params: { id: currentBook.id } })}>
              <Text style={[styles.link, { color: p.ink }]}>Book details</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', paddingHorizontal: 12, paddingBottom: 40, zIndex: 1 },
  plaque: { borderWidth: 2, borderRadius: 8, paddingHorizontal: 18, paddingVertical: 8, alignItems: 'center', marginTop: 4, marginBottom: 18, maxWidth: 520 },
  name: { fontFamily: serif, fontSize: 26, fontWeight: '700', textAlign: 'center' },
  username: { fontSize: 12, opacity: 0.7, marginTop: 2 },
  room: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  podium: { alignItems: 'center' },
  bookSpot: { marginBottom: -4, zIndex: 2, alignItems: 'center' },
  emptyBook: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: 10, marginBottom: 8 },
  emptyText: { fontSize: 12, textAlign: 'center', opacity: 0.8 },
  caption: { alignItems: 'center', marginTop: 18, gap: 2, maxWidth: 520 },
  title: { fontFamily: serif, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  author: { fontFamily: serif, fontStyle: 'italic', opacity: 0.8 },
  hint: { fontSize: 12, opacity: 0.6, marginTop: 6 },
  link: { textDecorationLine: 'underline', marginTop: 6, fontWeight: '600' },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 70, opacity: 0.9 },
});
