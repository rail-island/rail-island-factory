// The CD ComfortJet's cars behind the cab face (cdComfortJetNose.ts): the paint of the driving trailer's
// cab side, the window bands, displays, plates and lettering, the ribbed roof with its air-conditioning
// panel, the skirts with their louvred openings, the coaches' ends and the SF 400 bogies.
//
// Measured on the photographs in assets/cd-comfortjet/ (SOURCES.md) through their fitted cameras, the
// coaches' on both body ends (26.0 m). On the driving trailer d is metres behind the buffer beam's front,
// on a coach behind its front end wall; the end coach Bdmpz is laid out from its locomotive end and turned.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { CD_EMBLEM_ASPECT } from "./cdLogo.ts";
import { edgeAt } from "./seriesCab.ts";
import type { LeafShape } from "./usTransit.ts";
import { EMBLEM_TRIS, FOLD, JOIN } from "./cdComfortJetNose.ts";

type At = (d: number) => number;
export type Kind = "drivingTrailer" | "first" | "restaurant" | "coach" | "bike";

/** The body's section: half width, belly, shoulder, crown, lean at the shoulder, the skirt's hem and its half width. */
export const BODY = { W: 1.4125, Y: 1.15, S: 3.42, C: 4.05, lean: 0.962, B: 0.44, A: FOLD, wa: 0.998, wl: 0.93 } as const;
/** The roof between the shoulder and the crown [half width, y]: a flat inclined flank up to a corner and a nearly flat crown (read off the coaches' open ends at Decin and InnoTrans). */
export const ROOF: readonly Pt[] = [[1.322, 3.5], [1.165, 3.71], [1.0, 3.93], [0.945, 3.985], [0.5, 4.04]];
/** The lengths of the driving trailer from the beam to its inner end wall and of a coach's body. */
export const DT_BODY_END = 26.27;
export const COACH_BODY = 26.0;

/** The sides' paint: the navy line, the yellow line of the first class, the white line at the cant rail; the panes and the black band round them. */
export const NAVY_LINE: readonly [number, number] = [1.75, 1.89];
export const YELLOW: readonly [number, number] = [3.16, 3.27];
export const CANT: readonly [number, number] = [3.27, 3.42];
export const WIN: readonly [number, number] = [2.05, 2.87];
const BAND: readonly [number, number] = [2.01, 2.91];
/** The doors: sill and head, the leaf's tall rounded window. */
export const DOOR: readonly [number, number, number, number] = [0.74, 3.19, 1.42, 2.87];

// ---------------------------------------------------------------------------
// layouts

type Span = readonly [number, number];
export type Door = readonly [number, number, number];
export interface Layout {
  doors: Door[];
  windows: Span[];
  /** The black bands the panes stand in. */
  bands: Span[];
  /** The large destination display beside a door and the small one with the red box under it (left edges, d). */
  display: number;
  small: number;
  /** The centres of the CD emblem with the name and of the ComfortJet wordmark; the grille plate in the white. */
  name: number;
  mark: number;
  plate: number;
}
/** Panes w wide, `pitch` apart, a wider pillar after the pane `wide`. */
const row = (d0: number, n: number, w: number, pitch: number, wide: number): Span[] => Array.from({ length: n }, (_, i): Span => { const d = d0 + i * pitch + (i > wide ? 0.27 : 0); return [d, d + w]; });

/** Afmpz: the door 6.2 m behind the beam; a short pane, then seven with a wider pillar after the fourth, all in one band (Praha-Sedlec). */
const DT: Layout = {
  doors: [[6.24, 7.36, -1], [DT_BODY_END - 1.32, DT_BODY_END - 0.28, 1]],
  windows: [[8.0, 9.06], ...row(9.47, 7, 1.46, 1.84, 3)], bands: [[7.93, 22.33]],
  display: 4.62, small: 23.65, name: 20.9, mark: 10.0, plate: 15.6,
};
const doors = (): Door[] => [[0.4, 1.55, -1], [COACH_BODY - 1.55, COACH_BODY - 0.4, 1]];
/** The coaches' panes: a short one, then ten, a wider pillar after the fifth (Praha-Sedlec). */
const COACH: Layout = {
  doors: doors(), windows: [[2.55, 3.9], ...row(4.35, 10, 1.46, 1.87, 4)], bands: [[2.48, 23.0]],
  display: 23.75, small: 2.55, name: 5.75, mark: 20.2, plate: 13.0,
};
/** BRmpz (InnoTrans 2024): the windowless catering door, three panes of the restaurant, the bar's blank stretch and two more in one band, the four of the second class. */
const REST: Layout = {
  doors: [[0.38, 1.34, -1], [COACH_BODY - 1.55, COACH_BODY - 0.4, 1]], windows: [[2.6, 4.2], [4.65, 6.22], [6.68, 8.2], [10.6, 12.13], [12.5, 14.02], [14.76, 16.2], [16.58, 18.02], [18.4, 19.84], [20.22, 21.66]], bands: [[2.53, 14.09], [14.69, 21.73]],
  display: 23.75, small: 22.7, name: 20.6, mark: 11.5, plate: 9.2,
};
/** Bdmpz from the locomotive's end (Decin hl.n.): the bicycle room's blank wall with its pictogram, ten panes, a wider pillar after the fourth. */
const BIKE_FROM_LOCO: Layout = {
  doors: doors(), windows: row(4.96, 10, 1.5, 1.88, 3), bands: [[4.89, 23.72]],
  display: 23.8, small: 3.0, name: 6.45, mark: 21.4, plate: 13.7,
};
const turned = (s: Span): Span => [COACH_BODY - s[1], COACH_BODY - s[0]];
const BIKE: Layout = {
  doors: [[0.4, 1.55, -1], [COACH_BODY - 1.8, COACH_BODY - 0.65, 1]], windows: [...BIKE_FROM_LOCO.windows].reverse().map(turned), bands: BIKE_FROM_LOCO.bands.map(turned),
  display: COACH_BODY - BIKE_FROM_LOCO.display - 0.62, small: COACH_BODY - BIKE_FROM_LOCO.small - 0.32, name: COACH_BODY - BIKE_FROM_LOCO.name, mark: COACH_BODY - BIKE_FROM_LOCO.mark, plate: COACH_BODY - BIKE_FROM_LOCO.plate - 0.95,
};
export const LAYOUTS: Record<Kind, Layout> = { drivingTrailer: DT, first: COACH, restaurant: REST, coach: COACH, bike: BIKE };

