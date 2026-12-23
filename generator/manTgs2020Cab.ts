// The MAN TGS 18.480's cab: the 2020 face on the narrow, long TN cab, with camera arms in place
// of mirrors (docs/models/trucks.md), drawn on painted skins (truckSkin.ts) for the cistern
// semi-truck (manTgsTanker.ts). Metres, +X forward, +Z right; `x` is measured from the front axle.
//
// Measured on assets/cistern-semi-truck/cistern-truck-1.png through a camera solved from the wheel
// rims (axles 0 and -3.6 m, the maker's wheelbase and 1.475 m overhang), the 520 mm number plate and
// ten pairs of points mirrored about the centre line, mostly within 2 px (a pixel is about 5 mm):
// - cowl foot 1.86 m (z 0.92, x 1.35), glass from 1.95; visor 2.70 to 2.93 (z 0.99); roof lamps 3.03
//   (z 0.86), roof 3.2 m over the corners and 3.28 at the crown; gutter 2.785; back wall x -0.78;
// - door seam x 0.10, window sill 2.14 m to x 0.42, falling to 2.01 at 0.80; head 2.67; the blind
//   black panel behind it x -0.18 to 0.27; locker x -0.58 to -0.03, 1.44 to 1.99 m;
// - chrome bow 1.63 m (z 0.65) and 1.585 (z 0.75), badge down to 1.488; grille 1.14 (z 0.69), 1.01
//   (z 0.63) and its foot 0.735 (z 0.54); MAN letters 1.253 to 1.365 m, 0.60 m long;
// - corner vane from 1.68 (z 0.95) to 1.29 (z 0.86) and 1.14 (z 0.70); its foot 1.19;
// - bumper 0.27 to 1.12 m; lamps 0.93 (z 0.78), 0.756 (z 0.73), 0.79 to 0.953 (z 1.14, x 1.25); fog
//   recess 0.655 (z 0.67) to 0.445; intake 0.44 to 0.62 (z 0.52); plate 0.64 to 0.75;
// - arch top 1.40, opening radius 0.61; camera arms' tips 2.90 m up, z 1.42, x 0.83.

import type { Vec3 } from "./meshCore.ts";
import type { Ring } from "./meshBuilder.ts";
import { archEdge } from "./manTgsCab.ts";
import { strokeText } from "./strokeFont.ts";
import { ord, type Kit } from "./truckKit.ts";
import { bothSides, cabFrontSkin, capSkin, closeSkin, decal, layOn, offsetSkin, paintedSkin, raisedPanel, sideT, type CabFront, type Field, type Pt, type Skin } from "./truckSkin.ts";

/** The nose ahead of the front axle, the cab's back wall behind it. */
export const NOSE = 1.475;
export const CAB_BACK = -0.78;

const UPPER: CabFront = {
  u: [[1.15, 0.0], [1.6, 0.005], [1.86, 0.05], [2.72, 0.265], [2.94, 0.325], [3.08, 0.4], [3.19, 0.55], [3.28, 0.95]],
  hw: [[1.15, 1.11], [1.6, 1.125], [1.86, 1.12], [2.72, 1.075], [2.94, 1.05], [3.08, 1.005], [3.19, 0.9], [3.28, 0.62]],
  round: [[1.15, 0.36], [1.86, 0.4], [2.72, 0.56], [2.94, 0.62], [3.08, 0.72], [3.19, 0.9], [3.28, 1.3]],
  back: NOSE - CAB_BACK, bow: 0.045, flat: 0.86, corner: 0.34, ys: [1.15, 1.6, 1.86, 2.72, 2.94, 3.08, 3.19, 3.28],
};
const BUMPER: CabFront = {
  u: [[0.27, 0.12], [0.335, 0.03], [0.44, 0.005], [0.62, 0.02], [0.96, 0.02], [1.12, 0.06]],
  hw: [[0.27, 1.195], [0.44, 1.235], [0.96, 1.235], [1.12, 1.215]],
  round: [[0.27, 0.5], [1.12, 0.5]],
  back: NOSE - 0.74, bow: 0.035, flat: 0.8, corner: 0.43, ys: [0.27, 0.335, 0.62, 0.96, 1.12],
};

