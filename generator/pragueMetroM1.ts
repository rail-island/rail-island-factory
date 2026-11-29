// The Prague Metro M1 (CKD Dopravni systemy / Siemens / Adtranz, 1998 - 2011, 53 five-car units of
// line C), drawn on the series kit (shinkansen.ts) with its own cab face (seriesCab.ts). Five
// motored cars on Bo'Bo' bogies, M1.1 + M1.2 + M1.3 + M1.2 + M1.1: the end cars 19.521 m and the
// intermediate cars 19.206 m over the couplers, 2.712 m wide, 3.67 m high, bogie centres 12.6 m,
// wheelbase 2.1 m, 850 mm wheels, the floor 1.15 m over the rail, four 1.3 m double doors a side
// (cs.wikipedia "Souprava metra M1", metroweb.cz). Third rail, 750 V DC: no pantograph, a collector
// shoe on each side of every bogie. Welded aluminium bodies in silver with the line's red stripe at
// the doors' grilles, a black band holding the windows, dark grey door leaves with a red seal
// strip at their meeting edges. The cab (Patrik Kotas's design): the one panoramic windscreen raked
// back and wrapping round the corners, the destination display behind its head, the big rear-view
// mirrors on arms, the silver chin with the two rectangular lamp units, the Prague metro emblem
// between them; a red pillar at each front corner, the silver cab door behind it, the red stripe
// ending in a forward point on it and a black panel with the car's number and emblem behind it.
//
// Measured on the photographs in assets/prague-metro-m1/ (SOURCES.md): two units head-on and
// three-quarter in the Kacerov depot (4176, 4174; the face at about 151 px/m across its 2.71 m),
// 4195 at Hlavni nadrazi and Chodov (the cab side, the face's rake), a middle car side-on at Letnany
// (heights at about 181 px/m over the 1.95 m door), the whole train side-on at Strasnice (the doors
// along the end car at about 49 px/m over its 19.52 m), the test track (the roof, the sides) and
// the Kacerov bridge (the roof). See docs/models/prague-metro-m1.md.
//
// Heights over the rail; on the face d behind its tip, on the body d behind the body's front end
// (the face's join on the end car, the coupling gap on an intermediate car).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";

/** Where the face meets the body's own section, behind the tip (the red corner pillar's rear edge). */
const JOIN = 0.95;
/** d behind the tip to d on the end car's body. */
const T = (t: number) => t - JOIN;
/** The coupling plane's reach ahead of the tip, at the coupler. */
const REACH = 0.3;
/** The kit's coupling gap at an inner end. */
const GAP = 0.25;
/** The car lengths over the couplers (cs.wikipedia, metroweb.cz). */
const END_LENGTH = 19.521;
const MID_LENGTH = 19.206;

/** The section: half width (2.712 m), belly, shoulder, crown (3.67 m); the skirt's bottom and top. */
const W = 1.356;
const Y = 1.0;
const S = 3.3;
const C = 3.67;
const B = 0.72;
const A = 0.85;

/** The livery's heights (Letnany side-on): the red stripe, the black window band. */
const STRIPE: readonly [number, number] = [1.54, 1.76];
const BAND: readonly [number, number] = [1.88, 2.93];
/** The passenger windows' sill and head inside the black band. */
const WINDOW: readonly [number, number] = [1.97, 2.85];
/** The doors: sill (the 1.15 m floor), head, the leaves' windows. */
const DOOR: readonly [number, number, number, number] = [1.15, 3.07, 1.96, 2.88];
const DOOR_W = 1.3;

// ---------------------------------------------------------------------------
// The cab face

/**
 * The face's centre line (4195 and 4174 three-quarter, 4176 head-on): the silver chin bulging forward
 * over the coupler, the lamp units upright, the windscreen raked back from its foot (1.6 m) to its
 * head (3.3 m) about 0.55 m, then the silver cap rounding over into the roof.
 */
