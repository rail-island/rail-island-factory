// The CRH2G's cars behind the nose (cnCrh2gNose.ts): the grey skirts down to 0.2 m with slanted openings over
// the bogies, the plug doors in their thick black frames, the lettering, the grey strip along the roof and the
// raised unit every car carries at one end. Measured with the cameras fitted to CRH2G-0001, 2422, 4072 and 4108
// (assets/cr-crh2g/SOURCES.md; docs/models/china-units-3.md, "The CRH2G's body"); body d runs from the coach
// body's front end: the end car's 8.2 m behind its tip, an intermediate car's 0.25 m behind its coupling plane.
// Not seen in any photograph, so placed by analogy: the intermediate cars' skirts' louvres and joints.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { openable, plugMove } from "./doors.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { ARC } from "./cnCrh2aNose.ts";
import { joints, MID_BODY, pantographGear, rect } from "./cnCrh2aCar.ts";
import { strokeText } from "./strokeFont.ts";
import { curve, triangles } from "./cnCrh380clSkin.ts";
import { BODY, FOOT_Y, GREY_FOLD, HEM, JOIN, K } from "./cnCrh2gHull.ts";
import { BAND, STRIPE } from "./cnCrh2gNose.ts";

type At = (d: number) => number;
type Span = [number, number];

const UP: readonly Pt[] = [...ARC].reverse();
/** The side by height, from the skirt's foot over the belly and the roof's edge to the crown. */
const SIDE: readonly Pt[] = [...[...HEM].reverse(), [GREY_FOLD[0], BODY.W * GREY_FOLD[1]], [BODY.Y, BODY.W], ...UP.map((p): Pt => [p[0], p[1] * K])];
const TOP = HEM[0]![0];

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const a = SIDE[i]!, b = SIDE[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
const foldAt = (i: number): Pt => {
  // at the crown the other side's facet meets it
  const last = i === SIDE.length - 1, a = facing(Math.max(0, i - 1)), b: Pt = last ? [a[0], -a[1]] : facing(i), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** A convex polygon cut to the heights from y0 up to y1. */
function level(poly: readonly Pt[], y0: number, y1: number): Pt[] {
  let p: Pt[] = [...poly];
  for (const [lim, up] of [[y0, 1], [y1, -1]] as Pt[]) {
    const q: Pt[] = [];
    p.forEach((a, k) => {
      const b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
      if (f >= -1e-9) q.push(a);
      if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
    });
    p = q;
  }
  return p;
}
/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds; `inward` seen from inside. */
export function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, inward = false): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const a = SIDE[i]!, b = SIDE[i + 1]!, p = level(poly, a[0], b[0]);
    if (p.length < 3) continue;
    const n = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - a[0]) / (b[0] - a[0]);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (a[1] + (b[1] - a[1]) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, inward ? [0, -n[0], -s * n[1]] : [0, n[0], s * n[1]]);
  }
}
/** The side's place [height, half width] at a height, `t` inside it as `paint` lays its inner sheets; its foot stays on the floor. */
function inside(y: number, t: number): Pt {
  let i = 0;
  while (i + 2 < SIDE.length && SIDE[i + 1]![0] < y) i++;
  const a = SIDE[i]!, b = SIDE[i + 1]!, k = (y - a[0]) / (b[0] - a[0]), n0 = foldAt(i), n1 = foldAt(i + 1);
  return [y === FOOT_Y ? y : y - (n0[0] + (n1[0] - n0[0]) * k) * t, a[1] + (b[1] - a[1]) * k - (n0[1] + (n1[1] - n0[1]) * k) * t];
}
/** The roof's height `z` out from the middle. */
function crown(z: number): number {
  for (let i = 0; i + 1 < UP.length; i++) { const p = UP[i]!, q = UP[i + 1]!; if (z >= q[1] * K - 1e-9) return p[0] + ((p[1] * K - z) / (p[1] * K - q[1] * K)) * (q[0] - p[0]); }
  return BODY.C;
}

// ---------------------------------------------------------------------------
// layout: the end car's given behind its tip

