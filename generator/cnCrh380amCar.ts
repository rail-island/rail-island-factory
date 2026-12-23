// The CRH380AM-0204's cars behind the nose (cnCrh380amNose.ts): the deep skirts down to 0.2 m over the
// rail with a slanting opening over each bogie, their louvres, the windows (not the same on both
// sides), the lettering, the roof's aerials and the bogies. Places measured with the cameras fitted to
// the photographs (docs/models/china-units-3.md), the intermediate cars' on the whole-train views: body
// d runs from the coach body's front end, the end car's 12.0 m behind its tip, an intermediate car's
// 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BODY, HEM, JOIN, rounded } from "./cnCrh380amNose.ts";

type At = (d: number) => number;

/** The roof's arc, k eighths of a quarter turn up from the shoulder: [y, half width]. */
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2); return [BODY.S + (BODY.C - BODY.S) * Math.sin(a), BODY.W * BODY.lean * Math.max(0, Math.cos(a))]; };
/** The side by height: the skirt from its edge to its seam, the body over it, the roof's first facets. */
const SIDE: readonly Pt[] = [HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], arcAt(1), arcAt(2), arcAt(3), arcAt(4), arcAt(5)];

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  const [a, b] = [facing(Math.max(0, i - 1)), facing(Math.min(SIDE.length - 2, i))], k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds; `inward` seen from inside the skirt. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, inward = false): void {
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

/** A row of windows 0.64 m wide by their centres. */
const row = (...centres: number[]): Pt[] => centres.map((c): Pt => [Math.round((c - 0.32) * 1e4) / 1e4, Math.round((c + 0.32) * 1e4) / 1e4]);
const evenly = (from: number, pitch: number, n: number): Pt[] => row(...Array.from({ length: n }, (_, i) => from + pitch * i));
/** A car's windows on the +Z side, on the -Z side, and its doors [d0, d1, slide]. */
export interface CarLayout { right: readonly Pt[]; left: readonly Pt[]; doors: ReadonlyArray<readonly [number, number, number]> }
export const DOOR_Y: Pt = [1.36, 3.29];
/** The end car: the crew door behind the nose, four windows on its right side, only the middle two on its left. */
export const END_CAR: CarLayout = { right: evenly(16.77 - JOIN, 1.62, 4), left: evenly(18.39 - JOIN, 1.62, 2), doors: [[0.72, 1.47, -1]] };
/**
 * The intermediate cars, second to fifth, by the photographs of the whole train: the second and the
 * fifth carry the pantographs and have no door, nor has the third; the fourth has one at its rear.
 */
const [SECOND, THIRD, FOURTH, FIFTH]: CarLayout[] = [
  { right: evenly(8.55, 1.6, 5), left: [...evenly(10.15, 1.6, 3), ...row(21.4, 22.95)], doors: [] },
  { right: [...evenly(5.95, 1.6, 3), ...evenly(12.25, 1.6, 5)], left: [...evenly(5.95, 1.6, 3), ...evenly(12.25, 1.6, 5), ...row(21.45, 23.05)], doors: [] },
  { right: [...evenly(5.62, 1.19, 11), ...row(22.4)], left: [...evenly(5.62, 1.19, 11), ...row(22.4)], doors: [[20.7, 21.45, 1]] },
  { right: [...evenly(5.22, 1.16, 10), ...row(21.6, 23.1)], left: [...evenly(5.22, 1.16, 10), ...row(21.6, 23.1)], doors: [] },
];
export const LONE_CAR: CarLayout = FIFTH!;
/** The layout of car k (0 the front one) of n: a shorter train keeps the cars beside its ends. */
export function carLayout(n: number, k: number): CarLayout {
  if (k === n - 2 && n > 3) return FIFTH!;
  return k === 1 ? SECOND! : k === 2 && n > 5 ? THIRD! : FOURTH!;
}
export const WINDOW_Y: Pt = [2.15, 2.75];
/** The skirts' opening over a bogie, from its centre [d, y]: slanting up from ahead, nearly upright behind (at-cars-testing-track). */
const OPENING: readonly Pt[] = [[-2.1, HEM[3]![0]], [-1.35, 0.75], [1.35, 0.75], [1.7, 0.55], [1.78, HEM[3]![0]]];
/** The box round the bogie behind it. */
const BOX: Pt = [-2.15, 1.85];

// ---------------------------------------------------------------------------
// skirts

/** The skirts along a car, their openings over the bogies, the bogies' boxes, the floor between them, the ends. */
function skirts(m: MeshBuilder, X: At, length: number, bogies: readonly number[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045, foot = HEM[3]![0], z = HEM[3]![1], top = HEM[0]![0];
  const [LOW, FRONT, REAR, BACK, HEEL] = OPENING as [Pt, Pt, Pt, Pt, Pt], y = FRONT[1];
  const wall = (d: number, w: number): void => {
    for (let k = 0; k + 1 < HEM.length; k++) {
      const [p, q] = [HEM[k]!, HEM[k + 1]!];
      m.facets("under", [[X(d), p[0], p[1]], [X(d), p[0], -p[1]], [X(d), q[0], -q[1]], [X(d), p[0], p[1]], [X(d), q[0], -q[1]], [X(d), q[0], q[1]]], [w * e, 0, 0]);
    }
  };
  const floor = (a: number, b: number): void => m.facets("under", [[X(a), foot, z], [X(b), foot, z], [X(b), foot, -z], [X(a), foot, z], [X(b), foot, -z], [X(a), foot, -z]], [0, -1, 0]);
  m.scope("skirts", () => {
    for (const s of [1, -1]) {
      // whole between the openings: up to the one behind, from the one ahead
      for (let i = 0; i <= bogies.length; i++) {
        const a = i > 0 ? bogies[i - 1]! : -99, c = i < bogies.length ? bogies[i]! : 999, mid = i === 0 ? 0 : i === bogies.length ? length : (a + c) / 2;
        if (i > 0) {
          paint(m, X, s, "skirtG", [[a + HEEL[0], foot], [mid, foot], [mid, BACK[1]], [a + BACK[0], BACK[1]]], 0);
          paint(m, X, s, "skirtG", [[a + BACK[0], BACK[1]], [mid, BACK[1]], [mid, y], [a + REAR[0], y]], 0);
        }
        if (i < bogies.length) paint(m, X, s, "skirtG", [[mid, foot], [c + LOW[0], foot], [c + FRONT[0], y], [mid, y]], 0);
      }
      paint(m, X, s, "skirtG", rect(0, length, y, top), 0);
      for (const c of bogies) {
        const at = (p: Pt): Pt => [c + p[0], p[1]], [b0, b1] = [c + BOX[0], c + BOX[1]];
        // the sheet's inner face round the opening, its edge
        paint(m, X, s, "under", rect(b0, b1, y, top), -T, true);
        paint(m, X, s, "under", [[b0, foot], at(LOW), at(FRONT), [b0, y]], -T, true);
        paint(m, X, s, "under", [at(HEEL), [b1, foot], [b1, y], at(BACK)], -T, true);
        paint(m, X, s, "under", [at(BACK), [b1, y], at(REAR)], -T, true);
        for (let k = 0; k + 1 < OPENING.length; k++) {
          const p = at(OPENING[k]!), q = at(OPENING[k + 1]!), out = (r: Pt, t: number): Vec3 => [X(r[0]), r[1], s * (zAt(r[1]) - t)];
          m.facets("under", [out(p, 0), out(q, 0), out(q, T), out(p, 0), out(q, T), out(p, T)], [k === 0 ? -e : k === 1 ? 0 : e, -0.5, 0]);
        }
      }
    }
    let from = 0;
    for (const c of bogies) { floor(from, c + BOX[0]); wall(c + BOX[0], -1); wall(c + BOX[1], 1); from = c + BOX[1]; }
    floor(from, length);
    wall(0, 1);
    wall(length, -1);
  });
}

/** The louvres in the skirts, their seam and a few hatches. */
function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, louvres: readonly Pt[]): void {
  paint(m, X, s, "seam", rect(0, length, 0.87, 0.89), 0.003);
  for (const [a, b] of louvres) {
    paint(m, X, s, "grille", rect(a, b, 0.36, 0.72), 0.005);
    for (let k = 1; k < 6; k++) paint(m, X, s, "grilleSlat", rect(a + 0.025, b - 0.025, 0.36 + k * 0.057, 0.378 + k * 0.057), 0.009);
  }
}

// ---------------------------------------------------------------------------
// the sides' fittings

type Bar = readonly [number, number, number, number];
/** The eight characters of "high-speed comprehensive inspection train" as strokes [u0, v0, u1, v1] in a unit square. */
const TITLE: ReadonlyArray<readonly Bar[]> = [
  [[0.5, 1, 0.5, 0.86], [0.05, 0.84, 0.95, 0.84], [0.28, 0.7, 0.72, 0.7], [0.28, 0.54, 0.72, 0.54], [0.28, 0.7, 0.28, 0.54], [0.72, 0.7, 0.72, 0.54], [0.1, 0.42, 0.9, 0.42], [0.1, 0.42, 0.1, 0], [0.9, 0.42, 0.9, 0], [0.32, 0.28, 0.68, 0.28], [0.32, 0.08, 0.68, 0.08], [0.32, 0.28, 0.32, 0.08], [0.68, 0.28, 0.68, 0.08]],
  [[0.1, 0.92, 0.22, 0.78], [0.02, 0.55, 0.2, 0.55], [0.2, 0.55, 0.2, 0.18], [0.02, 0.02, 0.2, 0.18], [0.2, 0.1, 0.98, 0.02], [0.32, 0.86, 0.98, 0.86], [0.4, 0.7, 0.9, 0.7], [0.4, 0.46, 0.9, 0.46], [0.4, 0.7, 0.4, 0.46], [0.9, 0.7, 0.9, 0.46], [0.65, 1, 0.65, 0.14], [0.62, 0.46, 0.34, 0.2], [0.68, 0.46, 0.96, 0.2]],
  [[0.26, 1, 0.06, 0.7], [0.06, 0.7, 0.26, 0.7], [0.3, 0.78, 0.04, 0.4], [0.04, 0.4, 0.32, 0.46], [0.02, 0.08, 0.34, 0.18], [0.66, 1, 0.66, 0.9], [0.4, 0.86, 0.96, 0.86], [0.4, 0.86, 0.4, 0.72], [0.96, 0.86, 0.96, 0.72], [0.5, 0.64, 0.86, 0.64], [0.38, 0.46, 0.98, 0.46], [0.68, 0.46, 0.68, 0.02], [0.52, 0.32, 0.4, 0.1], [0.82, 0.32, 0.96, 0.1]],
  [[0.5, 1, 0.04, 0.56], [0.5, 1, 0.96, 0.56], [0.3, 0.6, 0.7, 0.6], [0.24, 0.4, 0.76, 0.4], [0.24, 0.02, 0.76, 0.02], [0.24, 0.4, 0.24, 0.02], [0.76, 0.4, 0.76, 0.02]],
  [[0.02, 0.7, 0.4, 0.7], [0.2, 1, 0.2, 0], [0.2, 0.66, 0.04, 0.3], [0.22, 0.6, 0.38, 0.42], [0.68, 1, 0.42, 0.66], [0.68, 1, 0.98, 0.66], [0.54, 0.64, 0.82, 0.64], [0.5, 0.46, 0.56, 0.22], [0.68, 0.5, 0.7, 0.24], [0.9, 0.5, 0.8, 0.16], [0.42, 0.04, 0.98, 0.04]],
  [[0.06, 0.94, 0.16, 0.82], [0.02, 0.66, 0.12, 0.54], [0.04, 0.04, 0.16, 0.36], [0.28, 0.92, 0.6, 0.92], [0.28, 0.92, 0.28, 0.3], [0.6, 0.92, 0.6, 0.3], [0.44, 0.78, 0.44, 0.34], [0.42, 0.34, 0.26, 0.02], [0.48, 0.26, 0.6, 0.06], [0.74, 0.86, 0.74, 0.28], [0.94, 1, 0.94, 0.04], [0.94, 0.04, 0.84, 0.08]],
  [[0.04, 0.92, 0.6, 0.92], [0.28, 0.92, 0.08, 0.5], [0.24, 0.7, 0.54, 0.7], [0.54, 0.7, 0.1, 0.02], [0.2, 0.5, 0.36, 0.36], [0.72, 0.86, 0.72, 0.28], [0.94, 1, 0.94, 0.04], [0.94, 0.04, 0.8, 0.1]],
  [[0.1, 0.82, 0.9, 0.82], [0.42, 1, 0.2, 0.48], [0.2, 0.48, 0.84, 0.48], [0.02, 0.26, 0.98, 0.26], [0.54, 0.64, 0.54, 0]],
];
const stroke = ([u0, v0, u1, v1]: Bar, t: number): Pt[] => {
  const [dx, dy] = [u1 - u0, v1 - v0], l = Math.hypot(dx, dy) || 1, [nx, ny] = [(-dy / l) * t, (dx / l) * t];
  const p: Pt[] = [[u0 - nx, v0 - ny], [u1 - nx, v1 - ny], [u1 + nx, v1 + ny], [u0 + nx, v0 + ny]];
  return [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!];
};


/** The feather of the CRH mark: four sickles [u, v] in a unit square one inside the other, hooked at their tops by the letters, u toward the nose. */
function feather(): Pt[] {
  const out: Pt[] = [], n = 7;
  for (let k = 0; k < 4; k++) {
    // from the hook round and down to a blunt foot
    const ru = 0.78 - 0.165 * k, rv = 0.98 - 0.2 * k, at = (i: number, w: number): Pt => { const a = (0.66 - (0.64 * i) / n) * Math.PI; return [0.22 + (ru - w) * Math.cos(a), 0.02 + 0.045 * k + (rv - w) * Math.sin(a)]; };
    const w = (i: number): number => 0.125 * Math.sin((Math.PI * (i + 1.2)) / (n + 2.2));
    for (let i = 0; i < n; i++) out.push(at(i, 0), at(i, w(i)), at(i + 1, w(i + 1)), at(i, 0), at(i + 1, w(i + 1)), at(i + 1, 0));
  }
  return out;
}

/** A rounded pane in its thin rim. */
function pane(m: MeshBuilder, X: At, s: number, [a, b]: Pt): void {
  paint(m, X, s, "paneRim", rounded([a, b], WINDOW_Y, 0.11), 0.006);
  paint(m, X, s, "glass", rounded([a + 0.022, b - 0.022], [WINDOW_Y[0] + 0.022, WINDOW_Y[1] - 0.022], 0.09), 0.011);
}

function endCarMarks(m: MeshBuilder, X: At, s: number): void {
  // seen from outside the +Z side reads toward the nose
  const run = s * Math.sign(X(0) - X(1)) > 0, tip = (d: number): number => d - JOIN;
  m.scope("title", () => {
    const [d0, w, pitch] = [tip(15.5), 0.35, 0.437];
    TITLE.forEach((glyph, i) => {
      const u = i * pitch, d1 = d0 + 7 * pitch + w;
      decal(m, X, s, "lettering", glyph.flatMap((q) => stroke(q, 0.05)).map(([a, v]): Pt => [run ? d1 - u - a * w : d0 + u + a * w, 1.16 + v * 0.36]), 0.005);
    });
  });
  m.scope("emblem", () => {
    // the railway's blue emblem on the shoulder: an open ring over the rail's section
    const [d, y] = [tip(17.27), 2.955], tris: Pt[] = [], n = 14, at = (r: number, i: number): Pt => { const a = -0.62 + (i / n) * (Math.PI + 1.24); return [d + r * Math.cos(a), y + 0.02 + r * Math.sin(a)]; };
    for (let i = 0; i < n; i++) tris.push(at(0.135, i), at(0.09, i), at(0.09, i + 1), at(0.135, i), at(0.09, i + 1), at(0.135, i + 1));
    for (const r of [rect(d - 0.055, d + 0.055, y + 0.01, y + 0.05), rect(d - 0.018, d + 0.018, y - 0.09, y + 0.01), rect(d - 0.1, d + 0.1, y - 0.13, y - 0.09)]) tris.push(r[0]!, r[1]!, r[2]!, r[0]!, r[2]!, r[3]!);
    decal(m, X, s, "blue", tris, 0.006);
  });
  m.scope("display", () => {
    paint(m, X, s, "paneRim", rect(tip(13.9), tip(14.44), 3.03, 3.2), 0.006);
    paint(m, X, s, "display", rect(tip(13.94), tip(14.4), 3.06, 3.17), 0.01);
  });
}
/** The bold letters CRH as triangles [u, v] in a line 1 high: round bowls, legs 0.24 wide. */
function boldCrh(): Pt[] {
  const out: Pt[] = [], t = 0.24;
  const quad = (a: Pt, b: Pt, c: Pt, d: Pt): void => { out.push(a, b, c, a, c, d); };
  const arc = (cu: number, cv: number, ru: number, rv: number, a0: number, a1: number, n: number, w: number): void => {
    const at = (i: number, k: number): Pt => { const a = (a0 + ((a1 - a0) * i) / n) * Math.PI; return [cu + (ru - k) * Math.cos(a), cv + (rv - k) * Math.sin(a)]; };
    for (let i = 0; i < n; i++) quad(at(i, 0), at(i + 1, 0), at(i + 1, w), at(i, w));
  };
  arc(0.5, 0.5, 0.5, 0.5, 0.27, 1.73, 10, t);
  quad([1.0, 0], [1.24, 0], [1.24, 1], [1.0, 1]);
  quad([1.24, 0.82], [1.45, 0.82], [1.45, 1], [1.24, 1]);
  quad([1.24, 0.4], [1.45, 0.4], [1.45, 0.58], [1.24, 0.58]);
  arc(1.45, 0.7, 0.3, 0.3, -0.5, 0.5, 6, 0.18);
  quad([1.38, 0.4], [1.6, 0.0], [1.88, 0.0], [1.62, 0.44]);
  quad([1.97, 0], [2.21, 0], [2.21, 1], [1.97, 1]);
  quad([2.58, 0], [2.82, 0], [2.82, 1], [2.58, 1]);
  quad([2.21, 0.39], [2.58, 0.39], [2.58, 0.61], [2.21, 0.61]);
  return out;
}
/** The white CRH mark in the band ahead of the crew door, its feather toward the nose; on the nose's last metres, where the section is the car's. */
function crhMark(m: MeshBuilder, X: At, s: number): void {
  const run = s * Math.sign(X(0) - X(1)) > 0, h = 0.36, [d0, y0] = [11.45 - JOIN, 2.27];
  const letters = boldCrh().map(([u, v]): Pt => [run ? d0 + (2.82 - u) * h : d0 + u * h, y0 + v * h]);
  const plume = feather().map(([u, v]): Pt => [d0 - 0.08 - u * 0.62, y0 - 0.08 + v * 0.47]);
  m.scope("CRH mark", () => decal(m, X, s, "mark", [...letters, ...plume], 0.012));
}

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, length: number, own: CarLayout): void {
  m.scope("windows", () => { for (const w of s > 0 ? own.right : own.left) pane(m, X, s, w); });
  m.scope("door frames", () => {
    for (const [a, b] of own.doors) {
      paint(m, X, s, "seam", rect(a - 0.08, b + 0.08, 3.345, 3.363), 0.012);
      for (const r of [rect(a - 0.028, a, DOOR_Y[0], DOOR_Y[1]), rect(b, b + 0.028, DOOR_Y[0], DOOR_Y[1]), rect(a - 0.028, b + 0.028, DOOR_Y[1], DOOR_Y[1] + 0.028)]) paint(m, X, s, "doorRim", r, 0.009);
      paint(m, X, s, "doorRim", rect(a - 0.028, b + 0.028, DOOR_Y[0] - 0.028, DOOR_Y[0]), 0.02);
    }
  });
  // no step under the door: the side's own sheet over the kit's
  m.scope("door foot", () => { for (const [a, b] of own.doors) { paint(m, X, s, "white", rect(a - 0.028, b + 0.028, DOOR_Y[0] - 0.09, DOOR_Y[0]), 0.018); paint(m, X, s, "slot", rect((a + b) / 2 - 0.07, (a + b) / 2 + 0.07, 0.98, 1.06), 0.005); } });
  m.scope("skirt marks", () => skirtMarks(m, X, s, length, end ? [[2.23, 2.86], [3.22, 4.33], [4.7, 5.29], [5.5, 6.13], [6.46, 7.65], [7.94, 8.7]] : [[5.9, 6.7], [8.9, 10.65], [11.75, 12.95], [14.25, 15.35], [16.65, 17.85], [18.15, 18.95]]));
  if (end) { endCarMarks(m, X, s); crhMark(m, X, s); }
}

