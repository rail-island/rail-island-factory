// The body of the OBB class 5047 (atObb5047.ts): a flat-sided carbody under a gutter, a flat chamfer over
// it and a shallow roof arc, cut off at both ends by the raked plane of the face (atObb5047Nose.ts). Every
// painted surface is one layer: the paint's fields are cut into the surface, never laid over it.
//
// Measured by a bundle adjustment over eight photographs of assets/obb-5047/ (rms 1.2 px, scale from
// 25.42 m over the buffers, 1.75 m between them). d is the distance behind the buffer headstock's plane,
// 0.62 m inside the buffer faces; the car is alike end for end but for one window. Heights over the rail.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block } from "./vehicleParts.ts";
import { openable, plugMove } from "./doors.ts";
import { drawCabin, type CabinDoor, type CabinWindow } from "./interior.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** From headstock to headstock, and the buffers' reach beyond it (25.42 m over the buffers). */
export const TIP = 24.18;
export const BUFFER_GAP = 0.62;
/** Half width; the gutter over the upright side; the chamfer's top edge; the crown. */
export const W = 1.4;
export const EAVES = 3.24;
export const KINK: Pt = [1.22, 3.54];
export const CROWN = 3.76;
/** The roof's half section from the chamfer up, [lat, y]. */
export const ROOF: Pt[] = [[1.22, 3.54], [1.1, 3.584], [0.85, 3.656], [0.6, 3.711], [0.35, 3.746], [0.1, 3.76]];

/** Model x of d behind the headstock of end e (+1 the front). */
export const X = (e: number, d: number): number => e * (TIP / 2 - d);

/**
 * The side's front edge, [y, d]: raked forward from the foot to the knee (the face's foremost line, where
 * its paint changes), then back to the gutter; the chamfer's front edge runs forward again to the kink.
 */
export const EDGE: Pt[] = [[0.84, 0.22], [1.82, -0.08], [EAVES, 0.4], [KINK[1], 0.28]];

/** A single door leaf near each end, straight behind the cab window: d, foot and head; its window. */
export const DOOR = { d: [1.34, 2.36], y: [0.55, 3.14], glass: [1.51, 2.23, 2.03, 2.98] } as const;
/** The cab's side window ahead of it, and the outline of the hinged plate ahead of that. */
export const CAB_WINDOW = [0.7, 1.23, 2.25, 2.98] as const;
const PLATE = [0.4, 0.63, 2.25, 2.98] as const;
/** The saloon windows' sill and head; d of windows 1 - 8 and 10 of each side, and window 9 (narrow and frosted, the lavatory's, on the right). */
export const WINDOW_Y = [1.94, 2.96] as const;
export const WINDOWS: ReadonlyArray<readonly [number, number]> = [
  [3.15, 4.44], [5.1, 6.37], [7.04, 8.32], [9.0, 10.29], [10.97, 12.25], [12.92, 14.21], [14.88, 16.16], [16.83, 18.11], [20.07, 20.95],
];
export const WINDOW_9_LEFT = [18.91, 19.79] as const;
export const WINDOW_9_RIGHT = [18.66, 19.25] as const;
/** The blank panel between windows 2 and 3. */
const BLANK = [6.47, 6.94, 2.28, 2.94] as const;

/** The body's foot by d, front half: up over the plough, down at the door, up in steps to the bogie's arch, down to the skirt. */
const FOOT_HALF: Pt[] = [[0.22, 0.84], [1.22, 0.8], [1.3, 0.54], [2.42, 0.54], [2.58, 0.75], [3.0, 0.8], [3.1, 0.95], [5.15, 0.95], [5.47, 0.57]];
export const FOOT: Pt[] = [...FOOT_HALF, ...FOOT_HALF.map(([d, y]): Pt => [TIP - d, y]).reverse()];

/** A table's value at t (linear between its rows, held at its ends). */
export function at(table: readonly Pt[], t: number): number {
  if (t <= table[0]![0]) return table[0]![1];
  for (let i = 0; i + 1 < table.length; i++) {
    const a = table[i]!, b = table[i + 1]!;
    if (t <= b[0]) return b[0] - a[0] < 1e-9 ? b[1] : a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
  }
  return table[table.length - 1]![1];
}

