// Taiwan Railway's EMU100 (BREL York and GEC, in service 1978), the first Tzu-Chiang electric express, "the
// British lady", on the series kit's cars (shinkansen.ts): the front of traEmu100Nose.ts, the paint, roofs,
// underfloor and BX1 bogie of traEmu100Car.ts, measured on the photographs in assets/tra-emu100/SOURCES.md.
// The five-car set runs 1 EP (cab and pantograph), 2 EM (the motor car), 3 ET, 4 ET, 5 ED (cab), in cream and
// caramel with the orange and yellow warning front. See docs/models/tra-emu100.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { enumParam } from "./emuParts.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawEmu100Front, JOIN, LINE, ROOF, VEE } from "./traEmu100Nose.ts";
import { BOGIE, CARS, carFittings, DOOR_Y, doorOf, drawBogie, drawPantograph, type Emu100Car, LENGTH, PANE_Y, PANTO, PANTO_SEAT, reshaped } from "./traEmu100Car.ts";

// Published figures (the Chinese Wikipedia article): a car 20.09 m over the couplers, 2.80 m wide, 3.80 m
// high, 101.8 m the set; one motor car of 1275 kW in five; 120 km/h.
const { W, Y, S, C, lean, B, A } = BODY;
const CAR = 20.09;
const GAP = 0.25;
/** The coupling plane ahead of the front. */
const REACH = CAR - LENGTH - GAP;

/** The kit's cab face left open: it draws the front as its fitting. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.2, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.1], [C, 0.1]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.12, y: [2.29, 2.88] },
  fittings: (m, n) => drawEmu100Front(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, 1.68, "orange"], [1.68, 1.84, "yellow"], [1.84, 2.02, "orange"], [2.02, S, "yellow"], [S, 9, "orange"]],
  lod: { profile: [[B, 0], [3.5, 0], [C, JOIN]], corner: [[B, 0.06], [C, 0.06]], rows: [B, 1.68, 1.84, 2.02, S, 3.5, C] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PAINTS: Record<string, MaterialSpec> = {
  cream: c("#f7eb9b", 0.45), creamFrame: c("#f6efbd", 0.45), creamShade: c("#c3b877", 0.55), beige: c("#ecd0a2", 0.45), beigeShade: c("#b79c74", 0.55), stone: c("#e4d3a4", 0.45),
  caramel: c("#cc8820", 0.42), caramelShade: c("#80531b", 0.55), roofGrey: c("#8b888c", 0.6), roofDark: c("#5d5c61", 0.65), coverDark: c("#434247", 0.7), capYellow: c("#ece08f", 0.5),
  orange: c("#ff6233", 0.4), orangeShade: c("#a93a1a", 0.5), yellow: c("#ffcb1a", 0.4), yellowDeep: c("#f8b410", 0.42), yellowShade: c("#b07a0a", 0.5),
  glass: pane("#2a2c2e"), cabGlass: pane("#25282b"), paleGlass: pane("#9db1ad"), gasket: c("#1f2022", 0.6), silver: c("#c9cbc9", 0.35),
  louvreDark: c("#6d5a35", 0.7), louvreSoft: c("#b9ad74", 0.6), white: c("#f4f2ea", 0.45), ink: c("#24262b", 0.5), inkPurple: c("#5d4a78", 0.5), ovalGreen: c("#a9ada0", 0.4), ovalGrey: c("#8d8474", 0.4), plateWhite: c("#eeeee8", 0.5),
  notice: c("#e9bd2c", 0.5), noticeRed: c("#b4301f", 0.5), flap: c("#8f7440", 0.8), wiper: c("#17181a", 0.6), steel: c("#a3a6a8", 0.4),
  lampWell: c("#1b1a1c", 0.5), lampRim: c("#b9b5a8", 0.3), lampHead: { color: "#f8f3df", roughness: 0.2, lamp: { role: "head" } }, tailLens: { color: "#2b1213", roughness: 0.2, lamp: { role: "tail" } },
  coupler: c("#4a4a4c", 0.65), headstock: c("#50525c", 0.7), socket: c("#8a8d93", 0.55), hose: c("#26272a", 0.75), hoseBrown: c("#6d4a38", 0.7), hoseYellow: c("#d9bb2e", 0.6), cockRed: c("#a82f3c", 0.5), plough: c("#f3bf1e", 0.55), slot: c("#25231f", 0.8),
  insulatorBrown: c("#5b3327", 0.45), insulatorPale: c("#e6e2d6", 0.45), breakerPale: c("#cfd0cf", 0.5), boxGrey: c("#77797d", 0.6), cableRed: c("#8c2b38", 0.5), pantograph: c("#8a8780", 0.5), pantoPale: c("#b4b2aa", 0.5),
  under: c("#2c2c2e", 0.85), caseGrey: c("#85837f", 0.65), caseLid: c("#96948f", 0.6), caseShade: c("#4d4c4b", 0.75), tank: c("#8e8c87", 0.6), warning: c("#e5b51f", 0.5),
  bogieFrame: c("#7d7a75", 0.65), bogieLight: c("#9b9892", 0.6), damper: c("#a9a7a1", 0.5), rubberSpring: c("#1d1c1c", 0.9), tread: c("#54483f", 0.6), wheelPlate: c("#4e4a46", 0.7),
};

type Bands = NonNullable<NonNullable<ShinkansenLivery["lodSideFields"]>["end"]>[number];
const beige = (d0: number, d1: number): Bands => ({ d: [d0, d1], bands: [[0, 1.05, "caramel"], [1.05, 2.88, "beige"], [2.88, S, "cream"]] });
const LIVERY: ShinkansenLivery = {
  title: "Cream and caramel", number: "", palette: PAINTS, roof: "roofGrey", skirt: "caramel",
  bands: [[0, LINE[0], "caramel"], [LINE[0], LINE[1], "stone"], [LINE[1], 9, "cream"]],
  // the distant model's front paint along the cab and its beige ends
  lodSideFields: {
    end: [{ d: [0, 0.85], bands: [[0, VEE[0]![0], "orange"], [VEE[0]![0], VEE[1]![0], "yellow"], [VEE[1]![0], VEE[2]![0], "orange"], [VEE[2]![0], S, "yellow"]] }, beige(0.85, 1.85), beige(18.15, LENGTH)],
    middle: [beige(0, 1.25), beige(18.2, LENGTH - 0.01)],
  },
};

type Span = [number, number];
type Door = [number, number, -1 | 1];
/** A car's folding end door and its saloon windows on the kit's body. */
function layoutOf(car: Emu100Car): { doors: Door[]; windows: Span[] } {
  const k = CARS[car], from = car === "ep" || car === "ed" ? JOIN : 0;
  return { doors: [[k.door[0] - from, k.door[1] - from, -1]], windows: k.windows.map((w): Span => [w[0] - from, w[1] - from]) };
}

