// The Shinkansen 700 (JR Central) and the 923 "Doctor Yellow", the test train built on it, on the
// series kit's cars (shinkansen.ts): the duck-bill nose of shinkansen700Nose.ts, the doors, skirts,
// roof and bogies of shinkansen700Car.ts, the paints here. Measured on the photographs in
// assets/shinkansen-700/ (SOURCES.md); see docs/models/shinkansen.md, "The 700".

import type { MaterialSpec } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BANDS, BODY, CROWN, draw700Nose, HEM, JOIN, NOSE_700, NOSE_923, NOSE_BOGIE, type NoseKind } from "./shinkansen700Nose.ts";
import { BOGIE, carFittings, DOOR_Y, drawBogie, KIND_700, KIND_923, type Kind700, layoutOf, pantographCovers, PANTOGRAPH_SEAT, WINDOW_Y } from "./shinkansen700Car.ts";

const { W, Y, S, C, lean, B, A } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (kind: NoseKind): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 2.0, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [CROWN[0]![1], JOIN]], corner: [[B, 0.5], [CROWN[0]![1], 0.5]], rows: [B, CROWN[0]![1]],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.62, 3.1] },
  fittings: (m, n) => draw700Nose(m, (d) => n.s.e * (n.s.xTip - d), kind),
  // the distant model's nose: the grey lip, the broad bill, the cab's rise to the roof
  lodBands: [[0, 0.83, "skirtG"], [0.83, 9, "body"]],
  lod: { profile: [[HEM[2]![0], 0.8], [0.7, 0], [1.05, 0.34], [1.6, 1.55], [2.1, 3.0], [2.62, 4.05], [3.1, 5.2], [CROWN[0]![1], JOIN]], corner: [[HEM[2]![0], 0.9], [0.83, 1.0], [1.6, 0.9], [2.62, 0.95], [CROWN[0]![1], 0.9]], cornerDepth: [[HEM[2]![0], 1.6], [0.83, 1.9], [1.6, 3.6], [2.1, 3.6], [2.62, 2.9], [3.1, 1.9], [CROWN[0]![1], 0.02]], rows: [HEM[2]![0], 0.7, 0.83, 1.05, 1.6, 2.1, 2.62, 3.1, CROWN[0]![1]] },
});

const SIDES: ReadonlyArray<readonly [number, number, string]> = [[0, BANDS.thin[0], "body"], [BANDS.thin[0], BANDS.thin[1], "blue"], [BANDS.thin[1], BANDS.thick[0], "body"], [BANDS.thick[0], BANDS.thick[1], "blue"], [BANDS.thick[1], 9, "body"]];
const DARK_GLASS: MaterialSpec = { color: "#18202a", metallic: 0.2, roughness: 0.06, glass: true };
/** What both trains share; each livery adds its own paints. */
const livery = (title: string, number: string, own: Record<string, MaterialSpec>): ShinkansenLivery => ({
  title, number, bands: SIDES, roof: "roofG", skirt: "skirtG",
  palette: {
    s700Glass: DARK_GLASS, lampPane: { color: "#4b4642", metallic: 0.35, roughness: 0.12, glass: true }, lampRim: c("#2a2c2f", 0.4),
    lampHead: { color: "#fbf8ec", roughness: 0.12, lamp: { role: "head" } }, lampTail: { color: "#a01c1e", roughness: 0.2, lamp: { role: "tail" } },
    screenRim: c("#565a62", 0.45), paneRim: c("#34383d", 0.5), slot: c("#1d2023", 0.7), sign: c("#f2f3f1", 0.45), blueSign: c("#1f4b98", 0.45),
    mark: c("#cfe6df", 0.4), wiperArm: c("#1b1c1e", 0.5), lock: c("#8a8d90", 0.45), rail: c("#b7babb", 0.4), lettering: c("#55585b", 0.5), jrMark: c("#d8502c", 0.45),
    display: c("#59616a", 0.25), displayRed: c("#8f2b2c", 0.35), damperTube: c("#3f4244", 0.6), damperBox: c("#2b2d2f", 0.7), insulator: c("#7e8a86", 0.45),
    under: c("#26282a", 0.85), bogieFrame: c("#777b7e", 0.6), axleBox: c("#63676a", 0.6), rubberSpring: c("#1b1c1e", 0.9), damper: c("#9a9da0", 0.45), bandYellow: c("#e0b21c", 0.5), brakeDisc: c("#6a655c", 0.6), tread: c("#4c4a46", 0.5),
    ...own,
  },
});
const CENTRAL = livery("JR Central", "724-54", {
  body: c("#f3f3f0"), blue: c("#1c3f92"), roofG: c("#e4e4e0", 0.55), skirtG: c("#989b9c", 0.5), cover: c("#9c9ea0", 0.55), pod: c("#dcdcd8", 0.4),
  seam: c("#a9acad", 0.5), doorSeam: c("#9a9d9f", 0.5), rubber: c("#8f9294", 0.7), frame: c("#d6d7d5", 0.45), panelSeam: c("#66696b", 0.6), bolt: c("#6b6e70", 0.55), louvreFrame: c("#3a3b3c", 0.7), louvre: c("#747678", 0.6),
  glass: { color: "#2b3034", metallic: 0.3, roughness: 0.1, glass: true }, handle: c("#c4c6c5", 0.4), hood: c("#d3c8b2", 0.6), bellows: c("#4a4743", 0.85), fin: c("#e4e4e0", 0.5), cableCover: c("#c3b9a8", 0.6), panCover: c("#aca69c", 0.6), shield: c("#a9b1b8", 0.4),
});
const DOCTOR = livery("Doctor Yellow", "923-1", {
  body: c("#f6cf1a"), blue: c("#1b3f8a"), roofG: c("#e8c11c", 0.5), skirtG: c("#8a8e90", 0.5), cover: c("#97999b", 0.55), pod: c("#c9cccd", 0.4),
  seam: c("#9c8312", 0.5), doorSeam: c("#a88d14", 0.5), rubber: c("#9a8012", 0.7), frame: c("#dcb516", 0.45), panelSeam: c("#5d6062", 0.6), bolt: c("#63676a", 0.55), louvreFrame: c("#242628", 0.7), louvre: c("#5d6163", 0.6),
  // blinds drawn behind most of the test train's windows
  glass: { color: "#6f7773", metallic: 0.2, roughness: 0.15, glass: true }, handle: c("#c9a614", 0.4), hood: c("#bb8d16", 0.55), bellows: c("#574312", 0.85), fin: c("#dfe0dc", 0.5), shield: c("#a4acb4", 0.4),
});

