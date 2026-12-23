// The Shinkansen E5's and H5's cars behind the nose (shinkansenE5Nose.ts): the deep skirts that run
// uncut over the bogies down to 0.22 m over the rail, their bolted seam, slatted intakes and white
// louvres, the door joints, displays and emblems, the pantograph's two tall screens, the joints'
// bellows and dampers, and the bogies in their boxes behind the skirts. Places measured with the
// cameras fitted to H514-1, S11 and U2 (assets/shinkansen-e5/SOURCES.md). Body d runs from the coach
// body's front end, the end car's JOIN behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BODY, HEM, JOIN, LOUVRES, SLATS, VENTS, ventSlots } from "./shinkansenE5Nose.ts";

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

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];
export const DOOR_Y: Pt = [1.31, 3.18];
export const WINDOW_Y: Pt = [2.15, 2.61];
/** Windows `w` wide by the first one's centre and the pitch. */
const row = (first: number, pitch: number, n: number, w: number, from: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [Math.round((first + i * pitch - w / 2 - from) * 1e4) / 1e4, Math.round((first + i * pitch + w / 2 - from) * 1e4) / 1e4]);
export interface CarLayout { doors: readonly Pt[]; windows: readonly Pt[] }
/** The Gran Class end car (E514, H514): the crew door behind the nose, the passenger door, six wide-pitched windows. */
export const END_CAR: CarLayout = { doors: [tip(12.03, 12.73), tip(13.24, 14.02)], windows: row(16.13, 1.344, 6, 0.54, JOIN) };
/** The other end's car (E523): a passenger door at each end of its six closer windows. */
export const REAR_END_CAR: CarLayout = { doors: [tip(12.03, 12.73), tip(13.4, 14.18), tip(22.42, 23.2)], windows: row(16.05, 1.082, 6, 0.56, JOIN) };
/** An intermediate car: a door hard by each end, twenty windows a seat row apart. */
export const MIDDLE_CAR: CarLayout = { doors: [[0.62, 1.4], [23.1, 23.88]], windows: row(2.45, 1.04, 20, 0.58, 0) };
/** Its slatted intakes and louvres in the skirts. */
const MIDDLE_LOUVRES: readonly Pt[] = [[6.7, 7.75], [7.82, 8.87], [11.3, 12.35], [12.42, 13.47], [16.0, 17.05], [17.12, 18.17]];
const MIDDLE_VENTS: readonly number[] = [5.9, 9.6, 14.5, 18.9];

// ---------------------------------------------------------------------------
// skirts

/** The skirts along a car, whole over the bogies, the boxes round the bogies behind them, the floor between, the ends. */
function skirts(m: MeshBuilder, X: At, length: number, bogies: readonly number[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.04, foot = HEM[3]![0], z = HEM[3]![1], top = 0.875, half = 1.95;
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("under", [a, b, c, a, c, d], n);
  const floor = (a: number, b: number): void => quad([X(a), foot, z], [X(b), foot, z], [X(b), foot, -z], [X(a), foot, -z], [0, -1, 0]);
  const wall = (d: number, w: number, t: number): void => {
    const ring: Pt[] = t ? [[top, zAt(top) - t], [HEM[1]![0], HEM[1]![1] - t], [HEM[2]![0], HEM[2]![1] - t], [foot, z]] : [HEM[0]!, HEM[1]!, HEM[2]!, HEM[3]!];
    for (let k = 0; k < 3; k++) { const [p, q] = [ring[k]!, ring[k + 1]!]; quad([X(d), p[0], p[1]], [X(d), p[0], -p[1]], [X(d), q[0], -q[1]], [X(d), q[0], q[1]], [w * e, 0, 0]); }
  };
  m.scope("skirts", () => {
    for (const s of [1, -1]) paint(m, X, s, "white", rect(0, length, foot, HEM[0]![0]), 0);
    let from = 0;
    for (const c of bogies) {
      const [a, b] = [c - half, c + half];
      floor(from, a);
      wall(a, -1, T);
      wall(b, 1, T);
      quad([X(a), top, zAt(top) - T], [X(b), top, zAt(top) - T], [X(b), top, -zAt(top) + T], [X(a), top, -zAt(top) + T], [0, -1, 0]);
      const ring: Pt[] = [[top, zAt(top) - T], [HEM[1]![0], HEM[1]![1] - T], [HEM[2]![0], HEM[2]![1] - T], [foot, z]];
      for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const [p, q] = [ring[k]!, ring[k + 1]!]; quad([X(a), p[0], s * p[1]], [X(b), p[0], s * p[1]], [X(b), q[0], s * q[1]], [X(a), q[0], s * q[1]], [0, 0, -s]); }
      from = b;
    }
    floor(from, length);
    wall(0, 1, 0);
    wall(length, -1, 0);
  });
}