/** The skin's `t` where coordinate `axis` of its point passes `v` at height y, between two bounds (growing or falling). */
function find(s: Skin, axis: number, v: number, y: number, t0: number, t1: number): number {
  const up = s.at(t1, y)[axis]! > s.at(t0, y)[axis]!;
  let lo = t0;
  let hi = t1;
  for (let i = 0; i < 26; i++) {
    const mid = (lo + hi) / 2;
    if (s.at(mid, y)[axis]! < v === up) lo = mid;
    else hi = mid;
  }
  return Math.round(((lo + hi) / 2) * 1e5) / 1e5;
}

const mirrored = (pts: readonly Pt[], s: number): Pt[] => pts.map(([t, y]): Pt => [t * s, y]);
const rect = (t0: number, t1: number, y0: number, y1: number): Pt[] => [[t0, y0], [t1, y0], [t1, y1], [t0, y1]];

/** Lettering on a skin seen from ahead, centred on t 0. */
function word(k: Kit, mat: string, s: Skin, text: string, y0: number, h: number, w: number, gap: number, by: number, bar: number): void {
  const o = offsetSkin(s, by);
  const half = (text.length * w + (text.length - 1) * gap) / 2;
  k.m.facets(mat, strokeText(text, half, y0, h, w, gap, true, bar).map(([t, y]) => o.at(t, y)), [1, 0, 0]);
}

