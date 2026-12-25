// What the EMD GP9 (usGp9.ts) is drawn with: its measures, the hoods' shell with the three faces of its ends, the
// dynamic brake hatch, the lettering of its railroads and EMD's Blomberg B truck.
// Metres, +X toward the short hood, +Z right, wheel contact at y = 0. See docs/models/us-diesels.md.

import { MeshBuilder, ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { block, extrude, plate, side } from "./dieselParts.ts";
import { polygon } from "./geEs44Parts.ts";
import { decalZ } from "./usHoodKit.ts";
import { flat, rounded } from "./usSd40Parts.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;

// ---------------------------------------------------------------------------
// Measures: the published figures (56 ft 2 in over the couplers, 31 ft truck centres, 9 ft wheelbase, 40 in wheels, hood
// 13 ft 11 in and cab 14 ft 6 in over the rail) hold the scale; everything else is read off six photographs whose
// cameras were solved together on those figures (UP 211, PRR 7000, 7006 and twice 7048, Stone Mountain 6661; 2 to
// 6 px, about 3 cm on the body), the Santa Fe paint off ATSF 2879 through the same body (3 px).

export const LENGTH = ft(56, 2);
export const TRUCK_CENTRE = ft(31) / 2;
export const AXLE = ft(4, 6);
export const WHEEL_R = ft(0, 20);
/** The walkway's top, its outer edge; the side sill's plane, foot, and its foot between the trucks. */
export const D = 1.55;
export const DECK_HALF = 1.56;
export const SILL = { z: 1.535, foot: 1.3, drop: 0.94 };
/** The end plates, the step wells behind them, the wells' inner wall. */
export const END = 8.0;
export const WELL = { x: 7.28, z: 1.08 };
/** The hoods, 6 ft wide: half width, top of the crown, the roof edge's and the end corners' radius. */
export const HOOD = { half: 0.914, top: 4.262, r: 0.12, corner: 0.18 };
/**
 * A hood's end is three upright planes: a narrow middle one (half width `mid`) carrying the headlights and a broad one
 * either side swept back 0.553 m to the hood's side, each with its number board. `front` and `rear` are the middle planes.
 */
export const ENDS = { front: 7.253, rear: -7.39, mid: 0.167, sweep: 0.553 };
/** The cab: rear and front wall, half width, eaves and crown. */
export const CAB = { x0: 2.715, x1: 4.741, half: 1.53, eave: 3.86, top: 4.45 };
/** The cabinets under the cab floor and beside the short hood, as wide as the cab: top, front end, rear end right and left. */
export const BOX = { top: 2.267, front: 7.06, rearRight: 2.285, rearLeft: 1.32 };
/** The dynamic brake hatch: the opening's rear and front end, the tips its cheeks fade out at, the opening's foot and brow. */
export const HATCH = { x0: -2.96, x1: -1.065, tip0: -3.776, tip1: -0.236, z0: 0.953, y0: 3.86, z1: 1.075, y1: 4.308, top: 4.5 };

export type UV = readonly [number, number];

export function matAt(bands: readonly Band[], y: number): string {
  for (const b of bands) if (y >= b[0] - 1e-9 && y < b[1] - 1e-9) return b[2];
  return bands[bands.length - 1]![2];
}

// ---------------------------------------------------------------------------
// The hoods

/** One corner of a hood's plan: x, half width, and whether the wall from here to the next one belongs to the end. */
interface PlanPoint { x: number; z: number; end: boolean }

/** The right half of a hood's plan from the cab at `xa` to the end facing e, on the centre line, `inset` inside the wall. */
function plan(xa: number, e: number, inset: number): PlanPoint[] {
  const mid = e > 0 ? ENDS.front : -ENDS.rear, run = HOOD.half - ENDS.mid;
  // the swept plane leans `a` out of the side wall's direction; the corner between them is an arc of radius r
  const a = Math.atan2(run, ENDS.sweep), r = HOOD.corner, back = r * Math.tan(a / 2);
  const out: PlanPoint[] = [{ x: xa, z: HOOD.half - inset, end: false }];
  const cx = mid - ENDS.sweep - back, cz = HOOD.half - r, steps = 4;
  for (let i = 0; i <= steps; i++) {
    const t = (a * i) / steps;
    out.push({ x: e * (cx + (r - inset) * Math.sin(t)), z: cz + (r - inset) * Math.cos(t), end: true });
  }
  // the middle plane's edge, moved in along both planes
  const k = inset * Math.tan((Math.PI / 2 - a) / 2);
  out.push({ x: e * (mid - inset), z: ENDS.mid - k, end: true });
  return out;
}

/** Vertical wall between two plan points, cut at its paint's edges. */
function wall(m: MeshBuilder, bands: readonly Band[], a: PlanPoint, b: PlanPoint, s: number, y0: number, y1: number, n: Vec3): void {
  for (const [lo, hi, mat] of bands) {
    const c = Math.max(lo, y0), d = Math.min(hi, y1);
    if (d - c < 1e-6) continue;
    const p: Vec3[] = [[a.x, c, s * a.z], [b.x, c, s * b.z], [b.x, d, s * b.z], [a.x, d, s * a.z]];
    m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
  }
}

/** A hood from the cab wall at `xa` to its end facing e: painted walls, the rounded roof edge all round, the slightly arched roof. */
export function hoodShell(m: MeshBuilder, xa: number, e: number, bands: readonly Band[], ends: readonly Band[], roof: string): void {
  const base = plan(xa, e, 0), shoulder = HOOD.top - 0.028 - HOOD.r;
  const last = base.length - 1;
  m.scope("walls", () => {
    for (const s of [-1, 1])
      for (let i = 0; i < last; i++) {
        const a = base[i]!, b = base[i + 1]!;
        // the wall's outward normal, square to its run
        const n: Vec3 = [Math.abs(b.z - a.z) * e, 0, s * Math.abs(b.x - a.x)];
        wall(m, a.end ? ends : bands, a, b, s, D, shoulder, n);
      }
    const f = base[last]!;
    wall(m, ends, f, { x: f.x, z: -f.z, end: true }, 1, D, shoulder, [e, 0, 0]);
  });
  m.scope("roof edge", () => {
    const steps = 3;
    for (let j = 0; j < steps; j++) {
      const t0 = ((j / steps) * Math.PI) / 2, t1 = (((j + 1) / steps) * Math.PI) / 2;
      const lo = plan(xa, e, HOOD.r * (1 - Math.cos(t0))), hi = plan(xa, e, HOOD.r * (1 - Math.cos(t1)));
      const y0 = shoulder + HOOD.r * Math.sin(t0), y1 = shoulder + HOOD.r * Math.sin(t1);
      for (const s of [-1, 1])
        for (let i = 0; i < last; i++) {
          const a = lo[i]!, b = lo[i + 1]!, c = hi[i + 1]!, d = hi[i]!;
          const mat = a.end ? matAt(ends, (y0 + y1) / 2) : roof;
          const n: Vec3 = [Math.abs(b.z - a.z) * e, 0.3, s * Math.abs(b.x - a.x)];
          const p: Vec3[] = [[a.x, y0, s * a.z], [b.x, y0, s * b.z], [c.x, y1, s * c.z], [d.x, y1, s * d.z]];
          m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
        }
      const f = lo[last]!, g = hi[last]!;
      const p: Vec3[] = [[f.x, y0, -f.z], [f.x, y0, f.z], [g.x, y1, g.z], [g.x, y1, -g.z]];
      m.facets(matAt(ends, (y0 + y1) / 2), [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [e, 0.3, 0]);
    }
  });
  m.scope("roof", () => {
    const rim = plan(xa, e, HOOD.r), y = HOOD.top - 0.028;
    // k = +-1 lies on the rim, +-0.45 on the crown's edge
    const at = (q: PlanPoint, k: number): Vec3 => [q.x, Math.abs(k) < 0.9 ? HOOD.top : y, k * q.z];
    for (let i = 0; i < last; i++) {
      const a = rim[i]!, b = rim[i + 1]!;
      for (const s of [-1, 1]) {
        const p = [at(a, s), at(b, s), at(b, s * 0.45), at(a, s * 0.45)];
        m.facets(roof, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 1, 0]);
      }
      const q = [at(a, -0.45), at(b, -0.45), at(b, 0.45), at(a, 0.45)];
      m.facets(roof, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 1, 0]);
    }
    // the sliver down from the crown to the middle plane's edge
    const f = rim[last]!;
    const v: Vec3[] = [[f.x, y, -f.z], [f.x, y, f.z], [f.x, HOOD.top, f.z * 0.45], [f.x, HOOD.top, -f.z * 0.45]];
    m.facets(roof, [v[0]!, v[1]!, v[2]!, v[0]!, v[2]!, v[3]!], [e, 0, 0]);
  });
}

