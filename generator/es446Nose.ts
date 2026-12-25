// The front of the Renfe class 446, from the coupler to the first passenger window: the flat face leaning
// back 15 degrees in one plane from the crease over the lamps to the headlight, its black glass running
// round the tight corners onto the cab sides, the thin red line under it, the white wedge with the ribbed
// bumper standing off its foot, the deep coupler opening; the cab side with the crew's window in its
// slanted grey field, the red and purple bands falling to the skirt. See docs/models/spain-trains.md.
//
// Measured with cameras fitted together to five photographs (assets/renfe-446/SOURCES.md: 180M, 281M,
// 030M, 122M, 066M), 62 points, mostly within 2 px of 1280 px pictures, scaled to the 2.94 m body, the
// 1.668 m gauge and the car's length. d metres run back from the tip, y up from the rail, z out from the
// centre line. The heights are taken at 0.965 of the fit, which puts the resistor fairing at the published 4.185 m:
//   bumper pads d 0.05 y 0.92 - 1.27 z 0.855 - 1.19, ribs back to d 1.38; crease d 0.16 y 1.53 z 1.3
//   screen foot d 0.37 y 2.30 z 1.185, head d 0.605 y 3.12 z 1.157; quarter glass back to d 1.16 (foot), 1.06 (head)
//   red line y 2.22 - 2.30; display y 3.22 - 3.38 z 0.585; headlight y 3.45 - 3.67 z 0.26; markers z 0.95 - 1.29 y 3.395 - 3.565
//   lamps y 1.295 - 1.495 z 0.825 - 1.34; opening z 0.665 y 0.775 - 1.44, its inner frame z 0.57 d 0.42
//   coupler plate d -0.05 y 0.84 - 1.21 z -0.22 - 0.30; chin d 0.1 y 0.92 to d 0.81 y 0.44 at the corner
//   cab window d 1.47 - 1.985 y 2.30 - 3.135, grey field foot d 1.16 - 1.93 y 2.22, head d 2.05 - 2.79 y 3.205
//   red cap's edge d 1.16 y 2.22 to d 2.41 y 3.6; grille d 2.45 - 2.7; red band foot d 1.42 - 1.96, purple 2.07 - 2.45
//   mirrors d 0.82 - 1.1 y 2.46 - 2.9 z 1.38 - 1.53; "renfe" z -0.40 - 0.41 y 1.95, on the side d 0.40 - 1.18 y 1.825
//
// The skin is one mesh; the paint is a list of convex fields, each seen from the side [d, y] or from ahead
// [z, y], cut into the skin's own triangles (esS120Nose.ts `painted`), so no paint lies on paint.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { block, side } from "./vehicleParts.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";
import { convex, line, type Part, size, star } from "./esS130Nose.ts";
import { type Field, painted, placer } from "./esS120Nose.ts";

/** The body's section: half width, widest height, shoulder, crown, the side's lean; the white side's foot, the skirt's; a flat roof with tight round edges. */
export const BODY = { W: 1.47, Y: 1.0, S: 3.5, C: 3.765, lean: 0.978, A: 0.94, B: 0.47, roofPower: 3.5, arc: 8 } as const;
/** Half widths at the skirt's foot and at the white side's foot, over W (the kit body's `tiltSection`). */
export const SKIRT_W = { wl: 0.985, wa: 1 } as const;
/** Where the front ends: just ahead of the first passenger window. */
export const JOIN = 2.88;
type Tri = readonly [Vec3, Vec3, Vec3];
type At = (d: number) => number;

/** The side's lines and the window band. */
export const LINES = { purple: [1.34, 1.457], red: [1.515, 1.59], cantrail: [3.31, 3.38] } as const;
export const BAND = [1.94, 2.895] as const;

// ---------------------------------------------------------------------------
// the surface: at every height a flat face, a tight corner, a side opening to the full width

