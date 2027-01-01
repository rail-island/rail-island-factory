// The driving ends of JNR's 103 series (assets/jnr-103/SOURCES.md), two faces on one body: the early
// low cab (Kuha 103-1) and the high cab of 1974 built for the cab signals (Kuha 103-347). Measured with
// cameras fitted to the photographs of these two cars (most marks within 2 px): heights above the rail,
// d metres behind the flat of the face, u across it with the viewer's right positive (z = -u).
//
// The face is a flat plate with a small round along its edge. The windscreen stands at the bottom of a
// deep recess in it, its sill sloping out; over it the train number's and the destination's boxes, the
// lamps' housing between them; under it the steps, the tail lamps, the coupler's opening in the hem.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

export type At = (d: number) => number;
export type Cab = "low" | "high";

/** The body: 2.8 m wide with upright sides from the hem to the gutter, a round shoulder and a flat crown. */
export const BODY = { W: 1.4, Y: 1.2, S: 3.22, C: 3.65, B: 1.0, A: 1.012 } as const;
/** The roof between the shoulder and the crown, [half width, y]. */
export const ROOF: readonly Pt[] = [[1.385, 3.28], [1.335, 3.375], [1.205, 3.465], [0.98, 3.54], [0.66, 3.605], [0.32, 3.64]];
/** Where the face meets the coach body, and the coupling plane ahead of it (20.0 m over the couplers, 19.5 m bodies). */
export const JOIN = 0.2;
export const REACH = 0.25;

/** The round along the face's edge; the roof's paint begins behind the body-coloured rim. */
const ROUND = 0.06;
export const RIM = 0.1;

// ---------------------------------------------------------------------------
// drawing on upright planes, shared with the cars (jnr103Car.ts)