const RUN = Math.hypot(HOOD.half - ENDS.mid, ENDS.sweep);
/** The length of an end's swept plane from the middle plane's edge to where its rounded corner begins. */
export const FACET = RUN - HOOD.corner * Math.tan(Math.atan2(HOOD.half - ENDS.mid, ENDS.sweep) / 2);
/** Out of an end's swept plane on side s of the end facing e. */
export const facetNormal = (e: number, s: number): Vec3 => [(e * (HOOD.half - ENDS.mid)) / RUN, 0, (s * ENDS.sweep) / RUN];

/** The point t along an end's swept plane from the middle plane's edge, at height y, `off` out of it. */
export function facetPoint(e: number, s: number, t: number, y: number, off: number): Vec3 {
  const x = e > 0 ? ENDS.front : -ENDS.rear, n = facetNormal(1, 1);
  return [e * (x - (t * ENDS.sweep) / RUN + off * n[0]), y, s * (ENDS.mid + (t * (HOOD.half - ENDS.mid)) / RUN + off * n[2])];
}

/** A polygon (u to the reader's right of `tc`, y) lying `off` proud of an end's swept plane. */
export function facetPoly(m: MeshBuilder, mat: string, e: number, s: number, tc: number, pts: readonly UV[], off: number): void {
  facetFacets(m, mat, e, s, tc, flat(pts), off);
}
export function facetFacets(m: MeshBuilder, mat: string, e: number, s: number, tc: number, tris: readonly UV[], off: number): void {
  m.facets(mat, tris.map(([u, y]): Vec3 => facetPoint(e, s, tc - e * s * u, y, off)), facetNormal(e, s));
}

