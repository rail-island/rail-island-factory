// The CD class 847 "RegioFox" (PESA Link II for Czech Railways, Bydgoszcz from 2022, 106 units ordered,
// in service from 2023) on the series kit (shinkansen.ts): two cars articulated on a Jacobs bogie,
// B'(2')B', each with an MTU (Rolls-Royce) 6H1800 engine in a power pack under its high floor behind the
// motor bogie and a low floor (600 mm) from its door toward the joint. The fox nose: a navy hood rounded
// in plan and profile, the black windscreen mask wrapping round its corners from the destination display
// down to the sky blue panel with the CD emblem, the black lamp band with the headlights and the grille
// across the face, the white bumper with the open coupler recess and a black slot at each corner, the
// navy skirt over its yellow foot. On the sides the Najbrt livery: the navy roof over a white cant line,
// sky blue round the windows down to a navy line, white below it, the navy skirt; on the cab the navy
// round the raked cab side window under a white pinstripe arcing up into the cant line, the white cheek
// wrapping round from the bumper. The cars differ: the leading one has four high windows behind the cab
// and three low ones and a narrow one behind its door, the other a toilet window and two narrow windows
// between its low ones. The roof carries the engines' coolers behind the cabs, their exhausts, the air
// conditioning over the low floor. Registered in czModern.ts. See docs/models/cd-847.md and
// assets/cd-847/SOURCES.md.
//
// Heights over the rail; on the face and in the sweeps d behind the face's tip (the bumper's front),
// else d behind the body's front end (the face's join, DJOIN behind the tip; `bd`).

import type { MeshBuilder } from "./meshBuilder.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { crownPane, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";

/** The running number: 847 026-2, the unit at the Znojmo and Moravske Budejovice photographs (2025). */
export const CD847_NUMBER = "847 026-2";

/** 44.465 m over the couplers, 44.20 m over the bodies (the data panel): two cars of 22.2325 m to the joint. */
const CAR = 44.465 / 2;
/** The coupling plane ahead of the tip; where the face meets the body (the cab door's rear seam). */
const REACH = (44.465 - 44.2) / 2;
const DJOIN = 3.2;
/** Half width (2.82 m), the shoulder and the crown (4.28 m over the roof equipment). */
const W = 1.41;
const S = 3.35;
const C = 4.0;

/** Side paint by height (Tabor photographs, 36.5 px/m): the navy skirt, white, the navy line, sky blue, the white cant line. */
const SKIRT_TOP = 1.15;
const LINE: readonly [number, number] = [1.78, 1.95];
const CANT: readonly [number, number] = [3.1, 3.26];
/** The window rows: high (behind the cabs, over the high floor), low (over the low floor), the toilet's small window. */
const HIGH: readonly [number, number] = [2.03, 2.9];
const LOW: readonly [number, number] = [1.51, 2.36];
const WC: readonly [number, number] = [2.45, 2.9];

/** Body d of a d behind the tip. */
const bd = (d: number): number => d - DJOIN;
const span = (d0: number, d1: number): readonly [number, number] => [bd(d0), bd(d1)];

/**
 * The windows and the door behind the tip, the leading car (the Tabor side photographs and a projective
 * fit through the door and the windows' ends on the aerial photograph, residuals about 1 px): four high
 * windows (the last narrow), the double door, three low windows and a narrow one, a blank panel over the
 * Jacobs bogie.
 */
const DOOR = span(11.0, 12.45);
const LEAD = {
  high: [span(3.92, 5.34), span(5.64, 7.12), span(7.51, 8.9), span(9.23, 9.86)],
  low: [span(12.95, 14.45), span(14.85, 16.3), span(16.75, 18.2), span(18.55, 19.25)],
  wc: [] as Array<readonly [number, number]>,
};
/** The other car (its own tip d): the same high windows and door, a low window, the toilet's small window, two narrow ones, a low one by the joint. */
const TRAIL = {
  high: LEAD.high,
  low: [span(12.75, 14.2), span(17.3, 18.0), span(18.45, 19.15), span(19.6, 21.0)],
  wc: [span(15.2, 16.4)],
};

const mirror = (pts: readonly Pt[]): Pt[] => pts.map(([l, y]): Pt => [-l, y]).reverse();
/** A closed outline from a right half (foot's centre to head's centre). */
const closed = (half: Pt[]): Pt[] => [...half, ...mirror(half).slice(1, -1)];
const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];
/** A small round lamp or lens as a flat octagon, counter-clockwise. */
const octagon = (cl: number, cy: number, r: number): Pt[] => Array.from({ length: 8 }, (_, k): Pt => [cl + r * Math.cos((k * Math.PI) / 4), cy + r * Math.sin((k * Math.PI) / 4)]);

