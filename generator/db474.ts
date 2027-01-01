// DB class 474 / 874 (LHB, now Alstom, and ABB Henschel / Adtranz; ordered 1994, built 1996 - 2001):
// the three-car electric unit of the Hamburg S-Bahn's fourth generation, fed at 1,200 V DC from a
// side-contact conductor rail. Drawn on the series kit (shinkansen.ts) with its own cab face
// (db474Face.ts) and its own section, doors, roof, skirt and bogies (db474Car.ts). The formation is
// end car 474 - middle car 874 - end car 474, Bo'Bo' + 2'2' + Bo'Bo': only the end cars are motored.
// Three double plug doors a side on every car.
//
// One design `proc-vehicle-db-474`: the end car (the default), the middle car, or the whole unit
// (always three cars); its `system`:
// - `single`: the 474.0 / 474.1 / 474.2 of the conductor rail alone, as unit 054 (474 554-3 leading, 874 054-0);
// - `dual`: the 474.3 (2006 - 2007, nine new and 33 rebuilt units) for the line to Stade, as unit 126
//   (photo-27-06-15-stade-474-126-...), its middle car carrying a single-arm pantograph in a well over
//   one end and the 15 kV equipment in a well over the other (photo-phb-dt-8160-s-bahn, photo-sbahnpantograph).
// One livery: traffic red with white doors, a ribbed grey roof between slanted red shoulders, a white
// stripe over the windows and a white bottom band over the grey skirt; the original face, not the
// "474 Plus" one.
//
// Published figures (assets/db-474/SOURCES.md): 65.56 m over the couplers for the unit, 3,008 mm
// wide, 3,720 mm high, floor 1,035 mm, bogie centres 16.19 m (end car) and 13.28 m (middle car),
// wheelbase 2.3 m (end car) and 1.8 m (middle car), motored wheels 855 mm, 8 traction motors,
// 920 kW, 100 km/h, 100 t empty (474.1; 106 t the 474.3), 208 seats and 306 standing. The car
// lengths (23.44 m an end car, 18.68 m the middle car) are estimates from the bogie centres; the doors
// and windows are measured on the photographs (db474Car.ts). See docs/models/db-474.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { MaterialSpec } from "./meshCore.ts";
import type { GameProperties, ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { enumParam } from "./emuParts.ts";
import { BODY, db474Face, JOIN, REACH, RED_FOOT, SHOULDER } from "./db474Face.ts";
import { BOGIE, db474Body, db474Bogie, db474Door, db474Fittings, DOOR, PANTOGRAPH_D, WELL } from "./db474Car.ts";

/** Lengths over the couplers: 65.56 m for the unit, the middle car estimated from its 13.28 m bogie centres. */
export const DB474_MID_LENGTH = 18.68;
export const DB474_END_LENGTH = (65.56 - DB474_MID_LENGTH) / 2;
/** The bodies behind the face's join and between the coupling gaps (0.25 m at each inner end). */
const END_BODY = DB474_END_LENGTH - JOIN - REACH - 0.25;
const MID_BODY = DB474_MID_LENGTH - 0.5;

/** The passenger windows' sill and head. */
export const DB474_WINDOWS: readonly [number, number] = [1.83, 2.94];
/** The white stripe along the sides over the windows' heads, up to the foot of the red shoulder. */
export const DB474_WHITE_STRIPE: readonly [number, number] = [3.09, BODY.S];
/** Door centres d behind the tip on the end car, behind the end wall at +X on the middle car. */
export const DB474_END_DOORS = [4.25, 11.2, 18.15];
export const DB474_MID_DOORS = [2.72, MID_BODY / 2, MID_BODY - 2.72];

const door = (d: number): readonly [number, number, number] => [d - DOOR.half, d + DOOR.half, 1];
/** n windows 1.12 m wide at a pitch, centred in [a, e]. */
const group = (a: number, e: number, n: number, pitch: number): Array<readonly [number, number]> => {
  const first = (a + e) / 2 - ((n - 1) * pitch) / 2;
  return Array.from({ length: n }, (_, i): readonly [number, number] => [first + i * pitch - 0.56, first + i * pitch + 0.56]);
};
const ed = DB474_END_DOORS.map((d) => d - JOIN), md = DB474_MID_DOORS;
/** The end car (d behind the face's join): one window before the first door, three between the doors, two behind the last. */
const END: SeriesLayout = { doors: ed.map(door), windows: [[1.14, 2.26], ...group(ed[0]!, ed[1]!, 3, 1.57), ...group(ed[1]!, ed[2]!, 3, 1.57), ...group(ed[2]! + 0.7, END_BODY - 0.05, 2, 1.48)] };
/** The middle car: one window at each end, three between the doors. */
const MIDDLE: SeriesLayout = { doors: md.map(door), windows: [...group(0.2, md[0]! - 0.8, 1, 1), ...group(md[0]!, md[1]!, 3, 1.47), ...group(md[1]!, md[2]!, 3, 1.47), ...group(md[2]! + 0.8, MID_BODY - 0.2, 1, 1)] };

/** The sides: grey skirt, white band, red, the white stripe over the windows; the shoulder over it is red (db474Car.ts). */
const SIDES: Array<readonly [number, number, string]> = [
  [0, BODY.Y, "skirtG"], [BODY.Y, RED_FOOT, "stripe"], [RED_FOOT, DB474_WHITE_STRIPE[0], "body"], [DB474_WHITE_STRIPE[0], DB474_WHITE_STRIPE[1], "white"],
  [DB474_WHITE_STRIPE[1], 9, "body"],
];

const PAINT: Record<string, MaterialSpec> = {
  body: c("#cf1a1f", 0.38), redDark: c("#8e1518", 0.45), stripe: c("#dcdcd6", 0.42), white: c("#e4e4de", 0.4), doorG: c("#dbdbd5", 0.4),
  skirtG: c("#6a7075", 0.55), silver: c("#949c9f", 0.4), silverLow: c("#7c8387", 0.45), roofG: c("#a6acae", 0.6), roofRib: c("#8b9295", 0.6),
  seal: c("#17191b", 0.55), seam: c("#5a2224", 0.6), seamPale: c("#8d9295", 0.55), recess: c("#141618", 0.85), under: c("#26282a", 0.85),
  lampBox: c("#33383b", 0.45), steelLight: c("#868c8f", 0.35), couplerG: c("#55595b", 0.5), couplerDark: c("#222527", 0.6), yellow: c("#e8b51c", 0.45), buttonRed: c("#b3171c", 0.4),
  cabGlass: { color: "#2f393f", metallic: 0.2, roughness: 0.12, glass: true },
  deskGlass: { color: "#5d6a72", metallic: 0.15, roughness: 0.2, glass: true },
  signLit: c("#f2efdc", 0.4), signGreen: c("#23853c", 0.4), signViolet: c("#5b4a86", 0.4), numInk: c("#26282a", 0.5),
  lampHead: { color: "#d3d9da", roughness: 0.18, lamp: { role: "head" } }, lampCore: c("#f6f6f0", 0.2),
  lampTail: { color: "#d2352c", roughness: 0.2, lamp: { role: "tail" } }, lampClear: c("#b4babb", 0.25), gutter: c("#c5c9ca", 0.5),
  hatchPale: c("#c9ccca", 0.5), hatchDark: c("#55534f", 0.6), wellG: c("#6d7477", 0.65), insulator: c("#6b4a3b", 0.5),
  caseBrown: c("#665c52", 0.75), caseDark: c("#3b3631", 0.8), bogie: c("#3a3734", 0.8), boxG: c("#504b46", 0.75), spring: c("#24262a", 0.7), damper: c("#77736c", 0.5), wheel: c("#4c4743", 0.6), shoeRed: c("#c3282c", 0.5),
};

const livery = (number: string): ShinkansenLivery => ({
  title: "Traffic red", number, palette: { ...PAINT, lettering: c("#2b2d2f", 0.5) },
  bands: SIDES, roof: "body", roofStripe: { z: SHOULDER[0], mat: "roofG" }, skirt: "skirtG", lodSides: SIDES,
});

/** The bogies' middles: 16.19 m apart under an end car, 13.28 m under the middle one. */
const END_BOGIES: readonly [number, number] = [3.4 - JOIN, 19.59 - JOIN];
const shoulder = (L: number): ReadonlyArray<{ d: readonly [number, number]; hw: number; y: readonly [number, number]; mat: string }> => [{ d: [0.02, L - 0.02], hw: 1.3, y: [3.2, 3.445], mat: "body" }];

function series474(dual: boolean): ShinkansenSeries {
  // photographed: 474 126 on the S 3; 474 554, the second end car of unit 054, on the S 1
  const [no, digit, midNo, mid] = dual ? ["126", "0", "126", "6"] : ["554", "3", "054", "0"];
  // the middle car's own number and unpowered bogies
  const middle: Partial<ShinkansenSeries> = {
    liveries: { red: livery(`94 80 0 874 ${midNo}-${mid} D-DB`) }, numberAt: [MID_BODY / 2 - 0.95, 1.1, 0.1], drawBogie: (m, xc) => db474Bogie(m, xc, false),
  };
  return {
    endLength: DB474_END_LENGTH, midLength: DB474_MID_LENGTH, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: 1.0, B: BODY.B, A: BODY.A, tiltSection: { wa: 1, wl: 1 },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: dual ? db474Face("4126", "Pinneberg", "S 3", "signViolet") : db474Face(),
    windows: [DB474_WINDOWS], windowW: 1.12, pitch: 1.57, windowCornerR: 0.09, windowFrameMat: "seal", door: [DOOR.y[0], DOOR.y[1], DOOR.glass[0], DOOR.glass[1]], doorW: 2 * DOOR.half,
    layout: { end: END, middle: MIDDLE },
    bogieCentres: 16.19, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.motor, endBogies: END_BOGIES, midBogies: [(MID_BODY - 13.28) / 2, (MID_BODY + 13.28) / 2],
    wholeSkirt: true, drawBogie: (m, xc) => db474Bogie(m, xc, true), drawDoor: db474Door, numberAt: [2.51 - JOIN - END_BODY / 2, 1.1, 0.1],
    reshape: (b, end) => db474Body(b, dual && !end),
    // the 474.0 - 474.2 have no pantograph; the 474.3's stands on the floor of its well
    ...(dual ? { metro: false, pantograph: "single" as const, trailerSection: { S: BODY.S, C: WELL.floor }, pantographAt: PANTOGRAPH_D, pantographSeat: WELL.floor + 0.05 } : { metro: true }),
    fittings: (m, b, X, car) => db474Fittings(m, b, X, car, dual, (car.end ? END : MIDDLE).windows),
    middleCarAt: () => middle,
    // always run as one three-car unit (two units coupled are two trains in the game)
    cars: [3], minCars: 3,
    // the joints closed over the whole section
    jointShroudProfile: [[-1.36, 1.04], [1.36, 1.04], [1.36, 3.2], [1.0, 3.52], [-1.0, 3.52], [-1.36, 3.2]],
    liveries: { red: livery(`94 80 0 474 ${no}-${digit} D-DB`) },
    lodEndPatches: shoulder(DB474_END_LENGTH - 0.55).map((q) => ({ ...q, d: [JOIN, q.d[1]] as const })),
    lodMiddleRoofBlocks: [...shoulder(MID_BODY), ...(dual ? [{ d: [WELL.to, MID_BODY - WELL.to] as const, hw: 1.0, y: [3.4, 3.7] as const, mat: "roofG" }] : [])],
    // 100 t empty for the unit (474.1): 35 t an end car, 30 t the unpowered middle car; 920 kW
    weight: { end: 35, middle: 30 }, power: 460, maxspeed: 100,
  };
}

export const DB474: ShinkansenSeries = series474(false);
/** The 474.3: the middle car raises a single-arm pantograph for 15 kV. */
export const DB474_DUAL: ShinkansenSeries = series474(true);

const SERIES_P = seriesParams(DB474);
/** The kit's parameters and the power supply: the conductor rail alone, or the 474.3's overhead line as well. */
const P: ParamSpec[] = [...SERIES_P, enumParam("system", "Power supply", { single: "Conductor rail", dual: "Dual-system" })];

/** A lone middle car takes its own fields too (the kit asks `middleCarAt` in a train only). */
const lone = (s: ShinkansenSeries): ShinkansenSeries => ({ ...s, ...s.middleCarAt!(3, 1) });
const MIDDLES = { single: lone(DB474), dual: lone(DB474_DUAL) };
const series = (v?: ParamValues): ShinkansenSeries => {
  const dual = (v?.system ?? "single") === "dual";
  if (v?.unit === "middleCar") return dual ? MIDDLES.dual : MIDDLES.single;
  return dual ? DB474_DUAL : DB474;
};

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
// the kit knows only its own parameters: the power supply picks the series and is left out
const kit = (v?: ParamValues): ParamValues => { const { system: _s, ...rest } = v ?? {}; return rest; };
export function db474(v?: ParamValues): MeshBuilder { return buildSeries(series(v), SERIES_P, kit(v)); }
export function db474Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(series(v), SERIES_P, kit(v)); }

/** Only the end cars are motored: the middle car draws nothing, the unit 920 kW; the 474.3 weighs 106 t. */
export function db474Game(g: GameProperties): GameProperties {
  return {
    ...g, weight: 35, power: 460, accel: null,
    variants: [
      { params: { unit: "middleCar", system: "dual" }, weight: 36, power: 0 },
      { params: { unit: "middleCar" }, weight: 30, power: 0 },
      { params: { unit: "train", system: "dual" }, weight: 106, power: 920 },
      { params: { unit: "train" }, weight: 100, power: 920 },
    ],
  };
}

export const DB474_DESIGNS: ProceduralDesign[] = [((d) => ({ ...d, game: db474Game(d.game!) }))(seriesDesign("proc-vehicle-db-474", "DB 474/874", DB474, P, db474, db474Lod, "db-474", "uic"))];
