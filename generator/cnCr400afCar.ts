// The CR400AF's cars behind the nose (cnCr400afNose.ts): the skirts with their open bogie bays under
// a thin valance, the door frames, displays, louvres, vents and lettering, the grey strips and the
// grille plate on the roof, the pantograph's screens, and the bogies. Places measured on a line scan
// of the whole end car and the next one (67.9 px/m) and on photographs from above
// (docs/models/china-units.md): body d runs from the coach body's front end, the end car's JOIN
// behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BODY, HEM, JOIN, SIDES, VALANCE } from "./cnCr400afNose.ts";

type At = (d: number) => number;

/** The roof's arc, k eighths of a quarter turn up from the shoulder: [y, half width]. */
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The side by height: the skirt from its edge to its top, the body over it, the roof's first facets. */
const SIDE: readonly Pt[] = [HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], arcAt(1), arcAt(2), arcAt(3), arcAt(4), arcAt(5)];
const zAt = (y: number): number => edgeAt(SIDE, y);

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const a = SIDE[i]!, b = SIDE[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(SIDE.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** The part of a polygon on the `up` side of `lim`, along coordinate c. */
function clipped(poly: readonly Pt[], c: 0 | 1, lim: number, up: 1 | -1): Pt[] {
  const q: Pt[] = [];
  poly.forEach((a, k) => {
    const b = poly[(k + 1) % poly.length]!, f = (a[c] - lim) * up, g = (b[c] - lim) * up;
    if (f >= -1e-9) q.push(a);
    if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) { const t = f / (f - g); q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  });
  return q;
}
const wide = (a: Pt, b: Pt, c: Pt): boolean => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) > 1e-6;

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!;
    const p = clipped(clipped(poly, 1, y0, 1), 1, y1, -1);
    if (p.length < 3) continue;
    const [ny, nz] = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (wide(p[0]!, p[k]!, p[k + 1]!)) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, ny, s * nz]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
// ---------------------------------------------------------------------------
// layout (body d)

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];
/** The doors: sill and head, and the oval pane high in the leaf. */
export const DOOR: readonly [number, number, number, number] = [1.2, 3.27, 2.18, 2.95];
/** The end car behind the nose: its one passenger door, a blank stretch, four windows. */
export const END_DOOR: Pt = tip(12.39, 13.39);
export const END_WINDOWS: readonly Pt[] = [tip(15.56, 16.97), tip(17.59, 19.02), tip(19.63, 21.07), tip(21.67, 23.12)];
/** An intermediate car over its body's ends: a door at each end, nine windows. */
export const MID_BODY = 25.15;
export const MID_DOORS: readonly Pt[] = [[0.4, 1.4], [23.75, 24.75]];
export const MID_WINDOWS: readonly Pt[] = Array.from({ length: 9 }, (_, i): Pt => [Math.round((5.03 + 1.957 * i) * 1e3) / 1e3, Math.round((6.45 + 1.957 * i) * 1e3) / 1e3]);
/** The pantograph's centre from the body's end over which it stands. */
export const PANTOGRAPH = 3.4;
/** Half a bogie bay in the skirts, under the valance and at the hem. */
const BAY = 1.95, BAY_FOOT = 2.1;

// ---------------------------------------------------------------------------
// skirts

function skirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045, low = HEM[3]![0], z0 = HEM[3]![1];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  /** Half a bay's length at height y. */
  const half = (y: number): number => BAY + ((VALANCE - Math.min(VALANCE, y)) / (VALANCE - low)) * (BAY_FOOT - BAY);
  m.scope("skirts", () => {
    for (const s of [1, -1]) {
      const run = (mat: string, y0: number, y1: number, a: (y: number) => number, b: (y: number) => number): void => quad(mat, [X(a(y0)), y0, s * zAt(y0)], [X(b(y0)), y0, s * zAt(y0)], [X(b(y1)), y1, s * zAt(y1)], [X(a(y1)), y1, s * zAt(y1)], [0, zAt(y0) < zAt(y1) ? -0.2 : 0, s]);
      const all = (mat: string, y0: number, y1: number): void => run(mat, y0, y1, () => 0, () => length);
      all("silver", 0.768, 0.985);
      all("slot", 0.755, 0.768);
      all("skirtG", VALANCE, 0.755);
      for (let i = 0; i <= trucks.length; i++) {
        const a = (y: number): number => (i ? trucks[i - 1]! + half(y) : 0), b = (y: number): number => (i < trucks.length ? trucks[i]! - half(y) : length);
        run("skirtG", 0.5, VALANCE, a, b);
        run("skirtG", low, 0.5, a, b);
      }
      // behind the valance over a bay, and its lower edge
      for (const c of trucks) {
        const rows: readonly number[] = [0.958, 0.755, VALANCE], x0 = X(c - BAY), x1 = X(c + BAY), z = zAt(VALANCE);
        for (let k = 0; k < 2; k++) quad("under", [x0, rows[k]!, s * (zAt(rows[k]!) - T)], [x1, rows[k]!, s * (zAt(rows[k]!) - T)], [x1, rows[k + 1]!, s * (zAt(rows[k + 1]!) - T)], [x0, rows[k + 1]!, s * (zAt(rows[k + 1]!) - T)], [0, 0, -s]);
        quad("under", [x0, VALANCE, s * z], [x1, VALANCE, s * z], [x1, VALANCE, s * (z - T)], [x0, VALANCE, s * (z - T)], [0, -1, 0]);
      }
    }
    // the walls across the car at each bay's ends, leaning with its edges; under the body's own end walls; the floor's plates between
    const wall = (d: (y: number) => number, w: number): void => {
      const rows: readonly number[] = [0.958, 0.755, VALANCE, 0.5, low];
      for (let k = 0; k + 1 < rows.length; k++) { const p = rows[k]!, q = rows[k + 1]!, i = k < 2 ? 0.002 : 0; quad("under", [X(d(p)), p, zAt(p) - i], [X(d(p)), p, i - zAt(p)], [X(d(q)), q, i - zAt(q)], [X(d(q)), q, zAt(q) - i], [w * e, 0, 0]); }
    };
    wall(() => 0, 1);
    wall(() => length, -1);
    for (let i = 0; i <= trucks.length; i++) {
      const a = i ? trucks[i - 1]! + BAY_FOOT : 0, b = i < trucks.length ? trucks[i]! - BAY_FOOT : length;
      quad("under", [X(a), low, z0], [X(b), low, z0], [X(b), low, -z0], [X(a), low, -z0], [0, -1, 0]);
      if (i < trucks.length) { const c = trucks[i]!; wall((y) => c - half(y), -1); wall((y) => c + half(y), 1); }
    }
  });
}

/** What the skirts carry: the panels' joints, the bright line along their top, louvres upright ("v") and level ("h"). */
function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, trucks: readonly number[], louvres: ReadonlyArray<readonly [number, number, "v" | "h"]>): void {
  paint(m, X, s, "seamThin", rect(0.02, length - 0.02, 0.703, 0.713), 0.004);
  const spans: Pt[] = trucks.map((c, i): Pt => [i ? trucks[i - 1]! + BAY_FOOT : 0, c - BAY_FOOT]);
  spans.push([trucks[trucks.length - 1]! + BAY_FOOT, length]);
  for (const [a, b] of spans) {
    const n = Math.max(1, Math.round((b - a) / 1.35)), w = (b - a) / n;
    for (let i = 1; i < n; i++) { const d = a + i * w; if (louvres.every((l) => d < l[0] - 0.05 || d > l[1] + 0.05)) paint(m, X, s, "slot", rect(d - 0.006, d + 0.006, 0.28, 0.69), 0.004); }
  }
  for (const [a, b, kind] of louvres) {
    paint(m, X, s, "grille", rect(a, b, 0.355, 0.65), 0.005);
    if (kind === "h") for (let i = 0; i < 4; i++) paint(m, X, s, "skirtG", rect(a + 0.03, b - 0.03, 0.39 + i * 0.067, 0.406 + i * 0.067), 0.009);
    else { const n = Math.round((b - a) / 0.11); for (let i = 1; i < n; i++) paint(m, X, s, "skirtG", rect(a + (i * (b - a)) / n - 0.012, a + (i * (b - a)) / n + 0.012, 0.37, 0.635), 0.009); }
  }
}

// ---------------------------------------------------------------------------
// lettering

