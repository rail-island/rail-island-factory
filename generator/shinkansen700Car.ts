// The Shinkansen 700's and the 923's cars behind the nose (shinkansen700Nose.ts): doors, windows and
// signs, the grey skirts cut open over the bogies with their louvres, the bogies, the roof's covers and
// cable heads, the shields and the streamlined cover round the pantograph. Places measured with the
// cameras fitted to C54, C55, T4 and T5 and, on the intermediate cars, by their windows a seat row
// (1.04 m) apart (assets/shinkansen-700/SOURCES.md). Body d runs from the coach body's front end: the
// end car's JOIN behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { BODY, COVER_Y, HEM, JOIN, sidePod } from "./shinkansen700Nose.ts";

type At = (d: number) => number;

/** The roof's arc, k eighths of a quarter turn up from the shoulder: [y, half width]. */
export const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The side by height: the skirt from its edge to its top, the body over it, the roof's first facets. */
export const SIDE: readonly Pt[] = [HEM[2]!, HEM[1]!, HEM[0]!, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], arcAt(1), arcAt(2), arcAt(3), arcAt(4), arcAt(5)];

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  const [a, b] = [facing(Math.max(0, i - 1)), facing(Math.min(SIDE.length - 2, i))], k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds; `inward` seen from inside the skirt. */
export function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, inward = false): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!];
    let p: Pt[] = [...poly];
    for (const [lim, up] of [[y0, 1], [y1, -1]] as const) {
      const q: Pt[] = [];
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length]!, [f, g] = [(a[1] - lim) * up, (b[1] - lim) * up];
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      });
      p = q;
    }
    if (p.length < 3) continue;
    const [ny, nz] = facing(i), [n0, n1] = [foldAt(i), foldAt(i + 1)];
    const at = ([d, y]: Pt): Vec3 => {
      const k = (y - y0) / (y1 - y0);
      return [X(d), y + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, inward ? [0, -ny, -s * nz] : [0, ny, s * nz]);
  }
}
export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
export const zAt = (y: number): number => edgeAt(SIDE, y);
const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;

// ---------------------------------------------------------------------------
// layout (body d)

/** A span by its middle and width; on the end car measured from the tip. */
export const span = (c: number, w: number, from = 0): Pt => [r4(c - w / 2 - from), r4(c + w / 2 - from)];
export const row = (first: number, pitch: number, n: number, from = 0): Pt[] => Array.from({ length: n }, (_, i) => span(first + i * pitch, 0.68, from));
export const DOOR_Y: Pt = [1.317, 3.235];
export const WINDOW_Y: Pt = [2.075, 2.667];
/** One car: its doors, its windows on the two sides (+Z, -Z), its signs and skirt. */
export interface Car700 {
  doors: readonly Pt[]; right: readonly Pt[]; left: readonly Pt[];
  /** The car number's sign (middle d) and what it says; destination displays and small upper windows (spans). */
  sign: readonly [number, string]; displays: readonly Pt[]; panels: readonly Pt[];
  /** The skirts' louvres (spans) and plain hatches (middles). */
  louvres: readonly Pt[]; hatches: readonly number[];
}
/** The white trains' and the 923's differing measures: the passenger door's window, the handrails' heights, the crew door's paint. */
export interface Kind700 { doctor: boolean; end: Car700; rear: Car700; middle: Car700; handrail: Pt }

