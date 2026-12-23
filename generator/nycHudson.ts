// The New York Central's J-3a Hudson 4-6-4 in Henry Dreyfuss's streamlining (1938, the 20th
// Century Limited) with its twelve-wheeled tender, drawn on the steam kit (steamLoco.ts).
//
// Measured on photographs of 5450-class units (assets/nyc-hudson/SOURCES.md): the cameras of four of
// them were solved together from the wheels (published axles: 36 in lead wheels, 79 in drivers 7 ft
// apart, 40 ft 4 in over the engine's axles) and the points they share, about 1 photo pixel off.
// What they show:
// - the nose is a half ball 2.08 m across on the boiler's axis (3.05 m), with a deep fin 0.4 - 0.6 m
//   high over it; behind the ball the fin opens into a wedge whose sides are the smoke lifter's grille
//   (2.25 - 3.0 m) and which becomes the skyline casing on the round boiler;
// - the shroud under the nose is only 2 m wide; at 0.92 - 1.17 m it throws out two ears to the full
//   width over the lead wheels, and from the ears open ladders climb to the running board at 2.6 m;
// - the running gear stands open from the ears to the second driver; from there a skirt hangs from the
//   running board, arches down behind the last driver and slopes up again under the cab;
// - ahead of the cab the round boiler steps out to a collar, the front window stands on the slant
//   between collar and cab.
// Behind the last driver the photographs put everything up to 1.1 m further back than the drawbar of
// this model (its length is fixed): that stretch is drawn 0.78 of its length.
//
// Source x in metres from the front, y up from the rail, z across (+z the right side).

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { STEAM_PALETTE, type Pt, type Steam } from "./steamParts.ts";
import { wheelBlocks } from "./lodSteam.ts";
import { LOD_GLASS, LOD_PALETTE, fitParts, lodPolygon, lodSideBox, lodWheel, type LodPart } from "./lodKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { knuckleCoupler } from "./usHoodKit.ts";

const NUMBER = "5453";

const PALETTE: Record<string, MaterialSpec> = {
  knuckle: { color: "#3a3b3d", roughness: 0.7 },
  handrail: { color: "#c9ccce", roughness: 0.5, metallic: 0.2 },
  // the casing's grey, the aluminium pilot, drivers and stripes, the dark band
  paint: { color: "#8d9296", roughness: 0.45 },
  pilot: { color: "#b9bec3", roughness: 0.35, metallic: 0.3 },
  shroud: { color: "#a3a8ad", roughness: 0.38, metallic: 0.25 },
  silver: { color: "#d3d7da", roughness: 0.3, metallic: 0.35 },
  driver: { color: "#c9cdd1", roughness: 0.4, metallic: 0.3 },
  cylinder: { color: "#62676c", roughness: 0.5 },
  pipe: { color: "#a4a9ad", roughness: 0.45, metallic: 0.2 },
  lining: { color: "#363b41", roughness: 0.5 },
  roof: { color: "#7c8186", roughness: 0.5 },
  herald: { color: "#1f2a3c", roughness: 0.45 },
  wheel: { color: "#2b2d30", roughness: 0.6 },
  truckTyre: { color: "#55595d", roughness: 0.5, metallic: 0.2 },
  tyre: { color: "#c9cdd1", roughness: 0.4, metallic: 0.3 },
  frame: { color: "#1c1d1f", roughness: 0.65 },
  black: { color: "#1b1c1e", roughness: 0.75 },
  dark: { color: "#101113", roughness: 0.95 },
};

// --- small geometry helpers ------------------------------------------------------------------

/** Source (x, y, z) as the model's point. */
const at = (t: Steam, x: number, y: number, z: number): Vec3 => [t.X(x), y, z];
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** A piecewise linear table (x, value), held beyond its ends. */
function table(tab: readonly Pt[], x: number): number {
  if (x <= tab[0]![0]) return tab[0]![1];
  for (let i = 1; i < tab.length; i++) {
    const a = tab[i - 1]!, b = tab[i]!;
    if (x <= b[0]) return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
  }
  return tab[tab.length - 1]![1];
}
/** A quad (its corners in order) facing `out` (a direction in source axes). */
function quad(t: Steam, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3): void {
  t.m.facets(mat, [a, b, c, a, c, d], [-out[0], out[1], out[2]]);
}
/** A convex polygon as a fan facing `out` (source axes). */
function fan(t: Steam, mat: string, p: readonly Vec3[], out: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  t.m.facets(mat, pts, [-out[0], out[1], out[2]]);
}
/** A run of rods through source points on side s. */
function pipeRun(t: Steam, mat: string, s: number, pts: readonly Vec3[], r: number, n = 6): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i]!, q = pts[i + 1]!;
    t.m.rod(mat, at(t, p[0], p[1], s * p[2]), at(t, q[0], q[1], s * q[2]), r, n, i === 0 || i + 2 === pts.length);
  }
}
/** Text on side s of a vertical face at |z| = face, centred at source x, its foot at y. */
function sideText(t: Steam, mat: string, s: number, x: number, y: number, text: string, face: number, h: number, w: number, gap: number, stroke: number): void {
  const width = strokeWidth(text, w, gap);
  const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
  t.m.facets(mat, strokeText(text, u0, y, h, w, gap, s < 0, stroke).map((q): Vec3 => [q[0], q[1], s * face]), [0, 0, s]);
}

// --- the boiler, the skyline casing and the cab: one skin ----------------------------------------

/** The boiler's axis and its jacket's radius along it. */
export const HUDSON_AXIS = 3.05;
const RADIUS: Pt[] = [[2.2, 1.04], [3, 1.06], [5, 1.1], [12.28, 1.12]];
/** The nose's ball: its centre is the boiler's front, its radius the boiler's there. */
export const HUDSON_BALL = { x: 2.2, r: 1.04 };
/** The running board's top, the foot of everything over it, and the outer face of the skirt and cab. */
export const HUDSON_BOARD = 2.6;
const SIDE = 1.49;
const CAB_END = 16.2;
const TOP = 4.53;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** The collar's and the cab's half sections, crown to running board, point for point with the boiler's. */
const COLLAR: Pt[] = [[0, 4.47], [0.24, 4.45], [0.47, 4.4], [0.74, 4.28], [0.99, 4.1], [1.16, 3.9], [1.27, 3.67], [1.33, 3.42], [1.355, 3.15], [1.36, 2.95], [1.36, 2.78], [1.36, HUDSON_BOARD]];
const CAB: Pt[] = [[0, 4.42], [0.3, 4.4], [0.6, 4.33], [0.88, 4.21], [1.12, 4.06], [1.32, 3.88], [1.45, 3.71], [SIDE, 3.5], [SIDE, 3.32], [SIDE, 3.05], [SIDE, 2.8], [SIDE, HUDSON_BOARD]];

/** The half section [z, y] from the crown to the running board: the round boiler under the skyline casing, which starts as the fin's wedge. */
export function hudsonRing(x: number): Pt[] {
  if (x >= 15.12) return CAB;
  if (x >= 13.6) return x <= 14.5 ? COLLAR : COLLAR.map((p, i): Pt => { const k = (x - 14.5) / 0.62, q = CAB[i]!; return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; });
  const r = table(RADIUS, x), k = Math.min(1, Math.max(0, (x - 2.25) / 0.75)), drop = Math.max(0, x - 5) * 0.007;
  const base = mix(0.15, 0.57, k);
  const out: Pt[] = [
    [0, TOP - drop],
    [mix(0.07, 0.24, k), mix(4.515, 4.5, k) - drop],
    [mix(0.12, 0.43, k), mix(4.42, 4.37, k) - drop],
    [base, mix(HUDSON_AXIS + Math.sqrt(r * r - 0.0225) - 0.01, 4.12, k) - drop],
  ];
  const a0 = mix(rad(79), rad(45), k), a1 = Math.asin((HUDSON_BOARD - HUDSON_AXIS) / r);
  for (let i = 0; i < 8; i++) {
    const a = mix(a0, a1, i / 7), y = HUDSON_AXIS + r * Math.sin(a);
    let z = r * Math.cos(a);
    // the firebox's upright sides behind the last driver
    if (x > 12.3 && y < 3.35) z = Math.max(z, 1.17);
    out.push([z, i === 7 ? HUDSON_BOARD : y]);
  }
  return out;
}

const STATIONS = [2.25, 2.62, 3.0, 5.0, 8.6, 12.28, 12.32, 13.44, 13.6, 14.5, 15.12, CAB_END];

