// The body of the OBB 2043 (atObb2043.ts): the shell as one skin of shared nodes, the cab
// ends, the two sides and the roof. Measured through the cameras of five photographs solved
// together (2043 005 from the side, from ahead and at Koetschach, 2043 043 at Wels, 2043.54;
// assets/obb-2043/SOURCES.md), metres, x from the middle, r to the reader's right of the middle:
//
// - the face is two flat panes meeting in a shallow keel on the centre line (0.10 m of setback per
//   metre), upright to 2.72 m, leaning back 0.15 m to the roof's edge at 3.68 m, where it breaks
//   sharply into the roof's slope (no brow: the roof sheet stands out only 15 mm); the corners are
//   tight (0.28 m across, 0.20 m along);
// - windscreens r 0.14 - 1.15, 2.80 - 3.52 m; headlights r 0.88 at 1.53 m, tail lamps at 1.79 m;
// - the lamp hood 0.86 m wide, its crown at 4.04 m: no higher than the roof behind it;
// - the cab window 6.37 - 6.85 m, the door 5.68 - 6.23 m, ten openings 0.885 m wide at a pitch of
//   0.996 m, centred on the body; the radiator grille 3.90 - 4.90 m and the louvre behind the "2" end;
// - one upright rail an end, at the reader's right-hand corner only.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import { lerpTable } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";

export type Table = ReadonlyArray<readonly [number, number]>;
type Pt = readonly [number, number];
type Poly = ReadonlyArray<readonly [number, number]>;
/** A point of a surface: u to the reader's right (a side: model x), v = y, d off the skin. */
type Place = (u: number, v: number, d: number) => Vec3;

/** A bent tube through the points, its bends mitred: one ring a point, shared by both pieces. */
export function pipe(m: MeshBuilder, mat: string, path: readonly Vec3[], rad: number, n: number): void {
  const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a: Vec3): Vec3 => { const l = Math.sqrt(dot(a, a)); return [a[0] / l, a[1] / l, a[2] / l]; };
  const last = path.length - 1, d0 = unit(sub(path[1]!, path[0]!));
  const e0 = unit(cross(d0, Math.abs(d0[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), f0 = cross(d0, e0);
  let ring: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * (i + 0.5)) / n, u = rad * Math.cos(a), v = rad * Math.sin(a), o = path[0]!;
    ring.push([o[0] + e0[0] * u + f0[0] * v, o[1] + e0[1] * u + f0[1] * v, o[2] + e0[2] * u + f0[2] * v]);
  }
  const lid = (q: readonly Vec3[], w: Vec3): void => {
    const pts: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) pts.push(q[0]!, q[i]!, q[i + 1]!);
    m.facets(mat, pts, w);
  };
  lid(ring, [-d0[0], -d0[1], -d0[2]]);
  for (let k = 0; k < last; k++) {
    const a = path[k]!, b = path[k + 1]!, d = unit(sub(b, a));
    const e = k + 1 < last ? unit(sub(path[k + 2]!, b)) : d;
    // the plane halfway through the bend
    const h = unit([d[0] + e[0], d[1] + e[1], d[2] + e[2]]);
    const next = ring.map((p): Vec3 => { const t = dot(sub(b, p), h) / dot(d, h); return [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t]; });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, p = ring[i]!, q = ring[j]!, u = next[i]!, v = next[j]!;
      const w: Vec3 = [(p[0] + q[0]) / 2 - a[0], (p[1] + q[1]) / 2 - a[1], (p[2] + q[2]) / 2 - a[2]], t = dot(w, d);
      m.facets(mat, [p, q, v, p, v, u], [w[0] - d[0] * t, w[1] - d[1] * t, w[2] - d[2] * t]);
    }
    ring = next;
    if (k + 1 === last) lid(ring, d);
  }
}

/** The sill's top, the crease under the windows, the roof's edge, the crown. */
export const FLOOR = 1.31;
export const CREASE = 2.72;
export const EAVE = 3.68;
export const CROWN = 4.12;
/** The keel: how far the face falls back per metre off the centre line. */
const KEEL = 0.1;
/** The face's centre line [y, x] and the half width [y, z], bottom first. */
export const NOSE: Table = [[FLOOR, 7.24], [CREASE, 7.24], [EAVE, 7.094], [3.8, 6.97], [3.92, 6.82], [4.0, 6.67], [4.07, 6.42], [CROWN, 6.05]];
export const HALF_WIDTH: Table = [[FLOOR, 1.48], [CREASE, 1.48], [EAVE, 1.36], [3.8, 1.3], [3.92, 1.19], [4.0, 1.04], [4.07, 0.76], [CROWN, 0.38]];
/** The corner's reach across (z) and along (x). */
const CORNER_Z: Table = [[EAVE, 0.28], [CROWN, 0.2]];
const CORNER_X: Table = [[EAVE, 0.2], [CROWN, 0.22]];
const CORNER_STEPS = 6;
/** Where the cab's own paint ends on the side. */
export const CAB_BACK = 5.48;

const noseX = (y: number): number => lerpTable(NOSE, y);
const halfW = (y: number): number => lerpTable(HALF_WIDTH, y);

/** A quarter of the outline at height y, `d` outside it: [x, z] from the keel round to the side's start and the cab's back. */
function quarter(y: number, d: number): Array<[number, number]> {
  const w = halfW(y), cz = lerpTable(CORNER_Z, y), cx = lerpTable(CORNER_X, y);
  const zf = w - cz, xf = noseX(y) - KEEL * zf;
  const out: Array<[number, number]> = [[noseX(y) + d, 0]];
  for (let i = 0; i <= CORNER_STEPS; i++) {
    const t = ((i / CORNER_STEPS) * Math.PI) / 2;
    out.push([xf - cx * (1 - Math.cos(t)) + d * Math.cos(t), zf + cz * Math.sin(t) + d * Math.sin(t)]);
  }
  out.push([CAB_BACK, w + d]);
  return out;
}

