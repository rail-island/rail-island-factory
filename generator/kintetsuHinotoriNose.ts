// The premium end of Kintetsu's 80000 series "Hinotori" (assets/kintetsu-hinotori/SOURCES.md): measured
// with cameras fitted together to six photographs of the end cars (most marks within 3 px at 1280 px).
// Heights above the rail, d metres behind the tip (the lamp bar's upper edge), z across.
//
// One grid makes the skin: its rows run round the nose at a height (over the windscreen they tip back
// with the roof), its columns go from the middle over the dark face to the inner crease, across the red
// chamfer to the outer crease and along the side to the join. Above the join the dark face runs on as the
// raised roof over the premium saloon, narrower than the body, to a slope near the car's rear.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { type At, bars } from "./jnr103Nose.ts";

/** The nose's join with the car's straight body, just ahead of the crew door, and the coupling plane ahead of the tip. */
export const JOIN = 3.25;
export const REACH = 0.02;
/** The section: widest at the gold line, folded under at the sill, leaning in to the kink over the windows (published 2.79 m wide, roof 3.74 m). */
export const BODY = { W: 1.395, Y: 1.585, S: 3.4, C: 3.74, B: 0.88, A: 1.2, lean: 1.315 / 1.395, wl: 1.318 / 1.395, wa: 1.356 / 1.395 } as const;
/** Over the kink the red band slopes in to the roof's edge: [half width, y]. */
export const ROOF: readonly Pt[] = [[1.06, 3.645], [0.62, 3.712], [0.3, 3.734]];
/** The section's half width by height. */
const HALF: readonly Pt[] = [[BODY.B, 1.318], [BODY.A, 1.356], [BODY.Y, BODY.W], [BODY.S, 1.315], [ROOF[0]![1], ROOF[0]![0]], [BODY.C, 0]];
const lerp = (t: readonly Pt[], y: number): number => {
  for (let i = 1; i < t.length; i++) if (y <= t[i]![0]) { const a = t[i - 1]!, b = t[i]!; return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); }
  return t[t.length - 1]![1];
};
export const halfAt = (y: number): number => (y <= BODY.B ? HALF[0]![1] : lerp(HALF, y));

// ---------------------------------------------------------------------------
// the grid

/** A row of the nose: the middle [d, y], the inner crease, the outer crease, and how late the row falls away from the middle's height. */
interface Row { c: Pt; e: Vec3; o: Vec3; p: number }
const level = (y: number, c: number, e: Pt, o: Pt): Row => ({ c: [c, y], e: [e[0], y, e[1]], o: [o[0], y, o[1]], p: 2 });
const ROWS: readonly Row[] = [
  level(0.88, 0.175, [0.36, 0.7], [0.5, 1.057]), level(1.02, 0.145, [0.345, 0.702], [0.495, 1.03]), level(1.28, 0.1, [0.325, 0.706], [0.485, 0.985]),
  level(1.5, 0.05, [0.318, 0.712], [0.485, 0.942]), level(1.62, 0.01, [0.325, 0.714], [0.505, 0.935]), level(1.74, 0.002, [0.375, 0.728], [0.598, 0.957]),
  level(1.88, 0.07, [0.485, 0.753], [0.708, 0.994]), level(2.04, 0.21, [0.612, 0.781], [0.836, 1.033]), level(2.22, 0.425, [0.764, 0.812], [0.991, 1.075]),
  level(2.4, 0.602, [0.934, 0.841], [1.17, 1.111]), level(2.58, 0.778, [1.128, 0.864], [1.39, 1.151]), level(2.75, 0.962, [1.333, 0.883], [1.606, 1.186]),
  level(2.91, 1.18, [1.548, 0.9], [1.855, 1.21]), level(3.07, 1.425, [1.795, 0.912], [2.14, 1.23]),
  { c: [1.68, 3.23], e: [2.05, 3.215, 0.922], o: [2.38, 3.16, 1.241], p: 2 }, { c: [1.94, 3.385], e: [2.31, 3.34, 0.927], o: [2.61, 3.232, 1.25], p: 3 },
  { c: [2.22, 3.55], e: [2.6, 3.455, 0.938], o: [2.83, 3.3, 1.266], p: 3.5 }, { c: [2.56, 3.735], e: [2.95, 3.57, 0.99], o: [3.05, 3.362, 1.294], p: 4 },
  { c: [2.95, 3.885], e: [JOIN, ROOF[0]![1], ROOF[0]![0]], o: [JOIN, BODY.S, 1.315], p: 4.5 },
];
/** Rows by name: the joint over the apron, the recess's head, the dark face's foot, the windscreen's head. */
const R_NOTCH = 1, R_DARK = 3;
/** The raised roof's crown behind the nose: [d, y, d of its foot]; its slope at the rear. */
const HUMP: ReadonlyArray<readonly [number, number, number]> = [[2.95, 3.885, JOIN], [3.35, 3.972, 3.55], [3.85, 4.035, 3.95], [4.45, 4.07, 4.5], [5.2, 4.085, 5.2], [19.38, 4.085, 19.38]];
/** Where the raised roof meets the low one at the rear. */
export const HUMP_END = 19.98;

