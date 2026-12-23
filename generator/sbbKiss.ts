// SBB's Stadler KISS (RABe 511, the Zurich S-Bahn's and the regional expresses' double-deck unit, 2012
// on), drawn on the series kit (shinkansen.ts) from Stadler's KISS base (seriesHelpers.ts `kiss()`) with
// a nose, cars and bogies of its own (sbbKissNose.ts, sbbKissCar.ts). Two motor end cars and two or
// four trailers, 25.0 m each over the couplers: 150.0 m as six cars, 100.0 m as four. Unit 511 044 in
// the S-Bahn's navy, matched to assets/sbb-kiss/ (SOURCES.md) - not the later RABe 512's face.
// Used by chUnits.ts. See docs/models/switzerland-trains.md, "KISS".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, kiss, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawKissNose, JOIN, NAVY, NUMBER, SLATE } from "./sbbKissNose.ts";
import { BLANK_WINDOWS, BOGIE, carFittings, DOOR_Y, drawBogie, END_BOGIES, END_DOORS, END_WINDOWS, LEAF_GLASS, LENGTH, LOWER_Y, MID_BOGIES, MID_DOORS, MID_WINDOWS, MID_Y, UPPER_Y, WELL, type KissCar } from "./sbbKissCar.ts";

/** The coupling gap ahead of a middle car's body. */
const GAP = 0.25;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 4.4, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [BODY.C, JOIN]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.82, y: [2.25, 3.4] },
  fittings: (m, n) => drawKissNose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, NAVY, "navy"], [NAVY, 3.55, "red"], [3.55, 9, "slate"]],
  lod: { profile: [[BODY.B, 0.4], [NAVY, 0.37], [3.55, 0.85], [BODY.C, 2.7]], corner: [[BODY.B, 0.7], [NAVY, 0.7], [BODY.C, 0.3]], cornerDepth: [[BODY.B, 0.8], [3.3, 0.8], [BODY.C, 0.1]], rows: [BODY.B, NAVY, 3.55, BODY.C] },
};

/** Window and door spans d behind the body's front end; every door two leaves sliding apart. */
const row = (w: readonly Pt[], d0: number): Array<[number, number]> => w.map(([a, b]): [number, number] => [a - d0, b - d0]);
const layoutOf = (doors: readonly Pt[], windows: ReadonlyArray<readonly Pt[]>, d0: number): SeriesLayout => ({
  doors: doors.flatMap(([a, b]): Array<[number, number, number]> => { const mid = (a + b) / 2; return [[a - d0, mid - d0, -1], [mid - d0, b - d0, 1]]; }),
  windows: row(windows[0]!, d0), rows: windows.map((w) => row(w, d0)),
});

