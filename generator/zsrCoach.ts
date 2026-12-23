// The ZSR (Slovak railways) coaches: eight vlakosimdb vehicles (zsr_a, zsr_ab,
// zsr_b, zsr_bh, zsr_bds, zsr_bdmeer, zsr_wrrm, zsr_apee) as the values of one
// `variant` parameter. A, AB, B, Bh, BDs and Apee are the 24.5 m Bautzen UIC-Y
// coach, BDmeer and WRRm its 26.4 m sisters. The paint follows the native BMPs
// (assets/zsr-coach/native/<key>/landmarks.json, 0.1 m a pixel), the build and the
// layouts the photographs of the same types (assets/zsr-coach/SOURCES.md); the body
// is cdYCoachBody.ts, the later bogie, lookout bay and luggage doors zsrCoachParts.ts.
// See docs/models/czsk-coaches.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import type { PxBox } from "./csdCoaches.ts";
import { liveryCoachLod } from "./lodTrams.ts";
import type { BodyGeo, DoorSpec, EndSpec, LiveryCoachSpec, LiverySide, Paint, Win } from "./liveryCoach.ts";
import { archSection, buildYCoach, type UnderItem, type YDetails } from "./cdYCoachBody.ts";
import { laterGoerlitz, lookoutBay, luggageDoor } from "./zsrCoachParts.ts";

export type ZsrVariant = "a" | "ab" | "b" | "bh" | "bds" | "bdmeer" | "wrrm" | "apee";

export const ZSR_PARAMS: readonly ParamSpec[] = [
  {
    name: "variant",
    title: "Variant",
    default: "b",
    values: [
      { value: "a", title: "A" },
      { value: "ab", title: "AB" },
      { value: "b", title: "B" },
      { value: "bh", title: "Bh" },
      { value: "bds", title: "BDs" },
      { value: "bdmeer", title: "BDmeer" },
      { value: "wrrm", title: "WRRm" },
      { value: "apee", title: "Apee" },
    ],
  },
];

/** The running number of each variant (UIC, country code 56, with its check digit), and where it came from. */
export const ZSR_NUMBERS: Record<ZsrVariant, { number: string; source: string }> = {
  a: { number: "51 56 19-41 015-9", source: "illustrative, ZSR A 19-41 series; no legible photograph of the red livery" },
  ab: { number: "50 56 39-41 001-6", source: "the AB 50 56 39-41 001-6 photographed in a later ZSSK livery (photo-ab-50-56-39-41-001-6.jpg)" },
  b: { number: "51 56 20-41 816-7", source: "the B photographed in a later ZSSK livery (photo-zssk-b-51-56-20-41-816-7.jpg)" },
  bh: { number: "50 56 21-18 300-1", source: "legible on photo-pps-bh-50-56-21-18-300-1.jpg, a Bh in the older green" },
  bds: { number: "51 56 82-40 348-7", source: "legible on photo-bds-zssk-praha-2014.jpg" },
  bdmeer: { number: "50 56 82-44 012-6", source: "illustrative, in the ZSR format; no photograph of the type" },
  wrrm: { number: "51 56 88-41 058-5", source: "the WRRm photographed in a later ZSSK livery (photo-zssk-wrrm-51-56-88-41-058-5-2020-08-02.jpg)" },
  apee: { number: "61 56 19-70 016-9", source: "read on photo-praha-hlavni-nadrazi-vuz-apeer.jpg, an Apeer in a later ZSSK livery (blurred; the check digit agrees)" },
};

