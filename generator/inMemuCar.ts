// The Indian Railways MEMU's cars behind the cab front (inMemu.ts, inMemuFace.ts): the plan of doors and windows of the
// driving motor coach and the trailer, the doorways set back in the side with their rails and ladders, the framed
// louvred door of the high-tension room, the barred windows, the lettering, the roof, the all-coil ICF bogie and the
// cases under the floor. d is metres behind the front's tip on the motor coach, behind the +X end on the trailer.
//
// Measured on the photographs of assets/ir-memu/ (SOURCES.md):
// - motor coach 13029 (Kottayam; one projective fit along the whole side): cab doorway 0.58 - 1.13, louvred door 1.84 - 3.29,
//   doorways 3.49 - 4.22, 7.8 - 8.45, 17.0 - 17.5, windows in fours from 4.59, 13.45 and 17.77 and a pair from 8.85, the
//   recessed service panel 11.4 - 12.3
// - trailer (the second car there, and the maroon one at Barabanki): one window, a doorway 1.75 - 2.47, four wide windows at
//   1.6 m, a double doorway in the middle, the same again mirrored
// - heights: band 1.90 - 2.81 (the maroon scheme: cream from 2.85 up), windows 2.02 - 2.69, rails 1.26 - 2.84, the side
//   upright to 1.2 and cut in at the foot to 0.87, louvres from 1.95 to 3.24, eaves 3.42

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { sideAt, sideDecal, sidePanel, surfacePoint, type SliceBody } from "./sliceBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { doorLeaves, openable } from "./doors.ts";
import { coil } from "./cd163.ts";
import { block, side } from "./vehicleParts.ts";
import { HEM, JOIN, SECTION, type MemuScheme } from "./inMemuFace.ts";
import { hindiWord } from "./inMemuText.ts";

type At = (d: number) => number;
type Span = readonly [number, number];
type Paint = readonly [number, number, string];

/** The body, front to inner end. */
export const BODY = 21.3;
export const END_L = BODY - JOIN;
export const BAND: Span = [1.9, 2.81];
/** The maroon scheme's paint line. */
export const CREAM_FROM = 2.85;
export const WIN: Span = [2.02, 2.69];
export const DOOR_Y: Span = [1.24, 3.3];

const back = ([a, e]: Span): Span => [a - JOIN, e - JOIN];
const row = (n: number, from: number, pitch: number, w: number): Span[] => Array.from({ length: n }, (_, i): Span => [from + i * pitch, from + i * pitch + w]);
const mirrored = (spans: readonly Span[]): Span[] => [...spans, ...spans.map(([a, e]): Span => [BODY - e, BODY - a]).reverse()];
/** One leaf a doorway. */
const single = (spans: readonly Span[]): Array<readonly [number, number, number]> => spans.map(([a, e]): readonly [number, number, number] => [a, e, 1]);

const END_DOORS: Span[] = ([[0.56, 1.16], [3.49, 4.22], [7.83, 8.53], [16.86, 17.57]] as Span[]).map(back);
export const END_LAYOUT: SeriesLayout = {
  doors: single(END_DOORS),
  windows: [...row(4, 4.59, 0.825, 0.63), ...row(2, 8.85, 1.06, 0.63), ...row(4, 13.45, 0.84, 0.63), ...row(4, 17.77, 0.84, 0.63)].map(back),
};
const MID_DOORS: Span[] = mirrored([[1.75, 2.47], [9.86, 10.57]]);
export const MID_LAYOUT: SeriesLayout = { doors: single(MID_DOORS), windows: mirrored([[0.5, 1.1], ...row(4, 3.05, 1.6, 1.0)]) };
/** The framed louvred door and the recessed service panel on the motor coach's body. */
const LOUVRE_DOOR = back([1.84, 3.29]), SERVICE = back([11.4, 12.3]);

/** ICF bogies: 14.63 m apart under the middle of the 21.3 m body, 2.896 m between the axles, 952 mm wheels. */
export const BOGIE = { centres: 14.63, wheelbase: 2.896, wheelR: 0.476, first: (BODY - 14.63) / 2 - JOIN } as const;
/** The pantograph's centre, 4 m from the motor coach's inner end. */
export const PANTO_AT = BODY - 4.0 - JOIN;

