import { useId } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Rect, Stop } from 'react-native-svg';

import { hashString, isDark, shade, type Palette, type SpineStyleId } from '@/lib/design';
import { serif } from '@/lib/fonts';
import type { Book } from '@/lib/types';

import { TEXTURES } from './materials';

/** Deterministic per-book look so a book's spine never changes between visits. */
export function spineMetrics(book: Pick<Book, 'id' | 'title'>, palette: Palette, shelfHeight: number) {
  const h = hashString(book.id + book.title);
  return {
    width: 24 + (h % 14) + Math.min(10, Math.floor(book.title.length / 6)),
    height: Math.round(shelfHeight * (0.78 + ((h >>> 4) % 18) / 100)),
    // Books of one colour are never quite the same: some are older, some more faded.
    color: shade(palette.spines[(h >>> 9) % palette.spines.length], (((h >>> 13) % 9) - 4) * 0.03),
    seed: h,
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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { width, height, color, seed } = spineMetrics(book, palette, shelfHeight);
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
          borderColor: shade(color, -0.45),
          borderRadius: spineStyle === 'leather' ? 4 : 2,
          transform: [{ translateY: pressed ? -6 : 0 }],
        },
      ]}>
      <Image pointerEvents="none" source={spineStyle === 'leather' ? TEXTURES.plaster : TEXTURES.cloth} resizeMode="repeat" style={[StyleSheet.absoluteFill, { opacity: spineStyle === 'leather' ? 0.4 : 0.2 }]} />
      <SpineArt uid={uid} width={width} height={height} color={color} band={band} spineStyle={spineStyle} seed={seed} />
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

/** Tiny deterministic random source per book. */
function seeded(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** The spine's surface: a rounded back catching the light, wear, headband, bands and ribs. */
function SpineArt({ uid, width: w, height: h, color, band, spineStyle, seed }: { uid: string; width: number; height: number; color: string; band: string; spineStyle: SpineStyleId; seed: number }) {
  const r = seeded(seed);
  const gilt = spineStyle === 'gilded';
  const bandTops = spineStyle === 'banded' || gilt || spineStyle === 'leather' ? [8, h - 11] : [];
  const ribs = spineStyle === 'leather' ? [0.25, 0.5, 0.75].map((f) => h * f) : [];
  const scuffs = Array.from({ length: 7 }, () => ({ x: r() * w, y: r() * h, w: 1 + r() * 3, h: 1 + r() * 6, o: 0.05 + r() * 0.08 }));
  return (
    <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={`rnd${uid}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#000" stopOpacity={0.4} />
          <Stop offset="0.12" stopColor="#000" stopOpacity={0.08} />
          <Stop offset="0.3" stopColor="#fff" stopOpacity={0.22} />
          <Stop offset="0.45" stopColor="#fff" stopOpacity={0.06} />
          <Stop offset="0.78" stopColor="#000" stopOpacity={0.12} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.5} />
        </LinearGradient>
        <LinearGradient id={`end${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.3} />
          <Stop offset="0.04" stopColor="#000" stopOpacity={0} />
          <Stop offset="0.95" stopColor="#000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.4} />
        </LinearGradient>
        <LinearGradient id={`gold${uid}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={shade(band, -0.35)} />
          <Stop offset="0.32" stopColor={shade(band, 0.45)} />
          <Stop offset="0.6" stopColor={band} />
          <Stop offset="1" stopColor={shade(band, -0.45)} />
        </LinearGradient>
      </Defs>
      {/* wear: faded patches and scuffs from being handled */}
      {scuffs.map((sc, i) => (
        <Rect key={i} x={sc.x} y={sc.y} width={sc.w} height={sc.h} rx={0.5} fill={i % 3 ? '#fff' : '#000'} opacity={sc.o} />
      ))}
      {spineStyle === 'plain' && h > 70 && (
        <G>
          <Rect x={w * 0.18 + 0.8} y={h * 0.22 + 1} width={w * 0.6} height={h * 0.5} rx={1} fill="#000" opacity={0.25} />
          <Rect x={w * 0.18} y={h * 0.22} width={w * 0.6} height={h * 0.5} rx={1} fill={shade(color, isDark(color) ? 0.75 : 0.55)} />
          <Rect x={w * 0.18} y={h * 0.22} width={w * 0.6} height={h * 0.5} rx={1} fill="none" stroke={shade(color, -0.2)} strokeWidth={0.6} opacity={0.6} />
        </G>
      )}
      {/* headband peeking out at the top */}
      <Rect x={1} y={0} width={w - 2} height={2.5} fill={shade(color, 0.5)} opacity={0.55} />
      {bandTops.map((y) => (
        <G key={y}>
          <Rect x={0} y={y} width={w} height={3} fill={gilt ? `url(#gold${uid})` : band} />
          <Rect x={0} y={y} width={w} height={0.8} fill="#fff" opacity={0.3} />
          <Rect x={0} y={y + 3} width={w} height={0.8} fill="#000" opacity={0.3} />
        </G>
      ))}
      {ribs.map((y) => (
        <G key={y}>
          <Rect x={0} y={y - 2} width={w} height={2} fill="#000" opacity={0.28} />
          <Rect x={0} y={y} width={w} height={2.2} fill="#fff" opacity={0.18} />
        </G>
      ))}
      <Rect x={0} y={0} width={w} height={h} fill={`url(#rnd${uid})`} />
      <Rect x={0} y={0} width={w} height={h} fill={`url(#end${uid})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  // the book stands a little in front of the back panel and casts a soft shadow onto it
  spine: { borderWidth: 1, marginHorizontal: 1, overflow: 'hidden', alignSelf: 'flex-end', boxShadow: '2px -1px 5px rgba(0, 0, 0, 0.4)' },
  titleBox: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ rotate: '-90deg' }],
  },
  title: { fontFamily: serif, fontWeight: '600' },
});
