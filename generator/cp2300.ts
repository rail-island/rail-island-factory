// CP series 2300 / 2400 (UQE 2300 / 2400; Sorefame - Siemens, 1992 - 1999): the four-car 25 kV
// 50 Hz electric unit of the Lisbon suburban lines - the Sintra line first - on the Iberian broad
// gauge (1,668 mm), drawn on the series kit (shinkansen.ts) with the leaning cab hood of cp2300Face.ts
// and the sides, roof and running gear of cp2300Car.ts. The formation is motor car - trailer - trailer -
// motor car (Bo'Bo' + 2'2' + 2'2' + Bo'Bo'); the stainless steel body with its ribbed lower sides and a
// glass-fibre cab front designed by Jose Santa-Barbara. The 2400 series (1997) is the same body; one
// design covers both.
//
// One design `proc-vehicle-cp-2300`: the motor car with the cab (the default, its pantograph between
// its second and third doors), the trailer, or the whole unit (2 .. 4 cars); two liveries:
// - `original`: the scheme the units were delivered in (photo-12-178, Benfica, 1998): the red hood
//   over dark blue-grey bumpers and plough, the red window band back over the cab sides, rising to the
//   gutter behind the cab door, and on every car a red panel framing each group of windows between the
//   doors, on bare stainless steel.
// - `usgl`: the same scheme as it ran under CP's "Unidade de Suburbanos da Grande Lisboa" (USGL) brand
//   in the 2000s (photo-uqe-2403, photo-train-back-to-lisbon, 2009): the green USGL plate with the CP
//   emblem across the cab front under the windscreen, a more orange red, a dark grey skirt.
//
// Published figures (assets/cp-2300/SOURCES.md): 95.6 m over the couplers for the four cars (split
// here as 24.4 m motor cars and 23.4 m trailers, an estimate), 3,016 mm wide, 3,880 mm high, 3,100 kW
// (eight 393 kW asynchronous motors), 120 km/h, 316 seats, wheels 965 mm (motor) and 850 mm (trailer).
// See docs/models/cp-2300.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { CP2300_CROWN, CP2300_FACE, CP2300_JOIN, CP2300_NUMBERS, CP2300_SHOULDER, cp2300Plate } from "./cp2300Face.ts";
import {
  CP2300_CREW, CP2300_DOOR, CP2300_END_BODY, CP2300_END_LENGTH, CP2300_MID_BODY, CP2300_MID_LENGTH, CP2300_MOTOR, CP2300_MOTOR_BOGIES, CP2300_MOTOR_DOORS, CP2300_PANEL,
  CP2300_RIB_TOP, CP2300_RISE_TOP, CP2300_SIDE_BANDS, CP2300_TRAILER, CP2300_TRAILER_BOGIES, CP2300_TRAILER_DOORS, CP2300_W, CP2300_WINDOWS, cp2300Bogie, cp2300Fittings,
} from "./cp2300Car.ts";

export { CP2300_END_LENGTH, CP2300_MID_LENGTH, CP2300_MOTOR_DOORS, CP2300_W } from "./cp2300Car.ts";

const [C, S] = [CP2300_CROWN, CP2300_SHOULDER];
/** The body's bottom, the sill and the belly over the rail: the stainless body ends in a flat sill over the bogies. */
const [B, A, Y] = [0.88, 0.95, 1.02];

