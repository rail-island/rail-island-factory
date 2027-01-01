// The OBB class 4020 (SGP Graz, electrics by ELIN, BBC and Siemens, 1978 - 1987; design Johann
// Benda), the three-car 15 kV electric unit of the Vienna S-Bahn and of the regional services round
// Innsbruck, Linz and in Vorarlberg, on the series kit (shinkansen.ts): the 4020 motor car with its
// cab leading, the 7020 intermediate trailer and the 6020 driving trailer at the rear (Bo'Bo' + 2'2'
// + 2'2', 69.4 m). Its cab end is drawn by atObb4020Nose.ts, the cars behind it by atObb4020Car.ts.
// Two schemes, one unit each: the delivery livery of unit 095 (6020 095 at Huetteldorf in 1988) and
// the red and grey "Schraegdesign" of unit 310 (4020 310 at Gumpoldskirchen), the units repainted
// from 2004. References in assets/obb-4020/ (SOURCES.md), figures from de.wikipedia "OBB 4020". See
// docs/models/austria-units.md.

import type { MeshBuilder, MaterialSpec } from "./meshBuilder.ts";
import type { GameProperties, ParamValues, ProceduralDesign } from "./design.ts";
import { resolveParams } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BAND, CROWN, face, FOOT, GUTTER, JOIN, ROOF, STRIPE, W } from "./atObb4020Nose.ts";
import { DOOR, DOOR_GLASS, drawBogie, drawDoor, drawFittings, DRIVING, MID_BODY, MIDDLE, MOTOR, MOTOR_GEAR, PANTOGRAPH, pantograph, raised, TIP_TO_END, TRAILER_GEAR, WIN, type CarScheme } from "./atObb4020Car.ts";

/** Lengths over the couplers: motor car and driving trailer 23.3 m, the intermediate trailer 22.8 m, 69.4 m the unit (de.wikipedia). */
const END_LENGTH = 23.3;
const MID_LENGTH = 22.8;
const at = (d: number): number => d - JOIN;

const COMMON: Record<string, MaterialSpec> = {
  rubber: c("#1f2123", 0.6), seam: c("#2c2f33", 0.6), steel: c("#4a4d50", 0.55), carbon: c("#26282a", 0.7), under: c("#232527", 0.85), knob: c("#c9a62a", 0.5),
  sashBright: c("#d3d5d4", 0.35), handrail: c("#d6d8d8", 0.35), frameSilver: c("#b9bdc0", 0.3), plateBlack: c("#17181a", 0.5), plateText: c("#c9cccd", 0.5), tread: c("#6f7376", 0.6),
  display: { color: "#16181a", metallic: 0.2, roughness: 0.15, glass: true },
  lampRed: { color: "#b3261e", metallic: 0, roughness: 0.2, lamp: { role: "tail" } },
  plough: c("#2b2d30", 0.75), caseDark: c("#2d3033", 0.8), caseGrey: c("#45494c", 0.75), hornGrey: c("#54585c", 0.5),
  bogieFrame: c("#34373a", 0.8), boxLid: c("#54585b", 0.6), spring: c("#4b4f52", 0.7), damper: c("#3f4346", 0.6), rubberSpring: c("#1e2022", 0.9), motorCase: c("#2f3235", 0.8),
  brakeDisc: c("#55504a", 0.7),
  cageFrame: c("#a3a7a9", 0.6), mesh: c("#7f8386", 0.7), resistor: c("#1f2022", 0.85), resistorRack: c("#3b3e41", 0.8), louvre: c("#c2bba6", 0.65), louvreGap: c("#8e8876", 0.75), hood: c("#c9ccce", 0.6),
  busBar: c("#6b4a3c", 0.5), armRed: c("#6e2f2a", 0.6), pantograph: c("#4a4543", 0.6), insulator: c("#6b2f28", 0.5),
};

/**
 * The delivery livery: ivory with the blue window band from the cab through every car, the blue
 * stripe low on the sides, the blue gutter; the blue cab panel to an edge leaning forward to the
 * foot; the ivory front over the blue lamp band and skirt, the windscreen in its blue frame and the
 * S-Bahn's sign between the lamps; the skirt's steps at the doors blue.
 */
