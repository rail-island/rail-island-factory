// Taiwan Railway's TEMU1000 "Taroko" (Hitachi, 2006, after JR Kyushu's 885 series), the tilting
// express unit, on the series kit's cars (shinkansen.ts): the nose of traTemu1000Nose.ts, the marks,
// roof, underfloor and bogies of traTemu1000Car.ts, measured on the photographs in
// assets/tra-temu1000/SOURCES.md. An eight-car train is two coupled units of four, TED - TEM - TEP -
// TEM and the same turned round; the cars wear the numbers of units 1012 and 1011, photographed car
// by car. See docs/models/tra-temu1000.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { resolveParams } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { buildSeries, buildSeriesLod, seriesDesign, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { SliceBody } from "./sliceBody.ts";
import { BODY, JOIN } from "./traTemu1000Skin.ts";
import { drawTarokoNose } from "./traTemu1000Nose.ts";
import { BOGIE, bogieBrackets, carFittings, CARS, DOOR_Y, drawBogie, pantographGear, WINDOW_ROWS, type TarokoCar } from "./traTemu1000Car.ts";

const { W, Y, S, C, lean, B, A } = BODY;
/** The coupling plane ahead of the tip; the coupling gap the kit leaves behind a body. */
const REACH = 0.07, GAP = 0.25;
/** Published: 21,995 and 20,500 mm over the couplers. */
const END_LENGTH = 21.995, MID_LENGTH = 20.5;
const MID_BODY = MID_LENGTH - 2 * GAP;