export const pairs = (a: number, b: number): Pt[] => { const m = (a + b) / 2; return [[r4(a), r4(m - 0.05)], [r4(m + 0.05), r4(b)]]; };
const same = (w: readonly Pt[]): { right: readonly Pt[]; left: readonly Pt[] } => ({ right: w, left: w });
const FRONT_DOOR = span(8.67, 0.77, JOIN);
const END_LOUVRES = [...pairs(9.92 - JOIN, 11.87 - JOIN), ...pairs(18.62 - JOIN, 20.44 - JOIN)];
/** Car 16 (724-54, set C55): fifteen windows, the rear door at the car's end. */
const CAR_724: Car700 = { doors: [FRONT_DOOR, span(26.38, 0.76, JOIN)], ...same(row(10.27, 1.04, 15, JOIN)), sign: [9.31 - JOIN, "16"], displays: [], panels: [span(10.32, 0.3, JOIN), span(24.86, 0.3, JOIN)], louvres: END_LOUVRES, hatches: [9.55 - JOIN, 13.3 - JOIN, 15.4 - JOIN, 17.6 - JOIN] };
/** Car 1 (723-53, set C54): thirteen windows, the rear door ahead of a blank bay. */
const CAR_723: Car700 = { doors: [FRONT_DOOR, span(23.95, 0.76, JOIN)], ...same(row(10.27, 1.04, 13, JOIN)), sign: [9.31 - JOIN, "1"], displays: [], panels: [span(10.32, 0.3, JOIN), span(22.8, 0.3, JOIN)], louvres: END_LOUVRES, hatches: [9.55 - JOIN, 13.3 - JOIN, 15.4 - JOIN, 17.6 - JOIN] };
/** An ordinary car (725-654, 726-254 of C55): a door hard by each end, twenty windows a seat row apart. */
const CAR_725: Car700 = { doors: [span(1.0, 0.76), span(23.5, 0.76)], ...same(row(2.37, 1.04, 20)), sign: [1.68, "14"], displays: [[3.45, 4.15]], panels: [span(2.55, 0.32), span(22.1, 0.3)], louvres: [...pairs(6.75, 8.65), ...pairs(10.85, 11.95), ...pairs(15.6, 17.65)], hatches: [6.35, 9.7, 13.2, 14.7] };
/** The 923's car 1: a wide equipment door at the rear, four windows on its right side, seven on its left. */
const CAR_923_1: Car700 = { doors: [FRONT_DOOR, span(25.79, 1.07, JOIN)], right: row(10.27, 4.15, 4, JOIN), left: row(10.27, 1.945, 7, JOIN), sign: [9.42 - JOIN, "1"], displays: [], panels: [], louvres: pairs(15.0 - JOIN, 16.1 - JOIN), hatches: [10.75 - JOIN, 14.4 - JOIN, 17.9 - JOIN] };
/** Its car 2, the pantograph car: one wide door, seven windows on one side, four on the other. */
const CAR_923_2: Car700 = { doors: [span(1.25, 1.07)], right: row(3.55, 3.12, 7), left: [3.75, 7.3, 17.0, 22.3].map((d) => span(d, 0.68)), sign: [2.15, "2"], displays: [], panels: [], louvres: [...pairs(7.4, 8.5), ...pairs(15.6, 17.2)], hatches: [6.3, 10.2, 13.0, 14.8] };

export const KIND_700: Kind700 = { doctor: false, end: CAR_724, rear: CAR_723, middle: CAR_725, handrail: [1.45, 2.575] };
export const KIND_923: Kind700 = { doctor: true, end: CAR_923_1, rear: CAR_923_1, middle: CAR_923_2, handrail: [1.6, 2.62] };
/** The kit's layout of a car: its windows in two rows, one on each side. */
export const layoutOf = (c: Car700): SeriesLayout => ({ doors: c.doors.map((d): readonly [number, number, number] => [d[0], d[1], -1]), windows: c.right, rows: [c.right, c.left], rowSides: [1, -1] });

// ---------------------------------------------------------------------------
// skirts

/** The opening over a bogie each way from its centre, at the skirt's top and at its foot. */
const OPEN_TOP = 2.17, OPEN_FOOT = 2.4;
const FOOT = HEM[2]![0], TOP = HEM[0]![0];
export const zIn = (y: number): number => edgeAt([HEM[2]!, HEM[1]!, HEM[0]!], y);

/** A closed length of skirt between two ends, [d at its top, d at its foot]. */
export function skirt(m: MeshBuilder, X: At, front: Pt, back: Pt): void {
  const e = Math.sign(X(0) - X(1));
  const dAt = (p: Pt, y: number): number => p[1] + ((p[0] - p[1]) * (y - FOOT)) / (TOP - FOOT);
  for (const s of [1, -1]) paint(m, X, s, "cover", [[front[1], FOOT], [back[1], FOOT], [back[0], TOP], [front[0], TOP]], 0);
  const z = HEM[2]![1];
  m.facets("under", [[X(front[1]), FOOT, z], [X(back[1]), FOOT, z], [X(back[1]), FOOT, -z], [X(front[1]), FOOT, z], [X(back[1]), FOOT, -z], [X(front[1]), FOOT, -z]], [0, -1, 0]);
  for (const [p, w] of [[front, 1], [back, -1]] as const) for (let k = 0; k < 2; k++) {
    const [a, b] = [HEM[k]!, HEM[k + 1]!], q = (h: Pt, s: number): Vec3 => [X(dAt(p, h[0])), h[0], s * h[1]];
    m.facets("under", [q(a, 1), q(a, -1), q(b, -1), q(a, 1), q(b, -1), q(b, 1)], [w * e, 0, 0]);
  }
}

