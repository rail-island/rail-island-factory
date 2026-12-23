// The cab of the OBB class 4024 Talent (assets/obb-4024/SOURCES.md): measured on the two side views of
// 4024 103-6 at Judenburg (176 px/m on the side) and, with a camera fitted to the joints, on 4024 062
// (Cityjet). Heights above the rail, d metres behind the nose's tip, z across; the glass-fibre cab ends
// at a seam 3.62 m behind the tip.
//
// Four surfaces make it: the mask - lamp panel, windscreen and destination display behind one pane, a U
// that nearly fills the front; the pillar sweeping from under the mask up and back to the roof; the side
// under it with the triangular window; the lower skin, open in the middle for the coupler. The hood
// stands on the cab's roof over the display, its slotted flanks falling back over the first windows.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

export type At = (d: number) => number;
export type Paint4024 = "obb" | "cityjet";

/**
 * The coach body on the kit's slices: half width, hem, the widest line, the shoulder where the roof's
 * arc starts, the crown, the side's lean and the arc's exponent and segments (the joint's outline on
 * 4024 062: 1.41 m at 3.0 m, 1.35 m at 3.28 m, 1.28 m at 3.43 m).
 */
export const BODY = { W: 1.4625, B: 0.79, A: 0.83, Y: 0.88, S: 3.0, C: 3.85, lean: 0.975, power: 2.3, arc: 6 } as const;
/** The seam between the cab and the coach body, behind the tip. */
export const JOIN = 3.62;
/** The arc's corners on one side, [z, y]; the roof's grey starts at the third. */
const arcAt = (i: number): Pt => { const t = ((i / BODY.arc) * Math.PI) / 2, q = 2 / BODY.power; return [BODY.W * BODY.lean * Math.cos(t) ** q, BODY.S + (BODY.C - BODY.S) * Math.sin(t) ** q]; };
export const ARC: readonly Pt[] = [0, 1, 2, 3, 4, 5].map(arcAt);
/** The hem's tuck under the widest line. */
const HEM: Pt[] = [[BODY.B, 1.4335], [BODY.A, 1.453], [BODY.Y, BODY.W]];
/** The body's half width at height y, on its corners' chords. */
export function bodyZ(y: number): number {
  if (y < BODY.Y) return edgeAt(HEM, y);
  if (y <= BODY.S) return BODY.W * (1 - ((1 - BODY.lean) * (Math.max(BODY.Y, y) - BODY.Y)) / (BODY.S - BODY.Y));
  for (let i = 0; i + 1 < ARC.length; i++) {
    const a = ARC[i]!, b = ARC[i + 1]!;
    if (y <= b[1]) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
  }
  const last = ARC[ARC.length - 1]!;
  return Math.max(0, last[0] * (1 - (y - last[1]) / (BODY.C - last[1])));
}

// ---------------------------------------------------------------------------
// tables

/** The plan at the bumper: d by half width, and back. */
const PLAN: Pt[] = [[0, 0], [0.3, 0.008], [0.55, 0.03], [0.66, 0.06], [0.76, 0.13], [0.89, 0.34], [1.0, 0.57], [1.1, 0.8], [1.2, 1.06], [1.29, 1.36], [1.36, 1.72], [1.41, 2.2], [1.445, 2.8], [BODY.W, JOIN]];
const PLAN_BACK: Pt[] = PLAN.map((p): Pt => [p[1], p[0]]);
/** How far the front leans back over the plan, by height. */
const RAKE: Pt[] = [[0.79, 0.09], [0.87, 0.02], [0.96, 0], [1.2, 0.02], [1.33, 0.06], [1.45, 0.125], [1.55, 0.18], [1.67, 0.24], [1.86, 0.36]];
/** The skin's d at half width z and height y, and its half width at d and y. */
const skinD = (z: number, y: number): number => { const p = edgeAt(PLAN, z); return p + edgeAt(RAKE, y) * (1 - p / JOIN); };
function skinZ(d: number, y: number): number {
  const r = edgeAt(RAKE, y), p = (d - r) / (1 - r / JOIN);
  const z = edgeAt(PLAN_BACK, Math.max(0, p));
  return z * (1 + (bodyZ(y) / BODY.W - 1) * Math.min(1, d / JOIN));
}

/**
 * The pillar, station by station from the front's middle round the mask's foot and up its side to the
 * seam: the mask's edge, and the seam line under the mask or, from station 7, the side window's edge.
 */
const RING: Vec3[][] = [
  [[0.262, 1.69, 0], [0.18, 1.55, 0]],
  [[0.268, 1.69, 0.2], [0.184, 1.55, 0.3]],
  [[0.295, 1.697, 0.38], [0.215, 1.553, 0.52]],
  [[0.345, 1.712, 0.49], [0.275, 1.56, 0.66]],
  [[0.425, 1.745, 0.585], [0.37, 1.575, 0.78]],
  [[0.58, 1.84, 0.7], [0.53, 1.61, 0.89]],
  [[0.76, 1.99, 0.785], [0.77, 1.665, 1.0]],
  [[0.91, 2.16, 0.845], [1.0, 1.9, 1.055]],
  [[1.13, 2.35, 0.9], [1.3, 2.19, 1.095]],
  [[1.38, 2.56, 0.95], [1.62, 2.44, 1.145]],
  [[1.72, 2.82, 0.995], [1.96, 2.64, 1.2]],
  [[2.13, 3.07, 1.03], [2.37, 2.82, 1.27]],
  [[2.42, 3.19, 1.05], [2.6, 2.89, 1.31]],
  [[2.69, 3.29, 1.07], [2.84, 2.95, 1.35]],
  [[3.15, 3.42, 1.18], [3.22, 2.99, 1.4]],
  [[JOIN, ARC[2]![1], ARC[2]![0]], [JOIN, BODY.S, BODY.W * BODY.lean]],
];
/** The stations: where the window's point stands, where the pillar behind the window starts. */
const POINT = 6, POST = 12;
/** The mask's middle by row: row 0 the foot, row r the edge station r + 4. */
const MIDDLE: Pt[] = [[1.69, 0.262], [1.86, 0.36], [2.06, 0.5], [2.27, 0.67], [2.47, 0.84], [2.7, 1.06], [2.93, 1.32], [3.18, 1.64], [3.43, 2.06], [3.69, 2.64]];
/** Shares of the half width at a row; the foot's own places are the pillar's first stations. */
const SHARES: readonly number[] = [0, 0.34, 0.65, 0.84, 1];
/** The sill from the window's point back to the seam: d and height. */
const SILL: Pt[] = [[0.77, 1.665], [1.0, 1.7], [1.3, 1.745], [1.62, 1.775], [1.96, 1.8], [2.37, 1.83], [2.6, 1.85], [2.84, 1.86], [JOIN, 1.86]];

