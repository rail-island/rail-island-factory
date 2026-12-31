// Swiss units on the series kit (shinkansen.ts): the RAe TEE II, the "Roter
// Pfeil" railcar, the tilting ICN, the Giruno, the FV-Dosto, SBB's FLIRT and
// KISS (the Stadler bases, seriesHelpers.ts) and the Rhaetian Railway's
// metre-gauge Allegra. See docs/models/switzerland-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { arrowFittings } from "./roterPfeil.ts";
import { ALLEGRA, rhbAllegra, rhbAllegraLod } from "./rhbAllegra.ts";
import { SBB_FLIRT, sbbFlirt, sbbFlirtLod } from "./sbbFlirt.ts";
import { RAE_TEE, sbbRaeTee, sbbRaeTeeLod } from "./sbbRaeTee.ts";
import { SBB_KISS, sbbKiss, sbbKissLod } from "./sbbKiss.ts";
import { ICN, sbbIcn, sbbIcnLod } from "./sbbIcn.ts";
import { GIRUNO, sbbGiruno, sbbGirunoLod } from "./sbbGiruno.ts";

const SBB_RED = "#eb0000";

/** SBB's and the Rhaetian Railway's schemes: white with the red and grey bands, the TEE, the RhB red. */
export function chLivery(kind: "sbb" | "sbbRegio" | "tee" | "gottardo" | "rhb" | "redArrow", number: string): ShinkansenLivery {
  const pal = (p: Record<string, string>) => ({ roofG: c("#9aa0a5", 0.6), skirtG: c("#3a3d40", 0.75), cabMask: c("#1d1f22", 0.3), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, c(v)])) });
  switch (kind) {
    case "sbb": return { title: "SBB", number, palette: pal({ white: "#f1f1ee", grey: "#4d5257", red: SBB_RED }), bands: [[0, 1.3, "grey"], [1.3, 1.42, "red"], [1.42, 9, "white"]], roof: "roofG", skirt: "skirtG" };
    case "sbbRegio": return { title: "SBB Regio", number, palette: pal({ white: "#f1f1ee", red: SBB_RED, grey: "#4d5257" }), bands: [[0, 1.25, "grey"], [1.25, 1.45, "red"], [1.45, 9, "white"]], roof: "roofG", skirt: "skirtG" };
    case "tee": return { title: "TEE", number, palette: pal({ red: "#8a1c2b", beige: "#e3d3a6" }), bands: [[0, 1.85, "red"], [1.85, 2.9, "beige"], [2.9, 9, "red"]], roof: "roofG", skirt: "skirtG" };
    case "gottardo": return { title: "Gottardo grey", number, palette: pal({ grey: "#9aa0a5", red: SBB_RED, dark: "#4d5257" }), bands: [[0, 1.85, "dark"], [1.85, 1.95, "red"], [1.95, 9, "grey"]], roof: "roofG", skirt: "skirtG" };
    case "rhb": return { title: "RhB red", number, palette: pal({ red: "#c8102e", white: "#f1f1ee", grey: "#4d5257" }), bands: [[0, 1.3, "grey"], [1.3, 9, "red"]], roof: "roofG", skirt: "skirtG" };
    case "redArrow": return { title: "Red Arrow", number, palette: { ...pal({ red: "#c8102e", cream: "#e6dcc0" }), roofS: c("#a9adb0", 0.45) }, bands: [[0, 9, "red"]], roof: "roofS", skirt: "skirtG" };
  }
}

/**
 * The Roter Pfeil's cab (the SBB works drawing L 56926, photo-sbb-historic-pl-166-00003-cle-2-4-203-206-sbb.jpg,
 * and the photographs): it stands behind the low bonnet (roterPfeil.ts), its front a vee in plan - two
 * panes either side of the centre post 2.0 m behind the tip, raked back 0.3 m, and a wide pane on each arm
 * reaching back to 3.05 m - under the roof's brow, which juts out over the panes with the top lamp on it.
 */
