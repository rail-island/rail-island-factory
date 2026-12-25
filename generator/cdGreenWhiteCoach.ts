// The CD green and white coaches: ten vlakosimdb vehicles (cd_a, cd_ab, cd_b,
// cd_bee, cd_beel, cd_bds, cd_ds, cd_bdmeer, cd_bdmtee and the blue cd_bee001) as one parametric design.
// Seven are the 24.5 m UIC-Y coach of Waggonbau Bautzen, BDmeer and Bdmtee its 26.4 m sisters. The
// layouts follow the native BMPs (assets/cd-green-white/native/<key>/landmarks.json, 0.1 m a pixel),
// the build, the signs and the lettering the photographs (assets/cd-green-white/SOURCES.md); the
// body is cdYCoachBody.ts, the Goerlitz V bogie csdGreenCoach.ts, the lookout bay, luggage doors and
// later bogie zsrCoachParts.ts, the rest cdGreenWhiteParts.ts. z_dec is the right (+Z) side.
// See docs/models/cd-green-white.md.
//
// Measured on the photographs (metres over the rail): compartment windows 1.88 to 3.06 with 5.5 cm
// frames, the green ending 4 cm under them at 1.84; grab rails 1.1 to 1.85; the B's number 0.13
// high at 1.42 with the type under it, ending at the louvre 12.0 to 12.5 m from the reader's left;
// the blue BDs's emblem 0.36 high at 1.22, "Ceske drahy" 1.46 m long after it, and its pictograms
// 0.84 m square at 2.1; the Bdmtee's doors down to 0.6, its corner recess from 1.08 to 2.6.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Box, Coach, Pt, Volume } from "./csdCoachParts.ts";
import { resolveOfferedParams } from "./paramOffers.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import type { PxBox } from "./csdCoaches.ts";
import { liveryCoachLod } from "./lodTrams.ts";
import { CD_WORDMARK, cdCoachLogo, type BodyGeo, type DoorSpec, type EndSpec, type LiveryCoachSpec, type LiverySide, type Paint, type Win } from "./liveryCoach.ts";
import { archSection, boxPoly, buildYCoach, decal, type UnderItem, type YDetails } from "./cdYCoachBody.ts";
import { goerlitz } from "./csdGreenCoach.ts";
import { flushPane, laterGoerlitz, lookoutBay, luggageDoor } from "./zsrCoachParts.ts";
import { armBogie, centreEntrances, classNumerals, classSign, cornerRecess, footInscriptions, label, louvre, luggageSigns, plateHandle } from "./cdGreenWhiteParts.ts";

export type GreenWhiteVariant = "a" | "ab" | "b" | "bee" | "beel" | "bds" | "ds" | "bdmeer" | "bdmtee" | "beeBlue";
/** The paint: vlakosimdb's green and white (default) or CD's current blue (the Najbrt scheme, from photographs). */
export type GreenWhiteLivery = "greenWhite" | "cdBlue";


export const GREEN_WHITE_PARAMS: readonly ParamSpec[] = [
  {
    name: "variant",
    title: "Variant",
    default: "b",
    values: [
      { value: "a", title: "A" },
      { value: "ab", title: "AB" },
      { value: "b", title: "B" },
      { value: "bee", title: "Bee" },
      { value: "beel", title: "Beel" },
      { value: "bds", title: "BDs" },
      { value: "ds", title: "Ds" },
      { value: "bdmeer", title: "BDmeer" },
      { value: "bdmtee", title: "Bdmtee" },
      { value: "beeBlue", title: "Bee blue" },
    ],
  },
  {
    name: "livery",
    title: "Livery",
    default: "greenWhite",
    values: [
      { value: "greenWhite", title: "Green and white" },
      { value: "cdBlue", title: "CD blue", when: { name: "variant", values: ["a", "ab", "b", "bee", "bds", "bdmtee"] } },
    ],
  },
];

/** The running number of each variant (UIC, with its check digit), and where it came from. */
export const GREEN_WHITE_NUMBERS: Record<GreenWhiteVariant, { number: string; source: string }> = {
  a: { number: "51 54 19-41 123-3", source: "illustrative, CD A149 series; no legible photograph" },
  ab: { number: "51 54 39-41 045-4", source: "illustrative, CD AB349 series; the AB on photo-cd-vuz-ab.jpg (51 54 39-41 ...) is not legible" },
  b: { number: "50 54 20-41 511-7", source: "legible on photo-cd-vuz-b-kolin.jpg, a B in this livery (the check digit agrees)" },
  bee: { number: "51 54 20-41 789-8", source: "illustrative, CD Bee243 series; no legible photograph" },
  beel: { number: "61 54 20-70 015-0", source: "illustrative, CD Beel series; no legible photograph" },
  bds: { number: "51 54 82-41 120-1", source: "illustrative, CD BDs449 series; no legible photograph" },
  ds: { number: "50 54 95-40 008-5", source: "read on photo-cd-vuz-ds.jpg, a Ds in this livery (a soft print; the check digit agrees)" },
  bdmeer: { number: "50 54 82-44 017-7", source: "illustrative; no legible photograph" },
  bdmtee: { number: "50 54 22-44 268-9", source: "legible on photo-bdmtee-50-54-22-44-268-9-side-brno-2009.jpg (CD green and white)" },
  beeBlue: { number: "51 54 20-41 790-6", source: "illustrative, CD Bee243 series in blue and white; no legible photograph" },
};


