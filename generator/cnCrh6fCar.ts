// The CRH6F's cars behind the nose (cnCrh6fNose.ts): the grey skirts with their shallow bogie
// openings, louvres and boxes, the doors' gutters, the small fittings on the sides, the long
// air-conditioning fairing with its fan grilles, the cable's insulators at the joints and what stands
// beside the pantograph. Places measured with the cameras fitted to the photographs of CRH6F-0475,
// -0477 and -0411 (docs/models/china-units-3.md): body d runs from the coach body's front end, the
// end car's 5.95 m behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";
import { cross, cutSkin, HOLE, putSkin, sub, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor } from "./cnCrh380clNose.ts";
import { BODY, JOIN, NOSE_BAY, NOSE_CUT, NOSE_MARKS, REAR_BOGIE, SKIRT_COLS, SKIRT_ROWS, skirtAt } from "./cnCrh6fNose.ts";

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];
/** An intermediate car's body, and the end car's behind the join. */
export const MID_BODY = 25.0 - 0.5;
/** The wide double doors: sill and head, the panes' foot and head. */
export const DOOR: readonly [number, number, number, number] = [1.25, 3.33, 2.02, 2.91];
export const END_DOORS: readonly Pt[] = [tip(12.07, 13.77), tip(20.51, 22.21)];
export const MID_DOORS: readonly Pt[] = [4.03, 12.25, MID_BODY - 4.03].map((c): Pt => [c - 0.85, c + 0.85]);
/** The panes in the dark band, 1.38 m by 0.9 m. */
export const PANE_Y: Pt = [2.01, 2.9];
export const END_WINDOWS: readonly Pt[] = [tip(8.08, 9.47), tip(10.1, 11.48), tip(14.39, 15.77), tip(16.41, 17.8), tip(18.47, 19.86)];
export const MID_WINDOWS: readonly Pt[] = [[1.77, 2.53], [5.42, 6.8], [7.45, 8.83], [9.48, 10.86], [13.64, 15.02], [15.67, 17.05], [17.7, 19.08], [MID_BODY - 2.53, MID_BODY - 1.77]];
/** An intermediate car's bogies, 17.5 m apart, and the pantograph's centre between the air conditioning and the car's far end. */
export const MID_BOGIES: Pt = [3.5, MID_BODY - 3.5];
export const PANTOGRAPH = 20.1;
/** The white sides run on over the shoulder to the grey roof's edge. */
export const ROOF_EDGE = 3.7;

// ---------------------------------------------------------------------------
// paint on the sides

const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The skirts' section [y, half width] from the edge to the white side. */
const FAR_BACK = 20;
const SKIRT: readonly Pt[] = SKIRT_COLS.map((v): Pt => { const p = skirtAt(v, FAR_BACK); return [v === 0 ? BODY.A - 0.002 : p[1], v === 0 ? BODY.W * BODY.wa : p[2]]; }).reverse();
/** The side by height: the skirt, the body over it, the roof's facets. */
const SIDE: readonly Pt[] = [...SKIRT, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...[1, 2, 3, 4, 5, 6, 7].map(arcAt)];

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const a = SIDE[i]!, b = SIDE[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(SIDE.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds. */
export function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!;
    if (y1 - y0 < 0.004) continue;
    let p: Pt[] = [...poly];
    for (const [lim, up] of [[y0, 1], [y1, -1]] as const) {
      const q: Pt[] = [];
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      });
      p = q;
    }
    if (p.length < 3) continue;
    const [ny, nz] = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = ([d, y]: Pt): Vec3 => {
      const k = (y - y0) / (y1 - y0);
      return [X(d), y + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, ny, s * nz]);
  }
}
export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** The roof's height z out from the middle. */
const roofY = (z: number): number => BODY.S + (BODY.C - BODY.S) * Math.max(0, 1 - (Math.abs(z) / (BODY.W * BODY.lean)) ** BODY.roofPower) ** (1 / BODY.roofPower);
export const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

// ---------------------------------------------------------------------------
// skirts