const ARROW_DJOIN = 3.25;
const ARROW_END: SeriesCabFace = {
  dJoin: ARROW_DJOIN, dSide: ARROW_DJOIN, first: 5.5, roofFrom: 2.85, cols: [8, 3, 1, 1], tolerance: 0.015, reach: 0.45,
  // the vee: 1.05 m deep under the windscreens, the arms' outer edge upright at 3.05 m; flattening over the roof
  bulge: [[1.55, 1.04], [2.1, 1.02], [2.68, 0.74], [2.76, 0.7], [2.86, 0.72], [2.94, 0.63], [3.026, 0.52], [3.106, 0.4], [3.175, 0.28], [3.232, 0.18], [3.275, 0.1], [3.31, 0]],
  // the rows above the windscreens are the body's own roof arc's, so the face meets it without a crack
  profile: [[1.55, 2.0], [2.12, 2.0], [2.68, 2.3], [2.76, 2.33], [2.83, 2.25], [2.85, 2.23], [2.94, 2.2], [3.026, 2.28], [3.106, 2.47], [3.175, 2.68], [3.232, 2.88], [3.275, 3.03], [3.301, 3.12], [3.31, 3.25]],
  corner: [[1.55, 0.2], [2.8, 0.2], [2.94, 0.3], [3.106, 0.3], [3.175, 0.2], [3.232, 0.12], [3.275, 0.07], [3.31, 0.01]],
  rows: [1.55, 1.64, 2.12, 2.4, 2.62, 2.68, 2.76, 2.83, 2.85, 2.94, 3.026, 3.106, 3.175, 3.232, 3.275, 3.301, 3.31],
  // the centre panes and their surrounds; the wide panes' sills follow the bonnet's dome down to the arms
  masks: [{ lat: [-0.61, -0.02], y: [2.15, 2.71], r: 0.04, mat: "rubber" }, { lat: [0.02, 0.61], y: [2.15, 2.71], r: 0.04, mat: "rubber" }],
  panes: [{ lat: [-0.58, -0.05], y: [2.18, 2.68], r: 0.03 }, { lat: [0.05, 0.58], y: [2.18, 2.68], r: 0.03 }],
  fields: [
    { mat: "rubber", pts: [[0.64, 2.11], [1.24, 1.97], [1.24, 2.71], [0.64, 2.71]] }, { mat: "rubber", pts: [[-1.24, 1.97], [-0.64, 2.11], [-0.64, 2.71], [-1.24, 2.71]] },
    { mat: "cabGlass", pts: [[0.67, 2.14], [1.21, 2.0], [1.21, 2.68], [0.67, 2.68]] }, { mat: "cabGlass", pts: [[-1.21, 2.0], [-0.67, 2.14], [-0.67, 2.68], [-1.21, 2.68]] },
  ],
  roofLamp: [0, 3.0, 0.1],
  // the distant model: the bonnet low ahead of the cab
  lod: {
    profile: [[0.62, 0.05], [1.6, 0.15], [2.12, 1.9], [3.31, 3.0]],
    corner: [[0.62, 0.1], [3.31, 0.1]], rows: [0.62, 1.6, 2.12, 3.31], bulge: 0, glass: false,
  },
};

/** The railcar's paint: SBB red, the grey roof, aluminium doors and "S B B - C F F" spaced out in metal letters, as on the drawing. */
const ARROW_LIVERY: ShinkansenLivery = {
  title: "Red Arrow", number: "RCe 604",
  palette: { roofG: c("#9aa0a5", 0.6), skirtG: c("#2e3134", 0.8), cabMask: c("#1d1f22", 0.3), red: c("#c41e1a"), roofS: c("#a9adb0", 0.45), alu: c("#c3c7ca", 0.3) },
  bands: [[0, 9, "red"]], roof: "roofS", skirt: "skirtG", doors: [[0, 9, "alu"]],
  // the third class numerals behind the doors
  endLettering: [{ text: "S B B - C F F", d: 7.5, y: 1.08, h: 0.2, mat: "alu" }, { text: "3", d: 2.95, y: 1.0, h: 0.2, mat: "alu" }, { text: "3", d: 12.05, y: 1.0, h: 0.2, mat: "alu" }],
};

