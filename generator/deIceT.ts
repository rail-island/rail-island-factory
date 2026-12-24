// The ICE T (DB class 411/415, the OBB's 4011; Siemens, DWA and Fiat 1999): the narrow tilting train on
// the series kit's cars (shinkansen.ts), with the nose of deIceTNose.ts and the sides, roofs, skirts and
// bogies of deIceTCar.ts, measured on the photographs in assets/db-ice-t/SOURCES.md. The DB's set is Tz
// 1126 "Leipzig" (411 026-8), the OBB's Tz 1191 "Salzburg" (4011 091-8), both photographed.
// Registered in deUnits.ts. See docs/models/germany-trains.md.

import type { MaterialSpec } from "./meshBuilder.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawIceTNose, JOIN, NOSE_BOGIE, ROOF, STRIPE } from "./deIceTNose.ts";
import { BOGIE, carFittings, DOOR_Y, END_DOOR, END_LENGTH, END_WINDOWS, iceTBody, iceTBogie, iceTDoor, iceTPantograph, MIDDLE_DOOR, MIDDLE_LENGTH, MIDDLE_WINDOWS, PANE_Y, WELL } from "./deIceTCar.ts";

/** The kit's cab face left open: it draws the nose as its fitting. The distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 7.62, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [3.8, JOIN]], corner: [[BODY.B, 0.5], [3.8, 0.5]], rows: [BODY.B, 3.8],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.85, y: [2.06, 3.38] },
  fittings: (m, n) => drawIceTNose(m, (d) => n.s.e * (n.s.xTip - d), true),
  lodBands: [[0, 2.06, "body"], [2.06, 3.38, "mask"], [3.38, 9, "body"]],
  lod: {
    profile: [[0.42, 0.3], [0.93, 0.03], [2.06, 0.8], [3.38, 2.58], [3.85, 4.6]],
    corner: [[0.42, 0.8], [2.06, 0.9], [3.38, 0.9], [3.85, 0.6]], cornerDepth: [[0.42, 1.2], [2.06, 1.9], [3.38, 1.5], [3.85, 0.4]],
    rows: [0.42, 0.93, 2.06, 3.38, 3.85],
  },
};

const pane = (color: string, roughness = 0.1): MaterialSpec => ({ color, metallic: 0.3, roughness, glass: true });
const PAINT: Record<string, MaterialSpec> = {
  body: c("#e9ebeb", 0.35), stripe: c("#e2001a", 0.35), skirtG: c("#d3d3cd", 0.5), ledge: c("#f4f5f4", 0.35), flute: c("#dfe0dd", 0.4), band: c("#1a1d21", 0.2), mask: c("#101215", 0.25),
  glass: pane("#23292f"), loungeGlass: pane("#252c33"), screenGlass: pane("#3d4a52", 0.08), screenTintGlass: pane("#4a3548", 0.08), roofLampGlass: pane("#8d9ba3", 0.1), lampGlass: pane("#a9b4ba", 0.1), cabGlass: pane("#262d34"),
  lampPod: c("#e6e8e8", 0.3), lampChrome: c("#c5cbce", 0.2), lampRib: c("#dfe5e7", 0.2), lampHead: { color: "#f7f2df", roughness: 0.15, lamp: { role: "head" } }, lampRed: { color: "#8b3a37", roughness: 0.2, lamp: { role: "tail" } },
  coverJoint: c("#26282a", 0.7), jointDark: c("#4a4d4f", 0.7), seam: c("#a3a6a5", 0.6), bolt: c("#6c7072", 0.6), slotDark: c("#1c1d1f", 0.8), grille: c("#45494d", 0.6),
  logoRed: c("#e2001a", 0.45), lettering: c("#4b4f53", 0.6), nameGrey: c("#8a8f94", 0.5), armsGold: c("#b99a3c", 0.5), armsRed: c("#b9403a", 0.5), gangway: c("#5b6064", 0.5), endDark: c("#1d1f21", 0.85), rubber: c("#1b1d1f", 0.85), bellows: c("#1a1c1e", 0.85), wiper: c("#1a1b1d", 0.6),
  wellFloor: c("#3d3f41", 0.8), insulatorRed: c("#7e2a26", 0.5), steelDark: c("#3c3f42", 0.6), cable: c("#17191b", 0.75), cableGrey: c("#6f7376", 0.6), caseGrey: c("#6c6f70", 0.7), caseDark: c("#2d2e30", 0.8),
  under: c("#232426", 0.85), pantograph: c("#55312e", 0.6), bogieFrame: c("#2d2c2b", 0.8), bogieLight: c("#3b3937", 0.75), bracket: c("#8f9394", 0.5), damper: c("#5c5a56", 0.6), spring: c("#3d3a36", 0.75), springCore: c("#1b1c1e", 0.85), rail: c("#a9aeb1", 0.4), tread: c("#454341", 0.55), wheelPlate: c("#363432", 0.7),
};

/** White, the red stripe running unbroken past the cab (the cars' fittings add the mark in it and the city's name). */
function iceTLivery(title: string, number: string): ShinkansenLivery {
  const bands: ShinkansenLivery["bands"] = [[0, BODY.B, "skirtG"], [BODY.B, STRIPE[0], "body"], [STRIPE[0], STRIPE[1], "stripe"], [STRIPE[1], 9, "body"]];
  return {
    title, number, palette: PAINT,
    bands, doors: bands, lodSides: [[0, STRIPE[0], "body"], [STRIPE[0], STRIPE[1], "stripe"], [STRIPE[1], 9, "body"]], roof: "body", skirt: "ledge",
  };
}

