import { useEffect, useId, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { HARDWARE, mute, PALETTES, shade, WOODS, type Design } from '@/lib/design';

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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const u = (n: string) => `url(#${id(n)})`;
  const wood = WOODS[design.door.wood];
  const base = mute(design.door.paint ?? wood.base, design.door.paint ? 0 : 0.05);
  const metal = HARDWARE[design.door.hardware].color;
  const top = design.door.style === 'panel' ? h * 0.08 : design.door.style === 'double' ? w * 0.45 : w * 0.62;
  const panelH = (h - top - h * 0.12) / 2;
  const knobX = side === 'left' ? w - 16 : side === 'right' ? 16 : w - 22;
  const outline = leafPath(design.door.style, w, h, side);
  const panels = [top, top + panelH + h * 0.04];
  return (
    <Svg width={w} height={h}>
      <Defs>
        {/* boards side by side, each a slightly different tone */}
        <LinearGradient id={id('boards')} x1="0" y1="0" x2="1" y2="0">
          {[0, 0.24, 0.25, 0.49, 0.5, 0.74, 0.75, 1].map((o, i) => (
            <Stop key={o} offset={o} stopColor={shade(base, [0.04, -0.02, -0.12, 0.02, -0.1, -0.04, -0.14, -0.2][i])} />
          ))}
        </LinearGradient>
        <LinearGradient id={id('light')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#fff" stopOpacity={0.12} />
          <Stop offset="0.6" stopColor="#000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.3} />
        </LinearGradient>
        <RadialGradient id={id('knob')} cx="35%" cy="35%" r="65%">
          <Stop offset="0" stopColor={shade(metal, 0.6)} />
          <Stop offset="0.45" stopColor={metal} />
          <Stop offset="1" stopColor={shade(metal, -0.5)} />
        </RadialGradient>
        <LinearGradient id={id('strap')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(metal, 0.35)} />
          <Stop offset="0.5" stopColor={metal} />
          <Stop offset="1" stopColor={shade(metal, -0.45)} />
        </LinearGradient>
        <ClipPath id={id('clip')}>
          <Path d={outline} />
        </ClipPath>
      </Defs>
      <Path d={outline} fill={u('boards')} />
      <G clipPath={u('clip')}>
        {/* grain running down each board */}
        <G opacity={0.12}>
          {Array.from({ length: Math.floor(w / 5) }, (_, i) => (
            <Path key={i} d={`M${i * 5 + 2} 0 C ${i * 5 + 4} ${h * 0.3}, ${i * 5} ${h * 0.6}, ${i * 5 + 2.5} ${h}`} stroke={i % 3 ? '#000' : '#fff'} strokeWidth={0.6 + (i % 2) * 0.5} fill="none" />
          ))}
        </G>
        {[0.25, 0.5, 0.75].map((f) => (
          <Rect key={f} x={w * f - 0.5} y={0} width={1.2} height={h} fill="#000" opacity={0.35} />
        ))}
        {/* raised panels: lit top and left bevels, shadowed bottom and right */}
        {panels.map((py) => (
          <G key={py}>
            <Rect x={w * 0.14} y={py} width={w * 0.72} height={panelH} rx={3} fill="#000" opacity={0.12} />
            <Path d={`M${w * 0.14} ${py + panelH} V${py} H${w * 0.86}`} stroke="#000" strokeOpacity={0.4} strokeWidth={3} fill="none" />
            <Path d={`M${w * 0.86} ${py} V${py + panelH} H${w * 0.14}`} stroke="#fff" strokeOpacity={0.14} strokeWidth={3} fill="none" />
            <Rect x={w * 0.2} y={py + 8} width={w * 0.6} height={panelH - 16} rx={2} fill={u('boards')} />
            <Rect x={w * 0.2} y={py + 8} width={w * 0.6} height={panelH - 16} rx={2} fill={u('light')} />
          </G>
        ))}
        <Rect x={0} y={0} width={w} height={h} fill={u('light')} />
      </G>
      <Path d={outline} fill="none" stroke="#000" strokeOpacity={0.45} strokeWidth={2} />
      {side !== 'right' && side !== 'left' && (
        <>
          <Rect x={2} y={h * 0.2} width={24} height={7} rx={2} fill={u('strap')} />
          <Rect x={2} y={h * 0.75} width={24} height={7} rx={2} fill={u('strap')} />
        </>
      )}
      {/* knob with backplate and a soft shadow on the door */}
      <Circle cx={knobX + 1.5} cy={h * 0.55 + 2.5} r={8} fill="#000" opacity={0.3} />
      <Circle cx={knobX} cy={h * 0.55} r={9.5} fill={u('strap')} opacity={0.85} />
      <Circle cx={knobX} cy={h * 0.55} r={6.5} fill={u('knob')} />
      <Circle cx={knobX - 2} cy={h * 0.55 - 2} r={1.6} fill="#fff" opacity={0.7} />
    </Svg>
  );
}

/** Full-screen closed door that swings open, then the view moves through the doorway. */
export function DoorIntro({ design, onDone }: { design: Design; onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const [swing] = useState(() => new Animated.Value(0));
  const [through] = useState(() => new Animated.Value(0));
  const palette = PALETTES[design.palette];
  const doorW = Math.min(width * 0.62, 280);
  const doorH = Math.min(doorW * 2, height * 0.72);
  const double = design.door.style === 'double';
  const leafW = double ? doorW / 2 : doorW;

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.delay(450),
      Animated.timing(swing, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.cubic), useNativeDriver: native }),
      Animated.timing(through, { toValue: 1, duration: 650, easing: Easing.in(Easing.quad), useNativeDriver: native }),
    ]);
    anim.start(({ finished }) => finished && onDone());
    return () => anim.stop();
  }, [swing, through, onDone]);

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
          <Defs>
            <LinearGradient id="doorCasing" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={shade(mute(WOODS[design.door.wood].dark, 0.05), -0.35)} />
              <Stop offset="0.04" stopColor={mute(WOODS[design.door.wood].base, 0.05)} />
              <Stop offset="0.96" stopColor={shade(mute(WOODS[design.door.wood].dark, 0.05), -0.1)} />
              <Stop offset="1" stopColor={shade(mute(WOODS[design.door.wood].dark, 0.05), -0.45)} />
            </LinearGradient>
          </Defs>
          <Path d={outline(design.door.style, doorW + 28, doorH + 14)} fill="url(#doorCasing)" />
        </Svg>
        <View style={{ width: doorW, height: doorH }}>
          <Svg width={doorW} height={doorH} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="doorwayLight" cx="50%" cy="60%" r="70%">
                <Stop offset="0" stopColor="#fff4d6" />
                <Stop offset="0.6" stopColor="#ffd88f" />
                <Stop offset="1" stopColor="#c98a3c" />
              </RadialGradient>
            </Defs>
            <Path d={outline(design.door.style, doorW, doorH)} fill="url(#doorwayLight)" />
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
