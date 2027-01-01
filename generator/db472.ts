// DB class 472 / 473 (LHB, MBB, WMD, Siemens; 1974 - 1976 and 1982 - 1984): the three-car electric unit of the
// Hamburg S-Bahn, fed at 1,200 V DC from a side-contact conductor rail, so no pantograph. Drawn on the series
// kit (shinkansen.ts) with a cab face, doors, fittings and bogies of its own (db472Nose.ts, db472Car.ts). The
// formation is end car 472 0xx - middle car 473 0xx - end car 472 5xx, every car motored (Bo'Bo' + Bo'Bo' +
// Bo'Bo'); the end cars have four double doors a side, the shorter middle car three. No gangways.
//
// One design `proc-vehicle-db-472`: the end car (the default), the middle car, or the whole unit (2 .. 3 cars);
// two liveries, each after one photographed unit:
// - `original`: the restored 472 062 at Dammtor: beige to the foot, the ocean blue face panel, the blue window
//   band beginning behind the cab door, a thin blue line along the gutter, the middle car's orange first-class
//   stripe over its windows, a dark grey roof.
// - `red`: 472 028 / 528 at Hauptbahnhof: traffic red, the light grey face panel, light grey doors, a white
//   band over the grey foot, a white line along the gutter.
//
// Published figures (assets/db-472/SOURCES.md): 65.82 m over the couplers for the unit, the middle car 19.04 m
// (so 23.39 m an end car), 3,020 mm wide, 3,800 mm high, bogie centres 16.19 m and wheelbase 2.5 m (end car),
// wheels 850 mm, 12 x 125 kW = 1,500 kW, 100 km/h, 114.4 t empty, 196 seats (65 + 66 + 65).
// See docs/models/db-472.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { DB472_BODY, db472Face, DB472_ROOF, JOIN, ROOF_EDGE, WHITE } from "./db472Nose.ts";
import { BAND_FROM, carFittings, db472Bogie, DB472_END_DOORS, DB472_MID_DOORS, DB472_WINDOWS, doorOf, DOOR_Y, END_BOGIES, END_WINDOWS, LEAF, LEAF_GLASS, MID_BOGIES, MID_WINDOWS } from "./db472Car.ts";

export { DB472_END_DOORS, DB472_MID_DOORS, DB472_WINDOWS };

/** Lengths over the couplers: 65.82 m for the unit, 19.04 m the middle car. */
export const DB472_MID_LENGTH = 19.04;
export const DB472_END_LENGTH = (65.82 - DB472_MID_LENGTH) / 2;
export const DB472_W = DB472_BODY.W;

const { B, A, Y, S, C, W } = DB472_BODY;
/** The ocean blue window band, and the thin line along the gutter (white on the red cars, blue on the beige ones). */
const BAND: Pt = [1.9, 3.03];
const GUTTER: Pt = [3.2, S];

type Band = readonly [number, number, string];