/** The name's three brushed characters as strokes [u0, v0, u1, v1, width at each end] in a unit square. */
type Brush = readonly [number, number, number, number, number, number];
const NAME: ReadonlyArray<readonly Brush[]> = [
  [[0.38, 1, 0.14, 0.76, 1.1, 0.5], [0.28, 0.87, 0.88, 0.93, 0.7, 1.1], [0.3, 0.76, 0.32, 0.46, 1, 0.9], [0.3, 0.75, 0.74, 0.78, 0.7, 0.9], [0.74, 0.78, 0.7, 0.46, 1, 0.8], [0.33, 0.62, 0.7, 0.63, 0.6, 0.6], [0.32, 0.47, 0.7, 0.48, 0.7, 0.7], [0.42, 0.44, 0.1, 0.18, 1, 0.4], [0.36, 0.34, 0.74, 0.37, 0.7, 0.9], [0.74, 0.37, 0.42, 0.1, 0.9, 0.7], [0.42, 0.1, 0.06, 0, 0.7, 0.3], [0.36, 0.28, 0.98, 0.0, 0.6, 1.6]],
  [[0.2, 0.86, 0.32, 0.66, 0.6, 1.2], [0.48, 0.96, 0.55, 0.7, 0.6, 1.2], [0.86, 0.96, 0.64, 0.62, 1.2, 0.4], [0.02, 0.48, 1, 0.55, 0.8, 1.2], [0.36, 0.38, 0.1, 0.04, 1.2, 0.5], [0.62, 0.38, 0.9, 0.05, 0.6, 1.4]],
  [[0.3, 0.98, 0.33, 0.7, 1, 0.8], [0.31, 0.95, 0.74, 0.98, 0.7, 0.9], [0.74, 0.98, 0.7, 0.71, 1, 0.8], [0.34, 0.71, 0.7, 0.72, 0.7, 0.7], [0.02, 0.53, 1, 0.58, 0.8, 1.2], [0.42, 0.54, 0.36, 0.36, 0.9, 0.7], [0.36, 0.35, 0.76, 0.38, 0.7, 0.9], [0.76, 0.38, 0.68, 0.06, 1, 1], [0.68, 0.06, 0.42, 0.02, 1.1, 0.3]],
];
const brush = ([u0, v0, u1, v1, a, b]: Brush, t: number): Pt[] => {
  const dx = u1 - u0, dy = v1 - v0, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * t, ny = (dx / l) * t;
  return [[u0 - nx * a, v0 - ny * a], [u1 - nx * b, v1 - ny * b], [u1 + nx * b, v1 + ny * b], [u0 + nx * a, v0 + ny * a]];
};
/** China Railway's white mark: a slanting C open below running into the R's tail, 1.38 m by 0.22 m [reading right, up]. */
const CR: ReadonlyArray<readonly Pt[]> = [
  [[0.22, 0.22], [0.66, 0.22], [0.62, 0.17], [0.27, 0.17]], [[0.22, 0.22], [0.27, 0.17], [0.13, 0.05], [0, 0]], [[0, 0], [0.13, 0.05], [0.44, 0.05], [0.4, 0]],
  [[0.4, 0], [0.55, 0], [0.86, 0.22], [0.71, 0.22]], [[0.86, 0.22], [1.38, 0.22], [1.28, 0.17], [0.79, 0.17]], [[1.38, 0.22], [1.24, 0.09], [1.12, 0.09], [1.21, 0.17]], [[1.24, 0.09], [0.86, 0.09], [0.93, 0.13], [1.16, 0.13]], [[0.88, 0.09], [1.03, 0.09], [1.3, 0], [1.08, 0]],
];

// ---------------------------------------------------------------------------
// the smart livery's ribbon on the end car's coach body, measured on CR400AF-C-2214 (its saloon stretched to this car's)