/** The skirts' bolted seam and foot, the panels' joints, the slatted intakes and the slanting white louvres. */
function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, louvres: readonly Pt[], vents: readonly number[], joints: readonly number[]): void {
  paint(m, X, s, "panelSeam", rect(0, length, 0.872, 0.888), 0.003);
  for (const d of joints) paint(m, X, s, "panelSeam", [[d - 0.05, 0.23], [d - 0.036, 0.23], [d + 0.014, 0.872], [d, 0.872]], 0.003);
  const n = Math.round(length / 0.51);
  for (let i = 0; i < n; i++) for (const y of [0.915, 0.275]) { const d = (i + 0.5) * (length / n); paint(m, X, s, "bolt", rect(d - 0.011, d + 0.011, y - 0.011, y + 0.011), 0.003); }
  for (const [a, b] of louvres) for (const [y0, y1] of SLATS) paint(m, X, s, "grille", [[a, y0], [b, y0], [b + 0.05, y1], [a + 0.05, y1]], 0.004);
  for (const d of vents) for (const q of ventSlots(d)) paint(m, X, s, "ventSlot", q, 0.004);
}

// ---------------------------------------------------------------------------
// the sides' fittings

/** A strip between two lines of the same number of points, as triangles. */
const ribbon = (p: readonly Pt[], q: readonly Pt[]): Pt[] => p.slice(1).flatMap((b, i): Pt[] => [p[i]!, b, q[i + 1]!, p[i]!, q[i + 1]!, q[i]!]);
/** The E5's white falcon [d, y] (photo-e5-u2.jpg through its camera): the long wing's crescent, its thin trailing loop, three chevron feathers, head and beak. */
function falcon(): Pt[] {
  const out = ribbon([[25.81, 2.61], [25.58, 2.76], [25.19, 2.94], [24.63, 3.08], [23.71, 3.18]], [[24.98, 2.71], [24.87, 2.85], [24.64, 2.99], [24.24, 3.09], [23.7, 3.165]]);
  out.push(...ribbon([[23.71, 3.18], [23.43, 3.05], [23.37, 2.9], [23.61, 2.78], [24.05, 2.71], [24.63, 2.69]], [[23.76, 3.15], [23.49, 3.04], [23.43, 2.905], [23.65, 2.8], [24.07, 2.735], [24.63, 2.715]]));
  for (const [a, b, c] of [[[24.99, 2.73], [24.14, 2.655], [23.28, 2.86]], [[25.01, 2.66], [24.27, 2.59], [23.4, 2.76]], [[25.07, 2.6], [24.37, 2.535], [23.44, 2.67]]] as Pt[][]) {
    const low = ([d, y]: Pt, k: number): Pt => [d + 0.04 * k, y - 0.045];
    out.push(...ribbon([a!, b!, c!], [low(a!, 1), low(b!, 0), [c![0] + 0.1, c![1] - 0.035]]));
  }
  out.push([25.81, 2.61], [24.98, 2.71], [25.05, 2.52], [25.81, 2.61], [25.05, 2.52], [25.22, 2.47], [25.81, 2.61], [25.22, 2.47], [25.58, 2.52]);
  out.push([25.5, 2.455], [24.88, 2.465], [25.1, 2.36]);
  return out;
}
/** The H5's white mark (photo-h514-1-omiya-20160327.jpg through its camera): a wing's thin arc and spire over three waves sweeping back. */
function northernWing(): Pt[] {
  const out = ribbon([[25.65, 2.68], [25.5, 2.82], [25.19, 2.95], [24.8, 3.03], [24.43, 3.085]], [[25.58, 2.68], [25.38, 2.81], [25.09, 2.925], [24.74, 3.0], [24.43, 3.055]]);
  out.push(...ribbon([[24.44, 3.07], [24.58, 2.85], [24.78, 2.71], [25.25, 2.58]], [[24.42, 3.07], [24.32, 2.85], [24.16, 2.69], [23.7, 2.58]]));
  out.push(...ribbon([[23.71, 2.56], [24.97, 2.54], [25.46, 2.46], [25.82, 2.26]], [[23.71, 2.53], [24.88, 2.505], [25.3, 2.43], [25.68, 2.25]]));
  out.push(...ribbon([[23.78, 2.505], [24.7, 2.475], [25.17, 2.38], [25.51, 2.23]], [[23.8, 2.48], [24.61, 2.445], [25.03, 2.35], [25.36, 2.23]]));
  out.push(...ribbon([[24.08, 2.445], [24.52, 2.42], [24.83, 2.35], [25.09, 2.25]], [[24.12, 2.415], [24.43, 2.39], [24.7, 2.325], [24.95, 2.25]]));
  return out;
}
export type Mark = "falcon" | "northernWing";

