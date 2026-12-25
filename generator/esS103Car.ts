// The AVE S-103's cars behind the nose (esS103Nose.ts): the ICE 3's body, doors, skirts and bogies
// (deIce3Car.ts), and the S-103's own window fields, which end sooner on the train's right side where the end
// car carries "renfe AVE", its louvres, its low air-conditioning units with the long front ramp and the short
// steep dome. Places on the end car are read with the cameras fitted to the photographs at Figueres (left
// side) and InnoTrans (photo-velaro-e-car.jpg, right side), those on the second car along the train at
// Figueres (assets/renfe-s103/SOURCES.md). Body d runs from the coach body's front end, the end car's 7.75 m
// behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import type { MeshBuilder } from "./meshBuilder.ts";
import { sideLettering, type SliceBody } from "./sliceBody.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { At } from "./cnCrh380clSkin.ts";
import { pantographGear, rect, well } from "./cnCrh3cCar.ts";
import { BODY, JOIN, NARROW, yawDamper } from "./deIce3Nose.ts";
import { PURPLE } from "./esS103Nose.ts";
import { aerials, DOOR, END_DOOR, halfWell, MID_BODY, paint, roofY, skirtMarks, skirts } from "./deIce3Car.ts";
import { renfeAve } from "./esS103Marks.ts";

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];

/** An intermediate car's doors: the front one stands 0.3 m further back than the ICE 3's. */
export const MID_DOORS: readonly Pt[] = [[0.72, 1.82], [MID_BODY - 1.52, MID_BODY - 0.42]];

/** The panes' heights and the thin dark edge round them. */
export const PANE_Y: Pt = [1.974, 2.788];
export const FIELD_Y: Pt = [1.956, 2.806];
/** The window fields and the panes in them, flush, a thin dark line between two. */
const END_LEFT: Pt = tip(10.6, 22.42), END_RIGHT: Pt = tip(10.6, 21.05), MID_FIELD: Pt = [4.42, 22.45];
const panesOf = (edges: readonly number[]): Pt[] => edges.slice(1).map((d, i): Pt => [Math.round((edges[i]! + 0.014) * 1e4) / 1e4, Math.round((d - 0.014) * 1e4) / 1e4]);
export const END_LEFT_WINDOWS: readonly Pt[] = panesOf([10.62, 11.23, 12.82, 13.32, 14.9, 15.41, 16.91, 17.49, 19.02, 19.52, 21.06, 21.58, 22.4].map((d) => d - JOIN));
export const END_RIGHT_WINDOWS: readonly Pt[] = panesOf([10.62, 11.23, 12.88, 13.38, 14.8, 15.3, 16.8, 17.33, 18.82, 19.31, 21.03].map((d) => d - JOIN));
export const MID_WINDOWS: readonly Pt[] = panesOf([4.44, 6.03, 6.49, 8.08, 8.54, 10.13, 10.59, 12.18, 12.64, 14.23, 14.69, 16.28, 16.74, 18.33, 18.79, 20.38, 20.84, 22.43]);

/** "renfe" over "AVE" on both sides, d the middle of the word, y its foot line; reading forward on the right, back on the left. */
function sideMark(m: MeshBuilder, X: At, s: number, d: number, y: number, h: number): void {
  const way = Math.sign(X(0) - X(1)) * s;
  m.scope("renfe mark", () => { for (const [mat, quads] of renfeAve(h)) for (const q of quads) paint(m, X, s, mat, (way > 0 ? [...q].reverse() : q).map(([x, v]): Pt => [d - way * x, y + v]), 0.005); });
}

/** The gutter over each door, the leaf's head over the shoulder on the roof's arc, its fine joints down the side. */
function doorEdges(m: MeshBuilder, X: At, s: number, doors: readonly Pt[]): void {
  m.scope("gutters", () => {
    for (const [a, b] of doors) {
      paint(m, X, s, "hatchSeam", rect(a - 0.2, b + 0.2, 3.56, 3.6), 0.02);
      paint(m, X, s, "white", rect(a + 0.025, b - 0.025, DOOR[1] - 0.034, DOOR[1] + 0.03), 0.014);
      for (const r of [rect(a, a + 0.025, DOOR[1], 3.545), rect(b - 0.025, b, DOOR[1], 3.545)]) paint(m, X, s, "rubber", r, 0.006);
      for (const q of [a, b - 0.025]) paint(m, X, s, "rubber", rect(q, q + 0.025, DOOR[0], DOOR[1]), 0.031);
    }
  });
}

/**
 * An air-conditioning unit, d0 the foot of its bowed front ramp on the crown: the ramp widening to the full
 * width, the flat top with its plate of slats, the steep rear end, the dark intakes in its sides on the train's
 * left (places `intakes` behind the foot), its foot's dark line.
 */
