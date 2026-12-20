// Metropolitano de Lisboa series ML95 (Sorefame / Siemens, 1997 - 1998, cars M-301 to M-414): the
// three-car unit of the Lisbon metro - motor car, trailer, motor car (M-R-M) - fed at 750 V DC from a
// third rail, so no pantograph; two units run coupled as a six-car train, and a unit may run without
// its trailer as a two-car set. Drawn on the series kit (shinkansen.ts) with its own cab face
// (seriesCab.ts). It looks like the ML90 before it (a new traction package and electric door control
// inside): a narrow brushed stainless body ribbed below the windows, light blue doors, one big window
// in each bay between the three double doors a side, and the vermilion glass-fibre cab front with its
// one wide windscreen, the destination display behind its head, the small rectangular lamps at the
// corners and the two black ribbed bumper blocks either side of the coupler.
//
// One design `proc-vehicle-lisbon-metro-ml95`: the motor car with the cab (the default), the trailer,
// or the unit (`cars` 2 .. 3; no gangways between the cars - the ML97 was the first with them).
//
// Published figures (assets/lisbon-metro-ml95/SOURCES.md): 72 km/h, 162 places a motor car and 178 a
// trailer (pt.wikipedia); 48.57 m, 80.4 t and 1,560 kW a unit (an unsourced secondary listing, taken
// as an estimate); the 2.70 m width and the 3.45 m height are the Lisbon cars' (the ML7's published
// table), the car split 16.26 m / 16.05 m and the car weights are estimates. The side layout is
// measured on photo-metro-de-lisboa-estacao-olaias (M-316, a 1-D projective fit along the side over the
// three doors and the car's length), the heights on the same photo by the 1.9 m doors, the face on its
// close crop (about 141 px/m). See docs/models/lisbon-metro-ml95.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type SeriesSidePanel, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { sidePanel, type SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";

/** Lengths over the couplers: 48.57 m a unit, split here as two 16.26 m motor cars and a 16.05 m trailer. */
export const ML95_END_LENGTH = 16.26;
export const ML95_MID_LENGTH = 16.05;
/** Half width (2.70 m). */
export const ML95_W = 1.35;
/** Crown (3.45 m), shoulder, belly, skirt bottom and top over the rail. */
const C = 3.45;
const S = 3.22;
const [B, A, Y] = [0.66, 0.82, 0.95];
/** Where the face meets the body (the cab roof's roll has reached the crown), the coupler's reach ahead of the tip, the kit's coupling gap. */
const JOIN = 0.42;
const REACH = 0.3;
const GAP = 0.25;

/** The side: ribs up to RIB_TOP, the windows' sill and head, the louvres under the roof's edge (Olaias, by the 1.9 m doors). */
const RIB_TOP = 1.76;
export const ML95_WINDOWS: readonly [number, number] = [1.81, 2.82];
const LOUVRES: readonly [number, number] = [2.98, 3.1];
/** The doors: sill (the 1.1 m floor), head, the leaves' windows; their width. */
const DOOR: readonly [number, number, number, number] = [1.1, 3.0, 1.83, 2.79];
const DOOR_W = 1.75;

// ---------------------------------------------------------------------------
// The cab face

/** Face heights: the bumper blocks, the lamps, the windscreen, the destination display behind its head. */
const BUMPER: readonly [number, number] = [0.8, 1.08];
const LAMP = { y: 1.27, lat: 0.96, w: 0.3, h: 0.2 };
const GLASS: readonly [number, number] = [1.62, 3.3];
const DISPLAY: readonly [number, number] = [3.02, 3.25];

/**
 * The face's centre line [y, d behind the tip] (Olaias three-quarter): the red skirt slanting back at its
 * foot, the lower face upright behind the bumper blocks, the windscreen leaning back about 0.15 m from
 * its foot to its head, the red cap rolling over into the roof.
 */
const PROFILE: Pt[] = [
  [B, 0.07], [0.72, 0.03], [BUMPER[0], 0.01], [1.1, 0], [1.5, 0], [GLASS[0], 0.01], [2.5, 0.07], [GLASS[1], 0.15],
  [3.36, 0.21], [3.41, 0.29], [C, JOIN],
];
const ROWS = [...new Set([...PROFILE.map(([y]) => y), BUMPER[1], LAMP.y - LAMP.h / 2 - 0.02, LAMP.y + LAMP.h / 2 + 0.02, DISPLAY[0], DISPLAY[1], 2.0])].sort((a, b) => a - b);