/** Each scheme's side paint, bottom up. */
export const PAINTS: Record<MemuScheme, readonly Paint[]> = {
  std: [[0, CREAM_FROM, "lower"], [CREAM_FROM, 9, "cream"]],
  alt: [[0, BAND[0], "cream"], [BAND[0], BAND[1], "lower"], [BAND[1], 9, "cream"]],
};
const shaded = (mat: string): string => (mat === "lower" ? "lowerShade" : "creamShade");
/** The paint between two heights, cut at the scheme's lines. */
const cut = (bands: readonly Paint[], y0: number, y1: number): Paint[] => bands.map(([a, e, mat]): Paint => [Math.max(a, y0), Math.min(e, y1), mat]).filter(([a, e]) => e > a + 1e-6);
const paintAt = (bands: readonly Paint[], y: number): string => bands.find(([, e]) => e > y)![2];

const tri = (a: number, e: number, p: number, q: number): Pt[] => [[a, p], [e, p], [e, q], [a, p], [e, q], [a, q]];
const order = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
/** A point `off` the side at (d, y). */
function on(b: SliceBody, X: At, s: number, d: number, y: number, off: number): Vec3 { const q = sideAt(b, d, y, s); return [X(d) + q.n[0] * off, y + q.n[1] * off, q.z + q.n[2] * off]; }
const quad = (m: MeshBuilder, mat: string, q: readonly Vec3[], n: Vec3): void => m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);

// --- doors ---------------------------------------------------------------------------------------------------------

/** How deep a leaf stands in its doorway, how far the jambs slope in. */
const RECESS = 0.15, SLOPE = 0.045;

/** One doorway: jambs in the side's paint, the leaf set back between them, hinged toward the car's nearer end, swinging in. */
export function memuDoor(scheme: MemuScheme): (m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number) => boolean {
  const bands = PAINTS[scheme];
  return (m, b, X, s, d0, d1) => {
    const [y0, y1] = DOOR_Y, fwd = Math.sign(X(0) - X(1)), L = b.length;
    const pt = (d: number, y: number, off: number): Vec3 => [X(d), y, sideAt(b, d, Math.max(y, SECTION.Y), s).z + s * off];
    const [u0, u1] = [d0 + SLOPE, d1 - SLOPE];
    m.scope("doorway", () => {
      for (const [p, q, mat] of cut(bands, y0, y1)) {
        quad(m, shaded(mat), [pt(d0, p, 0), pt(d0, q, 0), pt(u0, q, -RECESS), pt(u0, p, -RECESS)], [-fwd * 0.6, 0, s]);
        quad(m, shaded(mat), [pt(d1, p, 0), pt(d1, q, 0), pt(u1, q, -RECESS), pt(u1, p, -RECESS)], [fwd * 0.6, 0, s]);
      }
      quad(m, "under", [pt(d0, y1, 0), pt(d1, y1, 0), pt(u1, y1, -RECESS), pt(u0, y1, -RECESS)], [0, -1, 0]);
      quad(m, "treadPlate", [pt(d0, y0, 0), pt(d1, y0, 0), pt(u1, y0, -RECESS), pt(u0, y0, -RECESS)], [0, 1, 0]);
    });
    const [xa, xe] = order(X(u0), X(u1)), hinge = (d0 + d1) / 2 < L / 2 ? u0 : u1;
    const leaf = doorLeaves(xa, xe, s, { kind: "swing", leaves: 1, from: X(hinge) === xa ? "low" : "high" })[0]!;
    openable(m, (mm, o) => mm.moved(leaf.move(o, sideAt(b, u0, 2, s).z - s * RECESS), () => {
      const face = (mat: string, a: number, e: number, p: number, q: number, off: number): void => quad(mm, mat, [pt(a, p, off - RECESS), pt(e, p, off - RECESS), pt(e, q, off - RECESS), pt(a, q, off - RECESS)], [0, 0, s]);
      mm.scope("leaf", () => {
        for (const [p, q, mat] of cut(bands, y0, y1)) face(mat, u0, u1, p, q, 0);
        quad(mm, "creamShade", [pt(u0, y0, -RECESS - 0.03), pt(u1, y0, -RECESS - 0.03), pt(u1, y1, -RECESS - 0.03), pt(u0, y1, -RECESS - 0.03)], [0, 0, -s]);
        // the lock plate at the free edge
        const h = hinge === u0 ? u1 - 0.07 : u0 + 0.07;
        face("rail", h - 0.02, h + 0.02, 1.82, 1.98, 0.01);
      });
      mm.scope("glass", () => {
        const [a, e] = [u0 + 0.09, u1 - 0.09];
        face("rimDark", a, e, 2.02, 2.72, 0.004);
        face("glass", a + 0.03, e - 0.03, 2.05, 2.69, 0.008);
        for (let k = 1; k < 6; k++) face("bars", a + 0.03, e - 0.03, 2.05 + k * 0.107 - 0.008, 2.05 + k * 0.107 + 0.008, 0.014);
      });
    }));
    return true;
  };
}

