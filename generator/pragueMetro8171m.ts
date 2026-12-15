// The Prague Metro 81-71M: the Soviet 81-717/714 cars of Prague rebuilt by Skoda
// Dopravni technika (Skoda Transportation) in 1996-2011 - 465 cars, 93 five-car
// sets on lines A and B - with a new glass-fibre cab front, new windows, doors and
// interior, and the white-grey livery with its red lines. One design
// `proc-vehicle-prague-metro-81-71m` whose `unit` picks the end car (2Mt, with the
// cab: the default and the train's "locomotive"), the middle car (3Mt / 4Mt, alike
// outside) or the whole train, `cars` (3 .. 5) cars, an end car at each end (the rear
// one turned), each car a section on its own two bogies. The cars only couple (no
// gangway between them), so the train joins them by a small cover round the couplers.
//
// The shell is the 81-71's (generator/metro.ts, docs/models/trams.md): its door and
// window layout and its bogies (780 mm wheels, 2.1 m wheelbase, 12.6 m between the
// pivots) are taken from that design's drawing, scaled to the 81-71M's published
// 19.21 m over the couplers (19.398 m the end car), 2.712 m width and 3.662 m height.
// The body is lofted through vertical slices (sliceBody.ts) with the livery's paint
// edges on its side; the end car's front is a cab face (seriesCab.ts) measured on the
// photographs in assets/prague-metro-81-71m/. Current comes from the third rail
// through shoes on the bogies. See docs/models/prague-metro-81-71m.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { Coach } from "./csdCoachParts.ts";
import { resolveParams, type CatalogFields, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { centreCoupler, enumParam } from "./emuParts.ts";
import { coupledTrain, unitBogie, type CoupledJoint } from "./unitParts.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, sideGlass, turnBody, type UnitBody } from "./lodUnits.ts";
import { type Pt } from "./sliceLoft.ts";
import { drawShell, sideDecal, sideLettering, sidePanel, sliceCabin, type SliceBody, type SliceDoorway } from "./sliceBody.ts";
import { bodyHalf, drawCabFace, type FacePaint, type SeriesCabFace } from "./seriesCab.ts";
import { openable, plugMove, DOOR_POCKET_IN, LEAF_GAP } from "./doors.ts";
import { METRO_PIVOTS, METRO_WHEEL_R, METRO_WHEELBASE } from "./metro.ts";

/** The game-catalog fields: rail vehicles in the metro pool, like the 81-71 (a metro has no traction field; third rail). */
export const PRAGUE_8171M_CATALOG: CatalogFields = {
  category: "Rail vehicles",
  group: "metro",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

/** What the design builds: one car, or a whole train. */
export type M8171Unit = "endCar" | "middleCar" | "train";
export type M8171Car = "endCar" | "middleCar";

/** The train's car counts: an end car at each end, middle cars between (Prague runs five). */
export const M8171_CARS = [3, 4, 5];

export const M8171_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car 2Mt", middleCar: "Middle car", train: "Full train" }),
  {
    name: "cars",
    title: "Cars",
    default: "4",
    when: { name: "unit", values: ["train"] },
    values: M8171_CARS.map((n) => ({ value: String(n), title: `${n} cars` })),
  },
];

// --- dimensions -------------------------------------------------------------------------------

/** Over the couplers: the end car 19.398 m, the middle car 19.21 m (cs.wikipedia, Souprava metra 81-71M). */
export const M8171_LENGTH: Record<M8171Car, number> = { endCar: 19.398, middleCar: 19.21 };
/** An inner end's coupling plane beyond its end wall; the front coupler's face ahead of the bumper's tip. */
export const M8171_GAP = 0.3;
export const M8171_REACH = 0.32;
/** The body: the end car from its bumper's tip to its rear wall, the middle car between its end walls. */
const BODY: Record<M8171Car, number> = { endCar: M8171_LENGTH.endCar - M8171_GAP - M8171_REACH, middleCar: M8171_LENGTH.middleCar - 2 * M8171_GAP };
/** Where the cab face meets the body's section, behind the tip. */
const DJOIN = 0.36;
/** Half the published 2.712 m width; the crown 3.662 m over the rail. */
const W = 1.356;
export const M8171_HEIGHT = 3.662;
/** The body's bottom, the skirt's top, the belly; the shoulder, where the roof's arc starts. */
const BOTTOM = 0.96;
const SKIRT = 1.0;
const BELLY = 1.04;
const SHOULDER = 3.33;
const COUPLER_Y = 0.85;
/** The floor and door sill; the window and door heads (the 81-71's drawing). */
const DOOR_Y: [number, number] = [1.13, 3.06];
const WIN: [number, number] = [2.07, 3.06];
const SEAM = 0.02;
/** A door's outline width (1.45 m on the drawing). */
const DOOR_W = 1.42;

/**
 * The livery's paint edges on the side, bottom up (assets/prague-metro-81-71m/SOURCES.md,
 * measured on the side photographs at about 19 and 70 px/m and on a side drawing of the
 * cab end at about 115 px/m): white to the lower red line, a white rule, the grey window
 * band, the upper red line under the roof, a light band over it.
 */
const LOWER_RED: [number, number] = [1.5, 1.63];
const GREY_FROM = 1.7;
const UPPER_RED: [number, number] = [3.19, 3.3];
/** In front of the first door the lower red line and the grey band step down by this much (the cab's kink; the drawing: about one line's width and a half). */
const KINK_DROP = 0.19;
/** The kink's ramp: low ahead of t0, high behind t1 (metres behind the face): just behind the cab door, ahead of the first door. */
const KINK: [number, number] = [1.25, 1.6];

/** The drop of the lower paint edges at t metres behind the end car's tip (0 on a middle car). */
export function kinkDrop(car: M8171Car, t: number): number {
  if (car !== "endCar" || t >= KINK[1]) return 0;
  if (t <= KINK[0]) return -KINK_DROP;
  const u = (t - KINK[0]) / (KINK[1] - KINK[0]);
  return -KINK_DROP * (1 - u * u * (3 - 2 * u));
}

/** The side's paint edges at t (ascending, between the belly and the shoulder). */
const edgesAt = (car: M8171Car, t: number): number[] => {
  const o = kinkDrop(car, t);
  return [LOWER_RED[0] + o, LOWER_RED[1] + o, GREY_FROM + o, UPPER_RED[0], UPPER_RED[1]];
};

// --- the side layouts (the 81-71's drawing, metres behind the tip or the front wall) ----------

export interface M8171Layout {
  /** Door outlines (t0, t1). */
  doors: Array<[number, number]>;
  windows: Array<[number, number]>;
  /** The end car's cab door. */
  cabDoor?: [number, number];
  /** The bogie pivots. */
  bogies: [number, number];
}

/**
 * The 81-71's sides kept: four double doors 4.55 m apart, the outer ones 2.47 m from
 * the inner end wall (the drawing's 1.8 m at 0.969 m a unit, the middle car's scale to
 * 19.21 m), a 1.82 m window between two doors (the drawing's 1.74 m widened to the photographs' 1.27 door widths) and a small one at each inner end; the
 * end car's cab door behind the new front. The bogies 12.6 m apart about the shell's
 * middle (the end car's the shell's own, its new front standing 0.08 m ahead of the old).
 */
export function m8171Layout(car: M8171Car): M8171Layout {
  const L = BODY[car];
  const door = (c: number): [number, number] => [c - DOOR_W / 2, c + DOOR_W / 2];
  const fromRear = [2.47, 7.03, 11.58, 16.13].map((c) => L - c).reverse();
  const doors = fromRear.map(door);
  const win = (a: number, b: number): [number, number] => [L - b, L - a];
  if (car === "middleCar") {
    return {
      doors,
      windows: [[0.29, 0.97], win(12.94, 14.77), win(8.39, 10.21), win(3.84, 5.66), win(0.29, 0.97)],
      bogies: [L / 2 - METRO_PIVOTS / 2, L / 2 + METRO_PIVOTS / 2],
    };
  }
  // the shell's middle: 9.3 m ahead of the rear wall
  const mid = L - 9.3;
  return {
    doors,
    windows: [win(12.94, 14.77), win(8.39, 10.21), win(3.84, 5.66), win(0.29, 0.97)],
    cabDoor: [0.42, 1.02],
    bogies: [mid - METRO_PIVOTS / 2, mid + METRO_PIVOTS / 2],
  };
}

// --- paint --------------------------------------------------------------------------------------

const c = (color: string, roughness = 0.45, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic !== undefined ? { metallic } : {}) });

