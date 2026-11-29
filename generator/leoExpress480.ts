// LEO Express class 480 (2012-): the Czech open-access operator's five Stadler FLIRT electric units
// 480 001 - 005, the FLIRT's InterCity version for Praha - Ostrava (3 kV DC, 160 km/h, 2000 kW, 237
// seats: 6 Premium, 19 Business, 212 Economy). Five cars on six bogies - the motor bogie under each
// cab, Jacobs bogies (2.70 m wheelbase) under the four joints - about 107 m over the couplers: the end
// cars 24.7 m from the coupler to the joint, the three intermediate cars 19.4 m. Drawn on the series
// kit (shinkansen.ts) with its own cab face (seriesCab.ts), not on the shared `flirt()` base or the NS
// FLIRT 3's face: the long-distance FLIRT's crash front with its raked windscreen in a black surround
// whose foot comes to a flat point, the "eye" of lamps outlined in white across the face, the black
// bumper with the coupler and the two square pads, the plough; the brow with the destination display
// and the roof lamp. Single-leaf doors, four a side: one on each end car and on the second and fourth
// cars, none on the middle car. Two single-arm pantographs, on the second and fourth cars near their
// rear ends, the rear one raised.
//
// Liveries: the black and gold of 2012 (the gold frame round the windscreen over the cab's roof, the
// gold sweep with a white line rising along the end car to the gold cantrail band, "LEO EXPRESS") and
// the black and orange of the current brand (orange frame, plough and doors, "leo express" on the end
// car's side). Matched to the photographs in assets/leo-express-480/ (SOURCES.md).
// See docs/models/leo-express-480.md.
//
// Heights over the rail; d behind the face's tip on the face, in `endSweeps` and `sidePanels` of the
// end car, else d behind the body's front end (the face's join on an end car, the coupling gap on an
// intermediate car).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { crownPane, sideDecal, sideLettering, type SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";

/** The running numbers: 480 001-7 (the 2012 photographs at Cerhenice), 480 003-3 (Ostrava-Svinov, orange). */
export const LEO_NUMBERS = { gold: "480 001-7", orange: "480 003-3" } as const;

/** The coupling plane's reach ahead of the bumper (the Scharfenberg coupler's head, 0.47 m on photo-480-001-cerhenice3.jpg). */
const REACH = 0.45;
/** Where the face meets the body: the cab roof at full height (the cab module's seam 1.94 m behind the bumper). */
const JOIN = 2.2;
/** Half width (2.88 m), the side's shoulder and the crown. */
const W = 1.44;
const S = 3.55;
const C = 4.02;
/** The skirt's bottom and top, the belly. */
const B = 0.45;
const A = 0.63;
const Y = 0.66;
/** End car 24.7 m from the coupler to the joint, intermediate cars 19.4 m joint to joint (the projective fit on photo-480-001-sokolec.jpg). */
const END_LENGTH = 24.7;
const MID_LENGTH = 19.4;
/** d behind the tip to d behind the body's front end (the join). */
const body = (dt: number) => +(dt - JOIN).toFixed(3);

/** The window rows (sill, head): Economy over the low floor, Business over the end car's motor bogie. */
const ECONOMY: readonly [number, number] = [1.84, 2.88];
const BUSINESS: readonly [number, number] = [1.98, 2.88];
/** The gold livery's cantrail band and the white line under it. */
const LINE: readonly [number, number] = [3.04, 3.1];
const BAND: readonly [number, number] = [3.1, 3.35];

/** A polygon mirrored across the centre line (its right half given from the top centre round to the bottom centre). */
const both = (half: Pt[]): Pt[] => [...half, ...half.slice().reverse().map(([l, y]): Pt => [-l, y])];

