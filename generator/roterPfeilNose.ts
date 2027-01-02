// The cab and bonnet of the SBB "Roter Pfeil" (roterPfeil.ts), from the tip to the joint with the coach
// body behind the cab's side window, measured on the works drawing L 56926 (assets/sbb-roter-pfeil/,
// 114 px/m) and checked on the photographs of 1001 at Baden, of 604 at Cadenazzo and of OeBB 202.
// Heights above the rail, d metres behind the bonnet's tip, z across (positive on the train's right).
//
// Four shells share their edges: the blunt lower front and the sides under the crease (`PLAN`), the dome
// over the crease, falling from the windscreens' foot to it like a pillow and fading out along the cab's
// side window (`dome`), the cab's flat walls - the vee of four panes and the side, all raked back - and
// the roof's cap, whose eave runs in one curve round the flat panes and stands out over them (`EAVE`).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** The coach body: half width of its side, hem, the skirt's fold and top, the height the eave begins at, the crown, the eave's half width. */
export const BODY = { W: 1.455, B: 0.385, fold: 0.48, belly: 0.66, S: 2.8, C: 3.37, eave: 1.487 } as const;
/** The crease round the car, a moulding, and the red edge over the skirt. */
export const CREASE: Pt = [1.545, 1.62];
export const HEM: Pt = [0.66, 0.735];
/** The cab's joint with the coach body, ahead of the door. */
export const JOIN = 4.3;
/** The buffers' faces ahead of the bonnet's tip: 21.5 m over the bonnets, 22.4 m over the buffers. */
export const REACH = 0.45;
/** The roof's section over the side wall, [half width, y]: the eave's sloping underside, its edge, the roof. */
export const ROOF: readonly Pt[] = [[BODY.eave, 2.835], [BODY.eave, 2.867], [1.455, 2.93], [1.37, 3.06], [1.18, 3.195], [0.95, 3.29], [0.56, 3.348]];

type At = (d: number) => number;

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (u: Vec3, v: Vec3): number => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const length = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);
const unit = (u: Vec3): Vec3 => { const l = length(u); return l < 1e-9 ? [0, 1, 0] : [u[0] / l, u[1] / l, u[2] / l]; };
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

// ---------------------------------------------------------------------------
// the cab's walls

/** The walls' corners in plan at 2.1 m: the centre post, the two pillars, the joint; and the same at the eave, raked back. */
const LOW = 2.1, HIGH = 2.84;
const FOOT: readonly Pt[] = [[1.97, 0], [2.245, 0.62], [3.02, 1.23], [JOIN, BODY.W]];
const HEAD: readonly Pt[] = [[2.163, 0], [2.455, 0.658], [3.23, 1.268], [JOIN, BODY.W]];
/** A place on wall k (0 the inner pane's, 1 the wide pane's, 2 the side), `q` along it, at height y. */
function wallAt(k: number, q: number, y: number): Vec3 {
  const t = (y - LOW) / (HIGH - LOW), a = FOOT[k]!, b = FOOT[k + 1]!, a1 = HEAD[k]!, b1 = HEAD[k + 1]!;
  const d0 = mix(a[0], b[0], q), z0 = mix(a[1], b[1], q), d1 = mix(a1[0], b1[0], q), z1 = mix(a1[1], b1[1], q);
  return [mix(d0, d1, t), y, mix(z0, z1, t)];
}

// ---------------------------------------------------------------------------
// the plan under the crease and the dome over it

/** The plan round the bonnet: where it stands over the skirt and at the crease, [d, z, d, z]. */
type Column = readonly [number, number, number, number];
const ROUND: readonly Column[] = [
  [0, 0, 0.246, 0], [0.03, 0.26, 0.272, 0.27], [0.1, 0.44, 0.34, 0.455], [0.19, 0.61, 0.438, 0.62], [0.31, 0.78, 0.56, 0.785], [0.46, 0.92, 0.695, 0.925],
  [0.65, 1.045, 0.85, 1.045], [0.92, 1.17, 1.05, 1.15], [1.27, 1.266, 1.33, 1.247], [1.68, 1.312, 1.68, 1.302],
];
/** Half width of the side under the crease, from behind the bonnet's round on. */
const SIDE: readonly Pt[] = [[1.68, 1.307], [1.95, 1.327], [2.855, 1.394], [3.3, 1.435], [3.7, BODY.W], [JOIN, BODY.W]];
function sideZ(d: number): number {
  let i = 0;
  while (i + 2 < SIDE.length && SIDE[i + 1]![0] < d) i++;
  const a = SIDE[i]!, b = SIDE[i + 1]!;
  return mix(a[1], b[1], Math.min(1, (d - a[0]) / (b[0] - a[0])));
}
/** The dome's height over the crease, and its section: a superellipse of the share `u` from the middle (0) to the edge (1). */
const RISE = 0.515;
const domeY = (u: number): number => CREASE[1] + RISE * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, u), 2.2)), 1 / 2.2);

