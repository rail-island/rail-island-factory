// The Shinkansen E6's cars behind the nose (shinkansenE6Nose.ts): the skirts, cut higher over the bogies,
// their bolted seam, slatted intakes and vents, the doors' joints, steps and handrails, displays, the
// silver along the roof's edge and the grey line under the windows, numbers, the Komachi emblem and the
// pantograph's housing on cars 2 and 6. Places measured with the cameras fitted to E621-1, E611-1 and Z8 and
// along E625-1 by its window pitch (assets/shinkansen-e6/SOURCES.md). Body d runs from the coach body's
// front end, the end car's JOIN behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { BODY, CROWN, HEM, JOIN, SILVER } from "./shinkansenE6Nose.ts";

type At = (d: number) => number;

/** The roof's arc, k eighths of a quarter turn up from the shoulder: [y, half width]. */
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2); return [BODY.S + (BODY.C - BODY.S) * Math.sin(a), BODY.W * BODY.lean * Math.max(0, Math.cos(a))]; };
/** The side by height: the skirt from its edge to its seam, the body over it, the roof's first facets. */
const SIDE: readonly Pt[] = [HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], arcAt(1), arcAt(2), arcAt(3), arcAt(4), arcAt(5)];

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  const [a, b] = [facing(Math.max(0, i - 1)), facing(Math.min(SIDE.length - 2, i))], k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds; `inward` seen from inside the skirt. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, inward = false): void {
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
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const zAt = (y: number): number => edgeAt(SIDE, y);
/** Loose painted triangles [d, y]. */
function decal(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map(([d, y]): Vec3 => [X(d), y, s * (zAt(y) + proud)]), [0, 0, s]);
}
/** A number or name on both sides, reading right on each, centred at d. */
function text(m: MeshBuilder, X: At, s: number, mat: string, t: string, d: number, y: number, h: number): void {
  const w = h * 0.6, gap = h * 0.22, half = strokeWidth(t, w, gap) / 2;
  decal(m, X, s, mat, strokeText(t, -half, y, h, w, gap, false, h * 0.13).map(([u, v]): Pt => [d - s * u, v]), 0.005);
}

// ---------------------------------------------------------------------------
// layout (body d)

const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;
const tip = (a: number, b: number): Pt => [r4(a - JOIN), r4(b - JOIN)];
export const DOOR_Y: Pt = [1.37, 3.06];
export const WINDOW_Y: Pt = [2.12, 2.58];
/** Windows `w` wide by the first one's centre and the pitch. */
const row = (first: number, pitch: number, n: number, w: number, from: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [r4(first + i * pitch - w / 2 - from), r4(first + i * pitch + w / 2 - from)]);
export interface CarLayout { doors: readonly Pt[]; windows: readonly Pt[]; displays: readonly Pt[]; /** A window closed by a panel. */ blank?: Pt }
const CREW = tip(11.86, 12.55), REAR_DOOR = tip(21.1, 21.9);
/** The end car E621: the crew door behind the nose, eight windows, the passenger door by its rear end. */
export const END_CAR: CarLayout = { doors: [CREW, REAR_DOOR], windows: row(13.695, 0.947, 8, 0.57, JOIN), displays: [tip(19.93, 20.6)] };
/** A production set's (E621-8): its eighth window a blank panel. */
export const END_CAR_Z8: CarLayout = { doors: END_CAR.doors, windows: END_CAR.windows.slice(0, 7), displays: END_CAR.displays, blank: tip(20.1, 20.52) };
/** The Green Car at the other end (E611): six windows, farther apart. */
export const REAR_END_CAR: CarLayout = { doors: END_CAR.doors, windows: row(14.415, 1.114, 6, 0.57, JOIN), displays: END_CAR.displays };
/** An intermediate car: the blank toilet end, fifteen windows a seat row apart, one door by the other end. */
export const MIDDLE_CAR: CarLayout = { doors: [[17.67, 18.47]], windows: row(3.15, 0.975, 15, 0.57, 0), displays: [[16.44, 17.16]] };
/** The slatted intakes and the louvred vents in the skirts. */
const END_SLATS: readonly Pt[] = [tip(13.45, 14.2), tip(14.6, 15.45), tip(15.9, 17.2), tip(17.7, 18.4)];
const END_VENTS: readonly Pt[] = [tip(12.45, 12.9), tip(13.05, 13.4), tip(15.5, 15.85)];
const MIDDLE_SLATS: readonly Pt[] = [[5.3, 6.35], [6.95, 7.9], [8.0, 8.95], [9.6, 10.6], [11.2, 12.3], [12.4, 13.4]];
const MIDDLE_VENTS: readonly Pt[] = [[6.45, 6.85], [9.05, 9.5], [10.7, 11.1]];