const PROFILE: Pt[] = [
  [B, 0.2], [0.85, 0.08], [1.0, 0.02], [1.2, 0], [1.45, 0.01], [1.6, 0.06], [2.4, 0.3], [3.3, 0.6],
  [3.45, 0.7], [3.56, 0.79], [3.63, 0.87], [C, JOIN],
];
/** The windscreen's glass, its black surround, the destination display behind its head. */
const GLASS: readonly [number, number] = [1.62, 3.3];
const SURROUND: readonly [number, number] = [1.56, 3.36];
const DISPLAY: readonly [number, number] = [3.08, 3.27];
/** The lamp units: centre height, half spacing, width and height. */
const LAMP = { y: 1.4, lat: 0.98, w: 0.62, h: 0.24 };
/** The emblem's inverted triangle: top, point, half width at the top. */
const LOGO = { y0: 1.16, y1: 1.4, hw: 0.15 };

const ROWS = [...new Set([...PROFILE.map(([y]) => y), 0.8, 0.9, 1.0, 1.16, LAMP.y - LAMP.h / 2 - 0.03, LAMP.y + LAMP.h / 2 + 0.03, LAMP.y - LAMP.h / 2, LAMP.y + LAMP.h / 2, LOGO.y1, STRIPE[0], STRIPE[1], SURROUND[0], GLASS[0], 2.93, DISPLAY[0], DISPLAY[1], GLASS[1], SURROUND[1]])].sort((a, b) => a - b);

const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];

export const M1_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 0.72, reach: REACH, first: 2.1, roofFrom: 3.6, bulge: [[B, 0.03], [1.45, 0.05], [3.3, 0.06], [C, 0]], tolerance: 0.03,
  profile: PROFILE,
  // broad across the chin, the corners rounding back about 0.3 m, a little more round the windscreen
  corner: [[B, 0.3], [1.6, 0.32], [3.3, 0.38], [3.56, 0.4], [C, 0.3]],
  cols: [5, 3, 1, 1],
  rows: ROWS,
  // the face is the body's silver all over
  bands: () => [[0, 9, "b0"]],
  lodBands: [[0, 9, "b0"]],
  lodGlass: { hw: 1.2, y: GLASS },
  fields: [
    // the coupler's recess under the chin
    { mat: "black", pts: box(-0.34, 0.34, B, 0.9) },
  ],
  masks: [
    // the windscreen's black surround, wrapping round the corners
    { lat: [-1.36, 1.36], y: SURROUND, r: 0.16, mat: "cabMask" },
    // the low marker slots at the chin's corners
    { lat: [-1.3, -0.95], y: [0.8, 0.9], r: 0.04, mat: "black" },
    { lat: [0.95, 1.3], y: [0.8, 0.9], r: 0.04, mat: "black" },
    // the lamp units' dark surrounds
    { lat: [-LAMP.lat - LAMP.w / 2 - 0.03, -LAMP.lat + LAMP.w / 2 + 0.03], y: [LAMP.y - LAMP.h / 2 - 0.03, LAMP.y + LAMP.h / 2 + 0.03], r: 0.04, mat: "black" },
    { lat: [LAMP.lat - LAMP.w / 2 - 0.03, LAMP.lat + LAMP.w / 2 + 0.03], y: [LAMP.y - LAMP.h / 2 - 0.03, LAMP.y + LAMP.h / 2 + 0.03], r: 0.04, mat: "black" },
  ],
  panes: [
    { lat: [-1.3, 1.3], y: GLASS, r: 0.12 },
    // the destination display behind the glass's head
    { lat: [-0.62, 0.62], y: DISPLAY, r: 0.02, mat: "display" },
  ],
  decals: [
    // the Prague metro emblem: a red triangle pointing down
    { mat: "red", pts: [[-LOGO.hw, LOGO.y1], [0, LOGO.y0], [LOGO.hw, LOGO.y1]], fine: 1 },
  ],
  // the rectangular lamp units under the windscreen's foot: the headlight inboard, the red tail light outboard
  pods: [1, -1].map((sd) => ({ lat: sd * LAMP.lat, y: LAMP.y, w: LAMP.w, h: LAMP.h, r: 0.03, proud: 0.02, depth: 0.04, mat: "lampFrame", lamps: [[-sd * 0.15, 0.085, "lampHead"], [sd * 0.02, 0.085, "lampHead"], [sd * 0.22, 0.05, "lampRed"]] as const })),
  // the white M on the emblem, the car's number on the chin
  texts: [{ text: "M", lat: 0, y: 1.29, h: 0.09, mat: "white" }, { text: "4176", lat: -0.9, y: 1.0, h: 0.1, mat: "ink" }],
  // the one wiper, parked from the windscreen's foot right of the middle
  wipers: [[[0.2, 1.7], [-0.5, 2.6]]],
};

