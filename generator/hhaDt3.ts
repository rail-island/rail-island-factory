// Hamburger Hochbahn type DT3 (Linke-Hofmann-Busch; prototype 1966, series 1968 - 1971): the
// three-car unit of the Hamburg U-Bahn, fed at 750 V DC from a side conductor rail touched from below,
// so no pantograph. Drawn on the series kit (shinkansen.ts) with its own fronts (hhaDt3Face.ts) and its
// own sides, roof and bogies (hhaDt3Car.ts): a narrow body (2.48 m) clad in unpainted stainless sheet,
// seventeen ribs below the windows and smooth above, red double doors, a red cab end, pale collars at
// the inner ends.
//
// An end car, a shorter middle car and a second end car on four motor bogies (Bo'Bo'Bo'Bo'): one under
// each cab and one under each joint, no gangways between the cars. A lone car keeps its own half of a
// joint's bogie (`jacobs`).
//
// Two builds as liveries, each from photographs of that build:
// - `dt3`: the front the type was built with, as units 921 - 926 (the DT3-LZB) kept it to the end:
//   a U2 train (photo-u-bahn-hh-dt3-pa140168; its plate reads 92x, taken as 921), its first window on
//   the left side halved.
// - `dt3e`: the DT3-E, modernised 1994 - 2000: unit 817 of the U3 (photo-hha-train-817-at-landungsbruecken).
//
// Published figures (assets/hha-dt3/SOURCES.md): 39.52 m over the couplers for the unit, end cars
// 13.81 m and the middle car 10.72 m over their bodies, 2,480 mm wide, 3,350 mm high, floor 1,060 mm,
// bogie wheelbases 2.1 m (cab) and 2.55 m (joint), 8 x 80 kW = 640 kW, 80 km/h in service,
// 46.65 t empty, 92 seats and 364 places. See docs/models/hha-dt3.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ProceduralDesign, ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import type { LeafShape } from "./usTransit.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BELLY, CROWN, dt3eFace, dt3OldFace, FOOT, HALF_W, JOIN, SHOULDER } from "./hhaDt3Face.ts";
import { cabBogie, DOOR_Y, END_SIDES, END_VENTS, FIRST_WINDOW, HALF_WINDOW, jointBogie, loneAxle, MID_SIDES, MID_VENTS, RIBS, sides, underfloor, ventilators, WHEEL_R, WHEELBASE, WINDOW_Y, type Dt3Sides } from "./hhaDt3Car.ts";

export { dt3eFace, dt3OldFace } from "./hhaDt3Face.ts";

/** Lengths over the couplers: 39.52 m for the unit; the middle car's 10.72 m body plus its coupling gaps. */
export const DT3_LENGTH = 39.52;
export const DT3_MID_LENGTH = 11.02;
export const DT3_END_LENGTH = (DT3_LENGTH - DT3_MID_LENGTH) / 2;
export const DT3_W = HALF_W;
export const DT3_WINDOWS = WINDOW_Y;
/** Door centres: d behind the face's tip on the end car, behind the +X end on the middle car. */
export const DT3_END_DOORS = END_SIDES.doors.map(([a, e]) => (a + e) / 2);
export const DT3_MID_DOORS = MID_SIDES.doors.map(([a, e]) => (a + e) / 2);
/** The cab bogie's centre behind the tip: its axles stand at 2.55 m and 4.65 m on the side photograph. */
const CAB_BOGIE = 3.6;

/** A car's layout for the kit: each door as two leaves parting, the windows of both sides and of one side alone. */
function layout(s: Dt3Sides, join: number): SeriesLayout {
  const at = (w: Pt): Pt => [w[0] - join, w[1] - join];
  const rows: Array<ReadonlyArray<Pt>> = [s.windows.map(at), s.right.map(at), s.left.map(at)];
  return {
    doors: s.doors.flatMap(([a, e]): Array<readonly [number, number, number]> => { const m = (a + e) / 2 - join; return [[a - join, m, -1], [m, e - join, 1]]; }),
    windows: s.windows.map(at), rows, rowSides: [0, 1, -1],
  };
}

/** The leaves' long handles beside the meeting edge. */
const handles: LeafShape[] = [true, false].map((inner): LeafShape => ({ mat: "handle", inner, pts: [[0.115, 1.98], [0.145, 1.98], [0.145, 2.24], [0.115, 2.24]], proud: 0.0118 }));