/** The skirts along a car: closed between the bogies, the end car's covers running back over its leading one. */
function skirts(m: MeshBuilder, X: At, length: number, bogies: readonly number[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.035, LEAD = 0.7;
  m.scope("skirts", () => {
    let from: Pt = [0, 0];
    if (bogies[0]! < 0) {
      // the cover behind the nose hangs over the leading bogie's rear wheels, then comes down to the skirt's foot
      for (const s of [1, -1]) {
        paint(m, X, s, "cover", rect(0, LEAD, COVER_Y, TOP), 0);
        for (const [y0, y1] of [[COVER_Y, HEM[1]![0]], [HEM[1]![0], 0.9]] as Pt[]) {
          const [z0, z1] = [y0 === COVER_Y ? zIn(y0) : zIn(y0) - T, zIn(y1) - T];
          m.facets("under", [[X(0), y0, s * z0], [X(LEAD), y0, s * z0], [X(LEAD), y1, s * z1], [X(0), y0, s * z0], [X(LEAD), y1, s * z1], [X(0), y1, s * z1]], [0, 0, -s]);
        }
      }
      const [zt, zm, zf] = [zIn(TOP), HEM[1]![1], zIn(COVER_Y)], w = (y0: number, a: number, y1: number, b: number): void => m.facets("under", [[X(LEAD), y0, a], [X(LEAD), y0, -a], [X(LEAD), y1, -b], [X(LEAD), y0, a], [X(LEAD), y1, -b], [X(LEAD), y1, b]], [e, 0, 0]);
      w(TOP, zt, HEM[1]![0], zm);
      w(HEM[1]![0], zm, COVER_Y, zf);
      // the slanting piece under the cover's level
      const [d1, z] = [LEAD + 0.3, HEM[2]![1]];
      for (const s of [1, -1]) paint(m, X, s, "cover", [[LEAD, COVER_Y], [d1, FOOT], [d1, TOP], [LEAD, TOP]], 0);
      m.facets("under", [[X(LEAD), COVER_Y, zf], [X(LEAD), COVER_Y, -zf], [X(d1), FOOT, -z], [X(LEAD), COVER_Y, zf], [X(d1), FOOT, -z], [X(d1), FOOT, z]], [e * 0.4, -1, 0]);
      from = [d1, d1];
    }
    for (const c of bogies.filter((d) => d > 0)) {
      skirt(m, X, from, [c - OPEN_TOP, c - OPEN_FOOT]);
      from = [c + OPEN_TOP, c + OPEN_TOP - 0.02];
      // the short valances left hanging over the bogie
      for (const [a, b] of [[-2.14, -1.78], [-1.14, 0.74], [1.73, 2.15]] as Pt[]) for (const s of [1, -1]) {
        paint(m, X, s, "cover", rect(c + a, c + b, 0.76, TOP), 0);
        const [z0, z1] = [zIn(0.76), zIn(TOP)], [p, q] = [X(c + a), X(c + b)];
        m.facets("under", [[p, 0.76, s * z0], [q, 0.76, s * z0], [q, TOP, s * (z1 - 0.05)], [p, 0.76, s * z0], [q, TOP, s * (z1 - 0.05)], [p, TOP, s * (z1 - 0.05)]], [0, -0.3, -s]);
      }
    }
    skirt(m, X, from, [length, length]);
  });
}

/** Horizontal slats over a dark opening between two places. */
export function louvre(m: MeshBuilder, X: At, s: number, [a, b]: Pt): void {
  paint(m, X, s, "louvreFrame", rect(a, b, 0.415, 0.84), 0.003);
  const n = 7, h = (0.815 - 0.44) / n;
  for (let i = 0; i < n; i++) paint(m, X, s, "louvre", rect(a + 0.03, b - 0.03, 0.44 + i * h, 0.44 + (i + 0.62) * h), 0.006);
}

function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, bogies: readonly number[], car: Car700): void {
  const open = (d: number): boolean => bogies.some((c) => d > c - OPEN_FOOT - 0.05 && d < c + OPEN_TOP + 0.05);
  // the shadow line under the body's edge
  paint(m, X, s, "slot", rect(0, length, 0.905, 0.922), 0.003);
  for (const p of car.louvres) louvre(m, X, s, p);
  const busy = (d: number): boolean => car.louvres.some(([a, b]) => d > a - 0.08 && d < b + 0.08);
  for (let d = 1.25; d < length - 0.3; d += 1.33) if (!open(d) && !busy(d)) paint(m, X, s, "panelSeam", rect(d, d + 0.012, FOOT, 0.9), 0.003);
  for (let d = 0.35; d < length - 0.1; d += 1.33) if (!open(d)) for (const y of [0.872, 0.345]) if (y > 0.4 || d > 1.1) paint(m, X, s, "bolt", rect(d - 0.011, d + 0.011, y - 0.011, y + 0.011), 0.0045);
  for (const d of car.hatches) {
    for (const q of [rect(d - 0.13, d + 0.13, 0.47, 0.48), rect(d - 0.13, d + 0.13, 0.75, 0.76), rect(d - 0.13, d - 0.12, 0.48, 0.75), rect(d + 0.12, d + 0.13, 0.48, 0.75)]) paint(m, X, s, "panelSeam", q, 0.006);
    paint(m, X, s, "slot", rect(d - 0.04, d + 0.04, 0.5, 0.53), 0.006);
  }
}

