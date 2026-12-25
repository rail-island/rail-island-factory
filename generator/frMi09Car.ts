// The MI 09's cars behind the cab (frMi09Nose.ts), from the same photographs
// (assets/ratp-mi09/SOURCES.md): what the kit's body (frMi09.ts) does not draw - the door gear and the
// doors' signals, the window bars, the cab door, the lettering in the grey band, the roof's grilles, the
// wells over the inner ends with their parapets, the current gear and the louvred cases in them, the
// slanting end of the cab's skirt. An end car is measured by t behind the bonnet's tip, a middle car by
// d behind its body's front end.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { crownPane, type SliceBody } from "./sliceBody.ts";
import { block, side } from "./vehicleParts.ts";
import { laid, put, rect, ribbon, word, type Face, type Poly } from "./frRegiolisNose.ts";
import { BODY, HEM, JOIN } from "./frMi09Nose.ts";

type At = (d: number) => number;

/** The window rows: the lower deck, the upper deck, a middle car's end sections. */
export const LOWER: readonly [number, number] = [0.98, 2.17];
export const UPPER: readonly [number, number] = [3.07, 3.87];
export const SMALL: readonly [number, number] = [2.25, 2.97];
/** The doors: sill, head, the leaves' glass; the pair's width and the jade across their meeting edges. */
export const DOOR: readonly [number, number, number, number] = [1.24, 3.55, 1.85, 3.0];
export const DOOR_W = 2.54;
export const STRIPE = 1.0;
/** Lowered roofs at the inner ends: their crown and shoulder, how far they reach from the body's end, the hood's slope. */
export const WELL = { C: 3.95, S: 3.89, end: 4.95, middle: 4.65, ramp: 0.3 } as const;

export interface CarLayout { doors: readonly number[]; windows: Array<[number, number]>; small: Array<[number, number]> }
export const END: CarLayout = { doors: [4.5, 12.55, 20.78], windows: [[6.52, 8.43], [8.68, 10.58], [14.6, 16.53], [16.78, 18.7]], small: [] };
/** The cab door behind the tip. */
export const CAB_DOOR: Pt = [1.63, 2.13];

const lower = (y: number): number => BODY.W * (1 - ((1 - BODY.lean) * (y - BODY.Y)) / (BODY.S - BODY.Y));

function wallOf(from: number, to: number): Face[] {
  const [y0, y1, z0, z1] = [BODY.Y, BODY.S, BODY.W, BODY.W * BODY.lean], l = Math.hypot(z0 - z1, y1 - y0), n: Vec3 = [0, (z0 - z1) / l, (y1 - y0) / l];
  return [{ mat: "", p: [[from, y0, z0], [to, y0, z0], [to, y1, z1]], n }, { mat: "", p: [[from, y0, z0], [to, y1, z1], [from, y1, z1]], n }];
}
const flipped = (p: Poly): Pt[] => p.map((_, i): Pt => p[p.length - 1 - i]!);
const disc = (u: number, v: number, r: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + r * Math.cos((i / n) * 2 * Math.PI), v + r * Math.sin((i / n) * 2 * Math.PI)]);
/** A rounded rectangle's outline. */
function rounded(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a] of [[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 1], [d0 + r, y0 + r, 2], [d1 - r, y0 + r, 3]] as Vec3[]) for (let i = 0; i <= 3; i++) { const t = ((a + i / 3) * Math.PI) / 2; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return out;
}