/** The opening round a coach bogie [v, d from its centre]: only the frame's middle and the wheels' lower half show. */
const CUT: readonly Pt[] = [[2.06, -1.99], [1.79, -1.71], [1.5, -1.46], [1.39, -1.18], [1.36, -0.9], [1.36, 1.0], [1.39, 1.25], [1.5, 1.47], [1.79, 1.7], [2.06, 1.92]];
const BAY: Pt = [-2.03, 1.97];

/** Both skirts of a car: `front` the end car's own under its nose (its rows and leading opening by t), else the plain section all along. X takes d behind the tip or the body's front. */
function skirts(m: MeshBuilder, X: At, from: number, to: number, trucks: readonly number[], front: boolean): void {
  const at = front ? skirtAt : (v: number, d: number): Vec3 => { const p = skirtAt(v, FAR_BACK); return [d, p[1], p[2]]; };
  m.scope("skirts", () => {
    const bays: Array<{ cut: readonly Pt[]; d: Pt }> = trucks.map((c) => ({ cut: CUT.map(([v, d]): Pt => [v, c + d]), d: [c + BAY[0], c + BAY[1]] as Pt }));
    if (front) bays.unshift({ cut: NOSE_CUT, d: NOSE_BAY });
    const rows = [...new Set([from, ...(front ? SKIRT_ROWS : []), ...bays.flatMap((b) => b.d), to])].sort((a, b) => a - b);
    putSkin(m, X, cutSkin({ rows, cols: () => SKIRT_COLS, at }, "skirtG", [...bays.map((b): Field => ({ mat: HOLE, outline: b.cut })), ...(front ? NOSE_MARKS : [])]), (d) => (d < 1.3 && front ? 0.27 : 0.6));
    for (const b of bays) drawBay(m, X, at, rows, b.cut, b.d);
    let d0 = from;
    for (const [a, b] of [...bays.map((q) => q.d), [to, to] as Pt]) { if (a > d0) drawFloor(m, X, at, rows.filter((d) => d >= d0 - 1e-9 && d <= a + 1e-9)); d0 = b; }
    // the skirts' open ends at the joints
    const e = Math.sign(X(0) - X(1));
    for (const [d, w] of [...(front ? [] : [[from, 1]]), [to, -1]] as Pt[]) for (let i = 0; i + 1 < SKIRT_COLS.length; i++) {
      const a = at(SKIRT_COLS[i]!, d), b = at(SKIRT_COLS[i + 1]!, d), on = (p: Vec3, s: number): Vec3 => [X(d - w * -0.004), Math.min(p[1], BODY.B), s * p[2]];
      if (a[1] > BODY.B && b[1] > BODY.B) continue;
      m.facets("under", [on(a, 1), on(a, -1), on(b, -1), on(a, 1), on(b, -1), on(b, 1)], [w * e, 0, 0]);
    }
  });
}

export interface Marks { joints: readonly number[]; louvres: readonly Pt[]; boxes: readonly Pt[]; vents: readonly number[]; line: Pt }
/** What the skirts carry: the ledge's joint with its bolts, the flaps' joints, louvres of eight slats, dark recesses and lock plates. */
function skirtMarks(m: MeshBuilder, X: At, s: number, k: Marks): void {
  paint(m, X, s, "seam", rect(k.line[0], k.line[1], 0.79, 0.801), 0.005);
  for (const d of k.joints) paint(m, X, s, "seam", rect(d - 0.006, d + 0.006, 0.325, 0.786), 0.005);
  const n = Math.round((k.line[1] - k.line[0]) / 0.85);
  for (let i = 0; i < n; i++) { const d = k.line[0] + ((i + 0.5) * (k.line[1] - k.line[0])) / n; paint(m, X, s, "seam", rect(d - 0.014, d + 0.014, 0.735, 0.76), 0.005); }
  for (const [a, b] of k.louvres) {
    // the louvres' ends slant with the flap's
    const w = 0.09, q = (y: number): number => (w * (y - 0.36)) / 0.29;
    paint(m, X, s, "louvreDark", [[a, 0.36], [b, 0.36], [b - w, 0.65], [a + w, 0.65]], 0.005);
    for (let i = 0; i < 6; i++) { const y = 0.375 + i * 0.047; paint(m, X, s, "slat", [[a + q(y) + 0.012, y], [b - q(y) - 0.012, y], [b - q(y + 0.026) - 0.012, y + 0.026], [a + q(y + 0.026) + 0.012, y + 0.026]], 0.009); }
  }
  for (const [a, b] of k.boxes) paint(m, X, s, "louvreDark", rect(a, b, 0.87, 1.0), 0.005);
  for (const d of k.vents) paint(m, X, s, "louvreDark", rect(d, d + 0.19, 0.42, 0.62), 0.005);
}

