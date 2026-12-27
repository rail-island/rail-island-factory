// Taiwan Railway's EMU3000 (Hitachi, 2021), the new Tze-Chiang limited express, on the series kit's cars
// (shinkansen.ts): the nose of traEmu3000Nose.ts, the paint, roof and underfloor of traEmu3000Car.ts and the
// bogie of jrE259Car.ts, measured on the photographs in assets/tra-emu3000/SOURCES.md. The set runs
// 1 ED, 2 EM, 3 EP (pantograph), 4 EM, 5 ET, 6 EM business, 7 EP, 8 EM, 9 EM, 10 EP, 11 EM, 12 ED; its
// strips under the roof's edge come in four colours. See docs/models/tra-emu3000.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { enumParam } from "./emuParts.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawEmu3000Nose, drawScreenNumber, JOIN } from "./traEmu3000Nose.ts";
import { BOGIE, bogieBrackets, drawBogie } from "./jrE259Car.ts";
import { CARS, carFittings, DOOR_Y, PANE_Y, PANTO, pantographGear, type Emu3000Car } from "./traEmu3000Car.ts";

// Published figures (the Chinese Wikipedia article): 21.35 m end car and 20.30 m intermediate car, 2.91 m
// wide, roof 3.49 m and the cab's dome 3.75 m above the rail, 24 motors of 190 kW in 12 cars.
const { W, Y, S, C, lean, B, A } = BODY;
/** The coupling plane ahead of the tip. */
const REACH = 0.15;
const DIGITS = "3011";

/** The kit's cab face left open: it draws the nose as its fitting. The distant model keeps a face of its own under the dome's block. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.0, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.7, y: [2.3, 3.1] },
  fittings: (m, n) => drawEmu3000Nose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, 1.4, "white"], [1.4, 9, "canopy"]],
  lod: { profile: [[B, 0.1], [1.3, 0.02], [2.3, 1.15], [S, 1.95], [C, 2.55]], corner: [[B, 0.9], [1.3, 0.9], [2.3, 0.8], [C, 0.6]], cornerDepth: [[B, 1.0], [1.3, 0.9], [2.3, 0.7], [C, 0.6]], rows: [B, 1.3, 2.3, S, C] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const COMMON: Record<string, MaterialSpec> = {
  white: c("#f1f2f2", 0.35), canopy: c("#242a34", 0.16), roofDark: c("#3b414d", 0.5), black: c("#14161a", 0.3),
  glass: pane("#2b333e"), cabGlass: pane("#1f262e"), smallGlass: pane("#4a525d"), screenGlass: pane("#4d5f6d"), lampGlass: pane("#59636e"),
  rim: c("#0d0e11", 0.35), gasket: c("#20242a", 0.5), well: c("#16191e", 0.45), groove: c("#4a4f58", 0.4), cut: c("#23262b", 0.6),
  seam: c("#3a3e44", 0.6), seamPale: c("#b4b8bb", 0.5), numberInk: c("#eceded", 0.4), emblem: c("#6b717b", 0.3),
  lampRing: c("#a4abb1", 0.25), lampHead: { color: "#f7f6ee", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#c4625f", roughness: 0.3, lamp: { role: "tail" } },
  wiperBlack: c("#0c0d0f", 0.6), grip: c("#83898d", 0.4), gripPale: c("#d5d8d9", 0.4), stepGrey: c("#84888b", 0.6),
  fairing: c("#1b1d20", 0.8), guardGrey: c("#787d81", 0.6), shield: c("#dcdcd4", 0.5),
  ink: c("#3a3d42", 0.5), inkPale: c("#8a8f94", 0.5), cockRed: c("#a03038", 0.5),
  display: c("#22262b", 0.3), displayRed: c("#ec4638", 0.4), displayWhite: c("#f3f1ea", 0.4),
  coolerTop: c("#d3d6d8", 0.5), coolerSide: c("#dfe1e2", 0.45), coolerFoot: c("#6d737b", 0.6), grille: c("#50565d", 0.7), boxGrey: c("#a3aab1", 0.5),
  aerialGrey: c("#80868d", 0.55), breaker: c("#5e656e", 0.5), lead: c("#8e9399", 0.45), insulator: c("#a5a9ac", 0.4), pantograph: c("#5a6068", 0.5),
  under: c("#2b2e32", 0.85), caseDark: c("#3b3f45", 0.75), caseGrey: c("#858b91", 0.6), caseGreyLid: c("#949aa0", 0.55), casePale: c("#a0a7ae", 0.6), casePaleLid: c("#b1b7bd", 0.55),
  caseBar: c("#aab0b5", 0.55), slot: c("#24272b", 0.7), plateWhite: c("#dfe2e3", 0.5), plateYellow: c("#d9ad32", 0.5), tank: c("#a9afb3", 0.5),
  bogieFrame: c("#666b70", 0.65), bogieLight: c("#8d9397", 0.55), damper: c("#b3b8bb", 0.45), rubberSpring: c("#1a1b1d", 0.9), tread: c("#4a4745", 0.6), wheelPlate: c("#5a5c5e", 0.65),
};

type Bands = NonNullable<NonNullable<ShinkansenLivery["lodSideFields"]>["end"]>[number];
const farStrip = (d: readonly [number, number]): Bands => ({ d: [d[0], d[1]], bands: [[0, S - 0.12, "white"], [S - 0.12, S, "strip"]] });
/** White bodies under a dark roof; the strips' colour is the livery. */
const livery = (title: string, strip: string): ShinkansenLivery => ({
  title, number: "", palette: { ...COMMON, strip: c(strip, 0.4) }, bands: [[0, 9, "white"]], roof: "roofDark", skirt: "white",
  // the distant model's strips, at the top of its sides
  lodSideFields: { end: CARS.ed.strips.map(farStrip), middle: CARS.em.strips.map(farStrip) },
});
const LIVERIES: Record<string, ShinkansenLivery> = {
  red: livery("Red stripe", "#d4405a"), blue: livery("Blue stripe", "#86a9d6"), green: livery("Green stripe", "#3f9f74"), yellow: livery("Yellow stripe", "#e3b23c"),
};

