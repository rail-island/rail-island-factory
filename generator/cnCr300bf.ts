// The Fuxing CR300BF (CRRC Changchun, the 250 km/h Fuxing, in service since December 2020) on the
// series kit's cars (shinkansen.ts): the nose of cnCr300bfNose.ts on the hull of cnCr300bfHull.ts, the
// skirts, roof and lettering of cnCr300bfCar.ts, the paint here. Unit 5038 (Zhengzhou), measured on the
// photographs in assets/cr-cr300bf/ (SOURCES.md); see docs/models/china-units-2.md, "The CR300BF's body".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { drawBogie } from "./cnCr450bfCar.ts";
import { BODY, JOIN } from "./cnCr300bfHull.ts";
import { BAND, drawCr300bfNose, FOOT, LINE1, LINE2, NOSE_BOGIE, PANE_Y } from "./cnCr300bfNose.ts";
import { carFittings, DOOR, DOOR_OVAL, DOOR_W, END_DOOR, END_WINDOWS, MID_BODY, midLayout, PANTOGRAPH, type MidCar } from "./cnCr300bfCar.ts";

type Band = readonly [number, number, string];
/** The end car and an intermediate car over their couplers (the CR400BF's shell); eight cars 208.9 m (about 209 m published). */
const END_LENGTH = 27.35, MID_LENGTH = 25.7;
const { W, Y, S, C, lean, B, A } = BODY;
const BOGIES = 17.5, NUMBER = "CR300BF-5038";

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 8.72, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.05, y: [2.3, 3.2] },
  fittings: (m, n) => drawCr300bfNose(m, (d) => n.s.e * (n.s.xTip - d), NUMBER),
  lodBands: [[0, 0.8, "skirtG"], [0.8, 1.9, "body"], [1.9, 9, "cabMask"]],
  // the distant model's nose: the round hatch, the bonnet, the long glass on few rows
  lod: { profile: [[0.3, 1.6], [0.8, 0.15], [1.16, 0], [1.54, 0.22], [1.95, 0.86], [2.53, 1.78], [3.14, 2.9], [3.73, 4.6], [C, JOIN]], corner: [[0.3, 1.2], [0.8, 1.5], [C, 1.35]], cornerDepth: [[0.3, 3.4], [0.8, 4.2], [1.95, 4.4], [2.53, 3.9], [3.14, 3], [3.73, 1.8], [C, 0.02]], rows: [0.3, 0.8, 1.16, 1.54, 1.95, 2.53, 3.14, 3.73, C] },
};

