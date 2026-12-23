// The CD 163: the Czech Railways class 163 (Skoda 71E) 3 kV DC Bo'Bo' electric
// locomotive, in the classic green livery with the yellow band, numbered 163 244-7.
// Reconstructed from photographs and elevation drawings (assets/cd-163/) and the
// dimensions painted on the locomotive itself: 16.80 m over the buffers, 8.30 m
// between the bogie pivots, 3.20 m bogie wheelbase, 1.25 m wheels; 4.64 m high
// with the pantographs down; the displayed rear collector is raised to 5.74 m. See docs/models/vehicles.md.
//
// Metres, +X forward (the "front" cab; the locomotive is symmetric end for end
// but for its markings), +Y up, +Z right, the wheels standing on y = 0 (the top
// of the rail), centred on x = 0 and z = 0. Standard gauge. Rigid: one node.
//
// The body is lofted in plan: horizontal octagons (the cab ends' corners are
// chamfered) stacked in colour bands, the front raked back above and below its nose, down to the
// painted skirt; the roof slopes in from the gutter and ramps down over each cab. Windows, lamps and plates are slabs laid on those
// faces, sunk a centimetre into them and standing a centimetre or more proud;
// the lettering and the CD emblem are one-sided decals a few millimetres off
// the plate or the band (docs/models/skyscrapers.md, "Flicker").

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CatalogFields } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { CD_EMBLEM, triangulate } from "./cdLogo.ts";
import { fitLod, LOD_GLASS, lodBands, lodBogie, lodRoofBox, lodSideBox, type LodBand, type LodPart, type LodShell } from "./lodKit.ts";
import { liftable } from "./liftable.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { wordmarkAt, type Wordmark } from "./letters.ts";

/** The catalog fields of a rail vehicle, in place of the road vehicles'. */
export const RAIL_CATALOG: CatalogFields = {
  category: "Rail vehicles",
  group: "loco",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

/** An electric locomotive's catalog fields. */
export const ELECTRIC_LOCO_CATALOG: CatalogFields = { ...RAIL_CATALOG, traction: "electric" };

/** A diesel locomotive's catalog fields. */
export const DIESEL_LOCO_CATALOG: CatalogFields = { ...RAIL_CATALOG, traction: "diesel" };

export const CD163_PALETTE: Record<string, MaterialSpec> = {
  green: { color: "#245b42", metallic: 0.1, roughness: 0.5 },
  yellow: { color: "#c6a84c", metallic: 0.1, roughness: 0.5 },
  roof: { color: "#727773", roughness: 0.7 },
  underframe: { color: "#2a2c2f", roughness: 0.8 },
  bogie: { color: "#3c3e42", roughness: 0.75 },
  spring: { color: "#5a5d62", metallic: 0.2, roughness: 0.6 },
  steel: { color: "#8c9198", metallic: 0.3, roughness: 0.45 },
  wheel: { color: "#46484b", metallic: 0.2, roughness: 0.6 },
  rubber: { color: "#1c1c1e", roughness: 0.95 },
  glass: { color: "#24303c", metallic: 0.2, roughness: 0.15, glass: true },
  lampHead: { color: "#f3f5f6", roughness: 0.2, lamp: { role: "head" } },
  lampRed: { color: "#c8202c", roughness: 0.3, lamp: { role: "tail" } },
  plate: { color: "#b3222c", roughness: 0.5 },
  white: { color: "#eeeeee", roughness: 0.5 },
  logo: { color: "#18181a", roughness: 0.6 },
  louvre: { color: "#35383c", roughness: 0.8 },
  slat: { color: "#686c71", roughness: 0.6 },
  insulator: { color: "#8a4a26", roughness: 0.4 },
  pantograph: { color: "#4b4f55", metallic: 0.2, roughness: 0.6 },
  carbon: { color: "#2f3033", roughness: 0.7 },
  roofSeam: { color: "#5a5e5b", roughness: 0.8 },
  hoseYellow: { color: "#d8b02a", roughness: 0.6 },
  hatch: { color: "#8d9198", roughness: 0.6 },
  copper: { color: "#b0733f", metallic: 0.4, roughness: 0.4 },
};

/**
 * A running number in the 1988 CSD/CD scheme, `ABC DEF-G`: the class, the serial
 * and the check digit over the six digits (docs/models/vehicles.md, "Running numbers").
 */
export function runningNumber(cls: string, serial: string): string {
  const digits = [...(cls + serial)].map(Number);
  if (digits.length !== 6 || digits.some((d) => !Number.isInteger(d))) throw new Error(`bad running number ${cls} ${serial}`);
  let sum = 0;
  digits.forEach((d, i) => {
    const p = d * ((digits.length - i) % 2 === 1 ? 2 : 1);
    sum += Math.floor(p / 10) + (p % 10);
  });
  return `${cls} ${serial}-${(10 - (sum % 10)) % 10}`;
}

/** A colour band of a livery: from y0 to y1, its material, and optionally its ribs' material. */
export type Band = readonly [y0: number, y1: number, mat: string, rib?: string];

/** The material of `bands` at height y (bands are half-open, [y0, y1)). */
export function bandAt(bands: readonly Band[], y: number): Band {
  const b = bands.find(([y0, y1]) => y >= y0 && y < y1) ?? (y < bands[0]![0] ? bands[0] : bands[bands.length - 1]);
  return b!;
}

/**
 * The bands of `bands` clipped to y0..y1, each with its material, low first: the
 * pieces a part spanning several colours is drawn in.
 */
export function bandPieces(bands: readonly Band[], y0: number, y1: number): Array<[number, number, string]> {
  const out: Array<[number, number, string]> = [];
  for (const [a, b, mat] of bands) {
    const lo = Math.max(a, y0);
    const hi = Math.min(b, y1);
    if (hi > lo + 1e-9) out.push([lo, hi, mat]);
  }
  return out;
}

/** The sorted, distinct heights of `breaks` and the band boundaries strictly inside y0..y1, with y0 and y1. */
export function splitHeights(bands: readonly Band[], y0: number, y1: number, breaks: readonly number[]): number[] {
  const hs = [y0, y1, ...breaks, ...bands.flatMap(([a, b]) => [a, b])].filter((h) => h >= y0 && h <= y1);
  return [...new Set(hs.map((h) => Math.round(h * 1e6) / 1e6))].sort((a, b) => a - b);
}

/**
 * A livery of the CD 163 body (and of the CD 263 that shares it): the paint, the
 * number, which emblems it carries. The default, `CD163_GREEN`, is the model as
 * first built; the others are vlakosimdb liveries (cd163Liveries.ts).
 */
export interface Cd163Livery {
  /** The running number on the plates, front and side. */
  number: string;
  /** Palette entries added to (or replacing) CD163_PALETTE. */
  palette?: Record<string, MaterialSpec>;
  /** The body's colour bands from Y_BOTTOM to Y_EAVE, low first: shell, ribs and machine room. */
  bands: readonly Band[];
  /** Bands painted over the cab sections and the ends, when they differ from the machine room's (to Y_SIDE_EAVE). */
  cabBands?: readonly Band[];
  /** The windscreens' frame. */
  frame: string;
  /** Whether the sides and the ends carry the CD emblem. */
  sideEmblem: boolean;
  frontEmblem: boolean;
  /** The side emblem's lower edge, where a livery moves it (1.80 m by default). */
  emblemY?: number;
  /** The operator's lettered wordmark (letters.ts), on the sides and the ends. */
  wordmark?: Wordmark;
  /**
   * Cab paint in zones (the CD 263 / 371 blue; needs `cabBands`): `rear` from the
   * cab seam to |x| = `rearTo`, over the door, and `end` over the ends and their
   * chamfers; `cabBands` paints the cab sides between.
   */
  cabZones?: CabZones;
  /** The front emblem's material, where it differs from the side's ("logo"). */
  frontLogo?: string;
  /** The running numbers' material, on the plates front and side ("white"). */
  numberInk?: string;
  /** The roof slope's panels: pressed ribs (the 163s as delivered, default) or two rounded covers either side of the cooler. */
  roofPanels?: "ribs" | "covers";
  /** The intake louvres' material behind their slats, where a livery paints them ("louvre"). */
  intake?: string;
  /** Where the sides carry the number: on a plate in the machine room (default), or lettered small on the lower band. */
  sideNumber?: "plate" | "lowerBand";
}

/** A livery's cab paint in zones along the cab section (Cd163Livery.cabZones). */
export interface CabZones {
  rearTo: number;
  rear: readonly Band[];
  end: readonly Band[];
}

/** The machine room's side equipment: the 163's portholes and shutters, or the 263's grille banks and windows. */
export type Cd163Layout = "163" | "263" | "371";

/** The CD 163 as first modelled: green, the yellow band, 163 244-7. */
export const CD163_GREEN: Cd163Livery = {
  number: "163 244-7",
  bands: [[1.03, 1.70, "green"], [1.70, 2.30, "yellow"], [2.30, 3.70, "green"]],
  frame: "yellow",
  sideEmblem: true,
  frontEmblem: true,
};

/** What one build draws: the livery and the side layout. */
export interface Style {
  livery: Cd163Livery;
  layout: Cd163Layout;
}

// --- dimensions -------------------------------------------------------------------

export const HALF = 7.9; // the projecting nose at the yellow band's upper edge; buffers reach 8.40
const RAKE = 0.20; // upper setback, from the vlakosimdb side profile
const LOWER_RAKE = 0.10; // lower setback to the apron above the buffer beam
export const CH = 0.11; // the cab ends' corner chamfer, in plan
export const HW = 1.47; // half the body's width (2.94 m)

export const Y_BOTTOM = 0.85; // the painted skirt's lower edge (photo-162-114-regiojet-side.jpg)
export const Y_FLOOR = 1.28; // the underside behind the skirt, over the wheels
export const Y_NOSE = 2.30; // both slopes meet here, at the top of the yellow band
export const Y_APRON = 1.20; // the lower slope meets the upright skirt, under the ledge
export const Y_EAVE = 3.70; // the top of the cab face
export const Y_GUTTER = 3.48; // the side wall's top: the roof slopes in from here
export const Y_ROOF = 4.02;
export const ROOF_HW = 0.98; // half the flat of the roof
// The roof over each cab is a long ramp, not a brow: from the top of the cab face to the roof 1.8 m
// back (photo-162-114-regiojet-side.jpg, both ends; the native BMP's 0.42 m roll-over is superseded).
export const X_RAMP = 5.92;
const FACE_HW = 1.34; // half the cab face's width at its top: the corners lean in above the gutter
const FACE_CH = 0.09;
// The cooler over the middle of the machine room, measured on the same photograph.
export const COOLER_X0 = -1.97;
export const COOLER_X1 = 1.90;
export const Y_COOLER = 4.20;
/** The cooler's grille plane: from its foot at the gutter to its top edge, just proud of the roof slope. */
export const COOLER_FOOT: readonly [z: number, y: number] = [1.52, 3.46];
export const COOLER_TOP: readonly [z: number, y: number] = [1.04, 4.16];
/** The cooler's four grille bays. */
export const COOLER_BAYS = [[-1.85, -1.05], [-0.99, -0.19], [0.08, 0.88], [0.94, 1.75]] as const;
/** The cab's side windows and the door window. */
export const Y_WINDOW0 = 2.59;
export const Y_WINDOW1 = 3.29;

export const WHEEL_R = 0.625; // 1250 mm wheels
const WHEEL_N = 24;
/** The axle height: a wheel is a 24-gon with a flat side, not a vertex, on the rail. */
export const AXLE_Y = WHEEL_R * Math.cos(Math.PI / WHEEL_N);
export const BOGIE_X = 4.15; // 8.30 m between the pivots
export const HALF_BASE = 1.6; // 3.20 m bogie wheelbase
export const PANTO_X = 4.15; // the pantographs stand over the bogies
export const PANTO_Y = Y_ROOF + 0.22; // the pantographs' base frames, on their insulators

// --- helpers ----------------------------------------------------------------------

/** `ring` wound the way loft() walls outward: clockwise in (x, z), as ngon() returns. */
function outward(ring: Ring): Ring {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i]!;
    const [x1, z1] = ring[(i + 1) % ring.length]!;
    a += x0 * z1 - x1 * z0;
  }
  return a > 0 ? [...ring].reverse() : ring;
}

