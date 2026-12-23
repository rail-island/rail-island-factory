// The OBB class 4024 (Bombardier Talent, 2004 - 2008) on the series kit (shinkansen.ts): four cars on
// five bogies, Bo'2'2'2'Bo' - a motor bogie under each cab, Jacobs bogies under the three joints. The
// cab is drawn by atObb4024Nose.ts, the sides, roof, underframe and bogies by atObb4024Car.ts, measured
// on the photographs in assets/obb-4024/SOURCES.md. Two liveries: the delivery paint of 4024 103-6
// (white and grey, red cabs and joints with leaning edges) and the Cityjet repaint of 4024 039-1
// (white over red and orange, the red ring round the mask, black doors). Registered in atUnits.ts.
// See docs/models/austria-units.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries, type SeriesLayout } from "./shinkansen.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawTalentNose, JOIN, type Paint4024 } from "./atObb4024Nose.ts";
import { BOGIE, DOOR_GLASS, DOOR_Y, END_DOOR, HIGH_PANES, HIGH_Y, jointBogie, LOW_PANES, LOW_Y, MID_DOORS, MID_PANES, motorBogie, PANTOGRAPH_D, talentFittings } from "./atObb4024Car.ts";

/** The coupling plane ahead of the nose's tip. */
const REACH = 0.35;
const NUMBER: Record<Paint4024, string> = { obb: "4024 103-6", cityjet: "4024 039-1" };

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own. */
function face(paint: Paint4024): SeriesCabFace {
  return {
    dJoin: JOIN, dSide: JOIN, first: END_DOOR[0], reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
    profile: [[BODY.B, JOIN], [BODY.C, JOIN]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
    bands: () => [[0, 9, NOSE_HOLE]],
    panes: [], lodGlass: { hw: 0.85, y: [1.75, 3.1] },
    fittings: (m, n) => drawTalentNose(m, (d) => n.s.e * (n.s.xTip - d), paint, NUMBER[paint]),
    lodBands: paint === "obb" ? [[0, 9, "red"]] : [[0, 1.25, "red"], [1.25, 9, "white"]],
    lod: { profile: [[BODY.B, 0], [1.6, 0.2], [BODY.C, 2.7]], corner: [[BODY.B, 0.8], [BODY.C, 0.8]], cornerDepth: [[BODY.B, 1.3], [BODY.C, 0.9]], rows: [BODY.B, 1.6, BODY.C] },
  };
}

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const RED = "#d8141c";
const PALETTE: Record<string, MaterialSpec> = {
  red: c(RED, 0.35), white: c("#e9ebec", 0.38), roofG: c("#8d9093", 0.6), ribWhite: c("#a9adb0", 0.6), ribRed: c("#9c0f15", 0.6), cabOrange: c("#ea431b", 0.38), cabRed: c(RED, 0.35),
  bandG: c("#4b525a", 0.35), bandBlack: c("#15171a", 0.25), postDark: c("#2a2e33", 0.4), skirtG: c("#2c2e31", 0.6), skirtRib: c("#7e8285", 0.6), skirtRibDark: c("#3c3f42", 0.65), hatchLine: c("#121315", 0.8), hatchPale: c("#cfd2d3", 0.5),
  maskBlack: c("#1a1d21", 0.2), recess: c("#121315", 0.8), seamDark: c("#232528", 0.7), seamRed: c("#8c0e14", 0.6), seamG: c("#8f9396", 0.6), outlineG: c("#8a8e92", 0.5),
  glass: pane("#29313a"), cabGlass: pane("#20262d"), screenGlass: pane("#3f4c56"), displayPane: pane("#4a5b63"), blind: c("#b9c1c3", 0.5), paneFrame: c("#3c4248", 0.45),
  lampPanel: c("#4d565b", 0.6), lampRib: c("#2f363a", 0.6), lampPlate: c("#8f979b", 0.4), lampHead: { color: "#f7f2df", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#b9b3ae", roughness: 0.25, lamp: { role: "tail" } },
  displayLit: c("#c9d84a", 0.4), wiper: c("#0b0c0e", 0.6), hornCup: c("#3a3e41", 0.5), bolt: c("#a7abad", 0.45),
  roofBox: c("#3c4144", 0.6), roofBoxEdge: c("#4d5357", 0.6), roofMesh: c("#33373a", 0.8), radiator: c("#2a2d30", 0.8), insulator: c("#3a2c2a", 0.5),
  doorBlack: c("#1c1e21", 0.35), doorLine: c("#e6e8e9", 0.4), yellow: c("#f0c000", 0.45), couplerDark: c("#1f2124", 0.75), couplerSteel: c("#53585c", 0.5),
  under: c("#212427", 0.85), caseDark: c("#2c3033", 0.8), caseGrey: c("#50565c", 0.7), bogieFrame: c("#2a2d30", 0.75), bogieLight: c("#3d4145", 0.65), damper: c("#4e5357", 0.5), caliper: c("#9da2a5", 0.45), rubberSpring: c("#17181a", 0.9), tread: c("#4a4745", 0.6), wheelPlate: c("#45474a", 0.7),
};

/** Double doors' leaves, parting; the windows by row (over the low floor, over the high floor). */
const leaves = (doors: readonly Pt[], from: number): Array<readonly [number, number, number]> => {
  const out: Array<readonly [number, number, number]> = [];
  for (const d of doors) { const k = (d[0] + d[1]) / 2; out.push([d[0] - from, k - from, -1]); out.push([k - from, d[1] - from, 1]); }
  return out;
};
const spans = (w: readonly Pt[], from: number): Array<readonly [number, number]> => w.map((p): readonly [number, number] => [p[0] - from, p[1] - from]);
const END_LAYOUT: SeriesLayout = { doors: leaves([END_DOOR], JOIN), windows: [], rows: [spans(LOW_PANES, JOIN), spans(HIGH_PANES, JOIN)] };
const MID_LAYOUT: SeriesLayout = { doors: leaves(MID_DOORS, 0), windows: [], rows: [spans(MID_PANES, 0), []] };

/** The delivery paint: white, the red cab back over the first window, red at the joints, the grey window band, white doors. */
const DELIVERY: ShinkansenLivery = {
  title: "OBB", number: NUMBER.obb,
  palette: {
    ...PALETTE, cabUpper: c(RED, 0.35), cabSeam: c("#2b2426", 0.7), cabRim: c(RED, 0.35), cabOrange: c(RED, 0.35), cabPost: c("#4b525a", 0.35), cabField: c("#4b525a", 0.35), cabNumber: c("#f1f2f2", 0.4), cabLetters: c("#f1f2f2", 0.4), logo: c("#f4f4f4", 0.4),
    hoodG: c("#74797d", 0.5), finG: c("#626a72", 0.5), cameraPod: c("#1b1d20", 0.5), plough: c("#6a7075", 0.5), ploughDark: c("#3c4144", 0.7),
  },
  bands: [[0, 9, "white"]], front: [[0, 9, "red"]], doors: [[0, 9, "white"]], roof: "roofG", skirt: "white",
  // the distant model: the grey band, the red cab on the same edges (its budget holds no others)
  lodSides: [[0, 1.25, "white"], [1.25, 2.55, "bandG"], [2.55, 9, "white"]],
  lodSideFields: { end: [{ d: [0, 5.5], bands: [[0, 1.25, "red"], [1.25, 2.55, "bandG"], [2.55, 9, "red"]] }] },
};

/** The Cityjet repaint: white over red with an orange belt, the red ring round the mask, black doors with a white pair of lines. */
const CITYJET: ShinkansenLivery = {
  title: "Cityjet", number: NUMBER.cityjet,
  palette: {
    ...PALETTE, cabUpper: c("#e9ebec", 0.38), cabSeam: c("#3c4043", 0.7), cabRim: c(RED, 0.35), cabPost: c("#e9ebec", 0.38), cabField: c("#15171a", 0.25), cabNumber: c("#f0b3a4", 0.45), cabLetters: c(RED, 0.35), logo: c(RED, 0.35),
    hoodG: c("#2a2d32", 0.4), finG: c("#2c323b", 0.45), cameraPod: c("#e4e6e7", 0.4), plough: c("#33373a", 0.6), ploughDark: c("#25282a", 0.75), lettering: c("#c9ccce", 0.5),
  },
  bands: [[0, 9, "white"]], front: [[0, 9, "white"]], doors: [[0, 9, "doorBlack"]], leafEdgeStripe: { w: 0.045, mat: "doorLine" }, roof: "roofG", skirt: "skirtG",
  lodSides: [[0, 1.25, "red"], [1.25, 2.55, "bandBlack"], [2.55, 9, "white"]],
  lodSideFields: { end: [{ d: [0, END_DOOR[0]], bands: [[0, 1.76, "red"], [1.76, 1.86, "white"], [1.86, 9, "bandBlack"]] }] },
};

function series(paint: Paint4024): ShinkansenSeries {
  const fittings = (mid: "midA" | "midB"): NonNullable<ShinkansenSeries["fittings"]> => (m, _b, X, at) => talentFittings(m, X, at.end ? (at.rearEndCar ? "rear" : "lead") : mid, at.length, at.trucks, paint);
  return {
    // 66.87 m over the couplers, 2.925 m wide (de.wikipedia "OBB 4023/4024/4124"); the end cars 18.685 m from
    // the coupler to the joint, the intermediate cars 14.75 m joint to joint (the three-car 4023's 52.12 m)
    endLength: 18.685, midLength: 14.75, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, B: BODY.B, A: BODY.A, arc: BODY.arc, tiltSection: { wa: 1, wl: 0.992, roofPower: BODY.power },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(paint),
    windows: [LOW_Y, HIGH_Y], windowW: 1.3, pitch: 1.45, windowFrameMat: "postDark", door: [DOOR_Y[0], DOOR_Y[1], DOOR_GLASS[0], DOOR_GLASS[1]], doorW: 1.5, doorGlassW: 0.5, doorGlassR: 0.05,
    layout: { end: END_LAYOUT, middle: MID_LAYOUT }, rearEnd: { layout: END_LAYOUT },
    // Bo'2'2'2'Bo': the motor bogie 4.05 m behind the tip, Jacobs bogies under the joints; 760 mm wheels
    jacobs: true, bogieCentres: 18.685 - REACH - 4.05, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie: motorBogie, drawJacobsBogie: jointBogie, wholeSkirt: true,
    // the single-arm pantograph over the leading end car's inner end, behind the box over its door
    endPantograph: "lead", pantographD: PANTOGRAPH_D, numberAt: [4.4, 0.92, 0.07],
    fittings: fittings("midA"),
    middleCarAt: (_n, k) => (k === 2 ? { fittings: fittings("midB"), lodMiddleRoofBlocks: [{ d: [3.2, 5.85], hw: 0.9, y: [3.6, 4.2], mat: "roofBox" }] } : undefined),
    // the distant model's hood and boxes
    jointShroudProfile: [[-1.42, 0.86], [1.42, 0.86], [1.39, 2.99], [1.22, 3.44], [0.8, 3.7], [-0.8, 3.7], [-1.22, 3.44], [-1.39, 2.99]],
    lodRoof: { d: [3.0, 5.2], hw: 0.95, y: [3.5, 4.03], mat: "hoodG" },
    lodMiddleRoofBlocks: [{ d: [9.25, 11.95], hw: 0.9, y: [3.6, 4.2], mat: "roofBox" }],
    lodEndPatches: [{ d: [10.2, 12.95], hw: 0.9, y: [3.6, 4.2], mat: "roofBox" }],
    cars: [3, 4],
    liveries: { obb: DELIVERY, cityjet: CITYJET },
    weight: { end: 31, middle: 27 }, power: 380, maxspeed: 140,
  };
}

export const OBB_4024: ShinkansenSeries = series("obb");
const OBB_4024_CITYJET: ShinkansenSeries = series("cityjet");
const PARAMS = seriesParams(OBB_4024);
const seriesOf = (v?: ParamValues): ShinkansenSeries => (v?.livery === "cityjet" ? OBB_4024_CITYJET : OBB_4024);
export function obb4024(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), PARAMS, v); }
export function obb4024Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), PARAMS, v); }
export const OBB_4024_DESIGN: ProceduralDesign = seriesDesign("proc-vehicle-obb-4024", "OBB 4024 Talent", OBB_4024, PARAMS, obb4024, obb4024Lod, "obb-4024", "uic");