// ---------------------------------------------------------------------------
// The dynamic brake hatch (PRR 7000, 6661, ATSF 2879): a short raised roof whose brow overhangs the intake on either
// side, the intake's face sloping in down to its foot, both ends closed by flat cheeks that fade into the hood.

export function brakeHatch(m: MeshBuilder, roof: string, bands: readonly Band[], mesh: string): void {
  const h = HATCH;
  // half the section, foot first: at the opening, and where the cheeks end on the hood's own shoulder
  const full: UV[] = [[HOOD.half - 0.002, h.y0 - 0.02], [h.z1 - 0.008, h.y1 - 0.025], [h.z1, h.y1], [0.99, 4.385], [0.8, 4.45], [0.45, 4.49], [0, h.top]];
  const none: UV[] = [[HOOD.half - 0.002, 4.12], [HOOD.half - 0.002, 4.13], [HOOD.half - 0.002, 4.135], [0.885, 4.19], [0.8, 4.232], [0.45, 4.255], [0, 4.255]];
  const section = (k: number): UV[] => full.map((p, i): UV => [none[i]![0] + (p[0] - none[i]![0]) * k, none[i]![1] + (p[1] - none[i]![1]) * k]);
  const skin = (xa: number, ka: number, xb: number, kb: number, from: number) => {
    const a = section(ka), b = section(kb);
    for (const s of [-1, 1])
      for (let i = from; i + 1 < a.length; i++) {
        const p: Vec3[] = [[xa, a[i]![1], s * a[i]![0]], [xb, b[i]![1], s * b[i]![0]], [xb, b[i + 1]![1], s * b[i + 1]![0]], [xa, a[i + 1]![1], s * a[i + 1]![0]]];
        const n: Vec3 = [0, i === 0 ? 0.01 : full[i + 1]![0] < full[i]![0] ? full[i]![0] - full[i + 1]![0] + 0.02 : 0.01, s * (full[i + 1]![1] - full[i]![1] + 0.01)];
        const mat = i < 2 ? matAt(bands, 4.0) : roof;
        m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
      }
  };
  m.scope("roof", () => skin(h.x0, 1, h.x1, 1, 1));
  m.scope("cheeks", () => {
    // full at the opening, running out straight to the tip
    const ks = [1, 0.5, 0];
    const at = [0, 0.5, 1];
    for (const [x, tip] of [[h.x0, h.tip0], [h.x1, h.tip1]] as const)
      for (let i = 0; i + 1 < ks.length; i++) skin(x + (tip - x) * at[i]!, ks[i]!, x + (tip - x) * at[i + 1]!, ks[i + 1]!, 0);
  });
  m.scope("intakes", () => {
    for (const s of [-1, 1]) {
      // the screen a little inside the brow, its uprights, the shelf along its foot
      const zf = (y: number, off: number) => s * (h.z0 - 0.03 + ((h.z1 - h.z0) * (y - h.y0)) / (h.y1 - h.y0) + off);
      const ya = h.y0, yb = h.y1 - 0.025;
      const quad = (x0: number, x1: number, off: number, mat: string) => {
        const p: Vec3[] = [[x0, ya, zf(ya, off)], [x1, ya, zf(ya, off)], [x1, yb, zf(yb, off)], [x0, yb, zf(yb, off)]];
        m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, -0.2, s]);
      };
      quad(h.x0, h.x1, 0, mesh);
      const n = 20;
      for (let i = 1; i < n; i++) {
        const x = h.x0 + ((h.x1 - h.x0) * i) / n;
        quad(x - 0.012, x + 0.012, 0.005, "louvre");
      }
      // the cheeks' edges back to the screen
      for (const [x, d] of [[h.x0, 1], [h.x1, -1]] as const) {
        const j: Vec3[] = [[x, h.y0 - 0.02, s * (HOOD.half - 0.002)], [x, yb, s * (h.z1 - 0.008)], [x, yb, zf(yb, 0)]];
        m.facets(roof, j, [d, 0, 0]);
      }
      // the brow's underside back to the screen
      const u: Vec3[] = [[h.x0, yb, zf(yb, 0)], [h.x1, yb, zf(yb, 0)], [h.x1, yb, s * (h.z1 - 0.008)], [h.x0, yb, s * (h.z1 - 0.008)]];
      m.facets(roof, [u[0]!, u[1]!, u[2]!, u[0]!, u[2]!, u[3]!], [0, -1, 0]);
      block(m, matAt(bands, 3.9), h.x0 - 0.02, h.x1 + 0.02, h.y0 - 0.03, h.y0 + 0.012, ...side(s, HOOD.half - 0.02, h.z0 + 0.03));
    }
  });
}