// ---------------------------------------------------------------------------
// roof

/** The fairing's half section [height over its foot line's share, half width] from the crown to its foot on the roof. */
const HOOD: ReadonlyArray<readonly [number, number]> = [[4.09, 0], [4.085, 0.62], [4.05, 0.86], [3.97, 1.02], [3.86, 1.12], [0, 1.2]];
/** By the way from its end: how much of its height stands, and how far the end's corner draws the width in. */
const RISE: ReadonlyArray<readonly [number, number, number]> = [[0, 0.02, 0.62], [0.14, 0.42, 0.86], [0.35, 0.8, 0.97], [0.65, 1, 1]];
/** The long fairing over the air conditioning from d0 to d1: rounded sloping ends, a flat top with two fan grilles and an open well between them, slots along its foot. */
function hood(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const ring = (d: number, rise: number, wide: number): Vec3[] => HOOD.map(([y, z], i): Vec3 => {
    const w = z * wide, foot = roofY(w) - 0.02;
    return [d, i === HOOD.length - 1 ? foot : foot + Math.max(0, y - foot) * rise, w];
  });
  const rows = [...RISE.map(([a, r, w]) => ring(d0 + a, r, w)), ...[...RISE].reverse().map(([a, r, w]) => ring(d1 - a, r, w))], e = Math.sign(X(0) - X(1));
  const on = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
  const wide = d1 - d0, top = 4.09;
  // the well between the two groups of fans
  const w0 = d0 + wide * 0.515, w1 = d0 + wide * 0.665, hw = 0.6;
  m.scope("air conditioning", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < rows.length; i++) {
        const a = rows[i]!, b = rows[i + 1]!;
        for (let k = 0; k + 1 < a.length; k++) {
          const long = i === RISE.length - 1;
          if (long && k === 0) continue;
          const n = cross(sub(b[k]!, a[k]!), sub(a[k + 1]!, a[k]!)), f = n[1] < 0 ? -1 : 1;
          m.facets("fairing", [on(a[k]!, s), on(b[k]!, s), on(b[k + 1]!, s), on(a[k]!, s), on(b[k + 1]!, s), on(a[k + 1]!, s)], [n[0] * f * -e, n[1] * f, s * n[2] * f]);
        }
      }
      // the flat top round the open well
      const y = (z: number): number => top - (z / 0.62) * 0.005;
      const flat = (a: number, b: number, z0: number, z1: number): void => m.facets("fairing", [[X(a), y(z0), s * z0], [X(b), y(z0), s * z0], [X(b), y(z1), s * z1], [X(a), y(z0), s * z0], [X(b), y(z1), s * z1], [X(a), y(z1), s * z1]], [0, 1, 0]);
      flat(d0 + 0.65, w0, 0, 0.62);
      flat(w1, d1 - 0.65, 0, 0.62);
      flat(w0, w1, hw, 0.62);
      m.facets("fairing", [[X(w0), y(hw), s * hw], [X(w1), y(hw), s * hw], [X(w1), 3.9, s * hw], [X(w0), y(hw), s * hw], [X(w1), 3.9, s * hw], [X(w0), 3.9, s * hw]], [0, 0, -s]);
      // the end's lower rim against the roof
      for (const d of [d0, d1]) {
        const r = d === d0 ? rows[0]! : rows[rows.length - 1]!, w = d === d0 ? 1 : -1;
        for (let k = 0; k + 1 < r.length; k++) { const a = r[k]!, b = r[k + 1]!, g = (p: Vec3): Vec3 => [p[0], roofY(p[2]) - 0.03, p[2]]; m.facets("fairing", [on(a, s), on(b, s), on(g(b), s), on(a, s), on(g(b), s), on(g(a), s)], [w * e, 0, 0]); }
      }
      // the slots along the foot, in pairs at the panels' joints, and across the sloping ends
      const p = HOOD[4]!, q0 = roofY(1.2) - 0.02, n = Math.round((wide - 1.6) / 0.62);
      const side = (d: number, k: number, lift: number): Vec3 => [X(d), q0 + (p[0] - q0) * k + lift * 0.4, s * (1.2 + (p[1] - 1.2) * k + lift)];
      const slot = (mat: string, a: number, b: number, k0: number, k1: number, lift: number): void => m.facets(mat, [side(a, k0, lift), side(b, k0, lift), side(b, k1, lift), side(a, k0, lift), side(b, k1, lift), side(a, k1, lift)], [0, 0.4, s]);
      for (let i = 0; i <= n; i++) { const d = d0 + 0.8 + ((wide - 1.6) * i) / n; slot("louvreDark", d - 0.025, d + 0.025, 0.42, 0.85, 0.006); }
      for (const k of [0.17, 0.36, 0.52, 0.665, 0.83]) slot("seam", d0 + wide * k - 0.005, d0 + wide * k + 0.005, 0.05, 1, 0.005);
    }
    // the well's floor and its two end walls
    block(m, "louvreDark", ...span(X(w0), X(w1)), 3.88, 3.905, -hw, hw);
    for (const [d, w] of [[w0, -1], [w1, 1]] as Pt[]) m.facets("fairing", [[X(d), 4.088, -hw], [X(d), 4.088, hw], [X(d), 3.9, hw], [X(d), 4.088, -hw], [X(d), 3.9, hw], [X(d), 3.9, -hw]], [w * e, 0, 0]);
    // the fans' grilles on either side of it: dark mesh, light bars
    for (const [a, b] of [[d0 + wide * 0.235, d0 + wide * 0.485], [d0 + wide * 0.695, d0 + wide * 0.925]] as Pt[]) {
      const y = 4.094, g = (mat: string, u0: number, u1: number, z0: number, z1: number, h: number): void => m.facets(mat, [[X(u0), y + h, z0], [X(u1), y + h, z0], [X(u1), y + h, z1], [X(u0), y + h, z0], [X(u1), y + h, z1], [X(u0), y + h, z1]], [0, 1, 0]);
      g("louvreDark", a, b, -0.55, 0.55, 0);
      for (let i = 1; i < 8; i++) { const d = a + ((b - a) * i) / 8; g("slat", d - 0.02, d + 0.02, -0.55, 0.55, 0.006); }
      for (const z of [-0.2, 0.2]) g("slat", a, b, z - 0.02, z + 0.02, 0.011);
    }
  });
}

