// The E259's cars behind the nose (jrE259Nose.ts): the red roof's edge, the black panel over the
// panes, marks and lettering, the door sills, the roof's fittings, the underfloor equipment of the
// four kinds of car and the DT77 bogie, from the same photographs (assets/jr-e259/SOURCES.md).
// End cars are measured by d behind the tip, intermediate cars by d behind their front end wall.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { BODY, HALF, JOIN, noseHalf, shoulderOf, type E259Livery } from "./jrE259Nose.ts";

type At = (d: number) => number;
/** The four kinds of car: the Green car Kuro E259, the driving trailer Kuha E258 at the other end, the pantograph car Moha E259 and its partner Moha E258. */
export type E259Car = "kuro" | "kuha" | "moha259" | "moha258";

// ---------------------------------------------------------------------------
// layout

interface CarSpec {
  /** Passenger doors and the panes of the window band, the small window apart; the black panel over them. */
  doors: ReadonlyArray<Pt>;
  panes: ReadonlyArray<Pt>;
  lone?: Pt;
  band: Pt;
  /** The number's katakana, its figures and its place. */
  kana: string;
  number: string;
  numberAt: number;
  /** Cases under the floor: from, to, foot, panels across, dressing. */
  cases: ReadonlyArray<readonly [number, number, number, number, "panel" | "grille" | "pale" | "frame"]>;
  tanks: ReadonlyArray<number>;
  /** The yellow stopcock's cover; the roof's aerial housing, red ventilators and grey masts. */
  cock: number;
  aerial: Pt;
  vents: readonly number[];
  masts: readonly number[];
}
/** Panes between the joints of a band. */
const panesOf = (joints: readonly number[]): Pt[] => joints.slice(1).map((d, i): Pt => [joints[i]!, d]);

export const CARS: Record<E259Car, CarSpec> = {
  kuro: {
    doors: [[3.27, 4.19]], panes: panesOf([6.79, 9.0, 11.0, 12.9, 14.74]), lone: [16.12, 17.05], band: [6.79, 14.74], kana: "KURO", number: "E259-1", numberAt: 11.06,
    cases: [[6.1, 7.41, 0.2, 2, "panel"], [7.66, 7.98, 0.34, 1, "panel"], [9.04, 9.6, 0.21, 1, "panel"], [11.66, 13.14, 0.23, 2, "panel"], [13.64, 14.28, 0.24, 1, "panel"], [14.32, 15.1, 0.23, 1, "grille"]],
    tanks: [8.68], cock: 5.6, aerial: [18.1, 18.9], vents: [6.3, 15.86], masts: [8.47, 11.48],
  },
  kuha: {
    doors: [[3.27, 4.19], [17.98, 18.9]], panes: panesOf([6.16, 8.1, 10.2, 12.3, 14.2, 16.2]), band: [6.16, 16.2], kana: "KUHA", number: "E258-1", numberAt: 10.9,
    cases: [[6.4, 9.85, 0.24, 6, "panel"], [9.9, 10.75, 0.27, 1, "grille"], [10.8, 11.9, 0.27, 1, "pale"], [11.95, 12.75, 0.25, 1, "grille"], [13.4, 14.7, 0.4, 2, "panel"]],
    tanks: [], cock: 6.1, aerial: [18.0, 19.0], vents: [5.41, 8.4, 12.9], masts: [5.41, 8.4],
  },
  moha259: {
    doors: [[0.2, 1.13], [18.85, 19.78]], panes: panesOf([2.95, 4.86, 6.94, 9.02, 11.1, 12.7, 15.2, 17.05]), band: [2.95, 17.05], kana: "MOHA", number: "E259-1", numberAt: 10,
    cases: [[4.75, 5.83, 0.2, 1, "grille"], [5.87, 7.03, 0.13, 3, "panel"], [7.07, 8.06, 0.2, 1, "grille"], [8.12, 10.6, 0.36, 4, "frame"], [10.8, 11.5, 0.26, 1, "pale"], [11.64, 13.24, 0.24, 3, "panel"], [13.63, 14.2, 0.24, 1, "panel"]],
    tanks: [], cock: 14.6, aerial: [11.6, 12.5], vents: [10.38], masts: [],
  },
  moha258: {
    doors: [[0.2, 1.13], [18.85, 19.78]], panes: panesOf([2.95, 4.86, 6.94, 9.02, 11.1, 13.2, 15.2, 17.05]), band: [2.95, 17.05], kana: "MOHA", number: "E258-1", numberAt: 10,
    cases: [[5.35, 6.78, 0.22, 3, "panel"], [6.82, 8.33, 0.2, 2, "grille"], [8.37, 9.66, 0.2, 2, "panel"], [10.0, 11.5, 0.36, 3, "frame"], [12.9, 13.36, 0.34, 1, "panel"], [13.41, 15.1, 0.2, 3, "panel"]],
    tanks: [12.2], cock: 9.85, aerial: [17.2, 18.1], vents: [9.22], masts: [],
  },
};
/** The panes' sill and head and the black panel over them; the doors' sill and head and their windows. */
export const PANE_Y: Pt = [1.847, 2.668];
const PANEL_Y: Pt = [2.66, 3.196];
export const DOOR_Y: readonly [number, number, number, number] = [1.136, 3.075, 1.822, 2.817];
/** The end car's red roof ends in a sweep down to the window band's front, [d from the band's front, y]. */
const FLARE: readonly Pt[] = [[-0.36, 3.55], [-0.2, 3.44], [-0.06, 3.32], [0.0, 3.196]];