export const M8171_PALETTE: Record<string, MaterialSpec> = {
  white: c("#e8e9e8", 0.4),
  grey: c("#8b9094", 0.4, 0.3),
  red: c("#c41f2a", 0.4),
  light: c("#cfd2d3", 0.4, 0.2),
  hood: c("#a9aaa8", 0.35, 0.3),
  roof: c("#6d6a67", 0.8),
  facePanel: c("#3b3a38", 0.4),
  black: c("#18191b", 0.5),
  logo: c("#d9dbdc", 0.35, 0.4),
  display: { ...c("#2a1208", 0.3), lamp: { role: "head" } },
  cabGlass: { ...c("#1c242c", 0.1, 0.25), glass: true },
  glass: { ...c("#27323d", 0.12, 0.2), glass: true },
  rubber: c("#1c1c1e", 0.9),
  seam: c("#151517", 0.9),
  under: c("#2a2c2f", 0.85),
  equipment: c("#33363a", 0.8),
  motor: c("#2e3033", 0.8),
  coupler: c("#2a2b2d", 0.6, 0.3),
  bellows: c("#2a2b2d", 0.9),
  handrail: c("#b9bcbe", 0.35, 0.6),
  frameSilver: c("#a7aaac", 0.35, 0.5),
  shoe: c("#d5b51c", 0.6),
  vent: c("#5d5b59", 0.75),
  ribGrey: c("#7b8084", 0.45, 0.3),
  ribWhite: c("#d3d5d5", 0.45),
  lampHead: { ...c("#f3f5f6", 0.2), lamp: { role: "head" } },
  lampRed: { ...c("#c8202c", 0.3), lamp: { role: "tail" } },
};

/** The paint of edge k of a slice: the bottom, the skirt and lower body white, then the side's bands, the arc's first segment light, the rest roof. */
function edgeMat(k: number): string {
  if (k === 0) return "under";
  if (k <= 3) return "white";
  return ["red", "white", "grey", "red", "light", "light"][k - 4] ?? "roof";
}

// --- the body -----------------------------------------------------------------------------------

/** The roof's arc: a flattened quarter ellipse from the shoulder to the crown. */
const ARC = 6;
const ARC_POWER = 2.6;