/** Round every doorway: the cut in the foot under the sill, the step plate, the ladder, the two long bent handrails. */
function entrances(m: MeshBuilder, b: SliceBody, X: At, doors: readonly Span[], middle: boolean): void {
  for (const s of [1, -1]) doors.forEach(([d0, d1], i) => {
    m.scope("well", () => {
      sideDecal(m, b, X, s, "under", tri(d0, d1, SECTION.B + 0.01, DOOR_Y[0]), 0.004);
      const [x0, x1] = order(X(d0 + 0.01), X(d1 - 0.01));
      block(m, "treadPlate", x0, x1, 1.055, 1.085, ...side(s, 1.5, 1.6));
    });
    m.scope("ladder", () => {
      const [x0, x1] = order(X(d0 + 0.03), X(d1 - 0.03)), [z0, z1] = side(s, 1.45, 1.53);
      for (const x of [x0, x1 - 0.035]) block(m, "stepG", x, x + 0.035, 0.26, 1.0, z0, z1);
      for (const y of [0.26, 0.53]) block(m, "treadPlate", x0 + 0.035, x1 - 0.035, y, y + 0.03, ...side(s, 1.4, 1.58));
      block(m, "treadPlate", x0 - 0.006, x1 + 0.006, 0.82, 0.85, ...side(s, 1.36, 1.6));
    });
    m.scope("handrails", () => {
      // the trailer's two middle doorways share the rail between them
      for (const d of middle && i === 1 ? [d0 - 0.035] : middle && i === 2 ? [d1 + 0.035, d0 - 0.08] : [d0 - 0.035, d1 + 0.035]) {
        const g = [on(b, X, s, d, 1.25, -0.01), on(b, X, s, d, 1.33, 0.019), on(b, X, s, d, 2.76, 0.019), on(b, X, s, d, 2.84, -0.01)];
        for (let k = 0; k + 1 < g.length; k++) m.rod("rail", g[k]!, g[k + 1]!, 0.018, 4, k > 0);
      }
    });
  });
}

// --- the sides -----------------------------------------------------------------------------------------------------

/** Pale bars over every window, the cream edge of the raised shutter in its head, the bright sill. */
function windowBars(m: MeshBuilder, b: SliceBody, X: At, windows: readonly Span[]): void {
  const bars: Pt[] = [], heads: Pt[] = [], sills: Pt[] = [], posts: Pt[] = [];
  windows.forEach(([d0, d1]) => {
    const [a, e] = [d0 + 0.045, d1 - 0.045];
    heads.push(...tri(a + 0.03, e - 0.03, WIN[1] - 0.095, WIN[1] - 0.04));
    sills.push(...tri(a + 0.03, e - 0.03, WIN[0] + 0.04, WIN[0] + 0.065));
    for (let k = 1; k <= 4; k++) { const y = WIN[0] + 0.04 + k * 0.109; bars.push(...tri(a, e, y - 0.0075, y + 0.0075)); }
    if (d1 - d0 > 0.9) posts.push(...tri((a + e) / 2 - 0.014, (a + e) / 2 + 0.014, WIN[0] + 0.05, WIN[1] - 0.05));
  });
  for (const s of [1, -1]) {
    sideDecal(m, b, X, s, "creamShade", [...heads, ...sills], 0.0165);
    sideDecal(m, b, X, s, "bars", bars, 0.024);
    if (posts.length) sideDecal(m, b, X, s, "bars", posts, 0.02);
  }
}

