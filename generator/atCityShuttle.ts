// The OBB CityShuttle double-deck push-pull coaches (SGP / Jenbacher / Siemens Prague and OBB-TS
// Simmering, 1996 - 2009), nicknamed "Wiesel" after the Lower Austrian weasel branding: the double-deck
// coach (26-33, Bmpz-dl) and its driving trailer (86-33). Drawn on the series kit (shinkansen.ts),
// unwired (`traction: "none"`), with a nose, cars, bogies and lettering of its own (atCityShuttleNose.ts,
// atCityShuttleCar.ts, atCityShuttleText.ts): the kit lofts the bodies, cuts the doors and glazes the two
// upright window rows. The driving trailer is the series' end car, the coach its intermediate car.
// `unit` `train` is the push-pull set the driving trailer leads (wieselTrain): 3 .. 5 cars, the
// locomotive (its own design) at the rear. Two paints, each a photographed car: CityShuttle is 86-33
// 102-3 (Wien Meidling, 2018) with coach 26-33 128-1 (Moedling), cityjet is 86-33 113-0 (Peggau).
// Matched to assets/obb-cityshuttle-dd/ (SOURCES.md) and the published figures (de.wikipedia "OBB
// Nahverkehrs-Doppelstockwagen"). Registered in atUnits.ts. See docs/models/austria-units.md.

import { MeshBuilder } from "./meshBuilder.ts";
import type { MaterialSpec } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, drawSeriesCar, SERIES_GAP, seriesCarLod, seriesCarPalette, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { edgeAt } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { enumParam } from "./emuParts.ts";
import { articulate } from "./tramKit.ts";
import { fitUnit } from "./lodUnits.ts";
import type { LodSections } from "./lodKit.ts";
import { drawCityShuttleNose, EDGE, HEM, JOIN, SECTION, type Paint } from "./atCityShuttleNose.ts";
import { BOGIE, BOGIES, carFittings, DOOR_Y, doorsOf, drawBogie, GAP, hemOf, LENGTH, LOWER_Y, lowerOf, MID_Y, midOf, MIDDLE, RED_BASE, UPPER_Y, upperOf, type Kind } from "./atCityShuttleCar.ts";

const CROWN = 4.632;
/** The body's front end behind the leading buffers. */
const front = (kind: Kind): number => (kind === "drivingTrailer" ? JOIN : GAP);

// ---------------------------------------------------------------------------
// The layout, d behind the body's front end

/** Glass spans grown to their frames. */
const row = (w: readonly Pt[], d0: number): Array<[number, number]> => w.map(([a, b]): [number, number] => [a - d0 - 0.03, b - d0 + 0.03]);
/** Each doorway's two leaves, sliding apart. */
const leaves = (kind: Kind): Array<[number, number, number]> => doorsOf(kind).flatMap(([a, b]): Array<[number, number, number]> => { const d0 = front(kind), c0 = (a + b) / 2 - d0; return [[a - d0, c0, -1], [c0, b - d0, 1]]; });
/** The kit glazes the lower deck and the level over the bogies; the upper deck's bent panes are the cars' own (`far`: the distant model's rows). */
const layoutOf = (kind: Kind, paint: Paint, far: boolean): SeriesLayout => {
  const d0 = front(kind);
  return { doors: leaves(kind), windows: [], rows: far ? [row(lowerOf(kind, paint), d0), row(upperOf(kind), d0)] : [row(lowerOf(kind, paint), d0), row(midOf(kind), d0)] };
};

/** The car's underside by d: the well between the ramps, upright sides right down to the hem. */
function reshaped(b: SliceBody, kind: Kind): SliceBody {
  const d0 = front(kind), hem = hemOf(kind);
  const at = (d: number): number => edgeAt(hem, d + d0);
  const kinks = hem.map((p) => p[0] - d0).filter((d) => d > 0.01 && d < b.length - 0.01);
  return { ...b, B: at, A: (d) => at(d) + 0.012, Y: (d) => at(d) + 0.024, wl: () => 1.4, wa: () => 1.4, stations: [0, ...kinks, b.length].sort((p, q) => p - q) };
}