/** Columns on the face, shares of the inner crease's half width: the recess in the chin ends at the third. */
const U: readonly number[] = [0, 0.2, 0.4, 0.6, 0.75, 0.88, 1];
const NOTCH = 3;
/** Columns on the side between the outer crease and the join. */
const T: readonly number[] = [0, 0.12, 0.27, 0.46, 0.7, 1];
/** The face's bow across, and the side's curve out to the body. */
const bow = (u: number): number => u ** 1.7;
const swell = (t: number): number => 1 - (1 - t) ** 2.3;

const facePoint = (r: Row, u: number): Vec3 => [r.c[0] + (r.e[0] - r.c[0]) * bow(u), r.c[1] + (r.e[1] - r.c[1]) * u ** r.p, r.e[2] * u];
const sidePoint = (o: Vec3, t: number): Vec3 => [o[0] + (JOIN - o[0]) * t, o[1], o[2] + (halfAt(o[1]) - o[2]) * swell(t)];
const FACE: ReadonlyArray<readonly Vec3[]> = ROWS.map((r) => U.map((u) => facePoint(r, u)));
const CHAMFER: ReadonlyArray<readonly Vec3[]> = ROWS.map((r): Vec3[] => [r.e, r.o]);
const FLANK: ReadonlyArray<readonly Vec3[]> = ROWS.map((r) => T.map((t) => sidePoint(r.o, t)));

/** d of the face's surface at z and y, up to the windscreen's head. */
function faceD(z: number, y: number): number {
  let i = 0;
  while (i < 12 && ROWS[i + 1]!.c[1] < y) i++;
  const at = (r: Row): number => facePoint(r, Math.min(1, Math.abs(z) / r.e[2]))[0];
  const a = ROWS[i]!, b = ROWS[i + 1]!;
  return at(a) + ((at(b) - at(a)) * (y - a.c[1])) / (b.c[1] - a.c[1]);
}
/** d of the outer crease at a height. */
const CREASE: readonly Pt[] = ROWS.map((r): Pt => [r.o[1], r.o[0]]);

// ---------------------------------------------------------------------------
// drawing

interface Tri { mat: string; p: Vec3[]; n: Vec3 }
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const size = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);

