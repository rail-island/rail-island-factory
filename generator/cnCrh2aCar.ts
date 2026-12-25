// The CRH2A's cars behind the nose (cnCrh2aNose.ts): the skirts with an opening over each bogie, their
// louvres, bolts and joints, the plug doors, the lettering, the roof's two grey lines, the pantograph's gear
// and the bogies. Measured with the cameras fitted to the photographs (docs/models/china-units.md); body d
// runs from the coach body's front end: the end car's 8.2 m behind its tip, an intermediate car's 0.25 m
// behind its coupling plane. The left side is drawn as the right one, its lettering reading its own way.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import type { SliceBody } from "./sliceBody.ts";
import { openable, plugMove } from "./doors.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { ARC, BODY, HEM, JOIN, K, STRIPE } from "./cnCrh2aNose.ts";

type At = (d: number) => number;

const UP: readonly Pt[] = [...ARC].reverse();
/** The side by height, from the skirt's foot over the belly and the roof's edge to the crown. */
export const SIDE: readonly Pt[] = [HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], ...UP.map((p): Pt => [p[0], p[1] * K])];

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  // at the crown the other side's facet meets it
  const last = i === SIDE.length - 1, a = facing(Math.max(0, i - 1)), b: Pt = last ? [a[0], -a[1]] : facing(i), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds; `inward` seen from inside the skirt. */
export function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, inward = false): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!];
    let p: Pt[] = [...poly];
    for (const [lim, up] of [[y0, 1], [y1, -1]] as Pt[]) {
      const q: Pt[] = [];
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length]!, [f, g] = [(a[1] - lim) * up, (b[1] - lim) * up];
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      });
      p = q;
    }
    if (p.length < 3) continue;
    const [ny, nz] = facing(i), [n0, n1] = [foldAt(i), foldAt(i + 1)];
    const at = ([d, y]: Pt): Vec3 => {
      const k = (y - y0) / (y1 - y0);
      return [X(d), y + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, inward ? [0, -ny, -s * nz] : [0, ny, s * nz]);
  }
}
export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const zAt = (y: number): number => edgeAt(SIDE, y);
// ---------------------------------------------------------------------------
// layout (body d)

/** An intermediate car's body: 25 m over the couplers less the gaps; the end car's behind the nose. */
export const MID_BODY = 25.0 - 0.5;
export const END_BODY = 25.7 - JOIN - 0.25;
export const WINDOW_Y: Pt = [2.06, 2.7];
export const DOOR_Y: Pt = [1.35, 3.18];
type Door = readonly [number, number, number];
/** One door behind the end car's nose, one at each end of an intermediate car. */
export const END_DOORS: readonly Door[] = [[8.3 - JOIN, 9.14 - JOIN, 1]];
export const MID_DOORS: readonly Door[] = [[2.2, 3.04, -1], [21.95, 22.79, 1]];
/** The large windows, one for two rows of seats, and the narrow one at the end car's rear. */
export const END_WINDOWS: ReadonlyArray<[number, number]> = [...Array.from({ length: 6 }, (_, i): [number, number] => [9.93 - JOIN + 1.975 * i, 11.45 - JOIN + 1.975 * i]), [22.0 - JOIN, 22.68 - JOIN]];
export const MID_WINDOWS: ReadonlyArray<[number, number]> = Array.from({ length: 9 }, (_, i): [number, number] => [4.15 + 1.95 * i, 5.66 + 1.95 * i]);
/** The louvres in the skirts [d0, d1]. */
const END_VENTS: readonly Pt[] = [[0.12, 1.55], [1.8, 3.05], [3.95, 5.3], [6.4, 7.7], [8.3, 9.6]];
const MID_VENTS: readonly Pt[] = [[6.0, 7.3], [7.9, 9.3], [10.5, 11.8], [12.4, 13.8], [15.2, 16.5]];
/** The skirts' upright joints ahead of, between and behind them. */
const END_JOINTS: readonly number[] = [1.68, 3.5, 5.85, 8.0, 9.9, 16.2];
const MID_JOINTS: readonly number[] = [0.7, 5.7, 7.6, 9.9, 12.1, 14.5, 17.4, 23.4];

