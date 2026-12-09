// A layer of the scene at some depth. Far layers slide against the way the reader looks and near
// layers slide with it, so the room feels deep. Every layer comes toward the reader as they step in.
import { useIsFocused } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useMotion } from '@/lib/motion';

type Props = {
  /** How far the layer slides at a full look, in px. Positive for far layers, negative for near ones. */
  depth: number;
  /** Scale at rest: far layers are drawn a little larger so their edges never show as they slide. */
  scale?: number;
  /** How much larger the layer starts while the reader walks in through the door (0.2 = 20%). */
  enterZoom?: number;
  /** How much larger the layer starts each time its screen comes into view. */
  arriveZoom?: number;
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function Depth({ depth, scale = 1, enterZoom = 0, arriveZoom = 0, fill, style, children }: Props) {
  const { look, entrance, reduced } = useMotion();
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
            { translateX: Animated.multiply(look.x, -depth) },
            { translateY: Animated.multiply(look.y, -depth) },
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
