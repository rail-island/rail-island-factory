// Taiwan Railway's TEMU2000 "Puyuma" (Nippon Sharyo, 2013), the tilting express unit, on the series
// kit's cars (shinkansen.ts): the nose of traTemu2000Nose.ts, the paint, roof, underfloor and bogies
// of traTemu2000Car.ts, measured on the photographs in assets/tra-temu2000/SOURCES.md. An eight-car
// train is two coupled halves, TED - TEMA - TEP - TEMB and the same turned round; the cars wear the
// numbers of units 37 and 38, photographed car by car. See docs/models/tra-temu2000.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { resolveParams } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { buildSeries, buildSeriesLod, seriesDesign, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, JOIN } from "./traTemu2000Skin.ts";
import { drawPuyumaNose } from "./traTemu2000Nose.ts";
import { BOGIE, bogieBrackets, carFittings, CARS, DOOR_Y, drawBogie, LAVATORY, leafScript, MOTOR_SMALL, pantographGear, scriptOf, SMALL, STRIPES, TEP_SMALL, WINDOW_ROWS, type PuyumaCar } from "./traTemu2000Car.ts";

const { W, Y, S, C, lean, B, A } = BODY;
/** The coupling plane ahead of the tip; the coupling gap the kit leaves behind a body. */
const REACH = 0.07, GAP = 0.25;
/** Published: 22,095 and 20,700 mm over the couplers. */
const END_LENGTH = 22.095, MID_LENGTH = 20.7;
const MID_BODY = MID_LENGTH - 2 * GAP;

