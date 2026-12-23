// The Iveco S-Way's cab: the high-roof AS sleeper of the blue tractor photographed at Vilanova de
// Arousa (docs/models/world-trucks-detail.md), drawn through the truck spec's `ownCab` on painted
// skins (truckSkin.ts). Its chassis, wheels and trailers are in ivecoSWay.ts. Metres, +X forward;
// `u` is metres back from the bumper's front; the front axle stands at u 1.45.
//
// Measured on the photographs in assets/iveco-s-way/ (SOURCES.md):
// - side (denain-iveco-s-way-d-amazon-03, the same AS cab on a 4x2; 380 px/m at the near side in a
//   2.36 times enlarged crop, the tyre 1.04 m): door seams u 0.23 and 1.45, cab back 2.21; window
//   sill 2.34 at u 1.30 falling to 2.25 at 0.64, head 3.02; blind quarter panel u 1.45 to 1.96, 2.36
//   to 3.01; locker u 1.50 to 2.20, 1.71 to 2.14; handle cup u 1.09 to 1.45, 1.68 to 1.91; door's
//   foot 1.71 falling to 1.53; fender's crease 1.59 falling to 1.33; arch flare 1.26 at the top,
//   0.63 ahead of the axle; roof joint 3.16 to 3.28; roof 3.57 at u 0.34, 3.75 at 0.6, 3.87 at 1.05,
//   3.97 from 1.9; visor's end u 0.5, 3.15 to 3.36, its lip 2.92 at u 0.1; deflector to u 2.79,
//   narrowing to 2.60 at the roof;
// - head-on (np-lastwagen-bei-edeka-2024, 417 px/m in a four times enlarged crop): grille 1.87 m wide
//   at 1.865 m, 1.46 at 1.17, 1.27 at 0.75, foot 0.51 (0.9 m); its upper edge dips to 1.65 between z
//   +-0.45; letters 1.73 to 1.86, 0.70 m long; black foot of the windscreen 2.10 in the middle, 2.21
//   at the pillars; glass 2.23 to 2.95 under the visor; visor to 3.2, 2.38 m wide; lamps 0.75 to 0.93
//   beside the grille, 1.0 to 1.15 at the corner; the gap over them 1.17 rising to 1.30; plate 0.33
//   to 0.46; roof 1.9 m wide at 3.74, 1.4 m at 3.87;
// - Vilanova three-quarter: five bars, each a bright line over a grey blade that deepens to the
//   sides, black mesh between; camera arms under the roof's joint in place of the mirrors; blind
//   quarter panel in the cab's colour.

import type { Vec3 } from "./meshCore.ts";
import { strokeText } from "./strokeFont.ts";
import { ord, type CabPlace, type CabResult, type CabSpec, type Kit } from "./truckKit.ts";
import { bothSides, cabFrontSkin, capSkin, closeSkin, decal, knotAt, layOn, offsetSkin, paintedSkin, raisedPanel, sideT, type CabFront, type Field, type Knots, type Pt, type Skin } from "./truckSkin.ts";
import { archPlate } from "./volvoFh16Cab.ts";

const FLAT = 0.9;
const CORNER = 0.36;
const BOW = 0.045;
/** Half the cab's width. */
export const HALF = 1.235;
/** The cab's back wall. */
const BACK = 2.21;
/** Where the bumper's shell ends and the cab's begins. */
const SPLIT = 1.3;

const U_LOW: Array<[number, number]> = [[0.27, 0.075], [0.34, 0.015], [0.5, 0], [0.75, 0], [SPLIT, 0.025]];
const U_UP: Array<[number, number]> = [[SPLIT, 0.025], [1.85, 0.045], [2.1, 0.06], [2.25, 0.15], [3.25, 0.385]];
const HW_LOW: Array<[number, number]> = [[0.27, 1.19], [0.34, 1.225], [0.5, HALF], [SPLIT, HALF]];
const HW_UP: Array<[number, number]> = [[SPLIT, HALF], [2.1, HALF], [2.25, 1.23], [3.25, 1.2]];
const shape = { bow: BOW, flat: FLAT, corner: CORNER };

