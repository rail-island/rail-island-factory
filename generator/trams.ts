// The Tatra trams and the GT4, reconstructed from vlakosimdb db/tram (the native
// XML and BMPs kept in assets/<folder>/native): bodies lofted from the XML
// alongx / alongy / alongz profiles, windows, doors, paint bands and lamps from
// boxes measured on the original BMPs, every drawing mapped onto the type's
// published length, width and height (tramKit.ts). The rigid T3 and T6 are one
// node; the articulated KT8D5, KT4 and GT4 are sections and bellows with a rig
// (vehicle-rig.md). See docs/models/trams.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type CatalogFields, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { Volume } from "./csdCoachParts.ts";
import { ngon, type MaterialSpec } from "./meshBuilder.ts";
import { Tram, articulate, type Pt, type PxBox, type SourceVolume, type TramMap } from "./tramKit.ts";
import { tramLod } from "./lodTrams.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { TRAM_COLLECTOR_TOP } from "./collector.ts";
import { ANGULAR_PALETTE, AngularEnd, roofCover, type AngularPaint, type AngularShape } from "./tatraAngularFace.ts";
import { T3_FACE_PALETTE, t3Bogie, T3_FRONT, T3_REAR, T3End, T3X_FRONT, T3X_REAR, VARIO_FRONT_END, VARIO_REAR_END, type T3EndPaint, type T3Shape } from "./tatraT3Face.ts";

/** The game-catalog fields of the trams: rail vehicles in their own pool, electric unless stated. */
export const TRAM_CATALOG: CatalogFields = {
  category: "Rail vehicles",
  group: "tram",
  traction: "electric",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

/** A raised tram pantograph's collector top: the game's trolley wire (collector.ts, docs/models/trams.md). */
export const TRAM_WIRE = TRAM_COLLECTOR_TOP;
/** Tram wheels: 700 mm (T3, T6A5, KT8D5, KT4) on standard gauge. */
export const TRAM_WHEEL_R = 0.35;
export const TRAM_GAUGE = 1.435;

type Band = [number, number, string];
const sides = [1, -1] as const;
const sideName = (s: number) => (s > 0 ? "right side" : "left side");
const endName = (e: number) => (e > 0 ? "front end" : "rear end");

// ---------------------------------------------------------------------------
// Tatra T3
// ---------------------------------------------------------------------------

export type T3Variant = "t3" | "t3su" | "t3sucs" | "t3m" | "t3g" | "t3m04" | "t3rpv" | "t3prototype" | "variolf";
export type T3LiveryName = "standard" | "prague" | "liberec" | "brno" | "ostrava";

export const T3_PARAMS: readonly ParamSpec[] = [{
  name: "variant",
  title: "Variant",
  values: [
    { value: "t3", title: "T3" },
    { value: "t3su", title: "T3SU" },
    { value: "t3sucs", title: "T3SUCS" },
    { value: "t3m", title: "T3M" },
    { value: "t3g", title: "T3G" },
    { value: "t3m04", title: "T3M.04" },
    { value: "t3rpv", title: "T3R.PV" },
    { value: "t3prototype", title: "Prototype" },
    { value: "variolf", title: "Vario LF" },
  ],
  default: "t3",
}, {
  // the operator's paint; "standard" is the variant's own (assets/tatra-t3/SOURCES.md, "Liveries")
  name: "livery",
  title: "Livery",
  values: [
    { value: "standard", title: "Standard" },
    { value: "prague", title: "Prague" },
    { value: "liberec", title: "Liberec" },
    { value: "brno", title: "Brno" },
    { value: "ostrava", title: "Ostrava" },
  ],
  default: "standard",
}];

/**
 * The T3's source drawing (tram_ckd_t3, 16 by 6 m side canvas) onto the
 * published 14.0 m body, 2.5 m width and 3.05 m roof (assets/tatra-t3/SOURCES.md).
 */
export const T3_MAP: TramMap = { c: 7.85, kx: 14.0 / 14.8, ky: 3.05 / 3.4, kz: 2.5 / 2.4, side: 6, end: 4 };

/**
 * The T3's cross-section: vertical sides to the cant rail (3.0), then an elliptic
 * roof corner 0.47 across and 0.4 high in source units (0.49 by 0.36 m, the type
 * drawing's front view, assets/tatra-t3/drawing-t3r-type-plan.png) to a flat top.
 */
const t3Section = (degrees: readonly number[]): Pt[] => {
  const corner: Pt[] = degrees.map((deg): Pt => {
    const a = (deg * Math.PI) / 180;
    return [Math.round((0.73 + 0.47 * Math.cos(a)) * 1000) / 1000, Math.round((3.0 + 0.4 * Math.sin(a)) * 1000) / 1000];
  });
  return [[-1.2, 0], [1.2, 0], ...corner, ...[...corner].reverse().map(([z, y]): Pt => [-z, y])];
};
const T3_SECTION = t3Section([0, 22.5, 45, 67.5, 90]);
/** The same roof edge in three facets for the far view, which has 100 triangles for everything. */
const T3_LOD_SECTION = t3Section([0, 45, 90]);
const T3X_SECTION: Pt[] = [[-1.2, 0], [1.2, 0], [1.2, 3], [1.1, 3.2], [1, 3.3], [0.8, 3.4], [-0.8, 3.4], [-1, 3.3], [-1.1, 3.2], [-1.2, 3]];

/**
 * The T3's nose in plan (source x from the tip at 0.5, half width), measured on the type
 * drawing's plan view (about 300 px/m): a gently bowed face 1.26 m wide that curves without
 * a corner into sides reaching their full 2.5 m about 3 m back. The rear end mirrors it.
 */
const T3_NOSE: Pt[] = [
  [0.5, 0.24], [0.542, 0.509], [0.57, 0.605], [0.69, 0.758], [0.796, 0.826],
  [0.944, 0.874], [1.398, 0.97], [1.768, 1.018], [2.297, 1.075], [3.037, 1.152], [3.565, 1.2],
];

/** Plan, roof line and underside (with the skirts between the bogies) from the XML. */
const T3_BODY: SourceVolume = {
  plan: [...T3_NOSE, ...[...T3_NOSE].reverse().map(([x, h]): Pt => [15.8 - x, h])],
  // both ends alike, as the type drawing's side view traces them (37.5 px/m, scaled to the
  // 3.05 m roof): upright to 1.73 m, then curving back, 0.04 m at 1.97 m, 0.22 at 2.58,
  // 0.34 at 2.88 and 0.46 at the roof; the XML's rear was a straight rake, which the drawing does not show
  top: [[0.5, 1.916], [0.542, 2.182], [0.627, 2.525], [0.733, 2.857], [0.859, 3.19], [0.933, 3.356], [0.986, 3.4], [14.814, 3.4], [14.867, 3.356], [14.941, 3.19], [15.067, 2.857], [15.173, 2.525], [15.258, 2.182], [15.3, 1.916]],
  bottom: [[0.5, 0.9], [0.7, 0.7], [0.9, 0.7], [1.2, 0.4], [3.1, 0.4], [3.4, 0.7], [5.6, 0.7], [5.9, 0.4], [9.8, 0.4], [10.1, 0.7], [12.4, 0.7], [12.6, 0.4], [14.5, 0.4], [14.8, 0.7], [15.0, 0.7], [15.3, 0.9]],
};
const T3X_BODY: SourceVolume = {
  plan: [[0.5, 0.6], [0.6, 0.8], [0.8, 1.0], [1.2, 1.1], [3.2, 1.2], [12.6, 1.2], [14.5, 1.1], [15.0, 1.0], [15.2, 0.8], [15.3, 0.6]],
  top: [[0.5, 1.7], [0.75, 2.75], [0.78, 3.15], [1.3, 3.3], [1.5, 3.4], [14.1, 3.4], [14.3, 3.3], [14.86, 3.15], [14.92, 2.8], [15.3, 1.7]],
  bottom: T3_BODY.bottom,
};

interface T3Livery {
  /** Below the belt, the belt, the window band, the roof. */
  skirt: string;
  belt: string;
  upper: string;
  roof: string;
  /** Door leaves, window frames, the cab glass and the side glass. */
  door: string;
  frame: string;
  glass: string;
  colors: Record<string, string>;
  /** The fleet number on the sides and the front, or none. */
  number?: string;
  /** A stripe at the foot of the belt (source 0.88..0.96): Liberec's orange line over the green skirt. */
  stripe?: string;
  /** A sill line 1.8..1.88 between the belt and the window band: Brno's white line. */
  sill?: string;
  /** The cabs' bumper strip 0.85..1.0 (brown on the Prague cars). */
  bumper?: string;
  /** The fleet number's paint. */
  marking?: string;
  /** The route-number plate over the windscreen: its board, border, number and the route on it (Prague's blue). */
  route?: { board: string; border: string; ink: string; text: string };
  /** The fleet number on the front: its lateral place (viewer's right), foot, height; and the ink of both ends' numbers. */
  frontNumber?: { lat: number; y: number; h: number };
  /** The belt's top on the face where the side's stands higher (m; Prague: the step behind the windscreen). */
  faceBelt?: readonly [front: number, rear: number];
  /** The roof over the ends, where the middle's differs (Prague: cream round a grey roof). */
  endRoof?: string;
  /** The rear's visor over the window, where it differs from the front's (Liberec: white, carrying the number). */
  rearTop?: string;
}

const PRAGUE_ROUTE = { board: "routeBlue", border: "steel", ink: "white", text: "23" };
/** Prague's red and cream (the native BMP's white is the cream of the photographs); Liberec's until the 1990s too. */
const PRAGUE: T3Livery = { skirt: "cream", belt: "red", upper: "cream", roof: "roof", door: "cream", frame: "frame", glass: "glass", marking: "numberGold", route: PRAGUE_ROUTE, frontNumber: { lat: 0, y: 0.98, h: 0.17 }, faceBelt: [1.49, 1.55], endRoof: "cream", colors: { cream: "#ece6d2", red: "#d2232a" } };

/** The operators' liveries the `livery` parameter paints, measured on the photographs (assets/tatra-t3/PHOTOS.md). */
const T3_CITY_LIVERIES: Record<Exclude<T3LiveryName, "standard">, T3Livery> = {
  prague: PRAGUE,
  // DPMLJ: a white belt over a green skirt with an orange line, a green window band, a white roof
  liberec: {
    skirt: "lbGreen", stripe: "lbOrange", belt: "lbWhite", upper: "lbGreen", roof: "lbWhite", door: "lbWhite", frame: "frame", glass: "glass", bumper: "rubber", route: { board: "display", border: "lbWhite", ink: "ledYellow", text: "3" }, rearTop: "lbWhite",
    colors: { lbGreen: "#127356", lbOrange: "#efa21b", lbWhite: "#f1f2ee" },
  },
  // DPMB: a white skirt, a red belt under a white sill line, a light grey window band and roof, grey doors
  brno: {
    skirt: "brWhite", belt: "brRed", sill: "brWhite", upper: "brGrey", roof: "brGrey", door: "doorGrey", frame: "frame", glass: "glass", bumper: "rubber", marking: "brWhite", route: { board: "brWhite", border: "roofBox", ink: "marking", text: "1" }, frontNumber: { lat: 0.3, y: 1.27, h: 0.13 },
    colors: { brWhite: "#f1f2ee", brRed: "#d8202a", brGrey: "#b9bcbd" },
  },
  // DPO: a blue skirt, window band and roof round a white belt
  ostrava: {
    skirt: "dpoBlue", belt: "dpoWhite", upper: "dpoBlue", roof: "dpoBlue", door: "dpoWhite", frame: "frame", glass: "glass", bumper: "dpoBlue", route: { board: "display", border: "roofBox", ink: "ledYellow", text: "2" }, frontNumber: { lat: 0, y: 0.99, h: 0.1 },
    colors: { dpoBlue: "#1a5fd0", dpoWhite: "#f1f2ee" },
  },
};

/** Each variant's own paint (`livery` "standard"): where the type ran first or most. */
const T3_STANDARD: Record<T3Variant, T3Livery | Exclude<T3LiveryName, "standard">> = {
  t3: PRAGUE,
  t3su: "prague",
  t3sucs: "prague",
  t3m: PRAGUE,
  t3g: "brno",
  t3m04: "liberec",
  t3rpv: "liberec",
  // tram_ckd_t3x: dark blue skirt and doors, a yellow belt, a blue window band, a light grey roof
  variolf: "liberec",
  t3prototype: { skirt: "navy", belt: "yellow", upper: "blue", roof: "lightRoof", door: "navy", frame: "doorFrame", glass: "tinted", colors: { navy: "#0f1a6e", yellow: "#f2cf1c", blue: "#1748b8", lightRoof: "#b4b6b8", doorFrame: "#7a7a7c", tinted: "#2e3134" } },
};

/** The paint a variant wears in a livery. */
function t3Livery(variant: T3Variant, livery: T3LiveryName): T3Livery {
  const own = T3_STANDARD[variant];
  const name = livery === "standard" ? own : livery;
  return typeof name === "string" ? T3_CITY_LIVERIES[name] : name;
}

/**
 * The fleet numbers the models carry, by operator: photographed cars where one was found,
 * otherwise an illustrative number in the operator's series (assets/tatra-t3/SOURCES.md).
 */
const T3_FLEET: Record<Exclude<T3LiveryName, "standard">, Record<T3Variant, string>> = {
  prague: { t3: "7290", t3su: "7001", t3sucs: "7202", t3m: "8029", t3g: "8200", t3m04: "8071", t3rpv: "8151", t3prototype: "6340", variolf: "8502" },
  liberec: { t3: "36", t3su: "52", t3sucs: "67", t3m: "45", t3g: "54", t3m04: "70", t3rpv: "20", t3prototype: "47", variolf: "33" },
  brno: { t3: "1520", t3su: "1560", t3sucs: "1680", t3m: "1574", t3g: "1607", t3m04: "1610", t3rpv: "1653", t3prototype: "1600", variolf: "1701" },
  ostrava: { t3: "780", t3su: "901", t3sucs: "990", t3m: "830", t3g: "1028", t3m04: "1001", t3rpv: "1050", t3prototype: "940", variolf: "1242" },
};

/** The fleet numbers of the variants whose own paint is not an operator's livery: two photographed cars and an illustrative one. */
export const T3_NUMBERS: Partial<Record<T3Variant, string>> = { t3: "7290", t3m: "8029", t3prototype: "6340" };

/** The fleet number of a variant in a livery; the standard paint keeps the variant's own number. */
export function t3Number(variant: T3Variant, livery: T3LiveryName): string {
  if (livery !== "standard") return T3_FLEET[livery][variant];
  const own = T3_STANDARD[variant];
  return typeof own === "string" ? T3_FLEET[own][variant] : T3_NUMBERS[variant]!;
}

/** Right (door) side windows: three behind the first door, two behind the second; rows 30..41 of z_inc. */
const T3_RIGHT_WINDOWS: PxBox[] = [[32, 30, 46, 41], [47, 30, 61, 41], [62, 30, 77, 41], [96, 30, 110, 41], [111, 30, 125, 41]];
/** Left side: eight windows at a 1.6 m pitch (z_dec). */
const T3_LEFT_WINDOWS: PxBox[] = [[14, 30, 29, 41], [31, 30, 45, 41], [47, 30, 61, 41], [63, 30, 77, 41], [79, 30, 93, 41], [95, 30, 109, 41], [111, 30, 125, 41], [127, 30, 141, 41]];

/** The two-door T3SU (the Soviet cars until 1978): no middle door, six windows at the left side's 1.6 m pitch between the end doors. */
const T3SU_RIGHT_WINDOWS: PxBox[] = T3_LEFT_WINDOWS.slice(1, 7);

/** What the variants carry beyond the body and the paint (docs/models/trams.md, "Tatra T3 variants"). */
interface T3Fittings {
  /** The door columns of the right side (z_inc), and its windows. */
  doors: number[];
  right: PxBox[];
  /** Over the windscreen: the route-number plate or the rebuilt cars' wide LED display. */
  front: "plate" | "led";
  /** The rear lamps: the first cars' oval clusters low on the face, or upright clusters on the corners over low red lamps. */
  rear: "oval" | "upright";
  pantograph: "diamond" | "singleArm";
  /** A white equipment container over the front cab (T3M.04, T3R.PV), or the TV8 thyristor boxes ahead of the pantograph (T3G). */
  roofUnit?: "container" | "tv8";
  /** Glued windows in black rubber with a hopper at the top (T3R.PV), not framed sliding lights. */
  glued?: boolean;
  /** The resistor box along the roof (source x), where it is longer than the T3's. */
  resistor?: [number, number];
}

const T3_BASE: T3Fittings = { doors: [14, 78, 126], right: T3_RIGHT_WINDOWS, front: "plate", rear: "oval", pantograph: "diamond" };

const T3_FITTINGS: Record<T3Variant, T3Fittings> = {
  t3: T3_BASE,
  t3su: { ...T3_BASE, doors: [14, 126], right: T3SU_RIGHT_WINDOWS },
  t3sucs: { ...T3_BASE, rear: "upright" },
  t3m: { ...T3_BASE, resistor: [9.7, 12.6] },
  t3g: { ...T3_BASE, rear: "upright", roofUnit: "tv8" },
  t3m04: { ...T3_BASE, front: "led", rear: "upright", pantograph: "singleArm", roofUnit: "container" },
  t3rpv: { ...T3_BASE, front: "led", rear: "upright", pantograph: "singleArm", roofUnit: "container", glued: true },
  t3prototype: { ...T3_BASE, front: "led" },
  // its own body and layout (VARIO_*); the fittings say only what it shares with the rebuilt cars
  variolf: { ...T3_BASE, front: "led", rear: "upright", pantograph: "singleArm" },
};

/** The folding doors of a variant: four leaves, an upper and a lower light in each (photo-t3sucs-7290-door-side.jpg). */
const t3Doors = (cols: number[]): Array<{ box: PxBox; lights: PxBox[] }> => cols.map((u) => ({
  box: [u, 30, u + 17, 56],
  lights: [0, 4, 8, 12].flatMap((d): PxBox[] => [[u + 1 + d, 31.5, u + 4 + d, 40.6], [u + 1 + d, 41.6, u + 4 + d, 50.9]]),
}));

/** The roof boxes in source x, y and half-width: the resistor box, the vents (the first one gives way to a roof unit) and the unit. */
function t3RoofBoxes(F: T3Fittings): Array<{ name: string; mat: string; x: [number, number]; y: [number, number]; half: number; chamfer?: number; optional?: boolean }> {
  const vents = ([[2, 3], [8.1, 9.1], [12.9, 13.8]] as const).filter(([a]) => !(F.roofUnit && a < 3));
  return [
    { name: "resistor box", mat: "roofBox", x: F.resistor ?? [10.9, 12.6], y: [3.38, 3.8], half: 0.55 },
    ...vents.map(([a, b]) => ({ name: "vent", mat: "roofBox", x: [a, b] as [number, number], y: [3.38, 3.5] as [number, number], half: 0.35, chamfer: 0.03, optional: true })),
    // T3M.04 and T3R.PV: the white container over the front cab and the first door (photographs 70 and 20)
    ...(F.roofUnit === "container" ? [{ name: "equipment container", mat: "roofUnit", x: [1.45, 2.95] as [number, number], y: [3.36, 3.66] as [number, number], half: 0.62, chamfer: 0.08 }] : []),
    // T3G: the TV8 thyristor container and its small dark box just ahead of the pantograph (Brno 1607)
    ...(F.roofUnit === "tv8" ? [
      { name: "thyristor container", mat: "roofBox", x: [1.3, 3.2] as [number, number], y: [3.3, 3.56] as [number, number], half: 0.6, chamfer: 0.05 },
      // the far view drops the small box first (optional)
      { name: "control box", mat: "display", x: [3.4, 3.95] as [number, number], y: [3.36, 3.74] as [number, number], half: 0.3, chamfer: 0.04, optional: true },
    ] : []),
  ];
}

/** The T3's paint bands in source heights: the saloon's, and the distant model's cabs (the ends' own paint is tatraT3Face.ts's). */
function t3Bands(L: T3Livery): { main: Band[]; cab: Band[] } {
  // the stripe and the sill line split the belt only where a livery has them, so the Prague cars keep their bands
  const belt: Band[] = L.stripe ? [[0, 0.88, L.skirt], [0.88, 0.96, L.stripe], [0.96, 1.8, L.belt]] : [[0, 0.95, L.skirt], [0.95, 1.8, L.belt]];
  const upper: Band[] = L.sill ? [[1.8, 1.88, L.sill], [1.88, 3.25, L.upper]] : [[1.8, 3.25, L.upper]];
  const top = L.faceBelt ? L.faceBelt[0] / T3_MAP.ky : 1.8;
  const cab: Band[] = [[0, 0.78, L.skirt], [0.78, 0.96, L.bumper ?? "bumper"], [0.96, top, L.belt], [top, 1.92, L.sill ?? L.upper], [1.92, 2.96, L.glass], [2.96, 3.25, L.upper], [3.25, 3.6, L.endRoof ?? L.roof]];
  return { main: [...belt, ...upper, [3.25, 3.6, L.roof]], cab };
}

/** The distant model's palette: its shell's roof in the livery's own colour. */
const lodPalette = (L: T3Livery, palette: Record<string, MaterialSpec>) => (palette[L.roof] ? { ...palette, roof: palette[L.roof]! } : palette);

const colors = (c: Record<string, string>) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { color: v, roughness: 0.5 }]));

