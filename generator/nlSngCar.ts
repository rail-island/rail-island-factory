// The NS SNG's cars behind the cab (nlSngFace.ts): the cab door, the paint's steps over the bogies, the
// class figures and emblems, the roof equipment and the bogies, from the photographs in
// assets/ns-sng/SOURCES.md. End cars are measured by d behind the tip, intermediate cars from their front joint.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring } from "./meshCore.ts";
import { extrude } from "./dieselParts.ts";
import { crownPane, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { CROWN, JOIN, REACH, emblem } from "./nlSngFace.ts";

type At = (d: number) => number;
/** An end car's joint behind the tip, and an intermediate car's length. */
const END_JOINT = 21.68 - REACH;
const MIDDLE_LENGTH = 16.2;

/** The side sill: the grey edge, the yellow line over it, the white band; both lines step up over the bogies. */
export const SILL = { bottom: 0.5, yellow: 0.675, white: 0.795, raised: 0.84, raisedWhite: 0.955, blue: 1.155 } as const;

/** Double doors (their middles; 1.58 m over the leaves), the tall windows and the short ones over the bogies. */
export const DOOR_W = 1.58;
export const END_DOORS: readonly number[] = [9.905, 16.725];
export const END_TALL: Pt[] = [[7.69, 8.71], [11.15, 12.37], [12.71, 13.94], [14.25, 15.5], [17.87, 19.12]];
export const END_SHORT: Pt[] = [[4.09, 5.34], [5.92, 7.08], [19.73, 20.87]];
const C = MIDDLE_LENGTH / 2;
export const MIDDLE_DOORS: readonly number[] = [C - 3.25, C + 3.25];
export const MIDDLE_TALL: Pt[] = [-5.02, -1.53, 0, 1.53, 5.02].map((k): Pt => [C + k - 0.6, C + k + 0.6]);
export const MIDDLE_SHORT: Pt[] = [-6.78, 6.78].map((k): Pt => [C + k - 0.59, C + k + 0.59]);

const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

// ---------------------------------------------------------------------------
// the sides

/** The low sill between two stations; an end marked open slopes up to the raised line over a bogie there. */
function lowSill(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d0: number, d1: number, up0: boolean, up1: boolean): void {
  // the slope, by distance from its lower end toward the bogie: the white's edge and the yellow's
  const top: Pt[] = [[0, SILL.white], [0.21, 0.83], [0.42, 0.894], [0.85, SILL.raisedWhite]];
  const foot: Pt[] = [[0.14, SILL.yellow], [0.32, 0.71], [0.64, SILL.raised]];
  const at = (k: Pt, first: boolean): Pt => [first ? d0 - k[0] : d1 + k[0], k[1]];
  const white: Pt[] = [...(up0 ? [...top].reverse().map((k) => at(k, true)) : [[d0, SILL.white] as Pt]), ...(up1 ? top.map((k) => at(k, false)) : [[d1, SILL.white] as Pt])];
  // white down to the line: a strip per span between its stations
  const strip = (mat: string, lower: readonly Pt[], y1: number, proud: number): void => {
    const tris: Pt[] = [];
    for (let i = 0; i + 1 < lower.length; i++) {
      const [p, q] = [lower[i]!, lower[i + 1]!];
      if (p[1] < y1 - 1e-6) tris.push(p, q, [p[0], y1]);
      if (q[1] < y1 - 1e-6) tris.push(q, [q[0], y1], [p[0], y1]);
    }
    sideDecal(m, b, Xb, s, mat, tris, proud);
  };
  strip("white", white, SILL.raisedWhite, 0.008);
  const yellow: Pt[] = [...(up0 ? [...foot].reverse().map((k) => at(k, true)) : [[d0, SILL.yellow] as Pt]), ...(up1 ? foot.map((k) => at(k, false)) : [[d1, SILL.yellow] as Pt])];
  strip("yellow", yellow, SILL.raised, 0.004);
}

/** Lettering centred at d on side s, thick as the photographs' figures. */
function letters(m: MeshBuilder, b: SliceBody, Xb: At, s: number, mat: string, text: string, d: number, y: number, h: number, w: number, stroke: number): void {
  const gap = h * 0.14, dir = Math.sign(Xb(0) - Xb(1));
  sideDecal(m, b, Xb, s, mat, strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false, stroke).map(([u, v]): Pt => [d - dir * s * u, v]), 0.007);
}
/** The first class's 1: a stem with its flag, no foot. */
function one(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d: number): void {
  const dir = Math.sign(Xb(0) - Xb(1)), stem: Pt[] = [[0, 2.55], [0.065, 2.55], [0.065, 2.885], [0, 2.885]], flag: Pt[] = [[0, 2.885], [-0.075, 2.835], [-0.075, 2.78], [0, 2.81]];
  sideDecal(m, b, Xb, s, "signWhite", [...fan(stem), ...fan(flag)].map(([u, v]): Pt => [d - dir * s * u, v]), 0.007);
}
function mark(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d: number): void {
  const dir = Math.sign(Xb(0) - Xb(1));
  sideDecal(m, b, Xb, s, "logoBlue", emblem(0.74).map(([u, v]): Pt => [d - dir * s * u, v + 0.978]), 0.012);
}

