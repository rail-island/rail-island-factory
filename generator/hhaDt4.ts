// Hamburger Hochbahn type DT4 (LHB, ABB / Adtranz / Bombardier; 1988 - 2005): the four-car unit of
// the Hamburg U-Bahn, fed at 750 V DC from a side conductor rail touched from below, so no pantograph.
// Drawn on the series kit (shinkansen.ts): a narrow body (2.58 m), its sides leaning in from the floor
// up, with the cab of hhaDt4Nose.ts and the fittings and bogies of hhaDt4Car.ts.
//
// The unit is two permanently coupled halves, each a cab body and an inner body (Bo'2'Bo' + Bo'2'Bo'):
// the cab body's motor bogie under its cab end, the inner body's under the coupling between the two
// halves, and one trailer bogie under each half's joint carrying both bodies. The kit gives every car
// its own two bogies (a car stands alone in the game), so each body here keeps its own trailer bogie
// close to the joint - two bogies there in place of the one shared one. No gangways: a window in
// each inner end wall; two double doors a side on every body.
//
// One design `proc-vehicle-hha-dt4`: the cab body (the default), the inner body, or the whole unit
// (`cars` 2 .. 4); two liveries, each a photographed unit:
// - `original`: unit 128-4 in 2004 (photo-hamburg-u-bahn-hauptbahnhof-nord-2): the light grey window
//   band, the raised red HHA letters on the face and the round red emblem on the cab's side.
// - `dt45`: unit 211-4 of the last series in 2018 (photo-hamburg-rail-2018-2): the dark grey later
//   carried by the older units too, the emblem and HOCHBAHN on the face.
//
// Published figures (assets/hha-dt4/SOURCES.md): 60.28 m over the couplers for the unit, 2,580 mm
// wide, 3,370 mm high, floor 1,030 mm, trailer bogie pivots 4.4 m apart and 8.9 m from the motor
// bogie's, motor bogie wheelbase 2.1 m, trailer bogie 2.55 m, 8 x 125 kW = 1,000 kW, 80 km/h,
// 76.9 t empty, 182 seats and 223 standing. See docs/models/hha-dt4.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ProceduralDesign, ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import { DT4_BODY, drawDt4Nose, GREY_FOOT, JOIN, REACH, RED_FOOT } from "./hhaDt4Nose.ts";
import { bogie, DOOR_Y, dt4Fittings, END_DOORS, END_WINDOWS, HALF, LEAF, LEAF_GLASS, MIDDLE_DOORS, MIDDLE_REAR, MIDDLE_WINDOWS, WHEEL_R, WINDOW_Y } from "./hhaDt4Car.ts";

/** Lengths over the couplers: 60.28 m for the unit, the cab body a little longer than the inner one. */
export const DT4_LENGTH = 60.28;
export const DT4_END_LENGTH = 15.3;
export const DT4_MID_LENGTH = (DT4_LENGTH - 2 * DT4_END_LENGTH) / 2;
export const DT4_W = DT4_BODY.W;
/** Where the bogies' places below are counted from at a body's inner end, inside the coupling plane. */
const GAP = 0.15;

/** The passenger windows' sill and head. */
export const DT4_WINDOWS: readonly [number, number] = [WINDOW_Y[0], WINDOW_Y[1]];
/** The inner end walls' window (z0, z1, y0, y1): no gangway between the bodies. */
export const DT4_END_WINDOWS: ReadonlyArray<readonly [number, number, number, number]> = [[-0.55, 0.55, DT4_WINDOWS[0], DT4_WINDOWS[1]]];

