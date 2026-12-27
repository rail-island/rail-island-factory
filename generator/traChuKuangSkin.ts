// The skin of Taiwan Railway's Chu-Kuang Express cars (traChuKuang.ts): the one body section they share, the
// paint -- orange, a white line, cream above it between two slanted edges -- and what is laid on a side:
// windows, louvres, lettering and the painted characters. Measured on the photographs in
// assets/tra-chu-kuang/ (SOURCES.md) through a camera fitted to each.
//
// A side is measured in u: metres from the body's end at the reader's left as that side is seen from outside.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Box, Pt, Volume } from "./csdCoachParts.ts";
import { Car } from "./dmuKit.ts";
import { onSide } from "./brIc225Nose.ts";
import { decal, emblem, letters, patch, sectionOf, type Side } from "./traE1000Loco.ts";

/** Published: 20,000 mm over the couplers; each end wall stands 0.32 m inside its coupling plane. */
export const CAR_LENGTH = 20;
export const WALL = 0.32;
export const BODY = CAR_LENGTH - 2 * WALL;

export type Span = readonly [number, number];

/** The body's half width by height; the eaves and the crown of the roof. */
export const HALF: Pt[] = [[0.95, 1.452], [1.2, 1.466], [2.9, 1.466], [3.2, 1.452], [3.4, 1.424], [3.48, 1.395], [3.58, 1.305], [3.69, 1.13], [3.78, 0.88], [3.845, 0.6], [3.882, 0.3], [3.895, 0]];
export const EAVES = 3.4;
/** The white line, and the foot of the cream over a strip of orange. */
export const WHITE: Span = [1.917, 2.027];
export const CREAM = 2.09;

/** One side of a car: `S.X` takes u to the model's x. */
export interface View { S: Side; s: number; car: Car; body: Volume }
export const viewOf = (car: Car, body: Volume, s: number): View => ({ S: { m: car.m, X: (u) => s * (u - BODY / 2), half: HALF }, s, car, body });
/** A side box in the coach builder's own metres. */
export const boxOf = (s: number, u: Span, y: Span): Box => {
  const a = CAR_LENGTH / 2 + s * (u[0] - BODY / 2), b = CAR_LENGTH / 2 + s * (u[1] - BODY / 2);
  return { x0: Math.min(a, b), x1: Math.max(a, b), y0: y[0], y1: y[1] };
};

/** The painted shell: hem to white line, line, strip, cream, roof. `bottom` in the coach builder's x. */
export function shellOf(bottom: Pt[], roof: string): Volume {
  return {
    name: "body", section: sectionOf(HALF), plan: [[WALL, 1.466], [WALL + BODY, 1.466]], bottom,
    bands: [[0.95, WHITE[0], "orange"], [WHITE[0], WHITE[1], "white"], [WHITE[1], CREAM, "orange"], [CREAM, EAVES, "cream"], [EAVES, 3.9, roof]],
  };
}

/** Paint over the side between two edges given at heights: rows of [y, u0, u1], low first. */
export function strip(v: View, mat: string, rows: ReadonlyArray<readonly [number, number, number]>, proud: number): void {
  const { S, s } = v, lo = rows[0]![0], hi = rows[rows.length - 1]![0];
  const at = (y: number, k: 1 | 2): number => {
    for (let i = 1; i < rows.length; i++) { const a = rows[i - 1]!, b = rows[i]!; if (y <= b[0] + 1e-9) return a[k] + ((b[k] - a[k]) * (y - a[0])) / (b[0] - a[0]); }
    return rows[rows.length - 1]![k];
  };
  const ys = [...rows.map((r) => r[0]), ...HALF.map((p) => p[0]).filter((y) => y > lo + 1e-6 && y < hi - 1e-6 && !rows.some((r) => Math.abs(r[0] - y) < 1e-6))].sort((a, b) => a - b);
  for (let i = 1; i < ys.length; i++) {
    const [a, b] = [ys[i - 1]!, ys[i]!];
    const P = (u: number, y: number): Vec3 => onSide(HALF, S.X(u), y, s, proud);
    const [p, q, r, t] = [P(at(a, 1), a), P(at(a, 2), a), P(at(b, 2), b), P(at(b, 1), b)];
    const tris: Vec3[] = [];
    if (at(a, 2) - at(a, 1) > 1e-6) tris.push(p, q, r);
    if (at(b, 2) - at(b, 1) > 1e-6) tris.push(p, r, t);
    if (tris.length) S.m.facets(mat, tris, [0, 0, s]);
  }
}

