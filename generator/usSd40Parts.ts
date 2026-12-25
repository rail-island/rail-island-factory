// What the EMD SD40-2 (usSd40.ts) is drawn with: its measures, the shallow prows of its nose, brow and rear end, the
// heavy grotesque lettering of its railroads, their emblems, and EMD's HT-C truck.
// Metres, +X toward the nose, +Z right, wheel contact at y = 0. See docs/models/us-diesels.md.

import { MeshBuilder, ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, extrude, plate, side } from "./dieselParts.ts";
import { polygon, triangulate } from "./geEs44Parts.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;

// ---------------------------------------------------------------------------
// Measures: the published figures (68 ft 10 in over the couplers, 43 ft 6 in truck centres, 13 ft 7 in wheelbase, 40 in
// wheels, 14 ft 8.7 in over the cab) hold the scale; everything else is read off four photographs whose cameras were
// solved together on those figures (BN 7812, UP 3741, ISRR 3382, CR 6256; to about 3 px, 5 cm on the body).

export const LENGTH = ft(68, 10);
export const TRUCK_CENTRE = ft(43, 6) / 2;
export const AXLE = ft(6, 9.5);
export const WHEEL_R = ft(0, 20);
/** The walkway's top, its outer edge. */
export const D = 1.65;
export const DECK_HALF = 1.56;
/** The hood's half width; the rear end's corners and its ridge. */
export const HOOD_HALF = 1.09;
export const HOOD_REAR = -8.15;
export const REAR_RIDGE = -8.4;
/** The cab: rear wall, front wall, half width, eaves, flat roof and its half width. */
export const CAB = { x0: 4.75, x1: 6.87, half: 1.55, eave: 4.0, top: 4.5, flat: 0.93 };
/** The low nose: its corners, the ridge between its two front planes, half width, top. */
export const NOSE = { corner: 8.64, ridge: 8.9, half: 0.92, top: 3.36 };
/** The brow over the windscreens: from the cab's front wall to its ridge. */
export const BROW = { ridge: 7.25, y0: 3.96 };

/** x of a two-plane front at z: `ridge` on the centre line, `corner` at |z| = half. */
export type Prow = (z: number) => number;
export const noseAt: Prow = (z) => NOSE.ridge - ((NOSE.ridge - NOSE.corner) * Math.abs(z)) / NOSE.half;
export const browAt: Prow = (z) => BROW.ridge - ((BROW.ridge - CAB.x1) * Math.abs(z)) / CAB.flat;
export const rearAt: Prow = (z) => REAR_RIDGE + ((HOOD_REAR - REAR_RIDGE) * Math.abs(z)) / HOOD_HALF;

type UV = readonly [number, number];

/** Loose triangles in (z, y) laid on a prow facing e, split on its ridge. */
export function prowFacets(m: MeshBuilder, mat: string, at: Prow, e: number, tris: readonly UV[], off = 0.004): void {
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    for (const s of [-1, 1]) {
      const cut: UV[] = [];
      for (let k = 0; k < 3; k++) {
        const p = t[k]!, q = t[(k + 1) % 3]!;
        if (p[0] * s >= 0) cut.push([p[0], p[1]]);
        if (p[0] * q[0] < 0) cut.push([0, p[1] + ((q[1] - p[1]) * p[0]) / (p[0] - q[0])]);
      }
      if (cut.length < 3 || cut.every((p) => Math.abs(p[0]) < 1e-9)) continue;
      const v = cut.map(([z, y]): Vec3 => [at(z) + e * off, y, z]);
      const out: Vec3[] = [];
      for (let j = 1; j + 1 < v.length; j++) out.push(v[0]!, v[j]!, v[j + 1]!);
      m.facets(mat, out, [e, 0, s * 0.3]);
    }
  }
}

/** A simple polygon in the plane as loose triangles. */
export const flat = (pts: readonly UV[]): UV[] => triangulate(pts.map(([u, v]): Vec3 => [u, v, 0]), [0, 0, 1]).map((p): UV => [p[0], p[1]]);

