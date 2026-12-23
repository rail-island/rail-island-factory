// The Renfe Civia (CAF / Siemens / Alstom, series 462 - 465, 2003 -): Renfe's modular Cercanias EMU of
// two to five cars (A1 + [A5] + [A3] + [A4] + A2; 44.8 m with two cars, 98.05 m with five, 2.94 m wide,
// 4.265 m high), the end cars 22.4 m from the coupler to the joint, the intermediate cars 17.75 m joint to
// joint, on Jacobs bogies: a trailer bogie (BR) under each cab, a motor bogie (BM) shared under every joint;
// 3 kV DC, 120 km/h. On the series kit's cars (shinkansen.ts): the nose of esCiviaNose.ts, the roofs, sides
// and running gear of esCiviaCar.ts, the paint and the formation here.
//
// Two makers built it with small differences at the front; this is CAF's (463-199, 465-076, 465-048, 549):
// the display with cut lower corners, the wide round coupler cover, boxy cheeks, the dark cab side running
// on behind the crew's door. The A3 car - low floor round its first door, both pantographs - is the third
// of four and five, the second of three. Matched to the photographs in assets/renfe-civia/ (SOURCES.md)
// and the published figures (es.wikipedia "Civia"). See docs/models/spain-trains.md.

import type { MaterialSpec } from "./meshBuilder.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BAND, BODY, drawCiviaNose, JOIN, LINES, SKIRT_W } from "./esCiviaNose.ts";
import { BOGIE, type CarKind, civiaFittings, civiaPantographs, DOORS, drawBogie, drawLoneAxle, GAP, LOW, lowDoor, PANTO_D, tip } from "./esCiviaCar.ts";

const { W, Y, S, C, lean, A, B } = BODY;

/** End car 22.4 m from the coupling plane to the joint (two of them make the 44.8 m 462), intermediate cars 17.75 m. */
const END_LENGTH = 22.4;
const MID_LENGTH = 17.75;
/** The coupling plane ahead of the cover's front (the coupler behind the closed cover). */
const REACH = 0.12;
const SET = "076";

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const CIVIA_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.2, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.95, y: [2.4, 3.2] },
  fittings: (m, n) => drawCiviaNose(m, (d) => n.s.e * (n.s.xTip - d), SET),
  // the distant model's nose: the dark skirt, the white cover, the red hood
  lodBands: [[0, 0.82, "skirtG"], [0.82, 1.4, "white"], [1.4, 9, "red"]],
  lodPaint: [{ lat: [-0.95, 0.95], y: [3.2, 3.55], mat: "shield" }],
  lod: {
    profile: [[B, 0.3], [1.2, 0], [1.4, 0.18], [2.0, 0.6], [2.4, 0.93], [3.2, 1.65], [3.55, 2.17], [C, 3.1]],
    corner: [[B, 0.9], [1.4, 1.0], [2.4, 0.9], [C, 0.9]], cornerDepth: [[B, 1.4], [1.4, 1.2], [2.0, 0.95], [2.4, 0.8], [3.2, 0.6], [3.55, 0.5], [C, 0.1]],
    rows: [B, 0.82, 1.4, 2.4, 3.2, 3.55, C],
  },
};

const { purple, red, cantrail } = LINES;
/** Renfe's Cercanias scheme as the 465-076, 463-199 and 549 photographs show it. */
const CERCANIAS: ShinkansenLivery = {
  title: "Cercanias", number: SET,
  palette: {
    white: c("#eceae6", 0.35), red: c("#dc2a1b", 0.35), purple: c("#6f2458", 0.4), logo: c("#7d1f63", 0.4), roofG: c("#a4a9ac", 0.5), gutter: c("#3c4043", 0.6),
    skirtG: c("#4a4e50", 0.7), skirtLine: c("#5f6466", 0.6), ploughG: c("#7f8486", 0.6), shield: c("#474d52", 0.34), panelG: c("#4b5257", 0.4), cabMask: c("#131518", 0.25),
    bandG: c("#16181b", 0.2), cabGlass: pane("#242d33"), sideGlass: pane("#28323a"), glass: pane("#262d32", 0.1), display: pane("#1c1712", 0.15), amber: { color: "#f0912c", roughness: 0.4 },
    lampPane: c("#aeb8be", 0.12), lampCore: c("#8d979d", 0.15), lampHead: { color: "#f6f7f4", roughness: 0.12, lamp: { role: "head" } }, lampRed: { color: "#c01f1c", roughness: 0.2, lamp: { role: "tail" } },
    gap: c("#1d2023", 0.6), seam: c("#8d9295", 0.5), coverSeam: c("#4a3f3e", 0.6), recess: c("#b5b2ab", 0.6), rail: c("#dcdad5", 0.4), lever: c("#c8321f", 0.4),
    numRed: c("#e2401c", 0.4), numYellow: c("#e8b71c", 0.4), lettering: c("#33363a", 0.5), sign: c("#2458a8", 0.5),
    fairing: c("#6d7377", 0.55), louvre: c("#8f9598", 0.5), slot: c("#1f2224", 0.6), acGrey: c("#a9afb2", 0.5), gear: c("#3a3e41", 0.6), under: c("#24272a", 0.85),
    pantograph: c("#a8301f", 0.5), joint: c("#1b1c1e", 0.8),
    bogieFrame: c("#45494a", 0.7), axleBox: c("#393d3e", 0.7), coil: c("#2b2e30", 0.6), rubberSpring: c("#1f2123", 0.9), damper: c("#8b8a80", 0.5), brakeDisc: c("#5f5b55", 0.6), tread: c("#4a4540", 0.5), hose: c("#2c2a26", 0.7),
  },
  bands: [
    [0, A, "skirtG"], [A, purple[0], "white"], [purple[0], purple[1], "purple"], [purple[1], red[0], "white"], [red[0], red[1], "red"],
    [red[1], cantrail[0], "white"], [cantrail[0], cantrail[1], "red"], [cantrail[1], 9, "white"],
  ],
  // white leaves across the lines, dark in the window band
  doors: [[0, BAND[0], "white"], [BAND[0], BAND[1], "bandG"], [BAND[1], 9, "white"]],
  roof: "roofG", skirt: "skirtG",
  // the dark cab side running on behind the crew's door over the band's front corner
  sideFields: { end: [{ mat: "panelG", pts: [[0, 2.957], [tip(3.905), cantrail[0]], [0, cantrail[0]]] }] },
};

