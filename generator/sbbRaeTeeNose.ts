// The cab of the SBB RAe TEE II (assets/sbb-rae-tee/SOURCES.md), measured with cameras fitted jointly to
// seven photographs of the class, most points within 2 px. Heights above the rail, d metres behind the
// nose's front face at the emblem, z across (positive on the train's right).
//
// The nose is one smooth skin: every height has a plan, half a superellipse, standing `PROFILE` behind
// the front face, that meets the side of the coach body at the joint 4 m back, past the cab's own side
// windows. On it lie three windscreens (a narrow middle pane, two wide ones wrapping round the corners)
// and the D-shaped quarter panes; in front of it stand the lamps' torpedo housings, the head lamp's
// housing over the windscreen and the round cover of the coupler before its dark recess.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** The coach body: half width, hem, the height the roof's arc begins at, the crown; paint edges: the line over the lower side, the line under the eaves, the roof's edge. */
export const BODY = { W: 1.42, B: 0.57, S: 2.9, C: 3.97, line: [1.63, 1.73] as Pt, eaves: [2.9, 2.99] as Pt, roof: 3.26 } as const;
/** The cab's joint with the coach body, behind the cab's side windows and ahead of the door. */
export const JOIN = 4.0;
/** The coupler cover's face ahead of the front face: the coupling plane. */
export const REACH = 0.8;

type At = (d: number) => number;

/** Half width of the coach body's section: upright sides under a quarter ellipse. */
export function halfWidth(y: number): number {
  if (y <= BODY.S) return BODY.W;
  const t = (y - BODY.S) / (BODY.C - BODY.S);
  return BODY.W * Math.sqrt(Math.max(0, 1 - t * t));
}
/** The section's points over the side's top edge, [half width, y]: the nose's rows meet the body on them. */
export const ARC_Y: readonly number[] = [2.99, 3.13, 3.26, 3.42, 3.6, 3.77, 3.89, 3.95];

/** The front's side view: how far each height stands behind the front face; the crown runs up to the coach's roof. */
const PROFILE: Pt[] = [[0.57, 0.4], [0.65, 0.2], [0.78, 0.05], [0.95, -0.05], [1.2, -0.07], [1.42, -0.05], [1.6, 0], [1.75, 0.05], [1.9, 0.1], [2.0, 0.14], [2.74, 0.36], [2.9, 0.44], [3.1, 0.6], [3.3, 0.84], [3.45, 1.08], [3.6, 1.42], [3.7, 1.74], [3.82, 2.15], [3.89, 2.65], [3.94, 3.25], [3.97, JOIN]];
/** The plan's depth by height, and its superellipse's power: fuller below the windscreens. */
const DEPTH: Pt[] = [[0.57, 1.1], [1.0, 1.35], [1.6, 1.4], [3.3, 1.4], [3.6, 2.58], [3.97, 2.58]];
const POWER: Pt[] = [[0.57, 2.5], [1.3, 2.5], [2.0, 2.3], [2.74, 2.2], [3.3, 2.05], [3.6, 2.6], [3.97, 2.6]];

/** The plan's columns from the centre line to the joint: shares of the curve, then of the straight side behind it. */
const CURVE: readonly number[] = [0, 0.045, 0.1, 0.17, 0.25, 0.335, 0.425, 0.52, 0.615, 0.71, 0.8, 0.885, 0.95, 1];
const STRAIGHT: readonly number[] = [0.3, 0.65, 1];

/** The rows from the hem up, [y at the centre line, y on the side]: the paint edges over the windscreens rise toward the front. */
const ROWS: readonly Pt[] = [[0.57, 0.57], [0.66, 0.66], [0.8, 0.8], [1.0, 1.0], [1.2, 1.2], [1.42, 1.42], [1.63, 1.63], [1.73, 1.73], [1.9, 1.9], [2.05, 2.05], [2.3, 2.3], [2.55, 2.55], [2.78, 2.76], [3.04, 2.9], [3.12, 2.99], [3.27, 3.13], [3.4, 3.26], [3.52, 3.42], [3.64, 3.6], [3.77, 3.77], [3.89, 3.89], [3.95, 3.95], [3.97, 3.97]];
/** The paint of the rows of cells: the first row of each. */
const PAINT: ReadonlyArray<readonly [number, string]> = [[0, "lower"], [6, "lineLow"], [7, "upper"], [13, "lineHigh"], [14, "eaves"], [16, "roofG"]];
const paintOf = (row: number): string => { let mat = "lower"; for (const p of PAINT) if (row >= p[0]) mat = p[1]; return mat; };

/** The skin at height y, `a` along the plan's curve (0 the centre line, 1 the side): how far behind the front it has come, 0 to 1. */
function curveShare(y: number, a: number): Pt {
  const t = (a * Math.PI) / 2, q = 2 / edgeAt(POWER, y);
  return [a >= 1 ? 1 : 1 - Math.pow(Math.cos(t), q), a >= 1 ? 1 : Math.pow(Math.sin(t), q)];
}
/** A place on the skin: column i of the row between two heights. */
function skinPoint(row: Pt, i: number): Vec3 {
  if (i < CURVE.length) {
    const a = CURVE[i]!;
    let y = row[0];
    for (let k = 0; k < 4; k++) y = row[0] + (row[1] - row[0]) * curveShare(y, a)[0];
    const at = curveShare(y, a), dc = edgeAt(PROFILE, y), deep = Math.min(edgeAt(DEPTH, y), JOIN - dc);
    return [dc + deep * at[0], y, halfWidth(y) * at[1]];
  }
  const y = row[1], from = Math.min(JOIN, edgeAt(PROFILE, y) + edgeAt(DEPTH, y));
  return [from + (JOIN - from) * STRAIGHT[i - CURVE.length]!, y, halfWidth(y)];
}
/** The skin's d on the centre line's plan at half width z and height y. */
export function skinD(z: number, y: number): number {
  const p = edgeAt(POWER, y), dc = edgeAt(PROFILE, y), deep = Math.min(edgeAt(DEPTH, y), JOIN - dc), f = Math.min(1, Math.abs(z) / Math.max(1e-6, halfWidth(y)));
  return dc + deep * (1 - Math.pow(Math.max(0, 1 - Math.pow(f, p)), 1 / p));
}