/** A polygon in (z, y) on a prow. */
export function prowPoly(m: MeshBuilder, mat: string, at: Prow, e: number, pts: readonly UV[], off = 0.004): void {
  prowFacets(m, mat, at, e, flat(pts), off);
}

/** A polygon in (x, y) on the side wall z = s * zw. */
export function wallPoly(m: MeshBuilder, mat: string, s: number, zw: number, pts: readonly UV[]): void {
  polygon(m, mat, pts.map(([x, y]): Vec3 => [x, y, s * zw]), [0, 0, s]);
}

/** A rectangle with rounded corners, n steps a corner. */
export function rounded(u0: number, u1: number, v0: number, v1: number, r: number, n = 3): UV[] {
  const out: UV[] = [];
  for (const [cu, cv, a] of [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 1], [u0 + r, v0 + r, 2], [u1 - r, v0 + r, 3]] as const)
    for (let i = 0; i <= n; i++) {
      const t = ((a + i / n) * Math.PI) / 2;
      out.push([cu + r * Math.cos(t), cv + r * Math.sin(t)]);
    }
  return out;
}

// ---------------------------------------------------------------------------
// Lettering: heavy strokes to an exact outline, their joints mitred, slanting strokes cut level

/** A stroke along points of a unit box, or a slanting one [top u, top v, foot u, foot v] cut level at both ends. */
interface Glyph { lines?: ReadonlyArray<readonly UV[]>; slants?: ReadonlyArray<readonly [number, number, number, number]> }

function arc(cu: number, cv: number, ru: number, rv: number, a0: number, a1: number, n: number): UV[] {
  const out: UV[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push([cu + ru * Math.cos(a), cv + rv * Math.sin(a)]);
  }
  return out;
}
const BOWL: UV[] = [[0, 1], [0.6, 1], ...arc(0.62, 0.75, 0.38, 0.25, 70, -70, 4), [0.6, 0.5], [0, 0.5]];
const RING: UV[] = [...arc(0.5, 0.64, 0.5, 0.36, 0, 180, 8), ...arc(0.5, 0.36, 0.5, 0.36, 180, 360, 8), [1, 0.64]];
const GLYPHS: Record<string, Glyph> = {
  "0": { lines: [RING] },
  "1": { lines: [[[0.68, 0], [0.68, 1]]], slants: [[0.62, 1, 0.12, 0.72]] },
  "2": { lines: [arc(0.5, 0.7, 0.5, 0.3, 165, -25, 7), [[0, 0], [1, 0]]], slants: [[0.93, 0.56, 0, 0]] },
  "3": { lines: [arc(0.5, 0.77, 0.46, 0.23, 160, -90, 7), arc(0.5, 0.27, 0.5, 0.27, 90, -160, 7)] },
  "4": { lines: [[[0.76, 0], [0.76, 1]], [[0, 0.28], [1, 0.28]]], slants: [[0.72, 1, 0, 0.28]] },
  "6": { lines: [arc(0.5, 0.31, 0.5, 0.31, 0, 360, 12), [...arc(0.5, 0.68, 0.5, 0.32, 25, 180, 6), [0, 0.31]]] },
  "7": { lines: [[[0, 1], [1, 1]]], slants: [[1, 1, 0.3, 0]] },
  "8": { lines: [arc(0.5, 0.77, 0.45, 0.23, 0, 360, 12), arc(0.5, 0.27, 0.5, 0.27, 0, 360, 12)] },
  "9": { lines: [arc(0.5, 0.69, 0.5, 0.31, 0, 360, 12), [...arc(0.5, 0.32, 0.5, 0.32, 205, 360, 6), [1, 0.69]]] },
  A: { lines: [[[0.24, 0.27], [0.76, 0.27]]], slants: [[0.5, 1, 0, 0], [0.5, 1, 1, 0]] },
  B: { lines: [[[0, 0], [0, 1]], BOWL, [[0, 0.5], [0.6, 0.5], ...arc(0.62, 0.25, 0.38, 0.25, 70, -70, 4), [0.6, 0], [0, 0]]] },
  C: { lines: [[...arc(0.5, 0.64, 0.5, 0.36, 15, 180, 7), ...arc(0.5, 0.36, 0.5, 0.36, 180, 345, 7)]] },
  E: { lines: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.9, 0.52]]] },
  F: { lines: [[[1, 1], [0, 1], [0, 0]], [[0, 0.5], [0.88, 0.5]]] },
  G: { lines: [[...arc(0.5, 0.64, 0.5, 0.36, 20, 180, 7), ...arc(0.5, 0.36, 0.5, 0.36, 180, 350, 7), [1, 0.44], [0.55, 0.44]]] },
  H: { lines: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]] },
  I: { lines: [[[0.5, 0], [0.5, 1]]] },
  L: { lines: [[[0, 1], [0, 0], [1, 0]]] },
  N: { lines: [[[0, 0], [0, 1]], [[1, 0], [1, 1]]], slants: [[0, 1, 1, 0]] },
  O: { lines: [RING] },
  P: { lines: [[[0, 0], [0, 1]], BOWL] },
  R: { lines: [[[0, 0], [0, 1]], BOWL], slants: [[0.45, 0.5, 1, 0]] },
  T: { lines: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]] },
  U: { lines: [[[0, 1], [0, 0.36], ...arc(0.5, 0.36, 0.5, 0.36, 180, 360, 8), [1, 1]]] },
};
/** Narrow letters take less than a full width. */
const advance = (ch: string): number => (ch === "I" ? 0.3 : ch === "1" ? 0.78 : ch === " " ? 0.55 : 1);