// ---------------------------------------------------------------------------
// the sides' fittings

/** A line of lettering, its left end (as read) at d. */
export function text(m: MeshBuilder, X: At, s: number, mat: string, what: string, d: number, y: number, h: number, w: number, stroke: number): void {
  const e = Math.sign(X(0) - X(1)), t = strokeText(what, 0, y, h, w, w * 0.32, false, stroke);
  m.facets(mat, t.map(([u, v]): Vec3 => [X(d - e * s * u), v, s * (zAt(v) + 0.007)]), [0, 0, s]);
}

/** The narrow crew door behind the nose: its joint with a slanting front corner, its window, the lock, a handrail let in on each side, the gutter curving over both doors. */
function crewDoor(m: MeshBuilder, X: At, s: number, kind: Kind700): void {
  const D = (d: number): number => d - JOIN, [a, b, y0, y1] = [D(7.5), D(8.02), 1.405, 3.07], w = 0.013;
  const seam = (q: Pt[]): void => paint(m, X, s, "doorSeam", q, 0.004);
  seam(rect(a, b, y0, y0 + w));
  seam(rect(b - w, b, y0 + w, y1 - w));
  seam(rect(a, a + w, y0 + w, 2.9));
  seam([[a, 2.9], [a + w, 2.9], [a + 0.055, 3.005], [a + 0.045, 3.014]]);
  seam([[a + 0.045, 3.014], [a + 0.055, 3.005], [a + 0.18, y1 - w], [a + 0.18, y1]]);
  seam(rect(a + 0.18, b, y1 - w, y1));
  paint(m, X, s, "slot", rect(a + 0.02, b, 1.355, 1.385), 0.004);
  // the window: a rounded frame and the glass in it
  const [c, d, g0, g1] = [D(7.63), D(7.945), 2.29, 2.885];
  const round = (o: number, r: number): Pt[] => ([[d - r, g1 - r, 0], [c + r, g1 - r, 1], [c + r, g0 + r, 2], [d - r, g0 + r, 3]] as const).flatMap(([cx, cy, q]) => [0, 1, 2].map((k): Pt => { const t = (q + k / 2) * (Math.PI / 2); return [cx + (r + o) * Math.cos(t), cy + (r + o) * Math.sin(t)]; }));
  paint(m, X, s, "paneRim", round(0.022, 0.1), 0.004);
  paint(m, X, s, "s700Glass", round(0, 0.1), 0.007);
  paint(m, X, s, "lock", rect(D(7.84), D(7.93), 2.05, 2.17), 0.005);
  for (const x of [D(7.39), D(8.145)]) {
    paint(m, X, s, "rail", rect(x - 0.035, x + 0.035, kind.handrail[0] - 0.03, kind.handrail[1] + 0.03), 0.004);
    paint(m, X, s, "slot", rect(x - 0.016, x + 0.016, ...kind.handrail), 0.007);
  }
  const over: Pt[] = [[7.41, 3.105], [7.55, 3.18], [7.75, 3.24], [8.0, 3.28], [8.3, 3.305], [9.12, 3.32]];
  for (let i = 0; i + 1 < over.length; i++) { const [p, q] = [over[i]!, over[i + 1]!]; paint(m, X, s, "doorSeam", [[D(p[0]), p[1]], [D(q[0]), q[1]], [D(q[0]), q[1] + 0.016], [D(p[0]), p[1] + 0.016]], 0.005); }
}

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, length: number, kind: Kind700, car: Car700, bogies: readonly number[], number: string): void {
  const [y0, y1] = DOOR_Y;
  if (end) m.scope("crew door", () => crewDoor(m, X, s, kind));
  m.scope("door frames", () => car.doors.forEach(([a, b], i) => {
    // the rounded frame pressed round the leaf, its step, the gutter over it (the front door's is the crew door's)
    // (over the kit's rubber frame and dark step, which stand 19 and 26 mm out)
    const w = 0.03, high = 2.95, f = 0.022;
    for (const [p, q] of [[a - 0.004, a + f], [b - f, b + 0.004]] as Pt[]) {
      paint(m, X, s, "doorSeam", rect(p, q, high, y1 + 0.004), 0.034);
      paint(m, X, s, "doorSeam", rect(p, q, y0, high), 0.0175);
    }
    paint(m, X, s, "doorSeam", rect(a + f, b - f, y1 - 0.012, y1 + 0.004), 0.034);
    paint(m, X, s, "frame", rect(a + f, b - f, y1 - 0.075, y1 - 0.012), 0.034);
    paint(m, X, s, "doorSeam", rect(a + f, b - f, y0, y0 + f), 0.0205);
    paint(m, X, s, "frame", rect(a - 0.004, b + 0.004, y0 - 0.05, y0), 0.0252);
    paint(m, X, s, "rail", rect(a - 0.004, b + 0.004, y0 - 0.095, y0 - 0.05), 0.0279);
    for (const [p, q] of [[a - w - 0.004, a - 0.004], [b + 0.004, b + w + 0.004]] as Pt[]) paint(m, X, s, "frame", rect(p, q, y0 - 0.02, y1 - 0.06), 0.012);
    if (!(end && i === 0)) paint(m, X, s, "doorSeam", rect(a - 0.1, b + 0.1, 3.335, 3.35), 0.006);
  }));
  m.scope("signs", () => {
    for (const [a, b] of car.displays) {
      paint(m, X, s, "slot", rect(a, b, 2.965, 3.165), 0.005);
      paint(m, X, s, "displayRed", rect(s > 0 ? a + (b - a) * 0.55 : a + 0.02, s > 0 ? b - 0.02 : a + (b - a) * 0.45, 2.985, 3.145), 0.009);
      paint(m, X, s, "display", rect(s > 0 ? a + 0.02 : a + (b - a) * 0.45, s > 0 ? a + (b - a) * 0.55 : b - 0.02, 2.985, 3.145), 0.009);
    }
    for (const [a, b] of car.panels) {
      paint(m, X, s, "paneRim", rect(a, b, 2.985, 3.165), 0.005);
      paint(m, X, s, "display", rect(a + 0.02, b - 0.02, 3.005, 3.145), 0.009);
    }
    const [d, n] = car.sign, h = 0.09, e = Math.sign(X(0) - X(1));
    paint(m, X, s, "blueSign", rect(d - 0.085, d + 0.085, 2.975, 3.165), 0.004);
    const half = n.length === 1 ? 0.026 : 0.061;
    text(m, X, s, "sign", n, d + e * s * half, 3.026, h, 0.052, 0.014);
  });
  if (end) m.scope("operator's mark", () => text(m, X, s, kind.doctor ? "lettering" : "jrMark", "JR", (s > 0 ? 11.02 : 9.94) - JOIN, 1.385, 0.1, 0.075, 0.021));
  if (end) m.scope("set mark", () => text(m, X, s, "lettering", number, (s > 0 ? 8.86 : 8.65) - JOIN, 0.965, 0.062, 0.05, 0.011));
  m.scope("skirt marks", () => skirtMarks(m, X, s, length, bogies, car));
}