/** Behind the cab's joint: the window's dark field running to a point over the cab door, the white band under it, the door. */
function cabDoor(m: MeshBuilder, b: SliceBody, Xb: At, s: number): void {
  const t = (p: Pt): Pt => [p[0] - JOIN, p[1]];
  const put = (mat: string, poly: readonly Pt[], proud: number): void => sideDecal(m, b, Xb, s, mat, fan(poly.map(t)), proud);
  m.scope("window band", () => {
    // the white: from the joint up along the window's foot into the white line under the roof
    put("white", [[JOIN, 2.35], [2.98, 2.7], [3.62, 2.96], [3.95, 3.085], [4.22, 3.145], [4.5, 3.172], [JOIN, 3.172]], 0.003);
    put("black", [[JOIN, 2.49], [2.98, 2.835], [3.42, 3.03], [3.5, 3.075], [3.51, 3.12], [3.47, 3.15], [3.38, 3.163], [JOIN, 3.165]], 0.006);
  });
  const panel = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void => sidePanel(m, b, Xb, s, mat, d0 - JOIN, d1 - JOIN, y0, y1, proud, depth);
  m.scope("cab door", () => {
    // the door's window low into the blue, its rubber wider
    panel("rubber", 2.56, 2.99, 2.29, 3.1, 0.01, 0.02);
    panel("glass", 2.6, 2.95, 2.33, 3.06, 0.014, 0.004);
    // two long pale rails in dark slots either side, two handle wells, the step's well in the white
    for (const d of [2.4, 3.165]) {
      panel("black", d - 0.045, d + 0.045, 1.11, 2.72, 0.009, 0.02);
      m.rod("handrail", [Xb(d - JOIN), 1.15, s * (b.w(0) + 0.004)], [Xb(d - JOIN), 2.66, s * (b.w(0) * b.lean + 0.012)], 0.022, 6);
    }
    for (const y of [1.45, 1.98]) { panel("black", 2.57, 2.72, y, y + 0.17, 0.009, 0.02); panel("handrail", 2.57, 2.72, y + 0.12, y + 0.145, 0.016, 0.01); }
    panel("black", 2.57, 3.01, 0.94, 1.135, 0.009, 0.02);
    panel("recess", 2.6, 2.98, 0.965, 1.11, 0.012, 0.01);
    for (const [d0, d1, y0, y1] of [[2.56, 2.575, 1.28, 2.29], [2.985, 3.0, 1.28, 2.29], [2.575, 2.985, 1.28, 1.295]] as const) panel("seamBlue", d0, d1, y0, y1, 0.007, 0.01);
  });
  // the yellow step over the bogie's rear axle (2340, 2302)
  m.scope("bogie step", () => panel("yellow", 5.5, 6.35, 0.8, 0.9, 0.022, 0.05));
  m.scope("cab joint", () => panel("rubber", JOIN + 0.002, JOIN + 0.016, 0.85, 3.32, 0.017, 0.02));
}