/** The half width of the plan at height y where it stands at d. */
export function skinZ(d: number, y: number): number {
  const p = edgeAt(POWER, y), dc = edgeAt(PROFILE, y), deep = Math.min(edgeAt(DEPTH, y), JOIN - dc), u = Math.max(0, Math.min(1, (d - dc) / deep));
  return halfWidth(y) * Math.pow(Math.max(0, 1 - Math.pow(1 - u, p)), 1 / p);
}

// ---------------------------------------------------------------------------
// drawing on the skin

type Grid = Vec3[][];
/** A triangle of the skin with its corners' smooth normals, [d, y, z] pointing out. */
interface Tri { mat: string; p: Vec3[]; n: Vec3[]; face: Vec3 }
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const length = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);
const unit = (u: Vec3): Vec3 => { const l = length(u); return l < 1e-9 ? [0, 1, 0] : [u[0] / l, u[1] / l, u[2] / l]; };

const COLUMNS = CURVE.length + STRAIGHT.length;
const SKIN: Grid = ROWS.map((r): Vec3[] => Array.from({ length: COLUMNS }, (_, i): Vec3 => skinPoint(r, i)));
/** The smooth normal at a corner of the grid: across the neighbours, straight ahead on the centre line. */
function normalAt(r: number, i: number): Vec3 {
  const lo = SKIN[Math.max(0, r - 1)]![i]!, hi = SKIN[Math.min(ROWS.length - 1, r + 1)]![i]!;
  const row = SKIN[r]!, next = row[Math.min(COLUMNS - 1, i + 1)]!, q = i === 0 ? next : row[i - 1]!;
  const back: Vec3 = i === 0 ? [q[0], q[1], -q[2]] : q;
  return unit(cross(minus(next, back), minus(hi, lo)));
}
const TRIS: readonly Tri[] = (() => {
  const normals = SKIN.map((row, r): Vec3[] => row.map((_, i): Vec3 => normalAt(r, i)));
  const out: Tri[] = [];
  const add = (mat: string, c: ReadonlyArray<readonly [number, number]>): void => {
    const p = c.map((k): Vec3 => SKIN[k[0]]![k[1]]!), q = cross(minus(p[1]!, p[0]!), minus(p[2]!, p[0]!));
    if (length(q) < 1e-6) return;
    const n = c.map((k): Vec3 => normals[k[0]]![k[1]]!), face = unit(q), up: Vec3 = [n[0]![0] + n[1]![0] + n[2]![0], n[0]![1] + n[1]![1] + n[2]![1], n[0]![2] + n[1]![2] + n[2]![2]];
    const w = face[0] * up[0] + face[1] * up[1] + face[2] * up[2] < 0 ? -1 : 1;
    out.push({ mat, p, n, face: [face[0] * w, face[1] * w, face[2] * w] });
  };
  for (let r = 0; r + 1 < ROWS.length; r++) for (let i = 0; i + 1 < COLUMNS; i++) {
    const mat = paintOf(r);
    // split along the shorter diagonal
    if (length(minus(SKIN[r]![i]!, SKIN[r + 1]![i + 1]!)) <= length(minus(SKIN[r + 1]![i]!, SKIN[r]![i + 1]!))) { add(mat, [[r, i], [r, i + 1], [r + 1, i + 1]]); add(mat, [[r, i], [r + 1, i + 1], [r + 1, i]]); }
    else { add(mat, [[r, i], [r, i + 1], [r + 1, i]]); add(mat, [[r, i + 1], [r + 1, i + 1], [r + 1, i]]); }
  }
  return out;
})();

/** The part of a convex polygon on the left of a - b. */
function clip(poly: readonly Pt[], a: Pt, b: Pt): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const f = dx * (p[1] - a[1]) - dy * (p[0] - a[0]), g = dx * (q[1] - a[1]) - dy * (q[0] - a[0]);
    if (f >= 0) out.push(p);
    if ((f > 0 && g < 0) || (f < 0 && g > 0)) out.push([p[0] + ((q[0] - p[0]) * f) / (f - g), p[1] + ((q[1] - p[1]) * f) / (f - g)]);
  }
  return out;
}
function areaOf(p: readonly Pt[]): number {
  let sum = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  return sum / 2;
}
/** The skin's triangles seen from ahead (axis 2) or from the side (axis 0), without those edge on, wound counter-clockwise. */
interface Flat { t: Tri; q: Pt[]; order: readonly number[]; area: number; lo: Pt; hi: Pt }
const flatten = (axis: 0 | 2): Flat[] => {
  const out: Flat[] = [];
  for (const t of TRIS) {
    const q = t.p.map((p): Pt => [p[axis], p[1]]), area = areaOf(q);
    if (Math.abs(area) < 2e-6 || Math.abs(t.face[axis === 2 ? 0 : 2]) < 0.05) continue;
    out.push({ t, q, order: area > 0 ? [0, 1, 2] : [0, 2, 1], area, lo: [Math.min(q[0]![0], q[1]![0], q[2]![0]), Math.min(q[0]![1], q[1]![1], q[2]![1])], hi: [Math.max(q[0]![0], q[1]![0], q[2]![0]), Math.max(q[0]![1], q[1]![1], q[2]![1])] });
  }
  return out;
};
const FROM_AHEAD: readonly Flat[] = flatten(2);
const FROM_SIDE: readonly Flat[] = flatten(0);