export const ML95_FACE: SeriesCabFace = {
  dJoin: JOIN, reach: REACH, first: 2.95, roofFrom: C + 1, bulge: [[B, 0.04], [1.5, 0.06], [GLASS[1], 0.06], [C, 0]], tolerance: 0.03, cols: [5, 3, 1, 1],
  profile: PROFILE,
  // square in plan with well rounded corners, rounder round the windscreen's head
  corner: [[B, 0.2], [1.5, 0.24], [GLASS[1], 0.3], [3.4, 0.24], [C, 0.06]],
  rows: ROWS,
  // the whole face vermilion, round onto the cab sides
  bands: () => [[0, 9, "red"]],
  wrap: true,
  lodBands: [[0, 9, "red"]],
  lodGlass: { hw: 1.18, y: GLASS },
  masks: [
    // the coupler's dark recess between the bumper blocks
    { lat: [-0.36, 0.36], y: [0.66, 1.02], r: 0.06, mat: "recess" },
  ],
  panes: [
    // the one wide windscreen, its lower corners rounded, wrapping round the face's corners
    { lat: [-1.2, 1.2], y: GLASS, r: 0.18 },
    // the destination display behind the glass's head
    { lat: [-0.52, 0.52], y: DISPLAY, r: 0.02, mat: "display" },
  ],
  // the small rectangular lamp units at the corners under the windscreen: a white head lamp, a red tail lamp
  pods: [1, -1].map((sd) => ({ lat: sd * LAMP.lat, y: LAMP.y, w: LAMP.w, h: LAMP.h, r: 0.025, proud: 0.015, depth: 0.03, mat: "lampFrame", lamps: [[-sd * 0.04, 0.07, "lampHead"], [sd * 0.1, 0.03, "lampRed"]] as const })),
  // the one wiper parked at the windscreen's foot on the driver's side
  wipers: [[[-0.35, 1.7], [-0.95, 2.4]]],
};

// ---------------------------------------------------------------------------
// The sides

/** Body spans of a double sliding door centred at d, its two leaves parting. */
const door = (d: number): Array<readonly [number, number, number]> => [[d - DOOR_W / 2, d, -1], [d, d + DOOR_W / 2, 1]];
/** The pillar between a door and a window. */
const PILLAR = 0.38;

/** Door centres d behind the tip on the motor car (Olaias: 5.1 m apart), behind the +X end on the trailer. */
export const ML95_MOTOR_DOORS = [2.95, 8.05, 13.15];
export const ML95_TRAILER_DOORS = [2.675, 7.775, 12.875];
const END_BODY = ML95_END_LENGTH - JOIN - REACH - GAP;
const MID_BODY = ML95_MID_LENGTH - 2 * GAP;
/** The cab's single-leaf door behind the face, d behind the tip, and its window. */
const CAB_DOOR: readonly [number, number] = [0.68, 1.3];

/** The windows between the doors and at the ends: one big window a bay, a shorter one at each inner end. */
function sides(doors: readonly number[], L: number, front: number | null): SeriesLayout {
  const w: Array<readonly [number, number]> = [];
  if (front !== null) w.push([front, doors[0]! - DOOR_W / 2 - PILLAR]);
  for (let i = 0; i + 1 < doors.length; i++) w.push([doors[i]! + DOOR_W / 2 + PILLAR, doors[i + 1]! - DOOR_W / 2 - PILLAR]);
  w.push([doors[doors.length - 1]! + DOOR_W / 2 + PILLAR, L - 0.3]);
  return { doors: doors.flatMap(door), windows: w };
}
const md = ML95_MOTOR_DOORS.map((d) => d - JOIN);
export const ML95_LAYOUT: { end: SeriesLayout; middle: SeriesLayout } = {
  end: sides(md, END_BODY, null),
  middle: sides(ML95_TRAILER_DOORS, MID_BODY, 0.3),
};

/** The louvres under the roof's edge over every window bay and over the cab door's panel (d behind the car's front, the end car's from its tip). */
const louvres = (spans: ReadonlyArray<readonly [number, number]>, dTip: number): SeriesSidePanel[] =>
  spans.map(([d0, d1]) => ({ d: [d0 + dTip + 0.1, d1 + dTip - 0.1] as const, y: LOUVRES, kind: "louvres" as const, louvres: 3 }));