/** A car's slice body from `off` behind the tip (the end car's cab-face join) to its rear wall. */
function profile(car: M8171Car): { p: SliceBody; off: number } {
  const off = car === "endCar" ? DJOIN : 0;
  const L = BODY[car] - off;
  const kink = car === "endCar" ? Array.from({ length: 7 }, (_, i) => KINK[0] + ((KINK[1] - KINK[0]) * i) / 6 - off) : [];
  return {
    off,
    p: {
      length: L,
      B: () => BOTTOM,
      wl: () => W - 0.06,
      A: () => SKIRT,
      wa: () => W - 0.012,
      Y: () => BELLY,
      w: () => W,
      S: () => SHOULDER,
      C: () => M8171_HEIGHT,
      edges: (d) => edgesAt(car, d + off),
      lean: 0.996,
      arc: ARC,
      arcPower: ARC_POWER,
      stations: [0, ...kink, L],
    },
  };
}

/** The roof's height at lateral z (the arc's superellipse). */
function roofY(z: number): number {
  const a = W * 0.996;
  const t = Math.min(1, Math.abs(z) / a);
  return SHOULDER + (M8171_HEIGHT - SHOULDER) * (1 - t ** ARC_POWER) ** (1 / ARC_POWER);
}

// --- the cab face -------------------------------------------------------------------------------

/** The face's centre line [y, d behind the face]: the skirt's slight rounding, upright to 3.30 m, a quarter circle of 0.36 m into the roof. */
const FACE_R = M8171_HEIGHT - 3.3;
export const M8171_FACE_PROFILE: Pt[] = [
  [BOTTOM, 0.04], [1.02, 0.0], [3.3, 0.0],
  ...[1, 2, 3, 4, 5].map((i): Pt => {
    const a = (i / 6) * (Math.PI / 2);
    return [3.3 + FACE_R * Math.sin(a), FACE_R * (1 - Math.cos(a))];
  }),
  [M8171_HEIGHT, DJOIN],
];
const FACE_PROFILE = M8171_FACE_PROFILE;

/** The end car's running number; a middle car's (both photographed, SOURCES.md). */
export const M8171_NUMBERS: Record<M8171Car, string> = { endCar: "3101", middleCar: "3349" };

/**
 * The glass-fibre front (photographs 3101, 3189, 3315 and Zlicin, 124 to 230 px/m head-on;
 * a side drawing of the cab end, about 115 px/m): the face upright from the skirt's slight
 * rounding to 3.30 m - white bumper, grey chin, the dark lamp panel with the M emblem and a
 * head and tail lamp at each side, the windscreen in its black surround with the
 * destination display at its head, all in one vertical plane - then rounding into the roof
 * on a 0.36 m radius. Corners rounded 0.3 m in plan, a slight bow across.
 */
export const M8171_FACE: SeriesCabFace = {
  dJoin: DJOIN,
  dSide: 0.3,
  reach: M8171_REACH,
  roofFrom: 3.47,
  cols: [8, 4, 1, 1],
  tolerance: 0.02,
  profile: FACE_PROFILE,
  corner: [[BOTTOM, 0.26], [1.47, 0.28], [2.14, 0.3], [3.12, 0.32], [3.42, 0.3], [M8171_HEIGHT, 0.26]],
  bulge: [[BOTTOM, 0.03], [1.47, 0.04], [3.3, 0.04], [M8171_HEIGHT, 0.0]],
  rows: [BOTTOM, 1.02, 1.2, 1.47, 1.69, 1.93, 2.13, 2.6, 3.12, ...FACE_PROFILE.slice(2).map(([y]) => y)],
  bands: () => [[BOTTOM, 1.47, "white"], [1.47, 3.47, "hood"]],
  wrap: true,
  masks: [
    { lat: [-1.14, 1.14], y: [1.68, 3.46], r: 0.12, mat: "black" },
    { lat: [-1.13, 1.13], y: [1.69, 2.13], r: 0.11, mat: "facePanel" },
  ],
  panes: [
    { lat: [-1.08, 1.08], y: [2.19, 3.12], r: 0.07 },
    { lat: [-0.96, 0.96], y: [3.17, 3.41], r: 0.03, mat: "display" },
  ],
  pods: [-1, 1].map((s) => ({ lat: s * 0.83, y: 1.86, w: 0.36, h: 0.12, r: 0.03, proud: 0.008, depth: 0.03, mat: "black", lamps: [[-s * 0.09, 0.042, "lampHead"], [s * 0.09, 0.042, "lampRed"]] as Array<[number, number, string]> })),
  // the M emblem's triangle under the windscreen
  decals: [{ mat: "logo", pts: [[-0.1, 2.09], [0.1, 2.09], [0, 1.95]], fine: 3 }],
  number: { lat: -1.12, y: 1.06, h: 0.09, mat: "black" },
  // the one wiper, on the driver's (left) side
  wipers: [[[-0.12, 2.24], [-0.9, 2.78]]],
};

const facePaint = (number: string): FacePaint => ({
  sides: [[SKIRT, 1.47, "white"], [1.47, SHOULDER, "hood"]],
  face: [[BOTTOM, 1.47, "white"], [1.47, 3.47, "hood"]],
  roof: "roof",
  skirt: "white",
  S: SHOULDER,
  A: SKIRT,
  number,
});

// --- fittings -------------------------------------------------------------------------------