/** The body's plan at one height: ends at +-xEnd, sides at +-hw, corners chamfered by c. */
function plan(xEnd: number, hw: number, c: number): Ring {
  return outward([
    [xEnd, -hw + c], [xEnd, hw - c], [xEnd - c, hw], [-xEnd + c, hw],
    [-xEnd, hw - c], [-xEnd, -hw + c], [-xEnd + c, -hw], [xEnd - c, -hw],
  ]);
}

/** Both cab ends project at the band, with upper and lower setbacks. */
export function frontX(y: number): number {
  if (y <= Y_APRON) return HALF - LOWER_RAKE;
  if (y <= Y_NOSE) return HALF - LOWER_RAKE * (Y_NOSE - y) / (Y_NOSE - Y_APRON);
  return HALF - RAKE * (y - Y_NOSE) / (Y_EAVE - Y_NOSE);
}

/** The roof's height on the centre line at |x|: flat, then the ramp down to the cab face. */
export function rampY(x: number): number {
  const eave = frontX(Y_EAVE);
  return x <= X_RAMP ? Y_ROOF : Y_ROOF + ((Y_EAVE - Y_ROOF) * (x - X_RAMP)) / (eave - X_RAMP);
}

/** The x range a..b (both >= 0) at the end `e` (+1 front, -1 rear), low end first. */
export function ex(e: number, a: number, b: number): [number, number] {
  return e > 0 ? [a, b] : [-b, -a];
}

/** Fixed buffer-beam coordinates, independent of the sloping cab skin. */
export function face(e: number, d0: number, d1: number): [number, number] {
  return ex(e, HALF + d0, HALF + d1);
}

/** A rectangle u0..u1 x v0..v1 with its corners rounded by r (two segments each). */
export function rrect(u0: number, u1: number, v0: number, v1: number, r: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const corners: Array<[number, number, number]> = [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180], [u1 - r, v0 + r, 270]];
  for (const [cu, cv, a0] of corners) {
    for (const da of [0, 45, 90]) {
      const a = ((a0 + da) * Math.PI) / 180;
      out.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]);
    }
  }
  return out;
}

/** A thin bar from (u0, v0) to (u1, v1), w wide: four corners. */
export function bar(u0: number, v0: number, u1: number, v1: number, w: number): Array<[number, number]> {
  const l = Math.hypot(u1 - u0, v1 - v0);
  const [pu, pv] = [(-(v1 - v0) / l) * (w / 2), ((u1 - u0) / l) * (w / 2)];
  return [[u0 + pu, v0 + pv], [u1 + pu, v1 + pv], [u1 - pu, v1 - pv], [u0 - pu, v0 - pv]];
}

/**
 * A surface of the body to lay panels and decals on: `at(u, v, d)` is the point
 * at (u, v) on it, d out along its normal; `n` is that normal.
 */
export interface Surface {
  at: (u: number, v: number, d: number) => Vec3;
  n: Vec3;
}

/** The side wall on the side `s`: u is x, v is y. */
export function sideWall(s: number): Surface {
  return { at: (u, v, d) => [u, v, s * (HW + d)], n: [0, 0, s] };
}

/** A planar cab face, with dx/dy = slope; u is z and v is height. */
function cabFace(e: number, slope: number): Surface {
  const nx = 1 / Math.hypot(1, slope);
  const ny = -slope * nx;
  return {
    at: (u, v, d) => [e * (HALF + slope * (v - Y_NOSE) + nx * d), v + ny * d, u],
    n: [e * nx, ny, 0],
  };
}

/** The lower cab face slopes inward toward the apron. */
export function endFace(e: number): Surface {
  return cabFace(e, LOWER_RAKE / (Y_NOSE - Y_APRON));
}

/** The upper cab face slopes inward toward the eave. */
export function windscreenFace(e: number): Surface {
  return cabFace(e, -RAKE / (Y_EAVE - Y_NOSE));
}

/** Buffer heads remain upright, attached to the chassis rather than the cab. */
export function bufferFace(e: number): Surface {
  return { at: (u, v, d) => [e * (HALF + d), v, u], n: [e, 0, 0] };
}

/** A convex panel `ring` (u, v) on `f`, from d0 (sunk into it) to d1 (proud of it). */
export function panel(m: MeshBuilder, mat: string, f: Surface, ring: Array<[number, number]>, d0: number, d1: number): void {
  const t = d1 - d0;
  m.slab(mat, ring.map(([u, v]) => f.at(u, v, d1)), [-f.n[0] * t, -f.n[1] * t, -f.n[2] * t]);
}

/** A convex outline as triangles for decal(). */
export const fan = (ring: ReadonlyArray<[number, number]>): Array<[number, number]> => ring.slice(1, -1).flatMap((q, i) => [ring[0]!, q, ring[i + 2]!]);

/** Triangles (u, v), three points each, as a one-sided decal on `f`, d off it. */
export function decal(m: MeshBuilder, mat: string, f: Surface, tris: Array<[number, number]>, d: number): void {
  m.facets(mat, tris.map(([u, v]) => f.at(u, v, d)), f.n);
}

/**
 * A pressed ridge on `f` over u0..u1 x v0..v1, `d` proud: a rib or a louvre blade as its visible
 * faces only -- two flanks and, with `flat` (the crest's share of the width), a crest. `up` runs it along v.
 */
export function ridge(m: MeshBuilder, mat: string, f: Surface, u0: number, u1: number, v0: number, v1: number, d: number, flat = 0, up = false): void {
  const [a, b, p, q] = up ? [v0, v1, u0, u1] : [u0, u1, v0, v1];
  const P = (t: number, w: number, h: number): Vec3 => (up ? f.at(w, t, h) : f.at(t, w, h));
  const c = ((q - p) * (1 - flat)) / 2;
  const steps: Array<[number, number]> = flat > 0 ? [[p, 0], [p + c, d], [q - c, d], [q, 0]] : [[p, 0], [p + c, d], [q, 0]];
  const tris: Vec3[] = [];
  for (let i = 1; i < steps.length; i++) {
    const [w0, h0] = steps[i - 1]!;
    const [w1, h1] = steps[i]!;
    const k = [P(a, w0, h0), P(b, w0, h0), P(b, w1, h1), P(a, w1, h1)] as const;
    tris.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }
  m.facets(mat, tris, f.n);
}

// The photographed green/yellow locomotives carry the older, upright badge.
// Undo the modern SVG's italic shear and narrow the monogram to the photo's
// approximately 1.27:1 proportions. This is a reconstruction, not a new SVG.
const UPRIGHT_EMBLEM = CD_EMBLEM.map((poly) => poly.map(([u, v]) => [(u - 0.2126 * v) * 0.85, v] as const));
const EMBLEM_LEFT = Math.min(...UPRIGHT_EMBLEM.flat().map(([u]) => u));
const EMBLEM_ASPECT = Math.max(...UPRIGHT_EMBLEM.flat().map(([u]) => u)) - EMBLEM_LEFT;
const EMBLEM_TRIANGLES = UPRIGHT_EMBLEM.map((poly) => triangulate(poly));

/**
 * The CD emblem, `h` high, its lower left corner at (u0, v0) of a surface whose
 * u runs to the reader's right: triangles for decal().
 */
export function emblem(u0: number, v0: number, h: number, flipU: boolean): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  UPRIGHT_EMBLEM.forEach((poly, k) => {
    for (const i of EMBLEM_TRIANGLES[k]!) {
      const [rawU, v] = poly[i]!;
      const u = rawU - EMBLEM_LEFT;
      out.push([flipU ? u0 - u * h : u0 + u * h, v0 + v * h]);
    }
  });
  return out;
}

/** The emblem's width at height h. */
export const emblemWidth = (h: number): number => EMBLEM_ASPECT * h;

