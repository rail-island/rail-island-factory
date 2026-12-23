// The DJJ1 "Blue Arrow" (Lanjian; Zhuzhou Electric Locomotive Works with Changchun car works, 2000):
// China's first 200 km/h push-pull set, eight built for the Guangzhou - Shenzhen line (later Shaoguan -
// Pingshi and the Chengdu bureau's lines), retired in 2012. One streamlined Bo-Bo power car (4,800 kW,
// 78 t) leads five coaches and a driving trailer with the same rounded nose at the other end. Drawn on
// the series kit's cars (shinkansen.ts) like the CR200J: the noses of cnBlueArrowNose.ts, the sides,
// roofs, skirts and bogies of cnBlueArrowCar.ts, the paint and the formation here. The coaches and the
// driving trailer are one series (`BLUE_ARROW`, unwired), the power car its lead car (`leadCar`).
// Measured from the photographs in assets/cr-blue-arrow/ (SOURCES.md).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { MaterialSpec } from "./meshCore.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { enumParam } from "./emuParts.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { drawBlueArrowNose, JOIN, JOIN_TOP, LINE, SECTION } from "./cnBlueArrowNose.ts";
import { carFittings, COACH_BOGIE, COACH_DOORS, COACH_WINDOWS, DOOR_W, drawCoachBogie, drawPowerBogie, PANTOGRAPH, POWER_BOGIE, POWER_BOGIES, SIDE_BANDS, TRAILER_BOGIES, TRAILER_DOORS, TRAILER_WINDOWS, WINDOW_Y } from "./cnBlueArrowCar.ts";

/** The number a cab car carries in red under its cab's window: the photographed power car, the set for the driving trailer. */
const POWER_NUMBER = "DJJ1-0007A";
const SET_NUMBER = "DJJ1-0007";

/**
 * A nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its
 * own: the round bumper, the straight rise past the lamps and the windscreen, the round crown.
 */
const face = (number: string): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 5.6, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[SECTION.B, JOIN], [JOIN_TOP, JOIN]], corner: [[SECTION.B, 0.5], [JOIN_TOP, 0.5]], rows: [SECTION.B, JOIN_TOP],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.9, y: [2.65, 3.25] },
  fittings: (m, n) => drawBlueArrowNose(m, (d) => n.s.e * (n.s.xTip - d), number),
  lod: {
    profile: [[SECTION.B, 0.02], [1.15, 0.06], [1.8, 1], [2.55, 1.9], [3.35, 2.98], [3.75, 3.75], [JOIN_TOP, JOIN]],
    corner: [[SECTION.B, 0.9], [JOIN_TOP, 0.9]], cornerDepth: [[SECTION.B, 1.6], [1.8, 1.7], [2.55, 1.7], [3.35, 1.5], [3.75, 0.9], [JOIN_TOP, 0.05]],
    rows: [SECTION.B, 1.15, 1.8, 2.55, 3.35, 3.75, JOIN_TOP],
  },
  lodBands: [[0, 1.15, "teal"], [1.15, 2.55, "body"], [2.55, 9, "canopy"]],
});
/** The cab face of the power car; the driving trailer's differs in its number. */
export const BLUE_ARROW_FACE: SeriesCabFace = face(POWER_NUMBER);

// ---------------------------------------------------------------------------
// The livery

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });

/**
 * The Guangshen sets' paint: silver white, a broad navy band along every car with the grey under it;
 * on the cab cars the band sweeps down the nose's flanks to the coupler hatch, where a teal line
 * carries it round the bumper; the blue-grey canopy dipping round the windscreens in a bowl and running
 * back over the crown; the coaches' long dark window band.
 */
