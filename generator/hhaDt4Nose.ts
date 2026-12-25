// The cab of the HHA DT4 (assets/hha-dt4/SOURCES.md), up to its joint with the coach body behind the
// crew door: measured with cameras fitted jointly to six photographs of the class, most points within
// 3 px (a pixel is 4 to 15 mm). Heights above the rail, d metres behind the bumper's front, z across.
//
// The face leans back all the way: 0.09 m behind the bumper at the red stripe, 0.14 m at the glass's
// foot, 0.44 m at its head. Dark glass from corner post to corner post, its foot low round the lamps
// and stepping up in an S to the white panel. On the cab's side the red roof band turns down behind
// the crew door's window and runs in one wide diagonal to the front's lower corner, the grey behind it.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

export type At = (d: number) => number;

/** The body's section: half width (2,580 mm), foot, belly, the side's top and its half width there, the roof's steep edge and its flat top [half width, y], the crown (published 3,370 mm; the photographs show the edge at least 0.2 m high over the red band). */
export const DT4_BODY = { W: 1.29, B: 0.87, A: 0.93, Y: 1.1, S: 3.12, top: 1.196, roof: [[1.15, 3.19], [0.95, 3.345], [0.55, 3.385]] as Pt[], C: 3.4 } as const;
/** The grey band's foot just under the window sills, the red band over the window heads up to the roof. */
export const GREY_FOOT = 1.72;
export const RED_FOOT = 2.94;
/** The cab's joint with the coach body, just ahead of the first door. */
export const JOIN = 2.2;
/** The coupler's face ahead of the bumper. */
export const REACH = 0.25;
/** The side's half width at height y. */
export const sideW = (y: number): number => (y <= DT4_BODY.Y ? DT4_BODY.W : DT4_BODY.W - ((y - DT4_BODY.Y) * (DT4_BODY.W - DT4_BODY.top)) / (DT4_BODY.S - DT4_BODY.Y));

// ---------------------------------------------------------------------------
// tables

/** The glass's outer edge, where the face meets the corner post: d and half width by y. */
const SEAM_D: Pt[] = [[1.09, 0.1], [1.2, 0.105], [1.53, 0.14], [2.24, 0.21], [2.64, 0.3], [2.9, 0.38], [3.1, 0.45]];
const SEAM_Z: Pt[] = [[1.09, 1.19], [1.2, 1.186], [1.53, 1.16], [2.24, 1.115], [2.64, 1.075], [3.1, 0.99]];
/** The face bows forward toward its middle. */
const BOW = 0.045;
/** How far the corner post reaches back to the flat side. */
const POST = 0.1;

/** The red stripe on the face; the glass's foot at the corners and in the middle, the black sill over it, the glass's head. */
const STRIPE: Pt = [1.09, 1.19];
const GLASS: readonly [number, number, number, number] = [1.53, 1.64, 1.8, 3.1];
/** The step in the glass's foot between the lamps and the middle, half width by y. */
const STEP: Pt[] = [[1.53, 0.69], [1.545, 0.65], [1.585, 0.61], [1.625, 0.575], [1.64, 0.53]];

/** The diagonal's edges on the side, d by y: its front one up to the band's top, its rear one under the band; the grey field's foot. */
const RED_FRONT: Pt[] = [[1.19, 0.1], [1.33, 0.21], [1.86, 0.56], [2.33, 0.88], [2.75, 1.17], [2.89, 1.23], [2.98, 1.29], [3.06, 1.38], [3.12, 1.5]];
const RED_BACK: Pt[] = [[1.09, 0.17], [1.17, 0.25], [1.52, 0.55], [1.87, 0.88], [2.25, 1.22], [2.56, 1.52], [2.67, 1.61], [2.77, 1.71], [2.86, 1.82], [2.915, 1.93], [RED_FOOT, 2.08]];
const FIELD_FOOT: Pt[] = [[0.9, 0.2], [GREY_FOOT, JOIN]];
/** The crew door and its window's pale frame and glass, [d0, d1, y0, y1, corner]. */
type Box = readonly [number, number, number, number, number];
export const CREW_DOOR: Box = [0.88, 1.63, 0.985, 3.0, 0.07];
export const CREW_WINDOW: Box = [0.975, 1.535, 1.785, 2.865, 0.12];
const FRAME = 0.028, RUBBER = 0.016;
const inset = (b: Box, by: number): Box => [b[0] + by, b[1] - by, b[2] + by, b[3] - by, b[4] - by];

// ---------------------------------------------------------------------------
// surfaces painted between curves

/** A curve x(y), y ascending, valid over its own heights. */
type Curve = readonly Pt[];
interface Sheet {
  /** The surface's edges and the folds along it. */
  lo: Curve; hi: Curve; folds: readonly Curve[];
  /** The paint's boundaries and further heights to cut at. */
  curves: readonly Curve[]; ys: readonly number[];
  paint: (x: number, y: number) => string;
  at: (x: number, y: number) => Vec3;
}
/** A painted triangle in [d, y, z]. */
interface Tri { mat: string; p: [Vec3, Vec3, Vec3] }
const covers = (c: Curve, y: number): boolean => y > c[0]![0] - 1e-9 && y < c[c.length - 1]![0] + 1e-9;

