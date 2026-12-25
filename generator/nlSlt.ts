// The NS Sprinter Lighttrain (SLT, Bombardier/Siemens 2007 - 2012): the four-car SLT-IV (2401 - 2469,
// 69.36 m) and the six-car SLT-VI (2601 - 2662, 100.54 m), short car bodies on Jacobs bogies
// (Bo'(Bo)'(2)'(2)'Bo'), drawn on the series kit (shinkansen.ts) with the class's own cab (nlSltFace.ts)
// and car sides, roof and bogies (nlSltCar.ts): NS's Sprinter scheme as 2463 shows it - the dark bumper
// bowl round the coupler, the white front with its blue U, the blue running along the roof's edge over the
// cab to a point, the blue band starting in a long point ahead of the cab door, white posts beside the
// yellow doors (one a side on the end cars, two on the intermediate ones), the yellow line at the floor.
// Measured with cameras fitted to the photographs in assets/ns-slt/ (SOURCES.md) and the published
// figures. Registered in nlUnits.ts. See docs/models/netherlands-trains.md.

import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { Pt } from "./sliceLoft.ts";
import { BAND, BOTTOM, CROWN, JOIN, LINE, ROOF_POWER, SHOULDER, SLT_FACE } from "./nlSltFace.ts";
import {
  DOOR_W, END_DOOR, END_WINDOWS, GAP, MIDDLE_DOORS, MIDDLE_WINDOWS, PANTOGRAPH_D, WHEELBASE, WHEEL_R, WINDOW_Y, jointBogie, loneAxle, motorBogie, pantographs, roof, sidePaint, underfloor, wells,
} from "./nlSltCar.ts";

const NUMBER = "2463";

/** NS's Sprinter scheme on the SLT (2463, 2632). */
function sltSprinter(title: string): ShinkansenLivery {
  return {
    title, number: NUMBER,
    palette: {
      white: c("#f1f1ed", 0.35), blue: c("#1f4bb0", 0.35), yellow: c("#ffb612", 0.35), roofG: c("#b4babc", 0.5), capGrey: c("#a2a8a8", 0.4), skirtG: c("#6b6f6f", 0.65),
      bumper: c("#4b5154", 0.5), black: c("#17191c", 0.3), recess: c("#101113", 0.9), louvre: c("#7c8386", 0.6), socket: c("#d5d6d2", 0.35),
      lampTail: { color: "#f0e4d8", roughness: 0.25, lamp: { role: "tail" } },
      logoBlue: c("#1b3f98", 0.4), logoGrey: c("#c3c5c2", 0.45), signWhite: c("#f6f6f3", 0.4), displayLit: c("#e0523a", 0.3),
      display: { color: "#1b1d1f", metallic: 0.2, roughness: 0.15, glass: true },
      seamGrey: c("#6d7173", 0.6), wiper: c("#3b3f42", 0.6), handrail: c("#c4c7c8", 0.35), grille: c("#1d2023", 0.75), wellDark: c("#26292c", 0.8),
      couplerGrey: c("#5c6164", 0.6), couplerPlate: c("#8a8780", 0.55), couplerDark: c("#2b2e30", 0.7),
      equipDark: c("#3c3f41", 0.75), bogieLight: c("#68635d", 0.75), damper: c("#7d766e", 0.6), cable: c("#1c1d1f", 0.8),
    },
    bands: [[0, LINE.foot, "skirtG"], [LINE.foot, LINE.top, "yellow"], [LINE.top, BAND.foot, "white"], [BAND.foot, BAND.top, "blue"], [BAND.top, 9, "white"]],
    doors: [[0, 9, "yellow"]],
    roof: "roofG", skirt: "skirtG",
    // far away the cab's side is the dark bumper and white, the blue band starting behind it
    lodSides: [[0, LINE.top, "yellow"], [LINE.top, BAND.foot, "white"], [BAND.foot, BAND.top, "blue"], [BAND.top, 9, "white"]],
    lodSideFields: { end: [{ d: [0, 1.5], bands: [[0, 1.05, "bumper"], [1.05, 9, "white"]] }] },
  };
}

