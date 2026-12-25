// What the EMD SD70ACe (sd70ace.ts) is drawn with: its measures, the planes its nose, cab and rear end meet in, the
// round heavy figures of its running numbers, its railroads' emblems and EMD's HTSC truck.
// Metres, +X toward the nose, +Z right, wheel contact at y = 0. See docs/models/us-diesels.md.

import { MeshBuilder, ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, extrude, plate, side } from "./dieselParts.ts";
import { polygon, sidePoly } from "./geEs44Parts.ts";
import { flat, prowFacets, prowPoly, type Prow } from "./usSd40Parts.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;

// ---------------------------------------------------------------------------
// Measures: the published figures (74 ft 3 in over the couplers, 47 ft 10 in truck centres, 13 ft 7 in wheelbase, 42 in
// wheels, 10 ft 3 in wide) hold the scale; everything else is read off seven photographs whose cameras were solved
// together on those figures (BNSF 9328 and 9211, UP 8505 and 8755, NS 1193, 1143 and 1069; 1.3 to 4 px, 2 to 6 cm).

export const LENGTH = ft(74, 3);
export const TRUCK_CENTRE = ft(47, 10) / 2;
export const AXLE = ft(6, 9.5);
export const WHEEL_R = ft(0, 21);
/** The walkway's top, the side sill's foot, the walkway's edge. */
export const D = 1.86;
export const SILL_BOTTOM = 1.65;
export const DECK_HALF = 1.57;
/** The step wells begin here; the end platforms' edge. */
export const STEP_X = 10.12;
export const END = 10.9;
/** Half the width of the cab, its nose and the cabinets level with them; of the long hood. */
export const H = 1.555;
export const HOOD_HALF = 1.04;
/** The nose: the ridge of its two front planes, their corners, the seam behind the bevel; the hump's half width and top. */
export const NOSE = { ridge: 10.37, corner: 9.88, seam: 9.68, hump: 0.81, top: 3.8, y0: 3.38, y1: 3.5, side: 3.52, fold: 3.74, foldX: 9.7 };
/** The cab: rear wall, the ridge and corners of its upright front, eaves, flat roof and its half width. */
export const CAB = { x0: 6.38, ridge: 9.17, corner: 8.67, eave: 4.36, top: 4.68, flat: 1.03 };
/** The hood's rear end: the corners it is cut at, the narrow end face. */
export const REAR = { corner: -10.15, face: -10.83, half: 0.28 };

export const noseAt: Prow = (z) => NOSE.ridge - ((NOSE.ridge - NOSE.corner) * Math.abs(z)) / H;
export const cabAt: Prow = (z) => CAB.ridge - ((CAB.ridge - CAB.corner) * Math.abs(z)) / H;
export const rearAt: Prow = (z) => REAR.face + (REAR.corner - REAR.face) * Math.max(0, (Math.abs(z) - REAR.half) / (HOOD_HALF - REAR.half));

export type UV = readonly [number, number];

function cutZ(poly: readonly UV[], at: number, keep: number): UV[] {
  const out: UV[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const kp = (p[0] - at) * keep >= 0, kq = (q[0] - at) * keep >= 0;
    if (kp) out.push(p);
    if (kp !== kq) out.push([at, p[1] + ((q[1] - p[1]) * (at - p[0])) / (q[0] - p[0])]);
  }
  return out;
}

/** A polygon in (z, y) laid on the hood's rear end, folded over its three faces. */
export function rearPoly(m: MeshBuilder, mat: string, pts: readonly UV[], off = 0.004): void {
  const tris = flat(pts), h = REAR.half;
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const t: UV[] = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    for (const f of [-1, 0, 1]) {
      const piece = f === 0 ? cutZ(cutZ(t, -h, 1), h, -1) : cutZ(t, f * h, f);
      if (piece.length < 3) continue;
      const v = piece.map(([z, y]): Vec3 => [rearAt(z) - off, y, z]);
      const out: Vec3[] = [];
      for (let j = 1; j + 1 < v.length; j++) out.push(v[0]!, v[j]!, v[j + 1]!);
      m.facets(mat, out, [-1, 0, f * 0.9]);
    }
  }
}