const behind = (a: number, b: number): Span => [a - JOIN, b - JOIN];
export const WINDOW_Y: Pt = [1.95, 2.58];
/** The door leaf; its black frame stands 5.5 cm out all round (1.24 - 3.27 m up, 8.3 - 9.25 m behind the tip). */
export const DOOR_Y: Pt = [1.295, 3.215];
const FRAME = 0.055;
export const END_DOORS: ReadonlyArray<readonly [number, number, number]> = [[8.355 - JOIN, 9.195 - JOIN, 1]];
export const MID_DOORS: ReadonlyArray<readonly [number, number, number]> = [[2.555, 3.395, -1], [21.855, 22.695, 1]];
export const END_WINDOWS: Span[] = [behind(10.06, 11.41), behind(11.97, 13.35), behind(13.93, 15.29), behind(15.84, 17.22), behind(17.78, 19.16), behind(19.71, 21.09), behind(21.58, 22.56)];
export const MID_WINDOWS: Span[] = Array.from({ length: 9 }, (_, i): Span => [4.15 + 1.94 * i, 5.52 + 1.94 * i]);
/** The skirts' upright joints, and their louvres with upright or level slats [d0, d1, level?]. */
const END_JOINTS: readonly number[] = [8.54, 9.74, 11.15, 12.59, 14.09, 15.6, 17.1, 18.6].map((d) => d - JOIN);
const MID_JOINTS: readonly number[] = [6.1, 7.5, 9.0, 10.5, 12.0, 13.5, 15.0, 16.5, 18.0];
const END_VENTS: ReadonlyArray<readonly [number, number, number]> = [[8.97 - JOIN, 9.61 - JOIN, 0], [12.91 - JOIN, 13.69 - JOIN, 1]];
const MID_VENTS: ReadonlyArray<readonly [number, number, number]> = [[7.85, 8.6, 1], [15.4, 16.1, 0]];
/** The raised roof unit at every car's end away from car 1 (the train's front), and how much of its front is plain, without louvres. */
const END_UNIT: Span = behind(19.75, 25.2);
const MID_UNIT: Span = [18.8, 24.25];
const PLAIN = 1.25;
/** The mask's square rear end on the roof, over the door's rear edge. */
const MASK_END = 9.2 - JOIN;

/**
 * A skirt's opening over a bogie: level head, both edges slanted and a place at each fold of the skirt,
 * [d from the bogie's centre toward the car's middle, y]. */
const EYE = 0.63;
const OPENING: readonly Pt[] = [[-1.66, FOOT_Y], [-1.71, 0.28], [-1.78, 0.4], [-1.89, 0.6], [-1.91, EYE], [1.9, EYE], [1.915, 0.6], [2.03, 0.4], [2.11, 0.28], [2.16, FOOT_Y]];

// ---------------------------------------------------------------------------
// skirts