/**
 * The face's centre line, measured on photo-480-001-cerhenice3.jpg (side on, 176 px/m by the motor
 * bogie's 2.70 m wheelbase, a grid of heights and distances laid over it): the bumper upright from 0.65
 * to 1.45 m, the lamp band barely set back, then the windscreen and the frame raking back ever more
 * steeply - 0.12 m behind the tip at 2.4 m, 0.48 m at 3.0 m, 0.97 m at 3.4 m, 1.72 m at 3.8 m - into
 * the roof 2.2 m behind the tip.
 */
const PROFILE: Pt[] = [
  [B, 0.24], [0.52, 0.1], [0.6, 0.03], [0.7, 0], [1.42, 0], [1.62, 0.005], [1.96, 0.02], [2.2, 0.06], [2.4, 0.12], [2.6, 0.2],
  [2.8, 0.31], [3.0, 0.48], [3.2, 0.71], [3.4, 0.97], [3.6, 1.28], [3.8, 1.72], [3.92, 2.02], [C, JOIN],
];

/**
 * The FLIRT's long-distance front, head on (photo-480-001-cerhenice2.jpg, about 165 px/m at the lamps;
 * photo-praha-hlavni-nadrazi-leo-express-4.jpg; a close head-on press photograph, 259 px/m over the
 * 2.88 m bumper, as a hint): the black bumper with the coupler and two light grey pads; the closed
 * white lens across the face (1.62 - 2.11 m, 2.46 m wide), its ends pointed at its top edge, the
 * headlight and a small lamp in each end and the operator's name between them; from 2.11 m up the
 * livery's frame over the whole face, round its corners and over the cab roof, with the windscreen's
 * black surround set into it: a trapezoid widening upward (1.28 m wide at its foot at 2.18 m, 2.08 m at
 * 3.4 m), narrowing to 1.48 m at its top (3.8 m); the dark glass nearly filling it (2.22 - 3.36 m,
 * 1.22 m wide at its foot, 1.94 m at its head), the destination display's dark grey box over the glass
 * with its amber line; over the display, in the frame, the roof lamp in its small black housing.
 */
const SURROUND: Pt[] = both([[0, 3.8], [0.74, 3.8], [0.92, 3.62], [1.04, 3.4], [0.7, 2.22], [0.64, 2.18], [0, 2.18]]);
const GLASS: Pt[] = both([[0, 3.36], [0.94, 3.36], [0.97, 3.32], [0.66, 2.26], [0.61, 2.22], [0, 2.22]]);
/** The destination display's box at the surround's top, its amber line of text in it. */
const DISPLAY_BOX: Pt[] = both([[0, 3.77], [0.7, 3.77], [0.72, 3.75], [0.72, 3.47], [0.7, 3.45], [0, 3.45]]);
const LAMP_BOX: Pt[] = both([[0, 3.99], [0.34, 3.99], [0.38, 3.86], [0, 3.86]]);
/** The lamp band's white outline and the black inside it: a lens whose ends taper to points turning up. */
const EYE: Pt[] = both([[0, 2.11], [1.0, 2.11], [1.15, 2.1], [1.23, 2.08], [1.17, 2.01], [1.07, 1.88], [0.96, 1.76], [0.8, 1.665], [0.6, 1.62], [0, 1.62]]);
const EYE_IN: Pt[] = both([[0, 2.045], [1.0, 2.045], [1.11, 2.04], [1.14, 2.025], [1.09, 1.97], [1.01, 1.88], [0.91, 1.79], [0.77, 1.715], [0.6, 1.675], [0, 1.675]]);

