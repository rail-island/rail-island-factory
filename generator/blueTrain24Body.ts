// The body of the JNR 24 series coaches (blueTrain24.ts says which cars it shows): the side that tucks in under
// its crease, the roof cut down over both ends for the air conditioners that carry its curve on, the sleeper's
// recessed folding door, the dining car's outside-hung kitchen door, windows, stainless lines, marks and end walls.
//
// Positions are d, metres from the body's +X end (the sleeper's door end, the dining car's kitchen end), y over
// the rail, z off the centre line. Measured on rectified photographs (assets/blue-train-24/SOURCES.md).

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import { doorLeaves, openable, plugMove } from "./doors.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { Pt } from "./sliceLoft.ts";

export type Along = (d: number) => number;
export type Span = readonly [number, number];
export type BlueTrainCar = "sleeper" | "dining";

export const GAP = 0.25;
export const BLUE_LENGTH = 20.8;
/** The body between its end walls. */
export const L = BLUE_LENGTH - 2 * GAP;
/** Half the published 2,900 mm, at the crease; the side leans in a little up to the eaves and tucks in below the crease. */
export const HALF = 1.45;
export const LEAN = 0.985;
export const CREASE = 1.62;
export const TUCK = 0.115;
export const FOOT = 1.03;
/** The sleeper's foot drops round its door, to here over `DROP`, then slopes back up. */
export const LOW_FOOT = 0.94;
export const DROP: Span = [1.1, 1.27];
export const EAVES = 3.47;
export const CROWN = 4.045;
/** The air conditioners' crown: the published 4,090 mm. */
export const TOP = 4.09;
/** How far from each end the roof is cut down to the deck the air conditioner stands on. */
export const CUT = 1.72;
const STEP = 0.025;
/** The stainless lines: under the windows and along the foot. */
export const LINE: Span = [1.885, 1.965];
export const FOOT_LINE: Span = [1.115, 1.178];

/** The roof between the eaves and the crown, the low deck and its edge over the end wall: [z, y]. */
const ROOF: readonly Pt[] = [[1.375, 3.53], [1.28, 3.605], [1.155, 3.685], [0.93, 3.81], [0.68, 3.915], [0.36, 4.01]];
const DECK: readonly number[] = [3.53, 3.6, 3.635, 3.642, 3.646, 3.65];
const LIP: readonly number[] = [3.5, 3.545, 3.57, 3.578, 3.582, 3.585];

const inward = (d: number): number => Math.min(d, L - d);
const footAt = (u: BlueTrainCar, d: number): number => {
  if (u === "dining" || d >= DROP[1]) return FOOT;
  return d <= DROP[0] ? LOW_FOOT : LOW_FOOT + ((FOOT - LOW_FOOT) * (d - DROP[0])) / (DROP[1] - DROP[0]);
};
/** The side's half width at height y. */
export const skin = (y: number): number =>
  y < CREASE ? HALF - (TUCK * (CREASE - y)) / (CREASE - FOOT) : HALF * (1 - ((1 - LEAN) * (y - CREASE)) / (EAVES - CREASE));

/** The kit's lofted shell with this body's tucked-in side, its dropped foot and its roof. */
export const reshape24 = (u: BlueTrainCar) => (b: SliceBody): SliceBody => {
  const ends = [0, 0.07, CUT, CUT + STEP];
  const stations = [...new Set([...ends, ...ends.map((d) => L - d), ...(u === "sleeper" ? DROP : []), 7.2, L / 2, 13.1])].map((d) => Math.round(d * 1000) / 1000).sort((p, q) => p - q);
  const at = (d: number, k: number): number => {
    const e = inward(d), [full, deck, lip] = k < ROOF.length ? [ROOF[k]![1], DECK[k]!, LIP[k]!] : [CROWN, 3.65, 3.586];
    return e >= CUT + STEP - 1e-6 ? full : e > CUT + 1e-6 ? deck + ((full - deck) * (e - CUT)) / STEP : e >= 0.07 - 1e-6 ? deck : lip + ((deck - lip) * e) / 0.07;
  };
  return {
    ...b, stations, foldLower: true, lean: LEAN,
    w: () => HALF, B: (d) => footAt(u, d), wl: (d) => skin(footAt(u, d)), A: (d) => footAt(u, d) + 0.006, wa: (d) => skin(footAt(u, d) + 0.006), Y: () => CREASE, S: () => EAVES,
    C: (d) => at(d, ROOF.length),
    arcProfile: (d) => ROOF.map(([z], k): Pt => [z, at(d, k)]),
  };
};
/** Whether d lies on the upright face where the roof is cut down. */
export const onCut = (d: number): boolean => inward(d) > CUT && inward(d) < CUT + STEP;

/** The roof's height at z on the full arch. */
const archY = (z: number): number => {
  const t: Pt[] = [[0, CROWN], ...[...ROOF].reverse(), [HALF * LEAN, EAVES]], a = Math.abs(z);
  for (let i = 0; i + 1 < t.length; i++) {
    const [p, q] = [t[i]!, t[i + 1]!];
    if (a <= q[0]) return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]);
  }
  return EAVES;
};

// --- small helpers --------------------------------------------------------------------------------