/** The skin between two half sections, both sides. */
function skin(t: Steam, mat: string, xa: number, a: readonly Pt[], xb: number, b: readonly Pt[]): void {
  for (let i = 0; i + 1 < a.length; i++) {
    const mz = (a[i]![0] + a[i + 1]![0]) / 2, my = (a[i]![1] + a[i + 1]![1]) / 2 - HUDSON_AXIS;
    for (const s of [-1, 1]) {
      const P = (x: number, p: Pt): Vec3 => at(t, x, p[1], s * p[0]);
      quad(t, mat, P(xa, a[i]!), P(xb, b[i]!), P(xb, b[i + 1]!), P(xa, a[i + 1]!), [0, my, s * mz]);
    }
  }
}

function casing(t: Steam): void {
  const m = t.m;
  m.scope("casing", () => {
    for (let k = 0; k + 1 < STATIONS.length; k++) {
      const xa = STATIONS[k]!, xb = STATIONS[k + 1]!;
      skin(t, "paint", xa, hudsonRing(xa), xb, hudsonRing(xb));
    }
    // the raised edges of the collar
    for (const [x0, x1] of [[13.6, 13.66], [14.42, 14.5]] as const) {
      const o = COLLAR.map((p): Pt => [p[0] * 1.012, p[1] + (p[1] > 3.3 ? 0.014 : 0)]);
      skin(t, "pilot", x0, o, x1, o);
      for (const [x, e] of [[x0, -1], [x1, 1]] as const) for (let i = 0; i + 1 < o.length; i++) for (const s of [-1, 1]) quad(t, "pilot", at(t, x, COLLAR[i]![1], s * COLLAR[i]![0]), at(t, x, o[i]![1], s * o[i]![0]), at(t, x, o[i + 1]![1], s * o[i + 1]![0]), at(t, x, COLLAR[i + 1]![1], s * COLLAR[i + 1]![0]), [e, 0, 0]);
    }
    // the ball's ring to the first station
    const first = hudsonRing(2.25), ring = first.map((p, i): Pt => (i < 4 ? [p[0], p[1]] : p));
    skin(t, "paint", 2.2, ring, 2.25, first);
    // the front of the sheet that carries the firebox's upright sides
    const inner = hudsonRing(12.28), outer = hudsonRing(12.32);
    for (let i = 4; i + 1 < outer.length; i++) for (const s of [-1, 1]) {
      const a = inner[i]!, b = outer[i]!, c = outer[i + 1]!, d = inner[i + 1]!;
      if (b[0] - a[0] < 0.02 && c[0] - d[0] < 0.02) continue;
      quad(t, "paint", at(t, 12.319, a[1], s * a[0]), at(t, 12.319, b[1], s * b[0]), at(t, 12.319, c[1], s * c[0]), at(t, 12.319, d[1], s * d[0]), [-1, 0, 0]);
    }
  });
  m.scope("boiler underside", () => {
    // the boiler's lower half, in the shade of the running board
    const xs = [2.2, 5, 12.3];
    for (let k = 0; k + 1 < xs.length; k++) {
      const half = (x: number): Pt[] => { const r = table(RADIUS, x), a1 = Math.asin((HUDSON_BOARD - HUDSON_AXIS) / r); return [0, 1, 2, 3, 4].map((i): Pt => { const a = mix(a1, -Math.PI / 2, i / 4); return [r * Math.cos(a), HUDSON_AXIS + r * Math.sin(a)]; }); };
      skin(t, "black", xs[k]!, half(xs[k]!), xs[k + 1]!, half(xs[k + 1]!));
    }
    // the firebox and ash pan over the trailing truck
    t.box("black", 12.25, CAB_END - 0.02, 1.42, 2.56, -1.2, 1.2);
    t.box("dark", 2.8, 12.25, 1.5, 2.3, -0.5, 0.5);
  });
  m.scope("smoke lifter", () => {
    // the grille in the wedge's sides behind the fin, the stack's mouth in the top
    const n = 7, xa = 2.3, xb = 2.97;
    for (const s of [-1, 1]) {
      // a point on the wedge's drawn side, which is flat between the stations 2.25, 2.62 and 3.0
      const W = (x: number, v: number, off: number): Vec3 => {
        const x0 = x < 2.62 ? 2.25 : 2.62, x1 = x < 2.62 ? 2.62 : 3, k = (x - x0) / (x1 - x0), a = hudsonRing(x0), b = hudsonRing(x1);
        const p = (i: number, c: number) => mix(a[i]![c]!, b[i]![c]!, k);
        return at(t, x - off * 0.45, mix(p(3, 1), p(2, 1), v), s * (mix(p(3, 0), p(2, 0), v) + off));
      };
      const out: Vec3 = [-0.55, 0.1, s];
      for (const [x0, x1] of [[xa, 2.62], [2.62, xb]] as const) quad(t, "dark", W(x0, 0.08, 0.036), W(x1, 0.08, 0.036), W(x1, 0.97, 0.036), W(x0, 0.97, 0.036), out);
      for (let i = 0; i <= n; i++) {
        const x = mix(xa, xb, i / n), w = 0.013;
        quad(t, "paint", W(x - w, 0.06, 0.046), W(x + w, 0.06, 0.046), W(x + w, 0.99, 0.046), W(x - w, 0.99, 0.046), out);
      }
    }
    t.box("dark", 2.66, 3.12, TOP - 0.05, TOP + 0.012, -0.15, 0.15);
    m.emit("smoke", [t.X(2.9), TOP + 0.02, 0], 0.26);
  });
  m.scope("top hatches", () => {
    for (const x of [6.9, 9.4]) t.cylY("paint", x, 0, TOP - 0.12, TOP + 0.03, 0.22, 10);
    t.box("roof", 13.75, 14.3, 4.4, 4.5, -0.3, 0.3);
    t.box("roof", 15.25, 15.85, 4.36, 4.47, -0.38, 0.38);
  });
}

/** The nose: the ball, the fin over it and under the headlight, the headlight on the axis. */
function nose(t: Steam): void {
  const m = t.m;
  const cx = HUDSON_BALL.x, r = HUDSON_BALL.r, cy = HUDSON_AXIS;
  m.scope("nose", () => {
    const n = 32, K = 10;
    const P = (k: number, i: number): Vec3 => { const a = (k / K) * (Math.PI / 2), q = (i / n) * Math.PI * 2; return at(t, cx - r * Math.cos(a), cy + r * Math.sin(a) * Math.sin(q), r * Math.sin(a) * Math.cos(q)); };
    for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) {
      const a = ((k + 0.5) / K) * (Math.PI / 2), q = ((i + 0.5) / n) * Math.PI * 2;
      const out: Vec3 = [-Math.cos(a), Math.sin(a) * Math.sin(q), Math.sin(a) * Math.cos(q)];
      if (k === 0) m.facets("paint", [P(0, 0), P(1, i), P(1, i + 1)], [-out[0], out[1], out[2]]);
      else quad(t, "paint", P(k, i), P(k + 1, i), P(k + 1, i + 1), P(k, i + 1), out);
    }
    // the ring where the ball closes on the boiler
    const ring = (x: number, rr: number, i: number): Vec3 => { const q = mix(rad(79), rad(-101), i / 14); return at(t, x, cy + rr * Math.sin(q), rr * Math.cos(q)); };
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) {
      const q = mix(rad(79), rad(-101), (i + 0.5) / 14);
      const f = (p: Vec3): Vec3 => [p[0], p[1], s * p[2]];
      quad(t, "roof", f(ring(2.185, r + 0.012, i)), f(ring(2.215, r + 0.012, i)), f(ring(2.215, r + 0.012, i + 1)), f(ring(2.185, r + 0.012, i + 1)), [0, Math.sin(q), s * Math.cos(q)]);
    }
  });
  // a blade standing on the ball: its outer edge through `edge` (x, y, half width there), its root `root` half wide inside the ball
  const blade = (edge: ReadonlyArray<readonly [number, number, number, number]>, close: number) => {
    const foot = (e: readonly [number, number, number, number]): Pt => { const dx = e[0] - cx, dy = e[1] - cy, l = Math.hypot(dx, dy); return [cx + (dx / l) * (r - 0.04), cy + (dy / l) * (r - 0.04)]; };
    for (let i = 0; i + 1 < edge.length; i++) {
      const a = edge[i]!, b = edge[i + 1]!, p = foot(a), q = foot(b);
      quad(t, "pilot", at(t, a[0], a[1], -a[2]), at(t, a[0], a[1], a[2]), at(t, b[0], b[1], b[2]), at(t, b[0], b[1], -b[2]), [(a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cy, 0]);
      for (const s of [-1, 1]) quad(t, "pilot", at(t, a[0], a[1], s * a[2]), at(t, b[0], b[1], s * b[2]), at(t, q[0], q[1], s * b[3]), at(t, p[0], p[1], s * a[3]), [0, 0, s]);
    }
    const e = edge[close]!, p = foot(e);
    fan(t, "pilot", [at(t, e[0], e[1], -e[2]), at(t, e[0], e[1], e[2]), at(t, p[0], p[1], e[3]), at(t, p[0], p[1], -e[3])], close ? [1, -1, 0] : [-1, 0, 0]);
  };
  m.scope("crest", () => blade(HUDSON_CREST, 0));
  m.scope("lower fin", () => blade([[0.88, 2.88, 0.115, 0.12], [0.91, 2.66, 0.115, 0.12], [1, 2.46, 0.112, 0.118], [1.15, 2.29, 0.105, 0.11], [1.42, 2.14, 0.09, 0.095]], 4));
  m.scope("headlight", () => {
    const disc = (x: number, rr: number) => ngon(18, rr, 0, 0, cy - 0.02).map((p): Vec3 => at(t, x, p[1], p[0]));
    const drum = (mat: string, x0: number, r0: number, x1: number, r1: number, sign: number) => {
      const a = disc(x0, r0), b = disc(x1, r1);
      for (let i = 0; i < 18; i++) { const j = (i + 1) % 18; quad(t, mat, a[i]!, b[i]!, b[j]!, a[j]!, [0, sign * (a[i]![1] + a[j]![1] - 2 * cy + 0.04), sign * (a[i]![2] + a[j]![2])]); }
    };
    drum("pilot", 0.84, 0.24, 1.22, 0.24, 1);
    drum("pilot", 1.1, 0.262, 1.35, 0.262, 1);
    fan(t, "pilot", disc(1.1, 0.262), [-1, 0, 0]);
    drum("silver", 0.76, 0.268, 0.86, 0.255, 1);
    fan(t, "silver", disc(0.86, 0.255), [1, 0, 0]);
    const rim = disc(0.76, 0.268), mouth = disc(0.76, 0.225);
    for (let i = 0; i < 18; i++) { const j = (i + 1) % 18; quad(t, "silver", rim[i]!, rim[j]!, mouth[j]!, mouth[i]!, [-1, 0, 0]); }
    drum("silver", 0.76, 0.225, 0.835, 0.15, -1);
    fan(t, "lampHead", disc(0.835, 0.15), [-1, 0, 0]);
  });
}