/** Triangles of a convex polygon. */
export const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };
export const rect = (a0: number, a1: number, b0: number, b1: number): Pt[] => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
/** A rectangle with round corners, n steps each, from its lower left corner's end on round by the right. */
export function rounded(a0: number, a1: number, b0: number, b1: number, r: number, n = 3): Pt[] {
  const out: Pt[] = [];
  const corner = (a: number, b: number, from: number): void => { for (let i = 0; i <= n; i++) { const t = from + (i / n) * (Math.PI / 2); out.push([a + r * Math.cos(t), b + r * Math.sin(t)]); } };
  corner(a1 - r, b0 + r, -Math.PI / 2); corner(a1 - r, b1 - r, 0); corner(a0 + r, b1 - r, Math.PI / 2); corner(a0 + r, b0 + r, Math.PI);
  return out;
}
/** Bars t wide along open lines, as triangles. */
export function bars(lines: ReadonlyArray<readonly Pt[]>, t: number): Pt[] {
  const out: Pt[] = [];
  for (const line of lines) for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = ((b[0] - a[0]) / l) * (t / 2), y = ((b[1] - a[1]) / l) * (t / 2);
    const p: Pt = [a[0] - x - y, a[1] - y + x], q: Pt = [a[0] - x + y, a[1] - y - x], r: Pt = [b[0] + x + y, b[1] + y - x], s: Pt = [b[0] + x - y, b[1] + y + x];
    out.push(p, q, r, p, r, s);
  }
  return out;
}
/** The signs' characters in a unit square, as strokes. */
const KANJI: ReadonlyArray<readonly [string, ReadonlyArray<readonly Pt[]>]> = [
  ["yama", [[[0.5, 1], [0.5, 0.08]], [[0.08, 0.65], [0.08, 0.08], [0.92, 0.08], [0.92, 0.65]]]],
  ["te", [[[0.18, 0.9], [0.8, 0.97]], [[0.14, 0.68], [0.86, 0.68]], [[0.03, 0.42], [0.97, 0.42]], [[0.5, 0.93], [0.5, 0.05], [0.34, 0.1]]]],
  ["sen", [[[0.25, 1], [0.08, 0.76], [0.3, 0.72]], [[0.38, 0.84], [0.1, 0.5], [0.42, 0.54]], [[0.25, 0.5], [0.25, 0]], [[0.1, 0.36], [0.05, 0.14]], [[0.37, 0.36], [0.43, 0.18]], [[0.54, 0.86], [0.92, 0.86], [0.92, 0.5], [0.54, 0.5], [0.54, 0.86]], [[0.54, 0.68], [0.92, 0.68]], [[0.73, 0.5], [0.73, 0.02]], [[0.52, 0.36], [0.67, 0.36], [0.5, 0.08]], [[0.95, 0.42], [0.78, 0.28], [0.98, 0.04]]]],
  ["oo", [[[0.04, 0.65], [0.96, 0.65]], [[0.5, 1], [0.44, 0.45], [0.06, 0.02]], [[0.52, 0.6], [0.94, 0.02]]]],
  ["saka", [[[0.1, 0], [0.1, 0.94], [0.34, 0.94], [0.22, 0.62], [0.36, 0.42], [0.2, 0.28]], [[0.46, 0.93], [0.96, 0.93]], [[0.56, 0.93], [0.52, 0.4], [0.38, 0.02]], [[0.56, 0.64], [0.88, 0.64], [0.74, 0.28], [0.48, 0.02]], [[0.62, 0.48], [0.96, 0.02]]]],
  ["kan", [[[0.04, 0.9], [0.34, 0.9]], [[0.06, 0.55], [0.32, 0.55]], [[0.19, 0.9], [0.19, 0.15]], [[0.02, 0.1], [0.36, 0.22]], [[0.44, 0.95], [0.94, 0.95], [0.94, 0.76], [0.44, 0.76], [0.44, 0.95]], [[0.61, 0.95], [0.61, 0.76]], [[0.77, 0.95], [0.77, 0.76]], [[0.4, 0.62], [0.98, 0.62]], [[0.5, 0.5], [0.88, 0.5], [0.88, 0.34], [0.5, 0.34], [0.5, 0.5]], [[0.68, 0.34], [0.42, 0.08]], [[0.58, 0.2], [0.58, 0]], [[0.68, 0.3], [0.96, 0.02]]]],
  ["jou", [[[0.22, 1], [0.22, 0]], [[0.06, 0.82], [0.12, 0.6]], [[0.02, 0.25], [0.22, 0.42]], [[0.38, 0.66], [0.98, 0.66]], [[0.66, 1], [0.62, 0.5], [0.36, 0.02]], [[0.68, 0.6], [0.96, 0.02]], [[0.82, 0.95], [0.92, 0.82]]]],
  ["ku", [[[0.38, 1], [0.1, 0.58]], [[0.3, 0.84], [0.88, 0.84], [0.72, 0.35], [0.3, 0]]]],
  ["ha", [[[0.36, 0.85], [0.06, 0.06]], [[0.6, 0.85], [0.94, 0.06]]]],
  ["mo", [[[0.15, 0.9], [0.85, 0.9]], [[0.05, 0.55], [0.95, 0.55]], [[0.45, 0.9], [0.45, 0.1], [0.85, 0.08]]]],
];
/** Characters by name in a row centred on u = 0, standing on v = 0: h tall, w wide, each `pitch` on. */
export function signs(names: readonly string[], h: number, w: number, pitch: number, t: number): Pt[] {
  const out: Pt[] = [];
  names.forEach((name, i) => {
    const glyph = KANJI.find((k) => k[0] === name);
    if (!glyph) throw new Error(`no character ${name}`);
    const u0 = (i - (names.length - 1) / 2) * pitch - w / 2;
    for (const p of bars(glyph[1].map((line) => line.map((q): Pt => [u0 + q[0] * w, q[1] * h])), t)) out.push(p);
  });
  return out;
}
export const letters = (text: string, h: number, w: number, gap: number, stroke: number): Pt[] => strokeText(text, -strokeWidth(text, w, gap) / 2, 0, h, w, gap, false, stroke).map((p): Pt => [p[0], p[1]]);
export const moved = (p: readonly Pt[], u: number, v: number): Pt[] => p.map((q): Pt => [q[0] + u, q[1] + v]);

