// The CD 380 (proc-vehicle-cd-380), Skoda's type 109E multi-system Bo'Bo'
// electric locomotive: 20 built for Czech Railways in 2008 - 2011 (380 001-020),
// 200 km/h and 6.4 MW for the Prague - Vienna/Graz Railjets and the EC trains,
// with the two ZSSK 381 of Slovakia as its sister. On the box locomotive kit
// (boxLocoKit.ts) with its own profile, measured on the reference photographs
// (assets/cd-380/SOURCES.md; docs/models/cd-380.md):
//
// - the cab end (the Porsche Design nose): a tilted cylinder - seen from the
//   side one straight line leaning back 13 degrees from the body's foot through
//   the blue bumper band (the big rectangular buffers under it), the face and the
//   one-piece panoramic windscreen to its head, the cap rolling into the roof only
//   above it; flat across the middle with corners rounding ever wider upward; the
//   lamp boxes with two round lenses each, the hatch panel in the middle carrying
//   the emblem and the red number plate, the windscreen a little wider at its head than
//   at its foot, in a broad blue frame, ending where the corners turn, the top headlight on the cap;
// - the deep skirt under each cab, blue over dark grey, down to 0.45 m ahead of
//   the leading wheels, the silver plough under the headstock;
// - the side: the cab door right behind each nose (its small rounded window,
//   the long handrails), the corrugated machine-room panel between the doors with
//   its ends slanted parallel to the nose and the smooth emblem plate, blue under it;
// - the roof: the dark roof lights in the slopes (2, a hatch, 5, 1, 2 from one
//   end; turned about on the other side), two single-arm pantographs, their
//   knees toward the cabs, the rear one raised;
// - two liveries: CD blue/silver (380 005-9, default) and ZSSK 381 red/white/grey
//   (381 001-7).

