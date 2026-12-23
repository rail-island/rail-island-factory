// The Volvo FH16's cab: the 2013 to 2020 face under the Globetrotter XL roof
// (docs/models/world-trucks-detail.md), drawn through the truck spec's `ownCab` on painted
// skins (truckSkin.ts). Its chassis, wheels and trailers are in volvoFh16.ts. Metres, +X
// forward; `u` is metres back from the bumper's front.
//
// Measured on the photographs in assets/volvo-fh16/ (SOURCES.md):
// - head-on (fh-16-8x4-2014-spielvogel-5, the plate 0.52 m = 223 px/m at the bumper, eye level 1.65 m):
//   bumper to 0.52; silver lower grille 0.51 to 1.35, 1.8 m wide above and 1.45 m below, its two
//   chrome-framed inlets 0.89 to 1.18 and 0.62 to 0.85; the gap 1.35 to 1.385; upper grille to 1.84,
//   1.83 m wide, its slots 1.66 to 1.75; chrome strips 1.94 to 2.0 and 2.23 to 2.27 round the dark
//   panel with the iron mark (2.12); windscreen 2.46 to 3.25; the visor's silver strip 3.33 to 3.45,
//   the sign over it to 3.68;
// - lamps (same): the light strip from z 0.98 at 1.18 m down to z 0.83 at 0.71 and out along the foot
//   to 0.88; fog lamps 0.59 to 0.69 in their own dark box;
// - side (sattel-tieflader, 162 px/m; spielvogel-3, 205 px/m at the front wheel): door glass 2.41 to
//   3.07 m, its sill falling forward to 2.19; quarter window to u 2.06, its foot rising rearward; the
//   shut line falling from 1.86 at the cab's back to the gap; arch flare to 1.36 m; cab back u 2.31.

import type { Vec3 } from "./meshCore.ts";
import { strokeText } from "./strokeFont.ts";
import { axleY, ord, type CabPlace, type CabResult, type CabSpec, type Kit } from "./truckKit.ts";
import { bothSides, cabFrontSkin, capSkin, closeSkin, decal, disc, layOn, offsetSkin, paintedSkin, raisedPanel, sideT, type CabFront, type Field, type Pt, type Skin } from "./truckSkin.ts";

const FLAT = 0.86;
const CORNER = 0.5;
/** Half the cab's width. */
const HALF = 1.245;
/** The upper cab's bottom, the lower front's top: the gap between them. */
const GAP: [number, number] = [1.35, 1.385];

const UPPER: CabFront = {
  u: [[1.385, 0.07], [2.1, 0.1], [2.46, 0.17], [3.25, 0.4], [3.7, 0.58], [3.86, 0.86], [3.98, 1.3]],
  hw: [[1.385, HALF], [2.46, HALF], [3.25, 1.215], [3.7, 1.13], [3.86, 1.02], [3.98, 0.82]],
  round: [[1.385, 0.5], [2.46, 0.58], [3.25, 0.8], [3.7, 1.02], [3.86, 1.3], [3.98, 1.62]],
  back: 2.31, bow: 0.09, flat: FLAT, corner: CORNER, ys: [1.385, 2.1, 2.46, 3.25, 3.7, 3.86, 3.98],
};
const LOWER: CabFront = {
  u: [[0.32, 0.05], [0.42, 0], [0.62, 0], [1.35, 0.07]],
  hw: [[0.32, 1.19], [0.42, 1.235], [0.62, HALF], [1.35, HALF]],
  round: [[0.32, 0.48], [1.35, 0.48]],
  back: 0.56, bow: 0.09, flat: FLAT, corner: CORNER, ys: [0.32, 0.42, 0.62, 1.35],
};
/** The sun visor: its lip stands ahead of the windscreen's head, its top runs back into the roof. */
const VISOR: CabFront = {
  u: [[3.2, 0.22], [3.3, 0.22], [3.47, 0.34], [3.52, 0.44]],
  hw: [[3.2, 1.225], [3.3, 1.225], [3.47, 1.2], [3.52, 1.185]],
  round: [[3.2, 0.74], [3.52, 0.86]],
  back: 0.95, bow: 0.09, flat: FLAT, corner: CORNER, ys: [3.2, 3.3, 3.47, 3.52],
};

