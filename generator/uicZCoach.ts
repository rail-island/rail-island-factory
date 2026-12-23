// The 26.4 m UIC-Z (Eurofima-type) coaches: vlakosimdb's CD Ampz, Bmz and
// WRRmz, DB IC Ampz, Bmpz and WRmz and OBB Ampz, Bmpz and WRmz as one design
// with two parameters - `variant`, the kind of coach (the 1st class coach, the
// 2nd class coach, the dining car), and `operator` (cd, the default, db, obb,
// regiojet), whose livery and layout it carries: each operator lists its own spec
// for each kind of coach. RegioJet runs the OBB coaches it bought, so its spec is
// the OBB layout in RegioJet's paint, with its lettered wordmark. The body follows
// the CD XML (the DB and OBB files draw the same
// envelope more coarsely) as the photographs show it: a round beaded roof running full
// height to flat ends, a skirt between the bogies, doors at the ends.
// Windows, doors and paint follow boxes measured on the native BMPs (side
// canvases 27 x 4 m, assets/uic-z-coach/native/<key>/landmarks.json) at 0.1 m
// a pixel, corrected on the photographs in assets/uic-z-coach; the builder is
// uicZCoachBody.ts, the bogies uicZBogies.ts. See docs/models/czsk-coaches.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import type { PxBox } from "./csdCoaches.ts";
import type { Vec3 } from "./meshCore.ts";
import { runsWidth, wordmarkAt } from "./letters.ts";
import { emblem } from "./cd163.ts";
import type { DoorSpec, EndSpec, LiveryCoachSpec, LiverySide, Paint, Win } from "./liveryCoach.ts";
import { buildZCoach, zBody, zCoachLod, type ZDetails } from "./uicZCoachBody.ts";

/** The kind of coach: the same three kinds every operator of the body runs. */
export type UicZVariant = "firstClass" | "secondClass" | "restaurant";
/** The operators whose liveries are modelled: CD (the default; `cdBlue` its current paint), DB IC, OBB, RegioJet. */
export type UicZOperator = "cd" | "cdBlue" | "db" | "obb" | "regiojet";

export const UIC_Z_PARAMS: readonly ParamSpec[] = [
  {
    name: "variant",
    title: "Variant",
    default: "secondClass",
    values: [
      { value: "firstClass", title: "1st class" },
      { value: "secondClass", title: "2nd class" },
      { value: "restaurant", title: "Dining car" },
    ],
  },
  {
    name: "operator",
    title: "Operator",
    default: "cd",
    values: [
      { value: "cd", title: "CD" },
      { value: "cdBlue", title: "CD blue" },
      { value: "db", title: "DB" },
      { value: "obb", title: "OBB" },
      { value: "regiojet", title: "RegioJet" },
    ],
  },
];

/** The running number of each coach (UIC, with its check digit), and where it came from. */
export const UIC_Z_NUMBERS: Record<UicZOperator, Record<UicZVariant, { number: string; source: string }>> = {
  cd: {
    firstClass: { number: "73 54 10-91 008-8", source: "the CD Ampz 73 54 10-91 008-8 of a Wikimedia Commons file title (EC 176, Praha hl.n., 2005)" },
    secondClass: { number: "73 54 21-91 026-7", source: "the CD Bmz245 21-91 026 of a Wikimedia Commons file title; check digit computed" },
    restaurant: { number: "73 54 88-91 003-6", source: "illustrative, CD WRmz 88-91 series; no legible photograph of the red livery" },
  },
  cdBlue: {
    firstClass: { number: "73 54 10-91 018-7", source: "the CD Ampz 73 54 10-91 018-7 legible on photo-j37-232-bf-prag-hbf-ampz.jpg" },
    secondClass: { number: "73 54 21-91 007-7", source: "the CD Bmz 73 54 21-91 007-7 legible on photo-cd-blue-bmz-21-91-007.jpg (Praha-Bubenec)" },
    restaurant: { number: "61 81 88-90 215-8", source: "the A-CD WRmz 61 81 88-90 215-8 (an ex-OBB car in CD's blue) legible on photo-cd-blue-wrmz-88-90-215.jpg" },
  },
  db: {
    firstClass: { number: "61 80 19-91 194-9", source: "the DB Avmz 61 80 19-91 194-9 legible on photo-db-avmz-koeln-2009.jpg" },
    secondClass: { number: "61 80 20-91 513-7", source: "the DB Bpmz 61 80 20-91 513-7 legible on photo-db-bpmz-berlin-2009.jpg" },
    restaurant: { number: "61 80 88-91 105-1", source: "illustrative, DB WRmz 88-91 series" },
  },
  obb: {
    firstClass: { number: "73 81 19-70 104-8", source: "illustrative, OBB Ampz 19-70 series" },
    secondClass: { number: "73 81 21-91 111-4", source: "the OBB Bmz 73 81 21-91 111-4 of a Wikimedia Commons file title (Brugg, 2018)" },
    restaurant: { number: "61 81 88-90 203-4", source: "the OBB WRmz 61 81 88-90 203-4 of a Wikimedia Commons file title (Bregenz, 2003)" },
  },
  // the ex-OBB coaches under Czech registration (54); no number is legible on the photographs
  regiojet: {
    firstClass: { number: "61 54 19-91 006-7", source: "illustrative, a Czech-registered 19-91 series number (RegioJet's ex-OBB Ampz, its Business class)" },
    secondClass: { number: "61 54 21-91 024-6", source: "illustrative, a Czech-registered 21-91 series number (RegioJet's ex-OBB Bmz)" },
    restaurant: { number: "61 54 88-91 001-4", source: "illustrative: RegioJet runs no WRmz; the combination exists because every parameter combination builds" },
  },
};