/** The skirts along a car, each one sheet with its openings cut in, the bogies' boxes, the floor between them, the ends. */
function skirts(m: MeshBuilder, X: At, length: number, bogies: readonly number[], end: boolean): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045, z = HEM[HEM.length - 1]![1];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const wall = (d: number, w: number): void => { for (let k = 0; k + 1 < HEM.length; k++) { const p = HEM[k]!, q = HEM[k + 1]!; quad("under", [X(d), p[0], p[1]], [X(d), p[0], -p[1]], [X(d), q[0], -q[1]], [X(d), q[0], q[1]], [w * e, 0, 0]); } };
  const floor = (a: number, b: number): void => quad("under", [X(a), FOOT_Y, z], [X(b), FOOT_Y, z], [X(b), FOOT_Y, -z], [X(a), FOOT_Y, -z], [0, -1, 0]);
  const inward = (c: number): number => (c < length / 2 ? 1 : -1);
  const lines = bogies.map((c) => { const w = inward(c), l = OPENING.map(([v, y]): Pt => [c + w * v, y]); return w > 0 ? l : l.reverse(); });
  const headOf = (line: readonly Pt[]): Pt => { const at = line.filter((p) => p[1] === EYE); return [at[0]![0], at[at.length - 1]![0]]; };
  m.scope("skirts", () => {
    const sheet = triangles([[0, FOOT_Y], ...lines.flat(), [length, FOOT_Y], [length, TOP], [0, TOP]]);
    for (const s of [1, -1]) {
      for (const t of sheet) paint(m, X, s, "grey", t, 0);
      // the sheet's inside over each opening, seen under the car
      for (const line of lines) paint(m, X, s, "under", rect(headOf(line)[0], headOf(line)[1], EYE, TOP), -T, true);
      for (const line of lines) for (let k = 0; k + 1 < line.length; k++) {
        const p = line[k]!, q = line[k + 1]!, out = (r: Pt, t: number): Vec3 => { const v = inside(r[1], t); return [X(r[0]), v[0], s * v[1]]; };
        quad("under", out(p, 0), out(q, 0), out(q, T), out(p, T), [-e * (q[1] - p[1]), -(q[0] - p[0]), 0]);
      }
    }
    // across the car each opening's two slanted edges go on as the bogie's box, upright over them, the floor between the boxes
    let from = 0.001;
    for (const line of lines) {
      for (let k = 0; k + 1 < line.length; k++) {
        const p = line[k]!, q = line[k + 1]!, u = inside(p[1], T), v = inside(q[1], T);
        if (p[1] !== q[1]) quad("under", [X(p[0]), u[0], u[1]], [X(q[0]), v[0], v[1]], [X(q[0]), v[0], -v[1]], [X(p[0]), u[0], -u[1]], [-e * (q[1] - p[1]), -(q[0] - p[0]), 0]);
      }
      const head = headOf(line), lo = inside(EYE, T), hi = inside(TOP, T);
      for (const [d, w] of [[head[0], -1], [head[1], 1]] as Pt[]) quad("under", [X(d), lo[0], lo[1]], [X(d), lo[0], -lo[1]], [X(d), hi[0], -hi[1]], [X(d), hi[0], hi[1]], [w * e, 0, 0]);
      floor(from, line[0]![0]); from = line[line.length - 1]![0];
    }
    floor(from, length - 0.001);
    if (!end) wall(0.001, 1);
    wall(length - 0.001, -1);
  });
}

/** The ledge with its bolts, the panels' joints and the louvres in the skirts. */
function skirtMarks(m: MeshBuilder, X: At, s: number, end: boolean, length: number, bogies: readonly number[]): void {
  const box = (mat: string, a: number, b: number, y0: number, y1: number, proud = 0.004): void => paint(m, X, s, mat, rect(a, b, y0, y1), proud);
  box("seam", 0, length, 0.785, 0.795);
  for (const d of end ? END_JOINTS : MID_JOINTS) box("seam", d - 0.006, d + 0.006, FOOT_Y + 0.01, 0.785);
  // the panel over each opening ends ahead of it and behind it
  for (const c of bogies) for (const o of [-2.05, 2.3]) { const d = c + (c < length / 2 ? o : -o); if (d > 0.1 && d < length - 0.1) box("seam", d - 0.006, d + 0.006, 0.635, 0.785); }
  const n = Math.round(length / 0.55);
  for (let k = 0; k < n; k++) { const d = ((k + 0.5) * length) / n; box("slot", d - 0.012, d + 0.012, 0.73, 0.754); }
  for (const [a, b, flat] of end ? END_VENTS : MID_VENTS) {
    box("slot", a, b, 0.25, 0.62);
    if (flat > 0) for (let k = 0; k < 8; k++) box("louvre", a + 0.02, b - 0.02, 0.263 + k * 0.044, 0.285 + k * 0.044, 0.009);
    else for (let k = 0; k < 9; k++) { const d = a + 0.025 + (k * (b - a - 0.07)) / 8; box("louvre", d, d + 0.03, 0.27, 0.6, 0.009); }
  }
}

// ---------------------------------------------------------------------------
// the sides' fittings

