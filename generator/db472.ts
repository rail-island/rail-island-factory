// DB class 472 / 473 (LHB, MBB, WMD, Siemens; 1974 - 1976 and 1982 - 1984): the three-car electric
// unit of the Hamburg S-Bahn, fed at 1,200 V DC from a side-contact conductor rail, so no pantograph.
// Drawn on the series kit (shinkansen.ts) with its own cab face (seriesCab.ts): a boxy welded
// light-alloy body and an almost upright glass-fibre cab front with one big window, the driver's
// desk behind it in the middle. The formation is end car 472 - middle car 473 - end car 472, every
// car motored (Bo'Bo' + Bo'Bo' + Bo'Bo'); the end cars have four double plug doors a side, the shorter
// middle car (once first class) three. No gangways between the cars.
//
// One design `proc-vehicle-db-472`: the end car (the default), the middle car, or the whole unit
// (2 .. 3 cars); two liveries:
// - `original`: ocean blue and beige as delivered (photo-db-baureihe-472-iii, 1975; photo-db-472-062,
//   the restored 472 062 at Dammtor): beige body, ocean blue window band and a big ocean blue panel on
//   the face holding the window, the destination blind, the two lamps and the DB emblem; the middle
//   car's yellow first-class stripe under the roof.
// - `red`: traffic red from the 1997 - 2005 redesign (photo-baureihe472-hbf, photo-2022-03-04-472-014):
//   red body, a light grey face panel in a red frame, light grey doors, a white stripe and a grey band
//   along the bottom, light grey roof.
//
// Published figures (assets/db-472/SOURCES.md): 65.82 m over the couplers for the unit, the middle
// car 19.04 m (so 23.39 m an end car), 3,020 mm wide, 3,800 mm high, floor 1,120 mm, bogie centres
// 16.19 m and wheelbase 2.5 m (end car), wheels 850 mm, 12 x 125 kW = 1,500 kW, 100 km/h, 114.4 t
// empty, 196 seats (65 + 66 + 65). The face from photo-db-baureihe-472-iii head-on (about 135 px/m
// across the 3.02 m body): the panel 2.5 m wide from 1.55 to 3.56 m, the window 1.7 m wide from 2.25
// to 3.1 m, the lamps 1.07 m either side of the centre at 1.74 m, the coupler's recess 1.62 m wide.
// See docs/models/db-472.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";
import type { ParamValues } from "./design.ts";

/** Lengths over the couplers: 65.82 m for the unit, 19.04 m the middle car. */
export const DB472_MID_LENGTH = 19.04;
export const DB472_END_LENGTH = (65.82 - DB472_MID_LENGTH) / 2;
/** Where the face meets the body: the cab roof's roll has reached the crown. */
const JOIN = 0.4;
/** Crown (3,800 mm), shoulder, belly, skirt bottom and top over the rail; half width (3,020 mm). */
const C = 3.8;
const S = 3.5;
const [B, A, Y] = [0.72, 0.95, 1.02];
export const DB472_W = 1.51;
/** The coupler's head ahead of the face's tip. */
const REACH = 0.25;

/** The passenger windows' sill and head; the ocean blue band round them (original livery). */
export const DB472_WINDOWS: readonly [number, number] = [1.92, 2.88];
const BLUE_BAND: readonly [number, number] = [1.78, 3.02];
/** The red livery's bottom: a white stripe over a grey band, from the skirt's bottom. */
const WHITE_STRIPE: readonly [number, number] = [1.0, 1.1];
/** The red livery's white stripe along the top of the side, between the windows' head and the roof. */
const TOP_STRIPE: readonly [number, number] = [3.12, 3.24];
/** The red livery's end-wall window on every inner end (d span across the wall, sill and head). */
const END_WINDOW: readonly [number, number, number] = [0.42, 1.95, 2.85];