/** Body spans [d0, d1] of a double door centred at d (on the body), its two leaves parting. */
const door = (d: number): Array<readonly [number, number, number]> => [[+(d - DOORS.half).toFixed(4), d, -1], [d, +(d + DOORS.half).toFixed(4), 1]];
/** The band's glass from door to door. */
const run = (a: number, b: number): readonly [number, number] => [+a.toFixed(4), +b.toFixed(4)];
const past = DOORS.half;

const END_BODY = END_LENGTH - REACH - JOIN - GAP;
const MID_BODY = MID_LENGTH - 2 * GAP;
const E1 = DOORS.end[0]!, E2 = DOORS.end[1]!, M1 = DOORS.middle[0]!, M2 = DOORS.middle[1]!;
const END: SeriesLayout = { doors: [...door(E1), ...door(E2)], windows: [run(0.03, E1 - past), run(E1 + past, E2 - past), run(E2 + past, END_BODY - 0.1)] };
const HIGH: SeriesLayout = { doors: [...door(M1), ...door(M2)], windows: [run(0.1, M1 - past), run(M1 + past, M2 - past), run(M2 + past, MID_BODY - 0.1)] };
/** The A3: the band steps down to the red line round the low door. */
const LOW_FLOOR: SeriesLayout = {
  ...HIGH, windows: [run(0.1, LOW.from), run(LOW.to, M2 - past), run(M2 + past, MID_BODY - 0.1)],
  rows: [undefined, [run(LOW.from, M1 - past), run(M1 + past, LOW.to)]],
};

const HIGH_BAND = [BAND[0], BAND[1]] as const, LOW_BAND = [LOW.sill, BAND[1]] as const;
/** Half the skirt's opening round a bogie, the series kit's rule. */
const OPENING = BOGIE.half + BOGIE.r + 0.25;
const fittings = (kind: CarKind): NonNullable<ShinkansenSeries["fittings"]> => (m, _b, X, car) => civiaFittings(m, X, car.end ? "end" : kind, car, OPENING, SET);
/** The A3's place among n cars. */
const lowCar = (n: number): number => (n === 4 ? 2 : Math.floor(n / 2));

export const CIVIA: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { ...SKIRT_W, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CIVIA_FACE,
  // one flush dark band of glass from door to door
  windows: [HIGH_BAND, LOW_BAND], windowW: 1.3, pitch: 1.6, windowFrameMat: "bandG",
  door: [DOORS.y[0], DOORS.y[1], 2.03, 2.89], doorW: 2 * DOORS.half, doorGlassW: 0.6,
  layout: { end: { ...END, rows: [undefined, []] }, middle: LOW_FLOOR },
  // the A3's first door reaches down to its low floor
  drawDoor: (m, b, X, s, d0, d1, i) => Math.abs((d0 + d1) / 2 - M1) < 1 && lowDoor(m, b, X, s, d0, d1, i),
  // the trailer bogie (BR) 5.6 m behind the tip, the motor bogies (BM) under the joints; 2.4 m wheelbase, 850 mm wheels
  jacobs: true, endBogies: [tip(5.6), 0], bogieCentres: 17.2, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half,
  drawBogie, drawJacobsBogie: drawBogie, drawLoneAxle,
  // the A3 car carries the pantographs: the middle car of three, the third car of four and five
  pantographCars: (n) => (n === 4 ? [2] : undefined), pantographAt: PANTO_D, pantographSeat: C + 0.05,
  pantographFittings: (m, x) => civiaPantographs(m, x, MID_BODY),
  middleCarAt: (n, k) => (k === lowCar(n) ? undefined : { windows: [HIGH_BAND], layout: { end: END, middle: HIGH }, fittings: fittings("high"), drawDoor: () => false }),
  // the dark bellows close the whole section between two cars
  jointShroudProfile: [[-1.34, 0.62], [1.34, 0.62], [1.4, 1.2], [1.3, 3.4], [1.12, 3.68], [0.8, 3.78], [-0.8, 3.78], [-1.12, 3.68], [-1.3, 3.4], [-1.4, 1.2]],
  lodRoof: { d: [3.5, 22.0], hw: 1.05, y: [C - 0.06, 4.1], mat: "fairing" }, lodMiddleRoofBlocks: [{ d: [3.2, MID_BODY - 3.2], hw: 1.05, y: [C - 0.06, 4.1], mat: "fairing" }],
  fittings: fittings("low"),
  numberAt: [-6.6, 1.09, 0.09],
  cars: [3, 4, 5],
  liveries: { cercanias: CERCANIAS },
  // 80 t with two cars, 157.3 t with five: end cars 40 t, intermediate cars 26 t; 2,200 kW for five cars
  weight: { end: 40, middle: 26 }, power: 440, maxspeed: 120,
};