// ---------------------------------------------------------------------------
// roof and joints

/** A low cover on the roof: its foot sunk in the crown, sloping sides and ends; `ends` the slopes' lengths at the front and the rear. */
export function cover(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, hw: number, y: number, ends: Pt, topHw: number): void {
  const at = (d: number, yy: number, z: number): Vec3 => [X(d), yy, z], e = Math.sign(X(0) - X(1)), crown = (z: number): number => BODY.S + (BODY.C - BODY.S) * (1 - (z / (BODY.W * BODY.lean)) ** BODY.roofPower) ** (1 / BODY.roofPower) - 0.03;
  const f = [at(d0, crown(hw), -hw), at(d0, crown(hw), hw), at(d1, crown(hw), hw), at(d1, crown(hw), -hw)] as const, t = [at(d0 + ends[0], y, -topHw), at(d0 + ends[0], y, topHw), at(d1 - ends[1], y, topHw), at(d1 - ends[1], y, -topHw)] as const;
  const q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  q(t[0], t[1], t[2], t[3], [0, 1, 0]);
  q(f[1], f[2], t[2], t[1], [0, 0.5, 1]);
  q(f[0], f[3], t[3], t[0], [0, 0.5, -1]);
  q(f[0], f[1], t[1], t[0], [e, 0.5, 0]);
  q(f[3], f[2], t[2], t[3], [-e, 0.5, 0]);
}