/** The whole outline at height y, counter-clockwise from above, `d` outside the skin; neighbouring heights share its nodes. */
function outline(y: number, d: number): Array<[number, number]> {
  const q = quarter(y, d), n = q.length;
  const out: Array<[number, number]> = [];
  for (let i = n - 1; i >= 0; i--) out.push([q[i]![0], q[i]![1]]);
  for (let i = 1; i < n; i++) out.push([q[i]![0], -q[i]![1]]);
  for (let i = n - 1; i >= 0; i--) out.push([-q[i]![0], -q[i]![1]]);
  for (let i = 1; i < n; i++) out.push([-q[i]![0], q[i]![1]]);
  return out;
}

/** The skin's colour between two heights: on the cabs (ahead of CAB_BACK) and between them. */
export type SkinPaint = ReadonlyArray<{ top: number; cab: string; mid: string }>;

/** The skin: every colour edge is a ring of the shell itself, so no paint lies over a facet. */
export function skin(m: MeshBuilder, paint: SkinPaint): void {
  const ys: number[] = [FLOOR];
  for (const p of paint) ys.push(p.top);
  const mats = paint.map((p): [string, string] => [p.cab, p.mid]);
  for (let k = 0; k + 1 < ys.length; k++) {
    const lo = outline(ys[k]!, 0), hi = outline(ys[k + 1]!, 0), n = lo.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const long = Math.abs(lo[i]![0] - lo[j]![0]) > 9;
      m.quad(long ? mats[k]![1] : mats[k]![0], [lo[i]![0], ys[k]!, lo[i]![1]], [lo[j]![0], ys[k]!, lo[j]![1]], [hi[j]![0], ys[k + 1]!, hi[j]![1]], [hi[i]![0], ys[k + 1]!, hi[i]![1]]);
    }
  }
}

/** The roof over the skin: its tiers to the crown, and its sheet's edge 15 mm out over the face, the corners and the sides. */
export function roof(m: MeshBuilder, mat: string): void {
  const ys: readonly number[] = [EAVE, 3.8, 3.92, 4.0, 4.07, CROWN];
  const up = (a: Array<[number, number]>, ya: number, b: Array<[number, number]>, yb: number, paint: string): void => {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      m.quad(paint, [a[i]![0], ya, a[i]![1]], [a[j]![0], ya, a[j]![1]], [b[j]![0], yb, b[j]![1]], [b[i]![0], yb, b[i]![1]]);
    }
  };
  for (let k = 0; k + 1 < ys.length; k++) up(outline(ys[k]!, 0), ys[k]!, outline(ys[k + 1]!, 0), ys[k + 1]!, mat);
  m.scope("crown", () => m.cap(mat, outline(CROWN, 0), CROWN));
  m.scope("edge", () => {
    const y0 = EAVE - 0.012, y1 = EAVE + 0.012, out = EDGE_REACH;
    m.scope("underside", () => up(outline(y0, -0.006), y0, outline(y0, out), y0, "soffit"));
    up(outline(y0, out), y0, outline(y1, out), y1, mat);
    up(outline(y1, out), y1, outline(y1 + 0.006, -0.012), y1 + 0.006, mat);
  });
}
/** How far the roof sheet's edge stands out over the face. */
export const EDGE_REACH = 0.015;