export function fan(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  m.facets(mat, pts.slice(1, -1).flatMap((p, i) => [pts[0]!, p, pts[i + 2]!]), n);
}
export const slabX = (m: MeshBuilder, mat: string, X: Along, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void =>
  block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
/** A prism along the car. */
export const along = (m: MeshBuilder, mat: string, ring: Pt[], X: Along, d0: number, d1: number): void => m.sweep(mat, "x", ring, Math.min(X(d0), X(d1)), ring, Math.max(X(d0), X(d1)));
/** A prism across the car on side s between |z| = z0 and z1. */
export function across(m: MeshBuilder, mat: string, ring: Pt[], s: number, z0: number, z1: number): void {
  const [a, c] = side(s, z0, z1);
  m.sweep(mat, "z", ring, a, ring, c);
}
/** A rounded rectangle, counter-clockwise, `n` steps a corner. */
export function round(u0: number, u1: number, v0: number, v1: number, r: number, n = 4): Pt[] {
  const q = Math.min(r, (u1 - u0) / 2 - 0.0005, (v1 - v0) / 2 - 0.0005), out: Pt[] = [];
  for (const [cu, cv, a0] of [[u1 - q, v1 - q, 0], [u0 + q, v1 - q, 90], [u0 + q, v0 + q, 180], [u1 - q, v0 + q, 270]] as const)
    for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; out.push([cu + q * Math.cos(a), cv + q * Math.sin(a)]); }
  return out;
}
const fanOf = (p: readonly Pt[]): Pt[] => p.slice(1, -1).flatMap((v, i) => [p[0]!, v, p[i + 2]!]);
const ringOf = (o: readonly Pt[], n: readonly Pt[]): Pt[] => o.flatMap((v, i) => { const j = (i + 1) % o.length; return [v, o[j]!, n[j]!, v, n[j]!, n[i]!]; });
const rect = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

/** One side of the car being drawn. */
export interface Side { m: MeshBuilder; b: SliceBody; X: Along; s: number }
const decal = (q: Side, mat: string, tris: Pt[], proud = 0.005): void => sideDecal(q.m, q.b, q.X, q.s, mat, tris, proud);
/** A panel on the side, bent at the crease where it crosses it. */
function panel(q: Side, mat: string, d: Span, y: Span, proud: number, depth: number): void {
  const cuts = y[0] < CREASE - 1e-6 && y[1] > CREASE + 1e-6 ? [y[0], CREASE, y[1]] : [...y];
  for (let i = 0; i + 1 < cuts.length; i++) sidePanel(q.m, q.b, q.X, q.s, mat, d[0], d[1], cuts[i]!, cuts[i + 1]!, proud, depth);
}

// --- the side -------------------------------------------------------------------------------------

/** A pane: d span, sill and head, corner radius; `frost` the white toilet glass, `frame` its bright frame's width. */
export interface Pane { d: Span; y: Span; r: number; frost?: true; frame?: number }

/** The glass in a thin bright frame with the dark rubber inside it. */
export function windows(q: Side, panes: readonly Pane[]): void {
  q.m.scope("windows", () => panes.forEach((p, i) => q.m.scope(`window ${i + 1}`, () => {
    const o = (k: number): Pt[] => round(p.d[0] - k, p.d[1] + k, p.y[0] - k, p.y[1] + k, p.r + k, 3);
    const f = p.frame ?? 0.02, g = 0.012, glass = o(0), lip = o(g);
    decal(q, "frameSilver", ringOf(o(g + f), lip));
    decal(q, "rubber", ringOf(lip, glass));
    decal(q, p.frost ? "btFrost" : "glass", fanOf(glass));
  })));
}

/** The two stainless lines, standing off the paint: each between its stops. */
export function lines(q: Side, waist: readonly Span[], foot: readonly Span[]): void {
  q.m.scope("stainless lines", () => {
    for (const d of waist) panel(q, "btLine", d, LINE, 0.007, 0.012);
    for (const d of foot) panel(q, "btLine", d, FOOT_LINE, 0.007, 0.012);
  });
}

/** A slatted louvre in a sunk frame. */
export function louvre(q: Side, d: Span, y: Span, n: number, gap: string): void {
  q.m.scope("louvre", () => {
    decal(q, gap, fanOf(rect(d[0], d[1], y[0], y[1])), 0.004);
    const t = (y[1] - y[0]) / n;
    for (let k = 0; k < n; k++) panel(q, "btBlue", [d[0] + 0.02, d[1] - 0.02], [y[0] + (k + 0.3) * t, y[0] + (k + 0.86) * t], 0.012, 0.01);
  });
}

/** A grab rail standing in its dark upright recess. */
export function grabRail(q: Side, d: number, y: Span): void {
  q.m.scope("grab rail", () => {
    const w = 0.038;
    for (const [a, c] of [[y[0], Math.min(CREASE, y[1])], [CREASE, y[1]]] as const) if (c > a + 1e-6) decal(q, "btShade", fanOf(rect(d - w, d + w, a, c)), 0.004);
    panel(q, "btBlue", [d - 0.013, d + 0.013], [y[0] + 0.03, y[1] - 0.03], 0.03, 0.022);
  });
}

/** A service hatch: its seam. */
export function hatch(q: Side, d: Span, y: Span): void {
  decal(q, "btShade", ringOf(round(d[0], d[1], y[0], y[1], 0.03, 2), round(d[0] + 0.009, d[1] - 0.009, y[0] + 0.009, y[1] - 0.009, 0.025, 2)), 0.004);
  for (const a of [d[0] + 0.05, d[1] - 0.05]) for (const c of [y[0] + 0.05, y[1] - 0.05]) decal(q, "btShade", fanOf(ngon(6, 0.011, 0, a, c)), 0.004);
}