function roof(m: MeshBuilder, X: At, end: boolean, length: number, kind: Kind700): void {
  const C = BODY.C, D = (d: number): number => d - JOIN;
  if (end) {
    m.scope("roof covers", () => {
      for (const [a, b] of [[15.1, 17.75], [19.2, 21.3]] as Pt[]) cover(m, X, "roofG", D(a), D(b), 0.62, C + 0.1, [0.35, 0.35], 0.5);
    });
    // the raked aerial fin near the car's end
    m.scope("aerial", () => {
      const at = (d: number, y: number, z: number): Vec3 => [X(D(d)), y, z], foot = C - 0.03, y = C + 0.29, o = kind.doctor ? -0.45 : 0;
      const f: Pt[] = [[25.95 + o, 0], [26.2 + o, 0.045], [26.66 + o, 0]], t: Pt[] = [[26.38 + o, 0], [26.5 + o, 0.02], [26.92 + o, 0]];
      for (const s of [1, -1]) for (let i = 0; i < 2; i++) {
        const [a, b, c, d] = [f[i]!, f[i + 1]!, t[i + 1]!, t[i]!];
        m.facets("fin", [at(a[0], foot, s * a[1]), at(b[0], foot, s * b[1]), at(c[0], y, s * c[1]), at(a[0], foot, s * a[1]), at(c[0], y, s * c[1]), at(d[0], y, s * d[1])], [0, 0, s]);
        m.facets("fin", [at(t[0]![0], y, 0), at(t[1]![0], y, s * t[1]![1]), at(t[2]![0], y, 0)].slice(0, i ? 0 : 3), [0, 1, 0]);
      }
    });
  } else {
    // the cable's covers rising to the joints, the cable heads in them, and its duct along the roof
    m.scope("cable covers", () => {
      const mat = kind.doctor ? "roofG" : "cableCover";
      cover(m, X, mat, 0.1, 2.9, 0.42, C + 0.3, [0.16, 2.1], 0.3);
      cover(m, X, mat, length - 2.0, length - 0.1, 0.42, C + 0.3, [1.4, 0.16], 0.3);
      for (const [d, k] of [[0.18, -1], [length - 0.18, 1]] as Pt[]) for (let i = 0; i < 3; i++) m.rod("insulator", [X(d + k * i * 0.075), C + 0.15, 0], [X(d + k * (i * 0.075 + 0.04)), C + 0.15, 0], 0.12, 10);
      for (const z of kind.doctor ? [0.6, -0.6] : [0.0]) block(m, mat, Math.min(X(2.85), X(length - 1.95)), Math.max(X(2.85), X(length - 1.95)), C - 0.09, C + 0.05, z - 0.06, z + 0.06);
    });
  }
  if (end) m.scope("nose joint", () => {
    // a flange behind the joint, where the nose's facets meet the car's
    const e = Math.sign(X(0) - X(1)), crown = 3.575, ring: Pt[] = SIDE.slice(2, 6).map((p): Pt => [p[0], p[1]]), tris: Vec3[] = [];
    for (let k = 1; k <= 8; k++) { const a = arcAt(k); ring.push([BODY.S + ((a[0] - BODY.S) * (crown - BODY.S)) / (BODY.C - BODY.S), a[1]]); }
    for (const s of [1, -1]) for (let i = 0; i + 1 < ring.length; i++) {
      const [[a0, z0], [a1, z1]] = [ring[i]!, ring[i + 1]!], o = 1.8;
      const at = (y: number, z: number, q: number): Vec3 => [X(0.004), o + (y - o) * q, s * z * q];
      const [a, b, c, d] = [at(a0, z0, 1.0004), at(a1, z1, 1.0004), at(a1, z1, 0.96), at(a0, z0, 0.96)];
      tris.push(a, b, c, a, c, d);
    }
    m.facets("body", tris, [e, 0, 0]);
  });
}