/**
 * The face's centre line [y, d behind the tip] (the Tabor side photographs, 36.5 px/m): the skirt set
 * back under the bumper, the bumper the foremost point (0.62 - 1.56 m), the lamp band a little behind
 * it, then the hood leaning back ever more steeply over the windscreen and the display, rounding over
 * into the roof about 2.6 m behind the tip.
 */
const PROFILE: Pt[] = [
  [0.32, 0.22], [0.62, 0.07], [0.85, 0], [1.45, 0], [1.62, 0.1], [1.9, 0.15], [2.4, 0.36], [2.9, 0.6], [3.4, 1.0], [3.75, 1.46], [3.92, 1.95], [3.99, 2.6], [C, DJOIN],
];

/**
 * The windscreen mask (the Lovcice head-on photograph, 83 px/m from the crown and the skirt's yellow
 * foot): black from the sky blue panel (1.84 m) to the hood's top (3.86 m), widening to +-0.93 m and
 * wrapping round the hood's corners at the windscreen.
 */
const MASK = closed([[0, 1.84], [0.72, 1.84], [0.8, 2.0], [0.86, 2.3], [0.9, 2.55], [0.93, 3.2], [0.9, 3.45], [0.8, 3.65], [0.62, 3.78], [0.35, 3.84], [0, 3.86]]);
/** The windscreen's glass inside the mask, under the display. */
const SCREEN = closed([[0, 2.52], [0.78, 2.52], [0.85, 2.6], [0.87, 3.18], [0.83, 3.27], [0, 3.27]]);
/** The sky blue panel with the emblem at the mask's foot, the black lamp band under it. */
const PANEL = box(-0.6, 0.6, 1.86, 2.2);
const LAMP_BAND = [[-1.12, 1.56], [1.12, 1.56], [1.17, 1.95], [0.98, 1.84], [-0.98, 1.84], [-1.17, 1.95]] as Pt[];

/** A rounded-rectangle outline as convex decals (centre, half width, half height, corner radius, stroke): the CD emblem's frame. */
function frameDecals(cl: number, cy: number, hw: number, hh: number, r: number, t: number): Pt[][] {
  const out: Pt[][] = [
    box(cl - hw + r, cl + hw - r, cy - hh, cy - hh + t), box(cl - hw + r, cl + hw - r, cy + hh - t, cy + hh),
    box(cl - hw, cl - hw + t, cy - hh + r, cy + hh - r), box(cl + hw - t, cl + hw, cy - hh + r, cy + hh - r),
  ];
  const corners: Array<[number, number, number]> = [[cl + hw - r, cy + hh - r, 0], [cl - hw + r, cy + hh - r, Math.PI / 2], [cl - hw + r, cy - hh + r, Math.PI], [cl + hw - r, cy - hh + r, 1.5 * Math.PI]];
  for (const [ox, oy, a0] of corners) for (let k = 0; k < 3; k++) {
    const [a, e] = [a0 + (k / 3) * (Math.PI / 2), a0 + ((k + 1) / 3) * (Math.PI / 2)];
    const p = (rr: number, q: number): Pt => [ox + rr * Math.cos(q), oy + rr * Math.sin(q)];
    out.push([p(r - t, a), p(r, a), p(r, e), p(r - t, e)]);
  }
  return out;
}

