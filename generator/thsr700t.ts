// The Taiwan High Speed Rail 700T (2007), Taiwan's only high-speed train, built in Japan on the
// Shinkansen 700: the series kit's cars (shinkansen.ts), its own nose (thsr700tNose.ts) and cars
// (thsr700tCar.ts), the 700's body section. The real set has twelve cars, numbered 1 to 12: end cars 1 and
// 12, pantographs on 4 and 9, business class in 6. Every train length offered here is that set with
// cars left out. See docs/models/shinkansen.md, "The THSR 700T".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { resolveParams } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { EMU_CATALOG, enumParam } from "./emuParts.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, HEM } from "./shinkansen700Nose.ts";
import { draw700tNose, T_BANDS, T_BOGIE, T_CROWN, T_JOIN } from "./thsr700tNose.ts";
import { CAR_1, CAR_10, CAR_11, CAR_12, CAR_2, CAR_4, CAR_6, CAR_8, CAR_9, type Car700t, carFittings700t, drawBogie700t, layoutOf700t, pantographCovers700t, T_DOOR_Y, T_PANTOGRAPH_SEAT, T_SET, T_WHEELS, T_WINDOW_Y } from "./thsr700tCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;

/** The face is left open (a flat plane at the join, all of it a hole) and draws the nose as its fitting; the distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  dJoin: T_JOIN, dSide: T_JOIN, first: T_JOIN + 1.7, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, T_JOIN], [T_CROWN[0]![1], T_JOIN]], corner: [[B, 0.5], [T_CROWN[0]![1], 0.5]], rows: [B, T_CROWN[0]![1]],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.95, y: [2.05, 3.2] },
  fittings: (m, n) => draw700tNose(m, (d) => n.s.e * (n.s.xTip - d), T_SET),
  // the distant model's nose: the grey skirt, the orange rim, the white bill, the canopy's rise to the roof
  lodBands: [[0, 0.8, "skirtT"], [0.8, 1.3, "orange"], [1.3, 9, "body"]],
  lod: { profile: [[HEM[2]![0], 0.75], [0.8, 0], [1.3, 0.48], [2.0, 1.5], [3.1, 4.3], [T_CROWN[0]![1], T_JOIN]], corner: [[HEM[2]![0], 0.95], [0.8, 1.05], [2.0, 0.9], [3.1, 0.9], [T_CROWN[0]![1], 0.9]], cornerDepth: [[HEM[2]![0], 1.5], [0.8, 1.9], [1.3, 2.9], [2.0, 3.4], [3.1, 2.2], [T_CROWN[0]![1], 0.02]], rows: [HEM[2]![0], 0.8, 1.3, 2.0, 3.1, T_CROWN[0]![1]] },
};

type Band = readonly [number, number, string];
const [O0, O1, K1] = [T_BANDS.orange[0], T_BANDS.orange[1], T_BANDS.dark[1]];
const SIDES: readonly Band[] = [[0, O0, "body"], [O0, O1, "orange"], [O1, K1, "navy"], [K1, 9, "body"]];
/** The end cars' sides ahead of the bands' ends; the orange's wedge and the dark line's point are the fittings' (thsr700tCar.ts). */
const END_SIDES: readonly Band[] = [[0, O0, "body"], [O0, O1, "orange"], [O1, 9, "body"]];
const LIVERY: ShinkansenLivery = {
  title: "THSR", number: "126-12", bands: SIDES, endBands: END_SIDES, endCarDoorsEach: [[[0, O1, "orange"], [O1, 9, "body"]], SIDES], roof: "roofT", skirt: "skirtT",
  // from afar: the orange down to the skirt as far as the wedge, the dark line left out
  lodSides: [[0, B, "skirtT"], [B, O0, "body"], [O0, O1, "orange"], [O1, 9, "body"]], lodSideFields: { end: [{ d: [0, 9.9], bands: [[0, B, "skirtT"], [B, O1, "orange"], [O1, 9, "body"]] }] },
  palette: {
    body: c("#f4f3ef"), orange: c("#ee7a14", 0.32), navy: c("#23242e", 0.4), roofT: c("#ebe8e2", 0.5), walkway: c("#6d6462", 0.75),
    skirtT: c("#6a6c6d", 0.5), cover: c("#85847f", 0.55), pod: c("#e6e5e1", 0.4),
    canopy: { color: "#1a1e2b", metallic: 0.25, roughness: 0.1 }, paneEdge: c("#59636f", 0.35),
    screen: { color: "#2f454c", metallic: 0.2, roughness: 0.05, glass: true }, sidePane: { color: "#0b0e13", metallic: 0.2, roughness: 0.05, glass: true },
    lampPane: { color: "#5a5352", metallic: 0.35, roughness: 0.12, glass: true }, lampRim: c("#2b2d33", 0.35),
    lampHead: { color: "#fbf8ec", roughness: 0.12, lamp: { role: "head" } }, lampTail: { color: "#a01c1e", roughness: 0.2, lamp: { role: "tail" } },
    glass: { color: "#23282d", metallic: 0.3, roughness: 0.08, glass: true }, paneRim: c("#34383d", 0.5), rubber: c("#7d8082", 0.7),
    seam: c("#9b9da0", 0.5), doorSeam: c("#8f9294", 0.5), frame: c("#dddcd8", 0.45), sill: c("#a9acad", 0.35), rail: c("#d8d8d5", 0.4), slot: c("#1d2023", 0.7),
    greySign: c("#6d7277", 0.45), sign: c("#f4f3f0", 0.45), redSign: c("#c5282c", 0.45), plate: c("#7a3d0c", 0.5), lettering: c("#4a4d50", 0.5), display: c("#30363d", 0.25), mark: c("#cfe6df", 0.4),
    wiperArm: c("#15161a", 0.5), panelSeam: c("#55575a", 0.6), bolt: c("#5a5d5f", 0.55), louvreFrame: c("#333435", 0.7), louvre: c("#6a6c6d", 0.6),
    shield: c("#e9e6e0", 0.45), panCover: c("#8d8780", 0.6), duct: c("#cfc5b8", 0.55), insulator: c("#7e8a86", 0.45), fin: c("#3a3c3f", 0.5),
    hood: c("#efece5", 0.5), bellows: c("#3a3835", 0.85), damperTube: c("#9a9da0", 0.5), damperBox: c("#6b6e70", 0.6),
    under: c("#26282a", 0.85), bogieFrame: c("#74797c", 0.55), axleBox: c("#5f6467", 0.6), rubberSpring: c("#1b1c1e", 0.9), damper: c("#a0a3a6", 0.45), brakeDisc: c("#6a655c", 0.6), tread: c("#4c4a46", 0.5),
  },
};