type Span = [number, number];
type Door = [number, number, -1 | 1];
/** A car's doors and windows on its body; each leaf slides toward the car's middle. */
function layoutOf(car: Emu3000Car): { doors: Door[]; windows: Span[] } {
  const k = CARS[car], from = car === "ed" ? JOIN : 0;
  return { doors: k.doors.map((d): Door => [d[0] - from, d[1] - from, d[0] < 10 ? 1 : -1]), windows: k.windows.map((w): Span => [w[0] - from, w[1] - from]) };
}
const ED = layoutOf("ed");

type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
/** The cars' places in the twelve-car set. */
const fittingsOf = (car: Emu3000Car, place: string, digits: string = DIGITS): Fittings => (m, _b, X, at) => {
  carFittings(m, X, car, digits, place, at.length, at.trucks);
  bogieBrackets(m, X, at.trucks);
};
/** Car 1, or car 12 at the train's rear. */
const endFittings: Fittings = (m, b, X, at) => {
  const digits = at.rearEndCar ? "3012" : DIGITS;
  drawScreenNumber(m, (d) => X(d - JOIN), `ED${digits}`);
  fittingsOf("ed", at.rearEndCar ? "12" : "1", digits)(m, b, X, at);
};

interface Place { car: Emu3000Car; place: string; digits: string }
/** The intermediate cars an n-car train keeps of the set, in the set's order. */
const CAR2: Place = { car: "em", place: "2", digits: "3011" }, CAR3: Place = { car: "ep", place: "3", digits: "3011" }, CAR4: Place = { car: "em", place: "4", digits: "3012" };
const CAR5: Place = { car: "et", place: "5", digits: "3011" }, CAR6: Place = { car: "ms", place: "6", digits: "3013" }, CAR7: Place = { car: "ep", place: "7", digits: "3012" };
const MIDDLES: ReadonlyArray<ReadonlyArray<Place>> = [
  [], [], [], [CAR3], [CAR2, CAR3], [CAR2, CAR3, CAR6], [CAR2, CAR3, CAR5, CAR6], [CAR2, CAR3, CAR4, CAR5, CAR6], [CAR2, CAR3, CAR4, CAR5, CAR6, CAR7],
];
const middleOf = (n: number, k: number): Place => MIDDLES[n]![k - 1]!;