/** The high-tension room's door: a raised frame, sloping blades in the side's paint over a dark well, a plain panel below. */
function louvredDoor(m: MeshBuilder, b: SliceBody, X: At, bands: readonly Paint[]): void {
  const [d0, d1] = LOUVRE_DOOR, [a, e] = [d0 + 0.1, d1 - 0.1], [y0, y1] = [1.95, 3.24], n = 12;
  for (const s of [1, -1]) {
    const bar = (p: number, q: number, u: number, v: number): void => { for (const [lo, hi, mat] of cut(bands, u, v)) sidePanel(m, b, X, s, mat, p, q, lo, hi, 0.05, 0.065); };
    m.scope("frame", () => { bar(d0, a, 1.25, 3.33); bar(e, d1, 1.25, 3.33); bar(a, e, y1, 3.33); bar(a, e, 1.25, 1.33); bar(a, e, 1.86, y0); });
    m.scope("seam", () => {
      const t = 0.012;
      sideDecal(m, b, X, s, "gapDark", [...tri(d0 - t, d0, 1.24, 3.34), ...tri(d1, d1 + t, 1.24, 3.34), ...tri(d0, d1, 1.235, 1.25)], 0.004);
      // the shadow the frame throws round the plain panel
      for (const [p, q, u, v] of [[a, e, 1.845, 1.86], [a, a + t, 1.33, 1.845], [e - t, e, 1.33, 1.845]] as const) sideDecal(m, b, X, s, shaded(paintAt(bands, (u + v) / 2)), tri(p, q, u, v), 0.004);
    });
    m.scope("blades", () => {
      sideDecal(m, b, X, s, "gapDark", tri(a, e, y0, y1), 0.004);
      const h = (y1 - y0) / n;
      for (let i = 0; i < n; i++) {
        // a deep blade leaning out to its lower edge, a rounded lip under it in the shade, then the dark gap
        const g = y0 + i * h, lo = g + h * 0.4, lip = g + h * 0.2, hi = g + h, mat = paintAt(bands, (lo + hi) / 2);
        const q = [on(b, X, s, a, lo, 0.043), on(b, X, s, e, lo, 0.043), on(b, X, s, e, hi, 0.007), on(b, X, s, a, hi, 0.007)];
        quad(m, mat, q, [0, 0.3, s]);
        quad(m, shaded(mat), [q[0]!, q[1]!, on(b, X, s, e, lip, 0.02), on(b, X, s, a, lip, 0.02)], [0, -0.3, s]);
      }
    });
  }
}

/** The recessed service panel ahead of the third group of windows: the shadow of its jamb, fine louvres in the band's height, its seams. */
function servicePanel(m: MeshBuilder, b: SliceBody, X: At, bands: readonly Paint[]): void {
  const [d0, d1] = SERVICE;
  for (const s of [1, -1]) {
    for (const [lo, hi, mat] of cut(bands, 1.24, 3.3)) {
      // the sloping jamb either side in the shade, the panel between them
      sideDecal(m, b, X, s, shaded(mat), [...tri(d0, d0 + 0.2, lo, hi), ...tri(d1 - 0.05, d1, lo, hi)], 0.004);
      if (mat === "lower") { const k = 11, p = Math.max(lo, 1.95), h = (Math.min(hi, 2.78) - p) / k; for (let i = 0; i < k; i++) sideDecal(m, b, X, s, "gapDark", tri(d0 + 0.3, d1 - 0.14, p + i * h, p + i * h + h * 0.38), 0.005); }
    }
    sideDecal(m, b, X, s, "gapDark", [...tri(d0 - 0.012, d0, 1.24, 3.3), ...tri(d0 + 0.2, d0 + 0.212, 1.24, 3.3), ...tri(d1, d1 + 0.012, 1.24, 3.3), ...tri(d0, d1, 1.225, 1.24)], 0.0055);
  }
}

/** The railway's initials in Hindi and in English and the number, black on the cream; the compartment's two upright strokes beside the doorways. */
function marks(m: MeshBuilder, b: SliceBody, X: At, scheme: MemuScheme, number: string, at: number, initials: number, doors: readonly Span[]): void {
  const fwd = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) {
    const put = (tris: readonly Pt[], mid: number): void => sideDecal(m, b, X, s, "lettering", tris.map(([u, v]): Pt => [mid - fwd * s * u, v]), 0.005);
    const word = (text: string, mid: number, y: number, h: number, w: number): void => put(strokeText(text, -strokeWidth(text, w, w * 0.3) / 2, y, h, w, w * 0.3, false, h * 0.14), mid);
    // the initials stand to the reader's left of the number
    const k = initials === 0 ? at + fwd * s * 0.62 : initials;
    m.scope("initials", () => {
      put(hindiWord([scheme === "std" ? "u" : "da", "re"], -0.15, 3.1, 0.15, 0.15, 0.022), k);
      word(scheme === "std" ? "NR" : "SR", k, 2.89, 0.155, 0.1);
    });
    m.scope("number", () => word(number, at, 3.0, 0.17, 0.095));
    m.scope("compartment marks", () => {
      const tris: Pt[] = [];
      for (const [a, e] of doors) for (const d of [a - 0.2, a - 0.13, e + 0.11, e + 0.18]) tris.push(...tri(d, d + 0.022, 3.0, 3.15));
      sideDecal(m, b, X, s, "lettering", tris, 0.005);
    });
  }
}

