// The Indian Railways MEMU (mainline electric multiple unit; ICF, 25 kV AC) on the series kit (shinkansen.ts): a driving
// motor coach at each end, trailers between them, the 3.66 m body narrowed to the 3.3 m gauge ("us"). Each livery is one
// photographed unit with its own front and marks (assets/ir-memu/SOURCES.md):
// - blue: Southern Railway 13029 as at Kottayam and Kollam, cream with the dull teal-navy band and the steep red V
// - maroon: the number and front of Northern Railway 377, painted in the maroon and cream of the trailer photographed
//   at Barabanki (no maroon front is photographed)
// The fronts are in inMemuFace.ts, the cars' doors, windows, roof and running gear in inMemuCar.ts. See
// docs/models/india-trains.md.
//
// The blue in the shade: 13029 #233c56 on the front and #2d4d63 on the side (Kottayam), #1f3453 (Kollam), #324262 (378,
// Delhi), #333e53 (13025), #3f484e on 377's side (Agra): a dull navy leaning to teal, drawn a step lighter for the light.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { MaterialSpec } from "./meshCore.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { NR_FACE, SECTION, SR_FACE, type MemuScheme } from "./inMemuFace.ts";
import { BODY, BOGIE, DOOR_Y, END_LAYOUT, memuBogie, memuCar, memuDoor, MID_LAYOUT, PAINTS, PANTO_AT, WIN } from "./inMemuCar.ts";

/** The buffers' reach ahead of the front and the coupling gap (shinkansen.ts GAP). */
const BUFFERS = 0.65, GAP = 0.25;

/** The paints both schemes share. */
const COMMON: Record<string, MaterialSpec> = {
  rimDark: c("#22282c", 0.6), bars: c("#c9c8ba", 0.5), rail: c("#b9b8b2", 0.35), railWhite: c("#e6e4da", 0.5), lettering: c("#26282b", 0.6),
  pocket: c("#16181a", 0.9), gapDark: c("#23282c", 0.85), treadPlate: c("#8a857c", 0.75), stepG: c("#57534d", 0.8), under: c("#2a2a29", 0.85),
  lampBody: c("#a9a9a4", 0.45), ringSteel: c("#c6c7c5", 0.4), ringShade: c("#7f8182", 0.5), horn: c("#c5c6c4", 0.35), guard: c("#34373a", 0.75),
  bufferSteel: c("#35363a", 0.6), bufferFace: c("#4b4c4f", 0.55), bufferPale: c("#c4c3bb", 0.5), insulator: c("#4a2c25", 0.5), gearDark: c("#2f3236", 0.7), busBar: c("#a88a66", 0.5),
  bogie: c("#3b3835", 0.85), bogieLight: c("#5d574f", 0.8), spring: c("#6f675d", 0.75), plank: c("#7c746a", 0.8), axleCap: c("#8b8479", 0.7), damper: c("#4f5b62", 0.6), wheelRim: c("#76726d", 0.5),
  caseGrey: c("#6b645b", 0.8), caseLight: c("#857c71", 0.75), caseDark: c("#45413c", 0.8), cagePale: c("#d6d3c6", 0.5), cageBlack: c("#45494b", 0.6),
};

function memu(scheme: MemuScheme, title: string, number: string, palette: Record<string, MaterialSpec>): ShinkansenLivery {
  const bands = PAINTS[scheme];
  return { title, number, palette: { ...COMMON, ...palette }, bands, roof: "roofG", skirt: bands[0]![2] };
}

function series(scheme: MemuScheme, number: string): ShinkansenSeries {
  return {
    endLength: BODY + BUFFERS + GAP, midLength: BODY + 2 * GAP, W: SECTION.W, Y: SECTION.Y, S: SECTION.S, C: SECTION.C, lean: 0.99, B: SECTION.B, A: SECTION.A,
    tiltSection: { wa: SECTION.wa / SECTION.W, wl: SECTION.wl / SECTION.W, foldLower: true }, arc: 7, bodyStep: 3, wholeSkirt: true,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: scheme === "std" ? NR_FACE : SR_FACE,
    windows: [WIN], windowW: 0.63, pitch: 0.84, windowCornerR: 0.09, windowFrameMat: "rimDark",
    door: [DOOR_Y[0], DOOR_Y[1], WIN[0], WIN[1]], doorW: 0.72, noDoorStep: true,
    layout: { end: END_LAYOUT, middle: MID_LAYOUT }, drawDoor: memuDoor(scheme),
    ownNumbers: true,
    bogieCentres: BOGIE.centres, wheelR: BOGIE.wheelR, wheelbase: BOGIE.wheelbase, centredBogies: true, endBogies: [BOGIE.first, BOGIE.first + BOGIE.centres], drawBogie: memuBogie, cars: [4, 8],
    endPantograph: true, pantographAt: PANTO_AT, pantographSeat: SECTION.C - 0.03, endCoupler: "buffers", couplerY: 1.08, ownCabCoupler: true,
    fittings: memuCar(scheme, number),
    liveries: {
      std: memu("std", "MEMU maroon", "377", { cream: c("#dccfa4", 0.55), creamShade: c("#a89c78", 0.65), lower: c("#7b3739", 0.6), lowerShade: c("#562729", 0.7), roofG: c("#8d8c88", 0.75), roofSeam: c("#66665f", 0.75), roofVent: c("#7c7b77", 0.75), numInk: c("#a4552f", 0.6) }),
      alt: memu("alt", "MEMU blue", "13029", { cream: c("#d8cda9", 0.55), creamShade: c("#a79c7c", 0.65), lower: c("#2b4862", 0.6), lowerShade: c("#1d3143", 0.7), vee: c("#b4363a", 0.55), roofG: c("#b3b4b2", 0.65), roofSeam: c("#7f817f", 0.7), roofVent: c("#a2a3a1", 0.7), numInk: c("#e9e2c6", 0.5) }),
    },
    weight: { end: 58, middle: 46 }, power: 920, maxspeed: 110,
  };
}

/** Southern Railway's unit, and the Northern Railway front for the maroon livery. */
export const MEMU: ShinkansenSeries = series("alt", "13029");
const MEMU_NR: ShinkansenSeries = series("std", "377");
const seriesOf = (v?: ParamValues): ShinkansenSeries => ((v?.livery ?? "std") === "std" ? MEMU_NR : MEMU);

export const MEMU_PARAMS = seriesParams(MEMU);
export function irMemu(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), MEMU_PARAMS, v); }
export function irMemuLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), MEMU_PARAMS, v); }
