// The Fuxing CR450BF (CRRC Changchun, the "Light of Technology" prototype CR450BF-0501 unveiled in
// December 2024) on the series kit's cars (shinkansen.ts): the nose of cnCr450bfNose.ts, the
// skirts, fittings and bogies of cnCr450bfCar.ts, the paint here. Narrowed from its real 3.36 m to
// the Shinkansen gauge. Measured on the photographs in assets/cr-cr450bf/ (SOURCES.md); see
// docs/models/china-units-2.md, "The CR450BF's body".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawCr450bfNose, HEM, JOIN, NOSE_BOGIE } from "./cnCr450bfNose.ts";
import { BOGIE, carFittings, DOOR_LINES, DOOR_Y, drawBogie, END_DOOR, END_WINDOWS, MID_DOORS, MID_WINDOWS, pantographGear } from "./cnCr450bfCar.ts";

/** The end car over its couplers (211.4 m for eight cars: 2 x 28.75 + 6 x 25.65) and an intermediate car. */
const END_LENGTH = 28.75;
const MID_LENGTH = 25.65;
const { W, Y, S, C, lean, B, A } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.9, y: [2.35, 3.2] },
  fittings: (m, n) => drawCr450bfNose(m, (d) => n.s.e * (n.s.xTip - d)),
  // the distant model's nose: the rounded tip, the long rising top on few rows, the canopy over the lower body
  lodBands: [[0, 0.95, "gunmetal"], [0.95, 1.6, "silver"], [1.6, 9, "canopy"]],
  lod: { profile: [[HEM[3]![0], 2.0], [0.6, 0.45], [0.99, 0], [1.6, 1.05], [2.3, 3.15], [3.2, 5.9], [3.65, 7.9], [C, JOIN]], corner: [[HEM[3]![0], 1.1], [C, 1.0]], cornerDepth: [[HEM[3]![0], 4.0], [0.99, 5.6], [2.3, 5.0], [3.2, 3.6], [3.65, 1.9], [C, 0.02]], rows: [HEM[3]![0], 0.6, 0.99, 1.6, 2.3, 3.2, 3.65, C] },
};

const SILVER: MaterialSpec = { color: "#c9cdd1", metallic: 0.5, roughness: 0.3 };
const GUNMETAL: MaterialSpec = { color: "#4b4f55", metallic: 0.5, roughness: 0.32 };
/** The canopy: dark navy glass over the whole upper nose (near black in shade, blue under the sky). */
const CANOPY: MaterialSpec = { color: "#152036", metallic: 0.35, roughness: 0.12, glass: true };
/** The charcoal window band and the red stripe under it. */
const RED: readonly [number, number] = [1.63, 1.755];
const BAND_TOP = 2.76;