/** The tread plate round each end, on the sill's top, back to under the cab window. */
export function treadPlate(m: MeshBuilder): void {
  const y1 = FLOOR + 0.004, y0 = FLOOR - 0.036, back = 6.47;
  const path = (d: number): Array<[number, number]> => {
    const q = quarter(FLOOR, d);
    q[q.length - 1] = [back, q[q.length - 1]![1]];
    // beside the cab it keeps inside the 3.1 m gauge
    const out: Array<[number, number]> = [];
    for (let i = q.length - 1; i >= 0; i--) out.push([q[i]![0], -Math.min(q[i]![1], 1.545)]);
    for (let i = 1; i < q.length; i++) out.push([q[i]![0], Math.min(q[i]![1], 1.545)]);
    return out;
  };
  // carried in under the skin, over the headstock's set-back beam: nothing is open between them
  const a = path(-0.1), b = path(0.09);
  for (let i = 0; i + 1 < a.length; i++) {
    const p = a[i]!, q = a[i + 1]!, r = b[i + 1]!, s = b[i]!;
    m.facets("tread", [[p[0], y1, p[1]], [q[0], y1, q[1]], [r[0], y1, r[1]], [p[0], y1, p[1]], [r[0], y1, r[1]], [s[0], y1, s[1]]], [0, 1, 0]);
    m.facets("tread", [[p[0], y0, p[1]], [q[0], y0, q[1]], [r[0], y0, r[1]], [p[0], y0, p[1]], [r[0], y0, r[1]], [s[0], y0, s[1]]], [0, -1, 0]);
    m.facets("tread", [[s[0], y0, s[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [s[0], y0, s[1]], [r[0], y1, r[1]], [s[0], y1, s[1]]], [s[0] + r[0] - p[0] - q[0], 0, s[1] + r[1] - p[1] - q[1]]);
  }
  for (const i of [0, a.length - 1]) {
    const p = a[i]!, s = b[i]!;
    m.facets("tread", [[p[0], y0, p[1]], [s[0], y0, s[1]], [s[0], y1, s[1]], [p[0], y0, p[1]], [s[0], y1, s[1]], [p[0], y1, p[1]]], [-1, 0, 0]);
  }
}

// --- laying things on the skin ------------------------------------------------------------

/** Clips a convex polygon to one side of u = at (axis 0) or v = at (axis 1). */
function cut(poly: Poly, axis: number, at: number, keep: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!;
    const da = keep * ((axis === 0 ? a[0] : a[1]) - at), db = keep * ((axis === 0 ? b[0] : b[1]) - at);
    if (da >= 0) out.push(a);
    if ((da > 1e-9 && db < -1e-9) || (da < -1e-9 && db > 1e-9)) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  }
  return out;
}

const areaOf = (q: Poly): number => {
  let a = 0;
  for (let i = 0; i < q.length; i++) a += q[i]![0] * q[(i + 1) % q.length]![1] - q[(i + 1) % q.length]![0] * q[i]![1];
  return Math.abs(a) / 2;
};

/** A surface: its points, the way it looks, and the u and v where it bends. */
interface Skin { at: Place; n: Vec3; us: readonly number[]; vs: readonly number[] }
/** The front end (drawn at +x; the rear is the same end turned round): offsets run along x, so the keel stays closed. */
const FACE: Skin = { at: (r, y, d) => [noseX(y) - KEEL * Math.abs(r) + d, y, -r], n: [1, 0, 0], us: [0], vs: [CREASE] };
const sideSkin = (s: number): Skin => ({ at: (x, y, d) => [x, y, s * (halfW(y) + d)], n: [0, 0, s], us: [], vs: [CREASE] });

/** Convex polygons painted d off the skin, cut where it bends. */
function paint(m: MeshBuilder, mat: string, k: Skin, polys: readonly Poly[], d: number): void {
  const pts: Vec3[] = [];
  for (const q of polys) {
    let parts: Poly[] = [q];
    for (const u of k.us) parts = parts.flatMap((p): Poly[] => [cut(p, 0, u, 1), cut(p, 0, u, -1)]);
    for (const v of k.vs) parts = parts.flatMap((p): Poly[] => [cut(p, 1, v, 1), cut(p, 1, v, -1)]);
    for (const p of parts) {
      if (p.length < 3 || areaOf(p) < 1e-7) continue;
      for (let i = 1; i + 1 < p.length; i++) pts.push(k.at(p[0]![0], p[0]![1], d), k.at(p[i]![0], p[i]![1], d), k.at(p[i + 1]![0], p[i + 1]![1], d));
    }
  }
  if (pts.length) m.facets(mat, pts, k.n);
}

/** A convex plate from d0 to d1 off the skin, with its edges. */
function raised(m: MeshBuilder, mat: string, k: Skin, q: Poly, d0: number, d1: number): void {
  paint(m, mat, k, [q], d1);
  let cu = 0, cv = 0;
  for (const p of q) { cu += p[0] / q.length; cv += p[1] / q.length; }
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!, b = q[(i + 1) % q.length]!;
    const ts: number[] = [0, 1];
    for (const u of k.us) if ((a[0] - u) * (b[0] - u) < -1e-9) ts.push((u - a[0]) / (b[0] - a[0]));
    for (const v of k.vs) if ((a[1] - v) * (b[1] - v) < -1e-9) ts.push((v - a[1]) / (b[1] - a[1]));
    ts.sort((x, y) => x - y);
    let nu = b[1] - a[1], nv = a[0] - b[0];
    if (nu * ((a[0] + b[0]) / 2 - cu) + nv * ((a[1] + b[1]) / 2 - cv) < 0) { nu = -nu; nv = -nv; }
    const o = k.at(cu, cv, 0), g = k.at(cu + nu * 0.01, cv + nv * 0.01, 0);
    const n: Vec3 = [g[0] - o[0], g[1] - o[1], g[2] - o[2]];
    for (let j = 0; j + 1 < ts.length; j++) {
      const p: Pt = [a[0] + ts[j]! * (b[0] - a[0]), a[1] + ts[j]! * (b[1] - a[1])];
      const r: Pt = [a[0] + ts[j + 1]! * (b[0] - a[0]), a[1] + ts[j + 1]! * (b[1] - a[1])];
      m.facets(mat, [k.at(p[0], p[1], d0), k.at(r[0], r[1], d0), k.at(r[0], r[1], d1), k.at(p[0], p[1], d0), k.at(r[0], r[1], d1), k.at(p[0], p[1], d1)], n);
    }
  }
}

const box = (u0: number, u1: number, v0: number, v1: number): Poly => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

/** A polygon with its corners rounded over the length r (steps + 1 points a corner). */
function rounded(q: Poly, r: number, steps = 2): Poly {
  const out: Pt[] = [];
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!, a = q[(i + q.length - 1) % q.length]!, b = q[(i + 1) % q.length]!;
    const la = Math.hypot(a[0] - c[0], a[1] - c[1]), lb = Math.hypot(b[0] - c[0], b[1] - c[1]);
    const p: Pt = [c[0] + ((a[0] - c[0]) * r) / la, c[1] + ((a[1] - c[1]) * r) / la];
    const s: Pt = [c[0] + ((b[0] - c[0]) * r) / lb, c[1] + ((b[1] - c[1]) * r) / lb];
    for (let n = 0; n <= steps; n++) {
      const t = n / steps;
      const g = (1 - t) * (1 - t), h = 2 * t * (1 - t), w = t * t;
      out.push([g * p[0] + h * c[0] + w * s[0], g * p[1] + h * c[1] + w * s[1]]);
    }
  }
  return out;
}

/** A quadrilateral drawn in by `by` on every side. */
function inset(q: Poly, by: number): Poly {
  const n = q.length, area2 = q.reduce((a, p, i) => a + p[0] * q[(i + 1) % n]![1] - q[(i + 1) % n]![0] * p[1], 0), w = area2 > 0 ? 1 : -1;
  return q.map((c, i): Pt => {
    const a = q[(i + n - 1) % n]!, b = q[(i + 1) % n]!;
    const l1 = Math.hypot(c[0] - a[0], c[1] - a[1]), l2 = Math.hypot(b[0] - c[0], b[1] - c[1]);
    const x1 = (c[0] - a[0]) / l1, y1 = (c[1] - a[1]) / l1, x2 = (b[0] - c[0]) / l2, y2 = (b[1] - c[1]) / l2;
    const n1x = -y1 * w, n1y = x1 * w, n2x = -y2 * w, n2y = x2 * w, f = by / (1 + n1x * n2x + n1y * n2y);
    return [c[0] + (n1x + n2x) * f, c[1] + (n1y + n2y) * f];
  });
}

/** Lettering centred on u with its foot on v, h high; `back` on a surface whose u runs against the reading. */
function text(m: MeshBuilder, mat: string, k: Skin, word: string, u: number, v: number, h: number, width: number, weight: number, back = false): void {
  const style = { width, weight }, w = wordWidth(word, h, style);
  const t = letters(word, back ? u + w / 2 : u - w / 2, v, h, back, style);
  const polys: Poly[] = [];
  for (let i = 0; i + 2 < t.length; i += 3) polys.push([t[i]!, t[i + 1]!, t[i + 2]!]);
  paint(m, mat, k, polys, 0.008);
}

