// Hamburger Hochbahn type DT1 (Waggonfabrik Uerdingen, 1958 - 1959): the first two-car unit and the first all-steel
// stock of the Hamburg U-Bahn, fed at 750 V DC from a side conductor rail touched from below, so no pantograph.
// Two like cars back to back, each on two motor bogies (Bo'Bo'+Bo'Bo'), no gangway between them.
//
// On the series kit (shinkansen.ts) with its own front (hhaDt1Face.ts) and its own sides and roof below; the
// bogies, the underfloor box and the coupler are the DT3's (hhaDt3Car.ts, hhaDt3Face.ts).
//
// Unit 9030/9031 in the red and cream the type was delivered in, from photographs of the preserved unit; its
// party train's name and advertisements are left out. Published figures (assets/hha-dt1/SOURCES.md): 28.43 m over
// the couplers, 27.91 m over the bodies, 2,550 mm wide, 3,370 mm high, bogie centres 7.7 m, wheelbase 2.1 m,
// 8 x 74 kW = 592 kW, 80 km/h, 50.53 t empty, 276 places. See docs/models/hha-dt1.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ProceduralDesign, ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { crownPane, crownPoint, sideAt, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { roundedOutline, type LeafShape } from "./usTransit.ts";
import { block, side } from "./vehicleParts.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { emblemTriangles } from "./hhaDt1Emblem.ts";
import { fan } from "./hhaDt3Face.ts";
import { cabBogie, underfloor, WHEEL_R } from "./hhaDt3Car.ts";
import { DT1_BELLY, DT1_CROWN, DT1_FOOT, DT1_HALF_W, DT1_JOIN, DT1_SHOULDER, DT1_WAIST, dt1Face } from "./hhaDt1Face.ts";

/** Length over the couplers: the unit's, a car's. */
export const DT1_LENGTH = 28.43;
export const DT1_CAR = DT1_LENGTH / 2;
/** The bogies' centres, 7.7 m apart, behind the tip. */
export const DT1_BOGIES: Pt = [3.1, 10.8];

/** One car behind the tip: one projective fit over both cars on three photographs, scaled by the published length. */
export const DT1_SIDES = {
  doors: [[1.92, 3.15], [6.24, 7.47], [10.59, 11.82]] as Pt[],
  windows: [[3.76, 4.63], [4.73, 5.6], [8.09, 8.96], [9.08, 9.95], [12.43, 13.3]] as Pt[],
  cab: [0.62, 1.17] as Pt,
};
/** The ventilators: seven along the left side of the roof, five on the right. */
export const DT1_VENTS = { left: [2.3, 4.0, 5.6, 7.1, 8.9, 10.7, 12.4], right: [3.9, 6.2, 8.2, 9.7, 12.2] };
const WINDOW_Y = [1.91, 2.8] as const;
const DOOR_Y = [1.045, 2.885] as const;
const LEAF_Y = [1.925, 2.805] as const;
/** The bar under the windows' opening light. */
const LIGHT = 2.6;

const at = (w: Pt): Pt => [w[0] - DT1_JOIN, w[1] - DT1_JOIN];
const LAYOUT: SeriesLayout = {
  doors: DT1_SIDES.doors.flatMap((w): Array<readonly [number, number, number]> => { const [a, e] = at(w), m = (a + e) / 2; return [[a, m, -1], [m, e, 1]]; }),
  windows: DT1_SIDES.windows.map(at),
};

/** The leaves' bright loop handles beside the meeting edge, and the cream running up from the waist. */
const leafBox = (mat: string, u0: number, u1: number, y0: number, y1: number, proud?: number): LeafShape[] => [true, false].map((inner): LeafShape => ({ mat, inner, pts: [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], ...(proud === undefined ? {} : { proud }) }));
const leaves: LeafShape[] = [
  ...leafBox("handle", 0.15, 0.175, 2.0, 2.28, 0.02), ...leafBox("handle", 0.045, 0.15, 2.225, 2.25, 0.02), ...leafBox("handle", 0.045, 0.15, 2.03, 2.055, 0.02),
];

