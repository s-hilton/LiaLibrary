// The rugs that can lie in front of the podium. Each is designed flat, in its own "world" units
// (half its width is 1), and projected onto the floor with the same vanishing point as the
// floorboards, so it lies on the floor in perspective rather than standing up like a sticker.
import { useId, type ReactNode } from 'react';
import Svg, { ClipPath, Defs, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { shade, type Palette, type RugId } from '@/lib/design';

import { texturePattern } from './materials';

type Pt = [number, number];

/** Seeded pseudo-random numbers, so fur, moss and stars stay put between renders. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

/** Blend two #rrggbb colours: t = 0 is `a`, 1 is `b`. */
function mix(a: string, b: string, t: number) {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((x >> sh) & 255) * (1 - t) + ((y >> sh) & 255) * t);
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}

// The floorboards in Backdrop converge so a board's width at the back of the floor is 0.35 of its
// width at the front; their vanishing point is this far above the floor line, in floor depths.
const VANISH = 0.35 / 0.65;
/** How steeply we look down at the floor: higher shows a rug deeper from front to back. */
const LOOK_DOWN = 0.85;
/** Where the middle of the rug lies, as a fraction of the way from the floor line to the front. */
const RUG_MIDDLE = 0.42;

/** Projects a point on the rug (u across, v towards the viewer; 1 = half the rug's width) to the screen. */
export function floorProjector(W: number, H: number, floorY: number) {
  const depth = H - floorY;
  const camera = (1 + VANISH) * depth; // the eye's height above the floor, in screen px at the front
  const horizon = floorY - VANISH * depth;
  const front = camera / LOOK_DOWN; // distance to the front of the floor
  const mid = (RUG_MIDDLE + VANISH) / (1 + VANISH); // scale at the rug's middle
  const centre = front / mid;
  const half = Math.min(W * 0.43, 310) / mid; // half the rug's width, in world px
  const at = (u: number, v: number): Pt => {
    const s = front / (centre - v * half);
    return [W / 2 + u * half * s, horizon + camera * s];
  };
  /** A world length as screen px at the rug's middle, for stroke widths. */
  const px = (w: number) => w * half * mid;
  return { at, px };
}

type Rug = {
  /** The rug's outline; `grow` > 1 is a little larger, for its shadow. */
  outline: (grow: number) => string;
  /** Drawn under the rug: fringe and tassels. */
  under?: ReactNode;
  body: ReactNode;
  /** Drawn over the rug's lighting, unclipped: fluffy edges. */
  over?: ReactNode;
};

/** A rug of the given kind lying on the floor of a room W x H whose wall meets the floor at floorY. */
export function RugLayer({ kind, W, H, floorY, palette }: { kind: RugId; W: number; H: number; floorY: number; palette: Palette }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (kind === 'none') return null;
  const id = (n: string) => `rug${n}${uid}`;
  const rug = drawRug(kind, floorProjector(W, H, floorY), palette);
  return (
    <G>
      <Defs>
        <ClipPath id={id('clip')}>
          <Path d={rug.outline(1)} />
        </ClipPath>
        {texturePattern(id('weave'), 'weave', 56)}
        <RadialGradient id={id('light')} cx="48%" cy="30%" r="75%">
          <Stop offset="0" stopColor="#fff3d6" stopOpacity={0.14} />
          <Stop offset="0.6" stopColor="#000" stopOpacity={0.04} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.32} />
        </RadialGradient>
      </Defs>
      {/* a soft shadow where the rug's edge lifts off the boards */}
      <Path d={rug.outline(1.045)} fill="#000" opacity={0.16} />
      <Path d={rug.outline(1.02)} fill="#000" opacity={0.22} />
      {rug.under}
      <G clipPath={`url(#${id('clip')})`}>
        {rug.body}
        <Rect x={0} y={floorY} width={W} height={H - floorY} fill={`url(#${id('weave')})`} opacity={0.22} />
        <Path d={rug.outline(1)} fill={`url(#${id('light')})`} />
      </G>
      {rug.over}
    </G>
  );
}

/** A little picture of a rug on a floor, for pickers. */
export function RugSwatch({ kind, palette, width = 84 }: { kind: RugId; palette: Palette; width?: number }) {
  const W = 300;
  const view = { y: 166, h: 112 };
  const height = (width * view.h) / W;
  return (
    <Svg width={width} height={height} viewBox={`0 ${view.y} ${W} ${view.h}`}>
      <Rect x={0} y={view.y} width={W} height={view.h} fill={shade(palette.floor, -0.1)} />
      {kind === 'none' ? (
        <Path d={`M${W / 2 - 22} ${view.y + 34} l44 44 M${W / 2 + 22} ${view.y + 34} l-44 44`} stroke={shade(palette.floor, 0.35)} strokeWidth={6} strokeLinecap="round" />
      ) : (
        <RugLayer kind={kind} W={W} H={300} floorY={150} palette={palette} />
      )}
    </Svg>
  );
}

