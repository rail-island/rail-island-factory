// The CRH2G (CSR Sifang, 2015 - ): the CRH2 for cold and sand - a prototype, CRH2G-0001, and the sets of 2016
// on for Lanzhou, Xi'an and Nanning - with the CRH2A's body under a low, long nose of its own (cnCrh2gHull.ts,
// cnCrh2gNose.ts), deep closed skirts and covered roof units (cnCrh2gCar.ts); the paint and the train here. The
// set is CRH2G-2422. See docs/models/china-units-3.md, "The CRH2G's body".
// Published: 201.4 m over eight cars (25.7 m end cars, 25.0 m intermediate cars), 3.38 m wide (drawn 3.26 m in
// the gauge), 3.7 m high, 2.5 m wheelbase, 860 mm wheels; 6M2T, 7,200 kW, 250 km/h.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c } from "./seriesHelpers.ts";
import { drawBogie } from "./cnCrh2aCar.ts";
import { CRH2A_LIVERY, CRH2A_TRAIN, crh2aDistant, crh2aFace } from "./cnCrh2aTrain.ts";
import { BODY, FOOT_SHARE, FOOT_Y, GREY_FOLD, HEM, JOIN, NOSE_BOGIE } from "./cnCrh2gHull.ts";
import { BAND, drawCrh2gNose, GREY_TOP, NUMBER, STRIPE } from "./cnCrh2gNose.ts";
import { carFittings, DOOR_Y, drawDoor, END_DOORS, END_WINDOWS, gearFront, MID_BODY, MID_DOORS, MID_WINDOWS, WINDOW_Y } from "./cnCrh2gCar.ts";

/** The CRH livery of the CRH2G (CRH2G-2422, Nanning and Baise): white, the dark window band, the blue stripe under it, the grey lower body and the grey mask on the nose. */
const LIVERY: ShinkansenLivery = {
  title: "CRH blue", number: NUMBER,
  palette: {
    ...CRH2A_LIVERY.palette,
    white: c("#e8eae9", 0.35), blue: c("#1c3f94", 0.35), band: c("#2b2d30", 0.3), grey: c("#77787a", 0.5), greyEdge: c("#616365", 0.5), mask: c("#55585c", 0.3), frame: c("#26292c", 0.35),
    screenGlass: { color: "#56646e", metallic: 0.35, roughness: 0.08, glass: true }, lensGlass: { color: "#9aa4ac", metallic: 0.3, roughness: 0.08, glass: true },
    roofG: c("#a2a5a7", 0.6), gap: c("#26282b", 0.6), seam: c("#56585b", 0.6), slot: c("#1f2124", 0.6), louvre: c("#6c6f71", 0.5), doorEdge: c("#17181a", 0.45), lock: c("#b9bcbe", 0.3),
    whiteInk: c("#f1f2f0", 0.4), pale: c("#c9ccce", 0.4), handle: c("#b32820", 0.45), grille: c("#55504b", 0.7), grilleBar: c("#7f7a74", 0.6), bellows: c("#9c8d73", 0.8),
  },
  bands: [[0, GREY_TOP, "grey"], [GREY_TOP, STRIPE[0], "white"], [STRIPE[0], STRIPE[1], "blue"], [STRIPE[1], BAND[0], "white"], [BAND[0], BAND[1], "band"], [BAND[1], 9, "white"]],
  roof: "white", skirt: "grey",
};

const spans = (doors: typeof END_DOORS): Array<[number, number, number]> => doors.map((d): [number, number, number] => [d[0], d[1], d[2]]);

/** The CRH2A's bogie, its dampers' pale cylinders seen lower in the skirt's opening. */
function bogie(m: MeshBuilder, xc: number): void {
  drawBogie(m, xc);
  m.scope("low dampers", () => { for (const s of [1, -1]) { m.rod("louvre", [xc - 0.6, 0.52, s * 1.32], [xc - 0.05, 0.52, s * 1.32], 0.06, 8); m.rod("louvre", [xc + 0.1, 0.52, s * 1.32], [xc + 0.6, 0.52, s * 1.32], 0.05, 8); } });
}