/** The paint and the signs of one side. */
export function sidePaint(m: MeshBuilder, b: SliceBody, X: At, end: boolean, s: number, number: string): void {
  // d from the body's own front end
  const from = end ? JOIN : 0.25, L = (d: number): number => d - from;
  const doors = end ? END_DOORS : MIDDLE_DOORS, h = DOOR_W / 2;
  const first = end ? 7.44 : 2.33, last = (end ? END_JOINT : MIDDLE_LENGTH) - 2.33;
  m.scope("sill", () => {
    lowSill(m, b, X, s, L(first), L(doors[0]! - h), true, false);
    lowSill(m, b, X, s, L(doors[0]! + h), L(doors[1]! - h), false, false);
    lowSill(m, b, X, s, L(doors[1]! + h), L(last), false, true);
  });
  m.scope("figures", () => {
    for (const [d, t] of end ? [[7.385, "1"], [12.54, "2"], [19.42, "2"]] as const : [[C - 5.9, "2"], [C + 5.9, "2"]] as const) t === "1" ? one(m, b, X, s, L(d)) : letters(m, b, X, s, "signWhite", t, L(d), 2.56, 0.32, 0.17, 0.055);
    if (end) sideDecal(m, b, X, s, "signWhite", fan(rect(L(4.05), L(8.74), 2.945, 2.995)), 0.007);
  });
  m.scope("emblem", () => mark(m, b, X, s, L(end ? 13.3 : C)));
  if (!end) return;
  m.scope("number", () => letters(m, b, X, s, "logoBlue", number, L(3.5), 0.99, 0.085, 0.052, 0.014));
  cabDoor(m, b, X, s);
}

// ---------------------------------------------------------------------------
// the roof

