// Taiwan Railway's EMU800 (Nippon Sharyo and Taiwan Rolling Stock, in service 2014), the commuter unit
// with the smiling blue and yellow face, on the series kit's cars (shinkansen.ts): the nose of
// traEmu800Nose.ts, the sides, roof, underfloor and bogies of traEmu800Car.ts, measured on the
// photographs in assets/tra-emu800/SOURCES.md. An eight-car train is two coupled units, ED - EMA - EP -
// EMB and the same turned round; the cars wear the numbers of EMU813, photographed car by car, and its
// partner 814. See docs/models/tra-emu800.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { resolveParams } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { buildSeries, buildSeriesLod, seriesDesign, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { box } from "./traTemu2000Skin.ts";
import { BODY, EDGE, JOIN, WAIST } from "./traEmu800Skin.ts";
import { drawEmu800Nose } from "./traEmu800Nose.ts";
import { BOGIE, bogieBrackets, carFittings, CARS, DOOR, DOOR_Y, drawBogie, drawPantograph, LAVATORY_Y, PANE_Y, PANTO, type Emu800Car } from "./traEmu800Car.ts";

const { W, Y, S, C, lean, B, A } = BODY;
/** The coupling plane ahead of the tip; the coupling gap the kit leaves behind a body. */
const REACH = 0.07, GAP = 0.25;
/** Published: 21,250 and 20,300 mm over the couplers. */
const END_LENGTH = 21.25, MID_LENGTH = 20.3;
const MID_BODY = MID_LENGTH - 2 * GAP;
const OWN = "813", PARTNER = "814";