// ---------------------------------------------------------------------------
// Paint cut into a flat surface

/** A convex outline in a surface's own coordinates and its paint; an empty paint leaves an opening. */
export interface Patch { mat: string; pts: readonly Pt[] }

const area = (p: readonly Pt[]): number => {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]!; a += p[i]![0] * q[1] - q[0] * p[i]![1]; }
  return a / 2;
};

/** The part of a convex outline on one side (k +1 the left, -1 the right) of the line from a to b. */
export function clip(p: readonly Pt[], a: Pt, b: Pt, k: number): Pt[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const h = (q: Pt): number => (k * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]))) / len;
  const out: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const s = p[i]!, t = p[(i + 1) % p.length]!, hs = h(s), ht = h(t);
    if (hs >= -1e-6) out.push(s);
    if ((hs > 1e-6 && ht < -1e-6) || (hs < -1e-6 && ht > 1e-6)) { const f = hs / (hs - ht); out.push([s[0] + (t[0] - s[0]) * f, s[1] + (t[1] - s[1]) * f]); }
  }
  return out.length > 2 && Math.abs(area(out)) > 1e-6 ? out : [];
}

/** Cuts the fields into the pieces, later ones over earlier ones. */
export function painted(base: readonly Patch[], fields: readonly Patch[]): Patch[] {
  let pieces: Patch[] = base.map((p) => p);
  for (const f of fields) {
    const pts: Pt[] = area(f.pts) > 0 ? f.pts.map((p): Pt => p) : f.pts.map((p): Pt => p).reverse();
    const next: Patch[] = [];
    for (const piece of pieces) {
      let inside: Pt[] = piece.pts.map((p): Pt => p);
      const outside: Patch[] = [];
      if (piece.mat !== f.mat) for (let i = 0; i < pts.length && inside.length; i++) {
        const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
        const rest = clip(inside, a, b, -1);
        if (rest.length) outside.push({ mat: piece.mat, pts: rest });
        inside = clip(inside, a, b, 1);
      }
      if (piece.mat === f.mat || !inside.length) next.push(piece);
      else {
        for (const o of outside) next.push(o);
        if (f.mat !== "") next.push({ mat: f.mat, pts: inside });
      }
    }
    pieces = next;
  }
  return pieces;
}

/** Splits every piece along the lines where its surface folds. */
export function folded(pieces: readonly Patch[], lines: ReadonlyArray<readonly [Pt, Pt]>): Patch[] {
  let out: Patch[] = pieces.map((p) => p);
  for (const l of lines) {
    const next: Patch[] = [];
    for (const p of out) for (const k of [1, -1]) { const q = clip(p.pts, l[0], l[1], k); if (q.length) next.push({ mat: p.mat, pts: q }); }
    out = next;
  }
  return out;
}

/** Draws pieces through a map from the surface to the model, facing n. */
export function drawPatches(m: MeshBuilder, pieces: readonly Patch[], map: (p: Pt) => Vec3, n: Vec3): void {
  const mats: string[] = [];
  for (const p of pieces) if (!mats.includes(p.mat)) mats.push(p.mat);
  for (const mat of mats) {
    const tris: Vec3[] = [];
    for (const p of pieces) if (p.mat === mat) for (let i = 1; i + 1 < p.pts.length; i++) tris.push(map(p.pts[0]!), map(p.pts[i]!), map(p.pts[i + 1]!));
    m.facets(mat, tris, n);
  }
}

/** A rounded rectangle's outline, three points a corner. */
export function rounded(u0: number, u1: number, v0: number, v1: number, r: number): Pt[] {
  const out: Pt[] = [], k = r * (1 - Math.SQRT1_2);
  out.push([u1 - r, v0], [u1 - k, v0 + k], [u1, v0 + r], [u1, v1 - r], [u1 - k, v1 - k], [u1 - r, v1], [u0 + r, v1], [u0 + k, v1 - k], [u0, v1 - r], [u0, v0 + r], [u0 + k, v0 + k], [u0 + r, v0]);
  return out;
}