import type { MeshBuilder, MaterialSpec, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { boxLocoLod, buildBoxLoco, shellOf, type EndItem, type LocoSpec, type SideItem } from "./boxLocoKit.ts";
import { c, lerpTable, onEnd, onSide, type ShellSpec } from "./czElectricKit.ts";
import { ELECTRIC_LOCO_CATALOG, emblem, type Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { block, side } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** Half the length over the buffers (18.0 m). */
export const CD380_HALF = 9.0;
/** The shell's lowest edge: the bottom of the machine room's side wall. */
const Y0 = 0.98;
/** The blue bumper band across the headstock (end) and the top of the lower blue band (cab sides). */
const BUMPER = [1.22, 1.5] as const;
/** The silver band's top: the windscreen's foot. */
const SCREEN_FOOT = 2.88;
/** The windscreen's head on the centre line. */
const SCREEN_HEAD = 3.98;
/** The side wall's top: the roof's slopes begin. */
const EAVES = 3.72;
/** The roof's crest, level from end to end: the cab ends' caps round down from it to the windscreens. */
const CROWN = 4.22;

/**
 * The nose's rake: seen from the side the whole front, from the body's foot through the bumper band, the face and the
 * windscreen to the windscreen's head, is one straight line leaning back 13 degrees (0.235 m a metre; the user's side
 * view, the nose's edge 0.244 and the rib panel's end 0.2): a tilted cylinder, no kink between the face and the screen.
 */
export const CD380_RAKE = 0.235;
/** The front's centre line at the bumper band's top. */
const FACE_AT_BUMPER = 8.2;
const raked = (y: number): number => FACE_AT_BUMPER - CD380_RAKE * (y - BUMPER[1]);
/** The face's centre line [y, |x|], bottom first: one raked line to the windscreen's head, then the cap rolling into the roof. */
const TIP: Table = [[Y0, raked(Y0)], [SCREEN_HEAD, raked(SCREEN_HEAD)], [4.07, 7.5], [4.15, 7.3], [CROWN, 6.95]];
/** The half width [y, hw]: upright walls to the windscreen's foot, a slight tumblehome, the roof's slopes. */
const HW: Table = [[Y0, 1.5], [SCREEN_FOOT, 1.5], [3.4, 1.45], [EAVES, 1.4], [3.95, 1.28], [4.12, 1.02], [CROWN, 0.72]];
/** The corner radius of the end's plan, by height: growing evenly from the foot to the windscreen's head, then the cap's. */
const CORNER: Table = [[Y0, 0.3], [SCREEN_HEAD, 0.6], [CROWN, 0.6]];
/** The distant model's coarser profiles: the bumper, the windscreen's foot and head, the eave, the crest. */
const TIP_LOD: Table = [[Y0, raked(Y0)], [SCREEN_HEAD, raked(SCREEN_HEAD)], [CROWN, 6.95]];
const HW_LOD: Table = [[Y0, 1.5], [SCREEN_FOOT, 1.5], [EAVES, 1.4], [4.12, 1.02], [CROWN, 0.72]];
const ARC = [0, 22.5, 45, 67.5, 90].map((a) => (a * Math.PI) / 180);

/** The end's plan at height y and half width w: flat across the middle, a quarter circle at each corner. */
function endPlan(y: number, w: number): ReadonlyArray<readonly [number, number]> {
  const r = Math.min(lerpTable(CORNER, y), w - 0.05);
  return [[0, 0], ...ARC.map((a) => [w - r + r * Math.sin(a), r * (1 - Math.cos(a))] as const)];
}

// --- liveries ----------------------------------------------------------------------

interface Cd380Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  side: readonly Band[];
  /** The distant model's side and end bands, where they differ (the CD panel as a band; fewer heights). */
  lodSide?: readonly Band[];
  lodEnd?: readonly Band[];
  end: readonly Band[];
  /** The roof's and the cab caps' colour. */
  roof: string;
  /** The corrugated panel's colour and its ribs', the emblem plate's. */
  panel: string;
  plate: string;
  ribs: string;
  /** The skirt under the cabs: the upper band (to SKIRT_SPLIT) and below it. */
  skirt: readonly [string, string];
  /** Paint over the machine room's side (the CD silver panel and the blue band under it). */
  sidePaint: readonly SideItem[];
  number: string;
  /** The front: a plate (or none) behind the number, the number's colour, the emblem's colour (none: no emblem). */
  frontPlate?: string;
  frontNumber: string;
  frontEmblem?: string;
  /** The emblem and number on the machine room's plate. */
  sideEmblem?: string;
  sideNumber: string;
}

/** The machine room between the cab ends: the roof top's walkway and the roof slopes' paint reach to |x| = CAP_X. */
const CAP_X = 5.8;
/** The corrugated panel: bottom, top, its ends' |x| at the bottom and the top (slanted, shorter at the top). */
const RIBS = { y: [1.8, 3.62] as const, x: [5.77, 5.77 - CD380_RAKE * (3.62 - 1.8)] as const, pitch: 0.085 };
/** The smooth emblem plate in the panel: its half width at the bottom and the top, its y span. */
const PLATE = { hw: [0.86, 0.98] as const, y: [2.0, 3.2] as const };
const ribEnd = (y: number) => RIBS.x[0] + ((RIBS.x[1] - RIBS.x[0]) * (y - RIBS.y[0])) / (RIBS.y[1] - RIBS.y[0]);
const plateHalf = (y: number) => PLATE.hw[0] + ((PLATE.hw[1] - PLATE.hw[0]) * (y - PLATE.y[0])) / (PLATE.y[1] - PLATE.y[0]);
/** The skirt's colour change on the cab sides. */
const SKIRT_SPLIT = 0.7;

/** The corrugated panel's paint, its ends slanted. */
const panelPaint = (mat: string): SideItem => ({ kind: "paint", name: "panel", x: [-RIBS.x[0], RIBS.x[0]], y: RIBS.y, mat, layer: 1,
  poly: [[-RIBS.x[0], RIBS.y[0]], [RIBS.x[0], RIBS.y[0]], [RIBS.x[1], RIBS.y[1]], [-RIBS.x[1], RIBS.y[1]]] });
/** The roof's slopes over the machine room. */
const slopePaint = (mat: string): SideItem => ({ kind: "paint", name: "roof slopes", x: [-CAP_X, CAP_X], y: [EAVES - 0.03, CROWN - 0.005], mat, layer: 1 });

const CD_SIDE_PAINT: SideItem[] = [
  panelPaint("silver"),
  // the blue lower band under the panel, its ends slanted on with the panel's (parallel to the nose)
  { kind: "paint", name: "lower band", x: [-ribEnd(BUMPER[1]), ribEnd(BUMPER[1])], y: [BUMPER[1], RIBS.y[0]], mat: "blue", layer: 1,
    poly: [[-ribEnd(BUMPER[1]), BUMPER[1]], [ribEnd(BUMPER[1]), BUMPER[1]], [RIBS.x[0], RIBS.y[0]], [-RIBS.x[0], RIBS.y[0]]] },
];

const LIVERIES: Record<string, Cd380Livery> = {
  cd: {
    title: "CD",
    palette: {
      blue: c("#2c6fbe", 0.45), silver: c("#b4b9bd", 0.35), ribSilver: c("#cdd1d4", 0.3), skirtGrey: c("#3b3e42", 0.7),
      plateRed: c("#d8333a", 0.4), red: c("#d8333a", 0.4), white: c("#f2f3f1"), roofTop: c("#5d6266", 0.75),
    },
    side: [[Y0, BUMPER[1], "blue"], [BUMPER[1], SCREEN_FOOT, "silver"], [SCREEN_FOOT, 4.4, "blue"]],
    lodSide: [[Y0, RIBS.y[0], "blue"], [RIBS.y[0], RIBS.y[1], "silver"], [RIBS.y[1], 4.4, "blue"]],
    lodEnd: [[Y0, BUMPER[1], "blue"], [BUMPER[1], SCREEN_FOOT, "silver"], [SCREEN_FOOT, 4.4, "blue"]],
    end: [[Y0, BUMPER[0], "skirtGrey"], [BUMPER[0], BUMPER[1], "blue"], [BUMPER[1], SCREEN_FOOT, "silver"], [SCREEN_FOOT, 4.4, "blue"]],
    roof: "blue",
    panel: "silver",
    plate: "silver",
    ribs: "ribSilver",
    skirt: ["blue", "skirtGrey"],
    sidePaint: CD_SIDE_PAINT,
    number: "380 005-9",
    frontPlate: "plateRed",
    frontNumber: "white",
    frontEmblem: "red",
    sideEmblem: "red",
    sideNumber: "red",
  },
  zssk: {
    title: "ZSSK 381",
    palette: {
      zred: c("#cc1f2f", 0.45), zribs: c("#d9343f", 0.4), white: c("#f1f1ee"), zgrey: c("#5b5e61", 0.6),
      skirtGrey: c("#3b3e42", 0.7), roofGrey: c("#9aa0a4", 0.5), black: c("#1e1f21", 0.7), roofTop: c("#5d6266", 0.75),
    },
    side: [[Y0, BUMPER[1], "zgrey"], [BUMPER[1], 2.08, "white"], [2.08, 4.4, "zred"]],
    lodSide: [[Y0, BUMPER[1], "zgrey"], [BUMPER[1], 2.14, "white"], [2.14, 4.4, "zred"]],
    end: [[Y0, BUMPER[1], "zgrey"], [BUMPER[1], 2.14, "white"], [2.14, 4.4, "zred"]],
    roof: "zred",
    panel: "zred",
    plate: "zred",
    ribs: "zribs",
    skirt: ["zgrey", "skirtGrey"],
    sidePaint: [panelPaint("zred"), slopePaint("roofGrey")],
    number: "381 001-7",
    frontNumber: "black",
    sideNumber: "white",
  },
};

export const CD380_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Cd380Livery => LIVERIES[resolveParams(CD380_PARAMS, v).livery!]!;

// --- the body ----------------------------------------------------------------------

/** The single-arm pantographs: base centre |x|, base height. */
const PANTO = { x: 4.5, base: CROWN + 0.22 } as const;
/** The cab door: x span (front half, drawn at both ends), y span; its window. */
const DOOR = { x: [6.08, 6.78] as const, y: [1.82, 3.7] as const, win: { hw: 0.175, y: [3.04, 3.6] as const } };
/** The roof lights in the slopes on the -z side from the +x end (turned about on +z): x spans; the hatch. */
const ROOF_LIGHTS: ReadonlyArray<readonly [number, number]> = [
  [4.6, 5.38], [3.8, 4.54],
  ...[0, 1, 2, 3, 4].map((i) => [2.35 - (i + 1) * 0.71 + 0.05, 2.35 - i * 0.71] as const),
  [-2.55, -1.4], [-3.92, -2.68], [-5.35, -4.0],
];
const HATCH = [2.58, 3.6] as const;
const ROOF_Y = [3.97, 4.1] as const;
/** The lamp boxes on the face: z span (outer), y span; the two lenses' centres and radius. */
const LAMPS = { z: [0.59, 1.17] as const, y: [1.69, 2.1] as const, lenses: [0.76, 0.99] as const, ly: 1.9, r: 0.085 };
/** The windscreen's glass: foot and head, its half width there; the black rim around it. */
const SCREEN = { y: [2.94, 3.86] as const, hw: [0.985, 1.025] as const, rim: 0.035 };

/** A trapezoid (u, v) with rounded corners: half widths at its foot and head, the foot's and the head's corner radii. */
function roundedTrapezoid(v0: number, v1: number, h0: number, h1: number, rb: number, rt: number): Ring {
  const corners: Array<[number, number, number, number, number]> = [
    [h0 - rb, v0 + rb, -90, rb, 3], [h1 - rt, v1 - rt, 0, rt, 2], [-h1 + rt, v1 - rt, 90, rt, 2], [-h0 + rb, v0 + rb, 180, rb, 3],
  ];
  const out: Ring = [];
  for (const [cu, cv, a0, r, n] of corners)
    for (let k = 0; k < n; k++) {
      const a = ((a0 + (k * 90) / (n - 1)) * Math.PI) / 180;
      out.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]);
    }
  return out;
}