/** A round roof fan `r` in radius: a rim standing on the roof at y, the screen over it with its dark gaps. */
export function fan(m: MeshBuilder, mat: string, x: number, y: number, h: number, r: number): void {
  m.scope("fan", () => {
    const n = 20;
    m.prism(mat, ngon(n, r, 0, x, 0), y, y + h);
    m.cap("louvre", ngon(n, r * 0.93, 0, x, 0), y + h + 0.004);
    for (const k of [0.78, 0.55, 0.32]) {
      // rings of the fan's guard
      const a = ngon(n, r * k, 0, x, 0), b = ngon(n, r * (k - 0.06), 0, x, 0), p: Vec3[] = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, yy = y + h + 0.008;
        p.push([a[i]![0], yy, a[i]![1]], [a[j]![0], yy, a[j]![1]], [b[j]![0], yy, b[j]![1]], [a[i]![0], yy, a[i]![1]], [b[j]![0], yy, b[j]![1]], [b[i]![0], yy, b[i]![1]]);
      }
      m.facets("grille", p, [0, 1, 0]);
    }
    m.cap("grille", ngon(8, r * 0.16, 0, x, 0), y + h + 0.012);
  });
}

// ---------------------------------------------------------------------------
// Lettering: strokes with mitred joints, with or without the short bars across their ends that the railroads' roman has

interface Glyph { w?: number; lines: ReadonlyArray<readonly UV[]>; feet?: readonly UV[] }

