// The OBB Railjet (Siemens Viaggio Comfort, 2008 -): a push-pull set of seven coaches - the driving
// trailer Afmpz with its business and first class, the first-class Ampz, the restaurant car ARbmpz,
// the economy coaches Bmpz and the coupling car Bmpvz - hauled by a 1116 / 1216 Taurus (its own design,
// not drawn here); CD's set has its restaurant car right behind the driving trailer. The series kit
// (shinkansen.ts) gives the plain body, its windows and doors, unwired (`traction: "none"`); the cab is
// drawn by atRailjetNose.ts, the paint, roof, skirts, underframe, bogies and gangways by atRailjetCar.ts,
// on the surfaces of atRailjetSkin.ts, measured on the photographs in assets/obb-railjet/SOURCES.md.
// `unit` `train` is the set the driving trailer leads (railjetTrain): 3 .. 7 cars, coaches to the rear.
// Registered in atUnits.ts. See docs/models/austria-units.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeriesLod, drawSeriesCar, SERIES_GAP, seriesCarLod, seriesCarPalette, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { enumParam } from "./emuParts.ts";
import { articulate } from "./tramKit.ts";
import { fitUnit } from "./lodUnits.ts";
import type { LodSections } from "./lodKit.ts";
import { BODY } from "./atRailjetSkin.ts";
import { drawRailjetNose, JOIN as CAB_JOIN, REACH, type RailjetPaint } from "./atRailjetNose.ts";
import { BOGIE, COACH_BODY, CONTROL_END, DOOR, DOOR_W, freeEnds, layoutOf, railjetBogie, railjetFittings, WINDOW_Y, type RailjetCar } from "./atRailjetCar.ts";

/** Published figures (de.wikipedia "Railjet 1. Generation"): 26.85 m driving trailer, 26.50 m coaches, 2.825 m wide, 4.05 m high, bogie centres 19.0 m, 2.5 m wheelbase. */
const DT_LENGTH = 26.85;
const COACH_LENGTH = 26.5;

/** The body family's figures the new Nightjet's own series (atNightjet.ts) starts from: the section, the buffers, the SF 400 bogies. */
export const RAILJET = {
  W: 2.825 / 2, Y: 1.15, S: 3.5, C: 4.05, lean: 0.96, B: 0.58, A: 1.0,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0] as [number, number, number, number], lamps: [0, 0] as [number, number],
  endCoupler: "buffers" as const, bufferHeadShape: "rect" as const, couplerY: 1.05,
  bogieCentres: 19.0, wheelR: 0.46, wheelbase: 2.5, traction: "none" as const,
};

// ---------------------------------------------------------------------------
// Liveries and series. The kit's own cab face is left open; it serves the distant model.

const NUMBER: Record<RailjetPaint, string> = { obb: "80-90 728", cd: "80-91 005" };
const glassOf = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const lampOf = (color: string, role: "head" | "tail"): MaterialSpec => ({ color, roughness: 0.22, lamp: { role } });