const glass = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.12, glass: true });
const common: Record<string, MaterialSpec> = {
  glass: glass("#2c343a"), cabGlass: glass("#323b40"),
  lampHead: { color: "#fbf3d8", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#6e2a25", roughness: 0.3, lamp: { role: "tail" } },
  chrome: c("#d3d6d7", 0.3), frameAl: c("#c3c9cc", 0.35), rubberB: c("#17191b", 0.55), dbWhite: c("#f4f3ee", 0.4), dbRed: c("#c4161f", 0.4), sGreen: c("#138a45", 0.45), ink: c("#2b2c2d", 0.5),
  lining: c("#2a2725", 0.85), steelC: c("#8d9295", 0.5), steelD: c("#595d60", 0.6), hose: c("#1b1c1e", 0.8), grille: c("#2f3234", 0.7), lampRim: c("#aeb4b7", 0.3), roofLid: c("#b9bfc2", 0.6),
  vent: c("#50575d", 0.65), casing: c("#5b5147", 0.8), casingLid: c("#665c51", 0.75), endDark: c("#4a4742", 0.75),
  under: c("#232527", 0.85), box: c("#36383a", 0.8), boxLid: c("#877c6b", 0.7), axleBox: c("#756a5a", 0.75), bogieF: c("#4a443c", 0.8), rubberS: c("#1b1c1e", 0.9), damperG: c("#5d5850", 0.6), tread: c("#6f6a64", 0.5), wheelDisc: c("#57504a", 0.65), shoeRed: c("#b8202a", 0.5),
};

const BEIGE = "#ddd1b2";
const ORIGINAL_BANDS: readonly Band[] = [[0, BAND[0], "body"], [BAND[0], BAND[1], "panel"], [BAND[1], GUTTER[0], "body"], [GUTTER[0], GUTTER[1], "line"], [GUTTER[1], 9, "body"]];
const ORIGINAL_MIDDLE: readonly Band[] = [[0, BAND[0], "body"], [BAND[0], BAND[1], "panel"], [BAND[1], GUTTER[0], "orange"], [GUTTER[0], 9, "line"]];
const ORIGINAL: ShinkansenLivery = {
  title: "Original", number: "472 062-9",
  palette: {
    ...common, body: c(BEIGE, 0.4), panel: c("#103f6d", 0.35), line: c("#103f6d", 0.4), panelLine: c("#eeeadb", 0.4), orange: c("#ec7a1d", 0.4), roofG: c("#697075", 0.65),
    hornMesh: c("#8f8770", 0.7), endPaint: c("#cabfa2", 0.5), grilleRim: c("#c9bd97", 0.5), speakerRim: c("#0b2f54", 0.5), blind: glass("#dfe3dc"), blindRim: c("#c9ced0", 0.35), doorRim: c("#b9c0c4", 0.35), seam: c("#6e664f", 0.6), board: c("#70777b", 0.6),
  },
  bands: ORIGINAL_BANDS, roof: "roofG", skirt: "body",
  // the round flank over the gutter in the body's paint; the cab ahead of the window band all beige
  bodyStrips: (end, L) => [
    { d: [0, L], y: [S, ROOF_EDGE], mat: "body" },
    ...(end ? [{ d: [0, BAND_FROM - JOIN] as Pt, y: BAND, mat: "body" }] : [{ d: [0, L] as Pt, y: [BAND[1], GUTTER[0]] as Pt, mat: "orange" }]),
  ],
  lodSides: [[0, BAND[0], "body"], [BAND[0], BAND[1], "panel"], [BAND[1], 9, "body"]],
  lodSideFields: { end: [{ d: [0, BAND_FROM], bands: [[0, 9, "body"]] }] },
};

const RED_BANDS: readonly Band[] = [[0, WHITE[0], "skirtG"], [WHITE[0], WHITE[1], "stripe"], [WHITE[1], GUTTER[0], "body"], [GUTTER[0], GUTTER[1], "stripe"], [GUTTER[1], 9, "body"]];
const RED: ShinkansenLivery = {
  title: "Traffic red", number: "472 528-9",
  palette: {
    ...common, body: c("#dc1f17", 0.4), panel: c("#dcdeda", 0.4), stripe: c("#dfe0db", 0.4), line: c("#8d9295", 0.5), skirtG: c("#62696d", 0.6), roofG: c("#9aa1a6", 0.6), doorG: c("#cfd2cf", 0.4),
    hornMesh: c("#97130e", 0.7), endPaint: c("#c01c15", 0.5), ventPad: c("#dd8f84", 0.5), ventRib: c("#c65248", 0.5), grilleRim: c("#c92a20", 0.5), speakerRim: c("#82888b", 0.35), display: glass("#1a1c1a"), ledText: c("#c9dc2e", 0.4), doorRim: c("#22262a", 0.5), seam: c("#8c120d", 0.6), board: c("#a9a69d", 0.65), louvre: c("#701411", 0.7), louvreRib: c("#a01a15", 0.6),
  },
  bands: RED_BANDS, roof: "roofG", skirt: "skirtG",
  bodyStrips: (_end, L) => [{ d: [0, L], y: [S, ROOF_EDGE], mat: "body" }],
};

const layoutOf = (doors: readonly number[], windows: readonly Pt[], d0: number): SeriesLayout => ({
  doors: doors.flatMap((d): Array<[number, number, number]> => [[d - LEAF - d0, d - d0, -1], [d - d0, d + LEAF - d0, 1]]),
  windows: windows.map(([a, b]): [number, number] => [a - d0, b - d0]),
});

/** The running numbers by place: the leading end car (also the lone one), the middle car, the rear end car. */
const NUMBERS = { original: ["472 062-9", "473 062-8", "472 562-8"], red: ["472 528-9", "473 028-9", "472 028-0"] } as const;

const seriesOf = (red: boolean): ShinkansenSeries => {
  const layout = { end: layoutOf(DB472_END_DOORS, END_WINDOWS, JOIN), middle: layoutOf(DB472_MID_DOORS, MID_WINDOWS, 0) };
  const numbers = red ? NUMBERS.red : NUMBERS.original;
  return {
    endLength: DB472_END_LENGTH, midLength: DB472_MID_LENGTH,
    W, Y, S, C, lean: 1, B, A, tiltSection: { wa: 1, wl: 1, roof: DB472_ROOF }, wholeSkirt: true, bodyStep: 6,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: db472Face(red), ownCabCoupler: true,
    windows: [DB472_WINDOWS], windowW: 1.15, pitch: 1.47, windowCornerR: 0.07, windowFrameMat: "frameAl",
    door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS.y[0], LEAF_GLASS.y[1]], doorW: 2 * LEAF, doorGlassW: LEAF_GLASS.w, noDoorStep: true,
    drawDoor: doorOf((end) => (red ? [[0, 9, "doorG"]] : end ? ORIGINAL_BANDS : ORIGINAL_MIDDLE)),
    // the rear end car has the leading one's layout, and its own number
    layout, rearEnd: { layout: layout.end }, ownNumbers: true,
    // Bo'Bo' under every car, 850 mm wheels; the end car's bogies 16.19 m apart
    bogieCentres: 16.19, wheelR: 0.425, wheelbase: 2.5, endBogies: [END_BOGIES[0] - JOIN, END_BOGIES[1] - JOIN], midBogies: MID_BOGIES, drawBogie: db472Bogie,
    // fed from the conductor rail: no pantograph; no gangways between the cars
    metro: true, noGangways: true,
    fittings: (m, _b, X, car) => { const d0 = car.end ? JOIN : 0; carFittings(m, (d) => X(d - d0), car.end, red, !car.end ? numbers[1] : car.rearEndCar ? numbers[2] : numbers[0], BAND); },
    cars: [3],
    liveries: { original: ORIGINAL, red: RED },
    // 114.4 t empty for the unit (39 t an end car, 36.4 t the middle car); every car 500 kW
    weight: { end: 39, middle: 36.4 }, power: 500, maxspeed: 100,
  };
};

export const DB472: ShinkansenSeries = seriesOf(false);
const RED_SERIES: ShinkansenSeries = seriesOf(true);
const P = seriesParams(DB472);
const isRed = (v?: ParamValues): boolean => (v?.livery ?? "original") === "red";
/** The distant model's section: the shoulder where the grey roof begins, so the flank keeps the body's paint; its nose ends below the crown. */
const far = (s: ShinkansenSeries): ShinkansenSeries => ({ ...s, cabFace: { ...s.cabFace!, roofFrom: C - 0.005 }, S: 3.52, tiltSection: { wa: 1, wl: 1, roof: [[1.0, 3.62], [0.7, 3.72]] } });
const FAR = far(DB472), FAR_RED = far(RED_SERIES);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function db472(v?: ParamValues): MeshBuilder { return buildSeries(isRed(v) ? RED_SERIES : DB472, P, v); }
export function db472Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(isRed(v) ? FAR_RED : FAR, P, v); }

export const DB472_DESIGNS: ProceduralDesign[] = [seriesDesign("proc-vehicle-db-472", "DB 472/473", DB472, P, db472, db472Lod, "db-472", "uic")];