/** Ribbon fields [mat, upper line, lower line] by d behind the tip; the nose carries them on ahead of the door (cnCr400af.ts). */
type Ribbon = readonly [string, readonly Pt[], readonly Pt[]];
const FOOT = SIDES.red[0] - 0.012, HEAD = SIDES.band[1];
export const RIBBON: readonly Ribbon[] = [
  // over the band: the rear ribbon rising toward the door, yellow over orange, and the front one's red falling behind it
  ["yellow", [[JOIN, 3.505], [12.55, 3.48], [13.4, 3.41], [14.2, 3.32], [15, 3.185], [15.8, 3.0], [16.6, HEAD]], [[JOIN, 3.5], [12.55, 3.445], [13.4, 3.32], [14.2, 3.17], [15, 2.96], [15.6, HEAD], [16.6, HEAD]]],
  ["orange", [[JOIN, 3.5], [12.55, 3.445], [13.4, 3.32], [14.2, 3.17], [15, 2.96], [15.6, HEAD]], [[JOIN, 3.37], [12.35, 3.285], [13.4, 3.07], [14.2, 2.88], [14.6, HEAD], [15.6, HEAD]]],
  ["red", [[JOIN, 3.37], [12.35, 3.285], [13.4, 3.07], [14.2, 2.88], [14.6, HEAD]], [[JOIN, 3.12], [12.35, 3.05], [13.4, 2.82], [14.2, HEAD], [14.6, HEAD]]],
  // the front ribbon's yellow runs out just ahead of the door
  ["yellow", [[JOIN, 3.12], [12.2, 3.035]], [[JOIN, 3.03], [12.2, 3.03]]],
  // under the stripe: the two ribbons cross in a long swoosh
  ["yellow", [[18.37, FOOT], [19.52, FOOT], [20.77, 1.385], [22.5, 1.31]], [[18.37, FOOT], [19.81, 1.36], [21.4, 1.2], [22.5, 1.29]]],
  ["orange", [[17.12, FOOT], [18.37, FOOT], [19.81, 1.36], [21.4, 1.2], [22.5, 1.29]], [[17.12, FOOT], [18.37, 1.33], [19.81, 1.135], [21.16, 1.07], [22.5, 1.29]]],
  ["red", [[15.58, FOOT], [17.12, FOOT], [18.37, 1.33], [19.81, 1.135], [21.16, 1.07]], [[15.58, FOOT], [17.12, 1.24], [18.37, 1.09], [19.81, 0.99], [21.16, 1.0]]],
  ["red", [[21.16, 1.07], [22.5, 1.29], [23.3, 1.44], [24.2, FOOT], [26.2, FOOT]], [[21.16, 1.0], [22.5, 1.09], [23.3, 1.2], [24.2, 1.36], [26.2, FOOT]]],
  ["orange", [[21.16, 1.0], [22.5, 1.09], [23.3, 1.2], [24.2, 1.36], [26.2, FOOT], [27.284, FOOT]], [[21.16, 0.97], [22.5, 0.98], [23.3, 1.03], [24.2, 1.12], [26.2, 1.36], [27.284, 1.456]]],
  ["yellow", [[22.5, 0.98], [23.3, 1.03], [24.2, 1.12], [26.2, 1.36], [27.284, 1.456]], [[22.5, 0.975], [23.3, 0.975], [24.2, 1.02], [26.2, 1.21], [27.284, 1.315]]],
];
function ribbon(m: MeshBuilder, X: At, s: number): void {
  const [a, b] = END_DOOR;
  m.scope("ribbon", () => {
    for (const [mat, t, l] of RIBBON) for (let i = 0; i + 1 < t.length; i++) for (const tri of [[t[i]!, t[i + 1]!, l[i + 1]!], [t[i]!, l[i + 1]!, l[i]!]] as Pt[][]) {
      if (!wide(tri[0]!, tri[1]!, tri[2]!)) continue;
      const p = tri.map((q): Pt => [q[0] - JOIN, q[1]]);
      // round the door leaf, which slides
      for (const part of [clipped(p, 0, a, -1), clipped(p, 0, b, 1), clipped(clipped(clipped(p, 0, a, 1), 0, b, -1), 1, DOOR[1], 1)]) if (part.length > 2) paint(m, X, s, mat, part, 0.004);
    }
  });
}
/** The ribbon's part on the door's leaf, which slides forward: u from its rear edge. */
export const DOOR_RIBBON = RIBBON.slice(0, 4).flatMap(([mat, t, l]) => {
  const out: Array<{ mat: string; inner: boolean; pts: Pt[] }> = [], [a, b] = END_DOOR;
  for (let i = 0; i + 1 < t.length; i++) for (const tri of [[t[i]!, t[i + 1]!, l[i + 1]!], [t[i]!, l[i + 1]!, l[i]!]] as Pt[][]) {
    if (!wide(tri[0]!, tri[1]!, tri[2]!)) continue;
    const p = clipped(clipped(clipped(tri.map((q): Pt => [b + JOIN - q[0], q[1]]), 0, 0.02, 1), 0, b - a - 0.02, -1), 1, DOOR[1] - 0.02, -1);
    if (p.length > 2 && wide(p[0]!, p[1]!, p[2]!)) out.push({ mat, inner: false, pts: p });
  }
  return out;
});