/** The skirts' opening over a bogie by its centre. */
const [FOOT, TOP] = [HEM[3]![0], HEM[0]![0]];
const EYE = 0.64;
const OPENING: readonly Pt[] = [[-2.0, FOOT], [-1.76, 0.47], [-1.58, 0.58], [-1.32, EYE], [1.32, EYE], [1.58, 0.58], [1.76, 0.47], [2.0, FOOT]];
const BOX: Pt = [-2.02, 2.02];

// ---------------------------------------------------------------------------
// skirts

/** The skirts along a car, their openings over the bogies, the bogies' boxes, the floor between them, the ends. */
export function skirts(m: MeshBuilder, X: At, length: number, bogies: readonly number[], end: boolean): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045, z = HEM[3]![1], rows = [HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!];
  const wall = (d: number, w: number): void => {
    for (let k = 0; k + 1 < rows.length; k++) {
      const [p, q] = [rows[k]!, rows[k + 1]!];
      m.facets("under", [[X(d), p[0], p[1]], [X(d), p[0], -p[1]], [X(d), q[0], -q[1]], [X(d), p[0], p[1]], [X(d), q[0], -q[1]], [X(d), q[0], q[1]]], [w * e, 0, 0]);
    }
  };
  const floor = (a: number, b: number): void => m.facets("under", [[X(a), FOOT, z], [X(b), FOOT, z], [X(b), FOOT, -z], [X(a), FOOT, z], [X(b), FOOT, -z], [X(a), FOOT, -z]], [0, -1, 0]);
  /** The edge of an opening, turned in. */
  const edge = (s: number, line: readonly Pt[], n: (k: number) => Vec3): void => {
    for (let k = 0; k + 1 < line.length; k++) {
      const p = line[k]!, q = line[k + 1]!, out = (r: Pt, t: number): Vec3 => [X(r[0]), r[1], s * (zAt(r[1]) - t)];
      m.facets("under", [out(p, 0), out(q, 0), out(q, T + 0.03), out(p, 0), out(q, T + 0.03), out(p, T + 0.03)], n(k));
    }
  };
  // which way the car's middle lies from a bogie
  const inward = (c: number): number => (c < length / 2 ? 1 : -1);
  m.scope("skirts", () => {
    for (const s of [1, -1]) {
      let from = 0;
      for (const c of bogies) {
        const w = inward(c), line = (w > 0 ? OPENING : [...OPENING].reverse()).map(([v, y]): Pt => [c + w * v, y]);
        const [first, last] = [line[0]!, line[line.length - 1]!], near = line.filter((p) => (p[0] < c)), far = line.filter((p) => p[0] >= c);
        const a = near[near.length - 1]!, b = far[0]!;
        // up to the opening, over it, and on
        paint(m, X, s, "white", rect(from, first[0] - 0.02, FOOT, TOP), 0);
        const left = first[0] - 0.02, right = last[0] + 0.02;
        for (const [mat, proud, back] of [["white", 0, false], ["under", -T, true]] as Array<[string, number, boolean]>) {
          for (let k = 0; k + 1 < near.length; k++) paint(m, X, s, mat, [[left, near[k]![1]], near[k]!, near[k + 1]!, [left, near[k + 1]![1]]], proud, back);
          for (let k = 0; k + 1 < far.length; k++) paint(m, X, s, mat, [far[k + 1]!, [right, far[k + 1]![1]], [right, far[k]![1]], far[k]!], proud, back);
          paint(m, X, s, mat, rect(left, right, EYE, TOP), proud, back);
        }
        edge(s, line, (k) => { const [p, q] = [line[k]!, line[k + 1]!]; return [-e * (q[1] - p[1]), -(q[0] - p[0]), 0]; });
        if (a[1] !== b[1]) throw new Error("CRH2A: the skirt's opening has a level head");
        from = right;
      }
      paint(m, X, s, "white", rect(from, length, FOOT, TOP), 0);
    }
    let from = 0;
    for (const c of bogies) {
      const w = inward(c), [b0, b1] = w > 0 ? [c + BOX[0], c + BOX[1]] : [c - BOX[1], c - BOX[0]];
      floor(from, b0); wall(b0, -1); wall(b1, 1); from = b1;
    }
    floor(from, length);
    if (!end) wall(0.004, 1);
    wall(length - 0.004, -1);
  });
}

