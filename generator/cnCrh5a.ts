// The CRH5A (Alstom / CNR Changchun, from the Pendolino ETR 600 family) on the series kit's cars
// (shinkansen.ts): the nose - the bulbous coupler cover, the short broad lamps curving up from it, the
// dark canopy with its round foot, the open bay behind the skirt - in cnCrh5aNose.ts, the roof,
// skirts and lettering in cnCrh5aCar.ts, the paint and the train here. Measured on the photographs in
// assets/cr-crh5a/ (SOURCES.md); see docs/models/china-units.md, "The CRH5A's body".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawCrh5aNose, JOIN, NOSE_BOGIE, STRIPE } from "./cnCrh5aNose.ts";
import { carFittings, CREW_LEAF, DOOR, DOOR_SHAPES, END_DOORS, END_WINDOWS, MID_BODY, MID_DOORS, MID_WINDOWS, PANE_Y, PANTOGRAPH, SEAT } from "./cnCrh5aCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;
const NUMBER = "CRH5A-5043";

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
export const CRH5A_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 7.72, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.85, y: [2.45, 3.45] },
  fittings: (m, n) => drawCrh5aNose(m, (d) => n.s.e * (n.s.xTip - d), NUMBER),
  // the distant model's nose: the round coupler cover over the skirt, the long rising top on few rows
  lodBands: [[0, C, "white"]],
  lod: { profile: [[0.41, 0.85], [0.7, 0.14], [1.1, 0], [1.4, 0.3], [1.85, 1.1], [2.4, 2.1], [2.95, 3.3], [3.5, 4.75], [C, JOIN]], corner: [[0.41, 1.1], [1.1, 1.45], [C, 1.35]], cornerDepth: [[0.41, 2.4], [1.1, 3.4], [1.85, 4], [2.4, 3.8], [2.95, 3], [3.5, 1.9], [C, 0.02]], rows: [0.41, 0.7, 1.1, 1.4, 1.85, 2.4, 2.95, 3.5, C] },
};

/** Unit CRH5A-5043's livery: white all over, the CRH blue stripe under the windows, slate glass. */
const LIVERY: ShinkansenLivery = {
  title: "CRH blue", number: NUMBER,
  palette: {
    white: c("#f0f1ef"), blue: c("#1f4f9f"), roofG: c("#d9dcdc", 0.55), cabMask: c("#15181b", 0.3), rubber: c("#1b1f24", 0.5),
    glass: { color: "#3d4852", metallic: 0.3, roughness: 0.1, glass: true }, cabGlass: { color: "#36414a", metallic: 0.3, roughness: 0.1, glass: true }, screen: { color: "#4b5d6b", metallic: 0.25, roughness: 0.1, glass: true },
    lens: { color: "#8b969d", metallic: 0.3, roughness: 0.12, glass: true }, roofLight: { color: "#6f8590", metallic: 0.25, roughness: 0.12, glass: true }, lampBowl: { color: "#aeb9bf", metallic: 0.5, roughness: 0.15, glass: true },
    lampRim: c("#1b1e21", 0.3), seam: c("#a3a8aa", 0.5), darkSeam: c("#5a5f63", 0.5), hollow: c("#1b1d20", 0.8), slot: c("#3f4448", 0.6), rib: c("#9a9c96", 0.7), gutter: c("#8f9496", 0.6), rail: c("#7f8689", 0.4), display: c("#0f1114", 0.3), classRed: c("#b3262b", 0.5),
    louvreDark: c("#4d5052", 0.7), slat: c("#b3b8bc", 0.6), well: c("#7a7c7a", 0.8), resistor: c("#6f7273", 0.65), insulatorRed: c("#9b2f2a", 0.5), insulator: c("#9b2f2a", 0.5), bogie: c("#4a4540", 0.7), spring: c("#3a3734", 0.8), wheel: c("#5d554e", 0.55), wiperArm: c("#15171a", 0.5), lettering: c("#33383d"), bellows: c("#8a8c89", 0.8), under: c("#25272a", 0.85),
  },
  // the stripe is drawn by the cars' fittings, which end it short of the doors; the distant model paints its own
  bands: [[0, 9, "white"]],
  roof: "roofG", skirt: "white", leafShapes: [...DOOR_SHAPES], endCarLeafShapes: [...CREW_LEAF, ...DOOR_SHAPES.map((l) => ({ ...l, door: 1 }))],
};

