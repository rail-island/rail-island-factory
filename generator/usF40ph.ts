// The EMD F40PH (1976), Amtrak's cowl locomotive in Phase III and Phase II paint
// (docs/models/us-carbodies.md): the full-width body of flat plate with its grilles, doors
// and ribs, the roof with its fans and hatches, the rear platform. The cab end is in
// usF40phNose.ts, the trucks and tanks in usF40phUnder.ts. Registered with the other North
// American carbodies (usCarbodies.ts).
//
// d is metres back from the nose tip. Positions along the side were read through the solved
// camera of Amtrak 230's side photograph, the left side's from 406 and 257
// (assets/emd-f40ph/SOURCES.md).

import { MeshBuilder as Builder, ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { extrude, paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { type Pt } from "./sliceLoft.ts";
import {
  F40_BLACK, F40_EAVE, F40_FOOT, F40_LENGTH, F40_ROOF, F40_ROOF_W, F40_TIP, F40_W,
  bevelFlat, box, cabD, cabFoot, drawF40Nose, f40Coupler, field, figures, grab, laid, lineOn, noseEdge, noseTop, on, plateOn, rounded, roofFlat, sideFlat, wordmark, AMTRAK_WIDTH,
  type F40Face, type Flat,
} from "./usF40phNose.ts";
import { F40_TRUCKS, drawF40Under } from "./usF40phUnder.ts";

/** The rear wall, and the end of the platform behind it. */
const REAR = 16.09;
const PLATFORM = 16.46;
const X = (d: number) => F40_TIP - d;
/** The ledge between the doors and the grilles' band. */
const LEDGE = 3.56;

// --- liveries -------------------------------------------------------------------------------

const PAL = {
  silver: paint("#b9bdc0", 0.4), silverSeam: paint("#8b9093", 0.55), sillSilver: paint("#d3d5d4", 0.45),
  amBlue: paint("#1b6fb0", 0.4), amRed: paint("#cf3324", 0.4), amWhite: paint("#efefe9", 0.4),
  deepBlue: paint("#2f55b4", 0.4),
  faceBlack: paint("#2d2f32", 0.55), letterBlack: paint("#1f2022", 0.5), seam: paint("#6d7174", 0.6),
  roofSilver: paint("#a9aeb3", 0.4), roofBlack: paint("#26282d", 0.6),
  mesh: paint("#6c6f70", 0.65), meshSlat: paint("#8b8e8e", 0.5), meshDark: paint("#2f3030", 0.8), slatDark: paint("#45484a", 0.7),
  rail: paint("#dfe1df", 0.35), gasket: paint("#151617", 0.8), wiper: paint("#9ea2a4", 0.5), sash: paint("#c4c7c8", 0.35),
  bezel: paint("#aeb2b5", 0.3), lampPlate: paint("#5b5f62", 0.5), lampWall: paint("#54585b", 0.6),
  beacon: paint("#c4202b", 0.35), stripeWhite: paint("#e9e9e4", 0.5),
  boardWhite: paint("#f1f1ea", 0.4), boardGrey: paint("#4c4e51", 0.45), figureGrey: paint("#d9dbdc", 0.4),
  lensClear: { ...paint("#a9b0b2", 0.2), lamp: { role: "tail" } },
  plough: paint("#232426", 0.7), ploughEdge: paint("#3b3d40", 0.6), couplerIron: paint("#4a3f39", 0.8), hoseRubber: paint("#17181a", 0.8), tread: paint("#63676a", 0.7),
  truckIron: paint("#333538", 0.75), truckDark: paint("#25272a", 0.85), truckBox: paint("#424548", 0.7), tankBlack: paint("#2a2c2e", 0.5), wheelRim: paint("#5f6366", 0.5),
  // the panes over the dark cab: lighter than their black surround, as the photographs show them
  cabGlass: { color: "#66737b", metallic: 0.2, roughness: 0.12, glass: true },
} satisfies Record<string, MaterialSpec>;

interface F40Livery {
  title: string;
  /** Paint of the nose and the side, foot to the black or the eaves. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  roof: string;
  sill: string;
  face: F40Face;
  /** The wordmark on the sides: the left and the right side's middle, foot, capital height. */
  /** The black cab field's lower edge at its rear end (0.03 above or below the nose's). */
  patch: number;
  mark: { left: number; right: number; y: number; h: number };
  number: { left: number; right: number; y: number; h: number; w: number; gap: number; weight: number; halo?: string };
  flag: boolean;
  /** The air conditioner over the cab (the 1990s), or the horns, strobes and vents of 1976 on the open roof. */
  modern: boolean;
  /** The distant model's stripes, from the foot to the plain silver over them. */
  far: ReadonlyArray<readonly [number, number, string]>;
}

export const F40_LIVERIES: Record<string, F40Livery> = {
  // Amtrak 406 as photographed in 2011: dark number boards, ditch lights, the silver roof
  phaseIII: {
    title: "Amtrak Phase III",
    bands: [[0, 2.15, "silver"], [2.15, 2.352, "amBlue"], [2.352, 2.555, "amWhite"], [2.555, 2.757, "amRed"], [2.757, 9, "silver"]],
    roof: "roofSilver", sill: "sillSilver",
    face: {
      number: "406", board: "boardGrey", figure: "figureGrey", marker: "lampRed", markerRing: "stripeWhite", boardFigure: { h: 0.15, w: 0.115, gap: 0.022, weight: 0.025 }, edge: false,
      wiper: "gasket", wipers: [[[0.62, 3.95], [0.23, 3.67]], [[1.24, 3.96], [0.78, 3.86]]], ditch: true, stripes: false,
      mark: { z: [0.2, 1.45], y: 2.375, h: 0.3, mat: "letterBlack", halo: "amWhite" },
    },
    patch: 2.99, mark: { left: 9.23, right: 8.93, y: 2.86, h: 0.575 },
    number: { left: 9.25, right: 8.89, y: 2.25, h: 0.29, w: 0.25, gap: 0.06, weight: 0.05, halo: "amWhite" },
    flag: true, modern: true,
    far: [[F40_FOOT, 2.15, "silver"], [2.15, 2.352, "amBlue"], [2.352, 2.555, "amWhite"], [2.555, 2.757, "amRed"]],
  },
  // Amtrak 257 as photographed in June 1980: broad red and blue between white lines, the black roof
  phaseII: {
    title: "Amtrak Phase II",
    bands: [[0, 1.97, "silver"], [1.97, 2.02, "amWhite"], [2.02, 2.36, "deepBlue"], [2.36, 2.42, "amWhite"], [2.42, 2.73, "amRed"], [2.73, 2.78, "amWhite"], [2.78, 9, "silver"]],
    roof: "roofBlack", sill: "silver",
    face: {
      number: "257", board: "boardWhite", figure: "letterBlack", marker: "lensClear", markerRing: "bezel", boardFigure: { h: 0.17, w: 0.15, gap: 0.035, weight: 0.034 }, edge: true,
      wiper: "rail", wipers: [[[0.66, 3.95], [1.0, 3.64]], [[1.28, 3.92], [1.31, 3.48]]], ditch: false, stripes: true,
      mark: { z: [0.29, 1.16], y: 2.475, h: 0.2, mat: "amWhite" },
    },
    patch: 3.05, mark: { left: 9.32, right: 9.32, y: 2.9, h: 0.55 },
    number: { left: 14.5, right: 14.5, y: 2.9, h: 0.53, w: 0.44, gap: 0.1, weight: 0.095 },
    flag: false, modern: false,
    far: [[F40_FOOT, 2.02, "silver"], [2.02, 2.36, "deepBlue"], [2.36, 2.42, "amWhite"], [2.42, 2.75, "amRed"]],
  },
};

// --- the sides ------------------------------------------------------------------------------

/** The black round the cab: its rear edge leans back from the paint's foot to the eaves. */
const PATCH = { foot: 3.75, top: 4.05 };
/** The bands run up to here behind the nose; the plain silver over them follows the black field's edge. */
const BAND_TOP = 2.96;
/** The intake behind the cab, the dynamic brake's grille and the radiators' bank along the side. */
const INTAKE = { rear: 5.74, y: [3.68, 3.96] as const };
const BRAKE = { d: [8.35, 10.15] as const, y: [3.65, 3.96] as const };
const RADIATOR = { d: [11.25, 15.71] as const, y: [3.69, 3.985] as const, posts: [12.8, 14.11] };

/** The side wall in its bands, the black cab patch, the bevel. */
function walls(m: MeshBuilder, l: F40Livery, s: number): void {
  const f = sideFlat(s);
  const front = (y: number) => noseEdge(y);
  const ys = [...new Set([F40_FOOT, BAND_TOP, ...l.bands.flatMap(([a, b]) => [a, b])])].filter((y) => y >= F40_FOOT && y <= BAND_TOP).sort((a, b) => a - b);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [y0, y1] = [ys[i]!, ys[i + 1]!], mid = (y0 + y1) / 2;
    field(m, l.bands.find(([a, b]) => mid >= a && mid < b)![2], f, [[front(y0), y0], [REAR, y0], [REAR, y1], [front(y1), y1]]);
  }
  const [df, yf] = cabFoot(F40_W);
  const f0 = front(F40_BLACK), ym = F40_BLACK + ((l.patch - F40_BLACK) * (df - f0)) / (PATCH.foot - f0);
  field(m, "faceBlack", f, [[f0, F40_BLACK], [df, ym], [df, yf], [front(noseTop()), noseTop()]]);
  field(m, "faceBlack", f, [[df, ym], [PATCH.foot, l.patch], [PATCH.top, F40_EAVE], [cabD(F40_W, F40_EAVE), F40_EAVE], [df, yf]]);
  field(m, "silver", f, [[front(BAND_TOP), BAND_TOP], [PATCH.foot, BAND_TOP], [PATCH.foot, l.patch], [df, ym], [f0, F40_BLACK]]);
  field(m, "silver", f, [[PATCH.foot, BAND_TOP], [REAR, BAND_TOP], [REAR, F40_EAVE], [PATCH.top, F40_EAVE], [PATCH.foot, l.patch]]);
  field(m, l.roof, bevelFlat(s), [[cabD(F40_W, F40_EAVE), F40_EAVE], [REAR, F40_EAVE], [REAR, F40_ROOF], [cabD(F40_ROOF_W, F40_ROOF), F40_ROOF]]);
}

/** A grille: its dark opening with upright or level slats and a rim, on any flat. */
function grille(m: MeshBuilder, f: Flat, d0: number, d1: number, y0: number, y1: number, upright: boolean, back: string, slat: string, pitch: number): void {
  field(m, back, f, box(d0, d1, y0, y1), 0.004);
  const tris: Pt[] = [];
  const bar = (a0: number, a1: number, b0: number, b1: number) => tris.push([a0, b0], [a1, b0], [a1, b1], [a0, b0], [a1, b1], [a0, b1]);
  if (upright) { const n = Math.round((d1 - d0) / pitch); for (let i = 0; i < n; i++) { const c = d0 + ((d1 - d0) * (i + 0.5)) / n; bar(c - pitch * 0.24, c + pitch * 0.24, y0 + 0.012, y1 - 0.012); } }
  else { const n = Math.round((y1 - y0) / pitch); for (let i = 0; i < n; i++) { const c = y0 + ((y1 - y0) * (i + 0.5)) / n; bar(d0 + 0.012, d1 - 0.012, c - pitch * 0.24, c + pitch * 0.24); } }
  laid(m, slat, f, tris, 0.009);
}
/** A raised rim round an opening. */
function rim(m: MeshBuilder, mat: string, f: Flat, d0: number, d1: number, y0: number, y1: number, w: number, p = 0.016): void {
  for (const q of [box(d0 - w, d1 + w, y0 - w, y0), box(d0 - w, d1 + w, y1, y1 + w), box(d0 - w, d0, y0, y1), box(d1, d1 + w, y0, y1)]) plateOn(m, mat, f, q, 0, p);
}

function grilles(m: MeshBuilder, l: F40Livery, s: number): void {
  const f = sideFlat(s), b = bevelFlat(s);
  // the left side's intake reaches forward to the cab's black
  const front = s > 0 ? 4.53 : 4.24;
  m.scope("intake", () => {
    grille(m, f, front, INTAKE.rear, INTAKE.y[0], INTAKE.y[1], true, "mesh", "meshSlat", 0.075);
    grille(m, b, front + 0.06, INTAKE.rear, F40_EAVE + 0.045, 4.31, true, "meshDark", "slatDark", 0.15);
    rim(m, "silver", f, front, INTAKE.rear, INTAKE.y[0], INTAKE.y[1], 0.03);
    // the hatch's edge over side and bevel
    lineOn(m, "seam", f, [[5.82, LEDGE + 0.02], [5.82, F40_EAVE]], 0.022, 0.004);
    lineOn(m, "silverSeam", b, [[5.82, F40_EAVE], [5.82, F40_ROOF]], 0.03, 0.006);
  });
  m.scope("louvre", () => grille(m, f, 6.6, 6.93, 3.71, 3.9, false, "silverSeam", "letterBlack", 0.038));
  m.scope("dynamic brake grille", () => {
    grille(m, f, BRAKE.d[0], BRAKE.d[1], BRAKE.y[0], BRAKE.y[1], true, "mesh", "meshSlat", 0.09);
    grille(m, b, BRAKE.d[0], BRAKE.d[1], F40_EAVE + 0.03, 4.22, true, "meshDark", "slatDark", 0.2);
    rim(m, "silver", f, BRAKE.d[0], BRAKE.d[1], BRAKE.y[0], BRAKE.y[1], 0.025);
    lineOn(m, "silverSeam", b, [[7.75, F40_EAVE], [7.75, F40_ROOF]], 0.025, 0.006);
    if (l.modern) lineOn(m, "silverSeam", b, [[10.55, F40_EAVE], [10.55, F40_ROOF]], 0.025, 0.006);
    else lineOn(m, "silverSeam", b, [[REAR - 0.02, F40_EAVE], [REAR - 0.02, F40_ROOF]], 0.03, 0.006);
  });
  m.scope("radiators", () => {
    const cuts = [RADIATOR.d[0], ...RADIATOR.posts, RADIATOR.d[1]];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [d0, d1] = [cuts[i]! + 0.045, cuts[i + 1]! - 0.045];
      grille(m, f, d0, d1, RADIATOR.y[0], RADIATOR.y[1], false, l.modern ? "mesh" : "meshDark", l.modern ? "meshSlat" : "slatDark", 0.05);
      grille(m, b, d0, d1, F40_EAVE + 0.02, 4.42, false, "meshDark", "slatDark", 0.06);
    }
    // the posts between the banks, up the side and over the bevel
    for (const d of cuts) {
      plateOn(m, "silver", f, box(d - 0.03, d + 0.03, RADIATOR.y[0] - 0.03, F40_EAVE - 0.006), 0, 0.02);
      plateOn(m, l.roof, b, box(d - 0.03, d + 0.03, F40_EAVE + 0.006, 4.44), 0, 0.02);
    }
    plateOn(m, "silver", f, box(RADIATOR.d[0], RADIATOR.d[1], RADIATOR.y[0] - 0.035, RADIATOR.y[0]), 0, 0.014);
  });
}