/** Face heights: the coupler's recess top, the face panel, the window, the destination blind. */
const RECESS_TOP = 1.32;
const PANEL: readonly [number, number] = [1.55, 3.56];
const WINDOW: readonly [number, number] = [2.25, 3.1];
const BLIND: readonly [number, number] = [3.22, 3.42];

/**
 * The face's centre line [y, d behind the tip] (photo-db-472-062 and photo-baureihe472-hbf): the
 * skirt upright under the face, the face itself leaning back a few centimetres up to the panel's
 * top, the cab roof rolling over to the crown 0.4 m behind the tip.
 */
const PROFILE: Pt[] = [
  [B, 0.03], [A, 0.01], [RECESS_TOP, 0], [PANEL[0], 0], [WINDOW[0], 0.02], [WINDOW[1], 0.04], [PANEL[1], 0.06], [3.66, 0.11],
  [3.73, 0.18], [3.77, 0.26], [C, JOIN],
];
const ROWS = [...new Set([...PROFILE.map(([y]) => y), WHITE_STRIPE[0], WHITE_STRIPE[1], TOP_STRIPE[0], TOP_STRIPE[1], 1.74, BLIND[0], BLIND[1]])].sort((a, b) => a - b);

/** The DB emblem's frame on the face, its centre's height: a rounded frame with the panel's colour inside, the letters over it. */
const EMBLEM_Y = 1.93;

export function db472Face(red: boolean): SeriesCabFace {
  return {
    dJoin: JOIN, reach: REACH, first: 3.25, roofFrom: C + 1, bulge: 0.02, tolerance: 0.03, cols: [4, 3, 1, 1],
    profile: PROFILE,
    // square in plan with well rounded corners, the corners widening into the cab roof's roll
    corner: [[B, 0.22], [PANEL[0], 0.24], [PANEL[1], 0.26], [3.7, 0.3], [C, 0.05]],
    rows: ROWS,
    // the body's own colour from the skirt up; the panel, the recess and the bottom bands painted over it
    bands: () => red
      ? [[0, WHITE_STRIPE[0], "skirtG"], [WHITE_STRIPE[0], WHITE_STRIPE[1], "stripe"], [WHITE_STRIPE[1], TOP_STRIPE[0], "body"], [TOP_STRIPE[0], TOP_STRIPE[1], "stripe"], [TOP_STRIPE[1], 9, "body"]]
      : [[0, A, "skirtG"], [A, 9, "body"]],
    wrap: true,
    lodGlass: { hw: 0.85, y: WINDOW },
    lodPaint: [{ lat: [-1.25, 1.25], y: PANEL, mat: "panel" }],
    masks: [
      // the coupler's recess under the face
      { lat: [-0.81, 0.81], y: [B, RECESS_TOP], r: 0.04, mat: "recess" },
      // the big panel holding the window, the blind, the lamps and the emblem
      { lat: [-1.25, 1.25], y: PANEL, r: 0.16, mat: "panel" },
      // the window's black rubber surround
      { lat: [-0.89, 0.89], y: [WINDOW[0] - 0.04, WINDOW[1] + 0.04], r: 0.14, mat: "rubber" },
      // the DB emblem's frame and the ground inside it
      { lat: [-0.25, 0.25], y: [EMBLEM_Y - 0.16, EMBLEM_Y + 0.16], r: 0.06, mat: red ? "dbRed" : "white" },
      { lat: [-0.21, 0.21], y: [EMBLEM_Y - 0.12, EMBLEM_Y + 0.12], r: 0.04, mat: "panel" },
    ],
    panes: [
      // the one big front window, rounded at its corners
      { lat: [-0.85, 0.85], y: WINDOW, r: 0.11 },
      // the destination blind over it
      { lat: [-0.6, 0.6], y: BLIND, r: 0.03, mat: red ? "display" : "blind" },
    ],
    texts: [{ text: "DB", lat: 0, y: EMBLEM_Y - 0.07, h: 0.14, mat: red ? "dbRed" : "white" }],
    // the two round head lamps low on the panel
    lamps: [[-1.07, 1.74, 0.12, "lampHead"], [1.07, 1.74, 0.12, "lampHead"]],
    // the roof lamp over the face
    roofLamp: [0, 3.74, 0.07],
    wipers: [[[0.1, 2.3], [-0.55, 2.95]]],
  };
}

