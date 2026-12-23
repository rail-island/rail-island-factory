// The cab end of the MAV MDmot and its driving trailer Btx (mavMdmot.ts), read from photographs
// (assets/mav-mdmot/SOURCES.md): two large flat windscreens meeting in a slight vee over a gently
// bowed front, an inset yellow panel in a raised bead with a raised box of two round lamps on each
// side of the lettered number plate, the big square headlight set into a high smooth roof dome,
// and below it the buffer beam with its side boxes, corner steps and the wide plough.
//
// Cameras of MDmot 3038, 3040, 3021, MDa 3017 and Btx 039, 009 solved from the buffers, wheels,
// windows and doors, 2-3 px rms. Metres, d behind the buffer faces, lat from the centre line, viewer's
// right positive, y over the rail:
//   front d 0.72 on the centre line, 0.97 at lat 1.32; leaning back to 0.85 at the gutter (y 3.10)
//   windscreens lat 0.044..1.32, y 2.27..3.08; cab side window d 1.13..1.94, its post at a third
//   yellow panel lat +-1.31, y 1.277..1.908; bead 5 cm outside it, down to y 1.30 at the corners
//   lamps y 1.555, r 0.12: head lamp lat 0.76, tail lamp lat 1.04, in a box lat 0.60..1.23, y 1.40..1.71
//   number plate +-0.485, y 1.48..1.69; headlight box +-0.25, y 3.34..3.78 (0.11 m lower on the Btx)
//   crown 4.00 m (Btx 3.85), reached 2.7 m back; buffers +-0.875 at y 1.045
//   beam y 0.87..1.17; corner steps to y 0.50; plough foot y 0.16, +-0.98, +-1.20 at y 0.45

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { CabNose, inRoundRect, type NoseLayer, type NoseQuery, type NoseSpec, type Pt } from "./cabNose.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

type P3 = [number, number, number];

/** Half the body's width, the gutter's height, and how far behind the buffers the cab and the dome meet the body. */
export const HALF_W = 1.425, GUTTER = 3.1, CAB_JOIN = 1.165, DOME_JOIN = 2.72;
/** The body's foot: the motor car's, under its grey sill, and the trailers' red one. */
export const SOLE = 1.0, TRAILER_SOLE = 1.03;
export const BUFFER_Y = 1.045;

/** The roof's half width by height over the gutter: the motor car's, and the trailers' lower one. */
export const MOTOR_ROOF: Pt[] = [[GUTTER, HALF_W], [3.24, 1.415], [3.36, 1.375], [3.48, 1.29], [3.6, 1.155], [3.7, 0.985], [3.8, 0.77], [3.88, 0.56], [3.95, 0.32], [4.0, 0.02]];
export const TRAILER_ROOF: Pt[] = [[GUTTER, HALF_W], [3.22, 1.415], [3.33, 1.37], [3.44, 1.29], [3.54, 1.17], [3.63, 1.02], [3.71, 0.82], [3.78, 0.58], [3.82, 0.35], [3.85, 0.02]];

/** What differs between the two cabs. */
export interface MdmotCabSpec {
  /** +1 the +X end. */
  e: number;
  /** |x| of the buffer faces. */
  tip: number;
  /** The driving trailer Btx (else the motor car). */
  btx: boolean;
}

const FACE: Pt[] = [[SOLE, 0.735], [1.2, 0.72], [2.24, 0.72], [GUTTER, 0.85]];
const BOW: Pt[] = [[SOLE, 0.3], [1.3, 0.28], [1.95, 0.25], [GUTTER, 0.2]];
const DOME_MOTOR: Pt[] = [[GUTTER, 0.83], [3.24, 0.87], [3.36, 0.94], [3.48, 1.02], [3.6, 1.11], [3.7, 1.22], [3.8, 1.4], [3.88, 1.64], [3.95, 2.0], [4.0, 2.7]];
const DOME_BTX: Pt[] = [[GUTTER, 0.83], [3.22, 0.87], [3.33, 0.95], [3.44, 1.05], [3.54, 1.16], [3.63, 1.32], [3.71, 1.54], [3.78, 1.86], [3.82, 2.2], [3.85, 2.7]];
const CORNER_R = 0.11;
const FLAT_A = HALF_W - CORNER_R;

