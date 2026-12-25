// The RER MI 09 (Alstom / Bombardier, 2011 - 2017, RATP 3601 - 3740; the X'Trapolis Duplex derived
// from the MI 2N Alteo), drawn on the series kit (shinkansen.ts) with its own nose.
// Five double-deck cars, R + M + M + M + R (112.0 m over the couplers: the end cars 24.5 m, the three
// motor cars 21.0 m; 2.90 m wide, 4.32 m high; bogie centres 16.7 m, bogie wheelbase 2.45 m; fr.wikipedia
// "MI 09" and "MI 2N"). Every car has three 2 m doors a side at the platform's level over the bogies and
// in the middle, a double-deck section between them with two big windows on each deck, and a short end
// section at its inner ends (the end car's cab at its front). The STIF scheme: white, the "vif-argent"
// grey band between the decks (behind the door leaves too), the jade stripe down each door's middle (a
// stripe on each leaf's meeting edge, carried up over the door to the roof), the dark grey roof, lowered
// over the inner ends. A single-arm pantograph over the inner door of each end car, the leading one raised.
//
// The cab is frMi09Nose.ts, what the kit does not draw on the cars frMi09Car.ts. Measured with cameras
// fitted jointly to 1622, 1640, 1739 and 1858; the middle car's ends on 1626, the roof on the St-Maur and
// pantograph photographs (assets/ratp-mi09/SOURCES.md). See docs/models/france-trains.md.
//
// Heights over the rail; on the end car `t` behind the cab's tip, on the body d behind the body's front
// end (the cab's joint on the end car, the coupling gap on a middle car).

import type { MaterialSpec } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { SliceBody } from "./sliceBody.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { ARC, BODY, CREASE, drawMi09Nose, JOIN, REACH } from "./frMi09Nose.ts";
import { CAB_DOOR, DOOR, DOOR_W, END, LOWER, mi09Fittings, SMALL, STRIPE, UPPER, WA, WELL, type CarLayout } from "./frMi09Car.ts";
import { motorBogieOf } from "./frRegiolisCar.ts";

/** t behind the tip to d on the end car's body. */
const T = (t: number) => t - JOIN;
/** The car lengths over the couplers and the coupling gap. */
const END_LENGTH = 24.5;
const MID_LENGTH = 21.0;
const GAP = 0.25;
const NUMBER = "1622";
/** The white side's foot, the grey band between the decks. */
const SIDE_FOOT = 0.8;
const GREY: Pt = [1.79, 3.03];

/** The kit's cab face left open: frMi09Nose.ts draws the cab as its fitting. The distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 6.5, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[SIDE_FOOT, JOIN], [3.25, JOIN]], corner: [[SIDE_FOOT, 0.5], [3.25, 0.5]], rows: [SIDE_FOOT, 3.25],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.93, y: [2.43, 3.6] },
  fittings: (m, n) => drawMi09Nose(m, (d) => n.s.e * (n.s.xTip - d), NUMBER),
  lodBands: [[0, 1.2, "skirtG"], [1.2, 3.95, "mask"], [3.95, 9, "body"]],
  lod: { profile: [[0.42, 0.3], [1.25, 0.2], [1.6, 0], [CREASE, 0.1], [4.0, 0.85], [BODY.C, JOIN]], corner: [[0.42, 0.45], [CREASE, 0.4], [4.0, 0.35], [BODY.C, 0.1]], rows: [0.42, 1.25, CREASE, 4.0, BODY.C] },
};

// ---------------------------------------------------------------------------
// the cars' layout

const MID_BODY = MID_LENGTH - 2 * GAP;
const mirrored = (spans: ReadonlyArray<[number, number]>): Array<[number, number]> => spans.map((_, i): [number, number] => { const p = spans[spans.length - 1 - i]!; return [MID_BODY - p[1], MID_BODY - p[0]]; });
const HALF: Array<[number, number]> = [[4.77, 6.6], [6.85, 8.68]];
const MIDDLE: CarLayout = { doors: [3.05, MID_BODY / 2, MID_BODY - 3.05], windows: [...HALF, ...mirrored(HALF)], small: [[0.6, 1.35], [MID_BODY - 1.35, MID_BODY - 0.6]] };
/** The kit's layout: the leaves in pairs sliding apart, the windows on both decks, the small ones. */
function layoutOf(l: CarLayout, at: number): SeriesLayout {
  const moved = (q: ReadonlyArray<[number, number]>): Array<[number, number]> => q.map((p): [number, number] => [p[0] - at, p[1] - at]);
  const doors = l.doors.flatMap((d): Array<[number, number, number]> => [[d - at - DOOR_W / 2, d - at, -1], [d - at, d - at + DOOR_W / 2, 1]]);
  return { doors, windows: moved(l.windows), rows: [moved(l.windows), moved(l.windows), moved(l.small)] };
}

// ---------------------------------------------------------------------------
// the livery

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** The jade carried up from each door's head to the roof, a lowered one's shoulder over the inner doors. */
const overDoors = (centres: readonly number[], wells: readonly boolean[]) => centres.map((d, i) => { const y0 = DOOR[1] + 0.06, y1 = (wells[i] ? WELL.S : BODY.S) - 0.006, pts: Pt[] = [[d - STRIPE / 2, y0], [d + STRIPE / 2, y0], [d + STRIPE / 2, y1], [d - STRIPE / 2, y1]]; return { mat: "jade", pts }; });