// The running number's figures as the OBB paints them (a bold grotesque): centre lines in a box 1 high,
// [width, line, line ...], drawn as bands with mitred bends. 2043 005-4, 2043 043-5 and no others.
const ROUND: ReadonlyArray<Pt> = [[0.3, 0.915], [0.17, 0.87], [0.1, 0.72], [0.085, 0.5], [0.1, 0.28], [0.17, 0.13], [0.3, 0.085], [0.43, 0.13], [0.5, 0.28], [0.515, 0.5], [0.5, 0.72], [0.43, 0.87], [0.3, 0.915]];
interface Figure { w: number; lines: ReadonlyArray<ReadonlyArray<Pt>> }
const FIGURES: Record<string, Figure> = {
  "0": { w: 0.6, lines: [ROUND] },
  "2": { w: 0.6, lines: [[[0.095, 0.68], [0.14, 0.84], [0.3, 0.915], [0.45, 0.85], [0.5, 0.7], [0.44, 0.54], [0.11, 0.085], [0.55, 0.085]]] },
  "3": { w: 0.6, lines: [[[0.1, 0.73], [0.16, 0.86], [0.3, 0.915], [0.44, 0.86], [0.48, 0.72], [0.42, 0.59], [0.25, 0.54]], [[0.25, 0.5401], [0.44, 0.48], [0.51, 0.3], [0.45, 0.14], [0.3, 0.085], [0.14, 0.14], [0.085, 0.28]]] },
  "4": { w: 0.62, lines: [[[0.44, 0], [0.44, 1]], [[0.38, 0.95], [0.1, 0.29], [0.6, 0.29]]] },
  "5": { w: 0.6, lines: [[[0.52, 0.915], [0.19, 0.915], [0.14, 0.5], [0.3, 0.575], [0.46, 0.51], [0.515, 0.33], [0.45, 0.15], [0.29, 0.085], [0.14, 0.14], [0.085, 0.26]]] },
  "-": { w: 0.36, lines: [[[0.04, 0.38], [0.32, 0.38]]] },
  " ": { w: 0.34, lines: [] },
};
const FIGURE_GAP = 0.085;

/** A running number centred on u with its foot on v, h high. */
export function runningNumber(word: string, u: number, v: number, h: number, back: boolean): Poly[] {
  const out: Poly[] = [], half = 0.084, wide = 1.24;
  let total = -FIGURE_GAP;
  for (const ch of word) total += FIGURES[ch]!.w + FIGURE_GAP;
  let at = (-total * wide) / 2;
  for (const ch of word) {
    const f = FIGURES[ch]!, x0 = at;
    const put = (p: Pt): Pt => [u + (back ? -1 : 1) * (x0 + p[0] * wide) * h, v + p[1] * h];
    for (const line of f.lines) {
      const n = line.length, closed = line[0]![0] === line[n - 1]![0] && line[0]![1] === line[n - 1]![1];
      const edge = (i: number): [Pt, Pt] => {
        const c = line[i]!, a = i > 0 ? line[i - 1]! : closed ? line[n - 2]! : c, b = i + 1 < n ? line[i + 1]! : closed ? line[1]! : c;
        const l1 = Math.hypot(c[0] - a[0], c[1] - a[1]), l2 = Math.hypot(b[0] - c[0], b[1] - c[1]);
        const x1 = l1 > 0 ? (c[0] - a[0]) / l1 : (b[0] - c[0]) / l2, y1 = l1 > 0 ? (c[1] - a[1]) / l1 : (b[1] - c[1]) / l2;
        const x2 = l2 > 0 ? (b[0] - c[0]) / l2 : x1, y2 = l2 > 0 ? (b[1] - c[1]) / l2 : y1;
        // a sharp bend (the 4's point, the 2's foot) is cut short of its full mitre
        const k = half / Math.max(0.45, 1 + x1 * x2 + y1 * y2), nx = -(y1 + y2) * k, ny = (x1 + x2) * k;
        return [[c[0] + nx, c[1] + ny], [c[0] - nx, c[1] - ny]];
      };
      for (let i = 0; i + 1 < n; i++) {
        const p = edge(i), q = edge(i + 1);
        out.push([put(p[0]), put(q[0]), put(q[1]), put(p[1])]);
      }
    }
    at += (f.w + FIGURE_GAP) * wide;
  }
  return out;
}

// The "Pflatsch" in a unit box (traced on 2043 005-4's front): a broad stroke from the upper right tip, curving
// over and down to its left end, and the same stroke turned round under it. Outer and inner edge, pairwise.
const STROKE_OUT: Table = [[1, 1], [0.5, 1], [0.38, 0.96], [0.29, 0.83], [0.235, 0.64], [0.21, 0.44]];
const STROKE_IN: Table = [[0.81, 0.615], [0.57, 0.615], [0.505, 0.59], [0.462, 0.54], [0.442, 0.49], [0.438, 0.44]];

/** The Pflatsch, w wide and h high, centred on (u, v). */
export function pflatsch(u: number, v: number, w: number, h: number, back: boolean): Poly[] {
  const out: Poly[] = [];
  for (const turn of [false, true]) {
    const at = (p: Pt): Pt => {
      const a = turn ? 0.5 - p[0] : p[0] - 0.5, b = turn ? 0.5 - p[1] : p[1] - 0.5;
      return [u + (back ? -a : a) * w, v + b * h];
    };
    for (let i = 0; i + 1 < STROKE_OUT.length; i++) out.push([at(STROKE_OUT[i]!), at(STROKE_OUT[i + 1]!), at(STROKE_IN[i + 1]!), at(STROKE_IN[i]!)]);
  }
  return out;
}

// --- the cab end --------------------------------------------------------------------------

export interface EndLook {
  /** The running number and its foot (y). */
  number: string; numberY: number;
  /** The number's, the emblem's, the lamp hood's face, its back, the pods', the treads' and the grille's paint. */
  /** The sockets and hooks about the emblem: centre (r, y) and height. */
  sockets: ReadonlyArray<readonly [number, number, number]>;
  /** Where the two wipers' blades rest (r), the reader's left first. */
  wipers: readonly [number, number];
  ink: string; hoodFace: string; hood: string; pod: string; tread: string;
}