/** Lettering on a skin, read from ahead: `t0` the viewer's left. */
function word(k: Kit, mat: string, s: Skin, text: string, t0: number, y0: number, h: number, w: number, gap: number, by: number, bar = h * 0.17): void {
  const o = offsetSkin(s, by);
  k.m.facets(mat, strokeText(text, t0, y0, h, w, gap, true, bar).map((p): Vec3 => o.at(p[0], p[1])), [1, 0, 0]);
}

/** The holes of a mesh grille: flat hexagons in staggered rows, kept where `keep` says so. */
function honeycomb(k: Kit, s: Skin, y0: number, rows: number, half: number, by: number, keep: (t: number, y: number) => boolean): void {
  const [dt, dy, a, b] = [0.12, 0.058, 0.049, 0.0215];
  for (let j = 0; j < rows; j++) {
    const y = y0 + j * dy;
    const n = Math.floor(half / dt);
    for (let i = -n; i <= n; i++) {
      const t = (i + (j % 2 ? 0.5 : 0)) * dt;
      if (Math.abs(t) + a > half || !keep(t, y)) continue;
      layOn(k, "grille", s, [[t - a, y], [t - a * 0.55, y - b], [t + a * 0.55, y - b], [t + a, y], [t + a * 0.55, y + b], [t - a * 0.55, y + b]], by);
    }
  }
}

/** The cab: the face, the lower front, the steps, arch flares, doors, visor, mirrors and beacons. */
export function volvoFh16Cab(k: Kit, c: CabSpec, p: CabPlace): CabResult {
  const ox = p.ox;
  const back = 2.36;
  const up = cabFrontSkin(ox, UPPER);
  upperCab(k, up);
  // the rear wall, 5 cm behind the sides' end
  k.blk("cab", ox - back, ox - UPPER.back + 0.02, 1.29, 3.72, -HALF + 0.12, HALF - 0.12);
  k.keep("cab", ox - back, ox - 0.2, 1.2, c.top, -HALF, HALF);
  k.lastShell = k.boxes.length - 1;
  k.pane("front", [ox - 0.4, ox - 0.17], [2.46, 3.25], [-1.1, 1.1]);
  k.pane("side", [ox - 2.05, ox - 0.6], [2.4, 3.07], [-HALF, HALF], 20);
  visor(k, ox, up, c.top);
  lowerFront(k, ox);
  for (const s of [-1, 1]) {
    lowerSide(k, p, s);
    mirror(k, ox, s);
  }
  // the kerb mirror over the right door, the front mirror at the windscreen's right upper corner
  k.blk("trim", ox - 1.2, ox - 0.94, 3.06, 3.14, HALF - 0.03, HALF + 0.17);
  k.rod("trim", [ox - 0.3, 3.24, 0.86], [ox - 0.14, 3.14, 0.8], 0.018, 4);
  k.slab("trim", [[ox - 0.09, 3.05, 0.64], [ox - 0.09, 3.0, 0.9], [ox - 0.12, 3.14, 0.93], [ox - 0.12, 3.18, 0.7]], [-0.09, 0, 0]);
  k.keep("cab", ox - 0.8, ox, 0.32, 1.3, -HALF, HALF, 30);
  return { back: ox - back, top: c.top, hw: HALF, front: ox - 0.13, steps: ox - 2.12, roof: ox - 1.0 };
}