/** The end BMP (30 by 40 px): the gangway, the red end door with two windows, the tail lamps as the photographs place them. */
const Z_END: EndSpec = { gangway: [7, 7, 23, 29], door: [9, 9, 21, 24], doorWindows: [[10, 11, 13, 18], [17, 11, 20, 18]], lampY: 2.03, lampZ: 1.3 };

const F = (b: PxBox): Win => [b, "frosted"];
const frame = (x: number, w: number): PxBox => [x, 10, x + w, 20];
/** An entrance door's plug leaf, stepping out and sliding toward the coach's nearer end (doors.ts). */
const plugDoor = (box: PxBox): DoorSpec["opens"] => ({ kind: "plug", leaves: 1, toward: box[0] < 130 ? "low" : "high" });
/** A door's light: a narrow 0.5 m over its rubber, as photographed, about the middle of the drawing's box. */
const light = (b: PxBox): PxBox => [(b[0] + b[2]) / 2 - 2.5, b[1], (b[0] + b[2]) / 2 + 2.5, b[3]];
const door = (box: PxBox, glass: PxBox): DoorSpec => ({ box, glass: [light(glass)], paint: "red", opens: plugDoor(box) });

/** What every livery's fittings share. */
const FITTINGS: Record<string, MaterialSpec> = {
  dark: { color: "#2b2e31", roughness: 0.8 },
  roofSeam: { color: "#5d6062", roughness: 0.8 },
  louvre: { color: "#1f2123", roughness: 0.9 },
  slat: { color: "#d6d8d8", roughness: 0.6 },
  handle: { color: "#e8e8e6", roughness: 0.5 },
  bridge: { color: "#7e8386", metallic: 0.2, roughness: 0.6 },
  bufferPlate: { color: "#3a3c3e", metallic: 0.2, roughness: 0.6 },
  damper: { color: "#aeb3b6", metallic: 0.3, roughness: 0.45 },
  reflector: { color: "#a8232a", roughness: 0.4 },
  warning: { color: "#f2c811", roughness: 0.5 },
  table: { color: "#dfe1e0", roughness: 0.6 },
  cock: { color: "#c4282d", roughness: 0.5 },
  buttonPlate: { color: "#3b4a5c", roughness: 0.6 },
  buttonGreen: { color: "#2fa35a", roughness: 0.4 },
  buttonRed: { color: "#d0312d", roughness: 0.4 },
};

const CD_PALETTE: Record<string, MaterialSpec> = {
  ...FITTINGS,
  red: { color: "#ea3a1c", roughness: 0.5 },
  light: { color: "#e0e0e0", roughness: 0.55 },
  // the toilets' panes look dark green from outside
  frosted: { color: "#6b7d76", roughness: 0.35, glass: true },
  roof: { color: "#959295", roughness: 0.7 },
  skirt: { color: "#525152", roughness: 0.8 },
  yellow: { color: "#ecb41a", roughness: 0.5 },
  grille: { color: "#b2b2b2", roughness: 0.6 },
  plate: { color: "#f4f4f4", roughness: 0.5 },
  marking: { color: "#1c1c1c", roughness: 0.6 },
};