/** What an intermediate car has of its own: its layout, fittings and, on cars 4 and 9, its pantograph. */
const carFields = (car: Car700t): Partial<ShinkansenSeries> => {
  const layout = layoutOf700t(car), p = car.pantograph;
  return {
    layout: { end: layoutOf700t(CAR_12), middle: layout },
    fittings: (m, b, X, o) => carFittings700t(m, b, X, o, car),
    ...(p ? { pantographAt: p.d, pantographKneeForward: p.way > 0, pantographFittings: (m: MeshBuilder, x: number, crown: number): void => pantographCovers700t(m, x, crown, p.way) } : {}),
  };
};
/** The intermediate cars of each train length, front to rear, between cars 12 and 1. */
const TRAINS: ReadonlyArray<readonly Car700t[]> = [
  [CAR_9], [CAR_9, CAR_6], [CAR_10, CAR_9, CAR_6], [CAR_10, CAR_9, CAR_6, CAR_4], [CAR_10, CAR_9, CAR_8, CAR_6, CAR_4], [CAR_11, CAR_10, CAR_9, CAR_6, CAR_4, CAR_2],
];
const trainOf = (n: number): readonly Car700t[] => TRAINS[n - 3]!;
const endFittings = (m: MeshBuilder, b: Parameters<NonNullable<ShinkansenSeries["fittings"]>>[1], X: (d: number) => number, o: { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }): void =>
  carFittings700t(m, b, X, o, o.rearEndCar === true ? CAR_1 : CAR_12);