/** The side's foot hanging under the floor between the entrances, going on in the slope of the side's cut: a plate meeting the floor's edge. */
function hem(m: MeshBuilder, X: At, mat: string, L: number, doors: readonly Span[]): void {
  const edges = [0, ...doors.flatMap(([a, e]) => [a, e]), L], t = 0.05;
  for (const s of [1, -1]) for (let i = 0; i < edges.length; i += 2) {
    const [x0, x1] = order(X(edges[i]!), X(edges[i + 1]!));
    if (x1 - x0 < 0.05) continue;
    const p = (x: number, top: boolean, inner: boolean): Vec3 => [x, top ? SECTION.B : HEM.y, s * ((top ? SECTION.wl : HEM.z) - (inner ? t : 0))];
    quad(m, mat, [p(x0, false, false), p(x1, false, false), p(x1, true, false), p(x0, true, false)], [0, -0.4, s]);
    quad(m, "under", [p(x0, false, true), p(x1, false, true), p(x1, true, true), p(x0, true, true)], [0, 0.4, -s]);
    quad(m, mat, [p(x0, false, false), p(x1, false, false), p(x1, false, true), p(x0, false, true)], [0, -1, 0]);
    for (const [x, n] of [[x0, -1], [x1, 1]] as const) quad(m, mat, [p(x, false, false), p(x, true, false), p(x, true, true), p(x, false, true)], [n, 0, 0]);
  }
}

// --- the roof ------------------------------------------------------------------------------------------------------

/** The pressed cover over a doorway: a plate standing off the roof's edge, the shadow of its arched lip. */
function doorCover(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number): void {
  const out = 0.03, ys = [3.44, 3.56, 3.68, 3.78];
  const p = (d: number, y: number, off: number): Vec3 => { const q = surfacePoint(b, d, y, s); return [X(d), y + q.n[1] * off, s * q.p[0] + q.n[2] * off]; };
  const inset = (y: number): number => (y > 3.7 ? 0.16 : y > 3.6 ? 0.05 : 0);
  for (let k = 0; k + 1 < ys.length; k++) {
    const [u, v] = [ys[k]!, ys[k + 1]!], [i, j] = [inset(u), inset(v)];
    quad(m, "roofG", [p(d0 + i, u, out), p(d1 - i, u, out), p(d1 - j, v, out), p(d0 + j, v, out)], [0, 0.7, s]);
    for (const [a, e, dir] of [[d0 + i, d0 + j, -1], [d1 - i, d1 - j, 1]] as const) {
      quad(m, "roofSeam", [p(a, u, out), p(e, v, out), p(e, v, 0), p(a, u, 0)], [-dir * Math.sign(X(1) - X(0)) * -1, 0.2, 0.2 * s]);
      const w = dir * -0.03;
      quad(m, "roofSeam", [p(a, u, out + 0.004), p(a + w, u, out + 0.004), p(e + w, v, out + 0.004), p(e, v, out + 0.004)], [0, 0.7, s]);
    }
  }
  const [i, v] = [inset(ys[3]!), ys[3]!];
  quad(m, "roofSeam", [p(d0, ys[0]!, out + 0.004), p(d1, ys[0]!, out + 0.004), p(d1, ys[0]!, -0.01), p(d0, ys[0]!, -0.01)], [0, -1, 0]);
  quad(m, "roofSeam", [p(d0 + i, v, out), p(d1 - i, v, out), p(d1 - i, v, 0), p(d0 + i, v, 0)], [0, 1, 0]);
  quad(m, "roofSeam", [p(d0 + i, v, out + 0.004), p(d1 - i, v, out + 0.004), p(d1 - i, v - 0.03, out + 0.004), p(d0 + i, v - 0.03, out + 0.004)], [0, 0.7, s]);
}

