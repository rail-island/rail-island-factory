// DB class 474 / 874 (LHB, now Alstom, and ABB Henschel / Adtranz; ordered 1994, built 1996 - 2001):
// the three-car electric unit of the Hamburg S-Bahn's fourth generation, fed at 1,200 V DC from a
// side-contact conductor rail. Drawn on the series kit (shinkansen.ts) with its own cab face
// (seriesCab.ts): a boxy body with upright sides and a slightly raked glass-fibre face whose big
// black windscreen runs almost across its width, the destination display at its head, two lamp
// pairs (a white head lamp inside a red tail lamp) and the DB emblem under it, a light grey band
// round the bottom and a silver skirt holding the Scharfenberg coupler's recess. The formation is
// end car 474 - middle car 874 - end car 474, Bo'Bo' + 2'2' + Bo'Bo': only the end cars are motored.
// Three double plug doors a side on every car.
//
// One design `proc-vehicle-db-474`: the end car (the default), the middle car, or the whole unit
// (always three cars); its `system`:
// - `single`: the 474.0 / 474.1 / 474.2 of the conductor rail alone;
// - `dual`: the 474.3 (2006 - 2007, nine new and 33 rebuilt units) for the line to Stade, its middle
//   car carrying a single-arm pantograph and the 15 kV equipment as well (photo-neukloster-...).
// One livery: traffic red with light grey doors, a ribbed grey roof, a white stripe over the windows and a
// light grey bottom band, as delivered and as refurbished
// ("474 Plus"; photo-type-474-hh-diebsteich, photo-clp-20070316-474-bf-hamburg-blankenese).
//
// Published figures (assets/db-474/SOURCES.md): 65.56 m over the couplers for the unit, 3,008 mm
// wide, 3,720 mm high, floor 1,035 mm, bogie centres 16.19 m (end car) and 13.28 m (middle car),
// wheelbase 2.3 m (end car) and 1.8 m (middle car), motored wheels 855 mm, 8 traction motors,
// 920 kW, 100 km/h, 100 t empty (474.1; 106 t the 474.3), 208 seats and 306 standing. The car
// lengths (23.44 m an end car, 18.68 m the middle car) and the door and window positions are
// estimates from the bogie centres and the photographs. See docs/models/db-474.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";
import { enumParam } from "./emuParts.ts";

/** Lengths over the couplers: 65.56 m for the unit, the middle car estimated from its 13.28 m bogie centres. */
export const DB474_MID_LENGTH = 18.68;
export const DB474_END_LENGTH = (65.56 - DB474_MID_LENGTH) / 2;
/** Where the face meets the body: the cab roof's roll has reached the crown. */
const JOIN = 0.7;
/** Crown (3,720 mm), shoulder, skirt bottom, skirt top and belly over the rail; half width (3,008 mm). */
const C = 3.72;
const S = 3.44;
const [B, A, Y] = [0.72, 0.95, 1.0];
export const DB474_W = 1.504;
/** The coupler's head ahead of the face's tip. */
const REACH = 0.3;

/** The passenger windows' sill and head. */
export const DB474_WINDOWS: readonly [number, number] = [1.88, 2.95];
/** The light grey band round the bottom of the body and the face, over the grey (side) or silver (face) skirt. */
const GREY_BAND: readonly [number, number] = [1.22, 1.44];
/** The narrow white stripe along the sides just over the windows' heads, red again above it up to the roof (photo-neukloster-...). */
export const DB474_WHITE_STRIPE: readonly [number, number] = [3.0, 3.12];

/** Face heights: the coupler's recess, the windscreen's black surround, the windscreen, the display. */
const RECESS: readonly [number, number] = [0.92, 1.4];
const SURROUND: readonly [number, number] = [2.1, 3.5];
const SCREEN: readonly [number, number] = [2.16, 3.18];
const DISPLAY: readonly [number, number] = [3.24, 3.43];
/** The lamp pairs' height and the DB emblem's centre (photo-type-474-hh-diebsteich head-on). */
const LAMP_Y = 1.78;
const EMBLEM_Y = 1.8;

/**
 * The face's centre line [y, d behind the tip] (photo-type-474-hh-diebsteich, photo-clp-20070316):
 * the silver skirt upright, the face leaning back a little up the windscreen, the cab roof rolling
 * over to the crown 0.7 m behind the tip.
 */