// ---------------------------------------------------------------------------
// roof

/** Paint on the roof's facet k from the crown, side s, between two places. */
function roofStrip(m: MeshBuilder, X: At, s: number, mat: string, k: number, d0: number, d1: number, proud: number): void {
  const p = (j: number, d: number): Vec3 => { const q = arcAt(8 - j), a = (j / 8) * (Math.PI / 2); return [X(d), q[0] + proud * Math.cos(a), s * (q[1] + proud * Math.sin(a))]; };
  m.facets(mat, [p(k, d0), p(k, d1), p(k + 1, d1), p(k, d0), p(k + 1, d1), p(k + 1, d0)], [0, 1, s * 0.4]);
}
/** The low domes along the crown, a blade ahead of them on the end car, the panels' joints across the roof. */
function roof(m: MeshBuilder, X: At, end: boolean, length: number): void {
  m.scope("aerials", () => {
    const C = BODY.C, e = Math.sign(X(0) - X(1));
    if (end) {
      const x = X(10.57 - JOIN), fin: Ring = [[x + e * 0.16, C - 0.03], [x - e * 0.16, C - 0.03], [x - e * 0.12, C + 0.07], [x - e * 0.02, C + 0.08]];
      extrude(m, "aerial", "z", e > 0 ? [...fin].reverse() : fin, [-0.03, 0.03]);
    }
    for (const d of end ? [1.21, 3.74, 6.24, 8.85, 10.19, 11.51, 12.92] : [3.2, 12.2]) {
      const r = (q: number): Ring => ngon(8, q, 0, X(d), 0);
      m.loft("aerial", r(0.13), C - 0.02, r(0.06), C + 0.075, true);
    }
  });
  // the grey walkway along the crown, darker than the silver (at-lianyuqiao)
  m.scope("walkway", () => { for (const s of [1, -1]) for (const k of [0, 1]) roofStrip(m, X, s, "walkway", k, end ? 0.6 : 0.3, length - 0.3, 0.003); });
  m.scope("roof seams", () => {
    for (const d of end ? [2.4, 5.4, 8.4, 11.4] : [2.2, 6.2, 10.2, 14.2, 18.2, 22.6]) for (const s of [1, -1]) for (let k = 0; k < 6; k++) {
      roofStrip(m, X, s, "roofSeam", k, d, d + 0.014, 0.007);
    }
  });
}