/** The bonnet's, the roof's and the underfloor's fittings (roterPfeil.ts). */
const ARROW_FIT = {
  C: 3.31, dJoin: ARROW_DJOIN, roof: "roofS", B: 0.62, W: 1.45, paint: { body: "red", skirt: "skirtG" },
  // the three resistor grids of the electric brake, from the cab without the pantograph
  resistors: [[3.7, 5.7], [6.73, 8.73], [9.77, 11.71]] as ReadonlyArray<readonly [number, number]>,
};

/** The body between the cab faces (15.0 m): the doors behind the cabs, seven windows 1.5 m apart between them. */
const ARROW_LAYOUT = {
  doors: [[1.25, 2.03, -1], [12.97, 13.75, 1]] as ReadonlyArray<readonly [number, number, number]>,
  windows: Array.from({ length: 7 }, (_, i): readonly [number, number] => [2.41 + 1.5 * i, 3.6 + 1.5 * i]),
};

export const RED_ARROW: ShinkansenSeries = {
  // the RCe 2/4 after its buffers came in 1944: 21.5 m over the bonnets, 22.4 m over the buffers
  endLength: 22.4, midLength: 22.4, W: 1.45, Y: 1.0, S: 2.85, C: 3.31, lean: 0.97, B: 0.62, A: 0.7,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: ARROW_END,
  // one cab side window behind the face's join, as on the drawing (the two rebuilt RAe 2/4 had a second)
  cabWindows: [[0.03, 0.83, 2.0, 2.66]],
  windows: [[1.64, 2.62]], windowW: 1.19, pitch: 1.5, door: [0.72, 2.66, 1.64, 2.6], doorW: 0.78,
  layout: { end: ARROW_LAYOUT, middle: ARROW_LAYOUT }, numberAt: [-7.0, 0.9, 0.1],
  // the diamond pantograph over the trailing bogie (cab I)
  bogieCentres: 16.3, wheelR: 0.45, wheelbase: 2.5, single: true, endPantograph: true, pantograph: "diamond",
  liveries: { redArrow: ARROW_LIVERY },
  fittings: (m, b, X, car) => arrowFittings(m, b, X, car, ARROW_FIT),
  weight: { end: 40, middle: 40 }, power: 380, maxspeed: 125,
};

/**
 * The FV-Dosto's livery, read from photo-sbb-rabe-502-203-ossingen.jpg, photo-sbb-rabe-502-405.jpg, the
 * near side view photo-sbb-rabe-502-at-94-85-1-502-201-0-velim.jpg (its door leaf and service door as the
 * scale) and a side view: white over a dark lower band, red doors with a blue head; the red cab carried
 * back over the roof's edge to 7.7 m and a black sweep under it, its front edge curving from the chin up
 * and back to the shoulder at 4.4 m, its back edge one straight line from the white's point 1.4 m behind
 * the tip just over the dark band up to the shoulder at 6.75 m, the cab's side window in it.
 */
const DOSTO_WHITE_EDGE: Pt[] = [[1.2, 1.36], [1.22, 1.38], [1.72, 2.45], [2.1, 3.2], [2.48, 3.95], [2.86, 4.6], [3.24, 5.4], [3.6, 6.1], [3.95, 6.75]];
const DOSTO_RED_EDGE: Pt[] = [[0.9, 1.05], [1.0, 1.15], [1.34, 1.36], [1.72, 1.5], [2.1, 1.76], [2.48, 2.03], [2.86, 2.38], [3.24, 2.78], [3.53, 3.27], [3.78, 3.85], [3.9, 4.4], [3.95, 5.0]];
const DOSTO_SBB: ShinkansenLivery = {
  title: "SBB", number: "502 203",
  palette: {
    white: c("#f1f1ee"), dark: c("#2c3034", 0.55), red: c(SBB_RED), black: c("#17191b", 0.45), roofG: c("#5c6166", 0.6), skirtG: c("#232528", 0.75), cabMask: c("#17191b", 0.3),
    blue: c("#2a4f9e"), cream: c("#ddd5b8", 0.5), lampBox: c("#8d9397", 0.25), amber: c("#f08a1c", 0.4),
  },
  // white up to the upper deck's window tops, the dark grey roof band from the shoulder just above them
  bands: [[0, 1.2, "dark"], [1.2, 3.94, "white"], [3.94, 9, "roofG"]], doors: [[0, 2.62, "red"], [2.62, 9, "blue"]],
  roof: "roofG", skirt: "skirtG",
  // d behind the tip; the red covers the body up to the black's front edge
  endSweeps: [
    { mat: "red", front: [[0.9, -9], [3.95, -9]], back: DOSTO_RED_EDGE },
    // on the cab's sides: the dark lower band forward to the red, the white's point over it
    { mat: "dark", front: DOSTO_RED_EDGE, back: [[0.9, 3.3], [1.2, 3.3]] },
    { mat: "white", front: DOSTO_WHITE_EDGE, back: [[1.2, 3.3], [2.2, 3.3]] },
    { mat: "black", front: DOSTO_RED_EDGE, back: DOSTO_WHITE_EDGE },
    // the cab's side window in the black: a flat sill, its front edge raked parallel to the sweep
    { mat: "cabGlass", front: [[2.55, 2.72], [3.45, 3.82]], back: [[2.55, 3.98], [3.45, 3.98]] },
  ],
  // the red over the roof's edge, its rear end slanted back toward the top
  endRoofEdge: { mat: "red", y: 4.45, d: [3.3, 6.75, 7.7] },
  endLettering: [{ text: "SBB CFF FFS", d: 8.05, y: 2.66, h: 0.13, mat: "lettering" }],
};

