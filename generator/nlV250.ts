// The Fyra V250 "Albatros" (AnsaldoBreda V250, NS Hispeed and SNCB 2009 - 2013; Trenitalia's ETR 700
// since) on the series kit's cars (shinkansen.ts): the nose of nlV250Nose.ts, the fields of paint,
// skirts, roofs and bogies of nlV250Car.ts, the scheme's colours here. Every car of the eight wears
// its own fields: cars 1 to 5 as photographed, 6 to 8 like 3 to 1 standing the other way round.
// Matched to the photographs in assets/ns-v250/ (SOURCES.md); see docs/models/netherlands-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawV250Nose, FOOT, HEM, JOIN, NOSE_BOGIE } from "./nlV250Nose.ts";
import { BOGIE, carFittings, type CarKind, DOOR_PAINT, DOOR_Y, drawBogie, END_BOGIES, END_LAYOUT, GROUND, HEAD, LENGTH, MID_BOGIES, MID_LAYOUT, PANTOGRAPH_AT, pantographGear, SILL, TURNED_LAYOUT } from "./nlV250Car.ts";

const { W, Y, S, C, lean, B, A } = BODY;
const NUMBER = "4806";

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
export const V250_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.25, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.92, y: [2.75, 3.78] },
  fittings: (m, n) => drawV250Nose(m, (d) => n.s.e * (n.s.xTip - d), `${NUMBER}-001`),
  // the distant model's nose: the dark apron and opening, the bonnet, the windscreen's steeper slope
  lodBands: [[0, 0.68, "skirtG"], [0.68, 1.6, "recess"], [1.6, 9, "white"]],
  lod: {
    profile: [[HEM[3]![0], 0.42], [0.68, 0.27], [1.12, 0.2], [1.6, 0.32], [2.2, 1.05], [2.7, 3.05], [3.8, 4.8], [4.06, 5.6], [C, JOIN]],
    corner: [[HEM[3]![0], 0.95], [2.7, 0.9], [C, 0.9]], cornerDepth: [[HEM[3]![0], 1.7], [1.12, 1.6], [2.2, 1.5], [2.7, 2.0], [3.8, 1.8], [C, 0.02]],
    rows: [HEM[3]![0], 0.68, 1.12, 1.6, 2.2, 2.7, 3.8, C],
  },
};

const PALETTE: ShinkansenLivery["palette"] = {
  white: c("#eff1f0", 0.3), red: c("#cf211d", 0.33), magenta: c("#c8639c", 0.35), pink: c("#e3a3c2", 0.35),
  skirtG: c("#5b5a57", 0.65), skirtSeam: c("#3b3a38", 0.7), numberWhite: c("#f4f4f2", 0.4), lettering: c("#f4f4f2", 0.4),
  screenGlass: { color: "#33424c", metallic: 0.35, roughness: 0.08, glass: true }, cabGlass: { color: "#1f2a30", metallic: 0.35, roughness: 0.08, glass: true }, glass: { color: "#20262a", metallic: 0.35, roughness: 0.1, glass: true },
  screenRim: c("#14171a", 0.4), eyeField: c("#4a4d50", 0.25), paneRim: c("#1b1d1f", 0.4), bandDark: c("#15181a", 0.25), bandPanel: c("#262b2e", 0.2), seam: c("#8d9293", 0.5), redSeam: c("#8c1512", 0.5), slot: c("#17191b", 0.55),
  scoopWhite: c("#e2e5e5", 0.35), lampRing: c("#c0c5c7", 0.3), lampBed: c("#4a4f53", 0.4), lampBowl: c("#c9d2d8", 0.15),
  lampHead: { color: "#f4f7fb", roughness: 0.15, lamp: { role: "head" } }, lampRed: { color: "#cbb6b3", roughness: 0.2, lamp: { role: "tail" } }, lampPane: { color: "#59656c", metallic: 0.3, roughness: 0.08, glass: true },
  recess: c("#151617", 0.85), couplerG: c("#6b6f72", 0.55), couplerDark: c("#2c2f31", 0.6), warnYellow: c("#e3b92a", 0.45), wiperArm: c("#101214", 0.5),
  roofDark: c("#3a3c3e", 0.6), roofBlack: c("#1d1e20", 0.75), canGrey: c("#a9adae", 0.5), insulator: c("#7c2f27", 0.45), endDark: c("#2a2b2d", 0.8), bellows: c("#1f2022", 0.85),
  under: c("#1c1d1f", 0.9), bogieFrame: c("#3f4143", 0.65), axleBox: c("#505356", 0.6), rubberSpring: c("#17181a", 0.9), springGap: c("#202224", 0.8), damper: c("#7b8085", 0.45), brakeDisc: c("#4d4a46", 0.6), tread: c("#3f3d3a", 0.5),
};

/** The scheme as one car wears it: the kit paints the ground, nlV250Car.ts the fields over it. */
function fyra(kind: CarKind): ShinkansenLivery {
  const [low, high, top] = GROUND[kind], [doorLow, doorHigh] = DOOR_PAINT[kind];
  return {
    title: "Fyra", number: NUMBER, palette: PALETTE,
    bands: [[0, SILL, low], [SILL, 9, high]], roof: top, skirt: "skirtG",
    doors: [[0, SILL, doorLow], [SILL, 9, doorHigh]],
    // the red's edge climbs over the end car's door
    ...(kind === 1 ? { leafShapes: [{ mat: "red", inner: true, pts: [[0.014, SILL], [1.126, SILL], [1.126, 2.447], [0.014, 2.218]] }] } : {}),
  };
}
/** A car alone is the end car or the second one. */
const LIVERY: ShinkansenLivery = { ...fyra(1), bands: fyra(2).bands, endBands: fyra(1).bands, doors: fyra(2).doors!, endCarDoors: fyra(1).doors! };

