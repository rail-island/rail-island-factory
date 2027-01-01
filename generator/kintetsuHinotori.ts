// Kintetsu's 80000 series "Hinotori" (2020) on the series kit's cars (shinkansen.ts): the premium end of
// kintetsuHinotoriNose.ts, the sides, roofs and running gear of kintetsuHinotoriCar.ts, measured on the
// photographs in assets/kintetsu-hinotori/SOURCES.md. The photographed unit is the eight-car set HV52
// (80152 leading). Used by jpEmus.ts. See docs/models/jp-emus.md, "The Hinotori".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawNose, JOIN, REACH, ROOF } from "./kintetsuHinotoriNose.ts";
import { BOGIE, carFittings, DECK, DECK_Y, DOOR_Y, DOORS, drawBogie, hinotoriDoor, HOUSING, MID_TRUCKS, pantographGear, PREMIUM, PREMIUM_Y, REGULAR, REGULAR_Y, TRUCKS } from "./kintetsuHinotoriCar.ts";

// Published (ja.wikipedia, after Tetsudo Fan 2020-04): end cars 21.6 m and regular cars 20.5 m over the
// couplers, 2,790 mm wide, roof 3,740 mm, 4,135 mm over the premium cars' raised roof, floor 1,140 mm.
const { W, Y, S, C, B, A, wa, wl, lean } = BODY;