const leoFace = (frame: string): SeriesCabFace => ({
  dJoin: JOIN, dSide: 1.2, reach: REACH, first: 9.35, roofFrom: 4.5, wrap: true, bulge: 0.08, cols: [5, 3, 1, 1], tolerance: 0.025,
  profile: PROFILE,
  // a rounded capsule: the bumper nearly as wide as the body, the corners rounding wider and deeper up the windscreen and over the roof
  corner: [[B, 0.3], [1.45, 0.32], [2.06, 0.4], [2.6, 0.45], [3.0, 0.52], [3.5, 0.72], [3.85, 0.95], [C, 0.85]],
  cornerDepth: [[B, 0.35], [1.45, 0.4], [2.0, 0.48], [2.6, 0.58], [3.0, 0.68], [3.5, 0.85], [3.85, 0.9], [C, 0.4]],
  rows: [...new Set([...PROFILE.map(([y]) => y), 0.75, 1.03, 1.32, 1.62, 1.84, 2.045, 2.11, 2.18, 2.22, 2.6, 3.0, 3.36, 3.45, 3.77, 3.8, 3.86])].sort((a, b) => a - b),
  bands: () => [[0, 9, "black"]],
  lodBands: [[0, 2.11, "black"], [2.11, 2.2, frame], [2.2, 3.8, "cabMask"], [3.8, 9, frame]],
  // the frame over the face, round its corners onto the cab sides and over the roof (side on, cerhenice3)
  paint: [{ mat: frame, front: [[2.11, -9], [4.5, -9]], back: [[2.11, 0.13], [2.4, 0.24], [2.8, 0.5], [3.2, 0.95], [3.6, 1.6], [3.9, 2.1], [4.0, 2.17], [4.5, 2.17]] }],
  lodGlass: { hw: 0.82, y: [2.24, 3.34] },
  fields: [
    // the windscreen's black surround with the display's band, its glass, the roof lamp's housing; the lamp band's outline
    { mat: "cabMask", pts: SURROUND },
    { mat: "cabGlass", pts: GLASS },
    { mat: "cabMask", pts: LAMP_BOX },
    { mat: "displayBox", pts: DISPLAY_BOX },
    { mat: "white", pts: EYE },
    { mat: "black", pts: EYE_IN },
  ],
  masks: [
    // the coupler's recess in the bumper
    { lat: [-0.36, 0.36], y: [0.75, 1.35], r: 0.06, mat: "recess" },
  ],
  panes: [{ lat: [-0.52, 0.52], y: [3.585, 3.645], r: 0.01, mat: "display" }],
  lamps: [[0.7, 1.86, 0.085, "lampHead"], [-0.7, 1.86, 0.085, "lampHead"], [0.93, 1.93, 0.045, "lampRed"], [-0.93, 1.93, 0.045, "lampRed"]],
  texts: [{ text: "LEO", lat: -0.12, y: 1.78, h: 0.12, mat: "white" }],
  pods: [
    // the light grey pads either side of the coupler
    ...[1, -1].map((sd) => ({ lat: sd * 0.9, y: 1.17, w: 0.32, h: 0.29, r: 0.02, proud: 0.05, depth: 0.04, mat: "pad" })),
  ],
  roofLamp: [0, 3.93, 0.05],
  wipers: [[[0.5, 2.36], [0.08, 3.15]]],
});

/** The cab side window (cerhenice3: 1.0 - 1.48 m behind the bumper, 2.02 - 2.98 m); its dark frame is the body's black. */
const cabWindow = (mat: string, k: number): NonNullable<ShinkansenLivery["endSweeps"]>[number] => ({
  mat,
  front: [[2.02 + k, 1.08 - k], [2.06 + k, 1.0 - k], [2.94 - k, 1.0 - k], [2.98 - k, 1.08 - k]],
  back: [[2.02 + k, 1.4 + k], [2.06 + k, 1.48 + k], [2.94 - k, 1.48 + k], [2.98 - k, 1.4 + k]],
});

/** The quarter light behind the frame's pillar (cerhenice3: its front edge raked 0.23 - 0.48 m behind the tip, back to 0.77 m, 1.96 - 2.84 m). */
const QUARTER: NonNullable<ShinkansenLivery["endSweeps"]>[number] = { mat: "cabSideGlass", front: [[1.96, 0.25], [2.84, 0.5]], back: [[1.96, 0.72], [2.02, 0.77], [2.78, 0.77], [2.84, 0.7]] };