const livery = (number: string): ShinkansenLivery => ({
  title: "Blue Arrow", number,
  palette: {
    body: c("#e6e8ea", 0.38), lower: c("#858b91", 0.5), navy: c("#27378a", 0.38), teal: c("#1f9aa8", 0.38), canopy: c("#7b8894", 0.35), dark: c("#39454b", 0.3),
    clearPane: pane("#43525a"), glass: pane("#5a6b74", 0.1), lampLens: pane("#5d6870", 0.1), lampRim: c("#1b1e21", 0.4), lampBowl: c("#8c949b", 0.3), mesh: c("#a9aeb2", 0.55),
    lampHead: { color: "#f4f3e6", roughness: 0.12, lamp: { role: "head" } }, lampCore: { ...c("#b7aca6", 0.15), lamp: { role: "tail" } },
    emblemGrey: c("#58667a", 0.4), numberRed: c("#c0282d", 0.4), logoRed: c("#c0282d", 0.4), lettering: c("#2a2f36", 0.4), wiperArm: c("#14171a", 0.5),
    seam: c("#4a5057", 0.55), roofSeam: c("#74787b", 0.6), slot: c("#24282c", 0.6), steel: c("#b4b9bc", 0.35), rubber: c("#191c1f", 0.7),
    roofG: c("#8e969d", 0.55), louvreBar: c("#75808a", 0.55), louvreDark: c("#33393e", 0.7), equipment: c("#a3abb1", 0.5), busbar: c("#a02c2e", 0.45), pantograph: c("#a02c2e", 0.45), insulator: c("#42383a", 0.45),
    plough: c("#747c83", 0.55), under: c("#26292c", 0.85), bellows: c("#1b1d1f", 0.85), bogieFrame: c("#404447", 0.7), axleBox: c("#4d5256", 0.65), spring: c("#3a3e41", 0.7), rubberSpring: c("#17181a", 0.9), damper: c("#7d8387", 0.5), wheel: c("#5f5a52", 0.6), tread: c("#4a4743", 0.5),
  },
  bands: SIDE_BANDS, doors: SIDE_BANDS, roof: "roofG", skirt: "lower",
  lodSides: [[0, LINE[0], "lower"], [LINE[0], LINE[1], "navy"], [LINE[1], 9, "body"]],
});

// ---------------------------------------------------------------------------
// The cars

/** The power car 20.5 m over the couplers, the driving trailer 25.325 m (published), a coach 25.5 m. */
const POWER_LENGTH = 20.5;
const TRAILER_LENGTH = 25.325;
const COACH_LENGTH = 25.5;
/** The roofs: the power car's 3.95 m high, the coaches' 4.05 m. */
const POWER_C = JOIN_TOP;
const COACH_C = 4.05;

const body: Pick<ShinkansenSeries, "W" | "Y" | "S" | "lean" | "B" | "A" | "arc" | "tiltSection" | "nose" | "windscreen" | "lamps" | "wholeSkirt" | "jointShroudProfile"> = {
  W: SECTION.W, Y: SECTION.Y, S: SECTION.S, lean: SECTION.lean, B: SECTION.B, A: SECTION.A, arc: SECTION.arc,
  tiltSection: { wa: SECTION.wa / SECTION.W, wl: SECTION.wl / SECTION.W, roofPower: SECTION.roofPower, foldLower: true },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], wholeSkirt: true,
  // black bellows close the whole section, a little inside the sides
  jointShroudProfile: [[-1.42, 1], [1.42, 1], [1.44, 3.4], [1.24, 3.72], [0.8, 3.86], [-0.8, 3.86], [-1.24, 3.72], [-1.44, 3.4]],
};

/**
 * The power car: the cab, one crew door 6.1 m behind the tip, plain sides with the company's name,
 * louvres along both roof edges, two single-arm pantographs (the rear one raised), Bo-Bo bogies on
 * 1.05 m wheels, 2.92 m wheelbase.
 */
export const POWER: ShinkansenSeries = {
  ...body, endLength: POWER_LENGTH, midLength: COACH_LENGTH, C: POWER_C, cabFace: BLUE_ARROW_FACE,
  windows: [WINDOW_Y], windowW: 1.33, pitch: 1.845, door: [1.02, 3.3, 2.15, 3.1], doorW: DOOR_W,
  endSides: { windows: [], doors: [] },
  endBogies: [POWER_BOGIES[0] - JOIN, POWER_BOGIES[1] - JOIN], bogieCentres: POWER_BOGIES[1] - POWER_BOGIES[0], wheelR: POWER_BOGIE.r, wheelbase: 2 * POWER_BOGIE.half, drawBogie: drawPowerBogie,
  endPantograph: "lead", pantographAt: PANTOGRAPH,
  // small, over the band at the car's rear
  numberAt: [6.4, 1.8, 0.1],
  fittings: (m, _b, X, car) => carFittings(m, X, "power", POWER_C, car),
  lodEndPatches: [{ d: [0.5, 3.1], hw: 1.15, y: [0.2, SECTION.B], mat: "lower" }, { d: [8.55, 12.9], hw: 1.45, y: [0.28, SECTION.B], mat: "lower" }],
  liveries: { blueArrow: livery(POWER_NUMBER) },
  weight: { end: 78, middle: 45 }, power: 4800, maxspeed: 200,
};

/**
 * The coaches and the driving trailer (Changchun; the series the design builds): 25.5 m coaches with a
 * door at each end and one long dark band of windows, nine of them 1.33 m wide; the driving trailer with
 * the power car's nose, a crew door, two windows, a passenger door, the long band and the rear door.
 */