const FACE: SeriesCabFace = {
  dJoin: DJOIN, dSide: 2.2, reach: REACH, first: DOOR[0] + DJOIN, roofFrom: C + 0.01, cols: [2, 1, 1, 1], tolerance: 0.08,
  profile: PROFILE,
  // in plan the bumper 2.4 m wide (the body 2.82 m), its corners rounding back into the cheeks; the
  // hood one rounded helmet whose corners take most of the half width over the windscreen
  corner: [[0.32, 0.45], [0.62, 0.45], [1.0, 0.42], [1.56, 0.46], [1.84, 0.56], [2.4, 0.72], [2.71, 0.85], [3.1, 0.95], [3.4, 1.0], [3.6, 0.95], [3.75, 0.82], [3.88, 0.6], [3.95, 0.4], [C, 0.15]],
  cornerDepth: [[0.32, 0.8], [1.56, 0.82], [1.84, 0.92], [2.4, 1.1], [2.71, 1.28], [3.1, 1.42], [3.4, 1.48], [3.6, 1.38], [3.75, 1.18], [3.88, 0.9], [3.95, 0.6], [C, 0.2]],
  bulge: [[0.32, 0.06], [1.56, 0.1], [2.4, 0.15], [3.1, 0.18], [3.6, 0.12], [C, 0.03]],
  rows: [...new Set([...PROFILE.map(([y]) => y), 0.42, 0.7, 1.24, 1.84, 2.2, 2.52, 3.27, 3.38, 3.62])].sort((a, b) => a - b),
  // the face's bands: the yellow foot, the navy skirt, the white bumper, the navy hood from the lamp band up
  bands: () => [[0, 0.42, "yellow"], [0.42, 0.7, "navy"], [0.7, LINE[0], "white"], [LINE[0], 9, "navy"]], wrap: true,
  lodBands: [[0, 0.7, "navy"], [0.7, 1.56, "white"], [1.56, 9, "navy"]],
  fields: [
    // the open coupler recess and the black slot at each corner of the bumper
    { mat: "recess", pts: box(-0.62, 0.62, 0.7, 1.42) },
    { mat: "recess", pts: box(0.8, 1.0, 0.78, 1.24) },
    { mat: "recess", pts: box(-1.0, -0.8, 0.78, 1.24) },
    { mat: "recess", pts: LAMP_BAND },
    { mat: "recess", pts: MASK },
    { mat: "sky", pts: PANEL },
    { mat: "screen", pts: SCREEN },
    // the destination display's amber route number and line over the windscreen
    { mat: "display", pts: box(-0.52, -0.4, 3.44, 3.56) },
    { mat: "display", pts: box(-0.3, 0.42, 3.46, 3.54) },
  ],
  decals: [
    // the grille's slats between the lamps
    ...[0, 1, 2, 3].map((k) => ({ mat: "slat", pts: box(-0.6, 0.6, 1.61 + k * 0.05, 1.635 + k * 0.05), fine: 2 })),
    // the CD emblem's rounded frame round its letters on the sky blue panel
    ...frameDecals(0, 2.03, 0.22, 0.12, 0.06, 0.03).map((pts, i) => ({ mat: "logoWhite", pts, fine: i < 4 ? 2 : 1 })),
    // the small lamp (white over red) inside each headlight, flush in the band, and the camera dome's lens on the hood
    { mat: "lampRed", pts: octagon(-0.76, 1.69, 0.05), fine: 1 },
    { mat: "lampRed", pts: octagon(0.76, 1.69, 0.05), fine: 1 },
    { mat: "recess", pts: octagon(0, 3.93, 0.06), fine: 1 },
  ],
  panes: [],
  lodGlass: { hw: 0.87, y: [2.52, 3.27] },
  texts: [{ text: "CD", lat: 0, y: 1.97, h: 0.12, mat: "logoWhite" }],
  number: { lat: -0.3, y: 2.25, h: 0.09, mat: "logoWhite" },
  // the round headlight outside in the black band
  lamps: [[-0.95, 1.7, 0.085, "lampHead"], [0.95, 1.7, 0.085, "lampHead"]],
  // the motor bogie's front wheels stand under the cab sides: the cheek open over them
  wheelCut: { d: 2.6, y: 0.58 },
  // the two wipers parked leaning left at the windscreen's foot
  wipers: [[[-0.5, 2.57], [-0.7, 3.12]], [[0.32, 2.57], [0.12, 3.12]]],
};

/** The Najbrt livery's cab sides (d behind the tip, [y, d] edges). */
const PIN_FRONT: Pt[] = [[1.62, 0.4], [2.16, 0.85], [2.5, 1.3], [2.88, 1.9], [CANT[0], 2.45], [CANT[1], 2.6]];
const PIN_BACK: Pt[] = [[1.62, 0.5], [2.16, 0.95], [2.5, 1.42], [2.85, 2.05], [3.05, 2.6], [CANT[0], DJOIN], [CANT[1], DJOIN]];

