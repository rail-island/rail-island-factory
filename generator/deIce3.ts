// The ICE 3 (DB class 403, and the multi-system 406) on the series kit's cars (shinkansen.ts): the nose of
// deIce3Nose.ts, the doors, glazing, skirts, marks and roof of deIce3Car.ts, the paint here. Measured on the
// photographs in assets/db-ice3/ (SOURCES.md). See docs/models/germany-trains.md.

import type { Pt } from "./sliceLoft.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { buildSeries, buildSeriesLod, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { drawBogie } from "./cnCr450bfCar.ts";
import { BAND, BODY, drawIce3Nose, JOIN as NOSE_JOIN, NARROW, NOSE_BOGIE } from "./deIce3Nose.ts";
import { carFittings, DOOR, DOOR_OVAL, DOOR_W, END_DOOR, END_WINDOWS, FIELD_Y, type Ice3Owner, MID_BODY, MID_DOORS, MID_WINDOWS, PANE_Y, PANTOGRAPH, SIDE_FIELDS } from "./deIce3Car.ts";

// ---------------------------------------------------------------------------
// the train

const { W, Y, S, C, lean, B, A } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 * `ns` is the unit number a Dutch set carries on its flanks, null on DB's.
 */
const faceOf = (ns: string | null): SeriesCabFace => ({
  dJoin: NOSE_JOIN, dSide: NOSE_JOIN, first: 7.96, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, NOSE_JOIN], [C, NOSE_JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.35, 3.3] },
  fittings: (m, n) => drawIce3Nose(m, (d) => n.s.e * (n.s.xTip - d), ns),
  // the distant model's nose: the round tip with the stripe across it, the rising top on few rows
  lodBands: [[0, 0.93, "white"], [0.93, 1.5, "red"], [1.5, C, "white"]],
  lod: { profile: [[0.4, 0.9], [0.93, 0], [1.5, 0.45], [2.07, 1.08], [2.9, 2.52], [3.42, 3.85], [3.75, 5.2], [C, NOSE_JOIN]], corner: [[0.4, 1.0], [0.93, 1.2], [C, 1.2]], cornerDepth: [[0.4, 3], [0.93, 4.4], [2.07, 4.8], [2.9, 4.2], [3.42, 3], [3.75, 1.6], [C, 0.02]], rows: [0.4, 0.93, 1.5, 2.07, 2.9, 3.42, 3.75, C] },
});

