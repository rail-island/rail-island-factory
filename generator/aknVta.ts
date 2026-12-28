// AKN Eisenbahn class VTA (Linke-Hofmann-Busch and ABB, 1993; VT 2.51 - 2.68): the two-part diesel-electric
// unit of the lines north of Hamburg, the last series of the LHB VT 2E family. Two like cars back to back, a
// motor bogie under each cab and one shared running bogie under the joint (Bo'2'Bo'), one Cummins engine
// under the floor; two outside double sliding doors a side in each car.
//
// On the series kit (shinkansen.ts) with its own front (aknVtaFace.ts). A lone car keeps its own half of the
// joint's bogie (`jacobs`). Drawn as VT 2.66 in white, red and blue (photo-20230708-akn-66.jpg), without the
// conductor rail shoes eight of the units carry.
//
// Published figures (assets/akn-vta/SOURCES.md): 32.62 m over the couplers, 3.03 m wide over the doors, 3.55 m
// high, bogie centres 12.46 m, wheelbase 2.1 m, wheels 870 mm, 55.4 t, 485 kW, 105 km/h, 96 seats and 124
// standing. The windows' and doors' places are a projective fit through both cars on two photographs.
// See docs/models/akn-vta.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import type { Vec3 } from "./meshCore.ts";
import { crownPane, crownPoint, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { roundedOutline } from "./usTransit.ts";
import { block, side } from "./vehicleParts.ts";
import { fan } from "./hhaDt3Face.ts";
import { VTA_BODY, VTA_CAB_WINDOW, VTA_JOIN, VTA_LINES, VTA_REACH, VTA_ROOF, VTA_WAIST, vtaFace } from "./aknVtaFace.ts";

/** Length over the couplers: the unit's, a car's; the bogies' centres. */
export const VTA_LENGTH = 32.62;
export const VTA_CAR = VTA_LENGTH / 2;
export const VTA_PIVOTS = 12.46;
const { W, Y, S, C, B, A } = VTA_BODY;
/** d behind the body's front end from d behind the tip. */
const b0 = (d: number): number => d - VTA_JOIN;

/** One car behind the tip: its doors and windows, alike on both sides. */
export const VTA_SIDES = {
  doors: [[2.25, 3.95], [10.55, 12.25]] as readonly Pt[],
  windows: [[4.19, 5.31], [5.75, 6.87], [7.32, 8.44], [8.92, 10.04], [12.61, 13.73], [14.25, 15.37]] as readonly Pt[],
  /** The windows with an opening light. */
  lights: [false, true, false, true, true, false] as readonly boolean[],
};
const WINDOW_Y: Pt = [2.03, 2.91];
const DOOR_Y: Pt = [0.8, 3.03];
/** The grey equipment box between the bogies, d behind the tip. */
const BOX: Pt = [5.25, 13.6];

const LAYOUT: SeriesLayout = {
  doors: VTA_SIDES.doors.flatMap(([a, e]): Array<readonly [number, number, number]> => { const m = b0((a + e) / 2); return [[b0(a), m, -1], [m, b0(e), 1]]; }),
  windows: VTA_SIDES.windows.map(([a, e]): Pt => [b0(a), b0(e)]),
};

const LIVERY: ShinkansenLivery = {
  title: "White and red", number: "",
  palette: {
    white: c("#eceae4", 0.38), whiteShade: c("#a9aaa6", 0.5), red: c("#d3201f", 0.36), stripeRed: c("#c4213a", 0.4), stripeBlue: c("#2a6fae", 0.4), navy: c("#1f2f5e", 0.4),
    roofW: c("#dedcd4", 0.55), roofLid: c("#f1efe8", 0.5), sash: c("#c9cccb", 0.4), joint: c("#d8d2c2", 0.55), seam: c("#8d8f8c", 0.6), seamRed: c("#8f1716", 0.6), ink: c("#24272b", 0.5),
    rubber: c("#17181a", 0.6), recess: c("#141516", 0.85), blind: c("#c9d2cb", 0.5), signDark: c("#23282a", 0.35), signText: c("#7d8a3c", 0.5),
    lampDark: { color: "#5a1416", roughness: 0.25, lamp: { role: "tail" } }, chrome: c("#c3c6c6", 0.3), wiperArm: c("#25272a", 0.5), coupler: c("#4d463d", 0.65), couplerLight: c("#8b8375", 0.55), plough: c("#43382d", 0.75),
    under: c("#26231f", 0.85), boxGrey: c("#80868b", 0.55), boxFoot: c("#5d5348", 0.75), boxSeam: c("#4a4e52", 0.7), exhaust: c("#74777a", 0.5),
  },
  bands: [[0, VTA_WAIST, "white"], [VTA_WAIST, S, "red"], [S, 9, "white"]],
  doors: [[0, 9, "red"]],
  roof: "roofW", skirt: "white",
  lodSides: [[0, VTA_WAIST, "white"], [VTA_WAIST, S, "red"], [S, 9, "white"]],
};

function sides(m: MeshBuilder, b: SliceBody, X: (d: number) => number, figure: string): void {
  m.scope("cab window", () => {
    const [a, e] = VTA_CAB_WINDOW.d, [y0, y1] = VTA_CAB_WINDOW.y;
    for (const s of [1, -1]) {
      const put = (mat: string, by: number, proud: number): void => sideDecal(m, b, X, s, mat, fan(roundedOutline(b0(a) + by, b0(e) - by, y0 + by, y1 - by, 0.08 - by * 0.6)), proud);
      put("sash", 0, 0.005);
      put("rubber", 0.02, 0.008);
      put("glass", 0.04, 0.011);
      sidePanel(m, b, X, s, "sash", b0(a) + 0.045, b0(e) - 0.045, 2.44, 2.465, 0.018, 0.01);
    }
  });
  m.scope("mirrors", () => {
    // the driver's mirror folded against the corner behind its red cover
    for (const s of [1, -1]) sidePanel(m, b, X, s, "red", 0.005, 0.12, 2.2, 2.67, 0.022, 0.03);
  });
  m.scope("stripes", () => {
    // three blue lines over three red ones, on from the cab's corners
    for (const s of [1, -1]) {
      for (const y of VTA_LINES.blue) sidePanel(m, b, X, s, "stripeBlue", 0, b0(1.5), y, y + VTA_LINES.h, 0.004, 0.006);
      for (const y of VTA_LINES.red) sidePanel(m, b, X, s, "stripeRed", 0, b0(1.42), y, y + VTA_LINES.h, 0.004, 0.006);
    }
  });
  m.scope("number", () => { for (const s of [1, -1]) sideLettering(m, b, X, s, figure, b0(1.35), 0.93, 0.11, "ink", 0.004, 0.018); });
  m.scope("opening lights", () => {
    for (const s of [1, -1]) VTA_SIDES.windows.forEach(([a, e], i) => {
      if (!VTA_SIDES.lights[i]) return;
      sidePanel(m, b, X, s, "sash", b0(a) + 0.05, b0(e) - 0.05, 2.69, 2.725, 0.022, 0.012);
      sidePanel(m, b, X, s, "sash", b0(a) + 0.07, b0(e) - 0.07, 2.845, 2.865, 0.022, 0.012);
    });
  });
  m.scope("door rails", () => {
    // the outside doors run in a white cover over each doorway, longer than the opening on both sides
    for (const s of [1, -1]) for (const [a, e] of VTA_SIDES.doors) sidePanel(m, b, X, s, "white", b0(a) - 0.72, b0(e) + 0.78, S + 0.02, S + 0.15, 0.055, 0.075);
  });
  m.scope("panel joints", () => {
    // hairlines in the paint's own shade
    for (const s of [1, -1]) for (const d of [7.1, 14.0]) sidePanel(m, b, X, s, "seam", b0(d) - 0.004, b0(d) + 0.004, A + 0.05, VTA_WAIST - 0.02, 0.002, 0.004);
  });
  m.scope("end collar", () => {
    // the pale edge round the body's inner end
    const [a, z] = [b.length - 0.14, b.length - 0.004];
    for (const s of [1, -1]) {
      sidePanel(m, b, X, s, "joint", a, z, Y + 0.004, S, 0.014, 0.018);
      crownPane(m, b, X, s, "joint", [a, z], [0, W], 0.008);
    }
  });
}

function roof(m: MeshBuilder, b: SliceBody, X: (d: number) => number, figure: string): void {
  const slab = (mat: string, d0: number, d1: number, y0: number, y1: number, hw: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, -hw, hw);
  m.scope("unit number", () => {
    // the upright white box behind the cab with the unit's number on both sides
    const [d0, d1] = [b0(1.05), b0(1.4)];
    slab("roofLid", d0, d1, C - 0.05, C + 0.27, 0.07);
    for (const s of [1, -1]) digits(m, figure, X((d0 + d1) / 2), C + 0.08, s, 0.07);
  });
  m.scope("roof lids", () => {
    // the ventilation's flat lids in a row along the crown
    for (let i = 0; i < 8; i++) { const d = b0(2.35 + i * 1.62); slab("roofLid", d, d + 1.2, C - 0.09, C + 0.055, 0.42); }
  });
  m.scope("vent pipe", () => {
    // the pipe with its bent mouth behind the cab, on the left
    const x = X(b0(2.2)), z = -0.72, y = crownPoint(b, b0(2.2), 0.72)[1], back = Math.sign(X(1) - X(0));
    m.loft("exhaust", ring(x, z, 0.055), y - 0.03, ring(x, z, 0.055), y + 0.17);
    m.rod("exhaust", [x - back * 0.05, y + 0.18, z], [x + back * 0.16, y + 0.21, z], 0.06, 8);
  });
  m.scope("exhaust", () => {
    const x = X(b0(10.75)), z = 0.72, y = crownPoint(b, b0(10.75), z)[1];
    m.loft("exhaust", ring(x, z, 0.085), y - 0.04, ring(x, z, 0.075), y + 0.16);
    m.emit("smoke", [x, y + 0.16, z], 0.06);
  });
}
const ring = (x: number, z: number, r: number): Array<[number, number]> => Array.from({ length: 8 }, (_, i): [number, number] => [x + r * Math.cos((Math.PI * i) / 4), z - r * Math.sin((Math.PI * i) / 4)]);

/** The unit's two figures on the roof box, read from the side s. */
function digits(m: MeshBuilder, t: string, x: number, y: number, s: number, z: number): void {
  const h = 0.14, w = 0.075, gap = 0.03;
  const tris = strokeText(t, -strokeWidth(t, w, gap) / 2, y, h, w, gap, false, 0.02).map(([u, v]): Vec3 => [x + s * u, v, s * (z + 0.002)]);
  m.facets("ink", tris, [0, 0, s]);
}

/** The equipment under the floor: a smooth grey box with a turned-in dark foot, slanting in at the front. */
function underfloor(m: MeshBuilder, X: (d: number) => number): void {
  const [d0, d1] = [b0(BOX[0]), b0(BOX[1])], z = 1.3;
  const P3 = (d: number, y: number): Vec3 => [X(d), y, z];
  m.slab("boxGrey", [P3(d0, B + 0.03), P3(d1, B + 0.03), P3(d1 - 0.08, 0.42), P3(d0 + 0.25, 0.42)], [0, 0, -2 * z]);
  const y1 = 0.418, y0 = 0.27, zi = 1.12;
  const lo: Pt[] = [[-zi, y0], [zi, y0], [z - 0.01, y1], [-z + 0.01, y1]];
  const [xa, xb] = [Math.min(X(d0 + 0.3), X(d1 - 0.12)), Math.max(X(d0 + 0.3), X(d1 - 0.12))];
  m.sweep("boxFoot", "x", lo as Array<[number, number]>, xa, lo as Array<[number, number]>, xb);
  const n = 5;
  for (const s of [1, -1]) for (let i = 1; i < n; i++) { const x = X(d0 + ((d1 - d0) * i) / n); block(m, "boxSeam", x - 0.007, x + 0.007, 0.45, B - 0.01, ...side(s, z - 0.01, z + 0.004)); }
}

export const VTA: ShinkansenSeries = {
  endLength: VTA_CAR, midLength: VTA_CAR, W, Y, S, C, lean: 1.0, B, A,
  tiltSection: { wa: 1, wl: 0.995, roof: VTA_ROOF },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: vtaFace(),
  windows: [WINDOW_Y], windowW: 1.12, pitch: 1.57, windowCornerR: 0.09,
  door: [DOOR_Y[0], DOOR_Y[1], WINDOW_Y[0], WINDOW_Y[1]], doorW: 1.7, doorGlassW: 0.42, doorGlassR: 0.1, noDoorStep: true,
  layout: { end: LAYOUT, middle: LAYOUT },
  // the same car at the unit's rear, drawn with the first part's figure
  rearEnd: { layout: LAYOUT },
  bodyStep: 4,
  jacobs: true, bogieCentres: VTA_PIVOTS, wheelR: 0.435, wheelbase: 2.1, endBogies: [VTA_CAR - VTA_REACH - VTA_PIVOTS - VTA_JOIN, 0], wholeSkirt: true,
  couplerY: 0.93, ownCabCoupler: true, ownNumbers: true,
  traction: "diesel", exhaustInFittings: true,
  fittings: (m, b, X, car): void => {
    m.scope("sides", () => sides(m, b, X, car.rearEndCar ? "66-1" : "66-2"));
    m.scope("roof", () => roof(m, b, X, "66"));
    m.scope("underfloor", () => underfloor(m, X));
  },
  cars: [2],
  liveries: { whiteRed: LIVERY },
  // 55.4 t and 485 kW for the unit; the one engine is shared out over both motor bogies
  weight: { end: 27.7, middle: 27.7 }, power: 242.5, maxspeed: 105,
};

const P = seriesParams(VTA);
// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function aknVta(v?: ParamValues): MeshBuilder { return buildSeries(VTA, P, v); }
export function aknVtaLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(VTA, P, v); }

export const VTA_DESIGNS: ProceduralDesign[] = [seriesDesign("proc-vehicle-akn-vta", "AKN VTA", VTA, P, aknVta, aknVtaLod, "akn-vta", "uic")];
