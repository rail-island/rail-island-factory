// The CRH380D (Bombardier Sifang (Qingdao), the Zefiro 380) on the series kit's cars (shinkansen.ts):
// the round convex nose of cnCrh380dNose.ts, the skirts, roof and lettering of cnCrh380dCar.ts, the
// paint and the running gear here. Measured on the photographs in assets/cr-crh380d/ (SOURCES.md); see
// docs/models/china-units-2.md, "The CRH380D's body". Published figures (china-emu.cn): end car
// 27.85 m, intermediate cars 26.6 m, 215.3 m for eight; 18.8 m bogie centres, 2.7 m wheelbase, 920 mm
// wheels; Mc Tp M T T M Tp Mc, the pantographs on cars 2 and 7. Narrowed from 3.36 m to the gauge.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { drawBogie } from "./cnCr450bfCar.ts";
import { BAND, BODY, JOIN, NOSE_BOGIE, PANE_Y, STRIPE } from "./cnCrh380dNose.ts";
import { BAND_END, carFittings, DOOR, END_BODY, LEAD, MID_DOORS, MID_WINDOWS, REAR } from "./cnCrh380dCar.ts";

type Band = readonly [number, number, string];
const { W, Y, S, C, lean, B, A } = BODY;
const NUMBER = "CRH380D-1501";

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and the car's fittings draw the nose. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 11.85, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.75, y: [2.15, 3.45] },
  lodBands: [[0, C, "white"]],
  lod: { profile: [[0.3, 0.5], [0.73, 0], [1.4, 0.42], [2.08, 1.69], [2.55, 2.89], [3.07, 4.41], [3.69, 6.25], [4.02, 8.4], [C, JOIN]], corner: [[0.3, 1.1], [0.73, 1.5], [C, 1.3]], cornerDepth: [[0.3, 2.6], [0.73, 3.6], [1.4, 4.2], [2.08, 4.4], [2.55, 4.4], [3.07, 3.8], [3.69, 2.6], [4.02, 1.2], [C, 0.02]], rows: [0.3, 0.73, 1.4, 2.08, 2.55, 3.07, 3.69, 4.02, C] },
};

const BANDS: Band[] = [[0, STRIPE[0], "white"], [STRIPE[0], STRIPE[1], "blue"], [STRIPE[1], BAND[0], "white"], [BAND[0], BAND[1], "darkField"], [BAND[1], 9, "white"]];
const glass = (color: string): { color: string; metallic: number; roughness: number; glass: true } => ({ color, metallic: 0.3, roughness: 0.1, glass: true });