function spec(l: Cd380Livery, lod = false): LocoSpec {
  const turned = (sd: number, x: readonly [number, number]): [number, number] => (sd < 0 ? [x[0], x[1]] : [-x[1], -x[0]]);
  // the corrugations: one proud strip per rib, cut round the emblem plate, the panel's ends slanted
  const ribs: SideItem[] = [];
  if (!lod)
    for (let i = 0, y = RIBS.y[0] + 0.05; y + 0.03 <= RIBS.y[1] - 0.03; y += RIBS.pitch, i++) {
      const e = ribEnd(y + 0.015) - 0.04;
      const inPlate = y + 0.03 > PLATE.y[0] - 0.03 && y < PLATE.y[1] + 0.03;
      const spans: Array<[number, number]> = inPlate ? [[-e, -plateHalf(y + 0.015) - 0.05], [plateHalf(y + 0.015) + 0.05, e]] : [[-e, e]];
      spans.forEach((x, k) => ribs.push({ kind: "panel", name: `rib ${i + 1}${spans.length > 1 ? (k ? " b" : " a") : ""}`, x, y: [y, y + 0.03], mat: l.ribs }));
    }
  const roofLights: SideItem[] = [1, -1].flatMap((sd) => ROOF_LIGHTS.map((x, i): SideItem => ({
    kind: "panel", name: `roof light ${i + 1}`, x: turned(-sd, x), y: ROOF_Y, mat: "roofGlass", sides: [sd],
  })));
  const hatches: SideItem[] = lod ? [] : [1, -1].map((sd): SideItem => ({ kind: "panel", name: "roof hatch", x: turned(-sd, HATCH), y: [ROOF_Y[0], ROOF_Y[1] + 0.02], mat: "hatch", sides: [sd] }));
  const lampItems: EndItem[] = [-1, 1].flatMap((s): EndItem[] => {
    const z = (s > 0 ? [LAMPS.z[0], LAMPS.z[1]] : [-LAMPS.z[1], -LAMPS.z[0]]) as [number, number];
    const side = s > 0 ? "left" : "right";
    return [
      { kind: "paint", name: `lamp box ${side}`, z, y: LAMPS.y, mat: "black", layer: 3 },
      ...LAMPS.lenses.map((lz, i): EndItem => ({ kind: "lamp", name: `headlight ${side} ${i + 1}`, z: [s * lz - 0.001, s * lz + 0.001].sort((a, b) => a - b) as [number, number], y: [LAMPS.ly - 0.001, LAMPS.ly + 0.001], r: LAMPS.r })),
      { kind: "lamp", name: `tail lamp ${side}`, z: (s > 0 ? [0.63, 0.69] : [-0.69, -0.63]) as [number, number], y: [1.74, 1.79], rect: true, mat: "tailLamp" },
    ];
  });
  return {
    palette: {
      groove: c("#4a4e52", 0.7), rim: c("#a7acae", 0.4), louvre: c("#1f2124", 0.8), rubber: c("#17181a", 0.8), hatch: c("#c3c7c9", 0.5), roofGlass: { color: "#3b4652", metallic: 0.3, roughness: 0.2 },
      tailLamp: { color: "#9e1b1b", roughness: 0.3, lamp: { role: "tail" } },
      bogie: c("#2c2d30", 0.8), steel: c("#4a4d51", 0.5), spring: c("#323436", 0.7), wheel: c("#36383b", 0.6), plough: c("#b9bdc0", 0.4),
      black: c("#1e1f21", 0.7), screen: { color: "#6f7f8c", metallic: 0.4, roughness: 0.08 },
      ...l.palette,
    },
    y0: Y0,
    tip: lod ? TIP_LOD : TIP,
    hw: lod ? HW_LOD : HW,
    endPlan,
    corner: "end",
    side: lod && l.lodSide ? l.lodSide : l.side,
    end: lod && l.lodEnd ? l.lodEnd : l.end,
    roof: l.roof,
    buffers: CD380_HALF,
    beam: 8.38,
    bufferY: 1.06,
    bufferHead: "rect",
    frame: { y0: 0.86, y1: Y0 - 0.005, half: 8.0, hw: 1.35, mat: "underframe" },
    bogies: [-4.35, 4.35].map((xc) => ({ xc, axles: [-1.25, 1.25], wheelR: 0.625, frameTop: 0.95 })),
    pantograph: { kind: "singleArm", x: PANTO.x, roofY: CROWN, baseY: PANTO.base },
    hvLine: { x: 2.4, y: CROWN + 0.34, z: 0 },
    sideItems: [
      ...l.sidePaint,
      { kind: "door", name: "cab door", x: DOOR.x, y: DOOR.y, mirror: true },
      ...(lod ? [] : [{ kind: "window", name: "door window", x: [(DOOR.x[0] + DOOR.x[1]) / 2 - DOOR.win.hw, (DOOR.x[0] + DOOR.x[1]) / 2 + DOOR.win.hw], y: DOOR.win.y, mat: "rubber", r: 0.08, mirror: true } as SideItem]),
      ...(lod ? [] : [{ kind: "panel", name: "emblem plate", x: [-PLATE.hw[1], PLATE.hw[1]], y: PLATE.y, mat: l.plate,
        poly: [[-PLATE.hw[0], PLATE.y[0]], [PLATE.hw[0], PLATE.y[0]], [PLATE.hw[1], PLATE.y[1]], [-PLATE.hw[1], PLATE.y[1]]] } as SideItem]),
      ...ribs,
      ...roofLights,
      ...hatches,
    ],
    endItems: [
      // the windscreen: a black rim and the glass, wider at its head, its corners rounded
      { kind: "paint", name: "windscreen rim", z: [-SCREEN.hw[1] - SCREEN.rim, SCREEN.hw[1] + SCREEN.rim], y: [SCREEN.y[0] - SCREEN.rim, SCREEN.y[1] + SCREEN.rim], mat: "black", layer: 12,
        poly: roundedTrapezoid(SCREEN.y[0] - SCREEN.rim, SCREEN.y[1] + SCREEN.rim, SCREEN.hw[0] + SCREEN.rim, SCREEN.hw[1] + SCREEN.rim, 0.16, 0.08) },
      { kind: "paint", name: "windscreen", z: [-SCREEN.hw[1], SCREEN.hw[1]], y: SCREEN.y, mat: "screen", layer: 15,
        poly: roundedTrapezoid(SCREEN.y[0], SCREEN.y[1], SCREEN.hw[0], SCREEN.hw[1], 0.13, 0.05) },
      // the top headlight in its black box on the cap
      { kind: "paint", name: "top light box", z: [-0.2, 0.2], y: [4.04, 4.13], mat: "black", layer: 3 },
      { kind: "lamp", name: "top headlight", z: [-0.13, 0.13], y: [4.06, 4.11], rect: true },
      ...lampItems,
      ...(lod ? [{ kind: "window", name: "windscreen", z: [-SCREEN.hw[0], SCREEN.hw[0]], y: SCREEN.y } as EndItem] : []),
      ...(lod ? [] : [
        // the hatch panel's seams, the grab rails over the lamps
        { kind: "paint", name: "hatch seam top", z: [-0.62, 0.62], y: [2.6, 2.625], mat: "groove", layer: 2 },
        // the small upper hatch from the big one's top to the windscreen's foot, under the wiper's pivot
        ...[-1, 1].map((s): EndItem => ({ kind: "paint", name: `upper hatch seam ${s > 0 ? "left" : "right"}`, z: (s > 0 ? [0.34, 0.36] : [-0.36, -0.34]) as [number, number], y: [2.625, 2.86], mat: "groove", layer: 2 })),
        { kind: "paint", name: "upper hatch seam top", z: [-0.36, 0.36], y: [2.835, 2.86], mat: "groove", layer: 2 },
        { kind: "paint", name: "hatch seam bottom", z: [-0.55, 0.55], y: [1.62, 1.645], mat: "groove", layer: 2 },
        ...[-1, 1].map((s): EndItem => ({ kind: "paint", name: `hatch seam ${s > 0 ? "left" : "right"}`, z: [s > 0 ? 0.55 : -0.645, s > 0 ? 0.645 : -0.55], y: [1.62, 2.625], mat: "groove", layer: 2,
          poly: s > 0 ? [[0.55, 1.62], [0.575, 1.62], [0.645, 2.625], [0.62, 2.625]] : [[-0.575, 1.62], [-0.55, 1.62], [-0.62, 2.625], [-0.645, 2.625]] })),
        ...[-1, 1].map((s): EndItem => ({ kind: "paint", name: `grab rail ${s > 0 ? "left" : "right"}`, z: (s > 0 ? [0.47, 1.2] : [-1.2, -0.47]) as [number, number], y: [2.79, 2.82], mat: "steel", layer: 4 })),
        // the wiper, parked from its pivot under the middle up toward the reader's right
        { kind: "paint", name: "wiper", z: [-0.42, 0.06], y: [2.96, 3.62], mat: "rubber", layer: 16, poly: [[0.06, 2.96], [0.02, 2.96], [-0.42, 3.6], [-0.38, 3.62]] },
      ] as EndItem[]),
    ],
    roofItems: lod ? [] : [
      { name: "roof top", x: [-CAP_X + 0.02, CAP_X - 0.02], w: [0.7, 0.68], y: [CROWN, CROWN + 0.012], mat: "roofTop" },
      { name: "main breaker", x: [-0.35, 0.35], w: [0.3, 0.24], y: [CROWN + 0.012, CROWN + 0.26], mat: "steel" },
    ],
    // the transformer and the boxes between the bogies
    underItems: [[-2.4, 2.4, 0.45, 0.98, 1.2], [-2.9, -2.4, 0.62, 0.98, 1.05], [2.4, 2.9, 0.62, 0.98, 1.05]],
    number: l.number,
  };
}