/** Over the gap: the upper grille, the dark panel with the iron mark, the windscreen, the doors, the roof. */
function upperCab(k: Kit, up: Skin): void {
  const S = (u: number, y: number): number => sideT(UPPER, u, y);
  const at = (u: number, y: number): Pt => [S(u, y), y];
  const window: Pt[][] = [
    [at(0.98, 2.31), at(1.4, 2.41), at(1.4, 3.07), at(0.98, 3.07)],
    [at(0.56, 2.19), at(0.98, 2.31), at(0.98, 3.07), at(0.84, 3.07), at(0.76, 2.98)],
  ];
  const quarter: Pt[] = [at(1.53, 2.42), at(1.53, 3.06), at(1.8, 3.04), at(2.05, 2.7), at(2.03, 2.62)];
  // the windscreen; everything else on the shell is laid over it
  const fields: Field[] = [
    { mat: "seam", pts: [[-1.17, 2.455], [1.17, 2.455], [1.18, 3.26], [-1.18, 3.26]] },
    { mat: "glass", pts: [[-1.09, 2.48], [1.09, 2.48], [1.14, 2.55], [1.14, 3.24], [-1.14, 3.24], [-1.14, 2.55]] },
  ];
  for (const w of window) for (const f of bothSides("glass", w)) fields.push(f);
  for (const f of bothSides("glass", quarter)) fields.push(f);
  k.m.scope("cab shell", () => {
    paintedSkin(k, up, "cab", fields);
    // the dark panel from the lower chrome strip to the windscreen, wrapping back to the mirrors' feet
    decal(k, "cab2", up, [[-0.94, 1.965], [0.94, 1.965], [1.2, 2.02], at(0.66, 2.16), at(0.7, 2.46), [-S(0.7, 2.46), 2.46], [-S(0.66, 2.16), 2.16], [-1.2, 2.02]], 0.003);
    // the black brow under the roof's front
    decal(k, "seam", up, [[-1.33, 3.26], [1.33, 3.26], [1.2, 3.7], [-1.2, 3.7]], 0.003);
    capSkin(k, "seam", up, GAP[1], false);
    capSkin(k, "cab", up, 3.98, true);
    closeSkin(k, "cab", up);
  });
  /** A line from (u, y) to (u, y) on both sides. */
  const line = (u0: number, y0: number, u1: number, y1: number, w = 0.014, mat = "seam", by = 0.004): void => {
    const d = Math.hypot(u1 - u0, y1 - y0);
    const [nu, ny] = [(-(y1 - y0) / d) * (w / 2), ((u1 - u0) / d) * (w / 2)];
    const pts = [at(u0 + nu, y0 + ny), at(u1 + nu, y1 + ny), at(u1 - nu, y1 - ny), at(u0 - nu, y0 - ny)];
    layOn(k, mat, up, pts, by);
    layOn(k, mat, up, pts.map((q): Pt => [-q[0], q[1]]), by);
  };
  k.m.scope("doors", () => {
    // the windows' rubbers and the dark pillar between them
    const rim = (pts: ReadonlyArray<readonly [number, number]>): void => {
      for (let i = 0; i + 1 < pts.length; i++) line(pts[i]![0], pts[i]![1], pts[i + 1]![0], pts[i + 1]![1], 0.036);
    };
    rim([[1.4, 2.405], [0.98, 2.305], [0.55, 2.18], [0.75, 2.98], [0.84, 3.08], [1.42, 3.08]]);
    rim([[1.53, 3.07], [1.8, 3.05], [2.06, 2.7], [2.04, 2.61], [1.52, 2.41]]);
    line(1.465, 2.38, 1.465, 3.09, 0.135);
    line(1.465, 1.4, 1.465, 2.36);
    line(0.6, 1.42, 0.6, 2.0);
    // the shut line falling from the cab's back to the gap, the sleeper's locker lines
    line(1.465, 1.655, 2.3, 1.86);
    line(0.62, 1.445, 1.465, 1.655);
    line(1.47, 1.58, 2.3, 1.6);
    line(1.47, 2.16, 2.3, 2.12);
    // the roof's joint over the doors, rising rearward
    line(0.86, 3.12, 2.3, 3.2);
    line(1.13, 1.74, 1.41, 1.8, 0.1, "trim", 0.004);
    line(1.15, 1.72, 1.41, 1.775, 0.036, "chrome", 0.01);
  });
  k.m.scope("upper grille", () => {
    raisedPanel(k, up, "alloy", [[-0.915, 1.395], [0.915, 1.395], [0.915, 1.82], [0.89, 1.84], [-0.89, 1.84], [-0.915, 1.82]], 0.02, 0.035, [
      { mat: "seam", pts: [[0.035, 1.67], [0.4, 1.67], [0.46, 1.75], [0.035, 1.75]] },
      { mat: "seam", pts: [[-0.4, 1.67], [-0.035, 1.67], [-0.035, 1.75], [-0.46, 1.75]] },
    ]);
    honeycomb(k, up, 1.432, 6, 0.9, 0.0245, (t, y) => y < 1.64 || Math.abs(t) > 0.53);
    word(k, "seam", up, "VOLVO", 0.87, 1.785, 0.036, 0.05, 0.014, 0.0245);
    word(k, "seam", up, "FH16", -0.65, 1.785, 0.036, 0.045, 0.012, 0.0245);
  });
  k.m.scope("dark panel", () => {
    for (const s of [-1, 1]) {
      // the chrome strips under and over it, each as two halves so the bow survives
      raisedPanel(k, up, "chrome", [[0, 1.94], [s * 0.93, 1.94], [s * 0.88, 1.998], [0, 1.998]], 0.014, 0.03);
      decal(k, "chrome", up, [[0, 2.232], [s * 1.0, 2.24], [s * 0.96, 2.272], [0, 2.27]], 0.008);
      layOn(k, "seam", up, [[s * 0.24, 2.34], [s * 0.57, 2.34], [s * 0.57, 2.42], [s * 0.24, 2.42]], 0.006);
      layOn(k, "cab2", up, [[s * 0.28, 2.355], [s * 0.53, 2.355], [s * 0.53, 2.385], [s * 0.28, 2.385]], 0.012);
    }
    // the iron mark: the ring on its diagonal
    decal(k, "alloy", up, [[0.45, 2.0], [0.4, 2.0], [0.06, 2.1], [0.06, 2.135]], 0.008);
    decal(k, "alloy", up, [[-0.06, 2.11], [-0.06, 2.145], [-0.4, 2.23], [-0.46, 2.23]], 0.008);
    raisedPanel(k, up, "chrome", disc("", 0, 2.12, 0.088, 10).pts, 0.026, 0.04);
    raisedPanel(k, up, "seam", disc("", 0, 2.12, 0.06, 10).pts, 0.031, 0.02);
    raisedPanel(k, up, "chrome", [[-0.075, 2.105], [0.075, 2.105], [0.075, 2.135], [-0.075, 2.135]], 0.037, 0.02);
  });
  k.m.scope("wipers", () => {
    const o = offsetSkin(up, 0.03);
    const arm = (t0: number, t1: number, t2: number): void => {
      k.rod("seam", o.at(t0, 2.4), o.at(t1, 2.56), 0.016, 4);
      k.rod("seam", o.at(t1, 2.56), o.at(t2, 2.52), 0.011, 4);
    };
    arm(0.17, 0.28, 1.02);
    arm(-0.86, -0.74, 0.1);
  });
}