type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
/** A car of the set: its number's figures and its place. */
interface Place { car: Emu100Car; digits: string; place: string }
const EP: Place = { car: "ep", digits: "101", place: "1" }, EM: Place = { car: "em", digits: "101", place: "2" }, ET: Place = { car: "et", digits: "126", place: "3" };
const ET2: Place = { car: "et", digits: "102", place: "4" }, ED: Place = { car: "ed", digits: "111", place: "5" };
const fittingsOf = (p: Place): Fittings => (m, _b, X, at) => carFittings(m, X, p.car, p.digits, p.place, at.end ? JOIN : 0, at.length, at.trucks);

/** The intermediate cars an n-car train keeps of the set, in the set's order. */
const MIDDLES: ReadonlyArray<ReadonlyArray<Place>> = [[], [], [], [EM], [EM, ET], [EM, ET, ET2]];
/** The bogies' centres behind a car's front, 13.95 m apart. */
const TRUCKS: Span = [2.83, 16.78];

/** The series with the lone intermediate car `lone`; its end car the ED, led by the EP. */
const seriesOf = (lone: Place, wired: boolean): ShinkansenSeries => ({
  endLength: CAR, midLength: CAR, W, Y, S, C, lean, B, A, arc: ROOF.length + 1, tiltSection: { wa: BODY.wa, wl: BODY.wl, roof: ROOF },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.77, pitch: 2.24, windowFrameMat: "gasket", windowCornerR: 0.11, bodyStep: 3.2,
  door: [DOOR_Y[0], DOOR_Y[1], 1.98, 2.68], doorW: 0.71, noDoorStep: true, drawDoor: doorOf(0),
  layout: { end: layoutOf("ed"), middle: layoutOf(lone.car) },
  middleCarAt: (n, k) => { const p = MIDDLES[n]![k - 1]!; return { layout: { end: layoutOf("ed"), middle: layoutOf(p.car) }, fittings: fittingsOf(p) }; },
  leadEnd: { layout: { end: layoutOf("ep"), middle: layoutOf(lone.car) }, fittings: (m, b, X, at) => fittingsOf(at.end ? EP : lone)(m, b, X, at), reshape: (b, end) => reshaped(b, end, end, end ? JOIN : 0) },
  reshape: (b, end) => reshaped(b, end, false, end ? JOIN : 0),
  // the two cabs alone would be without the motor car; the set itself is five cars
  minCars: 3, cars: [3, 4, 5],
  endBogies: [TRUCKS[0] - JOIN, TRUCKS[1] - JOIN], midBogies: [TRUCKS[0], TRUCKS[1]],
  bogieCentres: TRUCKS[1] - TRUCKS[0], wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true, couplerY: 0.86,
  endPantograph: "lead", pantographAt: PANTO - JOIN, pantographSeat: PANTO_SEAT, drawPantograph,
  traction: wired ? "electric" : "none", ownNumbers: true,
  fittings: (m, b, X, at) => fittingsOf(at.end ? ED : lone)(m, b, X, at),
  liveries: { cream: LIVERY },
  weight: { end: 50, middle: 40 }, power: 255, maxspeed: 120,
});

