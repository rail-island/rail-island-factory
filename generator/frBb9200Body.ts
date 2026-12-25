// The body and the cab face of the SNCF BB 9200 (frBb9200.ts), measured with one camera fit over five photographs in
// assets/sncf-bb9200 (9291 three times in the museum, 9218 and 9274 in green; the points agree to about 4 px), scaled
// by the 16.20 m over the buffers, the wheels (3.2 m apart, pivots 9.2 m) and the rail. Metres over the rail and
// from the middle of the locomotive:
// - the face: upright from the ledge at 1.48 to the sill at 2.76, one long curve in plan - the middle at 7.74, 7.58 at
//   1.05 out, the corner running into the side at 6.98; the sides 1.457 out (2.98 with the handrails);
// - the window band set back behind the sill, 2.76 - 3.37: two flat panes in a shallow vee (7.64 at the pillar, 7.455
//   at 1.0 out), the curved corner to 6.93, two side windows (6.15 - 6.85, 5.44 - 5.92) and one with a round end at 4.44;
//   the roof's rim over it at 3.40, the crown at 3.83. The green engines have sheet metal in the curved corner;
// - the moustache: a ribbon 2.515 - 2.65 round the face, its tips 6.33 back; under it a grooved moulding from 1.1 out
//   sweeping down into the medallion (radius 0.265 about 2.295); the plate 0.61 by 0.19 over it;
// - the headlights 1.035 out at 1.86, faired back to a point on the side at 6.98, 2.03 up, where the line begins;
// - under the ledge the side runs on, square, to the beam: 7.55 on the Capitole, whose red skirt turns under behind
//   the buffers down to 0.68; on 9218 a flat plate in the body's green at 7.70, 0.915 - 1.475.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";

type Pt = readonly [number, number];
type Span = readonly [number, number];

/** Half the length over the buffers. */
export const HALF = 8.1;
/** The sides' half width; the window band's. */
export const W = 1.457;
const WB = 1.43;
/** The body's foot, the ledge's top, the sill, the rim under the roof. */
export const Y0 = 0.96;
export const LEDGE = 1.48;
export const SILL = 2.76;
export const RIM: Span = [3.37, 3.4];
export const CROWN = 3.83;
/** The middle of the face, the start of the straight side. */
export const FACE = 7.74;
export const SIDE_X = 6.98;
/** The round end of the window band: its middle, its radius. */
const ROUND = { x: 4.75, y: (SILL + RIM[0]) / 2, r: (RIM[0] - SILL) / 2 };
/** The height of the line and of the headlight fairings' tips. */
export const LINE = 2.03;
const LAMP = { z: 1.035, y: 1.86, r: 0.18, x: 7.64 };
const MEDAL = { y: 2.295, r: 0.26 };

/** The face in plan, [z, x], from the middle round the corner to the side. */
const LOW: readonly Pt[] = [
  [0, FACE], [0.2, 7.737], [0.4, 7.725], [0.6, 7.7], [0.8, 7.66], [0.95, 7.618], [1.07, 7.57], [1.17, 7.518], [1.26, 7.45], [1.33, 7.38],
  [1.385, 7.3], [1.425, 7.2], [1.447, 7.1], [W, SIDE_X],
];
/** The window band in plan, a point for each of the face's. */
const BAND: readonly Pt[] = [
  [0, 7.645], [0.2, 7.621], [0.4, 7.58], [0.6, 7.538], [0.8, 7.497], [0.95, 7.465], [1.04, 7.435], [1.13, 7.375], [1.21, 7.3], [1.28, 7.2],
  [1.345, 7.08], [1.39, 6.96], [1.415, 6.85], [WB, 6.6],
];
/** The roof over the rim: [height, half width, the middle of its front]. */
const ROOF: ReadonlyArray<readonly [number, number, number]> = [
  [RIM[1], W, FACE], [3.48, 1.44, 7.705], [3.57, 1.385, 7.6], [3.66, 1.25, 7.4], [3.77, 0.9, 6.98], [CROWN, 0.4, 6.45],
];

export interface Bb9200Paint {
  /** The beam and what hangs on it, the ledge over it, the skirt behind the buffers (Capitole) or the flat green plate. */
  beam: string;
  ledge: string;
  skirt: boolean;
  /** The window band's posts, glass in its curved corner. */
  post: string;
  cornerGlass: boolean;
  plate: string;
  plateText: string;
  disc: string;
  discText: string;
  slat: string;
  /** The small lamps under the headlights, the reflectors and the lamp bracket. */
  markers: boolean;
  shield: boolean;
  number: string;
}

/** The body's own material names: body, alu, chrome, groove, seal, glass and the kit's. */
interface Q { m: MeshBuilder; e: number; s: number }

// Everything is drawn in the quarter x > 0, z > 0 and set to the end e and the side s.
const put = (q: Q, p: Vec3): Vec3 => [q.e * p[0], p[1], q.s * p[2]];
/** A quad, counter-clockwise from outside in the first quarter. */
function quad(q: Q, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3): void {
  if (q.e * q.s > 0) q.m.quad(mat, put(q, a), put(q, b), put(q, c), put(q, d));
  else q.m.quad(mat, put(q, a), put(q, d), put(q, c), put(q, b));
}
/** A surface through stations from the front to the side, each a line of points from its foot up. */
function sheet(q: Q, mat: string, st: ReadonlyArray<readonly Vec3[]>): void {
  for (let i = 1; i < st.length; i++)
    for (let j = 1; j < st[i]!.length; j++) quad(q, mat, st[i - 1]![j - 1]!, st[i - 1]![j]!, st[i]![j]!, st[i]![j - 1]!);
}
function quarters(m: MeshBuilder, draw: (q: Q) => void): void {
  for (const e of [-1, 1]) for (const s of [-1, 1]) m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => draw({ m, e, s }));
}
function ends(m: MeshBuilder, draw: (e: number) => void): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front" : "rear", () => draw(e));
}