/** The sheet cut into strips at every height where a curve bends or two cross, each strip into cells between the curves, neighbours sharing every point of their common edge. */
function drawn(t: Sheet): Tri[] {
  const all: Curve[] = [t.lo, t.hi, ...t.folds, ...t.curves];
  const y0 = t.lo[0]![0], y1 = t.lo[t.lo.length - 1]![0], cuts: number[] = [y0, y1, ...t.ys];
  for (const c of all) for (const p of c) cuts.push(p[0]);
  const bends = [...cuts].sort((a, b) => a - b);
  // where two curves cross between their bends
  for (let i = 0; i + 1 < bends.length; i++) {
    const a = bends[i]!, b = bends[i + 1]!, m = (a + b) / 2;
    if (b - a < 1e-6 || a < y0 - 1e-9 || b > y1 + 1e-9) continue;
    const on = all.filter((c) => covers(c, m));
    for (let j = 0; j < on.length; j++) for (let k = j + 1; k < on.length; k++) {
      const f = edgeAt(on[j]!, a) - edgeAt(on[k]!, a), g = edgeAt(on[j]!, b) - edgeAt(on[k]!, b);
      if (f * g < -1e-12) cuts.push(a + ((b - a) * f) / (f - g));
    }
  }
  const ys: number[] = [];
  for (const y of cuts.sort((a, b) => a - b)) if (y > y0 - 1e-9 && y < y1 + 1e-9 && (ys.length === 0 || y - ys[ys.length - 1]! > 1e-5)) ys.push(y);
  interface Cell { mat: string; a0: number; a1: number; b0: number; b1: number }
  const rows: Cell[][] = [], marks: number[][] = ys.map((): number[] => []);
  for (let i = 0; i + 1 < ys.length; i++) {
    const a = ys[i]!, b = ys[i + 1]!, m = (a + b) / 2, lo = [edgeAt(t.lo, a), edgeAt(t.lo, b)], hi = [edgeAt(t.hi, a), edgeAt(t.hi, b)];
    const lines = all.filter((c) => covers(c, m)).map((c) => {
      const p = Math.min(hi[0]!, Math.max(lo[0]!, edgeAt(c, a))), q = Math.min(hi[1]!, Math.max(lo[1]!, edgeAt(c, b)));
      return { p, q, fold: t.folds.includes(c) };
    }).sort((u, v) => u.p + u.q - v.p - v.q);
    const row: Cell[] = [];
    for (let k = 0; k + 1 < lines.length; k++) {
      const u = lines[k]!, v = lines[k + 1]!;
      if (v.p + v.q - u.p - u.q < 2e-5) { if (u.fold) v.fold = true; continue; }
      const mat = t.paint((u.p + u.q + v.p + v.q) / 4, m), last = row.length ? row[row.length - 1]! : undefined;
      if (last && last.mat === mat && !u.fold) { last.a1 = v.p; last.b1 = v.q; }
      else row.push({ mat, a0: last ? last.a1 : u.p, a1: v.p, b0: last ? last.b1 : u.q, b1: v.q });
    }
    for (const c of row) { marks[i]!.push(c.a0, c.a1); marks[i + 1]!.push(c.b0, c.b1); }
    rows.push(row);
  }
  const out: Tri[] = [];
  const between = (list: readonly number[], a: number, b: number): number[] => {
    const r: number[] = [a];
    for (const x of [...list].sort((p, q) => p - q)) if (x > r[r.length - 1]! + 1e-5 && x < b - 1e-5) r.push(x);
    if (b - a > 1e-5) r.push(b);
    return r;
  };
  rows.forEach((row, i) => {
    const ya = ys[i]!, yb = ys[i + 1]!;
    for (const c of row) {
      if (c.mat === "") continue;
      const lower = between(marks[i]!, c.a0, c.a1), upper = between(marks[i + 1]!, c.b0, c.b1);
      let j = 0, k = 0;
      while (j + 1 < lower.length || k + 1 < upper.length) {
        const up = j + 1 >= lower.length || (k + 1 < upper.length && (upper[k + 1]! - c.b0) / Math.max(1e-6, c.b1 - c.b0) < (lower[j + 1]! - c.a0) / Math.max(1e-6, c.a1 - c.a0));
        const p = t.at(lower[j]!, ya), q = t.at(upper[k]!, yb);
        if (up) { k++; out.push({ mat: c.mat, p: [p, q, t.at(upper[k]!, yb)] }); }
        else { j++; out.push({ mat: c.mat, p: [p, t.at(lower[j]!, ya), q] }); }
      }
    }
  });
  return out;
}
/** The triangles on side s, facing away from `inside` [d, y, z]. */
function put(m: MeshBuilder, X: At, tris: readonly Tri[], s: number, inside: Vec3): void {
  for (const t of tris) {
    const a = t.p[0], b = t.p[1], c = t.p[2];
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-9) continue;
    if (n[0] * (a[0] - inside[0]) + n[1] * (a[1] - inside[1]) + n[2] * (a[2] - inside[2]) < 0) n = [-n[0], -n[1], -n[2]];
    const e = Math.sign(X(0) - X(1));
    m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [(-e * n[0]) / l, n[1] / l, (s * n[2]) / l]);
  }
}
/** A rounded box as its left and right curves; its corners in `n` steps. */
function boxCurves(b: Box, n: number): [Curve, Curve] {
  const l: Pt[] = [], r: Pt[] = [];
  for (const top of [false, true]) for (let i = 0; i <= n; i++) {
    const a = ((top ? i : n - i) / n) * (Math.PI / 2), x = b[4] * (1 - Math.cos(a)), y = top ? b[3] - b[4] + b[4] * Math.sin(a) : b[2] + b[4] - b[4] * Math.sin(a);
    l.push([y, b[0] + x]); r.push([y, b[1] - x]);
  }
  return [l, r];
}
const within = (c: readonly [Curve, Curve], x: number, y: number): boolean => covers(c[0], y) && x > edgeAt(c[0], y) && x < edgeAt(c[1], y);

