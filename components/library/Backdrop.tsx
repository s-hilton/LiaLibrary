import { useId, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { PALETTES, shade, WOODS, type Design } from '@/lib/design';

/** Seeded pseudo-random numbers so stars and stones stay put between renders. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

/** The room behind the podium. `floorY` is where the wall meets the floor (the podium stands there). */
export function Backdrop({ design, width: W, height: H, floorY }: { design: Design; width: number; height: number; floorY: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const p = PALETTES[design.palette];
  const wood = WOODS[design.wood];
  const cx = W / 2;
  const wainTop = floorY - Math.min(110, H * 0.13);
  const featureTop = Math.max(90, H * 0.1);
  const featureBottom = wainTop - 4;
  const fw = Math.min(W * 0.56, 340);

  let feature: ReactNode = null;
  switch (design.backdrop) {
    case 'hearth': {
      const w = Math.min(W * 0.78, 440);
      const h = Math.min((floorY - featureTop) * 0.62, 280);
      const x = cx - w / 2;
      const y = floorY - h;
      const r = rng(7);
      const stones: ReactNode[] = [];
      for (let row = 0; row < Math.ceil(h / 22); row++)
        for (let col = 0; col < Math.ceil(w / 34) + 1; col++) {
          const sx = x + col * 34 - (row % 2) * 17;
          if (sx > x + w - 8 || sx + 30 < x) continue;
          stones.push(<Rect key={`${row}-${col}`} x={Math.max(x, sx)} y={y + row * 22} width={Math.min(30, x + w - Math.max(x, sx))} height={19} rx={4} fill={shade('#8b8178', (r() - 0.5) * 0.25)} />);
        }
      const ow = w * 0.52;
      const oh = h * 0.62;
      feature = (
        <G>
          <Rect x={x - 6} y={y - 6} width={w + 12} height={h + 6} fill="#5f5750" />
          {stones}
          <Path d={`M${cx - ow / 2} ${floorY} L${cx - ow / 2} ${floorY - oh + ow * 0.2} Q ${cx} ${floorY - oh - ow * 0.15} ${cx + ow / 2} ${floorY - oh + ow * 0.2} L${cx + ow / 2} ${floorY} Z`} fill="#1a1210" />
          <Ellipse cx={cx} cy={floorY - 10} rx={ow * 0.42} ry={oh * 0.5} fill={`url(#${id('fire')})`} />
          {[-0.22, 0, 0.2].map((f, i) => (
            <Path key={i} d={`M${cx + ow * f - 16} ${floorY - 8} Q ${cx + ow * f - 20} ${floorY - 40 - i * 8} ${cx + ow * f} ${floorY - 62 - i * 10} Q ${cx + ow * f + 4} ${floorY - 36} ${cx + ow * f + 16} ${floorY - 8} Z`} fill={i === 1 ? '#ffb347' : '#ff7a2f'} opacity={0.9} />
          ))}
          <Path d={`M${cx - 8} ${floorY - 8} Q ${cx - 10} ${floorY - 30} ${cx} ${floorY - 44} Q ${cx + 6} ${floorY - 26} ${cx + 8} ${floorY - 8} Z`} fill="#fff1a8" />
          <Rect x={cx - ow * 0.36} y={floorY - 12} width={ow * 0.72} height={8} rx={4} fill="#4a2c1a" />
          {/* mantel with candles */}
          <Rect x={x - 22} y={y - 18} width={w + 44} height={16} rx={3} fill={wood.base} stroke={wood.dark} />
          <Rect x={x - 14} y={y - 4} width={w + 28} height={6} fill={wood.dark} />
          {[x + 20, x + w - 30, cx - w * 0.28, cx + w * 0.24].map((cxx, i) => (
            <G key={i}>
              <Rect x={cxx} y={y - 18 - 26 - (i % 2) * 8} width={9} height={26 + (i % 2) * 8} rx={2} fill="#f4ead7" />
              <Ellipse cx={cxx + 4.5} cy={y - 18 - 32 - (i % 2) * 8} rx={3.5} ry={6} fill="#ffcf5a" />
            </G>
          ))}
        </G>
      );
      break;
    }
    case 'arched_window':
    case 'starry': {
      const starry = design.backdrop === 'starry';
      const w = starry ? fw * 0.72 : fw;
      const x = cx - w / 2;
      const y = featureTop;
      const h = featureBottom - y;
      const arch = `M${x} ${y + h} L${x} ${y + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} L${x + w} ${y + h} Z`;
      const r = rng(starry ? 3 : 11);
      const stars = Array.from({ length: starry ? 46 : 18 }, (_, i) => (
        <Circle key={i} cx={x + r() * w} cy={y + r() * h * 0.75} r={r() * (starry ? 1.8 : 1.2) + 0.4} fill="#fffbe8" opacity={0.5 + r() * 0.5} />
      ));
      feature = (
        <G>
          <Path d={arch} fill={`url(#${id('sky')})`} />
          {stars}
          <Circle cx={x + w * 0.7} cy={y + w * 0.35} r={w * 0.11} fill="#fff6d5" />
          {starry && <Circle cx={x + w * 0.7 + w * 0.05} cy={y + w * 0.33} r={w * 0.1} fill="#2a2350" />}
          {starry && (
            <Path d={`M${x} ${y + h} L${x} ${y + h * 0.78} L${x + w * 0.15} ${y + h * 0.78} L${x + w * 0.15} ${y + h * 0.7} L${x + w * 0.22} ${y + h * 0.62} L${x + w * 0.29} ${y + h * 0.7} L${x + w * 0.29} ${y + h * 0.78} L${x + w * 0.62} ${y + h * 0.78} L${x + w * 0.62} ${y + h * 0.66} L${x + w * 0.7} ${y + h * 0.56} L${x + w * 0.78} ${y + h * 0.66} L${x + w * 0.78} ${y + h * 0.8} L${x + w} ${y + h * 0.8} L${x + w} ${y + h} Z`} fill="#1b1638" opacity={0.85} />
          )}
          {/* mullions */}
          <Line x1={cx} y1={y} x2={cx} y2={y + h} stroke={wood.dark} strokeWidth={5} />
          {[0.38, 0.62, 0.84].map((f) => (
            <Line key={f} x1={x} y1={y + h * f} x2={x + w} y2={y + h * f} stroke={wood.dark} strokeWidth={4} />
          ))}
          <Path d={arch} fill="none" stroke={wood.base} strokeWidth={12} />
          <Path d={arch} fill="none" stroke={wood.light} strokeWidth={2} strokeOpacity={0.6} />
          <Rect x={x - 14} y={y + h - 4} width={w + 28} height={12} rx={2} fill={wood.base} stroke={wood.dark} />
          {/* curtains */}
          {[-1, 1].map((side) => (
            <Path
              key={side}
              d={side < 0
                ? `M${x - 30} ${y - 8} Q ${x + w * 0.12} ${y + h * 0.4} ${x - 6} ${y + h} L${x - 40} ${y + h} Q ${x - 46} ${y + h * 0.5} ${x - 30} ${y - 8} Z`
                : `M${x + w + 30} ${y - 8} Q ${x + w - w * 0.12} ${y + h * 0.4} ${x + w + 6} ${y + h} L${x + w + 40} ${y + h} Q ${x + w + 46} ${y + h * 0.5} ${x + w + 30} ${y - 8} Z`}
              fill={p.accent}
              opacity={0.92}
            />
          ))}
          <Rect x={x - 48} y={y - 14} width={w + 96} height={8} rx={4} fill={wood.dark} />
          {starry &&
            Array.from({ length: 9 }, (_, i) => {
              const bx = x - 40 + ((w + 80) / 9) * i;
              return <Path key={i} d={`M${bx} ${y - 6} l${(w + 80) / 18} 20 l${(w + 80) / 18} -20 Z`} fill={PALETTES[design.palette].spines[i % 7]} />;
            })}
          {!starry && <Sconces x={x - 70} x2={x + w + 70} y={y + h * 0.45} />}
        </G>
      );
      break;
    }
    case 'forest': {
      const rr = Math.min(fw * 0.5, (featureBottom - featureTop) * 0.5);
      const cy = featureTop + rr + 6;
      const r = rng(5);
      feature = (
        <G>
          <Circle cx={cx} cy={cy} r={rr} fill={`url(#${id('sky')})`} />
          {[0, 1, 2].map((layer) =>
            Array.from({ length: 7 }, (_, i) => {
              const tx = cx - rr + (i / 6) * rr * 2 + (layer * 13) % 20 - 10;
              const th = rr * (0.7 - layer * 0.12) * (0.8 + r() * 0.4);
              const base = cy + rr * (0.9 - layer * 0.08);
              return <Path key={`${layer}-${i}`} d={`M${tx} ${base - th} L${tx + th * 0.32} ${base} L${tx - th * 0.32} ${base} Z`} fill={shade('#2f4a2a', -0.15 * layer + 0.1)} />;
            })
          )}
          {Array.from({ length: 14 }, (_, i) => (
            <Circle key={i} cx={cx - rr * 0.8 + r() * rr * 1.6} cy={cy - rr * 0.2 + r() * rr * 0.9} r={1.8} fill="#f7f39a" opacity={0.85} />
          ))}
          <Circle cx={cx} cy={cy} r={rr} fill="none" stroke={wood.base} strokeWidth={14} />
          <Circle cx={cx} cy={cy} r={rr - 7} fill="none" stroke={wood.dark} strokeWidth={2} />
          {[0, 45, 90, 135].map((a) => (
            <Line key={a} x1={cx + Math.cos((a * Math.PI) / 180) * rr} y1={cy + Math.sin((a * Math.PI) / 180) * rr} x2={cx - Math.cos((a * Math.PI) / 180) * rr} y2={cy - Math.sin((a * Math.PI) / 180) * rr} stroke={wood.dark} strokeWidth={3} />
          ))}
          {/* trailing vines from the ceiling corners */}
          {[-1, 1].map((side) => {
            const sx = side < 0 ? 0 : W;
            return (
              <G key={side}>
                <Path d={`M${sx} 40 Q ${sx + side * -60} ${H * 0.25} ${sx + side * -24} ${H * 0.48}`} stroke="#3d6630" strokeWidth={3} fill="none" />
                {Array.from({ length: 8 }, (_, i) => {
                  const t = (i + 1) / 9;
                  const lx = sx + side * -(60 * Math.sin(t * Math.PI) * 0.9 + 6);
                  const ly = 40 + t * (H * 0.44);
                  return <Ellipse key={i} cx={lx + (i % 2 ? 8 : -8)} cy={ly} rx={8} ry={4} fill={i % 2 ? '#5f8a3e' : '#4f7a3a'} rotation={i % 2 ? 30 : -30} origin={`${lx}, ${ly}`} />;
                })}
              </G>
            );
          })}
        </G>
      );
      break;
    }
    case 'rose_window': {
      const rr = Math.min(fw * 0.42, (featureBottom - featureTop) * 0.34);
      const cy = featureTop + rr + 30;
      const jewels = ['#a3263c', '#2c4f9e', '#6b2a8c', '#c9a24a', '#1f7a5a', '#b5452f', '#2c4f9e', '#8c2a6e'];
      const petals = Array.from({ length: 12 }, (_, i) => {
        const a0 = (i / 12) * Math.PI * 2;
        const a1 = ((i + 1) / 12) * Math.PI * 2;
        return (
          <Path key={i} d={`M${cx} ${cy} L${cx + Math.cos(a0) * rr} ${cy + Math.sin(a0) * rr} A ${rr} ${rr} 0 0 1 ${cx + Math.cos(a1) * rr} ${cy + Math.sin(a1) * rr} Z`} fill={jewels[i % jewels.length]} stroke="#1a1418" strokeWidth={2.5} />
        );
      });
      const archW = rr * 2 + 60;
      const ax = cx - archW / 2;
      feature = (
        <G>
          <Path d={`M${ax} ${featureBottom} L${ax} ${cy} Q ${ax} ${featureTop - 30} ${cx} ${featureTop - 40} Q ${ax + archW} ${featureTop - 30} ${ax + archW} ${cy} L${ax + archW} ${featureBottom} Z`} fill={shade(p.wall, -0.25)} stroke={shade(p.wallTrim, -0.2)} strokeWidth={6} />
          <G opacity={0.92}>{petals}</G>
          {Array.from({ length: 12 }, (_, i) => {
            const a = ((i + 0.5) / 12) * Math.PI * 2;
            return <Circle key={i} cx={cx + Math.cos(a) * rr * 0.62} cy={cy + Math.sin(a) * rr * 0.62} r={rr * 0.13} fill="#f0d27a" opacity={0.75} stroke="#1a1418" strokeWidth={2} />;
          })}
          <Circle cx={cx} cy={cy} r={rr * 0.22} fill="#f6e3a1" stroke="#1a1418" strokeWidth={3} />
          <Circle cx={cx} cy={cy} r={rr} fill="none" stroke="#3a2f2a" strokeWidth={8} />
          {/* tall lancet windows below */}
          {[-1, 0, 1].map((k) => {
            const lw = rr * 0.32;
            const lx = cx + k * rr * 0.6 - lw / 2;
            const ly = cy + rr + 16;
            return <Path key={k} d={`M${lx} ${featureBottom - 6} L${lx} ${ly + lw} Q ${lx + lw / 2} ${ly - lw * 0.3} ${lx + lw} ${ly + lw} L${lx + lw} ${featureBottom - 6} Z`} fill={jewels[(k + 4) % 8]} opacity={0.8} stroke="#1a1418" strokeWidth={2} />;
          })}
          <Sconces x={ax - 50} x2={ax + archW + 50} y={cy + rr * 0.4} tall />
        </G>
      );
      break;
    }
    case 'gallery': {
      const w = Math.min(W * 0.8, 520);
      const x = cx - w / 2;
      const y = featureTop + 20;
      const h = Math.min(featureBottom - y - 10, w * 0.6);
      feature = (
        <G>
          <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('day')})`} />
          <Path d={`M${x} ${y + h * 0.72} Q ${x + w * 0.25} ${y + h * 0.55} ${x + w * 0.5} ${y + h * 0.7} T ${x + w} ${y + h * 0.62} L${x + w} ${y + h} L${x} ${y + h} Z`} fill="#b9c8b0" />
          <Path d={`M${x} ${y + h * 0.82} Q ${x + w * 0.3} ${y + h * 0.7} ${x + w * 0.6} ${y + h * 0.84} T ${x + w} ${y + h * 0.78} L${x + w} ${y + h} L${x} ${y + h} Z`} fill="#94a88c" />
          <Circle cx={x + w * 0.8} cy={y + h * 0.25} r={h * 0.08} fill="#fff7dc" opacity={0.9} />
          {[1 / 3, 2 / 3].map((f) => (
            <Rect key={f} x={x + w * f - 3} y={y} width={6} height={h} fill="#e9e6df" />
          ))}
          <Rect x={x} y={y} width={w} height={h} fill="none" stroke="#e9e6df" strokeWidth={10} />
          <Rect x={x - 12} y={y + h} width={w + 24} height={8} fill="#d8d2c6" />
          {/* pendant lamp */}
          <Line x1={cx} y1={0} x2={cx} y2={y - 26} stroke="#3f4547" strokeWidth={2} />
          <Path d={`M${cx - 26} ${y - 8} Q ${cx} ${y - 44} ${cx + 26} ${y - 8} Z`} fill="#3f4547" />
          <Ellipse cx={cx} cy={y - 7} rx={10} ry={4} fill="#fff3c4" />
        </G>
      );
      break;
    }
  }

  // Floorboards converge towards a vanishing point above the podium.
  const boards = Array.from({ length: 15 }, (_, i) => {
    const bx = -W * 0.4 + (i / 14) * W * 1.8;
    return <Line key={i} x1={cx + (bx - cx) * 0.35} y1={floorY} x2={bx} y2={H} stroke={shade(p.floor, -0.25)} strokeWidth={1.2} />;
  });

  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={id('wall')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(p.wall, -0.25)} />
          <Stop offset="1" stopColor={p.wall} />
        </LinearGradient>
        <LinearGradient id={id('floor')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(p.floor, -0.3)} />
          <Stop offset="1" stopColor={p.floor} />
        </LinearGradient>
        <LinearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={design.backdrop === 'forest' ? '#2a3d5c' : '#1a1f3d'} />
          <Stop offset="1" stopColor={design.backdrop === 'forest' ? '#c97b5a' : design.backdrop === 'starry' ? '#5a4a8c' : '#3b4f7a'} />
        </LinearGradient>
        <LinearGradient id={id('day')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#bcd6e8" />
          <Stop offset="1" stopColor="#eef3f4" />
        </LinearGradient>
        <RadialGradient id={id('fire')} cx="50%" cy="80%" r="60%">
          <Stop offset="0" stopColor="#ffd36b" stopOpacity={0.95} />
          <Stop offset="1" stopColor="#ff5a1f" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={id('glow')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#ffe6a8" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#ffe6a8" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={id('vignette')} cx="50%" cy="55%" r="75%">
          <Stop offset="0.55" stopColor="#000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.45} />
        </RadialGradient>
      </Defs>

      <Rect x={0} y={0} width={W} height={floorY} fill={`url(#${id('wall')})`} />
      {feature}

      {/* wainscoting */}
      <Rect x={0} y={wainTop} width={W} height={floorY - wainTop} fill={shade(p.wallTrim, -0.15)} />
      <Rect x={0} y={wainTop} width={W} height={6} fill={shade(p.wallTrim, 0.1)} />
      {Array.from({ length: Math.ceil(W / 90) }, (_, i) => (
        <Rect key={i} x={i * 90 + 10} y={wainTop + 16} width={70} height={floorY - wainTop - 28} rx={3} fill="none" stroke={shade(p.wallTrim, -0.35)} strokeWidth={2} />
      ))}

      {/* floor, boards, rug */}
      <Rect x={0} y={floorY} width={W} height={H - floorY} fill={`url(#${id('floor')})`} />
      {boards}
      <Rect x={0} y={floorY} width={W} height={5} fill={shade(p.floor, -0.45)} />
      <Ellipse cx={cx} cy={floorY + (H - floorY) * 0.42} rx={Math.min(W * 0.42, 300)} ry={(H - floorY) * 0.3} fill={shade(p.accent, -0.25)} />
      <Ellipse cx={cx} cy={floorY + (H - floorY) * 0.42} rx={Math.min(W * 0.42, 300) - 10} ry={(H - floorY) * 0.3 - 6} fill="none" stroke={shade(p.accent, 0.3)} strokeWidth={3} strokeDasharray="10 6" />

      {/* light pooling on the podium, darker corners */}
      <Ellipse cx={cx} cy={floorY - H * 0.12} rx={W * 0.45} ry={H * 0.32} fill={`url(#${id('glow')})`} />
      <Rect x={0} y={0} width={W} height={H} fill={`url(#${id('vignette')})`} />
    </Svg>
  );
}

function Sconces({ x, x2, y, tall }: { x: number; x2: number; y: number; tall?: boolean }) {
  return (
    <G>
      {[x, x2].map((sx) => (
        <G key={sx}>
          <Path d={`M${sx - 3} ${y} L${sx + 3} ${y} L${sx + 2} ${y + 18} L${sx - 2} ${y + 18} Z`} fill="#8a6a2a" />
          <Path d={`M${sx - 16} ${y + 18} L${sx + 16} ${y + 18} L${sx + 10} ${y + 24} L${sx - 10} ${y + 24} Z`} fill="#b08d47" />
          {(tall ? [-10, 0, 10] : [0]).map((dx) => (
            <G key={dx}>
              <Rect x={sx + dx - 3} y={y - 4 - (dx === 0 ? 6 : 0)} width={6} height={22 + (dx === 0 ? 6 : 0)} fill="#f4ead7" />
              <Ellipse cx={sx + dx} cy={y - 10 - (dx === 0 ? 6 : 0)} rx={3} ry={6} fill="#ffcf5a" />
              <Circle cx={sx + dx} cy={y - 10 - (dx === 0 ? 6 : 0)} r={14} fill="#ffcf5a" opacity={0.12} />
            </G>
          ))}
        </G>
      ))}
    </G>
  );
}

/** A small framed preview of the backdrop that sizes itself to its container. */
export function BackdropPreview({ design, height = 190 }: { design: Design; height?: number }) {
  const [width, setWidth] = useState(0);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height, borderRadius: 10, overflow: 'hidden' }}>
      {width > 0 && <Backdrop design={design} width={width} height={height * 1.25} floorY={height * 0.82} />}
    </View>
  );
}