/** The fin's edge over the ball, from the headlight to the wedge: [x, y, half width at the edge, half width at its root]. */
export const HUDSON_CREST: ReadonlyArray<readonly [number, number, number, number]> = [
  [0.88, 3.2, 0.055, 0.11], [0.87, 3.42, 0.055, 0.11], [0.9, 3.68, 0.055, 0.115], [0.99, 3.93, 0.055, 0.12], [1.16, 4.17, 0.058, 0.125], [1.38, 4.36, 0.06, 0.13], [1.64, 4.48, 0.063, 0.135], [1.92, 4.53, 0.067, 0.142], [2.26, 4.53, 0.07, 0.15],
];

// --- the shroud with its ears, the ladders ---------------------------------------------------------

/** The lower sheet's plan at heights from the toe to the ears' rims: seven points [z, x] from the centre line to the free edge. */
const LOWER: Array<[number, Pt[]]> = [
  [0.14, [[0, 0.17], [0.35, 0.25], [0.62, 0.44], [0.8, 0.69], [0.91, 0.96], [0.96, 1.13], [0.98, 1.29]]],
  [0.39, [[0, 0.35], [0.35, 0.42], [0.62, 0.59], [0.81, 0.84], [0.93, 1.07], [0.99, 1.21], [1.03, 1.34]]],
  [0.62, [[0, 0.48], [0.35, 0.55], [0.62, 0.73], [0.8, 0.93], [0.95, 1.13], [1.04, 1.26], [1.1, 1.37]]],
  [0.8, [[0, 0.59], [0.35, 0.66], [0.63, 0.84], [0.82, 1.03], [0.98, 1.21], [1.11, 1.33], [1.2, 1.43]]],
  [0.88, [[0, 0.64], [0.35, 0.71], [0.64, 0.89], [0.84, 1.1], [1.03, 1.29], [1.2, 1.44], [1.34, 1.57]]],
  [0.92, [[0, 0.66], [0.35, 0.73], [0.65, 0.92], [0.86, 1.15], [1.09, 1.38], [1.32, 1.6], [1.53, 1.81]]],
  [1.17, [[0, 0.81], [0.35, 0.88], [0.66, 1.08], [0.88, 1.34], [1.1, 1.54], [1.33, 1.7], [1.53, 1.81]]],
];
/** The ears' rim, the ledge round the shroud's foot. */
const EARS = LOWER[LOWER.length - 1]![1];
/** The shroud over the ears: its foot and its top edge [z, x, y] under the ball, from the centre line round to its rear edge. */
const UPPER0: Vec3[] = [[0, 0.81, 1.17], [0.35, 0.88, 1.17], [0.66, 1.08, 1.17], [0.86, 1.33, 1.17], [0.97, 1.63, 1.17], [1, 2, 1.17], [1, 2.36, 1.17]];
const UPPER1: Vec3[] = [[0, 1.42, 2.14], [0.35, 1.48, 2.18], [0.62, 1.66, 2.27], [0.82, 1.88, 2.37], [0.94, 2.14, 2.43], [0.98, 2.42, 2.44], [0.98, 2.72, 2.44]];

/** A point at u in 0..n-1 on a smooth curve through `pts` (Catmull-Rom). */
function curve(pts: readonly (readonly number[])[], u: number): number[] {
  const i = Math.min(pts.length - 2, Math.max(0, Math.floor(u))), f = u - i;
  const b = pts[i]!, c = pts[i + 1]!;
  // the centre line mirrors the curve; past the free edge it runs straight on
  const a = i > 0 ? pts[i - 1]! : pts[1]!.map((v, k) => (k === 0 ? -v : v));
  const d = i + 2 < pts.length ? pts[i + 2]! : c.map((v, k) => 2 * v - b[k]!);
  return b.map((v, k) => 0.5 * (2 * v + (c[k]! - a[k]!) * f + (2 * a[k]! - 5 * v + 4 * c[k]! - d[k]!) * f * f + (3 * v - a[k]! - 3 * c[k]! + d[k]!) * f * f * f));
}
/** The shroud's skin at (u, y), u from the centre line (0) to its edge (6): [z, x, y]; over the ears `y` runs 1.17 to 2.17 for foot to top edge. */
function shroudAt(u: number, y: number): Vec3 {
  if (y > 1.17) {
    const p = curve(UPPER0, u), q = curve(UPPER1, u), k = Math.min(1, y - 1.17);
    return [mix(p[0]!, q[0]!, k), mix(p[1]!, q[1]!, k), mix(p[2]!, q[2]!, k)];
  }
  let i = 0;
  while (i + 2 < LOWER.length && y > LOWER[i + 1]![0]) i++;
  const a = LOWER[i]!, b = LOWER[i + 1]!, k = (y - a[0]) / (b[0] - a[0]);
  const p = curve(a[1], u), q = curve(b[1], u);
  return [mix(p[0]!, q[0]!, k), mix(p[1]!, q[1]!, k), y];
}