/** Whether a - b lies on one edge of the outline. */
function onRim(poly: readonly Pt[], a: Pt, b: Pt): boolean {
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 1e-9) continue;
    const off = (v: Pt): number => Math.abs((q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0])) / l;
    if (off(a) < 1e-6 && off(b) < 1e-6) return true;
  }
  return false;
}
/** Convex polygons laid `proud` of the skin on side s, cut along its folds: [z, y] seen from ahead (`axis` 2, z positive outward on that side) or [d, y] from the side (`axis` 0); `wall` closes their rim down to the skin. */
function lay(m: MeshBuilder, X: At, e: number, s: number, axis: 0 | 2, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number, wall = false): void {
  for (const poly of polys) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (const f of axis === 2 ? FROM_AHEAD : FROM_SIDE) {
      if (f.hi[0] <= x0 || f.lo[0] >= x1 || f.hi[1] <= y0 || f.lo[1] >= y1) continue;
      let q: Pt[] = poly.map((p) => p);
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, f.q[f.order[k]!]!, f.q[f.order[(k + 1) % 3]!]!);
      if (q.length < 3 || Math.abs(areaOf(q)) < 2e-6) continue;
      const t = f.t, lift = (p: Pt, proud: number): Vec3 => {
        const k1 = areaOf([f.q[0]!, p, f.q[2]!]) / f.area, k2 = areaOf([f.q[0]!, f.q[1]!, p]) / f.area, k0 = 1 - k1 - k2;
        const on = (j: number): number => t.p[0]![j]! * k0 + t.p[1]![j]! * k1 + t.p[2]![j]! * k2 + proud * (t.n[0]![j]! * k0 + t.n[1]![j]! * k1 + t.n[2]![j]! * k2);
        return [X(on(0)), on(1), s * Math.max(0, on(2))];
      };
      const up = q.map((p): Vec3 => lift(p, proud));
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 5e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.face[0], t.face[1], s * t.face[2]]);
      if (wall) for (let k = 0; k < q.length; k++) {
        const a = q[k]!, b = q[(k + 1) % q.length]!, h = (k + 1) % q.length;
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-4 || !onRim(poly, a, b) || (axis === 2 && a[0] < 1e-6 && b[0] < 1e-6)) continue;
        const a0 = lift(a, -0.004), b0 = lift(b, -0.004), turn = areaOf(poly) > 0 ? 1 : -1, out: Pt = [turn * (b[1] - a[1]), -turn * (b[0] - a[0])];
        m.facets(mat, [up[k]!, a0, b0, up[k]!, b0, up[h]!], axis === 2 ? [0, out[1], s * out[0]] : [-e * out[0], out[1], 0]);
      }
    }
  }
}
const threes = (t: readonly Pt[]): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
/** A convex outline drawn in by w on every side. */
function inset(poly: readonly Pt[], w: number): Pt[] {
  const n = poly.length, turn = areaOf(poly) > 0 ? 1 : -1;
  return poly.map((p, i): Pt => {
    const a = poly[(i + n - 1) % n]!, b = poly[(i + 1) % n]!;
    const u = Math.hypot(p[0] - a[0], p[1] - a[1]), v = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const n1: Pt = [(-turn * (p[1] - a[1])) / u, (turn * (p[0] - a[0])) / u], n2: Pt = [(-turn * (b[1] - p[1])) / v, (turn * (b[0] - p[0])) / v];
    const k = w / Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
  });
}
/** An outline with its corners rounded: corner points [u, v, radius]. */
function roundCorners(corners: ReadonlyArray<readonly [number, number, number]>, n = 3): Pt[] {
  const out: Pt[] = [], k = corners.length;
  corners.forEach((c, i) => {
    const a = corners[(i + k - 1) % k]!, b = corners[(i + 1) % k]!, r = c[2];
    if (r <= 0) { out.push([c[0], c[1]]); return; }
    const la = Math.hypot(a[0] - c[0], a[1] - c[1]), lb = Math.hypot(b[0] - c[0], b[1] - c[1]);
    const p: Pt = [c[0] + ((a[0] - c[0]) * r) / la, c[1] + ((a[1] - c[1]) * r) / la], q: Pt = [c[0] + ((b[0] - c[0]) * r) / lb, c[1] + ((b[1] - c[1]) * r) / lb];
    for (let j = 0; j <= n; j++) { const t = j / n, w = (1 - t) * (1 - t), x = 2 * t * (1 - t), y = t * t; out.push([p[0] * w + c[0] * x + q[0] * y, p[1] * w + c[1] * x + q[1] * y]); }
  });
  return out;
}

// ---------------------------------------------------------------------------
// the panes