/** The kit's cab face left open: the fittings draw the cab (hhaDt4Nose.ts). The distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, reach: REACH, first: JOIN + 1.25, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[DT4_BODY.B, JOIN], [DT4_BODY.C, JOIN]], corner: [[DT4_BODY.B, 0.3], [DT4_BODY.C, 0.3]], rows: [DT4_BODY.B, DT4_BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.0, y: [1.6, 3.05] },
  lodBands: [[0, 1.09, "grey"], [1.09, 1.19, "red"], [1.19, 9, "body"]],
  lod: { profile: [[DT4_BODY.B, 0.0], [1.5, 0.1], [3.1, 0.42], [DT4_BODY.C, 0.9]], corner: [[DT4_BODY.B, 0.12], [DT4_BODY.C, 0.2]], cornerDepth: [[DT4_BODY.B, 0.1], [DT4_BODY.C, 0.1]], rows: [DT4_BODY.B, 1.5, 3.1, DT4_BODY.C] },
};

/** A double door centred at d, its two leaves parting. */
const door = (d: number): Array<readonly [number, number, number]> => [[d - LEAF, d, -1], [d, d + LEAF, 1]];
/** Door centres: d behind the face's tip on the cab body, behind the +X end on the inner body. */
export const DT4_END_DOORS = END_DOORS;
export const DT4_MID_DOORS = MIDDLE_DOORS;
/** The cab body: two doors with three windows between them, two behind. */
const END: SeriesLayout = { doors: END_DOORS.flatMap((d) => door(d - JOIN)), windows: END_WINDOWS.map((w) => [w[0] - JOIN, w[1] - JOIN] as const) };
/** The inner body from its end beside the cab body: two windows, a door, three windows, a door, one window; the rear half's turned. */
const MIDDLE: SeriesLayout = { doors: MIDDLE_DOORS.flatMap(door), windows: MIDDLE_WINDOWS.map((w) => [w[0], w[1]] as const) };
const TURNED: SeriesLayout = {
  doors: [...MIDDLE_DOORS].sort((a, b) => b - a).flatMap((d) => door(MIDDLE_REAR - d)),
  windows: [...MIDDLE_WINDOWS].sort((a, b) => b[0] - a[0]).map((w) => [MIDDLE_REAR - w[1], MIDDLE_REAR - w[0]] as const),
};

/**
 * The bogies: the motor bogie's pivot 3.97 m inside the coupling plane at the half's outer ends; the
 * trailer bogie, which the real unit shares under each half's joint, drawn under each body 1.9 m
 * inside the joint's coupling plane.
 */
const MOTOR_IN = 3.97;
const TRAILER_IN = 1.9;
const END_BOGIES: readonly [number, number] = [MOTOR_IN - REACH - JOIN, DT4_END_LENGTH - JOIN - REACH - TRAILER_IN];
/** The inner body by its place in the half: its trailer bogie toward the cab body. */
const MID_BODY = DT4_MID_LENGTH - 2 * GAP;
const MID_TOWARD_FRONT: readonly [number, number] = [TRAILER_IN - GAP, MID_BODY + GAP - MOTOR_IN];
const MID_TOWARD_BACK: readonly [number, number] = [MOTOR_IN - GAP, MID_BODY + GAP - TRAILER_IN];

const pane = (color: string) => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** White, the grey window band, the red band over it across the doors too; a white roof. */
function livery(title: string, grey: string, red: string, recess: string): ShinkansenLivery {
  const bands = [[0, GREY_FOOT, "body"], [GREY_FOOT, RED_FOOT, "grey"], [RED_FOOT, DT4_BODY.S, "red"], [DT4_BODY.S, 9, "body"]] as const;
  return {
    // the numbers stand on the face and the roof's edge, none on the sides
    title, number: "",
    palette: {
      body: c("#f3f3ef", 0.35), grey: c(grey, 0.4), red: c(red, 0.4), roofG: c("#f3f3ef", 0.45),
      rubber: c("#141516", 0.6), blackPanel: c("#101214", 0.25), frameWhite: c("#fafaf6", 0.45), ink: c("#2a2d31", 0.5), markBlue: c("#22356e", 0.5),
      screenGlass: pane("#37444c"), cabGlass: pane("#2c343a"),
      display: c("#15180f", 0.35), displayLit: { color: "#d6e23a", roughness: 0.5 },
      lampRing: c("#8c9296", 0.3), buffer: c(red, 0.55), arrowOrange: c("#dfa05a", 0.5), arrowRed: c("#7d3029", 0.5), bumperDark: c(recess, 0.6), seamGrey: c("#8f9496", 0.6), stepGrey: c("#aeb2b1", 0.6), roofDark: c("#4d5256", 0.7),
      couplerSteel: c("#6f6c68", 0.6), couplerDark: c("#3b3a39", 0.7), caseDark: c("#393634", 0.8), caseGrey: c("#4a4643", 0.8),
      bogieFrame: c("#4f4943", 0.8), bogieLight: c("#6a6259", 0.75), rubberSpring: c("#1c1d1e", 0.9), damper: c("#857c70", 0.6), shoeBeam: c("#5b4a3c", 0.8), tread: c("#5a5652", 0.55), wheelPlate: c("#4a4743", 0.7),
    },
    bands,
    roof: "roofG", skirt: "body",
    leafShapes: [true, false].flatMap((inner) => [
      // the dark red arrow heads edged in orange beside the leaves' meeting edges
      { mat: "arrowOrange", inner, pts: [[0.035, 2.1], [0.115, 2.32], [0.035, 2.54]] as const },
      { mat: "arrowRed", inner, proud: 0.0115, pts: [[0.035, 2.17], [0.088, 2.32], [0.035, 2.47]] as const },
    ]),
  };
}
/** Unit 128-4 as it ran in 2004: the light grey band, the red leaning to orange. */
const ORIGINAL: ShinkansenLivery = livery("Original", "#94999b", "#d8321f", "#6f7477");
/** Unit 211-4 of the last series: the dark blue-grey. */
const DT45: ShinkansenLivery = livery("DT4.5", "#565e67", "#d3202a", "#444b53");