/** A T3's variant, its paint, its fittings and its fleet number. */
function t3Spec(params?: ParamValues) {
  const p = resolveParams(T3_PARAMS, params);
  const variant = p.variant as T3Variant;
  const livery = p.livery as T3LiveryName;
  const L = t3Livery(variant, livery);
  const F = T3_FITTINGS[variant];
  const palette = { ...T3_FACE_PALETTE, ...colors({ ...L.colors, ...(F.roofUnit === "container" ? { roofUnit: "#e3e5e2" } : {}) }) };
  return { variant, L, F, palette, number: t3Number(variant, livery), proto: variant === "t3prototype" };
}

/** The saloon's plan: the ends' tapering sides in fewer stations, within 5 mm of the drawing's. */
const saloonPlan = (plan: Pt[]): Pt[] => plan.filter(([x]) => ![1.768, 3.037].some((s) => Math.abs(x - s) < 1e-6 || Math.abs(15.8 - x - s) < 1e-6));

/** The two ends' surfaces of a T3 or a Vario LF on its saloon `mid`. */
function t3Ends(t: Tram, mid: Volume, L: T3Livery, front: T3Shape, rear: T3Shape, led: boolean, variant: T3Variant): { front: T3End; rear: T3End } {
  const vario = variant === "variolf";
  const [x0, x1] = [mid.plan[0]![0], mid.plan[mid.plan.length - 1]![0]];
  const wide = Math.max(...mid.section.map(([z]) => z));
  const at = (pts: Pt[], x: number) => pts.reduce((v, p, i) => { const q = pts[i + 1]; return q && x >= p[0] - 1e-9 && x <= q[0] + 1e-9 ? p[1] + ((x - p[0]) / (q[0] - p[0])) * (q[1] - p[1]) : v; }, pts[0]![1]);
  const make = (e: 1 | -1): T3End => {
    const s = e > 0 ? front : rear, x = e > 0 ? x1 : x0;
    const [lo, hi, k] = [at(mid.bottom!, x), mid.top ? at(mid.top, x) : Infinity, at(mid.plan, x) / wide];
    // the saloon's cross-section where it ends: [y, half width] between its underside and its roof
    const side = mid.section.filter(([z]) => z > 0).map(([z, y]): Pt => [y, z * k]).sort((a, b) => a[0] - b[0]);
    const top = Math.min(hi, side[side.length - 1]![0]);
    const half: Pt[] = [[lo, at(side, lo)], ...side.filter(([y]) => y > lo + 1e-6 && y < top - 1e-6), [top, at(side, top)]];
    const sideTop = t.fy(1.8), sill = L.sill ? t.fy(1.88) : undefined;
    // Liberec: the T3M.04's green runs over the front dome, the T3R.PV's visor and dome are white, as every rear's (cars 70, 67, 20)
    const visor = e < 0 ? L.rearTop ?? L.upper : variant === "t3rpv" ? L.rearTop ?? L.upper : L.upper;
    const paint: T3EndPaint = {
      skirt: L.skirt, belt: L.belt, beltTop: L.faceBelt ? L.faceBelt[e > 0 ? 0 : 1] : sideTop, sideTop, ...(sill ? { sill: [sill, L.sill!] as const } : {}),
      upper: L.upper, visor, roof: L.endRoof ?? (variant === "t3m04" && e > 0 ? L.upper : L.roof), glass: L.glass,
      ...(led && e > 0 ? { display: vario ? { lat: [-0.56, 0.56] as const, y: [2.65, 2.83] as const } : { lat: [-0.68, 0.68] as const, y: [2.7, 2.93] as const } } : {}),
    };
    return new T3End(t.m, e, x + e * s.join, half, s, paint);
  };
  return { front: make(1), rear: make(-1) };
}

