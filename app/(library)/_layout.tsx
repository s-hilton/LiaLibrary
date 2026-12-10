import { Tabs } from 'expo-router';
import { Animated, Easing, useWindowDimensions } from 'react-native';

import { BottomNav } from '@/components/library/BottomNav';
import { useLibrary } from '@/lib/library';
import { useMotion } from '@/lib/motion';

/**
 * Moving between the podium and the bookcases pans across the room, like a camera turning to
 * look along the wall: the rooms sit side by side in tab order (the podium, then Read, TBR, DNF
 * and your own bookcase), and the view slides smoothly from one to the next, easing in and out.
 * The turn is unhurried and the ease is gentle, the way your head turns from one bookcase to the
 * next, so the shelves read as walls of one room rather than separate pages.
 */
const PAN_MS = 1400;

function panAcross(width: number) {
  return ({ current }: { current: { progress: Animated.Value } }) => ({
    sceneStyle: {
      transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-width, 0, width] }) }],
    },
  });
}

export default function LibraryLayout() {
  const { library } = useLibrary();
  const { width } = useWindowDimensions();
  const { reduced } = useMotion();
  return (
    <Tabs
      tabBar={(props) => <BottomNav {...props} />}
      screenOptions={{
        headerShown: false,
        ...(reduced
          ? { animation: 'none' }
          : {
              animation: 'shift',
              sceneStyleInterpolator: panAcross(width),
              transitionSpec: { animation: 'timing', config: { duration: PAN_MS, easing: Easing.bezier(0.45, 0, 0.25, 1) } },
            }),
      }}>
      <Tabs.Screen name="index" options={{ title: 'Library' }} />
      <Tabs.Screen name="read" options={{ title: 'Read' }} />
      <Tabs.Screen name="tbr" options={{ title: 'TBR' }} />
      <Tabs.Screen name="dnf" options={{ title: 'DNF' }} />
      <Tabs.Screen name="custom" options={{ title: library?.custom_shelf_name ?? 'Bookcase', href: library?.custom_shelf_name ? undefined : null }} />
    </Tabs>
  );
}