export const CRH2G: ShinkansenSeries = {
  ...CRH2A_TRAIN,
  cabFace: {
    ...crh2aFace(drawCrh2gNose),
    // the distant model's nose: the grey foot, the white snout, the mask's slope with the windscreen in it
    lodGlass: { hw: 0.78, y: [2.5, 3.4] },
    lodBands: [[0, GREY_TOP, "grey"], [GREY_TOP, 1.5, "white"], [1.5, 9, "mask"]],
    lod: { profile: [[FOOT_Y, 0.9], [0.99, 0], [1.5, 0.64], [2.5, 2.62], [3.4, 4.7], [BODY.C, JOIN]], corner: [[FOOT_Y, 0.9], [1.5, 1.05], [2.5, 0.85], [BODY.C, 1.0]], cornerDepth: [[FOOT_Y, 2.6], [0.85, 3.6], [1.5, 3.4], [2.5, 3.0], [3.4, 2.4], [BODY.C, 0.02]], rows: [FOOT_Y, GREY_TOP, 1.5, 2.5, 3.4, BODY.C] },
  },
  A: GREY_FOLD[0], tiltSection: { wa: GREY_FOLD[1], wl: FOOT_SHARE },
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 1.37, pitch: 1.94, windowCornerR: 0.11, door: [DOOR_Y[0], DOOR_Y[1], 2.05, 2.86], doorW: 0.84, doorGlassW: 0.46, doorGlassR: 0.12,
  layout: { end: { doors: spans(END_DOORS), windows: END_WINDOWS }, middle: { doors: spans(MID_DOORS), windows: MID_WINDOWS } },
  endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE + 17.5 - JOIN], midBogies: [3.5, MID_BODY - 3.5], drawBogie: bogie, drawDoor,
  // the front of the train is car 1: single-arm pantographs on cars 4 and 6, by the joint ahead of them, the first raised
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : n <= 6 ? [{ k: Math.min(3, n - 2) }] : [{ k: 3 }, { k: 5, lowered: true }]), pantographAt: 3.0, pantographKneeForward: true, pantographFittings: gearFront,
  ownNumbers: true,
  middleCarAt: (_n, k) => ({ fittings: (m, _b, X, car) => carFittings(m, X, car, `ZE 2422${String(k + 1).padStart(2, "0")}`) }),
  liveries: { crh: LIVERY },
  fittings: (m, _b, X, car) => carFittings(m, X, car, car.end ? "ZE 242201" : "ZE 242204"),
  // 6M2T: six motor cars of 4 x 300 kW, 7,200 kW, given as each car's share
  weight: { end: 44, middle: 46 }, power: 900, maxspeed: 250,
};

/** The distant model: down to the skirts' foot, with the roof units. */
const DISTANT: ShinkansenSeries = {
  ...crh2aDistant(CRH2G), middleCarAt: undefined, jointShroudProfile: [[1.48, 0.6], [1.3, 3.45], [-1.3, 3.45], [-1.48, 0.6]],
  // the thin blue line gives way to the grey skirts
  liveries: { crh: { ...LIVERY, lodSides: [[0, GREY_TOP, "grey"], [GREY_TOP, BAND[0], "white"], [BAND[0], BAND[1], "band"], [BAND[1], BODY.S, "white"]] } },
  lodRoof: { d: [19.9, 25.0], hw: 0.78, y: [3.55, 4.0], mat: "white" }, lodMiddleRoofBlocks: [{ d: [19.05, 24.05], hw: 0.78, y: [3.55, 4.0], mat: "white" }],
  B: FOOT_Y, A: HEM[2]![0], tiltSection: { wa: HEM[2]![1] / BODY.W, wl: HEM[HEM.length - 1]![1] / BODY.W },
};
/** Eight cars keep their window band and grey skirts within 500 triangles by leaving out the bellows and the roof units. */
const LONG: ShinkansenSeries = { ...DISTANT, noGangways: true, lodRoof: undefined, lodMiddleRoofBlocks: undefined };
export const crh2gLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(v?.cars === "8" ? LONG : DISTANT, params, v);
