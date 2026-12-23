// The shape and paint of the CSD M 296.1 / CD 853 / 854 (dmuM296.ts), read from photographs
// (assets/csd-m296/SOURCES.md). Eight cameras (854 027 from both ends, 854 032, 853 025 twice from
// above, M 296.1001 and the two bogies of 854 032) were solved together from the buffers, wheels,
// windows and doors, about 1 px median error; model metres, y over the rail:
//   sides 2.883 m apart, skin 0.945..3.07; roof crown 4.12, the engine room's hump 4.22
//   the ends flat over +-0.44 m and rounded like a quarter ellipse to the sides, upright
//   panes y 2.18..2.96: the engine end's middle one +-0.535, both ends' side ones from 0.64 round to the side
//   lamps y 1.58, 0.76 and 1.02 off the middle (854 032: 0.86 and 1.125)
//   roof intakes x -10.25..-7.22 and 8.91..10.14, y 3.10..3.56 on the slope

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { NoseQuery, Pt } from "./cabNose.ts";

export type M296Variant = "m296" | "cd853" | "cd854" | "cd854Blue";

/** |x| of the ends' faces, and how far behind them the faces and the roof's domes meet the car. */
export const TIP = 12.02, FACE_JOIN = 0.98, DOME_JOIN = 1.72;
export const SIDE_END = TIP - FACE_JOIN, ROOF_END = TIP - DOME_JOIN;
export const HW = 1.4415;
/** Heights: the corners' skirt, the sides' foot, the front's edge over the buffer beam, the gutter, the crown. */
export const SKIRT = 0.84, FOOT = 0.945, BEAM = 1.165, GUTTER = 3.07, CROWN = 4.12;
/** The ends' corner radius across the car and its depth along it. */
export const CORNER_R = 1.0, CORNER_D = 0.97;
/** The roof's half width by height. */
export const ROOF_HALF: Pt[] = [[GUTTER, 1.462], [3.1, 1.46], [3.2, 1.445], [3.35, 1.4], [3.56, 1.265], [3.72, 1.075], [3.86, 0.83], [3.98, 0.56], [4.07, 0.29], [CROWN, 0.02]];
/** The intakes in the roof's slopes [x0, x1]: the engine room's three bays, the louvre at the other end. */
export const INTAKE: [number, number] = [-10.25, -7.22];
export const LOUVRE: [number, number] = [8.91, 10.14];
export const INTAKE_Y: [number, number] = [3.1, 3.56];

/** The panes' heights and rounding. */
export const PANE_Y: [number, number] = [2.18, 2.96];

/** The distance along the skin from the middle, for a point on the face or its corner. */
export function along(q: NoseQuery): number {
  const u = Math.abs(q.u);
  return u <= 1 ? Math.abs(q.lat) : HW - CORNER_R + 0.985 * (u - 1) * (Math.PI / 2);
}
/** The lateral position of a point `s` along the skin (signed). */
export function latOf(s: number): number {
  const a = HW - CORNER_R, t = Math.abs(s);
  return t <= a ? s : Math.sign(s) * (a + CORNER_R * Math.sin(Math.min(Math.PI / 2, (t - a) / 0.985)));
}

const c = (color: string, roughness = 0.45): MaterialSpec => ({ color, roughness });

/** Everything the liveries share. */
export const SHARED_PALETTE: Record<string, MaterialSpec> = {
  frameGrey: { color: "#a9aeb0", metallic: 0.2, roughness: 0.5 },
  sashGrey: { color: "#9ba0a2", metallic: 0.2, roughness: 0.5 },
  glass: { color: "#36424c", metallic: 0.2, roughness: 0.15, glass: true },
  rail: { color: "#b9bec1", metallic: 0.4, roughness: 0.4 },
  chrome: { color: "#c3c6c8", metallic: 0.4, roughness: 0.35 },
  lampWarm: { color: "#d0cebf", roughness: 0.2, lamp: { role: "head" } },
  // the outer lamps shine red through their clear lens (docs/models/lamps.md)
  lampTail: { color: "#cbbcad", roughness: 0.2, lamp: { role: "tail" } },
  intake: c("#1d2023", 0.95),
  unitGrey: c("#83857f", 0.7),
  rollGrey: c("#55595a", 0.75),
  grille: c("#2b2e30", 0.9),
  bellows: c("#26272a", 0.95),
  bufferBlack: c("#3f4245", 0.7),
  steelDark: { color: "#55585b", metallic: 0.2, roughness: 0.6 },
  hose: c("#2b2c2e", 0.9),
  frameDark: c("#4b4a45", 0.8),
  axleBox: c("#5f5d56", 0.7),
  spring: { color: "#6a6861", metallic: 0.2, roughness: 0.6 },
  steel: { color: "#69615b", metallic: 0.2, roughness: 0.55 },
  wheel: c("#443e39", 0.8),
  tread: c("#e2bd2a", 0.6),
  guardYellow: c("#e8c019", 0.55),
  wornSteel: c("#70574c", 0.85),
  cockRed: c("#c62020"),
  cockYellow: c("#e6bf1c"),
};