// ---------------------------------------------------------------------------
// the side, the corner post, the face

const WINDOW = boxCurves(CREW_WINDOW, 3), SEAL = boxCurves(inset(CREW_WINDOW, FRAME), 3), PANE = boxCurves(inset(CREW_WINDOW, FRAME + RUBBER), 3);
/** The cab side's paint at [d, y]. */
function sidePaint(d: number, y: number): string {
  if (within(PANE, d, y)) return "cabGlass";
  if (within(SEAL, d, y)) return "rubber";
  if (within(WINDOW, d, y)) return "frameWhite";
  if (y > STRIPE[1] ? d < edgeAt(RED_FRONT, y) : false) return "body";
  if (y > RED_FOOT || (y > STRIPE[0] && d < edgeAt(RED_BACK, y))) return "red";
  return y > GREY_FOOT || (y > FIELD_FOOT[0]![0] && d < edgeAt(FIELD_FOOT, y)) ? "grey" : "body";
}
/** Where the flat side begins behind the corner post, d by y; under the stripe it runs straight down. */
const SIDE_FRONT: Pt[] = [[DT4_BODY.B, 0.2], [1.09, 0.2], ...SEAM_D.slice(1).map((p): Pt => [p[0], p[1] + POST]), [DT4_BODY.S, 0.56]];
const SIDE: Sheet = {
  lo: SIDE_FRONT, hi: [[DT4_BODY.B, JOIN], [DT4_BODY.S, JOIN]], folds: [],
  curves: [RED_FRONT, RED_BACK, FIELD_FOOT, ...WINDOW, ...SEAL, ...PANE], ys: [DT4_BODY.Y, GREY_FOOT, RED_FOOT, STRIPE[1]],
  paint: sidePaint, at: (d, y) => [d, y, sideW(y)],
};
/** The post's plan in three facets round the corner, by t from the glass's edge to the flat side: back and out. */
const TURN: ReadonlyArray<readonly [number, number, number]> = [[0, 0, 0], [1 / 3, 0.12, 0.5], [2 / 3, 0.46, 0.86], [1, 1, 1]];
const turnAt = (t: number, k: 1 | 2): number => edgeAt(TURN.map((r): Pt => [r[0], r[k]]), t);
/** The post's place t for a depth of `back` metres behind the glass's edge. */
const turnOf = (back: number): number => edgeAt(TURN.map((r): Pt => [r[1], r[0]]), Math.max(0, Math.min(1, back / POST)));
const onPost = (c: Curve): Curve => c.filter((p) => p[0] <= 1.4).map((p): Pt => [p[0], turnOf(p[1] - edgeAt(SEAM_D, p[0]))]);
const upright = (x: number): Curve => [[STRIPE[0], x], [GLASS[3], x]];
const postAt = (t: number, y: number): Vec3 => { const z = edgeAt(SEAM_Z, y); return [edgeAt(SEAM_D, y) + POST * turnAt(t, 1), y, z + (sideW(y) - z) * turnAt(t, 2)]; };
const CORNER: Sheet = {
  lo: upright(0), hi: upright(1), folds: [upright(1 / 3), upright(2 / 3)], curves: [onPost(RED_FRONT), onPost(RED_BACK)], ys: [...SEAM_D.map((p) => p[0]), STRIPE[1]],
  paint: (t, y) => (y > STRIPE[1] && (y > 1.4 || t < edgeAt(onPost(RED_FRONT), y)) ? "body" : y > 1.4 || t < edgeAt(onPost(RED_BACK), y) ? "red" : "grey"),
  at: postAt,
};
/** The face's folds by half width: straight between them. */
const FACE_FOLDS: readonly number[] = [0, 0.4, 0.8];
const bowed = (z: number, y: number): number => { const w = edgeAt(SEAM_Z, y); return edgeAt(SEAM_D, y) - BOW * (1 - (z / w) * (z / w)); };
/** The face's d at half width z and height y. */
export function faceD(z: number, y: number): number {
  const a = Math.abs(z), w = edgeAt(SEAM_Z, y), stops: number[] = [...FACE_FOLDS, w];
  let i = 0;
  while (i + 2 < stops.length && stops[i + 1]! < a) i++;
  const p = stops[i]!, q = stops[i + 1]!;
  return bowed(p, y) + ((bowed(q, y) - bowed(p, y)) * (a - p)) / (q - p);
}
const RIM = 0.022;
const SEAM_IN: Curve = SEAM_Z.map((p): Pt => [p[0], p[1] - RIM]);
const FACE: Sheet = {
  lo: upright(0), hi: SEAM_Z, folds: [upright(FACE_FOLDS[1]!), upright(FACE_FOLDS[2]!)], curves: [STEP, SEAM_IN], ys: [STRIPE[1], ...GLASS, GLASS[3] - RIM, ...SEAM_D.map((p) => p[0])],
  paint: (z, y) => {
    if (y < STRIPE[1]) return "red";
    if (y < GLASS[0] || (y < GLASS[1] && z < edgeAt(STEP, y))) return "body";
    return y < GLASS[2] || y > GLASS[3] - RIM || z > edgeAt(SEAM_IN, y) ? "blackPanel" : "screenGlass";
  },
  at: (z, y) => [faceD(z, y), y, z],
};
const SIDE_TRIS = drawn(SIDE), CORNER_TRIS = drawn(CORNER), FACE_TRIS = drawn(FACE);
/** A point well inside the cab, which every outer face looks away from. */
const INSIDE: Vec3 = [1.6, 2.0, 0];