// ---------------------------------------------------------------------------
// the two faces

interface Box { u: Pt; y: Pt; r: number; rim: number }
interface Face {
  /** The recess: half width, sill and head at the face; the windscreen's frame at its bottom, and the glass in the frame. */
  hole: { hw: number; y: Pt; r: number };
  frame: { hw: number; y: Pt; r: number };
  glass: { hw: number; y: Pt; r: number };
  depth: number;
  number: Box;
  sign: Box;
  handles: { u: number; y: Pt };
  steps: number;
  tailStep: number;
  /** The coupler's tread plate: half width, height. */
  plate: Pt;
}
export const FACE: Record<Cab, Face> = {
  low: {
    hole: { hw: 1.305, y: [2.05, 2.9], r: 0.1 }, frame: { hw: 1.265, y: [2.11, 2.875], r: 0.09 }, glass: { hw: 1.205, y: [2.175, 2.795], r: 0.1 }, depth: 0.1,
    number: { u: [-1.17, -0.5], y: [2.925, 3.255], r: 0.13, rim: 0.055 }, sign: { u: [0.38, 1.16], y: [2.915, 3.36], r: 0.11, rim: 0.06 },
    handles: { u: 0.325, y: [3.01, 3.17] }, steps: 1.835, tailStep: 1.43, plate: [0.31, 1.16],
  },
  high: {
    hole: { hw: 1.305, y: [2.345, 3.045], r: 0.08 }, frame: { hw: 1.255, y: [2.435, 3.022], r: 0.07 }, glass: { hw: 1.235, y: [2.457, 3.002], r: 0.065 }, depth: 0.1,
    number: { u: [-0.985, -0.415], y: [3.15, 3.375], r: 0.1, rim: 0.025 }, sign: { u: [0.335, 1.03], y: [3.115, 3.42], r: 0.07, rim: 0.03 },
    handles: { u: 0.272, y: [3.095, 3.255] }, steps: 1.922, tailStep: 1.512, plate: [0.325, 1.25],
  },
};
/** The opening over the coupler in the hem: half width, head. */
const NOTCH: Pt = [0.31, 1.09];

/** The face's outline from the hem up to the crown on one side, [z, y], and the outward direction at each point. */
const OUTLINE: readonly Pt[] = [[BODY.W, BODY.B], [BODY.W, BODY.S], ...ROOF, [0, BODY.C]];
const OUTWARD: readonly Pt[] = OUTLINE.map((p, i): Pt => {
  const a = i === 0 ? p : OUTLINE[i - 1]!, b = i + 1 === OUTLINE.length ? p : OUTLINE[i + 1]!;
  if (i === 0) return [1, 0];
  if (i + 1 === OUTLINE.length) return [0, 1];
  const n = (q: Pt, r: Pt): Pt => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[1] - q[1]) / l, (q[0] - r[0]) / l]; };
  const u = n(a, p), v = n(p, b), k = 1 + u[0] * v[0] + u[1] * v[1];
  return [(u[0] + v[0]) / k, (u[1] + v[1]) / k];
});
const inset = (i: number, by: number): Pt => [OUTLINE[i]![0] - OUTWARD[i]![0] * by, OUTLINE[i]![1] - OUTWARD[i]![1] * by];

/** Triangles [u, y] facing forward at d behind the face. */
const ahead = (m: MeshBuilder, X: At, mat: string, tris: readonly Pt[], d: number): void => m.facets(mat, tris.map((p): Vec3 => [X(d), p[1], -p[0]]), [1, 0, 0]);
/** A convex plate [u, y] whose front stands at d, t thick. */
const plateAt = (m: MeshBuilder, X: At, mat: string, p: readonly Pt[], d: number, t: number): void => m.slab(mat, p.map((q): Vec3 => [X(d), q[1], -q[0]]), [-t, 0, 0]);

