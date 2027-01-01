// The observation end of Odakyu's 70000 series "GSE" (assets/odakyu-gse/SOURCES.md): measured with
// cameras fitted together to six photographs of the end cars (most marks within 3 px at 1280 - 1600 px).
// Heights above the rail, d metres behind the tip (the lower edge of the bright panel), z across.
//
// One grid makes the skin from the hem up to the foot of the cab dome: its rows run round the nose
// at the height of an edge one sees (the hem, the panel's foot, the belt, the windscreen's head, the
// crease over it, the dome glass's foot), its columns rise from the chin through the panel and the
// screen, the silver pillar and the side window. The dome stands on it: a curved glass between its
// foot and an arch leaning back, the crimson rim round the arch, and the cab's roof behind that.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";

export type At = (d: number) => number;
export type GseLivery = "rose" | "lse";

/** The nose's join with the coach body, in the post between the observation window and the next one. */
export const JOIN = 4.0;
/** The coach body: the belly (the crease under the windows), shoulder, crown, the kit body's hem under the red side (the apron below it is the car's own) and the fold over it. */
export const BODY = { W: 1.439, Y: 1.72, S: 3.0, C: 3.7, B: 0.92, A: 1.25, wl: 1.381 / 1.439, wa: 1.4375 / 1.439, lean: 1.329 / 1.439, arc: 6 } as const;
/** The roof between the shoulder and the crown, [half width, y]. */
export const ROOF: readonly Pt[] = [[1.25, 3.354], [1.195, 3.45], [1.06, 3.52], [0.75, 3.605], [0.4, 3.67]];
/** The section's half width by height: the apron's folds, the side, the roof. */
export const HALF: Pt[] = [
  [0.53, 1.3145], [0.65, 1.335], [0.85, 1.369], [BODY.B, 1.381], [BODY.A, 1.4375], [BODY.Y, BODY.W], [BODY.S, 1.329],
  ...ROOF.map((p): Pt => [p[1], p[0]]), [BODY.C, 0],
];

// ---------------------------------------------------------------------------
// the grid of the nose, row by row

const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A measured row with a point more in every span, on a smooth curve through its points that breaks only at `fold`. */
function curve(row: readonly Vec3[], fold: number): Vec3[] {
  const out: Vec3[] = [row[0]!];
  for (let j = 0; j + 1 < row.length; j++) {
    const a = row[j]!, b = row[j + 1]!, p = j > 0 && j !== fold ? row[j - 1]! : a, q = j + 2 < row.length && j + 1 !== fold ? row[j + 2]! : b;
    out.push([0, 1, 2].map((i): number => (9 * (a[i]! + b[i]!) - p[i]! - q[i]!) / 16) as Vec3, b);
  }
  return out;
}
/** The columns (two to a measured span): 0 the middle, EDGE the panel's edge and the pillar's front, BACK the pillar's back, POST the observation window's end, LAST the join. */
const EDGE = 8, BACK = 12, POST = 18, LAST = 20, FOLDED = 4;

