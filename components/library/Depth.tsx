// A layer of the scene. Every layer comes toward the reader as they step in, far layers less
// than near ones, so the room feels deep. Layers never follow the mouse or the phone's tilt.
import { useIsFocused } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useMotion } from '@/lib/motion';

type Props = {
  /** Scale at rest. */
  scale?: number;
  /** How much larger the layer starts while the reader walks in through the door (0.2 = 20%). */
  enterZoom?: number;
  /** How much larger the layer starts each time its screen comes into view. */
  arriveZoom?: number;
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function Depth({ scale = 1, enterZoom = 0, arriveZoom = 0, fill, style, children }: Props) {
  const { entrance, reduced } = useMotion();
  const arrive = useArrival(arriveZoom > 0 && !reduced);

  if (reduced) return <Animated.View pointerEvents="box-none" style={[fill && StyleSheet.absoluteFill, scale !== 1 && { transform: [{ scale }] }, style]}>{children}</Animated.View>;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        fill && StyleSheet.absoluteFill,
        style,
        {
          transform: [
            { scale },
            { scale: entrance.interpolate({ inputRange: [0, 1], outputRange: [1 + enterZoom, 1] }) },
            { scale: arrive.interpolate({ inputRange: [0, 1], outputRange: [1 + arriveZoom, 1] }) },
          ],
        },
      ]}>
      {children}
    </Animated.View>
  );
}

/** 0 → 1 each time the screen comes into view (a short step forward into it). */
export function useArrival(enabled = true) {
  const focused = useIsFocused();
  const [arrive] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!focused || !enabled) return;
    arrive.setValue(0);
    const anim = Animated.timing(arrive, { toValue: 1, duration: 750, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    anim.start();
    return () => anim.stop();
  }, [focused, enabled, arrive]);
  return arrive;
}
