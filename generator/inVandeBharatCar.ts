// The Vande Bharat's cars behind the nose (inVandeBharatNose.ts): the paint fields of both
// liveries, the crew door, the doors' lower halves, badges and displays, the roof's air
// conditioners, the underslung equipment and the bogies, measured with the same fitted cameras
// (docs/models/india-trains.md). Body d runs from the coach body's front end: the end car's
// stands 3.5 m behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { BODY, JOIN, type VbLivery } from "./inVandeBharatNose.ts";

type At = (d: number) => number;

/** The side's half width by height, hem to shoulder and over the roof's first facets. */
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q]; };
const SIDE: readonly Pt[] = [[BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], arcAt(1), arcAt(2), arcAt(3), arcAt(4)];

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  const [a, b] = [facing(Math.max(0, i - 1)), facing(Math.min(SIDE.length - 2, i))], k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.003): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!];
    let p: Pt[] = [...poly];
    for (const [lim, up] of [[y0, 1], [y1, -1]] as const) {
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
    if (pts.length) m.facets(mat, pts, [0, ny, s * nz]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const zAt = (y: number): number => edgeAt(SIDE, y);
/** Loose painted triangles [d, y]. */
function decal(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map(([d, y]): Vec3 => [X(d), y, s * (zAt(y) + proud)]), [0, 0, s]);
}

// ---------------------------------------------------------------------------
// layout

/** The passenger doors (body d), the panes, the dark band round them, the lower doors' hem. */
export const END_DOORS: readonly Pt[] = [[4.08, 5.0], [17.85, 18.75]];
export const MID_DOORS: readonly Pt[] = [[0.357, 1.277], [21.223, 22.143]];
export const END_BAND: Pt = [5.68, 17.42];
export const MID_BAND: Pt = [1.95, 20.55];
export const BAND_Y: Pt = [2.05, 2.97];
/** The crew door's leaf and its frame. */
const CREW: Pt = [0.1, 0.7];
const CREW_Y: Pt = [1.34, 3.12];

/** Panes filling a band, `pitch` apart, a dark pillar between two. */
export function bandPanes([d0, d1]: Pt, pitch: number): Array<readonly [number, number]> {
  const [a, e] = [d0 + 0.06, d1 - 0.06], n = Math.round((e - a) / pitch), w = (e - a) / n;
  return Array.from({ length: n }, (_, i) => [a + i * w + 0.12, a + (i + 1) * w - 0.12] as const);
}

// ---------------------------------------------------------------------------
// paint on the sides

/** The white-and-blue cars: the dark window band, the blue line under it with its gap for the railway's name. */
function whiteBlueSide(m: MeshBuilder, X: At, s: number, end: boolean): void {
  const [b0, b1] = end ? END_BAND : MID_BAND;
  paint(m, X, s, "bandBlack", rect(b0, b1, BAND_Y[0], BAND_Y[1]));
  const y: Pt = [1.61, 1.71];
  const runs: Pt[] = end ? [[0, CREW[0] - 0.04], [CREW[1] + 0.04, 4.0], [5.08, 6.7], [8.2, 13.9], [15.0, 17.77]] : [[1.35, 6.0], [7.5, 13.2], [14.3, 21.15]];
  for (const [a, e] of runs) paint(m, X, s, "blue", rect(a, e, y[0], y[1]));
}

/** The saffron cars: near black with taupe slants, the orange stripe between two slanted ends, the taupe strip over the windows with its four slashes. */
function saffronSide(m: MeshBuilder, X: At, s: number, end: boolean): void {
  const [lo, hi, foot] = [1.67, 2.0, BODY.B];
  // a slanted end's d at height y: `at` at 2 m, falling back or forward by 0.86 m a metre
  const slant = (at: number, dir: number, y: number): number => at + dir * (2.0 - y) * 0.88;
  if (end) {
    const back = (y: number): number => 5.7 - JOIN + (y - 2.04) * 1.15, fore = (y: number): number => 4.42 - JOIN + (y - 2.02) * 0.975;
    paint(m, X, s, "taupe", [[0, BODY.A], [back(BODY.A), BODY.A], [back(lo), lo], [0, lo]]);
    paint(m, X, s, "orange", [[0, lo], [back(lo), lo], [back(2.02), 2.02], [0, 2.02]]);
    paint(m, X, s, "taupe", [[fore(2.02), 2.02], [back(2.02), 2.02], [back(3.27), 3.27], [fore(3.27), 3.27]]);
  }
  const [a, e] = end ? [10.35 - JOIN, 19.25 - JOIN] : [3.0, 19.5];
  const [p, q] = [(y: number) => slant(a, -1, y), (y: number) => slant(e, -1, y)];
  paint(m, X, s, "orange", [[p(lo), lo], [q(lo), lo], [q(hi), hi], [p(hi), hi]]);
  paint(m, X, s, "taupe", [[p(foot), foot + 0.004], [q(foot), foot + 0.004], [q(lo), lo], [p(lo), lo]]);
  // over the windows: the lone slant, the display, four slashes and the long strip
  const [y0, y1] = [2.975, 3.268], lean = (at: number, y: number): number => at + (y - y0) * 1.05;
  const bar = (mat: string, d0: number, d1: number, c1 = true): void => paint(m, X, s, mat, [[lean(d0, y0), y0], [lean(d1, y0), y0], [c1 ? lean(d1, y1) : d1, y1], [lean(d0, y1), y1]]);
  const o = end ? 11.4 - JOIN : 4.0;
  bar("taupe", o, o + 0.62);
  for (let k = 0; k < 4; k++) bar("orange", o + 2.24 + 0.32 * k, o + 2.44 + 0.32 * k);
  bar("taupe", o + 3.52, end ? 20.3 - JOIN : 19.9);
}

/** The lion of the "Make in India" badge, walking toward +u, in a unit square: head, mane, body and legs as convex pieces. */
const LION: ReadonlyArray<readonly Pt[]> = [
  [[0.18, 0.42], [0.72, 0.4], [0.74, 0.7], [0.2, 0.66]], [[0.62, 0.36], [0.84, 0.44], [0.88, 0.78], [0.66, 0.8]], [[0.78, 0.6], [1.0, 0.6], [0.98, 0.76], [0.84, 0.84]],
  [[0.18, 0.46], [0.32, 0.44], [0.24, 0.1], [0.12, 0.1]], [[0.3, 0.44], [0.42, 0.44], [0.4, 0.1], [0.3, 0.1]], [[0.54, 0.42], [0.66, 0.42], [0.58, 0.1], [0.48, 0.1]], [[0.68, 0.42], [0.8, 0.44], [0.8, 0.1], [0.7, 0.1]],
  [[0.2, 0.64], [0.2, 0.56], [0.02, 0.5], [0.0, 0.6]], [[0.0, 0.6], [0.05, 0.6], [0.05, 0.28], [0.0, 0.28]],
];

/** What the end car carries behind its nose: the crew door between its handrails, the lamp and the flag ahead of it, the lion badge, the lone window. */
function crewEnd(m: MeshBuilder, X: At, s: number, livery: VbLivery): void {
  const e = Math.sign(X(0) - X(1)), white = livery === "whiteBlue";
  const [a, b] = CREW, [y0, y1] = CREW_Y;
  m.scope("crew door", () => {
    // the frame round the leaf, the leaf in the side's own paint, its two-light window under a louvre
    const f = 0.045;
    for (const r of [rect(a - f, a, y0, y1 + f), rect(b, b + f, y0, y1 + f), rect(a, b, y1, y1 + f), rect(a, b, y0 - 0.0, y0 + 0.03)]) paint(m, X, s, "crewFrame", r, 0.012);
    paint(m, X, s, "crewSash", rect(a + 0.09, b - 0.09, 1.98, 3.04), 0.008);
    for (let k = 0; k < 3; k++) paint(m, X, s, "slot", rect(a + 0.13, b - 0.13, 2.905 + 0.04 * k, 2.925 + 0.04 * k), 0.011);
    for (const [g0, g1] of [[2.02, 2.42], [2.46, 2.87]] as const) paint(m, X, s, "glass", rect(a + 0.13, b - 0.13, g0, g1), 0.012);
    for (const [q0, q1] of [[1.66, 1.75], [1.8, 1.86]] as const) paint(m, X, s, "slot", rect(a + 0.05, a + 0.12, q0, q1), 0.009);
    for (const d of [a - 0.19, b + 0.19]) {
      paint(m, X, s, "recess", rect(d - 0.04, d + 0.04, 1.38, 2.6), 0.005);
      m.rod("rail", [X(d), 1.44, s * (zAt(1.5) + 0.012)], [X(d), 2.52, s * (zAt(2.5) + 0.012)], 0.012, 4);
    }
  });
  m.scope("marks", () => {
    // the cab's side lamp, the flag, the door camera
    paint(m, X, s, "slot", rect(-0.2, -0.03, 3.17, 3.25), 0.012);
    paint(m, X, s, "flagOrange", rect(-0.2, 0.0, 3.09, 3.13), 0.006);
    paint(m, X, s, "flagWhite", rect(-0.2, 0.0, 3.05, 3.09), 0.006);
    paint(m, X, s, "flagGreen", rect(-0.2, 0.0, 3.01, 3.05), 0.006);
  });
  m.scope("lion badge", () => {
    const [dc, yc] = [(white ? 5.17 : 5.6) - JOIN, white ? 2.5 : 2.53];
    // a quatrefoil plate: outline by its lobes
    const ring = (r: number): Pt[] => Array.from({ length: 24 }, (_, i): Pt => { const t = (i / 24) * 2 * Math.PI, k = r * (1 + 0.13 * Math.cos(4 * t)); return [dc + k * Math.cos(t) * 1.03, yc + k * Math.sin(t) * 0.86]; });
    const fan = (r: readonly Pt[]): Pt[] => r.flatMap((p, i) => [[dc, yc] as Pt, p, r[(i + 1) % r.length]!]);
    if (white) decal(m, X, s, "badgeInk", fan(ring(0.455)), 0.0045);
    decal(m, X, s, "badge", fan(ring(white ? 0.435 : 0.455)), 0.0065);
    // on each side it walks toward the reader's right
    const run = s * e > 0 ? -1 : 1;
    decal(m, X, s, "badgeInk", LION.flatMap((p) => p.slice(1, -1).flatMap((q, i) => [p[0]!, q, p[i + 2]!])).map(([u, v]): Pt => [dc + run * (u - 0.5) * 0.66, yc - 0.17 + v * 0.42]), 0.009);
    decal(m, X, s, "badgeInk", rect2(dc - 0.22, dc + 0.22, yc - 0.225, yc - 0.205), 0.009);
  });
  if (white) m.scope("lone window", () => {
    paint(m, X, s, "bandBlack", rect(5.82 - JOIN, 6.48 - JOIN, BAND_Y[0], BAND_Y[1]), 0.004);
    paint(m, X, s, "glass", rect(5.87 - JOIN, 6.43 - JOIN, BAND_Y[0] + 0.05, BAND_Y[1] - 0.05), 0.009);
  });
}
const rect2 = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];

