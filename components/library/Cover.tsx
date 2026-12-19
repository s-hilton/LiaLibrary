// A book standing face-out on a shelf: its cover picture with the title along the bottom so it can
// always be read, or, for a book with no cover picture, a drawn cover in the book's own colour.
// `bare` leaves the writing off: just the cover (the bookcase in the podium room).
import { useEffect, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { hashString, isDark, shade, type Palette, type SpineStyleId } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { nativeDriver, useMotion } from '@/lib/motion';
import type { Book } from '@/lib/types';

import { TEXTURES } from './materials';

/** Books are about two thirds as wide as they are tall. */
const ASPECT = 0.66;

/** Deterministic per-book size and colour, so a book's cover never changes between visits. */
export function coverMetrics(book: Pick<Book, 'id' | 'title'>, palette: Palette, shelfHeight: number) {
  const h = hashString(book.id + book.title);
  // A little variety in height, as real books have; always leaving headroom on the shelf.
  const height = Math.round(shelfHeight * (0.82 + ((h >>> 4) % 9) / 100));
  return {
    width: Math.round(height * ASPECT),
    height,
    color: shade(palette.spines[(h >>> 9) % palette.spines.length], (((h >>> 13) % 9) - 4) * 0.03),
  };
}

type Props = {
  book: Book;
  palette: Palette;
  /** How drawn covers (books with no cover picture) are finished: plain, banded, gilded or leather. */
  spineStyle: SpineStyleId;
  shelfHeight: number;
  onPress?: () => void;
  /** It's just come out, after you shelved it: it glows (lib/releases.ts). */
  glowing?: boolean;
  /** Just the cover, with no title or author written on it (the bookcase in the podium room). */
  bare?: boolean;
};

export function Cover({ book, palette, spineStyle, shelfHeight, onPress, glowing, bare }: Props) {
  const { width, height, color } = coverMetrics(book, palette, shelfHeight);
  const [broken, setBroken] = useState<string | null>(null);
  const picture = book.cover_url && book.cover_url !== broken ? book.cover_url : null;
  const titleSize = Math.max(7, Math.min(11, width * 0.14));

  const cover = (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      // Preview covers (setup, customize) are decoration inside another button.
      accessible={!!onPress}
      role={onPress ? 'button' : 'none'}
      aria-label={
        onPress
          ? `${book.title}${book.author ? ` by ${book.author}` : ''}${glowing ? ', just released' : ''}`
          : undefined
      }
      style={({ pressed }) => [
        styles.book,
        { width, height, backgroundColor: color, borderColor: glowing ? '#ffe08a' : shade(color, -0.45), transform: [{ translateY: pressed ? -6 : 0 }] },
      ]}>
      {picture ? (
        <>
          <Image source={{ uri: picture }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setBroken(picture)} accessibilityIgnoresInvertColors />
          {!bare && (
            <View pointerEvents="none" style={styles.caption}>
              <Text numberOfLines={2} style={[styles.captionText, { fontSize: titleSize, lineHeight: titleSize * 1.15 }]}>
                {book.title}
              </Text>
            </View>
          )}
        </>
      ) : (
        <DrawnCover book={book} color={color} spineStyle={spineStyle} width={width} height={height} bare={bare} />
      )}
      {/* the hinge where the cover meets the spine, and a sheen across the front */}
      <View pointerEvents="none" style={[styles.hinge, { backgroundColor: 'rgba(0,0,0,0.28)' }]} />
      <View pointerEvents="none" style={[styles.hingeLight, { left: 4 }]} />
      {glowing && <CoverGlow />}
    </Pressable>
  );
  return cover;
}

/**
 * The cover itself glowing: a warm golden light from its edges and over its face, gently brightening
 * and fading. It stays within the cover, so the shelf around it doesn't light up. Still, with Reduce
 * Motion on.
 */
function CoverGlow() {
  const { reduced } = useMotion();
  const [pulse] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduced) {
      pulse.setValue(1);
      return;
    }
    pulse.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
        Animated.timing(pulse, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced]);
  return <Animated.View pointerEvents="none" style={[styles.glow, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }]} />;
}

/** A cover for a book with no picture: its colour, title and author, finished like the chosen spines. */
function DrawnCover({ book, color, spineStyle, width, height, bare }: { book: Book; color: string; spineStyle: SpineStyleId; width: number; height: number; bare?: boolean }) {
  const dark = isDark(color);
  const gold = '#d8b45a';
  const ink = spineStyle === 'gilded' && dark ? gold : dark ? '#f6efe2' : '#2a211b';
  const rule = spineStyle === 'gilded' ? gold : shade(color, dark ? 0.35 : -0.35);
  const inset = Math.max(3, width * 0.07);
  // Small enough that the longest word fits on one line rather than breaking in the middle.
  const longest = Math.max(1, ...book.title.split(/\s+/).map((w) => w.length));
  const room = width - (inset + 3) * 2 - 2;
  const titleSize = Math.max(6, Math.min(14, width * 0.17, room / (longest * 0.6)));
  return (
    <>
      <Image
        pointerEvents="none"
        source={spineStyle === 'leather' ? TEXTURES.plaster : TEXTURES.cloth}
        resizeMode="repeat"
        style={[StyleSheet.absoluteFill, { opacity: spineStyle === 'leather' ? 0.4 : 0.2 }]}
      />
      {(spineStyle === 'gilded' || spineStyle === 'leather') && (
        <View pointerEvents="none" style={[styles.frame, { top: inset, left: inset + 3, right: inset, bottom: inset, borderColor: rule }]} />
      )}
      {spineStyle === 'banded' && (
        <>
          <View pointerEvents="none" style={[styles.band, { top: height * 0.14, backgroundColor: rule }]} />
          <View pointerEvents="none" style={[styles.band, { bottom: height * 0.14, backgroundColor: rule }]} />
        </>
      )}
      {!bare && (
        <View pointerEvents="none" style={[styles.drawnText, { paddingHorizontal: inset + 3 }]}>
          <Text numberOfLines={4} style={[styles.drawnTitle, { color: ink, fontSize: titleSize, lineHeight: titleSize * 1.15 }]}>
            {book.title}
          </Text>
          {book.author ? (
            <Text numberOfLines={2} style={{ color: ink, opacity: 0.8, fontSize: Math.max(6, titleSize * 0.62), textAlign: 'center', marginTop: 3 }}>
              {book.author}
            </Text>
          ) : null}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  // the book stands a little in front of the back panel and casts a soft shadow onto it
  book: { borderWidth: 1, marginHorizontal: 2, overflow: 'hidden', alignSelf: 'flex-end', borderRadius: 2, borderTopRightRadius: 3, borderBottomRightRadius: 3, boxShadow: '2px -1px 6px rgba(0, 0, 0, 0.45)' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 3, paddingVertical: 2, backgroundColor: 'rgba(14,10,8,0.72)' },
  captionText: { color: '#fbf4e6', fontFamily: serif, fontWeight: '700', textAlign: 'center' },
  hinge: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3 },
  hingeLight: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  frame: { position: 'absolute', borderWidth: 1 },
  band: { position: 'absolute', left: 0, right: 0, height: 3 },
  drawnText: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  glow: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderWidth: 2,
    borderColor: '#ffe08a',
    backgroundColor: 'rgba(255, 222, 130, 0.22)',
    boxShadow: 'inset 0px 0px 12px 4px rgba(255, 214, 107, 0.9)',
  },
  drawnTitle: { fontFamily: serif, fontWeight: '700', textAlign: 'center' },
});