export function roof(m: MeshBuilder, b: SliceBody, X: At, end: boolean): void {
  const from = end ? JOIN : 0.25, Xt: At = (d) => X(d - from), joint = end ? END_JOINT : MIDDLE_LENGTH;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(Xt(d0), Xt(d1)), Math.max(Xt(d0), Xt(d1)), y0, y1, z0, z1);
  const foot = CROWN - 0.12;
  /** A cover with chamfered sides whose top runs from y0 to y1, louvres along its sides, seams across it. */
  const cover = (d0: number, d1: number, y0: number, y1: number, hw: number, louvres: number, ends = 0.18): void => {
    const [xa, xb, ya, yb] = Xt(d0) < Xt(d1) ? [Xt(d0), Xt(d1), y0, y1] : [Xt(d1), Xt(d0), y1, y0];
    const ring = (y: number, k: number): Ring => [[-hw + k, foot], [hw - k, foot], [hw - k, y - 0.09], [hw - 0.13 - k, y], [-hw + 0.13 + k, y], [-hw + k, y - 0.09]];
    // sloping ends
    m.sweep("equip", "x", ring(CROWN + 0.02 + 0.09, 0.05), xa, ring(ya, 0), xa + ends);
    m.sweep("equip", "x", ring(ya, 0), xa + ends, ring(yb, 0), xb - ends, false);
    m.sweep("equip", "x", ring(yb, 0), xb - ends, ring(CROWN + 0.02 + 0.09, 0.05), xb);
    const w = (d1 - d0 - 2 * ends - 0.1) / Math.max(1, louvres);
    for (let i = 0; i < louvres; i++) {
      const a = d0 + ends + 0.05 + i * w, y = y0 + ((y1 - y0) * (a + w / 2 - d0)) / (d1 - d0);
      for (const s of [1, -1]) {
        const [xc, xd] = [Xt(a + 0.05), Xt(a + w - 0.05)], [u0, u1] = [foot + 0.1, Math.min(y, y0, y1) - 0.12], z = s * (hw + 0.006);
        m.facets("grille", [[xc, u0, z], [xd, u0, z], [xd, u1, z], [xc, u0, z], [xd, u1, z], [xc, u1, z]], [0, 0, s]);
      }
    }
    const n = Math.max(1, Math.round((d1 - d0) / 1.6));
    for (let i = 1; i < n; i++) { const d = d0 + ((d1 - d0) * i) / n, y = y0 + ((y1 - y0) * (d - d0 - ends)) / (d1 - d0 - 2 * ends); cube("grille", d - 0.012, d + 0.012, y - 0.05, y + 0.006, -hw + 0.14, hw - 0.14); }
  };
  const fanAt = (d: number, y: number, r: number): void => { m.prism("grille", ngon(14, r, 0, Xt(d), 0), y - 0.05, y + 0.014); m.prism("equip", ngon(8, r * 0.3, 0, Xt(d), 0), y, y + 0.03); };
  const post = (d: number, z: number, h: number): void => {
    m.rod("insulator", [Xt(d), CROWN - 0.1, z], [Xt(d), CROWN + h, z], 0.035, 6);
    for (let k = 0; k < 2; k++) m.rod("insulator", [Xt(d), CROWN + 0.07 + k * 0.09, z], [Xt(d), CROWN + 0.1 + k * 0.09, z], 0.07, 6);
  };
  const line = (d0: number, d1: number, z: number, y: number): void => m.rod("equip", [Xt(d0), y, z], [Xt(d1), y, z], 0.016, 6);
  m.scope("roof seams", () => {
    // the long joint where the upper panels start, their cross joints, the vent behind the cab
    const l = joint - from - 0.25;
    for (const s of [1, -1]) {
      crownPane(m, b, X, s, "seamBlue", [end ? 0.02 : 0.01, l - 0.01], [1.352, 1.364], 0.003);
      for (const d of end ? [4.0, 6.6, 13.2] : [4.2, 12.0]) crownPane(m, b, X, s, "seamBlue", [d - from, d - from + 0.014], [0.95, 1.352], 0.003);
      if (end) for (let i = 0; i < 9; i++) crownPane(m, b, X, s, "grille", [4.2 - from + i * 0.12, 4.27 - from + i * 0.12], [1.19, 1.315], 0.004);
    }
  });
  m.scope("roof equipment", () => {
    if (end) {
      // the low box over the cab, the two horns behind it
      cube("equipDark", 2.0, 3.1, 3.7, 3.965, -0.6, 0.6);
      cube("equipDark", 2.45, 2.7, CROWN - 0.05, 4.02, -0.95, -0.7); cube("equipDark", 2.45, 2.7, CROWN - 0.05, 4.02, 0.7, 0.95);
      for (const s of [1, -1]) for (const [z, r] of [[0.92, 0.1], [0.7, 0.125]] as const) {
        const bell = (q: number): Ring => ngon(12, q, 0, s * z, 4.08);
        // the horn: a bell opening toward the front
        const [xa, xb] = [Xt(2.72), Xt(2.4)];
        if (xa < xb) m.sweep("horn", "x", bell(r * 0.45), xa, bell(r), xb); else m.sweep("horn", "x", bell(r), xb, bell(r * 0.45), xa);
      }
      cover(3.2, 6.35, 4.1, 4.24, 0.92, 5); fanAt(5.4, 4.2, 0.3);
      cover(6.6, 8.15, 4.12, 4.12, 0.8, 2);
      cube("equipDark", 8.4, 9.0, CROWN - 0.1, 4.02, -0.55, 0.55);
      cover(9.25, 11.3, 4.08, 4.05, 0.85, 3);
      cover(11.6, 15.3, 4.03, 4.0, 0.9, 6); for (const d of [12.6, 14.3]) fanAt(d, 4.02, 0.32);
      cube("equipDark", 15.7, 16.9, CROWN - 0.1, 3.99, -0.5, 0.5);
      for (const z of [0.4, -0.4]) { post(15.55, z, 0.25); post(17.35, z, 0.25); line(15.55, 17.35, z, CROWN + 0.26); }
      return;
    }
    const L = joint;
    cube("equipDark", 0.9, 1.5, CROWN - 0.1, 4.0, -0.5, 0.5);
    cover(1.75, 4.1, 4.12, 4.12, 0.9, 3);
    cover(4.4, 8.3, 4.06, 4.06, 0.9, 6); for (const d of [5.5, 7.2]) fanAt(d, 4.06, 0.32);
    cover(8.7, 10.9, 4.02, 4.02, 0.8, 3);
    cube("equipDark", 11.4, 12.3, CROWN - 0.1, 4.0, -0.45, 0.45);
    for (const z of [0.4, -0.4]) { post(12.9, z, 0.25); post(L - 1.0, z, 0.25); line(12.9, L - 1.0, z, CROWN + 0.26); }
  });
}

/** The boxes under the low floor between the bogies, and the sanded gap behind the cab. */
export function underfloor(m: MeshBuilder, X: At, end: boolean): void {
  const from = end ? JOIN : 0.25;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, hw: number): void => block(m, mat, Math.min(X(d0 - from), X(d1 - from)), Math.max(X(d0 - from), X(d1 - from)), y0, y1, -hw, hw);
  const boxes: ReadonlyArray<readonly [number, number, number]> = end ? [[7.7, 8.9, 0.3], [9.2, 10.4, 0.27], [10.7, 12.9, 0.33], [13.2, 14.0, 0.28], [14.4, 16.9, 0.32], [17.2, 18.6, 0.3]] : [[2.9, 4.2, 0.3], [4.5, 6.9, 0.32], [7.2, 8.1, 0.28], [8.4, 10.6, 0.33], [10.9, 13.3, 0.3]];
  for (const [d0, d1, y] of boxes) cube("under", d0, d1, y, 0.52, 1.24);
  // the bogie bays are dark inside: their roof stands on the wheels' tops
  if (end) cube("under", JOIN + 0.05, 3.1, 0.55, 0.835, 1.2);
}

