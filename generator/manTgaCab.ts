// The MAN TGA's high-roof XLX cab (2000 to 2007 face) for the reefer semi-truck (manTgaReefer.ts,
// docs/models/trucks.md), drawn on painted skins (truckSkin.ts). Not the later TGS/TGX of
// manTgsCab.ts and manTgs2020Cab.ts. Metres, +X forward, +Z right; `x` is measured from the front axle.
//
// Measured on assets/reefer-semi-truck/ (SOURCES.md) through three cameras solved together for the
// maker's XLX picture (right side), the RiCo truck and the Senteco truck (left side) from the wheels
// (3.60 m wheelbase, 1.475 m overhang), the 520 mm number plate and 30 shared points, mostly within
// 1 to 3 px (a pixel is 3 to 6 mm):
// - grille 1.512 (z 0.69) to 1.890 m (z 0.70), its top edge dipping in the middle; front flap 1.41 m up,
//   its seams at z 1.00; screen foot 2.15 (z 1.00, x 1.41), head 2.98 (z 1.065, x 1.20); roof lamps
//   3.206 (z 0.957, x 1.12); roof 3.38 m at z 1.0, 3.51 on the centre line; visor 2.81 to 3.13;
// - bumper 0.385 to 1.36 m; lamps 0.915 to 1.10 (z 0.77 to 1.13, x 1.31), fog and indicator 0.62 to 0.72
//   (z 0.775 to 1.115); intakes 0.945 to 1.055 (z 0.495) and 0.60 to 0.70 (z 0.45); the cut for the
//   body-coloured strip z 0.70, down to 1.19; plate 0.456 to 0.57;
// - door x 0.16 to 1.29, window sill 2.184 m stepping up to 2.28 between x 0.84 and 0.66, head 2.84;
//   quarter window to x -0.09; locker x -0.46 to 0.06, 1.43 to 1.975 m; black slot x -0.53 to -0.645;
//   gutter 2.93 m; air flaps behind it to x -1.07; deflector 3.90 m (at x -1.1 there; 0.1 m shorter here, clear of the trailer's
//   corners as it swings);
// - arch lamp x 0.575, 0.818 m; skirt 1.00 m; post behind the wheel 0.31 to 1.00 m, x -0.33 to -1.0;
//   mirrors 2.39 to 2.77 and 2.20 to 2.38 m. The three open steps follow the GroContinental truck.

import type { Vec3 } from "./meshCore.ts";
import type { Ring } from "./meshBuilder.ts";
import { archEdge } from "./manTgsCab.ts";
import { ord, type Kit } from "./truckKit.ts";
import { bothSides, cabFrontSkin, capSkin, closeSkin, decal, layOn, offsetSkin, paintedSkin, raisedPanel, type CabFront, type Field, type Pt, type Skin } from "./truckSkin.ts";
import { archBand } from "./volvoFmxTipper.ts";

/** The nose ahead of the front axle, the cab's back wall and its air flaps' rear edge behind it. */
export const NOSE = 1.475;
export const CAB_BACK = -0.8;
export const FLAP_BACK = -1.07;