/** The windscreens' corners on the reader's right (the left is its mirror image): inner low, outer low, outer high, inner high. */
export const SCREEN: Poly = [[0.16, 2.8], [1.15, 2.8], [1.095, 3.535], [0.14, 3.535]];
/** The lamp hood's half outline [r, y] from its foot to its crown. */
const HOOD: Table = [[0.415, 3.695], [0.405, 3.83], [0.36, 3.915], [0.265, 3.985], [0.14, 4.03], [0, 4.045]];

const flip = (q: Poly): Poly => q.map((p): Pt => [-p[0], p[1]]);
/** A cylinder along x on the face's side, about (r, y), closed ahead only: its back is always buried. */
function drum(m: MeshBuilder, mat: string, r: number, y: number, rad0: number, rad1: number, x0: number, x1: number, n: number): void {
  const a = ngon(n, rad0, Math.PI / n, -r, y), b = ngon(n, rad1, Math.PI / n, -r, y);
  m.sweep(mat, "x", a, x0, b, x1, false);
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < n; i++) pts.push([x1, b[0]![1], b[0]![0]], [x1, b[i]![1], b[i]![0]], [x1, b[i + 1]![1], b[i + 1]![0]]);
  m.facets(mat, pts, [1, 0, 0]);
}

/** One end, at +x. */
export function cabEnd(m: MeshBuilder, l: EndLook): void {
  m.scope("windscreens", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right" : "left", () => {
        const q = s > 0 ? SCREEN : flip(SCREEN);
        m.scope("rubber", () => raised(m, "rubber", FACE, rounded(q, 0.12, 4), -0.01, 0.014));
        m.scope("pane", () => paint(m, "glass", FACE, [rounded(inset(q, 0.03), 0.095, 4)], 0.019));
        // the wiper hangs from over the pane, its blade upright at the outer edge
        m.scope("wiper", () => {
          const hub = FACE.at(s * 0.68, 3.6, 0), rest = s > 0 ? l.wipers[1] : l.wipers[0], foot = FACE.at(rest, 3.2, 0.055), by = Math.sign(s * 0.68 - rest) * 0.045;
          m.rod("rim", [hub[0] - 0.01, hub[1], hub[2]], [hub[0] + 0.06, hub[1], hub[2]], 0.022, 6);
          m.rod("rim", [hub[0] + 0.05, hub[1], hub[2]], foot, 0.011, 4);
          const two = FACE.at(s * 0.68 + by, 3.57, 0.05), end = FACE.at(rest + by, 3.19, 0.05);
          m.rod("rim", two, end, 0.007, 4);
          m.rod("rubber", FACE.at(rest, 2.97, 0.036), FACE.at(rest - 0.005, 3.38, 0.036), 0.013, 4);
        });
      });
  });
  m.scope("lamp hood", () => {
    const ring = (by: number): Ring => {
      const out: Ring = [];
      for (const p of HOOD) out.push([p[0] + (p[0] > 0 ? by : 0), p[1] + (p[1] > 3.7 ? by : 0)]);
      for (let i = HOOD.length - 2; i >= 0; i--) out.push([-HOOD[i]![0] - by, HOOD[i]![1] + (HOOD[i]![1] > 3.7 ? by : 0)]);
      return out;
    };
    const back = ring(0), face = ring(0.006), x = 7.112;
    m.sweep(l.hood, "x", back.map((p): [number, number] => [p[0], Math.max(p[1], 3.702)]), 6.25, back.map((p): [number, number] => [p[0], Math.max(p[1], 3.702)]), x - 0.02, false);
    m.sweep(l.hoodFace, "x", face, x - 0.045, face, x);
    m.scope("headlight", () => {
      drum(m, "rubber", 0, 3.862, 0.118, 0.118, x - 0.01, x + 0.05, 16);
      drum(m, "rim", 0, 3.862, 0.132, 0.132, x + 0.045, x + 0.085, 16);
      drum(m, "lampHead", 0, 3.862, 0.112, 0.09, x + 0.08, x + 0.1, 16);
    });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right lamp" : "left lamp", () => {
        drum(m, l.hoodFace, s * 0.298, 3.81, 0.1, 0.1, x - 0.01, x + 0.03, 12);
        drum(m, "lampDark", s * 0.298, 3.81, 0.086, 0.08, x + 0.02, x + 0.036, 12);
      });
    m.scope("aerial", () => {
      m.prism("steel", ngon(6, 0.014, 0, 6.97, 0), 4.0, 4.19);
      m.loft("steel", ngon(8, 0.06, 0, 6.97, 0), 4.185, ngon(8, 0.035, 0, 6.97, 0), 4.215);
      m.cap("steel", ngon(8, 0.06, 0, 6.97, 0), 4.185, false);
    });
  });
  m.scope("lamp pods", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right" : "left", () => {
        // a tear drop: wide round the headlight, narrow over the tail lamp
        const drop = (by: number): Ring => {
          const out: Ring = [], big = 0.16 + by, small = 0.098 + by, lean = Math.asin((0.16 - 0.098) / 0.255);
          for (let i = 0; i <= 8; i++) { const a = Math.PI - lean + ((Math.PI + 2 * lean) * i) / 8; out.push([-s * 0.885 + big * Math.cos(a), 1.533 + big * Math.sin(a)]); }
          for (let i = 0; i <= 6; i++) { const a = lean + ((Math.PI - 2 * lean) * i) / 6; out.push([-s * 0.885 + small * Math.cos(a), 1.788 + small * Math.sin(a)]); }
          return out;
        };
        const x = 7.262;
        m.sweep(l.pod, "x", drop(0.012), 7.1, drop(0), x);
        m.scope("headlight", () => {
          drum(m, "rim", s * 0.885, 1.533, 0.138, 0.13, x - 0.01, x + 0.035, 16);
          drum(m, "lampHead", s * 0.885, 1.533, 0.12, 0.108, x + 0.03, x + 0.044, 16);
        });
        m.scope("tail lamp", () => {
          drum(m, "rim", s * 0.885, 1.788, 0.08, 0.074, x - 0.01, x + 0.03, 12);
          drum(m, "lampRed", s * 0.885, 1.788, 0.062, 0.046, x + 0.025, x + 0.05, 12);
        });
      });
  });
  m.scope("grille", () => {
    raised(m, l.tread, FACE, box(-0.105, 0.105, 1.325, 1.67), -0.005, 0.035);
    paint(m, "louvre", FACE, [box(-0.078, 0.078, 1.34, 1.65)], 0.037);
    for (let i = 0; i < 9; i++) paint(m, l.tread, FACE, [box(-0.078, 0.078, 1.35 + i * 0.033, 1.368 + i * 0.033)], 0.042);
  });
  m.scope("treads", () => {
    for (const [a, b] of [[-0.51, -0.14], [0.085, 0.4]] as const) {
      const x = 7.15;
      m.sweep(l.tread, "z", [[x, 1.655], [x + 0.2, 1.68], [x + 0.2, 1.705], [x, 1.705]], -b, [[x, 1.655], [x + 0.2, 1.68], [x + 0.2, 1.705], [x, 1.705]], -a);
    }
  });
  m.scope("sockets", () => {
    for (const t of l.sockets) {
      const r = t[0], y = t[1], h = t[2];
      raised(m, "fitting", FACE, box(r - 0.035, r + 0.035, y - h / 2, y + h / 2), -0.005, 0.06);
    }
  });
  m.scope("grab rail", () => {
    // one tube under the line, round both corners to the door's rails, on brackets
    const y = 2.63, tube: Vec3[] = [];
    const q = quarter(y, 0.05);
    q[q.length - 1] = [6.34, q[q.length - 1]![1]];
    const nodes: readonly number[] = [8, 7, 5, 3, 1, 0];
    for (const i of nodes) tube.push([q[i]![0], y, -q[i]![1]]);
    for (let i = nodes.length - 2; i >= 0; i--) tube.push([q[nodes[i]!]![0], y, q[nodes[i]!]![1]]);
    pipe(m, l.pod === "light" ? "body" : l.pod, tube, 0.015, 5);
    for (const r of [-0.95, -0.24, 0.1, 0.95]) m.rod("fitting", FACE.at(r, y - 0.025, -0.01), FACE.at(r, y, 0.05), 0.009, 4, false);
    for (const s of [-1, 1]) for (const x of [6.4, 6.82]) m.rod("fitting", [x, y - 0.025, s * 1.47], [x, y, s * 1.53], 0.009, 4, false);
  });
  m.scope("corner rail", () => {
    // at the reader's right-hand corner only
    const path: readonly Vec3[] = [[7.08, 2.565, -1.32], [7.2, 2.54, -1.28], [7.255, 2.44, -1.27], [7.255, 1.63, -1.27], [7.2, 1.53, -1.28], [7.08, 1.505, -1.32]];
    pipe(m, "rail", path, 0.017, 5);
  });
  m.scope("emblem", () => paint(m, l.ink, FACE, pflatsch(0, 2.17, 0.68, 0.41, false), 0.006));
  m.scope("number", () => paint(m, l.ink, FACE, runningNumber(l.number, 0, l.numberY, 0.134, false), 0.008));
  m.scope("high voltage sign", () => paint(m, "warning", FACE, [[[-0.005, 3.5], [0.02, 3.5], [0.0, 3.395], [-0.03, 3.38]], [[-0.03, 3.38], [0.0, 3.395], [0.035, 3.42], [0.035, 3.4]], [[0.012, 3.408], [0.035, 3.42], [0.022, 3.3]]], 0.006));
}

