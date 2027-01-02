// The lettering, route boards and livery graphics on the sides of Indian Railways' LHB coach (inLhbCoach.ts), each set read off
// one photographed coach (assets/ir-lhb-coach/SOURCES.md). Places are e, metres from the reader's left end of the side, by a
// projective fit over the coach's own windows (1.87 m apart, 23.54 m body).

import type { MeshBuilder } from "./meshBuilder.ts";
import { sideDecal, surfaceDisc, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

export type At = (d: number) => number;
export type Span = readonly [number, number];
/** The body over its ends. */
export const L = 23.54;

/** One side of the body to draw on: s is +1 on the +Z side. */
export interface Side { m: MeshBuilder; b: SliceBody; X: At; s: number }

/** The distance d from the +X end of the point e metres from the reader's left on side s. */
export const read = (s: number, e: number): number => (s > 0 ? L - e : e);

/** A convex polygon in (e, y) on the side, `off` its skin (negative: behind it). */
export function poly(a: Side, mat: string, pts: readonly Pt[], off = 0.004): void {
  const tris: Pt[] = [], q = pts.map(([e, y]): Pt => [read(a.s, e), y]);
  for (let k = 1; k + 1 < q.length; k++) tris.push(q[0]!, q[k]!, q[k + 1]!);
  sideDecal(a.m, a.b, a.X, a.s, mat, tris, off);
}
export const bar = (a: Side, mat: string, e0: number, e1: number, y0: number, y1: number, off = 0.004): void => poly(a, mat, [[e0, y0], [e1, y0], [e1, y1], [e0, y1]], off);

/** Letters from e0 to e1, h high. */
export function letters(a: Side, mat: string, text: string, e0: number, e1: number, y: number, h: number, off = 0.004, bold = 0.17): void {
  const w = (e1 - e0) / strokeWidth(text, 1, 0.3);
  sideDecal(a.m, a.b, a.X, a.s, mat, strokeText(text, 0, y, h, w, 0.3 * w, false, h * bold).map(([u, v]): Pt => [read(a.s, e0 + u), v]), off);
}

// --- Devanagari ----------------------------------------------------------------------------------------------------

type Glyph = { w: number; lines: ReadonlyArray<readonly Pt[]> };
const STEM: readonly Pt[] = [[0.82, 1], [0.82, 0]];
/** Letters as pen strokes, one unit wide and high under the head line; the signs with w 0 stand on the letter before them. */
const HINDI: Record<string, Glyph> = {
  v: { w: 1, lines: [STEM, [[0.82, 0.64], [0.45, 0.68], [0.2, 0.46], [0.44, 0.24], [0.82, 0.38]]] },
  t: { w: 1, lines: [STEM, [[0.82, 0.62], [0.4, 0.62], [0.2, 0.38], [0.34, 0.06]]] },
  n: { w: 1, lines: [STEM, [[0.82, 0.52], [0.36, 0.52], [0.2, 0.37], [0.36, 0.24]]] },
  k: { w: 1.1, lines: [[[0.5, 1], [0.5, 0]], [[0.5, 0.7], [0.18, 0.64], [0.14, 0.4], [0.5, 0.34]], [[0.5, 0.64], [0.84, 0.66], [0.9, 0.38], [0.72, 0.18]]] },
  l: { w: 1.1, lines: [STEM, [[0.82, 0.56], [0.62, 0.68], [0.48, 0.42], [0.3, 0.68], [0.1, 0.48], [0.26, 0.12]]] },
  tt: { w: 0.95, lines: [[[0.5, 1], [0.5, 0.78], [0.2, 0.6], [0.24, 0.2], [0.6, 0.07], [0.84, 0.24]]] },
  y: { w: 1, lines: [STEM, [[0.2, 1], [0.42, 0.72], [0.18, 0.5], [0.42, 0.28], [0.82, 0.4]]] },
  r: { w: 0.8, lines: [[[0.35, 1], [0.6, 0.76], [0.4, 0.52], [0.18, 0.52], [0.68, 0]]] },
  j: { w: 1, lines: [STEM, [[0.82, 0.56], [0.36, 0.56], [0.5, 0.28], [0.28, 0.08], [0.1, 0.3]]] },
  dh: { w: 1, lines: [STEM, [[0.2, 0.95], [0.42, 0.78], [0.18, 0.62], [0.38, 0.5], [0.18, 0.32], [0.44, 0.18], [0.82, 0.34]]] },
  p: { w: 1, lines: [STEM, [[0.2, 1], [0.2, 0.52], [0.44, 0.37], [0.82, 0.48]]] },
  s: { w: 1.05, lines: [STEM, [[0.3, 1], [0.48, 0.76], [0.18, 0.54], [0.5, 0.05]], [[0.4, 0.54], [0.82, 0.54]]] },
  bh: { w: 1, lines: [STEM, [[0.12, 0.95], [0.32, 0.78], [0.3, 0.38], [0.1, 0.34]], [[0.3, 0.4], [0.82, 0.4]]] },
  mm: { w: 1, lines: [STEM, [[0.26, 1], [0.26, 0.32], [0.1, 0.2]], [[0.26, 0.4], [0.82, 0.4]]] },
  sh: { w: 1.05, lines: [STEM, [[0.82, 0.86], [0.42, 0.88], [0.14, 0.76], [0.3, 0.56], [0.5, 0.7], [0.36, 0.4], [0.12, 0.32], [0.55, 0.04]]] },
  h: { w: 0.85, lines: [[[0.5, 1], [0.5, 0.82], [0.2, 0.7], [0.66, 0.54], [0.28, 0.32], [0.62, 0]]] },
  ph: { w: 1.1, lines: [[[0.5, 1], [0.5, 0]], [[0.14, 1], [0.14, 0.52], [0.5, 0.4]], [[0.5, 0.62], [0.86, 0.64], [0.9, 0.3]]] },
  d: { w: 0.85, lines: [[[0.6, 1], [0.6, 0.8], [0.24, 0.66], [0.26, 0.38], [0.56, 0.34], [0.38, 0.2], [0.7, 0]]] },
  E: { w: 0.95, lines: [[[0.2, 1], [0.22, 0.5], [0.72, 0.4], [0.48, 0.05]], [[0.76, 1], [0.72, 0.4]]] },
  U: { w: 0.9, lines: [[[0.5, 1], [0.5, 0.8], [0.25, 0.72]], [[0.4, 0.66], [0.72, 0.56], [0.76, 0.25], [0.45, 0.05], [0.12, 0.25]]] },
  II: { w: 0.9, lines: [[[0.5, 1], [0.5, 0.82], [0.22, 0.7], [0.7, 0.5], [0.3, 0.3], [0.66, 0.1]], [[0.5, 1], [0.72, 1.3]]] },
  aa: { w: 0.45, lines: [[[0.2, 1], [0.2, 0]]] },
  i: { w: 0.45, lines: [[[0.28, 0], [0.28, 1], [0.5, 1.3], [1.0, 1.28], [1.27, 1.02]]] },
  ii: { w: 0.45, lines: [[[0.2, 0], [0.2, 1], [0, 1.28], [-0.4, 1.28], [-0.62, 1.02]]] },
  u: { w: 0, lines: [[[-0.18, 0], [-0.56, -0.12], [-0.34, -0.32], [-0.06, -0.2]]] },
  uu: { w: 0, lines: [[[-0.18, 0], [-0.58, -0.14], [-0.08, -0.34]]] },
  e: { w: 0, lines: [[[-0.18, 1], [-0.6, 1.32]]] },
  rr: { w: 0, lines: [[[-0.18, 1], [-0.34, 1.24], [-0.08, 1.34]]] },
  ra: { w: 0, lines: [[[-0.2, 0.3], [-0.64, 0.04]]] },
  three: { w: 1, lines: [[[0.15, 0.88], [0.34, 1], [0.7, 0.96], [0.78, 0.72], [0.42, 0.54], [0.82, 0.38], [0.74, 0.06], [0.34, 0], [0.12, 0.14]]] },
  dash: { w: 0.5, lines: [[[0.05, 0.5], [0.4, 0.5]]] },
  _: { w: 0.5, lines: [] },
};
const NO_BAR = ["three", "dash", "_"];

/** A Hindi line (glyph keys between spaces) from e0 to e1, its head line at y + h. */
export function hindi(a: Side, mat: string, text: string, e0: number, e1: number, y: number, h: number, off = 0.004, bold = 0.15): void {
  const keys = text.split(" "), total = keys.reduce((q, k) => q + HINDI[k]!.w, 0), w = (e1 - e0) / total, t = h * bold, tris: Pt[] = [];
  const stroke = (p: Pt, q: Pt): void => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]), [dx, dy] = [((q[0] - p[0]) / len) * (t / 2), ((q[1] - p[1]) / len) * (t / 2)];
    const k: Pt[] = [[p[0] - dx - dy, p[1] - dy + dx], [p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx]];
    tris.push(k[0]!, k[1]!, k[2]!, k[0]!, k[2]!, k[3]!);
  };
  let u = 0, from = -1;
  const headLine = (to: number): void => { if (from >= 0 && to > from) stroke([from * w, h], [to * w, h]); from = -1; };
  for (const key of keys) {
    const g = HINDI[key]!, base = u;
    if (NO_BAR.includes(key)) headLine(u); else if (from < 0) from = u;
    for (const line of g.lines) for (let j = 1; j < line.length; j++) stroke([(base + line[j - 1]![0]) * w, line[j - 1]![1] * h], [(base + line[j]![0]) * w, line[j]![1] * h]);
    u += g.w;
  }
  headLine(u);
  sideDecal(a.m, a.b, a.X, a.s, mat, tris.map(([p, q]): Pt => [read(a.s, e0 + p), y + q]), off);
}

