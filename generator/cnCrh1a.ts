// The CRH1A (Bombardier Sifang (Qingdao) Transportation, 2007; the Regina C2008 adapted for China), the
// set CRH1A-1003 (the former CRH1-003A): the original batches' steep blunt nose, not the CRH1A-A's Zefiro
// nose, the CRH1B's sixteen cars or the CRH1E's sleepers. Drawn on the series kit (shinkansen.ts) with a
// nose of its own (cnCrh1aNose.ts) and its own skirts, band, doors, roof and bogies (cnCrh1aCar.ts); the
// paint and the train here. Measured on the photographs in assets/cr-crh1a/ (SOURCES.md); see
// docs/models/china-units-3.md, "The CRH1A's body".
// Published: 213.5 m for eight cars (end cars 26.95 m, intermediate cars 26.6 m), 3.328 m wide (drawn
// 3.27 m in the gauge), 4.04 m high; Mc Tp M M T M Tp Mc, 5,300 kW, 200 km/h.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import type { SliceBody } from "./sliceBody.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawCrh1aNose, JOIN, SKIRT } from "./cnCrh1aNose.ts";
import { BOGIE, carFittings, DOOR_Y, drawBogie, END_DOORS, MID_BODY, MID_DOORS, NOTCH_Y, pantographGear, STRIPE_Y, WINDOW_Y } from "./cnCrh1aCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;
/** The skirt's foot. */
const FOOT = SKIRT[2]![0];
/** The pantograph's middle behind the intermediate car's body end. */
const PANTOGRAPH = 4.1;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 0.14, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.85, y: [2.4, 3.45] },
  fittings: (m, n) => drawCrh1aNose(m, (d) => n.s.e * (n.s.xTip - d)),
  // the distant model's nose: the upright cover and the slope on few rows, the dark mask over it
  lodBands: [[0, 1.5, "white"], [1.5, 9, "mask"]],
  lod: { profile: [[FOOT, 0.17], [0.7, 0.05], [1.5, 0.09], [2.25, 0.55], [3.45, 1.43], [3.8, 1.9], [C, JOIN]], corner: [[FOOT, 0.7], [2.0, 0.75], [C, 1.0]], cornerDepth: [[FOOT, 1.4], [1.5, 1.9], [2.25, 1.6], [3.45, 1.0], [3.8, 0.7], [C, 0.02]], rows: [FOOT, 0.7, 1.5, 2.25, 3.45, 3.8, C] },
};