/** Stainless sides, dark between the ribs; the red, the pale parts and the signs. The kit's number stays empty: hhaDt3Car.ts draws each car's plate. */
function livery(title: string): ShinkansenLivery {
  return {
    title, number: "",
    palette: {
      steel: { color: "#747b7f", metallic: 0.4, roughness: 0.42 }, steelDark: { color: "#50565a", metallic: 0.4, roughness: 0.5 },
      rib: { color: "#bcc3c7", metallic: 0.45, roughness: 0.35 }, ribShade: { color: "#51575b", metallic: 0.4, roughness: 0.5 },
      sash: { color: "#c3c8cb", metallic: 0.5, roughness: 0.35 }, cover: { color: "#b3b9bc", metallic: 0.4, roughness: 0.4 }, handle: c("#dfe2e3", 0.35),
      red: c("#db2f20", 0.38), redDark: c("#a52318", 0.45), white: c("#f3f1ea", 0.4), cream: c("#e9e6da", 0.5), roofG: c("#8b8783", 0.7), vent: c("#d3d4cf", 0.6),
      rubber: c("#17181a", 0.6), blackPanel: c("#101214", 0.3), recess: c("#1b1c1e", 0.8), ink: c("#202327", 0.5), plate: c("#e4e6e4", 0.5), seamGrey: c("#77787a", 0.6),
      signLit: c("#edece2", 0.35), signDark: c("#333b42", 0.3), signText: c("#dfe5e8", 0.4), signRed: c("#c8261c", 0.4), signOrange: c("#dd9a22", 0.4), signBlue: c("#20409c", 0.35), indicator: c("#c2401f", 0.35),
      bumperRib: c("#3a3b3e", 0.6), bumperGroove: c("#141516", 0.7), bumperRed: c("#9c231c", 0.45), bumperRedDark: c("#4a1512", 0.6), lampFrame: c("#c9c7bf", 0.5), wiperArm: c("#a9adb0", 0.4),
      coupler: c("#4b4d50", 0.6), couplerLight: c("#85888b", 0.5), warnYellow: c("#e6c21e", 0.5), under: c("#232427", 0.85), underGrey: c("#4b4c4c", 0.75),
      bogie: c("#3a3835", 0.8), bogieLight: c("#565350", 0.75), axle: c("#6b6e70", 0.5), tyre: c("#5c5f61", 0.45), wheelDisc: c("#34302d", 0.8), shoeBeam: c("#6b5a45", 0.8),
    },
    bands: [[0, BELLY, "underGrey"], [BELLY, RIBS.y0 - 0.02, "steelDark"], [RIBS.y0 - 0.02, RIBS.y1 + 0.02, "steelDark"], [RIBS.y1 + 0.02, 9, "steel"]],
    doors: [[0, 9, "red"]],
    leafEdgeStripe: { w: 0.085, mat: "sash" }, leafShapes: handles,
    roof: "roofG", skirt: "underGrey",
    lodSides: [[0, BELLY, "underGrey"], [BELLY, RIBS.y1, "ribShade"], [RIBS.y1, 9, "steel"]],
  };
}

function series(face: SeriesCabFace, rebuilt: boolean): ShinkansenSeries {
  const endSides: Dt3Sides = { ...END_SIDES, right: [FIRST_WINDOW], left: [rebuilt ? FIRST_WINDOW : HALF_WINDOW] };
  const unit = rebuilt ? "817" : "921";
  const end = layout(endSides, JOIN);
  return {
    endLength: DT3_END_LENGTH, midLength: DT3_MID_LENGTH, W: DT3_W, Y: BELLY, S: SHOULDER, C: CROWN, lean: 1.0, B: FOOT, A: 0.95,
    // upright flanks, the roof's edge rolled over tightly into a flat arch
    tiltSection: { wa: 0.995, wl: 0.98, roof: [[HALF_W - 0.004, 3.0], [1.205, 3.075], [1.14, 3.145], [1.0, 3.205], [0.75, 3.27], [0.4, 3.33]] },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face,
    windows: [WINDOW_Y, WINDOW_Y, WINDOW_Y], windowW: 1.2, pitch: 1.55, windowCornerR: 0.1, door: [DOOR_Y[0], DOOR_Y[1], 1.95, 2.735], doorW: 1.68, doorGlassW: 0.5, doorGlassR: 0.12, noDoorStep: true,
    layout: { end, middle: layout(MID_SIDES, 0) },
    // the same car at the unit's rear, drawn with the last figure of its number
    rearEnd: { layout: end },
    bodyStep: 4,
    // one bogie under each cab, one under each joint; a lone car keeps its own axle of it
    jacobs: true, bogieCentres: 10.4, wheelR: WHEEL_R, wheelbase: WHEELBASE.joint, endBogies: [CAB_BOGIE - JOIN, 0], wholeSkirt: true,
    drawBogie: (m, x) => cabBogie(m, x), drawJacobsBogie: (m, x) => jointBogie(m, x), drawLoneAxle: (m, x, k) => loneAxle(m, x, k),
    // fed from the conductor rail: no pantograph
    metro: true,
    // no gangways between the cars: every car a closed box, windows in its inner end walls
    noGangways: true, endWindows: [[-0.72, -0.28, 2.05, 2.72], [-0.2, 0.2, 2.05, 2.72], [0.28, 0.72, 2.05, 2.72]],
    couplerY: 0.75, ownCabCoupler: true,
    fittings: (m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; rearEndCar?: boolean }): void => {
      const join = car.end ? JOIN : 0;
      m.scope("sides", () => sides(m, b, X, { sides: car.end ? endSides : MID_SIDES, join, end: car.end, unit, figure: !car.end ? "2" : car.rearEndCar ? "3" : "1", rebuilt }));
      m.scope("roof", () => ventilators(m, b, X, car.end ? END_VENTS : MID_VENTS, join));
      m.scope("underfloor", () => { if (car.end) underfloor(m, X, 5.45 - JOIN, 11.75 - JOIN); else underfloor(m, X, 1.95, b.length - 1.95); });
    },
    cars: [3],
    liveries: LIVERIES,
    // 46.65 t empty for the unit; every axle powered, 640 kW for the unit
    weight: { end: 16.0, middle: 14.65 }, power: 213, maxspeed: 80,
  };
}

const LIVERIES: Record<string, ShinkansenLivery> = { dt3: livery("DT3"), dt3e: livery("DT3-E") };
export const DT3: ShinkansenSeries = series(dt3OldFace(), false);
export const DT3E: ShinkansenSeries = series(dt3eFace(), true);

const P = seriesParams(DT3);
const pick = (v?: ParamValues): ShinkansenSeries => ((v?.livery ?? "dt3") === "dt3e" ? DT3E : DT3);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function hhaDt3(v?: ParamValues): MeshBuilder { return buildSeries(pick(v), P, v); }
export function hhaDt3Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(pick(v), P, v); }

export const DT3_DESIGNS: ProceduralDesign[] = [seriesDesign("proc-vehicle-hha-dt3", "HHA DT3", DT3, P, hhaDt3, hhaDt3Lod, "hha-dt3", "uic")];
