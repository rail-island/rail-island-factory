// The AVE S-103 (Siemens Velaro E, Renfe class 103) on the series kit's cars (shinkansen.ts): the nose of
// esS103Nose.ts, the windows, marks, louvres and roof of esS103Car.ts, the paint here. It is the ICE 3's sister:
// cameras fitted to six photographs lay the ICE 3's 2.95 m wide shell on it (deIce3Nose.ts), its end car
// 0.16 m longer. Photographs in assets/renfe-s103/ (SOURCES.md). See docs/models/spain-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { buildSeries, buildSeriesLod, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { drawBogie } from "./cnCr450bfCar.ts";
import { BODY, JOIN, NARROW, NOSE_BOGIE } from "./deIce3Nose.ts";
import { DOOR, DOOR_OVAL, DOOR_W, END_DOOR, MID_BODY, PANTOGRAPH } from "./deIce3Car.ts";
import { drawS103Nose, LINE, PURPLE } from "./esS103Nose.ts";
import { END_LEFT_WINDOWS, END_RIGHT_WINDOWS, FIELD_Y, MID_DOORS, MID_WINDOWS, PANE_Y, s103Fittings } from "./esS103Car.ts";

/** Lengths over the couplers: 200.32 m for eight cars. */
const END_LENGTH = 25.835, MID_LENGTH = 24.775;
const { W, Y, S, C, lean, B, A } = BODY;

/** The nose stands where the kit puts a cab face: the face itself is left open and draws the nose as its fitting; the distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 7.96, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.35, 3.3] },
  fittings: (m, n) => drawS103Nose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, 0.93, "white"], [0.93, 1.3, "purple"], [1.3, 2.9, "white"], [2.9, C, "roofG"]],
  lod: { profile: [[0.4, 0.9], [0.93, 0], [1.3, 0.25], [2.07, 1.08], [2.9, 2.52], [3.42, 3.85], [3.75, 5.2], [C, JOIN]], corner: [[0.4, 1.0], [0.93, 1.2], [C, 1.2]], cornerDepth: [[0.4, 3], [0.93, 4.4], [2.07, 4.8], [2.9, 4.2], [3.42, 3], [3.75, 1.6], [C, 0.02]], rows: [0.4, 0.93, 1.3, 2.07, 2.9, 3.42, 3.75, C] },
};

/** The AVE livery: white, the purple band with the thin grey line over it, the steel-grey roof and collar, the belly dark grey. */
const AVE: ShinkansenLivery = {
  title: "AVE", number: "103 019",
  palette: {
    white: c("#eeeeea", 0.4), purple: c("#86205a", 0.45), line: c("#7f8686", 0.45), slate: c("#5f7f8c", 0.5), wingBlue: c("#2c3f7a", 0.5), roofG: c("#8595a1", 0.4), belly: c("#5c5f60", 0.65),
    canopy: { color: "#141c26", metallic: 0.35, roughness: 0.1, glass: true }, screen: { color: "#36424b", metallic: 0.3, roughness: 0.1, glass: true },
    cabGlass: { color: "#252d34", metallic: 0.3, roughness: 0.1, glass: true }, glass: { color: "#252d34", metallic: 0.3, roughness: 0.1, glass: true },
    lampClear: { color: "#dfe3e0", roughness: 0.15, lamp: { role: "head" } }, tailLens: { color: "#a89694", metallic: 0.2, roughness: 0.15, lamp: { role: "tail" } },
    lens: { color: "#bcc6c9", metallic: 0.2, roughness: 0.12, glass: true },
    cabMask: c("#15181b", 0.3), dash: c("#2f363b", 0.6), sunShade: c("#ccd3d6", 0.6), panel: c("#7b8a96", 0.4), lampRim: c("#4a5156", 0.4), lampFoot: c("#79848a", 0.4), lensRib: c("#66727a", 0.4),
    darkField: c("#17191b", 0.35), ringSilver: c("#c3c7c8", 0.35), hatchSeam: c("#3b3e40", 0.5), seam: c("#8f9391", 0.5), rodGrey: c("#a9adae", 0.45), signRed: c("#b3202a", 0.5),
    louvreDark: c("#1b1c1d", 0.75), louvreBar: c("#75828c", 0.6), slatGrey: c("#5f676c", 0.6), lettering: c("#33383c"), wiperArm: c("#131518", 0.5),
    wellFloor: c("#6a6d6c", 0.65), wallInside: c("#9aa2a7", 0.7), insulatorRed: c("#7a2f27", 0.5), insulatorBrown: c("#5e2524", 0.5), insulatorPale: c("#b9bab5", 0.5), insulatorBlue: c("#6d3029", 0.5), bellows: c("#232527", 0.85),
    wheel: c("#6d635a", 0.55), steel: c("#77706a", 0.5), under: c("#202224", 0.85), bogieFrame: c("#3f3f3e", 0.7), axleBox: c("#55514d", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#8a8a86", 0.5), brakeDisc: c("#5d5850", 0.6), tread: c("#45433f", 0.5),
  },
  bands: [[0, PURPLE[0], "white"], [PURPLE[0], PURPLE[1], "purple"], [PURPLE[1], LINE[0], "white"], [LINE[0], LINE[1], "line"], [LINE[1], 9, "white"]],
  leafShapes: DOOR_OVAL, roof: "white", skirt: "white",
  // grey from the roof arc's third fold up (ROOF_Y)
  roofStripe: { z: W * lean * Math.cos((3 / BODY.arc) * (Math.PI / 2)) ** (2 / BODY.roofPower), mat: "roofG" },
  lodSides: [[0, PURPLE[0], "white"], [PURPLE[0], PURPLE[1], "purple"], [PURPLE[1], FIELD_Y[0], "white"], [FIELD_Y[0], FIELD_Y[1], "darkField"], [FIELD_Y[1], 9, "white"]],
};

/** The windows in two rows at one height: the first on both sides of an intermediate car, on the end car the first left, the second right. */
const END: SeriesLayout = { doors: [[...END_DOOR, 1]], windows: END_LEFT_WINDOWS, rows: [END_LEFT_WINDOWS, END_RIGHT_WINDOWS], rowSides: [-1, 1] };
const mirrored = (spans: readonly Pt[]): Pt[] => [...spans].reverse().map(([a, b]): Pt => [MID_BODY - b, MID_BODY - a]);
/** The pantograph car has a door at each end, the others one at their front. */
const middle = (turned: boolean, both: boolean): SeriesLayout => {
  const front = [...(both ? MID_DOORS : [MID_DOORS[0]!])], doors = turned ? mirrored(front) : front, windows = turned ? mirrored(MID_WINDOWS) : MID_WINDOWS;
  return { doors: doors.map(([a, b]): [number, number, number] => [a, b, a < MID_BODY / 2 ? 1 : -1]), windows, rows: [windows, []] };
};

export const S103: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: [[PANE_Y[0], PANE_Y[1]], [PANE_Y[0], PANE_Y[1]]], windowW: 1.55, pitch: 2.05, windowFrameMat: "darkField",
  noDoorStep: true, door: DOOR, doorW: DOOR_W, doorGlassW: 0.4, doorGlassR: 0.15,
  layout: { end: END, middle: middle(false, true) },
  endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE - JOIN + 17.375], bogieCentres: 17.375, wheelR: 0.46, wheelbase: 2.5, drawBogie, wholeSkirt: true,
  // the black rubber round the joints, a little inside the sides
  jointShroudProfile: ([[1.42, 1.0], [1.47, 1.4], [1.41, 2.88], [1.27, 3.36], [0.93, 3.68], [0.5, 3.82], [0, 3.84], [-0.5, 3.82], [-0.93, 3.68], [-1.27, 3.36], [-1.41, 2.88], [-1.47, 1.4], [-1.42, 1.0]] as const).map(([z, y]): Pt => [z * 0.985, y]),
  // the single-arm pantographs in the wells of the second and the next-to-last car, only the front one raised
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : [{ k: 1 }, { k: n - 2, lowered: true }]),
  pantographAt: PANTOGRAPH, pantographKneeForward: true, pantographSeat: 3.92,
  fittings: (m, b, X, car) => s103Fittings(m, b, X, car),
  middleCarAt: (n, k) => (k === 1 ? undefined : k === n - 2
    ? { layout: { end: END, middle: middle(true, true) }, pantographAt: MID_BODY - PANTOGRAPH, pantographKneeForward: false, fittings: (m, b, X, car) => s103Fittings(m, b, X, car, true) }
    : k >= n / 2
      ? { layout: { end: END, middle: middle(true, false) }, fittings: (m, b, X, car) => s103Fittings(m, b, X, car, true, k === n - 3 ? "half" : "plain") }
      : { layout: { end: END, middle: middle(false, false) }, fittings: (m, b, X, car) => s103Fittings(m, b, X, car, false, k === 2 ? "half" : "plain") }),
  liveries: { ave: AVE },
  // 425 t empty for eight cars, 8,800 kW, 350 km/h
  weight: { end: 55, middle: 52.5 }, power: 1100, maxspeed: 350,
};

