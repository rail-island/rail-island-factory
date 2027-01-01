// DB class ET 170, from 1968 class 470 / 870 (MAN, O&K, Rathgeber, Wegmann, SSW, BBC; 1959 and 1967 -
// 1970): the three-car electric unit of the Hamburg S-Bahn, fed at 1,200 V DC from a side-contact
// conductor rail, so no pantograph. Drawn on the series kit (shinkansen.ts) with its own cab face,
// doors and fittings: a rounded front with three panes, the outer two bent round the corners, under a
// domed cab roof with one top lamp. The formation is end car 470.1 - middle car 870 - end car 470.4,
// Bo'Bo' + 2'2' + Bo'Bo'; four double sliding doors a side on every car, no gangways between the cars.
//
// One design `proc-vehicle-db-470`: the end car (the default), the middle car, or the whole unit;
// two liveries:
// - `blue`: dark blue with two cream lines as delivered (photo-s-bahn-hamburg-type-470-1, 470 426-8);
//   the first-class middle car's window band cream (photo-triebwagen-et-170);
// - `oceanBlue`: beige with an ocean blue window band (photo-hamburg-vht-2019-..., the museum unit
//   470 128-0); the middle car's yellow first-class line.
//
// Published figures (assets/db-470/SOURCES.md): 65.52 m over the couplers, 2.9 m wide, bogie centres
// 14.48 m (end car) and 13.06 m (middle car), wheelbase 2.6 m, wheels 950 mm, 111 t, 8 x 160 kW, 100 km/h,
// 68 first and 130 second class seats. The car lengths come from the pitch of the doors, equal on all
// cars, fitted through photo-hamburg-vht-2019-...: 4.89 m. See docs/models/db-470.md.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { MaterialSpec, Vec3 } from "./meshCore.ts";
import type { GameProperties, ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { openable, plugMove } from "./doors.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** Lengths over the couplers: 65.52 m for the unit. */
export const DB470_MID_LENGTH = 20.24;
export const DB470_END_LENGTH = (65.52 - DB470_MID_LENGTH) / 2;
/** Where the face meets the body: the cab's dome has reached the crown. */
const JOIN = 1.45;
/** The coupler's head ahead of the face's tip. */
const REACH = 0.25;
const END_BODY = DB470_END_LENGTH - JOIN - REACH - 0.15;
const MID_BODY = DB470_MID_LENGTH - 0.3;
/** Skirt's foot and top, belly, shoulder, crown; half width (2.9 m over the sides). */
const [B, A, Y, S, C, W] = [0.62, 0.8, 0.9, 3.3, 3.72, 1.45];

/** The passenger windows' sill and head, the bar under their opening upper part. */
export const DB470_WINDOWS: readonly [number, number] = [2.02, 2.92];
const WINDOW_BAR = 2.6;
/** The line under the windows and the one along the roof's edge. */
const WAIST: readonly [number, number] = [1.85, 1.94];
const CORNICE: readonly [number, number] = [3.13, 3.24];
/** The cab's panes: heights, the pillars' lat, how far the outer panes reach back round the corners. */
const PANE: readonly [number, number] = [2.03, 2.95];
const MIDDLE_PANE = 0.47;
const OUTER_PANE = 0.55;
const PANE_REAR = 0.6;
/** The cab's side window, d behind the tip. */
const CAB_WINDOW: readonly [number, number] = [0.78, 1.3];

/** The doors stand at one pitch on every car. */
const DOOR_PITCH = 4.89;
const DOOR = { half: 0.64, y: [1.06, 3.08] as Pt, glass: [2.0, 2.93] as Pt };
/** Door centres d behind the tip on the end car, behind the +X end wall on the middle car. */
export const DB470_END_DOORS = [0, 1, 2, 3].map((k) => 4.85 + k * DOOR_PITCH);
export const DB470_MID_DOORS = [-1.5, -0.5, 0.5, 1.5].map((k) => MID_BODY / 2 + k * DOOR_PITCH);
/** The crew's single sliding door on the left side alone, where the right side has its first window. */
const CREW: readonly [number, number] = [2.16, 2.82];

const door = (d: number): readonly [number, number, number] => [d - DOOR.half, d + DOOR.half, 1];
/** The pair of 1.14 m windows between a door at d and the next. */
const pair = (d: number): Array<readonly [number, number]> => [[d + DOOR_PITCH / 2 - 1.21, d + DOOR_PITCH / 2 - 0.07], [d + DOOR_PITCH / 2 + 0.07, d + DOOR_PITCH / 2 + 1.21]];
const ed = DB470_END_DOORS.map((d) => d - JOIN), md = DB470_MID_DOORS;
const END_WINDOWS = [...ed.slice(0, 3).flatMap(pair), [ed[3]! + 1.27, ed[3]! + 2.41] as const];
const MIDDLE_WINDOWS = [[md[0]! - 2.41, md[0]! - 1.27] as const, ...md.slice(0, 3).flatMap(pair), [md[3]! + 1.27, md[3]! + 2.41] as const];
/** The window behind the cab, on the right side (+Z) only. */
const FIRST_WINDOW: readonly [number, number] = [ed[0]! - 2.6, ed[0]! - 1.46];
const END: SeriesLayout = { doors: ed.map(door), windows: END_WINDOWS, rows: [END_WINDOWS, [FIRST_WINDOW]], rowSides: [0, 1] };
const MIDDLE: SeriesLayout = { doors: md.map(door), windows: MIDDLE_WINDOWS, rows: [MIDDLE_WINDOWS, []], rowSides: [0, 1] };

// ---------------------------------------------------------------------------
// the face

/** The centre line [y, d behind the tip]: upright to the waist, the panes leaning back a little, then the long dome. */
const PROFILE: Pt[] = [
  [B, 0.05], [A, 0.04], [1.3, 0.005], [WAIST[1], 0], [PANE[1], 0.06], [CORNICE[1], 0.1], [S, 0.13], [3.4, 0.23], [3.5, 0.4], [3.6, 0.68], [3.67, 1.0], [C, JOIN],
];
const RECESS = { hw: 0.55, top: 1.3 };
const LAMPS = { lat: 0.86, head: 1.63, tail: 1.29, r: 0.145 };
const TOP_LAMP = { y: 3.47, r: 0.14 };

/** A rounded corner's bite out of a pane's height, x inside its upright edge. */
const bite = (x: number, r: number): number => (x >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - x) * (r - x))));
/** An outer pane grown by g: from its pillar round the corner to its rear edge on the cab's side. */
const outerPane = (mat: string, name: string, sign: number, g: number): NoseLayer => ({
  mat, name, where: { y: [PANE[0] - g, PANE[1] + g] },
  inside: (q: NoseQuery): boolean => {
    const x = q.lat * sign - OUTER_PANE + g, back = PANE_REAR + g - q.d;
    if (x < 0 || back < 0) return false;
    const t = bite(x, 0.1 + g) + bite(back, 0.07 + g);
    return q.y >= PANE[0] - g + t && q.y <= PANE[1] + g - t;
  },
});
const sideWindow = (mat: string, name: string, sign: number, g: number): NoseLayer => ({
  mat, name, where: { side: true, y: [PANE[0] - g, PANE[1] + g] },
  inside: (q: NoseQuery): boolean => {
    const a = q.d - CAB_WINDOW[0] + g, e = CAB_WINDOW[1] + g - q.d;
    if (!q.side || q.lat * sign < 0 || a < 0 || e < 0) return false;
    const t = bite(a, 0.07 + g) + bite(e, 0.07 + g);
    return q.y >= PANE[0] - g + t && q.y <= PANE[1] + g - t;
  },
});