/** A curved skin: a point by its arc length u from the middle of the face, d off it; past the corner along the side. */
interface Skin { u: number[]; at: (u: number, d: number) => Pt; ofX: (x: number) => number; ofZ: (z: number) => number }
function skin(plan: readonly Pt[]): Skin {
  const u: number[] = [0], n: Pt[] = [];
  const last = plan.length - 1;
  for (let i = 1; i <= last; i++) u.push(u[i - 1]! + Math.hypot(plan[i]![0] - plan[i - 1]![0], plan[i]![1] - plan[i - 1]![1]));
  for (let i = 0; i <= last; i++) {
    if (i === 0) n.push([0, 1]);
    else if (i === last) n.push([1, 0]);
    else {
      const a = plan[i - 1]!, b = plan[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      n.push([(a[1] - b[1]) / l, (b[0] - a[0]) / l]);
    }
  }
  const at = (v: number, d: number): Pt => {
    if (v >= u[last]!) return [plan[last]![0] + d, plan[last]![1] - (v - u[last]!)];
    let i = 1;
    while (i < last && u[i]! < v) i++;
    const t = (v - u[i - 1]!) / (u[i]! - u[i - 1]!), a = plan[i - 1]!, b = plan[i]!, p = n[i - 1]!, r = n[i]!;
    return [a[0] + t * (b[0] - a[0]) + d * (p[0] + t * (r[0] - p[0])), a[1] + t * (b[1] - a[1]) + d * (p[1] + t * (r[1] - p[1]))];
  };
  const find = (k: 0 | 1, v: number): number => {
    for (let i = 1; i <= last; i++) {
      const a = plan[i - 1]![k], b = plan[i]![k];
      if ((a - v) * (b - v) <= 0 && a !== b) return u[i - 1]! + ((v - a) / (b - a)) * (u[i]! - u[i - 1]!);
    }
    return u[last]! + (k === 1 ? plan[last]![1] - v : 0);
  };
  return { u, at, ofX: (x) => find(1, x), ofZ: (z) => find(0, z) };
}
const LOWER = skin(LOW);
const UPPER = skin(BAND);

/** The arc lengths from a to b with the skin's corners between them, and more where asked. */
function along(k: Skin, a: number, b: number, more: readonly number[] = []): number[] {
  const out = [a, b];
  for (const v of [...k.u, ...more]) if (v > a + 1e-4 && v < b - 1e-4) out.push(v);
  return out.sort((x, y) => x - y).filter((v, i, l) => i === 0 || v - l[i - 1]! > 1e-4);
}
/** A straight line through the points [u, v] of a table. */
function table(t: ReadonlyArray<readonly [number, number]>, u: number): number {
  if (u <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1]!, b = t[i]!;
    if (u <= b[0]) return a[1] + ((u - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return t[t.length - 1]![1];
}
/** A moulding on a skin: at each arc length its section [height, off the skin], from its foot up. */
function moulding(q: Q, mat: string, k: Skin, us: readonly number[], section: (u: number) => readonly Pt[]): void {
  sheet(q, mat, us.map((u) => section(u).map(([y, d]): Vec3 => { const p = k.at(u, d); return [p[1], y, p[0]]; })));
}
/** An outline (convex, in [arc length, height]) laid d off a skin in one quarter: its face only, cut where the skin bends. */
function lay(q: Q, mat: string, k: Skin, o: Ring, d: number): void {
  const us = o.map((p) => p[0]), a = Math.min(...us), b = Math.max(...us);
  const span = (u: number): Pt => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < o.length; i++) {
      const p = o[i]!, r = o[(i + 1) % o.length]!;
      if (Math.min(p[0], r[0]) > u + 1e-6 || Math.max(p[0], r[0]) < u - 1e-6) continue;
      const near = Math.abs(p[0] - r[0]) < 1e-6 ? [p[1], r[1]] : [p[1] + (Math.max(0, Math.min(1, (u - p[0]) / (r[0] - p[0])))) * (r[1] - p[1])];
      for (const v of near) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    }
    return [lo, hi];
  };
  sheet(q, mat, along(k, a, b, us).map((u): Vec3[] => { const h = span(u), p = k.at(u, d); return [[p[1], h[0], p[0]], [p[1], h[1], p[0]]]; }));
}
/** An outline (convex, in [x, height]) laid d off the straight side s. */
export function onWall(m: MeshBuilder, mat: string, s: number, o: Ring, d: number): void {
  surfaceDecal(m, mat, (x, y, off) => [x, y, s * (W + off)], [0, 0, s], [o], d);
}

// --- the shell -----------------------------------------------------------------------------------

function shell(q: Q, beam: number): void {
  const wall = (y0: number, y1: number): Vec3[][] => [...LOW.map(([z, x]): Vec3[] => [[x, y0, z], [x, y1, z]]), [[0, y0, W], [0, y1, W]]];
  q.m.scope("walls", () => {
    sheet(q, "body", wall(LEDGE, SILL));
    // under the ledge square to the beam
    sheet(q, "body", [[[beam, Y0, W], [beam, LEDGE, W]], [[SIDE_X, Y0, W], [SIDE_X, LEDGE, W]], [[0, Y0, W], [0, LEDGE, W]]]);
    quad(q, "underframe", [beam, Y0, 0], [beam, Y0, W], [0, Y0, W], [0, Y0, 0]);
  });
  // the wall between the two round ends, and the edge of the recess
  const arc: Pt[] = [];
  for (let i = 0; i <= 10; i++) { const a = (-90 + 18 * i) * (Math.PI / 180); arc.push([ROUND.x - ROUND.r * Math.cos(a), ROUND.y + ROUND.r * Math.sin(a)]); }
  q.m.scope("upper wall", () => {
    sheet(q, "body", [arc.map(([x, y]): Vec3 => [x, y, W]), arc.map(([, y]): Vec3 => [0, y, W])]);
    sheet(q, "post", [arc.map(([x, y]): Vec3 => [x, y, WB]), arc.map(([x, y]): Vec3 => [x, y, W])]);
  });
  q.m.scope("window band", () => sheet(q, "post", [...BAND.map(([z, x]): Vec3[] => [[x, SILL, z], [x, RIM[0], z]]), [[ROUND.x - ROUND.r, SILL, WB], [ROUND.x - ROUND.r, RIM[0], WB]]]));
  q.m.scope("sill", () => sheet(q, "post", [...LOW.map(([z, x], i): Vec3[] => [[x, SILL, z], [BAND[i]![1], SILL, BAND[i]![0]]]), [[ROUND.x, SILL, W], [ROUND.x, SILL, WB]]]));
  q.m.scope("rim", () => {
    const us = [...LOWER.u, LOWER.ofX(ROUND.x)], o = 0.014;
    sheet(q, "post", us.map((u, i): Vec3[] => {
      const p = LOWER.at(u, o), b = i < BAND.length ? BAND[i]! : ([WB, ROUND.x] as const);
      return [[b[1], RIM[0], b[0]], [p[1], RIM[0], p[0]]];
    }));
    quad(q, "trim", [ROUND.x, RIM[0], W], [ROUND.x, RIM[0], W + o], [0, RIM[0], W + o], [0, RIM[0], W]);
    moulding(q, "trim", LOWER, [...LOWER.u, LOWER.ofX(0)], () => [[RIM[0], o], [RIM[1], o], [RIM[1], 0]]);
  });
  q.m.scope("roof", () => {
    const row = (r: readonly [number, number, number], i: number): Vec3 => {
      const k = r[1] / W;
      return i < LOW.length ? [r[2] - (FACE - LOW[i]![1]) * (0.5 + 0.5 * k), r[0], LOW[i]![0] * k] : [0, r[0], r[1]];
    };
    const st: Vec3[][] = [];
    for (let i = 0; i <= LOW.length; i++) st.push(ROOF.map((r) => row(r, i)));
    sheet(q, "roofPaint", st);
    sheet(q, "roofPaint", st.map((l): Vec3[] => { const t = l[l.length - 1]!; return [t, [t[0], CROWN, 0]]; }));
  });
}

/** The trim that runs on from the sill round the band's end up to the rim, the sill's own moulding. */
function sillTrim(q: Q): void {
  moulding(q, "trim", LOWER, [...LOWER.u, LOWER.ofX(ROUND.x)], () => [[SILL - 0.03, 0], [SILL - 0.012, 0.034], [SILL + 0.006, -0.012]]);
  const pts: Vec3[] = [];
  for (let i = 0; i <= 7; i++) { const a = (-90 + (180 / 7) * i) * (Math.PI / 180), r = ROUND.r - 0.004; pts.push([q.e * (ROUND.x - r * Math.cos(a)), ROUND.y + r * Math.sin(a) - (i === 0 ? 0.008 : 0), q.s * (W + 0.006)]); }
  for (let i = 1; i < pts.length; i++) q.m.rod("trim", pts[i - 1]!, pts[i]!, 0.018, 5);
}

// --- the windows ---------------------------------------------------------------------------------

function pane(q: Q, name: string, o: (inset: number) => Ring): void {
  q.m.scope(name, () => {
    q.m.scope("seal", () => lay(q, "seal", UPPER, o(0), 0.004));
    q.m.scope("glass", () => lay(q, "glass", UPPER, o(0.022), 0.008));
  });
}

function windows(q: Q, p: Bb9200Paint): void {
  const y: Span = [2.79, 3.335];
  const box = (u0: number, u1: number, r = 0.02) => (i: number): Ring => roundRect(u0 + i, u1 - i, y[0] + i, y[1] - i, r, 1);
  pane(q, "windscreen", box(UPPER.ofZ(p.cornerGlass ? 0.1 : 0.055), UPPER.ofZ(1.0)));
  const c0 = UPPER.ofZ(1.035), c1 = UPPER.ofX(6.93);
  if (p.cornerGlass) pane(q, "corner window", box(c0, c1));
  else q.m.scope("corner sheet", () => { for (const u of [c0, c1]) lay(q, "seal", UPPER, rect(u - 0.007, SILL + 0.01, u + 0.007, RIM[0] - 0.01), 0.005); });
  pane(q, "side window 1", box(UPPER.ofX(6.85), UPPER.ofX(6.15)));
  pane(q, "side window 2", box(UPPER.ofX(5.92), UPPER.ofX(5.44)));
  pane(q, "round window", (i) => {
    const x = UPPER.ofX(ROUND.x), r = (y[1] - y[0]) / 2 - i, cy = (y[0] + y[1]) / 2, out: Ring = [[UPPER.ofX(5.2) + i, cy - r]];
    for (let k = 0; k <= 8; k++) { const a = (-90 + 22.5 * k) * (Math.PI / 180); out.push([x + r * Math.cos(a), cy + r * Math.sin(a)]); }
    out.push([UPPER.ofX(5.2) + i, cy + r]);
    return out;
  });
}

/** Both wipers lean the same way. */
function wipers(m: MeshBuilder, e: number): void {
  for (const [a, b] of [[0.62, 0.94], [-0.42, -0.12]] as const) {
    const at = (l: number, y: number, d: number): Vec3 => { const q = UPPER.at(UPPER.ofZ(Math.abs(l)), d); return [e * q[1], y, e * Math.sign(l) * q[0]]; };
    m.rod("wiper", at(a, 2.8, 0.03), at(b, 3.1, 0.035), 0.009, 4);
    m.rod("wiper", at(a * 0.9 + b * 0.1, 2.88, 0.025), at(b * 1.05 - a * 0.05, 3.16, 0.025), 0.013, 4);
  }
}

// --- the moustache -------------------------------------------------------------------------------

/** The lower edge of the moulding under the ribbon and of the groove over its lower lip, by z. */
const WING: ReadonlyArray<readonly [number, number]> = [[0.16, 2.28], [0.25, 2.318], [0.34, 2.355], [0.43, 2.388], [0.52, 2.42], [0.62, 2.445], [0.73, 2.463], [0.84, 2.476], [0.97, 2.488], [1.11, 2.5]];
const GROOVE: ReadonlyArray<readonly [number, number]> = [[0.16, 2.362], [0.25, 2.402], [0.34, 2.442], [0.43, 2.468], [0.52, 2.485], [0.62, 2.496], [0.73, 2.503], [0.84, 2.507], [0.97, 2.51], [1.11, 2.512]];
const FOLD: ReadonlyArray<readonly [number, number]> = [[0.16, 2.425], [0.32, 2.516]];
const RIBBON: Span = [2.515, 2.65];

function moustache(q: Q): void {
  const zs = WING.map(([z]) => LOWER.ofZ(z)), z = (u: number): number => LOWER.at(u, 0)[0];
  const us = along(LOWER, zs[0]!, zs[zs.length - 1]!, [zs[2]!, zs[4]!]);
  const lip = (u: number): number => table([[zs[0]!, 0.036], [zs[4]!, 0.036], [zs[zs.length - 1]!, 0.008]], u);
  q.m.scope("wing", () => {
    moulding(q, "alu", LOWER, us, (u) => { const a = table(WING, z(u)), g = table(GROOVE, z(u)); return [[a, 0], [a + 0.004, lip(u)], [g - 0.007, lip(u)], [g - 0.005, 0.008]]; });
    moulding(q, "groove", LOWER, us, (u) => { const g = table(GROOVE, z(u)); return [[g - 0.005, 0.008], [g + 0.005, 0.008]]; });
    moulding(q, "alu", LOWER, us, (u) => { const g = table(GROOVE, z(u)), d = Math.min(lip(u), 0.024); return [[g + 0.005, 0.008], [g + 0.006, d], [RIBBON[0] + 0.02, d]]; });
    // the fold from the plate's corner to the medallion
    const f = along(LOWER, LOWER.ofZ(0.16), LOWER.ofZ(0.32));
    moulding(q, "groove", LOWER, f, (u) => { const y = table(FOLD, z(u)); return [[y - 0.008, 0.026], [y + 0.008, 0.026]]; });
  });
  q.m.scope("ribbon", () => {
    const a = LOWER.ofX(7.3), b = LOWER.ofX(6.33), h: Span[] = [RIBBON, RIBBON, [2.57, 2.66], [2.605, 2.63]], ks = [0, a, LOWER.ofX(6.98), b];
    moulding(q, "alu", LOWER, along(LOWER, 0, b, [LOWER.ofX(6.65)]), (u) => {
      const lo = table(ks.map((k, i) => [k, h[i]![0]] as const), u), hi = table(ks.map((k, i) => [k, h[i]![1]] as const), u);
      const d = table([[0, 0.044], [a, 0.04], [b, 0.012]], u), r = (hi - lo) * 0.14;
      return [[lo, -0.002], [lo + r, d], [hi - r, d], [hi, -0.002]];
    });
  });
}

/** Letters on the plane x at end e about z = 0, read from outside. */
function word(m: MeshBuilder, mat: string, e: number, x: number, text: string, l: number, y: number, h: number, style: LetterStyle): void {
  const w = wordWidth(text, h, style);
  m.facets(mat, letters(text, e * (l + w / 2), y, h, e > 0, style).map(([u, v]): Vec3 => [e * x, v, u]), [e, 0, 0]);
}
const disc = (m: MeshBuilder, mat: string, e: number, n: number, r0: number, x0: number, r1: number, x1: number, y: number): void =>
  m.sweep(mat, "x", ngon(n, r0, 0, 0, y), e * x0, ngon(n, r1, 0, 0, y), e * x1);

function medallion(m: MeshBuilder, e: number, p: Bb9200Paint): void {
  const { y, r } = MEDAL, x = FACE;
  m.scope("medallion", () => {
    disc(m, "alu", e, 20, r, x - 0.04, r - 0.006, x + 0.022, y);
    disc(m, "alu", e, 20, r - 0.006, x + 0.022, r - 0.05, x + 0.054, y);
    disc(m, p.disc, e, 18, r - 0.078, x + 0.045, r - 0.078, x + 0.058, y);
    // the interlaced letters: a C round S, N and F
    const c: Vec3[] = [], pt = (a: number, q: number): Vec3 => [e * (x + 0.061), y + q * Math.sin(a), e * -q * Math.cos(a)];
    for (let i = 0; i < 12; i++) {
      const a = ((48 + i * 22) * Math.PI) / 180, b = ((48 + (i + 1) * 22) * Math.PI) / 180;
      c.push(pt(a, 0.142), pt(b, 0.142), pt(b, 0.167), pt(a, 0.142), pt(b, 0.167), pt(a, 0.167));
    }
    m.facets(p.discText, c, [e, 0, 0]);
    word(m, p.discText, e, x + 0.062, "S", 0.055, y - 0.095, 0.17, { weight: 0.15, width: 0.6 });
    word(m, p.discText, e, x + 0.063, "F", -0.008, y - 0.035, 0.155, { weight: 0.16, width: 0.52 });
    word(m, p.discText, e, x + 0.064, "N", -0.082, y - 0.07, 0.125, { weight: 0.18, width: 0.72 });
  });
  m.scope("number plate", () => {
    const at: Place = (z, v, d) => [e * (x + d), v, z];
    surfacePanel(m, "alu", at, [e, 0, 0], roundRect(-0.307, 0.307, 2.498, 2.688, 0.012, 1), -0.05, 0.075);
    surfacePanel(m, p.plate, at, [e, 0, 0], rect(-0.222, 2.522, 0.222, 2.664), 0.07, 0.081);
    word(m, p.plateText, e, x + 0.084, p.number, 0, 2.547, 0.092, { weight: 0.17 });
  });
  if (p.shield) capitole(m, e);
}

/** The CAPITOLE shield: a notched ribbon hung round the medallion, its letters on an arc. */
function capitole(m: MeshBuilder, e: number): void {
  const ring = (k: number): Array<[Pt, Pt]> => {
    // the upper and the lower edge from the notch inwards, k inside the outline
    const top: Pt[] = [], low: Pt[] = [];
    const lower: ReadonlyArray<readonly [number, number]> = [[0, 1.59], [0.06, 1.59], [0.085, 1.645], [0.14, 1.655], [0.18, 1.71], [0.57, 1.885]];
    const zs = [0, 0.06, 0.085, 0.14, 0.18, 0.22, 0.27, 0.35, 0.45, 0.52];
    const R = MEDAL.r + 0.045 + k;
    for (const z of zs) {
      const arcY = z < R ? MEDAL.y - Math.sqrt(R * R - z * z) : 9;
      top.push([z, Math.min(2.13 - k, arcY)]);
      low.push([z, table(lower, z) + (z < 0.18 ? Math.max(0, k * (z > 0.05 ? 1.6 : 3.2)) : k * 1.15)]);
    }
    return zs.map((_, i): [Pt, Pt] => [low[i]!, top[i]!]);
  };
  const field = (mat: string, k: number, d: number): void => {
    const r = ring(k), f = (p: Pt): Vec3 => [FACE + d - (FACE - LOWER.at(LOWER.ofZ(p[0]), 0)[1]), p[1], p[0]];
    for (const s of [-1, 1]) {
      const q: Q = { m, e, s };
      for (let i = 1; i < r.length; i++) quad(q, mat, f(r[i - 1]![0]), f(r[i - 1]![1]), f(r[i]![1]), f(r[i]![0]));
      // the swallow-tailed end
      const a = r[r.length - 1]!, mid = 2.0;
      const tipT: Pt = [0.575 - k * 1.6, 2.13 - k], tipB: Pt = [0.57 - k * 1.6, 1.885 + k * 1.2], n: Pt = [0.525 - k * 0.6, mid];
      const pts: Vec3[] = [f(a[0]), f(n), f(tipB), f(a[0]), f(a[1]), f(n), f(a[1]), f(tipT), f(n)];
      m.facets(mat, pts.map((p) => put(q, p)), [e, 0, 0]);
    }
  };
  m.scope("Capitole shield", () => {
    field("alu", 0, 0.012);
    field("body", 0.03, 0.018);
    const style: LetterStyle = { weight: 0.15, width: 0.62 }, h = 0.168, R = 0.7, cy = 1.76 + R;
    const text = "CAPITOLE";
    let w = 0;
    const gap = 0.043;
    for (const ch of text) w += wordWidth(ch, h, style) + gap;
    let l = (w - gap) / 2;
    for (const ch of text) {
      const cw = wordWidth(ch, h, style), a = -(l - cw / 2) / (R - h / 2);
      l -= cw + gap;
      const tris = letters(ch, -cw / 2, -h / 2, h, false, style).map(([u, v]): Vec3 => {
        // u to the reader's right, turned about the arc's middle
        const x = u * Math.cos(a) - v * Math.sin(a), y = u * Math.sin(a) + v * Math.cos(a);
        const right = (R - h / 2) * Math.sin(a) + x, up = cy - (R - h / 2) * Math.cos(a) + y;
        return [e * (LOWER.at(LOWER.ofZ(Math.abs(right)), 0)[1] + 0.022), up, -e * right];
      });
      m.facets("whiteLetter", tris, [e, 0, 0]);
    }
  });
}

// --- the headlights ------------------------------------------------------------------------------

/** The fairing by the face's plan points from the lamp to its tip: its foot, how far it stands out. */
const FAIRING: ReadonlyArray<readonly [number, number, number]> = [[7, 1.755, 0.09], [8, 1.825, 0.088], [9, 1.89, 0.078], [10, 1.94, 0.06], [11, 1.975, 0.042], [12, 1.992, 0.026], [13, 2.0, 0.012]];

function headlight(q: Q, p: Bb9200Paint): void {
  const n = 7, top = LAMP.y + LAMP.r;
  const rim = (i: number, r: number, x: number): Vec3 => { const a = (-90 + (180 / n) * i) * (Math.PI / 180); return [x, LAMP.y + r * Math.sin(a), LAMP.z + r * Math.cos(a)]; };
  q.m.scope("headlight", () => {
    q.m.scope("fairing", () => {
      const st: Vec3[][] = [[]];
      for (let i = 0; i <= n; i++) st[0]!.push(rim(i, LAMP.r, LAMP.x - 0.012));
      for (const [k, foot, d] of FAIRING) {
        const l: Vec3[] = [];
        for (let i = 0; i <= n; i++) {
          // a full, rounded section, steeper at its top
          const a = (-90 + (180 / n) * i) * (Math.PI / 180), y = (foot + top) / 2 + ((top - foot) / 2) * Math.sin(a), t = LOWER.at(LOWER.u[k]!, i === 0 || i === n ? -0.004 : d * Math.pow(Math.cos(a), 0.6));
          l.push([t[1], y, t[0]]);
        }
        st.push(l);
      }
      sheet(q, "alu", st);
      // its inner half stands out of the face
      for (let i = 0; i < n; i++) {
        const f = (j: number, x: number): Vec3 => { const a = rim(j, LAMP.r, x); return [x, a[1], 2 * LAMP.z - a[2]]; };
        quad(q, "alu", f(i, 7.52), f(i + 1, 7.52), f(i + 1, LAMP.x - 0.012), f(i, LAMP.x - 0.012));
      }
    });
    // a dark ring between the housing and the lens's chrome rim
    const ring = (r: number, k = 16): Ring => ngon(k, r, 0, q.s * LAMP.z, LAMP.y), x = LAMP.x;
    q.m.scope("rim", () => {
      q.m.sweep("alu", "x", ring(LAMP.r), q.e * (x - 0.012), ring(LAMP.r - 0.02), q.e * x);
      surfaceDecal(q.m, "groove", (u, v, d) => [q.e * (x + d), v, u], [q.e, 0, 0], [ring(0.15)], 0.004);
      q.m.sweep("chrome", "x", ring(0.128), q.e * (x - 0.004), ring(0.112), q.e * (x + 0.026));
    });
    q.m.scope("lens", () => q.m.sweep("lampHead", "x", ring(0.092, 12), q.e * x, ring(0.07, 12), q.e * (x + 0.036)));
  });
  // the tail lamps: in a housing under the headlight, or the small red ones on the Capitole's beam
  q.m.scope("tail lamp", () => {
    const y = p.markers ? 1.617 : 1.4, z = p.markers ? 0.889 : 1.27, x0 = p.markers ? 7.55 : 7.52, x1 = p.markers ? 7.7 : 7.585, r = p.markers ? 0.078 : 0.045;
    q.m.sweep(p.markers ? "body" : "beam", "x", ngon(10, r, 0, q.s * z, y), q.e * x0, ngon(10, r, 0, q.s * z, y), q.e * x1);
    if (p.markers) surfaceDecal(q.m, "chrome", (u, v, d) => [q.e * (x1 + d), v, u], [q.e, 0, 0], [ngon(10, r * 0.95, 0, q.s * z, y)], 0.004);
    q.m.sweep("lampRed", "x", ngon(10, r * 0.72, 0, q.s * z, y), q.e * x1, ngon(10, r * 0.55, 0, q.s * z, y), q.e * (x1 + 0.02));
  });
  if (p.markers) q.m.scope("reflector", () => {
    block(q.m, "body", ...pair(q.e, 7.66, 7.73), 1.69, 1.8, ...side(q.s, 0.735, 0.775));
    block(q.m, "plateRed", ...pair(q.e, 7.69, 7.745), 1.71, 1.785, ...side(q.s, 0.69, 0.745));
  });
}

/** The Capitole's band ahead of the straight side, under the fairing to the headlight, its foot rounded up. */
export function bandFront(m: MeshBuilder, mat: string, e: number, s: number): void {
  const q: Q = { m, e, s }, a = LOWER.ofZ(LAMP.z + 0.03), b = LOWER.ofX(6.97), y = 1.705;
  lay(q, mat, LOWER, rect(a, y, b, 2.0), 0.004);
  const o: Ring = [[b, 1.615]], r = 0.09;
  for (let i = 0; i <= 4; i++) { const t = (i * Math.PI) / 8; o.push([b - r + r * Math.cos(t), y - r + r * Math.sin(t)]); }
  o.reverse();
  // the corner's fillet: a fan between the round and the step
  for (let i = 1; i < o.length - 1; i++) lay(q, mat, LOWER, [o[i - 1]!, o[i]!, [b, y]], 0.004);
}

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

// --- the beam ------------------------------------------------------------------------------------

function ledge(q: Q, mat: string, beam: number): void {
  const y0 = LEDGE - 0.012, y1 = LEDGE + 0.018, edge = beam + 0.055, o = 0.02, tail = 7.2;
  // its outer edge: along the face's middle where that stands out, straight on to the corner, back along the side
  const st: Array<[Pt, Pt]> = [];
  for (const [z, x] of LOW) {
    if (x < tail) continue;
    st.push([[z, x], z < 1.17 ? [z * (z > 1 ? 1.05 : 1), Math.max(x + 0.035, edge)] : [W + o, z < 1.26 ? edge : Math.min(edge, x + 0.02)]]);
  }
  const P = (p: Pt, y: number): Vec3 => [p[1], y, p[0]];
  for (let i = 1; i < st.length; i++) {
    const [a, b] = [st[i - 1]!, st[i]!];
    quad(q, mat, P(a[1], y1), P(a[0], y1), P(b[0], y1), P(b[1], y1));
    // underneath as far in as the beam, which stands behind the middle of the face
    const u = (p: Pt): Pt => [p[0], Math.min(p[1], beam - 0.02)];
    quad(q, mat, P(u(a[0]), y0), P(a[1], y0), P(b[1], y0), P(u(b[0]), y0));
    quad(q, mat, P(a[1], y0), P(a[1], y1), P(b[1], y1), P(b[1], y0));
  }
  const l = st[st.length - 1]!;
  quad(q, mat, P(l[1], y0), P(l[1], y1), P(l[0], y1), P(l[0], y0));
}

/** The Capitole's beam: grey plates either side of the coupling's opening, the curved apron under the ledge, the skirt. */
function capitoleBeam(q: Q, x: number): void {
  const top = LEDGE - 0.012, OPEN = 0.33, head = 1.36, back = 7.25;
  q.m.scope("beam", () => {
    quad(q, "beam", [x, Y0 - 0.04, OPEN], [x, top, OPEN], [x, top, W - 0.001], [x, Y0 - 0.04, W - 0.001]);
    // the plate's edge under the body, and the opening's walls
    quad(q, "beam", [x, Y0 - 0.04, W - 0.001], [x, Y0, W - 0.001], [x - 0.06, Y0, W - 0.001], [x - 0.06, Y0 - 0.04, W - 0.001]);
    quad(q, "beam", [back, Y0, OPEN], [back, head, OPEN], [x, head, OPEN], [x, Y0, OPEN]);
    quad(q, "underframe", [back, Y0, 0], [back, head, 0], [back, head, OPEN], [back, Y0, OPEN]);
    quad(q, "underframe", [x, Y0 + 0.002, 0], [back, Y0 + 0.002, 0], [back, Y0 + 0.002, OPEN], [x, Y0 + 0.002, OPEN]);
    quad(q, "beam", [x, Y0 - 0.04, OPEN], [x, Y0 - 0.04, W - 0.001], [x - 0.06, Y0 - 0.04, W - 0.001], [x - 0.06, Y0 - 0.04, OPEN]);
    quad(q, "underframe", [back, head, 0], [7.64, head, 0], [7.64, head, OPEN], [back, head, OPEN]);
    // the apron: from the ledge over the bulging middle back into the plate
    const f = (z: number): number => LOWER.at(LOWER.ofZ(z), 0)[1] - 0.008;
    const low = (z: number): Vec3 => (z <= OPEN + 1e-6 ? [7.64, head, z] : [x + 0.001, top - 1.15 * (f(z) - x), z]);
    const zs = [0, 0.2, OPEN];
    sheet(q, "beam", zs.map((z): Vec3[] => [low(z), [f(z), top, z]]));
    sheet(q, "beam", [OPEN + 1e-5, 0.4, 0.6, 0.8, 0.95, 1.07, 1.12].map((z): Vec3[] => [low(z), [f(z) - 0.03, top - 0.045, z], [f(z), top, z]]));
    quad(q, "beam", [x, top - 1.15 * (f(OPEN) - x), OPEN], [x, top, OPEN], [f(OPEN), top, OPEN], [f(OPEN) - 0.03, top - 0.045, OPEN]);
    for (const y of [1.02, 1.1, 1.18, 1.26, 1.34, 1.42]) quad(q, "steel", [x + 0.006, y - 0.013, W - 0.057], [x + 0.006, y + 0.013, W - 0.057], [x + 0.006, y + 0.013, W - 0.031], [x + 0.006, y - 0.013, W - 0.031]);
  });
  q.m.scope("skirt", () => {
    const sec: readonly Pt[] = [[0.98, 0.68], [1.24, 0.7], [1.37, 0.765], [1.435, 0.86], [W, Y0 + 0.004]], fx = x - 0.05;
    const st: Vec3[][] = [];
    for (const [px, f] of [[fx, 0], [6.8, 0], [6.62, 0.2], [6.47, 0.6], [6.36, 1]] as const) st.push(sec.map(([z, y]): Vec3 => [px, y + f * (Y0 - y), z]));
    sheet(q, "body", st);
    // its front behind the buffers, its floor and its lining over the wheel
    for (let i = 1; i < sec.length; i++) quad(q, "body", [fx, sec[i - 1]![1], sec[i - 1]![0]], [fx, Y0, sec[i - 1]![0]], [fx, Y0, sec[i]![0]], [fx, sec[i]![1], sec[i]![0]]);
    quad(q, "body", [fx, 0.68, 0], [fx, Y0, 0], [fx, Y0, 0.98], [fx, 0.68, 0.98]);
    quad(q, "underframe", [fx, 0.68, 0], [fx, 0.68, 0.98], [6.95, 0.68, 0.98], [6.95, 0.68, 0]);
    quad(q, "underframe", [6.95, 0.68, 0], [6.95, 0.68, 0.98], [6.95, Y0, 0.98], [6.95, Y0, 0]);
    for (let i = 1; i < st.length; i++) { const a = st[i - 1]![0]!, b = st[i]![0]!; quad(q, "underframe", [b[0], b[1], 0.98], [b[0], Y0, 0.98], [a[0], Y0, 0.98], a); }
  });
}

/** 9218's beam: a flat plate over the whole width, its foot under the side cut to a slant. */
function plateBeam(q: Q, x: number): void {
  const top = LEDGE - 0.012, foot = 0.915;
  q.m.scope("beam", () => {
    quad(q, "body", [x, foot, 0], [x, top, 0], [x, top, W], [x, foot, W]);
    quad(q, "body", [x, foot, W], [x, Y0, W], [x - 0.13, Y0, W], [x - 0.13, foot, W]);
    quad(q, "body", [x - 0.13, foot, W], [x - 0.13, Y0, W], [x - 0.33, Y0, W], [x - 0.33, Y0, W]);
    quad(q, "underframe", [x, foot, 0], [x, foot, W], [x - 0.13, foot, W], [x - 0.13, foot, 0]);
    quad(q, "underframe", [x - 0.13, foot, 0], [x - 0.13, foot, W], [x - 0.33, Y0, W], [x - 0.33, Y0, 0]);
    // the edge of the bolted plate, its handle and its bolts
    quad(q, "boxPaint", [x - 0.012, foot + 0.01, W + 0.003], [x - 0.012, top, W + 0.003], [x - 0.03, top, W + 0.003], [x - 0.03, foot + 0.01, W + 0.003]);
    q.m.rod("body", put(q, [x + 0.012, 1.24, 1.32]), put(q, [x + 0.012, 1.05, 1.14]), 0.016, 5);
    for (const [y, z] of [[1.38, 0.5], [1.3, 0.62], [1.38, 0.2], [1.02, 1.36], [1.02, 1.25]] as const) surfaceDecal(q.m, "boxPaint", (u, v, d) => [q.e * (x + d), v, u], [q.e, 0, 0], [ngon(6, 0.024, 0, q.s * z, y)], 0.006);
  });
}

function buffer(q: Q, beam: number, mat: string): void {
  const y = 1.07, z = q.s * 0.875, ring = (r: number, n = 10): Ring => ngon(n, r, 0, z, y);
  q.m.scope("buffer", () => {
    q.m.sweep(mat, "x", ring(0.17), q.e * (beam - 0.01), ring(0.17), q.e * (beam + 0.03));
    q.m.sweep(mat, "x", ring(0.135), q.e * (beam + 0.03), ring(0.125), q.e * 7.93);
    q.m.sweep("steel", "x", ring(0.098), q.e * 7.93, ring(0.098), q.e * 8.05);
    // a wide plate, square inside and round outside
    const o: Array<[number, number]> = [], h = 0.185, zi = 0.625, zo = 1.215, ro = 0.175, ri = 0.05;
    for (const [cz, cy, r, a0] of [[zo - ro, y - h + ro, ro, -90], [zo - ro, y + h - ro, ro, 0], [zi + ri, y + h - ri, ri, 90], [zi + ri, y - h + ri, ri, 180]] as const)
      for (let i = 0; i <= (r > 0.1 ? 4 : 1); i++) { const a = ((a0 + (90 * i) / (r > 0.1 ? 4 : 1)) * Math.PI) / 180; o.push([q.s * (cz + r * Math.cos(a)), cy + r * Math.sin(a)]); }
    const face = q.s > 0 ? o : o.reverse(), mz = q.s * 0.92;
    q.m.scope("plate", () => {
      q.m.sweep(mat, "x", face, q.e * 8.05, face.map(([a, b]): [number, number] => [mz + (a - mz) * 0.96, y + (b - y) * 0.94]), q.e * (HALF - 0.004));
      surfaceDecal(q.m, "worn", (u, v, d) => [q.e * (HALF - 0.004 + d), v, u], [q.e, 0, 0], [ngon(12, 0.13, 0, mz, y)], 0.004);
    });
  });
}

function coupling(m: MeshBuilder, e: number, beam: number, mat: string, arch: boolean): void {
  const tube = (pts: ReadonlyArray<readonly [number, number, number]>, r: number, mt: string): void => {
    for (let i = 1; i < pts.length; i++) {
      // each length runs a little into the next, so the bends close
      const a = pts[i - 1]!, b = pts[i]!, k = (0.35 * r) / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const at = (t: number): Vec3 => [e * (a[0] + t * (b[0] - a[0])), a[1] + t * (b[1] - a[1]), e * (a[2] + t * (b[2] - a[2]))];
      m.rod(mt, at(-k), at(1 + k), r, 5, i === pts.length - 1);
    }
  };
  m.scope("coupling", () => {
    block(m, "steel", ...pair(e, 7.25, beam + 0.1), 0.98, 1.16, -0.1, 0.1);
    block(m, "steel", ...pair(e, beam + 0.09, 7.93), 1.02, 1.12, -0.045, 0.045);
    block(m, "steel", ...pair(e, 7.89, 7.95), 1.08, 1.2, -0.035, 0.035);
    for (const z of [-0.075, 0.075]) m.rod("steel", [e * 7.86, 1.06, z], [e * 7.9, 0.74, z * 0.9], 0.02, 6);
    m.rod("steel", [e * 7.9, 0.74, -0.11], [e * 7.9, 0.74, 0.11], 0.03, 6);
    for (const z of [-0.05, 0.05]) m.rod("steel", [e * 7.9, 0.74, z], [e * 7.86, 0.5, z], 0.016, 6);
    m.rod("steel", [e * 7.86, 0.5, -0.075], [e * 7.86, 0.5, 0.075], 0.022, 6);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      // out of the beam's opening on the Capitole, in an arch from a cock on the plate on the green engines
      if (arch) tube([[beam - 0.02, 1.2, s * 0.6], [beam + 0.09, 1.26, s * 0.59], [beam + 0.11, 1.39, s * 0.5], [beam + 0.13, 1.4, s * 0.36], [beam + 0.16, 1.28, s * 0.26], [beam + 0.17, 1.05, s * 0.21], [beam + 0.1, 0.72, s * 0.2]], 0.03, "hose");
      else tube([[beam - 0.25, 1.28, s * 0.2], [beam + 0.09, 1.34, s * 0.23], [beam + 0.16, 1.27, s * 0.32], [beam + 0.2, 1.12, s * 0.36], [beam + 0.17, 0.92, s * 0.32], [beam + 0.1, 0.76, s * 0.26]], 0.032, "hose");
    }
    // the heating cable hanging in a loop beside the right-hand buffer
    const loop: Array<[number, number, number]> = [[beam + 0.02, 0.92, -0.62], [beam + 0.12, 0.86, -0.66]];
    for (let i = 0; i <= 6; i++) { const a = ((200 + (80 / 3) * i) * Math.PI) / 180; loop.push([beam + 0.14, 0.62 + 0.27 * Math.sin(a), -0.93 + 0.27 * Math.cos(a) * -1]); }
    loop.push([beam + 0.1, 0.98, -1.22], [beam + 0.02, 1.2, -1.24]);
    tube(loop.map(([a, b, z]) => [a, b, z] as const), 0.022, "hose");
    block(m, mat, ...pair(e, beam - 0.02, beam + 0.05), 1.16, 1.3, ...side(-e, 1.19, 1.29));
  });
}