const faceOf = (number: string): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.0, reach: REACH, roofFrom: C - 0.02, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C], panes: [],
  own: (m, e, xTip) => drawPuyumaNose(m, (d) => e * (xTip - d), number, (s) => scriptOf(s).nose),
  lodGlass: { hw: 1.12, y: [2.6, 3.2] },
  lodBands: [[0, 0.7, "coverGrey"], [0.7, 9, "red"]],
  lodPaint: [{ lat: [-1.3, -0.62], y: [B, 1.7], mat: "white" }, { lat: [0.62, 1.3], y: [B, 1.7], mat: "white" }],
  lod: { profile: [[B, 0], [1.29, 0.075], [1.776, 0.43], [2.55, 1.11], [3.2, 2.0], [C, JOIN]], corner: [[B, 0.8], [1.776, 0.55], [2.55, 0.25], [C, 0.2]], cornerDepth: [[B, 1.8], [1.776, 1.35], [2.55, 0.7], [C, 0.2]], rows: [B, 1.29, 1.776, 2.55, 3.2, C] },
});

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PAINTS: Record<string, MaterialSpec> = {
  white: c("#f3f4f4", 0.3), red: c("#dc1d35", 0.32), script: c("#b3142a", 0.35), scriptDark: c("#6d1a26", 0.3), coverGrey: c("#c9cccd", 0.35), glass: pane("#22272c"), cabGlass: pane("#1f2428"), screenGlass: pane("#46545c"), lampGlass: pane("#4d555b"), signGlass: pane("#262b30"),
  gasket: c("#17191c", 0.45), seam: c("#26282b", 0.6), seamPale: c("#b9bdc0", 0.5), slot: c("#15171a", 0.7), recessGrey: c("#a9aeb1", 0.5), wire: c("#20242a", 0.5), numberWhite: c("#f4f6f6", 0.4), signAmber: c("#f2a13a", 0.4),
  lampRim: c("#2a2d31", 0.4), lampRing: c("#7b8389", 0.25), lampHead: { color: "#f7f6ee", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#d2262b", roughness: 0.3, lamp: { role: "tail" } },
  wiper: c("#101113", 0.6), rail: c("#c6cacc", 0.35), handle: c("#8b9195", 0.35), display: c("#23272b", 0.25), gold: c("#d8a23c", 0.4), redSill: c("#a8142a", 0.4),
  emblemBlue: c("#1d3a78", 0.4), ink: c("#26386a", 0.4), noticeRed: c("#c4202c", 0.4), signBlue: c("#1d4aa0", 0.4),
  coolerDome: c("#b9b6ac", 0.35), coolerLid: c("#aeb1b0", 0.4), coolerCase: c("#b7b4a8", 0.5), coolerFrame: c("#8d8d85", 0.5), coolerPanel: c("#3a4048", 0.35), ventWhite: c("#dfe2e3", 0.4), footWhite: c("#e6e8e8", 0.45),
  insulatorBrown: c("#2b1a18", 0.4), insulatorGrey: c("#cfd3d4", 0.45), terminal: c("#b8b6a6", 0.35), brass: c("#c9a445", 0.4), copper: c("#c0764c", 0.45), cableGrey: c("#d3d6d7", 0.5), pantograph: c("#8f979c", 0.4),
  under: c("#2b2e32", 0.85), caseDark: c("#3b3f45", 0.75), caseGrey: c("#747b80", 0.6), caseLid: c("#858c91", 0.55), casePale: c("#a6aaab", 0.55), warning: c("#d9b12f", 0.5), jackYellow: c("#d39a22", 0.55),
  bogieFrame: c("#676d71", 0.65), bogieLight: c("#7c8387", 0.6), damper: c("#969ca0", 0.4), rubberSpring: c("#1a1b1d", 0.9), tread: c("#4a4745", 0.6), wheelPlate: c("#5b5f62", 0.65),
};
/** The stripes over the doors' leaves; the rest of the livery is the cars' own paint. */
const LEAF: ReadonlyArray<readonly [number, number, string]> = [[0, STRIPES[1]![0], "white"], [STRIPES[1]![0], STRIPES[1]![1], "red"], [STRIPES[1]![1], STRIPES[0]![0], "white"], [STRIPES[0]![0], STRIPES[0]![1], "red"], [STRIPES[0]![1], Y, "white"], [Y, 9, "white"]];
const LIVERY: ShinkansenLivery = {
  title: "Puyuma", number: "", palette: PAINTS, bands: [[0, 9, "white"]], roof: "white", skirt: "white", doors: LEAF,
  endCarLeafShapes: leafScript(),
  // the distant model's stripes, on the end car behind the script
  lodSides: [[0, 1.19, "white"], [1.19, 1.66, "red"], [1.66, 9, "white"]],
  lodSideFields: { end: [{ d: [0, 5.1], bands: [[0, 9, "white"]] }] },
};

type Span = [number, number];
type Door = [number, number, -1 | 1];
/** A car's doors and window rows on its body, turned end for end when it faces the rear cab. */
function layoutOf(car: PuyumaCar, turned: boolean): SeriesLayout {
  const k = CARS[car], from = car === "ted" ? JOIN : 0;
  const at = (w: readonly [number, number]): Span => (turned ? [MID_BODY - w[1], MID_BODY - w[0]] : [w[0] - from, w[1] - from]);
  const row = (ws: ReadonlyArray<readonly [number, number]>): Span[] => { const out = ws.map(at); return turned ? out.reverse() : out; };
  const motor = car === "tema" || car === "temb";
  const doors = k.doors.map((d, i): Door => { const [a, b] = at(d), slide = i === 0 ? 1 : -1; return [a, b, (turned ? -slide : slide) as -1 | 1]; });
  // the car's own right side is its left when it is turned
  const right = turned ? -1 : 1;
  return {
    doors: turned ? doors.reverse() : doors, windows: row(k.right),
    rows: [row(k.right), row(k.left), car === "ted" ? row([LAVATORY]) : [], car === "ted" ? row([SMALL]) : [], motor ? row([MOTOR_SMALL]) : car === "tep" ? row([TEP_SMALL[0]!]) : [], car === "tep" ? row([TEP_SMALL[1]!]) : []],
    rowSides: [right, -right, 0, right, motor ? 0 : right, -right],
  };
}

/** One intermediate car as the series' fields: its layout, fittings and pantograph, turned or not. */
function middle(car: PuyumaCar, number: string, turned: boolean): Partial<ShinkansenSeries> {
  const draw = (m: MeshBuilder, X: (d: number) => number, length: number): void => {
    carFittings(m, X, car, number, length);
    bogieBrackets(m, X, CARS[car].trucks);
  };
  const at = PANTOGRAPH_D;
  return {
    layout: { end: layoutOf("ted", false), middle: layoutOf(car, turned) },
    midBogies: turned ? [MID_BODY - CARS[car].trucks[1], MID_BODY - CARS[car].trucks[0]] : CARS[car].trucks,
    fittings: (m, _b, X, o) => { if (turned) m.turned((X(0) + X(o.length)) / 2, () => draw(m, X, o.length)); else draw(m, X, o.length); },
    pantographAt: turned ? MID_BODY - at : at, pantographKneeForward: turned,
  };
}
/** The pantograph's centre on the TEP, behind the end wall toward its own cab. */
const PANTOGRAPH_D = 3.12;

/** The intermediate cars of an n-car train, front first: [car, number, turned]. The real train has eight; the shorter ones keep a pantograph car. */
type Slot = readonly [PuyumaCar, string, boolean];
const A37: Slot = ["tema", "40TEMA2073", false], P37: Slot = ["tep", "45TEP2037", false], B37: Slot = ["temb", "40TEMB2074", false];
const A38: Slot = ["tema", "40TEMA2075", true], P38: Slot = ["tep", "45TEP2038", true], B38: Slot = ["temb", "40TEMB2076", true];
const MIDDLES: Record<string, readonly Slot[]> = {
  "3": [P37], "4": [A37, P37], "5": [A37, P37, B37], "6": [A37, P37, B37, A38], "7": [A37, P37, B37, P38, A38], "8": [A37, P37, B37, B38, P38, A38],
};
const slotsOf = (n: number): readonly Slot[] => MIDDLES[String(n)] ?? [];

const POWER = 880;
/** The series with the lone intermediate car it draws: the pantograph car, or a motor car without a pantograph. */
const seriesIn = (lone: "tep" | "tema"): ShinkansenSeries => ({
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower, foldLower: true },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf("TED2037"), ownCabCoupler: true,
  windows: WINDOW_ROWS, windowW: 0.75, pitch: 1.13, windowCornerR: 0.1, windowFrameMat: "gasket",
  door: DOOR_Y, doorW: 0.86, doorGlassW: 0.44, doorGlassR: 0.12, noDoorStep: true,
  bogieCentres: 14.35, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  endBogies: [CARS.ted.trucks[0] - JOIN, CARS.ted.trucks[1] - JOIN],
  // a long train's distant model gives its triangles to the windows, not to the air conditioners
  middleCarAt: (n, k) => { const s = slotsOf(n)[k - 1]!; return { ...middle(s[0], s[1], s[2]), ...(n > 6 ? { lodMiddleRoofBlocks: [] } : {}) }; },
  pantographCars: (n) => slotsOf(n).map((s, i) => (s[0] === "tep" ? i + 1 : 0)).filter((k) => k > 0),
  pantographSeat: C - 0.02, pantographFittings: pantographGear,
  ownNumbers: true, liveries: { puyuma: LIVERY },
  // published weights, power (four 220 kW motors a motor car; 3,520 kW a train) and service speed
  weight: { end: 38.9, middle: 39.09 }, power: 0, maxspeed: 130, cars: [4, 8], minCars: 3,
  traction: lone === "tep" ? "electric" : "none",
  lodMiddleRoofBlocks: [{ d: [1.6, 5.8], hw: 0.9, y: [3.6, 4.02], mat: "coolerLid" }, { d: [14.4, 18.6], hw: 0.9, y: [3.6, 4.02], mat: "coolerLid" }],
  lodRoof: { d: [7.1, 11.3], hw: 0.9, y: [3.6, 4.02], mat: "coolerLid" },
  // the skirt under the coupler cover, its lip behind the tip
  lodEndPatches: [{ d: [0.45, 1.9], hw: 1.1, y: [0.28, B], mat: "white" }],
  ...middle(lone, lone === "tep" ? P37[1] : A37[1], false),
  // the end car's own fittings and the intermediate cars' share one field
  fittings: (m, b, X, o) => {
    if (!o.end) { middle(lone, lone === "tep" ? P37[1] : A37[1], false).fittings!(m, b, X, o); return; }
    carFittings(m, X, "ted", o.rearEndCar ? "40TED2038" : "40TED2037", o.length);
    bogieBrackets(m, X, o.trucks);
  },
  rearEnd: { layout: layoutOf("ted", false) },
});
/** The train (and the end car), a lone motor car and a lone pantograph car. */
export const TEMU2000: ShinkansenSeries = seriesIn("tep");
const MOTOR_ALONE = seriesIn("tema");
/** A long train's distant model keeps its windscreens and gives up the end cars' air conditioners too. */
const LONG_LOD: ShinkansenSeries = { ...TEMU2000, lodRoof: false };

