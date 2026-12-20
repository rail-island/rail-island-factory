// CP series 3500 (UQE 3500; GEC Alstom - CAF, 1998 - 2000): the four-car double-deck 25 kV 50 Hz
// electric unit of the Fertagus line, the Eixo Ferroviario Norte-Sul that crosses the Tagus on the
// lower deck of the 25 de Abril bridge from Lisbon to Coina and Setubal, on the Iberian broad gauge
// (1,668 mm). Thirty units were built, the first double-deck units in Portugal, an evolution of the
// Renfe series 450: units 3501 - 3518 run for Fertagus, 3519 - 3530 for CP on the Azambuja line. The
// formation is motor car - trailer - trailer - motor car (Bo'Bo' + 2'2' + 2'2' + Bo'Bo'), drawn on
// the series kit (shinkansen.ts) with its own cab face (seriesCab.ts), the double deck as on the
// SNCF Z 20500 (frZ20500.ts, the same family).
//
// One design `proc-vehicle-cp-3500`: the motor car with the cab (the default), the trailer, or the
// whole unit (2 .. 4 cars); one livery:
// - `fertagus`: the Fertagus scheme (photo-3503-a-sair-de-corroios, photo-fertagus-3500-3478491422):
//   the white cab - the face and the cab sides back to a red line slanting down and back behind the
//   crew door - the blue cap over the face carrying the white "fertagus" lettering, the rest of the
//   unit blue over a grey skirt and a grey roof.
//
// Published figures (pt.wikipedia "Serie 3500 da CP", assets/cp-3500/SOURCES.md): 140 km/h, 3,475 kW
// at the wheels (eight 511 kW asynchronous motors), 306 kN, tare 225.2 t, doors 1,300 mm wide on the
// motor cars and 1,800 mm on the trailers, two a side on every car, vestibules 1,010 mm over the rail,
// wheels 920 mm (motor) and 850 mm (trailer), 476 seats (88 a motor car, 150 a trailer). Not
// published (estimates): the car lengths (25.6 m motor cars, 26.4 m trailers), the width (2.90 m)
// and the height (4.28 m). The face is measured on photo-fertagus-3500-3478491422 head-on (about
// 120 px/m across the face): the coupler's recess to 1.25 m, the lamp boxes at 1.45 m, the windscreen
// 2.3 - 3.05 m, the destination display over it, the blue cap from 3.45 m. See docs/models/cp-3500.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";

/** Lengths over the couplers (estimates: 104.0 m for the unit). */
export const CP3500_END_LENGTH = 25.6;
export const CP3500_MID_LENGTH = 26.4;
/** The face meets the body where its rounded cap reaches the crown; the coupling plane ahead of the tip. */
const JOIN = 0.95;
const REACH = 0.3;
/** d behind the face's tip on the motor car's body. */
const T = (t: number) => t - JOIN;
const MOTOR_L = CP3500_END_LENGTH - 0.25 - JOIN - REACH;
const TRAILER_L = CP3500_MID_LENGTH - 0.5;

/** Half width (2.90 m), shoulder and crown (estimates). */
export const CP3500_W = 1.45;
const S = 3.92;
const C = 4.28;
/** Over the bogies and at the ends: belly, skirt top and bottom. */
const Y_END = 1.08;
const A_END = 1.0;
const B_END = 0.95;

/** The window rows: the lower deck (in the well), the upper deck, the end section's intermediate level. */
const LOWER: readonly [number, number] = [0.98, 1.86];
const UPPER: readonly [number, number] = [2.9, 3.68];
const MID: readonly [number, number] = [1.92, 2.55];

/** Face heights: the coupler's recess, the lamp boxes' centre, the windscreen, the display, the cap. */
const RECESS: readonly [number, number] = [0.6, 1.25];
const LAMP_Y = 1.45;
const SCREEN: readonly [number, number] = [2.3, 3.05];
const DISPLAY: readonly [number, number] = [3.12, 3.3];
const CAP = 3.45;

/**
 * The face's centre line [y, d behind the tip] (photo-3503 three-quarter, photo-3478491422 head-on):
 * the skirt slanting back at its foot, the lower face upright, the windscreen raked a little, the
 * blue cap rolling back over the cab roof to the crown.
 */