/** The ring between two outlines of the same count, as patches. */
export function ringOf(mat: string, outer: readonly Pt[], inner: readonly Pt[]): Patch[] {
  return outer.map((_, i): Patch => { const j = (i + 1) % outer.length; return { mat, pts: [outer[i]!, outer[j]!, inner[j]!, inner[i]!] }; });
}

export const quad = (mat: string, u0: number, u1: number, v0: number, v1: number): Patch => ({ mat, pts: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] });

/** Bold lettering as triangles. */
export function letters(mat: string, text: string, u: number, v: number, h: number, w: number, gap: number, stroke: number): Patch[] {
  const t = strokeText(text, u, v, h, w, gap, false, stroke), out: Patch[] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push({ mat, pts: [[t[i]![0], t[i]![1]], [t[i + 1]![0], t[i + 1]![1]], [t[i + 2]![0], t[i + 2]![1]]] });
  return out;
}
export const lettersWide = (text: string, w: number, gap: number): number => strokeWidth(text, w, gap);

/** A band along an arc about (u, v), radii ru, rv outside and `t` thick, from angle a0 to a1 (degrees) in n pieces. */
function arcBand(mat: string, u: number, v: number, ru: number, rv: number, t: number, a0: number, a1: number, n: number): Patch[] {
  const p = (a: number, k: number): Pt => { const r = (a * Math.PI) / 180; return [u + (ru - k) * Math.cos(r), v + (rv - k) * Math.sin(r)]; };
  return Array.from({ length: n }, (_, i): Patch => { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n; return { mat, pts: [p(a, 0), p(b, 0), p(b, t), p(a, t)] }; });
}

/** The wordmark: a round O open at its upper right, where its slanted accent runs out, and two broad B; h high from v up. */
export function wordmark(mat: string, u: number, v: number, h: number): Patch[] {
  const t = 0.19, out: Patch[] = arcBand(mat, 0.48, 0.5, 0.48, 0.5, t, 92, 402, 14);
  out.push({ mat, pts: [[0.44, 0.6], [0.62, 0.6], [0.93, 1.06], [0.75, 1.06]] });
  for (const x of [1.06, 1.97]) {
    out.push(quad(mat, x, x + t, 0, 1));
    for (const [c, r] of [[0.76, 0.24], [0.26, 0.26]] as const)
      out.push(quad(mat, x + t, x + 0.55, c + r - t + 0.02, c + r), quad(mat, x + t, x + 0.55, c - r, c - r + t - 0.02), ...arcBand(mat, x + 0.55, c, r, r, t - 0.02, -90, 90, 6));
  }
  return out.map((p): Patch => ({ mat, pts: p.pts.map(([a, b]): Pt => [u + a * h, v + b * h]) }));
}
export const WORDMARK_WIDE = 2.78;

/** The class figure 2, h high from (u, v), 0.72 h wide. */
export function figureTwo(mat: string, u: number, v: number, h: number): Patch[] {
  const t = 0.19, w = 0.36;
  const out: Patch[] = [
    ...arcBand(mat, w, 1 - 0.3, w - 0.02, 0.3, t, 180, -20, 9),
    quad(mat, 0.03, 0.7, 0, t),
    { mat, pts: [[0.03, t], [0.3, t], [0.68, 0.6], [0.5, 0.6]] },
  ];
  return out.map((p): Patch => ({ mat, pts: p.pts.map(([a, b]): Pt => [u + a * h, v + b * h]) }));
}