// Condensed painted numerals: connected strokes, curved bowls and diagonal
// legs. Seven-segment digits read as a digital display on the real cast plates.
const DIGITS: Record<string, Array<Array<[number, number]>>> = {
  "0": [[[0.25, 0.06], [0.12, 0.18], [0.12, 0.82], [0.25, 0.94], [0.75, 0.94], [0.88, 0.82], [0.88, 0.18], [0.75, 0.06], [0.25, 0.06]]],
  "1": [[[0.15, 0.77], [0.55, 0.94], [0.55, 0.06]], [[0.18, 0.06], [0.86, 0.06]]],
  "2": [[[0.12, 0.78], [0.12, 0.84], [0.27, 0.94], [0.72, 0.94], [0.88, 0.82], [0.88, 0.65], [0.12, 0.17], [0.12, 0.06], [0.88, 0.06]]],
  "3": [[[0.12, 0.86], [0.27, 0.94], [0.72, 0.94], [0.88, 0.82], [0.88, 0.63], [0.66, 0.51], [0.32, 0.51]], [[0.66, 0.51], [0.88, 0.39], [0.88, 0.18], [0.72, 0.06], [0.27, 0.06], [0.12, 0.16]]],
  "4": [[[0.68, 0.94], [0.12, 0.36], [0.92, 0.36]], [[0.72, 0.94], [0.72, 0.06]]],
  "5": [[[0.88, 0.94], [0.12, 0.94], [0.12, 0.53], [0.72, 0.53], [0.88, 0.41], [0.88, 0.18], [0.72, 0.06], [0.27, 0.06], [0.12, 0.16]]],
  "6": [[[0.85, 0.86], [0.7, 0.94], [0.3, 0.94], [0.12, 0.77], [0.12, 0.18], [0.27, 0.06], [0.72, 0.06], [0.88, 0.18], [0.88, 0.43], [0.72, 0.55], [0.27, 0.55], [0.12, 0.43]]],
  "7": [[[0.12, 0.94], [0.88, 0.94], [0.35, 0.06]]],
  "8": [[[0.27, 0.51], [0.12, 0.64], [0.12, 0.82], [0.27, 0.94], [0.72, 0.94], [0.88, 0.82], [0.88, 0.64], [0.72, 0.51], [0.27, 0.51], [0.12, 0.38], [0.12, 0.18], [0.27, 0.06], [0.72, 0.06], [0.88, 0.18], [0.88, 0.38], [0.72, 0.51]]],
  "9": [[[0.88, 0.57], [0.72, 0.45], [0.27, 0.45], [0.12, 0.57], [0.12, 0.82], [0.27, 0.94], [0.72, 0.94], [0.88, 0.82], [0.88, 0.23], [0.7, 0.06], [0.3, 0.06], [0.15, 0.14]]],
  "-": [[[0.22, 0.5], [0.78, 0.5]]],
};

/** Thin connected numeral strokes on a surface, optionally read toward -u. */
export function lettering(text: string, u0: number, v0: number, h: number, w: number, gap: number, flipU: boolean): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  [...text].forEach((ch, i) => {
    const cu = i * (w + gap);
    for (const line of DIGITS[ch] ?? []) {
      for (let j = 1; j < line.length; j++) {
        const [a, b] = line[j - 1]!;
        const [c, d] = line[j]!;
        const q = bar(cu + a * w, b * h, cu + c * w, d * h, h * 0.09);
        for (const k of [0, 1, 2, 0, 2, 3]) {
          const [u, v] = q[k]!;
          out.push([flipU ? u0 - u : u0 + u, v0 + v]);
        }
      }
    }
  });
  return out;
}

/** The width of `text` in lettering(). */
export const letteringWidth = (text: string, w: number, gap: number): number => text.length * w + (text.length - 1) * gap;

/** A tube from (x0, y0, z0) to (x1, y1, z1), running mainly along x, its section upright. */
export function tubeX(m: MeshBuilder, mat: string, r: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n = 8): void {
  m.sweep(mat, "x", ngon(n, r, 0, z0, y0), x0, ngon(n, r, 0, z1, y1), x1);
}

/**
 * A pantograph's push rod from the drive at `base` to the lower arm at `target(lift)`
 * (x, y at z = 0), as the drive's cylinder and its piston rod: two rods of fixed
 * length that overlap more or less as the arm lifts, so each moves rigidly
 * (MeshCore.liftable). Their lengths come from the longest and shortest reach over
 * every lift, so the pair spans the gap whatever the pose.
 */
export function pushRod(m: MeshBuilder, mat: string, r: number, base: [number, number], target: (lift: number) => [number, number], lift: number): void {
  const reach = (l: number): number => {
    const [x, y] = target(l);
    return Math.hypot(x - base[0], y - base[1]);
  };
  const reaches = Array.from({ length: 17 }, (_, i) => reach(i / 16));
  const longest = Math.max(...reaches);
  const shortest = Math.min(...reaches);
  const piece = Math.min(longest / 2 + 0.06, shortest * 0.95);
  const [tx, ty] = target(lift);
  const d = Math.hypot(tx - base[0], ty - base[1]);
  const ux = (tx - base[0]) / d;
  const uy = (ty - base[1]) / d;
  // square sections, the piston's end open inside the cylinder: as few triangles as the one tube it replaced
  m.rod(mat, [base[0], base[1], 0], [base[0] + ux * piece, base[1] + uy * piece, 0], r * 1.4, 4);
  m.rod(mat, [tx - ux * piece, ty - uy * piece, 0], [tx, ty, 0], r, 4, false);
}

/**
 * A vertical coil spring about (x, z): one n-gon tube whose radius swells and
 * narrows `turns` times between y0 and y1, capped only on top (it stands on a seat).
 */
export function coil(m: MeshBuilder, mat: string, x: number, z: number, y0: number, y1: number, r: number, turns: number, n = 8): void {
  const steps = 2 * turns + 1;
  const ring = (i: number) => ngon(n, i % 2 === 0 ? r * 0.78 : r, Math.PI / n, x, z);
  for (let i = 0; i < steps; i++) {
    m.loft(mat, ring(i), y0 + ((y1 - y0) * i) / steps, ring(i + 1), y0 + ((y1 - y0) * (i + 1)) / steps, i === steps - 1);
  }
}

/** A post insulator standing on y0: a core with `sheds` discs and a steel cap. */
function insulator(m: MeshBuilder, x: number, z: number, y0: number, y1: number, sheds: number): void {
  m.prism("insulator", ngon(6, 0.04, 0, x, z), y0, y1 - 0.03);
  const span = y1 - y0 - 0.1;
  for (let i = 0; i < sheds; i++) {
    const y = y0 + 0.04 + (span * i) / Math.max(1, sheds - 1);
    m.prism("insulator", ngon(8, 0.075, Math.PI / 8, x, z), y, y + 0.018);
  }
  m.prism("steel", ngon(6, 0.05, Math.PI / 6, x, z), y1 - 0.035, y1);
}

// --- the body ---------------------------------------------------------------------

/** The portholes' centres along the right side. */
export const PORTHOLES = [-4.95, -3.45, 3.35, 4.85] as const;

/** The CD 163's machine room: portholes on the right (+z), continuous intake shutters on the left. */
function portholesAndShutters(m: MeshBuilder, st: Style): void {
  // the louvres are dark behind grey slats, or painted with the body (RegioJet)
  const intake = st.livery.intake ?? "louvre";
  const frame = bandAt(st.livery.bands, 3)[2];
  const slat = st.livery.intake ? frame : "slat";
  m.scope("portholes", () => {
    for (const x of PORTHOLES) {
      // the rubber surround standing on the wall, the pane just proud of its face
      const rim = ngon(18, 0.375, 0, x, 2.85);
      m.sweep("rubber", "z", rim, HW - 0.01, rim, HW + 0.026, false);
      const wall = sideWall(1);
      const disc = (r: number) => fan(ngon(18, r, 0, x, 2.85));
      decal(m, "rubber", wall, disc(0.375), 0.026);
      decal(m, "glass", wall, disc(0.35), 0.031);
    }
  });

  // The opposite machine-room side has continuous intake shutters, not portholes.
  m.scope("machine room intake", () => {
    const wall = sideWall(-1);
    // the band ends 0.17 m short of the cab seams (the photographs; the native BMP's -5.8 .. 5.7 is superseded)
    panel(m, frame, wall, [[-5.38, 2.40], [5.38, 2.40], [5.38, 3.22], [-5.38, 3.22]], -0.018, 0.022);
    panel(m, intake, wall, [[-5.34, 2.44], [5.34, 2.44], [5.34, 3.18], [-5.34, 3.18]], 0.008, 0.029);
    for (let i = 0; i < 82; i++) {
      const x = -5.26 + i * 0.1295;
      ridge(m, slat, wall, x - 0.01, x + 0.05, 2.45, 3.17, 0.045, 0.25, true);
    }
  });
}

/** The machine room's access hatch in the lower side, a shallow framed door (x -0.90 .. 0.77 m). */
function sideHatch(m: MeshBuilder, bands: readonly Band[]): void {
  m.scope("side hatches", () => {
    for (const s of [-1, 1]) {
      const wall = sideWall(s);
      const [x0, x1] = SIDE_HATCH;
      panel(m, "underframe", wall, rrect(x0, x1, 1.215, 1.665, 0.04), -0.01, 0.022);
      panel(m, bandAt(bands, 1.4)[2], wall, rrect(x0 + 0.012, x1 - 0.012, 1.227, 1.653, 0.035), -0.005, 0.03);
      for (const x of [-0.55, -0.065, 0.42]) block(m, "steel", x - 0.03, x + 0.03, 1.42, 1.47, ...side(s, HW + 0.02, HW + 0.036));
    }
  });
}

/** The access hatch's ends along the side. */
export const SIDE_HATCH = [-0.90, 0.77] as const;

/** A grille bank row: a grey housing, a dark louvre and three slats, on the right side wall. */
function grillePanel(m: MeshBuilder, x0: number, x1: number, y0: number, y1: number): void {
  const wall = sideWall(1);
  panel(m, "roof", wall, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], -0.018, 0.022);
  panel(m, "louvre", wall, [[x0 + 0.05, y0 + 0.05], [x1 - 0.05, y0 + 0.05], [x1 - 0.05, y1 - 0.05], [x0 + 0.05, y1 - 0.05]], 0.008, 0.029);
  for (let i = 0; i < 3; i++) {
    const y = y0 + 0.09 + i * 0.1;
    panel(m, "slat", wall, [[x0 + 0.07, y], [x1 - 0.07, y], [x1 - 0.07, y + 0.035], [x0 + 0.07, y + 0.035]], 0.016, 0.043);
  }
}

