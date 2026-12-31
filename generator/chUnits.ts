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
import { FV_DOSTO, sbbFvDosto, sbbFvDostoLod } from "./sbbFvDosto.ts";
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
 * The RAe TEE II's two schemes (photo-sbb-rae-tee-ii-silenen-erstfeld.jpg, photo-raeteeairolo.jpg,
 * photo-ffs-rae-tee-ii-1053-satigny-150414.jpg; photo-graue-maus-in-bern.jpg and the Zurich Comet
 * photograph for the grey): the TEE's crimson below the window sills and beige above, up to a grey
 * roof, aluminium doors; the RABe EC's "Graue Maus" grey below a white line, dark grey round the
 * windows and the windscreen, a white line over them and light grey above.
 */
const TEE_PALETTE = { roofG: c("#8f9499", 0.55), alu: c("#b8bcbf", 0.3), boxRed: c("#c0272d", 0.5), cabMask: c("#1d1f22", 0.6) };
/** d behind the tip: the wrap-round windscreen carried onto the cab sides, the pillar, the small rear-rounded quarter window. */
const TEE_SWEEPS: NonNullable<ShinkansenLivery["endSweeps"]> = [
  { mat: "frameSilver", front: [[2.24, 0], [3.05, 0]], back: [[2.24, 2.22], [3.05, 2.07]] },
  { mat: "cabGlass", front: [[2.27, 0], [3.02, 0]], back: [[2.27, 2.18], [3.02, 2.03]] },
  { mat: "frameSilver", front: [[2.27, 2.3], [2.97, 2.3]], back: [[2.27, 2.52], [2.41, 2.7], [2.62, 2.77], [2.83, 2.7], [2.97, 2.52]] },
  { mat: "cabGlass", front: [[2.3, 2.33], [2.94, 2.33]], back: [[2.3, 2.5], [2.43, 2.67], [2.62, 2.74], [2.81, 2.67], [2.94, 2.5]] },
];
const TEE_LIVERY: ShinkansenLivery = {
  title: "TEE", number: "1053",
  palette: { ...TEE_PALETTE, red: c("#9b1b2a"), beige: c("#e6d9b4"), pod: c("#9b1b2a"), emblem: c("#d9dcde", 0.3), lettering: c("#e6d9b4"), letterTee: c("#7a2c27") },
  bands: [[0, 2.07, "red"], [2.07, 9, "beige"]], doors: [[0, 9, "alu"]],
  roof: "roofG", skirt: "red",
  endLettering: [{ text: "T R A N S  E U R O P  E X P R E S S", d: 10.0, y: 3.36, h: 0.15, mat: "letterTee" }],
  endSweeps: TEE_SWEEPS,
};
const GOTTARDO_LIVERY: ShinkansenLivery = {
  title: "Gottardo grey", number: "1051",
  palette: { ...TEE_PALETTE, grey: c("#959a9e"), dark: c("#4b5156"), white: c("#e9e9e4"), roofG: c("#a7abae", 0.55), pod: c("#959a9e"), emblem: c("#2e3236", 0.4), lettering: c("#e9e9e4") },
  bands: [[0, 1.84, "grey"], [1.84, 1.9, "white"], [1.9, 3.34, "dark"], [3.34, 3.4, "white"], [3.4, 9, "grey"]], doors: [[0, 9, "alu"]],
  roof: "roofG", skirt: "grey", endSweeps: TEE_SWEEPS,
};

/** The emblem's rings: three circles round the letters, 12 segments each. */
const TEE_RINGS = [-0.155, 0, 0.155].flatMap((cx) => Array.from({ length: 12 }, (_, k) => {
  const [a0, a1, r0, r1, cy] = [(Math.PI * k) / 6, (Math.PI * (k + 1)) / 6, 0.108, 0.128, 1.835];
  const pts: Pt[] = [[cx + r0 * Math.cos(a0), cy + r0 * Math.sin(a0)], [cx + r1 * Math.cos(a0), cy + r1 * Math.sin(a0)], [cx + r1 * Math.cos(a1), cy + r1 * Math.sin(a1)], [cx + r0 * Math.cos(a1), cy + r0 * Math.sin(a1)]];
  return { mat: "emblem", pts, fine: 2 };
}));

/**
 * The RAe TEE II's driving end (the photographs above, photo-ffs-rae-1053-a-como-sg.jpg in three-quarter
 * view, the Bern photograph head on): the lower face upright and full, its tip at the lamps; the twin
 * lamps in pods on its corners, the TEE emblem between them, the red coupler cover off to one side and
 * the coupler's pocket beside it; a chrome strip at the paint line; the windscreen of two front panes
 * and two wrapping round the corners onto the cab sides, raked about 24 degrees; the beige dome
 * rounding 3 m back to the roof with the top lamp on it.
 */