const H = 5;
const range = (n: number, x0: number, step: number, w: number, y0 = 19.4, y1 = 31.2): PxBox[] =>
  Array.from({ length: n }, (_, k): PxBox => [x0 + step * k, y0, x0 + step * k + w, y1]);
const F = (b: PxBox): Win => [b, "frosted"];

// --- the bodies --------------------------------------------------------------------------------

/** The foot of the side, turned in a little below 1.1 m, and the wall up to the eave. */
const FOOT: Pt[] = [[1.46, 0.9], [1.5, 1.1], [1.5, 3.2]];
/** The Y coach's high arch: half width by height; its second corner is the head of the blue's eave line. */
const Y_ARCH: Pt[] = [[1.489, 3.32], [1.485, 3.358], [1.42, 3.548], [1.3, 3.726], [1.12, 3.89], [0.9, 4.019], [0.64, 4.117], [0.36, 4.176], [0.14, 4.197], [0, 4.2]];
/** The 26.4 m coaches' rounder roof: full shoulders, a flat crown. */
const X_ARCH: Pt[] = [[1.482, 3.32], [1.47, 3.409], [1.38, 3.574], [1.22, 3.724], [0.98, 3.852], [0.68, 3.941], [0.34, 3.988], [0, 4]];
/** A body of length `L`; `notch`: how far from the coupling plane the foot is cut higher at each end. */
const geo = (L: number, arch: Pt[], bogies: [number, number], plan: Pt[], notch: number): BodyGeo => ({
  length: L,
  section: archSection(FOOT, arch),
  plan: [...plan, ...plan.map(([x, z]): Pt => [L - x, z]).reverse()],
  top: [[0.2, arch[arch.length - 1]![1]], [L - 0.2, arch[arch.length - 1]![1]]],
  bottom: [[0.2, 1.04], [notch, 1.04], [notch + 0.01, 0.9], [L - notch - 0.01, 0.9], [L - notch, 1.04], [L - 0.2, 1.04]],
  bogies,
  canvas: H,
});
const DRAWN_IN: Pt[] = [[0.2, 1.4], [1.6, 1.5]];
const BODIES = {
  y: geo(24.5, Y_ARCH, [3.7, 20.8], DRAWN_IN, 1.55),
  bdmeer: geo(26.4, X_ARCH, [3.7, 22.7], DRAWN_IN, 1.55),
  bdmtee: geo(26.4, X_ARCH, [3.7, 22.7], [[0.2, 1.4], [0.3, 1.5]], 1.1),
};

// --- the layouts -------------------------------------------------------------------------------

/** The class signs of one side: source x, the numeral, the seat numbers (none: the short sign). */
type Sign = [number, string, string?];
interface SideSpec {
  windows: Win[];
  doors: DoorSpec[];
  /** The CD emblem's box on the white band. */
  emblem: PxBox;
}
interface VariantSpec {
  body: "y" | "bdmeer" | "bdmtee";
  /** The type's code under the running number. */
  type: string;
  roof: string;
  /** The first class's yellow line under the roof: native columns. */
  yellow?: [number, number];
  /** The end walls in the side's bands (the Beel), not all green. */
  bandedEnds?: boolean;
  endDoor: "green" | "red";
  lampY: number;
  /** The guard's lookout bay of BDs and Ds. */
  bay?: boolean;
  signs: Sign[];
  /** The number's centre from the reader's left end, metres. */
  numberAt: number;
  /** The louvre amid the side, on both sides. */
  louvre?: boolean;
  torpedoes: Array<[number, number]>;
  under: UnderItem[];
  right: SideSpec;
  left: SideSpec;
}