/** Everything round the pantograph (x its centre): the two tall side shields and the streamlined covers fore and aft (725-654, 923-3002). */
export const PANTOGRAPH_SEAT = 0.16;
export function pantographCovers(m: MeshBuilder, x: number, C: number, kind: Kind700): void {
  // foot and top half lengths, how far the top stands behind the middle, its height
  const [foot, top, Y1] = kind.doctor ? [4.8, 2.1, 4.47] : [2.75, 1.65, 4.5];
  const Y0 = C - 0.32, zf = 1.31, zt = 1.2, T = 0.09;
  m.scope("shields", () => {
    for (const s of [1, -1]) {
      const at = (dx: number, y: number, z: number): Vec3 => [x + dx, y, s * z], q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("shield", [a, b, c, a, c, d], n);
      const [a, b, c, d] = [at(-foot, Y0, zf), at(foot, Y0, zf), at(top, Y1, zt), at(-top, Y1, zt)], [f, g, h, i] = [at(-foot + 0.1, Y0, zf - T), at(foot - 0.1, Y0, zf - T), at(top, Y1, zt - T), at(-top, Y1, zt - T)];
      q(a, b, c, d, [0, 0, s]);
      q(f, g, h, i, [0, 0, -s]);
      q(d, c, h, i, [0, 1, 0]);
      q(a, d, i, f, [-1, 0.6, 0]);
      q(b, c, h, g, [1, 0.6, 0]);
      for (const dx of kind.doctor ? [-0.9, 0.9] : [0.95]) m.facets("slot", [at(dx - 0.035, 3.72, zf - 0.02), at(dx + 0.035, 3.72, zf - 0.02), at(dx + 0.035, 3.92, zf - 0.05), at(dx - 0.035, 3.72, zf - 0.02), at(dx + 0.035, 3.92, zf - 0.05), at(dx - 0.035, 3.92, zf - 0.05)].map((p): Vec3 => [p[0], p[1], p[2] + s * 0.02]), [0, 0, s]);
    }
  });
  const X = (d: number): number => x - d, mat = kind.doctor ? "shield" : "panCover";
  m.scope("streamlined cover", () => {
    // the seat under the arms, the long rounded cover ahead of them, a short one behind
    cover(m, X, mat, -1.62, 1.62, 0.8, C + PANTOGRAPH_SEAT, [0.1, 0.1], 0.72);
    cover(m, X, mat, -6.6, -1.7, 0.86, C + 0.62, [3.0, 0.5], 0.5);
    cover(m, X, mat, 1.7, 3.9, 0.86, C + 0.5, [0.35, 1.6], 0.5);
  });
}

/** The car's half of the joints at its inner ends: the coupler's dark gap, the yaw damper between the cars low on each side, the hood over the joint's edge. */
function joints(m: MeshBuilder, X: At, end: boolean, length: number): void {
  m.scope("joints", () => {
    for (const [d, w] of [[0, -1], [length, 1]] as Pt[]) {
      if (end && w < 0) continue;
      const [a, b] = [X(d - w * 0.004), X(d + w * 0.245)], [x0, x1] = [Math.min(a, b), Math.max(a, b)];
      block(m, "under", x0, x1, 0.35, 0.82, -1.0, 1.0);
      for (const s of [1, -1]) {
        m.rod("damperTube", [X(d - w * 0.5), 0.83, s * 1.545], [X(d + w * 0.245), 0.83, s * 1.545], 0.055, 8);
        block(m, "damperBox", Math.min(X(d - w * 0.62), X(d - w * 0.42)), Math.max(X(d - w * 0.62), X(d - w * 0.42)), 0.72, 0.9, ...side(s, 1.46, 1.61));
        // the hood's edge down the body's corner
        paint(m, X, s, "hood", rect(Math.min(d - w * 0.02, d - w * 0.13), Math.max(d - w * 0.02, d - w * 0.13), 0.96, 3.2), 0.003);
        const ys = [0.96, ...SIDE.map((p) => p[0]).filter((y) => y > 0.97 && y < 3.19), 3.2], x = X(d - w * 0.02);
        for (let i = 0; i + 1 < ys.length; i++) {
          const [y0, y1] = [ys[i]!, ys[i + 1]!], [z0, z1] = [zAt(y0), zAt(y1)];
          m.facets("hood", [[x, y0, s * z0], [x, y1, s * z1], [x, y1, s * (z1 + 0.003)], [x, y0, s * z0], [x, y1, s * (z1 + 0.003)], [x, y0, s * (z0 + 0.003)]], [Math.sign(b - a), 0, 0]);
        }
      }
    }
  });
}

