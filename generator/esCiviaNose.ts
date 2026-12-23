// The nose of the Renfe Civia (CAF's type), from the coupler's cover to the front edge of the window
// band behind the crew's door: the raked rounded face with its grey oval shield, the red hood whose rim
// stands over the roof, the closed coupler cover between the boxy white cheeks, the dark skirt under
// them, the cab side. See docs/models/spain-trains.md.
//
// Measured with cameras fitted together to four photographs (assets/renfe-civia/SOURCES.md): 463-199 at
// Utebo, 465-076, 465-048 at El Casar and 549 at Aranjuez side-on; 40 points, mostly within 3 px of 1280
// px pictures, scaled to the 2.94 m body, the 1.668 m gauge and the 22.28 m from the cover's front to the
// joint. d metres run back from the tip, y up from the rail, z out from the centre line:
//   centre line: cover d 0 y 1.0 - 1.2, emblem d 0.27 y 1.49, camera d 0.52 y 1.92, d 1.21 y 2.71,
//   d 1.59 y 3.14, headlight d 2.11 y 3.48, d 2.46 y 3.75, the hood's rear edge d 3.06 y 3.87
//   display's corners z 0.62 y 2.22 and z 0.61 y 2.01; windscreen's foot d 1.1 y 2.37 z 1.02, head d 2.06 y 3.26 z 1.17
//   upper lamp d 1.13 y 2.18 z 1.25 to d 0.84 y 1.94 z 1.05, lower d 0.78 y 1.91 z 1.0 to d 0.53 y 1.66 z 0.8
//   cover: top y 1.74, sides z 0.88 - 0.91, foot y 0.82, its red ends y 1.35 in the middle, 1.5 at the sides
//   cheek pods d 0.52 - 0.88, y 0.995 - 1.38, corner z 1.17; white foot y 0.83 ahead, 1.02 from d 2.7
//   quarter pane d 2.07 - 2.48 y 2.34 - 2.76; crew door d 2.65 - 3.34, its window y 2.36 - 3.22
//   gutter y 3.49; skirt's foot y 0.49, its rear edge d 3.3 y 0.49 to d 3.7 y 1.02; plough y 0.31

//
// The skin is one mesh; the paint is a list of convex fields, each seen from the side [d, y] or from
// ahead [z, y] and cast from the photographs onto this surface, cut into the skin's own triangles
// (esS120Nose.ts `painted`), so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";
import { convex, line, type Part, size, smooth, star } from "./esS130Nose.ts";
import { type Field, painted, placer } from "./esS120Nose.ts";

/** The body's section behind the nose: half width, widest height, shoulder, crown under the fairings, the white side's foot and the skirt's. */
export const BODY = { W: 1.47, Y: 1.2, S: 3.49, C: 3.8, lean: 0.925, A: 1.02, B: 0.49, roofPower: 3, arc: 10 } as const;
/** Where the nose ends: just ahead of the window band. */
export const JOIN = 3.62;
/** The sides' half widths at the skirt's foot and at the white side's foot, over W (the kit body's `tiltSection`). */
export const SKIRT_W = { wl: 0.95, wa: 0.985 } as const;
type Tri = readonly [Vec3, Vec3, Vec3];
type At = (d: number) => number;

// ---------------------------------------------------------------------------
// the surface: at every height a rounded plan, from the centre line back to the full width

/** The body's half width at a height. */
function half(y: number): number {
  const { W, Y, S, C, lean, A, B } = BODY;
  if (y >= C) return 0;
  if (y > S) return W * lean * (1 - ((y - S) / (C - S)) ** BODY.roofPower) ** (1 / BODY.roofPower);
  if (y > Y) return W * (1 + ((lean - 1) * (y - Y)) / (S - Y));
  if (y > A) return W * (SKIRT_W.wa + ((1 - SKIRT_W.wa) * (y - A)) / (Y - A));
  return W * (SKIRT_W.wl + ((SKIRT_W.wa - SKIRT_W.wl) * Math.max(0, y - B)) / (A - B));
}
/** The centre line, d by height, and where the plan reaches the full width. */
const MIDDLE = smooth([[0.8, 0], [1.12, 0], [1.25, 0.035], [1.36, 0.13], [1.49, 0.262], [1.65, 0.365], [1.92, 0.545], [2.22, 0.785], [2.71, 1.21], [2.9, 1.37], [3.14, 1.59], [3.32, 1.81], [3.46, 2.03], [3.6, 2.24], [3.7, 2.4], [3.75, 2.52], [3.785, 2.75], [BODY.C, 3.15]]);
const FULL = smooth([[0.8, 2.1], [1.25, 2.1], [1.45, 1.75], [2.2, 1.7], [2.6, 2.0], [3.2, 2.46], [3.5, 2.62], [3.7, 2.95], [BODY.C, 3.4]]);
const PLAN = 2.45;