/** A rounded rectangle (d, y) as triangles, its corners rounded by r (4 steps each). */
function roundTris(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const ring: Pt[] = [];
  const rr = Math.min(r, (d1 - d0) / 2 - 1e-4, (y1 - y0) / 2 - 1e-4);
  for (const [cd, cy, a0] of [[d1 - rr, y1 - rr, 0], [d0 + rr, y1 - rr, 90], [d0 + rr, y0 + rr, 180], [d1 - rr, y0 + rr, 270]] as const)
    for (let j = 0; j <= 4; j++) {
      const a = ((a0 + (90 * j) / 4) * Math.PI) / 180;
      ring.push([cd + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
  const [cd, cy] = [(d0 + d1) / 2, (y0 + y1) / 2];
  const out: Pt[] = [];
  for (let i = 0; i < ring.length; i++) out.push([cd, cy], ring[i]!, ring[(i + 1) % ring.length]!);
  return out;
}

/** Spans from `from` to `to` that keep 0.04 m clear of every span in `stops`. */
function spansBetween(stops: ReadonlyArray<readonly [number, number]>, from: number, to: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let at = from;
  for (const [a, b] of [...stops].sort((p, q) => p[0] - q[0])) {
    if (a - 0.04 - at > 0.05) out.push([at, a - 0.04]);
    at = Math.max(at, b + 0.04);
  }
  if (to - at > 0.05) out.push([at, to]);
  return out;
}

/** The kept 81-71 shell's horizontal ribs (photograph 3349): in the white below the red line, under the windows and in the piers between them. */
const WHITE_RIBS = [1.12, 1.24, 1.36];
const LOW_GREY_RIBS = [1.78, 1.93];
const PIER_RIBS = [2.27, 2.47, 2.67, 2.87];

function sideRibs(m: MeshBuilder, p: SliceBody, X: (d: number) => number, s: number, car: M8171Car, lay: M8171Layout, off: number): void {
  const doors = [...(lay.cabDoor ? [lay.cabDoor] : []), ...lay.doors];
  // behind the cab's kink on the end car (ahead of it the paint steps down), from end to end on a middle car
  const [from, to] = [car === "endCar" ? KINK[1] + 0.05 : 0.08, BODY[car] - 0.08];
  const strip = (mat: string, a: number, b: number, y: number) => sidePanel(m, p, X, s, mat, a - off, b - off, y, y + 0.025, 0.006, 0.01);
  for (const [a, b] of spansBetween(doors, from, to)) {
    for (const y of WHITE_RIBS) strip("ribWhite", a, b, y);
    for (const y of LOW_GREY_RIBS) strip("ribGrey", a, b, y);
  }
  // the pier with the fleet number (by the last door) left plain
  const last = lay.doors[lay.doors.length - 1]!;
  const number: [number, number] = [last[1], lay.windows.find(([a]) => a > last[1])![0]];
  for (const [a, b] of spansBetween([...doors, ...lay.windows, number], from, to)) for (const y of PIER_RIBS) strip("ribGrey", a, b, y);
}

/** A side window: the silver surround, the glass and its hopper's bar, the corners rounded. */
function sideWindow(m: MeshBuilder, p: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number): void {
  // the new windows' aluminium surround (photograph 3349)
  m.scope("frame", () => sideDecal(m, p, X, s, "frameSilver", roundTris(d0, d1, WIN[0], WIN[1], 0.13), 0.004));
  m.scope("glass", () => sideDecal(m, p, X, s, "glass", roundTris(d0 + 0.045, d1 - 0.045, WIN[0] + 0.045, WIN[1] - 0.045, 0.1), 0.008));
  m.scope("hopper", () => sidePanel(m, p, X, s, "frameSilver", d0 + 0.045, d1 - 0.045, 2.79, 2.825, 0.011, 0.003));
}

/**
 * A double sliding door: the dark outline round the doorway cut through the shell, and two
 * leaves painted as the photographs show them - red from the grey band's foot to the head,
 * white below with the red line across - each with its tall light - sliding apart into
 * pockets in the body wall as the 81-71's: each leaf steps 32 mm in behind the skin, its
 * outer face and its light's glass with it (proud at most 13.5 mm shut), then slides along
 * inside the wall, clear of the cabin wall 47 mm in, behind the panel beside the doorway
 * (doors.ts `pocket`, docs/models/doors.md).
 */
function sideDoor(m: MeshBuilder, p: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number): void {
  const [y0, y1] = DOOR_Y;
  m.scope("outline", () => {
    sidePanel(m, p, X, s, "seam", d0, d0 + SEAM, y0, y1, 0.004, 0.03);
    sidePanel(m, p, X, s, "seam", d1 - SEAM, d1, y0, y1, 0.004, 0.03);
    sidePanel(m, p, X, s, "seam", d0 + SEAM, d1 - SEAM, y1 - SEAM, y1, 0.004, 0.03);
  });
  const [a, b] = [d0 + SEAM, d1 - SEAM];
  const half = (b - a - LEAF_GAP) / 2;
  // each leaf slides its width and 6 mm more, so that open its free edge stands inside the pocket,
  // clear of the jamb's outline (their end faces would otherwise meet in one plane)
  const leaves: Array<[number, number, number]> = [
    [a, a + half, X(a - 0.006) - X(a + half)],
    [b - half, b, X(b + 0.006) - X(b - half)],
  ];
  const top = y1 - SEAM - 0.005;
  openable(m, (mm, o) =>
    leaves.forEach(([la, lb, slide], i) =>
      // a pocket leaf (doors.ts `pocket`): in behind the skin, then along inside the wall into its pocket
      mm.moved(plugMove(o, s, slide, -DOOR_POCKET_IN), () => {
        mm.scope("leaf", () => {
          sidePanel(mm, p, X, s, "white", la, lb, y0 + 0.005, LOWER_RED[0], 0.008, 0.004);
          sidePanel(mm, p, X, s, "red", la, lb, LOWER_RED[0], LOWER_RED[1], 0.008, 0.004);
          sidePanel(mm, p, X, s, "white", la, lb, LOWER_RED[1], GREY_FROM, 0.008, 0.004);
          sidePanel(mm, p, X, s, "red", la, lb, GREY_FROM, top, 0.008, 0.004);
        });
        const mid = (la + lb) / 2;
        mm.scope("light", () => {
          sideDecal(mm, p, X, s, "rubber", roundTris(mid - 0.21, mid + 0.21, 1.81, 2.95, 0.19), 0.011);
          sideDecal(mm, p, X, s, "glass", roundTris(mid - 0.18, mid + 0.18, 1.84, 2.92, 0.16), 0.0135);
        });
        if (i === 0) mm.scope("edge", () => sidePanel(mm, p, X, s, "rubber", lb - 0.012, lb + LEAF_GAP + 0.006, y0 + 0.005, top, 0.0105, 0.004));
      }),
    ),
  );
}

/** The end car's cab door, behind the hood: its outline, the grey leaf with the kink's paint, the tall light, two handrails. */
function cabDoor(m: MeshBuilder, p: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number, t0: number): void {
  const [y0, y1] = DOOR_Y;
  const o = kinkDrop("endCar", t0);
  m.scope("outline", () => {
    sidePanel(m, p, X, s, "seam", d0, d0 + SEAM, y0, y1, 0.004, 0.02);
    sidePanel(m, p, X, s, "seam", d1 - SEAM, d1, y0, y1, 0.004, 0.02);
    sidePanel(m, p, X, s, "seam", d0 + SEAM, d1 - SEAM, y1 - SEAM, y1, 0.004, 0.02);
  });
  m.scope("leaf", () => {
    // the lowered red line starts under the door's sill: the leaf's foot is red then
    if (LOWER_RED[0] + o > y0 + 1e-6) sidePanel(m, p, X, s, "white", d0 + SEAM, d1 - SEAM, y0, LOWER_RED[0] + o, 0.007, 0.003);
    sidePanel(m, p, X, s, "red", d0 + SEAM, d1 - SEAM, Math.max(y0, LOWER_RED[0] + o), LOWER_RED[1] + o, 0.007, 0.003);
    sidePanel(m, p, X, s, "white", d0 + SEAM, d1 - SEAM, LOWER_RED[1] + o, GREY_FROM + o, 0.007, 0.003);
    sidePanel(m, p, X, s, "grey", d0 + SEAM, d1 - SEAM, GREY_FROM + o, y1 - SEAM, 0.007, 0.003);
  });
  m.scope("light", () => {
    sideDecal(m, p, X, s, "rubber", roundTris(d0 + 0.12, d1 - 0.12, 1.78, 2.95, 0.08), 0.010);
    sideDecal(m, p, X, s, "glass", roundTris(d0 + 0.15, d1 - 0.15, 1.81, 2.92, 0.06), 0.0125);
    // the cross bar (the drawing)
    sidePanel(m, p, X, s, "frameSilver", d0 + 0.15, d1 - 0.15, 2.4, 2.44, 0.015, 0.003);
  });
  m.scope("handrails", () => {
    for (const d of [d0 - 0.06, d1 + 0.06]) {
      const x = X(d), z = s * (W + 0.05);
      m.rod("handrail", [x, 1.35, z], [x, 2.55, z], 0.015, 6);
      for (const y of [1.35, 2.55]) m.rod("handrail", [x, y, s * (W - 0.01)], [x, y, z], 0.012, 6);
    }
  });
}

/** A flat panel on an end wall (the plane x = xw facing e), polygon (z, y). */
function endPanel(m: MeshBuilder, xw: number, e: number, mat: string, z0: number, z1: number, y0: number, y1: number, proud: number, depth: number): void {
  const pts: Vec3[] = [[xw + e * proud, y0, z0], [xw + e * proud, y0, z1], [xw + e * proud, y1, z1], [xw + e * proud, y1, z0]];
  m.slab(mat, e > 0 ? pts : [...pts].reverse(), [-e * depth, 0, 0]);
}

/** An inner end at wall d (e: +1 the +X end): the end door with its light between two small windows, the coupler. */
function innerEnd(m: MeshBuilder, X: (d: number) => number, e: number, wall: number): void {
  const xw = X(wall);
  const face = X(wall + (e > 0 ? -M8171_GAP : M8171_GAP));
  m.scope("end door", () => {
    endPanel(m, xw, e, "seam", -0.42, 0.42, 1.13, 3.08, 0.004, 0.02);
    endPanel(m, xw, e, "grey", -0.4, 0.4, 1.15, 3.06, 0.008, 0.004);
    endPanel(m, xw, e, "glass", -0.27, 0.27, 2.12, 2.95, 0.012, 0.004);
  });
  m.scope("end windows", () => {
    for (const z of [-0.85, 0.85]) {
      endPanel(m, xw, e, "rubber", z - 0.27, z + 0.27, 2.12, 2.98, 0.004, 0.02);
      endPanel(m, xw, e, "glass", z - 0.23, z + 0.23, 2.16, 2.94, 0.008, 0.004);
    }
  });
  m.scope("coupler", () => centreCoupler(m, e, X(wall + (e > 0 ? 0.9 : -0.9)), face, COUPLER_Y));
}

/** The roof's ventilator hoods along both edges and the ribs down its middle, clear of the cab hood. */
function roof(m: MeshBuilder, X: (d: number) => number, d0: number, d1: number): void {
  m.scope("ventilators", () => {
    const n = 9;
    const pitch = (d1 - d0 - 1.2) / (n - 1);
    for (let i = 0; i < n; i++) {
      const dc = d0 + 0.6 + i * pitch;
      const [xa, xb] = [X(dc + 0.28), X(dc - 0.28)].sort((p, q) => p - q) as [number, number];
      for (const s of [-1, 1]) {
        const [z0, z1] = [0.86, 1.08];
        block(m, "vent", xa, xb, roofY(z1) - 0.04, roofY(z0) + 0.05, ...side(s, z0, z1));
      }
    }
  });
  m.scope("ribs", () => {
    const [xa, xb] = [X(d1), X(d0)].sort((p, q) => p - q) as [number, number];
    for (const z of [-0.45, -0.22, 0, 0.22, 0.45]) block(m, "vent", xa, xb, roofY(Math.abs(z) + 0.02) - 0.01, roofY(Math.abs(z) + 0.02) + 0.015, z - 0.015, z + 0.015);
  });
}

/**
 * The rear-view mirror at the cab's top corner, side s (the drawing, photograph 3189): its arm
 * out of the hood's side and forward past the face, the housing hanging from its end.
 */
function mirror(m: MeshBuilder, X: (t: number) => number, s: number): void {
  const [a, b] = [X(0.2), X(-0.27)].sort((p, q) => p - q) as [number, number];
  block(m, "black", a, b, 3.1, 3.16, ...side(s, W - 0.05, W + 0.08));
  const [c, d] = [X(-0.19), X(-0.27)].sort((p, q) => p - q) as [number, number];
  block(m, "black", c, d, 2.66, 3.16, ...side(s, W + 0.02, W + 0.13));
}

// --- the cars -------------------------------------------------------------------------------

/**
 * One car drawn facing +X: X(t) is model x of t metres behind its tip (the end car's
 * bumper) or its front wall (the middle car).
 */
function drawCar(coach: Coach, car: M8171Car, X: (t: number) => number, number: string): void {
  const m = coach.m;
  const end = car === "endCar";
  const { p, off } = profile(car);
  const Xb = (d: number) => X(d + off);
  const D = (t: number) => t - off;
  const lay = m8171Layout(car);
  const leaves: SliceDoorway[] = [1, -1].flatMap((s) => lay.doors.map(([a, b]) => ({ s, d0: D(a) + SEAM, d1: D(b) - SEAM, y0: DOOR_Y[0], y1: DOOR_Y[1] - SEAM })));
  m.scope("body", () => {
    m.scope("shell", () => {
      const cut = leaves.map((o) => ({ ...o, d0: o.d0 - 0.002, d1: o.d1 + 0.002, y0: o.y0 - 0.002, y1: o.y1 + 0.002 }));
      drawShell(m, p, Xb, (_d, k) => edgeMat(k), () => [[BOTTOM, SKIRT, "white"], [SKIRT, SHOULDER, "grey"], [SHOULDER, M8171_HEIGHT, "roof"]], cut);
    });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("doors", () => lay.doors.forEach(([a, b], i) => m.scope(`door ${i + 1}`, () => sideDoor(m, p, Xb, s, D(a), D(b)))));
        m.scope("windows", () => lay.windows.forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => sideWindow(m, p, Xb, s, D(a), D(b)))));
        if (lay.cabDoor) m.scope("cab door", () => cabDoor(m, p, Xb, s, D(lay.cabDoor![0]), D(lay.cabDoor![1]), lay.cabDoor![0]));
        // the fleet number in red at the inner end, by the last door's head
        const last = lay.doors[lay.doors.length - 1]!;
        const nextWin = lay.windows.find(([a]) => a > last[1])!;
        m.scope("fleet number", () => sideLettering(m, p, Xb, s, number, D((last[1] + nextWin[0]) / 2), 2.86, 0.12, "red", 0.005));
        if (end) m.scope("mirror", () => mirror(m, X, s));
        m.scope("ribs", () => sideRibs(m, p, Xb, s, car, lay, off));
      });
    const panes = [1, -1].flatMap((s) => lay.windows.map(([a, b]) => ({ s, d0: D(a) + 0.045, d1: D(b) - 0.045, y0: WIN[0] + 0.045, y1: WIN[1] - 0.045 })));
    sliceCabin(m, p, Xb, end ? D(1.6) : 0, p.length, leaves, panes);
  });
  if (end) {
    m.scope("cab face", () => drawCabFace(m, M8171_FACE, 1, X(0), bodyHalf(p, 0), facePaint(number)));
    m.scope("front coupler", () => {
      centreCoupler(m, 1, X(0.9), X(-M8171_REACH), COUPLER_Y);
      // the coupler's round cover standing out of the bumper (photographs 3101, 3189)
      const ring = ngon(14, 0.22, 0, 0, COUPLER_Y + 0.02);
      m.sweep("hood", "x", ring, X(0.08), ring, X(-0.2));
    });
  } else m.scope("front end", () => innerEnd(m, X, 1, 0));
  m.scope("rear end", () => innerEnd(m, X, -1, BODY[car]));
  m.scope("roof equipment", () => roof(m, X, end ? 1.6 : 0.3, BODY[car] - 0.3));
  m.scope("running gear", () => {
    lay.bogies.forEach((t, i) =>
      m.scope(`bogie ${i + 1}`, () => {
        const x = X(t);
        unitBogie(coach, x, { wb: METRO_WHEELBASE, r: METRO_WHEEL_R, motor: true, top: BOTTOM - 0.02, frame: 0.98 });
        // the third-rail shoes, one each side, on beams from the axle boxes (as the 81-71's)
        const ay = METRO_WHEEL_R * Math.cos(Math.PI / 24);
        m.scope("current collectors", () => {
          for (const s of [-1, 1]) {
            block(m, "under", x - 0.06, x + 0.06, ay - 0.08, ay + 0.02, ...side(s, 1.06, 1.36));
            block(m, "shoe", x - 0.18, x + 0.18, 0.13, 0.2, ...side(s, 1.24, 1.42));
            block(m, "shoe", x - 0.04, x + 0.04, 0.2, ay - 0.08, ...side(s, 1.3, 1.36));
          }
        });
      }),
    );
    m.scope("underframe", () => {
      const [b1, b2] = lay.bogies;
      for (const [a, b, y0] of [[b1 + 1.7, b1 + 3.6, 0.45], [b1 + 4.0, b2 - 4.0, 0.38], [b2 - 3.6, b2 - 1.7, 0.5]] as const) {
        const [x0, x1] = [X(b), X(a)].sort((q, r) => q - r) as [number, number];
        block(m, "equipment", x0, x1, y0, BOTTOM + 0.01, -1.12, 1.12);
      }
    });
  });
}