/** `text` as loose triangles (u, v), centred on u = 0, standing on v = 0: letters h tall and w wide, `gap` apart, strokes `pen` wide. */
export function boldText(text: string, h: number, w: number, gap: number, pen: number): UV[] {
  const out: UV[] = [];
  const chars = text.split("");
  let total = -gap;
  for (const ch of chars) total += advance(ch) * w + gap;
  let u = -total / 2;
  for (const ch of chars) {
    const wide = advance(ch) * w, g = GLYPHS[ch];
    const at = ([a, b]: UV): UV => [u + pen / 2 + a * (wide - pen), pen / 2 + b * (h - pen)];
    if (g) {
      for (const line of g.lines ?? []) stroke(out, line.map(at), pen);
      for (const [ua, va, ub, vb] of g.slants ?? []) {
        // a level cut is wider than the pen; the outer edges stay inside the letter
        const y1 = va * h, y0 = vb * (h - pen), rise = y1 - y0;
        let half = pen / 2, x1 = 0, x0 = 0;
        for (let k = 0; k < 3; k++) {
          x1 = u + half + ua * (wide - 2 * half);
          x0 = u + half + ub * (wide - 2 * half);
          half = (pen / 2) * Math.hypot(1, (x1 - x0) / rise);
        }
        out.push([x0 - half, y0], [x0 + half, y0], [x1 + half, y1], [x0 - half, y0], [x1 + half, y1], [x1 - half, y1]);
      }
    }
    u += wide + gap;
  }
  return out;
}

/** A polyline `pen` wide, its corners mitred. */
function stroke(out: UV[], line: readonly UV[], pen: number): void {
  const n = line.length, l: UV[] = [], r: UV[] = [];
  const closed = Math.hypot(line[0]![0] - line[n - 1]![0], line[0]![1] - line[n - 1]![1]) < 1e-6;
  const dir = (a: UV, b: UV): UV => { const q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / q, (b[1] - a[1]) / q]; };
  for (let i = 0; i < n; i++) {
    const first = i === 0, last = i === n - 1;
    const d0 = first ? (closed ? dir(line[n - 2]!, line[n - 1]!) : dir(line[0]!, line[1]!)) : dir(line[i - 1]!, line[i]!);
    const d1 = last ? (closed ? dir(line[0]!, line[1]!) : d0) : dir(line[i]!, line[i + 1]!);
    const k = pen / 2 / Math.max(0.35, 1 + d0[0] * d1[0] + d0[1] * d1[1]);
    const ox = -(d0[1] + d1[1]) * k, oy = (d0[0] + d1[0]) * k;
    // an open end reaches half a pen past its last point, as the outline is measured to the stroke's edge
    const past = closed ? 0 : first ? -pen / 2 : last ? pen / 2 : 0;
    const p: UV = [line[i]![0] + d1[0] * past, line[i]![1] + d1[1] * past];
    l.push([p[0] + ox, p[1] + oy]);
    r.push([p[0] - ox, p[1] - oy]);
  }
  for (let i = 0; i + 1 < n; i++) out.push(l[i]!, r[i]!, r[i + 1]!, l[i]!, r[i + 1]!, l[i + 1]!);
}