/** The face's d at (y, z). */
export function faceD(y: number, z: number): number {
  const p = MIDDLE(y), q = FULL(y), w = half(y);
  return q - (q - p) * Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(z) / Math.max(1e-6, w)) ** PLAN));
}
/** The half width at (d, y). */
export function faceZ(d: number, y: number): number {
  const p = MIDDLE(y), q = FULL(y);
  if (d >= q) return half(y);
  if (d <= p) return 0;
  return half(y) * (1 - ((q - d) / (q - p)) ** 2) ** (1 / PLAN);
}
/** The crown's height at d. */
function crown(d: number): number {
  let lo = 1.2, hi: number = BODY.C;
  for (let i = 0; i < 40; i++) { const y = (lo + hi) / 2; if (MIDDLE(y) < d) lo = y; else hi = y; }
  return lo;
}
/** The white side's foot, lower under the cheeks. */
const footY = smooth([[0.34, 0.825], [1.0, 0.83], [1.6, 0.91], [2.2, 0.98], [2.75, BODY.A], [JOIN, BODY.A]]);

/** The columns: shares of the arc from the crown down to the waist, then three more to the foot. */
const SHARES: readonly number[] = [0, 0.09, 0.18, 0.25, 0.3, 0.35, 0.4, 0.45, 0.51, 0.58, 0.66, 0.74, 0.83, 0.92, 1];
const WAIST = 1.2;
const LOWER: readonly number[] = [0.4, 0.75, 1];
const ROWS: readonly number[] = [0.34, 0.43, 0.54, 0.67, 0.82, 1.0, 1.2, 1.45, 1.7, 1.95, 2.2, 2.45, 2.7, 3.06, JOIN];
/** The section at d from the crown to the foot. */
function section(d: number): Vec3[] {
  const top = crown(d), n = 120, path: Pt[] = [[top, 0]], run: number[] = [0];
  for (let i = 1; i <= n; i++) {
    const y = top - (top - WAIST) * (i / n) ** 2.5, q: Pt = [y, faceZ(d, y)], p = path[i - 1]!;
    path.push(q);
    run.push(run[i - 1]! + Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  const out: Vec3[] = [];
  for (const share of SHARES) {
    const at = share * run[n]!;
    let i = 1;
    while (i < n && run[i]! < at) i++;
    const k = (at - run[i - 1]!) / (run[i]! - run[i - 1]!), p = path[i - 1]!, q = path[i]!;
    out.push([d, p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
  }
  for (const k of LOWER) { const y = WAIST + (footY(d) - WAIST) * k; out.push([d, y, faceZ(d, y)]); }
  return out;
}

const push = (out: Tri[], a: Vec3, b: Vec3, c: Vec3, e: Vec3): void => {
  if (size([a, b, c]) > 1e-7) out.push([a, b, c]);
  if (size([a, c, e]) > 1e-7) out.push([a, c, e]);
};
/** The skin's triangles on the +Z half behind the cover. */
export function bodySkin(): Tri[] {
  const out: Tri[] = [], rows = ROWS.map(section);
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i]!.length; j++) push(out, rows[i]![j]!, rows[i]![j + 1]!, rows[i + 1]![j + 1]!, rows[i + 1]![j]!);
  return out;
}
/** The front's columns and rings, shares of the way from its middle to its edge. */
const RINGS: readonly number[] = [1, 0.9, 0.79, 0.66, 0.5, 0.28, 0];
/** The front's triangles on the +Z half: rings round (y 1.2, z 0) above the waist, upright strips below it. */
export function coverSkin(): Tri[] {
  const edge = section(ROWS[0]!), waist = SHARES.length - 1, out: Tri[] = [];
  const above = (i: number, r: number): Vec3 => { const p = edge[i]!; if (r === 1) return p; const y = WAIST + (p[1] - WAIST) * r, z = p[2] * r; return [faceD(y, z), y, z]; };
  const below = (i: number, r: number): Vec3 => { const p = edge[i]!; return r === 1 ? p : [faceD(p[1], p[2] * r), p[1], p[2] * r]; };
  for (let k = 0; k + 1 < RINGS.length; k++) {
    const a = RINGS[k]!, b = RINGS[k + 1]!;
    for (let i = 0; i < waist; i++) push(out, above(i, a), above(i + 1, a), above(i + 1, b), above(i, b));
    for (let i = waist; i + 1 < edge.length; i++) push(out, below(i, a), below(i + 1, a), below(i + 1, b), below(i, b));
  }
  return out;
}

// ---------------------------------------------------------------------------
// the paint's outlines

/** The side's lines: the purple one, the red one, the red one under the gutter, the gutter; the window band. */
export const LINES = { purple: [1.3, 1.42], red: [1.51, 1.605], cantrail: [3.31, 3.4], gutter: 3.49 } as const;
export const BAND = [1.99, 2.93] as const;
/** The grey oval shield round the screen, the display and the headlight [z, y] (the half). */
export const SHIELD: readonly Pt[] = [[0, 1.795], [0.25, 1.812], [0.5, 1.875], [0.78, 2.0], [0.97, 2.15], [1.09, 2.3], [1.16, 2.5], [1.195, 2.75], [1.185, 3.07], [1.13, 3.36], [1.0, 3.57], [0.78, 3.67], [0.45, 3.715], [0, 3.73]];
/** The windscreen, the destination display, the big headlight's pane. */
export const SCREEN: readonly Pt[] = [[0, 2.39], [0.8, 2.4], [0.9, 2.44], [0.98, 2.58], [1.07, 2.86], [1.095, 3.08], [1.05, 3.2], [0.85, 3.235], [0, 3.235]];
export const DISPLAY: readonly Pt[] = [[0, 2.02], [0.52, 2.02], [0.615, 2.085], [0.645, 2.17], [0.635, 2.232], [0, 2.232]];
const HEADLIGHT: readonly Pt[] = [[0, 3.33], [0.1, 3.335], [0.2, 3.385], [0.25, 3.46], [0.245, 3.54], [0.18, 3.6], [0, 3.615]];
/** An almond from a to b [z, y], half as wide as w to each side, its ends rounded. */
const almond = (a: Pt, b: Pt, w: number): Pt[] => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const at = (t: number, side: number): Pt => [a[0] + u[0] * l * t + u[1] * w * side, a[1] + u[1] * l * t - u[0] * w * side];
  return [at(0, -0.12), at(0, 0.12), at(0.16, 0.66), at(0.38, 0.98), at(0.62, 0.98), at(0.84, 0.66), at(1, 0.12), at(1, -0.12), at(0.84, -0.66), at(0.62, -0.98), at(0.38, -0.98), at(0.16, -0.66)];
};
/** The two almond lamps at each corner [z, y]. */
export const LAMPS: readonly (readonly Pt[])[] = [almond([1.035, 1.935], [1.243, 2.2], 0.062), almond([0.795, 1.65], [0.998, 1.91], 0.06)];
/** The red's lower edge from the middle of the cover round the corner and up behind the shield to the crown [d, y]. */
export const RED_FOOT: readonly Pt[] = [[0, 1.345], [0.145, 1.35], [0.285, 1.402], [0.49, 1.502], [0.66, 1.62], [0.83, 1.755], [1.0, 1.91], [1.2, 2.112], [1.41, 2.33], [1.61, 2.555], [1.93, 2.895], [2.256, 3.236], [2.513, 3.5], [2.66, 3.64], [2.76, 3.7], [2.9, 3.755], [3.06, 3.7945]];
/** The coupler cover's outline [z, y] (the half) and the dark gap round its lower corner. */
export const COVER: readonly Pt[] = [[0, 1.74], [0.6, 1.738], [0.72, 1.695], [0.81, 1.61], [0.868, 1.5], [0.912, 1.38], [0.935, 1.25], [0.94, 1.0], [0.92, 0.9], [0.84, 0.83], [0.8, 0.815]];
const GAP: readonly Pt[] = [[0.945, 1.02], [0.975, 1.02], [1.0, 0.8], [0.8, 0.8], [0.84, 0.836], [0.92, 0.905]];
/** The crew's door: its leaf, the window with its cut corner; the small pane ahead of it. */
export const CREW_DOOR = { leaf: [2.66, 3.34, 1.43, 3.25], window: [[2.77, 2.38], [3.04, 2.38], [3.24, 2.62], [3.24, 3.15], [2.77, 3.15]] as readonly Pt[] } as const;
export const QUARTER: readonly Pt[] = [[2.08, 2.355], [2.45, 2.35], [2.465, 2.745], [2.2, 2.745], [2.08, 2.62]];
/** The dark side panel, the red line along its raked front, both from the cantrail down to the panel's foot. */
const PANEL: readonly Pt[] = [[1.745, 2.3], [3.05, 2.3], [JOIN, 2.957], [JOIN, 3.31], [2.75, 3.31]];
const RAKE: readonly Pt[] = [[1.53, 2.28], [1.745, 2.28], [2.75, 3.31], [2.557, 3.4]];
/** The red wedge behind the cheek, the purple line's drop under the door. */
const WEDGE: readonly Pt[] = [[0.96, 0.8], [1.79, 0.8], [1.9, 0.955], [2.29, 1.51], [2.35, 1.605], [1.755, 1.605]];
const DROP: readonly Pt[] = [[2.18, 0.95], [2.79, 0.95], [3.11, 1.3], [3.13, 1.42], [2.6, 1.42]];

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle with rounded corners. */
export const rounded = (d0: number, d1: number, y0: number, y1: number, r: number): Pt[] => {
  const k = 0.3 * r;
  return [[d0 + r, y0], [d1 - r, y0], [d1 - k, y0 + k], [d1, y0 + r], [d1, y1 - r], [d1 - k, y1 - k], [d1 - r, y1], [d0 + r, y1], [d0 + k, y1 - k], [d0, y1 - r], [d0, y0 + r], [d0 + k, y0 + k]];
};
/** Everything ahead of and over a line. */
const over = (p: readonly Pt[]): Part[] => p.slice(1).map((b, i) => { const a = p[i]!; return convex("side", [a, b, [-1, b[1]], [-1, a[1]]]); });

/** The paint, the first field over the later ones. */
function fields(): Field[] {
  const [l0, l1, y0, y1] = CREW_DOOR.leaf, { purple, red, cantrail, gutter } = LINES;
  return [
    { mat: "lampPane", parts: star("front", HEADLIGHT, [0.08, 3.47]) },
    { mat: "cabMask", parts: line("front", HEADLIGHT, 0.028) },
    ...LAMPS.flatMap((p): Field[] => [{ mat: "lampPane", parts: star("front", p) }, { mat: "cabMask", parts: line("front", p, 0.018, true) }]),
    { mat: "display", parts: star("front", DISPLAY, [0.2, 2.12]) },
    { mat: "cabMask", parts: line("front", DISPLAY, 0.02) },
    { mat: "cabGlass", parts: star("front", SCREEN, [0.4, 2.8]) },
    { mat: "cabMask", parts: line("front", SCREEN, 0.045) },
    { mat: "cabMask", parts: line("front", [[0, 2.278], [0.985, 2.272]], 0.012) },
    { mat: "shield", parts: star("front", SHIELD, [0.4, 2.8]) },
    { mat: "gap", parts: [convex("front", [GAP[0]!, GAP[1]!, GAP[2]!, GAP[5]!]), convex("front", [GAP[2]!, GAP[3]!, GAP[4]!, GAP[5]!])] },
    { mat: "gap", parts: [convex("front", [[0, 0.7], [0.055, 0.7], [0.05, 0.93], [0.03, 0.99], [0, 1.007]])] },
    { mat: "coverSeam", parts: line("front", COVER, 0.014) },
    { mat: "red", parts: over(RED_FOOT) },
    // the cab side: the crew's door over the panel and the lines
    { mat: "sideGlass", parts: [...star("side", QUARTER), ...star("side", CREW_DOOR.window)] },
    { mat: "cabMask", parts: [...line("side", QUARTER, 0.036, true), ...line("side", CREW_DOOR.window, 0.04, true)] },
    { mat: "seam", parts: line("side", rounded(l0, l1, y0, y1, 0.11), 0.014, true) },
    { mat: "seam", parts: line("side", rounded(l0 - 0.045, l1 + 0.045, y0 - 0.045, y1 + 0.035, 0.14), 0.01, true) },
    { mat: "seam", parts: [convex("side", rect(2.505, 2.519, BODY.A, 3.45))] },
    { mat: "recess", parts: [convex("side", rect(2.33, 2.45, 1.44, 2.27)), convex("side", rect(3.575, JOIN, 1.46, 2.93))] },
    { mat: "gap", parts: [convex("side", rect(3.16, 3.29, 1.82, 1.875))] },
    { mat: "red", parts: [convex("side", RAKE), convex("side", rect(2.6, JOIN, cantrail[0], cantrail[1]))] },
    { mat: "panelG", parts: star("side", PANEL, [2.7, 2.8]) },
    { mat: "seam", parts: [convex("side", rect(0.9, 2.0, 0.99, 1.0))] },
    { mat: "red", parts: [convex("side", [WEDGE[0]!, WEDGE[1]!, WEDGE[2]!, WEDGE[3]!, WEDGE[5]!]), convex("side", [WEDGE[3]!, WEDGE[4]!, WEDGE[5]!]), convex("side", rect(2.2, JOIN, red[0], red[1]))] },
    { mat: "purple", parts: [convex("side", DROP), convex("side", rect(3.0, JOIN, purple[0], purple[1]))] },
    { mat: "gutter", parts: [convex("side", rect(2.4, JOIN, gutter - 0.012, gutter + 0.012))] },
    { mat: "roofG", parts: [convex("side", rect(2.4, JOIN + 0.1, gutter, 9))] },
  ];
}

// ---------------------------------------------------------------------------
// what stands on the skin and under it

/** The Cercanias emblem, radius r round the origin: a ring and the hook inside it, loose triangles. */
export function emblem(r: number): Pt[] {
  const out: Pt[] = [];
  const arc = (r0: number, r1: number, a0: number, a1: number, n: number): void => {
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, p = (q: number, w: number): Pt => [q * Math.cos(w), q * Math.sin(w)];
      out.push(p(r0, a), p(r1, a), p(r1, b), p(r0, a), p(r1, b), p(r0, b));
    }
  };
  arc(r * 0.8, r, 0, 2 * Math.PI, 14);
  arc(r * 0.2, r * 0.5, 0.45 * Math.PI, -1.15 * Math.PI, 8);
  return out;
}