function sideFittings(m: MeshBuilder, X: At, e: number, s: number, l: CarLayout, end: boolean, to: number): void {
  const wall = wallOf(end ? JOIN : 0, to);
  const flat = (mat: string, polys: readonly Poly[], proud: number): void => put(m, X, e, laid(wall, "side", mat, polys, proud), s);
  const read = (mat: string, polys: readonly Poly[], d: number, proud: number): void => flat(mat, polys.map((p): Poly => { const q = p.map((t): Pt => [d - s * e * t[0], t[1]]); return s * e > 0 ? flipped(q) : q; }), proud);
  /** A fitting on the side's own slope from y0 to y1, standing `out` off it. */
  const bar = (mat: string, d0: number, d1: number, y0: number, y1: number, out: number): void => {
    const z = lower((y0 + y1) / 2);
    block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, ...side(s, z - 0.03, z + out));
  };
  m.scope("door gear", () => {
    for (const d of l.doors) {
      // the runner's cover over the leaves, the step under them, the leaves' foot rails
      bar("body", d - 1.95, d + 1.45, DOOR[1] + 0.012, DOOR[1] + 0.055, 0.05);
      bar("stepG", d - 1.3, d + 1.3, DOOR[0] - 0.07, DOOR[0] - 0.012, 0.035);
      // the closing signals beside the head
      const at = d + 1.62;
      flat("silver", [rounded(at - 0.05, at + 0.05, 3.6, 3.86, 0.03)], 0.004);
      flat("signalPale", [disc(at, 3.775, 0.036, 8)], 0.008); flat("signalYellow", [disc(at, 3.68, 0.036, 8)], 0.008);
    }
  });
  m.scope("window bars", () => {
    for (const w of l.windows) { bar("frameG", w[0] + 0.03, w[1] - 0.03, 1.79, 1.835, 0.014); bar("frameG", w[0] + 0.03, w[1] - 0.03, 3.5, 3.545, 0.014); }
    for (const w of l.small) bar("frameG", w[0] + 0.02, w[1] - 0.02, 2.72, 2.755, 0.014);
  });
  m.scope("marks", () => {
    // "stif" and its branching line along the grey band
    const a = l.windows[0]![0] + 0.85, b = l.doors[1]! - 1.42;
    read("white", word("stif", 0, 2.32, 0.24, 0.13, 0.045, 0.03), a, 0.004);
    flat("white", ribbon([[a + 0.5, 2.36], [a + 1.0, 2.36], [a + 1.3, 2.58], [b, 2.58]], 0.018), 0.004);
    flat("white", ribbon([[a + 0.95, 2.36], [a + 0.75, 2.5], [a + 0.55, 2.5]], 0.018), 0.0045);
    // the air vents between the decks
    for (let i = 0; i + 1 < l.windows.length; i += 2) { const g = (l.windows[i]![1] + l.windows[i + 1]![0]) / 2; flat("louvre", [0, 1, 2, 3].map((k): Poly => rect(g - 0.055, g + 0.055, 2.72 + k * 0.045, 2.747 + k * 0.045)), 0.005); }
    // the accessible place's plate behind the first window pair
    flat("plateBlue", [rect(l.doors[0]! + 1.42, l.doors[0]! + 1.56, 2.3, 2.45)], 0.004);
    if (!end) {
      const text = "ZAB 2612";
      read("print", word(text, 0, 1.36, 0.07, 0.045, 0.016, 0.012), 0.75, 0.004);
    } else {
      // the joints of the blank panels behind the last door
      flat("seam", [rect(22.28, 22.292, 1.0, 3.88), rect(23.3, 23.312, 1.0, 3.88)], 0.003);
    }
  });
  if (end) m.scope("cab side", () => {
    // the cab door in its rounded frame, its hand rails, step and the louvre over it
    const o = rounded(CAB_DOOR[0], CAB_DOOR[1], 1.33, 3.46, 0.07), i = rounded(CAB_DOOR[0] + 0.02, CAB_DOOR[1] - 0.02, 1.35, 3.44, 0.055);
    flat("seam", o.map((p, k): Poly => { const n = (k + 1) % o.length; return [p, o[n]!, i[n]!, i[k]!]; }), 0.004);
    flat("seam", [rounded(1.735, 1.975, 1.88, 3.27, 0.06)], 0.006);
    flat("cabGlass", [rounded(1.755, 1.955, 1.9, 3.25, 0.05)], 0.011);
    flat("bore", [disc(2.02, 1.6, 0.03, 8)], 0.006);
    for (const d of [1.6, 2.19]) {
      const z = (y: number): number => s * (lower(y) + 0.05);
      m.rod("silver", [X(d), 1.5, z(1.5)], [X(d), 3.0, z(3.0)], 0.014, 4);
      for (const y of [1.52, 2.98]) m.rod("silver", [X(d), y, s * (lower(y) - 0.01)], [X(d), y, z(y)], 0.012, 4);
    }
    bar("stepG", 1.63, 2.17, 1.23, 1.29, 0.05);
    flat("roofE", [rect(1.77, 2.01, 3.5, 3.64)], 0.004);
    flat("body", [0, 1, 2, 3].map((k): Poly => rect(1.79, 1.99, 3.515 + k * 0.032, 3.527 + k * 0.032)), 0.008);
    // the jade louvre over the first door
    const d = l.doors[0]!;
    flat("louvre", [0, 1, 2, 3, 4].map((k): Poly => rect(d - 0.3, d + 0.12, 3.67 + k * 0.04, 3.69 + k * 0.04)), 0.008);
    flat("louvre", [rect(d + 0.18, d + 0.3, 3.7, 3.82)], 0.008);
    // the notices between the cab door and the first leaf
    flat("white", [rect(2.5, 2.8, 2.35, 2.9)], 0.004);
    flat("print", [rect(2.54, 2.76, 2.78, 2.8), rect(2.54, 2.76, 2.7, 2.72), rect(2.54, 2.7, 2.62, 2.64), rect(2.56, 2.64, 2.42, 2.5)], 0.007);
    // the cab's dark skirt running back to its slanting end
    const zf = BODY.W * WA;
    const skirt: Vec3[] = [[JOIN, 0.8, zf], [2.28, 0.8, zf], [2.2, BODY.Y, BODY.W], [2.12, HEM - 0.07, lower(HEM - 0.07)], [JOIN, HEM, lower(HEM)]];
    const off = (p: Vec3): Vec3 => [X(p[0]), p[1], s * (p[2] + 0.006)];
    const low = [skirt[0]!, skirt[1]!, skirt[2]!, [JOIN, BODY.Y, BODY.W] as Vec3], up = [[JOIN, BODY.Y, BODY.W] as Vec3, skirt[2]!, skirt[3]!, skirt[4]!];
    m.facets("skirtG", [off(low[0]!), off(low[1]!), off(low[2]!), off(low[0]!), off(low[2]!), off(low[3]!)], [0, -0.05, s]);
    m.facets("skirtG", [off(up[0]!), off(up[1]!), off(up[2]!), off(up[0]!), off(up[2]!), off(up[3]!)], [0, 0.03, s]);
  });
}
/** The skirt's top over the body's half width. */
export const WA = 0.985;