function airUnit(m: MeshBuilder, X: At, d0: number, left: number, intakes: readonly Pt[]): void {
  // [from the front, height over the crown, half width of the top, of the foot]
  const S: ReadonlyArray<readonly [number, number, number, number]> = [[0, -0.012, 0.03, 0.12], [0.5, 0.06, 0.24, 0.5], [1.1, 0.15, 0.44, 0.76], [1.75, 0.19, 0.56, 0.88], [2.9, 0.195, 0.56, 0.88], [4.3, 0.18, 0.56, 0.88], [5.0, -0.02, 0.48, 0.74]];
  const foot = (f: number): number => roofY(f) - 0.02;
  const side = (i: number, t: number, k: number, s: number, lift: number): Vec3 => {
    const [p, q] = [S[i]!, S[i + 1]!], mix = (n: 0 | 1 | 2 | 3): number => p[n] + (q[n] - p[n]) * t, [d, h, w, f] = [mix(0), mix(1), mix(2), mix(3)], y0 = foot(f), y1 = BODY.C + h;
    return [X(d0 + d), y1 + (y0 - y1) * k + lift * 0.8, s * (w + (f - w) * k + lift * 0.6)];
  };
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  m.scope("air unit", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < S.length; i++) {
        const [p, q] = [S[i]!, S[i + 1]!], up = (z: number, r: typeof p): Vec3 => [X(d0 + r[0]), BODY.C + r[1], s * z];
        quad("roofG", up(0, p), up(0, q), up(q[2], q), up(p[2], p), [0, 1, 0]);
        quad("roofG", side(i, 0, 0, s, 0), side(i, 1, 0, s, 0), side(i, 1, 1, s, 0), side(i, 0, 1, s, 0), [0, 1, s]);
      }
      // the plate of slats across the top
      const flat = (d: number, z: number, lift: number): Vec3 => { const i = d < 2.9 ? 3 : 4, [p, q] = [S[i]!, S[i + 1]!], t = (d - p[0]) / (q[0] - p[0]); return [X(d0 + d), BODY.C + p[1] + (q[1] - p[1]) * t + lift, s * z]; };
      quad("slatGrey", flat(2.92, 0, 0.006), flat(4.22, 0, 0.006), flat(4.22, 0.5, 0.006), flat(2.92, 0.5, 0.006), [0, 1, 0]);
      for (let i = 0; i < 6; i++) { const d = 3.0 + i * 0.2; quad("louvreDark", flat(d, 0, 0.012), flat(d + 0.09, 0, 0.012), flat(d + 0.09, 0.46, 0.012), flat(d, 0.46, 0.012), [0, 1, 0]); }
      // the seam over its foot, and the intakes between their ribs
      for (const i of [3, 4]) quad("hatchSeam", side(i, 0, 0.86, s, 0.006), side(i, 1, 0.86, s, 0.006), side(i, 1, 0.94, s, 0.006), side(i, 0, 0.94, s, 0.006), [0, 1, s]);
      if (s === left) for (const [a, b] of intakes) {
        const on = (d: number, k: number): Vec3 => (d < 2.9 ? side(3, (d - 1.75) / 1.15, k, s, 0.007) : side(4, (d - 2.9) / 1.4, k, s, 0.007));
        quad("louvreDark", on(a, 0.1), on(b, 0.1), on(b, 0.72), on(a, 0.72), [0, 1, s]);
      }
    }
  });
}
/** The black rubber on the body's end round the joint, on its section from the ledge over the roof. */
function endRim(m: MeshBuilder, X: At, d: number, way: number): void {
  const n = 8, half: Pt[] = [[BODY.W * BODY.wa, BODY.A], [BODY.W, BODY.Y]];
  for (let i = 0; i <= n; i++) { const a = (i / n) * (Math.PI / 2), q = 2 / BODY.roofPower; half.push([BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q, BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q]); }
  const x = X(d + way * 0.004), on = ([z, y]: Pt, k: number, s: number): Vec3 => [x, 2 + (y - 2) * k, s * z * k], e = Math.sign(X(1) - X(0)) * way;
  for (const s of [1, -1]) for (let i = 0; i + 1 < half.length; i++) {
    const [a, b] = [half[i]!, half[i + 1]!];
    m.facets("rubber", [on(a, 0.998, s), on(b, 0.998, s), on(b, 0.94, s), on(a, 0.998, s), on(b, 0.94, s), on(a, 0.94, s)], [e, 0, 0]);
  }
}
/** The pair of small vents at the shoulder beside a unit. */
function vents(m: MeshBuilder, X: At, s: number, d: number): void {
  paint(m, X, s, "louvreBar", rect(d, d + 1.2, 3.47, 3.65), 0.006);
  for (const [a, b] of [[0.08, 0.36], [0.44, 1.12]] as const) for (const y of [3.49, 3.575]) paint(m, X, s, "louvreDark", rect(d + a, d + b, y, y + 0.06), 0.01);
}
/** The dome is shorter and steeper than the ICE 3's: the kit's one drawn together behind its highest part. */
const shortDome = (X: At): At => (d) => X(d < 18.55 ? 18.55 - (18.55 - d) * 0.45 : d);

