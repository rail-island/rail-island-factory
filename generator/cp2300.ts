// CP series 2300 / 2400 (UQE 2300 / 2400; Sorefame - Siemens, 1992 - 1999): the four-car 25 kV
// 50 Hz electric unit of the Lisbon suburban lines - the Sintra line first - on the Iberian broad
// gauge (1,668 mm), drawn on the series kit (shinkansen.ts) with its own cab face (seriesCab.ts). The
// formation is motor car - trailer - trailer - motor car (Bo'Bo' + 2'2' + 2'2' + Bo'Bo'); the stainless
// steel body with its ribbed lower sides and a glass-fibre cab front designed by Jose Santa-Barbara.
// The 2400 series (1997) is the same body; one design covers both.
//
// One design `proc-vehicle-cp-2300`: the motor car with the cab (the default, its pantograph near the
// inner end), the trailer, or the whole unit (2 .. 4 cars); two liveries:
// - `original`: the scheme the units were delivered in (photo-12-178, Benfica, 1998): the red cab front
//   over a dark blue-grey bumper and skirt, the red carried back over the cab sides above the ribs, and
//   on every car a red panel framing each group of windows between the doors, on bare stainless steel.
// - `usgl`: the same scheme as it ran under CP's "Unidade de Suburbanos da Grande Lisboa" (USGL) brand
//   in the 2000s (photo-uqe-2403, photo-train-back-to-lisbon, 2009): the green USGL plate with the CP
//   emblem across the cab front under the windscreen, a more orange red, a dark grey skirt.
//
// Published figures (assets/cp-2300/SOURCES.md): 95.6 m over the couplers for the four cars (split
// here as 24.4 m motor cars and 23.4 m trailers, an estimate), 3,016 mm wide, 3,880 mm high, 3,100 kW
// (eight 393 kW asynchronous motors), 120 km/h, 316 seats, doors 1,300 mm wide, wheels 965 mm (motor)
// and 850 mm (trailer). Photographs: the side layout from photo-portuguese-railways-2309 (about 46 px/m
// along the side near the cab, by the 1.3 m door): the crew door 3.9 - 4.5 m, a window, the doors
// 7.35, 13.2 and 19.1 m behind the tip; the face from photo-uqe-2403 head-on (about 205 px/m across
// the 3.016 m body): the dark windscreen surround 2.42 - 3.66 m, the plate 2.02 - 2.31 m, the lamp
// boxes 1.41 - 1.73 m, the bumper band 1.14 - 1.34 m.
// See docs/models/cp-2300.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { sidePanel, type SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";

/** Lengths over the couplers (95.6 m for the unit; the split between the cars is an estimate). */
export const CP2300_END_LENGTH = 24.4;
export const CP2300_MID_LENGTH = 23.4;
/** Where the face meets the body: the cab roof's roll has reached the crown. */
const JOIN = 0.75;
/** Crown, shoulder, belly, skirt top and body bottom over the rail; half width (3,016 mm). */
const C = 3.85;
const S = 3.42;
const [B, A, Y] = [0.78, 0.92, 1.0];
export const CP2300_W = 1.508;
/** The coupler's head ahead of the face's tip. */
const REACH = 0.3;

/** The side: the ribbed stainless lower body up to RIB_TOP, the window band, the windows' sill and head. */
const RIB_TOP = 1.85;
const PANEL: readonly [number, number] = [1.88, 3.04];
export const CP2300_WINDOWS: readonly [number, number] = [1.98, 2.88];

/** Face heights: the bumper band, the plate, the crease under the windscreen, the windscreen's surround. */
const BUMPER: readonly [number, number] = [1.14, 1.34];
const PLATE: readonly [number, number] = [2.02, 2.31];
const SURROUND: readonly [number, number] = [2.42, 3.66];