/** The whole cab, `o` metres of the model ahead of the front axle's x 0. */
export function manTgs2020Cab(k: Kit, o: number): void {
  const X = (x: number): number => o + x;
  const up = cabFrontSkin(X(NOSE), UPPER);
  /** A point of the side at x (from the front axle). */
  const S = (x: number, y: number): Pt => [sideT(UPPER, NOSE - x, y), y];
  /** A point of the front, z off the centre line. */
  const F = (z: number, y: number): Pt => [Math.sign(z) * find(up, 2, Math.abs(z), y, 0, 1.19), y];
  
  const fields: Field[] = [
    // the cowl and the screen's black rim, the screen up behind the visor
    { mat: "trim", pts: [F(-0.9, 1.86), F(0.9, 1.86), F(0.965, 2.0), F(0.945, 2.93), F(-0.945, 2.93), F(-0.965, 2.0)] },
    { mat: "glass", pts: [F(-0.9, 1.965), F(0.9, 1.965), F(0.935, 2.02), F(0.92, 2.86), F(-0.92, 2.86), F(-0.935, 2.02)] },
    // the window in its black frame, the sill stepping down; the blind panel behind it
    ...bothSides("seam", [S(-0.18, 2.31), S(-0.02, 2.115), S(0.42, 2.115), S(0.42, 2.7), S(-0.13, 2.7)]),
    ...bothSides("seam", [S(0.42, 2.115), S(0.8, 1.975), S(1.1, 1.975), S(0.985, 2.7), S(0.42, 2.7)]),
    ...bothSides("glass", [S(0.3, 2.145), S(0.43, 2.145), S(0.43, 2.67), S(0.3, 2.67)]),
    ...bothSides("glass", [S(0.43, 2.145), S(0.81, 2.005), S(1.07, 2.005), S(0.965, 2.67), S(0.43, 2.67)]),
  ];
  k.m.scope("cab shell", () => {
    paintedSkin(k, up, "cab", fields);
    capSkin(k, "seam", up, 1.15, false);
    capSkin(k, "cab", up, 3.28, true);
    closeSkin(k, "cab", up);
    // the grille's upper half under the bow, the slot between the front and the corner vane
    decal(k, "grille", up, [F(-0.69, 1.15), F(0.69, 1.15), F(0.752, 1.585), F(0.64, 1.63), F(-0.64, 1.63), F(-0.752, 1.585)]);
    for (const s of [-1, 1]) {
      layOn(k, "seam", up, mirrored([F(0.7, 1.178), F(0.89, 1.263), F(0.875, 1.285), F(0.7, 1.205)], s), 0.012);
      layOn(k, "seam", up, mirrored([F(0.89, 1.263), F(0.985, 1.7), F(0.955, 1.7), F(0.875, 1.285)], s), 0.012);
    }
  });
  k.m.scope("side panels", () => {
    const w = 0.006;
    for (const s of [-1, 1]) {
      const line = (xa: number, ya: number, xb: number, yb: number): void => layOn(k, "seam", up, mirrored([S(xa - w, ya), S(xa + w, ya), S(xb + w, yb), S(xb - w, yb)], s), 0.011);
      const flat = (x0: number, x1: number, y: number): void => layOn(k, "seam", up, mirrored([S(x0, y - w), S(x1, y - w), S(x1, y + w), S(x0, y + w)], s), 0.008);
      // the door's seams, ahead and behind
      line(0.1, 1.42, 0.1, 1.52);
      line(0.1, 1.73, 0.1, 2.1);
      line(1.17, 1.21, 1.15, 1.82);
            // the locker's outline, the waist line through it
      line(-0.56, 1.44, -0.56, 1.98);
      line(-0.04, 1.44, -0.04, 1.98);
      flat(-0.55, -0.05, 1.985);
      flat(-0.55, -0.05, 1.435);
      flat(-0.76, -0.575, 1.705);
      flat(-0.545, -0.055, 1.705);
      // the three ribs pressed into the rear corner
      for (const y of [2.13, 2.36, 2.59]) raisedPanel(k, up, "cab", mirrored([S(-0.77, y - 0.026), S(-0.33, y - 0.026), S(-0.3, y + 0.02), S(-0.77, y + 0.02)], s), 0.024, 0.035);
      // the door handle in its black cup
      raisedPanel(k, up, "trim", mirrored([S(0.115, 1.535), S(0.25, 1.535), S(0.29, 1.6), S(0.25, 1.7), S(0.115, 1.7)], s), 0.022, 0.03);
      // the rain gutter, the bright front end of the roof's shoulder over it
      raisedPanel(k, up, "seam", mirrored([S(-0.775, 2.765), S(0.98, 2.765), S(0.98, 2.8), S(-0.775, 2.8)], s), 0.022, 0.035);
      // the vane at the corner, standing off the front
      raisedPanel(k, up, "cab", mirrored([F(0.895, 1.21), S(1.12, 1.21), S(1.12, 1.7), F(0.985, 1.7), F(0.895, 1.263)], s), 0.024, 0.04);
      // the cover where the mirror's foot would be
      const foot = S(1.02, 1.9)[0];
      raisedPanel(k, up, "trim", mirrored([[foot - 0.17, 1.83], [foot + 0.05, 1.825], [foot + 0.055, 1.93], [foot - 0.06, 1.955], [foot - 0.17, 1.9]], s), 0.045, 0.06);
      k.m.facets("chrome", strokeText("TGS", X(s > 0 ? 0.17 : 0.36), 1.83, 0.052, 0.05, 0.02, s < 0, 0.011).map(([a, b]): Vec3 => [a, b, s * 1.129]), [0, 0, s]);
    }
  });
  frontFittings(k, up, F);
  k.m.scope("visor and roof", () => {
    // the dark visor across the screen's head, round the corners, on its brackets
    const at = (z: number, y: number): Pt => F(z, y);
    raisedPanel(k, up, "art2", [at(-0.97, 2.7), at(0.97, 2.7), at(0.965, 2.93), at(-0.965, 2.93)], 0.075, 0.08);
    for (const z of [-0.8, -0.27, 0.27, 0.8]) layOn(k, "hub", up, [F(z - 0.03, 2.895), F(z + 0.03, 2.895), F(z + 0.03, 2.925), F(z - 0.03, 2.925)], 0.08);
    for (const s of [-1, 1]) {
      layOn(k, "seam", up, mirrored([F(0.77, 3.012), F(0.88, 3.012), F(0.88, 3.05), F(0.77, 3.05)], s), 0.014);
      layOn(k, "marker", up, mirrored([F(0.785, 3.022), F(0.865, 3.022), F(0.865, 3.04), F(0.785, 3.04)], s), 0.02);
      // an aerial on its foot over each corner
      k.cylY("seam", X(0.72), s * 0.5, 3.2, 3.3, 0.03, 6);
      k.rod("seam", [X(0.72), 3.29, s * 0.5], [X(0.62), 3.62, s * 0.5], 0.008, 3);
    }
  });
  for (const s of [-1, 1]) k.m.scope(s > 0 ? "right camera arm" : "left camera arm", () => {
    // the arm from the pillar's head outwards, its thicker foot, the camera at the tip
    k.slab("trim", [[X(1.12), 2.71, s * 1.03], [X(1.2), 2.71, s * 0.98], [X(1.17), 2.88, s * 0.97], [X(1.05), 2.9, s * 1.02]], [0, 0, s * 0.055]);
    k.rod("trim", [X(1.1), 2.86, s * 1.0], [X(1.0), 2.885, s * 1.2], 0.045, 6);
    k.rod("trim", [X(1.01), 2.885, s * 1.18], [X(0.86), 2.9, s * 1.36], 0.034, 6);
    const [z0, z1] = ord(s * 1.3, s * 1.43);
    k.blk("trim", X(0.79), X(0.9), 2.85, 2.94, z0, z1);
    k.blk("seam", X(0.775), X(0.79), 2.87, 2.92, ...ord(s * 1.325, s * 1.405));
  });
  // what fills the gap between the bumper and the cab
  k.blk("grille", X(1.0), X(1.435), 1.09, 1.16, -0.66, 0.66);
  k.blk("seam", X(0.75), X(1.23), 1.1, 1.165, -1.05, 1.05);
  bumper(k, X);
  sideGear(k, X);
}