const series = (nose: NoseKind, kind: Kind700): ShinkansenSeries => ({
  // 404.7 m for sixteen cars: the end cars 27.35 m from the tip to the coupling plane, the others 25.0 m
  endLength: 27.35, midLength: 25.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(nose), endCrown: CROWN, endCrownStep: 0.4, bodyStep: 3,
  // a row of windows for each side: the 923's differ
  windows: [[WINDOW_Y[0], WINDOW_Y[1]], [WINDOW_Y[0], WINDOW_Y[1]]], windowW: 0.68, pitch: 1.04, windowFrameMat: "paneRim", windowCornerR: 0.17,
  door: kind.doctor ? [DOOR_Y[0], DOOR_Y[1], 2.27, 2.875] : [DOOR_Y[0], DOOR_Y[1], 2.45, 3.05], doorW: 0.77, doorGlassW: 0.38, doorGlassR: 0.17,
  layout: { end: layoutOf(kind.end), middle: layoutOf(kind.middle) }, rearEnd: { layout: layoutOf(kind.rear) },
  // 17.5 m bogie centres, the leading bogie under the nose, the rear one 3.75 m from the inner coupling plane
  endBogies: [NOSE_BOGIE - JOIN, 23.6 - JOIN], bogieCentres: 17.5, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  fittings: (m, _b, X, car) => carFittings(m, X, car, kind, nose.mark),
  pantographAt: 17.6, pantographSeat: C + PANTOGRAPH_SEAT, pantographFittings: (m, x, crown) => pantographCovers(m, x, crown, kind),
  // the bellows close the whole section, a hand inside the hoods
  jointShroudProfile: [[1.45, 0.96], [1.53, 1.4], [1.47, 2.95], [1.36, 3.25], [1.05, 3.46], [0.5, 3.57], [0, 3.59], [-0.5, 3.57], [-1.05, 3.46], [-1.36, 3.25], [-1.47, 2.95], [-1.53, 1.4], [-1.45, 0.96]],
  // the small car number under the first window
  numberAt: [-6.7, 1.385, 0.075],
  liveries: { jrCentral: CENTRAL, doctorYellow: DOCTOR },
  weight: { end: 45, middle: 43 }, power: 1100, maxspeed: 285,
});
export const S700 = series(NOSE_700, KIND_700);
const S923 = series(NOSE_923, KIND_923);
/** The series drawn for a livery. */
export const s700Of = (v?: ParamValues): ShinkansenSeries => (v !== undefined && v.livery === "doctorYellow" ? S923 : S700);
/** The distant model: its section goes down to the skirts' edge, over the bogies; its bellows a plain outline. */
const distant = (s: ShinkansenSeries): ShinkansenSeries => ({
  ...s, jointShroudProfile: [[1.35, 0.4], [1.45, 2.95], [0.9, 3.5], [-0.9, 3.5], [-1.45, 2.95], [-1.35, 0.4]],
  B: HEM[2]![0], A: HEM[0]![0], tiltSection: { wa: HEM[0]![1] / W, wl: HEM[2]![1] / W, roofPower: BODY.roofPower },
});
const [DISTANT_700, DISTANT_923] = [distant(S700), distant(S923)];
export const s700DistantOf = (v?: ParamValues): ShinkansenSeries => (v !== undefined && v.livery === "doctorYellow" ? DISTANT_923 : DISTANT_700);
