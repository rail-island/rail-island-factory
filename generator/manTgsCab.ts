// The MAN TGS 32.430's cab: the 2013 to 2020 face over the M cab (docs/models/trucks.md),
// drawn on painted skins (truckSkin.ts) for the concrete mixer (manTgsMixer.ts). Metres,
// +X forward, +Z right; `x` is measured from the first axle, as the photographs were.
//
// Measured on the photographs in assets/mixer-truck/ (SOURCES.md) through cameras solved together
// for mixer-1, photo-man-tgs-32-430 and photo-17-04289 from the wheel rims (axles 0, -1.795,
// -4.30, -5.70 m) and nineteen shared points, mostly within 1 to 3 cm:
// - cab 2.27 m wide at the doors, 2.13 m at the gutter, back wall x -0.32, door x 0.15 to 1.26;
//   windscreen foot 2.09 m (x 1.40 at z 0.93), head 2.92 m (x 1.25 at z 0.98); the black cowl
//   under it 1.945 to 2.09; roof 3.10 m over the beacons, about 3.2 m at the crown;
// - door window: sill 2.24 m from x 0.25 to 0.67, falling to 2.11 at 0.85, level to 1.13; head 2.83;
//   the rear quarter window x -0.11 to 0.13;
// - green line 1.855 to 1.90, yellow 1.79 to 1.84 across the front; grille 1.74 (z 0.75) narrowing
//   to 1.287 (z 0.6); chin 1.19 (z 0.66) rising to 1.31 at z 0.83; MAN letters 1.395 to 1.51;
// - bumper corners 0.575 to 1.29 m, their inner edge from z 0.80 in to 0.47 and back out; lamps
//   0.865 to 1.085 m, z 0.72 to 1.12; plate 0.83 to 0.945;
// - mirrors 2.13 to 2.75 m, z 1.24 to 1.48; steps 1.07, 0.77 and 0.42 m; arch top 1.53, z 1.25.

import type { Vec3 } from "./meshCore.ts";
import type { Ring } from "./meshBuilder.ts";
import { strokeText } from "./strokeFont.ts";
import { ord, type Kit } from "./truckKit.ts";
import { bothSides, cabFrontSkin, capSkin, closeSkin, decal, layOn, offsetSkin, paintedSkin, raisedPanel, sideT, type CabFront, type Field, type Pt, type Skin } from "./truckSkin.ts";
import { archBand } from "./volvoFmxTipper.ts";

/** The nose ahead of the first axle. */
export const NOSE = 1.52;
/** The cab's back wall behind it, the mirrors' reach. */
export const CAB_BACK = -0.32;
export const MIRROR_Z = 1.48;

const UPPER: CabFront = {
  u: [[1.19, 0.03], [1.32, 0], [1.75, 0], [1.95, 0.035], [2.92, 0.2], [3.02, 0.28], [3.11, 0.46], [3.19, 0.85]],
  hw: [[1.19, 1.1], [1.32, 1.12], [1.75, 1.13], [2.92, 1.065], [3.02, 1.02], [3.11, 0.89], [3.19, 0.6]],
  round: [[1.19, 0.3], [1.95, 0.32], [2.92, 0.46], [3.02, 0.52], [3.19, 1.05]],
  back: NOSE - CAB_BACK, bow: 0.06, flat: 0.9, corner: 0.3, ys: [1.19, 1.32, 1.75, 1.95, 2.92, 3.02, 3.11, 3.19],
};
const BUMPER: CabFront = {
  u: [[0.575, 0.11], [0.68, 0.035], [1.13, 0.02], [1.29, 0.1]],
  hw: [[0.575, 1.18], [0.68, 1.215], [1.13, 1.215], [1.29, 1.15]],
  round: [[0.575, 0.22], [1.29, 0.22]],
  back: 0.28, bow: 0.06, flat: 0.88, corner: 0.34, ys: [0.575, 0.68, 1.13, 1.29],
};