/** The hood's rim: the red rises behind the shield and stands over the grey roof, a wall down behind it. */
function hoodRim(m: MeshBuilder, X: At): void {
  const back = RED_FOOT.slice(10), n = back.length;
  /** On the skin at the crown's end the height gives no width: the last point is the middle. */
  const at = (d: number, y: number): Vec3 => [d, Math.min(y, crown(d)), faceZ(d, Math.min(y, crown(d)))];
  const edge = back.map(([d, y], i): Vec3 => (i === n - 1 ? [d, crown(d), 0] : at(d, y)));
  // most of the way across the red to the shield's edge [z, y]
  const shield: readonly Pt[] = [[1.19, 2.9], [1.16, 3.2], [1.07, 3.47], [0.95, 3.6], [0.78, 3.67], [0.45, 3.715], [0, 3.73]];
  const ahead = edge.map((p, i): Vec3 => { const q = shield[i]!, y = p[1] + (q[1] - p[1]) * 0.75, z = p[2] + (q[0] - p[2]) * 0.75; return [faceD(y, z), y, z]; });
  const lift = (p: Vec3, h: number): Vec3 => { const l = Math.hypot(p[1] - 2.2, p[2]) || 1; return [p[0], p[1] + ((p[1] - 2.2) / l) * h, p[2] + (p[2] / l) * h]; };
  m.scope("hood rim", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < n; i++) {
      const h = (k: number): number => 0.004 + 0.1 * Math.min(1, k / 4), v = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]], e = Math.sign(X(0) - X(1));
      const a = v(lift(ahead[i]!, 0.004)), b = v(lift(ahead[i + 1]!, 0.004)), c = v(lift(edge[i + 1]!, h(i + 1))), d = v(lift(edge[i]!, h(i)));
      const c0 = v(lift(edge[i + 1]!, -0.02)), d0 = v(lift(edge[i]!, -0.02)), mid = edge[i]!;
      m.facets("red", [a, b, c, a, c, d], [0.2 * e, mid[1] - 2.2, s * mid[2]]);
      m.facets("red", [d, c, c0, d, c0, d0], [-e, 0, 0]);
    }
  });
}

