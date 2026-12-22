// The CD Y-family coaches in their later liveries: four vlakosimdb vehicles
// (cd_bcc, cd_beer, cd_bnb, cd_wrrm) as the values of one `variant` parameter.
// Bcc and Beer are the 24.5 m Y-B 70 coach of Waggonbau Bautzen, Bnb the same plan
// under the lower 4.0 m roof of its XML, WRRm Bautzen's 26.4 m dining car of 1978.
// The layouts follow boxes measured on the native BMPs
// (assets/cd-y-coach/native/<key>/landmarks.json) at 0.1 m a pixel, everything finer
// the photographs (docs/models/recognisable-trains.md "cd-y-coach"); cdYCoachBody.ts
// draws them. See docs/models/czsk-coaches.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import type { PxBox } from "./csdCoaches.ts";
import { liveryCoachLod } from "./lodTrams.ts";
import type { BodyGeo, DoorSpec, LiveryCoachSpec, LiverySide, Paint, Win } from "./liveryCoach.ts";
import { archSection, buildYCoach, type PaintArea, type UnderItem, type YDetails } from "./cdYCoachBody.ts";

export type CdYVariant = "bcc" | "beer" | "bnb" | "wrrm";

export const CD_Y_PARAMS: readonly ParamSpec[] = [
  {
    name: "variant",
    title: "Variant",
    default: "bcc",
    values: [
      { value: "bcc", title: "Bcc" },
      { value: "beer", title: "Beer" },
      { value: "bnb", title: "Bnb" },
      { value: "wrrm", title: "WRRm" },
    ],
  },
];

/** The running number of each variant (UIC, with its check digit), and where it came from. */
export const CD_Y_NUMBERS: Record<CdYVariant, { number: string; source: string }> = {
  bcc: { number: "51 54 59-80 161-6", source: "read on photo-bc-blue-white-side-2008.jpg (a Bc in this livery; the blurred tenth digit follows from the check digit)" },
  beer: { number: "50 54 20-38 118-6", source: "legible on photo-beer-side-praha-vrsovice-2008.jpg" },
  bnb: { number: "50 54 20-29 064-3", source: "illustrative, in the CD format; no photograph of the type" },
  wrrm: { number: "51 54 88-41 031-4", source: "legible on photo-zsr-wrrm-51-54-88-41-031-4.jpg, the same type in blue" },
};

const F = (b: PxBox): Win => [b, "frosted"];
/** An entrance door: a folding leaf, drawn as one that swings inward on the jamb toward the coach's nearer end. */
const door = (x0: number, x1: number, glass: PxBox, paint: DoorSpec["paint"]): DoorSpec => ({ box: [x0, 18, x1, 39.2], glass: [glass], paint, opens: { kind: "swing", leaves: 1, from: x0 < 120 ? "low" : "high" } });
/** Two toilets and ten compartments: the window columns of cd_b, cd_bee and their relatives. */
const Y_COMPARTMENTS: PxBox[] = [31, 50, 69, 88, 107, 125, 144, 163, 182, 201].map((x): PxBox => [x, 19, x + 13, 30]);

/** The foot of the side, turned in a little below 1.1 m, and the wall up to the eave. */
const FOOT: Pt[] = [[1.46, 0.9], [1.5, 1.1], [1.5, 3.2]];
/** The Y's high arch, read on the end view: half width by height. */
const Y_ARCH: Pt[] = [[1.485, 3.32], [1.42, 3.48], [1.3, 3.64], [1.12, 3.79], [0.88, 3.93], [0.58, 4.07], [0.28, 4.165], [0.11, 4.196], [0, 4.2]];
/** The same arch under Bnb's 4.0 m roof. */
const LOW_ARCH: Pt[] = Y_ARCH.map(([z, y]): Pt => [z, 3.2 + (y - 3.2) * 0.8]);
/** The 26.4 m dining car's rounder roof: full shoulders, a flat crown. */
const X_ARCH: Pt[] = [[1.47, 3.34], [1.38, 3.49], [1.22, 3.64], [0.98, 3.78], [0.68, 3.89], [0.34, 3.97], [0, 4.0]];

