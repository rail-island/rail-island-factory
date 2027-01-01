// The OBB 4010 "Transalpin" (proc-vehicle-obb-4010): the SGP six-car electric express unit of 1965 -
// 1978 (design Johann Benda) on the series kit (shinkansen.ts). The 4010 power car (16.82 m, Bo'Bo',
// 2,500 kW, no seats) leads, the 7010 intermediate cars (26.4 m) follow, the 6010 driving trailer
// (26.7 m) stands turned at the rear. Its cab end is drawn by atObb4010Nose.ts, the cars behind it by
// atObb4010Car.ts. Two liveries on two states of the same cars: blue and ivory as delivered, and the
// red and grey of the rebuild of the early 1990s. References in assets/obb-4010/ (SOURCES.md),
// lengths, weight and power from de.wikipedia "OBB 4010". See docs/models/austria-units.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { EMU_CATALOG, enumParam } from "./emuParts.ts";
import { BLUE, CROWN, EAVE, face, FOOT, GREY, GUTTER, JOIN, LINE, ROOF, TIP, W, WHITE } from "./atObb4010Nose.ts";
import { DOOR, DOOR_BLUE, DOOR_RED, drawBogie, drawDoor, drawFittings, layout, MIDDLE_LENGTH, MOTOR_GEAR, PANTOGRAPH, pantograph, POWER_LENGTH, raised, TRAILER_GEAR, TRAILER_LENGTH, WIN, type CarScheme } from "./atObb4010Car.ts";

const COMMON: Record<string, MaterialSpec> = {
  rubber: c("#1d1e20", 0.6), seam: c("#2c2d30", 0.6), steel: c("#4a4d50", 0.55), carbon: c("#232527", 0.7), under: c("#1f2124", 0.85), tread: c("#6a6e71", 0.6),
  sash: c("#dfe0dd", 0.35), handrail: c("#dcdcd7", 0.35), frameSilver: { color: "#aeb3b7", metallic: 0.75, roughness: 0.2 }, frame: c("#9da3a8", 0.4),
  lampRed: { color: "#b3221c", metallic: 0, roughness: 0.2, lamp: { role: "tail" } },
  bufferPlate: c("#2a2c2f", 0.75), fitting: c("#b9b9b2", 0.55), cock: c("#d9b526", 0.5), plough: c("#303338", 0.75), caseDark: c("#2b2e31", 0.8), caseGrey: c("#45494d", 0.75), horn: c("#9c3b36", 0.5),
  bogieFrame: c("#3a3d40", 0.8), boxLid: c("#55595c", 0.6), spring: c("#4d5154", 0.7), damper: c("#3f4346", 0.6), wheelWeb: c("#403c38", 0.75),
  grille: c("#1d1f22", 0.7), slat: c("#33373b", 0.6), slatted: c("#b0aa94", 0.6), slatGap: c("#5a5748", 0.7), classMark: c("#f2f2ee", 0.4),
  net: c("#3c3f42", 0.7), resistor: c("#1f2022", 0.85), resistorRack: c("#2f3235", 0.8), insulator: c("#5d3129", 0.5), insulatorDark: c("#3a2622", 0.6), insulatorGrey: c("#7d7c78", 0.5), busBar: c("#6b4a3c", 0.5), armRed: c("#8e2f29", 0.55), pantograph: c("#55504d", 0.6),
};

/** As delivered, in the ultramarine and ivory of the 1970s and 1980s with the Pflatsch: the lines under the window band sweep down to the face's ledge. */
const blueIvory = (number: string): ShinkansenLivery => ({
  title: "Blue, ivory", number,
  palette: {
    ...COMMON, blue: c("#27408f", 0.42), ivory: c("#e8e2cc", 0.45), roofI: c("#e1dbc5", 0.55), red: c("#cf2a24", 0.42), sill: c("#3b3e42", 0.75),
    emblem: c("#f0ede2", 0.4), faceNumber: c("#f0ede2", 0.4), sideNo: c("#2a2c30", 0.5), sideEmblem: c("#c9302b", 0.45), hood: c("#4a6296", 0.5), grilleLight: c("#a9adaf", 0.5), grilleGap: c("#6f7477", 0.65),
  },
  bands: [[0, LINE[0], "ivory"], [LINE[0], LINE[1], "blue"], [LINE[1], BLUE[0], "ivory"], [BLUE[0], BLUE[1], "blue"], [BLUE[1], 9, "ivory"]],
  roof: "roofI", skirt: "ivory",
  lodSides: [[0, FOOT, "ivory"], [FOOT, LINE[0], "ivory"], [LINE[0], LINE[1], "blue"], [LINE[1], BLUE[0], "ivory"], [BLUE[0], BLUE[1], "blue"], [BLUE[1], EAVE[0], "ivory"], [EAVE[0], 9, "blue"]],
});

