// Hankyu's 9000 series (2006) on the series kit's cars (shinkansen.ts): the driving ends of
// hankyu9000Nose.ts, the sides, roof and running gear of hankyu9000Car.ts, measured on the photographs in
// assets/hankyu-9000/SOURCES.md. Each livery is one photographed motor car: 9000 on a limited express to
// Umeda with its marker lamps lit, 9002 on an express to Takarazuka with its tail lamps lit. Used by
// jpEmus.ts. See docs/models/jp-emus.md, "Hankyu 9000 series".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawNose, JOIN, REACH, ROOF, type Unit } from "./hankyu9000Nose.ts";
import { carFittings, DOOR_Y, door9000, doorsOf, drawBogie, HALF_DOOR, PANE_R, PANE_Y, PANTOGRAPHS, pantographs, trucksOf, WHEEL, WHEELBASE, WIDE, windowsOf } from "./hankyu9000Car.ts";

const { W, Y, S, C, B, A } = BODY;

/** The kit's cab face left open: it draws the driving end as its fitting; the distant model keeps a plain face of its own. */
const faceOf = (unit: Unit): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 2.93, reach: REACH, roofFrom: C, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.28, y: [1.97, 3.45] },
  fittings: (m, n) => drawNose(m, (d) => n.s.e * (n.s.xTip - d), unit),
  lodBands: [[0, 3.5, "body"], [3.5, 9, "roofG"]],
  lod: { profile: [[B, 0.08], [3.5, 0.08], [C, 0.14]], corner: [[B, 0.3], [C, 0.3]], rows: [B, 3.5, C] },
});

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const shiny = (color: string, metallic: number, roughness: number): MaterialSpec => ({ color, metallic, roughness });
const COMMON: Record<string, MaterialSpec> = {
  // the glossy maroon, and the same in the shade of the eave, the doorways and the lamps' pockets
  body: c("#641c2b", 0.2), bodyShade: c("#2b0b12", 0.45), hem: c("#5f3528", 0.6), gapStrip: c("#3b2023", 0.6),
  roofG: c("#e4dccb", 0.5), roofShade: c("#8f887a", 0.7), hollow: c("#b9b1a1", 0.65), deck: c("#8b8780", 0.75),
  stainless: shiny("#9d9890", 0.35, 0.4), frameShade: c("#4a4744", 0.6), chrome: shiny("#dcdddd", 0.5, 0.2), silver: shiny("#d3d2cc", 0.35, 0.3), sill: c("#b9b8b3", 0.4), mullion: c("#1a1b1d", 0.5),
  glass: pane("#2c3d38"), screenGlass: pane("#1f2a2c"), black: c("#17181a", 0.5), white: c("#f2f1ec", 0.45), gold: shiny("#cdbb8c", 0.4, 0.35),
  blind: c("#25282a", 0.5), signRed: c("#c3222e", 0.5), signYellow: c("#ffdf3f", 0.5), signInk: c("#1b1c1e", 0.5), ledAmber: c("#f0a030", 0.4), ledRed: c("#e8452f", 0.4),
  lampPlate: c("#b6b6b2", 0.45), lampRim: c("#8d8f8f", 0.35), lampBox: c("#2b2d2f", 0.45), lampHead: { color: "#f6f4ea", roughness: 0.2, lamp: { role: "head" } },
  lampRed: { color: "#7b6a68", roughness: 0.3, lamp: { role: "tail" } }, lampRedLit: { color: "#ee2f4c", roughness: 0.3, lamp: { role: "tail" } }, marker: c("#eef0ff", 0.3), markerOff: c("#5d6a6b", 0.35), sideLamp: c("#8d1a1c", 0.35),
  wiper: c("#1f2021", 0.6), tread9: c("#4c1a22", 0.7), grille: c("#55575a", 0.7), vent: c("#a9a69d", 0.55), insulatorGrey: c("#d5d7d6", 0.4),
  skirtL: c("#c9cbcc", 0.5), skirtLow: c("#b4b7ba", 0.5), under: c("#1b1b1c", 0.85), underSteel: c("#46423e", 0.75), coupler: c("#55504b", 0.6), couplerFace: c("#8a8680", 0.5), roller: shiny("#9a8455", 0.4, 0.4), rust: c("#84594a", 0.7), hose: c("#26262a", 0.8),
  // brake dust over everything below the floor
  case: c("#79604b", 0.75), caseLight: c("#8f755d", 0.7), caseDark: c("#453b33", 0.8),
  bogieFrame: c("#4d4239", 0.75), bogieLight: c("#6f5d4c", 0.7), boxCover: c("#6d5c4b", 0.65), springGap: c("#2a2725", 0.8), airSpring: c("#1f1f20", 0.75), damper: c("#8a7f72", 0.5), tread: c("#4a4745", 0.6), wheelPlate: c("#4f443b", 0.7),
};

