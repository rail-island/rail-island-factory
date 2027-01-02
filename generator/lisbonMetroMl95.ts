// Metropolitano de Lisboa series ML95 (Sorefame / Siemens, 1997 - 1998, cars M-301 to M-414): the
// three-car unit of the Lisbon metro - motor car, trailer, motor car (M-R-M) - fed at 750 V DC from a
// third rail, so no pantograph; two units run coupled as a six-car train. Drawn on the series kit
// (shinkansen.ts), with the cab of lisbonMetroMl95Nose.ts and the sides' marks, the underframe and the
// bogies of lisbonMetroMl95Car.ts. It looks like the ML90 before it: a narrow stainless body ribbed below
// the windows, light blue doors, one big window in each bay between the three double doors a side, and the
// vermilion cab front, nearly all of it one windscreen, over two black ribbed bumpers.
//
// One design `proc-vehicle-lisbon-metro-ml95`: the motor car with the cab (the default), the trailer,
// or the unit (`cars` 2 .. 3; no gangways between the cars - the ML97 was the first with them). The unit is
// M-316 as photographed at Olaias; its other two numbers, R-317 and M-318, follow from the class's
// numbering in threes (the photographed R-311, R-326, R-374 and R-398 all stand second of three).
//
// Published figures (assets/lisbon-metro-ml95/SOURCES.md): 72 km/h, 162 places a motor car and 178 a
// trailer (pt.wikipedia); 48.57 m, 80.4 t and 1,560 kW a unit (an unsourced secondary listing, taken
// as an estimate); the 2.70 m width and the 3.45 m height are the Lisbon cars' (the ML7's published
// table), the car split 16.26 m / 16.05 m and the car weights are estimates. Everything else is measured
// on the photographs with cameras fitted to the doors and the width. See docs/models/lisbon-metro-ml95.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamValues, ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import { drawMl95Nose, JOIN, ML95_BODY, REACH } from "./lisbonMetroMl95Nose.ts";
import { DOOR_Y, HALF, LEAF, LEAF_GLASS, ml95Bogie, ml95Door, ml95Fittings, MOTOR_DOORS, MOTOR_WINDOWS, TRAILER_DOORS, TRAILER_WINDOWS, WHEEL_R, WINDOW_R, WINDOW_Y } from "./lisbonMetroMl95Car.ts";

/** Lengths over the couplers: 48.57 m a unit, split here as two 16.26 m motor cars and a 16.05 m trailer. */
export const ML95_END_LENGTH = 16.26;
export const ML95_MID_LENGTH = 16.05;
/** Half width (2.70 m). */
export const ML95_W = ML95_BODY.W;
export const ML95_WINDOWS: readonly [number, number] = [WINDOW_Y[0], WINDOW_Y[1]];
/** Door centres d behind the bumper's front on the motor car, behind the +X end on the trailer. */
export const ML95_MOTOR_DOORS = MOTOR_DOORS;
export const ML95_TRAILER_DOORS = TRAILER_DOORS;
const DOOR_W = 2 * LEAF;

/** The kit's cab face left open: the fittings draw the cab. The distant model keeps a face of its own. */
export const ML95_FACE: SeriesCabFace = {
  dJoin: JOIN, reach: REACH, first: 2.5, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[ML95_BODY.B, JOIN], [ML95_BODY.C, JOIN]], corner: [[ML95_BODY.B, 0.3], [ML95_BODY.C, 0.3]], rows: [ML95_BODY.B, ML95_BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.15, y: [1.62, 3.2] },
  lodBands: [[0, 9, "red"]],
  lod: { profile: [[ML95_BODY.B, 0.02], [1.6, 0.09], [3.2, 0.1], [ML95_BODY.C, 0.3]], corner: [[ML95_BODY.B, 0.12], [ML95_BODY.C, 0.12]], cornerDepth: [[ML95_BODY.B, 0.2], [ML95_BODY.C, 0.1]], rows: [ML95_BODY.B, 1.6, 3.2, ML95_BODY.C] },
};

