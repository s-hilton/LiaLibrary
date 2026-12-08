import { Tabs } from 'expo-router';

import { BottomNav } from '@/components/library/BottomNav';
import { useLibrary } from '@/lib/library';

export default function LibraryLayout() {
  const { library } = useLibrary();
  return (
    <Tabs tabBar={(props) => <BottomNav {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Library' }} />
      <Tabs.Screen name="read" options={{ title: 'Read' }} />
      <Tabs.Screen name="tbr" options={{ title: 'TBR' }} />
      <Tabs.Screen name="dnf" options={{ title: 'DNF' }} />
      <Tabs.Screen name="custom" options={{ title: library?.custom_shelf_name ?? 'Bookcase', href: library?.custom_shelf_name ? undefined : null }} />
    </Tabs>
  );
}