/** The middle pane's half and the quarter panes, their frames' outer edge: [z, y] from ahead, the quarter pane [d, y] from the side. */
const MIDDLE_PANE: Pt[] = roundCorners([[0, 2.0, 0], [0.468, 2.0, 0.09], [0.432, 2.735, 0.09], [0, 2.735, 0]]);
/** The wide pane drawn in by w: its front corners by z, its rear edge round the corner of the nose by d. */
const WIDE_REAR: Pt[] = [[1.08, 1.985], [1.15, 1.995], [1.18, 2.03], [1.225, 2.2], [1.26, 2.36], [1.265, 2.47], [1.225, 2.555], [1.13, 2.62], [0.99, 2.665], [0.8, 2.7], [0.62, 2.72]];
function widePane(w: number): Pt[] {
  const front = roundCorners([[0.53 + w, 2.0 + w, 0.085], [0.8, 1.995 + w, 0], [0.8, 2.733 - w, 0], [0.49 + w, 2.735 - w, 0.085]]), half = front.length / 2;
  const rear = WIDE_REAR.map((p, i): Pt => { const low = i < 3, high = i > 6, d = p[0] - (i === 0 || i > 8 ? 0 : w), y = p[1] + (low ? w : high ? -w : 0); return [skinZ(d, y), y]; });
  return [...front.slice(0, half), ...rear, ...front.slice(half)];
}
const QUARTER_PANE: Pt[] = [[1.3, 1.99], [1.64, 1.99], [1.67, 2.02], [1.665, 2.13], [1.63, 2.26], [1.57, 2.38], [1.49, 2.48], [1.41, 2.54], [1.35, 2.55], [1.3, 2.52]];
/** The cab's side window, on the right side only. */
const CAB_SIDE: Pt[] = roundCorners([[2.16, 1.84, 0.09], [3.8, 1.84, 0.09], [3.8, 2.8, 0.09], [2.16, 2.8, 0.09]]);

function glazing(m: MeshBuilder, X: At, e: number, s: number): void {
  /** A bright frame, the dark rubber in it, the pane. */
  const pane = (axis: 0 | 2, at: (w: number) => Pt[], frame: number, rubber: number): void => {
    lay(m, X, e, s, axis, "frameSilver", [at(0)], 0.006, true);
    lay(m, X, e, s, axis, "rubber", [at(frame)], 0.01);
    lay(m, X, e, s, axis, "cabGlass", [at(frame + rubber)], 0.014, true);
  };
  m.scope("middle windscreen", () => pane(2, (w) => inset(MIDDLE_PANE, w).map((p, i): Pt => (i === 0 || i === MIDDLE_PANE.length - 1 ? [0, p[1]] : p)), 0.016, 0.016));
  m.scope("side windscreen", () => pane(2, widePane, 0.016, 0.016));
  m.scope("quarter window", () => {
    pane(0, (w) => (w > 0 ? inset(QUARTER_PANE, w) : QUARTER_PANE), 0.014, 0.012);
    lay(m, X, e, s, 0, "frameSilver", [[[1.33, 2.13], [1.63, 2.13], [1.627, 2.15], [1.33, 2.15]]], 0.018);
  });
  if (s * e > 0) m.scope("cab side window", () => {
    pane(0, (w) => (w > 0 ? inset(CAB_SIDE, w) : CAB_SIDE), 0.012, 0.04);
    lay(m, X, e, s, 0, "frameSilver", [[[2.24, 1.935], [3.72, 1.935], [3.72, 1.96], [2.24, 1.96]]], 0.018);
  });
}

// ---------------------------------------------------------------------------
// the emblem: three linked rings, TEE across them with one long bar

const RING = { r: 0.15, w: 0.017, step: 0.2 };
/** Polygons [u, v] about the emblem's middle, u to the right as read. */
export interface EmblemShapes { rim: Pt[][]; field: Pt[][]; rings: Pt[][]; letters: Pt[][] }
export const EMBLEM: EmblemShapes = (() => {
  const h = RING.step / 2, far = 1;
  /** The three discs of one radius, cut where they meet: they never lie on one another. */
  const discs = (r: number): Pt[][] => [-1, 0, 1].map((k): Pt[] => {
    let p: Pt[] = Array.from({ length: 24 }, (_, i): Pt => [k * RING.step + r * Math.cos((i * Math.PI) / 12), r * Math.sin((i * Math.PI) / 12)]);
    if (k > -1) p = clip(p, [k * RING.step - h, far], [k * RING.step - h, -far]);
    if (k < 1) p = clip(p, [k * RING.step + h, -far], [k * RING.step + h, far]);
    return p;
  });
  // the parts of the rings inside their neighbours
  const rings: Pt[][] = [], r1 = RING.r, r0 = RING.r - 0.011, a0 = Math.acos(h / r1);
  for (const [k, turn] of [[-1, 0], [0, 0], [0, Math.PI], [1, Math.PI]] as ReadonlyArray<readonly [number, number]>) for (let i = 0; i < 4; i++) {
    const p = turn - a0 + (2 * a0 * i) / 4, q = turn - a0 + (2 * a0 * (i + 1)) / 4, c = k * RING.step;
    rings.push([[c + r0 * Math.cos(p), r0 * Math.sin(p)], [c + r1 * Math.cos(p), r1 * Math.sin(p)], [c + r1 * Math.cos(q), r1 * Math.sin(q)], [c + r0 * Math.cos(q), r0 * Math.sin(q)]]);
  }
  // the letters lean to the right under the bar
  const lean = (u: number, v: number): Pt => [u + v * 0.22, v];
  const bar = (u0: number, u1: number, v0: number, v1: number): Pt[] => [lean(u0, v0), lean(u1, v0), lean(u1, v1), lean(u0, v1)];
  const letters: Pt[][] = [bar(-0.385, 0.36, 0.05, 0.079), bar(-0.225, -0.187, -0.085, 0.05)];
  for (const u of [-0.06, 0.13]) letters.push(bar(u, u + 0.036, -0.085, 0.05), bar(u + 0.036, u + 0.125, -0.03, -0.004), bar(u + 0.036, u + 0.125, -0.085, -0.058));
  return { rim: discs(RING.r), field: discs(RING.r - RING.w), rings, letters };
})();
/** Whether the livery's emblem shows the rings through one another. */
function emblem(m: MeshBuilder, X: At, e: number, s: number, open: boolean): void {
  // seen from ahead the reader's right is the -Z side of a car facing +X
  const front = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, 2, mat, polys.map((p) => p.map((q): Pt => [-s * e * q[0], 1.595 + q[1]])), proud);
  m.scope("emblem", () => {
    front("emblem", EMBLEM.rim, 0.012);
    front("emblemField", EMBLEM.field, 0.017);
    if (open) front("emblem", EMBLEM.rings, 0.021);
    front("emblem", EMBLEM.letters, 0.026);
  });
}