// ---------------------------------------------------------------------------
// flat paint on the sides

/** The side's half width at height y: the skirt tapering under the fold, the wall leaning in to the shoulder. */
function zAt(y: number): number {
  const b = BODY;
  if (y < b.A) return b.W * (b.wl + ((b.wa - b.wl) * (y - b.B)) / (b.A - b.B));
  if (y < b.Y) return b.W * (b.wa + ((1 - b.wa) * (y - b.A)) / (b.Y - b.A));
  return b.W * (1 - ((1 - b.lean) * (y - b.Y)) / (b.S - b.Y));
}
/** The part of a convex outline over (or under) height h. */
function cut(poly: readonly Pt[], h: number, over: boolean): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!, ka = over ? a[1] >= h : a[1] <= h, kb = over ? b[1] >= h : b[1] <= h;
    if (ka) out.push(a);
    if (ka !== kb) { const t = (h - a[1]) / (b[1] - a[1]); if (t > 1e-9 && t < 1 - 1e-9) out.push([a[0] + (b[0] - a[0]) * t, h]); }
  }
  return out;
}
/** A convex outline [d, y] painted on side s, `proud` off it, cut along the side's folds. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  const pts: Vec3[] = [];
  const slabs: ReadonlyArray<readonly [number, number]> = [[-1, BODY.A], [BODY.A, BODY.Y], [BODY.Y, 9]];
  for (const h of slabs) {
    const q = cut(cut(poly, h[0], true), h[1], false);
    for (let i = 1; i + 1 < q.length; i++) {
      const a = q[0]!, b = q[i]!, c = q[i + 1]!;
      if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) < 1e-6) continue;
      for (const p of [a, b, c]) pts.push([X(p[0]), p[1], s * (zAt(p[1]) + proud)]);
    }
  }
  if (pts.length) m.facets(mat, pts, [0, 0, s]);
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
function rounded(d0: number, d1: number, y0: number, y1: number, r: number, k = 3): Pt[] {
  const out: Pt[] = [], corners: ReadonlyArray<readonly [number, number, number]> = [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]];
  for (const q of corners) for (let i = 0; i <= k; i++) { const a = ((q[2] + (90 * i) / k) * Math.PI) / 180; out.push([q[0] + r * Math.cos(a), q[1] + r * Math.sin(a)]); }
  return out;
}
/** The hairline outline of a rectangle. */
function outline(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, w: number, proud: number): void {
  flat(m, X, s, mat, rect(d0, d1, y0, y0 + w), proud); flat(m, X, s, mat, rect(d0, d1, y1 - w, y1), proud);
  flat(m, X, s, mat, rect(d0, d0 + w, y0 + w, y1 - w), proud); flat(m, X, s, mat, rect(d1 - w, d1, y0 + w, y1 - w), proud);
}
/** Paint between two edges [d, y] over the stations ds. */
function strip(m: MeshBuilder, X: At, s: number, mat: string, ds: readonly number[], low: (d: number) => number, high: (d: number) => number, proud: number): void {
  for (let i = 0; i + 1 < ds.length; i++) {
    const a = ds[i]!, b = ds[i + 1]!, q: Pt[] = [[a, low(a)], [b, low(b)]];
    if (high(b) - low(b) > 1e-6) q.push([b, high(b)]);
    if (high(a) - low(a) > 1e-6) q.push([a, high(a)]);
    if (q.length > 2) flat(m, X, s, mat, q, proud);
  }
}
/** Triangles in reading order, [u, v] from (d, y) where d is the left end as read, on side s of a car facing e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void {
  m.facets(mat, tris.map((t): Vec3 => [X(d - s * e * t[0]), y + t[1], s * (zAt(y + t[1]) + proud)]), [0, 0, s]);
}
const letters = (text: string, h: number, w: number, gap: number, stroke: number): Pt[] => strokeText(text, 0, 0, h, w, gap, false, stroke).map((t): Pt => [t[0], t[1]]);
const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };

// ---------------------------------------------------------------------------
// the driving trailer's cab side (80-90 009 at Decin, 80-90 019 at InnoTrans, Praha-Sedlec)

/** The navy swoosh's upper edge from the sole into the navy line at the door; the white wedge in it, its edges from its tip. */
const SWOOSH: Pt[] = [[1.3, 1.295], [1.67, 1.33], [2.0, 1.41], [2.34, 1.51], [2.75, 1.63], [3.25, 1.752], [3.7, 1.822], [4.2, 1.866], [4.7, 1.885], [5.3, 1.89]];
const WEDGE_HIGH: Pt[] = [[2.96, 1.33], [3.0, 1.41], [3.1, 1.48], [3.25, 1.535], [3.6, 1.62], [4.0, 1.685], [4.6, 1.735], [5.3, 1.75]];
const WEDGE_LOW: Pt[] = [[2.96, 1.31], [3.0, 1.25], [3.1, 1.205], [3.25, 1.175], [3.6, 1.15], [4.4, 1.125], [5.04, 1.11], [5.24, FOLD]];
/** The dark wedge behind the side window's field, curved along its foot. */
const RAKED: Pt[] = [[3.13, 2.72], [3.28, 2.83], [3.5, 2.94], [3.74, 3.03], [4.0, 3.11], [4.3, 3.19], [4.62, 3.268]];