// ---------------------------------------------------------------------------
// The cars' sides

/** A double door centred at d: two leaves parting from its middle. */
const door = (d: number): Array<readonly [number, number, number]> => [[d - DOOR_W / 2, d, -1], [d, d + DOOR_W / 2, 1]];

/** The intermediate car's body and its doors (Strasnice, Letnany): 2.5 m from each coupling plane, three even pitches between. */
const MID_BODY = MID_LENGTH - 2 * GAP;
const MID_FIRST = 2.5 - GAP;
const MID_PITCH = (MID_BODY - 2 * MID_FIRST) / 3;
const MID_DOORS = [0, 1, 2, 3].map((i) => MID_FIRST + i * MID_PITCH);
/** The end car's first door's centre behind the tip. */
const FIRST_DOOR = 2.9;
/** The end car's body behind the face and its doors: the first 2.9 m behind the tip (Strasnice: 3.1 m; Kacerov: 2.85 m), the last 2.5 m from the inner coupling plane. */
const END_BODY = END_LENGTH - REACH - JOIN - GAP;
const END_FIRST = T(FIRST_DOOR);
const END_PITCH = (END_BODY + GAP - 2.5 - END_FIRST) / 3;
const END_DOORS = [0, 1, 2, 3].map((i) => END_FIRST + i * END_PITCH);
/** The cab door (behind the tip) and the black panel between it and the first door. */
const CAB_DOOR: readonly [number, number] = [0.98, 1.72];

/** Two windows between a pair of doors, a narrow pillar between them (Letnany). */
function bay(a: number, e: number): Array<readonly [number, number]> {
  const [l, r] = [a + DOOR_W / 2 + 0.16, e - DOOR_W / 2 - 0.16], m = (l + r) / 2;
  return [[l, m - 0.06], [m + 0.06, r]];
}
const bays = (doors: readonly number[]) => doors.slice(1).flatMap((e, i) => bay(doors[i]!, e));
/** The window of an inner end section: 0.3 m from the body's end to 0.3 m short of the door. */
const endWindow = (doorD: number, L: number): readonly [number, number] => (doorD > L / 2 ? [doorD + DOOR_W / 2 + 0.3, L - 0.3] : [0.3, doorD - DOOR_W / 2 - 0.3]);

export const M1_LAYOUT: { end: SeriesLayout; middle: SeriesLayout } = {
  end: { doors: END_DOORS.flatMap(door), windows: [...bays(END_DOORS), endWindow(END_DOORS[3]!, END_BODY)] },
  middle: { doors: MID_DOORS.flatMap(door), windows: [endWindow(MID_DOORS[0]!, MID_BODY), ...bays(MID_DOORS), endWindow(MID_DOORS[3]!, MID_BODY)] },
};

// ---------------------------------------------------------------------------
// The livery