const LOWER: CabFront = { ...shape, u: U_LOW, hw: HW_LOW, round: [[0.27, 0.335], [SPLIT, 0.335]], back: 0.385, ys: [0.27, 0.34, 0.5, 0.75, SPLIT] };
const UPPER: CabFront = { ...shape, u: U_UP, hw: HW_UP, round: [[SPLIT, 0.335], [2.1, 0.335], [2.25, 0.42], [3.25, 0.6]], back: BACK, ys: [SPLIT, 1.85, 2.1, 2.25, 3.25] };
/** Both together, for what crosses the joint: the grille's bars and the front panels beside it. */
const FACE: CabFront = { ...shape, u: [...U_LOW, ...U_UP.slice(1)], hw: [...HW_LOW, ...HW_UP.slice(1)], round: [[0.27, 0.335], [2.1, 0.335], [2.25, 0.42], [3.25, 0.6]], back: BACK, ys: [0.27, 0.34, 0.5, 0.75, SPLIT, 1.85, 2.1, 2.25] };
/** The roof's cap, bulging out over the windscreen's head and drawn in all round towards its crown. */
const ROOF: CabFront = {
  ...shape,
  u: [[3.2, 0.24], [3.38, 0.25], [3.57, 0.35], [3.75, 0.6], [3.87, 1.0], [3.94, 1.45], [3.97, 1.8]],
  hw: [[3.2, 1.21], [3.38, 1.205], [3.57, 1.16], [3.75, 1.05], [3.87, 0.88], [3.94, 0.69], [3.97, 0.52]],
  round: [[3.2, 0.62], [3.38, 0.66], [3.57, 0.85], [3.75, 1.15], [3.87, 1.5], [3.94, 1.85], [3.97, 2.05]],
  back: BACK, ys: [3.2, 3.38, 3.57, 3.75, 3.87, 3.94, 3.97],
};
/** The sun visor: the roof's front carried on down and forward, round both corners. */
const VISOR: CabFront = {
  ...shape,
  u: [[2.92, 0.085], [3.2, 0.19], [3.37, 0.22]],
  hw: [[2.92, 1.215], [3.2, 1.225], [3.37, 1.222]],
  round: [[2.92, 0.46], [3.37, 0.6]],
  back: 0.8, ys: [2.92, 3.2, 3.37],
};

/** The skin's `t` of the point z off the centre line on the front or its corner. */
function zT(f: CabFront, z: number, y: number): number {
  const wide = Math.max(...f.hw.map((h) => h[1]));
  const hw = knotAt(f.hw, y);
  const flat = (f.flat * hw) / wide;
  const a = Math.abs(z);
  const t = a <= flat ? (a * wide) / hw : f.flat + (f.corner * Math.asin(Math.min(1, (a - flat) / (hw - flat))) * 2) / Math.PI;
  return z < 0 ? -t : t;
}
/** The skin's `t` of the point u back on the right corner or side. */
function uT(f: CabFront, u: number, y: number): number {
  const r = knotAt(f.round, y);
  if (u >= r) return sideT(f, u, y);
  const u0 = knotAt(f.u, y) + f.bow;
  return f.flat + (f.corner * Math.acos(Math.max(-1, Math.min(1, 1 - (u - u0) / (r - u0)))) * 2) / Math.PI;
}
/** A point of the face at z, a point of its right corner or side at u. */
const F = (z: number, y: number): Pt => [zT(FACE, z, y), y];
const S = (u: number, y: number): Pt => [uT(FACE, u, y), y];
const mirrored = (pts: readonly Pt[], s: number): Pt[] => pts.map(([t, y]): Pt => [t * s, y]);
const both = [-1, 1];

/** The grille's half width by height: cut in at its foot, widening up to its corners. */
const GRILLE: Knots = [[0.51, 0.45], [0.6, 0.59], [1.865, 0.935]];
const gW = (y: number): number => knotAt(GRILLE, y);
/** The bars: their heights in the middle, half the middle's width, their rise to the grille's sides. */
const BARS: readonly number[] = [1.47, 1.255, 1.04, 0.835, 0.64];
const KINK = 0.43;
const RISE = 0.19;

/** Lettering on a skin, read from ahead, centred. */
function word(k: Kit, mat: string, s: Skin, text: string, y0: number, h: number, w: number, gap: number, by: number, bar: number, shift = 0): void {
  const o = offsetSkin(s, by);
  const half = (text.length * w + (text.length - 1) * gap) / 2 + shift;
  k.m.facets(mat, strokeText(text, half, y0, h, w, gap, true, bar).map((p): Vec3 => o.at(p[0], p[1])), [1, 0, 0]);
}