const THREE_TIER = "v aa t aa n u k uu i l t _ three dash i tt y r";
const CHAIR_CAR = "v aa t aa n u k uu i l t _ k u s ii rr y aa n";

// --- boards, plates and the railway's roundel ----------------------------------------------------------------------

/** A route board standing off the side between its two holders. */
function board(a: Side, mat: string, e0: number, e1: number, y0: number, y1: number): void {
  bar(a, mat, e0, e1, y0, y1, 0.02);
  bar(a, "holder", e0, e1, y0 - 0.02, y0, 0.016);
  for (const e of [e0 - 0.02, e1 + 0.02]) bar(a, "holder", e - 0.02, e + 0.02, y0 - 0.03, y1 + 0.03, 0.026);
}
/** An empty holder beside a board. */
const holder = (a: Side, e: number, y0: number, y1: number): void => bar(a, "holder", e - 0.018, e + 0.018, y0 - 0.02, y1 + 0.02, 0.018);

/** The coach's place in the train on its small plate. */
function plate(a: Side, mat: string, ink: string, text: string, e: number, y: number): void {
  bar(a, mat, e - 0.12, e + 0.12, y - 0.15, y + 0.15, 0.016);
  for (const k of [-1, 1]) bar(a, "holder", e + k * 0.145 - 0.02, e + k * 0.145 + 0.02, y - 0.17, y + 0.17, 0.022);
  letters(a, ink, text, e - 0.1, e + 0.1, y - 0.085, 0.17, 0.02, 0.17);
}