function arc(cu: number, cv: number, ru: number, rv: number, a0: number, a1: number, n: number): UV[] {
  const out: UV[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push([cu + ru * Math.cos(a), cv + rv * Math.sin(a)]);
  }
  return out;
}
const RING: UV[] = [...arc(0.5, 0.6, 0.5, 0.4, 0, 180, 7), ...arc(0.5, 0.4, 0.5, 0.4, 180, 360, 7), [1, 0.6]];
const GLYPHS: Record<string, Glyph> = {
  "0": { lines: [RING] },
  "1": { w: 0.5, lines: [[[0.1, 0.8], [0.6, 1], [0.6, 0]]], feet: [[0.6, 0]] },
  "2": { lines: [[...arc(0.5, 0.7, 0.5, 0.3, 165, -30, 7), [0.02, 0], [1, 0]]] },
  "6": { lines: [arc(0.5, 0.3, 0.5, 0.3, 0, 360, 12), [...arc(0.5, 0.68, 0.5, 0.32, 25, 180, 5), [0, 0.3]]] },
  "7": { lines: [[[0, 0.86], [0, 1], [1, 1], [0.42, 0]]] },
  "8": { lines: [arc(0.5, 0.76, 0.44, 0.24, 0, 360, 12), arc(0.5, 0.27, 0.5, 0.27, 0, 360, 12)] },
  "9": { lines: [arc(0.5, 0.7, 0.5, 0.3, 0, 360, 12), [...arc(0.5, 0.32, 0.5, 0.32, 205, 360, 5), [1, 0.7]]] },
  A: { lines: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.32], [0.8, 0.32]]], feet: [[0, 0], [1, 0]] },
  C: { lines: [[...arc(0.5, 0.6, 0.5, 0.4, 25, 180, 6), ...arc(0.5, 0.4, 0.5, 0.4, 180, 335, 6)]] },
  E: { lines: [[[1, 0.8], [1, 1], [0.12, 1], [0.12, 0], [1, 0], [1, 0.2]], [[0.12, 0.52], [0.7, 0.52]]] },
  F: { lines: [[[0.95, 1], [0, 1], [0, 0]], [[0, 0.52], [0.8, 0.52]]] },
  I: { w: 0.25, lines: [[[0.5, 0], [0.5, 1]]], feet: [[0.5, 0], [0.5, 1]] },
  L: { lines: [[[0.15, 1], [0.15, 0], [1, 0], [1, 0.25]]], feet: [[0.15, 1]] },
  N: { lines: [[[0, 0], [0, 1], [1, 0], [1, 1]]], feet: [[0, 0], [1, 1]] },
  O: { lines: [RING] },
  P: { lines: [[[0.05, 0], [0.05, 1], [0.6, 1], ...arc(0.62, 0.74, 0.38, 0.26, 80, -80, 5), [0.6, 0.48], [0.05, 0.48]]], feet: [[0.05, 0]] },
  S: { lines: [[...arc(0.5, 0.75, 0.48, 0.25, 25, 240, 7), ...arc(0.5, 0.26, 0.5, 0.26, 62, -155, 7)]] },
  U: { lines: [[[0, 1], [0, 0.4], ...arc(0.5, 0.4, 0.5, 0.4, 180, 360, 8), [1, 1]]] },
  V: { lines: [[[0, 1], [0.5, 0], [1, 1]]], feet: [[0, 1], [1, 1]] },
  Y: { lines: [[[0, 1], [0.5, 0.45], [1, 1]], [[0.5, 0.45], [0.5, 0]]], feet: [[0, 1], [1, 1], [0.5, 0]] },
};

/** `text` as loose triangles centred on u = 0, standing on v = 0: letters h tall and w wide, `gap` apart, strokes `pen` wide, `serif` long bars across their ends. */
export function letters(text: string, h: number, w: number, gap: number, pen: number, serif = 0): UV[] {
  const out: UV[] = [], chars = text.split("");
  const wide = (ch: string): number => (ch === " " ? 0.9 * w : (GLYPHS[ch]?.w ?? 1) * w);
  let total = -gap;
  for (const ch of chars) total += wide(ch) + gap;
  let u = -total / 2;
  for (const ch of chars) {
    const g = GLYPHS[ch], cw = wide(ch), u0 = u;
    if (g) {
      const at = (p: UV): UV => [u0 + pen / 2 + p[0] * (cw - pen), pen / 2 + p[1] * (h - pen)];
      for (const line of g.lines) stroke(out, line.map(at), pen);
      if (serif > 0)
        for (const f of g.feet ?? []) {
          const p = at(f), v = f[1] < 0.5 ? 0 : h - pen * 0.6;
          rect(out, p[0] - serif / 2, v, p[0] + serif / 2, v + pen * 0.6);
        }
    }
    u += cw + gap;
  }
  return out;
}

function rect(out: UV[], u0: number, v0: number, u1: number, v1: number): void {
  out.push([u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]);
}

/** A polyline `pen` wide, its corners mitred, its open ends reaching half a pen past its last points. */
export function stroke(out: UV[], points: readonly UV[], pen: number): void {
  const line = points.filter((p, i) => i === 0 || Math.hypot(p[0] - points[i - 1]![0], p[1] - points[i - 1]![1]) > 1e-6);
  const n = line.length, l: UV[] = [], r: UV[] = [];
  const closed = Math.hypot(line[0]![0] - line[n - 1]![0], line[0]![1] - line[n - 1]![1]) < 1e-6;
  const dir = (a: UV, b: UV): UV => { const q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / q, (b[1] - a[1]) / q]; };
  for (let i = 0; i < n; i++) {
    const first = i === 0, last = i === n - 1;
    const d0 = first ? (closed ? dir(line[n - 2]!, line[n - 1]!) : dir(line[0]!, line[1]!)) : dir(line[i - 1]!, line[i]!);
    const d1 = last ? (closed ? dir(line[0]!, line[1]!) : d0) : dir(line[i]!, line[i + 1]!);
    const k = pen / 2 / Math.max(0.35, 1 + d0[0] * d1[0] + d0[1] * d1[1]);
    const ox = -(d0[1] + d1[1]) * k, oy = (d0[0] + d1[0]) * k;
    const past = closed ? 0 : first ? -pen / 2 : last ? pen / 2 : 0;
    const p: UV = [line[i]![0] + d1[0] * past, line[i]![1] + d1[1] * past];
    l.push([p[0] + ox, p[1] + oy]);
    r.push([p[0] - ox, p[1] - oy]);
  }
  for (let i = 0; i + 1 < n; i++) out.push(l[i]!, r[i]!, r[i + 1]!, l[i]!, r[i + 1]!, l[i + 1]!);
}