// ---------------------------------------------------------------------------
// paint on the sides

const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [HALF[i]!, HALF[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
/** At fold i the offset that keeps paint on both its facets joined. */
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(HALF.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** A convex polygon [d, y] painted on side s of the coach body, `proud` off it, cut where the side folds. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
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
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** Loose triangles read from the left, [u, v] from (d, y): on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud: number, half: (d: number, y: number) => number): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => { const dd = d - s * e * u, yy = y + v; return [X(dd), yy, s * (half(dd, yy) + proud)]; }), [0, 0.3, s]);
}
const coach = (_d: number, y: number): number => edgeAt(HALF, y);
/** Letters centred on u = 0, sheared by `lean`. */
function letters(text: string, h: number, w: number, gap: number, stroke: number, lean = 0): Pt[] {
  const half = strokeWidth(text, w, gap) / 2;
  return strokeText(text, -half, 0, h, w, gap, false, stroke).map(([u, v]): Pt => [u + v * lean, v]);
}
/** The katakana of the cars' classes, as strokes on a unit cell. */
const KANA: Record<string, ReadonlyArray<ReadonlyArray<ReadonlyArray<Pt>>>> = {
  KURO: [[[[0.35, 1], [0.08, 0.5]], [[0.27, 0.82], [0.88, 0.82], [0.7, 0.35], [0.3, 0]]], [[[0.1, 0.05], [0.1, 0.9], [0.9, 0.9], [0.9, 0.05]], [[0.1, 0.12], [0.9, 0.12]]]],
  KUHA: [[[[0.35, 1], [0.08, 0.5]], [[0.27, 0.82], [0.88, 0.82], [0.7, 0.35], [0.3, 0]]], [[[0.35, 0.85], [0.26, 0.35], [0.05, 0.05]], [[0.62, 0.9], [0.8, 0.45], [0.95, 0.05]]]],
  MOHA: [[[[0.15, 0.9], [0.85, 0.9]], [[0.05, 0.52], [0.95, 0.52]], [[0.45, 0.9], [0.45, 0.08], [0.9, 0.08]]], [[[0.35, 0.85], [0.26, 0.35], [0.05, 0.05]], [[0.62, 0.9], [0.8, 0.45], [0.95, 0.05]]]],
};
function kana(word: string, u0: number, w: number, h: number, t: number): Pt[] {
  const out: Pt[] = [];
  KANA[word]!.forEach((ch, i) => { for (const line of ch) for (let k = 0; k + 1 < line.length; k++) {
    const a: Pt = [u0 + (i * 1.2 + line[k]![0]) * w, line[k]![1] * h], b: Pt = [u0 + (i * 1.2 + line[k + 1]![0]) * w, line[k + 1]![1] * h];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * (t / 2), ny = ((b[0] - a[0]) / l) * (t / 2);
    out.push([a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [a[0] + nx, a[1] + ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]);
  } });
  return out;
}

/** The original's sign behind the last window: the aeroplane ahead of its "N'EX", read from the left, [u, v] from the sign's middle at 2.35 m. */
const SIGN_PLANE: readonly Pt[] = [
  [-1.52, 0.01], [-0.21, 0.11], [-0.23, -0.11], [-0.21, 0.11], [0.34, 0.61], [0.32, 0.34], [-0.21, 0.11], [0.32, 0.34], [0.12, 0.15],
  [-0.21, 0.11], [0.12, 0.15], [0.12, -0.14], [-0.21, 0.11], [0.12, -0.14], [-0.23, -0.11], [0.12, 0.15], [0.28, 0.15], [0.26, -0.15], [0.12, 0.15], [0.26, -0.15], [0.12, -0.14],
  [-0.23, -0.11], [0.12, -0.14], [0.24, -0.32], [-0.23, -0.11], [0.24, -0.32], [0.2, -0.6],
];

function marks(m: MeshBuilder, X: At, e: number, s: number, car: E259Car, livery: E259Livery, number: string): void {
  const c = CARS[car], end = car === "kuro" || car === "kuha";
  const put = (mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.006): void => read(m, X, e, s, mat, tris, d, y, proud, coach);
  m.scope("number", () => {
    put("sideInk", kana(c.kana, -0.27, 0.075, 0.075, 0.012), c.numberAt, 1.15);
    const figures = letters(number, 0.085, 0.05, 0.016, 0.014);
    put("sideInk", figures.map(([u, v]): Pt => [u + 0.12, v]), c.numberAt, 1.145);
  });
  m.scope("notices", () => {
    // the no-smoking ring and the car's pictogram beside every door, the Green car's clover
    const spots = end ? [c.doors[0]![1] + 0.26] : [c.doors[0]![1] + 0.42, c.doors[1]![0] - 0.36];
    const ring = (r: number): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < 10; i++) for (const k of [0, i, i + 1]) out.push([r * Math.cos((k / 10) * 2 * Math.PI), r * Math.sin((k / 10) * 2 * Math.PI)]); return out; };
    for (const d of spots) {
      put("noticeRed", ring(0.085), d, 2.82, 0.005);
      put("white", ring(0.064), d, 2.82, 0.008);
      put("noticeRed", [[-0.055, 0.045], [-0.045, 0.055], [0.055, -0.045], [-0.055, 0.045], [0.055, -0.045], [0.045, -0.055]], d, 2.82, 0.011);
      put("noticeGrey", [[-0.07, -0.03], [0.08, -0.03], [0.08, 0.03], [-0.07, -0.03], [0.08, 0.03], [-0.03, 0.03]], d, 2.68, 0.005);
      if (car === "kuro") put("noticeGreen", [[-0.065, -0.095], [0.065, -0.095], [0.065, 0.095], [-0.065, -0.095], [0.065, 0.095], [-0.065, 0.095]], d, 2.5, 0.005);
    }
  });
  if (!end) return;
  m.scope("railway mark", () => put("sideInk", letters("JR", 0.13, 0.12, 0.03, 0.032), car === "kuro" ? 14.65 : 16.05, 1.55));
  if (livery === "nex") {
    m.scope("series name", () => put("seriesInk", letters("SERIES E259", 0.14, 0.081, 0.025, 0.018), 19.6, 2.3));
    return;
  }
  m.scope("sign", () => {
    // the driving trailer's stands behind its rear door, smaller
    const k = car === "kuro" ? 1 : 0.55, d = car === "kuro" ? 19.18 : 20.1;
    put("signGrey", SIGN_PLANE.map(([u, v]): Pt => [u * k, v * k]), d, 2.35);
    put("sideInk", [...letters("N", 0.29, 0.29, 0, 0.082), ...letters("E", 0.29, 0.27, 0, 0.082).map(([u, v]): Pt => [u + 0.37, v]), ...letters("X", 0.29, 0.33, 0, 0.082).map(([u, v]): Pt => [u + 0.76, v])].map(([u, v]): Pt => [(u + 0.52) * k, (v - 0.15) * k]), d, 2.35);
    put("nexRed", [[1.22, 0.005], [1.28, -0.055], [1.34, 0.005], [1.22, 0.005], [1.34, 0.005], [1.28, 0.065]].map(([u, v]): Pt => [u! * k, v! * k]), d, 2.35, 0.01);
    put("noticeGrey", [[0.42, 0.24], [1.02, 0.24], [1.02, 0.27], [0.42, 0.24], [1.02, 0.27], [0.42, 0.27]].map(([u, v]): Pt => [u! * k, v! * k]), d, 2.35);
  });
  m.scope("roof lettering", () => {
    // along the white under the red roof's edge, slanted, over the join: read from the left on both sides
    const lean = 0.42, high = (mat: string, tris: readonly Pt[], u: number, y: number): void => {
      if (u > 0.9) { read(m, X, e, s, mat, tris.map(([a, v]): Pt => [a + u, v]), 3.78, y, 0.014, (d, yy) => (d < JOIN ? Math.min(noseHalf(d, BODY.S), edgeAt(HALF, yy)) : edgeAt(HALF, yy))); return; }
      // cut along the roof's folds
      for (let i = 0; i + 2 < tris.length; i += 3) paint(m, X, s, mat, [0, 1, 2].map((k): Pt => { const q = tris[i + k]!; return [3.78 - s * e * (q[0] + u), y + q[1]]; }), 0.0055);
    };
    high("nexRed", letters("Narita", 0.075, 0.062, 0.018, 0.012, lean), -1.08, 3.285);
    high("nexRed", letters("Express", 0.075, 0.062, 0.018, 0.012, lean), -0.5, 3.285);
    high("nexRed", letters("NEX", 0.16, 0.18, 0.045, 0.034, lean), 0.16, 3.265);
    high("nexRed", letters("SERIES E259", 0.07, 0.05, 0.016, 0.011, lean), 0.97, 3.285);
  });
}