/** Heavy text on the side wall z = s * zw, reading from outside, centred at xc, standing on y0. */
export function wallText(m: MeshBuilder, mat: string, text: string, s: number, zw: number, xc: number, y0: number, h: number, w: number, gap: number, pen: number): void {
  m.facets(mat, boldText(text, h, w, gap, pen).map(([u, v]): Vec3 => [xc + s * u, y0 + v, s * zw]), [0, 0, s]);
}

/** Heavy text on a prow facing e, centred at zc. */
export function prowText(m: MeshBuilder, mat: string, at: Prow, e: number, text: string, zc: number, y0: number, h: number, w: number, gap: number, pen: number, off = 0.004): void {
  prowFacets(m, mat, at, e, boldText(text, h, w, gap, pen).map(([u, v]): UV => [zc - e * u, y0 + v]), off);
}

// ---------------------------------------------------------------------------
// Emblems

/**
 * Burlington Northern's herald (BN 7812, 8134): a B slanting forward whose two white halves leave a green N between
 * them. In a box 1 wide (u to the reader's right) and 0.58 tall.
 */
const BN_UPPER: UV[] = [[0.213, 0.58], [0.86, 0.58], [0.93, 0.563], [0.98, 0.52], [1, 0.462], [0.985, 0.4], [0.945, 0.347], [0.885, 0.315], [0.782, 0.3], [0.842, 0.405], [0.605, 0.405], [0.56, 0.295], [0.52, 0.3], [0.385, 0.405], [0.145, 0.405]];
const BN_LOWER: UV[] = [[0, 0], [0.75, 0], [0.84, 0.017], [0.9, 0.06], [0.925, 0.125], [0.92, 0.185], [0.88, 0.235], [0.82, 0.262], [0.74, 0.262], [0.7, 0.18], [0.5, 0.18], [0.365, 0.298], [0.335, 0.29], [0.285, 0.18], [0.068, 0.18]];
export function bnHerald(m: MeshBuilder, mat: string, s: number, zw: number, xc: number, y0: number, w: number): void {
  for (const part of [BN_UPPER, BN_LOWER]) wallPoly(m, mat, s, zw, part.map(([u, v]): UV => [xc + s * (u - 0.5) * w, y0 + v * w]));
}

/** Conrail's wheel on its two rails (CR 6256, 6469): the rails run from the cab to under the wheel on both sides. `xf` is the rails' front end. */
export function crWheel(m: MeshBuilder, mat: string, s: number, zw: number, xf: number): void {
  const xc = -0.76, yc = 2.86;
  const arch = (R: number, r: number, n: number, foot: number): UV[] => {
    // an arch over half the wheel, its legs straight down to `foot`
    const out: UV[] = [[xc + R, foot]];
    for (let i = 0; i <= n; i++) out.push([xc + R * Math.cos((i / n) * Math.PI), yc + R * Math.sin((i / n) * Math.PI)]);
    out.push([xc - R, foot], [xc - r, foot]);
    for (let i = n; i >= 0; i--) out.push([xc + r * Math.cos((i / n) * Math.PI), yc + r * Math.sin((i / n) * Math.PI)]);
    out.push([xc + r, foot]);
    return out;
  };
  wallPoly(m, mat, s, zw, arch(0.9, 0.64, 16, 2.67));
  wallPoly(m, mat, s, zw, arch(0.49, 0.17, 12, 2.67));
  // the upper rail under both arches' front legs, its rear end slanting down to the lower rail
  wallPoly(m, mat, s, zw, [[xf, 2.42], [xf, 2.6695], [xc + 0.05, 2.6695], [xc - 0.04, 2.5], [xc - 0.04, 2.34], [xc + 0.3, 2.42]]);
  wallPoly(m, mat, s, zw, [[xc + 0.3, 2.4195], [xc + 0.04, 2.3583], [xc - 0.04, 2.24], [xc + 0.12, 2.24]]);
  wallPoly(m, mat, s, zw, [[xf, 1.98], [xf, 2.2395], [xc - 0.04, 2.2395], [xc - 0.04, 1.98]]);
}

