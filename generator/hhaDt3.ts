// Hamburger Hochbahn type DT3 (Linke-Hofmann-Busch; prototype 1966, series 1968 - 1971): the
// three-car unit of the Hamburg U-Bahn, fed at 750 V DC from a side conductor rail touched from below,
// so no pantograph. Drawn on the series kit (shinkansen.ts) with its own cab faces (seriesCab.ts): a
// narrow lightweight steel body (2.48 m) clad in unpainted stainless sheet - ribbed below the windows,
// smooth above - with red double doors, and a red cab end.
//
// The unit is an end car, a shorter middle car and a second end car, every axle powered
// (Bo'Bo'Bo'Bo'), with no gangways between the cars (`noGangways`) and nothing on the plain roof. The kit gives every car its own two bogies (a car
// stands alone in the game). Two double doors a side on every car.
//
// One design `proc-vehicle-hha-dt3`: the end car (the default), the middle car, or the whole unit;
// two versions as liveries, each with its own face:
// - `dt3`: the original front - upright and flat with rounded corners, painted red, three windows
//   (the wide one in the middle under the destination display, a narrow one each side of it), the
//   lamps low on the face and the black grille along its foot (photo-hamburg-u-bahn-station-
//   landungsbrucke).
// - `dt3e`: the DT3-E, modernised 1994 - 2000 with a glass-fibre front like the DT4's - a white face
//   framed in red, the big black windscreen surround notched up by the white panel, the lamps in the
//   panel and the red bumper (photo-saarlandstrae-hamburg).
//
// Published figures (assets/hha-dt3/SOURCES.md): 39.52 m over the couplers for the unit, end cars
// 13.81 m and the middle car 10.72 m over their bodies, 2,480 mm wide, 3,350 mm high, floor 1,060 mm,
// bogie pivots 8.2 m apart (end car) and 6.68 m (middle car), 8 x 80 kW = 640 kW, 80 km/h in service,
// 46.65 t empty, 92 seats and 364 places. See docs/models/hha-dt3.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ProceduralDesign, ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";

/** Lengths over the couplers: 39.52 m for the unit; the middle car's 10.72 m body plus its coupling gaps. */
export const DT3_LENGTH = 39.52;
export const DT3_MID_LENGTH = 11.02;
export const DT3_END_LENGTH = (DT3_LENGTH - DT3_MID_LENGTH) / 2;
/** Crown (3,350 mm), shoulder, belly, skirt bottom and top over the rail; half width (2,480 mm). */
const C = 3.35;
const S = 3.1;
const [B, A, Y] = [0.62, 0.84, 0.9];
export const DT3_W = 1.24;
/** The coupler's head ahead of the face's tip. */
const REACH = 0.25;
/** The coupling gap the kit leaves at a body's inner end. */
const GAP = 0.15;

/** The passenger windows' sill and head; the ribbed cladding from the belly up to under the sill. */
export const DT3_WINDOWS: readonly [number, number] = [1.86, 2.78];
const RIBS: readonly [number, number] = [A + 0.08, 1.76];

// ---- the original front ----

/** Where the face meets the body: the roof's short roll over the flat face has reached the crown. */
const JOIN_OLD = 0.32;
/** The face's centre line [y, d behind the tip]: upright, leaning back a little up to the roof's roll. */
const PROFILE_OLD: Pt[] = [[B, 0.03], [A, 0], [1.6, 0], [2.4, 0.015], [3.0, 0.05], [3.16, 0.1], [3.27, 0.18], [C, JOIN_OLD]];
/** Measured on the reference photo: the panes from about 1.86 m to 2.86 m over the rail, the destination display above them. */
const DISPLAY_OLD: readonly [number, number] = [2.94, 3.13];
const PANES_OLD: readonly [number, number] = [1.86, 2.86];
const ROWS_OLD = [...new Set([...PROFILE_OLD.map(([y]) => y), 1.0, 1.2, PANES_OLD[0], PANES_OLD[1], DISPLAY_OLD[0], DISPLAY_OLD[1]])].sort((a, b) => a - b);
/** The three front windows' lateral spans: the wide one centred under the display, a narrow one each side. */
export const DT3_FRONT_PANES: ReadonlyArray<readonly [number, number]> = [[-1.12, -0.68], [-0.56, 0.56], [0.68, 1.12]];
const LAMP_OLD = 1.08;

