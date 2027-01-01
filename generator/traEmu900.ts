// Taiwan Railway's EMU900 (Hyundai Rotem, 2020), the ten-car commuter set, on the series kit's cars
// (shinkansen.ts): the nose of traEmu900Nose.ts, the marks, roof, underfloor and bogies of
// traEmu900Car.ts, measured on the photographs of set EMU902 in assets/tra-emu900/SOURCES.md. A train
// keeps the set's own order from car 1, the second cab always car 10. See docs/models/tra-emu900.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { resolveParams } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { buildSeries, buildSeriesLod, seriesDesign, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, JOIN } from "./traEmu900Skin.ts";
import { COUPLER, drawEmu900Nose, REACH } from "./traEmu900Nose.ts";
import { BOGIE, carFittings, CARS, DOOR_Y, drawBogie, END_TRUCKS, LEAF_SHAPES, MID_TRUCKS, openings, pantographGear, WINDOW_ROWS, type CarNumber } from "./traEmu900Car.ts";

const { W, Y, S, C, lean, B, A } = BODY;
/** Published: 21,580 and 20,300 mm over the couplers. */
const END_LENGTH = 21.58, MID_LENGTH = 20.3;

const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.0, reach: REACH, roofFrom: C - 0.02, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C], panes: [],
  own: (m, e, xTip) => drawEmu900Nose(m, (d) => e * (xTip - d), "902"),
  lodGlass: { hw: 0.95, y: [1.4, 3.42] },
  lodBands: [[0, 1.447, "silver"], [1.447, 1.747, "green"], [1.747, 9, "silver"]],
  lod: { profile: [[B, 0.05], [1.5, 0], [2.1, 0.17], [2.6, 0.38], [3.1, 0.78], [3.38, 1.12], [C, JOIN]], corner: [[B, 0.8], [2.6, 0.75], [3.1, 0.6], [C, 0.3]], cornerDepth: [[B, 1.7], [2.6, 1.35], [3.1, 0.95], [C, 0.3]], rows: [B, 1.5, 2.1, 2.6, 3.1, 3.38, C] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PAINTS: Record<string, MaterialSpec> = {
  silver: c("#c1c3c5", 0.35), green: c("#63c62f", 0.4), roofWhite: c("#dfe1e2", 0.45), roofEdge: c("#6d7072", 0.6),
  glass: pane("#25282a"), cabGlass: pane("#1c1f21"), screenGlass: pane("#4a5257"),
  gasket: c("#131415", 0.4), mask: c("#17191a", 0.25), bonnet: c("#1d1f21", 0.25), panel: c("#141516", 0.25), joint: c("#060707", 0.6), jointPale: c("#eceeee", 0.5),
  seamDark: c("#4f5254", 0.6), seamPale: c("#dcdedf", 0.4), rain: c("#e4e6e6", 0.35), doorFrame: c("#9da0a1", 0.35), sill: c("#d8cf9f", 0.45), plate: c("#a4a8aa", 0.45), endSteel: c("#a6aaab", 0.45),
  display: c("#1e2326", 0.25), displayGreen: { color: "#35d97c", roughness: 0.4 }, ink: c("#2b2d2f", 0.45), numberInk: c("#e8eaea", 0.4), white: c("#f1f2f2", 0.4), signGrey: c("#5f6466", 0.45), signBlue: c("#2a62b4", 0.4), warning: c("#e2b71e", 0.45), letterGrey: c("#8d9194", 0.4),
  lampWell: c("#2f3437", 0.3), lampLens: c("#6a7277", 0.2), lampRing: c("#7d8589", 0.3), lampBowl: c("#c9ced0", 0.25),
  lampHead: { color: "#f7f6ee", roughness: 0.2, lamp: { role: "head" } }, stripWhite: { color: "#f6f8f8", roughness: 0.25, lamp: { role: "head" } }, stripTail: { color: "#f4f5f5", roughness: 0.25, lamp: { role: "tail" } },
  wiper: c("#0e0f10", 0.6), handrail: c("#b7bbbc", 0.35),
  cooler: c("#aeb2b3", 0.5), coolerPanel: c("#c6c9ca", 0.5), coolerFrame: c("#8b8f91", 0.5), slot: c("#26282a", 0.7), aerial: c("#c9ccca", 0.6),
  insulatorGrey: c("#8f9a97", 0.45), insulatorRed: c("#93413f", 0.45), insulatorDark: c("#6e2a33", 0.45), cableRed: c("#a8353a", 0.5), pantograph: c("#84898b", 0.45),
  under: c("#25282a", 0.85), caseDark: c("#2f3436", 0.8), caseBlue: c("#5d686c", 0.65), caseLight: c("#78848a", 0.6), pipe: c("#a9afb1", 0.45),
  bogieFrame: c("#525b5e", 0.75), bogieLight: c("#66726f", 0.7), damper: c("#7b8789", 0.55), rubberSpring: c("#1a1b1d", 0.9), tread: c("#5b5b59", 0.55), wheelPlate: c("#454747", 0.75),
  recess: c("#1b1d1e", 0.8), recessPale: c("#6f7476", 0.7), beam: c("#34383a", 0.75), plough: c("#59676a", 0.6), couplerGrey: c("#8a979c", 0.55), couplerDark: c("#474f52", 0.65), hose: c("#121314", 0.8), cockRed: c("#c43a34", 0.5),
};
/** The bare sill along the hem, the green stripe. */
const BANDS: ReadonlyArray<readonly [number, number, string]> = [[0, 1.042, "doorFrame"], [1.042, 1.447, "silver"], [1.447, 1.747, "green"], [1.747, 9, "silver"]];
/** The doors' leaves folded where the side folds at the belly. */
const LEAF: ReadonlyArray<readonly [number, number, string]> = [[0, Y, "silver"], [Y, 1.447, "silver"], [1.447, 1.747, "green"], [1.747, 9, "silver"]];
const LIVERY: ShinkansenLivery = { title: "Green stripe", number: "", palette: PAINTS, bands: BANDS, roof: "roofWhite", skirt: "silver", doors: LEAF, leafShapes: LEAF_SHAPES, lodSides: [[0, 1.447, "silver"], [1.447, 1.747, "green"], [1.747, 9, "silver"]] };

function layoutOf(car: CarNumber): SeriesLayout {
  const o = openings(car);
  return { doors: o.doors, windows: o.rows[0], rows: o.rows };
}
const END_LAYOUT = layoutOf(1);

/** The intermediate cars an n-car train keeps of the set, in the set's order. */
const MIDDLES: ReadonlyArray<readonly CarNumber[]> = [[], [], [], [3], [2, 3], [2, 3, 4], [2, 3, 4, 5], [2, 3, 4, 5, 6], [2, 3, 4, 5, 6, 7]];
const middlesOf = (n: number): readonly CarNumber[] => MIDDLES[n] ?? [];
/** An intermediate car's own fields: its windows, fittings and pantograph (its knee over the car's end wall). */
function middle(car: CarNumber): Partial<ShinkansenSeries> {
  const d = CARS[car].pantograph;
  return {
    layout: { end: END_LAYOUT, middle: layoutOf(car) },
    fittings: (m, _b, X) => carFittings(m, X, car),
    ...(d !== undefined ? { pantographAt: d, pantographKneeForward: d > 10 } : {}),
  };
}
const FAR_MACHINES = [{ d: [3.5, 6.5], hw: 0.95, y: [3.45, 3.98], mat: "cooler" }, { d: [13.6, 16.55], hw: 0.95, y: [3.45, 3.98], mat: "cooler" }] as const;

const seriesOf = (lone: CarNumber, wired: boolean): ShinkansenSeries => ({
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE, ownCabCoupler: true, couplerY: COUPLER,
  windows: WINDOW_ROWS, windowW: 1.24, pitch: 1.4, windowCornerR: 0.2, windowFrameMat: "gasket",
  // three double doors a side, each leaf sliding from the other
  door: DOOR_Y, doorW: 0.63, doorGlassW: 0.43, doorGlassR: 0.1, noDoorStep: true,
  bogieCentres: 14.3, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  endBogies: [END_TRUCKS[0] - JOIN, END_TRUCKS[1] - JOIN], midBogies: MID_TRUCKS,
  // the cabs alone would carry no pantograph
  minCars: 3, cars: [4, 8],
  // a long train's distant model gives its triangles to the windows and the stripe, not to the air conditioners
  middleCarAt: (n, k) => ({ ...middle(middlesOf(n)[k - 1]!), ...(n > 5 ? { lodMiddleRoofBlocks: [] } : {}) }),
  pantographCars: (n) => middlesOf(n).map((k, i) => (CARS[k].pantograph !== undefined ? i + 1 : 0)).filter((k) => k > 0),
  pantographSeat: C - 0.02, pantographFittings: pantographGear,
  traction: wired ? "electric" : "none",
  ownNumbers: true, liveries: { green: LIVERY },
  weight: { end: 38.17, middle: 38.88 }, power: 400, maxspeed: 130,
  lodRoof: { d: [4.7, 7.6], hw: 0.95, y: [3.45, 3.98], mat: "cooler" }, lodMiddleRoofBlocks: FAR_MACHINES,
  // the skirt under the nose
  lodEndPatches: [{ d: [0.35, 1.7], hw: 1.1, y: [0.56, B], mat: "silver" }],
  ...middle(lone),
  // the end cars' own fittings and the intermediate cars' share one field
  fittings: (m, _b, X, o) => carFittings(m, X, o.end ? (o.rearEndCar ? 10 : 1) : lone),
  rearEnd: { layout: END_LAYOUT },
});
/** The train (and the end car and the lone pantograph car), and a lone motor car. */
export const EMU900: ShinkansenSeries = seriesOf(3, true);
const MOTOR_ALONE: ShinkansenSeries = seriesOf(2, false);
/** A long train's distant model keeps the green stripe: it gives up the roof's paler shade, the air conditioners and the skirts under the noses. */
const LONG_LOD: ShinkansenSeries = { ...EMU900, lodRoof: false, lodEndPatches: [], liveries: { green: { ...LIVERY, roof: "silver" } } };

const SERIES_PARAMS: ParamSpec[] = [enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", train: "Full train" })];
export const EMU900_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", pantographCar: "Pantograph car", train: "Full train" }),
  { ...enumParam("cars", "Cars", { "3": "3 cars", "4": "4 cars", "5": "5 cars", "6": "6 cars", "7": "7 cars", "8": "8 cars" }), default: "4", when: { name: "unit", values: ["train"] } },
];
/** The kit's own series and values of a design's values: a lone motor car carries no pantograph. */
function resolved(v?: ParamValues): { s: ShinkansenSeries; p: ParamSpec[]; v: ParamValues } {
  const q = resolveParams(EMU900_PARAMS, v);
  if (q.unit === "middleCar") return { s: MOTOR_ALONE, p: SERIES_PARAMS, v: { unit: "middleCar" } };
  if (q.unit === "pantographCar") return { s: EMU900, p: SERIES_PARAMS, v: { unit: "middleCar" } };
  if (q.unit === "train") return { s: EMU900, p: EMU900_PARAMS, v: { unit: "train", cars: String(q.cars) } };
  return { s: EMU900, p: SERIES_PARAMS, v: { unit: "endCar" } };
}
export function traEmu900(v?: ParamValues): MeshBuilder { const r = resolved(v); return buildSeries(r.s, r.p, r.v); }
export function traEmu900Lod(v?: ParamValues): MeshBuilder { const r = resolved(v); return buildSeriesLod(r.v.unit === "train" && Number(r.v.cars) > 5 ? LONG_LOD : r.s, r.p, r.v); }

/** Published weights by car (t); the set's 4,000 kW shared by its ten cars, as its motor cars never run alone. */
const WEIGHT: Record<CarNumber, number> = { 1: 38.17, 2: 37.85, 3: 38.25, 4: 38.88, 5: 36.52, 6: 35.78, 7: 38.88, 10: 38.17 };
const CAR_POWER = 400;
function gameOf(): GameProperties {
  const trains = [3, 4, 5, 6, 7, 8].map((n) => ({
    params: (n === 4 ? { unit: "train" } : { unit: "train", cars: String(n) }) as ParamValues,
    weight: Math.round(100 * middlesOf(n).reduce((t, k) => t + WEIGHT[k], WEIGHT[1] + WEIGHT[10])) / 100, power: CAR_POWER * n,
  }));
  // 2.52 km/h/s up to 50 km/h
  return { weight: WEIGHT[1], power: CAR_POWER, maxspeed: 130, accel: null, variants: [{ params: { unit: "middleCar" }, weight: WEIGHT[2] }, { params: { unit: "pantographCar" }, weight: WEIGHT[3] }, ...trains] };
}

export const TRA_EMU900: ProceduralDesign[] = [
  { ...seriesDesign("proc-vehicle-tra-emu900", "TRA EMU900", EMU900, EMU900_PARAMS, traEmu900, traEmu900Lod, "tra-emu900", "uic"), game: gameOf() },
];