/** Body spans of a 1.3 m double plug door centred at d, its two leaves parting. */
const door = (d: number): Array<readonly [number, number, number]> => [[d - 0.65, d, -1], [d, d + 0.65, 1]];
/** n windows 1.2 m wide at a 1.4 m pitch, centred in [a, e]. */
const group = (a: number, e: number, n: number): Array<readonly [number, number]> => {
  const m = (a + e) / 2, first = m - ((n - 1) * 1.4) / 2;
  return Array.from({ length: n }, (_, i) => [first + i * 1.4 - 0.6, first + i * 1.4 + 0.6] as const);
};

/** Door centres d behind the tip on the end car, behind the +X end on the middle car. */
export const DB472_END_DOORS = [3.95, 9.05, 14.15, 19.25];
export const DB472_MID_DOORS = [3.4, 9.52, 15.64];
const END_BODY = DB472_END_LENGTH - JOIN - REACH - 0.15;
const MID_BODY = DB472_MID_LENGTH - 0.3;
/** The crew door just behind the face (d behind the tip). */
const CREW: readonly [number, number] = [0.62, 1.22];

const ed = DB472_END_DOORS.map((d) => d - JOIN);
/** The end car (d behind the face's join): a window between the crew door and the first door, two between the doors, two behind the last. */
const END: SeriesLayout = {
  doors: ed.flatMap(door),
  windows: [...group(CREW[1] - JOIN + 0.15, ed[0]! - 0.8, 1), ...group(ed[0]! + 0.8, ed[1]! - 0.8, 2), ...group(ed[1]! + 0.8, ed[2]! - 0.8, 2), ...group(ed[2]! + 0.8, ed[3]! - 0.8, 2), ...group(ed[3]! + 0.8, END_BODY - 0.2, 2)],
};
const md = DB472_MID_DOORS;
/** The middle car (d behind its +X end): one window at each end, three between the doors. */
const MIDDLE: SeriesLayout = {
  doors: md.flatMap(door),
  windows: [...group(0.2, md[0]! - 0.8, 1), ...group(md[0]! + 0.8, md[1]! - 0.8, 3), ...group(md[1]! + 0.8, md[2]! - 0.8, 3), ...group(md[2]! + 0.8, MID_BODY - 0.2, 1)],
};

const common = {
  recess: c("#1d1f21", 0.8), rubber: c("#141516", 0.6), display: { color: "#16181a", metallic: 0.2, roughness: 0.15, glass: true },
  white: c("#f1f0ea", 0.4), vent: c("#55595c", 0.6),
};

/** Ocean blue and beige as delivered (1974; photo-db-baureihe-472-iii, photo-db-472-062). */
const ORIGINAL: ShinkansenLivery = {
  title: "Original", number: "472 062",
  palette: { ...common, body: c("#ddd3b2", 0.4), blue: c("#24477a", 0.35), panel: c("#24477a", 0.35), skirtG: c("#2a2b2c", 0.75), roofG: c("#b9b39f", 0.6), yellow: c("#e2b52a", 0.4), blind: { color: "#e8e6dc", metallic: 0, roughness: 0.2, glass: true }, numInk: c("#2a2b2c", 0.5), dbRed: c("#f1f0ea", 0.4) },
  bands: [[0, A, "skirtG"], [A, BLUE_BAND[0], "body"], [BLUE_BAND[0], BLUE_BAND[1], "blue"], [BLUE_BAND[1], 9, "body"]],
  // the ocean blue window band runs on over the door leaves (photo-db-472-062)
  doors: [[0, A, "skirtG"], [A, BLUE_BAND[0], "body"], [BLUE_BAND[0], BLUE_BAND[1], "blue"], [BLUE_BAND[1], 9, "body"]],
  roof: "roofG", skirt: "skirtG",
  // the first-class stripe under the middle car's roof
  sideFields: { middle: [{ mat: "yellow", pts: [[0.1, 3.1], [MID_BODY - 0.1, 3.1], [MID_BODY - 0.1, 3.2], [0.1, 3.2]] }] },
  lodSides: [[0, A, "skirtG"], [A, BLUE_BAND[0], "body"], [BLUE_BAND[0], BLUE_BAND[1], "blue"], [BLUE_BAND[1], 9, "body"]],
};

