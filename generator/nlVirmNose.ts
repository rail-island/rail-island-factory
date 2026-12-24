// The VIRM's section and its cab front (nlVirm.ts), measured on three photographs at once with a camera
// fitted to each (assets/ns-virm/SOURCES.md: 9585 at Horst-Sevenum, 9553 head on at Eindhoven, 9409 at
// Duivendrecht; the points meet within about 4 px): a broad, full front, upright to the lamps, then raked
// 27 degrees behind the wide windscreen up to 4.2 m; in plan nearly flat across the screen, its corners
// long ellipses running into the sides. Both liveries carry the same front.
//
// Heights over the rail; d behind the front's tip; lat to the viewer's right, seen from ahead.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { CabNose, NOSE_HOLE, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";

/** Where the front meets the body, behind the tip: just ahead of the first door. */
export const JOIN = 2.75;
/** The crown, the crown at the join, the shoulder where the roof's curve starts, the widest line, the end sections' floor beam. */
export const C = 4.67, CAB_TOP = 4.39, S = 3.57, FOLD = 2.4, FLOOR = 0.96;
export const W = 1.51;

/** The section [height, half width] at the full crown: the sides fold at 2.4 m, the upper deck's lean in twice and round into the roof. */
export const SECTION: readonly Pt[] = [[0.25, 1.33], [0.61, 1.37], [FOLD, W], [S, 1.36], [3.8, 1.27], [4.06, 1.07], [4.25, 0.85], [4.45, 0.53], [4.6, 0.2], [C, 0]];
/** The roof's points over the shoulder at the cab, [height, half width] for SECTION's: fuller at its edges, flatter across; the body takes its own over the next 2 m. */
const CAB_ROOF: readonly Pt[] = [[S, 1.36], [3.8, 1.29], [4.01, 1.17], [4.16, 0.98], [4.29, 0.66], [4.36, 0.3], [CAB_TOP, 0]];
export const CAB_RISE = 2;
/**
 * The skin's height and half width for a height v on SECTION under a crown at c, `t` of the way
 * from the body's own roof (0; a lower crown draws the same curve together) to the cab's (1).
 */
export function skinPoint(v: number, c: number, t: number): Pt {
  const z = at(SECTION, v);
  if (v <= S) return [v, z];
  const y = S + ((v - S) * (c - S)) / (C - S);
  if (t <= 0) return [y, z];
  t = Math.min(1, t);
  const i = Math.max(3, SECTION.findIndex((p) => p[0] >= v - 1e-9) - 1), a = SECTION[i]!, b = SECTION[i + 1]!, q = CAB_ROOF[i - 3]!, e = CAB_ROOF[i - 2]!, u = (v - a[0]) / (b[0] - a[0]);
  return [v + (q[0] + (e[0] - q[0]) * u - v) * t, z + (q[1] + (e[1] - q[1]) * u - z) * t];
}
/** The roof's own points between the shoulder and the crown. */
export const roofPoints = (c: number, t: number): Pt[] => SECTION.slice(4, 9).map((p): Pt => { const q = skinPoint(p[0], c, t); return [q[1], q[0]]; });

export function at(t: readonly Pt[], y: number): number {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1]!, b = t[i]!;
    if (y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return t[t.length - 1]![1];
}

/** The centre line [y, d]. */
const PROFILE: Pt[] = [[0.25, 0.17], [0.6, 0.11], [0.96, 0.08], [1.3, 0.03], [1.65, 0], [1.87, 0.01], [2.15, 0.14], [2.4, 0.275], [3.27, 0.72], [S, 0.89], [3.8, 1.02], [4.01, 1.16], [4.1, 1.27], [4.2, 1.52], [4.27, 1.92], [4.33, 2.35], [CAB_TOP, JOIN]];
/** The plan: the flat half width, and how far back the corner's ellipse runs. */
const FLAT: Pt[] = [[0.25, 0.48], [0.96, 0.5], [1.6, 0.6], [2.2, 0.76], [2.6, 0.9], [3.04, 0.95], [S, 0.92], [3.85, 0.8], [4.1, 0.55], [4.27, 0.3], [CAB_TOP, 0]];
const DEPTH: Pt[] = [[0.25, 1.6], [0.96, 1.65], [1.6, 1.5], [2.6, 1.54], [3.04, 1.72], [S, 1.62], [3.85, 1.45], [4.1, 1.25], [4.2, 0.95], [4.27, 0.7], [CAB_TOP, 0]];
const ROWS = [0.25, 0.6, 0.96, 1.3, 1.65, 1.87, 2.15, 2.4, 2.62, 3.04, 3.27, S, 3.8, 4.01, 4.1, 4.16, 4.23, 4.29, 4.36, CAB_TOP];
/** The body's half width at the join by height, at the front's rows. */
const HALF: Pt[] = ROWS.map((y): Pt => [y, at(y <= S ? SECTION : CAB_ROOF, y)]);
const CORNER: Pt[] = ROWS.map((y): Pt => [y, Math.max(0.02, at(HALF, y) - at(FLAT, y))]);

