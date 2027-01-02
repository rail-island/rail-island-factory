// SBB's FLIRT (Stadler, RABe 523, 2004 on): two motor end cars and one or two low-floor middle cars on
// Jacobs bogies, on the series kit's cars (shinkansen.ts): the cab of sbbFlirtNose.ts, the sides, roof,
// skirts and bogies of sbbFlirtCar.ts, measured on the photographs in assets/sbb-flirt/SOURCES.md.
// Unit 523 021 "La Veveyse" in the regional paint with the Vaud network's green disc.
// Used by chUnits.ts. See docs/models/switzerland-trains.md, "FLIRT".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawFlirtNose, JOIN, NUMBER, REACH } from "./sbbFlirtNose.ts";
import { BAND, carFittings, DOOR_Y, END_DOORS, END_SHORT, END_TALL, HALF, jointBogie, LEAF_GLASS, loneAxle, MIDDLE_DOORS, MIDDLE_SHORT, MIDDLE_TALL, motorBogie, SHORT_SILL, TALL_SILL } from "./sbbFlirtCar.ts";

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  // the passenger room begins behind the motor bogie's opening
  dJoin: JOIN, dSide: JOIN, first: 7.85, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [3.9, JOIN]], corner: [[BODY.B, 0.5], [3.9, 0.5]], rows: [BODY.B, 3.9],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.15, 3.3] },
  fittings: (m, n) => drawFlirtNose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, BODY.grey, "grey"], [BODY.grey, 1.6, "white"], [1.6, 9, "red"]],
  lod: { profile: [[BODY.B, 0.1], [2.1, 0.0], [3.3, 0.55], [3.9, 1.3]], corner: [[BODY.B, 0.8], [3.9, 0.9]], cornerDepth: [[BODY.B, 0.6], [3.9, 0.6]], rows: [BODY.B, 2.1, 3.3, 3.9] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
export const PAINT: Record<string, MaterialSpec> = {
  white: c("#ecece8", 0.4), red: c("#d81e1e", 0.35), grey: c("#4c555c", 0.55), yellow: c("#efc01c"), panelBlue: c("#1f3d8f", 0.45), signWhite: c("#f4f4f0"), lettering: c("#1b1c1f", 0.6), discGreen: c("#3fae2a", 0.45),
  glass: pane("#2a323a"), cabGlass: pane("#2b343c"), screenGlass: pane("#34495a"),
  maskBlack: c("#14171c", 0.25), frameBlack: c("#17191c", 0.4), display: c("#1b1e1a", 0.3), displayLit: c("#a6b942", 0.4),
  roofDark: c("#262b33", 0.45), roofGrey: c("#53595e", 0.75), roofPale: c("#5f656a", 0.65), roofPanel: c("#50565c", 0.4), slotDark: c("#17191b", 0.8), insulatorRed: c("#6b3a30", 0.5), endDark: c("#24272b", 0.8),
  seamDark: c("#2a2c2f", 0.7), seamPale: c("#a9aba8", 0.6), lockPale: c("#d9dad4", 0.5), rail: c("#c4c8ca", 0.35), rubber: c("#1c1d1f", 0.85), wiper: c("#0c0d0f", 0.6), mirrorBlack: c("#1b1d20", 0.6), mirrorFace: c("#8fa0a8", 0.15),
  lampPod: c("#16191d", 0.3), lampRing: c("#70777d", 0.3), lampHead: { color: "#f5f2e4", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#9a7f7c", roughness: 0.25, lamp: { role: "tail" } },
  recess: c("#30363b", 0.7), bufferDark: c("#5d6265", 0.55), bufferPale: c("#8d9193", 0.45), bufferPlate: c("#4b4e51", 0.65), couplerDark: c("#1a1c1f", 0.8), couplerSteel: c("#4c5156", 0.55), plugYellow: c("#d9b51c", 0.5), cockBlue: c("#2f6fae", 0.5),
  plough: c("#3b3f44", 0.6), ploughEdge: c("#2b2e32", 0.7), under: c("#26282b", 0.85), underGrey: c("#454a4f", 0.7), caseDark: c("#34373b", 0.75), caseGrey: c("#565b60", 0.7),
  bogieFrame: c("#4a443e", 0.8), bogieLight: c("#655a4f", 0.75), damper: c("#83796c", 0.6), hose: c("#a7a49c", 0.7), rubberSpring: c("#1a1b1d", 0.9), tread: c("#54504c", 0.55), wheelPlate: c("#4b4844", 0.7),
};

type Span = [number, number];
const behind = (spans: ReadonlyArray<readonly [number, number]>, d: number): Span[] => spans.map((w): Span => [w[0] - d, w[1] - d]);
/** Double doors: two leaves sliding apart. */
const leaves = (doors: ReadonlyArray<readonly [number, number]>, d: number): Array<[number, number, 1 | -1]> => {
  const out: Array<[number, number, 1 | -1]> = [];
  for (const o of doors) { const mid = (o[0] + o[1]) / 2; out.push([o[0] - d, mid - d, -1], [mid - d, o[1] - d, 1]); }
  return out;
};
const END = { doors: leaves(END_DOORS, JOIN), windows: behind(END_TALL, JOIN), rows: [behind(END_TALL, JOIN), behind(END_SHORT, JOIN)] };
const MIDDLE = { doors: leaves(MIDDLE_DOORS, 0), windows: behind(MIDDLE_TALL, 0), rows: [behind(MIDDLE_TALL, 0), behind(MIDDLE_SHORT, 0)] };

export const SBB_FLIRT: ShinkansenSeries = {
  // RABe 523: 58.166 m over three cars, 74.266 m over four (de.wikipedia, Stadler data sheets): end cars 21.03 m to the joint, middle cars 16.1 m
  endLength: 21.03, midLength: 16.1, W: BODY.W, Y: 1.25, S: BODY.S, C: 3.9, lean: 1, B: BODY.B, A: BODY.grey, arc: 2, tiltSection: { wa: 1, wl: 1, roofPower: 1 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: [[TALL_SILL, BAND[1]], [SHORT_SILL, BAND[1]]], windowW: 1.45, pitch: 1.8, windowFrameMat: "frameBlack", windowCornerR: 0.1,
  door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS[0], LEAF_GLASS[1]], doorW: 1.52, doorGlassW: LEAF_GLASS[2], doorGlassR: 0.12,
  layout: { end: END, middle: MIDDLE }, rearEnd: { layout: END },
  numberAt: [1.1, 1.1, 0.075],
  // the motor bogie close behind the cab's joint, Jacobs bogies under the joints; one pantograph on the second car over its leading bogie
  bogieCentres: 12.0, jacobs: true, endBogies: [4.52 - JOIN, 0], wheelR: 0.43, wheelbase: 2 * HALF, drawBogie: motorBogie, drawJacobsBogie: jointBogie, drawLoneAxle: loneAxle,
  cars: [3, 4], onePantograph: true, pantographAt: 1.9,
  fittings: (m, _b, X, at) => carFittings(m, X, at.end ? (at.rearEndCar ? "rear" : "lead") : "middle", at.length, at.trucks),
  liveries: {
    sbbRegio: { title: "SBB Regio", number: NUMBER, palette: PAINT, bands: [[0, BODY.grey, "grey"], [BODY.grey, 9, "white"]], doors: [[0, BODY.grey, "grey"], [BODY.grey, 9, "red"]], roof: "red", skirt: "grey" },
  },
  // the distant model's dark roof between the red slopes
  lodRoof: { d: [1.5, 20.7], hw: 0.98, y: [3.7, 4.12], mat: "roofDark" },
  lodMiddleRoofBlocks: [{ d: [0.15, 15.45], hw: 0.98, y: [3.7, 4.08], mat: "roofDark" }],
  weight: { end: 42, middle: 32 }, power: 650, maxspeed: 160,
};
const P = seriesParams(SBB_FLIRT);

export function sbbFlirt(v?: ParamValues): MeshBuilder { return buildSeries(SBB_FLIRT, P, v); }
export function sbbFlirtLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(SBB_FLIRT, P, v); }
