// The original CRH1E's cars behind the nose (cnCrh1eNose.ts): the skirts with a slanting opening over each
// bogie, their brown louvres, the unbroken dark window band of the sleeper, the plug doors in thick dark
// seals, the lettering, the roof's grey deck and low fairing, the pantograph's gear and the bogies.
// Measured with the cameras fitted to the photographs (docs/models/china-units-3.md); body d runs from the
// coach body's front end: the end car's 4.7 m behind its tip, an intermediate car's 0.25 m behind its
// coupling plane. The left side was never photographed: it mirrors the right one.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { BODY, JOIN, SECTION, SKIRT } from "./cnCrh1eNose.ts";

type At = (d: number) => number;

/** The side by height, from the skirt's foot over the belly and the gutter to the crown. */
const SIDE: readonly Pt[] = SECTION;

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  // at the crown the other side's facet meets it
  const last = i === SIDE.length - 1, a = facing(Math.max(0, i - 1)), b: Pt = last ? [a[0], -a[1]] : facing(i), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds; `inward` seen from inside the skirt. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, inward = false): void {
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
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const zAt = (y: number): number => edgeAt(SIDE, y);
/** Loose painted triangles [d, y]. */
function decal(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map(([d, y]): Vec3 => [X(d), y, s * (zAt(y) + proud)]), [0, 0, s]);
}

// ---------------------------------------------------------------------------
// layout (body d)

/** An intermediate car's body: 26.6 m over the couplers less the gaps; the end car's behind the nose. */
export const MID_BODY = 26.6 - 0.5;
export const END_BODY = 28.25 - JOIN - 0.25;
/** The window band, the stripe with its paler lower edge, the doors. */
export const WINDOW_Y: Pt = [2.03, 2.86];
export const STRIPE_LOW: Pt = [1.655, 1.7];
export const DOOR_Y: Pt = [1.29, 3.14];
type Door = readonly [number, number, number];
/** The end car's crew door behind the cab and its passenger door ahead of the joint; an intermediate car's one, likewise at its rear. */
export const END_DOORS: readonly Door[] = [[1.46, 2.22, -1], [END_BODY - 1.47, END_BODY - 0.4, -1]];
export const MID_DOORS: readonly Door[] = [[MID_BODY - 1.47, MID_BODY - 0.4, -1]];
/** A run of panes from a to b with 3 cm joints. */
const panes = (a: number, b: number, n: number): Pt[] => { const w = (b - a + 0.03) / n; return Array.from({ length: n }, (_, i): Pt => [a + i * w, a + (i + 1) * w - 0.03]); };
const END_PANES: readonly Pt[] = [[0.03, 1.38], ...panes(2.3, END_BODY - 1.56, 10)];
const MID_PANES: readonly Pt[] = panes(0.06, MID_BODY - 1.56, 12);
/** The louvres in the skirts [d0, d1]. */
const END_VENTS: readonly Pt[] = [[7.6, 8.2], [10.6, 11.5], [12.3, 14.0]];
const MID_VENTS: readonly Pt[] = [[7.2, 7.9], [11.8, 12.7], [14.6, 16.3]];

/** The skirts' opening over a bogie by its centre, v toward the car's middle: slanting there, upright toward the car's end. */
const [FOOT, TOP] = [SKIRT[2]![0], SKIRT[0]![0]];
const EYE = 0.95;
const OPENING: readonly Pt[] = [[-1.85, FOOT], [-1.85, EYE - 0.07], [-1.78, EYE], [1.62, EYE], [1.82, EYE - 0.1], [2.25, FOOT]];
const BOX: Pt = [-1.95, 2.32];

// ---------------------------------------------------------------------------
// skirts