/** The cream's slanted edge at the reader's left: u by height, foot first (the right end's is its mirror). */
const SLANT: readonly Pt[] = [[CREAM - 0.002, 1.68], [2.105, 1.615], [2.16, 1.545], [EAVES + 0.003, 1.03]];
const slantAt = (y: number): number => { for (let i = 1; i < SLANT.length; i++) { const [a, p] = SLANT[i - 1]!, [b, q] = SLANT[i]!; if (y <= b) return p + ((q - p) * (y - a)) / (b - a); } return SLANT[SLANT.length - 1]![1]; };

/** The slant's u at a height, `by` farther from the end and `lean` as far across as the coach's. */
export const slantOf = (y: number, by: number, lean: number): number => 1.03 + (slantAt(y) - 1.03) * lean + by;

/**
 * The orange end of a side from the end wall to the slant, moved `by` toward the middle, round a doorway `hole`
 * (u0..u1 up to `top`, clear of the slant); `lean` squeezes the slant upright. `right`: at the reader's right
 * end, everything given from that end.
 */
export function orangeEnd(v: View, right: boolean, by: number, lean: number, hole: { u: Span; top: number } | null): void {
  const rows = (ys: readonly number[], a: (y: number) => number, b: (y: number) => number) => strip(v, "orange", ys.map((y): [number, number, number] => {
    const p = a(y), q = Math.max(p, b(y));
    return right ? [y, BODY - q, BODY - p] : [y, p, q];
  }), 0.003);
  const edge = (y: number): number => slantOf(y, by, lean), foot = SLANT.map((p) => p[0]);
  if (!hole) { rows(foot, () => 0.004, edge); return; }
  const [a, b] = hole.u, low = [...foot.filter((y) => y < hole.top - 0.01), hole.top];
  if (a > 0.02) rows([foot[0]!, hole.top], () => 0.004, () => a);
  rows([hole.top, EAVES + 0.003], () => 0.004, edge);
  rows(low, () => b, edge);
}

/** A dark-edged window over a box of the side. */
export function pane(v: View, name: string, u: Span, y: Span, o: { frame?: string; glass?: string; fw?: number; round?: number; thick?: boolean } = {}): void {
  v.S.m.scope(name, () => v.car.c.window(v.body, v.s, boxOf(v.s, u, y), { fw: o.fw ?? 0.04, frame: o.frame ?? "gasket", glass: o.glass ?? "glass", round: o.round ?? 0.12, thin: !o.thick, depth: 0.01 }));
}
/** A window that opens: a silver frame inside the rubber and a bar across at `bar`. */
export function sash(v: View, u: Span, y: Span, bar: number): void {
  pane(v, "sash window", u, y, { fw: 0.05 });
  v.S.m.scope("sash bar", () => { patch(v.S, v.s, "frameSilver", u[0] + 0.045, u[1] - 0.045, bar - 0.018, bar + 0.018, 0.013); patch(v.S, v.s, "sashDark", u[0] + 0.05, u[1] - 0.05, bar - 0.026, bar - 0.018, 0.013); });
}