/** Loose triangles (u, v) on the side wall z = s * zw, u to the reader's right from xc. */
export function onWall(m: MeshBuilder, mat: string, s: number, zw: number, xc: number, y0: number, tris: readonly UV[]): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => [xc + s * u, y0 + v, s * zw]), [0, 0, s]);
}

/** Santa Fe's name as on ATSF 2879: heavy slab-footed letters 1.3 m tall from the radiators to the cab (6.87 m), u from the middle. */
export function santaFeName(): UV[] {
  const out: UV[] = [];
  const letter = (u: number, lines: ReadonlyArray<readonly [number, readonly UV[]]>, bars: ReadonlyArray<readonly [number, number, number, number]>) => {
    for (const [pen, line] of lines) stroke(out, line.map((p): UV => [u + p[0], p[1]]), pen);
    for (const b of bars) rect(out, u + b[0], b[1], u + b[2], b[3]);
  };
  const a = (u: number) => letter(u, [[0.24, [[0.16, 0.66], [0.26, 0.79], [0.42, 0.79], [0.54, 0.66], [0.54, 0.12]]], [0.19, [[0.5, 0.48], [0.24, 0.42], [0.12, 0.25], [0.22, 0.1], [0.5, 0.17]]]], [[0.44, 0, 0.84, 0.13]]);
  letter(-3.435, [[0.25, [[0.8, 0.98], [0.66, 1.14], [0.42, 1.18], [0.18, 1.04], [0.17, 0.82], [0.36, 0.66], [0.64, 0.5], [0.77, 0.32], [0.68, 0.14], [0.45, 0.1], [0.2, 0.17], [0.1, 0.36]]]], [[0.8, 0.8, 0.93, 1.28], [-0.03, 0.02, 0.1, 0.52]]);
  a(-2.33);
  letter(-1.46, [[0.23, [[0.36, 0.6], [0.52, 0.78], [0.68, 0.74], [0.74, 0.58], [0.74, 0.1]]]], [[0.08, 0, 0.34, 0.86], [0, 0, 0.42, 0.13], [0, 0.73, 0.1, 0.86], [0.54, 0, 0.94, 0.13]]);
  letter(-0.44, [[0.25, [[0.27, 0.95], [0.27, 0.2], [0.38, 0.11], [0.55, 0.16]]], [0.1, [[0.05, 0.8], [0.3, 1.1]]]], [[0, 0.72, 0.62, 0.86]]);
  a(0.33);
  letter(1.74, [], [[0.18, 0, 0.55, 1.3], [0, 1.08, 1, 1.3], [0.86, 0.82, 1, 1.09], [0.54, 0.55, 0.78, 0.74], [0.7, 0.44, 0.82, 0.86], [0, 0, 0.74, 0.14]]);
  letter(2.6, [[0.21, [[0.72, 0.24], [0.56, 0.1], [0.32, 0.12], [0.14, 0.32], [0.14, 0.58], [0.3, 0.8], [0.54, 0.8], [0.7, 0.6], [0.7, 0.44], [0.2, 0.44]]]], []);
  return out;
}

/** The Santa Fe cross on the hood end's middle plane at x = e * xf: a dark plate, its ring's four quarters and the band with the name. */
export function santaFeCross(m: MeshBuilder, e: number, xf: number, y0: number, w: number, field: string, mark: string): void {
  const h = w * 1.1, yc = y0 + h / 2, r = w * 0.44;
  const poly = (mat: string, pts: readonly UV[], off: number) => polygon(m, mat, pts.map(([u, v]): Vec3 => [e * (xf + off), yc + v, -e * u]), [e, 0, 0]);
  block(m, field, ...(e > 0 ? [xf - 0.02, xf + 0.012] as const : [-xf - 0.012, -xf + 0.02] as const), y0, y0 + h, -w / 2, w / 2);
  for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const) {
    const q: UV[] = [];
    const bar = w * 0.1, a0 = Math.asin(bar / r), a1 = Math.PI / 2 - a0;
    q.push([a * bar, b * bar]);
    for (let i = 0; i <= 5; i++) {
      const t = a0 + ((a1 - a0) * i) / 5;
      q.push([a * r * Math.cos(t), b * r * Math.sin(t)]);
    }
    poly(mark, q, 0.016);
  }
}

