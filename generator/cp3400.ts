// CP series 3400 (UME 3400; Bombardier - Siemens, 2002 - 2004): the four-car articulated 25 kV 50 Hz
// electric unit of the Porto suburban lines (Aveiro, Braga, Guimaraes, Marco de Canaveses), on the
// Iberian broad gauge (1,668 mm). The four cars stand on five bogies: a trailer bogie under each cab and
// a motor bogie shared under every joint (2'(Bo)'(Bo)'(Bo)'2'). Drawn on the series kit (shinkansen.ts)
// with its own cab face (seriesCab.ts).
//
// One design `proc-vehicle-cp-3400`: the end car with the cab (the default), an intermediate car with
// the pantograph, or the whole unit (3 or 4 cars); one livery, CP Porto's yellow and grey: the yellow cab
// round a black mask, the grey side with a black window band, yellow over the cars' ends and round
// the doors, a red lens split over the two leaves of every door.
//
// Published figures (assets/cp-3400/SOURCES.md): 66.8 m for four cars and 82.12 m for five, so an
// intermediate car is 15.32 m and an end car 18.08 m; 15.06 m between an end car's bogies; 3,122 mm wide
// (drawn 3.06 m, inside the 3.1 m gauge), 3,946 mm high, wheels 850 mm, 116 t, 1,400 kW, 140 km/h, doors 1,400 mm
// clear, two a side on every car, 615 places. The layout along the side is measured on
// photo-suburbano-ovar-porto by a projective fit over the joints; the face on photo-cp-class-3400-porto-campanha
// (about 345 px/m upright, 245 px/m across, in a crop at twice its size). See docs/models/cp-3400.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";

/** Coupling plane to joint, joint to joint. */
export const CP3400_END_LENGTH = 18.08;
export const CP3400_MID_LENGTH = 15.32;
/** The coupling plane ahead of the bumper; where the face meets the body, behind the bumper. */
const REACH = 0.12;
const JOIN = 1.3;
/** The kit's coupling gap at a joint. */
const GAP = 0.25;
export const CP3400_W = 1.53;
/** Shoulder, crown, the crown over the cab; the sole bar's foot and head, the belly. */
const S = 3.3;
const C = 3.72;
const CAB_C = 3.46;
const [B, A, Y] = [0.42, 0.67, 0.76];
/** The black window band, the roof fairings' top. */
const BAND: readonly [number, number] = [1.53, 2.6];
const TOP = 3.946;

/** d behind the coupling plane to d behind the end car's body front; d behind a joint to d behind an intermediate body's front. */
const E = (d: number) => +(d - REACH - JOIN).toFixed(3);
const M = (d: number) => +(d - GAP).toFixed(3);
const END_BODY = CP3400_END_LENGTH - REACH - JOIN - GAP;
const MID_BODY = CP3400_MID_LENGTH - 2 * GAP;

/** The face's centre line [y, d behind the bumper]: the dark bumper, the yellow ridge, the face raked about 28 degrees, rolling into the cab's roof. */
const PROFILE: Pt[] = [
  [0.3, 0.2], [0.42, 0.07], [0.6, 0], [1.2, 0], [1.34, 0.03], [1.42, 0.1], [1.8, 0.24], [2.12, 0.38], [2.6, 0.62], [3.0, 0.83], [3.24, 0.98], [3.38, 1.12], [CAB_C, JOIN],
];
const FACE_ROWS = [...new Set([...PROFILE.map(([y]) => y), 0.87, 1.6, 2.36, 2.85, 2.95, 3.12, 3.31])].sort((a, b) => a - b);
const mirror = (half: readonly Pt[]): Pt[] => [...half.map(([l, y]): Pt => [-l, y]).reverse(), ...half].reverse();
const flip = (sd: number, pts: readonly Pt[]): Pt[] => pts.map(([l, y]): Pt => [sd * l, y]);
const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];