/** The DPP scheme (Kacerov depot, Letnany): silver, the red stripe, the black window band, dark grey doors. */
const SILVER = "#b9bdc1";
function m1Livery(): ShinkansenLivery {
  return {
    title: "DPP", number: "4176",
    palette: {
      b0: { color: SILVER, metallic: 0.55, roughness: 0.32 }, red: c("#e0322b", 0.4), band: c("#141618", 0.55),
      doorG: c("#55585c", 0.45), roofG: c("#a3a7ab", 0.55), skirtG: c("#2a2c2f", 0.75), cabMask: c("#121315", 0.3),
      black: c("#141517", 0.45), white: c("#f2f2f0", 0.4), ink: c("#1c1d1f", 0.5), lettering: c("#e8e9ea", 0.4),
      lampFrame: { color: "#aeb4b9", metallic: 0.3, roughness: 0.15, glass: true }, display: { color: "#3a1208", metallic: 0.2, roughness: 0.15, glass: true },
      grille: c("#3a3e42", 0.7), under: c("#2e3134", 0.8), mirror: c("#2a2c2e", 0.4),
    },
    bands: [[0, STRIPE[0], "b0"], [STRIPE[0], STRIPE[1], "red"], [STRIPE[1], BAND[0], "b0"], [BAND[0], BAND[1], "band"], [BAND[1], 9, "b0"]],
    // the leaves dark grey, the red stripe carried across them as a red grille panel
    doors: [[0, STRIPE[0], "doorG"], [STRIPE[0], STRIPE[1], "red"], [STRIPE[1], 9, "doorG"]],
    // the red seal strip down each leaf's meeting edge
    leafEdgeStripe: { w: 0.03, mat: "red" },
    roof: "roofG", skirt: "skirtG",
    endSweeps: [
      // the cab side silver from the corner to the cab door's rear edge: no window band, no stripe
      { mat: "b0", front: [[A, -9], [S, -9]], back: [[A, CAB_DOOR[1]], [S, CAB_DOOR[1]]] },
      // the black panel behind the cab door, from the stripe up to the doors' heads
      { mat: "band", front: [[STRIPE[1], CAB_DOOR[1]], [DOOR[1], CAB_DOOR[1]]], back: [[STRIPE[1], FIRST_DOOR - DOOR_W / 2], [DOOR[1], FIRST_DOOR - DOOR_W / 2]], top: DOOR[1] },
      // the red stripe running on over the cab door, its top edge sloping down to a point at its foot toward the front
      { mat: "red", front: [[STRIPE[0], 1.12], [STRIPE[1] - 0.005, 1.5]], back: [[STRIPE[0], FIRST_DOOR - DOOR_W / 2], [STRIPE[1] - 0.005, FIRST_DOOR - DOOR_W / 2]] },
      // the red pillar at the front corner, from the stripe's height up to the roof's edge
      { mat: "red", front: [[STRIPE[1], 0.74], [S, 0.74]], back: [[STRIPE[1], JOIN - 0.01], [S, JOIN - 0.01]] },
    ],
  };
}

// ---------------------------------------------------------------------------
// Fittings