/** The dome's columns along the cab's walls: [wall, share along it]. */
const ALONG: ReadonlyArray<readonly [number, number]> = [[0, 0], [0, 0.5], [0, 1], [1, 0.33], [1, 0.67], [1, 1], [2, 0.16], [2, 0.36], [2, 0.62], [2, 1]];
/** Where the dome meets each of them: [d, y, z], on the wall at the dome's own height there. */
const SEAT: readonly Vec3[] = ALONG.map((c): Vec3 => {
  let p = wallAt(c[0], c[1], 2);
  for (let k = 0; k < 8; k++) p = wallAt(c[0], c[1], domeY(p[2] / sideZ(p[0])));
  return p;
});
/** All columns of the lower shell: round the bonnet, then abreast of the dome's seat on the cab. */
const COLUMNS: readonly Column[] = [...ROUND, ...SEAT.map((p): Column => { const d = Math.min(JOIN, p[0]), z = sideZ(d); return [d, z, d, z]; })];
/** The rows of the lower shell: how far up the face, and how far the skirt has come in under it. */
const LOWER: ReadonlyArray<readonly [y: number, inward: number]> = [[BODY.B, 0.2], [BODY.fold, 0.065], [0.57, 0.0325], [BODY.belly, 0], [HEM[1], 0], [CREASE[0], 0], [CREASE[1], 0]];
function lowerPoint(row: number, i: number): Vec3 {
  const r = LOWER[row]!, c = COLUMNS[i]!, t = Math.max(0, Math.min(1, (r[0] - HEM[1]) / (CREASE[1] - 0.04 - HEM[1])));
  const d = mix(c[0], c[2], t), z = mix(c[1], c[3], t);
  if (r[1] <= 0) return [d, r[0], z];
  // the skirt comes in square to the plan
  const a = COLUMNS[Math.max(0, i - 1)]!, b = COLUMNS[Math.min(COLUMNS.length - 1, i + 1)]!;
  const u: Pt = i === 0 ? [1, 0] : i === COLUMNS.length - 1 ? [0, -1] : [b[1] - a[1], a[0] - b[0]], l = Math.hypot(u[0], u[1]);
  return [d + (r[1] * u[0]) / l, r[0], Math.max(0, z + (r[1] * u[1]) / l)];
}
/** The dome's rings from the crease in to its seat: shares of the way. */
const RINGS: readonly number[] = [0, 0.016, 0.07, 0.17, 0.34, 0.62, 1];
function domePoint(ring: number, i: number): Vec3 {
  const s = RINGS[ring]!, c = COLUMNS[i]!, k = Math.max(0, i - ROUND.length), seat = SEAT[k]!;
  const end = Math.min(1, seat[2] / sideZ(seat[0]));
  // from the crease (share 1) to the seat's share of the section
  const u = 1 - s * (1 - end);
  return [mix(c[2], Math.min(JOIN, seat[0]), s), ring === RINGS.length - 1 ? seat[1] : domeY(u), mix(c[3], seat[2], s)];
}

// ---------------------------------------------------------------------------
// the roof's cap

/** The eave in plan, one curve round the flat panes; its second number the wall under it: [d, z, wall, share]. */
const EAVE: ReadonlyArray<readonly [number, number, number, number]> = [
  [2.1, 0, 0, 0], [2.125, 0.19, 0, 0.27], [2.205, 0.375, 0, 0.52], [2.32, 0.55, 0, 0.78], [2.455, 0.72, 0, 1], [2.625, 0.89, 1, 0.28], [2.81, 1.05, 1, 0.55], [3.01, 1.19, 1, 0.8],
  [3.22, 1.3, 1, 1], [3.5, 1.375, 2, 0.25], [3.86, 1.433, 2, 0.58], [JOIN, BODY.eave, 2, 1],
];
/** The roof's rows from the eave's edge up to the crown's line. */
const CAP: readonly Pt[] = [...ROOF, [0, BODY.C]];
function roofPoint(row: number, j: number): Vec3 {
  const c = CAP[row]!, e = EAVE[j]!, f = (BODY.eave - c[0]) / BODY.eave;
  const ridge = 3.42 + (JOIN - 3.42) * ((e[0] - 2.1) / (JOIN - 2.1));
  return [mix(e[0], ridge, f), c[1], e[1] * (1 - f)];
}