/**
 * The FV-Dosto's front (photo-sbb-rabde-502-009.jpg, -203-ossingen, -405 and a side view): the chin
 * forward at the coupler and the face raked back about 45 degrees over 3.3 m to the roof, with wide
 * rounded corners. A tall black mask nearly the face's width holds the windscreen, the two lamp
 * clusters under its lower corners and the SBB emblem on a narrower panel below; a white rim follows
 * it, the red round it.
 */
const DOSTO_FACE: SeriesCabFace = {
  dJoin: 3.3, dSide: 2.6, first: 10.3, roofFrom: 4.45, wrap: true, bulge: 0.1, cols: [8, 4, 1, 2], tolerance: 0.02,
  profile: [[0.72, 0.35], [0.9, 0.08], [1.15, 0], [1.4, 0.03], [1.75, 0.15], [2.2, 0.45], [2.7, 0.85], [3.3, 1.4], [3.8, 1.95], [4.1, 2.35], [4.35, 2.75], [4.5, 3.05], [4.6, 3.3]],
  corner: [[0.72, 0.8], [2.2, 0.8], [3.3, 0.75], [4.0, 0.6], [4.35, 0.4], [4.6, 0.1]],
  rows: [0.72, 0.9, 0.95, 1.15, 1.24, 1.47, 1.75, 2.0, 2.12, 2.25, 2.45, 2.5, 2.64, 2.7, 3.3, 3.55, 3.7, 3.8, 3.85, 3.95, 4.04, 4.15, 4.28, 4.35, 4.45, 4.52, 4.6],
  bands: () => [[0, 0.95, "skirtG"], [0.95, 9, "red"]],
  // the black mask narrows from the windscreen to the emblem's panel; the white rim follows it
  fields: [
    { mat: "white", pts: [[-1.16, 4.28], [1.16, 4.28], [1.22, 2.6], [1.18, 2.2], [1.03, 1.6], [0.88, 1.33], [0.62, 1.24], [-0.62, 1.24], [-0.88, 1.33], [-1.03, 1.6], [-1.18, 2.2], [-1.22, 2.6]] },
    { mat: "cabMask", pts: [[-1.1, 4.7], [1.1, 4.7], [1.12, 2.6], [1.08, 2.12], [0.95, 2.0], [0.9, 1.7], [0.78, 1.53], [0.58, 1.47], [-0.58, 1.47], [-0.78, 1.53], [-0.9, 1.7], [-0.95, 2.0], [-1.08, 2.12], [-1.12, 2.6]] },
  ],
  // the lamp clusters' pale housings under the windscreen's lower corners
  masks: [{ lat: [-1.1, -0.58], y: [2.15, 2.48], r: 0.09, mat: "lampBox" }, { lat: [0.58, 1.1], y: [2.15, 2.48], r: 0.09, mat: "lampBox" }],
  panes: [{ lat: [-1.0, 1.0], y: [2.64, 4.15], r: 0.12 }],
  // the destination display behind the windscreen's top (line and destination in amber); the SBB
  // emblem: a cross, its bar ending in arrowheads
  decals: [
    { mat: "amber", pts: [[-0.62, 3.96], [-0.45, 3.96], [-0.45, 4.04], [-0.62, 4.04]] },
    { mat: "amber", pts: [[-0.38, 3.97], [0.12, 3.97], [0.12, 4.03], [-0.38, 4.03]] },
    { mat: "white", pts: [[-0.13, 1.83], [0.13, 1.83], [0.13, 1.87], [-0.13, 1.87]] },
    { mat: "white", pts: [[-0.025, 1.76], [0.025, 1.76], [0.025, 1.94], [-0.025, 1.94]] },
    { mat: "white", pts: [[-0.22, 1.85], [-0.12, 1.76], [-0.12, 1.94]] },
    { mat: "white", pts: [[0.22, 1.85], [0.12, 1.94], [0.12, 1.76]] },
  ],
  lamps: [[-0.9, 2.32, 0.11, "lampHead"], [0.9, 2.32, 0.11, "lampHead"], [-0.71, 2.28, 0.06, "lampHead"], [0.71, 2.28, 0.06, "lampHead"]], roofLamp: [0, 4.32, 0.07],
  wipers: [[[0.0, 2.68], [-0.55, 3.55]]],
};

