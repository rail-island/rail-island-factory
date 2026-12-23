// The CKD T 669.1 (CD 771) "Cmelak": a Co'Co' diesel-electric hood unit for heavy
// shunting and freight, the CME3 of the Soviet railways. Redrawn from photographs
// (assets/cd-771/SOURCES.md, "Measured on photographs"): the hoods and the cab in
// cd771Body.ts, what they stand on in cd771Under.ts, the liveries and the distant
// model here. The vlakosimdb drawing the first version followed
// (assets/cd-771/native, dieselComparison.ts) has the proportions right; the hood
// ends, the grilles, the cab roof and the paint follow the photographs.
//
// Metres, +X toward the short hood, +Y up, +Z right, the rail top at y = 0. The
// drawing's x runs from its left buffer, the short hood at the left: 17.6 m of it
// are the published 17.24 m, so Factory X = (8.8 - x) * K. 8.66 m between the
// pivots, 2 x 2.0 m bogie wheelbase, 1.05 m wheels.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber, type Band } from "./cd163.ts";
import { LOD_GLASS, type LodBand, type LodShell } from "./lodKit.ts";
import { locoLod } from "./lodLocos.ts";
import { DIESEL_PALETTE, paint } from "./dieselParts.ts";
import { CAB_EAVE, CAB_ROOF, CAB_X, EAVE, HOOD_ROOF, HOOD_W, cd771Body, cabHalf, endX, type Cd771BodyLook } from "./cd771Body.ts";
import { DECK, HEAD, HEAD_W, PIVOT, SILL, SILL_X, W, cd771Under, type Cd771UnderLook } from "./cd771Under.ts";

export interface Cd771Livery extends Cd771BodyLook, Cd771UnderLook {
  title: string;
  source: string;
  numberSource: string;
  palette: Record<string, MaterialSpec>;
}

const C = (hex: string, roughness = 0.5) => paint(hex, roughness);
/** A paint with the darker shade its seams are drawn in and the one a sloped lid gathers. */
const shades = (name: string, hex: string, seam: string, dim = hex): Record<string, MaterialSpec> => ({ [name]: C(hex), [`${name}Seam`]: C(seam), [`${name}Dim`]: C(dim) });

const GREEN_CREAM: Band[] = [[DECK, 2.945, "green"], [2.945, 3.545, "cream"], [3.545, EAVE, "green"]];
const RED_YELLOW: Band[] = [[DECK, 2.1, "red"], [2.1, 2.74, "yellow"], [2.74, EAVE, "red"]];