const SIDE_PANELS = {
  end: [
    // the cab door's outline and the louvres over it
    { d: CAB_DOOR, y: [0.98, DOOR[1]] as const, kind: "seam" as const },
    { d: [CAB_DOOR[0] + 0.05, md[0]! + JOIN - DOOR_W / 2 - 0.1] as const, y: LOUVRES, kind: "louvres" as const, louvres: 3 },
    ...louvres(ML95_LAYOUT.end.windows, JOIN),
  ],
  middle: louvres(ML95_LAYOUT.middle.windows, 0),
};

// ---------------------------------------------------------------------------
// The livery

/** Brushed stainless steel, ribbed from the skirt up to under the windows, plain above; the louvres' dark line. */
const RIBS: Array<readonly [number, number, string]> = [];
for (let y = A + 0.06; y < RIB_TOP - 0.1; y += 0.12) RIBS.push([y, y + 0.08, "steel"], [y + 0.08, y + 0.12, "steelD"]);
const SIDE_BANDS: Array<readonly [number, number, string]> = [[0, A + 0.06, "skirtG"], ...RIBS, [RIBS[RIBS.length - 1]![1], 9, "steel"]];

/** The red-orange cab front (Olaias): its colour round the front corner onto the side, the blue cab door. */
const ML95_LIVERY: ShinkansenLivery = {
  title: "Metro", number: "M-316",
  palette: {
    steel: { color: "#b9bdc0", metallic: 0.55, roughness: 0.36 }, steelD: { color: "#8e9397", metallic: 0.6, roughness: 0.4 },
    red: c("#d9402a", 0.4), blue: c("#3d86c6", 0.4), skirtG: c("#3a3d40", 0.7), roofG: c("#9a9ea2", 0.6),
    recess: c("#17191b", 0.8), black: c("#141517", 0.6), numInk: c("#1f2022", 0.5), white: c("#f2f2ef", 0.4),
    lampFrame: { color: "#b9bec3", metallic: 0.5, roughness: 0.2 }, display: { color: "#d9d4b8", metallic: 0.1, roughness: 0.2, glass: true },
    lampRed: { color: "#b3261e", metallic: 0, roughness: 0.2, lamp: { role: "tail" as const } },
    vent: c("#7f8488", 0.6), logo: c("#d42a26", 0.4), lettering: c("#26282a", 0.5),
  },
  bands: SIDE_BANDS,
  doors: [[0, 9, "blue"]],
  roof: "roofG", skirt: "skirtG",
  endSweeps: [
    // the face's red round the front corner, about 0.12 m onto the side
    { mat: "red", front: [[B, -9], [S, -9]], back: [[B, JOIN + 0.12], [S, JOIN + 0.12]] },
    // the cab's single blue door
    { mat: "blue", front: [[0.98, CAB_DOOR[0]], [DOOR[1], CAB_DOOR[0]]], back: [[0.98, CAB_DOOR[1]], [DOOR[1], CAB_DOOR[1]]], top: DOOR[1] },
  ],
  // the metro's red emblem square under the first bay's window
  sideFields: {
    end: [{ mat: "logo", pts: [[5.1 - JOIN, 1.32], [5.38 - JOIN, 1.32], [5.38 - JOIN, 1.64], [5.1 - JOIN, 1.64]] }],
    middle: [{ mat: "logo", pts: [[4.85, 1.32], [5.13, 1.32], [5.13, 1.64], [4.85, 1.64]] }],
  },
  lodSides: [[0, A, "skirtG"], [A, RIB_TOP, "steelD"], [RIB_TOP, 9, "steel"]],
  lodSideFields: { end: [{ d: [0, JOIN + 0.12], bands: [[0, 9, "red"]] }] },
};

// ---------------------------------------------------------------------------
// Fittings