// ---------------------------------------------------------------------------
// The running numbers and names: heavy round figures and capitals, drawn as mitred strokes; "|" is a bare upright 1

function arc(cu: number, cv: number, ru: number, rv: number, a0: number, a1: number, n: number): UV[] {
  const out: UV[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push([cu + ru * Math.cos(a), cv + rv * Math.sin(a)]);
  }
  return out;
}
const FIGURES: Record<string, ReadonlyArray<readonly UV[]>> = {
  "0": [[...arc(0.5, 0.66, 0.5, 0.34, 0, 180, 7), ...arc(0.5, 0.34, 0.5, 0.34, 180, 360, 7), [1, 0.66]]],
  "1": [[[0.2, 0.78], [0.62, 1], [0.62, 0]]],
  "2": [[...arc(0.5, 0.7, 0.5, 0.3, 165, -20, 7), [0.02, 0], [1, 0]]],
  "3": [[...arc(0.5, 0.76, 0.46, 0.24, 160, -90, 7)], [...arc(0.5, 0.265, 0.5, 0.265, 90, -160, 7)]],
  "4": [[[1, 0.26], [0, 0.26], [0.72, 1], [0.72, 0]]],
  "5": [[[0.95, 1], [0.12, 1], [0.05, 0.5], ...arc(0.48, 0.32, 0.52, 0.32, 125, -155, 8)]],
  "8": [arc(0.5, 0.765, 0.45, 0.235, 0, 360, 11), arc(0.5, 0.27, 0.5, 0.27, 0, 360, 11)],
  "9": [arc(0.5, 0.69, 0.5, 0.31, 0, 360, 12), [...arc(0.5, 0.32, 0.5, 0.32, 200, 360, 6), [1, 0.69]]],
  "|": [[[0.5, 0], [0.5, 1]]],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.9, 0.5]]],
  F: [[[1, 1], [0, 1], [0, 0]], [[0, 0.5], [0.9, 0.5]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  K: [[[0, 0], [0, 1]], [[0.95, 1], [0.1, 0.42]], [[0.4, 0.6], [1, 0]]],
  L: [[[0, 1], [0, 0], [1, 0]]],
  N: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0.05, 0.95], [0.95, 0.05]]],
  O: [[...arc(0.5, 0.66, 0.5, 0.34, 0, 180, 6), ...arc(0.5, 0.34, 0.5, 0.34, 180, 360, 6), [1, 0.66]]],
  R: [[[0, 0], [0, 1], [0.6, 1], [0.96, 0.9], [0.96, 0.6], [0.6, 0.5], [0.05, 0.5]], [[0.6, 0.5], [1, 0]]],
  S: [[[1, 0.8], [0.8, 0.99], [0.25, 0.99], [0.02, 0.85], [0.05, 0.62], [0.95, 0.4], [0.98, 0.15], [0.75, 0.01], [0.2, 0.01], [0, 0.2]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  U: [[[0, 1], [0, 0.2], [0.25, 0], [0.75, 0], [1, 0.2], [1, 1]]],
};

/** `text` as loose triangles centred on u = 0, standing on v = 0: figures h tall and w wide, `gap` apart, strokes `pen` wide; `grow` widens every stroke about its middle (an edge). */
export function figures(text: string, h: number, w: number, gap: number, pen: number, grow = 0): UV[] {
  const out: UV[] = [], wide = (ch: string) => (ch === "1" ? 0.62 * w : ch === "|" ? pen : w);
  let total = -gap;
  for (const ch of text.split("")) total += wide(ch) + gap;
  let u = -total / 2;
  for (const ch of text.split("")) {
    const cw = wide(ch), u0 = u;
    for (const line of FIGURES[ch] ?? []) stroke(out, line.map(([a, b]): UV => [u0 + pen / 2 + a * (cw - pen), pen / 2 + b * (h - pen)]), pen, grow);
    u += cw + gap;
  }
  return out;
}

function stroke(out: UV[], line: readonly UV[], pen: number, grow: number): void {
  const n = line.length, l: UV[] = [], r: UV[] = [];
  const closed = Math.hypot(line[0]![0] - line[n - 1]![0], line[0]![1] - line[n - 1]![1]) < 1e-6;
  const dir = (a: UV, b: UV): UV => { const q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / q, (b[1] - a[1]) / q]; };
  const half = pen / 2 + grow;
  for (let i = 0; i < n; i++) {
    const first = i === 0, last = i === n - 1;
    const d0 = first ? (closed ? dir(line[n - 2]!, line[n - 1]!) : dir(line[0]!, line[1]!)) : dir(line[i - 1]!, line[i]!);
    const d1 = last ? (closed ? dir(line[0]!, line[1]!) : d0) : dir(line[i]!, line[i + 1]!);
    const k = half / Math.max(0.5, 1 + d0[0] * d1[0] + d0[1] * d1[1]);
    const ox = -(d0[1] + d1[1]) * k, oy = (d0[0] + d1[0]) * k;
    const past = closed ? 0 : first ? -half : last ? half : 0;
    const p: UV = [line[i]![0] + d1[0] * past, line[i]![1] + d1[1] * past];
    l.push([p[0] + ox, p[1] + oy]);
    r.push([p[0] - ox, p[1] - oy]);
  }
  for (let i = 0; i + 1 < n; i++) out.push(l[i]!, r[i]!, r[i + 1]!, l[i]!, r[i + 1]!, l[i + 1]!);
}