// ---------------------------------------------------------------------------
// drawing on grids

type Grid = Vec3[][];
export interface Tri { mat: string; p: Vec3[]; n: Vec3 }
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const size = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A triangle in [d, y, z] facing out of the cab; none where it has no area. */
function outward(mat: string, a: Vec3, b: Vec3, c: Vec3, out: Tri[]): void {
  const q = cross(minus(b, a), minus(c, a)), l = size(q);
  if (l < 1e-7) return;
  const mid: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  const w: Vec3 = [mid[0] - Math.max(2.2, mid[0]), mid[1] - Math.min(2.4, Math.max(1.4, mid[1])), mid[2]];
  const k = q[0] * w[0] + q[1] * w[1] + q[2] * w[2] < 0 ? -1 / l : 1 / l;
  out.push({ mat, p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k] });
}
/** The grid's cells, each split along its shorter diagonal; `paint` names the cell's colour ("" leaves it open). */
function cells(g: Grid, paint: (i: number, j: number) => string): Tri[] {
  const out: Tri[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const mat = paint(i, j);
    if (mat === "") continue;
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!;
    if (size(minus(a, c)) <= size(minus(b, d))) { outward(mat, a, b, c, out); outward(mat, a, c, d, out); }
    else { outward(mat, a, b, d, out); outward(mat, b, c, d, out); }
  }
  return out;
}
/** Triangles drawn on side s. */
function put(m: MeshBuilder, X: At, e: number, tris: readonly Tri[], s: number): void {
  for (const t of tris) m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.n[0], t.n[1], s * t.n[2]]);
}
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

/**
 * Convex polygons laid `proud` on a skin and cut along its folds. Seen from ahead (`side` 0) they are
 * [u, y], u to the viewer's right, over both halves; else [d, y] on that side alone.
 */
function lay(m: MeshBuilder, X: At, e: number, skin: readonly Tri[], side: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void {
  for (const s of side === 0 ? [1, -1] : [side]) for (const t of skin) {
    const flat = t.p.map((p): Pt => (side === 0 ? [-e * s * p[2], p[1]] : [p[0], p[1]]));
    const whole = areaOf(flat);
    if (Math.abs(whole) < 1e-6) continue;
    const u0 = Math.min(flat[0]![0], flat[1]![0], flat[2]![0]), u1 = Math.max(flat[0]![0], flat[1]![0], flat[2]![0]);
    const v0 = Math.min(flat[0]![1], flat[1]![1], flat[2]![1]), v1 = Math.max(flat[0]![1], flat[1]![1], flat[2]![1]);
    const turned: Pt[] = whole > 0 ? flat : [flat[0]!, flat[2]!, flat[1]!];
    for (const poly of polys) {
      if (poly.every((p) => p[0] <= u0) || poly.every((p) => p[0] >= u1) || poly.every((p) => p[1] <= v0) || poly.every((p) => p[1] >= v1)) continue;
      let q: Pt[] = poly.map((p) => p);
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, turned[k]!, turned[(k + 1) % 3]!);
      if (q.length < 3 || Math.abs(areaOf(q)) < 1e-6) continue;
      const up = q.map((p): Vec3 => {
        const k1 = areaOf([flat[0]!, p, flat[2]!]) / whole, k2 = areaOf([flat[0]!, flat[1]!, p]) / whole, k0 = 1 - k1 - k2;
        const a = t.p[0]!, b = t.p[1]!, c = t.p[2]!;
        return [
          X(a[0] * k0 + b[0] * k1 + c[0] * k2 + t.n[0] * proud),
          a[1] * k0 + b[1] * k1 + c[1] * k2 + t.n[1] * proud,
          s * (a[2] * k0 + b[2] * k1 + c[2] * k2 + t.n[2] * proud),
        ];
      });
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * t.n[2]]);
    }
  }
}
const threes = (t: readonly Pt[]): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
const disc = (u: number, v: number, r: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + r * Math.cos((i / n) * 2 * Math.PI), v + r * Math.sin((i / n) * 2 * Math.PI)]);

