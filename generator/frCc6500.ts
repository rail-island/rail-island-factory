// The SNCF CC 6500 (proc-vehicle-sncf-cc6500): Alsthom's C'C' of 1969 - 1975,
// Paul Arzens's "nez casse" in its most powerful form (5,900 kW, 200 km/h, two
// monomotor bogies with their two gear ratios). The ends are drawn in
// frCc6500Nose.ts, the sides, roof and running gear in frCc6500Car.ts, both
// measured on the reference photographs (assets/sncf-cc6500/SOURCES.md); this
// file holds the liveries and the distant model.
//
// - the published figures: 20.19 m over the buffers, 3.0 m wide (3.066 m over the
//   plastic and stainless panels of the second and third series); bogie centres
//   11.99 m, bogie wheelbase 3.216 m, 1.14 m wheels; 115 - 119 t;
// - the grilles by series: long horizontal louvres (6501 - 6538), seven plastic
//   panels set off toward one end (6539 - 6559, the "Maurienne" units), seven
//   stainless panels set off the same way (6560 - 6574);
// - liveries: Arzens's "coup de soleil" in metallic grey with the Capitole red
//   field between two orange lines (key `capitole`, 6530, first series); the
//   Maurienne units' dark blue-green with white bands and their third-rail shoes
//   (key `maurienne`, 6558 as delivered in 1972, shoes until 1976); and the
//   "beton" grey with one orange band, worn only by 6512 and 6568 (key `beton`,
//   6568, third series; drawn after the BB 22200's beton, no photograph of a CC
//   on Commons).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { c, KIT_PALETTE } from "./czElectricKit.ts";
import type { Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { ends, shell, LEDGE, SILL, VISOR, W, WALL_TOP, type BodyPaint } from "./frCc6500Nose.ts";
import { AXLES, BOGIE_X, DOOR, gear, roof, sides, WHEEL_R, type Scheme } from "./frCc6500Car.ts";

// --- liveries ----------------------------------------------------------------------

export interface Cc6500Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  paint: BodyPaint;
  /** The distant model's sides and ends: the scheme's fields as plain bands. */
  lodSide: readonly Band[];
  lodEnd: readonly Band[];
  number: string;
  scheme: Scheme;
  /** The grilles of the series the photographed unit belongs to. */
  series: 1 | 2 | 3;
  /** The photograph of this unit (6568: of its sister 6572, no photograph of it is at hand). */
  photo: string;
}

const ORANGE = c("#ef7b1c", 0.4);
const CAB_GREY = c("#474d52", 0.35);
const SILVER: MaterialSpec = { color: "#b7bbbd", metallic: 0.45, roughness: 0.35 };
const CAPITOLE_RED = c("#a3202d", 0.35);

/** Where the lower box changes to the red sill (6530, 6572). */
const SOLE = 1.2;