/** The doors and panels: hairline seams, and the ribs standing on the panels behind the cab and at the rear. */
function panels(m: MeshBuilder, l: F40Livery, s: number): void {
  const f = sideFlat(s);
  const hair = (path: Pt[]) => lineOn(m, "seam", f, path, 0.014, 0.003);
  // the ledge under the grilles
  plateOn(m, "silver", f, box(4.12, REAR, LEDGE - 0.012, LEDGE + 0.012), 0, 0.022);
  m.scope("sill", () => {
    plateOn(m, l.sill, f, box(0.62, REAR, F40_FOOT, F40_FOOT + 0.085), 0, 0.016);
    hair([[0.72, 1.71], [3.2, 1.71]]);
  });
  // each rib in the colours of the bands it crosses
  const rib = (d: number, y0: number, y1: number) => {
    for (const [a, b, mat] of l.bands) { const lo = Math.max(a, y0), hi = Math.min(b, y1); if (hi - lo > 0.01) plateOn(m, mat, f, box(d - 0.02, d + 0.02, lo, hi), 0, 0.028); }
  };
  m.scope("ribs", () => { for (const d of [4.45, 4.9, 5.35, 13.6, 14.12, 14.65, 15.17]) rib(d, 1.78, 3.5); });
  m.scope("panel seams", () => {
    hair([[4.02, 1.78], [4.02, 3.5], [5.78, 3.5], [5.78, 1.78], [4.02, 1.78]]);
    for (const d of [7.55, 8.36, 9.17, 10.25, 11.3, 12.4, 13.08]) hair([[d, 1.78], [d, 3.5]]);
    hair([[5.78, 1.78], [13.08, 1.78]]);
    hair([[5.78, 3.5], [15.6, 3.5]]);
    hair([[13.08, 1.78], [15.6, 1.78], [15.6, 3.5]]);
    // the lockers along the nose's foot and their latches
    hair([[0.8, 2.12], [0.8, 1.71]]);
    hair([[0.8, 2.12], [1.36, 2.12]]);
    hair([[1.4, 1.71], [1.4, 2.31], [3.2, 2.31]]);
    field(m, "seam", f, box(1.06, 1.12, 1.84, 2.0), 0.004);
    for (const d of [1.62, 2.3, 2.95]) field(m, "seam", f, box(d - 0.025, d + 0.025, 2.15, 2.26), 0.004);
  });
}