/** What stands on the ends: bumpers, lamps, numbers, route plate or display, wipers, pillars and mirrors (assets/tatra-t3/SOURCES.md). */
function t3EndFittings(ends: { front: T3End; rear: T3End }, L: T3Livery, F: T3Fittings, variant: T3Variant, number: string): void {
  const m = ends.front.m;
  const vario = variant === "variolf";
  const ink = L.marking ?? "marking";
  for (const e of [1, -1] as const) m.scope(endName(e), () => {
    const v = e > 0 ? ends.front : ends.rear;
    const [g0, g1] = [v.s.glass[0]![0], v.s.glass[v.s.glass.length - 1]![0]];
    m.scope("bumper", () => v.bumper(L.bumper ?? "bumper", v.s.join - 0.015));
    if (v.s.pillars) m.scope("window pillars", () => {
      for (const sg of [-1, 1]) v.strip("frame", [sg * v.s.pillars![0], g0], [sg * v.s.pillars![1], g1], 0.026, 5, 0.004);
    });
    m.scope("lamps", () => {
      if (e > 0) for (const sg of [-1, 1]) m.scope(sg < 0 ? "left" : "right", () => v.headlight(sg * (vario ? 0.537 : 0.6), 1.08, vario ? 0.095 : 0.115, L.belt));
      else if (F.rear === "oval") for (const sg of [-1, 1]) m.scope(sg < 0 ? "left" : "right", () => v.oval(sg, 0.985));
      else {
        for (const sg of [-1, 1]) m.scope("low lamp", () => {
          v.n.plate("rubber", sg * 0.44, 0.945, [[-0.105, -0.055], [0.105, -0.055], [0.105, 0.055], [-0.105, 0.055]], 0.008, 0.03);
          v.n.plate("lampRed", sg * 0.44, 0.945, [[-0.09, -0.042], [0.09, -0.042], [0.09, 0.042], [-0.09, 0.042]], 0.018, 0.02);
        });
        m.scope("reversing lamp", () => v.n.plate("lampClear", 0, 0.945, [[-0.09, -0.042], [0.09, -0.042], [0.09, 0.042], [-0.09, 0.042]], 0.012, 0.03));
      }
    });
    // upright clusters behind the rounded corners: amber over clear at the front, amber over red at the later
    // cars' rear; the first cars' rear has them in the oval lamps
    m.scope("indicators", () => {
      for (const sg of [-1, 1]) m.scope(sg * e < 0 ? "right side" : "left side", () => {
        if (e < 0 && F.rear === "oval") return v.oval(sg, 0.985, true);
        const d = 0.53, y = e > 0 ? 1.14 : 1.09;
        v.sideBox("rubber", sg, d, y, 0.11, 0.31, 0.012, 0.04);
        v.sideBox("lampAmber", sg, d, y + 0.075, 0.085, 0.13, 0.024, 0.02);
        v.sideBox(e > 0 ? "lampClear" : "lampRed", sg, d, y - 0.073, 0.085, 0.13, 0.024, 0.02);
      });
    });
    if (e < 0) m.scope("reflectors", () => { for (const sg of [-1, 1]) v.n.plate("reflector", sg * 0.76, 0.6, Array.from({ length: 10 }, (_, i): Pt => [0.045 * Math.cos((i * Math.PI) / 5), 0.045 * Math.sin((i * Math.PI) / 5)]), 0.015, 0.03); });
    if (e < 0) m.scope("fleet number", () => (L.rearTop ? v.text("marking", number, vario ? 0 : -0.28, 2.79, 0.12, 0.006) : v.text(ink, number, 0, 1.15, 0.17, 0.006)));
    else if (L.frontNumber) m.scope("fleet number", () => v.text(ink, number, L.frontNumber!.lat, L.frontNumber!.y, L.frontNumber!.h, 0.006));
    if (e < 0) return;
    // Prague's: 23 on 7290, 2 on 7145, 22 on 7001 and 15 on the T3M 8029
    const route = (L === PRAGUE && ({ t3m: "15", t3su: "22", t3sucs: "2" } as Partial<Record<T3Variant, string>>)[variant]) || (L.route?.text ?? "6");
    m.scope("destination", () => {
      // the plate as 7145, 7290 and Brno's 1607 carry it; the LED display's text in the yellow-green of cars 20 and 67
      if (F.front === "plate") v.plate(L.route!.board, L.route!.border, L.route!.ink, route, 2.815, 0.52, 0.285);
      else if (vario) v.text("ledYellow", `${route}   CENTRUM`, 0, 2.685, 0.105, 0.007);
      else v.text(variant === "t3prototype" ? "white" : "ledYellow", `${route}  CENTRUM`, 0, 2.745, 0.14, 0.007);
    });
    m.scope("wipers", () => {
      const y = g0 - 0.02;
      if (vario) return v.strip("rubber", [0.05, y], [0.5, y + 0.55], 0.022, 4, 0.014);
      for (const sg of [-1, 1]) v.strip("rubber", [sg * 0.2, y], [sg * 0.5, y + 0.5], 0.022, 4, 0.014);
    });
    if (variant !== "t3prototype") m.scope("mirrors", () => {
      m.scope("door side", () => v.mirrorArm(v.half[v.half.length - 1]![0], L === PRAGUE ? { board: "routeBlue", ink: "white", text: route } : undefined));
      m.scope("driver side", () => {
        v.sideBox("rubber", 1, 0.36, 1.98, 0.13, 0.24, 0.13, 0.05);
        v.sideBox("rubber", 1, 0.4, 1.9, 0.03, 0.03, 0.1, 0.12);
      });
    });
  });
}

/**
 * The cream of Prague's ends carried back over the roof: at the front to the second window along
 * the cant rail and to the first door's middle on top, at the rear over the last window, a thin
 * skin over the grey roof (assets/tatra-t3/photo-t3m-8029-window-side.jpg).
 */
function t3EndRoofs(t: Tram, mid: Volume, mat: string): void {
  const wide = Math.max(...mid.section.map(([z]) => z));
  const plan = (x: number) => { for (let i = 1; i < mid.plan.length; i++) { const [a, b] = [mid.plan[i - 1]!, mid.plan[i]!]; if (x <= b[0]) return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); } return mid.plan[mid.plan.length - 1]![1]; };
  const y0 = t.fy(3.25);
  const right = mid.section.filter(([z, y]) => z > 0 && y > y0 + 0.01).sort((a, b) => a[1] - b[1]);
  const below = mid.section.filter(([z, y]) => z > 0 && y <= y0 + 0.01).sort((a, b) => b[1] - a[1])[0]!;
  const f = (y0 - below[1]) / (right[0]![1] - below[1]);
  const half: Pt[] = [[below[0] + f * (right[0]![0] - below[0]), y0], ...right];
  const ring = [...half.map(([z, y]): Pt => [-z, y]), ...[...half].reverse()];
  const n = ring.length, N = 5, lift = 0.006;
  t.m.scope("end roofs", () => {
    for (const [name, x, edge, crown] of [["front", mid.plan[mid.plan.length - 1]![0], 2.3, 0.75], ["rear", mid.plan[0]![0], -1.1, -0.55]] as const)
      t.m.scope(name, () => {
        const back = (i: number) => { const k = Math.min(i, n - 1 - i) / (n / 2 - 1); return edge + (crown - edge) * k; };
        const P = (i: number, j: number): [number, number, number] => {
          const [z, y] = ring[i]!, xx = x + Math.sign(edge) * 0.004 - (back(i) * j) / N, k = plan(xx) / wide;
          return [xx, y + lift * (y - 1.6) / 1.45, z * k + Math.sign(z) * lift * 0.9];
        };
        for (let i = 0; i + 1 < n; i++)
          for (let j = 0; j < N; j++) {
            const [a, b, c, d] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
            t.m.facets(mat, [a, b, c, a, c, d], [0, (a[1] + b[1]) / 2 - 2.4, (a[2] + b[2]) / 2]);
          }
        // its edges turned down into the roof
        const down = (p: [number, number, number], i: number): [number, number, number] => [p[0], p[1] - (i % (n - 1) ? 0.015 : 0), p[2] * 0.985];
        for (const j of [0, N])
          for (let i = 0; i + 1 < n; i++) {
            const [a, b] = [P(i, j), P(i + 1, j)];
            t.m.facets(mat, [a, b, down(b, i + 1), a, down(b, i + 1), down(a, i)], [(j ? -1 : 1) * Math.sign(edge), 0, 0]);
          }
        // and its long edges into the sides
        const into = (p: [number, number, number]): [number, number, number] => [p[0], p[1], p[2] - Math.sign(p[2]) * 0.02];
        for (const i of [0, n - 1])
          for (let j = 0; j < N; j++) {
            const [a, b] = [P(i, j), P(i, j + 1)];
            t.m.facets(mat, [a, b, into(b), a, into(b), into(a)], [0, -1, 0]);
          }
      });
  });
}

export function tatraT3(params?: ParamValues): MeshBuilder {
  const { variant, L, F, palette, number, proto } = t3Spec(params);
  if (variant === "variolf") return varioLf(L, palette, number);
  const t = new Tram(palette, T3_MAP);
  const m = t.m;
  const section = proto ? T3X_SECTION : T3_SECTION;
  const body = proto ? T3X_BODY : T3_BODY;
  const doors = t3Doors(F.doors);
  const { main } = t3Bands(L);
  const [front, rear] = proto ? [T3X_FRONT, T3X_REAR] : [T3_FRONT, T3_REAR];
  // the saloon between the ends' surfaces (tatraT3Face.ts), its roof level; the doorways cut
  // through it, so the folding leaves show as they open (doors.ts)
  const mid = { ...t.vol("saloon", section, { plan: saloonPlan(body.plan), bottom: body.bottom }, 0.5 + front.join / T3_MAP.kx, 15.3 - rear.join / T3_MAP.kx, main), openings: t.doorOpenings(1, doors) };
  // the panes in black rubber; the bar of the sliding upper lights in bright metal, or, on the
  // T3R.PV's glued windows, black and higher (a hopper over the top quarter)
  const sash = t.fy(F.glued ? 2.75 : 2.4), bar = F.glued ? "rubber" : L.frame;

  const ends = t3Ends(t, mid, L, front, rear, F.front === "led", variant);
  m.scope("body", () => {
    m.scope("front cab", () => ends.front.draw());
    m.scope("saloon", () => t.volume(mid));
    m.scope("rear cab", () => ends.rear.draw());
  });
  for (const s of sides) m.scope(sideName(s), () => {
    const list = s > 0 ? F.right : T3_LEFT_WINDOWS;
    m.scope("windows", () => t.windows(mid, s, list, { frame: "rubber", glass: L.glass, fw: 0.035 }));
    m.scope("sliding lights", () => list.forEach((b) => {
      const w = t.box(b), xm = (w.x0 + w.x1) / 2;
      t.sidePanel(mid, bar, s, { x0: w.x0 + 0.03, x1: w.x1 - 0.03, y0: sash, y1: sash + 0.045 }, 0.033, 0.009);
      if (!F.glued) t.sidePanel(mid, bar, s, { x0: xm - 0.014, x1: xm + 0.014, y0: sash + 0.045, y1: w.y1 - 0.034 }, 0.03, 0.007);
    }));
    if (s > 0) m.scope("doors", () => t.doors(mid, s, doors, L.door, { frame: "rubber", glass: L.glass, opens: { kind: "fold", leaves: 4 } }));
    m.scope("fleet number", () => t.inscription(mid, s, t.fx(s > 0 ? 7.0 : 4.0), [{ text: number, y: t.fy(1.15), h: 0.16 }], 0.006, L.marking ?? "marking"));
  });
  t3EndFittings(ends, L, F, variant, number);
  if (L.endRoof) t3EndRoofs(t, mid, L.endRoof);

  m.scope("roof equipment", () => {
    m.scope("pantographs", () => m.scope("pantograph", () => {
      if (F.pantograph === "diamond") t.diamond(t.fx(4.75), t.fy(3.4), TRAM_WIRE);
      // the half-pantograph of the rebuilt cars: hinged ahead, the knee forward, the collector over the diamond's place
      else t.singleArm(t.fx(4.3), t.fx(4.85), 1, t.fy(3.4), TRAM_WIRE);
    }));
    const boxes = t3RoofBoxes(F);
    const one = (b: (typeof boxes)[number]) => t.roofBox(b.mat, b.x[0], b.x[1], b.y[0], b.y[1], b.half, b.chamfer);
    for (const b of boxes.filter((b) => b.name !== "vent")) m.scope(b.name, () => one(b));
    m.scope("vents", () => boxes.filter((b) => b.name === "vent").forEach(one));
  });

  m.scope("running gear", () => {
    for (const [i, x] of [4.45, 11.25].entries()) m.scope(`bogie ${i + 1}`, () => t3Bogie(m, t.fx(x), 1.9, TRAM_WHEEL_R, t.fy(0.7)));
    m.scope("couplers", () => {
      t.coupler(1, t.fx(0.9), t.fx(0), t.fy(0.65));
      t.coupler(-1, t.fx(14.9), t.fx(15.7), t.fy(0.65));
    });
  });
  return m;
}

/** The T3 from afar (docs/models/lod.md): the tram adapter of lodTrams.ts fed with the full build's data. */
export function tatraT3Lod(params?: ParamValues): MeshBuilder {
  const { variant, L, F, palette, proto } = t3Spec(params);
  if (variant === "variolf") return varioLfLod(L, palette);
  return tramLod({
    map: T3_MAP, palette: lodPalette(L, palette), section: proto ? T3X_SECTION : T3_LOD_SECTION, body: proto ? T3X_BODY : T3_BODY,
    bodies: [[0.5, 15.3]], cabs: [1.2, 14.45], ...t3Bands(L), glass: [L.glass],
    windows: { right: F.right, left: T3_LEFT_WINDOWS },
    roofBoxes: t3RoofBoxes(F).map((b) => ({ x: b.x, y: b.y, half: b.half, ...(b.optional ? { optional: true } : {}) })),
    bogies: [4.45, 11.25].map((x) => ({ x, wb: 1.9, r: TRAM_WHEEL_R, top: 0.7 })),
  }, 100);
}

// ---------------------------------------------------------------------------
// Vario LF (the T3's low-floor successor by VKV Praha and Pragoimex)
// ---------------------------------------------------------------------------