/** A low ventilator on the roof's arc at d: a plate 0.42 m long with its edges. */
function ventilator(m: MeshBuilder, b: SliceBody, X: At, s: number, d: number): void {
  /** The roof's height at z off the middle. */
  const roofAt = (z: number): number => {
    let lo: number = SECTION.S, hi: number = SECTION.C;
    for (let i = 0; i < 30; i++) { const y = (lo + hi) / 2; if (surfacePoint(b, d, y, s).p[0] > z) lo = y; else hi = y; }
    return lo;
  };
  const [zi, zo] = [0.62, 0.84], [yi, yo] = [roofAt(zi), roofAt(zo)], [x0, x1] = order(X(d), X(d + 0.42));
  const q: Pt[] = [[s * zi, yi - 0.02], [s * zo, yo - 0.02], [s * zo, yo + 0.035], [s * zi, yi + 0.045]];
  m.sweep("roofVent", "x", q, x0, q, x1);
}

/** A post insulator: a brown core with its sheds, each open underside closed. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  const n = 3, h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) m.loft("insulator", ngon(6, 0.09, 0, x, z), y0 + i * h, ngon(6, 0.045, 0, x, z), y0 + (i + 1) * h, true);
  for (let i = 1; i < n; i++) m.cap("insulator", ngon(6, 0.09, 0, x, z), y0 + i * h, false);
}

/** The roof: the gutter, the door covers, the sheet joints, ventilators; on the motor coach the high-tension gear ahead of the pantograph. */
function roof(m: MeshBuilder, b: SliceBody, X: At, doors: readonly Span[], L: number, end: boolean): void {
  const C = SECTION.C;
  for (const s of [1, -1]) {
    m.scope("gutter", () => sidePanel(m, b, X, s, "roofSeam", 0.01, L - 0.01, SECTION.S - 0.045, SECTION.S - 0.012, 0.014, 0.03));
    m.scope("door covers", () => {
      const spans = doors.length > 0 && !end ? [doors[0]!, [doors[1]![0], doors[2]![1]] as Span, doors[3]!] : doors;
      for (const [d0, d1] of spans) doorCover(m, b, X, s, Math.max(0.03, d0 - 0.14), d1 + 0.14);
    });
    m.scope("ventilators", () => {
      for (const d of end ? [2.0, 5.5, 6.6, 9.6] : [3.9, 7.1, 12.3, 15.5, 18.2]) ventilator(m, b, X, s, d);
    });
  }
  if (!end) return;
  m.scope("high-tension gear", () => {
    // the breaker's black case, the bus bar on its row of insulators back to the pantograph, the roof cable into the car
    const at = (d: number): number => X(d - JOIN), box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, ...order(at(d0), at(d1)), y0, y1, z0, z1);
    box("roofG", 10.9, 15.4, C - 0.12, C + 0.03, -0.42, 0.42);
    box("gearDark", 11.0, 12.3, C + 0.03, C + 0.36, -0.3, 0.34);
    box("gearDark", 11.2, 12.1, C + 0.36, C + 0.43, -0.22, 0.26);
    for (const d of [12.65, 13.2, 13.8, 14.4, 15.0]) post(m, at(d), 0.18, C + 0.02, C + 0.36);
    for (const d of [13.5, 14.7]) post(m, at(d), -0.22, C + 0.02, C + 0.36);
    m.rod("busBar", [at(12.3), C + 0.33, 0.18], [at(15.0), C + 0.38, 0.18], 0.018, 5);
    m.rod("busBar", [at(13.5), C + 0.38, -0.22], [at(14.7), C + 0.38, -0.22], 0.018, 5);
    m.rod("busBar", [at(13.5), C + 0.38, -0.22], [at(13.8), C + 0.38, 0.18], 0.016, 5);
    m.rod("busBar", [at(15.0), C + 0.38, 0.18], [at(16.35), C + 0.34, 0.2], 0.018, 5);
  });
}

// --- the bogie -----------------------------------------------------------------------------------------------------