/** The red panels framing each window group between the doors ([d, y] on the body). */
const panel = (a: number, e: number) => ({ mat: "red", pts: [[a, CP2300_PANEL[0]], [e, CP2300_PANEL[0]], [e, CP2300_PANEL[1]], [a, CP2300_PANEL[1]]] as Pt[] });
const panels = (doors: readonly number[], end: number, start: number) => {
  const out = [];
  let a = start;
  const k = CP2300_DOOR.w / 2 + 0.05;
  for (const d of doors) { if (d - k > a + 0.3) out.push(panel(a, d - k)); a = d + k; }
  out.push(panel(a, end));
  return out;
};
const bodyDoors = CP2300_MOTOR_DOORS.map((d) => d - CP2300_JOIN);
const SIDE_FIELDS = {
  // the motor car: the cab's red reaches the first door (cabRed), the panels behind it
  end: () => [...cabRed, ...panels(bodyDoors.slice(1), CP2300_END_BODY - 0.06, bodyDoors[0]! + CP2300_DOOR.w / 2 + 0.05)],
  middle: panels(CP2300_TRAILER_DOORS, CP2300_MID_BODY - 0.06, 0.06),
};

/**
 * The red window band from the hood to the first door, rising to the gutter behind the cab door
 * (photo-12-178, photo-train-back-to-lisbon); ahead of the body's end cp2300Car.ts draws it on.
 */
const CAB_RED_END = CP2300_MOTOR_DOORS[0]! - CP2300_DOOR.w / 2 - 0.05;
const RISE = CP2300_CREW[1] + 0.1 - CP2300_JOIN, TOP = CP2300_RISE_TOP;
const cabRed: Array<{ mat: string; pts: Pt[] }> = [
  panel(-0.02, CAB_RED_END - CP2300_JOIN),
  { mat: "red", pts: [[-0.02, TOP], [-0.02, CP2300_PANEL[1]], [RISE + 0.34, CP2300_PANEL[1]], [RISE + 0.12, CP2300_PANEL[1] + 0.09], [RISE + 0.03, CP2300_PANEL[1] + 0.25], [RISE, TOP]] },
];

const common = {
  steel: c("#bfc4c7", 0.32), steelD: c("#83898e", 0.4), roofG: c("#868b8f", 0.6), recess: c("#17191b", 0.8), seal: c("#8c9298", 0.5),
  lampPod: c("#85888a", 0.4), display: { color: "#1b1d1f", metallic: 0.2, roughness: 0.15, glass: true },
  lampRed: { color: "#b3261e", metallic: 0, roughness: 0.2, lamp: { role: "tail" as const } }, amber: c("#d9a227", 0.3), led: c("#e3c552", 0.5),
  ac: c("#a4a8a9", 0.55), acGrille: c("#4b4f53", 0.7), couplerG: c("#4a4d50", 0.6), rail: c("#c9cdd0", 0.35), tread: c("#8d9194", 0.6), insulatorB: c("#6b3b2a", 0.45), boxG: c("#3c3f43", 0.75),
};
const LOD_SIDES = [[0, A, "sill"], [A, CP2300_PANEL[0], "steelD"], [CP2300_PANEL[0], CP2300_PANEL[1], "red"], [CP2300_PANEL[1], 9, "steel"]] as const;

/** The original scheme (1992; photo-12-178 at Benfica, 1998). */
const ORIGINAL: ShinkansenLivery = {
  title: "Original", number: CP2300_NUMBERS.original,
  palette: { ...common, red: c("#c9221f", 0.35), redD: c("#8f1917", 0.45), sill: c("#5b6b78", 0.55), skirtG: c("#2b3340", 0.7), ploughG: c("#323c4a", 0.65), bumperG: c("#38424f", 0.55), cabMask: c("#2f3e4a", 0.3), numInk: c("#3a3d40", 0.5) },
  bands: CP2300_SIDE_BANDS, doors: [[0, 9, "steel"]], roof: "roofG", skirt: "sill",
  sideFields: { end: SIDE_FIELDS.end(), middle: SIDE_FIELDS.middle },
  // the seam across the panel under the windscreen
  faceFields: [{ mat: "redD", pts: [[-1.16, 2.262], [1.16, 2.262], [1.16, 2.276], [-1.16, 2.276]] }],
  lodSides: LOD_SIDES,
};