/** Triangles between two open lines round the middle c, each running the same way. */
function between(inner: readonly Pt[], outer: readonly Pt[], c: Pt): Pt[] {
  const turn = (p: Pt): number => Math.atan2(p[0] - c[0], c[1] - p[1]);
  const out: Pt[] = [];
  let i = 0, j = 0;
  while (i + 1 < inner.length || j + 1 < outer.length) {
    const step = j + 1 >= outer.length || (i + 1 < inner.length && turn(inner[i + 1]!) <= turn(outer[j + 1]!));
    if (step) { out.push(inner[i]!, inner[i + 1]!, outer[j]!); i++; } else { out.push(inner[i]!, outer[j + 1]!, outer[j]!); j++; }
  }
  return out;
}
/** The right half of a rounded rectangle about u = 0, from the middle of its foot to the middle of its head. */
const halfLoop = (h: { hw: number; y: Pt; r: number }): Pt[] => [[0, h.y[0]], ...rounded(-h.hw, h.hw, h.y[0], h.y[1], h.r).slice(0, 8), [0, h.y[1]]];

function plateAndEdge(m: MeshBuilder, X: At, f: Face): void {
  const n = OUTLINE.length, split = f.hole.y[0] - 0.12, hole = halfLoop(f.hole), frame = halfLoop(f.frame);
  const outer: Pt[] = [[0, split], [BODY.W - ROUND, split], ...OUTLINE.slice(1).map((_, i) => inset(i + 1, ROUND))];
  const upper = between(hole, outer, [0, (f.hole.y[0] + f.hole.y[1]) / 2]);
  const flip = (p: Pt): Pt => [-p[0], p[1]];
  m.scope("plate", () => {
    ahead(m, X, "body", [...upper, ...upper.map(flip)], 0);
    const w = BODY.W - ROUND;
    ahead(m, X, "body", [...fan(rect(-w, w, NOTCH[1], split)), ...fan(rect(-w, -NOTCH[0], BODY.B, NOTCH[1])), ...fan(rect(NOTCH[0], w, BODY.B, NOTCH[1]))], 0);
  });
  m.scope("edge", () => {
    // the round edge, the body-coloured rim behind it, then the roof's paint over the gutter
    const rings: ReadonlyArray<Pt> = [[0, ROUND], [ROUND * 0.29, ROUND * 0.29], [ROUND, 0], [RIM, 0], [JOIN, 0]];
    for (const s of [1, -1]) for (let i = 0; i + 1 < n; i++) for (let k = 0; k + 1 < rings.length; k++) {
      const [d0, q0] = rings[k]!, [d1, q1] = rings[k + 1]!;
      const a = inset(i, q0), b = inset(i + 1, q0), c = inset(i + 1, q1), e = inset(i, q1);
      const P = (p: Pt, d: number): Vec3 => [X(d), p[1], s * p[0]];
      const way = OUTWARD[i]!, up = OUTWARD[i + 1]!;
      const tris: Vec3[] = [P(a, d0), P(e, d1), P(c, d1)];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-6) tris.push(P(a, d0), P(c, d1), P(b, d0));
      m.facets(k === 3 && i > 0 ? "roofG" : "body", tris, [k < 2 ? 0.8 : 0, way[1] + up[1], s * (way[0] + up[0])]);
    }
  });
  m.scope("recess", () => {
    // the sill slopes out in the body's paint, the cheeks and the head lie in shade
    for (const s of [1, -1]) for (let i = 0; i + 1 < hole.length; i++) {
      const a = hole[i]!, b = hole[i + 1]!, c = frame[i + 1]!, e = frame[i]!;
      const P = (p: Pt, d: number): Vec3 => [X(d), p[1], s * p[0]];
      m.facets(i < 2 ? "body" : i < 6 ? "recess" : "recessHead", [P(a, 0), P(b, 0), P(c, f.depth), P(a, 0), P(c, f.depth), P(e, f.depth)], [0.05, i < 2 ? 1 : i < 6 ? 0 : -1, i < 6 ? -s : 0]);
    }
    const glass = halfLoop(f.glass);
    const ring: Pt[] = [];
    for (let i = 0; i + 1 < frame.length; i++) ring.push(frame[i]!, frame[i + 1]!, glass[i + 1]!, frame[i]!, glass[i + 1]!, glass[i]!);
    ahead(m, X, "steelRim", [...ring, ...ring.map(flip)], f.depth);
  });
  m.scope("under", () => {
    // the hem's underside and the opening over the coupler
    const y = BODY.B, [nw, ny] = NOTCH;
    for (const s of [1, -1]) {
      const plan: Pt[] = [[0, nw], [0, BODY.W - ROUND], [ROUND * 0.29, BODY.W - ROUND * 0.29], [ROUND, BODY.W], [JOIN, BODY.W], [JOIN, nw]];
      m.facets("under", fan(plan).map((p): Vec3 => [X(p[0]), y, s * p[1]]), [0, -1, 0]);
      m.facets("body", fan(rect(0, JOIN, y, ny)).map((p): Vec3 => [X(p[0]), p[1], s * nw]), [0, 0, -s]);
    }
    m.facets("under", fan(rect(0, JOIN, -nw, nw)).map((p): Vec3 => [X(p[0]), ny, p[1]]), [0, -1, 0]);
    ahead(m, X, "under", fan(rect(-nw, nw, y, ny)), JOIN - 0.006);
  });
}