/** The sun visor with its silver strip, the lit sign and lamps over it, the roof's scoops, hatch and beacons. */
function visor(k: Kit, ox: number, up: Skin, top: number): void {
  k.m.scope("sun visor", () => {
    const v = cabFrontSkin(ox, VISOR);
    const e = v.ts[v.ts.length - 1]!;
    raisedPanel(k, v, "seam", [[-e, 3.2], [e, 3.2], [e, 3.52], [-e, 3.52]], 0, 0.1);
    // its underside
    capSkin(k, "seam", v, 3.2, false);
    raisedPanel(k, v, "alloy", [[-0.9, 3.325], [0.9, 3.325], [0.92, 3.43], [-0.92, 3.43]], 0.012, 0.02);
  });
  k.m.scope("sign", () => {
    decal(k, "trim", up, [[-0.66, 3.5], [0.66, 3.5], [0.62, 3.685], [-0.62, 3.685]], 0.008);
    word(k, "plate", up, "FH16", 0.42, 3.54, 0.085, 0.07, 0.02, 0.017, 0.015);
    word(k, "plate", up, "750", -0.03, 3.535, 0.11, 0.1, 0.03, 0.017, 0.022);
    for (const s of [-1, 1]) decal(k, "plate", up, [[s * 0.86, 3.56], [s * 1.02, 3.55], [s * 0.98, 3.63], [s * 0.85, 3.64]], 0.008);
  });
  k.m.scope("roof", () => {
    // the dark scoops along the roof's edges, the hatch, the aerials' feet and the beacons
    for (const s of [-1, 1]) {
      const at = (u: number, y: number, out: number): Vec3 => {
        const q = up.at(s * sideT(UPPER, u, y), y);
        return [q[0], q[1] + out * 0.6, q[2] + s * out * 0.8];
      };
      k.slab("seam", [at(1.5, 3.74, 0.02), at(2.29, 3.72, 0.02), at(2.29, 3.86, 0.03), at(1.62, 3.86, 0.03)], [0, -0.05, -s * 0.05]);
      k.blk("trim", ox - 1.48, ox - 1.36, top - 0.01, top + 0.035, s * 0.62 - 0.06, s * 0.62 + 0.06);
      k.cylY("marker", ox - 1.42, s * 0.62, top + 0.03, top + 0.125, 0.058, 6);
    }
    k.blk("seam", ox - 2.05, ox - 1.55, top - 0.02, top + 0.025, -0.34, 0.34);
  });
}

