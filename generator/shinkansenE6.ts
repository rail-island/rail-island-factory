// The Shinkansen E6 (JR East, the Akita line's Komachi): the 320 km/h seven-car mini-Shinkansen, on the
// series kit's cars (shinkansen.ts): the nose of shinkansenE6Nose.ts, the skirts, marks, roof and
// pantograph housing of shinkansenE6Car.ts, the paints here. Measured on the photographs in
// assets/shinkansen-e6/ (SOURCES.md); see docs/models/shinkansen.md, "The E6".

import type { MaterialSpec } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, CROWN, drawE6Nose, HEM, JOIN, NOSE_BOGIE } from "./shinkansenE6Nose.ts";
import { BOGIES, carFittings, type CarLayout, type CarMarks, DOOR_Y, END_CAR, END_CAR_Z8, MIDDLE_CAR, pantographHousing, REAR_END_CAR, WINDOW_Y } from "./shinkansenE6Car.ts";
import { BOGIE, drawBogie } from "./shinkansenE5Car.ts";

const { W, Y, S, C, lean, B, A } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (mark: string, campaign: boolean): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 2.3, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [CROWN[0]![1], JOIN]], corner: [[B, 0.5], [CROWN[0]![1], 0.5]], rows: [B, CROWN[0]![1]],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.55, y: [2.28, 2.93] },
  fittings: (m, n) => drawE6Nose(m, (d) => n.s.e * (n.s.xTip - d), mark, campaign),
  // the distant model's nose: the white jaw, the red hood, the canopy's rise to the roof
  lodBands: [[0, 1.25, "white"], [1.25, 9, "red"]],
  lod: { profile: [[HEM[3]![0], 1.2], [1.25, 0], [1.7, 0.65], [2.1, 3.6], [3.0, 6.2], [3.2, 9.4], [C, JOIN]], corner: [[HEM[3]![0], 1.0], [1.25, 1.0], [3.2, 0.9], [C, 0.4]], cornerDepth: [[HEM[3]![0], 2.6], [1.25, 3.2], [1.7, 5.5], [2.1, 4.8], [3.0, 5.0], [3.2, 2.1], [C, 0.02]], rows: [HEM[3]![0], 1.25, 1.7, 2.1, 3.0, 3.2, C] },
});