/** The black mask holding the display, the windscreen, the emblem and the tail lamps: narrow at its foot, widest at the windscreen's head. */
const MASK = mirror([[0, 1.4], [0.8, 1.4], [0.93, 1.46], [1.03, 1.7], [1.16, 2.1], [1.25, 2.6], [1.29, 3.0], [1.24, 3.18], [1.1, 3.27], [0, 3.31]]);
const GLASS = mirror([[0, 2.13], [0.98, 2.13], [1.05, 2.19], [1.16, 2.85], [1.12, 2.91], [0, 2.91]]);
/** The head lamps' glazed corners, the upper inner edge slanting down beside the mask. */
const LAMP: Pt[] = [[1.04, 1.37], [1.5, 1.37], [1.52, 1.83], [1.34, 1.82], [1.18, 1.68]];

/**
 * CP's emblem, 1.7 h wide and h tall about (0, 0): a round C whose lower arm runs into the foot of a round
 * P, as convex quads [u, v] of one stroke, u to the reader's right.
 */
const emblem = (h: number): Pt[][] => {
  const [r, t] = [h * 0.36, h * 0.17], out: Pt[][] = [];
  const arc = (cu: number, cv: number, a0: number, a1: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const [a, e] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n].map((x) => (x * Math.PI) / 180) as [number, number];
      const q = (k: number, x: number): Pt => [cu + k * Math.cos(x), cv + k * Math.sin(x)];
      out.push([q(r - t, a), q(r, a), q(r, e), q(r - t, e)]);
    }
  };
  const bar = (u0: number, u1: number, v0: number, v1: number) => out.push([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  const [c0, p0, v] = [-0.45 * h, 0.45 * h, 0.14 * h];
  // the C: its round back and two arms
  arc(c0, v, 90, 270, 6);
  bar(c0, -0.12 * h, v + r - t, v + r);
  bar(c0, 0.1 * h, v - r, v - r + t);
  // the P: its arm, its bowl, the return and the stem down below the line
  bar(0.1 * h, p0, v + r - t, v + r);
  arc(p0, v, -90, 90, 6);
  bar(0.1 * h + t, p0, v - r, v - r + t);
  bar(0.1 * h, 0.1 * h + t, -0.5 * h, v + r - t);
  return out;
};

export const CP3400_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 0.95, reach: REACH, first: 5.0, roofFrom: CAB_C + 1, bulge: 0.12, tolerance: 0.03, cols: [5, 4, 1, 1],
  profile: PROFILE,
  corner: [[0.3, 0.35], [1.2, 0.36], [1.42, 0.38], [2.12, 0.42], [3.0, 0.42], [3.3, 0.36], [CAB_C, 0.1]],
  // each corner reaching the full width ahead of the join, so that no face lies in the end wall's plane under the shoulder
  cornerDepth: [[0.3, 0.45], [1.2, 0.5], [2.12, 0.5], [2.6, 0.45], [3.0, 0.38], [3.24, 0.25], [3.31, 0.17], [CAB_C, 0.01]],
  rows: FACE_ROWS,
  bands: () => [[0, 0.87, "skirtG"], [0.87, 9, "yellow"]],
  wrap: true,
  lodGlass: { hw: 1.1, y: [1.45, 3.25] },
  fields: [
    { mat: "mask", pts: MASK },
    { mat: "cabGlass", pts: GLASS },
    { mat: "lampPod", pts: LAMP },
    { mat: "lampPod", pts: flip(-1, LAMP).reverse() },
  ],
  masks: [
    // the coupler's recess, open down into the bumper
    { lat: [-0.8, 0.8], y: [0.5, 1.29], r: 0.06, mat: "recess" },
    // the louvred intakes either side of it
    { lat: [0.86, 1.36], y: [0.89, 1.2], r: 0.02, mat: "skirtG" },
    { lat: [-1.36, -0.86], y: [0.89, 1.2], r: 0.02, mat: "skirtG" },
  ],
  panes: [{ lat: [-0.8, 0.8], y: [2.98, 3.17], r: 0.02, mat: "display" }],
  decals: [
    ...[1, -1].flatMap((sd) => [0, 1, 2, 3].map((i) => {
      const y = 0.93 + i * 0.065;
      return { mat: "slat", pts: sd > 0 ? box(0.9, 1.32, y, y + 0.03) : box(-1.32, -0.9, y, y + 0.03), fine: 2 };
    })),
    // the emblem on the mask, leaning with its lettering
    ...emblem(0.24).map((q) => ({ mat: "white", pts: q.map(([u, v]): Pt => [-0.68 + u + 0.2 * v, 1.93 + v]), fine: 1 })),
  ],
  lamps: [1, -1].flatMap((sd) => [
    [sd * 1.23, 1.52, 0.11, "lampHead"], [sd * 1.34, 1.69, 0.06, "lampAmber"], [sd * 0.76, 1.54, 0.075, "lampRed"],
  ] as const),
  // the running number on the mask, under the windscreen
  number: { lat: 0.28, y: 1.86, h: 0.15, mat: "white" },
  wipers: [[[0.12, 2.09], [-0.86, 2.4]]],
};