// ---------------------------------------------------------------------------
// the sides' fittings

/** An intermediate car's place in the train: `turned` puts its roof grille and vents over the rear end, `pantograph` leaves the other end to the pantograph. */
export interface MidCar { turned: boolean; pantograph: boolean }

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, length: number, trucks: readonly number[], smart: boolean, turned: boolean): void {
  // seen from outside the +Z side reads toward the nose
  const run = s * Math.sign(X(0) - X(1)) < 0;
  /** An intermediate car's d from its grille's end. */
  const g = (a: number, b: number): Pt => (turned ? [length - b, length - a] : [a, b]);
  if (end && smart) ribbon(m, X, s);
  m.scope("door frames", () => {
    for (const [a, b] of end ? [END_DOOR] : MID_DOORS) {
      const w = 0.045, y0 = DOOR[0] - 0.04, y1 = DOOR[1];
      for (const r of [rect(a - w, a - 0.002, y0 + 0.06, y1), rect(b + 0.002, b + w, y0 + 0.06, y1), [[a - w, y0 + 0.06], [a, y0], [b, y0], [b + w, y0 + 0.06], [b, DOOR[0] - 0.002], [a, DOOR[0] - 0.002]] as Pt[], [[a - w, y1], [b + w, y1], [b, y1 + 0.05], [a, y1 + 0.05]] as Pt[]]) paint(m, X, s, "slot", r, 0.008);
      paint(m, X, s, "slot", rect(a - 0.09, b + 0.09, 3.375, 3.39), 0.016);
      // the call panel beside the door, the foothold under it
      const mid = (a + b) / 2 < length / 2, d = end || mid ? b + 0.16 : a - 0.16;
      paint(m, X, s, "seamThin", rect(d - 0.035, d + 0.035, 1.38, 1.62), 0.005);
      paint(m, X, s, "slot", rect(d - 0.025, d + 0.025, 1.47, 1.6), 0.009);
      if (end) paint(m, X, s, "slot", rect(a + 0.59, a + 0.74, 0.945, 1.035), 0.005);
    }
  });
  m.scope("displays", () => {
    for (const [a, b] of end ? [tip(15.55, 16.23)] : [[MID_WINDOWS[0]![0], MID_WINDOWS[0]![0] + 0.68], [MID_WINDOWS[8]![1] - 0.68, MID_WINDOWS[8]![1]]] as Pt[]) {
      paint(m, X, s, "slot", rect(a, b, 2.9, 3.075), 0.005);
      paint(m, X, s, "display", rect(a + 0.025, b - 0.025, 2.925, 3.05), 0.009);
    }
  });
  m.scope("vents", () => {
    const [a, b] = end ? tip(24.24, 25.27) : g(2.6, 3.63);
    paint(m, X, s, "seamThin", rect(a - 0.03, b + 0.03, 3.42, 3.65), 0.005);
    paint(m, X, s, "grille", rect(a + 0.01, b - 0.01, 3.465, 3.61), 0.009);
    paint(m, X, s, "seamThin", rect(a - 0.09, b + 0.09, 3.66, 3.672), 0.012);
  });
  m.scope("skirt marks", () => {
    if (end) skirtMarks(m, X, s, length, trucks, [[0.02, tip(0, 12.54)[1], "v"], [...tip(14.03, 14.91), "h"], [...tip(15.77, 16.21), "v"]]);
    else skirtMarks(m, X, s, length, trucks, ([[5.95, 6.93, "v"], [7.2, 7.72, "v"], [10.3, 11.22, "h"], [11.6, 12.7, "v"], [12.83, 13.88, "v"], [14.05, 14.95, "h"], [16.75, 17.65, "v"], [18.42, 18.85, "v"]] as const).map(([a, b, k]) => [...g(a, b), k] as const));
  });
  // small legends, the jacking marks, the slots and flaps over the bogies
  m.scope("legends", () => {
    for (const d of end ? (smart ? [] : [tip(22.06, 0)[0]]) : [3.3, length - 4.7]) for (const q of [0.78, 0.97, 1.16]) paint(m, X, s, "legend", rect(d + q, d + q + 0.16, 1.34, 1.4), 0.004);
    for (const c of trucks) {
      paint(m, X, s, "slot", rect(c - 0.14, c + 0.16, 0.905, 0.96), 0.005);
      const j = c < length / 2 && !end ? 1.05 : -1.05;
      paint(m, X, s, "lettering", [[c + j - 0.04, 0.985], [c + j + 0.04, 0.985], [c + j + 0.02, 1.075], [c + j - 0.02, 1.075]], 0.005);
      paint(m, X, s, "seamThin", rect(c + j - 0.35, c + j + 0.35, 0.85, 0.86), 0.004);
      for (const k of [-1, 1]) paint(m, X, s, "seamThin", [[c + j + k * 0.42, 0.775], [c + j + k * 0.41, 0.775], [c + j + k * 0.34, 0.86], [c + j + k * 0.35, 0.86]], 0.0045);
    }
    if (end) for (const [q, w] of [[17.45, 0.3], [17.8, 0.2]] as const) paint(m, X, s, "lettering", rect(q - JOIN, q + w - JOIN, 1.09, 1.135), 0.004);
  });
  if (!end) return;
  m.scope("name", () => {
    const d0 = 17.3 - JOIN, w = 0.4, h = 0.36, pitch = 0.79, all = 2 * pitch + w;
    NAME.forEach((glyph, i) => { for (const q of glyph) paint(m, X, s, smart ? "gold" : "lettering", brush(q, 0.045).map(([u, v]): Pt => { const a = i * pitch + u * w; return [run ? d0 + a : d0 + all - a, 2.845 + v * h]; }), 0.005); });
  });
  m.scope("CR mark", () => {
    const d0 = 24.51 - JOIN;
    for (const q of CR) paint(m, X, s, "white", q.map(([u, v]): Pt => [run ? d0 + u : d0 + 1.38 - u, 2.03 + v]), 0.005);
  });
}