/** A body of length `L`: the XML's plan, the foot cut 0.14 m higher across the entrances. */
const geo = (L: number, arch: Pt[], bogies: [number, number]): BodyGeo => ({
  length: L,
  section: archSection(FOOT, arch),
  plan: [[0.2, 1.4], [1.6, 1.5], [L - 1.6, 1.5], [L - 0.2, 1.4]],
  top: [[0.2, arch[arch.length - 1]![1]], [L - 0.2, arch[arch.length - 1]![1]]],
  bottom: [[0.2, 1.04], [1.55, 1.04], [1.56, 0.9], [L - 1.56, 0.9], [L - 1.55, 1.04], [L - 0.2, 1.04]],
  bogies,
  canvas: 5,
});

/** The end fittings on the end BMP, the double doors' lights as the photographs show them. */
const END = { gangway: [7, 17, 23, 37] as PxBox, door: [9, 19, 21, 37] as PxBox, doorWindows: [[10.2, 20.2, 13.7, 28.8], [16.3, 20.2, 19.8, 28.8]] as PxBox[], lampY: 1.4, lampZ: 1.03 };

const base = (palette: Record<string, MaterialSpec>): Record<string, MaterialSpec> => ({
  marking: { color: "#262828", roughness: 0.6 },
  emblem: { color: "#f4f6f4", roughness: 0.5 },
  frame: { color: "#c3c8c8", metallic: 0.25, roughness: 0.4 },
  rubber: { color: "#222224", roughness: 0.8 },
  plate: { color: "#3b3c3b", roughness: 0.7 },
  vent: { color: "#b4b8b6", roughness: 0.6 },
  louvre: { color: "#5c605f", roughness: 0.8 },
  roofSeam: { color: "#8d908c", roughness: 0.8 },
  rail: { color: "#d2d5d4", metallic: 0.2, roughness: 0.4 },
  reflector: { color: "#d8322a", roughness: 0.4 },
  table: { color: "#dfe4e2", roughness: 0.6 },
  equipment: { color: "#45443f", roughness: 0.85 },
  lampCock: { color: "#c22a24", roughness: 0.5 },
  bogie: { color: "#403d39", roughness: 0.85 },
  spring: { color: "#64605a", metallic: 0.1, roughness: 0.7 },
  ...palette,
});

/** Paint outlines given for the x = 0 end, and their mirror images at the other. */
const bothEnds = (L: number, list: PaintArea[]): PaintArea[] => [...list, ...list.map((a) => ({ mat: a.mat, poly: a.poly.map(([x, y]): Pt => [L - x, y]) }))];
/**
 * The Beer's ends: red to the corner, a red wedge falling from the door's outer head to the
 * foot past it, and dark blue beyond, its edge slanting under the toilet window.
 */
const BEER_AREAS = bothEnds(24.5, [
  { mat: "red", poly: [[0.3205, 1.13], [0.5, 1.13], [0.5, 3.195], [0.3205, 3.195]] },
  { mat: "red", poly: [[0.5, 1.13], [1.5, 1.13], [1.5, 1.705], [0.5, 3.05]] },
  { mat: "red", poly: [[1.5, 1.13], [1.928, 1.13], [1.5, 1.705]] },
  { mat: "navy", poly: [[1.429, 1.8], [2.6, 1.8], [1.55, 3.195], [0.5, 3.195], [0.5, 3.05]] },
]);
/** The door leaf under the wedge: the red foot line and dark blue. */
const BEER_LEAF: DoorSpec["paint"] = [[0.9, 1.13, "red"], [1.13, 3.4, "navy"]];
/** The ends in boxes, for the distant model: the wedge's red below, dark blue above. */
const BEER_ENDS: Paint[] = [
  { box: [2, 18, 16, 27], mat: "navy" },
  { box: [2, 27, 16, 41], mat: "red" },
  { box: [229, 18, 243, 27], mat: "navy" },
  { box: [229, 27, 243, 41], mat: "red" },
];

/** The WRRm's red window band, broken by a white diagonal that carries on down as a red stripe to the foot. */
const WRRM_BAND: Paint[] = [
  { poly: [[3.3, 18.05], [183, 18.05], [176.5, 31], [3.3, 31]], mat: "red" },
  { poly: [[195, 18.05], [260.7, 18.05], [260.7, 31], [189, 31]], mat: "red" },
  { poly: [[189, 31], [199, 31], [195, 39], [185, 39]], mat: "red" },
  { box: [185, 39, 195, 41], mat: "red" },
];