/** Everything the bodies carry besides the kit's own; `turned` an intermediate car standing the other way round; `roof` with the pantograph's well, the low half behind it, or neither. */
export function s103Fittings(m: MeshBuilder, b: SliceBody, X0: At, car: { readonly end: boolean; readonly length: number; readonly trucks: readonly number[] }, turned = false, roof: "well" | "half" | "plain" = "well"): void {
  const L = car.length, X: At = turned ? (d) => X0(L - d) : X0;
  // the end car's leading bogie stands under the nose, in a bay of its own
  const trucks = car.trucks.filter((d) => d > 0).map((d) => (turned ? L - d : d)).sort((p, q) => p - q);
  skirts(m, X, L, trucks);
  for (const d of trucks) yawDamper(m, X, d);
  m.scope("end rims", () => { if (!car.end) endRim(m, X, 0, -1); endRim(m, X, L, 1); });
  const doors = car.end ? [END_DOOR] : roof === "well" ? MID_DOORS : [MID_DOORS[0]!], front = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    // the train's left side seen from its cab, or this car's own front
    const left = s * front < 0;
    m.scope("window field", () => paint(m, X, s, "darkField", rect(...(car.end ? (left ? END_LEFT : END_RIGHT) : MID_FIELD), FIELD_Y[0], FIELD_Y[1]), 0.003));
    m.scope("skirt marks", () => {
      skirtMarks(m, X, s, L, car.end
        ? { joints: [11.55, 13.3, 15.6, 20.12, 22.64].map((d) => d - JOIN), seams: [9.9, 15.0, 16.6].map((d) => d - JOIN), louvres: left ? [tip(10.41, 11.47), tip(11.55, 12.31), tip(12.44, 13.22), tip(17.66, 18.68)] : [tip(10.34, 11.35), tip(11.5, 12.17), tip(18.92, 19.93)], slits: [] }
        : { joints: [6.6, 9.2, 11.8, 14.6, 17.6], seams: [7.4, 13.4, 15.2], louvres: left ? [[8.08, 9.46], [9.7, 10.42], [10.75, 11.37], [11.64, 12.54], [15.98, 17.1]] : [[5.75, 6.75], [16.9, 17.9]], slits: [] });
      // the ledge's open joint with its clamp
      const d = car.end ? 17.5 - JOIN : 6.85;
      paint(m, X, s, "louvreDark", rect(d - 0.045, d + 0.045, 0.727, 0.943), 0.009);
    });
    // the kit paints its bands over the widest line only: the purple under it, between the doors
    m.scope("purple foot", () => { let from = car.end ? -0.015 : 0; for (const [a, b] of [...doors, [L, L] as Pt]) { paint(m, X, s, "purple", rect(from, a, PURPLE[0], BODY.Y + 0.006), 0.003); from = b; } });
    doorEdges(m, X, s, doors);
    for (const [p, q] of doors) {
      const e = q < L / 2 ? 1 : -1, d = e > 0 ? q : p;
      paint(m, X, s, "hatchSeam", rect(Math.min(d + e * 0.1, d + e * 0.13), Math.max(d + e * 0.1, d + e * 0.13), 1.46, 1.74), 0.006);
    }
    // the small red signs under the windows
    for (const d of car.end ? [20.3 - JOIN] : [9.55, 15.8]) paint(m, X, s, "signRed", rect(d - 0.07, d + 0.07, 1.8, 1.84), 0.006);
    if (car.end) {
      sideMark(m, X, s, (left ? 24.0 : 23.35) - JOIN, 2.44, 0.25);
      // the body's joint behind the windows
      paint(m, X, s, "seam", rect(22.95 - JOIN, 22.963 - JOIN, 1.62, 3.5), 0.005);
    } else {
      sideMark(m, X, s, 3.55, 2.62, 0.17);
      sideLettering(m, b, X0, s, "9-103 019", turned ? L - 12.45 : 12.45, 1.03, 0.075, "lettering", 0.004, 0.011);
    }
    vents(m, X, s, car.end ? 21.45 - JOIN : 3.0);
  });
  m.scope("roof", () => {
    if (car.end) {
      airUnit(m, X, 19.85 - JOIN, -front, [[3.12, 3.6], [3.66, 4.13]]);
      aerials(m, X, [10.6, 13.2, 15.8].map((d) => d - JOIN));
      return;
    }
    airUnit(m, X, 0.06, -front, [[2.55, 2.88], [2.94, 3.32]]);
    if (roof === "well") { well(m, shortDome(X), NARROW, "roofG"); pantographGear(m, X); return; }
    if (roof === "half") m.scope("half well", () => well(m, (d) => halfWell(X)(d), NARROW, "roofG"));
    airUnit(m, X, MID_BODY - 5.3, -front, [[3.12, 3.6], [3.66, 4.13]]);
  });
}