/** An entrance door: a leaf that swings inward on the jamb toward the coach's nearer end. */
const door = (x0: number, x1: number, y0: number, y1: number, glass: PxBox): DoorSpec => ({ box: [x0, y0, x1, y1], glass: [glass], paint: "green", opens: { kind: "swing", leaves: 1, from: x0 < 130 ? "low" : "high" } });
/** A double door; it swings from both jambs. */
const double = (x0: number, y0: number): DoorSpec => ({ box: [x0, 18.3, x0 + 20, y0], glass: [[x0 + 2.4, 20.6, x0 + 7.2, 31], [x0 + 12.8, 20.6, x0 + 17.6, 31]], paint: "green", opens: { kind: "swing", leaves: 2 } });
/** The luggage compartment's double doors in the side's bands, 1.9 m in their rounded rim (photo-bds); they stay shut. */
const luggage = (x0: number, w = 19): DoorSpec => ({ box: [x0, 18.6, x0 + w, 38.6], glass: [[x0 + 3, 19.8, x0 + 6.6, 29.4], [x0 + w - 6.6, 19.8, x0 + w - 3, 29.4]], paint: "bands" });
/** The Y coach's folding doors: the light tall and narrow with round ends, near the handle. */
const Y_DOORS = [door(5, 15, 19.3, 38.4, [9.1, 20.2, 13.1, 30]), door(230, 240, 19.3, 38.4, [231.9, 20.2, 235.9, 30])];
/** The low entrances of the Beel and the BDmeer. */
const lowDoors = (first: number, last: number, y0: number) => [door(first, first + 10, y0, 44, [first + 3.8, 20.2, first + 7.9, 31]), door(last, last + 10, y0, 44, [last + 2, 20.2, last + 6.1, 31])];
const BDMEER_LOW = lowDoors(4.5, 249, 19.3);
const BDMEER_DOORS = [BDMEER_LOW[0]!, luggage(69), BDMEER_LOW[1]!];

const REAR_WC: PxBox = [18, 19.4, 26, 31.2];
const FRONT_WC: PxBox = [219, 19.4, 227, 31.2];
const FIRST = range(9, 31.8, 21.05, 13);
const SECOND = range(10, 31, 19, 13);
/** The windows behind the luggage space: a narrow one and five compartments. */
const BEHIND_LUGGAGE: PxBox[] = [[108, 19.4, 116, 31.2], ...range(5, 125, 19, 13)];
/** One side's toilets frosted, the corridor side's clear. */
const wc = (inner: PxBox[], frosted: boolean): Win[] => (frosted ? [F(REAR_WC), ...inner, F(FRONT_WC)] : [REAR_WC, ...inner, FRONT_WC]);
const EMBLEM_RIGHT: PxBox = [44, 33, 50, 37];
const EMBLEM_LEFT: PxBox = [195, 33, 201, 37];
const yPair = (inner: PxBox[], frostedRight: boolean): Pick<VariantSpec, "right" | "left"> => ({
  right: { windows: wc(inner, frostedRight), doors: Y_DOORS, emblem: EMBLEM_RIGHT },
  left: { windows: wc(inner, !frostedRight), doors: Y_DOORS, emblem: EMBLEM_LEFT },
});

/** Under the A, the B and the AB, read off their photographs in both liveries. */
const A_UNDER: UnderItem[] = [
  { kind: "box", x0: 6.4, x1: 8.25, y0: 0.36 },
  { kind: "box", x0: 8.7, x1: 10.6, y0: 0.36 },
  { kind: "tank", x0: 11.6, x1: 13.4, y0: 0.42 },
  { kind: "box", x0: 13.7, x1: 15.0, y0: 0.4 },
  { kind: "box", x0: 15.4, x1: 17.8, y0: 0.42 },
];
const B_UNDER: UnderItem[] = [
  { kind: "battery", x0: 6.45, x1: 8.6, y0: 0.34 },
  { kind: "box", x0: 9.0, x1: 10.9, y0: 0.4 },
  { kind: "box", x0: 11.6, x1: 12.75, y0: 0.36 },
  { kind: "tank", x0: 13.9, x1: 16.0, y0: 0.42 },
  { kind: "box", x0: 16.6, x1: 18.3, y0: 0.42 },
];
const LUGGAGE_UNDER: UnderItem[] = [
  { kind: "box", x0: 9.4, x1: 11.0, y0: 0.4 },
  { kind: "tank", x0: 11.2, x1: 12.9, y0: 0.44 },
  { kind: "box", x0: 13.4, x1: 15.5, y0: 0.4 },
  { kind: "battery", x0: 16.3, x1: 18.4, y0: 0.4 },
];
/** The Ds has a luggage door over the last box's place. */
const DS_UNDER: UnderItem[] = [...LUGGAGE_UNDER.slice(0, 3), { kind: "box", x0: 17.9, x1: 18.7, y0: 0.46 }];
const LONG_UNDER: UnderItem[] = [
  { kind: "box", x0: 9.2, x1: 11, y0: 0.38 },
  { kind: "tank", x0: 11.3, x1: 13.1, y0: 0.44 },
  { kind: "battery", x0: 13.4, x1: 15.5, y0: 0.36 },
  { kind: "box", x0: 15.8, x1: 17.4, y0: 0.38 },
];
/** The ventilators on the roof's shoulder: one at each toilet (the A and the AB), and the row of five along the B's left side. */
const END_VENTS: Array<[number, number]> = [[2.6, 1.22], [2.6, -1.22], [21.9, 1.22], [21.9, -1.22]];
const FIVE_VENTS: Array<[number, number]> = [[2.6, 1.22], [21.9, 1.22], [7, -1.22], [10.6, -1.22], [14.2, -1.22], [17.9, -1.22], [21.5, -1.22]];
/** The vans' row, seen on their right side (photo-bds, photo-cd-vuz-ds). */
const VAN_VENTS: Array<[number, number]> = [[3.8, 1.22], [7.4, 1.22], [11, 1.22], [14.7, 1.22], [18.3, 1.22], [2.6, -1.22], [21.9, -1.22]];