/** The narrow emergency door by the corridor's end: its seams, the rain strip bent over its head, its pane. */
export function emergencyDoor(q: Side, d: Span, y: Span, pane: Pane): void {
  q.m.scope("emergency door", () => {
    for (const a of [d[0], d[1] - 0.012]) for (const c of [[y[0], CREASE], [CREASE, y[1] - 0.07]] as const) decal(q, "btShade", fanOf(rect(a, a + 0.012, c[0], c[1])), 0.01);
    decal(q, "btShade", fanOf(rect(d[0], d[1], 1.69, 1.7)), 0.004);
    const o = round(d[0] - 0.03, d[1] + 0.03, y[1] - 0.3, y[1], 0.08, 2), i = round(d[0] - 0.005, d[1] + 0.005, y[1] - 0.275, y[1] - 0.025, 0.06, 2);
    // the upper two corners only: the strip ends just down the sides
    const k = o.length / 4 * 2, strip: Pt[] = [];
    for (let j = 0; j + 1 < k; j++) strip.push(o[j]!, o[j + 1]!, i[j + 1]!, o[j]!, i[j + 1]!, i[j]!);
    decal(q, "btSeamBlue", strip, 0.014);
  });
  windows(q, [pane]);
}

/** The pair of round side lamps one over the other. */
export function sideLamps(q: Side, d: number, y: number): void {
  q.m.scope("side lamps", () => {
    for (const k of [-0.07, 0.07]) {
      decal(q, "btShade", fanOf(ngon(10, 0.042, 0, d, y + k)), 0.005);
      const c = ngon(8, 0.026, 0, 0, 0), z = skin(y + k);
      q.m.slab("btSideLamp", c.map(([a, e]): Vec3 => [q.X(d) + a, y + k + e, q.s * (z + 0.022)]), [0, 0, -q.s * 0.03]);
    }
  });
}

// --- the marks ------------------------------------------------------------------------------------

type Glyph = ReadonlyArray<ReadonlyArray<Pt>>;
/** The class letters O, Ha, Ne, Shi in katakana and the characters for sleeping berth, as strokes in a unit cell. */
const SIGNS: Record<string, Glyph> = {
  O: [[[0.05, 0.72], [0.95, 0.72]], [[0.62, 1], [0.62, 0], [0.42, 0.08]], [[0.62, 0.72], [0.08, 0.12]]],
  Ha: [[[0.36, 0.82], [0.28, 0.42], [0.04, 0.06]], [[0.62, 0.86], [0.8, 0.45], [0.97, 0.06]]],
  Ne: [[[0.45, 1], [0.58, 0.86]], [[0.12, 0.76], [0.85, 0.76], [0.1, 0.24]], [[0.5, 0.5], [0.5, 0]], [[0.62, 0.42], [0.92, 0.2]]],
  Shi: [[[0.16, 0.92], [0.42, 0.78]], [[0.06, 0.62], [0.32, 0.48]], [[0.1, 0.06], [0.52, 0.22], [0.94, 0.76]]],
  B: [[[0.15, 0], [0.15, 1], [0.7, 1], [0.84, 0.78], [0.7, 0.54], [0.15, 0.54]], [[0.7, 0.54], [0.9, 0.28], [0.72, 0], [0.15, 0]]],
  Shin: [[[0.5, 1], [0.5, 0.88]], [[0.04, 0.72], [0.04, 0.87], [0.96, 0.87], [0.96, 0.72]], [[0.24, 0.7], [0.24, 0]], [[0.4, 0.7], [0.9, 0.7], [0.9, 0.46], [0.4, 0.46]], [[0.36, 0.58], [0.9, 0.58]], [[0.42, 0.32], [0.86, 0.32], [0.4, 0]], [[0.52, 0.28], [0.95, 0]]],
  Dai: [[[0.48, 1], [0.18, 0.6], [0.86, 0.6]], [[0.68, 0.8], [0.92, 0.5]], [[0.2, 0.4], [0.8, 0.4], [0.8, 0], [0.2, 0], [0.2, 0.4]]],
};
/** A glyph's strokes as triangles in (u, v), its cell w by h at (u0, v0). */
function strokes(g: Glyph, u0: number, v0: number, w: number, h: number, t: number): Pt[] {
  const out: Pt[] = [];
  for (const line of g) for (let k = 0; k + 1 < line.length; k++) {
    const [p, q] = [line[k]!, line[k + 1]!];
    const a: Pt = [u0 + p[0] * w, v0 + p[1] * h], c: Pt = [u0 + q[0] * w, v0 + q[1] * h], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const nx = (-(c[1] - a[1]) / len) * t, ny = ((c[0] - a[0]) / len) * t;
    const o: Pt[] = [[a[0] + nx, a[1] + ny], [c[0] + nx, c[1] + ny], [c[0] - nx, c[1] - ny], [a[0] - nx, a[1] - ny]];
    out.push(o[0]!, o[1]!, o[2]!, o[0]!, o[2]!, o[3]!);
  }
  return out;
}
/** Triangles in reading direction u about d, on side s. */
const reading = (q: Side, d: number, tris: Pt[]): Pt[] => tris.map(([u, v]): Pt => [d - q.s * u, v]);