/** The paint a height of the side wears under the slant's reach. */
const paintAt = (y: number, orange: boolean): string => (y > WHITE[0] && y < WHITE[1] ? "white" : y < CREAM || orange ? "orange" : "cream");
/** Pressed louvres over a box: a dark slot under each blade, the blades in the paint of the side; `slant` gives where orange ends at a height, orange lying to the reader's left of it, or right with `from` -1. */
export function louvre(v: View, u: Span, y: Span, n: number, slant?: { at: (y: number) => number; from: number }): void {
  const { S, s } = v, h = (y[1] - y[0]) / n, P = (d: number, yy: number, o: number): Vec3 => onSide(HALF, S.X(d), yy, s, o);
  for (let k = 0; k < n; k++) {
    const y0 = y[0] + k * h, y1 = y0 + h * 0.36, y2 = y0 + h * 0.96, mid = (y1 + y2) / 2;
    // the slot runs out to the blade's lower edge, closing it from below
    const [e, f, g, i] = [P(u[0], y0, 0.0045), P(u[1], y0, 0.0045), P(u[1], y1, 0.02), P(u[0], y1, 0.02)];
    S.m.facets("louvreDark", [e, f, g, e, g, i], [0, -0.3, s]);
    const blade = (mat: string, a: number, b: number): void => { if (b - a < 0.004) return; const [p, q, r, t] = [P(a, y1, 0.02), P(b, y1, 0.02), P(b, y2, 0.0045), P(a, y2, 0.0045)]; S.m.facets(mat, [p, q, r, p, r, t], [0, 0.3, s]); };
    if (!slant || mid < CREAM) { blade(paintAt(mid, false), u[0], u[1]); continue; }
    const c = Math.min(u[1], Math.max(u[0], slant.at(mid)));
    blade(slant.from > 0 ? "orange" : "cream", u[0], c); blade(slant.from > 0 ? "cream" : "orange", c, u[1]);
  }
}
/** The thin raised edge round a pressed panel or a flush door. */
export function edge(v: View, mat: string, u: Span, y: Span, w = 0.012, proud = 0.0045): void {
  const { S, s } = v;
  patch(S, s, mat, u[0], u[0] + w, y[0], y[1], proud); patch(S, s, mat, u[1] - w, u[1], y[0], y[1], proud);
  patch(S, s, mat, u[0] + w, u[1] - w, y[0], y[0] + w, proud); patch(S, s, mat, u[0] + w, u[1] - w, y[1] - w, y[1], proud);
}

// ---------------------------------------------------------------------------
// painted characters: strokes on a ten by ten field, foot at 0