const middle = (k: number, roof: "pantograph" | "beside" | "middle", turned = false, boxes = false): Partial<ShinkansenSeries> => ({ fittings: (m, _b, X, car) => carFittings(m, X, car, roof, turned, boxes, k + 1) });
export const CRH5A: ShinkansenSeries = {
  // 3.2 m wide, its sides leaning in over the waist; 3.95 m at the crown between the fairings, 4.27 m over them
  endLength: 27.6, midLength: 25.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CRH5A_FACE,
  // single plug doors with an oval window; panes with round corners in dark rims
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.33, pitch: 1.883, windowFrameMat: "rubber", windowCornerR: 0.1,
  door: DOOR, doorW: 0.97, doorGlassW: 0.3, doorGlassR: 0.12, noDoorStep: true,
  layout: {
    // the end car: the crew's door, a narrow pane, seven windows, the passenger door at the car's end
    end: { doors: [[...END_DOORS[0]!, 1], [...END_DOORS[1]!, -1]], windows: END_WINDOWS },
    // the intermediate cars: a door at each end, a narrow pane, nine windows, the blank side toward the rear
    middle: { doors: [[...MID_DOORS[0]!, 1], [...MID_DOORS[1]!, -1]], windows: MID_WINDOWS },
  },
  numberAt: [0, 0, 0], endNumberOnly: true,
  endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE + 19.0 - JOIN], midBogies: [2.75, MID_BODY - 2.75],
  bogieCentres: 19.0, wheelR: 0.445, wheelbase: 2.7, wholeSkirt: true,
  jointShroudProfile: [[1.1, 1.15], [1.24, 1.6], [1.22, 2.9], [1.05, 3.4], [0.7, 3.66], [0, 3.76], [-0.7, 3.66], [-1.05, 3.4], [-1.22, 2.9], [-1.24, 1.6], [-1.1, 1.15]],
  // single-arm pantographs on the third car and the third from last, at their ends toward the train's middle (5006 from above), only the front one raised
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : n < 6 ? [{ k: 2 }] : [{ k: 2 }, { k: n - 3, lowered: true }]),
  pantographAt: PANTOGRAPH, pantographSeat: SEAT, pantographKneeForward: true,
  fittings: (m, _b, X, car) => carFittings(m, X, car, car.end ? "end" : "pantograph"),
  middleCarAt: (n, k) => {
    if (n <= 3 || k === 2) return undefined;
    if (n >= 6 && k === n - 3) return { pantographAt: MID_BODY - PANTOGRAPH, pantographKneeForward: false, ...middle(k, "pantograph", true) };
    if (k === 1 || (n >= 6 && k === n - 2)) return middle(k, "beside", k >= n / 2);
    // the cars between the pantograph cars stand with their wells toward them, two camera boxes at that end
    return middle(k, "middle", k < n / 2 || n < 6, true);
  },
  liveries: { crh: LIVERY },
  // 451 t the eight cars, 5,500 kW from five motor cars
  weight: { end: 58, middle: 55 }, power: 1100, maxspeed: 250,
};

/** Two end cars back to back have no pantograph car: the rear one's stands on its roof's lids behind the resistor's well. */
const PAIR: ShinkansenSeries = { ...CRH5A, pantographAt: 21.0 - JOIN, pantographSeat: BODY.top - 0.01 };
export const crh5a = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeries(v?.cars === "2" ? PAIR : CRH5A, params, v);

/** The distant model: its section goes down to the skirts' edge and up to the fairings' top. */
const DISTANT: ShinkansenSeries = {
  ...CRH5A, jointShroudProfile: [[1.2, 0.8], [1.1, 3.5], [-1.1, 3.5], [-1.2, 0.8]],
  B: 0.41, A: 0.85, C: BODY.top - 0.06, tiltSection: { wa: 0.88, wl: 0.79, roofPower: 2.4 },
  cabFace: { ...CRH5A_FACE, lod: { ...CRH5A_FACE.lod!, profile: CRH5A_FACE.lod!.profile!.map(([y, d]) => [y === C ? BODY.top - 0.06 : y, d]), rows: CRH5A_FACE.lod!.rows!.map((y) => (y === C ? BODY.top - 0.06 : y)) } },
  liveries: { crh: { ...LIVERY, bands: [[0, STRIPE[0], "white"], [STRIPE[0], STRIPE[1], "blue"], [STRIPE[1], 9, "white"]] } },
};
export const crh5aLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
