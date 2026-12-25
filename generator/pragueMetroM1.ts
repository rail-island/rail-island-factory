// The Prague Metro M1 (CKD Dopravni systemy / Siemens / Adtranz, 1998 - 2011, 53 five-car units of
// line C), on the series kit (shinkansen.ts) with its own cab (pragueMetroM1Nose.ts), doors, marks, roof,
// underfloor and bogies (pragueMetroM1Car.ts). Five motored cars on Bo'Bo' bogies, M1.1 + M1.2 + M1.3 + M1.2 +
// M1.1: the end cars 19.521 m and the intermediate cars 19.206 m over the couplers, 2.712 m wide, 3.67 m high,
// bogie centres 12.6 m, wheelbase 2.1 m, 850 mm wheels, the floor 1.15 m over the rail, four 1.3 m double doors
// a side (cs.wikipedia "Souprava metra M1", metroweb.cz). Third rail, 750 V DC: no pantograph. The bodies are
// silver with the line's red stripe and a black band holding the windows, the cab door's window its last,
// slanted field. The measurements stand in the two modules; see docs/models/prague-metro-m1.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import { BAND, cabFittings, JOIN, M1_BODY, M1_FACE, STRIPE } from "./pragueMetroM1Nose.ts";
import { bogie, carFittings, CENTRES, drawDoor, END_BOGIES, END_LENGTH, HALF, M1_LAYOUT, MID_BOGIES, MID_LENGTH, OPENING, WHEEL_R, WINDOW_Y } from "./pragueMetroM1Car.ts";

const pane = (color: string) => ({ color, metallic: 0.3, roughness: 0.1, glass: true });

/** The DPP scheme (Kacerov, Letnany): silver all over, the red stripe, the black window band, dark grey doors. */
const DPP: ShinkansenLivery = {
  title: "DPP",
  // the numbers are the sides' and the face's own marks: 4176 the end car, 4456 an intermediate one
  number: "",
  palette: {
    b0: { color: "#c3c6c8", metallic: 0.4, roughness: 0.35 }, silverDark: { color: "#9a9ea1", metallic: 0.4, roughness: 0.45 }, red: c("#ee3a22", 0.4), band: c("#17181a", 0.3),
    doorG: c("#54585c", 0.4), seal: c("#33302e", 0.7), gap: c("#17181a", 0.6), sill: c("#e2e4e4", 0.4), grilleMark: c("#f09a8c", 0.5), sticker: c("#e8c53a", 0.5),
    doorGlass: pane("#1b1d1f"), cabGlass: pane("#2b3236"), displayGlass: pane("#181a1c"), lampGlass: pane("#4c5357"),
    roofG: c("#a3a5a5", 0.6), coverDark: c("#3b3d3f", 0.7), cabMask: c("#111214", 0.3), recess: c("#101113", 0.8),
    displayRed: { color: "#ff3b2e", roughness: 0.5 }, white: c("#f2f2f0", 0.4), markGrey: c("#c4c6c8", 0.5), ink: c("#2b2a2b", 0.5), lampHouse: c("#d5d8d9", 0.35),
    wiper: c("#1a1b1d", 0.6), mirror: c("#33363a", 0.45), couplerSteel: c("#6b6661", 0.6), couplerCone: c("#c9c9c5", 0.4), couplerShank: c("#8a7b69", 0.65),
    under: c("#2e2f30", 0.8), caseG: c("#6f7374", 0.7), caseLid: c("#7d8283", 0.65),
    bogieFrame: c("#3c3835", 0.8), bogieLight: c("#57504a", 0.75), rubberSpring: c("#1c1d1e", 0.9), damper: c("#7b7469", 0.6), insulator: c("#cfc6a8", 0.6), shoeYellow: c("#d9b430", 0.6),
    tread: c("#6a6561", 0.5), wheelPlate: c("#46423f", 0.7),
  },
  bands: [[0, STRIPE[0], "b0"], [STRIPE[0], STRIPE[1], "red"], [STRIPE[1], BAND[0], "b0"], [BAND[0], BAND[1], "band"], [BAND[1], 9, "b0"]],
  roof: "b0", skirt: "b0",
  // the flat middle of the roof is darker than its rounded edges
  roofStripe: { z: 0.95, mat: "roofG" },
  // the distant cab: the red pillar, the door's dark field, the stripe ending behind it
  lodSideFields: { end: [{ d: [0, 0.62], bands: [[0, 1.65, "b0"], [1.65, BAND[1], "red"], [BAND[1], 9, "b0"]] }, { d: [0.62, JOIN], bands: [[0, 1.79, "b0"], [1.79, BAND[1], "band"], [BAND[1], 9, "b0"]] }] },
};

export const PRAGUE_M1: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W: M1_BODY.W, Y: M1_BODY.Y, S: M1_BODY.S, C: M1_BODY.C, lean: M1_BODY.lean, B: M1_BODY.B, A: M1_BODY.A,
  tiltSection: { wa: 1, wl: M1_BODY.foot, roofPower: M1_BODY.roofPower }, bodyStep: 4,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: M1_FACE,
  windows: [WINDOW_Y], windowW: 1.1, pitch: 4.6, windowCornerR: 0.11,
  door: [OPENING.y[0], OPENING.y[1], BAND[0], BAND[1]], doorW: OPENING.w, doorCount: 4, drawDoor, noDoorStep: true,
  layout: M1_LAYOUT,
  bogieCentres: CENTRES, wheelR: WHEEL_R, wheelbase: 2 * HALF, endBogies: END_BOGIES, midBogies: MID_BOGIES, drawBogie: bogie, wholeSkirt: true,
  metro: true,
  // no gangways between the cars (Letnany, Hlavni nadrazi): a window either side in each inner end wall, only the coupling bar in the joint
  endWindows: [[-1.24, -0.62, WINDOW_Y[0], WINDOW_Y[1]], [0.62, 1.24, WINDOW_Y[0], WINDOW_Y[1]]],
  jointShroudProfile: [[-0.2, 0.72], [0.2, 0.72], [0.2, 0.94], [-0.2, 0.94]],
  couplerY: 0.83, ownCabCoupler: true,
  fittings: (m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: { end: boolean }): void => {
    if (car.end) m.scope("cab fittings", () => cabFittings(m, (d) => X(d - JOIN)));
    carFittings(m, X, car.end);
  },
  // Prague runs only five-car units; the default train is four cars (the series kit's rule)
  cars: [4, 5],
  liveries: { dpp: DPP },
  // 27.9 t an end car, 25.9 t (M1.2) and 25.6 t (M1.3) an intermediate one; four 160 kW motors a car
  weight: { end: 27.9, middle: 25.9 }, power: 640, maxspeed: 80,
};

const P = seriesParams(PRAGUE_M1);

export function pragueMetroM1(v?: ParamValues): MeshBuilder { return buildSeries(PRAGUE_M1, P, v); }
export function pragueMetroM1Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(PRAGUE_M1, P, v); }

export const PRAGUE_M1_DESIGN = seriesDesign("proc-vehicle-prague-metro-m1", "Prague Metro M1", PRAGUE_M1, P, pragueMetroM1, pragueMetroM1Lod, "prague-metro-m1", "uic");