function cdSpec(variant: UicZVariant): LiveryCoachSpec {
  const number = UIC_Z_NUMBERS.cd[variant].number;
  const common = {
    palette: CD_PALETTE,
    bands: [[0.8, 1.9, "light"], [1.9, 3.2, "red"], [3.2, 4.1, "roof"]] as Array<[number, number, string]>,
    endDoor: "red",
    end: Z_END,
    emblem: { kind: "cd" as const, mat: "marking" },
    number,
    numberMat: "marking",
    numberY: 1.25,
    vents: [] as Array<[number, number]>,
    ventMat: "steel",
    underframe: [] as Pt[][],
    steps: "plug" as const,
    handrails: [] as Array<[number, number, number]>,
  };
  if (variant === "restaurant") {
    // one plug door at the x = 0 end; the white diagonal across the red band
    // carries on below it as a red stripe
    const paint: Paint[] = [
      { poly: [[211, 8], [222, 8], [213.5, 21], [204.5, 21]], mat: "light" },
      { poly: [[214.5, 21], [226, 21], [221, 31], [209.5, 31]], mat: "red" },
    ];
    const first = [25, 44, 63, 82, 101].map((x) => frame(x, 16));
    const right: LiverySide = {
      windows: [...first, [136, 10, 152, 19], [162, 10, 178, 19], [188, 10, 204, 19], frame(221, 16)],
      doors: [door([6, 8, 15, 35], [8, 11, 14, 20])],
      paint,
      signs: [{ box: [20, 11, 24, 17], text: "1", mat: "plate" }],
      emblem: [46, 23, 52, 27],
      numberAt: 135,
    };
    const left: LiverySide = { ...right, windows: [...first, [124, 10, 134, 20], [142, 10, 152, 19], [168, 10, 178, 19], [193, 10, 203, 19], frame(221, 16)], emblem: [183, 23, 189, 27] };
    return { ...common, body: zBody(26.9), skirt: { x0: 5.2, x1: 21.5, mat: "skirt" }, entrances: { rear: true, front: false }, right, left };
  }
  const doors = [door([5, 8, 14, 35], [7, 11, 13, 20]), door([249, 8, 258, 35], [251, 11, 257, 20])];
  const grilles: Paint[] = [{ box: [16, 23, 27, 28], mat: "grille" }, { box: [233, 23, 244, 28], mat: "grille" }];
  if (variant === "firstClass") {
    const mid = [48, 67, 86, 105].map((x) => frame(x, 15));
    const side = (sign2: PxBox, rest: number[], emblem: PxBox): LiverySide => ({
      windows: [F([17, 10, 25, 20]), frame(29, 15), ...mid, ...rest.map((x) => frame(x, 15)), frame(220, 15), F([239, 10, 247, 20])],
      doors,
      paint: [{ box: [15, 8, 249, 9], mat: "yellow" }, ...grilles],
      signs: [{ box: [25, 11, 29, 17], text: "1", mat: "plate" }, { box: sign2, text: "1", mat: "plate" }],
      emblem,
      numberAt: 135,
    });
    return {
      ...common,
      body: zBody(26.4),
      skirt: { x0: 5.1, x1: 21.3, mat: "skirt" },
      entrances: { rear: true, front: true },
      right: side([236, 11, 239, 17], [125, 144, 163, 182, 201], [62, 23, 68, 27]),
      left: side([235, 11, 239, 17], [124, 144, 163, 182, 201], [196, 23, 202, 27]),
    };
  }
  const side = (xs: number[], frosted: boolean, emblem: PxBox): LiverySide => ({
    windows: [frosted ? F([18, 10, 26, 20]) : [18, 10, 26, 20], ...xs.map((x) => frame(x, 13)), frosted ? F([238, 10, 246, 20]) : [238, 10, 246, 20]],
    doors,
    paint: grilles,
    signs: [{ box: [26, 11, 30, 17], text: "2", mat: "plate" }, { box: [234, 11, 238, 17], text: "2", mat: "plate" }],
    emblem,
    numberAt: 135,
  });
  return {
    ...common,
    body: zBody(26.4),
    skirt: { x0: 5.1, x1: 21.3, mat: "skirt" },
    entrances: { rear: true, front: true },
    right: side([31, 50, 69, 88, 107, 126, 145, 164, 183, 201, 220], true, [62, 23, 68, 27]),
    left: side([31, 50, 68, 87, 106, 125, 144, 163, 182, 201, 220], false, [196, 23, 202, 27]),
  };
}

// The DB IC and OBB coaches share the end BMP of the CD ones (the gangway, the
// red end door with two windows, tail lamps at 2.2 m); their side doors reach
// from the window band's top down to 0.6 m, over the steps in the skirt recess.
const dbDoor = (box: PxBox, glass: PxBox): DoorSpec => ({ box, glass: [light(glass)], paint: [[0.5, 0.9, "doorGrey"], [0.9, 1.3, "white"], [1.3, 1.6, "red"], [1.6, 3.4, "white"]], opens: plugDoor(box) });
const obbDoor = (box: PxBox, glass: PxBox): DoorSpec => ({ box, glass: [light(glass)], paint: [[0.5, 1.9, "red"], [1.9, 3.1, "grey"], [3.1, 3.4, "red"]], opens: plugDoor(box) });

const DB_PALETTE: Record<string, MaterialSpec> = {
  ...FITTINGS,
  white: { color: "#f2f2f2", roughness: 0.5 },
  red: { color: "#ec0016", roughness: 0.5 },
  roof: { color: "#7b8084", roughness: 0.7 },
  roofSeam: { color: "#52575a", roughness: 0.8 },
  endDoor: { color: "#50565a", roughness: 0.6 },
  skirt: { color: "#5f6264", roughness: 0.8 },
  doorGrey: { color: "#6a6c6e", roughness: 0.7 },
  frame: { color: "#b9bdbf", metallic: 0.2, roughness: 0.5 },
  plate: { color: "#fafafa", roughness: 0.5 },
  signGrey: { color: "#9a9ea1", roughness: 0.6 },
  marking: { color: "#3a3a3a", roughness: 0.6 },
};

const OBB_PALETTE: Record<string, MaterialSpec> = {
  ...FITTINGS,
  red: { color: "#dc2016", roughness: 0.5 },
  grey: { color: "#404040", roughness: 0.55 },
  roof: { color: "#717476", roughness: 0.7 },
  roofSeam: { color: "#4b4e50", roughness: 0.8 },
  skirt: { color: "#363636", roughness: 0.8 },
  frame: { color: "#909090", metallic: 0.2, roughness: 0.5 },
  white: { color: "#f4f4f4", roughness: 0.5 },
  yellow: { color: "#eeb822", roughness: 0.5 },
  blue: { color: "#2a3ed0", roughness: 0.5 },
};

/** The DB logo and its gap in the stripe, at the reader's left end of both sides (the photographs; the BMPs have it at the right). */
const DB_LOGO: PxBox = [28.2, 23.6, 32.2, 27.4];
const DB_GAP: PxBox = [27, 24, 33.4, 27];
/** The same box counted from the other end of a 26.4 m coach. */
const flip = (b: PxBox): PxBox => [264 - b[2], b[1], 264 - b[0], b[3]];