/** Where the skirts are cut up over the bogies: from the end car's rear bogie to its inner end, at both ends of an intermediate car. */
const REAR_CUT = r4(18.74 - JOIN);
const MIDDLE_CUT: Pt = [4.66, 15.29];
export const BOGIES = { rear: r4(20.5 - JOIN), middle: [2.9, 17.05] as const } as const;

// ---------------------------------------------------------------------------
// skirts

/** The skirts along a car: deep between the bogies, cut up over them, the dark boxes round the bogies behind them, the floor between, the ends. */
function skirts(m: MeshBuilder, X: At, end: boolean, length: number): void {
  const e = Math.sign(X(0) - X(1)), T = 0.04, foot = HEM[3]![0], cut = HEM[2]![0], z = HEM[3]![1], top = 0.9;
  const low: Pt = end ? [0, REAR_CUT] : MIDDLE_CUT, open: Pt[] = end ? [[REAR_CUT, length]] : [[0, MIDDLE_CUT[0]], [MIDDLE_CUT[1], length]];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  /** A wall across the car at d through the outline's points [y, half width], facing w along the car. */
  const wall = (d: number, w: number, ring: readonly Pt[]): void => {
    for (let k = 0; k + 1 < ring.length; k++) { const [p, q] = [ring[k]!, ring[k + 1]!]; quad("under", [X(d), p[0], p[1]], [X(d), p[0], -p[1]], [X(d), q[0], -q[1]], [X(d), q[0], q[1]], [w * e, 0, 0]); }
  };
  const inner: Pt[] = [[top, zAt(top) - T], [HEM[1]![0], HEM[1]![1] - T], [cut, HEM[2]![1] - T]];
  m.scope("skirts", () => {
    for (const s of [1, -1]) {
      paint(m, X, s, "skirtG", rect(low[0], low[1], foot, HEM[0]![0]), 0);
      for (const [a, b] of open) paint(m, X, s, "skirtG", rect(a, b, cut, HEM[0]![0]), 0);
    }
    quad("under", [X(low[0]), foot, z], [X(low[1]), foot, z], [X(low[1]), foot, -z], [X(low[0]), foot, -z], [0, -1, 0]);
    for (const [a, b] of open) {
      quad("under", [X(a), top, zAt(top) - T], [X(b), top, zAt(top) - T], [X(b), top, -zAt(top) + T], [X(a), top, -zAt(top) + T], [0, -1, 0]);
      for (const s of [1, -1]) {
        for (let k = 0; k < 2; k++) { const [p, q] = [inner[k]!, inner[k + 1]!]; quad("under", [X(a), p[0], s * p[1]], [X(b), p[0], s * p[1]], [X(b), q[0], s * q[1]], [X(a), q[0], s * q[1]], [0, 0, -s]); }
        const [o, i] = [HEM[2]![1], HEM[2]![1] - T];
        quad("skirtG", [X(a), cut, s * o], [X(b), cut, s * o], [X(b), cut, s * i], [X(a), cut, s * i], [0, -1, 0]);
      }
      // the box's end toward the car's middle, down to the deep skirt's foot; the other end closes the body
      for (const [d, w] of [[a, -1], [b, 1]] as const) {
        if (d < 1e-6 || d > length - 1e-6) wall(d, d < 1e-6 ? 1 : -1, [HEM[0]!, HEM[1]!, HEM[2]!]);
        else { wall(d, w, inner); wall(d, w, [HEM[2]!, HEM[3]!]); }
      }
      if (a < 1e-6 || b > length - 1e-6) { const w = a < 1e-6 ? -1 : 1; wall(w < 0 ? a + T : b - T, w, inner); }
    }
    if (end) wall(0, 1, HEM);
  });
}