/** Loose triangles (u, v) on the side wall z = s * zw, u to the reader's right from xc. */
export function wallFacets(m: MeshBuilder, mat: string, s: number, zw: number, xc: number, y0: number, tris: readonly UV[]): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => [xc + s * u, y0 + v, s * zw]), [0, 0, s]);
}

// ---------------------------------------------------------------------------
// Emblems

/** Union Pacific's shield as polygons (u, v), u from its centre, v from its foot, `h` tall: white rim, blue field, the bars (UP 8505, 8755). */
export function shield(draw: (mat: string, pts: UV[], layer: number) => void, h: number): void {
  const k = (pts: readonly UV[]): UV[] => pts.map(([u, v]): UV => [u * h, v * h]);
  const outline = (g: number) => k([[0, g], [0.2, 0.06 + g], [0.36 - g, 0.2 + g * 0.6], [0.41 - g, 0.42], [0.34 - g, 0.72], [0.43 - g, 0.84 - g * 0.4], [0.26, 0.97 - g], [0.12, 0.92 - g], [0, 1 - g], [-0.12, 0.92 - g], [-0.26, 0.97 - g], [-0.43 + g, 0.84 - g * 0.4], [-0.34 + g, 0.72], [-0.41 + g, 0.42], [-0.36 + g, 0.2 + g * 0.6], [-0.2, 0.06 + g]]);
  draw("upWhite", outline(0), 0);
  draw("upBlue", outline(0.035), 1);
  draw("upWhite", k([[0, 0.05], [0.2, 0.1], [0.32, 0.23], [0.365, 0.42], [0.335, 0.54], [-0.335, 0.54], [-0.365, 0.42], [-0.32, 0.23], [-0.2, 0.1]]), 2);
  for (const u of [-0.27, -0.135, 0, 0.135, 0.27]) draw("upRed", k([[u - 0.036, 0.065 + Math.abs(u) * 0.5], [u + 0.036, 0.065 + Math.abs(u) * 0.5], [u + 0.036, 0.54], [u - 0.036, 0.54]]), 3);
}