export function dt3OldFace(): SeriesCabFace {
  return {
    dJoin: JOIN_OLD, reach: REACH, first: 3.6, roofFrom: C + 1, bulge: 0.01, tolerance: 0.03, cols: [4, 3, 1, 1],
    profile: PROFILE_OLD,
    // flat in plan with well rounded upright corners
    corner: [[B, 0.16], [2.0, 0.22], [3.05, 0.24], [C, 0.05]],
    rows: ROWS_OLD,
    // the black grille along the foot, red above it
    bands: () => [[0, A, "blackPanel"], [A, 9, "red"]],
    wrap: true,
    lodGlass: { hw: 1.0, y: PANES_OLD },
    masks: [
      // the black rubber frames of the three windows and of the display
      ...DT3_FRONT_PANES.map(([a, e]) => ({ lat: [a - 0.06, e + 0.06] as [number, number], y: [PANES_OLD[0] - 0.05, PANES_OLD[1] + 0.05] as [number, number], r: 0.1, mat: "rubber" })),
      { lat: [-0.5, 0.5], y: [DISPLAY_OLD[0] - 0.04, DISPLAY_OLD[1] + 0.03], r: 0.06, mat: "rubber" },
    ],
    panes: [
      // the wide window in the middle and a narrow one each side of it, the display over the wide one
      ...DT3_FRONT_PANES.map(([a, e]) => ({ lat: [a, e] as [number, number], y: PANES_OLD, r: 0.07 })),
      { lat: [-0.44, 0.44], y: DISPLAY_OLD, r: 0.03, mat: "display" },
    ],
    // the HHA emblem in white under the middle window
    texts: [{ text: "HHA", lat: 0, y: 1.55, h: 0.15, mat: "white" }],
    // the round head lamps and the red tail lamps beside them, low on the face
    lamps: [[-0.8, LAMP_OLD, 0.07, "lampHead"], [0.8, LAMP_OLD, 0.07, "lampHead"], [-0.6, LAMP_OLD, 0.05, "lampRed"], [0.6, LAMP_OLD, 0.05, "lampRed"]],
    wipers: [[[0.5, 1.92], [0.1, 2.6]]],
  };
}

// ---- the DT3-E front ----

const JOIN_E = 0.5;
const BUMPER = 0.86;
const WINDOW_E: readonly [number, number] = [1.68, 3.14];
const SCREEN_E: readonly [number, number] = [2.0, 2.88];
const DISPLAY_E: readonly [number, number] = [2.94, 3.1];
const LAMP_E = 1.5;
/** The face's centre line: upright from the bumper to the panel, the windscreen leaning back into the roof's roll. */
const PROFILE_E: Pt[] = [[B, 0.03], [BUMPER, 0], [1.0, 0], [1.6, 0.01], [WINDOW_E[0], 0.03], [2.4, 0.1], [2.95, 0.18], [3.15, 0.26], [3.27, 0.36], [C, JOIN_E]];
const ROWS_E = [...new Set([...PROFILE_E.map(([y]) => y), 1.2, 1.95, SCREEN_E[0], SCREEN_E[1], DISPLAY_E[0], DISPLAY_E[1]])].sort((a, b) => a - b);

export function dt3eFace(): SeriesCabFace {
  return {
    dJoin: JOIN_E, reach: REACH, first: 3.6, roofFrom: C + 1, bulge: 0.015, tolerance: 0.03, cols: [4, 3, 1, 1],
    profile: PROFILE_E,
    corner: [[B, 0.12], [1.6, 0.14], [2.9, 0.2], [3.25, 0.26], [C, 0.05]],
    rows: ROWS_E,
    // the red bumper, the white face
    bands: () => [[0, BUMPER, "red"], [BUMPER, 9, "white"]],
    wrap: true,
    lodGlass: { hw: 1.0, y: SCREEN_E },
    lodPaint: [{ lat: [-1.12, 1.12], y: [WINDOW_E[0], WINDOW_E[1]], mat: "blackPanel" }],
    masks: [
      // the red frame round the face's edges, down to the bumper
      { lat: [-1.3, -1.1], y: [BUMPER, 9], r: 0, mat: "red" },
      { lat: [1.1, 1.3], y: [BUMPER, 9], r: 0, mat: "red" },
      // the black surround of the windscreen and the display, the white panel notched up into it
      { lat: [-1.1, 1.1], y: WINDOW_E, r: 0.1, mat: "rubber" },
      { lat: [-0.62, 0.62], y: [WINDOW_E[0] - 0.05, 1.96], r: 0.08, mat: "white" },
      // the lamps' black housings in the white panel
      { lat: [-1.04, -0.7], y: [LAMP_E - 0.11, LAMP_E + 0.11], r: 0.04, mat: "rubber" },
      { lat: [0.7, 1.04], y: [LAMP_E - 0.11, LAMP_E + 0.11], r: 0.04, mat: "rubber" },
    ],
    panes: [
      { lat: [-1.02, 1.02], y: SCREEN_E, r: 0.06 },
      { lat: [-0.76, 0.6], y: DISPLAY_E, r: 0.02, mat: "display" },
    ],
    texts: [{ text: "HOCHBAHN", lat: -0.1, y: 1.24, h: 0.11, mat: "ink" }],
    // a head lamp and a tail lamp in each housing
    lamps: [[-0.94, LAMP_E, 0.06, "lampRed"], [0.94, LAMP_E, 0.06, "lampRed"], [-0.8, LAMP_E, 0.06, "lampHead"], [0.8, LAMP_E, 0.06, "lampHead"]],
    wipers: [[[0.15, 2.04], [0.65, 2.72]]],
  };
}