/** The front's half width at height y, d behind the tip (the side's paint and the crew door follow it round the corner). */
export function frontHalf(y: number, d: number): number {
  const hw = at(HALF, y), r = at(CORNER, y), t = (d - at(PROFILE, y)) / Math.max(1e-6, at(DEPTH, y));
  if (t >= 1) return hw;
  return hw - r + r * Math.sqrt(Math.max(0, 1 - (1 - Math.max(0, t)) ** 2));
}

/** The grey hood's edge [lat, y] from the middle under the headlight round the corner and up to the roof. */
const HOOD: Pt[] = [[0, 1.75], [0.66, 1.78], [0.924, 1.873], [1.154, 2.221], [1.256, 2.617], [1.303, 3.042], [1.315, 3.55], [1.24, 3.85], [1.12, 4.02], [0.94, 4.15], [0.62, 4.24], [0, 4.29]];
/** The shield round the windscreen and the headlight: its crease in the hood. */
const SHIELD: Pt[] = [[0, 1.89], [0.306, 1.9], [0.635, 1.97], [0.834, 2.13], [0.959, 2.6], [1.002, 3.15], [0.978, 3.87], [0.9, 4.2]];
const mirrored = (half: readonly Pt[]): Pt[] => [...half.map((_, i): Pt => { const q = half[half.length - 1 - i]!; return [-q[0], q[1]]; }), ...half.slice(1)];
const HOOD_RING = mirrored(HOOD), SHIELD_RING = mirrored(SHIELD);
function within(x: number, y: number, ring: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

/** A symmetric trapezoid, wider at one end, its corners rounded: half widths at the bottom and the top, heights, radius. */
interface Trap { b: number; t: number; y0: number; y1: number; r: number }
/** The windscreen's opening with its frame, the glass in it, the coupler's recess. */
const FRAME: Trap = { b: 0.868, t: 0.976, y0: 2.39, y1: 3.27, r: 0.05 };
const GLASS: Trap = { b: 0.8, t: 0.896, y0: 2.455, y1: 3.2, r: 0.03 };
const RECESS: Trap = { b: 0.526, t: 0.654, y0: 0.545, y1: 1.375, r: 0.09 };
function inTrap(q: NoseQuery, t: Trap): boolean {
  if (q.y < t.y0 || q.y > t.y1) return false;
  const w = t.b + ((t.t - t.b) * (q.y - t.y0)) / (t.y1 - t.y0), k = Math.min(q.y - t.y0, t.y1 - q.y);
  return Math.abs(q.lat) <= w - (k < t.r ? t.r - Math.sqrt(t.r * t.r - (t.r - k) ** 2) : 0);
}
/** The lower edge [y, d]: the grey lip under the front, swept up ahead of the leading bogie; the side is open behind it. */
const HEM: Pt[] = [[0.25, 0.95], [0.4, 1.2], [0.6, 1.47], [0.8, 1.62], [FLOOR, 1.68]];
const LIP: Pt[] = [[0.37, 0.95], [0.52, 1.18], [0.72, 1.41], [0.88, 1.54], [FLOOR, 1.585]];

const onFace = (q: NoseQuery): boolean => Math.abs(q.u) <= 2;
const LAYERS: NoseLayer[] = [
  { mat: "roofG", name: "roof", where: { y: [S, 9] }, inside: (q) => q.y >= S },
  { mat: "hood", name: "hood", where: { face: true, y: [1.74, 4.3] }, inside: (q) => onFace(q) && within(q.lat, q.y, HOOD_RING) },
  // the strip under the shield lies in its shadow
  { mat: "hoodLow", name: "hood edge", where: { face: true, y: [1.74, 2.13] }, inside: (q) => onFace(q) && q.y <= 2.12 && within(q.lat, q.y, HOOD_RING) },
  { mat: "hood", name: "shield", where: { face: true, y: [1.88, 4.21] }, inside: (q) => onFace(q) && within(q.lat, q.y, SHIELD_RING) },
  { mat: "frameDark", name: "screen frame", where: { face: true, y: [2.38, 3.28] }, inside: (q) => onFace(q) && inTrap(q, FRAME) },
  { mat: "cabGlass", name: "windscreen", where: { face: true, y: [2.44, 3.21] }, inside: (q) => onFace(q) && inTrap(q, GLASS) },
  { mat: "lipG", name: "lip", where: { y: [0, FLOOR] }, inside: (q) => q.y < FLOOR && (q.y <= 0.37 || q.d >= at(LIP, q.y)) },
  { mat: NOSE_HOLE, name: "recess", where: { face: true, y: [0.54, 1.38] }, inside: (q) => onFace(q) && inTrap(q, RECESS) },
  { mat: NOSE_HOLE, name: "bogie", where: { y: [0, FLOOR] }, inside: (q) => q.y < FLOOR && q.d >= at(HEM, q.y) },
];

/** A rounded rectangle about its centre, half sizes hx, hy, for the nose's plates. */
function rounded(hx: number, hy: number, r: number, n = 3): Pt[] {
  const out: Pt[] = [], k: ReadonlyArray<readonly [number, number, number]> = [[hx - r, r - hy, -90], [hx - r, hy - r, 0], [r - hx, hy - r, 90], [r - hx, r - hy, 180]];
  for (const c of k) for (let i = 0; i <= n; i++) { const a = ((c[2] + (90 * i) / n) * Math.PI) / 180; out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
  return out;
}
const circle = (r: number, n = 14): Pt[] => ngon(n, r, 0, 0, 0).map((p): Pt => [p[0], p[1]]);
/** A line `w` wide along points on the face as triangles, cut every `step`. */
function line(pts: readonly Pt[], w: number, step = 0.15): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / step));
    const nx = (-(b[1] - a[1]) / l) * (w / 2), ny = ((b[0] - a[0]) / l) * (w / 2);
    for (let k = 0; k < n; k++) {
      const p: Pt = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], q: Pt = [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n];
      out.push([p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] - nx, p[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]);
    }
  }
  return out;
}