/** The DB IC coaches (vlakosimdb db_ic_ampz, db_ic_bmpz, db_ic_wrmz): white, the red stripe at 1.3..1.6 m. */
function dbSpec(variant: UicZVariant): LiveryCoachSpec {
  const common = {
    palette: DB_PALETTE,
    bands: [[0.8, 1.3, "white"], [1.3, 1.6, "red"], [1.6, 3.3, "white"], [3.3, 4.1, "roof"]] as Array<[number, number, string]>,
    endDoor: "endDoor",
    end: Z_END,
    emblem: { kind: "db" as const, mat: "red", plate: "plate" },
    number: UIC_Z_NUMBERS.db[variant].number,
    numberMat: "marking",
    numberY: 0.95,
    vents: [] as Array<[number, number]>,
    ventMat: "steel",
    underframe: [] as Pt[][],
    steps: "plug" as const,
    handrails: [] as Array<[number, number, number]>,
  };
  if (variant === "restaurant") {
    // one passenger door per side at the dining room's end; the kitchen's end has none, only a
    // tall frosted window (photo-db-wrmz-2011.jpg, measured from that end) and, on the other
    // side, the service door (seams only); "Bordrestaurant" on a white gap in the stripe
    const right: LiverySide = {
      windows: [F([8, 9, 16.2, 20.5]), [23.8, 10, 36.8, 20], [40.7, 10, 53.7, 20], [57.3, 10, 70.3, 20], ...[154.4, 171.2, 188, 204.8, 221.6, 238.4].map((x): PxBox => [x, 10, x + 13.2, 20])],
      doors: [dbDoor([255, 9, 264, 34], [257, 11, 262, 20])],
      seams: [[96, 9, 106.5, 29]],
      paint: [{ box: [27, 24, 33.4, 27], mat: "white" }, { box: [120.4, 24, 151.8, 27], mat: "white" }],
      emblem: [28.3, 23.7, 32.1, 27.3],
      numberAt: 98,
    };
    const left: LiverySide = {
      windows: [72, 92, 112, 132, 183, 201, 219, 237].map((x) => frame(x, 15)),
      doors: [dbDoor([255, 9, 264, 34], [257, 11, 262, 20])],
      seams: [[19, 9, 29, 29]],
      paint: [{ box: [35.6, 24, 42, 27], mat: "white" }, { box: [152, 24, 182, 27], mat: "white" }],
      emblem: [36.8, 23.6, 40.8, 27.4],
      numberAt: 160,
    };
    return { ...common, body: zBody(26.9), skirt: { x0: 5.2, x1: 21.5, mat: "skirt" }, entrances: { rear: false, front: true }, right, left };
  }
  const first = variant === "firstClass";
  const doors = [dbDoor([5, 9, 14, 34], [7, 11, first ? 13 : 12, 20]), dbDoor([250, 9, 259, 34], [first ? 251 : 252, 11, 257, 20])];
  // the class numeral on a plate beside each toilet
  const sign = (x: number, text: string) => ({ box: [x, 11, x + 4, 16] as PxBox, text, mat: "marking" });
  if (first) {
    // the toilets' windows frosted (the Avmz photograph; the BMP draws them
    // clear); the stripe breaks only for the DB logo beside the first of them
    const side = (xs: number[], gap: PxBox, emblem: PxBox, numberAt: number): LiverySide => ({
      windows: [F([18, 10, 26, 20]), ...xs.map((x) => frame(x, 15)), F([238, 10, 246, 20])],
      doors,
      paint: [{ box: gap, mat: "white" }],
      signs: [sign(27, "1"), sign(233, "1")],
      emblem,
      numberAt,
    });
    return {
      ...common,
      body: zBody(26.4),
      skirt: { x0: 5.1, x1: 21.3, mat: "skirt" },
      entrances: { rear: true, front: true },
      right: side([33, 56, 79, 102, 125, 148, 171, 194, 217], DB_GAP, DB_LOGO, 98),
      left: side([32, 55, 78, 101, 124, 147, 170, 193, 216], flip(DB_GAP), flip(DB_LOGO), 166),
    };
  }
  const side = (xs: number[], ends: [PxBox, PxBox], signs: [number, number], s: number): LiverySide => ({
    windows: [F([16, 10, 25, 20]), ends[0], ...xs.map((x) => frame(x, 15)), ends[1], F([239, 10, 248, 20])],
    doors,
    paint: [{ box: s > 0 ? DB_GAP : flip(DB_GAP), mat: "white" }],
    signs: [sign(signs[0], "2"), sign(signs[1], "2")],
    emblem: s > 0 ? DB_LOGO : flip(DB_LOGO),
    numberAt: s > 0 ? 98 : 166,
  });
  return {
    ...common,
    body: zBody(26.4),
    skirt: { x0: 5.1, x1: 21.3, mat: "skirt" },
    entrances: { rear: true, front: true },
    right: side([49, 68, 87, 106, 125, 144, 163, 182, 201], [[35, 10, 45, 20], [220, 10, 230, 20]], [29, 232], 1),
    left: side([48, 67, 86, 105, 124, 143, 162, 181, 200], [[34, 10, 44, 20], [219, 10, 229, 20]], [28, 231], -1),
  };
}