/** The kit roof's heights over the shoulder. */
const ARC: readonly Pt[] = Array.from({ length: BODY.arc }, (_, i): Pt => {
  const a = ((i + 1) / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
  return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q];
});
/** The section [y, half width]. */
export const SECTION: readonly Pt[] = [[BODY.B, BODY.W * SKIRT_W.wl], [BODY.A, BODY.W * SKIRT_W.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...ARC];
/** The face's centre line [y, d]. */
const MIDDLE: readonly Pt[] = [[0.47, 0.7], [0.675, 0.33], [0.94, 0.1], [1.267, 0.12], [1.53, 0.12], [2.3, 0.335], [3.12, 0.562], [3.22, 0.594], [3.38, 0.64], [3.5, 0.68], [3.604, 0.722], [3.653, 0.75], [3.689, 0.78], [3.717, 0.815], [3.7385, 0.85], [3.753, 0.89], [3.762, 0.94], [3.765, 1.0]];
/** The corner's radius by height [y, r]. */
const CORNER: readonly Pt[] = [[0.47, 0.2], [1.3, 0.16], [2.2, 0.17], [3.1, 0.21], [3.5, 0.24], [3.765, 0.3]];
/** Where the cab side reaches the full width, how fast it closes toward the face, how far the face's edge stands behind its middle. */
const WIDE = 1.39;
const TAPER = 0.115;
const bow = (z: number): number => 0.045 * (z / 1.2) ** 2;
/** The face's columns, then the corner's steps, the side's, and the end. */
const FACE_Z: readonly number[] = [0, 0.33, 0.66, 0.92];
const STEPS = 4;
const HOLE = 2;

/** The plan at height y from the centre line round the corner to `end`, [d, z]; `out` a shell standing off it. */
function plan(y: number, end: number, out = 0): Pt[] {
  const p = edgeAt(MIDDLE, y) - out, h = edgeAt(SECTION, y) + out * 0.34, r = edgeAt(CORNER, y);
  const wall = (d: number): number => Math.max(0, h - TAPER * Math.max(0, WIDE - d));
  let z = wall(p);
  for (let i = 0; i < 12; i++) z = wall(p + bow(z));
  const a = Math.max(0, z - r), k: Pt = [p + bow(z), z], s: Pt = [p + bow(a), a], e: Pt = [k[0] + r, wall(k[0] + r)], share = Math.min(1, a / 1.1);
  const pts: Pt[] = FACE_Z.map((q): Pt => [p + bow(q * share), q * share]);
  for (let i = 0; i <= STEPS; i++) {
    const w = (i / STEPS) * (Math.PI / 2), u = 1 - Math.sin(w), v = 1 - Math.cos(w);
    pts.push([k[0] + (s[0] - k[0]) * u + (e[0] - k[0]) * v, k[1] + (s[1] - k[1]) * u + (e[1] - k[1]) * v]);
  }
  pts.push([WIDE, wall(WIDE)], [end, wall(end)]);
  return pts;
}

/** The skirt's slanted rear edge ahead of the leading wheels. */
const slant = (y: number): number => 1.97 + ((y - BODY.B) / (BODY.A - BODY.B)) * (2.46 - 1.97);
/** The coupler opening [half width, foot, head], its corners' radius. */
export const OPENING = { hw: 0.66, y: [0.775, 1.44], r: 0.12 } as const;

const push = (out: Tri[], a: Vec3, b: Vec3, c: Vec3, e: Vec3): void => {
  if (size([a, b, c]) > 1e-7) out.push([a, b, c]);
  if (size([a, c, e]) > 1e-7) out.push([a, c, e]);
};
const at3 = (y: number, p: Pt): Vec3 => [p[0], y, p[1]];
const LOW_ROWS: readonly number[] = [BODY.B, 0.675, OPENING.y[0], BODY.A];
const ROWS: readonly number[] = [BODY.A, BODY.Y, 1.267, OPENING.y[1], 1.53, 1.95, 2.3, 2.7, 3.12, 3.3, BODY.S, ...ARC.map(([y]) => y)];
/** The skin's triangles on the +Z half, open at the coupler's opening. */
export function skin(): Tri[] {
  const out: Tri[] = [];
  const band = (rows: readonly number[], end: (y: number) => number): void => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const y0 = rows[i]!, y1 = rows[i + 1]!, a = plan(y0, end(y0)), b = plan(y1, end(y1)), open = y0 >= OPENING.y[0] - 1e-9 && y1 <= OPENING.y[1] + 1e-9;
      for (let j = open ? HOLE : 0; j + 1 < a.length; j++) push(out, at3(y0, a[j]!), at3(y0, a[j + 1]!), at3(y1, b[j + 1]!), at3(y1, b[j]!));
    }
  };
  band(LOW_ROWS, slant);
  band(ROWS, () => JOIN);
  // the opening's round corners
  const { hw, y: [f, h], r } = OPENING;
  for (const [y, k] of [[f, 1], [h, -1]] as const) {
    const on = (z: number, v: number): Vec3 => [edgeAt(MIDDLE, v) + bow(z), v, z], c = on(hw, y);
    const arc = Array.from({ length: 5 }, (_, i): Vec3 => { const w = (i / 4) * (Math.PI / 2); return on(hw - r + r * Math.sin(w), y + k * (r - r * Math.cos(w))); });
    for (let i = 0; i + 1 < arc.length; i++) out.push([c, arc[i]!, arc[i + 1]!]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// the paint's outlines

/** The windscreen's edge at the corner [z, y]; the quarter glass behind it [d, y]. */
export const SCREEN: readonly Pt[] = [[0, 2.3], [1.185, 2.3], [1.157, 3.12], [0, 3.12]];
export const QUARTER: readonly Pt[] = [[0.372, 2.3], [1.163, 2.3], [1.057, 3.12], [0.604, 3.12]];
export const DISPLAY = { z: 0.585, y: [3.222, 3.38] } as const;
const HEADLIGHT = { z: 0.263, y: [3.45, 3.672] } as const;
const MARKER: readonly Pt[] = [[0.949, 3.395], [1.285, 3.395], [1.255, 3.565], [0.949, 3.565]];
/** The lamp unit at the corner over the bumper: the tail light inward, the headlight outward. */
export const LAMP: readonly Pt[] = [[0.823, 1.3], [1.342, 1.293], [1.309, 1.494], [0.823, 1.497]];
/** The red cap's edge on the cab side. */
export const RED_EDGE: readonly Pt[] = [[1.16, 2.22], [2.41, 3.6]];
/** The slanted grey field round the crew's window, and the window. */
export const GREY: readonly Pt[] = [[1.16, 2.22], [1.93, 2.22], [2.79, 3.205], [2.052, 3.205]];
export const CREW_WINDOW = { d: [1.47, 1.985], y: [2.3, 3.135] } as const;
const GRILLE = { d: [2.45, 2.7], y: [1.945, 2.88] } as const;
/** The bands falling to the skirt. */
export const RED_FALL: readonly Pt[] = [[1.42, BODY.A], [1.96, BODY.A], [2.41, LINES.red[0]], [2.41, LINES.red[1]], [2.06, LINES.red[1]]];
export const PURPLE_FALL: readonly Pt[] = [[2.07, BODY.A], [2.45, BODY.A], [2.82, LINES.purple[0]], [2.82, LINES.purple[1]], [2.55, LINES.purple[1]]];

const rect = (a0: number, a1: number, y0: number, y1: number): Pt[] => [[a0, y0], [a1, y0], [a1, y1], [a0, y1]];
/** A polygon drawn in by w from its bounds' middle. */
const inset = (p: readonly Pt[], w: number): Pt[] => {
  const a = p.map((q) => q[0]), b = p.map((q) => q[1]), c: Pt = [(Math.min(...a) + Math.max(...a)) / 2, (Math.min(...b) + Math.max(...b)) / 2], h: Pt = [Math.max(...a) - c[0], Math.max(...b) - c[1]];
  return p.map((q): Pt => [c[0] + ((q[0] - c[0]) * (h[0] - w)) / h[0], c[1] + ((q[1] - c[1]) * (h[1] - w)) / h[1]]);
};
const shape = (view: "side" | "front", p: readonly Pt[]): Part[] => [convex(view, p)];

/** The paint, the first field over the later ones. */
function fields(): Field[] {
  const [w0, w1] = CREW_WINDOW.d, [v0, v1] = CREW_WINDOW.y, [g0, g1] = GRILLE.d, [g2, g3] = GRILLE.y, { red, purple, cantrail } = LINES;
  const lens = inset(LAMP, 0.022);
  return [
    // ahead: the glass in its black mask, the bright strip where it turns the corner
    { mat: "trim", parts: line("front", [[1.182, 2.31], [1.154, 3.11]], 0.011) },
    { mat: "cabGlass", parts: shape("front", [[0, 2.345], [1.135, 2.345], [1.11, 3.075], [0, 3.075]]) },
    { mat: "cabMask", parts: shape("front", SCREEN) },
    { mat: "display", parts: shape("front", rect(0, DISPLAY.z - 0.022, DISPLAY.y[0] + 0.022, DISPLAY.y[1] - 0.022)) },
    { mat: "cabMask", parts: shape("front", rect(0, DISPLAY.z, DISPLAY.y[0], DISPLAY.y[1])) },
    { mat: "smoked", parts: shape("front", rect(0, HEADLIGHT.z - 0.024, HEADLIGHT.y[0] + 0.024, HEADLIGHT.y[1] - 0.024)) },
    { mat: "cabMask", parts: shape("front", rect(0, HEADLIGHT.z, HEADLIGHT.y[0], HEADLIGHT.y[1])) },
    { mat: "smoked", parts: shape("front", inset(MARKER, 0.02)) },
    { mat: "cabMask", parts: shape("front", MARKER) },
    { mat: "lampPane", parts: shape("front", [[1.06, 1.317], lens[1]!, lens[2]!, [1.05, 1.474]]) },
    { mat: "smoked", parts: shape("front", [lens[0]!, [1.05, 1.315], [1.04, 1.474], lens[3]!]) },
    { mat: "cabMask", parts: shape("front", LAMP) },
    // the cab side
    { mat: "sideGlass", parts: shape("side", [[0.44, 2.345], [1.113, 2.345], [1.018, 3.075], [0.646, 3.075]]) },
    { mat: "cabMask", parts: shape("side", QUARTER) },
    { mat: "sideGlass", parts: shape("side", rect(w0 + 0.035, w1 - 0.035, v0 + 0.035, v1 - 0.035)) },
    { mat: "cabMask", parts: shape("side", rect(w0, w1, v0, v1)) },
    { mat: "seam", parts: [convex("side", rect(WIDE - 0.006, WIDE + 0.006, 1.29, 2.22)), convex("side", rect(2.094, 2.106, 1.59, 2.4))] },
    { mat: "panelG", parts: shape("side", GREY) },
    { mat: "red", parts: shape("side", [[-1, RED_EDGE[0]![1]], RED_EDGE[0]!, RED_EDGE[1]!, [2.43, 3.9], [-1, 3.9]]) },
    { mat: "rib", parts: [0, 1, 2, 3, 4].map((i) => convex("side", rect(g0 + 0.02 + i * 0.048, g0 + 0.038 + i * 0.048, g2 + 0.01, g3 - 0.01))) },
    { mat: "grille", parts: shape("side", rect(g0, g1, g2, g3)) },
    { mat: "red", parts: [...star("side", RED_FALL, [2.2, 1.45]), convex("side", rect(2.4, JOIN, red[0], red[1])), convex("side", rect(2.1, JOIN, cantrail[0], cantrail[1]))] },
    { mat: "purple", parts: [...star("side", PURPLE_FALL, [2.6, 1.38]), convex("side", rect(2.8, JOIN, purple[0], purple[1]))] },
    // the crease round the whole front, the skirt, the roof behind the cap
    { mat: "seam", parts: [convex("side", rect(-1, 2.05, 1.524, 1.536))] },
    { mat: "roofG", parts: [convex("side", rect(2.3, JOIN + 0.1, BODY.S, 9))] },
    { mat: "gap", parts: [convex("side", rect(1.3, 1.92, 0.73, 0.742)), convex("side", rect(1.66, 1.86, 0.79, 0.88))] },
    { mat: "skirtG", parts: [convex("side", rect(-1, JOIN, 0, BODY.A))] },
  ];
}

// ---------------------------------------------------------------------------
// the bumper, the coupler's opening, what stands on the skin

/** The Cercanias mark's hook, radius r round the origin, loose triangles: open to the upper left, seen from outside. */
export function hook(r: number): Pt[] {
  const out: Pt[] = [], n = 10, p = (q: number, w: number): Pt => [q * Math.cos(w), q * Math.sin(w)];
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.5 - (1.5 * i) / n), b = Math.PI * (0.5 - (1.5 * (i + 1)) / n);
    out.push(p(r * 0.3, a), p(r * 0.66, a), p(r * 0.66, b), p(r * 0.3, a), p(r * 0.66, b), p(r * 0.3, b));
  }
  return out;
}
/** A disc of loose triangles. */
export const round = (r: number, n = 16): Pt[] => Array.from({ length: n }, (_, i): Pt[] => { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI; return [[0, 0], [r * Math.cos(a), r * Math.sin(a)], [r * Math.cos(b), r * Math.sin(b)]]; }).flat();