// ---------------------------------------------------------------------------
// the lamps

const LAMP_Y = 1.42;
/** A ring of a housing: half circles at both ends of a flat middle, about (zc, y). */
function stadium(zc: number, y: number, hw: number, hh: number): Ring {
  const out: Array<[number, number]> = [], r = Math.min(hw, hh);
  for (const k of [1, -1]) for (let i = 0; i <= 5; i++) { const a = ((k > 0 ? -90 : 90) + 36 * i) * (Math.PI / 180); out.push([zc + k * (hw - r) + r * Math.cos(a), y + (hh / r) * r * Math.sin(a)]); }
  return out;
}
/** The torpedo housing of a pair of lamps, [d, middle z, half width, half height]. */
const POD: ReadonlyArray<readonly [number, number, number, number]> = [[-0.07, 0.85, 0.285, 0.148], [0.05, 0.86, 0.3, 0.156], [0.28, 0.945, 0.285, 0.152], [0.5, 1.075, 0.215, 0.132], [0.68, 1.18, 0.135, 0.1], [0.88, 1.3, 0.04, 0.04]];

/** Its back stays level, the belly rises to the tail. */
const podY = (hh: number): number => LAMP_Y + (0.156 - hh) * 0.75;

/** A round lamp facing ahead: its bright rim, the glass a little bowed. */
function lamp(m: MeshBuilder, X: At, e: number, z: number, y: number, d: number, r: number, lens: string, n = 16): void {
  const ring = (q: number): Ring => ngon(n, q, 0, z, y);
  m.sweep("lampRim", "x", ring(r), X(d + 0.07), ring(r * 0.93), X(d), false);
  const pts: Vec3[] = [], outer = ring(r * 0.93), inner = ring(r * 0.74), bowl = ring(r * 0.45);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; const p = (q: Ring, k: number, b: number): Vec3 => [X(d + b), q[k]![1], q[k]![0]]; pts.push(p(outer, i, 0), p(outer, j, 0), p(inner, j, 0.015), p(outer, i, 0), p(inner, j, 0.015), p(inner, i, 0.015)); }
  m.facets("lampRim", pts, [e, 0, 0]);
  const glass: Vec3[] = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; const p = (q: Ring, k: number, b: number): Vec3 => [X(d + b), q[k]![1], q[k]![0]]; glass.push(p(inner, i, 0.015), p(inner, j, 0.015), p(bowl, j, -0.006), p(inner, i, 0.015), p(bowl, j, -0.006), p(bowl, i, -0.006), p(bowl, i, -0.006), p(bowl, j, -0.006), [X(d - 0.012), y, z]); }
  m.facets(lens, glass, [e, 0, 0]);
}

function lamps(m: MeshBuilder, X: At, e: number, s: number): void {
  m.scope(s > 0 ? "lamps right" : "lamps left", () => {
    for (let i = 0; i + 1 < POD.length; i++) { const a = POD[i]!, b = POD[i + 1]!; m.sweep("lower", "x", stadium(s * a[1], podY(a[3]), a[2], a[3]), X(a[0]), stadium(s * b[1], podY(b[3]), b[2], b[3]), X(b[0]), false); }
    const face = POD[0]!;
    m.sweep("bezel", "x", stadium(s * face[1], LAMP_Y, face[2] + 0.012, face[3] + 0.012), X(-0.066), stadium(s * face[1], LAMP_Y, face[2] + 0.004, face[3] + 0.004), X(-0.086));
    lamp(m, X, e, s * 0.983, LAMP_Y, -0.125, 0.122, "lampHead");
    lamp(m, X, e, s * 0.716, LAMP_Y, -0.125, 0.122, "lampAmber");
    // the bracket on the inner side, the scored step on top
    const z = [s * 0.4, s * 0.58];
    block(m, "lower", Math.min(X(-0.04), X(0.04)), Math.max(X(-0.04), X(0.04)), 1.385, 1.43, Math.min(z[0]!, z[1]!), Math.max(z[0]!, z[1]!));
    block(m, "treadPlate", Math.min(X(-0.03), X(0.16)), Math.max(X(-0.03), X(0.16)), 1.572, 1.582, Math.min(s * 0.7, s * 1.0), Math.max(s * 0.7, s * 1.0));
  });
}