/** The skirts along a car, their openings over the bogies, the bogies' boxes, the floor between them, the ends. `open` the end car's first metres, under the nose's own opening. */
function skirts(m: MeshBuilder, X: At, length: number, bogies: readonly number[], open: number): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045, z = SKIRT[2]![1], rows = [...SKIRT].reverse();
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
      m.facets("under", [out(p, 0), out(q, 0), out(q, T), out(p, 0), out(q, T), out(p, T)], n(k));
    }
  };
  // which way the car's middle lies from a bogie
  const inward = (c: number): number => (c < length / 2 ? 1 : -1);
  m.scope("skirts", () => {
    for (const s of [1, -1]) {
      let from = open;
      for (const c of bogies) {
        const w = inward(c), line = (w > 0 ? OPENING : [...OPENING].reverse()).map(([v, y]): Pt => [c + w * v, y]);
        const [first, last] = [line[0]!, line[line.length - 1]!], near = line.filter((p) => (p[0] < c)), far = line.filter((p) => p[0] >= c);
        const a = near[near.length - 1]!, b = far[0]!;
        // up to the opening, over it, and on
        paint(m, X, s, "skirtG", rect(from, first[0] - 0.02, FOOT, TOP), 0);
        const left = first[0] - 0.02, right = last[0] + 0.02;
        for (const [mat, proud, back] of [["skirtG", 0, false], ["under", -T, true]] as Array<[string, number, boolean]>) {
          for (let k = 0; k + 1 < near.length; k++) paint(m, X, s, mat, [[left, near[k]![1]], near[k]!, near[k + 1]!, [left, near[k + 1]![1]]], proud, back);
          for (let k = 0; k + 1 < far.length; k++) paint(m, X, s, mat, [far[k + 1]!, [right, far[k + 1]![1]], [right, far[k]![1]], far[k]!], proud, back);
          paint(m, X, s, mat, rect(left, right, EYE, TOP), proud, back);
        }
        edge(s, line, (k) => { const [p, q] = [line[k]!, line[k + 1]!]; return [-e * (q[1] - p[1]) * (1), -(q[0] - p[0]), 0].map((v, i) => (i === 0 ? -v : v)) as Vec3; });
        if (a[1] !== b[1]) throw new Error("CRH1E: the skirt's opening has a level head");
        from = right;
      }
      paint(m, X, s, "skirtG", rect(from, length, FOOT, TOP), 0);
      if (open > 0) {
        // the upright rear edge of the opening the nose begins
        edge(s, [[open, 0.985], [open, FOOT]], () => [e, 0, 0]);
      }
    }
    let from = open;
    if (open > 0) wall(open, 1);
    for (const c of bogies) {
      const w = inward(c), [b0, b1] = w > 0 ? [c + BOX[0], c + BOX[1]] : [c - BOX[1], c - BOX[0]];
      floor(from, b0); wall(b0, -1); wall(b1, 1); from = b1;
    }
    floor(from, length);
    if (open === 0) wall(0.004, 1);
    wall(length - 0.004, -1);
  });
}

/** The skirts' louvres (brown upright slats in a set-back panel), the panels' joints, the seam under the body. */
function skirtMarks(m: MeshBuilder, X: At, s: number, from: number, to: number, length: number, vents: readonly Pt[]): void {
  paint(m, X, s, "seam", rect(0.0, length, TOP + 0.006, TOP + 0.02), 0.003);
  for (const [a, b] of vents) {
    paint(m, X, s, "slot", rect(a, b, 0.52, 0.8), 0.004);
    const n = Math.round((b - a) / 0.145), w = (b - a) / n;
    for (let k = 0; k < n; k++) paint(m, X, s, "louvre", rect(a + (k + 0.28) * w, a + (k + 0.86) * w, 0.535, 0.785), 0.008);
  }
  const n = Math.round((to - from) / 1.9);
  for (let k = 1; k < n; k++) { const d = from + ((to - from) * k) / n; if (vents.every(([a, b]) => d < a - 0.05 || d > b + 0.05)) paint(m, X, s, "seam", rect(d - 0.006, d + 0.006, FOOT + 0.01, TOP), 0.003); }
}

// ---------------------------------------------------------------------------
// the sides' fittings

/** A door's thick dark seal with rounded corners, and the glass in it. */
function doorSeal(m: MeshBuilder, X: At, s: number, [a, b]: Door): void {
  const t = 0.045, r = 0.13, n = 4, [y0, y1] = DOOR_Y;
  // the outline's outer and inner lines from a foot corner round
  const ring = (g: number, q: number): Pt[] => {
    const out: Pt[] = [];
    for (const [cx, cy, a0] of [[b + g - q, y1 + g - q, 0], [a - g + q, y1 + g - q, 90], [a - g + q, y0 - g + q, 180], [b + g - q, y0 - g + q, 270]] as Array<[number, number, number]>)
      for (let i = 0; i <= n; i++) { const w = ((a0 + (90 * i) / n) * Math.PI) / 180; out.push([cx + q * Math.cos(w), cy + q * Math.sin(w)]); }
    return out;
  };
  const [o, i] = [ring(t, r), ring(0, r - t)];
  for (let k = 0; k < o.length; k++) { const j = (k + 1) % o.length; paint(m, X, s, "seal", [o[k]!, o[j]!, i[j]!, i[k]!], 0.012); }
}