/**
 * The Vario LF onto its type drawing (assets/tatra-t3/drawing-vario-lf-liberec.png, VKV Praha):
 * a 15.1 m body 2.48 m wide and 3.085 m high, bogie centres 7.5 m apart, in the T3's source
 * units (x 0.5 at the front tip, the T3's x scale) so the T3's lamps, displays and pantograph
 * keep their sizes. The drawing is measured in metres from the front tip (d) and above the rail
 * (h), 58.8 px/m along and 58.5 px/m up; vx, vy and vbox turn them into source units.
 */
export const VARIO_MAP: TramMap = { c: 0.5 + 15.1 / 2 / (14.0 / 14.8), kx: 14.0 / 14.8, ky: 3.085 / 3.4, kz: 2.48 / 2.4, side: 6, end: 4 };
const vx = (d: number) => Math.round((0.5 + d / VARIO_MAP.kx) * 1000) / 1000;
const vy = (h: number) => Math.round((h / VARIO_MAP.ky) * 1000) / 1000;
/** A side box from d0..d1 (metres from the front tip) and h0..h1 (metres above the rail). */
const vbox = (d0: number, d1: number, h0: number, h1: number): PxBox => [vx(d0) * 10, (6 - vy(h1)) * 10, vx(d1) * 10, (6 - vy(h0)) * 10];
const VARIO_END = vx(15.1);

/**
 * The plan of each end (d, half width in metres), traced on the drawing's plan view: the front's
 * bowed face, the rear's blunter one, both reaching the full 2.48 m about 2.45 m back. The
 * measured half widths are scaled to the drawing's 1.233 m full half width (the section's 1.2).
 */
const VARIO_FRONT: Pt[] = [[0, 0.2], [0.051, 0.39], [0.085, 0.587], [0.119, 0.672], [0.187, 0.74], [0.289, 0.808], [0.561, 0.91], [0.901, 0.995], [1.412, 1.08], [1.752, 1.131], [2.432, 1.233]];
const VARIO_REAR: Pt[] = [[0, 0.3], [0.017, 0.417], [0.051, 0.604], [0.085, 0.689], [0.153, 0.765], [0.255, 0.808], [0.595, 0.944], [0.935, 1.012], [1.446, 1.097], [1.786, 1.148], [2.466, 1.233]];
const half = (h: number) => Math.round((h / 1.233) * 1.2 * 1000) / 1000;

/**
 * Plan, roof line and underside. The front: the lower face leaning 0.05 m back from the belt
 * (1.66 m) to the bumper (0.83 m) over an apron to 0.35 m, the windscreen one straight rake
 * 0.8 m back a metre up, from the belt past the mirror to its top at 2.54 m 0.635 m back (the
 * end view's glass); over it the visor with the display juts forward to 0.44 m (drawn as a
 * block in varioLf, since one roof line cannot overhang), the roof rising to 3.085 m 2.1 m back. The middle
 * module over the low floor has its roof 65 mm lower (3.02 m) and carries the equipment. The
 * rear: the lower face leaning 0.07 m back to the bumper, the rear window one straight rake
 * 0.255 m back from the belt to the roof edge at 2.85 m. The
 * underside: the cabs 0.35 m up, the high-floor doors 0.25, the bogie cut-outs 0.76, the low
 * floor between the bogies 0.215 (floor 350 mm, a third of the car).
 */
const VARIO_BODY: SourceVolume = {
  plan: [...VARIO_FRONT.map(([d, h]): Pt => [vx(d), half(h)]), ...[...VARIO_REAR].reverse().map(([d, h]): Pt => [vx(15.1 - d), half(h)])],
  top: ([
    [0, 1.66], [0.051, 1.81], [0.357, 2.19], [0.635, 2.54], [0.7, 2.75], [0.78, 2.9], [0.9, 2.98], [1.07, 3.02], [2.1, 3.085], [5.5, 3.085], [5.56, 3.02], [9.5, 3.02], [9.56, 3.085],
    [12.8, 3.085], [14.0, 3.0], [14.5, 2.97], [14.76, 2.93], [14.845, 2.85], [15.1, 1.66],
  ] as Pt[]).map(([d, h]): Pt => [vx(d), vy(h)]),
  bottom: ([
    [0, 1.55], [0.05, 0.83], [0.15, 0.72], [0.31, 0.35], [0.93, 0.35], [0.95, 0.25], [2.53, 0.25], [2.55, 0.76], [5.03, 0.76], [5.26, 0.215],
    [9.84, 0.215], [10.08, 0.76], [12.47, 0.76], [12.49, 0.25], [14.2, 0.25], [14.22, 0.35], [14.81, 0.35], [14.913, 0.52], [15.032, 0.83], [15.1, 1.55],
  ] as Pt[]).map(([d, h]): Pt => [vx(d), vy(h)]),
};

/**
 * The far view's body: the shell stands on its lowest point all along (lodTrams.ts), so the
 * underside is one level, the high floor's, met by the ends' lower faces.
 */
const VARIO_LOD_BODY: SourceVolume = {
  ...VARIO_BODY,
  bottom: ([[0, 1.55], [0.05, 0.83], [0.31, 0.3], [0.33, 0.25], [14.77, 0.25], [14.81, 0.3], [15.032, 0.83], [15.1, 1.55]] as Pt[]).map(([d, h]): Pt => [vx(d), vy(h)]),
};

/** Doors on the right: front and rear at the high floor (0.35 m step), the middle one at the low floor. */
const VARIO_DOORS: Array<{ box: PxBox; lights: PxBox[] }> = ([[0.96, 2.39, 0.27], [6.86, 8.3, 0.23], [12.76, 14.19, 0.27]] as const).map(([d0, d1, h0]) => {
  const w = (d1 - d0) / 4;
  return {
    box: vbox(d0, d1, h0, 2.54),
    // four leaves, each with an upper and a lower light (the drawing)
    lights: [0, 1, 2, 3].flatMap((i) => [vbox(d0 + i * w + 0.06, d0 + (i + 1) * w - 0.06, 1.72, 2.47), vbox(d0 + i * w + 0.06, d0 + (i + 1) * w - 0.06, 0.62, 1.58)]),
  };
});
/** The windows: 1.69..2.54 m, the low-floor ones down to 1.14 m, a hopper over the top 0.21 m. */
const varioWindows = (list: Array<readonly [number, number, boolean?]>): PxBox[] => list.map(([d0, d1, tall]) => vbox(d0, d1, tall ? 1.14 : 1.69, 2.54));
const VARIO_RIGHT = varioWindows([[2.57, 3.89], [4.01, 5.34], [5.48, 6.7, true], [8.45, 9.68, true], [9.81, 11.14], [11.29, 12.63]]);
const VARIO_LEFT = varioWindows([[1.12, 2.33], [2.51, 3.84], [3.96, 5.29], [5.43, 6.65, true], [6.79, 8.27, true], [8.4, 9.63, true], [9.76, 11.09], [11.21, 12.53], [12.72, 14.03]]);
const VARIO_BOGIES = [vx(3.8), vx(11.3)];

/** The roof boxes (source x, y, half width): the cab's air conditioner and the middle module's equipment. */
const VARIO_ROOF: Array<{ name: string; x: [number, number]; y: [number, number]; half: number; chamfer: number; optional?: boolean }> = [
  { name: "cab air conditioner", x: [vx(0.56), vx(1.31)], y: [vy(2.94), vy(3.23)], half: 0.27, chamfer: 0.05 },
  { name: "equipment box 1", x: [vx(5.92), vx(6.94)], y: [vy(3.0), vy(3.19)], half: 0.55, chamfer: 0.04 },
  { name: "equipment box 2", x: [vx(7.39), vx(7.93)], y: [vy(3.0), vy(3.19)], half: 0.3, chamfer: 0.04, optional: true },
  { name: "equipment box 3", x: [vx(8.49), vx(9.51)], y: [vy(3.0), vy(3.19)], half: 0.55, chamfer: 0.04 },
];

/** The Vario LF's paint bands in source heights: the T3's, with the cab glass on the windscreen's 1.69..2.54 m. */
function varioBands(L: T3Livery): { main: Band[]; cab: Band[] } {
  const { main } = t3Bands(L);
  const cab: Band[] = [[0, 0.85, L.skirt], [0.85, 1.0, L.bumper ?? "bumper"], [1.0, 1.8, L.belt], [1.8, vy(1.69), L.sill ?? L.upper], [vy(1.69), vy(2.54), L.glass], [vy(2.54), 3.25, L.upper], [3.25, 3.6, L.roof]];
  return { main, cab };
}

function varioLf(L: T3Livery, palette: Record<string, MaterialSpec>, number: string): MeshBuilder {
  const t = new Tram(palette, VARIO_MAP);
  const m = t.m;
  const { main } = varioBands(L);
  const mid = { ...t.vol("saloon", T3_SECTION, { ...VARIO_BODY, plan: VARIO_BODY.plan.filter(([x]) => ![1.752, 15.1 - 1.786].some((d) => Math.abs(x - vx(d)) < 1e-6)) }, vx(VARIO_FRONT_END.join), vx(15.1 - VARIO_REAR_END.join), main), openings: t.doorOpenings(1, VARIO_DOORS) };
  const ends = t3Ends(t, mid, L, VARIO_FRONT_END, VARIO_REAR_END, true, "variolf");
  const glazing = { frame: "rubber", glass: L.glass, sash: vy(2.33) };

  m.scope("body", () => {
    m.scope("front cab", () => ends.front.draw());
    m.scope("saloon", () => t.volume(mid));
    m.scope("rear cab", () => ends.rear.draw());
  });
  for (const s of sides) m.scope(sideName(s), () => {
    m.scope("windows", () => t.windows(mid, s, s > 0 ? VARIO_RIGHT : VARIO_LEFT, glazing));
    if (s > 0) m.scope("doors", () => t.doors(mid, s, VARIO_DOORS, L.door, { frame: "rubber", glass: L.glass, opens: { kind: "fold", leaves: 4 } }));
    m.scope("fleet number", () => t.inscription(mid, s, t.fx(vx(s > 0 ? 3.2 : 1.7)), [{ text: number, y: 1.04, h: 0.16 }], 0.006, L.marking ?? "marking"));
  });
  t3EndFittings(ends, L, T3_FITTINGS.variolf, "variolf", number);

  m.scope("roof equipment", () => {
    // the half-pantograph over the front bogie, its knee forward (the drawing)
    m.scope("pantographs", () => m.scope("pantograph", () => t.singleArm(t.fx(vx(3.3)), t.fx(vx(3.82)), 1, t.fy(vy(3.085)), TRAM_WIRE)));
    for (const b of VARIO_ROOF) m.scope(b.name, () => t.roofBox("roofBox", b.x[0], b.x[1], b.y[0], b.y[1], b.half, b.chamfer));
  });

  m.scope("running gear", () => {
    for (const [i, x] of VARIO_BOGIES.entries()) m.scope(`bogie ${i + 1}`, () => t3Bogie(m, t.fx(x), 1.9, TRAM_WHEEL_R, t.fy(0.7)));
    m.scope("couplers", () => {
      t.coupler(1, t.fx(vx(0.4)), t.fx(vx(-0.55)), 0.55);
      t.coupler(-1, t.fx(vx(14.7)), t.fx(vx(15.65)), 0.55);
    });
  });
  return m;
}

/** The Vario LF from afar: the tram adapter fed with the full build's data. */
function varioLfLod(L: T3Livery, palette: Record<string, MaterialSpec>): MeshBuilder {
  const { main, cab } = varioBands(L);
  return tramLod({
    map: VARIO_MAP, palette: lodPalette(L, palette), section: T3_LOD_SECTION, body: VARIO_LOD_BODY,
    bodies: [[0.5, VARIO_END]], cabs: [vx(0.93), vx(14.22)], main, cab, glass: [L.glass],
    windows: { right: VARIO_RIGHT, left: VARIO_LEFT },
    roofBoxes: VARIO_ROOF.map((b) => ({ x: b.x, y: b.y, half: b.half, ...(b.optional ? { optional: true } : {}) })),
    bogies: VARIO_BOGIES.map((x) => ({ x, wb: 1.9, r: TRAM_WHEEL_R, top: 0.7 })),
  }, 100);
}

// ---------------------------------------------------------------------------
// Tatra T6A5
// ---------------------------------------------------------------------------

/**
 * tram_ckd_t6 (16 by 6 m side canvas) onto the published 14.7 m body, 2.5 m
 * width and 3.165 m body height (assets/tatra-t6/SOURCES.md).
 */
export const T6_MAP: TramMap = { c: 8.0, kx: 14.7 / 15.2, ky: 3.165 / 3.5, kz: 2.5 / 2.4, side: 6, end: 6 };