/** One of the unit numbers' bold characters, loose triangles over a foot at the origin, one unit tall, and its advance. */
function glyph(ch: string): [Pt[], number] {
  const quad = (a: Pt, b: Pt, c: Pt, d: Pt): Pt[] => [a, b, c, a, c, d];
  const ring = (y: number, rx: number, ry: number, ix: number, iy: number): Pt[] => {
    const n = 14, on = (x: number, h: number, i: number): Pt => [0.35 + x * Math.cos((i / n) * 2 * Math.PI), y + h * Math.sin((i / n) * 2 * Math.PI)];
    return Array.from({ length: n }, (_, i): Pt[] => quad(on(ix, iy, i), on(rx, ry, i), on(rx, ry, i + 1), on(ix, iy, i + 1))).flat();
  };
  switch (ch) {
    case "0": return [ring(0.5, 0.34, 0.5, 0.13, 0.33), 0.77];
    case "1": return [[...quad([0.3, 0], [0.52, 0], [0.52, 1], [0.3, 1]), ...quad([0.06, 0.66], [0.3, 0.66], [0.3, 0.86], [0.06, 0.8])], 0.74];
    case "8": return [[...ring(0.28, 0.34, 0.28, 0.14, 0.13), ...ring(0.78, 0.31, 0.22, 0.12, 0.095)], 0.77];
    case "M": return [[...quad([0.03, 0], [0.23, 0], [0.23, 1], [0.03, 1]), ...quad([0.79, 0], [0.99, 0], [0.99, 1], [0.79, 1]), ...quad([0.23, 1], [0.23, 0.68], [0.42, 0], [0.51, 0.28]), ...quad([0.79, 1], [0.51, 0.28], [0.6, 0], [0.79, 0.68]), ...quad([0.42, 0], [0.6, 0], [0.51, 0.28], [0.51, 0.28])], 1.03];
    default: throw new Error(`es446: no bold "${ch}"`);
  }
}
/** A number in the bold sans serif of the units' fronts, h tall. */
function bold(text: string, h: number): Pt[] {
  const out: Pt[] = [];
  let at = 0;
  for (const ch of text) {
    const [tris, step] = glyph(ch);
    for (const p of tris) out.push([(at + p[0]) * h * 1.07, p[1] * h]);
    at += step;
  }
  return out;
}