/** The cab, the sides' marks, the roof and the underfloor; `turned` the rear half's inner body. */
const fittings = (dt45: boolean, turned: boolean) => (m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void => {
  if (car.end) drawDt4Nose(m, (d) => X(d - JOIN), dt45);
  dt4Fittings(m, X, car.end, turned, car.trucks, dt45);
};

function seriesOf(dt45: boolean): ShinkansenSeries {
  return {
    endLength: DT4_END_LENGTH, midLength: DT4_MID_LENGTH, W: DT4_W, Y: DT4_BODY.Y, S: DT4_BODY.S, C: DT4_BODY.C, lean: DT4_BODY.top / DT4_BODY.W, B: DT4_BODY.B, A: DT4_BODY.A,
    tiltSection: { wa: 1, wl: 1, roof: DT4_BODY.roof },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
    windows: [DT4_WINDOWS], windowW: 1.28, pitch: 1.6, windowCornerR: 0.1, door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS[0], LEAF_GLASS[1]], doorW: 2 * LEAF, doorGlassW: LEAF_GLASS[2], doorGlassR: 0.1, noDoorStep: true,
    layout: { end: END, middle: MIDDLE },
    // motor bogies of 2.1 m and trailer bogies of 2.55 m; drawn with one wheelbase
    bogieCentres: 8.9, wheelR: WHEEL_R, wheelbase: 2 * HALF, endBogies: END_BOGIES, midBogies: MID_TOWARD_FRONT, drawBogie: bogie, wholeSkirt: true,
    // the second half's inner body turned: its motor bogie toward the first half
    middleCarAt: (n, k) => (n === 4 && k === 2 ? { midBogies: MID_TOWARD_BACK, layout: { end: END, middle: TURNED }, fittings: fittings(dt45, true) } : undefined),
    // fed from the conductor rail: no pantograph
    metro: true,
    // no gangways between the bodies: a window in each inner end wall, at the side windows' height
    endWindows: DT4_END_WINDOWS,
    // the joint's rig part shrunk to a cover round the coupling bar: no gangway bellows between the bodies
    jointShroudProfile: [[-0.22, 0.66], [0.22, 0.66], [0.22, 0.84], [-0.22, 0.84]],
    couplerY: 0.75, ownCabCoupler: true,
    fittings: fittings(dt45, false),
    cars: [4],
    liveries: { original: ORIGINAL, dt45: DT45 },
    // 76.9 t empty for the unit; every body with one motor bogie of 2 x 125 kW
    weight: { end: 19.6, middle: 18.85 }, power: 250, maxspeed: 80,
  };
}
export const DT4: ShinkansenSeries = seriesOf(false);

const P = seriesParams(DT4);

// the DT4.5's own marks
const DT45_SERIES: ShinkansenSeries = seriesOf(true);
const series = (v?: ParamValues): ShinkansenSeries => ((v?.livery ?? "original") === "dt45" ? DT45_SERIES : DT4);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function hhaDt4(v?: ParamValues): MeshBuilder { return buildSeries(series(v), P, v); }
export function hhaDt4Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(series(v), P, v); }

export const DT4_DESIGNS: ProceduralDesign[] = [seriesDesign("proc-vehicle-hha-dt4", "HHA DT4", DT4, P, hhaDt4, hhaDt4Lod, "hha-dt4", "uic")];