/** Marks every car carries: the destination display by the number, the round railway emblem and the railway's name. */
function carMarks(m: MeshBuilder, X: At, s: number, end: boolean, livery: VbLivery): void {
  const white = livery === "whiteBlue", dir = -Math.sign(X(0) - X(1)) * s;
  const at = end ? (white ? 12.4 : 12.35) - JOIN : white ? 9.9 : 4.95;
  m.scope("display", () => {
    paint(m, X, s, "slot", rect(at, at + 1.1, 3.03, 3.23), 0.006);
    paint(m, X, s, "display", rect(at + 0.05, at + 1.05, 3.055, 3.205), 0.009);
  });
  m.scope("railway", () => {
    const dc = (end ? 7.45 : 6.75) + (white ? 0 : 3.2), text = strokeText("INDIAN RAILWAYS", 0, 0, 0.085, 0.06, 0.02, false, 0.013), w = Math.max(...text.map((p) => p[0]));
    decal(m, X, s, white ? "lettering" : "slot", text.map(([u, v]): Pt => [dc + dir * (u - w / 2), (white ? 1.618 : 1.8) + v]), 0.008);
    const [ec, ey] = [(end ? 8.43 : 7.75) + (white ? 0 : 3.2), white ? 1.9 : 1.83];
    const disc = (r: number, n: number): Pt[] => { const p = Array.from({ length: n }, (_, i): Pt => [ec + r * Math.cos((i / n) * 2 * Math.PI), ey + r * Math.sin((i / n) * 2 * Math.PI)]); return p.flatMap((a, i) => [[ec, ey] as Pt, a, p[(i + 1) % n]!]); };
    decal(m, X, s, "emblemRed", disc(0.12, 12), 0.006);
    decal(m, X, s, "emblemGold", disc(0.075, 10), 0.009);
  });
}