const at = (t: readonly Pt[], y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) if (y <= t[i]![0]) return t[i - 1]![1] + ((y - t[i - 1]![0]) / (t[i]![0] - t[i - 1]![0])) * (t[i]![1] - t[i - 1]![1]);
  return t[t.length - 1]![1];
};

/** The front in plan: two flat halves meeting in a slight vee on the centre line, as the windscreens do (the bow's parabola straightened). */
function vee(lat: number, y: number, d: number): number {
  if (lat >= FLAT_A) return d;
  const t = lat / FLAT_A;
  return d + at(BOW, y) * (t - t * t);
}

const screen = (q: NoseQuery, k: number, g: number) => Math.abs(q.u) < 1.7 && inRoundRect(q.lat * k, q.y, 0.682, 2.675, 0.638 - g, 0.405 - g, 0.1 - g / 2);

function layers(btx: boolean): NoseLayer[] {
  return [
    ...(btx ? [] : [{ mat: "sill", where: { y: [0, 1.15] as const }, inside: (q: NoseQuery) => q.y <= 1.148 }]),
    { mat: "facePanel", name: "lamp panel", where: { face: true, y: [1.2, 1.95] }, inside: (q) => inRoundRect(q.lat, q.y, 0, 1.5925, 1.31, 0.3155, 0.07) },
    ...[-1, 1].flatMap((k): NoseLayer[] => [
      { mat: "rubber", name: "windscreens", where: { face: true, y: [2.2, 3.1] }, inside: (q) => screen(q, k, 0) },
      { mat: "cabGlass", name: "windscreens", where: { face: true, y: [2.2, 3.1] }, inside: (q) => screen(q, k, 0.022) },
    ]),
  ];
}

/** The painted front and cab sides (also the distant model's end). */
export function cabSpec(s: MdmotCabSpec): NoseSpec {
  return {
    e: s.e, xTip: s.tip, dJoin: CAB_JOIN, dSide: CAB_JOIN - 0.002, profile: FACE, half: [[SOLE, HALF_W], [GUTTER, HALF_W]], corner: [[SOLE, CORNER_R], [GUTTER, CORNER_R]],
    bulge: BOW, reshape: vee, rows: [s.btx ? TRAILER_SOLE : SOLE, 1.2, 2.24, GUTTER], base: "red", layers: layers(s.btx), cols: [1, 4, 1, 1], tolerance: 0.01, capTop: "red", capBottom: "beam",
  };
}

/** The roof's dome over the cab. */
export function domeSpec(s: MdmotCabSpec): NoseSpec {
  const half = s.btx ? TRAILER_ROOF : MOTOR_ROOF;
  const crown = half[half.length - 1]![0];
  return {
    e: s.e, xTip: s.tip, dJoin: DOME_JOIN, dSide: 1.7, profile: s.btx ? DOME_BTX : DOME_MOTOR, half,
    corner: [[GUTTER, 0.16], [3.36, 0.5], [3.6, 0.8], [crown, 0.02]], cornerDepth: [[GUTTER, 0.16], [3.36, 0.22], [3.6, 0.28], [3.8, 0.24], [crown, 0.01]],
    bulge: [[GUTTER, 0.23], [3.6, 0.18], [crown, 0.0]], rows: half.map(([y]) => y), base: "roof", layers: [], cols: [3, 4, 1, 1], capBottom: "roof",
  };
}