/** The railway's old emblem, two hooked strokes, w wide and h high about (u, v). */
export function emblem(mat: string, u: number, v: number, w: number, h: number): Patch[] {
  const p = (q: Pt[]): Patch => ({ mat, pts: q.map(([a, b]): Pt => [u + a * w, v + (b - 0.5) * h]) });
  return [
    p([[-0.25, 0.98], [0.5, 1], [0.37, 0.62], [-0.05, 0.62], [-0.34, 0.8]]), p([[-0.34, 0.8], [-0.05, 0.62], [-0.11, 0.43], [-0.38, 0.41]]),
    p([[0.11, 0.52], [0.37, 0.53], [0.34, 0.28], [0.09, 0.34]]), p([[-0.5, 0], [0.12, 0], [0.24, 0.06], [0.34, 0.28], [0.09, 0.34], [-0.36, 0.33]]),
  ];
}

// ---------------------------------------------------------------------------
// The body

/** What a livery paints on the body: fields on the sides and the chamfer over them, [d, y] from the front end, and markings a side at a time. */
export interface BodyPaint {
  body: string;
  roof: string;
  under: string;
  /** The door leaves' paint (their fields are the side's own unless they are one colour). */
  leaf: string;
  leafFields: boolean;
  /** The gutter over the cab window and the door; the vent's box behind it. */
  gutter: string;
  vent: string;
  fields: readonly Patch[];
  /** Marks laid on a side (s +1 the right), [t, y], t along the side as it reads from the viewer's left. */
  marks: (s: number) => Patch[];
}

/** t of d on side s: along the side from the viewer's left. */
export const along = (s: number, d: number): number => (s < 0 ? d : TIP - d);

function sideMap(s: number, off: number): (p: Pt) => Vec3 {
  return ([d, y]) => [X(1, d), y, s * ((y > EAVES ? W - ((y - EAVES) * (W - KINK[0])) / (KINK[1] - EAVES) : W) + off)];
}

/** The side's convex pieces between its front and rear edges, from the foot to the gutter. */
function sideCells(mat: string): Patch[] {
  const out: Patch[] = [], n = FOOT_HALF.length;
  // the end cells carry the raked edges
  const end: Pt[] = [[EDGE[0]![1], 0.84], [1.22, 0.8], [1.22, EAVES], [EDGE[2]![1], EAVES], [EDGE[1]![1], EDGE[1]![0]]];
  out.push({ mat, pts: end }, { mat, pts: end.map(([d, y]): Pt => [TIP - d, y]).reverse() });
  for (let i = 1; i + 1 < FOOT.length - 1; i++) {
    const a = FOOT[i]!, b = FOOT[i + 1]!;
    if (i === n - 1) {
      // the long middle skirt in equal lengths
      const k = 6;
      for (let j = 0; j < k; j++) out.push(quad(mat, a[0] + ((b[0] - a[0]) * j) / k, a[0] + ((b[0] - a[0]) * (j + 1)) / k, a[1], EAVES));
    } else out.push({ mat, pts: [a, b, [b[0], EAVES], [a[0], EAVES]] });
  }
  return out;
}

const DOORS: ReadonlyArray<readonly [number, number, number]> = [[DOOR.d[0], DOOR.d[1], -1], [TIP - DOOR.d[1], TIP - DOOR.d[0], 1]];