/** The railway's letters as triangles centred on u = 0, foot at 0: OBB, two strokes leaning over the O. */
export function railwayLetters(h: number): Pt[] {
  const w = h * 0.8, gap = h * 0.2, k = h * 0.17, x0 = -strokeWidth("OBB", w, gap) / 2;
  const out = strokeText("OBB", x0, 0, h, w, gap, false, k).map((t): Pt => [t[0], t[1]]);
  for (const q of [0.36, 0.68]) {
    const a = x0 + w * q, y0 = h * 1.03, y1 = h * 1.26, l = h * 0.12, b = h * 0.1;
    out.push([a, y0], [a + b, y0], [a + b + l, y1], [a, y0], [a + b + l, y1], [a + l, y1]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// the surfaces

/** A place on the mask: share f of the half width (either sign), row r. */
function maskPoint(f: number, r: number): Vec3 {
  const a = Math.min(1, Math.abs(f)), sign = f < 0 ? -1 : 1;
  const at = (k: number): Vec3 => {
    if (k === 0) {
      // the foot runs along the pillar's first stations
      let i = 0;
      while (i + 2 < SHARES.length && a > SHARES[i + 1]!) i++;
      return mix(RING[i]![0]!, RING[i + 1]![0]!, (a - SHARES[i]!) / (SHARES[i + 1]! - SHARES[i]!));
    }
    const g = RING[k + 4]![0]!, c = MIDDLE[k]!, q = a * a;
    return [c[1] + (g[0] - c[1]) * q, c[0] + (g[1] - c[0]) * q, g[2] * a];
  };
  const i = Math.max(0, Math.min(MIDDLE.length - 2, Math.floor(r)));
  const p = mix(at(i), at(i + 1), r - i);
  return [p[0], p[1], p[2] * sign];
}
const MASK: readonly Tri[] = cells(MIDDLE.map((_, k) => SHARES.map((f) => maskPoint(f, k))), () => "maskBlack");

/** The pillar's cross-lines: the mask's edge, the rim's width beside it, two points over its round, the lower edge. */
const PILLAR: Grid = RING.map((row, i): Vec3[] => {
  const g = row[0]!, w = row[1]!, p = RING[Math.max(0, i - 1)]!, q = RING[Math.min(RING.length - 1, i + 1)]!;
  const n = cross(minus(w, g), minus(mix(q[0]!, q[1]!, 0.5), mix(p[0]!, p[1]!, 0.5))), l = size(n) || 1, k = n[2] < 0 || (i === 0 && n[0] > 0) ? -1 / l : 1 / l;
  const rise = i <= 5 ? 0.012 : i === RING.length - 1 ? 0 : 0.035, rim = Math.min(0.5, 0.075 / size(minus(w, g)));
  const at = (t: number): Vec3 => { const c = mix(g, w, t), b = 4 * t * (1 - t) * rise * k; return [c[0] + n[0] * b, c[1] + n[1] * b, Math.max(0, c[2] + n[2] * b)]; };
  if (i === RING.length - 1) {
    // on the coach's own corners at the seam
    const c = ARC[1]!, j: Vec3 = [JOIN, c[1], c[0]];
    return [g, mix(g, j, 0.35), j, mix(j, w, 0.5), w];
  }
  return [g, at(rim), at(0.45), at(0.75), w];
});

/** The side from the sill up to the window's edge, from the window's point to the seam. */
const SIDE: Grid = RING.slice(POINT).map((row): Vec3[] => {
  const w = row[1]!, y = edgeAt(SILL, w[0]), foot: Vec3 = [w[0], y, skinZ(w[0], y)];
  const join = w[0] >= JOIN - 1e-9;
  return [0, 0.35, 0.7, 1].map((t): Vec3 => { const p = mix(foot, w, t); return join ? [p[0], p[1], bodyZ(p[1])] : [p[0], p[1], p[2] + 4 * t * (1 - t) * 0.025]; });
});
/** The side's cells: the triangular window's field, then the pillar behind it. */
const SIDE_SKIN: readonly Tri[] = cells(SIDE, (i) => (i < POST - POINT ? "cabField" : "cabPost"));

/** The Cityjet's lower colours by d: the red's top, the orange between them. */
const LOW_TOP: Pt[] = [[0, 1.33], [0.3, 1.36], [JOIN, 1.76]];
const ORANGE_TOP: Pt[] = [[0, 1.26], [0.3, 1.28], [JOIN, 1.45]];
const ORANGE_FOOT: Pt[] = [[0, 1.0], [JOIN, 1.14]];
/** Beyond the corner of the coupler's opening the skin runs down to the hem; between the corners it ends at the opening's head. */
const MOUTH = 3, MOUTH_Y = 1.33;
const LOWER: Grid = RING.map((row, i): Vec3[] => {
  const front = i < POINT, w = row[1]!;
  const d = w[0], top: Vec3 = i <= POINT ? w : [d, edgeAt(SILL, d), skinZ(d, edgeAt(SILL, d))];
  const at = (y: number): Vec3 => (front ? [skinD(w[2], y), y, w[2]] : [d, y, i === RING.length - 1 ? bodyZ(y) : skinZ(d, y)]);
  const head = i <= MOUTH ? MOUTH_Y : edgeAt(LOW_TOP, d), mid = (head + top[1]) / 2;
  return [at(BODY.B), at(0.9), at(edgeAt(ORANGE_FOOT, d)), at(edgeAt(ORANGE_TOP, d)), at(head), front ? at(mid) : mix(at(head), top, 0.5), top];
});
const LOW_PAINT: readonly string[] = ["cabRed", "cabRed", "cabOrange", "cabRed", "cabUpper", "cabUpper"];
const LOWER_SKIN: readonly Tri[] = cells(LOWER, (i, j) => (i < MOUTH && j < 4 ? "" : LOW_PAINT[j]!));

/** The roof between the display's head and the seam. */
const ROOF: Grid = [0, 1, 2].map((k): Vec3[] => SHARES.map((f): Vec3 => {
  if (k === 0) return maskPoint(f, MIDDLE.length - 1);
  if (k === 1) return [3.15, 3.42 + 0.38 * (1 - f ** 2.3) ** (1 / 2.3), 1.18 * f];
  const z = ARC[2]![0] * f;
  // on the chords of the coach's own arc
  let i = 2;
  while (i + 1 < ARC.length && ARC[i + 1]![0] > z) i++;
  const a = ARC[i]!, b: Pt = i + 1 < ARC.length ? ARC[i + 1]! : [0, BODY.C];
  return [JOIN, a[1] + ((b[1] - a[1]) * (a[0] - z)) / (a[0] - b[0]), z];
}));

function surfaces(m: MeshBuilder, X: At, e: number): void {
  const pillar = cells(PILLAR, (_, j) => (j === 0 ? "cabRim" : "cabUpper"));
  for (const s of [1, -1]) {
    m.scope("front screen", () => put(m, X, e, MASK, s));
    m.scope("pillar", () => put(m, X, e, pillar, s));
    m.scope("cab side", () => put(m, X, e, SIDE_SKIN, s));
    m.scope("skin", () => put(m, X, e, LOWER_SKIN, s));
    m.scope("cab roof", () => put(m, X, e, cells(ROOF, () => "hoodG"), s));
    m.scope("cab floor", () => {
      const back: Vec3 = [X(JOIN), BODY.B, 0];
      for (let i = MOUTH; i + 1 < LOWER.length; i++) {
        const p = LOWER[i]![0]!, q = LOWER[i + 1]![0]!;
        m.facets("under", [[X(p[0]), p[1], s * p[2]], [X(q[0]), q[1], s * q[2]], back], [0, -1, 0]);
      }
      // the coupler's opening: its cheeks, head and back wall
      const c = LOWER[MOUTH]!, z = c[0]![2], w = 0.95;
      m.facets("under", [[X(c[0]![0]), BODY.B, s * z], [X(w), BODY.B, s * z], back, [X(w), BODY.B, s * z], [X(w), BODY.B, 0], back], [0, -1, 0]);
      const wall = (a: Vec3, b: Vec3, n: Vec3): void => {
        // a - b its front edge, straight back to w
        const A: Vec3 = [X(a[0]), a[1], s * a[2]], B: Vec3 = [X(b[0]), b[1], s * b[2]], C: Vec3 = [X(w), b[1], s * b[2]], D: Vec3 = [X(w), a[1], s * a[2]];
        m.facets("recess", [A, B, C, A, C, D], n);
      };
      for (let j = 0; j < 4; j++) wall(c[j]!, c[j + 1]!, [0, 0, -s]);
      for (let i = 0; i < MOUTH; i++) wall(LOWER[i]![4]!, LOWER[i + 1]![4]!, [0, -1, 0]);
      m.facets("recess", [[X(w), BODY.B, 0], [X(w), BODY.B, s * z], [X(w), MOUTH_Y, s * z], [X(w), BODY.B, 0], [X(w), MOUTH_Y, s * z], [X(w), MOUTH_Y, 0]], [e, 0, 0]);
    });
  }
  m.scope("seams", () => {
    // the thin line round under the mask to the window's point, and the seam behind the cab
    for (const s of [1, -1]) {
      const line = (mat: string, a: Vec3, b: Vec3, r: number): void => m.rod(mat, [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], r, 4);
      for (let i = 0; i < POINT; i++) line("cabSeam", RING[i]![1]!, RING[i + 1]![1]!, 0.007);
      const down = [...LOWER[RING.length - 1]!, ...SIDE[SIDE.length - 1]!.slice(1), PILLAR[RING.length - 1]![2]!, PILLAR[RING.length - 1]![0]!];
      for (let i = 0; i + 1 < down.length; i++) line("cabSeam", down[i]!, down[i + 1]!, 0.013);
      for (let i = POST; i + 1 < RING.length; i++) line("cabSeam", RING[i]![1]!, RING[i + 1]![1]!, 0.006);
    }
  });
}

// ---------------------------------------------------------------------------
// what lies on the front and the sides

function frontGear(m: MeshBuilder, X: At, e: number): void {
  /** A strip over the mask between rows a(f) and b(f), from share f0 to f1, in convex pieces. */
  const patch = (f0: number, f1: number, a: (f: number) => number, b: (f: number) => number, n: number): Pt[][] => Array.from({ length: n }, (_, i): Pt[] => {
    const p = f0 + ((f1 - f0) * i) / n, q = f0 + ((f1 - f0) * (i + 1)) / n;
    return [[p, a(p)], [q, a(q)], [q, b(q)], [p, b(p)]].map((c): Pt => { const t = maskPoint(c[0]!, c[1]!); return [t[2], t[1]]; });
  });
  const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, MASK, 0, mat, polys, proud);
  m.scope("lamp panel", () => {
    // the ribbed panel behind the glass, rounded with the mask's foot, plain round the lamps
    const foot = (f: number): number => 0.55 + 1.0 * Math.max(0, Math.abs(f) - 0.62) / 0.28;
    on("lampPanel", patch(-0.88, 0.88, foot, () => 2.72, 8), 0.004);
    for (let k = 0; k < 9; k++) {
      const r = 0.72 + k * 0.215, w = Math.min(0.84, 0.62 + Math.max(0, r - 0.55) * 0.28), l = k >= 5 ? 0.42 : w;
      on("lampRib", patch(-l, l, () => r, () => r + 0.085, 3), 0.007);
    }
    for (const u of [-1, 1]) {
      on("lampPlate", [disc(u * 0.665, 2.075, 0.088, 14)], 0.008); on("lampHead", [disc(u * 0.665, 2.075, 0.068, 14)], 0.012);
      on("lampPlate", [disc(u * 0.45, 2.085, 0.066, 12)], 0.008); on("lampRed", [disc(u * 0.45, 2.085, 0.05, 12)], 0.012);
    }
  });
  m.scope("windscreen", () => {
    on("screenGlass", patch(-0.86, 0.86, (f) => 3.2 + 0.1 * f * f, () => 6.35, 6), 0.004);
    // the sun blind let down behind it
    on("blind", patch(-0.83, 0.83, () => 5.55, () => 6.27, 6), 0.007);
  });
  m.scope("destination", () => {
    on("displayPane", patch(-0.95, 0.95, () => 7.12, () => 8.86, 8), 0.004);
    const text = "GRAZ HBF", w = 0.085, gap = 0.032;
    on("displayLit", threes(strokeText(text, -strokeWidth(text, w, gap) / 2, 3.245, 0.115, w, gap, false, 0.022).map((t): Pt => [t[0], t[1]])), 0.008);
    on("lampPlate", [disc(0, 3.5, 0.07, 12)], 0.008); on("lampHead", [disc(0, 3.5, 0.058, 12)], 0.012);
  });
  m.scope("wiper", () => {
    // one arm from the panel's head to the viewer's right, the blade upright across its end
    const at = (u: number, y: number, proud: number): Vec3 => {
      // the mask's row at (u, y), then off the glass
      let r = 0;
      for (let k = 0; k < 24; k++) { const c = maskPoint(0.5, r)[2] * 2, q = maskPoint(Math.min(1, Math.abs(u) / c), r); r = Math.max(0, Math.min(8.9, r + (y - q[1]) / 0.24)); }
      const c = maskPoint(0.5, r)[2] * 2, p = maskPoint(Math.min(1, Math.abs(u) / c), r);
      return [X(p[0] - proud * 0.8), p[1] + proud * 0.6, -e * u];
    };
    const joint = at(0.57, 2.69, 0.06);
    m.rod("wiper", at(-0.05, 2.23, 0.0), at(-0.05, 2.23, 0.07), 0.05, 8);
    m.rod("wiper", at(-0.05, 2.23, 0.06), joint, 0.016, 4);
    m.rod("wiper", at(0.02, 2.19, 0.05), at(0.53, 2.6, 0.06), 0.011, 4);
    m.rod("wiper", at(0.47, 2.36, 0.03), joint, 0.016, 4); m.rod("wiper", joint, at(0.7, 2.98, 0.03), 0.016, 4);
  });
}

function sideGear(m: MeshBuilder, X: At, e: number, paint: Paint4024, number: string): void {
  /** A letter's triangles read from the left, centred at d. */
  const read = (s: number, tris: readonly Pt[], d: number, y: number): Pt[][] => threes(tris.map((t): Pt => [d - s * e * t[0], y + t[1]]));
  for (const s of [1, -1]) {
    m.scope("cab side pane", () => {
      // the pane rises with the pillar; the opening light in its upper rear corner
      lay(m, X, e, SIDE_SKIN, s, "cabGlass", [[[1.27, 1.785], [2.55, 1.885], [2.55, 2.81], [2.36, 2.75], [1.96, 2.57], [1.62, 2.365], [1.3, 2.11], [1.27, 2.08]]], 0.004);
      const bar = (a: Pt, b: Pt, w: number): Pt[] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k: Pt = [(-(b[1] - a[1]) * w) / l / 2, ((b[0] - a[0]) * w) / l / 2]; return [[a[0] + k[0], a[1] + k[1]], [b[0] + k[0], b[1] + k[1]], [b[0] - k[0], b[1] - k[1]], [a[0] - k[0], a[1] - k[1]]]; };
      const q: Pt[] = [[2.5, 2.755], [2.02, 2.565], [2.02, 2.19], [2.5, 2.27]];
      lay(m, X, e, SIDE_SKIN, s, "paneFrame", [bar([2.52, 2.765], [2.0, 2.555], 0.035), bar(q[1]!, q[2]!, 0.045), bar([2.0, 2.185], [2.52, 2.275], 0.045), bar(q[3]!, q[0]!, 0.045)], 0.009);
    });
    m.scope("cab marks", () => {
      const w = 0.05, gap = 0.018;
      lay(m, X, e, LOWER_SKIN, s, "cabNumber", read(s, strokeText(number, -strokeWidth(number, w, gap) / 2, 0, 0.1, w, gap, false, 0.014).map((t): Pt => [t[0], t[1]]), 1.62, 1.19), 0.004);
      if (paint === "cityjet") lay(m, X, e, SIDE_SKIN, s, "cabLetters", read(s, railwayLetters(0.25), 3.07, 1.92), 0.004);
      // the driver's bell and the hatch beside it, the jacking marks over the bogie
      lay(m, X, e, LOWER_SKIN, s, "hatchPale", [[[2.86, 1.56], [2.92, 1.56], [2.92, 1.72], [2.86, 1.72]]], 0.004);
      lay(m, X, e, LOWER_SKIN, s, "seamRed", [[[3.05, 1.5], [3.21, 1.5], [3.21, 1.51], [3.05, 1.51]], [[3.05, 1.67], [3.21, 1.67], [3.21, 1.68], [3.05, 1.68]], [[3.05, 1.51], [3.06, 1.51], [3.06, 1.67], [3.05, 1.67]], [[3.2, 1.51], [3.21, 1.51], [3.21, 1.67], [3.2, 1.67]]], 0.004);
      lay(m, X, e, LOWER_SKIN, s, "cabNumber", [[[2.36, 0.93], [2.62, 0.93], [2.62, 0.945], [2.36, 0.945]], [[2.46, 0.96], [2.52, 0.96], [2.52, 1.0], [2.46, 1.0]]], 0.004);
      // the notch in the hem over the bogie's damper
      lay(m, X, e, LOWER_SKIN, s, "recess", [[[2.78, 0.8], [3.4, 0.8], [3.27, 1.0], [2.93, 1.0]]], 0.004);
    });
    m.scope("camera", () => {
      // the pod that looks back along the train
      const y = 2.83, z = 1.46, at = (d: number, ry: number, rz: number): Vec3[] => Array.from({ length: 8 }, (_, i): Vec3 => { const a = (i / 8) * 2 * Math.PI; return [X(d), y + ry * Math.sin(a), s * (z + rz * Math.cos(a))]; });
      const rings = [at(2.86, 0.025, 0.02), at(2.93, 0.062, 0.05), at(3.02, 0.075, 0.062), at(3.14, 0.062, 0.055)];
      for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) {
        const a = rings[k]![i]!, b = rings[k]![(i + 1) % 8]!, c = rings[k + 1]![(i + 1) % 8]!, d = rings[k + 1]![i]!, g = ((i + 0.5) / 8) * 2 * Math.PI;
        m.facets("cameraPod", [a, b, c, a, c, d], [0, Math.sin(g), s * Math.cos(g)]);
      }
      for (const [k, n] of [[0, 1], [3, -1]] as Pt[]) { const r = rings[k]!, pts: Vec3[] = []; for (let i = 1; i < 7; i++) pts.push(r[0]!, r[i]!, r[i + 1]!); m.facets(k === 0 ? "cameraPod" : "maskBlack", pts, [n * e, 0, 0]); }
    });
  }
  // the letters under the mask
  m.scope("front letters", () => lay(m, X, e, LOWER_SKIN, 0, "logo", threes(railwayLetters(0.14).map((t): Pt => [t[0], t[1] + 1.365])), 0.004));
}