/** Model points of an end: d behind the buffer faces, y, lat viewer's right positive. */
export class EndFrame {
  constructor(readonly m: MeshBuilder, readonly e: number, readonly tip: number) {}
  X(d: number): number { return this.e * (this.tip - d); }
  p(d: number, y: number, lat: number): P3 { return [this.X(d), y, -this.e * lat]; }
  /** A ring of (lat, y) swept from depth d0 to d1 (another ring there). */
  bar(mat: string, d0: number, d1: number, ring: Ring, ring2: Ring = ring, caps = true): void {
    const z = (r: Ring): Ring => r.map(([lat, y]) => [-this.e * lat, y]);
    const [a, b] = [this.X(d0), this.X(d1)];
    if (a < b) this.m.sweep(mat, "x", z(ring), a, z(ring2), b, caps);
    else this.m.sweep(mat, "x", z(ring2), b, z(ring), a, caps);
  }
  /** A box: depths, heights, laterals. */
  box(mat: string, d0: number, d1: number, y0: number, y1: number, l0: number, l1: number): void {
    this.bar(mat, d0, d1, [[l0, y0], [l1, y0], [l1, y1], [l0, y1]]);
  }
  rod(mat: string, a: P3, b: P3, r: number, n = 6, ends = true): void { this.m.rod(mat, this.p(...a), this.p(...b), r, n, ends); }
  /** A bent pipe of straight pieces. */
  pipe(mat: string, pts: P3[], r: number, n = 5): void { for (let i = 0; i + 1 < pts.length; i++) this.rod(mat, pts[i]!, pts[i + 1]!, r, n); }
  /** A polygon of (d, y) in a vertical plane along the car, from lat l0 to l1. */
  gusset(mat: string, poly: Ring, l0: number, l1: number): void {
    const r = poly.map(([d, y]): [number, number] => [this.X(d), y]);
    const [a, b] = [-this.e * l0, -this.e * l1].sort((p, q) => p - q) as [number, number];
    this.m.sweep(mat, "z", r, a, r, b);
  }
  /** Lettering in the upright plane at depth d, its left edge at lat. */
  text(mat: string, s: string, lat: number, y: number, h: number, w: number, stroke: number, d: number): void {
    this.m.facets(mat, strokeText(s, lat, y, h, w, stroke * 1.25, false, stroke).map(([u, v]) => this.p(d, v, u)), [this.e, 0, 0]);
  }
}

const round = (n: number, r: number, lat: number, y: number): Ring => ngon(n, r, Math.PI / n, lat, y);
const roundBox = (l0: number, l1: number, y0: number, y1: number, r: number, n = 2): Ring => {
  const c: Array<[number, number, number]> = [[l1 - r, y0 + r, -Math.PI / 2], [l1 - r, y1 - r, 0], [l0 + r, y1 - r, Math.PI / 2], [l0 + r, y0 + r, Math.PI]];
  return c.flatMap(([x, y, a]) => Array.from({ length: n + 1 }, (_, k): [number, number] => [x + r * Math.cos(a + (k / n) * (Math.PI / 2)), y + r * Math.sin(a + (k / n) * (Math.PI / 2))]));
};

/** A strip on the skin between two points, cut finely enough to follow it. */
function strip(n: CabNose, mat: string, a: Pt, b: Pt, w: number, proud: number): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const k = Math.max(1, Math.ceil(len / 0.44)), [nx, ny] = [(-(b[1] - a[1]) / len) * (w / 2), ((b[0] - a[0]) / len) * (w / 2)];
  const q = (t: number, s: number): Pt => [a[0] + (b[0] - a[0]) * t + s * nx, a[1] + (b[1] - a[1]) * t + s * ny];
  const tris: Pt[] = [];
  for (let i = 0; i < k; i++) {
    const [t, u] = [i / k, (i + 1) / k];
    tris.push(q(t, -1), q(u, -1), q(u, 1), q(t, -1), q(u, 1), q(t, 1));
  }
  n.decal(mat, tris, proud);
}