const SHARED: Record<string, MaterialSpec> = {
  glass: glassOf("#232a31"), cabGlass: glassOf("#2b343d"), screenGlass: glassOf("#56666f"), lampPane: glassOf("#66727a"), roofLampPane: glassOf("#8a9499"),
  cabBlack: c("#121417", 0.25), band: c("#1d2023", 0.25), paneFrame: c("#53585b", 0.45), frameThin: c("#8b9093", 0.45), mask: c("#26282b", 0.35), lampFrame: c("#33373a", 0.4), lampRim: c("#c3c8ca", 0.3),
  lampHead: lampOf("#f6f1de", "head"), lampRed: lampOf("#8e2a26", "tail"), display: c("#d9b566", 0.4), seamDark: c("#232527", 0.7), faceText: c("#f3f3f1", 0.4),
  beamDark: c("#3f4346", 0.6), beamPlate: c("#5c6063", 0.6), bufferPlate: c("#55595b", 0.55), bufferPad: c("#3c4043", 0.7), hook: c("#2a2c2e", 0.7), hose: c("#5a5d5f", 0.6), cavity: c("#141517", 0.9), boxGrey: c("#77797a", 0.6), railMat: c("#7d8184", 0.45),
  rubberDark: c("#1b1c1e", 0.75), cockRed: c("#c3202a", 0.5), cockYellow: c("#e3b31c", 0.5), ploughEdge: c("#dca01d", 0.55),
  skirtG: c("#c9cccd", 0.4), skirtFoot: c("#8b8574", 0.75), skirtSeam: c("#8d9193", 0.6), slat: c("#8f9391", 0.6), signRed: c("#dd2027", 0.45), signDark: c("#3a1214", 0.6), buttonPale: c("#d8dbdc", 0.45), aerialPale: c("#d5d6cf", 0.5),
  under: c("#232527", 0.85), caseGrey: c("#63676a", 0.6), caseDark: c("#33373a", 0.75), bogieFrame: c("#50524f", 0.7), bogieLight: c("#707168", 0.65), damper: c("#7b8184", 0.5), damperPale: c("#7f919c", 0.45), caliper: c("#a5aaac", 0.4), rubberSpring: c("#1a1b1d", 0.85), tread: c("#6c6761", 0.45), wheelPlate: c("#4c4a47", 0.7),
  gangway: c("#2b2d2f", 0.85), gangwayRib: c("#44484a", 0.75),
};

/** OBB: two reds, two greys, the light grey ribbed roof, the dark grey cap over the windscreen. */
const OBB_PAINT: ShinkansenLivery = {
  title: "OBB", number: "",
  palette: {
    ...SHARED, face: c("#c8161f", 0.35), plain: c("#c8161f", 0.35), red: c("#c8161f", 0.35), redB: c("#ea2a2c", 0.35), greyL: c("#57686f", 0.4), greyD: c("#41474a", 0.4), roofG: c("#b4babb", 0.55), groove: c("#6b7071", 0.7), grooveSide: c("#7e0f16", 0.6),
    cap: c("#474c51", 0.4), capText: c("#e6e7e6", 0.4), letterRed: c("#f03a36", 0.4), outlinePale: c("#a4a9aa", 0.45), orange: c("#f08a1d", 0.45), plough: c("#8f3a34", 0.65),
  },
  bands: [[0, 1.81, "greyD"], [1.81, 1.955, "greyL"], [1.955, 2.25, "redB"], [2.25, 9, "red"]], endCarDoorsEach: [[[0, 1.72, "greyD"], [1.72, 1.955, "greyL"], [1.955, 2.25, "redB"], [2.25, 9, "red"]], undefined],
  roof: "roofG", skirt: "greyD",
  lodSides: [[0, 1.955, "greyD"], [1.955, 9, "red"]], lodSideFields: { end: [{ d: [0, 4.2], bands: [[0, 9, "red"]] }] },
};
/** CD: sky blue between a white line and a navy one, light grey below, a navy roof; navy doors and cab behind the white arch; the yellow first-class line. */
const CD_PAINT: ShinkansenLivery = {
  title: "CD", number: "",
  palette: {
    ...SHARED, face: c("#203a80", 0.35), plain: c("#2a8ad6", 0.35), sky: c("#2a8ad6", 0.35), navy: c("#1f3672", 0.35), white: c("#eff1f2", 0.35), greyS: c("#c6cacc", 0.4), roofG: c("#33508f", 0.5), groove: c("#182a5c", 0.65), grooveSide: c("#182a5c", 0.65),
    cap: c("#203a80", 0.35), letterNavy: c("#1f3672", 0.4), letterSky: c("#2a8ad6", 0.4), yellow: c("#e9c21d", 0.45), plough: c("#22386f", 0.5),
  },
  bands: [[0, 1.78, "greyS"], [1.78, 1.92, "navy"], [1.92, 9, "sky"]], doors: [[0, 9, "navy"]], roof: "roofG", skirt: "greyS",
  lodSides: [[0, 1.85, "greyS"], [1.85, 9, "sky"]], lodSideFields: { end: [{ d: [0, 0.75], bands: [[0, 9, "navy"]] }] },
};