/** The chrome bow with its lion, MAN, the grille's slats, the wipers and their handles. */
function frontFittings(k: Kit, up: Skin, F: (z: number, y: number) => Pt): void {
  k.m.scope("bow and badge", () => {
    for (const s of [-1, 1]) {
      raisedPanel(k, up, "chrome", mirrored([F(0.1, 1.572), F(0.735, 1.572), F(0.755, 1.59), F(0.645, 1.634), F(0.1, 1.634)], s), 0.026, 0.035);
      layOn(k, "steel", up, mirrored([F(0.17, 1.574), F(0.728, 1.574), F(0.742, 1.592), F(0.17, 1.594)], s), 0.031);
    }
    // the badge's chrome shield, its dark field, the lion walking to the viewer's right
    raisedPanel(k, up, "chrome", [[-0.083, 1.486], [0.083, 1.486], [0.145, 1.62], [0.138, 1.634], [-0.138, 1.634], [-0.145, 1.62]], 0.034, 0.04,
      [{ mat: "seam", pts: [[-0.068, 1.508], [0.068, 1.508], [0.115, 1.618], [-0.115, 1.618]] }]);
    const lion: ReadonlyArray<readonly Pt[]> = [
      [[0.05, 1.555], [0.056, 1.575], [-0.018, 1.588], [-0.026, 1.56]],
      [[-0.008, 1.57], [0.0, 1.598], [-0.024, 1.607], [-0.048, 1.596], [-0.04, 1.574]],
      [[0.066, 1.52], [0.036, 1.52], [0.03, 1.56], [0.055, 1.566]],
      [[-0.022, 1.52], [-0.042, 1.52], [-0.032, 1.566], [-0.01, 1.566]],
    ];
    lion.forEach((p, i) => layOn(k, "chrome", up, p, 0.038 + i * 0.002));
    word(k, "chrome", up, "MAN", 1.256, 0.108, 0.172, 0.038, 0.012, 0.04);
  });
  k.m.scope("wipers", () => {
    const w = offsetSkin(up, 0.03);
    const h = offsetSkin(up, 0.02);
    for (const t of [-0.55, 0.56]) {
      k.rod("seam", h.at(t - 0.19, 1.915), h.at(t + 0.19, 1.915), 0.02, 5);
      layOn(k, "steel", up, rect(t + 0.14, t + 0.2, 1.9, 1.935), 0.045);
    }
    const arms: ReadonlyArray<readonly [Pt, Pt, Pt]> = [[[-0.03, 1.9], [0.17, 2.035], [0.86, 2.05]], [[-0.79, 1.9], [-0.6, 2.035], [0.08, 2.05]]];
    for (const [a, b, c] of arms) {
      k.m.rod("trim", w.at(a[0], a[1]), w.at(b[0], b[1]), 0.016, 3, false);
      k.m.rod("trim", w.at(b[0], b[1]), w.at((b[0] + c[0]) / 2, c[1]), 0.012, 3, false);
      k.m.rod("trim", w.at((b[0] + c[0]) / 2, c[1]), w.at(c[0], c[1]), 0.012, 3, false);
    }
  });
}