function roundel(a: Side, e: number, y: number, rim: string): void {
  a.m.scope("emblem", () => {
    const d = read(a.s, e);
    surfaceDisc(a.m, a.b, a.X, d, y, a.s, rim, 0.15, 0.006, 0.003, 14);
    surfaceDisc(a.m, a.b, a.X, d, y, a.s, "emblemW", 0.1, 0.008, 0.001, 10);
    // the engine on it
    bar(a, "emblemInk", e - 0.035, e + 0.035, y - 0.05, y + 0.045, 0.0095);
    bar(a, "emblemInk", e - 0.06, e + 0.06, y - 0.075, y - 0.05, 0.0095);
  });
}

// --- the Humsafar's hills ------------------------------------------------------------------------------------------

/** The heights of the orange, the yellow and the green field's top at e: read off the Udaipur City coach (NWR's B2), its left end off the one at Tundla. */
const HILLS: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 1.26, 1.3, 1.37], [1.2, 1.28, 1.4, 1.43], [2.6, 1.32, 1.52, 1.52], [3.6, 1.34, 1.61, 1.61], [4.4, 1.34, 1.62, 1.62], [5.6, 1.3, 1.5, 1.52], [6.6, 1.25, 1.36, 1.44], [7.7, 1.235, 1.3, 1.3], [9.1, 1.25, 1.35, 1.35],
  [10.0, 1.255, 1.385, 1.385], [10.6, 1.255, 1.38, 1.38], [11.4, 1.245, 1.32, 1.34], [12.2, 1.24, 1.28, 1.43], [12.9, 1.235, 1.265, 1.51], [13.4, 1.235, 1.26, 1.515], [14.1, 1.24, 1.26, 1.4], [14.9, 1.25, 1.3, 1.3],
  [15.9, 1.27, 1.48, 1.48], [16.8, 1.33, 1.63, 1.63], [17.5, 1.4, 1.75, 1.75], [18.0, 1.43, 1.76, 1.76], [18.8, 1.39, 1.62, 1.62], [19.6, 1.3, 1.49, 1.49], [20.6, 1.25, 1.36, 1.42], [21.6, 1.25, 1.32, 1.46], [22.6, 1.27, 1.4, 1.43], [23.54, 1.29, 1.47, 1.47],
];
const FIELDS = ["orange", "yellow", "green"] as const;

