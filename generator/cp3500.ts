// CP series 3500 (UQE 3500; GEC Alstom - CAF, 1998 - 2000): the four-car double-deck 25 kV 50 Hz
// electric unit of the Fertagus line, the Eixo Ferroviario Norte-Sul that crosses the Tagus on the
// lower deck of the 25 de Abril bridge from Lisbon to Coina and Setubal, on the Iberian broad gauge
// (1,668 mm). Thirty units were built, the first double-deck units in Portugal, an evolution of the
// Renfe series 450: units 3501 - 3518 run for Fertagus, 3519 - 3530 for CP on the Azambuja line. The
// formation is motor car - trailer - trailer - motor car (Bo'Bo' + 2'2' + 2'2' + Bo'Bo'), drawn on
// the series kit (shinkansen.ts) with a nose, cars and bogies of its own (cp3500Nose.ts, cp3500Car.ts).
//
// One design `proc-vehicle-cp-3500`: the motor car with the cab (the default), the trailer, or the
// whole unit (2 .. 4 cars; the second trailer is the first turned round); one livery:
// - `fertagus`: the Fertagus scheme as unit 3503 wears it (photo-3503-a-sair-de-corroios): the white
//   cab back to a red line that rises from the skirt over the first door into a stripe along the
//   roof's edge, the blue cap over the face carrying the white "fertagus", the rest blue over a grey
//   skirt under a grey roof.
//
// Published figures (pt.wikipedia "Serie 3500 da CP", assets/cp-3500/SOURCES.md): 140 km/h, 3,475 kW
// at the wheels (eight 511 kW asynchronous motors), 306 kN, tare 225.2 t, doors 1,300 mm wide on the
// motor cars and 1,800 mm on the trailers, two a side on every car, vestibules 1,010 mm over the rail,
// wheels 920 mm (motor) and 850 mm (trailer), 476 seats (88 a motor car, 150 a trailer). Not
// published (estimates): the car lengths (25.6 m motor cars, 26.4 m trailers), the width (2.90 m)
// and the height (4.28 m). See docs/models/cp-3500.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { LeafShape } from "./usTransit.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawCp3500Nose, JOIN } from "./cp3500Nose.ts";
import { BOGIE, carFittings, cp3500Body, DOOR_Y, drawBogie, END_BAND, END_BOGIES, END_DOORS, END_LENGTH, END_WINDOW, END_WINDOW_Y, GAP, LOWER_Y, MID_BAND, MID_BOGIES, MID_DOORS, MID_LENGTH, WELL } from "./cp3500Car.ts";

/** Lengths over the couplers (estimates: 104.0 m for the unit). */
export const CP3500_END_LENGTH = END_LENGTH;
export const CP3500_MID_LENGTH = MID_LENGTH;
/** Half width (2.90 m, an estimate). */
export const CP3500_W = BODY.W;
/** The face's tip behind the coupling plane. */
const TIP = 0.3;
/** The set number of photo-3503-a-sair-de-corroios-3698928220.jpg. */
const NUMBER = "3503";

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
export const CP3500_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 4.5, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [BODY.C, JOIN]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.0, y: [2.17, 3.0] },
  fittings: (m, n) => drawCp3500Nose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, 3.24, "white"], [3.24, 9, "blue"]],
  lod: { profile: [[BODY.B, 0.4], [1.2, 0.3], [2.1, 0.42], [3.24, 0.62], [3.75, 0.8], [BODY.C, 1.8]], corner: [[BODY.B, 0.4], [3.24, 0.4], [BODY.C, 0.3]], cornerDepth: [[BODY.B, 0.5], [3.24, 0.5], [BODY.C, 0.05]], rows: [BODY.B, 1.2, 2.1, 3.24, 3.75, BODY.C] },
};

/** The doors, each of two leaves sliding apart, and the lower deck's one strip of glass, d behind the body's front end. */
const layoutOf = (doors: readonly Pt[], rows: ReadonlyArray<readonly Pt[]>, d0: number): SeriesLayout => {
  const spans = rows.map((w) => w.map(([a, b]): [number, number] => [a - d0, b - d0]));
  return { doors: doors.flatMap(([a, b]): Array<[number, number, number]> => [[a - d0, (a + b) / 2 - d0, -1], [(a + b) / 2 - d0, b - d0, 1]]), windows: spans[0]!, rows: spans };
};
/** The motor car's doors, their middles behind the face's tip (photo-fertagus-3500-35610075761.jpg: 5.6 and 16.8 m, spread over the car's length). */
export const CP3500_MOTOR_DOORS = END_DOORS.map(([a, b]) => Math.round(((a + b) / 2 - TIP) * 100) / 100);

/**
 * The white wedge low on every doorway, rising toward the unit's middle over both leaves: [u, y], u from
 * the leaves' meeting edge, w a leaf's width. The first door's outer leaf, its inner one, the second door's likewise.
 */
const wedges = (rising: boolean): LeafShape[] => {
  const w = 0.58, y0 = DOOR_Y[0] + 0.03, low = (door: number, inner: boolean): LeafShape => ({ mat: "white", door, inner, pts: [[0.03, y0], [w, y0], [w, 1.44], [w * 0.5, 1.59], [0.03, 1.71]] });
  const high = (door: number, inner: boolean): LeafShape => ({ mat: "white", door, inner, pts: [[0.03, y0], [w, y0], [w, 1.9], [w * 0.5, 1.83], [0.03, 1.73]] });
  return rising ? [low(0, false), high(1, true), low(2, true), high(3, false)] : [high(0, false), low(1, true), high(2, true), low(3, false)];
};