const fan = (pts: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!); return out; };
const disc = (r: number, n: number): Pt[] => ngon(n, r, Math.PI / n).map((p): Pt => [p[0], p[1]]);
/** A rounded rectangle round (0, 0). */
const plaque = (hw: number, hh: number, r: number): Pt[] => {
  const out: Pt[] = [], corners: ReadonlyArray<readonly [number, number, number]> = [[hw - r, hh - r, 0], [r - hw, hh - r, 1], [r - hw, r - hh, 2], [hw - r, r - hh, 3]];
  for (const [cx, cy, q] of corners) for (let k = 0; k <= 3; k++) { const a = ((q + k / 3) * Math.PI) / 2; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
};
/** Text centred at lat, its foot at y. */
const word = (text: string, lat: number, y: number, h: number, w: number, stroke: number): Pt[] => { const gap = w * 0.3; return strokeText(text, lat - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, stroke); };

/** The recess in the front and the Scharfenberg coupler in it, its head on the coupling plane. */
function coupler(m: MeshBuilder, X: (d: number) => number): void {
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("recess", () => {
    box("recess", 0.62, 0.66, B + 0.02, RECESS.top + 0.05, -RECESS.hw - 0.05, RECESS.hw + 0.05);
    box("recess", 0.06, 0.62, RECESS.top + 0.01, RECESS.top + 0.05, -RECESS.hw - 0.05, RECESS.hw + 0.05);
    for (const s of [1, -1]) box("recess", 0.08, 0.62, B + 0.02, RECESS.top + 0.01, Math.min(s * (RECESS.hw + 0.01), s * (RECESS.hw + 0.05)), Math.max(s * (RECESS.hw + 0.01), s * (RECESS.hw + 0.05)));
  });
  // its floor over the face's own underside
  m.scope("recess floor", () => box("recess", 0.1, 0.62, B + 0.02, B + 0.05, -RECESS.hw - 0.01, RECESS.hw + 0.01));
  m.scope("coupler", () => {
    box("coupler", -0.05, 0.6, 0.93, 1.07, -0.09, 0.09);
    // the head: its square face with cone and cup, the electric coupler's roller cover over it
    box("coupler", -REACH + 0.03, -0.05, 0.84, 1.14, -0.21, 0.21);
    const round = (mat: string, z: number, r0: number, d0: number, r1: number, d1: number): void => m.sweep(mat, "x", ngon(10, r0, Math.PI / 10, z, 0.99), X(d0), ngon(10, r1, Math.PI / 10, z, 0.99), X(d1));
    round("steel", -0.1, 0.075, -REACH + 0.03, 0.04, -REACH);
    round("recess", 0.1, 0.075, -REACH + 0.03, 0.07, -REACH + 0.02);
    box("steel", -0.14, 0.1, 1.17, 1.27, -0.33, 0.33);
    box("coupler", -0.1, 0.1, 1.13, 1.17, -0.16, 0.16);
    // the brake hose hanging beside it
    m.rod("recess", [X(-0.08), 0.86, 0.3], [X(-0.12), 0.6, 0.27], 0.022, 6);
    m.rod("recess", [X(-0.12), 0.6, 0.27], [X(-0.06), 0.52, 0.12], 0.022, 6);
    m.rod("recess", [X(0.12), 1.0, 0.36], [X(-0.08), 0.86, 0.3], 0.022, 6);
  });
}

function faceFittings(m: MeshBuilder, n: CabNose, ocean: boolean): void {
  const e = n.s.e, X = (d: number): number => e * (n.s.xTip - d);
  coupler(m, X);
  m.scope("lamps", () => {
    for (const s of [1, -1]) for (const [y, lens] of [[LAMPS.head, "lampHead"], [LAMPS.tail, "lampTail"]] as const) {
      n.plate("chrome", s * LAMPS.lat, y, disc(LAMPS.r, 16), 0.055, 0.09);
      n.plate(lens, s * LAMPS.lat, y, disc(LAMPS.r * (lens === "lampHead" ? 0.76 : 0.6), 16), 0.062, 0.006);
    }
  });
  m.scope("top lamp", () => {
    const ring = (r: number): [number, number][] => ngon(16, r, Math.PI / 16, 0, TOP_LAMP.y);
    m.sweep("roofG", "x", ring(TOP_LAMP.r), X(0.22), ring(TOP_LAMP.r), X(0.5), true);
    m.sweep("roofG", "x", ring(TOP_LAMP.r), X(0.5), ring(0.05), X(0.95), false);
    m.sweep("chrome", "x", ring(TOP_LAMP.r + 0.008), X(0.225), ring(TOP_LAMP.r + 0.008), X(0.18), true);
    m.sweep("lampHead", "x", ring(TOP_LAMP.r * 0.78), X(0.185), ring(TOP_LAMP.r * 0.7), X(0.165), true);
  });
  m.scope("horn and aerial", () => {
    m.rod("recess", [X(0.85), 3.55, -0.5], [X(0.85), 3.77, -0.5], 0.02, 6);
    m.sweep("recess", "x", ngon(8, 0.055, 0, -0.5, 3.79), X(0.68), ngon(8, 0.025, 0, -0.5, 3.79), X(0.98));
    m.loft("aerial", ngon(8, 0.055, 0, X(1.1), 0), 3.62, ngon(8, 0.035, 0, X(1.1), 0), 3.84);
  });
  // a plaque and its lettering lie in one plane, off the bowed front
  const flat = (y0: number, proud: number, mat: string, tris: readonly Pt[], lat = 0): void => {
    const q = n.frameAt(0, y0);
    m.facets(mat, tris.map((t): Vec3 => {
      const u = t[0] + lat, v = t[1];
      return [q.p[0] + q.n[0] * proud + q.t[0] * u + q.b[0] * v, q.p[1] + q.n[1] * proud + q.t[1] * u + q.b[1] * v, q.p[2] + q.n[2] * proud + q.t[2] * u + q.b[2] * v];
    }), q.n);
  };
  m.scope("blind", () => {
    const y = 3.135;
    n.plate("blindFrame", 0, y, plaque(0.5, 0.125, 0.045), 0.02, 0.07);
    flat(y, 0.024, "blind", fan(plaque(0.455, 0.085, 0.02)));
    if (ocean) flat(y, 0.028, "signGreen", fan(plaque(0.12, 0.075, 0.01)), -0.315);
    flat(y, 0.032, ocean ? "white" : "ink", word("S2", -0.315, -0.055, 0.11, 0.07, 0.018));
    flat(y, 0.032, "ink", word("ALTONA", 0.13, -0.055, 0.11, 0.07, 0.016));
  });
  m.scope("emblem", () => {
    if (ocean) {
      // the DB emblem: red frame and letters on white
      n.plate("red", 0, 1.62, plaque(0.23, 0.165, 0.055), 0.008, 0.03);
      flat(1.62, 0.011, "white", fan(plaque(0.185, 0.12, 0.03)));
      flat(1.62, 0.014, "red", word("DB", 0, -0.08, 0.16, 0.12, 0.034));
    } else {
      // the S-Bahn's round one
      n.plate("white", 0, 1.58, disc(0.205, 24), 0.008, 0.03);
      flat(1.58, 0.011, "red", fan(disc(0.195, 24)));
      flat(1.58, 0.014, "white", word("S", 0, -0.125, 0.25, 0.17, 0.05));
    }
  });
}

function face(ocean: boolean): SeriesCabFace {
  const rows = [...new Set([...PROFILE.map((p) => p[0]), 1.0, RECESS.top, WAIST[0], PANE[0], 2.5, CORNICE[0], 3.45, 3.55, 3.64, 3.7])].sort((a, b) => a - b);
  return {
    dJoin: JOIN, dSide: 0.7, reach: REACH, first: 4.05, roofFrom: S, bulge: 0.09, tolerance: 0.012, cols: [4, 6, 1, 1],
    profile: PROFILE, rows,
    corner: [[B, 0.5], [S, 0.52], [3.5, 0.5], [3.6, 0.4], [3.68, 0.2], [C, 0.04]],
    cornerDepth: [[B, 0.4], [S, 0.42], [3.5, 0.5], [3.6, 0.4], [3.68, 0.2], [C, 0.01]],
    bands: (l) => l.bands, wrap: true,
    masks: [{ lat: [-MIDDLE_PANE - 0.03, MIDDLE_PANE + 0.03], y: [PANE[0] - 0.03, PANE[1] + 0.03], r: 0.13, mat: "seal" }],
    panes: [{ lat: [-MIDDLE_PANE, MIDDLE_PANE], y: PANE, r: 0.1 }],
    fields: [{ mat: "__hole__", pts: [[-RECESS.hw, RECESS.top], [RECESS.hw, RECESS.top], [RECESS.hw, B - 0.01], [-RECESS.hw, B - 0.01]] }],
    layers: [1, -1].flatMap((s) => [
      outerPane("seal", s > 0 ? "right seal" : "left seal", s, 0.03), outerPane("cabGlass", s > 0 ? "right pane" : "left pane", s, 0),
      sideWindow("seal", s > 0 ? "right side seal" : "left side seal", s, 0.03), sideWindow("cabGlass", s > 0 ? "right side window" : "left side window", s, 0),
    ]),
    lodGlass: { hw: 1.2, y: PANE },
    wipers: [[[1.02, 2.99], [0.68, 2.45]], [[-1.02, 2.99], [-0.68, 2.45]]],
    fittings: (m, n) => faceFittings(m, n, ocean),
  };
}

// ---------------------------------------------------------------------------
// the liveries

type Bands = ReadonlyArray<readonly [number, number, string]>;
const PAINT: Record<string, MaterialSpec> = {
  seal: c("#17191b", 0.6), recess: c("#1b1c1e", 0.85), coupler: c("#3b3d3f", 0.6), steel: c("#777d80", 0.4), chrome: c("#b4babc", 0.28),
  aerial: c("#d9d9d2", 0.5), blindFrame: c("#5b6468", 0.5), blind: c("#d8dbd2", 0.35), signGreen: c("#4c9a63", 0.4), ink: c("#1f2224", 0.5), white: c("#f1f0ea", 0.4), red: c("#c4202a", 0.4),
  step: c("#4a4a4c", 0.5), vent: c("#6a7076", 0.6), hem: c("#2f2a28", 0.8), panelSeam: c("#141313", 0.85), shoe: c("#a8322c", 0.6), under: c("#262324", 0.85),
  cabGlass: { color: "#3a474f", metallic: 0.2, roughness: 0.12, glass: true },
  lampHead: { color: "#e6e4d6", roughness: 0.18, lamp: { role: "head" } }, lampTail: { color: "#7e1a1c", roughness: 0.2, lamp: { role: "tail" } },
};
/** Dark blue with two cream lines; the first-class middle car cream between them. */
const BLUE_SIDES: Bands = [[0, A, "hem"], [A, WAIST[0], "body"], [WAIST[0], WAIST[1], "line"], [WAIST[1], CORNICE[0], "body"], [CORNICE[0], CORNICE[1], "line"], [CORNICE[1], 9, "body"]];
const BLUE_MIDDLE: Bands = [[0, A, "hem"], [A, WAIST[0], "body"], [WAIST[0], CORNICE[1], "line"], [CORNICE[1], 9, "body"]];
/** Beige under an ocean blue window band; the line at the roof's edge beige, yellow on the first-class middle car. */
const oceanSides = (line: string): Bands => [[0, A, "hem"], [A, WAIST[1], "body"], [WAIST[1], CORNICE[0], "band"], [CORNICE[0], CORNICE[1], line], [CORNICE[1], 9, "band"]];

const blue = (number: string, bands: Bands, ink: string): ShinkansenLivery => ({
  title: "Blue", number, bands, lodSides: bands, roof: "roofG", skirt: "hem",
  palette: { ...PAINT, body: c("#2b3c55", 0.42), line: c("#e4dcb6", 0.45), roofG: c("#76828e", 0.6), frame: c("#c9cdc9", 0.4), edge: c("#ddd6b4", 0.5), step: c("#a4abae", 0.45), lettering: c(ink, 0.5) },
});
const ocean = (number: string, line: string): ShinkansenLivery => ({
  title: "Ocean blue", number, bands: oceanSides(line), lodSides: oceanSides(line), roof: "roofG", skirt: "hem",
  palette: { ...PAINT, body: c("#e2d8ae", 0.42), band: c("#1d5b7c", 0.4), line: c("#ebe5c8", 0.45), yellow: c("#e5b02c", 0.42), roofG: c("#5c6167", 0.6), frame: c("#c9cdc9", 0.4), edge: c("#6f7577", 0.5), lettering: c("#eceade", 0.5) },
});

// ---------------------------------------------------------------------------
// the doors and the fittings

/** A leaf painted in the side's bands between two heights. */
function leaf(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, bands: Bands, d0: number, d1: number, y0: number, y1: number): void {
  for (const [a, e, mat] of bands) if (Math.min(e, y1) - Math.max(a, y0) > 1e-6) sidePanel(m, b, X, s, mat, d0, d1, Math.max(a, y0), Math.min(e, y1), 0.008, 0.006);
}
/** A leaf's tall narrow window with rounded corners round d. */
function leafWindow(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d: number): void {
  const [y0, y1] = DOOR.glass, ym = (y0 + y1) / 2, pane = (hw: number, hh: number, r: number): Pt[] => fan(plaque(hw, hh, r)).map((p): Pt => [d + p[0], ym + p[1]]);
  sideDecal(m, b, X, s, "frame", pane(0.2, (y1 - y0) / 2, 0.09), 0.0105);
  sideDecal(m, b, X, s, "glass", pane(0.175, (y1 - y0) / 2 - 0.025, 0.07), 0.0135);
}

/** One double sliding door: two leaves in the side's paint, each with its window, the closing edges and handles between them. */
const drawDoor = (bands: Bands) => (m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number): boolean => {
  const dm = (d0 + d1) / 2, [y0, y1] = DOOR.y, f = 0.025;
  m.scope("frame", () => {
    for (const [a, e] of [[d0, d0 + f], [d1 - f, d1]] as const) sidePanel(m, b, X, s, "seal", a, e, y0, y1, 0.004, 0.03);
    sidePanel(m, b, X, s, "seal", d0 + f, d1 - f, y1 - 0.02, y1, 0.004, 0.03);
    sidePanel(m, b, X, s, "under", d0 + f, d1 - f, y0, y0 + 0.02, 0.004, 0.03);
  });
  for (const k of [-1, 1]) {
    const [near, far] = [dm + k * 0.03, dm + k * (DOOR.half - f)], dx = X(d0 + k * DOOR.half) - X(d0);
    openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
      mm.scope("leaf", () => leaf(mm, b, X, s, bands, Math.min(near, far), Math.max(near, far), y0 + 0.02, y1 - 0.02));
      mm.scope("closing edge", () => {
        sidePanel(mm, b, X, s, "seal", Math.min(dm, dm + k * 0.008), Math.max(dm, dm + k * 0.008), y0 + 0.02, y1 - 0.02, 0.009, 0.012);
        sidePanel(mm, b, X, s, "edge", Math.min(dm + k * 0.008, near), Math.max(dm + k * 0.008, near), y0 + 0.02, y1 - 0.02, 0.012, 0.012);
      });
      mm.scope("window", () => leafWindow(mm, b, X, s, dm + k * 0.34));
      mm.scope("handle", () => sidePanel(mm, b, X, s, "steel", Math.min(near, near + k * 0.05), Math.max(near, near + k * 0.05), 2.13, 2.36, 0.03, 0.02));
    }));
  }
  return true;
};