const UPPER: CabFront = {
  u: [[1.41, 0], [1.95, 0], [2.15, 0.02], [2.98, 0.14], [3.2, 0.24], [3.38, 0.4], [3.46, 0.55], [3.52, 0.85]],
  hw: [[1.41, 1.22], [2.15, 1.22], [2.98, 1.165], [3.2, 1.11], [3.38, 1.0], [3.46, 0.84], [3.52, 0.58]],
  round: [[1.41, 0.34], [2.15, 0.36], [2.98, 0.52], [3.2, 0.64], [3.38, 0.84], [3.46, 1.0], [3.52, 1.25]],
  back: NOSE - CAB_BACK, bow: 0.035, flat: 0.86, corner: 0.36, ys: [1.41, 1.95, 2.15, 2.98, 3.2, 3.38, 3.46, 3.52],
};
const BUMPER: CabFront = {
  u: [[0.385, 0.05], [0.45, 0.005], [0.765, 0], [0.785, 0.022], [1.2, 0.015], [1.36, 0.045]],
  hw: [[0.385, 1.2], [0.45, 1.222], [1.2, 1.222], [1.36, 1.2]],
  round: [[0.385, 0.25], [1.36, 0.25]],
  back: 0.275, bow: 0.035, flat: 0.86, corner: 0.36, ys: [0.385, 0.45, 0.765, 0.785, 1.2, 1.36],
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

/** The whole cab, `o` metres of the model ahead of the front axle's x 0. */
export function manTgaCab(k: Kit, o: number): void {
  const X = (x: number): number => o + x;
  const up = cabFrontSkin(X(NOSE), UPPER);
  const end = up.ts[up.ts.length - 1]!;
  /** A point of the side at x (from the front axle). */
  const S = (x: number, y: number): Pt => [find(up, 0, X(x), y, 0.87, end), y];
  /** A point of the front, z off the centre line. */
  const F = (z: number, y: number): Pt => [Math.sign(z) * find(up, 2, Math.abs(z), y, 0, 1.22), y];

  const fields: Field[] = [
    // the screen in its black rim, up behind the visor
    { mat: "trim", pts: [F(-0.95, 2.15), F(0.95, 2.15), F(1.03, 2.25), F(1.055, 3.0), F(-1.055, 3.0), F(-1.03, 2.25)] },
    { mat: "glass", pts: [F(-0.9, 2.2), F(0.9, 2.2), F(1.0, 2.29), F(1.025, 2.97), F(-1.025, 2.97), F(-1.0, 2.29)] },
    // the door's window and the quarter window in one black frame, the sill stepping down to the mirror
    ...bothSides("seam", [S(-0.09, 2.31), S(-0.06, 2.265), S(0.67, 2.265), S(0.67, 2.85), S(-0.02, 2.85), S(-0.05, 2.82)]),
    ...bothSides("seam", [S(0.67, 2.265), S(0.84, 2.17), S(1.13, 2.17), S(1.17, 2.22), S(1.1, 2.85), S(0.67, 2.85)]),
    ...bothSides("glass", [S(-0.065, 2.31), S(-0.045, 2.29), S(0.1, 2.29), S(0.11, 2.825), S(-0.005, 2.825), S(-0.03, 2.8)]),
    ...bothSides("glass", [S(0.26, 2.29), S(0.68, 2.29), S(0.68, 2.82), S(0.27, 2.82)]),
    ...bothSides("glass", [S(0.68, 2.29), S(0.85, 2.198), S(1.11, 2.198), S(1.14, 2.235), S(1.075, 2.82), S(0.68, 2.82)]),
    // the black slot between the cab and its air flap
    ...bothSides("seam", [S(-0.645, 1.41), S(-0.53, 1.41), S(-0.53, 2.9), S(-0.645, 2.9)]),
  ];
  k.m.scope("cab shell", () => {
    paintedSkin(k, up, "cab", fields);
    capSkin(k, "seam", up, 1.41, false);
    capSkin(k, "cab", up, 3.52, true);
    closeSkin(k, "cab", up);
  });
  grille(k, up);
  k.m.scope("shut lines", () => {
    const w = 0.0045;
    for (const s of [-1, 1]) {
      const line = (a: Pt, b: Pt, mat = "seam"): void => decal(k, mat, up, mirrored([[a[0] - w, a[1]], [a[0] + w, a[1]], [b[0] + w, b[1]], [b[0] - w, b[1]]], s));
      const flat = (a: Pt, b: Pt): void => decal(k, "steel", up, mirrored([[a[0], a[1] - w], [b[0], b[1] - w], [b[0], b[1] + w], [a[0], a[1] + w]], s));
      // the front flap's sides, the corner panel's top
      line(F(1.0, 1.42), F(1.0, 2.15), "steel");
      flat([F(1.0, 1.955)[0] + 0.012, 1.955], [S(1.29, 1.955)[0] - 0.012, 1.955]);
      // the door ahead and behind
      line(S(1.29, 1.42), S(1.275, 2.0));
      line(S(1.255, 2.13), S(1.165, 2.89));
      line(S(0.16, 1.42), S(0.16, 1.5));
      line(S(0.16, 1.73), S(0.16, 2.26));
      // the locker's lid
      line(S(0.06, 1.43), S(0.06, 1.975), "steel");
      line(S(-0.46, 1.43), S(-0.46, 1.975), "steel");
      flat([S(0.06, 1.43)[0] + 0.012, 1.43], [S(-0.46, 1.43)[0] - 0.012, 1.43]);
      flat([S(0.06, 1.97)[0] + 0.012, 1.975], [S(-0.46, 1.97)[0] - 0.012, 1.975]);
      // the vane's opening at the corner, seen from ahead
      decal(k, "seam", up, mirrored([F(1.035, 1.55), F(1.065, 1.56), F(1.065, 1.86), F(1.035, 1.87)], s));
    }
  });
  k.m.scope("side fittings", () => {
    for (const s of [-1, 1]) {
      raisedPanel(k, up, "trim", mirrored([S(-0.79, 2.9), S(1.1, 2.9), S(1.09, 2.935), S(-0.79, 2.935)], s), 0.02, 0.035);
      raisedPanel(k, up, "trim", mirrored([S(0.13, 1.51), S(0.26, 1.51), S(0.29, 1.55), S(0.29, 1.69), S(0.26, 1.72), S(0.13, 1.72)], s), 0.022, 0.03);
      layOn(k, "seam", up, mirrored([S(0.155, 1.54), S(0.215, 1.54), S(0.215, 1.69), S(0.155, 1.69)], s), 0.026);
      // the ribs pressed into the wall behind the window
      for (const y of [2.3, 2.44, 2.58, 2.72]) raisedPanel(k, up, "cab", mirrored([S(-0.5, y), S(-0.19, y), S(-0.17, y + 0.07), S(-0.5, y + 0.07)], s), 0.014, 0.025);
    }
  });
  visor(k, X, up, F);
  airFlaps(k, X);
  mirrors(k, X);
  bumper(k, X);
  sideGear(k, X);
}

/** The wide slatted grille with its dipped top edge, the wipers over it. */
function grille(k: Kit, up: Skin): void {
  k.m.scope("grille", () => {
    raisedPanel(k, up, "grille", [[-0.69, 1.525], [-0.675, 1.512], [0.675, 1.512], [0.69, 1.525], [0.7, 1.85], [-0.7, 1.85]], 0.014, 0.03);
    for (const s of [-1, 1]) raisedPanel(k, up, "grille", mirrored([[0.105, 1.85], [0.7, 1.85], [0.7, 1.878], [0.685, 1.89], [0.16, 1.89]], s), 0.014, 0.03);
    // the gaps under its five blades
    for (const y of [1.575, 1.642, 1.709, 1.776, 1.843]) decal(k, "seam", up, rect(-0.675, 0.675, y, y + 0.016), 0.019);
  });
  k.m.scope("wipers", () => {
    const w = offsetSkin(up, 0.03);
    for (const t of [-0.58, 0.6]) raisedPanel(k, up, "seam", rect(t - 0.035, t + 0.035, 2.075, 2.16), 0.03, 0.035);
    const arms: ReadonlyArray<readonly [Pt, Pt, Pt]> = [[[0.6, 2.15], [0.42, 2.24], [-0.28, 2.245]], [[-0.58, 2.15], [-0.74, 2.23], [-0.05, 2.215]]];
    for (const [a, b, c] of arms) {
      k.m.rod("trim", w.at(a[0], a[1]), w.at(b[0], b[1]), 0.015, 3, false);
      k.m.rod("trim", w.at(b[0], b[1]), w.at((b[0] + c[0]) / 2, c[1]), 0.012, 3, false);
      k.m.rod("trim", w.at((b[0] + c[0]) / 2, c[1]), w.at(c[0], c[1]), 0.012, 3, false);
    }
  });
}

/** The tinted visor standing off the screen's head on its brackets, the roof lamps, the aerial. */
function visor(k: Kit, X: (x: number) => number, up: Skin, F: (z: number, y: number) => Pt): void {
  k.m.scope("visor", () => {
    // it leans out from the roof's edge: each row of the skin a little further off
    const rows: ReadonlyArray<readonly [number, number]> = [[3.13, 0.03], [3.0, 0.085], [2.81, 0.15]];
    const ts = [-1.16, -1.05, -0.86, -0.43, 0, 0.43, 0.86, 1.05, 1.16];
    const sheet = (back: number): Vec3[][] => rows.map(([y, by]) => {
      const s = offsetSkin(up, by - back);
      return ts.map((t) => {
        const p = s.at(t, y);
        return [p[0], y, p[2]] as Vec3;
      });
    });
    const [out, inn] = [sheet(0), sheet(0.014)];
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < ts.length; i++) {
      const [a, b, c, d] = [out[j]![i]!, out[j]![i + 1]!, out[j + 1]![i + 1]!, out[j + 1]![i]!];
      const [e, f, g, h] = [inn[j]![i]!, inn[j]![i + 1]!, inn[j + 1]![i + 1]!, inn[j + 1]![i]!];
      const n: Vec3 = [1, 0, Math.sign(ts[i]! + ts[i + 1]!) * 0.6 * (Math.abs(ts[i]! + ts[i + 1]!) > 1.7 ? 1 : 0)];
      k.m.facets("tint", [a, b, c, a, c, d], n);
      k.m.facets("tint", [e, f, g, e, g, h], [-n[0], 0, -n[2]]);
      if (j === 0) k.m.facets("tint", [a, b, f, a, f, e], [0, 1, 0]);
      if (j + 2 === rows.length) k.m.facets("tint", [d, c, g, d, g, h], [0, -1, 0]);
    }
    const last = ts.length - 1;
    for (const i of [0, last]) for (let j = 0; j + 1 < rows.length; j++)
      k.m.facets("tint", [out[j]![i]!, out[j + 1]![i]!, inn[j + 1]![i]!, out[j]![i]!, inn[j + 1]![i]!, inn[j]![i]!], [0, 0, i === 0 ? -1 : 1]);
    const foot = offsetSkin(up, 0.082);
    for (const p of [-0.98, -0.33, 0.33, 0.98].map((t) => foot.at(t, 3.02))) k.blk("seam", p[0] - 0.02, p[0] + 0.012, p[1] - 0.014, p[1] + 0.014, p[2] - 0.014, p[2] + 0.014);
  });
  k.m.scope("roof lamps", () => {
    for (const s of [-1, 1]) {
      raisedPanel(k, up, "seam", mirrored([F(0.88, 3.19), F(1.0, 3.19), F(1.0, 3.225), F(0.88, 3.225)], s), 0.025, 0.035);
      layOn(k, "marker", up, mirrored([F(0.9, 3.198), F(0.98, 3.198), F(0.98, 3.217), F(0.9, 3.217)], s), 0.031);
    }
    k.cylY("seam", X(0.3), -0.3, 3.5, 3.56, 0.03, 6);
    k.m.rod("seam", [X(0.3), 3.55, -0.3], [X(0.22), 3.92, -0.3], 0.008, 3, false);
  });
}