// ---------------------------------------------------------------------------
// Liveries

const glass = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.12, glass: true });
/** The palette both liveries share. */
const common: ShinkansenLivery["palette"] = {
  glass: glass("#2b3238"), cabGlass: glass("#252c32"), screenGlass: glass("#3d5a5c"),
  white: c("#f2f3f1", 0.4), frameBlack: c("#17191b", 0.45), seam: c("#555b60", 0.6), slot: c("#1d2022", 0.7), ink: c("#24272a", 0.5), rubber: c("#24272a", 0.6),
  lampHead: { color: "#fbf6e2", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#cf4a42", roughness: 0.25, lamp: { role: "tail" } }, lampRim: c("#a9a690", 0.5), lampTailRim: c("#7c2320", 0.5),
  lampPlate: c("#33363a", 0.5), rivet: c("#8d2022", 0.5), comb: c("#5f1417", 0.7), combBar: c("#a11c20", 0.5), rail: c("#c9cccd", 0.35), railDark: c("#4c5054", 0.4),
  beamG: c("#50555a", 0.65), plateG: c("#6a7075", 0.6), bufferG: c("#34383b", 0.6), pit: c("#17191b", 0.85), steel: c("#8b8f91", 0.45), stepG: c("#7b8084", 0.6), ploughG: c("#4a5056", 0.7), hose: c("#1b1d1f", 0.8), cockRed: c("#c81f25", 0.5), cockYellow: c("#e3c518", 0.5),
  roofRib: c("#8f9497", 0.65), roofFit: c("#a5a9ab", 0.55), grilleG: c("#8a9095", 0.55), lockerG: c("#9da3a6", 0.5), endG: c("#74797d", 0.6), blue: c("#27408f", 0.5), weasel: c("#9a4226", 0.6),
  under: c("#1f2224", 0.85), underLid: c("#2c3033", 0.8), bogieFrame: c("#3b4147", 0.75), boxLid: c("#5a6066", 0.65), springG: c("#2a2d30", 0.8), airSpring: c("#51453d", 0.85), wheelG: c("#6a635b", 0.6), tread: c("#5b5a58", 0.5),
};
const upperSide = (_end: boolean, L: number): Array<{ d: [number, number]; y: [number, number]; mat: string }> => [{ d: [0, L], y: [3.25, EDGE], mat: "body" }];

/** CityShuttle (1997, the OBB mark since 2005): light grey, red behind a slanting edge, white doors; the red face with the grey belt of its windscreen. */
function cityShuttle(kind: Kind): ShinkansenLivery {
  // the distant model counts from the nose's tip on the driving trailer, from the body's end on a coach
  const d0 = kind === "coach" ? GAP : 0;
  const far = [{ d: [MIDDLE[kind] - d0 + 0.4, LENGTH[kind] - d0 - GAP] as [number, number], bands: [[0, 4.1, "red"], [4.1, 9, "roofG"]] as Array<[number, number, string]> }];
  return {
    title: "CityShuttle", number: kind === "coach" ? "26-33 128-1" : "86-33 102-3",
    palette: { ...common, body: c("#c3c8ca", 0.45), red: c("#d9141b", 0.4), redDeep: c("#b11218", 0.45), vent: c("#5f1417", 0.7), bandG: c("#6d747a", 0.4), mirrorG: c("#565c62", 0.45), roofG: c("#a9afb2", 0.55), roofLid: c("#8d9498", 0.6), door: c("#eceeec", 0.4) },
    bands: [[0, 9, "body"]], doors: [[0, 9, "door"]], roof: "roofG", skirt: "body", bodyStrips: upperSide,
    lodSideFields: kind === "coach" ? { middle: far } : { end: far },
  };
}

/** cityjet (repainted from 2015 on): white over red to the lower deck's heads, black window bands, dark doors with white edges; the black cap inside its red line. */
function cityjet(kind: Kind): ShinkansenLivery {
  return {
    title: "Cityjet", number: kind === "coach" ? "" : "86-33 113-0",
    palette: { ...common, body: c("#f1f2f1", 0.4), red: c("#e02a18", 0.4), redDeep: c("#c42316", 0.45), vent: c("#0e0f10", 0.7), rivet: c("#a8241a", 0.5), band: c("#1f2326", 0.35), numberG: c("#b9bcbd", 0.5), roofG: c("#b7bcbf", 0.55), roofLid: c("#dfe2e2", 0.55), door: c("#34383b", 0.45) },
    bands: [[0, RED_BASE[kind], "red"], [RED_BASE[kind], 9, "body"]], doors: [[0, 9, "door"]], roof: "roofG", skirt: "red", bodyStrips: upperSide,
    leafEdgeStripe: { w: 0.07, mat: "white", glassShift: 0.05 },
  };
}
const liveryOf = (paint: Paint, kind: Kind): ShinkansenLivery => (paint === "cityjet" ? cityjet(kind) : cityShuttle(kind));

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const faceOf = (paint: Paint, number: string): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 3.3, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[HEM, JOIN], [CROWN, JOIN]], corner: [[HEM, 0.5], [CROWN, 0.5]], rows: [HEM, CROWN],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.05, y: [2.45, 3.2] },
  fittings: (m, n) => drawCityShuttleNose(m, (d) => n.s.e * (n.s.xTip - d), paint, number),
  lodBands: paint === "cityjet" ? [[0, 1.92, "red"], [1.92, 2.35, "body"], [2.35, 9, "frameBlack"]] : [[0, 1.2, "beamG"], [1.2, 2.35, "red"], [2.35, 3.25, "bandG"], [3.25, 4.11, "red"], [4.11, 9, "roofG"]],
  lod: { profile: [[HEM, 0.7], [1.2, 0.8], [2.35, 0.75], [3.25, 1.35], [4.11, 2.03], [CROWN, 2.95]], corner: [[HEM, 0.3], [3.25, 0.3], [CROWN, 0.2]], cornerDepth: [[HEM, 0.5], [3.25, 0.4], [4.11, 0.1], [CROWN, 0.05]], rows: [HEM, 1.2, 1.92, 2.35, 3.25, 4.11, CROWN] },
});