/** Traffic red after the redesign (1997 - 2005; photo-baureihe472-hbf, photo-2022-03-04-472-014). */
const RED: ShinkansenLivery = {
  title: "Traffic red", number: "472 028",
  palette: { ...common, body: c("#c8161d", 0.4), panel: c("#d9dad5", 0.4), stripe: c("#e9e9e4", 0.4), skirtG: c("#6b6e70", 0.6), roofG: c("#c4c6c6", 0.6), doorG: c("#dcddd8", 0.4), numInk: c("#2a2b2c", 0.5), dbRed: c("#d0141c", 0.4) },
  bands: [[0, WHITE_STRIPE[0], "skirtG"], [WHITE_STRIPE[0], WHITE_STRIPE[1], "stripe"], [WHITE_STRIPE[1], TOP_STRIPE[0], "body"], [TOP_STRIPE[0], TOP_STRIPE[1], "stripe"], [TOP_STRIPE[1], 9, "body"]],
  doors: [[0, WHITE_STRIPE[0], "skirtG"], [WHITE_STRIPE[0], 9, "doorG"]],
  roof: "roofG", skirt: "skirtG",
  lodSides: [[0, WHITE_STRIPE[0], "skirtG"], [WHITE_STRIPE[0], WHITE_STRIPE[1], "stripe"], [WHITE_STRIPE[1], TOP_STRIPE[0], "body"], [TOP_STRIPE[0], TOP_STRIPE[1], "stripe"], [TOP_STRIPE[1], 9, "body"]],
};

/**
 * The crew door, the coupler, the roof vents, the collector shoes' beams and the underfloor cases; on
 * the red cars also the window in every inner end wall (no gangways: the cars look into each other).
 */
