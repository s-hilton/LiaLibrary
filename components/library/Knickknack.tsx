import { useId } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { shade, type KnickknackKind } from '@/lib/design';

import { isMoreKnick, JAR_LIGHTS, MORE_KNICK_WIDTH, moreKnick, moreKnickDefs } from './KnickknackMore';
import { LiveFlame, useLoop } from './RoomLife';

export const KNICKKNACK_WIDTH: Record<KnickknackKind, number> = {
  candle: 26, plant: 44, bookend: 22, lantern: 34, teacup: 40, crystal: 30, skull: 36, hourglass: 26,
  ...MORE_KNICK_WIDTH,
};

export const KNICKKNACK_HEIGHT = 80;

const BRASS = '#c9a24a';

/** Small decorations that sit on a shelf, drawn on an 80-unit-tall canvas and scaled. */
export function KnickknackArt({ kind, scale = 1, accent }: { kind: KnickknackKind; scale?: number; accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const url = (n: string) => `url(#${id(n)})`;
  const w = KNICKKNACK_WIDTH[kind];
  const h = KNICKKNACK_HEIGHT;
  const cx = w / 2;

  /** A horizontal gradient that makes a flat shape read as a cylinder lit from the left. */
  const cylinder = (name: string, color: string, sheen = 0.45) => (
    <LinearGradient id={id(name)} x1="0" y1="0" x2="1" y2="0">
      <Stop offset="0" stopColor={shade(color, -0.35)} />
      <Stop offset="0.28" stopColor={shade(color, sheen)} />
      <Stop offset="0.5" stopColor={color} />
      <Stop offset="1" stopColor={shade(color, -0.45)} />
    </LinearGradient>
  );
  const glow = (name: string, color: string, strength = 0.7) => (
    <RadialGradient id={id(name)} cx="50%" cy="50%" r="50%">
      <Stop offset="0" stopColor={color} stopOpacity={strength} />
      <Stop offset="1" stopColor={color} stopOpacity={0} />
    </RadialGradient>
  );
  const shadow = <Ellipse cx={cx} cy={h - 1} rx={w / 2 - 1} ry={2.2} fill="#000" opacity={0.35} />;

  return (
    <View style={{ width: w * scale, height: h * scale }}>
    <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`}>
      <Defs>
        {cylinder('wax', '#f4ead7', 0.3)}
        {cylinder('brass', BRASS, 0.6)}
        {cylinder('pot', '#b5583a', 0.35)}
        {cylinder('china', '#f6f1e7', 0.25)}
        {cylinder('iron', '#3a3633', 0.5)}
        {cylinder('wood', '#6e4a2c', 0.4)}
        {glow('flame', '#ffcf5a')}
        {glow('lamp', '#ffb347', 0.85)}
        <LinearGradient id={id('glass')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.15} />
          <Stop offset="0.2" stopColor="#ffffff" stopOpacity={0.55} />
          <Stop offset="0.3" stopColor="#ffffff" stopOpacity={0.1} />
          <Stop offset="1" stopColor="#cfe2ea" stopOpacity={0.35} />
        </LinearGradient>
        <RadialGradient id={id('bone')} cx="38%" cy="30%" r="75%">
          <Stop offset="0" stopColor="#fbf6ea" />
          <Stop offset="0.6" stopColor="#e3d8c0" />
          <Stop offset="1" stopColor="#a8987a" />
        </RadialGradient>
        <LinearGradient id={id('gem')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#e7dcf7" />
          <Stop offset="0.5" stopColor="#a688d3" />
          <Stop offset="1" stopColor="#5d3f8f" />
        </LinearGradient>
        <LinearGradient id={id('leaf')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#8cc063" />
          <Stop offset="1" stopColor="#2f5a26" />
        </LinearGradient>
        <LinearGradient id={id('sand')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#b98a3e" />
          <Stop offset="0.4" stopColor="#f0cd85" />
          <Stop offset="1" stopColor="#a87a32" />
        </LinearGradient>
        {isMoreKnick(kind) && moreKnickDefs(id)}
      </Defs>

      {isMoreKnick(kind) && moreKnick(kind, { w, h, id, accent })}

      {kind === 'candle' && (
        <>
          {shadow}
          <Circle cx={cx} cy={h - 54} r={13} fill={url('flame')} />
          {/* brass dish */}
          <Ellipse cx={cx} cy={h - 8} rx={w / 2 - 1} ry={3.5} fill={url('brass')} />
          <Rect x={cx - 3} y={h - 8} width={6} height={7} fill={url('brass')} />
          <Ellipse cx={cx} cy={h - 2} rx={7} ry={2} fill={url('brass')} />
          {/* wax with a couple of drips */}
          <Rect x={cx - 5} y={h - 40} width={10} height={31} rx={1.5} fill={url('wax')} />
          <Ellipse cx={cx} cy={h - 40} rx={5} ry={1.6} fill="#fffaf0" />
          <Path d={`M${cx - 5} ${h - 39} q 0 7 1.4 9 q 1.4 -2 1 -9 z`} fill="#fbf3e2" />
          <Path d={`M${cx + 2} ${h - 39} q 0.4 4 1.2 5 q 1 -1 0.8 -5 z`} fill="#fbf3e2" />
          {/* wick and flame */}
          <Rect x={cx - 0.5} y={h - 44} width={1} height={4} fill="#2b2018" />
          <Path d={`M${cx} ${h - 60} C ${cx + 4} ${h - 53} ${cx + 3.5} ${h - 45} ${cx} ${h - 44} C ${cx - 3.5} ${h - 45} ${cx - 4} ${h - 53} ${cx} ${h - 60} Z`} fill="#ffb238" />
          <Path d={`M${cx} ${h - 56} C ${cx + 2} ${h - 51} ${cx + 1.8} ${h - 47} ${cx} ${h - 46} C ${cx - 1.8} ${h - 47} ${cx - 2} ${h - 51} ${cx} ${h - 56} Z`} fill="#fff6c8" />
        </>
      )}

      {kind === 'plant' && (
        <>
          {shadow}
          {/* leaves, each with a midrib */}
          {[
            { d: `M${cx} ${h - 24} C ${cx - 18} ${h - 40} ${cx - 21} ${h - 60} ${cx - 5} ${h - 63} C ${cx - 7} ${h - 48} ${cx - 2} ${h - 34} ${cx} ${h - 24}`, rib: `M${cx} ${h - 25} Q ${cx - 10} ${h - 44} ${cx - 6} ${h - 60}`, o: 1 },
            { d: `M${cx} ${h - 24} C ${cx + 18} ${h - 36} ${cx + 21} ${h - 55} ${cx + 6} ${h - 59} C ${cx + 6} ${h - 45} ${cx + 2} ${h - 32} ${cx} ${h - 24}`, rib: `M${cx} ${h - 25} Q ${cx + 10} ${h - 40} ${cx + 6} ${h - 56}`, o: 0.9 },
            { d: `M${cx} ${h - 24} C ${cx - 3} ${h - 42} ${cx + 2} ${h - 60} ${cx} ${h - 72} C ${cx + 6} ${h - 57} ${cx + 5} ${h - 39} ${cx} ${h - 24}`, rib: `M${cx} ${h - 25} Q ${cx + 2} ${h - 48} ${cx + 0.5} ${h - 70}`, o: 1 },
            { d: `M${cx} ${h - 25} C ${cx - 14} ${h - 30} ${cx - 20} ${h - 38} ${cx - 17} ${h - 44} C ${cx - 9} ${h - 40} ${cx - 3} ${h - 32} ${cx} ${h - 25}`, rib: `M${cx} ${h - 25} Q ${cx - 10} ${h - 33} ${cx - 16} ${h - 42}`, o: 0.85 },
          ].map((l, i) => (
            <G key={i} opacity={l.o}>
              <Path d={l.d} fill={url('leaf')} />
              <Path d={l.rib} stroke="#d9efb8" strokeOpacity={0.55} strokeWidth={0.8} fill="none" />
            </G>
          ))}
          {/* terracotta pot (glazed in the room's accent colour) with soil */}
          <Path d={`M${cx - 12} ${h - 22} L${cx + 12} ${h - 22} L${cx + 9} ${h - 1} L${cx - 9} ${h - 1} Z`} fill={url('pot')} />
          <Path d={`M${cx - 12} ${h - 22} L${cx + 12} ${h - 22} L${cx + 9} ${h - 1} L${cx - 9} ${h - 1} Z`} fill={accent} opacity={0.35} />
          <Rect x={cx - 15} y={h - 27} width={30} height={6} rx={1.5} fill={url('pot')} />
          <Rect x={cx - 15} y={h - 27} width={30} height={1.2} fill="#fff" opacity={0.3} />
          <Ellipse cx={cx} cy={h - 26.5} rx={12.5} ry={1.6} fill="#3b2618" />
        </>
      )}

      {kind === 'bookend' && (
        <>
          {shadow}
          <Rect x={1} y={h - 6} width={w - 2} height={6} rx={1} fill={url('brass')} />
          <Rect x={2} y={h * 0.32} width={8} height={h * 0.68 - 5} rx={1.5} fill={url('brass')} />
          <Circle cx={6} cy={h * 0.32} r={5.5} fill={url('brass')} />
          <Circle cx={4.6} cy={h * 0.32 - 1.6} r={1.6} fill="#fff6d0" opacity={0.8} />
          <Rect x={1} y={h - 6} width={w - 2} height={1} fill="#fff6d0" opacity={0.5} />
        </>
      )}

      {kind === 'lantern' && (
        <>
          {shadow}
          <Circle cx={cx} cy={h - 26} r={22} fill={url('lamp')} />
          {/* hanging ring and cap */}
          <Path d={`M${cx - 5} ${h - 53} Q ${cx} ${h - 63} ${cx + 5} ${h - 53}`} stroke={url('iron')} strokeWidth={2.2} fill="none" />
          <Path d={`M4 ${h - 44} L${w - 4} ${h - 44} L${w - 9} ${h - 53} L9 ${h - 53} Z`} fill={url('iron')} />
          {/* lit glass with the flame inside */}
          <Rect x={6} y={h - 44} width={w - 12} height={36} fill="#ffcf72" />
          <Rect x={6} y={h - 44} width={w - 12} height={36} fill={url('lamp')} />
          <Path d={`M${cx} ${h - 33} C ${cx + 3.5} ${h - 27} ${cx + 3} ${h - 21} ${cx} ${h - 19} C ${cx - 3} ${h - 21} ${cx - 3.5} ${h - 27} ${cx} ${h - 33} Z`} fill="#ff9d2e" />
          <Path d={`M${cx} ${h - 29} C ${cx + 1.6} ${h - 26} ${cx + 1.4} ${h - 22} ${cx} ${h - 21} C ${cx - 1.4} ${h - 22} ${cx - 1.6} ${h - 26} ${cx} ${h - 29} Z`} fill="#fff4c0" />
          <Rect x={6} y={h - 44} width={w - 12} height={36} fill={url('glass')} opacity={0.6} />
          {/* frame */}
          {[6, cx - 1, w - 8.5].map((x) => (
            <Rect key={x} x={x} y={h - 44} width={x === cx - 1 ? 2 : 2.5} height={36} fill={url('iron')} />
          ))}
          <Rect x={3} y={h - 9} width={w - 6} height={8} rx={1} fill={url('iron')} />
          <Rect x={3} y={h - 9} width={w - 6} height={1} fill="#fff" opacity={0.2} />
        </>
      )}

      {kind === 'teacup' && (
        <>
          {shadow}
          {/* saucer */}
          <Ellipse cx={cx} cy={h - 4} rx={w / 2 - 1} ry={3.6} fill="#d9cfbd" />
          <Ellipse cx={cx} cy={h - 4.8} rx={w / 2 - 3} ry={2.6} fill="#f3ede1" />
          {/* cup */}
          <Path d={`M${w - 13} ${h - 23} Q ${w - 1} ${h - 23} ${w - 14} ${h - 11}`} stroke="#e8e0d0" strokeWidth={3.4} fill="none" />
          <Path d={`M7 ${h - 27} L${w - 11} ${h - 27} Q ${w - 12} ${h - 7} ${cx - 2} ${h - 7} Q 8 ${h - 7} 7 ${h - 27} Z`} fill={url('china')} />
          <Ellipse cx={cx - 2} cy={h - 27} rx={(w - 18) / 2} ry={2.4} fill="#7a4a2a" />
          <Ellipse cx={cx - 2} cy={h - 27} rx={(w - 18) / 2} ry={2.4} fill="none" stroke="#fffaf0" strokeWidth={0.8} />
          <Rect x={8} y={h - 22} width={w - 20} height={2.6} fill={accent} />
          <Rect x={8} y={h - 22} width={w - 20} height={2.6} fill={url('china')} opacity={0.35} />
        </>
      )}

      {kind === 'crystal' && (
        <>
          {shadow}
          <Ellipse cx={cx} cy={h - 4} rx={w / 2 - 2} ry={4} fill="#5a4a3d" />
          <Ellipse cx={cx} cy={h - 5} rx={w / 2 - 4} ry={2.6} fill="#76624f" />
          {/* main point: lit facet, mid facet, shadow facet */}
          <Path d={`M${cx} ${h - 46} L${cx - 8} ${h - 28} L${cx - 1} ${h - 6} Z`} fill="#d9c8f2" />
          <Path d={`M${cx} ${h - 46} L${cx - 1} ${h - 6} L${cx + 4} ${h - 8} Z`} fill={url('gem')} />
          <Path d={`M${cx} ${h - 46} L${cx + 8} ${h - 28} L${cx + 4} ${h - 8} Z`} fill="#6a4b9c" />
          <Path d={`M${cx - 10} ${h - 24} L${cx - 5} ${h - 16} L${cx - 9} ${h - 6} L${cx - 14} ${h - 14} Z`} fill={url('gem')} />
          <Path d={`M${cx + 9} ${h - 20} L${cx + 13} ${h - 13} L${cx + 10} ${h - 6} L${cx + 6} ${h - 12} Z`} fill="#8f6fbf" />
          <Path d={`M${cx - 1} ${h - 42} L${cx - 5} ${h - 30}`} stroke="#ffffff" strokeOpacity={0.8} strokeWidth={1} />
          <Circle cx={cx - 2} cy={h - 38} r={1.1} fill="#ffffff" />
        </>
      )}

      {kind === 'skull' && (
        <>
          {shadow}
          <Path d={`M6 ${h - 22} Q 6 ${h - 45} ${cx} ${h - 45} Q ${w - 6} ${h - 45} ${w - 6} ${h - 22} L${w - 10} ${h - 14} L10 ${h - 14} Z`} fill={url('bone')} />
          <Rect x={11} y={h - 15} width={w - 22} height={11} rx={3} fill={url('bone')} />
          <Path d={`M${w - 9} ${h - 30} Q ${w - 6} ${h - 22} ${w - 10} ${h - 14}`} stroke="#8f7f63" strokeOpacity={0.6} strokeWidth={1.2} fill="none" />
          <Ellipse cx={cx - 7} cy={h - 27} rx={4.6} ry={5.2} fill="#2b2420" />
          <Ellipse cx={cx + 7} cy={h - 27} rx={4.6} ry={5.2} fill="#2b2420" />
          <Ellipse cx={cx - 7} cy={h - 31.5} rx={3.6} ry={1} fill="#b8a888" opacity={0.6} />
          <Ellipse cx={cx + 7} cy={h - 31.5} rx={3.6} ry={1} fill="#b8a888" opacity={0.6} />
          <Path d={`M${cx} ${h - 21} l -2.2 4.5 h 4.4 z`} fill="#2b2420" />
          {[-6, -2, 2, 6].map((x) => (
            <Rect key={x} x={cx + x - 0.5} y={h - 12} width={1} height={6} fill="#8f8068" />
          ))}
          <Ellipse cx={cx - 5} cy={h - 39} rx={5} ry={2.4} fill="#ffffff" opacity={0.35} />
        </>
      )}

      {kind === 'hourglass' && (
        <>
          {shadow}
          {/* sand, then the glass over it */}
          <Path d={`M8 ${h - 6} L${w - 8} ${h - 6} L${cx} ${h - 16} Z`} fill={url('sand')} />
          <Path d={`M10 ${h - 41} L${w - 10} ${h - 41} L${cx} ${h - 29} Z`} fill={url('sand')} />
          <Rect x={cx - 0.4} y={h - 29} width={0.8} height={13} fill="#e0b867" />
          <Path d={`M6 ${h - 46} L${w - 6} ${h - 46} L${cx + 2} ${h - 25} L${w - 6} ${h - 4} L6 ${h - 4} L${cx - 2} ${h - 25} Z`} fill={url('glass')} />
          <Path d={`M6 ${h - 46} L${w - 6} ${h - 46} L${cx + 2} ${h - 25} L${w - 6} ${h - 4} L6 ${h - 4} L${cx - 2} ${h - 25} Z`} fill="none" stroke="#e8f2f6" strokeOpacity={0.5} strokeWidth={0.6} />
          {/* turned wooden ends and posts */}
          <Rect x={1} y={h - 51} width={w - 2} height={5} rx={1.5} fill={url('wood')} />
          <Rect x={1} y={h - 5} width={w - 2} height={5} rx={1.5} fill={url('wood')} />
          <Rect x={2.5} y={h - 46} width={2} height={42} fill={url('wood')} />
          <Rect x={w - 4.5} y={h - 46} width={2} height={42} fill={url('wood')} />
        </>
      )}
    </Svg>
      {kind === 'candle' && <CandleFlame cx={cx * scale} y={(h - 52) * scale} size={16 * scale} />}
      {kind === 'teacup' && <Steam x={(cx - 1) * scale} y={(h - 29) * scale} scale={scale} />}
      {kind === 'jar_lights' && <JarLights cx={cx * scale} bottom={h * scale} scale={scale} />}
      {(kind === 'moon_lamp' || kind === 'crystal_ball') && <SoftGlow x={cx * scale} y={(h - (kind === 'moon_lamp' ? 22 : 27)) * scale} r={(kind === 'moon_lamp' ? 24 : 20) * scale} color={kind === 'moon_lamp' ? '#fff2b8' : accent} />}
    </View>
  );
}

/** Tiny lights glowing on and off inside a jar. */
function JarLights({ cx, bottom, scale }: { cx: number; bottom: number; scale: number }) {
  const clock = useLoop(3000);
  return (
    <>
      {JAR_LIGHTS.map(([dx, dy], i) => {
        const t = Animated.modulo(Animated.add(clock, (i * 0.29) % 1), 1);
        const r = 1.8 * scale;
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: cx + dx * scale - r,
              top: bottom + dy * scale - r,
              width: r * 2,
              height: r * 2,
              borderRadius: r,
              backgroundColor: '#ffe08a',
              shadowColor: '#ffd060',
              shadowRadius: 4 * scale,
              shadowOpacity: 1,
              opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.45, 1, 0.45] }),
            }}
          />
        );
      })}
    </>
  );
}

/** A soft glow around something lit from within, gently breathing. */
function SoftGlow({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  const t = useLoop(5000);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x - r,
        top: y - r,
        width: r * 2,
        height: r * 2,
        borderRadius: r,
        backgroundColor: color,
        opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.1, 0.22, 0.1] }),
      }}
    />
  );
}

function CandleFlame({ cx, y, size }: { cx: number; y: number; size: number }) {
  const clock = useLoop();
  return <LiveFlame x={cx} y={y} size={size} clock={clock} speed={21} halo={false} />;
}

/** Wisps of steam curling up out of a hot cup and fading. (x, y) is the surface of the drink. */
export function Steam({ x, y, scale }: { x: number; y: number; scale: number }) {
  const clock = useLoop(4200);
  const ww = 8 * scale;
  const wh = 18 * scale;
  return (
    <>
      {[0, 1, 2].map((k) => {
        const t = Animated.modulo(Animated.add(clock, k / 3), 1);
        return (
          <Animated.View
            key={k}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: x - ww / 2 + (k - 1) * 3.5 * scale,
              top: y - wh,
              width: ww,
              height: wh,
              transformOrigin: '50% 100%',
              opacity: t.interpolate({ inputRange: [0, 0.25, 0.7, 1], outputRange: [0, 0.8, 0.4, 0] }),
              transform: [
                { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [2 * scale, -12 * scale] }) },
                { scaleY: t.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.25] }) },
                { scaleX: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.8, 1.2, 1.6] }) },
                { skewX: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [k === 1 ? '-6deg' : '6deg', '0deg', k === 1 ? '10deg' : '-10deg'] }) },
              ],
            }}>
            <Svg width={ww} height={wh} viewBox="0 0 8 18">
              <Path d="M4 18 q 3 -4 0 -8.5 q -3 -4.5 0 -9" stroke="#ffffff" strokeWidth={1.4} fill="none" strokeLinecap="round" />
            </Svg>
          </Animated.View>
        );
      })}
    </>
  );
}
