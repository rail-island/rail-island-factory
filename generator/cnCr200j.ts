// The Fuxing CR200J "Green Giant" (CRRC, 2019): a power-car train for 160 km/h on the conventional
// lines - one locomotive-like power car (FXD1-J, FXD3-J), the unpowered coaches and, in the short
// sets (Mc + 7T + Tc), a control car with the same nose at the other end. Drawn on the series kit's
// cars (shinkansen.ts): the noses of cnCr200jNose.ts, the sides, roofs, underframes and bogies of
// cnCr200jCar.ts, the paint and the formation here. The two liveries are two real versions of the
// train: the green sets the first (CR200J-A, slab-sided, 3.105 m wide), the white sets the third
// (CR200J-C of 2023, drum-bodied, with a rounder face), so each has series of its own: the power
// car's, and the coaches' and the control car's led by it (`leadCar`). Matched to the photographs in
// assets/cr-cr200j/ (SOURCES.md). See docs/models/china-units.md ("The CR200J's body").
//
// Heights over the rail, d behind the body's front end (6.15 m behind the tip on an end car).

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { enumParam } from "./emuParts.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BAND, drawCr200jNose, FOOT, JOIN, JOIN_TOP, LINE, SECTION, type Version } from "./cnCr200jNose.ts";
import { carBands, carFittings, COACH_BOGIE, COACH_DOORS, COACH_WINDOWS, CONTROL_DOORS, CONTROL_WINDOWS, DOOR_W, drawCoachBogie, drawPowerBogie, PANTOGRAPH, POWER_BOGIE, POWER_BOGIES, WINDOW_Y } from "./cnCr200jCar.ts";

/**
 * A nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its
 * own: the deep round chin, the straight rise over the hatch and the windscreen, the round crown.
 */
const face = (v: Version, lod: NonNullable<SeriesCabFace["lod"]>, lodBands: SeriesCabFace["lodBands"], y: Pt): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 11.0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[FOOT, JOIN], [JOIN_TOP, JOIN]], corner: [[FOOT, 0.5], [JOIN_TOP, 0.5]], rows: [FOOT, JOIN_TOP],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.9, y },
  fittings: (m, n) => drawCr200jNose(m, (d) => n.s.e * (n.s.xTip - d), v),
  lod, lodBands,
});
export const CR200J_FACE: SeriesCabFace = face("A", {
  profile: [[0.42, 0.55], [0.8, 0.05], [1.05, 0], [1.45, 0.25], [2.03, 1.2], [3.2, 2.6], [3.79, 3.7], [4.14, 4.7], [JOIN_TOP, JOIN]],
  corner: [[0.42, 0.8], [JOIN_TOP, 0.75]], cornerDepth: [[0.42, 2.0], [1.05, 2.6], [2.03, 2.6], [3.2, 2.2], [3.79, 1.4], [4.14, 0.8], [JOIN_TOP, 0.05]],
  rows: [0.42, 0.8, 1.05, 1.45, 2.03, 3.2, 3.79, 4.14, JOIN_TOP],
}, [[0, 0.8, "chinG"], [0.8, 1.45, "body"], [1.45, 9, "mask"]], [2.75, 3.5]);
const FACE_C: SeriesCabFace = face("C", {
  profile: [[0.42, 0.55], [0.7, 0.08], [0.9, 0], [1.42, 0.27], [2.18, 1.46], [3.18, 2.9], [3.67, 3.9], [4.05, 4.9], [JOIN_TOP, JOIN]],
  corner: [[0.42, 0.85], [JOIN_TOP, 0.85]], cornerDepth: [[0.42, 2.0], [0.9, 2.6], [2.18, 2.8], [3.18, 2.2], [3.67, 1.4], [4.05, 0.8], [JOIN_TOP, 0.05]],
  rows: [0.42, 0.7, 0.9, 1.42, 2.18, 3.18, 3.67, 4.05, JOIN_TOP],
}, [[0, 0.7, "chinG"], [0.7, 0.9, "green"], [0.9, 1.42, "body"], [1.42, 2.3, "chin"], [2.3, 9, "mask"]], [2.65, 3.4]);

