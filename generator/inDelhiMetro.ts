// The Delhi Metro RS1 (Mitsubishi / Hyundai Rotem / BEML, 2002 on), the broad-gauge stock of the Red,
// Yellow and Blue Lines, on the series kit's cars (shinkansen.ts): the driving end of inDelhiMetroNose.ts,
// the sides, roof and running gear of inDelhiMetroCar.ts, measured on the photographs in assets/dmrc-rs1/
// (SOURCES.md). Drawn as the Red Line's six-coach sets ("6" under the emblem on the front door is the
// number of coaches), the motor cars numbered as the photographed M1801. See docs/models/india-trains.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, JOIN, ROOF, RS1_FACE } from "./inDelhiMetroNose.ts";
import { aircons, carFittings, door, DOOR_Y, doorsOf, drawBogie, END_LENGTH, HALF_DOOR, lengthOf, MID_LENGTH, MID_TRUCKS, PANE_R, PANE_Y, PANTOGRAPH, pantograph, PITCH, SHROUD, STRIPE, TRUCKS, WHEEL, WHEELBASE, windowsOf } from "./inDelhiMetroCar.ts";

export { RS1_FACE };

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PALETTE: Record<string, MaterialSpec> = {
  ss: c("#b3b5b6", 0.34), cab: c("#b9babb", 0.4), leaf: c("#c3c9cf", 0.34), endFrame: c("#c9ccce", 0.38), steelBright: c("#dfe2e4", 0.25), sole: c("#c6c9cb", 0.3), gutter: c("#d3d6d8", 0.28), cove: c("#b9bcbf", 0.35), eaveShade: c("#24262a", 0.8),
  seam: c("#3b3e42", 0.6), seamLight: c("#83878b", 0.5), rubberEdge: c("#121315", 0.6), black: c("#131416", 0.5), cabMask: c("#15171a", 0.25), cheek: c("#4d5155", 0.6), wiper: c("#3c4043", 0.5), rail: c("#dcdfe1", 0.25),
  glass: pane("#232a30"), cabGlass: pane("#2e393f"), display: { color: "#a06a1e", metallic: 0.2, roughness: 0.15, glass: true },
  line: c("#d5304a", 0.42), red: c("#d3242f", 0.42), numeral: c("#e0442c", 0.42), marker: c("#c8651f", 0.3), notice: c("#e8c330", 0.45), plateLight: c("#d9dcdd", 0.4), plateInk: c("#2b2e31", 0.5), ledRed: c("#ff5a36", 0.4), sideLamp: c("#e7e4d6", 0.35),
  lampFrame: c("#d9405a", 0.38), lampShade: c("#1b1416", 0.6), lampRim: c("#cfd3d5", 0.3),
  lampHead: { color: "#fbfbf4", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#8d1420", roughness: 0.3, lamp: { role: "tail" } },
  roofG: c("#a3a7ab", 0.55), rib: c("#74787c", 0.6), podGrey: c("#b9bdc0", 0.5), podLid: c("#a7abaf", 0.5), podRamp: c("#6d7175", 0.55), slat: c("#8d9195", 0.55), grilleDark: c("#33373b", 0.75), roofPipe: c("#3c4044", 0.6), pantograph: c("#b23530", 0.5),
  skirtG: c("#b3b5b6", 0.34), under: c("#1d1f21", 0.85), underSteel: c("#474b4f", 0.7), couplerGrey: c("#8b8f92", 0.5), couplerFace: c("#cfd3d5", 0.3), couplerDark: c("#4a4d50", 0.6), pipe: c("#3b3e41", 0.7), hose: c("#1f2022", 0.8), latch: c("#55595d", 0.5),
  case: c("#a4a8ab", 0.55), caseDark: c("#3c4044", 0.7), bogieFrame: c("#9a9ea1", 0.6), boxCover: c("#b9bcbe", 0.5), springRubber: c("#26282a", 0.8), springGap: c("#232426", 0.8), airSpring: c("#202123", 0.75), damper: c("#c7cacc", 0.4), tread: c("#55524f", 0.6), wheelPlate: c("#5f5c58", 0.65),
};

const LIVERY: ShinkansenLivery = {
  title: "DMRC", number: "TS 01", palette: PALETTE, bands: [[0, 9, "ss"]], roof: "roofG", skirt: "skirtG",
  lodSides: [[0, STRIPE[0], "ss"], [STRIPE[0], STRIPE[1], "line"], [STRIPE[1], 9, "ss"]],
};

/** The kit's layout on a body that begins `from` behind the lip. */
const layoutOf = (end: boolean): SeriesLayout => {
  const from = end ? JOIN : 0;
  return {
    doors: doorsOf(end).map((d, i): [number, number, number] => [d - HALF_DOOR - from, d + HALF_DOOR - from, i % 2 ? -1 : 1]),
    windows: windowsOf(end).map((w): [number, number] => [w[0] - from, w[1] - from]),
  };
};
export const RS1_LAYOUT: NonNullable<ShinkansenSeries["layout"]> = { end: layoutOf(true), middle: layoutOf(false) };

const MID = lengthOf(false);
const [END_UNITS, MID_UNITS] = [aircons(true), aircons(false)];

export const DELHI_METRO: ShinkansenSeries = {
  // 21.84 m end and 21.34 m intermediate cars over the couplers, 3.2 m over the door leaves, the crown at 4.06 m
  endLength: END_LENGTH, midLength: MID_LENGTH, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.TOP / BODY.W, B: BODY.B, A: BODY.A,
  tiltSection: { wa: 1, wl: 1, roof: ROOF, foldLower: true }, wholeSkirt: true, bodyStep: 4, roofRibs: { pitch: 0.1, zMax: 1.0, mat: "rib" },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: RS1_FACE, ownCabCoupler: true, couplerY: 0.86,
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.67, pitch: PITCH, windowCornerR: PANE_R, windowFrameMat: "rubberEdge",
  door: DOOR_Y, doorW: 2 * HALF_DOOR, doorCount: 4, noDoorStep: true, ownNumbers: true, layout: RS1_LAYOUT,
  drawDoor: (m, _b, X, s, d0, d1) => door(m, X, s, d0, d1),
  // 860 mm wheels, 2.5 m wheelbase, the bogies 14.64 m apart
  bogieCentres: 14.64, wheelR: WHEEL, wheelbase: WHEELBASE, bolster: 0.82,
  drawBogie: (m, xc, at) => drawBogie(m, xc, !at.cab),
  endBogies: [TRUCKS[0] - JOIN, TRUCKS[1] - JOIN], midBogies: [MID_TRUCKS[0], MID_TRUCKS[1]],
  // on the motor cars next to the driving trailers, over the end away from them (the six-coach panorama)
  pantographsBesideEnds: true, pantographAt: MID - PANTOGRAPH, pantographSeat: BODY.C,
  drawPantograph: (m, x, _y, raised) => pantograph(m, x, raised, 1),
  middleCarAt: (n, k) => (n > 3 && k === n - 2 ? { pantographAt: PANTOGRAPH, drawPantograph: (m, x, _y, raised) => pantograph(m, x, raised, -1), fittings: (m, _b, X, at) => carFittings(m, X, at.end, true) } : undefined),
  jointShroudProfile: SHROUD, lodShroudProfile: [[-1.28, 1.0], [1.28, 1.0], [1.1, 3.7], [-1.1, 3.7]],
  fittings: (m, _b, X, at) => carFittings(m, X, at.end),
  cars: [4, 6, 8],
  liveries: { dmrc: LIVERY },
  lodRoof: { d: [END_UNITS[0]![1], END_UNITS[0]![2]], hw: 1.0, y: [3.85, 4.36], mat: "podGrey" },
  lodMiddleRoofBlocks: MID_UNITS.map((u) => ({ d: [Math.min(u[1], u[2]), Math.max(u[1], u[2])] as const, hw: 1.0, y: [3.85, 4.36] as const, mat: "podGrey" })),
  weight: { end: 42, middle: 40 }, power: 500, maxspeed: 80,
};

const PARAMS = seriesParams(DELHI_METRO);

export function dmrcRs1(v?: ParamValues): MeshBuilder { return buildSeries(DELHI_METRO, PARAMS, v); }
export function dmrcRs1Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(DELHI_METRO, PARAMS, v); }
