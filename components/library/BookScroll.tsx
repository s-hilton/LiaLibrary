// A rolled-up paper scroll in the corner of a bookcase screen. Tapping it unrolls a list of
// every book on that bookcase: cover, title, author, spice level, release date, whether you own
// it or it's signed, and on the Read bookcase your star rating.
import { router } from 'expo-router';
import { useState } from 'react';
import { Animated, Easing, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { SignedMark } from '@/components/BookRow';
import { Flames, Icon, Stars } from '@/components/ui';
import { PALETTES, shade, WOODS, type Design } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useKeptScroll } from '@/lib/useKeptScroll';
import { isReleased, justReleased, releaseLabel, useToday } from '@/lib/releases';
import type { Book } from '@/lib/types';

import { BookCover } from './BookOnPodium';
import { DAGGER_RISE } from './BottomNav';

const PAPER = '#f4e4c1';
const PAPER_EDGE = '#d6b980';
const INK = '#4a3218';
const ROLL = 24; // roller thickness
const STRETCH_MS = 340; // the rolled scroll straightens and stretches into the two rollers
const UNROLL_MS = 600; // then the top roller climbs, unrolling the sheet
const ICON = 64;
const LIFT = DAGGER_RISE + 8; // the open scroll sits above the dagger standing in the bottom bar

/** The scroll, closed in the corner or unrolled into a list. Fills its parent, which must be the screen's root view. */
/**
 * `keepAs` names the list's kept scroll when the title alone wouldn't tell it apart (a friend's
 * bookcase). `onBookPress` replaces opening a book's page (a friend's book shows its details instead).
 */