/** A rounded rectangle's outline: four corner arcs of `n` pieces each. */
function rounded([a, b, y0, y1]: readonly [number, number, number, number], r: number, n: number): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[b - r, y1 - r, 0], [a + r, y1 - r, 90], [a + r, y0 + r, 180], [b - r, y0 + r, 270]] as Array<[number, number, number]>)
    for (let k = 0; k <= n; k++) { const w = ((a0 + (90 * k) / n) * Math.PI) / 180; out.push([cx + r * Math.cos(w), cy + r * Math.sin(w)]); }
  return out;
}
/** The returns of a convex sheet's edge, from `p0` off the side in to `p1`, facing away from the sheet (`out`) or to its middle: no gap to look under it along the side. */
function rim(m: MeshBuilder, X: At, s: number, mat: string, loop: readonly Pt[], p0: number, p1: number, out = true): void {
  const e = Math.sign(X(0) - X(1)) * (out ? 1 : -1), g = out ? 1 : -1;
  let cd = 0, cy = 0;
  for (const p of loop) { cd += p[0] / loop.length; cy += p[1] / loop.length; }
  const at = (d: number, y: number, proud: number): Vec3 => { const v = inside(y, -proud); return [X(d), v[0], s * v[1]]; };
  for (let k = 0; k < loop.length; k++) {
    const p = loop[k]!, q = loop[(k + 1) % loop.length]!, ts: number[] = [0];
    for (const f of SIDE) if ((f[0] - p[1]) * (f[0] - q[1]) < -1e-9) ts.push((f[0] - p[1]) / (q[1] - p[1]));
    ts.push(1); ts.sort((a, b) => a - b);
    let nd = q[1] - p[1], ny = p[0] - q[0];
    if (nd * ((p[0] + q[0]) / 2 - cd) + ny * ((p[1] + q[1]) / 2 - cy) < 0) { nd = -nd; ny = -ny; }
    for (let i = 0; i + 1 < ts.length; i++) {
      const d0 = p[0] + (q[0] - p[0]) * ts[i]!, y0 = p[1] + (q[1] - p[1]) * ts[i]!, d1 = p[0] + (q[0] - p[0]) * ts[i + 1]!, y1 = p[1] + (q[1] - p[1]) * ts[i + 1]!;
      const a = at(d0, y0, p0), b = at(d1, y1, p0), c = at(d1, y1, p1), d = at(d0, y0, p1);
      m.facets(mat, [a, b, c, a, c, d], [-e * nd, g * ny, 0]);
    }
  }
}

/** The plug door in place of the kit's: a thick black frame, the leaf carrying the body's white, blue and dark bands, its tall rounded window. */
export function drawDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number, _i: number): boolean {
  const n = 4, leaf = rounded([d0 + 0.012, d1 - 0.012, DOOR_Y[0] + 0.012, DOOR_Y[1] - 0.012], 0.1, n);
  m.scope("outline", () => {
    const o = FRAME, edge = rounded([d0 - o, d1 + o, DOOR_Y[0] - o, DOOR_Y[1] + o], 0.15, n), under = rounded([d0 + 0.04, d1 - 0.04, DOOR_Y[0] + 0.04, DOOR_Y[1] - 0.04], 0.08, n);
    for (let k = 0; k < leaf.length; k++) { const j = (k + 1) % leaf.length; paint(m, X, s, "doorEdge", [edge[k]!, edge[j]!, under[j]!, under[k]!], 0.005); }
    rim(m, X, s, "doorEdge", edge, 0.005, -0.001);
    rim(m, X, s, "doorEdge", under, 0.005, -0.03, false);
  });
  openable(m, (mm, open) => mm.moved(plugMove(open, s, ((d0 + d1) / 2 < b.length / 2 ? 1 : -1) * (X(d1) - X(d0))), () => {
    mm.scope("leaf", () => {
      for (const [mat, y0, y1] of [["white", 0, STRIPE[0]], ["blue", STRIPE[0], STRIPE[1]], ["white", STRIPE[1], BAND[0]], ["band", BAND[0], BAND[1]], ["white", BAND[1], 9]] as Array<[string, number, number]>) {
        const p = level(leaf, y0, y1);
        paint(mm, X, s, mat, p, 0.012);
        paint(mm, X, s, "white", p, 0.006, true);
      }
      rim(mm, X, s, "doorEdge", leaf, 0.012, 0.006);
      // the two lock buttons
      for (const d of [d1 - 0.07, d1 - 0.15]) paint(mm, X, s, "lock", ngon(8, 0.022, 0, d, 1.64) as Pt[], 0.018);
    });
    mm.scope("glass", () => { const c = (d0 + d1) / 2; paint(mm, X, s, "glass", rounded([c - 0.23, c + 0.23, 2.05, 2.86], 0.12, 4), 0.016); });
  }));
  return true;
}