// --- the sides ----------------------------------------------------------------------------

/** What fills an opening of the machine room, from the "2" end (-x): a divided window, a single pane, light or brown or close slats. */
export type Filling = "bar" | "pane" | "slats" | "fine" | "blind";

interface Emblem { x: number; y: number; w: number; h: number }

export interface SideLook {
  number: string; numberY: number;
  ink: string;
  /** The ten fillings from the "2" end, and the number's centre (x), on the right (+z) and the left side. */
  right: readonly Filling[]; left: readonly Filling[];
  numberX: { right: number; left: number };
  /** The emblem's centre towards the reader's right-hand end, and its size, on either side. */
  emblem: { right: Emblem; left: Emblem };
  /** The slats' colours of the openings and of the radiator, the louvre's, the grille's casing. */
  slat: string; fine: string; radiator: string; louvre: string;
  /** The service flap's x span and whether it goes on down to the sill. */
  flap: { x: readonly [number, number]; deep: boolean };
  /** The doors' signs: the cab's number, or a small lozenge. */
  cabNumbers: boolean;
}

/** The machine room's openings: the first one's start, the pitch, the width and the height. */
export const ROW = { x: -4.925, pitch: 0.996, w: 0.886, y: [2.87, 3.58] as const };

function opening(m: MeshBuilder, k: Skin, x: number, f: Filling, l: SideLook): void {
  const q = box(x, x + ROW.w, ROW.y[0], ROW.y[1]);
  m.scope("rubber", () => paint(m, "rubber", k, [rounded(q, 0.11)], 0.009));
  if (f === "bar" || f === "slats") m.scope("frame", () => paint(m, "sash", k, [rounded(inset(q, 0.022), 0.085)], 0.014));
  const by = f === "bar" || f === "slats" ? 0.055 : 0.03, g = inset(q, by);
  if (f === "bar" || f === "pane") {
    m.scope("pane", () => paint(m, "glass", k, [rounded(g, 0.07)], 0.018));
    if (f === "bar") m.scope("bar", () => raised(m, "sash", k, box(x + 0.05, x + ROW.w - 0.05, 3.2, 3.235), 0.014, 0.026));
    return;
  }
  if (f === "blind") { m.scope("blind", () => paint(m, l.fine, k, [rounded(g, 0.07)], 0.018)); return; }
  m.scope("slats", () => {
    paint(m, "louvre", k, [rounded(g, 0.07)], 0.016);
    const n = f === "slats" ? 9 : 13, w = ROW.w - 2 * by - 0.03, step = w / n;
    for (let i = 0; i < n; i++) {
      const a = x + by + 0.015 + i * step, e = i === 0 || i === n - 1 ? 0.03 : 0;
      paint(m, f === "slats" ? l.slat : l.fine, k, [box(a, a + step * (f === "slats" ? 0.87 : 0.68), ROW.y[0] + by + 0.008 + e, ROW.y[1] - by - 0.008 - e)], 0.021);
    }
  });
}

