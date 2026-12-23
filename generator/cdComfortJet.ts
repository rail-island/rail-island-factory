// The CD ComfortJet (Siemens Mobility and Skoda Transportation, Viaggio Comfort platform, in service
// from June 2024): Czech Railways' twenty nine-car push-pull sets for 230 km/h - the first-class
// driving trailer Afmpz, the first-class coach Ampz, the restaurant car BRmpz with its second-class
// section, the multi-purpose coach Bbmpz, four second-class coaches Bmpz and the end coach Bdmpz with
// the bicycle room - hauled by a Vectron (CD class 384; its own design, proc-vehicle-vectron, not
// drawn here) at the Bdmpz's end. Drawn on the series kit (shinkansen.ts) with its own cab end
// (cdComfortJetNose.ts) and its own sides, roof, ends, skirts and bogies (cdComfortJetCar.ts), all
// measured on the photographs in assets/cd-comfortjet/ (SOURCES.md); this file holds the body's figures,
// the paint, the formation and the design. `unit` `train` is the set the driving trailer leads
// (comfortJetTrain): 3 .. 8 cars. Registered in czModern.ts. See docs/models/cd-comfortjet.md.

import { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeriesLod, drawSeriesCar, SERIES_GAP, seriesCarLod, seriesCarPalette, mergePalettes, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { enumParam } from "./emuParts.ts";
import { articulate } from "./tramKit.ts";
import { fitUnit } from "./lodUnits.ts";
import type { LodSections } from "./lodKit.ts";
import { BUFFERS, COMFORTJET_FACE, JOIN, NUMBER } from "./cdComfortJetNose.ts";
import { BODY, bogie, CANT, carFittings, DOOR, LAYOUTS, leafMarks, NAVY_LINE, ROOF, WIN, type Kind, type Layout } from "./cdComfortJetCar.ts";

/** A position behind the driving trailer's beam, as d behind its body's front end. */
const t = (d: number): number => d - JOIN;

/** Published figures (Siemens, Viaggio Comfort for CD): 26.85 m driving trailer, 26.50 m coaches over buffers, 2.825 m wide, 4.05 m high, bogie centres 19.0 m, 2.5 m wheelbase, 920 mm wheels. */
const DT_LENGTH = 26.85;
const COACH_LENGTH = 26.5;

// ---------------------------------------------------------------------------
// The livery

const SKY = "#1c92ea";
/** The dark navy of the line, the swoosh and the doors; the paler one of the cab's front and the roof. */
const NAVY = "#1f3a7c";
const CAP = "#3a5394";

const BANDS: ShinkansenLivery["bands"] = [[0, NAVY_LINE[0], "white"], [NAVY_LINE[0], NAVY_LINE[1], "navy"], [NAVY_LINE[1], CANT[0], "sky"], [CANT[0], CANT[1], "white"], [CANT[1], 9, "cap"]];

/** The CD livery with a car's number and the class shown on its doors (front, rear; 0 none). */
function cdLivery(number: string, classes: readonly number[], widths: readonly number[]): ShinkansenLivery {
  return {
    title: "CD", number,
    palette: {
      sky: c(SKY, 0.35), navy: c(NAVY, 0.35), cap: c(CAP, 0.4), white: c("#eceeee", 0.35), yellow: c("#f2c100", 0.35),
      roofG: c(CAP, 0.5), roofRib: c("#2b3f74", 0.6), roofPanel: c("#53688f", 0.5), skirtG: c("#d6d9da", 0.45),
      under: c("#26282b", 0.85), band: c("#121315", 0.25), cabMask: c("#17181c", 0.25), frame: c("#4c5568", 0.4),
      screen: { color: "#3d4b55", metallic: 0.2, roughness: 0.1, glass: true },
      lampG: c("#1b1d20", 0.2), lampPanel: c("#a3adb9", 0.25), cabRim: c("#2b2e34", 0.4), slot: c("#0f1114", 0.7), seam: c("#1b1d22", 0.6), seamPale: c("#8d9297", 0.6), grilleGrey: c("#a3a7a8", 0.6),
      navyText: c(NAVY, 0.4), skyText: c("#3a9ee6", 0.4), lettering: c("#33415e", 0.4), signWhite: c("#f4f5f5", 0.4), markGold: c("#c79a2c", 0.5),
      display: c("#f0a62a", 0.4), displayDark: c("#0c0d0f", 0.3), boxRed: c("#d3202a", 0.4), redDark: c("#8f1118", 0.5), doorGreen: c("#1c9a55", 0.4),
      beam: c("#4b4e52", 0.7), beamPale: c("#696c70", 0.7), bufferPlate: c("#4d5053", 0.7), bufferWorn: c("#3c3e40", 0.6), steel: c("#8a8d90", 0.5),
      ploughYellow: c("#e2a81c", 0.55),  rubber: c("#1b1c1e", 0.85), lampHead: { color: "#f7f5ea", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#b3181e", roughness: 0.3, lamp: { role: "tail" } }, hose: c("#a5493c", 0.7), hoseRed: c("#d0202a", 0.5), cockYellow: c("#f0b41e", 0.5),
      railWhite: c("#e3e6e8", 0.4), wiper: c("#17181a", 0.6), horn: c("#4a4a48", 0.5), lampRing: c("#6d7276", 0.4),
      caseDark: c("#2e3033", 0.8), caseGrey: c("#55585c", 0.7), bogieFrame: c("#303336", 0.75), bogieLight: c("#44484c", 0.7), spring: c("#4b4f53", 0.6), rubberSpring: c("#1a1b1d", 0.85),
      damper: c("#2b2e33", 0.45), rail: c("#a6aaad", 0.4), tread: c("#4d4845", 0.6), wheelPlate: c("#393634", 0.75),
    },
    bands: BANDS,
    lodSideFields: { end: [{ d: [0, 5.0], bands: [[0, 1.45, "navy"], [1.45, CANT[0], "sky"], [CANT[0], 9, "cap"]] }] },
    lodSides: [[0, NAVY_LINE[0], "white"], [NAVY_LINE[0], NAVY_LINE[1], "navy"], [NAVY_LINE[1], CANT[0], "sky"], [CANT[0], 9, "cap"]],
    roof: "roofG", skirt: "skirtG", doors: [[0, 9, "navy"]], leafShapes: leafMarks(classes, widths),
  };
}

// ---------------------------------------------------------------------------
// The cars on the series kit

/** The driving trailer's layout from its body's front end. */
const DT = LAYOUTS.drivingTrailer;
const DT_LAYOUT = { doors: DT.doors.map((o): [number, number, number] => [t(o[0]), t(o[1]), o[2]]), windows: DT.windows.map((w): [number, number] => [t(w[0]), t(w[1])]) };
const widthsOf = (l: Layout): number[] => l.doors.map((o) => o[1] - o[0]);
const kitLayout = (l: Layout) => ({ doors: l.doors.map((o): [number, number, number] => [o[0], o[1], o[2]]), windows: l.windows.map((w): [number, number] => [w[0], w[1]]) });
const fit = (kind: Kind): NonNullable<ShinkansenSeries["fittings"]> => (m, _b, X, car) => carFittings(m, X, car.end ? "drivingTrailer" : kind, car.length, car.trucks);

/** The driving trailer and the second-class coach. */
export const COMFORTJET: ShinkansenSeries = {
  endLength: DT_LENGTH, midLength: COACH_LENGTH, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, B: BODY.B, A: BODY.A,
  tiltSection: { wa: BODY.wa, wl: BODY.wl, roof: ROOF, foldLower: true }, bolster: BODY.A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: COMFORTJET_FACE,
  endCoupler: "buffers", bufferGap: BUFFERS, bufferHeadShape: "rect", couplerY: 1.05,
  windows: [WIN], windowW: 1.46, pitch: 1.87, windowCornerR: 0.07,
  // the plug doors: the leaf down to the lowest step, its narrow window rounded at both ends
  door: DOOR, doorW: 1.15, doorGlassW: 0.3, doorGlassR: 0.14,
  layout: { end: DT_LAYOUT, middle: kitLayout(LAYOUTS.coach) },
  cars: [4, 8],
  // the SF 400 bogies 19.0 m apart, the driving trailer's leading one 3.75 m behind the beam
  bogieCentres: 19.0, wheelR: 0.46, wheelbase: 2.5, endBogies: [t(3.75), t(3.75) + 19.0], drawBogie: bogie,
  traction: "none", numberAt: [-1.0, 1.02, 0.07],
  fittings: fit("coach"),
  liveries: { cd: cdLivery(NUMBER, [1, 1], widthsOf(DT)) },
  weight: { end: 54, middle: 49.5 }, power: 0, maxspeed: 230,
};
const car = (kind: Kind, number: string, classes: readonly number[]): ShinkansenSeries => ({ ...COMFORTJET, layout: { end: DT_LAYOUT, middle: kitLayout(LAYOUTS[kind]) }, fittings: fit(kind), liveries: { cd: cdLivery(number, classes, widthsOf(LAYOUTS[kind])) } });
const FIRST: ShinkansenSeries = car("first", "19-90 009-4", [1, 1]);
const REST: ShinkansenSeries = car("restaurant", "85-90 009-1", [0, 2]);
const COACH: ShinkansenSeries = car("coach", "20-90 313-1", [2, 2]);
const BIKE: ShinkansenSeries = car("bike", "20-90 009-6", [2, 2]);

// ---------------------------------------------------------------------------
// The train

export interface ComfortJetSlot { kind: Kind; lo: number; hi: number }
const LENGTH: Record<Kind, number> = { drivingTrailer: DT_LENGTH, first: COACH_LENGTH, restaurant: COACH_LENGTH, coach: COACH_LENGTH, bike: COACH_LENGTH };
export const COMFORTJET_CARS = [3, 4, 5, 6, 7, 8];

/**
 * The cars of an n-car set (3 .. 8), front first, centred on x = 0: the driving trailer leading, the
 * first-class coach (from four cars), the restaurant car, second-class coaches and the end coach with
 * the bicycle room at the rear, where the locomotive couples. The real set has nine cars (Afmpz, Ampz,
 * BRmpz, Bbmpz, 4 x Bmpz, Bdmpz); the multi-purpose Bbmpz is drawn as a coach.
 */
export function comfortJetTrain(n: number): ComfortJetSlot[] {
  if (!COMFORTJET_CARS.includes(n)) throw new Error(`ComfortJet: no ${n}-car set`);
  const kinds: Kind[] = ["drivingTrailer"];
  if (n >= 4) kinds.push("first");
  kinds.push("restaurant");
  while (kinds.length < n - 1) kinds.push("coach");
  kinds.push("bike");
  let hi = kinds.reduce((a, kd) => a + LENGTH[kd], 0) / 2;
  return kinds.map((kind) => {
    const lo = hi - LENGTH[kind];
    const slot: ComfortJetSlot = { kind, lo, hi };
    hi = lo;
    return slot;
  });
}

const SERIES: Record<Kind, ShinkansenSeries> = { drivingTrailer: COMFORTJET, first: FIRST, restaurant: REST, coach: COACH, bike: BIKE };
const BELLOWS: Array<[number, number]> = [[-0.8, 0.6], [0.8, 0.6], [0.8, 3.2], [-0.8, 3.2]];
const MAX_BEND = 10;
const KEY = "cd";

const trainPalette = () => mergePalettes(Object.values(SERIES).map((s) => seriesCarPalette(s, KEY)));

function drawTrain(n: number): MeshBuilder {
  const m = new MeshBuilder(trainPalette());
  const slots = comfortJetTrain(n);
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const end = slot.kind === "drivingTrailer";
    const inside = end ? [1, -1] : k === slots.length - 1 ? [1] : [1, -1];
    return {
      x0: slot.lo + SERIES_GAP, x1: slot.hi - (k === 0 ? 0 : SERIES_GAP),
      draw: () => m.scope(`car ${k + 1}`, () => m.moved(([x, y, z]) => [x + cx, y, z], () => drawSeriesCar(m, SERIES[slot.kind], KEY, { end, pantograph: false, inside }))),
    };
  });
  articulate({ m }, sections, COMFORTJET.couplerY!, { profile: BELLOWS, folds: 4, depth: 0.03 }, MAX_BEND, slots.slice(0, -1).map((x) => x.lo));
  return m;
}

