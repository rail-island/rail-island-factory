// The CD classes 840 and 841 "RegioSpider": the Stadler Regio-Shuttle RS1 single diesel railcars of
// Czech Railways (Stadler, 2011 - 2013; 16 class 840 for the Liberec region's mountain lines, 17 class
// 841 for the Vysocina region). The body is the RS1's, drawn by the DB 650's builder (deBr650.ts: the
// cab face's profile and plan, the windscreen surround, the trapezoid window bands, the doors, the
// roof units and exhausts); what differs on the Czech units comes from their photographs: the big
// rectangular buffer heads on the grey buffer beam that stands out of the face's foot over a yellow
// plough, the windscreen surround's head plain black (the destination display sits behind the glass),
// the number above the grille and the CD emblem on the right, and the CD paint by Najbrt - light blue,
// a dark blue band under the windows round the whole car and across the face under the lamps, white
// below, a white roof, the dark blue doors carried up over the cant. Matched to the photographs and
// figures in assets/cd-841/ (SOURCES.md). See docs/models/cd-841.md.
//
// Heights over the rail. On the face, lat across it (viewer's right positive); elsewhere d behind the
// body's front end (the face's join, JOIN behind the tip), as in deBr650.ts.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c } from "./seriesHelpers.ts";
import { crownPane, sideAt, sideLettering, type SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";
import { CD_EMBLEM, triangulate } from "./cdLogo.ts";
import { BR650, BR650_FACE, br650Fittings, DOOR_1 } from "./deBr650.ts";

/** The face's join behind its tip and the body between the joins (deBr650.ts). */
const JOIN = BR650_FACE.dJoin;
const L = 24.2 - 2 * JOIN;

/** A rectangle [lat0, lat1] x [y0, y1]. */
const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];

/**
 * The CD emblem on the face right of the grille (photo-840-010-tanvald-1, 240 px/m from the lamps'
 * 1.8 m): 0.17 m high, its left edge 0.33 m right of the centre line, its foot 1.57 m over the rail.
 * Laid triangle by triangle (a decal is a convex polygon).
 */
const EMBLEM_H = 0.17;
const EMBLEM_AT: Pt = [0.33, 1.57];
const EMBLEM: Pt[][] = CD_EMBLEM.flatMap((poly) => {
  const idx = triangulate(poly);
  const out: Pt[][] = [];
  for (let k = 0; k < idx.length; k += 3)
    out.push([idx[k]!, idx[k + 1]!, idx[k + 2]!].map((i): Pt => [EMBLEM_AT[0] + poly[i]![0] * EMBLEM_H, EMBLEM_AT[1] + poly[i]![1] * EMBLEM_H]));
  return out;
});

/** The grille left of the centre (as the DB 650's): its four slots. */
const GRILLE = { lat: [-0.64, -0.2] as const, y: [1.55, 1.72] as const };

/** The grille's four slots, the small lamps under the headlights and the CD emblem: on every CD unit's face. */
const FACE_MARKS = [
  ...[0, 1, 2, 3].map((k) => ({ mat: "black", pts: box(GRILLE.lat[0], GRILLE.lat[1], GRILLE.y[0] + k * 0.045, GRILLE.y[0] + 0.03 + k * 0.045), fine: 1 })),
  ...[1, -1].map((sd) => ({ mat: "lampHead", pts: box(sd * 0.9 - 0.09, sd * 0.9 + 0.09, 1.49, 1.56), fine: 1 })),
  ...EMBLEM.map((pts) => ({ mat: "emblem", pts, fine: 1 })),
];

/** The face of the Czech units: the RS1's, with the CD fittings and paint (photos 840 010, 841 015, 841 005). */
export const CD841_FACE: SeriesCabFace = {
  ...BR650_FACE,
  // no DB logo ground
  fields: [],
  decals: [
    // the black head of the windscreen surround: no display there (it sits behind the glass)
    { mat: "black", pts: box(-0.86, 0.86, 3.28, 3.45), fine: 2 },
    // the grey buffer beam's upper part, set into the face's foot between its white corners, under the dark blue band
    { mat: "beam", pts: [[-0.98, 0.52], [0.98, 0.52], [0.98, 1.2], [-0.98, 1.2]], fine: 1 },
    ...FACE_MARKS,
  ],
  // the running number over the grille, white (840 010-3: 0.11 m letters from 0.68 m left of the centre)
  number: { lat: -0.68, y: 1.75, h: 0.1, mat: "faceNo" },
};

/**
 * The face of the second-hand class 841.2 (ex Hohenzollerische Landesbahn, photos 841 201, 841 216):
 * the RS1's as delivered to Germany - the destination display in the head of the windscreen surround,
 * the coupler's recess between the buffers - with the CD number and emblem.
 */
export const CD841_2_FACE: SeriesCabFace = {
  ...BR650_FACE,
  fields: [],
  decals: [
    { mat: "display", pts: box(-0.86, 0.86, 3.28, 3.45), fine: 2 },
    { mat: "recess", pts: [[-0.62, 0.62], [0.62, 0.62], [0.62, 0.98], [-0.62, 0.98]], fine: 1 },
    ...FACE_MARKS,
  ],
  number: { lat: -0.68, y: 1.75, h: 0.1, mat: "faceNo" },
};