const H = 5;
const F = (b: PxBox): Win => [b, "frosted"];
/** An entrance door, drawn as a leaf that swings inward on the jamb toward the coach's nearer end (doors.ts). */
const door = (box: PxBox, glass: PxBox, paint: DoorSpec["paint"] = "orange"): DoorSpec => ({ box, glass: [glass], paint, opens: { kind: "swing", leaves: 1, from: box[0] < 130 ? "low" : "high" } });
/** The luggage compartment's double doors; they stay shut. */
const LUGGAGE: DoorSpec = { box: [69, 18, 86, 38], glass: [[72.2, 19.6, 75.7, 29], [79.3, 19.6, 82.8, 29]], paint: "bands" };
/** The Y coach's folding doors: the light tall and narrow with round ends, near the handle. */
const Y_DOORS = [door([5, 18, 15, 39.2], [8.6, 19.4, 12.8, 29.9]), door([230, 18, 240, 39.2], [232.2, 19.4, 236.4, 29.9])];
/** Toilet window, nine first class compartments at 2.1 m, toilet window (zsr_a, zsr_ab; the photographed AB and Apeer). */
const A_BAYS = [32, 53, 74, 95, 116, 137, 158, 179, 200].map((x): PxBox => [x, 19, x + 13, 30]);
const toilets = (inner: PxBox[], frostedRear = true, frostedFront = true): Win[] => [frostedRear ? F([18, 19, 26, 30]) : [18, 19, 26, 30], ...inner, frostedFront ? F([219, 19, 227, 30]) : [219, 19, 227, 30]];
/** Ten second class compartments (zsr_b; the photographed B). */
const B_BAYS = [31, 50, 69, 88, 107, 125, 144, 163, 182, 201].map((x): PxBox => [x, 19, x + 13, 30]);
/** The Bh's open saloon: eleven bays at 1.8 m and one toilet window, as photographed. */
const BH_WINDOWS: Win[] = [...Array.from({ length: 11 }, (_, k): PxBox => [20 + 18 * k, 19, 33 + 18 * k, 30]), F([217, 19, 225, 30])];

/** The foot of the side, turned in a little below 1.1 m, and the wall up to the eave. */
const FOOT: Pt[] = [[1.46, 0.9], [1.5, 1.1], [1.5, 3.2]];
/** The Y coach's high arch: half width by height, evenly round (photo-aeer-61-56-19-70-044-1). */
const Y_ARCH: Pt[] = [[1.485, 3.358], [1.42, 3.548], [1.3, 3.726], [1.12, 3.89], [0.9, 4.019], [0.64, 4.117], [0.36, 4.176], [0.14, 4.197], [0, 4.2]];
/** The 26.4 m coaches' rounder roof: full shoulders, a flat crown (photo-csd-bdmeer). */
const X_ARCH: Pt[] = [[1.47, 3.409], [1.38, 3.574], [1.22, 3.724], [0.98, 3.852], [0.68, 3.941], [0.34, 3.988], [0, 4]];
/** A body of length `L`: the XML's plan, the foot cut 0.14 m higher across the entrances. */
const geo = (L: number, arch: Pt[], bogies: [number, number]): BodyGeo => ({
  length: L,
  section: archSection(FOOT, arch),
  plan: [[0.2, 1.4], [1.6, 1.5], [L - 1.6, 1.5], [L - 0.2, 1.4]],
  top: [[0.2, arch[arch.length - 1]![1]], [L - 0.2, arch[arch.length - 1]![1]]],
  bottom: [[0.2, 1.04], [1.55, 1.04], [1.56, 0.9], [L - 1.56, 0.9], [L - 1.55, 1.04], [L - 0.2, 1.04]],
  bogies,
  canvas: H,
});
const Y_BODY = geo(24.5, Y_ARCH, [3.7, 20.8]);
const LONG_BODY = geo(26.4, X_ARCH, [3.7, 22.7]);

/** The end's double doors with their round-cornered lights. */
const END: EndSpec = { gangway: [7, 17, 23, 37], door: [9, 19, 21, 37], doorWindows: [[10.2, 20.2, 13.7, 28.8], [16.3, 20.2, 19.8, 28.8]], lampY: 1.4, lampZ: 1.03 };
/** The rebuilt first class coach's single end door with a long slot of glass (photo-aeer-61-56-19-70-044-1). */
const SLOT_END: EndSpec = { ...END, door: [9.5, 19, 20.5, 37], doorWindows: [[11.4, 20.6, 13.6, 33]] };