const END_LAYOUT: SeriesLayout = { doors: [[END_DOOR[0] - JOIN, END_DOOR[1] - JOIN, 1]], windows: END_WINDOWS.map((p): readonly [number, number] => [p[0] - JOIN, p[1] - JOIN]) };
const MIDDLE_LAYOUT: SeriesLayout = { doors: [[MIDDLE_DOOR[0], MIDDLE_DOOR[1], 1]], windows: MIDDLE_WINDOWS };
/** From afar the lounge's glass and the side windows are one band. */
const FAR_LAYOUT: SeriesLayout = { doors: END_LAYOUT.doors, windows: [[4.1 - JOIN, 26.8 - JOIN]] };

export const ICE_T: ShinkansenSeries = {
  // 27.45 m end cars and 25.9 m intermediate cars, up to 2.86 m wide and 3.91 m high (de.wikipedia "DB-Baureihe
  // 411", after ETR 1999); the roof itself lies at 3.875 m (the inner end's photograph)
  endLength: 27.45, midLength: 25.9, W: BODY.W, Y: BODY.Y, S: BODY.S, C: ROOF[ROOF.length - 1]![0], lean: BODY.lean, B: BODY.B, A: BODY.A, arc: ROOF.length - 1, bodyStep: 9,
  tiltSection: { wa: BODY.wa, wl: BODY.wl, foldLower: true, roof: ROOF.slice(1, ROOF.length - 1).map((p): Pt => [p[1], p[0]]) },
  reshape: iceTBody,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  layout: { end: END_LAYOUT, middle: MIDDLE_LAYOUT },
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.78, pitch: 2.25, windowFrameMat: "band", door: [DOOR_Y[0], DOOR_Y[1], 1.85, 2.83], doorW: END_DOOR[1] - END_DOOR[0], drawDoor: iceTDoor, noDoorStep: true,
  // the number low over the leading bogie
  endNumberAt: [4.95 - JOIN - (END_LENGTH - JOIN) / 2, 1.11, 0.08], endNumberOnly: true,
  // bogie centres 19.0 m, wheelbase 2.7 m (Fiat): 4.85 m behind the nose, 3.2 m inside a middle car's walls
  bogieCentres: 19.0, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE + 19 - JOIN], midBogies: [3.2, MIDDLE_LENGTH - 3.2], drawBogie: iceTBogie, bolster: BODY.A,
  // the end cars carry the pantographs (with the transformer) in the roof's well over their rear bogies; one raised in the train
  endPantograph: true, trailingLowered: true, pantographAt: NOSE_BOGIE + 19.4 - JOIN, pantographSeat: WELL.floor + 0.02, drawPantograph: iceTPantograph,
  // the black ring closing the joints over the whole section
  jointShroudProfile: [[-1.26, 0.72], [1.26, 0.72], [1.36, 1.48], [1.28, 2.72], [1.16, 3.23], [0.98, 3.52], [0.64, 3.72], [0, 3.82], [-0.64, 3.72], [-0.98, 3.52], [-1.16, 3.23], [-1.28, 2.72], [-1.36, 1.48]],
  fittings: (m, _b, X, car) => carFittings(m, X, car.end, car.length, car.trucks, false),
  liveries: {
    dbIce: iceTLivery("DB ICE", "411 026-8"),
    obb: iceTLivery("OBB ICE T", "4011 091-8"),
  },
  weight: { end: 52, middle: 48 }, power: 500, maxspeed: 230,
};
/** The OBB's set: its own mark in the stripe and its city's name, no logo on the nose. */
export const ICE_T_OBB: ShinkansenSeries = {
  ...ICE_T, cabFace: { ...FACE, fittings: (m, n) => drawIceTNose(m, (d) => n.s.e * (n.s.xTip - d), false) },
  fittings: (m, _b, X, car) => carFittings(m, X, car.end, car.length, car.trucks, true),
};
/** The distant model's section: the skirt drawn on down to its foot, no door or well of its own. */
export const ICE_T_DISTANT: ShinkansenSeries = {
  ...ICE_T, B: 0.42, A: BODY.B, tiltSection: { wa: BODY.wl, wl: 1.12 / BODY.W, roof: [[1.14, 3.45], [0.7, 3.79]] }, reshape: undefined, drawDoor: undefined, jointShroudProfile: [[-1.2, 0.72], [1.2, 0.72], [1.2, 3.55], [-1.2, 3.55]],
  layout: { end: FAR_LAYOUT, middle: MIDDLE_LAYOUT },
  lodRoof: { d: [WELL.d0, WELL.d1], hw: 0.8, y: [3.7, 3.9], mat: "steelDark" },
};