// ---------------------------------------------------------------------------
// the shells

interface Tri { mat: string; shell: number; p: Vec3[]; n: Vec3[]; face: Vec3 }
/** A grid of points made into triangles that look away from `core`, split along the shorter diagonal. */
function shell(out: Tri[], id: number, rows: number, cols: number, at: (r: number, i: number) => Vec3, paint: (r: number) => string, core: Vec3): void {
  const P: Vec3[][] = Array.from({ length: rows }, (_, r): Vec3[] => Array.from({ length: cols }, (_, i): Vec3 => at(r, i)));
  const normal = (r: number, i: number): Vec3 => {
    const lo = P[Math.max(0, r - 1)]![i]!, hi = P[Math.min(rows - 1, r + 1)]![i]!, row = P[r]!, next = row[Math.min(cols - 1, i + 1)]!;
    const back: Vec3 = i === 0 ? [next[0], next[1], -next[2]] : row[i - 1]!;
    const n = unit(cross(minus(next, back), minus(hi, lo)));
    return dot(n, minus(row[i]!, core)) < 0 ? [-n[0], -n[1], -n[2]] : n;
  };
  const N: Vec3[][] = P.map((row, r): Vec3[] => row.map((_, i): Vec3 => normal(r, i)));
  const add = (mat: string, c: ReadonlyArray<readonly [number, number]>): void => {
    const p = c.map((k): Vec3 => P[k[0]]![k[1]]!), q = cross(minus(p[1]!, p[0]!), minus(p[2]!, p[0]!));
    if (length(q) < 1e-6) return;
    const f = unit(q), w = dot(f, minus(p[0]!, core)) < 0 ? -1 : 1;
    out.push({ mat, shell: id, p, n: c.map((k): Vec3 => N[k[0]]![k[1]]!), face: [f[0] * w, f[1] * w, f[2] * w] });
  };
  for (let r = 0; r + 1 < rows; r++) for (let i = 0; i + 1 < cols; i++) {
    const mat = paint(r);
    if (length(minus(P[r]![i]!, P[r + 1]![i + 1]!)) <= length(minus(P[r + 1]![i]!, P[r]![i + 1]!))) { add(mat, [[r, i], [r, i + 1], [r + 1, i + 1]]); add(mat, [[r, i], [r + 1, i + 1], [r + 1, i]]); }
    else { add(mat, [[r, i], [r, i + 1], [r + 1, i]]); add(mat, [[r, i + 1], [r + 1, i + 1], [r + 1, i]]); }
  }
}
const SHELL_LOWER = 0, SHELL_DOME = 1, SHELL_WALL = 2, SHELL_ROOF = 3;
const TRIS: readonly Tri[] = (() => {
  const out: Tri[] = [], core: Vec3 = [3.6, 1.5, 0];
  shell(out, SHELL_LOWER, LOWER.length, COLUMNS.length, lowerPoint, (r) => (r < 3 ? "skirtP" : "red"), core);
  shell(out, SHELL_DOME, RINGS.length, COLUMNS.length, domePoint, () => "red", [3.0, 1.2, 0]);
  // the walls stand on the dome's seat, past the eave's underside
  for (let k = 0; k < 3; k++) {
    const own = ALONG.map((c, i): number => (c[0] === k ? i : -1)).filter((i) => i >= 0), from = k === 0 ? own : [own[0]! - 1, ...own];
    shell(out, SHELL_WALL, 2, from.length, (r, j) => { const i = from[j]!, c = ALONG[i]!; return r === 0 ? SEAT[i]! : wallAt(k, c[0] === k ? c[1] : 0, k === 2 && c[1] === 1 ? BODY.S : HIGH); }, () => "red", core);
  }
  shell(out, SHELL_ROOF, CAP.length, EAVE.length, roofPoint, () => "roofS", [4.2, 2.5, 0]);
  return out;
})();
/** The floor under the bonnet, across from the skirt's foot. */
const FLOOR: readonly Vec3[] = (() => {
  const out: Vec3[] = [];
  for (let i = 0; i + 1 < COLUMNS.length; i++) { const a = lowerPoint(0, i), b = lowerPoint(0, i + 1); out.push([a[0], a[1], 0], a, b, [a[0], a[1], 0], b, [b[0], b[1], 0]); }
  return out;
})();
/** The eave's underside, from its edge in to the walls: dark, seen from the platform. */
const SOFFIT: readonly Vec3[] = (() => {
  const out: Vec3[] = [];
  const near = (j: number): Vec3 => { const e = EAVE[j]!; return [e[0], ROOF[0]![1], e[1]]; };
  const far = (j: number): Vec3 => { const e = EAVE[j]!, p = wallAt(e[2], e[3], BODY.S); return j === EAVE.length - 1 ? [JOIN, BODY.S, BODY.W] : [p[0] + 0.008, p[1], Math.max(0, p[2] - (e[3] > 0 ? 0.006 : 0))]; };
  for (let j = 0; j + 1 < EAVE.length; j++) out.push(near(j), far(j), far(j + 1), near(j), far(j + 1), near(j + 1));
  return out;
})();