/** Red below the waist and over the cantrail, cream between; a black sole bar; a dull red roof. */
const LIVERY: ShinkansenLivery = {
  title: "Red and cream", number: "",
  palette: {
    red: c("#dc2430", 0.35), redDeep: c("#b01a24", 0.4), cream: c("#efe0b0", 0.4), sole: c("#1d1e20", 0.7),
    roofR: c("#8c3238", 0.6), vent: c("#94393d", 0.6), sash: { color: "#cfd3d5", metallic: 0.5, roughness: 0.35 }, handle: { color: "#dfe2e3", metallic: 0.4, roughness: 0.3 },
    rubber: c("#17181a", 0.6), recess: c("#1b1c1e", 0.8), ink: c("#3a3634", 0.5), white: c("#f3f1ea", 0.4),
    signDark: c("#2b1a1c", 0.35), signText: c("#ead9a6", 0.4), bumperRib: c("#35363a", 0.6), bumperGroove: c("#141516", 0.7), wiperArm: c("#2a2c2e", 0.5),
    coupler: c("#4b4d50", 0.6), couplerLight: c("#85888b", 0.5), warnYellow: c("#e6b51e", 0.5), under: c("#232427", 0.85), underGrey: c("#55524e", 0.8),
    bogie: c("#3a3835", 0.8), bogieLight: c("#5f5c57", 0.75), axle: c("#6b6e70", 0.5), tyre: c("#5c5f61", 0.45), wheelDisc: c("#34302d", 0.8), shoeBeam: c("#6b5a45", 0.8),
  },
  bands: [[0, DT1_BELLY, "sole"], [DT1_BELLY, DT1_WAIST, "red"], [DT1_WAIST, 2.985, "cream"], [2.985, 9, "red"]],
  leafEdgeStripe: { w: 0.03, mat: "sash" }, leafShapes: leaves,
  roof: "roofR", skirt: "sole",
};

/** What the kit's shell, windows and doors leave out on a car's sides. */
function sides(m: MeshBuilder, b: SliceBody, X: (d: number) => number, number: string): void {
  const dir = Math.sign(X(0) - X(1)), J = DT1_JOIN;
  for (const s of [1, -1]) {
    m.scope("window bars", () => {
      for (const w of LAYOUT.windows) {
        sidePanel(m, b, X, s, "cream", w[0] + 0.035, w[1] - 0.035, LIGHT, LIGHT + 0.045, 0.018, 0.012);
        sidePanel(m, b, X, s, "cream", w[0] + 0.05, w[1] - 0.05, 2.725, 2.75, 0.018, 0.012);
      }
    });
    m.scope("cab window", () => {
      const [a, e] = at(DT1_SIDES.cab), [y0, y1] = WINDOW_Y;
      const put = (mat: string, by: number, proud: number): void => sideDecal(m, b, X, s, mat, fan(roundedOutline(a + by, e - by, y0 + by, y1 - by, 0.09 - by * 0.6)), proud);
      put("rubber", 0, 0.006);
      put("sash", 0.024, 0.009);
      put("glass", 0.044, 0.012);
      sidePanel(m, b, X, s, "sash", a + 0.045, e - 0.045, 2.33, 2.35, 0.018, 0.01);
    });
    m.scope("lettering", () => {
      // HOCHBAHN reading upward behind the cab window, the emblem over it
      const w = 0.075, gap = 0.04, len = strokeWidth("HOCHBAHN", w, gap), c0 = 1.54 - J, y0 = 1.98;
      sideDecal(m, b, X, s, "ink", strokeText("HOCHBAHN", 0, -0.04, 0.08, w, gap, false, 0.011).map(([u, v]): Pt => [c0 + dir * s * v, y0 + (u * 0.62) / len]), 0.004);
      const put = (mat: string, tris: readonly Pt[], proud: number): void => sideDecal(m, b, X, s, mat, tris.map(([u, v]): Pt => [c0 - dir * s * u, 2.735 + v]), proud);
      const badge = emblemTriangles(0.068);
      put("red", badge.disc, 0.004);
      put("white", badge.castle, 0.007);
      put("red", badge.gate, 0.0095);
      for (const d of [3.42, 10.27]) sideLettering(m, b, X, s, number, d - J, 2.735, 0.08, "red");
    });
    m.scope("crew door handle", () => sidePanel(m, b, X, s, "recess", 1.8 - J, 1.825 - J, 1.36, 1.66, 0.006, 0.02));
    m.scope("door sills", () => { for (const [a, e] of DT1_SIDES.doors.map(at)) sidePanel(m, b, X, s, "sash", a, e, 1.018, 1.036, 0.018, 0.03); });
    m.scope("rain strips", () => {
      // the red strip on the cantrail over each door
      for (const [a, e] of DT1_SIDES.doors.map(at)) {
        const z = sideAt(b, a, DT1_SHOULDER, s).z, [x0, x1] = [Math.min(X(a - 0.02), X(e + 0.02)), Math.max(X(a - 0.02), X(e + 0.02))];
        block(m, "redDeep", x0, x1, 3.0, 3.035, ...side(s, Math.abs(z) - 0.05, Math.abs(z) + 0.018));
      }
    });
  }
}

