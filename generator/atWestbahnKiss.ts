// The WESTbahn's Stadler KISS (class 4010, Vienna - Salzburg), drawn on the series kit (shinkansen.ts)
// from Stadler's KISS base (seriesHelpers.ts `kiss()`) with a nose, cars and bogies of its own
// (atWestbahnKissNose.ts, atWestbahnKissCar.ts, their paint cut by atWestbahnKissPaint.ts). A
// double-deck EMU for 200 km/h: two motor end cars on Bo'Bo' and trailer middle cars on 2'2', 150.0 m
// over the couplers as six cars, 100.36 m as four. It is the KISS 2 of 2017 (set 4010 008, the
// four-car 4110 009 to 017): the small rectangular windscreen in the dark dome, the light blue apron,
// the lime and blue sweeps and the orange door frames - not the first series of 2011 as delivered, in
// white with thin blue lines. Matched to assets/westbahn-kiss/ (SOURCES.md). See docs/models/austria-units.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, kiss, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawKissNose, JOIN } from "./atWestbahnKissNose.ts";
import { BOGIE, carFittings, DOOR_Y, drawBogie, END_BOGIES, END_DOORS, END_WINDOWS, LOWER_Y, MID_DOORS, MID_WINDOWS, MID_Y, UPPER_Y, WELL, type KissCar } from "./atWestbahnKissCar.ts";

/** The coupling gap ahead of a middle car's body. */
const GAP = 0.25;
/** The running number of the photographed six-car set (photo-westbahn-4010-008-melk.jpg). */
const NUMBER = "4010 008";

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 4.4, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [BODY.C, JOIN]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.62, y: [2.2, 3.25] },
  fittings: (m, n) => drawKissNose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, 1.5, "blue"], [1.5, 1.95, "white"], [1.95, 9, "dome"]],
  lod: { profile: [[BODY.B, 0.8], [1.5, 0.78], [1.95, 0.79], [3.3, 1.25], [BODY.C, 3.1]], corner: [[BODY.B, 0.7], [1.95, 0.7], [BODY.C, 0.3]], cornerDepth: [[BODY.B, 0.8], [3.3, 0.8], [BODY.C, 0.1]], rows: [BODY.B, 1.5, 1.95, 3.3, BODY.C] },
};

/** The glass spans grown to their frames, d behind the body's front end. */
const row = (w: readonly Pt[], d0: number): Array<[number, number]> => w.map(([a, b]): [number, number] => [a - d0 - 0.04, b - d0 + 0.04]);
const layoutOf = (doors: readonly Pt[], windows: ReadonlyArray<readonly Pt[]>, d0: number): SeriesLayout => ({
  doors: doors.map(([a, b], i): [number, number, number] => [a - d0, b - d0, i ? -1 : 1]),
  windows: row(windows[0]!, d0), rows: windows.map((w) => row(w, d0)),
});

const glass = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.12, glass: true });
/** The WESTbahn paint: white, light and darker blue, lime, orange door frames, a dark dome and a warm grey roof. */
const WESTBAHN: ShinkansenLivery = {
  title: "WESTbahn", number: NUMBER,
  palette: {
    glass: glass("#39444b"), cabGlass: glass("#2b353b"), screenGlass: glass("#6b8488"), lampGlass: glass("#4b5154"),
    white: c("#e9e8e4"), blue: c("#7fbfde"), swoosh: c("#3d9ad8"), green: c("#b2cb1d"), orange: c("#dd6e2e"),
    dome: c("#3d4246", 0.45), mask: c("#262b2f", 0.35), frameBlack: c("#14171a", 0.5), wedge: c("#1c2023", 0.3), flash: c("#33383c", 0.35), bandG: c("#24292d", 0.35),
    roofG: c("#c6c3bd", 0.6), roofLid: c("#b4b1ab", 0.65), seam: c("#4a5054", 0.6), slot: c("#1a1d20", 0.7), rail: c("#dfe2e3", 0.35),
    louvreG: c("#a9b0b4", 0.45), screenG: c("#767d85", 0.5), displayG: c("#d5d8d8", 0.4), notice: c("#d9512b", 0.5),
    podG: c("#d5d8d5", 0.35), lampRing: c("#8b9294", 0.35), lampRound: c("#dfe3e2", 0.2), lampHead: { color: "#fbf6e2", roughness: 0.2, lamp: { role: "head" } },
    markBlue: c("#1c7fc4"), ink: c("#33383d", 0.5), wiper: c("#101214", 0.6), crash: c("#2a2f35", 0.6), crashRib: c("#3a4048", 0.55),
    bay: c("#0f1113", 0.9), hoodG: c("#b9b6ab", 0.5), hoodDark: c("#4b4d4c", 0.6), couplerG: c("#3c4042", 0.6), cover: c("#8d9091", 0.5), hose: c("#17191b", 0.8), plough: c("#25292d", 0.7),
    under: c("#1f2225", 0.85), underLid: c("#2b2f33", 0.8), bogieFrame: c("#363b41", 0.75), bracket: c("#4a5057", 0.65), boxLid: c("#565c62", 0.6), rubberSpring: c("#17181a", 0.9), brakeDisc: c("#6f6a63", 0.6), tread: c("#5b5a58", 0.5), damperRed: c("#c23a33", 0.5),
  },
  bands: [[0, 1.49, "blue"], [1.49, 2.0, "green"], [2.0, 9, "white"]],
  endBands: [[0, 9, "blue"]],
  endCarDoors: [[0, 9, "blue"]], endCarDoorsEach: [undefined, [[0, 2.0, "green"], [2.0, 9, "white"]]],
  roof: "roofG", skirt: "blue",
  // the distant end car: blue to its middle, white and lime between the blue skirt and upper deck behind
  lodSideFields: { end: [{ d: [13.0, 25.4], bands: [[0, 1.49, "blue"], [1.49, 2.0, "green"], [2.0, 3.03, "white"], [3.03, 9, "blue"]] }] },
};