/** A ribbed insulator standing on the roof. */
export function post(m: MeshBuilder, x: number, z: number, y: number, h: number): void {
  m.rod("insulatorRed", [x, y, z], [x, y + h, z], 0.05, 6);
  for (let k = 0; k < 4; k++) m.rod("insulatorRed", [x, y + 0.06 + (k * (h - 0.08)) / 4, z], [x, y + 0.09 + (k * (h - 0.08)) / 4, z], 0.085, 6);
}
/** The high-voltage line at a car's end: two insulators, the red bushing sloping down to the black cable that leaves over the roof's edge at the joint. */
export function cableEnd(m: MeshBuilder, X: At, end: number, way: number): void {
  const at = (d: number): number => X(end - way * d), y = BODY.C - 0.01, e = way * Math.sign(X(0) - X(1));
  m.scope("cable", () => {
    for (const d of [0.62, 1.0]) { block(m, "steel", at(d) - 0.12, at(d) + 0.12, y - 0.01, y + 0.03, -0.2, 0.2); post(m, at(d), 0, y + 0.03, 0.4); }
    m.rod("rubber", [at(0.62), y + 0.45, 0], [at(1.0), y + 0.45, 0], 0.025, 5);
    m.rod("insulatorRed", [at(0.6), y + 0.42, 0.02 * e], [at(0.42), y + 0.24, 0.32 * e], 0.055, 7);
    m.rod("rubber", [at(0.42), y + 0.24, 0.32 * e], [at(0.27), y + 0.1, 0.62 * e], 0.032, 6);
    m.rod("rubber", [at(0.27), y + 0.1, 0.62 * e], [at(0.1), roofY(0.95) + 0.05, 0.95 * e], 0.032, 6);
    m.rod("steel", [at(0.33), roofY(0.5) - 0.02, 0.5 * e], [at(0.33), y + 0.14, 0.5 * e], 0.022, 4);
  });
}
/** Behind the arm: the breaker's insulators and boxes, seen on the third car of CRH6F-0477. */
function pantographGear(m: MeshBuilder, X: At): void {
  const y = BODY.C - 0.01;
  m.scope("gear", () => {
    for (const z of [-0.5, 0.05]) post(m, X(22.5), z, y, 0.36);
    post(m, X(23.05), -0.5, y, 0.36);
    m.rod("steel", [X(22.5), y + 0.38, -0.5], [X(23.05), y + 0.38, -0.5], 0.022, 5);
    m.rod("steel", [X(22.5), y + 0.38, -0.5], [X(22.5), y + 0.38, 0.05], 0.022, 5);
    block(m, "fairing", ...span(X(22.85), X(23.25)), y - 0.02, y + 0.26, 0.2, 0.62);
  });
}
/** The end car's aerials: two fins on their plates over the hood's front, a small one over the cab. */
function aerials(m: MeshBuilder, X: At): void {
  m.scope("aerials", () => {
    for (const z of [-0.7, 0.7]) {
      const x = X(7.15 - JOIN), y = 4.065;
      block(m, "louvreDark", x - 0.24, x + 0.24, y - 0.03, y + 0.015, z - 0.09, z + 0.09);
      m.loft("steel", ngon(6, 0.09, 0, x, z), y + 0.01, ngon(6, 0.025, 0, x - 0.05 * Math.sign(X(0) - X(1)), z), y + 0.1, true);
    }
    m.loft("steel", ngon(6, 0.05, 0, X(4.6 - JOIN), 0), BODY.C - 0.03, ngon(6, 0.018, 0, X(4.68 - JOIN), 0), BODY.C + 0.08, true);
  });
}