/** The rebuild's scheme (Wolfgang Valousek): traffic red, the grey-white band through the lamps, the umbra grey window band from a leaning edge behind the cab. */
const trafficRed = (number: string, edge: readonly [number, number]): ShinkansenLivery => ({
  title: "Traffic red", number,
  palette: {
    ...COMMON, red: c("#cb2a20", 0.42), roofR: c("#bd2c24", 0.55), white: c("#dfdfd9", 0.45), umbra: c("#44474b", 0.45), sill: c("#3b3e42", 0.75),
    emblem: c("#efefeb", 0.4), faceNumber: c("#232528", 0.4), sideNo: c("#f2f2ee", 0.4), sideEmblem: c("#cb2a20", 0.45), hood: c("#85898b", 0.5),
  },
  bands: [[0, WHITE[0], "red"], [WHITE[0], WHITE[1], "white"], [WHITE[1], GREY[0], "red"], [GREY[0], GREY[1], "umbra"], [GREY[1], 9, "red"]],
  roof: "roofR", skirt: "red",
  endSweeps: [{ mat: "red", front: [[GREY[0], 0], [GREY[1], 0]], back: [[GREY[0], edge[0] - TIP], [GREY[1], edge[1] - TIP]] }],
});

/** Both states' running numbers as photographed: blue 4010 027-3 and 6010 012-0, red set 008. */
const NUMBERS = {
  blue: { power: "4010 027-3", driving: "6010 012-0" },
  red: { power: "4010 008-3", driving: "6010 008-8" },
};

const back = (length: number, from: number, pivot: number): readonly [number, number] => [pivot - from, length - pivot - from];

function series(red: boolean): ShinkansenSeries {
  const scheme: CarScheme = { red, numbers: red ? NUMBERS.red : NUMBERS.blue };
  return {
    // the driving trailer 6010 as the end car and the 7010 between; the power car below (leadEnd)
    endLength: TRAILER_LENGTH, midLength: MIDDLE_LENGTH, W, Y: FOOT + 0.02, S: GUTTER, C: CROWN, lean: 1, B: FOOT, A: FOOT + 0.01, arc: 8, bodyStep: 4,
    tiltSection: { wa: 1, wl: 1, roof: ROOF }, reshape: (b) => raised(b), wholeSkirt: true,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(red, scheme.numbers.driving),
    endCoupler: "buffers", bufferHeadShape: "rect", bufferGap: TIP, ownCabCoupler: true,
    windows: [WIN], windowW: 1.28, pitch: 2.11, windowCornerR: 0.07, windowFrameMat: red ? "rubber" : "sash",
    door: [DOOR[0], DOOR[1], WIN[0], WIN[1]], doorW: 1.0, doorGlassW: 0.5, drawDoor: drawDoor("middle", red), noDoorStep: true, ownNumbers: true,
    layout: { end: layout("driving", red), middle: layout("middle", red) },
    bogieCentres: 19.0, endBogies: [3.95 - JOIN, 22.95 - JOIN], midBogies: back(MIDDLE_LENGTH, 0.25, 3.7), wheelR: TRAILER_GEAR.r, wheelbase: 2 * TRAILER_GEAR.half, drawBogie: drawBogie(TRAILER_GEAR),
    endPantograph: "lead", cars: [4, 5, 6],
    fittings: drawFittings(scheme, false),
    liveries: { blueIvory: blueIvory(NUMBERS.blue.driving), trafficRed: trafficRed(NUMBERS.red.driving, [2.64, 3.02]) },
    leadEnd: {
      endLength: POWER_LENGTH, cabFace: face(red, scheme.numbers.power),
      layout: { end: layout("power", red), middle: layout("middle", red) },
      door: red ? [DOOR_RED[0], DOOR_RED[1], WIN[0], WIN[1]] : [DOOR_BLUE[0], DOOR_BLUE[1], WIN[0], WIN[1]], drawDoor: drawDoor("power", red), windowFrameMat: "sash",
      bogieCentres: 8.6, endBogies: [POWER_LENGTH / 2 - 4.3 - JOIN, POWER_LENGTH / 2 + 4.3 - JOIN], wheelR: MOTOR_GEAR.r, wheelbase: 2 * MOTOR_GEAR.half, drawBogie: drawBogie(MOTOR_GEAR),
      pantographAt: PANTOGRAPH - JOIN, pantographSeat: CROWN - 0.05, drawPantograph: pantograph,
      fittings: drawFittings(scheme, true),
      lodRoof: { d: [2.3 - TIP, 8.5 - TIP], hw: 0.94, y: [CROWN - 0.2, 4.05], mat: "hood" },
      liveries: { blueIvory: blueIvory(NUMBERS.blue.power), trafficRed: trafficRed(NUMBERS.red.power, [2.42, 2.76]) },
    },
    weight: { end: 43, middle: 44 }, power: 2500, maxspeed: 150,
  };
}