/**
 * "renfe" as loose triangles, `w` metres long, its small letters `h` tall, each leaning by `slope`: the
 * Cercanias lettering stands closer round the f than the S-130's (esRenfeMark.ts), whose strokes these are.
 */
export function word446(w: number, h: number, stroke: number, slope = 0.1): Pt[] {
  const letters = renfeLetters(stroke, 1.05), out: Pt[] = [];
  for (let i = 0; i + 2 < letters.length; i += 3) {
    const t = letters.slice(i, i + 3), u = (t[0]![0] + t[1]![0] + t[2]![0]) / 3, back = u > 4.5 ? 0.5 : u > 3.2 ? 0.22 : 0;
    for (const p of t) out.push([((p[0] - back) * w) / (RENFE_WIDTH - 0.5) + slope * p[1] * h, p[1] * h]);
  }
  return out;
}

/** The bumper's band round the foot of the white, ribbed on the corners and sides, a flat pad on each side of the coupler. */
function bumper(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), y: readonly number[] = [0.92, 0.94, 1.245, 1.267], off: readonly number[] = [0, 0.05, 0.05, 0];
  const rows = y.map((v, i) => plan(v, WIDE, off[i]!).slice(HOLE, -1)), n = rows[0]!.length;
  const P = (i: number, j: number, s: number): Vec3 => [X(rows[i]![j]![0]), y[i]!, s * rows[i]![j]![1]];
  m.scope("bumper", () => {
    for (const s of [1, -1]) {
      for (let j = 0; j + 1 < n; j++) {
        const nd = e * (rows[1]![j + 1]![1] - rows[1]![j]![1]), nz = s * (rows[1]![j + 1]![0] - rows[1]![j]![0]);
        for (let i = 0; i < 3; i++) m.facets("bumperG", [P(i, j, s), P(i, j + 1, s), P(i + 1, j + 1, s), P(i, j, s), P(i + 1, j + 1, s), P(i + 1, j, s)], i === 1 ? [nd, 0, nz] : [nd * 0.3, i === 0 ? -1 : 1, nz * 0.3]);
      }
      m.facets("bumperG", [P(0, n - 1, s), P(1, n - 1, s), P(2, n - 1, s), P(0, n - 1, s), P(2, n - 1, s), P(3, n - 1, s)], [-e, 0, 0]);
      m.facets("bumperG", [P(0, 0, s), P(1, 0, s), P(2, 0, s), P(0, 0, s), P(2, 0, s), P(3, 0, s)], [0, 0, -s]);
      // the ribs along the corner and the side
      m.scope("ribs", () => {
        const path = plan(1.1, WIDE - 0.02, 0.054).slice(FACE_Z.length), run: number[] = [0];
        for (let i = 1; i < path.length - 1; i++) run.push(run[i - 1]! + Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]));
        const total = run[run.length - 1]!, spot = (t: number): Pt => { let i = 1; while (i < run.length - 1 && run[i]! < t) i++; const k = (t - run[i - 1]!) / (run[i]! - run[i - 1]!); return [path[i - 1]![0] + (path[i]![0] - path[i - 1]![0]) * k, path[i - 1]![1] + (path[i]![1] - path[i - 1]![1]) * k]; };
        const count = 24;
        for (let i = 1; i < count; i++) {
          const a = spot((i / count) * total - 0.011), b = spot((i / count) * total + 0.011), q = (p: Pt, v: number): Vec3 => [X(p[0]), v, s * p[1]];
          m.facets("bumperRib", [q(a, 0.96), q(b, 0.96), q(b, 1.225), q(a, 0.96), q(b, 1.225), q(a, 1.225)], [e * (b[1] - a[1]), 0, s * (b[0] - a[0])]);
        }
      });
      // the pad
      m.scope("pad", () => {
        const [z0, z1, k] = [0.855, 1.185, 0.02], d = (z: number): number => edgeAt(MIDDLE, 1.1) - 0.05 + bow(z), f = (z: number, v: number, out: number): Vec3 => [X(d(z) - out), v, s * z];
        const o: Pt[] = [[z0, 0.925], [z1, 0.925], [z1, 1.262], [z0, 1.262]], i: Pt[] = [[z0 + k, 0.925 + k], [z1 - k, 0.925 + k], [z1 - k, 1.262 - k], [z0 + k, 1.262 - k]];
        const N: Vec3[] = [[0.4 * e, -1, 0], [0.4 * e, 0, s], [0.4 * e, 1, 0], [0.4 * e, 0, -s]];
        for (let c = 0; c < 4; c++) { const g = (c + 1) % 4; m.facets("bumperG", [f(o[c]![0], o[c]![1], -0.02), f(o[g]![0], o[g]![1], -0.02), f(i[g]![0], i[g]![1], 0.035), f(o[c]![0], o[c]![1], -0.02), f(i[g]![0], i[g]![1], 0.035), f(i[c]![0], i[c]![1], 0.035)], N[c]!); }
        m.facets("pad", [f(i[0]![0], i[0]![1], 0.035), f(i[1]![0], i[1]![1], 0.035), f(i[2]![0], i[2]![1], 0.035), f(i[0]![0], i[0]![1], 0.035), f(i[2]![0], i[2]![1], 0.035), f(i[3]![0], i[3]![1], 0.035)], [e, 0, 0]);
      });
    }
  });
}

