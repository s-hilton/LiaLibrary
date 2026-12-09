import { useId } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Line, Rect, Stop } from 'react-native-svg';

import { hashString, isDark, mute, type Palette } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { progressPercent } from '@/lib/queries';
import type { Book } from '@/lib/types';

export function BookCover({ book, width, palette }: { book: Pick<Book, 'id' | 'title' | 'author' | 'cover_url'>; width: number; palette: Palette }) {
  const height = width * 1.5;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const color = mute(palette.spines[hashString(book.id + book.title) % palette.spines.length], -0.12);
  const ink = isDark(color) ? '#f6efe2' : '#2a211b';
  const small = width < 80;
  if (book.cover_url) {
    return <Image source={{ uri: book.cover_url }} style={[styles.cover, { width, height }]} accessibilityLabel={`Cover of ${book.title}`} />;
  }
  return (
    <View style={[styles.cover, { width, height, backgroundColor: color, padding: small ? 3 : 6, paddingLeft: small ? 6 : 10 }]}>
      {/* cloth boards: lit from the upper left, a hinge groove by the spine, page edges peeking out */}
      <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`cv${uid}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#fff" stopOpacity={0.16} />
            <Stop offset="0.5" stopColor="#fff" stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.3} />
          </LinearGradient>
          <LinearGradient id={`hg${uid}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#000" stopOpacity={0.45} />
            <Stop offset="0.5" stopColor="#000" stopOpacity={0.1} />
            <Stop offset="0.7" stopColor="#fff" stopOpacity={0.12} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.2} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill={`url(#cv${uid})`} />
        <Rect x={0} y={0} width={Math.max(5, width * 0.1)} height={height} fill={`url(#hg${uid})`} />
        <G opacity={0.03}>
          {Array.from({ length: Math.floor(height / 2.5) }, (_, i) => (
            <Line key={i} x1={0} y1={i * 2.5} x2={width} y2={i * 2.5} stroke={i % 2 ? '#fff' : '#000'} strokeWidth={0.6} />
          ))}
        </G>
        <Rect x={width - 1.5} y={2} width={1.5} height={height - 4} fill="#efe6cf" opacity={0.85} />
      </Svg>
      <View style={[styles.coverFrame, { borderColor: isDark(color) ? '#cfae6299' : ink + '55', padding: small ? 3 : 6 }]}>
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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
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
          {lines(13, 7)}
        </View>
        <View style={[styles.page, styles.rightPage, { width: pageWidth }]}>
          <Text style={styles.pageHead} numberOfLines={1}>{book.author || ' '}</Text>
          {lines(13, 11)}
        </View>
        {/* page curvature: pages dip into the gutter and fall off at the outer edges */}
        <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={`pg${uid}`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#000" stopOpacity={0.16} />
              <Stop offset="0.08" stopColor="#000" stopOpacity={0} />
              <Stop offset="0.4" stopColor="#000" stopOpacity={0.02} />
              <Stop offset="0.5" stopColor="#000" stopOpacity={0.32} />
              <Stop offset="0.6" stopColor="#000" stopOpacity={0.02} />
              <Stop offset="0.92" stopColor="#000" stopOpacity={0} />
              <Stop offset="1" stopColor="#000" stopOpacity={0.16} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={width} height={height} fill={`url(#pg${uid})`} />
          {/* stacked page edges along the bottom */}
          {[1, 2.5, 4].map((d) => (
            <Line key={d} x1={6} y1={height - d} x2={width - 6} y2={height - d} stroke="#b9aa8c" strokeOpacity={0.5} strokeWidth={0.6} />
          ))}
        </Svg>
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
  cover: { borderRadius: 2, borderTopRightRadius: 4, borderBottomRightRadius: 4, overflow: 'hidden', padding: 6, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 2, height: 4 }, elevation: 6 },
  coverFrame: { flex: 1, borderWidth: 1, borderRadius: 2, padding: 6, justifyContent: 'space-between', alignItems: 'center' },
  coverTitle: { fontFamily: serif, fontWeight: '700', textAlign: 'center', marginTop: 8 },
  coverAuthor: { fontFamily: serif, fontStyle: 'italic', textAlign: 'center', marginBottom: 4 },
  open: { flexDirection: 'row', shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  page: { backgroundColor: '#f6efdf', padding: 10, gap: 3.2 },
  leftPage: { borderTopLeftRadius: 3, borderBottomLeftRadius: 6 },
  rightPage: { borderTopRightRadius: 3, borderBottomRightRadius: 6 },
  pageHead: { fontFamily: serif, fontSize: 9, color: '#8b7d66', textAlign: 'center', marginBottom: 3 },
  line: { height: 1.6, borderRadius: 1, backgroundColor: '#8d8068', opacity: 0.35 },
  ribbon: { position: 'absolute', top: 0, width: 6, height: '115%', borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  progressPill: { marginTop: 14, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  progressText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  progressTrack: { height: 4, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.2)', marginTop: 6, overflow: 'hidden' },
  progressFill: { height: 4 },
});