const PROFILE: Pt[] = [[0.45, 0.25], [0.7, 0.08], [1.0, 0], [2.25, 0], [SCREEN[1], 0.09], [3.4, 0.15], [3.7, 0.28], [3.95, 0.45], [4.15, 0.66], [C, JOIN]];
const ROWS = [...new Set([...PROFILE.map(([y]) => y), RECESS[1], 1.3, 1.6, SCREEN[0], DISPLAY[0], DISPLAY[1], CAP, 3.55, 3.75])].sort((a, b) => a - b);

const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];

/** The cap's "fertagus" lettering, eight lower-case letters as white strokes (x-height and the t, f and g). */
const LETTERS: Array<{ mat: string; pts: Pt[]; fine: number }> = [-0.7, -0.5, -0.3, -0.1, 0.1, 0.3, 0.5, 0.7].map((l, i) => {
  const tall = i === 0 || i === 4; // f, t
  const desc = i === 5; // g
  return { mat: "letter", pts: box(l - 0.065, l + 0.065, desc ? 3.55 : 3.6, tall ? 3.8 : 3.73), fine: 1 };
});

export const CP3500_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 0.3, reach: REACH, first: 6.2, roofFrom: C + 1, bulge: 0.03, tolerance: 0.03, cols: [4, 3, 1, 1],
  profile: PROFILE,
  // square in plan with rounded corners, rounding more over the cap
  corner: [[0.45, 0.2], [1.0, 0.22], [SCREEN[1], 0.26], [3.4, 0.32], [3.7, 0.4], [3.95, 0.34], [C, 0.06]],
  rows: ROWS,
  // the grey skirt, the white face, the blue cap
  bands: () => [[0, A_END, "skirtG"], [A_END, CAP, "white"], [CAP, 9, "blue"]],
  lodBands: [[0, A_END, "skirtG"], [A_END, SCREEN[0] - 0.05, "white"], [SCREEN[0] - 0.05, DISPLAY[1] + 0.05, "cabMask"], [DISPLAY[1] + 0.05, CAP, "white"], [CAP, 9, "blue"]],
  lodGlass: { hw: 1.12, y: SCREEN },
  masks: [
    // the coupler's deep recess in the lower face
    { lat: [-0.36, 0.36], y: RECESS, r: 0.04, mat: "recess" },
    // the dark surround holding the windscreen and the destination display
    { lat: [-1.2, 1.2], y: [SCREEN[0] - 0.05, DISPLAY[1] + 0.05], r: 0.08, mat: "cabMask" },
  ],
  panes: [
    // the one wide windscreen and the destination display over it
    { lat: [-1.12, 1.12], y: SCREEN, r: 0.05 },
    { lat: [-0.72, 0.72], y: DISPLAY, r: 0.02, mat: "display" },
  ],
  decals: LETTERS,
  pods: [
    // the lamp boxes: a head lamp each side of the red tail lamp
    ...[1, -1].map((sd) => ({ lat: sd * 0.88, y: LAMP_Y, w: 0.48, h: 0.18, r: 0.06, proud: 0.015, depth: 0.03, mat: "lampPod", lamps: [[sd * 0.15, 0.06, "lampHead"], [0, 0.05, "lampRed"], [-sd * 0.15, 0.06, "lampHead"]] as const })),
  ],
  // the running number low on the right
  number: { lat: 0.85, y: 1.12, h: 0.08, mat: "numInk" },
  wipers: [[[-0.55, 2.33], [-0.85, 2.95]], [[0.55, 2.33], [0.25, 2.95]]],
};

/** A double door w wide centred at d, its leaves sliding apart. */
const door = (dc: number, w: number): Array<readonly [number, number, number]> => [[dc - w / 2, dc, -1], [dc, dc + w / 2, 1]];
/** n windows of width w centred on d at pitch p. */
const row = (centre: number, n: number, w: number, p: number): Array<readonly [number, number]> =>
  Array.from({ length: n }, (_, i) => { const m = centre + (i - (n - 1) / 2) * p; return [m - w / 2, m + w / 2] as const; });