// ---------------------------------------------------------------------------
// Fittings

/** Louvres on the side wall z = s * zw: a dark panel with the wall's own slats across it. */
export function louvres(m: MeshBuilder, bands: readonly Band[], s: number, zw: number, x0: number, x1: number, y0: number, y1: number, pitch = 0.055): void {
  decalZ(m, "louvre", s * (zw + 0.004), s, x0, x1, y0, y1);
  const n = Math.max(1, Math.round((y1 - y0) / pitch)), p = (y1 - y0) / n;
  for (let i = 0; i < n; i++) decalZ(m, matAt(bands, y0 + (i + 0.5) * p), s * (zw + 0.008), s, x0 + 0.012, x1 - 0.012, y0 + (i + 0.46) * p, y0 + (i + 0.96) * p);
}

/** A screen behind upright wires in a frame on the side wall z = s * zw. */
export function screen(m: MeshBuilder, frame: string, s: number, zw: number, x0: number, x1: number, y0: number, y1: number, wires: number): void {
  decalZ(m, frame, s * (zw + 0.004), s, x0 - 0.035, x1 + 0.035, y0 - 0.035, y1 + 0.035);
  decalZ(m, "louvre", s * (zw + 0.008), s, x0, x1, y0, y1);
  for (let i = 1; i < wires; i++) {
    const x = x0 + ((x1 - x0) * i) / wires;
    decalZ(m, "grille", s * (zw + 0.012), s, x - 0.008, x + 0.008, y0, y1);
  }
  for (let i = 1; i < 4; i++) decalZ(m, "grille", s * (zw + 0.016), s, x0, x1, y0 + ((y1 - y0) * i) / 4 - 0.007, y0 + ((y1 - y0) * i) / 4 + 0.007);
}

/** A bent rail: rods from point to point. */
export function rail(m: MeshBuilder, mat: string, pts: readonly Vec3[], r = 0.02): void {
  for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, r, 6, i === 0 || i + 2 === pts.length);
}

/** A number board on an end's swept plane: the rounded frame, the lit face and the figures. */
export function numberBoard(m: MeshBuilder, e: number, s: number, frame: string, face: string, ink: string, text: string): void {
  const t0 = 0.03, t1 = 0.815, y0 = 3.605, y1 = 3.89, tc = (t0 + t1) / 2, half = (t1 - t0) / 2;
  const outline = rounded(-half, half, y0, y1, 0.09, 3);
  // the frame stands proud of the plane
  m.slab(frame, outline.map(([u, y]): Vec3 => facetPoint(e, s, tc - e * s * u, y, 0.022)), facetNormal(e, s).map((v) => -0.03 * v) as Vec3);
  facetPoly(m, face, e, s, tc, rounded(-half + 0.024, half - 0.024, y0 + 0.024, y1 - 0.024, 0.07, 3), 0.026);
  const w = text.length > 3 ? 0.118 : 0.13;
  facetFacets(m, ink, e, s, tc, letters(text, 0.17, w, 0.04, 0.03, 0.05).map(([u, v]): UV => [u, (y0 + y1) / 2 - 0.085 + v]), 0.03);
}

// ---------------------------------------------------------------------------
// The Blomberg B truck (PRR 7000, 7006, 6661). t runs outward along the truck, toward the coupler.

const Z0 = 0.98, Z1 = 1.13;