/** The cab: shell, front panels, grille, lamps, bumper, doors, visor, roof, camera arms, arches and steps. */
export function ivecoSWayCab(k: Kit, c: CabSpec, p: CabPlace): CabResult {
  const ox = p.ox;
  const face = cabFrontSkin(ox, FACE);
  shells(k, ox);
  k.keep("cab", ox - BACK, ox - 0.1, 1.2, 3.2, -HALF, HALF);
  k.lastShell = k.boxes.length - 1;
  k.pane("front", [ox - 0.4, ox - 0.1], [2.22, 2.95], [-1.1, 1.1]);
  k.pane("side", [ox - 1.3, ox - 0.5], [2.3, 3.02], [-HALF, HALF], 20);
  k.keep("cab", ox - BACK, ox - 0.4, 3.2, 3.9, -1.13, 1.13, 40);
  k.keep("seam", ox - 0.55, ox - 0.12, 2.93, 3.25, -1.21, 1.21, 28);
  k.keep("cab", ox - 0.8, ox, 0.27, 1.2, -HALF, HALF, 30);
  k.keep("grille", ox - 0.3, ox + 0.02, 0.52, 1.8, -0.72, 0.72, 26);
  frontPanels(k, face);
  grille(k, face);
  lamps(k, ox);
  sides(k, face);
  visor(k, ox);
  roof(k, ox);
  for (const s of both) {
    arch(k, p, s);
    step(k, ox, s);
  }
  // the floor over the front wheels, the engine between them, the frame's front end behind the bumper
  k.blk("seam", ox - 2.18, ox - 0.42, 1.2, 1.32, -1.12, 1.12);
  k.blk("hub", ox - 2.3, ox - 0.85, 0.7, 1.21, -0.46, 0.46);
  k.blk("chassis", ox - 0.7, ox - 0.4, 0.36, 0.8, -0.84, 0.84);
  // the rear wall's ribs and the dark gap the deflectors close
  k.blk("trim", ox - BACK - 0.07, ox - BACK + 0.02, 1.25, 3.5, -1.1, 1.1);
  return { back: ox - BACK - 0.08, top: c.top, hw: HALF, front: ox - 0.1, steps: ox - 2.12, roof: ox - 1.0 };
}

/** The painted shells: the bumper's and the cab's, the windscreen in its black frame, the windows, the grille's dark ground. */
function shells(k: Kit, ox: number): void {
  const low = cabFrontSkin(ox, LOWER);
  const up = cabFrontSkin(ox, UPPER);
  const ground: Pt[] = [F(-gW(0.51), 0.51), F(gW(0.51), 0.51), F(gW(0.6), 0.6), F(gW(1.865), 1.865), F(-gW(1.865), 1.865), F(-gW(0.6), 0.6)];
  const pillar = S(0.5, 2.33)[0];
  const fields: Field[] = [
    { mat: "grille", pts: ground },
    // the scuttle, dipping in the middle, and the pillars back to the door windows
    { mat: "seam", pts: [[-pillar, 2.235], [-0.55, 2.11], [0.55, 2.11], [pillar, 2.235], [S(0.62, 3.25)[0], 3.25], [-S(0.62, 3.25)[0], 3.25]] },
    { mat: "glass", pts: [F(-1.09, 2.27), F(-0.5, 2.225), F(0.5, 2.225), F(1.09, 2.27), F(1.085, 3.25), F(-1.085, 3.25)] },
    ...bothSides("seam", [S(1.38, 2.3), S(0.64, 2.21), S(0.42, 2.34), S(0.52, 3.055), S(1.38, 3.055)]),
    ...bothSides("glass", [S(1.3, 2.34), S(0.66, 2.255), S(0.49, 2.375), S(0.57, 3.02), S(1.3, 3.02)]),
  ];
  k.m.scope("cab shell", () => {
    paintedSkin(k, up, "cab", fields);
    capSkin(k, "seam", up, SPLIT, false);
    capSkin(k, "seam", up, 3.25, true);
    closeSkin(k, "cab", up);
  });
  k.m.scope("bumper shell", () => {
    paintedSkin(k, low, "cab", [{ mat: "grille", pts: ground }]);
    capSkin(k, "seam", low, SPLIT, true);
    capSkin(k, "seam", low, 0.27, false);
    closeSkin(k, "seam", low);
  });
}