/** The CD (Najbrt) livery. */
function najbrt(): ShinkansenLivery {
  return {
    title: "CD", number: CD847_NUMBER,
    palette: {
      navy: c("#1d2f6c", 0.3), sky: c("#2f8dd5", 0.3), white: c("#eef0f2", 0.35), yellow: c("#f2bd00", 0.4),
      screen: c("#2f3a44", 0.06), recess: c("#141619", 0.6), display: c("#f0a238", 0.3), logoWhite: c("#f6f6f6", 0.35),
      slat: c("#9aa1a6", 0.4), grille: c("#3a3f44", 0.6), seam: c("#d8dde2", 0.4), coolerG: c("#9aa1a6", 0.5), roofGrille: c("#2b3550", 0.5),
      exhaustPipe: { color: "#b9bec2", metallic: 0.6, roughness: 0.35 }, lettering: c("#f2f2f2", 0.4), coupler: c("#4a4e52", 0.5), couplerHead: c("#8e9296", 0.4), under: c("#2d2f31", 0.75),
    },
    bands: [[0, SKIRT_TOP, "navy"], [SKIRT_TOP, LINE[0], "white"], [LINE[0], LINE[1], "navy"], [LINE[1], CANT[0], "sky"], [CANT[0], CANT[1], "white"], [CANT[1], 9, "navy"]],
    doors: [[0, 9, "navy"]], roof: "navy", skirt: "navy",
    // the distant model: the thin navy line and the white cant line left out
    lodSides: [[0, SKIRT_TOP, "navy"], [SKIRT_TOP, LINE[0], "white"], [LINE[0], CANT[1], "sky"], [CANT[1], 9, "navy"]],
    endSweeps: [
      // the face's bands wrap round the cab sides (the white cheek, the navy round the cab side window):
      // the navy skirt behind the cheek and the sky blue behind the window, to the join
      { mat: "navy", front: [[0.7, 2.45], [SKIRT_TOP, 2.45]], back: [[0.7, DJOIN], [SKIRT_TOP, DJOIN]] },
      { mat: "sky", front: [[LINE[1], 2.2], [CANT[0], 2.2]], back: [[LINE[1], DJOIN], [CANT[0], DJOIN]] },
      // the white pinstripe arcing up from the cheek into the cant line
      { mat: "white", face: true, front: PIN_FRONT, back: PIN_BACK, top: 3.3 },
      // the raked cab side window under the pinstripe, and the cab door's window
      { mat: "screen", face: true, front: [[1.84, 0.78], [2.16, 1.08], [2.5, 1.52], [2.75, 1.9]], back: [[1.84, 2.12], [2.75, 2.12]], top: 3.0 },
      { mat: "screen", front: [[2.38, 2.52], [3.0, 2.52]], back: [[2.38, 3.02], [3.0, 3.02]] },
      // the first class's yellow line under the cant line
      { mat: "yellow", front: [[2.94, 2.36], [3.08, 2.36]], back: [[2.94, 7.2], [3.08, 7.2]] },
    ],
    // the distant model: the sides' bands, the cab's navy round the window over the white cheek
    lodSideFields: { end: [
      { d: [0, 2.2], bands: [[0, 0.7, "navy"], [0.7, 1.84, "white"], [1.84, 9, "navy"]] },
    ] },

  };
}