// ---------------------------------------------------------------------------
// the bogies: 2.63 m between the axles, 850 mm wheels

export const WHEELBASE = 2.63;
export const WHEEL_R = 0.425;
const HALF = WHEELBASE / 2;
const AY = WHEEL_R; // the sixteen-sided wheels stand on a corner

function wheelset(m: MeshBuilder, x: number, discs: boolean): void {
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.08, 0, x, AY);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(16, WHEEL_R, 0, x, AY), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(12, WHEEL_R * 0.8, 0, x, AY), side(s, 0.8, 0.818));
      if (discs) extrude(m, "spring", "z", ngon(12, 0.29, 0, x, AY), side(s, 0.3, 0.4));
    }
  });
}
/** The axle box at x, its guiding arm toward `k`, the coil on it under the frame's end, the damper outside. */
function axleBox(m: MeshBuilder, x: number, s: number, k: number): void {
  m.scope("axle box", () => {
    extrude(m, "bogieLight", "z", ngon(8, 0.18, 0, x, AY), side(s, 0.862, 1.13));
    extrude(m, "bogie", "z", ngon(6, 0.11, 0, x, AY), side(s, 1.13, 1.19));
    const arm: Array<[number, number]> = [[x + k * 0.1, AY - 0.12], [x + k * 0.1, AY + 0.1], [x + k * 0.72, 0.5], [x + k * 0.72, 0.34]];
    extrude(m, "bogieLight", "z", k < 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.93, 1.09));
    m.prism("spring", ngon(8, 0.13, 0, x, s * 1.01), AY + 0.14, 0.74, false);
    const xd = x - k * 0.27;
    m.rod("damper", [xd, 0.3, s * 1.17], [xd, 0.72, s * 1.17], 0.042, 6);
    block(m, "bogieLight", Math.min(x, xd - k * 0.05), Math.max(x, xd - k * 0.05), 0.26, 0.34, ...side(s, 1.0, 1.22));
  });
}
const TOP = 0.79;
/** The frame's side beam from its middle to its end: high over the axle, dropped between the axles. */
const BEAM: ReadonlyArray<readonly [number, number]> = [[0, 0.6], [0.42, 0.6], [0.72, TOP], [HALF + 0.4, TOP], [HALF + 0.4, TOP - 0.16], [HALF - 0.24, TOP - 0.2], [0.56, 0.27], [0, 0.27]];
function airSpring(m: MeshBuilder, x: number, s: number): void {
  m.scope("air spring", () => {
    const at = (q: number): Ring => ngon(12, q, 0, x, s * 0.98);
    m.loft("rubber", at(0.22), 0.59, at(0.27), 0.67, false);
    m.loft("rubber", at(0.27), 0.67, at(0.23), 0.75, false);
    m.prism("spring", at(0.26), 0.75, SILL.raised - 0.004);
  });
}
function beam(m: MeshBuilder, xc: number, s: number, k: number): void {
  const p = BEAM.map((q): [number, number] => [xc + k * q[0], q[1]]);
  extrude(m, "bogie", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.9, 1.12));
}
/** One axle's half of the side gear: the brake's calliper, the sand pipe, the cable, the rail guard. */
function halfGear(m: MeshBuilder, xc: number, s: number, k: number): void {
  const ax = xc + k * HALF;
  axleBox(m, ax, s, -k);
  block(m, "equipDark", ax - k * 0.62 - 0.08, ax - k * 0.62 + 0.08, 0.28, 0.6, ...side(s, 0.5, 0.89));
  m.rod("cable", [ax + k * 0.12, TOP - 0.03, s * 1.14], [ax + k * 0.24, 0.54, s * 1.2], 0.016, 5, false);
  m.rod("cable", [ax + k * 0.24, 0.54, s * 1.2], [ax + k * 0.08, 0.42, s * 1.2], 0.016, 5, false);
  block(m, "bogie", ax + k * 0.44 - 0.04, ax + k * 0.44 + 0.04, 0.16, TOP - 0.1, ...side(s, 0.7, 0.92));
}