const SERIES_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", train: "Full train" }),
];
export const TEMU2000_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", pantographCar: "Pantograph car", train: "Full train" }),
  { ...enumParam("cars", "Cars", { "3": "3 cars", "4": "4 cars", "5": "5 cars", "6": "6 cars", "7": "7 cars", "8": "8 cars" }), default: "4", when: { name: "unit", values: ["train"] } },
];
/** The kit's own values and series of a design's values: a lone motor car carries no pantograph. */
function resolved(v?: ParamValues): { s: ShinkansenSeries; p: ParamSpec[]; v: ParamValues } {
  const q = resolveParams(TEMU2000_PARAMS, v);
  if (q.unit === "middleCar") return { s: MOTOR_ALONE, p: SERIES_PARAMS, v: { unit: "middleCar" } };
  if (q.unit === "pantographCar") return { s: TEMU2000, p: SERIES_PARAMS, v: { unit: "middleCar" } };
  if (q.unit === "train") return { s: TEMU2000, p: TEMU2000_PARAMS, v: { unit: "train", cars: String(q.cars) } };
  return { s: TEMU2000, p: SERIES_PARAMS, v: { unit: "endCar" } };
}
export function traTemu2000(v?: ParamValues): MeshBuilder { const r = resolved(v); return buildSeries(r.s, r.p, r.v); }
export function traTemu2000Lod(v?: ParamValues): MeshBuilder { const r = resolved(v); return buildSeriesLod(r.v.unit === "train" && Number(r.v.cars) > 6 ? LONG_LOD : r.s, r.p, r.v); }