/** The head lamp over the windscreen in its square housing, whose sides run back into the dome. */
function topLamp(m: MeshBuilder, X: At, e: number): void {
  m.scope("top head lamp", () => {
    const y = 3.215, face = 0.63, w = 0.155, low = 3.035;
    const outline: Pt[] = roundCorners([[w, low, 0], [w, 3.372, 0.09], [-w, 3.372, 0.09], [-w, low, 0]]);
    const back = outline.map((p): Vec3 => [X(Math.max(face + 0.01, skinD(p[0], p[1]) + 0.06)), p[1], p[0]]), front = outline.map((p): Vec3 => [X(face), p[1], p[0]]);
    const pts: Vec3[] = [];
    for (let i = 1; i + 1 < front.length; i++) pts.push(front[0]!, front[i]!, front[i + 1]!);
    m.facets("eaves", pts, [e, 0, 0]);
    for (let i = 0; i + 1 < front.length; i++) {
      const a = outline[i]!, b = outline[i + 1]!, n: Vec3 = [0, a[0] - b[0], b[1] - a[1]];
      m.facets("eaves", [front[i]!, front[i + 1]!, back[i + 1]!, front[i]!, back[i + 1]!, back[i]!], n);
    }
    lamp(m, X, e, 0, y, face - 0.075, 0.13, "lampHead", 20);
    m.sweep("lampRim", "x", ngon(20, 0.138, 0, 0, y), X(face - 0.02), ngon(20, 0.138, 0, 0, y), X(face + 0.002));
  });
}

// ---------------------------------------------------------------------------
// what stands on the front

const front = (z: number, y: number, off: number): Vec3 => [skinD(z, y) - off, y, z];
function trim(m: MeshBuilder, X: At): void {
  const rod = (mat: string, a: Vec3, b: Vec3, r: number, n = 6): void => m.rod(mat, [X(a[0]), a[1], a[2]], [X(b[0]), b[1], b[2]], r, n);
  m.scope("chrome rail", () => {
    // under the windscreens on its brackets
    const zs = [-1.2, -1.08, -0.92, -0.72, -0.5, -0.25, 0, 0.25, 0.5, 0.72, 0.92, 1.08, 1.2];
    for (let i = 0; i + 1 < zs.length; i++) rod("chrome", front(zs[i]!, 1.885, 0.05), front(zs[i + 1]!, 1.885, 0.05), 0.014);
    for (const z of [-1.17, -0.72, -0.25, 0.25, 0.72, 1.17]) { const p = front(z, 1.885, 0.06); block(m, "chrome", Math.min(X(p[0]), X(p[0] + 0.07)), Math.max(X(p[0]), X(p[0] + 0.07)), 1.86, 1.91, z - 0.012, z + 0.012); }
  });
  m.scope("wipers", () => {
    // the pivots over the panes, the arms and their blades hanging down
    for (const w of [[0.65, 2.93, 0.88, 2.3], [0.0, 2.95, 0.2, 2.25], [-0.62, 2.96, -0.58, 2.2]] as ReadonlyArray<readonly [number, number, number, number]>) {
      const [z0, y0, z1, y1] = w, k = 0.42, zm = z0 + (z1 - z0) * k, ym = y0 + (y1 - y0) * k;
      rod("frameSilver", front(z0, y0, -0.02), front(z0, y0 + 0.012, 0.046), 0.021, 8);
      rod("frameSilver", front(z0, y0, 0.05), front(zm, ym, 0.05), 0.013, 5);
      rod("wiperDark", front(zm, ym, 0.045), front(z1, y1, 0.032), 0.014, 5);
    }
  });
  m.scope("grab loops", () => { for (const s of [1, -1]) { const y = 2.815, a = s * 0.36, b = s * 0.54; rod("chrome", front(a, y, 0.045), front(b, y, 0.045), 0.008, 5); for (const z of [a, b]) rod("chrome", front(z, y, 0.045), front(z, y, -0.01), 0.008, 5); } });
}