/** Union Pacific's shield, `h` tall, u to the reader's right from its centre, v from its foot. */
export function upShield(draw: (mat: string, pts: UV[], layer: number) => void, h: number): void {
  const k = (pts: readonly UV[]): UV[] => pts.map(([u, v]): UV => [u * h, v * h]);
  draw("upWhite", k([[0, 0], [0.2, 0.05], [0.34, 0.17], [0.39, 0.36], [0.36, 0.62], [-0.36, 0.62], [-0.39, 0.36], [-0.34, 0.17], [-0.2, 0.05]]), 0);
  draw("upBlue", k([[-0.36, 0.6], [0.36, 0.6], [0.34, 0.72], [0.44, 0.84], [0.28, 0.97], [0.13, 0.93], [0, 1], [-0.13, 0.93], [-0.28, 0.97], [-0.44, 0.84], [-0.34, 0.72]]), 1);
  for (const u of [-0.28, -0.14, 0, 0.14, 0.28]) {
    const foot = 0.02 + Math.abs(u) * 0.42;
    draw("upRed", k([[u - 0.035, foot], [u + 0.035, foot], [u + 0.035, 0.6], [u - 0.035, 0.6]]), 1);
  }
}

// ---------------------------------------------------------------------------
// The HT-C truck (BN 7812, 8134, UP 3741, NS 6155). t runs outward along the truck.

const Z0 = 1.02, Z1 = 1.17;