/** The kit's cab face left open: it draws the nose as its fitting; the distant model keeps a raked face of its own. */
const faceOf = (red: boolean): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 4.0, reach: REACH, roofFrom: C, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.04, 3.06] },
  fittings: (m, n) => drawNose(m, (d) => n.s.e * (n.s.xTip - d), red),
  lodBands: [[0, 1.5, "frame"], [1.5, 9, "faceDark"]],
  lod: { profile: [[B, 0.16], [1.5, 0.03], [1.74, 0], [3.07, 1.42], [C, 2.6]], corner: [[B, 0.45], [1.74, 0.5], [3.07, 0.45], [C, 0.4]], cornerDepth: [[B, 1.0], [1.74, 1.3], [3.07, 1.2], [C, 0.6]], rows: [B, 1.5, 1.74, 3.07, C] },
});

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const COMMON: Record<string, MaterialSpec> = {
  glass: pane("#232a2f"), cabGlass: pane("#25323b"), screenGlass: pane("#273a46"), rubberEdge: c("#1a1b1d", 0.4), black: c("#131416", 0.45), trim: c("#6b6665", 0.4), wiper: c("#17181a", 0.55),
  silver: c("#cfd2d4", 0.3), strip: c("#5b0f17", 0.4), seam: c("#3c0b10", 0.6), seamDark: c("#17181a", 0.6), fieldDark: c("#1b191b", 0.35), ink: c("#d99a98", 0.5), ledWhite: c("#eceff0", 0.4), sideLamp: c("#e4e3dc", 0.4),
  lampHead: { color: "#fbfbf7", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#e0902e", roughness: 0.3, lamp: { role: "tail" } },
  housing: c("#333437", 0.55), louvre: c("#17181a", 0.75), cable: c("#232427", 0.7), insulatorGrey: c("#c4c6c6", 0.4), endBlack: c("#18191b", 0.35),
  under: c("#18191b", 0.85), underSteel: c("#3f4041", 0.7), plateSteel: c("#747a7f", 0.5), beam: c("#2d2f32", 0.6), coupler: c("#5d5f60", 0.6), couplerFace: c("#a9a69d", 0.5), pipe: c("#55534f", 0.7), hose: c("#202124", 0.8),
  caseGrey: c("#66645f", 0.6), caseLight: c("#716f69", 0.55), caseDark: c("#3a3b3c", 0.75), latch: c("#85827b", 0.55),
  bogieFrame: c("#605e59", 0.65), bogieLight: c("#6e6c66", 0.6), boxCover: c("#8b887f", 0.55), springGap: c("#2b2b2a", 0.8), airSpring: c("#36373a", 0.75), damper: c("#98948a", 0.5), tread: c("#55524d", 0.6), wheelPlate: c("#5c5953", 0.65),
};
/** The side's paint over the kink up to the roof's edge. */
const strips = (_end: boolean, length: number): Array<{ d: readonly [number, number]; y: readonly [number, number]; mat: string }> => [{ d: [0, length], y: [S, ROOF[0]![1]], mat: "edge" }];
/** The distant end car's premium panes as one dark band, its rear and nose plain. */
const farSaloon = (low: string, pane: string, top: string): ShinkansenLivery["lodSideFields"] => ({
  end: [{ d: [PREMIUM[0]![0], PREMIUM[6]![1]], bands: [[0, PREMIUM_Y[0], low], [PREMIUM_Y[0], PREMIUM_Y[1], pane], [PREMIUM_Y[1], 9, top]] }],
});
const LIVERIES: Record<string, ShinkansenLivery> = {
  // metallic red under clear coat (published #ad2320; the photographs show it a deep wine red in flat
  // light), the gold line and phoenix, clear black with fine red lines round and under the windows
  hinotori: {
    title: "Hinotori red", number: "80152", bands: [[0, 9, "body"]], roof: "roofG", skirt: "body", bodyStrips: strips, lodSides: [[0, 9, "body"]], lodSideFields: farSaloon("body", LOD_GLASS, "edge"),
    palette: {
      ...COMMON, body: c("#8c131f", 0.25), bodyShade: c("#6a0d17", 0.3), edge: c("#9b1a28", 0.22), frame: c("#a01722", 0.22), faceDark: c("#3a3638", 0.3), field: c("#2a2527", 0.22),
      lineGround: c("#4f0c15", 0.3), lineRed: c("#9a1f2b", 0.35), gold: c("#cfa264", 0.35), roofG: c("#3f3c3e", 0.45), raised: c("#454245", 0.35),
    },
  },
  // the blue and orange of Kintetsu's other limited expresses (a livery the Hinotori never carried)
  ace: {
    title: "Ace orange", number: "HV02", bands: [[0, 1.585, "body"], [1.585, 9, "edge"]], roof: "roofG", skirt: "body", bodyStrips: strips, lodSides: [[0, 1.585, "body"], [1.585, 9, "edge"]], lodSideFields: farSaloon("body", LOD_GLASS, "edge"),
    palette: {
      ...COMMON, body: c("#1d2a4a"), bodyShade: c("#141d35"), edge: c("#e46c1d"), frame: c("#e46c1d"), faceDark: c("#1d2a4a", 0.3), field: c("#1d2a4a", 0.3), strip: c("#8a3f0f"), seam: c("#10182b", 0.6),
      lineGround: c("#1d2a4a"), lineRed: c("#e46c1d"), gold: c("#efefea", 0.35), roofG: c("#d9d9d5", 0.5), raised: c("#d9d9d5", 0.45), housing: c("#8f9294", 0.55),
    },
  },
};

type Door = [number, number, -1 | 1];
const from = (p: readonly (readonly [number, number])[], o: number): Array<[number, number]> => p.map((w): [number, number] => [w[0] - o, w[1] - o]);
/** The pane rows, in the order of the series' `windows`: the regular cars' band, the premium saloon's, the deck's tall pane. */
const END: SeriesLayout = { doors: from(DOORS.end, JOIN).map((d, i): Door => [d[0], d[1], i ? -1 : 1]), windows: from(PREMIUM, JOIN), rows: [[], from(PREMIUM, JOIN), from(DECK, JOIN)] };
const MIDDLE: SeriesLayout = { doors: from(DOORS.middle, 0).map((d): Door => [d[0], d[1], 1]), windows: from(REGULAR, 0), rows: [from(REGULAR, 0), [], []] };

/** HV52's cars 2 to 7 by their numbers' hundreds, 2, 4, 5 and 7 the motor cars with a pantograph each; the six-car sets leave out 7 and 8, a shorter train more. */
const MIDDLES: readonly (readonly number[])[] = [[], [2], [2, 5], [2, 3, 5], [2, 3, 4, 5], [2, 3, 7, 4, 5], [2, 3, 7, 8, 4, 5]];
const MOTORS: readonly number[] = [2, 4, 5, 7];
const carOf = (n: number, k: number): number => MIDDLES[Math.min(6, n - 2)]![k - 1] ?? 3;
const slotsOf = (n: number): Array<{ k: number }> => {
  const out: Array<{ k: number }> = [];
  for (let k = 1; k < n - 1; k++) if (MOTORS.includes(carOf(n, k))) out.push({ k });
  return out;
};

const seriesIn = (red: boolean): ShinkansenSeries => {
  const numberOf = (h: number): string => (red ? `80${h}52` : "HV02");
  return {
    endLength: 21.6, midLength: 20.5, W, Y, S, C, lean, B, A, tiltSection: { wa, wl, roof: ROOF, foldLower: true }, wholeSkirt: true, bodyStep: 4,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(red), ownCabCoupler: true, couplerY: 0.84,
    windows: [[REGULAR_Y[0], REGULAR_Y[1]], [PREMIUM_Y[0], PREMIUM_Y[1]], [DECK_Y[0], DECK_Y[1]]], windowW: 1.05, pitch: 1.3, windowFrameMat: "rubberEdge",
    door: [DOOR_Y[0], DOOR_Y[1], 1.73, 2.6], doorW: 0.95, doorGlassW: 0.3, noDoorStep: true, ownNumbers: true,
    layout: { end: END, middle: MIDDLE },
    drawDoor: (m, b, X, s, d0, d1) => hinotoriDoor(m, X, s, d0, d1, b.length < 19, red),
    bogieCentres: 14.15, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, endBogies: [TRUCKS[0] - JOIN, TRUCKS[1] - JOIN], midBogies: [MID_TRUCKS[0], MID_TRUCKS[1]],
    drawBogie: (m, xc, at) => drawBogie(m, xc, !at.cab),
    // a single-arm PT-7126A over the door of every motor car, its knee toward that end
    pantographAt: 2.45, pantographKneeForward: true, pantographSlots: slotsOf, pantographFittings: pantographGear,
    middleCarAt: (n, k) => ({ fittings: (m, _b, X) => carFittings(m, X, false, red, numberOf(carOf(n, k))) }),
    fittings: (m, _b, X, at) => carFittings(m, X, at.end, red, numberOf(at.end ? (at.rearEndCar ? 6 : 1) : 2)),
    rearEnd: { layout: END },
    liveries: LIVERIES,
    lodRoof: { d: [3.1, 19.7], hw: 1.0, y: [3.6, 4.05], mat: "raised" },
    lodMiddleRoofBlocks: [{ d: HOUSING.d, hw: 0.98, y: [3.6, HOUSING.y[1]], mat: "housing" }],
    weight: { end: 46, middle: 44 }, power: 300, maxspeed: 130,
  };
};

export const HINOTORI: ShinkansenSeries = seriesIn(true);
const HINOTORI_ACE: ShinkansenSeries = seriesIn(false);
const painted = (v?: ParamValues): ShinkansenSeries => (v?.livery === "ace" ? HINOTORI_ACE : HINOTORI);
const P = seriesParams(HINOTORI);

export function kintetsuHinotori(v?: ParamValues): MeshBuilder { return buildSeries(painted(v), P, v); }
export function kintetsuHinotoriLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(painted(v), P, v); }