/** The round cover over the coupler's head, side view: [d, y]. */
const DRUM: Pt[] = [[-0.28, 1.245], [-0.42, 1.262], [-0.56, 1.25], [-0.68, 1.205], [-0.765, 1.12], [-REACH, 1.0], [-0.775, 0.88], [-0.69, 0.79], [-0.56, 0.757], [-0.42, 0.765], [-0.28, 0.79]];
function coupler(m: MeshBuilder, X: At, e: number): void {
  m.scope("coupler recess", () => { for (const s of [1, -1]) lay(m, X, e, s, 2, "recessDark", [roundCorners([[0, 0.69, 0], [0.49, 0.69, 0.15], [0.49, 1.1, 0.13], [0, 1.1, 0]])], 0.004); });
  m.scope("coupler cover", () => {
    const ring = DRUM.map((p): [number, number] => [X(p[0]), p[1]]), small = DRUM.map((p): [number, number] => [X(-0.52 + (p[0] + 0.52) * 0.93), 1.01 + (p[1] - 1.01) * 0.93]);
    m.sweep("drum", "z", ring, -0.33, ring, 0.33, false);
    m.sweep("drum", "z", small, -0.35, ring, -0.33); m.sweep("drum", "z", ring, 0.33, small, 0.35);
    // the coupler's neck behind it, the recess's lower lip under it
    block(m, "couplerDark", Math.min(X(-0.29), X(0.1)), Math.max(X(-0.29), X(0.1)), 0.84, 1.16, -0.2, 0.2);
  });
  m.scope("hoses", () => {
    const rod = (mat: string, a: Vec3, b: Vec3, r: number, n = 6): void => m.rod(mat, [X(a[0]), a[1], a[2]], [X(b[0]), b[1], b[2]], r, n);
    const path = (mat: string, r: number, pts: readonly Vec3[]): void => { for (let i = 0; i + 1 < pts.length; i++) rod(mat, pts[i]!, pts[i + 1]!, r); };
    // the air and heating lines beside the cover, looping under it
    path("hose", 0.03, [[-0.02, 1.1, 0.4], [-0.3, 1.13, 0.405], [-0.4, 1.02, 0.41], [-0.38, 0.78, 0.41], [-0.37, 0.56, 0.395], [-0.355, 0.4, 0.35], [-0.335, 0.28, 0.27], [-0.31, 0.24, 0.18], [-0.27, 0.29, 0.1], [-0.18, 0.42, 0.06], [-0.05, 0.56, 0.05]]);
    path("hose", 0.022, [[-0.02, 0.68, 0.3], [-0.2, 0.55, 0.33], [-0.24, 0.4, 0.3], [-0.2, 0.33, 0.2], [-0.05, 0.5, 0.14]]);
    path("hose", 0.03, [[-0.02, 0.68, -0.3], [-0.2, 0.61, -0.35], [-0.27, 0.46, -0.37], [-0.3, 0.32, -0.32], [-0.29, 0.25, -0.23], [-0.25, 0.28, -0.15], [-0.15, 0.42, -0.1], [-0.02, 0.56, -0.08]]);
    path("hose", 0.022, [[0.0, 0.7, -0.42], [-0.14, 0.52, -0.46], [-0.16, 0.36, -0.4], [-0.1, 0.32, -0.3], [0.05, 0.5, -0.2]]);
    rod("steelPale", [-0.36, 0.95, 0.41], [-0.36, 1.06, 0.41], 0.04, 8);
    // the yellow cock, the hooks at the recess's lower corners
    rod("cockYellow", [-0.3, 0.72, -0.12], [-0.42, 0.52, -0.2], 0.018, 5);
    for (const s of [1, -1]) path("rail", 0.013, [[0.0, 0.86, s * 0.53], [-0.09, 0.84, s * 0.53], [-0.09, 0.58, s * 0.53], [-0.08, 0.54, s * 0.62], [0.02, 0.6, s * 0.62]]);
  });
}

/** The louvred grille on the train's right, the riveted plate on its left, the plates' edges on the sides. */
function panels(m: MeshBuilder, X: At, e: number, s: number, hatch: boolean): void {
  const ahead = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, 2, mat, polys, proud);
  const box = (a: number, b: number, y0: number, y1: number): Pt[] => [[a, y0], [b, y0], [b, y1], [a, y1]];
  if (s * e > 0) m.scope("grille", () => {
    for (const a of [0.55, 0.78]) for (let i = 0; i < 7; i++) { const y = 0.745 + i * 0.05; ahead("grilleShade", [box(a, a + 0.19, y, y + 0.024)], 0.004); ahead("lower", [box(a - 0.004, a + 0.194, y + 0.024, y + 0.037)], 0.01); }
  });
  else if (hatch) m.scope("hatch", () => {
    ahead("seam", [box(0.555, 0.79, 0.785, 1.06)], 0.004);
    ahead("lower", [box(0.563, 0.782, 0.793, 1.052)], 0.008);
    for (const z of [0.582, 0.672, 0.763]) for (const y of [0.812, 1.033]) ahead("seam", [box(z - 0.007, z + 0.007, y - 0.007, y + 0.007)], 0.011);
  });
  m.scope("side marks", () => {
    lay(m, X, e, s, 0, "plate", [box(2.0, 2.22, 0.66, 0.705)], 0.005);
    for (const d of [2.75, 3.1]) lay(m, X, e, s, 0, "plate", [box(d, d + 0.05, 0.73, 0.76)], 0.005);
  });
}