/** "Hexie hao" over the windows, 12.73 - 14.41 m behind the tip, the railway's blue emblem ahead of it toward the nose on both sides. */
function hexie(m: MeshBuilder, X: At, s: number): void {
  const run = s * Math.sign(X(0) - X(1)) > 0 ? -1 : 1, mid = 13.57 - JOIN, y = 2.77, h = 0.34, w = 0.43, t = 0.023;
  HEXIE.forEach((glyph, i) => { for (const line of glyph) for (let k = 0; k + 1 < line.length; k++) {
    const p = (q: Pt): Pt => [(i - 1) * 0.625 + (q[0] - 0.5) * w, y + q[1] * h], a = p(line[k]!), b = p(line[k + 1]!), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const ux = ((b[0] - a[0]) / l) * t, uy = ((b[1] - a[1]) / l) * t;
    const q: Pt[] = [[a[0] - ux * 0.6 + uy, a[1] - uy * 0.6 - ux], [b[0] + ux * 0.6 + uy, b[1] + uy * 0.6 - ux], [b[0] + ux * 0.6 - uy, b[1] + uy * 0.6 + ux], [a[0] - ux * 0.6 - uy, a[1] - uy * 0.6 + ux]];
    paint(m, X, s, "lettering", q.map((v): Pt => [mid + run * v[0], v[1]]), 0.006);
  } });
  const c = 12.47 - JOIN, n = 14, at = (r: number, i: number): Pt => { const a = -0.62 + (i / n) * (Math.PI + 1.24); return [c + 0.85 * r * Math.cos(a), y + 0.2 + r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) paint(m, X, s, "blue", [at(0.155, i), at(0.118, i), at(0.118, i + 1), at(0.155, i + 1)], 0.006);
  for (const [hw, y0, y1] of [[0.05, 0.19, 0.24], [0.022, 0.03, 0.19], [0.1, -0.02, 0.03]] as Array<[number, number, number]>) paint(m, X, s, "blue", rect(c - hw, c + hw, y + y0, y + y1), 0.006);
}

/** The swirl ahead of the letters by the letters' height from their foot and their nose end: a hook and three sickles, each by its outer and inner edge. */
const SWIRL: ReadonlyArray<readonly [readonly Pt[], readonly Pt[]]> = [
  [[[-0.32, 1.16], [-0.72, 1.19], [-0.93, 1.03], [-0.86, 0.79], [-0.66, 0.63], [-0.28, 0.63]], [[-0.32, 1.10], [-0.67, 1.10], [-0.78, 1.01], [-0.74, 0.88], [-0.59, 0.77], [-0.28, 0.80]]],
  [[[-0.86, 1.23], [-1.17, 0.93], [-1.19, 0.59], [-1.06, 0.34], [-0.76, 0.12]], [[-0.86, 1.19], [-1.01, 0.93], [-0.97, 0.66], [-0.81, 0.43], [-0.52, 0.26]]],
  [[[-1.06, 1.17], [-1.38, 0.83], [-1.45, 0.48], [-1.38, 0.17], [-1.28, -0.10]], [[-1.06, 1.12], [-1.24, 0.79], [-1.28, 0.48], [-1.21, 0.21], [-1.04, -0.04]]],
  [[[-1.38, 0.97], [-1.69, 0.66], [-1.76, 0.41], [-1.72, 0.17], [-1.61, -0.07]], [[-1.38, 0.91], [-1.55, 0.62], [-1.61, 0.40], [-1.57, 0.19], [-1.45, -0.01]]],
];
/** The pale CRH mark in the window band behind the end car's last window, its swirl toward the nose on both sides. */
function crhMark(m: MeshBuilder, X: At, s: number): void {
  const run = s * Math.sign(X(0) - X(1)) > 0 ? -1 : 1, d0 = 24.0 - JOIN, d1 = 24.86 - JOIN, h = 0.28, y = 2.12;
  const tris = strokeText("CRH", run > 0 ? d0 : d1, y, h, 0.26, 0.04, run < 0, 0.066);
  for (let i = 0; i < tris.length; i += 3) paint(m, X, s, "pale", [tris[i]!, tris[i + 1]!, tris[i + 2]!], 0.006);
  for (const edges of SWIRL) {
    const a = curve(edges[0], 2), b = curve(edges[1], 2), at = (q: Pt): Pt => [d0 + q[0] * h, y + q[1] * h];
    for (let i = 0; i + 1 < a.length; i++) { paint(m, X, s, "pale", [at(a[i]!), at(a[i + 1]!), at(b[i + 1]!)], 0.006); paint(m, X, s, "pale", [at(a[i]!), at(b[i + 1]!), at(b[i]!)], 0.006); }
  }
}

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, length: number, bogies: readonly number[], number: string): void {
  const box = (mat: string, a: number, b: number, y0: number, y1: number, proud = 0.005): void => paint(m, X, s, mat, rect(a, b, y0, y1), proud);
  const run = s * Math.sign(X(0) - X(1)) > 0 ? -1 : 1;
  m.scope("doors", () => {
    for (const [a, b, w] of end ? END_DOORS : MID_DOORS) {
      box("seam", a - 0.1, b + 0.1, 3.282, 3.298, 0.012); rim(m, X, s, "seam", rect(a - 0.1, b + 0.1, 3.282, 3.298), 0.012, -0.001);
      // the emergency handle in its small frame on the stripe beside the door
      const k = w > 0 && !end ? a - 0.8 : b + 0.77;
      box("seam", k - 0.07, k + 0.07, 1.42, 1.75); box("white", k - 0.058, k + 0.058, 1.432, 1.738, 0.009); box("handle", k - 0.035, k + 0.035, 1.56, 1.69, 0.013);
    }
  });
  m.scope("displays", () => {
    const at = end ? 10.0 - JOIN : 4.1;
    box("display", at, at + 0.14, 2.8, 2.96); box("display", at + 0.31, at + 0.85, 2.8, 2.97);
    for (const d of end ? [16.4 - JOIN, 22.35 - JOIN] : [10.6, 16.5]) box("slot", d - 0.03, d + 0.03, 2.97, 3.03);
  });
  m.scope("skirt marks", () => skirtMarks(m, X, s, end, length, bogies));
  m.scope("marks", () => {
    // the lifting point by each bogie with its sign, the slots beside it
    for (const c of bogies) { const w = c < length / 2 ? 1 : -1, d = c + w * 0.7; box("slot", d - 0.07, d + 0.07, 0.885, 0.98); box("slot", d - 0.025, d + 0.025, 1.06, 1.14); box("slot", d + w * 0.45 - 0.13, d + w * 0.45 + 0.13, 0.905, 0.935); }
    if (end) box("slot", 8.94 - JOIN, 9.06 - JOIN, 0.885, 0.96);
    const at = end ? 21.45 - JOIN : length - 4.3, w = 0.075, len = number.length * w * 1.3, tris = strokeText(number, at - (run * len) / 2, 1.28, 0.125, w, w * 0.3, run < 0, 0.018);
    for (let i = 0; i < tris.length; i += 3) paint(m, X, s, "lettering", [tris[i]!, tris[i + 1]!, tris[i + 2]!], 0.006);
  });
  if (end) m.scope("side lettering", () => { hexie(m, X, s); crhMark(m, X, s); });
}