/** The doors' lower halves on the tucked side down to the hem, and the joint line over every door. */
function doorFeet(m: MeshBuilder, X: At, s: number, doors: readonly Pt[], livery: VbLivery): void {
  const mat = livery === "whiteBlue" ? "blue" : "orange";
  for (const [a, b] of doors) {
    paint(m, X, s, mat, rect(a + 0.02, b - 0.02, BODY.B + 0.004, 1.4), 0.012);
    paint(m, X, s, "slot", rect(a - 0.02, b + 0.02, BODY.B + 0.002, BODY.A + 0.02), 0.006);
  }
}

// ---------------------------------------------------------------------------
// roof

/** An air conditioner on the roof from d0 to d1: sloped ends and sides, louvred, on its plinth. */
function acUnit(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const [x0, x1] = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const r = (i: number, hw: number): Ring => [[x0 + i, hw], [x1 - i, hw], [x1 - i, -hw], [x0 + i, -hw]];
  m.loft("acFrame", r(0, 1.12), 3.7, r(0.06, 1.1), 3.87);
  m.loft("acUnit", r(0.1, 1.06), 3.865, r(0.5, 0.74), 4.17, true);
  // louvres down both slopes, ribs across the top
  const n = 5, w = (x1 - x0 - 1.2) / n;
  for (const s of [1, -1]) {
    const at = (x: number, t: number): Vec3 => [x, 3.87 + 0.3 * t + 0.008, s * (1.06 - 0.32 * t + 0.009)];
    for (let i = 0; i < n; i++) {
      const [a, b] = [x0 + 0.6 + i * w + 0.05, x0 + 0.6 + (i + 1) * w - 0.05];
      m.facets("acGrille", [at(a, 0.12), at(b, 0.12), at(b, 0.88), at(a, 0.12), at(b, 0.88), at(a, 0.88)], [0, 1, s]);
      for (const t of [0.35, 0.62]) m.rod("acUnit", at(a, t), at(b, t), 0.014, 4, false);
    }
  }
  for (let i = 0; i <= n; i++) { const x = x0 + 0.6 + i * w; block(m, "acFrame", x - 0.025, x + 0.025, 4.15, 4.19, -0.7, 0.7); }
}
/** A mushroom ventilator beside the crown. */
function ventilator(m: MeshBuilder, x: number, z: number): void {
  const r = (q: number): Ring => ngon(8, q, Math.PI / 8, x, z);
  m.loft("horn", r(0.09), 3.65, r(0.09), 3.99, false);
  m.loft("horn", r(0.13), 3.985, r(0.185), 4.12, false);
  m.cap("horn", r(0.13), 3.985, false);
  m.loft("horn", r(0.185), 4.12, r(0.15), 4.18, true);
}

