import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Design, Palette } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { hasProgress } from '@/lib/queries';
import type { Book } from '@/lib/types';

import { BookCover, OpenBook } from './BookOnPodium';
import { PodiumArt } from './Podium';
import { ReadingStreak } from './ReadingStreak';

const native = Platform.OS !== 'web';

type Props = {
  design: Design;
  palette: Palette;
  reading: Book[];
  settled: Book | null;
  podiumWidth: number;
  onSettle: (book: Book) => void;
  onSettledPress: (book: Book) => void;
  onEmptyPress: () => void;
  /** What the empty podium says; by default, how to start reading a book of your own. */
  emptyText?: string;
  /** Days in the reading streak, shown on a counter hanging from the podium; null hides it. */
  streak?: number | null;
};

/** Podium with the settled book on it and any other in-progress books floating above. */
export function PodiumStage({ design, palette, reading, settled, podiumWidth, onSettle, onSettledPress, onEmptyPress, emptyText, streak = null }: Props) {
  const floating = reading.filter((b) => b.id !== settled?.id);
  const coverW = floating.length > 5 ? 44 : 58;

  return (
    <View style={styles.stage}>
      <View style={styles.floatBand}>
        {floating.map((b, i) => (
          <FloatingBook key={b.id} book={b} index={i} count={floating.length} width={coverW} palette={palette} onPress={() => onSettle(b)} />
        ))}
        {floating.length > 0 && <Text style={styles.hint}>Tap a floating book to read it</Text>}
      </View>

      <View style={{ alignItems: 'center' }}>
        {settled ? (
          <SettledBook key={settled.id} book={settled} palette={palette} podiumWidth={podiumWidth} onPress={() => onSettledPress(settled)} />
        ) : reading.length === 0 ? (
          <Pressable onPress={onEmptyPress} style={[styles.empty, { borderColor: palette.ink }]}>
            <Text style={[styles.emptyText, { color: palette.ink }]}>{emptyText ?? 'The podium is empty.\nOpen a book from your TBR and tap “Start reading”.'}</Text>
          </Pressable>
        ) : null}
        <View style={{ marginTop: -6 }}>
          <PodiumArt design={design} width={podiumWidth} />
          {streak !== null && <ReadingStreak design={design} podiumWidth={podiumWidth} count={streak} />}
        </View>
      </View>
    </View>
  );
}

/** A closed book hovering in an arc above the podium, bobbing gently. */
function FloatingBook({ book, index, count, width, palette, onPress }: { book: Book; index: number; count: number; width: number; palette: Palette; onPress: () => void }) {
  const [bob] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1600 + index * 170, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        Animated.timing(bob, { toValue: 0, duration: 1600 + index * 170, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      ])
    );
    const t = setTimeout(() => loop.start(), index * 260);
    return () => {
      clearTimeout(t);
      loop.stop();
    };
  }, [bob, index]);

  const spread = Math.min(width + 26, 300 / Math.max(1, count));
  const offset = (index - (count - 1) / 2) * spread;
  const lift = Math.abs(index - (count - 1) / 2) * 10; // outer books sit lower: an arc
  const tilt = (index - (count - 1) / 2) * 5;

  return (
    <Animated.View
      style={[
        styles.floater,
        {
          transform: [
            { translateX: offset },
            { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [lift, lift - 9] }) },
            { rotate: `${tilt}deg` },
          ],
        },
      ]}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${book.title}. Tap to put it on the podium`}>
        <BookCover book={book} width={width} palette={palette} />
      </Pressable>
    </Animated.View>
  );
}

/** Drops onto the podium closed, then opens to the saved spot if there is one. */
function SettledBook({ book, palette, podiumWidth, onPress }: { book: Book; palette: Palette; podiumWidth: number; onPress: () => void }) {
  const [drop] = useState(() => new Animated.Value(0));
  const [open] = useState(() => new Animated.Value(0));
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    const anim = Animated.spring(drop, { toValue: 1, friction: 7, tension: 60, useNativeDriver: native });
    anim.start(({ finished }) => {
      if (!finished) return;
      setLanded(true);
      Animated.timing(open, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
    });
    return () => anim.stop();
  }, [drop, open]);

  const showOpen = landed && hasProgress(book);

  return (
    <Animated.View
      style={{
        opacity: drop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
        transform: [
          { translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-170, 0] }) },
          { scale: drop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
        ],
      }}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${book.title}. Tap to log progress`} style={{ alignItems: 'center' }}>
        {showOpen ? (
          <Animated.View style={{ transform: [{ scaleX: open.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }] }}>
            <OpenBook book={book} width={podiumWidth * 0.98} palette={palette} />
          </Animated.View>
        ) : (
          <BookCover book={book} width={podiumWidth * 0.42} palette={palette} />
        )}
      </Pressable>
    </Animated.View>
  );
}


const styles = StyleSheet.create({
  stage: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  floatBand: { flex: 1, minHeight: 130, width: '100%', alignItems: 'center', justifyContent: 'center' },
  floater: { position: 'absolute' },
  hint: { position: 'absolute', top: 4, fontSize: 11, color: '#f6efe2', backgroundColor: 'rgba(20,14,10,0.35)', paddingHorizontal: 8, paddingVertical: 1, borderRadius: 8, overflow: 'hidden', fontFamily: serif, fontStyle: 'italic' },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: 10, marginBottom: 8, maxWidth: 240, backgroundColor: 'rgba(0,0,0,0.15)' },
  emptyText: { fontSize: 12, textAlign: 'center', opacity: 0.9 },
});