/** A triangle in [d, y, z] with its normal facing away from `inside`; none without area. */
function outward(mat: string, a: Vec3, b: Vec3, c: Vec3, inside: Vec3, out: Tri[]): void {
  const q = cross(minus(b, a), minus(c, a)), l = size(q);
  if (l < 1e-6) return;
  const w = minus([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], inside);
  const k = q[0] * w[0] + q[1] * w[1] + q[2] * w[2] < 0 ? -1 / l : 1 / l;
  out.push({ mat, p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k] });
}
/** A grid's cells, each split along its shorter diagonal; `paint` names a cell's colour ("" leaves it open). */
function cells(g: ReadonlyArray<readonly Vec3[]>, paint: (i: number, j: number) => string, inside: (p: Vec3) => Vec3): Tri[] {
  const out: Tri[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const mat = paint(i, j);
    if (mat === "") continue;
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!, o = inside(a);
    if (size(minus(a, c)) <= size(minus(b, d))) { outward(mat, a, b, c, o, out); outward(mat, a, c, d, o, out); }
    else { outward(mat, a, b, d, o, out); outward(mat, b, c, d, o, out); }
  }
  return out;
}
function put(m: MeshBuilder, X: At, e: number, tris: readonly Tri[], s: number): void {
  for (const t of tris) m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.n[0], t.n[1], s * t.n[2]]);
}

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
/** Convex polygons laid `proud` on triangles of the skin, cut along its folds: seen from ahead [z, y] or from the side [d, y]; on side s. */
function lay(m: MeshBuilder, X: At, e: number, s: number, skin: readonly Tri[], mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number, ahead: boolean): void {
  for (const t of skin) {
    const flat = t.p.map((p): Pt => [ahead ? p[2] : p[0], p[1]]), whole = areaOf(flat);
    if (Math.abs(whole) < 1e-6) continue;
    const turned: Pt[] = whole > 0 ? flat : [flat[0]!, flat[2]!, flat[1]!];
    for (const poly of polys) {
      let q: Pt[] = poly.map((p): Pt => [p[0], p[1]]);
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, turned[k]!, turned[(k + 1) % 3]!);
      if (q.length < 3 || Math.abs(areaOf(q)) < 2e-6) continue;
      const a = t.p[0]!, b = t.p[1]!, c = t.p[2]!;
      const up = q.map((p): Vec3 => {
        const k1 = areaOf([flat[0]!, p, flat[2]!]) / whole, k2 = areaOf([flat[0]!, flat[1]!, p]) / whole, k0 = 1 - k1 - k2;
        return [X(a[0] * k0 + b[0] * k1 + c[0] * k2 + t.n[0] * proud), a[1] * k0 + b[1] * k1 + c[1] * k2 + t.n[1] * proud, s * (a[2] * k0 + b[2] * k1 + c[2] * k2 + t.n[2] * proud)];
      });
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * t.n[2]]);
    }
  }
}
/** A closed or open line's strips as convex quads. */
function strips(line: readonly Pt[], w: number): Pt[][] {
  const t = bars([line], w), out: Pt[][] = [];
  for (let i = 0; i < t.length; i += 6) out.push([t[i]!, t[i + 1]!, t[i + 2]!, t[i + 5]!]);
  return out;
}

const ahead = (p: Vec3): Vec3 => [Math.max(3, p[0] + 1), Math.min(2, p[1]), 0];
const within = (p: Vec3): Vec3 => [Math.max(2.4, p[0]), p[1], 0];
const FACE_SKIN = cells(FACE, (i, j) => (i < R_NOTCH && j < NOTCH ? "" : i < R_DARK ? "frame" : "faceDark"), ahead);
const CHAMFER_SKIN = cells(CHAMFER, () => "frame", ahead);
const FLANK_SKIN = cells(FLANK, () => "body", within);

/** The half outlines, [z, y], of the windscreen (a trapezoid wider at its head) and of the glass over it, set in the front of the raised roof. */
const SCREEN: readonly Pt[] = [[0, 2.035], [0.68, 2.035], [0.709, 2.065], [0.832, 3.01], [0.8, 3.058], [0, 3.062]];
const UPPER: readonly Pt[] = [[0, 3.118], [0.815, 3.114], [0.84, 3.145], [0.828, 3.3], [0.795, 3.52], [0.735, 3.655], [0.7, 3.68], [0, 3.712]];
/** The cab's side window: a raked, curved front edge, a level foot, the rear lower corner cut off, an upright rear edge. */
const CAB_PANE: readonly Pt[] = [[0.995, 2.023], [1.944, 2.023], [2.5, 2.188], [2.5, 3.09], [2.28, 3.045], [1.96, 2.92], [1.66, 2.725], [1.385, 2.51]];
/** The slant on which the red lines under the windows end against the dark field: d at a height. */
export const lineEnd = (y: number): number => 1.56 + ((y - 1.767) * 1.39) / 0.438;
/** The red lines' zone below the dark field, and its lines. */
export const LINES = { foot: 1.767, head: 2.205, pitch: 0.0535, w: 0.016 } as const;