export const CC6500_LIVERIES: Record<string, Cc6500Livery> = {
  capitole: {
    title: "Capitole",
    palette: {
      body: SILVER, red: CAPITOLE_RED, orange: ORANGE, cabGrey: CAB_GREY, roofGrey: c("#989ea2", 0.5), crown: c("#7c8184", 0.7),
      ink: c("#26282b", 0.6), plateField: CAPITOLE_RED, louvreRed: c("#5a131b", 0.7), pod: CAPITOLE_RED, logo: ORANGE, rail: c("#c9cdcf", 0.4),
    },
    paint: {
      face: [[0, 2.005, "red"], [2.005, 2.115, "orange"], [2.115, 9, "red"]], corner: "body",
      low: [[0, SOLE, "red"], [SOLE, 9, "body"]], lowSide: [[0, SOLE, "red"], [SOLE, 9, "body"]],
      bonnet: "body", cab: "cabGrey", side: [[0, 9, "body"]], visor: "body", roof: "roofGrey", crown: "crown",
    },
    lodSide: [[0, SOLE, "red"], [SOLE, 1.95, "body"], [1.95, 2.05, "orange"], [2.05, 3.33, "red"], [3.33, WALL_TOP, "orange"], [WALL_TOP, 4.4, "roofGrey"]],
    lodEnd: [[0, SOLE, "red"], [SOLE, LEDGE, "body"], [LEDGE, 2.27, "red"], [2.27, 2.8, "body"], [2.8, WALL_TOP, "cabGrey"], [WALL_TOP, 4.4, "roofGrey"]],
    number: "6530", scheme: "arzens", series: 1, photo: "photo-cc-6530-paris-lyon-sept-2013.jpg",
  },
  maurienne: {
    title: "Maurienne green",
    palette: {
      body: c("#2a5a4b", 0.4), white: c("#ebece7"), roofGrey: c("#3a6457", 0.6), crown: c("#2c4d43", 0.75),
      ink: c("#ebece7"), plateField: c("#2a5a4b", 0.4), panelDark: c("#1d4035", 0.7), pod: c("#2a5a4b", 0.4), logo: c("#2a5a4b", 0.4), rail: c("#3f6f60", 0.45),
    },
    paint: {
      face: [[0, 1.97, "body"], [1.97, 2.13, "white"], [2.13, 9, "body"]], corner: "body",
      low: [[0, 9, "body"]], lowSide: [[0, SOLE, "body"], [SOLE, 9, "white"]],
      bonnet: "body", cab: "body", side: [[0, 9, "body"]], visor: "white", roof: "roofGrey", crown: "crown",
    },
    lodSide: [[0, SOLE, "body"], [SOLE, LEDGE, "white"], [LEDGE, WALL_TOP, "body"], [WALL_TOP, VISOR, "white"], [VISOR, 4.4, "roofGrey"]],
    lodEnd: [[0, 1.97, "body"], [1.97, 2.13, "white"], [2.13, WALL_TOP, "body"], [WALL_TOP, VISOR, "white"], [VISOR, 4.4, "roofGrey"]],
    number: "6558", scheme: "maurienne", series: 2, photo: "photo-cc-6558-14440133560.jpg",
  },
  beton: {
    title: "Beton",
    palette: {
      body: c("#a4a7a5", 0.55), orange: ORANGE, cabGrey: CAB_GREY, roofGrey: c("#8d9294", 0.65), crown: c("#747a7c", 0.75), darkGrey: c("#50555a", 0.6),
      ink: c("#26282b", 0.6), plateField: c("#50555a", 0.6), pod: c("#a4a7a5", 0.55), logo: ORANGE, rail: c("#c3c6c4", 0.45),
    },
    paint: {
      face: [[0, 1.96, "body"], [1.96, 2.14, "orange"], [2.14, 9, "body"]], corner: "body",
      low: [[0, SOLE, "darkGrey"], [SOLE, 9, "body"]], lowSide: [[0, SOLE, "darkGrey"], [SOLE, 9, "body"]],
      bonnet: "body", cab: "cabGrey", side: [[0, 9, "body"]], visor: "body", roof: "roofGrey", crown: "crown",
    },
    lodSide: [[0, SOLE, "darkGrey"], [SOLE, 1.96, "body"], [1.96, 2.14, "orange"], [2.14, WALL_TOP, "body"], [WALL_TOP, 4.4, "roofGrey"]],
    lodEnd: [[0, SOLE, "darkGrey"], [SOLE, 1.96, "body"], [1.96, 2.14, "orange"], [2.14, 2.8, "body"], [2.8, WALL_TOP, "cabGrey"], [WALL_TOP, 4.4, "roofGrey"]],
    number: "6568", scheme: "beton", series: 3, photo: "photo-cc-6572-mulhouse-fra-001.jpg",
  },
};