/** Everything painted on one side of a car. */
function sidePaint(m: MeshBuilder, X: At, s: number, car: E259Car, livery: E259Livery): void {
  const c = CARS[car], end = car === "kuro" || car === "kuha", b0 = c.band[0], b1 = c.band[1];
  m.scope("window band", () => {
    paint(m, X, s, "bandBlack", rect(b0, b1, PANEL_Y[0], PANEL_Y[1]), 0.007);
    if (c.lone) paint(m, X, s, "bandBlack", rect(c.lone[0], c.lone[1], PANE_Y[1] - 0.002, PANE_Y[1] + 0.03), 0.007);
    // the lit destination display and the camera at the band's front
    paint(m, X, s, "display", rect(b0 + 0.05, b0 + 0.55, 2.93, 3.07), 0.01);
    for (let i = 0; i < 4; i++) paint(m, X, s, "displayLit", rect(b0 + 0.1 + i * 0.1, b0 + 0.165 + i * 0.1, 2.965, 3.03), 0.013);
    paint(m, X, s, "seam", rect(b0 + 1.02, b0 + 1.1, 2.94, 3.01), 0.01);
  });
  if (end) m.scope("roof edge", () => {
    // a sleeve behind the joint of nose and body
    paint(m, X, s, "white", rect(JOIN - 0.06, JOIN + 0.06, BODY.B + 0.01, BODY.C - 0.012), -0.007);
    // the nose's shoulder paint carried from the join back to the red's sweep down to the band
    for (let i = 0; i + 1 < FLARE.length; i++) {
      const a = FLARE[i]!, b = FLARE[i + 1]!;
      paint(m, X, s, shoulderOf(livery), [[JOIN - 0.01, b[1]], [b0 + b[0], b[1]], [b0 + a[0], a[1]], [JOIN - 0.01, a[1]]], 0.003);
    }
  });
  m.scope("doors", () => {
    for (const d of c.doors) {
      // the rubber seal behind the leaf's edges
      for (const at of [d[0] - 0.045, d[1] - 0.225]) paint(m, X, s, "seam", rect(at, at + 0.27, 1.0, 3.17), -0.002);
      for (const y of [DOOR_Y[0], DOOR_Y[1]]) paint(m, X, s, "seam", rect(d[0] + 0.225, d[1] - 0.225, y - 0.05, y + 0.05), -0.002);
      // the pressed frame round it, the tread plate under the leaf
      paint(m, X, s, "seamPale", rect(d[0] - 0.05, d[1] + 0.05, 3.09, 3.12), 0.004);
      for (const at of [d[0] - 0.05, d[1] + 0.03]) paint(m, X, s, "seamPale", rect(at, at + 0.02, 1.3, 3.09), 0.004);
      block(m, "stepGrey", Math.min(X(d[0]), X(d[1])) - 0.012, Math.max(X(d[0]), X(d[1])) + 0.012, 1.09, 1.128, ...side(s, 1.4, 1.471));
    }
    // the hatch low beside the door
    const h = end ? [4.4, 4.95] : [1.24, 1.74], y0 = 1.175, y1 = 1.36, w = 0.01;
    for (const r of [rect(h[0]!, h[1]!, y0, y0 + w), rect(h[0]!, h[1]!, y1 - w, y1), rect(h[0]!, h[0]! + w, y0 + w, y1 - w), rect(h[1]! - w, h[1]!, y0 + w, y1 - w)]) paint(m, X, s, "seamPale", r, 0.003);
  });
}