// --- what the kit does not draw --------------------------------------------------------

/** A rounded-front ring (x, z) for the front end, counter-clockwise from above: rear x0, front xf, half width w, corner radius r. */
function noseRing(x0: number, xf: number, w: number, r: number): Ring {
  const arc = [0, 30, 60, 90].map((a) => (a * Math.PI) / 180);
  return [
    ...arc.map((a): [number, number] => [xf - r + r * Math.cos(a), -(w - r + r * Math.sin(a))]),
    [x0, -w], [x0, w],
    ...[...arc].reverse().map((a): [number, number] => [xf - r + r * Math.cos(a), w - r + r * Math.sin(a)]),
  ];
}

/** The skirts under the cabs (blue over dark grey), the headstock under the bumper, the plough, the cab door steps and handrails. */
function underCabs(m: MeshBuilder, l: Cd380Livery): void {
  const turn = (q: Ring, e: number): Ring => (e > 0 ? q : q.map(([x, z]) => [-x, -z] as [number, number]));
  m.scope("cab skirts", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front" : "rear", () => {
        // the skirt: from just ahead of the leading wheel to the headstock, its sides flush with the walls
        m.scope("skirt", () => {
          m.prism(l.skirt[0], turn(noseRing(6.15, 8.2, 1.5, 0.3), e), SKIRT_SPLIT, Y0, false);
          m.prism(l.skirt[1], turn(noseRing(6.15, 8.2, 1.5, 0.3), e), 0.45, SKIRT_SPLIT, false);
          m.cap("skirtGrey", turn(noseRing(6.15, 8.2, 1.5, 0.3), e), 0.45, false);
          // the closing wall at its rear
          const x = e * 6.15;
          m.facets(l.skirt[1], [[x, 0.45, -1.5], [x, 0.45, 1.5], [x, SKIRT_SPLIT, 1.5], [x, 0.45, -1.5], [x, SKIRT_SPLIT, 1.5], [x, SKIRT_SPLIT, -1.5]], [-e, 0, 0]);
          m.facets(l.skirt[0], [[x, SKIRT_SPLIT, -1.5], [x, SKIRT_SPLIT, 1.5], [x, Y0, 1.5], [x, SKIRT_SPLIT, -1.5], [x, Y0, 1.5], [x, Y0, -1.5]], [-e, 0, 0]);
        });
        // the dark headstock between the skirt and the bumper, the buffers on it
        m.scope("headstock", () => m.prism("skirtGrey", turn(noseRing(8.1, 8.38, 1.38, 0.12), e), 0.42, Y0, false));
        // the silver plough: a low rounded blade across the front
        m.scope("plough", () => {
          const lower = turn(noseRing(8.0, 8.42, 1.2, 0.4), e), upper = turn(noseRing(8.0, 8.46, 1.36, 0.35), e);
          m.loft("plough", lower, 0.16, upper, 0.42, true);
          m.cap("plough", lower, 0.16, false);
        });
        // the steps under the door: dark recesses in the blue band and the skirt
        m.scope("steps", () => {
          for (const sd of [-1, 1])
            for (const [y0, y1] of [[1.3, 1.42], [1.02, 1.12]] as const) {
              const [a, b] = [e * (DOOR.x[0] + 0.1), e * (DOOR.x[1] - 0.1)].sort((p, q) => p - q) as [number, number];
              const z = sd * 1.503;
              const pts: Vec3[] = [[a, y0, z], [b, y0, z], [b, y1, z], [a, y0, z], [b, y1, z], [a, y1, z]];
              m.facets("black", pts, [0, 0, sd]);
            }
        });
        // the door's long handrails, standing off the wall
        m.scope("handrails", () => {
          for (const sd of [-1, 1])
            for (const hx of [DOOR.x[0] - 0.06, DOOR.x[1] + 0.06]) {
              const x = e * hx;
              block(m, "steel", x - 0.016, x + 0.016, 1.3, 3.35, ...side(sd, 1.52, 1.548));
              for (const hy of [1.32, 3.31]) block(m, "steel", x - 0.012, x + 0.012, hy, hy + 0.025, ...side(sd, 1.49, 1.52));
            }
        });
      });
  });
}