function windscreen(m: MeshBuilder, X: At, f: Face, cab: Cab): void {
  const g = f.glass, P = 0.415, d = f.depth;
  m.scope("windscreens", () => {
    const loop = rounded(-g.hw, g.hw, g.y[0], g.y[1], g.r);
    ahead(m, X, "screenGlass", fan(loop), d + 0.001);
    // the pillars between the three panes, bright strips standing off the glass
    for (const s of [1, -1]) plateAt(m, X, "pillar", rect(s * P - 0.018, s * P + 0.018, g.y[0] - 0.012, g.y[1] + 0.01), d - 0.022, 0.018);
    // the bright edge of the glass
    const q = rounded(-g.hw, g.hw, g.y[0], g.y[1], g.r), lines: Pt[][] = q.map((p, i): Pt[] => [p, q[(i + 1) % q.length]!]).filter((l) => Math.hypot(l[1]![0] - l[0]![0], l[1]![1] - l[0]![1]) > 1e-6);
    ahead(m, X, "pillar", bars(lines, cab === "low" ? 0.012 : 0.02), d - 0.004);
  });
  m.scope("wipers", () => {
    // pivots on the sill, the blades upright across the middle and the driver's pane
    const at: ReadonlyArray<readonly [Pt, Pt, Pt, Pt]> = cab === "low"
      ? [[[-0.02, 2.09], [-0.23, 2.39], [-0.18, 2.55], [-0.215, 2.24]], [[0.85, 2.09], [0.63, 2.4], [0.645, 2.56], [0.62, 2.24]]]
      : [[[-0.02, 2.42], [-0.38, 2.655], [-0.375, 2.79], [-0.335, 2.48]], [[0.79, 2.42], [0.435, 2.66], [0.42, 2.79], [0.485, 2.48]]];
    for (const w of at) {
      const V = (p: Pt, k: number): Vec3 => [X(d - k), p[1], -p[0]];
      m.rod("wiper", V(w[0], 0.03), V(w[1], 0.03), 0.011, 5);
      m.rod("wiper", V([w[0][0] + 0.03, w[0][1]], 0.032), V([w[1][0] + 0.02, w[1][1] - 0.03], 0.032), 0.007, 4);
      m.rod("wiper", V(w[2], 0.02), V(w[3], 0.02), 0.01, 4);
      plateAt(m, X, "body", rect(w[0][0] - 0.05, w[0][0] + 0.05, w[0][1] - 0.035, w[0][1] + 0.012), d - 0.055, 0.05);
    }
  });
}

