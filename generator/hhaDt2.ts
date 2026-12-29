// Hamburger Hochbahn type DT2 (Linke-Hofmann-Busch, 1962 - 1966), as built and as the DT2-E of the
// 1984 - 1992 rebuild: the two-car unit of the Hamburg U-Bahn that came before the DT3, fed at 750 V DC from a side
// conductor rail touched from below, so no pantograph. Two like cars back to back, a motor bogie under each cab
// and one shared running bogie under the joint (Bo'2'Bo'), no gangway between them.
//
// On the series kit (shinkansen.ts) with its own front (hhaDt2Face.ts). The builder, the pressed steel section
// and the running gear are the DT3's (hhaDt3Car.ts), whose sides follow the DT2's: ribs below the windows, red double
// doors under pale covers, a pale collar at the inner end. A lone car keeps its own half of the joint's bogie (`jacobs`).
//
// Two builds as liveries: `dt2e` (the default), the rebuilt unit 770, and `dt2`, unit 9432/9433 (DT2.5 too, so on the
// same bogies) with the front of the 1960s, before the driver-only conversion added door indicators and front marks.
//
// Unit 770 (DT2.5) of the U3, from photo-hha-dt2-770-iii. Published figures (assets/hha-dt2/SOURCES.md):
// 28.44 m over the couplers, a car 13.87 m, 2,508 mm wide, 3,355 mm high, bogie wheelbases 2.1 m (cab) and
// 2.4 m (joint), 4 x 80 kW = 320 kW, 70 km/h, 34.4 t empty, 82 seats and 258 places. See docs/models/hha-dt2.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ProceduralDesign, ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { crownPane, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { LeafShape } from "./usTransit.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BELLY, CROWN, FOOT, HALF_W, SHOULDER } from "./hhaDt3Face.ts";
import { cabBogie, DOOR_Y, jointBogie, loneAxle, RIBS, sides, underfloor, ventilators, WHEEL_R, WINDOW_Y, type Dt3Sides } from "./hhaDt3Car.ts";
import { DT2_JOIN, dt2eFace, dt2OldFace } from "./hhaDt2Face.ts";

/** Length over the couplers: the unit's, a car's. */
export const DT2_LENGTH = 28.44;
export const DT2_CAR = DT2_LENGTH / 2;
/** The bogies' axle distances: under the cab, under the joint (DT2.5). */
const JOINT_WHEELBASE = 2.4;
/** The cab bogie's centre behind the tip. */
const CAB_BOGIE = 3.6;

/** One car behind the tip: a projective fit over both cars and the 28.44 m to the next unit on two photographs. */
export const DT2_SIDES: Dt3Sides = {
  doors: [[3.16, 4.8], [9.97, 11.61]],
  windows: [[5.22, 6.42], [6.78, 7.98], [8.32, 9.52], [12.2, 13.42]],
  right: [[1.42, 2.62]], left: [[1.42, 2.62]],
};
/** The windows with an opening light: the middle one of the three between the doors and the last; the first always has one. */
const LIGHTS: readonly boolean[] = [false, true, false, true];
/** The eight ventilators: five along the left side of the roof, three on the right. */
export const DT2_VENTS = { left: [1.2, 4.4, 7.7, 10.9, 13.0], right: [4.4, 7.7, 10.9] };

function layout(s: Dt3Sides): SeriesLayout {
  const at = (w: Pt): Pt => [w[0] - DT2_JOIN, w[1] - DT2_JOIN];
  const rows: Array<ReadonlyArray<Pt>> = [s.windows.map(at), s.right.map(at), s.left.map(at)];
  return {
    doors: s.doors.flatMap(([a, e]): Array<readonly [number, number, number]> => { const m = (a + e) / 2 - DT2_JOIN; return [[a - DT2_JOIN, m, -1], [m, e - DT2_JOIN, 1]]; }),
    windows: s.windows.map(at), rows, rowSides: [0, 1, -1],
  };
}