/** Text on an end, centred `r` right of the centre line as the reader sees it, its foot at y. */
function endText(m: MeshBuilder, sp: ShellSpec, mat: string, text: string, r: number, y: number, h: number, weight: number, e: number): void {
  const w = wordWidth(text, h, { weight });
  const at = onEnd(sp, e);
  const zc = -e * r;
  const tris = letters(text, e > 0 ? zc + w / 2 : zc - w / 2, y, h, e > 0, { weight });
  m.facets(mat, tris.map(([u, v]) => at(u, v, 0.0135)), [e, 0, 0]);
}

/** Text on a side, centred at x with its foot at y, `d` off the wall. */
function sideText(m: MeshBuilder, sp: ShellSpec, mat: string, text: string, x: number, y: number, h: number, weight: number, sd: number, d: number): void {
  const w = wordWidth(text, h, { weight });
  const at = onSide(sp, sd);
  const tris = letters(text, sd > 0 ? x - w / 2 : x + w / 2, y, h, sd < 0, { weight });
  m.facets(mat, tris.map(([u, v]) => at(u, v, d)), [0, 0, sd]);
}

/** The emblem's width when its height is 1. */
const EMBLEM_W = ((us: number[]) => Math.max(...us) - Math.min(...us))(emblem(0, 0, 1, false).map((q) => q[0]));