function drawRug(kind: Exclude<RugId, 'none'>, proj: ReturnType<typeof floorProjector>, pal: Palette): Rug {
  const { at, px } = proj;
  const P = (u: number, v: number) => {
    const [x, y] = at(u, v);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  const poly = (pts: Pt[]) => `M${pts.map(([u, v]) => P(u, v)).join(' L')} Z`;
  const line = (pts: Pt[]) => `M${pts.map(([u, v]) => P(u, v)).join(' L')}`;
  const rect = (u0: number, v0: number, u1: number, v1: number) => poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  /** An oval (a circle when ru = rv) on the floor, optionally with a wavy edge. */
  const ovalPts = (cu: number, cv: number, ru: number, rv: number, n = 64, edge?: (a: number) => number): Pt[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const k = edge ? edge(a) : 1;
      return [cu + Math.cos(a) * ru * k, cv + Math.sin(a) * rv * k];
    });
  const oval = (cu: number, cv: number, ru: number, rv: number, n = 64, edge?: (a: number) => number) => poly(ovalPts(cu, cv, ru, rv, n, edge));
  /** A star or rosette with `n` points. */
  const star = (cu: number, cv: number, r0: number, r1: number, n: number, turn = 0) =>
    poly(Array.from({ length: n * 2 }, (_, i) => {
      const a = (i / (n * 2)) * Math.PI * 2 + turn;
      const r = i % 2 ? r0 : r1;
      return [cu + Math.cos(a) * r, cv + Math.sin(a) * r] as Pt;
    }));
  /** A pointed leaf from (cu, cv), `len` long, pointing at angle `a`. */
  const leaf = (cu: number, cv: number, len: number, wid: number, a: number) => {
    const pts: Pt[] = [];
    const ax = Math.cos(a);
    const ay = Math.sin(a);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const w = Math.sin(t * Math.PI) * wid;
      pts.push([cu + ax * len * t - ay * w, cv + ay * len * t + ax * w]);
    }
    for (let i = 7; i > 0; i--) {
      const t = i / 8;
      const w = Math.sin(t * Math.PI) * wid;
      pts.push([cu + ax * len * t + ay * w, cv + ay * len * t - ax * w]);
    }
    return poly(pts);
  };
  /** Knotted fringe along the rug's left and right ends, from v0 to v1. */
  const fringe = (D: number, color: string, len = 0.06, step = 0.03) => {
    const d: string[] = [];
    for (const side of [-1, 1])
      for (let v = -D + step / 2; v < D; v += step) d.push(line([[side, v], [side * (1 + len), v + (((v * 97) % 1) - 0.5) * 0.01]]));
    return <Path d={d.join(' ')} stroke={color} strokeWidth={Math.max(0.7, px(0.008))} strokeLinecap="round" fill="none" opacity={0.9} />;
  };

  switch (kind) {
    case 'persian':
    case 'oushak': {
      const c =
        kind === 'persian'
          ? { field: '#8a1e24', border: '#1c2846', guard: '#ecdcb6', gold: '#c99a3e', medal: '#1c2846', inner: '#ecdcb6', core: '#a32a2a', motif: '#5c1218' }
          : { field: '#dfb3a4', border: '#91a687', guard: '#f4e8d2', gold: '#c47d62', medal: '#f4e8d2', inner: '#9fb4c2', core: '#c47d62', motif: '#c9988a' };
      const D = 0.64;
      const band = (inset: number, fill: string) => <Path d={rect(-1 + inset, -D + inset, 1 - inset, D - inset)} fill={fill} />;
      const fi = 0.19; // where the field starts
      // little rosettes around the border, linked by a vine
      const rosettes: ReactNode[] = [];
      const bi = 0.105;
      const vine: Pt[] = [];
      const per = (2 * (2 - 2 * bi) + 2 * (2 * D - 2 * bi));
      const n = 30;
      for (let i = 0; i < n; i++) {
        let d = (i / n) * per;
        let pt: Pt;
        const wU = 2 - 2 * bi;
        const wV = 2 * D - 2 * bi;
        if (d < wU) pt = [-1 + bi + d, -D + bi];
        else if ((d -= wU) < wV) pt = [1 - bi, -D + bi + d];
        else if ((d -= wV) < wU) pt = [1 - bi - d, D - bi];
        else pt = [-1 + bi, D - bi - (d - wU)];
        vine.push(pt);
        rosettes.push(<Path key={i} d={star(pt[0], pt[1], 0.022, 0.045, 4, Math.PI / 4)} fill={i % 2 ? c.gold : c.guard} />);
        rosettes.push(<Path key={`d${i}`} d={oval(pt[0], pt[1], 0.012, 0.012, 10)} fill={c.field} />);
      }
      // the field's small repeating motif
      const field: ReactNode[] = [];
      for (let u = -1 + fi + 0.07; u < 1 - fi; u += 0.13)
        for (let v = -D + fi + 0.07; v < D - fi; v += 0.13) {
          if ((u / 0.5) ** 2 + (v / 0.42) ** 2 < 1.1) continue;
          field.push(<Path key={`${u}${v}`} d={star(u, v, 0.012, 0.03, 4)} fill={c.motif} opacity={0.85} />);
        }
      // the medallion: a scalloped lozenge
      const lozenge = (ru: number, rv: number, scallop: number) =>
        poly(Array.from({ length: 96 }, (_, i) => {
          const a = (i / 96) * Math.PI * 2;
          const r = (1 / (Math.abs(Math.cos(a)) / ru + Math.abs(Math.sin(a)) / rv)) * (1 + scallop * Math.cos(a * 16));
          return [Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25] as Pt;
        }));
      // corner spandrels: a quarter of the medallion in each corner of the field
      const corner = (su: number, sv: number) => {
        const cu = su * (1 - fi);
        const cv = sv * (D - fi);
        const pts: Pt[] = [[cu, cv]];
        for (let i = 0; i <= 16; i++) {
          const a = (i / 16) * (Math.PI / 2);
          const r = 1 + 0.06 * Math.cos(a * 12);
          pts.push([cu - su * Math.cos(a) * 0.3 * r, cv - sv * Math.sin(a) * 0.22 * r]);
        }
        return poly(pts);
      };
      return {
        outline: (g) => rect(-g, -D * g, g, D * g),
        under: fringe(D, '#efe3c8'),
        body: (
          <G>
            {band(0, c.border)}
            {band(0.03, c.guard)}
            {band(0.042, c.border)}
            <Path d={line([...vine, vine[0]])} stroke={c.gold} strokeWidth={px(0.008)} fill="none" opacity={0.7} />
            {rosettes}
            {band(fi - 0.03, c.gold)}
            {band(fi - 0.018, c.guard)}
            {band(fi, c.field)}
            {field}
            {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([su, sv]) => (
              <G key={`${su}${sv}`}>
                <Path d={corner(su, sv)} fill={c.medal} />
              </G>
            ))}
            {/* pendants at either tip of the medallion, then the medallion itself */}
            {[-1, 1].map((s) => <Path key={s} d={star(s * 0.6, 0, 0.03, 0.07, 4)} fill={c.gold} />)}
            <Path d={lozenge(0.48, 0.4, 0.05)} fill={c.gold} />
            <Path d={lozenge(0.45, 0.37, 0.05)} fill={c.medal} />
            <Path d={lozenge(0.3, 0.25, 0.04)} fill={c.inner} />
            <Path d={star(0, 0, 0.07, 0.15, 8)} fill={c.core} />
            <Path d={star(0, 0, 0.03, 0.065, 8, Math.PI / 8)} fill={c.gold} />
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
              return <Path key={i} d={leaf(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.1, 0.025, a)} fill={c.core} opacity={0.8} />;
            })}
          </G>
        ),
      };
    }

    case 'braided': {
      const R = 0.86;
      const rag = ['#8b5a44', '#d1b184', '#6d7c58', '#b5654b', '#e6d6b6', '#5d6d84', '#a8814f', '#7a4a52'];
      const colors = rag.map((col, i) => mix(col, pal.spines[i % pal.spines.length], 0.3));
      const rings = 9;
      const w = R / (rings + 0.6);
      const out: ReactNode[] = [];
      for (let k = 0; k < rings; k++) {
        const r0 = R - k * w;
        const col = colors[k % colors.length];
        out.push(<Path key={`r${k}`} d={oval(0, 0, r0, r0 * 0.78, 72)} fill={col} />);
        // the plait: little slanted stitches all the way round, leaning one way then the other
        const rm = r0 - w / 2;
        const count = Math.max(10, Math.round(rm * 46));
        const d: string[] = [];
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          const da = ((k % 2 ? 1 : -1) * 0.6 * Math.PI * 2) / count;
          const ri = rm - w * 0.36;
          const ro = rm + w * 0.36;
          d.push(line([[Math.cos(a) * ri, Math.sin(a) * ri * 0.78], [Math.cos(a + da) * ro, Math.sin(a + da) * ro * 0.78]]));
        }
        out.push(<Path key={`s${k}`} d={d.join(' ')} stroke={shade(col, -0.35)} strokeWidth={px(0.012)} strokeLinecap="round" fill="none" opacity={0.55} />);
        out.push(<Path key={`g${k}`} d={oval(0, 0, r0 - w * 0.06, (r0 - w * 0.06) * 0.78, 72)} fill="none" stroke={shade(col, 0.3)} strokeWidth={px(0.006)} opacity={0.5} />);
        out.push(<Path key={`e${k}`} d={oval(0, 0, r0 - w, (r0 - w) * 0.78, 72)} fill="none" stroke="#000" strokeWidth={px(0.008)} opacity={0.25} />);
      }
      out.push(<Path key="mid" d={oval(0, 0, R - rings * w, (R - rings * w) * 0.78, 40)} fill={colors[rings % colors.length]} />);
      return { outline: (g) => oval(0, 0, R * g, R * 0.78 * g, 72), body: <G>{out}</G> };
    }

    case 'sheepskin': {
      // a lobed pelt with a soft, scalloped edge of fluffy locks
      const shape = (a: number) => 1 + 0.1 * Math.sin(3 * a + 0.4) + 0.07 * Math.sin(5 * a + 1.3) + 0.04 * Math.sin(11 * a);
      const edge = (a: number) => shape(a) + 0.03 * Math.abs(Math.sin(a * 34));
      const r = rng(31);
      const light: string[] = [];
      const dark: string[] = [];
      // little curled locks of wool, each a short curved stroke
      for (let i = 0; i < 520; i++) {
        const a = r() * Math.PI * 2;
        const m = Math.sqrt(r()) * 0.93 * shape(a);
        const u = Math.cos(a) * 0.9 * m;
        const v = Math.sin(a) * 0.62 * m;
        const t = r() * Math.PI * 2;
        const l = 0.022 + r() * 0.02;
        const lock = line([[u, v], [u + Math.cos(t) * l + Math.cos(t + 1.6) * l * 0.6, v + Math.sin(t) * l + Math.sin(t + 1.6) * l * 0.6], [u + Math.cos(t) * l * 1.6, v + Math.sin(t) * l * 1.6]]);
        (i % 3 ? light : dark).push(lock);
      }
      return {
        outline: (g) => oval(0, 0, 0.9 * g, 0.62 * g, 160, edge),
        body: (
          <G>
            <Path d={oval(0, 0, 0.9, 0.62, 160, edge)} fill="#e9dfcb" />
            <Path d={oval(0.02, 0.03, 0.72, 0.48, 80, shape)} fill="#f3ecdf" />
            <Path d={oval(0.04, 0.05, 0.45, 0.3, 64, shape)} fill="#f9f4ea" />
            <Path d={dark.join(' ')} stroke="#d3c6ad" strokeWidth={px(0.02)} strokeLinecap="round" fill="none" opacity={0.55} />
            <Path d={light.join(' ')} stroke="#fffcf5" strokeWidth={px(0.02)} strokeLinecap="round" fill="none" opacity={0.75} />
          </G>
        ),
      };
    }

    case 'kilim': {
      const D = 0.6;
      const c = { red: '#b14e2b', mustard: '#d59d2e', teal: '#2e6d6a', cream: '#efdfc0', brown: '#3d2618', rose: '#c8786a' };
      const stepped = (cu: number, cv: number, ru: number, rv: number, steps: number) => {
        const pts: Pt[] = [];
        const corner = (su: number, sv: number, rev: boolean) => {
          const run: Pt[] = [];
          for (let i = 0; i < steps; i++) {
            const t0 = i / steps;
            const t1 = (i + 1) / steps;
            run.push([cu + su * ru * (1 - t0), cv + sv * rv * t0], [cu + su * ru * (1 - t0), cv + sv * rv * t1]);
          }
          return rev ? run.reverse() : run;
        };
        pts.push(...corner(1, -1, false), ...corner(-1, -1, true), ...corner(-1, 1, false), ...corner(1, 1, true));
        return poly(pts);
      };
      const ends: ReactNode[] = [];
      const stripes: [number, number, string][] = [[0.8, 1, c.cream], [0.84, 0.86, c.teal], [0.89, 0.9, c.brown], [0.93, 0.95, c.mustard]];
      for (const side of [-1, 1])
        stripes.forEach(([a, b, col], i) => ends.push(<Path key={`${side}${i}`} d={rect(side * a, -D, side * b, D)} fill={col} />));
      // a saw-tooth border of little triangles along the long edges
      const teeth: string[] = [];
      for (const sv of [-1, 1])
        for (let u = -0.8; u < 0.79; u += 0.08) teeth.push(poly([[u, sv * (D - 0.02)], [u + 0.08, sv * (D - 0.02)], [u + 0.04, sv * (D - 0.11)]]));
      return {
        outline: (g) => rect(-g, -D * g, g, D * g),
        under: fringe(D, '#efe3c8', 0.07, 0.025),
        body: (
          <G>
            <Path d={rect(-1, -D, 1, D)} fill={c.red} />
            <Path d={teeth.join(' ')} fill={c.brown} />
            <Path d={rect(-0.8, -D + 0.13, 0.8, -D + 0.15)} fill={c.cream} />
            <Path d={rect(-0.8, D - 0.15, 0.8, D - 0.13)} fill={c.cream} />
            {ends}
            {[-0.5, 0, 0.5].map((u, i) => (
              <G key={u}>
                <Path d={stepped(u, 0, 0.23, 0.34, 5)} fill={c.brown} />
                <Path d={stepped(u, 0, 0.19, 0.28, 5)} fill={i === 1 ? c.mustard : c.teal} />
                <Path d={stepped(u, 0, 0.12, 0.17, 4)} fill={c.cream} />
                <Path d={stepped(u, 0, 0.06, 0.08, 3)} fill={i === 1 ? c.teal : c.rose} />
              </G>
            ))}
            {[-0.25, 0.25].map((u) => (
              <G key={u}>
                <Path d={rect(u - 0.012, -0.12, u + 0.012, 0.12)} fill={c.cream} />
                <Path d={rect(u - 0.07, -0.016, u + 0.07, 0.016)} fill={c.cream} />
              </G>
            ))}
          </G>
        ),
      };
    }

    case 'moroccan': {
      const D = 0.62;
      const r = rng(9);
      const lattice: string[] = [];
      // wobbly, hand-knotted diamond lines
      for (let k = -10; k <= 10; k++)
        for (const dir of [-1, 1]) {
          const pts: Pt[] = [];
          for (let t = -1; t <= 1.001; t += 0.1) {
            const v = t * D;
            pts.push([k * 0.18 + dir * v * 0.5 + Math.sin(t * 9 + k) * 0.007, v]);
          }
          lattice.push(line(pts));
        }
      const pile: string[] = [];
      for (let i = 0; i < 420; i++) {
        const u = -1 + r() * 2;
        const v = -D + r() * 2 * D;
        pile.push(line([[u, v], [u + 0.01, v + 0.025]]));
      }
      const tassels: string[] = [];
      for (const side of [-1, 1])
        for (let v = -D + 0.04; v < D; v += 0.08) tassels.push(line([[side, v], [side * 1.05, v - 0.012], [side * 1.08, v]]), line([[side, v], [side * 1.05, v + 0.012], [side * 1.08, v]]));
      return {
        outline: (g) => rect(-g, -D * g, g, D * g),
        under: <Path d={tassels.join(' ')} stroke="#efe8da" strokeWidth={px(0.012)} strokeLinecap="round" fill="none" />,
        body: (
          <G>
            <Path d={rect(-1, -D, 1, D)} fill="#efe8da" />
            <Path d={pile.join(' ')} stroke="#d6cbb6" strokeWidth={px(0.012)} strokeLinecap="round" fill="none" opacity={0.7} />
            <Path d={lattice.join(' ')} stroke="#4a423c" strokeWidth={px(0.009)} strokeLinecap="round" fill="none" opacity={0.75} />
          </G>
        ),
      };
    }

    case 'celestial': {
      const R = 0.88;
      const c = { night: '#1b2552', deep: '#121a3d', gold: '#d6b04c', pale: '#f2e4b0' };
      const r = rng(77);
      const stars: ReactNode[] = [];
      for (let i = 0; i < 40; i++) {
        const a = r() * Math.PI * 2;
        const m = 0.28 + r() * 0.42;
        if (Math.abs(m - 0.56) < 0.08) continue;
        const s = 0.012 + r() * 0.02;
        stars.push(<Path key={i} d={star(Math.cos(a) * m, Math.sin(a) * m, s * 0.3, s, 4)} fill={c.gold} opacity={0.6 + r() * 0.4} />);
      }
      const band: ReactNode[] = [];
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        band.push(<Path key={i} d={star(Math.cos(a) * (R - 0.075), Math.sin(a) * (R - 0.075), 0.008, i % 2 ? 0.018 : 0.03, 4)} fill={c.gold} />);
      }
      return {
        outline: (g) => oval(0, 0, R * g, R * g, 80),
        body: (
          <G>
            <Path d={oval(0, 0, R, R, 80)} fill={c.gold} />
            <Path d={oval(0, 0, R - 0.025, R - 0.025, 80)} fill={c.deep} />
            {band}
            <Path d={oval(0, 0, R - 0.13, R - 0.13, 80)} fill={c.gold} />
            <Path d={oval(0, 0, R - 0.145, R - 0.145, 80)} fill={c.night} />
            {stars}
            {/* the moon through its phases, round the sun */}
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
              const mu = Math.cos(a) * 0.56;
              const mv = Math.sin(a) * 0.56;
              // the shadow slides off the moon from new (0) to full (4) and back over it again
              const lit = i <= 4 ? i / 4 : (8 - i) / 4;
              const off = (i < 4 ? -1 : 1) * lit * 0.135;
              return (
                <G key={i}>
                  <Path d={oval(mu, mv, 0.065, 0.065, 28)} fill={c.pale} />
                  {i !== 4 && <Path d={oval(mu + off, mv, 0.067, 0.067, 28)} fill={c.night} opacity={i === 0 ? 0.85 : 1} />}
                </G>
              );
            })}
            <Path d={oval(0, 0, 0.56, 0.56, 80)} fill="none" stroke={c.gold} strokeWidth={px(0.005)} strokeDasharray={`${px(0.02)} ${px(0.03)}`} opacity={0.6} />
            {/* the sun */}
            <Path d={star(0, 0, 0.2, 0.36, 16)} fill={c.gold} />
            <Path d={star(0, 0, 0.18, 0.27, 16, Math.PI / 16)} fill={shade(c.gold, 0.25)} />
            <Path d={oval(0, 0, 0.17, 0.17, 48)} fill={c.gold} />
            <Path d={oval(0, 0, 0.13, 0.13, 48)} fill={c.pale} />
            <Path d={oval(0, 0, 0.09, 0.09, 40)} fill={c.gold} opacity={0.6} />
          </G>
        ),
      };
    }

    case 'aubusson': {
      const RU = 1;
      const RV = 0.64;
      const c = { field: '#f3e8d4', border: '#d8a2a4', guard: '#8fa47c', rose: '#cf6d7f', roseLight: '#eda3ae', roseDeep: '#9e3f55', leafy: '#7f9a6a', cream: '#fbf4e6' };
      const rose = (u: number, v: number, s: number, key: string) => (
        <G key={key}>
          <Path d={oval(u, v, s, s, 20)} fill={c.rose} />
          <Path d={oval(u - s * 0.15, v - s * 0.15, s * 0.65, s * 0.65, 18)} fill={c.roseLight} />
          <Path d={line(Array.from({ length: 14 }, (_, i) => {
            const a = i * 0.9;
            const rr = s * (0.55 - i * 0.035);
            return [u + Math.cos(a) * rr, v + Math.sin(a) * rr] as Pt;
          }))} stroke={c.roseDeep} strokeWidth={px(s * 0.12)} fill="none" strokeLinecap="round" />
        </G>
      );
      const wreath: ReactNode[] = [];
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const u = Math.cos(a) * 0.36;
        const v = Math.sin(a) * 0.24;
        wreath.push(<Path key={`l${i}`} d={leaf(u, v, 0.09, 0.025, a + Math.PI / 2 + (i % 2 ? 0.5 : -0.5))} fill={c.leafy} />);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        wreath.push(rose(Math.cos(a) * 0.36, Math.sin(a) * 0.24, 0.05, `r${i}`));
      }
      const border: ReactNode[] = [];
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const u = Math.cos(a) * (RU - 0.085);
        const v = Math.sin(a) * (RV - 0.075);
        border.push(<Path key={`bl${i}`} d={leaf(u, v, 0.06, 0.018, a + Math.PI / 2)} fill={c.leafy} />);
        if (i % 2 === 0) border.push(rose(u, v, 0.03, `br${i}`));
      }
      const sprigs: ReactNode[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const u = Math.cos(a) * 0.66;
        const v = Math.sin(a) * 0.4;
        sprigs.push(<Path key={`s${i}`} d={leaf(u, v, 0.07, 0.016, a)} fill={c.leafy} opacity={0.8} />);
        sprigs.push(<Path key={`t${i}`} d={leaf(u, v, 0.07, 0.016, a + 2.4)} fill={c.leafy} opacity={0.8} />);
        sprigs.push(<Path key={`d${i}`} d={oval(u, v, 0.018, 0.018, 12)} fill={c.roseLight} />);
      }
      return {
        outline: (g) => oval(0, 0, RU * g, RV * g, 96),
        body: (
          <G>
            <Path d={oval(0, 0, RU, RV, 96)} fill={c.border} />
            {border}
            <Path d={oval(0, 0, RU - 0.15, RV - 0.135, 96)} fill={c.guard} />
            <Path d={oval(0, 0, RU - 0.165, RV - 0.15, 96)} fill={c.field} />
            {sprigs}
            <Path d={oval(0, 0, 0.24, 0.16, 48)} fill={c.cream} />
            {wreath}
            {rose(0, 0, 0.085, 'mid')}
          </G>
        ),
      };
    }

    case 'checker': {
      const D = 0.6;
      const dark = mix(pal.accent, '#9b8a74', 0.35);
      const light = '#efe5d0';
      const cols = 10;
      const rows = 6;
      const squares: string[] = [];
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) if ((i + j) % 2 === 0) squares.push(rect(-1 + (i * 2) / cols, -D + (j * 2 * D) / rows, -1 + ((i + 1) * 2) / cols, -D + ((j + 1) * 2 * D) / rows));
      return {
        outline: (g) => rect(-g, -D * g, g, D * g),
        body: (
          <G>
            <Path d={rect(-1, -D, 1, D)} fill={light} />
            <Path d={squares.join(' ')} fill={dark} />
            <Path d={rect(-1, -D, 1, D)} fill="none" stroke={shade(dark, -0.25)} strokeWidth={px(0.02)} />
          </G>
        ),
      };
    }

    case 'deco_fan': {
      const D = 0.6;
      const c = { black: '#141418', gold: '#cfa645', emerald: '#135a40' };
      const fans: ReactNode[] = [];
      const rf = 0.12;
      let row = 0;
      for (let v = -D + 0.2; v < D - 0.06; v += 0.11, row++)
        for (let u = -0.86 + (row % 2) * rf; u < 0.9; u += rf * 2) {
          const arc = (r: number) => Array.from({ length: 13 }, (_, i) => [u + Math.cos(Math.PI + (i / 12) * Math.PI) * r, v + Math.sin(Math.PI + (i / 12) * Math.PI) * r] as Pt);
          fans.push(
            <G key={`${u}${v}`}>
              <Path d={poly([[u, v], ...arc(rf)])} fill={row % 2 ? c.emerald : c.black} stroke={c.gold} strokeWidth={px(0.006)} />
              <Path d={line(arc(rf * 0.62))} stroke={c.gold} strokeWidth={px(0.005)} fill="none" />
              <Path d={[0.2, 0.4, 0.6, 0.8].map((f) => line([[u, v], [u + Math.cos(Math.PI + f * Math.PI) * rf, v + Math.sin(Math.PI + f * Math.PI) * rf]])).join(' ')} stroke={c.gold} strokeWidth={px(0.004)} opacity={0.8} />
            </G>
          );
        }
      return {
        outline: (g) => rect(-g, -D * g, g, D * g),
        body: (
          <G>
            <Path d={rect(-1, -D, 1, D)} fill={c.black} />
            {fans}
            <Path d={rect(-0.96, -D + 0.04, 0.96, D - 0.04)} fill="none" stroke={c.gold} strokeWidth={px(0.012)} />
            <Path d={rect(-0.93, -D + 0.07, 0.93, D - 0.07)} fill="none" stroke={c.gold} strokeWidth={px(0.005)} />
          </G>
        ),
      };
    }

    case 'moss': {
      const edge = (a: number) => 1 + 0.07 * Math.sin(4 * a + 0.7) + 0.05 * Math.sin(7 * a + 2) + 0.03 * Math.sin(13 * a);
      const r = rng(55);
      const greens = ['#5f8c3c', '#3d6227', '#79a24c', '#4c7531', '#8fb35a'];
      const tufts: ReactNode[] = [];
      for (let i = 0; i < 230; i++) {
        const a = r() * Math.PI * 2;
        const m = Math.sqrt(r()) * 0.9 * edge(a);
        const s = 0.02 + r() * 0.035;
        tufts.push(<Path key={i} d={oval(Math.cos(a) * 0.92 * m, Math.sin(a) * 0.64 * m, s, s, 10)} fill={greens[i % greens.length]} opacity={0.85} />);
      }
      const flowers: ReactNode[] = [];
      const petals = ['#fbf6ea', '#f3b6c6', '#f6d76a', '#c9b6ec'];
      for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2;
        const m = Math.sqrt(r()) * 0.82;
        const u = Math.cos(a) * 0.9 * m;
        const v = Math.sin(a) * 0.62 * m;
        const col = petals[i % petals.length];
        flowers.push(
          <G key={`f${i}`}>
            {[0, 1, 2, 3, 4].map((k) => {
              const b = (k / 5) * Math.PI * 2;
              return <Path key={k} d={oval(u + Math.cos(b) * 0.016, v + Math.sin(b) * 0.016, 0.013, 0.013, 8)} fill={col} />;
            })}
            <Path d={oval(u, v, 0.008, 0.008, 6)} fill="#e0a12a" />
          </G>
        );
      }
      return {
        outline: (g) => oval(0, 0, 0.92 * g, 0.64 * g, 96, edge),
        body: (
          <G>
            <Path d={oval(0, 0, 0.92, 0.64, 96, edge)} fill="#3f6629" />
            <Path d={oval(0, 0, 0.84, 0.57, 96, edge)} fill="#507c33" />
            {tufts}
            {flowers}
          </G>
        ),
      };
    }

    case 'shell': {
      const hinge: Pt = [0, -0.5];
      const R = 1.05;
      const ribs = 13;
      const a0 = 0.16 * Math.PI;
      const a1 = 0.84 * Math.PI;
      // the scalloped outer edge: each rib bulges out a little
      const edgePt = (a: number, grow = 1): Pt => {
        const f = ((a - a0) / (a1 - a0)) * ribs;
        const bump = 1 + 0.045 * Math.sin((f % 1) * Math.PI);
        const r = R * bump * grow * (0.75 + 0.25 * Math.sin(((a - a0) / (a1 - a0)) * Math.PI));
        return [hinge[0] + Math.cos(a) * r, hinge[1] + Math.sin(a) * r * 0.95];
      };
      const shape = (grow: number) => {
        const pts: Pt[] = [];
        for (let i = 0; i <= ribs * 8; i++) pts.push(edgePt(a0 + ((a1 - a0) * i) / (ribs * 8), grow));
        // the "ears" either side of the hinge
        pts.push([hinge[0] - 0.2 * grow, hinge[1] - 0.04], [hinge[0] - 0.16 * grow, hinge[1] - 0.1 * grow], [hinge[0] + 0.16 * grow, hinge[1] - 0.1 * grow], [hinge[0] + 0.2 * grow, hinge[1] - 0.04]);
        return poly(pts);
      };
      const flutes: ReactNode[] = [];
      for (let i = 0; i < ribs; i++) {
        const b0 = a0 + ((a1 - a0) * i) / ribs;
        const b1 = a0 + ((a1 - a0) * (i + 1)) / ribs;
        const arc: Pt[] = [];
        for (let k = 0; k <= 8; k++) arc.push(edgePt(b0 + ((b1 - b0) * k) / 8));
        flutes.push(<Path key={i} d={poly([hinge, ...arc])} fill={i % 2 ? '#eaa69c' : '#f6c6ba'} />);
        flutes.push(<Path key={`h${i}`} d={line([hinge, edgePt((b0 + b1) / 2)])} stroke="#fde6dc" strokeWidth={px(0.012)} opacity={0.7} />);
      }
      return {
        outline: shape,
        body: (
          <G>
            <Path d={shape(1)} fill="#f3bcae" />
            {flutes}
            {[0.4, 0.62, 0.84].map((f) => (
              <Path key={f} d={line(Array.from({ length: 30 }, (_, k) => {
                const [u, v] = edgePt(a0 + ((a1 - a0) * k) / 29);
                return [hinge[0] + (u - hinge[0]) * f, hinge[1] + (v - hinge[1]) * f] as Pt;
              }))} stroke="#d98c84" strokeWidth={px(0.008)} fill="none" opacity={0.6} />
            ))}
            <Path d={poly([[-0.2, -0.54], [-0.16, -0.6], [0.16, -0.6], [0.2, -0.54], [0, -0.44]])} fill="#e49a90" />
          </G>
        ),
      };
    }
  }
}
