// The Renfe 440 (CAF, Macosa, MTM 1974 - 1985; body design Schindler Waggon), the three-car 3 kV electric
// unit M-R-Rc of Renfe's regional and suburban services as the unrebuilt 440 of the 1990s, drawn on the
// series kit (shinkansen.ts). Its front is two cab halves with the gangway door standing back between them
// in a channel that runs down to the coupler (es440Nose.ts); its skirt steps up over the bogies and drops
// round each door (es440Shape.ts); its motor car carries a pair of cowls along the roof with the resistor
// cases and two single-arm pantographs between them, the rear one raised, both knees inward as on units
// 080 - 253 (es440Car.ts). Two schemes, each as one photographed unit: Regionales (440-088 at Busdongo) and
// Cercanias (440-125). Photographs in assets/renfe-440/ (SOURCES.md). See docs/models/spain-trains.md.

import type { MeshBuilder, MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { drawBogie440, fittings440, type Marks440 } from "./es440Car.ts";
import { face440, type Front440 } from "./es440Nose.ts";
import { A, at, B, body440, C, DOOR, DOORS, END_LENGTH, HIGH, LEAN, M_CAB, M_WINDOWS, MID_BODY, MID_DOORS, MID_LENGTH, MID_WINDOWS, RC_CAB, RC_WINDOWS, S, TIP_TO_END, tipD, W, WIN, Y } from "./es440Shape.ts";

/** Cercanias' navy foot band's top, and the white belt over it that runs round the front. */
const FOOT = 1.5;
const BELT = 2.1;
/** Regionales' grey foot's top and the orange line over it; the front's orange comes down to the crease. */
const GREY = 1.25;
const LINE = 1.35;
const CREASE = 1.05;

/** The inclined edges of the Cercanias sweeps: d at the foot band's top and at the eaves (about 43 degrees). */
const lean = (dTop: number, y0 = FOOT, y1 = S): Pt[] => [[y0, tipD(dTop - 0.93 * (S - y0))], [y1, tipD(dTop - 0.93 * (S - y1))]];

const COMMON: Record<string, MaterialSpec> = {
  rubber: c("#2a2c2f", 0.6), screenRubber: c("#c4c8ca", 0.45), winFrame: c("#8b9195", 0.4), frameBar: c("#9aa0a3", 0.4), trim: c("#9ba0a3", 0.45), rail: c("#c9cdce", 0.35), seam: c("#3b3436", 0.6),
  lampPod: c("#a9aeb1", 0.35), lampWell: c("#33373a", 0.4), lampRed: { color: "#b3261e", metallic: 0, roughness: 0.2, lamp: { role: "tail" } },
  lampMarker: { color: "#4b1c1a", metallic: 0, roughness: 0.2, lamp: { role: "tail" } },
  recess: c("#1b1d1f", 0.9), plate: c("#34383b", 0.75), pad: c("#222426", 0.8), hose: c("#85898b", 0.6), couplerIron: c("#4a403a", 0.7), lever: c("#a8402f", 0.55),
  resistor: c("#4b5054", 0.65), resistorGrid: c("#24272a", 0.8), resistorFrame: c("#34383b", 0.75), vent: c("#7d8285", 0.6), steel: c("#46494c", 0.55),
  case: c("#2f3235", 0.8), lid: c("#3b3f42", 0.75), under: c("#25282a", 0.85),
  bogieFrame: c("#37383a", 0.8), axleBox: c("#2f3031", 0.8), coilSpring: c("#434343", 0.7), damper: c("#4c4d4d", 0.6), wheel: c("#48443f", 0.7), tread: c("#4a4540", 0.5),
};

/**
 * Cercanias (125M at the front, 252M + C along the sides): white over the navy foot band, the red roof and
 * front over the white belt; behind each cab the red end with the white and the navy sweeps leaning back,
 * the red inner ends of the cars behind a sweep's edge; the white doors.
 */
const CERCANIAS: ShinkansenLivery = {
  title: "Cercanias", number: "125M",
  palette: {
    ...COMMON, white: c("#f1f1ee", 0.45), red: c("#cf2029", 0.45), navy: c("#232c40", 0.55), roofP: c("#b92129", 0.6), cowl: c("#c6232b", 0.5), louvre: c("#8f1c22", 0.6), deckP: c("#8d3b34", 0.75),
    // the windows stand in dark rubber frames in this scheme (252M)
    winFrame: c("#33373a", 0.5), gutter: c("#8f1c22", 0.55), padHousing: c("#232c40", 0.55), lettering: c("#f4f4f2"),
  },
  bands: [[0, FOOT, "navy"], [FOOT, 9, "white"]],
  front: [[0, FOOT, "navy"], [FOOT, BELT, "white"], [BELT, 9, "red"]],
  doors: [[0, 9, "white"]],
  roof: "roofP", skirt: "navy",
  endSweeps: [
    // the red cab end over the belt, back to the white side's leaning edge
    { mat: "red", front: [[BELT, -9], [S, -9]], back: lean(7.2, BELT) },
    // the navy sweep, and the red behind it below the belt's top (the kit lays sweep i 3 + 1.5 i mm proud)
    { mat: "navy", front: lean(3.9), back: lean(5.3) },
    { mat: "red", front: lean(5.3, FOOT, BELT), back: lean(7.2, FOOT, BELT) },
    // the white sweep coming down into the belt, the red inner end, the belt carried round from the front
    { mat: "white", front: lean(2.7, BELT), back: lean(3.9, BELT) },
    { mat: "red", front: lean(26.0), back: [[FOOT, TIP_TO_END], [S, TIP_TO_END]] },
    { mat: "white", front: [[FOOT, -9], [BELT, -9]], back: lean(3.9, FOOT, BELT) },
  ],
  sideFields: {
    // the intermediate car's red ends, their edges leaning like the end cars' inner ends
    middle: [
      { mat: "red", pts: [[0, FOOT], [tipD(2.35), FOOT], [tipD(0.5), S], [0, S]] },
      { mat: "red", pts: [[MID_BODY - tipD(2.35), FOOT], [MID_BODY, FOOT], [MID_BODY, S], [MID_BODY - tipD(0.5), S]] },
    ],
  },
  lodSideFields: {
    end: [{ d: [0, tipD(6.2)], bands: [[0, FOOT, "navy"], [FOOT, 9, "red"]] }, { d: [tipD(25.0), TIP_TO_END], bands: [[0, FOOT, "navy"], [FOOT, 9, "red"]] }],
    middle: [{ d: [0, tipD(1.4)], bands: [[0, FOOT, "navy"], [FOOT, 9, "red"]] }, { d: [MID_BODY - tipD(1.4), MID_BODY], bands: [[0, FOOT, "navy"], [FOOT, 9, "red"]] }],
  },
};

/**
 * Regionales, the second scheme (440-088 at Busdongo in 2001; its edges measured on the 470's): white over
 * the grey foot and a thin orange line; the orange front, roof, doors and cab section, whose edge leans
 * forward: from behind the cab window at the eaves back to the first window's foot.
 */
const REGIONAL: ShinkansenLivery = {
  title: "Regionales", number: "088M",
  palette: {
    ...COMMON, white: c("#f1f1ee", 0.45), orange: c("#e8601f", 0.45), grey: c("#55595c", 0.6), roofP: c("#d8622c", 0.6), cowl: c("#e0622a", 0.5), louvre: c("#8a4426", 0.6), deckP: c("#b98a68", 0.8),
    gutter: c("#b34a1d", 0.55), padHousing: c("#e8601f", 0.45), lettering: c("#f4f4f2"),
  },
  bands: [[0, GREY, "grey"], [GREY, LINE, "orange"], [LINE, 9, "white"]],
  front: [[0, CREASE, "grey"], [CREASE, 9, "orange"]],
  doors: [[0, 9, "orange"]],
  roof: "roofP", skirt: "grey",
  endSweeps: [{ mat: "orange", front: [[LINE, -9], [S, -9]], back: [[LINE, tipD(3.65)], [S, tipD(1.4)]] }],
  lodSideFields: { end: [{ d: [0, tipD(2.5)], bands: [[0, GREY, "grey"], [GREY, 9, "orange"]] }] },
};

/** What each scheme paints on the front, and where its numbers and roundel stand. */
const FRONTS: Record<string, Front440> = { regional: { bands: REGIONAL.front! }, cercanias: { bands: CERCANIAS.front! } };
const FACES = { regional: face440(FRONTS.regional!), cercanias: face440(FRONTS.cercanias!) };
const MARKS: Record<string, Marks440> = {
  // the number over the right windscreen, the roof between the cowls in its sand-coloured paint
  regional: { number: "088", front: { lat: 0.48, y: 3.21 }, roundel: [2.25, 1.86], rings: false, deck: "deckP" },
  // over the left windscreen; the red open ring beside the doors
  cercanias: { number: "125", front: { lat: -1.26, y: 3.21 }, roundel: [3.12, 1.86], rings: true, deck: "deckP" },
};

const BASE: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean: LEAN, B, A, tiltSection: { wa: 1, wl: 0.985 }, reshape: body440, wholeSkirt: true,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACES.regional,
  windows: [WIN], windowW: 1.1, pitch: 1.6, windowCornerR: 0.08, windowFrameMat: "winFrame",
  // the double doors: each leaf (a span of the layout) with its tall window
  door: [DOOR[0], DOOR[1], WIN[0], 3.18], doorW: tipD(0.8), doorGlassW: 0.54, doorGlassR: 0.06, noDoorStep: true,
  layout: { end: { doors: DOORS, windows: M_WINDOWS }, middle: { doors: MID_DOORS, windows: MID_WINDOWS } },
  cabWindows: M_CAB,
  rearEnd: { layout: { doors: DOORS, windows: RC_WINDOWS }, cabWindows: RC_CAB },
  // the numbers are the fittings': M and C on the cab cars
  ownNumbers: true,
  // bogies 3.5 m behind the front corner and as far from the inner end; 930 mm wheels
  bogieCentres: 19.0, endBogies: [at(3.6), at(26.55 - 3.45)], midBogies: [tipD(3.45), MID_BODY - tipD(3.45)], wheelR: 0.465, wheelbase: 2.5, drawBogie: drawBogie440, bolster: HIGH,
  // the motor car leads with its rear pantograph raised (the front one is the fittings')
  endPantograph: "lead", pantographAt: at(21.2), pantographSeat: C - 0.03, pantographKneeForward: true, minCars: 2, cars: [3],
  // the resistor cases in the distant model
  lodRoof: { d: [tipD(8.4), tipD(18.5)], hw: 0.72, y: [C - 0.1, C + 0.36], mat: "resistor" },
  liveries: { regional: REGIONAL, cercanias: CERCANIAS },
  // 150.4 t for three cars, 110 t for M + Rc (empty); 4 x 290 kW on the motor car
  weight: { end: 55, middle: 40.4 }, power: 1160, maxspeed: 140,
};