/** The OBB coaches (vlakosimdb obb_ampz, obb_bmpz, obb_wrmz): a dark grey window band between red. */
function obbSpec(variant: UicZVariant): LiveryCoachSpec {
  const common = {
    palette: OBB_PALETTE,
    bands: [[0.8, 1.9, "red"], [1.9, 3.1, "grey"], [3.1, 3.4, "red"], [3.4, 4.1, "roof"]] as Array<[number, number, string]>,
    endDoor: "red",
    end: Z_END,
    emblem: { kind: "obb" as const, mat: "white" },
    number: UIC_Z_NUMBERS.obb[variant].number,
    numberMat: "white",
    numberY: 1.32,
    vents: [] as Array<[number, number]>,
    ventMat: "steel",
    underframe: [] as Pt[][],
    steps: "plug" as const,
    handrails: [] as Array<[number, number, number]>,
  };
  const front = obbDoor([249, 8, 259, 33], [252, 11, 257, 20]);
  if (variant === "restaurant") {
    // one door, at the front end; the kitchen's lower windows at the rear and
    // a blue pictogram beside the door
    const right: LiverySide = {
      windows: [[22, 10, 35, 18], [49, 10, 59, 18], [81, 10, 90, 18], [95, 10, 104, 20], ...[113, 132, 151, 170, 189, 208, 227].map((x) => frame(x, 15))],
      doors: [front],
      paint: [{ box: [243, 10, 248, 15], mat: "blue" }, { box: [245, 18, 247, 20], mat: "blue" }],
      emblem: [214, 24, 220, 28],
      numberAt: 136,
    };
    const left: LiverySide = {
      windows: [[22, 10, 35, 19], [48, 10, 61, 19], [74, 10, 87, 19], ...[114, 133, 152, 171, 190, 209].map((x) => frame(x, 15)), [233, 10, 242, 20]],
      doors: [front],
      paint: [{ box: [226, 10, 231, 15], mat: "blue" }, { box: [228, 18, 230, 20], mat: "blue" }],
      emblem: [39, 24, 45, 28],
      numberAt: 128,
    };
    return { ...common, body: zBody(26.4), skirt: { x0: 5.1, x1: 21.3, mat: "skirt" }, entrances: { rear: false, front: true }, right, left };
  }
  if (variant === "firstClass") {
    const doors = [obbDoor([5, 8, 15, 33], [7, 11, 13, 20]), obbDoor([249, 8, 259, 33], [251, 11, 257, 20])];
    // the yellow first class line along the top of the window band
    const side = (xs: number[], signs: [number, number], line: PxBox, emblem: PxBox, numberAt: number): LiverySide => ({
      windows: [F([18, 10, 26, 20]), ...xs.map((x) => frame(x, 15)), F([238, 10, 246, 20])],
      doors,
      paint: [{ box: line, mat: "yellow" }],
      signs: signs.map((x) => ({ box: [x, 10, x + 2, 15] as PxBox, text: "1", mat: "white" })),
      emblem,
      numberAt,
    });
    return {
      ...common,
      body: zBody(26.4),
      skirt: { x0: 5.1, x1: 21.3, mat: "skirt" },
      entrances: { rear: true, front: true },
      right: side([32, 55, 78, 101, 124, 147, 170, 193, 216], [50, 211], [29, 8, 234, 9], [197, 24, 203, 28], 136),
      left: side([33, 56, 79, 102, 125, 148, 171, 194, 217], [51, 212], [30, 8, 235, 9], [61, 24, 67, 28], 128),
    };
  }
  const doors = [obbDoor([5, 8, 15, 33], [7, 11, 12, 20]), front];
  // a white "2" over a small flag pictogram beside each toilet
  const side = (signs: [number, number], emblem: PxBox, numberAt: number): LiverySide => ({
    windows: [F([17, 10, 26, 20]), ...[40, 59, 78, 97, 116, 135, 154, 173, 192, 211].map((x) => frame(x, 13)), F([238, 10, 247, 20])],
    doors,
    paint: [{ box: [30, 18, 36, 20], mat: "blue" }, { box: [228, 18, 234, 20], mat: "blue" }],
    signs: signs.map((x) => ({ box: [x, 10, x + 3, 15] as PxBox, text: "2", mat: "white" })),
    emblem,
    numberAt,
  });
  return {
    ...common,
    body: zBody(26.4),
    skirt: { x0: 5.1, x1: 21.3, mat: "skirt" },
    entrances: { rear: true, front: true },
    right: side([32, 230], [205, 24, 211, 28], 136),
    left: side([31, 229], [53, 24, 59, 28], 128),
  };
}

const RJ_PALETTE: Record<string, MaterialSpec> = {
  ...OBB_PALETTE,
  rjYellow: { color: "#f0b21c", roughness: 0.5 },
  grey: { color: "#3b3d40", roughness: 0.55 },
  doorSilver: { color: "#c4c7ca", metallic: 0.2, roughness: 0.45 },
  frame: { color: "#2a2c2e", roughness: 0.6 },
  roof: { color: "#5f6367", roughness: 0.7 },
  roofSeam: { color: "#3c3f42", roughness: 0.8 },
  frosted: { color: "#596165", roughness: 0.35, glass: true },
  skirt: { color: "#36383a", roughness: 0.8 },
  marking: { color: "#2a2b2d", roughness: 0.6 },
  rjRed: { color: "#d2202a", roughness: 0.5 },
  rjNavy: { color: "#243a8c", roughness: 0.5 },
};

/**
 * RegioJet's coaches (photographs, assets/uic-z-coach/photo-regiojet-*.jpg): the
 * ex-OBB Ampz, Bmz (and, illustratively, WRmz) layout; yellow to 1.9 m, the
 * anthracite window band to 3.1 m, yellow up to the roof's curve at 3.6 m, the
 * doors silver above and yellow below, white class numerals, the number in dark grey on the yellow.
 */