/** The strip of bolts under the body, the panels' joints, the louvres (pale level slats in a set-back panel), the bolts along the foot. */
function skirtMarks(m: MeshBuilder, X: At, s: number, end: boolean, length: number, bogies: readonly number[]): void {
  paint(m, X, s, "seam", rect(0, length, TOP - 0.004, TOP + 0.005), 0.004);
  paint(m, X, s, "seam", rect(0, length, 0.755, 0.765), 0.003);
  for (const d of end ? END_JOINTS : MID_JOINTS) paint(m, X, s, "seam", rect(d - 0.006, d + 0.006, FOOT + 0.01, TOP - 0.004), 0.004);
  const clear = (d: number, k: number): boolean => bogies.every((c) => Math.abs(d - c) > k);
  const n = Math.round(length / 0.55);
  for (let k = 0; k < n; k++) {
    const d = ((k + 0.5) * length) / n;
    paint(m, X, s, "slot", rect(d - 0.013, d + 0.013, 0.812, 0.836), 0.004);
    if (k % 2 === 0 && clear(d, 2.1)) paint(m, X, s, "slot", rect(d - 0.013, d + 0.013, 0.348, 0.372), 0.004);
  }
  for (const [a, b] of end ? END_VENTS : MID_VENTS) {
    paint(m, X, s, "slot", rect(a, b, 0.43, 0.7), 0.004);
    for (let k = 0; k < 8; k++) paint(m, X, s, "louvre", rect(a + 0.02, b - 0.02, 0.44 + k * 0.032, 0.457 + k * 0.032), 0.009);
  }
}

// ---------------------------------------------------------------------------
// the sides' fittings

/** A frame with rounded corners, from its outline grown by `o` to its outline grown by `i`. */
export function frame(m: MeshBuilder, X: At, s: number, mat: string, box: readonly [number, number, number, number], r: number, o: number, i: number, proud: number): void {
  const n = 4, [a, b, y0, y1] = box;
  const ring = (g: number): Pt[] => {
    const q = r + g, out: Pt[] = [];
    for (const [cx, cy, a0] of [[b - r, y1 - r, 0], [a + r, y1 - r, 90], [a + r, y0 + r, 180], [b - r, y0 + r, 270]] as Array<[number, number, number]>)
      for (let k = 0; k <= n; k++) { const w = ((a0 + (90 * k) / n) * Math.PI) / 180; out.push([cx + q * Math.cos(w), cy + q * Math.sin(w)]); }
    return out;
  };
  const [p, q] = [ring(o), ring(i)];
  for (let k = 0; k < p.length; k++) { const j = (k + 1) % p.length; paint(m, X, s, mat, [p[k]!, p[j]!, q[j]!, q[k]!], proud); }
}

/** A rounded rectangle's outline: four corner arcs of `n` pieces each. */
function rounded([a, b, y0, y1]: readonly [number, number, number, number], r: number, n: number): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[b - r, y1 - r, 0], [a + r, y1 - r, 90], [a + r, y0 + r, 180], [b - r, y0 + r, 270]] as Array<[number, number, number]>)
    for (let k = 0; k <= n; k++) { const w = ((a0 + (90 * k) / n) * Math.PI) / 180; out.push([cx + r * Math.cos(w), cy + r * Math.sin(w)]); }
  return out;
}