/** The emblems, the number plates and the running numbers. */
function lettering(m: MeshBuilder, sp: ShellSpec, l: Cd380Livery): void {
  m.scope("lettering", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front" : "rear", () => {
        const at = onEnd(sp, e);
        const n: Vec3 = [e, 0, 0];
        if (l.frontPlate)
          m.scope("number plate", () => {
            const q: Ring = [[-0.35, 1.83], [0.35, 1.83], [0.35, 1.965], [-0.35, 1.965]];
            const p = q.map(([u, v]) => at(u, v, 0.012));
            m.facets(l.frontPlate!, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
          });
        m.scope("number", () => endText(m, sp, l.frontNumber, l.number, 0, 1.855, 0.085, 0.16, e));
        if (l.frontEmblem) {
          const h = 0.2, w = EMBLEM_W * h;
          // seen from ahead the reader's right is -z at the front and +z at the rear
          const z0 = e > 0 ? w / 2 : -w / 2;
          m.scope("emblem", () => m.facets(l.frontEmblem!, emblem(z0, 2.24, h, e > 0).map(([u, v]) => at(u, v, 0.0125)), n));
        }
      });
    for (const sd of [-1, 1])
      m.scope(sd > 0 ? "right" : "left", () => {
        const at = onSide(sp, sd);
        const n: Vec3 = [0, 0, sd];
        // on the emblem plate: the emblem over the number
        if (l.sideEmblem) {
          const h = 0.5, w = EMBLEM_W * h;
          m.scope("emblem", () => m.facets(l.sideEmblem!, emblem(sd > 0 ? -w / 2 : w / 2, 2.55, h, sd < 0).map(([u, v]) => at(u, v, 0.0135)), n));
        }
        m.scope("number", () => sideText(m, sp, l.sideNumber, l.number, 0, l.sideEmblem ? 2.3 : 2.6, l.sideEmblem ? 0.12 : 0.18, 0.15, sd, 0.0135));
      });
  });
}

/** The CD 380 in a livery. */
export function cd380(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const s = spec(l);
  const m = buildBoxLoco(s);
  const sp = shellOf(s);
  m.scope("body", () => {
    underCabs(m, l);
    lettering(m, sp, l);
  });
  return m;
}

/** The distant model: the kit's box locomotive from the same profile and paint. */
export function cd380Lod(v?: ParamValues): MeshBuilder {
  return boxLocoLod(spec(liveryOf(v), true));
}

/** The design (registered in czModern.ts): 88 t, 6,400 kW, 200 km/h (the ZSSK 381: 160 km/h). */
export const CD380: ProceduralDesign = {
  id: "proc-vehicle-cd-380", title: "CD 380", build: cd380, buildLod: cd380Lod, params: CD380_PARAMS,
  game: { weight: 88, power: 6400, maxspeed: 200, accel: null, variants: [{ params: { livery: "zssk" }, maxspeed: 160 }] }, catalog: ELECTRIC_LOCO_CATALOG, references: "cd-380",
};