// ---------------------------------------------------------------------------
// roof

function roof(m: MeshBuilder, X: At, c: CarSpec): void {
  const C = BODY.C;
  m.scope("aerial housing", () => {
    const a = Math.min(X(c.aerial[0]), X(c.aerial[1])), b = Math.max(X(c.aerial[0]), X(c.aerial[1]));
    const ring = (i: number, hw: number): Ring => [[a + i, hw - 0.12], [a + i + 0.12, hw], [b - i - 0.12, hw], [b - i, hw - 0.12], [b - i, -hw + 0.12], [b - i - 0.12, -hw], [a + i + 0.12, -hw], [a + i, -hw + 0.12]];
    m.prism("aerialGrey", ring(0.14, 0.34), C - 0.06, C + 0.1, false);
    m.cap("aerialGrey", ring(0, 0.46), C + 0.1, false);
    m.loft("aerialWhite", ring(0, 0.46), C + 0.1, ring(0.03, 0.44), C + 0.2);
    m.loft("aerialWhite", ring(0.03, 0.44), C + 0.2, ring(0.16, 0.3), C + 0.27, true);
  });
  m.scope("ventilators", () => {
    for (const d of c.vents) {
      const at = (r: number): Ring => ngon(12, r, 0, X(d), 0);
      m.loft("red", at(0.13), C - 0.04, at(0.12), C + 0.14, false);
      m.cap("red", at(0.21), C + 0.135, false);
      m.loft("red", at(0.21), C + 0.135, at(0.2), C + 0.175, true);
    }
  });
  if (c.masts.length) m.scope("masts", () => {
    for (const d of c.masts) {
      const x = X(d), r = (a: number, w: number): Ring => [[x - a, w], [x + a, w], [x + a, -w], [x - a, -w]];
      m.loft("aerialGrey", r(0.15, 0.09), C - 0.03, r(0.1, 0.06), C + 0.13, false);
      m.loft("aerialGrey", r(0.1, 0.05), C + 0.13, r(0.055, 0.03), C + 0.43, true);
    }
  });
}