/** Under the gap: the silver lower grille with its chrome-framed inlets, the swept lamps, the bumper and plate. */
function lowerFront(k: Kit, ox: number): void {
  const low = cabFrontSkin(ox, LOWER);
  const e = low.ts[low.ts.length - 1]!;
  k.m.scope("lower front", () => {
    paintedSkin(k, low, "cab", []);
    const lay = (mat: string, pts: readonly Pt[], by = 0.008): void => {
      decal(k, mat, low, pts, by);
      decal(k, mat, low, pts.map((q): Pt => [-q[0], q[1]]), by);
    };
    // the lamp's dark housing, slanting in towards the bumper and round the corner
    lay("seam", [[0.93, 1.27], [0.79, 0.69], [1.36, 0.85], [1.4, 1.3]], 0.004);
    // the fog lamps' own dark box
    lay("seam", [[0.765, 0.56], [1.4, 0.575], [1.4, 0.755], [0.82, 0.665]], 0.004);
    // its light strip down the inner edge and along the foot
    lay("plate", [[0.955, 1.19], [0.82, 0.712], [0.868, 0.73], [0.998, 1.19]]);
    lay("plate", [[0.82, 0.712], [1.27, 0.852], [1.27, 0.9], [0.84, 0.768]]);
    // the main lens, the lens bowl under it, the indicator over the foot
    lay("lampHead", [[1.04, 1.18], [1.02, 1.08], [1.18, 1.1], [1.2, 1.2]]);
    lay("alloy", disc("", 1.1, 0.965, 0.066, 8).pts);
    lay("lampHead", disc("", 1.1, 0.965, 0.045, 6).pts, 0.012);
    lay("lampAmber", [[1.0, 0.862], [1.16, 0.908], [1.16, 0.94], [1.0, 0.892]]);
    // the fog lamps
    lay("lampHead", [[0.86, 0.59], [0.98, 0.592], [0.98, 0.68], [0.87, 0.665]]);
    lay("lampHead", [[1.01, 0.593], [1.16, 0.596], [1.16, 0.7], [1.01, 0.684]]);
    capSkin(k, "cab", low, 1.35, true);
    capSkin(k, "seam", low, 0.32, false);
    closeSkin(k, "seam", low);
    // the brow over each lamp
    for (const s of [-1, 1]) raisedPanel(k, low, "bumper", [[s * 0.95, 1.225], [s * 1.2, 1.255], [s * e, 1.27], [s * e, 1.32], [s * 1.2, 1.31], [s * 0.93, 1.27]], 0.03, 0.05);
  });
  // the radiator seen through the gap
  k.blk("seam", ox - 0.75, ox - 0.24, GAP[0] - 0.02, GAP[1] + 0.02, -1.05, 1.05);
  k.m.scope("lower grille", () => {
    const out = 0.02;
    raisedPanel(k, low, "alloy", [[-0.68, 0.51], [0.68, 0.51], [0.735, 0.55], [0.9, 1.26], [0.9, 1.342], [-0.9, 1.342], [-0.9, 1.26], [-0.735, 0.55]], out, 0.04);
    const inlets: Pt[][] = [
      [[-0.55, 0.888], [0.55, 0.888], [0.74, 1.03], [0.785, 1.18], [-0.785, 1.18], [-0.74, 1.03]],
      [[-0.46, 0.618], [0.46, 0.618], [0.63, 0.735], [0.67, 0.852], [-0.67, 0.852], [-0.63, 0.735]],
    ];
    for (const ring of inlets) {
      const yc = (ring[0]![1] + ring[3]![1]) / 2;
      const inner = ring.map(([t, y]): Pt => [t * 0.93, yc + (y - yc) * 0.72]);
      raisedPanel(k, low, "steel", ring, out + 0.025, 0.035);
      decal(k, "seam", low, inner, out + 0.029);
      // the slats, and the lighter duct sides
      const h = inner[3]![1] - inner[0]![1];
      for (const f of [0.36, 0.7]) {
        const w = Math.abs(inner[1]![0]) + (Math.abs(inner[2]![0]) - Math.abs(inner[1]![0])) * Math.min(1, f * 1.7) - 0.02;
        const y = inner[0]![1] + h * f;
        decal(k, "hub", low, [[-w, y - 0.012], [w, y - 0.012], [w, y + 0.012], [-w, y + 0.012]], out + 0.034);
      }
    }
    const inside = (t: number, y: number): boolean => {
      const a = Math.abs(t) + 0.045;
      // within the grille's slanting edges, clear of the inlets' frames
      if (a > 0.735 + ((y - 0.55) * 0.165) / 0.71 - 0.01) return false;
      const hit = (r: Pt[]): boolean => y > r[0]![1] - 0.022 && y < r[3]![1] + 0.022
        && a - 0.09 < (y < r[2]![1] ? r[1]![0] + ((r[2]![0] - r[1]![0]) * Math.max(0, y - r[1]![1])) / (r[2]![1] - r[1]![1]) : r[3]![0]) + 0.004;
      return !inlets.some(hit);
    };
    honeycomb(k, low, 0.56, 14, 0.9, out + 0.0045, inside);
    // the plate: the maker's type as its number, as on the show trucks
    raisedPanel(k, low, "plate", [[-0.26, 0.385], [0.26, 0.385], [0.26, 0.495], [-0.26, 0.495]], 0.02, 0.04);
    word(k, "seam", low, "VOLVO FH16", 0.235, 0.41, 0.06, 0.036, 0.0125, 0.026, 0.009);
  });
  // the floor over the front wheels, closing the view through the arches
  k.blk("seam", ox - 2.29, ox - 0.62, 1.2, 1.38, -1.14, 1.14);
  // the engine between the wheel arches
  k.blk("hub", ox - 2.25, ox - 0.8, 0.725, 1.21, -0.5, 0.5);
  // the black lip under the bumper, the shell's floor behind it
  k.blk("bumper", ox - 0.5, ox - 0.2, 0.27, 0.34, -1.06, 1.06);
  k.blk("chassis", ox - 0.62, ox - 0.5, 0.42, 0.8, -0.85, 0.85);
}