/** A machine-room window on the left side wall: a rubber surround and the glass. */
function sideWindow(m: MeshBuilder, x0: number, x1: number, y0: number, y1: number, r: number): void {
  const wall = sideWall(-1);
  panel(m, "rubber", wall, rrect(x0 - 0.03, x1 + 0.03, y0 - 0.03, y1 + 0.03, r + 0.02), -0.014, 0.026); // its back clear of the ribs' (HW - 0.01)
  panel(m, "glass", wall, rrect(x0, x1, y0, y1, r), -0.005, 0.034);
}

/**
 * The CD 263 family's machine room (vlakosimdb cd_263 z_dec and z_inc, 0.1 m a
 * pixel): on the right two banks of grilles, three rows of two panels each, at
 * x = -5.6..-2.5 and 2.4..5.5; on the left windows instead of the 163's
 * shutters: two square ones and two divided ones ("263"), or four equal ones
 * (cd_371.005, "371").
 */
function grillesAndWindows(m: MeshBuilder, layout: Cd163Layout): void {
  m.scope("grille banks", () => {
    for (const [a, b] of [[-5.6, -2.5], [2.4, 5.5]] as const) {
      const mid = (a + b) / 2;
      for (const [y0, y1] of [[1.9, 2.3], [2.4, 2.8], [2.9, 3.3]] as const) {
        grillePanel(m, a, mid - 0.02, y0, y1);
        grillePanel(m, mid + 0.02, b, y0, y1);
      }
    }
  });
  m.scope("machine room windows", () => {
    if (layout === "371") {
      for (const x of [-4.7, -1.8, 1.7, 4.6]) sideWindow(m, x - 0.4, x + 0.4, 2.5, 3.1, 0.08);
    } else {
      for (const [a, b] of [[-4.5, -3.5], [3.4, 4.4]] as const) sideWindow(m, a, b, 2.5, 3.2, 0.03);
      for (const [a, b] of [[-1.8, -0.8], [0.7, 1.7]] as const) {
        sideWindow(m, a, b, 2.5, 2.8, 0.02);
        sideWindow(m, a, b, 2.9, 3.1, 0.02);
      }
    }
  });
}

/**
 * The cab section's seam, 2.2 m behind the nose (photo-162-114-regiojet-side.jpg, both ends; the
 * native BMP's 1.7 m cab is superseded): where the machine room's ribs end and the cab paint of a
 * livery with `cabBands` begins.
 */
export const CAB_X = 5.52;
/** The cab door, 1.0 to 1.65 m behind the nose, and the raked side window ahead of it (its lower front corner further forward). */
export const DOOR_X0 = 6.25;
export const DOOR_X1 = 6.93;
export const WINDOW_X0 = 7.235;
export const WINDOW_X1 = 7.655;
export const WINDOW_RAKE = 0.10;

/** The cab side window's outline (|x|, y), grown by g: upright at the back, raked with the face in front, its corners cut. */
export function sideWindowOutline(g: number): Array<[number, number]> {
  const [x0, x1, y0, y1, c] = [WINDOW_X0 - g, WINDOW_X1 + g, Y_WINDOW0 + 0.01 - g, Y_WINDOW1 - 0.01 + g, 0.05];
  return [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1 - WINDOW_RAKE, y1 - c], [x1 - WINDOW_RAKE - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];
}

/** The side ribs' lower edges along the machine room, and on the cab panel ahead of the door. */
export const RIB_YS: readonly number[] = Array.from({ length: 17 }, (_, k) => 1.24 + k * 0.133).filter((y) => y < Y_GUTTER - 0.08);
export const CAB_RIB_YS: readonly number[] = Array.from({ length: 9 }, (_, k) => 1.36 + k * 0.128);
export const RIB_H = 0.04;

/**
 * A livery's cab paint (`cabBands`): a one-sided skin 3 mm off the shell over
 * the cab section of both sides, the chamfers and the end at `e`, split where the
 * profile kinks and where the colours change. It stops 10 mm under the
 * gutter so the two never share a face. With `zones` the sides' rear panel (to
 * `rearTo`) and the end with its chamfers take their own bands.
 */
function cabPaint(m: MeshBuilder, e: number, bands: readonly Band[], zones?: CabZones): void {
  const top = Y_GUTTER - 0.01;
  const line = (y: number): Vec3[] => {
    const fx = frontX(y);
    const pts: Array<[number, number]> = zones
      ? [[CAB_X, -HW], [zones.rearTo, -HW], [fx - CH, -HW], [fx, -HW + CH], [fx, HW - CH], [fx - CH, HW], [zones.rearTo, HW], [CAB_X, HW]]
      : [[CAB_X, -HW], [fx - CH, -HW], [fx, -HW + CH], [fx, HW - CH], [fx - CH, HW], [CAB_X, HW]];
    return pts.map(([x, z]): Vec3 => [e * x, y, z]);
  };
  // with zones, the strips along the line: rear, side, chamfer, end, chamfer, side, rear
  const zoneBands = zones ? [zones.rear, bands, zones.end, zones.end, zones.end, bands, zones.rear] : [];
  const hs = splitHeights(zones ? [...bands, ...zones.rear, ...zones.end] : bands, Y_BOTTOM, top, [Y_APRON, Y_NOSE]);
  for (let i = 1; i < hs.length; i++) {
    const [y0, y1] = [hs[i - 1]!, hs[i]!];
    const [lo, hi] = [line(y0), line(y1)];
    for (let k = 0; k + 1 < lo.length; k++) {
      const mat = bandAt(zones ? zoneBands[k]! : bands, (y0 + y1) / 2)[2];
      const quad = [lo[k]!, lo[k + 1]!, hi[k + 1]!, hi[k]!];
      // the outward normal: perpendicular to the strip, away from the body's axis
      const [a, b, d] = [quad[0]!, quad[1]!, quad[3]!];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      let n: Vec3 = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      const l = Math.hypot(...n);
      n = [n[0] / l, n[1] / l, n[2] / l];
      // away from a point on the axis well inside the cab
      const [cx, cz] = [(a[0] + b[0]) / 2 - e * (HALF - 1.5), (a[2] + b[2]) / 2];
      if (n[0] * cx + n[2] * cz < 0) n = [-n[0], -n[1], -n[2]];
      const q = quad.map((p): Vec3 => [p[0] + n[0] * 0.003, p[1] + n[1] * 0.003, p[2] + n[2] * 0.003]);
      m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
    }
  }
}


/** The body's walls from the skirt to the gutter, the cab faces' tops, and the dark underside behind the skirt. */
export function shell(m: MeshBuilder, st: Style): void {
  const { bands } = st.livery;
  m.scope("shell", () => {
    const at = (y: number) => plan(frontX(y), HW, CH);
    // Split at the apron, colour boundaries and nose: every band follows the
    // same profile, without flattening the lower face into a vertical wall.
    const hs = splitHeights(bands, Y_BOTTOM, Y_GUTTER, [Y_APRON, Y_NOSE]);
    for (let i = 1; i < hs.length; i++) {
      const [y0, y1] = [hs[i - 1]!, hs[i]!];
      m.loft(bandAt(bands, (y0 + y1) / 2)[2], at(y0), y0, at(y1), y1, false);
    }
    underside(m);
    for (const e of [-1, 1]) m.scope(e > 0 ? "front brow" : "rear brow", () => faceTop(m, e, st));
  });
}

/** The skirt's lip and inner face, and the underside over the wheels. */
export function underside(m: MeshBuilder): void {
  // the skirt is a plate: its lower lip, its dark inner face and the underside over the wheels
  const inner = plan(frontX(Y_BOTTOM) - 0.05, HW - 0.05, CH);
  const outer = plan(frontX(Y_BOTTOM), HW, CH);
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const P = (r: Ring, k: number, y: number): Vec3 => [r[k]![0], y, r[k]![1]];
    const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets("underframe", [a, b, c, a, c, d], n);
    quad(P(outer, i, Y_BOTTOM), P(outer, j, Y_BOTTOM), P(inner, j, Y_BOTTOM), P(inner, i, Y_BOTTOM), [0, -1, 0]);
    const mid: Vec3 = [-(inner[i]![0] + inner[j]![0]), 0, -(inner[i]![1] + inner[j]![1])];
    // a side's middle lies at x = 0, an end's at z = 0: toward the axis either way
    quad(P(inner, i, Y_BOTTOM), P(inner, j, Y_BOTTOM), P(inner, j, Y_FLOOR), P(inner, i, Y_FLOOR), mid);
  }
  m.cap("underframe", inner, Y_FLOOR, false);
}

/** The corners of the cab face's top edge at the end e, on the side s: on the face, and behind its chamfer. */
function faceCorners(e: number, s: number): [Vec3, Vec3] {
  const x = frontX(Y_EAVE);
  return [[e * x, Y_EAVE, s * (FACE_HW - FACE_CH)], [e * (x - FACE_CH), rampY(x - FACE_CH), s * FACE_HW]];
}

/** The cab face above the gutter: its corners lean in to the roof, in the cab's top colour. */
export function faceTop(m: MeshBuilder, e: number, st: Style): void {
  const mat = bandAt(st.livery.cabZones?.end ?? st.livery.cabBands ?? st.livery.bands, Y_GUTTER)[2];
  const x = frontX(Y_GUTTER);
  const low = (s: number): [Vec3, Vec3] => [[e * x, Y_GUTTER, s * (HW - CH)], [e * (x - CH), Y_GUTTER, s * HW]];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets(mat, [a, b, c, a, c, d], n);
  quad(low(-1)[0], low(1)[0], faceCorners(e, 1)[0], faceCorners(e, -1)[0], [e, 0.1, 0]);
  for (const s of [-1, 1]) quad(low(s)[0], low(s)[1], faceCorners(e, s)[1], faceCorners(e, s)[0], [e, 0.3, s]);
}

