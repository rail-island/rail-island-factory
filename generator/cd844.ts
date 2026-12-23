// The CD class 844 "RegioShark" (PESA Link II, Bydgoszcz 2012 - 2013, 31 units) on the series kit
// (shinkansen.ts): two cars articulated on a Jacobs bogie, B'2'B', each with an MTU engine under its
// high-floor end behind the motor bogie and a low floor (600 mm) from its door toward the joint, where
// the floor rises again. The nose is cd844Nose.ts, the lettering, roof and running gear cd844Car.ts;
// here are the kit's body between them, the Najbrt livery's paints and the distant model. Registered in
// czModern.ts. See docs/models/cd-844.md and assets/cd-844/SOURCES.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawSharkNose, JOIN, NUMBER, REACH } from "./cd844Nose.ts";
import { carFittings, DOOR, DOOR_Y, HIGH, HIGH_Y, jointBogie, LOW, LOW_Y, motorBogie, PAINT, PIVOT, REAR, REAR_Y } from "./cd844Car.ts";

export const CD844_NUMBER = NUMBER;

const behind = (spans: readonly Pt[]): Array<[number, number]> => spans.map((w): [number, number] => [w[0] - JOIN, w[1] - JOIN]);

/** The kit's cab face left open: it draws the nose as its fitting. The distant model keeps a face of its own, the lip foremost over the lamps. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: DOOR[0], reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [BODY.C, JOIN]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.78, y: [2.5, 3.5] },
  fittings: (m, n) => drawSharkNose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, 0.32, "yellow"], [0.32, 0.6, "navy"], [0.6, 1.6, "white"], [1.6, 9, "navy"]],
  lod: { profile: [[0.32, 0.45], [1.6, 0.0], [2.5, 0.5], [3.5, 1.8], [BODY.C, 3.3]], corner: [[0.32, 0.6], [1.6, 0.75], [2.5, 0.9], [BODY.C, 0.9]], cornerDepth: [[0.32, 0.6], [1.6, 0.75], [2.5, 1.0], [BODY.C, 1.0]], rows: [0.32, 1.6, 2.5, 3.5, BODY.C] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** The CD (Najbrt) delivery livery. */