/**
 * The gold sweep and its white line rising along the end car (cerhenice3, [y, d behind the tip]): from
 * a point 0.9 m behind the tip at 1.52 m up past the cab window to the cantrail band at 6.4 m, the band
 * gold 3.10 - 3.35 m over the white line from there to the car's end; black over the band ahead of it.
 */
const GOLD_UPPER: Pt[] = [[1.52, 0.88], [2.5, 1.96], [2.84, 3.1], [3.12, 4.23], [3.3, 5.37], [BAND[1], 6.6]];
const GOLD_LOWER: Pt[] = [[1.52, 0.88], [2.21, 1.96], [2.6, 3.1], [2.92, 4.23], [3.07, 5.37], [LINE[1], 6.39]];
const WHITE_LOWER: Pt[] = [[1.52, 0.88], [2.13, 1.96], [2.54, 3.1], [2.86, 4.23], [3.01, 5.37], [LINE[0], 6.39]];
const SWEEPS_GOLD: ShinkansenLivery["endSweeps"] = [
  { mat: "black", front: [[2.98, JOIN], [3.42, JOIN]], back: [[2.98, 6.7], [3.42, 6.7]] },
  { mat: "white", front: GOLD_LOWER, back: [...WHITE_LOWER, [LINE[0] + 0.002, 6.75], [LINE[1], 6.75]] },
  { mat: "gold", front: GOLD_UPPER, back: [...GOLD_LOWER, [LINE[1] + 0.002, 6.75], [BAND[1], 6.75]] },
  cabWindow("cabSideGlass", 0), QUARTER,
];
const SWEEPS_PLAIN: ShinkansenLivery["endSweeps"] = [cabWindow("cabSideGlass", 0), QUARTER];

const PALETTE = {
  black: c("#141517", 0.25), white: c("#eeeeea"), roofB: c("#18191b", 0.5), skirtB: c("#1b1c1e", 0.7),
  cabMask: c("#0e0f11", 0.3), display: c("#e8962a", 0.4), displayBox: c("#2c3034", 0.35), plough: c("#f2c200", 0.4), recess: c("#0b0b0c", 0.6), pad: c("#9fa2a5", 0.5), grille: c("#2a2e33", 0.6),
  cabSideGlass: { color: "#1b222b", metallic: 0.3, roughness: 0.08, glass: true },
};

/** The 2012 scheme: black, the gold frame and sweep, the gold cantrail band over a white line, gold door foot. */
const LEO_GOLD: ShinkansenLivery = {
  title: "Black and gold", number: LEO_NUMBERS.gold,
  palette: { ...PALETTE, gold: c("#bf9f66", 0.3) },
  bands: [[0, LINE[0], "black"], [LINE[0], LINE[1], "white"], [LINE[1], BAND[1], "gold"], [BAND[1], 9, "black"]],
  doors: [[0, 0.95, "gold"], [0.95, 9, "black"]],
  roof: "roofB", skirt: "skirtB",
  endSweeps: SWEEPS_GOLD,
  lodSides: [[0, LINE[1], "black"], [LINE[1], BAND[1], "gold"], [BAND[1], 9, "black"]],
};
/** The current brand: black, the orange frame, plough and doors, "leo express" in white on the end car. */
const LEO_ORANGE: ShinkansenLivery = {
  title: "Black and orange", number: LEO_NUMBERS.orange,
  palette: { ...PALETTE, gold: c("#f39a1e", 0.35), plough: c("#f39a1e", 0.4) },
  bands: [[0, 9, "black"]],
  doors: [[0, 9, "gold"]],
  roof: "roofB", skirt: "skirtB",
  endSweeps: SWEEPS_PLAIN,
};