type Stroke = readonly [number, number, number, number];
/** "car". */
export const CHAR_CAR: readonly Stroke[] = [[1, 9, 9, 9], [2, 7.3, 8, 7.3], [2, 5.6, 8, 5.6], [2, 4, 8, 4], [2, 3.7, 2, 7.6], [8, 3.7, 8, 7.6], [0.4, 2.1, 9.6, 2.1], [5, 0, 5, 10]];
/** "guard", before "car" for a guard's van. */
export const CHAR_GUARD: readonly Stroke[] = [[5, 9, 5, 10], [1, 8.8, 9, 8.8], [1, 7.2, 1, 9], [9, 7.2, 9, 9], [1.4, 5.6, 8.8, 5.6], [6.3, 0.4, 6.3, 7.4], [6.3, 0.5, 4.8, 1], [3, 4.4, 4.2, 2.8]];
/** "luggage", two characters set one over the other. */
export const CHAR_GO: readonly Stroke[] = [[3.6, 10, 0.8, 8], [3.8, 7.5, 0.6, 4.8], [2.5, 0, 2.5, 6.2], [5, 9, 9.4, 9], [4.6, 6, 9.8, 6], [7.6, 0.5, 7.6, 6], [7.6, 0.5, 6.3, 1]];
export const CHAR_LI: readonly Stroke[] = [[1, 8.4, 9, 8.4], [5, 5.2, 5, 10], [5, 8.4, 1, 5.6], [5, 8.4, 9, 5.6], [2.4, 4.8, 7.6, 4.8], [7.6, 4.8, 5, 3.4], [5, 0.2, 5, 3.6], [0.8, 2.5, 9.2, 2.5], [5, 0.3, 3.7, 0.9]];
/** "sales counter", three characters. */
export const CHAR_FAN: readonly Stroke[] = [[0.6, 9.4, 3.8, 9.4], [0.6, 7.3, 3.8, 7.3], [0.6, 5.2, 3.8, 5.2], [0.6, 3.1, 3.8, 3.1], [0.6, 3, 0.6, 9.5], [3.8, 3, 3.8, 9.5], [1.3, 2.6, 0.3, 0.3], [3, 2.6, 4, 0.3], [5, 9.1, 9.7, 9.3], [5.3, 9, 4.7, 0.3], [6, 6.2, 9, 6.2], [9, 6.2, 5.6, 0.3], [6, 5, 9.8, 0.3]];
export const CHAR_MAI: readonly Stroke[] = [[1.5, 9.3, 8.5, 9.3], [5, 8, 5, 10], [2.5, 8.1, 7.5, 8.1], [1.2, 7, 8.8, 7], [1.2, 5.7, 8.8, 5.7], [1.2, 5.6, 1.2, 7.1], [8.8, 5.6, 8.8, 7.1], [2.3, 4.8, 7.7, 4.8], [2.3, 3.3, 7.7, 3.3], [2.3, 1.8, 7.7, 1.8], [2.3, 1.7, 2.3, 4.9], [7.7, 1.7, 7.7, 4.9], [3.2, 1.5, 1, 0], [6.8, 1.5, 9, 0]];
export const CHAR_BU: readonly Stroke[] = [[2.8, 8.8, 2.8, 10], [0.8, 8.6, 5, 8.6], [1.7, 8, 2.1, 6.3], [4, 8, 3.5, 6.3], [0.4, 5.9, 5.4, 5.9], [1.1, 4.4, 4.7, 4.4], [1.1, 0.7, 4.7, 0.7], [1.1, 0.6, 1.1, 4.5], [4.7, 0.6, 4.7, 4.5], [6.6, 0, 6.6, 9.4], [6.6, 9.2, 9, 9.2], [9, 9.2, 7.6, 6.2], [7.6, 6.2, 9.2, 3.8], [9.2, 3.8, 7.3, 2.6]];
/** "seat number", two characters. */
export const CHAR_ZUO: readonly Stroke[] = [[5, 9, 5, 10], [1, 8.8, 9.5, 8.8], [1.4, 8.8, 0.5, 0], [3.5, 7.5, 2.2, 4.5], [3.5, 6.5, 4.6, 4.8], [7, 7.5, 5.8, 4.5], [7, 6.5, 8.4, 4.8], [2.4, 3, 8.6, 3], [1.6, 0.4, 9.6, 0.4], [5.3, 0.4, 5.3, 7.8]];
export const CHAR_HAO: readonly Stroke[] = [[0.8, 9.2, 3.8, 9.2], [0.8, 7.2, 3.8, 7.2], [0.8, 7, 0.8, 9.4], [3.8, 7, 3.8, 9.4], [0.3, 5.6, 4.4, 5.6], [1.2, 3.8, 3.8, 3.8], [3.8, 3.8, 3, 0.3], [7, 8, 7, 10], [7, 9, 9, 9], [5.2, 8, 9.6, 8], [5.2, 8, 4.8, 0.3], [6.2, 6.1, 9.2, 6.1], [6.6, 4.4, 6.2, 0.3], [6.6, 4.4, 8.4, 4.4], [8.4, 0.6, 8.4, 4.4], [8.4, 0.6, 9.8, 0.6]];
/** One character `h` tall about u, its foot at y. */
export function character(v: View, mat: string, strokes: readonly Stroke[], u: number, y: number, h: number, proud = 0.0055, w = 0.06): void {
  const tris: Pt[] = [], k = h / 10;
  for (const [a, b, c, d] of strokes) {
    const l = Math.hypot(c - a, d - b), nx = (-(d - b) / l) * w * 5, ny = ((c - a) / l) * w * 5;
    const q: Pt[] = [[(a + nx - 5) * k, (b + ny) * k], [(a - nx - 5) * k, (b - ny) * k], [(c - nx - 5) * k, (d - ny) * k], [(c + nx - 5) * k, (d + ny) * k]];
    tris.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
  }
  decal(v.S, v.s, mat, tris, u, y, proud);
}

/** The railway's emblem over the car's class and number, as each side carries them. */
export function crest(v: View, at: { u: number; y: number; r: number }, cls: { text: string; u: number }, number: { text: string; u: number }, foot: number): void {
  const { S, s } = v;
  S.m.scope("emblem", () => decal(S, s, "white", emblem(at.r), at.u, at.y, 0.004));
  S.m.scope("number", () => {
    letters(S, s, "white", cls.text, cls.u, foot, 0.07, 0.06, 0.018, 0.012, 0, 0.004);
    letters(S, s, "white", number.text, number.u, foot, 0.115, 0.078, 0.03, 0.02, 0, 0.004);
  });
}
/** The small painted data at one end of a side: the table, the paper holder, the overhaul plate. */
export function dataTable(v: View, u: number, y: number): void {
  const { S, s } = v, m = S.m;
  m.scope("data table", () => {
    for (let k = 0; k < 4; k++) for (const [a, b] of k === 0 ? [[-0.16, -0.05], [-0.03, 0.12]] as const : [[-0.16, -0.05], [0.0, 0.07], [0.1, 0.18]] as const) for (const t of [0, 0.022]) patch(S, s, "whiteWorn", u + a, u + b, y - k * 0.055 + t, y - k * 0.055 + t + 0.01, 0.004);
    patch(S, s, "orangeDeep", u - 0.02, u + 0.13, y - 0.46, y - 0.22, 0.005); patch(S, s, "orange", u, u + 0.11, y - 0.435, y - 0.245, 0.008);
    patch(S, s, "whiteWorn", u - 0.13, u - 0.07, y - 0.33, y - 0.24, 0.004); patch(S, s, "caseDark", u - 0.13, u - 0.08, y - 0.56, y - 0.49, 0.005);
    edge(v, "whiteWorn", [u - 0.03, u + 0.14], [y - 0.7, y - 0.5], 0.007, 0.004);
    for (const k of [0, 1, 2]) patch(S, s, "whiteWorn", u, u + 0.11, y - 0.665 + k * 0.055, y - 0.645 + k * 0.055, 0.004);
  });
}