const PALETTE: Record<string, MaterialSpec> = {
  red: { color: "#bf0f0f", roughness: 0.5 },
  darkRed: { color: "#901700", roughness: 0.5 },
  white: { color: "#fbfbfb", roughness: 0.5 },
  pink: { color: "#ffc0c0", roughness: 0.5 },
  yellow: { color: "#ffe200", roughness: 0.5 },
  orange: { color: "#ff571f", roughness: 0.5 },
  roof: { color: "#c0c0c0", roughness: 0.7 },
  emblem: { color: "#fbf4f4", roughness: 0.5 },
  marking: { color: "#f2f2f2", roughness: 0.6 },
  // the photographs' fittings
  frame: { color: "#c3c8c8", metallic: 0.25, roughness: 0.4 },
  rubber: { color: "#222224", roughness: 0.8 },
  plate: { color: "#3b3c3b", roughness: 0.7 },
  vent: { color: "#aeb1af", roughness: 0.6 },
  louvre: { color: "#5c605f", roughness: 0.8 },
  roofSeam: { color: "#8d908c", roughness: 0.8 },
  rail: { color: "#d2d5d4", metallic: 0.2, roughness: 0.4 },
  reflector: { color: "#d8322a", roughness: 0.4 },
  table: { color: "#dfe4e2", roughness: 0.6 },
  equipment: { color: "#45443f", roughness: 0.85 },
  lampCock: { color: "#c22a24", roughness: 0.5 },
  bogie: { color: "#403d39", roughness: 0.85 },
  spring: { color: "#64605a", metallic: 0.1, roughness: 0.7 },
  damper: { color: "#2d2d2c", roughness: 0.6 },
};

/**
 * The ZSR stripes: white rows 33 and 35 with a pale line between (y 1.4..1.7),
 * in the given column runs, and the dark red line at row 38 (y 1.1..1.2).
 */
function stripes(runs: Array<[number, number]>, dark: Array<[number, number]>, white = "white", pale = "pink", deep = "darkRed"): Paint[] {
  return [
    ...runs.map(([a, b]): Paint => ({ box: [a, 33, b, 36], mat: white })),
    ...runs.map(([a, b]): Paint => ({ box: [a, 34, b, 35], mat: pale, layer: 1 })),
    ...dark.map(([a, b]): Paint => ({ box: [a, 38, b, 39], mat: deep })),
  ];
}

/** Yellow class numerals in a thin frame, as the BMPs' yellow figures and the Apeer's sign. */
const signs = (list: Array<[PxBox, string]>) => list.map(([box, text]) => ({ box, text, mat: "yellow" }));

/** The boxes between the bogies, read off the photographs of the AB and the B. */
const Y_UNDER: UnderItem[] = [
  { kind: "battery", x0: 8.4, x1: 10.7, y0: 0.36 },
  { kind: "tank", x0: 11.0, x1: 12.8, y0: 0.44 },
  { kind: "box", x0: 13.2, x1: 15.2, y0: 0.4 },
];
/** The Bh's two pale boxes, far apart (photo-pps-bh-50-56-21-18-300-1). */
const BH_UNDER: UnderItem[] = [
  { kind: "box", x0: 6.9, x1: 8.1, y0: 0.34 },
  { kind: "box", x0: 12.8, x1: 15.0, y0: 0.42 },
];
const BDS_UNDER: UnderItem[] = [
  { kind: "tank", x0: 11.1, x1: 12.9, y0: 0.44 },
  { kind: "box", x0: 13.4, x1: 15.5, y0: 0.4 },
  { kind: "battery", x0: 16.3, x1: 18.4, y0: 0.4 },
];
const BDMEER_UNDER: UnderItem[] = [
  { kind: "tank", x0: 11.0, x1: 12.9, y0: 0.44 },
  { kind: "box", x0: 13.4, x1: 15.4, y0: 0.4 },
  { kind: "battery", x0: 15.7, x1: 18.5, y0: 0.4 },
];
const WRRM_UNDER: UnderItem[] = [
  { kind: "battery", x0: 7.6, x1: 10.2, y0: 0.4 },
  { kind: "box", x0: 10.9, x1: 12.1, y0: 0.42 },
  { kind: "tank", x0: 12.4, x1: 14.6, y0: 0.44 },
  { kind: "box", x0: 15.4, x1: 18.6, y0: 0.42 },
];
const APEE_UNDER: UnderItem[] = [
  { kind: "box", x0: 5.7, x1: 7.9, y0: 0.4 },
  { kind: "box", x0: 9.2, x1: 9.9, y0: 0.52 },
  { kind: "box", x0: 11.4, x1: 12.7, y0: 0.42 },
  { kind: "battery", x0: 13.2, x1: 16.4, y0: 0.44 },
];
/** The items as the outlines the distant model reads. */
const outlines = (items: UnderItem[]): Pt[][] => items.map((i) => [[i.x0, i.y0], [i.x1, i.y0], [i.x1, 0.9], [i.x0, 0.9]]);