/** The panels standing off the shell: the two beside the grille, the middle one with IVECO dipping into it, the scuttle's wipers. */
function frontPanels(k: Kit, face: Skin): void {
  k.m.scope("front panels", () => {
    for (const s of both) {
      raisedPanel(k, face, "cab", mirrored([F(gW(1.215) + 0.012, 1.215), S(0.225, 1.325), S(0.225, 2.13), F(1.06, 2.05), F(0.965, 1.9), F(gW(1.865) + 0.012, 1.865)], s), 0.03, 0.045);
    }
    raisedPanel(k, face, "cab", [F(-0.45, 1.652), F(0.45, 1.652), F(0.945, 1.895), F(1.03, 2.045), F(0.55, 2.1), F(-0.55, 2.1), F(-1.03, 2.045), F(-0.945, 1.895)], 0.022, 0.035);
    // the name: a plain bar for its I, the rest in the stroke font
    layOn(k, "chrome", face, [[0.302, 1.725], [0.35, 1.725], [0.35, 1.868], [0.302, 1.868]], 0.03);
    word(k, "chrome", face, "VECO", 1.735, 0.125, 0.14, 0.02, 0.03, 0.038, -0.045);
    for (const s of both) {
      // the shadow in the joint between the middle panel and the ones beside it, the bumper's joints
      const line = (a: Pt, b: Pt): void => decal(k, "seam", face, mirrored([[a[0] - 0.008, a[1]], [a[0] + 0.008, a[1]], [b[0] + 0.008, b[1]], [b[0] - 0.008, b[1]]], s), 0.005);
      line(F(0.955, 1.885), F(1.045, 2.043));
      decal(k, "seam", face, mirrored([F(1.045, 2.04), S(0.225, 2.13), S(0.225, 2.146), F(1.045, 2.056)], s), 0.005);
      line(F(0.565, 0.3), F(0.565, 0.53));
    }
  });
  k.m.scope("wipers", () => {
    const up = cabFrontSkin(face.at(0, 0.5)[0], UPPER);
    const o = offsetSkin(up, 0.028);
    for (const [a, b, e] of [[0.16, 0.3, 1.0], [-0.92, -0.78, -0.05]] as Array<[number, number, number]>) {
      k.rod("seam", o.at(a, 2.17), o.at(b, 2.285), 0.016, 4);
      k.rod("seam", o.at(b, 2.285), o.at(e, 2.27), 0.012, 4);
    }
  });
}

/** The grille: black mesh in rows that follow the bars, five bars of a bright line over a grey blade. */
function grille(k: Kit, face: Skin): void {
  k.m.scope("grille", () => {
    /** How far a line that is at y in the middle has risen at z. */
    const lift = (z: number): number => Math.max(0, (Math.abs(z) - KINK) / (0.8 - KINK)) * RISE;
    const zones: Array<[number, number]> = [[1.62, 1.47], [1.4, 1.255], [1.185, 1.04], [0.97, 0.835], [0.765, 0.64], [0.565, 0.5]];
    for (const [top, foot] of zones) {
      const rows = Math.floor((top - foot - 0.03) / 0.035);
      for (let r = 0; r < rows; r++) {
        const y = top - 0.012 - r * 0.035;
        for (let i = r % 2 ? 0.5 : 0; i < 12; i++) for (const s of i === 0 ? [1] : both) {
          const z = s * i * 0.084;
          const [ya, yb] = [y + lift(Math.abs(z) - 0.029), y + lift(Math.abs(z) + 0.029)];
          if (Math.abs(z) + 0.035 > gW(Math.min(ya, yb) - 0.012)) continue;
          // under the middle panel's edge nothing shows
          if (yb > 1.64 + Math.max(0, Math.abs(z) - 0.45) * 0.49) continue;
          const [a, b] = [Math.abs(z) - 0.029, Math.abs(z) + 0.029];
          const pts = [F(a, ya - 0.007), F(b, yb - 0.007), F(b, yb + 0.007), F(a, ya + 0.007)];
          layOn(k, "hub", face, i === 0 ? [F(-0.029, y - 0.007), F(0.029, y - 0.007), F(0.029, y + 0.007), F(-0.029, y + 0.007)] : mirrored(pts, s), 0.004);
        }
      }
    }
    for (const y of BARS) {
      raisedPanel(k, face, "bumper", [F(-KINK, y - 0.04), F(KINK, y - 0.04), F(KINK, y + 0.03), F(-KINK, y + 0.03)], 0.034, 0.05,
        [{ mat: "alloy", pts: [F(-KINK, y), F(KINK, y), F(KINK, y + 0.03), F(-KINK, y + 0.03)] }]);
      const yo = y + RISE;
      const [e, eb] = [gW(yo) - 0.012, gW(yo - 0.125) - 0.012];
      for (const s of both) raisedPanel(k, face, "bumper", mirrored([F(KINK, y - 0.04), F(eb, yo - 0.125), F(e, yo + 0.03), F(KINK, y + 0.03)], s), 0.034, 0.05,
        [{ mat: "alloy", pts: mirrored([F(KINK, y), F(e, yo), F(e, yo + 0.03), F(KINK, y + 0.03)], s) }]);
    }
    // the radar's cover at its foot
    raisedPanel(k, face, "trim", [F(-0.15, 0.525), F(0.15, 0.525), F(0.15, 0.6), F(-0.15, 0.6)], 0.02, 0.03);
  });
}