function cabSide(m: MeshBuilder, X: At, s: number): void {
  m.scope("cab side", () => {
    const at = (t: Pt[]) => (d: number): number => edgeAt(t, d);
    const sole = (): number => 1.28;
    // on the cab's own skin
    strip(m, X, s, "navy", [1.3, 1.67, 2.0, 2.34, 2.75, 3.25], sole, at(SWOOSH), 0.003);
    strip(m, X, s, "white", [2.96, 3.0, 3.1, JOIN], at(WEDGE_LOW), at(WEDGE_HIGH), 0.006);
    // over the body's bands behind the join
    strip(m, X, s, "sky", [JOIN, 3.7, 4.2, 4.7, 5.3], at(SWOOSH), (): number => NAVY_LINE[1], 0.003);
    strip(m, X, s, "navy", [JOIN, 3.6, 4.0, 4.6, 5.3], at(WEDGE_HIGH), (d) => Math.min(NAVY_LINE[1], edgeAt(SWOOSH, d)), 0.003);
    strip(m, X, s, "navy", [JOIN, 3.6, 4.4, 5.04, 5.24], (): number => FOLD, at(WEDGE_LOW), 0.003);
    strip(m, X, s, "cabMask", [3.13, 3.28, 3.5, 3.74, 4.0, 4.3, 4.62], at(RAKED), (d) => Math.min(3.268, 2.72 + (d - 3.12) * 7), 0.004);
    // the joint between the cab and the body shell
    flat(m, X, s, "seam", rect(1.314, 1.326, FOLD, 3.3), 0.005);
  });
  m.scope("cab side window", () => {
    // the small upright sliding window, in its rounded frame
    flat(m, X, s, "cabRim", rounded(1.72, 2.28, 2.5, 3.19, 0.09), 0.006);
    flat(m, X, s, "rubber", rounded(1.755, 2.245, 2.535, 3.155, 0.06), 0.01);
    flat(m, X, s, "cabGlass", rounded(1.79, 2.21, 2.57, 3.12, 0.04), 0.014);
    flat(m, X, s, "rubber", rect(1.985, 2.01, 2.57, 3.12), 0.018);
  });
  m.scope("camera", () => {
    // the silver camera standing out between the field and the wedge
    m.rod("railWhite", [X(3.1), 3.08, s * 1.33], [X(3.1), 3.08, s * 1.41], 0.035, 6);
    m.rod("railWhite", [X(3.2), 3.08, s * 1.405], [X(3.02), 3.08, s * 1.405], 0.05, 8);
  });
  m.scope("cab marks", () => {
    flat(m, X, s, "seam", rect(4.86, 4.94, 1.17, 1.33), 0.007);
    flat(m, X, s, "seam", rect(4.88, 4.92, 1.46, 1.58), 0.007);
    for (const d of [1.5, 2.6, 3.6]) flat(m, X, s, "signWhite", rect(d, d + 0.05, 1.0, 1.06), 0.005);
  });
}

// ---------------------------------------------------------------------------
// what every car carries on its sides

/** A piece of a line of lettering: a word in its ink, or the CD emblem. */
type Piece = { text: string; h: number; mat: string } | { emblem: number; mat: string };
const pieceW = (p: Piece): number => ("emblem" in p ? CD_EMBLEM_ASPECT * p.emblem : strokeWidth(p.text, p.h * 0.56, p.h * 0.17));
/** A line of lettering centred at d, read from the left on both sides. */
function inline(m: MeshBuilder, X: At, e: number, s: number, d: number, y: number, pieces: readonly Piece[], gap: number): void {
  let u = -(pieces.reduce((a, p) => a + pieceW(p), 0) + gap * (pieces.length - 1)) / 2;
  for (const p of pieces) {
    const left = d - s * e * u;
    if ("emblem" in p) { const h = p.emblem; read(m, X, e, s, p.mat, EMBLEM_TRIS.flatMap((t) => t.map((q): Pt => [q[0] * h, q[1] * h])), left, y); }
    else read(m, X, e, s, p.mat, letters(p.text, p.h, p.h * 0.56, p.h * 0.17, p.h * 0.17), left, y);
    u += pieceW(p) + gap;
  }
}
const WORDMARK: Piece[] = [{ text: "Comfort", h: 0.25, mat: "skyText" }, { text: "Jet", h: 0.27, mat: "navyText" }];
const CD_NAME: Piece[] = [{ emblem: 0.33, mat: "navyText" }, { text: "\u010cesk\u00e9 dr\u00e1hy", h: 0.17, mat: "skyText" }];

/** The destination display, 0.62 m by 0.38 m: two lit lines and the coach's number on black. */
function display(m: MeshBuilder, X: At, e: number, s: number, d: number): void {
  m.scope("destination display", () => {
    flat(m, X, s, "seam", rounded(d - 0.03, d + 0.65, 2.23, 2.67, 0.03, 1), 0.004);
    flat(m, X, s, "displayDark", rect(d, d + 0.62, 2.26, 2.64), 0.008);
    const left = s * e > 0 ? d + 0.6 : d + 0.02;
    read(m, X, e, s, "display", fan(rect(0, 0.42, 0, 0.03)), left, 2.33, 0.012);
    read(m, X, e, s, "display", fan(rect(0, 0.36, 0, 0.018)), left, 2.42, 0.012);
    read(m, X, e, s, "display", fan(rect(0, 0.26, 0, 0.018)), left, 2.48, 0.012);
    read(m, X, e, s, "display", fan(rect(0, 0.5, 0, 0.022)), left, 2.58, 0.012);
  });
}

