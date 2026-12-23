// The Fuxing CR300AF (CRRC Qingdao Sifang, the 250 km/h Fuxing: prototypes 2018, in service from
// December 2020) on the series kit's cars (shinkansen.ts): the nose of cnCr300afNose.ts, the
// skirts, fittings and bogies of cnCr300afCar.ts, the "blue sister" paint here. Set to the published
// lengths and height, its real 3.36 m width narrowed to the Shinkansen gauge. Measured on the
// photographs in assets/cr-cr300af/ (SOURCES.md); see docs/models/china-units-2.md, "The CR300AF's body".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawCr300afNose, HEM, JOIN, NOSE_BOGIE, SIDES } from "./cnCr300afNose.ts";
import { BOGIE, carFittings, DOOR_Y, drawBogie, END_DOOR, END_WINDOWS, MID_DOORS, MID_WINDOWS, pantographGear } from "./cnCr300afCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;
const NUMBER = "CR300AF-2038";

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0.07, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.66, y: [2.45, 3.33] },
  fittings: (m, n) => drawCr300afNose(m, (d) => n.s.e * (n.s.xTip - d), NUMBER),
  // the distant model's nose: the blunt cover, the straight rise through chin and windscreen, the visor over the sky blue
  lodBands: [[0, 0.7, "skirtG"], [0.7, 1.77, "sky"], [1.77, 2.35, "chin"], [2.35, 9, "gunmetal"]],
  lod: { profile: [[HEM[3]![0], 1.0], [0.62, 0.25], [0.95, 0], [1.4, 0.24], [1.77, 0.82], [2.35, 1.7], [3.33, 3.87], [3.8, 5.35], [C, JOIN]], corner: [[HEM[3]![0], 0.95], [1.4, 0.9], [C, 0.9]], cornerDepth: [[HEM[3]![0], 3.0], [0.95, 3.4], [1.77, 3.6], [2.35, 3.4], [3.33, 3.0], [3.8, 2.2], [C, 0.02]], rows: [HEM[3]![0], 0.7, 0.95, 1.4, 1.77, 2.35, 3.33, 3.8, C] },
};

export const CR300AF_LIVERY: ShinkansenLivery = {
  title: "Blue", number: NUMBER,
  palette: {
    sky: c("#9fb9dc", 0.3), red: c("#c9182a", 0.35), band: c("#2f2e2f", 0.28), gunmetal: c("#50545b", 0.3), chin: c("#918b87", 0.38),
    skirtG: c("#62666c", 0.6), ledge: c("#b9bec4", 0.5), plough: c("#6c7177", 0.5), frameSilver: c("#c9cdd1", 0.35), roofG: c("#a6bdd9", 0.42), strip: c("#8b9299", 0.55), white: c("#f6f8fa"), lettering: c("#1b2028"),
    screenGlass: { color: "#4a5863", metallic: 0.35, roughness: 0.08, glass: true }, cabGlass: { color: "#10151a", metallic: 0.35, roughness: 0.08, glass: true }, glass: { color: "#1c2024", metallic: 0.35, roughness: 0.1, glass: true },
    screenRim: c("#2c2f33", 0.35), cabRim: c("#0c0e10", 0.4), paneRim: c("#3d3e40", 0.4), seam: c("#33404f", 0.45), slot: c("#22262b", 0.5), skirtSeam: c("#44484d", 0.6),
    lampLens: { color: "#454f59", metallic: 0.3, roughness: 0.08, glass: true }, lampHead: { color: "#f4f7fb", roughness: 0.15, lamp: { role: "head" } }, lampCore: c("#c3ccd5", 0.15), lampBed: c("#272c32", 0.4),
    emblem: c("#d8743a", 0.45), wiperArm: c("#101214", 0.5), aerial: c("#8f969d", 0.45), grille: c("#33373c", 0.7), display: c("#4b5a3c", 0.3), markYellow: c("#d9cf4a"), bellows: c("#c9c6ba", 0.7),
    under: c("#23262a", 0.85), bogieFrame: c("#555b62", 0.65), axleBox: c("#6a7077", 0.6), rubberSpring: c("#17181a", 0.9), damper: c("#7c868f", 0.5), brakeDisc: c("#6a655c", 0.6), tread: c("#4c4a46", 0.5), insulator: c("#8d4a36", 0.5),
  },
  // sky blue with the red stripe and the black window band
  bands: [[0, SIDES.red[0], "sky"], [SIDES.red[0], SIDES.red[1], "red"], [SIDES.red[1], SIDES.band[0], "sky"], [SIDES.band[0], SIDES.band[1], "band"], [SIDES.band[1], 9, "sky"]],
  roof: "roofG", skirt: "sky",
  lodSides: [[0, SIDES.foot, "skirtG"], [SIDES.foot, SIDES.red[0], "sky"], [SIDES.red[0], SIDES.red[1], "red"], [SIDES.red[1], SIDES.band[0], "sky"], [SIDES.band[0], SIDES.band[1], "band"], [SIDES.band[1], 9, "sky"]],
};