const faceOf = (number: string): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.0, reach: REACH, roofFrom: C - 0.02, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C], panes: [],
  own: (m, e, xTip) => drawTarokoNose(m, (d) => e * (xTip - d), number),
  lodGlass: { hw: 1.1, y: [2.3, 3.15] },
  lodBands: [[0, 1.0, "white"], [1.0, 1.13, "orange"], [1.13, 9, "white"]],
  lod: { profile: [[B, 0], [1.13, 0.02], [1.64, 0.355], [2.24, 1.13], [3.15, 2.1], [C, JOIN]], corner: [[B, 0.95], [1.64, 0.75], [2.24, 0.3], [C, 0.25]], cornerDepth: [[B, 1.6], [1.64, 1.2], [2.24, 0.8], [C, 0.3]], rows: [B, 1.13, 1.64, 2.24, 3.15, C] },
});

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PAINTS: Record<string, MaterialSpec> = {
  white: c("#f3f4f4", 0.28), orange: c("#ee6f1c", 0.35), band: c("#36383b", 0.35), bandPanel: c("#45474a", 0.3),
  glass: pane("#1b1d1f"), cabGlass: pane("#1b1d1f"), screenGlass: pane("#49545a"), lampGlass: pane("#2c3135"),
  gasket: c("#141516", 0.4), dome: c("#474a4d", 0.3), hood: c("#1b1c1e", 0.45), seam: c("#1d1e20", 0.6), seamPale: c("#b4b8bb", 0.5), slot: c("#121314", 0.7), recessGrey: c("#b2b6b8", 0.5), ventFrame: c("#55585b", 0.4),
  lampRim: c("#17181a", 0.4), lampRing: c("#8b9195", 0.25), louvre: c("#8d959a", 0.35), lampHead: { color: "#f7f6ee", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#d2262b", roughness: 0.3, lamp: { role: "tail" } },
  wiper: c("#0f1011", 0.6), handrail: c("#9a9fa2", 0.4), display: c("#241a18", 0.25), ink: c("#26282b", 0.4), numberRed: c("#c4202c", 0.4), noticeRed: c("#c4303a", 0.4), signBlue: c("#1d5cb8", 0.4),
  nameGreen: c("#0e6b3c", 0.4), nameLeaf: c("#3fa64b", 0.4), nameLime: c("#b9d02f", 0.4),
  cooler: c("#8d8377", 0.75), coolerWide: c("#978f86", 0.65), coolerPanel: c("#a59f97", 0.55), coolerFrame: c("#6f675e", 0.7), coolerLabel: c("#c9c7c0", 0.5),
  gearDark: c("#3a3633", 0.7), gearCase: c("#4b4845", 0.65), insulatorWhite: c("#e4e3dd", 0.35), insulatorDark: c("#33302e", 0.5), cable: c("#9b958c", 0.6), pantograph: c("#4d4a47", 0.5),
  under: c("#26262a", 0.85), caseDark: c("#37342f", 0.8), caseBrown: c("#5e564c", 0.75), caseLight: c("#7d7466", 0.7), caseGrey: c("#6a6a68", 0.65), casePale: c("#a5a9a9", 0.55), stepBox: c("#46494d", 0.6),
  bogieFrame: c("#4f463c", 0.8), bogieLight: c("#655a4d", 0.75), damper: c("#85745d", 0.6), rubberSpring: c("#1a1b1d", 0.9), tread: c("#4a4745", 0.6), wheelPlate: c("#4a4540", 0.75),
};
/** The sides' bands: the orange stripe under the dark window band; cut at the belly on the doors' leaves, which fold there. */
const BANDS: ReadonlyArray<readonly [number, number, string]> = [[0, 1.71, "white"], [1.71, 1.95, "orange"], [1.95, 2.605, "band"], [2.605, 9, "white"]];
const LEAF: ReadonlyArray<readonly [number, number, string]> = [[0, Y, "white"], [Y, 1.71, "white"], [1.71, 1.95, "orange"], [1.95, 2.605, "band"], [2.605, 9, "white"]];
const LIVERY: ShinkansenLivery = { title: "Taroko", number: "", palette: PAINTS, bands: BANDS, roof: "white", skirt: "white", doors: LEAF };

type Span = [number, number];
type Door = [number, number, -1 | 1];
/** A car's doors and window rows on its body, turned end for end when it faces the rear cab. */
function layoutOf(car: TarokoCar, turned: boolean): SeriesLayout {
  const k = CARS[car], from = car === "ted" ? JOIN : 0;
  const at = (w: readonly [number, number]): Span => (turned ? [MID_BODY - w[1], MID_BODY - w[0]] : [w[0] - from, w[1] - from]);
  const row = (ws: ReadonlyArray<readonly [number, number]>): Span[] => { const out = ws.map(at); return turned ? out.reverse() : out; };
  const doors = k.doors.map((d, i): Door => { const [a, b] = at(d), slide = i === 0 ? 1 : -1; return [a, b, (turned ? -slide : slide) as -1 | 1]; });
  return { doors: turned ? doors.reverse() : doors, windows: row(k.windows), rows: [row(k.windows), row(k.vents)] };
}

/** The body's ends rounded in toward the end walls (the end car's front runs on into its nose). */
function rounded(b: SliceBody, end: boolean): SliceBody {
  const L = b.length, near = (d: number): number => Math.min(end ? 9 : d, L - d);
  // half a quarter round
  const k = (d: number): number => { const t = Math.max(0, 1 - near(d) / 0.14); return 0.1 * (1 - Math.sqrt(Math.max(0, 1 - t * t))); };
  const cuts = [0.045, 0.14], more = cuts.flatMap((q) => (end ? [L - q] : [q, L - q]));
  return { ...b, w: (d) => b.w(d) - k(d), wl: (d) => b.wl(d) - k(d), wa: (d) => b.wa(d) - k(d), stations: [...b.stations, ...more].sort((p, q) => p - q) };
}

/** One intermediate car as the series' fields: its layout, fittings and pantograph, turned or not. */
function middle(car: TarokoCar, number: string, turned: boolean): Partial<ShinkansenSeries> {
  const draw = (m: MeshBuilder, X: (d: number) => number, length: number): void => {
    carFittings(m, X, car, number, length);
    bogieBrackets(m, X, CARS[car].trucks);
  };
  const at = PANTOGRAPH_D;
  return {
    layout: { end: layoutOf("ted", false), middle: layoutOf(car, turned) },
    midBogies: turned ? [MID_BODY - CARS[car].trucks[1], MID_BODY - CARS[car].trucks[0]] : CARS[car].trucks,
    fittings: (m, _b, X, o) => { if (turned) m.turned((X(0) + X(o.length)) / 2, () => draw(m, X, o.length)); else draw(m, X, o.length); },
    pantographAt: turned ? MID_BODY - at : at, pantographKneeForward: !turned,
  };
}
/** The pantograph's centre on the TEP, behind the end wall toward its own cab. */
const PANTOGRAPH_D = 3.5;

/** The intermediate cars of an n-car train, front first: [car, number, turned]. The real train has eight; the shorter ones keep a pantograph car. */
type Slot = readonly [TarokoCar, string, boolean];
const M12: Slot = ["tem", "40TEM1023", false], P12: Slot = ["tep", "45TEP1012", false], N12: Slot = ["tem", "40TEM1024", false];
const M11: Slot = ["tem", "40TEM1021", true], P11: Slot = ["tep", "45TEP1011", true], N11: Slot = ["tem", "40TEM1022", true];
const MIDDLES: Record<string, readonly Slot[]> = {
  "3": [P12], "4": [M12, P12], "5": [M12, P12, N12], "6": [M12, P12, N12, M11], "7": [M12, P12, N12, P11, M11], "8": [M12, P12, N12, N11, P11, M11],
};
const slotsOf = (n: number): readonly Slot[] => MIDDLES[String(n)] ?? [];

const POWER = 760;
const AIR = [{ d: [6.7, 10.9], hw: 0.8, y: [3.45, 3.96], mat: "cooler" }, { d: [14.45, 18.65], hw: 0.8, y: [3.45, 3.96], mat: "cooler" }] as const;
/** The series with the lone intermediate car it draws: the pantograph car, or a motor car without a pantograph. */
const seriesIn = (lone: "tep" | "tem"): ShinkansenSeries => ({
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower, foldLower: true },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf("TED1012"), ownCabCoupler: true, reshape: rounded,
  windows: WINDOW_ROWS, windowW: 0.72, pitch: 1.115, windowCornerR: 0.09, windowFrameMat: "gasket",
  door: DOOR_Y, doorW: 1.11, doorGlassW: 0.54, doorGlassR: 0.12, noDoorStep: true,
  bogieCentres: 14.15, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  endBogies: [CARS.ted.trucks[0] - JOIN, CARS.ted.trucks[1] - JOIN],
  // a long train's distant model gives its triangles to the windows, not to the air conditioners
  middleCarAt: (n, k) => { const s = slotsOf(n)[k - 1]!; return { ...middle(s[0], s[1], s[2]), ...(n > 6 ? { lodMiddleRoofBlocks: [] } : {}) }; },
  pantographCars: (n) => slotsOf(n).map((s, i) => (s[0] === "tep" ? i + 1 : 0)).filter((k) => k > 0),
  pantographSeat: C - 0.02, pantographFittings: pantographGear,
  ownNumbers: true, liveries: { taroko: LIVERY },
  // published weights, power (four 190 kW motors a motor car; 3,040 kW a train) and service speed
  weight: { end: 36.97, middle: 37.58 }, power: 0, maxspeed: 130, cars: [4, 8], minCars: 3,
  traction: lone === "tep" ? "electric" : "none",
  lodMiddleRoofBlocks: AIR,
  lodRoof: { d: [8.4, 12.6], hw: 0.8, y: [3.45, 3.96], mat: "cooler" },
  // the cover's foot and the skirt under it
  lodEndPatches: [{ d: [0.35, 2.6], hw: 0.95, y: [0.3, B], mat: "white" }],
  ...middle(lone, lone === "tep" ? P12[1] : M12[1], false),
  // the end car's own fittings and the intermediate cars' share one field
  fittings: (m, b, X, o) => {
    if (!o.end) { middle(lone, lone === "tep" ? P12[1] : M12[1], false).fittings!(m, b, X, o); return; }
    carFittings(m, X, "ted", o.rearEndCar ? "40TED1011" : "40TED1012", o.length);
    bogieBrackets(m, X, o.trucks);
  },
  rearEnd: { layout: layoutOf("ted", false) },
});
/** The train (and the end car), a lone motor car and a lone pantograph car. */
export const TEMU1000: ShinkansenSeries = seriesIn("tep");
const MOTOR_ALONE = seriesIn("tem");
/** A long train's distant model keeps its windscreens, windows and orange stripe; it gives up the end cars' air conditioners, their chins and the dark band round the windows. */
const LONG_LOD: ShinkansenSeries = {
  ...TEMU1000, lodRoof: false, lodEndPatches: [],
  liveries: { taroko: { ...LIVERY, lodSides: [[0, 1.71, "white"], [1.71, 1.95, "orange"], [1.95, 9, "white"]] } },
};