const ROOF = "#e9ece6";
const Y: Pick<VariantSpec, "body" | "roof" | "endDoor" | "lampY" | "numberAt"> = { body: "y", roof: ROOF, endDoor: "green", lampY: 1.4, numberAt: 12.25 };
const twice = (numeral: string, seats: string): Sign[] => [[2.85, numeral, seats], [21.65, numeral, seats]];

/** The measured layout of each variant; the blue Bee (beeBlue) is the Bee's, recoloured. */
const VARIANTS: Record<Exclude<GreenWhiteVariant, "beeBlue">, VariantSpec> = {
  a: { ...Y, type: "A", yellow: [3.2, 241.8], signs: twice("1", "11-96"), torpedoes: END_VENTS, under: A_UNDER, ...yPair(FIRST, true) },
  ab: { ...Y, type: "AB", yellow: [133, 241.8], signs: [[2.85, "2", "71-118"], [21.65, "1", "11-46"]], numberAt: 12.8, torpedoes: END_VENTS, under: B_UNDER, ...yPair(FIRST, true) },
  b: { ...Y, type: "B", signs: twice("2", "11-108"), numberAt: 11.2, louvre: true, torpedoes: FIVE_VENTS, under: B_UNDER, ...yPair(SECOND, true) },
  bee: { ...Y, type: "Bee", roof: "#cfcfcf", endDoor: "red", signs: twice("2", "11-106"), torpedoes: END_VENTS, under: A_UNDER, ...yPair(SECOND, false) },
  beel: {
    ...Y,
    type: "Beel",
    roof: "#c0c0b0",
    bandedEnds: true,
    endDoor: "red",
    lampY: 1.6,
    signs: twice("2", "11-106"),
    torpedoes: [[23.2, 0.62]],
    under: A_UNDER,
    right: { windows: wc(SECOND, true), doors: lowDoors(5, 230, 19.3), emblem: EMBLEM_RIGHT },
    left: { windows: wc(SECOND, false), doors: lowDoors(5, 230, 19.3), emblem: EMBLEM_LEFT },
  },
  bds: {
    ...Y,
    type: "BDs",
    bay: true,
    signs: [[21.65, "2", "11-68"]],
    torpedoes: VAN_VENTS,
    under: LUGGAGE_UNDER,
    right: { windows: wc(BEHIND_LUGGAGE, false), doors: [...Y_DOORS, luggage(69)], emblem: EMBLEM_LEFT },
    left: { windows: wc(BEHIND_LUGGAGE, true), doors: [...Y_DOORS, luggage(69)], emblem: EMBLEM_RIGHT },
  },
  // no door at the far end: a narrow light in rubber stands where it was (photo-cd-vuz-ds.jpg)
  ds: {
    ...Y,
    type: "Ds",
    bay: true,
    signs: [],
    numberAt: 11.2,
    louvre: true,
    torpedoes: VAN_VENTS,
    under: DS_UNDER,
    right: {
      windows: [REAR_WC, [107, 19.4, 115, 31.2], [128, 19.4, 136, 31.2], [203, 19.4, 211, 31.2]],
      doors: [{ box: [5, 19.3, 15, 38.4], glass: [[9.1, 20.2, 13.1, 30]], paint: "green" }, luggage(69), luggage(159)],
      emblem: [20, 33, 26, 37],
    },
    left: {
      windows: [F(REAR_WC), [107, 19.4, 115, 31.2], [128, 19.4, 136, 31.2], [203, 19.4, 211, 31.2]],
      doors: [{ box: [4, 19.3, 14, 38.4], glass: [[8.1, 20.2, 12.1, 30]], paint: "green" }, luggage(69), luggage(159)],
      emblem: [193, 33, 199, 37],
    },
  },
  bdmeer: {
    ...Y,
    body: "bdmeer",
    type: "BDmeer",
    numberAt: 13.2,
    signs: [[22.25, "2"]],
    torpedoes: [[3.7, 0.45], [8, 0.45], [15.3, 0.45], [18.6, 0.45], [22.4, 0.45]],
    under: LONG_UNDER,
    right: { windows: [[25, 19.4, 38, 31.2], [44, 19.4, 57, 31.2], ...range(6, 112, 19, 13), [226, 19.4, 239, 31.2]], doors: BDMEER_DOORS, emblem: EMBLEM_RIGHT },
    left: { windows: [[25, 19.4, 38, 31.2], [44, 19.4, 57, 31.2], ...range(6, 112, 19, 13), [226, 19.4, 239, 31.2]], doors: BDMEER_DOORS, emblem: [214, 33, 220, 37] },
  },
  bdmtee: {
    ...Y,
    body: "bdmtee",
    type: "Bdmtee",
    lampY: 2.7,
    numberAt: 13.2,
    signs: [[5.08, "2"], [21.35, "2"]],
    torpedoes: [[5.7, 1.16], [16.9, 1.16], [9.4, -1.16], [20.6, -1.16]],
    under: LONG_UNDER,
    right: { windows: [...range(3, 6, 15, 12), [53.4, 19.4, 60.4, 31.2], ...range(6, 86, 16, 12), F([203.4, 19.4, 210.4, 31.2]), ...range(3, 216, 15, 12)], doors: [double(63, 44), double(181, 44)], emblem: [16, 34, 22, 38] },
    left: { windows: [...range(3, 6, 15, 12), F([53.4, 19.4, 60.4, 31.2]), ...range(6, 86, 16, 12), [203.4, 19.4, 210.4, 31.2], ...range(3, 216, 15, 12)], doors: [double(63, 44), double(181, 44)], emblem: [242, 34, 248, 38] },
  },
};