// ---------------------------------------------------------------------------
// laying on the shells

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
/** Convex polygons laid `proud` of one shell on side s, cut along its folds and lifted by its smooth normals: [z, y] seen from ahead (`axis` 2, z positive outward on that side) or [d, y] from the side (`axis` 0). */
function lay(m: MeshBuilder, X: At, e: number, s: number, on: number, axis: 0 | 2, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void {
  for (const t of TRIS) {
    if (t.shell !== on) continue;
    const f = t.p.map((p): Pt => [p[axis], p[1]]), area = areaOf(f);
    if (Math.abs(area) < 2e-6 || Math.abs(t.face[axis === 2 ? 0 : 2]) < 0.02) continue;
    const order: readonly number[] = area > 0 ? [0, 1, 2] : [0, 2, 1];
    for (const poly of polys) {
      let q: Pt[] = poly.map((p) => p);
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, f[order[k]!]!, f[order[(k + 1) % 3]!]!);
      if (q.length < 3 || Math.abs(areaOf(q)) < 2e-6) continue;
      const up = q.map((p): Vec3 => {
        const k1 = areaOf([f[0]!, p, f[2]!]) / area, k2 = areaOf([f[0]!, f[1]!, p]) / area, k0 = 1 - k1 - k2;
        const v = (j: number): number => t.p[0]![j]! * k0 + t.p[1]![j]! * k1 + t.p[2]![j]! * k2 + proud * (t.n[0]![j]! * k0 + t.n[1]![j]! * k1 + t.n[2]![j]! * k2);
        return [X(v(0)), v(1), s * Math.max(0, v(2))];
      });
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 5e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.face[0], t.face[1], s * t.face[2]]);
    }
  }
}
const threes = (t: readonly Pt[]): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
const rect = (a0: number, a1: number, y0: number, y1: number): Pt[] => [[a0, y0], [a1, y0], [a1, y1], [a0, y1]];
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

// ---------------------------------------------------------------------------
// the panes