const HEM: Vec3[] = curve([[0.41, 0.535, 0], [0.43, 0.535, 0.33], [0.53, 0.535, 0.57], [0.66, 0.535, 0.74], [0.86, 0.535, 0.87], [1.12, 0.535, 0.98], [1.5, 0.535, 1.07], [2.1, 0.535, 1.16], [2.8, 0.535, 1.24], [3.4, 0.535, 1.285], [JOIN, 0.535, 1.3154]], FOLDED);
const LAMPS: Vec3[] = curve([[0.205, 0.82, 0], [0.225, 0.82, 0.33], [0.29, 0.82, 0.57], [0.38, 0.82, 0.74], [0.54, 0.82, 0.873], [0.88, 0.82, 1.02], [1.35, 0.82, 1.135], [2.0, 0.82, 1.235], [2.7, 0.82, 1.31], [3.4, 0.82, 1.348], [JOIN, 0.82, 1.3639]], FOLDED);
/** The panel's lower edge, level across the front and rounded up into the panel's side edge. */
const FOLD: Vec3[] = curve([[0, 1.135, 0], [0.012, 1.14, 0.33], [0.055, 1.152, 0.58], [0.115, 1.17, 0.755], [0.205, 1.215, 0.87], [0.56, 1.215, 1.035], [1.1, 1.215, 1.165], [1.8, 1.215, 1.275], [2.6, 1.215, 1.355], [3.4, 1.215, 1.41], [JOIN, 1.215, 1.4315]], FOLDED);
/** The belt: the foot of the windscreen, the pillar and the side window. */
const BELT: Vec3[] = curve([[0.39, 1.702, 0], [0.408, 1.705, 0.34], [0.465, 1.712, 0.62], [0.545, 1.721, 0.83], [0.645, 1.732, 0.995], [0.95, 1.75, 1.092], [1.297, 1.77, 1.17], [1.9, 1.79, 1.265], [2.7, 1.813, 1.355], [3.885, 1.838, 1.424], [JOIN, 1.84, 1.4287]], FOLDED);
/** The windscreen's head, the pillar's, the side window's. */
const HEAD: Vec3[] = curve([[1.695, 3.037, 0], [1.715, 3.036, 0.39], [1.785, 3.034, 0.71], [1.9, 3.03, 0.95], [2.077, 3.022, 1.15], [2.31, 2.995, 1.213], [2.53, 2.963, 1.256], [2.9, 2.93, 1.292], [3.3, 2.9, 1.32], [3.885, 2.87, 1.3385], [JOIN, 2.865, 1.3406]], FOLDED);
/** The band over them: through the head lamps, then the crease where its face turns back to the dome. */
const BAND: Vec3[] = curve([[1.94, 3.215, 0], [1.955, 3.216, 0.39], [2.02, 3.224, 0.71], [2.14, 3.24, 0.955], [2.4, 3.26, 1.175], [2.58, 3.26, 1.205], [2.76, 3.265, 1.23], [3.05, 3.28, 1.253], [3.4, 3.31, 1.255], [3.885, 3.35, 1.25], [JOIN, 3.354, 1.25]], FOLDED);
const CREASE: Vec3[] = curve([[2.047, 3.282, 0], [2.062, 3.284, 0.39], [2.13, 3.294, 0.71], [2.27, 3.314, 0.96], [2.535, 3.352, 1.165], [2.72, 3.38, 1.18], [2.88, 3.398, 1.187], [3.25, 3.42, 1.19], [3.5, 3.436, 1.192], [3.75, 3.445, 1.194], [JOIN, 3.45, 1.195]], FOLDED);
/** The dome's foot: the glass's lower edge, then along the cab's side windows. */
const FOOT: Vec3[] = curve([[2.393, 3.352, 0], [2.41, 3.353, 0.37], [2.48, 3.36, 0.68], [2.6, 3.373, 0.9], [2.815, 3.398, 1.086], [2.93, 3.41, 1.115], [3.04, 3.418, 1.139], [3.25, 3.428, 1.17], [3.5, 3.44, 1.186], [3.75, 3.447, 1.193], [JOIN, 3.45, 1.195]], FOLDED);

type Grid = Vec3[][];
/** The screen bows forward out of the chord from its foot to its head; the side's bow fades to the coach's own. */
const BOW: readonly number[] = [0.036, 0.036, 0.036, 0.035, 0.034, 0.032, 0.03, 0.024, 0.018, 0.017, 0.016, 0.015, 0.014, 0.013, 0.012, 0.01, 0.008, 0.004, 0.001, 0, 0];
const pane = (t: number): Vec3[] => BELT.map((p, j): Vec3 => {
  const q = mix(p, HEAD[j]!, t), b = 4 * t * (1 - t) * BOW[j]!;
  return j <= EDGE ? [q[0] - b * 0.72, q[1] + b * 0.69, q[2]] : [q[0] - b * 0.3, q[1], q[2] + b * 0.9];
});
/** Between the panel's foot and the belt: flat on the panel, the coach's full belly on the sides. */
const WAIST: Vec3[] = FOLD.map((p, j): Vec3 => { const q = mix(p, BELT[j]!, 0.78), k = Math.max(0, j - EDGE) / (LAST - EDGE); return [q[0], q[1], q[2] + 0.0094 * k]; });
const ROWS: Grid = [HEM, LAMPS, FOLD, WAIST, BELT, pane(1 / 3), pane(2 / 3), HEAD, BAND, CREASE, FOOT];
/** Rows by name in ROWS. */
const R_FOLD = 2, R_BELT = 4, R_HEAD = 7;

// ---------------------------------------------------------------------------
// drawing on the grids

interface Tri { mat: string; p: Vec3[]; n: Vec3 }
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const length = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);