const db472Fittings = (red: boolean) => (m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void => {
  const blk = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const vents = (ds: readonly number[]) => {
    // low ventilation hoods along the crown
    for (const d of ds) blk("vent", d - 0.45, d + 0.45, C - 0.04, C + 0.07, -0.35, 0.35);
  };
  if (car.end) {
    m.scope("crew door", () => {
      // the cab's hinged door on both sides, its window in the upper half
      const [d0, d1] = [CREW[0] - JOIN, CREW[1] - JOIN];
      for (const sd of [1, -1]) {
        const z = sd * (DB472_W + 0.006);
        const zz = (a: number, e: number) => (sd > 0 ? [z - a, z + e] : [z - e, z + a]) as [number, number];
        const [p0, p1] = zz(0.004, 0.006);
        blk("rubber", d0, d0 + 0.025, 1.05, 3.05, p0, p1);
        blk("rubber", d1 - 0.025, d1, 1.05, 3.05, p0, p1);
        blk("rubber", d0, d1, 3.025, 3.05, p0, p1);
        blk("rubber", d0, d1, 1.05, 1.075, p0, p1);
        blk("glass", d0 + 0.08, d1 - 0.08, 2.0, 2.85, p0, p1 + 0.002);
      }
    });
    m.scope("coupler", () => {
      // the Scharfenberg coupler in its recess, its head on the coupling plane REACH ahead of the tip
      const tip = X(-JOIN), k = Math.sign(tip - X(0));
      const out = (mat: string, a: number, e: number, y0: number, y1: number, hw: number) => block(m, mat, Math.min(tip + k * a, tip + k * e), Math.max(tip + k * a, tip + k * e), y0, y1, -hw, hw);
      out("under", -0.3, REACH - 0.1, 0.88, 1.0, 0.09);
      out("under", REACH - 0.1, REACH, 0.8, 1.08, 0.2);
    });
    m.scope("roof equipment", () => vents([3.0, 8.5, 14.0, 19.0].map((d) => d - JOIN)));
  } else {
    m.scope("roof equipment", () => vents([3.0, 9.4, 15.8]));
  }
  m.scope("underfloor", () => {
    // the cam switchgear and resistor cases between the bogies, and the collector shoes' beams on the bogies' ends
    const [t0, t1] = [car.trucks[0]!, car.trucks[1]!];
    blk("under", t0 + 2.0, t1 - 2.0, B - 0.42, B, -1.2, 1.2);
  });
  if (red) m.scope("end windows", () => {
    // one window in the middle of every inner end wall, in its black rubber frame, standing just proud of the wall
    const [hw, y0, y1] = END_WINDOW;
    for (const [wall, out] of car.end ? [[car.length, 1]] : [[0, -1], [car.length, 1]]) {
      blk("rubber", wall - out * 0.02, wall + out * 0.01, y0 - 0.05, y1 + 0.05, -hw - 0.05, hw + 0.05);
      blk("glass", wall - out * 0.015, wall + out * 0.016, y0, y1, -hw, hw);
    }
  });
};

export const DB472: ShinkansenSeries = {
  endLength: DB472_END_LENGTH, midLength: DB472_MID_LENGTH, W: DB472_W, Y, S, C, lean: 1.0, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: db472Face(false),
  // the windows in their rubber frames; the plug doors drawn leaf by leaf (layout), each leaf with one
  // window centred on it, rounded at its corners (photo-2022-03-04-472-014: 0.4 m wide, 1.93 - 2.75 m)
  windows: [DB472_WINDOWS], windowW: 1.2, pitch: 1.4, windowCornerR: 0.08, door: [1.02, 3.02, 1.93, 2.75], doorW: 1.3, doorGlassW: 0.4, doorGlassR: 0.1,
  layout: { end: END, middle: MIDDLE },
  // Bo'Bo' under every car, 850 mm wheels; the end car's bogies 16.19 m apart
  bogieCentres: 16.19, wheelR: 0.425, wheelbase: 2.5, endBogies: [3.4 - JOIN, 19.59 - JOIN], midBogies: [2.9, MID_BODY - 2.9],
  // fed from the conductor rail: no pantograph; no gangways between the cars
  metro: true, noGangways: true,
  fittings: db472Fittings(false),
  cars: [3],
  liveries: { original: ORIGINAL, red: RED },
  // 114.4 t empty for the unit (39 t an end car, 36.4 t the middle car); every car 500 kW
  weight: { end: 39, middle: 36.4 }, power: 500, maxspeed: 100,
};

const P = seriesParams(DB472);

// the red livery's own face: its panel light grey in a red frame, the emblem red
const RED_SERIES: ShinkansenSeries = { ...DB472, cabFace: db472Face(true), fittings: db472Fittings(true) };
const series = (v?: ParamValues): ShinkansenSeries => ((v?.livery ?? "original") === "red" ? RED_SERIES : DB472);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function db472(v?: ParamValues): MeshBuilder { return buildSeries(series(v), P, v); }
export function db472Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(series(v), P, v); }

export const DB472_DESIGNS: ProceduralDesign[] = [seriesDesign("proc-vehicle-db-472", "DB 472/473", DB472, P, db472, db472Lod, "db-472", "uic")];