/** The panes on their walls, [share along the wall at 2.1 m, y, corner radius]: the inner pane, the wide pane with its sill falling to the side, the cab's side window with its round rear. */
const PANES: ReadonlyArray<readonly [name: string, wall: number, outline: ReadonlyArray<readonly [number, number, number]>]> = [
  ["inner windscreen", 0, [[0.055, 2.165, 0.03], [0.945, 2.155, 0.03], [0.945, 2.7, 0.03], [0.055, 2.7, 0.03]]],
  ["wide windscreen", 1, [[0.045, 2.135, 0.03], [0.955, 1.99, 0.03], [0.955, 2.71, 0.03], [0.045, 2.71, 0.03]]],
  ["cab side window", 2, [[0.045, 2.0, 0.03], [0.77, 2.0, 0.09], [0.77, 2.71, 0.16], [0.045, 2.71, 0.03]]],
];
/** A polygon [share, y] on wall k, `proud` of it. */
function onWall(m: MeshBuilder, X: At, e: number, s: number, k: number, mat: string, poly: readonly Pt[], proud: number): void {
  const a = wallAt(k, 0, LOW), b = wallAt(k, 1, LOW), c = wallAt(k, 0, HIGH), g = unit(cross(minus(b, a), minus(c, a)));
  const n: Vec3 = g[2] < 0 || (Math.abs(g[2]) < 1e-9 && g[0] > 0) ? [-g[0], -g[1], -g[2]] : g, pts: Vec3[] = [];
  const at = (p: Pt): Vec3 => { const v = wallAt(k, p[0], p[1]); return [X(v[0] + n[0] * proud), v[1] + n[1] * proud, s * (v[2] + n[2] * proud)]; };
  for (let i = 1; i + 1 < poly.length; i++) pts.push(at(poly[0]!), at(poly[i]!), at(poly[i + 1]!));
  m.facets(mat, pts, [-e * n[0], n[1], s * n[2]]);
}
function glazing(m: MeshBuilder, X: At, e: number, s: number): void {
  for (const p of PANES) m.scope(p[0], () => {
    const k = p[1], a = wallAt(k, 0, LOW), b = wallAt(k, 1, LOW), len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    // in metres along the wall while the outline is rounded and drawn in
    const outer = roundCorners(p[2].map((c): readonly [number, number, number] => [c[0] * len, c[1], c[2]]));
    const ring = (w: number): Pt[] => (w > 0 ? inset(outer, w) : outer).map((q): Pt => [q[0] / len, q[1]]);
    onWall(m, X, e, s, k, "rubber", ring(0), 0.005);
    onWall(m, X, e, s, k, "paneEdge", ring(0.012), 0.008);
    onWall(m, X, e, s, k, "cabGlass", ring(0.024), 0.011);
    // the side window slides in two halves; the right inner pane carries a shade's bar
    if (k === 2) onWall(m, X, e, s, k, "rubber", rect(0.508, 0.526, 2.03, 2.68), 0.015);
    if (k === 0) onWall(m, X, e, s, k, "paneEdge", rect(0.095, 0.905, 2.585, 2.603), 0.015);
  });
  m.scope("wiper", () => {
    // hung from the eave over the wide pane, its blade parked across the upper corner
    const at = (q: number, y: number, off: number): Vec3 => { const v = wallAt(1, q, y); return [X(v[0] - off * 0.6), y, s * (v[2] + off * 0.75)]; };
    m.rod("wiperDark", at(0.55, 2.76, 0.035), at(0.9, 2.42, 0.045), 0.011, 5);
    m.rod("wiperDark", at(0.66, 2.66, 0.028), at(0.97, 2.36, 0.028), 0.009, 4);
    m.rod("wiperDark", at(0.55, 2.76, 0), at(0.55, 2.76, 0.06), 0.024, 6);
  });
}

// ---------------------------------------------------------------------------
// what stands on the bonnet

const LAMP = { y: 1.37, z: 0.8, r: 0.125 };
/** A round body along x of stations [d, radius] about the axis `z`, `y`, its front (the first station) closed by a disc. */
export function turned(m: MeshBuilder, X: At, mat: string, st: readonly Pt[], z: number, y: number, n: number): void {
  const e = Math.sign(X(0) - X(1)), P = (d: number, r: number, k: number): Vec3 => [X(d), y + r * Math.sin((2 * Math.PI * k) / n), z + r * Math.cos((2 * Math.PI * k) / n)];
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i]!, b = st[i + 1]!, back = Math.abs(b[0] - a[0]);
    for (let k = 0; k < n; k++) {
      const t = (2 * Math.PI * (k + 0.5)) / n, out: Vec3 = [e * (b[1] - a[1]), back * Math.sin(t), back * Math.cos(t)];
      m.facets(mat, [P(a[0], a[1], k), P(a[0], a[1], k + 1), P(b[0], b[1], k + 1), P(a[0], a[1], k), P(b[0], b[1], k + 1), P(b[0], b[1], k)], out);
    }
  }
  const f = st[0]!, disc: Vec3[] = [];
  for (let k = 1; k + 1 < n; k++) disc.push(P(f[0], f[1], 0), P(f[0], f[1], k), P(f[0], f[1], k + 1));
  m.facets(mat, disc, [e, 0, 0]);
}
function headLamp(m: MeshBuilder, X: At, s: number): void {
  const z = s * LAMP.z, y = LAMP.y;
  // a torpedo standing out of the bonnet's shoulder, its lens looking straight ahead
  m.scope("housing", () => turned(m, X, "red", [[0.35, LAMP.r], [0.6, LAMP.r], [0.84, 0.05]], z, y, 14));
  m.scope("rim", () => turned(m, X, "lampRim", [[0.325, LAMP.r - 0.008], [0.362, LAMP.r + 0.008]], z, y, 14));
  m.scope("lens", () => turned(m, X, "lampHead", [[0.308, 0.07], [0.327, LAMP.r - 0.024]], z, y, 14));
}
const BUFFER = { y: 1.05, z: 0.875 };
function buffer(m: MeshBuilder, X: At, s: number): void {
  const z = s * BUFFER.z, y = BUFFER.y;
  // the red housing swells back into the bonnet's side and ends round behind it
  m.scope("housing", () => turned(m, X, "red", [[-0.34, 0.128], [0.2, 0.182], [0.66, 0.212], [0.9, 0.18], [1.06, 0.06]], z, y, 14));
  m.scope("collar", () => turned(m, X, "bufferDark", [[-0.385, 0.1], [-0.338, 0.138]], z, y, 10));
  m.scope("head", () => turned(m, X, "bufferDark", [[-REACH, 0.14], [-REACH + 0.016, 0.228], [-REACH + 0.05, 0.215], [-REACH + 0.066, 0.1]], z, y, 16));
}