// --- all of it -----------------------------------------------------------------------------------

/** The lamp brackets (green) or the horns (Capitole) on the roof's front. */
function domeFittings(q: Q, horns: boolean): void {
  if (horns) {
    const z = q.s * 0.47;
    q.m.sweep("roofPaint", "x", ngon(8, 0.045, 0, z, 3.6), q.e * 7.35, ngon(8, 0.055, 0, z, 3.55), q.e * 7.66);
    q.m.sweep("roofPaint", "x", ngon(8, 0.055, 0, z, 3.55), q.e * 7.66, ngon(8, 0.085, 0, z, 3.55), q.e * 7.74);
    surfaceDecal(q.m, "groove", (u, v, d) => [q.e * (7.74 + d), v, u], [q.e, 0, 0], [ngon(8, 0.07, 0, z, 3.55)], 0.004);
    return;
  }
  const z = 0.45, x = 7.56;
  block(q.m, "wiper", ...pair(q.e, x - 0.02, x + 0.05), 3.5, 3.63, ...side(q.s, z - 0.05, z + 0.03));
  const pts: Vec3[] = [];
  for (let i = 0; i <= 6; i++) { const a = (i * Math.PI) / 3; pts.push([q.e * (x + 0.03 + 0.05 * Math.sin(a)), 3.645, q.s * (z + 0.1 * Math.cos(a))]); }
  for (let i = 1; i < pts.length; i++) q.m.rod("wiper", pts[i - 1]!, pts[i]!, 0.011, 3, false);
}

