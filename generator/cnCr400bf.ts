// The Fuxing CR400BF (CRRC Changchun, "Golden Phoenix") on the series kit's cars (shinkansen.ts): the
// nose of cnCr400bfNose.ts on the hull of cnCr400bfHull.ts, the skirts, roof and lettering of
// cnCr400bfCar.ts, the paint here. Measured on the photographs in assets/cr-cr400bf/ (SOURCES.md); see
// docs/models/china-units.md, "The CR400BF's body".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { drawBogie } from "./cnCr450bfCar.ts";
import { BODY, JOIN } from "./cnCr400bfHull.ts";
import { BAND, drawCr400bfNose, LINE1, LINE2, NOSE_BOGIE, PANE_Y } from "./cnCr400bfNose.ts";
import { carFittings, DOOR, DOOR_OVAL, DOOR_W, END_DOOR, END_WINDOWS, MID_BODY, midLayout, PANTOGRAPH, type MidCar } from "./cnCr400bfCar.ts";

type Band = readonly [number, number, string];
/** The end car over its couplers (27.09 m body) and an intermediate car (25.65 m); eight cars 209 m. */
const END_LENGTH = 27.35, MID_LENGTH = 25.7;
const { W, Y, S, C, lean, B, A } = BODY;
const BOGIES = 17.5;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (number: string): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 11.57, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.05, y: [2.0, 3.6] },
  fittings: (m, n) => drawCr400bfNose(m, (d) => n.s.e * (n.s.xTip - d), number),
  lodBands: [[0, 2.0, "white"], [2.0, 9, "cabMask"]],
  // the distant model's nose: the upright hatch, the bonnet, the long glass on few rows
  lod: { profile: [[0.3, 0.9], [0.55, 0.05], [0.8, 0], [1.55, 0.38], [2.0, 1.1], [2.66, 2.2], [3.27, 3.6], [3.8, 5.3], [C, JOIN]], corner: [[0.3, 1.2], [0.8, 1.5], [C, 1.35]], cornerDepth: [[0.3, 4], [0.8, 4.6], [2.0, 4.8], [2.66, 4.2], [3.27, 3.4], [3.8, 2], [C, 0.02]], rows: [0.3, 0.55, 0.8, 1.55, 2.0, 2.66, 3.27, 3.8, C] },
});