const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.0, reach: REACH, roofFrom: C - 0.02, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C], panes: [],
  own: (m, e, xTip) => drawEmu800Nose(m, (d) => e * (xTip - d), `ED${e > 0 ? OWN : PARTNER}`),
  lodGlass: { hw: 1.05, y: [2.37, 3.13] },
  lodBands: [[0, 1.2, "silver"], [1.2, 1.5, "yellow"], [1.5, 9, "blue"]],
  lodPaint: [{ lat: [-1.4, -1.0], y: [1.2, 1.85], mat: "silver" }, { lat: [1.0, 1.4], y: [1.2, 1.85], mat: "silver" }, { lat: [-1.0, -0.72], y: [1.5, 1.85], mat: "yellow" }, { lat: [0.72, 1.0], y: [1.5, 1.85], mat: "yellow" }],
  lod: { profile: [[B, 0], [1.2, 0.01], [1.5, 0.18], [1.85, 0.43], [2.37, 0.82], [3.13, 1.43], [3.46, 1.73], [C, JOIN]], corner: [[B, 0.8], [1.5, 0.6], [2.37, 0.25], [C, 0.2]], cornerDepth: [[B, 1.8], [1.5, 1.5], [2.37, 0.55], [C, 0.2]], rows: [B, 1.2, 1.5, 1.85, 2.37, 3.13, 3.46, C] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const metal = (color: string, roughness: number): MaterialSpec => ({ color, metallic: 0.25, roughness });
const PAINTS: Record<string, MaterialSpec> = {
  blue: c("#2f59c4", 0.3), yellow: c("#fccb12", 0.32), silver: metal("#c3c5c6", 0.32),
  steelSide: metal("#c9c9c6", 0.4), steelHem: metal("#aeada8", 0.45), steelBright: metal("#dcdddb", 0.35), roofGrey: c("#a9acad", 0.55), gutter: c("#8f9395", 0.5), stripeYellow: c("#f8c60f", 0.4), stripeBlue: c("#2a3f9e", 0.4), white: c("#f3f4f4", 0.4),
  glass: pane("#22272b"), cabGlass: pane("#1c2124"), screenGlass: pane("#5a676c"), lampGlass: pane("#8b979c"), signGlass: pane("#4a5358"), frostedGlass: pane("#a9b2b2"),
  gasket: c("#232528", 0.5), seam: c("#26282b", 0.6), seamPale: c("#8e908e", 0.5), slot: c("#17191b", 0.7), seal: c("#4b4e50", 0.6), numberWhite: c("#f4f6f6", 0.4), signAmber: c("#f2902e", 0.4),
  lampRim: c("#474c51", 0.5), lampRing: metal("#dfe4e6", 0.2), lampHead: { color: "#f8f6ec", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#d2262b", roughness: 0.3, lamp: { role: "tail" } },
  wiper: c("#121315", 0.6), rail: metal("#d3d6d6", 0.3), handle: c("#55595b", 0.4), display: c("#2c3135", 0.3), markBlue: c("#27419f", 0.4), signBlue: c("#1d4aa0", 0.4), ink: c("#3b4357", 0.5),
  coolerHood: metal("#b4b7b8", 0.45), coolerCase: c("#c3c5c4", 0.45), coolerFrame: c("#8b8f90", 0.5), coolerLid: c("#cdcfce", 0.45), mesh: c("#4a4d4e", 0.7), meshPale: c("#8d9190", 0.6),
  insulator: c("#5b3327", 0.45), copper: c("#a9683f", 0.5), pantograph: c("#4b5054", 0.45), shield: c("#1c1d1f", 0.7),
  under: c("#2b2d30", 0.85), caseDark: c("#3b3f43", 0.75), caseGrey: c("#686e73", 0.65), caseLid: c("#767d82", 0.6), casePale: c("#98a0a5", 0.55), warning: c("#d9b12f", 0.5),
  bogieFrame: c("#73787a", 0.65), bogieLight: c("#898e8f", 0.6), bogieCap: c("#a9afb0", 0.45), damper: c("#a4aaad", 0.4), rubberSpring: c("#1d1e1f", 0.9), tread: c("#4a4541", 0.6), wheelPlate: c("#55534f", 0.65),
};
/** The distant model's stripes; the full model's are laid on the steel. */
const SIDES: ReadonlyArray<readonly [number, number, string]> = [[0, A, "steelHem"], [A, WAIST[0], "steelSide"], [WAIST[0], WAIST[1], "stripeBlue"], [WAIST[1], WAIST[2], "stripeYellow"], [WAIST[2], EDGE, "steelSide"], [EDGE, 9, "yellow"]];
const LIVERY: ShinkansenLivery = {
  title: "Blue and yellow", number: "", palette: PAINTS, bands: [[0, A, "steelHem"], [A, 9, "steelSide"]], lodSides: SIDES, roof: "roofGrey", skirt: "steelHem",
  // the rubber where the two leaves meet, their grip plates
  leafShapes: [
    { inner: true, mat: "seam", pts: box(DOOR.w / 2 - 0.011, DOOR.w / 2 + 0.011, DOOR_Y[0] + 0.02, Y), proud: 0.0135 },
    { inner: true, mat: "seam", pts: box(DOOR.w / 2 - 0.011, DOOR.w / 2 + 0.011, Y, DOOR_Y[1] - 0.02), proud: 0.0135 },
    { inner: true, mat: "handle", pts: box(DOOR.w / 2 - 0.075, DOOR.w / 2 - 0.055, 1.5, 1.62), proud: 0.012 },
    { inner: true, mat: "handle", pts: box(DOOR.w / 2 + 0.055, DOOR.w / 2 + 0.075, 1.5, 1.62), proud: 0.012 },
  ],
  doors: [[0, WAIST[0], "steelSide"], [WAIST[0], WAIST[1], "stripeBlue"], [WAIST[1], WAIST[2], "stripeYellow"], [WAIST[2], 9, "steelSide"]],
};

type Span = [number, number];
type Door = [number, number, -1 | 1];
/** A car's doors and windows on its body, turned end for end when it faces the rear cab: the lavatory's window is a row of its own. */
function layoutOf(car: Emu800Car, turned: boolean): SeriesLayout {
  const k = CARS[car], from = car === "ed" ? JOIN : 0;
  const at = (w: readonly [number, number]): Span => (turned ? [MID_BODY - w[1], MID_BODY - w[0]] : [w[0] - from, w[1] - from]);
  const row = (ws: ReadonlyArray<readonly [number, number]>): Span[] => { const out = ws.map(at); return turned ? out.reverse() : out; };
  const doors = k.doors.map((d): Door => { const [a, b] = at([d - DOOR.w / 2, d + DOOR.w / 2]); return [a, b, 1]; });
  const main = car === "ep" ? k.windows.slice(0, 5) : k.windows;
  return { doors: turned ? doors.reverse() : doors, windows: row(main), rows: [row(main), car === "ep" ? row(k.windows.slice(5)) : []] };
}

/** One intermediate car as the series' fields: its layout, fittings and pantograph, turned or not. */
function middle(car: Emu800Car, digits: string, turned: boolean): Partial<ShinkansenSeries> {
  const k = CARS[car], trucks: [number, number] = turned ? [MID_BODY - k.trucks[1], MID_BODY - k.trucks[0]] : [k.trucks[0], k.trucks[1]];
  return {
    layout: { end: layoutOf("ed", false), middle: layoutOf(car, turned) },
    midBogies: trucks,
    drawBogie: (m, xc) => drawBogie(m, xc, car !== "ep"),
    fittings: (m, _b, X, o) => {
      const draw = (): void => carFittings(m, X, car, digits, o.length);
      if (turned) m.turned((X(0) + X(o.length)) / 2, draw); else draw();
      bogieBrackets(m, trucks.map((d) => X(d)));
    },
    pantographAt: turned ? MID_BODY - PANTO : PANTO,
    drawPantograph: (m, x, roofY, raised) => drawPantograph(m, x, roofY, raised, turned ? 1 : -1),
  };
}

/** The intermediate cars of an n-car train, front first: [car, number, turned]. The real train has eight; the shorter ones keep a pantograph car. */
type Slot = readonly [Emu800Car, string, boolean];
const A1: Slot = ["ema", OWN, false], P1: Slot = ["ep", OWN, false], B1: Slot = ["emb", OWN, false];
const A2: Slot = ["ema", PARTNER, true], P2: Slot = ["ep", PARTNER, true], B2: Slot = ["emb", PARTNER, true];
const MIDDLES: Record<string, readonly Slot[]> = {
  "3": [P1], "4": [A1, P1], "5": [A1, P1, B1], "6": [A1, P1, B1, A2], "7": [A1, P1, B1, P2, A2], "8": [A1, P1, B1, B2, P2, A2],
};
const slotsOf = (n: number): readonly Slot[] => MIDDLES[String(n)] ?? [];

const POWER = 880;
const COOLER_LOD = { hw: 0.95, y: [3.55, 3.93] as const, mat: "coolerCase" };
/** The series with the lone intermediate car it draws: the pantograph car, or a motor car without a pantograph. */
const seriesIn = (lone: Slot): ShinkansenSeries => {
  const alone = middle(lone[0], lone[1], lone[2]);
  return {
    endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean, B, A, arc: BODY.arc, bodyStep: 3, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower, foldLower: true },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE, ownCabCoupler: true,
    windows: [PANE_Y, LAVATORY_Y], windowW: 1.18, pitch: 1.37, windowCornerR: 0.13, windowFrameMat: "gasket",
    door: DOOR_Y, doorW: DOOR.w, doorGlassW: DOOR.glass, doorGlassPair: DOOR.pair, doorGlassR: 0.11, noDoorStep: true,
    bogieCentres: 14.4, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, wholeSkirt: true,
    endBogies: [CARS.ed.trucks[0] - JOIN, CARS.ed.trucks[1] - JOIN],
    middleCarAt: (n, k) => { const s = slotsOf(n)[k - 1]!; return { ...middle(s[0], s[1], s[2]), ...(n > 6 ? { lodMiddleRoofBlocks: [] } : {}) }; },
    pantographCars: (n) => slotsOf(n).map((s, i) => (s[0] === "ep" ? i + 1 : 0)).filter((k) => k > 0),
    pantographSeat: C - 0.02,
    ownNumbers: true, liveries: { blue: LIVERY },
    // published weights, power (four 220 kW motors a motor car; 3,520 kW a train) and service speed
    weight: { end: 39.59, middle: 39.47 }, power: 0, maxspeed: 130, cars: [4, 8], minCars: 3,
    traction: lone[0] === "ep" ? "electric" : "none",
    lodMiddleRoofBlocks: [{ d: [0.4, 3.8], ...COOLER_LOD }, { d: lone[0] === "ep" ? [11.1, 14.6] : [14.5, 18], ...COOLER_LOD }],
    lodRoof: { d: [3.2, 6.7], ...COOLER_LOD },
    // the skirt under the coupler cover
    lodEndPatches: [{ d: [0.1, 1.5], hw: 1.1, y: [0.32, B], mat: "silver" }],
    ...alone,
    // the end car's own fittings and the intermediate cars' share one field
    fittings: (m, b, X, o) => {
      if (!o.end) { alone.fittings!(m, b, X, o); return; }
      carFittings(m, X, "ed", o.rearEndCar ? PARTNER : OWN, o.length);
      bogieBrackets(m, o.trucks.map((d) => X(d)));
    },
    rearEnd: { layout: layoutOf("ed", false) },
  };
};
/** The train (and the end car), a lone motor car and a lone pantograph car. */
export const EMU800: ShinkansenSeries = seriesIn(P1);
const MOTOR_ALONE = seriesIn(A1);
/** A long train's distant model gives up the end cars' air conditioners. */
const LONG_LOD: ShinkansenSeries = { ...EMU800, lodRoof: false };

const SERIES_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", train: "Full train" }),
];
export const EMU800_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", pantographCar: "Pantograph car", train: "Full train" }),
  { ...enumParam("cars", "Cars", { "3": "3 cars", "4": "4 cars", "5": "5 cars", "6": "6 cars", "7": "7 cars", "8": "8 cars" }), default: "4", when: { name: "unit", values: ["train"] } },
];
/** The kit's own values and series of a design's values: a lone motor car carries no pantograph. */
function resolved(v?: ParamValues): { s: ShinkansenSeries; p: ParamSpec[]; v: ParamValues } {
  const q = resolveParams(EMU800_PARAMS, v);
  if (q.unit === "middleCar") return { s: MOTOR_ALONE, p: SERIES_PARAMS, v: { unit: "middleCar" } };
  if (q.unit === "pantographCar") return { s: EMU800, p: SERIES_PARAMS, v: { unit: "middleCar" } };
  if (q.unit === "train") return { s: EMU800, p: EMU800_PARAMS, v: { unit: "train", cars: String(q.cars) } };
  return { s: EMU800, p: SERIES_PARAMS, v: { unit: "endCar" } };
}
export function traEmu800(v?: ParamValues): MeshBuilder { const r = resolved(v); return buildSeries(r.s, r.p, r.v); }
export function traEmu800Lod(v?: ParamValues): MeshBuilder { const r = resolved(v); return buildSeriesLod(r.v.unit === "train" && Number(r.v.cars) > 6 ? LONG_LOD : r.s, r.p, r.v); }