const PROFILE: Pt[] = [
  [B, 0.0], [A, 0.0], [GREY_BAND[0], 0.01], [GREY_BAND[1], 0.02], [SURROUND[0], 0.06], [SCREEN[1], 0.17], [SURROUND[1], 0.23],
  [3.58, 0.29], [3.65, 0.39], [3.7, 0.52], [C, JOIN],
];
const ROWS = [...new Set([...PROFILE.map(([y]) => y), RECESS[1], LAMP_Y - 0.1, LAMP_Y + 0.1, SCREEN[0], DISPLAY[0], DISPLAY[1]])].sort((a, b) => a - b);

export function db474Face(): SeriesCabFace {
  return {
    dJoin: JOIN, reach: REACH, first: 4.3, roofFrom: C + 1, bulge: 0.04, tolerance: 0.03, cols: [5, 3, 1, 1],
    profile: PROFILE,
    // square in plan with rounded corners, widening into the cab roof's roll
    corner: [[B, 0.16], [GREY_BAND[1], 0.18], [SURROUND[1], 0.24], [3.66, 0.3], [C, 0.05]],
    rows: ROWS,
    // a silver skirt, the light grey band, the red face over it
    bands: () => [[0, GREY_BAND[0], "silver"], [GREY_BAND[0], GREY_BAND[1], "stripe"], [GREY_BAND[1], 9, "body"]],
    wrap: true,
    lodGlass: { hw: 1.25, y: [SCREEN[0], DISPLAY[1]] },
    masks: [
      // the coupler's dark recess in the skirt and the band
      { lat: [-0.52, 0.52], y: RECESS, r: 0.03, mat: "recess" },
      // the windscreen's black surround, the display inside it
      { lat: [-1.32, 1.32], y: SURROUND, r: 0.14, mat: "rubber" },
      // the lamp pairs' black housings
      { lat: [-1.08, -0.62], y: [LAMP_Y - 0.12, LAMP_Y + 0.12], r: 0.1, mat: "rubber" },
      { lat: [0.62, 1.08], y: [LAMP_Y - 0.12, LAMP_Y + 0.12], r: 0.1, mat: "rubber" },
      // the DB emblem: a white frame, the face's red inside
      { lat: [-0.26, 0.26], y: [EMBLEM_Y - 0.17, EMBLEM_Y + 0.17], r: 0.06, mat: "white" },
      { lat: [-0.22, 0.22], y: [EMBLEM_Y - 0.13, EMBLEM_Y + 0.13], r: 0.04, mat: "body" },
    ],
    panes: [
      // the one big windscreen
      { lat: [-1.25, 1.25], y: SCREEN, r: 0.1 },
      // the destination display over it
      { lat: [-0.8, 0.8], y: DISPLAY, r: 0.02, mat: "display" },
    ],
    texts: [{ text: "DB", lat: 0, y: EMBLEM_Y - 0.08, h: 0.16, mat: "white" }],
    // a white head lamp inside a red tail lamp on each side
    lamps: [[-0.96, LAMP_Y, 0.08, "lampRed"], [-0.74, LAMP_Y, 0.08, "lampHead"], [0.74, LAMP_Y, 0.08, "lampHead"], [0.96, LAMP_Y, 0.08, "lampRed"]],
    // the roof lamp over the face
    roofLamp: [0, 3.64, 0.08],
    wipers: [[[0.35, 2.22], [-0.35, 2.95]]],
  };
}

/** Body spans of a 1.3 m double plug door centred at d, its two leaves parting. */
const door = (d: number): Array<readonly [number, number, number]> => [[d - 0.65, d, -1], [d, d + 0.65, 1]];
/** n windows 1.3 m wide at a 1.5 m pitch, centred in [a, e]. */
const group = (a: number, e: number, n: number): Array<readonly [number, number]> => {
  const m = (a + e) / 2, first = m - ((n - 1) * 1.5) / 2;
  return Array.from({ length: n }, (_, i) => [first + i * 1.5 - 0.65, first + i * 1.5 + 0.65] as const);
};

/** Door centres d behind the tip on the end car, behind the +X end on the middle car. */
export const DB474_END_DOORS = [4.3, 10.9, 17.5];
export const DB474_MID_DOORS = [3.15, 9.34, 15.53];
const END_BODY = DB474_END_LENGTH - JOIN - REACH - 0.15;
const MID_BODY = DB474_MID_LENGTH - 0.3;
/** The cab's side window just behind the face (d behind the tip). */
const CAB_WINDOW: readonly [number, number] = [0.85, 1.45];