// ---------------------------------------------------------------------------
// the hood on the roof

/** The hood from its foot over the display up to its deck, round from the middle to the seam. */
const HOOD: Grid = [
  [[2.655, 3.685, 0], [2.73, 3.845, 0], [2.89, 3.975, 0], [3.14, 4.075, 0], [3.42, 4.12, 0]],
  [[2.67, 3.62, 0.42], [2.745, 3.825, 0.41], [2.9, 3.965, 0.4], [3.14, 4.07, 0.38], [3.42, 4.12, 0.37]],
  [[2.695, 3.47, 0.76], [2.775, 3.765, 0.745], [2.93, 3.93, 0.715], [3.16, 4.05, 0.67], [3.42, 4.11, 0.62]],
  [[2.74, 3.33, 1.0], [2.85, 3.68, 0.985], [3.0, 3.86, 0.945], [3.2, 4.0, 0.885], [3.43, 4.085, 0.81]],
  [[3.1, 3.395, 1.165], [3.13, 3.65, 1.115], [3.19, 3.835, 1.045], [3.3, 3.985, 0.965], [3.48, 4.075, 0.865]],
  [[3.66, 3.455, 1.235], [3.66, 3.69, 1.13], [3.66, 3.85, 1.05], [3.66, 3.99, 0.98], [3.66, 4.06, 0.9]],
];
/** The flank's upper edge behind the hood, and its slots: d at the foot (from, to) and at the head, the head's height. */
const FIN: Pt[] = [[3.7, 4.05], [4.17, 4.045], [4.75, 3.98], [5.24, 3.87], [5.85, 3.71], [6.36, 3.56]];
const SLOTS: ReadonlyArray<readonly number[]> = [
  [3.77, 4.05, 3.87, 4.15, 3.99], [4.15, 4.39, 4.25, 4.49, 3.97], [4.46, 4.62, 4.56, 4.72, 3.935], [4.72, 4.85, 4.82, 4.95, 3.895], [4.95, 5.06, 5.03, 5.14, 3.86],
  [5.16, 5.26, 5.23, 5.33, 3.815], [5.36, 5.45, 5.42, 5.51, 3.77], [5.54, 5.61, 5.59, 5.66, 3.73], [5.7, 5.76, 5.74, 5.8, 3.695],
];
const FIN_FOOT = 3.6;
/** The flank leans in: its half width by height. */
const finZ = (y: number): number => 1.205 - ((y - 3.53) * 0.3) / 0.53;

