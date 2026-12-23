// The CRH380CL (CNR Changchun, 2012), the 16-car 380 km/h train on the Velaro CN's running gear with a
// nose of its own (designed with Hitachi), on the series kit's cars (shinkansen.ts): the nose of
// cnCrh380clNose.ts, the skirts, roof and lettering of cnCrh380clCar.ts, the paint here. Measured on
// the photographs in assets/cr-crh380cl/ (SOURCES.md); see docs/models/china-units-2.md, "The CRH380CL's body".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { CRH3C, CRH_LIVERY } from "./cnCrh3c.ts";
import { drawBogie } from "./cnCr450bfCar.ts";
import { BODY, drawCrh380clNose, JOIN, NOSE_BOGIE } from "./cnCrh380clNose.ts";
import { BAND, carFittings, DOOR, DOOR_OVAL, END_DOOR, END_WINDOWS, MID_BODY, MID_DOORS, MID_WINDOWS, PANE_Y, PANTOGRAPH, SIDE_FIELDS } from "./cnCrh380clCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;
const NUMBER = "CRH380CL-5603";

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 10.27, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.85, y: [2.2, 3.4] },
  fittings: (m, n) => drawCrh380clNose(m, (d) => n.s.e * (n.s.xTip - d), NUMBER),
  // the distant model's nose: the round tip over the swept skirt, the long rising top on few rows
  lodBands: [[0, C, "white"]],
  lod: { profile: [[0.3, 1.1], [0.6, 0.35], [1.02, 0], [1.65, 0.55], [2.2, 1.3], [2.85, 2.75], [3.42, 5.15], [3.75, 7.2], [C, JOIN]], corner: [[0.3, 1.1], [1.02, 1.4], [C, 1.3]], cornerDepth: [[0.3, 3], [1.02, 5.2], [2.2, 5.6], [2.85, 5], [3.42, 3.4], [3.75, 1.8], [C, 0.02]], rows: [0.3, 0.6, 1.02, 1.65, 2.2, 2.85, 3.42, 3.75, C] },
};