/** A triangle in [d, y, z], its normal (in the same frame) facing out of the car; none where it has no area. */
function outward(mat: string, a: Vec3, b: Vec3, c: Vec3, out: Tri[]): void {
  const q = cross(minus(b, a), minus(c, a)), l = length(q);
  if (l < 1e-6) return;
  const mid: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  // away from the axis inside: 2.6 m behind the tip at the front, level with the side, under the roof
  const w: Vec3 = [mid[0] - Math.max(2.6, mid[0]), mid[1] - Math.min(2.2, mid[1]), mid[2]];
  const k = q[0] * w[0] + q[1] * w[1] + q[2] * w[2] < 0 ? -1 / l : 1 / l;
  out.push({ mat, p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k] });
}
/** The grid's cells, each split along its shorter diagonal; `paint` names the cell's colour ("" leaves it open). */
export function cells(g: ReadonlyArray<readonly Vec3[]>, paintOf: (i: number, j: number) => string): Tri[] {
  const out: Tri[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const mat = paintOf(i, j);
    if (mat === "") continue;
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!;
    if (length(minus(a, c)) <= length(minus(b, d))) { outward(mat, a, b, c, out); outward(mat, a, c, d, out); }
    else { outward(mat, a, b, d, out); outward(mat, b, c, d, out); }
  }
  return out;
}
/** Triangles drawn on side s of a car facing e. */
export function put(m: MeshBuilder, X: At, e: number, tris: readonly Tri[], s: number): void {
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
 * Convex polygons laid `proud` on a skin, cut along its folds: measured from ahead as [z, y]
 * (`ahead`; z on side s, the other half's z negative) or from the side as [d, y].
 */
function lay(m: MeshBuilder, X: At, e: number, s: number, skin: readonly Tri[], mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number, ahead: boolean): void {
  for (const half of ahead ? [1, -1] : [1]) for (const t of skin) {
    const flat = t.p.map((p): Pt => (ahead ? [half * p[2], p[1]] : [p[0], p[1]]));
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
          s * half * (a[2] * k0 + b[2] * k1 + c[2] * k2 + t.n[2] * proud),
        ];
      });
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * half * t.n[2]]);
    }
  }
}
const box = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const disc = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);
/** A polygon drawn in toward its middle by a share. */
function shrunk(p: readonly Pt[], k: number): Pt[] {
  let u = 0, v = 0;
  for (const q of p) { u += q[0] / p.length; v += q[1] / p.length; }
  return p.map((q): Pt => [u + (q[0] - u) * k, v + (q[1] - v) * k]);
}
/** Strips w wide along an open line. */
function strips(line: readonly Pt[], w: number): Pt[][] {
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * (w / 2), ny = ((b[0] - a[0]) / l) * (w / 2);
    out.push([[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// the nose's paint

/** A cell of ROWS by its place: the bright panel under the screen, the screen, the pillar, the observation window and its post, the body's paint. */
function skinOf(i: number, j: number): string {
  if (i >= R_FOLD && i < R_BELT) return j < EDGE ? "facePanel" : "body";
  if (i >= R_BELT && i < R_HEAD) return j < EDGE ? "screenGlass" : j < BACK ? "silver" : j < POST ? "saloonGlass" : "black";
  return "body";
}
const SKIN: readonly Tri[] = cells(ROWS, skinOf);
/** The skin's side part, for paint measured from the side. */
const FLANK: readonly Tri[] = cells(ROWS.map((r) => r.slice(BACK)), () => "body");
const FRONT: readonly Tri[] = cells(ROWS.map((r) => r.slice(0, EDGE + 1)), () => "body");
/** The head lamps stand where the band turns round the corner. */
const BROW: readonly Tri[] = cells([HEAD, BAND, CREASE].map((r) => r.slice(0, EDGE + 2)), () => "body");

/** The nose's half width at d and height y, back from the pillar (the coach's own behind the join). */
export function noseHalf(d: number, y: number): number {
  if (d >= JOIN) return edgeAt(HALF, y);
  const at = ROWS.map((r): Pt => {
    for (let j = 1; j <= LAST; j++) if (r[j]![0] >= d) { const a = r[j - 1]!, b = r[j]!, t = (d - a[0]) / Math.max(1e-9, b[0] - a[0]), q = mix(a, b, t); return [q[1], q[2]]; }
    return [r[LAST]![1], r[LAST]![2]];
  });
  return edgeAt(at, y);
}

/** A head lamp's slanted housing, [z, y] seen from ahead. */
const LAMP: readonly Pt[] = [[1.0, 3.095], [1.085, 3.25], [0.925, 3.275], [0.85, 3.13]];
/** The coupler hatch in the chin, its upper corners rounded. */
const HATCH: readonly Pt[] = [[0, 1.008], [0.35, 1.008], [0.415, 0.985], [0.443, 0.925], [0.408, 0.56], [0, 0.553]];

function facePaint(m: MeshBuilder, X: At, e: number): void {
  // drawn on both halves
  const front = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, 1, FRONT, mat, [...polys, ...polys.map((q) => q.map((p): Pt => [-p[0], p[1]]))], proud, true);
  m.scope("screen frame", () => {
    // the black border of the windscreen along its foot, its head and the pillars
    const at = (r: readonly Vec3[], dy: number): Pt[] => r.slice(0, EDGE + 1).map((p): Pt => [p[2], p[1] + dy]);
    for (const line of [at(BELT, 0.022), at(HEAD, -0.024)]) front("black", strips(line, 0.044), 0.004);
    front("black", strips(ROWS.slice(R_BELT, R_HEAD + 1).map((r): Pt => [r[EDGE]![2] - 0.022, r[EDGE]![1]]), 0.044), 0.0045);
  });
  m.scope("hatch", () => front("seam", strips(HATCH, 0.012), 0.004));
  for (const k of [1, -1]) {
    m.scope(k > 0 ? "head lamp right" : "head lamp left", () => {
      const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, k, BROW, mat, polys, proud, true);
      on("lampRim", [LAMP], 0.005);
      on("lampHead", [shrunk(LAMP, 0.78)], 0.01);
    });
    m.scope(k > 0 ? "tail lamp right" : "tail lamp left", () => {
      const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, k, FRONT, mat, polys, proud, true);
      on("lampRim", [disc(0.643, 0.746, 0.066, 0.066, 12)], 0.005);
      on("lampRed", [disc(0.643, 0.746, 0.046, 0.046, 12)], 0.01);
    });
  }
}

function flankPaint(m: MeshBuilder, X: At, e: number, livery: GseLivery): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right flank" : "left flank", () => {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, FLANK, mat, polys, proud, false);
    // the window's thin black frame and the emblem at the pillar's foot
    const row = (r: readonly Vec3[], dy: number): Pt[] => r.slice(BACK, POST + 1).map((p): Pt => [p[0], p[1] + dy]);
    on("black", strips(row(BELT, 0.012), 0.024), 0.004);
    on("black", strips(row(HEAD, -0.014), 0.028), 0.004);
    if (livery === "rose") on("line", [[[2.7, 1.668], [3.5, 1.646], [JOIN, 1.643], [JOIN, 1.693], [3.5, 1.69]]], 0.003);
    else for (const y of [1.3, 1.44]) on("white", [[[2.7, y + 0.03], [3.4, y], [JOIN, y], [JOIN, y + 0.06], [3.4, y + 0.06]]], 0.003);
  });
}

