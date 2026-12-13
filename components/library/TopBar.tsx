import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/ui';
import { PALETTES } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';

import { PodiumIcon } from './Podium';

function IconButton({ name, label, color, onPress }: { name: IconName; label: string; color: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={label} style={styles.iconButton}>
      <Icon name={name} size={26} color={color} />
    </Pressable>
  );
}

/** Back to the podium (left) · Discover star (centre) · add book + settings (right). */
export function TopBar({ showHome = true }: { showHome?: boolean }) {
  const { design } = useLibrary();
  const insets = useSafeAreaInsets();
  const p = PALETTES[design.palette];

  return (
    <View style={[styles.bar, { paddingTop: insets.top + 6 }]}>
      <View style={styles.side}>
        {showHome && (
          // Your own podium's shape, in silhouette.
          <Pressable onPress={() => router.navigate('/')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back to the podium" style={styles.iconButton}>
            <PodiumIcon style={design.podium.style} size={26} color={p.ink} />
          </Pressable>
        )}
      </View>
      <Pressable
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
        <IconButton color={p.ink} name="book-plus" label="Add a book" onPress={() => router.push('/book/new')} />
        <IconButton color={p.ink} name="cog-outline" label="Settings" onPress={() => router.push('/customize')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 6 },
  side: { flex: 1, flexDirection: 'row', gap: 6 },
  iconButton: { padding: 6 },
  discover: { alignItems: 'center' },
  caption: { fontFamily: serif, fontSize: 12, fontWeight: '700', marginTop: 3 },
  star: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
});