/** The skirts' bolted seam, the panels' joints, the slatted intakes and the vents. */
function skirtMarks(m: MeshBuilder, X: At, s: number, end: boolean, length: number): void {
  const deep = (d: number): boolean => (end ? d < REAR_CUT : d > MIDDLE_CUT[0] && d < MIDDLE_CUT[1]);
  paint(m, X, s, "panelSeam", rect(0, length, 0.925, 0.939), 0.003);
  for (const d of end ? [13.0, 14.4, 15.68, 17.45, 18.68, 20.3, 21.9].map((q) => q - JOIN) : [1.6, 3.1, 4.6, 6.4, 9.0, 10.65, 13.6, 15.35, 16.9, 18.4]) paint(m, X, s, "panelSeam", rect(d - 0.007, d + 0.007, deep(d) ? 0.28 : 0.48, 0.925), 0.003);
  const n = Math.round(length / 0.95);
  for (let i = 0; i < n; i++) { const d = (i + 0.5) * (length / n); paint(m, X, s, "bolt", rect(d - 0.011, d + 0.011, 0.882, 0.904), 0.003); }
  // a grey-brown mesh behind close level slats
  for (const [a, b] of end ? END_SLATS : MIDDLE_SLATS) {
    paint(m, X, s, "mesh", rect(a, b, 0.42, 0.86), 0.003);
    for (let k = 1; k < 6; k++) paint(m, X, s, "slat", rect(a, b, 0.42 + k * 0.0733 - 0.008, 0.42 + k * 0.0733 + 0.008), 0.006);
  }
  for (const [a, b] of end ? END_VENTS : MIDDLE_VENTS) for (let k = 0; k < 6; k++) paint(m, X, s, "vent", rect(a, b, 0.5 + k * 0.05, 0.522 + k * 0.05), 0.004);
}

// ---------------------------------------------------------------------------
// the sides' fittings