/** The roof vents, the bumper blocks and coupler, the underfloor cases and the third-rail collector shoes. */
function ml95Fittings(m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const blk = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const L = car.end ? END_BODY : MID_BODY;
  m.scope("roof equipment", () => {
    // two low ventilator covers on the crown
    for (const d of [L * 0.3, L * 0.7]) blk("vent", d - 0.6, d + 0.6, C - 0.04, C + 0.06, -0.4, 0.4);
  });
  m.scope("underfloor", () => {
    // the traction and auxiliary cases between the bogies
    const [t0, t1] = [Math.min(car.trucks[0]!, car.trucks[1]!), Math.max(car.trucks[0]!, car.trucks[1]!)];
    blk("under", t0 + 1.6, t1 - 1.6, B - 0.22, Y - 0.02, -1.0, 1.0);
  });
  m.scope("collector shoes", () => {
    // a shoe on its beam on both sides of every bogie
    for (const t of car.trucks) for (const sd of [1, -1]) {
      const z = (a: number, e: number): [number, number] => (sd > 0 ? [a, e] : [-e, -a]);
      blk("under", t - 0.1, t + 0.1, 0.3, 0.4, ...z(0.8, 1.05));
      blk("black", t - 0.18, t + 0.18, 0.2, 0.3, ...z(0.95, 1.18));
    }
  });
  if (!car.end) return;
  const tip = X(-JOIN), k = Math.sign(tip - X(0));
  const ahead = (mat: string, a: number, e: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(tip + k * a, tip + k * e), Math.max(tip + k * a, tip + k * e), y0, y1, z0, z1);
  m.scope("bumper", () => {
    // the two black ribbed blocks either side of the coupler, standing off the face
    for (const sd of [1, -1]) {
      const z = (a: number, e: number): [number, number] => (sd > 0 ? [a, e] : [-e, -a]);
      ahead("black", -0.08, 0.06, BUMPER[0], BUMPER[1], ...z(0.42, 1.1));
      for (let i = 1; i < 4; i++) {
        const y = BUMPER[0] + ((BUMPER[1] - BUMPER[0]) * i) / 4;
        ahead("steelD", 0.06, 0.075, y - 0.012, y + 0.012, ...z(0.46, 1.06));
      }
    }
  });
  m.scope("coupler", () => {
    // the automatic coupler, its head on the coupling plane REACH ahead of the tip
    ahead("under", -0.25, REACH - 0.1, 0.82, 0.94, -0.08, 0.08);
    ahead("black", REACH - 0.1, REACH, 0.74, 1.02, -0.18, 0.18);
  });
  m.scope("cab door", () => {
    // the cab door's tall window with its rounded rubber frame
    for (const sd of [1, -1]) {
      sidePanel(m, _b, X, sd, "rubber", CAB_DOOR[0] - JOIN + 0.14, CAB_DOOR[1] - JOIN - 0.14, 1.92, 2.94, 0.007, 0.02);
      sidePanel(m, _b, X, sd, "glass", CAB_DOOR[0] - JOIN + 0.17, CAB_DOOR[1] - JOIN - 0.17, 1.95, 2.91, 0.012, 0.004);
    }
  });
}

// ---------------------------------------------------------------------------
// The series

/** The bogies: 10.9 m apart, centred on each body (Olaias: the leading one under the first door). */
const CENTRES = 10.9;
const endMid = END_BODY / 2;

export const ML95: ShinkansenSeries = {
  endLength: ML95_END_LENGTH, midLength: ML95_MID_LENGTH, W: ML95_W, Y, S, C, lean: 0.99, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: ML95_FACE,
  // one big window a bay in its black rubber, the doors' two blue leaves each with a tall round-ended window
  windows: [ML95_WINDOWS], windowW: 2.3, pitch: 5.1, windowCornerR: 0.1,
  door: DOOR, doorW: DOOR_W, doorGlassW: 0.34, doorGlassR: 0.15,
  layout: ML95_LAYOUT,
  sidePanels: SIDE_PANELS,
  // the car's number on the pillar between the first door and the first bay's window
  numberAt: [3.5 - JOIN - endMid, 1.86, 0.09],
  bogieCentres: CENTRES, wheelR: 0.42, wheelbase: 2.1,
  endBogies: [endMid - CENTRES / 2, endMid + CENTRES / 2], midBogies: [MID_BODY / 2 - CENTRES / 2, MID_BODY / 2 + CENTRES / 2],
  // fed from the third rail: no pantograph
  metro: true,
  couplerY: 0.88,
  // no gangways between the cars (the ML97 was the first with them): only the semi-permanent drawbar and its hoses in each gap
  jointShroudProfile: [[-0.22, 0.74], [0.22, 0.74], [0.22, 1.02], [-0.22, 1.02]],
  fittings: ml95Fittings,
  // the three-car unit, or a two-car set without its trailer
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