/** The pillar's bright bevel along the windscreen and the dark seam behind it. */
function pillarEdge(m: MeshBuilder, X: At): void {
  m.scope("pillar bevel", () => {
    for (const s of [1, -1]) for (let i = R_BELT; i < R_HEAD; i++) {
      const p = ROWS[i]![EDGE]!, q = ROWS[i + 1]![EDGE]!;
      m.rod("bevel", [X(p[0] + 0.012), p[1], s * (p[2] + 0.002)], [X(q[0] + 0.012), q[1], s * (q[2] + 0.002)], 0.014, 5);
    }
  });
}

// ---------------------------------------------------------------------------
// the cab dome

/** The arch of the dome glass from its foot corner to the crest, and the crimson rim's outer edge behind it. */
const ARCH: Vec3[] = [[2.815, 3.398, 1.086], [2.99, 3.515, 1.056], [3.16, 3.635, 0.985], [3.311, 3.752, 0.895], [3.46, 3.865, 0.745], [3.58, 3.95, 0.565], [3.66, 4.01, 0.36], [3.69, 4.038, 0.18], [3.698, 4.046, 0]];
const RIM: Vec3[] = [[3.04, 3.418, 1.139], [3.16, 3.541, 1.111], [3.311, 3.655, 1.046], [3.456, 3.765, 0.955], [3.63, 3.896, 0.79], [3.738, 3.975, 0.621], [3.818, 4.033, 0.399], [3.85, 4.054, 0.2], [3.863, 4.06, 0]];
/** The glass's foot under each point of the arch, by half width. */
const FOOT_Z: readonly number[] = [1.086, 1.03, 0.95, 0.85, 0.7, 0.53, 0.35, 0.18, 0];
/** The cab roof's section behind the rim, [z, y], foot to crown; it runs level to 6 m and passes into the fairing's section (odakyuGseCar.ts) at COWL_END. */
const CAB: readonly Pt[] = [[1.195, 3.45], [1.168, 3.56], [1.115, 3.68], [1.03, 3.79], [0.87, 3.9], [0.66, 3.975], [0.41, 4.028], [0.2, 4.053], [0, 4.06]];
export const COWL_END = 7.0;
/** The roof fairing's section, [z, y], foot to crown, `lift` over its running height. */
export const fairingSection = (lift: number): Pt[] => [[1.075, 3.502], [1.045, 3.56], [0.985, 3.67 + 0.1 * lift], [0.93, 3.77 + 0.3 * lift], [0.84, 3.84 + 0.7 * lift], [0.62, 3.895 + lift], [0.36, 3.93 + lift], [0.17, 3.945 + lift], [0, 3.95 + lift]];
export const COWL_LIFT = 0.075;