/** The type's code on the side, before the number. */
const TYPE: Record<ZsrVariant, string> = { a: "A", ab: "AB", b: "B", bh: "Bh", bds: "BDs", bdmeer: "BDmeer", wrrm: "WRRm", apee: "Apee" };

interface ZsrSpec {
  spec: LiveryCoachSpec;
  details: YDetails;
}
interface ZsrOptions {
  long?: boolean;
  palette?: Record<string, MaterialSpec>;
  entrances?: LiveryCoachSpec["entrances"];
  handrails?: LiveryCoachSpec["handrails"];
  /** The later bogie (zsrCoachParts.ts) in place of the Goerlitz V. */
  laterBogie?: boolean;
  details?: Partial<YDetails>;
}

function coach(variant: ZsrVariant, right: LiverySide, left: LiverySide, under: UnderItem[], torpedoes: Array<[number, number]>, o: ZsrOptions = {}): ZsrSpec {
  const body = o.long ? LONG_BODY : Y_BODY;
  const L = body.length;
  return {
    spec: {
      body,
      palette: { ...PALETTE, ...o.palette },
      bands: [[0.9, 3.2, "red"], [3.2, 4.3, "roof"]],
      endDoor: "red",
      end: END,
      emblem: { kind: "zsr", mat: "emblem" },
      number: `${TYPE[variant]} ${ZSR_NUMBERS[variant].number}`,
      numberMat: "marking",
      numberY: 1.26,
      vents: [],
      ventMat: "vent",
      underframe: outlines(under),
      steps: "y",
      entrances: o.entrances ?? { rear: true, front: true },
      handrails: o.handrails ?? [[1.64, 1.15, 2.0], [L - 1.64, 1.15, 2.0]],
      ...(o.laterBogie ? { bogie: (c, xc) => laterGoerlitz(c, xc, xc < L / 2 ? 1 : -1) } : {}),
      right,
      left,
    },
    details: {
      // the side's paint runs round the corner; the roof's carries on down over the end to the eave
      endBands: [[0.9, 3.2, "red"], [3.2, 4.3, "roof"]],
      type: "",
      drip: "red",
      torpedoes,
      under,
      stepEdge: "steel",
      crown: 0.2,
      halfFrosted: true,
      wideDoor: (c, v, s, d, paint) => luggageDoor(c, v, s, d, paint, H, "red", "steel"),
      ...o.details,
    },
  };
}

/** A ventilator over each toilet. */
const END_VENTS: Array<[number, number]> = [[2.5, 0.62], [2.5, -0.62], [22.0, 0.62], [22.0, -0.62]];