/** The coupler's opening: its grey frame running in, the dark room behind it; the coupler with its two round heads, the cylinder over it, the hoses, the red lever. */
function coupler(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), { hw, y: [f, h], r } = OPENING;
  const skinAt = (z: number, y: number): Vec3 => [edgeAt(MIDDLE, y) + bow(z), y, z];
  /** The opening's outline from its foot's middle round to its head's, the inner frame's beside it. */
  const outer: Vec3[] = [skinAt(0, f)], inner: Vec3[] = [[0.42, 0.84, 0]], back = 1.15;
  const q = { hw: 0.565, y: [0.84, 1.37] as const, r: 0.13 };
  for (const [y, v, k] of [[f, q.y[0], 1], [h, q.y[1], -1]] as const) for (let i = 0; i <= 4; i++) {
    const w = ((k > 0 ? i : 4 - i) / 4) * (Math.PI / 2);
    outer.push(skinAt(hw - r + r * Math.sin(w), y + k * (r - r * Math.cos(w))));
    inner.push([0.42, v + k * (q.r - q.r * Math.cos(w)), q.hw - q.r + q.r * Math.sin(w)]);
    if (k > 0 && i === 4) for (const u of [BODY.A, 1.267]) { outer.push(skinAt(hw, u)); inner.push([0.42, 0.97 + (u - BODY.A) * 0.8, q.hw]); }
  }
  outer.push(skinAt(0, h));
  inner.push([0.42, q.y[1], 0]);
  const V = (p: Vec3, s: number, d = p[0]): Vec3 => [X(d), p[1], s * p[2]];
  m.scope("coupler opening", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < outer.length; i++) {
      const [a, b, c, d] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!], n: Vec3 = [0.3 * e, 1.1 - (a[1] + b[1]) / 2, -s * (Math.abs(b[2] - a[2]) < 0.02 ? 1 : 0.2)];
      m.facets("frameG", [V(a, s), V(b, s), V(c, s), V(a, s), V(c, s), V(d, s)], n);
      m.facets("recess", [V(d, s), V(c, s), V(c, s, back), V(d, s), V(c, s, back), V(d, s, back)], n);
      m.facets("recess", [[X(back), 1.1, 0], V(d, s, back), V(c, s, back)], [e, 0, 0]);
    }
  });
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(-e * z0, -e * z1), Math.max(-e * z0, -e * z1));
  // z here runs to the viewer's right
  m.scope("coupler", () => {
    const p = (d: number, y: number, z: number): Vec3 => [X(d), y, -e * z];
    box("couplerPlate", -0.05, 0.05, 0.86, 1.215, -0.22, 0.3);
    box("coupler", 0.05, 0.5, 0.88, 1.18, -0.16, 0.24);
    box("under", 0.5, 1.12, 0.94, 1.1, -0.09, 0.17);
    // the foot reaching across to the left
    box("couplerPlate", -0.045, 0.02, 0.8, 0.86, -0.42, 0.26);
    box("coupler", -0.062, 0.03, 0.76, 0.93, -0.02, 0.12);
    // the ball and the socket
    const cone = (mat: string, z: number, r0: number, r1: number, d0: number, d1: number): void => {
      const g = (rad: number): Array<[number, number]> => ngon(12, rad, 0, -e * z, 1.05);
      m.sweep(mat, "x", e > 0 ? g(r0) : g(r1), Math.min(X(d0), X(d1)), e > 0 ? g(r1) : g(r0), Math.max(X(d0), X(d1)));
    };
    cone("steel", -0.09, 0.115, 0.1, -0.05, -0.08);
    cone("steel", -0.09, 0.1, 0.045, -0.08, -0.115);
    cone("rubber", 0.165, 0.112, 0.112, -0.05, -0.056);
    // the cylinder over it with its hoses
    m.rod("coupler", p(-0.03, 1.335, -0.28), p(-0.03, 1.335, 0.29), 0.055, 10);
    box("couplerPlate", -0.02, 0.1, 1.215, 1.27, -0.2, 0.28);
    m.rod("steel", p(-0.02, 1.335, -0.27), p(-0.01, 1.32, -0.37), 0.045, 8);
    m.rod("steel", p(-0.01, 1.32, -0.37), p(0, 1.2, -0.41), 0.045, 8);
    m.rod("coupler", p(0, 1.2, -0.41), p(0, 0.86, -0.4), 0.034, 8);
    for (const [z, w] of [[-0.34, 0.022], [-0.29, 0.02]] as const) { m.rod("rubber", p(0, 1.33, z), p(0.02, 1.1, z - 0.01), w, 6); m.rod("rubber", p(0.02, 1.1, z - 0.01), p(0.06, 0.94, z + 0.05), w, 6); }
    m.rod("rubber", p(0, 1.3, 0.33), p(0.03, 0.98, 0.34), 0.022, 6);
    // the uncoupling lever
    m.rod("lever", p(-0.06, 0.82, 0.08), p(-0.085, 0.6, 0.33), 0.022, 8);
  });
}