/** A double door centred at d, its 0.75 m leaves parting. */
const door = (d: number): Array<readonly [number, number, number]> => [[+(d - 0.75).toFixed(3), d, -1], [d, +(d + 0.75).toFixed(3), 1]];
/** The door centres: 3.1 m from every joint, on the end car also 5.9 m behind the coupling plane. */
export const CP3400_END_DOORS = [5.9, CP3400_END_LENGTH - 3.1] as const;
export const CP3400_MID_DOORS = [3.1, CP3400_MID_LENGTH - 3.1] as const;
/** The panes between two doors, four to the black band. */
const between = (a: number, e: number): Array<readonly [number, number]> => {
  const [d0, d1, n] = [a + 0.98, e - 0.98, 4], p = (d1 - d0) / n;
  return Array.from({ length: n }, (_, i) => [+(d0 + i * p + 0.03).toFixed(3), +(d0 + (i + 1) * p - 0.03).toFixed(3)] as const);
};
const [E1, E2] = [E(CP3400_END_DOORS[0]), E(CP3400_END_DOORS[1])];
const [M1, M2] = [M(CP3400_MID_DOORS[0]), M(CP3400_MID_DOORS[1])];
/** The yellow round a door reaches this far from its centre. */
const ZONE = 0.93;
/** The cab's yellow ends here, behind the bumper; the first pane starts there. */
const CAB_END = 2.78;
const END: SeriesLayout = { doors: [...door(E1), ...door(E2)], windows: [[CAB_END - JOIN + 0.06, E1 - ZONE - 0.05], ...between(E1, E2), [E2 + ZONE + 0.05, END_BODY - 0.1]] };
const MIDDLE: SeriesLayout = { doors: [...door(M1), ...door(M2)], windows: [[0.1, M1 - ZONE - 0.05], ...between(M1, M2), [M2 + ZONE + 0.05, MID_BODY - 0.1]] };

/** Yellow over the window band toward a car's end [a, e] and round the door at d (the body's own frame, clear of the leaves). */
const over = (a: number, e: number) => ({ mat: "yellow", pts: box(a, e, BAND[1], S - 0.005) });
const frames = (d: number) => [
  { mat: "yellow", pts: box(d - ZONE, d - 0.76, Y + 0.02, BAND[1]) },
  { mat: "yellow", pts: box(d + 0.76, d + ZONE, Y + 0.02, BAND[1]) },
];
const header = (d: number) => [
  { mat: "yellow", pts: box(d - 0.76, d + 0.76, 2.87, S - 0.005) },
  { mat: "yellow", pts: box(d - ZONE, d - 0.76, BAND[1], S - 0.005) },
  { mat: "yellow", pts: box(d + 0.76, d + ZONE, BAND[1], S - 0.005) },
];
const SIDE_FIELDS = {
  end: [over(CAB_END - JOIN, E1 - ZONE), ...frames(E1), ...header(E1), ...frames(E2), ...header(E2), over(E2 + ZONE, END_BODY - 0.02)],
  middle: [over(0.02, M1 - ZONE), ...frames(M1), ...header(M1), ...frames(M2), ...header(M2), over(M2 + ZONE, MID_BODY - 0.02)],
};

/** Half an ellipse standing on the leaves' meeting edge: centre height, half height, reach across the leaf. */
const halfLens = (cy: number, h: number, w: number): Pt[] => Array.from({ length: 11 }, (_, i): Pt => {
  const a = -Math.PI / 2 + (i * Math.PI) / 10;
  return [0.02 + w * Math.cos(a), cy + h * Math.sin(a)];
});