function hood(m: MeshBuilder, X: At, e: number): void {
  const skin = cells(HOOD, () => "hoodG");
  for (const s of [1, -1]) {
    m.scope("hood", () => put(m, X, e, skin, s));
    m.scope("hood bolts", () => {
      for (let i = 1; i < 5; i++) {
        const p = mix(HOOD[i]![0]!, HOOD[i]![1]!, 0.35), out: Vec3 = i > 3 ? [0, 0.4, 0.9] : [-0.8 + i * 0.12, 0.5, i * 0.2], k = 0.025 / Math.hypot(out[0], out[1], out[2]);
        m.rod("bolt", [X(p[0]), p[1], s * p[2]], [X(p[0] + out[0] * k), p[1] + out[1] * k, s * (p[2] + out[2] * k)], 0.018, 6);
      }
    });
  }
  m.scope("hood deck", () => {
    const top = HOOD.map((r) => r[r.length - 1]!), back = 3.72;
    const flat = (mat: string, p: readonly Vec3[], n: Vec3): void => { const pts: Vec3[] = []; for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!); m.facets(mat, pts, n); };
    for (const s of [1, -1]) {
      const at = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]];
      for (let i = 0; i + 1 < top.length; i++) flat("hoodG", [at(top[i]!), at(top[i + 1]!), [X(3.66), top[i + 1]![1], s * top[i + 1]![2]], [X(3.66), top[i]![1], s * top[i]![2]]], [0, 1, 0]);
      // the hood's open end is closed by a dark wall
      const w = HOOD[HOOD.length - 1]!;
      flat("recess", [[X(3.66), 3.5, 0], ...w.map(at), ...[3, 2, 1, 0].map((i): Vec3 => [X(3.66), top[i]![1], s * top[i]![2]])], [-e, 0, 0]);
    }
    // the radiator behind it between the flanks, aerials on the deck
    block(m, "radiator", Math.min(X(3.72), X(4.5)), Math.max(X(3.72), X(4.5)), 3.6, 4.0, -0.84, 0.84);
    for (let k = 0; k < 6; k++) block(m, "recess", Math.min(X(back + 0.08 + k * 0.12), X(back + 0.14 + k * 0.12)), Math.max(X(back + 0.08 + k * 0.12), X(back + 0.14 + k * 0.12)), 3.99, 4.008, -0.76, 0.76);
    for (const [d, z, w] of [[3.54, 0, 0.16], [3.55, 0.45, 0.22], [3.55, -0.45, 0.22]] as Vec3[]) block(m, "recess", Math.min(X(d - 0.05), X(d + 0.06)), Math.max(X(d - 0.05), X(d + 0.06)), 4.07, z === 0 ? 4.17 : 4.135, z - w, z + w);
  });
  m.scope("hood grille", () => {
    // the slot across the hood's front, its lamps and bars
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, skin, 0, mat, polys, proud);
    on("recess", [[[-0.64, 3.79], [0.64, 3.79], [0.56, 3.93], [-0.56, 3.93]], [[-0.7, 3.79], [-0.64, 3.79], [-0.56, 3.93]], [[0.64, 3.79], [0.7, 3.79], [0.56, 3.93]]], 0.004);
    for (const u of [-0.26, 0, 0.26]) on("bolt", [[[u - 0.006, 3.795], [u + 0.006, 3.795], [u + 0.006, 3.925], [u - 0.006, 3.925]]], 0.007);
    for (const u of [-0.43, 0.43]) { on("lampPlate", [disc(u, 3.862, 0.064, 12)], 0.007); on("hornCup", [disc(u, 3.862, 0.03, 8)], 0.011); }
  });
  for (const s of [1, -1]) m.scope("hood flank", () => {
    // one plate with open slots: bars closed on every side
    const t = 0.03;
    const bar = (mat: string, p: ReadonlyArray<Pt>): void => {
      const out = p.map((q): Vec3 => [X(q[0]), q[1], s * finZ(q[1])]), inn = p.map((q): Vec3 => [X(q[0]), q[1], s * (finZ(q[1]) - t)]);
      m.facets(mat, [out[0]!, out[1]!, out[2]!, out[0]!, out[2]!, out[3]!], [0, 0.49, s * 0.87]);
      m.facets(mat, [inn[0]!, inn[1]!, inn[2]!, inn[0]!, inn[2]!, inn[3]!], [0, -0.49, -s * 0.87]);
      const cx = (p[0]![0] + p[1]![0] + p[2]![0] + p[3]![0]) / 4, cy = (p[0]![1] + p[1]![1] + p[2]![1] + p[3]![1]) / 4;
      for (let i = 0; i < 4; i++) {
        const a = p[i]!, b = p[(i + 1) % 4]!, nd = b[1] - a[1], ny = -(b[0] - a[0]), l = Math.hypot(nd, ny);
        if (l < 1e-6) continue;
        const k = nd * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0 ? -1 / l : 1 / l, j = (i + 1) % 4;
        m.facets(mat, [out[i]!, out[j]!, inn[j]!, out[i]!, inn[j]!, inn[i]!], [-e * nd * k, ny * k, 0]);
      }
    };
    const top = (d: number): number => edgeAt(FIN, d);
    bar("finG", [[3.66, 3.52], [6.36, 3.52], [6.2, FIN_FOOT], [3.66, FIN_FOOT]]);
    // posts between the slots, over each slot the rail under the flank's edge
    const cuts = [[3.66, 3.66, 3.66, 3.66, 4.0], ...SLOTS.map((q) => q.map((v) => v)), [5.84, 5.84, 5.86, 5.86, 3.7]];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i]!, b = cuts[i + 1]!;
      bar("finG", [[a[1]!, FIN_FOOT], [b[0]!, FIN_FOOT], [b[2]!, top(b[2]!)], [a[3]!, top(a[3]!)]]);
      if (i + 1 < cuts.length - 1) bar("finG", [[b[2]!, b[4]!], [b[3]!, b[4]!], [b[3]!, top(b[3]!)], [b[2]!, top(b[2]!)]]);
    }
    bar("finG", [[5.84, FIN_FOOT], [6.2, FIN_FOOT], [6.06, top(6.06)], [5.86, top(5.86)]]);
  });
}

