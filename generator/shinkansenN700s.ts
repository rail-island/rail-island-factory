// The Shinkansen N700S on the series kit's cars (shinkansen.ts): the "dual supreme wing" nose of
// shinkansenN700sNose.ts, the doors, skirts and roof of shinkansenN700sCar.ts, the paints here. Two trains:
// JR Central's sixteen-car sets for the Tokaido and Sanyo lines (J30), and JR Kyushu's six-car "Kamome" sets
// for the Nishi Kyushu line (Y4). See docs/models/shinkansen.md, "The N700S".

import type { MaterialSpec } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, CROWN, JOIN, NOSE_BOGIE } from "./shinkansenN700sShape.ts";
import { BANDS, drawN700sNose, NOSE_J30, NOSE_Y4, type NoseKind } from "./shinkansenN700sNose.ts";
import { BELLOWS, BOGIE, carFittings, DISTANT_SKIRT, DOOR_GLASS, DOOR_Y, drawBogieN700s, drawPantographN700s, KIND_J30, KIND_Y4, type KindN700s, layoutOf, PANTOGRAPH_D, pantographCovers, WINDOW_W, WINDOW_Y } from "./shinkansenN700sCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;
const TOP = CROWN[0]![1], SKIRT = 0.91;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (kind: NoseKind): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [TOP, JOIN]], corner: [[B, 0.5], [TOP, 0.5]], rows: [B, TOP],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.35, 2.95] },
  ...(kind.kamome ? { lodPaint: [{ lat: [-0.95, 0.95] as const, y: [2.95, 3.35] as const, mat: "canopy" }] } : {}),
  fittings: (m, n) => drawN700sNose(m, (d) => n.s.e * (n.s.xTip - d), kind),
  // the distant model's nose: the skirt, the broad front, the bonnet and the canopy's rise to the roof
  lodBands: [[0, SKIRT, "skirtG"], [SKIRT, 9, "body"]],
  lod: { profile: [[0.24, 0.9], [SKIRT, 0], [1.6, 0.66], [2.0, 1.9], [2.35, 3.6], [2.95, 5.0], [TOP, JOIN]], corner: [[0.24, 1.1], [SKIRT, 1.1], [1.6, 0.9], [2.35, 0.95], [TOP, 0.9]], cornerDepth: [[0.24, 1.6], [SKIRT, 1.9], [1.6, 2.3], [2.0, 4.0], [2.35, 3.9], [2.95, 2.6], [TOP, 0.02]], rows: [0.24, SKIRT, 1.6, 2.0, 2.35, 2.95, TOP] },
});

const livery = (title: string, number: string, bands: ShinkansenLivery["bands"], own: Record<string, MaterialSpec>): ShinkansenLivery => ({
  title, number, bands,
  // the distant model goes down to the skirts' edge
  lodSides: [[0, SKIRT, "skirtG"], [SKIRT, bands[0]![1], "body"], ...bands.slice(1)],
  roof: "roofG", skirt: "skirtG",
  palette: {
    sideGlass: { color: "#14191f", metallic: 0.25, roughness: 0.06, glass: true }, glass: { color: "#23292e", metallic: 0.3, roughness: 0.08, glass: true },
    lampPane: { color: "#c3cac9", metallic: 0.35, roughness: 0.1, glass: true },
    lampHead: { color: "#fffbee", roughness: 0.12, lamp: { role: "head" } }, lampTail: { color: "#a01c1e", roughness: 0.2, lamp: { role: "tail" } },
    slot: c("#24272a", 0.7), paneRim: c("#2a2e32", 0.5), display: c("#30363c", 0.25), sill: c("#8f9294", 0.4), sign: c("#f4f4f1", 0.45), mark: c("#bfe9dc", 0.4), gold: c("#b8933f", 0.35),
    wiperArm: c("#17191b", 0.5), darkText: c("#4b4a4c", 0.5), whiteText: c("#f6f4f0", 0.45), jrMark: c("#d8502c", 0.45), noSmoking: c("#d9879a", 0.45),
    seam: c("#a5a9ac", 0.5), doorSeam: c("#9da1a4", 0.5), louvreFrame: c("#1d1f21", 0.75),
    under: c("#26282a", 0.85), bogieFrame: c("#777b7e", 0.6), axleBox: c("#63676a", 0.6), rubberSpring: c("#1b1c1e", 0.9), damper: c("#9a9da0", 0.45), brakeDisc: c("#6a655c", 0.6), tread: c("#4c4a46", 0.5),
    damperTube: c("#3f4244", 0.6), damperBox: c("#2b2d2f", 0.7), panCover: c("#e2d8ca", 0.55), shield: c("#efece6", 0.45), fin: c("#ece7de", 0.5),
    ...own,
  },
});
const CENTRAL = livery("JR Central", "J30", [[0, BANDS.thin[0], "body"], [BANDS.thin[0], BANDS.thin[1], "blue"], [BANDS.thin[1], BANDS.wide[0], "body"], [BANDS.wide[0], BANDS.wide[1], "blue"], [BANDS.wide[1], 9, "body"]], {
  body: c("#f3f4f3", 0.35), blue: c("#123c96"), roofG: c("#e6e4df", 0.5), roofPlate: c("#d9d2c8", 0.6), skirtG: c("#b4b8ba", 0.4), cover: c("#b0b3b4", 0.45), pod: c("#d5d7d7", 0.4),
  n7Glass: { color: "#2c636b", metallic: 0.35, roughness: 0.06, glass: true }, screenRim: c("#858d99", 0.4), lampRim: c("#3a3d40", 0.4), rubber: c("#a3a7a9", 0.6),
  panelSeam: c("#75797b", 0.6), bolt: c("#7d8183", 0.55), louvre: c("#8d8f8e", 0.55), signPlate: c("#1b438f", 0.45), hood: c("#ece7da", 0.55), bellows: c("#d8cdb6", 0.8),
});
const KAMOME = livery("JR Kyushu", "Y4", [[0, BANDS.red[0], "body"], [BANDS.red[0], 9, "body"]], {
  body: c("#f5f4f2", 0.32), red: c("#a81530", 0.4), ringRed: c("#9a3045", 0.45), roofG: c("#ebe8e3", 0.5), roofPlate: c("#dcd4c9", 0.6), skirtG: c("#c4102a", 0.35), cover: c("#b51428", 0.38), pod: c("#c4102a", 0.35),
  canopy: c("#14171b", 0.15), n7Glass: { color: "#122125", metallic: 0.3, roughness: 0.05, glass: true }, screenRim: c("#41474a", 0.35), lampRim: c("#111316", 0.3), rubber: c("#1f2328", 0.6), redLamp: c("#b3202c", 0.4), ink: c("#232225", 0.5), darkText: c("#5c2b33", 0.5),
  panelSeam: c("#770c1a", 0.55), bolt: c("#7d1420", 0.5), louvre: c("#8d1424", 0.5), signPlate: c("#22262b", 0.45), hood: c("#f0ece3", 0.5), bellows: c("#e9e4da", 0.8),
});

