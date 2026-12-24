// The SNCF Z 20500 ("Z 2N", CIMT / ANF / GEC-Alsthom 1988 - 1998, MBD design), drawn on the series
// kit's cars (shinkansen.ts): the double-deck suburban unit of the RER C and D and the Transilien, two
// motor cars (ZBe, 25.10 m over the couplers, Bo'Bo') with two or three long trailers between them
// (ZRBe / ZRABe, 26.40 m, 2'2'): the 4-car unit 103.00 m, the 5-car one 129.40 m
// (fr.wikipedia.org/wiki/Z_20500), 2.82 m wide and 4.32 m high. The cab is frZ20500Nose.ts's, the
// paint, windows, roof, underfloor and bogies frZ20500Car.ts's, all measured through cameras fitted to
// the photographs in assets/sncf-z20500/ (SOURCES.md):
//
// - The motor car: the cab over the front bogie with its side window, the equipment room's panel and
//   grille, the crew door, the first double door (centre 7.13 m behind the tip), the double deck (five
//   windows a deck, the lower one in the well between the bogies), the second door, the end section
//   over the rear bogie with two windows, a grille and hatches, the pantograph in the well of its roof.
// - The trailer: a double door over each bogie 3.2 m inside its ends, a small window ahead of the
//   first, between them the double deck with ten windows a deck.
//
// Heights over the rail. See docs/models/france-trains.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawZ20500Nose, JOIN, REACH } from "./frZ20500Nose.ts";
import {
  carFittings, DOOR, DOOR_W, drawBogie, LEAF_GLASS, leafShapes, LOWER, MID, MOTOR, MOTOR_LENGTH, pantograph, PANTOGRAPH,
  section, TRAILER, TRAILER_LENGTH, WHEEL_R, WHEELBASE, type Scheme,
} from "./frZ20500Car.ts";

/** Over the bogies and at the ends: belly, skirt top and bottom. */
const Y_END = 1.08;
const A_END = 1.0;
const B_END = 0.96;

/** The numbers photographed on the sets: 20834 / 167A (Paris-Est, 2023), 20580 / 40A (Montigny). */
const NUMBERS: Record<Scheme, readonly [string, string]> = { transilien: ["20834", "167A"], ileDeFrance: ["20580", "40A"] };

/** The kit's cab face: the cab of frZ20500Nose.ts in its place; the distant model takes the plain slices. */
const faceOf = (scheme: Scheme): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, reach: REACH, first: 6.4, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B_END, JOIN], [BODY.C, JOIN]], corner: [[B_END, 0.4], [BODY.C, 0.4]], rows: [B_END, BODY.C],
  panes: [], lodGlass: { hw: 1.1, y: [2.2, 3.15] },
  own: (m, e, xTip) => drawZ20500Nose(m, (d) => e * (xTip - d), { unit: NUMBERS[scheme][0], set: NUMBERS[scheme][1], transilien: scheme === "transilien" }),
  lodBands: [[0, 2.2, "frame"], [2.2, 3.72, "mask"], [3.72, 9, "bevel"]],
  lod: { profile: [[B_END, 0.12], [1.42, 0], [1.53, 0], [3.72, 0.43], [BODY.C, JOIN]], corner: [[B_END, 0.4], [1.53, 0.3], [3.72, 0.3], [BODY.C, 0.4]], cornerDepth: [[B_END, 0.4], [BODY.C, 0.4]], rows: [B_END, 1.42, 1.53, 1.92, 2.2, 3.15, 3.72, BODY.C] },
});