/** The running number: small class letters, tall digits, centred at d. */
export function runningNumber(q: Side, letters: readonly string[], digits: string, d: number, y: number): void {
  const w = 0.08, gap = 0.022, h = 0.125, dw = h * 0.58, dg = h * 0.18, u1 = letters.length * (w + gap), total = u1 + strokeWidth(digits, dw, dg);
  const tris = letters.flatMap((k, i) => strokes(SIGNS[k]!, i * (w + gap) - total / 2, y, w, 0.085, 0.0055));
  tris.push(...strokeText(digits, u1 - total / 2, y, h, dw, dg, false, h * 0.14).map(([u, v]): Pt => [u, v]));
  q.m.scope("running number", () => decal(q, "btNumber", reading(q, d, tris), 0.004));
}

/** A white plate with a dark rim, its middle at (d, y). */
function plate(q: Side, d: number, y: number, w: number, h: number, r: number, ink: Pt[] = []): void {
  decal(q, "btInk", ringOf(round(d - w / 2 - 0.011, d + w / 2 + 0.011, y - h / 2 - 0.011, y + h / 2 + 0.011, r + 0.011, 3), round(d - w / 2, d + w / 2, y - h / 2, y + h / 2, r, 3)), 0.005);
  decal(q, "btSign", fanOf(round(d - w / 2, d + w / 2, y - h / 2, y + h / 2, r, 3)), 0.005);
  if (ink.length) decal(q, "btInk", reading(q, d, ink.map(([u, v]): Pt => [u, y + v])), 0.008);
}
/** "B sleeping berth" over the door and the three stars of its class beside it. */
export function berthSign(q: Side, d: number, y: number): void {
  q.m.scope("berth sign", () => {
    plate(q, d, y, 0.39, 0.115, 0.055, [...strokes(SIGNS.B!, -0.155, -0.036, 0.055, 0.072, 0.005), ...strokes(SIGNS.Shin!, -0.06, -0.04, 0.085, 0.08, 0.0045), ...strokes(SIGNS.Dai!, 0.07, -0.04, 0.08, 0.08, 0.005)]);
    for (let i = 0; i < 3; i++) {
      const c = d + 0.275 + i * 0.068, star = Array.from({ length: 10 }, (_, k): Pt => { const r = k % 2 ? 0.015 : 0.037, a = Math.PI / 2 + (k * Math.PI) / 5; return [c + r * Math.cos(a), y + 0.008 + r * Math.sin(a)]; });
      decal(q, "btSign", star.flatMap((p, k) => [[c, y + 0.008] as Pt, p, star[(k + 1) % 10]!]), 0.005);
    }
  });
}
/** The car's number in the train on its plate, or the no-smoking sign (a ring). */
export function carPlate(q: Side, d: number, y: number, what: string): void {
  q.m.scope("plate", () => {
    const ink = what === "ring" ? ringOf(ngon(10, 0.045, 0, 0, 0.012), ngon(10, 0.03, 0, 0, 0.012)) : strokeText(what, -0.028, -0.045, 0.085, 0.056, 0, false, 0.014).map(([u, v]): Pt => [u, v]);
    plate(q, d, y, 0.13, 0.15, 0.012, ink);
  });
}
/** The destination sign: a framed box, its words as bars (the photographed ones cannot be read). */
export function destination(q: Side, d: number, y: number): void {
  q.m.scope("destination sign", () => {
    const o = (k: number): Pt[] => round(d - 0.3 - k, d + 0.3 + k, y - 0.11 - k, y + 0.11 + k, 0.03 + k, 3);
    decal(q, "frameSilver", ringOf(o(0.022), o(0)), 0.005);
    decal(q, "btSign", fanOf(o(0)), 0.005);
    const bars = [rect(-0.26, -0.1, 0.02, 0.07), rect(-0.26, -0.1, -0.06, -0.01), rect(-0.03, 0.09, -0.05, 0.06), rect(0.14, 0.26, -0.05, 0.06)];
    decal(q, "btInk", reading(q, d, bars.slice(2).flatMap(fanOf).map(([u, v]): Pt => [u, y + v])), 0.008);
    decal(q, "btSignRed", reading(q, d, bars.slice(0, 2).flatMap(fanOf).map(([u, v]): Pt => [u, y + v])), 0.008);
  });
}

// --- the doors ------------------------------------------------------------------------------------

/** The kit cuts a doorway 18 mm inside the span it is given. */
const CUT_IN = 0.018;
/** The leaves' outer face: upright, far behind the skin at the crease and nearly flush at the sill. */
export const LEAF_Z = 1.312;
/** The folding door's leaves and opening as the kit takes them: the clear opening is 18 mm less each way. */
export const FOLDING: { d: Span; y: Span } = { d: [0.303, 0.999], y: [0.965, 3.198] };