/** The wings either side of the nose's shield, blue feathers in three tiers on a white edge; heights from `y`, the wing's root. */
export function wings(m: MeshBuilder, y: number): void {
  const w: UV[] = [[1.43, 0.48], [1.38, 0.38], [1.27, 0.33], [1.15, 0.31], [1.11, 0.19], [1.04, 0.13], [0.63, 0.12], [0.55, 0.03], [0.37, -0.02], [0.26, -0.1], [0.12, -0.04], [0.12, 0.38], [0.24, 0.46], [0.44, 0.49]];
  const blue: UV[] = [[1.38, 0.455], [1.34, 0.4], [1.25, 0.355], [1.12, 0.335], [1.08, 0.215], [1.02, 0.158], [0.61, 0.148], [0.53, 0.058], [0.36, 0.01], [0.26, -0.062], [0.12, -0.01], [0.12, 0.36], [0.25, 0.43], [0.44, 0.462]];
  for (const s of [-1, 1]) {
    prowPoly(m, "upWhite", noseAt, 1, w.map(([z, v]): UV => [s * z, y + v]), 0.004);
    prowPoly(m, "upBlue", noseAt, 1, blue.map(([z, v]): UV => [s * z, y + v]), 0.008);
    // the white lines between the feathers
    for (const [v, a, b] of [[0.385, 0.5, 1.3], [0.3, 0.5, 1.08], [0.22, 0.52, 1.07], [0.085, 0.42, 0.55]] as const) prowPoly(m, "upWhite", noseAt, 1, [[s * a, y + v], [s * b, y + v], [s * b, y + v + 0.028], [s * a, y + v + 0.028]], 0.012);
  }
}

/** Norfolk Southern's rearing horse on the nose's white field (NS 1193), in (z, y). */
const HORSE: UV[] = [[-0.15, 2.95], [-0.22, 2.9], [-0.25, 2.86], [-0.19, 2.84], [-0.18, 2.76], [-0.2, 2.71], [-0.26, 2.69], [-0.26, 2.59], [-0.21, 2.58], [-0.22, 2.61], [-0.21, 2.65], [-0.13, 2.64], [-0.07, 2.56], [0.02, 2.5], [0, 2.42], [-0.01, 2.35], [-0.06, 2.26], [-0.01, 2.26], [0.06, 2.34], [0.14, 2.38], [0.21, 2.44], [0.22, 2.51], [0.18, 2.56], [0.14, 2.57], [0.1, 2.63], [0.02, 2.68], [0, 2.79], [-0.03, 2.86], [-0.09, 2.93]];
export function horse(m: MeshBuilder, mat: string): void {
  prowPoly(m, mat, noseAt, 1, HORSE, 0.012);
}

/** Norfolk Southern's emblem on the hood (NS 1143): five speed lines running into a horse's head, left dark against the N; u to the reader's right, v in 0..1. */
const NS_N: UV[] = [[2.85, 0.99], [3.44, 1], [3.61, 0.58], [3.71, 1], [4.02, 1], [3.78, 0.03], [3.48, 0.03], [3.3, 0.46], [3.21, 0.03], [2.64, 0.03], [2.72, 0.31], [2.91, 0.22], [3.05, 0.11], [3.17, 0.23], [3.07, 0.42], [2.93, 0.74], [2.83, 0.97]];
const NS_S: UV[] = [[4.9, 0.61], [4.88, 0.77], [4.78, 0.91], [4.55, 1], [4.27, 1.01], [4.09, 0.91], [4.02, 0.77], [4.03, 0.62], [4.13, 0.51], [4.35, 0.45], [4.43, 0.41], [4.39, 0.36], [3.91, 0.36], [3.86, 0.23], [3.93, 0.1], [4.15, 0], [4.47, 0], [4.72, 0.07], [4.83, 0.27], [4.82, 0.47], [4.72, 0.58], [4.51, 0.61]];
export function nsEmblem(m: MeshBuilder, mat: string, s: number, zw: number, x0: number, y0: number, h: number): void {
  const lay = (pts: readonly UV[]) => sidePoly(m, mat, s, zw, pts.map(([u, v]): UV => [x0 + s * u, y0 + v * h]));
  lay([[0.13, 1], [2.75, 1], [2.55, 0.92], [2.35, 0.85], [0.105, 0.85]]);
  for (const [v0, v1, u] of [[0.64, 0.8, 2.27], [0.425, 0.585, 2.13], [0.215, 0.375, 1.98], [0, 0.165, 1.85]] as const)
    lay([[0.135 * v0, v0], [u - 0.2, v0], [u, v1], [0.135 * v1, v1]]);
  lay(NS_N);
  lay(NS_S);
}