/** The pantograph car's gear round the arm: insulators and the busbar, the breaker's box. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  const post = (px: number, z: number, h: number): void => {
    m.rod("grille", [px, C - 0.1, z], [px, C + 0.05, z], 0.085, 8);
    for (let k = 0; k < 3; k++) m.rod("insulator", [px, C + 0.06 + k * 0.08, z], [px, C + 0.1 + k * 0.08, z], 0.08, 8);
    m.rod("insulator", [px, C + 0.04, z], [px, C + h, z], 0.045, 6);
  };
  for (const px of [x + 2.0, x + 3.6, x - 2.0]) post(px, 0.42, 0.34);
  m.rod("pantograph", [x + 3.65, C + 0.35, 0.42], [x + 1.2, C + 0.35, 0.42], 0.022, 6);
  block(m, "grille", x + 2.5, x + 3.1, C - 0.1, C + 0.15, -0.7, -0.15);
}

/** The car's half of the joints at its inner ends. */
function joints(m: MeshBuilder, X: At, end: boolean, length: number): void {
  // under the cream frame the joint is a dark gap; at the seam a black damper box stands across it on both sides
  m.scope("joints", () => {
    for (const [d, w] of [[0, -1], [length, 1]] as Pt[]) {
      if (end && w < 0) continue;
      const [a, b] = [X(d), X(d + w * 0.245)], [x0, x1] = [Math.min(a, b), Math.max(a, b)];
      block(m, "under", x0, x1, 0.32, 0.86, -1.28, 1.28);
      for (const s of [1, -1]) block(m, "slot", x0, x1, 0.78, 1.0, ...side(s, 1.4, 1.63));
    }
  });
}
/** Everything a body carries besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }, own: CarLayout): void {
  // the end car's leading bogie stands under the nose, in a box of its own
  skirts(m, X, car.length, car.trucks.filter((d) => d > 0));
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length, own));
  joints(m, X, car.end, car.length);
  m.scope("roof", () => roof(m, X, car.end, car.length));
}

// ---------------------------------------------------------------------------
// the bogie in the skirts' opening: a welded frame with drooped side beams, coil springs over the axle
// boxes, air springs, yaw dampers along the beams, disc-braked 0.86 m wheels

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
      extrude(m, "brakeDisc", "z", ngon(10, 0.3, 0, x, ay), side(s, 0.2, 0.28));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: top and bottom lines, down between the axles
      const top: Pt[] = [[0, 0.6], [0.5, 0.62], [0.85, 0.86], [half + 0.3, 0.86], [half + 0.38, 0.8]];
      const low: Pt[] = [[0, 0.36], [0.55, 0.38], [0.9, 0.66], [half + 0.3, 0.7], [half + 0.38, 0.68]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const [t, l] = [at(top), at(low)], x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.06)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.06));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.19, Math.PI / 8, x, ay), side(s, 0.88, 1.16));
          // the bearing's cover and the bracket of the vertical damper beside it
          extrude(m, "bogieFrame", "z", ngon(8, 0.13, Math.PI / 8, x, ay), side(s, 1.16, 1.27));
          block(m, "axleBox", x - 0.1, x + 0.1, 0.64, 0.82, ...side(s, 1.02, 1.3));
          extrude(m, "steel", "z", ngon(8, 0.08, 0, x, ay), side(s, 1.27, 1.3));
          const arm: Ring = [[x - e * 0.05, ay - 0.12], [x - e * 0.05, ay + 0.12], [xc + e * 0.62, 0.56], [xc + e * 0.62, 0.4]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.93, 1.03));
        });
        m.scope("primary suspension", () => {
          m.prism("spring", ngon(8, 0.11, Math.PI / 8, x, s * 0.98), 0.62, 0.72);
          m.rod("damper", [x + e * 0.22, 0.4, s * 1.24], [x + e * 0.22, 0.84, s * 1.24], 0.045, 8);
        });
        // the brake's caliper inside the wheel's rim
        block(m, "spring", ...(e > 0 ? [x - 0.6, x - 0.48] : [x + 0.48, x + 0.6]) as [number, number], 0.4, 0.6, ...side(s, 0.68, 0.88));
      }
      m.scope("yaw damper", () => {
        // two of them, one over the other, pale in the opening
        for (const y of [0.66, 0.46]) {
          m.rod("damper", [xc - 0.62, y, s * 1.31], [xc + 0.06, y, s * 1.31], 0.085, 10);
          m.rod("steel", [xc + 0.06, y, s * 1.31], [xc + 0.62, y, s * 1.31], 0.04, 6);
        }
        for (const dx of [-0.64, 0.64]) block(m, "bogieFrame", xc + dx - 0.055, xc + dx + 0.055, 0.36, 0.78, ...side(s, 1.05, 1.37));
      });
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, 0.4, 0.6, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.cap("spring", ngon(12, 0.27, 0, xc, s * 0.85), 0.6, false);
      m.prism("spring", ngon(12, 0.27, 0, xc, s * 0.85), 0.6, 0.7);
      m.loft("rubberSpring", ngon(12, 0.27, 0, xc, s * 0.85), 0.7, ngon(12, 0.31, 0, xc, s * 0.85), 0.85, false);
      m.prism("spring", ngon(12, 0.31, 0, xc, s * 0.85), 0.85, BODY.B - 0.012);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.24, 0, xc + e * (half - 0.48), 0.5);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.26, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