function lamps(m: MeshBuilder, n: CabNose): void {
  // white outside, red inside, each in its raised yellow housing
  for (const k of [-1, 1]) for (const o of [[0.647, 1.66, "lampHead"], [0.345, 1.64, "lampRed"]] as const)
    m.scope(o[2] === "lampRed" ? "tail lamp" : "head lamp", () => {
      const lat = k * o[0], y = o[1], from = { lat, y };
      m.scope("housing", () => n.plate("yellow", lat, y, rounded(0.135, 0.1, 0.045), 0.035, 0.07));
      m.scope("bezel", () => n.plate("lampBox", lat, y, rounded(0.108, 0.076, 0.035), 0.041, 0.003, from));
      m.scope("lens", () => n.plate(o[2], lat, y, o[2] === "lampRed" ? rounded(0.078, 0.062, 0.03) : circle(0.068), 0.047, 0.003, from));
    });
  m.scope("headlight", () => {
    m.scope("bezel", () => n.plate("frameSilver", 0, 2.145, circle(0.118, 18), 0.03, 0.05));
    m.scope("lens", () => n.plate("lampHead", 0, 2.145, circle(0.092, 18), 0.036, 0.004));
  });
  m.scope("marker lamps", () => {
    for (const k of [-1, 1]) {
      n.plate("frameSilver", k * 0.344, 2.325, circle(0.034, 10), 0.014, 0.02);
      n.plate("lampHead", k * 0.344, 2.325, circle(0.022, 10), 0.018, 0.003);
    }
  });
}