const ed = DB474_END_DOORS.map((d) => d - JOIN);
/** The end car (d behind the face's join): the cab window and one window before the first door, three between the doors, two behind the last. */
const END: SeriesLayout = {
  doors: ed.flatMap(door),
  windows: [...group(CAB_WINDOW[1] - JOIN + 0.2, ed[0]! - 0.8, 1), ...group(ed[0]! + 0.8, ed[1]! - 0.8, 3), ...group(ed[1]! + 0.8, ed[2]! - 0.8, 3), ...group(ed[2]! + 0.8, END_BODY - 0.2, 2)],
};
const md = DB474_MID_DOORS;
/** The middle car (d behind its +X end): one window at each end, three between the doors. */
const MIDDLE: SeriesLayout = {
  doors: md.flatMap(door),
  windows: [...group(0.2, md[0]! - 0.8, 1), ...group(md[0]! + 0.8, md[1]! - 0.8, 3), ...group(md[1]! + 0.8, md[2]! - 0.8, 3), ...group(md[2]! + 0.8, MID_BODY - 0.2, 1)],
};

/** The sides: grey skirt, light grey band, red, the white stripe over the windows, red up to the roof. */
const SIDES: Array<readonly [number, number, string]> = [
  [0, GREY_BAND[0], "skirtG"], [GREY_BAND[0], GREY_BAND[1], "stripe"], [GREY_BAND[1], DB474_WHITE_STRIPE[0], "body"],
  [DB474_WHITE_STRIPE[0], DB474_WHITE_STRIPE[1], "white"], [DB474_WHITE_STRIPE[1], 9, "body"],
];

/** Traffic red with light grey doors, a ribbed grey roof, a white stripe over the windows and a light grey bottom band (photo-type-474-hh-diebsteich, photo-neukloster-...). */
const RED: ShinkansenLivery = {
  title: "Traffic red", number: "474 014",
  palette: {
    body: c("#c8161d", 0.4), stripe: c("#d6d8d6", 0.4), silver: c("#b4b8bb", 0.35), skirtG: c("#6b6e70", 0.6), roofG: c("#c9cbcb", 0.6),
    doorG: c("#d9dad6", 0.4), recess: c("#1d1f21", 0.8), rubber: c("#141516", 0.6), white: c("#f1f0ea", 0.4), vent: c("#8d9194", 0.6), roofRib: c("#a2a5a6", 0.55),
    display: { color: "#16181a", metallic: 0.2, roughness: 0.15, glass: true }, numInk: c("#2a2b2c", 0.5),
  },
  bands: SIDES,
  doors: [[0, GREY_BAND[0], "skirtG"], [GREY_BAND[0], 9, "doorG"]],
  roof: "roofG", skirt: "skirtG",
  lodSides: SIDES,
};

/** The cab's side window, the coupler, the roof's air-conditioning and resistor hoods and the underfloor cases. */
function db474Fittings(m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const blk = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const hoods = (ds: readonly number[]) => {
    // low flat hoods along the crown
    for (const d of ds) blk("vent", d - 0.8, d + 0.8, C - 0.04, C + 0.1, -0.55, 0.55);
  };
  if (car.end) {
    m.scope("cab window", () => {
      // the cab's tall side window behind the face, in a black frame
      const [d0, d1] = [CAB_WINDOW[0] - JOIN, CAB_WINDOW[1] - JOIN];
      for (const sd of [1, -1]) {
        const z = sd * (DB474_W + 0.006);
        const [p0, p1] = sd > 0 ? [z - 0.004, z + 0.006] : [z - 0.006, z + 0.004];
        blk("rubber", d0, d1, 1.95, 3.0, p0, p1);
        blk("glass", d0 + 0.04, d1 - 0.04, 1.99, 2.96, sd > 0 ? p1 : p0 - 0.002, sd > 0 ? p1 + 0.002 : p0);
      }
    });
    m.scope("coupler", () => {
      // the Scharfenberg coupler in its recess, its head on the coupling plane REACH ahead of the tip
      const tip = X(-JOIN), k = Math.sign(tip - X(0));
      const out = (mat: string, a: number, e: number, y0: number, y1: number, hw: number) => block(m, mat, Math.min(tip + k * a, tip + k * e), Math.max(tip + k * a, tip + k * e), y0, y1, -hw, hw);
      out("under", -0.3, REACH - 0.1, 1.0, 1.12, 0.09);
      out("under", REACH - 0.1, REACH, 0.92, 1.2, 0.22);
    });
    m.scope("roof equipment", () => hoods([5.5, 14.0].map((d) => d - JOIN)));
  } else {
    m.scope("roof equipment", () => hoods([2.6, MID_BODY - 2.6]));
  }
  m.scope("underfloor", () => {
    // the traction converter and auxiliary cases between the bogies
    const [t0, t1] = [car.trucks[0]!, car.trucks[1]!];
    blk("under", t0 + 2.0, t1 - 2.0, B - 0.4, B, -1.2, 1.2);
  });
}

