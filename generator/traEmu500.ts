// Taiwan Railway's EMU500 (Daewoo Heavy Industries, in service 1995), the first stainless steel commuter
// trains of Taiwan, on the series kit's cars (shinkansen.ts): the blue front of traEmu500Nose.ts, the belt,
// doors, roofs, underfloor and bogie of traEmu500Car.ts, measured on the photographs in
// assets/tra-emu500/SOURCES.md. The four-car set runs 1 EMC (motor car with cab), 2 EP (trailer with the
// pantograph), 3 ET (trailer), 4 EM (motor car with cab); it is set 551 as rebuilt with level doors.
// See docs/models/tra-emu500.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { enumParam } from "./emuParts.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawEmu500Front, JOIN, ROOF, WHITE } from "./traEmu500Nose.ts";
import { BELT, BOGIE, carFittings, DOOR_Y, doorsOf, drawBogie, drawDoor, drawPantograph, type Emu500Car, isCab, LENGTH, PANE_W, PANE_Y, PANTO, PANTO_SEAT, TOP_BAND, windowsOf } from "./traEmu500Car.ts";

// Published figures (the Chinese Wikipedia article): a car 20.33 m over the couplers, 2.853 m wide, 3.964 m
// high; two motor cars of 1000 kW in four; 110 km/h.
const { W, Y, S, C, lean, B, A } = BODY;
const CAR = 20.33;
const GAP = 0.25;
/** The coupling plane ahead of the front. */
const REACH = CAR - LENGTH.cab - GAP;