const SERIES_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", train: "Full train" }),
];
export const TEMU1000_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", pantographCar: "Pantograph car", train: "Full train" }),
  { ...enumParam("cars", "Cars", { "3": "3 cars", "4": "4 cars", "5": "5 cars", "6": "6 cars", "7": "7 cars", "8": "8 cars" }), default: "4", when: { name: "unit", values: ["train"] } },
];
/** The kit's own values and series of a design's values: a lone motor car carries no pantograph. */
function resolved(v?: ParamValues): { s: ShinkansenSeries; p: ParamSpec[]; v: ParamValues } {
  const q = resolveParams(TEMU1000_PARAMS, v);
  if (q.unit === "middleCar") return { s: MOTOR_ALONE, p: SERIES_PARAMS, v: { unit: "middleCar" } };
  if (q.unit === "pantographCar") return { s: TEMU1000, p: SERIES_PARAMS, v: { unit: "middleCar" } };
  if (q.unit === "train") return { s: TEMU1000, p: TEMU1000_PARAMS, v: { unit: "train", cars: String(q.cars) } };
  return { s: TEMU1000, p: SERIES_PARAMS, v: { unit: "endCar" } };
}
export function traTemu1000(v?: ParamValues): MeshBuilder { const r = resolved(v); return buildSeries(r.s, r.p, r.v); }
export function traTemu1000Lod(v?: ParamValues): MeshBuilder { const r = resolved(v); return buildSeriesLod(r.v.unit === "train" && Number(r.v.cars) > 6 ? LONG_LOD : r.s, r.p, r.v); }