/** The roof's ventilator covers, the end car's mirrors and coupler, the underfloor equipment and the collector shoes. */
function m1Fittings(m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const at = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const L = car.length;
  // two low covers on the crown over the ventilation fans, a quarter in from each end (the Kacerov bridge, the test track)
  m.scope("roof equipment", () => {
    for (const dc of car.end ? [T(5.2), L - 4.4] : [4.4, L - 4.4]) {
      at("roofG", dc - 0.75, dc + 0.75, C - 0.05, C + 0.07, -0.55, 0.55);
      for (const k of [-0.3, 0.3]) at("grille", dc + k - 0.12, dc + k + 0.12, C + 0.07, C + 0.075, -0.45, 0.45);
    }
  });
  m.scope("underfloor", () => {
    const [t0, t1] = [car.trucks[0]!, car.trucks[1]!];
    // the traction converter, the auxiliary boxes and the battery between the bogies
    at("under", t0 + 1.7, t0 + 4.4, 0.45, Y, -1.1, 1.1);
    at("under", t0 + 4.7, t1 - 4.5, 0.5, Y, -1.15, 1.15);
    at("under", t1 - 4.2, t1 - 1.7, 0.45, Y, -1.05, 1.05);
  });
  // the third-rail collector shoes on both sides of every bogie, on their insulated beams
  m.scope("collector shoes", () => {
    for (const t of car.trucks) for (const sd of [1, -1]) {
      const z = (a: number, e: number): [number, number] => (sd > 0 ? [a, e] : [-e, -a]);
      at("under", t - 0.12, t + 0.12, 0.3, 0.42, ...z(0.82, 1.08));
      at("black", t - 0.2, t + 0.2, 0.22, 0.3, ...z(0.98, 1.2));
    }
  });
  if (!car.end) return;
  const tip = X(-JOIN), k = Math.sign(tip - X(0));
  const ahead = (mat: string, a: number, e: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(tip + k * a, tip + k * e), Math.max(tip + k * a, tip + k * e), y0, y1, z0, z1);
  m.scope("coupler", () => {
    // the automatic coupler standing out of its recess under the chin
    ahead("under", -0.3, 0.02, 0.7, 0.82, -0.08, 0.08);
    ahead("black", 0.02, 0.12, 0.62, 0.9, -0.2, 0.2);
  });
  // the rear-view mirrors on their arms at the windscreen's head, standing out of the corners
  m.scope("mirrors", () => {
    for (const sd of [1, -1]) {
      const z = (a: number, e: number): [number, number] => (sd > 0 ? [a, e] : [-e, -a]);
      ahead("mirror", -0.62, -0.5, 3.2, 3.26, ...z(1.18, 1.5));
      ahead("mirror", -0.64, -0.46, 2.6, 3.24, ...z(1.41, 1.53));
    }
  });
}

// ---------------------------------------------------------------------------
// The series

export const PRAGUE_M1: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean: 0.99, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: M1_FACE,
  windows: [WINDOW], windowW: 1.45, pitch: MID_PITCH, windowCornerR: 0.08,
  door: DOOR, doorW: DOOR_W, doorCount: 4, doorGlassW: 0.44, doorGlassR: 0.05,
  layout: M1_LAYOUT,
  // the cab door's tall window (body d) and its outline
  cabWindows: [[T(CAB_DOOR[0] + 0.1), T(CAB_DOOR[1] - 0.1), 1.92, 3.0]],
  sidePanels: { end: [{ d: CAB_DOOR, y: [A + 0.05, DOOR[1] + 0.03], kind: "seam" }] },
  // the number high on the black panel behind the cab door (and at the same place on an intermediate car)
  numberAt: [T(2.08) - END_BODY / 2, 2.76, 0.12],
  // Bo'Bo' motor bogies 12.6 m apart, 3.3 m from each inner coupling plane; 850 mm wheels, 2.1 m wheelbase
  bogieCentres: 12.6, wheelR: 0.425, wheelbase: 2.1,
  endBogies: [T(END_LENGTH - REACH - 3.303 - 12.6), T(END_LENGTH - REACH - 3.303)], midBogies: [3.303 - GAP, MID_BODY - 3.303 + GAP],
  metro: true,
  fittings: m1Fittings,
  // Prague runs only five-car units; the default train is four cars (the series kit's rule)
  cars: [4, 5],
  liveries: { dpp: m1Livery() },
  // 27.9 t an end car, 25.9 t (M1.2) and 25.6 t (M1.3) an intermediate one; four 160 kW motors a car
  weight: { end: 27.9, middle: 25.9 }, power: 640, maxspeed: 80,
};

const P = seriesParams(PRAGUE_M1);

export function pragueMetroM1(v?: ParamValues): MeshBuilder { return buildSeries(PRAGUE_M1, P, v); }
export function pragueMetroM1Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(PRAGUE_M1, P, v); }

export const PRAGUE_M1_DESIGN = seriesDesign("proc-vehicle-prague-metro-m1", "Prague Metro M1", PRAGUE_M1, P, pragueMetroM1, pragueMetroM1Lod, "prague-metro-m1", "uic");