// ---------------------------------------------------------------------------
// liveries

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** What both schemes share. */
const SHARED: Record<string, MaterialSpec> = {
  glass: pane("#23292e"), screenGlass: pane("#2a343b"), blindGlass: pane("#252b30"), cabGrey: c("#7b8381", 0.7), display: c("#8f7438", 0.6),
  white: c("#edeff0", 0.4), rubber: c("#1b1c1e", 0.75), wiper: c("#141517", 0.6), slot: c("#1c1e22", 0.75), handrail: c("#cfd1cf", 0.3), trim: c("#b9bcbb", 0.35),
  lampHead: { color: "#fff3cf", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#b8352c", roughness: 0.25, lamp: { role: "tail" } },
  lampRing: c("#85898b", 0.4), lampSeal: c("#222427", 0.5), lampBowl: c("#e3dcc4", 0.25), lampDull: c("#5b2c2a", 0.35), sncfRed: c("#d01f3c", 0.45), sncfPlum: c("#a01d60", 0.45),
  recessDark: c("#17181a", 0.9), frontBeam: c("#2b2d2f", 0.8), stepGrey: c("#6f716f", 0.65), stepDark: c("#34363a", 0.6), bufferPad: c("#47484a", 0.85), bufferStem: c("#2c2d2f", 0.7),
  couplerSteel: c("#55534e", 0.65), couplerDark: c("#1c1d1f", 0.8), couplerPale: c("#8d8a81", 0.5), couplerBox: c("#686862", 0.6), hose: c("#1d1e20", 0.8),
  frameLight: c("#e3e5e4", 0.35), frameCab: c("#d5d3c8", 0.35), rail: c("#3b414c", 0.5), grille: c("#25292f", 0.6), grilleRib: c("#4b515a", 0.5), switchBox: c("#33373c", 0.6), buttonGreen: c("#5fae4a", 0.5),
  roofG: c("#8b8a86", 0.65), roofSeam: c("#6d6c69", 0.7), deckSheet: c("#6f6c68", 0.75), deckWall: c("#5a5753", 0.75), wellFloor: c("#5d5046", 0.8), roofBox: c("#4a4a4b", 0.65), roofBoxLid: c("#5c5c5c", 0.6),
  insulator: c("#6b3428", 0.5), busbar: c("#a9704a", 0.4), pantograph: c("#45484b", 0.5),
  skirtG: c("#7f8385", 0.65), under: c("#26282a", 0.85), caseGrey: c("#878a89", 0.6), caseDark: c("#3a3d3f", 0.75), plateYellow: c("#e3b522", 0.5), jointDark: c("#202124", 0.85), seam: c("#1b2434", 0.7),
  bogieFrame: c("#4b4a48", 0.8), bogieLight: c("#66645f", 0.75), rubberSpring: c("#1d1d1f", 0.9), spring: c("#807d77", 0.6), damper: c("#8a8a86", 0.5), tread: c("#6b645e", 0.55), wheelPlate: c("#504d49", 0.7), wheel: c("#43413e", 0.7),
};

/** The Transilien scheme (20834 at Paris-Est, 20652, 20760): blue, a white band between the decks, each door in a coloured fruit on a white pear, the green leaf under the cab window. */
const TRANSILIEN: ShinkansenLivery = {
  title: "Transilien", number: "",
  palette: {
    ...SHARED, body: c("#2152b4", 0.35), mask: c("#2152b4", 0.35), frame: c("#2152b4", 0.35), bevel: c("#2a5bbb", 0.4), foot: c("#1f4ca8", 0.4), plate: c("#1a63e0", 0.35), lampHousing: c("#20304a", 0.3),
    leaf: c("#45c545", 0.4), raspberry: c("#c23a55", 0.4), apple: c("#9cc534", 0.4), orange: c("#ec641c", 0.4), sky: c("#58bdec", 0.4), flap: c("#2a5fc4", 0.4), bracket: c("#2a5fc4", 0.4), sole: c("#84888a", 0.6),
  },
  bands: [[0, 9, "body"]], doors: [[0, 9, "body"]], roof: "roofG", skirt: "skirtG", endCarLeafShapes: leafShapes(true, "transilien"), middleLeafShapes: leafShapes(false, "transilien"),
  lodSides: [[0, 2.1, "body"], [2.1, 2.93, "white"], [2.93, 9, "body"]],
  // far off: blue ahead of the first door
  lodSideFields: { end: [{ d: [-1, 6.0], bands: [[0, 9, "body"]] }] },
};

/** The original Ile-de-France scheme (20559, 20580, 20668, 20775): light grey, navy round the cab window and between the decks, red doors, a red and dark grey front. */
const ILE_DE_FRANCE: ShinkansenLivery = {
  title: "Ile-de-France", number: "",
  palette: {
    ...SHARED, body: c("#d6d8d6", 0.4), mask: c("#4a4d52", 0.45), frame: c("#c9202f", 0.35), bevel: c("#cf3440", 0.4), foot: c("#d3cdbd", 0.5), plate: c("#54575c", 0.45), lampHousing: c("#565a5d", 0.35),
    navy: c("#28345c", 0.3), red: c("#cc2a3c", 0.4), flap: c("#d8303f", 0.35), bracket: c("#c9cbc9", 0.45), caseGrey: c("#596063", 0.6), sole: c("#4f5659", 0.65), skirtG: c("#4f5659", 0.65), seam: c("#50545a", 0.6), rail: c("#a9acab", 0.45),
  },
  bands: [[0, 9, "body"]], doors: [[0, 9, "red"]], roof: "roofG", skirt: "skirtG", endCarLeafShapes: leafShapes(true, "ileDeFrance"), middleLeafShapes: leafShapes(false, "ileDeFrance"),
  lodSides: [[0, 2.1, "body"], [2.1, 2.93, "navy"], [2.93, 9, "body"]],
};

// ---------------------------------------------------------------------------
// the series

/** A car's layout on its body: each doorway two leaves sliding apart. */
const layoutOf = (l: typeof MOTOR): SeriesLayout => {
  const on = (list: readonly Pt[]): Array<[number, number]> => list.map((w): [number, number] => [w[0] - l.from, w[1] - l.from]);
  return { doors: l.doors.flatMap((dc): Array<[number, number, number]> => { const d = dc - l.from, h = DOOR_W / 2; return [[d - h, d, -1], [d, d + h, 1]]; }), windows: [], rows: [on(l.lower), on(l.mid)] };
};

const seriesOf = (scheme: Scheme): ShinkansenSeries => ({
  endLength: MOTOR_LENGTH, midLength: TRAILER_LENGTH, W: BODY.W, Y: Y_END, S: BODY.S, C: BODY.C, lean: 1, B: B_END, A: A_END, tiltSection: { wa: 1, wl: 0.98 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(scheme), reshape: section,
  windows: [LOWER, MID], windowW: 1.24, pitch: 1.56, windowCornerR: 0.1, windowFrameMat: "frameLight",
  door: [DOOR[0], DOOR[1], DOOR[2], DOOR[3]], doorW: DOOR_W, doorGlassW: LEAF_GLASS, doorGlassR: 0.09, noDoorStep: true,
  layout: { end: layoutOf(MOTOR), middle: layoutOf(TRAILER) },
  // the lower deck in the well between the bogies
  lowWell: { end: [5.72 - JOIN, 19.45 - JOIN], middle: [5.5 - TRAILER.from, 20.9 - TRAILER.from], Y: 0.62, A: 0.56, B: 0.45, lodMat: "skirtG" },
  // Bo'Bo' motor cars, bogie centres 17.8 m; the trailers' 20.0 m; 2.4 m wheelbase
  endBogies: [MOTOR.bogies[0] - JOIN, MOTOR.bogies[1] - JOIN], midBogies: [TRAILER.bogies[0] - TRAILER.from, TRAILER.bogies[1] - TRAILER.from],
  bogieCentres: 17.8, wheelR: WHEEL_R, wheelbase: WHEELBASE, drawBogie,
  // a single-arm pantograph on each motor car, in the well over its end section
  endPantograph: true, pantographAt: PANTOGRAPH - JOIN, pantographSeat: 3.84, drawPantograph: pantograph,
  // the cab's dark ventilator in the distant model
  lodRoof: { d: [1.5, 2.6], hw: 0.55, y: [4.3, 4.45], mat: "roofBox" },
  fittings: (m, _b, X, car) => carFittings(m, X, car.end, scheme),
  cars: [4, 5],
  liveries: { transilien: TRANSILIEN, ileDeFrance: ILE_DE_FRANCE },
  // 2,800 kW a unit (700 kW a car of four); 4-car 229.0 t, 5-car 273.5 t: motor cars 70 t, trailers 44.5 t
  weight: { end: 70, middle: 44.5 }, power: 700, maxspeed: 140,
});

/** The series in each scheme: the face's numbers and the sides' paint are drawn, not banded. */
const SERIES: Record<Scheme, ShinkansenSeries> = { transilien: seriesOf("transilien"), ileDeFrance: seriesOf("ileDeFrance") };
export const Z20500: ShinkansenSeries = SERIES.transilien;
const pick = (v?: ParamValues): ShinkansenSeries => (v?.livery === "ileDeFrance" ? SERIES.ileDeFrance : SERIES.transilien);

export const Z20500_PARAMS = seriesParams(Z20500);

export function sncfZ20500(v?: ParamValues): MeshBuilder { return buildSeries(pick(v), Z20500_PARAMS, v); }
export function sncfZ20500Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(pick(v), Z20500_PARAMS, v); }

export const Z20500_DESIGN = seriesDesign("proc-vehicle-sncf-z20500", "SNCF Z 20500", Z20500, Z20500_PARAMS, sncfZ20500, sncfZ20500Lod, "sncf-z20500", "uic");