/** The door's foot with the arch over the front wheel, its grey flare, the steps and the mud flap. */
function lowerSide(k: Kit, p: CabPlace, s: number): void {
  const X = (u: number): number => p.ox - u;
  const ay = axleY(p.r);
  const box = (mat: string, u0: number, u1: number, y0: number, y1: number, a: number, b: number): void => {
    const z = ord(s * a, s * b);
    k.blk(mat, X(u1), X(u0), y0, y1, z[0], z[1]);
  };
  const arc = (r: number, deg: readonly number[]): Pt[] => deg.map((d): Pt => [p.wheelX + r * Math.cos((d * Math.PI) / 180), ay + r * Math.sin((d * Math.PI) / 180)]);
  k.m.scope(s > 0 ? "right arch" : "left arch", () => {
    const outer: Pt[] = [[0.57, 0.74], [0.57, 1.05], [0.57, 1.39], [1.0, 1.39], [1.45, 1.39], [1.9, 1.39], [2.31, 1.39], [2.31, 1.19]];
    archPlate(k, "cab", outer.map(([u, y]): Pt => [X(u), y]), arc(0.765, [15, 32, 50, 68, 90, 108, 118, 124]), s, HALF - 0.1, HALF - 0.002);
    archPlate(k, "bumper", arc(0.815, FLARE), arc(0.735, FLARE), s, 0.92, HALF + 0.028);
    // the shut line going on down the door's foot
    k.m.facets("seam", [[0.585, 0.75], [0.572, 0.75], [0.572, 1.385], [0.585, 0.75], [0.572, 1.385], [0.585, 1.385]].map((q): Vec3 => [X(q[0]!), q[1]!, s * (HALF + 0.003)]), [0, 0, s]);
    box("trim", 2.085, 2.115, 0.24, 1.1, 0.88, HALF);
  });
  k.m.scope(s > 0 ? "right steps" : "left steps", () => {
    box("cab", 0.552, 0.825, 0.312, 0.445, 0.86, HALF - 0.01);
    box("alloy", 0.565, 0.835, 0.44, 0.475, 0.95, HALF + 0.004);
    box("seam", 0.55, 0.81, 0.47, 1.1, 0.8, 1.06);
    box("alloy", 0.56, 0.8, 0.735, 0.765, 1.0, HALF - 0.02);
  });
}
const FLARE: readonly number[] = [6, 28, 50, 70, 90, 110, 130, 150, 166];