/** The skin's `t` where it stands `z` off the centre line at height y. */
function atZ(s: Skin, z: number, y: number): number {
  let [lo, hi] = [0, 1.24];
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (s.at(mid, y)[2] < z) lo = mid;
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

/** The whole cab, `o` metres of the model ahead of the first axle's x 0. */
export function manTgsCab(k: Kit, o: number): void {
  const X = (x: number): number => o + x;
  const up = cabFrontSkin(X(NOSE), UPPER);
  /** A point of the side at x (from the first axle). */
  const S = (x: number, y: number): Pt => [sideT(UPPER, NOSE - x, y), y];
  /** A point of the front, z off the centre line. */
  const F = (z: number, y: number): Pt => [Math.sign(z) * atZ(up, Math.abs(z), y), y];
  const end = up.ts[up.ts.length - 1]!;

  const fields: Field[] = [
    // the dark under the chin and the doors, the step wells' roof
    ...bothSides("bumper", [F(0.66, 1.19), [end, 1.19], [end, 1.313], F(0.83, 1.313)]),
    // the cowl and the screen's black rim, the screen
    { mat: "trim", pts: [F(-0.92, 1.945), F(0.92, 1.945), F(0.985, 2.1), F(0.965, 2.94), F(-0.965, 2.94), F(-0.985, 2.1)] },
    { mat: "glass", pts: [F(-0.93, 2.09), F(0.93, 2.09), F(0.965, 2.13), F(0.945, 2.86), F(0.915, 2.895), F(-0.915, 2.895), F(-0.945, 2.86), F(-0.965, 2.13)] },
    // the black grille
    { mat: "grille", pts: [[-0.56, 1.287], [0.56, 1.287], [0.605, 1.315], [0.755, 1.742], [-0.755, 1.742], [-0.605, 1.315]] },
    // the slots beside it, under the corner vanes
    ...bothSides("seam", [F(0.835, 1.37), F(0.92, 1.425), F(1.0, 1.735), F(0.945, 1.75)]),
    // the windows in one black band: the sill level behind, stepping down to the mirror
    ...bothSides("seam", [S(-0.13, 2.25), S(-0.1, 2.21), S(0.7, 2.21), S(0.7, 2.85), S(-0.09, 2.85), S(-0.13, 2.81)]),
    ...bothSides("seam", [S(0.69, 2.21), S(0.85, 2.085), S(1.15, 2.085), S(1.175, 2.12), S(1.0, 2.85), S(0.69, 2.85)]),
    ...bothSides("glass", [S(-0.1, 2.27), S(-0.075, 2.24), S(0.115, 2.24), S(0.115, 2.82), S(-0.07, 2.82), S(-0.1, 2.79)]),
    ...bothSides("glass", [S(0.26, 2.27), S(0.285, 2.24), S(0.68, 2.24), S(0.68, 2.82), S(0.285, 2.82), S(0.26, 2.79)]),
    ...bothSides("glass", [S(0.68, 2.24), S(0.86, 2.115), S(1.12, 2.115), S(1.145, 2.14), S(0.985, 2.82), S(0.68, 2.82)]),
    // the sill strip
    ...bothSides("steel", [S(0.62, 1.313), S(1.25, 1.313), S(1.25, 1.36), S(0.62, 1.36)]),
  ];
  k.m.scope("cab shell", () => {
    paintedSkin(k, up, "cab", fields);
    capSkin(k, "bumper", up, 1.19, false);
    capSkin(k, "cab", up, 3.19, true);
    closeSkin(k, "cab", up);
  });
  k.m.scope("livery", () => {
    /** A marking on both sides of the truck. */
    const both = (mat: string, pts: readonly Pt[], by: number): void => { for (const s of [-1, 1]) layOn(k, mat, up, mirrored(pts, s), by); };
    const sideRect = (x0: number, x1: number, y0: number, y1: number): Pt[] => [S(x0, y0), S(x1, y0), S(x1, y1), S(x0, y1)];
    // the lines across the front, round the badge
    for (const s of [-1, 1]) {
      decal(k, "art", up, mirrored([F(0.1, 1.855), F(0.905, 1.855), F(0.9, 1.9), F(0.1, 1.9)], s));
      decal(k, "art2", up, mirrored([F(0.1, 1.792), F(0.9, 1.792), F(0.905, 1.837), F(0.1, 1.837)], s));
    }
    decal(k, "load", up, rect(-0.075, 0.075, 1.768, 1.912));
    // the rear corner's lines and badge, the handle's dark cup
    both("art", sideRect(-0.31, -0.21, 1.755, 1.8), 0.004);
    both("art", sideRect(-0.04, 0.14, 1.755, 1.8), 0.004);
    both("art2", sideRect(-0.31, -0.21, 1.69, 1.735), 0.004);
    both("art2", sideRect(-0.04, 0.14, 1.69, 1.735), 0.004);
    both("load", sideRect(-0.198, -0.052, 1.672, 1.813), 0.004);
    both("seam", sideRect(0.155, 0.315, 1.655, 1.825), 0.004);
    // the vanes across the slots beside the grille
    for (const y of [1.5, 1.63]) both("bumper", [F(0.84, y), F(0.99, y), F(0.99, y + 0.018), F(0.84, y + 0.018)], 0.012);
  });
  k.m.scope("shut lines", () => {
    const w = 0.006;
    for (const s of [-1, 1]) {
      layOn(k, "seam", up, mirrored([S(0.148 - w, 1.33), S(0.148 + w, 1.33), S(0.148 + w, 1.65), S(0.148 - w, 1.65)], s));
      layOn(k, "seam", up, mirrored([S(0.148 - w, 1.83), S(0.148 + w, 1.83), S(0.148 + w, 2.095), S(0.148 - w, 2.095)], s));
      for (const [xa, ya, xb, yb] of [[1.255, 1.33, 1.245, 1.92], [1.21, 2.11, 1.045, 2.84]] as Array<[number, number, number, number]>)
        decal(k, "seam", up, mirrored([S(xa - w, ya), S(xa + w, ya), S(xb + w, yb), S(xb - w, yb)], s));
      // the rain gutter
      raisedPanel(k, up, "trim", mirrored([S(-0.315, 2.888), S(1.02, 2.888), S(1.02, 2.918), S(-0.315, 2.918)], s), 0.018, 0.03);
      raisedPanel(k, up, "trim", mirrored([S(0.17, 1.72), S(0.3, 1.72), S(0.3, 1.765), S(0.17, 1.765)], s), 0.02, 0.03);
    }
  });
  frontFittings(k, up);
  for (const s of [-1, 1]) k.m.scope(s > 0 ? "right lettering" : "left lettering", () => {
    const z = s * 1.139;
    const text = (mat: string, t: string, x: number, y: number, h: number, w: number, gap: number, bar: number): void =>
      k.m.facets(mat, strokeText(t, X(x), y, h, w, gap, s < 0, bar).map(([a, b]): Vec3 => [a, b, z]), [0, 0, s]);
    text("hub", "TGS 32.430", s > 0 ? 0.22 : 0.56, 1.945, 0.042, 0.028, 0.007, 0.008);
    text("plate", "jp", s > 0 ? -0.18 : -0.07, 1.725, 0.085, 0.048, 0.012, 0.012);
  });

  k.m.scope("roof", () => {
    for (const s of [-1, 1]) {
      k.cylY("trim", X(1.0), s * 0.78, 3.05, 3.18, 0.085, 6);
      k.cylY("marker", X(1.0), s * 0.78, 3.17, 3.33, 0.066, 8);
      raisedPanel(k, up, "hub", mirrored([F(0.74, 2.985), F(0.88, 2.985), F(0.88, 3.012), F(0.74, 3.012)], s), 0.008, 0.02);
    }
    k.blk("cab", X(0.05), X(0.62), 3.17, 3.21, -0.36, 0.36);
    k.rod("trim", [X(0.78), 3.17, -0.12], [X(0.7), 3.55, -0.12], 0.008, 4);
  });
  lowerFront(k, o);
  sideGear(k, X);
  mirrors(k, X, up, S);
}

/** The chrome wing and MAN on the grille, the badge between the lines, the wipers and the bonnet handles. */
function frontFittings(k: Kit, up: Skin): void {
  k.m.scope("grille", () => {
    raisedPanel(k, up, "chrome", [[-0.3, 1.66], [0.3, 1.66], [0.72, 1.7], [0.752, 1.738], [-0.752, 1.738], [-0.72, 1.7]], 0.022, 0.035);
    raisedPanel(k, up, "chrome", [[-0.16, 1.568], [0.16, 1.568], [0.3, 1.66], [-0.3, 1.66]], 0.022, 0.035,
      [{ mat: "seam", pts: [[-0.143, 1.585], [0.143, 1.585], [0.235, 1.648], [-0.235, 1.648]] }]);
    raisedPanel(k, up, "seam", [[-0.068, 1.632], [0.068, 1.632], [0.092, 1.73], [-0.092, 1.73]], 0.032, 0.02);
    // the lion, walking to the viewer's right
    const lion: ReadonlyArray<readonly Pt[]> = [
      [[0.045, 1.668], [0.05, 1.692], [-0.02, 1.7], [-0.024, 1.674]],
      [[-0.008, 1.682], [0.0, 1.71], [-0.022, 1.718], [-0.044, 1.708], [-0.036, 1.688]],
      [[0.052, 1.646], [0.036, 1.646], [0.03, 1.674], [0.048, 1.676]],
      [[-0.02, 1.646], [-0.036, 1.646], [-0.03, 1.68], [-0.01, 1.68]],
    ];
    lion.forEach((p, i) => layOn(k, "chrome", up, p, 0.036 + i * 0.002));
    word(k, "chrome", up, "MAN", 1.397, 0.11, 0.18, 0.03, 0.012, 0.036);
    // the dealer's letters on the badge between the lines
    word(k, "plate", up, "jp", 1.82, 0.085, 0.05, 0.014, 0.006, 0.013);
  });
  k.m.scope("wipers", () => {
    const w = offsetSkin(up, 0.03);
    const h = offsetSkin(up, 0.02);
    for (const t of [-0.52, 0.53]) {
      k.rod("seam", h.at(t - 0.17, 2.015), h.at(t + 0.17, 2.015), 0.018, 4);
    }
    const arms: ReadonlyArray<readonly [Pt, Pt, Pt]> = [[[0.03, 2.03], [0.2, 2.15], [0.88, 2.165]], [[-0.76, 2.03], [-0.56, 2.15], [0.06, 2.165]]];
    for (const [a, b, c] of arms) {
      k.rod("trim", w.at(a[0], a[1]), w.at(b[0], b[1]), 0.015, 4);
      k.rod("trim", w.at(b[0], b[1]), w.at((b[0] + c[0]) / 2, c[1]), 0.01, 4);
      k.rod("trim", w.at((b[0] + c[0]) / 2, c[1]), w.at(c[0], c[1]), 0.01, 4);
    }
  });
}

/** The three-part bumper: the lamp corners, the open middle with its rails, plate and step, the skid plate. */
function lowerFront(k: Kit, o: number): void {
  const X = (x: number): number => o + x;
  const b = cabFrontSkin(X(NOSE), BUMPER);
  const B = (z: number, y: number): Pt => [atZ(b, z, y), y];
  const side = b.ts[b.ts.length - 1]!;
  k.m.scope("bumper", () => {
    const outline: Pt[] = [[0.5, 0.575], [side, 0.575], [side, 1.29], B(0.8, 1.285), B(0.64, 1.11), B(0.466, 0.78)];
    /** Across the lens from its inner edge (0) to its outer (1), up from its foot. */
    const L = (a: number, c: number): Pt => {
      const [p, q, r, s] = [B(0.73, 0.868), B(1.135, 0.9), B(1.12, 1.085), B(0.735, 1.08)];
      const lo: Pt = [p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a];
      const hi: Pt = [s[0] + (r[0] - s[0]) * a, s[1] + (r[1] - s[1]) * a];
      return [lo[0] + (hi[0] - lo[0]) * c, lo[1] + (hi[1] - lo[1]) * c];
    };
    const part = (a0: number, a1: number, c0: number, c1: number): Pt[] => [L(a0, c0), L(a1, c0), L(a1, c1), L(a0, c1)];
    const lamp: Field[] = [
      { mat: "seam", pts: [L(-0.06, -0.12), L(1.05, -0.12), L(1.05, 1.1), L(0.1, 1.12), L(-0.09, 0.82)] },
      { mat: "alloy", pts: [L(0, 0), L(1, 0), L(1, 1), L(0.1, 1), L(0, 0.86)] },
      { mat: "lampHead", pts: part(0.1, 0.5, 0.36, 0.94) },
      { mat: "lampHead", pts: part(0.55, 0.92, 0.36, 0.94) },
      { mat: "lampAmber", pts: part(0.2, 0.45, 0.06, 0.3) },
      // the lower inlet's bars
      { mat: "seam", pts: [B(0.68, 0.655), B(1.09, 0.655), B(1.12, 0.765), B(0.66, 0.765), B(0.645, 0.72)] },
    ];
    for (const s of [-1, 1]) raisedPanel(k, b, "bumper", mirrored(outline, s), 0, 0.12, lamp.map((f) => ({ mat: f.mat, pts: mirrored(f.pts, s) })));
    // the guard over the lens, the bars across the lower inlet
    for (const s of [-1, 1]) {
      for (const a of [0.18, 0.36, 0.54, 0.72, 0.9]) layOn(k, "seam", b, mirrored(part(a - 0.008, a + 0.008, 0, 1), s), 0.012);
      for (const [c0, c1] of [[0.31, 0.345], [0.64, 0.67]] as Array<[number, number]>) for (const [a0, a1] of [[0, 0.3], [0.3, 0.6], [0.6, 1]] as Array<[number, number]>) layOn(k, "seam", b, mirrored(part(a0, a1, c0, c1), s), 0.01);
      for (const y of [0.683, 0.722]) decal(k, "hub", b, mirrored([B(0.675, y), B(1.1, y), B(1.1, y + 0.014), B(0.675, y + 0.014)], s), 0.004);
    }
    // the corners' closed backs and undersides
    k.pair("bumper", X(1.22), X(1.292), 0.6, 1.27, 0.72, 1.17);
    k.pair("bumper", X(1.2), X(1.36), 0.58, 0.61, 0.52, 1.1);
  });
  k.m.scope("bumper centre", () => {
    k.blk("seam", X(1.16), X(1.3), 0.56, 1.24, -0.82, 0.82);
    k.blk("hub", X(1.28), X(1.33), 0.99, 1.13, -0.5, 0.5);
    for (const y of [1.02, 1.055, 1.09]) k.m.facets("seam", [[y, -0.49], [y + 0.012, -0.49], [y + 0.012, 0.49], [y, -0.49], [y + 0.012, 0.49], [y, 0.49]].map(([a, z]): Vec3 => [X(1.336), a!, z!]), [1, 0, 0]);
    // the rails between the corners
    for (const y of [0.835, 0.905, 0.975]) k.blk("trim", X(1.36), X(1.42), y, y + 0.032, -0.62, 0.62);
    // the plate: blank, its two blue ends as photographed
    k.blk("plate", X(1.4), X(1.455), 0.83, 0.945, -0.26, 0.26);
    for (const s of [-1, 1]) k.endPanel("canvas", 1, X(1.455), ...ord(s * 0.218, s * 0.257), 0.834, 0.941, 0.004, 0.01);
    // the folding step under it
    for (const s of [-1, 1]) k.rod("trim", [X(1.42), 0.785, s * 0.27], [X(1.45), 0.635, s * 0.43], 0.02, 4);
    k.rod("trim", [X(1.42), 0.785, -0.28], [X(1.42), 0.785, 0.28], 0.02, 4);
    k.blk("trim", X(1.34), X(1.48), 0.6, 0.65, -0.46, 0.46);
    k.blk("hub", X(1.35), X(1.47), 0.649, 0.658, -0.43, 0.43);
    // the skid plate, sloping back under the axle's front
    const skid: Ring = [[X(1.42), 0.575], [X(1.43), 0.555], [X(1.2), 0.42], [X(1.1), 0.42], [X(1.1), 0.575]];
    k.m.sweep("hub", "z", skid, -0.62, skid, 0.62);
  });
}

/** A thin raised rim round an arch: its face at |z| `zb` and its outer edges back to `za`, open behind. */
export function archEdge(k: Kit, mat: string, outer: readonly Pt[], inner: readonly Pt[], s: number, za: number, zb: number, under = true): void {
  for (let i = 0; i + 1 < outer.length; i++) {
    const [a, b, c, d] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
    const P = (p: Pt, z: number): Vec3 => [p[0], p[1], s * z];
    k.m.facets(mat, [P(a, zb), P(b, zb), P(c, zb), P(a, zb), P(c, zb), P(d, zb)], [0, 0, s]);
    k.m.facets(mat, [P(a, za), P(b, za), P(b, zb), P(a, za), P(b, zb), P(a, zb)], [a[0] + b[0] - c[0] - d[0], a[1] + b[1] - c[1] - d[1], 0]);
    if (under) k.m.facets(mat, [P(d, za), P(c, za), P(c, zb), P(d, za), P(c, zb), P(d, zb)], [c[0] + d[0] - a[0] - b[0], c[1] + d[1] - a[1] - b[1], 0]);
  }
}

/** The step wells, the grey arch over the front wheel with its lamp. */
function sideGear(k: Kit, X: (x: number) => number): void {
  for (const s of [-1, 1]) {
    const across = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void => {
      const [z0, z1] = ord(s * a, s * b);
      k.blk(mat, X(x0), X(x1), y0, y1, z0, z1);
    };
    k.m.scope(s > 0 ? "right steps" : "left steps", () => {
      across("bumper", 0.72, 1.24, 0.71, 1.2, 0.78, 1.04);
      across("bumper", 1.2, 1.265, 0.66, 1.31, 0.8, 1.165);
      for (const [y, x0, x1, z] of [[1.045, 0.765, 1.195, 1.17], [0.745, 0.79, 1.2, 1.18], [0.405, 0.8, 1.1, 1.15]] as Array<[number, number, number, number]>) {
        across("alloy", x0, x1, y, y + 0.038, y < 0.5 ? 0.97 : 1.02, z);
const [z0, top] = [y < 0.5 ? 0.99 : 1.045, y + 0.042];
        k.m.facets("steel", [[x0 + 0.02, z0], [x1 - 0.02, z0], [x1 - 0.02, z - 0.02], [x0 + 0.02, z0], [x1 - 0.02, z - 0.02], [x0 + 0.02, z - 0.02]].map(([a, c]): Vec3 => [X(a!), top, s * c!]), [0, 1, 0]);
      }
      k.rod("trim", [X(0.95), 0.42, s * 1.0], [X(1.18), 0.55, s * 0.9], 0.025, 5);
      across("chassis", 0.7, 1.2, 0.52, 0.72, 0.5, 0.95);
    });
    k.m.scope(s > 0 ? "right arch" : "left arch", () => {
      const outer: Pt[] = [[0.755, 0.755], [0.775, 0.98], [0.73, 1.21], [0.6, 1.38], [0.4, 1.49], [0.2, 1.53], [-0.43, 1.53], [-0.45, 1.24], [-0.63, 1.1], [-0.665, 0.72], [-0.67, 0.37]];
      const inner: Pt[] = [[0.61, 0.755], [0.6, 0.86], [0.55, 0.97], [0.45, 1.09], [0.31, 1.18], [0.17, 1.225], [-0.2, 1.22], [-0.38, 1.12], [-0.53, 0.92], [-0.59, 0.72], [-0.6, 0.37]];
      archBand(k, "bumper", outer.map(([x, y]): Pt => [X(x), y]), inner.map(([x, y]): Pt => [X(x), y]), s, 0.86, 1.245);
      // the raised lip round the opening
      const lip = outer.map(([x, y], i): Pt => [X(x * 0.3 + inner[i]![0] * 0.7), y * 0.3 + inner[i]![1] * 0.7]);
      archEdge(k, "bumper", lip.slice(0, 9), inner.slice(0, 9).map(([x, y]): Pt => [X(x), y]), s, 1.24, 1.262);
      k.cylZ("alloy", X(0.69), 0.85, ...ord(s * 1.2, s * 1.262), 0.042, 8);
      across("trim", -0.66, -0.63, 0.19, 0.6, 0.88, 1.22);
    });
  }
}

/** The tall mirrors on their two arms, the kerb and the front mirror on the right. */
function mirrors(k: Kit, X: (x: number) => number, up: Skin, S: (x: number, y: number) => Pt): void {
  for (const s of [-1, 1]) k.m.scope(s > 0 ? "right mirrors" : "left mirrors", () => {
    // the foot wrapping from the door round to the windscreen's corner
    const foot = S(1.2, 1.99)[0];
    raisedPanel(k, up, "trim", mirrored([[foot - 0.17, 1.945], [foot + 0.16, 1.935], [foot + 0.17, 2.03], [foot + 0.05, 2.07], [foot - 0.12, 2.06]], s), 0.05, 0.07);
    k.rod("trim", [X(1.13), 1.99, s * 1.14], [X(1.13), 2.1, s * 1.3], 0.035, 4);
    k.rod("trim", [X(1.13), 2.09, s * 1.29], [X(1.13), 2.16, s * 1.35], 0.035, 4);
    // the head arm along the gutter's front end
    k.rod("trim", [X(1.1), 2.88, s * 1.04], [X(1.13), 2.83, s * 1.24], 0.04, 4);
    k.rod("trim", [X(1.13), 2.835, s * 1.23], [X(1.13), 2.72, s * 1.36], 0.035, 4);
    // the housing: rounded ahead, its edges eased above and below; the two glasses behind
    const shape = (g: number): Ring => {
      const [a, b] = [1.24 + g, MIRROR_Z - g];
      const ring: Ring = [[X(1.02), s * a], [X(1.02), s * b], [X(1.15), s * b], [X(1.215 - g), s * (b - 0.055)], [X(1.215 - g), s * (a + 0.055)], [X(1.15), s * a]];
      return s < 0 ? [...ring].reverse() : ring;
    };
    k.m.cap("trim", shape(0.03), 2.13, false);
    k.m.loft("trim", shape(0.03), 2.13, shape(0), 2.17, false);
    k.m.loft("trim", shape(0), 2.17, shape(0), 2.71, false);
    k.m.loft("trim", shape(0), 2.71, shape(0.03), 2.75);
    k.endPanel("glass", -1, X(1.02), ...ord(s * 1.265, s * 1.455), 2.35, 2.7, 0.005, 0.02);
    k.endPanel("glass", -1, X(1.02), ...ord(s * 1.265, s * 1.455), 2.18, 2.32, 0.005, 0.02);
  });
  k.m.scope("kerb and front mirrors", () => {
    const pod = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => {
      const ring = (g: number): Ring => [[X(x1 - g), z0 + g * 2], [X(x1) - 0.05, z0], [X(x0) + 0.03, z0], [X(x0), z0 + g * 2], [X(x0), z1 - g * 2], [X(x0) + 0.03, z1], [X(x1) - 0.05, z1], [X(x1 - g), z1 - g * 2]];
      k.m.cap("trim", ring(0.03), y0, false);
      k.m.loft("trim", ring(0.03), y0, ring(0.015), y0 + 0.05, false);
      k.m.loft("trim", ring(0.015), y0 + 0.05, ring(0.03), y1);
    };
    pod(0.43, 0.76, 2.775, 2.875, 1.05, 1.27);
    // the front mirror hanging before the screen's upper corner
    k.rod("trim", [X(1.16), 2.89, 1.03], [X(1.42), 2.75, 0.97], 0.035, 4);
    pod(1.35, 1.49, 2.5, 2.76, 0.85, 1.08);
  });
}