// ---------------------------------------------------------------------------
// roof

/** The raised unit: sloped ends and sides, its front plain, four louvred panels a side behind it, a dark line round its foot. */
function roofUnit(m: MeshBuilder, X: At, [a, b]: Span): void {
  const y0 = 3.52, y1 = 4.0, z0 = 0.86, z1 = 0.7, lead = 0.28, tail = 0.2, e = Math.sign(X(0) - X(1));
  const ring = (p: number, q: number, z: number): Ring => { const [u, v] = e > 0 ? [X(q), X(p)] : [X(p), X(q)]; return [[u, -z], [u, z], [v, z], [v, -z]] as Ring; };
  m.scope("roof unit", () => {
    m.loft("white", ring(a, b, z0), y0, ring(a + lead, b - tail, z1), y1, true);
    // a place on the sloped side, `o` proud of it
    const at = (d: number, y: number, s: number, o: number): Vec3 => { const k = (y - y0) / (y1 - y0), l = Math.hypot(y1 - y0, z0 - z1); return [X(d), y + (o * (z0 - z1)) / l, s * (z0 + (z1 - z0) * k + (o * (y1 - y0)) / l)]; };
    const quad = (mat: string, s: number, p: readonly Pt[], o: number): void => { const v = p.map((q) => at(q[0], q[1], s, o)); m.facets(mat, [v[0]!, v[1]!, v[2]!, v[0]!, v[2]!, v[3]!], [0, z0 - z1, s * (y1 - y0)]); };
    const from = a + PLAIN, step = (b - 0.16 - from) / 4, lo = 3.66, hi = 3.94;
    for (const s of [1, -1]) {
      quad("slot", s, [[a + 0.1, 3.585], [b - 0.06, 3.585], [b - 0.07, 3.61], [a + 0.11, 3.61]], 0.006);
      for (let i = 0; i < 4; i++) {
        const p = from + i * step + 0.03, q = from + (i + 1) * step - 0.06, end = i === 3 ? 0.08 : 0;
        quad("grille", s, [[p, lo], [q, lo], [q - end, hi], [p, hi]], 0.006);
        for (let k = 1; k < 4; k++) { const d = p + ((q - end - p) * k) / 4; quad("grilleBar", s, [[d - 0.014, lo + 0.02], [d + 0.014, lo + 0.02], [d + 0.014, hi - 0.02], [d - 0.014, hi - 0.02]], 0.012); }
      }
    }
    // the covers' joints over the top
    for (let i = 0; i <= 4; i++) { const d = Math.min(from + i * step, b - tail - 0.05); m.facets("seam", [[X(d - 0.008), y1 + 0.004, z1 - 0.02], [X(d + 0.008), y1 + 0.004, z1 - 0.02], [X(d + 0.008), y1 + 0.004, 0.02 - z1], [X(d - 0.008), y1 + 0.004, z1 - 0.02], [X(d + 0.008), y1 + 0.004, 0.02 - z1], [X(d - 0.008), y1 + 0.004, 0.02 - z1]], [0, 1, 0]); }
  });
}