/** The end car's skirts by d behind its tip; the coaches' by their own body. */
const END_MARKS: Marks = {
  joints: [6.55, 7.35, 9.0, 10.74, 11.82, 13.55, 15.01, 16.67, 18.25, 19.7].map((d) => d - JOIN), line: [0, 25.7 - 0.33 - JOIN],
  louvres: [tip(7.58, 8.75), tip(12.45, 13.34), tip(17.17, 18.03)], boxes: [], vents: [14.63 - JOIN, 13.8 - JOIN],
};
const MID_MARKS: Marks = { joints: [1.4, 5.65, 7.2, 9.1, 10.9, 12.7, 14.5, 16.3, 18.0, 19.0, 23.1], line: [0, MID_BODY], louvres: [[7.35, 8.5], [14.7, 15.6], [16.45, 17.35]], boxes: [], vents: [11.4, 12.0] };

/** What differs between the trains of this body, the CRH6F's and the CRH6A's (cnCrh6aCar.ts): [end car, intermediate car]. */
export interface CarPlan {
  doors: readonly [readonly Pt[], readonly Pt[]];
  marks: readonly [Marks, Marks];
  /** The places d of the hatches in the grey under a door. */
  hatches: (door: Pt) => readonly number[];
  /** The hood over the air conditioning. */
  hoods: readonly [Pt, Pt];
  /** The small fittings and inscriptions on side s; `run` where d runs with the reading. */
  small: (m: MeshBuilder, X: At, s: number, end: boolean, run: boolean) => void;
  /** What stands on the roof behind the hood; `current` by the pantograph. */
  roofEnd: (m: MeshBuilder, X: At, length: number, end: boolean, current: boolean) => void;
}
/** The top speed and the train's length over the grey skirt, the words' first letters d behind the body's front on the side that reads backward from it; the other side takes the row mirrored, words and slash (a stroke of its own: the font has none). */
export function speedAndLength(m: MeshBuilder, X: At, s: number, run: boolean, words: ReadonlyArray<readonly [string, number]>, slash: number): void {
  const width = (text: string): number => text.length * 0.045 - 0.014;
  const last = words[words.length - 1]!, both = words[0]![1] + last[1] + width(last[0]);
  const at = (d: number): number => (run ? d : both - d);
  paint(m, X, s, "lettering", [[at(slash - 0.02), 1.13], [at(slash - 0.01), 1.13], [at(slash + 0.01), 1.2], [at(slash), 1.2]], 0.005);
  for (const [text, d0] of words) painted(m, X, s, "lettering", text, run ? d0 : both - d0 - width(text), 1.135, 0.062, 0.031, 0.014, 0.01, run);
}
/** An inscription from d0 back, its foot at y, letters w by h. */
export function painted(m: MeshBuilder, X: At, s: number, mat: string, text: string, d0: number, y: number, h: number, w: number, gap: number, stroke: number, run: boolean): void {
  const l = text.length * (w + gap) - gap, tris = strokeText(text, 0, 0, h, w, gap, false, stroke);
  for (let i = 0; i < tris.length; i += 3) paint(m, X, s, mat, [0, 1, 2].map((k): Pt => { const q = tris[i + k]!; return [run ? d0 + q[0] : d0 + l - q[0], y + q[1]]; }), 0.005);
}
const CRH6F_PLAN: CarPlan = {
  doors: [END_DOORS, MID_DOORS], marks: [END_MARKS, MID_MARKS], hatches: ([a, b]) => [a + 0.55, b - 0.62], hoods: [tip(6.28, 19.55), [4.0, 16.9]],
  small: (m, X, s, end, run) => {
    if (end) {
      // the camera's window, the lamp, the destination display and the red mark by the door
      paint(m, X, s, "louvreDark", rect(7.5 - JOIN, 7.62 - JOIN, 3.07, 3.21), 0.006);
      paint(m, X, s, "seam", rect(10.41 - JOIN, 10.45 - JOIN, 3.29, 3.33), 0.006);
      paint(m, X, s, "display", rect(16.61 - JOIN, 17.27 - JOIN, 3.11, 3.24), 0.006);
      paint(m, X, s, "lampRed", rect(14.21 - JOIN, 14.3 - JOIN, 1.71, 1.79), 0.006);
      // the train's top speed and length over the grey skirt
      speedAndLength(m, X, s, run, [["160km", 10.62 - JOIN], ["h", 10.885 - JOIN], ["201.4m", 11.04 - JOIN]], 10.86 - JOIN);
    } else {
      paint(m, X, s, "display", rect(1.96, 2.1, 3.12, 3.25), 0.006);
      paint(m, X, s, "display", rect(11.92, 12.58, 3.41, 3.53), 0.006);
      paint(m, X, s, "louvreDark", rect(MID_BODY - 2.06, MID_BODY - 2.0, 3.02, 3.28), 0.006);
    }
  },
  roofEnd: (m, X, length, end, current) => { if (current && !end) pantographGear(m, X); else cableEnd(m, X, length, 1); },
};