/** Upright sides to the cornice, then the roof's shallow camber to a flat top. */
const T6_SECTION: Pt[] = [[-1.2, 0], [1.2, 0], [1.2, 3.32], [1.08, 3.41], [0.75, 3.5], [-0.75, 3.5], [-1.08, 3.41], [-1.2, 3.32]];
/** The ends (tatraAngularFace.ts), measured on 8601, 8652 and 8745 (assets/tatra-t6/SOURCES.md, "The ends"). */
const T6_END: AngularShape = {
  join: 0.795, tip: 0.79, glass: [1.67, 2.9], crease: 1.43, rake: 0.3, chin: 0.06, bumper: [0.68, 0.81], skirt: [0.24, 0.29],
  belt: [1.26, 1.42], sideBelt: [1.37, 1.53], beltFoot: 0.63, cornice: 2.93,
};
/** The plan: the cab sides narrow to the face, the first and last bay more gently; the kinks stand at the ends' joins and behind the end doors. */
const T6_BODY: SourceVolume = {
  plan: [[0.4, 0.758], [1.222, 1.01], [3.24, 1.2], [12.85, 1.2], [14.778, 1.01], [15.6, 0.758]],
  bottom: [[0.4, 0.4], [3.1, 0.4], [3.4, 0.7], [5.6, 0.7], [5.9, 0.4], [9.8, 0.4], [10.1, 0.7], [12.3, 0.7], [12.6, 0.4], [15.6, 0.4]],
};
/** The far view's: one volume, so its elevation leans the faces. */
const T6_LOD_BODY: SourceVolume = {
  ...T6_BODY,
  top: [[0.4, 1.58], [0.71, 3.21], [0.72, 3.32], [1.2, 3.5], [14.8, 3.5], [15.28, 3.32], [15.29, 3.21], [15.6, 1.58]],
  bottom: [[0.4, 0.75], [0.65, 0.7], [0.7, 0.4], [15.3, 0.4], [15.35, 0.7], [15.6, 0.75]],
};
/** The fleet number: Prague's 8745 (assets/tatra-t6/photo-tatra-t6a5-8745-dp-praha-28134245817.jpg). */
export const T6_NUMBER = "8745";

/** The door side's windows; the second one, an emergency exit, has no opening lights. */
const T6_RIGHT_WINDOWS: PxBox[] = [[32.6, 28, 50.4, 42], [51.6, 28, 70.4, 42], [89.6, 28, 107.8, 42], [108.6, 28, 128.4, 42]];
/** Six on the blind side (photo-t6a5-pair-three-quarter.jpg, photo-praha-kobylisy-tramvaj-t6a5.jpg); the drawing has seven. */
const T6_LEFT_WINDOWS: PxBox[] = [[13.4, 28, 32.2, 42], ...[0, 1, 2, 3].map((i): PxBox => [33.4 + 23.55 * i, 28, 55.75 + 23.55 * i, 42]), [128.8, 28, 146.6, 42]];
/** Three two-leaf plug doors (z_inc), a tall narrow light per leaf. */
const T6_DOORS: Array<{ box: PxBox; lights: PxBox[] }> = [14, 72, 130].map((u) => ({
  box: [u, 31, u + 17, 56],
  lights: [[u + 2.4, 32.7, u + 6.6, 47.2], [u + 10.4, 32.7, u + 14.6, 47.2]],
}));

const T6_PALETTE = { ...ANGULAR_PALETTE, white: { color: "#eceeec", roughness: 0.5 }, red: { color: "#d8232a", roughness: 0.5 }, band: { color: "#4a4c4d", roughness: 0.6 }, doorDark: { color: "#636567", roughness: 0.55 }, pantograph: { color: "#cf8d2a", roughness: 0.55 } };
const T6_PAINT: AngularPaint = { skirt: "white", belt: "red", line: "white", surround: "band", post: "band", cornice: "white", roof: "roof" };
// the red belt 0.63..1.37 m, the white line to 1.53, the grey window band, the white cornice, the roof
const T6_MAIN: Band[] = [[0, 0.697, "white"], [0.697, 1.515, "red"], [1.515, 1.692, "white"], [1.692, 3.24, "band"], [3.24, 3.32, "white"], [3.32, 3.9, "roof"]];
const T6_CAB: Band[] = [[0, 0.752, "white"], [0.752, 0.896, "bumperGrey"], [0.896, 1.42, "red"], [1.42, 1.6, "white"], [1.6, 1.85, "band"], [1.85, 3.21, "glass"], [3.21, 3.32, "white"], [3.32, 3.9, "roof"]];

/** The slatted vents low in the red belt: a panel and its slats on side s, centred at source x `at`. */
function louvre(t: Tram, v: Volume, s: number, at: number, y0: number, y1: number, half = 0.13): void {
  const x = t.fx(at), n = 5, p = (y1 - y0) / n;
  for (let i = 0; i < n; i++) t.sidePanel(v, "slat", s, { x0: x - half, x1: x + half, y0: y0 + i * p, y1: y0 + i * p + 0.4 * p }, 0.006, 0.004);
}

/** A threshold just behind the foot of each closed leaf, so no light shows along its lower edge. */
function sills(t: Tram, v: Volume, s: number, list: Array<{ box: PxBox }>): void {
  for (const { box } of list) { const b = t.box(box); t.sidePanel(v, "seam", s, { x0: b.x0 + 0.04, x1: b.x1 - 0.04, y0: b.y0 - 0.001, y1: b.y0 + 0.05 }, 0.004, 0.03); }
}

export function tatraT6(): MeshBuilder {
  const t = new Tram({ ...T6_PALETTE, slat: { color: "#8e151b", roughness: 0.7 } }, T6_MAP);
  const m = t.m;
  // the saloon between the ends' surfaces; its doorways cut, so the open plug doors show the interior (doors.ts)
  const mid = { ...t.vol("saloon", T6_SECTION, T6_BODY, 1.222, 14.778, T6_MAIN), openings: t.doorOpenings(1, T6_DOORS) };
  const tip = (T6_MAP.kx * 15.2) / 2;
  const ends = { front: new AngularEnd(m, 1, tip, mid, T6_END, T6_PAINT), rear: new AngularEnd(m, -1, tip, mid, T6_END, T6_PAINT) };
  m.scope("body", () => {
    m.scope("front cab", () => ends.front.draw());
    m.scope("saloon", () => t.volume(mid));
    m.scope("rear cab", () => ends.rear.draw());
  });
  for (const s of sides) m.scope(sideName(s), () => {
    const list = s > 0 ? T6_RIGHT_WINDOWS : T6_LEFT_WINDOWS;
    m.scope("windows", () => t.windows(mid, s, list, { frame: "frame", fw: 0.025, round: 0.09 }));
    m.scope("opening lights", () => list.forEach((b, i) => {
      if (s > 0 && i === 1) return;
      const w = t.box(b), xm = (w.x0 + w.x1) / 2;
      t.sidePanel(mid, "frame", s, { x0: w.x0 + 0.02, x1: w.x1 - 0.02, y0: 2.59, y1: 2.62 }, 0.031, 0.008);
      t.sidePanel(mid, "frame", s, { x0: xm - 0.014, x1: xm + 0.014, y0: 2.62, y1: w.y1 - 0.024 }, 0.029, 0.006);
    }));
    if (s > 0) m.scope("doors", () => t.doors(mid, s, T6_DOORS, "doorDark", { frame: "rubber", round: 0.09, opens: { kind: "plug", leaves: 2 } }));
    if (s > 0) m.scope("sills", () => sills(t, mid, s, T6_DOORS));
    m.scope("fleet number", () => t.inscription(mid, s, t.fx(s > 0 ? 3.75 : 3.95), [{ text: T6_NUMBER, y: 1.08, h: 0.16 }], 0.006, "numberGold"));
    m.scope("vents", () => { for (const x of s > 0 ? [4.6, 9.4] : [5.4, 9.2, 13.4]) louvre(t, mid, s, x, 0.86, 1.22); });
  });
  for (const e of [1, -1] as const) m.scope(endName(e), () => {
    const v = e > 0 ? ends.front : ends.rear;
    m.scope("bumper", () => v.bumper("bumperGrey"));
    m.scope("cab windows", () => v.sideBars("frame"));
    m.scope("lamps", () => {
      for (const sg of [-1, 1]) m.scope(sg < 0 ? "left" : "right", () => {
        if (e > 0) return v.headlight(sg * 0.57, 1.05, 0.095, "lampHead");
        // the rear's pair of oblong lamps
        v.plate("bumperGrey", sg * 0.57, 1.02, 0.21, 0.1, 0.012, 0.03);
        v.plate("lampClear", sg * 0.57, 1.02, 0.18, 0.07, 0.02, 0.012);
      });
    });
    // the upright cluster on each cab side: amber over clear at the front, amber over red at the
    // rear; and the repeater in a window pier of each side
    m.scope("indicators", () => {
      for (const sg of [-1, 1]) m.scope(sg * e < 0 ? "right side" : "left side", () => {
        v.cluster(sg, 0.22, 1.21, e > 0 ? ["lampAmber", "lampClear"] : ["lampAmber", "lampRed"]);
        if (e > 0) { const x = t.fx(sg < 0 ? 5.1 : 5.635); t.sideLamp(mid, -sg, { x0: x - 0.035, x1: x + 0.035, y0: 1.95, y1: 2.08 }); }
      });
    });
    if (e < 0) m.scope("reflectors", () => { for (const sg of [-1, 1]) v.bumperDisc("reflector", sg * 0.56, 0.042); });
    m.scope("fleet number", () => v.text("numberGold", T6_NUMBER, 0, 0.98, 0.155));
    if (e < 0) return;
    m.scope("maker's plate", () => v.text("darkGrey", "CKD", 0.52, 1.305, 0.07));
    m.scope("destination", () => {
      v.plate("signGlass", 0, 2.75, 1.22, 0.25, 0.008, 0.01);
      v.text("ledYellow", "1", -0.5, 2.67, 0.17, 0.014);
      v.text("ledYellow", "PETRINY", 0.1, 2.69, 0.12, 0.014);
    });
    m.scope("wipers", () => v.wiper([0.06, 1.54], [0.44, 2.13], 0.6));
    m.scope("mirrors", () => v.mirrors("rubber", "white", 0.795));
  });
  m.scope("roof equipment", () => {
    m.scope("pantographs", () => m.scope("pantograph", () => t.singleArm(t.fx(4.9), t.fx(4.4), -1, t.fy(3.5), TRAM_WIRE)));
    m.scope("equipment box", () => roofCover(m, "coverGrey", t.fx(12.4), t.fx(8.9), 3.15, 3.44, 0.72, 0.18, 6));
    m.scope("vents", () => {
      m.scope("front", () => roofCover(m, "coverGrey", t.fx(2.75), t.fx(1.55), 3.15, 3.29, 0.5, 0.05));
      m.scope("rear", () => roofCover(m, "coverLight", t.fx(13.15), t.fx(12.85), 3.15, 3.38, 0.48, 0.07));
    });
  });
  m.scope("running gear", () => {
    for (const [i, x] of [4.5, 11.2].entries()) m.scope(`bogie ${i + 1}`, () => t3Bogie(m, t.fx(x), 1.9, TRAM_WHEEL_R, t.fy(0.7)));
    m.scope("couplers", () => {
      for (const e of [1, -1] as const) {
        const v = e > 0 ? ends.front : ends.rear, X = (d: number) => e * (tip - d);
        t.coupler(e, X(0.5), X(-0.387), 0.47);
        // the coupler's head and the cable drum over it
        const box = (mat: string, d0: number, d1: number, y0: number, y1: number, hz: number) => m.slab(mat, [[X(d0), y0, -hz], [X(d0), y1, -hz], [X(d0), y1, hz], [X(d0), y0, hz]], [X(d1) - X(d0), 0, 0]);
        m.scope("head", () => box("bogie", -0.36, -0.06, 0.34, 0.6, 0.23));
        m.scope("drum", () => { const g = ngon(10, 0.075, 0, X(-0.12), 0.75); m.sweep("rubber", "z", g, -0.27, g, 0.27); });
        m.scope("pilot", () => v.pilot(0.3));
      }
    });
  });
  return m;
}

/** The T6A5 from afar (lodTrams.ts). */
export function tatraT6Lod(): MeshBuilder {
  return tramLod({
    map: T6_MAP, palette: T6_PALETTE, section: [[-1.2, 0], [1.2, 0], [1.2, 3.32], [0.75, 3.5], [-0.75, 3.5], [-1.2, 3.32]], body: T6_LOD_BODY,
    bodies: [[0.4, 15.6]], cabs: [1.222, 14.778], main: T6_MAIN, cab: T6_CAB, glass: ["glass"],
    windows: { right: T6_RIGHT_WINDOWS, left: T6_LEFT_WINDOWS },
    roofBoxes: [{ x: [8.9, 12.4], y: [3.48, 3.8], half: 0.7 }, { x: [1.55, 2.75], y: [3.48, 3.64], half: 0.5, optional: true }],
    bogies: [4.5, 11.2].map((x) => ({ x, wb: 1.9, r: TRAM_WHEEL_R, top: 0.7 })),
  }, 100);
}

// ---------------------------------------------------------------------------
// Tatra KT8D5: three sections on two end bogies and two bogies under the joints
// ---------------------------------------------------------------------------

export type Kt8Livery = "redWhite" | "red" | "modern";

export const KT8_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  values: [
    { value: "redWhite", title: "Red and white" },
    { value: "red", title: "All red" },
    { value: "modern", title: "Modern" },
  ],
  default: "redWhite",
}];