const LIVERY: ShinkansenLivery = {
  title: "CP Porto", number: "3412",
  palette: {
    yellow: c("#f5b81c", 0.35), grey: c("#9b9fa5", 0.4), band: c("#1d2226", 0.25), red: c("#c4202b", 0.35), white: c("#f4f4f1", 0.4),
    roofG: c("#5f656c", 0.6), fairing: c("#565c63", 0.6), fairingD: c("#33383d", 0.7), skirtG: c("#434a53", 0.65), recess: c("#15171a", 0.8),
    mask: c("#26292d", 0.3), slat: c("#22262b", 0.6), lampPod: c("#23282d", 0.15), cabMask: c("#26292d", 0.3), couplerG: c("#6d6f6c", 0.5),
    display: { color: "#1b1d1f", metallic: 0.2, roughness: 0.15, glass: true }, sideGlass: { color: "#2b333b", metallic: 0.3, roughness: 0.08, glass: true },
    lampRed: { color: "#b3261e", metallic: 0, roughness: 0.2, lamp: { role: "tail" as const } }, lampAmber: c("#c9713a", 0.25), ink: c("#34383d", 0.5),
  },
  // yellow over the shoulder: the end wall there meets the yellow cab roof in one plane
  bands: [[0, A, "skirtG"], [A, BAND[0], "grey"], [BAND[0], BAND[1], "band"], [BAND[1], S, "grey"], [S, 9, "yellow"]],
  doors: [[0, 9, "yellow"]], roof: "roofG", skirt: "skirtG",
  // the red lens split along the meeting edge: the half toward the car's middle stands higher
  leafShapes: [
    { mat: "red", inner: true, pts: halfLens(2.1, 0.72, 0.5) },
    { mat: "red", inner: false, pts: halfLens(1.6, 0.72, 0.58) },
  ],
  endSweeps: [
    // the yellow cab, then the black field of the cab's side window: raked ahead, its lower rear corner cut
    { mat: "yellow", front: [[A, -9], [S, -9]], back: [[A, CAB_END], [S, CAB_END]] },
    { mat: "mask", front: [[1.87, 0.98], [2.45, 1.06], [2.75, 1.18], [2.95, 1.42]], back: [[1.87, 1.85], [2.3, 2.3], [2.95, 2.3]] },
    // the narrow drop window in it
    { mat: "sideGlass", front: [[2.0, 1.55], [2.84, 1.55]], back: [[2.0, 1.88], [2.84, 1.88]] },
  ],
  sideFields: SIDE_FIELDS,
  // the distant model: grey under the window band, yellow over it, and the yellow cab
  lodSides: [[0, BAND[0], "grey"], [BAND[0], 9, "yellow"]],
  lodSideFields: { end: [{ d: [0, CAB_END], bands: [[0, 9, "yellow"]] }] },
};