export const DB474: ShinkansenSeries = {
  endLength: DB474_END_LENGTH, midLength: DB474_MID_LENGTH, W: DB474_W, Y, S, C, lean: 1.0, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: db474Face(),
  // the windows in black frames; the plug doors drawn leaf by leaf (layout), each leaf with one window
  windows: [DB474_WINDOWS], windowW: 1.3, pitch: 1.5, windowCornerR: 0.06, door: [1.0, 3.0, 1.9, 2.82], doorW: 1.3, doorGlassW: 0.42, doorGlassR: 0.06,
  layout: { end: END, middle: MIDDLE },
  // Bo'Bo' under the end cars (16.19 m apart, wheelbase 2.3 m), 2'2' under the middle car (13.28 m apart)
  bogieCentres: 16.19, wheelR: 0.427, wheelbase: 2.3, endBogies: [3.4 - JOIN, 19.59 - JOIN], midBogies: [(MID_BODY - 13.28) / 2, (MID_BODY + 13.28) / 2],
  // fed from the conductor rail: no pantograph (the dual-system 474.3 is DB474_DUAL)
  metro: true,
  // the grey roof's corrugation: ribs along the car either side of the crown
  roofRibs: { pitch: 0.16, zMax: 1.15, mat: "roofRib" },
  fittings: db474Fittings,
  // always run as one three-car unit (two units coupled are two trains in the game)
  cars: [3], minCars: 3,
  liveries: { red: RED },
  // 100 t empty for the unit (474.1): 35 t an end car, 30 t the unpowered middle car; 920 kW
  weight: { end: 35, middle: 30 }, power: 460, maxspeed: 100,
};

/** The 474.3: the middle car raises a single-arm pantograph for 15 kV. */
export const DB474_DUAL: ShinkansenSeries = { ...DB474, metro: false, pantograph: "single" };

const SERIES_P = seriesParams(DB474);
/** The kit's parameters and the power supply: the conductor rail alone, or the 474.3's overhead line as well. */
const P: ParamSpec[] = [...SERIES_P, enumParam("system", "Power supply", { single: "Conductor rail", dual: "Dual-system" })];

const series = (v?: ParamValues): ShinkansenSeries => ((v?.system ?? "single") === "dual" ? DB474_DUAL : DB474);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
// the kit knows only its own parameters: the power supply picks the series and is left out
const kit = (v?: ParamValues): ParamValues => { const { system: _s, ...rest } = v ?? {}; return rest; };
export function db474(v?: ParamValues): MeshBuilder { return buildSeries(series(v), SERIES_P, kit(v)); }
export function db474Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(series(v), SERIES_P, kit(v)); }

/** Only the end cars are motored: the middle car draws nothing, the unit 920 kW; the 474.3 weighs 106 t. */
export function db474Game(g: GameProperties): GameProperties {
  return {
    ...g, weight: 35, power: 460, accel: 1.0,
    variants: [
      { params: { unit: "middleCar", system: "dual" }, weight: 36, power: 0 },
      { params: { unit: "middleCar" }, weight: 30, power: 0 },
      { params: { unit: "train", system: "dual" }, weight: 106, power: 920 },
      { params: { unit: "train" }, weight: 100, power: 920 },
    ],
  };
}

export const DB474_DESIGNS: ProceduralDesign[] = [((d) => ({ ...d, game: db474Game(d.game!) }))(seriesDesign("proc-vehicle-db-474", "DB 474/874", DB474, P, db474, db474Lod, "db-474", "uic"))];