// --- the train ----------------------------------------------------------------------------------

export interface M8171Slot {
  car: M8171Car;
  number: string;
  lo: number;
  hi: number;
  turned: boolean;
}

/** The car's +X end (tip or front wall) behind its +X coupling plane. */
const frontOffset = (car: M8171Car): number => (car === "endCar" ? M8171_REACH : M8171_GAP);

/**
 * The train of `n` (3 .. 5) cars front to back, centred on x = 0: an end car (2Mt) at
 * each end, the rear one turned, middle cars between (Prague's set 2Mt-4Mt-3Mt-4Mt-2Mt).
 * The numbers are illustrative: 3101 and 3102 the end cars, the middle cars from 3349.
 */
export function m8171Train(n: number): M8171Slot[] {
  const cars: M8171Car[] = ["endCar", ...Array<M8171Car>(n - 2).fill("middleCar"), "endCar"];
  const total = cars.reduce((t, car) => t + M8171_LENGTH[car], 0);
  let hi = total / 2;
  return cars.map((car, i) => {
    const lo = hi - M8171_LENGTH[car];
    const number = car === "endCar" ? (i === 0 ? "3101" : "3102") : String(3348 + i);
    const out = { car, number, lo, hi, turned: i === n - 1 };
    hi = lo;
    return out;
  });
}

