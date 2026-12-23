// The OBB class 5022 (Siemens Desiro Classic, 2004 - 2008, in service from 2005): two cars on a shared Jacobs
// bogie (B'2'B'), 41.7 m over the couplers, an engine under each car's high floor, on the series kit's cars
// (shinkansen.ts): the cab of atObb5022Nose.ts, the sides, roof, skirt and bogies of atObb5022Car.ts, measured
// on the photographs in assets/obb-5022/SOURCES.md. Two paints: the delivery's silver grey with the red front
// (5022 007 at Graz) and the Cityjet's white over red every unit wears since 2017 (5022 056 at Graz).
// Used by atUnits.ts. See docs/models/austria-units.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawDesiroNose, HIGH_BAND, JOIN } from "./atObb5022Nose.ts";
import { carBogie, carFittings, DOOR, DOOR_Y, HIGH_GLASS, HIGH_WINDOWS, JOINT_HALF, jointBogie, LEAF_GLASS, LONE_BOGIE, LOW_GLASS, LOW_WINDOWS, WHEEL } from "./atObb5022Car.ts";

/** The units the photographs show. */
const NUMBER = "5022 007-8", CITYJET_NUMBER = "5022 056-3";

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own. */
const face = (cityjet: boolean): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 7.4, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [3.7, JOIN]], corner: [[BODY.B, 0.5], [3.7, 0.5]], rows: [BODY.B, 3.7],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.98, y: [2.3, 3.05] },
  fittings: (m, n) => drawDesiroNose(m, (d) => n.s.e * (n.s.xTip - d), cityjet, cityjet ? CITYJET_NUMBER : NUMBER),
  lodBands: [[0, BODY.grey, "skirtG"], [BODY.grey, 1.42, "recess"], [1.42, 1.9, cityjet ? "white" : "maskBlack"], [1.9, 3.15, "maskBlack"], [3.15, 9, "capG"]],
  lod: { profile: [[BODY.B, 0.5], [1.42, 0.45], [2.27, 0.75], [3.2, 1.75], [3.7, 2.9]], corner: [[BODY.B, 0.5], [3.7, 0.5]], cornerDepth: [[BODY.B, 1.3], [3.7, 1.0]], rows: [BODY.B, 1.42, 2.27, 3.2, 3.7] },
});

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PAINT: Record<string, MaterialSpec> = {
  red: c("#d8261c", 0.35), silver: c("#bfc1c0", 0.4), white: c("#e9ebec", 0.35), band: c("#33383c", 0.35), skirtG: c("#5d6265", 0.55), skirtLow: c("#474b4e", 0.65), logoRed: c("#d8261c", 0.4),
  capG: c("#646b72", 0.4), barGrey: c("#6f767b", 0.4), numStrip: c("#5d6469", 0.45), podPaint: c("#3a3f43", 0.45),
  roofG: c("#60676c", 0.6), cowlG: c("#565d63", 0.6), cowlPale: c("#8b9195", 0.55), slotDark: c("#1b1d20", 0.8), exhaust: c("#8a8780", 0.5), endDark: c("#24272b", 0.8),
  glass: pane("#22282d"), cabGlass: pane("#2a3238"), screenGlass: pane("#2f3d47"), panelGlass: pane("#191d21"),
  maskBlack: c("#14171a", 0.25), frameBlack: c("#17191b", 0.45), shelf: c("#4a5054", 0.5), displayLit: c("#b9cf3c", 0.4),
  lampUnit: c("#23282c", 0.3), lampRing: c("#8d9499", 0.3), lampHead: { color: "#f7f3e2", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#86403b", roughness: 0.25, lamp: { role: "tail" } }, roofLampPane: c("#3b444b", 0.2),
  signWhite: c("#f2f3f1"), signPale: c("#c9cccb", 0.6), signBlue: c("#2b3f9a", 0.45), signYellow: c("#e6c21c"), plugYellow: c("#e0b420", 0.5), flankInk: c("#f0b9b2", 0.5), lettering: c("#c9cccb", 0.6),
  doorPale: c("#dcdedc", 0.4), doorLine: c("#d9b21f", 0.4), frameSilver: c("#c4c8ca", 0.35),
  seamDark: c("#2a2c2e", 0.7), rail: c("#c4c8ca", 0.35), rubber: c("#1c1d1f", 0.85), wiperBlack: c("#0d0e10", 0.6), steelPale: c("#a5a9ab", 0.45),
  recess: c("#1a1c1e", 0.85), recessSide: c("#292c2f", 0.8), under: c("#26282a", 0.85), couplerDark: c("#1b1d1f", 0.8), couplerPlate: c("#5f5c57", 0.65), couplerSteel: c("#9a968d", 0.5), clothRed: c("#6b1b18", 0.8),
  caseDark: c("#313437", 0.75), caseGrey: c("#54595d", 0.7), bogieFrame: c("#39342f", 0.8), bogieLight: c("#574d43", 0.75), damper: c("#3c3e40", 0.6), hose: c("#8f8c84", 0.7), rubberSpring: c("#1c1c1e", 0.9), tread: c("#46423e", 0.55), wheelPlate: c("#3f3b37", 0.7),
};

const DELIVERY: ShinkansenLivery = {
  title: "OBB", number: NUMBER, palette: PAINT,
  bands: [[0, BODY.grey, "skirtG"], [BODY.grey, 9, "silver"]], doors: [[0, 9, "doorPale"]], leafEdgeStripe: { w: 0.03, mat: "doorLine" }, roof: "roofG", skirt: "skirtG",
  lodSideFields: { end: [
    { d: [0, 5.4], bands: [[0, BODY.grey, "skirtG"], [BODY.grey, HIGH_BAND[0], "red"], [HIGH_BAND[0], 9, "band"]] },
    { d: [5.4, DOOR[0]], bands: [[0, BODY.grey, "skirtG"], [BODY.grey, HIGH_BAND[0], "silver"], [HIGH_BAND[0], 9, "band"]] },
  ] },
};
const CITYJET: ShinkansenLivery = {
  title: "Cityjet", number: CITYJET_NUMBER,
  palette: { ...PAINT, capG: c("#1c1f22", 0.3), barGrey: c("#1a1d20", 0.35), numStrip: c("#e9ebec", 0.35), podPaint: c("#e9ebec", 0.4), skirtG: c("#26292c", 0.55), skirtLow: c("#1d1f21", 0.7), band: c("#191c1f", 0.3), lampUnit: c("#17202c", 0.25), displayLit: c("#f0932a", 0.4), doorLine: c("#d4d7d8", 0.4), exhaust: c("#4b3d36", 0.6) },
  bands: [[0, BODY.grey, "skirtG"], [BODY.grey, 1.97, "red"], [1.97, 9, "white"]], doors: [[0, 9, "band"]], leafEdgeStripe: { w: 0.04, mat: "doorLine" }, roof: "roofG", skirt: "skirtG",
  lodSideFields: { end: [
    { d: [1.7, DOOR[0]], bands: [[0, BODY.grey, "skirtG"], [BODY.grey, 1.97, "red"], [1.97, 2.95, "band"], [2.95, 9, "white"]] },
  ] },
};

type Span = [number, number];
const behind = (spans: ReadonlyArray<readonly [number, number]>): Span[] => spans.map((w): Span => [w[0] - JOIN, w[1] - JOIN]);
const MIDDLE = (DOOR[0] + DOOR[1]) / 2;
/** One doorway of two leaves sliding apart, the high floor's windows ahead of it, the low floor's behind it. */
const LAYOUT = {
  doors: [[DOOR[0] - JOIN, MIDDLE - JOIN, -1], [MIDDLE - JOIN, DOOR[1] - JOIN, 1]] as Array<[number, number, number]>,
  windows: behind(LOW_WINDOWS), rows: [behind(LOW_WINDOWS), behind(HIGH_WINDOWS)],
};
const LOW: Pt = [LOW_GLASS[0], LOW_GLASS[1]], HIGH: Pt = [HIGH_GLASS[0], HIGH_GLASS[1]];

const series = (cityjet: boolean): ShinkansenSeries => ({
  // 41.7 m over the couplers, 2.83 m wide (de.wikipedia "OBB 5022"): two cars of 20.85 m to the joint
  endLength: 20.85, midLength: 20.85, W: BODY.W, Y: 1.0, S: BODY.S, C: 3.6, lean: 1, B: BODY.B, A: BODY.grey, arc: 2, tiltSection: { wa: 1, wl: 1 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(cityjet),
  windows: [LOW, HIGH], windowW: 1.25, pitch: 1.45, windowFrameMat: "frameBlack", windowCornerR: 0.05,
  door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS[0], LEAF_GLASS[1]], doorW: DOOR[1] - DOOR[0], doorGlassW: LEAF_GLASS[2], doorGlassR: 0.04,
  layout: { end: LAYOUT, middle: LAYOUT }, numberAt: [-4.65, 0.7, 0.085],
  // the motor bogie 5.05 m behind the coupler, the Jacobs bogie under the joint 15.8 m behind it; a lone car on a bogie of its own
  bogieCentres: 15.8, wheelR: WHEEL, wheelbase: 2 * JOINT_HALF, jacobsInset: 2.0, endBogies: [5.05 - JOIN, LONE_BOGIE - JOIN], drawBogie: carBogie, drawJacobsBogie: jointBogie,
  traction: "diesel", cars: [2], exhaustInFittings: true,
  fittings: (m, _b, X, at) => carFittings(m, X, cityjet, at.trucks),
  liveries: { obb: DELIVERY, cityjet: CITYJET },
  // 70.3 t empty; 5022 001 - 020 2 x 315 kW (021 - 060 2 x 335 kW); 120 km/h
  weight: { end: 35, middle: 35 }, power: 315, maxspeed: 120,
});

export const OBB5022: ShinkansenSeries = series(false);
/** The same unit with the cab in the Cityjet's paint. */
const OBB5022_CITYJET: ShinkansenSeries = series(true);
const P = seriesParams(OBB5022);
const of = (v?: ParamValues): ShinkansenSeries => (v?.livery === "cityjet" ? OBB5022_CITYJET : OBB5022);

export function obb5022(v?: ParamValues): MeshBuilder { return buildSeries(of(v), P, v); }
export function obb5022Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(of(v), P, v); }
export const OBB5022_DESIGN: ProceduralDesign = seriesDesign("proc-vehicle-obb-5022", "OBB 5022 Desiro", OBB5022, P, obb5022, obb5022Lod, "obb-5022", "uic");