/** A louvred case across the roof with sloping shoulders and ends. */
function louvreCase(m: MeshBuilder, X: At, d0: number, d1: number, y0: number, y1: number, hw: number, slope: number): void {
  const at = (d: number, y: number, z: number): Vec3 => [X(d), y, z], e = Math.sign(X(0) - X(1)), ys = y0 + (y1 - y0) * 0.55, zt = hw - 0.3;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const [a, b] = [d0 + slope, d1 - slope];
  for (const s of [1, -1]) {
    quad("roofE", at(d0, y0, s * hw), at(d1, y0, s * hw), at(d1, ys, s * hw), at(d0, ys, s * hw), [0, 0, s]);
    quad("roofE", at(d0, ys, s * hw), at(d1, ys, s * hw), at(b, y1, s * zt), at(a, y1, s * zt), [0, 0.3, s * (y1 - ys)]);
    const n = Math.max(3, Math.round((d1 - d0) / 0.14)), w = (d1 - d0 - 0.08) / n;
    for (let i = 0; i < n; i++) quad("louvre", at(d0 + 0.04 + (i + 0.2) * w, y0 + 0.03, s * (hw + 0.004)), at(d0 + 0.04 + (i + 0.75) * w, y0 + 0.03, s * (hw + 0.004)), at(d0 + 0.04 + (i + 0.75) * w, ys - 0.025, s * (hw + 0.004)), at(d0 + 0.04 + (i + 0.2) * w, ys - 0.025, s * (hw + 0.004)), [0, 0, s]);
  }
  for (const k of [0, 1]) {
    const o = k ? d1 : d0, t = k ? b : a, n: Vec3 = [k ? -e : e, 0, 0];
    quad("roofE", at(o, y0, -hw), at(o, y0, hw), at(o, ys, hw), at(o, ys, -hw), n);
    quad("roofE", at(o, ys, -hw), at(o, ys, hw), at(t, y1, zt), at(t, y1, -zt), [n[0] * (y1 - ys), slope, 0]);
  }
  quad("roofE", at(a, y1, -zt), at(b, y1, -zt), at(b, y1, zt), at(a, y1, zt), [0, 1, 0]);
}