/** The cover round the couplers between two cars (z, y): the cars have no gangway. */
const COUPLER_COVER: Array<[number, number]> = [[-0.2, 0.72], [0.2, 0.72], [0.2, 0.98], [-0.2, 0.98]];
const MAX_BEND_DEG = 12;

function trainJoints(slots: readonly M8171Slot[]): CoupledJoint[] {
  return slots.slice(0, -1).map((s) => ({ front: s.lo + M8171_GAP, rear: s.lo - M8171_GAP, profile: COUPLER_COVER }));
}

/** The car's X(t) for a slot (unturned: the turned car is mirrored about its centre). */
const slotX = (slot: M8171Slot) => {
  const cx = (slot.lo + slot.hi) / 2;
  return (t: number) => cx + M8171_LENGTH[slot.car] / 2 - frontOffset(slot.car) - t;
};

function train(n: number): MeshBuilder {
  const slots = m8171Train(n);
  const coach = new Coach(M8171_PALETTE, 0);
  const m = coach.m;
  const draws = slots.map((slot, k) => () =>
    m.scope(`car ${k + 1}`, () => {
      const draw = () => drawCar(coach, slot.car, slotX(slot), slot.number);
      if (slot.turned) m.turned((slot.lo + slot.hi) / 2, draw);
      else draw();
    }),
  );
  coupledTrain(m, draws, slots.slice(0, -1).map((s) => s.lo), COUPLER_Y, trainJoints(slots), MAX_BEND_DEG);
  return m;
}