export const THSR_700T: ShinkansenSeries = {
  // 304 m for twelve cars: the end cars 27.0 m from the tip to the coupling plane, the others 25.0 m
  endLength: 27.0, midLength: 25.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE, endCrown: T_CROWN, endCrownStep: 0.4, bodyStep: 3,
  windows: [[T_WINDOW_Y[0], T_WINDOW_Y[1]]], windowW: 0.68, pitch: 1.04, windowFrameMat: "paneRim", windowCornerR: 0.17,
  door: [T_DOOR_Y[0], T_DOOR_Y[1], 2.27, 2.865], doorW: 0.77, doorGlassW: 0.38, doorGlassR: 0.17,
  // 17.5 m bogie centres, the leading bogie under the nose
  endBogies: [T_BOGIE - T_JOIN, T_BOGIE + 17.5 - T_JOIN], bogieCentres: 17.5, wheelR: T_WHEELS.r, wheelbase: 2 * T_WHEELS.half, drawBogie: drawBogie700t, wholeSkirt: true,
  pantographSeat: C + T_PANTOGRAPH_SEAT, ownNumbers: true,
  ...carFields(CAR_10), fittings: endFittings, rearEnd: { layout: layoutOf700t(CAR_1) },
  // cars 9 and 4 carry the pantographs; from six cars on both are in the train
  pantographSlots: (n) => trainOf(n).flatMap((car, i) => (car.pantograph ? [{ k: i + 1 }] : [])),
  middleCarAt: (n, k) => carFields(trainOf(n)[k - 1]!),
  // the bellows close the whole section, a hand inside the hoods
  jointShroudProfile: [[1.45, 0.96], [1.53, 1.4], [1.47, 2.95], [1.36, 3.25], [1.05, 3.46], [0.5, 3.57], [0, 3.59], [-0.5, 3.57], [-1.05, 3.46], [-1.36, 3.25], [-1.47, 2.95], [-1.53, 1.4], [-1.45, 0.96]],
  liveries: { thsr: LIVERY },
  minCars: 3,
  weight: { end: 42, middle: 42 }, power: 855, maxspeed: 300,
};

const UNIT = enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", pantographCar: "Pantograph car", businessClass: "Business class", train: "Full train" });
const CARS: ParamSpec = { ...enumParam("cars", "Cars", { "3": "3 cars", "4": "4 cars", "5": "5 cars", "6": "6 cars", "7": "7 cars", "8": "8 cars" }), default: "4", when: { name: "unit", values: ["train"] } };
const PARAMS: ParamSpec[] = [UNIT, CARS];

/** The lone intermediate cars: the kit's `middleCar` with the car's own fields; only the pantograph car collects current. */
const lone = (s: ShinkansenSeries, car: Car700t): ShinkansenSeries => ({ ...s, ...carFields(car), ...(car.pantograph ? {} : { traction: "none" }) });
/** The distant model: its section goes down to the skirts' edge, over the bogies; its bellows a plain outline. */
const DISTANT: ShinkansenSeries = {
  ...THSR_700T, jointShroudProfile: [[1.35, 0.4], [1.45, 2.95], [0.9, 3.5], [-0.9, 3.5], [-1.45, 2.95], [-1.35, 0.4]],
  B: HEM[2]![0], A: HEM[0]![0], tiltSection: { wa: HEM[0]![1] / W, wl: HEM[2]![1] / W, roofPower: BODY.roofPower },
};
const KIT_PARAMS = seriesParams(THSR_700T);

/** The kit's series and values for a unit. */
function kitOf(s: ShinkansenSeries, v?: ParamValues): readonly [ShinkansenSeries, ParamValues] {
  const p = resolveParams(PARAMS, v);
  if (p.unit === "middleCar") return [lone(s, CAR_10), { unit: "middleCar" }];
  if (p.unit === "pantographCar") return [lone(s, CAR_9), { unit: "middleCar" }];
  if (p.unit === "businessClass") return [lone(s, CAR_6), { unit: "middleCar" }];
  return p.unit === "train" ? [s, { unit: "train", cars: p.cars! }] : [s, { unit: "endCar" }];
}
export function thsr700t(v?: ParamValues): MeshBuilder { const [s, p] = kitOf(THSR_700T, v); return buildSeries(s, KIT_PARAMS, p); }
export function thsr700tLod(v?: ParamValues): MeshBuilder { const [s, p] = kitOf(DISTANT, v); return buildSeriesLod(s, KIT_PARAMS, p); }

// 503 t and 10,260 kW for the twelve cars; each car here takes its twelfth of the power, so that every
// length offered keeps the real train's power for its weight (the real end cars and car 5 are trailers)
const GAME: GameProperties = {
  weight: 42, power: 855, maxspeed: 300, accel: null,
  variants: [
    { params: { unit: "middleCar" }, weight: 42 }, { params: { unit: "pantographCar" }, weight: 42 }, { params: { unit: "businessClass" }, weight: 42 },
    { params: { unit: "train" }, weight: 168, power: 3420 },
    ...["3", "5", "6", "7", "8"].map((n) => ({ params: { cars: n, unit: "train" }, weight: 42 * Number(n), power: 855 * Number(n) })),
  ],
};

export const THSR_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-thsr-700t", title: "THSR 700T", build: thsr700t, buildLod: thsr700tLod, params: PARAMS, lodTriangles: 500, game: GAME, catalog: EMU_CATALOG, loadingGauge: "shinkansen", references: "thsr-700t" },
];