function shell(m: MeshBuilder, p: BodyPaint, faceD: (lat: number, y: number) => number): void {
  const holes = DOORS.map(([a, b]) => quad("", a, b, DOOR.y[0], DOOR.y[1]));
  const pieces = painted(sideCells(p.body), [...p.fields, ...holes]);
  const d0 = EDGE[2]![1], d1 = EDGE[3]![1];
  const mid = TIP / 2;
  const chamfer = painted([
    { mat: p.body, pts: [[d0, EAVES], [mid, EAVES], [mid, KINK[1]], [d1, KINK[1]]] },
    { mat: p.body, pts: [[mid, EAVES], [TIP - d0, EAVES], [TIP - d1, KINK[1]], [mid, KINK[1]]] },
  ], p.fields);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    drawPatches(m, pieces, sideMap(s, 0), [0, 0, s]);
    m.scope("chamfer", () => drawPatches(m, chamfer, sideMap(s, 0), [0, 1, s]));
  });
  m.scope("roof", () => {
    const lats: Pt[] = [...ROOF.map(([z, y]): Pt => [-z, y]), ...ROOF.map((q): Pt => q).reverse()];
    const tris: Vec3[] = [];
    for (let i = 0; i + 1 < lats.length; i++) {
      const a = lats[i]!, b = lats[i + 1]!;
      const xa = X(1, faceD(Math.abs(a[0]), a[1])), xb = X(1, faceD(Math.abs(b[0]), b[1]));
      const A: Vec3 = [xa, a[1], a[0]], B: Vec3 = [xb, b[1], b[0]], C: Vec3 = [-xb, b[1], b[0]], D: Vec3 = [-xa, a[1], a[0]];
      tris.push(A, B, C, A, C, D);
    }
    m.facets(p.roof, tris, [0, 1, 0]);
    // the sheets' longitudinal ribs
    m.scope("ribs", () => {
      const x = X(1, 0.5), ribs: Vec3[] = [];
      for (const s of [1, -1]) for (const z of [0.225, 0.475, 0.725, 0.975]) {
        const y = (q: number): number => { for (let i = 0; i + 1 < ROOF.length; i++) { const a = ROOF[i]!, b = ROOF[i + 1]!; if (q <= a[0] && q >= b[0]) return b[1] + ((a[1] - b[1]) * (q - b[0])) / (a[0] - b[0]); } return CROWN; };
        const l = z - 0.02, r = z + 0.02, top = y(z) + 0.016;
        for (const [q, o] of [[l, 1], [r, -1]] as const) {
          const A: Vec3 = [x, y(q), s * q], B: Vec3 = [-x, y(q), s * q], C: Vec3 = [-x, top, s * z], D: Vec3 = [x, top, s * z];
          if (o * s > 0) ribs.push(A, B, C, A, C, D); else ribs.push(A, C, B, A, D, C);
        }
      }
      m.facets(p.roof, ribs, [0, 1, 0]);
    });
  });
  m.scope("underside", () => {
    const tris: Vec3[] = [];
    for (let i = 0; i + 1 < FOOT.length; i++) {
      const a = FOOT[i]!, b = FOOT[i + 1]!, xa = X(1, a[0]), xb = X(1, b[0]);
      tris.push([xa, a[1], -W], [xb, b[1], -W], [xb, b[1], W], [xa, a[1], -W], [xb, b[1], W], [xa, a[1], W]);
    }
    m.facets(p.under, tris, [0, -1, 0]);
  });
}

/** A window laid on a side: the rubber, a bright frame in it (or none), the pane, the hopper's bar. */
function sideWindow(m: MeshBuilder, s: number, d0: number, d1: number, y0: number, y1: number, glass: string, frame: boolean, bar: number, r = 0.1): void {
  const map = (off: number) => sideMap(s, off);
  m.slab("rubber", rounded(d0, d1, y0, y1, r).map(map(0.01)), [0, 0, -s * 0.03]);
  let k = 0.03;
  if (frame) { drawPatches(m, [{ mat: "alu", pts: rounded(d0 + k, d1 - k, y0 + k, y1 - k, r - 0.02) }], map(0.015), [0, 0, s]); k = 0.065; }
  drawPatches(m, [{ mat: glass, pts: rounded(d0 + k, d1 - k, y0 + k, y1 - k, r - 0.035) }], map(0.02), [0, 0, s]);
  if (bar > 0) drawPatches(m, [quad("alu", d0 + k, d1 - k, bar - 0.022, bar + 0.022)], map(0.025), [0, 0, s]);
}

