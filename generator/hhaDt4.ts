// Hamburger Hochbahn type DT4 (LHB, ABB / Adtranz / Bombardier; 1988 - 2005): the four-car unit of
// the Hamburg U-Bahn, fed at 750 V DC from a side conductor rail touched from below, so no pantograph.
// Drawn on the series kit (shinkansen.ts) with its own cab face (seriesCab.ts): a narrow stainless
// body (2.58 m) and a flat cab front, its lower part upright with the white panel, the red stripe and
// the grey skirt, the big windscreen above it leaning back into the roof's roll.
//
// The unit is two permanently coupled halves, each a cab body and an inner body (Bo'2'Bo' + Bo'2'Bo'):
// the cab body's motor bogie under its cab end, the inner body's under the coupling between the two
// halves, and one trailer bogie under each half's joint carrying both bodies. The kit gives every car
// its own two bogies (a car stands alone in the game), so each body here keeps its own trailer bogie
// close to the joint - two bogies there in place of the one shared one. No gangways: a window in
// each inner end wall; two double doors a side on every body.
//
// One design `proc-vehicle-hha-dt4`: the cab body (the default), the inner body, or the whole unit
// (`cars` 2 .. 4); two liveries:
// - `original`: white, a light grey band at window height with a red stripe over it, and on the cab
//   sides a grey sweep edged in red running down to the face's foot (photo-clp-20060902; the
//   de.wikipedia description of the 1988 livery); the raised red HHA letters on the face.
// - `dt45`: the DT4.5's darker grey (from 2000, later carried by the older units too) and the smooth
//   face panel with the HOCHBAHN emblem (photo-dt4-u-bahn-u4-uberseequartier, photo-dt4-hc).
//
// Published figures (assets/hha-dt4/SOURCES.md): 60.28 m over the couplers for the unit, 2,580 mm
// wide, 3,370 mm high, floor 1,030 mm, trailer bogie pivots 4.4 m apart and 8.9 m from the motor
// bogie's, motor bogie wheelbase 2.1 m, trailer bogie 2.55 m, 8 x 125 kW = 1,000 kW, 80 km/h,
// 76.9 t empty, 182 seats and 223 standing. See docs/models/hha-dt4.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ProceduralDesign, ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";

/** Lengths over the couplers: 60.28 m for the unit, the cab body a little longer than the inner one. */
export const DT4_LENGTH = 60.28;
export const DT4_END_LENGTH = 15.3;
export const DT4_MID_LENGTH = (DT4_LENGTH - 2 * DT4_END_LENGTH) / 2;
/** Where the face meets the body: the roof's roll over the windscreen has reached the crown. */
const JOIN = 0.5;
/** Crown (3,370 mm), shoulder, belly, skirt bottom and top over the rail; half width (2,580 mm). */
const C = 3.37;
const S = 3.12;
const [B, A, Y] = [0.62, 0.84, 0.9];
export const DT4_W = 1.29;
/** The coupler's head ahead of the face's tip. */
const REACH = 0.25;
/** The coupling gap the kit leaves at a body's inner end. */
const GAP = 0.15;

/** The passenger windows' sill and head; the grey band round them and the red stripe over it. */
export const DT4_WINDOWS: readonly [number, number] = [1.92, 2.78];
const GREY_BAND: readonly [number, number] = [1.84, 2.84];
const RED_BAND: readonly [number, number] = [2.84, 3.02];
/** The inner end walls' window (z0, z1, y0, y1): no gangway between the bodies. */
export const DT4_END_WINDOWS: ReadonlyArray<readonly [number, number, number, number]> = [[-0.55, 0.55, DT4_WINDOWS[0], DT4_WINDOWS[1]]];

/** Face heights: the grey skirt's top, the red stripe, the white panel's top, the windscreen. */
const SKIRT_TOP = 0.86;
const STRIPE: readonly [number, number] = [0.86, 0.97];
const PANEL_TOP = 1.58;
const WINDOW: readonly [number, number] = [1.66, 3.0];
const DISPLAY: readonly [number, number] = [2.74, 2.94];

/**
 * The face's centre line [y, d behind the tip] (photo-clp-20060902 head-on and in profile in
 * photo-dt4-hc): upright from the skirt to the panel's top, the windscreen leaning back about 0.2 m
 * over its height, the roof rolling over to the crown half a metre behind the tip.
 */
