// JR East's E235 series commuter units (2015 on) on the series kit's cars (shinkansen.ts): the driving ends
// of jrE235Nose.ts, the sides, roof and running gear of jrE235Car.ts, measured on the photographs in
// assets/jr-e235/SOURCES.md. Each livery is one photographed unit: Yamanote green the line's set 01 (Kuha
// E235-1, Moha E235-1), Yokosuka blue the 1000 subseries' set F-12 with its electric coupler end, Kuha
// E234-1012. Used by jpEmus.ts. See docs/models/jp-emus.md, "The E235".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawNose, JOIN, REACH, ROOF, type Sub } from "./jrE235Nose.ts";
import { AIRCON, carFittings, DOOR_Y, doorE235, doorsOf, drawBogie, HALF_DOOR, MID_TRUCKS, PANE_R, PANE_Y, pantographGear, TRUCKS, WHEEL, WHEELBASE, windowsOf } from "./jrE235Car.ts";

const { W, Y, S, C, B, A, wa, wl } = BODY;

/** The distant face: the frame's foot, the field, the black with the windscreen in it, the frame's head. */
const LOD_FACE: Record<Sub, ReadonlyArray<[number, number, string]>> = {
  s0: [[0, 1.69, "frame"], [1.69, 3.53, "cabMask"], [3.53, 9, "frame"]],
  s1000: [[0, 1.6, "frame"], [1.6, 1.935, "cream"], [1.935, 3.53, "cabMask"], [3.53, 9, "frame"]],
};