/** The cab above the floor: skin, dome, lamps, number plate, wipers, headlight, horns, mirrors. */
export function mdmotCab(m: MeshBuilder, s: MdmotCabSpec): void {
  const f = new EndFrame(m, s.e, s.tip);
  const n = new CabNose(m, cabSpec(s));
  // MDmot 3038 has its bead, gutter, handrails and step edges picked out in yellow; Btx 039 has not
  const trim = s.btx ? "redDark" : "trim";
  n.draw();
  m.scope("dome", () => new CabNose(m, domeSpec(s)).draw());
  m.scope("bead", () => {
    const B: Pt[] = [[-1.385, 1.3], [-1.385, 1.9], [-1.34, 1.955], [0, 1.955], [1.34, 1.955], [1.385, 1.9], [1.385, 1.3]];
    for (let i = 0; i + 1 < B.length; i++) strip(n, trim, B[i]!, B[i + 1]!, 0.026, 0.005);
  });
  m.scope("gutter", () => {
    const g = [-1.41, -1.36, -1.25, 0, 1.25, 1.36, 1.41];
    for (let i = 0; i + 1 < g.length; i++) strip(n, s.btx ? "seamRed" : "trim", [g[i]!, 3.088], [g[i + 1]!, 3.088], 0.022, 0.008);
  });
  for (const [i, k] of [-1, 1].entries()) m.scope(`lamp box ${i + 1}`, () => {
    const L = (a: number, b: number): [number, number] => (k > 0 ? [a, b] : [-b, -a]);
    m.scope("housing", () => {
      f.bar("facePanel", 0.695, 0.95, roundBox(...L(0.61, 1.22), 1.41, 1.7, 0.045));
      // the box's raised rim, and the bracket of the tail signal under it
      f.bar("lampRim", 0.72, 0.745, roundBox(...L(0.59, 1.24), 1.39, 1.72, 0.05));
      f.box("lampRim", 0.7, 0.75, 1.345, 1.395, ...L(0.89, 0.96));
    });
    for (const [lat, lens] of [[0.76, "lampWhite"], [1.04, "lampRed"]] as const) m.scope(lens === "lampRed" ? "tail lamp" : "head lamp", () => {
      f.bar("ring", 0.665, 0.7, round(12, 0.122, k * lat, 1.555), round(12, 0.13, k * lat, 1.555));
      f.bar(lens, 0.655, 0.668, round(12, 0.094, k * lat, 1.555), round(12, 0.1, k * lat, 1.555));
    });
  });
  m.scope("number plate", () => {
    f.box("plate", 0.708, 0.8, 1.48, 1.69, -0.485, 0.485);
    const [a, b, c] = s.btx ? ["Btx", "", "039"] : ["MD", "mot", "3038"];
    const [h, w, k] = [0.145, s.btx ? 0.104 : 0.08, s.btx ? 0.024 : 0.022], [hs, ws] = [0.145, 0.058];
    const wide = (t: string, ww: number) => (t ? strokeWidth(t, ww, k * 1.25) : 0);
    const gap = 0.055;
    let u = -(wide(a!, w) + (b ? 0.018 + wide(b, ws) : 0) + gap + wide(c!, w)) / 2;
    f.text("marking", a!, u, 1.512, h, w, k, 0.702);
    u += wide(a!, w);
    if (b) { u += 0.018; f.text("marking", b, u, 1.512, hs, ws, 0.018, 0.702); u += wide(b, ws); }
    f.text("marking", c!, u + gap, 1.512, h, w, k, 0.702);
  });
  if (!s.btx) m.scope("lettering", () => {
    const w = strokeWidth("MAV", 0.085, 0.03);
    n.decal("plate", strokeText("MAV", -w / 2, 1.325, 0.1, 0.085, 0.03, false, 0.018) as Pt[], 0.012);
    n.decal("plate", [[-0.012, 1.437], [0.012, 1.437], [0.032, 1.463], [-0.012, 1.437], [0.032, 1.463], [0.006, 1.463]], 0.012);
  });
  m.scope("grab rail", () => {
    f.pipe(trim, [[0.79, 2.34, 0], [0.73, 2.38, 0], [0.79, 2.98, 0], [0.86, 3.02, 0]], 0.013);
  });
  for (const k of [-1, 1]) m.scope("wiper", () => {
    // the pivot's hood over the pane, the arm and its blade parked toward the viewer's left
    f.bar("black", 0.79, 1.0, [[k * 0.79 - 0.12, 3.105], [k * 0.79 + 0.12, 3.105], [k * 0.79 + 0.03, 3.205], [k * 0.79 - 0.03, 3.205]]);
    const D = (lat: number, y: number, out: number) => { const q = n.frameAt(lat, y); return [s.tip - s.e * q.p[0] - out, y, lat] as P3; };
    // (the Btx's toward the right)
    const t = s.btx ? -1 : 1, e1 = k * 0.79 - t * 0.25;
    f.rod("black", [0.775, 3.15, k * 0.79], D(e1, 2.76, 0.035), 0.012, 5);
    f.rod("black", [0.775, 3.15, k * 0.79 - t * 0.05], D(e1 + t * 0.03, 2.8, 0.03), 0.007, 4);
    f.rod("black", D(e1 + t * 0.05, 2.94, 0.022), D(e1 - t * 0.02, 2.5, 0.022), 0.01, 4);
  });
  for (const k of [-1, 1]) m.scope("mirror", () => {
    const [l0, l1] = k > 0 ? [1.45, 1.53] : [-1.53, -1.45];
    f.bar("black", 1.13, 1.2, roundBox(l0 as number, l1 as number, 2.5, 2.83, 0.02, 1));
    f.rod("black", [1.17, 2.45, k * 1.42], [1.17, 2.52, k * 1.49], 0.012, 4);
    f.rod("black", [1.17, 2.88, k * 1.42], [1.17, 2.81, k * 1.49], 0.012, 4);
  });
  const dy = s.btx ? -0.11 : 0;
  m.scope("dome rails", () => {
    for (const k of [-1, 1]) f.pipe("black", [[1.0, 3.3, k * 0.45], [0.9, 3.3, k * 0.47], [0.93, 3.3, k * 0.75], [1.04, 3.3, k * 0.77]], 0.011, 4);
  });
  m.scope("top lamp", () => {
    f.bar("red", 0.85, 1.45, roundBox(-0.25, 0.25, 3.34 + dy, 3.78 + dy, 0.05), roundBox(-0.24, 0.24, 3.4 + dy, 3.8 + dy, 0.05));
    f.bar("ring", 0.8, 0.86, round(16, 0.158, 0, 3.56 + dy), round(16, 0.178, 0, 3.56 + dy));
    f.bar("lampWhite", 0.79, 0.81, round(16, 0.118, 0, 3.56 + dy), round(16, 0.13, 0, 3.56 + dy));
  });
  m.scope("horns", () => {
    if (s.btx) {
      f.bar("black", 1.15, 1.62, [[-0.25, 3.62], [0.25, 3.62], [0.25, 3.89], [0.19, 3.97], [-0.19, 3.97], [-0.25, 3.89]]);
      f.bar("black", 1.12, 1.5, round(8, 0.06, -0.32, 3.82));
      f.box("black", 1.4, 1.5, 3.55, 3.8, -0.34, -0.22);
      return;
    }
    // two horns beside a wire screen, on a dark box over the headlight
    f.box("black", 1.3, 1.8, 3.62, 3.9, -0.24, 0.24);
    for (const lat of [-0.17, -0.02]) f.bar("black", 1.14, 1.5, round(10, 0.08, lat, 3.98), round(10, 0.035, lat, 3.98));
    f.box("black", 1.35, 1.44, 3.88, 3.97, -0.2, 0.02);
    f.pipe("black", [[1.12, 3.7, -0.25], [1.12, 4.05, -0.25], [1.12, 4.11, -0.19], [1.12, 4.11, 0.18], [1.12, 4.04, 0.25], [1.12, 3.7, 0.25]], 0.012, 4);
    for (const lat of [-0.25, 0.25]) f.rod("black", [1.12, 4.03, lat], [1.75, 3.88, lat * 0.9], 0.01, 4);
  });
}