/** The pantograph car's roof gear: insulators, the busbar and the breaker beside the arm. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  const post = (px: number, z: number, h: number): void => {
    m.rod("acFrame", [px, C - 0.08, z], [px, C + 0.06, z], 0.09, 8);
    for (let k = 0; k < 3; k++) m.rod("insulator", [px, C + 0.06 + k * 0.07, z], [px, C + 0.1 + k * 0.07, z], 0.075, 8);
    m.rod("insulator", [px, C + 0.05, z], [px, C + h, z], 0.04, 6);
  };
  for (const px of [x + 2.1, x + 3.3, x - 2.1]) post(px, 0.45, 0.28);
  post(x + 2.1, -0.45, 0.28);
  m.rod("pantograph", [x + 3.35, C + 0.29, 0.45], [x + 2.05, C + 0.29, 0.45], 0.022, 6);
  m.rod("pantograph", [x + 2.1, C + 0.29, 0.45], [x + 2.1, C + 0.29, -0.45], 0.022, 6);
  block(m, "acFrame", x + 2.5, x + 3.1, C - 0.1, C + 0.12, -0.75, -0.15);
}

// ---------------------------------------------------------------------------
// under the floor

/** A case from d0 to d1 hung under the floor's pan, its face in panels with their seams and catches. */
function equipment(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, y0: number, panels: number, louvred = false): void {
  const [x0, x1] = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))], [hw, top] = [1.4, 0.99];
  // chamfered below
  const ring: Ring = [[-hw + 0.1, y0], [hw - 0.1, y0], [hw, y0 + 0.1], [hw, top], [-hw, top], [-hw, y0 + 0.1]];
  m.sweep(mat, "x", ring, x0, ring, x1);
  const w = (x1 - x0) / panels;
  for (const s of [1, -1]) for (let i = 0; i < panels; i++) {
    const [a, b] = [x0 + i * w + 0.05, x0 + (i + 1) * w - 0.05];
    const [p, q] = side(s, hw - 0.02, hw + 0.018), zf = s * (hw + 0.023);
    const mark = (u0: number, u1: number, v0: number, v1: number): void => m.facets("slot", [[u0, v0, zf], [u1, v0, zf], [u1, v1, zf], [u0, v0, zf], [u1, v1, zf], [u0, v1, zf]], [0, 0, s]);
    block(m, `${mat}Lid`, a, b, y0 + 0.14, top - 0.05, p, q);
    if (louvred) for (let k = 0; k < 4; k++) mark(a + 0.08, b - 0.08, y0 + 0.2 + k * 0.1, y0 + 0.235 + k * 0.1);
    else for (const x of [a + 0.12, b - 0.12]) mark(x - 0.02, x + 0.02, top - 0.14, top - 0.08);
  }
}
/** A round tank across the car, its ends bossed. */
function tank(m: MeshBuilder, x: number, y: number, r: number): void {
  const [a, b] = [ngon(12, r, 0, x, y), ngon(12, r * 0.72, 0, x, y)];
  for (const s of [1, -1]) {
    extrude(m, "tank", "z", a, side(s, 0.92, 1.3));
    m.sweep("tank", "z", s > 0 ? a : b, s > 0 ? 1.3 : -1.36, s > 0 ? b : a, s > 0 ? 1.36 : -1.3);
    extrude(m, "slot", "z", ngon(6, 0.05, 0, x, y), side(s, 1.35, 1.39));
  }
  for (const dx of [-r * 0.7, r * 0.7]) block(m, "under", x + dx - 0.025, x + dx + 0.025, y, 0.99, -1.2, 1.2);
}
/** Three rungs under a door between two posts. */
function ladder(m: MeshBuilder, X: At, d0: number, d1: number, s: number): void {
  const [x0, x1] = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  for (const x of [x0, x1]) block(m, "under", x - 0.03, x + 0.03, 0.36, BODY.B - 0.004, ...side(s, 1.24, 1.42));
  for (const y of [0.38, 0.6, 0.82]) block(m, "under", x0, x1, y, y + 0.035, ...side(s, 1.2, 1.45));
}