// ---------------------------------------------------------------------------
// the roof over the cab: a white visor over the glass rolling up into the body's roof

function roof(m: MeshBuilder, X: At): void {
  const y = GLASS[3], w = edgeAt(SEAM_Z, y);
  /** Rings from the middle to the side's top: the glass's head, the visor's lip, its brow, the rising roof, the body's section. */
  const top = DT4_BODY, side0 = (d: number): Vec3 => [d, top.S, top.top];
  const ring = (d: number, ys: readonly number[], back: readonly number[], edge: number): Vec3[] => [[d, ys[0]!, 0], [d + back[0]!, ys[1]!, top.roof[2]![0]], [d + back[1]!, ys[2]!, top.roof[1]![0]], [d + back[2]!, ys[3]!, top.roof[0]![0]], side0(edge)];
  const rings: Vec3[][] = [
    ring(0.385, [3.19, 3.185, 3.17, 3.15], [0.01, 0.045, 0.13], 0.56),
    ring(0.44, [3.275, 3.27, 3.24, 3.17], [0.01, 0.045, 0.13], 0.6),
    ring(0.62, [3.345, 3.335, 3.29, 3.18], [0.01, 0.04, 0.1], 0.72),
    ring(0.95, [top.C, top.roof[2]![1], top.roof[1]![1], top.roof[0]![1]], [0, 0, 0], 0.95),
    ring(JOIN, [top.C, top.roof[2]![1], top.roof[1]![1], top.roof[0]![1]], [0, 0, 0], JOIN),
  ];
  const tris: Tri[] = [];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => { tris.push({ mat: "roofG", p: [a, b, c] }, { mat: "roofG", p: [a, c, d] }); };
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < 4; j++) quad(rings[i]![j]!, rings[i + 1]![j]!, rings[i + 1]![j + 1]!, rings[i]![j + 1]!);
  // the lip's underside down to the glass's head and the corner post's top
  const head: Vec3[] = [0, 0.4, 0.8].map((z): Vec3 => [faceD(z, y), y, z]);
  const post: Vec3[] = TURN.map((t): Vec3 => postAt(t[0], y));
  const lip = rings[0]!, foot: Vec3[] = [head[0]!, head[1]!, head[2]!, post[0]!, post[1]!, post[2]!, post[3]!];
  const fan = (a: Vec3, b: Vec3, c: Vec3): void => { tris.push({ mat: "roofG", p: [a, b, c] }); };
  fan(foot[0]!, foot[1]!, lip[0]!); fan(foot[1]!, lip[1]!, lip[0]!); fan(foot[1]!, foot[2]!, lip[1]!); fan(foot[2]!, lip[2]!, lip[1]!);
  fan(foot[2]!, foot[3]!, lip[2]!); fan(foot[3]!, foot[4]!, lip[2]!); fan(foot[4]!, lip[3]!, lip[2]!); fan(foot[4]!, foot[5]!, lip[3]!); fan(foot[5]!, foot[6]!, lip[3]!); fan(foot[6]!, lip[4]!, lip[3]!);
  m.scope("cab roof", () => {
    for (const s of [1, -1]) put(m, X, tris, s, [1.6, 2.6, 0]);
    // the gutter over the side
    for (const s of [1, -1]) m.rod("seamGrey", [X(0.72), top.S + 0.004, s * (top.top - 0.002)], [X(JOIN), top.S + 0.004, s * (top.top - 0.002)], 0.009, 4);
    for (const s of [1, -1]) vent(m, X, s);
    // two whip aerials on the brow, the flat lamp's cover between them
    for (const z of [0.3, -0.3]) { m.rod("rubber", [X(0.95), top.C - 0.02, z], [X(0.95), top.C + 0.03, z], 0.03, 6); }
    m.rod("rubber", [X(0.95), top.C, 0.3], [X(0.99), top.C + 0.09, 0.3], 0.007, 4);
    block(m, "roofG", Math.min(X(1.15), X(1.45)), Math.max(X(1.15), X(1.45)), top.C - 0.02, top.C + 0.03, -0.35, 0.35);
  });
  if (w <= 0) throw new Error("hhaDt4Nose: no glass");
}
/** The slotted intake on the roof's slope over the crew door. */
function vent(m: MeshBuilder, X: At, s: number): void {
  const a = DT4_BODY.roof[0]!, dy = DT4_BODY.S - a[1], dz = DT4_BODY.top - a[0], l = Math.hypot(dy, dz), n: Pt = [dz / l, -dy / l];
  const at = (d: number, t: number, o: number): Vec3 => [X(d), a[1] + dy * t + n[0] * o, s * (a[0] + dz * t + n[1] * o)];
  const plate = (mat: string, d0: number, d1: number, t0: number, t1: number, o: number): void => m.facets(mat, [at(d0, t0, o), at(d1, t0, o), at(d1, t1, o), at(d0, t0, o), at(d1, t1, o), at(d0, t1, o)], [0, n[0], s * n[1]]);
  m.scope("vent", () => { plate("seamGrey", 0.96, 1.48, 0.12, 0.62, 0.004); for (let i = 0; i < 8; i++) plate("rubber", 0.985 + i * 0.061, 1.02 + i * 0.061, 0.2, 0.54, 0.007); });
}