// ---------------------------------------------------------------------------
// Liveries

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });
/** The palette both liveries share: glass, lamps, joints, the grey running gear, the roof gear. */
const common = (): ShinkansenLivery["palette"] => ({
  cabGlass: pane("#0e1419"), clearPane: pane("#5f7280"), cabPane: pane("#4a5963"), glass: pane("#43515b", 0.1),
  lampLens: c("#59636c", 0.1), lampRim: c("#17191b", 0.4), roofLamp: c("#c9d0d5", 0.12), lampCore: { ...c("#a9b5c0", 0.15), lamp: { role: "tail" } }, lampHead: { color: "#f3f6fb", roughness: 0.12, lamp: { role: "head" } },
  seam: c("#1d2422", 0.5), roofSeam: c("#5c6165", 0.6), slot: c("#141618", 0.6), steel: c("#b4b9bc", 0.35), wiperArm: c("#101214", 0.5), crWhite: c("#f6f6f4", 0.4), white: c("#fbfbfa"),
  skirtG: c("#666d71", 0.6), chinG: c("#454a4e", 0.5), fairing: c("#b9bbb7", 0.55), skirtSeam: c("#33373a", 0.6), plough: c("#8b9297", 0.45), under: c("#26292c", 0.85), bogieFrame: c("#4c5155", 0.7), axleBox: c("#62686c", 0.65), spring: c("#3a3e41", 0.7), rubberSpring: c("#17181a", 0.9), damper: c("#7d8387", 0.5), wheel: c("#5f5a52", 0.6), tread: c("#4a4743", 0.5),
  equipment: c("#8b9194", 0.5), busbar: c("#b08a5a", 0.4), pantograph: c("#8e2a2d", 0.5), insulator: c("#6b2a2a", 0.4), louvreDark: c("#1f2523", 0.7), display: c("#120f0d", 0.3), displayText: c("#f07a1e", 0.4), bellows: c("#1f2224", 0.85), rubber: c("#17191b", 0.7),
});

/**
 * The first version's "Green Giant": bright green, the dark window band with a yellow line under it
 * on every car; behind the cab the line runs forward to a point under the cab window and hooks back
 * over the band's arched front in a thin tip; graphite chin, eyes and canopy on the nose.
 */
const green = (number: string): ShinkansenLivery => ({
  title: "Green Giant", number,
  palette: { ...common(), body: c("#1fa24a", 0.35), dark: c("#2a2d33", 0.25), yellow: c("#f3ca2a"), mask: c("#474c55", 0.3), chin: c("#4a5059", 0.3), frame: c("#43484f", 0.3), roofG: c("#a3a6a3", 0.6), emblem: c("#d9702c", 0.4), nameInk: c("#1b1d1f"), lettering: c("#f3c01c", 0.4), louvreBar: c("#1fa24a", 0.4) },
  bands: [[0, 9, "body"]], doors: carBands("yellow", false),
  roof: "roofG", skirt: "body", lodSides: [[0, LINE[0], "body"], [LINE[0], LINE[1], "yellow"], [LINE[1], BAND[0], "body"], [BAND[0], BAND[1], "dark"], [BAND[1], 9, "body"]],
});

/**
 * The third version's white sets: white, a deep green window band with a red line under it and a
 * green line along the foot; behind the cab the red line rises in a wave with a second one over it,
 * green round the cab window parted from the band by a white slash, the low green line arched over
 * the leading bogie and wrapped round the nose, the deep green front, the grey canopy.
 */
const white = (number: string): ShinkansenLivery => ({
  title: "White and red", number,
  palette: { ...common(), clearPane: pane("#46545f"), body: c("#f1f2f1", 0.35), dark: c("#0b6a35", 0.3), green: c("#0c6e37", 0.35), red: c("#a81e25"), mask: c("#4b5157", 0.32), chin: c("#0c6e37", 0.28), roofG: c("#5b6167", 0.55), fairing: c("#666c72", 0.55), emblem: c("#c79a3a", 0.35), nameInk: c("#c89a34", 0.4), lettering: c("#24272a", 0.4), louvreBar: c("#8d8a82", 0.5) },
  bands: [[0, SECTION.C.A, "green"], [SECTION.C.A, 9, "body"]], endBands: [[0, 9, "body"]], doors: carBands("red", "green"),
  roof: "roofG", skirt: "green", lodSides: [[0, SECTION.C.A, "green"], [SECTION.C.A, LINE[0], "body"], [LINE[0], LINE[1], "red"], [LINE[1], BAND[0], "body"], [BAND[0], BAND[1], "dark"], [BAND[1], 9, "body"]],
});

