// LEO Express class 480 (2012-): the Czech open-access operator's five Stadler FLIRT electric units
// 480 001 - 005 for Praha - Ostrava (3 kV DC, 160 km/h, 2000 kW, 237 seats: 6 Premium, 19 Business, 212
// Economy). Five cars on six bogies - the motor bogie under each cab, Jacobs bogies under the four
// joints - on the series kit's cars (shinkansen.ts): the cab of leoExpressNose.ts, the sides, roof and
// skirts of leoExpressCar.ts. Single-leaf doors, four a side: one on each end car and on the second and
// fourth cars, none on the middle car. The leading end car is Economy, the rear one Premium and Business:
// its windows differ. Two single-arm pantographs over the end cars' inner ends, the leading one raised.
//
// Liveries: the black and gold of 2012 (the gold frame round the windscreen running on over the roof,
// the gold sweep over a white line rising to the band under the roof, a slanted LEO EXPRESS) and the
// black and orange of the present brand (frame, plough and doors orange, "leo express" beside three
// dots and a bar). Matched to the photographs in assets/leo-express-480/ (SOURCES.md).
// See docs/models/leo-express-480.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { Pt } from "./sliceLoft.ts";
import { HALF, jointBogie, loneAxle, motorBogie } from "./sbbFlirtCar.ts";
import { BODY, drawLeoNose, JOIN, REACH, type Paint } from "./leoExpressNose.ts";
import { BUSINESS_HIGH, BUSINESS_LOW, DOOR_Y, END_DOOR, END_HIGH, END_LOW, FOURTH_DOOR, FOURTH_LOW, HIGH_SILL, LEAF_GLASS, leoCarFittings, MIDDLE_LOW, SECOND_DOOR, SECOND_LOW, STRIPE, WINDOW, type LeoCar } from "./leoExpressCar.ts";

/** The running numbers: 480 001-7 (the 2012 photographs at Cerhenice), 480 003-3 (Ostrava-Svinov, orange). */
export const LEO_NUMBERS = { gold: "480 001-7", orange: "480 003-3" } as const;