// ---------------------------------------------------------------------------
// the plough and the coupler

/** The blade by half width: its lip's d, and how deep it is hollowed. */
const BLADE: Vec3[] = [[0, 0.1, 0.16], [0.45, 0.17, 0.18], [0.85, 0.34, 0.22], [1.15, 0.56, 0.27], [1.36, 0.74, 0.3]];

function plough(m: MeshBuilder, X: At, e: number): void {
  // the section: the upper lip, the hollow, the foot, closed behind
  const section = (z: Vec3): Pt[] => {
    const d = z[1], k = z[2];
    return [[d, 0.775], [d + k * 0.55, 0.69], [d + k, 0.56], [d + k * 0.95, 0.43], [d + k * 0.5, 0.32], [d - 0.02, 0.22], [d + 0.12, 0.22], [d + k + 0.14, 0.4], [d + k + 0.14, 0.775]];
  };
  for (const s of [1, -1]) m.scope("plough", () => {
    for (let i = 0; i + 1 < BLADE.length; i++) {
      const za = BLADE[i]!, zb = BLADE[i + 1]!, a = section(za), b = section(zb);
      for (let k = 0; k < a.length; k++) {
        const j = (k + 1) % a.length, p = a[k]!, q = a[j]!, r = b[j]!, t = b[k]!;
        const nd = -(q[1] - p[1]), ny = q[0] - p[0], l = Math.hypot(nd, ny) || 1;
        // the section runs from the lip down and round: outward lies to its right
        const pts: Vec3[] = [[X(p[0]), p[1], s * za[0]], [X(q[0]), q[1], s * za[0]], [X(r[0]), r[1], s * zb[0]], [X(p[0]), p[1], s * za[0]], [X(r[0]), r[1], s * zb[0]], [X(t[0]), t[1], s * zb[0]]];
        m.facets(k < 5 ? "plough" : "ploughDark", pts, [(e * nd) / l, -ny / l, 0]);
      }
    }
    // the end, and the side plate back to the bogie, its rear edge hollowed round the wheel
    const z = BLADE[BLADE.length - 1]!, end = section(z), pts: Vec3[] = [];
    const mid: Pt = [z[1] + z[2] + 0.1, 0.5];
    for (let k = 0; k < end.length; k++) { const p = end[k]!, q = end[(k + 1) % end.length]!; pts.push([X(mid[0]), mid[1], s * z[0]], [X(p[0]), p[1], s * z[0]], [X(q[0]), q[1], s * z[0]]); }
    m.facets("plough", pts, [0, 0, s]);
    const d0 = z[1] + 0.42, plate: Pt[] = [[d0, 0.775], [1.98, 0.785], [1.93, 0.66], [1.87, 0.52], [1.88, 0.4], [1.95, 0.31], [d0, 0.27]];
    const zo = (d: number): number => 1.36 - Math.max(0, d - d0) * 0.03;
    const o: Vec3[] = [], n: Vec3[] = [];
    for (let i = 1; i + 1 < plate.length; i++) for (const k of [0, i, i + 1]) { const p = plate[k]!; o.push([X(p[0]), p[1], s * zo(p[0])]); n.push([X(p[0]), p[1], s * (zo(p[0]) - 0.05)]); }
    m.facets("plough", o, [0, 0, s]); m.facets("ploughDark", n, [0, 0, -s]);
    for (let i = 0; i < plate.length; i++) {
      const p = plate[i]!, q = plate[(i + 1) % plate.length]!, nd = q[1] - p[1], ny = -(q[0] - p[0]), l = Math.hypot(nd, ny);
      const k = nd * ((p[0] + q[0]) / 2 - 1.5) + ny * ((p[1] + q[1]) / 2 - 0.54) < 0 ? -1 / l : 1 / l;
      const A: Vec3 = [X(p[0]), p[1], s * zo(p[0])], B: Vec3 = [X(q[0]), q[1], s * zo(q[0])], C: Vec3 = [X(q[0]), q[1], s * (zo(q[0]) - 0.05)], D: Vec3 = [X(p[0]), p[1], s * (zo(p[0]) - 0.05)];
      m.facets("ploughDark", [A, B, C, A, C, D], [-e * nd * k, ny * k, 0]);
    }
  });
  // the frame it hangs on, solid back to the bogie
  m.scope("plough frame", () => { const x = [X(0.95), X(2.45)]; block(m, "under", Math.min(x[0]!, x[1]!), Math.max(x[0]!, x[1]!), 0.36, BODY.B - 0.004, -0.95, 0.95);
    // the air horn's and lubricator's cases behind the blade
    for (const s of [1, -1]) { const d = [X(2.06), X(2.34)], z = [s * 0.95, s * 1.33]; block(m, "caseDark", Math.min(d[0]!, d[1]!), Math.max(d[0]!, d[1]!), 0.46, BODY.B - 0.01, Math.min(z[0]!, z[1]!), Math.max(z[0]!, z[1]!)); m.rod("rubberSpring", [X(2.2), 0.47, s * 1.2], [X(2.4), 0.3, s * 1.1], 0.02, 5); }
  });
}