/** The cab's side: the raked front pane, the sliding one, the door with its own pane, the steps let into the body under it. */
function cabSide(m: MeshBuilder, s: number): void {
  const f = sideFlat(s);
  const pane = (poly: readonly Pt[], sash: string, r: number) => {
    const c: Pt = [poly.reduce((t, q) => t + q[0], 0) / poly.length, poly.reduce((t, q) => t + q[1], 0) / poly.length];
    const grown = (g: number) => poly.map((q): Pt => [q[0] + Math.sign(q[0] - c[0]) * g, q[1] + Math.sign(q[1] - c[1]) * g]);
    plateOn(m, "gasket", f, rounded(grown(0.05), r + 0.04), 0, 0.012);
    field(m, sash, f, rounded(grown(0.022), r + 0.015), 0.015);
    field(m, "cabGlass", f, rounded(poly, r), 0.019);
  };
  m.scope("cab windows", () => {
    pane([[1.93, 3.2], [2.42, 3.2], [2.42, 3.76], [2.04, 3.76]], "gasket", 0.05);
    pane([[2.6, 3.18], [3.12, 3.18], [3.12, 3.78], [2.6, 3.78]], "sash", 0.03);
    // the sliding sash's upright and the wind deflector's arm
    plateOn(m, "sash", f, box(2.845, 2.875, 3.18, 3.78), 0.019, 0.026);
    plateOn(m, "faceBlack", f, box(2.5, 3.2, 3.075, 3.11), 0, 0.06);
  });
  m.scope("cab door", () => {
    // black above, silver below in the body's stripes: the door shows by its seam, its pane and its handle
    lineOn(m, "seam", f, [[3.31, 2.46], [3.8, 2.46], [3.8, 3.92], [3.31, 3.92]], 0.016, 0.004, true);
    pane([[3.41, 3.27], [3.71, 3.27], [3.71, 3.82], [3.41, 3.82]], "sash", 0.05);
    plateOn(m, "rail", f, box(3.68, 3.76, 2.83, 2.86), 0, 0.05);
  });
  m.scope("door steps", () => {
    for (const [y0, y1] of [[2.13, 2.36], [1.73, 1.99]] as const) {
      field(m, "seam", f, rounded(box(3.36, 3.76, y0, y1), 0.03, 2), 0.004);
      plateOn(m, "rail", f, box(3.36, 3.76, y0 - 0.005, y0 + 0.03), 0, 0.055);
      field(m, "silverSeam", f, box(3.4, 3.72, y0 + 0.1, y1 - 0.02), 0.007);
    }
  });
}