/** The kit's face: open, the cab its fitting; the distant model's on the measured centre line. */
const OPEN_FACE = (paint: RailjetPaint): SeriesCabFace => ({
  dJoin: CAB_JOIN - REACH, dSide: CAB_JOIN - REACH, first: 6.345 - REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, CAB_JOIN - REACH], [BODY.C, CAB_JOIN - REACH]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]], panes: [], lodGlass: { hw: 0.95, y: [2.6, 3.36] },
  fittings: (m, n) => drawRailjetNose(m, (d) => n.s.xTip - (d - REACH), paint, NUMBER[paint]),
  lodBands: paint === "obb" ? [[0, 1.37, "beamDark"], [1.37, 2.4, "red"], [2.4, 9, "cap"]] : [[0, 1.37, "beamDark"], [1.37, 9, "navy"]],
  lod: { profile: [[BODY.B, 0], [1.37, 0], [2.41, 0.27], [3.42, 0.71], [3.77, 1.14], [BODY.C, 1.9]], corner: [[BODY.B, 0.35], [3.42, 0.4], [BODY.C, 0.4]], cornerDepth: [[BODY.B, 0.7], [3.42, 0.6], [BODY.C, 0.15]], rows: [BODY.B, 1.37, 2.41, 3.42, 3.77, BODY.C] },
});

const paintOf = (key: string): RailjetPaint => (key === "cd" ? "cd" : "obb");
/** One kind of car in one livery on the kit; the control car is its series' end car, whose intermediate car is the coach. */
function drawnSeries(paint: RailjetPaint, car: RailjetCar): ShinkansenSeries {
  const kind = (k: RailjetCar, off: number): { doors: Array<readonly [number, number, number]>; windows: Array<readonly [number, number]> } => {
    const l = layoutOf(k, paint), mid = (k === "control" ? CONTROL_END : COACH_BODY) / 2;
    return { doors: l.doors.map((d): readonly [number, number, number] => [d[0] - off, d[1] - off, d[0] < mid ? 1 : -1]), windows: l.windows.map((d): readonly [number, number] => [d[0] - off, d[1] - off]) };
  };
  const middle: RailjetCar = car === "control" ? "economy" : car;
  return {
    endLength: DT_LENGTH, midLength: COACH_LENGTH, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, B: BODY.B, A: BODY.A, arc: BODY.arc, tiltSection: { wa: 0.997, wl: 0.9947, roofPower: BODY.power },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: OPEN_FACE(paint), endCoupler: "buffers", bufferGap: REACH, couplerY: 1.05,
    windows: [WINDOW_Y], windowW: 1.45, pitch: 1.87, windowCornerR: 0.09, windowFrameMat: "paneFrame", door: DOOR, doorW: DOOR_W, doorGlassW: 0.38, doorGlassR: 0.17,
    layout: { end: kind("control", CAB_JOIN), middle: kind(middle, 0) },
    bogieCentres: 19.0, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, endBogies: [4.1 - CAB_JOIN, 23.1 - CAB_JOIN], drawBogie: railjetBogie, wholeSkirt: true,
    // the number stands on the cab alone, drawn with it
    traction: "none", cars: [4, 7], numberAt: [0, 1.2, 0.1],
    fittings: (m, _b, X, at) => railjetFittings(m, (d) => X(at.end ? d - CAB_JOIN : d), at.end ? "control" : middle, paint),
    liveries: { obb: OBB_PAINT, cd: CD_PAINT }, weight: { end: 61, middle: car === "restaurant" ? 60 : 59 }, power: 0, maxspeed: 230,
  };
}
const CAR_KINDS: RailjetCar[] = ["control", "first", "economy", "restaurant"];
const seriesSet = (paint: RailjetPaint): Record<RailjetCar, ShinkansenSeries> => ({ control: drawnSeries(paint, "control"), first: drawnSeries(paint, "first"), economy: drawnSeries(paint, "economy"), restaurant: drawnSeries(paint, "restaurant") });
/** The cars of both sets, by livery and kind. */
export const RAILJET_SETS: Record<RailjetPaint, Record<RailjetCar, ShinkansenSeries>> = { obb: seriesSet("obb"), cd: seriesSet("cd") };