/** The kit's cab face left open: it draws the front as its fitting. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.2, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.1], [C, 0.1]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.2, y: [2.22, 3.0] },
  fittings: (m, n) => drawEmu500Front(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, WHITE[0]![0], "blue"], [WHITE[0]![0], WHITE[2]![1], "white"], [WHITE[2]![1], 9, "blue"]],
  lod: { profile: [[B, 0], [3.34, 0], [C, JOIN]], corner: [[B, 0.06], [C, 0.06]], rows: [B, WHITE[0]![0], WHITE[2]![1], 3.34, C] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const metal = (color: string, roughness: number): MaterialSpec => ({ color, metallic: 0.25, roughness });
const PAINTS: Record<string, MaterialSpec> = {
  steel500: metal("#a3a4a4", 0.42), leafSteel: metal("#9d9b97", 0.4), frame: metal("#b7b6b2", 0.4), rib: metal("#dedfe0", 0.35), ribBlue: c("#4d78d6", 0.4), seam: c("#3c3e40", 0.6), seamSoft: c("#7d7f81", 0.5),
  blue: c("#1f4db8", 0.4), blueDeep: c("#173c94", 0.5), blueInk: c("#27418f", 0.5), white: c("#f4f5f5", 0.45),
  roofGrey: c("#8b8077", 0.65), roofDark: c("#57504a", 0.7), cooler: c("#94867a", 0.6), coolerLid: c("#a59a8f", 0.6), coolerPanel: c("#9a9189", 0.55), coolerDark: c("#46423e", 0.75),
  glass: pane("#24282b"), cabGlass: pane("#262b2e"), paleGlass: pane("#8d958f"), gasket: c("#17181a", 0.6), paneFrame: metal("#c4c5c3", 0.35),
  slat: metal("#a6a7a5", 0.45), slatDark: c("#5c5e5f", 0.65), tread: c("#6b6a67", 0.6), sill: metal("#9c9a95", 0.45), mouth: c("#1d1d1e", 0.8), handrail: metal("#bdbfbf", 0.35),
  lampPale: c("#b9bcae", 0.4), ledAmber: { color: "#d8872a", roughness: 0.4 }, plateWhite: c("#eeeeea", 0.5), ink: c("#1f2024", 0.5), numberRed: c("#c2242c", 0.5),
  notice: c("#edb416", 0.5), noticeRed: c("#b4301f", 0.5), wiper: c("#17181a", 0.6), steel: c("#b4b6b6", 0.4), silver: c("#c9cbc9", 0.35), bracket: c("#34363a", 0.6),
  lampRim: c("#c3c1ba", 0.3), lampHead: { color: "#f8f3df", roughness: 0.2, lamp: { role: "head" } }, tailLens: { color: "#43090e", roughness: 0.2, lamp: { role: "tail" } },
  frameSteel: c("#8f8c86", 0.5), frameBrown: c("#81766a", 0.6), bellows: c("#5b5044", 0.85), headstock: c("#4b4c50", 0.7), coupler: c("#3f3f41", 0.65), socket: c("#4c4e52", 0.6),
  hose: c("#232426", 0.75), hoseYellow: c("#d8c793", 0.6), cockRed: c("#7f3034", 0.5), barRed: c("#c9514d", 0.6), noticeYellow: c("#e3c92a", 0.5), stripeYellow: c("#f2ae1b", 0.5), stripeBlack: c("#26272a", 0.6),
  insulatorBrown: c("#5a4238", 0.45), insulatorPale: c("#bdb5a6", 0.5), insulatorRed: c("#8c3a35", 0.5), pantograph: c("#8f887b", 0.5),
  under: c("#2b2b2d", 0.85), case: c("#77828a", 0.6), caseLid: c("#939ca2", 0.55), caseShade: c("#474c50", 0.7), caseBrown: c("#6d665e", 0.7), mesh: c("#26282a", 0.8), brass: c("#a88a56", 0.5),
  bogieFrame: c("#5f5852", 0.7), bogieLight: c("#85807a", 0.65), rubberSpring: c("#1d1c1c", 0.9), wheelPlate: c("#4e4a46", 0.7),
};

type Bands = NonNullable<NonNullable<ShinkansenLivery["lodSideFields"]>["end"]>[number];
const LIVERY: ShinkansenLivery = {
  title: "Stainless steel and blue", number: "", palette: PAINTS, roof: "roofGrey", skirt: "steel500",
  bands: [[0, BELT[0], "steel500"], [BELT[0], BELT[1], "blue"], [BELT[1], BELT[2], "white"], [BELT[2], BELT[3], "blue"], [BELT[3], TOP_BAND[0], "steel500"], [TOP_BAND[0], TOP_BAND[1], "blue"], [TOP_BAND[1], 9, "steel500"]],
  // the distant model's blue along the cab
  lodSideFields: { end: [{ d: [0, 0.75], bands: [[0, S, "blue"]] } satisfies Bands, { d: [0.75, 1.35], bands: [[2.14, S, "blue"]] } satisfies Bands] },
};

type Span = [number, number];
type Door = [number, number, -1 | 1];
/** A car's doors and saloon windows on the kit's body. */
function layoutOf(car: Emu500Car): { doors: Door[]; windows: Span[] } {
  const from = isCab(car) ? JOIN : 0;
  return { doors: doorsOf(car).map((d): Door => [d[0] - from, d[1] - from, 1]), windows: windowsOf(car).map((w): Span => [w[0] - from, w[1] - from]) };
}

type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
/** The photographed set: every car of it carries its number. */
const SET = "551";
const fittingsOf = (car: Emu500Car): Fittings => (m, _b, X, at) => carFittings(m, X, car, SET, at.end ? JOIN : 0, at.length, at.trucks);
/** The intermediate cars an n-car train keeps of the set, in the set's order. */
const MIDDLES: ReadonlyArray<readonly Emu500Car[]> = [[], [], [], ["ep"], ["ep", "et"]];
/** The bogies' centres behind a motor car's front and an intermediate car's end, 13.95 m apart. */
const CENTRES = 13.95;
const TRUCKS: Span = [2.79, 2.79 + CENTRES];
const MID_TRUCKS: Span = [(LENGTH.middle - CENTRES) / 2, (LENGTH.middle + CENTRES) / 2];

