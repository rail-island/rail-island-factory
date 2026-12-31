// The Talgo III coach set (Renfe, 1964 - 2010), unpowered, on the series kit (shinkansen.ts): very low, short
// aluminium cars, ribbed lengthwise all round but for the smooth red window band between two dark lines, each
// resting at its joints on one wheel pair ("rodal") shared with the next car, never on bogies; dark rubber
// shrouds close the joints. The tail car ends in a deep smooth drum under a full dome (esTalgoIiiTail.ts).
//
// Drawn after the Granada set's tail car TG1-26 and the car ahead of it, details from the Bilbao and Irun tail
// cars; not the gauge-changing Talgo III RD (Perpignan, Madrid: a square door window, big lamps in the red, long
// blank sides), whose bolder door script alone was traced. The measurements stand in esTalgoIiiShape.ts and
// esTalgoIiiCar.ts. Published: 11.1 m boxes, 140 km/h raised to 160 km/h. See docs/models/spain-trains.md.

import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { A, ARC, B, C, HALF, HIGH_LINE, JOIN, LEAN, LOW_LINE, ROOF_POWER, S, W, WA, WL, Y } from "./esTalgoIiiShape.ts";
import { tailFace } from "./esTalgoIiiTail.ts";
import { carFittings, DOOR, drawDoor, HIGH_RIBS, LOOKOUT, LOW_RIBS, MID, NUMBER, OVAL, OVAL_HW, PITCH, TAIL, WHEEL_R, wheelPair, WIN } from "./esTalgoIiiCar.ts";

/** The buffer plates' front ahead of the drum's tip. */
const REACH = 0.1;
/** A car's pitch (the 11.1 m box and its joint) and the tail car's length over its buffers to the joint. */
const MID_LENGTH = 11.6, END_LENGTH = 12.79;
/** The ribbed body of the tail car: its length less the buffers' reach, the drum and half a joint (0.25). */
const END_BODY = END_LENGTH - REACH - JOIN - 0.25;

/** The rubber shroud's outline: the body's own, 12 mm in, with every second of the roof arc's corners. */
const EDGE = HALF.filter(([y], i) => y <= S || (i < HALF.length - 1 && (HALF.length - 1 - i) % 2 === 1)).map(([y, z]): [number, number] => [z - 0.012, y < S ? Math.max(y, B + 0.02) : y - 0.012]);
const SHROUD: Array<[number, number]> = [...EDGE, ...[...EDGE].reverse().map(([z, y]): [number, number] => [-z, y])];

const LIVERY: ShinkansenLivery = {
  title: "Talgo", number: NUMBER,
  palette: {
    silver: c("#b9bcbc", 0.45), roofG: c("#aeb2b3", 0.55), skirtG: c("#b1b4b3", 0.5), red: c("#c0282c"), redSeam: c("#8f1d21"), line: c("#26272a"),
    tread: c("#6f7072", 0.5), flute: c("#777c80", 0.6), crest: c("#d6d9da", 0.4), strap: c("#7e8285", 0.6), rivet: c("#5a5d60", 0.6), strip: c("#c9cccc", 0.4), slat: c("#6d6f70", 0.6),
    housing: c("#2b2c2e", 0.6), drawgear: c("#3a3b3d", 0.7), recess: c("#1b1c1e", 0.85), coupling: c("#8b8579", 0.6), white: c("#f3f2ec"),
  },
  bands: [[0, LOW_LINE[0], "silver"], [LOW_LINE[0], LOW_LINE[1], "line"], [LOW_LINE[1], HIGH_LINE[0], "red"], [HIGH_LINE[0], HIGH_LINE[1], "line"], [HIGH_LINE[1], 9, "silver"]],
  // from afar no dark lines: the triangles go into the section's shape instead
  lodSides: [[0, LOW_LINE[0], "silver"], [LOW_LINE[0], HIGH_LINE[1], "red"], [HIGH_LINE[1], 9, "silver"]],
  roof: "roofG", skirt: "skirtG",
};

export const TALGO_III: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean: LEAN, B, A, arc: ARC,
  tiltSection: { wa: WA, wl: WL, roofPower: ROOF_POWER, foldLower: true },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0],
  windows: [WIN, LOOKOUT], windowW: 1.5, pitch: 1.95, windowCornerR: 0.11, windowFrameMat: "frameSilver",
  door: [DOOR[0], DOOR[1], OVAL[0], OVAL[1]], doorW: 1.0, doorGlassW: 2 * OVAL_HW, doorGlassR: OVAL_HW, noDoorStep: true,
  layout: {
    end: { doors: [[TAIL.door[0], TAIL.door[1], 1]], windows: TAIL.windows, rows: [undefined, [TAIL.lookout]] },
    middle: { doors: [[MID.door[0], MID.door[1], -1]], windows: MID.windows, rows: [undefined, []] },
  },
  drawDoor: (m, b, X, s, d0, d1) => drawDoor(m, b, X, s, d0, d1, d1 > MID.door[0] ? -1 : 1),
  // one wheel pair under each joint, shared by the two cars; the tail car's own 3.3 m behind its tip
  jacobs: true, wheelbase: 0, wheelR: WHEEL_R, bogieCentres: END_BODY + 0.25 - TAIL.axle, endBogies: [TAIL.axle, END_BODY + 0.25],
  // a lone car keeps a wheel pair of its own inside each inner end, its arm within the body
  loneJointAxleInset: 0.85,
  // the body's lower edge hides the wheels' tops: no arches
  wholeSkirt: true,
  drawBogie: (m, x) => wheelPair(m, x, [-1]), drawJacobsBogie: (m, x) => wheelPair(m, x, [1, -1]), drawLoneAxle: (m, x, k) => wheelPair(m, x, [-k]),
  jointShroudProfile: SHROUD, lodShroudProfile: [[-1.4, B + 0.05], [1.4, B + 0.05], [1.2, 3.1], [-1.2, 3.1]],
  cars: [4, 8], minCars: 3, traction: "none",
  liveries: { talgo: LIVERY },
  // the cars' tare (Talgo's light aluminium boxes); 160 km/h from the 1970s (140 km/h at first)
  weight: { end: 14, middle: 12 }, power: 0, maxspeed: 160,
  // the tail carries its own buffers and coupler
  cabFace: tailFace(REACH), endCoupler: "buffers", ownCabCoupler: true, couplerY: 0.82, bufferGap: REACH,
  // dark grooves and bright crests, below and above the smooth red band
  fluting: [0, 0.026].flatMap((o) => [{ y0: LOW_RIBS + o, y1: LOW_LINE[0] - 0.03 + o, pitch: PITCH, mat: o ? "crest" : "flute" }, { y0: HIGH_RIBS + o, y1: S - 0.03 + o, pitch: PITCH, mat: o ? "crest" : "flute" }]),
  ownNumbers: true,
  fittings: carFittings,
};