/** The rails, on both sides of a door over its steps, their feet let into the sill. */
function rails(m: MeshBuilder, s: number): void {
  const f = sideFlat(s);
  const up = (d: number, y0: number, y1: number) => grab(m, "rail", on(f, d, y0), on(f, d, y1), f.n, 0.055, 0.018);
  for (const d of [3.25, 3.86]) up(d, 1.6, 3.82);
  // the ladder of grab irons at the nose's corner
  for (const y of [1.61, 2.1, 2.6, 3.0]) grab(m, "rail", on(f, 0.86, y), on(f, 1.32, y), f.n, 0.055, 0.017);
  if (s < 0) for (const d of [6.72, 7.29]) up(d, 1.6, 3.5);
}

/** The engine room's door of the left side, between its rails. */
function engineDoor(m: MeshBuilder): void {
  const f = sideFlat(-1);
  lineOn(m, "seam", f, [[6.78, 1.8], [7.2, 1.8], [7.2, 3.46], [6.78, 3.46]], 0.018, 0.004, true);
  plateOn(m, "rail", f, box(7.08, 7.15, 2.5, 2.53), 0, 0.04);
}

/** The flag beside the cab (406's), its canton toward the nose. */
function flag(m: MeshBuilder, s: number): void {
  const f = sideFlat(s), [d0, d1, y0, y1] = [2.42, 2.72, 2.79, 2.98], h = (y1 - y0) / 7;
  for (let i = 0; i < 7; i++) field(m, i % 2 ? "amWhite" : "amRed", f, box(d0, d1, y0 + i * h, y0 + (i + 1) * h), 0.004);
  field(m, "deepBlue", f, box(d0, d0 + 0.13, y0 + 3 * h, y1), 0.008);
}