/** The white and the silver on the roof's first facets: the edges as facet places (1 = one facet up from the shoulder), the end car's crown still rising. */
function silver(m: MeshBuilder, X: At, s: number, end: boolean, length: number): void {
  const crown = (d: number): number => (end ? edgeAt(CROWN.map(([a, y]): Pt => [a, y]), d) : BODY.C), full = CROWN[CROWN.length - 1]![0];
  const rise = (k: number): number => Math.sin((k / BODY.arc) * (Math.PI / 2)), wide = (k: number): number => BODY.W * BODY.lean * Math.cos((k / BODY.arc) * (Math.PI / 2));
  /** The place of height y on the arc at d. */
  const place = (y: number, d: number): number => { const v = (y - BODY.S) / (crown(d) - BODY.S); let k = 0; while (k < 6 && rise(k + 1) < v) k++; return k + (v - rise(k)) / (rise(k + 1) - rise(k)); };
  const edge = (i: 0 | 1, d: number): number => { const t = end ? Math.min(1, d / full) : 1; return SILVER.join[i] + (SILVER.body[i] - SILVER.join[i]) * t; };
  const proud = end ? 0.013 : 0.007;
  const at = (q: number, k: number, d: number, o = proud): Vec3 => {
    const h = crown(d) - BODY.S, t = q - k;
    /** Facet j's normal [y, z]; at the fold under it the offset that keeps the paint on both facets joined. */
    const n = (j: number): Pt => { const [a, b] = [h * (rise(j + 1) - rise(j)), wide(j) - wide(j + 1)], l = Math.hypot(a, b); return [b / l, a / l]; };
    const fold = (j: number): Pt => { const [a, b] = [n(Math.max(0, j - 1)), n(j)], v = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / v, (a[1] + b[1]) / v]; };
    const [f, g] = [fold(k), fold(k + 1)], [y0, z0, y1, z1] = [BODY.S + h * rise(k), wide(k), BODY.S + h * rise(k + 1), wide(k + 1)];
    return [X(d), y0 + (y1 - y0) * t + (f[0] + (g[0] - f[0]) * t) * o, s * (z0 + (z1 - z0) * t + (f[1] + (g[1] - f[1]) * t) * o)];
  };
  const ds = end ? [...Array.from({ length: 5 }, (_, i) => i), length] : [0, length];
  // from just under the shoulder, so that no red shows below the white
  paint(m, X, s, "white", rect(0, length, BODY.S - 0.015, BODY.S + 0.004), end ? 0.0135 : 0.0075);
  for (let i = 0; i + 1 < ds.length; i++) {
    const [a, b] = [ds[i]!, ds[i + 1]!], cuts = [[0, 0], [place(edge(0, a), a), place(edge(0, b), b)], [place(edge(1, a), a), place(edge(1, b), b)]];
    for (const [j, mat] of [[0, "white"], [1, "silver"]] as const) for (let k = 0; k < 4; k++) {
      const [p, q] = [cuts[j]!, cuts[j + 1]!], c = (v: number): number => Math.max(k, Math.min(k + 1, v));
      const [p0, p1, q0, q1] = [c(p[0]!), c(p[1]!), c(q[0]!), c(q[1]!)], tris: Vec3[] = [];
      if (q0 - p0 > 1e-4) tris.push(at(p0, k, a), at(p1, k, b), at(q0, k, a));
      if (q1 - p1 > 1e-4) tris.push(at(p1, k, b), at(q1, k, b), at(q0, k, a));
      if (tris.length) m.facets(mat, tris, [0, 0.4, s]);
      // the paint's own front edge at the nose's joint, so that no red shows under it
      if (end && i === 0 && q0 - p0 > 1e-4) { const [u, v, w, x] = [at(p0, k, a), at(q0, k, a), at(q0, k, a, -0.002), at(p0, k, a, -0.002)]; m.facets(mat, [u, v, w, u, w, x], [Math.sign(X(0) - X(1)), 0, 0]); }
    }
  }
}

/** A strip between two lines of the same number of points, as triangles. */
const ribbon = (p: readonly Pt[], q: readonly Pt[]): Pt[] => p.slice(1).flatMap((b, i): Pt[] => [p[i]!, b, q[i + 1]!, p[i]!, q[i + 1]!, q[i]!]);
/** The Komachi emblem on cars 2 and 6 (photo-e6-z8.jpg through its camera): a thin grey loop, the red wings under it, the lettering in it. */
function emblem(m: MeshBuilder, X: At, s: number): void {
  decal(m, X, s, "emblemGrey", ribbon([[0.65, 2.34], [0.67, 2.49], [0.85, 2.66], [1.17, 2.82], [1.52, 2.91], [1.94, 2.975], [2.21, 2.99], [2.48, 2.95], [2.62, 2.86], [2.65, 2.75], [2.55, 2.63]], [[0.66, 2.34], [0.7, 2.48], [0.89, 2.645], [1.2, 2.795], [1.55, 2.885], [1.94, 2.945], [2.19, 2.955], [2.41, 2.91], [2.54, 2.84], [2.585, 2.74], [2.51, 2.63]]), 0.005);
  decal(m, X, s, "emblem", [
    ...ribbon([[0.84, 2.5], [0.99, 2.55], [1.22, 2.57], [1.63, 2.56], [2.04, 2.57], [2.52, 2.62]], [[0.84, 2.49], [0.99, 2.54], [1.22, 2.555], [1.57, 2.535], [2.04, 2.49], [2.42, 2.5]]),
    ...ribbon([[1.45, 2.46], [1.86, 2.4], [2.27, 2.41]], [[1.45, 2.455], [1.84, 2.36], [2.17, 2.34]]),
    ...ribbon([[1.3, 2.37], [1.62, 2.28], [1.88, 2.275]], [[1.3, 2.365], [1.59, 2.255], [1.8, 2.23]]),
    ...ribbon([[0.68, 2.11], [0.98, 2.215], [1.24, 2.255], [1.44, 2.215]], [[0.68, 2.1], [0.98, 2.185], [1.24, 2.22], [1.44, 2.205]]),
  ], 0.005);
  text(m, X, s, "emblemGrey", "E6 SERIES", 1.75, 2.66, 0.085);
}
export interface CarMarks { number: string; rearNumber: string; layout: CarLayout; emblem?: boolean }

