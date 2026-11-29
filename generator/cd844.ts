// The CD class 844 "RegioShark" (PESA Link II, Bydgoszcz 2012 - 2013, 31 units) on the series kit
// (shinkansen.ts): two cars articulated on a Jacobs bogie, B'2'B', each with an MTU engine in a power
// pack under its high-floor end behind the motor bogie and a low floor (600 mm) from its door toward
// the joint, where the floor rises again over the Jacobs bogie. The shark nose: a long navy hood
// rolling down from the roof over the raked windscreen to a lip over the lamps, the sky blue panel
// with the CD emblem and the number under the windscreen, the lamp housings tucked under the lip, the
// white chin with the two grilled crash boxes either side of the open coupler recess, the navy skirt
// and its yellow foot. On the sides the Najbrt livery: the navy roof and a white cant line, sky blue
// down to the navy line at the high windows' foot, light grey below, the navy skirt; on the cab the
// white cheek rising to the hood's edge and the navy swoosh round the long raked cab side window down
// to the line. The roof carries the engine's cooler fairing behind the cab and the air conditioning
// over the low floor. Registered in czModern.ts. See docs/models/cd-844.md and assets/cd-844/SOURCES.md.
//
// Heights over the rail; d behind the face's tip (the hood's lip over the lamps, 1.98 m up) on the
// face, else d behind the body's front end (the face's join, DJOIN behind the tip).

import type { MeshBuilder } from "./meshBuilder.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { crownPane, sidePanel, type SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";
import type { Ring } from "./meshCore.ts";