// ---- the sides ----

/** Body spans of a 1.3 m double sliding door centred at d, its two leaves parting. */
const door = (d: number): Array<readonly [number, number, number]> => [[d - 0.65, d, -1], [d, d + 0.65, 1]];
/** n windows 1.1 m wide at a 1.3 m pitch, centred in [a, e]. */
const group = (a: number, e: number, n: number): Array<readonly [number, number]> => {
  const m = (a + e) / 2, first = m - ((n - 1) * 1.3) / 2;
  return Array.from({ length: n }, (_, i) => [first + i * 1.3 - 0.55, first + i * 1.3 + 0.55] as const);
};

/** The end car's body behind the face's join: the same for both fronts (the DT3-E's join lies further back). */
const endBody = (join: number) => DT3_END_LENGTH - join - REACH - GAP;
const MID_BODY = DT3_MID_LENGTH - 2 * GAP;
/** Door centres: d behind the face's tip on the end car, behind the +X end on the middle car. */
export const DT3_END_DOORS = [3.6, 9.95];
export const DT3_MID_DOORS = [3.0, MID_BODY - 3.0];
/** The cab's side window and door just behind the face (d behind the tip). */
const CREW: readonly [number, number] = [0.55, 1.2];

/** The end car (d behind the face's join): one window ahead of the first door, three between the doors, two behind. */
function endLayout(join: number): SeriesLayout {
  const ed = DT3_END_DOORS.map((d) => d - join);
  return {
    doors: ed.flatMap(door),
    windows: [...group(CREW[1] - join + 0.15, ed[0]! - 0.8, 1), ...group(ed[0]! + 0.8, ed[1]! - 0.8, 3), ...group(ed[1]! + 0.8, endBody(join) - 0.15, 2)],
  };
}
const md = DT3_MID_DOORS;
/** The middle car (d behind its +X end): one window at each end, two between the doors. */
const MIDDLE: SeriesLayout = {
  doors: md.flatMap(door),
  windows: [...group(0.15, md[0]! - 0.8, 1), ...group(md[0]! + 0.8, md[1]! - 0.8, 2), ...group(md[1]! + 0.8, MID_BODY - 0.15, 1)],
};

/** The bogies: the end car's pivots 8.2 m apart, the outer one 2.3 m inside the coupling plane; the middle car's 6.68 m apart. */
const END_OUT = 2.3;
const endBogies = (join: number): readonly [number, number] => [END_OUT - REACH - join, END_OUT + 8.2 - REACH - join];
const MID_BOGIES: readonly [number, number] = [(MID_BODY - 6.68) / 2, (MID_BODY + 6.68) / 2];

/** Stainless sides, ribbed below the windows, red doors; the face's red and white. */
function livery(title: string, number: string): ShinkansenLivery {
  const bands = [[0, A, "skirtG"], [A, 9, "steel"]] as const;
  return {
    title, number,
    palette: {
      steel: { color: "#b9bdc0", metallic: 0.55, roughness: 0.42 }, flute: { color: "#a3a8ac", metallic: 0.6, roughness: 0.4 }, red: c("#e2412a", 0.4), white: c("#f4f4f1", 0.35),
      skirtG: c("#4a4e51", 0.6), roofG: c("#8e9295", 0.6),
      rubber: c("#141516", 0.6), blackPanel: c("#141516", 0.6), ink: c("#2c2e30", 0.5), numInk: c("#2a2b2c", 0.5), vent: c("#55595c", 0.6), buffer: c("#2a2b2c", 0.6),
      display: { color: "#16181a", metallic: 0.2, roughness: 0.15, glass: true },
    },
    bands,
    doors: [[0, A, "skirtG"], [A, 9, "red"]],
    roof: "roofG", skirt: "skirtG",
    lodSides: [[0, A, "skirtG"], [A, 9, "steel"]],
  };
}