/** The hills over e0..e1 from y0 up, `off` the skin: each field from the one below it, neighbours sharing their corners. */
export function hills(a: Side, e0: number, e1: number, y0: number, off: number): void {
  const at = (e: number): readonly number[] => {
    let k = 0;
    while (k + 2 < HILLS.length && HILLS[k + 1]![0] < e) k++;
    const [p, q] = [HILLS[k]!, HILLS[k + 1]!], t = (e - p[0]) / (q[0] - p[0]);
    return [y0, ...[1, 2, 3].map((i) => Math.max(y0, p[i]! + (q[i]! - p[i]!) * t))];
  };
  const es = [...new Set([e0, 0.03, 0.08, L - 0.08, L - 0.03, ...HILLS.map((h) => h[0]), e1])].filter((e) => e >= e0 && e <= e1).sort((p, q) => p - q);
  for (let i = 0; i + 1 < es.length; i++) {
    const [p, q] = [at(es[i]!), at(es[i + 1]!)];
    FIELDS.forEach((mat, k) => {
      const pts: Pt[] = [[es[i]!, p[k]!], [es[i + 1]!, q[k]!]];
      if (q[k + 1]! > q[k]! + 1e-4) pts.push([es[i + 1]!, q[k + 1]!]);
      if (p[k + 1]! > p[k]! + 1e-4) pts.push([es[i]!, p[k + 1]!]);
      if (pts.length > 2) poly(a, mat, pts, off);
    });
  }
}

/** The printed damask: dark leaf shapes over the turquoise, clear of `blank` (spans of e over their heights). */
function damask(a: Side, blank: ReadonlyArray<readonly [Span, Span]>): void {
  const [w, h] = [0.09, 0.14];
  for (let row = 0; row < 5; row++) {
    const y = 1.86 + row * 0.32;
    for (let i = 0; i < 58; i++) {
      const e = 0.33 + i * 0.4 + (row % 2) * 0.2;
      if (e + w > L - 0.15 || blank.some(([u, v]) => e + w > u[0] && e - w < u[1] && y + h > v[0] && y - h < v[1])) continue;
      poly(a, "damask", [[e - w, y], [e, y - h], [e + w, y], [e, y + h]], 0.0025);
    }
  }
}

/** The plaque with the train's name in its beaded frame. */
function plaque(a: Side, e: number, y: number, draw: () => void): void {
  const [w, h] = [0.56, 0.13];
  poly(a, "pearl", [[e - w - 0.05, y], [e - w + 0.02, y - h - 0.035], [e + w - 0.02, y - h - 0.035], [e + w + 0.05, y], [e + w - 0.02, y + h + 0.035], [e - w + 0.02, y + h + 0.035]], 0.0055);
  poly(a, "plaqueBlue", [[e - w, y], [e - w + 0.05, y - h], [e + w - 0.05, y - h], [e + w, y], [e + w - 0.05, y + h], [e - w + 0.05, y + h]], 0.007);
  draw();
}

// --- each coach's marks --------------------------------------------------------------------------------------------

/** What the marks have to stand clear of: the openings of this side in e. */
export interface Openings { windows: readonly Span[]; sill: number; head: number; doors: readonly Span[]; toilets: ReadonlyArray<readonly [Span, Span]> }

/** The class high on the side, Hindi toward the left end, English toward the right. */
function classText(a: Side, unit: string, o: Openings): void {
  a.m.scope("class", () => {
    if (unit === "ac3") {
      hindi(a, "ink", THREE_TIER, 7.02, 8.66, 2.99, 0.17, 0.0045);
      letters(a, "ink", "AC THREE TIER", 16.5, 18.1, 2.965, 0.2, 0.0045);
      return;
    }
    const mid = (k: number): number => (o.windows[k]![0] + o.windows[k]![1]) / 2;
    hindi(a, "ink", CHAIR_CAR, mid(1) - 0.72, mid(1) + 0.72, 3.07, 0.12, 0.0045);
    letters(a, "ink", "AC CHAIR CAR", mid(5) - 0.5, mid(5) + 0.5, 3.05, 0.165, 0.0045);
  });
}