const PROFILE: Pt[] = [
  [B, 0.02], [SKIRT_TOP, 0], [STRIPE[1], 0], [PANEL_TOP, 0.01], [WINDOW[0], 0.03], [2.4, 0.1], [WINDOW[1], 0.19], [3.12, 0.25], [3.25, 0.33], [3.33, 0.41], [C, JOIN],
];
const ROWS = [...new Set([...PROFILE.map(([y]) => y), 1.2, 1.75, DISPLAY[0], DISPLAY[1]])].sort((a, b) => a - b);

/** The lamps low in the windscreen's surround: a head lamp and a tail lamp each side. */
const LAMP_Y = 1.76;

export function dt4Face(dt45: boolean): SeriesCabFace {
  return {
    dJoin: JOIN, reach: REACH, first: 4.0, roofFrom: C + 1, bulge: 0.015, tolerance: 0.03, cols: [4, 3, 1, 1],
    profile: PROFILE,
    // square in plan with rounded corners, the corners widening into the roof's roll
    corner: [[B, 0.12], [PANEL_TOP, 0.14], [WINDOW[1], 0.2], [3.25, 0.26], [C, 0.05]],
    rows: ROWS,
    // the grey skirt, the red stripe, the white panel and the windscreen's surround up to the roof
    bands: () => [[0, STRIPE[0], "skirtG"], [STRIPE[0], STRIPE[1], "red"], [STRIPE[1], 9, "body"]],
    wrap: true,
    lodGlass: { hw: 1.05, y: WINDOW },
    lodPaint: [{ lat: [-1.18, 1.18], y: [PANEL_TOP, C - 0.2], mat: "blackPanel" }],
    masks: [
      // the black surround of the windscreen, carried down at the sides round the lamps; between the
      // lamp pods the white panel rises to the driver's desk (photo-clp-20060902)
      { lat: [-1.18, 1.18], y: [1.86, 3.12], r: 0.12, mat: "rubber" },
      { lat: [-1.18, -0.5], y: [PANEL_TOP, 2.0], r: 0.1, mat: "rubber" },
      { lat: [0.5, 1.18], y: [PANEL_TOP, 2.0], r: 0.1, mat: "rubber" },
    ],
    panes: [
      // the one big windscreen, its glass running on down at the sides over the lamps: the lamps sit
      // behind the same glass, so windscreen and lamps read as one dark band
      { lat: [-1.08, 1.08], y: [1.94, WINDOW[1]], r: 0.08 },
      { lat: [-1.08, -0.58], y: [WINDOW[0], 2.1], r: 0.07 },
      { lat: [0.58, 1.08], y: [WINDOW[0], 2.1], r: 0.07 },
      // the destination display inside the glass at its top
      { lat: [-0.72, 0.72], y: DISPLAY, r: 0.02, mat: "display" },
    ],
    // the raised red HHA letters (DT4.1 - DT4.4) or the HOCHBAHN emblem on the smooth panel (DT4.5)
    texts: dt45
      ? [{ text: "HOCHBAHN", lat: 0.08, y: 1.2, h: 0.11, mat: "ink" }]
      : [{ text: "HHA", lat: 0, y: 1.16, h: 0.2, mat: "red" }],
    // a white head lamp inboard and a red tail lamp outboard, each side
    lamps: [[-0.78, LAMP_Y, 0.07, "lampHead"], [0.78, LAMP_Y, 0.07, "lampHead"], [-1.0, LAMP_Y, 0.06, "lampRed"], [1.0, LAMP_Y, 0.06, "lampRed"]],
    wipers: [[[-0.35, 1.98], [-0.85, 2.6]]],
  };
}

/** Body spans of a 1.3 m double sliding plug door centred at d, its two leaves parting. */
const door = (d: number): Array<readonly [number, number, number]> => [[d - 0.65, d, -1], [d, d + 0.65, 1]];
/** n windows 1.1 m wide at a 1.3 m pitch, centred in [a, e]. */
const group = (a: number, e: number, n: number): Array<readonly [number, number]> => {
  const m = (a + e) / 2, first = m - ((n - 1) * 1.3) / 2;
  return Array.from({ length: n }, (_, i) => [first + i * 1.3 - 0.55, first + i * 1.3 + 0.55] as const);
};

const END_BODY = DT4_END_LENGTH - JOIN - REACH - GAP;
const MID_BODY = DT4_MID_LENGTH - 2 * GAP;
/** Door centres: d behind the face's tip on the cab body, behind the +X end on the inner body. */
export const DT4_END_DOORS = [4.15, 10.85];
export const DT4_MID_DOORS = [3.75, 10.79];
/** The crew door just behind the face (d behind the tip). */
const CREW: readonly [number, number] = [0.7, 1.4];