/** The motor car: the 1.3 m doors centred 7.3 and 18.2 m behind the tip, four wide windows a deck between them, the end section's two. */
export const CP3500_MOTOR_DOORS = [7.3, 18.2] as const;
const M_DOORS = CP3500_MOTOR_DOORS.map(T);
const M_DD = row(T(12.75), 4, 1.65, 2.0);
const M_MID: Array<readonly [number, number]> = [[T(19.4), T(20.1)], [T(20.9), T(21.6)]];
const MOTOR_LAYOUT: SeriesLayout = { doors: [...door(M_DOORS[0]!, 1.3), ...door(M_DOORS[1]!, 1.3)], windows: [], rows: [M_DD, M_DD, M_MID] };
/** The trailer: the 1.8 m doors over the bogies, eight wide windows a deck between them. */
const R_DOORS = [3.3, TRAILER_L - 3.3] as const;
const R_DD = row(TRAILER_L / 2, 8, 1.65, 2.0);
const TRAILER_LAYOUT: SeriesLayout = { doors: [...door(R_DOORS[0], 1.8), ...door(R_DOORS[1], 1.8)], windows: [], rows: [R_DD, R_DD, []] };

/** The red line behind the cab: from the shoulder behind the crew door down and back to the skirt. */
const LINE_TOP = 4.0;
const LINE_FOOT = 6.3;
const LINE_W = 0.14;

const FERTAGUS: ShinkansenLivery = {
  title: "Fertagus", number: "3503",
  palette: {
    blue: c("#1f55b8", 0.4), white: c("#f3f4f2", 0.4), red: c("#d22630", 0.4), skirtG: c("#5d6266", 0.7), roofG: c("#8e9296", 0.6),
    letter: c("#f5f6f4", 0.4), recess: c("#141618", 0.8), cabMask: c("#202326", 0.3), lampPod: c("#2a2d31", 0.4), numInk: c("#3a3d40", 0.5),
    display: { color: "#1b1d1f", metallic: 0.2, roughness: 0.15, glass: true },
    lampRed: { color: "#b3261e", metallic: 0, roughness: 0.2, lamp: { role: "tail" as const } },
    black: c("#17191b", 0.5), grille: c("#2b2e32", 0.6), roofBox: c("#7d8286", 0.6),
  },
  bands: [[0, 0.62, "skirtG"], [0.62, 9, "blue"]], doors: [[0, 9, "blue"]], roof: "roofG", skirt: "skirtG",
  front: [[0, A_END, "skirtG"], [A_END, CAP, "white"], [CAP, 9, "blue"]],
  endSweeps: [
    // the white cab sides back to the slanting line, the red line behind them
    { mat: "white", front: [[A_END, -9], [S, -9]], back: [[A_END, LINE_FOOT], [S, LINE_TOP]] },
    { mat: "red", front: [[A_END, LINE_FOOT], [S, LINE_TOP]], back: [[A_END, LINE_FOOT + LINE_W], [S, LINE_TOP + LINE_W]] },
  ],
  lodSides: [[0, 0.62, "skirtG"], [0.62, 9, "blue"]],
  lodSideFields: { end: [{ d: [0.95, 5.0], bands: [[0, A_END, "skirtG"], [A_END, 9, "white"]] }] },
};

/** The motor car's lowered roof over its end section (the pantograph's well). */
const WELL = { C: 3.86, S: 3.78, ramp: 0.35, end: MOTOR_L - T(19.0), front: 0, rear: 0, step: 0.25, endCarOnly: true };

/** The fittings: the snow plough and coupler under the face, the roof's air conditioning, the underfloor. */
function cp3500Fittings(m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const at = (mat: string, t0: number, t1: number, y0: number, y1: number, z0: number, z1: number) => {
    const [x0, x1] = [X(T(t0)), X(T(t1))];
    block(m, mat, Math.min(x0, x1), Math.max(x0, x1), y0, y1, z0, z1);
  };
  if (!car.end) {
    m.scope("roof equipment", () => {
      // the trailer's two air-conditioning units over its ends
      for (const [a, e] of [[1.2, 3.4], [TRAILER_L - 3.4, TRAILER_L - 1.2]] as const) block(m, "roofBox", Math.min(X(a), X(e)), Math.max(X(a), X(e)), C - 0.06, C + 0.12, -0.75, 0.75);
    });
    return;
  }
  m.scope("lower front", () => {
    // the grey plough under the face
    at("skirtG", 0.05, 1.0, 0.4, B_END + 0.02, -1.2, 1.2);
    at("skirtG", -0.05, 0.3, 0.35, 0.62, -0.9, 0.9);
  });
  m.scope("coupler", () => {
    // the Scharfenberg coupler in its recess
    at("black", -REACH, 0.1, 0.86, 1.02, -0.1, 0.1);
    at("black", -REACH - 0.05, -REACH + 0.12, 0.76, 1.12, -0.2, 0.2);
  });
  m.scope("roof box", () => at("roofBox", 1.6, 4.2, C - 0.06, C + 0.14, -0.75, 0.75));
  m.scope("mirrors", () => {
    for (const sd of [1, -1]) at("lampPod", 1.0, 1.12, 2.5, 2.9, sd > 0 ? CP3500_W - 0.02 : -CP3500_W - 0.05, sd > 0 ? CP3500_W + 0.05 : -CP3500_W + 0.02);
  });
  m.scope("underfloor", () => {
    // the transformer and converters between the front bogie and the well, and ahead of the rear bogie
    at("under", 5.2, 8.3, 0.5, B_END - 0.01, -1.15, 1.15);
    at("under", 17.1, 19.6, 0.52, B_END - 0.01, -1.15, 1.15);
  });
}

