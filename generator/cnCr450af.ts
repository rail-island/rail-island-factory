// The Fuxing CR450AF (CRRC Qingdao Sifang, the prototype CR450AF-0201 unveiled in December 2024) on
// the series kit's cars (shinkansen.ts): the nose of cnCr450afNose.ts, the skirts, fittings and
// bogies of cnCr450afCar.ts, the paint here. Set to 211.35 m for eight cars and 3.85 m of height,
// its real 3.36 m width narrowed to the Shinkansen gauge. Measured on the photographs in
// assets/cr-cr450af/ (SOURCES.md); see docs/models/china-units-2.md, "The CR450AF's body".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawCr450afNose, HEM, JOIN, NOSE_BOGIE, SIDES } from "./cnCr450afNose.ts";
import { BOGIE, carFittings, DOOR_SLASHES, DOOR_Y, drawBogie, END_DOOR, END_WINDOWS, MID_DOORS, MID_WINDOWS, pantographGear } from "./cnCr450afCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;
const NUMBER = "CR450AF-0201";

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
export const CR450AF_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.3, 3.2] },
  fittings: (m, n) => drawCr450afNose(m, (d) => n.s.e * (n.s.xTip - d), NUMBER),
  // the distant model's nose: the pointed cover, the long rise, the canopy over the silver flank
  lodBands: [[0, 0.75, "skirtG"], [0.75, 1.62, "silver"], [1.62, 9, "canopy"]],
  lod: { profile: [[HEM[3]![0], 2.0], [0.62, 0.62], [1.05, 0], [1.62, 0.95], [2.3, 2.38], [3.2, 4.7], [3.65, 6.9], [C, JOIN]], corner: [[HEM[3]![0], 1.1], [C, 1.0]], cornerDepth: [[HEM[3]![0], 3.6], [1.05, 5.0], [1.62, 5.4], [2.3, 5.0], [3.2, 4.0], [3.65, 2.1], [C, 0.02]], rows: [HEM[3]![0], 0.62, 1.05, 1.62, 2.3, 3.2, 3.65, C] },
};

const SILVER: MaterialSpec = { color: "#b9c0c8", metallic: 0.45, roughness: 0.3 };
const DARK: MaterialSpec = { color: "#141a26", metallic: 0.35, roughness: 0.12, glass: true };