/** The canopy's windscreen: a dark navy, glossy glass, the cab barely seen through it. */
const DARK_GLASS: MaterialSpec = { color: "#1b2836", metallic: 0.25, roughness: 0.06, glass: true };
const PAINTS: Record<string, MaterialSpec> = {
  red: c("#c8142f", 0.3), white: c("#ebecec", 0.3), silver: c("#9ea3a8", 0.35), roofG: c("#c8142f", 0.4), skirtG: c("#dcdad3", 0.5),
  e6Glass: DARK_GLASS, glass: { color: "#2b3236", metallic: 0.3, roughness: 0.1, glass: true }, lampGlass: { color: "#1f262c", metallic: 0.2, roughness: 0.08, glass: true },
  cabFrame: c("#111417", 0.35), paneRim: c("#5a6064", 0.45), lampRim: c("#7b8086", 0.45),
  seam: c("#3a2a2d", 0.5), redSeam: c("#8e1024", 0.5), panelSeam: c("#8b8f90", 0.55), bolt: c("#73777a", 0.5), slot: c("#1d2126", 0.6), vent: c("#6f695f", 0.65), step: c("#3f4347", 0.6), scoop: c("#55595b", 0.7),
  mesh: c("#a59d90", 0.7), slat: c("#cfcbc0", 0.55), display: c("#4b5256", 0.3), mark: c("#a9b8bb", 0.45), lettering: c("#6b6f70", 0.5),
  emblem: c("#d63a6c", 0.4), emblemGrey: c("#6d7175", 0.45), sticker: c("#f8f9f8", 0.4), figure: c("#e8643c", 0.45),
  lampHead: { color: "#f7faf4", roughness: 0.15, lamp: { role: "head" } }, lampTail: { color: "#8d1a1c", roughness: 0.2, lamp: { role: "tail" } }, lampBezel: c("#8f959a", 0.35),
  wiperArm: c("#0c0e10", 0.5), aerial: c("#a01228", 0.45), grey: c("#b5b3ac", 0.55), insulator: c("#8d4a36", 0.5), damperBox: c("#17191a", 0.6), plough: c("#a9adae", 0.55),
  under: c("#25282a", 0.85), bogieFrame: c("#4a4a48", 0.7), axleBox: c("#5a5955", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#7c868f", 0.5), brakeDisc: c("#6a655c", 0.6), tread: c("#4c4a46", 0.5),
};
/** The two sets wear one paint: white under the red, the grey line under the intermediate cars' windows, on the end cars drawn from its point (shinkansenE6Car.ts). */
const livery = (title: string): ShinkansenLivery => ({
  title, number: "", palette: PAINTS,
  bands: [[0, 1.91, "white"], [1.91, 2.05, "silver"], [2.05, 9, "white"]], endBands: [[0, 9, "white"]], roof: "roofG", skirt: "skirtG",
  // the distant model: the red hood on the nose's sides as far as the lamps
  lodSideFields: { end: [{ d: [0, 5.2], bands: [[0, 1.25, "white"], [1.25, 9, "red"]] }] },
});

const layoutOf = (own: CarLayout): { doors: Array<[number, number, number]>; windows: readonly (readonly [number, number])[] } => ({ doors: own.doors.map((d): [number, number, number] => [d[0], d[1], -1]), windows: own.windows });

/** The set numbered n: the pre-series S12 (E621-1) with eight windows, Z8 with seven and its campaign panel. */
const series = (n: number, mark: string, layout: CarLayout, campaign: boolean): ShinkansenSeries => {
  const marks = (car: string, emblem: boolean): CarMarks => ({ number: `${car}-${n}`, rearNumber: `E611-${n}`, layout, emblem });
  const own = (car: string, emblem: boolean): Partial<ShinkansenSeries> => ({ fittings: (m, _b, X, k) => carFittings(m, X, k, marks(car, emblem)) });
  return {
    endLength: 23.075, midLength: 20.5, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(mark, campaign), endCrown: CROWN, endCrownStep: 1,
    windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 0.57, pitch: 0.975, windowFrameMat: "paneRim", windowCornerR: 0.14,
    door: [DOOR_Y[0], DOOR_Y[1], 2.4, 2.91], doorW: 0.8, doorGlassW: 0.29, doorGlassR: 0.09, noDoorStep: true,
    layout: { end: layoutOf(layout), middle: layoutOf(MIDDLE_CAR) },
    rearEnd: { layout: layoutOf(REAR_END_CAR), rearPantographD: 17.6 },
    // 14.15 m bogie centres
    endBogies: [NOSE_BOGIE - JOIN, BOGIES.rear], bogieCentres: 14.15, midBogies: BOGIES.middle, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
    // a lone intermediate car is car 2 (E628); in a train the cars beside the end cars raise the pantographs
    fittings: (m, _b, X, k) => carFittings(m, X, k, marks(k.end ? "E621" : "E628", !k.end)),
    middleCarAt: (cars, k) => own(k === cars - 2 ? "E628" : k === 1 ? "E629" : k === 2 ? "E627" : "E625", k === 1 || k === cars - 2),
    pantographsBesideEnds: true, pantographAt: 15.2, pantographSeat: C - 0.06, pantographFittings: pantographHousing,
    // dark bellows close the whole section, a hand inside the sides
    jointShroudProfile: [[1.36, 0.93], [1.41, 1.45], [1.35, 3.0], [1.2, 3.29], [0.9, 3.46], [0.45, 3.57], [0, 3.6], [-0.45, 3.57], [-0.9, 3.46], [-1.2, 3.29], [-1.35, 3.0], [-1.41, 1.45], [-1.36, 0.93]],
    liveries: { komachi: livery("E6 Komachi"), akita: livery("Akita") },
    weight: { end: 41, middle: 39 }, power: 1200, maxspeed: 320,
  };
};
export const E6 = series(1, "S 12", END_CAR, false);
/** The production set Z8 as photographed. */
const Z8 = series(8, "Z 8", END_CAR_Z8, true);
/** The series drawn for a livery. */
export const e6Of = (v?: ParamValues): ShinkansenSeries => (v !== undefined && v.livery === "akita" ? Z8 : E6);

/** The distant model: its section goes down to the skirts' edge, over the bogies; its bellows a plain outline. */
export const E6_DISTANT: ShinkansenSeries = {
  ...E6, jointShroudProfile: [[1.25, 0.5], [1.35, 3.0], [0.85, 3.48], [-0.85, 3.48], [-1.35, 3.0], [-1.25, 0.5]],
  B: HEM[3]![0], A: HEM[1]![0], tiltSection: { wa: HEM[1]![1] / W, wl: HEM[3]![1] / W },
};