/** The gear between the bogies of an end car (body d) and of an intermediate car, front to rear. */
const GEAR: Record<"end" | "middle", ReadonlyArray<readonly ["case" | "lvCase" | "dark", number, number, number, number, boolean?] | readonly ["tank", number]>> = {
  end: [["tank", 5.48], ["dark", 6.0, 7.05, 0.46, 1], ["dark", 7.25, 7.8, 0.5, 1], ["case", 7.92, 9.28, 0.36, 2, true], ["lvCase", 9.31, 10.95, 0.3, 3], ["tank", 11.4], ["dark", 11.95, 13.3, 0.42, 2]],
  middle: [["dark", 6.05, 7.2, 0.46, 2], ["tank", 7.65], ["lvCase", 8.15, 10.3, 0.3, 4], ["case", 10.35, 12.6, 0.36, 3, true], ["dark", 12.8, 14.0, 0.46, 2], ["tank", 14.5], ["dark", 15.0, 16.3, 0.5, 2]],
};
const CASE_MAT = { case: "caseGrey", lvCase: "casePale", dark: "caseDark" } as const;

function underfloor(m: MeshBuilder, X: At, end: boolean, trucks: readonly number[], length: number): void {
  // the pan the gear hangs from, its long beams carried over the bogies to the headstocks
  const [a, e] = [trucks[0]! + 2.0, trucks[1]! - 2.0];
  const span = (d0: number, d1: number): [number, number] => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  block(m, "under", ...span(a, e), 0.95, BODY.B - 0.006, -1.36, 1.36);
  // the frame, pipes and motors' air ducts in its middle
  block(m, "under", ...span(a + 0.02, e - 0.02), 0.52, 0.94, -0.91, 0.91);
  for (const s of [1, -1]) {
    // a cable duct along the hem over each bogie
    block(m, "under", ...span(end ? 0.02 : 0.2, a - 0.01), 1.0, BODY.B - 0.006, ...side(s, 1.3, 1.44));
    block(m, "under", ...span(e + 0.01, length - 0.2), 1.0, BODY.B - 0.006, ...side(s, 1.3, 1.44));
  }
  for (const g of GEAR[end ? "end" : "middle"]) {
    if (g[0] === "tank") tank(m, X(g[1]), 0.74, 0.23);
    else equipment(m, X, CASE_MAT[g[0]], g[1], g[2], g[3], g[4], g[5] === true);
  }
  for (const s of [1, -1]) {
    for (const [d0, d1] of end ? [END_DOORS[0]!] : []) ladder(m, X, d0 + 0.02, d1 - 0.02, s);
    if (end) ladder(m, X, CREW[0] + 0.32, CREW[1] + 0.06, s);
  }
}

