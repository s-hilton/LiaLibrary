import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Mask, Path, Rect } from 'react-native-svg';

import { Icon, type IconName } from '@/components/ui';
import { PALETTES } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useFriends } from '@/lib/friends';
import { useLibrary } from '@/lib/library';
import { useTopBarPadding } from '@/lib/safeArea';
import { useTourTarget } from '@/lib/tour';

import { PodiumIcon } from './Podium';

/**
 * The top bar's buttons (podium, add a book, friends, settings) are white whatever the colour scheme,
 * with a soft shadow so they still stand out against a pale wall.
 */
const ICON = '#ffffff';

function IconButton({ name, label, color, onPress, tourRef }: { name: IconName; label: string; color: string; onPress: () => void; tourRef?: ReturnType<typeof useTourTarget> }) {
  return (
    <Pressable ref={tourRef} onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={label} style={styles.iconButton}>
      <Icon name={name} size={26} color={color} />
    </Pressable>
  );
}

/** Material Design's book, on a 24-unit square. */
const BOOK = 'M18 21.98Q18.84 21.98 19.43 21.4Q20.02 20.81 20.02 20.02V3.98Q20.02 3.19 19.43 2.6Q18.84 2.02 18 2.02H12V9L9.52 7.5L6.98 9V2.02H6Q5.16 2.02 4.57 2.6Q3.98 3.19 3.98 3.98V20.02Q3.98 20.81 4.57 21.4Q5.16 21.98 6 21.98Z';
/** A bold plus over the book's bottom-right corner: a little bigger than the stock "book-plus" icon's. */
const PLUS_C = 20;
const PLUS_ARM = 5.2;
const PLUS_W = 2.7;
const plus = (grow = 0) => {
  const a = PLUS_ARM + grow;
  const w = PLUS_W / 2 + grow;
  return `M${PLUS_C - w} ${PLUS_C - a}H${PLUS_C + w}V${PLUS_C - w}H${PLUS_C + a}V${PLUS_C + w}H${PLUS_C + w}V${PLUS_C + a}H${PLUS_C - w}V${PLUS_C + w}H${PLUS_C - a}V${PLUS_C - w}H${PLUS_C - w}Z`;
};

/** Add a book: a book with a plus in front, cut clear of it by a thin gap so it reads over any backdrop. */
function AddBookIcon({ color, size = 26 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 26 26">
      <Defs>
        <Mask id="addBookGap" maskUnits="userSpaceOnUse" x="0" y="0" width="26" height="26">
          <Rect x="0" y="0" width="26" height="26" fill="#fff" />
          <Path d={plus(1.5)} fill="#000" />
        </Mask>
      </Defs>
      <Path d={BOOK} fill={color} mask="url(#addBookGap)" />
      <Path d={plus()} fill={color} />
    </Svg>
  );
}

/** Back to the podium (left) · Discover star (centre) · add book + settings (right). */
export function TopBar({ showHome = true }: { showHome?: boolean }) {
  const { design } = useLibrary();
  const { letters } = useFriends();
  const padding = useTopBarPadding();
  const p = PALETTES[design.palette];
  // The walkthrough points at each of these buttons in turn (lib/tour.tsx).
  const homeRef = useTourTarget('home', showHome);
  const discoverRef = useTourTarget('discover');
  const addRef = useTourTarget('add-book');
  const friendsRef = useTourTarget('friends');
  const settingsRef = useTourTarget('settings');

  return (
    <View style={[styles.bar, padding]}>
      <View style={styles.side}>
        {showHome && (
          // Your own podium's shape, in silhouette.
          <Pressable ref={homeRef} onPress={() => router.navigate('/')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back to the podium" style={styles.iconButton}>
            <PodiumIcon style={design.podium.style} size={26} color={ICON} />
          </Pressable>
        )}
      </View>
      <Pressable
        ref={discoverRef}
        onPress={() => router.push('/discover')}
        accessibilityRole="button"
        accessibilityLabel="Discover new books"
        style={styles.discover}>
        <View style={[styles.star, { backgroundColor: p.accent }]}>
          <Icon name="star-four-points" size={26} color="#fff6d8" />
        </View>
        <Text style={[styles.caption, { color: p.ink }]}>Discover</Text>
      </Pressable>
      <View style={[styles.side, { justifyContent: 'flex-end' }]}>
        <Pressable ref={addRef} onPress={() => router.push('/book/new')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Add a book" style={styles.iconButton}>
          <AddBookIcon color={ICON} />
        </Pressable>
        <Pressable
          ref={friendsRef}
          onPress={() => router.push('/friends')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={letters.length ? `Friends: ${letters.length} ${letters.length === 1 ? 'request' : 'requests'} waiting` : 'Add friends'}
          style={styles.iconButton}>
          <Icon name="account-multiple-plus-outline" size={26} color={ICON} />
          {letters.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{letters.length}</Text>
            </View>
          )}
        </Pressable>
        <IconButton color={ICON} name="cog-outline" label="Settings" tourRef={settingsRef} onPress={() => router.push('/customize')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 6 },
  side: { flex: 1, flexDirection: 'row', gap: 6 },
  iconButton: {
    padding: 6,
    ...(Platform.OS === 'web'
      ? ({ filter: 'drop-shadow(0px 1px 2px rgba(0,0,0,0.55)) drop-shadow(0px 0px 6px rgba(0,0,0,0.25))' } as object)
      : { shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } }),
  },
  badge: { position: 'absolute', top: 0, right: 0, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#a3221d', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  discover: { alignItems: 'center' },
  caption: { fontFamily: serif, fontSize: 12, fontWeight: '700', marginTop: 3 },
  star: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
});
