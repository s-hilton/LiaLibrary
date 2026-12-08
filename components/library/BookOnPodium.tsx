import { Image, StyleSheet, Text, View } from 'react-native';

import { hashString, isDark, shade, type Palette } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { progressPercent } from '@/lib/queries';
import type { Book } from '@/lib/types';

export function BookCover({ book, width, palette }: { book: Pick<Book, 'id' | 'title' | 'author' | 'cover_url'>; width: number; palette: Palette }) {
  const height = width * 1.5;
  const color = palette.spines[hashString(book.id + book.title) % palette.spines.length];
  const ink = isDark(color) ? '#f6efe2' : '#2a211b';
  const small = width < 80;
  if (book.cover_url) {
    return <Image source={{ uri: book.cover_url }} style={[styles.cover, { width, height }]} accessibilityLabel={`Cover of ${book.title}`} />;
  }
  return (
    <View style={[styles.cover, { width, height, backgroundColor: color, borderColor: shade(color, -0.35), padding: small ? 3 : 6 }]}>
      <View style={[styles.coverFrame, { borderColor: ink + '66', padding: small ? 3 : 6 }]}>
        <Text style={[styles.coverTitle, { color: ink, fontSize: small ? Math.max(8, width / 6.5) : Math.max(11, width / 8), marginTop: small ? 3 : 8 }]} numberOfLines={small ? 5 : 4}>
          {book.title}
        </Text>
        {!!book.author && (
          <Text style={[styles.coverAuthor, { color: ink, fontSize: small ? Math.max(7, width / 9) : Math.max(9, width / 13) }]} numberOfLines={2}>
            {book.author}
          </Text>
        )}
      </View>
    </View>
  );
}

/** The book lying open at the saved spot, with a ribbon marking progress. */
export function OpenBook({ book, width, palette }: { book: Book; width: number; palette: Palette }) {
  const pct = progressPercent(book);
  const pageWidth = width / 2;
  const height = width * 0.68;
  const label = book.progress_page != null ? `p. ${book.progress_page}${book.total_pages ? ` of ${book.total_pages}` : ''}` : `${Math.round(pct ?? 0)}%`;
  const lines = (n: number, seed: number) =>
    Array.from({ length: n }, (_, i) => (
      <View key={i} style={[styles.line, { width: `${70 + ((seed * (i + 3)) % 28)}%` }]} />
    ));
  return (
    <View style={{ width, alignItems: 'center' }}>
      <View style={[styles.open, { width, height }]}>
        <View style={[styles.page, styles.leftPage, { width: pageWidth }]}>
          <Text style={styles.pageHead} numberOfLines={1}>{book.title}</Text>
          {lines(7, 7)}
        </View>
        <View style={[styles.page, styles.rightPage, { width: pageWidth }]}>
          <Text style={styles.pageHead} numberOfLines={1}>{book.author || ' '}</Text>
          {lines(7, 11)}
        </View>
        <View style={styles.gutter} />
        <View style={[styles.ribbon, { backgroundColor: palette.accent, left: width / 2 - 3 }]} />
      </View>
      <View style={[styles.progressPill, { backgroundColor: palette.accent }]}>
        <Text style={styles.progressText}>{label}</Text>
      </View>
      {pct != null && (
        <View style={[styles.progressTrack, { width: width * 0.7 }]}>
          <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: palette.accent }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { borderRadius: 3, borderWidth: 1, padding: 6, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 2, height: 4 }, elevation: 6 },
  coverFrame: { flex: 1, borderWidth: 1, borderRadius: 2, padding: 6, justifyContent: 'space-between', alignItems: 'center' },
  coverTitle: { fontFamily: serif, fontWeight: '700', textAlign: 'center', marginTop: 8 },
  coverAuthor: { fontFamily: serif, fontStyle: 'italic', textAlign: 'center', marginBottom: 4 },
  open: { flexDirection: 'row', shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  page: { backgroundColor: '#fbf6ea', padding: 10, gap: 5 },
  leftPage: { borderTopLeftRadius: 6, borderBottomLeftRadius: 10, borderRightWidth: 1, borderColor: '#d8ccb3' },
  rightPage: { borderTopRightRadius: 6, borderBottomRightRadius: 10 },
  pageHead: { fontFamily: serif, fontSize: 9, color: '#8b7d66', textAlign: 'center', marginBottom: 3 },
  line: { height: 3, borderRadius: 2, backgroundColor: '#d9ceb8' },
  gutter: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: 10, marginLeft: -5, backgroundColor: 'rgba(0,0,0,0.08)' },
  ribbon: { position: 'absolute', top: 0, width: 6, height: '115%', borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  progressPill: { marginTop: 14, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  progressText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  progressTrack: { height: 4, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.2)', marginTop: 6, overflow: 'hidden' },
  progressFill: { height: 4 },
});