/** One car centred on x = 0, its ends `front` and `rear` standing free or against a neighbour. */
function drawRailjetCar(m: MeshBuilder, paint: RailjetPaint, car: RailjetCar, front: boolean, rear: boolean): void {
  const end = car === "control", at = end ? DT_LENGTH / 2 : COACH_LENGTH / 2 - SERIES_GAP;
  drawSeriesCar(m, RAILJET_SETS[paint][car], paint, { end, pantograph: false });
  freeEnds(m, (d) => at - d, car, front, rear);
}

// ---------------------------------------------------------------------------
// The train

export type RailjetKind = "drivingTrailer" | "coach" | "restaurant";
export interface RailjetSlot { kind: RailjetKind; lo: number; hi: number }

const LENGTH: Record<RailjetKind, number> = { drivingTrailer: DT_LENGTH, coach: COACH_LENGTH, restaurant: COACH_LENGTH };
export const RAILJET_CARS = [3, 4, 5, 6, 7];

/**
 * The cars of an n-car set (3 .. 7), front first, centred on x = 0: the driving trailer leading, then
 * (from four cars) the first-class coach, the restaurant car and economy coaches to the rear, where
 * the locomotive couples (the seven-car set: Afmpz, Ampz, ARbmpz, Bmpz, Bmpz, Bmpz, Bmpvz); three cars
 * the driving trailer, the restaurant car and a coach. CD's sets have no first-class coach: the
 * restaurant car follows the driving trailer (80-91 005 at Graz Hbf).
 */
export function railjetTrain(n: number, paint: RailjetPaint = "obb"): RailjetSlot[] {
  if (!RAILJET_CARS.includes(n)) throw new Error(`Railjet: no ${n}-car set`);
  const rest = n === 3 || paint === "cd" ? 1 : 2;
  const kinds = Array.from({ length: n }, (_, k): RailjetKind => (k === 0 ? "drivingTrailer" : k === rest ? "restaurant" : "coach"));
  let hi = kinds.reduce((a, kd) => a + LENGTH[kd], 0) / 2;
  return kinds.map((kind) => {
    const lo = hi - LENGTH[kind];
    const slot: RailjetSlot = { kind, lo, hi };
    hi = lo;
    return slot;
  });
}

/** The car drawn in slot k: the coach ahead of the restaurant car is the first-class one. */
const carIn = (slot: RailjetSlot, k: number): RailjetCar => (slot.kind === "drivingTrailer" ? "control" : slot.kind === "restaurant" ? "restaurant" : k === 1 ? "first" : "economy");
/** The gangways close the whole section, a little inside the sides. */
const HOOD: Array<[number, number]> = [[-1.34, 0.72], [1.34, 0.72], [1.34, 3.2], [1.17, 3.7], [0.88, 3.91], [-0.88, 3.91], [-1.17, 3.7], [-1.34, 3.2]];
const MAX_BEND = 10;

const drawnPalette = (paint: RailjetPaint): Record<string, MaterialSpec> => { const out: Record<string, MaterialSpec> = {}; for (const k of CAR_KINDS) Object.assign(out, seriesCarPalette(RAILJET_SETS[paint][k], paint)); return out; };

function drawTrain(paint: RailjetPaint, n: number): MeshBuilder {
  const m = new MeshBuilder(drawnPalette(paint));
  const slots = railjetTrain(n, paint);
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    return {
      x0: slot.lo + SERIES_GAP, x1: slot.hi - (k === 0 ? 0 : SERIES_GAP),
      // the control car's buffers at the front, the last coach's gangway free at the rear (the locomotive's end)
      draw: () => m.scope(`car ${k + 1}`, () => m.moved(([x, y, z]) => [x + cx, y, z], () => drawRailjetCar(m, paint, carIn(slot, k), false, k === slots.length - 1))),
    };
  });
  articulate({ m }, sections, 1.05, { profile: HOOD, folds: 4, depth: 0.03 }, MAX_BEND, slots.slice(0, -1).map((x) => x.lo));
  return m;
}