export const CC6500_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(CC6500_LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Cc6500Livery => CC6500_LIVERIES[resolveParams(CC6500_PARAMS, v).livery!]!;

const paletteOf = (l: Cc6500Livery): Record<string, MaterialSpec> => ({
  ...KIT_PALETTE,
  rim: c("#9a9fa1", 0.45), groove: c("#1f2123", 0.8), louvre: c("#3a3f43", 0.85), slat: c("#878d90", 0.6),
  bogie: c("#3a3e42", 0.8), gear: c("#53595e", 0.75), steel: c("#6a6f74", 0.5), spring: c("#2c2f32", 0.65), wheel: c("#45484c", 0.6), underframe: c("#2b2e31", 0.85),
  plough: c("#565b60", 0.6), inox: { color: "#c3c7c9", metallic: 0.6, roughness: 0.3 }, inoxRib: { color: "#9ea3a6", metallic: 0.6, roughness: 0.35 },
  roofBox: c("#8a8f92", 0.6), boxGreen: c("#8b9290", 0.65), horn: c("#5c6165", 0.5), white: c("#ebece7"), wiper: c("#33363a", 0.6),
  chrome: { color: "#868d91", metallic: 0.5, roughness: 0.3 }, ledge: c("#9da2a4", 0.6), buffer: c("#3b3e42", 0.75), wear: c("#6f6a62", 0.8),
  hose: c("#1b1c1e", 0.8), pipe: c("#a9adaf", 0.5), cock: c("#c22a28", 0.5),
  ...l.palette,
});

/** The CC 6500 in a livery. */
export function sncfCc6500(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => shell(m, l.paint));
  m.scope("ends", () => ends(m, { number: l.number, plough: l.scheme === "maurienne" }));
  m.scope("sides", () => sides(m, l));
  m.scope("roof equipment", () => roof(m, l.series === 1));
  m.scope("running gear", () => gear(m, l.scheme === "maurienne"));
  return m;
}

/** The distant model's profile: the leaning face, the flat bonnet, the cab front leaning out over it. */
function farSpec(l: Cc6500Livery): LocoSpec {
  return {
    palette: paletteOf(l),
    y0: SILL - 0.1,
    tip: [[SILL - 0.1, 9.55], [LEDGE, 9.59], [2.27, 9.77], [2.56, 9.56], [2.8, 9.055], [WALL_TOP, 9.32], [3.84, 9.15]],
    hw: [[SILL - 0.1, W], [WALL_TOP, W], [3.84, 1.27]],
    endPlan: () => [[0, 0], [1.27, 0.11], [W, 0.29]],
    corner: "end",
    side: l.lodSide, end: l.lodEnd, roof: "crown",
    buffers: 10.095, beam: 9.55,
    frame: { y0: 0.88, y1: SILL - 0.1, half: 9.3, hw: 1.42, mat: "underframe" },
    bogies: [-BOGIE_X, BOGIE_X].map((xc) => ({ xc, axles: [...AXLES], wheelR: WHEEL_R, frameTop: 1.0 })),
    sideItems: [{ kind: "window", name: "door window", x: [7.5, 7.94], y: DOOR.win, mirror: true }],
    endItems: [{ kind: "window", name: "windscreens", z: [-1.23, 1.23], y: [2.84, 3.42] }],
    roofItems: [
      { name: "rheostat housing", x: [-2.8, 2.8], w: [1.0, 0.66], y: [3.83, 4.42], mat: "roofBox" },
      { name: "front fairing", x: [6.05, 7.6], w: [1.15, 1.05], y: [3.83, 4.14], mat: "roofBox" },
      { name: "rear fairing", x: [-7.6, -6.05], w: [1.15, 1.05], y: [3.83, 4.14], mat: "roofBox" },
    ],
    underItems: [[-0.9, 2.6, 0.42, 0.88, 1.38]],
    number: l.number,
  };
}

/** The distant model: the kit's box locomotive from the same profile and paint. */
export function sncfCc6500Lod(v?: ParamValues): MeshBuilder {
  return boxLocoLod(farSpec(liveryOf(v)));
}