function footAt(z: number): Vec3 {
  for (let j = 1; j <= EDGE; j++) if (FOOT[j]![2] >= z - 1e-9) return mix(FOOT[j - 1]!, FOOT[j]!, (z - FOOT[j - 1]![2]) / (FOOT[j]![2] - FOOT[j - 1]![2]));
  return FOOT[EDGE]!;
}
/** The glass between its foot (t = 0) and the arch (1), bowed out over the chord. */
function glassPoint(k: number, t: number): Vec3 {
  const p = mix(footAt(FOOT_Z[k]!), ARCH[k]!, t), b = 4 * t * (1 - t) * 0.034 * Math.min(1, k / 3);
  return [p[0] - b * 0.5, p[1] + b * 0.86, p[2] + b * 0.3 * (p[2] / 1.1)];
}

function dome(m: MeshBuilder, X: At, e: number): void {
  const glass: Grid = [0, 0.25, 0.5, 0.75, 1].map((t) => ARCH.map((_, k) => glassPoint(k, t)));
  const rim: Grid = ARCH.map((a, k): Vec3[] => { const o = RIM[k]!, p = mix(a, o, 0.5); return [a, [p[0] - 0.008, p[1] + 0.012, p[2] + 0.008], o]; });
  // the cab's roof: from the rim back to the join, on to 6 m, then in and down to the fairing
  const roof: Grid = CAB.map((q, h): Vec3[] => {
    const o = RIM[h]!, back: Vec3 = [JOIN, q[1], q[0]], end = fairingSection(COWL_LIFT)[h]!;
    const first: Vec3[] = h === 0 ? FOOT.slice(BACK, LAST) : [0, 1, 2, 3, 4, 5, 6, 7].map((i) => mix(o, back, i / 8));
    const line = [...first, back, ...[4.4, 4.8, 5.9].map((d): Vec3 => [d, q[1], q[0]])];
    for (const t of [0.4, 0.75, 1]) { const u = t * t * (3 - 2 * t); line.push([5.9 + (COWL_END - 5.9) * t, q[1] + (end[1] - q[1]) * u, q[0] + (end[0] - q[0]) * u]); }
    return line;
  });
  const skin = cells(roof, () => "roof"), low = cells(roof.slice(0, 5), () => "roof");
  m.scope("dome", () => {
    for (const s of [1, -1]) {
      put(m, X, e, cells(glass, () => "cabGlass"), s);
      put(m, X, e, cells(rim, () => "domeRim"), s);
      put(m, X, e, skin, s);
      // the cab's two side windows, their rear edges leaning forward, in black rubber
      const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, low, mat, polys, proud, false);
      on("black", [[[3.1, 3.435], [4.03, 3.462], [3.98, 3.62], [3.85, 3.835], [3.55, 3.79], [3.36, 3.665], [3.2, 3.54]], [[4.1, 3.462], [4.74, 3.462], [4.65, 3.64], [4.49, 3.845], [4.08, 3.842]]], 0.004);
      on("cabGlass", [[[3.17, 3.46], [3.99, 3.484], [3.945, 3.62], [3.83, 3.81], [3.56, 3.762], [3.38, 3.645], [3.24, 3.535]], [[4.13, 3.485], [4.695, 3.485], [4.615, 3.635], [4.47, 3.82], [4.11, 3.818]]], 0.008);
    }
    // the black lip and the glass's inner frame along the dome's foot
    for (const s of [1, -1]) for (let k = 0; k + 1 < FOOT_Z.length; k++) {
      const a = footAt(FOOT_Z[k]!), b = footAt(FOOT_Z[k + 1]!);
      m.rod("black", [X(a[0] + 0.004), a[1] + 0.008, s * a[2]], [X(b[0] + 0.004), b[1] + 0.008, s * b[2]], 0.012, 4);
    }
  });
  m.scope("wipers", () => {
    // two arms from pivots left of the middle (seen from the cab), their blades lying across the foot of the glass
    const n: Vec3 = [-0.47, 0.88, 0], on = (d: number, z: number, proud: number): Vec3 => {
      const f = footAt(Math.abs(z)), t = (d - f[0]) / (3.69 - f[0]), y = f[1] + (4.04 - f[1]) * t + 4 * t * (1 - t) * 0.034;
      return [X(d + n[0] * proud), y + n[1] * proud, -e * z];
    };
    for (const w of [[2.42, 0.14, 2.66, -0.16, 2.54, 0.06, 2.64, -0.66], [2.44, 0.35, 2.76, 0.04, 2.68, 0.24, 2.78, -0.36]]) {
      m.rod("wiper", on(w[0]!, w[1]!, 0.01), on(w[2]!, w[3]!, 0.05), 0.014, 5);
      m.rod("wiper", on(w[4]!, w[5]!, 0.026), on(w[6]!, w[7]!, 0.026), 0.013, 4);
      m.rod("wiper", on(w[0]! - 0.02, w[1]!, 0.0), on(w[0]! - 0.02, w[1]!, 0.05), 0.026, 6);
    }
  });
}