type CarAt = { end: boolean; length: number; trucks: readonly number[] };
const fittings = (l: "blue" | "oceanBlue", bands: Bands) => (m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: CarAt): void => {
  const L = car.length;
  const blk = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const windows = car.end ? END_WINDOWS : MIDDLE_WINDOWS;
  m.scope("window bars", () => {
    // the opening upper part's lower edge
    for (const s of [1, -1]) for (const [a, e] of car.end && s > 0 ? [...windows, FIRST_WINDOW] : windows) sidePanel(m, b, X, s, "frame", a + 0.03, e - 0.03, WINDOW_BAR, WINDOW_BAR + 0.035, 0.022, 0.012);
  });
  m.scope("step rails", () => {
    // the rail along the platform's edge, under the doors, the end car's from the cab's corner on
    for (const s of [1, -1]) blk("step", car.end ? 0.72 - JOIN : 0.35, L - 0.35, 0.9, 1.035, Math.min(s * (W - 0.02), s * (W + 0.045)), Math.max(s * (W - 0.02), s * (W + 0.045)));
  });
  if (car.end) m.scope("crew door", () => {
    // one leaf on the left side: its window, the closing edge at the rear, the handrail ahead of it
    const [a, e] = [CREW[0] - JOIN, CREW[1] - JOIN], [y0, y1] = DOOR.y;
    sidePanel(m, b, X, -1, "seal", a, a + 0.02, y0, y1, 0.004, 0.03);
    sidePanel(m, b, X, -1, "seal", a + 0.02, e, y1 - 0.02, y1, 0.004, 0.03);
    leaf(m, b, X, -1, bands, a + 0.02, e - 0.05, y0, y1 - 0.02);
    sidePanel(m, b, X, -1, "edge", e - 0.05, e - 0.02, y0, y1 - 0.02, 0.012, 0.012);
    sidePanel(m, b, X, -1, "seal", e - 0.02, e, y0, y1 - 0.02, 0.006, 0.012);
    leafWindow(m, b, X, -1, (a + e) / 2 + 0.03);
    sidePanel(m, b, X, -1, "steel", e - 0.11, e - 0.05, 2.13, 2.36, 0.03, 0.02);
    m.rod("steel", [X(a - 0.05), 1.25, -W - 0.04], [X(a - 0.05), 2.12, -W - 0.04], 0.013, 6);
    for (const y of [1.25, 2.12]) m.rod("steel", [X(a - 0.05), y, -W + 0.01], [X(a - 0.05), y, -W - 0.04], 0.013, 6);
  });
  if (l === "oceanBlue") m.scope("class numbers", () => {
    for (const s of [1, -1]) (car.end ? ed : md).forEach((d, i) => {
      for (const k of [-1, 1]) {
        // none between the crew door and the first door
        if (car.end && i === 0 && k < 0 && s < 0) continue;
        sideLettering(m, b, X, s, car.end ? "2" : "1", d + k * 0.93, 2.42, 0.2, "lettering", 0.004, 0.034);
      }
    });
  });
  m.scope("roof ventilators", () => {
    for (let d = car.end ? 1.6 : 1.3; d < L - 0.9; d += DOOR_PITCH / 2) {
      const hood = (z: number, y: number): [number, number][] => [[-z, C - 0.05], [z, C - 0.05], [z * 0.75, y], [-z * 0.75, y]];
      const [x0, x1] = [Math.min(X(d - 0.35), X(d + 0.35)), Math.max(X(d - 0.35), X(d + 0.35))];
      m.sweep("vent", "x", hood(0.3, C + 0.055), x0, hood(0.3, C + 0.055), x1);
    }
  });
  m.scope("underfloor", () => {
    // the equipment's deep dark side panels between the bogies, slanting in at both ends
    const [d0, d1] = [car.trucks[0]! + 2.15, car.trucks[1]! - 2.15], foot = 0.34, z = 1.27;
    const at = (d: number, y: number): Vec3 => [X(d), y, z];
    m.slab("under", [at(d0, B + 0.03), at(d1, B + 0.03), at(d1 - 0.45, foot), at(d0 + 0.45, foot)], [0, 0, -2 * z]);
    const n = 5;
    for (const s of [1, -1]) for (let i = 1; i < n; i++) { const d = d0 + ((d1 - d0) * i) / n; blk("panelSeam", d - 0.012, d + 0.012, foot + 0.03, B - 0.01, Math.min(s * (z - 0.01), s * (z + 0.006)), Math.max(s * (z - 0.01), s * (z + 0.006))); }
  });
  m.scope("collector shoes", () => {
    // the conductor rail's shoes hang on beams at the bogies' sides
    for (const t of car.trucks) for (const s of [1, -1]) {
      blk("shoe", t - 0.16, t + 0.16, 0.34, 0.42, Math.min(s * 1.16, s * 1.42), Math.max(s * 1.16, s * 1.42));
      blk("under", t - 0.4, t + 0.4, 0.42, 0.54, Math.min(s * 1.12, s * 1.24), Math.max(s * 1.12, s * 1.24));
    }
  });
};