function sideFittings(m: MeshBuilder, X: At, s: number, car: { end: boolean; rear: boolean; length: number }, own: CarLayout, k: CarMarks): void {
  const { end, length } = car, [y0, y1] = DOOR_Y;
  m.scope("silver", () => silver(m, X, s, end, length));
  m.scope("door frames", () => own.doors.forEach(([a, b], i) => {
    const crew = end && i === 0, w = 0.018, high = BODY.S - 0.02, mid = (a + b) / 2;
    // the leaf's hairline joint over the kit's rubber frame, the dark step under it
    for (const [p, q] of [[a - 0.004, a + w], [b - w, b + 0.004]] as Pt[]) {
      paint(m, X, s, "panelSeam", rect(p, q, high, y1 + 0.004), 0.034);
      paint(m, X, s, "panelSeam", rect(p, q, y0, high), 0.0175);
    }
    paint(m, X, s, "panelSeam", rect(a + w, b - w, y1 - w, y1 + 0.004), 0.034);
    paint(m, X, s, "panelSeam", rect(a + w, b - w, y0, y0 + w), 0.0205);
    if (crew) paint(m, X, s, "step", rect(mid - 0.285, mid + 0.285, 1.05, 1.34), 0.006);
    else paint(m, X, s, "step", rect(a - 0.12, b + 0.12, 1.06, 1.34), 0.006);
    // the crew's tall handrail recesses on both sides of their door
    if (crew) for (const d of [a - 0.14, b + 0.06]) paint(m, X, s, "slot", rect(d - 0.019, d + 0.019, 1.57, 2.61), 0.006);
  }));
  m.scope("displays", () => {
    for (const [a, b] of own.displays) {
      paint(m, X, s, "slot", rect(a, b, 2.87, 3.0), 0.01);
      paint(m, X, s, "slot", rect(a, b, 3.0, 3.06), 0.012);
      paint(m, X, s, "display", rect(a + 0.03, b - 0.03, 2.9, 3.0), 0.014);
    }
  });
  const blank = own.blank;
  if (blank) m.scope("blank window", () => {
    const [a, b] = blank, [u, v] = WINDOW_Y, w = 0.012;
    for (const q of [rect(a, b, u, u + w), rect(a, b, v - w, v), rect(a, a + w, u + w, v - w), rect(b - w, b, u + w, v - w)]) paint(m, X, s, "panelSeam", q, 0.004);
  });
  // the grey line under the windows, on the end car from its point behind the crew door over the passenger door
  m.scope("grey line", () => {
    if (!end) return;
    const [a, b] = own.doors[1]!, p = 13.3 - JOIN, q = 16.0 - JOIN;
    paint(m, X, s, "silver", [[p, 1.98], [q, 1.91], [q, 2.05]], 0.004);
    paint(m, X, s, "silver", rect(q, a - 0.03, 1.91, 2.05), 0.004);
    paint(m, X, s, "silver", rect(a + 0.018, b - 0.018, 1.91, 2.05), 0.0175);
    paint(m, X, s, "silver", rect(b + 0.03, length, 1.91, 2.05), 0.004);
  });
  m.scope("skirt marks", () => skirtMarks(m, X, s, end, length));
  m.scope("number", () => text(m, X, s, "lettering", car.rear ? k.rearNumber : k.number, end ? 13.5 - JOIN : 3.15, 1.4, 0.085));
  if (k.emblem && !end) m.scope("emblem", () => emblem(m, X, s));
}