function boxes(m: MeshBuilder, X: At, f: Face, cab: Cab): void {
  const box = (name: string, b: Box, ground: string, ink: string, text: readonly Pt[]): void => m.scope(name, () => {
    plateAt(m, X, "boxRim", rounded(b.u[0], b.u[1], b.y[0], b.y[1], b.r), -0.03, 0.03);
    ahead(m, X, ground, fan(rounded(b.u[0] + b.rim, b.u[1] - b.rim, b.y[0] + b.rim, b.y[1] - b.rim, Math.max(0.02, b.r - b.rim * 0.7))), -0.034);
    ahead(m, X, ink, moved(text, (b.u[0] + b.u[1]) / 2, (b.y[0] + b.y[1]) / 2), -0.038);
  });
  if (cab === "low") {
    // the olive number rollers and the black blind "Osaka Loop Line" the preserved car shows
    box("train number", f.number, "rollers", "rollerInk", moved(letters("M20", 0.15, 0.085, 0.06, 0.02), 0, -0.075));
    box("destination", f.sign, "black", "signInk", [...moved(signs(["oo", "saka", "kan", "jou", "sen"], 0.125, 0.105, 0.118, 0.011), 0.0, -0.035), ...moved(letters("OSAKA LOOP LINE", 0.028, 0.017, 0.006, 0.004), -0.1, -0.1)]);
  } else {
    box("train number", f.number, "blind", "black", moved(letters("541", 0.13, 0.085, 0.07, 0.02), 0, -0.065));
    box("destination", f.sign, "blind", "black", [...moved(signs(["yama", "te", "sen"], 0.14, 0.145, 0.19, 0.017), 0, -0.035), ...moved(letters("YAMANOTE LINE", 0.05, 0.03, 0.012, 0.007), 0, -0.105)]);
  }
}

const disc = (u: number, y: number, r: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + r * Math.cos(((i + 0.5) / n) * 2 * Math.PI), y + r * Math.sin(((i + 0.5) / n) * 2 * Math.PI)]);

function lamps(m: MeshBuilder, X: At, cab: Cab): void {
  m.scope("head lamps", () => {
    let y = 3.462, a = 0.136, front = -0.075;
    if (cab === "low") {
      // the twin sealed beams in an oval nose on the round housing of the single lamp they replaced
      y = 3.405; a = 0.1; front = -0.14;
      plateAt(m, X, "body", disc(0, 3.4, 0.212, 20), -0.06, 0.06);
      plateAt(m, X, "body", rounded(-0.205, 0.205, y - 0.118, y + 0.118, 0.117, 4), front, 0.08);
    } else {
      plateAt(m, X, "body", rounded(-0.29, 0.29, y - 0.163, y + 0.163, 0.16, 4), front, 0.075);
      // the lamps' plate sunk in the housing's raised rim
      const q = rounded(-0.262, 0.262, y - 0.135, y + 0.135, 0.13, 4);
      ahead(m, X, "recess", bars(q.map((p, i): Pt[] => [p, q[(i + 1) % q.length]!]).filter((l) => Math.hypot(l[1]![0] - l[0]![0], l[1]![1] - l[0]![1]) > 1e-6), 0.016), front - 0.004);
    }
    for (const s of [1, -1]) {
      plateAt(m, X, "lampRim", disc(s * a, y, 0.088, 16), front - 0.012, 0.012);
      ahead(m, X, "lampHead", fan(disc(s * a, y, 0.073, 16)), front - 0.017);
      // the sealed beam's reflector
      ahead(m, X, "pillar", fan(disc(s * a, y - 0.005, 0.02, 6)), front - 0.021);
    }
  });
  m.scope("tail lamps", () => {
    const u = cab === "low" ? 1.12 : 1.1, r = cab === "low" ? 0.1 : 0.088, t = cab === "low" ? 0.1 : 0.06;
    for (const s of [1, -1]) {
      // a tube off the face, the lens deep in it
      m.tube("body", "x", -s * u, 1.28, r, r - 0.018, X(0.02), X(-t), 14, 0, true);
      ahead(m, X, "black", fan(disc(s * u, 1.28, r - 0.014, 12)), -t * 0.35);
      ahead(m, X, "lampRed", fan(disc(s * u, 1.28, r - 0.03, 12)), -t * 0.35 - 0.005);
      plateAt(m, X, "body", rect(s * u + s * r - 0.016, s * u + s * r + 0.022, 1.255, 1.305), -0.05, 0.05);
    }
  });
}

