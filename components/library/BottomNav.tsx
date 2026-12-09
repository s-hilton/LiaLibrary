import { router, type Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PALETTES, WOODS } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { finishedThisYear } from '@/lib/queries';

import { Dagger, DAGGER_VIEW, ENTRY_Y } from './Dagger';

const DAGGER_H = 108;
/** How far below the top edge of the bar the blade goes in. */
const DAGGER_ENTRY_OFFSET = 18;
/** How far the dagger rises above the top of the bar. */
export const DAGGER_RISE = Math.ceil(ENTRY_Y * (DAGGER_H / DAGGER_VIEW.height) - DAGGER_ENTRY_OFFSET);

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

function NavLabel({ label, active, color, accent, onPress }: { label: string; active: boolean; color: string; accent: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: active }}>
      <Text numberOfLines={1} style={[styles.label, { color, opacity: active ? 1 : 0.7 }]}>
        {label}
      </Text>
      <View style={[styles.underline, { backgroundColor: active ? accent : 'transparent' }]} />
    </Pressable>
  );
}

/** Read · TBR · [knife] · DNF · (your bookcase). The knife shows books finished this year. */
export function BottomNav({ state, navigateToTab }: TabBarProps) {
  const { library, design, books } = useLibrary();
  const insets = useSafeAreaInsets();
  const palette = PALETTES[design.palette];
  const wood = WOODS[design.wood];
  const active = state.routes[state.index]?.name;
  const count = finishedThisYear(books);
  const ink = '#f6ead2';
  const go = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (route) navigateToTab(route.key);
  };

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 6, backgroundColor: wood.dark, borderTopColor: wood.light }]}>
      <View style={styles.side}>
        <NavLabel label="Read" active={active === 'read'} color={ink} accent={palette.accent} onPress={() => go('read')} />
        <NavLabel label="TBR" active={active === 'tbr'} color={ink} accent={palette.accent} onPress={() => go('tbr')} />
      </View>
      {/* The dagger is stabbed into the bar; its blade shows this year's count. */}
      <View style={styles.daggerGap} />
      <Pressable
        onPress={() => router.push('/stats')}
        style={[styles.dagger, { top: DAGGER_ENTRY_OFFSET - ENTRY_Y * (DAGGER_H / DAGGER_VIEW.height), marginLeft: -(DAGGER_VIEW.width * (DAGGER_H / DAGGER_VIEW.height)) / 2 }]}
        accessibilityRole="button"
        accessibilityLabel={`${count} books finished this year. Open Stats and Tracking`}>
        <Dagger dagger={design.dagger} count={count} height={DAGGER_H} />
      </Pressable>
      <View style={styles.side}>
        <NavLabel label="DNF" active={active === 'dnf'} color={ink} accent={palette.accent} onPress={() => go('dnf')} />
        {library?.custom_shelf_name ? <NavLabel label={library.custom_shelf_name} active={active === 'custom'} color={ink} accent={palette.accent} onPress={() => go('custom')} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 3, paddingTop: 8, paddingHorizontal: 8 },
  side: { flex: 1, flexDirection: 'row', justifyContent: 'space-around' },
  tab: { alignItems: 'center', paddingHorizontal: 6, paddingVertical: 6, maxWidth: 110 },
  label: { fontFamily: serif, fontSize: 16, fontWeight: '700' },
  underline: { height: 3, width: 24, borderRadius: 2, marginTop: 4 },
  daggerGap: { width: 70 },
  dagger: { position: 'absolute', left: '50%', zIndex: 5 },
});