function coupler(m: MeshBuilder, X: At): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("coupler", () => {
    // the Scharfenberg head on its shank, the cone and the cup on its face, the electric couplings beside it
    m.sweep("couplerDark", "x", ngon(8, 0.09, 0, 0, 1.02), Math.min(X(0.96), X(-0.1)), ngon(8, 0.09, 0, 0, 1.02), Math.max(X(0.96), X(-0.1)));
    cube("couplerDark", -0.2, 0.1, 0.86, 1.18, -0.24, 0.24); cube("couplerSteel", -0.32, -0.2, 0.86, 1.2, -0.25, 0.25);
    m.rod("couplerSteel", [X(-0.32), 1.02, 0.12], [X(-0.35), 1.02, 0.12], 0.075, 10); m.rod("recess", [X(-0.32), 1.02, -0.12], [X(-0.33), 1.02, -0.12], 0.085, 10);
    for (const s of [1, -1]) { const z = [s * 0.27, s * 0.42]; cube("couplerDark", -0.27, 0.05, 0.9, 1.21, Math.min(z[0]!, z[1]!), Math.max(z[0]!, z[1]!)); cube("bolt", -0.12, -0.06, 1.21, 1.225, Math.min(z[0]!, z[1]!), Math.max(z[0]!, z[1]!)); }
    m.rod("couplerSteel", [X(-0.2), 0.9, 0.1], [X(-0.26), 0.74, 0.3], 0.016, 6);
  });
}

/** The cab from the coupler's face to its seam with the coach body, X the place of d behind the tip. */
export function drawTalentNose(m: MeshBuilder, X: At, paint: Paint4024, number: string): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    surfaces(m, X, e);
    frontGear(m, X, e);
    sideGear(m, X, e, paint, number);
    hood(m, X, e);
    plough(m, X, e);
    coupler(m, X);
  });
}