function sideFittings(m: MeshBuilder, X: At, s: number, car: { end: boolean; rear: boolean; length: number }, own: CarLayout, mark: Mark): void {
  const { end, length } = car, [y0, y1] = DOOR_Y;
  m.scope("door frames", () => own.doors.forEach(([a, b], i) => {
    const crew = end && i === 0;
    // the leaf's joint, a shade darker than the green and the white it crosses, the gutter over it, the sill under it in the side's white
    // (over the kit's rubber frame and dark step, which stand 19 and 26 mm out)
    const split = 1.93, w = 0.022, high = 3.0;
    for (const [p, q] of [[a - 0.004, a + w], [b - w, b + 0.004]] as Pt[]) {
      paint(m, X, s, "greenSeam", rect(p, q, high, y1 + 0.004), 0.034);
      paint(m, X, s, "greenSeam", rect(p, q, split, high), 0.0175);
      paint(m, X, s, "panelSeam", rect(p, q, y0, split), 0.0175);
    }
    paint(m, X, s, "greenSeam", rect(a + w, b - w, y1 - w, y1 + 0.004), 0.034);
    paint(m, X, s, "panelSeam", rect(a + w, b - w, y0, y0 + w), 0.0205);
    paint(m, X, s, "white", rect(a - 0.004, b + 0.004, y0 - 0.05, y0), 0.0252);
    paint(m, X, s, "white", rect(a - 0.004, b + 0.004, y0 - 0.095, y0 - 0.05), 0.0279);
    paint(m, X, s, "greenSeam", rect(a - 0.12, b + 0.12, 3.235, 3.255), 0.006);
    const mid = (a + b) / 2;
    paint(m, X, s, "slot", rect(mid - 0.2, mid + 0.2, 1.235, 1.265), 0.006);
    // the crew's handrail recesses beside their door, the side lamp beside a passenger door
    if (crew) for (const d of [a - 0.075, b + 0.075]) paint(m, X, s, "slot", rect(d - 0.012, d + 0.012, 1.5, 2.6), 0.006);
    else { const d = mid < length / 2 ? b + 0.14 : a - 0.14; paint(m, X, s, "sideLamp", rect(d - 0.05, d + 0.05, 3.0, 3.13), 0.006); }
  }));
  m.scope("displays", () => {
    for (const [a, b] of end ? [tip(15.76, 16.5)] : [[2.1, 2.84], [21.66, 22.4]] as Pt[]) {
      paint(m, X, s, "slot", rect(a, b, 2.985, 3.175), 0.006);
      paint(m, X, s, "display", rect(a + 0.03, b - 0.03, 3.01, 3.15), 0.01);
    }
  });
  m.scope("skirt marks", () => {
    if (end) skirtMarks(m, X, s, length, LOUVRES.filter((p) => p[0] > JOIN).map(([a, b]) => tip(a, b)), VENTS.filter((d) => d > JOIN).map((d) => d - JOIN), [15.95, 21.3, 23.6].map((d) => d - JOIN));
    else skirtMarks(m, X, s, length, MIDDLE_LOUVRES, MIDDLE_VENTS, [1.6, 3.7, 10.5, 15.3, 20.6, 22.8]);
  });
  if (end) m.scope("emblem", () => decal(m, X, s, "mark", (mark === "falcon" ? falcon() : northernWing()).map(([d, y]): Pt => [d - JOIN - (car.rear ? 0 : 0.1), y]), 0.006));
}

// ---------------------------------------------------------------------------
// roof and joints