/** The boxy cheek beside the cover, its top falling forward, the seam across it. */
function cheeks(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  /** The plan [d, z] from the cover round the corner to the rear edge, the top's height at each. */
  const plan: Pt[] = [[0.47, 0.95], [0.485, 1.12], [0.52, 1.17], [0.9, 1.335]], top = [1.285, 1.3, 1.31, 1.385], foot = 0.83;
  m.scope("cheeks", () => {
    for (const s of [1, -1]) {
      const at = (i: number, y: number, out = 0): Vec3 => [X(plan[i]![0] - (i < 3 ? out : 0)), y, s * (plan[i]![1] + (i > 1 ? out : 0))];
      for (let i = 0; i + 1 < plan.length; i++) {
        const n: Vec3 = [e * (plan[i + 1]![1] - plan[i]![1]), 0, s * (plan[i + 1]![0] - plan[i]![0])];
        m.facets("white", [at(i, foot), at(i + 1, foot), at(i + 1, top[i + 1]!), at(i, foot), at(i + 1, top[i + 1]!), at(i, top[i]!)], n);
        m.facets("seam", [at(i, 0.988, 0.003), at(i + 1, 0.988, 0.003), at(i + 1, 1.0, 0.003), at(i, 0.988, 0.003), at(i + 1, 1.0, 0.003), at(i, 1.0, 0.003)], n);
        // the top and the underside in to the skin
        const p = plan[i]!, q = plan[i + 1]!, into = (d: number, z: number, y: number): Vec3 => [X(d + 0.12), y, s * (z - 0.16)];
        m.facets("white", [at(i, top[i]!), at(i + 1, top[i + 1]!), into(q[0], q[1], top[i + 1]! + 0.03), at(i, top[i]!), into(q[0], q[1], top[i + 1]! + 0.03), into(p[0], p[1], top[i]! + 0.03)], [0, 1, 0]);
        m.facets("under", [at(i, foot), at(i + 1, foot), into(q[0], q[1], foot), at(i, foot), into(q[0], q[1], foot), into(p[0], p[1], foot)], [0, -1, 0]);
      }
      m.facets("seam", [at(3, foot), at(3, top[3]!), [X(1.03), top[3]! + 0.02, s * 1.2], at(3, foot), [X(1.03), top[3]! + 0.02, s * 1.2], [X(1.03), foot, s * 1.2]], [-e, 0, 0]);
    }
  });
}