// --- the roof -------------------------------------------------------------------------------

/** A roof fan in its ring: the blades under a guard of rings and spokes. */
function fan(m: MeshBuilder, d: number, r: number, ring: string): void {
  const N = 16, x = X(d), y0 = F40_ROOF, y1 = y0 + 0.13;
  const P = (a: number, q: number, y: number): Vec3 => [x + q * Math.cos(a), y, q * Math.sin(a)];
  for (let i = 0; i < N; i++) {
    const a = (2 * Math.PI * i) / N, b = (2 * Math.PI * (i + 1)) / N, mid = (a + b) / 2;
    const [ca, sa] = [Math.cos(mid), Math.sin(mid)];
    m.facets(ring, [P(a, r + 0.03, y0), P(b, r + 0.03, y0), P(b, r, y1), P(a, r + 0.03, y0), P(b, r, y1), P(a, r, y1)], [ca, 0.1, sa]);
    m.facets(ring, [P(a, r, y1), P(b, r, y1), P(b, r - 0.06, y1), P(a, r, y1), P(b, r - 0.06, y1), P(a, r - 0.06, y1)], [0, 1, 0]);
    m.facets("meshDark", [P(a, r - 0.06, y1), P(b, r - 0.06, y1), P(b, r - 0.06, y0 + 0.03), P(a, r - 0.06, y1), P(b, r - 0.06, y0 + 0.03), P(a, r - 0.06, y0 + 0.03)], [-ca, 0, -sa]);
    m.facets("meshDark", [P(a, r - 0.06, y0 + 0.03), P(b, r - 0.06, y0 + 0.03), [x, y0 + 0.03, 0]], [0, 1, 0]);
  }
  for (let k = 0; k < 8; k++) {
    const a = (2 * Math.PI * k) / 8;
    m.facets("slatDark", [P(a, 0.14, y0 + 0.055), P(a + 0.5, r - 0.08, y0 + 0.05), P(a + 0.12, r - 0.08, y0 + 0.09)], [0, 1, 0]);
  }
  m.prism("slatDark", ngon(8, 0.15, Math.PI / 8, x, 0), y0 + 0.03, y0 + 0.1);
  // the guard: bars across, lying on the ring
  for (const z of [-0.45, -0.225, 0, 0.225, 0.45]) { const w = Math.sqrt((r - 0.03) ** 2 - z * z); block(m, "slatDark", x - w, x + w, y1 + 0.003, y1 + 0.018, z - 0.011, z + 0.011); }
}

/** A raised hatch on the roof with its edges bevelled in. */
function hatch(m: MeshBuilder, mat: string, d0: number, d1: number, w: number, y0: number, y1: number, e = 0.05): void {
  const ring = (g: number): Array<[number, number]> => [[X(d1) + g, w - g], [X(d0) - g, w - g], [X(d0) - g, -w + g], [X(d1) + g, -w + g]];
  m.loft(mat, ring(0), y0, ring(e), y1);
}