/** The white notices beside the doors. */
function notices(a: Side, o: Openings): void {
  a.m.scope("notices", () => {
    // the chair car's long light stands beside the door: they hang under it
    const [p, q] = [o.doors[0]!, o.doors[1]!], dy = o.toilets.length > 2 ? -0.28 : 0;
    for (const [e, k] of [[p[1] + 0.12, 1], [q[0] - 0.12, -1]] as const) {
      const at = (u0: number, u1: number, y0: number, y1: number, mat: string, off: number): void => bar(a, mat, Math.min(e + k * u0, e + k * u1), Math.max(e + k * u0, e + k * u1), y0 + dy, y1 + dy, off);
      at(0, 0.26, 2.5, 2.64, "pearl", 0.005);
      at(0, 0.26, 2.66, 2.73, "pearl", 0.005);
      at(0.02, 0.24, 2.675, 2.7, "noticeGreen", 0.007);
      at(0.28, 0.54, 2.5, 2.64, "pearl", 0.005);
    }
  });
}

/** The berth numbers over the windows, the emergency window's words under two of them. */
function smallPrint(a: Side, o: Openings, sleeper: boolean): void {
  a.m.scope("small print", () => {
    o.windows.forEach(([p, q], k) => {
      const e = (p + q) / 2;
      if (sleeper) for (const u of [-0.11, 0.02]) bar(a, "ink", e + u, e + u + 0.09, o.head + 0.055, o.head + 0.1, 0.0045);
      if (k === 2 || k === o.windows.length - 3) for (const y of [o.sill - 0.115, o.sill - 0.165]) for (let j = 0; j < 2; j++) bar(a, "ink", e - 0.26 + j * 0.28, e - 0.02 + j * 0.28, y, y + 0.025, 0.0045);
    });
  });
}

/** The fan of rays rising from the side's foot, and the flower beside the door (the Tejas). */
function sunburst(a: Side, e: number, y: number, r: number, from: number, to: number, n: number): void {
  for (let k = 0; k < n; k++) {
    const t = from + ((to - from) * (k + 0.5)) / n, dt = ((to - from) / n) * 0.3, q = r * (k % 2 ? 0.82 : 1);
    poly(a, "ray", [[e + Math.cos(t) * r * 0.28, y + Math.sin(t) * r * 0.28], [e + Math.cos(t - dt) * q * 0.8, y + Math.sin(t - dt) * q * 0.8], [e + Math.cos(t) * q, y + Math.sin(t) * q], [e + Math.cos(t + dt) * q * 0.8, y + Math.sin(t + dt) * q * 0.8]], 0.0045);
  }
}

/** The railway each livery's train belongs to. */
const CODES: Record<string, string> = { rajdhani: "ECoR", shatabdi: "NR", humsafar: "NWR", tejas: "WR" };