const DT3_LIVERY: ShinkansenLivery = livery("DT3", "9603");
const DT3E_LIVERY: ShinkansenLivery = livery("DT3-E", "873");

/** The cab door, the coupler and the underfloor cases; the roof is plain (no fans or hoods on it). */
function fittings(join: number) {
  return (m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void => {
    const blk = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
    if (car.end) {
      m.scope("crew door", () => {
        // the cab's hinged door on both sides, its tall window in the upper half
        const [d0, d1] = [CREW[0] - join, CREW[1] - join];
        for (const sd of [1, -1]) {
          const z = sd * (DT3_W + 0.006);
          const [p0, p1] = (sd > 0 ? [z - 0.004, z + 0.006] : [z - 0.006, z + 0.004]) as [number, number];
          blk("rubber", d0, d0 + 0.02, 0.95, 2.95, p0, p1);
          blk("rubber", d1 - 0.02, d1, 0.95, 2.95, p0, p1);
          blk("rubber", d0, d1, 2.93, 2.95, p0, p1);
          blk("glass", d0 + 0.08, d1 - 0.08, 1.8, 2.8, p0, p1 + 0.002);
        }
      });
      m.scope("coupler", () => {
        // the Scharfenberg coupler under the face, its head on the coupling plane REACH ahead of the tip
        const tip = X(-join), k = Math.sign(tip - X(0));
        const out = (mat: string, a: number, e: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(tip + k * a, tip + k * e), Math.max(tip + k * a, tip + k * e), y0, y1, z0, z1);
        out("under", -0.3, REACH - 0.08, 0.66, 0.76, -0.08, 0.08);
        out("under", REACH - 0.08, REACH, 0.6, 0.82, -0.17, 0.17);
      });
    }
    m.scope("underfloor", () => {
      // the resistor and control cases between the bogies
      const [t0, t1] = [Math.min(car.trucks[0]!, car.trucks[1]!), Math.max(car.trucks[0]!, car.trucks[1]!)];
      blk("under", t0 + 1.8, t1 - 1.8, B - 0.32, B, -0.95, 0.95);
    });
  };
}

function series(face: SeriesCabFace, join: number, liveries: Record<string, ShinkansenLivery>): ShinkansenSeries {
  return {
    endLength: DT3_END_LENGTH, midLength: DT3_MID_LENGTH, W: DT3_W, Y, S, C, lean: 1.0, B, A,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face,
    windows: [DT3_WINDOWS], windowW: 1.1, pitch: 1.3, windowCornerR: 0.1, door: [0.98, 2.95, 1.7, 2.7], doorW: 1.3, doorGlassW: 0.4, doorGlassR: 0.08,
    layout: { end: endLayout(join), middle: MIDDLE },
    // the stainless cladding's horizontal ribs below the windows
    fluting: [{ y0: RIBS[0], y1: RIBS[1], pitch: 0.09, mat: "flute" }],
    bogieCentres: 8.2, wheelR: 0.41, wheelbase: 2.3, endBogies: endBogies(join), midBogies: MID_BOGIES,
    // fed from the conductor rail: no pantograph
    metro: true,
    // no gangways between the cars: every car a closed box, its inner end plain
    noGangways: true,
    couplerY: 0.75,
    fittings: fittings(join),
    cars: [3],
    liveries,
    // 46.65 t empty for the unit; every axle powered, 640 kW for the unit
    weight: { end: 16.0, middle: 14.65 }, power: 213, maxspeed: 80,
  };
}

const LIVERIES = { dt3: DT3_LIVERY, dt3e: DT3E_LIVERY };
export const DT3: ShinkansenSeries = series(dt3OldFace(), JOIN_OLD, LIVERIES);
const DT3E: ShinkansenSeries = series(dt3eFace(), JOIN_E, LIVERIES);

const P = seriesParams(DT3);
const pick = (v?: ParamValues): ShinkansenSeries => ((v?.livery ?? "dt3") === "dt3e" ? DT3E : DT3);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function hhaDt3(v?: ParamValues): MeshBuilder { return buildSeries(pick(v), P, v); }
export function hhaDt3Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(pick(v), P, v); }

export const DT3_DESIGNS: ProceduralDesign[] = [seriesDesign("proc-vehicle-hha-dt3", "HHA DT3", DT3, P, hhaDt3, hhaDt3Lod, "hha-dt3", "uic")];
