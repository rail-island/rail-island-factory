// CP series 2240 (UTE 2240; Sorefame 1970 - 1984, rebuilt by Alstom 2003 - 2005): the three-car 25 kV
// 50 Hz electric unit of CP's regional trains on the Iberian broad gauge (1,668 mm), 57 units
// (2241 - 2297) made from the stainless steel cars of the series 2100, 2150 and 2200 with new
// moulded cabs, drawn on the series kit (shinkansen.ts) with a face of its own (cp2240Face.ts) and
// its own sides, roof and running gear (cp2240Car.ts). The formation is driving trailer - motor car -
// driving trailer.
//
// One design `proc-vehicle-cp-2240`: the driving trailer with the cab (the default), the motor car with
// the pantograph, or the whole unit (3 cars); two liveries:
// - `regional`: CP's yellow as 2278 wears it (photo-cp-2278): the yellow front with black chevrons and
//   a black cap over the display, a yellow line over the windows, yellow doors, on bare stainless steel.
// - `original`: the scheme of the rebuilding as on 2257 (photo-train-type-2240) and 2243 (photo-portuguese-
//   railways-2243): red corner columns, blue lamp panel and brow, white emblem, stainless steel sides.
//
// Published figures (assets/cp-2240/SOURCES.md): 71.07 m over the couplers, 22.89 m the intermediate
// car, 135.7 t, 1,281 kW, 120 km/h, 264 seats. See docs/models/cp-2240.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamValues, ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { cp2300Bogie } from "./cp2300Car.ts";
import { CP2240_BLUE_FIELDS, CP2240_CROWN, CP2240_FACE, CP2240_FOOT, CP2240_JOIN, CP2240_NUMBERS, CP2240_REACH, CP2240_SEAM, CP2240_SHOULDER, cp2240Chevrons } from "./cp2240Face.ts";
import {
  CP2240_BELLY, CP2240_DOOR, CP2240_END, CP2240_END_BODY, CP2240_END_BOGIES, CP2240_END_LENGTH, CP2240_MID_BOGIES, CP2240_MID_LENGTH, CP2240_MIDDLE, CP2240_SIDE_BANDS, CP2240_W, CP2240_WINDOWS, cp2240Fittings,
} from "./cp2240Car.ts";

const glass = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.12, glass: true });
const common = {
  steel: c("#b9bdbf", 0.34), steelD: c("#858a8e", 0.42), rail: c("#cfd3d5", 0.32), bumperS: c("#b4b8ba", 0.3), roofG: c("#8b9094", 0.55), roofRib: c("#74797d", 0.6), deck: c("#5c6165", 0.75),
  glass: glass("#22302e"), cabGlass: glass("#1f272b"), display: { color: "#24282a", metallic: 0.2, roughness: 0.15, glass: true }, screenRim: c("#141618", 0.35), led: c("#e8793a", 0.5), wiper: c("#4c5053", 0.5),
  lampRim: c("#8f9396", 0.35), lampRed: { color: "#c0281f", metallic: 0, roughness: 0.2, lamp: { role: "tail" as const } }, amber: c("#b5601f", 0.3),
  recess: c("#17191b", 0.8), boxG: c("#3a3d41", 0.7), couplerG: c("#565a5d", 0.55), hose: c("#1a1c1e", 0.8), label: c("#e0c23a", 0.5), ac: c("#a7abab", 0.55), acGrille: c("#35393c", 0.7), insulatorB: c("#6b3b2a", 0.45), sign: c("#2f9e62", 0.5), stepG: c("#6a6e71", 0.7),
  // the names cp2300Car.ts' bogie draws with
  bogie: c("#3a3834", 0.8), spring: c("#4e4b45", 0.7),
};

/** CP's yellow (2278 at Mogofores, 2013). */
const REGIONAL: ShinkansenLivery = {
  title: "Regional yellow", number: CP2240_NUMBERS.regional,
  palette: { ...common, shell: c("#f2a516", 0.35), shellD: c("#c98412", 0.45), seam: c("#4a3510", 0.6), cap: c("#1d1f21", 0.5), faceInk: c("#1c1d1f", 0.45), acFront: c("#a7abab", 0.55), stepEdge: c("#e8b21c", 0.5) },
  bands: [...CP2240_SIDE_BANDS.slice(0, -1), [1.96, 2.92, "steel"], [2.92, 3.17, "shell"], [3.17, 9, "steel"]],
  doors: [[0, 9, "shell"]], roof: "roofG", skirt: "steel",
  faceFields: cp2240Chevrons().map((pts) => ({ mat: "cap", pts })),
  lodSides: [[0, CP2240_SEAM, "steel"], [CP2240_SEAM, 1.96, "steelD"], [1.96, 2.92, "steel"], [2.92, 9, "shell"]],
};