export function pragueMetro8171m(params?: ParamValues): MeshBuilder {
  const p = resolveParams(M8171_PARAMS, params);
  const unit = p.unit as M8171Unit;
  if (unit === "train") return train(Number(p.cars));
  const coach = new Coach(M8171_PALETTE, 0);
  const L = M8171_LENGTH[unit];
  drawCar(coach, unit, (t) => L / 2 - frontOffset(unit) - t, M8171_NUMBERS[unit]);
  return coach.m;
}

// --- distant view ---------------------------------------------------------------------------

/** The distant model's budget: 100 triangles a car, 300 at most. */
export const M8171_LOD = 300;

/**
 * The end car's front for distant views: the cab face's profile on four rows (the skirt,
 * the upright face's head, the roof rounding's middle, the crown), its corners rounded 0.3 m,
 * the white bumper under the hood's silver, the windscreen as glass. Drawn by hand rather
 * than from the face (cabFaceLod), whose rows follow every edge of the body's section and
 * would leave the side windows no share of the 100 triangles.
 */
function lodFront(X: (t: number) => number): UnitBody["front"] {
  return {
    tip: [[BOTTOM, X(0.03)], [3.3, X(0)], [3.56, X(0.11)], [M8171_HEIGHT, X(DJOIN)]],
    setback: [[BOTTOM, 0.28], [M8171_HEIGHT, 0.3]],
    paint: [[BOTTOM, 1.47, "white"], [1.47, M8171_HEIGHT, "hood"]],
    windows: [{ u: [-1.08, 1.08], y: [2.17, 3.3], mat: LOD_GLASS }],
  };
}