/** Everything the bodies carry besides the kit's own; `turned` an intermediate car standing the other way round, `current` the pantograph's car. */
export function carFittings(m: MeshBuilder, X0: At, car: { end: boolean; length: number }, turned = false, current = false, plan: CarPlan = CRH6F_PLAN): void {
  const L = car.length, X: At = turned ? (d) => X0(L - d) : X0;
  if (car.end) skirts(m, (d) => X(d - JOIN), 0, L + JOIN, [REAR_BOGIE], true);
  else skirts(m, X, 0, L, [MID_BOGIES[0], MID_BOGIES[1]], false);
  const doors = plan.doors[car.end ? 0 : 1], hoodAt = plan.hoods[car.end ? 0 : 1];
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    m.scope("skirt marks", () => {
      skirtMarks(m, X, s, plan.marks[car.end ? 0 : 1]);
      // the step's box and the hatches in the grey under each door
      for (const door of doors) for (const d of plan.hatches(door)) paint(m, X, s, "louvreDark", rect(d, d + 0.07, 0.9, 1.0), 0.005);
    });
    // the white side goes on over the shoulder up to the grey roof's edge
    m.scope("roof edge", () => paint(m, X, s, "white", rect(0, L, BODY.S - 0.001, ROOF_EDGE), 0.003));
    // the kit's dark step under each door is flush white here
    m.scope("sills", () => { for (const [a, b] of doors) paint(m, X, s, "white", rect(a - 0.004, b + 0.004, DOOR[0] - 0.084, DOOR[0] - 0.001), 0.034); });
    m.scope("gutters", () => {
      for (const [a, b] of doors) {
        const y = 3.385, z = BODY.W * BODY.lean - 0.02, q = (d: number, h: number, w: number): Vec3 => [X(d), y + h, s * (z + w)];
        m.facets("steel", [q(a - 0.1, 0, 0.05), q(b + 0.1, 0, 0.05), q(b + 0.1, 0.028, -0.01), q(a - 0.1, 0, 0.05), q(b + 0.1, 0.028, -0.01), q(a - 0.1, 0.028, -0.01)], [0, 1, s]);
        m.facets("seam", [q(a - 0.1, 0, 0.05), q(b + 0.1, 0, 0.05), q(b + 0.1, -0.006, -0.01), q(a - 0.1, 0, 0.05), q(b + 0.1, -0.006, -0.01), q(a - 0.1, -0.006, -0.01)], [0, -1, 0]);
      }
    });
    m.scope("small fittings", () => {
      const run = s * Math.sign(X(0) - X(1)) < 0;
      plan.small(m, X, s, car.end, run);
    });
  });
  // dark plates just inside the ends, beside and over the gangway: nothing is seen through between the end wall and the joint
  m.scope("end plates", () => {
    const e = Math.sign(X(0) - X(1));
    for (const [d, w] of [...(car.end ? [] : [[0.006, 1]]), [L - 0.006, -1]] as Pt[]) for (const s of [1, -1]) for (let i = SKIRT.length - 1; i + 1 < SIDE.length; i++) {
      const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!;
      if (y1 - y0 < 0.004) continue;
      const z = y1 > 3.3 ? 0 : 0.85, p: Vec3[] = [[X(d), y0, s * (z0 - 0.002)], [X(d), y1, s * Math.max(z, z1 - 0.002)], [X(d), y1, s * z], [X(d), y0, s * z]];
      m.facets("under", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [w * e, 0, 0]);
    }
  });
  m.scope("roof", () => {
    if (car.end) {
      // the canopy's dark paint runs on to the hood
      m.scope("cab roof", () => {
        // on the roof's flat facets, not on the curve through their corners
        const arcs = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => arcAt(k));
        const flat = (z: number): number => { let k = 0; while (k < 7 && arcs[k + 1]![1] > z) k++; const a = arcs[k]!, b = arcs[k + 1]!; return a[0] + ((b[0] - a[0]) * (a[1] - z)) / (a[1] - b[1]); };
        const zs = [0, ...[7, 6, 5, 4].map((k) => arcAt(k)[1]).filter((z) => roofY(z) > ROOF_EDGE)];
        for (const s of [1, -1]) for (let i = 0; i < zs.length; i++) {
          const z0 = zs[i]!, z1 = zs[i + 1] ?? 1.13, q = (d: number, z: number): Vec3 => [X(d), flat(z) + 0.004, s * z];
          m.facets("cabMask", [q(0, z0), q(0.45, z0), q(0.45, z1), q(0, z0), q(0.45, z1), q(0, z1)], [0, 1, 0]);
        }
      });
      hood(m, X, hoodAt[0], hoodAt[1]);
      aerials(m, X);
    } else {
      hood(m, X, hoodAt[0], hoodAt[1]);
    }
    plan.roofEnd(m, X, L, car.end, current);
  });
}
