import { Pressable, StyleSheet, Text, View } from 'react-native';

import { hashString, isDark, shade, type Palette, type SpineStyleId } from '@/lib/design';
import { serif } from '@/lib/fonts';
import type { Book } from '@/lib/types';

/** Deterministic per-book look so a book's spine never changes between visits. */
export function spineMetrics(book: Pick<Book, 'id' | 'title'>, palette: Palette, shelfHeight: number) {
  const h = hashString(book.id + book.title);
  return {
    width: 24 + (h % 14) + Math.min(10, Math.floor(book.title.length / 6)),
    height: Math.round(shelfHeight * (0.78 + ((h >>> 4) % 18) / 100)),
    color: palette.spines[(h >>> 9) % palette.spines.length],
  };
}

type Props = {
  book: Book;
  palette: Palette;
  spineStyle: SpineStyleId;
  shelfHeight: number;
  onPress?: () => void;
};

export function Spine({ book, palette, spineStyle, shelfHeight, onPress }: Props) {
  const { width, height, color } = spineMetrics(book, palette, shelfHeight);
  const ink = isDark(color) ? '#f6efe2' : '#2a211b';
  const gold = '#d8b45a';
  // Gold lettering only where it reads; light spines get dark ink instead.
  const lettering = spineStyle === 'gilded' && isDark(color) ? gold : spineStyle === 'plain' && height > 70 ? '#2a211b' : ink;
  const band = spineStyle === 'gilded' ? gold : shade(color, isDark(color) ? 0.3 : -0.3);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      // Preview spines (room, customize) are decoration inside another button.
      accessible={!!onPress}
      role={onPress ? 'button' : 'none'}
      aria-label={onPress ? `${book.title}${book.author ? ` by ${book.author}` : ''}` : undefined}
      style={({ pressed }) => [
        styles.spine,
        {
          width,
          height,
          backgroundColor: color,
          borderColor: shade(color, -0.35),
          borderRadius: spineStyle === 'leather' ? 4 : 2,
          transform: [{ translateY: pressed ? -6 : 0 }],
        },
      ]}>
      {/* rounded-spine shading: light catches the left edge, shadow on the right, worn ends */}
      <View pointerEvents="none" style={[styles.edge, { left: 0, width: Math.max(2, width * 0.18), backgroundColor: 'rgba(255,255,255,0.16)' }]} />
      <View pointerEvents="none" style={[styles.edge, { right: 0, width: Math.max(2, width * 0.22), backgroundColor: 'rgba(0,0,0,0.22)' }]} />
      <View pointerEvents="none" style={[styles.cap, { top: 0, backgroundColor: 'rgba(0,0,0,0.18)' }]} />
      <View pointerEvents="none" style={[styles.cap, { bottom: 0, backgroundColor: 'rgba(0,0,0,0.25)' }]} />
      {spineStyle === 'plain' && height > 70 && (
        <View pointerEvents="none" style={[styles.label, { top: height * 0.22, height: height * 0.5, backgroundColor: shade(color, isDark(color) ? 0.75 : 0.55) }]} />
      )}
      {(spineStyle === 'banded' || spineStyle === 'gilded' || spineStyle === 'leather') && (
        <>
          <View style={[styles.band, { top: 8, backgroundColor: band }]} />
          <View style={[styles.band, { bottom: 8, backgroundColor: band }]} />
        </>
      )}
      {spineStyle === 'leather' &&
        [0.25, 0.5, 0.75].map((f) => (
          <View key={f} style={[styles.rib, { top: height * f, backgroundColor: shade(color, -0.25) }]} />
        ))}
      {/* Rotated title: lay out a horizontal box as wide as the spine is tall, then turn it. */}
      <View
        pointerEvents="none"
        style={[
          styles.titleBox,
          { width: height - 30, height: width, left: (width - (height - 30)) / 2, top: (height - width) / 2 },
        ]}>
        <Text
          numberOfLines={1}
          style={[styles.title, { color: lettering, fontSize: Math.min(12, width * 0.42) }]}>
          {book.title}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  spine: { borderWidth: 1, marginHorizontal: 1, overflow: 'hidden', alignSelf: 'flex-end' },
  band: { position: 'absolute', left: 0, right: 0, height: 3 },
  rib: { position: 'absolute', left: 0, right: 0, height: 2 },
  titleBox: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ rotate: '-90deg' }],
  },
  title: { fontFamily: serif, fontWeight: '600' },
  edge: { position: 'absolute', top: 0, bottom: 0 },
  cap: { position: 'absolute', left: 0, right: 0, height: 3 },
  label: { position: 'absolute', left: '18%', right: '22%', borderRadius: 1, opacity: 0.9 },
});