/** The pantograph's leads and arrester beside its base, the red cable hoops toward the car's end. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  const post = (px: number, z: number, h: number): void => {
    m.rod("aerialGrey", [px, C - 0.06, z], [px, C + 0.06, z], 0.075, 8);
    for (let k = 0; k < 3; k++) m.rod("insulatorGrey", [px, C + 0.06 + k * 0.06, z], [px, C + 0.095 + k * 0.06, z], 0.062, 8);
    m.rod("insulatorGrey", [px, C + 0.05, z], [px, C + h, z], 0.035, 6);
  };
  post(x + 1.95, 0.42, 0.26); post(x + 1.95, -0.42, 0.26); post(x + 2.75, 0.42, 0.26);
  m.rod("pantograph", [x + 2.75, C + 0.27, 0.42], [x + 1.95, C + 0.27, 0.42], 0.02, 6);
  m.rod("pantograph", [x + 1.95, C + 0.27, 0.42], [x + 1.95, C + 0.27, -0.42], 0.02, 6);
  block(m, "aerialGrey", x + 2.3, x + 2.7, C - 0.06, C + 0.12, -0.6, -0.2);
  for (const k of [0, 1]) for (const z of [-0.5, 0.5]) {
    const a = x - 1.72 - k * 0.42;
    m.rod("red", [a, roofAt(z) - 0.02, z], [a, C + 0.13, z], 0.025, 6);
    m.rod("red", [a, C + 0.13, z], [a - 0.26, C + 0.13, z], 0.025, 6);
    m.rod("red", [a - 0.26, C + 0.13, z], [a - 0.26, roofAt(z) - 0.02, z], 0.025, 6);
  }
}
const roofAt = (z: number): number => BODY.S + (BODY.C - BODY.S) * (1 - (Math.abs(z) / (BODY.W * BODY.lean)) ** BODY.roofPower) ** (1 / BODY.roofPower);

// ---------------------------------------------------------------------------
// under the floor

const HEM = BODY.B - 0.006;
/** A case from d0 to d1 hung at the hem, chamfered below, its face in lids, louvres or a guarded fan. */
function equipment(m: MeshBuilder, X: At, d0: number, d1: number, y0: number, panels: number, kind: "panel" | "grille" | "pale" | "frame"): void {
  const x0 = Math.min(X(d0), X(d1)), x1 = Math.max(X(d0), X(d1)), hw = 1.35, w = (x1 - x0) / panels;
  if (kind === "frame") {
    // an open cradle: posts, rails and mesh before the pale units inside
    block(m, "casePale", x0 + 0.05, x1 - 0.05, y0 + 0.08, HEM - 0.05, -1.12, 1.12);
    for (const s of [1, -1]) {
      for (const y of [y0, HEM - 0.09]) block(m, "caseDark", x0, x1, y, y + 0.05, ...side(s, 1.24, 1.3));
      for (let i = 0; i <= 2 * panels; i++) { const x = x0 + 0.02 + ((x1 - x0 - 0.04) * i) / (2 * panels); block(m, "caseDark", x - 0.018, x + 0.018, y0 + 0.05, HEM - 0.09, ...side(s, 1.25, 1.29)); }
      block(m, "caseDark", x0, x1, (y0 + HEM) / 2 - 0.02, (y0 + HEM) / 2 + 0.01, ...side(s, 1.255, 1.285));
    }
    block(m, "caseDark", x0, x1, y0 - 0.02, y0, -1.28, 1.28);
    return;
  }
  const mat = kind === "pale" ? "caseGrey" : "caseDark";
  const ring: Ring = [[-hw + 0.08, y0], [hw - 0.08, y0], [hw, y0 + 0.08], [hw, HEM], [-hw, HEM], [-hw, y0 + 0.08]];
  m.sweep(mat, "x", ring, x0, ring, x1);
  for (const s of [1, -1]) for (let i = 0; i < panels; i++) {
    const a = x0 + i * w + 0.035, b = x0 + (i + 1) * w - 0.035, zf = s * (hw + 0.021);
    const mark = (mt: string, u0: number, u1: number, v0: number, v1: number): void => m.facets(mt, [[u0, v0, zf], [u1, v0, zf], [u1, v1, zf], [u0, v0, zf], [u1, v1, zf], [u0, v1, zf]], [0, 0, s]);
    block(m, `${mat}Lid`, a, b, y0 + 0.11, HEM - 0.05, ...side(s, hw - 0.02, hw + 0.016));
    if (kind === "grille") for (let k = 0; k < 6; k++) mark("slot", a + 0.07, b - 0.07, y0 + 0.17 + k * 0.085, y0 + 0.205 + k * 0.085);
    else for (const x of [a + 0.09, b - 0.09]) { mark("steel", x - 0.018, x + 0.018, y0 + 0.15, y0 + 0.19); mark("slot", x - 0.018, x + 0.018, HEM - 0.16, HEM - 0.1); }
  }
}
function underfloor(m: MeshBuilder, X: At, c: CarSpec, trucks: readonly number[], length: number): void {
  const span = (d0: number, d1: number): Pt => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const bar = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => { const x = span(d0, d1); block(m, mat, x[0], x[1], y0, y1, z0, z1); };
  const a = trucks[0]! + 1.75, e = trucks[1]! - 1.75;
  // the frame's middle beam with the ducts and pipes along it, headstocks over the bogies
  bar("under", a, e, 0.56, HEM - 0.004, -0.9, 0.9);
  for (const s of [1, -1]) {
    const p = side(s, 1.3, 1.36), q = side(s, 0.95, 1.05);
    bar("under", a - 1.6, e + 1.6, 0.88, HEM + 0.001, p[0], p[1]);
    bar("under", trucks[1]! + 1.62, length - 0.16, 0.86, HEM + 0.001, p[0], p[1]);
    bar("caseDark", a, e, 0.74, 0.82, q[0], q[1]);
  }
  c.cases.forEach((k) => equipment(m, X, k[0], k[1], k[2], k[3], k[4]));
  for (const d of c.tanks) {
    const x = X(d), r = ngon(12, 0.25, 0, x, 0.63), t = ngon(12, 0.17, 0, x, 0.63);
    for (const s of [1, -1]) {
      extrude(m, "caseGrey", "z", r, side(s, 0.7, 1.24));
      if (s > 0) m.sweep("caseGrey", "z", r, 1.24, t, 1.3); else m.sweep("caseGrey", "z", t, -1.3, r, -1.24);
      for (const dx of [-0.15, 0.15]) block(m, "under", x + dx - 0.02, x + dx + 0.02, 0.63, HEM, ...side(s, 0.8, 1.2));
    }
  }
  // the yellow cover over the stopcock, the steps under the car's rear corner
  for (const s of [1, -1]) {
    const y = side(s, 1.2, 1.33);
    bar("cockYellow", c.cock - 0.1, c.cock + 0.1, 0.6, 0.84, y[0], y[1]);
    bar("under", c.cock - 0.14, c.cock + 0.14, 0.843, HEM, y[0], y[1]);
    const x = X(length - 0.45), z = side(s, 1.2, 1.32);
    for (const dx of [-0.16, 0.16]) block(m, "under", x + dx - 0.015, x + dx + 0.015, 0.36, 0.87, z[0], z[1]);
    for (const yy of [0.36, 0.6]) block(m, "under", x - 0.145, x + 0.145, yy, yy + 0.03, z[0], z[1]);
  }
}