const seriesOf = (lone: Place, wired: boolean): ShinkansenSeries => ({
  endLength: 21.35, midLength: 20.3, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 0.77, pitch: 1.03, windowFrameMat: "gasket", windowCornerR: 0.1,
  door: DOOR_Y, doorW: 0.92, doorGlassW: 0.46, doorGlassR: 0.15,
  layout: { end: ED, middle: layoutOf(lone.car) }, rearEnd: { layout: ED },
  middleCarAt: (n, k) => { const p = middleOf(n, k); return { layout: { end: ED, middle: layoutOf(p.car) }, fittings: fittingsOf(p.car, p.place, p.digits) }; },
  // the two cabs alone would carry no pantograph
  minCars: 3,
  // the bogies 13.8 m apart
  endBogies: [4.3 - JOIN, 18.1 - JOIN], midBogies: [3.0, 16.8],
  bogieCentres: 13.8, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  pantographAt: PANTO, pantographSeat: C - 0.02, pantographCars: (n) => MIDDLES[n]!.map((p, i) => (p.car === "ep" ? i + 1 : 0)).filter((k) => k > 0), pantographFittings: pantographGear,
  traction: wired ? "electric" : "none",
  fittings: (m, b, X, at) => (at.end ? endFittings : fittingsOf(lone.car, lone.place, lone.digits))(m, b, X, at),
  liveries: LIVERIES,
  // the distant dome over the cab
  lodRoof: { d: [2.3, 5.2], hw: 0.9, y: [3.2, 3.74], mat: "canopy" },
  weight: { end: 39, middle: 38 }, power: 380, maxspeed: 130,
});

export const EMU3000: ShinkansenSeries = seriesOf(CAR3, true);
const MOTOR_CAR: ShinkansenSeries = seriesOf(CAR2, false);
const BUSINESS_CAR: ShinkansenSeries = seriesOf(CAR6, false);

const BASE = seriesParams(EMU3000);
const PARAMS: ParamSpec[] = BASE.map((p) => (p.name === "unit"
  ? enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", pantographCar: "Pantograph car", businessClass: "Business car", train: "Full train" }) : p));

/** The kit's series and unit for the design's own: the lone intermediate cars are series of their own. */
function inKit(v?: ParamValues): { series: ShinkansenSeries; v: ParamValues } {
  const p = resolveParams(PARAMS, v), unit = p.unit!;
  if (unit === "middleCar") return { series: MOTOR_CAR, v: { ...v, unit: "middleCar" } };
  if (unit === "businessClass") return { series: BUSINESS_CAR, v: { ...v, unit: "middleCar" } };
  if (unit === "pantographCar") return { series: EMU3000, v: { ...v, unit: "middleCar" } };
  return { series: EMU3000, v: { ...v } };
}
export function traEmu3000(v?: ParamValues): MeshBuilder { const k = inKit(v); return buildSeries(k.series, BASE, k.v); }
export function traEmu3000Lod(v?: ParamValues): MeshBuilder { const k = inKit(v); return buildSeriesLod(k.series, BASE, k.v); }

/** Weights by car (t, published); the set's 4,560 kW shared by its twelve cars, as its motor cars never run alone. */
const WEIGHT: Record<Emu3000Car, number> = { ed: 38.8, em: 38.3, ep: 38.5, et: 36.7, ms: 38.2 };
const CAR_POWER = 380;
function gameOf(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const l of Object.keys(LIVERIES)) {
    const own: ParamValues = l === "red" ? {} : { livery: l };
    variants.push({ params: { ...own, unit: "middleCar" }, weight: WEIGHT.em }, { params: { ...own, unit: "pantographCar" }, weight: WEIGHT.ep }, { params: { ...own, unit: "businessClass" }, weight: WEIGHT.ms });
    for (let n = 3; n <= 8; n++) variants.push({
      params: { ...(n === 4 ? {} : { cars: String(n) }), ...own, unit: "train" },
      weight: Math.round(MIDDLES[n]!.reduce((t, p) => t + WEIGHT[p.car], 2 * WEIGHT.ed)), power: CAR_POWER * n,
    });
  }
  return { weight: WEIGHT.ed, power: CAR_POWER, maxspeed: 130, accel: 0.7, variants };
}

export const TRA_EMU3000: ProceduralDesign[] = [
  { ...seriesDesign("proc-vehicle-tra-emu3000", "TRA EMU3000", EMU3000, PARAMS, traEmu3000, traEmu3000Lod, "tra-emu3000", "uic"), game: gameOf() },
];