function rjSpec(variant: UicZVariant): LiveryCoachSpec {
  const o = obbSpec(variant);
  // the leaf is silver over the window band, yellow as the body below it, silver again at the foot
  const silver = (d: DoorSpec): DoorSpec => ({ ...d, paint: [[0.5, 0.87, "doorSilver"], [0.87, 1.9, "rjYellow"], [1.9, 3.4, "doorSilver"]] });
  // OBB's first class line and blue pictograms are OBB's; RegioJet's coaches carry neither
  const side = (sd: LiverySide): LiverySide => ({ ...sd, doors: sd.doors.map(silver), paint: sd.paint?.filter((p) => p.mat !== "yellow" && p.mat !== "blue") });
  return {
    ...o,
    palette: RJ_PALETTE,
    bands: [[0.8, 1.9, "rjYellow"], [1.9, 3.1, "grey"], [3.1, 3.6, "rjYellow"], [3.6, 4.1, "roof"]],
    endDoor: "grey",
    emblem: undefined,
    number: UIC_Z_NUMBERS.regiojet[variant].number,
    numberMat: "marking",
    numberY: 1.25,
    right: side(o.right),
    left: side(o.left),
  };
}

const CD_BLUE_PALETTE: Record<string, MaterialSpec> = {
  ...CD_PALETTE,
  navy: { color: "#1d356c", roughness: 0.5 },
  frame: { color: "#d3d9dc", metallic: 0.2, roughness: 0.45 },
  roofSeam: { color: "#1c2744", roughness: 0.8 },
  skyBlue: { color: "#3c97de", roughness: 0.5 },
  cdWhite: { color: "#eef0f2", roughness: 0.5 },
  roofNavy: { color: "#36435f", roughness: 0.7 },
  skirtBlue: { color: "#2b3346", roughness: 0.75 },
};

/** The blue Ampz's photographed side: a narrow window at each end, nine wide ones 1.9 m apart between them. */
const AMPZ_BLUE: Win[] = [[36.2, 10, 45, 20], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k): PxBox => [48.9 + k * 18.96, 10, 63.42 + k * 18.96, 20]), [219, 10, 227.8, 20]];

/** The emblem's width at height 1 (cd163.ts). */
const EMBLEM_W = ((us: number[]) => Math.max(...us) - Math.min(...us))(emblem(0, 0, 1, false).map((q) => q[0]));

/**
 * CD's blue logo group on the white: the navy emblem `h` high, then the wordmark, its cap height
 * 0.4 of the emblem's; the running number centred under them. `left` is the group's left
 * edge as the reader sees it, metres from the reader's left end of the coach (the dining car's
 * stands by its dining room on the side photo-cd-blue-wrmz-bernau.jpg shows).
 */
const CD_BLUE_LOGO = { h: 0.36, y0: 1.24, left: (v: UicZVariant, s: number) => (v === "firstClass" ? 5.4 : v === "restaurant" && s < 0 ? 17 : 9.3), gap: 0.09, text: (v: UicZVariant) => (v === "restaurant" ? "\u010CD RESTAURANT" : "\u010Cesk\u00E9 dr\u00E1hy") } as const;
const logoTh = (v: UicZVariant) => CD_BLUE_LOGO.h * (v === "restaurant" ? 0.55 : 0.4);
const logoWidth = (v: UicZVariant) => EMBLEM_W * CD_BLUE_LOGO.h + CD_BLUE_LOGO.gap + runsWidth([[CD_BLUE_LOGO.text(v), "navy"]], logoTh(v));

/** A white-framed square with a crossed knife and fork (the dining car's pictogram) in box b. */
function cutlery(b: PxBox): Paint[] {
  const [u0, v0, u1, v1] = b;
  const t = 0.45;
  const frame: Paint[] = ([[u0, v0, u1, v0 + t], [u0, v1 - t, u1, v1], [u0, v0 + t, u0 + t, v1 - t], [u1 - t, v0 + t, u1, v1 - t]] as PxBox[]).map((box) => ({ box, mat: "cdWhite" }));
  // both lie along a diagonal, pieces given as (along, across) from the crossing, the fork a layer out
  const [cu, cv, k] = [(u0 + u1) / 2, (v0 + v1) / 2, Math.SQRT1_2];
  const piece = (dir: number, a0: number, a1: number, b0: number, b1: number): Pt[] =>
    ([[a0, b0], [a1, b0], [a1, b1], [a0, b1]] as Pt[]).map(([a, b]): Pt => [cu + dir * (a - b) * k, cv - (a + b) * k]);
  const out: Paint[] = [...frame];
  // the knife: its handle down to the right, the broader blade up to the left
  out.push({ poly: piece(-1, -3.6, 0.4, -0.3, 0.3), mat: "cdWhite" }, { poly: piece(-1, 0.4, 3.6, -0.3, 0.6), mat: "cdWhite" });
  // the fork: the handle, the root of its head and three tines
  out.push({ poly: piece(1, -3.6, 1.2, -0.3, 0.3), mat: "cdWhite", layer: 1 }, { poly: piece(1, 1.2, 1.9, -0.85, 0.85), mat: "cdWhite", layer: 1 });
  for (const t0 of [-0.85, -0.2, 0.45]) out.push({ poly: piece(1, 1.9, 3.5, t0, t0 + 0.4), mat: "cdWhite", layer: 1 });
  return out;
}

/**
 * CD's current blue (the Najbrt scheme) on its own Ampz, Bmz and WRmz, from photographs
 * (assets/uic-z-coach/photo-cd-blue-*.jpg): white to the navy line under the windows, light
 * blue (the dining car navy) to a white line at the eave, the navy roof; navy doors and skirt,
 * the bands round the ends; white class numerals; the navy emblem and "Ceske drahy" a third
 * along the white, the number under them. The layouts are the vlakosimdb CD ones; the Ampz
 * (photo-j37-232-bf-prag-hbf-ampz.jpg) has the yellow first class line under the eave's white
 * one, light alloy window frames and, on one side, no toilet windows beside its doors.
 */