/** The skirt's slanted rear edge ahead of the leading wheels, d by height. */
const slant = (y: number): number => 3.3 + ((y - BODY.B) / (BODY.A - BODY.B)) * (JOIN - 3.3);

/** The dark skirt under the white: its lip under the cover, its foot; the bogie's bay behind it, the grey plough under it. */
function skirt(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), foot: Vec3[] = [];
  const corner = section(ROWS[0]!), last = corner[corner.length - 1]!;
  for (let i = RINGS.length - 1; i > 0; i--) foot.push([faceD(last[1], last[2] * RINGS[i]!), last[1], last[2] * RINGS[i]!]);
  foot.push(last);
  for (const d of ROWS.slice(1)) { const q = section(d); foot.push(q[q.length - 1]!); }
  /** The rows: height, how far behind the white foot ahead, the share of its width. */
  const rows: ReadonlyArray<readonly [number, number, number]> = [[0, 0.07, 0.985], [0.69, 0.05, 0.975], [0.58, 0.16, 0.965], [BODY.B, 0.36, 0.955]];
  const at = (p: Vec3, k: number, s: number): Vec3 => {
    const [y0, off, w] = rows[k]!, y = k === 0 ? p[1] - 0.001 : y0, d = p[0] + off * Math.max(0, 1 - p[0] / 1.6);
    return [X(Math.min(d, slant(y))), y, s * p[2] * w];
  };
  m.scope("skirt", () => {
    for (let i = 0; i + 1 < foot.length; i++) {
      const p = foot[i]!, q = foot[i + 1]!;
      for (const s of [1, -1]) {
        const n: Vec3 = [e * (q[2] - p[2]), 0, s * (q[0] - p[0])];
        // the white side's hem over it
        m.facets("under", [[X(p[0]), p[1], s * p[2]], [X(q[0]), q[1], s * q[2]], at(q, 0, s), [X(p[0]), p[1], s * p[2]], at(q, 0, s), at(p, 0, s)], [0, -1, 0]);
        for (let k = 0; k < 3; k++) m.facets("skirtG", [at(p, k, s), at(q, k, s), at(q, k + 1, s), at(p, k, s), at(q, k + 1, s), at(p, k + 1, s)], n);
      }
      const a = at(p, 3, 1), b = at(q, 3, 1), c = at(q, 3, -1), d = at(p, 3, -1);
      m.facets("under", i === 0 ? [a, b, c] : [a, b, c, a, c, d], [0, -1, 0]);
    }
  });
  m.scope("bogie bay", () => {
    const z = 1.33, top = BODY.A + 0.02, x0 = X(slant(BODY.B)), x1 = X(JOIN);
    m.facets("under", [[x1, top, z], [x1, top, -z], [x0, BODY.B, -z], [x1, top, z], [x0, BODY.B, -z], [x0, BODY.B, z]], [-e, 0, 0]);
    for (const s of [1, -1]) {
      const w = BODY.W;
      m.facets("under", [[x0, BODY.B, s * z], [x0, BODY.B, s * w * 0.94], [x1, BODY.A, s * w * 0.97], [x0, BODY.B, s * z], [x1, BODY.A, s * w * 0.97], [x1, top, s * z]], [-e, 0, 0]);
    }
  });
  m.scope("plough", () => {
    const top: Pt[] = [[0.42, 0], [0.45, 0.45], [0.55, 0.85], [0.78, 1.08], [1.3, 1.18], [1.75, 1.2]], low: Pt[] = [[0.47, 0], [0.5, 0.42], [0.6, 0.8], [0.83, 1.02], [1.3, 1.12], [1.6, 1.14]];
    const y0 = BODY.B - 0.004, y1 = 0.31;
    for (let i = 0; i + 1 < top.length; i++) {
      const [a, b, c, d] = [top[i]!, top[i + 1]!, low[i + 1]!, low[i]!];
      for (const s of [1, -1]) m.facets("ploughG", [[X(a[0]), y0, s * a[1]], [X(b[0]), y0, s * b[1]], [X(c[0]), y1, s * c[1]], [X(a[0]), y0, s * a[1]], [X(c[0]), y1, s * c[1]], [X(d[0]), y1, s * d[1]]], [e * (b[1] - a[1]), 0, s * (b[0] - a[0])]);
      const p: Vec3[] = [[X(d[0]), y1, d[1]], [X(c[0]), y1, c[1]], [X(c[0]), y1, -c[1]], [X(d[0]), y1, -d[1]]];
      m.facets("under", i === 0 ? [p[0]!, p[1]!, p[2]!] : [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, -1, 0]);
    }
    const a = top[top.length - 1]!, b = low[low.length - 1]!;
    m.facets("under", [[X(a[0]), y0, a[1]], [X(a[0]), y0, -a[1]], [X(b[0]), y1, -b[1]], [X(a[0]), y0, a[1]], [X(b[0]), y1, -b[1]], [X(b[0]), y1, b[1]]], [-e, 0, 0]);
  });
}