// ---------------------------------------------------------------------------
// the bumper

/** The bumper's plan, half width and d, from the middle to the flat side. */
const PLAN: Pt[] = [[0, 0], [0.525, 0], [1.02, 0], [1.16, 0.045], [1.25, 0.12], [DT4_BODY.W, 0.2]];
/** Its heights: the foot, the recessed middle's head, the front's upper edge. */
const BUMPER: readonly [number, number, number] = [0.805, 0.985, 1.005];
/** The red ribbed buffers, half width from and to. */
export const BUFFER: Pt = [0.525, 1.02];

function bumper(m: MeshBuilder, X: At): void {
  const tris: Tri[] = [], ceiling: Vec3[] = [];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => { tris.push({ mat, p: [a, b, c] }, { mat, p: [a, c, d] }); };
  const y0 = BUMPER[0], y1 = BUMPER[1], y2 = BUMPER[2], ys = STRIPE[0];
  // its foot rises to the body's foot at the sides
  const hem = (i: number): number => (i < 3 ? y0 : i === 3 ? y0 + 0.01 : i === 4 ? y0 + 0.035 : DT4_BODY.B);
  // the ledge from the stripe's foot out to the front's upper edge
  const inner: Vec3[] = [0, 0.4, 0.8].map((z): Vec3 => [faceD(z, ys), ys, z]);
  for (const t of TURN) inner.push(postAt(t[0], ys));
  const rim: Vec3[] = PLAN.map((p, i): Vec3 => [p[1], i === 5 ? ys : i === 4 ? y2 + 0.03 : y2, p[0]]);
  const add = (a: Vec3, b: Vec3, c: Vec3): void => { tris.push({ mat: "grey", p: [a, b, c] }); };
  add(inner[0]!, inner[1]!, rim[0]!); add(inner[1]!, rim[1]!, rim[0]!); add(inner[1]!, inner[2]!, rim[1]!); add(inner[2]!, rim[2]!, rim[1]!); add(inner[2]!, inner[3]!, rim[2]!);
  add(inner[3]!, rim[3]!, rim[2]!); add(inner[3]!, inner[4]!, rim[3]!); add(inner[4]!, rim[4]!, rim[3]!); add(inner[4]!, inner[5]!, rim[4]!); add(inner[5]!, inner[6]!, rim[4]!);
  for (let i = 0; i + 1 < PLAN.length; i++) {
    const p = PLAN[i]!, q = PLAN[i + 1]!;
    if (i === 0) {
      // the middle stands back under a ledge
      const b = 0.05;
      quad("grey", [0, y1, 0], [0, y1, q[0]], rim[1]!, rim[0]!);
      ceiling.push([0, y1, 0], [0, y1, q[0]], [b, y1 - 0.004, q[0]], [0, y1, 0], [b, y1 - 0.004, q[0]], [b, y1 - 0.004, 0]);
      quad("bumperDark", [b, y0, 0], [b, y0, q[0]], [b, y1 - 0.004, q[0]], [b, y1 - 0.004, 0]);
      continue;
    }
    quad("grey", [p[1], hem(i), p[0]], [q[1], hem(i + 1), q[0]], rim[i + 1]!, rim[i]!);
  }
  // the edge at the corner post's foot down to the flat side
  m.scope("bumper", () => {
    for (const s of [1, -1]) {
      put(m, X, tris, s, [0.35, 0.93, 0.3]);
      m.facets("bumperDark", ceiling.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [0, -1, 0]);
      // the floor behind the bumper's foot
      const under: Vec3[] = [], b = 0.05;
      const foot: Vec3[] = [[b, y0, 0], [b, y0, 0.525], [0, y0, 0.525], ...PLAN.slice(2).map((p, i): Vec3 => [p[1], hem(i + 2), p[0]])];
      // the buffer's corner first, so both sides of the recess end on one straight line to the floor
      for (const p of [foot[2]!, foot[3]!, foot[1]!]) under.push([X(p[0]), p[1], s * p[2]]);
      for (let i = 0; i + 1 < foot.length; i++) if (i !== 1) { const p = foot[i === 2 ? 1 : i]!, q = foot[i + 1]!; under.push([X(p[0]), p[1], s * p[2]], [X(q[0]), q[1], s * q[2]], [X(JOIN), DT4_BODY.B, s * 0.525]); }
      const h = foot[foot.length - 1]!;
      under.push([X(h[0]), h[1], s * h[2]], [X(JOIN), DT4_BODY.B, s * DT4_BODY.W], [X(JOIN), DT4_BODY.B, s * 0.525], [X(b), y0, 0], [X(JOIN), DT4_BODY.B, 0], [X(JOIN), DT4_BODY.B, s * 0.525]);
      m.facets("under", under, [0, -1, 0]);
      m.scope("buffer", () => {
        const z = side(s, BUFFER[0], BUFFER[1]), x0 = Math.min(X(-0.012), X(0.05)), x1 = Math.max(X(-0.012), X(0.05));
        block(m, "buffer", x0, x1, y0 - 0.012, y1, z[0], z[1]);
        const o0 = Math.min(X(-0.035), X(-0.012)), o1 = Math.max(X(-0.035), X(-0.012)), h4 = (y1 - y0 + 0.012) / 4;
        for (let i = 0; i < 4; i++) block(m, "buffer", o0, o1, y0 - 0.012 + h4 * i + 0.006, y0 - 0.012 + h4 * (i + 1) - 0.006, z[0], z[1]);
      });
    }
  });
}