/**
 * The face's centre line [y, d behind the tip] (photo-12-178 and photo-2309 side on): the skirt
 * slanting back at its foot, the bumper band the face's front, the red lower face almost upright,
 * the windscreen raked about 12 degrees, the cab roof rolling over to the crown 0.75 m behind the tip.
 */
const PROFILE: Pt[] = [
  [0.45, 0.3], [0.62, 0.14], [0.8, 0.05], [BUMPER[0], 0], [BUMPER[1], 0], [1.36, 0.05], [1.8, 0.07], [2.36, 0.11], [SURROUND[0], 0.13],
  [2.9, 0.23], [3.3, 0.31], [SURROUND[1], 0.4], [3.74, 0.47], [3.8, 0.56], [3.83, 0.64], [C, JOIN],
];
const ROWS = [...new Set([...PROFILE.map(([y]) => y), 1.57, PLATE[0], PLATE[1], 2.48, 3.28])].sort((a, b) => a - b);

const rect = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];

export const CP2300_FACE: SeriesCabFace = {
  dJoin: JOIN, reach: REACH, first: 6.65, roofFrom: C + 1, bulge: 0.05, tolerance: 0.03, cols: [4, 3, 1, 1],
  profile: PROFILE,
  // square in plan with rounded corners, the corners widening into the cab roof's roll
  corner: [[0.45, 0.18], [BUMPER[1], 0.26], [2.4, 0.3], [3.3, 0.34], [3.66, 0.42], [3.78, 0.32], [C, 0.04]],
  rows: ROWS,
  // the dark skirt, the bumper band, the red front from the band up (the livery's colours)
  bands: () => [[0, BUMPER[0], "skirtG"], [BUMPER[0], BUMPER[1], "bumperG"], [BUMPER[1], 9, "red"]],
  wrap: true,
  lodGlass: { hw: 1.12, y: [2.48, 3.28] },
  masks: [
    // the coupler's recess in the skirt
    { lat: [-0.42, 0.42], y: [0.7, 1.12], r: 0.06, mat: "recess" },
    // the dark surround holding the windscreen and the destination display, rounded at its corners
    { lat: [-1.24, 1.24], y: SURROUND, r: 0.14, mat: "cabMask" },
  ],
  panes: [
    // the two windscreen panes either side of the centre pillar
    { lat: [-1.15, -0.05], y: [2.48, 3.28], r: 0.04 },
    { lat: [0.05, 1.15], y: [2.48, 3.28], r: 0.04 },
    // the destination display over them
    { lat: [-0.48, 0.48], y: [3.36, 3.56], r: 0.02, mat: "display" },
  ],
  pods: [
    // the lamp boxes: the head lamp outboard, the red tail lamp and a second head lamp inboard
    ...[1, -1].map((sd) => ({ lat: sd * 0.68, y: 1.57, w: 0.66, h: 0.3, r: 0.1, proud: 0.015, depth: 0.03, mat: "lampPod", lamps: [[sd * 0.2, 0.09, "lampHead"], [0, 0.06, "lampRed"], [-sd * 0.19, 0.07, "lampHead"]] as const })),
  ],
  // the running number low on the right, under the plate
  number: { lat: 0.72, y: 1.84, h: 0.1, mat: "numInk" },
  wipers: [[[-0.62, 2.53], [-0.78, 3.18]], [[0.62, 2.53], [0.46, 3.18]]],
};

/** Body spans of a 1.3 m double sliding door centred at d, its two leaves parting. */
const door = (d: number): Array<readonly [number, number, number]> => [[d - 0.65, d, -1], [d, d + 0.65, 1]];
/** n windows 0.85 m wide at a 1.1 m pitch, centred in [a, e]. */
const group = (a: number, e: number, n = 4): Array<readonly [number, number]> => {
  const m = (a + e) / 2, first = m - ((n - 1) * 1.1) / 2;
  return Array.from({ length: n }, (_, i) => [first + i * 1.1 - 0.425, first + i * 1.1 + 0.425] as const);
};