const NAJBRT_BLUE = "#2b8bd6";
const NAJBRT_DARK = "#1f3f8c";
const WHITE = "#f1f2f2";

/**
 * CD's paint by Najbrt as the RegioSpiders wear it: light blue from the dark blue band (1.22 - 1.47 m,
 * just under the window sills) to the cant, white below and on the roof; the doors dark blue, the
 * colour carried up over the door to the roof; the face light blue from the band to the windscreen's
 * head, white over it.
 */
function najbrt(title: string, number: string): ShinkansenLivery {
  return {
    title, number,
    palette: {
      black: c("#141618", 0.3), recess: c("#3a3d40", 0.6), slat: c("#5c6064", 0.5), display: { color: "#1b1d1f", metallic: 0.2, roughness: 0.15, glass: true },
      roofBox: c("#e9eaea", 0.45), grille: c("#2e3134", 0.7), exhaustPipe: c("#2b2c2e", 0.6),
      blue: c(NAJBRT_BLUE, 0.4), dkBlue: c(NAJBRT_DARK, 0.4), white: c(WHITE, 0.4), roofW: c("#e6e8e8", 0.5),
      beam: c("#43484c", 0.6), underframe: c("#3f4347", 0.7), steel: c("#55595d", 0.5), plough: c("#f2c200", 0.45), faceNo: c("#f4f4f2"), emblem: c("#f4f4f2"), lettering: c(NAJBRT_DARK, 0.4),
    },
    bands: [[0, 1.22, "white"], [1.22, 1.47, "dkBlue"], [1.47, 9, "blue"]],
    front: [[0, 1.22, "white"], [1.22, 1.47, "dkBlue"], [1.47, 3.47, "blue"], [3.47, 9, "white"]],
    doors: [[0, 9, "dkBlue"]], overDoors: [[3.2, 3.3, "dkBlue"]],
    roof: "roofW", skirt: "white",
  };
}

const HZL_RED = "#c4122f";
const HZL_CREAM = "#efe4c3";
/**
 * The red wedges framing the door bays (photo 841 216), d behind the body's front end: the end section's
 * red behind a diagonal from the cant (2.4 m) to the window sill (3.65 m), upright below it; the middle
 * section's red ahead of a diagonal from the cant at the window's front edge (6.3 m) back to 8.0 m at the
 * red skirt band. Below the sills they are sweeps; from the sills up side fields under the window frames
 * (a sweep there would lie in the frames' plane).
 */
const SILL = 1.65;
const midEdge = (y: number): number => 8.0 - ((y - 0.95) * 1.7) / 2.35;
const HZL_END_EDGE: Pt[] = [[0.95, JOIN + 3.65], [SILL, JOIN + 3.65]];
const HZL_MID_EDGE: Pt[] = [[0.95, JOIN + midEdge(0.95)], [SILL, JOIN + midEdge(SILL)]];
const HZL_UPPER: Pt[][] = [
  [[3.65, SILL], [DOOR_1 - 0.79, SILL], [DOOR_1 - 0.79, 3.3], [2.4, 3.3]],
  [[DOOR_1 + 0.79, SILL], [midEdge(SILL), SILL], [midEdge(3.3), 3.3], [DOOR_1 + 0.79, 3.3]],
];

/**
 * The class 841.2's paint, kept from the Hohenzollerische Landesbahn with CD's lettering: cream, a red
 * skirt band up to 0.95 m, red wedges framing each door bay (the doors red, the red carried over the
 * roof), the face cream over a red apron; the CD emblem in dark blue.
 */
function hzl(title: string, number: string): ShinkansenLivery {
  const flip = (pts: Pt[]): Pt[] => pts.map(([y, d]): Pt => [y, 24.2 - d]);
  const up = (d: number): Pt[] => [[0.9, d], [SILL, d]];
  return {
    title, number,
    palette: {
      black: c("#141618", 0.3), recess: c("#3a3d40", 0.6), slat: c("#5c6064", 0.5), display: { color: "#1b1d1f", metallic: 0.2, roughness: 0.15, glass: true },
      roofBox: c("#e4ddc6", 0.45), grille: c("#2e3134", 0.7), exhaustPipe: c("#2b2c2e", 0.6),
      red: c(HZL_RED, 0.4), cream: c(HZL_CREAM, 0.4), roofC: c("#e2dbc4", 0.5),
      underframe: c(HZL_CREAM, 0.45), steel: c("#2f3235", 0.6), faceNo: c("#1d2024"), emblem: c("#1f3f8c", 0.4), lettering: c("#1d2024"),
    },
    bands: [[0, 0.95, "red"], [0.95, 9, "cream"]],
    front: [[0, 1.0, "red"], [1.0, 9, "cream"]],
    doors: [[0, 9, "red"]], overDoors: [[3.2, 3.3, "red"]],
    roof: "roofC", skirt: "red",
    endSweeps: [
      // the front door bay: the end section's red wedge to the door, the middle section's behind it
      { mat: "red", front: HZL_END_EDGE, back: up(JOIN + DOOR_1 - 0.79), top: SILL },
      { mat: "red", front: up(JOIN + DOOR_1 + 0.79), back: HZL_MID_EDGE, top: SILL },
      // the rear door bay, mirrored about the car's middle
      { mat: "red", front: flip(HZL_MID_EDGE), back: up(24.2 - JOIN - DOOR_1 - 0.79), top: SILL },
      { mat: "red", front: up(24.2 - JOIN - DOOR_1 + 0.79), back: flip(HZL_END_EDGE), top: SILL },
    ],
    sideFields: { end: [...HZL_UPPER, ...HZL_UPPER.map((q) => q.map(([d, y]): Pt => [L - d, y]).reverse())].map((pts) => ({ mat: "red", pts })) },
  };
}