/** Battery boxes, the converter, air tanks: the Y coach's floor between the bogies. */
const Y_UNDER: UnderItem[] = [
  { kind: "battery", x0: 6.3, x1: 8.7, y0: 0.38 },
  { kind: "box", x0: 9.1, x1: 10.9, y0: 0.4 },
  { kind: "tank", x0: 11.4, x1: 13.4, y0: 0.42 },
  { kind: "box", x0: 14.2, x1: 16.1, y0: 0.4 },
  { kind: "box", x0: 16.4, x1: 18.3, y0: 0.44 },
];
const BEE_UNDER: UnderItem[] = [
  { kind: "box", x0: 7.2, x1: 8.7, y0: 0.4 },
  { kind: "tank", x0: 10.8, x1: 12.8, y0: 0.42 },
  { kind: "battery", x0: 13.4, x1: 15.6, y0: 0.4 },
  { kind: "box", x0: 16.2, x1: 18.4, y0: 0.4 },
];
const WRRM_UNDER: UnderItem[] = [
  { kind: "box", x0: 6.0, x1: 8.6, y0: 0.4 },
  { kind: "box", x0: 8.9, x1: 10.9, y0: 0.4 },
  { kind: "tank", x0: 11.3, x1: 13.7, y0: 0.42 },
  { kind: "box", x0: 14.0, x1: 15.2, y0: 0.5 },
  { kind: "battery", x0: 16.1, x1: 18.2, y0: 0.4 },
  { kind: "box", x0: 18.4, x1: 20.4, y0: 0.4 },
];
/** The items as the outlines the distant model reads. */
const outlines = (items: UnderItem[]): Pt[][] => items.map((i) => [[i.x0, i.y0], [i.x1, i.y0], [i.x1, 0.9], [i.x0, 0.9]]);

type YCoachSpec = { spec: LiveryCoachSpec; details: YDetails; /** The distant model's simpler bands and painted boxes. */ lod?: { bands?: LiveryCoachSpec["bands"]; paint: Paint[] } };