function facePaint(m: MeshBuilder, X: At, e: number): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "face right" : "face left", () => {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, FACE_SKIN, mat, polys, proud, true);
    // the dark face's foot turns up at its corners
    on("frame", [[[0.655, 1.5], [0.713, 1.5], [0.714, 1.565], [0.697, 1.522]]], 0.003);
    on("trim", [...strips(SCREEN, 0.026), ...strips(UPPER, 0.026)], 0.0035);
    on("screenGlass", [SCREEN], 0.007);
    on("cabGlass", [UPPER], 0.007);
    m.scope("marker lamp", () => {
      // the upright lamps inside the screen's upper corners: red at a train's tail
      on("black", [[[0.672, 2.72], [0.772, 2.7], [0.81, 2.985], [0.71, 3.005]]], 0.01);
      on("lampRed", [[[0.692, 2.74], [0.757, 2.727], [0.79, 2.965], [0.725, 2.98]]], 0.014);
    });
    m.scope("head lamps", () => {
      // two rows of twenty LEDs in one bar
      on("trim", [[[0, 1.535], [0.605, 1.535], [0.64, 1.565], [0.64, 1.685], [0.605, 1.715], [0, 1.715]]], 0.005);
      on("black", [[[0, 1.552], [0.6, 1.552], [0.624, 1.572], [0.624, 1.678], [0.6, 1.698], [0, 1.698]]], 0.009);
      const leds: Pt[][] = [];
      for (let i = 0; i < 10; i++) for (const y of [1.598, 1.653]) { const z = 0.03 + i * 0.06, r = 0.0235; leds.push([[z - r, y - r * 0.45], [z - r * 0.45, y - r], [z + r * 0.45, y - r], [z + r, y - r * 0.45], [z + r, y + r * 0.45], [z + r * 0.45, y + r], [z - r * 0.45, y + r], [z - r, y + r * 0.45]]); }
      on("lampHead", leds, 0.013);
    });
  });
  m.scope("wiper", () => {
    // its pivot under the screen, just past the middle; the arm up to the viewer's left
    const at = (z: number, y: number, q: number): Vec3 => [X(faceD(z, y) - q * 0.72), y + q * 0.69, e * z];
    m.rod("wiper", at(-0.05, 1.935, 0), at(-0.05, 1.935, 0.05), 0.03, 8);
    m.rod("wiper", at(-0.05, 1.935, 0.04), at(0.27, 2.235, 0.05), 0.014, 5);
    m.rod("wiper", at(0.1, 2.06, 0.022), at(0.27, 2.235, 0.024), 0.011, 4);
    m.rod("wiper", at(0.27, 2.235, 0.024), at(0.43, 2.41, 0.024), 0.011, 4);
  });
}

function flankPaint(m: MeshBuilder, X: At, e: number, lined: boolean): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right flank" : "left flank", () => {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, FLANK_SKIN, mat, polys, proud, false);
    // the dark field from behind the crease to the join
    const ys = [LINES.foot, ...CREASE.map((c) => c[0]).filter((y) => y > LINES.foot + 0.01 && y < BODY.S - 0.03), BODY.S - 0.015], field: Pt[][] = [];
    for (let i = 0; i + 1 < ys.length; i++) { const a = ys[i]!, b = ys[i + 1]!, q = (y: number): number => Math.min(JOIN, lerp(CREASE, y) + 0.03); field.push([[q(a), a], [JOIN, a], [JOIN, b], [q(b), b]]); }
    on("field", field, 0.003);
    if (lined) {
      on("lineGround", [[[lineEnd(LINES.foot), LINES.foot], [JOIN, LINES.foot], [JOIN, LINES.head], [lineEnd(LINES.head), LINES.head]]], 0.005);
      const lines: Pt[][] = [];
      for (let y = LINES.foot + LINES.pitch * 0.8; y < LINES.head; y += LINES.pitch) lines.push([[lineEnd(y) - 0.03, y - LINES.w / 2], [JOIN, y - LINES.w / 2], [JOIN, y + LINES.w / 2], [lineEnd(y) + 0.02, y + LINES.w / 2]]);
      on("lineRed", lines, 0.0075);
    }
    on("gold", [[[0.72, 1.608], [0.9, 1.562], [JOIN, 1.562], [JOIN, 1.608]]], 0.004);
    m.scope("cab side pane", () => {
      on("trim", strips([...CAB_PANE, CAB_PANE[0]!], 0.05), 0.0085);
      on("cabGlass", [CAB_PANE], 0.012);
    });
  });
}