export const BEAM = { capitole: 7.55, plate: 7.7 };

export function bb9200Body(m: MeshBuilder, p: Bb9200Paint): void {
  const beam = p.skirt ? BEAM.capitole : BEAM.plate, mat = p.beam;
  m.scope("shell", () => quarters(m, (q) => shell(q, beam)));
  m.scope("cab ends", () => {
    quarters(m, (q) => {
      m.scope("sill moulding", () => sillTrim(q));
      m.scope("windows", () => windows(q, p));
      m.scope("moustache", () => moustache(q));
      headlight(q, p);
      m.scope("ledge", () => ledge(q, p.ledge, beam));
      if (p.skirt) capitoleBeam(q, beam);
      else plateBeam(q, beam);
      buffer(q, beam, mat);
      m.scope("roof front", () => domeFittings(q, p.skirt));
    });
    ends(m, (e) => {
      medallion(m, e, p);
      m.scope("wipers", () => wipers(m, e));
      coupling(m, e, beam, mat, p.markers);
      if (p.markers) m.scope("lamp bracket", () => {
        block(m, "body", ...pair(e, 7.7, 7.9), 1.725, 1.75, -0.27, 0.27);
        for (const z of [-0.255, 0.255]) block(m, "body", ...pair(e, 7.7, 7.87), 1.63, 1.726, z - 0.014, z + 0.014);
      });
    });
  });
}