// ---------------------------------------------------------------------------
// what is laid on the cab

/** Triangles seen from ahead, [u, y] with u from the viewer's left, laid on the face. */
function onFace(m: MeshBuilder, X: At, mat: string, tris: readonly Pt[], proud: number): void {
  const e = Math.sign(X(0) - X(1));
  m.facets(mat, tris.map((t): Vec3 => [X(faceD(t[0], t[1]) - proud), t[1], -e * t[0]]), [e, 0.2, 0]);
}
const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };
const box = (u0: number, u1: number, y0: number, y1: number): Pt[] => fan([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
const letters = (text: string, u: number, y: number, h: number, w: number, gap: number, stroke: number): Pt[] => strokeText(text, u, y, h, w, gap, false, stroke).map((t): Pt => [t[0], t[1]]);
const round = (u: number, y: number, r: number, n: number): Pt[] => fan(Array.from({ length: n }, (_, i): Pt => [u + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]));
/** The company's round red emblem: HHA's letters as a castle with its three stars. */
export function emblem(put2: (mat: string, tris: readonly Pt[], layer: number) => void, u: number, y: number, r: number): void {
  put2("red", round(u, y, r, 16), 0);
  const q = (x0: number, x1: number, a: number, b: number): Pt[] => box(u + x0 * r, u + x1 * r, y + a * r, y + b * r);
  const h = (c: number, a: number, b: number): Pt[] => [...q(c - 0.22, c - 0.09, a, b), ...q(c + 0.09, c + 0.22, a, b), ...q(c - 0.09, c + 0.09, (a + b) / 2 - 0.06, (a + b) / 2 + 0.06)];
  put2("frameWhite", [...h(-0.32, -0.02, 0.45), ...h(0.32, -0.02, 0.45), ...q(-0.5, -0.12, -0.68, -0.12), ...q(0.12, 0.5, -0.68, -0.12), ...q(-0.12, 0.12, -0.3, -0.12), ...q(-0.05, 0.05, 0.62, 0.74), ...q(-0.38, -0.28, 0.57, 0.67), ...q(0.28, 0.38, 0.57, 0.67)], 1);
}

/** The raised letters of unit 128-4, each cut by a white line at half height, the A with an upright left leg. */
function hhaLetters(): Pt[] {
  const y0 = 1.285, y1 = 1.36, y2 = 1.402, y3 = 1.422, y4 = 1.525, w = 0.062, out: Pt[] = [];
  for (const u of [0.07, 0.275]) out.push(...box(u, u + w, y3, y4), ...box(u + 0.103, u + 0.103 + w, y3, y4), ...box(u, u + 0.103 + w, y1, y2), ...box(u, u + w, y0, y1), ...box(u + 0.103, u + 0.103 + w, y0, y1));
  const a = 0.48;
  out.push(...box(a, a + w, y3, y4), ...fan([[a + 0.075, y3], [a + 0.15, y3], [a + 0.105, y4], [a + 0.075, y4]]), ...fan([[a, y1], [a + 0.177, y1], [a + 0.159, y2], [a, y2]]), ...box(a, a + w, y0, y1), ...fan([[a + 0.143, y0], [a + 0.21, y0], [a + 0.177, y1], [a + 0.11, y1]]));
  return out;
}
const HHA = hhaLetters();

function face(m: MeshBuilder, X: At, dt45: boolean): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("lamps", () => {
    for (const k of [-1, 1]) {
      // the head lamp inboard, the tail lamp at the corner, behind the glass's low ends
      const disc = (mat: string, z: number, y: number, r: number, proud: number): void => {
        const n = 14, pts: Vec3[] = [];
        const at = (i: number): Vec3 => { const a = (i / n) * 2 * Math.PI, u = k * z + r * Math.cos(a), v = y + r * Math.sin(a); return [X(faceD(u, v) - proud), v, -e * u]; };
        for (let i = 1; i + 1 < n; i++) pts.push(at(0), at(i), at(i + 1));
        m.facets(mat, pts, [e, 0, 0]);
      };
      disc("lampRing", 0.8, 1.668, 0.08, 0.004); disc("lampHead", 0.8, 1.668, 0.062, 0.008);
      disc("lampRing", 0.99, 1.65, 0.066, 0.004); disc("lampRed", 0.99, 1.65, 0.054, 0.008);
    }
  });
  m.scope("destination", () => {
    // the display across the glass's head and its lit line
    onFace(m, X, "display", [...box(-0.8, -0.4, 2.8, 3.06), ...box(-0.4, 0, 2.8, 3.06), ...box(0, 0.4, 2.8, 3.06), ...box(0.4, 0.8, 2.8, 3.06)], 0.004);
    onFace(m, X, "displayLit", box(-0.75, -0.47, 2.84, 3.04), 0.008);
    onFace(m, X, "display", letters("U1", -0.7, 2.87, 0.14, 0.075, 0.035, 0.028), 0.011);
    onFace(m, X, "displayLit", letters("Ohlsdorf", -0.37, 2.865, 0.15, 0.085, 0.042, 0.028), 0.008);
  });
  m.scope("wiper", () => {
    const at = (u: number, y: number, o: number): Vec3 => [X(faceD(u, y) - o), y, -e * u];
    m.rod("rubber", at(-0.62, 1.79, -0.01), at(-0.62, 1.79, 0.05), 0.028, 6);
    m.rod("rubber", at(-0.62, 1.79, 0.045), at(-0.93, 2.0, 0.04), 0.012, 4);
    m.rod("rubber", at(-0.56, 1.83, 0.045), at(-0.9, 2.06, 0.04), 0.008, 4);
    m.rod("rubber", at(-0.93, 1.84, 0.028), at(-0.93, 2.6, 0.028), 0.012, 4);
  });
  m.scope("lettering", () => {
    if (dt45) {
      // unit 211-4: emblem and HOCHBAHN in the middle, the number at the viewer's left, the transport association's mark at the right
      emblem((mat, tris, layer) => onFace(m, X, mat, tris, 0.003 + layer * 0.003), -0.42, 1.395, 0.088);
      onFace(m, X, "ink", letters("HOCHBAHN", -0.29, 1.355, 0.085, 0.066, 0.024, 0.017), 0.004);
      onFace(m, X, "ink", letters("211-4", -1.1, 1.245, 0.075, 0.042, 0.016, 0.012), 0.004);
      const slope = (t: Pt): Pt => [t[0] + (t[1] - 1.235) * 0.25, t[1]];
      onFace(m, X, "red", letters("HVV", 0.87, 1.235, 0.075, 0.055, 0.016, 0.018).map(slope), 0.004);
      onFace(m, X, "markBlue", [...box(0.86, 1.09, 1.322, 1.332), ...box(0.7, 0.85, 1.228, 1.236)], 0.004);
    } else {
      // unit 128-4: the three raised letters right of the middle, the number beside them
      onFace(m, X, "red", HHA, 0.012);
      onFace(m, X, "ink", letters("128-4", 0.755, 1.28, 0.095, 0.05, 0.017, 0.017), 0.004);
    }
  });
}

/** What lies on a cab side: the crew door's outline and handle, the emblem and the lockers' seams. */
function sideMarks(m: MeshBuilder, X: At, s: number, dt45: boolean): void {
  const e = Math.sign(X(0) - X(1));
  const lay = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((t): Vec3 => [X(t[0]), t[1], s * (sideW(t[1]) + proud)]), [0, 0.05, s]);
  m.scope("crew door", () => {
    // its rounded outline as a thin line, split where the side bends at the belly
    const o = boxCurves(CREW_DOOR, 3), q = boxCurves(inset(CREW_DOOR, 0.012), 3), y0 = CREW_DOOR[2], y1 = CREW_DOOR[3], line: Pt[] = [];
    for (let k = 0; k < 2; k++) for (let i = 0; i + 1 < o[k]!.length; i++) {
      const a = o[k]![i]!, b = o[k]![i + 1]!, c = q[k]![i + 1]!, d = q[k]![i]!, cut = a[0] < DT4_BODY.Y && b[0] > DT4_BODY.Y;
      const run = (p: Pt, r: Pt, t: Pt, u: Pt): void => { line.push([p[1], p[0]], [r[1], r[0]], [t[1], t[0]], [p[1], p[0]], [t[1], t[0]], [u[1], u[0]]); };
      if (cut) { const g = (p: Pt, r: Pt): Pt => [DT4_BODY.Y, p[1] + ((r[1] - p[1]) * (DT4_BODY.Y - p[0])) / (r[0] - p[0])]; const f = g(a, b), h = g(d, c); run(a, f, h, d); run(f, b, c, h); } else run(a, b, c, d);
    }
    const r = CREW_DOOR[4];
    line.push(...box(CREW_DOOR[0] + r, CREW_DOOR[1] - r, y0, y0 + 0.012), ...box(CREW_DOOR[0] + r, CREW_DOOR[1] - r, y1 - 0.012, y1));
    lay("seamGrey", line, 0.0025);
    // the red bar handle at the window's front edge
    const z = side(s, sideW(2.06), sideW(2.06) + 0.05);
    block(m, "buffer", Math.min(X(0.89), X(1.05)), Math.max(X(0.89), X(1.05)), 2.045, 2.08, z[0], z[1]);
  });
  m.scope("locker", () => { for (const t of [box(0.98, 1.2, 1.045, 1.052), box(0.98, 1.2, 0.985, 0.992)]) lay("seamGrey", t, 0.0045); });
  if (!dt45) m.scope("emblem", () => emblem((mat, tris, layer) => lay(mat, tris.map((t): Pt => [0.62 - s * e * t[0], t[1]]), 0.003 + layer * 0.003), 0, 2.5, 0.145));
}