/** A thin hoop over the roof at x (a joint between two sheets), between the eaves. */
export function hoop(m: MeshBuilder, mat: string, x: number, w: number, lift: number, edge = 0): void {
  const half = HALF.filter((p) => p[0] >= EAVES + 0.01), ring = [...half, ...[...half].reverse().slice(1).map(([y, z]): Pt => [y, -z])];
  for (let i = 1; i < ring.length; i++) {
    const [y0, z0] = ring[i - 1]!, [y1, z1] = ring[i]!, l = Math.hypot(y1 - y0, z1 - z0), ny = (z0 - z1) / l, nz = (y1 - y0) / l;
    const o = (y: number, z: number, dx: number): Vec3 => [x + dx, y + ny * lift, z + nz * lift];
    m.facets(mat, [o(y0, z0, -w), o(y0, z0, w), o(y1, z1, w), o(y0, z0, -w), o(y1, z1, w), o(y1, z1, -w)], [0, ny, nz]);
    // the edge toward `edge`, down into the roof
    if (edge !== 0) { const q = (y: number, z: number): Vec3 => [x + edge * w, y - ny * 0.01, z - nz * 0.01]; m.facets(mat, [o(y0, z0, edge * w), o(y1, z1, edge * w), q(y1, z1), o(y0, z0, edge * w), q(y1, z1), q(y0, z0)], [edge, 0, 0]); }
  }
}
/** Raised ribs along the roof from xa to xb at the heights given, both sides. */
export function ribs(m: MeshBuilder, mat: string, xa: number, xb: number, heights: readonly number[]): void {
  for (const y of heights) for (const s of [-1, 1]) {
    const i = HALF.findIndex((p) => p[0] >= y), [y0, z0] = HALF[i - 1]!, [y1, z1] = HALF[i]!, l = Math.hypot(y1 - y0, z1 - z0), t: Pt = [(y1 - y0) / l, (z1 - z0) / l], n: Pt = [-t[1], t[0]];
    const z = z0 + ((z1 - z0) * (y - y0)) / (y1 - y0);
    const P = (x: number, along: number, up: number): Vec3 => [x, y + t[0] * along + n[0] * up, s * (z + t[1] * along + n[1] * up)];
    const quad = (a: Pt, b: Pt, d: Vec3): void => m.facets(mat, [P(xa, ...a), P(xb, ...a), P(xb, ...b), P(xa, ...a), P(xb, ...b), P(xa, ...b)], d);
    quad([-0.022, -0.003], [-0.012, 0.014], [0, -t[0] + n[0], s * (n[1] - t[1])]);
    quad([-0.012, 0.014], [0.012, 0.014], [0, n[0], s * n[1]]);
    quad([0.012, 0.014], [0.022, -0.003], [0, t[0] + n[0], s * (n[1] + t[1])]);
  }
}
/** Curtains drawn behind a window's glass: spans of u, with a few darker folds. */
export function curtains(v: View, spans: readonly Span[], y: Span): void {
  const { S, s } = v;
  S.m.scope("curtains", () => {
    for (const [a, b] of spans) {
      patch(S, s, "curtain", a, b, y[0], y[1], 0.0105);
      const n = Math.max(2, Math.round((b - a) / 0.14));
      for (let i = 0; i < n; i++) { const u = a + ((b - a) * (i + 0.6)) / n; patch(S, s, "curtainFold", u - 0.014, u + 0.014, y[0], y[1], 0.0125); }
    }
  });
}