function variantSpec(variant: CdYVariant): YCoachSpec {
  const number = CD_Y_NUMBERS[variant].number;
  const common = { end: END, number, numberY: 1.5, vents: [], ventMat: "vent", steps: "y" as const, entrances: { rear: true, front: true } };
  const signs = (boxes: PxBox[], mat: string) => boxes.map((box) => ({ box, text: "2", mat }));
  /** Two toilets and ten compartments, the toilets frosted on one side. */
  const ySide = (frosted: boolean, sign: string, paint: DoorSpec["paint"], emblem: PxBox, numberAt: number): LiverySide => ({
    windows: [frosted ? F([18, 19, 26, 30]) : [18, 19, 26, 30], ...Y_COMPARTMENTS, frosted ? F([219, 19, 227, 30]) : [219, 19, 227, 30]],
    doors: [door(5, 15, [8.4, 20, 12.8, 29], paint), door(230, 240, [232.2, 20, 236.6, 29], paint)],
    signs: signs([[27, 21, 30, 26], [215, 21, 218, 26]], sign),
    emblem,
    numberAt,
  });
  switch (variant) {
    case "bcc":
      return {
        spec: {
          ...common,
          body: geo(24.5, Y_ARCH, [3.7, 20.8]),
          palette: base({ white: { color: "#dfe4e2", roughness: 0.55 }, blue: { color: "#1b4aa0", roughness: 0.5 }, doorBlue: { color: "#1a4396", roughness: 0.5 }, roof: { color: "#c9cbc6", roughness: 0.75 }, marking: { color: "#1a1c1c", roughness: 0.6 }, curtain: { color: "#8c2430", roughness: 0.9 } }),
          bands: [[0.9, 1.9, "white"], [1.9, 3.2, "blue"], [3.2, 4.3, "roof"]],
          endPaint: "blue",
          endDoor: "doorBlue",
          emblem: { kind: "cd", mat: "marking" },
          numberMat: "marking",
          underframe: outlines(Y_UNDER),
          handrails: [[1.64, 1.15, 2.0], [22.86, 1.15, 2.0]],
          right: ySide(false, "white", "doorBlue", [195, 33, 201, 37], 122.5),
          left: ySide(true, "white", "doorBlue", [43, 33, 49, 37], 123.5),
        },
        details: {
          endBands: [[0.9, 4.3, "blue"]],
          type: "Bc",
          curtains: { sides: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11], mat: "curtain" },
          torpedoes: [[2.2, 0.62], [2.2, -0.62], [22.3, 0.62], [22.3, -0.62]],
          louvres: [[0.6, 1.3, [-1, 1]]],
          under: Y_UNDER,
          stepEdge: "steel",
        },
      };
    case "beer":
      return {
        spec: {
          ...common,
          body: geo(24.5, Y_ARCH, [3.7, 20.8]),
          palette: base({ white: { color: "#e8ebea", roughness: 0.55 }, navy: { color: "#12306c", roughness: 0.5 }, red: { color: "#dc4149", roughness: 0.5 }, roof: { color: "#d4d6d4", roughness: 0.7 }, signBlack: { color: "#262828", roughness: 0.5 }, marking: { color: "#e8ece8", roughness: 0.6 } }),
          bands: [[0.9, 1.13, "red"], [1.13, 1.8, "navy"], [1.8, 3.2, "white"], [3.2, 4.3, "roof"]],
          endPaint: "red",
          endDoor: "red",
          emblem: { kind: "cd", mat: "emblem" },
          numberMat: "marking",
          underframe: outlines(BEE_UNDER),
          handrails: [[1.64, 1.15, 2.0], [22.86, 1.15, 2.0]],
          right: ySide(false, "signBlack", BEER_LEAF, [44, 33, 50, 37], 123.5),
          left: ySide(true, "signBlack", BEER_LEAF, [195, 33, 201, 37], 123.5),
        },
        details: {
          endBands: [[0.9, 4.3, "red"]],
          areas: BEER_AREAS,
          roofBands: [[0.3205, 0.5, "red"], [0.5, 1.55, "navy"], [22.95, 24.0, "navy"], [24.0, 24.1795, "red"]],
          type: "Beer",
          drip: "navy",
          torpedoes: [[2.7, 0.62], [2.7, -0.62], [7.8, 0.15], [12.25, -0.15], [16.7, 0.15], [21.8, 0.62], [21.8, -0.62]],
          under: BEE_UNDER,
          stepEdge: "underframe",
        },
        lod: { paint: BEER_ENDS },
      };
    case "bnb": {
      // the colorizes of cd_bnb are swapped: its z_inc.bmp paints the +z (right) side
      const bnbSide = (frosted: boolean, emblem: PxBox): LiverySide => ({
        windows: [frosted ? F([20, 19, 28, 30]) : [20, 19, 28, 30], ...[32, 50, 68, 86, 104, 122, 140, 158, 176, 194, 212].map((x): PxBox => [x, 19, x + 13, 30])],
        doors: [door(5, 16, [8.8, 20, 13, 29], "bands"), door(229, 240, [232, 20, 236.2, 29], "bands")],
        paint: [{ box: [16, 38, 229, 39], mat: "darkRed" }],
        signs: signs([[28.6, 20, 31.4, 26], [225.6, 20, 228.4, 26]], "darkRed"),
        emblem,
        numberAt: 123.5,
      });
      return {
        spec: {
          ...common,
          body: geo(24.5, LOW_ARCH, [3.7, 20.8]),
          palette: base({ cream: { color: "#ece7bd", roughness: 0.55 }, red: { color: "#b0141a", roughness: 0.5 }, darkRed: { color: "#7e0c0c", roughness: 0.5 }, roof: { color: "#8f9191", roughness: 0.7 }, vent: { color: "#7b7e7e", roughness: 0.7 }, table: { color: "#3a3a38", roughness: 0.6 }, marking: { color: "#e6e6e0", roughness: 0.6 } }),
          bands: [[0.9, 1.9, "red"], [1.9, 3.2, "cream"], [3.2, 4.1, "roof"]],
          endDoor: "red",
          emblem: { kind: "cd", mat: "emblem" },
          numberMat: "marking",
          underframe: outlines(Y_UNDER),
          handrails: [[1.72, 1.15, 2.0], [22.78, 1.15, 2.0]],
          right: bnbSide(true, [33, 32, 39, 36]),
          left: bnbSide(false, [199, 32, 205, 36]),
        },
        details: {
          endBands: [[0.9, 1.9, "red"], [1.9, 4.1, "cream"]],
          type: "Bnb",
          torpedoes: [[2.2, 0.62], [2.2, -0.62], [22.3, 0.62], [22.3, -0.62]],
          louvres: [[0.6, 1.3, [-1, 1]]],
          under: Y_UNDER,
          stepEdge: "steel",
        },
      };
    }
    case "wrrm": {
      // from the closed end: the dining room's five windows, the kitchen's three, the service door, the last two
      const windows = [16, 33, 50, 67, 84, 115, 139, 163, 208, 225].map((x): Win => [x, 20, x + 12, 30]);
      const wrSide = (): LiverySide => ({
        windows,
        doors: [door(249, 259, [251, 20, 255.2, 29], "red")],
        paint: WRRM_BAND,
        seams: [[185, 18.3, 194, 38.5]],
        emblem: [36, 33, 42, 37],
        numberAt: 160,
      });
      return {
        spec: {
          ...common,
          body: geo(26.4, X_ARCH, [3.7, 22.7]),
          palette: base({ white: { color: "#e6eae8", roughness: 0.55 }, red: { color: "#d8232a", roughness: 0.5 }, roof: { color: "#dfe2de", roughness: 0.7 }, curtain: { color: "#d9d7cd", roughness: 0.9 }, forkSign: { color: "#f0f2ee", roughness: 0.5 }, marking: { color: "#1a1c1c", roughness: 0.6 }, tread: { color: "#d6b526", roughness: 0.6 } }),
          bands: [[0.9, 3.2, "white"], [3.2, 4.1, "roof"]],
          endPaint: "red",
          endDoor: "red",
          emblem: { kind: "cd", mat: "marking" },
          numberMat: "marking",
          roofBoxes: [[13.5, 14.8, 0.36, 0.13], [17.4, 19.5, 0.36, 0.13]],
          underframe: outlines(WRRM_UNDER),
          entrances: { rear: false, front: true },
          handrails: [[1.05, 1.15, 2.2], [24.76, 1.15, 2.0]],
          right: wrSide(),
          left: wrSide(),
        },
        details: {
          endBands: [[0.9, 4.1, "red"]],
          type: "WRRm",
          curtains: { net: [1, 2, 3, 4, 5], mat: "curtain" },
          torpedoes: [[11.6, 0.62], [14.9, 0.62], [16.2, 0.62], [17.5, 0.62], [18.8, 0.62], [24.4, 0.62], [1.1, -0.62], [12.5, -0.62]],
          cowls: [[13.5, 14.8], [17.4, 18.3], [18.6, 19.5]],
          louvres: [[11.0, 11.7, [-1]]],
          grilles: [[13.05, 1.12, 13.7, 1.78]],
          forks: [[1.05, 2.55], [24.1, 2.55]],
          under: WRRM_UNDER,
          stepEdge: "tread",
        },
        // the red band as a band, broken by the white panel
        lod: { bands: [[0.9, 1.9, "white"], [1.9, 3.2, "red"], [3.2, 4.1, "roof"]], paint: [{ box: [180, 18, 192, 31], mat: "white" }] },
      };
    }
  }
}

/** One CD Y-family coach in a later livery (vlakosimdb cd_<variant>). */
export function cdYCoach(params?: ParamValues): MeshBuilder {
  const { spec, details } = variantSpec(resolveParams(CD_Y_PARAMS, params).variant as CdYVariant);
  return buildYCoach(spec, details);
}

/** The same coach from afar (docs/models/lod.md): the livery coach adapter of lodTrams.ts. */
export function cdYCoachLod(params?: ParamValues): MeshBuilder {
  const { spec, lod } = variantSpec(resolveParams(CD_Y_PARAMS, params).variant as CdYVariant);
  // the body without its step cut and with three facets to each side of the roof
  const { bottom: _, ...body } = spec.body;
  const arch = body.section.filter((p) => p[1] > 3.2 && p[0] >= 0);
  const plain: BodyGeo = { ...body, section: archSection([[1.5, 0.9], [1.5, 3.2]], [arch[2]!, arch[4]!, arch[arch.length - 1]!]) };
  const paint = lod ? { paint: lod.paint } : {};
  return liveryCoachLod({ ...spec, body: plain, bands: lod?.bands ?? spec.bands, right: { ...spec.right, ...paint }, left: { ...spec.left, ...paint } });
}