function roofFittings(m: MeshBuilder, b: SliceBody, XB: At, X: At, end: boolean, to: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const at = end ? JOIN : 0, F = WELL.C;
  m.scope("roof grilles", () => {
    // the dome's flush grilles over the saloons, in pairs across it
    const spans: Pt[] = end ? [[7.3, 7.85], [8.0, 8.55], [16.2, 16.75], [16.9, 17.45]] : [[5.6, 6.15], [6.3, 6.85], [13.65, 14.2], [14.35, 14.9]];
    for (const p of spans) for (const s of [1, -1]) {
      crownPane(m, b, XB, s, "roofE", [p[0] - at, p[1] - at], [0.42, 0.98], 0.006);
      for (let k = 0; k < 4; k++) { const d = p[0] - at + 0.07 + k * (p[1] - p[0] - 0.1) / 4; crownPane(m, b, XB, s, "louvre", [d, d + 0.1], [0.47, 0.93], 0.011); }
    }
    // the dark intakes low on the dome
    for (const p of (end ? [[2.7, 3.15], [3.7, 4.4], [6.0, 6.35], [10.9, 11.5], [13.4, 13.9]] : [[7.4, 7.9], [9.2, 9.7], [11.2, 11.7], [12.9, 13.3]]) as Pt[]) for (const s of [1, -1]) crownPane(m, b, XB, s, "louvre", [p[0] - at, p[1] - at], [1.12, 1.33], 0.006);
    // the joints across the dome
    for (const d of end ? [5.6, 9.6, 12.5, 15.2] : [8.8, 11.6]) for (const s of [1, -1]) crownPane(m, b, XB, s, "louvre", [d - at, d - at + 0.025], [0.02, 1.32], 0.005);
  });
  const post = (d: number, z: number, h: number, r = 0.075): void => {
    m.rod("insulator", [X(d), F - 0.03, z], [X(d), F + h, z], r * 0.55, 6);
    for (let k = 0; k < 3; k++) { const y = F + 0.05 + (k * (h - 0.09)) / 2.5; m.rod("insulator", [X(d), y, z], [X(d), y + 0.035, z], r, 8); }
  };
  const pipe = (p: readonly Vec3[], r: number): void => { for (let i = 0; i + 1 < p.length; i++) m.rod("cableG", [X(p[i]![0]), p[i]![1], p[i]![2]], [X(p[i + 1]![0]), p[i + 1]![1], p[i + 1]![2]], r, 4); };
  /** A well's parapets from d0 to d1 and the hood's edge `h` at its end toward the dome. */
  const parapet = (d0: number, d1: number): void => { for (const s of [1, -1]) cube("parapet", d0, d1, WELL.S - 0.012, 4.05, ...side(s, 1.3, lower(3.95) + 0.004)); };
  if (end) {
    m.scope("roof well", () => parapet(to - WELL.end + WELL.ramp - 0.02, to - 0.004));
    m.scope("current gear", () => {
      const r = to - 0.12;
      louvreCase(m, X, r - 1.15, r, F - 0.03, 4.36, 1.16, 0.06);
      cube("roofE", r - 0.85, r - 0.3, 4.35, 4.42, -0.55, 0.55);
      post(r - 1.42, 0.62, 0.4, 0.13); post(r - 1.42, -0.62, 0.4, 0.13);
      cube("cableG", r - 1.56, r - 1.28, F + 0.39, F + 0.43, 0.5, 0.74); cube("cableG", r - 1.56, r - 1.28, F + 0.39, F + 0.43, -0.74, -0.5);
      // the surge arresters over the breaker ahead of the collector, the line to the case
      for (const z of [0.7, -0.7]) { post(to - 3.85, z, 0.32, 0.09); pipe([[to - 3.85, F + 0.32, z], [to - 3.3, F + 0.16, z], [r - 1.42, F + 0.2, z]], 0.018); }
      cube("roofE", to - 4.05, to - 3.45, F - 0.03, F + 0.13, -0.4, 0.4);
    });
  } else m.scope("roof wells", () => {
    parapet(0.004, WELL.middle - WELL.ramp + 0.02); parapet(to - WELL.middle + WELL.ramp - 0.02, to - 0.004);
    for (const [p, q] of [[0.22, 1.75], [2.0, 3.35], [to - 3.35, to - 2.0], [to - 1.75, to - 0.22]] as Pt[]) {
      louvreCase(m, X, p, q, F - 0.03, 4.3, 1.18, 0.22);
      cube("cableG", (p + q) / 2 - 0.3, (p + q) / 2 + 0.3, 4.29, 4.325, -0.42, 0.42);
    }
  });
  if (end) m.scope("cab fan", () => {
    // the round ventilator behind the cab, right of the crown seen from ahead (1739, 1858)
    const z = -Math.sign(X(0) - X(1)) * 0.59, ring = (r: number): Array<[number, number]> => ngon(14, r, 0, X(2.4), z);
    m.prism("roofE", ring(0.29), 4.2, 4.315); m.prism("louvre", ring(0.22), 4.3, 4.321);
  });
}