/** A single-leaf door from d, w wide, sliding toward the car's rear (+1) or front (-1). */
const door = (d: number, dir = 1, w = 1.2): Array<readonly [number, number, number]> => [[d, d + w, dir]];
const span = (d0: number, d1: number) => [+d0.toFixed(3), +d1.toFixed(3)] as const;
/** n windows w wide at a pitch from d. */
const windows = (d: number, n: number, w = 1.85, pitch = 2.3) => Array.from({ length: n }, (_, i) => span(d + i * pitch, d + i * pitch + w));

/**
 * The end car (photo-480-001-cerhenice1.jpg and the Ostrava-Svinov photograph, projective fits over
 * the cab window, the service hatch and the joint): two Business windows over the motor bogie, the door
 * 9.35 m behind the tip, four Economy windows, the blank wall over the Jacobs bogie.
 */
const END_LAYOUT: SeriesLayout = {
  doors: door(body(9.35), -1),
  windows: [],
  rows: [windows(body(11.0), 4), [span(body(4.7), body(6.2)), span(body(6.6), body(8.15))]],
};
/** The second car (cerhenice1 and the Ostrava-Svinov photograph): five windows, the door, two windows (d from its front joint). */
const SECOND_LAYOUT: SeriesLayout = { doors: door(12.3), windows: [], rows: [[...windows(0.75, 5), ...windows(14.05, 2, 1.85, 2.2)], []] };
/** The middle car: eight windows and no door. */
const MIDDLE_LAYOUT: SeriesLayout = { doors: [], windows: [], rows: [windows(0.475, 8), []] };
/** The fourth car: the second turned end for end (its door toward the middle car). */
const BODY_MID = MID_LENGTH - 0.5;
const flip = ([a, e]: readonly [number, number]) => span(BODY_MID - e, BODY_MID - a);
const FOURTH_LAYOUT: SeriesLayout = {
  doors: SECOND_LAYOUT.doors.map(([a, e, dir]): readonly [number, number, number] => [...flip([a, e]), -dir!]).reverse(),
  windows: [],
  rows: SECOND_LAYOUT.rows!.map((r) => r!.map(flip).reverse()),
};

/** Where the raised pantograph stands on its car: 2.5 m ahead of the rear joint (the Ostrava-Svinov photograph). */
const PANTOGRAPH_AT = 16.4;

type CarInfo = { end: boolean; length: number; trucks: readonly number[] };
const at = (m: MeshBuilder, X: (d: number) => number, mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) =>
  block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);

/** The roof's fittings and the front gear of the end car; the lettering. */
function leoFittings(kind: "end" | "second" | "middle" | "fourth") {
  return (m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: CarInfo): void => {
    const L = car.length, Cr = b.C(L / 2);
    const k = car.end ? "end" : kind;
    m.scope("roof equipment", () => {
      if (k === "end") {
        // the cab's air conditioning, the big housing of the passenger air conditioning and the converter over the floor
        at(m, X, "roofB", body(2.7), body(4.4), Cr - 0.05, Cr + 0.12, -0.7, 0.7);
        at(m, X, "grille", body(3.2), body(3.8), Cr + 0.12, Cr + 0.135, -0.5, 0.5);
        at(m, X, "roofB", body(4.9), body(8.6), Cr - 0.05, Cr + 0.26, -0.85, 0.85);
        at(m, X, "grille", body(5.2), body(8.3), Cr + 0.26, Cr + 0.275, -0.7, 0.7);
        at(m, X, "roofB", body(12.4), body(17.2), Cr - 0.05, Cr + 0.24, -0.8, 0.8);
      } else if (k === "middle") {
        at(m, X, "roofB", 6.4, 11.2, Cr - 0.05, Cr + 0.24, -0.85, 0.85);
        at(m, X, "grille", 6.7, 10.9, Cr + 0.24, Cr + 0.255, -0.7, 0.7);
      } else {
        // the air conditioning; the main switch and the insulators ahead of the pantograph
        const f = (d: number) => (k === "fourth" ? L - d : d);
        at(m, X, "roofB", f(3.0), f(7.6), Cr - 0.05, Cr + 0.24, -0.85, 0.85);
        at(m, X, "grille", f(3.3), f(7.3), Cr + 0.24, Cr + 0.255, -0.7, 0.7);
        at(m, X, "roofB", 12.6, 14.6, Cr - 0.05, Cr + 0.16, -0.6, 0.6);
      }
    });
    if (!car.end) return;
    m.scope("front gear", () => {
      const t = (d: number) => d - JOIN;
      // the Scharfenberg coupler standing out of its recess
      at(m, X, "knuckle", t(-REACH), t(-0.25), 0.86, 1.14, -0.17, 0.17);
      at(m, X, "knuckle", t(-0.27), t(0.06), 0.94, 1.06, -0.08, 0.08);
      // the plough: its painted front plate and the dark deflector behind it
      at(m, X, "plough", t(0.3), t(0.4), 0.2, 0.36, -1.12, 1.12);
      at(m, X, "skirtB", t(0.42), t(1.1), 0.2, B + 0.02, -1.1, 1.1);
      // the mirrors on their arms at the windscreen's corners
      for (const sd of [1, -1]) {
        at(m, X, "black", t(0.55), t(0.62), 2.86, 2.9, sd * 1.3, sd * 1.49);
        at(m, X, "black", t(0.5), t(0.62), 2.7, 2.98, sd * 1.49, sd * 1.54);
      }
      // the frame's colour carried back over the cab roof
      for (const sd of [1, -1]) crownPane(m, b, X, sd, "gold", [0.02, 0.45], [0, 1.0], 0.004);
    });
  };
}

