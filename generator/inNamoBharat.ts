// The NCRTC Namo Bharat (Delhi - Meerut RRTS; Alstom, ex-Bombardier, Savli) on the series kit's cars
// (shinkansen.ts): the cab of inNamoBharatNose.ts, the sides, roof, underfloor and bogies of
// inNamoBharatCar.ts. Standard gauge, 22 m cars 3.2 m wide, 180 km/h design speed. Measured on the
// photographs in assets/ncrtc-namo-bharat/ (SOURCES.md). See docs/models/india-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawNamoBharatNose, FRONT, JOIN as SEAM } from "./inNamoBharatNose.ts";
import { BAND_TOP, BOGIE, carFittings, DOOR_Y, drawBogie, END_DOORS, END_WINDOWS, LINE, MID_DOORS, MID_WINDOWS, PANTOGRAPH_D, pantographGear } from "./inNamoBharatCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;
/** The cab's length, tip to seam. */
const JOIN = SEAM - FRONT;

/**
 * The cab stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the cab as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.3, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.0, 3.75] },
  fittings: (m, n) => drawNamoBharatNose(m, (d) => n.s.e * (n.s.xTip - d + FRONT)),
  lodBands: [[0, 9, "cab"]],
  lod: { profile: [[B, 0.05], [1.2, 0], [1.8, 0.35], [C, 2.75]], corner: [[B, 0.9], [1.8, 0.8], [C, 0.5]], cornerDepth: [[B, 1.6], [1.8, 1.8], [C, 0.3]], rows: [B, 1.2, 1.8, C] },
};

const NAMO_LIVERY: ShinkansenLivery = {
  title: "Namo Bharat", number: "RRTS 001",
  palette: {
    cab: c("#c2c0bb", 0.3), frame: c("#cfceca", 0.28), steel: c("#a19c94", 0.38), steelSeam: c("#8b867f", 0.5), red: c("#cb2a26", 0.4), band: c("#25282c", 0.25), roofG: c("#8f8f8d", 0.55), roofRib: c("#7d7d7b", 0.6), gutter: c("#97948e", 0.4),
    screenBlack: c("#14171b", 0.2), screenLine: c("#6b7278", 0.4), screenGlass: { color: "#2b353c", metallic: 0.35, roughness: 0.08, glass: true }, glass: { color: "#323b42", metallic: 0.35, roughness: 0.1, glass: true }, paneRim: c("#16191c", 0.35),
    seam: c("#83827f", 0.5), coverSeam: c("#4c4b49", 0.5), sensor: c("#565d62", 0.4), amber: c("#f2962c", 0.35), sideDisplay: c("#1b1d20", 0.3), plate: c("#c4c1ba", 0.4),
    lampHead: { color: "#f6f8fa", roughness: 0.15, lamp: { role: "head" } }, lampTail: { color: "#6e2523", roughness: 0.2, lamp: { role: "tail" } }, lampLens: { color: "#50565a", metallic: 0.3, roughness: 0.08, glass: true }, lampRim: c("#22262a", 0.35),
    logoBlue: c("#2b62a8"), logoOrange: c("#e07b35"), flagOrange: c("#ee8433"), flagWhite: c("#f3f3f0"), flagGreen: c("#23854a"),
    recess: c("#34373a", 0.6), crewLeaf: c("#7f8182", 0.45), handrail: c("#c9cccd", 0.35), cameraArm: c("#a4a5a4", 0.4), wiperArm: c("#101214", 0.5), slot: c("#1d2023", 0.6),
    roofUnit: c("#2a2c2f", 0.65), roofLouvre: c("#4a4d50", 0.6), roofRail: c("#a7a8a6", 0.45), insulator: c("#7c4234", 0.5),
    under: c("#23262a", 0.85), caseDark: c("#33373b", 0.75), caseGrey: c("#595d61", 0.7), caseLid: c("#686d71", 0.65),
    bogieFrame: c("#4a4f55", 0.7), axleBox: c("#5f656b", 0.6), rubberSpring: c("#17181a", 0.9), damper: c("#8a7a45", 0.5), brakeDisc: c("#77716a", 0.6), tread: c("#4c4a46", 0.5), wheelHub: c("#6b6a67", 0.6), steelDark: c("#3b3e42", 0.6), bellows: c("#2f3236", 0.8),
  },
  // brushed steel, the dark window band over a thin red line on the red chevron's lower arm
  bands: [[0, LINE[0], "steel"], [LINE[0], LINE[1], "red"], [LINE[1], BAND_TOP, "band"], [BAND_TOP, 9, "steel"]],
  roof: "roofG", skirt: "steel",
  lodSideFields: { end: [{ d: [0, JOIN], bands: [[0, 1.6, "cab"], [1.6, 1.98, "red"], [1.98, 9, "cab"]] }] },
};

export const NAMO_BHARAT: ShinkansenSeries = {
  endLength: 22.5 - FRONT, midLength: 22.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // wide panes flush in the dark band; double plug doors, a round-cornered window in each leaf
  windows: [[2.1, 2.98]], windowW: 1.97, pitch: 2.2, windowFrameMat: "paneRim", windowCornerR: 0.08,
  door: [DOOR_Y[0], DOOR_Y[1], 2.06, 2.92], doorW: 1.42, doorCount: 3, doorGlassW: 0.48, doorGlassPair: 0.69, doorGlassR: 0.09,
  layout: {
    end: { doors: END_DOORS.map(([a, b]): [number, number, 1 | -1] => [a, b, 1]), windows: END_WINDOWS },
    middle: { doors: MID_DOORS.map(([a, b]): [number, number, 1 | -1] => [a, b, 1]), windows: MID_WINDOWS },
  },
  // the leading bogie just behind the cab, under the first door
  endBogies: [5.3 - SEAM, 19.0 - SEAM], midBogies: [3.55, 17.95], bogieCentres: 14.4, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  roofRibs: { pitch: 0.17, zMax: 1.2, mat: "roofRib" },
  fittings: (m, _b, X, car) => carFittings(m, X, car),
  pantographAt: PANTOGRAPH_D, pantographFittings: pantographGear,
  numberAt: [5.2, 1.5, 0.09],
  cars: [3, 6],
  liveries: { namoBharat: NAMO_LIVERY },
  weight: { end: 45, middle: 42 }, power: 900, maxspeed: 180,
};

const P = seriesParams(NAMO_BHARAT);

export function ncrtcNamoBharat(v?: ParamValues): MeshBuilder { return buildSeries(NAMO_BHARAT, P, v); }
export function ncrtcNamoBharatLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(NAMO_BHARAT, P, v); }