/** Under the front: its floor, the bogie's bay behind the slanted edge, the guard irons. */
function underside(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), y = BODY.B, foot = plan(y, slant(y)), z = 1.33, w0 = foot[foot.length - 1]![1], w1 = BODY.W;
  m.scope("floor", () => {
    for (let i = 0; i + 1 < foot.length; i++) {
      const [a, b] = [foot[i]!, foot[i + 1]!];
      m.facets("under", [[X(a[0]), y, a[1]], [X(b[0]), y, b[1]], [X(b[0]), y, -b[1]], [X(a[0]), y, a[1]], [X(b[0]), y, -b[1]], [X(a[0]), y, -a[1]]], [0, -1, 0]);
    }
  });
  m.scope("bogie bay", () => {
    const x0 = X(slant(y)), x1 = X(slant(BODY.A)), x2 = X(JOIN), t = BODY.A;
    m.facets("under", [[x1, t, w1], [x1, t, -w1], [x0, y, -w0], [x1, t, w1], [x0, y, -w0], [x0, y, w0]], [-e, 0.2, 0]);
    // the ceiling inside the white side's hem
    for (const s of [1, -1]) m.facets("under", [[x1, t, s * w1], [x2, t, s * w1], [x2, t, s * z], [x1, t, s * w1], [x2, t, s * z], [x1, t, s * z]], [0, -1, 0]);
    m.facets("under", [[x1, t, z], [x2, t, z], [x2, t, -z], [x1, t, z], [x2, t, -z], [x1, t, -z]], [0, -1, 0]);
  });
  m.scope("guard irons", () => {
    for (const s of [1, -1]) {
      const [a, b] = [Math.min(X(2.28), X(2.62)), Math.max(X(2.28), X(2.62))];
      block(m, "guard", a, b, 0.09, 0.42, ...side(s, 1.0, 1.03));
      block(m, "bogieFrame", a + 0.05, b - 0.05, 0.4, BODY.A - 0.02, ...side(s, 0.93, 0.998));
    }
  });
}