/** The windscreen's and the windows' tinted glass. */
const pane = (color: string): MaterialSpec => ({ color, metallic: 0.35, roughness: 0.1, glass: true });
/** The sky blue, the golds, the charcoal canopy and window band, the grey skirt (sampled from 5038 and 5020). */
const PALETTE = {
  body: c("#9cbce6"), line: c("#dd9a35", 0.35), line2: c("#c17c30", 0.4), border: c("#eeb163", 0.35), emblem: c("#dd8e4e", 0.4),
  band: c("#33363d", 0.3), cabMask: c("#33363c", 0.22), screenBlack: c("#1b1d21", 0.15), cowl: c("#24272d", 0.25), rubber: c("#121417", 0.6),
  bfGlass: pane("#5d6b75"), cabGlass: pane("#14181d"), glass: pane("#14181d"),
  lampWhite: c("#c9d1da", 0.25), roofG: c("#a9c4e8", 0.5), hatchSeam: c("#2c343e", 0.5), seam: c("#7189ab", 0.5), skirtG: c("#74777b", 0.55), skirtSeam: c("#54575b", 0.6), skirtPale: c("#a9b0b8", 0.5), lip: c("#c3c8cb", 0.5),
  louvreDark: c("#33363a", 0.75), louvre: c("#4a4643", 0.75), louvreRib: c("#6c6864", 0.7), display: c("#262b32", 0.25), nameInk: c("#1f2733", 0.5), lettering: c("#1f2733"), print: c("#5e7596", 0.5), markWhite: c("#f3f3f0"),
  duct: c("#8494a8", 0.6), fanRib: c("#6d7682", 0.6), ductBlack: c("#42464b", 0.6), ductRib: c("#666b71", 0.6), aerial: c("#6c7378", 0.5), aerialPale: c("#d8dcdd", 0.5), insulator: c("#dfe1df", 0.4), insulatorRed: c("#8f3a30", 0.5), wiperArm: c("#121417", 0.5),
  bellows: c("#b9cbe2", 0.7), under: c("#212327", 0.85), wheel: c("#6d635a", 0.55), steel: c("#77706a", 0.5),
  bogieFrame: c("#4c4844", 0.7), axleBox: c("#5f5852", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#7c6d62", 0.5), brakeDisc: c("#5d5850", 0.6), tread: c("#45433f", 0.5),
};
const BANDS: readonly Band[] = [[0, FOOT, "skirtG"], [FOOT, LINE2[0], "body"], [LINE2[0], LINE2[1], "line2"], [LINE2[1], LINE1[0], "body"], [LINE1[0], LINE1[1], "line"], [BAND[0], BAND[1], "band"], [BAND[1], 9, "body"]];
const livery = (title: string): ShinkansenLivery => ({
  title, number: NUMBER, palette: PALETTE, bands: [...BANDS], roof: "body", skirt: "skirtG", leafShapes: [...DOOR_OVAL],
  // far away the two lines stand as one
  lodSides: [[0, 0.95, "skirtG"], [0.95, 1.7, "body"], [1.7, BAND[0], "line"], [BAND[0], BAND[1], "band"], [BAND[1], 9, "body"]],
});

/** The cars from the front to the train's middle stand with their air conditioning toward the front, the others turned; the fourth of eight is the dining car. */
const PLACE = (n: number, k: number): MidCar => ({ kind: n >= 7 && k === Math.floor(n / 2) - 1 ? "dining" : "plain", turned: k >= n / 2, pantograph: slotsOf(n).some((q) => q.k === k) });
/** The pantographs of the third and the third from last car (3 and 6 of eight), only the leading one raised; one car alone in a short train. */
function slotsOf(n: number): Array<{ k: number; lowered?: boolean }> {
  if (n <= 4) return [{ k: 1 }];
  return n === 5 ? [{ k: 2 }] : [{ k: 2 }, { k: n - 3, lowered: true }];
}

const END_LAYOUT = { doors: [[END_DOOR[0], END_DOOR[1], -1]] as Array<[number, number, number]>, windows: END_WINDOWS.map((p): [number, number] => [p[0], p[1]]) };

export const CR300BF: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.37, pitch: 1.96, windowFrameMat: "band", windowCornerR: 0.1,
  // plug doors with a tall oval window half over the band
  door: DOOR, doorW: DOOR_W, doorGlassW: 0.32, doorGlassR: 0.14,
  layout: { end: END_LAYOUT, middle: midLayout("plain", false) },
  // no second number on the coach body: the nose carries it under the lines ahead of the band
  numberAt: [6.2, 1.43, 0.08],
  // 17.5 m bogie centres, 920 mm wheels; the leading bogie under the cab window, the others 3.85 m in from the body ends
  endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE - JOIN + BOGIES], midBogies: [3.85, 21.35], bogieCentres: BOGIES, wheelR: 0.46, wheelbase: 2.5, drawBogie, wholeSkirt: true,
  // the pale fairing round the joints, a little inside the sides
  jointShroudProfile: [[1.5, 1.0], [1.58, 1.5], [1.53, 2.9], [1.42, 3.4], [1.15, 3.8], [0.6, 3.97], [0, 3.99], [-0.6, 3.97], [-1.15, 3.8], [-1.42, 3.4], [-1.53, 2.9], [-1.58, 1.5], [-1.5, 1.0]],
  pantographSlots: slotsOf, pantographAt: PANTOGRAPH, pantographKneeForward: false, pantographSeat: C + 0.02,
  fittings: (m, _b, X, car) => carFittings(m, X, car),
  middleCarAt: (n, k) => {
    const at = PLACE(n, k);
    return { layout: { end: END_LAYOUT, middle: midLayout(at.kind, at.turned) }, pantographAt: at.turned ? MID_BODY - PANTOGRAPH : PANTOGRAPH, pantographKneeForward: at.turned, fittings: (m, _b, X, car) => carFittings(m, X, car, at) };
  },
  liveries: { blue: livery("Fuxing blue") },
  // 4M4T, 250 km/h
  weight: { end: 48, middle: 46 }, power: 680, maxspeed: 250,
};

/** Two end cars back to back have no intermediate car: the rear one's pantograph stands on its strips. */
const PAIR: ShinkansenSeries = { ...CR300BF, pantographAt: 20.4 - JOIN };
export const cr300bf = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeries(v?.cars === "2" ? PAIR : CR300BF, params, v);

/** The distant model: its section goes down to the skirts' edge, over the bogies. */
const DISTANT: ShinkansenSeries = {
  ...CR300BF, jointShroudProfile: [[1.45, 0.45], [1.25, 3.7], [-1.25, 3.7], [-1.45, 0.45]],
  B: 0.3, A: 0.9, tiltSection: { wa: 0.99, wl: 0.84, roofPower: 2.6 },
};
/** Eight cars keep their band and line within 500 triangles by leaving out the joints' bellows. */
const DISTANT_LONG: ShinkansenSeries = { ...DISTANT, noGangways: true };
export const cr300bfLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(v?.cars === "8" ? DISTANT_LONG : DISTANT, params, v);
