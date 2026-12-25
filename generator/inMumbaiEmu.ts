// The Mumbai suburban EMU of the Siemens / Medha era (2007 on), on the series kit (shinkansen.ts) with a cab face of
// its own for each scheme (seriesCab.ts): a 25 kV AC rake of 20.7 m cars, the 3.66 m body narrowed to the 3.3 m gauge
// ("us"). Two builds in their own liveries: the Siemens / ICF phase I rake No. 1168C in silver white with the lavender
// band ("std"), and Western Railway's ICF / Medha rake in white and magenta ("alt"). The fronts are in
// inMumbaiEmuFace.ts, the cars' doors, windows, roof and running gear in inMumbaiEmuCar.ts; the photographs and what
// was measured on them in assets/ir-mumbai-emu/SOURCES.md. See docs/models/india-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { JOIN, MEDHA_FACE, SECTION, SIEMENS_FACE } from "./inMumbaiEmuFace.ts";
import { BOGIE, closedDoor, DOOR, DOOR_W, END_L, END_LAYOUT, icfBogie, MID_L, MID_LAYOUT, mumbaiCar, openDoor, WIN } from "./inMumbaiEmuCar.ts";

/** The paints both schemes share. */
const COMMON = {
  black: c("#191b1d", 0.45), surround: c("#3b3d3f", 0.6), faceNo: c("#1d1f22", 0.5), monogram: c("#cf2430", 0.5),
  bars: c("#8d8c84", 0.5), pole: c("#c4c8cb", 0.3), railWhite: c("#eceeee", 0.4), roofBox: c("#b4b6b3", 0.55), horn: c("#b9bdc0", 0.3),
  guard: c("#4a4d50", 0.6), guardLight: c("#9ea19f", 0.5), guardLip: c("#6d4038", 0.7), steelLight: c("#c3c6c7", 0.35),
  under: c("#232527", 0.85), skirtG: c("#2b2d2f", 0.8), cabMask: c("#191b1d", 0.45), caseDark: c("#34373a", 0.75), tank: c("#8b8f90", 0.6),
  bogie: c("#3a3c3d", 0.8), bogieLight: c("#6a6965", 0.75), axleBox: c("#7f9486", 0.65), hose: c("#8d8a82", 0.6), airRust: c("#8a5a4c", 0.75), airRed: c("#d8402c", 0.6),
  doorway: c("#25272a", 0.9), partition: c("#3a3d40", 0.8), floorG: c("#83857f", 0.7), farLight: c("#77786d", 0.8), seatBlue: c("#2b86c8", 0.6),
  lettering: c("#26282c", 0.5), plate: c("#eeeeea", 0.5), seam: c("#5b5d60", 0.7), louvre: c("#7f8286", 0.7), gutter: c("#4b4e51", 0.6), shutter: c("#8b887c", 0.7), lampBowl: c("#8f9698", 0.4),
};

/**
 * The Siemens / ICF rake (photo-1168, photo-2249, photo-2125): silver white, the lavender band 1.28 - 1.92 m with its top
 * sweeping down behind the motorman's door to a stripe that runs round the front, an orange line under the roof.
 */
const STD: ShinkansenLivery = {
  title: "Mumbai suburban", number: "1168C",
  palette: { ...COMMON, white: c("#e3e5e6", 0.35), lavender: c("#a68fd4", 0.45), orange: c("#f47a1c", 0.45), yellow: c("#f3c10d", 0.45), yellowShade: c("#a87f08", 0.6), roofG: c("#c6c8c6", 0.5) },
  bands: [[0, 1.28, "white"], [1.28, 1.92, "lavender"], [1.92, 3.02, "white"], [3.02, 3.1, "orange"], [3.1, 9, "white"]],
  front: [[0, 1.28, "white"], [1.28, 1.4, "lavender"], [1.4, 9, "white"]],
  doors: [[0, 9, "doorway"]],
  roof: "roofG", skirt: "skirtG",
  endSweeps: [
    { mat: "white", front: [[1.4, -9], [1.92, -9]], back: [[1.4, 1.45], [1.42, 1.74], [1.51, 1.95], [1.71, 2.16], [1.81, 2.27], [1.88, 2.46], [1.91, 2.73], [1.92, 2.95]] },
    { mat: "white", front: [[3.02, -9], [3.1, -9]], back: [[3.02, 0.72], [3.1, 0.8]] },
  ],
};