function shroud(t: Steam): void {
  const m = t.m;
  const S = (p: Vec3, s: number): Vec3 => at(t, p[1], p[2], s * p[0]);
  const us = [0, 0.7, 1.4, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6];
  /** A sheet between rows of the shroud's skin, both sides, with its dark back. */
  const sheet = (ys: readonly number[]) => {
    for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < us.length; i++) {
      const a = shroudAt(us[i]!, ys[j]!), b = shroudAt(us[i + 1]!, ys[j]!), c = shroudAt(us[i + 1]!, ys[j + 1]!), d = shroudAt(us[i]!, ys[j + 1]!);
      const out: Vec3 = [-(c[0] - a[0]) - 0.02, 0, c[1] - a[1]];
      for (const s of [-1, 1]) quad(t, "shroud", S(a, s), S(b, s), S(c, s), S(d, s), [out[0], 0, s * out[2]]);
    }
  };
  m.scope("front pilot", () => {
    m.scope("lower sheet", () => {
      sheet(LOWER.map((r) => r[0]));
      // its dark back, 3 cm behind, and the edge between them
      const back = (u: number, y: number): Vec3 => { const p = shroudAt(u, y); return [Math.max(0, p[0] - 0.025), p[1] + 0.03, p[2]]; };
      const ub = [0, 1.4, 2.5, 3.5, 4.5, 5.25, 6], yb = LOWER.map((r) => r[0]);
      for (let j = 0; j + 1 < yb.length; j++) {
        for (let i = 0; i + 1 < ub.length; i++) for (const s of [-1, 1]) quad(t, "black", S(back(ub[i]!, yb[j]!), s), S(back(ub[i + 1]!, yb[j]!), s), S(back(ub[i + 1]!, yb[j + 1]!), s), S(back(ub[i]!, yb[j + 1]!), s), [1, 0, -0.5 * s]);
        for (const s of [-1, 1]) quad(t, "shroud", S(shroudAt(6, yb[j]!), s), S(back(6, yb[j]!), s), S(back(6, yb[j + 1]!), s), S(shroudAt(6, yb[j + 1]!), s), [1, -0.6, 0]);
      }
      for (let i = 0; i + 1 < us.length; i++) for (const s of [-1, 1]) quad(t, "shroud", S(shroudAt(us[i]!, 0.14), s), S(shroudAt(us[i + 1]!, 0.14), s), S(back(us[i + 1]!, 0.14), s), S(back(us[i]!, 0.14), s), [0, -1, 0]);
      // the lip along the toe
      const lip = [0, 0.7, 1.4, 2, 2.5].map((u) => { const p = shroudAt(u, 0.14); return [p[0], p[1], 0.15 * (1 - u / 2.5)] as const; });
      for (let i = 0; i + 1 < lip.length; i++) for (const s of [-1, 1]) {
        const a = lip[i]!, b = lip[i + 1]!, L = (p: readonly [number, number, number], d: number, y: number): Vec3 => at(t, p[1] - d * p[2] + (1 - d) * 0.03, y, s * p[0]);
        quad(t, "shroud", L(a, 1, 0.155), L(b, 1, 0.155), L(b, 0, 0.165), L(a, 0, 0.165), [0, 1, 0]);
        quad(t, "shroud", L(a, 1, 0.125), L(b, 1, 0.125), L(b, 0, 0.125), L(a, 0, 0.125), [0, -1, 0]);
        quad(t, "shroud", L(a, 1, 0.125), L(b, 1, 0.125), L(b, 1, 0.155), L(a, 1, 0.155), [-1, 0, 0]);
      }
    });
    m.scope("shroud", () => {
      sheet([1.17, 1.4, 1.65, 1.9, 2.17]);
      // the top edge turned in to the ball and the boiler
      const inner = (p: Vec3): Vec3 => {
        const dx = Math.min(0, p[1] - HUDSON_BALL.x), dy = p[2] - HUDSON_AXIS, l = Math.hypot(dx, dy, p[0]), k = (HUDSON_BALL.r - 0.03) / l;
        return [p[0] * k, p[1] < HUDSON_BALL.x ? HUDSON_BALL.x + dx * k : p[1], HUDSON_AXIS + dy * k];
      };
      for (let i = 0; i + 1 < us.length; i++) {
        const a = shroudAt(us[i]!, 2.17), b = shroudAt(us[i + 1]!, 2.17);
        for (const s of [-1, 1]) quad(t, "shroud", S(a, s), S(b, s), S(inner(b), s), S(inner(a), s), [0.2, 1, 0]);
      }
      // closed behind by a dark bulkhead between its rear edges
      const lo = UPPER0[6]!, hi = UPPER1[6]!;
      quad(t, "black", at(t, lo[1] - 0.002, 1.165, -0.998), at(t, lo[1] - 0.002, 1.165, 0.998), at(t, hi[1] - 0.002, 2.438, 0.978), at(t, hi[1] - 0.002, 2.438, -0.978), [1, -0.2, 0]);
      // and by a floor over the wheels
      const floor = [0, 1.4, 2.5, 3.5, 4.5, 6].map((u) => { const p = curve(UPPER0, u); return at(t, p[1]!, 1.165, p[0]!); });
      fan(t, "black", [...floor, ...[...floor].reverse().map((p): Vec3 => [p[0], p[1], -p[2]])], [0, -1, 0]);
    });
    m.scope("ears", () => {
      // the ledge on the ears round the shroud's foot, its free edge behind
      const ue = [3, 3.5, 4, 4.5, 5, 5.5, 6];
      for (let i = 0; i + 1 < ue.length; i++) {
        const a = curve(EARS, ue[i]!), b = curve(EARS, ue[i + 1]!), c = curve(UPPER0, ue[i + 1]!), d = curve(UPPER0, ue[i]!);
        for (const s of [-1, 1]) quad(t, "shroud", at(t, a[1]!, 1.17, s * a[0]!), at(t, b[1]!, 1.17, s * b[0]!), at(t, c[1]!, 1.17, s * c[0]!), at(t, d[1]!, 1.17, s * d[0]!), [0, 1, 0]);
      }
      for (const s of [-1, 1]) m.slab("shroud", [at(t, 1.8, 1.168, s * 1.5), at(t, 2.36, 1.168, s * 0.97), at(t, 2.36, 1.08, s * 0.97), at(t, 1.8, 1.08, s * 1.5)], [0.03, 0, 0]);
    });
    m.scope("seam", () => {
      // the joint of shroud and lower sheet, a hairline
      const ue = [0, 0.7, 1.4, 2, 2.5, 3];
      for (let i = 0; i + 1 < ue.length; i++) for (const s of [-1, 1]) {
        const a = curve(EARS, ue[i]!), b = curve(EARS, ue[i + 1]!);
        const P = (p: number[], y: number): Vec3 => at(t, p[1]! - 0.008 + (y - 1.17) * 0.6, y, s * (p[0]! + 0.003));
        quad(t, "roof", P(a, 1.163), P(b, 1.163), P(b, 1.177), P(a, 1.177), [-1, 0, 0]);
      }
    });
    /** The point of the drawn (faceted) skin at height y and z from the centre line, `proud` off it. */
    const onSkin = (z: number, y: number, proud: number): Vec3 => {
      const v = y > 1.17 ? 1.17 + (y - 1.17) / 0.99 : y, w = Math.abs(z);
      let i = 0;
      while (i + 2 < us.length && shroudAt(us[i + 1]!, v)[0] < w) i++;
      const a = shroudAt(us[i]!, v), b = shroudAt(us[i + 1]!, v);
      return at(t, mix(a[1], b[1], (w - a[0]) / (b[0] - a[0])) - proud, y, z);
    };
    m.scope("slots", () => {
      for (const s of [-1, 1]) for (const [z, y] of [[0.7, 1.24], [0.77, 0.8], [0.81, 0.4]] as const) {
        // strips over the sheet's facets, the upper corners cut
        const cut: Array<[number, number]> = [[-0.115, 0.025], [-0.085, 0.055], [-0.03, 0.055], [0.03, 0.055], [0.085, 0.055], [0.115, 0.025]];
        for (let i = 0; i + 1 < cut.length; i++) {
          const [a, ha] = cut[i]!, [b, hb] = cut[i + 1]!;
          quad(t, "dark", onSkin(s * (z + a), y - 0.055, 0.02), onSkin(s * (z + b), y - 0.055, 0.02), onSkin(s * (z + b), y + hb, 0.02), onSkin(s * (z + a), y + ha, 0.02), [-1, 0, 0]);
        }
      }
    });
    m.scope("herald", () => {
      // NEW YORK CENTRAL SYSTEM in an aluminium-edged oval on the centre line, bent with the sheet
      const y0 = 1.6;
      const oval = (mat: string, a: number, b: number, proud: number) => {
        const n = 12, h = (z: number) => b * Math.sqrt(Math.max(0, 1 - (z / a) ** 2));
        for (let i = 0; i < n; i++) {
          const z0 = -a * Math.cos((i / n) * Math.PI), z1 = -a * Math.cos(((i + 1) / n) * Math.PI);
          quad(t, mat, onSkin(z0, y0 - h(z0), proud), onSkin(z1, y0 - h(z1), proud), onSkin(z1, y0 + h(z1), proud), onSkin(z0, y0 + h(z0), proud), [-1, 0.6, 0]);
        }
      };
      oval("silver", 0.31, 0.2, 0.014);
      oval("herald", 0.285, 0.177, 0.022);
      const line = (text: string, dy: number, h: number, w: number) => {
        const width = strokeWidth(text, w, w * 0.35);
        m.facets("silver", strokeText(text, -width / 2, dy - h / 2, h, w, w * 0.35, false, h * 0.17).map((p): Vec3 => onSkin(-p[0], y0 + p[1], 0.032)), [1, 0.6, 0]);
      };
      line("CENTRAL", 0, 0.1, 0.055);
      line("NEW YORK", 0.105, 0.05, 0.032);
      line("SYSTEM", -0.105, 0.05, 0.034);
    });
  });
  m.scope("ladders", () => {
    // from the ears up to the running board: the broad outer stringer, the inner one, four dark treads
    for (const s of [-1, 1]) {
      const bar = (mat: string, z: number, w: number, d: number, x0: number, y0: number, x1: number, y1: number) => m.slab(mat, [at(t, x0 - w, y0, s * z), at(t, x0 + w, y0, s * z), at(t, x1 + w, y1, s * z), at(t, x1 - w, y1, s * z)], [0, 0, -s * d]);
      bar("pilot", 1.53, 0.075, 0.04, 1.79, 1.12, 2.86, 2.56);
      bar("pilot", 1.1, 0.045, 0.03, 1.95, 1.16, 2.98, 2.55);
      for (const y of [1.49, 1.83, 2.17]) {
        const x = 1.8 + (y - 1.12) * 0.743;
        t.sideBox("steel", s, x - 0.03, x + 0.2, y - 0.03, y, 1.06, 1.49);
        m.slab("black", [at(t, x + 0.19, y, s * 1.07), at(t, x + 0.19, y, s * 1.49), at(t, x + 0.31, y + 0.2, s * 1.49), at(t, x + 0.31, y + 0.2, s * 1.07)], [-0.015, 0, 0]);
      }
    }
  });
}