/** The bicycle in white outline on the end coach's blank wall, 0.9 m wide, centred at d. */
function bicycle(m: MeshBuilder, X: At, e: number, s: number, d: number): void {
  m.scope("bicycle", () => {
    const tris: Pt[] = [], ring = (u: number, r0: number, r1: number): void => {
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * Math.PI, b = ((i + 1) / 14) * 2 * Math.PI, p = (r: number, t: number): Pt => [u + r * Math.cos(t), 0.19 + r * Math.sin(t)]; tris.push(p(r0, a), p(r1, a), p(r1, b), p(r0, a), p(r1, b), p(r0, b)); }
    };
    const bar = (a: Pt, b: Pt): void => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (-(b[1] - a[1]) / l) * 0.017, y = ((b[0] - a[0]) / l) * 0.017; tris.push([a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y], [a[0] - x, a[1] - y], [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]); };
    ring(-0.27, 0.15, 0.185); ring(0.27, 0.15, 0.185);
    // the frame, the fork with the handlebar, the saddle
    bar([-0.27, 0.19], [-0.02, 0.17]); bar([-0.27, 0.19], [-0.12, 0.4]); bar([-0.02, 0.17], [-0.14, 0.48]); bar([-0.12, 0.4], [0.19, 0.4]); bar([-0.02, 0.17], [0.19, 0.4]); bar([0.27, 0.19], [0.17, 0.5]);
    bar([-0.2, 0.485], [-0.08, 0.485]); bar([0.08, 0.5], [0.19, 0.5]);
    read(m, X, e, s, "signWhite", tris, d, 2.27);
  });
}

function sidePaint(m: MeshBuilder, X: At, e: number, s: number, k: Kind, length: number): void {
  const lay = LAYOUTS[k], end = k === "drivingTrailer";
  if (end) cabSide(m, X, s);
  m.scope("window bands", () => { for (const b of lay.bands) flat(m, X, s, "band", rounded(b[0], b[1], BAND[0], BAND[1], 0.1), 0.003); });
  if (end || k === "first") m.scope("first class line", () => flat(m, X, s, "yellow", rect(lay.doors[0]![1] + 0.12, lay.doors[1]![0] - 0.12, YELLOW[0], YELLOW[1]), 0.004));
  m.scope("doorways", () => lay.doors.forEach((o, i) => {
    const f = 0.045, blank = k === "restaurant" && i === 0, sill = blank ? 1.13 : DOOR[0];
    // the black frame, the gutter over it standing out past both posts
    flat(m, X, s, "seam", rect(o[0] - f, o[0] + 0.01, sill, DOOR[1] + f), 0.0055);
    flat(m, X, s, "seam", rect(o[1] - 0.01, o[1] + f, sill, DOOR[1] + f), 0.0055);
    flat(m, X, s, "seam", rect(o[0] + 0.01, o[1] - 0.01, DOOR[1] - 0.01, DOOR[1] + f), 0.0055);
    m.rod("seam", [X(o[0] - 0.12), DOOR[1] + 0.05, s * (zAt(3.2) + 0.012)], [X(o[1] + 0.12), DOOR[1] + 0.05, s * (zAt(3.2) + 0.012)], 0.02, 4);
    // the lowest step's edge in the skirt's grey
    flat(m, X, s, "skirtG", rect(o[0] - f, o[1] + f, DOOR[0] - 0.085, DOOR[0] + 0.003), 0.009);
    // the restaurant's catering door has no window and ends over the fold: its leaf painted through in the side's colours, the side closed under it
    if (blank) {
      for (const p of [[sill + 0.045, NAVY_LINE[0], "white"], [NAVY_LINE[0], NAVY_LINE[1], "navy"], [NAVY_LINE[1], DOOR[1] - 0.03, "sky"]] as const) flat(m, X, s, p[2], rect(o[0] + 0.025, o[1] - 0.025, p[0], p[1]), 0.018);
      flat(m, X, s, "seam", rect(o[0] - f, o[1] + f, sill, sill + 0.045), 0.018);
      flat(m, X, s, "white", rect(o[0] - f, o[1] + f, FOLD, sill), 0.018);
      flat(m, X, s, "skirtG", rect(o[0] - f, o[1] + f, 0.86, FOLD), 0.032);
      flat(m, X, s, "skirtG", rect(o[0] - f, o[1] + f, DOOR[0] - 0.085, 0.86), 0.046);
    }
    // the opening buttons and the key switch between the door and the car's end
    const b = i === 0 ? o[0] - 0.2 : o[1] + 0.2;
    if (!blank && !(end && i === 0)) { flat(m, X, s, "doorGreen", ngon(8, 0.05, 0, b, 1.42).map((p): Pt => [p[0], p[1]]), 0.005); flat(m, X, s, "seamPale", ngon(8, 0.045, 0, b, 1.28).map((p): Pt => [p[0], p[1]]), 0.005); flat(m, X, s, "seamPale", rect(b - 0.045, b + 0.045, 1.06, 1.16), 0.005); }
  }));
  display(m, X, e, s, lay.display);
  m.scope("side fittings", () => {
    // the small display with the coach's number, the red box of the emergency door release under it
    const d = lay.small, r = end ? 5.05 : d;
    flat(m, X, s, "displayDark", rect(d, d + 0.32, 1.4, 1.71), 0.006);
    read(m, X, e, s, "display", letters("255", 0.12, 0.06, 0.02, 0.018), s * e > 0 ? d + 0.29 : d + 0.03, 1.47, 0.01);
    for (const q of end ? [r, d] : [d]) { flat(m, X, s, "boxRed", rounded(q, q + 0.33, 1.11, 1.33, 0.03, 1), 0.007); flat(m, X, s, "redDark", rect(q + 0.06, q + 0.27, 1.17, 1.27), 0.011); }
    // the plate with the grille in the white, the small hatch by the door
    if (!end) outline(m, X, s, "seamPale", lay.plate, lay.plate + 0.95, 1.22, 1.62, 0.012, 0.004);
    if (!end) flat(m, X, s, "grilleGrey", rect(lay.plate + 0.14, lay.plate + 0.81, 1.3, 1.54), 0.006);
    const h = end ? 5.62 : k === "bike" ? COACH_BODY - 3.32 : 23.2;
    outline(m, X, s, "seam", h, h + 0.25, 2.96, 3.14, 0.007, 0.005);
  });
  m.scope("lettering", () => {
    inline(m, X, e, s, lay.name, 1.31, CD_NAME, 0.12);
    if (k === "restaurant") read(m, X, e, s, "navyText", letters("Restaurant", 0.24, 0.15, 0.045, 0.045), 5.1 + s * e * 0.95, 1.38);
    else inline(m, X, e, s, lay.mark, 1.33, WORDMARK, 0.04);
    // the data panel: the lines of small print over the fold, the gold marks
    const p = lay.plate + (end ? -3.6 : 1.6);
    for (const [u, w] of [[0, 0.7], [0.9, 0.35], [1.4, 0.5]] as const) flat(m, X, s, "seamPale", rect(p + u, p + u + w, 1.03, 1.075), 0.004);
    for (const u of [2.15, 2.45, 2.75]) flat(m, X, s, "markGold", rect(p + u, p + u + 0.1, 1.02, 1.12), 0.004);
  });
  if (k === "bike") bicycle(m, X, e, s, COACH_BODY - 3.65);
  if (k === "restaurant") m.scope("restaurant sign", () => {
    // the crossed cutlery in its white frame on the bar's black wall
    const at = 9.65 + s * e * 0.19, b = (a: Pt, c: Pt, w: number): Pt[] => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), x = (-(c[1] - a[1]) / l) * w, y = ((c[0] - a[0]) / l) * w; return fan([[a[0] - x, a[1] - y], [c[0] - x, c[1] - y], [c[0] + x, c[1] + y], [a[0] + x, a[1] + y]]); };
    read(m, X, e, s, "signWhite", [...fan(rect(0, 0.38, 0, 0.02)), ...fan(rect(0, 0.38, 0.36, 0.38)), ...fan(rect(0, 0.02, 0.02, 0.36)), ...fan(rect(0.36, 0.38, 0.02, 0.36)), ...b([0.08, 0.06], [0.3, 0.32], 0.018), ...b([0.3, 0.06], [0.19, 0.19], 0.018), ...b([0.17, 0.215], [0.08, 0.32], 0.018)], at, 2.5, 0.006);
  });
  m.scope("fold line", () => flat(m, X, s, "seam", rect(end ? 7.55 : 1.7, length - 1.7, 1.0, 1.008), 0.003));
}