// ---------------------------------------------------------------------------
// the series

function series470(key: "blue" | "oceanBlue"): ShinkansenSeries {
  const o = key === "oceanBlue";
  // both liveries are listed for the parameter; only this series' own is drawn
  const ends = { blue: blue("470 426-8", BLUE_SIDES, "#eceade"), oceanBlue: ocean("470 128-0", "line") };
  const mids = { blue: blue("870 126-0", BLUE_MIDDLE, "#26354c"), oceanBlue: ocean("870 128-6", "yellow") };
  const middle: Partial<ShinkansenSeries> = { liveries: mids, drawDoor: drawDoor(mids[key].bands as Bands), fittings: fittings(key, mids[key].bands as Bands) };
  return {
    endLength: DB470_END_LENGTH, midLength: DB470_MID_LENGTH, W, Y, S, C, lean: 1.0, B, A, tiltSection: { wa: 1, wl: 1, roofPower: 2.3 },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(o),
    windows: [DB470_WINDOWS, DB470_WINDOWS], windowW: 1.14, pitch: 1.28, windowCornerR: 0.06, windowFrameMat: "frame",
    door: [DOOR.y[0], DOOR.y[1], DOOR.glass[0], DOOR.glass[1]], doorW: 2 * DOOR.half, drawDoor: drawDoor(ends[key].bands as Bands),
    layout: { end: END, middle: MIDDLE },
    bogieCentres: 14.48, wheelR: 0.475, wheelbase: 2.6, wholeSkirt: true,
    endBogies: [3.0 - JOIN, 17.48 - JOIN], midBogies: [(MID_BODY - 13.06) / 2, (MID_BODY + 13.06) / 2],
    metro: true, noGangways: true, ownCabCoupler: true,
    // the number ahead of the crew door, on the middle car in the pier behind its first door
    endNumberAt: [1.79 - JOIN - END_BODY / 2, 2.1, 0.085], numberAt: [md[0]! - 0.94 - MID_BODY / 2, 2.12, 0.055],
    fittings: fittings(key, ends[key].bands as Bands), middleCarAt: () => middle,
    cars: [3], minCars: 3,
    liveries: ends,
    // 111 t in service for the unit; only the end cars are motored, 4 x 160 kW each
    weight: { end: 40, middle: 31 }, power: 640, maxspeed: 100,
  };
}