/** Paint on the roof's facet k from the crown, side s, between two places; the end car's crown still rises over its first metres, so nothing lies there. */
function roofStrip(m: MeshBuilder, X: At, s: number, mat: string, k: number, d0: number, d1: number, proud: number): void {
  const p = (j: number, d: number): Vec3 => { const q = arcAt(8 - j), a = (j / 8) * (Math.PI / 2); return [X(d), q[0] + proud * Math.cos(a), s * (q[1] + proud * Math.sin(a))]; };
  m.facets(mat, [p(k, d0), p(k, d1), p(k + 1, d1), p(k, d0), p(k + 1, d1), p(k + 1, d0)], [0, 1, s * 0.4]);
}
function roof(m: MeshBuilder, X: At, end: boolean, length: number): void {
  m.scope("roof seams", () => {
    for (const d of end ? [3.6, 6.2, 8.8, 11.4, 13.6] : [0.7, 3.4, 6.2, 9.0, 11.8, 14.6, 17.4, 24.0].filter((x) => x < length)) for (const s of [1, -1]) for (let k = 0; k < 6; k++) roofStrip(m, X, s, "greenSeam", k, d, d + 0.014, 0.004);
  });
  m.scope("aerials", () => {
    for (const d of end ? [5.0, 10.1] : [4.8, 13.2]) {
      const r = (q: number): Ring => ngon(8, q, 0, X(d), 0);
      m.loft("aerial", r(0.14), BODY.C - 0.02, r(0.07), BODY.C + 0.06, true);
    }
  });
  if (end) m.scope("nose joint", () => {
    // a flange behind the joint, where the nose's facets meet the car's
    const e = Math.sign(X(0) - X(1)), crown = 3.45, ring: Pt[] = SIDE.slice(0, 7).map((p): Pt => [p[0], p[1]]), tris: Vec3[] = [];
    for (let k = 1; k <= 8; k++) { const a = (k / 8) * (Math.PI / 2); ring.push([BODY.S + (crown - BODY.S) * Math.sin(a), BODY.W * BODY.lean * Math.max(0, Math.cos(a))]); }
    for (const s of [1, -1]) for (let i = 0; i + 1 < ring.length; i++) {
      const [[y0, z0], [y1, z1]] = [ring[i]!, ring[i + 1]!], o = 1.8;
      const at = (y: number, z: number, q: number): Vec3 => [X(0.004), o + (y - o) * q, s * z * q];
      const [a, b, c, d] = [at(y0, z0, 1.0004), at(y1, z1, 1.0004), at(y1, z1, 0.96), at(y0, z0, 0.96)];
      tris.push(a, b, c, a, c, d);
    }
    m.facets("green", tris, [e, 0, 0]);
  });
}

/** The two tall grey screens beside the pantograph (photo-e5-u2.jpg): 8 m long at the roof's edge, 3.2 m at the top, 0.9 m over the roof; the insulators and the line between them. */
export function pantographScreens(m: MeshBuilder, x: number, C: number): void {
  const Y0 = C - 0.45, Y1 = 4.46, foot = 3.1, top = 1.5;
  m.scope("screens", () => {
    for (const s of [1, -1]) {
      // inner and outer faces lean in, the ends slope up in one line from the roof
      const at = (px: number, y: number, z: number): Vec3 => [x + px, y, s * z], q = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
      const [o0, o1, i0, i1] = [1.44, 1.35, 1.24, 1.27], ym = 3.62, zm = 1.425;
      const [a, b, c, d] = [at(-foot - 0.9, Y0, o0), at(foot + 0.9, Y0, o0), at(foot, ym, zm), at(-foot, ym, zm)];
      const [t0, t1, u0, u1] = [at(-top, Y1, o1), at(top, Y1, o1), at(-top, Y1, i1), at(top, Y1, i1)];
      const [f0, f1] = [at(-foot - 0.6, Y0, i0), at(foot + 0.6, Y0, i0)];
      q("screen", a, b, c, d, [0, 0, s]);
      q("screen", d, c, t1, t0, [0, 0.05, s]);
      q("screen", f0, f1, u1, u0, [0, 0, -s]);
      q("screen", t0, t1, u1, u0, [0, 1, 0]);
      for (const [k, p, r, t, u, f] of [[-1, a, d, t0, u0, f0], [1, b, c, t1, u1, f1]] as const) m.facets("screen", [p, r, f, r, t, u, r, u, f], [k, 0.8, 0]);
    }
  });
  const post = (px: number, z: number, h: number): void => {
    m.rod("grey", [px, C - 0.06, z], [px, C + 0.05, z], 0.08, 8);
    for (let k = 0; k < 3; k++) m.rod("insulator", [px, C + 0.06 + k * 0.07, z], [px, C + 0.1 + k * 0.07, z], 0.075, 8);
    m.rod("insulator", [px, C + 0.04, z], [px, C + h, z], 0.04, 6);
  };
  m.scope("roof line", () => {
    for (const px of [x + 2.1, x + 3.1]) post(px, 0.42, 0.3);
    m.rod("pantograph", [x + 3.15, C + 0.31, 0.42], [x + 1.2, C + 0.31, 0.42], 0.02, 6);
    block(m, "grey", x + 2.3, x + 2.95, C - 0.08, C + 0.13, -0.65, -0.15);
  });
}