const ed = DT4_END_DOORS.map((d) => d - JOIN);
/** The cab body (d behind the face's join): one window ahead of the first door, four between the doors, two behind. */
const END: SeriesLayout = {
  doors: ed.flatMap(door),
  windows: [...group(CREW[1] - JOIN + 0.15, ed[0]! - 0.8, 1), ...group(ed[0]! + 0.8, ed[1]! - 0.8, 4), ...group(ed[1]! + 0.8, END_BODY - 0.2, 2)],
};
const md = DT4_MID_DOORS;
/** The inner body (d behind its +X end): two windows at each end, four between the doors. */
const MIDDLE: SeriesLayout = {
  doors: md.flatMap(door),
  windows: [...group(0.2, md[0]! - 0.8, 2), ...group(md[0]! + 0.8, md[1]! - 0.8, 4), ...group(md[1]! + 0.8, MID_BODY - 0.2, 2)],
};

/**
 * The bogies: the motor bogie's pivot 3.97 m inside the coupling plane at the half's outer ends; the
 * trailer bogie, which the real unit shares under each half's joint, drawn under each body 1.9 m
 * inside the joint's coupling plane.
 */
const MOTOR_IN = 3.97;
const TRAILER_IN = 1.9;
const END_BOGIES: readonly [number, number] = [MOTOR_IN - REACH - JOIN, END_BODY + GAP - TRAILER_IN];
/** The inner body by its place in the half: its trailer bogie toward the cab body. */
const MID_TOWARD_FRONT: readonly [number, number] = [TRAILER_IN - GAP, MID_BODY + GAP - MOTOR_IN];
const MID_TOWARD_BACK: readonly [number, number] = [MOTOR_IN - GAP, MID_BODY + GAP - TRAILER_IN];

/** White, the grey window band, the red stripe over it and the cab sides' sweep, with the face's grey shade; a white roof. */
function livery(title: string, number: string, grey: string): ShinkansenLivery {
  const bands = [[0, A, "skirtG"], [A, GREY_BAND[0], "body"], [GREY_BAND[0], GREY_BAND[1], "grey"], [RED_BAND[0], RED_BAND[1], "red"], [RED_BAND[1], 9, "body"]] as const;
  return {
    title, number,
    palette: {
      body: c("#f7f7f4", 0.35), grey: c(grey, 0.4), red: c("#d3202a", 0.4), skirtG: c("#55595c", 0.6), roofG: c("#f7f7f4", 0.45),
      rubber: c("#141516", 0.6), blackPanel: c("#141516", 0.6), ink: c("#3a3d40", 0.5), numInk: c("#2a2b2c", 0.5), buffer: c("#d0262c", 0.6),
      display: { color: "#16181a", metallic: 0.2, roughness: 0.15, glass: true },
    },
    bands,
    // the door leaves white, the red stripe carried across their heads (photo-dt4-u-bahn-u4)
    doors: [[0, A, "skirtG"], [A, RED_BAND[0], "body"], [RED_BAND[0], 9, "red"]],
    roof: "roofG", skirt: "skirtG",
    // the cab sides: a grey sweep from the window band down to the face's foot, edged in red at its front
    endSweeps: [
      // the grey ends at the red stripe's foot: the stripe runs on unbroken over it to the red edge
      { mat: "grey", front: [[A, 0.12], [RED_BAND[0], 1.15]], back: [[A, 0.9], [GREY_BAND[0], 2.6], [RED_BAND[0], 2.6]], top: RED_BAND[0] },
      { mat: "red", front: [[A, 0.0], [S, 1.25]], back: [[A, 0.12], [S, 1.45]] },
    ],
    lodSides: [[0, A, "skirtG"], [A, GREY_BAND[0], "body"], [GREY_BAND[0], GREY_BAND[1], "grey"], [RED_BAND[0], RED_BAND[1], "red"], [RED_BAND[1], 9, "body"]],
  };
}

/** As delivered from 1988: the light grey band. */
const ORIGINAL: ShinkansenLivery = livery("Original", "9101", "#93989b");
/** The DT4.5's darker grey (2000), later on the whole class. */
const DT45: ShinkansenLivery = livery("DT4.5", "9187", "#62676a");