// --- the paint ---------------------------------------------------------------------------------

/** How one type wears CD's current blue, as its photographs show it. */
export interface CdBlueSpec {
  /** The running number (UIC, with the check digit) and where it was read. */
  number: string;
  source: string;
  /** The roof's paint: weathered navy, grey or light grey. */
  roof: string;
  /** Below the navy line: white on the passenger coaches, light blue on the BDs. */
  lower: "white" | "lightBlue";
  /** The line under the roof: white (the AB's yellow over its first class half), yellow along the A. */
  eave: "white" | "yellow" | "roof";
  /** The emblem, the wordmark and the running number: navy (a black number) on white, white on light blue. */
  ink: "navy" | "white";
  /** The emblem, with "Ceske drahy" after it on the photographed Bee and BDs; the photographed Bdmtee carries neither. */
  mark: "wordmark" | "emblem" | "none";
}

const NAVY_ROOF = "#2f3c62";
const GREY_ROOF = "#6e7276";
const LIGHT_ROOF = "#c9cdd0";

/**
 * CD's current blue (the Najbrt scheme) on the types photographed in it (assets/cd-green-white/
 * SOURCES.md, "CD blue livery"); `cdBlue` is offered on these only.
 */
export const CD_BLUE: Partial<Record<GreenWhiteVariant, CdBlueSpec>> = {
  a: { number: "51 54 19-41 068-0", source: "legible on photo-a-51-54-19-41-068-0-cd-blue.jpg", roof: GREY_ROOF, lower: "white", eave: "yellow", ink: "navy", mark: "emblem" },
  ab: { number: "50 54 39-40 276-7", source: "legible on photo-cd-class-ab-coach-1.jpg", roof: GREY_ROOF, lower: "white", eave: "roof", ink: "navy", mark: "emblem" },
  b: { number: "51 54 20-41 866-4", source: "read on photo-b-51-54-20-41-866-4-cd-blue.jpg (a soft print; the digits its check digit 4 fits)", roof: NAVY_ROOF, lower: "white", eave: "white", ink: "navy", mark: "emblem" },
  bee: {
    number: "51 54 20-41 789-8",
    source: "illustrative, CD Bee243 series; the Bee 243 on photo-bee-243-cd-blue-praha-holesovice-2022.jpg shows no number",
    roof: LIGHT_ROOF,
    lower: "white",
    eave: "white",
    ink: "navy",
    mark: "wordmark",
  },
  bds: { number: "50 54 82-40 340-7", source: "legible on photo-bds-50-54-82-40-340-7-cd-blue.jpg (a BDs 450)", roof: GREY_ROOF, lower: "lightBlue", eave: "white", ink: "white", mark: "wordmark" },
  bdmtee: {
    number: "50 54 20-82 232-0",
    source: "illustrative, in the 50 54 20-82 2..-0 series of photo-bdmtee-cd-blue-nove-mesto-2018.jpg (the rest of its number hidden by a railing)",
    roof: NAVY_ROOF,
    lower: "white",
    eave: "white",
    ink: "navy",
    mark: "none",
  },
};

/** The types photographed in CD's current blue: the only ones `cdBlue` is offered on. */
export const CD_BLUE_VARIANTS = Object.keys(CD_BLUE) as GreenWhiteVariant[];