const glass = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.12, glass: true });
const FERTAGUS: ShinkansenLivery = {
  title: "Fertagus", number: NUMBER,
  palette: {
    glass: glass("#2c3133"), bandGlass: glass("#2c3133"), cabGlass: glass("#262c30"), screenGlass: glass("#2a3236"), displayGlass: glass("#24282b"),
    blue: c("#1f55b8", 0.4), blueShade: c("#2a63c4", 0.45), white: c("#f0f1ef", 0.4), red: c("#c9202c", 0.4), skirtG: c("#8f8c80", 0.7), skirtJoint: c("#6f6c62", 0.7), stepG: c("#4c463d", 0.7),
    roofG: c("#7b7f84", 0.6), roofJoint: c("#565a5f", 0.7), lidG: c("#9a9d9f", 0.6), roofBox: c("#5d6267", 0.6), frameBrown: c("#4a4742", 0.5), jointG: c("#121415", 0.6), rubberG: c("#1b1d1f", 0.6),
    letter: c("#f5f6f4", 0.4), ledText: c("#6d5a2c", 0.5), seam: c("#5b6064", 0.6), crease: c("#c3c6c6", 0.5), slot: c("#1c1f22", 0.7), louvreW: c("#dcd9cb", 0.5), ribShade: c("#a9a697", 0.6), frameW: c("#e8e8e4", 0.4), gutter: c("#1b469c", 0.45), doorLamp: c("#8c2a22", 0.4),
    rim: c("#aeb2b3", 0.5), bay: c("#0c0d0e", 0.9), bayPipe: c("#1d2022", 0.8), capGap: c("#101a33", 0.7), couplerG: c("#6d7072", 0.6), cover: c("#8a8d8e", 0.5), hose: c("#17191b", 0.8), plough: c("#484c50", 0.7), wiper: c("#101214", 0.6),
    lampBay: c("#5d6263", 0.4), lampRing: c("#d3d7d8", 0.25), lampHead: { color: "#e6eae6", roughness: 0.2, lamp: { role: "head" as const } }, lampRed: { color: "#b01c1c", roughness: 0.2, lamp: { role: "tail" as const } }, lampAmber: c("#c98a2c", 0.25),
    markRed: c("#c8202c", 0.4), markBlue: c("#1d2f5c", 0.4), endG: c("#26292c", 0.7), insulatorRed: c("#5c2a20", 0.5), pantographBar: c("#43474b", 0.6),
    under: c("#1f2225", 0.85), underLid: c("#2f3336", 0.8), bogieG: c("#443d35", 0.8), bogieLight: c("#645a4d", 0.7), rubberSpring: c("#17181a", 0.9), brakeDisc: c("#6f6a63", 0.6), tread: c("#5b5a58", 0.5),
  },
  bands: [[0, BODY.A, "skirtG"], [BODY.A, 9, "blue"]], doors: [[0, 9, "blue"]], roof: "roofG", skirt: "skirtG", leafShapes: wedges(true),
  lodSides: [[0, BODY.A, "skirtG"], [BODY.A, 9, "blue"]],
  lodSideFields: { end: [{ d: [JOIN, 4.4], bands: [[0, 9, "white"]] }] },
};
/** The second trailer's doors: the car turned round, its wedges rising the other way. */
const TURNED: ShinkansenLivery = { ...FERTAGUS, leafShapes: wedges(false) };

/** A car's fittings; the kit's X counts from the body's front end. */
const fittingsOf = (turned: boolean): NonNullable<ShinkansenSeries["fittings"]> => (m, _b, X, car) => {
  const d0 = car.end ? JOIN : GAP;
  carFittings(m, (d) => X(d - d0), car.end, NUMBER, turned && !car.end);
};

export const CP3500: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W: BODY.W, Y: BODY.Y, S: BODY.gutter, C: BODY.C, lean: 1, B: BODY.B, A: BODY.A, tiltSection: { wa: 1, wl: 1 }, reshape: cp3500Body,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CP3500_FACE,
  // the lower deck's strip and the motor car's window behind its second door; the upper deck's strip leans into the roof (cp3500Car.ts)
  windows: [LOWER_Y, END_WINDOW_Y], windowW: 1.65, pitch: 2.0, windowFrameMat: "frameBrown",
  // plug doors of two leaves, a narrow round-ended window in each
  door: [DOOR_Y[0], DOOR_Y[1], 1.88, 2.74], doorW: 1.3, doorGlassW: 0.27, doorGlassR: 0.13,
  layout: { end: layoutOf(END_DOORS, [[END_BAND], [END_WINDOW]], JOIN), middle: layoutOf(MID_DOORS, [[MID_BAND], []], GAP) },
  // the small running number under the gutter at the inner ends
  numberAt: [10.95, 3.1, 0.06],
  endBogies: [END_BOGIES[0] - JOIN, END_BOGIES[1] - JOIN], midBogies: [MID_BOGIES[0] - GAP, MID_BOGIES[1] - GAP],
  bogieCentres: END_BOGIES[1] - END_BOGIES[0], wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie,
  // a single-arm pantograph on each motor car, in the well over its end section; only the leading one raised
  endPantograph: true, trailingLowered: true, pantographAt: WELL.pantograph - JOIN,
  roofWells: { C: WELL.C, S: BODY.gutter, ramp: 1.2, end: END_LENGTH - GAP - WELL.from, front: 0, rear: 0, step: 0.5, endCarOnly: true },
  jointShroudProfile: [[-1.15, 1.02], [1.15, 1.02], [1.12, 3.42], [-1.12, 3.42]],
  fittings: fittingsOf(false),
  // the second trailer of a four-car unit is the first turned round
  middleCarAt: (n, k) => (k >= n / 2 ? { fittings: fittingsOf(true), liveries: { fertagus: TURNED } } : undefined),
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