/**
 * tram_ckd_kt8 (29 by 6 m side canvas) onto the published 30.3 m length over
 * the bodies, 2.48 m width and 3.145 m height (assets/tatra-kt8/SOURCES.md).
 */
export const KT8_MAP: TramMap = { c: 14.15, kx: 30.3 / 27.3, ky: 3.145 / 3.4, kz: 2.48 / 2.4, side: 6, end: 4 };

const KT8_SECTION: Pt[] = [[-1.2, 0], [1.2, 0], [1.2, 3.2], [1.1, 3.3], [0.9, 3.4], [-0.9, 3.4], [-1.1, 3.3], [-1.2, 3.2]];
/** The three bodies (source x), front first, and their profiles from the XML. */
export const KT8_BODIES: Array<[number, number]> = [[0.5, 10.5], [11.2, 17.1], [17.8, 27.8]];
/** The ends (tatraAngularFace.ts): the T6A5's face on the KT8D5's body, measured on 9048, 9003 and 1512 (assets/tatra-kt8/SOURCES.md, "The ends"). */
const KT8_END: AngularShape = {
  join: 0.9, tip: 0.79, glass: [1.66, 2.87], crease: 1.42, rake: 0.3, chin: 0.06, bumper: [0.68, 0.81], skirt: [0.13, 0.2],
  belt: [1.25, 1.41], sideBelt: [1.53, 1.69], beltFoot: 0.66, cornice: 2.89,
};
const KT8_JOIN = 0.9 / KT8_MAP.kx;
const KT8_BODY: SourceVolume = {
  plan: [[0.5, 0.7645], [0.5 + KT8_JOIN, 1.045], [2.92, 1.2], [25.38, 1.2], [27.8 - KT8_JOIN, 1.045], [27.8, 0.7645]],
  bottom: [[0.5, 0.4], [3.1, 0.4], [3.4, 0.7], [5.6, 0.7], [5.9, 0.4], [9.4, 0.4], [9.7, 0.7], [11.9, 0.7], [12.2, 0.4], [16.0, 0.4], [16.3, 0.7],
    [18.5, 0.7], [18.8, 0.4], [22.4, 0.4], [22.7, 0.7], [24.9, 0.7], [25.2, 0.4], [27.8, 0.4]],
};
/** The far view's: one volume a section, so its elevation leans the faces. */
const KT8_LOD_BODY: SourceVolume = {
  ...KT8_BODY,
  top: [[0.5, 1.54], [0.77, 3.1], [0.78, 3.2], [1.2, 3.4], [27.1, 3.4], [27.52, 3.2], [27.53, 3.1], [27.8, 1.54]],
};
/** The bogies (source x): one under each outer section, two under the middle one at the joints. */
export const KT8_BOGIES = [4.45, 10.85, 17.35, 23.85];
/** Prague's 9009 (photo-kt8d5-9009-door-side.jpg); the red and white livery wears Ostrava's 1512 (photo-ostrava-tatra-kt8d5-1992.jpg). */
export const KT8_NUMBER = "9009";

/** Both sides alike (the native z_inc and z_dec agree): five doors, the outer two narrower. */
const KT8_DOORS: Array<{ box: PxBox; lights: PxBox[] }> = [
  { u: 16, n: 3 }, { u: 66, n: 4 }, { u: 133, n: 4 }, { u: 199, n: 4 }, { u: 254, n: 3 },
].map(({ u, n }) => ({ box: [u, 30, u + 4 * n + 1, 56], lights: Array.from({ length: n }, (_, k): PxBox[] => [[u + 1.2 + 4 * k, 31.1, u + 3.8 + 4 * k, 41], [u + 1.2 + 4 * k, 42, u + 3.8 + 4 * k, 52.1]]).flat() }));
const KT8_WINDOWS: PxBox[] = [[34, 30, 48, 41], [49, 30, 63, 41], [85, 30, 99, 41], [117, 30, 131, 41], [152, 30, 166, 41], [183, 30, 197, 41], [219, 30, 233, 41], [234, 30, 248, 41]];

interface Kt8Paint {
  skirt: string;
  belt: string;
  /** The line over the belt, the window band and the cornice under the roof. */
  line: string;
  band: string;
  cornice: string;
  door: string;
  frame: string;
  /** The belt's top on the face, where the livery's stands higher than Prague's (m). */
  faceBelt?: number;
  number: string;
  marking: string;
  /** The route box over the cab: the box and its number's ink. */
  routeBox: string;
  route: string;
  /** The smooth equipment covers. */
  cover: string;
  /** The destination board behind the windscreen's head. */
  board?: string;
  mirrors: string;
  pantograph: string;
  colors: Record<string, string>;
}

/** The delivery livery (Ostrava 1512, 1992), an all red car (vlakosimdb tram_ckd_kt8#2) and Prague's grey window band (9009). */
const KT8_LIVERIES: Record<Kt8Livery, Kt8Paint> = {
  redWhite: {
    skirt: "cream", belt: "red", line: "cream", band: "cream", cornice: "cream", door: "cream", frame: "rubber", faceBelt: 1.39, number: "1512", marking: "cream", routeBox: "coverGrey", route: "2", cover: "coverMid", board: "VYSKOVICE",
    mirrors: "coverLight", pantograph: "#a8472c", colors: { cream: "#e8e2cd", red: "#c42b25", slat: "#7e1a17" },
  },
  red: {
    skirt: "red", belt: "red", line: "red", band: "red", cornice: "red", door: "red", frame: "darkRed", number: KT8_NUMBER, marking: "white", routeBox: "darkRed", route: "1", cover: "coverMid",
    mirrors: "rubber", pantograph: "#d9a21f", colors: { red: "#cd1f27", darkRed: "#7e1015", slat: "#7e1015" },
  },
  modern: {
    skirt: "white", belt: "red", line: "white", band: "band", cornice: "white", door: "doorDark", frame: "rubber", number: KT8_NUMBER, marking: "numberGold", routeBox: "coverGrey", route: "1", cover: "coverGrey",
    mirrors: "rubber", pantograph: "#d9a21f", colors: { white: "#eceeec", red: "#d8232a", band: "#4a4c4d", doorDark: "#636567", slat: "#8e151b" },
  },
};

const kt8Palette = (P: Kt8Paint) => ({ ...ANGULAR_PALETTE, ...colors(P.colors), pantograph: { color: P.pantograph, roughness: 0.55 }, coverMid: { color: "#868b8d", roughness: 0.6 }, routeInk: { color: "#23366e", roughness: 0.6 } });

/** The KT8D5's paint bands in source heights: the belt 0.91..1.53 m, the line to 1.69, the window band, the cornice. */
function kt8Bands(P: Kt8Paint): { main: Band[]; cab: Band[] } {
  const y = (h: number) => h / KT8_MAP.ky;
  const top = P.faceBelt ?? KT8_END.belt[0];
  return {
    main: P.band === P.line ? [[0, y(0.91), P.skirt], [y(0.91), y(1.53), P.belt], [y(1.53), 3.2, P.band], [3.2, 3.6, "roof"]]
      : [[0, y(0.91), P.skirt], [y(0.91), y(1.53), P.belt], [y(1.53), y(1.69), P.line], [y(1.69), y(2.9), P.band], [y(2.9), 3.2, P.cornice], [3.2, 3.6, "roof"]],
    cab: [[0, y(0.68), P.skirt], [y(0.68), y(0.81), "bumperGrey"], [y(0.81), y(top), P.belt], [y(top), y(1.41), P.line], [y(1.41), y(1.66), P.band], [y(1.66), y(2.87), "glass"], [y(2.87), 3.2, P.cornice], [3.2, 3.6, "roof"]],
  };
}

/** The KT8D5's joints: the hinge height (source), the bellows' outline (Factory) and folds, the bend limit. */
function kt8Joint(t: Tram) {
  const hw = 1.12 * KT8_MAP.kz;
  return {
    hingeY: 0.9,
    profile: [[-hw, t.fy(0.75)], [hw, t.fy(0.75)], [hw, t.fy(3.15)], [hw - 0.2, t.fy(3.3)], [-hw + 0.2, t.fy(3.3)], [-hw, t.fy(3.15)]] as Array<[number, number]>,
    folds: 4,
    depth: 0.045,
    maxBendDeg: 40,
  };
}

export function tatraKt8(params?: ParamValues): MeshBuilder {
  const livery = resolveParams(KT8_PARAMS, params).livery as Kt8Livery;
  const P = KT8_LIVERIES[livery];
  const t = new Tram(kt8Palette(P), KT8_MAP);
  const m = t.m;
  const { main } = kt8Bands(P);
  const ranges = KT8_BODIES;
  const inside = (x: number, [a, b]: [number, number]) => x >= a - 0.05 && x <= b + 0.05;
  const shape: AngularShape = P.faceBelt ? { ...KT8_END, belt: [P.faceBelt, KT8_END.belt[1]] } : KT8_END;
  const paint: AngularPaint = { skirt: P.skirt, belt: P.belt, line: P.line, surround: P.band, post: P.band === "band" ? "band" : "darkGrey", cornice: P.cornice, roof: "roof" };
  const sectionDraw = (i: number) => () => {
    const [a, b] = ranges[i]!;
    const e = i === 0 ? 1 : i === 2 ? -1 : 0;
    const own = (bx: PxBox) => inside(bx[0] / 10, [a, b]) && inside(bx[2] / 10, [a, b]);
    // the saloon's doorways on both sides, so the folding leaves show as they open (doors.ts)
    const mine = KT8_DOORS.filter((d) => own(d.box));
    const saloon = {
      ...t.vol("saloon", KT8_SECTION, KT8_BODY, e > 0 ? a + KT8_JOIN : a, e < 0 ? b - KT8_JOIN : b, main),
      openings: [...t.doorOpenings(1, mine), ...t.doorOpenings(-1, mine)],
    };
    const end = e ? new AngularEnd(m, e as 1 | -1, e * t.fx(e > 0 ? a : b), saloon, shape, paint) : undefined;
    m.scope("body", () => {
      if (end && e > 0) m.scope("front cab", () => end.draw());
      m.scope("saloon", () => t.volume(saloon));
      if (end && e < 0) m.scope("rear cab", () => end.draw());
    });
    for (const s of sides) m.scope(sideName(s), () => {
      const list = KT8_WINDOWS.filter(own);
      m.scope("windows", () => t.windows(saloon, s, list, { frame: "rubber", fw: 0.025, round: 0.08 }));
      m.scope("opening lights", () => list.forEach((bx) => {
        const w = t.box(bx);
        t.sidePanel(saloon, "frame", s, { x0: w.x0 + 0.03, x1: w.x1 - 0.03, y0: 2.4, y1: 2.43 }, 0.031, 0.008);
      }));
      m.scope("doors", () => t.doors(saloon, s, mine, P.door, { frame: P.frame, opens: (d) => ({ kind: "fold", leaves: d.lights.length === 6 ? 3 : 4 }) }));
      m.scope("sills", () => sills(t, saloon, s, mine));
      // a side repeater in the pier between the outer sections' two windows
      if (i !== 1) m.scope("indicator", () => {
        const x = t.fx(i === 0 ? 4.85 : 23.35);
        t.sideLamp(saloon, s, { x0: x - 0.035, x1: x + 0.035, y0: 2.0, y1: 2.13 });
      });
      m.scope("fleet number", () => {
        // Ostrava's stands on the middle section, Prague's by the end doors
        if (livery === "redWhite" ? i === 1 : i !== 1) t.inscription(saloon, s, t.fx([3.45, 15.9, 24.95][i]!), [{ text: P.number, y: livery === "redWhite" ? 1.15 : 1.27, h: livery === "redWhite" ? 0.11 : 0.18 }], 0.006, P.marking);
      });
      m.scope("vents", () => { for (const x of [[4.3], [12.6], [19.0, 24.1]][i]!) louvre(t, saloon, s, x, 1.08, 1.32); });
    });
    if (end) m.scope(endName(e), () => {
      m.scope("bumper", () => end.bumper("bumperGrey", 0.09));
      m.scope("cab windows", () => end.sideBars("frame"));
      m.scope("lamps", () => {
        for (const sg of [-1, 1]) m.scope(sg < 0 ? "left" : "right", () => end.headlight(sg * 0.57, 1.04, 0.095, e > 0 ? "lampHead" : "lampClear"));
      });
      // the lamp column on each cab side: amber, clear, red
      m.scope("indicators", () => {
        for (const sg of [-1, 1]) m.scope(sg * e < 0 ? "right side" : "left side", () => end.cluster(sg, 0.12, 1.31, ["lampAmber", "lampClear", e > 0 ? "reflector" : "lampRed"]));
      });
      m.scope("reflectors", () => { for (const sg of [-1, 1]) end.bumperDisc("reflector", sg * 0.56, 0.045); });
      m.scope("fleet number", () => end.text(P.marking, P.number, 0, livery === "redWhite" ? 1.03 : 1.01, livery === "redWhite" ? 0.12 : 0.15));
      if (livery === "modern") m.scope("maker's plate", () => end.text("darkGrey", "CKD", 0.42, 1.295, 0.07));
      if (P.board) m.scope("destination", () => {
        end.plate("white", 0, 2.73, 0.72, 0.16, 0.008, 0.01);
        end.text("marking", P.board!, 0, 2.695, 0.075, 0.014);
      });
      m.scope("wipers", () => {
        for (const lat of [-0.38, 0.38]) end.wiper([lat, 1.55], [lat - 0.1, 1.95], 0.5);
      });
      m.scope("mirrors", () => end.mirrors(P.mirrors, "white", livery === "modern" ? 0.6 : undefined));
      m.scope("coupler", () => t.coupler(e, t.fx(e > 0 ? 0.9 : 27.4), t.fx(e > 0 ? 0 : 28.3), t.fy(0.6)));
      m.scope("pilot", () => end.pilot(0.3));
    });
    // the lit number box over the cab, at the viewer's left of each end
    const routeBox = () => m.scope("route box", () => {
      const X = (d: number) => e * (e * t.fx(e > 0 ? a : b) - d), z = e * 0.5;
      m.scope("box", () => m.box(P.routeBox, X(0.95), z, 0.4, 0.58, 3.1, 3.62));
      for (const [k, x] of [[1, X(0.75)], [-1, X(1.15)]] as const) m.scope(k > 0 ? "front" : "back", () => {
        const q = k * e;
        m.slab("white", [[x + q * 0.008, 3.2, z - 0.23], [x + q * 0.008, 3.56, z - 0.23], [x + q * 0.008, 3.56, z + 0.23], [x + q * 0.008, 3.2, z + 0.23]], [-q * 0.02, 0, 0]);
        m.facets("routeInk", strokeText(P.route, -strokeWidth(P.route, 0.15, 0.04) / 2, 3.25, 0.26, 0.15, 0.04, false, 0.045).map(([u, v]): [number, number, number] => [x + q * 0.013, v, z - q * u]), [q, 0, 0]);
      });
      for (const g of [-1, 1]) m.scope(g > 0 ? "left" : "right", () => {
        const x = X(0.95), zs = z + g * 0.29;
        m.slab("white", [[x - 0.15, 3.2, zs + g * 0.008], [x - 0.15, 3.56, zs + g * 0.008], [x + 0.15, 3.56, zs + g * 0.008], [x + 0.15, 3.2, zs + g * 0.008]], [0, 0, -g * 0.02]);
        m.facets("routeInk", strokeText(P.route, -strokeWidth(P.route, 0.13, 0.04) / 2, 3.25, 0.26, 0.13, 0.04, false, 0.04).map(([u, v]): [number, number, number] => [x + g * u, v, zs + g * 0.013]), [0, 0, g]);
      });
    });
    m.scope("roof equipment", () => {
      if (i === 0) {
        m.scope("pantographs", () => m.scope("pantograph", () => t.diamond(t.fx(3.75), t.fy(3.4), TRAM_WIRE)));
        m.scope("equipment box", () => roofCover(m, P.cover, t.fx(10.3), t.fx(5.8), 3.13, 3.43, 0.75, 0.2));
        routeBox();
      }
      // the ribbed resistor cover along the middle section
      if (i === 1) m.scope("resistor box", () => roofCover(m, "coverGrey", t.fx(16.9), t.fx(12.0), 3.13, 3.45, 0.7, 0.14, 16));
      if (i === 2) {
        // the second collector, folded down (one raised per tram)
        m.scope("pantographs", () => m.scope("pantograph (folded)", () => t.diamond(t.fx(24.55), t.fy(3.4), t.fy(3.4) + 0.62, { folded: true })));
        m.scope("equipment box", () => roofCover(m, P.cover, t.fx(22.5), t.fx(18), 3.13, 3.43, 0.75, 0.2));
        routeBox();
      }
    });
    m.scope("running gear", () => {
      KT8_BOGIES.forEach((x, k) => {
        const own = i === 1 ? k === 1 || k === 2 : i === 0 ? k === 0 : k === 3;
        // the middle section draws the two bogies under the joints, each carrying both its neighbours
        const carries = k === 1 ? [0, 1] : k === 2 ? [1, 2] : undefined;
        if (own) m.scope(`bogie ${k + 1}`, () => m.bogie(() => t3Bogie(m, t.fx(x), 1.9, TRAM_WHEEL_R, t.fy(0.7)), carries ? { sections: carries } : {}));
      });
    });
  };
  const sections = ranges.map(([a, b], i) => ({ x0: t.fx(b), x1: t.fx(a), draw: sectionDraw(i) }));
  const joint = kt8Joint(t);
  articulate(t, sections, t.fy(joint.hingeY), joint, joint.maxBendDeg);
  return m;
}

