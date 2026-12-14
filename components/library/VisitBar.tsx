import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PALETTES, shade, type Design } from '@/lib/design';
import { useLibrary } from '@/lib/library';
import type { ShelfKey } from '@/lib/types';

import { DoorPreview } from './Door';
import { PodiumIcon } from './Podium';

/** Where you are in a friend's library: their podium room, or one of their bookcases. */
export type Where = 'podium' | ShelfKey;

export function goHome() {
  if (router.canDismiss()) router.dismissAll();
  router.navigate('/');
}

/** Across the top while visiting: your door home, their podium, and their bookcases. */
export function VisitBar({ design, where, cases, onGo }: { design: Design; where: Where; cases: { shelf: ShelfKey; label: string }[]; onGo: (w: Where) => void }) {
  const insets = useSafeAreaInsets();
  const p = PALETTES[design.palette];
  const chip = (on: boolean) => [styles.chip, { borderColor: on ? p.accent : p.ink + '66', backgroundColor: on ? p.accent : shade(p.wallTrim, -0.25) + 'cc' }];
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 6, paddingLeft: insets.left + 8, paddingRight: insets.right + 8 }]}>
      <HomeDoor />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Pressable onPress={() => onGo('podium')} style={chip(where === 'podium')} accessibilityRole="tab" accessibilityState={{ selected: where === 'podium' }} accessibilityLabel="Their podium room">
          <PodiumIcon style={design.podium.style} size={20} color={where === 'podium' ? '#fff' : p.ink} />
        </Pressable>
        {cases.map((c) => {
          const on = where === c.shelf;
          return (
            <Pressable key={c.shelf} onPress={() => onGo(c.shelf)} style={chip(on)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={{ color: on ? '#fff' : p.ink, fontWeight: '600' }} numberOfLines={1}>{c.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Home to your own library: a tiny copy of your own front door. */
function HomeDoor() {
  const { design } = useLibrary();
  return (
    <Pressable onPress={goHome} hitSlop={12} accessibilityRole="button" accessibilityLabel="Go home to your own library" style={styles.homeDoor}>
      <DoorPreview design={{ ...design, door: { ...design.door, plaque: 'none' } }} width={13} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 6 },
  homeDoor: { paddingHorizontal: 6, paddingVertical: 2 },
  chips: { gap: 6, alignItems: 'center', paddingRight: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, minHeight: 34 },
});
