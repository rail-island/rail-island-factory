// The CRH3C (Siemens Velaro CN, built with CNR Tangshan, 2008) on the series kit's cars (shinkansen.ts):
// the nose of cnCrh3cNose.ts, the skirts, roof and lettering of cnCrh3cCar.ts, the paint here. Measured on
// the photographs in assets/cr-crh3c/ (SOURCES.md); see docs/models/china-units.md, "The CRH3C's body".
// The CRH380B (cnCrh380b.ts) is a variation of this train.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { CRH3C, CRH_LIVERY } from "./cnCrh3c.ts";
import { drawBogie } from "./cnCr450bfCar.ts";
import { BAND, BODY, drawCrh3cNose, JOIN, NOSE_BOGIE } from "./cnCrh3cNose.ts";
import { carFittings, DOOR, DOOR_OVAL, DOOR_W, END_DOOR, END_WINDOWS, LEFT_WINDOW, MID_BODY, MID_DOORS, MID_WINDOWS, PANE_Y, PANTOGRAPH, SIDE_FIELDS, WELL } from "./cnCrh3cCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 8.02, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.75, y: [2.35, 3.3] },
  fittings: (m, n) => drawCrh3cNose(m, (d) => n.s.e * (n.s.xTip - d)),
  // the distant model's nose: the round tip, the rising top on few rows
  lodBands: [[0, C, "white"]],
  lod: { profile: [[0.42, 0.9], [0.93, 0], [1.5, 0.45], [2.07, 1.06], [2.9, 2.57], [3.42, 3.88], [3.75, 5.2], [C, JOIN]], corner: [[0.42, 1.0], [0.93, 1.2], [C, 1.2]], cornerDepth: [[0.42, 3], [0.93, 4.4], [2.07, 4.8], [2.9, 4.2], [3.42, 3], [3.75, 1.6], [C, 0.02]], rows: [0.42, 0.93, 1.5, 2.07, 2.9, 3.42, 3.75, C] },
};

/** The CRH livery on unit CRH3-037C (photo-crh3-in-changsha). */
const LIVERY: ShinkansenLivery = {
  title: CRH_LIVERY.title, number: CRH_LIVERY.number,
  palette: {
    ...CRH_LIVERY.palette,
    canopy: { color: "#182026", metallic: 0.35, roughness: 0.12, glass: true }, screen: { color: "#5d7680", metallic: 0.25, roughness: 0.1, glass: true },
    cabGlass: { color: "#2a333b", metallic: 0.3, roughness: 0.1, glass: true }, glass: { color: "#2a333b", metallic: 0.3, roughness: 0.1, glass: true },
    lens: { color: "#a9b3b8", metallic: 0.2, roughness: 0.12, glass: true },
    collar: c("#a3acb3", 0.35), lampGrey: c("#747d82", 0.3), darkField: c("#1c1f23", 0.3), roofG: c("#e6e9ea", 0.5), lampRim: c("#17191c", 0.3), hatchSeam: c("#4b4f52", 0.5), seam: c("#9da2a5", 0.5),
    louvreDark: c("#34322f", 0.7), hatchYellow: c("#cbb884", 0.6), display: c("#2c353d", 0.25), displayText: c("#e08a2b", 0.5), letterBlack: c("#1b1d21", 0.4), lettering: c("#24272b"), wiperArm: c("#15171a", 0.5),
    wellFloor: c("#5b6b7c", 0.6), wallInside: c("#b9b4a8", 0.7), insulatorRed: c("#b3282c", 0.5), insulatorBrown: c("#5e2524", 0.5), insulatorPale: c("#c9cbc9", 0.5), insulatorBlue: c("#86b3df", 0.5), bellows: c("#d6cbab", 0.75),
    wheel: c("#6d635a", 0.55), steel: c("#77706a", 0.5), under: c("#23262a", 0.85), bogieFrame: c("#4d4a47", 0.7), axleBox: c("#5f5a55", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#6f6a64", 0.5), brakeDisc: c("#5d5850", 0.6), tread: c("#45433f", 0.5),
  },
  bands: [[0, BAND[0], "white"], [BAND[0], BAND[1], "blue"], [BAND[1], 9, "white"]],
  sideFields: SIDE_FIELDS, leafShapes: [DOOR_OVAL],
  roof: "roofG", skirt: "white",
  // far away the window field stands straight on the blue band: one edge less
  lodSides: [[0, BAND[0], "white"], [BAND[0], BAND[1], "blue"], [BAND[1], 2.815, "darkField"], [2.815, 9, "white"]],
};

/** An intermediate car: its windows start further back on its right side, behind the toilets. */
const MIDDLE: SeriesLayout = { doors: [[...MID_DOORS[0]!, 1], [...MID_DOORS[1]!, -1]], windows: MID_WINDOWS, rows: [undefined, [LEFT_WINDOW]], rowSides: [0, -1] };
/** The same car standing the other way round. */
const TURNED: SeriesLayout = {
  doors: MIDDLE.doors, windows: [...MID_WINDOWS].reverse().map(([a, b]): readonly [number, number] => [MID_BODY - b, MID_BODY - a]),
  rows: [undefined, [[MID_BODY - LEFT_WINDOW[1], MID_BODY - LEFT_WINDOW[0]]]], rowSides: [0, 1],
};
const END: SeriesLayout = { doors: [[...END_DOOR, 1]], windows: END_WINDOWS, rows: [undefined, []] };

export const CRH3C_TRAIN: ShinkansenSeries = {
  // 3.265 m wide in China, drawn at the UIC gauge's 3.1 m; 3.89 m high
  endLength: CRH3C.endLength, midLength: CRH3C.midLength, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // single plug doors in a black rubber frame with an oval window; the panes in their dark field
  windows: [[PANE_Y[0], PANE_Y[1]], [PANE_Y[0], PANE_Y[1]]], windowW: 1.35, pitch: 2.0, windowFrameMat: "darkField", windowCornerR: 0.07,
  noDoorStep: true, door: DOOR, doorW: DOOR_W, doorGlassW: 0.4, doorGlassR: 0.15,
  layout: { end: END, middle: MIDDLE },
  // the unit's number low on the nose's flank ahead of the end car's door, on the other cars low at their rear end
  endNumberAt: [7.15 - JOIN - (CRH3C.endLength - 0.25 - 0.07 - JOIN) / 2, 1.28, 0.13], numberAt: [8.6, 1.3, 0.1],
  endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE - JOIN + CRH3C.bogieCentres], bogieCentres: CRH3C.bogieCentres, wheelR: CRH3C.wheelR, wheelbase: CRH3C.wheelbase, drawBogie, wholeSkirt: true,
  // the pale fairing round the joints, flush with the sides over the skirts
  jointShroudProfile: [[1.44, 1.0], [1.5, 1.4], [1.45, 2.88], [1.3, 3.36], [0.95, 3.68], [0.5, 3.82], [0, 3.84], [-0.5, 3.82], [-0.95, 3.68], [-1.3, 3.36], [-1.45, 2.88], [-1.5, 1.4], [-1.44, 1.0]],
  // the single-arm pantographs in the wells of the second and the next-to-last car, knees toward the train's ends, only the front one raised
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : [{ k: 1 }, { k: n - 2, lowered: true }]),
  pantographAt: PANTOGRAPH, pantographKneeForward: true, pantographSeat: WELL,
  fittings: (m, _b, X, car) => carFittings(m, X, car),
  middleCarAt: (n, k) => (k === 1 ? undefined : k === n - 2
    ? { layout: { end: END, middle: TURNED }, pantographAt: MID_BODY - PANTOGRAPH, pantographKneeForward: false, fittings: (m, _b, X, car) => carFittings(m, X, car, true) }
    : k >= n / 2
      ? { layout: { end: END, middle: TURNED }, fittings: (m, _b, X, car) => carFittings(m, X, car, true, true) }
      : { fittings: (m, _b, X, car) => carFittings(m, X, car, false, true) }),
  liveries: { crh: LIVERY },
  weight: CRH3C.weight, power: CRH3C.power, maxspeed: CRH3C.maxspeed,
};