export const CR300AF: ShinkansenSeries = {
  // 208.95 m for eight cars: the end cars 27.525 m from the tip to the coupling plane, the others 25.65 m between the couplers
  endLength: 27.525, midLength: 25.65, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // rounded panes flush in the black band; plug doors with a tall round-headed window
  windows: [[2.0, 2.74]], windowW: 1.37, pitch: 1.96, windowFrameMat: "paneRim", windowCornerR: 0.08,
  door: [DOOR_Y[0], DOOR_Y[1], 2.3, 3.02], doorW: 1.0, doorGlassW: 0.4, doorGlassR: 0.2,
  layout: {
    end: { doors: [[...END_DOOR, -1]], windows: END_WINDOWS },
    middle: { doors: [[...MID_DOORS[0]!, -1], [...MID_DOORS[1]!, 1]], windows: MID_WINDOWS },
  },
  // 17.8 m bogie centres, 920 mm wheels: the leading bogie 5.8 m behind the tip
  endBogies: [NOSE_BOGIE - JOIN, 23.6 - JOIN], midBogies: [3.6, 21.4], bogieCentres: 17.8, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  fittings: (m, _b, X, car) => carFittings(m, X, car),
  pantographFittings: pantographGear,
  // pale fairings close the joints a hand's breadth inside the bodies' outline
  jointShroudProfile: [[1.25, 0.4], [1.33, 0.45], [1.52, 0.72], [1.58, 1.0], [1.59, 1.5], [1.56, 3.02], [1.46, 3.45], [1.1, 3.8], [0.6, 3.97], [0, 4.0], [-0.6, 3.97], [-1.1, 3.8], [-1.46, 3.45], [-1.56, 3.02], [-1.59, 1.5], [-1.58, 1.0], [-1.52, 0.72], [-1.33, 0.45], [-1.25, 0.4]],
  // the small car number near the cars' rear
  numberAt: [4.9, 1.36, 0.07],
  liveries: { blue: CR300AF_LIVERY },
  // about 400 t empty for eight cars (17 t maximum axle load); 5,600 kW from four motor cars
  weight: { end: 48, middle: 50 }, power: 700, maxspeed: 250,
};

/** The distant model: its section goes down to the skirts' edge, over the bogies. */
const DISTANT: ShinkansenSeries = {
  ...CR300AF, B: HEM[3]![0], A: HEM[1]![0], tiltSection: { wa: HEM[1]![1] / W, wl: HEM[3]![1] / W, roofPower: BODY.roofPower },
  jointShroudProfile: [[1.45, 0.45], [1.5, 3.05], [0.9, 3.88], [-0.9, 3.88], [-1.5, 3.05], [-1.45, 0.45]],
};
export const cr300afLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
