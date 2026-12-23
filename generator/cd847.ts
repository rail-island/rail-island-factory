// The CD class 847 "RegioFox" (PESA Link II for Czech Railways, Bydgoszcz from 2022, 106 units ordered,
// in service from 2023) on the series kit (shinkansen.ts): two cars articulated on a Jacobs bogie,
// B'(2')B', each with an MTU (Rolls-Royce) 6H1800 engine under its high floor behind the motor bogie and a
// low floor (600 mm) from its door toward the joint, where the floor rises again. The nose is
// cd847Nose.ts, the lettering, roof and running gear cd847Car.ts; here are the kit's body between them,
// the Najbrt livery's paints and the distant model. The cars differ: the leading one has the first class
// behind its cab and the toilet on its right side. Registered in czModern.ts. See docs/models/cd-847.md
// and assets/cd-847/SOURCES.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawFoxNose, JOIN, NUMBER } from "./cd847Nose.ts";
import { carFittings, DOOR, DOOR_Y, HIGH, HIGH_Y, JOINT, jointBogie, LOW, LOW_TOILET, LOW_Y, motorBogie, PAINT, PIVOT, REAR, REAR_Y, TOILET, TOILET_Y } from "./cd847Car.ts";

export const CD847_NUMBER = NUMBER;

/** The coupler's head stands this far ahead of the kit's face, about the bumper's front. */
const REACH = 0.5;
const DJOIN = JOIN - REACH;
const behind = (spans: readonly Pt[]): Array<[number, number]> => spans.map((w): [number, number] => [w[0] - JOIN, w[1] - JOIN]);

/** The kit's cab face left open: it draws the nose as its fitting. The distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  dJoin: DJOIN, dSide: DJOIN, first: DOOR[0] - REACH, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, DJOIN], [BODY.C, DJOIN]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.66, y: [2.35, 3.1] },
  fittings: (m, n) => drawFoxNose(m, (d) => n.s.e * (n.s.xTip - (d - REACH))),
  lodBands: [[0, 0.5, "navy"], [0.5, 1.6, "white"], [1.6, 9, "navy"]],
  lod: { profile: [[0.42, 0.35], [0.75, 0.0], [1.6, 0.2], [2.6, 0.72], [3.56, 1.75], [BODY.C, 3.0]], corner: [[0.42, 0.5], [1.6, 0.6], [2.6, 0.8], [BODY.C, 0.8]], cornerDepth: [[0.42, 0.7], [1.6, 0.75], [2.6, 0.9], [BODY.C, 0.9]], rows: [0.42, 1.6, 2.6, 3.4, BODY.C] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** The CD (Najbrt) delivery livery. */