/** The red and blue of the rebuilding (2257 near Alcacer do Sal, 2009). */
const ORIGINAL: ShinkansenLivery = {
  title: "Red and blue", number: CP2240_NUMBERS.original,
  palette: { ...common, shell: c("#d0342c", 0.38), shellD: c("#96241f", 0.5), blue: c("#27406f", 0.4), seam: c("#14203a", 0.6), cap: c("#27406f", 0.4), faceInk: c("#eef0f0", 0.45), acFront: c("#cc4238", 0.5), doorG: c("#c6cacb", 0.42), stepEdge: c("#a4a8aa", 0.5) },
  bands: CP2240_SIDE_BANDS, doors: [[0, 9, "doorG"]], roof: "roofG", skirt: "steel",
  faceFields: CP2240_BLUE_FIELDS,
  lodSides: [[0, CP2240_SEAM, "steel"], [CP2240_SEAM, 1.96, "steelD"], [1.96, 9, "steel"]],
};

export const CP2240: ShinkansenSeries = {
  endLength: CP2240_END_LENGTH, midLength: CP2240_MID_LENGTH, W: CP2240_W, Y: CP2240_BELLY, S: CP2240_SHOULDER, C: CP2240_CROWN, lean: 0.985, B: CP2240_FOOT, A: 0.98, tiltSection: { wa: 0.985, wl: 0.94, roofPower: 3 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CP2240_FACE,
  // one-leaf doors with a tall round-ended window
  windows: [CP2240_WINDOWS], windowW: 1.4, pitch: 1.5, windowCornerR: 0.05, door: [CP2240_DOOR.y[0], CP2240_DOOR.y[1], CP2240_DOOR.glass[0], CP2240_DOOR.glass[1]], doorW: CP2240_DOOR.w, doorGlassW: 0.36, doorGlassR: 0.16,
  layout: { end: CP2240_END, middle: CP2240_MIDDLE },
  bogieCentres: 16.6, wheelR: 0.46, wheelbase: 2.5, endBogies: CP2240_END_BOGIES, midBogies: CP2240_MID_BOGIES, drawBogie: cp2300Bogie,
  // the single arm over the motor car's leading bogie, its knee toward the car's middle
  onePantograph: true, pantographAt: 2.55,
  roofRibs: { pitch: 0.26, zMax: 1.25, mat: "roofRib" },
  jointShroudProfile: [[-1.2, 1.0], [1.2, 1.0], [1.2, 3.4], [-1.2, 3.4]],
  numberAt: [CP2240_END_BODY / 2 - 3.2, 1.15, 0.09],
  lodRoof: { d: [8.0, 13.4], hw: 0.95, y: [CP2240_CROWN - 0.06, CP2240_CROWN + 0.42], mat: "acFront" },
  lodMiddleRoofBlocks: [{ d: [6.1, 11.3], hw: 0.95, y: [CP2240_CROWN - 0.06, CP2240_CROWN + 0.42], mat: "acFront" }],
  fittings: cp2240Fittings,
  cars: [3], minCars: 3,
  liveries: { regional: REGIONAL, original: ORIGINAL },
  // 135.7 t for the unit; the split (55.7 t the motor car, 40 t a driving trailer) is an estimate
  weight: { end: 40, middle: 55.7 }, power: 0, maxspeed: 120,
};

/** The unit's 1,281 kW, all from the motor car. */
export const CP2240_POWER = 1281;
export function cp2240Game(g: GameProperties): GameProperties {
  return { ...g, variants: g.variants?.map((v) => ({ ...v, power: CP2240_POWER })) };
}
/** Where the end car's body meets its face, behind the coupling plane. */
export const CP2240_FACE_BACK = CP2240_JOIN + CP2240_REACH;

const P = seriesParams(CP2240);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function cp2240(v?: ParamValues): MeshBuilder { return buildSeries(CP2240, P, v); }
export function cp2240Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(CP2240, P, v); }

export const CP2240_DESIGNS: ProceduralDesign[] = [
  ((d) => ({ ...d, game: cp2240Game(d.game!) }))(seriesDesign("proc-vehicle-cp-2240", "CP 2240", CP2240, P, cp2240, cp2240Lod, "cp-2240", "uic")),
];