/** The roof: its edges in the body's red, the low ventilators in two rows. */
function roof(m: MeshBuilder, b: SliceBody, X: (d: number) => number): void {
  for (const s of [1, -1]) crownPane(m, b, X, s, "red", [0.004, b.length - 0.004], [1.03, DT1_HALF_W], 0.004);
  for (const [s, places] of [[1, DT1_VENTS.right], [-1, DT1_VENTS.left]] as const) places.forEach((d, i) => m.scope(`ventilator ${i + 1}`, () => {
    const z = 0.62, x = X(d - DT1_JOIN), y = crownPoint(b, d - DT1_JOIN, z)[1];
    const lid = (hx: number, hz: number): Array<[number, number]> => [[x - hx, s * z - hz], [x - hx, s * z + hz], [x + hx, s * z + hz], [x + hx, s * z - hz]];
    m.loft("vent", lid(0.34, 0.17), y - 0.11, lid(0.32, 0.16), y + 0.045);
    m.loft("vent", lid(0.32, 0.16), y + 0.045, lid(0.17, 0.1), y + 0.115);
  }));
}

export const DT1: ShinkansenSeries = {
  endLength: DT1_CAR, midLength: DT1_CAR, W: DT1_HALF_W, Y: DT1_BELLY, S: DT1_SHOULDER, C: DT1_CROWN, lean: 1.0, B: DT1_FOOT, A: 0.95,
  tiltSection: { wa: 0.995, wl: 0.98, roof: [[1.268, 3.02], [1.24, 3.07], [1.18, 3.12], [1.08, 3.165], [0.92, 3.215], [0.7, 3.27], [0.42, 3.325]] },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: dt1Face(),
  windows: [WINDOW_Y], windowW: 0.87, pitch: 0.98, windowCornerR: 0.08, door: [DOOR_Y[0], DOOR_Y[1], LEAF_Y[0], LEAF_Y[1]], doorW: 1.23, doorGlassW: 0.42, doorGlassR: 0.13, noDoorStep: true,
  layout: { end: LAYOUT, middle: LAYOUT },
  // the same car at the unit's rear, drawn with the unit's second number
  rearEnd: { layout: LAYOUT },
  bodyStep: 4,
  bogieCentres: DT1_BOGIES[1] - DT1_BOGIES[0], wheelR: WHEEL_R, wheelbase: 2.1, endBogies: [DT1_BOGIES[0] - DT1_JOIN, DT1_BOGIES[1] - DT1_JOIN], wholeSkirt: true,
  drawBogie: (m, x) => cabBogie(m, x),
  metro: true, noGangways: true,
  couplerY: 0.75, ownCabCoupler: true, ownNumbers: true,
  fittings: (m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; rearEndCar?: boolean }): void => {
    m.scope("sides", () => sides(m, b, X, car.rearEndCar ? "9031" : "9030"));
    m.scope("roof", () => roof(m, b, X));
    m.scope("underfloor", () => underfloor(m, X, 5.0 - DT1_JOIN, 8.9 - DT1_JOIN));
  },
  cars: [2],
  liveries: { redCream: LIVERY },
  // 50.53 t empty and 592 kW for the unit, every axle driven
  weight: { end: 25.265, middle: 25.265 }, power: 296, maxspeed: 80,
};

const P = seriesParams(DT1);
// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function hhaDt1(v?: ParamValues): MeshBuilder { return buildSeries(DT1, P, v); }
export function hhaDt1Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(DT1, P, v); }

export const DT1_DESIGNS: ProceduralDesign[] = [seriesDesign("proc-vehicle-hha-dt1", "HHA DT1", DT1, P, hhaDt1, hhaDt1Lod, "hha-dt1", "uic")];