const ORIGINAL: ShinkansenLivery = {
  title: "Original", number: "4020 095-8",
  palette: {
    ...COMMON, ivory: c("#e6e0c9", 0.45), blue: c("#22398f", 0.42), front: c("#e9e4d0", 0.42), facet: c("#22398f", 0.42), frame: c("#22398f", 0.45), frontSkirt: c("#203482", 0.5), lampBox: c("#e6e0c9", 0.45), guide: c("#b9b7a6", 0.5),
    roof: c("#cfcaba", 0.65), gutter: c("#22398f", 0.45), lettering: c("#f4f4f2"), faceNo: c("#2b2d33"), sideNo: c("#f0eee4"), blind: c("#aeb0a6", 0.5),
    grid: c("#b3ae9c", 0.6), doorLamp: c("#23252a", 0.5), pictogram: c("#e3cfc9", 0.5), grip: c("#cfcdc0", 0.4),
  },
  bands: [[0, BAND[0], "ivory"], [BAND[0], BAND[1], "blue"], [BAND[1], 9, "ivory"]],
  roof: "roof", skirt: "ivory",
  lodSides: [[0, STRIPE[0], "ivory"], [STRIPE[0], STRIPE[1], "blue"], [STRIPE[1], BAND[0], "ivory"], [BAND[0], BAND[1], "blue"], [BAND[1], 9, "ivory"]],
};

/**
 * The red and grey scheme: light grey sides between red ends whose edges lean the same way from
 * either side, white doors, the whole front over the red lamp band dark anthracite, its skirt nearly
 * black, a silver edge along the roof.
 */
const TRAFFIC_RED: ShinkansenLivery = {
  title: "Traffic red", number: "4020 310-1",
  palette: {
    ...COMMON, louvre: c("#b4b7b5", 0.6), louvreGap: c("#85898a", 0.7), handrail: c("#d8261a", 0.4), grey: c("#cfd3d4", 0.45), doorWhite: c("#eef0f0", 0.4), red: c("#d8261a", 0.42), front: c("#474c53", 0.42), facet: c("#5a6068", 0.4), frame: c("#3b4046", 0.45), frontSkirt: c("#2f3236", 0.6), lampBox: c("#474c53", 0.45), guide: c("#e6c81e", 0.45),
    roof: c("#c4c9cc", 0.55), gutter: c("#a9afb3", 0.45), lettering: c("#f4f4f2"), faceNo: c("#f4f4f2"), sideNo: c("#f4f4f2"),
    grid: c("#8d9296", 0.6), doorLamp: c("#2440a8", 0.35), pictogram: c("#f1f2f2", 0.5), grip: c("#9a9ea1", 0.4),
  },
  bands: [[0, 9, "grey"]],
  roof: "roof", skirt: "grey",
  lodSideFields: {
    end: [{ d: [0, 5.05], bands: [[0, 9, "red"]] }, { d: [18.2, TIP_TO_END], bands: [[0, 9, "red"]] }],
    middle: [{ d: [0, 4.42], bands: [[0, 9, "red"]] }, { d: [MID_BODY - 4.42, MID_BODY], bands: [[0, 9, "red"]] }],
  },
};

/** Running numbers with their check digits: unit 095 and unit 310. */
const NUMBERS = {
  original: { motor: "4020 095-8", driving: "6020 095-3", middle: "7020 095-1" },
  red: { motor: "4020 310-1", driving: "6020 310-6", middle: "7020 310-4" },
};