/** A double door centred at d, its two leaves parting. */
const door = (d: number): Array<readonly [number, number, number]> => [[d - LEAF, d, -1], [d, d + LEAF, 1]];
export const ML95_LAYOUT: { end: SeriesLayout; middle: SeriesLayout } = {
  end: { doors: MOTOR_DOORS.flatMap((d) => door(d - JOIN)), windows: MOTOR_WINDOWS.map((w) => [w[0] - JOIN, w[1] - JOIN] as const) },
  middle: { doors: TRAILER_DOORS.flatMap(door), windows: TRAILER_WINDOWS.map((w) => [w[0], w[1]] as const) },
};

// ---------------------------------------------------------------------------
// The livery

const metal = (color: string, metallic: number, roughness: number) => ({ color, metallic, roughness });

const ML95_LIVERY: ShinkansenLivery = {
  title: "Metro", number: "M-316",
  palette: {
    steel: metal("#bcbfbd", 0.5, 0.4), rib: metal("#d9dbd8", 0.5, 0.35), ribShade: metal("#777a78", 0.4, 0.5), post: metal("#c9cbc8", 0.5, 0.35), jamb: metal("#d2d4d2", 0.55, 0.3),
    solebar: metal("#8b8f8e", 0.4, 0.55), sillBright: metal("#eceeec", 0.4, 0.35), seam: c("#5c5f5e", 0.6), slot: c("#121314", 0.8), endSteel: metal("#5f605d", 0.45, 0.5), coverGrey: c("#aeb6ba", 0.45),
    red: c("#cf3f26", 0.35), blue: c("#3b7dbf", 0.35), cabBlue: c("#2767ae", 0.35), roofG: metal("#a3a6a4", 0.4, 0.5),
    recess: c("#17191b", 0.85), rubber: c("#141517", 0.6), sash: c("#8d918f", 0.5), lettering: c("#1f2022", 0.5), white: c("#f4f3ee", 0.4), logo: c("#cf2423", 0.4),
    screenGlass: { color: "#39444b", metallic: 0.3, roughness: 0.1, glass: true }, cabGlass: { color: "#232a2f", metallic: 0.3, roughness: 0.1, glass: true },
    display: c("#e9e6d6", 0.4), displayLit: c("#a8871a", 0.5),
    bumper: c("#1d1e1f", 0.65), bumperTop: c("#3f4142", 0.6), chrome: metal("#d4d7d8", 0.7, 0.2), lampWell: c("#4b4f52", 0.4), lampAmber: c("#d99a2b", 0.4),
    lampRed: { color: "#a8241d", metallic: 0, roughness: 0.2, lamp: { role: "tail" as const } },
    rail: metal("#d5d8d8", 0.65, 0.25), railDark: c("#3c3d3c", 0.7),
    vent: metal("#989b99", 0.35, 0.55), couplerDark: c("#2c2c2c", 0.75), couplerSteel: metal("#565654", 0.4, 0.6), couplerPale: metal("#a5a59f", 0.5, 0.4),
    caseDark: c("#26282a", 0.85), caseLid: c("#303336", 0.8), caseInk: c("#d8d3ae", 0.5), warnYellow: c("#e3b32c", 0.5), tank: c("#605f58", 0.65), fuseBox: c("#85877c", 0.7),
    axle: c("#3a3a39", 0.7), tread: metal("#6b6864", 0.5, 0.45), wheelPlate: c("#3d3b39", 0.75), bogieFrame: c("#2f2f2e", 0.85), bogieLight: c("#434341", 0.8), rubberSpring: c("#1b1c1d", 0.9), shoeBeam: c("#4b3f34", 0.85), shoe: c("#5d5853", 0.65),
  },
  // brushed stainless steel, the ribs drawn on it by the fittings; the plain solebar under it
  bands: [[0, 9, "steel"]],
  doors: [[0, ML95_BODY.Y, "blue"], [ML95_BODY.Y, 9, "blue"]],
  roof: "roofG", skirt: "solebar",
  lodSides: [[0, ML95_BODY.A, "solebar"], [ML95_BODY.A, 1.84, "ribShade"], [1.84, 9, "steel"]],
  lodSideFields: { end: [{ d: [0, JOIN], bands: [[0, 9, "red"]] }] },
};