/** The kit's cab face left open: it draws the driving end as its fitting; the distant model keeps a flat face of its own. */
const faceOf = (sub: Sub): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 3.1, reach: REACH, roofFrom: C, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.32, y: [2.17, 3.135] },
  fittings: (m, n) => drawNose(m, (d) => n.s.e * (n.s.xTip - d), sub),
  lodBands: LOD_FACE[sub],
  lod: { profile: [[B, 0.12], [1.1, 0], [3.58, 0], [C, 0.04]], corner: [[B, 0.05], [C, 0.05]], rows: [B, 1.1, C] },
});

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const COMMON: Record<string, MaterialSpec> = {
  ss: c("#c0c3c5", 0.32), steelLeaf: c("#bfc2c4", 0.3), steelDark: c("#8e9193", 0.35), doorFrame: c("#a4a7a9", 0.3), sillBand: c("#9fa2a4", 0.4), silver: c("#dadddf", 0.25), gutter: c("#aeb1b4", 0.4),
  seam: c("#3a3c3e", 0.6), seamLight: c("#8b8e91", 0.5), rubberEdge: c("#17181a", 0.6), black: c("#131416", 0.45), cabMask: c("#17181b", 0.25), bar: c("#4b4e52", 0.4), bezel: c("#7e8488", 0.35),
  glass: pane("#2b3237"), screenGlass: pane("#2a353b"), ink: c("#4b4e51", 0.5), emblem: c("#7d8184", 0.45), wiper: c("#6b6f72", 0.5),
  ledWhite: c("#f3f5ff", 0.4), sideLamp: c("#d8d9d2", 0.4), lampRim: c("#d3d7d8", 0.3),
  lampHead: { color: "#fbfbf4", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#3f0d11", roughness: 0.3, lamp: { role: "tail" } },
  roofG: c("#b7babd", 0.55), hood: c("#d3d6d7", 0.45), louvre: c("#7f8487", 0.6), hoodSide: c("#cfd2d3", 0.45), hoodDome: c("#a9acaf", 0.5), plinth: c("#93979a", 0.6), grille: c("#4f5356", 0.7), aerial: c("#6d7276", 0.55), roofPipe: c("#45494e", 0.6), insulatorGrey: c("#c9cccd", 0.4),
  skirtG: c("#3d4247", 0.6), under: c("#1b1c1e", 0.85), underSteel: c("#44474a", 0.7), coupler: c("#4e4a46", 0.6), couplerFace: c("#8b857d", 0.45), pipe: c("#3a3c3f", 0.7), hose: c("#202124", 0.8), latch: c("#a8abad", 0.5),
  coverGrey: c("#6d7277", 0.5), case: c("#45494e", 0.65), caseDark: c("#33363a", 0.75), caseLight: c("#a9adb0", 0.5),
  bogieFrame: c("#43474b", 0.65), bogieLight: c("#4f5458", 0.6), boxCover: c("#62676b", 0.55), springGap: c("#232426", 0.8), airSpring: c("#1f2022", 0.75), damper: c("#8a8f93", 0.45), tread: c("#4a4745", 0.6), wheelPlate: c("#4b4946", 0.65),
};
const LIVERIES: Record<string, ShinkansenLivery> = {
  // stainless with green doors and panels over them, the green frame round the black face
  yamanote: {
    title: "Yamanote green", number: "01", bands: [[0, 9, "ss"]], roof: "roofG", skirt: "ss",
    palette: { ...COMMON, green: c("#70c24e", 0.38), frame: c("#7cc242", 0.35), frameIn: c("#64a433", 0.45), frameShade: c("#4e8a2a", 0.5), field: c("#92d468", 0.38), ledLine: c("#4fb24a", 0.4) },
  },
  // the Yokosuka line's navy and cream, "suka-iro", on plain stainless with plain doors
  yokosuka: {
    title: "Yokosuka blue", number: "F-12", bands: [[0, 9, "ss"]], roof: "roofG", skirt: "ss",
    lodSides: [[0, 1.505, "ss"], [1.505, 1.64, "blue"], [1.64, 1.775, "cream"], [1.775, 3.047, "ss"], [3.047, 3.165, "cream"], [3.165, 9, "blue"]],
    palette: { ...COMMON, blue: c("#2443b4", 0.38), cream: c("#e6dbc0", 0.42), frame: c("#2347c4", 0.35), frameIn: c("#1a3596", 0.45), frameShade: c("#13266b", 0.5), field: c("#2549c9", 0.38), ledGreen: c("#3a9c57", 0.4), ledBlue: c("#2f86d6", 0.4), button: c("#d8a81e", 0.45) },
  },
};

/** The kit's layout on a body that begins `from` behind the face. */
const layoutOf = (end: boolean): SeriesLayout => {
  const from = end ? JOIN : 0;
  return {
    doors: doorsOf(end).map((d, i): [number, number, number] => [d - HALF_DOOR - from, d + HALF_DOOR - from, i % 2 ? -1 : 1]),
    windows: windowsOf(end).map((w): [number, number] => [w[0] - from, w[1] - from]),
  };
};

const seriesWith = (sub: Sub): ShinkansenSeries => ({
  // 20.0 m over the couplers, bodies 19.57 and 19.5 m, 2.95 m wide, 3.62 m high, floor 1.13 m
  endLength: 20.0, midLength: 20.0, W, Y, S, C, lean: 1, B, A, tiltSection: { wa: wa / W, wl: wl / W, roof: ROOF, foldLower: true }, wholeSkirt: true, bodyStep: 4,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(sub), ownCabCoupler: true, couplerY: 0.85,
  layout: { end: layoutOf(true), middle: layoutOf(false) },
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.98, pitch: 4.82, windowCornerR: PANE_R, windowFrameMat: "rubberEdge",
  door: DOOR_Y, doorW: 2 * HALF_DOOR, doorCount: 4, doorGlassW: 0.4, doorGlassPair: 0.58, noDoorStep: true, ownNumbers: true,
  drawDoor: (m, _b, X, s, d0, d1) => doorE235(m, X, s, d0, d1, sub),
  // bogies 13.8 m apart; one single-arm pantograph over the motor car's rear bogie
  bogieCentres: 13.8, wheelR: WHEEL, wheelbase: WHEELBASE, endCarBogie: { wheelbase: WHEELBASE, wheelR: WHEEL },
  drawBogie: (m, xc, at) => drawBogie(m, xc, !at.cab, sub),
  endBogies: [TRUCKS[0] - JOIN, TRUCKS[1] - JOIN], midBogies: [MID_TRUCKS[0], MID_TRUCKS[1]],
  pantographAt: 16.5, pantographFittings: pantographGear,
  fittings: (m, _b, X, at) => carFittings(m, X, at.end, sub),
  liveries: LIVERIES,
  lodRoof: { d: [7.95, AIRCON.end[2]], hw: 1.05, y: [3.5, 3.95], mat: "hood" },
  lodMiddleRoofBlocks: [{ d: [AIRCON.middle[2], 11.5], hw: 1.05, y: [3.5, 3.95], mat: "hood" }],
  weight: { end: 28, middle: 33 }, power: 560, maxspeed: 120,
});

export const E235: ShinkansenSeries = seriesWith("s0");
const E235_1000: ShinkansenSeries = seriesWith("s1000");
const numbered = (v?: ParamValues): ShinkansenSeries => (v?.livery === "yokosuka" ? E235_1000 : E235);
const P = seriesParams(E235);

export function jrE235(v?: ParamValues): MeshBuilder { return buildSeries(numbered(v), P, v); }
export function jrE235Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(numbered(v), P, v); }