/** What hangs under a cab: the beam and its side boxes, the corner steps, the plough and the side aprons. */
export function mdmotCabFoot(m: MeshBuilder, s: MdmotCabSpec): void {
  const f = new EndFrame(m, s.e, s.tip);
  const edge = s.btx ? "beam" : "trim";
  m.scope("beam", () => {
    f.box("beam", 0.69, 1.12, 0.87, 1.165, -1.02, 1.02);
    if (!s.btx) for (const [a, b] of [[-0.62, 0.62], [1.0, 1.24], [-1.24, -1.0]] as const) f.box("trim", 0.655, 0.72, 1.172, 1.186, a, b);
    for (const k of [-1, 1]) {
      const L = (a: number, b: number): [number, number] => (k > 0 ? [a, b] : [-b, -a]);
      // the side box, its outer edge cut back to the body's
      f.bar("beam", 0.65, 0.84, roundBox(...L(1.01, 1.33), 0.845, 1.165, 0.02, 1), roundBox(...L(1.01, 1.4), 0.845, 1.165, 0.02, 1));
      f.bar("beam", 0.84, 1.1, roundBox(...L(1.01, 1.4), 0.845, 1.165, 0.02, 1));
      // the high-voltage warning
      if (s.btx) continue;
      f.box("marking", 0.642, 0.66, 0.9, 1.1, ...L(1.205, 1.31));
      m.facets("lampRed", ([[1.27, 1.07], [1.235, 0.995], [1.26, 0.995], [1.25, 1.0], [1.275, 1.0], [1.243, 0.925]] as Pt[]).map(([l, y]) => f.p(0.639, y, k * l)), [s.e, 0, 0]);
    }
  });
  m.scope("corner steps", () => {
    for (const k of [-1, 1]) {
      const L = (a: number, b: number): [number, number] => (k > 0 ? [a, b] : [-b, -a]);
      f.box("underframe", 0.94, 1.0, 0.503, 0.86, ...L(0.991, 1.363));
      for (const l of [0.985, 1.215]) f.box("beam", 0.72, 0.95, 0.5, 0.86, ...L(l, l + 0.03));
      f.box("beam", 0.72, 0.95, 0.68, 0.71, ...L(1.01, 1.22));
      f.box("beam", 0.68, 0.96, 0.485, 0.52, ...L(0.98, 1.38));
      f.box(edge, 0.672, 0.684, 0.488, 0.517, ...L(0.99, 1.37));
    }
  });
  m.scope("apron", () => {
    for (const k of [-1, 1]) {
      const L = (a: number, b: number): [number, number] => (k > 0 ? [a, b] : [-b, -a]);
      f.gusset("beam", [[1.05, 0.49], [1.05, 1.01], [1.9, 1.01], [1.8, 0.86], [1.55, 0.49]], ...L(1.355, 1.41));
      // the rounded corner between the steps and the side
      f.bar("beam", 0.98, 1.06, [[k * 1.24, 0.49], [k * 1.36, 0.49], [k * 1.36, 1.0], [k * 1.24, 1.0]], [[k * 1.24, 0.49], [k * 1.41, 0.49], [k * 1.41, 1.0], [k * 1.24, 1.0]]);
      f.box("beam", 1.0, 1.9, 0.94, 1.01, ...L(0.9, 1.38));
    }
  });
  m.scope("plough", () => {
    // one sheet leaning forward to its foot, widening from the foot to the steps
    const d = (y: number) => 0.93 + 0.14 * y;
    const sheet = (mat: string, out: Pt[]) => m.slab(mat, out.map(([l, y]) => f.p(d(y), y, l)), [-s.e * 0.03, 0, 0]);
    sheet("plough", [[-0.98, 0.16], [0.98, 0.16], [1.2, 0.47], [1.2, 0.54], [-1.2, 0.54], [-1.2, 0.47]]);
    // its upper part lies in the shadow under the beam
    sheet("shade", [[-1.2, 0.541], [1.2, 0.541], [1.02, 0.9], [-1.02, 0.9]]);
    const rim: Pt[] = [[-1.2, 0.47], [-0.98, 0.16], [0.98, 0.16], [1.2, 0.47]];
    if (!s.btx) for (let i = 0; i < 3; i++) f.rod("trim", [d(rim[i]![1]) - 0.004, ...([rim[i]![1], rim[i]![0]] as [number, number])], [d(rim[i + 1]![1]) - 0.004, ...([rim[i + 1]![1], rim[i + 1]![0]] as [number, number])], 0.014, 4);
    for (const k of [-1, 1]) f.box("underframe", 1.05, 1.53, 0.6, 0.66, k * 0.75 - 0.04, k * 0.75 + 0.04);
  });
}