function carLod(car: M8171Car, X: (t: number) => number, cx: number, turned: boolean, section: number | undefined, inside: { front: boolean; rear: boolean }): { body: UnitBody; parts: LodPart[] } {
  const end = car === "endCar";
  const T = (x: number) => (turned ? 2 * cx - x : x);
  const lay = m8171Layout(car);
  // the lower red line, the thin white rule and the light band left out (the upper red line runs to the shoulder): the windows first
  const side: LodBand[] = [[BOTTOM, LOWER_RED[1], "white"], [LOWER_RED[1], UPPER_RED[0], "grey"], [UPPER_RED[0], SHOULDER, "red"], [SHOULDER, M8171_HEIGHT, "roof"]];
  const hw: Array<readonly [number, number]> = [[BOTTOM, W], [SHOULDER, W * 0.996], [M8171_HEIGHT, 0.75]];
  const flat = (t: number, hidden: boolean) => ({ tip: [[BOTTOM, X(t)]] as Array<readonly [number, number]>, ...(hidden ? { hidden: true } : {}) });
  // the end car's face takes its share of the 100 triangles: only its three large windows a side
  const boxes = lay.windows.filter(([a, b]) => !end || b - a > 1).map(([a, b]) => ({ x0: X(b), x1: X(a), y0: WIN[0], y1: WIN[1] }));
  let body: UnitBody = {
    y0: BOTTOM,
    hw,
    side,
    roof: "roof",
    front: end ? lodFront(X) : flat(0, inside.front),
    rear: flat(BODY[car], inside.rear),
    windows: sideGlass(boxes, end ? 3 : 0.6),
    ...(section !== undefined ? { section } : {}),
  };
  if (turned) body = turnBody(body, cx);
  const bogies = lay.bogies.map((t) => [T(X(t)), METRO_WHEELBASE / 2 + METRO_WHEEL_R + 0.2, ...(section !== undefined ? [section] : [])] as const);
  const parts = bogieParts(bogies as unknown as ReadonlyArray<readonly [number, number, number?]>, BOTTOM).map((part) => (!end && section !== undefined ? { ...part, optional: 5 } : part));
  return { body, parts };
}

/**
 * The 81-71M for distant views (lodUnits.ts): the body's section and paint bands, the
 * side windows, the end car's cab face (its profile, plan, paint and windscreen) and the
 * kink's lowered bands behind it, the bogies. A train keeps the full model's sections,
 * 100 triangles a car, 300 at most.
 */
export function pragueMetro8171mLod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(M8171_PARAMS, params);
  const unit = p.unit as M8171Unit;
  if (unit !== "train") {
    const L = M8171_LENGTH[unit];
    const { body, parts } = carLod(unit, (t) => L / 2 - frontOffset(unit) - t, 0, false, undefined, { front: false, rear: false });
    return fitUnit({ palette: M8171_PALETTE, bodies: [body], parts }, 100);
  }
  const slots = m8171Train(Number(p.cars));
  const n = slots.length;
  const built = slots.map((slot, k) => carLod(slot.car, slotX(slot), (slot.lo + slot.hi) / 2, slot.turned, k, slot.turned ? { front: false, rear: k > 0 } : { front: k > 0, rear: k < n - 1 }));
  const joints = trainJoints(slots);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: joints.map((j, i) => ({ sections: [i, i + 1] as [number, number], front: j.front, rear: j.rear, profile: j.profile })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: M8171_PALETTE, bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(M8171_LOD, 100 * n));
}

// --- what the game needs ----------------------------------------------------------------------

/**
 * Every car is motored, four 110 kW motors (440 kW); 32 t the end car (2Mt), 31 t a
 * middle car; 80 km/h permitted (90 km/h design). No published acceleration.
 */
const WEIGHT: Record<M8171Car, number> = { endCar: 32, middleCar: 31 };
const POWER = 440;

function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [{ params: { unit: "middleCar" }, weight: WEIGHT.middleCar, power: POWER }];
  for (const n of M8171_CARS) variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" }, weight: 2 * WEIGHT.endCar + (n - 2) * WEIGHT.middleCar, power: n * POWER });
  return { weight: WEIGHT.endCar, power: POWER, maxspeed: 80, accel: null, variants };
}

export const PRAGUE_METRO_8171M_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-prague-metro-81-71m",
  game: game(),
  title: "Prague Metro 81-71M",
  build: pragueMetro8171m,
  buildLod: pragueMetro8171mLod,
  lodTriangles: M8171_LOD,
  params: M8171_PARAMS,
  catalog: PRAGUE_8171M_CATALOG,
  references: "prague-metro-81-71m",
};