/** The sleeper's folding door: two narrow leaves with long round-ended panes, standing back in a deep blue recess. */
export function foldingDoor(m: MeshBuilder, X: Along, s: number): void {
  const a = FOLDING.d[0] + CUT_IN, c = FOLDING.d[1] - CUT_IN, y0 = FOLDING.y[0] + CUT_IN, y1 = FOLDING.y[1] - CUT_IN;
  const xs: Span = [Math.min(X(a), X(c)), Math.max(X(a), X(c))], back = LEAF_Z - 0.03, clear = 0.004;
  m.scope("recess", () => {
    for (const [x, e] of [[xs[0], 1], [xs[1], -1]] as const) {
      const edge: Pt[] = [[skin(y0) - 0.002, y0], [HALF - 0.002, CREASE], [skin(y1) - 0.002, y1], [back, y1], [back, y0]];
      m.slab("btRecess", edge.map(([z, y]): Vec3 => [x + e * 0.003, y, s * z]), [-e * 0.014, 0, 0]);
    }
    block(m, "btRecess", xs[0] + 0.003, xs[1] - 0.003, y1 - 0.003, y1 + 0.01, ...side(s, back, skin(y1) - 0.002));
    // the bright sill under the leaves
    block(m, "btSill", xs[0] - 0.01, xs[1] + 0.01, y0 - 0.014, y0 + 0.006, ...side(s, back, skin(y0) + 0.03));
  });
  // both leaves fold against the jamb toward the middle of the car
  const leaves = doorLeaves(xs[0] + clear, xs[1] - clear, s, { kind: "fold", leaves: 2, from: X(1) < X(0) ? "low" : "high" });
  const lo = y0 + 0.008, hi = y1 - 0.006;
  openable(m, (mm, o) => {
    leaves.forEach((leaf, i) =>
      mm.moved(leaf.move(o, s * LEAF_Z), () => {
        mm.scope("leaf", () => block(mm, "btDoor", leaf.x0, leaf.x1, lo, hi, ...side(s, back, LEAF_Z)));
        const mid = (leaf.x0 + leaf.x1) / 2, w = 0.098;
        const face = (mat: string, pts: readonly Pt[], proud: number) => mm.facets(mat, pts.map(([x, y]): Vec3 => [x, y, s * (LEAF_Z + proud)]), [0, 0, s]);
        const o0 = round(mid - w - 0.014, mid + w + 0.014, 2.016, 3.024, w + 0.014, 5), o1 = round(mid - w, mid + w, 2.03, 3.01, w, 5);
        mm.scope("frame", () => face("btRim", ringOf(o0, o1), 0.003));
        mm.scope("glass", () => face("glass", fanOf(o1), 0.003));
        // the rubber closing the joint between the leaves and the pale pull plate beside it
        const meet = i === 0 ? leaf.x1 : leaf.x0, k = i === 0 ? -1 : 1;
        mm.scope("rubber", () => face("rubber", fanOf(rect(Math.min(meet - k * 0.0055, meet + k * 0.012), Math.max(meet - k * 0.0055, meet + k * 0.012), lo, hi)), 0.0025));
        if ((s > 0) === (i === 1)) mm.scope("pull plate", () => face("btSill", fanOf(round(Math.min(meet + k * 0.02, meet + k * 0.065), Math.max(meet + k * 0.02, meet + k * 0.065), 1.83, 2.0, 0.01, 1)), 0.003));
      }));
  });
}

/** The dining car's kitchen door: a flush leaf on the outside of the body, hung in the long cover over it. */
export const KITCHEN: { d: Span; y: Span } = { d: [0.83, 1.72], y: [1.192, 3.02] };
export const COVER: { d: Span; y: Span } = { d: [0.72, 2.61], y: [3.035, 3.262] };
export const KITCHEN_PANE: Pane = { d: [0.975, 1.555], y: [2.375, 2.9], r: 0.085, frame: 0.032 };

export function kitchenDoor(m: MeshBuilder, b: SliceBody, X: Along, s: number): void {
  const [d0, d1] = KITCHEN.d, slide = X(d1 - 0.005) - X(d0);
  openable(m, (mm, o) =>
    mm.moved(plugMove(o, s, slide, 0.032), () => {
      const q: Side = { m: mm, b, X, s };
      mm.scope("leaf", () => panel(q, "btBlue", KITCHEN.d, KITCHEN.y, 0.016, 0.012));
      mm.scope("line", () => panel(q, "btLine", [d0 + 0.003, d1 - 0.003], LINE, 0.021, 0.006));
      // the shadow along its edges
      mm.scope("seam", () => { for (const d of [d0, d1 - 0.01]) for (const y of [[KITCHEN.y[0], CREASE], [CREASE, LINE[0]], [LINE[1], KITCHEN.y[1]]] as const) decal(q, "btShade", fanOf(rect(d, d + 0.01, y[0], y[1])), 0.018); });
      const p = KITCHEN_PANE, at = (k: number): Pt[] => round(p.d[0] - k, p.d[1] + k, p.y[0] - k, p.y[1] + k, p.r + k);
      mm.scope("frame", () => { decal(q, "btFrame", ringOf(at(0.04), at(0.01)), 0.021); decal(q, "rubber", ringOf(at(0.01), at(0)), 0.021); });
      mm.scope("glass", () => decal(q, "glass", fanOf(at(0)), 0.021));
    }));
  const q: Side = { m, b, X, s };
  m.scope("rail cover", () => {
    panel(q, "btBlue", COVER.d, COVER.y, 0.07, 0.08);
    panel(q, "btShade", [COVER.d[0], COVER.d[1]], [COVER.y[0] - 0.006, COVER.y[0]], 0.066, 0.06);
  });
  m.scope("guide rail", () => panel(q, "btLine", [d1 + 0.01, 2.42], [1.262, 1.282], 0.01, 0.014));
}

// --- the roof -------------------------------------------------------------------------------------