/** Everything the bodies carry besides the kit's own: both sides' paint and marks, the roof's gear and the underfloor. */
export function carFittings(m: MeshBuilder, X: At, livery: VbLivery, car: { end: boolean; length: number; trucks: readonly number[]; pantograph?: boolean }): void {
  const doors = car.end ? END_DOORS : MID_DOORS;
  m.scope("side paint", () => {
    for (const s of [1, -1]) {
      // the band along the roof's edge, over its first facets
      paint(m, X, s, livery === "whiteBlue" ? "blue" : "orange", rect(0.002, car.length - 0.002, BODY.S - 0.015, livery === "whiteBlue" ? 3.55 : 3.68), 0.004);
      if (livery === "whiteBlue") whiteBlueSide(m, X, s, car.end); else saffronSide(m, X, s, car.end);
      doorFeet(m, X, s, doors, livery);
      carMarks(m, X, s, car.end, livery);
      if (car.end) crewEnd(m, X, s, livery);
    }
  });
  m.scope("roof", () => {
    for (const [a, e] of car.end ? [[4.85 - JOIN, 7.6 - JOIN], [15.3, 18.35]] : [[0.75, 3.8], [18.7, 21.75]]) acUnit(m, X, a!, e!);
    if (car.end) for (const [d, z] of [[0.32, 0.72], [0.32, -0.72], [1.05, 0.72], [1.05, -0.72]] as const) ventilator(m, X(d), z);
  });
  m.scope("underfloor", () => underfloor(m, X, car.end, car.trucks, car.length));
}

// ---------------------------------------------------------------------------
// the bogie (the saffron train's photograph at full size): a deep side beam hung low between the
// axles, its arms rising over the axle boxes, a black air spring on its middle, a slanting damper,
// the bracket's V down from the body, disc-braked wheels