/** Everything behind the front under the hem: the dark snowplough set back from it, its foot spread, the floor closing the cab. */
function under(m: MeshBuilder, X: At): void {
  const outline = (hw: number, d0: number, deep: number, y: number): Vec3[] => Array.from({ length: 9 }, (_, i): Vec3 => { const t = (i / 8) * (Math.PI / 2); return [d0 + deep * (1 - Math.pow(Math.cos(t), 0.8)), y, hw * Math.pow(Math.sin(t), 0.8)]; });
  const rows: Vec3[][] = [outline(1.18, 0.5, 1.0, BODY.B + 0.004), outline(1.12, 0.52, 1.0, 0.3), outline(1.14, 0.46, 1.05, 0.17), outline(1.2, 0.38, 1.1, 0.12)];
  const ends: readonly number[] = [2.15, 2.1, 2.0, 1.85];
  for (const s of [1, -1]) {
    m.scope("plough", () => {
      const p = (q: Vec3): Vec3 => [X(q[0]), q[1], s * q[2]];
      for (let r = 0; r + 1 < rows.length; r++) {
        const a: Vec3[] = [...rows[r]!, [ends[r]!, rows[r]![8]![1], rows[r]![8]![2]]], b: Vec3[] = [...rows[r + 1]!, [ends[r + 1]!, rows[r + 1]![8]![1], rows[r + 1]![8]![2]]];
        for (let i = 0; i + 1 < a.length; i++) { const e = Math.sign(X(0) - X(1)), n: Vec3 = [e * (a.length - 2 - i), 0, s * (i + 1)]; m.facets("plough", [p(a[i]!), p(a[i + 1]!), p(b[i + 1]!), p(a[i]!), p(b[i + 1]!), p(b[i]!)], n); }
      }
      // its foot and its back, so that it is no open shell
      const foot: Vec3[] = [], last = rows.length - 1, c: Vec3 = [X(ends[last]!), rows[last]![0]![1], 0], edge: Vec3[] = [...rows[last]!, [ends[last]!, rows[last]![8]![1], rows[last]![8]![2]]];
      for (let i = 0; i + 1 < edge.length; i++) foot.push(c, p(edge[i]!), p(edge[i + 1]!));
      m.facets("plough", foot, [0, -1, 0]);
      const back: Vec3[] = [];
      for (let r = 0; r + 1 < rows.length; r++) {
        const a: Vec3 = [ends[r]!, rows[r]![8]![1], rows[r]![8]![2]], b: Vec3 = [ends[r + 1]!, rows[r + 1]![8]![1], rows[r + 1]![8]![2]], a0: Vec3 = [a[0], a[1], 0], b0: Vec3 = [b[0], b[1], 0];
        back.push(p(a0), p(a), p(b), p(a0), p(b), p(b0));
      }
      m.facets("plough", back, [-Math.sign(X(0) - X(1)), 0, 0]);
    });
    m.scope("cab floor", () => {
      const fan: Vec3[] = [], c: Vec3 = [X(JOIN), BODY.B, 0], hem = SKIN[0]!;
      for (let i = 0; i + 1 < hem.length; i++) fan.push(c, [X(hem[i]![0]), BODY.B, s * hem[i]![2]], [X(hem[i + 1]![0]), BODY.B, s * hem[i + 1]![2]]);
      m.facets("under", fan, [0, -1, 0]);
      // the bulkhead over the leading bogie, where the coach body behind it is cut open
      const x = X(JOIN - 0.003), w = BODY.W - 0.002;
      m.facets("under", [[x, BODY.B, 0], [x, BODY.B, s * w], [x, 0.96, s * w], [x, BODY.B, 0], [x, 0.96, s * w], [x, 0.96, 0]], [-Math.sign(X(0) - X(1)), 0, 0]);
    });
  }
}

/** What the liveries differ in on the cab: the emblem's rings linked through one another, the marks on its sides. */
export interface NosePaint { linkedRings: boolean; hatch: boolean; sideEmblem: boolean; sideText: string }

/** A destination board, [d, y] from the side: dark frame, white panel, a few lines of print. */
export function board(on: (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number) => void, d0: number, d1: number): void {
  const at = (w: number): Pt[] => roundCorners([[d0 + w, 1.89 + w, 0.08], [d1 - w, 1.89 + w, 0.08], [d1 - w, 2.8 - w, 0.08], [d0 + w, 2.8 - w, 0.08]], 2);
  on("rubber", [at(0)], 0.006); on("frameSilver", [at(0.022)], 0.009); on("boardWhite", [at(0.042)], 0.012);
  const c = (d0 + d1) / 2, w = (d1 - d0) / 2 - 0.13;
  [0.55, 1, 0.75, 0.9, 0.6, 0.8].forEach((k, i) => { const y = 2.62 - i * 0.115; on(i === 1 ? "boardRed" : "boardInk", [[[c - w * k, y], [c + w * k, y], [c + w * k, y + 0.035], [c - w * k, y + 0.035]]], 0.015); });
}

function sideMarks(m: MeshBuilder, X: At, e: number, paint: NosePaint): void {
  const s = -e;
  const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, 0, mat, polys, proud);
  m.scope("board", () => board(on, 3.21, 3.82));
  // read from the left: on this side the train's front lies to the left
  if (paint.sideEmblem) m.scope("side emblem", () => { const k = 0.85, at = (p: readonly Pt[]): Pt[] => p.map((q): Pt => [2.44 + k * q[0], 2.28 + k * q[1]]); on("letterTee", EMBLEM.rim.map(at), 0.005); on("upper", EMBLEM.field.map(at), 0.008); on("letterTee", EMBLEM.rings.map(at), 0.011); on("letterTee", EMBLEM.letters.map(at), 0.014); });
  if (paint.sideText) m.scope("side text", () => on("lineLow", threes(strokeText(paint.sideText, 2.8, 1.0, 0.28, 0.118, 0.022, false, 0.042).map((t): Pt => [t[0], t[1]])), 0.005));
}

/** The whole cab ahead of the joint; X maps d to the model's x. */
export function drawTeeNose(m: MeshBuilder, X: At, paint: NosePaint): void {
  const e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) {
    m.scope("skin", () => { for (const t of TRIS) m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.face[0], t.face[1], s * t.face[2]]); });
    glazing(m, X, e, s);
    emblem(m, X, e, s, paint.linkedRings);
    lamps(m, X, e, s);
    panels(m, X, e, s, paint.hatch);
  }
  topLamp(m, X, e);
  trim(m, X);
  coupler(m, X, e);
  under(m, X);
  sideMarks(m, X, e, paint);
}