/** The mask's square end over the roof, the grey strip along its crown behind it, the unit, and the small aerials. */
function roof(m: MeshBuilder, X: At, end: boolean, length: number): void {
  // paint between two places of a car out to z from the middle, cut where the roof's facets meet
  const cover = (mat: string, d0: number, d1: number, hw: number): void => {
    const z = [hw, ...UP.map((p) => p[1] * K).filter((v) => v < hw - 1e-6)], at = (d: number, v: number, s: number): Vec3 => [X(d), crown(v) + (d === d0 || d === d1 || v === hw ? 0.001 : 0.006), s * v];
    for (const s of [1, -1]) for (let i = 0; i + 1 < z.length; i++) m.facets(mat, [at(d0, z[i]!, s), at(d1, z[i]!, s), at(d1, z[i + 1]!, s), at(d0, z[i]!, s), at(d1, z[i + 1]!, s), at(d0, z[i + 1]!, s)], [0, 1, 0]);
  };
  m.scope("roof paint", () => {
    if (end) cover("mask", 0, MASK_END, 0.9 * K);
    cover("roofG", end ? MASK_END : 0.02, length - 0.02, 0.6);
  });
  m.scope("aerials", () => {
    for (const d of end ? [1.6, 5.4, 9.2] : [9.5, 14.5]) { m.loft("white", ngon(8, 0.13, 0, X(d), 0), BODY.C - 0.03, ngon(8, 0.1, 0, X(d), 0), BODY.C + 0.07, false); m.loft("white", ngon(8, 0.1, 0, X(d), 0), BODY.C + 0.07, ngon(8, 0.04, 0, X(d), 0), BODY.C + 0.1, true); }
    if (end) m.rod("insulator", [X(1.25), BODY.C - 0.02, 0], [X(1.25), BODY.C + 0.16, 0], 0.03, 6);
  });
  roofUnit(m, X, end ? END_UNIT : MID_UNIT);
}

/** The pantograph's gear with its middle x by the car's front joint, its knee toward it. */
export function gearFront(m: MeshBuilder, x: number, C: number): void { m.turned(x, () => pantographGear(m, x, C, false)); }

/** Everything a body carries besides the kit's own; `number` the car's. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }, number: string): void {
  const bogies = [...car.trucks].filter((d) => !car.end || d > 0).sort((a, b) => a - b);
  skirts(m, X, car.length, bogies, car.end);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length, bogies, number));
  m.scope("roof", () => roof(m, X, car.end, car.length));
  joints(m, X, car, false);
}

export { MID_BODY };