/** The car's half of the joints at its inner ends: the coupler's dark gap, the black damper box across the seam. */
function joints(m: MeshBuilder, X: At, end: boolean, length: number): void {
  m.scope("joints", () => {
    for (const [d, w] of [[0, -1], [length, 1]] as Pt[]) {
      if (end && w < 0) continue;
      const [a, b] = [X(d), X(d + w * 0.245)], [x0, x1] = [Math.min(a, b), Math.max(a, b)];
      block(m, "under", x0, x1, 0.3, 0.86, -1.25, 1.25);
      const [p, q] = [X(d - w * 0.32), X(d + w * 0.245)];
      for (const s of [1, -1]) block(m, "damperBox", Math.min(p, q), Math.max(p, q), 0.8, 1.0, ...side(s, 1.5, 1.634));
    }
  });
}

/** Everything a body carries besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }, mark: Mark): void {
  const rear = car.rearEndCar === true, own = car.end ? (rear ? REAR_END_CAR : END_CAR) : MIDDLE_CAR;
  // the end car's leading bogie stands under the nose, in a box of its own
  skirts(m, X, car.length, car.trucks.filter((d) => d > 0));
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, { end: car.end, rear, length: car.length }, own, mark));
  joints(m, X, car.end, car.length);
  m.scope("roof", () => roof(m, X, car.end, car.length));
}

// ---------------------------------------------------------------------------
// the bogie behind the skirts: a welded frame with drooped side beams, coil springs over the axle
// boxes, air springs, a yaw damper along the beam, disc-braked 0.86 m wheels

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
      const top: Pt[] = [[0, 0.6], [0.5, 0.62], [0.85, 0.86], [half + 0.3, 0.88], [half + 0.42, 0.8]];
      const low: Pt[] = [[0, 0.36], [0.55, 0.38], [0.9, 0.66], [half + 0.3, 0.7], [half + 0.42, 0.68]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const [t, l] = [at(top), at(low)], x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.06)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.06));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.19, Math.PI / 8, x, ay), side(s, 0.88, 1.1));
          extrude(m, "steel", "z", ngon(8, 0.11, 0, x, ay), side(s, 1.1, 1.13));
          const arm: Ring = [[x - e * 0.05, ay - 0.12], [x - e * 0.05, ay + 0.12], [xc + e * 0.62, 0.56], [xc + e * 0.62, 0.4]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.93, 1.03));
        });
        m.scope("primary suspension", () => {
          m.prism("spring", ngon(8, 0.11, Math.PI / 8, x, s * 0.98), 0.62, 0.72);
          m.rod("damper", [x + e * 0.24, 0.42, s * 1.1], [x + e * 0.24, 0.84, s * 1.1], 0.035, 6);
        });
        // the brake's caliper inside the wheel's rim
        block(m, "spring", ...(e > 0 ? [x - 0.6, x - 0.48] : [x + 0.48, x + 0.6]) as [number, number], 0.4, 0.6, ...side(s, 0.68, 0.88));
      }
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.6, 0.72, s * 1.11], [xc + 0.1, 0.72, s * 1.11], 0.05, 8);
        m.rod("steel", [xc + 0.1, 0.72, s * 1.11], [xc + 0.62, 0.72, s * 1.11], 0.03, 6);
        for (const dx of [-0.6, 0.62]) block(m, "bogieFrame", xc + dx - 0.05, xc + dx + 0.05, 0.56, 0.78, ...side(s, 1.05, 1.16));
      });
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, 0.4, 0.6, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.cap("spring", ngon(12, 0.27, 0, xc, s * 0.85), 0.6, false);
      m.prism("spring", ngon(12, 0.27, 0, xc, s * 0.85), 0.6, 0.7);
      m.loft("rubberSpring", ngon(12, 0.27, 0, xc, s * 0.85), 0.7, ngon(12, 0.31, 0, xc, s * 0.85), 0.85, false);
      m.prism("spring", ngon(12, 0.31, 0, xc, s * 0.85), 0.85, 0.87);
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