/** A strip on the roof's curve between half widths z0 and z1 (z0 < z1), `proud` over the arch, on side s. */
function roofPatch(m: MeshBuilder, mat: string, X: Along, s: number, d0: number, d1: number, z0: number, z1: number, up: (z: number) => number): void {
  const zs = [z0, ...ROOF.map(([z]) => z).filter((z) => z > z0 + 1e-6 && z < z1 - 1e-6).sort((a, c) => a - c), z1];
  for (let i = 0; i + 1 < zs.length; i++) {
    const [a, c] = [zs[i]!, zs[i + 1]!];
    fan(m, mat, [[X(d0), up(a), s * a], [X(d1), up(a), s * a], [X(d1), up(c), s * c], [X(d0), up(c), s * c]], [0, 1, 0]);
  }
}

/** The welded seams of the roof plates and the gutter along the eaves. */
export function roofPlates(m: MeshBuilder, X: Along): void {
  m.scope("roof seams", () => {
    const n = 8, from = CUT + STEP + 0.01, step = (L - 2 * from) / n;
    for (const s of [1, -1]) {
      for (let k = 1; k < n; k++) roofPatch(m, "btSeam", X, s, from + k * step - 0.008, from + k * step + 0.008, 0, 1.4, (z) => archY(z) + 0.003);
      roofPatch(m, "btSeam", X, s, from, L - from, 0.985, 1.0, (z) => archY(z) + 0.005);
    }
  });
  m.scope("gutters", () => { for (const s of [1, -1]) slabX(m, "btGutter", X, 0.02, L - 0.02, EAVES - 0.038, EAVES + 0.008, s * (HALF * LEAN - 0.03), s * (HALF * LEAN + 0.022)); });
}

/** The height of the air conditioner's top at z: the roof's own curve carried on over the deck. */
const unitY = (z: number): number => archY(z) + (TOP - CROWN);
const UNIT_HALF = 0.97;

/** The air conditioner over an end: upright sides and end, the roof's curve over it, two (sleeper) or four dark fan grilles a side. */
export function airConditioner(m: MeshBuilder, X: Along, near: boolean, u: BlueTrainCar): void {
  const at = (d: number): number => (near ? d : L - d), sleeper = u === "sleeper";
  m.scope(near ? "front air conditioner" : "rear air conditioner", () => {
    const zs = [UNIT_HALF, 0.68, 0.36, 0], top = zs.map((z): Pt => [z, unitY(z)]);
    const ring: Pt[] = [[UNIT_HALF, 3.62], ...top, ...top.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y]), [-UNIT_HALF, 3.62]];
    along(m, "btUnit", ring, X, at(0.05), at(CUT + 0.05));
    const P = (mat: string, d0: number, d1: number, z0: number, z1: number, k: number) => { for (const s of [1, -1]) roofPatch(m, mat, X, s, at(d0), at(d1), z0, z1, (z) => unitY(z) + k); };
    // the pale lids, their joints left open
    const fans = sleeper ? 2 : 4, w = sleeper ? 0.36 : 0.23, a = 0.17, end = a + fans * w;
    P("btUnitTop", a - 0.06, end + 0.03, 0.03, 0.9, 0.004);
    P("btUnitTop", end + 0.045, CUT - 0.05, 0.03, 0.9, 0.004);
    m.scope("fan grilles", () => { for (let k = 0; k < fans; k++) P("btFan", a + k * w + 0.02, a + (k + 1) * w - 0.02, 0.28, 0.8, 0.008); });
    m.scope("side", () => {
      for (const s of [1, -1]) {
        const flat = (mat: string, d0: number, d1: number, y0: number, y1: number, k: number) => fan(m, mat, [[X(at(d0)), y0, s * (UNIT_HALF + k)], [X(at(d1)), y0, s * (UNIT_HALF + k)], [X(at(d1)), y1, s * (UNIT_HALF + k)], [X(at(d0)), y1, s * (UNIT_HALF + k)]], [0, 0, s]);
        // the lid's drip edge; the sleeper's side is plain with its bolts, the dining car's has slots and a pull
        slabX(m, "btUnitTop", X, at(0.1), at(CUT - 0.02), unitY(UNIT_HALF) - 0.03, unitY(UNIT_HALF) - 0.008, s * (UNIT_HALF - 0.01), s * (UNIT_HALF + 0.014));
        if (sleeper) for (const d of [0.25, 0.7, 1.15, 1.6]) flat("btSeam", d, d + 0.022, 3.69, 3.712, 0.003);
        else {
          for (let k = 0; k < 9; k++) flat("btFan", 0.62 + k * 0.055, 0.648 + k * 0.055, 3.735, 3.785, 0.003);
          flat("btFan", 0.2, 0.5, 3.69, 3.76, 0.003);
          flat("btFan", 1.3, 1.58, 3.69, 3.76, 0.003);
        }
        slabX(m, "btFan", X, at(0.07), at(CUT), 3.645, 3.668, s * (UNIT_HALF - 0.01), s * (UNIT_HALF + 0.02));
      }
    });
    // the two grab loops under the curve of its end
    m.scope("grab loops", () => {
      const x = X(at(0.05)), e = near ? 1 : -1;
      for (const s of [1, -1]) {
        const p: Vec3 = [x, 3.72, s * 0.84], q: Vec3 = [x, 3.84, s * 0.62], out = e * 0.04;
        m.rod("btUnit", [x + out, p[1], p[2]], [x + out, q[1], q[2]], 0.009, 5);
        for (const r of [p, q]) m.rod("btUnit", [x - e * 0.01, r[1], r[2]], [x + out, r[1], r[2]], 0.009, 5);
      }
    });
  });
}