/** Western Railway's Medha rake (photo-western-railway-medha-emu): white, the magenta band under the windows and line under the roof, the first and third doorways in magenta. */
const ALT: ShinkansenLivery = {
  title: "Western Railway", number: "8073A",
  palette: { ...COMMON, louvre: c("#8d2449", 0.7), white: c("#ece9e4", 0.35), magenta: c("#bb2a68", 0.45), magentaDoor: c("#b22561", 0.45), pinkInk: c("#e27fae", 0.5), emblemBlue: c("#2f9fc4", 0.5), yellow: c("#f4d012", 0.45), roofG: c("#cfcdc8", 0.5) },
  bands: [[0, 1.24, "white"], [1.24, 1.74, "magenta"], [1.74, 3.045, "white"], [3.045, 3.11, "magenta"], [3.11, 9, "white"]],
  front: [[0, 1.24, "white"], [1.24, 1.37, "magenta"], [1.37, 9, "white"]],
  doors: [[0, 9, "magentaDoor"]],
  roof: "roofG", skirt: "skirtG",
  // the band curving down to the stripe round the front, ahead of the motorman's door
  endSweeps: [
    { mat: "white", front: [[1.37, -9], [1.74, -9]], back: [[1.37, 0.66], [1.5, 0.52], [1.74, 0.46]] },
    { mat: "white", front: [[3.045, -9], [3.11, -9]], back: [[3.045, 0.66], [3.11, 0.7]] },
  ],
};

export const MUMBAI_EMU: ShinkansenSeries = {
  // 21.65 m over the buffers and the inner coupling, the 20.75 m body; 3.66 m wide narrowed to the gauge
  endLength: 21.65, midLength: 20.5, W: SECTION.W, Y: SECTION.Y, S: SECTION.S, C: SECTION.C, lean: 0.96, B: SECTION.B, A: SECTION.A, tiltSection: { wa: 0.985, wl: 0.95 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: SIEMENS_FACE,
  windows: [[WIN[0], WIN[1]]], windowW: 0.85, windowCornerR: 0.07, pitch: 1.3, door: [DOOR[0], DOOR[1], 2.0, 2.8], doorW: DOOR_W, doorGlassW: 0.2, noDoorStep: true,
  layout: { end: END_LAYOUT, middle: MID_LAYOUT }, bodyStep: 2.5, wholeSkirt: true,
  // the number under the roof behind the motorman's door; an intermediate car's by its first doorway
  endNumberAt: [1.79 - JOIN - END_L / 2, 2.82, 0.13], numberAt: [1.9 - MID_L / 2, 2.82, 0.1],
  bogieCentres: BOGIE.centres, wheelR: BOGIE.wheelR, wheelbase: BOGIE.wheelbase, centredBogies: true, endBogies: [BOGIE.end, BOGIE.end + BOGIE.centres], cars: [3, 6],
  drawBogie: (m, xc) => icfBogie(m, xc, "airRust"), drawDoor: openDoor,
  endCoupler: "buffers", couplerY: 1.05, ownCabCoupler: true,
  // the motor car's single arm near its end beside the cab car (2125C)
  pantographsBesideEnds: true, pantographAt: 2.4,
  fittings: mumbaiCar("std"),
  lodRoof: { d: [1.95, 3.3], hw: 0.74, y: [SECTION.C - 0.1, SECTION.C + 0.19], mat: "roofBox" },
  liveries: { std: STD, alt: ALT },
  weight: { end: 58, middle: 46 }, power: 920, maxspeed: 100,
};
/** The Medha rake: its own front, closed doors, red air springs and a bare roof. */
const MEDHA_EMU: ShinkansenSeries = { ...MUMBAI_EMU, cabFace: MEDHA_FACE, drawDoor: closedDoor, drawBogie: (m, xc) => icfBogie(m, xc, "airRed"), fittings: mumbaiCar("alt"), lodRoof: false };

const P = seriesParams(MUMBAI_EMU);
const seriesOf = (v?: ParamValues): ShinkansenSeries => (v?.livery === "alt" ? MEDHA_EMU : MUMBAI_EMU);
export function buildMumbaiEmu(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), P, v); }
export function buildMumbaiEmuLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), P, v); }