/** End car 24.7 m from the coupler to the joint, intermediate cars 19.4 m joint to joint. */
const END_LENGTH = 24.7;
const MID_LENGTH = 19.4;
/** The motor bogie's centre behind the bumper (its wheels at 3.12 and 5.81 m, Cerhenice 3). */
const MOTOR_BOGIE = 4.465;

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own. */
const face = (paint: Paint): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 9.3, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [3.9, JOIN]], corner: [[BODY.B, 0.5], [3.9, 0.5]], rows: [BODY.B, 3.9],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.85, y: [2.2, 3.4] },
  fittings: (m, n) => drawLeoNose(m, (d) => n.s.e * (n.s.xTip - d), paint),
  lodBands: [[0, 1.86, "black"], [1.86, 9, "frame"]],
  lod: { profile: [[BODY.B, 0.1], [1.86, 0.05], [3.3, 0.75], [3.9, 1.6]], corner: [[BODY.B, 0.8], [3.9, 0.9]], cornerDepth: [[BODY.B, 0.6], [3.9, 0.6]], rows: [BODY.B, 1.86, 3.3, 3.9] },
});

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PALETTE: Record<string, MaterialSpec> = {
  black: c("#17181b", 0.28), shoulder: c("#1b1c20", 0.35), roofB: c("#212328", 0.35), roofWell: c("#3a3d41", 0.8), roofPale: c("#7a8085", 0.65), roofPane: c("#55534f", 0.5), roofDark: c("#2f3236", 0.7), louvrePale: c("#a9adaf", 0.5), white: c("#ecece8", 0.4),
  glass: pane("#2d363e"), cabGlass: pane("#2b343c"), screenGlass: pane("#35424b"),
  maskBlack: c("#111215", 0.3), cheek: c("#24262a", 0.35), display: c("#1a1c1d", 0.3), displayPale: c("#8f9491", 0.4), lensWhite: c("#dfe0dc", 0.4), lens: c("#0f1012", 0.25),
  lampPod: c("#1b1f24", 0.25), lampRing: c("#777d82", 0.35), lampHead: { color: "#f6f2e2", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#5e4a4a", roughness: 0.25, lamp: { role: "tail" } },
  seam: c("#4b4e53", 0.6), slot: c("#0b0c0d", 0.8), paneFrame: c("#53575c", 0.5), signGreen: c("#1f7f56", 0.5), signRose: c("#b98078", 0.5), signRed: c("#b5272a", 0.5), signGrey: c("#9a9da0", 0.6), lettering: c("#c9cbcc", 0.5),
  mirrorBlack: c("#17181a", 0.5), mirrorFace: c("#8fa0a8", 0.15), chrome: c("#b9bdc0", 0.3), wiper: c("#0a0b0c", 0.6), rubber: c("#1c1d1f", 0.85),
  bufferShank: c("#5f6d7c", 0.45), bufferPale: c("#8a96a3", 0.4), bufferPlate: c("#43474b", 0.6), couplerSteel: c("#8d9092", 0.45), couplerDark: c("#1a1c1f", 0.8), plugYellow: c("#d9b51c", 0.5),
  plough: c("#d39c12", 0.5), ploughBlack: c("#1d1f21", 0.7), under: c("#222427", 0.85), caseDark: c("#34373b", 0.75), endDark: c("#1c1e20", 0.8), insulator: c("#4a3a34", 0.5),
  caseGrey: c("#3d4146", 0.7), bogieFrame: c("#33353a", 0.8), bogieLight: c("#464a4f", 0.75), damper: c("#5f656b", 0.6), hose: c("#a7a49c", 0.7), rail: c("#7e8488", 0.4), rubberSpring: c("#1a1b1d", 0.9), tread: c("#6b6358", 0.55), wheelPlate: c("#5a5247", 0.7),
};

/** The 2012 scheme: the frame and sweep in gold over a white line, both crossing the doors, the leaves' feet gold under white. */
const LEO_GOLD: ShinkansenLivery = {
  title: "Black and gold", number: LEO_NUMBERS.gold,
  palette: { ...PALETTE, frame: c("#c4a06a", 0.32) },
  bands: [[0, STRIPE[0], "black"], [STRIPE[0], STRIPE[1], "white"], [STRIPE[1], STRIPE[2], "frame"], [STRIPE[2], 9, "black"]],
  doors: [[0, 1.05, "frame"], [1.05, 1.15, "white"], [1.15, STRIPE[0], "black"], [STRIPE[0], STRIPE[1], "white"], [STRIPE[1], STRIPE[2], "frame"], [STRIPE[2], 9, "black"]],
  roof: "roofB", skirt: "black",
};
/** The present brand: black, the frame, the plough and the doors orange, pale window frames. */
const LEO_ORANGE: ShinkansenLivery = {
  title: "Black and orange", number: LEO_NUMBERS.orange,
  palette: { ...PALETTE, frame: c("#f08a12", 0.35), plough: c("#cf9a1a", 0.5), paneFrame: c("#8f9498", 0.45) },
  bands: [[0, 9, "black"]],
  doors: [[0, 9, "frame"]],
  roof: "roofB", skirt: "black",
};

type Span = [number, number];
const behind = (spans: readonly Pt[], d: number): Span[] => spans.map((w): Span => [+(w[0] - d).toFixed(3), +(w[1] - d).toFixed(3)]);
const layout = (door: Pt | undefined, dir: 1 | -1, low: readonly Pt[], high: readonly Pt[], d: number): SeriesLayout => ({ doors: door ? behind([door], d).map((q) => [q[0], q[1], dir] as const) : [], windows: [], rows: [behind(low, d), behind(high, d)] });
const LAYOUT = {
  end: layout(END_DOOR, -1, END_LOW, END_HIGH, JOIN),
  business: layout(END_DOOR, -1, BUSINESS_LOW, BUSINESS_HIGH, JOIN),
  second: layout(SECOND_DOOR, 1, SECOND_LOW, [], 0),
  middle: layout(undefined, 1, MIDDLE_LOW, [], 0),
  // the second car turned end for end, its door toward the middle car
  fourth: layout(FOURTH_DOOR, -1, FOURTH_LOW, [], 0),
} as const;

/** The pantograph's place over the end car's inner end, behind the bumper (photo-480-005-cz-le-vrbice.jpg). */
const PANTOGRAPH_AT = 22.3;

/** The series in a livery: its cab and cars are painted by their fittings. */
function leoSeries(paint: Paint): ShinkansenSeries {
  const fittings = (kind: LeoCar): NonNullable<ShinkansenSeries["fittings"]> => (m, _b, X, at) => leoCarFittings(m, X, at.end ? (at.rearEndCar ? "business" : "end") : kind, at.length, at.trucks, paint);
  return {
    endLength: END_LENGTH, midLength: MID_LENGTH, W: BODY.W, Y: 1.25, S: BODY.S, C: 3.9, lean: 1, B: BODY.B, A: BODY.skirt, arc: 2, tiltSection: { wa: 1, wl: 1, roofPower: 1 },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(paint),
    windows: [WINDOW, [HIGH_SILL, WINDOW[1]]], windowW: 1.95, pitch: 2.3, windowFrameMat: "paneFrame", windowCornerR: 0.1,
    door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS[0], LEAF_GLASS[1]], doorW: END_DOOR[1] - END_DOOR[0], doorGlassW: LEAF_GLASS[2], doorGlassR: 0.1,
    layout: { end: LAYOUT.end, middle: LAYOUT.second }, rearEnd: { layout: LAYOUT.business },
    numberAt: [0.6, 0.83, 0.075],
    // the motor bogie under the cab, Jacobs bogies under the joints: the FLIRT family's (sbbFlirtCar.ts)
    jacobs: true, endBogies: [MOTOR_BOGIE - JOIN, 0], bogieCentres: 17.0, wheelR: 0.43, wheelbase: 2 * HALF, drawBogie: motorBogie, drawJacobsBogie: jointBogie, drawLoneAxle: loneAxle,
    endPantograph: true, trailingLowered: true, pantographAt: PANTOGRAPH_AT - JOIN,
    middleCarAt: (n, k) => (n >= 5 && k === 2 ? { layout: { end: LAYOUT.end, middle: LAYOUT.middle }, fittings: fittings("middle") } : (n >= 4 && k === n - 2) ? { layout: { end: LAYOUT.end, middle: LAYOUT.fourth }, fittings: fittings("fourth") } : undefined),
    fittings: fittings("second"),
    // the distant model's black over the band ahead of the sweep, its fairings and roof housings
    lodEndPatches: paint === "gold" ? [{ d: [1.6, 4.9], hw: BODY.W + 0.012, y: [2.7, STRIPE[2] + 0.02], mat: "black" }] : [],
    lodRoof: { d: [2.6, 23.9], hw: 0.95, y: [3.7, 4.1], mat: "roofB" },
    lodMiddleRoofBlocks: [{ d: [0.15, 18.75], hw: 0.95, y: [3.7, 4.1], mat: "roofB" }],
    cars: [5], minCars: 3,
    liveries: { gold: LEO_GOLD, orange: LEO_ORANGE },
    weight: { end: 52, middle: 33 }, power: 1000, maxspeed: 160,
  };
}

/** The liveries share one body; the series' fittings follow the livery chosen. */
const SERIES = { gold: leoSeries("gold"), orange: leoSeries("orange") };
const P = seriesParams(SERIES.gold);
const seriesOf = (v?: ParamValues) => (v?.livery === "orange" ? SERIES.orange : SERIES.gold);

export function leoExpress480(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), P, v); }
export function leoExpress480Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), P, v); }

export const LEO_EXPRESS_480_DESIGN = seriesDesign("proc-vehicle-leo-express-480", "LEO Express 480", SERIES.gold, P, leoExpress480, leoExpress480Lod, "leo-express-480", "uic");