/** A rounded rectangle ring [z, y], counter-clockwise, three points a corner. */
function roundRect(z0: number, z1: number, y0: number, y1: number, r: number): Ring {
  const out: Array<[number, number]> = [];
  const corners: Array<[number, number, number]> = [[z1 - r, y0 + r, -Math.PI / 2], [z1 - r, y1 - r, 0], [z0 + r, y1 - r, Math.PI / 2], [z0 + r, y0 + r, Math.PI]];
  for (const [cz, cy, a0] of corners) for (let i = 0; i <= 2; i++) { const a = a0 + (i / 2) * (Math.PI / 2); out.push([cz + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

/** The running number: 844 003-4, the unit at the Brno and Hulin photographs (2012). */
export const CD844_NUMBER = "844 003-4";

/** Where the face meets the body (the crown reached), behind the tip; the coupling plane ahead of the tip. */
const DJOIN = 3.9;
const REACH = 0.05;
/** The body's crown and shoulder (the navy roof from the white cant line up). */
const C = 3.95;
const S = 3.55;

/** Side paint by height (Rumburk photograph, 46 px/m at the door): the navy skirt, light grey, the navy line, sky blue, the white cant line. */
const SKIRT_TOP = 1.0;
const LINE: readonly [number, number] = [1.72, 1.86];
const CANT: readonly [number, number] = [3.2, 3.33];
/** The high-floor windows (behind the cab and over the Jacobs bogie) and the taller, lower windows over the low floor. */
const HIGH: readonly [number, number] = [1.9, 2.92];
const LOW: readonly [number, number] = [1.2, 2.15];

/** Body d of a span measured behind the coupling plane (the photographs' projective fit). */
const bd = (d: number) => d - REACH - DJOIN;
const span = (d0: number, d1: number): readonly [number, number] => [bd(d0), bd(d1)];

/**
 * The windows and the door, behind the coupling plane (Rumburk photograph, a projective fit through
 * the seam, both doors and the joint): four high windows behind the cab (the first narrow), the double
 * door, three low windows, two high ones over the Jacobs bogie.
 */
const HIGH_WINDOWS = [span(5.05, 5.7), span(6.05, 7.25), span(7.75, 9.0), span(9.5, 10.8), span(19.0, 20.25), span(20.55, 21.3)];
const LOW_WINDOWS = [span(13.5, 14.8), span(15.3, 16.65), span(17.15, 18.5)];
const DOOR = span(11.6, 13.05);
/** The nose module's seam on the sides (4.6 m behind the coupling plane, over the motor bogie). */
const SEAM = bd(4.6);
/** The side destination display high over the first low window. */
const DISPLAY = span(14.45, 15.4);
/** The first-class line under the cant line over the first two windows. */
const FIRST = span(4.9, 7.4);

const mirror = (pts: readonly Pt[]): Pt[] => pts.map(([l, y]): Pt => [-l, y]).reverse();
/** A closed outline from a right half (foot's centre to head's centre). */
const closed = (half: Pt[]): Pt[] => [...half, ...mirror(half).slice(1, -1)];
const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];

/** The face's centre line [y, d behind the tip] (Cerhenice side photograph, 214 px/m at the nose). */
const PROFILE: Pt[] = [
  [0.32, 0.5], [0.43, 0.43], [1.45, 0.38], [1.55, 0.33], [1.6, 0.12], [1.65, 0.05], [1.98, 0], [2.1, 0.06],
  [2.35, 0.27], [2.6, 0.48], [3.0, 0.86], [3.4, 1.42], [3.56, 1.8], [3.7, 2.3], [3.88, 3.3], [C, DJOIN],
];
/**
 * The windscreen (head-on, Plasy photograph, 115 px/m from the chin's 0.72 - 0.79 m strip): its foot a
 * curve over the sky blue panel, higher at the middle, its sides wrapping round the hood's corners, its
 * head rounding under the display at 3.55 m - nearly at the crown, 1.8 m behind the lip.
 */
const SCREEN = closed([[0, 2.76], [0.45, 2.75], [0.75, 2.72], [0.9, 2.68], [0.94, 2.8], [0.95, 3.15], [0.9, 3.4], [0.74, 3.52], [0.4, 3.55], [0, 3.56]]);
/** The sky blue panel under the windscreen: its top following the screen's foot, tapering to a narrow rounded foot over the lamps. */
const PANEL = closed([[0, 2.1], [0.36, 2.1], [0.56, 2.14], [0.72, 2.25], [0.83, 2.42], [0.9, 2.6], [0.9, 2.68], [0.75, 2.72], [0.45, 2.75], [0, 2.76]]);
/** One of the vent's four slanted slats either side of the emblem. */
const slat = (lat: number): Pt[] => [[lat, 2.36], [lat + 0.03, 2.36], [lat + 0.09, 2.52], [lat + 0.06, 2.52]];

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
  dJoin: DJOIN, dSide: 2.6, reach: REACH, first: DOOR[0] + DJOIN, roofFrom: S, cols: [2, 2, 1, 1], tolerance: 0.08,
  // the shark's profile: the navy skirt and the chin set back under the crash boxes, the hood's lip the
  // foremost point over the lamps (1.98 m), then the hood leaning back ever more steeply over the
  // windscreen (0.6 m back at its foot, 2.75 m up; 1.8 m at its head, 3.55 m) and the display to the crown, reached 3.9 m
  // behind the lip - a nose about 4 m long
  profile: PROFILE,
  // in plan the chin rounded into the white cheeks, the hood one smooth helmet: head-on its outline at
  // 3.0 m is +-1.23 m against the body's +-1.44 m and the windscreen (+-0.95 m) wraps round its corners,
  // so the corners take almost the whole half width there, swept far back
  corner: [[0.32, 0.42], [1.45, 0.45], [1.92, 0.55], [2.35, 0.75], [2.6, 0.9], [3.0, 1.05], [3.4, 1.15], [3.56, 1.1], [3.7, 0.95], [3.8, 0.7], [3.88, 0.4], [C, 0.15]],
  cornerDepth: [[0.32, 0.75], [1.45, 0.8], [1.92, 0.85], [2.35, 1.0], [2.6, 1.15], [3.0, 1.35], [3.4, 1.45], [3.56, 1.35], [3.7, 1.1], [3.8, 0.8], [3.88, 0.45], [C, 0.15]],
  bulge: [[0.32, 0.08], [1.92, 0.16], [2.6, 0.24], [3.0, 0.24], [3.4, 0.16], [C, 0.04]],
  // the hood's rows close where it curves most (the screen and over it), the chin's few
  rows: [...new Set([...PROFILE.map(([y]) => y), 0.43, 0.72, 0.79, 1.62, 1.78, 2.1, 2.76, 3.55])].sort((a, b) => a - b),
  // the face's bands: the yellow foot, the navy skirt, the white chin, the navy hood from its lip up
  bands: () => [[0, 0.43, "yellow"], [0.43, 0.72, "navy"], [0.72, 0.79, "chinG"], [0.79, 1.78, "grey"], [1.78, 9, "navy"]],
  lodBands: [[0, 0.43, "yellow"], [0.43, 0.72, "navy"], [0.72, 1.78, "grey"], [1.78, 2.75, "sky"], [2.75, 9, "navy"]],
  fields: [
    // the open coupler recess between the crash boxes
    { mat: "recess", pts: box(-0.6, 0.6, 0.79, 1.6) },
    { mat: "sky", pts: PANEL },
    { mat: "screen", pts: SCREEN },
    // the destination display over the windscreen
    { mat: "recess", pts: box(-0.66, 0.66, 3.58, 3.72) },
  ],
  decals: [
    ...[0, 1, 2, 3].flatMap((k) => [{ mat: "navy", pts: slat(0.52 + k * 0.07), fine: 1 }, { mat: "navy", pts: mirror(slat(0.52 + k * 0.07)), fine: 1 }]),
    // the CD emblem's rounded frame round its letters (0.56 by 0.3 m)
    ...frameDecals(0, 2.53, 0.28, 0.15, 0.08, 0.035).map((pts, i) => ({ mat: "logoWhite", pts, fine: i < 4 ? 3 : 1 })),
  ],
  panes: [],
  lodGlass: { hw: 0.95, y: [2.75, 3.55] },
  texts: [
    { text: "CD", lat: 0, y: 2.45, h: 0.16, mat: "logoWhite" },
  ],
  number: { lat: -0.33, y: 2.18, h: 0.085, mat: "logoWhite" },
  // the lamp housings under the hood's lip (1.62 - 1.97 m): the big headlight outside, two small lamps inside it
  pods: [
    { lat: 0.84, y: 1.8, w: 0.66, h: 0.3, r: 0.13, proud: 0.02, depth: 0.1, mat: "lampHouse", lamps: [[0.17, 0.1, "lampHead"], [-0.05, 0.07, "lampHead"], [-0.22, 0.04, "lampRed"]] },
    { lat: -0.84, y: 1.8, w: 0.66, h: 0.3, r: 0.13, proud: 0.02, depth: 0.1, mat: "lampHouse", lamps: [[-0.17, 0.1, "lampHead"], [0.05, 0.07, "lampHead"], [0.22, 0.04, "lampRed"]] },
  ],
  roofLamp: [0, 3.82, 0.05],
  // the one big wiper, parked leaning left from its pivot right of the centre
  wipers: [[[0.5, 2.79], [0.22, 3.45]]],
  // the motor bogie's front wheels stand under the cab sides
  wheelCut: { d: 3.2, y: SKIRT_TOP },
};

/** The cab side window, a long raked trapezoid in the navy (d behind the tip): its front along the hood's edge, its head falling back. */
const CAB_WINDOW = { front: [[2.6, 2.08], [3.45, 1.24]] as Pt[], back: [[2.6, 2.08], [2.76, 3.42], [3.45, 3.42]] as Pt[] };

/** The CD (Najbrt) delivery livery. */
function najbrt(): ShinkansenLivery {
  return {
    title: "CD", number: CD844_NUMBER,
    palette: {
      navy: c("#1d2f6c", 0.3), sky: c("#2f8dd5", 0.3), grey: c("#e3e6e8", 0.35), chinG: c("#c9cdd0", 0.4), white: c("#f4f5f6", 0.35),
      yellow: c("#f2bd00", 0.4), screen: c("#3b4752", 0.06), recess: c("#17191c", 0.7), display: c("#f0a238", 0.3), logoWhite: c("#f6f6f6", 0.35),
      lampHouse: c("#141618", 0.2), grille: c("#3a3f44", 0.6), seam: c("#26324f", 0.5), coolerG: c("#9aa1a6", 0.5), couplerRed: c("#c8202a", 0.45), roofGrille: c("#2b3550", 0.5),
    },
    bands: [[0, SKIRT_TOP, "navy"], [SKIRT_TOP, LINE[0], "grey"], [LINE[0], LINE[1], "navy"], [LINE[1], CANT[0], "sky"], [CANT[0], CANT[1], "white"], [CANT[1], 9, "navy"]],
    doors: [[0, 9, "navy"]], roof: "navy", skirt: "navy",
    // the distant model: the thin navy line and the white cant line left out
    lodSides: [[0, SKIRT_TOP, "navy"], [SKIRT_TOP, LINE[0], "grey"], [LINE[0], CANT[1], "sky"], [CANT[1], 9, "navy"]],
    endSweeps: [
      // the navy round the cab side window: from the face back to the sky blue's rounded front
      { mat: "navy", face: true, front: [[LINE[0], -9], [3.48, -9]], back: [[LINE[0], 3.9], [1.85, 3.9], [1.86, 4.75], [2.0, 4.3], [2.2, 3.85], [2.5, 3.55], [2.8, 3.47], [3.48, 3.45]], top: 3.5 },
      // the white chin and cheeks wrapping round the face's corners under the lamps, back to the swoosh
      { mat: "grey", face: true, front: [[SKIRT_TOP, -9], [1.76, -9], [1.78, 0.75], [1.98, 0.93]], back: [[SKIRT_TOP, 3.9], [LINE[0], 3.9], [1.76, 3.4], [1.9, 2.5], [1.98, 2.35]] },
      // above the lamps only on the cab sides under the hood (the face and its corners stay the hood's navy)
      { mat: "grey", front: [[1.98, 0.93], [2.35, 1.2], [2.85, 1.45], [3.4, 1.3]], back: [[1.98, 2.35], [2.14, 2.15], [2.45, 1.95], [2.73, 1.75], [3.4, 1.28]], top: 3.5 },
      // the cab side window (its black frame merges with the navy round it)
      { mat: "screen", face: true, ...CAB_WINDOW, top: 3.55 },
    ],
    sideFields: {
      // the first-class line under the cant line over the first two windows
      end: [{ mat: "yellow", pts: [[FIRST[0], 3.05], [FIRST[1], 3.05], [FIRST[1], 3.18], [FIRST[0], 3.18]] }],
    },
    // the distant model: the sides' bands, the cab's navy round the window, the white cheek
    lodSideFields: { end: [
      { d: [0, 1.6], bands: [[0, SKIRT_TOP, "navy"], [SKIRT_TOP, 2.6, "grey"], [2.6, 9, "navy"]] },
      { d: [1.6, 3.4], bands: [[0, SKIRT_TOP, "navy"], [SKIRT_TOP, 2.0, "grey"], [2.0, 9, "navy"]] },
      { d: [3.4, 4.6], bands: [[0, SKIRT_TOP, "navy"], [SKIRT_TOP, LINE[0], "grey"], [LINE[0], 2.3, "navy"], [2.3, CANT[0], "sky"], [CANT[0], CANT[1], "white"], [CANT[1], 9, "navy"]] },
    ] },
    endLettering: [
      { text: "REGIOSHARK", d: bd(19.9), y: 1.3, h: 0.15, mat: "navy" },
    ],
  };
}

/** The roof's cooler and air conditioning, the seam, the display, the skirt's grille, the power pack, the coupler and its cover. */
function sharkFittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const xs = (d0: number, d1: number): [number, number] => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const at = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => { const [a, e] = xs(d0, d1); block(m, mat, a, e, y0, y1, z0, z1); };
  m.scope("seam", () => {
    // the nose module's joint on the sides, over the motor bogie
    for (const sd of [1, -1]) sidePanel(m, b, X, sd, "seam", SEAM - 0.012, SEAM + 0.012, SKIRT_TOP + 0.02, S - 0.02, 0.004, 0.004);
  });
  m.scope("side display", () => {
    for (const sd of [1, -1]) {
      sidePanel(m, b, X, sd, "recess", DISPLAY[0], DISPLAY[1], 2.76, 2.96, 0.004, 0.004);
      sidePanel(m, b, X, sd, "display", DISPLAY[0] + 0.08, DISPLAY[0] + 0.5, 2.82, 2.9, 0.008, 0.002);
    }
  });
  m.scope("cab roof box", () => {
    // the short low box on the roof just behind the nose's seam (Brno and Rumburk photographs)
    const [d0, d1] = span(4.75, 6.6);
    at("navy", d0, d1, C - 0.05, C + 0.08, -0.7, 0.7);
    at("roofGrille", d0 + 0.3, d1 - 0.3, C + 0.08, C + 0.09, -0.5, 0.5);
  });
  m.scope("roof fairing", () => {
    // the long low fairing from the door to the joint (the engine's cooler and the air conditioning),
    // its grilles on the crown's flanks, and the condenser's two light grey fans over the Jacobs bogie
    const [d0, d1] = span(12.0, 21.2);
    at("navy", d0, d1, C - 0.05, C + 0.14, -0.82, 0.82);
    at("roofGrille", d0 + 0.5, d0 + 2.0, C + 0.14, C + 0.15, -0.6, 0.6);
    for (const sd of [1, -1]) crownPane(m, b, X, sd, "roofGrille", [d0 + 3.0, d0 + 5.0], [0.86, 0.98], 0.006);
    const [f0] = span(19.0, 19.0);
    for (let k = 0; k < 2; k++) {
      const a = f0 + k * 0.95;
      at("coolerG", a, a + 0.75, C + 0.14, C + 0.24, -0.38, 0.38);
      at("grille", a + 0.1, a + 0.65, C + 0.24, C + 0.25, -0.28, 0.28);
    }
  });
  m.scope("skirt grille", () => {
    // the power pack's air intake in the skirt ahead of the door
    const [g0, g1] = span(9.3, 11.3);
    for (const sd of [1, -1]) {
      sidePanel(m, b, X, sd, "grille", g0, g1, 0.5, 0.92, 0.004, 0.02);
      for (let k = 1; k < 4; k++) {
        const y = 0.5 + (0.42 * k) / 4;
        sidePanel(m, b, X, sd, "recess", g0 + 0.05, g1 - 0.05, y - 0.008, y + 0.008, 0.008, 0.004);
      }
    }
  });
  m.scope("underfloor", () => {
    // the MTU power pack and the ZF gearbox under the high floor, behind the motor bogie
    const [p0, p1] = span(6.2, 11.4);
    at("under", p0, p1, 0.3, 0.45, -1.0, 1.0);
  });
  if (car.end) m.scope("coupler", () => {
    // the Scharfenberg coupler in its recess and the red cover over its head
    const t = (d: number) => d - DJOIN;
    at("recess", t(-REACH + 0.08), t(0.5), 0.94, 1.06, -0.07, 0.07);
    at("grille", t(-REACH), t(-REACH + 0.16), 0.84, 1.16, -0.2, 0.2);
    at("couplerRed", t(-REACH + 0.16), t(0.3), 1.08, 1.38, -0.05, 0.4);
    // the crash boxes either side of the coupler recess, standing out of the chin to 0.15 m behind the
    // hood's lip: rounded white boxes, their fronts closed by horizontal slats
    for (const sd of [1, -1]) {
      const [z0, z1] = sd > 0 ? [0.62, 1.34] : [-1.34, -0.62];
      const ring = (g: number): Ring => roundRect(z0 + g, z1 - g, 0.8 + g, 1.6 - g, 0.16 - g);
      const [xf, xb, xr] = [X(t(0.15)), X(t(0.27)), X(t(0.8))];
      if (xf < xb) { m.sweep("grey", "x", ring(0.1), xf, ring(0), xb); m.sweep("grey", "x", ring(0), xb, ring(0), xr); }
      else { m.sweep("grey", "x", ring(0), xb, ring(0.1), xf); m.sweep("grey", "x", ring(0), xr, ring(0), xb); }
      for (let k = 0; k < 5; k++) {
        const y = 1.0 + k * 0.12;
        at("chinG", t(0.142), t(0.16), y, y + 0.035, z0 + 0.12, z1 - 0.12);
      }
    }
  });
}

export const CD844: ShinkansenSeries = {
  // 43.73 m over the couplers (the side's data panel, the SA139's 43,73 m), two cars of 21.865 m to the
  // joint; 2.88 m wide; the body 3.92 m high (4.185 m over the roof equipment)
  endLength: 21.865, midLength: 21.865, W: 1.44, Y: SKIRT_TOP, S, C, lean: 1.0, B: 0.32, A: SKIRT_TOP,
  tiltSection: { wa: 0.99, wl: 0.93 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  layout: {
    end: { doors: [[DOOR[0], DOOR[1], 1]], windows: [], rows: [LOW_WINDOWS, HIGH_WINDOWS] },
    middle: { doors: [[DOOR[0], DOOR[1], 1]], windows: [], rows: [LOW_WINDOWS, HIGH_WINDOWS] },
  },
  windows: [LOW, HIGH], windowW: 1.25, pitch: 1.45, door: [0.6, 2.86, 1.43, 2.6], doorW: DOOR[1] - DOOR[0], doorGlassW: 0.3, doorGlassPair: 0.72,
  // B'2'B': the motor bogie 4.83 m behind the coupling plane, the Jacobs bogie 17.04 m behind it (the data
  // panel's pivot distance); 2.1 m wheelbase (32MNb / 42ANb bogies); a lone car on its own bogie 2 m inside its inner end
  bogieCentres: 17.04, wheelR: 0.42, wheelbase: 2.1, jacobsInset: 2.0, endBogies: [bd(4.83), 21.865 - 0.25 - REACH - DJOIN - 2.0],
  traction: "diesel", cars: [2], exhaustAt: bd(10.4),
  fittings: sharkFittings,
  liveries: { cd: najbrt() },
  // 84.5 t empty (the data panel), 2 x 390 kW (MTU 6H 1800 R85L), 120 km/h
  weight: { end: 42, middle: 42 }, power: 390, maxspeed: 120,
};

const PARAMS = seriesParams(CD844);
export function cd844(v?: ParamValues): MeshBuilder { return buildSeries(CD844, PARAMS, v); }
export function cd844Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(CD844, PARAMS, v); }
export const CD844_DESIGN: ProceduralDesign = seriesDesign("proc-vehicle-cd-844", "CD 844 RegioShark", CD844, PARAMS, cd844, cd844Lod, "cd-844", "uic");
