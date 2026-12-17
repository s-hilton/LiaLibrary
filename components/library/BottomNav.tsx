import { router, type Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTrayOpen } from '@/lib/decoratingNow';
import { PALETTES, WOODS } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { customShelves, finishedThisYear } from '@/lib/queries';
import { useTourTarget } from '@/lib/tour';

import { Dagger, DAGGER_VIEW, ENTRY_Y } from './Dagger';

const DAGGER_H = 108;
/** How far below the top edge of the bar the blade goes in. */
const DAGGER_ENTRY_OFFSET = 18;
/** How far the dagger rises above the top of the bar. */
export const DAGGER_RISE = Math.ceil(ENTRY_Y * (DAGGER_H / DAGGER_VIEW.height) - DAGGER_ENTRY_OFFSET);

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

function NavLabel({ label, active, crowded, color, accent, onPress }: { label: string; active: boolean; crowded: boolean; color: string; accent: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tab, crowded && styles.crowdedTab, crowded && label.length > 8 && styles.shrinks]} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={label}>
      {/* With five or six bookcases the labels get smaller, and a long name may wrap onto two lines. */}
      <Text numberOfLines={crowded ? 2 : 1} style={[styles.label, crowded && styles.crowdedLabel, { color, opacity: active ? 1 : 0.7 }]}>
        {label}
      </Text>
      <View style={[styles.underline, { backgroundColor: active ? accent : 'transparent' }]} />
    </Pressable>
  );
}

/**
 * Read · TBR · DNF and up to three bookcases of your own, split evenly either side of the knife, in
 * the same order as the walls you turn between. The knife shows books finished this year.
 */
export function BottomNav({ state, navigateToTab }: TabBarProps) {
  const { library, design, books } = useLibrary();
  const insets = useSafeAreaInsets();
  const palette = PALETTES[design.palette];
  const wood = WOODS[design.wood];
  const active = state.routes[state.index]?.name;
  const count = finishedThisYear(books);
  // While decorating, the tray sits where the dagger would stand: only its Stats label stays.
  const trayOpen = useTrayOpen();
  // The walkthrough points at the bookcase names and at the dagger (lib/tour.tsx).
  const tabsRef = useTourTarget('shelf-tabs');
  const daggerRef = useTourTarget('stats', !trayOpen);
  const ink = '#f6ead2';
  const go = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (route) navigateToTab(route.key);
  };

  const tabs = [
    { name: 'read', label: 'Read' },
    { name: 'tbr', label: 'TBR' },
    { name: 'dnf', label: 'DNF' },
    ...customShelves(library).map((c) => ({ name: c.shelf, label: c.name })),
  ];
  // Split evenly by count: 4 → 2 and 2, 5 → 3 and 2, 6 → 3 and 3 (the extra one goes on the left).
  const half = Math.ceil(tabs.length / 2);
  const crowded = tabs.length > 4;
  const label = (t: (typeof tabs)[number]) => (
    <NavLabel key={t.name} label={t.label} active={active === t.name} crowded={crowded} color={ink} accent={palette.accent} onPress={() => go(t.name)} />
  );

  return (
    <View ref={tabsRef} style={[styles.bar, crowded && styles.crowdedBar, { paddingBottom: bottomRoom(insets.bottom), paddingLeft: insets.left + (crowded ? 2 : 8), paddingRight: insets.right + (crowded ? 2 : 8), backgroundColor: wood.dark, borderTopColor: wood.light }]}>
      <View style={styles.side}>{tabs.slice(0, half).map(label)}</View>
      {/* The dagger is stabbed into the bar; its blade shows this year's count. */}
      {/* Under where the blade goes in, a label so it's clear the dagger opens Stats. */}
      <Pressable onPress={() => router.push('/stats')} style={[styles.gap, crowded ? styles.crowdedGap : styles.daggerGap]} accessibilityElementsHidden importantForAccessibility="no">
        <Text style={[styles.stats, crowded && styles.crowdedLabel, { color: ink }]}>Stats</Text>
      </Pressable>
      {!trayOpen && (
        <Pressable
          ref={daggerRef}
          onPress={() => router.push('/stats')}
          style={[styles.dagger, { top: DAGGER_ENTRY_OFFSET - ENTRY_Y * (DAGGER_H / DAGGER_VIEW.height), marginLeft: -(DAGGER_VIEW.width * (DAGGER_H / DAGGER_VIEW.height)) / 2 }]}
          accessibilityRole="button"
          accessibilityLabel={`${count} books finished this year. Open Stats and Tracking`}>
          <Dagger dagger={design.dagger} count={count} height={DAGGER_H} />
        </Pressable>
      )}
      <View style={styles.side}>{tabs.slice(half).map(label)}</View>
    </View>
  );
}

/**
 * Room under the labels: a little into the home indicator's strip (it's only a thin line, and the
 * labels sit clear of it), so the bar takes no more height than it needs.
 */
const bottomRoom = (inset: number) => (inset > 0 ? Math.round(inset * 0.55) : 4);

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 3, paddingTop: 3, paddingHorizontal: 8 },
  side: { flex: 1, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end' },
  tab: { alignItems: 'center', paddingHorizontal: 6, paddingVertical: 4, maxWidth: 110 },
  crowdedTab: { paddingHorizontal: 3 },
  /** Only longer names give way (wrapping onto a second line); Read, TBR and DNF keep their size. */
  shrinks: { flexShrink: 1 },
  label: { fontFamily: serif, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  crowdedLabel: { fontSize: 12, lineHeight: 14 },
  crowdedBar: { paddingHorizontal: 2 },
  underline: { height: 3, width: 24, borderRadius: 2, marginTop: 2 },
  gap: { alignSelf: 'stretch', justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 0 },
  stats: { fontFamily: serif, fontSize: 13, fontWeight: '700', opacity: 0.85 },
  daggerGap: { width: 70 },
  crowdedGap: { width: 46 },
  dagger: { position: 'absolute', left: '50%', zIndex: 5 },
});
