// The DB class 642 (Siemens Desiro Classic, 1998 - 2003): two cars on a shared Jacobs bogie (B'2'B'), 41.7 m over the
// couplers, an engine under each car's high floor, on the series kit's cars (shinkansen.ts): the cab of
// deBr642Nose.ts, the sides, roof and hatch of deBr642Car.ts, on the body shell and bogies it shares with the OBB 5022
// (atObb5022Nose.ts, atObb5022Car.ts). Two units in DB's traffic red: DB Regio's 642 620 (Augsburg), the
// Erzgebirgsbahn's 642 055 (Scharfenstein). Registered in deUnits.ts. See docs/models/germany-trains.md and
// assets/db-642/SOURCES.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, HIGH_BAND, JOIN } from "./atObb5022Nose.ts";
import { carBogie, DOOR, DOOR_Y, HIGH_GLASS, HIGH_WINDOWS, JOINT_HALF, jointBogie, LEAF_GLASS, LONE_BOGIE, LOW_GLASS, LOW_WINDOWS, WHEEL } from "./atObb5022Car.ts";
import { type CabMarks, drawBr642Nose, STRIPE_TOP } from "./deBr642Nose.ts";
import { br642Fittings } from "./deBr642Car.ts";

/** The units photographed, and what their fronts show. */
const REGIO: CabMarks = { number: "642 620", display: "RB73 Kempten", signAt: 0, numberAt: 0, erzgebirge: false };
const ERZGEBIRGE: CabMarks = { number: "642 055-8", display: "Cranzahl", signAt: 0.04, numberAt: 0.1, erzgebirge: true };