/** What leads the air past the gap: the ribbed flaps behind the cab, their upper halves beside the roof, the deflector on it. */
function airFlaps(k: Kit, X: (x: number) => number): void {
  for (const s of [-1, 1]) k.m.scope(s > 0 ? "right air flap" : "left air flap", () => {
    /** A plate in a plane leaning in by height, `zl` out at the foot and `zh` at the head. */
    const leaf = (pts: ReadonlyArray<readonly [number, number]>, y0: number, y1: number, zl: number, zh: number, by = 0, t = 0.045): void =>
      k.slab("cab", pts.map(([x, y]): Vec3 => [X(x), y, s * (zl + ((zh - zl) * (y - y0)) / (y1 - y0) + by)]), [0, 0, -s * t]);
    leaf([[-0.655, 1.42], [FLAP_BACK, 1.42], [FLAP_BACK, 2.15], [-0.655, 2.15]], 1.42, 2.15, 1.232, 1.232);
    leaf([[-0.655, 2.15], [FLAP_BACK, 2.15], [FLAP_BACK, 2.915], [-0.655, 2.915]], 2.15, 2.915, 1.232, 1.183);
    for (const y of [2.3, 2.44, 2.58, 2.72]) leaf([[-0.67, y], [FLAP_BACK + 0.01, y], [FLAP_BACK + 0.01, y + 0.07], [-0.67, y + 0.07]], 2.15, 2.915, 1.232, 1.183, 0.012, 0.03);
    leaf([[-0.6, 2.94], [FLAP_BACK, 2.94], [-1.1, 3.5], [-0.42, 3.42], [-0.53, 3.2]], 2.94, 3.5, 1.195, 1.04);
  });
  k.m.scope("roof deflector", () => {
    /** Across it at each station: x, crown, half width, the side's lower edge and how far that stands back. */
    const at: ReadonlyArray<readonly [number, number, number, number, number]> = [[0.72, 3.53, 0.5, 3.46, 0.1], [0.36, 3.63, 0.8, 3.42, 0.02], [-0.1, 3.75, 0.96, 3.38, 0.02], [-0.6, 3.86, 1.02, 3.36, 0.05], [-0.89, 3.9, 1.04, 3.5, 0.1]];
    const ring = ([x, top, hw, low, lag]: readonly [number, number, number, number, number]): Vec3[] => {
      const h = top - low;
      const half: Vec3[] = [[X(x - lag), low, hw], [X(x - lag * 0.4), low + h * 0.6, hw * 0.975], [X(x), top - h * 0.1, hw * 0.8], [X(x), top, hw * 0.36]];
      return [...half.map((p): Vec3 => [p[0], p[1], -p[2]]), ...half.slice().reverse()];
    };
    for (let i = 0; i + 1 < at.length; i++) {
      const [a, b] = [ring(at[i]!), ring(at[i + 1]!)];
      for (let j = 0; j + 1 < a.length; j++) {
        const mid = (a[j]![2] + a[j + 1]![2]) / 2;
        k.m.facets("cab", [a[j]!, a[j + 1]!, b[j + 1]!, a[j]!, b[j + 1]!, b[j]!], [0.1, 1 - Math.abs(mid) * 0.8, mid]);
      }
      const n = a.length - 1;
      if (i + 2 === at.length) k.m.facets("trim", [a[0]!, a[n]!, b[n]!, a[0]!, b[n]!, b[0]!], [0, -1, 0]);
    }
    for (const [i, e] of [[0, 1], [at.length - 1, -1]] as Array<[number, number]>) {
      const r = ring(at[i]!);
      const fan: Vec3[] = [];
      for (let j = 1; j + 1 < r.length; j++) fan.push(r[0]!, r[j]!, r[j + 1]!);
      k.m.facets(e > 0 ? "cab" : "trim", fan, [e, 0, 0]);
    }
  });
}