// ---------------------------------------------------------------------------
// The series

/** A car of one livery; `open` says which inner ends have no neighbour. */
function wieselSeries(key: Paint, kind: Kind, open: { front: boolean; rear: boolean }, far: boolean): ShinkansenSeries {
  const livery = liveryOf(key, kind), d0 = front(kind), truck: [number, number] = [BOGIES[kind][0] - d0, BOGIES[kind][1] - d0], m0 = MIDDLE[kind] - d0;
  return {
    endLength: LENGTH.drivingTrailer, midLength: LENGTH.coach, W: 1.4, Y: 1.06, S: far ? 4.1 : 3.25, C: CROWN, lean: far ? 0.85 : 1, B: HEM, A: 1.04,
    ...(far ? { lowWell: { end: [m0 - 8.4, m0 + 8.4], middle: [m0 - 8.4, m0 + 8.4], Y: 0.68, A: 0.65, B: 0.62, lodMat: key === "cityjet" ? "red" : "body" } } : { tiltSection: { wl: 0.9, wa: 0.97, roof: SECTION.slice(1, -1).map(([y, z]): Pt => [z, y]) }, reshape: (b: SliceBody) => reshaped(b, kind) }),
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(key, livery.number),
    endCoupler: "buffers", bufferGap: 0, bufferHeadShape: "rect", couplerY: 1.05, ownCabCoupler: true, noGangways: true, wholeSkirt: true,
    windows: far ? [LOWER_Y, UPPER_Y] : [[LOWER_Y[0] - 0.02, LOWER_Y[1] + 0.02], [MID_Y[0] - 0.02, MID_Y[1] + 0.02]], windowW: 1.38, pitch: 1.79, windowCornerR: 0.1,
    // each leaf has a narrow window with round ends
    door: [DOOR_Y[0], DOOR_Y[1], 1.05, 2.4], doorW: 1.72, doorGlassW: 0.22, doorGlassR: 0.1, noDoorStep: true,
    layout: { end: layoutOf(kind, key, far), middle: layoutOf(kind, key, far) },
    bogieCentres: 20.0, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, endBogies: truck, midBogies: truck, drawBogie,
    traction: "none", cars: [3, 5], ownNumbers: true,
    fittings: (m, _b, X, _car) => carFittings(m, (d) => X(d - d0), kind, key, livery.number, open),
    liveries: { [key]: livery },
    weight: { end: 49, middle: 48 }, power: 0, maxspeed: 140,
  };
}