/** The bumper: the corners with their slanted lamps, the grille's lower half between them, fog lamps, plate, intake and lip. */
function bumper(k: Kit, X: (x: number) => number): void {
  const b = cabFrontSkin(X(NOSE), BUMPER);
  const end = b.ts[b.ts.length - 1]!;
  const B = (z: number, y: number): Pt => [find(b, 2, z, y, 0, 1.22), y];
  /** A point of the corner and the side at x (from the axle). */
  const C = (x: number, y: number): Pt => [find(b, 0, X(x), y, 0.8, end), y];
  k.m.scope("bumper", () => {
    const lamp: Pt[] = [B(0.735, 0.75), C(1.27, 0.785), C(1.235, 0.955), B(0.79, 0.93)];
    /** Across the lamp from its inner edge (0) to its outer (1), up from its foot. */
    const L = (a: number, c: number): Pt => {
      const [p, q, r, s] = [lamp[0]!, lamp[1]!, lamp[2]!, lamp[3]!];
      const lo: Pt = [p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a];
      const hi: Pt = [s[0] + (r[0] - s[0]) * a, s[1] + (r[1] - s[1]) * a];
      return [lo[0] + (hi[0] - lo[0]) * c, lo[1] + (hi[1] - lo[1]) * c];
    };
    paintedSkin(k, b, "cab", []);
    /** A black area of both corners, each kind at a depth of its own. */
    const dark = (pts: readonly Pt[], by: number): void => { for (const s of [-1, 1]) decal(k, "seam", b, mirrored(pts, s), by); };
    // the grille's lower half
    const half: Pt[] = [B(0.52, 0.735), B(0.56, 0.775), B(0.635, 1.01), B(0.69, 1.12)];
    decal(k, "grille", b, [...half, ...mirrored(half, -1).reverse()]);
    // the fog lamp's recess, the line under the blade, the intake and its slanted ends
    dark([B(0.8, 0.462), C(1.24, 0.462), C(1.27, 0.665), B(0.672, 0.655)], 0.006);
    decal(k, "seam", b, rect(-1.18, 1.18, 0.436, 0.463), 0.004);
    const slant = B(0.52, 0.622);
    decal(k, "seam", b, [[-0.6, 0.462], [0.6, 0.462], slant, [-slant[0], slant[1]]], 0.0075);
    dark([B(0.6, 0.462), B(0.82, 0.462), B(0.62, 0.6), slant], 0.009);
    // the open step under the door, the seam ahead of it, the lamp's housing
    dark([C(1.17, 0.355), C(0.79, 0.355), C(0.79, 0.615), C(1.17, 0.6)], 0.004);
    dark([C(1.196, 0.62), C(1.186, 0.62), C(1.186, 1.12), C(1.196, 1.12)], 0.003);
    dark([L(-0.03, -0.07), L(1.04, -0.07), L(1.04, 1.06), L(-0.03, 1.06)], 0.004);
    capSkin(k, "trim", b, 0.27, false);
    capSkin(k, "seam", b, 1.12, true);
    closeSkin(k, "seam", b);
    for (const s of [-1, 1]) {
      const lay = (mat: string, pts: readonly Pt[], by: number): void => layOn(k, mat, b, mirrored(pts, s), by);
      // the light line up the outer edge and along the foot, the lens cluster, the dark ribbed inner half
      lay("lampHead", [L(0.93, 0.1), L(1.0, 0.0), L(1.0, 0.96), L(0.93, 0.9)], 0.012);
      lay("lampHead", [L(0.02, 0.02), L(0.45, 0.0), L(0.45, 0.13), L(0.08, 0.13)], 0.012);
      lay("lampHead", [L(0.45, 0.0), L(0.99, 0.0), L(0.93, 0.13), L(0.45, 0.13)], 0.012);
      for (const [a0, a1, c0, c1] of [[0.5, 0.68, 0.58, 0.9], [0.72, 0.89, 0.58, 0.9], [0.55, 0.7, 0.24, 0.52], [0.73, 0.89, 0.24, 0.52]] as Array<[number, number, number, number]>) lay("chrome", [L(a0, c0), L(a1, c0), L(a1, c1), L(a0, c1)], 0.008);
      for (const c of [0.3, 0.5, 0.7]) lay("hub", [L(0.1, c), L(0.42, c), L(0.42, c + 0.07), L(0.1, c + 0.07)], 0.008);
      // the fog lamp in its recess
      const g = [B(0.8, 0.53), C(1.3, 0.525), C(1.28, 0.615), B(0.77, 0.61)];
      lay("hub", g, 0.012);
      const [g0, g1, g2, g3] = [g[0]!, g[1]!, g[2]!, g[3]!];
      const mid = (p: Pt, q: Pt, f: number): Pt => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      lay("lampHead", [mid(g0, g1, 0.3), mid(g0, g1, 0.58), mid(g3, g2, 0.58), mid(g3, g2, 0.36)], 0.016);
      // the painted blade under it, bending up to the band beneath the plate
      raisedPanel(k, b, "cab", mirrored([C(1.2, 0.462), C(1.22, 0.505), B(0.83, 0.5), B(0.81, 0.462)], s), 0.03, 0.05);
      raisedPanel(k, b, "cab", mirrored([B(0.81, 0.462), B(0.83, 0.5), B(0.655, 0.655), B(0.605, 0.61)], s), 0.03, 0.05);
      raisedPanel(k, b, "cab", mirrored([B(0.605, 0.61), B(0.655, 0.655), B(0.52, 0.655), B(0.52, 0.622)], s), 0.03, 0.05);
      // the step's tread
      k.blk("alloy", X(0.8), X(1.12), 0.36, 0.385, ...ord(s * 1.0, s * 1.245));
    }
    // the slats across the lower grille, the bright edge round its foot
    const slat = (y: number, w: number, by: number): void => raisedPanel(k, b, "trim", [[-w, y], [w, y], [w + 0.02, y + 0.05], [-w - 0.02, y + 0.05]], by, 0.03);
    slat(0.79, 0.53, 0.02);
    slat(0.875, 0.555, 0.02);
    slat(0.96, 0.58, 0.02);
    raisedPanel(k, b, "grille", [[-0.62, 1.03], [0.62, 1.03], [0.655, 1.11], [-0.655, 1.11]], 0.012, 0.03);
    for (const s of [-1, 1]) decal(k, "seam", b, mirrored(rect(0.03, 0.5, 1.055, 1.09), s), 0.018);
    // the intake's bars
    for (const y of [0.5, 0.55]) decal(k, "hub", b, rect(-0.47, 0.47, y, y + 0.014), 0.012);
    // the notches along the lip
    for (const t of [-0.42, -0.25, -0.08, 0.09, 0.26, 0.41]) layOn(k, "seam", b, rect(t - 0.004, t + 0.004, 0.345, 0.4), 0.004);
    k.blk("trim", X(0.95), X(1.3), 0.23, 0.275, -0.95, 0.95);
  });
  k.m.scope("number plate", () => {
    k.blk("trim", X(1.42), X(1.482), 0.635, 0.758, -0.275, 0.275);
    k.endPanel("plate", 1, X(1.482), -0.26, 0.26, 0.642, 0.752, 0.004, 0.01);
    k.endPanel("canvas", 1, X(1.486), 0.22, 0.257, 0.645, 0.749, 0.003, 0.004);
    k.m.facets("seam", strokeText("M AN 480", 0.2, 0.665, 0.066, 0.036, 0.017, true, 0.011).map(([z, y]): Vec3 => [X(1.49), y, z]), [1, 0, 0]);
  });
}