/** The two buffers of an end, heads at the coupling plane; `rim` picks the head's edge out in white, `wide` are the Btx's. */
export function mdmotBuffers(m: MeshBuilder, e: number, tip: number, beam: number, rim: boolean, wide: boolean): void {
  const f = new EndFrame(m, e, tip);
  for (const [i, lat] of [-0.875, 0.875].entries()) m.scope(`buffer ${i + 1}`, () => {
    const y = BUFFER_Y;
    // the Btx's cab has wide heads cut level above and below, the other ends round ones
    const wideHead: Ring = [[0.31, -0.08], [0.31, 0.08], [0.21, 0.18], [-0.21, 0.18], [-0.31, 0.08], [-0.31, -0.08], [-0.21, -0.18], [0.21, -0.18]].map(([a, b]) => [lat + a!, y + b!]);
    if (wide) f.bar("bufferDark", 0, 0.045, wideHead);
    else f.bar(rim ? "bufferRim" : "bufferDark", rim ? 0.004 : 0, 0.045, round(16, rim ? 0.225 : 0.22, lat, y));
    if (rim) f.bar("bufferDark", 0, 0.01, round(16, 0.18, lat, y));
    f.bar("bufferDark", 0.044, 0.12, round(8, 0.17, lat, y), round(8, 0.09, lat, y), false);
    f.bar("bufferDark", 0.11, 0.33, round(8, 0.09, lat, y), round(8, 0.09, lat, y), false);
    f.bar("beam", 0.3, beam + 0.02, round(10, 0.145, lat, y), round(10, 0.16, lat, y));
    f.bar("beam", beam - 0.035, beam + 0.03, roundBox(lat - 0.19, lat + 0.19, y - 0.16, y + 0.105, 0.03, 1));
  });
}