const najbrt: ShinkansenLivery = {
  title: "CD", number: NUMBER,
  palette: {
    navy: c("#1b2f72", 0.3), sky: c("#2389d6", 0.3), white: c("#e8eaea", 0.35), yellow: c("#f0b41e", 0.4), logoWhite: c("#f7f7f5", 0.4), nameBlue: c("#2389d6", 0.4), signGreen: c("#2f9a55", 0.5), signBlue: c("#2f6db4", 0.5),
    glass: pane("#232c35"), screen: pane("#4a5a63"), screenLow: pane("#1d262c"), blind: pane("#39474f"), cabGlass: pane("#20292f"), display: pane("#22282d"), lampGlass: pane("#1c2227"),
    frameBlack: c("#101317", 0.35), ledge: c("#1c1f23", 0.6), displayLit: c("#e8543a", 0.4), groove: c("#101d49", 0.5), seam: c("#30363f", 0.6), slot: c("#12161f", 0.7), pad: c("#17191c", 0.8),
    roofBlue: c("#24468f", 0.4), roofRib: c("#1a2c5c", 0.6), discGrey: c("#a9b4bf", 0.5), pipeWhite: c("#d9dcdc", 0.45), coolerG: c("#8a9197", 0.6), exhaustPipe: { color: "#cfcac0", metallic: 0.5, roughness: 0.35 },
    lampHead: { color: "#f0efe4", roughness: 0.2, lamp: { role: "head" } }, lampSmall: { color: "#dfe3e2", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#c9b9a4", roughness: 0.25, lamp: { role: "tail" } }, lampRing: c("#a9b1b6", 0.25),
    grilleDark: c("#15181b", 0.7), slat: c("#979fa5", 0.35),
    recess: c("#17191c", 0.8), couplerRed: c("#c3202a", 0.45), couplerDark: c("#23262a", 0.7), couplerSteel: c("#a3a9ad", 0.45), couplerGrey: c("#565b5f", 0.6), cockYellow: c("#e0b81c", 0.5), rubber: c("#17181a", 0.85),
    under: c("#25272a", 0.85), underGrey: c("#3d4145", 0.75), caseDark: c("#303337", 0.75), caseGrey: c("#52575a", 0.7),
    bogieFrame: c("#35383a", 0.75), bogieLight: c("#474b4d", 0.7), damper: c("#6f7579", 0.5), rubberSpring: c("#1b1c1e", 0.9), tread: c("#5b5853", 0.55), wheelPlate: c("#5a4f47", 0.7), plateWhite: c("#d6d8d4", 0.5), lettering: c("#f2f2f2", 0.4),
  },
  bands: [[0, PAINT.skirt, "navy"], [PAINT.skirt, PAINT.line[0], "white"], [PAINT.line[0], PAINT.line[1], "navy"], [PAINT.line[1], PAINT.cant, "sky"], [PAINT.cant, BODY.S, "white"], [BODY.S, 9, "navy"]],
  doors: [[0, 9, "navy"]], roof: "navy", skirt: "navy",
  // the distant model: the thin navy line and the white cant line left out
  lodSides: [[0, PAINT.skirt, "navy"], [PAINT.skirt, PAINT.line[0], "white"], [PAINT.line[0], BODY.S, "sky"], [BODY.S, 9, "navy"]],
  // its cab: white down to the plough ahead of the bogie, the navy round the side window over it
  lodSideFields: { end: [
    { d: [0, 2.6], bands: [[0, 0.5, "navy"], [0.5, 1.7, "white"], [1.7, 9, "navy"]] },
  ] },
};

const DOORS: Array<[number, number, number]> = [[DOOR[0] - JOIN, DOOR[1] - JOIN, 1]];
/** The window rows: the high ones, the low ones of both sides, the joint's, then those of one side alone (left, right). */
const LEAD: SeriesLayout = { doors: DOORS, windows: [], rows: [behind(HIGH), [], behind(REAR), behind(LOW), behind(LOW_TOILET), behind(TOILET)], rowSides: [0, 0, 0, -1, 1, 1] };
const TRAIL: SeriesLayout = { doors: DOORS, windows: [], rows: [behind(HIGH), behind(LOW), behind(REAR), [], [], []] };

export const CD847: ShinkansenSeries = {
  // 44.465 m over the couplers (the data panel), two cars to the joint; 2.82 m wide; 4.28 m high over the roof equipment
  endLength: JOINT, midLength: JOINT, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, arc: 6, B: BODY.B, A: 0.99, tiltSection: { wa: 0.999, wl: 0.95, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  layout: { end: LEAD, middle: LEAD }, rearEnd: { layout: TRAIL },
  windows: [HIGH_Y, LOW_Y, REAR_Y, LOW_Y, LOW_Y, TOILET_Y], windowW: 1.4, pitch: 1.6, windowFrameMat: "frameBlack", windowCornerR: 0.1,
  // the double door 1.55 m wide, a narrow window in each leaf
  door: DOOR_Y, doorW: DOOR[1] - DOOR[0], doorGlassW: 0.33, doorGlassPair: 0.78,
  numberAt: [2.09, 0.77, 0.09],
  // B'(2')B': the motor bogie 5.19 m behind the coupling plane, the Jacobs bogie 17.04 m behind it (published); 780 mm wheels, 2.4 m
  // wheelbase, the Jacobs bogie's 2.9 m (its plate); a lone car on its own bogie 2 m inside its inner end
  bogieCentres: 17.04, wheelR: 0.39, wheelbase: 2.4, jacobsInset: 2.0, jacobsReach: 2.43, endBogies: [PIVOT - JOIN, JOINT - 0.25 - JOIN - 2.0], drawBogie: motorBogie, drawJacobsBogie: jointBogie,
  traction: "diesel", cars: [2], exhaustInFittings: true,
  fittings: (m, b, X, at) => carFittings(m, b, X, at.rearEndCar === true),
  liveries: { cd: najbrt },
  // 81.4 t empty (cs.wikipedia), 2 x 375 kW (750 kW, MTU 6H1800R86), 120 km/h
  weight: { end: 41, middle: 41 }, power: 375, maxspeed: 120,
};

const PARAMS = seriesParams(CD847);
export function cd847(v?: ParamValues): MeshBuilder { return buildSeries(CD847, PARAMS, v); }
export function cd847Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(CD847, PARAMS, v); }
export const CD847_DESIGN: ProceduralDesign = seriesDesign("proc-vehicle-cd-847", "CD 847", CD847, PARAMS, cd847, cd847Lod, "cd-847", "uic");