const series = (nose: NoseKind, kind: KindN700s): ShinkansenSeries => ({
  // the end cars 27.35 m from the tip to the coupling plane, the others 25.0 m
  endLength: 27.35, midLength: 25.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(nose), endCrown: CROWN, endCrownStep: 0.5, bodyStep: 3,
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: WINDOW_W, pitch: 1.04, windowFrameMat: "paneRim", windowCornerR: 0.2,
  door: [DOOR_Y[0], DOOR_Y[1], DOOR_GLASS[0], DOOR_GLASS[1]], doorW: 0.75, doorGlassW: 0.42, doorGlassR: 0.15,
  layout: { end: layoutOf(kind.end), middle: layoutOf(kind.middle) }, rearEnd: { layout: layoutOf(kind.rear), rearPantographD: 20.5 },
  // 17.5 m bogie centres, the leading bogie under the nose, the rear one 3.75 m from the inner coupling plane
  endBogies: [NOSE_BOGIE - JOIN, 23.6 - JOIN], bogieCentres: 17.5, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie: drawBogieN700s, wholeSkirt: true,
  fittings: (m, _b, X, car) => carFittings(m, X, car, kind),
  pantographAt: PANTOGRAPH_D, pantographSeat: C + 0.05, drawPantograph: drawPantographN700s, pantographFittings: (m, x, crown) => pantographCovers(m, x, crown, kind),
  jointShroudProfile: BELLOWS, ownNumbers: true,
  liveries: { jrCentral: CENTRAL, jrKyushu: KAMOME },
  weight: { end: 44, middle: 42 }, power: 1220, maxspeed: 300,
});
export const N700S = series(NOSE_J30, KIND_J30);
const N700S_KAMOME = series(NOSE_Y4, KIND_Y4);
const kamome = (v?: ParamValues): boolean => v !== undefined && v.livery === "jrKyushu";
/** The series drawn for a livery. */
export const n700sOf = (v?: ParamValues): ShinkansenSeries => (kamome(v) ? N700S_KAMOME : N700S);
/** The distant model: its section goes down to the skirts' edge, over the bogies; its bellows a plain outline. */
const distant = (s: ShinkansenSeries): ShinkansenSeries => ({
  ...s, jointShroudProfile: [[1.35, 0.4], [1.45, 2.95], [0.9, 3.45], [-0.9, 3.45], [-1.45, 2.95], [-1.35, 0.4]],
  B: DISTANT_SKIRT.B, A: DISTANT_SKIRT.A, tiltSection: { wa: DISTANT_SKIRT.wa, wl: DISTANT_SKIRT.wl, roofPower: BODY.roofPower },
});
const DISTANT = distant(N700S), DISTANT_KAMOME = distant(N700S_KAMOME);
export const n700sDistantOf = (v?: ParamValues): ShinkansenSeries => (kamome(v) ? DISTANT_KAMOME : DISTANT);