// --- the running board, the skirt, the cab --------------------------------------------------------

/** The skirt's lower edge from the second driver to the cab's rear. */
export const HUDSON_SKIRT: Pt[] = [[8.58, 2.13], [10.95, 2.13], [11.25, 2.1], [11.5, 2.03], [11.75, 1.92], [11.95, 1.77], [12.12, 1.57], [12.24, 1.36], [12.3, 1.24], [CAB_END, 1.72]];

function skirt(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("paint", s, 2.72, 8.58, HUDSON_BOARD - 0.07, HUDSON_BOARD, 0.95, SIDE);
      t.sideBox("pilot", s, 2.72, 8.58, HUDSON_BOARD - 0.06, HUDSON_BOARD - 0.012, SIDE, SIDE + 0.008);
      quad(t, "paint", at(t, 8.58, HUDSON_BOARD, s * 0.95), at(t, 15.12, HUDSON_BOARD, s * 0.95), at(t, 15.12, HUDSON_BOARD, s * SIDE), at(t, 8.58, HUDSON_BOARD, s * SIDE), [0, 1, 0]);
    }
  });
  m.scope("skirt", () => {
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < HUDSON_SKIRT.length; i++) {
        const a = HUDSON_SKIRT[i]!, b = HUDSON_SKIRT[i + 1]!;
        const P = (p: Pt, y: number, z: number): Vec3 => at(t, p[0], y, s * z);
        quad(t, "paint", P(a, a[1], SIDE), P(b, b[1], SIDE), P(b, HUDSON_BOARD, SIDE), P(a, HUDSON_BOARD, SIDE), [0, 0, s]);
        quad(t, "black", P(a, a[1], SIDE - 0.04), P(b, b[1], SIDE - 0.04), P(b, HUDSON_BOARD, SIDE - 0.04), P(a, HUDSON_BOARD, SIDE - 0.04), [0, 0, -s]);
        quad(t, "pilot", P(a, a[1], SIDE), P(b, b[1], SIDE), P(b, b[1], SIDE - 0.04), P(a, a[1], SIDE - 0.04), [0, -1, 0]);
      }
      quad(t, "paint", at(t, 8.58, 2.13, s * SIDE), at(t, 8.58, HUDSON_BOARD, s * SIDE), at(t, 8.58, HUDSON_BOARD, s * 0.95), at(t, 8.58, 2.13, s * (SIDE - 0.1)), [-1, 0, 0]);
    }
  });
  m.scope("cab windows", () => {
    for (const s of [-1, 1]) {
      // the front window on the slant between collar and cab, the crew's window behind the post
      const W = (x: number, y: number, off: number): Vec3 => { const r = hudsonRing(x); let z = r[8]![0]; for (let i = 7; i + 1 < r.length; i++) if (y <= r[i]![1] && y >= r[i + 1]![1]) z = mix(r[i]![0], r[i + 1]![0], (r[i]![1] - y) / (r[i]![1] - r[i + 1]![1])); return at(t, x - off * 0.3, y, s * (z + off)); };
      const pane = (mat: string, x0: number, x1: number, y0: number, y1: number, off: number) => quad(t, mat, W(x0 + 0.02, y0, off), W(x1, y0, off), W(x1, y1, off), W(x0, y1, off), [-0.2, 0, s]);
      pane("roof", 14.53, 15.1, 2.66, 3.26, 0.018);
      pane("glass", 14.57, 15.07, 2.7, 3.22, 0.026);
      t.sideBox("pilot", s, 15.27, 16.1, 2.66, 3.4, SIDE - 0.01, SIDE + 0.008);
      t.sideBox("glass", s, 15.32, 16.05, 2.71, 3.35, SIDE - 0.005, SIDE + 0.016);
      t.sideBox("pilot", s, 15.655, 15.695, 2.71, 3.35, SIDE, SIDE + 0.022);
      t.sideBox("roof", s, 15.2, CAB_END + 0.03, 3.6, 3.64, SIDE - 0.04, SIDE + 0.03);
    }
  });
  m.scope("cab rear", () => {
    const r = CAB.map((p): Vec3 => at(t, CAB_END, p[1], p[0]));
    const low = at(t, CAB_END, 1.72, SIDE);
    for (const s of [-1, 1]) fan(t, "black", [at(t, CAB_END, 1.72, 0), ...r, low].map((p): Vec3 => [p[0], p[1], s * p[2]]), [1, 0, 0]);
    t.box("dark", CAB_END - 0.01, 16.26, 1.5, 4.0, -0.75, 0.75);
    t.box("black", CAB_END - 0.3, 16.3, 0.8, 1.0, -0.15, 0.15);
    for (const s of [-1, 1]) {
      t.m.rod("handrail", at(t, CAB_END + 0.03, 1.8, s * 1.45), at(t, CAB_END + 0.03, 3.3, s * 1.45), 0.016, 5);
      for (const y of [0.55, 0.9, 1.25]) t.sideBox("black", s, 15.85, 16.15, y, y + 0.03, 1.1, 1.42);
      t.sideBox("black", s, 16.0, 16.04, 0.55, 1.75, 1.1, 1.16);
    }
  });
  m.scope("numbers", () => {
    for (const s of [-1, 1]) {
      sideText(t, "silver", s, 15.68, 2.24, NUMBER, SIDE + 0.005, 0.18, 0.105, 0.04, 0.028);
      t.sideBox("lining", s, 14.75, CAB_END - 0.01, 2.07, 2.13, SIDE - 0.01, SIDE + 0.005);
    }
  });
}

// --- pipes, rails and gear ------------------------------------------------------------------------

/** The boiler's skin at height y, z from the centre line. */
const skinZ = (x: number, y: number): number => { const r = table(RADIUS, x); return Math.sqrt(Math.max(0, r * r - (y - HUDSON_AXIS) ** 2)); };