// ---------------------------------------------------------------------------
// the roof

/** The half width of the roof's flank at height y. */
const flankAt = (y: number): number => edgeAt([[BODY.S, BODY.W * BODY.lean], ...ROOF.map((p): Pt => [p[1], p[0]])], y);
/** A panel on the flank between two heights over the stations d0..d1, `proud` off it (its lower edge `foot`). */
function onFlank(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, foot = proud): void {
  const p: Pt = [flankAt(y0), y0], q: Pt = [flankAt(y1), y1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ny = (p[0] - q[0]) / l, nz = (q[1] - p[1]) / l;
  const at = (d: number, r: Pt, o: number): Vec3 => [X(d), r[1] + ny * o, s * (r[0] + nz * o)], a = at(d0, p, foot), b = at(d1, p, foot), c = at(d1, q, proud), e = at(d0, q, proud);
  m.facets(mat, [a, b, c, a, c, e], [0, ny, s * nz]);
}
/** The flank's corrugation: slats one over the other, each standing out at its foot; the plain band under them down to the white line. */
const SLATS = { y0: 3.575, y1: 3.93, n: 6 } as const;

function roof(m: MeshBuilder, X: At, k: Kind, length: number): void {
  const end = k === "drivingTrailer", d0 = end ? JOIN + 0.02 : 0.03, d1 = length - 0.03;
  // the air-conditioning's louvred panel in the flank: by the front door, the restaurant car's behind its catering door, the bicycle coach's at the locomotive's end; none on the driving trailer
  const h: Span | undefined = end ? undefined : k === "restaurant" ? [2.83, 3.95] : k === "bike" ? [COACH_BODY - 1.75, COACH_BODY - 0.35] : [0.35, 1.75];
  const spans: Span[] = !h ? [[d0, d1]] : [[d0, h[0] - 0.08], [h[1] + 0.08, d1]];
  for (const s of [1, -1]) {
    m.scope("roof slats", () => {
      const dy = (SLATS.y1 - SLATS.y0) / SLATS.n;
      for (const [a, b] of spans) if (b - a > 0.6) for (let i = 0; i < SLATS.n; i++) {
        const y = SLATS.y0 + i * dy, z = flankAt(y), o = 0.024;
        onFlank(m, X, s, "cap", a, b, y + 0.008, y + dy, 0.004, o);
        // the shadowed underside
        const foot: Vec3[] = [[X(a), y + 0.008 + o * 0.59, s * (flankAt(y + 0.008) + o * 0.81)], [X(b), y + 0.008 + o * 0.59, s * (flankAt(y + 0.008) + o * 0.81)], [X(b), y, s * z], [X(a), y, s * z]];
        m.facets("roofRib", [foot[0]!, foot[1]!, foot[2]!, foot[0]!, foot[2]!, foot[3]!], [0, -1, s * 0.6]);
      }
    });
    if (h) m.scope("air intake", () => {
      onFlank(m, X, s, "seam", h[0] - 0.015, h[1] + 0.015, 3.545, 3.925, 0.005);
      onFlank(m, X, s, "roofPanel", h[0], h[1], 3.56, 3.915, 0.012);
      onFlank(m, X, s, "slot", h[0] + 0.13, h[1] - 0.13, 3.62, 3.86, 0.017);
      for (let i = 0; i < 4; i++) onFlank(m, X, s, "roofPanel", h[0] + 0.13, h[1] - 0.13, 3.645 + i * 0.055, 3.665 + i * 0.055, 0.021);
    });
    m.scope("roof seam", () => onFlank(m, X, s, "roofRib", d0, d1, 3.515, 3.522, 0.003));
  }
}

// ---------------------------------------------------------------------------
// the ends

/** An inner end wall: navy up to the roof, the gangway's rubber frame, the jumper box, lamp and rail, the leads. */
function endWall(m: MeshBuilder, X: At, d: number, out: number, e: number): void {
  m.scope("end wall", () => {
    const n: Vec3 = [-out * e, 0, 0], x = X(d + out * 0.004);
    const half: Pt[] = [[zAt(FOLD), FOLD], [BODY.W, BODY.Y], [BODY.W * BODY.lean, BODY.S], ...ROOF.map((p): Pt => [p[0], p[1]])];
    const ring: Pt[] = [...half, [0, BODY.C], ...half.map((_, i): Pt => { const p = half[half.length - 1 - i]!; return [-p[0], p[1]]; })], pts: Vec3[] = [];
    for (let i = 1; i + 1 < ring.length; i++) pts.push([x, ring[0]![1], ring[0]![0]], [x, ring[i]![1], ring[i]![0]], [x, ring[i + 1]![1], ring[i + 1]![0]]);
    m.facets("cap", pts, n);
    const cube = (mat: string, k0: number, k1: number, y0: number, y1: number, z0: number, z1: number): void => { const p = X(d + out * k0), q = X(d + out * k1); block(m, mat, Math.min(p, q), Math.max(p, q), y0, y1, Math.min(z0, z1), Math.max(z0, z1)); };
    for (const s of [1, -1]) {
      cube("rubber", -0.02, 0.17, 0.78, 3.42, s * 0.6, s * 0.93);
      cube("steel", 0, 0.13, 0.78, 1.42, s * 1.04, s * 1.26);
      m.rod("lampRing", [X(d), 1.96, s * 1.22], [X(d + out * 0.04), 1.96, s * 1.22], 0.075, 8, false);
      m.rod("signWhite", [X(d + out * 0.04), 1.96, s * 1.22], [X(d + out * 0.05), 1.96, s * 1.22], 0.06, 8);
      const run: Vec3[] = [[X(d + out * 0.05), 3.1, s * 1.05], [X(d + out * 0.12), 2.3, s * 1.1], [X(d + out * 0.12), 1.6, s * 1.02], [X(d + out * 0.06), 1.35, s * 1.12]];
      for (let i = 0; i < 3; i++) m.rod("rubber", run[i]!, run[i + 1]!, 0.022, 5, false);
    }
    cube("beamPale", 0.002, 0.014, 0.98, 3.18, -0.6, 0.6);
    cube("rubber", -0.02, 0.17, 3.18, 3.42, -0.6, 0.6);
    cube("rubber", -0.02, 0.17, 0.78, 0.98, -0.6, 0.6);
    // the skirt's corner under the wall closed
    for (const s of [1, -1]) cube("white", -0.03, 0.003, BODY.B + 0.007, FOLD, s * 0.9, s * 1.31);
  });
}

// ---------------------------------------------------------------------------
// under the floor

/** An outline [d, y] as a plate between z0 and z1 on side s. */
function sheet(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], z0: number, z1: number): void {
  const ring = poly.map((p): [number, number] => [X(p[0]), p[1]]);
  let sum = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i]!, b = ring[(i + 1) % ring.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  extrude(m, mat, "z", sum > 0 ? ring : ring.map((_, i): [number, number] => ring[ring.length - 1 - i]!), side(s, z0, z1));
}
/** Half the kit's opening in the skirts over a bogie. */
const OPENING = 1.96;