function variantSpec(variant: ZsrVariant): ZsrSpec {
  switch (variant) {
    case "a":
    case "ab": {
      // A: the yellow first class line over the whole coach; AB: over the first class half (x >= 13.3 m)
      const yellow: Paint = { box: [variant === "a" ? 15 : 133, 18, 230, 19], mat: "yellow" };
      const side: LiverySide = {
        windows: toilets(A_BAYS),
        doors: Y_DOORS,
        paint: [yellow, ...stripes([[18, 54], [65, 228]], [[14, 56], [59, 231]])],
        signs: signs([[[27, 21, 30, 27], variant === "a" ? "1" : "2"], [[215, 21, 218, 27], "1"]]),
        emblem: [56, 31, 65, 38],
        numberAt: 140,
      };
      return coach(variant, side, side, Y_UNDER, END_VENTS);
    }
    case "b": {
      const right: LiverySide = {
        windows: toilets(B_BAYS),
        doors: Y_DOORS,
        paint: stripes([[18, 51], [62, 228]], [[14, 231]]),
        signs: signs([[[27, 21, 30, 27], "2"], [[215, 21, 218, 27], "2"]]),
        emblem: [52, 31, 61, 38],
        numberAt: 140,
      };
      // the louvre amid the side stands on both photographs of the type
      return coach(variant, right, { ...right, windows: toilets(B_BAYS, false, false) }, Y_UNDER, END_VENTS, { details: { grilles: [[12.0, 1.22, 12.5, 1.84]] } });
    }
    case "bh": {
      const side: LiverySide = {
        windows: BH_WINDOWS,
        doors: Y_DOORS,
        paint: stripes([[18, 53], [61, 228]], [[14, 54], [59, 231]], "white", "paleGreen", "darkGreen"),
        signs: signs([[[15.8, 21, 18.8, 27], "2"], [[213.6, 21, 216.4, 27], "2"]]),
        emblem: [53, 31, 61, 38],
        numberAt: 140,
      };
      return coach(variant, side, side, BH_UNDER, [[4.0, 0.45], [8.0, 0.45], [12.2, 0.45], [16.2, 0.45], [20.1, 0.45]], {
        palette: { red: { color: "#00a040", roughness: 0.5 }, darkGreen: { color: "#007000", roughness: 0.5 }, paleGreen: { color: "#c0ffc0", roughness: 0.5 } },
      });
    }
    case "bds": {
      const side: LiverySide = {
        windows: [[18, 19, 26, 30], [108, 19, 116, 30], ...[125, 144, 163, 182, 201].map((x): PxBox => [x, 19, x + 13, 30]), [219, 19, 227, 30]],
        doors: [...Y_DOORS, LUGGAGE],
        paint: stripes([[18, 50], [61, 69], [70, 77], [78, 119], [126, 228]], [[14, 70], [85, 231]]),
        signs: signs([[[215, 21, 218, 27], "2"]]),
        emblem: [51, 31, 60, 38],
        numberAt: 160,
      };
      return coach(variant, side, side, BDS_UNDER, [[4.1, 0.3], [8.2, 0.3], [12.25, 0.3], [16.3, 0.3], [20.4, 0.3]], {
        details: { sideExtras: (c, _v, s) => c.m.scope("lookout bay", () => lookoutBay(c, s, 3.2, 4.42, 0.042, "red", [36, 19.8, 41.2, 29.2], [[32.8, 19.8, 34.6, 29.2], [42.6, 19.8, 44, 29.2]], H)) },
      });
    }
    case "bdmeer": {
      const doors = (first: PxBox): DoorSpec[] => [door(first, [first[0] + 3.6, 19.8, first[0] + 7.6, 31.4]), { ...LUGGAGE, glass: [[72.2, 20, 75.7, 29.4], [79.3, 20, 82.8, 29.4]] }, door([249, 19, 259, 44], [251.4, 19.8, 255.4, 31.4])];
      const windows: Win[] = [[25, 19, 38, 30], [44, 19, 57, 30], ...[112, 131, 150, 169, 188, 207].map((x): PxBox => [x, 19, x + 13, 30]), [226, 19, 239, 30]];
      const sg = signs([[[221.5, 20.5, 224.5, 26.5], "2"]]);
      const right: LiverySide = { windows, doors: doors([4, 19, 14, 44]), paint: stripes([[16, 46], [54, 69], [70, 77], [78, 85], [86, 248]], [[15, 47], [53, 69], [86, 249]]), signs: sg, emblem: [46, 31, 54, 38], numberAt: 160 };
      const left: LiverySide = { ...right, doors: doors([5, 19, 15, 44]), paint: stripes([[16, 69], [70, 77], [78, 85], [86, 210], [218, 248]], [[15, 69], [86, 210], [218, 249]]), emblem: [210, 31, 218, 38] };
      return coach(variant, right, left, BDMEER_UNDER, [[3.7, 0.45], [8.0, 0.45], [15.3, 0.45], [18.6, 0.45], [22.4, 0.45]], {
        long: true,
        palette: { red: { color: "#c00000", roughness: 0.5 }, darkRed: { color: "#a00000", roughness: 0.5 } },
        handrails: [[0.355, 1.2, 2.05], [26.045, 1.2, 2.05]],
        laterBogie: true,
        details: { oneLeaf: true },
      });
    }
    case "wrrm": {
      // from the closed end: the dining room's five windows, the kitchen's three, the service door, the last two
      const windows = [16, 33, 50, 67, 84, 115, 139, 163, 208, 225].map((x): Win => [x, 20, x + 12, 30]);
      const side = (runs: Array<[number, number]>, emblem: PxBox): LiverySide => ({
        windows,
        doors: [door([249, 18, 259, 39.2], [251.2, 19.4, 255.4, 29.9])],
        paint: stripes(runs, [[4, 55], [61, 250]]),
        seams: [[185, 18.3, 194, 38.5]],
        emblem,
        numberAt: 160,
      });
      return coach(variant, side([[12, 54], [62, 248]], [54, 31, 62, 38]), side([[12, 197], [205, 247]], [197, 31, 205, 38]), WRRM_UNDER, [11.2, 13.0, 14.3, 15.6, 16.9, 18.2, 23.6].map((x): [number, number] => [x, 0.62]).concat([[1.1, -0.62], [12.5, -0.62]]), {
        long: true,
        palette: {
          red: { color: "#bf080f", roughness: 0.5 },
          darkRed: { color: "#901000", roughness: 0.5 },
          roof: { color: "#bfbfbf", roughness: 0.7 },
          curtain: { color: "#d9d7cd", roughness: 0.9 },
          forkSign: { color: "#f0f2ee", roughness: 0.5 },
        },
        entrances: { rear: false, front: true },
        handrails: [[1.05, 1.15, 2.2], [24.76, 1.15, 2.0]],
        details: { curtains: { net: [1, 2, 3, 4, 5], mat: "curtain" }, grilles: [[13.0, 1.22, 13.5, 1.84]], forks: [[3.05, 2.6], [24.1, 2.55]] },
      });
    }
    case "apee": {
      // white over blue with a cyan foot and the yellow first class line, the ends in the
      // side bands; smooth single doors, a hopper light in most windows, fixed panes in the
      // second, eighth and last wide one and the single slotted end door of the rebuilt coach
      const side: LiverySide = {
        windows: toilets(A_BAYS),
        doors: [door([5, 18, 15, 42.5], [8.7, 19.8, 12.7, 30.8], "white"), door([230, 18, 240, 42.5], [232.3, 19.8, 236.3, 30.8], "white")],
        paint: [{ box: [15, 18, 230, 19], mat: "yellow" }],
        emblem: [117, 33, 128, 38],
        numberAt: 175,
      };
      const { spec, details } = coach(variant, side, side, APEE_UNDER, [[2.4, 0.62], [2.4, -0.62], [22.1, 0.62], [22.1, -0.62]], {
        palette: { white: { color: "#fcfcfc", roughness: 0.5 }, blue: { color: "#0a14f0", roughness: 0.5 }, cyan: { color: "#08c8f8", roughness: 0.5 }, roof: { color: "#e8e8e8", roughness: 0.7 }, vent: { color: "#c4c7c6", roughness: 0.6 }, table: { color: "#3a3a38", roughness: 0.6 } },
        handrails: [[0.4, 1.2, 2.05], [24.1, 1.2, 2.05]],
        laterBogie: true,
        details: { oneLeaf: true, drip: "white", fixed: [2, 8, 10], barAt: 0.62 },
      });
      const bands: LiveryCoachSpec["bands"] = [[0.9, 1.2, "cyan"], [1.2, 1.8, "blue"], [1.8, 3.2, "white"], [3.2, 4.3, "roof"]];
      return { spec: { ...spec, bands, endDoor: "white", end: SLOT_END, numberY: 1.45 }, details: { ...details, endBands: bands } };
    }
  }
}

/** One ZSR coach (vlakosimdb zsr_<variant>). */
export function zsrCoach(params?: ParamValues): MeshBuilder {
  const { spec, details } = variantSpec(resolveParams(ZSR_PARAMS, params).variant as ZsrVariant);
  return buildYCoach(spec, details);
}

/** The same coach from afar (docs/models/lod.md): the livery coach adapter of lodTrams.ts. */
export function zsrCoachLod(params?: ParamValues): MeshBuilder {
  const { spec } = variantSpec(resolveParams(ZSR_PARAMS, params).variant as ZsrVariant);
  // the body without its step cut and with three facets to each side of the roof
  const { bottom: _, ...body } = spec.body;
  const arch = body.section.filter((p) => p[1] > 3.2 && p[0] >= 0);
  return liveryCoachLod({ ...spec, body: { ...body, section: archSection([[1.5, 0.9], [1.5, 3.2]], [arch[2]!, arch[4]!, arch[arch.length - 1]!]) } });
}