function panels(m: MeshBuilder, X: At, e: number, s: number, number: string): void {
  const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, SHELL_LOWER, 0, mat, polys, proud);
  const ahead = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, SHELL_LOWER, 2, mat, polys, proud);
  m.scope("bonnet grille", () => {
    // leaning forward over its foot like the front, its slats upright
    const edge = (t: number, y: number): number => mix(0.69, 1.53, t) - 0.13 * ((1.5 - y) / 0.42), slat = (a: number, b: number, y0: number, y1: number): Pt[] => [[edge(a, y0), y0], [edge(b, y0), y0], [edge(b, y1), y1], [edge(a, y1), y1]];
    on("grilleRim", [slat(0, 1, 1.08, 1.5)], 0.005);
    on("grilleDark", [slat(0.025, 0.975, 1.1, 1.48)], 0.009);
    on("grilleSlat", Array.from({ length: 11 }, (_, i): Pt[] => slat(0.07 + 0.08 * i, 0.095 + 0.08 * i, 1.1, 1.48)), 0.015);
  });
  m.scope("side louvres", () => {
    on("seam", [rect(2.95, 4.05, 1.09, 1.5)], 0.004);
    on("red", [rect(2.962, 4.038, 1.102, 1.488)], 0.007);
    on("seam", Array.from({ length: 10 }, (_, i): Pt[] => rect(3.02 + 0.1 * i, 3.033 + 0.1 * i, 1.125, 1.465)), 0.01);
  });
  m.scope("covers", () => {
    const frame = (d0: number, d1: number, y0: number, y1: number): void => on("seam", [rect(d0, d1, y0, y0 + 0.01), rect(d0, d1, y1 - 0.01, y1), rect(d0, d0 + 0.01, y0 + 0.01, y1 - 0.01), rect(d1 - 0.01, d1, y0 + 0.01, y1 - 0.01)], 0.005);
    frame(2.25, 2.84, 1.2, 1.52);
    on("seam", [rect(1.9, 1.912, 0.74, 1.54), rect(4.22, 4.23, 0.74, 1.54)], 0.005);
  });
  m.scope("dome seams", () => {
    lay(m, X, e, s, SHELL_DOME, 0, "seam", [rect(1.9, 1.912, 1.62, 2.14)], 0.004);
    lay(m, X, e, s, SHELL_DOME, 2, "seam", [rect(0, 0.005, 1.62, 2.14)], 0.004);
  });
  m.scope("front doors", () => {
    ahead("seam", [rect(0, 0.006, 0.75, 1.54), rect(0.497, 0.51, 0.75, 1.54)], 0.005);
    ahead("plateWhite", [rect(0.36, 0.45, 0.78, 0.8), rect(0.2, 0.28, 1.28, 1.3)], 0.006);
  });
  m.scope("running number", () => {
    // RCe 2/4 604, the axle figures small about their stroke, read from the left
    const y = 0.93, h = 0.135, w = 0.072, gap = 0.021, width = 0.86, dir = s * e > 0 ? -1 : 1, d0 = 3.66 - dir * (width / 2);
    const put = (text: string, u: number, v: number, hh: number, ww: number, g: number): void => {
      const t = strokeText(text, u, v, hh, ww, g, false, hh * 0.15);
      on("letterPale", threes(t.map((p): Pt => [d0 + dir * p[0], y + p[1]])), 0.006);
    };
    const words = number.split(" "), figures = words[1]!.split("/");
    put(words[0]!, 0, 0, h, w, gap);
    const at = strokeWidth(words[0]!, w, gap) + 0.05;
    put(figures[0]!, at, 0.062, 0.073, 0.045, 0.01);
    put(figures[1]!, at + 0.085, 0, 0.073, 0.045, 0.01);
    on("letterPale", [[[at + 0.03, 0], [at + 0.042, 0], [at + 0.1, h], [at + 0.088, h]].map((p): Pt => [d0 + dir * p[0]!, y + p[1]!])], 0.0075);
    put(words[2]!, at + 0.18, 0, h, w, gap);
  });
}