export const CD771_LIVERIES: Readonly<Record<"cd771" | "cd771No235" | "cd771No421", Cd771Livery>> = {
  cd771: {
    title: "CD 771",
    source: "cd 771",
    number: runningNumber("771", "099"),
    numberSource: "771 099-9 of CD Cargo, the paint and the sign photographed on it (photo-771-099-three-quarter.jpg)",
    palette: {
      ...shades("green", "#128a55", "#0a5534", "#6b4238"), ...shades("cream", "#ddd6be", "#a39a80"),
      red: C("#cf432c"), sill: C("#86463b", 0.75), sillSeam: C("#5a2d27", 0.8), wing: C("#5c3a33", 0.8), roofBrown: C("#64463f", 0.8), louvreBrown: C("#6a4439", 0.8), shutterDark: C("#3a2a26", 0.8),
      bogie: C("#352e2b", 0.85), bogieEdge: C("#4b423d", 0.8), spring: C("#645850", 0.75), buffer: C("#4b3f39", 0.8), beam: C("#77503f", 0.8), tank: C("#5a4c42", 0.8), rail: C("#aca58f", 0.6), boardRed: C("#b02a2c"), boardPale: C("#dbcd9c"),
    },
    hood: GREEN_CREAM, lines: { mat: "cream", vee: false }, roof: "roofBrown", roofEdge: "green", head: "green",
    cab: [[DECK, 2.945, "green"], [2.945, 3.59, "cream"], [3.59, CAB_EAVE, "green"]], cabRoof: "roofBrown",
    louvre: "louvreBrown", shutterFrame: "cream", openShutter: "shutterDark", lampRim: "trim", handle: "greenSeam", mark: "cargo",
    endPlate: "red", sill: "sill", sillSeam: "sillSeam", wing: "wing", rail: "rail", middleRail: true, gangway: false, boards: ["boardRed", "boardPale"],
  },
  cd771No235: {
    title: "CD 771 235",
    source: "cd_771.235",
    number: runningNumber("771", "172"),
    numberSource: "771 172-4, photographed in this paint from both sides and at the short hood (photo-771-172-*.jpg); no photograph of a 771 235 was found",
    palette: {
      ...shades("green", "#1f7352", "#124a34", "#28805b"), cabGreen: C("#478d72"), ...shades("cream", "#ebe5ca", "#a8a189"),
      red: C("#d63a28"), sillSeam: C("#8f2419"), rail: C("#dcd8c6"), boardRed: C("#cf2f2a"), boardPale: C("#f0eee6"),
      slot: C("#3d3a31", 0.9), beam: C("#474d54", 0.7), tank: C("#33373c", 0.75),
    },
    hood: GREEN_CREAM, lines: { mat: "cream", vee: true }, roof: "green", roofEdge: "green", head: "green",
    cab: [[DECK, 2.945, "green"], [2.945, 3.59, "cream"], [3.59, CAB_EAVE, "green"]], cabRoof: "cabGreen",
    lampRim: "red", handle: "rail", mark: "cd",
    endPlate: "red", sill: "red", sillSeam: "sillSeam", wing: "red", rail: "rail", middleRail: false, gangway: true, boards: ["boardRed", "boardPale"],
  },
  cd771No421: {
    title: "CD 771 421",
    source: "cd_771.421",
    number: runningNumber("771", "078"),
    numberSource: "771 078-3 of the CSD, photographed in red with the yellow band, grey roof and grey frame (photo-771-078-red.jpg); no photograph of a 771 421 was found",
    palette: {
      ...shades("red", "#9e2a26", "#641613", "#b04a40"), ...shades("yellow", "#d6a832", "#8f6e1c"),
      frameGrey: C("#8f8e88", 0.7), frameSeam: C("#5f5e59", 0.8), roofGrey: C("#9a9c9b", 0.7), rail: C("#b4b4ae", 0.6),
      beam: C("#b3b2aa", 0.7), tank: C("#85857e", 0.75), boardDark: C("#2b2a28", 0.8), boardPale: C("#a58a35", 0.7),
    },
    hood: RED_YELLOW, roof: "roofGrey", roofEdge: "roofGrey", head: "red",
    cab: [[DECK, 2.1, "red"], [2.1, 2.8, "yellow"], [2.8, CAB_EAVE, "red"]], cabRoof: "roofGrey",
    lampRim: "trim", handle: "redSeam",
    endPlate: "frameGrey", sill: "frameGrey", sillSeam: "frameSeam", wing: "frameGrey", rail: "rail", middleRail: false, gangway: false, bufferRim: "roofGrey", boards: ["boardDark", "boardPale"],
  },
};

/** The fittings every livery shares; a livery overrides what its photograph shows in another shade. */
const SHARED: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  deck: C("#3a3b3a", 0.9), under: C("#1f2123", 0.85), bogie: C("#2c2f32", 0.8), bogieEdge: C("#3d4145", 0.75), spring: C("#5a5e62", 0.7), steel: C("#57595c", 0.55), wheel: C("#2a2b2d", 0.75),
  buffer: C("#3b3d3f", 0.7), hoseBlack: C("#19191b", 0.85), cockRed: C("#b52a26"), cockYellow: C("#dfbf22"), stepYellow: C("#e6c21c", 0.6), fallPlate: C("#2f3134", 0.85),
  slot: C("#26211d", 0.9), rubberRim: C("#1c1d1f", 0.7), paneRim: C("#cfd2d0", 0.5), plateRim: C("#e4e2da"), trim: C("#b9bab6", 0.5), aerial: C("#a5552c", 0.7),
  cargoNavy: C("#1b3f86"), cargoBlue: C("#2f6fc0"),
};