const round = (x: number): number => Math.round(x * 100) / 100;
const WEIGHT: Record<TarokoCar, number> = { ted: 36.97, tem: 37.58, tep: 39.09 };
/** The game's figures, car by car: the motor cars alone drive. */
function gameOf(): GameProperties {
  const train = ["3", "4", "5", "6", "7", "8"].map((n) => {
    const s = slotsOf(Number(n));
    return {
      params: (n === "4" ? { unit: "train" } : { unit: "train", cars: n }) as ParamValues,
      weight: round(2 * WEIGHT.ted + s.reduce((t, k) => t + WEIGHT[k[0]], 0)), power: s.filter((k) => k[0] !== "tep").length * POWER,
    };
  });
  // 1.88 km/h/s up to 50 km/h
  return {
    weight: WEIGHT.ted, power: 0, maxspeed: 130, accel: 0.52,
    variants: [{ params: { unit: "middleCar" }, weight: WEIGHT.tem, power: POWER }, { params: { unit: "pantographCar" }, weight: WEIGHT.tep }, ...train],
  };
}

export const TRA_TEMU1000_DESIGNS: ProceduralDesign[] = [
  { ...seriesDesign("proc-vehicle-tra-temu1000", "TRA TEMU1000 Taroko", TEMU1000, TEMU1000_PARAMS, traTemu1000, traTemu1000Lod, "tra-temu1000", "uic"), game: gameOf() },
];