/** "Hexie hao" in a line reading from outside, its middle at d, its foot at y. */
function hexie(m: MeshBuilder, X: At, s: number, d: number, y: number): void {
  const run = s * Math.sign(X(0) - X(1)) > 0 ? -1 : 1, h = 0.36, w = 0.46, t = 0.022, tris: Pt[] = [];
  HEXIE.forEach((glyph, i) => { for (const line of glyph) for (let k = 0; k + 1 < line.length; k++) {
    const p = (q: Pt): Pt => [(i - 1) * 0.72 + (q[0] - 0.5) * w, y + q[1] * h], [a, b] = [p(line[k]!), p(line[k + 1]!)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [((b[0] - a[0]) / l) * t, ((b[1] - a[1]) / l) * t];
    const q: Pt[] = [[a[0] - ux * 0.6 + uy, a[1] - uy * 0.6 - ux], [b[0] + ux * 0.6 + uy, b[1] + uy * 0.6 - ux], [b[0] + ux * 0.6 - uy, b[1] + uy * 0.6 + ux], [a[0] - ux * 0.6 - uy, a[1] - uy * 0.6 + ux]];
    for (const k2 of [0, 1, 2, 0, 2, 3]) tris.push([d + run * q[k2]![0], q[k2]![1]]);
  } });
  // the railway's round emblem after them: an open ring over the rail's section
  const n = 14, at = (r: number, i: number): Pt => { const a = -0.62 + (i / n) * (Math.PI + 1.24); return [d + run * 1.36 + r * Math.cos(a), y + 0.17 + r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) tris.push(at(0.16, i), at(0.118, i), at(0.118, i + 1), at(0.16, i), at(0.118, i + 1), at(0.16, i + 1));
  for (const [hw, y0, y1] of [[0.065, 0.16, 0.2], [0.02, 0.05, 0.16], [0.1, 0.01, 0.05]] as Array<[number, number, number]>) { const c = d + run * 1.36, q = rect(c - hw, c + hw, y + y0, y + y1); tris.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!); }
  decal(m, X, s, "lettering", tris, 0.005);
}

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, length: number, bogies: readonly number[]): void {
  const doors = end ? END_DOORS : MID_DOORS;
  m.scope("windows", () => { for (const [a, b] of end ? END_PANES : MID_PANES) paint(m, X, s, "glass", rect(a, b, WINDOW_Y[0] + 0.02, WINDOW_Y[1] - 0.02), 0.004); });
  m.scope("door seals", () => { for (const d of doors) doorSeal(m, X, s, d); });
  // the destination display over the passenger door, up under the gutter
  m.scope("display", () => { const [a, b] = doors[doors.length - 1]!; paint(m, X, s, "slot", rect(a, b, 3.22, 3.41), 0.005); paint(m, X, s, "display", rect(a + 0.04, b - 0.04, 3.25, 3.385), 0.009); });
  m.scope("gutter", () => paint(m, X, s, "seam", rect(0, length, BODY.S - 0.012, BODY.S - 0.001), 0.003));
  m.scope("skirt marks", () => skirtMarks(m, X, s, end ? 2.35 : bogies[0]! + 2.4, bogies[bogies.length - 1]! - 2.4, length, end ? END_VENTS : MID_VENTS));
  // the joint between the cab's shell and the coach body
  if (end) m.scope("shell joint", () => paint(m, X, s, "seal", rect(0.002, 0.018, TOP, BODY.C), 0.006));
  if (end) m.scope("side lettering", () => hexie(m, X, s, 10.9, 2.93));
}

// ---------------------------------------------------------------------------
// roof

/** The grey deck down the roof's middle, its cross joints, and the low fairing over the air conditioning. */
function roof(m: MeshBuilder, X: At, end: boolean, length: number, gear: Pt | null): void {
  const edge = SECTION[SECTION.length - 3]![0] - 0.0;
  const [a, b] = end ? [0.4, length - 0.25] : [0.25, length - 0.25];
  m.scope("deck", () => { for (const s of [1, -1]) paint(m, X, s, "deck", rect(a, b, edge, BODY.C), 0.004); });
  m.scope("roof joints", () => {
    const n = end ? 7 : 8;
    for (let k = 1; k < n; k++) { const d = a + ((b - a) * k) / n; if (!gear || d < gear[0] || d > gear[1]) for (const s of [1, -1]) paint(m, X, s, "roofSeam", rect(d - 0.01, d + 0.01, BODY.S + 0.02, BODY.C), 0.008); }
  });
  m.scope("roof fairing", () => {
    const [d0, d1] = end ? [9.3, 12.3] : [length / 2 - 1.2, length / 2 + 1.2], x = X((d0 + d1) / 2), hl = (d1 - d0) / 2;
    const ring = (dl: number, w: number, r: number): Ring => {
      const out: Pt[] = [];
      for (const [cx, cz, a0] of [[hl - dl - r, -(w - r), -90], [hl - dl - r, w - r, 0], [-(hl - dl - r), w - r, 90], [-(hl - dl - r), -(w - r), 180]] as Array<[number, number, number]>)
        for (let j = 0; j <= 3; j++) { const t = ((a0 + 30 * j) * Math.PI) / 180; out.push([x + cx + r * Math.cos(t), cz + r * Math.sin(t)]); }
      return out.reverse();
    };
    m.loft("fairing", ring(0, 0.98, 0.3), BODY.C - 0.1, ring(0.16, 0.84, 0.24), BODY.C + 0.09, true);
    for (const dx of [-0.6, 0.6]) m.prism("slot", [[x + dx - 0.36, -0.5], [x + dx - 0.36, 0.5], [x + dx + 0.36, 0.5], [x + dx + 0.36, -0.5]], BODY.C + 0.088, BODY.C + 0.097);
  });
}