/** The fittings' colours, the same under either paint. */
const FITTINGS: Record<string, MaterialSpec> = {
  frame: { color: "#d3d7d7", metallic: 0.2, roughness: 0.4 },
  marking: { color: "#1b1d1c", roughness: 0.6 },
  classMark: { color: "#f2f4f2", roughness: 0.5 },
  tread: { color: "#e2b21c", roughness: 0.6 },
  roofSeam: { color: "#a9aca6", roughness: 0.8 },
  vent: { color: "#d9dcd6", roughness: 0.6 },
  rail: { color: "#e2e5e3", metallic: 0.1, roughness: 0.4 },
  rubber: { color: "#1f2021", roughness: 0.8 },
  plate: { color: "#2b2c2c", roughness: 0.7 },
  louvre: { color: "#4a4d4c", roughness: 0.8 },
  reflector: { color: "#8c241d", roughness: 0.4 },
  table: { color: "#dfe4e2", roughness: 0.6 },
  notice: { color: "#c8271f", roughness: 0.5 },
  crease: { color: "#b4b8b3", roughness: 0.7 },
  equipment: { color: "#3a3936", roughness: 0.8 },
  lampCock: { color: "#c22a24", roughness: 0.5 },
  lampRed: { color: "#b01c22", roughness: 0.3, lamp: { role: "tail" } },
  // the running gear is dusty black, the wheels dull but for the tread
  bogie: { color: "#33312e", roughness: 0.8 },
  spring: { color: "#66635d", metallic: 0.1, roughness: 0.6 },
  damper: { color: "#565550", roughness: 0.6 },
  steel: { color: "#4e5051", metallic: 0.25, roughness: 0.6 },
  wheel: { color: "#302f2c", roughness: 0.85 },
};

/** The end's double doors with their round-cornered lights. */
const END: EndSpec = { gangway: [7, 17, 23, 37], door: [9, 19, 21, 37], doorWindows: [[10.2, 20.2, 13.7, 28.8], [16.3, 20.2, 19.8, 28.8]], lampY: 1.4, lampZ: 1.03 };

/** The materials one coach's paint names. */
interface Scheme {
  palette: Record<string, MaterialSpec>;
  bands: Array<[number, number, string]>;
  /** The window band, the doors, the band over the foot. */
  window: string;
  leaf: string;
  lower: string;
}

/** Vlakosimdb's paint in the photographs' green, or CD's current blue in bands measured on the B 51 54 20-41 866-4. */
function scheme(variant: GreenWhiteVariant, v: VariantSpec, blue: CdBlueSpec | undefined): Scheme {
  if (!blue)
    return {
      palette: {
        ...FITTINGS,
        green: { color: variant === "beeBlue" ? "#3c44e6" : "#23843f", roughness: 0.55 },
        white: { color: "#edefeb", roughness: 0.55 },
        roof: { color: v.roof, roughness: 0.7 },
        yellow: { color: "#d8c630", roughness: 0.5 },
        red: { color: "#b8261d", roughness: 0.5 },
      },
      bands: [[0.9, 1.84, "white"], [1.84, 3.2, "green"], [3.2, 4.3, "roof"]],
      window: "green",
      leaf: "green",
      lower: "white",
    };
  return {
    palette: {
      ...FITTINGS,
      white: { color: "#eef0f2", roughness: 0.55 },
      navy: { color: "#1f3a7a", roughness: 0.5 },
      lightBlue: { color: "#3c97de", roughness: 0.5 },
      roof: { color: blue.roof, roughness: 0.7 },
      roofSeam: { color: "#4d5561", roughness: 0.8 },
      vent: { color: blue.roof === LIGHT_ROOF ? "#a9adb0" : "#454d5c", roughness: 0.6 },
      yellow: { color: "#e8c51c", roughness: 0.5 },
    },
    bands: [[0.9, 1.72, blue.lower], [1.72, 1.86, "navy"], [1.86, 3.2, "lightBlue"], [3.2, 3.32, blue.eave], [3.32, 4.3, "roof"]],
    window: "lightBlue",
    leaf: "navy",
    lower: blue.lower,
  };
}

// --- the coach ---------------------------------------------------------------------------------