function series(red: boolean): ShinkansenSeries {
  const scheme: CarScheme = { red, numbers: red ? NUMBERS.red : NUMBERS.original };
  return {
    // the driving trailer 6020 and the intermediate trailer 7020; the motor car below (leadEnd)
    endLength: END_LENGTH, midLength: MID_LENGTH, W, Y: FOOT + 0.02, S: GUTTER, C: CROWN, lean: 1, B: FOOT, A: FOOT + 0.01, arc: 5, bodyStep: 4,
    tiltSection: { wa: 1, wl: 1, roof: ROOF },
    reshape: (b) => raised(b), wholeSkirt: true,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(red, scheme.numbers.driving), ownCabCoupler: true,
    windows: [WIN], windowW: 1.12, pitch: 1.62, windowCornerR: 0.07, windowFrameMat: "sashBright",
    door: [DOOR[0], DOOR[1], DOOR_GLASS[0], DOOR_GLASS[1]], doorW: 0.877, doorGlassW: 0.31, drawDoor: drawDoor(red), noDoorStep: true,
    layout: { end: DRIVING, middle: MIDDLE }, ownNumbers: true,
    // the bogies 16.0 m apart, centred on each car
    bogieCentres: 16.0, endBogies: [at(TIP_TO_END / 2 - 8.0), at(TIP_TO_END / 2 + 8.0)], midBogies: [MID_BODY / 2 - 8.0, MID_BODY / 2 + 8.0],
    wheelR: TRAILER_GEAR.r, wheelbase: 2 * TRAILER_GEAR.half, drawBogie: drawBogie(TRAILER_GEAR),
    // the motor car leads and raises its pantograph
    endPantograph: "lead", minCars: 2, cars: [3],
    fittings: drawFittings(scheme, false),
    liveries: { original: ORIGINAL, trafficRed: TRAFFIC_RED },
    leadEnd: {
      // the motor car 4020: the crew door and one window ahead of the first door, the roof's cages, the motor bogies
      cabFace: face(red, scheme.numbers.motor),
      layout: { end: MOTOR, middle: MIDDLE },
      wheelR: MOTOR_GEAR.r, wheelbase: 2 * MOTOR_GEAR.half, drawBogie: drawBogie(MOTOR_GEAR),
      // the single-arm pantograph over the inner bogie
      pantographAt: at(PANTOGRAPH), pantographSeat: CROWN - 0.06, drawPantograph: pantograph,
      fittings: drawFittings(scheme, true),
      lodRoof: { d: [1.9, 18.9], hw: 0.95, y: [CROWN - 0.2, CROWN + 0.27], mat: "mesh" },
    },
    // in service: the motor car 62.4 t, the intermediate trailer 32 t (the driving trailer 33 t); 1,200 kW
    weight: { end: 62.4, middle: 32 }, power: 1200, maxspeed: 120,
  };
}

/** The unit in its delivery livery (the design's series: its game figures and parameters). */
export const OBB4020: ShinkansenSeries = series(false);
const OBB4020_RED: ShinkansenSeries = series(true);

export const OBB4020_PARAMS = seriesParams(OBB4020);
const seriesOf = (v?: ParamValues): ShinkansenSeries => (resolveParams(OBB4020_PARAMS, v).livery === "trafficRed" ? OBB4020_RED : OBB4020);

export function obb4020(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), OBB4020_PARAMS, v); }
export function obb4020Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), OBB4020_PARAMS, v); }

/**
 * The game's figures: the motor car (the default unit) 62.4 t with all four motors, 1,200 kW, 0.7 m/s2;
 * the intermediate trailer 32 t and unpowered; the trains 95.4 t (motor car and driving trailer) and
 * 127.4 t (three cars) with the motor car's 1,200 kW (de.wikipedia).
 */
export function obb4020Game(g: GameProperties): GameProperties {
  return {
    ...g, weight: 62.4, power: 1200, accel: 0.7,
    variants: g.variants?.map((v) => (v.params.unit === "middleCar" ? { ...v, weight: 32, power: 0 } : v.params.unit === "train" ? { ...v, weight: v.params.cars === "2" ? 95.4 : 127.4, power: 1200 } : v)),
  };
}

/** The design (generator/atUnits.ts lists it). */
export const OBB4020_DESIGN: ProceduralDesign = ((d) => ({ ...d, game: obb4020Game(d.game!) }))(seriesDesign("proc-vehicle-obb-4020", "OBB 4020", OBB4020, OBB4020_PARAMS, obb4020, obb4020Lod, "obb-4020", "uic"));