function trainLod(n: number): MeshBuilder {
  const slots = comfortJetTrain(n);
  const built = slots.map((slot, k) => seriesCarLod(SERIES[slot.kind], KEY, { end: slot.kind === "drivingTrailer", cx: (slot.lo + slot.hi) / 2, turned: false, section: k }));
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COMFORTJET.couplerY!, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({ sections: [i, i + 1] as [number, number], front: slot.lo + SERIES_GAP, rear: slots[i + 1]!.hi - SERIES_GAP, profile: BELLOWS })),
    maxBendDeg: MAX_BEND,
  };
  return fitUnit({ palette: trainPalette(), bodies: built.map((x) => x.body), parts: built.flatMap((x) => x.parts), sections }, Math.min(500, 100 * n));
}

// ---------------------------------------------------------------------------
// The design

export const COMFORTJET_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "Driving trailer", firstClass: "First class", restaurant: "Restaurant car", middleCar: "Coach", bikeCar: "Bicycle coach", train: "Full train" }),
  { ...enumParam("cars", "Cars", Object.fromEntries(COMFORTJET_CARS.map((k) => [String(k), `${k} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
];

const KIT_PARAMS = seriesParams(COMFORTJET);
const LONE: Record<string, Kind> = { endCar: "drivingTrailer", firstClass: "first", restaurant: "restaurant", middleCar: "coach", bikeCar: "bike" };

export function cdComfortJet(v?: ParamValues): MeshBuilder {
  const p = resolveParams(COMFORTJET_PARAMS, v);
  if (p.unit === "train") return drawTrain(Number(p.cars));
  const kind = LONE[p.unit!]!, end = kind === "drivingTrailer";
  const m = new MeshBuilder(seriesCarPalette(SERIES[kind], KEY));
  // the cab end's buffers and coupling are the nose's own
  drawSeriesCar(m, SERIES[kind], KEY, { end, pantograph: false, inside: end ? [1] : [] });
  return m;
}

export function cdComfortJetLod(v?: ParamValues): MeshBuilder {
  const p = resolveParams(COMFORTJET_PARAMS, v);
  if (p.unit === "train") return trainLod(Number(p.cars));
  const kind = LONE[p.unit!]!;
  return buildSeriesLod(SERIES[kind], KIT_PARAMS, { unit: kind === "drivingTrailer" ? "endCar" : "middleCar" });
}

/** Weights (t, tare; Siemens' Viaggio Comfort sheet for CD): the driving trailer 54, the restaurant car 51, a coach 49.5. */
const WEIGHT: Record<Kind, number> = { drivingTrailer: 54, first: 50, restaurant: 51, coach: 49.5, bike: 49 };

function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [
    { params: { unit: "firstClass" }, weight: WEIGHT.first, power: 0 },
    { params: { unit: "restaurant" }, weight: WEIGHT.restaurant, power: 0 },
    { params: { unit: "middleCar" }, weight: WEIGHT.coach, power: 0 },
    { params: { unit: "bikeCar" }, weight: WEIGHT.bike, power: 0 },
  ];
  for (const n of COMFORTJET_CARS)
    variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" }, weight: comfortJetTrain(n).reduce((a, s) => a + WEIGHT[s.kind], 0), power: 0 });
  return { weight: WEIGHT.drivingTrailer, power: 0, maxspeed: 230, accel: null, variants };
}

export const COMFORTJET_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-cd-comfortjet", title: "CD ComfortJet", build: cdComfortJet, buildLod: cdComfortJetLod, params: COMFORTJET_PARAMS,
  lodTriangles: 500, game: game(), catalog: COACH_CATALOG, references: "cd-comfortjet",
};