export const FV_DOSTO: ShinkansenSeries = {
  endLength: 26.8, midLength: 25.0, W: 1.4, Y: 1.2, S: 3.95, C: 4.6, lean: 0.97, B: 0.72, A: 0.9,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: DOSTO_FACE,
  // the doors under the upper deck's windows, a narrow window in the leaf
  windows: [[1.18, 1.9], [3.3, 3.93]], windowW: 1.0, pitch: 1.5, door: [1.0, 2.85, 1.5, 2.4], doorW: 1.4, doorGlassW: 0.32, upperOverDoors: true,
  // the doors at the low floor's ends, inside the bogies, its windows between them (d behind the body's end):
  // the end car's from a side view and photo-sbb-rabe-502-405.jpg with the upper windows as the ruler
  // (1.5 m pitch), the intermediate car's from photo-sbb-rabde-502-009.jpg
  layout: {
    end: { doors: [[6.05, 7.5, -1], [14.3, 15.8, 1]], windows: [[8.25, 9.35], [9.8, 10.9], [11.2, 11.75]] },
    middle: { doors: [[5.2, 6.65, -1], [17.85, 19.3, 1]], windows: [[7.1, 8.1], [8.57, 9.57], [10.04, 11.04], [11.51, 12.51], [12.98, 13.98], [14.45, 15.45], [15.92, 16.92]] },
  },
  // behind the cab: a hatch, the destination display, the white service door (its window and grille) and
  // the SBB emblem by the first door; over the bogies at the cars' ends: white service doors
  sidePanels: {
    end: [
      { d: [2.96, 3.34], y: [1.35, 1.67], kind: "seam" },
      { d: [5.43, 6.27], y: [1.7, 2.41], kind: "panel", mat: "cream", screen: "black" },
      { d: [6.45, 7.3], y: [1.08, 3.17], kind: "seam" },
      { d: [6.57, 7.16], y: [2.67, 3.03], kind: "window" },
      { d: [6.6, 7.2], y: [1.22, 1.87], kind: "louvres", louvres: 8 },
      { d: [10.95, 11.27], y: [2.6, 2.92], kind: "panel", mat: "red" },
      { d: [20.0, 20.75], y: [1.1, 3.0], kind: "seam" },
      { d: [20.1, 20.65], y: [2.5, 2.85], kind: "window" },
      { d: [21.6, 22.35], y: [1.1, 3.0], kind: "seam" },
      { d: [21.7, 22.25], y: [1.3, 1.8], kind: "louvres", louvres: 6 },
    ],
    middle: [
      { d: [1.6, 2.35], y: [1.1, 3.0], kind: "seam" },
      { d: [1.7, 2.25], y: [1.3, 1.8], kind: "louvres", louvres: 6 },
      { d: [3.2, 3.95], y: [1.1, 3.0], kind: "seam" },
      { d: [3.3, 3.85], y: [2.5, 2.85], kind: "window" },
      { d: [20.55, 21.3], y: [1.1, 3.0], kind: "seam" },
      { d: [20.65, 21.2], y: [2.5, 2.85], kind: "window" },
      { d: [22.15, 22.9], y: [1.1, 3.0], kind: "seam" },
      { d: [22.25, 22.8], y: [1.3, 1.8], kind: "louvres", louvres: 6 },
    ],
  },
  // the pantograph on each end car's roof behind the cab, the leading one raised
  endPantograph: true, trailingLowered: true, pantographD: 5.0,
  bogieCentres: 18.0, wheelR: 0.46, wheelbase: 2.5, cars: [4, 8],
  liveries: { sbb: DOSTO_SBB },
  weight: { end: 64, middle: 55 }, power: 500, maxspeed: 200,
};

