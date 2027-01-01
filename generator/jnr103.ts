// JNR's 103 series commuter units (1963 - 1984) on the series kit's cars (shinkansen.ts): the driving ends
// of jnr103Nose.ts, the sides, roof and running gear of jnr103Car.ts, measured on the photographs in
// assets/jnr-103/SOURCES.md. Each livery is one photographed car with its own face: orange the low cab of
// Kuha 103-1 as preserved, its door-pocket windows plated over; Yamanote green the high cab of Kuha
// 103-347 in JNR days. Used by jpEmus.ts. See docs/models/jp-emus.md, "The 103 series".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, type Cab, drawNose, FACE, JOIN, REACH, ROOF } from "./jnr103Nose.ts";
import { carFittings, DOOR_Y, DOORS, door103, drawBogie, HALF_DOOR, PANTOGRAPH_AT, pantographGear, SASH_Y, sashes, TRUCKS, WHEEL, WHEELBASE } from "./jnr103Car.ts";

const { W, Y, S, C, B, A } = BODY;

/** The kit's cab face left open: it draws the driving end as its fitting; the distant model keeps a flat face of its own. */
const faceOf = (cab: Cab): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 1.9, reach: REACH, roofFrom: C, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: FACE[cab].glass.hw, y: FACE[cab].glass.y },
  fittings: (m, n) => drawNose(m, (d) => n.s.e * (n.s.xTip - d), cab),
  lodBands: [[0, 9, "body"]],
  lod: { profile: [[B, 0], [3.55, 0], [C, 0.06]], corner: [[B, 0.06], [C, 0.06]], rows: [B, 3.55, C] },
});

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const COMMON: Record<string, MaterialSpec> = {
  black: c("#17181a", 0.5), white: c("#f1f0ea", 0.5), blind: c("#eeeee2", 0.45), rollers: c("#33352c", 0.5), rollerInk: c("#aaa678", 0.5), signInk: c("#dfe2e2", 0.5),
  glass: pane("#2f3a3f"), screenGlass: pane("#34454a"), pillar: c("#e3e6e7", 0.25), silver: c("#d4d8d9", 0.35), steelBand: c("#c3c7cc", 0.25), rubberEdge: c("#191a1c", 0.7),
  lampRim: c("#a9adb0", 0.3), lampHead: { color: "#f5f3e6", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#7e1713", roughness: 0.3, lamp: { role: "tail" } }, sideLamp: c("#d9dad4", 0.4),
  wiper: c("#55595b", 0.5), grille: c("#4d5153", 0.7), insulatorGrey: c("#d5d7d6", 0.4),
  under: c("#1d1e20", 0.85), underSteel: c("#45474a", 0.7), coupler: c("#5b5d5f", 0.6), couplerFace: c("#8c8e8f", 0.5), pipe: c("#3b3d40", 0.7), hose: c("#27282b", 0.8),
  cockWhite: c("#eef0ee", 0.5), cockRed: c("#c9382a", 0.5), cockYellow: c("#dd9c22", 0.5), ladder: c("#77797b", 0.6),
  case: c("#67635d", 0.75), caseDark: c("#3e3f40", 0.8),
  bogieFrame: c("#5a554f", 0.75), bogieLight: c("#77706a", 0.7), boxCover: c("#87827c", 0.6), spring: c("#7a756f", 0.6), springGap: c("#2b2a29", 0.8), damper: c("#8f8d88", 0.5), tread: c("#4a4745", 0.6), wheelPlate: c("#4b4946", 0.65),
};

const livery = (title: string, number: string, own: Record<string, MaterialSpec>): ShinkansenLivery => ({
  title, number, palette: { ...COMMON, ...own }, bands: [[0, 9, "body"]], roof: "roofG", skirt: "body",
});
const LIVERIES: Record<string, ShinkansenLivery> = {
  // vermilion (shu-iro 1), black blinds in wide dark frames
  chuo: livery("Chuo orange", "KUHA 103-1", {
    body: c("#ee6717", 0.38), recess: c("#b84a10", 0.5), recessHead: c("#7c300c", 0.6), seam: c("#8f3a0f", 0.6), steelRim: c("#4b4c48", 0.45), boxRim: c("#45463f", 0.45), sill: c("#8d9092", 0.5), ink: c("#f1f0ea", 0.5),
    roofG: c("#8d9092", 0.65), plinth: c("#7f8284", 0.65), hood: c("#9b9ea0", 0.55), hoodEnd: c("#5d6063", 0.6), vent: c("#a9acad", 0.55),
    // the preserved car's running gear is newly painted black
    bogieFrame: c("#38383a", 0.7), bogieLight: c("#4a4b4d", 0.65), boxCover: c("#5b5c5e", 0.6), spring: c("#5d5f62", 0.6), springGap: c("#1b1b1d", 0.8), case: c("#4b4649", 0.75), caseDark: c("#2f3032", 0.8),
  }),
  // yellow green (ki-midori 6), white blinds, the roof newly painted pale
  yamanote: livery("Yamanote green", "KUHA 103-347", {
    body: c("#85c65a", 0.38), recess: c("#5b8f3e", 0.5), recessHead: c("#3a5f22", 0.6), seam: c("#3f6626", 0.6), steelRim: c("#b9bdbe", 0.35), boxRim: c("#a3a7a9", 0.35), sill: c("#dcdedb", 0.4), ink: c("#1b1c1e", 0.5),
    roofG: c("#c3c5c1", 0.65), plinth: c("#8b7f76", 0.65), hood: c("#b9bcbd", 0.55), hoodEnd: c("#6a6d72", 0.6), vent: c("#d3d5d4", 0.5),
  }),
};

/** The kit's layout on a body that begins `from` behind the face. */
const layoutOf = (end: boolean): SeriesLayout => {
  const from = end ? JOIN : 0;
  return {
    doors: DOORS.map((d, i): [number, number, number] => [d - HALF_DOOR - from, d + HALF_DOOR - from, i % 2 ? -1 : 1]),
    windows: sashes(end).map((w): [number, number] => [w[0] - from, w[1] - from]),
  };
};

const seriesWith = (cab: Cab): ShinkansenSeries => ({
  // 20.0 m over the couplers, 19.5 m bodies 2.8 m wide with upright sides, 3.65 m high, floor 1.2 m
  endLength: 20.0, midLength: 20.0, W, Y, S, C, lean: 1, B, A, tiltSection: { wa: 1, wl: 1, roof: ROOF },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(cab), ownCabCoupler: true, couplerY: 0.88,
  layout: { end: layoutOf(true), middle: layoutOf(false) },
  windows: [[SASH_Y[0], SASH_Y[1]]], windowW: 0.92, pitch: 1.2, door: DOOR_Y, doorW: 2 * HALF_DOOR, doorCount: 4, doorGlassW: 0.4, doorGlassPair: 0.65, noDoorStep: true, ownNumbers: true,
  drawDoor: (m, _b, X, s, d0, d1) => door103(m, X, s, d0, d1, cab),
  // bogies 13.8 m apart; the PS16 over the motor car's leading bogie, one in the 4-car
  // Kuha-Moha-Moha-Kuha set (the Moha 102 has none)
  bogieCentres: 13.8, wheelR: WHEEL, wheelbase: WHEELBASE.motor, endCarBogie: { wheelbase: WHEELBASE.trailer, wheelR: WHEEL },
  drawBogie: (m, xc) => drawBogie(m, xc, true),
  endBogies: [TRUCKS[0] - JOIN, TRUCKS[1] - JOIN], midBogies: [TRUCKS[0], TRUCKS[1]],
  pantograph: "diamond", pantographAt: PANTOGRAPH_AT, onePantograph: true, pantographFittings: pantographGear,
  fittings: (m, b, X, at) => carFittings(m, X, b, at.end, cab),
  liveries: LIVERIES,
  lodRoof: { d: [8.1, 11.7], hw: 0.9, y: [3.6, 3.93], mat: "hood" },
  lodMiddleRoofBlocks: [{ d: [8.1, 11.7], hw: 0.9, y: [3.6, 3.93], mat: "hood" }],
  weight: { end: 30, middle: 40 }, power: 440, maxspeed: 100,
});

export const S103: ShinkansenSeries = seriesWith("low");
const S103_HIGH: ShinkansenSeries = seriesWith("high");
const faced = (v?: ParamValues): ShinkansenSeries => (v?.livery === "yamanote" ? S103_HIGH : S103);
const P = seriesParams(S103);

export function jnr103(v?: ParamValues): MeshBuilder { return buildSeries(faced(v), P, v); }
export function jnr103Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(faced(v), P, v); }