function roof(m: MeshBuilder, l: F40Livery): void {
  const mat = l.roof, y = F40_ROOF, f = roofFlat();
  m.scope("shell", () => {
    const [d0, d1] = [cabD(0, y), cabD(F40_ROOF_W, y)];
    for (const s of [1, -1]) field(m, mat, f, [[d0, 0], [d1, s * F40_ROOF_W], [REAR, s * F40_ROOF_W], [REAR, 0]]);
  });
  m.scope("hatches", () => {
    hatch(m, mat, 3.75, 5.78, 0.99, y, y + 0.05);
    hatch(m, mat, 4.0, 5.55, 0.78, y + 0.05, y + 0.11);
    m.prism("slatDark", ngon(12, 0.16, 0, X(5.0), 0.35), y + 0.11, y + 0.17);
    // the engine hatch, bright on 257: new metal between the black roof's halves
    hatch(m, l.modern ? mat : "roofSilver", 5.88, 7.4, 1.0, y, y + 0.09);
    hatch(m, mat, 6.35, 7.2, 0.5, y + 0.09, y + 0.13);
    for (const d of [7.95, 10.2, 11.15, 15.85]) lineOn(m, l.roof === "roofBlack" ? "ploughEdge" : "silverSeam", f, [[d, -F40_ROOF_W + 0.01], [d, F40_ROOF_W - 0.01]], 0.022, 0.004);
    // the lifting lugs along the bevel's head
    for (const d of [5.9, 8.05, 10.75, 15.2]) for (const s of [1, -1]) block(m, "slatDark", X(d) - 0.03, X(d) + 0.03, y, y + 0.09, ...side(s, 0.9, 0.93));
  });
  m.scope("exhaust", () => {
    hatch(m, "slatDark", 10.36, 11.02, 0.42, y, y + 0.16, 0.04);
    m.emit("smoke", [X(10.69), y + 0.175, 0], 0.25);
    block(m, "exhaust", X(10.94), X(10.44), y + 0.161, y + 0.175, -0.3, 0.3);
  });
  m.scope("fans", () => { for (const d of [9.33, 12.04, 13.48, 14.93]) m.scope("fan", () => fan(m, d, 0.66, l.roof === "roofBlack" ? "roofBlack" : "silverSeam")); });
  // trumpets of an air horn: their mouths toward e
  const trumpet = (d: number, z: number, h: number, e: number, len: number, mt: string) => {
    const x = X(d);
    m.sweep(mt, "x", ngon(8, 0.03, 0, z, y + h), x - e * 0.1, ngon(8, 0.085, 0, z, y + h), x + e * len);
  };
  if (l.modern) {
    m.scope("air conditioner", () => {
      // the long box behind the cab front, its nose a grille
      hatch(m, "faceBlack", 1.8, 3.35, 0.62, y, y + 0.18, 0.03);
      for (let k = 0; k < 4; k++) block(m, "slatDark", X(1.8) - 0.03, X(1.8) + 0.012, y + 0.02 + k * 0.038, y + 0.04 + k * 0.038, -0.58, 0.58);
      for (const s of [1, -1]) grab(m, "rail", [X(1.95), y, s * 0.84], [X(2.45), y, s * 0.84], [0, 1, 0], 0.08);
    });
    m.scope("horn", () => {
      block(m, "horn", X(3.68), X(3.45), y, y + 0.05, -0.2, 0.2);
      for (const [z, h, e, len] of [[-0.16, 0.1, 1, 0.3], [0, 0.18, 1, 0.36], [0.16, 0.1, 1, 0.26]] as const) trumpet(3.56, z, h, e, len, "horn");
      for (const z of [-0.16, 0, 0.16]) m.rod("horn", [X(3.56), y + 0.03, z], [X(3.56), y + (z === 0 ? 0.18 : 0.1), z], 0.02, 4);
    });
  } else {
    m.scope("horn", () => {
      // the five-chime horn at the cab roof's front edge, the two strobes beside it
      block(m, "slatDark", X(2.3), X(2.0), y, y + 0.045, -0.34, 0.34);
      for (const [z, h, len] of [[-0.3, 0.1, 0.3], [-0.15, 0.2, 0.38], [0, 0.1, 0.42], [0.15, 0.2, 0.34], [0.3, 0.1, 0.26]] as const) {
        trumpet(2.15, z, h, 1, len, "bezel");
        m.rod("bezel", [X(2.15), y + 0.03, z], [X(2.15), y + h, z], 0.018, 4);
      }
      for (const s of [1, -1]) {
        m.prism("slatDark", ngon(10, 0.08, 0, X(2.05), s * 0.75), y, y + 0.05);
        m.prism("bezel", ngon(10, 0.06, 0, X(2.05), s * 0.75), y + 0.05, y + 0.16);
      }
    });
    m.scope("vents", () => {
      m.prism("slatDark", ngon(12, 0.18, 0, X(3.0), -0.42), y, y + 0.1);
      m.prism("slatDark", ngon(12, 0.18, 0, X(3.0), 0.42), y, y + 0.1);
    });
  }
}

// --- the rear -------------------------------------------------------------------------------