/** A step of bent bar: its tread ahead of the face on two legs. */
function step(m: MeshBuilder, X: At, u: number, y: number, hw: number): void {
  m.rod("body", [X(-0.075), y, -(u - hw)], [X(-0.075), y, -(u + hw)], 0.011, 5);
  for (const s of [1, -1]) m.rod("body", [X(0), y, -(u + s * (hw - 0.012))], [X(-0.075), y, -(u + s * (hw - 0.012))], 0.009, 4);
}

function fittings(m: MeshBuilder, X: At, f: Face, cab: Cab): void {
  m.scope("steps", () => {
    for (const s of [1, -1]) { step(m, X, s * 0.4, f.steps, 0.095); step(m, X, s * 1.11, f.tailStep, 0.085); }
    // the tread plate over the coupler on its brackets
    const [hw, y] = f.plate;
    m.slab("body", [[X(0), y, -hw], [X(-0.13), y, -hw + 0.06], [X(-0.13), y, hw - 0.06], [X(0), y, hw]], [0, -0.022, 0]);
    for (const s of [1, -1]) m.slab("body", [[X(0), y - 0.022, s * 0.2], [X(-0.1), y - 0.022, s * 0.2], [X(0), y - 0.09, s * 0.2]], [0, 0, 0.012]);
  });
  m.scope("handles", () => {
    for (const s of [1, -1]) {
      const u = s * f.handles.u, [a, b] = [f.handles.y[0], f.handles.y[1]];
      m.rod("body", [X(-0.05), a, -u], [X(-0.05), b, -u], 0.011, 5);
      for (const y of [a + 0.01, b - 0.01]) m.rod("body", [X(0), y, -u], [X(-0.05), y, -u], 0.009, 4);
    }
  });
  if (cab === "high") m.scope("steel band", () => plateAt(m, X, "steelBand", rect(-1.292, 1.292, 2.134, 2.2), -0.012, 0.012));
  m.scope("jumper socket", () => {
    // the bracket under the driver's side with the round lid hanging ahead of it
    const u = 0.71;
    m.slab("body", [[X(0), 1.19, -u + 0.02], [X(-0.03), 1.19, -u + 0.02], [X(-0.13), 1.05, -u + 0.02], [X(-0.11), 0.96, -u + 0.02], [X(0), 0.99, -u + 0.02]], [0, 0, -0.03]);
    const c: Vec3 = [X(-0.13), 1.045, -u - 0.02], up: Vec3 = [0.34, 0.94, 0];
    m.rod("body", c, [c[0] + up[0] * 0.05, c[1] + up[1] * 0.05, c[2]], 0.105, 12);
  });
}

// ---------------------------------------------------------------------------
// the gear under the face: one drawing for both, the preserved car's half hidden behind a fence
// (the coupler and pipes from Kuha 103-149, -184 and -347)