// ---------------------------------------------------------------------------
// roof

/** The arc's folds from the crown out, and the height of its facets at half width z. */
const arcZ: readonly number[] = [8, 7, 6, 5, 4, 3, 2, 1, 0].map((k) => arcAt(k)[1]);
const roofY = (z: number): number => {
  for (let k = 8; k > 0; k--) { const p = arcAt(k), q = arcAt(k - 1); if (z <= q[1]) return p[0] + ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]); }
  return BODY.S;
};
/** A patch on the roof on side s from d0 to d1, z0 to z1 from the middle, cut where the arc folds. */
function onRoof(m: MeshBuilder, X: At, mat: string, s: number, d0: number, d1: number, z0: number, z1: number, proud: number): void {
  const zs = [z0, ...arcZ.filter((z) => z > z0 + 0.004 && z < z1 - 0.004), z1], tris: Vec3[] = [];
  const put = (d: number, z: number): Vec3 => [X(d), roofY(z) + proud, s * (z + (z > 0 ? proud * 0.4 : 0))];
  for (let i = 0; i + 1 < zs.length; i++) { const a = put(d0, zs[i]!), b = put(d1, zs[i]!), c = put(d1, zs[i + 1]!), d = put(d0, zs[i + 1]!); tris.push(a, b, c, a, c, d); }
  m.facets(mat, tris, [0, 1, s * 0.5]);
}