// ---------------------------------------------------------------------------
// roof and joints

/** Paint on the roof's facet k from the crown, side s, between two places where the roof is full height. */
function roofStrip(m: MeshBuilder, X: At, s: number, mat: string, k: number, d0: number, d1: number, proud: number): void {
  const p = (j: number, d: number): Vec3 => { const q = arcAt(8 - j), a = (j / 8) * (Math.PI / 2); return [X(d), q[0] + proud * Math.cos(a), s * (q[1] + proud * Math.sin(a))]; };
  m.facets(mat, [p(k, d0), p(k, d1), p(k + 1, d1), p(k, d0), p(k + 1, d1), p(k + 1, d0)], [0, 1, s * 0.4]);
}
function roof(m: MeshBuilder, X: At, end: boolean): void {
  m.scope("roof seams", () => {
    for (const d of end ? [4.6, 7.1, 9.6] : [0.7, 3.4, 6.2, 9.0, 19.3]) for (const s of [1, -1]) for (let k = 0; k < 5; k++) roofStrip(m, X, s, "redSeam", k, d, d + 0.014, 0.004);
  });
  m.scope("aerials", () => {
    for (const d of end ? [5.6] : [5.0]) {
      const r = (q: number): Ring => ngon(8, q, 0, X(d), 0);
      m.loft("aerial", r(0.14), BODY.C - 0.02, r(0.07), BODY.C + 0.06, true);
    }
  });
  if (end) m.scope("nose joint", () => {
    // a flange behind the joint, where the nose's facets meet the car's
    const e = Math.sign(X(0) - X(1)), crown = CROWN[0]![1], ring: Pt[] = SIDE.slice(0, 7).map((p): Pt => [p[0], p[1]]);
    for (let k = 1; k <= 8; k++) { const a = (k / 8) * (Math.PI / 2); ring.push([BODY.S + (crown - BODY.S) * Math.sin(a), BODY.W * BODY.lean * Math.max(0, Math.cos(a))]); }
    for (const s of [1, -1]) for (let i = 0; i + 1 < ring.length; i++) {
      const [[a0, z0], [a1, z1]] = [ring[i]!, ring[i + 1]!], o = 1.8;
      const at = (y: number, z: number, q: number): Vec3 => [X(0.004), o + (y - o) * q, s * z * q];
      const [a, b, c, d] = [at(a0, z0, 1.0004), at(a1, z1, 1.0004), at(a1, z1, 0.96), at(a0, z0, 0.96)];
      m.facets(i < 7 ? "white" : i < 9 ? "silver" : "red", [a, b, c, a, c, d], [e, 0, 0]);
    }
  });
}