/** The mirrors: a tall and a wide-angle housing on one tube between the gutter's front end and the foot round the corner. */
function mirrors(k: Kit, X: (x: number) => number): void {
  for (const s of [-1, 1]) k.m.scope(s > 0 ? "right mirrors" : "left mirrors", () => {
    // the foot in two halves, one on the door and one on the corner
    const foot = (pts: ReadonlyArray<readonly [number, number]>): void => {
      const ring: Ring = pts.map(([x, z]): [number, number] => [X(x), s * z]);
      if (s < 0) ring.reverse();
      k.m.prism("trim", ring, 1.995, 2.115);
      k.m.cap("trim", ring, 1.995, false);
    };
    foot([[1.0, 1.2], [1.0, 1.265], [1.03, 1.285], [1.265, 1.265], [1.265, 1.15]]);
    foot([[1.275, 1.13], [1.275, 1.26], [1.4, 1.2], [1.435, 1.11], [1.36, 1.05]]);
    const tube = (a: Vec3, b: Vec3): void => k.m.rod("trim", a, b, 0.02, 5, false);
    tube([X(1.08), 2.1, s * 1.25], [X(1.09), 2.14, s * 1.36]);
    tube([X(1.09), 2.135, s * 1.35], [X(1.1), 2.22, s * 1.375]);
    tube([X(1.1), 2.76, s * 1.375], [X(1.1), 2.86, s * 1.36]);
    tube([X(1.1), 2.855, s * 1.37], [X(1.08), 2.91, s * 1.15]);
    k.blk("trim", X(1.0), X(1.14), 2.86, 2.95, ...ord(s * 1.08, s * 1.2));
    /** A housing rounded ahead, its glass behind. */
    const head = (y0: number, y1: number): void => {
      const ring = (g: number): Ring => {
        const [a, b] = [1.245 + g, 1.5 - g];
        const r: Ring = [[X(1.02), s * a], [X(1.02), s * b], [X(1.1), s * b], [X(1.17 - g), s * (b - 0.05)], [X(1.17 - g), s * (a + 0.05)], [X(1.1), s * a]];
        return s < 0 ? r.slice().reverse() : r;
      };
      k.m.cap("trim", ring(0.025), y0, false);
      k.m.loft("trim", ring(0.025), y0, ring(0), y0 + 0.03, false);
      k.m.loft("trim", ring(0), y0 + 0.03, ring(0), y1 - 0.03, false);
      k.m.loft("trim", ring(0), y1 - 0.03, ring(0.025), y1);
      k.endPanel("glass", -1, X(1.02), ...ord(s * 1.275, s * 1.47), y0 + 0.035, y1 - 0.035, 0.005, 0.02);
    };
    head(2.395, 2.77);
    head(2.2, 2.38);
  });
}