/** The grey strips along the roof's edges, on from the visor; the panels' joints; the air conditioning's plate over one end; the aerials. */
function roof(m: MeshBuilder, X: At, end: boolean, length: number, mid: MidCar): void {
  const C = BODY.C, e = Math.sign(X(0) - X(1));
  const at = (a: number, b: number): Pt => (end || mid.turned ? [length - b, length - a] : [a, b]);
  m.scope("roof strips", () => { for (const s of [1, -1]) { onRoof(m, X, "gunmetal", s, 0.004, length - 0.004, arcAt(5)[1], arcAt(3)[1], 0.004); onRoof(m, X, "seamThin", s, 0.004, length - 0.004, arcAt(5)[1] - 0.03, arcAt(5)[1], 0.004); } });
  m.scope("air conditioning", () => {
    const [a, b] = at(0.25, 3.6), n = 0.62;
    for (const s of [1, -1]) {
      onRoof(m, X, "seamThin", s, a, b, 0.89, 0.92, 0.005);
      for (const d of [a, b - 0.03]) onRoof(m, X, "seamThin", s, d, d + 0.03, 0, 0.89, 0.005);
      for (const [p, q] of [at(0.65, 1.65), at(1.85, 2.85)]) {
        onRoof(m, X, "grille", s, p, q, 0.05, n, 0.005);
        for (let i = 1; i < 5; i++) onRoof(m, X, "roofG", s, p + (i * (q - p)) / 5 - 0.012, p + (i * (q - p)) / 5 + 0.012, 0.05, n, 0.01);
      }
    }
  });
  m.scope("aerials", () => {
    // small sharks' fins along the crown behind the visor, two low lamps farther back
    for (const d of end ? [12.39, 13.4, 14.87, 16.4, 17.4, 18.36].map((q) => q - JOIN) : [length / 2]) {
      const x = X(d), fin: Ring = [[x + e * 0.13, C + 0.01], [x - e * 0.13, C + 0.01], [x - e * 0.05, C + 0.1], [x + e * 0.01, C + 0.1]];
      block(m, "roofG", Math.min(X(d - 0.2), X(d + 0.2)), Math.max(X(d - 0.2), X(d + 0.2)), C - 0.02, C + 0.016, -0.1, 0.1);
      extrude(m, "aerial", "z", e > 0 ? [...fin].reverse() : fin, [-0.035, 0.035]);
    }
    if (end) for (const d of [20.9, 23.3]) m.prism("aerial", ngon(8, 0.06, 0, X(d - JOIN), 0), C - 0.02, C + 0.05);
  });
  m.scope("roof seams", () => {
    for (const d of end ? [4.2, 8.3] : [6.6, 12.575, 18.55]) for (const s of [1, -1]) onRoof(m, X, "seamThin", s, d, d + 0.014, 0, arcAt(5)[1] - 0.034, 0.004);
  });
}

/** Beside the arm: pale screens on both sides with a rounded shoulder, the insulators under the frame, the busbar to the breaker. `k` points to the body's near end. */
export function pantographGear(m: MeshBuilder, x: number, C: number, k: number): void {
  const post = (px: number, z: number, h: number): void => {
    m.rod("insulator", [px, C - 0.06, z], [px, C + h, z], 0.045, 6);
    for (let i = 0; i < 4; i++) m.rod("insulator", [px, C + 0.03 + (i * h) / 4.6, z], [px, C + 0.06 + (i * h) / 4.6, z], 0.085, 8);
  };
  for (const s of [1, -1]) {
    const top: Ring = [], n = 5;
    for (let i = 0; i <= n; i++) { const a = (i / n) * (Math.PI / 2); top.push([x - k * (0.35 + 0.6 * Math.sin(a)), C - 0.08 + 0.55 * Math.cos(a)]); }
    const shape: Ring = [[x + k * 0.55, C - 0.08], [x + k * 0.45, C + 0.47], ...top];
    extrude(m, "screenPale", "z", k > 0 ? [...shape].reverse() : shape, side(s, 0.78, 0.83));
  }
  for (const z of [0.42, -0.42]) post(x + k * 1.75, z, 0.3);
  post(x + k * 2.35, 0.42, 0.26);
  m.rod("pantograph", [x + k * 1.75, C + 0.32, 0.42], [x + k * 1.75, C + 0.32, -0.42], 0.022, 6);
  m.rod("pantograph", [x + k * 0.8, C + 0.3, 0.42], [x + k * 2.4, C + 0.28, 0.42], 0.022, 6);
  m.rod("slot", [x + k * 2.35, C + 0.12, -0.5], [x + k * 2.35, C + 0.12, 0.2], 0.08, 8);
}

