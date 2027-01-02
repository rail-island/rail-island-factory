// The CRH2A (CSR Sifang, 2007 - 2016; Kawasaki's Shinkansen E2-1000 built for China Railway) on the series
// kit (shinkansen.ts) with a nose of its own (cnCrh2aNose.ts) and its own skirts, windows, doors, roof and
// bogies (cnCrh2aCar.ts); the paint and the train here. Measured on the photographs in assets/cr-crh2a/
// (SOURCES.md); see docs/models/china-units.md, "The CRH2A's body". The CRH2E (cnCrh2e.ts) shares
// this drawing, the CRH2G (cnCrh2g.ts) its body, bogies and pantographs under a nose of its own.
// Published: end car 25.7 m, intermediate cars 25 m, 3.38 m wide (drawn 3.26 m in the gauge), 3.7 m high,
// bogie centres 17.5 m, 2.5 m wheelbase, 860 mm wheels.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawCrh2aNose, HEM, JOIN, NOSE_BOGIE, STRIPE } from "./cnCrh2aNose.ts";
import { BOGIE, carFittings, DOOR_Y, drawBogie, drawDoor, END_DOORS, END_WINDOWS, MID_BODY, MID_DOORS, MID_WINDOWS, pantographGear, WINDOW_Y } from "./cnCrh2aCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;
/** The skirt's foot. */
const FOOT = HEM[3]![0];

const drawNose = (m: MeshBuilder, X: (d: number) => number): void => drawCrh2aNose(m, X);

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
export const crh2aFace = (draw: typeof drawNose): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.0, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.7, y: [2.66, 3.4] },
  fittings: (m, n) => draw(m, (d) => n.s.e * (n.s.xTip - d)),
  // the distant model's nose: the cover, the slope, the blue under the canopy's glass
  lodBands: [[0, 2.5, "white"], [2.5, 2.66, "stripe"], [2.66, 3.4, "rim"], [3.4, 9, "white"]],
  lod: { profile: [[FOOT, 0.7], [0.75, 0.3], [1.1, 0], [1.6, 0.3], [2.5, 2.4], [2.66, 2.8], [3.4, 4.1], [C, JOIN]], corner: [[FOOT, 0.8], [1.6, 1.0], [2.66, 0.85], [C, 1.1]], cornerDepth: [[FOOT, 3], [1.1, 3.2], [1.6, 3.3], [2.5, 3.2], [2.66, 3], [3.4, 2.2], [C, 0.02]], rows: [FOOT, 0.75, 1.1, 1.6, 2.5, 2.66, 3.4, C] },
});

/** The CRH livery (CRH2A-2377, Motan 2019): white, the royal blue stripe under the windows running out in a point under the cab's window, the blue crescent under the canopy. */
export const CRH2A_LIVERY: ShinkansenLivery = {
  title: "CRH blue", number: "CRH2A-2377",
  palette: {
    white: c("#e9ebeb", 0.35), blue: c("#1d57bd", 0.3), stripe: c("#1b449c", 0.35), rim: c("#14171b", 0.3),
    glass: { color: "#28303a", metallic: 0.35, roughness: 0.1, glass: true }, screenGlass: { color: "#333e47", metallic: 0.35, roughness: 0.08, glass: true }, cabGlass: { color: "#2c363f", metallic: 0.35, roughness: 0.08, glass: true },
    lampStrip: c("#b9bfc3", 0.2), lampHead: { color: "#e9ece4", roughness: 0.15, lamp: { role: "head" } }, lampTail: { color: "#c5352c", roughness: 0.25, lamp: { role: "tail" } },
    joint: c("#1a1c1f", 0.5), seam: c("#7b8083", 0.5), slot: c("#1f2124", 0.6), louvre: c("#d3d2ca", 0.5), doorEdge: c("#d2d5d6", 0.4), display: c("#343c42", 0.3),
    roofLine: c("#8f9499", 0.6), wiperArm: c("#17191b", 0.5), lettering: c("#1b2032", 0.5), bellows: c("#a89f8b", 0.8),
    under: c("#25282b", 0.85), bogieFrame: c("#373531", 0.7), axleBox: c("#4d4a44", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#85827a", 0.5), brakeDisc: c("#4a4741", 0.6), tread: c("#373532", 0.5), insulator: c("#8a2a24", 0.45), busbar: c("#2a2c2e", 0.5),
  },
  bands: [[0, STRIPE[0], "white"], [STRIPE[0], STRIPE[1], "stripe"], [STRIPE[1], 9, "white"]],
  roof: "white", skirt: "white",
};

const doorsOf = (doors: typeof END_DOORS): Array<[number, number, number]> => doors.map((d): [number, number, number] => [d[0], d[1], d[2]]);

export const CRH2A_TRAIN: ShinkansenSeries = {
  endLength: 25.7, midLength: 25.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl },
  cabFace: crh2aFace(drawNose), nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0],
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 1.51, pitch: 1.95, windowCornerR: 0.1, door: [DOOR_Y[0], DOOR_Y[1], 2.44, 3.0], doorW: 0.84, doorGlassW: 0.4, doorGlassR: 0.11,
  layout: { end: { doors: doorsOf(END_DOORS), windows: [...END_WINDOWS] }, middle: { doors: doorsOf(MID_DOORS), windows: [...MID_WINDOWS] } },
  bogieCentres: 17.5, endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE + 17.5 - JOIN], midBogies: [3.5, MID_BODY - 3.5], wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, drawDoor, wholeSkirt: true,
  // the pale bellows close the whole section between the cars, just inside the sides
  jointShroudProfile: [[1.52, 0.9], [1.57, 1.45], [1.5, 3.0], [1.41, 3.28], [1.13, 3.49], [0.6, 3.61], [0, 3.64], [-0.6, 3.61], [-1.13, 3.49], [-1.41, 3.28], [-1.5, 3.0], [-1.57, 1.45], [-1.52, 0.9]],
  // single-arm pantographs near the rear end of the fourth and sixth cars counted from the other end, the
  // front one raised (CRH2A-2377, Motan), the knee toward the joint
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : [{ k: 2 }, { k: n === 8 ? 4 : n - 3, lowered: true }]), pantographAt: MID_BODY - 2.3, pantographSeat: C + 0.12, pantographFittings: (m, x, top) => pantographGear(m, x, top),
  numberAt: [7.8, 1.42, 0.09],
  liveries: { crh: CRH2A_LIVERY },
  fittings: (m, _b, X, car) => carFittings(m, X, car),
  weight: { end: 46, middle: 44 }, power: 1050, maxspeed: 250,
};

/** The distant model: its section goes down to the skirts' foot, over the bogies; the bellows a plain outline. */
export const crh2aDistant = (s: ShinkansenSeries): ShinkansenSeries => ({
  ...s, jointShroudProfile: [[1.45, 0.5], [1.5, 3.0], [0.9, 3.55], [-0.9, 3.55], [-1.5, 3.0], [-1.45, 0.5]],
  B: FOOT, A: HEM[1]![0], tiltSection: { wa: HEM[1]![1] / W, wl: HEM[3]![1] / W },
});
const DISTANT = crh2aDistant(CRH2A_TRAIN);
export const crh2aLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