/** The bumper: the body-coloured strip in its cut, two intakes, framed lamps at the corners, the ledge between, the plate and the lip. */
function bumper(k: Kit, X: (x: number) => number): void {
  const b = cabFrontSkin(X(NOSE), BUMPER);
  const side = b.ts[b.ts.length - 1]!;
  /** A point of the bumper, z off the centre line. */
  const B = (z: number, y: number): Pt => [find(b, 2, z, y, 0, 1.22), y];
  const both = (...h: Pt[]): Pt[] => [...h, ...mirrored(h, -1).reverse()];
  k.m.scope("bumper", () => {
    paintedSkin(k, b, "cab", [
      // the cut under the front flap
      { mat: "seam", pts: both([0.64, 1.19], [0.675, 1.21], [0.745, 1.36]) },
      // the two intakes
      { mat: "seam", pts: both([0.488, 0.947], [0.497, 1.058]) },
      { mat: "seam", pts: both([0.443, 0.602], [0.452, 0.708]) },
    ]);
    capSkin(k, "trim", b, 0.385, false);
    capSkin(k, "seam", b, 1.36, true);
    closeSkin(k, "seam", b);
    raisedPanel(k, b, "cab", both([0.645, 1.238], [0.695, 1.35]), 0.012, 0.03);
    for (const s of [-1, 1]) {
      const lay = (mat: string, pts: readonly Pt[], by: number): void => layOn(k, mat, b, mirrored(pts, s), by);
      // the head lamp: a black frame round the corner, two round reflectors behind the lens
      raisedPanel(k, b, "trim", mirrored([B(0.76, 0.925), B(0.775, 0.91), B(1.125, 0.905), B(1.14, 0.92), B(1.145, 1.09), B(1.13, 1.108), B(0.785, 1.108), B(0.77, 1.092)], s), 0.012, 0.03);
      decal(k, "lampHead", b, mirrored([B(0.808, 0.945), B(1.1, 0.94), B(1.105, 1.075), B(0.815, 1.075)], s), 0.017);
      const eye = (z: number, r: number, by: number, mat: string): void => {
        const [t, y] = B(z, 1.008);
        lay(mat, Array.from({ length: 8 }, (_, i): Pt => [t + r * Math.cos((i * Math.PI) / 4), y + r * Math.sin((i * Math.PI) / 4)]), by);
      };
      eye(0.878, 0.056, 0.021, "chrome");
      eye(1.02, 0.054, 0.021, "chrome");
      eye(0.878, 0.022, 0.025, "steel");
      eye(1.02, 0.022, 0.025, "steel");
      // fog lamp and indicator side by side
      raisedPanel(k, b, "trim", mirrored([B(0.77, 0.615), B(1.12, 0.612), B(1.122, 0.724), B(0.77, 0.726)], s), 0.01, 0.03);
      decal(k, "lampHead", b, mirrored([B(0.785, 0.628), B(0.935, 0.628), B(0.935, 0.712), B(0.785, 0.712)], s), 0.014);
      decal(k, "lampAmber", b, mirrored([B(0.945, 0.628), B(1.108, 0.625), B(1.11, 0.711), B(0.945, 0.712)], s), 0.014);
      // the lower corner's own panel, the bolts' covers
      const seam = (p: Pt, q: Pt): void => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const n: Pt = [(-(q[1] - p[1]) * 0.005) / l, ((q[0] - p[0]) * 0.005) / l];
        decal(k, "seam", b, mirrored([[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], s), 0.003);
      };
      seam([0.6, 0.39], [0.605, 0.54]);
      seam([0.61, 0.545], [0.64, 0.572]);
      seam([0.65, 0.574], [side - 1.35, 0.578]);
      for (const [z, y] of [[0.63, 0.83], [0.95, 0.84]] as Array<[number, number]>) lay("body", rect(B(z, y)[0] - 0.026, B(z, y)[0] + 0.026, y - 0.022, y + 0.022), 0.003);
    }
    // the black lip under it
    const lip: Ring = [[X(1.43), 0.39], [X(1.41), 0.335], [X(1.0), 0.33], [X(1.0), 0.39]];
    k.m.sweep("trim", "z", lip, -0.62, lip, 0.62);
    k.blk("seam", X(0.8), X(1.38), 1.34, 1.42, -1.0, 1.0);
  });
  k.m.scope("number plate", () => {
    k.blk("trim", X(1.42), X(1.476), 0.448, 0.578, -0.272, 0.272);
    k.endPanel("plate", 1, X(1.476), -0.26, 0.26, 0.457, 0.569, 0.004, 0.01);
    k.endPanel("art", 1, X(1.48), 0.22, 0.257, 0.46, 0.566, 0.003, 0.004);
  });
}