/** The windscreen's and the windows' tinted glass under the black canopy. */
const pane = (color: string): MaterialSpec => ({ color, metallic: 0.35, roughness: 0.1, glass: true });
const PALETTE = {
  white: c("#f3f3f0"), band: c("#2c2f36", 0.3), cabMask: c("#2a2e37", 0.2), screenBlack: c("#14161b", 0.15), ledge: c("#2f343b", 0.35), rubber: c("#121417", 0.6),
  bfGlass: pane("#52616b"), cabGlass: pane("#14181d"), glass: pane("#14181d"),
  lampWhite: c("#dde5ee", 0.25), lampRim: c("#8d979f", 0.25), lampRound: c("#d9ecff", 0.2), roofG: c("#ececea", 0.5), hatchSeam: c("#3f4346", 0.5), seam: c("#a3a6a7", 0.5),
  louvreDark: c("#4a3a30", 0.75), louvre: c("#66513f", 0.75), louvreRib: c("#8f7763", 0.7), display: c("#262b32", 0.25), nameInk: c("#1a1c1f", 0.5), lettering: c("#1f2225"),
  ductBlack: c("#1e2023", 0.6), ductRib: c("#3b3e42", 0.6), aerial: c("#3a4148", 0.5), fanBrown: c("#a08463", 0.7), insulator: c("#dfe1df", 0.4), wiperArm: c("#121417", 0.5),
  bellows: c("#d9cfb4", 0.75), under: c("#212327", 0.85), wheel: c("#6d635a", 0.55), steel: c("#77706a", 0.5),
  bogieFrame: c("#4c4844", 0.7), axleBox: c("#5f5852", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#7c6d62", 0.5), brakeDisc: c("#5d5850", 0.6), tread: c("#45433f", 0.5),
};
const BANDS: readonly Band[] = [[0, LINE2[0], "white"], [LINE2[0], LINE2[1], "line2"], [LINE2[1], LINE1[0], "white"], [LINE1[0], LINE1[1], "line"], [BAND[0], 9, "band"]];
/** `line` the canopy's border, the wing and the upper line; `line2` the darker one under it. */
const livery = (title: string, number: string, line: string, line2: string): ShinkansenLivery => ({
  title, number, palette: { ...PALETTE, line: c(line, 0.35), line2: c(line2, 0.4) },
  bands: [...BANDS], roof: "white", skirt: "white", leafShapes: [...DOOR_OVAL],
  // far away the two lines stand as one
  lodSides: [[0, 1.75, "white"], [1.75, BAND[0], "line"], [BAND[0], 9, "band"]],
});

const PANE_AT = MID_BODY - PANTOGRAPH;
/** The cars from the front to the train's middle stand with their grille toward the front, the others turned; the fifth of eight is the dining car. */
const PLACE = (n: number, k: number): MidCar => ({ kind: n >= 7 && k === Math.floor(n / 2) ? "dining" : "plain", turned: k < n / 2, pantograph: slotsOf(n).some((q) => q.k === k) });
/** The pantographs of the third and the third from last car (3 and 6 of eight), only the leading one raised; one car alone in a short train. */
function slotsOf(n: number): Array<{ k: number; lowered?: boolean }> {
  if (n <= 4) return [{ k: 1 }];
  return n === 5 ? [{ k: 2 }] : [{ k: 2 }, { k: n - 3, lowered: true }];
}

const END_LAYOUT = { doors: [[END_DOOR[0], END_DOOR[1], -1]] as Array<[number, number, number]>, windows: END_WINDOWS.map(([a, b]): [number, number] => [a, b]) };

export const CR400BF: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face("CR400BF-5001"),
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.42, pitch: 1.96, windowFrameMat: "band", windowCornerR: 0.07,
  // plug doors with a tall oval window half over the band
  door: DOOR, doorW: DOOR_W, doorGlassW: 0.24, doorGlassR: 0.1,
  layout: { end: END_LAYOUT, middle: midLayout("plain", true) },
  // no second number on the coach body: the nose carries it under the lines ahead of the door
  numberAt: [6.2, 1.43, 0.08],
  // 17.5 m bogie centres, 920 mm wheels; the leading bogie under the cab window, the others 3.85 m in from the body ends
  endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE - JOIN + BOGIES], midBogies: [3.85, 21.35], bogieCentres: BOGIES, wheelR: 0.46, wheelbase: 2.5, drawBogie, wholeSkirt: true,
  // the cream fairing round the joints, a little inside the sides
  jointShroudProfile: [[1.5, 1.0], [1.58, 1.5], [1.53, 2.9], [1.42, 3.4], [1.15, 3.8], [0.6, 3.97], [0, 3.99], [-0.6, 3.97], [-1.15, 3.8], [-1.42, 3.4], [-1.53, 2.9], [-1.58, 1.5], [-1.5, 1.0]],
  pantographSlots: slotsOf, pantographAt: PANE_AT, pantographKneeForward: true, pantographSeat: C + 0.02,
  fittings: (m, _b, X, car) => carFittings(m, X, car),
  middleCarAt: (n, k) => {
    const at = PLACE(n, k);
    return { layout: { end: END_LAYOUT, middle: midLayout(at.kind, at.turned) }, pantographAt: at.turned ? PANE_AT : PANTOGRAPH, pantographKneeForward: at.turned, fittings: (m, _b, X, car) => carFittings(m, X, car, at) };
  },
  liveries: {
    gold: livery("Fuxing gold", "CR400BF-5001", "#b87a24", "#8a4f1c"),
    red: livery("Fuxing red", "CR400BF-5033", "#c8102e", "#a00d25"),
  },
  weight: { end: 52, middle: 50 }, power: 1250, maxspeed: 350,
};

/** The number stands on the nose, so each livery's series draws its own. */
const numbered = (s: ShinkansenSeries, v?: ParamValues): ShinkansenSeries => {
  const l = s.liveries[v?.livery ?? "gold"];
  return l && l.number !== "CR400BF-5001" ? { ...s, cabFace: face(l.number) } : s;
};
/** Two end cars back to back have no intermediate car: the rear one's pantograph stands on its strips. */
const PAIR: ShinkansenSeries = { ...CR400BF, pantographAt: 20.4 - JOIN };
export const cr400bf = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeries(numbered(v?.cars === "2" ? PAIR : CR400BF, v), params, v);

/** The distant model: its section goes down to the skirts' edge, over the bogies. */
const DISTANT: ShinkansenSeries = {
  ...CR400BF, jointShroudProfile: [[1.45, 0.45], [1.25, 3.7], [-1.25, 3.7], [-1.45, 0.45]],
  B: 0.3, A: 0.9, tiltSection: { wa: 0.99, wl: 0.84, roofPower: 2.6 },
};
/** Eight cars keep their band and line within 500 triangles by leaving out the joints' bellows. */
const DISTANT_LONG: ShinkansenSeries = { ...DISTANT, noGangways: true };
export const cr400bfLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(v?.cars === "8" ? DISTANT_LONG : DISTANT, params, v);