/** The coupler's recess behind its opening: dark walls 0.6 m deep, the louvred boxes beside the coupler. */
function recess(m: MeshBuilder, n: CabNose, e: number, xTip: number): void {
  const ring: Pt[] = [], k: ReadonlyArray<readonly [number, number, number]> = [[1, RECESS.b, RECESS.y0], [1, RECESS.t, RECESS.y1], [-1, RECESS.t, RECESS.y1], [-1, RECESS.b, RECESS.y0]];
  for (const p of k) {
    // two points round each corner, a little outside the opening so that no daylight shows between
    const inY = p[2] < 1 ? 1 : -1, a: Pt = [p[0] * (p[1] + 0.012), p[2] + inY * 0.07], b: Pt = [p[0] * (p[1] - 0.06), p[2] - inY * 0.012];
    if (p[0] * inY > 0) ring.push(b, a); else ring.push(a, b);
  }
  const back = 0.62, X = (d: number): number => e * (xTip - d);
  const mid: Vec3 = [X(0.3), 0.96, 0];
  const front = ring.map((p): Vec3 => { const q = n.at(n.uAt(p[0], p[1]), p[1]).p; return [q[0] - e * 0.014, q[1], q[2]]; }), rear = ring.map((p): Vec3 => [X(back), p[1], -e * p[0]]);
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length, a = front[i]!, b = front[j]!, c = rear[j]!, d = rear[i]!;
    m.facets("recessDark", [a, b, c, a, c, d], [0, mid[1] - (a[1] + b[1]) / 2, -(a[2] + b[2]) / 2]);
  }
  const wall: Vec3[] = [];
  for (let i = 1; i + 1 < rear.length; i++) wall.push(rear[0]!, rear[i]!, rear[i + 1]!);
  m.facets("recessDark", wall, [e, 0, 0]);
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  for (const s of [1, -1]) {
    cube("gearDark", 0.2, 0.5, 0.98, 1.27, s * 0.38, s * 0.585);
    for (let i = 0; i < 4; i++) cube("black", 0.192, 0.21, 1.01 + i * 0.062, 1.04 + i * 0.062, s * 0.4, s * 0.565);
  }
  m.scope("coupler gear", () => {
    // the electric head's box over the Scharfenberg coupler with its cone and cup, the hose, the uncoupling lever
    cube("gearGrey", 0.02, 0.36, 1.185, 1.33, -0.235, 0.235);
    cube("black", 0.005, 0.03, 1.21, 1.3, -0.2, 0.2);
    cube("black", 0.1, 0.62, 0.72, 0.86, -0.12, 0.12);
    const disc = (mat: string, z: number, r: number, d0: number, d1: number): void => m.sweep(mat, "x", ngon(12, r, 0, 1.0, z).map((p): [number, number] => [p[1], p[0]]), Math.min(X(d0), X(d1)), ngon(12, r, 0, 1.0, z).map((p): [number, number] => [p[1], p[0]]), Math.max(X(d0), X(d1)));
    // the head's broad face: the cone to one side, the cup to the other
    cube("gearGrey", -0.026, 0.0, 0.83, 1.17, -0.215, 0.215);
    cube("gearGrey", -0.0725, -0.066, 0.875, 1.125, -0.137, 0.137);
    disc("gearDark", e * 0.066, 0.058, -0.0745, -0.07);
    disc("black", -e * 0.066, 0.062, -0.0745, -0.07);
    m.rod("hoseYellow", [X(0.1), 1.15, e * 0.24], [X(0.02), 1.02, e * 0.36], 0.018, 6);
    m.rod("hoseYellow", [X(0.02), 1.02, e * 0.36], [X(0.1), 0.92, e * 0.24], 0.018, 6);
    m.rod("gearGrey", [X(0.05), 0.82, -e * 0.08], [X(0.0), 0.66, -e * 0.3], 0.016, 6);
  });
}

/** The front's fittings: wipers, the shield's crease, slots, steps, the low fairings on the hood's rim. */
function trim(m: MeshBuilder, n: CabNose, e: number, xTip: number): void {
  m.scope("crease", () => {
    for (const k of [-1, 1]) n.decal("seamDark", line(SHIELD.slice(0, 7).map((p): Pt => [k * p[0], p[1]]), 0.016, 0.12), 0.012);
    // the shadow over the windscreen, the two slots beside the headlight
    n.decal("seamDark", line([[-1.0, 3.315], [1.0, 3.315]], 0.028, 0.2), 0.014);
    for (const k of [-1, 1]) n.decal("seamDark", line([[k * 0.24, 2.235], [k * 0.26, 2.275], [k * 0.82, 2.275], [k * 0.84, 2.235], [k * 0.82, 2.2], [k * 0.26, 2.2], [k * 0.24, 2.235]], 0.012, 0.15), 0.012);
  });
  m.scope("wipers", () => {
    for (const l of [-0.7, -0.08]) {
      n.decal("black", line([[l, 2.4], [l + 0.4, 2.52]], 0.022, 0.1), 0.05);
      n.decal("black", line([[l + 0.06, 2.475], [l + 0.92, 2.6]], 0.034, 0.12), 0.035);
    }
  });
  m.scope("steps", () => {
    for (const k of [-1, 1]) for (const p of [[0.78, 0.93, 0.1], [0.32, 0.47, 0.09]] as const) n.plate("yellow", k * p[0], p[1], [[-p[2], -0.014], [p[2], -0.014], [p[2], 0.014], [-p[2], 0.014]], 0.055, 0.08);
  });
  // two low trapezoid fairings in the hood's own grey, their backs running out into the rising roof
  m.scope("roof fairings", () => {
    const X = (d: number): number => e * (xTip - d);
    for (const k of [-1, 1]) {
      const P = (d: number, y: number, z: number): Vec3 => [X(d), y, k * z];
      const lo: Vec3[] = [P(1.31, 4.09, 0.42), P(1.38, 4.09, 0.74), P(2.4, 4.12, 0.74), P(2.4, 4.12, 0.42)], hi: Vec3[] = [P(1.46, 4.235, 0.45), P(1.51, 4.23, 0.69), P(2.1, 4.24, 0.69), P(2.2, 4.265, 0.45)];
      const c: Vec3 = [X(2.0), 4.1, k * 0.56];
      const quad = (a: Vec3, b: Vec3, d: Vec3, f: Vec3): void => {
        const g: Vec3 = [(a[0] + d[0]) / 2 - c[0], (a[1] + d[1]) / 2 - c[1], (a[2] + d[2]) / 2 - c[2]];
        m.facets("hood", [a, b, d, a, d, f], g);
      };
      quad(hi[0]!, hi[1]!, hi[2]!, hi[3]!);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(lo[i]!, lo[j]!, hi[j]!, hi[i]!); }
    }
  });
}