/** A plate with an arch in it between two polylines in (x, y), front to back, |z| `za` to `zb` on side `s`; closed. */
export function archPlate(k: Kit, mat: string, outer: readonly Pt[], inner: readonly Pt[], s: number, za: number, zb: number): void {
  const n = outer.length;
  const P = (q: Pt, z: number): Vec3 => [q[0], q[1], s * z];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3): void => k.m.facets(mat, [a, b, c, a, c, d], out);
  for (let i = 0; i + 1 < n; i++) {
    const [a, b, c, d] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
    // each edge's outward side, square to it and away from the other edge
    const up = side(a, b, [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]);
    const down = side(d, c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    quad(P(a, za), P(b, za), P(b, zb), P(a, zb), up);
    quad(P(d, za), P(c, za), P(c, zb), P(d, zb), down);
    quad(P(a, zb), P(b, zb), P(c, zb), P(d, zb), [0, 0, s]);
    quad(P(a, za), P(b, za), P(c, za), P(d, za), [0, 0, -s]);
  }
  const end = (i: number, j: number): void => quad(P(outer[i]!, za), P(outer[i]!, zb), P(inner[i]!, zb), P(inner[i]!, za), side(outer[i]!, inner[i]!, outer[j]!));
  end(0, 1);
  end(n - 1, n - 2);
}
/** The normal of a -> b in (x, y) that looks away from `from`. */
function side(a: Pt, b: Pt, from: Pt): Vec3 {
  const [nx, ny] = [-(b[1] - a[1]), b[0] - a[0]];
  const e = nx * (from[0] - a[0]) + ny * (from[1] - a[1]) > 0 ? -1 : 1;
  return [nx * e, ny * e, 0];
}

/** The tall mirror: a light plank held off the door at its head and foot, the two dark glasses' housings behind it. */
function mirror(k: Kit, ox: number, s: number): void {
  const x = ox - 0.5;
  k.m.scope(s > 0 ? "right mirrors" : "left mirrors", () => {
    const plank = (mat: string, pts: Pt[], x0: number, d: number): void => k.slab(mat, pts.map(([z, y]): Vec3 => [x0, y, s * z]), [-d, 0, 0]);
    // the foot on the dark panel's end, the slanting stay, the plank, the arm at its head
    plank("cab2", [[HALF - 0.05, 2.12], [HALF + 0.05, 2.2], [HALF + 0.05, 2.34], [HALF - 0.05, 2.36]], x - 0.02, 0.16);
    plank("alloy", [[HALF + 0.02, 2.2], [HALF + 0.26, 2.5], [HALF + 0.17, 2.58], [HALF + 0.02, 2.33]], x, 0.09);
    plank("alloy", [[HALF + 0.17, 2.5], [HALF + 0.27, 2.5], [HALF + 0.33, 3.1], [HALF + 0.21, 3.14]], x + 0.01, 0.1);
    plank("trim", [[HALF - 0.08, 3.1], [HALF + 0.22, 3.09], [HALF + 0.24, 3.145], [HALF - 0.08, 3.16]], x - 0.01, 0.07);
    for (const [y0, y1] of [[2.7, 3.07], [2.43, 2.65]] as Array<[number, number]>) {
      const z = ord(s * (HALF + 0.07), s * (HALF + 0.285));
      k.blk("trim", x - 0.19, x - 0.06, y0, y1, z[0], z[1]);
      k.endPanel("glass", -1, x - 0.19, z[0] + 0.02, z[1] - 0.02, y0 + 0.02, y1 - 0.02, 0.006, 0.02);
    }
  });
}