const round = (x: number): number => Math.round(x * 100) / 100;
const WEIGHT: Record<Emu800Car, number> = { ed: 39.59, ema: 39.47, emb: 39.79, ep: 41.14 };
/** The game's figures, car by car: the motor cars alone drive. */
function gameOf(): GameProperties {
  const train = ["3", "4", "5", "6", "7", "8"].map((n) => {
    const s = slotsOf(Number(n));
    return {
      params: (n === "4" ? { unit: "train" } : { unit: "train", cars: n }) as ParamValues,
      weight: round(2 * WEIGHT.ed + s.reduce((t, k) => t + WEIGHT[k[0]], 0)), power: s.filter((k) => k[0] !== "ep").length * POWER,
    };
  });
  // 2.52 km/h/s
  return {
    weight: WEIGHT.ed, power: 0, maxspeed: 130, accel: 0.7,
    variants: [{ params: { unit: "middleCar" }, weight: WEIGHT.ema, power: POWER }, { params: { unit: "pantographCar" }, weight: WEIGHT.ep }, ...train],
  };
}

export const TRA_EMU800_DESIGNS: ProceduralDesign[] = [
  { ...seriesDesign("proc-vehicle-tra-emu800", "TRA EMU800", EMU800, EMU800_PARAMS, traEmu800, traEmu800Lod, "tra-emu800", "uic"), game: gameOf() },
];