/**
 * The operator's name on the end car's sides, between the cab and the first window (d behind the tip,
 * reading from the cab on the left side - cerhenice3 - and toward it on the right - the Praha photo):
 * the 2012 "LEO" 0.62 m tall with "EXPRESS" small after it; the current "leo" over "express" with the
 * three orange dots and the bar ahead of them (the Ostrava photographs).
 */
const sideMarks = (gold: boolean) => (m: MeshBuilder, b: SliceBody, X: (d: number) => number) => m.scope("markings", () => {
  // the span 4.0 - 7.25 m behind the tip read from its start: on the right side (+Z) from its far end
  for (const sd of [1, -1]) {
    const at = (d: number) => body(sd < 0 ? d : 11.25 - d);
    if (gold) {
      sideLettering(m, b, X, sd, "LEO", at(4.95), 1.22, 0.62, "white", 0.004, 0.09);
      sideLettering(m, b, X, sd, "EXPRESS", at(6.65), 1.22, 0.24, "white", 0.004, 0.035);
    } else {
      sideLettering(m, b, X, sd, "leo", at(5.12), 1.72, 0.48, "white", 0.004, 0.07);
      sideLettering(m, b, X, sd, "express", at(5.89), 1.16, 0.48, "white", 0.004, 0.07);
      const sq = (d: number, y: number, h: number): Pt[] => [[at(d - h / 2), y - h / 2], [at(d + h / 2), y - h / 2], [at(d + h / 2), y + h / 2], [at(d - h / 2), y - h / 2], [at(d + h / 2), y + h / 2], [at(d - h / 2), y + h / 2]];
      const tris: Pt[] = [...sq(4.2, 2.08, 0.13), ...sq(4.34, 1.9, 0.13), ...sq(4.48, 1.72, 0.13)];
      const bar: Pt[] = [[at(4.1), 1.1], [at(4.22), 1.1], [at(4.55), 1.5], [at(4.43), 1.5]];
      tris.push(bar[0]!, bar[1]!, bar[2]!, bar[0]!, bar[2]!, bar[3]!);
      // counter-clockwise seen from outside on either side
      sideDecal(m, b, X, sd, "gold", sd * Math.sign(X(0) - X(1)) > 0 ? tris : tris.map((_, i, a) => a[i - (i % 3) + [0, 2, 1][i % 3]!]!), 0.004);
    }
  }
});