/** The lamps swept back from the grille round the corners, the gap over them, the bumper's blades, lip and plate. */
function lamps(k: Kit, ox: number): void {
  const low = cabFrontSkin(ox, LOWER);
  const T = (z: number, y: number): Pt => [zT(LOWER, z, y), y];
  const U = (u: number, y: number): Pt => [uT(LOWER, u, y), y];
  const lamp: [Pt, Pt, Pt, Pt] = [T(0.655, 0.73), U(0.315, 0.985), U(0.3, 1.165), T(0.7, 0.93)];
  /** Across the lamp from its inner edge (0) to its outer one (1), up from its foot. */
  const L = (a: number, h: number): Pt => {
    const [p, q, r, e] = lamp;
    const lo: Pt = [p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a];
    const hi: Pt = [e[0] + (r[0] - e[0]) * a, e[1] + (r[1] - e[1]) * a];
    return [lo[0] + (hi[0] - lo[0]) * h, lo[1] + (hi[1] - lo[1]) * h];
  };
  k.m.scope("lamps", () => {
    for (const s of both) {
      const lay = (mat: string, pts: readonly Pt[], by: number): void => decal(k, mat, low, mirrored(pts, s), by);
      lay("seam", lamp, 0.004);
      // the light line: along the foot from the grille, then up to the outer corner
      lay("lampHead", [L(0.05, 0.07), L(0.56, 0.05), L(0.56, 0.2), L(0.07, 0.19)], 0.009);
      lay("lampHead", [L(0.56, 0.05), L(0.72, 0.36), L(0.68, 0.52), L(0.56, 0.2)], 0.009);
      lay("lampHead", [L(0.72, 0.36), L(0.97, 0.7), L(0.97, 0.86), L(0.68, 0.52)], 0.009);
      // the lens bowls over it, their bright rims, the turn signal in the outer foot
      for (const [a0, a1, h0, h1] of [[0.12, 0.27, 0.32, 0.86], [0.31, 0.45, 0.32, 0.86], [0.49, 0.6, 0.5, 0.86]] as Array<[number, number, number, number]>) {
        lay("steel", [L(a0, h0), L(a1, h0), L(a1 + 0.02, h1), L(a0 + 0.02, h1)], 0.008);
        lay("lampHead", [L(a0 + 0.035, h0 + 0.12), L(a1 - 0.025, h0 + 0.12), L(a1 - 0.015, h1 - 0.12), L(a0 + 0.045, h1 - 0.12)], 0.012);
      }
      lay("lampAmber", [L(0.76, 0.14), L(0.96, 0.3), L(0.96, 0.5), L(0.78, 0.27)], 0.009);
      // the dark gap between the bumper and the front panel, wedge-shaped at the grille
      lay("seam", [T(gW(1.17) + 0.004, 1.165), U(0.335, 1.278), U(0.335, 1.3), T(1.08, 1.29), T(gW(1.22) + 0.004, 1.222)], 0.005);
    }
  });
  k.m.scope("bumper", () => {
    for (const s of both) {
      // the blade under each lamp, standing off the bumper's middle
      raisedPanel(k, low, "cab", mirrored([T(0.58, 0.3), U(0.333, 0.3), U(0.333, 0.955), U(0.2, 0.9), T(0.64, 0.66)], s), 0.042, 0.055);
      layOn(k, "seam", low, mirrored([U(0.262, 0.62), U(0.292, 0.6), U(0.292, 0.86), U(0.262, 0.86)], s), 0.046);
    }
    // the black lip with its bright edge
    k.blk("trim", ox - 0.42, ox - 0.11, 0.205, 0.285, -1.04, 1.04);
    k.blk("steel", ox - 0.2, ox - 0.098, 0.255, 0.275, -0.92, 0.92);
    raisedPanel(k, low, "plate", [[-0.26, 0.335], [0.26, 0.335], [0.26, 0.45], [-0.26, 0.45]], 0.018, 0.035, [{ mat: "art2", pts: [[0.225, 0.335], [0.26, 0.335], [0.26, 0.45], [0.225, 0.45]] }]);
    word(k, "seam", low, "S-WAY", 0.36, 0.066, 0.05, 0.02, 0.022, 0.01);
  });
}