/** The dark guards standing off the end walls beside the gangway. */
function endGuards(m: MeshBuilder, X: At, ds: ReadonlyArray<Pt>): void {
  m.scope("end guards", () => {
    for (const d of ds) for (const s of [1, -1]) block(m, "guard", Math.min(X(d[0]), X(d[0] + d[1] * 0.12)), Math.max(X(d[0]), X(d[0] + d[1] * 0.12)), 1.5, 2.6, ...side(s, 1.27, 1.4));
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, livery: E259Livery, car: E259Car, number: string, bodyLength: number, trucks: readonly number[]): void {
  const c = CARS[car], end = car === "kuro" || car === "kuha", from = end ? JOIN : 0;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), length = bodyLength + from;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => { sidePaint(m, X, s, car, livery); marks(m, X, e, s, car, livery, number); }); });
  m.scope("roof", () => roof(m, X, c));
  m.scope("underfloor", () => underfloor(m, X, c, trucks.map((d) => d + from), length));
  endGuards(m, X, end ? [[length, 1]] : [[0, -1], [length, 1]]);
}

// ---------------------------------------------------------------------------
// the DT77 bogie (its photograph square on): a deep side beam dropped between the axles, axle boxes
// on their arms, the air spring on its middle, the yaw damper on the body's bracket, the plate wheels