// ---------------------------------------------------------------------------
// the silver skirt under the hem

const SKIRT_TOP: Vec3[] = curve([[0.735, 0.5, 0], [0.76, 0.5, 0.36], [0.87, 0.5, 0.66], [1.245, 0.5, 0.905], [1.9, 0.5, 1.075], [2.5, 0.5, 1.17], [3.15, 0.5, 1.235]], 3);
const SKIRT_MID: Vec3[] = curve([[0.79, 0.31, 0], [0.82, 0.31, 0.36], [0.94, 0.31, 0.63], [1.27, 0.31, 0.83], [1.9, 0.31, 1.01], [2.48, 0.31, 1.12], [3.045, 0.31, 1.19]], 3);
const SKIRT_LOW: Vec3[] = curve([[0.94, 0.17, 0], [0.97, 0.17, 0.35], [1.07, 0.17, 0.58], [1.29, 0.17, 0.73], [1.9, 0.17, 0.92], [2.42, 0.17, 1.05], [2.95, 0.17, 1.14]], 3);

function skirt(m: MeshBuilder, X: At, e: number): void {
  m.scope("skirt", () => {
    for (const s of [1, -1]) {
      put(m, X, e, cells([SKIRT_LOW, SKIRT_MID, SKIRT_TOP], () => "silver"), s);
      // the dark slot between the red hem and the skirt, the seam between its front and side
      const slot = (y: number): Vec3[] => SKIRT_TOP.map((p): Vec3 => [p[0] + 0.03, y, Math.max(0, p[2] - 0.012)]);
      put(m, X, e, cells([slot(0.5), slot(0.545)], () => "under"), s);
      const a = SKIRT_TOP[6]!, b = SKIRT_MID[6]!, c = SKIRT_LOW[6]!;
      m.rod("slot", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], 0.006, 4);
      m.rod("slot", [X(b[0]), b[1], s * b[2]], [X(c[0]), c[1], s * c[2]], 0.006, 4);
      // closed below and behind
      for (let j = 0; j + 1 < SKIRT_LOW.length; j++) {
        const p = SKIRT_LOW[j]!, q = SKIRT_LOW[j + 1]!;
        const floor: Vec3[] = [[X(p[0]), p[1], s * p[2]], [X(q[0]), q[1], s * q[2]], [X(2.95), 0.17, 0]];
        if (length(cross(minus(floor[1]!, floor[0]!), minus(floor[2]!, floor[0]!))) > 1e-6) m.facets("under", floor, [0, -1, 0]);
      }
      const t = SKIRT_TOP[12]!, u = SKIRT_MID[12]!, l = SKIRT_LOW[12]!;
      m.facets("under", [[X(l[0]), l[1], s * l[2]], [X(u[0]), u[1], s * u[2]], [X(l[0]), l[1], 0], [X(l[0]), l[1], 0], [X(u[0]), u[1], s * u[2]], [X(t[0]), t[1], 0], [X(u[0]), u[1], s * u[2]], [X(t[0]), t[1], s * t[2]], [X(t[0]), t[1], 0]], [-e, 0, 0]);
    }
    // the floor over the skirt and the wall and roof of the arch over the leading bogie
    const wall = 2.96, w = noseHalf(wall, 0.72) - 0.03;
    m.facets("under", [[X(wall), 0.535, w], [X(wall), 0.535, -w], [X(wall), BODY.B, -w], [X(wall), 0.535, w], [X(wall), BODY.B, -w], [X(wall), BODY.B, w]], [-e, 0, 0]);
    const c = noseHalf(JOIN - 0.01, BODY.B) - 0.02;
    m.facets("under", [[X(wall), BODY.B, w], [X(JOIN), BODY.B, c], [X(JOIN), BODY.B, -c], [X(wall), BODY.B, w], [X(JOIN), BODY.B, -c], [X(wall), BODY.B, -w]], [0, -1, 0]);
    for (const s of [1, -1]) for (let j = 0; j + 1 < HEM.length; j++) {
      // the hem's own thickness, and under the nose ahead of the arch the floor to the middle
      const p = HEM[j]!, q = HEM[j + 1]!, y = 0.535, zp = p[0] < wall ? 0 : p[2] - 0.05, zq = q[0] <= wall ? 0 : q[2] - 0.05;
      const pts: Vec3[] = [[X(p[0]), y, s * p[2]], [X(q[0]), y, s * q[2]], [X(q[0]), y, s * zq], [X(p[0]), y, s * p[2]], [X(q[0]), y, s * zq], [X(p[0]), y, s * zp]];
      m.facets("under", p[2] === 0 ? pts.slice(0, 3) : pts, [0, -1, 0]);
      if (q[0] > wall) {
        const a = Math.max(p[0], wall), za = noseHalf(a, 0.7) - 0.05, zb = noseHalf(q[0] - 0.001, 0.7) - 0.05;
        m.facets("under", [[X(a), y, s * za], [X(q[0]), y, s * zb], [X(q[0]), BODY.B, s * zb], [X(a), y, s * za], [X(q[0]), BODY.B, s * zb], [X(a), BODY.B, s * za]], [0, 0, -s]);
      }
    }
  });
}