/** The lamps' lights, the display's dots, the wipers, the names and numbers, the handrails, the steps. */
function details(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1)), body = placer(X, bodySkin()), cover = placer(X, coverSkin());
  const disc = (mat: string, c: Pt, r: number, proud: number, n = 12): void => {
    const p = Array.from({ length: n }, (_, i): Vec3 => { const a = ((i + 0.5) / n) * 2 * Math.PI; return body("front", [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], 1, proud); }), tris: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) tris.push(p[0]!, p[i]!, p[i + 1]!);
    m.facets(mat, tris, [e, 0.6, 0]);
  };
  /** Loose triangles seen from ahead, u toward the viewer's right, laid on the skin. */
  const lay = (on: typeof body, mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([u, v]) => on("front", [-e * u, v], 1, proud)), [e, 0.5, 0]);
  /** Loose triangles on side s, u along the reading direction from d0 to d1. */
  const label = (mat: string, tris: readonly Pt[], s: number, d0: number, d1: number, y: number): void => {
    const back = s * e < 0;
    m.facets(mat, tris.map(([u, v]) => body("side", [back ? d0 + u : d1 - u, y + v], s, 0.004)), [0.3 * e, 0, s]);
  };
  m.scope("lamps", () => {
    disc("lampCore", [0.02, 3.47], 0.13, 0.002, 14);
    for (const s of [1, -1]) {
      disc("lampHead", [s * 0.02 + 0.075 * s, 3.47], 0.052, 0.005, 10);
      disc("lampCore", [s * 1.14, 2.07], 0.052, 0.002);
      disc("lampHead", [s * 1.14, 2.07], 0.038, 0.005, 10);
      disc("lampCore", [s * 0.897, 1.78], 0.052, 0.002);
      disc("lampRed", [s * 0.897, 1.78], 0.04, 0.005, 10);
      disc("cabMask", [s * 0.905, 3.497], 0.045, 0.002, 10);
      disc("lampRed", [s * 0.905, 3.497], 0.032, 0.005, 10);
    }
  });
  m.scope("display", () => {
    const dots: Pt[] = [];
    for (const [v, us] of [[2.155, [-0.3, -0.2, -0.16, -0.11, 0.0, 0.13, 0.17, 0.24, 0.28, 0.33]], [2.085, [-0.3, -0.19, -0.15, -0.08, -0.03, 0.12, 0.2, 0.24, 0.33]]] as ReadonlyArray<readonly [number, readonly number[]]>)
      for (const u of us) dots.push([u - 0.011, v - 0.012], [u + 0.011, v - 0.012], [u + 0.011, v + 0.012], [u - 0.011, v - 0.012], [u + 0.011, v + 0.012], [u - 0.011, v + 0.012]);
    lay(body, "amber", dots, 0.003);
  });
  m.scope("camera", () => { disc("seam", [0, 1.925], 0.062, 0.002, 10); disc("cabMask", [0, 1.925], 0.045, 0.005, 10); });
  m.scope("wipers", () => {
    // parked upright along the screen's two sides
    const at = (z: number, y: number, h: number): Vec3 => body("front", [z, y], 1, h);
    for (const s of [1, -1]) {
      m.rod("rubber", at(s * 0.87, 2.33, -0.02), at(s * 0.87, 2.33, 0.06), 0.04, 8);
      m.rod("rubber", at(s * 0.87, 2.33, 0.05), at(s * 0.93, 2.75, 0.05), 0.016, 5);
      m.rod("rubber", at(s * 0.93, 2.75, 0.05), at(s * 0.905, 2.82, 0.03), 0.014, 5);
      m.rod("rubber", at(s * 0.89, 2.5, 0.024), at(s * 0.9, 2.86, 0.024), 0.018, 5);
      m.rod("rubber", at(s * 0.9, 2.86, 0.024), at(s * 0.86, 3.16, 0.024), 0.018, 5);
    }
  });
  m.scope("number", () => {
    // on the shield to the viewer's left of the headlight
    lay(body, "numRed", strokeText(number.slice(0, 3), -0.86, 3.325, 0.115, 0.075, 0.03, false, 0.02), 0.004);
    lay(body, "numYellow", strokeText("M", -0.52, 3.325, 0.115, 0.095, 0.03, false, 0.02), 0.004);
  });
  m.scope("cover marks", () => {
    lay(cover, "white", emblem(0.078).map(([u, v]): Pt => [u, 1.5 + v]), 0.004);
    const k = 0.58 / RENFE_WIDTH;
    lay(cover, "logo", renfeLetters(0.23, 0.8).map(([u, v]): Pt => [(u + 0.18 * v) * k - 0.34, 1.13 + v * k]), 0.004);
  });
  m.scope("coupler lever", () => {
    // the uncoupling lever hangs out of its hole
    m.rod("lever", [X(0.05), 0.9, 0.01], [X(-0.07), 0.73, -0.06], 0.016, 6);
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    // leaning a little forward as it is read
    const k = 0.83 / RENFE_WIDTH;
    label("logo", renfeLetters(0.23, 0.8).map(([u, v]): Pt => [(u + 0.18 * v) * k, v * k]), s, 1.43, 2.29, 1.85);
    m.facets("white", emblem(0.125).map(([u, v]) => body("side", [1.8 - u * s * e, 1.27 + v], s, 0.004)), [0, 0, s]);
    label("lettering", strokeText("CAF", 0, 0, 0.055, 0.05, 0.02, false, 0.012), s, 3.42, 3.61, 1.15);
    // the bar across the crew door's window, the handrail in its recess
    m.facets("cabMask", [[2.77, 2.71], [3.24, 2.71], [3.24, 2.728], [2.77, 2.71], [3.24, 2.728], [2.77, 2.728]].map((p) => body("side", p as unknown as Pt, s, 0.004)), [0, 0, s]);
    m.rod("rail", body("side", [2.4, 1.47], s, 0.02), body("side", [2.4, 2.24], s, 0.02), 0.014, 5);
    for (const y of [1.5, 2.21]) m.rod("rail", body("side", [2.4, y], s, -0.01), body("side", [2.4, y], s, 0.02), 0.012, 4);
    // the steps under the door: a dark box in the skirt's top, a ledge at its foot
    const x = (d0: number, d1: number): [number, number] => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
    block(m, "gap", ...x(2.74, 3.2), 0.9, 1.05, ...side(s, 1.36, 1.462));
    block(m, "steel", ...x(2.72, 3.22), 0.875, 0.9, ...side(s, 1.36, 1.468));
    block(m, "steel", ...x(2.7, 3.12), 0.555, 0.58, ...side(s, 1.3, 1.455));
  });
}

/** The nose from its tip to the join, X the place of d behind the tip; `number` the set's. */
export function drawCiviaNose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => painted(m, X, [...bodySkin(), ...coverSkin()], fields(), "white"));
    hoodRim(m, X);
    cheeks(m, X);
    skirt(m, X);
    details(m, X, number);
  });
}