/** The leaves' long handles beside the meeting edge, and the bright lines at the foot and head of their windows. */
const leafLine = (mat: string, u0: number, u1: number, y0: number, y1: number, proud = 0.0118): LeafShape[] => [true, false].map((inner): LeafShape => ({ mat, inner, pts: [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], proud }));
const leaves: LeafShape[] = [...leafLine("handle", 0.115, 0.145, 1.98, 2.24), ...leafLine("sash", 0.27, 0.55, 1.962, 1.98, 0.0135), ...leafLine("sash", 0.27, 0.55, 2.705, 2.723, 0.0135)];

/** Stainless sides, dark round the windows; the orange-red front and doors (more orange as built); the pale grey collar. */
const livery = (title: string, red: string, wiperArm: string): ShinkansenLivery => ({
  title, number: "",
  palette: {
    steel: { color: "#62666a", metallic: 0.4, roughness: 0.45 }, steelDark: { color: "#4a4e51", metallic: 0.4, roughness: 0.5 },
    rib: { color: "#c9ced1", metallic: 0.45, roughness: 0.35 }, ribShade: { color: "#4e5357", metallic: 0.4, roughness: 0.5 },
    sash: { color: "#cfd3d5", metallic: 0.5, roughness: 0.35 }, cover: { color: "#b9bec2", metallic: 0.4, roughness: 0.4 }, handle: c("#dfe2e3", 0.35),
    red: c(red, 0.38), white: c("#f3f1ea", 0.4), cream: c("#c3c7d2", 0.5), roofG: c("#b7b8b6", 0.65), roofSeam: c("#77797a", 0.7), vent: c("#d3d4cf", 0.6),
    rubber: c("#17181a", 0.6), recess: c("#1b1c1e", 0.8), ink: c("#202327", 0.5), plate: c("#e4e6e4", 0.5),
    signLit: c("#e6e7e2", 0.35), signOrange: c("#dd9a22", 0.4), signBlue: c("#20409c", 0.35), indicator: c("#e0602a", 0.35),
    bumperRib: c("#35363a", 0.6), bumperGroove: c("#141516", 0.7), wiperArm: c(wiperArm, 0.5),
    coupler: c("#4b4d50", 0.6), couplerLight: c("#85888b", 0.5), warnYellow: c("#e6b51e", 0.5), under: c("#232427", 0.85), underGrey: c("#574f4a", 0.8), boxBrown: c("#4c433e", 0.8),
    bogie: c("#3a3835", 0.8), bogieLight: c("#565350", 0.75), axle: c("#6b6e70", 0.5), tyre: c("#5c5f61", 0.45), wheelDisc: c("#34302d", 0.8), shoeBeam: c("#6b5a45", 0.8),
  },
  bands: [[0, BELLY, "underGrey"], [BELLY, RIBS.y1 + 0.02, "steelDark"], [RIBS.y1 + 0.02, 9, "steel"]],
  doors: [[0, 9, "red"]],
  leafEdgeStripe: { w: 0.05, mat: "sash" }, leafShapes: leaves,
  roof: "roofG", skirt: "underGrey",
  lodSides: [[0, BELLY, "underGrey"], [BELLY, RIBS.y1, "ribShade"], [RIBS.y1, 9, "steel"]],
});
const LIVERIES: Record<string, ShinkansenLivery> = { dt2e: livery("DT2-E", "#e03c26", "#2a2c2e"), dt2: livery("DT2", "#e8501c", "#b4b8ba") };

/** The pressed roof sheet's joints, running the car's length. */
function roofSeams(m: MeshBuilder, b: SliceBody, X: (d: number) => number): void {
  for (const s of [1, -1]) for (const z of [1.02, 0.9, 0.52, 0.3]) crownPane(m, b, X, s, "roofSeam", [0.02, b.length - 0.18], [z - 0.009, z + 0.009], 0.004);
}

/** The windows' bright frames, seen as a line at the foot of each and at the head of those that do not open. */
function windowFrames(m: MeshBuilder, b: SliceBody, X: (d: number) => number): void {
  for (const s of [1, -1]) [...DT2_SIDES.windows, ...DT2_SIDES.left].forEach((w, i) => {
    const [a, e] = [w[0] - DT2_JOIN + 0.08, w[1] - DT2_JOIN - 0.08];
    sidePanel(m, b, X, s, "sash", a, e, 1.963, 1.983, 0.02, 0.012);
    if (LIGHTS[i] === false) sidePanel(m, b, X, s, "sash", a, e, 2.73, 2.748, 0.02, 0.012);
  });
}

