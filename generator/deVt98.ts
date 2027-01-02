// The Uerdingen railbus VT 98 (DB class 798), a double-ended railcar on the series kit (shinkansen.ts). Its two
// ends are drawn in deVt98End.ts: upright, the corners rounded 0.42 m in plan, two big front windows and the
// corner windows wrapping round to the doors, a gutter standing out over them all round the car, the dome
// running back 1.4 m to the crown with the third headlamp's drum on it, wide flattened buffers, hoses, cable and
// coupling. deVt98Car.ts draws the sides, doors, roof and running gear. Two axles, no bogies.
// Matched to the photographs in assets/db-vt98/ (SOURCES.md): dbRed is 798 752-2, orientRed the Heidelberg car.
// See docs/models/germany-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import { AXLES, DOOR, DOOR_Y, drawVt98Axle, drawVt98Door, TIPS, vt98Roof, vt98Sides, vt98Underfloor, WHEEL, WINDOWS } from "./deVt98Car.ts";
import { BLACK_TOP, DOME, FOOT, GUTTER, HALF, JOIN, REACH, STRIP, vt98Face, WIN, type Vt98Unit } from "./deVt98End.ts";

/** Over the buffers 13.95 m, 3.28 m high (de.wikipedia "Uerdinger Schienenbus"; the head-on photograph). */
const LENGTH = TIPS + 2 * REACH;
const CROWN = 3.28;

/** The units photographed in each livery. */
const DB_RED: Vt98Unit = { whiteRims: true, ribbed: false, mirrors: true, tailLamps: false };
const ORIENT_RED: Vt98Unit = { whiteRims: false, ribbed: true, mirrors: false, tailLamps: true };
/** 798 752-2's number is on its photograph; no orient red car's is legible, so a unit of the class stands in. */
const NUMBER = { dbRed: "798 752-2", orientRed: "798 776-1" } as const;

interface Paint { red: string; roof: string; deep: string; door: string; strip: string; gutter: string; seam: string }
/** One red all over, the waist strip under the windows, the gutter over them, the black solebar band. */
function railbus(title: string, p: Paint, number: string): ShinkansenLivery {
  return {
    title, number,
    palette: {
      red: c(p.red, 0.45), roofR: c(p.roof, 0.55), redDeep: c(p.deep, 0.6), redDoor: c(p.door, 0.5), roofSeam: c(p.seam, 0.6), eaveUnder: c("#2b1012", 0.8),
      strip: { color: p.strip, metallic: 0.35, roughness: 0.4 }, stripDoor: c(p.strip, 0.5), stripGroove: c("#55504a", 0.7), gutter: c(p.gutter, 0.45),
      black: c("#17181b", 0.6), slot: c("#1c1012", 0.8), chrome: { color: "#d2d5d8", metallic: 0.5, roughness: 0.25 }, white: c("#ecece6", 0.5),
      bufferBlack: c("#222326", 0.5), bufferFace: c("#35363a", 0.45), plunger: c("#2f2a29", 0.5), coupler: c("#57504a", 0.55), hose: c("#2c2a29", 0.75), cable: c("#4b4340", 0.75), reflector: { color: "#a8a59c", metallic: 0.4, roughness: 0.3 },
      cockRed: c("#b4201f", 0.5), cockYellow: c("#d9b21f", 0.5), wiper: c("#9a9da0", 0.4), mirror: c("#1b1c1e", 0.5), mirrorFace: { color: "#8f9aa3", metallic: 0.5, roughness: 0.15 },
      handle: c("#c9cccf", 0.3), sill: c("#8c9094", 0.6), stack: c("#b3b0a6", 0.6), exhaust: c("#242527", 0.8), horn: c("#a5a299", 0.5),
      under: c("#26272a", 0.85), gear: c("#37332f", 0.8), gearLight: c("#5b4f45", 0.8), tank: c("#8d8f8e", 0.5), steel: c("#54575b", 0.5), wheel: c("#3a3431", 0.75),
    },
    bands: [[0, BLACK_TOP, "black"], [BLACK_TOP, GUTTER[1], "red"], [GUTTER[1], 9, "roofR"]],
    // the strip is a moulding (deVt98Car.ts): painted on the distant model only
    lodSides: [[0, BLACK_TOP, "black"], [BLACK_TOP, STRIP[0], "red"], [STRIP[0], STRIP[1], "strip"], [STRIP[1], GUTTER[1], "red"], [GUTTER[1], 9, "roofR"]],
    roof: "roofR", skirt: "black",
  };
}
const LIVERIES: Record<string, ShinkansenLivery> = {
  // 798 752-2: the gutter in the body's red, the strip a flat grey
  dbRed: railbus("DB red", { red: "#821319", roof: "#7c1a22", deep: "#5a0e13", door: "#7a1318", strip: "#a3a7aa", gutter: "#6c1319", seam: "#651722" }, NUMBER.dbRed),
  // Heidelberg: the faded roof, the strip and the gutter as bright as its lamp rings
  orientRed: railbus("Orient red", { red: "#b23a26", roof: "#a8402f", deep: "#7c2718", door: "#a63523", strip: "#c3bda9", gutter: "#c0b9a6", seam: "#8f3527" }, NUMBER.orientRed),
};