/** The CRH livery on the CRH380D; unit CRH380D-1501. */
export const CRH380D_LIVERY: ShinkansenLivery = {
  title: "CRH blue", number: NUMBER,
  palette: {
    white: c("#eef0ef", 0.35), blue: c("#17419c", 0.35), darkField: c("#1a1c21", 0.3), cabMask: c("#121417", 0.25), panelBlack: c("#15181c", 0.2),
    border: c("#878e95", 0.35), cap: c("#a3a9ae", 0.35), roofG: c("#e9ebea", 0.4),
    canopy: glass("#1b232b"), screen: glass("#3c4b57"), cabGlass: glass("#20272d"), glass: glass("#252d34"),
    paneFrame: c("#4a4f55", 0.4), letterBlack: c("#17181b", 0.4), letterWhite: c("#f2f4f4", 0.4),
    lens: c("#c9d0d4", 0.15), ledLens: { ...c("#b9b7ad", 0.25), lamp: { role: "tail" } }, ledDot: { ...c("#fbf8ec", 0.2), lamp: { role: "tail" } },
    seam: c("#9ba0a3", 0.5), hatchSeam: c("#50555a", 0.5), seamDark: c("#2a2e33", 0.5),
    grille: c("#86694c", 0.6), grilleRim: c("#4b3b2c", 0.6), ventDark: c("#2b2e31", 0.7), display: c("#1c1f22", 0.25), displayText: c("#e0702a", 0.5),
    wiperArm: c("#141619", 0.5), wheel: c("#6d635a", 0.55), steel: c("#77706a", 0.5), bellows: c("#6d4f3b", 0.75), under: c("#212428", 0.85),
    bogieFrame: c("#5a5049", 0.7), axleBox: c("#6b5f56", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#a09a90", 0.5), brakeDisc: c("#5d5850", 0.6), tread: c("#45433f", 0.5),
  },
  bands: BANDS,
  // the end car's band ends behind the last window: white behind it, under the CRH mark
  sideFields: { end: [{ mat: "white", pts: [[BAND_END, BAND[0] - 0.004], [END_BODY - 0.008, BAND[0] - 0.004], [END_BODY - 0.008, BAND[1] + 0.004], [BAND_END, BAND[1] + 0.004]] }] },
  roof: "roofG", skirt: "white",
};

export const CRH380D: ShinkansenSeries = {
  endLength: 27.85, midLength: 26.6, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // the panes low in the narrow black band; plug doors with a window in the band
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.44, pitch: 1.97, windowFrameMat: "paneFrame", windowCornerR: 0.09,
  door: DOOR, doorW: 1.13, doorGlassW: 0.46, doorGlassR: 0.07, noDoorStep: true,
  // a train's two end cars differ: the leading one's door stands close behind the cab, the rear one's 2.3 m farther back
  layout: {
    end: { doors: [[...LEAD.door, 1]], windows: LEAD.windows },
    middle: { doors: [[...MID_DOORS[0]!, 1], [...MID_DOORS[1]!, -1]], windows: MID_WINDOWS },
  },
  rearEnd: { layout: { doors: [[...REAR.door, 1]], windows: REAR.windows } },
  // the small car number low on the sides
  numberAt: [3.2, 1.3, 0.08],
  endBogies: [NOSE_BOGIE - JOIN, 24.0 - JOIN], midBogies: [3.65, 22.45], bogieCentres: 18.8, wheelR: 0.46, wheelbase: 2.7, drawBogie: (m, xc) => drawBogie(m, xc, { half: 1.35 }), wholeSkirt: true,
  // the brown bellows close the whole section between the cars, a little inside the sides
  jointShroudProfile: [[1.44, 0.8], [1.56, 1.5], [1.49, 3.1], [1.36, 3.5], [1.05, 3.82], [0.55, 4], [0, 4.05], [-0.55, 4], [-1.05, 3.82], [-1.36, 3.5], [-1.49, 3.1], [-1.56, 1.5], [-1.44, 0.8]],
  // the pantographs on the Tp cars next to the end cars (cars 2 and 7 of eight), only the rear one raised
  pantographSlots: (n) => (n >= 4 ? [{ k: 1, lowered: true }, { k: n - 2 }] : n === 3 ? [{ k: 1 }] : []),
  fittings: (m, _b, X, car) => carFittings(m, X, car, NUMBER),
  liveries: { crh: CRH380D_LIVERY },
  // 465.2 t empty for eight cars; 10,080 kW
  weight: { end: 60, middle: 57 }, power: 1260, maxspeed: 350,
};
export const crh380d = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeries(CRH380D, params, v);

/** The distant model: its section goes down to the skirts' edge, over the bogies, and its shoulder stands at the band's top. */
const DISTANT: ShinkansenSeries = {
  ...CRH380D, jointShroudProfile: [[1.4, 0.45], [1.2, 3.7], [-1.2, 3.7], [-1.4, 0.45]],
  S: BAND[1], lean: 0.965, B: 0.3, A: 0.79, tiltSection: { wa: 0.98, wl: 0.8, roofPower: 2.4 },
};
/** Eight cars keep their stripe and band within 500 triangles by leaving out the joints' bellows. */
const DISTANT_LONG: ShinkansenSeries = { ...DISTANT, noGangways: true };
export const crh380dLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(v?.cars === "8" ? DISTANT_LONG : DISTANT, params, v);