/** Everything a body carries besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }, kind: Kind700, mark: string): void {
  const own = car.end ? (car.rearEndCar === true ? kind.rear : kind.end) : kind.middle;
  skirts(m, X, car.length, car.trucks);
  for (const d of car.trucks) if (d > 0) sidePod(m, d, (dd, y, s, proud) => [X(dd), y, s * (edgeAt([[0.8, zIn(0.8)], [0.93, BODY.W * BODY.wa], [BODY.Y, BODY.W]], y) + proud)]);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length, kind, own, car.trucks, mark));
  joints(m, X, car.end, car.length);
  m.scope("roof", () => roof(m, X, car.end, car.length, kind));
}

// ---------------------------------------------------------------------------
// the bogie (923-3004 side on, 143 px/m): a long low plate carrying the wheels' guards outside them, a box
// and two coil springs over each axle, a yaw damper each way from the bracket in the middle

export const BOGIE = { half: 1.25, r: 0.43 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(10, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "wheel", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.86));
      extrude(m, "brakeDisc", "z", ngon(8, 0.3, 0, x, ay), side(s, 0.2, 0.28));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const ring = (pts: readonly Pt[]): Ring => pts.map(([dx, y]): [number, number] => [xc + dx, y]);
      // the low plate between the ends' rounded guards
      extrude(m, "bogieFrame", "z", ring([[-1.98, 0.17], [1.98, 0.17], [2.02, 0.21], [2.02, 0.3], [1.6, 0.37], [-1.6, 0.37], [-2.02, 0.3], [-2.02, 0.21]]), side(s, 1.17, 1.21));
      for (const e of [-1, 1]) {
        const x = xc + e * half;
        extrude(m, "axleBox", "z", ring([[e * 1.73 - 0.11, 0.3], [e * 1.73 + 0.11, 0.3], [e * 1.73 + 0.13, 0.55], [e * 1.73 + 0.07, 0.66], [e * 1.73 - 0.07, 0.66], [e * 1.73 - 0.13, 0.55]]), side(s, 1.05, 1.165));
        m.rod("bogieFrame", [x, ay, s * 1.02], [x, ay, s * 1.255], 0.15, 8);
        m.rod("steel", [x, ay, s * 1.25], [x, ay, s * 1.28], 0.085, 6);
        block(m, "axleBox", x - 0.2, x + 0.2, 0.2, 0.32, ...side(s, 1.2, 1.25));
        m.rod("steel", [x, 0.255, s * 1.24], [x, 0.255, s * 1.275], 0.045, 6);
        block(m, "axleBox", x - 0.1, x + 0.1, 0.52, 0.72, ...side(s, 1.04, 1.2));
        m.scope("primary suspension", () => {
          for (const dx of [-0.235, 0.235]) {
            block(m, "axleBox", x + dx - 0.1, x + dx + 0.1, 0.3, 0.42, ...side(s, 1.02, 1.17));
            m.rod("rubberSpring", [x + dx, 0.41, s * 1.1], [x + dx, 0.77, s * 1.1], 0.062, 6);
            for (let k = 0; k < 2; k++) m.rod("spring", [x + dx, 0.46 + k * 0.14, s * 1.1], [x + dx, 0.54 + k * 0.14, s * 1.1], 0.095, 6);
          }
        });
        m.scope("yaw damper", () => {
          m.rod("damper", [xc + e * 0.12, 0.5, s * 1.27], [xc + e * 0.34, 0.5, s * 1.27], 0.05, 6);
          m.rod("bandYellow", [xc + e * 0.34, 0.5, s * 1.27], [xc + e * 0.39, 0.5, s * 1.27], 0.062, 6);
          m.rod("damper", [xc + e * 0.39, 0.5, s * 1.27], [xc + e * 0.72, 0.5, s * 1.27], 0.06, 6);
          block(m, "axleBox", xc + e * 0.77 - 0.06, xc + e * 0.77 + 0.06, 0.38, 0.72, ...side(s, 1.14, 1.32));
        });
        block(m, "bogieFrame", x - e * 0.6 - 0.06, x - e * 0.6 + 0.06, 0.42, 0.6, ...side(s, 0.68, 0.9)); // the brake's caliper
      }
      block(m, "bogieFrame", xc - 1.45, xc + 1.45, 0.52, 0.72, ...side(s, 0.92, 1.03));
      block(m, "axleBox", xc - 0.13, xc + 0.13, 0.4, 0.7, ...side(s, 1.05, 1.33));
      block(m, "axleBox", xc - 0.05, xc + 0.05, 0.19, 0.4, ...side(s, 1.21, 1.26));
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, 0.45, 0.65, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.cap("spring", ngon(12, 0.27, 0, xc, s * 0.74), 0.64, false);
      m.prism("spring", ngon(12, 0.27, 0, xc, s * 0.74), 0.64, 0.735);
      m.loft("rubberSpring", ngon(12, 0.25, 0, xc, s * 0.74), 0.73, ngon(12, 0.29, 0, xc, s * 0.74), 0.915, false);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.22, 0, xc + e * (half - 0.48), 0.48);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.26, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