const withMarks = (k: string): ShinkansenSeries => ({
  ...BASE, cabFace: k === "cercanias" ? FACES.cercanias : FACES.regional,
  fittings: (m, b, X, car) => fittings440(m, b, X, car, MARKS[k]!),
});
const SERIES: Record<string, ShinkansenSeries> = { regional: withMarks("regional"), cercanias: withMarks("cercanias") };
export const R440: ShinkansenSeries = SERIES.regional!;

export const R440_PARAMS = seriesParams(R440);

/** The series in the chosen livery: each scheme has its own front bands and marks. */
const seriesOf = (v?: ParamValues): ShinkansenSeries => SERIES[resolveParams(R440_PARAMS, v).livery!]!;

export function renfe440(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), R440_PARAMS, v); }
export function renfe440Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), R440_PARAMS, v); }

/**
 * The game's figures: the motor car (the default unit) 62 t with all four 290 kW motors, the
 * intermediate trailer 40.4 t and unpowered, the trains 110 t (M + Rc) and 150.4 t, 1,160 kW.
 */
export function r440Game(g: GameProperties): GameProperties {
  return {
    ...g, weight: 62, power: 1160,
    variants: g.variants?.map((v) => (v.params.unit === "middleCar" ? { ...v, weight: 40.4, power: 0 } : v.params.unit === "train" ? { ...v, weight: v.params.cars === "2" ? 110 : 150.4, power: 1160 } : v)),
  };
}