function underfloor(m: MeshBuilder, X: At, k: Kind, trucks: readonly number[], length: number): void {
  const end = k === "drivingTrailer", a = trucks[0]!, b = trucks[1]!, W = BODY.W, H = FOLD;
  for (const s of [1, -1]) m.scope("skirts", () => {
    trucks.forEach((d, i) => {
      // t: toward the car's middle; the opening's slanting ends, the bracket with the yaw damper's arm between the wheels
      const t = i === 0 ? 1 : -1, q = (u: number, y: number): Pt => [d + t * u, y];
      if (!(end && i === 0)) sheet(m, X, s, "white", [q(-OPENING - 0.017, BODY.B + 0.005), q(-1.65, BODY.B + 0.005), q(-1.42, H), q(-OPENING - 0.017, H)], W - 0.07, W - 0.03);
      else sheet(m, X, s, "white", [q(1.8, H), q(OPENING + 0.01, 0.55), q(OPENING + 0.01, H)], W - 0.05, W - 0.02);
      sheet(m, X, s, "white", [q(0, H), q(0.42, 0.75), q(0.8, 0.69), q(1.15, 0.69), q(1.36, 0.79), q(1.55, H)], W - 0.03, W);
      sheet(m, X, s, "white", [q(0.9, 0.7), q(1.0, 0.45), q(1.12, 0.45), q(1.1, 0.7)], W - 0.06, W - 0.01);
      // the round port over the bracket, the ribbed box over the frame
      m.rod("seamPale", [X(d + t * 0.5), 1.05, s * (W - 0.02)], [X(d + t * 0.5), 1.05, s * (W + 0.006)], 0.06, 10);
      const bx = [X(d - t * 0.2), X(d - t * 0.58)];
      block(m, "caseDark", Math.min(bx[0]!, bx[1]!), Math.max(bx[0]!, bx[1]!), 0.6, H - 0.01, ...side(s, 1.18, 1.32));
    });
    // the skirt's panels between the bogies: joints, louvred openings in pairs, the row of slots
    const s0 = a + 2.5, s1 = b - 2.5, n = 7;
    flat(m, X, s, "seam", rect(a + 1.55, b - 1.55, H - 0.004, H + 0.006), 0.005);
    for (let i = 1; i < n; i++) flat(m, X, s, "seamPale", rect(s0 + ((s1 - s0) * i) / n - 0.006, s0 + ((s1 - s0) * i) / n + 0.006, BODY.B, H - 0.01), 0.004);
    const vents = end ? [9.27, 11.85, 12.55] : k === "bike" ? [9.6, 11.4, 12.1, 16.9, 17.6] : k === "restaurant" ? [15.95, 16.7, 19.0] : [8.6, 9.3, 13.65, 14.35, 16.7];
    for (const v of vents) {
      const o: Pt[] = [[v + 0.08, 0.5], [v + 0.62, 0.5], [v + 0.58, 0.83], [v, 0.83]];
      flat(m, X, s, "slot", o, 0.006);
      for (let i = 0; i < 4; i++) flat(m, X, s, "seamPale", rect(v + 0.08, v + 0.58, 0.55 + i * 0.075, 0.563 + i * 0.075), 0.009);
    }
    const w0 = end ? 18.0 : 6.4;
    for (let i = 0; i < 12; i++) flat(m, X, s, "slot", rect(w0 + i * 0.17, w0 + i * 0.17 + 0.1, 0.8 + (i % 2) * 0.03, 0.815 + (i % 2) * 0.03), 0.004);
  });
  m.scope("frame", () => {
    // the equipment's pan between the bogies, the floor over them closed, the underrun at the ends
    const pan: Ring = [[-1.1, 0.33], [1.1, 0.33], [1.3, BODY.B + 0.004], [-1.3, BODY.B + 0.004]];
    const x0 = Math.min(X(a + 2.6), X(b - 2.6)), x1 = Math.max(X(a + 2.6), X(b - 2.6));
    m.sweep("under", "x", pan, x0, pan, x1);
    for (const d of trucks) block(m, "under", Math.min(X(d - 1.95), X(d + 1.95)), Math.max(X(d - 1.95), X(d + 1.95)), H - 0.05, H + 0.02, -1.3, 1.3);
    for (const d of end ? [length - 0.75] : [0.75, length - 0.75]) block(m, "under", Math.min(X(d - 0.5), X(d + 0.5)), Math.max(X(d - 0.5), X(d + 0.5)), 0.36, BODY.B + 0.004, -1.0, 1.0);
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, k: Kind, bodyLength: number, trucks: readonly number[]): void {
  const end = k === "drivingTrailer", from = end ? JOIN : 0;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), length = bodyLength + from;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, k, length)); });
  m.scope("roof", () => roof(m, X, k, length));
  if (!end) endWall(m, X, 0, -1, e);
  endWall(m, X, length, 1, e);
  m.scope("underfloor", () => underfloor(m, X, k, trucks.map((d) => d + from), length));
}