// --- the ends -------------------------------------------------------------------------------------

/** One end wall: the gangway's rubber hoop round a pale door, tail lamps, the end damper's crank and rods, grab loops, corner plates, cables. */
export function endWall(m: MeshBuilder, X: Along, e: number, foot: number): void {
  const wall = X(e > 0 ? 0 : L);
  const x = (out: number): number => wall + e * out;
  /** u: metres to the right as one looks at the wall. */
  const Z = (u: number): number => -e * u;
  const box = (mat: string, a: number, c: number, y0: number, y1: number, u0: number, u1: number) => block(m, mat, Math.min(x(a), x(c)), Math.max(x(a), x(c)), y0, y1, Math.min(Z(u0), Z(u1)), Math.max(Z(u0), Z(u1)));
  const face = (mat: string, tris: readonly Pt[], out: number) => m.facets(mat, tris.map(([u, y]): Vec3 => [x(out), y, Z(u)]), [e, 0, 0]);
  const rod = (mat: string, a: Vec3, c: Vec3, r: number, n = 5, ends = true) => m.rod(mat, [x(a[0]), a[1], Z(a[2])], [x(c[0]), c[1], Z(c[2])], r, n, ends);
  m.scope("corner plates", () => {
    for (const k of [1, -1]) {
      const o: Pt[] = [[1.235, foot + 0.02], [skin(foot + 0.02) - 0.008, foot + 0.02], [HALF - 0.008, CREASE], [skin(3.4) - 0.008, 3.4], [1.235, 3.4]];
      m.slab("btBlue", o.map(([u, y]): Vec3 => [x(0.035), y, Z(k * u)]), [-e * 0.043, 0, 0]);
    }
  });
  m.scope("gangway", () => {
    const reach = 0.22, y0 = 1.06, h = 3.36;
    /** A closed hoop between two depths: half width w, members t wide. */
    const hoop = (mat: string, a: number, c: number, k: number, t: number) => {
      const w = 0.545 - k, top = h - k, low = y0 + k, r = 0.13;
      const arc = Array.from({ length: 4 }, (_, j): Pt => { const q = (j / 3) * (Math.PI / 2); return [w - r + r * Math.cos(q), top - r + r * Math.sin(q)]; });
      const ring: Pt[] = [...arc, ...[...arc].reverse().map(([z, y]): Pt => [-z, y])];
      m.sweep(mat, "x", ring, x(a), ring, x(c));
      for (const s of [1, -1]) box(mat, a, c, low + 0.05, top - r, s * (w - t), s * w);
      const sill: Pt[] = [[-w, low + 0.05], [-w + 0.05, low], [w - 0.05, low], [w, low + 0.05]];
      m.sweep(mat, "x", sill, x(a), sill, x(c));
    };
    m.scope("bellows", () => {
      const n = 2, t = (reach - 0.045) / n;
      for (let k = 0; k < n; k++) { hoop("btHoopDark", k * t, (k + 0.5) * t, 0.03, 0.05); hoop("btHoop", (k + 0.5) * t, (k + 1) * t, 0.005, 0.07); }
    });
    m.scope("rim", () => hoop("btHoopRim", reach - 0.045, reach, 0, 0.055));
  });
  m.scope("end door", () => {
    face("btHoopDark", fanOf(rect(-0.47, 0.47, 1.12, 3.24)), 0.004);
    face("btEndDoor", fanOf(rect(-0.42, 0.42, 1.14, 3.2)), 0.008);
    face("btSeamGrey", fanOf(rect(-0.4, 0.34, 2.02, 2.032)), 0.011);
    face("btSeamGrey", fanOf(rect(0.385, 0.4, 1.16, 3.16)), 0.011);
    face("rubber", ringOf(round(-0.262, 0.262, 2.118, 2.942, 0.072, 3), round(-0.25, 0.25, 2.13, 2.93, 0.06, 3)), 0.011);
    m.scope("glass", () => face("glass", fanOf(round(-0.25, 0.25, 2.13, 2.93, 0.06, 3)), 0.011));
    // the foot plate's dark well
    face("btHoopDark", fanOf(Array.from({ length: 9 }, (_, k): Pt => { const a = (k / 8) * Math.PI; return [0.31 * Math.cos(a), 1.2 + 0.33 * Math.sin(a)]; })), 0.012);
  });
  m.scope("tail lamps", () => {
    for (const k of [1, -1]) {
      const disc = (mat: string, r0: number, r1: number, a: number, c: number, n: number) => {
        const g = ngon(n, r0, Math.PI / n, Z(k * 1.01), 1.74), h = ngon(n, r1, Math.PI / n, Z(k * 1.01), 1.74);
        m.sweep(mat, "x", g, x(a), h, x(c), false);
        fan(m, mat, h.map(([z, y]): Vec3 => [x(c), y, z]), [e, 0, 0]);
      };
      disc("btBlue", 0.135, 0.125, -0.005, 0.04, 14);
      disc("btShade", 0.095, 0.09, 0.04, 0.075, 12);
      disc("lampRed", 0.07, 0.045, 0.075, 0.1, 12);
    }
  });
  // the damper between the cars: a long rod over the gangway to a crank, its cylinder and the rod out to the corner
  m.scope("end damper", () => {
    box("btGear", -0.005, 0.09, 3.3, 3.46, -0.6, -0.52);
    rod("btGear", [0.07, 3.43, -0.56], [0.07, 3.37, 1.1], 0.016);
    box("btGear", -0.005, 0.1, 3.28, 3.4, 1.06, 1.17);
    rod("btGear", [0.1, 3.34, 1.11], [0.1, 3.0, 0.84], 0.026);
    const c = ngon(8, 0.052, 0, x(0.09), 2.95);
    m.sweep("btGear", "z", c, Math.min(Z(0.62), Z(1.09)), c, Math.max(Z(0.62), Z(1.09)));
    box("btGear", -0.005, 0.09, 2.99, 3.07, 0.79, 0.91);
    rod("btGear", [0.1, 3.14, 1.0], [0.12, 3.14, 1.4], 0.02);
    box("btGear", -0.005, 0.15, 3.07, 3.21, 1.38, 1.45);
  });
  m.scope("grab loops", () => {
    for (const [u, y, w, h] of [[-0.99, 3.02, 0.33, 0.17], [0.78, 2.56, 0.13, 0.16], [0.96, 2.13, 0.14, 0.18], [-0.95, 2.1, 0.13, 0.14], [0.75, 1.56, 0.14, 0.18], [-0.78, 1.55, 0.14, 0.17]] as const) {
      rod("btShade", [0.045, y - h / 2, u - w / 2], [0.045, y - h / 2, u + w / 2], 0.009, 4);
      for (const k of [-1, 1]) rod("btShade", [0.003, y + h / 2, u + (k * w) / 2], [0.045, y - h / 2, u + (k * w) / 2], 0.009, 4);
    }
    box("btBlue", -0.005, 0.1, 2.68, 2.75, -0.84, -0.7);
  });
  m.scope("marks", () => {
    for (const [u0, u1, y] of [[-1.2, -1.11, 2.13], [-1.2, -1.11, 2.08], [-1.2, -1.11, 2.03], [-1.06, -0.9, 2.13], [-1.04, -0.92, 2.08], [-1.04, -0.92, 2.03], [1.02, 1.1, 2.06], [1.12, 1.21, 2.06], [1.02, 1.21, 1.98]] as const) face("btSign", fanOf(rect(u0, u1, y, y + (u0 === 1.02 && y > 2 ? 0.06 : 0.028))), 0.004);
    face("btSign", ringOf(round(-0.83, -0.65, 1.97, 2.15, 0.03, 2), round(-0.82, -0.66, 1.98, 2.14, 0.025, 2)), 0.004);
    for (const u of [-0.72, 0.84]) face("btSign", fanOf(rect(u - 0.1, u + 0.1, 3.405, 3.445)), 0.004);
    // the makers' cast plates
    for (const [u, y] of [[0.72, 1.34], [1.11, 1.34], [1.11, 1.5]] as const) face("btPlate", fanOf(ngon(12, 1, 0, 0, 0).map(([p, q]): Pt => [u + p * 0.12, y + q * 0.06])), 0.004);
  });
  m.scope("end sill", () => {
    const ring: Pt[] = [[-1.3, foot + 0.005], [-1.3, 0.86], [-0.5, 0.7], [0.5, 0.7], [1.3, 0.86], [1.3, foot + 0.005]];
    m.sweep("under", "x", ring, Math.min(x(-0.34), x(-0.05)), ring, Math.max(x(-0.34), x(-0.05)));
    // the sockets of the jumper cables, three a side, and the boxes hanging under them
    for (const k of [1, -1]) for (const u of [0.78, 0.97, 1.16]) {
      box("btGear", -0.06, 0.04, 0.77, 0.93, k * (u - 0.06), k * (u + 0.06));
      const c = ngon(6, 0.05, 0, Z(k * u), 0.85);
      m.sweep("steelDark", "x", c, Math.min(x(0.04), x(0.075)), c, Math.max(x(0.04), x(0.075)));
    }
    box("caseGrey", -0.3, -0.05, 0.3, 0.7, -0.98, -0.66);
    box("btGear", -0.34, -0.05, 0.32, 0.7, 0.74, 1.14);
    rod("pipe", [0.02, 0.5, 0.35], [0.02, 0.47, 0.82], 0.016);
    rod("pipe", [0.02, 0.47, 0.82], [0.02, 0.3, 0.84], 0.016);
  });
  m.scope("cables", () => {
    const run = (mat: string, r: number, p: readonly Vec3[]) => { for (let k = 0; k + 1 < p.length; k++) rod(mat, p[k]!, p[k + 1]!, r, 5, k === p.length - 2); };
    run("rubber", 0.026, [[0.07, 0.84, -0.78], [0.12, 0.62, -0.74], [0.15, 0.44, -0.6], [0.16, 0.4, -0.42], [0.16, 0.48, -0.3]]);
    run("rubber", 0.026, [[0.07, 0.84, 0.78], [0.12, 0.6, 0.72], [0.15, 0.42, 0.56], [0.16, 0.38, 0.4], [0.16, 0.46, 0.28]]);
    run("btHose", 0.022, [[-0.02, 0.92, -0.58], [0.1, 0.74, -0.52], [0.14, 0.6, -0.4], [0.15, 0.56, -0.28]]);
    run("btHose", 0.022, [[-0.02, 0.8, 0.5], [0.1, 0.62, 0.44], [0.14, 0.54, 0.3]]);
  });
}