/** The roof's slope on the side s: u is x, v runs from the gutter (0) to the flat of the roof (1). */
export function roofSlope(s: number): Surface {
  return slope(s, [HW, Y_GUTTER], [ROOF_HW, Y_ROOF]);
}

/** The cooler's leaning grille face on the side s, u along x, v from its foot (0) to its top edge (1). */
export function coolerFace(s: number): Surface {
  return slope(s, COOLER_FOOT, COOLER_TOP);
}

function slope(s: number, [z0, y0]: readonly [number, number], [z1, y1]: readonly [number, number]): Surface {
  const l = Math.hypot(z1 - z0, y1 - y0);
  const n: Vec3 = [0, (z0 - z1) / l, (s * (y1 - y0)) / l];
  return { at: (u, v, d) => [u, y0 + (y1 - y0) * v + n[1] * d, s * (z0 + (z1 - z0) * v) + n[2] * d], n };
}

/** The roof's skin: the flat, its side slopes from the gutter, and the ramps over the cabs. */
export function roofShell(m: MeshBuilder): void {
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets("roof", [a, b, c, a, c, d], n);
  quad([-X_RAMP, Y_ROOF, -ROOF_HW], [X_RAMP, Y_ROOF, -ROOF_HW], [X_RAMP, Y_ROOF, ROOF_HW], [-X_RAMP, Y_ROOF, ROOF_HW], [0, 1, 0]);
  const x = frontX(Y_GUTTER) - CH;
  for (const s of [-1, 1]) {
    quad([-X_RAMP, Y_GUTTER, s * HW], [X_RAMP, Y_GUTTER, s * HW], [X_RAMP, Y_ROOF, s * ROOF_HW], [-X_RAMP, Y_ROOF, s * ROOF_HW], [0, 1, s]);
    for (const e of [-1, 1]) quad([e * X_RAMP, Y_GUTTER, s * HW], [e * x, Y_GUTTER, s * HW], faceCorners(e, s)[1], [e * X_RAMP, Y_ROOF, s * ROOF_HW], [0, 1, s]);
  }
  for (const e of [-1, 1]) {
    const pts: Vec3[] = [[e * X_RAMP, Y_ROOF, -ROOF_HW], faceCorners(e, -1)[1], faceCorners(e, -1)[0], faceCorners(e, 1)[0], faceCorners(e, 1)[1], [e * X_RAMP, Y_ROOF, ROOF_HW]];
    m.facets("roof", [0, 1, 2, 3].flatMap((i) => [pts[0]!, pts[i + 1]!, pts[i + 2]!]), [0, 1, 0]);
  }
}

/** The rounded covers of the later roofs (x, over the slope 0.12 .. 0.56). */
export const ROOF_COVERS = [[-5.35, -4.38], [-3.86, -2.90], [2.81, 3.76], [4.29, 5.26]] as const;

function body(m: MeshBuilder, st: Style): void {
  const { bands } = st.livery;
  shell(m, st);
  m.scope("roof", () => {
    roofShell(m);
    m.scope("gutters", () => {
      for (const s of [-1, 1]) block(m, "roof", -7.5, 7.5, Y_GUTTER - 0.03, Y_GUTTER + 0.004, ...side(s, HW - 0.01, HW + 0.02));
    });
    m.scope("hatch seams", () => {
      for (const x of [-5.4, -3.0, 3.0, 5.4]) block(m, "underframe", x - 0.015, x + 0.015, Y_ROOF - 0.01, Y_ROOF + 0.012, -ROOF_HW + 0.12, ROOF_HW - 0.12);
    });
    m.scope("roof panels", () => {
      for (const s of [-1, 1]) {
        const f = roofSlope(s);
        // (u, v) on the slope, v in fractions of its 0.73 m
        if (st.livery.roofPanels === "covers") for (const [a, b] of ROOF_COVERS) {
          decal(m, "roofSeam", f, fan(rrect(a, b, 0.14, 0.58, 0.07)), 0.006);
          decal(m, "hatch", f, fan(rrect(a + 0.02, b - 0.02, 0.165, 0.555, 0.06)), 0.012);
        }
        else for (const [a, b] of [[-5.5, -2.15], [2.1, 5.5]] as const) for (const v of [0.24, 0.42, 0.6]) {
          ridge(m, "roofSeam", f, a, b, v, v + 0.022, 0.01);
        }
      }
    });
  });

  // the side walls are ribbed: horizontal pressings at 133 mm pitch, in the colour of the band they
  // sit in, along the machine room and on the cab panel ahead of the door
  m.scope("ribs", () => {
    const rib = (b: Band) => b[3] ?? b[2];
    for (const s of [-1, 1]) {
      const wall = sideWall(s);
      const row = (mat: string, x0: number, x1: number, y: number) => ridge(m, mat, wall, x0, x1, y, y + RIB_H, 0.017, 0.4);
      for (const y of RIB_YS) {
        const mat = rib(bandAt(bands, y));
        // the intake covers the middle rows of its side, the hatch cuts the lowest ones
        if (st.layout === "163" && s < 0 && y > 2.36 && y < 3.22) continue;
        if (st.layout === "163" && y < 1.68) {
          row(mat, -(CAB_X - 0.02), SIDE_HATCH[0] - 0.05, y);
          row(mat, SIDE_HATCH[1] + 0.05, CAB_X - 0.02, y);
        } else row(mat, -(CAB_X - 0.02), CAB_X - 0.02, y);
      }
      for (const y of CAB_RIB_YS) {
        const end = Math.min(frontX(y), frontX(y + RIB_H)) - CH - 0.03;
        for (const e of [-1, 1]) row(rib(bandAt(st.livery.cabBands ?? bands, y)), ...ex(e, DOOR_X1 + 0.12, end), y);
      }
    }
  });

  if (st.layout === "163") {
    portholesAndShutters(m, st);
    sideHatch(m, bands);
  } else grillesAndWindows(m, st.layout);
  cabPaints(m, st);

  m.scope("cooler box", () => {
    // raised over the middle of the roof: its grilles lean in from the gutter (both side photographs)
    const [fz, fy] = COOLER_FOOT;
    const [tz, ty] = COOLER_TOP;
    const sec: Ring = [[-fz, 3.38], [fz, 3.38], [fz, fy], [tz, ty], [tz - 0.07, Y_COOLER], [-tz + 0.07, Y_COOLER], [-tz, ty], [-fz, fy]];
    m.sweep("roof", "x", sec, COOLER_X0, sec, COOLER_X1);
    for (const s of [-1, 1]) {
      const wall = coolerFace(s);
      for (const [x0, x1] of COOLER_BAYS) {
        panel(m, "louvre", wall, [[x0, 0.12], [x1, 0.12], [x1, 0.94], [x0, 0.94]], -0.01, 0.008);
        for (let i = 0; i < 6; i++) {
          const v = 0.17 + i * 0.13;
          ridge(m, "slat", wall, x0 + 0.01, x1 - 0.01, v, v + 0.05, 0.032);
        }
      }
    }
  });

  sideMarkings(m, st);
}

/** A livery's cab paint over both ends, where it has one. */
export function cabPaints(m: MeshBuilder, st: Style): void {
  if (!st.livery.cabBands) return;
  m.scope("cab paint", () => {
    for (const e of [-1, 1]) cabPaint(m, e, st.livery.cabBands!, st.livery.cabZones);
  });
}

/** The number plates, emblems and lettering on both sides. */
export function sideMarkings(m: MeshBuilder, st: Style): void {
  m.scope("side markings", () => {
    const number = st.livery.number;
    for (const s of [-1, 1]) {
      const wall = sideWall(s);
      // read from outside: the reader's right is +x on the right side, -x on the left
      const flip = s < 0;
      if (st.livery.sideNumber === "lowerBand") m.scope("number", () => {
        // lettered in white on the lower band under the middle of the machine room (the 371's)
        const w = letteringWidth(number, 0.045, 0.014);
        decal(m, "white", wall, lettering(number, flip ? w / 2 : -w / 2, 1.0, 0.10, 0.045, 0.014, flip), 0.024);
      });
      else m.scope("number plate", () => {
        panel(m, "plate", wall, [[-0.55, 1.935], [0.45, 1.935], [0.45, 2.165], [-0.55, 2.165]], 0.005, 0.026);
        const w = letteringWidth(number, 0.072, 0.024);
        decal(m, st.livery.numberInk ?? "white", wall, lettering(number, -0.05 + (flip ? w / 2 : -w / 2), 1.97, 0.16, 0.072, 0.024, flip), 0.03);
      });
      if (st.livery.sideEmblem) m.scope("emblem", () => {
        const h = 0.40;
        // the 263's emblem stands beside the plate, between the grille banks
        const xc = st.layout !== "163" ? -1.85 : s > 0 ? -3.90 : -4.10;
        const u0 = flip ? xc + emblemWidth(h) / 2 : xc - emblemWidth(h) / 2;
        decal(m, "logo", wall, emblem(u0, st.livery.emblemY ?? 1.80, h, flip), 0.02);
      });
      const wm = st.livery.wordmark;
      if (wm?.side) m.scope("wordmark", () => {
        const { h, v, u } = wm.side!;
        // centred at the reader's u, or after the emblem to the reader's right (a 0.12 m gap)
        const xc = st.layout !== "163" ? -1.85 : s > 0 ? -3.90 : -4.10;
        const runs = u !== undefined
          ? wordmarkAt(wm.runs, s > 0 ? u : -u, v, h, flip, wm.style, "centre")
          : wordmarkAt(wm.runs, xc + (s > 0 ? 1 : -1) * (emblemWidth(0.40) / 2 + 0.12), v, h, flip, wm.style);
        for (const r of runs) decal(m, r.mat, wall, r.tris, 0.02);
      });
    }
  });
}

// --- the cabs ---------------------------------------------------------------------

