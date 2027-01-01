// The SBB "Roter Pfeil" (1935): the light electric railcar CLe 2/4, here the short RCe 2/4 604 with the
// buffers it got in 1944, a single car with a cab behind a low bonnet at both ends, on the series kit
// (shinkansen.ts): the cabs of roterPfeilNose.ts; the sides, roof gear and bogies of roterPfeilCar.ts.
// Measured on the works drawing and photographs in assets/sbb-roter-pfeil/SOURCES.md.
// Used by chUnits.ts. See docs/models/switzerland-trains.md, "Roter Pfeil".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { BODY, drawArrowNose, JOIN, REACH, ROOF } from "./roterPfeilNose.ts";
import { arrowBogie, arrowFittings, arrowPantograph, BOGIE, DOOR, DOOR_Y, drawArrowDoor, LENGTH, PANES, PANE_Y, PANTOGRAPH } from "./roterPfeilCar.ts";

/** RCe 2/4 604 as photographed at Cadenazzo in 1949: red over a pale grey skirt, the roof aluminium paint; the red as on 1001. */
const NUMBER = "RCe 2/4 604";
const PAINT: Record<string, MaterialSpec> = {
  red: c("#b81c22", 0.32), skirtP: c("#8f9496", 0.55), roofS: c("#b9bdbf", 0.45), eaveShade: c("#4a1114", 0.8), seam: c("#6f1014", 0.7), roofSeam: c("#8d9295", 0.55), ventDark: c("#4b4f52", 0.8),
  glass: { color: "#2b333a", metallic: 0.3, roughness: 0.1, glass: true }, cabGlass: { color: "#36444f", metallic: 0.3, roughness: 0.1, glass: true },
  paneEdge: c("#b9b5ae", 0.35), rubber: c("#1d1e20", 0.8), alu: c("#b6babc", 0.35), stepPlate: c("#999da0", 0.5), rail: c("#c3c6c7", 0.3),
  letterMetal: c("#cfd1d0", 0.25), letterPale: c("#d9cfc0", 0.5), plateWhite: c("#d9d6cc", 0.5),
  grilleRim: c("#a0181d", 0.45), grilleDark: c("#151314", 0.9), grilleSlat: c("#59181a", 0.6),
  lampRim: c("#9da2a4", 0.25), lampHead: { color: "#e9e6d6", roughness: 0.15, lamp: { role: "head" } }, lampTail: { color: "#7d1f1f", roughness: 0.25, lamp: { role: "tail" } },
  bufferDark: c("#383b3e", 0.6), couplerDark: c("#242628", 0.7), hose: c("#2c2d2f", 0.85), wiperDark: c("#26282a", 0.55),
  gridGrey: c("#767c80", 0.7), copper: c("#8a5a45", 0.5), under: c("#232527", 0.85), caseGrey: c("#4b4f52", 0.7),
  bogieFrame: c("#33363a", 0.8), tread: c("#55524e", 0.55), wheelDisc: c("#45433f", 0.7),
};
const LIVERY: ShinkansenLivery = {
  title: "Red Arrow", number: NUMBER, palette: PAINT,
  bands: [[0, BODY.belly, "skirtP"], [BODY.belly, 9, "red"]], roof: "roofS", skirt: "skirtP", doors: [[0, 9, "alu"]],
  // the eave's underside along the coach body
  bodyStrips: (_end, length) => [{ d: [0, length], y: [BODY.S, ROOF[0]![1]], mat: "eaveShade" }],
};

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own, the bonnet low ahead of the cab. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.4, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [BODY.C, JOIN]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]], panes: [], lodGlass: { hw: 1.2, y: [2.15, 2.7] },
  fittings: (m, n) => drawArrowNose(m, (d) => n.s.e * (n.s.xTip - d), NUMBER),
  lodBands: [[0, BODY.belly, "skirtP"], [BODY.belly, 2.84, "red"], [2.84, 9, "roofS"]],
  lod: { profile: [[BODY.B, 0.15], [BODY.belly, 0], [1.6, 0.25], [2.13, 1.95], [2.84, 2.15], [BODY.C, 3.2]], corner: [[BODY.B, 0.7], [1.6, 0.9], [BODY.C, 0.7]], cornerDepth: [[BODY.B, 1.1], [BODY.C, 1.3]], rows: [BODY.B, BODY.belly, 1.6, 2.13, 2.84, BODY.C], bulge: 0 },
};

const BODY_LENGTH = LENGTH - 2 * JOIN;
/** The body between the cabs: a door behind each, seven windows between them. */
const LAYOUT = {
  doors: [[DOOR[0] - JOIN, DOOR[1] - JOIN, 1], [BODY_LENGTH - (DOOR[1] - JOIN), BODY_LENGTH - (DOOR[0] - JOIN), -1]] as ReadonlyArray<readonly [number, number, number]>,
  windows: PANES.map((w): readonly [number, number] => [w[0] - JOIN, w[1] - JOIN]),
};

export const RED_ARROW: ShinkansenSeries = {
  // the RCe 2/4 after its buffers came in 1944: 21.5 m over the bonnets, 22.4 m over the buffers
  endLength: LENGTH + 2 * REACH, midLength: LENGTH + 2 * REACH, W: BODY.W, Y: BODY.belly, S: BODY.S, C: BODY.C, lean: 1, B: BODY.B, A: BODY.fold, arc: 2, bodyStep: 3,
  tiltSection: { wa: (BODY.W - 0.065) / BODY.W, wl: (BODY.W - 0.2) / BODY.W, foldLower: true, roof: ROOF.map((p): Pt => [p[0], p[1]]) }, wholeSkirt: true,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE, ownCabCoupler: true, ownNumbers: true,
  windows: [PANE_Y], windowW: 1.19, pitch: 1.5, windowCornerR: 0.07,
  door: [DOOR_Y[0], DOOR_Y[1], 1.5, 2.56], doorW: DOOR[1] - DOOR[0], noDoorStep: true, drawDoor: (m, _b, X, s, d0, d1, i) => drawArrowDoor(m, X, s, d0, d1, i),
  layout: { end: LAYOUT, middle: LAYOUT },
  bogieCentres: LENGTH - 2 * BOGIE.d, centredBogies: true, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie: arrowBogie, single: true,
  // the diamond pantograph over the trailing bogie (cab I)
  endPantograph: true, pantograph: "diamond", pantographAt: BODY_LENGTH + JOIN - PANTOGRAPH, pantographSeat: BODY.C, drawPantograph: arrowPantograph,
  liveries: { redArrow: LIVERY },
  fittings: (m, _b, X) => arrowFittings(m, (d) => X(d - JOIN)),
  weight: { end: 40, middle: 40 }, power: 380, maxspeed: 125,
};
const P = seriesParams(RED_ARROW);

export function sbbRoterPfeil(v?: ParamValues): MeshBuilder { return buildSeries(RED_ARROW, P, v); }
export function sbbRoterPfeilLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(RED_ARROW, P, v); }
