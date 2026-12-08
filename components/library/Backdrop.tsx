import { useId, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { mute, PALETTES, shade, WOODS, type Design } from '@/lib/design';

import { TexturePattern } from './Texture';

/** Seeded pseudo-random numbers so stars, stones and trees stay put between renders. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

/** An organic treeline: a run of overlapping crowns along a baseline. */
function treeline(x0: number, x1: number, base: number, height: number, r: () => number, conifer: boolean) {
  let d = `M${x0} ${base}`;
  let x = x0;
  while (x < x1) {
    const w = height * (0.25 + r() * 0.35);
    const h = height * (0.55 + r() * 0.45);
    if (conifer) d += ` L${x + w * 0.5} ${base - h} L${x + w} ${base - h * 0.25}`;
    else d += ` Q ${x - w * 0.1} ${base - h} ${x + w * 0.5} ${base - h} Q ${x + w * 1.1} ${base - h} ${x + w} ${base - h * 0.45}`;
    x += w * 0.8;
  }
  return `${d} L${x1} ${base} Z`;
}

type Ctx = { id: (n: string) => string; u: (n: string) => string; W: number; H: number; cx: number; floorY: number; top: number; bottom: number; wood: { base: string; dark: string; light: string }; accent: string; palette: string[] };

/** A window's deep plaster reveal, sill and glazing bars around a scene. */
function Reveal({ c, d, depth = 12, sill = true, x, w, y2, children }: { c: Ctx; d: string; depth?: number; sill?: boolean; x: number; w: number; y2: number; children: ReactNode }) {
  return (
    <G>
      <Path d={d} fill="#000" opacity={0.35} transform={`translate(0 ${depth * 0.4})`} />
      <G clipPath={c.u('pane')}>{children}</G>
      {/* glass catches a soft reflection */}
      <Path d={d} fill={c.u('glass')} />
      <Path d={d} fill="none" stroke={shade(c.wood.base, -0.1)} strokeWidth={depth} />
      <Path d={d} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={2} />
      {sill && (
        <G>
          <Rect x={x - 16} y={y2 - 2} width={w + 32} height={10} rx={2} fill={c.u('sill')} />
          <Rect x={x - 16} y={y2 - 2} width={w + 32} height={10} rx={2} fill={c.u('grain')} />
          <Rect x={x - 12} y={y2 + 8} width={w + 24} height={6} fill="#000" opacity={0.3} />
        </G>
      )}
    </G>
  );
}

/** Long fabric curtains with folds, gathered at a tie-back, hung from a rod. */
function Curtains({ c, x, w, y, h }: { c: Ctx; x: number; w: number; y: number; h: number }) {
  return (
    <G>
      {[-1, 1].map((side) => {
        const ox = side < 0 ? x - 34 : x + w + 34; // outer edge
        const ix = side < 0 ? x + w * 0.06 : x + w - w * 0.06; // inner edge at the top
        const tie = y + h * 0.58;
        const tx = side < 0 ? x - 10 : x + w + 10;
        const d = `M${ox} ${y} L${ix} ${y} Q ${ix - side * 4} ${tie - h * 0.25} ${tx} ${tie} Q ${tx + side * 6} ${tie + h * 0.2} ${ix} ${y + h + 6} L${ox + side * 6} ${y + h + 6} Q ${ox - side * 2} ${y + h * 0.5} ${ox} ${y} Z`;
        return (
          <G key={side}>
            <Path d={d} fill="#000" opacity={0.3} transform={`translate(${side * 4} 6)`} />
            <Path d={d} fill={c.u('drape')} />
            <Path d={d} fill={c.u('cloth')} />
            <Path d={d} fill={c.u('drapeShade')} />
            <Rect x={tx - 10} y={tie - 3} width={20} height={6} rx={3} fill={shade(c.accent, -0.35)} />
          </G>
        );
      })}
      <Rect x={x - 56} y={y - 6} width={w + 112} height={5} rx={2.5} fill={c.u('brass')} />
      <Circle cx={x - 58} cy={y - 3.5} r={5} fill={c.u('brassBall')} />
      <Circle cx={x + w + 58} cy={y - 3.5} r={5} fill={c.u('brassBall')} />
    </G>
  );
}

function Sconce({ c, x, y, arms = 1 }: { c: Ctx; x: number; y: number; arms?: number }) {
  const offsets = arms === 3 ? [-12, 0, 12] : [0];
  return (
    <G>
      <Circle cx={x} cy={y - 8} r={60} fill={c.u('warm')} />
      <Rect x={x - 5} y={y + 6} width={10} height={22} rx={3} fill={c.u('brass')} />
      <Path d={`M${x - 16} ${y + 6} Q ${x} ${y + 16} ${x + 16} ${y + 6} L${x + 12} ${y + 4} L${x - 12} ${y + 4} Z`} fill={c.u('brass')} />
      {offsets.map((dx) => (
        <G key={dx}>
          <Rect x={x + dx - 3} y={y - 16 - (dx ? 0 : 4)} width={6} height={20 + (dx ? 0 : 4)} rx={1} fill={c.u('wax')} />
          <Circle cx={x + dx} cy={y - 23 - (dx ? 0 : 4)} r={9} fill={c.u('flameGlow')} />
          <Path d={`M${x + dx} ${y - 30 - (dx ? 0 : 4)} q 3 5 0 8 q -3 -3 0 -8 Z`} fill={c.u('flame')} />
        </G>
      ))}
    </G>
  );
}

/** The room behind the podium. `floorY` is where the wall meets the floor (the podium stands there). */
export function Backdrop({ design, width: W, height: H, floorY }: { design: Design; width: number; height: number; floorY: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const u = (n: string) => `url(#${id(n)})`;
  const p = PALETTES[design.palette];
  const woodRaw = WOODS[design.wood];
  const wood = { base: mute(woodRaw.base, 0.25), dark: mute(woodRaw.dark, 0.25), light: mute(woodRaw.light, 0.25) };
  const accent = mute(p.accent, 0.35);
  const cx = W / 2;
  const wainTop = floorY - Math.min(100, H * 0.12);
  const top = Math.max(86, H * 0.1);
  const bottom = wainTop - 6;
  const c: Ctx = { id, u, W, H, cx, floorY, top, bottom, wood, accent, palette: p.spines };
  const fw = Math.min(W * 0.56, 330);
  const kind = design.backdrop;
  const night = kind !== 'gallery';
  const lightColor = kind === 'hearth' ? '#ffb46b' : kind === 'gallery' ? '#fff4df' : kind === 'rose_window' ? '#f3d9a8' : '#a9b9e8';

  let pane = '';
  let feature: ReactNode = null;
  let beams: ReactNode = null;

  switch (kind) {
    case 'hearth': {
      const w = Math.min(W * 0.8, 440);
      const h = Math.min((floorY - top) * 0.5, 230);
      const x = cx - w / 2;
      const y = floorY - h;
      const r = rng(7);
      const stones: ReactNode[] = [];
      for (let row = 0; row * 24 < h; row++) {
        let sx = x - (row % 2) * 16;
        while (sx < x + w) {
          const sw = 26 + r() * 22;
          const x0 = Math.max(x, sx);
          const x1 = Math.min(x + w, sx + sw - 3);
          if (x1 - x0 > 4) stones.push(<Rect key={`${row}-${sx}`} x={x0} y={y + row * 24} width={x1 - x0} height={21} rx={5} fill={shade('#857c71', (r() - 0.5) * 0.2)} />);
          sx += sw;
        }
      }
      const ow = w * 0.5;
      const oh = h * 0.68;
      const opening = `M${cx - ow / 2} ${floorY} V${floorY - oh + ow * 0.16} Q ${cx} ${floorY - oh - ow * 0.12} ${cx + ow / 2} ${floorY - oh + ow * 0.16} V${floorY} Z`;
      // painting above the mantel
      const pw = Math.min(w * 0.5, 210);
      const ph = Math.min(pw * 0.66, y - 30 - top);
      const py = y - 30 - ph;
      feature = (
        <G>
          <Rect x={x - 8} y={y - 8} width={w + 16} height={h + 8} fill="#3d3732" />
          {stones}
          <Rect x={x} y={y} width={w} height={h} fill={u('stone')} />
          <Rect x={x} y={y} width={w} height={h} fill={u('plasterTex')} />
          {/* firebox: soot-darkened, lit from the fire */}
          <Path d={opening} fill="#120c0a" />
          <Path d={opening} fill={u('firebox')} />
          <Ellipse cx={cx} cy={floorY - 10} rx={ow * 0.46} ry={oh * 0.55} fill={u('fire')} />
          {/* logs */}
          {[-0.14, 0.12].map((f, i) => (
            <G key={f}>
              <Rect x={cx + ow * f - ow * 0.2} y={floorY - 18 - i * 7} width={ow * 0.4} height={11} rx={5.5} fill={u('log')} transform={`rotate(${i ? -6 : 7} ${cx + ow * f} ${floorY - 12})`} />
            </G>
          ))}
          {[[-0.16, 0.9, '#ff8a3a'], [0.1, 1, '#ffb04a'], [-0.02, 1.25, '#ffd36b'], [0.02, 0.7, '#fff0b0']].map(([f, s, col], i) => {
            const fx = cx + ow * (f as number);
            const fh = oh * 0.42 * (s as number);
            return <Path key={i} d={`M${fx - 14 * (s as number)} ${floorY - 16} Q ${fx - 18 * (s as number)} ${floorY - 16 - fh * 0.5} ${fx} ${floorY - 16 - fh} Q ${fx + 3} ${floorY - 16 - fh * 0.5} ${fx + 14 * (s as number)} ${floorY - 16} Z`} fill={col as string} opacity={0.75} />;
          })}
          <Ellipse cx={cx} cy={floorY - 8} rx={ow * 0.34} ry={4} fill="#ffb347" opacity={0.6} />
          {/* hearthstone and mantel */}
          <Rect x={x - 20} y={floorY - 6} width={w + 40} height={8} fill="#5c544c" />
          <Rect x={x - 26} y={y - 20} width={w + 52} height={16} rx={2} fill={u('sill')} />
          <Rect x={x - 26} y={y - 20} width={w + 52} height={16} rx={2} fill={u('grain')} />
          <Rect x={x - 18} y={y - 4} width={w + 36} height={6} fill="#000" opacity={0.35} />
          {/* painting in a gilt frame */}
          {ph > 40 && (
            <G>
              <Rect x={cx - pw / 2 + 4} y={py + 6} width={pw} height={ph} fill="#000" opacity={0.35} />
              <Rect x={cx - pw / 2} y={py} width={pw} height={ph} fill={u('gilt')} />
              <Rect x={cx - pw / 2 + 9} y={py + 9} width={pw - 18} height={ph - 18} fill={u('dusk')} />
              <Path d={treeline(cx - pw / 2 + 9, cx + pw / 2 - 9, py + ph - 9, ph * 0.4, rng(3), false)} fill="#2a2a1f" opacity={0.85} />
              <Rect x={cx - pw / 2 + 9} y={py + 9} width={pw - 18} height={ph - 18} fill={u('varnish')} />
            </G>
          )}
          {[x + 14, x + w - 26, cx - w * 0.3, cx + w * 0.26].map((px, i) => (
            <G key={i}>
              <Circle cx={px + 4.5} cy={y - 50 - (i % 2) * 8} r={26} fill={u('warm')} />
              <Rect x={px} y={y - 46 - (i % 2) * 8} width={9} height={26 + (i % 2) * 8} rx={1.5} fill={u('wax')} />
              <Circle cx={px + 4.5} cy={y - 52 - (i % 2) * 8} r={8} fill={u('flameGlow')} />
              <Path d={`M${px + 4.5} ${y - 60 - (i % 2) * 8} q 3.5 6 0 9 q -3.5 -3 0 -9 Z`} fill={u('flame')} />
            </G>
          ))}
        </G>
      );
      break;
    }
    case 'arched_window': {
      const w = fw;
      const x = cx - w / 2;
      const h = bottom - top;
      pane = `M${x} ${top + h} V${top + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${x + w} ${top + w / 2} V${top + h} Z`;
      const r = rng(11);
      feature = (
        <G>
          <Reveal c={c} d={pane} x={x} w={w} y2={top + h}>
            <Rect x={x} y={top} width={w} height={h} fill={u('sky')} />
            {Array.from({ length: 40 }, (_, i) => (
              <Circle key={i} cx={x + r() * w} cy={top + r() * h * 0.7} r={r() * 0.9 + 0.3} fill="#fffbe8" opacity={0.3 + r() * 0.6} />
            ))}
            <Circle cx={x + w * 0.68} cy={top + w * 0.36} r={w * 0.28} fill={u('moonGlow')} />
            <Circle cx={x + w * 0.68} cy={top + w * 0.36} r={w * 0.075} fill={u('moon')} />
            <Path d={treeline(x - 10, x + w + 10, top + h, h * 0.22, rng(4), false)} fill="#10141f" />
            <Path d={treeline(x - 10, x + w + 10, top + h, h * 0.12, rng(9), true)} fill="#0a0d15" />
            {/* glazing bars */}
            <Rect x={cx - 1.5} y={top} width={3} height={h} fill={shade(wood.base, -0.2)} />
            {[0.3, 0.52, 0.74].map((f) => (
              <Rect key={f} x={x} y={top + h * f} width={w} height={3} fill={shade(wood.base, -0.2)} />
            ))}
          </Reveal>
          <Curtains c={c} x={x} w={w} y={top - 14} h={bottom - top + 14} />
          <Sconce c={c} x={x - 74} y={top + h * 0.45} />
          <Sconce c={c} x={x + w + 74} y={top + h * 0.45} />
        </G>
      );
      beams = <Path d={`M${x + 10} ${floorY} L${x + w - 10} ${floorY} L${x + w + 60} ${H} L${x - 60} ${H} Z`} fill={u('beam')} />;
      break;
    }
    case 'forest': {
      const w = Math.min(W * 0.62, 360);
      const x = cx - w / 2;
      const y = top + 10;
      const h = bottom - y;
      pane = `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
      const cols = 3;
      const rowsN = Math.max(3, Math.round(h / 90));
      feature = (
        <G>
          <Reveal c={c} d={pane} x={x} w={w} y2={y + h}>
            <Rect x={x} y={y} width={w} height={h} fill={u('dusk')} />
            <Path d={treeline(x - 20, x + w + 20, y + h * 0.78, h * 0.42, rng(21), true)} fill="#4c5a58" opacity={0.7} />
            <Rect x={x} y={y + h * 0.5} width={w} height={h * 0.5} fill={u('mist')} />
            <Path d={treeline(x - 20, x + w + 20, y + h * 0.9, h * 0.5, rng(5), true)} fill="#2b3833" />
            <Rect x={x} y={y + h * 0.65} width={w} height={h * 0.35} fill={u('mist')} />
            <Path d={treeline(x - 20, x + w + 20, y + h + 4, h * 0.62, rng(8), false)} fill="#151c17" />
            {Array.from({ length: cols - 1 }, (_, i) => (
              <Rect key={`c${i}`} x={x + (w / cols) * (i + 1) - 2} y={y} width={4} height={h} fill={shade(wood.base, -0.2)} />
            ))}
            {Array.from({ length: rowsN - 1 }, (_, i) => (
              <Rect key={`r${i}`} x={x} y={y + (h / rowsN) * (i + 1) - 1.5} width={w} height={3} fill={shade(wood.base, -0.2)} />
            ))}
          </Reveal>
          {/* ivy creeping over the top corners */}
          {[-1, 1].map((side) =>
            Array.from({ length: 16 }, (_, i) => {
              const r = rng(40 + i + (side > 0 ? 50 : 0));
              const lx = (side < 0 ? x : x + w) + side * (r() * 30 - 6) - side * i * 3;
              const ly = y - 10 + i * 9 + r() * 6;
              return <Path key={`${side}${i}`} d={`M${lx} ${ly} q 5 -6 10 0 q -5 7 -10 0 Z`} fill={i % 3 ? '#3d5a34' : '#4f6e3f'} opacity={0.9} transform={`rotate(${r() * 90 - 45} ${lx + 5} ${ly})`} />;
            })
          )}
          <Sconce c={c} x={x - 64} y={y + h * 0.42} />
          <Sconce c={c} x={x + w + 64} y={y + h * 0.42} />
        </G>
      );
      beams = <Path d={`M${x + 10} ${floorY} L${x + w - 10} ${floorY} L${x + w + 50} ${H} L${x - 50} ${H} Z`} fill={u('beam')} />;
      break;
    }
    case 'rose_window': {
      const rr = Math.min(fw * 0.38, (bottom - top) * 0.3);
      const cy = top + rr + 26;
      const archW = rr * 2 + 70;
      const ax = cx - archW / 2;
      const glass = ['#7a2b35', '#2e4a7d', '#5a3470', '#9c7f3e', '#2f6a55', '#8a4a30'].map((g) => mute(g, 0.3));
      const petals = Array.from({ length: 12 }, (_, i) => {
        const a0 = (i / 12) * Math.PI * 2;
        const a1 = ((i + 1) / 12) * Math.PI * 2;
        return <Path key={i} d={`M${cx} ${cy} L${cx + Math.cos(a0) * rr} ${cy + Math.sin(a0) * rr} A ${rr} ${rr} 0 0 1 ${cx + Math.cos(a1) * rr} ${cy + Math.sin(a1) * rr} Z`} fill={glass[i % glass.length]} />;
      });
      const surround = `M${ax} ${bottom} V${cy} Q ${ax} ${top - 24} ${cx} ${top - 34} Q ${ax + archW} ${top - 24} ${ax + archW} ${cy} V${bottom} Z`;
      pane = `M${cx - rr} ${cy} a ${rr} ${rr} 0 1 0 ${rr * 2} 0 a ${rr} ${rr} 0 1 0 ${-rr * 2} 0 Z`;
      const lancets = [-1, 0, 1].map((k) => {
        const lw = rr * 0.34;
        const lx = cx + k * rr * 0.62 - lw / 2;
        const ly = cy + rr + 18;
        return { k, d: `M${lx} ${bottom - 8} V${ly + lw} Q ${lx} ${ly} ${lx + lw / 2} ${ly - lw * 0.35} Q ${lx + lw} ${ly} ${lx + lw} ${ly + lw} V${bottom - 8} Z` };
      });
      feature = (
        <G>
          {/* carved stone surround */}
          <Path d={surround} fill={u('stoneLight')} />
          <Path d={surround} fill={u('plasterTex')} />
          <Path d={surround} fill="none" stroke="#000" strokeOpacity={0.3} strokeWidth={3} />
          <G>
            {petals}
            {/* lead and stone tracery */}
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <Path key={i} d={`M${cx + Math.cos(a) * rr * 0.22} ${cy + Math.sin(a) * rr * 0.22} L${cx + Math.cos(a) * rr} ${cy + Math.sin(a) * rr}`} stroke="#5b544b" strokeWidth={3} />;
            })}
            {Array.from({ length: 12 }, (_, i) => {
              const a = ((i + 0.5) / 12) * Math.PI * 2;
              return <Circle key={`q${i}`} cx={cx + Math.cos(a) * rr * 0.64} cy={cy + Math.sin(a) * rr * 0.64} r={rr * 0.13} fill={mute('#d9b968', 0.3)} stroke="#5b544b" strokeWidth={2.5} />;
            })}
            <Circle cx={cx} cy={cy} r={rr * 0.22} fill={mute('#e6cd8a', 0.2)} stroke="#5b544b" strokeWidth={3} />
            <Circle cx={cx} cy={cy} r={rr} fill={u('glow')} />
            <Circle cx={cx} cy={cy} r={rr} fill="none" stroke="#6b645a" strokeWidth={9} />
            <Circle cx={cx} cy={cy} r={rr + 4} fill="none" stroke="#000" strokeOpacity={0.3} strokeWidth={2} />
          </G>
          {lancets.map(({ k, d }) => (
            <G key={k}>
              <Path d={d} fill={glass[(k + 4) % glass.length]} />
              <Path d={d} fill={u('glow')} />
              <Path d={d} fill="none" stroke="#6b645a" strokeWidth={5} />
            </G>
          ))}
          <Sconce c={c} x={ax - 46} y={cy + rr * 0.5} arms={3} />
          <Sconce c={c} x={ax + archW + 46} y={cy + rr * 0.5} arms={3} />
        </G>
      );
      pane = '';
      beams = (
        <G>
          <Path d={`M${cx - rr * 0.6} ${cy} L${cx + rr * 0.6} ${cy} L${cx + W * 0.3} ${H} L${cx - W * 0.05} ${H} Z`} fill={u('beam')} />
          <Path d={`M${cx - rr * 0.2} ${cy + rr} L${cx + rr * 0.3} ${cy + rr} L${cx + W * 0.12} ${H} L${cx - W * 0.2} ${H} Z`} fill={u('beam')} />
        </G>
      );
      break;
    }
    case 'gallery': {
      const w = Math.min(W * 0.84, 540);
      const x = cx - w / 2;
      const y = top + 16;
      const h = Math.min(bottom - y, w * 0.62);
      pane = `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
      feature = (
        <G>
          <Reveal c={c} d={pane} x={x} w={w} y2={y + h} depth={8}>
            <Rect x={x} y={y} width={w} height={h} fill={u('day')} />
            <Path d={`M${x} ${y + h * 0.66} Q ${x + w * 0.25} ${y + h * 0.52} ${x + w * 0.5} ${y + h * 0.64} T ${x + w} ${y + h * 0.58} V${y + h} H${x} Z`} fill="#b6c1b6" />
            <Path d={treeline(x, x + w, y + h * 0.72, h * 0.12, rng(31), false)} fill="#8fa08a" opacity={0.8} />
            <Path d={`M${x} ${y + h * 0.8} Q ${x + w * 0.3} ${y + h * 0.68} ${x + w * 0.6} ${y + h * 0.8} T ${x + w} ${y + h * 0.75} V${y + h} H${x} Z`} fill="#7d9075" />
            <Path d={treeline(x, x + w * 0.4, y + h + 2, h * 0.3, rng(12), false)} fill="#4f6247" />
            {[1 / 3, 2 / 3].map((f) => (
              <Rect key={f} x={x + w * f - 2} y={y} width={4} height={h} fill="#2b2f31" />
            ))}
            <Rect x={x} y={y + h * 0.7} width={w} height={3} fill="#2b2f31" />
          </Reveal>
          {/* sheer curtains */}
          {[-1, 1].map((side) => (
            <Rect key={side} x={side < 0 ? x - 30 : x + w - 40} y={y - 10} width={70} height={h + 16} fill={u('sheer')} />
          ))}
          <Rect x={cx - 1} y={0} width={2} height={y - 34} fill="#2b2f31" />
          <Path d={`M${cx - 28} ${y - 10} Q ${cx} ${y - 50} ${cx + 28} ${y - 10} Z`} fill={u('iron')} />
          <Ellipse cx={cx} cy={y - 9} rx={14} ry={4} fill="#fff6d8" />
          <Circle cx={cx} cy={y + 10} r={70} fill={u('warm')} />
        </G>
      );
      beams = <Path d={`M${x + 20} ${floorY} L${x + w - 20} ${floorY} L${x + w + 40} ${H} L${x - 40} ${H} Z`} fill={u('beam')} />;
      break;
    }
    case 'starry':
    default: {
      const lw = Math.min(fw * 0.36, 130);
      const gap = lw * 0.36;
      const y = top + 6;
      const h = bottom - y;
      const xs = [cx - gap / 2 - lw, cx + gap / 2];
      const lancet = (lx: number) => `M${lx} ${y + h} V${y + lw * 0.8} Q ${lx} ${y + lw * 0.1} ${lx + lw / 2} ${y - lw * 0.1} Q ${lx + lw} ${y + lw * 0.1} ${lx + lw} ${y + lw * 0.8} V${y + h} Z`;
      pane = xs.map(lancet).join(' ');
      const r = rng(3);
      const sx = xs[0];
      const sw = xs[1] + lw - sx;
      feature = (
        <G>
          {/* stone surround for the pair */}
          <Path d={`M${sx - 22} ${y + h + 8} V${y + lw * 0.6} Q ${sx - 22} ${y - lw * 0.5} ${cx} ${y - lw * 0.55} Q ${sx + sw + 22} ${y - lw * 0.5} ${sx + sw + 22} ${y + lw * 0.6} V${y + h + 8} Z`} fill={u('stoneLight')} />
          <Path d={`M${sx - 22} ${y + h + 8} V${y + lw * 0.6} Q ${sx - 22} ${y - lw * 0.5} ${cx} ${y - lw * 0.55} Q ${sx + sw + 22} ${y - lw * 0.5} ${sx + sw + 22} ${y + lw * 0.6} V${y + h + 8} Z`} fill={u('plasterTex')} />
          <Reveal c={c} d={pane} x={sx} w={sw} y2={y + h} depth={8}>
            <Rect x={sx} y={y - lw} width={sw} height={h + lw} fill={u('sky')} />
            {/* the Milky Way: a soft diagonal band, densely starred */}
            <Path d={`M${sx - 20} ${y + h * 0.7} L${sx + sw + 20} ${y - 10} L${sx + sw + 20} ${y + h * 0.25} L${sx - 20} ${y + h * 0.95} Z`} fill={u('milky')} />
            {Array.from({ length: 160 }, (_, i) => {
              const t = r();
              const band = r() < 0.6;
              const px = sx + t * sw;
              const py = band ? y + h * (0.82 - t * 0.75) + (r() - 0.5) * h * 0.22 : y + r() * h * 0.8;
              return <Circle key={i} cx={px} cy={py} r={r() * 0.9 + 0.25} fill="#fffaf0" opacity={0.35 + r() * 0.6} />;
            })}
            <Path d={`M${sx - 10} ${y + h} L${sx + sw * 0.15} ${y + h * 0.78} L${sx + sw * 0.3} ${y + h * 0.84} L${sx + sw * 0.5} ${y + h * 0.7} L${sx + sw * 0.7} ${y + h * 0.82} L${sx + sw * 0.85} ${y + h * 0.75} L${sx + sw + 10} ${y + h * 0.86} V${y + h} Z`} fill="#141526" />
            <Path d={treeline(sx - 10, sx + sw + 10, y + h, h * 0.08, rng(17), true)} fill="#090a12" />
          </Reveal>
          <Sconce c={c} x={sx - 70} y={y + h * 0.5} />
          <Sconce c={c} x={sx + sw + 70} y={y + h * 0.5} />
        </G>
      );
      beams = <Path d={`M${sx} ${floorY} L${sx + sw} ${floorY} L${sx + sw + 50} ${H} L${sx - 50} ${H} Z`} fill={u('beam')} />;
      break;
    }
  }

  // Floorboards: perspective planks, each a slightly different tone.
  const planks = 16;
  const vx = (i: number) => -W * 0.5 + (i / planks) * W * 2;
  const rb = rng(13);
  const floor = Array.from({ length: planks }, (_, i) => {
    const a = vx(i);
    const b = vx(i + 1);
    return <Path key={i} d={`M${cx + (a - cx) * 0.4} ${floorY} L${cx + (b - cx) * 0.4} ${floorY} L${b} ${H} L${a} ${H} Z`} fill={shade(p.floor, (rb() - 0.5) * 0.18)} stroke="#000" strokeOpacity={0.35} strokeWidth={0.8} />;
  });

  // Rug in perspective: a trapezoid with a border, a field and a medallion.
  const ry0 = floorY + (H - floorY) * 0.14;
  const ry1 = floorY + (H - floorY) * 0.78;
  const rwTop = Math.min(W * 0.62, 400);
  const rwBot = Math.min(W * 0.96, 560);
  const trap = (inset: number) => `M${cx - rwTop / 2 + inset} ${ry0 + inset * 0.5} L${cx + rwTop / 2 - inset} ${ry0 + inset * 0.5} L${cx + rwBot / 2 - inset * 1.3} ${ry1 - inset * 0.6} L${cx - rwBot / 2 + inset * 1.3} ${ry1 - inset * 0.6} Z`;
  const rug = mute(shade(p.accent, -0.25), 0.4);

  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <TexturePattern id={id('plasterTex')} kind="plaster" scale={0.6} />
        <TexturePattern id={id('grain')} kind="wood" scale={0.5} />
        <TexturePattern id={id('floorTex')} kind="wood" scale={0.9} />
        <TexturePattern id={id('cloth')} kind="cloth" scale={0.6} />
        <ClipPath id={id('pane')}>
          <Path d={pane || 'M0 0'} />
        </ClipPath>
        <LinearGradient id={id('wall')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(p.wall, -0.45)} />
          <Stop offset="0.6" stopColor={shade(p.wall, -0.1)} />
          <Stop offset="1" stopColor={shade(p.wall, -0.2)} />
        </LinearGradient>
        <RadialGradient id={id('wallLight')} cx="50%" cy="45%" r="55%">
          <Stop offset="0" stopColor={lightColor} stopOpacity={night ? 0.18 : 0.3} />
          <Stop offset="1" stopColor={lightColor} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={id('floorShade')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.55} />
          <Stop offset="0.3" stopColor="#000" stopOpacity={0.15} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.45} />
        </LinearGradient>
        <LinearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#070a18" />
          <Stop offset="0.7" stopColor="#1b2444" />
          <Stop offset="1" stopColor="#38406a" />
        </LinearGradient>
        <LinearGradient id={id('dusk')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3b4a63" />
          <Stop offset="0.55" stopColor="#a5867a" />
          <Stop offset="1" stopColor="#d9a77f" />
        </LinearGradient>
        <LinearGradient id={id('mist')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#c7b9b0" stopOpacity={0} />
          <Stop offset="1" stopColor="#c7b9b0" stopOpacity={0.45} />
        </LinearGradient>
        <LinearGradient id={id('day')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#9fb8cc" />
          <Stop offset="0.7" stopColor="#dfe6e6" />
          <Stop offset="1" stopColor="#eef0ea" />
        </LinearGradient>
        <LinearGradient id={id('milky')} x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor="#cdbfe8" stopOpacity={0} />
          <Stop offset="0.5" stopColor="#d8cfee" stopOpacity={0.22} />
          <Stop offset="1" stopColor="#cdbfe8" stopOpacity={0} />
        </LinearGradient>
        <RadialGradient id={id('moon')} cx="40%" cy="40%" r="60%">
          <Stop offset="0" stopColor="#fffbea" />
          <Stop offset="0.85" stopColor="#ece0bd" />
          <Stop offset="1" stopColor="#cfc09a" />
        </RadialGradient>
        <RadialGradient id={id('moonGlow')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#e9ecff" stopOpacity={0.3} />
          <Stop offset="1" stopColor="#e9ecff" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={id('glass')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#fff" stopOpacity={0.1} />
          <Stop offset="0.35" stopColor="#fff" stopOpacity={0.02} />
          <Stop offset="0.5" stopColor="#fff" stopOpacity={0.07} />
          <Stop offset="1" stopColor="#fff" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={id('sill')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(wood.light, 0.1)} />
          <Stop offset="1" stopColor={shade(wood.dark, -0.2)} />
        </LinearGradient>
        <LinearGradient id={id('drape')} x1="0" y1="0" x2="1" y2="0">
          {Array.from({ length: 11 }, (_, i) => (
            <Stop key={i} offset={i / 10} stopColor={shade(accent, [0.08, -0.32, 0.04, -0.4, 0.12, -0.28, 0.02, -0.36, 0.1, -0.3, -0.45][i])} />
          ))}
        </LinearGradient>
        <LinearGradient id={id('drapeShade')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.35} />
          <Stop offset="0.3" stopColor="#000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.3} />
        </LinearGradient>
        <LinearGradient id={id('sheer')} x1="0" y1="0" x2="1" y2="0">
          {Array.from({ length: 7 }, (_, i) => (
            <Stop key={i} offset={i / 6} stopColor="#ffffff" stopOpacity={i % 2 ? 0.28 : 0.12} />
          ))}
        </LinearGradient>
        <LinearGradient id={id('brass')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#e9cf8f" />
          <Stop offset="0.5" stopColor="#a8864f" />
          <Stop offset="1" stopColor="#5e4824" />
        </LinearGradient>
        <RadialGradient id={id('brassBall')} cx="35%" cy="35%" r="65%">
          <Stop offset="0" stopColor="#f5e2ae" />
          <Stop offset="1" stopColor="#6e5527" />
        </RadialGradient>
        <LinearGradient id={id('iron')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#1f2224" />
          <Stop offset="0.35" stopColor="#5a6164" />
          <Stop offset="1" stopColor="#1a1c1e" />
        </LinearGradient>
        <LinearGradient id={id('wax')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#bfb196" />
          <Stop offset="0.35" stopColor="#f3e9d2" />
          <Stop offset="1" stopColor="#a99b80" />
        </LinearGradient>
        <LinearGradient id={id('flame')} x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0" stopColor="#8aa2d8" />
          <Stop offset="0.2" stopColor="#fff4cf" />
          <Stop offset="0.65" stopColor="#ffc451" />
          <Stop offset="1" stopColor="#e86f1a" stopOpacity={0.2} />
        </LinearGradient>
        <RadialGradient id={id('flameGlow')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#ffd98a" stopOpacity={0.6} />
          <Stop offset="1" stopColor="#ffb347" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={id('warm')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#ffc879" stopOpacity={0.16} />
          <Stop offset="1" stopColor="#ffc879" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={id('stone')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.15} />
          <Stop offset="1" stopColor="#ffb46b" stopOpacity={0.12} />
        </LinearGradient>
        <LinearGradient id={id('stoneLight')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#6a645c" />
          <Stop offset="0.5" stopColor="#8c857a" />
          <Stop offset="1" stopColor="#5e584f" />
        </LinearGradient>
        <RadialGradient id={id('firebox')} cx="50%" cy="100%" r="90%">
          <Stop offset="0" stopColor="#7a3a14" stopOpacity={0.9} />
          <Stop offset="0.5" stopColor="#2a140b" stopOpacity={0.6} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={id('fire')} cx="50%" cy="85%" r="60%">
          <Stop offset="0" stopColor="#ffd36b" stopOpacity={0.9} />
          <Stop offset="1" stopColor="#ff5a1f" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={id('log')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#6b4a32" />
          <Stop offset="0.6" stopColor="#3a2619" />
          <Stop offset="1" stopColor="#ff8a3a" />
        </LinearGradient>
        <LinearGradient id={id('gilt')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#e6c77e" />
          <Stop offset="0.4" stopColor="#8f6c2e" />
          <Stop offset="0.7" stopColor="#d6b46a" />
          <Stop offset="1" stopColor="#5e451c" />
        </LinearGradient>
        <LinearGradient id={id('varnish')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#5a3a10" stopOpacity={0.35} />
          <Stop offset="0.5" stopColor="#fff" stopOpacity={0.05} />
          <Stop offset="1" stopColor="#2a1a08" stopOpacity={0.45} />
        </LinearGradient>
        <RadialGradient id={id('glow')} cx="50%" cy="45%" r="55%">
          <Stop offset="0" stopColor="#fff2cc" stopOpacity={0.3} />
          <Stop offset="1" stopColor="#fff2cc" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={id('beam')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={lightColor} stopOpacity={night ? 0.1 : 0.16} />
          <Stop offset="1" stopColor={lightColor} stopOpacity={0} />
        </LinearGradient>
        <RadialGradient id={id('rugField')} cx="50%" cy="50%" r="60%">
          <Stop offset="0" stopColor={shade(rug, 0.1)} />
          <Stop offset="1" stopColor={shade(rug, -0.25)} />
        </RadialGradient>
        <RadialGradient id={id('podiumLight')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#ffe6b0" stopOpacity={0.22} />
          <Stop offset="1" stopColor="#ffe6b0" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={id('vignette')} cx="50%" cy="50%" r="72%">
          <Stop offset="0.45" stopColor="#000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.7} />
        </RadialGradient>
      </Defs>

      {/* plastered wall, lit by the room's light source */}
      <Rect x={0} y={0} width={W} height={floorY} fill={u('wall')} />
      <Rect x={0} y={0} width={W} height={floorY} fill={u('plasterTex')} opacity={0.45} />
      <Rect x={0} y={0} width={W} height={floorY} fill={u('wallLight')} />
      {/* picture rail */}
      <Rect x={0} y={top - 40} width={W} height={5} fill={shade(wood.base, -0.1)} />
      <Rect x={0} y={top - 35} width={W} height={3} fill="#000" opacity={0.25} />
      {feature}

      {/* wainscoting: chair rail, raised panels and a skirting board, all in wood */}
      <Rect x={0} y={wainTop} width={W} height={floorY - wainTop} fill={shade(wood.base, -0.05)} />
      {Array.from({ length: Math.ceil(W / 96) }, (_, i) => {
        const px = i * 96 + 12;
        const py = wainTop + 18;
        const ph = floorY - wainTop - 40;
        if (ph < 8) return null;
        return (
          <G key={i}>
            <Rect x={px} y={py} width={72} height={ph} fill={shade(wood.base, 0.04)} />
            <Path d={`M${px} ${py + ph} V${py} H${px + 72}`} stroke="#000" strokeOpacity={0.45} strokeWidth={2.5} fill="none" />
            <Path d={`M${px + 72} ${py} V${py + ph} H${px}`} stroke="#fff" strokeOpacity={0.12} strokeWidth={2} fill="none" />
          </G>
        );
      })}
      <Rect x={0} y={wainTop} width={W} height={floorY - wainTop} fill={u('grain')} />
      <Rect x={0} y={wainTop - 4} width={W} height={10} fill={u('sill')} />
      <Rect x={0} y={wainTop + 6} width={W} height={4} fill="#000" opacity={0.3} />
      <Rect x={0} y={floorY - 16} width={W} height={16} fill={u('sill')} />

      {/* floor */}
      {floor}
      <Rect x={0} y={floorY} width={W} height={H - floorY} fill={u('floorTex')} />
      <Rect x={0} y={floorY} width={W} height={H - floorY} fill={u('floorShade')} />
      {beams}

      {/* rug, with a soft shadow, border, field, medallion and woven texture */}
      <Path d={trap(-4)} fill="#000" opacity={0.35} />
      <Path d={trap(0)} fill={shade(rug, -0.3)} />
      <Path d={trap(8)} fill={mute(shade(p.accent, 0.25), 0.5)} opacity={0.55} />
      <Path d={trap(13)} fill={u('rugField')} />
      <Ellipse cx={cx} cy={(ry0 + ry1) / 2} rx={rwTop * 0.28} ry={(ry1 - ry0) * 0.26} fill={shade(rug, -0.35)} opacity={0.5} />
      <Ellipse cx={cx} cy={(ry0 + ry1) / 2} rx={rwTop * 0.16} ry={(ry1 - ry0) * 0.14} fill={mute(shade(p.accent, 0.2), 0.5)} opacity={0.4} />
      <Path d={trap(0)} fill={u('cloth')} />
      {Array.from({ length: 40 }, (_, i) => {
        const fx = cx - rwBot / 2 + (i + 0.5) * (rwBot / 40);
        return <Rect key={i} x={fx} y={ry1} width={1.2} height={6} fill="#d8ccb0" opacity={0.6} />;
      })}

      {/* light pooling where the podium stands, and darker corners */}
      <Ellipse cx={cx} cy={floorY - H * 0.08} rx={W * 0.5} ry={H * 0.34} fill={u('podiumLight')} />
      <Rect x={0} y={0} width={W} height={H} fill={u('vignette')} />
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