function fittings(t: Steam): void {
  const m = t.m;
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      // from the ear up beside the ball, then along the boiler to the collar, conduits under it
      pipeRun(t, "silver", s, [[1.62, 1.17, 1.16], [1.58, 1.97, 1.18], [2.36, 3.44, 1.24], [2.46, 3.52, 1.22], [2.62, 3.55, 1.19], [13.62, 3.47, 1.24]], 0.03, 7);
      pipeRun(t, "pipe", s, [[5.2, 3.45, 1.16], [13.4, 3.38, 1.19]], 0.017, 4);
      pipeRun(t, "pipe", s, [[5.2, 3.39, 1.16], [13.4, 3.32, 1.19]], 0.017, 4);
      for (let x = 3.9; x < 13; x += 1.5) t.m.rod("cylinder", at(t, x, 3.36, s * (skinZ(x, 3.36) - 0.01)), at(t, x, 3.54, s * 1.2), 0.02, 4);
    }
  });
  m.scope("grab irons", () => { for (const s of [-1, 1]) for (let x = 3.5; x < 13.3; x += 1.35) { const r = hudsonRing(x), a = r[2]!, b = r[3]!; m.rod("black", at(t, x, mix(b[1], a[1], 0.25), s * (mix(b[0], a[0], 0.25) + 0.025)), at(t, x, mix(b[1], a[1], 0.8), s * (mix(b[0], a[0], 0.8) + 0.025)), 0.018, 4); } });
  m.scope("boiler piping", () => {
    // the blister on the shoulder behind the ball
    for (const s of [-1, 1]) { t.cylX("paint", 2.74, 3.1, s * 0.72, 3.78, 0.18, 14); }
    // the left side: the pipe from the shoulder down to the boiler's flank and back to its valve, the pump on the shoulder
    pipeRun(t, "pipe", -1, [[3.05, 3.96, 0.86], [3.2, 3.7, 1.0], [3.33, 3.3, 1.14], [3.45, 3.15, 1.16], [3.65, 3.08, 1.17], [6.6, 3.03, 1.19]], 0.05, 8);
    pipeRun(t, "silver", -1, [[3.05, 3.96, 0.86], [4.2, 3.93, 0.9]], 0.035, 6);
    pipeRun(t, "silver", -1, [[4.38, 3.9, 0.95], [4.42, 3.32, 1.17], [4.3, 3.14, 1.19], [4.05, 3.08, 1.19]], 0.032, 6);
    pipeRun(t, "cylinder", -1, [[4.6, 3.92, 0.88], [5.45, 3.87, 0.91]], 0.065, 8);
    // the right side: the same pipe under the handrail, turned down ahead of the running board's front
    pipeRun(t, "pipe", 1, [[8.0, 3.28, 1.17], [3.3, 3.42, 1.14], [2.95, 3.36, 1.13], [2.74, 3.16, 1.12], [2.66, 2.62, 1.05]], 0.045, 8);
    pipeRun(t, "cylinder", 1, [[4.3, 3.62, 1.03], [5.1, 3.6, 1.04]], 0.065, 8);
    for (const [s, x, y, z] of [[-1, 4.3, 3.92, 0.9], [-1, 6.62, 3.03, 1.2], [-1, 4.42, 3.5, 1.13], [1, 4.2, 3.61, 1.06], [1, 3.85, 2.9, 1.14]] as const) {
      m.rod("silver", at(t, x - 0.12, y, s * z), at(t, x + 0.12, y, s * z), 0.075, 7);
      m.rod("silver", at(t, x, y - 0.12, s * z), at(t, x, y + 0.13, s * (z + 0.01)), 0.045, 6);
    }
    for (const s of [-1, 1]) t.sideBox("cylinder", s, 3.6, 3.98, 3.16, 3.33, 1.0, 1.115);
  });
  m.scope("gear over the cylinders", () => {
    for (const s of [-1, 1]) {
      // the polished lubricators, the steam pipe, the air pump in the shade behind them
      t.cylY("silver", 3.78, s * 1.14, 1.9, 2.24, 0.12, 12);
      t.cylY("black", 3.78, s * 1.14, 2.24, 2.29, 0.135, 12);
      t.cylY("silver", 4.12, s * 1.18, 1.9, 2.13, 0.075, 8);
      pipeRun(t, "cylinder", s, [[4.0, 2.55, 1.0], [4.15, 2.2, 1.2], [4.7, 2.16, 1.25], [6.0, 2.2, 1.25]], 0.04, 6);
      pipeRun(t, "pipe", s, [[4.6, 2.32, 1.18], [5.6, 2.32, 1.18]], 0.05, 6);
      for (const x of [5.0, 5.5]) {
        t.cylY("cylinder", x, s, 1.95, 2.5, 0.19, 12);
        fan(t, "black", ngon(12, 0.19, 0, x, s).map((p): Vec3 => at(t, p[0], 1.951, p[1])), [0, -1, 0]);
      }
      // the Baker valve gear's arched frame over the first driver, its hangers, the reverse shaft
      const top: Pt[] = [[5.95, 2.04], [6.25, 2.1], [6.6, 2.24], [6.92, 2.1], [7.2, 1.98]], low: Pt[] = [[5.95, 1.72], [6.25, 1.86], [6.6, 1.94], [6.92, 1.84], [7.2, 1.66]];
      for (let i = 0; i + 1 < top.length; i++) m.slab("cylinder", [low[i]!, low[i + 1]!, top[i + 1]!, top[i]!].map((p): Vec3 => at(t, p[0], p[1], s * 1.29)), [0, 0, -s * 0.04]);
      t.cylZ("silver", 6.6, 2.08, ...(s > 0 ? [1.24, 1.32] : [-1.32, -1.24]) as [number, number], 0.055, 8);
      for (const x of [7.32, 8.12]) t.sideBox("pipe", s, x - 0.028, x + 0.028, 1.72, 2.53, 1.26, 1.32);
      t.sideBox("cylinder", s, 7.42, 8.02, 2.26, 2.5, 1.12, 1.3);
      t.sideBox("cylinder", s, 5.95, 8.5, 2.44, 2.53, 1.18, 1.26);
      // the pipe under the skirt and down behind the last driver
      pipeRun(t, "pipe", s, [[9.0, 1.96, 1.33], [11.5, 1.96, 1.33]], 0.032, 6);
      pipeRun(t, "pipe", s, [[12.28, 1.9, 1.3], [12.3, 1.0, 1.25]], 0.028, 5);
    }
  });
}

/** The cylinder and its valve chest on side s, one block with two polished covers ahead of it (drawn with the engine unit). */
function cylinderBlock(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const half: Pt[] = [[0.72, 0.68], [1.28, 0.68], [1.4, 0.76], [1.45, 0.94], [1.45, 1.55], [1.41, 1.76], [1.29, 1.9], [1.1, 1.95], [0.72, 1.9]];
  const sec = (k: number): Pt[] => half.map((p): Pt => [s * mix(1.1, p[0], k), mix(1.3, p[1], k)]);
  const back = c.x0, front = c.x1 - 0.2;
  m.sweep("cylinder", "x", sec(1), back, sec(1), front);
  m.sweep("black", "x", sec(0.88), front - 0.01, sec(0.88), front + 0.06);
  for (const [y, r, x] of [[c.y, 0.35, c.x1], [VALVE_Y, 0.285, c.x1 + 0.02]] as const) {
    const ring = (k: number) => ngon(20, k, Math.PI / 20, c.z, y);
    m.sweep("cylinder", "x", ring(r - 0.03), front, ring(r - 0.03), x - 0.06, false);
    m.sweep("silver", "x", ring(r), x - 0.06, ring(r), x);
    m.sweep("silver", "x", ring(r), x, ring(r * 0.2), x + 0.07);
    m.sweep("steel", "x", ring(0.15), back - 0.1, ring(0.2), back + 0.01);
  }
  // the inspection plate on the block's side
  const Xm = (back + front) / 2;
  const plate = (mat: string, w: number, h: number, off: number) => m.slab(mat, [[Xm - w, 1.24 - h, s * (1.45 + off)], [Xm + w, 1.24 - h, s * (1.45 + off)], [Xm + w, 1.24 + h, s * (1.45 + off)], [Xm - w, 1.24 + h, s * (1.45 + off)]], [0, 0, -s * 0.02]);
  plate("roof", 0.13, 0.17, 0.008);
  plate("cylinder", 0.105, 0.145, 0.014);
}
const VALVE_Y = 1.68;

/** The cast side frames of the trucks: a deep equalizer over the axles, coil springs between them. */
function truckFrame(t: Steam, f: { x0: number; x1: number; y: number }): void {
  if (f.x0 < 12) return;
  for (const s of [-1, 1]) {
    const bar = (mat: string, pts: Pt[], z: number, d: number) => t.m.slab(mat, pts.map((p): Vec3 => at(t, p[0], p[1], s * z)), [0, 0, -s * d]);
    bar("wheel", [[12.75, 0.78], [13.4, 0.72], [14.35, 0.94], [14.25, 1.12], [13.0, 0.98]], 1.12, 0.1);
    bar("wheel", [[14.25, 0.96], [15.3, 0.96], [15.55, 0.84], [15.6, 1.0], [15.3, 1.12], [14.25, 1.12]], 1.12, 0.1);
    for (const x of [13.6, 13.85]) t.cylY("cylinder", x, s * 1.05, 0.55, 0.86, 0.09, 8);
    pipeRun(t, "pipe", s, [[12.7, 1.13, 1.2], [13.3, 1.08, 1.2], [14.2, 1.24, 1.2], [15.2, 1.24, 1.2], [15.7, 1.05, 1.2]], 0.035, 6);
  }
}

/** 36 in lead wheels, the 79 in drivers 7 ft apart, 36 and 51 in trailing wheels. */
export const HUDSON_AXLES = { lead: [2.5, 4.85], drivers: [6.8, 8.934, 11.068], trailing: [13.07, 14.79] } as const;

export function hudsonSpec(): LocoSpec {
  return {
    title: "NYC J-3a Hudson",
    palette: PALETTE,
    heads: [0, 16.3],
    beams: { front: false, rear: false },
    frame: { x0: 2.3, x1: 15.9, top: 2.0 },
    // the lead truck's frames lie inside its wheels, whose plain discs show
    bogies: [{ x0: 1.98, x1: 5.35, y: 0.55, z: [0.44, 0.58] }, { x0: 12.6, x1: 15.5, y: 0.62 }],
    drawOnTruckFrame: truckFrame,
    gear: {
      wheels: [
        ...HUDSON_AXLES.lead.map((x) => ({ x, d: 0.914, spokes: 0 })),
        ...HUDSON_AXLES.drivers.map((x) => ({ x, d: 2.007, spokes: 0 })),
        { x: HUDSON_AXLES.trailing[0], d: 0.914, spokes: 0, outsideBoxes: true },
        { x: HUDSON_AXLES.trailing[1], d: 1.295, spokes: 0, outsideBoxes: true },
      ],
      engines: [{ coupled: [2, 3, 4], main: 3, cylinder: { x0: 3.24, x1: 4.45, y: 1.02, r: 0.33 }, crank: 0.37, phase: 0.6, valveGear: true, valve: { x: 4.72, y: VALVE_Y } }],
      cylinderZ: 1.15, reference: 3, wheelMaterial: "wheel", driverMaterial: "driver", carryingTyreMat: "truckTyre", discOpenings: 6, discOpeningSides: 8,
      ownCylinders: true, cylinderDressing: cylinderBlock,
    },
    extras: (t) => {
      shroud(t);
      casing(t);
      nose(t);
      skirt(t);
      fittings(t);
    },
  };
}