export const CD771_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cd771No235",
  values: Object.entries(CD771_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];

export const CD771_NUMBER = CD771_LIVERIES.cd771No235.number;

/** The drawing's metres along the locomotive to the published length (dieselComparison.ts). */
export const K = 0.98;

const liveryOf = (params?: ParamValues): Cd771Livery => CD771_LIVERIES[resolveParams(CD771_PARAMS, params).livery as keyof typeof CD771_LIVERIES];

export function cd771(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const m = new MeshBuilder({ ...SHARED, ...l.palette });
  cd771Body(m, l);
  cd771Under(m, l);
  return m;
}

/** The cab wall's main paint under the windows. */
const lodFoot = (l: Cd771Livery): string => l.cab.reduce((a, b) => (Math.min(b[1], 2.9) - b[0] > Math.min(a[1], 2.9) - a[0] ? b : a))[2];

/**
 * The CD 771 for distant views (docs/models/lod.md, lodLocos.ts): one hood from end
 * to end with its bands and the end louvre, the cab under its round
 * roof, the walkway sill, the end plates, the tank and the bogies.
 */
export function cd771Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(params);
  const half = (ring: Ring, picks: readonly number[]) => picks.map((i) => [ring[i]![1], Math.max(0.1, ring[i]![0])] as const);
  const hoodTop = HOOD_ROOF[5]![1], cabTop = CAB_ROOF[6]![1], louvre = l.louvre ?? "slot";
  const bands: LodBand[] = [...l.hood, [EAVE, hoodTop, l.roof]];
  // one hood from end to end, running through the cab
  const hood: LodShell = {
    y0: DECK, tip: [[DECK, endX(DECK)], [EAVE, endX(EAVE)], [hoodTop, endX(EAVE) + 0.25]], hw: [[DECK, HOOD_W], [EAVE, HOOD_W], ...half(HOOD_ROOF, [3, 5])],
    side: bands, end: bands, roof: l.roof,
    endWindows: [{ u: [-0.19, 0.19], y: [2.09, 3.57], mat: louvre, optional: 20 }],
  };
  const [c0, c1] = CAB_X;
  const cabBands: LodBand[] = [...l.cab, [CAB_EAVE, cabTop, l.cabRoof]];
  const cab: LodShell = {
    y0: DECK, xc: (c0 + c1) / 2, tip: [[DECK, (c1 - c0) / 2], [cabTop, (c1 - c0) / 2]], hw: [[DECK, W], [CAB_EAVE, cabHalf(CAB_EAVE)], ...half(CAB_ROOF, [3, 6])],
    // the side windows take nearly the cab's whole length: a band of glass
    side: [[DECK, 2.9, lodFoot(l)], [2.9, CAB_EAVE, LOD_GLASS], [CAB_EAVE, cabTop, l.cabRoof]], end: cabBands, roof: l.cabRoof,
    endWindows: [-1, 1].map((s) => ({ u: s > 0 ? [1.03, 1.41] as const : [-1.41, -1.03] as const, y: [2.94, 3.72] as const, mat: LOD_GLASS, optional: 0.3 })),
  };
  return locoLod({
    palette: { ...SHARED, ...l.palette },
    shells: [hood, cab],
    boxes: [
      { name: "sill", mat: l.sill, x: [-SILL_X, SILL_X], y: [SILL, DECK], w: W },
      { name: "fuel tank", mat: "tank", x: [-1.07, 1.07], y: [0.3, SILL], w: 1.45, top: false, optional: 35 },
      ...[-1, 1].map((e) => ({ name: "end plate", mat: l.endPlate, x: e > 0 ? [SILL_X, HEAD] as const : [-HEAD, -SILL_X] as const, y: [0.7, DECK] as const, w: HEAD_W, optional: 30 })),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 2.72, top: SILL })),
  }, budget);
}