/** The class numeral beside each door. */
const doorNumerals = (m: MeshBuilder, b: SliceBody, X: (d: number) => number, ds: readonly number[]) => {
  for (const sd of [1, -1]) for (const d of ds) sideLettering(m, b, X, sd, "2", d, 2.62, 0.2, "white");
};

/** The series for a livery: its face and end-car fittings follow the livery's frame and lettering. */
function leoSeries(key: "gold" | "orange"): ShinkansenSeries {
  const gold = key === "gold";
  const marks = sideMarks(gold);
  const withMarks = (kind: "end" | "second" | "middle" | "fourth") => (m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: CarInfo) => {
    leoFittings(kind)(m, b, X, car);
    if (car.end) marks(m, b, X);
    const doors = car.end ? [body(10.8)] : kind === "second" ? [13.75] : kind === "fourth" ? [BODY_MID - 13.75] : [];
    if (doors.length) m.scope("numerals", () => doorNumerals(m, b, X, doors));
  };
  return {
    endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean: 0.985, B, A,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: leoFace("gold"),
    windows: [ECONOMY, BUSINESS], windowW: 1.85, pitch: 2.3, windowCornerR: 0.1,
    // single-leaf plug doors 1.2 m wide (0.62 - 2.95 m), a narrow window in the leaf
    door: [0.62, 2.95, 1.25, 2.7], doorW: 1.2, doorGlassW: 0.3, doorGlassR: 0.1,
    layout: { end: END_LAYOUT, middle: SECOND_LAYOUT },
    sidePanels: {
      // the service hatch behind the cab (cerhenice3: 3.09 - 4.16 m behind the bumper, 1.48 - 2.56 m) and its grille
      end: [{ d: [3.09, 4.16], y: [1.48, 2.56], kind: "seam" }, { d: [3.47, 3.78], y: [1.72, 1.86], kind: "louvres", louvres: 4 }],
    },
    // the motor bogie under the cab (4.12 m behind the tip, cerhenice3), Jacobs bogies under the joints
    jacobs: true, endBogies: [body(4.12), 0], bogieCentres: 17.0, wheelR: 0.4, wheelbase: 2.7,
    // the single-arm pantographs on the second and fourth cars near their rear ends, the rear one raised
    pantographAt: PANTOGRAPH_AT,
    pantographSlots: (n) => (n >= 5 ? [{ k: 1, lowered: true }, { k: 3 }] : n === 4 ? [{ k: 1, lowered: true }, { k: 2 }] : [{ k: 1 }]),
    middleCarAt: (n, k) => (n >= 5 && k === 2 ? { layout: { end: END_LAYOUT, middle: MIDDLE_LAYOUT }, fittings: withMarks("middle") } : (n >= 4 && k === n - 2) ? { layout: { end: END_LAYOUT, middle: FOURTH_LAYOUT }, fittings: withMarks("fourth") } : undefined),
    lodEndPatches: gold ? [{ d: [1.0, 6.4], hw: W + 0.012, y: [BAND[0] - 0.4, BAND[1]], mat: "black" }] : [],
    fittings: withMarks("second"),
    cars: [5], minCars: 3,
    liveries: { gold: LEO_GOLD, orange: LEO_ORANGE },
    weight: { end: 52, middle: 33 }, power: 1000, maxspeed: 160,
  };
}

/** The liveries share one body; the series' fittings follow the livery chosen. */
const SERIES = { gold: leoSeries("gold"), orange: leoSeries("orange") };
const P = seriesParams(SERIES.gold);
const seriesOf = (v?: ParamValues) => (v?.livery === "orange" ? SERIES.orange : SERIES.gold);

export function leoExpress480(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), P, v); }
export function leoExpress480Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), P, v); }

export const LEO_EXPRESS_480_DESIGN = seriesDesign("proc-vehicle-leo-express-480", "LEO Express 480", SERIES.gold, P, leoExpress480, leoExpress480Lod, "leo-express-480", "uic");