/** The lamps, the wipers, the marks and numbers, the mirrors, what stands on the cab's roof. */
function details(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1)), body = placer(X, skin());
  /** Loose triangles seen from ahead round (u, v), u toward the viewer's right. */
  const lay = (mat: string, tris: readonly Pt[], u: number, v: number, proud: number): void => m.facets(mat, tris.map((p) => body("front", [-e * (u + p[0]), v + p[1]], 1, proud)), [e, 0.3, 0]);
  /** Loose triangles on side s, u along the reading direction over [d0, d1]. */
  const label = (mat: string, tris: readonly Pt[], s: number, d0: number, d1: number, y: number, proud = 0.004): void => m.facets(mat, tris.map((p) => body("side", [s * e < 0 ? d0 + p[0] : d1 - p[0], y + p[1]], s, proud)), [0.2 * e, 0, s]);
  m.scope("lamps", () => {
    for (const s of [1, -1]) {
      lay("lampCore", round(0.082, 12), s * 0.12, 3.56, 0.003);
      lay("lampHead", round(0.062, 12), s * 0.12, 3.56, 0.007);
      lay("lampHead", [[-0.1, -0.06], [0.125, -0.06], [0.1, 0.06], [-0.1, -0.06], [0.1, 0.06], [-0.1, 0.06]], s * 1.17, 1.396, 0.004);
      lay("lampRed", round(0.045, 10), s * 0.945, 1.396, 0.004);
    }
  });
  m.scope("display", () => {
    const dots: Pt[] = [], put = (u: number, v: number): void => { dots.push([u, v], [u + 0.017, v], [u + 0.017, v + 0.017], [u, v], [u + 0.017, v + 0.017], [u, v + 0.017]); };
    // two rows of small letters, as lit dots
    const rows: ReadonlyArray<readonly [number, readonly number[]]> = [[0.02, [0, 2, 4, 6, 8, 9, 12, 14, 16, 18, 20, 23, 25, 26, 28, 30]], [-0.045, [0, 2, 5, 7, 9, 12, 13, 16, 18, 20, 21, 24, 26, 28, 30]]];
    for (const [v, us] of rows) for (const k of us) { put(-0.45 + k * 0.029, v); if (k % 3 !== 1) put(-0.45 + k * 0.029, v + 0.026); }
    lay("amber", dots, 0, 3.3, 0.003);
  });
  m.scope("marks", () => {
    lay("logo", word446(0.8, 0.114, 0.29), -0.405, 1.93, 0.004);
    lay("red", round(0.118, 20), 0, 1.7, 0.004);
    lay("white", hook(0.118), 0, 1.7, 0.007);
    lay("white", bold(number, 0.138), -1.19, 3.205, 0.004);
    for (const s of [1, -1]) {
      label("logo", word446(0.7, 0.1, 0.25), s, 0.49, 1.18, 1.822);
      label("white", bold(number, 0.145), s, 1.47, 1.98, 3.25);
      label("white", round(0.085, 14), s, 2.03, 2.03, 1.33);
      label("red", hook(0.1), s, 2.03, 2.03, 1.33, 0.007);
    }
  });
  m.scope("wipers", () => {
    // both pivots under the glass, the arms leaning to the viewer's left, the blades upright
    for (const [u, v, a, b] of [[-0.74, -0.965, -0.965, -0.965], [0.16, -0.12, -0.19, -0.05]] as const) {
      const p = (z: number, y: number, h: number): Vec3 => body("front", [-e * z, y], 1, h);
      m.rod("rubber", p(u, 2.19, -0.01), p(u, 2.19, 0.055), 0.034, 8);
      m.rod("rubber", p(u, 2.19, 0.045), p(v, 2.72, 0.05), 0.015, 5);
      m.rod("rubber", p(b, 2.38, 0.022), p(a, 3.03, 0.022), 0.013, 5);
      m.rod("rubber", p(v, 2.72, 0.05), p(v, 2.74, 0.015), 0.013, 5);
    }
  });
  m.scope("mirrors", () => {
    for (const s of [1, -1]) {
      // a slim housing on its stalk, its glass turned back to the driver
      const [x0, x1] = [Math.min(X(0.83), X(1.06)), Math.max(X(0.83), X(1.06))], z = side(s, 1.415, 1.53);
      block(m, "mirrorG", x0, x1, 2.47, 2.9, ...z);
      const xb = X(1.063);
      m.facets("mirrorFace", [[xb, 2.5, z[0] + 0.015], [xb, 2.5, z[1] - 0.015], [xb, 2.87, z[1] - 0.015], [xb, 2.5, z[0] + 0.015], [xb, 2.87, z[1] - 0.015], [xb, 2.87, z[0] + 0.015]], [-e, 0, 0]);
      m.rod("cabMask", [X(0.95), 2.48, s * 1.46], body("side", [0.95, 2.26], s, -0.01), 0.012, 5);
      m.rod("cabMask", [X(0.95), 2.84, s * 1.43], body("side", [0.95, 2.84], s, -0.01), 0.014, 5);
    }
  });
  m.scope("cab side fittings", () => {
    for (const s of [1, -1]) {
      // the crew door's handle
      label("gap", [[0, 0], [0.12, 0], [0.12, 0.05], [0, 0], [0.12, 0.05], [0, 0.05]], s, 1.95, 2.07, 1.7);
      label("trim", [[0, 0], [0.09, 0], [0.09, 0.022], [0, 0], [0.09, 0.022], [0, 0.022]], s, 1.965, 2.055, 1.725, 0.012);
    }
  });
  m.scope("roof fittings", () => {
    const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)], z = (a: number, b: number): [number, number] => span(-e * a, -e * b);
    // the horns under their hoods at both edges, the red fin and the aerial between them
    for (const u of [-1.08, 1.08]) {
      const c = ngon(10, 0.13, 0, -e * u, 3.68);
      m.sweep("red", "x", c, Math.min(X(1.75), X(2.12)), c, Math.max(X(1.75), X(2.12)));
    }
    const lo: Array<[number, number]> = [[-e * -0.73, 3.74], [-e * -0.41, 3.74], [-e * -0.41, 3.86], [-e * -0.5, 3.99], [-e * -0.62, 3.99], [-e * -0.73, 3.86]];
    m.sweep("red", "x", e > 0 ? [...lo].reverse() : lo, Math.min(X(1.86), X(1.98)), e > 0 ? [...lo].reverse() : lo, Math.max(X(1.86), X(1.98)));
    m.rod("red", [X(1.44), 3.74, -e * 0.55], [X(1.44), 3.9, -e * 0.55], 0.03, 8);
    block(m, "red", ...span(X(1.5), X(1.66)), 3.755, 3.785, ...z(-0.12, 0.1));
  });
}

/** The front from its tip to the join, X the place of d behind the tip; `number` the motor car's. */
export function draw446Nose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => painted(m, X, skin(), fields(), "white"));
    bumper(m, X);
    coupler(m, X);
    underside(m, X);
    details(m, X, number);
  });
}