/** The unit in its delivery state (the design's series: its game figures and parameters) and rebuilt. */
export const OBB4010: ShinkansenSeries = series(false);
const OBB4010_RED: ShinkansenSeries = series(true);
/** The lone driving trailer: the series' end car without the power car's fields, no pantograph. */
const lone = (s: ShinkansenSeries): ShinkansenSeries => ({ ...s, leadEnd: undefined, endPantograph: undefined, traction: "none" });
const TRAILER = lone(OBB4010), TRAILER_RED = lone(OBB4010_RED);

const P = seriesParams(OBB4010);
const POWER_WEIGHT = 64;

/** The design's parameters: the power car first (it leads and is the catalog's picture). */
export const OBB4010_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { powerCar: "Power car", middleCar: "Middle car", endCar: "Driving trailer", train: "Full train" }),
  ...P.filter((p) => p.name !== "unit"),
];

/** The series' own selection for a design selection, and the series that builds it. */
function seriesOf(v?: ParamValues): [ShinkansenSeries, ParamValues] {
  const p = resolveParams(OBB4010_PARAMS, v), red = p.livery === "trafficRed";
  const rest: ParamValues = { livery: p.livery!, ...(p.unit === "train" ? { cars: p.cars! } : {}) };
  if (p.unit === "powerCar") return [red ? OBB4010_RED : OBB4010, { ...rest, unit: "endCar" }];
  if (p.unit === "endCar") return [red ? TRAILER_RED : TRAILER, { ...rest, unit: "endCar" }];
  return [red ? OBB4010_RED : OBB4010, { ...rest, unit: p.unit! }];
}

export function obb4010(v?: ParamValues): MeshBuilder { const [s, p] = seriesOf(v); return buildSeries(s, P, p); }
export function obb4010Lod(v?: ParamValues): MeshBuilder { const [s, p] = seriesOf(v); return buildSeriesLod(s, P, p); }

/** Weight and power of every car and train length, in every livery. */
function game(): GameProperties {
  const cars = OBB4010_PARAMS.find((p) => p.name === "cars")!, liveries = OBB4010_PARAMS.find((p) => p.name === "livery")!;
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const lv of liveries.values.map((x) => x.value)) {
    const base: ParamValues = lv === liveries.default ? {} : { livery: lv };
    variants.push({ params: { ...base, unit: "middleCar" }, weight: OBB4010.weight.middle, power: 0 });
    variants.push({ params: { ...base, unit: "endCar" }, weight: OBB4010.weight.end, power: 0 });
    for (const n of cars.values.map((x) => Number(x.value)))
      variants.push({ params: { ...base, unit: "train", ...(String(n) === cars.default ? {} : { cars: String(n) }) }, weight: POWER_WEIGHT + (n - 2) * OBB4010.weight.middle + OBB4010.weight.end });
  }
  return { weight: POWER_WEIGHT, power: OBB4010.power, maxspeed: OBB4010.maxspeed, accel: null, variants };
}

export const OBB4010_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-4010", title: "OBB 4010 Transalpin", build: obb4010, buildLod: obb4010Lod, params: OBB4010_PARAMS,
  lodTriangles: 500, game: game(), catalog: EMU_CATALOG, references: "obb-4010",
};