/** One side: s = +1 the right (+z). The grille is at the "2" end (-x) on both; the emblem at the reader's right-hand end. */
export function bodySide(m: MeshBuilder, s: number, l: SideLook): void {
  const k = sideSkin(s), back = s < 0;
  const seam = (q: readonly Pt[], w: number): void => {
    for (let i = 0; i + 1 < q.length; i++) {
      const a = q[i]!, b = q[i + 1]!, u = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
      paint(m, "seam", k, [u ? box(Math.min(a[0], b[0]) - w, Math.max(a[0], b[0]) + w, a[1] - w, a[1] + w) : box(a[0] - w, a[0] + w, Math.min(a[1], b[1]) + w, Math.max(a[1], b[1]) - w)], 0.0035);
    }
  };
  for (const e of [1, -1])
    m.scope(e > 0 ? "cab 1" : "cab 2", () => {
      const at = (q: Poly): Poly => q.map((p): Pt => [e * p[0], p[1]]);
      m.scope("window", () => {
        const q = at([[6.37, 2.8], [6.855, 2.8], [6.795, 3.53], [6.385, 3.53]]);
        raised(m, "rubber", k, rounded(q, 0.12, 3), -0.01, 0.01);
        paint(m, "glass", k, [rounded(inset(q, 0.03), 0.095, 3)], 0.014);
      });
      m.scope("door", () => {
        seam([[e * 5.68, 1.76], [e * 5.68, 3.56], [e * 6.23, 3.56], [e * 6.23, 1.76], [e * 5.68, 1.76]], 0.006);
        paint(m, "rubber", k, [at(box(5.765, 6.185, 2.84, 3.5))], 0.007);
        paint(m, "glass", k, [at(box(5.795, 6.155, 2.87, 3.47))], 0.013);
        // the handle and the lock under it, the plates at the leaf's foot
        raised(m, "rail", k, at(box(6.05, 6.17, 1.845, 1.875)), -0.005, 0.03);
        raised(m, "steel", k, at(box(6.165, 6.19, 1.81, 1.91)), -0.005, 0.022);
        if (l.cabNumbers) text(m, l.ink, k, e > 0 ? "1" : "2", e * 5.95, 2.24, 0.11, 0.72, 0.19, back);
        else paint(m, l.ink, k, [[[e * 6.06, 2.16], [e * 6.1, 2.25], [e * 6.06, 2.34], [e * 6.02, 2.25]]], 0.006);
      });
      m.scope("foothold", () => {
        paint(m, "recess", k, [at(box(5.755, 6.155, 1.395, 1.56))], 0.005);
        raised(m, "steel", k, at(box(5.77, 6.14, 1.4, 1.425)), 0.0, 0.009);
      });
      m.scope("handrails", () => {
        for (const x of [5.6, 6.3]) {
          const z = s * 1.528, top = 2.97;
          pipe(m, "rail", [[e * (x - 0.05), 1.42, s * 1.46], [e * (x - 0.05), 1.43, s * 1.515], [e * x, 1.48, z], [e * x, top, z], [e * (x - 0.05), top + 0.08, s * 1.5], [e * (x - 0.05), top + 0.09, s * 1.42]], 0.018, 5);
        }
      });
      m.scope("gutter", () => {
        const z0 = halfW(3.64) - 0.01, z1 = halfW(3.64) + 0.062;
        const cut0 = (y: number): Ring => [[s * z0, y - 0.03], [s * z1, y - 0.035], [s * z1, y - 0.005], [s * z0, y + 0.02]];
        const q0 = cut0(3.64), q1 = cut0(3.605);
        if (e > 0) { m.sweep("gutter", "x", q1, 5.35, q0, 5.45); m.sweep("gutter", "x", q0, 5.45, q0, 6.5); m.sweep("gutter", "x", q0, 6.5, q1, 6.6); }
        else { m.sweep("gutter", "x", q1, -6.6, q0, -6.5); m.sweep("gutter", "x", q0, -6.5, q0, -5.45); m.sweep("gutter", "x", q0, -5.45, q1, -5.35); }
      });
    });
  m.scope("machine room", () => {
    const row = s > 0 ? l.right : l.left;
    row.forEach((f, i) => m.scope(`opening ${i + 1}`, () => opening(m, k, ROW.x + i * ROW.pitch, f, l)));
  });
  m.scope("radiator grille", () => {
    m.scope("casing", () => raised(m, "body", k, box(-4.91, -3.885, 1.675, 2.485), -0.01, 0.048));
    m.scope("rubber", () => raised(m, "rubber", k, rounded(box(-4.86, -3.925, 1.71, 2.455), 0.09), 0.04, 0.058));
    paint(m, "louvre", k, [rounded(box(-4.825, -3.96, 1.745, 2.42), 0.07)], 0.062);
    for (let i = 0; i < 15; i++) {
      const a = -4.8 + i * 0.0555, e = i === 0 || i === 14 ? 0.03 : 0;
      paint(m, l.radiator, k, [box(a, a + 0.036, 1.755 + e, 2.41 - e)], 0.066);
    }
  });
  m.scope("louvre", () => {
    seam([[-3.8, 1.715], [-3.8, 2.4], [-2.985, 2.4], [-2.985, 1.715], [-3.8, 1.715]], 0.004);
    raised(m, "louvreDark", k, box(-3.765, -3.045, 1.755, 2.22), -0.005, 0.006);
    for (let i = 0; i < 9; i++) paint(m, l.louvre, k, [box(-3.755 + i * 0.079, -3.707 + i * 0.079, 1.765, 2.21)], 0.011);
  });
  m.scope("flap", () => {
    const [a, b] = l.flap.x;
    seam([[a, 1.7], [a, 2.4], [b, 2.4], [b, 1.7], [a, 1.7]], 0.004);
    if (l.flap.deep) { seam([[a, 1.34], [a, 1.69]], 0.004); seam([[b, 1.34], [b, 1.69]], 0.004); }
  });
  m.scope("lifting eye", () => {
    const x = l.cabNumbers ? -0.71 : -1.2;
    paint(m, "recess", k, [rounded(box(x - 0.06, x + 0.06, 1.395, 1.63), 0.055)], 0.005);
    raised(m, "rim", k, box(x - 0.03, x + 0.03, 1.5, 1.56), 0, 0.02);
  });
  m.scope("lettering", () => {
    const x = s > 0 ? l.numberX.right : l.numberX.left;
    paint(m, l.ink, k, runningNumber(l.number, x, l.numberY, 0.128, back), 0.008);
    text(m, l.ink, k, "OBB", x, l.numberY + 0.23, 0.09, 0.72, 0.19, back);
    // the umlaut's two dots over the O
    const o = (back ? 1 : -1) * 0.082;
    for (const d of [-0.014, 0.014]) paint(m, l.ink, k, [box(x + o + d - 0.007, x + o + d + 0.007, l.numberY + 0.333, l.numberY + 0.349)], 0.008);
    // the weights and brake data behind the "2" end's door: four short lines
    for (let i = 0; i < 4; i++) {
      paint(m, l.ink, k, [box(-5.47, -5.47 + 0.16 - (i % 2) * 0.05, 1.79 + i * 0.065, 1.805 + i * 0.065)], 0.006);
      if (i > 0) paint(m, l.ink, k, [box(-5.25, -5.25 + 0.2 - (i % 3) * 0.05, 1.79 + i * 0.065, 1.805 + i * 0.065)], 0.006);
    }
  });
  const mark = s > 0 ? l.emblem.right : l.emblem.left;
  m.scope("emblem", () => paint(m, l.ink, k, pflatsch(s * mark.x, mark.y, mark.w, mark.h, back), 0.006));
}