/** The raised roof from the nose to its slope near the rear, and the seam across it behind the glass. */
function raisedRoof(m: MeshBuilder, X: At, e: number): void {
  const [fz, fy] = [ROOF[0]![0], ROOF[0]![1]];
  const hoop = (c: number, y: number, f: number, p: number): Vec3[] => U.map((u): Vec3 => [c + (f - c) * bow(u), y + (fy - y) * u ** p, fz * u]);
  const grid = HUMP.map((h) => hoop(h[0], h[1], h[2], 4.5));
  grid.push(U.map((u): Vec3 => { const y = Math.max(fy, lerp([[0, BODY.C], [0.3, 3.734], [0.62, 3.712], [fz, fy]], fz * u)); return [HUMP_END, y - 0.012, fz * u]; }));
  const skin = cells(grid, () => "raised", (p) => [p[0] + (p[0] < 5 ? 1.5 : p[0] > 19 ? -1.5 : 0), 3, 0]);
  const seam = cells([3.86, 3.9].map((d) => hoop(d, 4.036 + (d - 3.86) * 0.06, d + 0.09, 4.5).map((p): Vec3 => [p[0], p[1] + 0.006, p[2] * 1.004])), () => "under", (p) => [p[0], 3, 0]);
  m.scope("raised roof", () => { for (const s of [1, -1]) { put(m, X, e, skin, s); put(m, X, e, seam, s); } });
}

// ---------------------------------------------------------------------------
// the apron under the joint, the coupler between its cheeks

const JOINT = 0.862;
/** A cheek's rows: height, its front's inner edge, the crease, the end of its side (slanting forward down to the foot). */
const CHEEK: ReadonlyArray<{ y: number; i: Pt; o: Pt; r: Pt }> = [
  { y: JOINT, i: [0.37, 0.69], o: [0.5, 1.052], r: [2.913, 1.306] }, { y: 0.64, i: [0.405, 0.7], o: [0.56, 1.055], r: [2.56, 1.278] },
  { y: 0.42, i: [0.51, 0.72], o: [0.69, 1.03], r: [2.2, 1.24] }, { y: 0.33, i: [0.6, 0.74], o: [0.86, 0.91], r: [2.06, 1.1] },
];

