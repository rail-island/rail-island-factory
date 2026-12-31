// The DB class 423 S-Bahn unit (Munich, Stuttgart, Frankfurt, Cologne; 1998 on), drawn on the series kit
// (shinkansen.ts) with a nose, doors, roof and bogies of its own (deBr423Nose.ts, deBr423Car.ts): four
// aluminium cars on five bogies (Bo'(Bo')(2')(Bo')Bo', Jacobs bogies under the joints), three wide double
// doors a side on every car, one single-arm pantograph by the middle joint. Unit 423 449 of the S-Bahn
// Rhein-Main in its original front and paint, matched to assets/db-423/ (SOURCES.md).
// Used by deUnits.ts. See docs/models/germany-trains.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { singleArm } from "./czElectricKit.ts";
import { BODY, drawBr423Nose, JOIN, LINE_Y, NUMBER, REACH, ROOF } from "./deBr423Nose.ts";
import { AC, BOGIE, carFittings, DOOR_Y, drawDoor, END_AC, END_BOGIE, END_DOORS, END_WINDOWS, endBogie, jointBogie, LEAF, loneAxle, MID_AC, MID_DOORS, MID_WINDOWS, pantographGear, WINDOW_Y } from "./deBr423Car.ts";

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the join, all of
 * it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
export const BR423_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 3.9, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [BODY.C, JOIN]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.92, y: [2.226, 3.578] },
  fittings: (m, n) => drawBr423Nose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, BODY.A, "dark"], [BODY.A, BODY.Y, "lightG"], [BODY.Y, 1.72, "red"], [1.72, 9, "cabMask"]],
  lod: { profile: [[BODY.B, 0.05], [1.72, 0.03], [3.6, 0.77], [BODY.C, 1.2]], corner: [[BODY.B, 0.62], [3.6, 0.45], [BODY.C, 0.2]], cornerDepth: [[BODY.B, 1.0], [1.72, 1.0], [3.6, 0.45], [BODY.C, 0.1]], rows: [BODY.B, 1.72, 3.6, BODY.C] },
};