/** One side of the ICF all-coil bogie, drawn at +Z round xc. */
function bogieSide(m: MeshBuilder, xc: number): void {
  const R = BOGIE.wheelR, half = BOGIE.wheelbase / 2;
  const bar = (mat: string, a: number, q: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, xc + Math.min(a, q), xc + Math.max(a, q), y0, y1, z0, z1);
  m.scope("side frame", () => {
    // deep over the axle boxes, its ends turned down
    const o: Pt[] = [[-2.02, 0.72], [-1.9, 0.68], [1.9, 0.68], [2.02, 0.72], [2.02, 0.88], [-2.02, 0.88]].map(([u, y]): Pt => [xc + u!, y!]);
    m.sweep("bogie", "z", o, 0.96, o, 1.14);
    for (const k of [-1, 1]) {
      bar("bogieLight", k * 0.79, k * 0.86, 0.23, 0.72, 1.3, 1.35);
      bar("bogie", k * 0.7, k * 0.95, 0.7, 0.84, 1.14, 1.37);
    }
  });
  for (const k of [-1, 1]) m.scope(k < 0 ? "axle box 1" : "axle box 2", () => {
    const x = xc + k * half, drum = (mat: string, r: number, z0: number, z1: number, n: number): void => { const q = ngon(n, r, Math.PI / n, x, R); m.sweep(mat, "z", q, z0, q, z1); };
    drum("bogieLight", 0.175, 0.86, 1.19, 8);
    drum("axleCap", 0.13, 1.19, 1.25, 8);
    for (const w of [-1, 1]) {
      const wing: Pt[] = [[0.08, 0.22], [0.47, 0.22], [0.47, 0.29], [0.14, 0.46]].map(([u, y]): Pt => [x + w * u!, y!]);
      m.sweep("bogie", "z", wing, 0.98, wing, 1.15);
      coil(m, "spring", x + w * 0.32, 1.075, 0.28, 0.69, 0.14, 2, 6);
    }
    // the brake block and its hanger on the wheel's inner side
    bar("bogieLight", k * (half - R - 0.11), k * (half - R - 0.015), 0.28, 0.64, 0.67, 0.79);
  });
  m.scope("bolster springs", () => {
    bar("plank", -0.72, 0.72, 0.19, 0.25, 1.06, 1.43);
    for (const k of [-1, 1]) coil(m, "spring", xc + k * 0.3, 1.25, 0.25, 0.64, 0.165, 2, 7);
    bar("bogieLight", -0.5, 0.5, 0.64, 0.77, 1.08, 1.42);
    bar("bogie", -0.34, 0.34, 0.77, 0.98, 0.9, 1.36);
    // the upright damper between them
    m.prism("damper", ngon(7, 0.05, 0, xc, 1.45), 0.24, 0.5);
    m.prism("damper", ngon(7, 0.065, 0, xc, 1.45), 0.5, 0.74);
    bar("plank", -0.06, 0.06, 0.2, 0.24, 1.4, 1.5);
  });
}

/** The ICF bogie at xc: wheels on a flat of the tread, box frame, coil springs beside each axle box and under the bolster. */
export function memuBogie(m: MeshBuilder, xc: number): void {
  const R = BOGIE.wheelR, half = BOGIE.wheelbase / 2;
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    const x = xc + k * half, y = R * Math.cos(Math.PI / 20), axle = ngon(7, 0.08, 0, x, y);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9, false);
    for (const s of [1, -1]) {
      const tyre = ngon(20, R, Math.PI / 20, x, y), [a, q] = side(s, 0.665, 0.8);
      m.sweep("wheelRim", "z", tyre, a, tyre, q);
      const web = ngon(12, R * 0.84, 0, x, y).map(([u, h]): Vec3 => [u, h, s * 0.803]);
      m.facets("wheel", web.slice(1, -1).flatMap((v, i) => [web[0]!, v, web[i + 2]!]), [0, 0, s]);
    }
  });
  m.scope("side 1", () => bogieSide(m, xc));
  m.scope("side 2", () => m.turned(xc, () => bogieSide(m, xc)));
  m.scope("cross members", () => {
    block(m, "bogie", xc - 0.24, xc + 0.24, 0.48, 0.98, -0.9, 0.9);
    for (const k of [-1, 1]) {
      // the traction motor slung between the bolster and the axle
      block(m, "under", xc + k * 0.72 - 0.34, xc + k * 0.72 + 0.34, 0.3, 0.84, -0.6, 0.6);
      block(m, "bogie", xc + k * 1.97 - 0.05, xc + k * 1.97 + 0.05, 0.72, 0.87, -0.96, 0.96);
      block(m, "bogie", xc + k * 0.45 - 0.06, xc + k * 0.45 + 0.06, 0.7, 0.87, -0.96, 0.96);
    }
  });
}