function sideDetails(m: MeshBuilder, p: BodyPaint, s: number): void {
  m.scope("windows", () => {
    WINDOWS.forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => sideWindow(m, s, a, b, WINDOW_Y[0], WINDOW_Y[1], "glass", true, 2.45)));
    m.scope("window 9", () => {
      if (s < 0) sideWindow(m, s, WINDOW_9_LEFT[0], WINDOW_9_LEFT[1], WINDOW_Y[0], WINDOW_Y[1], "glass", true, 2.45);
      else sideWindow(m, s, WINDOW_9_RIGHT[0], WINDOW_9_RIGHT[1], WINDOW_Y[0], WINDOW_Y[1], "frosted", true, 2.68);
    });
  });
  for (const e of [1, -1]) {
    const D = (d: number): number => (e > 0 ? d : TIP - d);
    m.scope("cab window", () => sideWindow(m, s, Math.min(D(CAB_WINDOW[0]), D(CAB_WINDOW[1])), Math.max(D(CAB_WINDOW[0]), D(CAB_WINDOW[1])), CAB_WINDOW[2], CAB_WINDOW[3], "glass", false, 0, 0.12));
    m.scope("side plate", () => {
      const o = rounded(PLATE[0], PLATE[1], PLATE[2], PLATE[3], 0.09), i = rounded(PLATE[0] + 0.014, PLATE[1] - 0.014, PLATE[2] + 0.014, PLATE[3] - 0.014, 0.08);
      drawPatches(m, ringOf("seam", o.map(([d, y]): Pt => [D(d), y]), i.map(([d, y]): Pt => [D(d), y])), sideMap(s, 0.004), [0, 0, s]);
    });
    m.scope("gutter", () => {
      // over the cab window and the door, falling a little to the rear; the vent's box behind it
      const x = (d: number): number => X(e, d);
      const g = (d: number, y: number, z: number): Vec3 => [x(d), y, s * z];
      m.slab(p.gutter, [g(0.42, EAVES - 0.03, W + 0.035), g(3.1, EAVES - 0.07, W + 0.035), g(3.1, EAVES - 0.035, W + 0.035), g(0.42, EAVES + 0.005, W + 0.035)], [0, 0, -s * 0.05]);
      // its shadow line on the side
      m.facets("seam", [g(0.46, EAVES - 0.055, W + 0.004), g(3.1, EAVES - 0.095, W + 0.004), g(3.1, EAVES - 0.07, W + 0.004), g(0.46, EAVES - 0.055, W + 0.004), g(3.1, EAVES - 0.07, W + 0.004), g(0.46, EAVES - 0.03, W + 0.004)], [0, 0, s]);
      const za = s * (W - 0.01), zb = s * (W + 0.045);
      block(m, p.vent, Math.min(x(3.64), x(3.98)), Math.max(x(3.64), x(3.98)), 3.07, 3.2, Math.min(za, zb), Math.max(za, zb));
    });
    m.scope("drip rail", () => {
      const za = s * (W - 0.01), zb = s * (W + 0.03);
      block(m, "seam", Math.min(X(e, 0.66), X(e, 1.27)), Math.max(X(e, 0.66), X(e, 1.27)), 3.03, 3.06, Math.min(za, zb), Math.max(za, zb));
    });
    m.scope("door frame", () => {
      const strip = (a: number, b: number, y0: number, y1: number): Patch => quad("rubber", Math.min(D(a), D(b)), Math.max(D(a), D(b)), y0, y1);
      drawPatches(m, [strip(DOOR.d[0] - 0.045, DOOR.d[0] + 0.016, 0.545, DOOR.y[1] + 0.02), strip(DOOR.d[0] + 0.016, DOOR.d[1] - 0.016, DOOR.y[1] - 0.016, DOOR.y[1] + 0.02), strip(DOOR.d[1] - 0.016, DOOR.d[1] + 0.012, 0.545, DOOR.y[1] + 0.02)], sideMap(s, 0.006), [0, 0, s]);
    });
  }
  m.scope("blank panel", () => {
    const o = rounded(BLANK[0], BLANK[1], BLANK[2], BLANK[3], 0.08), i = rounded(BLANK[0] + 0.016, BLANK[1] - 0.016, BLANK[2] + 0.016, BLANK[3] - 0.016, 0.07);
    drawPatches(m, ringOf("seam", o, i), sideMap(s, 0.004), [0, 0, s]);
    // louvred on the left side
    if (s < 0) drawPatches(m, Array.from({ length: 7 }, (_, k): Patch => quad("seam", BLANK[0] + 0.06, BLANK[1] - 0.06, BLANK[2] + 0.07 + k * 0.075, BLANK[2] + 0.09 + k * 0.075)), sideMap(s, 0.004), [0, 0, s]);
  });
  m.scope("markings", () => drawPatches(m, p.marks(s), (q) => sideMap(s, 0.007)([along(s, q[0]), q[1]]), [0, 0, s]));
}