// ---------------------------------------------------------------------------
// the door leaves' white pictograms

/** The class in its frame, the pictograms and the seats under it on each leaf's window; the line of small print at its foot. `classes` by door, 0 none. */
export function leafMarks(classes: readonly number[], widths: readonly number[]): LeafShape[] {
  const out: LeafShape[] = [];
  classes.forEach((cls, door) => {
    if (cls === 0) return;
    const w = widths[door]!;
    for (const s of [1, -1]) {
      // p runs from the leaf's meeting edge along its slide: with the reading on side +1 at the front door, against it at the rear one
      const dir = (door === 0 ? 1 : -1) * s, put = (mat: string, tris: readonly Pt[]): void => {
        for (let i = 0; i + 2 < tris.length; i += 3) out.push({ mat, inner: false, door, side: s, proud: 0.0145, pts: [tris[i]!, tris[i + 1]!, tris[i + 2]!].map((t): Pt => [w / 2 + dir * t[0], t[1]]) });
      };
      const quad = (u0: number, u1: number, v0: number, v1: number): Pt[] => fan(rect(u0, u1, v0, v1));
      const frame = (u0: number, u1: number, v0: number, v1: number): Pt[] => [...quad(u0, u1, v0, v0 + 0.012), ...quad(u0, u1, v1 - 0.012, v1), ...quad(u0, u0 + 0.012, v0 + 0.012, v1 - 0.012), ...quad(u1 - 0.012, u1, v0 + 0.012, v1 - 0.012)];
      put("signWhite", [...frame(-0.095, 0.095, 2.5, 2.73), ...strokeText(String(cls), -0.04, 2.54, 0.15, 0.08, 0.02, false, 0.028).map((t): Pt => [t[0], t[1]]), ...quad(-0.095, -0.01, 2.36, 2.46), ...quad(0.01, 0.095, 2.36, 2.46), ...frame(-0.095, 0.095, 2.23, 2.33), ...quad(-0.07, 0.07, 2.265, 2.295), ...quad(-0.095, -0.01, 2.1, 2.2), ...quad(0.01, 0.095, 2.1, 2.2)]);
      put("signWhite", [...quad(-0.33, 0.0, 0.84, 0.875), ...quad(0.04, 0.33, 0.84, 0.875)]);
    }
  });
  return out;
}