// ---------------------------------------------------------------------------
// The HTSC truck (NS 1069 and 1143, UP 8505): a deep casting high over the axles, its boxes on wide wing brackets, two
// brake cylinders and two stacks of rubber springs on top of it. t runs outward along the truck.

const Z0 = 1.02, Z1 = 1.17;

export function htscTruck(m: MeshBuilder, mat: string, e: number): void {
  const xc = e * TRUCK_CENTRE, X = (t: number) => xc + e * t;
  const span = (a: number, b: number): [number, number] => (e > 0 ? [X(a), X(b)] : [X(b), X(a)]);
  const axles = [-AXLE, 0, AXLE], n = 18, ay = WHEEL_R * Math.cos(Math.PI / n);
  for (const a of axles)
    m.scope("wheelset", () => {
      const x = X(a), axle = ngon(8, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -1.0, axle, 1.0);
      for (const s of [-1, 1]) {
        extrude(m, "rim", "z", ngon(n, WHEEL_R, 0, x, ay), side(s, 0.665, 0.8));
        polygon(m, "wheel", ngon(12, WHEEL_R * 0.8, 0, x, ay).map(([u, v]): Vec3 => [u, v, s * 0.808]), [0, 0, s]);
      }
    });
  m.scope("side frames", () => {
    // the inner arm toward the tank, a high shoulder over the inner axle, the belly between the axles
    const ts = [-3.02, -2.62, -2.42, -1.55, -1.3, -0.3, -0.15, 0.15, 0.3, 1.35, 1.6, 2.35, 2.55];
    const top = [0.95, 0.95, 1.1, 1.1, 0.99, 0.99, 1.02, 1.02, 0.99, 0.99, 1.06, 1.06, 0.98];
    const low = [0.68, 0.67, 0.74, 0.66, 0.6, 0.62, 0.76, 0.76, 0.62, 0.6, 0.66, 0.76, 0.74];
    const up = ts.map((t, i): [number, number] => [X(t), top[i]!]), foot = ts.map((t, i): [number, number] => [X(t), low[i]!]);
    for (const s of [-1, 1]) {
      plate(m, mat, up, foot, ...side(s, Z0, Z1));
      // the raised pads the springs stand on
      for (const t of [-1.08, 1.02]) block(m, mat, ...span(t - 0.22, t + 0.22), 0.66, 0.985, ...side(s, Z1, Z1 + 0.05));
    }
  });
  m.scope("axle boxes", () => {
    for (const a of axles)
      for (const s of [-1, 1]) {
        block(m, mat, ...span(a - 0.2, a + 0.2), 0.36, 0.72, ...side(s, Z0 - 0.02, Z1 + 0.05));
        extrude(m, "spring", "z", ngon(8, 0.12, Math.PI / 8, X(a), ay), side(s, Z1 + 0.05, Z1 + 0.1));
        // the wings of the box and the guide rod to the frame's bracket
        for (const d of [-1, 1]) block(m, mat, ...span(a + (d > 0 ? 0.2 : -0.42), a + (d > 0 ? 0.42 : -0.2)), 0.42, 0.56, ...side(s, Z0, Z1));
        const r = a < 0 ? -1 : 1;
        if (a !== 0) m.rod("spring", [X(a - r * 0.42), 0.5, s * (Z1 + 0.02)], [X(a - r * 0.78), 0.5, s * (Z1 + 0.02)], 0.055, 6);
        if (a !== 0) block(m, mat, ...span(a - r * 0.9 - 0.11, a - r * 0.9 + 0.11), 0.38, 0.72, ...side(s, Z0, Z1 + 0.06));
      }
  });
  m.scope("dampers", () => {
    for (const s of [-1, 1])
      for (const t of [-2.55, 2.38]) {
        m.rod("spring", [X(t), 0.42, s * (Z1 + 0.09)], [X(t), 0.96, s * (Z1 + 0.09)], 0.045, 6);
        block(m, mat, ...span(t - 0.07, t + 0.07), 0.92, 1.0, ...side(s, Z1, Z1 + 0.14));
        block(m, mat, ...span(t - 0.2, t + 0.07), 0.38, 0.45, ...side(s, Z1 - 0.03, Z1 + 0.14));
      }
  });
  m.scope("brake cylinders", () => {
    for (const s of [-1, 1])
      for (const [a, b] of [[-0.36, 0.06], [1.72, 2.14]] as const) {
        const q = ngon(8, 0.135, Math.PI / 8, s * (Z1 - 0.01), 1.12), [x0, x1] = span(a, b);
        m.sweep(mat, "x", q, x0, q, x1);
        const f = ngon(8, 0.16, Math.PI / 8, s * (Z1 - 0.01), 1.12), [f0, f1] = span(a + 0.18, a + 0.24);
        m.sweep(mat, "x", f, f0, f, f1);
        m.rod("spring", [X(a), 1.1, s * (Z1 - 0.01)], [X(a - 0.45), 1.04, s * (Z1 - 0.01)], 0.03, 5);
      }
  });
  m.scope("rubber springs", () => {
    for (const s of [-1, 1])
      for (const t of [-1.08, 1.02]) {
        m.cap("spring", ngon(8, 0.2, Math.PI / 8, X(t), s * 1.0), 1.11, false);
        for (let i = 0; i < 3; i++) m.prism(i === 1 ? "spring" : "rubber", ngon(8, i === 1 ? 0.2 : 0.17, Math.PI / 8, X(t), s * 1.0), 0.99 + i * 0.12, 1.11 + i * 0.12, i > 0);
        block(m, "underframe", ...span(t - 0.16, t + 0.16), 1.35, SILL_BOTTOM, ...side(s, 0.86, 1.14));
      }
  });
  m.scope("frame hangers", () => {
    // the cast brackets reaching down from the underframe outside the outer brake cylinder
    for (const s of [-1, 1]) {
      const q: Array<[number, number]> = [[X(0.66), SILL_BOTTOM - 0.02], [X(1.13), SILL_BOTTOM - 0.02], [X(1.13), 1.42], [X(1.02), 1.2], [X(0.77), 1.2], [X(0.66), 1.42]];
      extrude(m, mat, "z", q, side(s, 1.24, 1.42));
    }
  });
  m.scope("motors", () => {
    // the traction motors, the transoms and the bolster, dark between the frames
    for (const t of [-AXLE + 0.55, 0.55, AXLE - 0.55]) block(m, "underframe", ...span(t - 0.38, t + 0.38), 0.26, 1.0, -0.6, 0.6);
    for (const t of [-2.85, -1.02, 1.02]) block(m, "underframe", ...span(t - 0.14, t + 0.14), 0.68, 0.93, -Z0, Z0);
    block(m, "underframe", ...span(-0.62, 0.62), 1.02, 1.5, -0.82, 0.82);
  });
}
export const layFigures = (m: MeshBuilder, mat: string, at: Prow, text: string, zc: number, y0: number, h: number, w: number, gap: number, pen: number, off: number): void =>
  prowFacets(m, mat, at, 1, figures(text, h, w, gap, pen).map(([u, v]): UV => [zc - u, y0 + v]), off);