// --- the tender --------------------------------------------------------------------------------

/** The dark band along the tender, and the two aluminium stripes in it that the name interrupts. */
export const HUDSON_BAND: readonly [number, number] = [2.06, 2.7];
const STRIPES: ReadonlyArray<readonly [number, number]> = [[2.26, 2.345], [2.425, 2.51]];
const T0 = 0.3, T1 = 12.7, T_SIDE = 1.55;
/** The tender's half section: the foot tucked in low over the trucks, upright sides, the round roof. */
const TENDER: Pt[] = [[1.3, 0.72], [1.45, 0.8], [1.53, 0.95], [T_SIDE, 1.15], [T_SIDE, 3.42], [1.5, 3.65], [1.36, 3.87], [1.12, 4.05], [0.8, 4.18], [0.4, 4.26], [0, 4.28]];
/** The half section at source x: over the last metre and a half the roof falls to the rear. */
function tenderRing(x: number): Pt[] {
  const k = Math.min(1, Math.max(0, (x - 11.1) / (T1 - 11.1))), f = 1 - 0.42 * k * k;
  return TENDER.map((p): Pt => [p[0], p[1] > 3.42 ? 3.42 + (p[1] - 3.42) * f : p[1]]);
}

function tenderBody(t: Steam): void {
  const m = t.m;
  m.scope("tank", () => {
    const xs = [T0, 11.1, 11.7, 12.25, T1];
    for (let k = 0; k + 1 < xs.length; k++) skin(t, "paint", xs[k]!, [...tenderRing(xs[k]!)].reverse(), xs[k + 1]!, [...tenderRing(xs[k + 1]!)].reverse());
    for (const [x, e, mat] of [[T0, -1, "black"], [T1, 1, "paint"]] as const) for (const s of [-1, 1]) fan(t, mat, [at(t, x, 0.72, 0), ...tenderRing(x).map((p): Vec3 => at(t, x, p[1], s * p[0]))], [e, 0, 0]);
    quad(t, "black", at(t, T0, 0.72, -1.3), at(t, T1, 0.72, -1.3), at(t, T1, 0.72, 1.3), at(t, T0, 0.72, 1.3), [0, -1, 0]);
    // the joint along the foot
    for (const s of [-1, 1]) t.sideBox("roof", s, T0 + 0.004, T1 - 0.004, 1.4, 1.412, T_SIDE - 0.01, T_SIDE + 0.003);
  });
  m.scope("coal space", () => {
    // the low coaming round the coal doors, dark
    for (const s of [-1, 1]) t.sideBox("lining", s, 0.75, 8.3, 4.16, 4.34, 0.68, 0.74);
    t.box("lining", 0.69, 0.75, 4.16, 4.34, -0.745, 0.745);
    t.box("lining", 8.28, 8.35, 4.16, 4.34, -0.74, 0.74);
    const sec: Pt[] = [[-0.68, 4.2], [0.68, 4.2], [0.45, 4.32], [0.1, 4.37], [-0.3, 4.34]];
    t.section("coal", 0.75, 8.28, sec);
    t.box("roof", 9.3, 10.1, 4.2, 4.33, -0.35, 0.35);
  });
  m.scope("band", () => {
    for (const s of [-1, 1]) {
      t.sideBox("lining", s, T0 + 0.004, T1 - 0.004, HUDSON_BAND[0], HUDSON_BAND[1], T_SIDE - 0.01, T_SIDE + 0.005);
      for (const y of STRIPES) for (const [x0, x1] of [[T0 + 0.004, 2.95], [9.35, T1 - 0.004]] as const) t.sideBox("silver", s, x0, x1, y[0], y[1], T_SIDE, T_SIDE + 0.008);
    }
  });
  m.scope("lettering", () => { for (const s of [-1, 1]) sideText(t, "silver", s, 6.15, 2.262, "NEW YORK CENTRAL", T_SIDE + 0.008, 0.245, 0.215, 0.185, 0.05); });
  m.scope("rear", () => {
    for (const z of [-0.95, -0.55]) t.box("handrail", T1 + 0.05, T1 + 0.08, 1.3, 3.75, z - 0.015, z + 0.015);
    for (let i = 0; i < 7; i++) t.box("handrail", T1 + 0.052, T1 + 0.078, 1.5 + i * 0.33, 1.53 + i * 0.33, -0.95, -0.55);
    for (const s of [-1, 1]) {
      m.rod("handrail", at(t, T1 + 0.06, 1.35, s * 1.4), at(t, T1 + 0.06, 2.6, s * 1.4), 0.016, 5);
      t.sideBox("black", s, T1 - 0.05, T1 + 0.3, 0.45, 0.48, 0.9, 1.4);
      t.sideBox("black", s, T1 + 0.1, T1 + 0.14, 0.45, 0.85, 1.34, 1.4);
    }
    t.box("black", T1 - 0.02, T1 + 0.22, 0.72, 1.18, -1.35, 1.35);
    knuckleCoupler(m, -1, -t.X(13.24) - 0.6, -t.X(13.24), 0.88);
  });
}

/** Six-wheel trucks: the cast frame's drop between the boxes. */
function tenderTruck(t: Steam, f: { x0: number; x1: number; y: number }): void {
  const c = (f.x0 + f.x1) / 2;
  for (const s of [-1, 1]) for (const d of [-0.85, 0.85]) {
    t.sideBox("wheel", s, c + d - 0.42, c + d + 0.42, 0.34, 0.52, 0.93, 1.02);
    t.cylY("cylinder", c + d - 0.18, s * 0.99, 0.5, 0.72, 0.08, 8);
    t.cylY("cylinder", c + d + 0.18, s * 0.99, 0.5, 0.72, 0.08, 8);
  }
}