function doors(m: MeshBuilder, p: BodyPaint, s: number): void {
  DOORS.forEach(([a, b, slide], i) => m.scope(`door ${i + 1}`, () => {
    const g = DOOR.glass, front = i === 0, k = 0.014;
    const g0 = front ? g[0] : TIP - g[1], g1 = front ? g[1] : TIP - g[0];
    const dx = -slide * (b - a);
    openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
      const leaf = quad(p.leaf, a + k, b - k, DOOR.y[0], DOOR.y[1] - k);
      mm.scope("leaf", () => {
        mm.slab(p.leaf, leaf.pts.map(sideMap(s, 0.004)), [0, 0, -s * 0.03]);
        if (p.leafFields) drawPatches(mm, painted([leaf], p.fields).filter((q) => q.mat !== p.leaf), sideMap(s, 0.007), [0, 0, s]);
        // the handle in its recess at the leaf's rear edge
        const h = front ? a + 0.16 : b - 0.16;
        drawPatches(mm, [quad("handlePlate", h - 0.06, h + 0.06, 1.42, 1.72)], sideMap(s, 0.01), [0, 0, s]);
        drawPatches(mm, [quad("rubber", h - 0.018, h + 0.018, 1.47, 1.67)], sideMap(s, 0.014), [0, 0, s]);
      });
      mm.scope("glass", () => {
        drawPatches(mm, [{ mat: "rubber", pts: rounded(g0, g1, g[2], g[3], 0.1) }], sideMap(s, 0.012), [0, 0, s]);
        drawPatches(mm, [{ mat: "glass", pts: rounded(g0 + 0.035, g1 - 0.035, g[2] + 0.035, g[3] - 0.035, 0.08) }], sideMap(s, 0.016), [0, 0, s]);
      });
    }));
  }));
}

/** The passengers' room between the cabs, its floor at the doors' foot and over the bogies' arches. */
function cabin(m: MeshBuilder): void {
  const foot = (x: number): number => at(FOOT, TIP / 2 - x);
  const ds: CabinDoor[] = [], ws: CabinWindow[] = [];
  for (const s of [1, -1]) {
    for (const [a, b] of DOORS) ds.push({ s, x0: X(1, b) + 0.02, x1: X(1, a) - 0.02, y0: DOOR.y[0] + 0.02, y1: DOOR.y[1] - 0.02, skin: () => W });
    for (const w of [...WINDOWS, s < 0 ? WINDOW_9_LEFT : WINDOW_9_RIGHT]) ws.push({ s, x0: X(1, w[1]) + 0.07, x1: X(1, w[0]) - 0.07, y0: WINDOW_Y[0] + 0.07, y1: WINDOW_Y[1] - 0.07 });
  }
  const xs = FOOT.map(([d]) => X(1, d)).sort((a, b) => a - b);
  drawCabin(m, {
    x0: X(1, TIP - 0.75), x1: X(1, 0.75), floor: DOOR.y[0] + 0.015, ceiling: EAVES - 0.02, half: W - 0.047, doors: ds, windows: ws,
    bottom: { at: foot, xs },
    room: (a, b) => ({ base: Math.max(DOOR.y[0] + 0.015, foot(a) + 0.01, foot((a + b) / 2) + 0.01, foot(b) + 0.01), top: EAVES - 0.02 }),
  });
}

/** The body: shell, windows, doors, room; `faceD` is d of the face's plane at (lat, y), where the roof ends. */
export function drawBody(m: MeshBuilder, p: BodyPaint, faceD: (lat: number, y: number) => number): void {
  m.scope("body", () => {
    m.scope("shell", () => shell(m, p, faceD));
    for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
      sideDetails(m, p, s);
      m.scope("doors", () => doors(m, p, s));
    });
    cabin(m);
  });
}