/** The sides: shut lines, handle, locker, blind quarter panel and the fender's bulge over the wheel. */
function sides(k: Kit, face: Skin): void {
  const P = (u: number, y: number): Pt => S(u, y);
  k.m.scope("doors", () => {
    for (const s of both) {
      const line = (u0: number, y0: number, u1: number, y1: number, w = 0.013, mat = "seam", by = 0.004): void => {
        const d = Math.hypot(u1 - u0, y1 - y0);
        const [nu, ny] = [(-(y1 - y0) / d) * (w / 2), ((u1 - u0) / d) * (w / 2)];
        layOn(k, mat, face3(face), mirrored([P(u0 + nu, y0 + ny), P(u1 + nu, y1 + ny), P(u1 - nu, y1 - ny), P(u0 - nu, y0 - ny)], s), by);
      };
      // the door: behind, along its foot, over its head
      line(1.45, 1.6, 1.45, 3.13);
      line(1.09, 1.71, 0.36, 1.555);
      line(0.62, 3.13, 1.45, 3.13);
      line(0.36, 2.2, 0.36, 1.555);
      // the shut line going on under the locker, the locker, the blind quarter panel's rim
      line(1.46, 1.68, 2.2, 1.665);
      line(1.51, 1.72, 1.51, 2.14);
      line(2.17, 1.72, 2.17, 2.14);
      line(1.51, 1.72, 2.17, 1.72);
      line(1.51, 2.14, 2.17, 2.14);
      const rim: Array<[number, number]> = [[1.5, 3.01], [1.58, 3.0], [1.96, 2.7], [1.95, 2.47], [1.5, 2.36]];
      for (let i = 0; i + 1 < rim.length; i++) line(rim[i]![0], rim[i]![1], rim[i + 1]![0], rim[i + 1]![1], 0.028);
      // the handle in its black cup
      raisedPanel(k, face3(face), "seam", mirrored([P(1.44, 1.69), P(1.1, 1.69), P(1.09, 1.725), P(1.21, 1.905), P(1.44, 1.92)], s), 0.008, 0.02);
      raisedPanel(k, face3(face), "trim", mirrored([P(1.37, 1.78), P(1.16, 1.75), P(1.16, 1.785), P(1.37, 1.825)], s), 0.029, 0.02);
      // the bulge that runs down over the wheel to the lamp
      raisedPanel(k, face3(face), "cab", mirrored([P(2.12, SPLIT - 0.006), P(0.345, SPLIT - 0.006), P(0.345, 1.345), P(0.75, 1.475), P(1.1, 1.575), P(1.85, 1.6), P(2.03, 1.53)], s), 0.029, 0.035);
    }
  });
}
/** The face carried up the doors to the roof's joint (the face's own rows end under the windscreen). */
const face3 = (face: Skin): Skin => (face.ys[face.ys.length - 1]! > 3 ? face : { ...face, ys: [...face.ys, 3.25] });