/** A livery: its paints, the heights they change at, and what differs between the cars that wore it. */
export interface Livery296 {
  palette: Record<string, MaterialSpec>;
  /** The side's bands from the foot to the gutter. */
  bands: Array<[number, number, string]>;
  /** The faces' bands over `base`, and the one end's own stripe (e: +1 the gangway end). */
  base: string;
  face: Array<[number, number, string]>;
  stripe?: { e: number; y0: number; y1: number; mat: string };
  roof: string;
  /** A light band round the domes' foot. */
  domeBand?: string;
  passengerDoor: string;
  cabDoor: string;
  /** The saloon's air duct along the crown (854 032). */
  duct?: boolean;
  /** The 854's rebuilt engine end: the wide lamp box, the air conditioning, the wider lamp housings. */
  rebuilt: boolean;
  housing: string;
  bezel: string;
  apron: string;
  guard: string;
  cowlFace: string;
  /** The number on the ends, `at` the distance along the skin of its left edge from the middle (viewer's right positive). */
  /** (The M 296.1 has it in the middle of the engine end.) */
  number: { at: number; y: number; h: number; mat: string };
  emblem?: { y: number; h: number; mat: string; ends: number[] };
  sideInk: string;
  plate?: { ground: string; ink: string };
}

export const LIVERIES: Record<M296Variant, Livery296> = {
  // CSD's red and cream, as M 296.1001 and M 296.2007 wore it: no line at the gutter, a cream strip under the gangway end's lamps
  m296: {
    palette: { red: c("#9e1d1e"), cream: c("#eadfbb"), roofGrey: c("#8b8f90", 0.65), ribShade: c("#737778", 0.75), seam: c("#3b2320", 0.8) },
    bands: [[FOOT, 1.905, "red"], [1.905, GUTTER, "cream"]],
    base: "red", face: [[1.905, GUTTER, "cream"]], stripe: { e: 1, y0: 1.2, y1: 1.475, mat: "cream" },
    roof: "roofGrey", passengerDoor: "bands", cabDoor: "bands", rebuilt: false,
    housing: "red", bezel: "chrome", apron: "red", guard: "wornSteel", cowlFace: "roofGrey",
    number: { at: -1.42, y: 1.755, h: 0.115, mat: "cream" }, sideInk: "cream", plate: { ground: "red", ink: "cream" },
  },
  // 853 029-7: the red line at the gutter, the yellow stripe across the front, the roof blackened by the exhaust
  cd853: {
    palette: { red: c("#981b1e"), cream: c("#e9dcb4"), doorRed: c("#891a1d"), stripeYellow: c("#e9a81f"), roofGrey: c("#4c4e4f", 0.65), ribShade: c("#3e4041", 0.75), seam: c("#3b2320", 0.8) },
    bands: [[FOOT, 1.905, "red"], [1.905, 2.985, "cream"], [2.985, GUTTER, "red"]],
    base: "red", face: [[1.905, 2.985, "cream"]], stripe: { e: -1, y0: 1.475, y1: 1.755, mat: "stripeYellow" },
    roof: "roofGrey", passengerDoor: "doorRed", cabDoor: "bands", rebuilt: false,
    housing: "band", bezel: "frameGrey", apron: "red", guard: "wornSteel", cowlFace: "roofGrey",
    number: { at: 0.66, y: 1.965, h: 0.095, mat: "red" }, emblem: { y: 1.53, h: 0.17, mat: "letteringDark", ends: [-1] }, sideInk: "cream", plate: { ground: "red", ink: "cream" },
  },
  // 854 032-0: red over and under the cream line, black lamp rims, the yellow rail guards
  cd854: {
    palette: { red: c("#b3202c"), cream: c("#e8dfb4"), doorRed: c("#a81c28"), roofGrey: c("#858881", 0.6), ribShade: c("#6f726c", 0.75), seam: c("#4a1a1c", 0.8) },
    bands: [[FOOT, 1.305, "red"], [1.305, 1.915, "cream"], [1.915, GUTTER, "red"]],
    base: "red", face: [[1.305, 1.915, "cream"]],
    roof: "roofGrey", passengerDoor: "doorRed", cabDoor: "doorRed", rebuilt: true, duct: true,
    housing: "cream", bezel: "bufferBlack", apron: "red", guard: "guardYellow", cowlFace: "roofGrey",
    number: { at: -1.45, y: 1.755, h: 0.115, mat: "letteringDark" }, emblem: { y: 1.37, h: 0.18, mat: "letteringDark", ends: [-1, 1] }, sideInk: "letteringDark", plate: { ground: "red", ink: "cream" },
  },
  // 854 023-9 in CD's current blue: white below the navy line, light blue over it, the white band round the domes
  cd854Blue: {
    palette: { navy: c("#1f3773"), skyBlue: c("#2f86d3"), white: c("#e8eaec"), roofNavy: c("#36425f", 0.5), ribShade: c("#2b354e", 0.75), seam: c("#26345a", 0.8) },
    bands: [[FOOT, 1.74, "white"], [1.74, 1.93, "navy"], [1.93, GUTTER, "skyBlue"]],
    base: "white", face: [[1.74, 1.93, "navy"], [1.93, GUTTER, "skyBlue"]],
    roof: "roofNavy", domeBand: "white", passengerDoor: "navy", cabDoor: "bands", rebuilt: true,
    housing: "white", bezel: "bufferBlack", apron: "navy", guard: "guardYellow", cowlFace: "roofNavy",
    number: { at: -1.42, y: 1.785, h: 0.1, mat: "lettering" }, emblem: { y: 1.27, h: 0.22, mat: "navy", ends: [-1, 1] }, sideInk: "navy",
  },
};

export type P3 = [number, number, number];
/** A flat four-cornered face towards n. */
export function quad(m: MeshBuilder, mat: string, a: P3, b: P3, d: P3, e: P3, n: P3): void {
  m.facets(mat, [a, b, d, a, d, e], n);
}