/** Door centres d behind the tip on the motor car (photo-2309), behind the +X end on the trailer. */
export const CP2300_MOTOR_DOORS = [7.35, 13.2, 19.1];
export const CP2300_TRAILER_DOORS = [5.85, 11.7, 17.55];
const END_BODY = CP2300_END_LENGTH - JOIN - 0.3;
const MID_BODY = CP2300_MID_LENGTH - 0.3;
/** The crew door behind the cab, d behind the tip, and the one window between it and the first door. */
const CREW: readonly [number, number] = [3.9, 4.5];
const CAB_WINDOW: readonly [number, number] = [5.05, 5.9];

const md = CP2300_MOTOR_DOORS.map((d) => d - JOIN);
/** The motor car (d behind the face's join). */
const MOTOR: SeriesLayout = {
  doors: md.flatMap(door),
  windows: [[CAB_WINDOW[0] - JOIN, CAB_WINDOW[1] - JOIN], ...group(md[0]! + 0.8, md[1]! - 0.8), ...group(md[1]! + 0.8, md[2]! - 0.8), ...group(md[2]! + 0.8, END_BODY - 0.25)],
};
const td = CP2300_TRAILER_DOORS;
/** The trailer (d behind its +X end). */
const TRAILER: SeriesLayout = {
  doors: td.flatMap(door),
  windows: [...group(0.25, td[0]! - 0.8), ...group(td[0]! + 0.8, td[1]! - 0.8), ...group(td[1]! + 0.8, td[2]! - 0.8), ...group(td[2]! + 0.8, MID_BODY - 0.25)],
};

/** The red panels framing each window group between the doors (d spans, body d). */
const panel = (a: number, e: number) => ({ mat: "red", pts: [[a, PANEL[0]], [e, PANEL[0]], [e, PANEL[1]], [a, PANEL[1]]] as Pt[] });
const panels = (doors: readonly number[], end: number, start: number) => {
  const out = [];
  let a = start;
  for (const d of doors) { if (d - 0.82 > a + 0.3) out.push(panel(a, d - 0.82)); a = d + 0.82; }
  out.push(panel(a, end));
  return out;
};
const SIDE_FIELDS = {
  // the motor car: the cab's red reaches the first door (the endSweep), the panels behind it
  end: panels(md.slice(1), END_BODY - 0.08, md[0]! + 0.82),
  middle: panels(td, MID_BODY - 0.08, 0.08),
};

/** The side: ribbed stainless steel up to the window band, plain stainless steel over it, the grey roof. */
const RIBS: Array<readonly [number, number, string]> = [];
for (let y = A + 0.05; y < RIB_TOP - 0.12; y += 0.16) RIBS.push([y, y + 0.11, "steel"], [y + 0.11, y + 0.16, "steelD"]);
const SIDE_BANDS: Array<readonly [number, number, string]> = [[0, A + 0.05, "skirtG"], ...RIBS, [RIBS[RIBS.length - 1]![1], 9, "steel"]];

/** The cab's red back over the cab sides above the ribs, to the first door. */
const CAB_RED_END = CP2300_MOTOR_DOORS[0]! - 0.82;
const cabSweeps = (): ShinkansenLivery["endSweeps"] => [
  { mat: "red", front: [[RIB_TOP, -9], [S, -9]], back: [[RIB_TOP, CAB_RED_END], [S, CAB_RED_END]] },
];

const common = {
  steel: c("#b8bdc1", 0.32), steelD: c("#8f959a", 0.4), roofG: c("#8a8f93", 0.6), recess: c("#17191b", 0.8),
  cabMask: c("#2a2f35", 0.3), lampPod: c("#1c1e21", 0.4), display: { color: "#1b1d1f", metallic: 0.2, roughness: 0.15, glass: true },
  lampRed: { color: "#b3261e", metallic: 0, roughness: 0.2, lamp: { role: "tail" as const } },
  ac: c("#9a9fa3", 0.55), white: c("#f2f2ee", 0.4),
};