function underfloor(m: MeshBuilder, X: At, trucks: readonly number[]): void {
  const a = trucks[0]! + 1.95, b = trucks[1]! - 1.95, n = 7, w = (b - a) / n;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("cases", () => {
    for (let i = 0; i < n; i++) cube(i % 3 === 1 ? "caseGrey" : "caseDark", a + (i + 0.08) * w, a + (i + 0.92) * w, i % 2 ? 0.3 : 0.26, 0.43, -1.15, 1.15);
    // the case lids along the skirt under the lower deck
    for (const s of [1, -1]) for (let i = 0; i < n; i++) cube("caseDark", a + (i + 0.06) * w, a + (i + 0.94) * w, 0.47, 0.74, ...side(s, 1.3, BODY.W * 0.985 + 0.004));
  });
}

/** The gangway in an inner end's wall: its frame and door, the cable boxes and the jumpers either side. */
function endWall(m: MeshBuilder, X: At, d: number, out: number): void {
  const cube = (mat: string, k0: number, k1: number, y0: number, y1: number, z0: number, z1: number): void => { const p = X(d + out * k0), q = X(d + out * k1); block(m, mat, Math.min(p, q), Math.max(p, q), y0, y1, z0, z1); };
  cube("caseGrey", -0.02, 0.02, 1.26, 3.3, -0.5, 0.5);
  for (const s of [1, -1]) {
    cube("rubber", -0.02, 0.09, 1.2, 3.42, ...side(s, 0.5, 0.62));
    cube("caseDark", -0.02, 0.1, 1.3, 1.75, ...side(s, 0.85, 1.12)); cube("caseDark", -0.02, 0.1, 2.75, 3.2, ...side(s, 0.85, 1.12));
    const at = (k: number, y: number): Vec3 => [X(d + out * k), y, s * 0.98];
    m.rod("hose", at(0.08, 2.77), at(0.15, 2.25), 0.025, 6); m.rod("hose", at(0.15, 2.25), at(0.08, 1.73), 0.025, 6);
  }
  cube("rubber", -0.02, 0.09, 3.3, 3.42, -0.5, 0.5);
}

/** All a car carries besides the kit's own body and the cab: XB the place of d behind its body's front end. */
export function mi09Fittings(m: MeshBuilder, b: SliceBody, XB: At, layout: CarLayout, end: boolean, length: number, trucks: readonly number[]): void {
  const at = end ? JOIN : 0, X: At = (d) => XB(d - at), e = Math.sign(XB(0) - XB(1)), to = length + at;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideFittings(m, X, e, s, layout, end, to));
  m.scope("roof", () => roofFittings(m, b, XB, X, end, to));
  m.scope("end walls", () => { if (!end) endWall(m, X, 0, -1); endWall(m, X, to, 1); });
  m.scope("underfloor", () => underfloor(m, X, trucks.map((d) => d + at)));
}