export function marks(a: Side, unit: string, livery: string, o: Openings): void {
  const ac3 = unit === "ac3", mid = L / 2;
  if (livery === "rajdhani") {
    // the Bhubaneswar Rajdhani's B4 (the chair car carries the same boards round its middle pillar)
    const [e1, e2, p] = ac3 ? [8.86, 11.56, 10.86] : [mid - 1.62, mid + 0.34, mid];
    const y0 = ac3 ? 3.0 : 3.06;
    a.m.scope("route boards", () => {
      board(a, "board", e1, e1 + 1.28, y0, y0 + 0.2);
      hindi(a, "signRed", "r aa j dh aa n ii _ E k s p ra e s", e1 + 0.36, e1 + 0.94, y0 + 0.115, 0.048, 0.024);
      hindi(a, "signRed", "bh u v n e sh v r _ dash _ n II _ i d l ii", e1 + 0.24, e1 + 1.06, y0 + 0.022, 0.048, 0.024);
      board(a, "board", e2, e2 + 1.28, y0, y0 + 0.2);
      letters(a, "signRed", "RAJDHANI EXPRESS", e2 + 0.28, e2 + 1.0, y0 + 0.105, 0.07, 0.024);
      letters(a, "signRed", "BHUBANESWAR - NEW DELHI", e2 + 0.24, e2 + 1.04, y0 + 0.025, 0.05, 0.024);
      // the painted scenes at the boards' ends
      for (const e of [e1, e2]) for (const u of [0.04, 1.08]) bar(a, "scene", e + u, e + u + 0.16, y0 + 0.08, y0 + 0.18, 0.024);
      holder(a, e1 + 1.4, y0, y0 + 0.2);
      holder(a, e2 - 0.12, y0, y0 + 0.2);
    });
    a.m.scope("coach plate", () => plate(a, "plateBlue", "boardInk", ac3 ? "B4" : "C4", p, 2.665));
    roundel(a, p, 1.45, "emblemRed");
    classText(a, unit, o);
    notices(a, o);
  } else if (livery === "shatabdi") {
    // the Dehradun Shatabdi's chair car: a lit sign over the fifth window, NR on the end panel
    const e0 = ac3 ? 12.9 : 12.1;
    a.m.scope("route boards", () => {
      const y0 = ac3 ? 2.95 : 3.03;
      bar(a, "ledCase", e0, e0 + 1.36, y0, y0 + 0.26, 0.02);
      bar(a, "holder", e0, e0 + 1.36, y0 - 0.025, y0, 0.016);
      letters(a, "led", "12017 DEHRADUN", e0 + 0.14, e0 + 1.1, y0 + 0.14, 0.08, 0.024);
      letters(a, "led", "SHATABDI", e0 + 0.66, e0 + 1.26, y0 + 0.035, 0.08, 0.024);
    });
    a.m.scope("railway", () => { hindi(a, "signRed", "U r e", L - 0.86, L - 0.62, 3.0, 0.12, 0.0055); letters(a, "ink", "NR", L - 0.58, L - 0.38, 3.0, 0.12, 0.0055); });
    roundel(a, ac3 ? 10.84 : mid, 1.45, "emblemPale");
    classText(a, unit, o);
  } else if (livery === "humsafar") {
    a.m.scope("hills", () => {
      let from = 0;
      for (const [p, q] of o.doors) { hills(a, from, p, 1.217, 0.004); from = q; }
      hills(a, from, L, 1.217, 0.004);
    });
    const text: Array<readonly [Span, Span]> = ac3
      ? [[[6.9, 8.8], [2.9, 3.3]], [[10.5, 12.5], [2.9, 3.34]], [[13.1, 14.9], [2.9, 3.34]], [[16.4, 18.2], [2.9, 3.3]], [[12.4, 13.0], [2.4, 2.9]]]
      : [[[5.4, 8], [3.0, 3.34]], [[9.5, 14], [3.0, 3.34]], [[14, 16], [3.0, 3.34]], [[11.4, 12.2], [2.3, 2.9]]];
    const plaques: Array<readonly [Span, Span]> = [[[10.9, 12.4], [1.5, 2.0]], [[17.6, 19.0], [1.5, 2.0]], [[12.3, 12.95], [1.4, 2.0]]];
    a.m.scope("damask", () => damask(a, [
      ...o.windows.map((w): readonly [Span, Span] => [[w[0], w[1]], [o.sill, o.head]]), ...o.toilets, ...o.doors.map((w): readonly [Span, Span] => [[w[0] - 0.02, w[1] + 0.02], [0, 9]]), ...text, ...plaques,
      ...o.doors.map((w): readonly [Span, Span] => [[w[0] - 0.75, w[1] + 0.75], [2.45, 2.78]]),
    ]));
    a.m.scope("route boards", () => {
      const [e1, e2, y0] = ac3 ? [10.82, 13.33, 3.0] : [mid - 1.72, mid + 0.34, 3.06];
      board(a, "board", e1, e1 + 1.36, y0, y0 + 0.17);
      hindi(a, "boardInk", "U d y p u r _ i s tt ii", e1 + 0.44, e1 + 0.84, y0 + 0.055, 0.055, 0.024);
      hindi(a, "boardInk", "i d l ii", e1 + 1.0, e1 + 1.2, y0 + 0.055, 0.055, 0.024);
      board(a, "board", e2, e2 + 1.32, y0, y0 + 0.17);
      letters(a, "boardInk", "Udaipur City", e2 + 0.4, e2 + 0.78, y0 + 0.05, 0.07, 0.024, 0.14);
      letters(a, "boardInk", "Delhi", e2 + 1.02, e2 + 1.2, y0 + 0.05, 0.07, 0.024, 0.14);
      for (const e of [e1, e2]) for (const u of [0.2, 0.86]) for (const y of [0.06, 0.095]) bar(a, "signRed", e + u, e + u + 0.12, y0 + y, y0 + y + 0.018, 0.024);
      holder(a, e1 + 1.46, y0, y0 + 0.17);
      holder(a, e2 - 0.1, y0, y0 + 0.17);
    });
    a.m.scope("coach plate", () => plate(a, "plateOrange", "boardInk", ac3 ? "B2" : "C2", ac3 ? 12.7 : mid, 2.665));
    a.m.scope("name plaques", () => {
      plaque(a, 11.66, 1.72, () => hindi(a, "pearl", "h mm s ph r", 11.38, 11.94, 1.665, 0.11, 0.0085));
      plaque(a, 18.3, 1.72, () => letters(a, "pearl", "Humsafar", 17.97, 18.63, 1.66, 0.14, 0.0085, 0.14));
      for (const e of [3.4, 6.4, 7.9, 9.4, 14.0, 15.4, 16.6]) { poly(a, "pearl", [[e - 0.34, 1.845], [e, 1.83], [e + 0.34, 1.845], [e, 1.86]], 0.0055); poly(a, "pearl", [[e - 0.05, 1.845], [e, 1.805], [e + 0.05, 1.845], [e, 1.885]], 0.0065); }
    });
    roundel(a, 12.63, 1.72, "emblemInk");
    classText(a, unit, o);
    notices(a, o);
  } else {
    // the Mumbai Tejas: its name pale across the fade, twice in Latin and once in Hindi, the fans of rays
    a.m.scope("train name", () => {
      letters(a, "ray", "TEJAS", 10.75, 11.95, 1.3, 0.34, 0.0055, 0.2);
      letters(a, "ray", "TEJAS", 17.45, 18.6, 1.3, 0.34, 0.0055, 0.2);
      hindi(a, "ray", "t e j s", 4.35, 5.35, 1.33, 0.28, 0.0055, 0.2);
    });
    a.m.scope("rays", () => {
      for (const e of [8.55, 15.15]) sunburst(a, e, 1.225, 0.62, 0, Math.PI, 13);
      for (const [p, q] of o.doors) { const e = p < mid ? q + 0.52 : p - 0.52; sunburst(a, e, 1.62, 0.34, 0, 2 * Math.PI, 14); }
    });
    a.m.scope("route boards", () => {
      const [e1, e2, y0] = ac3 ? [9.72, 12.4, 3.02] : [mid - 1.9, mid + 0.6, 3.07];
      for (const e of [e1, e2]) board(a, "boardOrange", e, e + 1.24, y0, y0 + 0.16);
      bar(a, "pearl", mid - 0.26, mid + 0.26, y0 - 0.03, y0 + 0.2, 0.012);
      for (const y of [0.01, 0.1]) bar(a, "ledCase", mid - 0.2, mid + 0.2, y0 + y, y0 + y + 0.065, 0.016);
    });
    a.m.scope("coach plate", () => {
      letters(a, "ink", ac3 ? "B5" : "C5", ac3 ? 12.58 : mid - 0.12, ac3 ? 12.82 : mid + 0.12, ac3 ? 2.6 : 2.74, 0.19, 0.0055);
    });
    roundel(a, ac3 ? 12.72 : mid + 0.75, 1.82, "emblemRed");
    a.m.scope("railway", () => { const e = ac3 ? L - 0.46 : 0.1; if (!ac3) { hindi(a, "signRed", "p r e", e, e + 0.24, 2.82, 0.12, 0.0055); letters(a, "signRed", "WR", e, e + 0.24, 2.62, 0.12, 0.0055); } });
    classText(a, unit, o);
  }
  smallPrint(a, o, ac3);
  // the railway's code and the coach's number over the first window
  a.m.scope("number", () => {
    const e = (o.windows[0]![0] + o.windows[0]![1]) / 2;
    const code = CODES[livery]!, ink = livery === "tejas" ? "signRed" : "ink";
    const y = ac3 ? 2.9 : 3.07;
    letters(a, ink, code, e - 0.62, e - 0.62 + 0.095 * code.length, y, 0.13, 0.0045, 0.18);
    letters(a, ink, ac3 ? "211303" : "211251", e - 0.1, e + 0.58, y, 0.13, 0.0045, 0.18);
  });
}