/** A moulding round the lower shell between two heights, `proud` of it: its face, its top and, where it is seen from the platform, its foot. */
function moulding(m: MeshBuilder, X: At, e: number, mat: string, y: Pt, proud: number, foot: boolean): void {
  const at = (yy: number, i: number): Vec3 => {
    const c = COLUMNS[i]!, t = Math.max(0, Math.min(1, (yy - HEM[1]) / (CREASE[1] - 0.04 - HEM[1])));
    return [mix(c[0], c[2], t), yy, mix(c[1], c[3], t)];
  };
  const out = (p: Vec3, i: number, off: number): Vec3 => {
    const a = at(p[1], Math.max(0, i - 1)), b = at(p[1], Math.min(COLUMNS.length - 1, i + 1));
    const u: Pt = i === 0 ? [-1, 0] : i === COLUMNS.length - 1 ? [0, 1] : [a[2] - b[2], b[0] - a[0]], l = Math.hypot(u[0], u[1]);
    return [p[0] + (off * u[0]) / l, p[1], p[2] + (off * u[1]) / l];
  };
  for (const s of [1, -1]) for (let i = 0; i + 1 < COLUMNS.length; i++) {
    const P = (yy: number, j: number, off: number): Vec3 => { const v = out(at(yy, j), j, off); return [X(v[0]), v[1], s * v[2]]; };
    const mid = at(y[0], i), nxt = at(y[0], i + 1), face: Vec3 = [e * (nxt[2] - mid[2]), 0, s * (nxt[0] - mid[0])];
    const slope = Math.min(0.012, (y[1] - y[0]) / 3);
    m.facets(mat, [P(y[0], i, proud), P(y[0], i + 1, proud), P(y[1] - slope, i + 1, proud), P(y[0], i, proud), P(y[1] - slope, i + 1, proud), P(y[1] - slope, i, proud)], face);
    m.facets(mat, [P(y[1] - slope, i, proud), P(y[1] - slope, i + 1, proud), P(y[1], i + 1, -0.012), P(y[1] - slope, i, proud), P(y[1], i + 1, -0.012), P(y[1], i, -0.012)], [0, 1, 0]);
    if (foot) m.facets("seam", [P(y[0], i, proud), P(y[0], i + 1, proud), P(y[0], i + 1, -0.004), P(y[0], i, proud), P(y[0], i + 1, -0.004), P(y[0], i, -0.004)], [0, -1, 0]);
  }
}

function coupling(m: MeshBuilder, X: At): void {
  m.scope("hook", () => {
    const box = (d0: number, d1: number, y0: number, y1: number, z: number): void => block(m, "couplerDark", Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, -z, z);
    box(-0.02, 0.16, 0.98, 1.14, 0.1);
    box(-0.15, 0.0, 1.03, 1.1, 0.028);
    // the hook's open jaw
    const jaw: readonly Pt[] = [[-0.13, 1.09], [-0.21, 1.08], [-0.235, 0.99], [-0.16, 0.945], [-0.1, 0.975]];
    for (let i = 0; i + 1 < jaw.length; i++) m.rod("couplerDark", [X(jaw[i]![0]), jaw[i]![1], 0], [X(jaw[i + 1]![0]), jaw[i + 1]![1], 0], 0.03, 5);
  });
  m.scope("hoses", () => {
    for (const s of [1, -1]) {
      const z = s * 0.47, way: readonly Vec3[] = [[0.26, 1.02, z], [-0.02, 0.97, z], [-0.06, 0.7, z * 1.04], [-0.01, 0.52, z * 1.04]];
      for (let i = 0; i + 1 < way.length; i++) { const a = way[i]!, b = way[i + 1]!; m.rod("hose", [X(a[0]), a[1], a[2]], [X(b[0]), b[1], b[2]], 0.026, 6); }
      m.rod("couplerDark", [X(-0.01), 0.53, z * 1.04], [X(0.0), 0.44, z * 1.04], 0.036, 6);
    }
  });
}