export function blombergTruck(m: MeshBuilder, mat: string, e: number): void {
  const xc = e * TRUCK_CENTRE, X = (t: number) => xc + e * t;
  const span = (a: number, b: number): [number, number] => (e > 0 ? [X(a), X(b)] : [X(b), X(a)]);
  const n = 20, ay = WHEEL_R * Math.cos(Math.PI / n), axles = [-AXLE, AXLE];
  for (const a of axles)
    m.scope("wheelset", () => {
      const x = X(a), axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -0.97, axle, 0.97);
      for (const s of [-1, 1]) {
        extrude(m, "wheel", "z", ngon(n, WHEEL_R, Math.PI / n, x, ay), side(s, 0.665, 0.8));
        polygon(m, "underframe", ngon(14, WHEEL_R * 0.86, 0, x, ay).map(([u, v]): Vec3 => [u, v, s * 0.808]), [0, 0, s]);
      }
    });
  // the casting: a deep beam with a pedestal over each box, arched up over both wheels and dipping again to the brake
  // hangers, longer toward the coupler
  const top: UV[] = [[-1.8, 0.84], [-1.62, 0.93], [-1.12, 0.97], [-0.85, 1.02], [0.85, 1.02], [1.12, 0.97], [1.75, 0.98], [2.05, 0.9], [2.27, 0.78]];
  const bottom: UV[] = [[-1.8, 0.4], [-1.72, 0.25], [-1.55, 0.25], [-1.54, 0.72], [-1.2, 0.72], [-1.19, 0.25], [-1.04, 0.25], [-0.94, 0.44], [-0.78, 0.62], [-0.5, 0.72], [0.5, 0.72], [0.78, 0.62], [0.94, 0.44], [1.04, 0.25], [1.19, 0.25], [1.2, 0.72], [1.54, 0.72], [1.55, 0.25], [1.72, 0.25], [1.82, 0.42], [1.94, 0.56], [2.06, 0.5], [2.14, 0.34], [2.27, 0.3]];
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
      // the tie bars under both pedestals, the outer one on to the brake hanger
      for (const [a, b] of [[-1.76, -0.98], [0.98, 2.08]] as const) block(m, "spring", ...span(a, b), 0.2, 0.25, ...side(s, Z0 + 0.03, Z1 + 0.02));
    }
  });
  m.scope("journal boxes", () => {
    for (const a of axles)
      for (const s of [-1, 1]) {
        block(m, mat, ...span(a - 0.19, a + 0.19), 0.27, 0.7, ...side(s, Z0 + 0.02, Z1 + 0.03));
        extrude(m, "spring", "z", ngon(12, 0.17, 0, X(a), ay), side(s, Z1 + 0.03, Z1 + 0.06));
        extrude(m, mat, "z", ngon(10, 0.1, 0, X(a), ay), side(s, Z1 + 0.06, Z1 + 0.09));
        // the seat of its two coils over it
        const seat: UV[] = [[-0.19, 0.7], [0.19, 0.7], [0.19, 0.76], [0.13, 0.8], [-0.13, 0.8], [-0.19, 0.76]];
        extrude(m, "spring", "z", seat.map(([t, y]): [number, number] => [X(t + a), y]), side(s, Z1, Z1 + 0.05));
      }
  });
  m.scope("swing hangers", () => {
    // the U-shaped hanger outside the frame, the leaf spring's pack standing in it on the spring plank
    for (const s of [-1, 1]) {
      const z = side(s, Z1 + 0.012, Z1 + 0.085);
      for (const t of [-0.4, 0.4]) {
        block(m, mat, ...span(t - 0.05, t + 0.05), 0.2, 1.03, ...z);
        block(m, mat, ...span(t - 0.09, t + 0.09), 0.95, 1.06, ...side(s, Z1, Z1 + 0.11));
      }
      block(m, mat, ...span(-0.45, 0.45), 0.12, 0.2, ...z);
      block(m, "underframe", ...span(-0.34, 0.34), 0.2, 0.7, ...side(s, 0.8, Z1 - 0.06));
      [0.36, 0.4, 0.44, 0.48].forEach((hw, i) => block(m, "spring", ...span(-hw, hw), 0.33 + i * 0.055, 0.373 + i * 0.055, ...side(s, 0.95, Z1 + 0.14)));
    }
  });
  m.scope("brake cylinders", () => {
    for (const s of [-1, 1])
      for (const [a, b, rod] of [[-1.6, -1.14, -0.8], [0.86, 1.3, 1.62]] as const) {
        const q = ngon(10, 0.115, Math.PI / 10, s * (Z1 + 0.03), 1.02), [x0, x1] = span(a, b);
        m.sweep(mat, "x", q, x0, q, x1);
        m.rod("steel", [X(b), 1.02, s * (Z1 + 0.03)], [X(rod), 0.98, s * (Z1 + 0.03)], 0.025, 5);
      }
  });
  m.scope("motors", () => {
    // the traction motors, transoms and bolster, dark in the gap between the casting and the sill
    for (const t of [-AXLE + 0.5, AXLE - 0.5]) block(m, "underframe", ...span(t - 0.36, t + 0.36), 0.24, 0.94, -0.6, 0.6);
    for (const t of [-0.62, 0.62]) block(m, "underframe", ...span(t - 0.12, t + 0.12), 0.66, 0.92, -Z0, Z0);
    block(m, "underframe", ...span(-0.42, 0.42), 0.86, 1.24, -1.02, 1.02);
  });
}
