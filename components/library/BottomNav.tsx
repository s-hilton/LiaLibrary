import { router, type Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui';
import { PALETTES, shade, WOODS } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { finishedThisYear } from '@/lib/queries';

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
      <Pressable
        onPress={() => router.push('/stats')}
        style={[styles.knife, { backgroundColor: palette.accent, borderColor: shade(palette.accent, -0.3) }]}
        accessibilityRole="button"
        accessibilityLabel={`${count} books finished this year. Open Stats and Tracking`}>
        <Icon name="knife" size={22} color="#fff" />
        <Text style={styles.count}>{count}</Text>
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
  knife: { width: 62, height: 62, borderRadius: 31, borderWidth: 3, alignItems: 'center', justifyContent: 'center', marginTop: -28, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 6 },
  count: { color: '#fff', fontWeight: '800', fontSize: 13, marginTop: -2 },
});