export function BookScroll({ books, title, keepAs, design, width, height, onBookPress }: { books: Book[]; title: string; keepAs?: string; design: Design; width: number; height: number; onBookPress?: (b: Book) => void }) {
  const [open, setOpen] = useState(false);
  const { ref: listRef, onScroll: onListScroll, onContentSizeChange: onListSize } = useKeptScroll<FlatList<Book>>(`book-list:${keepAs ?? title}`);
  const today = useToday();
  const [stretch] = useState(() => new Animated.Value(0));
  const [unroll] = useState(() => new Animated.Value(0));
  const palette = PALETTES[design.palette];
  const knob = WOODS[design.wood];

  const panelW = Math.min(width - 24, 440);
  const panelH = Math.max(ROLL * 2 + 120, height - 12 - LIFT);

  const show = () => {
    setOpen(true);
    Animated.sequence([
      Animated.timing(stretch, { toValue: 1, duration: STRETCH_MS, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
      Animated.timing(unroll, { toValue: 1, duration: UNROLL_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
    ]).start();
  };
  const hide = () =>
    Animated.sequence([
      Animated.timing(unroll, { toValue: 0, duration: UNROLL_MS * 0.7, easing: Easing.in(Easing.cubic), useNativeDriver: false }),
      Animated.timing(stretch, { toValue: 0, duration: STRETCH_MS * 0.8, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
    ]).start(({ finished }) => {
      if (finished) setOpen(false);
    });

  if (!open) {
    return (
      <Pressable onPress={show} style={styles.closed} accessibilityRole="button" accessibilityLabel={`Open the list of books on ${title}`} hitSlop={6}>
        <RolledScroll ribbon={palette.accent} knob={knob.dark} />
      </Pressable>
    );
  }

  // While stretching, the closed roll (two rollers pressed together) starts small, tilted and down in the
  // corner where the icon was, then straightens, rises above the dagger and widens to full width.
  const rolledH = ROLL * 2;
  const iconCentre = 12 + ICON / 2; // distance of the icon's centre from the bottom
  const startScaleX = Math.min(1, (ICON - 8) / panelW);
  const startScaleY = 0.45;
  const panelMotion = {
    transformOrigin: 'right bottom',
    transform: [
      { translateY: stretch.interpolate({ inputRange: [0, 1], outputRange: [LIFT - iconCentre + (rolledH * startScaleY) / 2, 0] }) },
      { translateX: stretch.interpolate({ inputRange: [0, 1], outputRange: [-4, 0] }) },
      { rotate: stretch.interpolate({ inputRange: [0, 1], outputRange: ['-28deg', '0deg'] }) },
      { scaleX: stretch.interpolate({ inputRange: [0, 1], outputRange: [startScaleX, 1] }) },
      { scaleY: stretch.interpolate({ inputRange: [0, 1], outputRange: [startScaleY, 1] }) },
    ],
  } as const;
  // The surface of the top roller turns as it climbs: a full unroll spins it many times over.
  const spin = Animated.modulo(unroll.interpolate({ inputRange: [0, 1], outputRange: [0, 96] }), STRIPE);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, { opacity: stretch }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={hide} accessibilityLabel="Close the book list" />
      </Animated.View>
      <Animated.View
        style={[
          styles.panel,
          { bottom: LIFT, width: panelW, height: unroll.interpolate({ inputRange: [0, 1], outputRange: [rolledH, panelH] }) },
          panelMotion,
        ]}>
        <Roller width={panelW} knob={knob.dark} spin={spin} />
        <View style={styles.paper}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heading} numberOfLines={1}>{title}</Text>
              <Text style={styles.count}>{books.length} {books.length === 1 ? 'book' : 'books'}</Text>
            </View>
            <Pressable onPress={hide} hitSlop={10} accessibilityRole="button" accessibilityLabel="Roll up the book list">
              <Icon name="close" size={22} color={INK} />
            </Pressable>
          </View>
          <View style={styles.rule} />
          <FlatList
            ref={listRef}
            onScroll={onListScroll}
            onContentSizeChange={onListSize}
            scrollEventThrottle={16}
            data={books}
            keyExtractor={(b) => b.id}
            contentContainerStyle={{ paddingBottom: 8 }}
            ItemSeparatorComponent={() => <View style={styles.divider} />}
            ListEmptyComponent={<Text style={styles.empty}>No books on this shelf yet.</Text>}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => (onBookPress ? onBookPress(item) : router.push({ pathname: '/book/[id]', params: { id: item.id } }))}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: shade(PAPER, -0.06) }]}
                accessibilityRole="button"
                accessibilityLabel={`${item.title}${item.author ? ` by ${item.author}` : ''}${item.owned ? ', owned' : ''}${item.signed ? ', signed' : ''}${item.status === 'read' && item.rating != null ? `, rated ${item.rating} of 5` : ''}`}>
                <BookCover book={item} width={40} palette={palette} />
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.title, { flexShrink: 1 }]} numberOfLines={2}>{item.title}</Text>
                    {item.signed && <SignedMark size={16} />}
                  </View>
                  <Text style={styles.author} numberOfLines={1}>{item.author || 'Unknown author'}</Text>
                  {item.status === 'read' && item.rating != null && (
                    <View style={styles.spice}>
                      <Stars value={item.rating} size={13} />
                    </View>
                  )}
                  <View style={styles.spice}>
                    {item.spice ? <Flames value={item.spice} size={13} /> : <Text style={styles.noSpice}>{item.spice === 0 ? 'No spice' : 'Spice not rated yet'}</Text>}
                  </View>
                  {!!item.release_date && (
                    justReleased(item, today) ? (
                      <Text style={[styles.release, styles.upcoming]} numberOfLines={1}>Out now! · {releaseLabel(item.release_date, today)}</Text>
                    ) : isReleased(item.release_date, today) ? (
                      <Text style={styles.release} numberOfLines={1}>{releaseLabel(item.release_date, today)}</Text>
                    ) : (
                      <Text style={[styles.release, styles.upcoming]} numberOfLines={1}>Not out yet · {releaseLabel(item.release_date, today)}</Text>
                    )
                  )}
                </View>
                {item.owned && <Icon name="bookshelf" size={20} color={INK} accessibilityLabel="Owned" />}
              </Pressable>
            )}
          />
        </View>
        <Roller width={panelW} knob={knob.dark} bottom />
      </Animated.View>
      {/* the sealed roll fades as it straightens out into the rollers */}
      <Animated.View pointerEvents="none" style={[styles.closed, { opacity: stretch.interpolate({ inputRange: [0, 0.35], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
        <RolledScroll ribbon={palette.accent} knob={knob.dark} />
      </Animated.View>
    </View>
  );
}

const STRIPE = 6; // spacing of the paper-layer lines that travel round a turning roller

/** A paper roll with wooden knobs at both ends. Given `spin`, the layer lines on the roll travel round it so it looks to turn. */
function Roller({ width, knob, bottom, spin }: { width: number; knob: string; bottom?: boolean; spin?: Animated.AnimatedInterpolation<number> }) {
  const w = width + 20;
  return (
    <View style={[styles.roller, { width: w, marginLeft: -10 }]}>
      <Svg width={w} height={ROLL}>
        <Defs>
          <LinearGradient id={bottom ? 'rollB' : 'rollT'} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={shade(PAPER_EDGE, -0.15)} />
            <Stop offset="0.35" stopColor={PAPER} />
            <Stop offset="1" stopColor={shade(PAPER_EDGE, -0.3)} />
          </LinearGradient>
        </Defs>
        <Rect x={9} y={2} width={w - 18} height={ROLL - 4} rx={(ROLL - 4) / 2} fill={`url(#${bottom ? 'rollB' : 'rollT'})`} />
        {[9, w - 9].map((x) => (
          <G key={x}>
            <Ellipse cx={x} cy={ROLL / 2} rx={7} ry={ROLL / 2 - 1} fill={knob} />
            <Ellipse cx={x} cy={ROLL / 2 - 2} rx={3} ry={4} fill={shade(knob, 0.35)} opacity={0.7} />
          </G>
        ))}
      </Svg>
      <View pointerEvents="none" style={[styles.turn, { width: w - 36 }]}>
        <Animated.View style={{ transform: [{ translateY: spin ? Animated.add(spin, -STRIPE) : -STRIPE / 2 }] }}>
          {Array.from({ length: Math.ceil(ROLL / STRIPE) + 2 }, (_, i) => (
            <View key={i} style={styles.layer} />
          ))}
        </Animated.View>
      </View>
    </View>
  );
}

/** The closed scroll: a rolled sheet tied with a ribbon and a wax seal. */
function RolledScroll({ ribbon, knob }: { ribbon: string; knob: string }) {
  return (
    <Svg width={64} height={64} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="rolled" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={PAPER} />
          <Stop offset="0.45" stopColor="#fbf0d8" />
          <Stop offset="1" stopColor={shade(PAPER_EDGE, -0.2)} />
        </LinearGradient>
      </Defs>
      <Ellipse cx={33} cy={54} rx={24} ry={4} fill="#000" opacity={0.25} />
      <G transform="rotate(-28 32 34)">
        {/* the curl of loose paper peeking from the roll */}
        <Path d="M10 38 Q 6 46 14 47 L 50 47 Q 44 44 46 38 Z" fill={shade(PAPER, -0.05)} stroke={PAPER_EDGE} strokeWidth={0.8} />
        <Rect x={8} y={26} width={48} height={14} rx={7} fill="url(#rolled)" stroke={PAPER_EDGE} strokeWidth={0.8} />
        {[8, 56].map((x) => (
          <G key={x}>
            <Ellipse cx={x} cy={33} rx={3.5} ry={7} fill={knob} />
            <Circle cx={x} cy={33} r={1.6} fill={shade(knob, 0.4)} />
          </G>
        ))}
        {/* ribbon and wax seal */}
        <Rect x={29} y={25} width={6} height={16} fill={ribbon} />
        <Path d="M32 40 L 28 50 L 31 48 Z M32 40 L 36 50 L 33 48 Z" fill={ribbon} />
        <Circle cx={32} cy={33} r={5} fill={shade(ribbon, -0.25)} />
        <Circle cx={32} cy={33} r={3} fill="none" stroke={shade(ribbon, 0.25)} strokeWidth={0.8} />
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  closed: { position: 'absolute', right: 12, bottom: 12 },
  dim: { backgroundColor: 'rgba(20, 12, 6, 0.35)' },
  panel: { position: 'absolute', right: 12, overflow: 'visible' },
  roller: { height: ROLL, zIndex: 2 },
  turn: { position: 'absolute', left: 18, top: 3, height: ROLL - 6, overflow: 'hidden', borderRadius: (ROLL - 6) / 2 },
  layer: { height: STRIPE, borderBottomWidth: 1, borderColor: shade(PAPER_EDGE, -0.35), opacity: 0.5 },
  paper: {
    flex: 1,
    marginVertical: -ROLL / 2, // the sheet runs into both rolls
    paddingTop: ROLL / 2 + 8,
    paddingBottom: ROLL / 2,
    paddingHorizontal: 14,
    backgroundColor: PAPER,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: PAPER_EDGE,
    overflow: 'hidden',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heading: { fontFamily: serif, fontSize: 22, fontWeight: '700', color: INK },
  count: { fontSize: 12, color: INK, opacity: 0.7 },
  rule: { height: 2, backgroundColor: INK, opacity: 0.25, marginTop: 8, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderRadius: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: serif, fontSize: 16, fontWeight: '700', color: INK },
  author: { fontSize: 13, color: INK, opacity: 0.75, marginTop: 1 },
  spice: { marginTop: 3, flexDirection: 'row' },
  release: { fontSize: 11, color: INK, opacity: 0.7, marginTop: 2 },
  upcoming: { opacity: 1, fontWeight: '700', color: '#8a1f3c' },
  noSpice: { fontSize: 11, color: INK, opacity: 0.5, fontStyle: 'italic' },
  divider: { height: 1, borderBottomWidth: 1, borderColor: INK, borderStyle: 'dashed', opacity: 0.2 },
  empty: { color: INK, opacity: 0.7, textAlign: 'center', marginTop: 20, fontStyle: 'italic' },
});