/** The KT8D5 from afar (lodTrams.ts): three sections and two bellows, as the full rig. */
export function tatraKt8Lod(params?: ParamValues): MeshBuilder {
  const livery = resolveParams(KT8_PARAMS, params).livery as Kt8Livery;
  const P = KT8_LIVERIES[livery];
  return tramLod({
    map: KT8_MAP, palette: kt8Palette(P), section: KT8_SECTION, body: KT8_LOD_BODY,
    bodies: KT8_BODIES, cabs: [0.5 + KT8_JOIN, 27.8 - KT8_JOIN], ...kt8Bands(P), glass: ["glass"],
    windows: { right: KT8_WINDOWS, left: KT8_WINDOWS },
    roofBoxes: [
      { x: [5.8, 10.3], y: [3.38, 3.7], half: 0.7 },
      { x: [12.0, 16.9], y: [3.38, 3.72], half: 0.65 },
      { x: [18, 22.5], y: [3.38, 3.7], half: 0.7 },
      ...([[1.1, 1.6], [26.7, 27.2]] as const).map(([a, b]) => ({ x: [a, b] as [number, number], y: [3.38, 3.8] as [number, number], half: 0.3, optional: true })),
    ],
    // the two bogies under the joints ride with the middle section, as in full detail
    bogies: KT8_BOGIES.map((x, k) => ({ x, wb: 1.9, r: TRAM_WHEEL_R, top: 0.7, section: k === 0 ? 0 : k === 3 ? 2 : 1 })),
    joint: kt8Joint(new Tram({}, KT8_MAP)),
  }, 300);
}

// ---------------------------------------------------------------------------
// Tatra KT4: two sections, each on one bogie, joined by a short bellows
// ---------------------------------------------------------------------------

/**
 * tram_ckd_kt4 (22 by 4 m side canvas) onto the published 18.11 m body, 2.2 m
 * width and 3.1 m height (assets/tatra-kt4/SOURCES.md).
 */
export const KT4_MAP: TramMap = { c: 11.1, kx: 18.11 / 21.2, ky: 3.1 / 3.25, kz: 1, side: 4, end: 4 };

/** The XML section: sides bulging to 1.1 m at the belt, a pitched roof cut flat at 3.2 m. */
const KT4_SECTION: Pt[] = [[-1, 0.3], [1, 0.3], [1.1, 1.7], [0.9, 3.1], [0.2, 3.5], [-0.2, 3.5], [-0.9, 3.1], [-1.1, 1.7]];
export const KT4_BODIES: Array<[number, number]> = [[0.5, 10.6], [11.5, 21.7]];
const KT4_BODY: SourceVolume = {
  plan: [[0.5, 0.45], [1, 0.9], [1.8, 1.1], [20, 1.1], [21, 0.9], [21.7, 0.45]],
  top: [[0.5, 1.9], [0.8, 3.2], [21.3, 3.2], [21.7, 1.9]],
  bottom: [[0.5, 1.0], [0.8, 0.5], [4.3, 0.5], [4.5, 0.8], [7.0, 0.8], [7.2, 0.5], [14.6, 0.5], [14.8, 0.8], [17.6, 0.8], [17.8, 0.5], [21.4, 0.5], [21.7, 1.0]],
};
/** One bogie under the middle of each section (source x). */
export const KT4_BOGIES = [5.75, 16.2];

const KT4_RIGHT_WINDOWS: PxBox[] = [[12, 10, 18, 23], [39, 10, 58, 23], [59, 10, 78, 23], [99, 10, 105, 23], [116, 10, 122, 23], [143, 10, 162, 23], [163, 10, 182, 23], [204, 10, 210, 23]];
const KT4_LEFT_WINDOWS: PxBox[] = [[12, 10, 18, 23], [19, 10, 38, 23], [39, 10, 58, 23], [59, 10, 78, 23], [79, 10, 98, 23], [99, 10, 105, 23],
  [116, 10, 122, 23], [123, 10, 142, 23], [143, 10, 162, 23], [163, 10, 182, 23], [183, 10, 202, 23], [204, 10, 210, 23]];
/** Four four-leaf folding doors on the right (z_inc); the KT4 is single-ended. */
const KT4_DOORS: Array<{ box: PxBox; lights: PxBox[] }> = [20, 80, 124, 184].map((u) => ({
  box: [u, 10, u + 17, 35],
  lights: [0, 4, 8, 12].map((d): PxBox => [u + 1 + d, 14, u + 4 + d, 31]),
}));

const KT4_PALETTE = { red: { color: "#d8232a", roughness: 0.5 } };
// white with a red belt 0.8..1.5 and grey window surrounds
const KT4_MAIN: Band[] = [[0, 0.8, "white"], [0.8, 1.5, "red"], [1.5, 3.12, "white"], [3.12, 3.6, "roof"]];
const KT4_CAB: Band[] = [[0, 0.8, "white"], [0.8, 1.5, "red"], [1.5, 1.78, "white"], [1.78, 3.02, "glass"], [3.02, 3.12, "white"], [3.12, 3.6, "roof"]];

/** The KT4's joint: hinge height (source), bellows outline (Factory) and folds, bend limit. */
function kt4Joint(t: Tram) {
  return {
    hingeY: 0.9,
    profile: [[-1.0, t.fy(0.6)], [1.0, t.fy(0.6)], [1.04, t.fy(1.7)], [0.85, t.fy(3.05)], [-0.85, t.fy(3.05)], [-1.04, t.fy(1.7)]] as Array<[number, number]>,
    folds: 4,
    depth: 0.04,
    maxBendDeg: 40,
  };
}

export function tatraKt4(): MeshBuilder {
  const t = new Tram(KT4_PALETTE, KT4_MAP);
  const m = t.m;
  const [main, cab] = [KT4_MAIN, KT4_CAB];
  const inside = (x: number, [a, b]: [number, number]) => x >= a - 0.05 && x <= b + 0.05;
  const sectionDraw = (i: number) => () => {
    const [a, b] = KT4_BODIES[i]!;
    const vols: Volume[] = i === 0
      ? [t.vol("front cab", KT4_SECTION, KT4_BODY, a, 1.15, cab), t.vol("saloon", KT4_SECTION, KT4_BODY, 1.15, b, main)]
      : [t.vol("saloon", KT4_SECTION, KT4_BODY, a, 21.05, main), t.vol("rear cab", KT4_SECTION, KT4_BODY, 21.05, b, cab)];
    const own = (bx: PxBox) => inside(bx[0] / 10, [a, b]) && inside(bx[2] / 10, [a, b]);
    // the saloon's doorways, so the folding leaves show as they open (doors.ts)
    const saloon = { ...vols.find((v) => v.name === "saloon")!, openings: t.doorOpenings(1, KT4_DOORS.filter((d) => own(d.box))) };
    m.scope("body", () => vols.forEach((v) => m.scope(v.name, () => t.volume(v.name === "saloon" ? saloon : v))));
    for (const s of sides) m.scope(sideName(s), () => {
      m.scope("windows", () => t.windows(saloon, s, (s > 0 ? KT4_RIGHT_WINDOWS : KT4_LEFT_WINDOWS).filter(own), { frame: "frame", sash: 2.35 }));
      if (s > 0) m.scope("doors", () => t.doors(saloon, s, KT4_DOORS.filter((d) => own(d.box)), "white", { frame: "frame", sash: 1.6, opens: { kind: "fold", leaves: 4 } }));
    });
    const e = i === 0 ? 1 : -1;
    const v = vols[i === 0 ? 0 : 1]!;
    m.scope(endName(e), () => {
      m.scope("lamps", () => {
        for (const u of [6.5, 23.5]) t.lamp(v, e, u, 29, e > 0 ? 0.08 : 0.06, e > 0 ? "lampHead" : "lampRed");
      });
      // the direction indicators on the rounded corners, outboard of the head and tail
      // lamps: upright at the front, the outer chamber of the rear's lamp cluster
      m.scope("indicators", () => {
        const [xa, xb] = e > 0 ? [1.17, 1.32] : [20.62, 20.84];
        const [ya, yb] = e > 0 ? [0.98, 1.2] : [1.03, 1.17];
        for (const s of sides) m.scope(sideName(s), () => t.sideLamp(saloon, s, { x0: t.fx(xb), x1: t.fx(xa), y0: t.fy(ya), y1: t.fy(yb) }));
      });
      m.scope("coupler", () => t.coupler(e, t.fx(e > 0 ? 0.9 : 21.3), t.fx(e > 0 ? 0 : 22), t.fy(0.65)));
    });
    m.scope("roof equipment", () => {
      if (i === 0) {
        m.scope("pantographs", () => m.scope("pantograph", () => t.diamond(t.fx(5.75), t.fy(3.2), TRAM_WIRE, { reach: 1.1 })));
        for (const [a0, a1] of [[2.5, 3.0], [8.6, 9.3]] as const) m.scope("vent", () => t.roofBox("roofBox", a0, a1, 3.18, 3.3, 0.3, 0.03));
      } else {
        m.scope("resistor box", () => t.roofBox("roofBox", 16.3, 17.7, 3.18, 3.6, 0.5, 0.06));
        for (const [a0, a1] of [[12.8, 13.5], [19.2, 19.7]] as const) m.scope("vent", () => t.roofBox("roofBox", a0, a1, 3.18, 3.3, 0.3, 0.03));
      }
    });
    m.scope("running gear", () => m.scope("bogie", () => t.tramBogie(KT4_BOGIES[i]!, 1.9, TRAM_WHEEL_R, t.fy(0.8))));
  };
  const sections = KT4_BODIES.map(([a, b], i) => ({ x0: t.fx(b), x1: t.fx(a), draw: sectionDraw(i) }));
  const joint = kt4Joint(t);
  articulate(t, sections, t.fy(joint.hingeY), joint, joint.maxBendDeg);
  return m;
}