export const BOGIE = { half: 1.28, r: 0.476 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.82, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "wheel", "z", ngon(8, r * 0.4, 0, x, ay), side(s, 0.825, 0.86));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: top and bottom lines
      const top: Pt[] = [[0, 0.74], [0.42, 0.76], [0.72, 0.9], [0.95, 0.96], [half + 0.32, 0.93], [half + 0.62, 0.82], [half + 0.72, 0.72]];
      const low: Pt[] = [[0, 0.4], [0.55, 0.42], [0.8, 0.6], [0.95, 0.76], [half + 0.32, 0.78], [half + 0.56, 0.62], [half + 0.72, 0.6]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const [t, l] = [at(top), at(low)];
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.16)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.16));
        const x = xc + e * half;
        // the axle box on its swinging arm back to the beam, its cover, the spring over it
        m.scope("axle box", () => {
          extrude(m, "bogieFrame", "z", ngon(8, 0.2, Math.PI / 8, x, ay), side(s, 0.88, 1.18));
          extrude(m, "spring", "z", ngon(8, 0.115, 0, x, ay), side(s, 1.18, 1.23));
          const arm: Ring = [[x - e * 0.05, ay - 0.13], [x - e * 0.05, ay + 0.13], [xc + e * 0.62, 0.66], [xc + e * 0.62, 0.46]];
          extrude(m, "bogieFrame", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.95, 1.12));
        });
        m.scope("primary suspension", () => { for (const [y0, y1, q] of [[0.63, 0.7, 0.15], [0.7, 0.8, 0.125]] as const) m.prism("rubberSpring", ngon(8, q, Math.PI / 8, x + e * 0.05, s * 1.03), y0, y1); m.cap("rubberSpring", ngon(8, 0.15, Math.PI / 8, x + e * 0.05, s * 1.03), 0.63, false); });
        // the end's damper and its foot
        block(m, "bogieFrame", ...(e > 0 ? [x + 0.34, x + 0.5] : [x - 0.5, x - 0.34]) as [number, number], 0.42, 0.7, ...side(s, 1.0, 1.14));
        // the brake's caliper inside the wheel's rim
        block(m, "spring", ...(e > 0 ? [x - 0.62, x - 0.5] : [x + 0.5, x + 0.62]) as [number, number], 0.42, 0.62, ...side(s, 0.7, 0.9));
      }
      m.scope("damper", () => {
        m.rod("damper", [xc - 0.62, 0.72, s * 1.21], [xc + 0.05, 0.64, s * 1.21], 0.055, 8);
        m.rod("steel", [xc + 0.05, 0.64, s * 1.21], [xc + 0.6, 0.575, s * 1.21], 0.035, 6);
        for (const [x, y] of [[-0.62, 0.72], [0.6, 0.575]] as const) block(m, "bogieFrame", xc + x - 0.06, xc + x + 0.06, y - 0.07, y + 0.07, ...side(s, 1.12, 1.26));
      });
    }
    for (const x of [-0.34, 0.34]) block(m, "bogieFrame", xc + x - 0.12, xc + x + 0.12, 0.5, 0.74, -0.92, 0.92);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.cap("rubberSpring", ngon(10, 0.3, 0, xc, s * 1.06), 0.74, false);
      m.cap("spring", ngon(10, 0.32, 0, xc, s * 1.06), 0.95, false);
      m.prism("rubberSpring", ngon(10, 0.3, 0, xc, s * 1.06), 0.74, 0.85);
      m.loft("rubberSpring", ngon(10, 0.27, 0, xc, s * 1.06), 0.85, ngon(10, 0.31, 0, xc, s * 1.06), 0.95, false);
      m.prism("spring", ngon(10, 0.32, 0, xc, s * 1.06), 0.95, BODY.B - 0.012);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.25, 0, xc + e * (half - 0.52), 0.52);
      m.sweep("bogieFrame", "z", c, -0.55, c, 0.55);
    }
  });
}

/** The brackets' V from the body down to the bogie's dampers, on the body. */
export function bogieBrackets(m: MeshBuilder, X: At, trucks: readonly number[]): void {
  m.scope("bogie brackets", () => {
    for (const d of trucks) for (const s of [1, -1]) {
      const x = X(d), z = s * 1.33;
      for (const dx of [-0.24, 0.24]) m.rod("bracket", [x - 0.72 + dx, BODY.B + 0.02, z], [x - 0.72, 0.74, z], 0.035, 4);
      block(m, "bracket", x - 0.78, x - 0.66, 0.66, 0.78, ...side(s, 1.27, 1.39));
    }
  });
}