function cdBlueSpec(variant: UicZVariant): LiveryCoachSpec {
  const o = cdSpec(variant);
  const L = o.body.length;
  const upper = variant === "restaurant" ? "navy" : "skyBlue";
  const line = variant === "restaurant" ? "skyBlue" : "navy";
  // the logo group and the grille, placed as the reader sees each side: from the low-x end on
  // the right side, from the high-x end on the left (source x in metres -> native columns)
  const ew = EMBLEM_W * CD_BLUE_LOGO.h;
  const at = (s: number, d: number) => (s > 0 ? d : L - d) * 10;
  const emblemBox = (s: number): PxBox => {
    const c = at(s, CD_BLUE_LOGO.left(variant, s) + ew / 2);
    return [c - 3.3, 40 - (CD_BLUE_LOGO.y0 + CD_BLUE_LOGO.h) * 10, c + 3.3, 40 - CD_BLUE_LOGO.y0 * 10];
  };
  const grille = (s: number): Paint => {
    const [a, b] = (variant === "firstClass" ? [at(s, 11.8), at(s, 13.1)] : [at(s, 17.2), at(s, 18.1)]).sort((p, q) => p - q) as [number, number];
    return { box: [a, 23, b, 26.2], mat: "grille" };
  };
  const side = (sd: LiverySide, s: number): LiverySide => ({
    ...sd,
    doors: sd.doors.map((d) => ({ ...d, paint: "navy" })),
    // the dining car's white-framed knife and fork stand where the red one has its class sign
    paint: variant === "restaurant" ? cutlery([16.5, 10.5, 24, 18]) : [...(variant === "firstClass" ? [{ box: [15, 8, 249, 9] as PxBox, mat: "yellow" }] : []), grille(s)],
    windows: variant === "firstClass" && s > 0 ? AMPZ_BLUE : sd.windows,
    signs: variant === "restaurant" ? undefined : sd.signs?.map((g, i) => ({ box: variant === "firstClass" && s > 0 ? ((i ? [231.8, 11, 235.8, 17] : [28.2, 11, 32.2, 17]) as PxBox) : g.box, text: g.text, mat: "cdWhite" })),
    emblem: emblemBox(s),
    numberAt: at(s, variant === "firstClass" ? 9.05 : variant === "restaurant" && s < 0 ? 13.6 : CD_BLUE_LOGO.left(variant, s) + logoWidth(variant) / 2),
  });
  return {
    ...o,
    palette: CD_BLUE_PALETTE,
    bands: [[0.8, 1.8, "cdWhite"], [1.8, 1.92, line], [1.92, 3.22, upper], [3.22, 3.33, "cdWhite"], [3.33, 4.1, "roofNavy"]],
    endDoor: "navy",
    emblem: { kind: "cd", mat: "navy" },
    number: UIC_Z_NUMBERS.cdBlue[variant].number,
    numberMat: "navy",
    numberY: 1.06,
    skirt: o.skirt && { ...o.skirt, mat: "skirtBlue" },
    right: side(o.right, 1),
    left: side(o.left, -1),
  };
}

const SPECS: Record<UicZOperator, (variant: UicZVariant) => LiveryCoachSpec> = { cd: cdSpec, cdBlue: cdBlueSpec, db: dbSpec, obb: obbSpec, regiojet: rjSpec };

/** The wordmark after the emblem on both sides of CD's blue coaches, navy on the white. */
function cdBlueWordmark(m: MeshBuilder, variant: UicZVariant, length: number, half: number): void {
  const { h, y0, left, gap } = CD_BLUE_LOGO;
  const runs = [[CD_BLUE_LOGO.text(variant), "navy"]] as const;
  m.scope("wordmark", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        // the reader's left end is -x on the right side (+z), +x on the left
        const start = s > 0 ? -length / 2 + left(variant, s) + EMBLEM_W * h + gap : length / 2 - left(variant, s) - EMBLEM_W * h - gap;
        for (const r of wordmarkAt(runs, start, y0 + (variant === "restaurant" ? 0.22 : 0.3) * h, logoTh(variant), s < 0))
          m.facets(r.mat, r.tris.map(([x, y]): Vec3 => [x, y, s * (half + 0.006)]), [0, 0, s]);
      });
  });
}

/**
 * RegioJet's wordmark on both sides, "|| REGIO" red and "JET" navy on the lower
 * yellow, 5.6 m right of the middle as the reader sees it (photo-regiojet-vagon-02.jpg; letters.ts).
 */
function rjWordmark(m: MeshBuilder, half: number): void {
  const runs = [["|| REGIO", "rjRed"], ["JET", "rjNavy"]] as const;
  const style = { width: 0.75, weight: 0.2, slant: 0.2, gap: 0.14 };
  m.scope("wordmark", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        // the reader's right is +x on the right side (+z), -x on the left
        for (const r of wordmarkAt(runs, s > 0 ? 5.6 : -5.6, 1.36, 0.32, s < 0, style, "centre"))
          m.facets(r.mat, r.tris.map(([x, y]): Vec3 => [x, y, s * (half + 0.006)]), [0, 0, s]);
      });
  });
}