/** The original scheme (1992; photo-12-178 at Benfica, 1998). */
const ORIGINAL: ShinkansenLivery = {
  title: "Original", number: "2309",
  palette: { ...common, red: c("#c9221f", 0.35), skirtG: c("#2b3340", 0.7), bumperG: c("#323b4a", 0.55), numInk: c("#f2f2ee", 0.4) },
  bands: SIDE_BANDS, doors: [[0, 9, "steel"]], roof: "roofG", skirt: "skirtG",
  endSweeps: cabSweeps(),
  sideFields: SIDE_FIELDS,
  lodSides: [[0, A, "skirtG"], [A, PANEL[0], "steelD"], [PANEL[0], PANEL[1], "red"], [PANEL[1], 9, "steel"]],
};

/** The green USGL plate across the face with the CP emblem (its two loops) in white. */
const PLATE_PTS: Pt[] = [[-1.16, PLATE[0]], [1.16, PLATE[0]], [1.2, PLATE[0] + 0.06], [1.2, PLATE[1] - 0.06], [1.16, PLATE[1]], [-1.16, PLATE[1]], [-1.2, PLATE[1] - 0.06], [-1.2, PLATE[0] + 0.06]];
/** The CP emblem's two loops, white rings on the green (a white square with a green one inside). */
const loop = (l: number): Array<{ mat: string; pts: Pt[] }> => [
  { mat: "white", pts: rect(l - 0.12, l + 0.12, PLATE[0] + 0.05, PLATE[1] - 0.05) },
  { mat: "green", pts: rect(l - 0.09, l + 0.09, PLATE[0] + 0.075, PLATE[1] - 0.075) },
];
/** The plate's lettering ("UNIDADE DE SUBURBANOS / DA GRANDE LISBOA"), drawn as one pale strip. */
const LETTERING: Array<{ mat: string; pts: Pt[] }> = [
  { mat: "plateText", pts: rect(-0.42, 1.02, 2.12, 2.21) },
];

/** The USGL years (2000s; photo-uqe-2403 and photo-train-back-to-lisbon at Sintra). */
const USGL: ShinkansenLivery = {
  title: "USGL", number: "2403",
  palette: { ...common, red: c("#d2392a", 0.4), skirtG: c("#34383d", 0.75), bumperG: c("#3c4146", 0.6), numInk: c("#3a3d40", 0.5), green: c("#2f8a52", 0.4), plateText: c("#e9efe9", 0.45) },
  bands: SIDE_BANDS, doors: [[0, 9, "steel"]], roof: "roofG", skirt: "skirtG",
  endSweeps: cabSweeps(),
  sideFields: SIDE_FIELDS,
  faceFields: [{ mat: "green", pts: PLATE_PTS }, ...loop(-0.95), ...loop(-0.72), ...LETTERING],
  lodSides: [[0, A, "skirtG"], [A, PANEL[0], "steelD"], [PANEL[0], PANEL[1], "red"], [PANEL[1], 9, "steel"]],
};

