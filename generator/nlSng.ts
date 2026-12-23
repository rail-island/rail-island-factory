// The NS SNG (Sprinter Nieuwe Generatie, CAF Civity, 2018 -): three-car (SNG-III, 2301 - 2368 and
// 3001 - 3050, mABk + B + mBk, Bo'(2)'(2)'Bo', 59.56 m) and four-car (SNG-IV, 2701 - 2788,
// mABk + mB + mBz + mABk, 75.76 m) low-floor units on Jacobs bogies, drawn on the series kit
// (shinkansen.ts) with the class's own cab (nlSngFace.ts) and car sides, roof and bogies (nlSngCar.ts):
// the scheme worn since 2022 as 2324 shows it - the yellow front running up its pillars into the roof,
// the white band round the pointed cab window, NS blue sides, the white line under the roof, and under
// the blue the white band over the yellow line, both stepping up over every bogie; yellow double doors,
// two a side on every car, tall windows between them and shorter ones over the bogies; the pantograph
// over each end car's inner end.
// Measured with cameras fitted to the photographs in assets/ns-sng/ (SOURCES.md) and the published
// figures. Registered in nlUnits.ts. See docs/models/netherlands-trains.md.

import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { Pt } from "./sliceLoft.ts";
import { CROWN, JOIN, SHOULDER, SNG_FACE } from "./nlSngFace.ts";
import {
  DOOR_W, END_DOORS, END_SHORT, END_TALL, MIDDLE_DOORS, MIDDLE_SHORT, MIDDLE_TALL, SILL, WHEELBASE, WHEEL_R, jointBogie, loneAxle, motorBogie, roof, sidePaint, underfloor,
} from "./nlSngCar.ts";

const NUMBER = "2324";
/** The gap between a car's body and its joint. */
const GAP = 0.25;

/** The current NS scheme (2324, the Lelystad unit). */
function sngLivery(title: string): ShinkansenLivery {
  return {
    title, number: NUMBER,
    palette: {
      blue: c("#1f42a6", 0.35), roofB: c("#2747a4", 0.45), white: c("#f0f0ed", 0.35), yellow: c("#ffc20d", 0.35), bumper: c("#4a5054", 0.4),
      skirtG: c("#4b5054", 0.65), capGrey: c("#bcc1c5", 0.35), black: c("#17191c", 0.3), recess: c("#101113", 0.9), logoBlue: c("#1b2d6b", 0.4), logoGrey: c("#3c4a86", 0.4),
      signWhite: c("#f6f6f3", 0.4), displayLit: c("#ff9a2a", 0.3), lampCover: c("#4c5358", 0.15), chrome: c("#b9bfc4", 0.25), capPane: c("#8d9499", 0.15),
      seamYellow: c("#a97f12", 0.6), seamWhite: c("#8f9190", 0.6), seamBlue: c("#152a66", 0.6), wiper: c("#4c5053", 0.6), plough: c("#26292b", 0.8),
      couplerGrey: c("#5c6164", 0.6), couplerPlate: c("#8b9092", 0.5), couplerRed: c("#b5332b", 0.5),
      equip: c("#9da2a3", 0.6), equipDark: c("#4a4e50", 0.75), grille: c("#3c4043", 0.75), insulator: c("#7a4a3c", 0.5), rubber: c("#1d1f22", 0.6),
      bogieLight: c("#5d5f60", 0.75), damper: c("#777b7e", 0.6), cable: c("#1c1d1f", 0.8),
    },
    bands: [[0, SILL.raised, "skirtG"], [SILL.raised, SILL.raisedWhite, "yellow"], [SILL.raisedWhite, SILL.blue, "white"], [SILL.blue, 3.17, "blue"], [3.17, SHOULDER, "white"], [SHOULDER, 9, "blue"]],
    doors: [[0, 9, "yellow"]],
    roof: "roofB", skirt: "skirtG",
    // the distant model's cars with the low sill's lines, its cab sides with the white band and the yellow over it
    lodSides: [[0, SILL.yellow, "skirtG"], [SILL.yellow, SILL.white, "yellow"], [SILL.white, SILL.blue, "white"], [SILL.blue, 3.17, "blue"], [3.17, 9, "white"]],
  };
}

const leaf = (d: number): Array<readonly [number, number, number]> => [[d - DOOR_W / 2, d, -1], [d, d + DOOR_W / 2, 1]];
const back = (from: number, spans: readonly Pt[]): Array<readonly [number, number]> => spans.map(([a, e]) => [a - from, e - from] as const);

export const SNG: ShinkansenSeries = {
  // 59.56 m (three cars) and 75.76 m (four cars) over the couplers, 2.88 m wide (nl.wikipedia
  // "Sprinter Nieuwe Generatie", CAF): the intermediate car 16.2 m joint to joint, the end car 21.68 m
  // from the coupling plane to its joint
  endLength: 21.68, midLength: 16.2, W: 1.44, Y: SILL.raised + 0.005, S: SHOULDER, C: CROWN, lean: 0.965, B: SILL.bottom, A: SILL.raised,
  tiltSection: { wa: 1, wl: 0.987, roofPower: 2.5 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: SNG_FACE,
  // tall windows between the doors, sills 0.27 m higher over the bogies
  windows: [[1.53, 2.89], [1.8, 2.89]], windowCornerR: 0.15, windowW: 1.22, pitch: 1.55,
  door: [0.73, 3.09, 1.51, 2.88], doorW: DOOR_W, doorGlassW: 0.5, doorGlassR: 0.12,
  layout: {
    end: { doors: END_DOORS.flatMap((d) => leaf(d - JOIN)), windows: back(JOIN, END_TALL), rows: [back(JOIN, END_TALL), back(JOIN, END_SHORT)] },
    middle: { doors: MIDDLE_DOORS.flatMap((d) => leaf(d - GAP)), windows: back(GAP, MIDDLE_TALL), rows: [back(GAP, MIDDLE_TALL), back(GAP, MIDDLE_SHORT)] },
  },
  // Bo'(2)'(2)'Bo': the motor bogie 5.16 m behind the tip, Jacobs bogies under the joints
  jacobs: true, endBogies: [5.16 - JOIN, 0], bogieCentres: 16.0, wheelR: WHEEL_R, wheelbase: WHEELBASE,
  drawBogie: motorBogie, drawJacobsBogie: jointBogie, drawLoneAxle: loneAxle,
  couplerY: 0.86,
  // the unit's number small on the sill near the inner joint
  numberAt: [5.75, 0.565, 0.075],
  // a single-arm pantograph over each end car's inner end, both raised
  endPantograph: true, pantographD: 19.1,
  lodRoof: { d: [3.2, 15.3], hw: 0.9, y: [CROWN - 0.1, 4.1], mat: "equip" },
  fittings: (m, b, X, car) => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right paint" : "left paint", () => sidePaint(m, b, X, car.end, s, NUMBER));
    m.scope("roof", () => roof(m, b, X, car.end));
    m.scope("underfloor", () => underfloor(m, X, car.end));
  },
  cars: [3, 4],
  liveries: { sprinter: sngLivery("NS Sprinter") },
  // 110 t (three cars) and 138 t (four cars): end cars 41 t, intermediate cars 28 t; 4 - 6 motors of 240 kW
  weight: { end: 41, middle: 28 }, power: 360, maxspeed: 160,
};