/** The nose from its tip over the join to the cab roof's end on the coach's roof, X the place of d behind the tip. */
export function drawGseNose(m: MeshBuilder, X: At, livery: GseLivery): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => { for (const s of [1, -1]) put(m, X, e, SKIN, s); });
    facePaint(m, X, e);
    flankPaint(m, X, e, livery);
    pillarEdge(m, X);
    dome(m, X, e);
    skirt(m, X, e);
  });
}

// ---------------------------------------------------------------------------
// paint on the coach's sides, shared with the cars (odakyuGseCar.ts)

const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [HALF[i]!, HALF[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
/** At fold i the offset that keeps paint on both its facets joined. */
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(HALF.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** A convex polygon [d, y] painted on side s of the coach's section, `proud` off it, cut where the side folds. */
export function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  for (let i = 0; i + 1 < HALF.length; i++) {
    const y0 = HALF[i]![0], z0 = HALF[i]![1], y1 = HALF[i + 1]![0], z1 = HALF[i + 1]![1];
    let p: Pt[] = poly.map((q) => q);
    for (const up of [1, -1]) {
      const lim = up > 0 ? y0 : y1, q: Pt[] = [];
      for (let k = 0; k < p.length; k++) {
        const a = p[k]!, b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      }
      p = q;
    }
    if (p.length < 3) continue;
    const n = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) {
      const a = p[0]!, b = p[k]!, c = p[k + 1]!;
      if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) > 1e-7) pts.push(at(a), at(b), at(c));
    }
    if (pts.length) m.facets(mat, pts, [0, n[0], s * n[1]]);
  }
}
export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => box(d0, d1, y0, y1);