/** The KT4 from afar (lodTrams.ts): two sections and the bellows, as the full rig. */
export function tatraKt4Lod(): MeshBuilder {
  return tramLod({
    map: KT4_MAP, palette: KT4_PALETTE, section: KT4_SECTION, body: KT4_BODY,
    bodies: KT4_BODIES, cabs: [1.15, 21.05], main: KT4_MAIN, cab: KT4_CAB, glass: ["glass"],
    windows: { right: KT4_RIGHT_WINDOWS, left: KT4_LEFT_WINDOWS },
    roofBoxes: [
      { x: [16.3, 17.7], y: [3.18, 3.6], half: 0.5 },
      ...([[2.5, 3.0], [8.6, 9.3], [12.8, 13.5], [19.2, 19.7]] as const).map(([a, b]) => ({ x: [a, b] as [number, number], y: [3.18, 3.3] as [number, number], half: 0.3, optional: true })),
    ],
    bogies: KT4_BOGIES.map((x) => ({ x, wb: 1.9, r: TRAM_WHEEL_R, top: 0.8 })),
    joint: kt4Joint(new Tram({}, KT4_MAP)),
  }, 200);
}

// ---------------------------------------------------------------------------
// GT4: two sections, each on one bogie, the short joint between them
// ---------------------------------------------------------------------------

/**
 * tram_kvag_gt4 draws one rigid 14.1 m car (vlakosimdb couples two of them);
 * the model is the articulated Esslingen GT4 at its published 18.8 m over the
 * couplings, 2.2 m width and 10.0 m between the bogie pivots, in the drawing's
 * cream and red. The drawing's middle door moves to just behind the joint
 * (assets/gt4/SOURCES.md).
 */
export const GT4_MAP: TramMap = { c: 7.25, kx: 18.2 / 14.1, ky: 3.3 / 3.6, kz: 2.2 / 2.4, side: 4, end: 4 };

const GT4_SECTION: Pt[] = [[-1.2, 0], [1.2, 0], [1.2, 1.8], [1.05, 3.1], [0.75, 3.5], [-0.75, 3.5], [-1.05, 3.1], [-1.2, 1.8]];
/** The two bodies (source x), the joint 7.1..7.4 between them. */
export const GT4_BODIES: Array<[number, number]> = [[0.3, 7.1], [7.4, 14.4]];
const GT4_BODY: SourceVolume = {
  plan: [[0.3, 0.45], [0.7, 0.95], [1.7, 1.2], [13.0, 1.2], [14.0, 0.95], [14.4, 0.45]],
  top: [[0.3, 1.8], [0.5, 2.6], [0.6, 3.2], [0.9, 3.35], [13.8, 3.35], [14.4, 2.9]],
  bottom: [[0.3, 0.6], [0.6, 0.4], [2.3, 0.4], [2.45, 0.65], [4.35, 0.65], [4.5, 0.4], [10.0, 0.4], [10.15, 0.65], [12.15, 0.65], [12.3, 0.4], [14.1, 0.4], [14.4, 0.6]],
};
/** The bogies (source x), one under each section, 10.0 m apart in the model. */
export const GT4_BOGIES = [3.4, 11.15];

const GT4_RIGHT_WINDOWS: PxBox[] = [[25, 13, 46, 23], [46, 13, 61, 23], [61, 13, 70, 23], [92, 13, 107, 23], [107, 13, 123, 23]];
const GT4_LEFT_WINDOWS: PxBox[] = [[10, 13, 23, 23], [27, 13, 39, 23], [39, 13, 51, 23], [51, 13, 63, 23], [63, 13, 70, 23], [75, 13, 87, 23], [87, 13, 99, 23], [99, 13, 111, 23], [111, 13, 123, 23], [127, 13, 139, 23]];
/** Three double folding doors on the right only (the GT4 is single-ended). */
const GT4_DOORS: Array<{ box: PxBox; lights: PxBox[] }> = [8, 75, 123].map((u) => ({
  box: [u, 12, u + 17, 37],
  lights: [[u + 1, 13, u + 8, 33], [u + 9, 13, u + 16, 33]],
}));

const GT4_PALETTE = { cream: { color: "#f3edc8", roughness: 0.5 }, red: { color: "#d8232a", roughness: 0.5 }, doorFrame: { color: "#7d7d7d", roughness: 0.6 } };
// cream with two red lines, at 0.6..0.7 and 1.4..1.6 (z_inc rows 33 and 24..25)
const GT4_LOWER: Band[] = [[0, 0.6, "cream"], [0.6, 0.7, "red"], [0.7, 1.4, "cream"], [1.4, 1.6, "red"]];
const GT4_MAIN: Band[] = [...GT4_LOWER, [1.6, 3.1, "cream"], [3.1, 3.7, "roof"]];
const GT4_CAB: Band[] = [...GT4_LOWER, [1.6, 1.75, "cream"], [1.75, 2.75, "glass"], [2.75, 3.1, "cream"], [3.1, 3.7, "roof"]];

/** The GT4's joint: hinge height (source), bellows outline (Factory) and folds, bend limit. */
function gt4Joint(t: Tram) {
  const hw = 1.12 * GT4_MAP.kz;
  return {
    hingeY: 0.95,
    profile: [[-hw, t.fy(0.55)], [hw, t.fy(0.55)], [hw, t.fy(1.8)], [hw * 0.86, t.fy(3.05)], [-hw * 0.86, t.fy(3.05)], [-hw, t.fy(1.8)]] as Array<[number, number]>,
    folds: 2,
    depth: 0.035,
    maxBendDeg: 35,
  };
}

export function gt4Tram(): MeshBuilder {
  const t = new Tram(GT4_PALETTE, GT4_MAP);
  const m = t.m;
  const [main, cab] = [GT4_MAIN, GT4_CAB];
  const inside = (x: number, [a, b]: [number, number]) => x >= a - 0.05 && x <= b + 0.05;
  const sectionDraw = (i: number) => () => {
    const [a, b] = GT4_BODIES[i]!;
    const vols: Volume[] = i === 0
      ? [t.vol("front cab", GT4_SECTION, GT4_BODY, a, 0.8, cab), t.vol("saloon", GT4_SECTION, GT4_BODY, 0.8, b, main)]
      : [t.vol("saloon", GT4_SECTION, GT4_BODY, a, 14.0, main), t.vol("rear end", GT4_SECTION, GT4_BODY, 14.0, b, cab)];
    const own = (bx: PxBox) => inside(bx[0] / 10, [a, b]) && inside(bx[2] / 10, [a, b]);
    // the saloon's doorways, so the folding leaves show as they open (doors.ts)
    const saloon = { ...vols.find((v) => v.name === "saloon")!, openings: t.doorOpenings(1, GT4_DOORS.filter((d) => own(d.box))) };
    m.scope("body", () => vols.forEach((v) => m.scope(v.name, () => t.volume(v.name === "saloon" ? saloon : v))));
    for (const s of sides) m.scope(sideName(s), () => {
      m.scope("windows", () => t.windows(saloon, s, (s > 0 ? GT4_RIGHT_WINDOWS : GT4_LEFT_WINDOWS).filter(own), { frame: "doorFrame", sash: 2.25 }));
      if (s > 0) m.scope("doors", () => t.doors(saloon, s, GT4_DOORS.filter((d) => own(d.box)), "cream", { frame: "doorFrame", sash: 1.7, opens: { kind: "fold", leaves: 2 } }));
      // the GT4's only direction indicators: a side repeater on each section, at the window sill
      m.scope("indicator", () => {
        const x = t.fx(i === 0 ? 3.9 : 11.1);
        t.sideLamp(saloon, s, { x0: x - 0.035, x1: x + 0.035, y0: 1.42, y1: 1.545 });
      });
    });
    const e = i === 0 ? 1 : -1;
    const v = vols[i === 0 ? 0 : 1]!;
    m.scope(endName(e), () => {
      m.scope("lamps", () => {
        for (const u of [8, 22]) t.lamp(v, e, u, 28.5, e > 0 ? 0.07 : 0.055, e > 0 ? "lampHead" : "lampRed");
      });
      m.scope("coupler", () => t.coupler(e, t.fx(e > 0 ? 0.7 : 13.85), t.fx(e > 0 ? 0.07 : 14.63), t.fy(0.6)));
    });
    m.scope("roof equipment", () => {
      // the raised ventilator strip along each section's roof
      m.scope("ventilator", () => t.roofBox("roofBox", i === 0 ? 2.0 : 7.7, i === 0 ? 6.9 : 9.4, 3.3, 3.6, 0.45, 0.05));
      if (i === 0) m.scope("pantographs", () => m.scope("pantograph", () => t.diamond(t.fx(4.0), t.fy(3.5), TRAM_WIRE, { reach: 1.05, frameZ: 0.33 })));
    });
    m.scope("running gear", () => m.scope("bogie", () => t.tramBogie(GT4_BOGIES[i]!, 1.7, TRAM_WHEEL_R, t.fy(0.65))));
  };
  const sections = GT4_BODIES.map(([a, b], i) => ({ x0: t.fx(b), x1: t.fx(a), draw: sectionDraw(i) }));
  const joint = gt4Joint(t);
  articulate(t, sections, t.fy(joint.hingeY), joint, joint.maxBendDeg);
  return m;
}

/** The GT4 from afar (lodTrams.ts): two sections and the joint, as the full rig. */
export function gt4TramLod(): MeshBuilder {
  return tramLod({
    map: GT4_MAP, palette: GT4_PALETTE, section: GT4_SECTION, body: GT4_BODY,
    bodies: GT4_BODIES, cabs: [0.8, 14.0], main: GT4_MAIN, cab: GT4_CAB, glass: ["glass"],
    windows: { right: GT4_RIGHT_WINDOWS, left: GT4_LEFT_WINDOWS },
    roofBoxes: [{ x: [2.0, 6.9], y: [3.3, 3.6], half: 0.45 }, { x: [7.7, 9.4], y: [3.3, 3.6], half: 0.45 }],
    bogies: GT4_BOGIES.map((x) => ({ x, wb: 1.7, r: TRAM_WHEEL_R, top: 0.65 })),
    joint: gt4Joint(new Tram({}, GT4_MAP)),
  }, 200);
}

// ---------------------------------------------------------------------------

/** One design's assets folder and builder. */
interface TramDesign {
  id: string;
  title: string;
  folder: string;
  build: (params?: ParamValues) => MeshBuilder;
  /** The distant model (docs/models/lod.md). */
  buildLod: (params?: ParamValues) => MeshBuilder;
  params?: readonly ParamSpec[];
  /** What the game needs of it beyond its geometry (design.ts GameProperties). */
  game: GameProperties;
}

export const TRAM_DESIGN_LIST: readonly TramDesign[] = [
  { id: "proc-vehicle-tatra-t3", game: { weight: 16.5, power: 176, maxspeed: 50, accel: null }, title: "Tatra T3", folder: "tatra-t3", build: tatraT3, buildLod: tatraT3Lod, params: T3_PARAMS },
  { id: "proc-vehicle-tatra-t6", game: { weight: 17, power: 180, maxspeed: 50, accel: null }, title: "Tatra T6A5", folder: "tatra-t6", build: tatraT6, buildLod: tatraT6Lod },
  { id: "proc-vehicle-tatra-kt8", game: { weight: 30, power: 200, maxspeed: 50, accel: null }, title: "Tatra KT8D5", folder: "tatra-kt8", build: tatraKt8, buildLod: tatraKt8Lod, params: KT8_PARAMS },
  { id: "proc-vehicle-tatra-kt4", game: { weight: 12, power: 100, maxspeed: 60, accel: null }, title: "Tatra KT4", folder: "tatra-kt4", build: tatraKt4, buildLod: tatraKt4Lod },
  { id: "proc-vehicle-kvag-gt4", game: { weight: 20, power: 100, maxspeed: 60, accel: null }, title: "GT4", folder: "gt4", build: gt4Tram, buildLod: gt4TramLod },
];

export const TRAM_DESIGNS: ProceduralDesign[] = TRAM_DESIGN_LIST.map((d) => ({
  id: d.id, title: d.title, build: d.build, buildLod: d.buildLod, game: d.game, catalog: TRAM_CATALOG, references: d.folder, ...(d.params ? { params: d.params } : {}),
}));