/** The pantograph's gear: pale insulators under the busbar, the arrester and the breaker's box behind the arm. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  const post = (px: number, z: number, h: number): void => {
    m.rod("bogieFrame", [px, C - 0.08, z], [px, C + 0.05, z], 0.08, 8);
    m.rod("insulator", [px, C + 0.04, z], [px, C + h, z], 0.045, 6);
    for (let k = 0; k < 3; k++) m.rod("insulator", [px, C + 0.07 + k * 0.08, z], [px, C + 0.1 + k * 0.08, z], 0.08, 8);
  };
  for (const px of [x - 2.0, x - 3.6, x - 5.2]) post(px, 0.4, 0.34);
  m.rod("busbar", [x - 1.2, C + 0.36, 0.4], [x - 5.25, C + 0.36, 0.4], 0.022, 6);
  post(x - 2.6, -0.4, 0.42);
  block(m, "bogieFrame", x - 4.3, x - 3.5, C - 0.08, C + 0.17, -0.72, -0.1);
}

/** Everything a body carries besides the kit's own; `gear` the roof's length under a pantograph. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const bogies = [...car.trucks].filter((d) => !car.end || d > 5).sort((a, b) => a - b);
  skirts(m, X, car.length, bogies, car.end ? 2.3 : 0);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length, bogies));
  m.scope("roof", () => roof(m, X, car.end, car.length, car.end ? null : [0.5, 9]));
  // the joint's lower half under the bellows: a dark gangway floor with a damper box at each side
  m.scope("joints", () => {
    for (const [d, w] of (car.end ? [[car.length, 1]] : [[0, -1], [car.length, 1]]) as Pt[]) {
      const [a, b] = [X(d), X(d + w * 0.245)], [x0, x1] = [Math.min(a, b), Math.max(a, b)];
      block(m, "under", x0, x1, 0.46, 0.9, -1.1, 1.1);
      for (const s of [1, -1]) block(m, "slot", x0, x1, 0.62, 0.86, ...side(s, 1.25, 1.5));
      // the end wall's sliding door with its pane, inside the gangway's frame
      const [y0, y1] = [X(d + w * 0.002), X(d + w * 0.03)], [z0, z1] = [X(d + w * 0.031), X(d + w * 0.036)];
      block(m, "deck", Math.min(y0, y1), Math.max(y0, y1), 1.27, 3.2, -0.5, 0.5);
      block(m, "band", Math.min(z0, z1), Math.max(z0, z1), 2.1, 2.95, -0.3, 0.3);
    }
  });
}

// ---------------------------------------------------------------------------
// the bogie in the skirts' opening: a welded outside frame, its side beams dropped between the axles, coil
// springs over trailing-arm axle boxes, air springs under the floor, yaw dampers, 0.915 m wheels 2.7 m apart

export const BOGIE = { half: 1.35, r: 0.4575 } as const;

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
      const top: Pt[] = [[0, 0.62], [0.52, 0.64], [0.9, 0.88], [half + 0.3, 0.88], [half + 0.4, 0.81]];
      const low: Pt[] = [[0, 0.35], [0.58, 0.37], [0.95, 0.66], [half + 0.3, 0.7], [half + 0.4, 0.68]];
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
          m.rod("damper", [x + e * 0.24, 0.4, s * 1.24], [x + e * 0.24, 0.8, s * 1.24], 0.045, 8);
          block(m, "bogieFrame", x + e * 0.24 - 0.06, x + e * 0.24 + 0.06, 0.74, 0.86, ...side(s, 1.06, 1.3));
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
      m.prism("spring", ngon(12, 0.28, 0, xc, s * 0.84), 0.61, 0.7);
      m.loft("rubberSpring", ngon(12, 0.28, 0, xc, s * 0.84), 0.7, ngon(12, 0.32, 0, xc, s * 0.84), 0.86, false);
      m.prism("spring", ngon(12, 0.32, 0, xc, s * 0.84), 0.86, BODY.B - 0.012);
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