/** The sun visor on the roof's front, its soffit back to the windscreen, the lamps in its ends. */
function visor(k: Kit, ox: number): void {
  const v = cabFrontSkin(ox, VISOR);
  const up = cabFrontSkin(ox, UPPER);
  const end = (u: number, y: number): number => uT(VISOR, u, y);
  k.m.scope("sun visor", () => {
    const [a, b] = [end(0.53, 3.12), end(0.62, 3.37)];
    const lip = 0.88;
    // a band of one depth: level across the front, climbing back along the sides
    raisedPanel(k, v, "seam", [[-lip, 2.925], [lip, 2.925], [lip, 3.205], [-lip, 3.205]], 0.012, 0.085);
    raisedPanel(k, v, "seam", [[-0.8, 2.945], [0.8, 2.945], [0.74, 3.17], [-0.74, 3.17]], 0.028, 0.03);
    for (const s of both) {
      raisedPanel(k, v, "seam", mirrored([[lip, 2.925], [a, 3.12], [b, 3.365], [lip, 3.205]], s), 0.012, 0.085);
      decal(k, "plate", v, mirrored([[0.98, 3.12], [1.15, 3.16], [1.16, 3.215], [1.0, 3.18]], s), 0.018);
      decal(k, "steel", v, mirrored([[1.02, 3.143], [1.12, 3.167], [1.125, 3.19], [1.03, 3.168]], s), 0.022);
    }
    // its underside, from the lip back into the windscreen's head
    const foot = (t: number): number => (Math.abs(t) <= lip ? 2.925 : 2.925 + ((3.12 - 2.925) * (Math.abs(t) - lip)) / (a - lip));
    const cols = [-a, -1.14, -1.02, -lip, -0.468, 0, 0.468, lip, 1.02, 1.14, a];
    for (let i = 0; i + 1 < cols.length; i++) {
      const [t0, t1] = [cols[i]!, cols[i + 1]!];
      const o = offsetSkin(v, -0.02);
      const [p, q] = [o.at(t0, foot(t0) + 0.004), o.at(t1, foot(t1) + 0.004)];
      const back = (t: number): Vec3 => {
        const y = foot(t) + 0.12;
        const w = up.at(t, Math.min(3.24, y));
        return [w[0] - 0.01, w[1], w[2] * 0.995];
      };
      k.m.facets("seam", [p, q, back(t1), p, back(t1), back(t0)], [0, -1, 0]);
    }
  });
}

/** The roof's cap with its raised middle and hatch, the joint under it, the camera arms and the kerb mirrors. */
function roof(k: Kit, ox: number): void {
  const r = cabFrontSkin(ox, ROOF);
  k.m.scope("roof", () => {
    paintedSkin(k, r, "cab", []);
    capSkin(k, "seam", r, 3.2, false);
    capSkin(k, "cab", r, 3.97, true);
    closeSkin(k, "cab", r);
    // the middle standing off the shoulders, which gives the two creases back from the visor
    raisedPanel(k, r, "cab", [[-0.84, 3.38], [0.84, 3.38], [0.66, 3.75], [0.6, 3.93], [-0.6, 3.93], [-0.66, 3.75]], 0.022, 0.035);
    raisedPanel(k, r, "seam", [[-0.36, 3.83], [0.36, 3.83], [0.4, 3.92], [-0.4, 3.92]], 0.034, 0.03);
    // the dark joint between the cab and its roof, and the shoulder's crease over it
    for (const s of both) {
      decal(k, "seam", r, mirrored([[sideT(ROOF, 0.68, 3.215), 3.215], [sideT(ROOF, 2.2, 3.215), 3.215], [sideT(ROOF, 2.2, 3.25), 3.25], [sideT(ROOF, 0.68, 3.25), 3.25]], s), 0.005);
      raisedPanel(k, r, "cab", mirrored([[sideT(ROOF, 0.95, 3.4), 3.4], [sideT(ROOF, 2.19, 3.4), 3.4], [sideT(ROOF, 2.19, 3.62), 3.62], [sideT(ROOF, 1.35, 3.62), 3.62]], s), 0.018, 0.03);
    }
  });
  for (const s of both) k.m.scope(s > 0 ? "right camera arm" : "left camera arm", () => {
    // a painted blade over a black one, swept out and back from the roof's joint
    const arm = (mat: string, y0: number, y1: number, e: number): void => k.slab(mat, [[ox - 0.6 + e, y1, s * (1.16 + e)], [ox - 0.86, y1, s * (1.16 + e)], [ox - 1.02, y1 + 0.015, s * (1.46 + e)], [ox - 0.84 + e, y1 + 0.015, s * (1.5 + e)]], [0, y0 - y1, 0]);
    arm("cab", 3.255, 3.315, 0);
    arm("seam", 3.2, 3.265, -0.015);
    k.blk("seam", ox - 1.045, ox - 0.98, 3.205, 3.3, ...ord(s * 1.38, s * 1.45));
  });
  // the kerb mirror over the right door, the front mirror on its stalk at the windscreen's head
  k.m.scope("kerb mirrors", () => {
    k.slab("trim", [[ox - 0.66, 3.12, 1.2], [ox - 1.0, 3.12, 1.2], [ox - 0.96, 3.06, 1.42], [ox - 0.72, 3.06, 1.42]], [0, -0.1, 0]);
    k.slab("trim", [[ox - 0.12, 2.9, 0.78], [ox - 0.12, 2.83, 1.08], [ox - 0.12, 2.9, 1.12], [ox - 0.12, 2.97, 0.82]], [-0.1, 0, 0]);
    k.rod("trim", [ox - 0.17, 2.93, 0.95], [ox - 0.36, 3.08, 0.9], 0.016, 4);
  });
}