/** The low windows' sky blue margin reaching down into the white band, the cab door's seam, the roof equipment, the power pack. */
function foxFittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }): void {
  const xs = (d0: number, d1: number): [number, number] => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const at = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => { const [a, e] = xs(d0, d1); block(m, mat, a, e, y0, y1, z0, z1); };
  const lay = car.rearEndCar ? TRAIL : LEAD;
  m.scope("low window margins", () => {
    // the sky blue round each low window's foot and sides, below the navy line (the aerial photograph)
    const t = 0.07;
    const tris: Pt[] = [];
    const quad = (d0: number, d1: number, y0: number, y1: number) => tris.push([d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]);
    for (const [p, q] of lay.low) { quad(p - t, p, LOW[0] - t, LINE[0]); quad(q, q + t, LOW[0] - t, LINE[0]); quad(p, q, LOW[0] - t, LOW[0]); }
    for (const sd of [1, -1]) sideDecal(m, b, X, sd, "sky", tris, 0.003);
  });
  m.scope("cab door seam", () => {
    for (const sd of [1, -1]) sidePanel(m, b, X, sd, "seam", bd(3.23) - 0.012, bd(3.23) + 0.012, LINE[1] + 0.02, CANT[0] - 0.02, 0.004, 0.004);
  });
  m.scope("cooler", () => {
    // the engine's cooler behind the cab: a long box with its fan grille and two side grilles
    const [d0, d1] = span(3.45, 7.0);
    at("navy", d0, d1, C - 0.06, C + 0.18, -0.78, 0.78);
    at("roofGrille", d0 + 0.4, d0 + 1.6, C + 0.18, C + 0.19, -0.5, 0.5);
    at("coolerG", d1 - 1.4, d1 - 0.4, C + 0.18, C + 0.22, -0.42, 0.42);
    for (const sd of [1, -1]) crownPane(m, b, X, sd, "roofGrille", [d0 + 1.9, d0 + 3.0], [0.8, 0.92], 0.006);
  });
  m.scope("exhaust", () => {
    // the two exhaust pipes behind the cooler, over the power pack
    for (const [d, h] of [[7.35, 0.3], [8.4, 0.26]] as const) {
      const x = X(bd(d));
      block(m, "navy", x - 0.2, x + 0.2, C - 0.04, C + 0.06, -0.25, 0.25);
      block(m, "exhaustPipe", x - 0.06, x + 0.06, C + 0.06, C + h, -0.06, 0.06);
    }
    m.emit("smoke", [X(bd(7.35)), C + 0.3, 0], 0.06);
  });
  m.scope("air conditioning", () => {
    // the air conditioning over the low floor, its condenser's two fans; a smaller box nearer the joint
    const [d0, d1] = span(12.4, 15.8);
    at("navy", d0, d1, C - 0.06, C + 0.2, -0.72, 0.72);
    for (let k = 0; k < 2; k++) {
      const a = d0 + 0.5 + k * 1.3;
      at("coolerG", a, a + 0.8, C + 0.2, C + 0.24, -0.36, 0.36);
      at("grille", a + 0.1, a + 0.7, C + 0.24, C + 0.25, -0.28, 0.28);
    }
    const [e0, e1] = span(17.0, 18.5);
    at("navy", e0, e1, C - 0.06, C + 0.12, -0.5, 0.5);
  });
  if (car.end) m.scope("coupler", () => {
    // the Scharfenberg coupler's head in the open recess, its shank back into the face
    const t = (d: number) => d - DJOIN;
    at("coupler", t(-REACH), t(0.12), 0.86, 1.14, -0.2, 0.2);
    at("couplerHead", t(-REACH - 0.01), t(-REACH + 0.02), 0.9, 1.1, 0.02, 0.18);
    at("recess", t(0.12), t(0.6), 0.94, 1.06, -0.08, 0.08);
  });
  m.scope("underfloor", () => {
    // the MTU power pack and its gearbox under the high floor, behind the motor bogie
    const [p0, p1] = span(6.4, 10.9);
    at("under", p0, p1, 0.36, SKIRT_TOP - 0.02, -1.0, 1.0);
  });
}

export const CD847: ShinkansenSeries = {
  endLength: CAR, midLength: CAR, W, Y: SKIRT_TOP, S, C, lean: 1.0, B: 0.32, A: 0.62,
  tiltSection: { wa: 0.99, wl: 0.93 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  layout: {
    end: { doors: [[DOOR[0], DOOR[1], 1]], windows: [], rows: [LEAD.high, LEAD.low, LEAD.wc] },
    middle: { doors: [[DOOR[0], DOOR[1], 1]], windows: [], rows: [LEAD.high, LEAD.low, LEAD.wc] },
  },
  rearEnd: { layout: { doors: [[DOOR[0], DOOR[1], 1]], windows: [], rows: [TRAIL.high, TRAIL.low, TRAIL.wc] } },
  // the double door 1.45 m wide, a narrow window in each leaf
  windows: [HIGH, LOW, WC], windowW: 1.4, pitch: 1.6, door: [0.6, 3.05, 1.62, 2.68], doorW: DOOR[1] - DOOR[0], doorGlassW: 0.32, doorGlassPair: 0.72,
  // B'(2')B': the motor bogie 4.4 m behind the tip (the Tabor side photographs; the published 17.04 m
  // pivot distance would put it at 5.06 m), the Jacobs bogie under the joint; 780 mm wheels, every bogie
  // on the motor bogie's 2.4 m wheelbase (the Jacobs bogie's is 2.9 m); a lone car on its own bogie 2 m
  // inside its inner end
  bogieCentres: 17.04, wheelR: 0.39, wheelbase: 2.4, jacobsInset: 2.0, endBogies: [bd(4.4), CAR - 0.25 - REACH - DJOIN - 2.0],
  traction: "diesel", cars: [2], exhaustInFittings: true,
  fittings: foxFittings,
  liveries: { cd: najbrt() },
  // 81.4 t empty (cs.wikipedia), 2 x 375 kW (750 kW, MTU 6H1800R86), 120 km/h
  weight: { end: 41, middle: 41 }, power: 375, maxspeed: 120,
};

const PARAMS = seriesParams(CD847);
export function cd847(v?: ParamValues): MeshBuilder { return buildSeries(CD847, PARAMS, v); }
export function cd847Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(CD847, PARAMS, v); }
export const CD847_DESIGN: ProceduralDesign = seriesDesign("proc-vehicle-cd-847", "CD 847", CD847, PARAMS, cd847, cd847Lod, "cd-847", "uic");
