// The Shinkansen E5 (JR East) and H5 (JR Hokkaido): the 320 km/h ten-car train with the 15 m nose, on
// the series kit's cars (shinkansen.ts): the nose of shinkansenE5Nose.ts, the skirts, marks, roof and
// bogies of shinkansenE5Car.ts, the paints here. Measured on the photographs in assets/shinkansen-e5/
// (SOURCES.md); see docs/models/shinkansen.md, "The E5's nose".

import type { MaterialSpec } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, CROWN, drawE5Nose, HEM, JOIN, NOSE_BOGIE, STRIPE } from "./shinkansenE5Nose.ts";
import { BOGIE, carFittings, type CarLayout, DOOR_Y, drawBogie, END_CAR, type Mark, MIDDLE_CAR, pantographScreens, REAR_END_CAR, WINDOW_Y } from "./shinkansenE5Car.ts";

const { W, Y, S, C, lean, B, A } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (mark: string): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 2.3, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [CROWN[0]![1], JOIN]], corner: [[B, 0.5], [CROWN[0]![1], 0.5]], rows: [B, CROWN[0]![1]],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.78, y: [2.42, 2.95] },
  fittings: (m, n) => drawE5Nose(m, (d) => n.s.e * (n.s.xTip - d), mark),
  // the distant model's nose: the white jaw, the low green hood, the canopy's rise to the roof
  lodBands: [[0, 1.27, "white"], [1.27, 9, "green"]],
  lod: { profile: [[HEM[3]![0], 0.75], [0.62, 0.25], [1.27, 0], [1.76, 0.6], [2.1, 3.4], [2.3, 5.2], [3.0, 7.3], [3.13, 9.4], [CROWN[0]![1], JOIN]], corner: [[HEM[3]![0], 1.0], [1.27, 1.1], [CROWN[0]![1], 1.0]], cornerDepth: [[HEM[3]![0], 2.6], [1.27, 2.9], [1.76, 6.5], [2.1, 6.0], [3.0, 3.2], [3.13, 2.2], [CROWN[0]![1], 0.02]], rows: [HEM[3]![0], 0.62, 1.27, 1.76, 2.1, 2.3, 3.0, 3.13, CROWN[0]![1]] },
});

/** The canopy's windscreen: a very dark navy, glossy glass, the cab barely seen through it. */
const DARK_GLASS: MaterialSpec = { color: "#141c28", metallic: 0.2, roughness: 0.05, glass: true };
/** The two railways' trains share all but the stripe, the emblem and the numbers. */
const livery = (title: string, number: string, stripe: string): ShinkansenLivery => ({
  title, number,
  palette: {
    green: c("#0f8676", 0.3), white: c("#eff0ee", 0.35), stripe: c(stripe, 0.35), roofG: c("#0f8676", 0.42), skirtG: c("#eff0ee", 0.45),
    e5Glass: DARK_GLASS, glass: { color: "#2b3236", metallic: 0.3, roughness: 0.1, glass: true },
    screenRim: c("#101416", 0.45), paneRim: c("#0b5e53", 0.45), seam: c("#1c2624", 0.5), greenSeam: c("#0a6357", 0.5), panelSeam: c("#76797a", 0.55), bolt: c("#6e7170", 0.5), slot: c("#1d2322", 0.6), recess: c("#b4b7b6", 0.5),
    grille: c("#b3a797", 0.65), ventSlot: c("#8b857b", 0.65), display: c("#5d6360", 0.3), sideLamp: c("#d9dcd8", 0.35), mark: c("#f4f6f5", 0.45), lettering: c("#6b6f70", 0.5),
    lampHead: { color: "#f7faf4", roughness: 0.15, lamp: { role: "head" } }, lampTail: { color: "#8d1a1c", roughness: 0.2, lamp: { role: "tail" } },
    wiperArm: c("#0c0e10", 0.5), aerial: c("#0c6f62", 0.45), screen: c("#b9bcbb", 0.5), grey: c("#8b9193", 0.6), insulator: c("#8d4a36", 0.5), bellows: c("#1d2e2b", 0.8), damperBox: c("#17191a", 0.6),
    under: c("#25282a", 0.85), bogieFrame: c("#5d6265", 0.65), axleBox: c("#72787b", 0.6), rubberSpring: c("#17181a", 0.9), damper: c("#7c868f", 0.5), brakeDisc: c("#6a655c", 0.6), tread: c("#4c4a46", 0.5),
  },
  bands: [[0, STRIPE[0], "white"], [STRIPE[0], STRIPE[1], "stripe"], [STRIPE[1], 9, "green"]], roof: "roofG", skirt: "skirtG",
});

const layoutOf = (own: CarLayout): { doors: Array<[number, number, number]>; windows: readonly (readonly [number, number])[] } => ({ doors: own.doors.map((d): [number, number, number] => [d[0], d[1], -1]), windows: own.windows });

const series = (mark: string, emblem: Mark): ShinkansenSeries => ({
  // 253 m for ten cars: the end cars 26.5 m from the tip to the coupling plane, the others 25.0 m
  endLength: 26.5, midLength: 25.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(mark), endCrown: CROWN, endCrownStep: 0.5,
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 0.58, pitch: 1.04, windowFrameMat: "paneRim", windowCornerR: 0.09,
  door: [DOOR_Y[0], DOOR_Y[1], 2.41, 2.99], doorW: 0.78, doorGlassW: 0.36, doorGlassR: 0.11,
  layout: { end: layoutOf(END_CAR), middle: layoutOf(MIDDLE_CAR) }, rearEnd: { layout: layoutOf(REAR_END_CAR) },
  // 17.5 m bogie centres, the rear bogie 3.5 m from the inner end
  endBogies: [NOSE_BOGIE - JOIN, 23.0 - JOIN], bogieCentres: 17.5, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  fittings: (m, _b, X, car) => carFittings(m, X, car, emblem),
  // the pantograph near the car's rear end between its two screens
  pantographAt: 20.4, pantographFittings: pantographScreens,
  // dark bellows close the whole section, a hand inside the sides
  jointShroudProfile: [[1.53, 0.89], [1.58, 1.45], [1.5, 2.98], [1.36, 3.24], [1.0, 3.47], [0.5, 3.58], [0, 3.61], [-0.5, 3.58], [-1.0, 3.47], [-1.36, 3.24], [-1.5, 2.98], [-1.58, 1.45], [-1.53, 0.89]],
  // the small grey car number under the first window
  numberAt: [-2.9, 1.36, 0.075],
  liveries: { hayabusa: livery("E5 Hayabusa", "E514-1", "#e2509a"), h5: livery("H5 Hokkaido", "H514-1", "#6f45a4") },
  weight: { end: 46, middle: 45 }, power: 1200, maxspeed: 320,
});
export const E5 = series("E 1", "falcon");
/** The H5: its own emblem and set number, everything else the E5's. */
const H5 = series("H 1", "northernWing");
/** The series drawn for a livery. */
export const e5Of = (v?: ParamValues): ShinkansenSeries => (v !== undefined && v.livery === "h5" ? H5 : E5);

/** The distant model: its section goes down to the skirts' edge, over the bogies; its bellows a plain outline. */
export const E5_DISTANT: ShinkansenSeries = {
  ...E5, jointShroudProfile: [[1.4, 0.4], [1.48, 2.98], [0.9, 3.5], [-0.9, 3.5], [-1.48, 2.98], [-1.4, 0.4]],
  B: HEM[3]![0], A: HEM[1]![0], tiltSection: { wa: HEM[1]![1] / W, wl: HEM[3]![1] / W },
};