/** The paint both owners' sets wear: white with the traffic-red stripe, the belly grey. */
const PALETTE: ShinkansenLivery["palette"] = {
  white: c("#e9eae7", 0.4), red: c("#e2061c", 0.45), grey: c("#8b8f92", 0.5), belly: c("#a3a29a", 0.65), roofG: c("#d9dad6", 0.55),
  canopy: { color: "#141c26", metallic: 0.35, roughness: 0.1, glass: true }, screen: { color: "#56666f", metallic: 0.25, roughness: 0.1, glass: true },
  cabGlass: { color: "#252d34", metallic: 0.3, roughness: 0.1, glass: true }, glass: { color: "#252d34", metallic: 0.3, roughness: 0.1, glass: true },
  lens: { color: "#9aa6ac", metallic: 0.2, roughness: 0.12, glass: true },
  cabMask: c("#15181b", 0.3), dash: c("#2f363b", 0.6), sunShade: c("#ccd3d6", 0.6), panel: c("#9ea4a8", 0.45), lampRim: c("#eceeec", 0.4), lensRib: c("#4c565d", 0.4),
  darkField: c("#17191b", 0.35), ringSilver: c("#c3c7c8", 0.35), hatchSeam: c("#3b3e40", 0.5), seam: c("#8f9391", 0.5), rodGrey: c("#a9adae", 0.45),
  louvreDark: c("#1f2021", 0.75), louvreBar: c("#7c7c76", 0.6), lettering: c("#55595c"), wiperArm: c("#131518", 0.5),
  wellFloor: c("#6a6d6c", 0.65), wallInside: c("#b4b2aa", 0.7), insulatorRed: c("#7a2f27", 0.5), insulatorBrown: c("#5e2524", 0.5), insulatorPale: c("#b9bab5", 0.5), insulatorBlue: c("#6d3029", 0.5), bellows: c("#232527", 0.85),
  wheel: c("#6d635a", 0.55), steel: c("#77706a", 0.5), under: c("#202224", 0.85), bogieFrame: c("#4b4844", 0.7), axleBox: c("#6a645d", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#8a847c", 0.5), brakeDisc: c("#5d5850", 0.6), tread: c("#45433f", 0.5),
};
const livery = (title: string, number: string, extra: ShinkansenLivery["palette"] = {}): ShinkansenLivery => ({
  title, number, palette: { ...PALETTE, ...extra },
  bands: [[0, BAND[0], "white"], [BAND[0], BAND[1], "red"], [BAND[1], 9, "white"]],
  sideFields: SIDE_FIELDS, leafShapes: DOOR_OVAL,
  roof: "white", skirt: "white",
  lodSides: [[0, BAND[0], "white"], [BAND[0], BAND[1], "red"], [BAND[1], FIELD_Y[0], "white"], [FIELD_Y[0], FIELD_Y[1], "darkField"], [FIELD_Y[1], 9, "white"]],
});
/** Set 304 "Solingen" (photo-403-004-5-...) and the Dutch 4651 "Amsterdam" (photo-j42-076-...). */
const DB_SET: Ice3Owner = { name: "Solingen", nameAt: 10.8, marked: true };
const NS_SET: Ice3Owner = { name: "Amsterdam", nameAt: 14.75, marked: false };

const END: SeriesLayout = { doors: [[...END_DOOR, 1]], windows: END_WINDOWS };
/** The pantograph car has a door at each end, the others one at their front. */
const MIDDLE: SeriesLayout = { doors: [[...MID_DOORS[0]!, 1], [...MID_DOORS[1]!, -1]], windows: MID_WINDOWS };
const mirrored = (spans: readonly Pt[]): Pt[] => [...spans].reverse().map(([a, b]): Pt => [MID_BODY - b, MID_BODY - a]);
const TURNED: SeriesLayout = { doors: MIDDLE.doors, windows: mirrored(MID_WINDOWS) };
const ONE_DOOR: SeriesLayout = { doors: [[...MID_DOORS[0]!, 1]], windows: MID_WINDOWS };
const ONE_DOOR_TURNED: SeriesLayout = { doors: [[...MID_DOORS[1]!, -1]], windows: mirrored(MID_WINDOWS) };

const trainOf = (ns: string | null, owner: Ice3Owner): ShinkansenSeries => ({
  endLength: 25.675, midLength: 24.775, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(ns),
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.55, pitch: 2.05, windowFrameMat: "darkField", windowCornerR: 0.02,
  noDoorStep: true, door: DOOR, doorW: DOOR_W, doorGlassW: 0.4, doorGlassR: 0.15,
  layout: { end: END, middle: MIDDLE },
  // the number small and low on every car
  endNumberAt: [13.4 - NOSE_JOIN - (25.675 - 0.25 - NOSE_JOIN) / 2, 1.1, 0.1], numberAt: [-0.6, 1.1, 0.1],
  endBogies: [NOSE_BOGIE - NOSE_JOIN, NOSE_BOGIE - NOSE_JOIN + 17.375], bogieCentres: 17.375, wheelR: 0.46, wheelbase: 2.5, drawBogie, wholeSkirt: true,
  // the black rubber round the joints, a little inside the sides
  jointShroudProfile: ([[1.42, 1.0], [1.47, 1.4], [1.41, 2.88], [1.27, 3.36], [0.93, 3.68], [0.5, 3.82], [0, 3.84], [-0.5, 3.82], [-0.93, 3.68], [-1.27, 3.36], [-1.41, 2.88], [-1.47, 1.4], [-1.42, 1.0]] as const).map(([z, y]): Pt => [z * 0.985, y]),
  // the single-arm pantographs in the wells of the second and the next-to-last car, only the front one raised
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : [{ k: 1 }, { k: n - 2, lowered: true }]),
  pantographAt: PANTOGRAPH, pantographKneeForward: true, pantographSeat: 3.92,
  fittings: (m, b, X, car) => carFittings(m, b, X, car, owner),
  middleCarAt: (n, k) => (k === 1 ? undefined : k === n - 2
    ? { layout: { end: END, middle: TURNED }, pantographAt: MID_BODY - PANTOGRAPH, pantographKneeForward: false, fittings: (m, b, X, car) => carFittings(m, b, X, car, owner, true) }
    : k >= n / 2
      ? { layout: { end: END, middle: ONE_DOOR_TURNED }, fittings: (m, b, X, car) => carFittings(m, b, X, car, owner, true, k === n - 3 ? "half" : "plain") }
      : { layout: { end: END, middle: ONE_DOOR }, fittings: (m, b, X, car) => carFittings(m, b, X, car, owner, false, k === 2 ? "half" : "plain") }),
  liveries: {
    dbIce: livery("DB ICE", "403 004-5"),
    nsInternational: livery("NS International", "406 051", { nsBlue: c("#1b2a6b", 0.45) }),
  },
  weight: { end: 55, middle: 50 }, power: 1000, maxspeed: 330,
});
export const ICE3: ShinkansenSeries = trainOf(null, DB_SET);
const ICE3_NS: ShinkansenSeries = trainOf("4651", NS_SET);

/** Two end cars back to back have no car with a well: the rear one's pantograph stands on its bare roof, ahead of the air conditioning. */
const pairOf = (series: ShinkansenSeries): ShinkansenSeries => ({ ...series, pantographAt: 5.75, pantographSeat: C - 0.01 });
export function ice3Train(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder {
  const own = v?.livery === "nsInternational" ? ICE3_NS : ICE3;
  return buildSeries(v?.cars === "2" ? pairOf(own) : own, params, v);
}

/** The distant model's dome, on the pantograph car's half away from its end. */
const DOME_LOD = (turned: boolean): { d: readonly [number, number]; hw: number; y: readonly [number, number]; mat: string } => ({ d: turned ? [MID_BODY - 19, MID_BODY - 13.5] : [13.5, 19], hw: 0.75 * NARROW, y: [3.75, 4.17], mat: "white" });
/** The distant model: its section goes down to the skirts' edge, over the bogies, and its shoulder stands at the window field's top. */
const DISTANT: ShinkansenSeries = {
  ...ICE3, jointShroudProfile: [[1.36, 0.45], [1.16, 3.55], [-1.16, 3.55], [-1.36, 0.45]],
  lodMiddleRoofBlocks: [DOME_LOD(false)],
  middleCarAt: (n, k) => ({ lodMiddleRoofBlocks: n <= 6 && (k === 1 || k === n - 2) ? [DOME_LOD(k > 1)] : [] }),
  S: FIELD_Y[1], lean: 0.969, B: 0.41, A: 0.8, tiltSection: { wa: 0.99, wl: 0.78, roofPower: 2.4 },
};
/** Eight cars stay within 500 triangles by leaving out the joints' bellows. */
const DISTANT_LONG: ShinkansenSeries = { ...DISTANT, noGangways: true };
export const ice3TrainLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(v?.cars === "8" ? DISTANT_LONG : DISTANT, params, v);