/** At end `end` (1 front, -1 rear): the x span reaching dOut ahead of the face's tip and dIn behind it. */
const tipSpan = (X: (d: number) => number, end: number) => (dOut: number, dIn: number): [number, number] => {
  const [a, e] = end > 0 ? [X(-JOIN - dOut), X(-JOIN + dIn)] : [X(L + JOIN + dOut), X(L + JOIN - dIn)];
  return [Math.min(a, e), Math.max(a, e)];
};

/** The door bays' colour carried over the roof's arc to the crown (photos 840 010, 841 005, 841 216). */
function doorBays(m: MeshBuilder, b: SliceBody, X: (d: number) => number, mat: string): void {
  m.scope("door bays over the roof", () => {
    for (const dc of [DOOR_1, L - DOOR_1]) for (const sd of [1, -1])
      crownPane(m, b, X, sd, mat, [dc - 0.82, dc + 0.82], [0, sideAt(b, dc, 3.3, 1).z], 0.006);
  });
}

/** The grey beam standing out of the face's foot under the buffers, with the yellow plough under it, at both ends. */
function cdFittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number): void {
  // the front roof unit stops at the first door bay's dark blue
  br650Fittings(m, b, X, DOOR_1 - 0.85);
  doorBays(m, b, X, "dkBlue");
  m.scope("buffer beam box", () => {
    for (const end of [1, -1]) {
      const span = tipSpan(X, end);
      block(m, "underframe", ...span(0.1, 0.35), 0.2, 0.76, -0.96, 0.96);
      block(m, "plough", ...span(0.12, 0.35), 0.1, 0.2, -0.98, 0.98);
      // the big rectangular buffer plates (0.62 by 0.4 m) round the kit's heads, their fronts just behind the coupling plane
      for (const z of [-0.875, 0.875]) block(m, "underframe", ...span(0.645, -0.58), 0.8, 1.2, z - 0.31, z + 0.31);
    }
  });
  m.scope("lettering", () => {
    // "RegioSpider" on the white lower side of the rear end section, both sides
    for (const sd of [1, -1]) sideLettering(m, b, X, sd, "REGIOSPIDER", L - 2.2, 0.85, 0.16, "lettering");
  });
}

export const CD841: ShinkansenSeries = {
  ...BR650,
  cabFace: CD841_FACE,
  // the CD units' big rectangular buffer heads
  bufferHeadShape: "rect",
  // the running number in the middle section's white lower side, by the rear door (841 015-1's red plate)
  numberAt: [2.9, 0.95, 0.1],
  fittings: (m, b, X) => cdFittings(m, b, X),
  liveries: {
    cd841: najbrt("841 Najbrt", "841 015-1"),
    cd840: najbrt("840 Najbrt", "840 010-3"),
    hzl: hzl("841.2 ex HzL", "841 216-5"),
  },
  // 48.5 t, 2 x 265 kW (Iveco Cursor 8), 120 km/h (en.wikipedia "CD Class 840 and 841")
  weight: { end: 48.5, middle: 48.5 }, power: 530, maxspeed: 120,
};

/** The class 841.2: the German front (no beam box or plough), its paint's door bays red over the roof, the number in the side's red band. */
const CD841_2: ShinkansenSeries = {
  ...CD841, cabFace: CD841_2_FACE, numberAt: [2.9, 0.62, 0.1],
  fittings: (m, b, X) => {
    br650Fittings(m, b, X);
    doorBays(m, b, X, "red");
    // the red apron under the cream buffer beam, round the coupler's recess (photo 841 216)
    m.scope("apron", () => { for (const end of [1, -1]) block(m, "red", ...tipSpan(X, end)(0.02, 0.3), 0.3, 0.76, -1.2, 1.2); });
  },
};

const P = seriesParams(CD841);
const seriesOf = (v?: ParamValues): ShinkansenSeries => (v?.livery === "hzl" ? CD841_2 : CD841);
export function cd841(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), P, v); }
export function cd841Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), P, v); }

export const CD841_DESIGN = seriesDesign("proc-vehicle-cd-841", "CD 840 / 841 Regio-Spider", CD841, P, cd841, cd841Lod, "cd-841", "uic");