export function hudsonTenderSpec(): LocoSpec {
  return {
    title: "NYC J-3a Hudson tender",
    palette: PALETTE,
    heads: [0, 13.24],
    beams: { front: false, rear: false },
    frame: { x0: 0.3, x1: 12.6, top: 0.95 },
    bogies: [{ x0: 1.45, x1: 5.85, y: 0.6 }, { x0: 7.8, x1: 12.2, y: 0.6 }],
    drawOnTruckFrame: tenderTruck,
    gear: { wheels: [1.94, 3.64, 5.34, 8.29, 9.99, 11.69].map((x) => ({ x, d: 0.914, spokes: 0, outsideBoxes: true })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel", carryingTyreMat: "truckTyre" },
    lamps: { front: [], rear: [[12.9, 3.4, 0]] },
    extras: tenderBody,
  };
}

// --- the distant models --------------------------------------------------------------------------

/** A body from afar between half sections (crown edge outward and down) at model X; `cap` closes an end toward e. */
function farBody(m: MeshBuilder, mat: string, spans: ReadonlyArray<readonly [number, readonly Pt[]]>, cap?: readonly [number, number, string]): void {
  const P = (X: number, p: Pt, s: number): Vec3 => [X, p[1], s * p[0]];
  for (let k = 0; k + 1 < spans.length; k++) {
    const [xa, a] = spans[k]!, [xb, b] = spans[k + 1]!;
    lodPolygon(m, mat, [P(xa, a[0]!, -1), P(xa, a[0]!, 1), P(xb, b[0]!, 1), P(xb, b[0]!, -1)], [0, 1, 0]);
    for (let i = 0; i + 1 < a.length; i++) for (const s of [-1, 1]) lodPolygon(m, mat, [P(xa, a[i]!, s), P(xb, b[i]!, s), P(xb, b[i + 1]!, s), P(xa, a[i + 1]!, s)], [0, a[i]![0] < a[i + 1]![0] - 0.02 ? 0.5 : 0, s]);
  }
  if (!cap) return;
  const [X, r] = spans[cap[0]]!;
  lodPolygon(m, cap[2], [...r.map((p) => P(X, p, 1)), ...[...r].reverse().map((p) => P(X, p, -1))], [cap[1], 0, 0]);
}

function farEngine(): LodPart[] {
  const X = (x: number) => 8.15 - x;
  const both = (m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3) => { for (const s of [-1, 1]) lodPolygon(m, mat, pts.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-n[0], n[1], s * n[2]]); };
  const flat = (pts: readonly Pt[], z: number): Vec3[] => pts.map((p) => [p[0], p[1], z]);
  const boiler: Pt[] = [[0.42, 4.45], [0.92, 3.68], [1.1, 3.05], [1.02, HUDSON_BOARD]];
  const cab: Pt[] = [[0.6, 4.36], [1.32, 3.9], [SIDE, 3.5], [SIDE, HUDSON_BOARD]];
  return [
    { draw: (m) => m.scope("casing", () => {
      farBody(m, "paint", [[X(CAB_END), cab], [X(14.9), cab], [X(13.6), boiler], [X(2.2), boiler]], [0, -1, "black"]);
      lodPolygon(m, "paint", [[X(2.2), 4.45, -0.42], [X(2.2), 4.45, 0.42], [X(2.2), 3.68, 0.92], [X(2.2), 3.68, -0.92]], [1, 0, 0]);
      lodPolygon(m, "paint", [[X(2.72), HUDSON_BOARD, -SIDE], [X(2.72), HUDSON_BOARD, SIDE], [X(14.9), HUDSON_BOARD, SIDE], [X(14.9), HUDSON_BOARD, -SIDE]], [0, 1, 0]);
    }) },
    { draw: (m) => m.scope("skirt", () => {
      both(m, "paint", flat([[8.58, 2.13], [11.3, 2.13], [11.3, HUDSON_BOARD], [8.58, HUDSON_BOARD]], SIDE), [0, 0, 1]);
      both(m, "paint", flat([[11.3, 2.13], [12.3, 1.24], [CAB_END, 1.72], [CAB_END, HUDSON_BOARD], [11.3, HUDSON_BOARD]], SIDE), [0, 0, 1]);
    }) },
    { draw: (m) => m.scope("cab windows", () => {
      both(m, LOD_GLASS, [[14.4, 2.75, 1.36], [14.9, 2.75, 1.505], [14.9, 3.3, 1.505], [14.4, 3.3, 1.36]], [0, 0, 1]);
      both(m, LOD_GLASS, flat([[15.2, 2.72], [16.05, 2.72], [16.05, 3.35], [15.2, 3.35]], SIDE + 0.012), [0, 0, 1]);
    }) },
    { draw: (m) => m.scope("nose", () => {
      const n = 8, r = HUDSON_BALL.r;
      const P = (k: number, i: number): Vec3 => { const a = (k * Math.PI) / 4, q = ((i + 0.5) / n) * Math.PI * 2; return [X(HUDSON_BALL.x - r * Math.cos(a)), HUDSON_AXIS + r * Math.sin(a) * Math.sin(q), r * Math.sin(a) * Math.cos(q)]; };
      for (let i = 0; i < n; i++) {
        const q = ((i + 1) / n) * Math.PI * 2, out: Vec3 = [0.7, Math.sin(q), Math.cos(q)];
        lodPolygon(m, "paint", [P(0, 0), P(1, i), P(1, i + 1)], out);
        lodPolygon(m, "paint", [P(1, i), P(2, i), P(2, i + 1), P(1, i + 1)], out);
      }
    }) },
    { draw: (m) => m.scope("crest", () => {
      const edge: Pt[] = [[0.87, 3.2], [0.95, 3.85], [1.5, 4.43], [2.3, 4.52]];
      both(m, "pilot", [...flat(edge, 0.08), [2.2, 3.9, 0.12], [1.2, 3.2, 0.12]], [0, 0, 1]);
      for (let i = 0; i + 1 < edge.length; i++) { const a = edge[i]!, b = edge[i + 1]!; lodPolygon(m, "pilot", [[X(a[0]), a[1], -0.08], [X(a[0]), a[1], 0.08], [X(b[0]), b[1], 0.08], [X(b[0]), b[1], -0.08]], [1, i, 0]); }
      both(m, "dark", [[2.4, 4.13, 0.655], [3, 4.13, 0.655], [3, 4.4, 0.48], [2.4, 4.4, 0.48]], [0, 0.6, 1]);
    }) },
    { draw: (m) => m.scope("headlight", () => lodSideBox(m, "silver", [[X(1.3), 2.81], [X(0.76), 2.81], [X(0.76), 3.25], [X(1.3), 3.25]], -0.22, 0.22)) },
    { draw: (m) => m.scope("front pilot", () => {
      const us = [0, 2, 4, 6];
      for (const ys of [[0.14, 1.17], [1.1701, 2.17]] as const) for (let i = 0; i + 1 < us.length; i++) {
        const [a, b, c, d] = [shroudAt(us[i]!, ys[0]), shroudAt(us[i + 1]!, ys[0]), shroudAt(us[i + 1]!, ys[1]), shroudAt(us[i]!, ys[1])].map((p): Vec3 => [p[1], p[2], p[0]]) as [Vec3, Vec3, Vec3, Vec3];
        const n: Vec3 = [-(c[2] - a[2]) - 0.02, 0, c[0] - a[0]];
        both(m, "shroud", [a, b, c], n);
        both(m, "shroud", [a, c, d], n);
      }
      both(m, "shroud", [[1.34, 1.17, 0.88], [1.81, 1.17, 1.53], [2.36, 1.17, 1]], [0, 1, 0]);
    }) },
    { optional: 30, draw: (m) => m.scope("ladders", () => both(m, "pilot", flat([[1.72, 1.17], [1.88, 1.17], [2.93, 2.56], [2.77, 2.56]], 1.5), [0, 0, 1])) },
    { optional: 40, draw: (m) => m.scope("cylinders", () => {
      both(m, "cylinder", flat([[3.4, 0.68], [4.45, 0.68], [4.45, 1.92], [3.4, 1.92]], 1.44), [0, 0, 1]);
      both(m, "silver", [[3.39, 0.7, 0.85], [3.39, 0.7, 1.44], [3.39, 1.92, 1.44], [3.39, 1.92, 0.85]], [-1, 0, 0]);
    }) },
    { draw: (m) => m.scope("frames", () => {
      lodSideBox(m, "black", [[X(12.4), 1.9], [X(2.5), 1.9], [X(2.5), 2.59], [X(12.4), 2.59]], -1, 1, false);
      lodSideBox(m, "black", [[X(16.1), 0.7], [X(2.4), 0.7], [X(2.4), 1.9], [X(16.1), 1.9]], -0.6, 0.6, false);
    }) },
    { draw: (m) => m.scope("running gear", () => {
      wheelBlocks(m, "wheel", [...HUDSON_AXLES.lead.map((x) => ({ X: X(x), d: 0.914 })), { X: X(13.07), d: 0.914 }, { X: X(14.79), d: 1.295 }], 0.84);
      for (const x of HUDSON_AXLES.drivers) for (const s of [-1, 1]) lodWheel(m, "driver", X(x), 1.0, s * 0.7, s * 0.84, 6, "none");
    }) },
  ];
}

function farTender(): LodPart[] {
  const X = (x: number) => 6.62 - x;
  const sec = (x: number): Pt[] => { const r = tenderRing(x); return [r[9]!, r[7]!, r[4]!, r[3]!, r[0]!]; };
  const strip = (m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, y1: number, z: number) => { for (const s of [-1, 1]) lodPolygon(m, mat, [[X(x1), y0, s * z], [X(x0), y0, s * z], [X(x0), y1, s * z], [X(x1), y1, s * z]], [0, 0, s]); };
  return [
    { draw: (m) => m.scope("tank", () => {
      farBody(m, "paint", [[X(T1), sec(T1)], [X(11.4), sec(11.4)], [X(T0), sec(T0)]], [0, -1, "paint"]);
      farBody(m, "black", [[X(T0), sec(T0)]], [0, 1, "black"]);
    }) },
    { draw: (m) => m.scope("band", () => strip(m, "lining", T0, T1, HUDSON_BAND[0], HUDSON_BAND[1], T_SIDE + 0.015)) },
    { draw: (m) => m.scope("stripes", () => { for (const [a, b] of [[T0, 2.95], [9.35, T1]] as const) strip(m, "silver", a, b, 2.3, 2.47, T_SIDE + 0.03); }) },
    { optional: 20, draw: (m) => m.scope("coal", () => lodPolygon(m, "coal", [[X(8.3), 4.3, -0.4], [X(8.3), 4.3, 0.4], [X(0.7), 4.3, 0.4], [X(0.7), 4.3, -0.4]], [0, 1, 0])) },
    { draw: (m) => m.scope("running gear", () => wheelBlocks(m, "wheel", [1.94, 3.64, 5.34, 8.29, 9.99, 11.69].map((x) => ({ X: X(x), d: 0.914 })), 0.84)) },
    { draw: (m) => m.scope("frames", () => lodSideBox(m, "black", [[X(13.0), 0.5], [X(0.4), 0.5], [X(0.4), 0.8], [X(13.0), 0.8]], -1, 1)) },
  ];
}

/** The distant model of the engine or the tender, within `budget` triangles. */
export function hudsonLod(tender: boolean, budget: number): MeshBuilder {
  return fitParts({ ...STEAM_PALETTE, ...PALETTE, ...LOD_PALETTE }, tender ? farTender() : farEngine(), budget);
}