// --- the roof's fittings ------------------------------------------------------------------

/** The roof over the machine room: the engine hatch with its chamfered ends, the long plate and the fan over the cooler. */
export function roofGear(m: MeshBuilder, mat: string, unit043: boolean): void {
  m.scope("engine hatch", () => {
    const low: Ring = [[-0.86, -0.84], [-4.22, -0.84], [-4.22, 0.84], [-0.86, 0.84]];
    m.prism("hatch", low, 3.98, 4.132);
    const foot: Ring = [[-0.92, -0.78], [-4.14, -0.78], [-4.14, 0.78], [-0.92, 0.78]], top: Ring = [[-1.42, -0.6], [-3.93, -0.6], [-3.93, 0.6], [-1.42, 0.6]];
    m.loft(mat, foot, 4.12, top, 4.275);
    // the ribbed side faces of its raised middle
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const x = -3.75 + i * 0.36;
      m.facets("hatch", [[x, 4.15, s * 0.75], [x + 0.3, 4.15, s * 0.75], [x + 0.3, 4.245, s * 0.639], [x, 4.15, s * 0.75], [x + 0.3, 4.245, s * 0.639], [x, 4.245, s * 0.639]], [0, 0.5, s]);
    }
  });
  m.scope("cooler plate", () => {
    m.prism("hatch", [[5.55, -0.86], [0.55, -0.86], [0.55, 0.86], [5.55, 0.86]], 3.98, 4.145);
    m.scope("fan", () => {
      m.prism(mat, ngon(18, 0.5, 0, 1.95, 0), 4.13, 4.25);
      m.prism("louvre", ngon(18, 0.43, 0, 1.95, 0), 4.2, 4.285);
    });
    for (const x of [3.1, 4.3]) m.prism(mat, [[x + 0.42, -0.62], [x - 0.42, -0.62], [x - 0.42, 0.62], [x + 0.42, 0.62]], 4.13, 4.165);
  });
  m.scope("ventilators", () => {
    m.prism(mat, ngon(12, 0.14, 0, -4.95, 0.6), 3.98, 4.27);
    m.prism(mat, [[-4.38, 0.38], [-4.62, 0.38], [-4.62, 0.62], [-4.38, 0.62]], 3.98, 4.24);
    m.prism("steel", ngon(6, 0.025, 0, -4.5, 0.2), 4.05, 4.3);
  });
  m.scope("whistles", () => {
    // 2043 043's "1" end has none
    for (const e of unit043 ? [-1] : [-1, 1]) {
      const x = e * 6.55, z = e * 0.775;
      m.prism(mat, [[x + 0.07, z - 0.05], [x - 0.07, z - 0.05], [x - 0.07, z + 0.05], [x + 0.07, z + 0.05]], 3.9, 4.035);
      m.loft(mat, ngon(8, 0.032, 0, x, z), 4.02, ngon(8, 0.024, 0, x, z), 4.2);
    }
  });
  // the exhaust stack behind the "2" end's cab, 0.13 m off the centre line
  m.scope("exhaust", () => {
    const x = -6.09, z = -0.13, top = 4.5;
    m.emit("smoke", [x, top, z], 0.09);
    m.loft(mat, ngon(14, 0.15, 0, x, z), 4.08, ngon(14, 0.108, 0, x, z), 4.17);
    m.prism(mat, ngon(14, 0.108, 0, x, z), 4.17, top - 0.01);
    m.prism("exhaust", ngon(14, 0.09, 0, x, z), top - 0.03, top);
  });
  if (unit043) {
    // 2043 043's second stack at the "1" end: a wide can on a thin neck, and its whip aerial
    m.scope("heater stack", () => {
      const x = 5.9, z = -1.05;
      m.loft("exhaust", ngon(8, 0.1, 0, x, z), 3.9, ngon(8, 0.055, 0, x, z), 4.08);
      m.prism("exhaust", ngon(8, 0.055, 0, x, z), 4.08, 4.24, false);
      m.loft("exhaust", ngon(12, 0.04, 0, x, z), 4.215, ngon(12, 0.106, 0, x, z), 4.25);
      m.prism("exhaust", ngon(12, 0.106, 0, x, z), 4.25, 4.58);
    });
    m.scope("whip aerial", () => m.loft("rubber", ngon(8, 0.032, 0, 5.9, -0.29), 4.08, ngon(8, 0.014, 0, 5.9, -0.29), 4.52));
  }
}