const TEE_FACE: SeriesCabFace = {
  dJoin: 3.0, dSide: 2.2, first: 5.3, roofFrom: 3.9, reach: 0.3, cols: [7, 5, 1, 2], tolerance: 0.015,
  // the snout: rounding down into the bumper and up into the chrome strip, the windscreen set back on it
  profile: [[0.6, 0.56], [0.72, 0.42], [0.85, 0.3], [0.95, 0.23], [1.1, 0.14], [1.25, 0.07], [1.4, 0.025], [1.6, 0], [1.75, 0.025], [1.9, 0.09], [2.0, 0.17], [2.07, 0.26], [2.12, 0.34], [2.2, 0.5], [2.27, 0.66], [3.02, 1.04], [3.1, 1.08], [3.3, 1.2], [3.5, 1.42], [3.65, 1.66], [3.8, 2.0], [3.92, 2.45], [4.0, 3.0]],
  // its plan: a short front between the pods, the corners sweeping back in long curves
  bulge: [[0.72, 0.12], [1.6, 0.16], [2.27, 0.12], [3.1, 0.12], [4.0, 0.05]],
  corner: [[0.72, 0.85], [1.6, 0.8], [2.27, 0.82], [3.1, 0.85], [3.45, 0.9], [3.8, 0.9], [4.0, 0.5]],
  cornerDepth: [[0.72, 1.0], [1.6, 1.25], [2.0, 1.1], [2.27, 0.95], [3.1, 1.0], [3.45, 1.05], [3.65, 0.9], [3.8, 0.7], [4.0, 0.3]],
  rows: [0.6, 0.72, 0.85, 0.95, 1.1, 1.25, 1.3, 1.4, 1.6, 1.75, 1.84, 1.9, 2.0, 2.07, 2.12, 2.16, 2.2, 2.24, 2.27, 3.02, 3.05, 3.1, 3.3, 3.34, 3.4, 3.5, 3.65, 3.8, 3.9, 3.92, 4.0],
  masks: [
    // the coupler's pocket, the windscreen's chrome frame
    { lat: [0.0, 0.42], y: [0.85, 1.3], r: 0.06, mat: "cabMask" },
    { lat: [-1.45, 1.45], y: [2.24, 3.05], r: 0.1, mat: "frameSilver" },
    // the louvred grille under the left lamp pod
    { lat: [-1.18, -0.86], y: [0.85, 1.25], r: 0.04, mat: "cabMask" },
  ],
  panes: [
    { lat: [-1.45, -0.68], y: [2.27, 3.02], r: 0.08 }, { lat: [-0.62, -0.04], y: [2.27, 3.02], r: 0.08 },
    { lat: [0.04, 0.62], y: [2.27, 3.02], r: 0.08 }, { lat: [0.68, 1.45], y: [2.27, 3.02], r: 0.08 },
  ],
  // the chrome strip along the paint line under the windscreen
  decals: [
    { mat: "frameSilver", pts: [[-1.3, 2.12], [1.3, 2.12], [1.3, 2.155], [-1.3, 2.155]] },
    ...[0.93, 1.02, 1.11].map((y) => ({ mat: "pod", pts: [[-1.16, y], [-0.88, y], [-0.88, y + 0.045], [-1.16, y + 0.045]] as Pt[] })),
    // the TEE emblem's three linked rings round its letters
    ...TEE_RINGS,
  ],
  pods: [
    { lat: -0.84, y: 1.62, w: 0.74, h: 0.34, proud: 0.26, depth: 0.55, mat: "pod", lamps: [[-0.18, 0.14, "lampHead"], [0.18, 0.14, "lampHead"]] },
    { lat: 0.84, y: 1.62, w: 0.74, h: 0.34, proud: 0.26, depth: 0.55, mat: "pod", lamps: [[-0.18, 0.14, "lampHead"], [0.18, 0.14, "lampHead"]] },
    // the red cover over the coupling's head
    { lat: -0.42, y: 1.08, w: 0.75, h: 0.48, r: 0.07, proud: 0.4, depth: 0.6, mat: "boxRed", level: true },
  ],
  texts: [{ text: "TEE", lat: 0, y: 1.735, h: 0.2, mat: "emblem" }],
  roofLamp: [0, 3.52, 0.09],
  wipers: [[[-0.3, 2.98], [-0.55, 2.4]], [[0.35, 2.98], [0.1, 2.4]]],
};