/** Round the pantograph at x (photo-e6-z8.jpg): its streamlined housing on ribbed insulators, the low housing with the red top behind it, two pairs of low fins on the roof. */
export function pantographHousing(m: MeshBuilder, x: number, C: number): void {
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  /** A box tapering along x through sections [x, foot, top, half width]. */
  const hull = (mat: string, secs: ReadonlyArray<readonly [number, number, number, number]>, slope: number, cap: string): void => {
    for (let i = 0; i + 1 < secs.length; i++) {
      const [p, q] = [secs[i]!, secs[i + 1]!];
      for (const s of [1, -1]) quad(mat, [x + p[0], p[1], s * p[3]], [x + q[0], q[1], s * q[3]], [x + q[0], q[2], s * q[3] * slope], [x + p[0], p[2], s * p[3] * slope], [0, 0.2, s]);
      quad(i > 0 && i + 2 < secs.length ? cap : mat, [x + p[0], p[2], p[3] * slope], [x + q[0], q[2], q[3] * slope], [x + q[0], q[2], -q[3] * slope], [x + p[0], p[2], -p[3] * slope], [0, 1, 0]);
      quad(mat, [x + p[0], p[1], p[3]], [x + q[0], q[1], q[3]], [x + q[0], q[1], -q[3]], [x + p[0], p[1], -p[3]], [0, -1, 0]);
    }
    for (const [k, w] of [[0, 1], [secs.length - 1, -1]] as const) { const p = secs[k]!; quad(mat, [x + p[0], p[1], p[3]], [x + p[0], p[1], -p[3]], [x + p[0], p[2], -p[3] * slope], [x + p[0], p[2], p[3] * slope], [w, 0, 0]); }
  };
  m.scope("housing", () => hull("grey", [[2.05, C + 0.31, C + 0.37, 0.1], [1.7, C + 0.25, C + 0.44, 0.2], [0.8, C + 0.2, C + 0.44, 0.27], [0.66, C + 0.13, C + 0.28, 0.27], [-0.62, C + 0.13, C + 0.28, 0.27], [-0.95, C + 0.16, C + 0.26, 0.2]], 0.85, "grey"));
  m.scope("housing insulators", () => {
    for (const dx of [1.25, -0.2]) {
      m.rod("insulator", [x + dx, C - 0.03, 0], [x + dx, C + 0.21, 0], 0.07, 8);
      for (let k = 0; k < 3; k++) m.rod("insulator", [x + dx, C + 0.02 + k * 0.05, 0], [x + dx, C + 0.045 + k * 0.05, 0], 0.11, 8);
    }
  });
  m.scope("low housing", () => hull("grey", [[-1.15, C - 0.1, C - 0.02, 0.6], [-1.6, C - 0.1, C + 0.09, 0.7], [-4.1, C - 0.1, C + 0.09, 0.7], [-4.7, C - 0.1, C - 0.02, 0.6]], 0.8, "red"));
  m.scope("fins", () => {
    const z = 0.92, foot = BODY.S + (C - BODY.S) * Math.sqrt(1 - (z / (BODY.W * BODY.lean)) ** 2) - 0.05, w = 0.025;
    for (const s of [1, -1]) for (const [a, b, c, d] of [[3.9, 3.0, 2.55, 2.1], [-2.3, -2.6, -3.1, -4.2]] as const) {
      const out: ReadonlyArray<readonly [number, number]> = [[a, foot], [b, 3.98], [c, 3.98], [d, foot]];
      const p = (k: number, o: number): Vec3 => [x + out[k]![0], out[k]![1], s * (z + o - (out[k]![1] > 3.7 ? 0.1 : 0))];
      quad("grey", p(0, w), p(1, w), p(2, w), p(3, w), [0, 0.2, s]);
      quad("grey", p(0, -w), p(1, -w), p(2, -w), p(3, -w), [0, -0.2, -s]);
      for (const [i, n] of [[0, 1], [1, 0], [2, -1]] as const) quad("grey", p(i, w), p(i + 1, w), p(i + 1, -w), p(i, -w), [n, 0.6, 0]);
    }
  });
}

/** The car's half of the joints at its inner ends: the coupler's dark gap, the black damper box across the seam. */
function joints(m: MeshBuilder, X: At, end: boolean, length: number): void {
  m.scope("joints", () => {
    for (const [d, w] of [[0, -1], [length, 1]] as Pt[]) {
      if (end && w < 0) continue;
      const [a, b] = [X(d), X(d + w * 0.245)], [x0, x1] = [Math.min(a, b), Math.max(a, b)];
      block(m, "under", x0, x1, 0.5, 0.9, -1.1, 1.1);
      const [p, q] = [X(d - w * 0.32), X(d + w * 0.245)];
      for (const s of [1, -1]) block(m, "damperBox", Math.min(p, q), Math.max(p, q), 0.98, 1.14, ...side(s, 1.36, 1.4715));
    }
  });
}

/** Everything a body carries besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; rearEndCar?: boolean }, k: CarMarks): void {
  const rear = car.rearEndCar === true, own = car.end ? (rear ? REAR_END_CAR : k.layout) : MIDDLE_CAR;
  skirts(m, X, car.end, car.length);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, { end: car.end, rear, length: car.length }, own, k));
  joints(m, X, car.end, car.length);
  m.scope("roof", () => roof(m, X, car.end));
}