/** The roof's air conditioning, the crew door, the coupler, the mirrors and the underfloor. */
function cpFittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const blk = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const ac = (d0: number, d1: number) => {
    // a flat air-conditioning box on the roof, its top a little narrower
    blk("ac", d0, d1, C - 0.06, C + 0.2, -0.8, 0.8);
    blk("ac", d0 + 0.12, d1 - 0.12, C + 0.2, C + 0.28, -0.66, 0.66);
    blk("recess", d0 + 0.3, d1 - 0.3, C + 0.28, C + 0.29, -0.4, 0.4);
  };
  if (car.end) {
    m.scope("roof equipment", () => {
      // the air conditioning over the cab (photo-2309) and a second unit near the car's middle
      ac(2.4 - JOIN, 4.6 - JOIN);
      ac(10.6 - JOIN, 12.6 - JOIN);
    });
    m.scope("crew door", () => {
      // the crew door's outline and its window behind the cab
      const [d0, d1, y0, y1, k] = [CREW[0] - JOIN, CREW[1] - JOIN, 1.05, 3.0, 0.018];
      for (const sd of [1, -1]) {
        sidePanel(m, b, X, sd, "rubber", d0, d0 + k, y0, y1, 0.005, 0.02);
        sidePanel(m, b, X, sd, "rubber", d1 - k, d1, y0, y1, 0.005, 0.02);
        sidePanel(m, b, X, sd, "rubber", d0 + k, d1 - k, y1 - k, y1, 0.005, 0.02);
        sidePanel(m, b, X, sd, "rubber", d0 + k, d1 - k, y0, y0 + k, 0.005, 0.02);
        sidePanel(m, b, X, sd, "rubber", d0 + 0.08, d1 - 0.08, 2.0, 2.85, 0.007, 0.03);
        sidePanel(m, b, X, sd, "glass", d0 + 0.11, d1 - 0.11, 2.03, 2.82, 0.012, 0.004);
      }
    });
    m.scope("coupler", () => {
      // the automatic coupler in its recess, its head on the coupling plane REACH ahead of the tip
      const tip = X(-JOIN), k = Math.sign(tip - X(0));
      const out = (mat: string, a: number, e: number, y0: number, y1: number, hw: number) => block(m, mat, Math.min(tip + k * a, tip + k * e), Math.max(tip + k * a, tip + k * e), y0, y1, -hw, hw);
      out("under", -0.25, REACH - 0.12, 0.86, 0.98, 0.09);
      out("under", REACH - 0.12, REACH, 0.78, 1.06, 0.2);
    });
    m.scope("mirrors", () => {
      // the rear-view mirrors' dark housings on the cab sides
      for (const sd of [1, -1]) blk("lampPod", 1.6 - JOIN, 1.72 - JOIN, 2.55, 2.95, sd > 0 ? CP2300_W - 0.02 : -CP2300_W - 0.04, sd > 0 ? CP2300_W + 0.04 : -CP2300_W + 0.02);
    });
  } else {
    m.scope("roof equipment", () => ac(3.2, 5.4));
  }
  m.scope("underfloor", () => {
    // the equipment cases between the bogies: the motor car's transformer and converter, the trailer's auxiliaries
    const [t0, t1] = [car.trucks[0]!, car.trucks[1]!];
    blk("under", t0 + 2.0, t1 - 2.0, B - 0.4, B, -1.15, 1.15);
  });
}

export const CP2300: ShinkansenSeries = {
  endLength: CP2300_END_LENGTH, midLength: CP2300_MID_LENGTH, W: CP2300_W, Y, S, C, lean: 0.985, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CP2300_FACE,
  // the windows in their red panels; the doors' two stainless leaves each with a tall window
  windows: [CP2300_WINDOWS], windowW: 0.85, pitch: 1.1, door: [1.0, 3.0, 1.62, 2.86], doorW: 1.3, doorGlassW: 0.42, doorGlassPair: 0.66,
  layout: { end: MOTOR, middle: TRAILER },
  // Bo'Bo' motor cars (965 mm wheels), the trailers' 2'2' (850 mm): drawn with one wheel of 0.92 m
  bogieCentres: 17.0, wheelR: 0.46, wheelbase: 2.5, endBogies: [4.4 - JOIN, 21.4 - JOIN], midBogies: [3.2, MID_BODY - 3.2],
  // a single-arm pantograph near each motor car's inner end, only the leading one raised
  endPantograph: true, trailingLowered: true, pantographD: 20.4,
  lodRoof: { d: [2.4, 4.6], hw: 0.8, y: [C - 0.06, C + 0.28], mat: "ac" },
  // the red cab sides in the distant model
  lodEndPatches: [{ d: [JOIN, CAB_RED_END], hw: CP2300_W + 0.005, y: [RIB_TOP, S], mat: "red" }],
  fittings: cpFittings,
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