const RATP: ShinkansenLivery = {
  title: "RATP", number: NUMBER,
  palette: {
    body: c("#e9ebea", 0.35), grey: c("#97999a", 0.35), jade: c("#00a08a", 0.38), white: c("#f1f2f1", 0.45),
    mask: c("#63686c", 0.4), bonnet: c("#6a6f73", 0.38), flank: c("#63686c", 0.4), ledge: c("#33373b", 0.6), seal: c("#17191b", 0.55), seam: c("#5a5e61", 0.6), recess: c("#1b1d1f", 0.85), bore: c("#33373a", 0.6), displayLit: c("#e8921f", 0.5),
    screenGlass: pane("#2a333b"), cabGlass: pane("#20262c"), blindCase: c("#39424a", 0.45),
    lampHead: { color: "#f7f4e8", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#a8262a", roughness: 0.25, lamp: { role: "tail" } },
    lettering: c("#26292b", 0.5), print: c("#33373a", 0.6), silver: c("#c9cdd1", 0.3), frameG: c("#b4b6b4", 0.45), plateBlue: c("#2a5fb4", 0.5), signalPale: c("#d9dcd2", 0.35), signalYellow: c("#d9c62f", 0.4),
    skirtG: c("#33373b", 0.65), buffer: c("#24272a", 0.7), bufferRib: c("#3b3f43", 0.65), rubber: c("#1c1d1f", 0.85), coupler: c("#34383b", 0.6), couplerHead: c("#4a4e50", 0.55), hose: c("#141517", 0.8),
    roofG: c("#54595d", 0.6), parapet: c("#6a7276", 0.55), roofE: c("#4a4d4f", 0.65), louvre: c("#1d1f21", 0.8), insulator: c("#3c3a39", 0.5), cableG: c("#2d2f31", 0.6), pantograph: c("#3c4043", 0.5), stepG: c("#8b8f90", 0.6),
    under: c("#26282b", 0.85), caseDark: c("#2d3033", 0.75), caseGrey: c("#45494c", 0.7), damper: c("#777a78", 0.5), roofPipe: c("#6a6d6f", 0.5),
    bogieFrame: c("#383633", 0.75), bogieLight: c("#4b4843", 0.7), rubberSpring: c("#1a1b1d", 0.9), spring: c("#6b6862", 0.6), tread: c("#4a4745", 0.6), wheelPlate: c("#4b4a47", 0.65), wheel: c("#3e3d3b", 0.65),
  },
  bands: [[0, SIDE_FOOT, "skirtG"], [SIDE_FOOT, GREY[0], "body"], [GREY[0], GREY[1], "grey"], [GREY[1], BODY.S - 0.005, "body"], [BODY.S - 0.005, 9, "roofG"]],
  roof: "roofG", skirt: "skirtG",
  // the jade down the doors' meeting edges, half of it on each leaf, the leaf's glass over it
  leafEdgeStripe: { w: STRIPE / 2 - 0.02, mat: "jade", glassShift: 0.04 },
  // the grey starts at the cab door's rear edge
  endSweeps: [{ mat: "body", front: [[GREY[0], -9], [GREY[1], -9]], back: [[GREY[0], CAB_DOOR[1] + 0.08], [GREY[1], CAB_DOOR[1] + 0.08]] }],
  sideFields: { end: overDoors(END.doors.map(T), [false, false, true]), middle: overDoors(MIDDLE.doors, [true, false, true]) },
};

/** The body without its skirt ahead of the front bogie and behind the rear one. */
function openEnds(b: SliceBody, end: boolean): SliceBody {
  const front = end ? T(4.47) : 1.9, rear = end ? T(21.17) : MID_BODY - 1.9;
  return { ...b, B: (d) => (d < front || d > rear ? b.A(d) - 0.03 : b.B(d)) };
}

export const MI09: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, B: 0.42, A: SIDE_FOOT, arc: ARC, bodyStep: 2.4, tiltSection: { wa: WA, wl: 0.95 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE, ownCabCoupler: true,
  windows: [LOWER, UPPER, SMALL], windowW: 1.9, pitch: 2.0, windowCornerR: 0.1, windowFrameMat: "frameG",
  door: DOOR, doorW: DOOR_W, doorGlassW: 0.88, doorGlassR: 0.1, noDoorStep: true,
  layout: { end: layoutOf(END, JOIN), middle: layoutOf(MIDDLE, 0) },
  // Bo'Bo' motor cars, the trailers' bogies under the end doors; 840 mm wheels, 2.45 m wheelbase
  bogieCentres: 16.7, wheelR: 0.42, wheelbase: 2.45, endBogies: [T(4.47), T(21.17)], midBogies: [1.9, MID_BODY - 1.9],
  drawBogie: (m, xc) => motorBogieOf(m, xc, 2.45),
  // the pantographs on the end cars in the well over their inner door, the leading one raised
  pantograph: "single", endPantograph: true, trailingLowered: true, pantographAt: T(21.0), pantographSeat: WELL.C,
  roofWells: { C: WELL.C, S: WELL.S, ramp: WELL.ramp, end: WELL.end, front: WELL.middle, rear: WELL.middle, step: 2 },
  // the skirt hangs between the bogies only: over and beyond them the side ends at its foot
  reshape: openEnds,
  fittings: (m, b, X, car) => mi09Fittings(m, b, X, car.end ? END : MIDDLE, car.end, car.length, car.trucks),
  // the cars' own numbers low on their inner end sections
  numberAt: [9.35, 1.36, 0.07], endNumberAt: [9.9, 1.36, 0.07],
  cars: [5],
  liveries: { ratp: RATP },
  // 288 t and 3,900 kW the five-car unit: about 51 t a trailer, 62 t a motor car; the power shared over the cars
  weight: { end: 51, middle: 62 }, power: 780, maxspeed: 120,
};