export function cab(m: MeshBuilder, e: number, st: Style): void {
  const { livery } = st;
  const front = endFace(e);
  const screen = windscreenFace(e);

  m.scope("windscreen", () => {
    for (const s of [-1, 1]) {
      const [f0, f1] = side(s, 0.025, 1.35);
      const [g0, g1] = side(s, 0.070, 1.32);
      const [z0, z1] = side(s, 0.095, 1.295);
      panel(m, livery.frame, screen, rrect(f0, f1, SCREEN_Y0 - 0.075, SCREEN_Y1 + 0.075, 0.09), -0.01, 0.015);
      panel(m, "rubber", screen, rrect(g0, g1, SCREEN_Y0 - 0.03, SCREEN_Y1 + 0.03, 0.065), 0.006, 0.023);
      panel(m, "glass", screen, rrect(z0, z1, SCREEN_Y0, SCREEN_Y1, 0.050), 0.012, 0.03);
      // Bottom-mounted wipers, both leaning toward the middle: arm and separate blade.
      panel(m, "rubber", screen, bar(s * 0.78, 2.63, s * 0.50, 3.06, 0.018), 0.035, 0.046);
      panel(m, "rubber", screen, bar(s * 0.62, 2.86, s * 0.34, 3.32, 0.026), 0.035, 0.049);
      // the grab rail under each screen's outer half
      panel(m, "steel", screen, bar(s * 0.88, 2.645, s * 1.30, 2.645, 0.024), 0.02, 0.05);
    }
    // and the upright one on the pillar between them
    panel(m, "steel", screen, bar(0, 2.74, 0, 3.42, 0.022), 0.03, 0.05);
  });

  m.scope("lamps", () => {
    // the twin headlight in the green between the band and the windscreen
    panel(m, "rubber", screen, rrect(-0.30, 0.30, 2.40, 2.60, 0.050), -0.01, 0.05);
    for (const s of [-1, 1]) {
      panel(m, "lampHead", screen, ngon(12, 0.085, 0, s * 0.11, 2.50), 0.048, 0.070);
    }
    // a white and a red lamp low on each side, at the number plate's height
    for (const s of [-1, 1]) {
      for (const [z, mat] of [[s * 0.85, "lampHead"], [s * 1.21, "lampRed"]] as const) {
        // Both marker colours use the same housing and lens. Leave a green
        // margin below the band, and only a small gap above the buffer heads.
        const rim = ngon(12, 0.15, 0, z, 1.50);
        const lens = ngon(12, 0.100, 0, z, 1.50);
        panel(m, "rubber", front, rim, -0.01, 0.025);
        panel(m, mat, front, lens, 0.0, 0.037);
      }
    }
  });

  m.scope("front handrails", () => {
    // one tall rail a face, at the reader's left over the band (photo-163-048, photo-163-244-front)
    const z = e * 1.43;
    panel(m, "steel", front, bar(z, 1.38, z, 2.24, 0.026), 0.05, 0.075);
    for (const y of [1.393, 2.227]) panel(m, "steel", front, bar(z - e * 0.013, y, z - e * 0.10, y, 0.026), -0.01, 0.075);
  });

  frontMarkings(m, e, st);
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => cabSide(m, e, s, st));

  m.scope("roof box", () => {
    // the hood on the cab roof's ramp, two grilles in its end face, its foot sunk into the ramp
    const [a, b] = CAB_HOOD;
    const top = Y_CAB_HOOD;
    block(m, "roof", ...ex(e, a, b), rampY(b) - 0.03, top, -0.62, 0.62);
    const endX = e * b;
    const out = (d0: number, d1: number): [number, number] => (e > 0 ? [endX + d0, endX + d1] : [endX - d1, endX - d0]);
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.04, 0.56);
      block(m, "louvre", ...out(-0.01, 0.012), rampY(b) + 0.04, top - 0.04, z0, z1);
      for (let i = 0; i < 4; i++) {
        const y = rampY(b) + 0.075 + i * 0.075;
        block(m, "slat", ...out(0.005, 0.03), y, y + 0.02, z0 + 0.02, z1 - 0.02);
      }
    }
  });
  m.scope("horns", () => {
    // a pair on the roof behind the hood, on the locomotive's left (seen from this cab)
    for (const d of [0.40, 0.58]) {
      const z = -e * d;
      const y = Y_ROOF + 0.14;
      block(m, "underframe", ...ex(e, 5.72, 5.8), Y_ROOF - 0.01, y, z - 0.03, z + 0.03);
      const [a, b] = ex(e, 5.62, 5.9);
      const narrow = ngon(8, 0.025, 0, z, y);
      const bell = ngon(8, 0.075, 0, z, y);
      m.sweep("underframe", "x", e > 0 ? narrow : bell, a, e > 0 ? bell : narrow, b);
    }
  });

  const skirt = bandAt(livery.cabZones?.end ?? livery.cabBands ?? livery.bands, 1.0)[2];
  m.scope("ledge", () => {
    // the step along the whole face under the lamps, over the buffers
    block(m, bandAt(livery.cabZones?.end ?? livery.cabBands ?? livery.bands, 1.3)[2], ...ex(e, frontX(1.3) - 0.02, 8.08), 1.295, 1.32, -1.36, 1.36);
    for (const z of [-1.0, 0, 1.0]) block(m, skirt, ...ex(e, frontX(1.2) - 0.02, 7.98), 1.24, 1.30, z - 0.012, z + 0.012);
  });
  m.scope("buffer beam", () => {
    m.scope("buffers", () => {
      for (const z of [-0.875, 0.875]) {
        const housing = ngon(10, 0.12, Math.PI / 10, z, 1.00);
        const plunger = ngon(8, 0.085, Math.PI / 8, z, 1.00);
        const [h0, h1] = face(e, -0.12, 0.32);
        const [p0, p1] = face(e, 0.31, 0.44);
        m.sweep("underframe", "x", housing, h0, housing, h1);
        m.sweep("steel", "x", plunger, p0, plunger, p1);
        panel(m, "underframe", bufferFace(e), rrect(z - 0.35, z + 0.35, 0.80, 1.20, 0.065), 0.43, 0.5);
      }
    });
    m.scope("coupling", () => {
      // the draw hook out of its dark opening in the skirt, and the screw coupling hanging from it
      const beam: Surface = { at: (u, v, d) => [e * (frontX(1) + d), v, u], n: [e, 0, 0] };
      panel(m, "underframe", beam, ngon(10, 0.17, 0, 0, 1.01), -0.02, 0.012);
      block(m, "bogie", ...face(e, -0.1, 0.24), 0.97, 1.05, -0.035, 0.035);
      block(m, "bogie", ...face(e, 0.22, 0.32), 0.95, 1.12, -0.035, 0.035);
      for (const s of [-1, 1]) m.rod("bogie", [e * 8.10, 0.98, s * 0.06], [e * 8.0, 0.58, s * 0.05], 0.018, 5);
      m.rod("bogie", [e * 8.0, 0.58, -0.1], [e * 8.0, 0.58, 0.1], 0.03, 5);
    });
    m.scope("hoses", () => {
      // brake hoses with their red and yellow cocks, hanging in loops either side of the hook
      for (const s of [-1, 1]) for (const [z, mat] of [[0.30, "lampRed"], [0.44, "hoseYellow"]] as const) {
        block(m, mat, ...ex(e, 7.78, 7.9), 0.98, 1.05, s * z - 0.025, s * z + 0.025);
        hose(m, [[e * 7.88, 1.0, s * z], [e * 7.98, 0.72, s * (z + 0.02)], [e * 7.94, 0.5, s * (z - 0.04)], [e * 7.86, 0.52, s * (z - 0.14)]], 0.024, 5);
      }
      // the jumper cable's loop at the corner on the locomotive's left
      const z = -e * 1.34;
      block(m, "rubber", ...ex(e, 7.78, 7.88), 0.92, 1.14, z - 0.05, z + 0.05);
      hose(m, [[e * 7.87, 0.95, z], [e * 7.93, 0.55, z], [e * 7.96, 0.36, z + e * 0.12], [e * 7.96, 0.40, z + e * 0.28], [e * 7.94, 0.70, z + e * 0.36]], 0.026, 5);
    });
  });

  m.scope("track clearers", () => {
    // broad plates hung from the skirt behind the buffers (photo-163-048, photo-162-039-cd-blue)
    const q: Ring = [[e * 7.86, 0.10], [e * 7.89, 0.10], [e * 7.83, 0.56], [e * 7.80, 0.56]];
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.36, 1.40);
      m.sweep("yellow", "z", q, z0, q, z1);
      for (const z of [0.6, 1.2]) block(m, "underframe", ...ex(e, 7.70, 7.81), 0.40, 0.92, s * z - 0.04, s * z + 0.04);
    }
    // the shunter's step on top of the one at the reader's left
    block(m, "yellow", ...ex(e, 7.80, 8.04), 0.56, 0.58, ...side(e, 0.86, 1.46));
  });

  m.scope("air reservoir", () => {
    // across the frame behind the skirt, its domed ends showing below it (photo-162-114-regiojet-side.jpg)
    const [x, y] = RESERVOIR;
    const tank = ngon(12, 0.25, 0, e * x, y);
    const dome = ngon(12, 0.14, 0, e * x, y);
    m.sweep("bogie", "z", tank, -1.22, tank, 1.22, false);
    for (const s of [-1, 1]) m.sweep("bogie", "z", s > 0 ? tank : dome, s > 0 ? 1.22 : -1.32, s > 0 ? dome : tank, s > 0 ? 1.32 : -1.22);
    for (const z of [-0.9, 0.9]) block(m, "underframe", e * x - 0.03, e * x + 0.03, y + 0.2, Y_FLOOR + 0.01, z - 0.03, z + 0.03);
  });
}

/** The windscreens' glass, from its foot to its head (photo-163-048-three-quarter.jpg, photo-162-120-regiojet-front.jpg). */
export const SCREEN_Y0 = 2.775;
export const SCREEN_Y1 = 3.475;
/** The hood on the cab roof: its ends along |x| and its top. */
export const CAB_HOOD = [6.02, 6.78] as const;
export const Y_CAB_HOOD = 4.24;
/** The main air reservoir's axis under each cab: |x| and y. */
export const RESERVOIR = [7.07, 0.50] as const;

/** A hanging hose through `pts` as open rods. */
function hose(m: MeshBuilder, pts: Vec3[], r: number, n: number): void {
  for (let i = 1; i < pts.length; i++) m.rod("rubber", pts[i - 1]!, pts[i]!, r, n, i === pts.length - 1);
}