/** The painted arch over the front wheel, its raised flare and lamp, the step well behind the bumper's side. */
function sideGear(k: Kit, X: (x: number) => number): void {
  for (const s of [-1, 1]) k.m.scope(s > 0 ? "right arch" : "left arch", () => {
    const outer: Pt[] = [[0.745, 0.6], [0.745, 0.86], [0.735, 1.06], [0.62, 1.22], [0.46, 1.345], [0.2, 1.405], [-0.1, 1.405], [-0.45, 1.395], [-0.79, 1.37], [-0.79, 1.02], [-0.72, 0.98]];
    const inner: Pt[] = [[0.6, 0.6], [0.575, 0.7], [0.52, 0.81], [0.44, 0.91], [0.3, 1.02], [0.12, 1.09], [-0.1, 1.09], [-0.3, 1.02], [-0.46, 0.89], [-0.55, 0.75], [-0.58, 0.7]];
    const P = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]): Pt => [X(x), y]);
    // (its hidden inner face is left out)
    for (let i = 0; i + 1 < outer.length; i++) {
      const [a, b, c, d] = [P(outer)[i]!, P(outer)[i + 1]!, P(inner)[i + 1]!, P(inner)[i]!];
      const at = (p: Pt, z: number): Vec3 => [p[0], p[1], s * z];
      const out: Vec3 = [a[0] + b[0] - c[0] - d[0], a[1] + b[1] - c[1] - d[1], 0];
      k.m.facets("cab", [at(a, 0.86), at(b, 0.86), at(b, 1.235), at(a, 0.86), at(b, 1.235), at(a, 1.235)], out);
      k.m.facets("trim", [at(d, 0.86), at(c, 0.86), at(c, 1.235), at(d, 0.86), at(c, 1.235), at(d, 1.235)], [-out[0], -out[1], 0]);
      k.m.facets("cab", [at(a, 1.235), at(b, 1.235), at(c, 1.235), at(a, 1.235), at(c, 1.235), at(d, 1.235)], [0, 0, s]);
    }
    // the flare: a raised rim round the opening, narrowing down its legs
    const rim: Pt[] = [[0.7, 0.62], [0.7, 0.8], [0.68, 0.98], [0.58, 1.15], [0.42, 1.28], [0.18, 1.345], [-0.1, 1.345], [-0.38, 1.25], [-0.58, 1.06], [-0.655, 0.86], [-0.665, 0.72]];
    archEdge(k, "cab", P(rim), P(inner), s, 1.234, 1.265);
    // the side lamp on its front leg
    k.cylZ("trim", X(0.63), 0.86, ...ord(s * 1.26, s * 1.282), 0.052, 6);
    k.sidePanel("marker", s, 1.282, X(0.605), X(0.655), 0.838, 0.882, 0.004, 0.006);
    // the inner liner behind the wheel and its flap
    const wall = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, c: number): void => {
      const [z0, z1] = ord(s * a, s * c);
      k.blk(mat, X(x0), X(x1), y0, y1, z0, z1);
    };
    wall("trim", -0.66, -0.6, 0.2, 0.74, 0.88, 1.2);
    wall("trim", 0.7, 1.18, 0.3, 0.62, 0.72, 1.0);
    wall("seam", 0.1, 1.15, 1.08, 1.19, 0.6, 1.04);
    const step: Ring = [[X(-0.6), 1.135], [X(0.6), 1.135], [X(0.3), 1.395], [X(-0.6), 1.36]];
    k.m.sweep("trim", "z", step, s * 1.0, step, s * 1.1);
  });
}