function apron(m: MeshBuilder, X: At, e: number): void {
  const tri = (mat: string, s: number, pts: readonly Vec3[], n: Vec3): void => {
    for (let k = 1; k + 1 < pts.length; k++) if (size(cross(minus(pts[k]!, pts[0]!), minus(pts[k + 1]!, pts[0]!))) > 1e-6) m.facets(mat, [pts[0]!, pts[k]!, pts[k + 1]!].map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * n[0], n[1], s * n[2]]);
  };
  const grid = CHEEK.map((c): Vec3[] => [[c.i[0], c.y, c.i[1]], ...T.map((t): Vec3 => [c.o[0] + (c.r[0] - c.o[0]) * t, c.y, c.o[1] + (c.r[1] - c.o[1]) * swell(t)])]);
  const skin = cells(grid, (i, j) => (j === 0 ? "frame" : i === 2 ? "bodyShade" : "body"), (p) => [Math.max(1.4, p[0]), 0.7, 0]);
  const WALL = 1.55;
  for (const s of [1, -1]) m.scope(s > 0 ? "right cheek" : "left cheek", () => {
    put(m, X, e, skin, s);
    // its top edge, foot, inner wall and the end behind it
    for (const [k, n] of [[0, 1], [3, -1]] as const) { const g = grid[k]!; for (let j = 1; j + 1 < g.length; j++) tri("under", s, [g[0]!, g[j]!, g[j + 1]!], [0, n, 0]); }
    for (let i = 0; i + 1 < grid.length; i++) { const a = grid[i]!, b = grid[i + 1]!, l = a.length - 1; tri("under", s, [a[0]!, a[l]!, b[l]!, b[0]!], [0.3, 0, -1]); }
  });
  m.scope("joint", () => {
    // the dark gap between nose and apron, and the nose's floor behind the recess
    for (const s of [1, -1]) {
      const edge = [...FACE[0]!.slice(NOTCH), FLANK[0]![0]!, ...FLANK[0]!.slice(1)];
      for (let j = 0; j + 1 < edge.length; j++) {
        const a = edge[j]!, b = edge[j + 1]!;
        tri("under", s, [a, b, [b[0], BODY.B, Math.min(b[2], 0.42)], [a[0], BODY.B, Math.min(a[2], 0.42)]], [0, -1, 0]);
        const back = (p: Vec3, y: number): Vec3 => [p[0] + 0.03, y, p[2] - 0.02];
        if (j >= U.length - NOTCH - 1) tri("under", s, [back(a, JOINT - 0.005), back(b, JOINT - 0.005), back(b, BODY.B), back(a, BODY.B)], [j === U.length - NOTCH - 1 ? -1 : 0, 0, 1]);
      }
      tri("under", s, [[WALL, BODY.B, 0], [JOIN, BODY.B, 0], [JOIN, BODY.B, 0.42], [WALL, BODY.B, 0.42]], [0, -1, 0]);
      // the recess in the chin: its head, side and back
      const f = FACE[R_NOTCH]!, g = FACE[0]!, h = f[NOTCH]!;
      for (let j = 0; j < NOTCH; j++) tri("under", s, [f[j]!, f[j + 1]!, [WALL, 1.02, f[j + 1]![2]], [WALL, 1.02, f[j]![2]]], [0, -1, 0]);
      tri("under", s, [h, [WALL, 1.02, h[2]], [WALL, BODY.B, 0.42], g[NOTCH]!], [0, 0, -1]);
      tri("under", s, [[WALL, 0.24, 0], [WALL, 0.24, 0.96], [WALL, BODY.B, 0.96], [WALL, BODY.B, 0.42], [WALL, 1.02, h[2]], [WALL, 1.02, 0]], [-1, 0, 0]);
      tri("under", s, [[WALL + 0.02, 0.24, 0], [WALL + 0.02, 0.24, 0.96], [WALL + 0.02, BODY.B, 0.96], [WALL + 0.02, BODY.B, 0]], [1, 0, 0]);
      tri("under", s, [[WALL, 0.24, 0], [WALL + 0.02, 0.24, 0], [WALL + 0.02, 0.24, 0.96], [WALL, 0.24, 0.96]], [0, -1, 0]);
      tri("under", s, [[WALL, 0.24, 0.96], [WALL + 0.02, 0.24, 0.96], [WALL + 0.02, BODY.B, 0.96], [WALL, BODY.B, 0.96]], [0, 0, 1]);
    }
  });
  m.scope("lip", () => {
    // the red lip low between the cheeks, its upper corners rounded
    const Z: readonly Pt[] = [[0, 0.588], [0.3, 0.588], [0.5, 0.582], [0.56, 0.55], [0.59, 0.49], [0.62, 0.32]];
    const d = (z: number, y: number): number => 0.42 + 0.14 * (z / 0.62) ** 2 + (y > 0.45 ? 0 : 0.06);
    for (const s of [1, -1]) for (let j = 0; j + 1 < Z.length; j++) {
      const a = Z[j]!, b = Z[j + 1]!, p = (q: Pt, y: number): Vec3 => [d(q[0], y), y, q[0]];
      for (const [lo, hi] of [[0.3, 0.44], [0.44, 9]] as const) {
        const y = (q: Pt, v: number): number => Math.min(q[1], v);
        if (Math.max(y(a, hi), y(b, hi)) > lo + 0.01) tri(lo > 0.4 ? "frame" : "bodyShade", s, [p(a, y(a, lo)), p(b, y(b, lo)), p(b, y(b, hi)), p(a, y(a, hi))], [-1, 0, 0]);
      }
      tri(j < 2 ? "frame" : "bodyShade", s, [p(a, a[1]), p(b, b[1]), [1.1, b[1], b[0]], [1.1, a[1], a[0]]], [0, 1, j < 2 ? 0 : 0.6]);
      tri("under", s, [p(a, 0.3), p(b, 0.3), [1.1, 0.3, b[0]], [1.1, 0.3, a[0]]], [0, -1, 0]);
      tri("under", s, [[1.1, 0.3, a[0]], [1.1, 0.3, b[0]], [1.1, b[1], b[0]], [1.1, a[1], a[0]]], [1, 0, 0]);
      if (j === Z.length - 2) tri("under", s, [p(b, 0.3), p(b, b[1]), [1.1, b[1], b[0]], [1.1, 0.3, b[0]]], [0, 0, 1]);
    }
  });
  const B = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("rail guard", () => {
    B("plateSteel", 0.66, 0.72, 0.165, 0.255, -0.68, 0.68);
    for (const s of [1, -1]) { B("plateSteel", 0.72, 1.3, 0.165, 0.235, ...side(s, 0.62, 0.68)); B("underSteel", 0.74, 0.86, 0.255, 0.42, ...side(s, 0.63, 0.72)); }
  });
  m.scope("coupler", () => {
    // the beam with its two spring posts, the tight-lock head: a pale frame round its dark mouth
    B("beam", 0.64, 0.74, 0.605, 0.69, -0.56, 0.56);
    for (const s of [1, -1]) { B("beam", 0.72, 0.9, 0.69, 0.865, ...side(s, 0.38, 0.54)); m.rod("underSteel", [X(0.7), 0.7, s * 0.46], [X(0.7), 0.85, s * 0.46], 0.032, 8); }
    B("coupler", 0.3, 0.52, 0.7, 0.99, -0.155, 0.155);
    m.slab("couplerFace", [[-0.155, 0.935], [0.155, 0.935], [0.155, 0.99], [-0.155, 0.99]].map((p): Vec3 => [X(0.27), p[1]!, p[0]!]), [-e * 0.03, 0, 0]);
    m.slab("couplerFace", [[-0.155, 0.745], [-0.1, 0.7], [-0.07, 0.668], [0.07, 0.668], [0.1, 0.7], [0.155, 0.745], [0.155, 0.765], [-0.155, 0.765]].map((p): Vec3 => [X(0.27), p[1]!, p[0]!]), [-e * 0.03, 0, 0]);
    for (const s of [1, -1]) m.slab("couplerFace", [[0.125, 0.765], [0.155, 0.765], [0.155, 0.935], [0.125, 0.935]].map((p): Vec3 => [X(0.27), p[1]!, s * p[0]!]), [-e * 0.03, 0, 0]);
    const box = [[-0.085, 0.79], [0.035, 0.79], [0.035, 0.91], [-0.085, 0.91]].map((p): Pt => [e * p[0]!, p[1]!]);
    m.slab("couplerFace", box.map((p): Vec3 => [X(0.235), p[1], p[0]]), [-e * 0.065, 0, 0]);
    m.facets("black", [0, 1, 2, 0, 2, 3].map((i): Vec3 => [X(0.232), 0.85 + (box[i]![1] - 0.85) * 0.66, e * -0.025 + (box[i]![0] + e * 0.025) * 0.66]), [e, 0, 0]);
    for (const p of [[-0.09, 0.963], [0, 0.968], [0.09, 0.963], [0, 0.72]]) m.rod("underSteel", [X(0.272), p[1]!, p[0]!], [X(0.258), p[1]!, p[0]!], 0.018, 6);
    m.rod("coupler", [X(0.5), 0.84, 0], [X(1.54), 0.84, 0], 0.08, 8, false);
  });
}

/** The nose from its tip to the join, with the raised roof behind it; X the place of d behind the tip. */
export function drawNose(m: MeshBuilder, X: At, lined: boolean): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => { for (const s of [1, -1]) { put(m, X, e, FACE_SKIN, s); put(m, X, e, CHAMFER_SKIN, s); put(m, X, e, FLANK_SKIN, s); } });
    facePaint(m, X, e);
    flankPaint(m, X, e, lined);
    raisedRoof(m, X, e);
    apron(m, X, e);
  });
}
