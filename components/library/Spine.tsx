import { useId } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, G, Line, LinearGradient, Rect, Stop } from 'react-native-svg';

import { hashString, isDark, mute, shade, type Palette, type SpineStyleId } from '@/lib/design';
import { serif } from '@/lib/fonts';
import type { Book } from '@/lib/types';

/** Deterministic per-book look so a book's spine never changes between visits. */
export function spineMetrics(book: Pick<Book, 'id' | 'title'>, palette: Palette, shelfHeight: number) {
  const h = hashString(book.id + book.title);
  return {
    width: 24 + (h % 14) + Math.min(10, Math.floor(book.title.length / 6)),
    height: Math.round(shelfHeight * (0.78 + ((h >>> 4) % 18) / 100)),
    color: mute(palette.spines[(h >>> 9) % palette.spines.length], -0.12),
  };
}

type Props = {
  book: Book;
  palette: Palette;
  spineStyle: SpineStyleId;
  shelfHeight: number;
  onPress?: () => void;
};

const GOLD = '#cfae62';

export function Spine({ book, palette, spineStyle, shelfHeight, onPress }: Props) {
  const { width, height, color } = spineMetrics(book, palette, shelfHeight);
  const seed = hashString(book.id);
  const dark = isDark(color);
  const ink = dark ? '#efe6d4' : '#2a211b';
  const gilded = spineStyle === 'gilded' && dark;
  const lettering = gilded ? GOLD : spineStyle === 'plain' && height > 70 ? '#2a211b' : ink;
  const gid = `sp${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const leather = spineStyle === 'leather';
  const bandY = [8, height - 12];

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
        { width, height, backgroundColor: color, borderRadius: leather ? 3 : 1.5, transform: [{ translateY: pressed ? -6 : 0 }] },
      ]}>
      <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          {/* a rounded spine: shadowed edges, a soft highlight a third of the way across */}
          <LinearGradient id={`${gid}c`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={shade(color, -0.32)} />
            <Stop offset="0.1" stopColor={shade(color, -0.04)} />
            <Stop offset="0.32" stopColor={shade(color, leather ? 0.24 : 0.18)} />
            <Stop offset="0.55" stopColor={color} />
            <Stop offset="0.88" stopColor={shade(color, -0.18)} />
            <Stop offset="1" stopColor={shade(color, -0.4)} />
          </LinearGradient>
          <LinearGradient id={`${gid}v`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity={0.28} />
            <Stop offset="0.07" stopColor="#000" stopOpacity={0} />
            <Stop offset="0.9" stopColor="#000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.3} />
          </LinearGradient>
          <LinearGradient id={`${gid}g`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#7d6331" />
            <Stop offset="0.35" stopColor="#f0d68f" />
            <Stop offset="0.6" stopColor={GOLD} />
            <Stop offset="1" stopColor="#6e5527" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill={`url(#${gid}c)`} />
        {/* surface texture: cloth weave or leather grain, kept faint */}
        {leather ? (
          <G opacity={0.16}>
            {Array.from({ length: 7 }, (_, i) => (
              <Ellipse key={i} cx={((seed >>> i) % width)} cy={((seed >>> (i + 3)) % height)} rx={2 + (i % 3)} ry={1 + (i % 2)} fill="#000" />
            ))}
          </G>
        ) : (
          <G opacity={0.07}>
            {Array.from({ length: Math.floor(height / 3) }, (_, i) => (
              <Line key={i} x1={0} y1={i * 3 + 1} x2={width} y2={i * 3 + 1} stroke={i % 2 ? '#fff' : '#000'} strokeWidth={0.6} />
            ))}
          </G>
        )}
        {/* scuffed head and tail where the book is pulled from the shelf */}
        <Rect x={0} y={0} width={width} height={height} fill={`url(#${gid}v)`} />
        {spineStyle === 'plain' && height > 70 && (
          <G>
            <Rect x={width * 0.17} y={height * 0.22} width={width * 0.62} height={height * 0.5} rx={1} fill="#efe6cf" opacity={0.92} />
            <Rect x={width * 0.17} y={height * 0.22} width={width * 0.62} height={height * 0.5} rx={1} fill={`url(#${gid}c)`} opacity={0.25} />
          </G>
        )}
        {(spineStyle === 'banded' || spineStyle === 'gilded' || leather) &&
          bandY.map((y) =>
            gilded || (spineStyle === 'gilded' && !dark) ? (
              <G key={y}>
                <Rect x={0} y={y} width={width} height={1.4} fill={`url(#${gid}g)`} />
                <Rect x={0} y={y + 2.6} width={width} height={0.8} fill={`url(#${gid}g)`} />
              </G>
            ) : (
              // blind-tooled lines: a cut with a lit lower lip
              <G key={y}>
                <Rect x={0} y={y} width={width} height={1.2} fill="#000" opacity={0.35} />
                <Rect x={0} y={y + 1.2} width={width} height={0.8} fill="#fff" opacity={0.18} />
              </G>
            )
          )}
        {leather &&
          [0.27, 0.5, 0.73].map((f) => (
            // raised bands over the cords
            <G key={f}>
              <Rect x={0} y={height * f - 2} width={width} height={1.5} fill="#fff" opacity={0.18} />
              <Rect x={0} y={height * f - 0.5} width={width} height={2.5} fill={`url(#${gid}c)`} />
              <Rect x={0} y={height * f + 2} width={width} height={1.5} fill="#000" opacity={0.35} />
            </G>
          ))}
      </Svg>
      {/* Rotated title: lay out a horizontal box as wide as the spine is tall, then turn it. */}
      <View
        pointerEvents="none"
        style={[styles.titleBox, { width: height - 30, height: width, left: (width - (height - 30)) / 2, top: (height - width) / 2 }]}>
        <Text
          numberOfLines={1}
          style={[
            styles.title,
            { color: lettering, fontSize: Math.min(12, width * 0.42) },
            gilded ? styles.gilt : dark ? styles.debossLight : styles.debossDark,
          ]}>
          {book.title}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  spine: { marginHorizontal: 0.5, overflow: 'hidden', alignSelf: 'flex-end' },
  titleBox: { position: 'absolute', justifyContent: 'center', alignItems: 'center', transform: [{ rotate: '-90deg' }] },
  title: { fontFamily: serif, fontWeight: '600', letterSpacing: 0.3 },
  gilt: { textShadowColor: 'rgba(0,0,0,0.55)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  debossLight: { opacity: 0.88, textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: -0.5 }, textShadowRadius: 0.5 },
  debossDark: { opacity: 0.85, textShadowColor: 'rgba(255,255,255,0.35)', textShadowOffset: { width: 0, height: 0.6 }, textShadowRadius: 0.5 },
});