/** The crew door, the coupler and the red buffers, the roof vents and the underfloor cases. */
function dt4Fittings(m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const blk = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  if (car.end) {
    m.scope("crew door", () => {
      // the cab's hinged door on both sides, its rounded window in the upper half
      const [d0, d1] = [CREW[0] - JOIN, CREW[1] - JOIN];
      for (const sd of [1, -1]) {
        const z = sd * (DT4_W + 0.006);
        const zz = (a: number, e: number) => (sd > 0 ? [z - a, z + e] : [z - e, z + a]) as [number, number];
        const [p0, p1] = zz(0.004, 0.006);
        blk("rubber", d0, d0 + 0.02, 0.95, 3.0, p0, p1);
        blk("rubber", d1 - 0.02, d1, 0.95, 3.0, p0, p1);
        blk("rubber", d0, d1, 2.98, 3.0, p0, p1);
        blk("glass", d0 + 0.1, d1 - 0.1, 1.95, 2.82, p0, p1 + 0.002);
      }
    });
    m.scope("coupler", () => {
      // the Scharfenberg coupler under the face, its head on the coupling plane REACH ahead of the tip,
      // and the two red rubber buffer blocks on the skirt
      const tip = X(-JOIN), k = Math.sign(tip - X(0));
      const out = (mat: string, a: number, e: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(tip + k * a, tip + k * e), Math.max(tip + k * a, tip + k * e), y0, y1, z0, z1);
      out("under", -0.3, REACH - 0.08, 0.66, 0.76, -0.08, 0.08);
      out("under", REACH - 0.08, REACH, 0.6, 0.82, -0.17, 0.17);
      for (const sd of [1, -1]) out("buffer", -0.02, 0.07, 0.64, 0.84, sd > 0 ? 0.62 : -1.02, sd > 0 ? 1.02 : -0.62);
    });
  }
  m.scope("roof equipment", () => {
    // the air conditioning's low hoods along the crown, white like the roof
    const L = car.end ? END_BODY : MID_BODY;
    for (const d of [L * 0.3, L * 0.7]) blk("body", d - 0.8, d + 0.8, C - 0.04, C + 0.06, -0.45, 0.45);
  });
  m.scope("underfloor", () => {
    // the converter and resistor cases between the bogies; the collector shoes' beams by the motor bogie
    const [t0, t1] = [Math.min(car.trucks[0]!, car.trucks[1]!), Math.max(car.trucks[0]!, car.trucks[1]!)];
    blk("under", t0 + 1.9, t1 - 1.9, B - 0.34, B, -1.0, 1.0);
  });
}

export const DT4: ShinkansenSeries = {
  endLength: DT4_END_LENGTH, midLength: DT4_MID_LENGTH, W: DT4_W, Y, S, C, lean: 1.0, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: dt4Face(false),
  // the windows in their black frames; the sliding plug doors' two leaves each with a tall window from
  // hip height up to the window heads
  windows: [DT4_WINDOWS], windowW: 1.1, pitch: 1.3, windowCornerR: 0.07, door: [0.98, 2.98, 1.2, 2.76], doorW: 1.3, doorGlassW: 0.46, doorGlassR: 0.07,
  layout: { end: END, middle: MIDDLE },
  // motor bogies of 2.1 m and trailer bogies of 2.55 m; drawn with one wheelbase
  bogieCentres: 8.9, wheelR: 0.36, wheelbase: 2.3, endBogies: END_BOGIES, midBogies: MID_TOWARD_FRONT,
  // the second half's inner body turned: its motor bogie toward the first half
  middleCarAt: (n, k) => (n === 4 && k === 2 ? { midBogies: MID_TOWARD_BACK } : undefined),
  // fed from the conductor rail: no pantograph
  metro: true,
  // no gangways between the bodies: a window in each inner end wall, at the side windows' height
  endWindows: DT4_END_WINDOWS,
  // the joint's rig part shrunk to a cover round the coupling bar: no gangway bellows between the bodies
  jointShroudProfile: [[-0.22, 0.66], [0.22, 0.66], [0.22, 0.84], [-0.22, 0.84]],
  couplerY: 0.75,
  fittings: dt4Fittings,
  cars: [4],
  liveries: { original: ORIGINAL, dt45: DT45 },
  // 76.9 t empty for the unit; every body with one motor bogie of 2 x 125 kW
  weight: { end: 19.6, middle: 18.85 }, power: 250, maxspeed: 80,
};

const P = seriesParams(DT4);

// the DT4.5's own face: the HOCHBAHN emblem on the smooth panel
const DT45_SERIES: ShinkansenSeries = { ...DT4, cabFace: dt4Face(true) };
const series = (v?: ParamValues): ShinkansenSeries => ((v?.livery ?? "original") === "dt45" ? DT45_SERIES : DT4);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function hhaDt4(v?: ParamValues): MeshBuilder { return buildSeries(series(v), P, v); }
export function hhaDt4Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(series(v), P, v); }

export const DT4_DESIGNS: ProceduralDesign[] = [seriesDesign("proc-vehicle-hha-dt4", "HHA DT4", DT4, P, hhaDt4, hhaDt4Lod, "hha-dt4", "uic")];