export function htcTruck(m: MeshBuilder, mat: string, e: number): void {
  const xc = e * TRUCK_CENTRE, X = (t: number) => xc + e * t;
  const span = (a: number, b: number): [number, number] => (e > 0 ? [X(a), X(b)] : [X(b), X(a)]);
  const axles = [-AXLE, 0, AXLE];
  const n = 18, ay = WHEEL_R * Math.cos(Math.PI / n);
  for (const a of axles)
    m.scope("wheelset", () => {
      const x = X(a), axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -1.0, axle, 1.0);
      for (const s of [-1, 1]) {
        extrude(m, "rim", "z", ngon(n, WHEEL_R, 0, x, ay), side(s, 0.665, 0.8));
        polygon(m, "wheel", ngon(12, WHEEL_R * 0.8, 0, x, ay).map(([u, v]): Vec3 => [u, v, s * 0.808]), [0, 0, s]);
      }
    });
  // the casting: arched over every axle, sagging into a deep belly between them, its inner arm reaching toward the tank
  const top: UV[] = [[-3.0, 0.88], [-2.8, 0.94], [-2.45, 1.08], [-1.8, 1.06], [-1.4, 0.95], [-0.66, 0.95], [-0.28, 1.13], [0.28, 1.13], [0.66, 0.95], [1.4, 0.95], [1.8, 1.06], [2.38, 1.08], [2.5, 1.02]];
  const bottom: UV[] = [[-3.0, 0.72], [-2.72, 0.66], [-2.5, 0.74]];
  for (const a of axles) {
    if (a > -2) bottom.push([a - 0.52, 0.6]);
    bottom.push([a - 0.38, 0.31], [a - 0.21, 0.31], [a - 0.2, 0.8], [a + 0.2, 0.8], [a + 0.21, 0.31], [a + 0.38, 0.31]);
    if (a < 2) bottom.push([a + 0.52, 0.6]);
  }
  bottom.push([2.5, 0.7]);
  const at = (table: readonly UV[], t: number): number => {
    for (let i = 1; i < table.length; i++) {
      const p = table[i - 1]!, q = table[i]!;
      if (t <= q[0] + 1e-9) return p[1] + ((q[1] - p[1]) * (t - p[0])) / (q[0] - p[0]);
    }
    return table[table.length - 1]![1];
  };
  const ts = [...new Set([...top.map((p) => p[0]), ...bottom.map((p) => p[0])])].sort((a, b) => a - b);
  const up = ts.map((t): [number, number] => [X(t), at(top, t)]), low = ts.map((t): [number, number] => [X(t), at(bottom, t)]);
  m.scope("side frames", () => {
    for (const s of [-1, 1]) {
      plate(m, mat, up, low, ...side(s, Z0, Z1));
      for (const t of [-1.31, -1.03, -0.75, 0.75, 1.03, 1.31]) polygon(m, "black", ngon(6, 0.05, 0, X(t), 0.78).map(([x, y]): Vec3 => [x, y, s * (Z1 + 0.004)]), [0, 0, s]);
    }
  });
  m.scope("axle boxes", () => {
    for (const a of axles)
      for (const s of [-1, 1]) {
        block(m, mat, ...span(a - 0.17, a + 0.17), 0.3, 0.72, ...side(s, Z0 - 0.02, Z1 + 0.05));
        extrude(m, "spring", "z", ngon(8, 0.115, 0, X(a), ay), side(s, Z1 + 0.05, Z1 + 0.09));
        // the bar tying the pedestal's jaws under the box
        block(m, mat, ...span(a - 0.4, a + 0.4), 0.27, 0.33, ...side(s, Z0 + 0.02, Z1 + 0.02));
      }
  });
  m.scope("dampers", () => {
    // upright outside the middle axle's arch
    for (const s of [-1, 1]) {
      m.rod("spring", [X(0.2), 0.58, s * (Z1 + 0.1)], [X(0.2), 1.12, s * (Z1 + 0.1)], 0.04, 6);
      block(m, mat, ...span(0.12, 0.28), 1.08, 1.16, ...side(s, Z1, Z1 + 0.15));
      block(m, mat, ...span(0.12, 0.28), 0.52, 0.6, ...side(s, Z1, Z1 + 0.15));
    }
  });
  m.scope("brake cylinders", () => {
    for (const s of [-1, 1]) {
      for (const [a, b, rod] of [[-2.3, -1.78, -1.4], [1.8, 2.32, 1.42]] as const) {
        const q = ngon(8, 0.115, Math.PI / 8, s * (Z1 + 0.05), 1.06), [x0, x1] = span(a, b);
        m.sweep(mat, "x", q, x0, q, x1);
        m.rod("spring", [X(a < 0 ? b : a), 1.06, s * (Z1 + 0.05)], [X(rod), 1.0, s * (Z1 + 0.05)], 0.03, 5);
      }
      // the brake rigging's thin rods low between the axles
      for (const [a, b] of [[-1.7, -0.38], [0.38, 1.7]] as const) m.rod(mat, [X(a), 0.42, s * (Z0 + 0.06)], [X(b), 0.42, s * (Z0 + 0.06)], 0.025, 5);
    }
  });
  m.scope("motors", () => {
    // the traction motors, transoms and bolster, dark in the gap between the casting and the sill
    for (const t of [-AXLE + 0.55, 0.55, AXLE - 0.55]) block(m, "underframe", ...span(t - 0.38, t + 0.38), 0.26, 1.0, -0.6, 0.6);
    for (const t of [-2.68, -1.02, 1.02]) block(m, "underframe", ...span(t - 0.14, t + 0.14), 0.68, 0.93, -Z0, Z0);
    block(m, "underframe", ...span(-0.62, 0.62), 0.92, 1.4, -1.05, 1.05);
  });
}