/**
 * The RAe TEE II (de.wikipedia's figures: 149.76 m in six cars, 125.33 m in five, so the intermediate
 * cars 24.43 m and the driving cars 26.0 m; 2.84 m wide; bogie centres 18.3 m, the machine car's 17.0 m
 * on two A1A bogies of 1110 mm driving wheels; 2310 kW). The driving trailers lead; the machine car
 * second (third in six cars) carries the four diamond pantographs, interlaced in pairs over its bogies.
 */
export const RAE_TEE: ShinkansenSeries = {
  endLength: 26.0, midLength: 24.43, W: 1.42, Y: 1.45, S: 3.67, C: 4.0, lean: 0.95, B: 0.6, A: 0.95,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: TEE_FACE,
  // the cab's side window on the right (+Z) side only, the destination board behind the door there and ahead of it on the left
  cabWindows: [[0.05, 1.05, 2.17, 3.2, 1], [2.3, 2.62, 2.35, 3.15, 1], [0.75, 1.07, 2.35, 3.15, -1]],
  windows: [[2.15, 3.3]], windowW: 1.3, pitch: 2.05, door: [1.0, 3.42, 2.3, 3.3], doorW: 0.75, doorGlassW: 0.22,
  bogieCentres: 18.3, wheelR: 0.47, wheelbase: 2.5, cars: [4, 5, 6], centredBogies: true,
  layout: {
    // d behind the body's front end: the end car's door behind the cab, nine windows; the
    // intermediate car's toilet window and door at its front, ten windows
    end: { doors: [[1.3, 2.05, 1]], windows: Array.from({ length: 9 }, (_, i): [number, number] => [3.3 + i * 2.05, 4.6 + i * 2.05]) },
    middle: { doors: [[1.45, 2.2, 1]], windows: [[0.45, 1.05], ...Array.from({ length: 10 }, (_, i): [number, number] => [3.0 + i * 2.05, 4.3 + i * 2.05])] },
  },
  powerCar: {
    length: 24.43, bogieCentres: 17.0, wheelR: 0.555, axles: [-1.75, 0, 1.75], windows: [2.32, 3.25],
    // the side corridor's windows and the louvres over them (Satigny photograph, scaled to the body)
    layout: { doors: [], windows: [[0.67, 1.24], ...[3.6, 5.53, 7.53, 9.63, 11.88, 14.1, 16.55, 19.05].map((m): [number, number] => [m - 0.58, m + 0.58]), [21.7, 22.4]] },
    louvres: [[0.5, 1.6, 1.02, 1.3, 2], [3.95, 7.75, 1.02, 1.3, 6], [16.5, 19.6, 1.02, 1.3, 5], [22.2, 23.4, 1.02, 1.3, 2]],
    pantographs: [{ d: 2.5, raised: true }, { d: 4.4, lift: 0.08 }, { d: 19.5 }, { d: 21.4, lift: 0.08 }],
    slot: (n) => (n >= 6 ? 2 : 1), weight: 93, power: 2310,
  },
  liveries: { tee: TEE_LIVERY, gottardo: GOTTARDO_LIVERY },
  weight: { end: 43, middle: 40 }, power: 2310, maxspeed: 160,
};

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

// the FV-Dosto: its own modules (sbbFvDosto.ts)
export { FV_DOSTO, sbbFvDosto, sbbFvDostoLod };
// the KISS: its own modules (sbbKiss.ts)
export { SBB_KISS, sbbKiss, sbbKissLod };
// the Rhaetian Allegra: its own modules (rhbAllegra.ts)
export { ALLEGRA, rhbAllegra, rhbAllegraLod };
// the FLIRT: its own modules (sbbFlirt.ts)
export { SBB_FLIRT, sbbFlirt, sbbFlirtLod };
// the ICN: its own modules (sbbIcn.ts)
export { ICN, sbbIcn, sbbIcnLod };
// the Giruno: its own modules (sbbGiruno.ts)
export { GIRUNO, sbbGiruno, sbbGirunoLod };

const P = { tee: seriesParams(RAE_TEE), arrow: seriesParams(RED_ARROW), icn: seriesParams(ICN), giruno: seriesParams(GIRUNO), dosto: seriesParams(FV_DOSTO), flirt: seriesParams(SBB_FLIRT), kiss: seriesParams(SBB_KISS), allegra: seriesParams(ALLEGRA) };

export function sbbRaeTee(v?: ParamValues): MeshBuilder { return buildSeries(RAE_TEE, P.tee, v); }
export function sbbRaeTeeLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(RAE_TEE, P.tee, v); }
export function sbbRoterPfeil(v?: ParamValues): MeshBuilder { return buildSeries(RED_ARROW, P.arrow, v); }
export function sbbRoterPfeilLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(RED_ARROW, P.arrow, v); }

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