export const EMU100: ShinkansenSeries = seriesOf(ET, true);
const MOTOR_CAR: ShinkansenSeries = seriesOf(EM, false);
/** The driving trailer alone: the series without its leading EP. */
const DRIVING_TRAILER: ShinkansenSeries = { ...seriesOf(ET, false), leadEnd: { traction: "none" } };

const BASE = seriesParams(EMU100);
const PARAMS: ParamSpec[] = BASE.map((p) => (p.name === "unit"
  ? enumParam("unit", "Car", { endCar: "End car", motorCar: "Motor car", middleCar: "Middle car", drivingTrailer: "Driving trailer", train: "Full train" }) : p));

/** The kit's series and unit for the design's own. */
function inKit(v?: ParamValues): { series: ShinkansenSeries; v: ParamValues } {
  const p = resolveParams(PARAMS, v), unit = p.unit!;
  if (unit === "motorCar") return { series: MOTOR_CAR, v: { ...v, unit: "middleCar" } };
  if (unit === "drivingTrailer") return { series: DRIVING_TRAILER, v: { ...v, unit: "endCar" } };
  return { series: EMU100, v: { ...v } };
}
export function traEmu100(v?: ParamValues): MeshBuilder { const k = inKit(v); return buildSeries(k.series, BASE, k.v); }
export function traEmu100Lod(v?: ParamValues): MeshBuilder { const k = inKit(v); return buildSeriesLod(k.series, BASE, k.v); }

/** Weights by car (t, the number's first figures); the motor car's 1275 kW shared by the five cars where a car stands alone. */
const WEIGHT: Record<Emu100Car, number> = { ep: 50, em: 55, et: 40, ed: 40 };
const SET_POWER = 1275;
function gameOf(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [
    { params: { unit: "motorCar" }, weight: WEIGHT.em, power: SET_POWER }, { params: { unit: "middleCar" }, weight: WEIGHT.et }, { params: { unit: "drivingTrailer" }, weight: WEIGHT.ed },
  ];
  for (let n = 3; n <= 5; n++) variants.push({
    params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" },
    weight: MIDDLES[n]!.reduce((t, p) => t + WEIGHT[p.car], WEIGHT.ep + WEIGHT.ed), power: SET_POWER,
  });
  return { weight: WEIGHT.ep, power: SET_POWER / 5, maxspeed: 120, accel: 0.39, variants };
}

export const TRA_EMU100: ProceduralDesign[] = [
  { ...seriesDesign("proc-vehicle-tra-emu100", "TRA EMU100", EMU100, PARAMS, traEmu100, traEmu100Lod, "tra-emu100", "uic"), game: gameOf() },
];
