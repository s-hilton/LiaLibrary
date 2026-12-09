import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { HARDWARE, PALETTES, shade, WOODS, type Design } from '@/lib/design';

const native = Platform.OS !== 'web';

function leafPath(style: string, w: number, h: number, side: 'full' | 'left' | 'right') {
  if (style === 'arched') return `M0 ${h} L0 ${w / 2} A ${w / 2} ${w / 2} 0 0 1 ${w} ${w / 2} L${w} ${h} Z`;
  if (style === 'gothic') return `M0 ${h} L0 ${w * 0.6} Q 0 ${w * 0.15} ${w / 2} 0 Q ${w} ${w * 0.15} ${w} ${w * 0.6} L${w} ${h} Z`;
  if (style === 'double') {
    // each leaf is half of a gently arched pair
    return side === 'left'
      ? `M0 ${h} L0 ${w * 0.35} Q ${w * 0.4} ${w * 0.05} ${w} 0 L${w} ${h} Z`
      : `M0 0 Q ${w * 0.6} ${w * 0.05} ${w} ${w * 0.35} L${w} ${h} L0 ${h} Z`;
  }
  return `M0 0 L${w} 0 L${w} ${h} L0 ${h} Z`;
}

/** Outline of the whole doorway (both leaves together for double doors). */
function outline(style: string, w: number, h: number) {
  if (style === 'double') return `M0 ${h} L0 ${w * 0.175} Q ${w * 0.2} ${w * 0.025} ${w / 2} 0 Q ${w * 0.8} ${w * 0.025} ${w} ${w * 0.175} L${w} ${h} Z`;
  return leafPath(style, w, h, 'full');
}

function Leaf({ design, w, h, side }: { design: Design; w: number; h: number; side: 'full' | 'left' | 'right' }) {
  const wood = WOODS[design.door.wood];
  const base = design.door.paint ?? wood.base;
  const dark = shade(base, -0.25);
  const metal = HARDWARE[design.door.hardware].color;
  const top = design.door.style === 'panel' ? h * 0.08 : design.door.style === 'double' ? w * 0.45 : w * 0.62;
  const panelH = (h - top - h * 0.12) / 2;
  const knobX = side === 'left' ? w - 16 : side === 'right' ? 16 : w - 22;
  return (
    <Svg width={w} height={h}>
      <Path d={leafPath(design.door.style, w, h, side)} fill={base} stroke={dark} strokeWidth={3} />
      {/* vertical planks */}
      {[0.25, 0.5, 0.75].map((f) => (
        <Rect key={f} x={w * f} y={top * 0.6} width={1.5} height={h - top * 0.6} fill={dark} opacity={0.35} />
      ))}
      <Rect x={w * 0.14} y={top} width={w * 0.72} height={panelH} rx={4} fill="none" stroke={dark} strokeWidth={3} />
      <Rect x={w * 0.14} y={top + panelH + h * 0.04} width={w * 0.72} height={panelH} rx={4} fill="none" stroke={dark} strokeWidth={3} />
      {side !== 'right' && side !== 'left' && (
        <>
          <Rect x={2} y={h * 0.2} width={22} height={7} rx={2} fill={metal} />
          <Rect x={2} y={h * 0.75} width={22} height={7} rx={2} fill={metal} />
        </>
      )}
      <Circle cx={knobX} cy={h * 0.55} r={7} fill={metal} stroke={shade(metal, -0.3)} strokeWidth={1.5} />
    </Svg>
  );
}

/** Full-screen closed door that swings open, then the view moves through the doorway. */
export function DoorIntro({ design, onDone, onThrough }: { design: Design; onDone: () => void; onThrough?: () => void }) {
  const { width, height } = useWindowDimensions();
  const [swing] = useState(() => new Animated.Value(0));
  const [through] = useState(() => new Animated.Value(0));
  const palette = PALETTES[design.palette];
  const doorW = Math.min(width * 0.62, 280);
  const doorH = Math.min(doorW * 2, height * 0.72);
  const double = design.door.style === 'double';
  const leafW = double ? doorW / 2 : doorW;

  useEffect(() => {
    const open = Animated.sequence([
      Animated.delay(450),
      Animated.timing(swing, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.cubic), useNativeDriver: native }),
    ]);
    const walk = Animated.timing(through, { toValue: 1, duration: 650, easing: Easing.in(Easing.quad), useNativeDriver: native });
    open.start(({ finished }) => {
      if (!finished) return;
      onThrough?.(); // the room starts coming toward the reader as they pass the door
      walk.start(({ finished: done }) => done && onDone());
    });
    return () => {
      open.stop();
      walk.stop();
    };
  }, [swing, through, onDone, onThrough]);

  const leftRot = swing.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-108deg'] });
  const rightRot = swing.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '108deg'] });
  const hinge = (rot: Animated.AnimatedInterpolation<string>, from: 'left' | 'right') => ({
    transform: [
      { perspective: 1200 },
      { translateX: from === 'left' ? -leafW / 2 : leafW / 2 },
      { rotateY: rot },
      { translateX: from === 'left' ? leafW / 2 : -leafW / 2 },
    ],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        {
          backgroundColor: palette.wall,
          opacity: through.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 0.85, 0] }),
          transform: [{ scale: through.interpolate({ inputRange: [0, 1], outputRange: [1, 3.2] }) }],
        },
      ]}>
      <View style={[styles.floor, { backgroundColor: palette.floor }]} />
      <View style={[styles.frame, { width: doorW + 28, height: doorH + 14 }]}>
        <Svg width={doorW + 28} height={doorH + 14} style={StyleSheet.absoluteFill}>
          <Path d={outline(design.door.style, doorW + 28, doorH + 14)} fill={shade(WOODS[design.door.wood].dark, -0.1)} />
        </Svg>
        <View style={{ width: doorW, height: doorH }}>
          <Svg width={doorW} height={doorH} style={StyleSheet.absoluteFill}>
            <Path d={outline(design.door.style, doorW, doorH)} fill="#ffe3a8" />
          </Svg>
          {double ? (
            <View style={{ flexDirection: 'row' }}>
              <Animated.View style={hinge(leftRot, 'left')}>
                <Leaf design={design} w={leafW} h={doorH} side="left" />
              </Animated.View>
              <Animated.View style={hinge(rightRot, 'right')}>
                <Leaf design={design} w={leafW} h={doorH} side="right" />
              </Animated.View>
            </View>
          ) : (
            <Animated.View style={hinge(leftRot, 'left')}>
              <Leaf design={design} w={leafW} h={doorH} side="full" />
            </Animated.View>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

/** A static door, for previews in setup and customization. */
export function DoorPreview({ design, width }: { design: Design; width: number }) {
  const h = width * 2;
  if (design.door.style === 'double') {
    return (
      <View style={{ flexDirection: 'row' }}>
        <Leaf design={design} w={width / 2} h={h} side="left" />
        <Leaf design={design} w={width / 2} h={h} side="right" />
      </View>
    );
  }
  return <Leaf design={design} w={width} h={h} side="full" />;
}

const styles = StyleSheet.create({
  overlay: { zIndex: 100, alignItems: 'center', justifyContent: 'center' },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '18%' },
  frame: { alignItems: 'center', justifyContent: 'flex-end', marginTop: '6%' },
});