// ---------------------------------------------------------------------------
// The cars

/** The power car 20.0 m over its coupler, a coach 25.5 m, the control car 27.955 m (published). */
const POWER_LENGTH = 20.0;
const COACH_LENGTH = 25.5;
const CONTROL_LENGTH = 27.955;
/** The roofs: the power car's 4.33 m high, the coaches' 4.433 m. */
const POWER_C = 4.33;
const COACH_C = 4.43;

const body = (v: Version): Pick<ShinkansenSeries, "W" | "Y" | "S" | "lean" | "B" | "A" | "arc" | "tiltSection" | "nose" | "windscreen" | "lamps" | "cabFace" | "wholeSkirt"> => {
  const b = SECTION[v];
  return { W: b.W, Y: b.Y, S: b.S, lean: b.lean, B: b.B, A: b.A, arc: b.arc, tiltSection: { wa: b.wa / b.W, wl: b.wl / b.W, roofPower: b.roofPower, foldLower: true }, nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: v === "A" ? CR200J_FACE : FACE_C, wholeSkirt: true };
};

/**
 * The power car: the cab, the machine room's plain sides with one crew door between tall handrails,
 * louvres along the roof's edges, two single-arm pantographs (the rear one raised), Bo-Bo bogies on
 * 1.25 m wheels, 2.8 m wheelbase.
 */
const powerCar = (v: Version, liveries: Record<string, ShinkansenLivery>): ShinkansenSeries => ({
  ...body(v), endLength: POWER_LENGTH, midLength: COACH_LENGTH, C: POWER_C, endCrown: [[0, JOIN_TOP], [0.6, POWER_C]], endCrownStep: 0.3,
  windows: [WINDOW_Y], windowW: 1.08, pitch: 1.757, door: [SECTION[v].A + 0.02, 3.42, 2.17, 3.12], doorW: DOOR_W,
  endSides: { windows: [], doors: [] },
  endBogies: [POWER_BOGIES[v][0] - JOIN, POWER_BOGIES[v][1] - JOIN], bogieCentres: POWER_BOGIES[v][1] - POWER_BOGIES[v][0], wheelR: POWER_BOGIE.r, wheelbase: 2 * POWER_BOGIE.half, drawBogie: drawPowerBogie,
  endPantograph: "lead", pantographAt: PANTOGRAPH,
  // behind the crew door, under the line
  numberAt: v === "A" ? [-2.5, 1.5, 0.15] : [-3.2, 1.5, 0.15],
  fittings: (m, _b, X, car) => carFittings(m, X, v, "power", POWER_C, car),
  liveries, weight: { end: 84, middle: 45 }, power: 5600, maxspeed: 160,
});

/**
 * The coaches and the control car: 25.5 m seat coaches with a door at each end, a small window
 * beside each vestibule and nine wide ones; the control car 27.955 m with the power car's nose, the
 * band's blank arch, the front door 10.3 m behind the tip, seven wide windows and a small one.
 */
const coaches = (v: Version, lead: ShinkansenSeries, liveries: Record<string, ShinkansenLivery>): ShinkansenSeries => ({
  ...body(v), endLength: CONTROL_LENGTH, midLength: COACH_LENGTH, C: COACH_C, endCrown: [[0, JOIN_TOP], [0.6, 4.37], [1.3, 4.415], [2, COACH_C]], endCrownStep: 0.5,
  windows: [WINDOW_Y], windowW: 1.08, pitch: 1.757, windowCornerR: 0.07, door: [SECTION[v].A + 0.02, 3.42, 2.17, 3.12], doorW: DOOR_W, doorGlassW: 0.4, doorGlassR: 0.2,
  layout: {
    end: { doors: [[...CONTROL_DOORS[0]!, 1], [...CONTROL_DOORS[1]!, -1]], windows: CONTROL_WINDOWS },
    middle: { doors: [[...COACH_DOORS[0]!, 1], [...COACH_DOORS[1]!, -1]], windows: COACH_WINDOWS },
  },
  endBogies: [7.6 - JOIN, 24.1 - JOIN], bogieCentres: 18.0, wheelR: COACH_BOGIE.r, wheelbase: 2 * COACH_BOGIE.half, drawBogie: drawCoachBogie,
  // dark bellows close the whole section, a little inside the sides
  jointShroudProfile: [[-1.42, 1.2], [1.42, 1.2], [1.44, 3.6], [1.24, 4.02], [0.8, 4.22], [-0.8, 4.22], [-1.24, 4.02], [-1.44, 3.6]],
  numberAt: [8.3, 1.45, 0.13],
  traction: "none", cars: [4, 5, 6, 7, 8], leadCar: lead,
  fittings: (m, _b, X, car) => carFittings(m, X, v, "coach", COACH_C, car),
  liveries, weight: { end: 47, middle: 45 }, power: 0, maxspeed: 160,
});