/** The draw hook with its screw coupling hung on it, and the brake hoses with their red cocks. */
export function mdmotCoupling(m: MeshBuilder, e: number, tip: number, beam: number): void {
  const f = new EndFrame(m, e, tip);
  const S = "couplingSteel";
  m.scope("hook", () => {
    f.box("beam", beam - 0.03, beam + 0.02, 0.92, 1.12, -0.13, 0.13);
    f.box(S, 0.3, beam, 0.98, 1.07, -0.035, 0.035);
    f.gusset(S, [[0.2, 1.0], [0.2, 1.12], [0.27, 1.13], [0.33, 1.07], [0.33, 0.98]], -0.03, 0.03);
  });
  m.scope("screw coupling", () => {
    for (const l of [-0.055, 0.055]) f.rod(S, [0.27, 1.03, l], [0.4, 0.74, l], 0.017, 5);
    f.rod(S, [0.4, 0.74, -0.1], [0.4, 0.74, 0.1], 0.028, 6);
    f.rod(S, [0.4, 0.74, 0], [0.42, 0.56, 0], 0.026, 6);
    for (const l of [-0.05, 0.05]) f.rod(S, [0.42, 0.6, l], [0.43, 0.42, l * 0.7], 0.016, 5);
    f.rod(S, [0.43, 0.42, -0.055], [0.43, 0.42, 0.055], 0.02, 5);
  });
  m.scope("hoses", () => {
    for (const k of [-1, 1]) for (const [l, red] of [[0.42, true], [0.55, false]] as const) {
      f.rod(red ? "red" : "black", [beam + 0.02, 0.93, k * l], [beam - 0.12, 0.93, k * l], 0.034, 5);
      f.pipe("rubber", [[beam - 0.1, 0.94, k * l], [beam - 0.2, 0.8, k * l], [beam - 0.17, 0.6, k * (l + 0.02)], [beam - 0.04, 0.5, k * (l - 0.04)]], 0.024, 4);
      f.rod("black", [beam - 0.05, 0.505, k * (l - 0.035)], [beam + 0.02, 0.5, k * (l - 0.06)], 0.032, 4);
    }
  });
}