/** The number plate, emblem and lettering on the face at the end e. */
export function frontMarkings(m: MeshBuilder, e: number, st: Style): void {
  const { livery } = st;
  const front = endFace(e);
  // the reader's right on this end: -z on the front, +z on the rear
  const flip = e > 0;
  m.scope("front markings", () => {
    m.scope("number plate", () => {
      panel(m, "steel", front, rrect(-0.52, 0.52, 1.38, 1.72, 0.018), -0.016, 0.014);
      panel(m, "plate", front, rrect(-0.50, 0.50, 1.40, 1.70, 0.01), 0.006, 0.024);
      const w = letteringWidth(livery.number, 0.073, 0.022);
      decal(m, livery.numberInk ?? "white", front, lettering(livery.number, flip ? w / 2 : -w / 2, 1.45, 0.20, 0.073, 0.022, flip), 0.028);
    });
    if (livery.frontEmblem) m.scope("emblem", () => {
      const h = 0.40;
      const u0 = flip ? emblemWidth(h) / 2 : -emblemWidth(h) / 2;
      decal(m, livery.frontLogo ?? "logo", front, emblem(u0, 1.80, h, flip), 0.006);
    });
    const wm = livery.wordmark;
    if (wm?.end) m.scope("wordmark", () => {
      const { h, v, u } = wm.end!;
      for (const r of wordmarkAt(wm.runs, flip ? -u : u, v, h, flip, wm.style, "centre")) decal(m, r.mat, front, r.tris, 0.006);
    });
  });
}

/** The bands over the cab door: the livery's cab paint where it has one. */
export const doorBands = (l: Cd163Livery): readonly Band[] => l.cabZones?.rear ?? l.cabBands ?? l.bands;

/** The cab's number, by the door on both sides: 1 at the +X end, 2 at the other (photo-162-114-regiojet-side.jpg, the intake side). */
export function cabNumber(m: MeshBuilder, e: number, s: number): void {
  m.scope("cab number", () => {
    const xc = (DOOR_X0 - 0.16) * e;
    decal(m, "white", sideWall(s), lettering(e > 0 ? "1" : "2", s < 0 ? xc + 0.04 : xc - 0.04, 1.62, 0.14, 0.08, 0, s < 0), 0.016);
  });
}

function cabSide(m: MeshBuilder, e: number, s: number, st: Style): void {
  const wall = sideWall(s);
  const z = (d0: number, d1: number) => side(s, HW + d0, HW + d1);
  const xs = (a: number, b: number): [number, number] => ex(e, a, b);
  m.scope("side window", () => {
    const at = (g: number) => sideWindowOutline(g).map(([x, y]): [number, number] => [e * x, y]);
    panel(m, "rubber", wall, at(0.03), -0.01, 0.012);
    panel(m, "glass", wall, at(0), -0.005, 0.024);
  });
  m.scope("door", () => {
    block(m, "rubber", ...xs(DOOR_X0, DOOR_X1), 1.34, 3.40, ...z(-0.01, 0.012)); // the gap around it
    for (const [y0, y1, mat] of bandPieces(doorBands(st.livery), 1.36, 3.38)) block(m, mat, ...xs(DOOR_X0 + 0.025, DOOR_X1 - 0.025), y0, y1, ...z(-0.005, 0.024));
    panel(m, "rubber", wall, rrect(...xs(DOOR_X0 + 0.09, DOOR_X1 - 0.05), Y_WINDOW0 - 0.01, Y_WINDOW1 + 0.01, 0.025), 0.01, 0.034);
    panel(m, "glass", wall, rrect(...xs(DOOR_X0 + 0.12, DOOR_X1 - 0.08), Y_WINDOW0 + 0.01, Y_WINDOW1 - 0.01, 0.015), 0.015, 0.046);
    block(m, "steel", ...xs(DOOR_X0 + 0.05, DOOR_X0 + 0.13), 2.04, 2.08, ...z(0.02, 0.05)); // the handle, at the edge away from the cab's front
    // the two footholds let into the door's foot and the skirt, each with its yellow edge
    for (const [y0, y1] of STEP_HOLES) {
      panel(m, "underframe", wall, rrect(...xs(DOOR_X0 + 0.12, DOOR_X1 - 0.11), y0, y1, 0.035), 0.01, 0.028);
      block(m, "hoseYellow", ...xs(DOOR_X0 + 0.15, DOOR_X1 - 0.14), y0 + 0.004, y0 + 0.024, ...z(0.02, 0.036));
    }
  });
  cabNumber(m, e, s);
  m.scope("handrails", () => {
    for (const x of [DOOR_X0 - 0.05, DOOR_X1 + 0.05]) {
      m.prism("steel", ngon(6, 0.018, 0, e * x, s * (HW + 0.055)), 1.4, 3.38);
      for (const y of [1.43, 3.31]) block(m, "steel", ...xs(x - 0.015, x + 0.015), y, y + 0.026, ...z(-0.01, 0.06));
    }
  });
  m.scope("steps", () => {
    for (const x of [6.40, 6.81]) block(m, "underframe", ...xs(x, x + 0.03), 0.38, 0.90, ...z(-0.13, -0.07));
    for (const y of [0.42, 0.67]) {
      block(m, "steel", ...xs(6.43, 6.81), y, y + 0.03, ...z(-0.24, -0.06));
      block(m, "hoseYellow", ...xs(6.43, 6.81), y - 0.005, y + 0.035, ...z(-0.06, -0.045));
    }
  });
}

/** The footholds under each cab door, in the door's foot and in the skirt. */
export const STEP_HOLES = [[1.37, 1.49], [1.03, 1.15]] as const;

// --- the running gear ---------------------------------------------------------------

function bogie(m: MeshBuilder, xb: number): void {
  m.bogie(() => bogieGeometry(m, xb));
}

function bogieGeometry(m: MeshBuilder, xb: number): void {
  for (const dx of [-HALF_BASE, HALF_BASE]) {
    const ax = xb + dx;
    m.scope("wheelset", () => {
      const axle = ngon(8, 0.085, 0, ax, AXLE_Y);
      m.sweep("steel", "z", axle, -1.0, axle, 1.0);
      for (const s of [-1, 1]) {
        const tread = ngon(WHEEL_N, WHEEL_R, Math.PI / WHEEL_N, ax, AXLE_Y);
        const disc = ngon(16, 0.5, 0, ax, AXLE_Y);
        const box = ngon(8, 0.16, Math.PI / 8, ax, AXLE_Y);
        const sweepZ = (mat: string, ring: Ring, a: number, b: number) => {
          const [z0, z1] = side(s, a, b);
          m.sweep(mat, "z", ring, z0, ring, z1);
        };
        sweepZ("wheel", tread, 0.665, 0.8);
        sweepZ("bogie", disc, 0.7, 0.812);
        // the axle box outside the wheel, from its hub, with its arms and primary springs
        sweepZ("bogie", box, 0.79, 1.05);
        sweepZ("steel", ngon(8, 0.13, 0, ax, AXLE_Y), 1.04, 1.10); // its bright round cover
        block(m, "bogie", ax - 0.2, ax + 0.2, AXLE_Y + 0.05, AXLE_Y + 0.2, ...side(s, 0.88, 1.03));
        block(m, "bogie", ax - 0.44, ax + 0.44, AXLE_Y - 0.1, AXLE_Y - 0.02, ...side(s, 0.9, 1.02));
        for (const sx of [-0.34, 0.34]) coil(m, "spring", ax + sx, s * 0.96, AXLE_Y - 0.02, 0.86, 0.075, 2, 6);
      }
      // the traction motor, hung toward the bogie's centre
      const motor = ngon(12, 0.36, 0, ax - Math.sign(dx) * 0.62, 0.62);
      m.sweep("bogie", "z", motor, -0.5, motor, 0.5);
    });
  }
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      block(m, "bogie", xb - 2.05, xb + 2.05, 0.84, 0.98, ...side(s, 0.9, 1.08)); // the side frame
      block(m, "bogie", xb - 0.5, xb + 0.5, 0.36, 0.85, ...side(s, 0.92, 1.06)); // its dropped centre
      block(m, "bogie", xb - 0.5, xb + 0.45, 0.22, 0.29, ...side(s, 0.95, 1.40)); // the spring plank
    }
    for (const x of [xb - 0.45, xb + 0.45]) block(m, "bogie", x - 0.08, x + 0.08, 0.68, 0.88, -0.92, 0.92); // transoms
    for (const x of [xb - 2.0, xb + 2.0]) block(m, "bogie", x - 0.05, x + 0.05, 0.72, 0.92, -1.0, 1.0); // headstocks
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      for (const sx of [-0.2, 0.2]) coil(m, "spring", xb + sx, s * 1.22, 0.29, 0.66, 0.165, 3);
      block(m, "bogie", xb - 0.33, xb + 0.33, 0.62, Y_FLOOR + 0.02, ...side(s, 1.0, 1.46)); // the body's bracket
    }
  });
  m.scope("sandboxes", () => {
    for (const ox of [-1, 1]) {
      const x = xb + ox * 2.36;
      for (const s of [-1, 1]) {
        block(m, "bogie", x - 0.1, x + 0.1, 0.55, 0.92, ...side(s, 0.6, 0.9));
        m.prism("underframe", ngon(4, 0.02, Math.PI / 4, x - ox * 0.06, s * 0.73), 0.1, 0.57);
      }
    }
  });
}

/** The equipment case slung between the bogies: its section (x, y), the lower corners cut (photo-162-114-regiojet-side.jpg). */
export const CASE: Ring = [[-1.40, Y_FLOOR + 0.02], [1.36, Y_FLOOR + 0.02], [1.36, 0.56], [1.18, 0.38], [-1.22, 0.38], [-1.40, 0.56]];

function underframe(m: MeshBuilder): void {
  m.scope("equipment case", () => {
    m.sweep("underframe", "z", CASE, -1.24, CASE, 1.24);
    // its side sheets are stiffened by upright pressings
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
      const x = -1.18 + i * 0.29;
      block(m, "bogie", x - 0.03, x + 0.03, 0.50, 0.98, ...side(s, 1.23, 1.262));
    }
  });
}