const leaf = (d: number): Array<readonly [number, number, number]> => [[d - DOOR_W / 2, d, -1], [d, d + DOOR_W / 2, 1]];
const back = (from: number, spans: readonly Pt[]): Array<readonly [number, number]> => spans.map(([a, e]) => [a - from, e - from] as const);
/** The pantograph car's place among an n-car train's cars: the second (2401), of a six-car set the third with a first-class car behind it (2632, seen from its other end). */
const pantographCar = (n: number): number => (n >= 6 ? 2 : 1);
const firstClassCar = (n: number): number => (n >= 6 ? 3 : -1);
/** An intermediate car without pantographs: no wells in its roof. */
const plainRoof: NonNullable<ShinkansenSeries["reshape"]> = (b) => b;
const fittings = (first: boolean): NonNullable<ShinkansenSeries["fittings"]> => (m, b, X, car) => {
  for (const s of [1, -1]) m.scope(s > 0 ? "right paint" : "left paint", () => sidePaint(m, b, X, car.end, s, first));
  m.scope("roof", () => roof(m, b, X, car.end));
  m.scope("underfloor", () => underfloor(m, X, car.end));
};

export const SLT_SERIES: ShinkansenSeries = {
  // SLT-IV 69.36 m, SLT-VI 100.54 m over the couplers (nl.wikipedia "Sprinter Lighttrain"): the difference
  // gives the intermediate car 15.59 m joint to joint and the end car 19.09 m from its coupler to the
  // joint; 2.84 m wide, 4.21 m high
  endLength: 19.09, midLength: 15.59, W: 1.42, Y: LINE.foot, S: SHOULDER, C: CROWN, lean: 1.365 / 1.42, arc: 12, B: BOTTOM, A: LINE.foot - 0.005,
  tiltSection: { wa: 1, wl: 0.985, roofPower: ROOF_POWER }, wholeSkirt: true,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: SLT_FACE,
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowCornerR: 0.07, windowW: 1.2, pitch: 1.65,
  // doors 1.5 m wide over the low floor, a tall narrow window in each leaf
  door: [LINE.foot + 0.012, 3.222, 1.69, 2.79], doorW: DOOR_W, doorGlassW: 0.42, doorGlassR: 0.1, noDoorStep: true,
  layout: {
    end: { doors: leaf(END_DOOR - JOIN), windows: back(JOIN, END_WINDOWS) },
    middle: { doors: MIDDLE_DOORS.flatMap((d) => leaf(d - GAP)), windows: back(GAP, MIDDLE_WINDOWS) },
  },
  // the cab door's narrow window
  cabWindows: [[0.28, 0.72, 2.51, 3.18]],
  sidePanels: {
    // the destination displays over the window behind a door
    end: [{ d: [11.66, 12.86], y: [2.97, 3.18], kind: "panel", mat: "black", screen: "display" }],
    middle: [{ d: [7.75, 9.05], y: [2.97, 3.18], kind: "panel", mat: "black", screen: "display" }],
  },
  // Bo'(Bo)'(2)'(2)'Bo': the end bogie 4.2 m behind the tip, Jacobs bogies under the joints
  jacobs: true, endBogies: [4.2 - JOIN, 0], bogieCentres: 15.0, wheelR: WHEEL_R, wheelbase: WHEELBASE,
  drawBogie: motorBogie, drawJacobsBogie: jointBogie, drawLoneAxle: loneAxle,
  couplerY: 0.955, ownCabCoupler: true,
  endNumberOnly: true, endNumberAt: [-7.1, 0.99, 0.09],
  // the pantograph car: two single arms in dark wells at its ends, the front one raised
  onePantograph: true, pantographCars: (n) => (n >= 4 ? [pantographCar(n)] : undefined), pantographAt: PANTOGRAPH_D - GAP, pantographSeat: 3.85,
  drawPantograph: (m, x, _roofY, raised) => pantographs(m, x, raised),
  reshape: (b, end) => (end ? b : wells(b)),
  middleCarAt: (n, k) => (k === pantographCar(n) ? undefined : k === firstClassCar(n) ? { reshape: plainRoof, fittings: fittings(true) } : { reshape: plainRoof }),
  lodEndPatches: [{ d: [0.35, 1.9], hw: 1.2, y: [0.25, BOTTOM], mat: "bumper" }],
  fittings: fittings(false),
  // the joints: dark rubber over the whole section between the bodies
  jointShroudProfile: [[-1.37, 0.84], [1.37, 0.84], [1.38, 2.0], [1.32, SHOULDER], [1.18, 4.01], [0.7, 4.16], [-0.7, 4.16], [-1.18, 4.01], [-1.32, SHOULDER], [-1.38, 2.0]],
  cars: [4, 6],
  liveries: { sprinter: sltSprinter("NS Sprinter") },
  weight: { end: 40, middle: 32 }, power: 380, maxspeed: 160,
};