/** The roof fairings, the coupler and the mirrors, the lines over the doors, the steps and the underfloor. */
function cpFittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const L = car.length;
  const at = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("roof equipment", () => {
    // the air conditioning's fairing with its sloping ends, a louvre in each side; low cable ducts beside it
    const [f0, f1] = car.end ? [E(4.3), E(12.6)] : [M(0.55), M(8.3)];
    const [x0, x1] = [Math.min(X(f0), X(f1)), Math.max(X(f0), X(f1))];
    const ring = (a: number, e: number, hw: number): Array<[number, number]> => [[a, -hw], [a, hw], [e, hw], [e, -hw]];
    m.loft("fairing", ring(x0, x1, 1.12), S + 0.24, ring(x0 + 0.7, x1 - 0.35, 0.92), TOP);
    for (let i = 0; i < 3; i++) at("fairingD", f1 - 2.2 + i * 0.5, f1 - 1.8 + i * 0.5, TOP - 0.05, TOP + 0.012, -0.8, 0.8);
    if (car.end) for (const sd of [1, -1]) at("fairingD", f1 + 0.4, L - 0.3, C - 0.12, C + 0.06, sd > 0 ? 0.55 : -0.8, sd > 0 ? 0.8 : -0.55);
    // the radio aerial behind the cab
    if (car.end) at("fairingD", 0.95, 1.2, C - 0.1, C + 0.1, -0.06, 0.06);
  });
  const doors = car.end ? [E1, E2] : [M1, M2];
  m.scope("door rails", () => {
    for (const d of doors) for (const sd of [1, -1]) sidePanel(m, b, X, sd, "ink", d - 0.88, d + 0.88, 2.885, 2.925, 0.03, 0.026);
  });
  m.scope("door steps", () => {
    for (const d of doors) for (const sd of [1, -1]) at("skirtG", d - 0.8, d + 0.8, 0.56, 0.745, sd > 0 ? 1.3 : -CP3400_W - 0.012, sd > 0 ? CP3400_W + 0.012 : -1.3);
  });
  m.scope("underfloor", () => {
    if (car.end) at("under", E(5.3), E(15.0), 0.3, B + 0.1, -1.1, 1.1);
    else at("under", M(2.4), M(CP3400_MID_LENGTH - 2.4), 0.3, B + 0.1, -1.1, 1.1);
  });
  if (!car.end) return;
  m.scope("coupler head", () => {
    // the automatic coupler's box in its recess
    const tip = X(-JOIN), k = Math.sign(tip - X(0));
    const out = (mat: string, a: number, e: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(tip + k * a, tip + k * e), Math.max(tip + k * a, tip + k * e), y0, y1, z0, z1);
    out("couplerG", -0.35, REACH, 0.88, 1.16, -0.36, 0.36);
    out("recess", REACH - 0.01, REACH + 0.004, 0.94, 1.1, 0.03, 0.2);
  });
  m.scope("emblem", () => {
    // CP's emblem on the grey under the first pane, reading left to right on both sides
    const d0 = (CAB_END + 4.85) / 2 - JOIN, dir = Math.sign(X(0) - X(1));
    for (const sd of [1, -1]) {
      const tris = emblem(0.52).flatMap((q) => [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!]).map(([u, v]): Pt => [d0 - dir * sd * u, 1.14 + v]);
      sideDecal(m, b, X, sd, "ink", tris, 0.006);
    }
  });
  m.scope("mirrors", () => {
    for (const sd of [1, -1]) {
      sidePanel(m, b, X, sd, "lampPod", 1.34 - JOIN, 1.5 - JOIN, 2.12, 2.66, 0.03, 0.03);
      // the window's front pillar over the seam between the face and the body
      sidePanel(m, b, X, sd, "mask", -0.07, 0.03, 1.88, 2.76, 0.02, 0.04);
    }
  });
}

export const CP3400: ShinkansenSeries = {
  endLength: CP3400_END_LENGTH, midLength: CP3400_MID_LENGTH, W: CP3400_W, Y, S, C, lean: 0.985, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CP3400_FACE,
  // the roof rising from the yellow cab to its full height behind it
  endCrown: [[0, CAB_C], [0.12, CAB_C + 0.02], [0.8, C - 0.03], [1.2, C]],
  windows: [BAND], windowW: 1.7, pitch: 1.77, windowFrameMat: "band",
  door: [0.84, 2.86, 1.54, 2.6], doorW: 1.5, doorGlassW: 0.3,
  layout: { end: END, middle: MIDDLE },
  // the trailer bogie 15.06 m ahead of the joint, the motor bogies under the joints
  jacobs: true, bogieCentres: 15.06, wheelR: 0.425, wheelbase: 2.2,
  // the unit's one pantograph, on the second car behind its fairing
  onePantograph: true, pantographKneeForward: true, pantographAt: M(10.7),
  lodRoof: { d: [4.2, 12.5], hw: 1.0, y: [C - 0.06, TOP], mat: "fairing" },
  lodMiddleRoofBlocks: [{ d: [M(0.55), M(8.3)], hw: 1.0, y: [C - 0.06, TOP], mat: "fairing" }],
  fittings: cpFittings,
  numberAt: [0, 1.1, 0.07],
  cars: [4], minCars: 3,
  liveries: { cpPorto: LIVERY },
  // 116 t and 1,400 kW for the four cars; the kit counts the power by the car
  weight: { end: 32, middle: 26 }, power: 350, maxspeed: 140,
};

const P = seriesParams(CP3400);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function cp3400(v?: ParamValues): MeshBuilder { return buildSeries(CP3400, P, v); }
export function cp3400Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(CP3400, P, v); }

export const CP3400_DESIGNS: ProceduralDesign[] = [seriesDesign("proc-vehicle-cp-3400", "CP 3400", CP3400, P, cp3400, cp3400Lod, "cp-3400", "uic")];