const glass = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.12, glass: true });
/** Traffic red over the light band and the dark sill, a light line under the roof's edge, light grey doors, the grey mask and roof. */
const S_BAHN: ShinkansenLivery = {
  title: "S-Bahn", number: NUMBER,
  palette: {
    glass: glass("#39434b"), cabGlass: glass("#2d3840"), screenGlass: glass("#46565f"), lampClear: glass("#96a1a6"),
    red: c("#e3000f"), roofR: c("#d2101f", 0.55), lightG: c("#dddeda"), dark: c("#565c61", 0.6), cabMask: c("#747b80", 0.45), roofG: c("#7b8287", 0.65), railR: c("#8f1019", 0.5),
    frameBlack: c("#17191c", 0.35), ringBlack: c("#131518", 0.4), ringLight: c("#c4c8ca", 0.35), reflector: c("#c9ced0", 0.25),
    lampHead: { color: "#fbf6e2", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#b4524a", roughness: 0.25, lamp: { role: "tail" } },
    displayG: c("#15171a", 0.35), displayLit: c("#e8a02c", 0.4), mark: c("#f6f5f1"), note: c("#b9bdbf", 0.5), blue: c("#1f5fa8"), sGreen: c("#138a45"), yellow: c("#f2c300", 0.45), button: c("#c8141c"),
    seam: c("#26282b", 0.6), hatchG: c("#c2c4c0", 0.5), slot: c("#24272a", 0.75), rail: c("#a4a9ac", 0.45), wiper: c("#1a1c1f", 0.6),
    recessG: c("#1a1c1f", 0.85), couplerG: c("#8b8f8e", 0.55), couplerL: c("#b5b8b6", 0.4), couplerD: c("#5b5f61", 0.6), hose: c("#1b1c1e", 0.8),
    acG: c("#70777c", 0.6), acLight: c("#99a0a4", 0.55), insulatorR: c("#7c3228", 0.5), cable: c("#202225", 0.6),
    endBlack: c("#33373a", 0.8), gangway: c("#a3a8aa", 0.55), bellows: c("#8e8d86", 0.9),
    under: c("#1f2123", 0.85), box: c("#33363a", 0.8), boxLid: c("#43474b", 0.75), frameBrown: c("#3f3a34", 0.8),
    bogieF: c("#3f3a34", 0.8), bracket: c("#4c463e", 0.7), springG: c("#33302b", 0.7), damperG: c("#524d46", 0.55), rubberS: c("#1b1c1e", 0.9), brakeDisc: c("#6f6a63", 0.6), tread: c("#5d574f", 0.55),
  },
  bands: [[0, BODY.A, "dark"], [BODY.A, BODY.Y, "lightG"], [BODY.Y, LINE_Y[0], "red"], [LINE_Y[0], 9, "lightG"]],
  doors: [[0, 9, "lightG"]], roof: "roofR", skirt: "dark",
};

const layoutOf = (doors: readonly number[], windows: readonly Pt[], d0: number): SeriesLayout => ({
  doors: doors.flatMap((d): Array<[number, number, number]> => [[d - LEAF - d0, d - d0, -1], [d - d0, d + LEAF - d0, 1]]),
  windows: windows.map(([a, b]): [number, number] => [a - d0, b - d0]),
});

/**
 * 67.4 m over the couplers: end cars 18.24 m from the coupler to the joint, intermediate cars 15.46 m joint to
 * joint, 3.02 m wide, 3.79 m over the roof and 4.295 m over the air-conditioning units; the end bogies 15.14 m
 * from the joints on 2.2 m, the Jacobs bogies on 2.7 m, 850 mm wheels (the works drawing).
 */
export const BR423: ShinkansenSeries = {
  endLength: 18.24, midLength: 15.46,
  W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, B: BODY.B, A: BODY.A, tiltSection: { wa: 1, wl: 0.985, roof: ROOF }, wholeSkirt: true, bodyStep: 5,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: BR423_FACE, ownCabCoupler: true,
  windows: [WINDOW_Y], windowW: 1.24, pitch: 1.6, windowFrameMat: "frameBlack", windowCornerR: 0.1,
  door: [DOOR_Y[0], DOOR_Y[1], 1.89, 2.913], doorW: 1.6, doorGlassW: 0.48, noDoorStep: true, drawDoor,
  layout: { end: layoutOf(END_DOORS, END_WINDOWS, JOIN), middle: layoutOf(MID_DOORS, MID_WINDOWS, 0) },
  ownNumbers: true,
  jacobs: true, bogieCentres: 15.14, endBogies: [END_BOGIE - JOIN, 0], wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, loneJointAxleInset: BOGIE.joint - 0.25,
  drawBogie: endBogie, drawJacobsBogie: jointBogie, drawLoneAxle: loneAxle,
  jointShroudProfile: [[-1.24, 0.8], [1.24, 0.8], [1.42, 1.1], [1.4, 3.15], [1.18, 3.5], [-1.18, 3.5], [-1.4, 3.15], [-1.42, 1.1]],
  // on the second car next to the middle joint, its knee toward the train's front
  onePantograph: true, pantographAt: 13.1, pantographSeat: BODY.C,
  drawPantograph: (m, x, _y, up) => {
    singleArm(m, { xc: x, roofY: BODY.C - 0.02, baseY: BODY.C + 0.2, h: -1, raised: up });
    m.scope("gear", () => pantographGear(m, x, BODY.C));
  },
  lodRoof: { d: END_AC, hw: AC.hw, y: [BODY.C - 0.05, AC.top], mat: "acG" },
  lodMiddleRoofBlocks: [{ d: MID_AC, hw: AC.hw, y: [BODY.C - 0.05, AC.top], mat: "acG" }],
  fittings: (m, _b, X, car) => { const d0 = car.end ? JOIN : 0; carFittings(m, (d) => X(d - d0), car.end); },
  cars: [4], liveries: { sBahn: S_BAHN }, weight: { end: 31, middle: 28 }, power: 590, maxspeed: 140,
};

/** A car alone: its bellows' frame stands on its own end wall (carFittings), not in the kit's door-sized one. */
const LONE: ShinkansenSeries = { ...BR423, noGangways: true };

export function br423(p: readonly ParamSpec[], v?: ParamValues): MeshBuilder { return buildSeries(resolveParams(p, v).unit === "train" ? BR423 : LONE, p, v); }