/** What each operator's coaches add to their livery: window frames, class signs, bogies, roofs, flaps. */
function details(operator: UicZOperator, variant: UicZVariant, spec: LiveryCoachSpec): ZDetails {
  const L = spec.body.length;
  const dining = variant === "restaurant";
  const n = [spec.right.windows.length, spec.left.windows.length] as const;
  const ends = { right: [1, n[0]], left: [1, n[1]] };
  /** Flaps at distances from the reader's left end, on both sides. */
  const flaps = (at: Pt[]): ZDetails["flaps"] => ({ right: at, left: at.map(([x, y]): Pt => [L - x, y]) });
  const every = (k: number): number[] => Array.from({ length: k }, (_, i) => i + 1);
  // the dining cars' smooth roofs: seams across, two louvred hatches and the shoulder louvres over the kitchen
  const roof = (kitchenLow: boolean): NonNullable<ZDetails["dining"]> => {
    const at = (a: number, b: number): [number, number] => (kitchenLow ? [a, b] : [L - b, L - a]);
    return {
      seams: Array.from({ length: 8 }, (_, i) => 1.3 + (i * (L - 2.6)) / 7),
      hatches: [at(3.0, 4.3), at(5.2, 6.3)].map(([a, b]): [number, number, number] => [a, b, 0.42]),
      louvres: [at(0.55, 1.1), at(9.4, 11.0)],
    };
  };
  switch (operator) {
    case "cd":
      return {
        endMat: "dark", rings: [["rubber", 0.05]], apron: "dark", bogie: "twin", sign: "boxed", signLine: "plate", owner: "CZ-\u010CD ",
        topLights: dining ? { right: [1, 3, 5], left: [1, 3, 5] } : variant === "firstClass" ? { right: [2, 7, 12], left: [2, 7, 12] } : ends,
        flaps: flaps([[4.6, 1.42], [21.4, 1.42]]),
        ...(dining ? { dining: roof(false) } : {}),
      };
    case "cdBlue":
      return {
        endMat: "dark", apron: "navy", bogie: "twin", sign: "boxed", signLine: "cdWhite", owner: dining ? "A-\u010CD " : "CZ-\u010CD ",
        rings: variant === "firstClass" ? [["rubber", 0.016], ["frame", 0.05]] : dining ? [["seam", 0.014], ["navy", 0.05], ["seam", 0.014]] : [["rubber", 0.05]],
        topLights: variant === "firstClass" ? { right: [1, n[0]], left: [2, n[1] - 1] } : dining ? { right: every(n[0]), left: every(n[1]) } : ends,
        flaps: flaps([[4.4, 1.36], [21.4, 1.36]]),
        ...(dining ? { dining: roof(false) } : {}),
      };
    case "db":
      return {
        endMat: "dark", rings: [["rubber", 0.018], ["frame", 0.042]], apron: "doorGrey", bogie: variant === "firstClass" ? "fiat" : "twin", sign: "boxed", signLine: "signGrey", owner: "D-DB ",
        topLights: dining ? { right: [2, 10], left: [1, 8] } : variant === "firstClass" ? { right: [], left: [] } : { right: [2, 12], left: [2, 12] },
        flaps: flaps([[2.45, 1.05], [14.6, 1.05]]),
        doorText: { text: "DB BAHN", mat: "red", y: 1.1 },
        ...(variant === "secondClass" ? { roundLamps: true } : {}),
        ...(dining
          ? {
              dining: { ...roof(true), hatches: [] },
              stripeText: {
                right: { text: "Bordrestaurant", x: 13.62, y: 1.34, h: 0.25, mat: "red" },
                left: { text: "Bordrestaurant", x: 16.7, y: 1.34, h: 0.25, mat: "red" },
              },
            }
          : {}),
      };
    case "obb":
      return {
        endMat: "dark", rings: [["rubber", 0.014], ["frame", 0.055]], apron: "red", bogie: "twin", sign: "bare", signLine: "white", owner: "", cornerRail: "white",
        topLights: { right: every(n[0]), left: every(n[1]) },
        flaps: flaps([[4.0, 1.5], [21.0, 1.2]]),
        grilles: { right: [[17.6, 1.2, 18.5, 1.5]], left: [[7.9, 1.2, 8.8, 1.5]] },
        ...(dining ? { dining: roof(true) } : {}),
      };
    default:
      return {
        endMat: "grey", rings: [["frame", 0.06]], apron: "skirt", bogie: "fiat", sign: "bare", pictograms: true, signLine: "white", squareHandles: "rjYellow", owner: "", cornerRail: "dark",
        smallText: { text: "STUDENT AGENCY", x: L / 2 + 5.6, y: 1.2, h: 0.07, mat: "marking" },
        topLights: variant === "secondClass" ? ends : { right: [], left: [] },
        flaps: flaps([[4.0, 1.5], [21.0, 1.2]]),
        ...(dining ? { dining: roof(true) } : {}),
      };
  }
}

/** One UIC-Z coach. */
export function uicZCoach(params?: ParamValues): MeshBuilder {
  const p = resolveParams(UIC_Z_PARAMS, params);
  const [operator, variant] = [p.operator as UicZOperator, p.variant as UicZVariant];
  const spec = SPECS[operator](variant);
  const { m, half } = buildZCoach(spec, details(operator, variant, spec));
  if (operator === "regiojet") rjWordmark(m, half);
  if (operator === "cdBlue") cdBlueWordmark(m, variant, spec.body.length, half);
  return m;
}

/** The same coach from afar (docs/models/lod.md): the livery coach adapter of lodTrams.ts. */
export function uicZCoachLod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(UIC_Z_PARAMS, params);
  return zCoachLod(SPECS[p.operator as UicZOperator](p.variant as UicZVariant), p.operator === "regiojet" ? "grey" : "dark");
}