/** Two end cars back to back have no car with a well: the rear one's pantograph stands on its bare roof, ahead of the air conditioning. */
export const pairOf = (series: ShinkansenSeries): ShinkansenSeries => ({ ...series, pantographAt: 5.75, pantographSeat: C - 0.01 });
const PAIR: ShinkansenSeries = pairOf(CRH3C_TRAIN);
export const crh3cTrain = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeries(v?.cars === "2" ? PAIR : CRH3C_TRAIN, params, v);

/** The distant model's dome, on the pantograph car's half away from its end. */
const DOME_LOD = (turned: boolean): { d: readonly [number, number]; hw: number; y: readonly [number, number]; mat: string } => ({ d: turned ? [MID_BODY - 19, MID_BODY - 13.5] : [13.5, 19], hw: 0.75, y: [3.75, 4.17], mat: "white" });
/** The distant model: its section goes down to the skirts' edge, over the bogies, and its shoulder stands at the window field's top. */
export const distantOf = (series: ShinkansenSeries): ShinkansenSeries => ({
  ...series, windows: [[PANE_Y[0], PANE_Y[1]]], jointShroudProfile: [[1.4, 0.45], [1.2, 3.55], [-1.2, 3.55], [-1.4, 0.45]],
  // the pantograph cars' domes, where the train's 500 triangles leave room for them
  lodMiddleRoofBlocks: [DOME_LOD(false)],
  middleCarAt: (n, k) => ({ lodMiddleRoofBlocks: n <= 6 && (k === 1 || k === n - 2) ? [DOME_LOD(k > 1)] : [] }),
  S: 2.815, lean: 0.969, B: 0.41, A: 0.8, tiltSection: { wa: 0.99, wl: 0.78, roofPower: 2.4 },
});
const DISTANT: ShinkansenSeries = distantOf(CRH3C_TRAIN);
/** Eight cars keep their blue band and window field within 500 triangles by leaving out the joints' bellows. */
const DISTANT_LONG: ShinkansenSeries = { ...DISTANT, noGangways: true };
export const crh3cTrainLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(v?.cars === "8" ? DISTANT_LONG : DISTANT, params, v);