/** The three open steps in their white well, the arch over the front wheel with its lamp, the skirt and the post behind it. */
function sideGear(k: Kit, X: (x: number) => number): void {
  for (const s of [-1, 1]) {
    const across = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, c: number): void => {
      const [z0, z1] = ord(s * a, s * c);
      k.blk(mat, X(x0), X(x1), y0, y1, z0, z1);
    };
    k.m.scope(s > 0 ? "right steps" : "left steps", () => {
      across("cab", 0.61, 1.2, 0.41, 1.405, 0.87, 0.92);
      across("cab", 1.17, 1.255, 0.375, 1.38, 0.88, 1.212);
      across("cab", 0.6, 0.655, 0.375, 0.725, 0.88, 1.212);
      across("cab", 0.62, 1.2, 0.37, 0.412, 0.88, 1.216);
      for (const [y, x0] of [[1.06, 0.76], [0.725, 0.645]] as Array<[number, number]>) across("steel", x0, 1.18, y, y + 0.035, 0.9, 1.19);
      across("steel", 0.67, 1.155, 0.408, 0.428, 0.94, 1.2);
    });
    k.m.scope(s > 0 ? "right arch" : "left arch", () => {
      const P = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]): Pt => [X(x), y]);
      const inner: Pt[] = [[0.53, 0.735], [0.515, 0.84], [0.465, 0.94], [0.385, 1.03], [0.27, 1.1], [0.1, 1.145], [-0.1, 1.135], [-0.32, 1.02]];
      const outer: Pt[] = [[0.64, 0.735], [0.665, 0.92], [0.735, 1.08], [0.85, 1.25], [1.0, 1.405], [0.3, 1.405], [-0.05, 1.405], [-0.36, 1.405]];
      archBand(k, "cab", P(outer), P(inner), s, 0.86, 1.226);
      const lip = inner.map(([x, y], i): Pt => {
        const [u, v] = outer[i]!;
        const f = 0.055 / Math.hypot(u - x, v - y);
        return [x + (u - x) * f, y + (v - y) * f];
      });
      archEdge(k, "cab", P(lip), P(inner), s, 1.222, 1.243);
      k.cylZ("marker", X(0.592), 0.815, ...ord(s * 1.2, s * 1.255), 0.036, 6);
      // the skirt under the cab's rear corner
      const skirt: Ring = [[s * 0.9, 1.0], [s * 1.215, 1.0], [s * 1.238, 1.04], [s * 1.238, 1.32], [s * 1.226, 1.405], [s * 0.9, 1.405]];
      k.m.sweep("cab", "x", skirt, X(-1.03), skirt, X(-0.34));
      across("seam", -0.592, -0.58, 1.004, 1.404, 1.2, 1.242);
      // the post behind the wheel, its edge following the tyre, and the plate that closes it
      const z = s * 1.215;
      const post = (pts: ReadonlyArray<readonly [number, number]>): void => k.slab("cab", pts.map(([x, y]): Vec3 => [X(x), y, z]), [0, 0, -s * 0.2]);
      post([[-0.36, 1.004], [-0.74, 1.004], [-0.74, 0.8], [-0.56, 0.8], [-0.49, 0.9]]);
      post([[-0.56, 0.8], [-0.74, 0.8], [-0.74, 0.31], [-0.61, 0.31], [-0.595, 0.55]]);
      across("steel", -1.0, -0.745, 0.315, 0.995, 1.0, 1.205);
      across("rubber", -0.66, -0.63, 0.17, 0.5, 0.86, 1.17);
      // the dark house round the wheel
      across("seam", -0.6, 0.6, 1.15, 1.3, 0.55, 0.87);
    });
  }
}
