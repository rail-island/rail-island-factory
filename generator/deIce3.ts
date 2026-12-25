// The ICE 3 (DB class 403, and the multi-system 406) on the series kit's cars (shinkansen.ts): the nose of
// deIce3Nose.ts, the doors, glazing, skirts, marks and roof of deIce3Car.ts, the paint here. Measured on the
// photographs in assets/db-ice3/ (SOURCES.md). See docs/models/germany-trains.md.
//
// The first part of this file is the ICE 3's earlier cab face, which the AVE S-103 (esS103.ts) still wears.
//
// Heights over the rail, d behind the snout's tip (the coupler cover's front, 1.24 m up).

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

/** Where the face meets the body; the crown still rises behind it (`endCrown`) to the full 3.89 m. */
const JOIN = 7.0;

/**
 * The snout's centre line: the plough's foot 0.64 m up (just over the leading bogie's bolster) and 0.5 m back, the coupler cover's round
 * front at 1.24 m, the face rising steeply past the lamps (1.7 - 2.1 m) to the canopy's foot at
 * 2.4 m, 0.55 m back, then the glass leaning back at about 25 degrees to 3.55 m, 2.85 m back, the roof falling from the full 3.89 m about 8 m back.
 */
const PROFILE: Pt[] = [
  [0.64, 0.44], [0.75, 0.3], [0.9, 0.16], [1.05, 0.06], [1.15, 0.015], [1.24, 0], [1.4, 0.01], [1.6, 0.05], [1.8, 0.12], [2.0, 0.22],
  [2.2, 0.36], [2.4, 0.55], [2.6, 0.75], [2.8, 1.0], [3.0, 1.32], [3.2, 1.72], [3.4, 2.25], [3.55, 2.85], [3.65, 3.5], [3.72, 4.3], [3.78, 5.2], [3.82, 6.1], [3.84, JOIN],
];

const ROWS = [...new Set([...PROFILE.map(([y]) => y), 1.3, 1.45, 1.66, 1.84, 2.1, 2.3, 2.5, 2.73, 3.3])].sort((a, b) => a - b);

/** The canopy's glass ([y, d] edges on the nose's sides; the glass is drawn as far as `lat` from the centre line). */
const GLASS_BACK: Pt[] = [[2.4, 0.95], [2.55, 1.6], [2.75, 2.3], [3.0, 2.85], [3.25, 3.15], [3.45, 3.3], [3.6, 3.45], [3.65, 3.5]];

export const ICE3_FACE: SeriesCabFace = {
  dJoin: JOIN, reach: 0.07, first: 8.45, roofFrom: 9, cols: [1, 9, 1, 1], tolerance: 0.04, wrap: true,
  profile: PROFILE,
  // a round snout: the corner is the whole half width, elliptic, reaching full width 3.6 m behind the
  // centre line low down and at the join over the canopy
  corner: [[0.64, 2.0], [3.84, 2.0]],
  cornerDepth: PROFILE.map(([y, d]): Pt => [y, Math.max(0.05, Math.min(JOIN - d, 2.6 + Math.max(0, y - 2.4) * 6))]),
  rows: ROWS,
  // the face is white; its paint (the stripe, the canopy, the lamps) is drawn below
  bands: (l) => [[0, 9, l.bands[0]![2]]],
  lodBands: [[0, 1.24, "white"], [1.24, 1.38, "red"], [1.38, 9, "white"]],
  lod: { profile: PROFILE, corner: [[0.64, 2.0], [3.84, 2.0]], rows: [0.64, 0.9, 1.24, 1.6, 2.0, 2.4, 2.8, 3.2, 3.55, 3.84], cornerDepth: [[0.64, 2.6], [2.4, 2.6], [2.8, 5.0], [3.2, 5.0], [3.55, 3.6], [3.84, 0.05]] },
  lodGlass: { hw: 1.05, y: [2.4, 3.65] },
  paint: [
    // the canopy: a dark rim round the tinted glass, wrapping round onto the sides
    { mat: "cabMask", front: [[2.36, -9], [3.68, -9]], back: GLASS_BACK.map(([y, d]): Pt => [y, d + 0.06]), top: 3.68, lat: 1.3 },
    { mat: "cabGlass", front: [[2.4, -9], [3.65, -9]], back: GLASS_BACK, top: 3.65, lat: 1.26 },
    // the dark plough under the coupler cover
    { mat: "under", front: [[0.64, -9], [0.86, -9]], back: [[0.64, 1.3], [0.86, 0.9]] },
  ],
  fields: [
    // the lamp clusters on the snout's upper corners, slanting down to the outside
    // the canopy's lower corners curving up to its sides
    { mat: "white", pts: [[0.5, 2.3], [1.45, 2.3], [1.45, 2.8], [1.2, 2.7], [0.95, 2.56], [0.7, 2.45]] },
    { mat: "white", pts: [[-0.7, 2.45], [-0.95, 2.56], [-1.2, 2.7], [-1.45, 2.8], [-1.45, 2.3], [-0.5, 2.3]] },
    { mat: "frameSilver", pts: [[0.26, 1.7], [0.62, 1.68], [0.86, 2.06], [0.34, 2.1]] },
    { mat: "frameSilver", pts: [[-0.34, 2.1], [-0.86, 2.06], [-0.62, 1.68], [-0.26, 1.7]] },
    // the upper lamp's grey housing under the canopy, and the DB mark between the clusters
    { mat: "frameSilver", pts: [[-0.13, 2.16], [0.13, 2.16], [0.13, 2.36], [-0.13, 2.36]] },
    { mat: "red", pts: [[-0.15, 1.68], [0.15, 1.68], [0.15, 1.82], [-0.15, 1.82]] },
  ],
  panes: [],
  // the clusters' black louvres, parallel to their outer edges
  decals: [0.38, 0.5, 0.62].flatMap((l): Array<{ mat: string; pts: Pt[] }> => [
    { mat: "cabMask", pts: [[l - 0.08, 1.72], [l - 0.04, 1.72], [l + 0.2, 2.06], [l + 0.16, 2.06]] },
    { mat: "cabMask", pts: [[-l - 0.16, 2.06], [-l - 0.2, 2.06], [-l + 0.04, 1.72], [-l + 0.08, 1.72]] },
  ]),
  texts: [{ text: "DB", lat: 0, y: 1.71, h: 0.08, mat: "white" }],
  lamps: [
    [0, 2.26, 0.07, "lampHead"],
    [0.45, 1.82, 0.07, "lampHead"], [0.62, 1.96, 0.05, "lampHead"], [0.7, 2.03, 0.03, "lampRed"],
    [-0.45, 1.82, 0.07, "lampHead"], [-0.62, 1.96, 0.05, "lampHead"], [-0.7, 2.03, 0.03, "lampRed"],
  ],
  wipers: [[[0.15, 2.62], [0.55, 3.25]]],
};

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
