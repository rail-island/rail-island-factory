// The Shinkansen 100 series on the series kit's cars (shinkansen.ts): the rounded cone of a nose of
// shinkansen100Nose.ts, the cars of shinkansen100Car.ts, the paints here. Two trains: the JNR ivory and blue
// of set X2 (123-1, preserved) and JR West's last grey and green on set K55 (121-5055). See
// docs/models/shinkansen.md, "The 100 series".

import type { MaterialSpec } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, JOIN } from "./shinkansen100Shape.ts";
import { BANDS, drawS100Nose, NOSE_K55, NOSE_X2, type NoseKind } from "./shinkansen100Nose.ts";
import { BELLOWS, BOGIE, carFittings100, DISTANT_FOOT, DOOR_GLASS, DOOR_Y, drawBogie100, drawPantograph100, type Kind100, KIND_K55, KIND_X2, layoutOf, PANTOGRAPH_D, pantographShields, WINDOW_Y } from "./shinkansen100Car.ts";

const { W, Y, S, C, lean, B, A } = BODY;
const MID = 25.0, SKIRT = 0.98;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (kind: NoseKind): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.98, y: [3.27, 3.72] },
  fittings: (m, n) => drawS100Nose(m, (d) => n.s.e * (n.s.xTip - d), kind),
  // the distant model's nose: the skirt, the round cone, the screen and the cab's roof
  lodBands: [[0, SKIRT, "skirtG"], [SKIRT, 9, "body"]],
  lod: { profile: [[0.24, 0.45], [SKIRT, 0.62], [1.4, 0], [2.08, 0.6], [2.6, 1.6], [3.24, 3.1], [3.78, 3.78], [C, 5.2]], corner: [[0.24, 1.0], [SKIRT, 1.0], [1.4, 1.5], [2.08, 1.3], [2.6, 1.0], [3.24, 0.65], [C, 0.6]], cornerDepth: [[0.24, 1.5], [SKIRT, 1.9], [1.4, 2.6], [2.08, 2.6], [2.6, 2.2], [3.24, 1.6], [3.78, 1.2], [C, 0.3]], rows: [0.24, SKIRT, 1.4, 2.08, 2.6, 3.24, 3.78, C] },
});

const livery = (title: string, number: string, bands: ShinkansenLivery["bands"], own: Record<string, MaterialSpec>): ShinkansenLivery => ({
  title, number, bands, roof: "roofG", skirt: "skirtG",
  palette: {
    lampHead: { color: "#fffbee", roughness: 0.12, lamp: { role: "head" } }, lampTail: { color: "#8a1a1c", roughness: 0.2, lamp: { role: "tail" } },
    lampRim: c("#c9cbca", 0.25), slot: c("#1f2224", 0.7), display: c("#30363c", 0.25), signPlate: c("#e9e8e2", 0.45), sign: c("#2b2d30", 0.45), rail: c("#c6c9ca", 0.3),
    wiperArm: c("#17191b", 0.5), darkText: c("#3a3b3e", 0.5), jrMark: c("#2f6fb4", 0.45),
    under: c("#26282a", 0.85), bogieFrame: c("#6f7274", 0.6), axleBox: c("#595c5f", 0.6), rubberSpring: c("#1b1c1e", 0.9), damper: c("#9a9da0", 0.45), brakeDisc: c("#6a655c", 0.6), tread: c("#4c4a46", 0.5),
    damperTube: c("#3f4244", 0.6), damperBox: c("#2b2d2f", 0.7), cover: c("#77716a", 0.65), gear: c("#5b5854", 0.7), louvreFrame: c("#1d1f21", 0.75), bellows: c("#2c2f32", 0.85), guard: c("#57483c", 0.8),
    ...own,
  },
});
const JNR = livery("JNR ivory, blue", "123-1", [[0, BANDS.line[0], "body"], [BANDS.line[0], BANDS.line[1], "blue"], [BANDS.line[1], BANDS.blue[0], "body"], [BANDS.blue[0], BANDS.blue[1], "blue"], [BANDS.blue[1], 9, "body"]], {
  body: c("#efeee8", 0.35), blue: c("#1b4a92", 0.4), roofG: c("#e6e5de", 0.5), roofPlate: c("#d3d2ca", 0.6), skirtG: c("#1a55a8", 0.35), bolt: c("#174a94", 0.4),
  cabGlass: { color: "#6b8a84", metallic: 0.3, roughness: 0.07, glass: true }, sideGlass: { color: "#26374a", metallic: 0.25, roughness: 0.06, glass: true }, glass: { color: "#26333d", metallic: 0.3, roughness: 0.07, glass: true }, lampPane: { color: "#3b3733", metallic: 0.35, roughness: 0.1, glass: true },
  cabFrame: c("#b9bdbd", 0.35), paneRim: c("#24406e", 0.4), rubber: c("#a9acab", 0.5), mark: c("#bfe9dc", 0.4), seam: c("#aeaea8", 0.5), doorSeam: c("#c3c5c3", 0.4), sill: c("#b7b9b9", 0.4), lip: c("#a2a5a4", 0.5), fin: c("#dedcd4", 0.5), shield: c("#e4e2da", 0.45),
});
const WEST = livery("JR West green", "121-5055", [[0, BANDS.green[0], "body"], [BANDS.green[0], BANDS.green[1], "green"], [BANDS.grey[0], BANDS.grey[1], "dark"], [BANDS.grey[1], 9, "body"]], {
  body: c("#d3d6d6", 0.38), dark: c("#4b5053", 0.45), green: c("#86bd3a", 0.4), roofG: c("#c6c9ca", 0.55), roofPlate: c("#b4b7b7", 0.6), skirtG: c("#7c858a", 0.4), bolt: c("#656d72", 0.5),
  cabGlass: { color: "#3c4a4c", metallic: 0.3, roughness: 0.07, glass: true }, sideGlass: { color: "#34434e", metallic: 0.25, roughness: 0.06, glass: true }, glass: { color: "#50626a", metallic: 0.3, roughness: 0.07, glass: true }, lampPane: { color: "#34302d", metallic: 0.35, roughness: 0.1, glass: true },
  cabFrame: c("#5e6466", 0.4), paneRim: c("#33383a", 0.4), rubber: c("#26292b", 0.5), mark: c("#e3e6e4", 0.4), seam: c("#969a9b", 0.5), doorSeam: c("#7d8284", 0.45), sill: c("#9c9fa0", 0.4), lip: c("#7f8486", 0.5), fin: c("#c2c5c5", 0.5), shield: c("#bfc2c2", 0.45),
});