/** The numbers stand on the end cars' noses and low on the others' sides (esS103Nose.ts, esS103Car.ts), not where the kit writes them. */
const DRAWN: ShinkansenSeries = { ...S103, liveries: { ave: { ...AVE, number: "" } } };
/** Two end cars back to back have no car with a well: the rear one's pantograph stands on its bare roof, ahead of the air conditioning. */
const PAIR: ShinkansenSeries = { ...DRAWN, pantographAt: 5.75, pantographSeat: C - 0.01 };
export const s103Train = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeries(v?.cars === "2" ? PAIR : DRAWN, params, v);

/** The distant model's dome, on the pantograph car's half away from its end. */
const domeLod = (turned: boolean): { d: readonly [number, number]; hw: number; y: readonly [number, number]; mat: string } => ({ d: turned ? [MID_BODY - 19, MID_BODY - 14.6] : [14.6, 19], hw: 0.75 * NARROW, y: [3.75, 4.17], mat: "roofG" });
/** The distant model: its section goes down to the skirts' edge, over the bogies, and its shoulder stands at the window field's top. */
const DISTANT: ShinkansenSeries = {
  ...S103, jointShroudProfile: [[1.36, 0.45], [1.16, 3.55], [-1.16, 3.55], [-1.36, 0.45]],
  lodMiddleRoofBlocks: [domeLod(false)],
  middleCarAt: (n, k) => ({ lodMiddleRoofBlocks: n <= 6 && (k === 1 || k === n - 2) ? [domeLod(k > 1)] : [] }),
  S: FIELD_Y[1], lean: 0.969, B: 0.41, A: 0.8, tiltSection: { wa: 0.99, wl: 0.78, roofPower: 2.4 },
};
/** Eight cars stay within 500 triangles by leaving out the joints' bellows. */
const DISTANT_LONG: ShinkansenSeries = { ...DISTANT, noGangways: true };
export const s103TrainLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(v?.cars === "8" ? DISTANT_LONG : DISTANT, params, v);