// ---------------------------------------------------------------------------
// The series

/** The cab, the sides' marks, the roof, the end walls and the underfloor of a car. */
function fittings(m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }): void {
  if (car.end) drawMl95Nose(m, (d) => X(d - JOIN), "S.SEBASTIAO 08");
  ml95Fittings(m, X, car.end, !car.end ? "R-317" : car.rearEndCar ? "M-318" : "M-316");
}

/** The bogies: 10.8 m apart, under the outer doors (M-316 and R-311, the axle boxes). */
const END_BOGIES: readonly [number, number] = [2.55 - JOIN, 13.35 - JOIN];
const MID_BOGIES: readonly [number, number] = [2.375, 13.175];

export const ML95: ShinkansenSeries = {
  endLength: ML95_END_LENGTH, midLength: ML95_MID_LENGTH, W: ML95_BODY.W, Y: ML95_BODY.Y, S: ML95_BODY.S, C: ML95_BODY.C, lean: ML95_BODY.top / ML95_BODY.W, B: ML95_BODY.B, A: ML95_BODY.A,
  tiltSection: { wa: ML95_BODY.sill / ML95_BODY.W, wl: ML95_BODY.foot / ML95_BODY.W, foldLower: true, roof: ML95_BODY.roof },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: ML95_FACE,
  // one big window a bay in its black rubber, the doors' two blue leaves each with a tall round-ended window
  windows: [ML95_WINDOWS], windowW: 2.21, pitch: 5.1, windowCornerR: WINDOW_R,
  door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS[0], LEAF_GLASS[1]], doorW: DOOR_W, doorGlassW: LEAF_GLASS[2], doorGlassR: 0.17, noDoorStep: true, drawDoor: ml95Door,
  layout: ML95_LAYOUT,
  ownNumbers: true,
  bogieCentres: 10.8, wheelR: WHEEL_R, wheelbase: 2 * HALF, endBogies: END_BOGIES, midBogies: MID_BOGIES, drawBogie: ml95Bogie, wholeSkirt: true,
  // fed from the third rail: no pantograph
  metro: true,
  couplerY: 0.88, ownCabCoupler: true,
  // no gangways between the cars: the fittings draw the end walls, and the joint's rig part shrinks to a cover round the drawbar
  endWindows: [],
  jointShroudProfile: [[-0.22, 0.74], [0.22, 0.74], [0.22, 1.02], [-0.22, 1.02]],
  fittings,
  cars: [3],
  liveries: { metro: ML95_LIVERY },
  // 80.4 t a unit (estimate), split as 28.6 t a motor car and 23.2 t the trailer; 1,560 kW from the two motor cars; 72 km/h
  weight: { end: 28.6, middle: 23.2 }, power: 780, maxspeed: 72,
};

/** The game's figures, the kit's with the trailer unpowered: 1,560 kW for the unit, two or three cars. */
export function ml95Game(g: GameProperties): GameProperties {
  return {
    ...g,
    variants: g.variants?.map((v) => (v.params.unit === "middleCar" ? { ...v, power: 0 } : v.params.unit === "train" ? { ...v, power: 2 * ML95.power } : v)),
  };
}

const P = seriesParams(ML95);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function lisbonMetroMl95(v?: ParamValues): MeshBuilder { return buildSeries(ML95, P, v); }
export function lisbonMetroMl95Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(ML95, P, v); }

export const ML95_DESIGNS: ProceduralDesign[] = [
  ((d) => ({ ...d, game: ml95Game(d.game!) }))(seriesDesign("proc-vehicle-lisbon-metro-ml95", "Lisbon Metro ML95", ML95, P, lisbonMetroMl95, lisbonMetroMl95Lod, "lisbon-metro-ml95", "uic")),
];