const LONE = { front: true, rear: true };
const pair = (key: Paint, far: boolean): Record<Kind, ShinkansenSeries> => ({ drivingTrailer: wieselSeries(key, "drivingTrailer", LONE, far), coach: wieselSeries(key, "coach", LONE, far) });
const SERIES: Record<Paint, Record<Kind, ShinkansenSeries>> = { cityShuttle: pair("cityShuttle", false), cityjet: pair("cityjet", false) };
/** The distant models: the same cars on the kit's plain section, their wells and window rows. */
const FAR: Record<Paint, Record<Kind, ShinkansenSeries>> = { cityShuttle: pair("cityShuttle", true), cityjet: pair("cityjet", true) };

// ---------------------------------------------------------------------------
// The train

export interface WieselSlot { kind: Kind; lo: number; hi: number }
export const WIESEL_CARS = [3, 4, 5];

/**
 * The cars of an n-car push-pull set (3 .. 5; usually a driving trailer and up to four coaches), front
 * first, centred on x = 0: the driving trailer leading, the coaches behind it, all of them the same way
 * round, grey end first, as in the Meidling photographs; the locomotive couples at the rear.
 */
export function wieselTrain(n: number): WieselSlot[] {
  if (!WIESEL_CARS.includes(n)) throw new Error(`CityShuttle: no ${n}-car set`);
  const kinds = Array.from({ length: n }, (_, k): Kind => (k === 0 ? "drivingTrailer" : "coach"));
  let hi = kinds.reduce((a, kd) => a + LENGTH[kd], 0) / 2;
  return kinds.map((kind) => {
    const lo = hi - LENGTH[kind];
    const slot: WieselSlot = { kind, lo, hi };
    hi = lo;
    return slot;
  });
}

/** The gangways' bellows. */
const BELLOWS: Array<[number, number]> = [[-0.55, 1.25], [0.55, 1.25], [0.55, 3.2], [-0.55, 3.2]];
const MAX_BEND = 10;

const trainPalette = (key: Paint) => ({ ...seriesCarPalette(SERIES[key].drivingTrailer, key), ...seriesCarPalette(SERIES[key].coach, key) });

function drawTrain(key: Paint, n: number): MeshBuilder {
  const m = new MeshBuilder(trainPalette(key));
  const slots = wieselTrain(n);
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const end = slot.kind === "drivingTrailer";
    // the driving trailer's buffers at the front, the last coach's at the rear (the locomotive's end)
    const last = k === slots.length - 1;
    const inside = !end && last ? [1] : end ? [-1] : [1, -1];
    const series = wieselSeries(key, slot.kind, { front: false, rear: last }, false);
    return {
      x0: slot.lo + SERIES_GAP, x1: slot.hi - (k === 0 ? 0 : SERIES_GAP),
      draw: () => m.scope(`car ${k + 1}`, () => m.moved(([x, y, z]) => [x + cx, y, z], () => drawSeriesCar(m, series, key, { end, pantograph: false, inside }))),
    };
  });
  articulate({ m }, sections, 1.06, { profile: BELLOWS, folds: 4, depth: 0.03 }, MAX_BEND, slots.slice(0, -1).map((x) => x.lo));
  return m;
}

