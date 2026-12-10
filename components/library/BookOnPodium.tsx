import { useId } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { hashString, isDark, shade, type Palette } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { progressPercent } from '@/lib/queries';
import type { Book } from '@/lib/types';

import { Texture } from './materials';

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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const pct = progressPercent(book);
  const height = width * 0.68;
  const label = book.progress_page != null ? `p. ${book.progress_page}${book.total_pages ? ` of ${book.total_pages}` : ''}` : `${Math.round(pct ?? 0)}%`;
  const cover = palette.spines[hashString(book.id + book.title) % palette.spines.length];
  const W = width;
  const H = height;
  const mid = W / 2;
  const sag = H * 0.05; // pages dip toward the spine
  // One page: outer edge straight, top and bottom edges curving down into the gutter.
  const page = (side: -1 | 1) => {
    const outer = mid + side * (W / 2 - 5);
    return `M${mid} ${5 + sag} Q ${mid + side * W * 0.12} ${3} ${outer} ${5} L${outer} ${H - 6} Q ${mid + side * W * 0.12} ${H - 8} ${mid} ${H - 5 - sag * 0.4} Z`;
  };
  // Lines of type, following the curve of the page a little.
  const lines = (side: -1 | 1, seed: number) =>
    Array.from({ length: 11 }, (_, i) => {
      const y = H * 0.24 + i * ((H * 0.66) / 11);
      const x0 = mid + side * 11;
      const len = (W / 2 - 26) * (i === 10 ? 0.45 : 0.82 + ((seed * (i + 3)) % 17) / 100);
      const x1 = x0 + side * len;
      return <Path key={i} d={`M${x0} ${y + 1.5} Q ${x0 + side * len * 0.3} ${y} ${x1} ${y}`} stroke="#5a4c38" strokeOpacity={0.32} strokeWidth={1.3} fill="none" />;
    });
  return (
    <View style={{ width, alignItems: 'center' }}>
      <View style={[styles.open, { width, height }]}>
        <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
          <Defs>
            {/* Spread across the whole open book (not each page), so the shadow falls only at the spine. */}
            <LinearGradient id={`pg${uid}`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={W} y2={0}>
              <Stop offset="0" stopColor="#efe5cf" />
              <Stop offset="0.06" stopColor="#fbf6ea" />
              <Stop offset="0.38" stopColor="#f8f1e2" />
              <Stop offset="0.47" stopColor="#e2d4b6" />
              <Stop offset="0.5" stopColor="#c9b894" />
              <Stop offset="0.53" stopColor="#e2d4b6" />
              <Stop offset="0.62" stopColor="#f8f1e2" />
              <Stop offset="0.94" stopColor="#fbf6ea" />
              <Stop offset="1" stopColor="#efe5cf" />
            </LinearGradient>
            <ClipPath id={`pp${uid}`}>
              <Path d={page(-1)} />
              <Path d={page(1)} />
            </ClipPath>
            <LinearGradient id={`cv${uid}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={shade(cover, 0.15)} />
              <Stop offset="1" stopColor={shade(cover, -0.35)} />
            </LinearGradient>
          </Defs>
          {/* cover boards under the pages */}
          <Path d={`M2 ${6} Q ${mid * 0.5} 1 ${mid} ${4 + sag} Q ${mid * 1.5} 1 ${W - 2} ${6} L${W - 2} ${H} L2 ${H} Z`} fill={`url(#cv${uid})`} />
          {/* the edges of the page block, on both sides */}
          {[1, 2, 3].map((k) => (
            <G key={k}>
              <Path d={`M${4 + k * 0.6} ${5 + k * 0.9} L${4 + k * 0.6} ${H - 3 + k * 0.4}`} stroke="#d9ccb0" strokeWidth={0.8} />
              <Path d={`M${W - 4 - k * 0.6} ${5 + k * 0.9} L${W - 4 - k * 0.6} ${H - 3 + k * 0.4}`} stroke="#d9ccb0" strokeWidth={0.8} />
            </G>
          ))}
          <Path d={page(-1)} fill={`url(#pg${uid})`} />
          <Path d={page(1)} fill={`url(#pg${uid})`} />
          <Texture name="paper" x={0} y={0} width={W} height={H} clip={`url(#pp${uid})`} opacity={0.3} />
          <Path d={`M${mid} ${5 + sag} L${mid} ${H - 5 - sag * 0.4}`} stroke="#8f7c58" strokeOpacity={0.6} strokeWidth={0.8} />
          {lines(-1, 7)}
          {lines(1, 11)}
        </Svg>
        <Text style={[styles.pageHead, { position: 'absolute', top: H * 0.1, left: 12, width: W / 2 - 26 }]} numberOfLines={1}>
          {book.title}
        </Text>
        <Text style={[styles.pageHead, { position: 'absolute', top: H * 0.1, left: W / 2 + 14, width: W / 2 - 26 }]} numberOfLines={1}>
          {book.author || ' '}
        </Text>
        <View style={[styles.ribbon, { backgroundColor: palette.accent, left: width / 2 - 3 }]}>
          <View style={styles.ribbonShade} />
        </View>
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
  open: { boxShadow: '0px 6px 10px rgba(0, 0, 0, 0.4)', borderRadius: 4 },
  pageHead: { fontFamily: serif, fontSize: 9, color: '#8b7d66', textAlign: 'center' },
  ribbon: { position: 'absolute', top: 0, width: 6, height: '115%', borderBottomLeftRadius: 2, borderBottomRightRadius: 2, overflow: 'hidden' },
  ribbonShade: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 2.5, backgroundColor: 'rgba(0,0,0,0.3)' },
  progressPill: { marginTop: 14, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  progressText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  progressTrack: { height: 4, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.2)', marginTop: 6, overflow: 'hidden' },
  progressFill: { height: 4 },
});