export const CP3500: ShinkansenSeries = {
  endLength: CP3500_END_LENGTH, midLength: CP3500_MID_LENGTH, W: CP3500_W, Y: Y_END, S, C, lean: 0.95, B: B_END, A: A_END,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CP3500_FACE,
  windows: [LOWER, UPPER, MID], windowW: 1.65, pitch: 2.0,
  // plug doors of two leaves, a narrow window in each leaf
  door: [1.02, 3.05, 1.75, 2.85], doorW: 1.3, doorGlassW: 0.32,
  layout: { end: MOTOR_LAYOUT, middle: TRAILER_LAYOUT },
  // the cab side window and the crew door's window behind it
  cabWindows: [[T(1.25), T(1.75), 2.2, 3.2], [T(2.55), T(3.15), 2.1, 2.95]],
  sidePanels: {
    end: [
      // the crew door; the end section's grille
      { d: [2.4, 3.3], y: [1.1, 3.1], kind: "seam" },
      { d: [22.0, 23.6], y: [2.2, 2.88], kind: "panel", mat: "grille" },
    ],
  },
  // the lower deck in the well between the bogies
  lowWell: { end: [T(8.4), T(17.1)], middle: [4.2, TRAILER_L - 4.2], Y: 0.62, A: 0.56, B: 0.45, lodMat: "blue" },
  // Bo'Bo' motor cars and 2'2' trailers, 18.0 m and 20.0 m between the bogie centres; 2.5 m wheelbase, 0.92 m wheels
  endBogies: [CP3500_END_LENGTH / 2 - REACH - 9.0 - JOIN, CP3500_END_LENGTH / 2 - REACH + 9.0 - JOIN], midBogies: [3.3, TRAILER_L - 3.3],
  bogieCentres: 18.0, wheelR: 0.46, wheelbase: 2.5,
  // a single-arm pantograph on each motor car, in the well over its end section; only the leading one raised
  endPantograph: true, trailingLowered: true, pantographAt: T(21.8), roofWells: WELL,
  fittings: cp3500Fittings,
  cars: [4],
  liveries: { fertagus: FERTAGUS },
  // tare 225.2 t: 66 t a motor car, 46.6 t a trailer (split estimated); 3,475 kW from the two motor cars
  weight: { end: 66, middle: 46.6 }, power: 1737.5, maxspeed: 140,
};

/** The game's figures, the kit's with the trailers unpowered: 3,475 kW for the unit. */
export function cp3500Game(g: GameProperties): GameProperties {
  return {
    ...g,
    variants: g.variants?.map((v) => (v.params.unit === "middleCar" ? { ...v, power: 0 } : v.params.unit === "train" ? { ...v, power: 2 * CP3500.power } : v)),
  };
}

const P = seriesParams(CP3500);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function cp3500(v?: ParamValues): MeshBuilder { return buildSeries(CP3500, P, v); }
export function cp3500Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(CP3500, P, v); }

export const CP3500_DESIGNS: ProceduralDesign[] = [
  ((d) => ({ ...d, game: cp3500Game(d.game!) }))(seriesDesign("proc-vehicle-cp-3500", "CP 3500 Fertagus", CP3500, P, cp3500, cp3500Lod, "cp-3500", "uic")),
];