/** An intermediate car's own paint and layout, standing the other way round in the train's rear half. */
const carOf = (kind: CarKind, turned: boolean): Partial<ShinkansenSeries> => ({
  liveries: { fyra: fyra(kind) },
  fittings: (m, _b, X, car) => carFittings(m, X, car.end ? 1 : kind, car.length, car.trucks, turned),
  ...(turned ? { layout: { end: END_LAYOUT, middle: TURNED_LAYOUT }, pantographAt: LENGTH.middle - PANTOGRAPH_AT, pantographFittings: (m: MeshBuilder, x: number, top: number): void => pantographGear(m, x, top, -1), pantographKneeForward: true } : {}),
});
/** Which car of the eight the car k of n is: the front half 1 to 4, the rear half 8 to 5 seen from its own end. */
const kindAt = (n: number, k: number): { kind: CarKind; turned: boolean } => {
  const turned = k >= n / 2, i = turned ? n - 1 - k : k;
  return { kind: i === 1 ? 2 : i === 2 ? 3 : turned ? 5 : 4, turned };
};

export const V250: ShinkansenSeries = {
  endLength: 26.95, midLength: 24.5, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: V250_FACE,
  windows: [[SILL + 0.03, HEAD - 0.03]], windowW: 1.4, pitch: 2.09, windowFrameMat: "bandDark", windowCornerR: 0.04,
  door: [DOOR_Y[0], DOOR_Y[1], SILL + 0.02, 3.03], doorW: 1.14, doorGlassW: 0.52, doorGlassR: 0.05,
  layout: { end: END_LAYOUT, middle: MID_LAYOUT },
  endBogies: [NOSE_BOGIE - JOIN, END_BOGIES[1]], midBogies: MID_BOGIES, bogieCentres: 17, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  // single-arm pantographs on the second and the next-to-last car, over their outer ends
  pantographsBesideEnds: true, pantographAt: PANTOGRAPH_AT, pantographFittings: (m, x, top) => pantographGear(m, x, top, 1),
  fittings: (m, _b, X, car) => carFittings(m, X, car.end ? 1 : 2, car.length, car.trucks, false),
  middleCarAt: (n, k) => { const { kind, turned } = kindAt(n, k); return carOf(kind, turned); },
  // black bellows a hand's breadth inside the bodies' outline
  jointShroudProfile: [[1.2, 0.45], [1.3, 0.6], [1.34, 1.0], [1.35, 1.5], [1.29, 3.25], [1.12, 3.72], [0.7, 3.99], [0, 4.06], [-0.7, 3.99], [-1.12, 3.72], [-1.29, 3.25], [-1.35, 1.5], [-1.34, 1.0], [-1.3, 0.6], [-1.2, 0.45]],
  // the small car number under the window band
  numberAt: [-0.95, 1.96, 0.075],
  liveries: { fyra: LIVERY },
  weight: { end: 55, middle: 52 }, power: 680, maxspeed: 250,
};

/** A distant car's side: the skirt, the paint under and over the window band. */
const farSide = (low: string, high: string): Array<readonly [number, number, string]> => [[0, FOOT, "skirtG"], [FOOT, SILL, low], [SILL, HEAD, "bandDark"], [HEAD, 9, high]];
/** The scheme on a distant intermediate car: the second one's field of pink on its rear half. */
function farFyra(kind: CarKind): ShinkansenLivery {
  const [low, high] = GROUND[kind];
  return { ...LIVERY, bands: farSide(low, high), roof: kind === 2 || kind === 5 ? "red" : "white", lodSideFields: kind === 2 ? { middle: [{ d: [11.5, 24], bands: farSide("pink", "pink") }] } : {} };
}
/** The end car: the red under the windows only, ending behind the front bogie; no smaller band survives the triangle budget beside it. */
const FAR_END: ShinkansenLivery = { ...farFyra(1), bands: [[0, SILL, "red"], [SILL, 9, "white"]], endBands: [[0, SILL, "red"], [SILL, 9, "white"]], lodSideFields: { end: [{ d: [0, 7.8], bands: [[0, 9, "white"]] }] } };

/** The distant model: its section goes down to the skirts' edge, over the bogies. */
const DISTANT: ShinkansenSeries = {
  ...V250, liveries: { fyra: FAR_END },
  // in a train, 62 triangles a car: every car its two ground colours, so that the white nose stays
  middleCarAt: (n, k) => {
    const { kind } = kindAt(n, k), [low, high] = GROUND[kind];
    return { liveries: { fyra: { ...farFyra(kind), bands: low === high ? [[0, 9, low]] : [[0, SILL, low], [SILL, 9, high]], lodSideFields: {} } } };
  },
  B: HEM[3]![0], A: HEM[1]![0], tiltSection: { wa: HEM[1]![1] / W, wl: HEM[3]![1] / W, roofPower: BODY.roofPower },
  jointShroudProfile: [[1.25, 0.5], [0.95, 3.8], [-0.95, 3.8], [-1.25, 0.5]],
};
/** An intermediate car alone is the second one. */
const DISTANT_SECOND: ShinkansenSeries = { ...DISTANT, liveries: { fyra: farFyra(2) } };
export const v250Lod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(v !== undefined && v.unit === "middleCar" ? DISTANT_SECOND : DISTANT, params, v);