/** The flat rear wall over its open platform: the door, lamps, sockets, rails and the coupler. */
function rear(m: MeshBuilder, l: F40Livery): void {
  const x = X(REAR), f: Flat = { o: [x, 0, 0], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0] };
  m.scope("shell", () => {
    field(m, "silver", f, box(-F40_W, F40_W, F40_FOOT, F40_EAVE));
    field(m, l.roof, f, [[-F40_W, F40_EAVE], [F40_W, F40_EAVE], [F40_ROOF_W, F40_ROOF], [-F40_ROOF_W, F40_ROOF]]);
  });
  m.scope("door", () => {
    plateOn(m, "silver", f, rounded(box(-0.36, 0.36, 1.7, 3.52), 0.08, 2), 0, 0.03);
    lineOn(m, "seam", f, rounded(box(-0.38, 0.38, 1.68, 3.54), 0.08, 2), 0.02, 0.004, true);
    plateOn(m, "gasket", f, rounded(box(-0.23, 0.23, 2.72, 3.36), 0.08, 2), 0.03, 0.04);
    field(m, "cabGlass", f, rounded(box(-0.19, 0.19, 2.76, 3.32), 0.06, 2), 0.045);
    plateOn(m, "rail", f, box(0.24, 0.3, 2.45, 2.62), 0.03, 0.07);
  });
  m.scope("panels", () => {
    for (const s of [1, -1]) {
      lineOn(m, "seam", f, [[s * 0.62, 1.8], [s * 1.36, 1.8], [s * 1.36, 3.5], [s * 0.62, 3.5]], 0.016, 0.003, true);
      plateOn(m, "faceBlack", f, box(s * 0.66, s * 1.0, 1.95, 2.2), 0, 0.06);
      for (const z of [0.75, 0.91]) m.rod("hoseRubber", [x - 0.05, 2.0, s * z], [x - 0.16, 1.7, s * (z - 0.08)], 0.03, 6);
    }
  });
  m.scope("lamps", () => {
    for (const s of [1, -1]) {
      extrude(m, "faceBlack", "x", ngon(12, 0.1, 0, s * 1.12, 3.8), [x - 0.05, x]);
      extrude(m, "lampRed", "x", ngon(12, 0.075, 0, s * 1.12, 3.8), [x - 0.062, x - 0.05]);
    }
    extrude(m, "faceBlack", "x", ngon(12, 0.13, 0, 0, 3.86), [x - 0.05, x]);
    extrude(m, "lampHead", "x", ngon(12, 0.1, 0, 0, 3.86), [x - 0.062, x - 0.05]);
  });
  m.scope("platform", () => {
    block(m, l.sill, X(PLATFORM), x, F40_FOOT, F40_FOOT + 0.1, -F40_W, F40_W);
    block(m, "tread", X(PLATFORM) + 0.03, x - 0.02, F40_FOOT + 0.103, F40_FOOT + 0.115, -F40_W + 0.05, F40_W - 0.05);
    block(m, "underframe", X(PLATFORM) + 0.04, x + 0.2, 0.72, F40_FOOT, -1.2, 1.2);
    for (const s of [1, -1]) {
      // the corner's two looped rails, and the steps hanging under the platform
      for (const z of [1.5, 0.52]) {
        m.rod("rail", [X(PLATFORM) + 0.05, F40_FOOT + 0.1, s * z], [X(PLATFORM) + 0.05, 2.55, s * z], 0.018, 6);
        m.rod("rail", [X(PLATFORM) + 0.05, 2.55, s * z], [x + 0.005, 2.72, s * z], 0.018, 6);
      }
      m.rod("rail", [X(PLATFORM) + 0.05, 2.25, s * 1.5], [X(PLATFORM) + 0.05, 2.25, s * 0.52], 0.014, 6);
      for (const d of [16.0, 16.4]) block(m, "truckDark", X(d) - 0.02, X(d) + 0.02, 0.42, F40_FOOT, ...side(s, 1.42, 1.5));
      for (const y of [0.45, 0.82, 1.19]) { block(m, "truckDark", X(16.38), X(16.02), y, y + 0.03, ...side(s, 1.24, 1.5)); block(m, "rail", X(16.38), X(16.02), y + 0.004, y + 0.03, ...side(s, 1.502, 1.52)); }
      for (const z of [0.62, 0.74]) m.rod("hoseRubber", [X(PLATFORM) + 0.03, 1.2, s * z], [X(PLATFORM) - 0.03, 0.62, s * (z - 0.1)], 0.028, 6);
    }
    // the chain across the gangway
    m.rod("rail", [X(PLATFORM) + 0.05, 2.4, -0.52], [X(PLATFORM) + 0.05, 2.4, 0.52], 0.01, 4);
  });
  m.scope("coupler", () => f40Coupler(m, -1, -X(PLATFORM) + 0.06, F40_LENGTH / 2));
}

// --- the locomotive, its parameters and distant model ----------------------------------------

function build(l: F40Livery): MeshBuilder {
  const m = new Builder({ ...CARBODY_PALETTE, ...PAL });
  m.scope("nose", () => drawF40Nose(m, l.bands, l.face, l.sill));
  m.scope("body", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("shell", () => walls(m, l, s));
        m.scope("grilles", () => grilles(m, l, s));
        m.scope("panels", () => panels(m, l, s));
        m.scope("cab", () => cabSide(m, s));
        // the small black louvre low in the left side of 1976
        if (s < 0 && !l.modern) m.scope("low louvre", () => grille(m, sideFlat(s), 9.85, 10.06, 2.17, 2.67, false, "gasket", "slatDark", 0.06));
        if (s < 0) m.scope("engine room door", () => engineDoor(m));
        m.scope("handrails", () => rails(m, s));
        const f = sideFlat(s), at = (p: { left: number; right: number }) => (s > 0 ? p.right : p.left);
        m.scope("wordmark", () => {
          const half = 1.31; // 2.62 m long on both sides
          wordmark(m, f, at(l.mark) + s * half, -s, l.mark.y, l.mark.h, "letterBlack", undefined, (2 * half) / (AMTRAK_WIDTH * l.mark.h), 0.006);
        });
        const n = l.number;
        m.scope("number", () => figures(m, f, l.face.number, at(n), -s, n.y, n.h, n.w, n.gap, n.weight, "letterBlack", n.halo));
        if (l.flag) m.scope("flag", () => flag(m, s));
      });
  });
  m.scope("roof", () => roof(m, l));
  m.scope("rear end", () => rear(m, l));
  m.scope("running gear", () => drawF40Under(m, X, REAR));
  return m;
}

export const F40_PARAMS: readonly ParamSpec[] = [
  { name: "livery", title: "Livery", default: "phaseIII", values: Object.entries(F40_LIVERIES).map(([value, v]) => ({ value, title: v.title })) },
];
const pick = (params?: ParamValues): F40Livery => F40_LIVERIES[resolveParams(F40_PARAMS, params).livery!]!;

export function emdF40ph(params?: ParamValues): MeshBuilder { return build(pick(params)); }