/** What closes the front from below: its floor, the wall sloping up behind the hem over the leading bogie, the ceiling over the wheels. */
function arch(m: MeshBuilder, n: CabNose, e: number, xTip: number): void {
  const X = (d: number): number => e * (xTip - d), under = 0.006;
  const floor: Vec3[] = [], us = [0.4, 0.8, 1, 1.17, 1.33, 1.5].filter((u) => n.at(u, HEM[0]![0]).d < HEM[0]![1]);
  const rim: Array<[number, number]> = [[n.at(0, 0.25).d, 0], ...us.map((u): [number, number] => { const q = n.at(u, 0.25); return [q.d, q.lat]; }), [HEM[0]![1], frontHalf(0.25, HEM[0]![1])]];
  for (let i = 0; i + 1 < rim.length; i++) {
    const a = rim[i]!, b = rim[i + 1]!, c = HEM[0]![1];
    for (const k of [-1, 1]) floor.push([X(a[0]), 0.25 + under, k * a[1]], [X(b[0]), 0.25 + under, k * b[1]], [X(c), 0.25 + under, 0]);
  }
  m.facets("under", floor, [0, -1, 0]);
  // up behind the hem, then level under the floor
  const w = [...HEM, [FLOOR, JOIN] as Pt].map((p): [number, number, number] => [p[1], p[0] >= FLOOR ? FLOOR - under : p[0] + under, Math.min(1.39, frontHalf(p[0], p[1]))]);
  for (let i = 0; i + 1 < w.length; i++) {
    const a = w[i]!, b = w[i + 1]!, P = (q: readonly number[], k: number): Vec3 => [X(q[0]!), q[1]!, k * q[2]!];
    m.facets("under", [P(a, -1), P(a, 1), P(b, 1), P(a, -1), P(b, 1), P(b, -1)], [-e * (b[1] - a[1]), -(b[0] - a[0]), 0]);
  }
}

/** The whole front at end e, its tip at model x e * xTip. */
function drawFront(m: MeshBuilder, e: number, xTip: number): void {
  const n = new CabNose(m, {
    e, xTip, dJoin: JOIN, dSide: 2.2, profile: PROFILE, half: HALF, corner: CORNER, cornerDepth: DEPTH, bulge: 0.03,
    rows: ROWS, base: "yellow", layers: LAYERS, cols: [4, 6, 1, 1], tolerance: 0.02, rowCrossings: true, noBottomCap: true, capTop: "roofG",
  });
  m.scope("skin", () => n.draw());
  m.scope("lamps", () => lamps(m, n));
  m.scope("recess", () => recess(m, n, e, xTip));
  m.scope("trim", () => trim(m, n, e, xTip));
  m.scope("arch", () => arch(m, n, e, xTip));
}

export const VIRM_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 2.2, first: 2.87, roofFrom: S, bulge: 0.03,
  profile: PROFILE, corner: CORNER, cornerDepth: DEPTH, rows: ROWS,
  // the distant model's front: the yellow under the grey hood
  lodBands: [[0, 1.95, "yellow"], [1.95, 9, "hood"]],
  lodGlass: { hw: 0.9, y: [2.45, S] },
  panes: [], own: drawFront,
};