// --- the roof equipment --------------------------------------------------------------

/**
 * A single-arm pantograph; h points to its hinge end, raised selects its working pose.
 * The hinges stand toward the middle of the locomotive and the knees point to the
 * nearer cab end, as on the photographs.
 */
function pantograph(m: MeshBuilder, xc: number, h: number, raised: boolean): void {
  if (raised) liftable(m, "pantograph", (mm, lift) => pantographAt(mm, xc, h, lift));
  else pantographAt(m, xc, h, 0);
}

/** The knee of cd163's single-arm pantograph at `lift` (0 folded, 1 raised): circles about the hinge and the head. */
export function pantographKnee(xc: number, h: number, lift: number): { kx: number; ky: number; headY: number; hx: number } {
  const y = PANTO_Y;
  const xh = xc + h * 0.55; // the hinge
  const hx = xc + h * 0.15; // keep the collector centred above its base
  const headY = y + 0.33 + (RAIL_COLLECTOR_TOP - 0.07 - (y + 0.33)) * lift; // raised: the strips' top at the contact wire
  // Intersect circles about the hinge and head to unfold the linkage without
  // stretching either arm. The upper attachment sits 20 mm above the knee.
  const dx = hx - xh;
  const dy = headY - 0.02 - (y + 0.11);
  const distance = Math.hypot(dx, dy);
  const lower2 = 1.60 ** 2 + 0.11 ** 2;
  const upper2 = 1.20 ** 2 + 0.09 ** 2;
  const along = (lower2 - upper2 + distance ** 2) / (2 * distance);
  const across = Math.sqrt(Math.max(0, lower2 - along ** 2));
  // the knee bends away from the hinge, beyond the head
  const cands = [1, -1].map((k) => [xh + (along * dx - k * across * dy) / distance, y + 0.11 + (along * dy + k * across * dx) / distance] as const);
  const [kx, ky] = cands.reduce((a, b) => (h * (b[0] - xh) < h * (a[0] - xh) ? b : a));
  return { kx, ky, headY, hx };
}

/** A single-arm pantograph; h points to its hinge end; `lift` from 0 (folded) to 1 (raised). */
function pantographAt(m: MeshBuilder, xc: number, h: number, lift: number): void {
  const y = PANTO_Y;
  m.scope("insulators", () => {
    for (const dx of [-0.55, 0.55]) for (const z of [-0.48, 0.48]) insulator(m, xc + dx, z, Y_ROOF - 0.01, y, 2);
  });
  m.scope("base", () => {
    for (const z of [-0.48, 0.48]) block(m, "pantograph", xc - 0.7, xc + 0.7, y, y + 0.06, z - 0.03, z + 0.03);
    for (const dx of [-0.62, 0.62]) block(m, "pantograph", xc + dx - 0.03, xc + dx + 0.03, y - 0.005, y + 0.055, -0.51, 0.51);
    block(m, "pantograph", ...ex(h, 0.1, 0.45).map((v) => v + xc) as [number, number], y + 0.05, y + 0.16, -0.15, 0.15); // the drive
  });
  const xh = xc + h * 0.55; // the hinge
  const { kx, ky, headY, hx } = pantographKnee(xc, h, lift);
  m.scope("arms", () => {
    for (const s of [-1, 1]) block(m, "pantograph", xh - 0.04, xh + 0.04, y + 0.04, y + 0.14, ...side(s, 0.36, 0.44));
    const shaft = ngon(8, 0.035, 0, xh, y + 0.11);
    m.sweep("pantograph", "z", shaft, -0.42, shaft, 0.42);
    // the lower arm: one stout tube from the hinge shaft to the knee (photo-163-048-three-quarter.jpg)
    m.scope("lower arm", () => m.rod("pantograph", [xh, y + 0.11, 0], [kx, ky, 0], 0.052));
    // the push rod, from the drive to the lower arm by the knee
    pushRod(m, "pantograph", 0.016, [xc + h * 0.68, y + 0.08], (l) => {
      const k = pantographKnee(xc, h, l);
      return [k.kx + (xh - k.kx) * 0.07, k.ky - 0.03 + (y + 0.11 - k.ky) * 0.07];
    }, lift);
    const knee = ngon(8, 0.05, 0, kx, ky + 0.005);
    m.sweep("pantograph", "z", knee, -0.08, knee, 0.08);
    // the upper arm: two tubes spreading from the knee to the head
    m.scope("upper arms", () => {
      for (const s of [-1, 1]) m.rod("pantograph", [kx, ky + 0.02, s * 0.04], [hx, headY, s * 0.32], 0.026);
    });
  });
  m.scope("head", () => {
    for (const s of [-1, 1]) block(m, "pantograph", hx - 0.15, hx + 0.15, headY - 0.005, headY + 0.025, ...side(s, 0.28, 0.36));
    for (const dx of [-0.12, 0.12]) {
      const x = hx + dx;
      block(m, "carbon", x - 0.03, x + 0.03, headY + 0.02, headY + 0.07, -0.62, 0.62);
      for (const s of [-1, 1]) {
        // the horns bend down at both ends of the collector strip
        const top: Ring = [[x - 0.03, headY + 0.02], [x + 0.03, headY + 0.02], [x + 0.03, headY + 0.07], [x - 0.03, headY + 0.07]];
        const tip: Ring = [[x - 0.02, headY - 0.07], [x + 0.02, headY - 0.07], [x + 0.02, headY - 0.03], [x - 0.02, headY - 0.03]];
        m.sweep("pantograph", "z", s > 0 ? top : tip, s > 0 ? 0.61 : -0.92, s > 0 ? tip : top, s > 0 ? 0.92 : -0.61);
      }
    }
  });
}

function roofEquipment(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => pantograph(m, e * PANTO_X, -e, e < 0));
  });
  m.scope("high-voltage line", () => {
    // from pantograph to pantograph along one side of the roof, clear of the
    // folded arms, over the cooler box on post insulators
    const y = Y_COOLER + 0.21;
    const z = -0.62;
    for (const x of [-2.9, 2.9]) insulator(m, x, z, Y_ROOF - 0.01, y - 0.02, 2);
    for (const x of [-1.2, 1.2]) insulator(m, x, z, Y_COOLER - 0.01, y - 0.02, 2);
    for (const e of [-1, 1]) {
      tubeX(m, "copper", 0.022, e * 0.3, y, z, e * (PANTO_X - 0.62), y, z, 6);
      m.prism("copper", ngon(6, 0.022, 0, e * (PANTO_X - 0.62), z), PANTO_Y + 0.05, y + 0.02); // down to the base frame
    }
    m.scope("main breaker", () => {
      block(m, "pantograph", -0.35, 0.35, Y_COOLER - 0.01, Y_COOLER + 0.06, z - 0.25, z + 0.25);
      for (const x of [-0.18, 0.18]) insulator(m, x, z, Y_COOLER + 0.05, y + 0.02, 2);
      block(m, "steel", -0.32, 0.32, y - 0.01, y + 0.03, z - 0.04, z + 0.04);
    });
  });
}

/** The CD 163 body in `livery`, its machine room laid out as `layout`. */
export function cd163Body(livery: Cd163Livery, layout: Cd163Layout): MeshBuilder {
  const st: Style = { livery, layout };
  const m = new MeshBuilder({ ...CD163_PALETTE, ...livery.palette });
  m.scope("body", () => body(m, st));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cab(m, e, st));
  m.scope("roof equipment", () => roofEquipment(m));
  m.scope("bogies", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * BOGIE_X));
  });
  m.scope("underframe", () => underframe(m));
  return m;
}

// --- low level of detail ------------------------------------------------------------

/** The CD 163 body's distant-view budget: the rail vehicles' 100 triangles (docs/models/lod.md). */
export const CD163_LOD_TRIANGLES = 100;

/**
 * The CD 163 body in `livery` for distant views (the shared kit, lodKit.ts): the
 * raked ends without the upright skirt, the roof as one hip from the gutter, sides
 * and ends painted in the livery's bands and cab paint, the
 * windscreens, the cooler box, a block per bogie and one for the equipment
 * between them (no pantograph). Every
 * machine-room layout looks the same from afar.
 */
export function cd163LodBody(livery: Cd163Livery, budget = CD163_LOD_TRIANGLES): MeshBuilder {
  const roofTop = (bands: readonly Band[], top: number): LodBand[] => [...lodBands(bands, Y_BOTTOM, top), [top, Y_ROOF, "roof"]];
  const cab = livery.cabBands ?? livery.bands;
  const shell: LodShell = {
    y0: Y_BOTTOM,
    tip: [[Y_BOTTOM, HALF - LOWER_RAKE], [Y_NOSE, HALF], [Y_EAVE, frontX(Y_EAVE)], [Y_ROOF, X_RAMP]],
    hw: [[Y_BOTTOM, HW], [Y_GUTTER, HW], [Y_ROOF, ROOF_HW]],
    side: roofTop(livery.bands, Y_GUTTER),
    end: roofTop(livery.cabZones?.end ?? cab, Y_EAVE),
    ...(livery.cabBands ? { cab: { x: CAB_X, side: roofTop(livery.cabBands, Y_GUTTER) } } : {}),
    roof: "roof",
    endWindows: [{ u: [-1.3, 1.3], y: [SCREEN_Y0, SCREEN_Y1], mat: LOD_GLASS }],
  };
  const parts: LodPart[] = [
    { draw: (m) => m.scope("cooler box", () => lodRoofBox(m, "roof", COOLER_X0, COOLER_X1, COOLER_FOOT[0], COOLER_TOP[0], COOLER_FOOT[1], Y_COOLER)) },
    { draw: (m) => m.scope("running gear", () => {
      for (const xb of [-BOGIE_X, BOGIE_X]) lodBogie(m, xb, 2.1, Y_BOTTOM);
      lodSideBox(m, "underframe", [[-1.4, 0.38], [1.36, 0.38], [1.36, Y_BOTTOM], [-1.4, Y_BOTTOM]], -1.24, 1.24);
    }) },
  ];
  return fitLod({ palette: { ...CD163_PALETTE, ...livery.palette }, shells: [shell], parts }, budget);
}