// the KISS: its own modules (sbbKiss.ts)
export { SBB_KISS, sbbKiss, sbbKissLod };
// the Rhaetian Allegra: its own modules (rhbAllegra.ts)
export { ALLEGRA, rhbAllegra, rhbAllegraLod };
// the RAe TEE II: its own modules (sbbRaeTee.ts)
export { RAE_TEE, sbbRaeTee, sbbRaeTeeLod };
// the FLIRT: its own modules (sbbFlirt.ts)
export { SBB_FLIRT, sbbFlirt, sbbFlirtLod };
// the ICN: its own modules (sbbIcn.ts)
export { ICN, sbbIcn, sbbIcnLod };
// the Giruno: its own modules (sbbGiruno.ts)
export { GIRUNO, sbbGiruno, sbbGirunoLod };

const P = { tee: seriesParams(RAE_TEE), arrow: seriesParams(RED_ARROW), icn: seriesParams(ICN), giruno: seriesParams(GIRUNO), dosto: seriesParams(FV_DOSTO), flirt: seriesParams(SBB_FLIRT), kiss: seriesParams(SBB_KISS), allegra: seriesParams(ALLEGRA) };

export function sbbRoterPfeil(v?: ParamValues): MeshBuilder { return buildSeries(RED_ARROW, P.arrow, v); }
export function sbbRoterPfeilLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(RED_ARROW, P.arrow, v); }
export function sbbFvDosto(v?: ParamValues): MeshBuilder { return buildSeries(FV_DOSTO, P.dosto, v); }
export function sbbFvDostoLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(FV_DOSTO, P.dosto, v); }

export const CH_UNITS: ProceduralDesign[] = [
  seriesDesign("proc-vehicle-sbb-rae-tee", "SBB RAe TEE II", RAE_TEE, P.tee, sbbRaeTee, sbbRaeTeeLod, "sbb-rae-tee", "uic"),
  seriesDesign("proc-vehicle-sbb-roter-pfeil", "SBB Roter Pfeil", RED_ARROW, P.arrow, sbbRoterPfeil, sbbRoterPfeilLod, "sbb-roter-pfeil", "uic"),
  seriesDesign("proc-vehicle-sbb-icn", "SBB ICN", ICN, P.icn, sbbIcn, sbbIcnLod, "sbb-icn", "uic"),
  seriesDesign("proc-vehicle-sbb-giruno", "SBB Giruno", GIRUNO, P.giruno, sbbGiruno, sbbGirunoLod, "sbb-giruno", "uic"),
  seriesDesign("proc-vehicle-sbb-fv-dosto", "SBB FV-Dosto", FV_DOSTO, P.dosto, sbbFvDosto, sbbFvDostoLod, "sbb-fv-dosto", "uic"),
  seriesDesign("proc-vehicle-sbb-flirt", "SBB FLIRT", SBB_FLIRT, P.flirt, sbbFlirt, sbbFlirtLod, "sbb-flirt", "uic"),
  seriesDesign("proc-vehicle-sbb-kiss", "SBB KISS", SBB_KISS, P.kiss, sbbKiss, sbbKissLod, "sbb-kiss", "uic"),
  seriesDesign("proc-vehicle-rhb-allegra", "RhB Allegra", ALLEGRA, P.allegra, rhbAllegra, rhbAllegraLod, "rhb-allegra", "uic"),
];