/** The coupler under the bumper: a flat plate on two hangers, the box head with its cone and cup, a cable loop. */
function coupler(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("coupler", () => {
    m.rod("couplerSteel", [X(1.6), 0.55, 0], [X(-0.06), 0.55, 0], 0.085, 8);
    cube("couplerSteel", -0.18, -0.06, 0.42, 0.665, -0.25, 0.25);
    cube("couplerDark", -REACH + 0.012, -0.18, 0.435, 0.65, -0.235, 0.235);
    cube("couplerSteel", -0.22, 0.25, 0.678, 0.7, -0.44, 0.44);
    for (const z of [0.36, -0.36]) cube("couplerSteel", 0.0, 0.08, 0.44, 0.678, z - 0.045, z + 0.045);
    // seen from ahead the cone at the left, the cup at the right
    m.rod("couplerSteel", [X(-REACH + 0.02), 0.54, e * 0.115], [X(-REACH), 0.54, e * 0.115], 0.085, 12);
    m.rod("rubber", [X(-REACH + 0.02), 0.54, -e * 0.115], [X(-REACH), 0.54, -e * 0.115], 0.085, 12);
    const loop: Vec3[] = [[X(0.4), 0.82, e * 0.62], [X(0.34), 0.55, e * 0.58], [X(0.3), 0.4, e * 0.44], [X(0.32), 0.4, e * 0.2], [X(0.4), 0.52, e * 0.06]];
    for (let i = 0; i + 1 < loop.length; i++) m.rod("rubber", loop[i]!, loop[i + 1]!, 0.015, 4);
  });
}

/** The cab from the coupler's face to its joint with the coach body, X the place of d behind the bumper's front. */
export function drawDt4Nose(m: MeshBuilder, X: At, dt45: boolean): void {
  m.scope("nose", () => {
    m.scope("face", () => { for (const s of [1, -1]) put(m, X, FACE_TRIS, s, INSIDE); });
    m.scope("corner posts", () => { for (const s of [1, -1]) put(m, X, CORNER_TRIS, s, INSIDE); });
    m.scope("cab sides", () => { for (const s of [1, -1]) put(m, X, SIDE_TRIS, s, INSIDE); });
    roof(m, X);
    bumper(m, X);
    face(m, X, dt45);
    for (const s of [1, -1]) m.scope(s > 0 ? "right marks" : "left marks", () => sideMarks(m, X, s, dt45));
    coupler(m, X);
  });
}
/** The width of a text in `letters`' measure, for marks centred on a place. */
export const textWidth = (text: string, w: number, gap: number): number => strokeWidth(text, w, gap);