export const CR450BF_LIVERY: ShinkansenLivery = {
  title: "Light of Technology", number: "CR450BF-0501",
  palette: {
    silver: SILVER, silverLow: { color: "#b3b8be", metallic: 0.5, roughness: 0.32 }, gunmetal: GUNMETAL, ledge: c("#d9dcdf", 0.35), band: c("#26292e", 0.25), red: c("#c8102e", 0.35),
    canopy: CANOPY, screenGlass: { color: "#1d2d45", metallic: 0.35, roughness: 0.08, glass: true }, clearPane: { color: "#47637e", metallic: 0.35, roughness: 0.06, glass: true }, crownLamp: { color: "#6f8296", metallic: 0.3, roughness: 0.1, glass: true },
    cabGlass: { color: "#10161c", metallic: 0.35, roughness: 0.08, glass: true }, glass: { color: "#1a232b", metallic: 0.35, roughness: 0.1, glass: true },
    screenRim: c("#6a6154", 0.4), paneRim: c("#8f959b", 0.4), lampHead: { color: "#e9edf4", roughness: 0.15, lamp: { role: "head" } }, lampCore: c("#8fa0b4", 0.15),
    gold: { color: "#d6a83c", metallic: 0.7, roughness: 0.3 }, seam: c("#6e7379", 0.45), roofSeam: c("#a9aeb3", 0.5), skirtSeam: c("#33363b", 0.5), slot: c("#17191c", 0.6), grille: c("#2b2826", 0.7), grilleSlat: c("#4a4541", 0.6), display: c("#1c2126", 0.25),
    markRed: c("#d0202e"), markYellow: c("#e6cf2a"), wiperArm: c("#101214", 0.5), aerial: c("#b9bdc1", 0.45), roofG: { color: "#c9cdd1", metallic: 0.45, roughness: 0.36 }, white: c("#fbfbfa"), bellows: c("#9b9486", 0.75), lettering: c("#2a2d32"),
    under: c("#23262a", 0.85), bogieFrame: c("#4a4f55", 0.7), axleBox: c("#5b6066", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#6a7480", 0.5), brakeDisc: c("#5d5850", 0.6), tread: c("#45433f", 0.5), insulator: c("#8d4a36", 0.5),
  },
  // the gunmetal skirts under the ledge, silver, the red stripe on its dark line, the charcoal window band, silver up to the roof
  bands: [[0, 1.6, "silverLow"], [1.6, RED[0], "band"], [RED[0], RED[1], "red"], [RED[1], BAND_TOP, "band"], [BAND_TOP, 9, "silver"]],
  leafShapes: DOOR_LINES,
  roof: "roofG", skirt: "gunmetal",
  lodSides: [[0, 0.96, "gunmetal"], [0.96, 1.6, "silver"], [1.6, 1.76, "red"], [1.76, BAND_TOP, "band"], [BAND_TOP, 9, "silver"]],
};

/** The pantographs on cars 3 and 6 of eight (the trailers), only the rear one raised; a shorter train's on the third from its end and the third car. */
const panSlots = (n: number): Array<{ k: number; lowered?: boolean }> => {
  const rear = Math.max(1, n - 3);
  return rear > 2 ? [{ k: 2, lowered: true }, { k: rear }] : [{ k: rear }];
};

export const CR450BF: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // plug doors with a tall oval window; the windows in thin rims in the dark band
  windows: [[1.92, 2.68]], windowW: 1.4, pitch: 2.0, windowFrameMat: "paneRim", windowCornerR: 0.09,
  door: [DOOR_Y[0], DOOR_Y[1], 2.02, 2.82], doorW: 1.05, doorGlassW: 0.34, doorGlassR: 0.17,
  layout: {
    end: { doors: [[...END_DOOR, -1]], windows: END_WINDOWS },
    middle: { doors: [[...MID_DOORS[0]!, 1], [...MID_DOORS[1]!, -1]], windows: MID_WINDOWS },
  },
  // behind the end car's crew door, behind an intermediate car's front door
  numberAt: [-8.74, 1.3, 0.125],
  // 17.5 m bogie centres, 920 mm wheels behind the full skirts; the end car's leading bogie 7 m behind the tip
  endBogies: [NOSE_BOGIE - JOIN, 24.8 - JOIN], bogieCentres: 17.5, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  // the ribbed bellows close the whole section, flush with the sides
  jointShroudProfile: [[1.27, 0.24], [1.34, 0.31], [1.51, 0.56], [1.58, 1.0], [1.59, 1.5], [1.55, 2.98], [1.44, 3.36], [1.1, 3.64], [0.6, 3.79], [0, 3.83], [-0.6, 3.79], [-1.1, 3.64], [-1.44, 3.36], [-1.55, 2.98], [-1.59, 1.5], [-1.58, 1.0], [-1.51, 0.56], [-1.34, 0.31], [-1.27, 0.24]],
  pantographSlots: panSlots, pantographFittings: pantographGear,
  fittings: (m, _b, X, car) => carFittings(m, X, car),
  liveries: { tech: CR450BF_LIVERY },
  // the CR400BF's 52 / 50 t less the 10 % CRRC quotes; 16 permanent-magnet motors, about 10.4 MW
  weight: { end: 47, middle: 45 }, power: 1300, maxspeed: 400,
};

/** The distant model: its section goes down to the skirts' edge, over the bogies; its bellows a plain outline, so eight cars fit. */
const DISTANT: ShinkansenSeries = {
  ...CR450BF, jointShroudProfile: [[1.45, 0.4], [1.5, 2.98], [0.9, 3.7], [-0.9, 3.7], [-1.5, 2.98], [-1.45, 0.4]],
  B: HEM[3]![0], A: HEM[1]![0], tiltSection: { wa: HEM[1]![1] / W, wl: HEM[3]![1] / W, roofPower: BODY.roofPower },
};
export const cr450bfLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