function gear(m: MeshBuilder, X: At): void {
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, X(d1), X(d0), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  m.scope("coupler", () => {
    // the tight-lock coupler: a square head with its guide horn and pocket, air pipes' plate over it, the draft gear behind
    const y = 0.84;
    box("coupler", 0.0, 1.0, y - 0.07, y + 0.07, -0.07, 0.07);
    box("coupler", -0.2, 0.06, y - 0.15, y + 0.13, -0.19, 0.19);
    box("coupler", -0.16, 0.02, y + 0.13, y + 0.19, -0.11, 0.11);
    m.slab("couplerFace", [[X(-REACH), y - 0.1, 0.02], [X(-REACH), y + 0.08, 0.02], [X(-REACH), y + 0.08, 0.15], [X(-REACH), y - 0.1, 0.15]], [-0.05, 0, 0]);
    box("black", -0.204, -0.2, y - 0.1, y + 0.08, -0.15, -0.03);
    for (const s of [1, -1]) box("couplerFace", -0.215, 0.08, y - 0.18, y + 0.16, s * 0.2, s * 0.235);
    box("underSteel", 0.12, 0.34, y - 0.2, y + 0.16, -0.33, 0.33);
  });
  m.scope("end frame", () => {
    // the cross member, cases and hangers closing the view under the floor to the bogie
    box("under", 0.34, 0.5, 0.56, BODY.B - 0.004, -1.22, 1.22);
    box("underSteel", 0.26, 0.34, 0.6, 0.68, -1.2, 1.2);
    for (const s of [1, -1]) {
      box("underSteel", 0.16, 0.34, 0.72, 0.95, s * 0.5, s * 0.66);
      box("underSteel", 0.2, 0.34, 0.74, 0.97, s * 0.84, s * 1.12);
      m.rod("underSteel", [X(0.19), 0.84, s * 0.98], [X(0.14), 0.84, s * 0.98], 0.085, 10);
      box("under", 0.22, 0.27, 0.5, BODY.B - 0.004, s * 0.52, s * 0.57);
    }
  });
  m.scope("air pipes", () => {
    for (const s of [1, -1]) {
      // the single cock by the coupler, painted in the body's colour on its pipe
      m.rod("pipe", [X(0.34), 0.62, s * 0.55], [X(0.05), 0.53, s * 0.55], 0.024, 6);
      box("body", -0.02, 0.06, 0.48, 0.57, s * 0.505, s * 0.595);
      box("body", 0.0, 0.03, 0.5, 0.535, s * 0.44, s * 0.66);
      // three more at the corner, yellow, red and white, their pipes bending back along the side
      const cocks: ReadonlyArray<readonly [string, number, number]> = [["cockYellow", 1.1, 0.7], ["cockRed", 1.15, 0.63], ["cockWhite", 1.21, 0.555]];
      for (const c of cocks) {
        const z = s * c[1], y = c[2];
        m.rod("pipe", [X(0.06), y, z], [X(0.52), y, z], 0.022, 5);
        m.rod("pipe", [X(0.52), y, z], [X(0.98), y + 0.24, z], 0.022, 5);
        box(c[0], -0.02, 0.07, y - 0.032, y + 0.032, z - 0.035, z + 0.035);
        box(c[0], -0.05, 0.0, y - 0.018, y + 0.018, z - 0.02, z + 0.06 * s);
      }
      // the crossing pipe and the hose slung under it
      const slung: ReadonlyArray<Pt> = [[0.62, 0.6], [0.72, 0.46], [0.86, 0.41], [0.98, 0.47], [1.05, 0.58]];
      for (let i = 0; i + 1 < slung.length; i++) { const a = slung[i]!, b = slung[i + 1]!; m.rod("hose", [X(0.2), a[1], s * a[0]], [X(0.2), b[1], s * b[0]], 0.016, 4); }
    }
    m.rod("pipe", [X(0.24), 0.545, -1.1], [X(0.24), 0.545, 1.1], 0.02, 6);
  });
  m.scope("jumper hoses", () => {
    const loops: ReadonlyArray<ReadonlyArray<Vec3>> = [
      [[-0.1, 1.0, 0.7], [-0.13, 0.8, 0.72], [-0.13, 0.55, 0.76], [-0.1, 0.37, 0.85], [-0.02, 0.35, 0.92], [0.08, 0.48, 0.95], [0.22, 0.75, 0.94]],
      [[0.0, 0.97, 0.82], [-0.06, 0.78, 0.88], [-0.06, 0.55, 0.95], [-0.02, 0.44, 1.0], [0.08, 0.52, 1.03], [0.24, 0.78, 1.04]],
    ];
    for (const p of loops) for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!; m.rod("hose", [X(a[0]), a[1], -a[2]], [X(b[0]), b[1], -b[2]], 0.024, 5); }
  });
}

/** A driving end from its coupler over the join, X the place of d behind the face (the car facing +X). */
export function drawNose(m: MeshBuilder, X: At, cab: Cab): void {
  const f = FACE[cab];
  m.scope("nose", () => {
    plateAndEdge(m, X, f);
    windscreen(m, X, f, cab);
    boxes(m, X, f, cab);
    lamps(m, X, cab);
    fittings(m, X, f, cab);
    gear(m, X);
  });
}

