// The CRH5G (CRRC Changchun), the cold- and sand-resistant CRH5 for the northwest, on the series kit's
// cars (shinkansen.ts): the nose of the enhanced sets 5218 - 5229 (2017) in cnCrh5gNose.ts, the skirts,
// roof and lettering in cnCrh5gCar.ts, the paint and the train here. Measured on the photographs in
// assets/cr-crh5g/ (SOURCES.md); see docs/models/china-units-3.md, "The CRH5G's body".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawCrh5gNose, JOIN, NOSE_BOGIE, STRIPE } from "./cnCrh5gNose.ts";
import { BAND, carFittings, DOOR, DOOR_SHAPES, END_BODY, END_DOOR, END_NUMBER, END_WINDOWS, MID_BODY, MID_DOORS, MID_WINDOWS, PANE_Y, PANTOGRAPH, SEAT, type RoofKind } from "./cnCrh5gCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
export const CRH5G_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 8.26, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.55, 3.4] },
  fittings: (m, n) => drawCrh5gNose(m, (d) => n.s.e * (n.s.xTip - d)),
  // the distant model's nose: the round coupler cover over the swept skirt, the long rising top on few rows
  lodBands: [[0, C, "white"]],
  lod: { profile: [[0.35, 1.0], [0.6, 0.38], [1.12, 0], [1.6, 0.38], [2.05, 1.05], [2.55, 1.74], [3.1, 2.8], [3.6, 4.2], [C, JOIN]], corner: [[0.35, 1.1], [1.12, 1.45], [C, 1.35]], cornerDepth: [[0.35, 2.4], [1.12, 3.6], [2.05, 4], [2.55, 3.8], [3.1, 3], [3.6, 1.8], [C, 0.02]], rows: [0.35, 0.6, 1.12, 1.6, 2.05, 2.55, 3.1, 3.6, C] },
};

/** The enhanced sets' livery, unit CRH5G-5228: white, the dark window band from the cab side window to the car's end, the CRH blue stripe under it. */
const LIVERY: ShinkansenLivery = {
  title: "CRH blue", number: "CRH5G-5228",
  palette: {
    white: c("#eff1f0"), blue: c("#1f4f9f"), band: c("#1a1e24", 0.25), roofG: c("#e3e5e4", 0.5), cabMask: c("#14171b", 0.3), rubber: c("#161a22", 0.5),
    // the passenger windows a little lighter than the dark band round them, as they read on the photographs
    glass: { color: "#4a5661", metallic: 0.3, roughness: 0.1, glass: true }, cabGlass: { color: "#39444e", metallic: 0.3, roughness: 0.1, glass: true }, screen: { color: "#4d6070", metallic: 0.25, roughness: 0.1, glass: true },
    lens: { color: "#4a545c", metallic: 0.3, roughness: 0.12, glass: true }, roofLight: { color: "#6f8590", metallic: 0.25, roughness: 0.12, glass: true },
    lampRim: c("#17191c", 0.3), seam: c("#8d9295", 0.5), darkSeam: c("#3b4044", 0.5), doorLine: c("#1c2742", 0.5), hollow: c("#1b1d20", 0.8), slot: c("#3f4448", 0.6), rib: c("#8b8a80", 0.7), gutter: c("#8f9496", 0.6), display: c("#0f1114", 0.3),
    louvreDark: c("#55534f", 0.7), resistor: c("#7d7871", 0.65), insulatorRed: c("#9b2f2a", 0.5), insulator: c("#9b2f2a", 0.5), lampBowl: { color: "#8d989e", metallic: 0.5, roughness: 0.15, glass: true }, bogie: c("#4a4540", 0.7), spring: c("#3a3734", 0.8), wheel: c("#5d554e", 0.55), wiperArm: c("#15171a", 0.5), lettering: c("#262a2e"), bellows: c("#8a8c89", 0.8), under: c("#25272a", 0.85),
  },
  bands: [[0, STRIPE[0], "white"], [STRIPE[0], STRIPE[1], "blue"], [STRIPE[1], BAND[0], "white"], [BAND[0], BAND[1], "band"], [BAND[1], 9, "white"]],
  roof: "white", skirt: "white", leafShapes: [...DOOR_SHAPES],
  // the distant model: the nose white ahead of the dark band
  lodSideFields: { end: [{ d: [0, 3.6], bands: [[0, STRIPE[0], "white"], [STRIPE[0], STRIPE[1], "blue"], [STRIPE[1], 9, "white"]] }] },
};