function trainLod(paint: RailjetPaint, n: number): MeshBuilder {
  const slots = railjetTrain(n, paint);
  const built = slots.map((slot, k) => seriesCarLod(RAILJET_SETS[paint][carIn(slot, k)], paint, { end: slot.kind === "drivingTrailer", cx: (slot.lo + slot.hi) / 2, turned: false, section: k }));
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, 1.05, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({ sections: [i, i + 1] as [number, number], front: slot.lo + SERIES_GAP, rear: slots[i + 1]!.hi - SERIES_GAP, profile: HOOD })),
    maxBendDeg: MAX_BEND,
  };
  return fitUnit({ palette: drawnPalette(paint), bodies: built.map((x) => x.body), parts: built.flatMap((x) => x.parts), sections }, Math.min(500, 100 * n));
}

// ---------------------------------------------------------------------------
// The design

export const RAILJET_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "Driving trailer", middleCar: "Coach", restaurant: "Restaurant car", train: "Full train" }),
  { ...enumParam("cars", "Cars", Object.fromEntries(RAILJET_CARS.map((k) => [String(k), `${k} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
  enumParam("livery", "Livery", { obb: "OBB", cd: "CD" }),
];

const carOf = (unit: string): RailjetCar => (unit === "endCar" ? "control" : unit === "restaurant" ? "restaurant" : "economy");

/** The kit's parameters a lone car's distant model is built with. */
const KIT_PARAMS = seriesParams(RAILJET_SETS.obb.control);

export function obbRailjet(v?: ParamValues): MeshBuilder {
  const p = resolveParams(RAILJET_PARAMS, v), paint = paintOf(p.livery!);
  if (p.unit === "train") return drawTrain(paint, Number(p.cars));
  const car = carOf(p.unit!), m = new MeshBuilder(seriesCarPalette(RAILJET_SETS[paint][car], paint));
  drawRailjetCar(m, paint, car, true, true);
  return m;
}

export function obbRailjetLod(v?: ParamValues): MeshBuilder {
  const p = resolveParams(RAILJET_PARAMS, v), paint = paintOf(p.livery!);
  if (p.unit === "train") return trainLod(paint, Number(p.cars));
  const car = carOf(p.unit!), s = RAILJET_SETS[paint][car];
  return buildSeriesLod(s, KIT_PARAMS, { unit: car === "control" ? "endCar" : "middleCar", livery: paint });
}

/** Weights (t; 417.2 t empty for the seven-car set): the driving trailer 61, a coach 59, the restaurant car 60. */
const WEIGHT: Record<RailjetKind, number> = { drivingTrailer: 61, coach: 59, restaurant: 60 };

function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const key of ["obb", "cd"]) {
    const base: ParamValues = key === "obb" ? {} : { livery: key };
    variants.push({ params: { ...base, unit: "middleCar" }, weight: WEIGHT.coach, power: 0 });
    variants.push({ params: { ...base, unit: "restaurant" }, weight: WEIGHT.restaurant, power: 0 });
    for (const n of RAILJET_CARS)
      variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), ...base, unit: "train" }, weight: railjetTrain(n).reduce((a, s) => a + WEIGHT[s.kind], 0), power: 0 });
  }
  return { weight: WEIGHT.drivingTrailer, power: 0, maxspeed: 230, accel: null, variants };
}

export const RAILJET_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-railjet", title: "OBB Railjet", build: obbRailjet, buildLod: obbRailjetLod, params: RAILJET_PARAMS,
  lodTriangles: 500, game: game(), catalog: COACH_CATALOG, references: "obb-railjet",
};