const END = layout(DT2_SIDES);
const series = (face: SeriesCabFace, rebuilt: boolean): ShinkansenSeries => ({
  endLength: DT2_CAR, midLength: DT2_CAR, W: HALF_W, Y: BELLY, S: SHOULDER, C: CROWN, lean: 1.0, B: FOOT, A: 0.95,
  tiltSection: { wa: 0.995, wl: 0.98, roof: [[HALF_W - 0.004, 3.0], [1.205, 3.075], [1.15, 3.135], [1.08, 3.17], [0.98, 3.208], [0.86, 3.242], [0.72, 3.275], [0.4, 3.33]] },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face,
  windows: [WINDOW_Y, WINDOW_Y, WINDOW_Y], windowW: 1.2, pitch: 1.55, windowCornerR: 0.1, door: [DOOR_Y[0], DOOR_Y[1], 1.95, 2.735], doorW: 1.64, doorGlassW: 0.5, doorGlassR: 0.12, noDoorStep: true,
  layout: { end: END, middle: END },
  // the same car at the unit's rear, drawn with the last figure of its number
  rearEnd: { layout: END },
  bodyStep: 4,
  jacobs: true, bogieCentres: 10.4, wheelR: WHEEL_R, wheelbase: JOINT_WHEELBASE, endBogies: [CAB_BOGIE - DT2_JOIN, 0], wholeSkirt: true,
  drawBogie: (m, x) => cabBogie(m, x), drawJacobsBogie: (m, x) => jointBogie(m, x, JOINT_WHEELBASE), drawLoneAxle: (m, x, k) => loneAxle(m, x, k, JOINT_WHEELBASE),
  metro: true,
  noGangways: true, endWindows: [[-0.72, -0.28, 2.05, 2.72], [-0.2, 0.2, 2.05, 2.72], [0.28, 0.72, 2.05, 2.72]],
  couplerY: 0.75, ownCabCoupler: true,
  fittings: (m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; rearEndCar?: boolean }): void => {
    m.scope("sides", () => sides(m, b, X, { sides: DT2_SIDES, join: DT2_JOIN, end: true, rebuilt: false, lights: LIGHTS, ...(rebuilt ? { unit: "770", figure: car.rearEndCar ? "2" : "1" } : { unit: "943", figure: car.rearEndCar ? "3" : "2", noDoorLamps: true, plateAt: 2.89 }) }));
    m.scope("window frames", () => windowFrames(m, b, X));
    m.scope("roof", () => {
      roofSeams(m, b, X);
      ventilators(m, b, X, DT2_VENTS.right, DT2_JOIN, 1, 0.12);
      ventilators(m, b, X, DT2_VENTS.left, DT2_JOIN, -1, 0.12);
    });
    m.scope("underfloor", () => underfloor(m, X, 5.4 - DT2_JOIN, 11.0 - DT2_JOIN));
  },
  cars: [2],
  liveries: LIVERIES,
  // 34.4 t empty and 320 kW for the unit, a motor bogie in each car
  weight: { end: 17.2, middle: 17.2 }, power: 160, maxspeed: 70,
});
/** The rebuilt DT2-E (the default) and the DT2 as built. */
export const DT2: ShinkansenSeries = series(dt2eFace(), true);
export const DT2_OLD: ShinkansenSeries = series(dt2OldFace(), false);

const P = seriesParams(DT2);
const pick = (v?: ParamValues): ShinkansenSeries => (v?.livery === "dt2" ? DT2_OLD : DT2);
// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function hhaDt2(v?: ParamValues): MeshBuilder { return buildSeries(pick(v), P, v); }
export function hhaDt2Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(pick(v), P, v); }

export const DT2_DESIGNS: ProceduralDesign[] = [seriesDesign("proc-vehicle-hha-dt2", "HHA DT2", DT2, P, hhaDt2, hhaDt2Lod, "hha-dt2", "uic")];