/** The plug door in place of the kit's: the leaf with rounded corners and its tall rounded window, the stripe across it, in a pale frame. */
export function drawDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number, _i: number): boolean {
  const n = 4, r = 0.09, box: [number, number, number, number] = [d0 + 0.012, d1 - 0.012, DOOR_Y[0] + 0.012, DOOR_Y[1] - 0.012];
  const leaf = rounded(box, r, n), o = 0.055;
  m.scope("outline", () => {
    const edge = rounded([d0 - o, d1 + o, DOOR_Y[0] - o, DOOR_Y[1] + o], 0.13, n), seam = rounded([d0, d1, DOOR_Y[0], DOOR_Y[1]], r + 0.012, n), under = rounded([d0 + 0.04, d1 - 0.04, DOOR_Y[0] + 0.04, DOOR_Y[1] - 0.04], r - 0.02, n);
    for (let k = 0; k < leaf.length; k++) {
      const j = (k + 1) % leaf.length;
      paint(m, X, s, "doorEdge", [edge[k]!, edge[j]!, seam[j]!, seam[k]!], 0.006);
      paint(m, X, s, "slot", [seam[k]!, seam[j]!, under[j]!, under[k]!], 0.004);
    }
  });
  openable(m, (mm, open) => mm.moved(plugMove(open, s, ((d0 + d1) / 2 < b.length / 2 ? 1 : -1) * (X(d1) - X(d0))), () => {
    mm.scope("leaf", () => {
      // the leaf in level bands of paint, cut out of its outline
      const cut = (y0: number, y1: number): Pt[] => leaf.map((p): Pt => [p[0], Math.min(y1, Math.max(y0, p[1]))]).filter((p, k, l) => { const q = l[(k + l.length - 1) % l.length]!; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
      for (const [mat, y0, y1] of [["white", 0, STRIPE[0]], ["stripe", STRIPE[0], STRIPE[1]], ["white", STRIPE[1], 9]] as Array<[string, number, number]>) {
        const p = y1 > 8 || y0 < 0.1 ? cut(y0, y1) : rect(box[0], box[1], y0, y1);
        paint(mm, X, s, mat, p, 0.01);
        paint(mm, X, s, "white", p, 0.009, true);
      }
    });
    mm.scope("glass", () => { const c = (d0 + d1) / 2; paint(mm, X, s, "glass", rounded([c - 0.2, c + 0.2, 2.44, 3.0], 0.1, 3), 0.014); });
  }));
  return true;
}

/** "Hexie hao" in a line reading from outside, its middle at d, its foot at y, the railway's emblem c along it. */
export function hexie(m: MeshBuilder, X: At, s: number, d: number, y: number, c = 1.6): void {
  const run = s * Math.sign(X(0) - X(1)) > 0 ? -1 : 1, h = 0.37, w = 0.47, t = 0.024;
  const put = (q: readonly Pt[]): void => paint(m, X, s, "lettering", q.map((p): Pt => [d + run * p[0], p[1]]), 0.006);
  HEXIE.forEach((glyph, i) => { for (const line of glyph) for (let k = 0; k + 1 < line.length; k++) {
    const p = (q: Pt): Pt => [(i - 1) * 0.72 + (q[0] - 0.5) * w, y + q[1] * h], [a, b] = [p(line[k]!), p(line[k + 1]!)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [((b[0] - a[0]) / l) * t, ((b[1] - a[1]) / l) * t];
    put([[a[0] - ux * 0.6 + uy, a[1] - uy * 0.6 - ux], [b[0] + ux * 0.6 + uy, b[1] + uy * 0.6 - ux], [b[0] + ux * 0.6 - uy, b[1] + uy * 0.6 + ux], [a[0] - ux * 0.6 - uy, a[1] - uy * 0.6 + ux]]);
  } });
  // the railway's round emblem after them: an open ring over the rail's section
  const n = 14, at = (r: number, i: number): Pt => { const a = -0.62 + (i / n) * (Math.PI + 1.24); return [c + r * Math.cos(a), y + 0.19 + r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) put([at(0.165, i), at(0.125, i), at(0.125, i + 1), at(0.165, i + 1)]);
  for (const [hw, y0, y1] of [[0.065, 0.17, 0.21], [0.02, 0.05, 0.17], [0.1, 0.01, 0.05]] as Array<[number, number, number]>) put(rect(c - hw, c + hw, y + y0, y + y1));
}

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, length: number, bogies: readonly number[]): void {
  m.scope("doors", () => {
    for (const [a, b, w] of end ? END_DOORS : MID_DOORS) {
      // the drip rail over it, the lock and the handles by its rear edge
      paint(m, X, s, "seam", rect(a - 0.09, b + 0.09, 3.272, 3.288), 0.012);
      const h = w > 0 ? b - 0.05 : a + 0.05;
      for (const [y0, y1] of [[2.3, 2.38], [1.74, 1.8], [1.5, 1.57]] as Pt[]) paint(m, X, s, "slot", rect(h - 0.012, h + 0.012, y0, y1), 0.012);
      const k = w > 0 ? b + 0.25 : a - 0.25;
      frame(m, X, s, "seam", [k - 0.07, k + 0.07, 1.65, 1.79], 0.02, 0.006, -0.006, 0.006);
      paint(m, X, s, "slot", rect(k - 0.015, k + 0.015, 1.705, 1.735), 0.006);
    }
  });
  m.scope("displays", () => {
    const at = end ? 9.91 - JOIN : 3.55;
    paint(m, X, s, "display", rect(at, at + 0.13, 3.03, 3.16), 0.005);
    paint(m, X, s, "display", rect(at + 0.25, at + 0.84, 3.03, 3.18), 0.005);
    if (!end) paint(m, X, s, "display", rect(21.0, 21.13, 3.03, 3.16), 0.005);
  });
  m.scope("skirt marks", () => skirtMarks(m, X, s, end, length, bogies));
  // the jacking points: dark squares over the skirt
  for (const d of end ? [0.36, bogies[0]! - 2.4, bogies[0]! + 2.4] : [bogies[0]! - 2.4, bogies[0]! + 2.4, bogies[1]! - 2.4, bogies[1]! + 2.4]) paint(m, X, s, "slot", rect(d, d + 0.17, 0.93, 1.04), 0.005);
  if (end) m.scope("side lettering", () => hexie(m, X, s, 13.35 - JOIN, 2.88));
}

// ---------------------------------------------------------------------------
// roof

/** The two grey lines along the roof, closing in a point behind the cab, and the small aerials between them. */
function roof(m: MeshBuilder, X: At, end: boolean, length: number, gear: boolean): void {
  // paint over the roof's own facets: z out from the middle
  const crown = (z: number): number => { for (let i = 0; i + 1 < UP.length; i++) { const [p, q] = [UP[i]!, UP[i + 1]!]; if (z >= q[1] * K - 1e-9) return p[0] + ((p[1] * K - z) / (p[1] * K - q[1] * K)) * (q[0] - p[0]); } return BODY.C; };
  const top = (mat: string, s: number, p: ReadonlyArray<Pt>): void => { const v = p.map(([d, z]): Vec3 => [X(d), crown(z) + 0.006, s * z]); m.facets(mat, [v[0]!, v[1]!, v[2]!, v[0]!, v[2]!, v[3]!], [0, 1, 0]); };
  // a line cut where the roof's facets meet
  const folds = UP.map((p) => p[1] * K);
  m.scope("roof lines", () => {
    const [z0, z1] = [folds[folds.length - 3]!, folds[folds.length - 3]! + 0.19], a = end ? 1.5 : 0.02;
    for (const s of [1, -1]) {
      top("roofLine", s, [[a, z0], [length - 0.02, z0], [length - 0.02, z1], [a - 0.12, z1]]);
      if (end) {
        const zm = folds[folds.length - 2]!, run = 1.1, dm = a - (run * (z0 - zm)) / z0;
        top("roofLine", s, [[a, z0], [a - 0.12, z1], [a - 0.12 - 0.05, z1 - 0.02], [a - 0.05, z0 - 0.02]]);
        top("roofLine", s, [[dm - 0.13, zm], [dm, zm], [a, z0], [a - 0.13, z0]]);
        top("roofLine", s, [[a - run - 0.13, 0], [a - run, 0], [dm, zm], [dm - 0.13, zm]]);
      }
    }
  });
  m.scope("aerials", () => {
    const n = end ? 5 : 6;
    for (let k = 0; k < n; k++) { const d = end ? 2.6 + 2.85 * k : 2.3 + (k * (length - 4.6)) / (n - 1); if (!gear || d < 15.5) m.loft("damper", ngon(6, 0.1, 0, X(d), 0), BODY.C - 0.02, ngon(6, 0.03, 0, X(d), 0), BODY.C + 0.1, true); }
  });
}

/** The pantograph's gear on its car (x its middle, its knee toward the joint): the pale equipment base, the red insulators, the cable down to the joint and the white dome ahead of it. */
export function pantographGear(m: MeshBuilder, x: number, C: number, dome = true): void {
  const post = (px: number, z: number, y0: number, h: number): void => {
    m.rod("insulator", [px, y0, z], [px, y0 + h, z], 0.045, 6);
    const n = Math.max(2, Math.round(h / 0.09));
    for (let k = 0; k < n; k++) m.rod("insulator", [px, y0 + 0.025 + (k * h) / n, z], [px, y0 + 0.06 + (k * h) / n, z], 0.09, 8);
  };
  m.loft("white", [[x - 1.75, 0.6], [x + 1.55, 0.6], [x + 1.55, -0.6], [x - 1.75, -0.6]], C - 0.08, [[x - 1.5, 0.52], [x + 1.35, 0.52], [x + 1.35, -0.52], [x - 1.5, -0.52]], C + 0.12, true);
  block(m, "bogieFrame", x + 1.0, x + 1.3, C + 0.1, C + 0.32, -0.42, -0.08);
  for (const z of [-0.3, 0.3]) post(x - 1.15, z, C + 0.1, 0.36);
  m.rod("busbar", [x - 0.5, C + 0.36, 0.3], [x - 1.15, C + 0.48, 0.3], 0.02, 6);
  m.rod("busbar", [x - 1.15, C + 0.48, -0.3], [x - 1.15, C + 0.48, 0.3], 0.02, 6);
  m.rod("busbar", [x - 1.15, C + 0.48, 0.3], [x - 1.9, C + 0.1, 0.15], 0.02, 6);
  // the handrail along the gear, the breaker's case and the dome ahead
  m.rod("busbar", [x + 1.4, C + 0.16, 0.72], [x + 3.2, C + 0.16, 0.72], 0.014, 5);
  for (const dx of [1.4, 2.3, 3.2]) m.rod("busbar", [x + dx, C - 0.12, 0.72], [x + dx, C + 0.16, 0.72], 0.014, 5);
  block(m, "bogieFrame", x + 1.75, x + 2.6, C - 0.06, C + 0.2, -0.45, 0.35);
  if (!dome) return;
  m.loft("white", ngon(12, 0.3, 0, x + 4.6, 0), C - 0.05, ngon(12, 0.2, 0, x + 4.6, 0), C + 0.26, false);
  m.loft("white", ngon(12, 0.2, 0, x + 4.6, 0), C + 0.26, ngon(12, 0.07, 0, x + 4.6, 0), C + 0.36, true);
}

/** The end walls and what stands in the gaps between the cars; `boxes` the damper boxes at the sides. */
export function joints(m: MeshBuilder, X: At, car: { end: boolean; length: number }, boxes = true): void {
  // the joint's lower half under the bellows: a dark gangway floor with a damper box at each side
  m.scope("joints", () => {
    for (const [d, w] of (car.end ? [[car.length, 1]] : [[0, -1], [car.length, 1]]) as Pt[]) {
      const [a, b] = [X(d), X(d + w * 0.245)], [x0, x1] = [Math.min(a, b), Math.max(a, b)];
      block(m, "under", x0, x1, 0.42, 0.86, -1.1, 1.1);
      if (boxes) for (const s of [1, -1]) block(m, "slot", x0, x1, 0.7, 0.95, ...side(s, 1.28, 1.52));
      // the end wall's sliding door with its pane, inside the gangway's frame
      const [y0, y1] = [X(d + w * 0.002), X(d + w * 0.03)], [z0, z1] = [X(d + w * 0.031), X(d + w * 0.036)];
      block(m, "doorEdge", Math.min(y0, y1), Math.max(y0, y1), 1.27, 3.2, -0.5, 0.5);
      block(m, "display", Math.min(z0, z1), Math.max(z0, z1), 2.1, 2.95, -0.3, 0.3);
    }
  });
}

/** Everything a body carries besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const bogies = [...car.trucks].filter((d) => !car.end || d > 0).sort((a, b) => a - b);
  skirts(m, X, car.length, bogies, car.end);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length, bogies));
  m.scope("roof", () => roof(m, X, car.end, car.length, !car.end));
  joints(m, X, car);
}

// ---------------------------------------------------------------------------
// the bogie in the skirts' opening: a welded outside frame, its side beams dropped between the axles, coil
// springs over trailing-arm axle boxes, air springs under the floor, yaw dampers, 0.86 m wheels 2.5 m apart

export const BOGIE = { half: 1.25, r: 0.43 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "wheel", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.86));
      extrude(m, "brakeDisc", "z", ngon(10, 0.32, 0, x, ay), side(s, 0.2, 0.28));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: top and bottom lines, down between the axles
      const top: Pt[] = [[0, 0.62], [0.52, 0.64], [0.86, 0.82], [half + 0.3, 0.82], [half + 0.38, 0.76]];
      const low: Pt[] = [[0, 0.35], [0.58, 0.37], [0.9, 0.62], [half + 0.3, 0.66], [half + 0.38, 0.65]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): Pt => [xc + e * x, y]);
        const [t, l] = [at(top), at(low)], x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.08)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.08));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.2, Math.PI / 8, x, ay), side(s, 0.88, 1.18));
          extrude(m, "bogieFrame", "z", ngon(8, 0.135, Math.PI / 8, x, ay), side(s, 1.18, 1.28));
          extrude(m, "steel", "z", ngon(8, 0.08, 0, x, ay), side(s, 1.28, 1.31));
          const arm: Ring = [[x - e * 0.05, ay - 0.13], [x - e * 0.05, ay + 0.13], [xc + e * 0.68, 0.58], [xc + e * 0.68, 0.41]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.93, 1.04));
        });
        m.scope("primary suspension", () => {
          m.prism("spring", ngon(8, 0.12, Math.PI / 8, x, s * 0.99), 0.62, 0.72);
          m.rod("damper", [x + e * 0.24, 0.4, s * 1.24], [x + e * 0.24, 0.76, s * 1.24], 0.045, 8);
          block(m, "bogieFrame", x + e * 0.24 - 0.06, x + e * 0.24 + 0.06, 0.7, 0.81, ...side(s, 1.06, 1.3));
        });
        // the brake's caliper inside the wheel's rim
        const cx = x - e * 0.57;
        block(m, "spring", cx - 0.06, cx + 0.06, 0.4, 0.62, ...side(s, 0.68, 0.88));
      }
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.66, 0.68, s * 1.3], [xc + 0.06, 0.68, s * 1.3], 0.075, 10);
        m.rod("steel", [xc + 0.06, 0.68, s * 1.3], [xc + 0.66, 0.68, s * 1.3], 0.04, 6);
        for (const dx of [-0.68, 0.68]) block(m, "bogieFrame", xc + dx - 0.055, xc + dx + 0.055, 0.44, 0.78, ...side(s, 1.06, 1.36));
      });
      // the sand and lubrication pipework's box low on the beam
      block(m, "axleBox", xc - 0.24, xc + 0.24, 0.36, 0.56, ...side(s, 1.07, 1.24));
    }
    for (const dx of [-0.34, 0.34]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, 0.4, 0.62, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.prism("spring", ngon(12, 0.28, 0, xc, s * 0.84), 0.6, 0.7);
      m.cap("spring", ngon(12, 0.28, 0, xc, s * 0.84), 0.6, false);
      m.loft("rubberSpring", ngon(12, 0.28, 0, xc, s * 0.84), 0.7, ngon(12, 0.32, 0, xc, s * 0.84), 0.8, false);
      m.prism("spring", ngon(12, 0.32, 0, xc, s * 0.84), 0.8, BODY.B - 0.012);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.24, 0, xc + e * (half - 0.5), 0.51);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.27, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