/** The series with the lone intermediate car `lone`: the EMC leads, the EM closes the train. */
const seriesOf = (lone: Emu500Car, wired: boolean): ShinkansenSeries => ({
  endLength: CAR, midLength: CAR, W, Y, S, C, lean, B, A, arc: ROOF.length + 1, tiltSection: { wa: BODY.wa, wl: BODY.wl, roof: ROOF },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: PANE_W, pitch: 1.96, windowFrameMat: "gasket", windowCornerR: 0.15, bodyStep: 3.2,
  door: [DOOR_Y[0], DOOR_Y[1], 2.17, 2.88], doorW: 1.05, noDoorStep: true, drawDoor,
  layout: { end: layoutOf("em"), middle: layoutOf(lone) },
  middleCarAt: (n, k) => { const p = MIDDLES[n]![k - 1]!; return { layout: { end: layoutOf("em"), middle: layoutOf(p) }, fittings: fittingsOf(p) }; },
  leadEnd: { fittings: (m, b, X, at) => fittingsOf(at.end ? "emc" : lone)(m, b, X, at) },
  // the pantograph car stands between the two motor cars: no train without it
  minCars: 3, cars: [3, 4],
  endBogies: [TRUCKS[0] - JOIN, TRUCKS[1] - JOIN], midBogies: MID_TRUCKS,
  bogieCentres: CENTRES, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true, couplerY: 0.86,
  pantographCars: () => [1], pantographAt: PANTO, pantographSeat: PANTO_SEAT, drawPantograph,
  traction: wired ? "electric" : "none", ownNumbers: true,
  fittings: (m, b, X, at) => fittingsOf(at.end ? "em" : lone)(m, b, X, at),
  liveries: { steel: LIVERY },
  weight: { end: 42, middle: 40 }, power: 500, maxspeed: 110,
});

export const EMU500: ShinkansenSeries = seriesOf("ep", true);
/** The trailer ET alone: no pantograph. */
const TRAILER: ShinkansenSeries = seriesOf("et", false);

const BASE = seriesParams(EMU500);
const PARAMS: ParamSpec[] = BASE.map((p) => (p.name === "unit"
  ? enumParam("unit", "Car", { endCar: "End car", pantographCar: "Pantograph car", middleCar: "Middle car", train: "Full train" }) : p));

/** The kit's series and unit for the design's own. */
function inKit(v?: ParamValues): { series: ShinkansenSeries; v: ParamValues } {
  const unit = resolveParams(PARAMS, v).unit!;
  if (unit === "pantographCar") return { series: EMU500, v: { ...v, unit: "middleCar" } };
  if (unit === "middleCar") return { series: TRAILER, v: { ...v } };
  return { series: EMU500, v: { ...v } };
}
export function traEmu500(v?: ParamValues): MeshBuilder { const k = inKit(v); return buildSeries(k.series, BASE, k.v); }
export function traEmu500Lod(v?: ParamValues): MeshBuilder { const k = inKit(v); return buildSeriesLod(k.series, BASE, k.v); }

/** The cars' published empty weights, t; each motor car's 1000 kW. */
const WEIGHT: Record<Emu500Car, number> = { emc: 42, ep: 40, et: 37, em: 42 };
const MOTOR_CAR_POWER = 1000;
function gameOf(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [
    { params: { unit: "pantographCar" }, weight: WEIGHT.ep, power: 0 }, { params: { unit: "middleCar" }, weight: WEIGHT.et, power: 0 },
  ];
  for (let n = 3; n <= 4; n++) variants.push({
    params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" },
    weight: MIDDLES[n]!.reduce((t, p) => t + WEIGHT[p], WEIGHT.emc + WEIGHT.em), power: 2 * MOTOR_CAR_POWER,
  });
  return { weight: WEIGHT.emc, power: MOTOR_CAR_POWER, maxspeed: 110, accel: null, variants };
}

export const TRA_EMU500: ProceduralDesign[] = [
  { ...seriesDesign("proc-vehicle-tra-emu500", "TRA EMU500", EMU500, PARAMS, traEmu500, traEmu500Lod, "tra-emu500", "uic"), game: gameOf() },
];