/** The spec and the details of one coach. */
function coachSpec(params?: ParamValues): { spec: LiveryCoachSpec; details: YDetails } {
  const resolved = resolveOfferedParams(GREEN_WHITE_PARAMS, params);
  const variant = resolved.variant as GreenWhiteVariant;
  const blue = (resolved.livery as GreenWhiteLivery) === "cdBlue" ? CD_BLUE[variant]! : undefined;
  // vlakosimdb's CD Bee 001 is the Bee's texture with blue for its green: the
  // same measured layout, the "green" material in blue
  const v = VARIANTS[variant === "beeBlue" ? "bee" : variant];
  const body = BODIES[v.body];
  const L = body.length;
  const { palette, bands, window: windowMat, leaf, lower } = scheme(variant, v, blue);
  const centreDoors = v.body === "bdmtee";
  const atEnds = variant === "beel" || v.body === "bdmeer";
  const number = (blue ?? GREEN_WHITE_NUMBERS[variant]).number;
  const ink = blue?.ink === "white" ? "white" : "marking";
  // the green and white's yellow line lies under the eave, the blue's is the eave line itself
  const yellow: Paint[] = v.yellow && blue?.eave !== "yellow" ? [{ box: [v.yellow[0], 17.96, v.yellow[1], 18.9], mat: "yellow" }] : [];
  const sideOf = (sp: SideSpec): LiverySide => ({
    windows: sp.windows,
    doors: sp.doors.map((d) => (d.paint === "green" ? { ...d, paint: leaf } : d)),
    paint: yellow,
    numberAt: v.numberAt * 10,
    ...(blue ? {} : { emblem: sp.emblem }),
  });
  /** The side's bands as painted boxes, for the luggage doors' leaves. */
  const bandPaint = bands.filter((b) => b[2] !== windowMat && b[0] < 3.1).map(([y0, y1, mat]): Paint => ({ box: [0, 50 - y1 * 10, 270, 50 - y0 * 10], mat }));

  const shutDoor = (c: Coach, vol: Volume, s: number, d: DoorSpec): void => {
    if (d.glass.length === 2) return luggageDoor(c, vol, s, d, bandPaint, H, windowMat, "tread");
    // the Ds's entrance, for the crew only: it stays shut
    const b: Box = { x0: d.box[0] / 10, x1: d.box[2] / 10, y0: H - d.box[3] / 10, y1: H - d.box[1] / 10 };
    const g = d.glass[0]!;
    c.door(vol, s, b, leaf);
    c.m.scope("window 1", () => flushPane(c, vol, s, { x0: g[0] / 10, x1: g[2] / 10, y0: H - g[3] / 10, y1: H - g[1] / 10 }, 0.16, "rubber", 0.04, 0.0125));
    c.sidePanel(vol, "steel", s, { x0: b.x1 - 0.13, x1: b.x1 - 0.08, y0: 1.72, y1: 1.92 }, 0.02, 0.009);
    c.sidePanel(vol, "steel", s, { x0: b.x1 - 0.23, x1: b.x1 - 0.08, y0: 1.84, y1: 1.875 }, 0.05, 0.029);
    c.m.scope("drip rail", () => c.sidePanel(vol, windowMat, s, { x0: b.x0 - 0.04, x1: b.x1 + 0.04, y0: 3.11, y1: 3.135 }, 0.03, 0.045));
  };

  /** The running number with its middle underlined and the type below; in the blue one long line at the foot. */
  const lettering = (c: Coach, vol: Volume, s: number): void => {
    const X = (d: number) => (s > 0 ? d : L - d);
    if (blue) {
      c.m.scope("running number", () => {
        const at = v.bay ? 8.85 : centreDoors ? 9.55 : 8.3;
        label(c, vol, s, ink, `CZ-\u010CD ${number}`, X(at), v.bay ? 0.955 : 0.965, v.bay ? 0.145 : 0.11, 0.006, 2.0, 0.16);
        label(c, vol, s, ink, v.type, X(at + (v.bay ? 1.2 : 1.18) + (v.type.length > 3 ? 0.12 : 0)), v.bay ? 0.955 : 0.965, v.bay ? 0.145 : 0.11, 0.006, undefined, 0.14);
      });
      return;
    }
    c.m.scope("running number", () => {
      const x = X(v.numberAt);
      label(c, vol, s, ink, number, x, 1.42, 0.13, 0.006, 1.42, 0.14);
      decal(c, vol, ink, s, boxPoly({ x0: x - (s > 0 ? 0.27 : 0.51), x1: x + (s > 0 ? 0.51 : 0.27), y0: 1.385, y1: 1.4 }), 0.006);
      label(c, vol, s, ink, v.type, x, 1.21, 0.11, 0.006, undefined, 0.14);
    });
  };

  const extras = (c: Coach, vol: Volume, s: number): void => {
    const m = c.m;
    const X = (d: number) => (s > 0 ? d : L - d);
    if (v.signs.length) classNumerals(c, vol, s, v.signs, "classMark");
    for (const [x, numeral, seats] of v.signs) classSign(c, vol, s, x, numeral, seats, blue !== undefined && variant === "bee", "classMark");
    footInscriptions(c, vol, s, L, ink, lower, blue ? 10.7 : 0);
    // the crease along the foot, clear of the notched ends
    m.scope("foot crease", () => decal(c, vol, blue?.lower === "lightBlue" ? "navy" : "crease", s, boxPoly({ x0: 1.62, x1: L - 1.62, y0: 1.093, y1: 1.099 }), 0.004));
    if (v.louvre) louvre(c, vol, s, s > 0 ? { x0: 12.05, x1: 12.45, y0: 1.2, y1: 1.79 } : { x0: L - 12.45, x1: L - 12.05, y0: 1.2, y1: 1.79 }, 8, lower);
    if (v.bay) m.scope("lookout bay", () => lookoutBay(c, s, 3.2, 4.42, 0.042, windowMat, [36, 19.8, 41.2, 29.2], [[32.8, 19.8, 34.6, 29.2], [42.6, 19.8, 44, 29.2]], H, blue ? "navy" : "seam"));
    if (variant === "ds") {
      m.scope("window 5", () => flushPane(c, vol, s, { x0: 23.1, x1: 23.52, y0: 1.99, y1: 2.98 }, 0.12, "rubber", 0.05, 0.004));
      m.scope("notice", () => decal(c, vol, "notice", s, boxPoly({ x0: 22.55, x1: 22.9, y0: 0.97, y1: 1.07 }), 0.004));
    }
    if (centreDoors) {
      for (const e of [-1, 1]) cornerRecess(c, vol, s, e < 0 ? 0.43 : L - 0.43, e);
      centreEntrances(c, s, L, [[6.3, 8.3], [18.1, 20.1]], lower);
      // the heater's inlet, on one side only (photo-bdmtee281, photo-bdmtee-side-brno-2010)
      if (s > 0 && !blue) louvre(c, vol, s, { x0: 10.95, x1: 12.1, y0: 1.18, y1: 1.4 }, 5, "louvre");
    }
    if (blue && blue.mark !== "none") {
      const h = 0.36;
      const word = blue.mark === "wordmark";
      const at = v.bay ? 4.72 : 2.05;
      const wordStart = at + 0.42;
      // the vans' luggage space lies toward the low end on both sides
      const cx = v.bay ? (s > 0 ? at : 11.05 - at) : X(word ? at : 4.85);
      m.scope("emblem", () => {
        cdCoachLogo(c, s, cx, v.bay ? 1.22 : 1.28, h, s * 1.506, blue.ink, false);
        if (word) m.scope("wordmark", () => label(c, vol, s, blue.ink, CD_WORDMARK, cx + s * (wordStart - at + 0.73), v.bay ? 1.3 : 1.36, 0.22, 0.006, 1.46, 0.19));
      });
      if (v.bay) luggageSigns(c, vol, s, 5.55, 2.1, "classMark");
    }
  };

  const ends: Array<[number, number, string]> = v.bandedEnds ? bands : blue ? [[0.9, 3.2, leaf], [3.2, 4.3, "roof"]] : [[0.9, 4.3, leaf]];
  return {
    spec: {
      body,
      palette,
      bands,
      ...(v.bandedEnds ? {} : { endPaint: leaf }),
      endDoor: blue ? "navy" : v.endDoor,
      end: centreDoors ? { ...END, door: [10.4, 19, 19.6, 37], doorWindows: [[12.2, 20.2, 17.8, 29]], lampY: v.lampY } : { ...END, lampY: v.lampY },
      emblem: { kind: "cd", mat: "marking" },
      number,
      numberMat: ink,
      numberY: 1.42,
      vents: [],
      ventMat: "vent",
      underframe: v.under.map((i): Pt[] => [[i.x0, i.y0], [i.x1, i.y0], [i.x1, 0.9], [i.x0, 0.9]]),
      steps: "y",
      entrances: { rear: !centreDoors, front: !centreDoors && variant !== "ds" },
      handrails: centreDoors ? [] : atEnds ? [[0.4, 1.2, 2.05], [L - 0.4, 1.2, 2.05]] : [[1.63, 1.1, 1.85], [L - 1.63, 1.1, 1.85]],
      bogie: centreDoors ? (c, xc) => armBogie(c, xc, xc < L / 2 ? 1 : -1) : v.body === "bdmeer" ? (c, xc) => laterGoerlitz(c, xc, xc < L / 2 ? 1 : -1) : goerlitz,
      right: sideOf(v.right),
      left: sideOf(v.left),
    },
    details: {
      endBands: ends,
      type: v.type,
      drip: windowMat,
      dripY: 3.11,
      ...(blue ? { gutter: blue.eave, seamFrom: 3.32 } : {}),
      torpedoes: v.torpedoes,
      // the Beel's two air-conditioning units over its rear end
      ...(variant === "beel" ? { cowls: [[0.7, 1.4], [1.6, 2.4]] as Array<[number, number]> } : {}),
      under: v.under,
      stepEdge: "tread",
      crown: 0.16,
      corner: 2,
      ...(centreDoors ? { oneLeaf: true, leafFittings: plateHandle, fixed: [2, 7, 13], barAt: 0.53 } : atEnds ? { oneLeaf: true } : {}),
      wideDoor: (c, vol, s, d) => shutDoor(c, vol, s, d),
      lettering,
      sideExtras: extras,
    },
  };
}

/** One CD green and white coach (vlakosimdb cd_<variant>). */
export function cdGreenWhiteCoach(params?: ParamValues): MeshBuilder {
  const { spec, details } = coachSpec(params);
  return buildYCoach(spec, details);
}

/** The same coach from afar (docs/models/lod.md): no step cut, three facets to each side of the roof. */
export function cdGreenWhiteCoachFar(params?: ParamValues): MeshBuilder {
  const { spec } = coachSpec(params);
  const { bottom: _, ...body } = spec.body;
  const arch = body.section.filter((p) => p[1] > 3.33 && p[0] >= 0);
  return liveryCoachLod({ ...spec, body: { ...body, section: archSection([[1.5, 0.9], [1.5, 3.2]], [arch[1]!, arch[3]!, arch[arch.length - 1]!]) } });
}