/** From afar, in under 100 triangles: the raked nose under the upright cab front, the bevelled roof, every stripe, the black cab and its panes, plain and in their own light grey: the dark LOD glass would not show on the black. */
export function emdF40phLod(params?: ParamValues): MeshBuilder {
  const l = pick(params), m = new Builder({ ...CARBODY_PALETTE, ...PAL, cabPane: { color: PAL.cabGlass!.color, roughness: 0.3 } });
  const face = (mat: string, pts: Vec3[], n: Vec3) => {
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
    m.facets(mat, tris, n);
  };
  // the vee of nose and cab front drawn flat, half way back along its sweep
  const nose = (y: number) => X(0.172 * (y - 1.69) + 0.22), cab = (y: number) => X(1.45 + 0.2 * (y - 3.42)), back = X(REAR);
  const crown = 3.24, foot = 3.33, patch = X(3.9), W = F40_W;
  m.scope("body", () => {
    for (const [y0, y1, mat] of l.far) {
      for (const s of [1, -1]) face(mat, [[nose(y0), y0, s * W], [back, y0, s * W], [back, y1, s * W], [nose(y1), y1, s * W]], [0, 0, s]);
      face(mat, [[nose(y0), y0, -W], [nose(y0), y0, W], [nose(y1), y1, W], [nose(y1), y1, -W]], [1, 0, 0]);
    }
    const top = l.far[l.far.length - 1]![1], black = F40_BLACK;
    for (const s of [1, -1]) {
      const z = s * W;
      face("silver", [[nose(top), top, z], [patch, top, z], [patch, black, z], [nose(black), black, z]], [0, 0, s]);
      face("silver", [[patch, top, z], [back, top, z], [back, F40_EAVE, z], [patch, F40_EAVE, z]], [0, 0, s]);
      face("faceBlack", [[nose(black), black, z], [patch, black, z], [patch, F40_EAVE, z], [cab(F40_EAVE), F40_EAVE, z], [cab(foot), foot, z], [nose(crown), crown, z]], [0, 0, s]);
      face("cabPane", [[X(2.0), 3.2, z + s * 0.02], [X(3.12), 3.2, z + s * 0.02], [X(3.12), 3.77, z + s * 0.02], [X(2.0), 3.77, z + s * 0.02]], [0, 0, s]);
      face(l.roof, [[cab(F40_EAVE), F40_EAVE, z], [back, F40_EAVE, z], [back, F40_ROOF, s * F40_ROOF_W], [cab(F40_ROOF), F40_ROOF, s * F40_ROOF_W]], [0, 1, s]);
      face("cabPane", [[cab(3.42) + 0.03, 3.42, s * 0.08], [cab(3.42) + 0.03, 3.42, s * 1.4], [cab(3.9) + 0.03, 3.9, s * 1.4], [cab(3.9) + 0.03, 3.9, s * 0.08]], [1, 0, 0]);
      // the radiators, over the side and the bevel as one dark band
      face("meshDark", [[X(RADIATOR.d[1]), 4.03, s * (W + 0.01)], [X(RADIATOR.d[0]), 4.03, s * (W + 0.01)], [X(RADIATOR.d[0]), 4.4, s * 1.17], [X(RADIATOR.d[1]), 4.4, s * 1.17]], [0, 1, s]);
    }
    face("silver", [[nose(top), top, -W], [nose(top), top, W], [nose(black), black, W], [nose(black), black, -W]], [1, 0, 0]);
    face("faceBlack", [[nose(black), black, -W], [nose(black), black, W], [nose(crown), crown, W], [nose(crown), crown, -W]], [1, 0, 0]);
    face("faceBlack", [[nose(crown), crown, -W], [nose(crown), crown, W], [cab(foot), foot, W], [cab(foot), foot, -W]], [0, 1, 0]);
    face("faceBlack", [[cab(foot), foot, -W], [cab(foot), foot, W], [cab(F40_EAVE), F40_EAVE, W], [cab(F40_ROOF), F40_ROOF, F40_ROOF_W], [cab(F40_ROOF), F40_ROOF, -F40_ROOF_W], [cab(F40_EAVE), F40_EAVE, -W]], [1, 0, 0]);
    face(l.roof, [[cab(F40_ROOF), F40_ROOF, -F40_ROOF_W], [cab(F40_ROOF), F40_ROOF, F40_ROOF_W], [back, F40_ROOF, F40_ROOF_W], [back, F40_ROOF, -F40_ROOF_W]], [0, 1, 0]);
    face("silver", [[back, F40_FOOT, -W], [back, F40_FOOT, W], [back, F40_EAVE, W], [back, F40_ROOF, F40_ROOF_W], [back, F40_ROOF, -F40_ROOF_W], [back, F40_EAVE, -W]], [-1, 0, 0]);
    face("underframe", [[nose(F40_FOOT), F40_FOOT, -W], [nose(F40_FOOT), F40_FOOT, W], [back, F40_FOOT, W], [back, F40_FOOT, -W]], [0, -1, 0]);
  });
  // the trucks and the tank as open-topped boxes under the floor
  m.scope("running gear", () => {
    const under = (x0: number, x1: number, y: number, w: number) => {
      for (const s of [1, -1]) face("truckDark", [[x0, y, s * w], [x1, y, s * w], [x1, F40_FOOT, s * w], [x0, F40_FOOT, s * w]], [0, 0, s]);
      for (const [x, n] of [[x0, -1], [x1, 1]] as Array<[number, number]>) face("truckDark", [[x, y, -w], [x, y, w], [x, F40_FOOT, w], [x, F40_FOOT, -w]], [n, 0, 0]);
    };
    for (const d of F40_TRUCKS) under(X(d) - 1.95, X(d) + 1.95, 0.05, 1.1);
  });
  return m;
}