/** The fender over the front wheel, painted, in its dark flare, and the guard behind the wheel. */
function arch(k: Kit, p: CabPlace, s: number): void {
  const X = (u: number): number => p.ox - u;
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([u, y]): Pt => [X(u), y]);
  k.m.scope(s > 0 ? "right arch" : "left arch", () => {
    const outer: Pt[] = [[0.42, 0.7], [0.395, 1.0], [0.36, SPLIT + 0.012], [0.8, SPLIT + 0.012], [1.2, SPLIT + 0.012], [1.6, SPLIT + 0.012], [2.2, SPLIT + 0.012], [2.2, 1.29], [2.09, 1.17]];
    const inner: Pt[] = [[0.8, 0.76], [0.83, 0.9], [0.93, 1.06], [1.1, 1.18], [1.32, 1.24], [1.56, 1.24], [1.8, 1.17], [1.95, 1.06], [2.0, 1.02]];
    archPlate(k, "cab", at(outer), at(inner), s, HALF - 0.12, HALF + 0.016);
    // the flare, wider over the top
    const rim: Pt[] = [[0.8, 0.72], [0.83, 0.93], [0.93, 1.1], [1.1, 1.215], [1.32, 1.268], [1.56, 1.268], [1.8, 1.205], [1.97, 1.085], [2.07, 0.9]];
    const hole: Pt[] = [[0.862, 0.72], [0.89, 0.89], [0.98, 1.03], [1.135, 1.13], [1.33, 1.178], [1.55, 1.178], [1.76, 1.125], [1.91, 1.02], [2.02, 0.87]];
    archPlate(k, "trim", at(rim), at(hole), s, 0.9, HALF + 0.03);
    k.sidePanel("marker", s, HALF + 0.03, X(0.86), X(0.81), 0.8, 0.88, 0.006, 0.012);
    // the guard and its flap down behind the wheel
    const z = ord(s * 0.88, s * (HALF - 0.005));
    k.blk("trim", X(2.12), X(2.055), 0.2, 1.02, z[0], z[1]);
    k.blk("trim", X(2.19), X(2.06), 1.0, SPLIT, ...ord(s * 0.85, s * (HALF - 0.012)));
  });
}

/** The steps ahead of the wheel: the bumper's corner carried back round a dark well with its treads. */
function step(k: Kit, ox: number, s: number): void {
  const X = (u: number): number => ox - u;
  const box = (mat: string, u0: number, u1: number, y0: number, y1: number, a: number, b: number): void => {
    const z = ord(s * a, s * b);
    k.blk(mat, X(u1), X(u0), y0, y1, z[0], z[1]);
  };
  k.m.scope(s > 0 ? "right step" : "left step", () => {
    const o = HALF - 0.004;
    box("cab", 0.375, 0.845, 0.262, 0.35, 0.88, o);
    k.slab("cab", [[X(0.72), 0.34, s * o], [X(0.845), 0.34, s * o], [X(0.845), 0.735, s * o], [X(0.79), 0.735, s * o]], [0, 0, -s * 0.3]);
    box("seam", 0.36, 0.8, 0.345, 0.76, 0.8, 1.06);
    box("hub", 0.4, 0.735, 0.343, 0.365, 1.0, o - 0.012);
    box("trim", 0.375, 0.79, 0.69, 0.765, 1.0, o - 0.02);
    // the dark joint between the bumper's corner and the fender
    box("seam", 0.37, 0.405, 0.35, 1.29, 0.95, HALF - 0.03);
  });
}