export const BOGIE = { half: 1.05, r: 0.43 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, r * 0.82, 0, x, ay), side(s, 0.8, 0.818));
      extrude(m, "wheel", "z", ngon(8, 0.13, 0, x, ay), side(s, 0.818, 0.855));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.88, 1.1);
      const top: readonly Pt[] = [[0, 0.7], [0.36, 0.72], [0.62, 0.8], [0.8, 0.83], [1.3, 0.83]];
      const low: readonly Pt[] = [[0, 0.38], [0.3, 0.38], [0.6, 0.53], [0.8, 0.6], [1.3, 0.6]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map((q): [number, number] => [xc + e * q[0], q[1]]);
        if (e > 0) plate(m, "bogieFrame", at(top), at(low), z[0], z[1]); else plate(m, "bogieFrame", at(top).reverse(), at(low).reverse(), z[0], z[1]);
        const x = xc + e * half;
        m.scope("axle box", () => {
          extrude(m, "bogieFrame", "z", ngon(8, 0.18, Math.PI / 8, x, ay), side(s, 0.86, 1.14));
          extrude(m, "bogieLight", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.14, 1.18));
          const arm: Ring = [[x - e * 0.08, ay - 0.1], [x - e * 0.08, ay + 0.1], [xc + e * 0.46, 0.5], [xc + e * 0.46, 0.4]];
          extrude(m, "bogieLight", "z", e > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.93, 1.08));
        });
        // the coil spring in its pot between the box and the beam, the upright damper at the beam's end
        m.prism("rubberSpring", ngon(8, 0.115, Math.PI / 8, x, s * 0.99), ay + 0.15, 0.61, false);
        const xd = xc + e * (half + 0.215);
        m.rod("bogieLight", [xd, 0.34, s * 1.13], [xd, 0.76, s * 1.13], 0.03, 6);
        block(m, "bogieFrame", xd - 0.035, xd + 0.035, 0.7, 0.78, ...side(s, 1.08, 1.16));
        block(m, "bogieFrame", Math.min(x, xd + e * 0.03), Math.max(x, xd + e * 0.03), 0.34, 0.41, ...side(s, 1.0, 1.12));
        // brake units inside the wheels' rims
        block(m, "caseDark", xc + e * (half - 0.6) - 0.07, xc + e * (half - 0.6) + 0.07, 0.34, 0.6, ...side(s, 0.55, 0.88));
      }
      // the anchor plate on the beam's middle and the damper before it
      extrude(m, "bogieLight", "z", [[xc - 0.28, 0.5], [xc + 0.26, 0.5], [xc + 0.33, 0.58], [xc + 0.27, 0.69], [xc - 0.22, 0.69], [xc - 0.29, 0.61]], side(s, 1.1, 1.15));
      m.rod("damper", [xc - 0.52, 0.45, s * 1.21], [xc + 0.12, 0.46, s * 1.21], 0.05, 8);
      m.rod("steel", [xc - 0.6, 0.45, s * 1.21], [xc + 0.24, 0.462, s * 1.21], 0.025, 6);
      block(m, "bogieLight", xc + 0.17, xc + 0.27, 0.42, 0.62, ...side(s, 1.15, 1.26));
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc, s * 0.98);
        m.cap("rubberSpring", at(0.24), 0.7, false);
        m.loft("rubberSpring", at(0.24), 0.7, at(0.28), 0.78, false);
        m.loft("rubberSpring", at(0.28), 0.78, at(0.27), 0.87, false);
        m.cap("spring", at(0.32), 0.87, false);
        m.prism("spring", at(0.32), 0.87, HEM);
      });
    }
    for (const x of [-0.3, 0.3]) block(m, "bogieFrame", xc + x - 0.12, xc + x + 0.12, 0.42, 0.68, -0.9, 0.9);
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) { const c = ngon(10, 0.22, 0, xc + e * (half - 0.36), 0.44); m.sweep("caseDark", "z", c, -0.5, c, 0.5); }
  });
}

/** The brackets from the body down to the yaw dampers, on the body. */
export function bogieBrackets(m: MeshBuilder, X: At, trucks: readonly number[]): void {
  m.scope("bogie brackets", () => {
    for (const d of trucks) for (const s of [1, -1]) {
      const x = X(d) - 0.6;
      extrude(m, "bogieLight", "z", [[x - 0.05, 0.43], [x + 0.05, 0.43], [x + 0.22, HEM], [x - 0.07, HEM]], side(s, 1.16, 1.27));
    }
  });
}