export const CR450AF_LIVERY: ShinkansenLivery = {
  title: "Fuxing", number: NUMBER,
  palette: {
    silver: SILVER, silverShade: { color: "#9ba2aa", metallic: 0.45, roughness: 0.32 }, roofG: { color: "#c3c9ce", metallic: 0.4, roughness: 0.36 }, frameSilver: { color: "#cfd5db", metallic: 0.5, roughness: 0.25 }, red: c("#d11f2b", 0.32), redDeep: c("#b5192a", 0.32), orange: c("#ee5f22", 0.35), band: c("#34322f", 0.25),
    skirtG: c("#2e2c2a", 0.6), plough: { color: "#b0b7be", metallic: 0.45, roughness: 0.35 }, canopy: DARK,
    screenGlass: { color: "#2c3b4c", metallic: 0.35, roughness: 0.07, glass: true }, crownLamp: { color: "#566a7e", metallic: 0.3, roughness: 0.1, glass: true }, cabGlass: { color: "#0a0e13", metallic: 0.35, roughness: 0.08, glass: true }, glass: { color: "#171c21", metallic: 0.35, roughness: 0.1, glass: true },
    screenRim: c("#4a443e", 0.4), paneRim: c("#6f757b", 0.4), slat: c("#aebdca", 0.35), grille: c("#1d2024", 0.7), vent: c("#4d5257", 0.6), seam: c("#4d5359", 0.45), roofSeam: c("#a3a9af", 0.5), skirtSeam: c("#1c1b1a", 0.6), slot: c("#17191c", 0.6), display: c("#1c2a26", 0.25),
    lampLens: { color: "#24303c", metallic: 0.3, roughness: 0.08, glass: true }, lampHead: { color: "#f4f7fb", roughness: 0.15, lamp: { role: "head" } }, lampTail: { color: "#c23a42", roughness: 0.2, lamp: { role: "tail" } }, lampBed: c("#8996a2", 0.25),
    gold: { color: "#d6a62e", metallic: 0.6, roughness: 0.32 }, white: c("#fbfbfa"), lettering: c("#1d2024"), legend: c("#8b9198", 0.5), markYellow: c("#e0b32a"), wiperArm: c("#101214", 0.5), aerial: c("#aab0b6", 0.45), bellows: c("#a39d8f", 0.75),
    under: c("#1f2124", 0.85), bogieFrame: c("#4a4f55", 0.7), axleBox: c("#5b6066", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#6a7480", 0.5), brakeDisc: c("#5d5850", 0.6), tread: c("#34322f", 0.5), insulator: c("#8d4a36", 0.5),
  },
  // silver, the red and the orange line on their white hairline, the dark window band; the door leaves of the intermediate cars stand in its orange ends
  bands: [[0, SIDES.red[0], "silver"], [...SIDES.red, "red"], [...SIDES.orange, "orange"], [...SIDES.white, "white"], [...SIDES.band, "band"], [SIDES.band[1], 9, "silver"]],
  doors: [[0, SIDES.red[0], "silver"], [...SIDES.red, "red"], [...SIDES.orange, "orange"], [...SIDES.white, "white"], [...SIDES.band, "orange"], [SIDES.band[1], 9, "silver"]],
  endCarDoors: [[0, SIDES.red[0], "silver"], [...SIDES.red, "red"], [...SIDES.orange, "orange"], [...SIDES.white, "white"], [...SIDES.band, "band"], [SIDES.band[1], 9, "silver"]],
  leafShapes: DOOR_SLASHES,
  roof: "roofG", skirt: "silver",
  lodSides: [[0, 0.75, "skirtG"], [0.75, 1.62, "silver"], [1.62, 1.81, "red"], [1.81, SIDES.band[1], "band"], [SIDES.band[1], 9, "silver"]],
};

/** The pantographs on cars 3 and 6 of eight, only the rear one raised; a shorter train's on the third car and the third from its end. */
const panSlots = (n: number): Array<{ k: number; lowered?: boolean }> => {
  const rear = Math.max(1, n - 3);
  return rear > 2 ? [{ k: 2, lowered: true }, { k: rear }] : [{ k: rear }];
};

export const CR450AF: ShinkansenSeries = {
  // the end cars 28.725 m from the tip to the coupling plane, the others 25.65 m
  endLength: 28.725, midLength: 25.65, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CR450AF_FACE,
  // rounded panes in thin rims in the dark band; plug doors with a tall oval window
  windows: [[1.96, 2.67]], windowW: 1.35, pitch: 1.95, windowFrameMat: "paneRim", windowCornerR: 0.1,
  door: [DOOR_Y[0], DOOR_Y[1], 2.09, 2.86], doorW: 1.05, doorGlassW: 0.34, doorGlassR: 0.17,
  layout: {
    end: { doors: [[...END_DOOR, -1]], windows: END_WINDOWS },
    middle: { doors: [[...MID_DOORS[0]!, 1], [...MID_DOORS[1]!, -1]], windows: MID_WINDOWS },
  },
  // bogie centres 17.8 m, the end car's leading bogie 7 m behind the tip, all behind the closed skirts
  endBogies: [NOSE_BOGIE - JOIN, 24.8 - JOIN], midBogies: [3.67, 21.47], bogieCentres: 17.8, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  // the ribbed bellows close the whole section, just inside the sides
  jointShroudProfile: [[1.18, 0.22], [1.39, 0.45], [1.5, 0.75], [1.57, 1.0], [1.59, 1.3], [1.545, 2.95], [1.4, 3.42], [1.05, 3.68], [0.6, 3.79], [0, 3.825], [-0.6, 3.79], [-1.05, 3.68], [-1.4, 3.42], [-1.545, 2.95], [-1.59, 1.3], [-1.57, 1.0], [-1.5, 0.75], [-1.39, 0.45], [-1.18, 0.22]],
  numberAt: [2.4, 1.3, 0.07],
  pantographSlots: panSlots, pantographFittings: pantographGear,
  fittings: (m: MeshBuilder, _b, X, car) => carFittings(m, X, car),
  liveries: { fuxing: CR450AF_LIVERY },
  // about 13 t a axle on average (52 t a car), 12,000 kW for the train (four motor cars), 400 km/h in service
  weight: { end: 48, middle: 52 }, power: 1500, maxspeed: 400,
};

/** The distant model: its section goes down to the skirts' edge, over the bogies; its bellows a plain outline, so eight cars fit. */
const DISTANT: ShinkansenSeries = {
  ...CR450AF, jointShroudProfile: [[1.42, 0.4], [1.5, 2.95], [0.9, 3.7], [-0.9, 3.7], [-1.5, 2.95], [-1.42, 0.4]],
  B: HEM[3]![0], A: HEM[1]![0], tiltSection: { wa: HEM[1]![1] / W, wl: HEM[3]![1] / W, roofPower: BODY.roofPower },
};
export const cr450afLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