/** The lamps on the roof's brow: the white one over the hooded red one, before their grey fairing. */
function topLamps(m: MeshBuilder, X: At, e: number): void {
  m.scope("fairing", () => {
    const side: readonly Pt[] = [[2.15, 2.875], [2.15, 3.27], [2.19, 3.305], [2.62, 3.33], [3.0, 3.33], [2.5, 2.875]];
    const ring = side.map((p): [number, number] => [X(p[0]), p[1]]), face: Ring = e > 0 ? ring : ring.map((_, i): [number, number] => ring[ring.length - 1 - i]!);
    m.sweep("roofS", "z", face, -0.075, face, 0.075);
  });
  const lamp = (name: string, y: number, r: number, from: number, lens: string): void => m.scope(name, () => {
    turned(m, X, "roofS", [[from + 0.02, r], [2.13, r], [2.22, r * 0.6]], 0, y, 14);
    turned(m, X, "lampRim", [[from, r - 0.008], [from + 0.025, r + 0.008]], 0, y, 14);
    turned(m, X, lens, [[from - 0.014, r * 0.55], [from + 0.002, r - 0.018]], 0, y, 14);
  });
  lamp("top head lamp", 3.17, 0.118, 2.02, "lampHead");
  lamp("top tail lamp", 2.945, 0.1, 2.05, "lampTail");
  m.scope("hood", () => {
    // half a tube over the red lamp, longest at the top
    const r = 0.113;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 6, b = ((i + 1) * Math.PI) / 6, lip = (t: number): number => 2.055 - 0.11 * Math.sin(t);
      const P = (t: number, d: number, rr: number): Vec3 => [X(d), 2.945 + rr * Math.sin(t), rr * Math.cos(t)];
      const out: Vec3 = [0, Math.sin((a + b) / 2), Math.cos((a + b) / 2)];
      m.facets("roofS", [P(a, 2.13, r), P(b, 2.13, r), P(b, lip(b), r), P(a, 2.13, r), P(b, lip(b), r), P(a, lip(a), r)], out);
      m.facets("grilleDark", [P(a, 2.06, r - 0.004), P(b, 2.06, r - 0.004), P(b, lip(b), r - 0.004), P(a, 2.06, r - 0.004), P(b, lip(b), r - 0.004), P(a, lip(a), r - 0.004)], [0, -out[1], -out[2]]);
    }
  });
}

/** The vent's slotted field low on the cab roof, on its folds, and the seam behind it. */
function roofMarks(m: MeshBuilder, X: At, e: number, s: number): void {
  const row = 2, from = 5, to = 8;
  for (let j = from; j < to; j++) {
    const a = roofPoint(row, j), b = roofPoint(row, j + 1), c = roofPoint(row + 1, j + 1), d = roofPoint(row + 1, j), n = unit(cross(minus(b, a), minus(d, a)));
    const w = n[1] < 0 ? -1 : 1, off: Vec3 = [n[0] * w * 0.006, n[1] * w * 0.006, n[2] * w * 0.006];
    const P = (u: number, v: number): Vec3 => {
      const v3 = (k: 0 | 1 | 2): number => mix(mix(a[k], b[k], u), mix(d[k], c[k], u), v) + off[k];
      return [X(v3(0)), v3(1), s * v3(2)];
    };
    for (let k = 0; k < 3; k++) {
      const v0 = 0.16 + 0.24 * k, v1 = v0 + 0.13;
      m.facets("ventDark", [P(0, v0), P(1, v0), P(1, v1), P(0, v0), P(1, v1), P(0, v1)], [-e * off[0], off[1], s * off[2]]);
    }
  }
}

/** The whole cab ahead of the joint; X maps d to the model's x. */
export function drawArrowNose(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) {
    const scope = s > 0 ? "right" : "left";
    m.scope("skin", () => { for (const t of TRIS) m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.face[0], t.face[1], s * t.face[2]]); });
    m.scope("brow underside", () => m.facets("eaveShade", SOFFIT.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [0, -1, 0]));
    m.scope("floor", () => m.facets("under", FLOOR.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [0, -1, 0]));
    m.scope(scope, () => {
      glazing(m, X, e, s);
      m.scope("head lamp", () => headLamp(m, X, s));
      m.scope("buffer", () => buffer(m, X, s));
      panels(m, X, e, s, number);
      m.scope("roof vent", () => roofMarks(m, X, e, s));
    });
  }
  m.scope("crease", () => moulding(m, X, e, "red", CREASE, 0.018, true));
  m.scope("hem", () => moulding(m, X, e, "red", HEM, 0.016, false));
  m.scope("top lamps", () => topLamps(m, X, e));
  m.scope("coupling", () => coupling(m, X));
}