const body = (d: number): number => d - JOIN;

function vt98(u: Vt98Unit, number: string): ShinkansenSeries {
  return {
    endLength: LENGTH, midLength: LENGTH, W: HALF, Y: 0.7, S: GUTTER[1], C: CROWN, lean: 1, B: FOOT, A: 0.6,
    // the side walls upright to their foot: they hide the wheels' tops; the roof flat over tight shoulders
    tiltSection: { wa: 1, wl: 1, roofPower: 2.6 }, arc: 7, bodyStep: 3,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: vt98Face(u),
    // the crown still rises behind the faces
    endCrown: [[0, DOME], [0.25, 3.238], [0.55, 3.265], [0.95, CROWN], [body(TIPS - JOIN) - 0.95, CROWN], [body(TIPS - JOIN) - 0.55, 3.265], [body(TIPS - JOIN) - 0.25, 3.238], [body(TIPS - JOIN) + 0.001, DOME]], endCrownStep: 3,
    windows: [WIN], windowW: 1.285, pitch: 1.375, windowCornerR: 0.08,
    door: [DOOR_Y[0], DOOR_Y[1], WIN[0], WIN[1]], doorW: DOOR[1] - DOOR[0],
    drawDoor: (m, _b, X, s, d0, d1) => drawVt98Door(m, X, s, d0, d1, !u.ribbed),
    layout: (() => {
      const windows = WINDOWS.map((w): readonly [number, number] => [body(w[0]), body(w[1])]);
      const doors: Array<readonly [number, number, number]> = [[body(DOOR[0]), body(DOOR[1]), 1], [body(TIPS - DOOR[1]), body(TIPS - DOOR[0]), -1]];
      return { end: { doors, windows }, middle: { doors, windows } };
    })(),
    // two single axles 6.0 m apart, 0.9 m wheels
    bogieCentres: AXLES[1] - AXLES[0], wheelR: WHEEL, wheelbase: 0, traction: "diesel", single: true,
    endCoupler: "buffers", bufferBeam: false, ownCabCoupler: true, exhaustInFittings: true, ownNumbers: true,
    drawBogie: (m, xc) => drawVt98Axle(m, xc),
    fittings: (m: MeshBuilder, b: SliceBody, X: (d: number) => number) => {
      const T = (d: number): number => X(body(d));
      m.scope("sides", () => vt98Sides(m, T, u, number));
      m.scope("roof", () => vt98Roof(m, b, T, JOIN));
      m.scope("underfloor", () => vt98Underfloor(m, T));
    },
    liveries: LIVERIES,
    weight: { end: 21, middle: 21 }, power: 220, maxspeed: 90,
  };
}

export const VT98: ShinkansenSeries = vt98(DB_RED, NUMBER.dbRed);
export const VT98_ORIENT: ShinkansenSeries = vt98(ORIENT_RED, NUMBER.orientRed);
