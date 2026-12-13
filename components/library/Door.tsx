import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Mask, Path, Rect, Stop } from 'react-native-svg';

import { PALETTES, shade, WOODS, type Design } from '@/lib/design';
import { useMotion } from '@/lib/motion';

import { DoorLeaf, doorwayPath, WallPlaque } from './DoorArt';

const native = Platform.OS !== 'web';
const SWING_DEG = 108; // how far the door swings open

/**
 * Full-screen closed door that swings open onto your room, then the view moves through the doorway.
 * The doorway is a hole in the wall, so the room already drawn behind it shows through.
 */
export function DoorIntro({ design, name, onDone, onThrough }: { design: Design; name: string; onDone: () => void; onThrough?: () => void }) {
  const { width, height } = useWindowDimensions();
  const { hold } = useMotion();
  const [swing] = useState(() => new Animated.Value(0));
  const [through] = useState(() => new Animated.Value(0));
  const palette = PALETTES[design.palette];
  const doorW = Math.min(width * 0.62, 280);
  const doorH = Math.min(doorW * 2, height * 0.72);
  const double = design.door.style === 'double';
  const leafW = double ? doorW / 2 : doorW;
  // The frame stands on the floor, a little below the middle of the screen.
  const frameW = doorW + 28;
  const frameH = doorH + 14;
  const frameX = (width - frameW) / 2;
  const frameY = Math.max(0, (height - frameH) / 2 + height * 0.04);
  const doorX = (width - doorW) / 2;
  const doorY = frameY + frameH - doorH;
  const floorY = frameY + frameH;
  const unit = doorW / 200;
  const plaqueW = Math.min(doorW * 0.62, 190);

  useEffect(() => {
    hold(); // the room behind the door waits where the walk in starts, so it doesn't jump when you step through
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
  }, [swing, through, onDone, onThrough, hold]);

  const leftRot = swing.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `-${SWING_DEG}deg`] });
  const rightRot = swing.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${SWING_DEG}deg`] });
  const hinge = (rot: Animated.AnimatedInterpolation<string>, from: 'left' | 'right') => ({
    transform: [
      { perspective: 1200 },
      { translateX: from === 'left' ? -leafW / 2 : leafW / 2 },
      { rotateY: rot },
      { translateX: from === 'left' ? leafW / 2 : -leafW / 2 },
    ],
  });
  const frameWood = shade(WOODS[design.door.wood].dark, -0.1);
  const outline = doorwayPath;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        {
          opacity: through.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 0.85, 0] }),
          transform: [{ scale: through.interpolate({ inputRange: [0, 1], outputRange: [1, 3.2] }) }],
        },
      ]}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <Mask id="doorway" maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={height}>
            <Rect x={0} y={0} width={width} height={height} fill="#fff" />
            <G transform={`translate(${doorX} ${doorY})`}>
              <Path d={outline(design.door.style, doorW, doorH)} fill="#000" />
            </G>
          </Mask>
        </Defs>
        <G mask="url(#doorway)">
          <Rect x={0} y={0} width={width} height={floorY} fill={palette.wall} />
          <Rect x={0} y={floorY} width={width} height={Math.max(0, height - floorY)} fill={palette.floor} />
          {/* the shadow the frame casts on the wall, then the moulded frame (architrave) itself */}
          <G transform={`translate(${frameX + 5} ${frameY + 6})`}>
            <Path d={outline(design.door.style, frameW, frameH)} fill="#000" opacity={0.22} />
          </G>
          <G transform={`translate(${frameX} ${frameY})`}>
            <Path d={outline(design.door.style, frameW, frameH)} fill={frameWood} />
            <Path d={outline(design.door.style, frameW, frameH)} fill="url(#frameLight)" />
          </G>
          <G transform={`translate(${frameX + 5} ${frameY + 5})`}>
            <Path d={outline(design.door.style, frameW - 10, frameH - 5)} fill="none" stroke="#fff3d6" strokeOpacity={0.18} strokeWidth={1.5} />
          </G>
          <G transform={`translate(${doorX - 5} ${doorY - 5})`}>
            <Path d={outline(design.door.style, doorW + 10, doorH + 5)} fill={shade(frameWood, -0.25)} />
          </G>
          {/* a stone step under the door */}
          <Rect x={frameX - 10} y={floorY - 3} width={frameW + 20} height={10} rx={2} fill="#8a8277" />
          <Rect x={frameX - 10} y={floorY - 3} width={frameW + 20} height={2.5} fill="#fff" opacity={0.25} />
          <Rect x={frameX - 10} y={floorY + 7} width={frameW + 20} height={4} fill="#000" opacity={0.25} />
        </G>
        <Defs>
          <LinearGradient id="frameLight" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#fff6e0" stopOpacity={0.18} />
            <Stop offset="0.5" stopColor="#fff6e0" stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.3} />
          </LinearGradient>
        </Defs>
        {/* a little shadow just inside the frame, so the room reads as beyond the doorway */}
        <G transform={`translate(${doorX} ${doorY})`}>
          <Path d={outline(design.door.style, doorW, doorH)} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={6} />
        </G>
      </Svg>
      {/* a double door's name plaque is fixed to the wall above it */}
      {double && design.door.plaque !== 'none' && (
        <View style={{ position: 'absolute', left: (width - plaqueW) / 2, top: Math.max(4, frameY - plaqueW * 0.26 - 14) }}>
          <WallPlaque door={design.door} name={name} w={plaqueW} />
        </View>
      )}
      <View style={{ position: 'absolute', left: doorX, top: doorY, width: doorW, height: doorH, flexDirection: 'row' }}>
        {double ? (
          <>
            <Animated.View style={hinge(leftRot, 'left')}>
              <TwoSided door={design.door} w={leafW} h={doorH} side="left" u={unit} name={name} swing={swing} />
            </Animated.View>
            <Animated.View style={hinge(rightRot, 'right')}>
              <TwoSided door={design.door} w={leafW} h={doorH} side="right" u={unit} name={name} swing={swing} />
            </Animated.View>
          </>
        ) : (
          <Animated.View style={hinge(leftRot, 'left')}>
            <TwoSided door={design.door} w={leafW} h={doorH} side="full" u={unit} name={name} swing={swing} />
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
}

/**
 * A leaf as it swings: its front, and once it turns past side-on, its back (no plaque or knocker,
 * just the handle), so nothing shows through mirrored.
 */
function TwoSided({ door, w, h, side, u, name, swing }: { door: Design['door']; w: number; h: number; side: 'full' | 'left' | 'right'; u: number; name: string; swing: Animated.Value }) {
  const back = { ...door, plaque: 'none' as const, knocker: 'none' as const };
  // Side-on at 90° of the 108° swing: the front gives way to the back there.
  const edge = 90 / SWING_DEG;
  return (
    <View style={{ width: w, height: h }}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: swing.interpolate({ inputRange: [0, edge, edge + 0.001, 1], outputRange: [1, 1, 0, 0] }) }]}>
        <DoorLeaf door={door} w={w} h={h} side={side} u={u} name={name} />
      </Animated.View>
      {/* seen from behind, the turn itself mirrors it: hinges stay on the hinge edge, the handle on the latch edge */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: swing.interpolate({ inputRange: [0, edge, edge + 0.001, 1], outputRange: [0, 0, 1, 1] }) }]}>
        <DoorLeaf door={back} w={w} h={h} side={side} u={u} name={name} />
      </Animated.View>
    </View>
  );
}

/** A static door, for previews in setup and customization; a double door's plaque shows above it. */
export function DoorPreview({ design, width, name = '' }: { design: Design; width: number; name?: string }) {
  const h = width * 2;
  const u = width / 200;
  if (design.door.style === 'double') {
    return (
      <View style={{ alignItems: 'center', gap: Math.max(4, width * 0.05) }}>
        {design.door.plaque !== 'none' && <WallPlaque door={design.door} name={name} w={width * 0.62} />}
        <View style={{ flexDirection: 'row' }}>
          <DoorLeaf door={design.door} w={width / 2} h={h} side="left" u={u} name={name} />
          <DoorLeaf door={design.door} w={width / 2} h={h} side="right" u={u} name={name} />
        </View>
      </View>
    );
  }
  return <DoorLeaf door={design.door} w={width} h={h} side="full" u={u} name={name} />;
}

const styles = StyleSheet.create({
  overlay: { zIndex: 100 },
});