export const BLUE_ARROW: ShinkansenSeries = {
  ...body, endLength: TRAILER_LENGTH, midLength: COACH_LENGTH, C: COACH_C, cabFace: face(SET_NUMBER), endCrown: [[0, JOIN_TOP], [0.6, 4.02], [1.2, COACH_C]], endCrownStep: 0.6,
  windows: [WINDOW_Y], windowW: 1.33, pitch: 1.845, windowCornerR: 0.09, door: [1.02, 3.3, 2.15, 3.1], doorW: DOOR_W, doorGlassW: 0.42, doorGlassR: 0.18,
  layout: {
    end: { doors: [[...TRAILER_DOORS[0]!, -1], [...TRAILER_DOORS[1]!, -1], [...TRAILER_DOORS[2]!, 1]], windows: TRAILER_WINDOWS },
    middle: { doors: [[...COACH_DOORS[0]!, -1], [...COACH_DOORS[1]!, 1]], windows: COACH_WINDOWS },
  },
  endBogies: [TRAILER_BOGIES[0] - JOIN, TRAILER_BOGIES[1] - JOIN], bogieCentres: 18.0, wheelR: COACH_BOGIE.r, wheelbase: 2 * COACH_BOGIE.half, drawBogie: drawCoachBogie,
  numberAt: [-7.4, 1.83, 0.1],
  traction: "none", cars: [3, 4, 5, 6, 7], leadCar: POWER,
  fittings: (m, _b, X, car) => carFittings(m, X, "coach", COACH_C, car),
  lodEndPatches: [{ d: [0.5, 3.1], hw: 1.15, y: [0.2, SECTION.B], mat: "lower" }, { d: [7.1, 19.3], hw: 1.45, y: [0.3, SECTION.B], mat: "lower" }],
  lodMiddleRoofBlocks: [{ d: [5.95, 18.2], hw: 1.45, y: [0.3, SECTION.B], mat: "lower" }],
  liveries: { blueArrow: livery(SET_NUMBER) },
  weight: { end: 47, middle: 45 }, power: 0, maxspeed: 200,
};

// ---------------------------------------------------------------------------
// The design

/** The train lengths: the power car, one coach and the driving trailer up to the set's seven cars (four the default). */
export const BLUE_ARROW_CARS: readonly number[] = [3, 4, 5, 6, 7];

/** The cars: the power car (the default, the train's locomotive), a coach, the driving trailer, the train. */
export const BLUE_ARROW_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "Power car", middleCar: "Coach", drivingTrailer: "Driving trailer", train: "Full train" }),
  { ...enumParam("cars", "Cars", Object.fromEntries(BLUE_ARROW_CARS.map((n) => [String(n), `${n} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
];

/** Which series builds a selection, and the values its own build reads. */
function pick(v?: ParamValues): { s: ShinkansenSeries; values: ParamValues } {
  const p = resolveParams(BLUE_ARROW_PARAMS, v);
  if (p.unit === "endCar") return { s: POWER, values: { ...p, unit: "endCar" } };
  return { s: BLUE_ARROW, values: { ...p, unit: p.unit === "drivingTrailer" ? "endCar" : p.unit! } };
}

export function blueArrow(v?: ParamValues): MeshBuilder {
  const { s, values } = pick(v);
  return buildSeries(s, BLUE_ARROW_PARAMS, values);
}
export function blueArrowLod(v?: ParamValues): MeshBuilder {
  const { s, values } = pick(v);
  return buildSeriesLod(s, BLUE_ARROW_PARAMS, values);
}

/** The game's figures: the power car 78 t and 4,800 kW, a coach 45 t, the driving trailer 47 t; a train adds them up. */
function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [
    { params: { unit: "middleCar" }, weight: BLUE_ARROW.weight.middle, power: 0 },
    { params: { unit: "drivingTrailer" }, weight: BLUE_ARROW.weight.end, power: 0 },
  ];
  for (const n of BLUE_ARROW_CARS)
    variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" }, weight: POWER.weight.end + (n - 2) * BLUE_ARROW.weight.middle + BLUE_ARROW.weight.end, power: POWER.power });
  return { weight: POWER.weight.end, power: POWER.power, maxspeed: 200, accel: null, variants };
}

export const BLUE_ARROW_DESIGN = (build: (v?: ParamValues) => MeshBuilder, lod: (v?: ParamValues) => MeshBuilder): ProceduralDesign => ({
  ...seriesDesign("proc-vehicle-cr-blue-arrow", "DJJ1 Blue Arrow", POWER, BLUE_ARROW_PARAMS, build, lod, "cr-blue-arrow", "us"),
  game: game(),
});