const livery = (title: string, number: string): ShinkansenLivery => ({ title, number, palette: COMMON, bands: [[0, 9, "body"]], roof: "roofG", skirt: "hem" });
const LIVERIES: Record<string, ShinkansenLivery> = { maroon: livery("Hankyu maroon", "9000"), allMaroon: livery("Plain maroon", "9002") };

/** The kit's layout on a body that begins `from` behind the face. */
const layoutOf = (end: boolean): SeriesLayout => {
  const from = end ? JOIN : 0;
  return {
    doors: doorsOf(end).map((d, i): [number, number, number] => [d - HALF_DOOR - from, d + HALF_DOOR - from, i % 2 ? -1 : 1]),
    windows: windowsOf(end).map((w): [number, number] => [w[0] - from, w[1] - from]),
  };
};

const seriesWith = (unit: Unit): ShinkansenSeries => ({
  // 19.0 m over the couplers, 2.75 m wide with upright sides, the roof's cover 3.97 m high
  endLength: 19.0, midLength: 19.0, W, Y, S, C, lean: 1, B, A, tiltSection: { wa: 1, wl: 1, roof: ROOF }, wholeSkirt: true, bodyStep: 4,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(unit), ownCabCoupler: true, couplerY: 0.88,
  layout: { end: layoutOf(true), middle: layoutOf(false) },
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: WIDE, pitch: 5.73, windowCornerR: PANE_R, windowFrameMat: "silver",
  door: DOOR_Y, doorW: 2 * HALF_DOOR, doorCount: 3, doorGlassW: 0.39, doorGlassPair: 0.69, noDoorStep: true, ownNumbers: true,
  drawDoor: (m, _b, X, s, d0, d1) => door9000(m, X, s, d0, d1),
  bogieCentres: 13.0, wheelR: WHEEL, wheelbase: WHEELBASE, endCarBogie: { wheelbase: WHEELBASE, wheelR: WHEEL },
  drawBogie: (m, xc, at) => drawBogie(m, xc, at.cab),
  endBogies: [trucksOf(true)[0] - JOIN, trucksOf(true)[1] - JOIN], midBogies: [trucksOf(false)[0], trucksOf(false)[1]],
  // the motor car 9000 carries two single-arm pantographs, one over each bogie; the trailers none
  endPantograph: true, pantographAt: PANTOGRAPHS[0] - JOIN, pantographSeat: 3.735,
  drawPantograph: (m, x, _roof, raised) => pantographs(m, x, raised),
  fittings: (m, _b, X, at) => carFittings(m, X, at.end, unit),
  liveries: LIVERIES,
  lodRoof: { d: [0.6, 18.18], hw: 0.82, y: [3.6, 3.95], mat: "roofG" },
  lodMiddleRoofBlocks: [{ d: [0.3, 18.2], hw: 0.82, y: [3.6, 3.95], mat: "roofG" }],
  weight: { end: 32, middle: 36 }, power: 600, maxspeed: 115,
});

export const HANKYU9000: ShinkansenSeries = seriesWith("u9000");
const HANKYU9002: ShinkansenSeries = seriesWith("u9002");
const shown = (v?: ParamValues): ShinkansenSeries => (v?.livery === "allMaroon" ? HANKYU9002 : HANKYU9000);
const P = seriesParams(HANKYU9000);

export function hankyu9000(v?: ParamValues): MeshBuilder { return buildSeries(shown(v), P, v); }
export function hankyu9000Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(shown(v), P, v); }