const glass = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.12, glass: true });
/** The S-Bahn's paint: white over navy with a navy stripe, red doors and red face, slate roof sides and dome, a dark crown. */
const SBAHN: ShinkansenLivery = {
  title: "SBB Regio", number: NUMBER,
  palette: {
    glass: glass("#39444d"), cabGlass: glass("#2d3840"), screenGlass: glass("#4b6170"), lampGlass: glass("#262c31"),
    white: c("#ecebe7"), navy: c("#1f3070"), red: c("#d9202a"), slate: c("#4c5a66", 0.4), crown: c("#424147", 0.65), roofLid: c("#3a393f", 0.7), yellow: c("#f0c21c"),
    frameBlack: c("#14171b", 0.35), lampPod: c("#15181b", 0.3), lampRing: c("#7d858a", 0.35), lampHead: { color: "#fbf6e2", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#a08583", roughness: 0.25, lamp: { role: "tail" } },
    displayG: c("#23251d", 0.35), displayLit: c("#ff9a2e", 0.4), mesh: c("#2f383f", 0.75), mark: c("#f6f5f1"), ink: c("#1c1e21", 0.5),
    seam: c("#3a4046", 0.6), seamRed: c("#a3161f", 0.5), jointG: c("#b4b7b7", 0.55), slot: c("#191c1f", 0.75), screenG: c("#2b3238", 0.4), louvreG: c("#6b7984", 0.5), louvreP: c("#cbc6bb", 0.6),
    rail: c("#d5d8d9", 0.35), wiper: c("#121417", 0.6), plug: c("#3fa457", 0.5), crash: c("#3d484f", 0.55), crashRib: c("#4b575f", 0.5),
    bay: c("#101215", 0.9), couplerG: c("#454a4e", 0.6), cover: c("#7f8486", 0.5), hose: c("#1b1d20", 0.8), plough: c("#363b41", 0.65),
    endBlack: c("#1b1e22", 0.8), gangway: c("#9aa1a5", 0.55),
    under: c("#1f2225", 0.85), underLid: c("#2d3135", 0.8), bogieFrame: c("#363a3e", 0.75), bracket: c("#4c5257", 0.65), boxLid: c("#5a5f62", 0.6), rubberSpring: c("#17181a", 0.9), brakeDisc: c("#6f6a63", 0.6), tread: c("#5b5a58", 0.5), damperRed: c("#c23a33", 0.5), damperG: c("#666e74", 0.45), motor: c("#2f3337", 0.7),
  },
  bands: [[0, NAVY, "navy"], [NAVY, SLATE, "white"], [SLATE, 9, "slate"]],
  // the white label low on every leaf
  doors: [[0, 0.95, "red"], [0.95, 1.18, "white"], [1.18, 9, "red"]],
  roof: "crown", skirt: "navy",
};

/** A car's fittings by its kind; the kit's X counts from the body's front end. */
const fittingsOf = (middle: KissCar): NonNullable<ShinkansenSeries["fittings"]> => (m, _b, X, car) => {
  const d0 = car.end ? JOIN : GAP;
  carFittings(m, (d) => X(d - d0), car.end ? "end" : middle, LENGTH, car.trucks.map((t) => t + d0));
};
const END: SeriesLayout = layoutOf(END_DOORS, END_WINDOWS, JOIN);
const FIRST: Partial<ShinkansenSeries> = { fittings: fittingsOf("first") };
const BLANK: Partial<ShinkansenSeries> = { fittings: fittingsOf("blank"), layout: { end: END, middle: layoutOf(MID_DOORS, BLANK_WINDOWS, GAP) } };

/**
 * The RABe 511: the KISS base at 25.0 m a car, 2.8 m wide and 4.6 m high with 920 mm wheels; one
 * single-arm pantograph on each end car, in the lowered roof over its inner end. 1,000 kW a car for the
 * game, 160 km/h. In a train the second car is first class (its yellow line) and the third has a blank
 * panel in its lower deck, as in the photographs of three units.
 */
export const SBB_KISS: ShinkansenSeries = {
  ...kiss({ liveries: { sbbRegio: SBAHN }, weight: { end: 62, middle: 50 }, power: 1000, maxspeed: 160 }),
  endLength: LENGTH, midLength: LENGTH,
  W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, B: BODY.B, A: BODY.A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // lower deck, upper deck, between the decks over the bogies: rounded panes in black rubber
  windows: [LOWER_Y, UPPER_Y, MID_Y], windowFrameMat: "frameBlack", windowCornerR: 0.12,
  door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS.y[0], LEAF_GLASS.y[1]], doorW: 1.63, doorGlassW: LEAF_GLASS.w, doorGlassR: 0.1,
  layout: { end: END, middle: layoutOf(MID_DOORS, MID_WINDOWS, GAP) },
  numberAt: [8.3, 1.75, 0.09],
  endBogies: [END_BOGIES[0] - JOIN, END_BOGIES[1] - JOIN], midBogies: [MID_BOGIES[0] - GAP, MID_BOGIES[1] - GAP], wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie,
  roofWells: { C: WELL.C, S: BODY.S, ramp: WELL.ramp, end: WELL.end, front: WELL.middle, rear: WELL.middle, step: 2.5 },
  jointShroudProfile: [[-1.2, 0.95], [1.2, 0.95], [1.12, 3.85], [-1.12, 3.85]],
  endPantograph: true, pantographAt: LENGTH - 1.95 - JOIN,
  fittings: fittingsOf("plain"),
  middleCarAt: (n, k) => (n >= 4 && k === 1 ? FIRST : n >= 4 && k === 2 ? BLANK : undefined),
};

const P = seriesParams(SBB_KISS);

export function sbbKiss(v?: ParamValues): MeshBuilder { return buildSeries(SBB_KISS, P, v); }
export function sbbKissLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(SBB_KISS, P, v); }