/** Each livery's own series: the green sets are the first version, the white ones the third (`liveries` names both, so that every key exists on either). */
const POWER_LIVERIES = { green: green("FXD1-J0010"), whiteRed: white("FXD3-J0271") };
const COACH_LIVERIES = { green: green("CR200J-1009"), whiteRed: white("CR200J-1009") };
export const POWER: ShinkansenSeries = powerCar("A", POWER_LIVERIES);
const POWER_WHITE: ShinkansenSeries = powerCar("C", POWER_LIVERIES);
export const CR200J: ShinkansenSeries = coaches("A", POWER, COACH_LIVERIES);
const CR200J_WHITE: ShinkansenSeries = coaches("C", POWER_WHITE, COACH_LIVERIES);

// ---------------------------------------------------------------------------
// The design

/** The train lengths: the power car, one coach and the driving trailer up to eight cars (four the default). */
export const CR200J_CARS: readonly number[] = [3, 4, 5, 6, 7, 8];

/** The cars: the power car (the default, the train's locomotive), a coach, the driving trailer, the train. */
export const CR200J_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "Power car", middleCar: "Coach", drivingTrailer: "Driving trailer", train: "Full train" }),
  { ...enumParam("cars", "Cars", Object.fromEntries(CR200J_CARS.map((n) => [String(n), `${n} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
  enumParam("livery", "Livery", { green: "Green Giant", whiteRed: "White and red" }),
];

/** Which series builds a selection, and the values its own build reads. */
function pick(v?: ParamValues): { s: ShinkansenSeries; values: ParamValues } {
  const p = resolveParams(CR200J_PARAMS, v);
  const drum = p.livery === "whiteRed";
  if (p.unit === "endCar") return { s: drum ? POWER_WHITE : POWER, values: { ...p, unit: "endCar" } };
  return { s: drum ? CR200J_WHITE : CR200J, values: { ...p, unit: p.unit === "drivingTrailer" ? "endCar" : p.unit! } };
}

export function cr200j(v?: ParamValues): MeshBuilder {
  const { s, values } = pick(v);
  return buildSeries(s, CR200J_PARAMS, values);
}
export function cr200jLod(v?: ParamValues): MeshBuilder {
  const { s, values } = pick(v);
  return buildSeriesLod(s, CR200J_PARAMS, values);
}

/** The game's figures: the power car 84 t and 5,600 kW, a coach 45 t, the driving trailer 47 t; a train adds them up. */
function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const livery of ["green", "whiteRed"]) {
    const base: ParamValues = livery === "green" ? {} : { livery };
    variants.push({ params: { ...base, unit: "middleCar" }, weight: CR200J.weight.middle, power: 0 });
    variants.push({ params: { ...base, unit: "drivingTrailer" }, weight: CR200J.weight.end, power: 0 });
    for (const n of CR200J_CARS)
      variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), ...base, unit: "train" }, weight: POWER.weight.end + (n - 2) * CR200J.weight.middle + CR200J.weight.end, power: POWER.power });
  }
  return { weight: POWER.weight.end, power: POWER.power, maxspeed: 160, accel: null, variants };
}

export const CR200J_DESIGN = (build: (v?: ParamValues) => MeshBuilder, lod: (v?: ParamValues) => MeshBuilder): ProceduralDesign => ({
  ...seriesDesign("proc-vehicle-cr-cr200j", "Fuxing CR200J", POWER, CR200J_PARAMS, build, lod, "cr-cr200j", "us"),
  game: game(),
});