const SERIES = { blue: series470("blue"), oceanBlue: series470("oceanBlue") };
export const DB470: ShinkansenSeries = SERIES.blue;
const P = seriesParams(DB470);

/** A lone middle car takes its own fields too (the kit asks `middleCarAt` in a train only). */
const lone = (s: ShinkansenSeries): ShinkansenSeries => ({ ...s, ...s.middleCarAt!(3, 1) });
const MIDDLES = { blue: lone(SERIES.blue), oceanBlue: lone(SERIES.oceanBlue) };
const series = (v?: ParamValues): ShinkansenSeries => {
  const o = (v?.livery ?? "blue") === "oceanBlue";
  if (v?.unit === "middleCar") return o ? MIDDLES.oceanBlue : MIDDLES.blue;
  return o ? SERIES.oceanBlue : SERIES.blue;
};

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function db470(v?: ParamValues): MeshBuilder { return buildSeries(series(v), P, v); }
export function db470Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(series(v), P, v); }

/** Only the end cars are motored: the middle car draws nothing, the unit 1,280 kW. */
export function db470Game(g: GameProperties): GameProperties {
  return { ...g, weight: 40, power: 640, accel: null, variants: [{ params: { unit: "middleCar" }, weight: 31, power: 0 }, { params: { unit: "train" }, weight: 111, power: 1280 }] };
}

export const DB470_DESIGNS: ProceduralDesign[] = [((d) => ({ ...d, game: db470Game(d.game!) }))(seriesDesign("proc-vehicle-db-470", "DB 470/870", DB470, P, db470, db470Lod, "db-470", "uic"))];