const najbrt: ShinkansenLivery = {
  title: "CD", number: CD844_NUMBER,
  palette: {
    navy: c("#1b2f6e", 0.3), sky: c("#2b87d1", 0.3), white: c("#e4e6e6", 0.35), yellow: c("#f0bd00", 0.4), logoWhite: c("#f7f7f5", 0.4), nameBlue: c("#2a6fbd", 0.4), signGreen: c("#2f9a55", 0.5),
    glass: pane("#232c35"), screen: pane("#32414c"), cabGlass: pane("#2a343c"), display: pane("#1c3040"), lampGlass: pane("#20262b"),
    frameBlack: c("#14171b", 0.4), displayLit: c("#e07a3c", 0.4), groove: c("#101d49", 0.5), silver: c("#aeb6bd", 0.35), seam: c("#30363f", 0.6), crease: c("#c3c7c9", 0.5), rib: c("#a9adb0", 0.6), slot: c("#12161f", 0.7), roofRib: c("#2a3a66", 0.6), roofPanel: c("#234a9c", 0.4), cameraBlue: c("#2a66b4", 0.35),
    lampHead: { color: "#e9e9e0", roughness: 0.2, lamp: { role: "head" } }, lampSmall: { color: "#dfe3e2", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#c4a67c", roughness: 0.25, lamp: { role: "tail" } }, lampRib: c("#4a5157", 0.5), lampRing: c("#8d959b", 0.25),
    recess: c("#17191c", 0.8), couplerRed: c("#c3202a", 0.45), couplerDark: c("#23262a", 0.7), couplerSteel: c("#6b7176", 0.45), cockYellow: c("#e0b81c", 0.5), rubber: c("#17181a", 0.85),
    under: c("#25272a", 0.85), underGrey: c("#3d4145", 0.75), caseDark: c("#303337", 0.75), caseGrey: c("#484b4d", 0.7),
    bogieFrame: c("#393b3d", 0.75), bogieLight: c("#4d5052", 0.7), damper: c("#6a6e71", 0.5), damperDark: c("#333639", 0.7), hose: c("#1d1f21", 0.8), rubberSpring: c("#1b1c1e", 0.9), tread: c("#5b5853", 0.55), wheelPlate: c("#4c4a47", 0.7), plateWhite: c("#e6e6e2", 0.5),
  },
  bands: [[0, PAINT.skirt, "navy"], [PAINT.skirt, PAINT.line[0], "white"], [PAINT.line[0], PAINT.line[1], "navy"], [PAINT.line[1], PAINT.cant, "sky"], [PAINT.cant, BODY.S, "white"], [BODY.S, 9, "navy"]],
  doors: [[0, 9, "navy"]], roof: "navy", skirt: "navy",
  // the distant model: the thin navy line and the white cant line left out
  lodSides: [[0, PAINT.skirt, "navy"], [PAINT.skirt, PAINT.line[0], "white"], [PAINT.line[0], BODY.S, "sky"], [BODY.S, 9, "navy"]],
  // its cab: the white cheek ahead of the navy round the side window
  lodSideFields: { end: [
    { d: [0, 1.5], bands: [[0, 0.8, "navy"], [0.8, 2.3, "white"], [2.3, 9, "navy"]] },
    { d: [1.5, 2.6], bands: [[0, PAINT.skirt, "navy"], [PAINT.skirt, 1.6, "white"], [1.6, 9, "navy"]] },
  ] },
};

const LAYOUT = { doors: [[DOOR[0] - JOIN, DOOR[1] - JOIN, 1]] as Array<[number, number, number]>, windows: [], rows: [behind(LOW), behind(HIGH), behind(REAR)] };

export const CD844: ShinkansenSeries = {
  // 43.73 m over the couplers (the side's data panel, the SA139's 43,73 m), two cars of 21.865 m to the joint; 2.88 m wide; 4.185 m high over the roof equipment
  endLength: 21.865, midLength: 21.865, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, B: BODY.B, A: 1.0, tiltSection: { wa: 0.999, wl: 0.97 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  layout: { end: LAYOUT, middle: LAYOUT }, rearEnd: { layout: LAYOUT },
  windows: [LOW_Y, HIGH_Y, REAR_Y], windowW: 1.35, pitch: 1.8, windowFrameMat: "frameBlack", windowCornerR: 0.1,
  door: DOOR_Y, doorW: DOOR[1] - DOOR[0], doorGlassW: 0.5, doorGlassPair: 0.82,
  numberAt: [2.0, 1.09, 0.06],
  // B'2'B': the motor bogie 4.82 m behind the coupling plane, the Jacobs bogie 17.04 m behind it (the data panel's pivot distance), 2.1 m wheelbase; a lone car on its own bogie 2 m inside its inner end
  bogieCentres: 17.04, wheelR: 0.42, wheelbase: 2.1, jacobsInset: 2.0, endBogies: [PIVOT - JOIN, 21.865 - 0.25 - REACH - JOIN - 2.0], drawBogie: motorBogie, drawJacobsBogie: jointBogie,
  traction: "diesel", cars: [2], exhaustAt: 10.1 - JOIN,
  fittings: (m, b, X, at) => carFittings(m, b, X, at.rearEndCar === true),
  liveries: { cd: najbrt },
  // 84.5 t empty (the data panel), 2 x 390 kW (MTU 6H 1800 R85L), 120 km/h
  weight: { end: 42, middle: 42 }, power: 390, maxspeed: 120,
};

const PARAMS = seriesParams(CD844);
export function cd844(v?: ParamValues): MeshBuilder { return buildSeries(CD844, PARAMS, v); }
export function cd844Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(CD844, PARAMS, v); }
export const CD844_DESIGN: ProceduralDesign = seriesDesign("proc-vehicle-cd-844", "CD 844 RegioShark", CD844, PARAMS, cd844, cd844Lod, "cd-844", "uic");
