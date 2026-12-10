import { useId, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { PALETTES, shade, WOODS, type Design } from '@/lib/design';

import { Texture, texturePattern } from './materials';

/** Seeded pseudo-random numbers so stars and stones stay put between renders. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

/**
 * The room behind the podium. `floorY` is where the wall meets the floor (the podium stands there).
 * With `live`, the parts that RoomLife animates (the fire's flames, the forest's trees) are left out
 * so the moving copies drawn over the top are the only ones. With `bare`, it is just the room
 * (wall, panelling and floor) with no window, fireplace or rug: the bookcase screens stand in it.
 */
export function Backdrop({ design, width: W, height: H, floorY, live, bare }: { design: Design; width: number; height: number; floorY: number; live?: boolean; bare?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const p = PALETTES[design.palette];
  const wood = WOODS[design.wood];
  const cx = W / 2;
  const wainTop = floorY - Math.min(110, H * 0.13);
  const featureTop = Math.max(90, H * 0.1);
  const featureBottom = wainTop - 4;
  const fw = Math.min(W * 0.56, 340);

  const standsOnFloor = design.backdrop === 'hearth';
  let feature: ReactNode = null;
  let decoClip = '';
  let glass = ''; // the window's glass, for reflections and the shadow of its recess
  switch (bare ? null : design.backdrop) {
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
          const sw = Math.min(30, x + w - Math.max(x, sx));
          const sy = y + row * 22;
          stones.push(
            <G key={`${row}-${col}`}>
              <Rect x={Math.max(x, sx)} y={sy} width={sw} height={19} rx={4} fill={shade('#8b8178', (r() - 0.5) * 0.3)} />
              <Rect x={Math.max(x, sx) + 2} y={sy + 0.6} width={sw - 4} height={2} rx={1} fill="#fff" opacity={0.2} />
              <Rect x={Math.max(x, sx) + 1} y={sy + 15} width={sw - 2} height={4} rx={2} fill="#000" opacity={0.22} />
              <Circle cx={Math.max(x, sx) + r() * sw} cy={sy + 4 + r() * 11} r={0.8 + r() * 1.4} fill="#000" opacity={0.15} />
            </G>
          );
        }
      const ow = w * 0.52;
      const oh = h * 0.62;
      feature = (
        <G>
          <Rect x={x - 6} y={y - 6} width={w + 12} height={h + 6} fill="#5f5750" />
          {stones}
          <Path d={`M${cx - ow / 2} ${floorY} L${cx - ow / 2} ${floorY - oh + ow * 0.2} Q ${cx} ${floorY - oh - ow * 0.15} ${cx + ow / 2} ${floorY - oh + ow * 0.2} L${cx + ow / 2} ${floorY} Z`} fill="#1a1210" />
          <Ellipse cx={cx} cy={floorY - 10} rx={ow * 0.42} ry={oh * 0.5} fill={`url(#${id('fire')})`} />
          {!live && (
            <>
              {[-0.22, 0, 0.2].map((f, i) => (
                <Path key={i} d={`M${cx + ow * f - 16} ${floorY - 8} Q ${cx + ow * f - 20} ${floorY - 40 - i * 8} ${cx + ow * f} ${floorY - 62 - i * 10} Q ${cx + ow * f + 4} ${floorY - 36} ${cx + ow * f + 16} ${floorY - 8} Z`} fill={i === 1 ? '#ffb347' : '#ff7a2f'} opacity={0.9} />
              ))}
              <Path d={`M${cx - 8} ${floorY - 8} Q ${cx - 10} ${floorY - 30} ${cx} ${floorY - 44} Q ${cx + 6} ${floorY - 26} ${cx + 8} ${floorY - 8} Z`} fill="#fff1a8" />
            </>
          )}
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
      glass = arch;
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
              opacity={0.95}
            />
          ))}
          {/* the curtains' folds catching the light */}
          {[-1, 1].map((side) => (
            <Path
              key={`f${side}`}
              d={side < 0
                ? `M${x - 30} ${y - 8} Q ${x + w * 0.12} ${y + h * 0.4} ${x - 6} ${y + h} L${x - 40} ${y + h} Q ${x - 46} ${y + h * 0.5} ${x - 30} ${y - 8} Z`
                : `M${x + w + 30} ${y - 8} Q ${x + w - w * 0.12} ${y + h * 0.4} ${x + w + 6} ${y + h} L${x + w + 40} ${y + h} Q ${x + w + 46} ${y + h * 0.5} ${x + w + 30} ${y - 8} Z`}
              fill={`url(#${id('folds')})`}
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
      glass = circlePath(cx, cy, rr);
      const r = rng(5);
      feature = (
        <G>
          <Circle cx={cx} cy={cy} r={rr} fill={`url(#${id('sky')})`} />
          {!live &&
            forestTrees(cx, cy, rr).map((t, i) => (
              <Path key={i} d={`M${t.x} ${t.base - t.h} L${t.x + t.h * 0.32} ${t.base} L${t.x - t.h * 0.32} ${t.base} Z`} fill={t.color} />
            ))}
          {!live &&
            Array.from({ length: 14 }, (_, i) => (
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
                <Path d={`M${sx} 40 Q ${sx + side * -60} ${H * 0.25} ${sx + side * -24} ${H * 0.48}`} stroke="#2e7026" strokeWidth={3} fill="none" />
                {Array.from({ length: 8 }, (_, i) => {
                  const t = (i + 1) / 9;
                  const lx = sx + side * -(60 * Math.sin(t * Math.PI) * 0.9 + 6);
                  const ly = 40 + t * (H * 0.44);
                  return <Ellipse key={i} cx={lx + (i % 2 ? 8 : -8)} cy={ly} rx={8} ry={4} fill={i % 2 ? '#5aaa34' : '#43902a'} transform={`rotate(${i % 2 ? 30 : -30} ${lx} ${ly})`} />;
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
      glass = circlePath(cx, cy, rr);
      const jewels = ['#d0143e', '#2258d0', '#7c26b4', '#e6b02c', '#109870', '#e0502a', '#2258d0', '#b8268c'];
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
      glass = `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
      feature = (
        <G>
          <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('day')})`} />
          <Path d={`M${x} ${y + h * 0.72} Q ${x + w * 0.25} ${y + h * 0.55} ${x + w * 0.5} ${y + h * 0.7} T ${x + w} ${y + h * 0.62} L${x + w} ${y + h} L${x} ${y + h} Z`} fill="#a4d090" />
          <Path d={`M${x} ${y + h * 0.82} Q ${x + w * 0.3} ${y + h * 0.7} ${x + w * 0.6} ${y + h * 0.84} T ${x + w} ${y + h * 0.78} L${x + w} ${y + h} L${x} ${y + h} Z`} fill="#78b066" />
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
    case 'seaside': {
      const w = Math.min(W * 0.66, 420);
      const x = cx - w / 2;
      const y = featureTop + 10;
      const h = Math.min(featureBottom - y - 8, w * 0.72);
      glass = `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
      const sea = y + h * 0.56;
      const sand = y + h * 0.84;
      const lx = x + w * 0.8;
      const shutterW = w * 0.2;
      feature = (
        <G>
          {/* shutters */}
          {[x - shutterW - 8, x + w + 8].map((sx) => (
            <G key={sx}>
              <Rect x={sx} y={y - 4} width={shutterW} height={h + 8} rx={2} fill={shade(p.wallTrim, -0.2)} />
              {Array.from({ length: Math.floor(h / 12) }, (_, i) => (
                <Line key={i} x1={sx + 5} y1={y + 6 + i * 12} x2={sx + shutterW - 5} y2={y + 6 + i * 12} stroke={shade(p.wallTrim, -0.45)} strokeWidth={2} />
              ))}
            </G>
          ))}
          <Rect x={x} y={y} width={w} height={h} fill={`url(#${id('day')})`} />
          <Circle cx={x + w * 0.22} cy={y + h * 0.24} r={h * 0.09} fill="#fff3b0" />
          <Rect x={x} y={sea} width={w} height={sand - sea} fill={`url(#${id('sea')})`} />
          {[0.25, 0.5, 0.75].map((f) => (
            <Path key={f} d={`M${x + w * 0.08} ${sea + (sand - sea) * f} q 10 -5 20 0 t 20 0 M${x + w * 0.55} ${sea + (sand - sea) * (f + 0.1)} q 10 -5 20 0 t 20 0`} stroke="#d8f2fa" strokeWidth={1.5} fill="none" opacity={0.8} />
          ))}
          <Path d={`M${x} ${sand} Q ${x + w * 0.4} ${sand - 8} ${x + w} ${sand + 2} L${x + w} ${y + h} L${x} ${y + h} Z`} fill="#f2d8a0" />
          {/* sailboat */}
          <Path d={`M${x + w * 0.38} ${sea - 2} l26 0 l-5 7 l-17 0 Z`} fill={shade(p.accent, -0.3)} />
          <Path d={`M${x + w * 0.38 + 13} ${sea - 4} L${x + w * 0.38 + 13} ${sea - 34} L${x + w * 0.38 + 30} ${sea - 6} Z`} fill="#fff" />
          <Path d={`M${x + w * 0.38 + 11} ${sea - 4} L${x + w * 0.38 + 11} ${sea - 26} L${x + w * 0.38 - 2} ${sea - 6} Z`} fill="#f4ece0" />
          {/* lighthouse on its rock */}
          <Ellipse cx={lx} cy={sea + 4} rx={22} ry={8} fill="#6a6a70" />
          <Path d={`M${lx - 9} ${sea} L${lx - 6} ${sea - h * 0.36} L${lx + 6} ${sea - h * 0.36} L${lx + 9} ${sea} Z`} fill="#fbfbf6" />
          {[0.1, 0.22].map((f) => (
            <Rect key={f} x={lx - 8.5 + f * 4} y={sea - h * 0.36 * (f + 0.25) * 1.6} width={17 - f * 8} height={7} fill={p.accent} />
          ))}
          <Rect x={lx - 7} y={sea - h * 0.36 - 9} width={14} height={9} fill="#ffe27a" />
          <Path d={`M${lx - 9} ${sea - h * 0.36 - 9} L${lx} ${sea - h * 0.36 - 18} L${lx + 9} ${sea - h * 0.36 - 9} Z`} fill={shade(p.accent, -0.25)} />
          {/* gulls */}
          {[[0.55, 0.18], [0.62, 0.26], [0.36, 0.3]].map(([gx, gy]) => (
            <Path key={gx} d={`M${x + w * gx - 7} ${y + h * gy} q 4 -5 7 0 q 3 -5 7 0`} stroke="#3a4a5a" strokeWidth={1.5} fill="none" />
          ))}
          {/* frame and mullions */}
          <Line x1={cx} y1={y} x2={cx} y2={y + h} stroke="#f6f2ea" strokeWidth={6} />
          <Line x1={x} y1={y + h * 0.45} x2={x + w} y2={y + h * 0.45} stroke="#f6f2ea" strokeWidth={6} />
          <Rect x={x} y={y} width={w} height={h} fill="none" stroke="#f6f2ea" strokeWidth={10} />
          <Rect x={x - 14} y={y + h} width={w + 28} height={10} rx={2} fill="#f6f2ea" stroke={shade(p.wallTrim, -0.3)} />
          {/* shells on the sill */}
          <Path d={`M${x + 20} ${y + h} q 9 -16 18 0 Z`} fill="#f6b4a4" />
          <Path d={`M${x + w - 44} ${y + h} q 7 -12 14 0 Z`} fill="#f2e2c4" />
        </G>
      );
      break;
    }
    case 'harvest_moon': {
      const rr = Math.min(fw * 0.46, (featureBottom - featureTop) * 0.46);
      const cy = featureTop + rr + 14;
      glass = circlePath(cx, cy, rr);
      const r = rng(13);
      feature = (
        <G>
          <Circle cx={cx} cy={cy} r={rr} fill={`url(#${id('dusk')})`} />
          <Circle cx={cx + rr * 0.15} cy={cy - rr * 0.1} r={rr * 0.62} fill="#f8a848" opacity={0.18} />
          <Circle cx={cx + rr * 0.15} cy={cy - rr * 0.1} r={rr * 0.42} fill="#f6b452" />
          <Circle cx={cx + rr * 0.05} cy={cy - rr * 0.2} r={rr * 0.07} fill="#e09a3c" />
          <Circle cx={cx + rr * 0.3} cy={cy + rr * 0.05} r={rr * 0.1} fill="#e09a3c" />
          {/* bare branches */}
          <Path d={`M${cx - rr} ${cy + rr * 0.5} Q ${cx - rr * 0.4} ${cy + rr * 0.3} ${cx - rr * 0.1} ${cy - rr * 0.15} M${cx - rr * 0.5} ${cy + rr * 0.36} Q ${cx - rr * 0.45} ${cy} ${cx - rr * 0.62} ${cy - rr * 0.3} M${cx - rr * 0.25} ${cy + rr * 0.12} Q ${cx - rr * 0.1} ${cy + rr * 0.05} ${cx + rr * 0.05} ${cy + rr * 0.2}`} stroke="#1a0e1c" strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d={`M${cx - rr} ${cy + rr} L${cx - rr} ${cy + rr * 0.7} Q ${cx} ${cy + rr * 0.55} ${cx + rr} ${cy + rr * 0.75} L${cx + rr} ${cy + rr} Z`} fill="#1a0e1c" />
          {/* bats */}
          {Array.from({ length: 4 }, (_, i) => {
            const bx = cx - rr * 0.5 + r() * rr * 1.2;
            const by = cy - rr * 0.6 + r() * rr * 0.4;
            const s = 0.7 + r() * 0.6;
            return <Path key={i} d={`M${bx} ${by} q ${-4 * s} ${-5 * s} ${-10 * s} ${-2 * s} q ${3 * s} ${1 * s} ${2 * s} ${4 * s} q ${4 * s} ${-2 * s} ${8 * s} ${-2 * s} q ${4 * s} 0 ${8 * s} ${2 * s} q ${-1 * s} ${-3 * s} ${2 * s} ${-4 * s} q ${-6 * s} ${-3 * s} ${-10 * s} ${2 * s} Z`} fill="#1a0e1c" />;
          })}
          <Circle cx={cx} cy={cy} r={rr} fill="none" stroke={wood.base} strokeWidth={14} />
          <Circle cx={cx} cy={cy} r={rr - 7} fill="none" stroke={wood.light} strokeWidth={1.5} strokeOpacity={0.5} />
          {/* beam with drying herbs */}
          <Rect x={0} y={featureTop - 34} width={W} height={14} fill={wood.dark} />
          {Array.from({ length: Math.max(4, Math.floor(W / 70)) }, (_, i) => {
            const hx = 30 + i * ((W - 60) / Math.max(3, Math.floor(W / 70) - 1));
            const len = 26 + (i % 3) * 8;
            const col = ['#5a7a32', '#8a6aa8', '#c89a3a', '#4a6a3a'][i % 4];
            return (
              <G key={i}>
                <Line x1={hx} y1={featureTop - 20} x2={hx} y2={featureTop - 10} stroke="#c8b48a" strokeWidth={1.5} />
                <Path d={`M${hx - 3} ${featureTop - 10} L${hx - 10} ${featureTop - 10 + len} L${hx + 10} ${featureTop - 10 + len} L${hx + 3} ${featureTop - 10} Z`} fill={col} />
                <Rect x={hx - 4} y={featureTop - 12} width={8} height={4} fill="#c8b48a" />
              </G>
            );
          })}
          <Sconces x={cx - rr - 60} x2={cx + rr + 60} y={cy + rr * 0.2} tall />
        </G>
      );
      break;
    }
    case 'chandelier': {
      const gold = '#d8aa36';
      const goldDark = '#8e6a18';
      // damask diamonds on the wall
      const dam: ReactNode[] = [];
      for (let row = 0; row * 46 < wainTop; row++)
        for (let col = 0; col * 46 < W + 46; col++) {
          const dx = col * 46 + (row % 2) * 23;
          const dy = row * 46 + 20;
          dam.push(<Path key={`${row}-${col}`} d={`M${dx} ${dy - 10} Q ${dx + 6} ${dy} ${dx} ${dy + 10} Q ${dx - 6} ${dy} ${dx} ${dy - 10} Z`} fill={shade(p.wall, 0.12)} opacity={0.5} />);
        }
      const cy = featureTop + 46;
      const armW = Math.min(fw * 0.32, 120);
      const portraitW = Math.min(W * 0.17, 90);
      const pOff = Math.min(W / 2 - portraitW / 2 - 14, armW + portraitW / 2 + 34);
      const portraitH = portraitW * 1.3;
      const py = featureTop + 20;
      feature = (
        <G>
          {dam}
          {/* portraits */}
          {[cx - pOff - portraitW / 2, cx + pOff - portraitW / 2].map((px, i) => (
            <G key={i}>
              <Rect x={px - 6} y={py - 6} width={portraitW + 12} height={portraitH + 12} rx={4} fill={gold} stroke={goldDark} strokeWidth={2} />
              <Rect x={px} y={py} width={portraitW} height={portraitH} fill={shade(p.wall, -0.45)} />
              <Ellipse cx={px + portraitW / 2} cy={py + portraitH * 0.38} rx={portraitW * 0.18} ry={portraitW * 0.22} fill={shade(p.wall, -0.7)} />
              <Path d={`M${px + portraitW * 0.18} ${py + portraitH} Q ${px + portraitW / 2} ${py + portraitH * 0.45} ${px + portraitW * 0.82} ${py + portraitH} Z`} fill={shade(p.wall, -0.7)} />
            </G>
          ))}
          {/* chandelier */}
          <Line x1={cx} y1={0} x2={cx} y2={cy - 18} stroke={goldDark} strokeWidth={2.5} />
          <Circle cx={cx} cy={cy} r={60 + armW * 0.6} fill={`url(#${id('glow')})`} />
          {[-1, -0.5, 0.5, 1].map((f) => (
            <Path key={f} d={`M${cx} ${cy} Q ${cx + armW * f * 0.6} ${cy + 30} ${cx + armW * f} ${cy + 4}`} stroke={gold} strokeWidth={3} fill="none" />
          ))}
          {[-1, -0.5, 0, 0.5, 1].map((f) => {
            const ax = cx + armW * f;
            const ay = f === 0 ? cy - 16 : cy + 4;
            return (
              <G key={f}>
                <Rect x={ax - 6} y={ay} width={12} height={4} rx={2} fill={gold} />
                <Rect x={ax - 2.5} y={ay - 14} width={5} height={14} fill="#f6efe0" />
                <Ellipse cx={ax} cy={ay - 19} rx={2.5} ry={5} fill="#ffcf5a" />
                <Circle cx={ax} cy={ay - 19} r={11} fill="#ffcf5a" opacity={0.15} />
                <Line x1={ax} y1={ay + 4} x2={ax} y2={ay + 14} stroke="#e8f4ff" strokeWidth={1} opacity={0.8} />
                <Path d={`M${ax} ${ay + 13} l3 5 l-3 5 l-3 -5 Z`} fill="#eaf6ff" opacity={0.9} />
              </G>
            );
          })}
          <Ellipse cx={cx} cy={cy} rx={12} ry={18} fill={gold} stroke={goldDark} strokeWidth={1.5} />
          <Path d={`M${cx} ${cy + 18} l5 9 l-5 9 l-5 -9 Z`} fill="#eaf6ff" />
        </G>
      );
      break;
    }
    case 'sunburst': {
      const gold = '#d8aa36';
      const w = Math.min(W * 0.7, 380);
      const x = cx - w / 2;
      const y = featureTop;
      const h = featureBottom - y;
      const steps = 4;
      // stepped (ziggurat) frame around a mirrored panel
      const frame = (inset: number) => {
        const sw = (w / 2 - inset) / (steps + 2);
        const pts: string[] = [`M${x + inset} ${y + h}`];
        for (let k = 0; k <= steps; k++) pts.push(`L${x + inset + k * sw} ${y + inset + (steps - k) * 16}`, `L${x + inset + (k + 1) * sw} ${y + inset + (steps - k) * 16}`);
        for (let k = steps; k >= 0; k--) pts.push(`L${x + w - inset - (k + 1) * sw} ${y + inset + (steps - k) * 16}`, `L${x + w - inset - k * sw} ${y + inset + (steps - k) * 16}`);
        pts.push(`L${x + w - inset} ${y + h} Z`);
        return pts.join(' ');
      };
      const rays = Array.from({ length: 19 }, (_, i) => {
        const a = Math.PI + (i / 18) * Math.PI;
        const len = Math.max(w, h) * 1.1;
        return <Line key={i} x1={cx} y1={y + h} x2={cx + Math.cos(a) * len} y2={y + h + Math.sin(a) * len} stroke={gold} strokeWidth={i % 2 ? 1 : 2.5} opacity={0.85} />;
      });
      feature = (
        <G>
          <Path d={frame(0)} fill={gold} />
          <Path d={frame(8)} fill={shade(p.wall, -0.4)} />
          <G clipPath={`url(#${id('deco')})`}>
            {rays}
            {[0.3, 0.55, 0.8].map((f) => (
              <Circle key={f} cx={cx} cy={y + h} r={h * f} fill="none" stroke={gold} strokeWidth={1.5} opacity={0.7} />
            ))}
            <Circle cx={cx} cy={y + h} r={h * 0.16} fill={gold} />
          </G>
          {/* fan sconces */}
          {[Math.max(30, x - 40), Math.min(W - 30, x + w + 40)].map((sx) => (
            <G key={sx}>
              <Path d={`M${sx} ${y + h * 0.45} L${sx - 18} ${y + h * 0.45 - 28} A 26 26 0 0 1 ${sx + 18} ${y + h * 0.45 - 28} Z`} fill="#fff1c4" opacity={0.9} />
              {[-12, -4, 4, 12].map((d) => <Line key={d} x1={sx} y1={y + h * 0.45} x2={sx + d * 1.4} y2={y + h * 0.45 - 34} stroke={gold} strokeWidth={1.2} />)}
              <Rect x={sx - 4} y={y + h * 0.45} width={8} height={14} fill={gold} />
              <Circle cx={sx} cy={y + h * 0.45 - 20} r={34} fill="#ffcf5a" opacity={0.1} />
            </G>
          ))}
        </G>
      );
      decoClip = frame(8);
      break;
    }
    case 'blossom': {
      const rr = Math.min(fw * 0.5, (featureBottom - featureTop) * 0.48);
      const cy = featureTop + rr + 10;
      glass = circlePath(cx, cy, rr);
      const r = rng(21);
      const bloom = (bx: number, by: number, s: number, k: string) => (
        <G key={k}>
          {[0, 1, 2, 3, 4].map((j) => {
            const a = (j / 5) * Math.PI * 2 + s;
            return <Circle key={j} cx={bx + Math.cos(a) * 3.2 * s} cy={by + Math.sin(a) * 3.2 * s} r={2.8 * s} fill={j % 2 ? '#f8b4cc' : '#fbc8d8'} />;
          })}
          <Circle cx={bx} cy={by} r={1.4 * s} fill="#c82c6a" />
        </G>
      );
      const blossoms: ReactNode[] = [];
      const branch: [number, number][] = [];
      for (let i = 0; i <= 10; i++) branch.push([cx - rr * 1.25 + i * rr * 0.16, featureTop - 10 + Math.sin(i / 3) * 20 + i * 6]);
      branch.forEach(([bx, by], i) => {
        for (let k = 0; k < 3; k++) blossoms.push(bloom(bx + (r() - 0.5) * 34, by + (r() - 0.3) * 26, 0.9 + r() * 0.6, `b${i}${k}`));
      });
      feature = (
        <G>
          <Circle cx={cx} cy={cy} r={rr} fill={`url(#${id('blush')})`} />
          <Path d={`M${cx - rr} ${cy + rr * 0.35} L${cx - rr * 0.4} ${cy - rr * 0.15} L${cx - rr * 0.1} ${cy + rr * 0.1} L${cx + rr * 0.3} ${cy - rr * 0.3} L${cx + rr} ${cy + rr * 0.3} L${cx + rr} ${cy + rr} L${cx - rr} ${cy + rr} Z`} fill="#b8a6d0" opacity={0.7} />
          <Path d={`M${cx + rr * 0.3} ${cy - rr * 0.3} l -${rr * 0.1} ${rr * 0.1} l ${rr * 0.12} -${rr * 0.02} Z`} fill="#fff" opacity={0.8} />
          <Path d={`M${cx - rr} ${cy + rr * 0.6} Q ${cx} ${cy + rr * 0.4} ${cx + rr} ${cy + rr * 0.62} L${cx + rr} ${cy + rr} L${cx - rr} ${cy + rr} Z`} fill="#8ab06e" opacity={0.85} />
          <Circle cx={cx} cy={cy} r={rr} fill="none" stroke={wood.base} strokeWidth={14} />
          <Circle cx={cx} cy={cy} r={rr - 7} fill="none" stroke={wood.light} strokeOpacity={0.5} strokeWidth={1.5} />
          {/* branch across the wall */}
          <Path d={`M${branch.map(([bx, by]) => `${bx} ${by}`).join(' L')}`} stroke="#5a3226" strokeWidth={6} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {branch.filter((_, i) => i % 3 === 1).map(([bx, by], i) => (
            <Path key={i} d={`M${bx} ${by} q 12 ${18 + i * 4} ${30} ${26}`} stroke="#5a3226" strokeWidth={3} fill="none" strokeLinecap="round" />
          ))}
          {blossoms}
          {/* drifting petals */}
          {Array.from({ length: 14 }, (_, i) => {
            const px = r() * W;
            const py = featureTop + r() * (featureBottom - featureTop);
            return <Ellipse key={i} cx={px} cy={py} rx={3} ry={1.8} fill="#f8b4cc" opacity={0.8} transform={`rotate(${r() * 180} ${px} ${py})`} />;
          })}
          {/* paper lantern */}
          <Line x1={cx + rr + 40} y1={0} x2={cx + rr + 40} y2={featureTop + 30} stroke="#3a2418" strokeWidth={1.5} />
          <Rect x={cx + rr + 32} y={featureTop + 26} width={16} height={6} rx={1} fill="#2a1a12" />
          <Ellipse cx={cx + rr + 40} cy={featureTop + 56} rx={22} ry={26} fill={p.accent} />
          <Ellipse cx={cx + rr + 40} cy={featureTop + 56} rx={22} ry={26} fill={`url(#${id('glow')})`} />
          {[-12, 0, 12].map((d) => <Ellipse key={d} cx={cx + rr + 40} cy={featureTop + 56} rx={Math.abs(d) ? 16 : 3} ry={26} fill="none" stroke={shade(p.accent, -0.3)} strokeWidth={1} />)}
          <Rect x={cx + rr + 32} y={featureTop + 80} width={16} height={6} rx={1} fill="#2a1a12" />
        </G>
      );
      break;
    }
  }

  // Floorboards converge towards a vanishing point above the podium, with staggered end joints.
  const boardCount = 15;
  const seam = (i: number, t: number) => {
    const bx = -W * 0.4 + (i / (boardCount - 1)) * W * 1.8;
    const top = cx + (bx - cx) * 0.35;
    return top + (bx - top) * t;
  };
  const fr = rng(17);
  const boards: ReactNode[] = [];
  for (let i = 0; i < boardCount; i++) {
    const x0 = seam(i, 0);
    const x1 = seam(i, 1);
    boards.push(<Line key={`s${i}`} x1={x0} y1={floorY} x2={x1} y2={H} stroke={shade(p.floor, -0.45)} strokeOpacity={0.8} strokeWidth={1.2} />);
    boards.push(<Line key={`h${i}`} x1={x0 + 1} y1={floorY} x2={x1 + 1.6} y2={H} stroke={shade(p.floor, 0.25)} strokeOpacity={0.25} strokeWidth={0.8} />);
    if (i < boardCount - 1) {
      // each board is a little lighter or darker than its neighbours
      boards.push(<Path key={`t${i}`} d={`M${x0} ${floorY} L${seam(i + 1, 0)} ${floorY} L${seam(i + 1, 1)} ${H} L${x1} ${H} Z`} fill={fr() < 0.5 ? '#000' : '#fff'} opacity={0.03 + fr() * 0.05} />);
      for (const t of [0.15 + fr() * 0.3, 0.55 + fr() * 0.35]) {
        // joints sit further apart nearer the viewer
        const tt = t * t;
        const y = floorY + (H - floorY) * tt;
        boards.push(<Line key={`j${i}${t}`} x1={seam(i, tt)} y1={y} x2={seam(i + 1, tt)} y2={y} stroke={shade(p.floor, -0.45)} strokeOpacity={0.7} strokeWidth={1} />);
      }
    }
  }

  const spill = SPILL[design.backdrop] ?? '#ffe6b0';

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
          <Stop offset="0" stopColor={design.backdrop === 'forest' ? '#22467e' : '#1a1e52'} />
          <Stop offset="1" stopColor={design.backdrop === 'forest' ? '#ee8656' : design.backdrop === 'starry' ? '#6c46b4' : '#3658a0'} />
        </LinearGradient>
        <LinearGradient id={id('day')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#9ed2f4" />
          <Stop offset="1" stopColor="#eef3f4" />
        </LinearGradient>
        <LinearGradient id={id('sea')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2a8ec4" />
          <Stop offset="1" stopColor="#14628e" />
        </LinearGradient>
        <LinearGradient id={id('dusk')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2a1448" />
          <Stop offset="0.6" stopColor="#8a2e5a" />
          <Stop offset="1" stopColor="#ec7a36" />
        </LinearGradient>
        <LinearGradient id={id('blush')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#fde4ec" />
          <Stop offset="1" stopColor="#cfe8f6" />
        </LinearGradient>
        <LinearGradient id={id('folds')} x1="0" y1="0" x2="1" y2="0">
          {[0, 0.12, 0.22, 0.36, 0.48, 0.6, 0.72, 0.86, 1].map((o, i) => (
            <Stop key={o} offset={o} stopColor={i % 2 ? '#fff6e0' : '#000'} stopOpacity={i % 2 ? 0.22 : 0.3} />
          ))}
        </LinearGradient>
        <ClipPath id={id('glass')}>
          <Path d={glass || 'M0 0'} />
        </ClipPath>
        <ClipPath id={id('deco')}>
          <Path d={decoClip || 'M0 0'} />
        </ClipPath>
        <RadialGradient id={id('fire')} cx="50%" cy="80%" r="60%">
          <Stop offset="0" stopColor="#ffd36b" stopOpacity={0.95} />
          <Stop offset="1" stopColor="#ff5a1f" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={id('glow')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#ffe6a8" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#ffe6a8" stopOpacity={0} />
        </RadialGradient>
        {/* the floor darkens into the distance */}
        <LinearGradient id={id('floorShade')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.5} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </LinearGradient>
        <RadialGradient id={id('spill')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={spill} stopOpacity={0.32} />
          <Stop offset="0.5" stopColor={spill} stopOpacity={0.12} />
          <Stop offset="1" stopColor={spill} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={id('sheen')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#fff3d6" stopOpacity={0.22} />
          <Stop offset="1" stopColor="#fff3d6" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={id('railShade')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.4} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={id('rail')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(p.wallTrim, 0.3)} />
          <Stop offset="0.45" stopColor={shade(p.wallTrim, 0.05)} />
          <Stop offset="1" stopColor={shade(p.wallTrim, -0.35)} />
        </LinearGradient>
        <RadialGradient id={id('rugShadow')} cx="50%" cy="50%" r="50%">
          <Stop offset="0.8" stopColor="#000" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={id('rugLight')} cx="45%" cy="30%" r="70%">
          <Stop offset="0" stopColor="#fff3d6" stopOpacity={0.16} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.25} />
        </RadialGradient>
        {texturePattern(id('weave'), 'weave', 56)}
        <RadialGradient id={id('vignette')} cx="50%" cy="55%" r="75%">
          <Stop offset="0.55" stopColor="#000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.45} />
        </RadialGradient>
      </Defs>

      <Rect x={0} y={0} width={W} height={floorY} fill={`url(#${id('wall')})`} />
      {!bare && <Texture name="plaster" x={0} y={0} width={W} height={floorY} opacity={0.45} />}
      {/* light from the window or fire spilling onto the wall around it */}
      {!bare && <Ellipse cx={cx} cy={(featureTop + featureBottom) / 2} rx={fw * 1.15} ry={(featureBottom - featureTop) * 0.85} fill={`url(#${id('spill')})`} />}
      {!standsOnFloor && feature}
      {glass !== '' && (
        <G clipPath={`url(#${id('glass')})`}>
          {/* reflections across the glass, and the shadow just inside the window recess */}
          <Path d={`M${cx - fw * 0.75} ${featureBottom} L${cx - fw * 0.45} ${featureBottom} L${cx + fw * 0.25} ${featureTop} L${cx - fw * 0.05} ${featureTop} Z`} fill="#ffffff" opacity={0.09} />
          <Path d={`M${cx - fw * 0.3} ${featureBottom} L${cx - fw * 0.22} ${featureBottom} L${cx + fw * 0.48} ${featureTop} L${cx + fw * 0.4} ${featureTop} Z`} fill="#ffffff" opacity={0.07} />
          <Path d={glass} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={10} />
          <Path d={glass} fill="none" stroke="#000" strokeOpacity={0.25} strokeWidth={4} />
        </G>
      )}

      {/* wainscoting: raised panels under a chair rail, and a skirting board */}
      <Rect x={0} y={wainTop} width={W} height={floorY - wainTop} fill={shade(p.wallTrim, -0.15)} />
      <Texture name="wood" x={0} y={wainTop} width={W} height={floorY - wainTop} opacity={0.25} />
      {Array.from({ length: Math.ceil(W / 90) }, (_, i) => {
        const x = i * 90 + 10;
        const y = wainTop + 16;
        const ph = floorY - wainTop - 32;
        return (
          <G key={i}>
            <Rect x={x} y={y} width={70} height={ph} rx={2} fill={shade(p.wallTrim, -0.08)} />
            {/* bevels: lit along the top and left, shaded along the bottom and right */}
            <Path d={`M${x} ${y + ph} V${y} H${x + 70}`} stroke={shade(p.wallTrim, 0.25)} strokeWidth={2} fill="none" />
            <Path d={`M${x + 70} ${y} V${y + ph} H${x}`} stroke={shade(p.wallTrim, -0.45)} strokeWidth={2} fill="none" />
            <Rect x={x + 6} y={y + 6} width={58} height={ph - 12} rx={1} fill="none" stroke={shade(p.wallTrim, -0.3)} strokeOpacity={0.6} strokeWidth={1} />
          </G>
        );
      })}
      <Rect x={0} y={wainTop + 8} width={W} height={10} fill={`url(#${id('railShade')})`} />
      <Rect x={0} y={wainTop} width={W} height={8} fill={`url(#${id('rail')})`} />
      <Rect x={0} y={wainTop} width={W} height={1} fill="#fff" opacity={0.25} />
      <Rect x={0} y={floorY - 12} width={W} height={12} fill={shade(p.wallTrim, -0.3)} />
      <Rect x={0} y={floorY - 12} width={W} height={1.5} fill={shade(p.wallTrim, 0.2)} />
      {/* a fireplace stands in front of the panelling, down to the floor */}
      {standsOnFloor && feature}

      {/* floor: grained boards, darker into the distance, with light reflected near the podium */}
      <Rect x={0} y={floorY} width={W} height={H - floorY} fill={p.floor} />
      <Texture name="woodAcross" x={0} y={floorY} width={W} height={H - floorY} opacity={0.4} />
      <Rect x={0} y={floorY} width={W} height={H - floorY} fill={`url(#${id('floorShade')})`} />
      {boards}
      <Ellipse cx={cx} cy={floorY + (H - floorY) * 0.25} rx={W * 0.45} ry={(H - floorY) * 0.35} fill={`url(#${id('sheen')})`} />
      <Rect x={0} y={floorY} width={W} height={6} fill={`url(#${id('railShade')})`} />

      {/* a woven oval rug: border, field, medallion and fringe, with a soft shadow at its edge */}
      {!bare && (() => {
        const rcx = cx;
        const rcy = floorY + (H - floorY) * 0.42;
        const rx = Math.min(W * 0.42, 300);
        const ry = (H - floorY) * 0.3;
        const base = shade(p.accent, -0.3);
        return (
          <G>
            <Ellipse cx={rcx} cy={rcy + 3} rx={rx + 8} ry={ry + 6} fill={`url(#${id('rugShadow')})`} />
            {[-1, 1].map((side) =>
              Array.from({ length: 9 }, (_, i) => {
                const yy = rcy - ry * 0.32 + i * ((ry * 0.64) / 8);
                const xx = rcx + side * rx * Math.sqrt(Math.max(0, 1 - ((yy - rcy) / ry) ** 2));
                return <Line key={`${side}${i}`} x1={xx} y1={yy} x2={xx + side * 7} y2={yy + 1} stroke="#efe4cc" strokeOpacity={0.75} strokeWidth={1.2} />;
              })
            )}
            <Ellipse cx={rcx} cy={rcy} rx={rx} ry={ry} fill={base} />
            <Ellipse cx={rcx} cy={rcy} rx={rx - 6} ry={ry - 4} fill="none" stroke={shade(p.accent, 0.35)} strokeWidth={2} />
            <Ellipse cx={rcx} cy={rcy} rx={rx - 14} ry={ry - 9} fill={shade(p.accent, -0.12)} />
            <Ellipse cx={rcx} cy={rcy} rx={rx - 14} ry={ry - 9} fill="none" stroke={shade(p.accent, -0.45)} strokeWidth={3} strokeDasharray="2 5" />
            <Ellipse cx={rcx} cy={rcy} rx={rx - 22} ry={ry - 14} fill="none" stroke={shade(p.accent, 0.3)} strokeWidth={1.2} strokeOpacity={0.7} />
            {/* medallion */}
            <Ellipse cx={rcx} cy={rcy} rx={rx * 0.34} ry={ry * 0.42} fill={shade(p.accent, -0.38)} />
            <Ellipse cx={rcx} cy={rcy} rx={rx * 0.24} ry={ry * 0.3} fill={shade(p.accent, 0.15)} />
            {/* rosette of petals in the centre */}
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2;
              const px = rcx + Math.cos(a) * rx * 0.13;
              const py = rcy + Math.sin(a) * ry * 0.16;
              return <Ellipse key={i} cx={px} cy={py} rx={rx * 0.07} ry={ry * 0.05} fill={shade(p.accent, -0.3)} opacity={0.8} transform={`rotate(${(a * 180) / Math.PI} ${px} ${py})`} />;
            })}
            <Circle cx={rcx} cy={rcy} r={Math.min(rx * 0.04, ry * 0.07)} fill={shade(p.accent, 0.45)} />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <Circle key={i} cx={rcx + Math.cos(a) * rx * 0.62} cy={rcy + Math.sin(a) * ry * 0.66} r={2.2} fill={shade(p.accent, 0.3)} opacity={0.7} />;
            })}
            {/* the weave, and the room's light across it */}
            <Ellipse cx={rcx} cy={rcy} rx={rx} ry={ry} fill={`url(#${id('weave')})`} opacity={0.3} />
            <Ellipse cx={rcx} cy={rcy} rx={rx} ry={ry} fill={`url(#${id('rugLight')})`} />
          </G>
        );
      })()}

      {/* light pooling on the podium, darker corners */}
      <Ellipse cx={cx} cy={floorY - H * 0.12} rx={W * 0.45} ry={H * 0.32} fill={`url(#${id('glow')})`} />
      <Rect x={0} y={0} width={W} height={H} fill={`url(#${id('vignette')})`} />
    </Svg>
  );
}

/** The fir trees seen through the forest window, back row first. */
export function forestTrees(cx: number, cy: number, rr: number) {
  const r = rng(5);
  const trees: { x: number; base: number; h: number; color: string; layer: number }[] = [];
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < 7; i++)
      trees.push({
        x: cx - rr + (i / 6) * rr * 2 + ((layer * 13) % 20) - 10,
        h: rr * (0.7 - layer * 0.12) * (0.8 + r() * 0.4),
        base: cy + rr * (0.9 - layer * 0.08),
        color: shade('#245c26', -0.15 * layer + 0.1),
        layer,
      });
  return trees;
}

export type Flame = { x: number; y: number; size: number };
export type RoomWindow = { x: number; y: number; w: number; h: number; shape: 'round' | 'arch' | 'rect' };

/**
 * Where the moving parts of each backdrop are: candle flames (centre of each flame, and its
 * height), the fireplace, the window's glass, and the forest window. Mirrors the drawing above.
 */
export function roomSpots(backdrop: Design['backdrop'], W: number, H: number, floorY: number) {
  const cx = W / 2;
  const wainTop = floorY - Math.min(110, H * 0.13);
  const featureTop = Math.max(90, H * 0.1);
  const featureBottom = wainTop - 4;
  const fw = Math.min(W * 0.56, 340);
  const flames: Flame[] = [];
  let fire: { cx: number; floorY: number; ow: number } | null = null;
  let glassArea: RoomWindow | null = null;
  let forest: { cx: number; cy: number; rr: number } | null = null;
  const sconces = (x: number, x2: number, y: number, tall?: boolean) => {
    for (const sx of [x, x2]) for (const dx of tall ? [-10, 0, 10] : [0]) flames.push({ x: sx + dx, y: y - 10 - (dx === 0 && tall ? 6 : 0), size: 12 });
  };
  const round = (ccx: number, ccy: number, rr: number): RoomWindow => ({ x: ccx - rr + 7, y: ccy - rr + 7, w: (rr - 7) * 2, h: (rr - 7) * 2, shape: 'round' });

  switch (backdrop) {
    case 'hearth': {
      const w = Math.min(W * 0.78, 440);
      const h = Math.min((floorY - featureTop) * 0.62, 280);
      const x = cx - w / 2;
      const y = floorY - h;
      [x + 20, x + w - 30, cx - w * 0.28, cx + w * 0.24].forEach((cxx, i) => flames.push({ x: cxx + 4.5, y: y - 18 - 32 - (i % 2) * 8, size: 12 }));
      fire = { cx, floorY, ow: w * 0.52 };
      break;
    }
    case 'arched_window':
    case 'starry': {
      const starry = backdrop === 'starry';
      const w = starry ? fw * 0.72 : fw;
      const x = cx - w / 2;
      const y = featureTop;
      const h = featureBottom - y;
      glassArea = { x: x + 6, y: y + 6, w: w - 12, h: h - 10, shape: 'arch' };
      if (!starry) sconces(x - 70, x + w + 70, y + h * 0.45);
      break;
    }
    case 'forest': {
      const rr = Math.min(fw * 0.5, (featureBottom - featureTop) * 0.5);
      const cy = featureTop + rr + 6;
      glassArea = round(cx, cy, rr);
      forest = { cx, cy, rr };
      break;
    }
    case 'rose_window': {
      const rr = Math.min(fw * 0.42, (featureBottom - featureTop) * 0.34);
      const cy = featureTop + rr + 30;
      const archW = rr * 2 + 60;
      const ax = cx - archW / 2;
      sconces(ax - 50, ax + archW + 50, cy + rr * 0.4, true);
      break;
    }
    case 'gallery': {
      const w = Math.min(W * 0.8, 520);
      const y = featureTop + 20;
      const h = Math.min(featureBottom - y - 10, w * 0.6);
      glassArea = { x: cx - w / 2 + 5, y: y + 5, w: w - 10, h: h - 10, shape: 'rect' };
      break;
    }
    case 'seaside': {
      const w = Math.min(W * 0.66, 420);
      const y = featureTop + 10;
      const h = Math.min(featureBottom - y - 8, w * 0.72);
      glassArea = { x: cx - w / 2 + 5, y: y + 5, w: w - 10, h: h - 10, shape: 'rect' };
      break;
    }
    case 'harvest_moon': {
      const rr = Math.min(fw * 0.46, (featureBottom - featureTop) * 0.46);
      const cy = featureTop + rr + 14;
      glassArea = round(cx, cy, rr);
      sconces(cx - rr - 60, cx + rr + 60, cy + rr * 0.2, true);
      break;
    }
    case 'chandelier': {
      const cy = featureTop + 46;
      const armW = Math.min(fw * 0.32, 120);
      for (const f of [-1, -0.5, 0, 0.5, 1]) flames.push({ x: cx + armW * f, y: (f === 0 ? cy - 16 : cy + 4) - 19, size: 10 });
      break;
    }
    case 'blossom': {
      const rr = Math.min(fw * 0.5, (featureBottom - featureTop) * 0.48);
      glassArea = round(cx, featureTop + rr + 10, rr);
      break;
    }
  }
  return { flames, fire, glass: glassArea, forest };
}

function circlePath(x: number, y: number, r: number) {
  return `M${x - r} ${y} A ${r} ${r} 0 1 0 ${x + r} ${y} A ${r} ${r} 0 1 0 ${x - r} ${y} Z`;
}

/** The colour of the light a backdrop's window, fire or lamps throw onto the wall. */
const SPILL: Partial<Record<Design['backdrop'], string>> = {
  hearth: '#ffb35c',
  arched_window: '#9fb8ff',
  starry: '#a98cff',
  forest: '#ffb07a',
  rose_window: '#ff9ec4',
  gallery: '#fff2d0',
  seaside: '#d6f2ff',
  harvest_moon: '#ffb45a',
  chandelier: '#ffe2a0',
  blossom: '#ffe0ec',
  sunburst: '#ffe08a',
};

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

/** A plain wall of the room's colours: plaster texture, lighter toward the middle, darker corners. */
export function WallBackdrop({ design, width: W, height: H }: { design: Design; width: number; height: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const p = PALETTES[design.palette];
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={`ww${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(p.wall, -0.18)} />
          <Stop offset="0.5" stopColor={p.wall} />
          <Stop offset="1" stopColor={shade(p.wall, -0.12)} />
        </LinearGradient>
        <RadialGradient id={`wv${uid}`} cx="50%" cy="45%" r="75%">
          <Stop offset="0.5" stopColor="#000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.4} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={W} height={H} fill={`url(#ww${uid})`} />
      <Texture name="plaster" x={0} y={0} width={W} height={H} opacity={0.45} />
      <Rect x={0} y={0} width={W} height={H} fill={`url(#wv${uid})`} />
    </Svg>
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