/** A car's fittings by its kind; the kit's X counts from the body's front end. */
const fittingsOf = (middle: KissCar): NonNullable<ShinkansenSeries["fittings"]> => (m, _b, X, car) => {
  const d0 = car.end ? JOIN : GAP;
  carFittings(m, (d) => X(d - d0), car.end ? "end" : middle, car.end ? 25.36 : 24.82, car.trucks.map((t) => t + d0));
};
const MIDDLE: ReadonlyArray<Partial<ShinkansenSeries>> = [{ fittings: fittingsOf("plain") }, { fittings: fittingsOf("striped") }, { fittings: fittingsOf("mirrored") }];

/**
 * The WESTbahn KISS (class 4010): the KISS base with the WESTbahn's car lengths - end cars 25.36 m,
 * middle cars 24.82 m, which give the published 150.0 m for six cars and 100.36 m for four - its 2.8 m
 * width and 4.595 m height, 920 mm wheels; one single-arm pantograph on each end car, in the lowered
 * roof over its inner end. 296 t as six cars (end cars 62 t, middle cars 43 t), 6,000 kW (1,000 kW a
 * car for the game, as the SBB KISS), 200 km/h.
 */
export const WESTBAHN_KISS: ShinkansenSeries = {
  ...kiss({ liveries: { westbahn: WESTBAHN }, weight: { end: 62, middle: 43 }, power: 1000, maxspeed: 200, cars: [4, 6] }),
  endLength: 25.36, midLength: 24.82,
  W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, B: BODY.B, A: BODY.A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // lower deck, upper deck, between the decks over the bogies: rounded panes in black rubber
  windows: [[LOWER_Y[0] - 0.02, LOWER_Y[1] + 0.02], [UPPER_Y[0] - 0.02, UPPER_Y[1] + 0.02], [MID_Y[0], MID_Y[1]]], windowFrameMat: "frameBlack", windowCornerR: 0.12,
  door: [DOOR_Y[0], DOOR_Y[1], 1.52, 2.4], doorW: 1.57, doorGlassW: 0.4, doorGlassR: 0.1,
  layout: { end: layoutOf(END_DOORS, END_WINDOWS, JOIN), middle: layoutOf(MID_DOORS, MID_WINDOWS, GAP) },
  numberAt: [8.1, 1.86, 0.1],
  endBogies: [END_BOGIES[0] - JOIN, END_BOGIES[1] - JOIN], centredBogies: true, bogieCentres: 18.7, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie,
  roofWells: { C: WELL.C, S: BODY.S, ramp: WELL.ramp, end: WELL.end, front: WELL.middle, rear: WELL.middle, step: 0.7 },
  jointShroudProfile: [[-1.2, 0.95], [1.2, 0.95], [1.12, 3.85], [-1.12, 3.85]],
  endPantograph: true, pantographAt: 25.36 - 1.88 - JOIN,
  // a six-car set's third and fourth cars carry the stripes, leaning toward each other; the rest are plain
  fittings: fittingsOf("striped"),
  middleCarAt: (n, k) => (n >= 5 && k === 2 ? MIDDLE[1] : n >= 6 && k === 3 ? MIDDLE[2] : MIDDLE[0]),
};

const P = seriesParams(WESTBAHN_KISS);

export function westbahnKiss(v?: ParamValues): MeshBuilder { return buildSeries(WESTBAHN_KISS, P, v); }
export function westbahnKissLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(WESTBAHN_KISS, P, v); }

export const WESTBAHN_KISS_DESIGN = seriesDesign("proc-vehicle-westbahn-kiss", "WESTbahn KISS", WESTBAHN_KISS, P, westbahnKiss, westbahnKissLod, "westbahn-kiss", "uic");