const round = (x: number): number => Math.round(x * 100) / 100;
const WEIGHT: Record<PuyumaCar, number> = { ted: 38.9, tema: 39.09, temb: 39.31, tep: 41.16 };
/** The game's figures, car by car: the motor cars alone drive. */
function gameOf(): GameProperties {
  const train = ["3", "4", "5", "6", "7", "8"].map((n) => {
    const s = slotsOf(Number(n));
    return {
      params: (n === "4" ? { unit: "train" } : { unit: "train", cars: n }) as ParamValues,
      weight: round(2 * WEIGHT.ted + s.reduce((t, k) => t + WEIGHT[k[0]], 0)), power: s.filter((k) => k[0] !== "tep").length * POWER,
    };
  });
  // 1.84 km/h/s
  return {
    weight: WEIGHT.ted, power: 0, maxspeed: 130, accel: 0.51,
    variants: [{ params: { unit: "middleCar" }, weight: WEIGHT.tema, power: POWER }, { params: { unit: "pantographCar" }, weight: WEIGHT.tep }, ...train],
  };
}

export const TRA_TEMU2000_DESIGNS: ProceduralDesign[] = [
  { ...seriesDesign("proc-vehicle-tra-temu2000", "TRA TEMU2000 Puyuma", TEMU2000, TEMU2000_PARAMS, traTemu2000, traTemu2000Lod, "tra-temu2000", "uic"), game: gameOf() },
];