/** The CRH livery as CRH1A-1003 ran it at Baiyunhu in 2026: stainless white, one black window band, the royal blue stripe under it, the black mask, the grey ribbed roof. */
const LIVERY: ShinkansenLivery = {
  title: "CRH blue stripe", number: "CRH1A-1003",
  palette: {
    white: c("#e6e8e7", 0.35), stripe: c("#1b4aa6", 0.35), skirtG: c("#d9dad7", 0.45), deck: c("#7b7a77", 0.65), rib: c("#6a6966", 0.65), coveSeam: c("#8d9294", 0.5), hatch: c("#d2d5d4", 0.5), hood: c("#85868a", 0.6), hoodSide: c("#c9c4b9", 0.55), plateG: c("#74757a", 0.6),
    mask: c("#1c1f28", 0.22), panel: c("#232733", 0.25), maskLine: c("#3a3e48", 0.35), band: c("#15181d", 0.3), display: c("#33302c", 0.35),
    glass: { color: "#262d36", metallic: 0.35, roughness: 0.1, glass: true }, screenGlass: { color: "#4b5a66", metallic: 0.35, roughness: 0.08, glass: true }, cabGlass: { color: "#38434d", metallic: 0.35, roughness: 0.08, glass: true },
    seal: c("#1b1e21", 0.5), joint: c("#2b2e31", 0.5), seam: c("#8a8f92", 0.5), slot: c("#1d1e20", 0.6), louvre: c("#57524b", 0.65), vent: c("#5a4c3f", 0.7), bolt: c("#e4e2da", 0.4),
    lampBowl: c("#59646f", 0.12), lampRim: c("#8b959d", 0.25), lampHead: { color: "#f3f1e4", roughness: 0.12, lamp: { role: "head" } }, lampTail: { color: "#c5281f", roughness: 0.2, lamp: { role: "tail" } },
    wiperArm: c("#121416", 0.5), mark: c("#f4f6f7", 0.5), lettering: c("#17191f", 0.5), bellows: c("#33353a", 0.85),
    pantograph: c("#8e3531", 0.5), redFloor: c("#8d4f43", 0.75), porcelain: c("#dcdcd6", 0.4), insulator: c("#8a3a2c", 0.5), busbar: c("#9b9c98", 0.4),
    under: c("#1f2123", 0.85), bogieFrame: c("#3a3733", 0.7), axleBox: c("#484339", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#8b8579", 0.45), brakeDisc: c("#554a40", 0.6), tread: c("#3d3a36", 0.5),
  },
  bands: [[0, STRIPE_Y[0], "white"], [STRIPE_Y[0], STRIPE_Y[1], "stripe"], [STRIPE_Y[1], WINDOW_Y[0], "white"], [WINDOW_Y[0], WINDOW_Y[1], "band"], [WINDOW_Y[1], 9, "white"]],
  roof: "white", skirt: "skirtG",
  // the door's glass steps up over the band, by its leading half
  leafShapes: [true, false].map((inner) => ({ mat: "glass", inner, pts: [[0.28, WINDOW_Y[1] - 0.012], [0.9, WINDOW_Y[1] - 0.012], [0.9, NOTCH_Y], [0.28, NOTCH_Y]] })),
};

type Car = { end: boolean; length: number; trucks: readonly number[] };
const turned = (doors: typeof MID_DOORS): Array<[number, number, number]> => doors.map(([a, b, w]): [number, number, number] => [MID_BODY - b, MID_BODY - a, -w]);
const plain = (doors: typeof MID_DOORS): Array<[number, number, number]> => doors.map(([a, b, w]): [number, number, number] => [a, b, w]);
/** An intermediate car's fittings seen from its other end: the doors of every second car stand nearer its rear end (the photographed trains, both sides). */
const fromRear = (gear: boolean) => (m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: Car): void => carFittings(m, (d) => X(car.length - d), { ...car, trucks: car.trucks.map((d) => car.length - d) }, gear);
/** The Tp cars, next to the end cars, carry the pantographs. */
const isTp = (n: number, k: number): boolean => k === 1 || k === n - 2;

export const CRH1A: ShinkansenSeries = {
  endLength: 26.95, midLength: 26.6, cars: [4, 8], W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower, foldLower: true },
  cabFace: FACE, nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0],
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 1.85, pitch: 1.97, door: [DOOR_Y[0], DOOR_Y[1], WINDOW_Y[0] + 0.012, WINDOW_Y[1] - 0.012], doorW: 1.26, noDoorStep: true,
  layout: { end: { doors: plain(END_DOORS), windows: [] }, middle: { doors: plain(MID_DOORS), windows: [] } },
  // 19.0 m bogie centres on every car
  bogieCentres: 19.0, endBogies: [4.2 - JOIN, 23.2 - JOIN], midBogies: [3.55, MID_BODY - 3.55], wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  // black bellows close the whole section, a little inside the sides
  jointShroudProfile: [[1.4, 0.88], [1.59, 1.98], [1.465, 3.47], [1.34, 3.74], [1.08, 3.88], [0.7, 3.965], [0, 3.99], [-0.7, 3.965], [-1.08, 3.88], [-1.34, 3.74], [-1.465, 3.47], [-1.59, 1.98], [-1.4, 0.88]],
  // a pantograph at the outer end of each Tp car: the leading one raised, the rear one folded
  endPantograph: false, trailingLowered: false, pantographsBesideEnds: true, pantographAt: PANTOGRAPH, pantographSeat: C + 0.02,
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : [{ k: 1 }, { k: n - 2, lowered: true }]),
  pantographFittings: (m, x, top) => pantographGear(m, x, top, 1),
  middleCarAt: (n, k) => ({
    ...(k % 2 === 0 ? { layout: { end: { doors: plain(END_DOORS), windows: [] }, middle: { doors: turned(MID_DOORS), windows: [] } }, fittings: fromRear(isTp(n, k)) } : { fittings: (m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: Car): void => carFittings(m, X, car, isTp(n, k)) }),
    ...(k === n - 2 && k !== 1 ? { pantographAt: MID_BODY - PANTOGRAPH, pantographFittings: (m: MeshBuilder, x: number, top: number): void => pantographGear(m, x, top, -1) } : {}),
  }),
  numberAt: [-11.21, 1.47, 0.1],
  liveries: { crh: LIVERY },
  fittings: (m, _b, X, car) => carFittings(m, X, car, !car.end),
  // 420 t for eight cars; 5,300 kW from five motor cars, given as each car's share
  weight: { end: 54, middle: 52 }, power: 662.5, maxspeed: 200,
};

/** The distant model: its section goes down to the skirts' foot, over the bogies; the bellows a plain outline; the window band the livery's. */
const DISTANT: ShinkansenSeries = {
  ...CRH1A, jointShroudProfile: [[1.25, 0.5], [1.48, 2.0], [1.4, 3.4], [0.85, 3.88], [-0.85, 3.88], [-1.4, 3.4], [-1.48, 2.0], [-1.25, 0.5]],
  B: FOOT, A: SKIRT[0]![0], tiltSection: { wa: BODY.wa, wl: SKIRT[2]![1] / W, roofPower: BODY.roofPower },
};
export const crh1aLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