/** The kit's cab face left open: deBr642Nose.ts draws the cab as its fitting. The distant model keeps a face of its own. */
const face = (marks: CabMarks): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 7.4, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [3.7, JOIN]], corner: [[BODY.B, 0.5], [3.7, 0.5]], rows: [BODY.B, 3.7],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.98, y: [2.3, 3.05] },
  fittings: (m, n) => drawBr642Nose(m, (d) => n.s.e * (n.s.xTip - d), marks),
  lodBands: [[0, BODY.grey, "skirtG"], [BODY.grey, 1.42, "recess"], [1.42, 3.15, "maskBlack"], [3.15, 9, "capG"]],
  lod: { profile: [[BODY.B, 0.5], [1.42, 0.45], [2.27, 0.75], [3.2, 1.75], [3.7, 2.9]], corner: [[BODY.B, 0.5], [3.7, 0.5]], cornerDepth: [[BODY.B, 1.3], [3.7, 1.0]], rows: [BODY.B, 1.42, 2.27, 3.2, 3.7] },
});

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PAINT: Record<string, MaterialSpec> = {
  // traffic red RAL 3020, light grey stripe, slate grey skirt, roof and window bands
  red: c("#d3151c", 0.35), white: c("#dde0e0", 0.4), band: c("#3d4449", 0.35), skirtG: c("#697278", 0.55), skirtLow: c("#4c5358", 0.65), capG: c("#6d767d", 0.4), numStrip: c("#6d767c", 0.45),
  roofG: c("#7c848a", 0.6), cowlG: c("#4d5459", 0.55), cowlPale: c("#8a9298", 0.55), slotDark: c("#1b1d20", 0.8), slat: c("#82898d", 0.55), exhaust: c("#26282b", 0.6), endDark: c("#24272b", 0.8),
  glass: pane("#20262b"), cabGlass: pane("#262e34"), screenGlass: pane("#36454f"), panelGlass: pane("#2c3439"),
  maskBlack: c("#15181b", 0.25), seamBlack: c("#08090a", 0.5), frameBlack: c("#191c1e", 0.45), shelf: c("#545d62", 0.5), displayBack: c("#1f2528", 0.4), displayLit: c("#c3cc4a", 0.4),
  lampUnit: c("#22272a", 0.35), lampRing: c("#9aa1a5", 0.3), lampClear: c("#cfd6d9", 0.2), lampHead: { color: "#f7f3e2", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#b03a34", roughness: 0.25, lamp: { role: "tail" } }, roofLampPane: c("#aab1b5", 0.25),
  signWhite: c("#f2f3f1"), signPale: c("#c9cccb", 0.6), signBlue: c("#1d6fb0", 0.45), signYellow: c("#e8a81a", 0.45), signOrange: c("#e8862c", 0.5), armsGreen: c("#2e7d3e", 0.5), logoRed: c("#cf1118", 0.4), lettering: c("#c9cccb", 0.6),
  doorPale: c("#d5d9da", 0.4), doorLine: c("#33383b", 0.5), frameSilver: c("#c4c8ca", 0.35),
  seamDark: c("#2a2d2f", 0.7), rail: c("#c4c8ca", 0.35), rubber: c("#1c1d1f", 0.85), wiperBlack: c("#0d0e10", 0.6), steelPale: c("#a5a9ab", 0.45),
  // the recess, the coupler and the bogies (the sister's part names)
  recess: c("#1a1c1e", 0.85), recessSide: c("#292c2f", 0.8), under: c("#26282a", 0.85), couplerDark: c("#1b1d1f", 0.8), couplerPlate: c("#6b665f", 0.65), couplerSteel: c("#9a968d", 0.5), clothRed: c("#8c2024", 0.8),
  caseDark: c("#313437", 0.75), caseGrey: c("#54595d", 0.7), bogieFrame: c("#39342f", 0.8), bogieLight: c("#574d43", 0.75), damper: c("#3c3e40", 0.6), hose: c("#8f8c84", 0.7), rubberSpring: c("#1c1c1e", 0.9), tread: c("#46423e", 0.55), wheelPlate: c("#3f3b37", 0.7),
};

const livery = (title: string, marks: CabMarks): ShinkansenLivery => ({
  title, number: marks.number, palette: PAINT,
  bands: [[0, BODY.grey, "skirtG"], [BODY.grey, STRIPE_TOP, "white"], [STRIPE_TOP, 9, "red"]], doors: [[0, 9, "doorPale"]], leafEdgeStripe: { w: 0.018, mat: "doorLine" }, roof: "roofG", skirt: "skirtG",
  lodSideFields: { end: [
    { d: [2.2, DOOR[0]], bands: [[0, BODY.grey, "skirtG"], [BODY.grey, STRIPE_TOP, "white"], [STRIPE_TOP, HIGH_BAND[0], "red"], [HIGH_BAND[0], 3.0, "band"], [3.0, 9, "red"]] },
  ] },
});

type Span = [number, number];
const behind = (spans: ReadonlyArray<readonly [number, number]>): Span[] => spans.map((w): Span => [w[0] - JOIN, w[1] - JOIN]);
const MIDDLE = (DOOR[0] + DOOR[1]) / 2;
/** One doorway of two leaves sliding apart, the high floor's windows ahead of it, the low floor's behind it. */
const LAYOUT = {
  doors: [[DOOR[0] - JOIN, MIDDLE - JOIN, -1], [MIDDLE - JOIN, DOOR[1] - JOIN, 1]] as Array<[number, number, number]>,
  windows: behind(LOW_WINDOWS), rows: [behind(LOW_WINDOWS), behind(HIGH_WINDOWS)],
};
const LOW: Pt = [LOW_GLASS[0], LOW_GLASS[1]], HIGH: Pt = [HIGH_GLASS[0], HIGH_GLASS[1]];

const series = (marks: CabMarks): ShinkansenSeries => ({
  // 41.7 m over the couplers, 2.83 m wide (de.wikipedia "DB-Baureihe 642"): two cars of 20.85 m to the joint
  endLength: 20.85, midLength: 20.85, W: BODY.W, Y: 1.0, S: BODY.S, C: 3.6, lean: 1, B: BODY.B, A: BODY.grey, arc: 2, tiltSection: { wa: 1, wl: 1 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(marks),
  windows: [LOW, HIGH], windowW: 1.25, pitch: 1.45, windowFrameMat: "frameBlack", windowCornerR: 0.05,
  door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS[0], LEAF_GLASS[1]], doorW: DOOR[1] - DOOR[0], doorGlassW: LEAF_GLASS[2], doorGlassR: 0.04,
  layout: { end: LAYOUT, middle: LAYOUT }, rearEnd: { layout: LAYOUT }, numberAt: [-4.65, 0.7, 0.085],
  // the motor bogie 5.05 m behind the coupler, the Jacobs bogie under the joint 15.8 m behind it; a lone car on a bogie of its own
  bogieCentres: 15.8, wheelR: WHEEL, wheelbase: 2 * JOINT_HALF, jacobsInset: 2.0, endBogies: [5.05 - JOIN, LONE_BOGIE - JOIN], drawBogie: carBogie, drawJacobsBogie: jointBogie,
  traction: "diesel", cars: [2], exhaustInFittings: true,
  // the first class sits behind one cab: the leading one of 642 620 at Augsburg, the far one of 642 055 at Scharfenstein
  fittings: (m, _b, X, at) => br642Fittings(m, X, { erzgebirge: marks.erzgebirge, first: (at.rearEndCar === true) === marks.erzgebirge }, at.trucks),
  // saved maps hold the livery keys
  liveries: { dbRegio: livery("DB Regio", REGIO), erzgebirgsbahn: livery("Erzgebirgsbahn", ERZGEBIRGE) },
  weight: { end: 34, middle: 34 }, power: 275, maxspeed: 120,
});

export const BR642: ShinkansenSeries = series(REGIO);
/** The same unit with the Erzgebirgsbahn's marks on the cab and the sides. */
const BR642_ERZGEBIRGE: ShinkansenSeries = series(ERZGEBIRGE);
export const BR642_PARAMS = seriesParams(BR642);
const of = (v?: ParamValues): ShinkansenSeries => (v?.livery === "erzgebirgsbahn" ? BR642_ERZGEBIRGE : BR642);

export function db642(v?: ParamValues): MeshBuilder { return buildSeries(of(v), BR642_PARAMS, v); }
export function db642Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(of(v), BR642_PARAMS, v); }
