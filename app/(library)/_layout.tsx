import { Tabs } from 'expo-router';
import { useState } from 'react';
import { Animated, Easing, View, useWindowDimensions } from 'react-native';

import { BottomNav } from '@/components/library/BottomNav';
import { PALETTES } from '@/lib/design';
import { useLibrary } from '@/lib/library';
import { useMotion } from '@/lib/motion';
import { CUSTOM_SHELF_COLUMN, CUSTOM_SHELVES } from '@/lib/types';

/**
 * Moving between the podium and the bookcases is turning your head in one room. The podium and
 * the bookcases (Read, TBR, DNF and up to three of your own, in tab order) are the walls of a room you stand in
 * the middle of, each turned TURN_DEG from the last. Switching tabs turns the view about where you
 * stand: the wall you were facing swings away to one side and the next one swings in, meeting it
 * at the corner between them, nearer at its outer edge and further at the corner, the way a real
 * room looks as you turn. The turn is unhurried and eases in and out like a turn of the head.
 */
const PAN_MS = 1100;
const TURN_DEG = 38;
const STEPS = 24; // the turn is sampled this finely, then smoothed between samples

/**
 * The walls are faces of a many-sided room, seen from its centre. A wall `width` wide, turned
 * TURN_DEG from its neighbours, stands `apothem` away from you, which is also how far the screen
 * is from your eye. Turning by `a` swings a wall to the side, where it is nearer the screen than
 * the wall straight ahead; that is drawn as a grow, which under perspective is exactly the same
 * as bringing it forward, so neighbouring walls meet edge to edge at their corner.
 */
function turnAround(width: number) {
  const step = (TURN_DEG * Math.PI) / 180;
  const apothem = width / 2 / Math.tan(step / 2);
  const inputRange: number[] = [];
  const shift: number[] = [];
  const turn: string[] = [];
  const size: number[] = [];
  for (let i = -STEPS; i <= STEPS; i++) {
    const p = i / STEPS;
    const a = p * step;
    const s = 1 / Math.cos(a);
    inputRange.push(p);
    shift.push(s * apothem * Math.sin(a));
    turn.push(`${(-a * 180) / Math.PI}deg`);
    size.push(s);
  }
  return ({ current }: { current: { progress: Animated.Value } }) => ({
    sceneStyle: {
      backfaceVisibility: 'hidden' as const,
      transform: [
        { perspective: apothem },
        { translateX: current.progress.interpolate({ inputRange, outputRange: shift }) },
        { rotateY: current.progress.interpolate({ inputRange, outputRange: turn }) },
        { scale: current.progress.interpolate({ inputRange, outputRange: size }) },
      ],
    },
  });
}

export default function LibraryLayout() {
  const { library, design } = useLibrary();
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const p = PALETTES[design.palette];
  const { reduced } = useMotion();
  return (
    <View style={{ flex: 1, backgroundColor: p.wall }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
    {/* Mid-turn, the corner between two walls is a little further away than the screen's edge, so
        a sliver shows above and below it: wall above, floor below (well under the floor line). */}
    {height > 0 && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: height * 0.8, bottom: 0, backgroundColor: p.floor }} />}
    <Tabs
      tabBar={(props) => <BottomNav {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: 'transparent' },
        ...(reduced
          ? { animation: 'none' }
          : {
              animation: 'shift',
              sceneStyleInterpolator: turnAround(width),
              transitionSpec: { animation: 'timing', config: { duration: PAN_MS, easing: Easing.bezier(0.42, 0, 0.3, 1) } },
            }),
      }}>
      <Tabs.Screen name="index" options={{ title: 'Library' }} />
      <Tabs.Screen name="read" options={{ title: 'Read' }} />
      <Tabs.Screen name="tbr" options={{ title: 'TBR' }} />
      <Tabs.Screen name="dnf" options={{ title: 'DNF' }} />
      {CUSTOM_SHELVES.map((shelf) => {
        const name = library?.[CUSTOM_SHELF_COLUMN[shelf]];
        return <Tabs.Screen key={shelf} name={shelf} options={{ title: name ?? 'Bookcase', href: name ? undefined : null }} />;
      })}
    </Tabs>
    </View>
  );
}