// --- under the floor -----------------------------------------------------------------------------------------------

/** The cases between the bogies: panelled doors along their sides, straps up to the floor, the reservoirs between them. */
function underframe(m: MeshBuilder, X: At, t0: number, t1: number, end: boolean): void {
  const B = SECTION.B + 0.005;
  const chest = (mat: string, d0: number, d1: number, y0: number, hw: number, panels: number): void => m.scope("case", () => {
    const [x0, x1] = order(X(d0), X(d1));
    block(m, mat, x0, x1, y0, B, -hw, hw);
    const w = (x1 - x0) / panels;
    for (const s of [1, -1]) {
      for (let i = 0; i < panels; i++) block(m, "caseLight", x0 + i * w + 0.03, x0 + (i + 1) * w - 0.03, y0 + 0.05, 0.83, ...side(s, hw - 0.005, hw + 0.016));
      block(m, "under", x0 - 0.04, x1 + 0.04, 0.85, B + 0.006, ...side(s, hw - 0.005, hw + 0.03));
    }
  });
  const tank = (d0: number, d1: number, z: number): void => m.scope("reservoir", () => {
    const q = ngon(10, 0.19, 0, z, 0.66), [x0, x1] = order(X(d0), X(d1));
    m.sweep("caseGrey", "x", q, x0, q, x1);
    for (const x of [x0 + 0.2, x1 - 0.25]) block(m, "under", x, x + 0.05, 0.8, B, z - 0.19, z + 0.19);
  });
  if (end) {
    // behind the second doorway's ladder a deep case, the transformer and converter amidships, the smoothing gear behind
    chest("caseGrey", t0 + 2.45, t0 + 4.1, 0.34, 1.38, 2);
    chest("caseGrey", t0 + 5.7, t0 + 8.9, 0.3, 1.38, 4);
    chest("caseDark", t0 + 9.5, t0 + 11.3, 0.42, 1.34, 2);
  } else {
    chest("caseGrey", t0 + 2.6, t0 + 4.4, 0.42, 1.34, 2);
    chest("caseDark", t1 - 5.2, t1 - 2.9, 0.38, 1.36, 3);
  }
  tank(t0 + (end ? 4.35 : 4.8), t0 + (end ? 5.45 : 6.2), 1.1);
  tank(t0 + (end ? 4.35 : 4.8), t0 + (end ? 5.45 : 6.2), -1.1);
  // the floor's longitudinals and a brake pipe along them
  for (const z of [-0.5, 0.5]) block(m, "under", ...order(X(t0 + 2.3), X(t1 - 2.3)), 0.78, B + 0.012, z - 0.07, z + 0.07);
  // the headstock beams over the bogies' outer ends
  for (const d of [end ? 0.32 : 0.12, t1 + 2.35]) block(m, "under", ...order(X(d), X(d + 0.22)), 0.8, B, -1.38, 1.38);
}

/** Everything the kit's car does not draw, in the scheme's version. */
export function memuCar(scheme: MemuScheme, number: string): (m: MeshBuilder, b: SliceBody, X: At, car: { end: boolean; length: number; trucks: readonly number[] }) => void {
  const bands = PAINTS[scheme];
  return (m, b, X, car) => {
    const layout = car.end ? END_LAYOUT : MID_LAYOUT, doors = car.end ? END_DOORS : MID_DOORS;
    m.scope("window bars", () => windowBars(m, b, X, layout.windows));
    m.scope("entrances", () => entrances(m, b, X, doors, !car.end));
    m.scope("hem", () => hem(m, X, paintAt(bands, 1), car.length, doors));
    if (car.end) {
      m.scope("louvred door", () => louvredDoor(m, b, X, bands));
      m.scope("service panel", () => servicePanel(m, b, X, bands));
      // 13029 carries its initials beside the number, 377 behind the cab door
      m.scope("marks", () => marks(m, b, X, scheme, number, 5.75 - JOIN, scheme === "std" ? 1.5 - JOIN : 0, doors.slice(1)));
    } else m.scope("marks", () => marks(m, b, X, scheme, number, 4.4, 0, [doors[0]!, [doors[1]![0], doors[2]![1]], doors[3]!]));
    m.scope("roof", () => roof(m, b, X, doors, car.length, car.end));
    m.scope("underframe", () => underframe(m, X, Math.min(...car.trucks), Math.max(...car.trucks), car.end));
  };
}