function bogie(m: MeshBuilder, xc: number, motors: boolean): void {
  for (const k of [-1, 1]) wheelset(m, xc + k * HALF, !motors);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) { beam(m, xc, s, k); halfGear(m, xc, s, k); }
      // the magnetic rail brake between the wheels on its hangers
      block(m, "equipDark", xc - 0.55, xc + 0.55, 0.07, 0.18, ...side(s, 0.68, 0.8));
      for (const x of [-0.44, 0.38]) block(m, "bogie", xc + x, xc + x + 0.06, 0.18, 0.29, ...side(s, 0.7, 0.93));
      // the long yaw damper leaning over the frame (2340, 2324), the upright one at the middle
      m.rod("damper", [xc - 0.75, 0.74, s * 1.22], [xc + 0.1, 0.64, s * 1.22], 0.055, 8);
      m.rod("steel", [xc + 0.1, 0.64, s * 1.22], [xc + 0.55, 0.585, s * 1.22], 0.03, 8);
      block(m, "bogieLight", xc + 0.5, xc + 0.62, 0.4, 0.66, ...side(s, 1.1, 1.27));
      block(m, "bogieLight", xc - 0.83, xc - 0.7, 0.62, SILL.raised - 0.006, ...side(s, 1.1, 1.27));
      for (const x of motors ? [-0.1] : [-0.44, 0.44]) airSpring(m, xc + x, s);
    }
    // the bolster and the motors fill the frame: no daylight under the floor
    block(m, "equipDark", xc - 0.8, xc + 0.8, 0.45, 0.8, -0.62, 0.62);
    for (const x of [-0.3, 0.3]) block(m, "bogie", xc + x - 0.13, xc + x + 0.13, 0.29, 0.56, -0.9, 0.9);
    for (const k of [-1, 1]) block(m, "bogie", xc + k * (HALF + 0.34) - 0.05, xc + k * (HALF + 0.34) + 0.05, TOP - 0.15, TOP - 0.02, -0.9, 0.9);
  });
  if (motors) m.scope("motors", () => { for (const k of [-1, 1]) { const c = ngon(10, 0.24, 0, xc + k * (HALF - 0.4), 0.47); m.sweep("equipDark", "z", c, -0.5, c, 0.5); } });
}
/** The end car's motor bogie behind the cab. */
export function motorBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, true); }
/** The Jacobs bogie under a joint, two air springs a side. */
export function jointBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, false); }
/** A lone car's half of the joint's bogie: one axle at x, `k` the direction to the joint, the frame ending under the car's own end. */
export function loneAxle(m: MeshBuilder, x: number, k: number): void {
  const xc = x + k * HALF, end = HALF - 1.02;
  wheelset(m, x, true);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const cut: Array<[number, number]> = [[end, 0.6], [0.42, 0.6], [0.72, TOP], [HALF + 0.4, TOP], [HALF + 0.4, TOP - 0.16], [HALF - 0.24, TOP - 0.2], [0.56, 0.27], [end, 0.27]];
      const p = cut.map((q): [number, number] => [xc - k * q[0], q[1]]);
      extrude(m, "bogie", "z", k > 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.9, 1.12));
      halfGear(m, xc, s, -k);
      airSpring(m, xc - k * (end + 0.24), s);
      block(m, "equipDark", Math.min(xc - k * end, xc - k * 0.55), Math.max(xc - k * end, xc - k * 0.55), 0.07, 0.18, ...side(s, 0.68, 0.8));
      block(m, "bogie", xc - k * 0.42 - 0.03, xc - k * 0.42 + 0.03, 0.18, 0.29, ...side(s, 0.7, 0.93));
    }
    block(m, "equipDark", Math.min(xc - k * (end + 0.01), xc - k * 0.8), Math.max(xc - k * (end + 0.01), xc - k * 0.8), 0.45, 0.8, -0.62, 0.62);
    block(m, "bogie", Math.min(xc - k * (end + 0.02), xc - k * 0.5), Math.max(xc - k * (end + 0.02), xc - k * 0.5), 0.29, 0.56, -0.9, 0.9);
    block(m, "bogie", x - k * 0.34 - 0.05, x - k * 0.34 + 0.05, TOP - 0.15, TOP - 0.02, -0.9, 0.9);
  });
}