const series = (nose: NoseKind, kind: Kind100): ShinkansenSeries => ({
  // the end cars 26.05 m from the tip to the coupling plane, the others 25.0 m
  endLength: 26.05, midLength: MID, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(nose), bodyStep: 3,
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 1.665, pitch: 2.08, windowFrameMat: "paneRim", windowCornerR: 0.12,
  door: [DOOR_Y[0], DOOR_Y[1], DOOR_GLASS[0], DOOR_GLASS[1]], doorW: 0.79, doorGlassW: 0.27, doorGlassR: 0.08, noDoorStep: true,
  layout: { end: layoutOf(kind.end), middle: layoutOf(kind.middle) }, rearEnd: { layout: layoutOf(kind.rear) },
  // 17.5 m bogie centres, the leading bogie under the nose, the rear one 3.75 m from the inner coupling plane
  endBogies: [4.8 - JOIN, 22.3 - JOIN], bogieCentres: 17.5, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie: drawBogie100, wholeSkirt: true,
  fittings: (m, _b, X, car) => carFittings100(m, X, car, kind),
  // a pantograph on the car next to each end car, at the joint between them
  pantographsBesideEnds: true, pantographAt: PANTOGRAPH_D, pantographSeat: C + 0.02, drawPantograph: drawPantograph100, pantographFittings: (m, x) => pantographShields(m, x, 1),
  middleCarAt: (n, k) => (n > 3 && k === n - 2 ? { pantographAt: MID - 0.5 - PANTOGRAPH_D, pantographFittings: (m, x) => pantographShields(m, x, -1) } : undefined),
  jointShroudProfile: BELLOWS, ownNumbers: true,
  liveries: { jnr: JNR, jrWest: WEST },
  weight: { end: 57, middle: 56 }, power: 920, maxspeed: 230,
});
export const S100 = series(NOSE_X2, KIND_X2);
const S100_WEST = series(NOSE_K55, KIND_K55);
const west = (v?: ParamValues): boolean => v !== undefined && v.livery === "jrWest";
/** The series drawn for a livery. */
export const s100Of = (v?: ParamValues): ShinkansenSeries => (west(v) ? S100_WEST : S100);
/** The distant model: its section goes down to the aprons' edge, its bellows a plain outline. */
const distant = (s: ShinkansenSeries): ShinkansenSeries => ({
  ...s, jointShroudProfile: [[1.2, 0.96], [1.2, 3.3], [0.75, 3.55], [-0.75, 3.55], [-1.2, 3.3], [-1.2, 0.96]],
  B: DISTANT_FOOT.B, A: DISTANT_FOOT.A, tiltSection: { wa: DISTANT_FOOT.wa, wl: DISTANT_FOOT.wl, roofPower: BODY.roofPower },
});
const DISTANT = distant(S100), DISTANT_WEST = distant(S100_WEST);
export const s100DistantOf = (v?: ParamValues): ShinkansenSeries => (west(v) ? DISTANT_WEST : DISTANT);