const PANTOGRAPH_ROOF: RoofKind = "pantograph";
export const CRH5G: ShinkansenSeries = {
  // 3.2 m wide, its sides leaning in over the waist; 3.955 m at the crown, 4.25 m over the roof's hoods
  endLength: 27.6, midLength: 25.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CRH5G_FACE,
  // single plug doors with a tall rounded window; the panes in the dark band
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.33, pitch: 1.93, windowFrameMat: "cabMask", windowCornerR: 0.1,
  door: DOOR, doorW: 1.08, doorGlassW: 0.3, doorGlassR: 0.12, noDoorStep: true,
  layout: {
    // the end car: the door 8.3 m behind the tip, a narrow pane, six windows, the rear blank
    end: { doors: [[...END_DOOR, 1]], windows: END_WINDOWS },
    // the intermediate cars: a door at each end, nine windows, the blank side toward the rear
    middle: { doors: [[...MID_DOORS[0]!, 1], [...MID_DOORS[1]!, -1]], windows: MID_WINDOWS },
  },
  numberAt: [END_NUMBER.d - END_BODY / 2, END_NUMBER.y, END_NUMBER.h], endNumberOnly: true,
  endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE + 19.0 - JOIN], midBogies: [2.75, MID_BODY - 2.75],
  bogieCentres: 19.0, wheelR: 0.445, wheelbase: 2.7, wholeSkirt: true,
  // the grey gangway between the cars' white cheeks
  jointShroudProfile: [[1.1, 1.15], [1.24, 1.6], [1.22, 2.9], [1.05, 3.45], [0.7, 3.72], [0, 3.82], [-0.7, 3.72], [-1.05, 3.45], [-1.22, 2.9], [-1.24, 1.6], [-1.1, 1.15]],
  // single-arm pantographs on the third car and the third from last, at their ends toward the train's ends (car 522803), only the front one raised
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : n < 6 ? [{ k: 2 }] : [{ k: 2 }, { k: n - 3, lowered: true }]),
  pantographAt: PANTOGRAPH, pantographSeat: SEAT,
  fittings: (m, _b, X, car) => carFittings(m, X, car, car.end ? "end" : PANTOGRAPH_ROOF),
  middleCarAt: (n, k) => {
    if (n <= 3 || k === 2) return undefined;
    if (n >= 6 && k === n - 3) return { pantographAt: MID_BODY - PANTOGRAPH, pantographKneeForward: true, fittings: (m, _b, X, car) => carFittings(m, X, car, PANTOGRAPH_ROOF, true) };
    // beside the end cars the air conditioning stands toward the train's end, the line's insulators toward the pantograph car; between the pantograph cars a resistor at one end
    const beside = k === 1 || (n >= 6 && k === n - 2), turned = k >= n / 2;
    return { fittings: (m, _b, X, car) => carFittings(m, X, car, beside ? "air" : "resistor", turned, beside) };
  },
  liveries: { crh: LIVERY },
  // about 460 t the eight cars, 5,500 kW from five motor cars
  weight: { end: 59, middle: 56 }, power: 1100, maxspeed: 250,
};

/** Two end cars back to back have no pantograph car: the rear one's stands on its plain roof behind the resistor. */
const PAIR: ShinkansenSeries = { ...CRH5G, pantographAt: 17.6 - JOIN, pantographSeat: C - 0.02 };
export const crh5g = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeries(v?.cars === "2" ? PAIR : CRH5G, params, v);

/** The distant model: its section goes down to the skirts' edge, over the bogies. */
const DISTANT: ShinkansenSeries = {
  ...CRH5G, jointShroudProfile: [[1.2, 0.8], [1.1, 3.5], [-1.1, 3.5], [-1.2, 0.8]],
  B: 0.35, A: 0.8, tiltSection: { wa: 0.853, wl: 0.77, roofPower: 2.4 },
};
export const crh5gLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