/** Everything the bodies carry besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }, smart: boolean, mid: MidCar = { turned: false, pantograph: false }): void {
  // the end car's leading bogie stands under the nose, in a bay of its own
  const trucks = car.trucks.filter((d) => d > 0);
  skirts(m, X, car.length, trucks);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length, trucks, smart, mid.turned));
  m.scope("roof", () => roof(m, X, car.end, car.length, mid));
  // the black hood over the jumpers beside each joint
  m.scope("jumper hoods", () => {
    for (const s of [1, -1]) for (const [d, w] of car.end ? [[car.length, 1]] : [[0, -1], [car.length, 1]]) {
      m.rod("slot", [X(d! - w! * 0.2), 0.835, s * 1.505], [X(d! + w! * 0.24), 0.835, s * 1.505], 0.105, 8);
    }
  });
}

// ---------------------------------------------------------------------------
// the bogie, open under the valance: a welded frame, numbered axle-box arms, twin yaw dampers with
// black bellows between the axles, air springs, disc wheels of 0.92 m

export const BOGIE = { half: 1.25, r: 0.46 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 16, half = BOGIE.half, r = BOGIE.r, ay = r;
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.84, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "wheel", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.86));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const top: Pt[] = [[0, 0.62], [0.5, 0.64], [0.85, 0.86], [half + 0.3, 0.88], [half + 0.42, 0.8]];
      const low: Pt[] = [[0, 0.38], [0.55, 0.4], [0.9, 0.66], [half + 0.3, 0.72], [half + 0.42, 0.7]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const t = at(top), l = at(low), x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.06)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.06));
        m.scope("axle box", () => {
          block(m, "axleBox", x - 0.17, x + 0.17, ay - 0.19, ay + 0.2, ...side(s, 0.88, 1.12));
          extrude(m, "slot", "z", ngon(10, 0.115, 0, x, ay), side(s, 1.12, 1.15));
          // the arm to the frame, the bracket under the box
          const arm: Ring = [[x - e * 0.12, ay - 0.05], [x - e * 0.12, ay + 0.15], [xc + e * 0.66, 0.56], [xc + e * 0.66, 0.44]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.95, 1.08));
          const foot: Ring = [[x + e * 0.44, 0.25], [x + e * 0.44, 0.33], [x - e * 0.18, 0.28], [x - e * 0.18, 0.2]];
          extrude(m, "axleBox", "z", e > 0 ? foot : [...foot].reverse(), side(s, 1.0, 1.1));
        });
        m.scope("primary suspension", () => {
          m.prism("spring", ngon(8, 0.11, Math.PI / 8, x, s * 0.98), 0.64, 0.72);
          m.rod("damper", [x + e * 0.3, 0.33, s * 1.1], [x + e * 0.3, 0.84, s * 1.1], 0.045, 6);
        });
        block(m, "spring", ...(e > 0 ? [x - 0.6, x - 0.48] : [x + 0.48, x + 0.6]) as [number, number], 0.42, 0.6, ...side(s, 0.68, 0.88));
      }
      m.scope("yaw dampers", () => {
        for (const y of [0.51, 0.31]) {
          m.rod("damper", [xc - 0.62, y, s * 1.2], [xc - 0.08, y, s * 1.2], 0.075, 8);
          m.rod("rubberSpring", [xc - 0.08, y, s * 1.2], [xc + 0.27, y, s * 1.2], 0.082, 8);
          m.rod("steel", [xc + 0.27, y, s * 1.2], [xc + 0.46, y, s * 1.2], 0.04, 6);
        }
        block(m, "bogieFrame", xc - 0.74, xc - 0.62, 0.22, 0.6, ...side(s, 1.06, 1.28));
        block(m, "bogieFrame", xc + 0.42, xc + 0.54, 0.24, 0.62, ...side(s, 1.06, 1.28));
      });
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, 0.42, 0.61, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.cap("spring", ngon(8, 0.27, 0, xc, s * 0.85), 0.63, false);
      m.prism("spring", ngon(8, 0.27, 0, xc, s * 0.85), 0.63, 0.71);
      m.loft("rubberSpring", ngon(8, 0.27, 0, xc, s * 0.85), 0.71, ngon(8, 0.31, 0, xc, s * 0.85), 0.86, false);
      m.prism("spring", ngon(8, 0.31, 0, xc, s * 0.85), 0.86, BODY.B - 0.012);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.22, 0, xc + e * (half - 0.48), 0.52);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.26, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