// ---------------------------------------------------------------------------
// the SF 400 bogies: 2.5 m between the axles, 920 mm wheels

const HALF = 1.25, R = 0.46;

function wheelset(m: MeshBuilder, x: number): void {
  // a flat of the polygon on the rail
  const N = 16, ay = R * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    const axle = ngon(6, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, R, Math.PI / N, x, ay), side(s, 0.68, 0.815));
      extrude(m, "wheelPlate", "z", ngon(12, R * 0.8, 0, x, ay), side(s, 0.815, 0.83));
    }
  });
}

/** The bogie centred at xc under a car whose middle lies toward `t` (+1 the +X side): the yaw damper hangs from the bracket on that side. */
export function bogie(m: MeshBuilder, xc: number): void {
  const t = xc > 0 ? -1 : 1, ay = R * Math.cos(Math.PI / 16), top = 0.86;
  for (const k of [-1, 1]) wheelset(m, xc + k * HALF);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the welded side beam, dropped between the axles, its ends over the axle boxes
      const hi: readonly Pt[] = [[0, 0.62], [0.5, 0.62], [0.76, top], [HALF + 0.3, top]], lo: readonly Pt[] = [[HALF + 0.3, top - 0.13], [HALF - 0.24, top - 0.17], [0.58, 0.38], [0, 0.38]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.92, 1.12));
        const x = xc + k * HALF;
        m.scope("axle box", () => {
          extrude(m, "bogieLight", "z", ngon(8, 0.185, 0, x, ay), side(s, 0.88, 1.16));
          extrude(m, "bogieFrame", "z", ngon(6, 0.11, 0, x, ay), side(s, 1.16, 1.215));
          const arm: Array<[number, number]> = [[x - k * 0.1, ay - 0.1], [x - k * 0.1, ay + 0.1], [x - k * 0.7, 0.55], [x - k * 0.7, 0.42]];
          extrude(m, "bogieLight", "z", k > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.95, 1.09));
          // the coil springs over the box, the upright damper outside them
          m.prism("spring", ngon(8, 0.13, 0, x, s * 1.02), ay + 0.17, top - 0.14, false);
          const xd = x + k * 0.27;
          m.rod("damper", [xd, 0.4, s * 1.17], [xd, 0.78, s * 1.17], 0.04, 6, false);
          block(m, "bogieLight", Math.min(x, xd + k * 0.04), Math.max(x, xd + k * 0.04), 0.34, 0.42, ...side(s, 1.02, 1.21));
          block(m, "bogieFrame", xd - 0.05, xd + 0.05, 0.76, 0.84, ...side(s, 1.1, 1.22));
        });
        // the brake calliper's cylinder
        block(m, "caseDark", xc + k * 0.62 - 0.1, xc + k * 0.62 + 0.1, 0.36, 0.68, ...side(s, 0.45, 0.9));
      }
      // the rail brake between the wheels on its hangers
      block(m, "caseGrey", xc - 0.55, xc + 0.55, 0.08, 0.19, ...side(s, 0.69, 0.81));
      for (const k of [-0.45, 0.39]) block(m, "bogieFrame", xc + k, xc + k + 0.06, 0.19, 0.4, ...side(s, 0.72, 0.95));
      // the long yaw damper from the skirt's bracket down along the beam
      m.rod("damper", [xc + t * 0.92, 0.52, s * 1.27], [xc + t * 0.3, 0.45, s * 1.25], 0.062, 10);
      m.rod("rail", [xc + t * 0.3, 0.45, s * 1.25], [xc - t * 0.12, 0.4, s * 1.24], 0.03, 8);
      m.rod("damper", [xc + t * 1.04, 0.533, s * 1.27], [xc + t * 0.92, 0.52, s * 1.27], 0.035, 6);
      block(m, "bogieLight", xc - t * 0.15 - 0.06, xc - t * 0.15 + 0.06, 0.34, 0.6, ...side(s, 1.08, 1.29));
      m.rod("damper", [xc - t * 0.42, 0.48, s * 1.17], [xc - t * 0.42, FOLD - 0.04, s * 1.17], 0.042, 8);
      m.scope("air spring", () => {
        const at = (r: number): Ring => ngon(8, r, 0, xc, s * 1.0);
        m.loft("rubberSpring", at(0.25), 0.62, at(0.31), 0.71, false);
        m.loft("rubberSpring", at(0.31), 0.71, at(0.26), 0.81, false);
        m.prism("spring", at(0.29), 0.81, FOLD - 0.045);
      });
    }
    // the cross beams and the frame's middle, no daylight under the floor
    for (const x of [-0.36, 0.36]) block(m, "bogieFrame", xc + x - 0.14, xc + x + 0.14, 0.42, 0.66, -0.92, 0.92);
    block(m, "caseDark", xc - 0.6, xc + 0.6, 0.6, FOLD - 0.05, -0.7, 0.7);
    for (const k of [-1, 1]) block(m, "caseDark", xc + k * 1.25 - 0.3, xc + k * 1.25 + 0.3, 0.94 - 0.13, FOLD - 0.045, -0.85, 0.85);
  });
}