function trainLod(key: Paint, n: number): MeshBuilder {
  const slots = wieselTrain(n);
  const built = slots.map((slot, k) => seriesCarLod(FAR[key][slot.kind], key, { end: slot.kind === "drivingTrailer", cx: (slot.lo + slot.hi) / 2, turned: false, section: k }));
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, 1.06, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({ sections: [i, i + 1] as [number, number], front: slot.lo + SERIES_GAP, rear: slots[i + 1]!.hi - SERIES_GAP, profile: BELLOWS })),
    maxBendDeg: MAX_BEND,
  };
  return fitUnit({ palette: trainPalette(key), bodies: built.map((x) => x.body), parts: built.flatMap((x) => x.parts), sections }, Math.min(500, 100 * n));
}

// ---------------------------------------------------------------------------
// The design

export const CITYSHUTTLE_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { drivingTrailer: "Driving trailer", coach: "Coach", train: "Full train" }),
  { ...enumParam("cars", "Cars", Object.fromEntries(WIESEL_CARS.map((k) => [String(k), `${k} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
  enumParam("livery", "Livery", { cityShuttle: "CityShuttle", cityjet: "Cityjet" }),
];

/** The kit's parameters a lone car is built with. */
const KIT_PARAMS = seriesParams(SERIES.cityShuttle.drivingTrailer);
const lone = (unit: string, cars: Record<Kind, ShinkansenSeries>): { s: ShinkansenSeries; v: ParamValues } =>
  unit === "coach" ? { s: cars.coach, v: { unit: "middleCar" } } : { s: cars.drivingTrailer, v: { unit: "endCar" } };

export function obbCityShuttle(v?: ParamValues): MeshBuilder {
  const p = resolveParams(CITYSHUTTLE_PARAMS, v);
  const key = p.livery as Paint;
  if (p.unit === "train") return drawTrain(key, Number(p.cars));
  const { s, v: values } = lone(p.unit!, SERIES[key]);
  return buildSeries(s, KIT_PARAMS, values);
}

export function obbCityShuttleLod(v?: ParamValues): MeshBuilder {
  const p = resolveParams(CITYSHUTTLE_PARAMS, v);
  const key = p.livery as Paint;
  if (p.unit === "train") return trainLod(key, Number(p.cars));
  const { s, v: values } = lone(p.unit!, FAR[key]);
  return buildSeriesLod(s, KIT_PARAMS, values);
}

/** Empty weights (t): the driving trailer 49, a coach 48. */
const WEIGHT: Record<Kind, number> = { drivingTrailer: 49, coach: 48 };

function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const key of ["cityShuttle", "cityjet"] as const) {
    const base: ParamValues = key === "cityShuttle" ? {} : { livery: key };
    variants.push({ params: { ...base, unit: "coach" }, weight: WEIGHT.coach, power: 0 });
    for (const n of WIESEL_CARS)
      variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), ...base, unit: "train" }, weight: wieselTrain(n).reduce((a, s) => a + WEIGHT[s.kind], 0), power: 0 });
  }
  return { weight: WEIGHT.drivingTrailer, power: 0, maxspeed: 140, accel: null, variants };
}

export const CITYSHUTTLE_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-cityshuttle-dd", title: "OBB CityShuttle double-deck coach", build: obbCityShuttle, buildLod: obbCityShuttleLod, params: CITYSHUTTLE_PARAMS,
  lodTriangles: 500, game: game(), catalog: COACH_CATALOG, references: "obb-cityshuttle-dd",
};