/** The USGL years (2000s; photo-uqe-2403 and photo-train-back-to-lisbon at Sintra). */
const USGL: ShinkansenLivery = {
  title: "USGL", number: CP2300_NUMBERS.usgl,
  palette: { ...common, red: c("#d2392a", 0.4), redD: c("#96281d", 0.5), sill: c("#59636c", 0.6), skirtG: c("#34383d", 0.75), ploughG: c("#41464b", 0.7), bumperG: c("#454a50", 0.6), cabMask: c("#3f4449", 0.35), numInk: c("#3a3d40", 0.5), plateG: c("#2f8a5e", 0.4), plateText: c("#e9efe9", 0.45) },
  bands: CP2300_SIDE_BANDS, doors: [[0, 9, "steel"]], roof: "roofG", skirt: "sill",
  sideFields: { end: SIDE_FIELDS.end(), middle: SIDE_FIELDS.middle },
  faceFields: [{ mat: "plateG", pts: cp2300Plate() }],
  lodSides: LOD_SIDES,
};

export const CP2300: ShinkansenSeries = {
  endLength: CP2300_END_LENGTH, midLength: CP2300_MID_LENGTH, W: CP2300_W, Y, S, C, lean: 0.985, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CP2300_FACE,
  // the doors' two stainless leaves, each with its own tall rounded window
  windows: [CP2300_WINDOWS], windowW: 0.82, pitch: 1.3, windowCornerR: 0.09, door: [CP2300_DOOR.y[0], CP2300_DOOR.y[1], CP2300_DOOR.glass[0], CP2300_DOOR.glass[1]], doorW: CP2300_DOOR.w, doorGlassW: 0.42, doorGlassR: 0.1,
  layout: { end: CP2300_MOTOR, middle: CP2300_TRAILER },
  // Bo'Bo' motor cars (965 mm wheels), the trailers' 2'2' (850 mm): drawn with one wheel of 0.92 m; the sill runs whole over them
  bogieCentres: 17.0, wheelR: 0.46, wheelbase: 2.5, endBogies: CP2300_MOTOR_BOGIES, midBogies: CP2300_TRAILER_BOGIES, drawBogie: cp2300Bogie, wholeSkirt: true,
  // a single-arm pantograph over the windows between the second and the third door, only the leading car's raised
  endPantograph: true, trailingLowered: true, pantographD: 15.2,
  lodRoof: { d: [8.3, 11.4], hw: 0.8, y: [C - 0.06, C + 0.48], mat: "ac" },
  // the red cab sides in the distant model
  lodEndPatches: [{ d: [CP2300_JOIN, CAB_RED_END], hw: CP2300_W + 0.005, y: [CP2300_RIB_TOP, CP2300_PANEL[1]], mat: "red" }],
  numberAt: [CP2300_END_BODY / 2 - 7.4, 1.045, 0.09],
  fittings: cp2300Fittings,
  cars: [4],
  liveries: { original: ORIGINAL, usgl: USGL },
  // no car weights published: 58 t a motor car, 38 t a trailer (estimates); 3,100 kW from the two motor cars
  weight: { end: 58, middle: 38 }, power: 1550, maxspeed: 120,
};

/** The game's figures, the kit's with the trailers unpowered: 3,100 kW for the unit. */
export function cp2300Game(g: GameProperties): GameProperties {
  return {
    ...g,
    variants: g.variants?.map((v) => (v.params.unit === "middleCar" ? { ...v, power: 0 } : v.params.unit === "train" ? { ...v, power: 2 * CP2300.power } : v)),
  };
}

const P = seriesParams(CP2300);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function cp2300(v?: ParamValues): MeshBuilder { return buildSeries(CP2300, P, v); }
export function cp2300Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(CP2300, P, v); }

export const CP2300_DESIGNS: ProceduralDesign[] = [
  ((d) => ({ ...d, game: cp2300Game(d.game!) }))(seriesDesign("proc-vehicle-cp-2300", "CP 2300/2400", CP2300, P, cp2300, cp2300Lod, "cp-2300", "uic")),
];