/** The CRH livery on the CRH380CL; unit CRH380CL-5603 (photo-crh380cl-5603). */
const CRH380CL_LIVERY: ShinkansenLivery = {
  title: CRH_LIVERY.title, number: NUMBER,
  palette: {
    ...CRH_LIVERY.palette,
    canopy: { color: "#16233a", metallic: 0.35, roughness: 0.12, glass: true }, screen: { color: "#4b606c", metallic: 0.25, roughness: 0.1, glass: true },
    cabGlass: { color: "#2a333b", metallic: 0.3, roughness: 0.1, glass: true }, glass: { color: "#2a333b", metallic: 0.3, roughness: 0.1, glass: true },
    darkField: c("#1c1f23", 0.3), roofG: c("#e6e9ea", 0.5), grille: c("#b1b6b9", 0.4), slat: c("#7b8184", 0.5), lampRim: c("#17191c", 0.3), hatchSeam: c("#4b4f52", 0.5), seam: c("#9da2a5", 0.5),
    louvreDark: c("#3a3633", 0.7), panelDark: c("#4d443c", 0.7), display: c("#2c353d", 0.25), displayText: c("#d9762b", 0.5), wheel: c("#6d635a", 0.55), steel: c("#77706a", 0.5), wiperArm: c("#15171a", 0.5), insulatorRed: c("#a3302b", 0.5), bellows: c("#d6cbab", 0.75), lettering: c("#24272b"),
    under: c("#23262a", 0.85), bogieFrame: c("#5a5049", 0.7), axleBox: c("#6b5f56", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#7c6d62", 0.5), brakeDisc: c("#5d5850", 0.6), tread: c("#45433f", 0.5),
  },
  bands: [[0, BAND[0], "white"], [BAND[0], BAND[1], "blue"], [BAND[1], 9, "white"]],
  sideFields: SIDE_FIELDS, leafShapes: [DOOR_OVAL],
  roof: "roofG", skirt: "white",
  // far away the window field stands straight on the blue band: one edge less
  lodSides: [[0, BAND[0], "white"], [BAND[0], BAND[1], "blue"], [BAND[1], 2.835, "darkField"], [2.835, 9, "white"]],
};

export const CRH380CL: ShinkansenSeries = {
  // 27.525 m end cars; 3.265 m wide in China, drawn at the UIC gauge's 3.1 m; 3.89 m high
  endLength: CRH3C.endLength + 1.85, midLength: CRH3C.midLength, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // plug doors with a tall oval window; the panes in their dark field
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.5, pitch: 2.1, windowFrameMat: "darkField", windowCornerR: 0.07,
  door: DOOR, doorW: 1.165, doorGlassW: 0.3, doorGlassR: 0.12,
  layout: {
    end: { doors: [[...END_DOOR, 1]], windows: END_WINDOWS },
    middle: { doors: [[...MID_DOORS[0]!, 1], [...MID_DOORS[1]!, -1]], windows: MID_WINDOWS },
  },
  // the small unit number low on the sides toward the cars' rear ends
  numberAt: [5.6, 1.3, 0.09],
  endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE - JOIN + CRH3C.bogieCentres], bogieCentres: CRH3C.bogieCentres, wheelR: CRH3C.wheelR, wheelbase: CRH3C.wheelbase, drawBogie, wholeSkirt: true,
  // the pale fairing round the joints, flush with the sides
  jointShroudProfile: [[1.44, 1.0], [1.5, 1.4], [1.45, 2.88], [1.3, 3.36], [0.95, 3.68], [0.5, 3.82], [0, 3.84], [-0.5, 3.82], [-0.95, 3.68], [-1.3, 3.36], [-1.45, 2.88], [-1.5, 1.4], [-1.44, 1.0]],
  // the single-arm pantographs on the second and the next-to-last car, knees toward the train's ends, only the front one raised
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : [{ k: 1 }, { k: n - 2, lowered: true }]),
  pantographAt: PANTOGRAPH, pantographKneeForward: true,
  fittings: (m, _b, X, car) => carFittings(m, X, car),
  middleCarAt: (n, k) => (k === 1 ? undefined : k === n - 2
    ? { pantographAt: MID_BODY - PANTOGRAPH, pantographKneeForward: false, fittings: (m, _b, X, car) => carFittings(m, X, car, true) }
    : { fittings: (m, _b, X, car) => carFittings(m, X, car, k >= n / 2, true) }),
  liveries: { crh: CRH380CL_LIVERY },
  // the 16-car train: 19,200 kW (eight motor cars, 8 x 4 x 600 kW), 380 km/h design, 350 km/h in service; drawn to 8 cars
  weight: { end: 58, middle: 52 }, power: 1200, maxspeed: 350,
};

/** Two end cars back to back have no dome car: the rear one's pantograph stands between its aerials, ahead of the air conditioning. */
const PAIR: ShinkansenSeries = { ...CRH380CL, pantographAt: 6.85 };
export const crh380cl = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeries(v?.cars === "2" ? PAIR : CRH380CL, params, v);

/** The distant model's dome, on the pantograph car's half away from its end. */
const DOME_LOD = (turned: boolean): { d: readonly [number, number]; hw: number; y: readonly [number, number]; mat: string } => ({ d: turned ? [MID_BODY - 19, MID_BODY - 12.5] : [12.5, 19], hw: 0.7, y: [3.75, 4.3], mat: "white" });
/** The distant model: its section goes down to the skirts' edge, over the bogies, and its shoulder stands at the window field's top. */
const DISTANT: ShinkansenSeries = {
  ...CRH380CL, jointShroudProfile: [[1.4, 0.45], [1.2, 3.55], [-1.2, 3.55], [-1.4, 0.45]],
  // the pantograph cars' domes, where the train's 500 triangles leave room for them
  lodMiddleRoofBlocks: [DOME_LOD(false)],
  middleCarAt: (n, k) => ({ lodMiddleRoofBlocks: n <= 6 && (k === 1 || k === n - 2) ? [DOME_LOD(k > 1)] : [] }),
  S: 2.835, lean: 0.969, B: 0.3, A: 0.79, tiltSection: { wa: 0.99, wl: 0.774, roofPower: 2.4 },
};
/** Eight cars keep their blue band and window field within 500 triangles by leaving out the joints' bellows. */
const DISTANT_LONG: ShinkansenSeries = { ...DISTANT, noGangways: true };
export const crh380clLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(v?.cars === "8" ? DISTANT_LONG : DISTANT, params, v);
