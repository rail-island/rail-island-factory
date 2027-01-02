// The driving end of Hankyu's 9000 series (assets/hankyu-9000/SOURCES.md), measured with cameras fitted
// to the photographs of 9002 (head on), 9000 and 9100: heights above the rail, d metres behind the
// gangway door's frame, u across the face with the viewer's right positive (z = -u).
//
// Two maroon lobes, each bent back in plan round its own large windscreen (7 cm behind the frame beside
// it, 29 cm at the window's outer edge), stand either side of a flat grey frame with the gangway door
// sunk in it. The frame runs up into an arch round the headlamps. The ivory roof comes down over the
// lobes' heads as an overhanging eave and swells back from the arch as a dome over the roof's cover.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { block } from "./vehicleParts.ts";
import { type At, bars, fan, letters, moved, rect, rounded } from "./jnr103Nose.ts";

/** The photographed unit a livery shows. */
export type Unit = "u9000" | "u9002";

/** The body: 2.75 m wide, upright from the hem to the eaves at 3.3 m; the roof's crown lies under its cover. */
export const BODY = { W: 1.375, Y: 1.2, S: 3.3, C: 3.715, A: 1.02, B: 0.93 } as const;
/** Where the lobes meet the coach body's sides, and the coupling plane ahead of the frame (19.0 m over the couplers, the body 18.48 m). */
export const JOIN = 0.5;
export const REACH = 0.27;

/** One lobe's plan from beside the frame round its corner to the side: [u, d]. */
const PLAN: readonly Pt[] = [[0.45, 0.065], [0.62, 0.095], [0.8, 0.135], [1, 0.19], [1.15, 0.24], [1.25, 0.287], [1.315, 0.337], [1.355, 0.405], [BODY.W, JOIN]];
/** Each column's height of the maroon, where the eave stands over it, and how much of the eave's overhang it has. */
const HEAD: readonly number[] = [3.608, 3.595, 3.567, 3.517, 3.45, 3.375, 3.318, 3.302, BODY.S];
const SHARE: readonly number[] = [1, 1, 1, 1, 1, 0.9, 0.7, 0.4, 0];
/** The coach roof's outline at the join, node for node with the columns from the side in to the frame. */
const ROOF_AT: readonly Pt[] = [[0.44, 3.7], [0.61, 3.675], [0.79, 3.64], [0.99, 3.588], [1.14, 3.522], [1.24, 3.455], [1.31, 3.39], [1.355, 3.34], [BODY.W, BODY.S]];
/** The same between the shoulder and the crown, for the coach body: [half width, y]. */
export const ROOF: readonly Pt[] = [[1.355, 3.34], [1.31, 3.39], [1.24, 3.455], [1.14, 3.522], [0.99, 3.588], [0.79, 3.64], [0.61, 3.675], [0.44, 3.7]];
/** The eave: 4 cm ahead of the maroon and the glass, its lower edge a finger under the maroon's head. */
export const EAVE = 0.04;
const FOOT = 0.905;

/** The plan's outward direction at each column, [across, forward]. */
const OUT: readonly Pt[] = PLAN.map((p, i): Pt => {
  const a = i === 0 ? p : PLAN[i - 1]!, b = i + 1 === PLAN.length ? p : PLAN[i + 1]!;
  const n = (q: Pt, r: Pt): Pt => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[1] - q[1]) / l, (r[0] - q[0]) / l]; };
  if (i === 0) return n(p, b);
  if (i + 1 === PLAN.length) return [1, 0];
  const u = n(a, p), v = n(p, b), k = 1 + u[0] * v[0] + u[1] * v[1];
  return [(u[0] + v[0]) / k, (u[1] + v[1]) / k];
});

/** A convex polygon cut to u0..u1. */
function cutTo(p: readonly Pt[], u0: number, u1: number): Pt[] {
  const cut = (q: readonly Pt[], u: number, way: number): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i < q.length; i++) {
      const s = q[i]!, t = q[(i + 1) % q.length]!, a = (s[0] - u) * way, b = (t[0] - u) * way;
      if (a >= -1e-9) out.push(s);
      if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) { const k = (u - s[0]) / (t[0] - s[0]); out.push([u, s[1] + (t[1] - s[1]) * k]); }
    }
    return out;
  };
  return cut(cut(p, u0, 1), u1, -1);
}

/**
 * The lobe on side s of the viewer (+1 right): a point at |u| and y, `lift` off the skin along the normal
 * its column's two nodes share, so that whatever is laid on the skin follows it without cracks.
 */
function onSkin(X: At, s: number, i: number, u: number, y: number, lift: number): Vec3 {
  const p = PLAN[i]!, q = PLAN[i + 1]!, n = OUT[i]!, o = OUT[i + 1]!, k = (u - p[0]) / (q[0] - p[0]);
  return [X(p[1] + (q[1] - p[1]) * k - (n[1] + (o[1] - n[1]) * k) * lift), y, -s * (u + (n[0] + (o[0] - n[0]) * k) * lift)];
}
/** Convex polygons [|u|, y] on a lobe, cut at every column of its plan. */
function lay(m: MeshBuilder, X: At, s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, lift: number): void {
  for (const p of polys) for (let i = 0; i + 1 < PLAN.length; i++) {
    const q = cutTo(p, PLAN[i]![0], PLAN[i + 1]![0]);
    if (q.length < 3 || Math.max(...q.map((a) => a[0])) - Math.min(...q.map((a) => a[0])) < 1e-6) continue;
    m.facets(mat, fan(q).map((a): Vec3 => onSkin(X, s, i, a[0], a[1], lift)), [OUT[i]![1] + 0.01, 0, -s * OUT[i]![0]]);
  }
}
/** The wall between two lifts along a closed line [|u|, y] on a lobe, facing away from the line's middle (`way` 1) or to it (-1). */
function wall(m: MeshBuilder, X: At, s: number, mat: string, loop: readonly Pt[], l0: number, l1: number, way: number): void {
  const c: Pt = [loop.reduce((a, p) => a + p[0], 0) / loop.length, loop.reduce((a, p) => a + p[1], 0) / loop.length];
  for (let j = 0; j < loop.length; j++) {
    const a = loop[j]!, b = loop[(j + 1) % loop.length]!;
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) continue;
    for (let i = 0; i + 1 < PLAN.length; i++) {
      const lo = Math.max(PLAN[i]![0], Math.min(a[0], b[0])), hi = Math.min(PLAN[i + 1]![0], Math.max(a[0], b[0])), up = Math.abs(b[0] - a[0]) < 1e-9;
      if (up ? !(a[0] >= PLAN[i]![0] && a[0] < PLAN[i + 1]![0]) : hi - lo < 1e-9) continue;
      const at = (u: number): Pt => [u, a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0])];
      const p = up ? a : at(lo), q = up ? b : at(hi), mid: Pt = [(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1]];
      const P = (r: Pt, l: number): Vec3 => onSkin(X, s, i, r[0], r[1], l);
      m.facets(mat, [P(p, l0), P(q, l0), P(q, l1), P(p, l0), P(q, l1), P(p, l1)], [0, way * mid[1], -s * way * mid[0]]);
    }
  }
}
/** A closed line drawn in by t, corner by corner. */
export function shrink(loop: readonly Pt[], t: number): Pt[] {
  const n = loop.length, c: Pt = [loop.reduce((a, p) => a + p[0], 0) / n, loop.reduce((a, p) => a + p[1], 0) / n];
  return loop.map((p, i): Pt => {
    const a = loop[(i + n - 1) % n]!, b = loop[(i + 1) % n]!;
    const inward = (q: Pt, r: Pt): Pt => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]), v: Pt = [(r[1] - q[1]) / l, (q[0] - r[0]) / l], k = v[0] * (c[0] - q[0]) + v[1] * (c[1] - q[1]) < 0 ? -1 : 1; return [v[0] * k, v[1] * k]; };
    const u = inward(a, p), v = inward(p, b), k = 1 + u[0] * v[0] + u[1] * v[1];
    return [p[0] + ((u[0] + v[0]) / k) * t, p[1] + ((u[1] + v[1]) / k) * t];
  });
}
/** The quads between a closed line and the same line drawn in. */
export const ringOf = (outer: readonly Pt[], inner: readonly Pt[]): Pt[][] => outer.map((p, i): Pt[] => [p, outer[(i + 1) % outer.length]!, inner[(i + 1) % inner.length]!, inner[i]!]);

/** The windscreen's frame on the right lobe: upright beside the door, its head falling outward into a large round corner. */
export const SCREEN: readonly Pt[] = [
  [0.565, 1.968], [1.2, 1.968], [1.25, 1.985], [1.281, 2.025], [1.29, 2.075], [1.297, 3.08], [1.292, 3.15], [1.277, 3.212], [1.252, 3.267], [1.215, 3.316], [1.168, 3.356], [1.105, 3.39], [1.02, 3.425], [0.8, 3.483], [0.57, 3.533], [0.522, 3.525], [0.488, 3.49], [0.477, 3.44], [0.477, 2.05], [0.491, 2.005], [0.525, 1.975],
];

/** Triangles [u, y] facing forward at d. */
const ahead = (m: MeshBuilder, X: At, mat: string, tris: readonly Pt[], d: number): void => m.facets(mat, tris.map((p): Vec3 => [X(d), p[1], -p[0]]), [1, 0, 0]);
/** A convex plate [u, y] whose front stands at d, t thick. */
const plateAt = (m: MeshBuilder, X: At, mat: string, p: readonly Pt[], d: number, t: number): void => m.slab(mat, p.map((q): Vec3 => [X(d), q[1], -q[0]]), [-t, 0, 0]);
/** A round-cornered frame standing off a flat: its front ring at d, its inner and outer walls t deep. */
function rim(m: MeshBuilder, X: At, mat: string, outer: readonly Pt[], w: number, d: number, t: number): void {
  const inner = shrink(outer, w), n = outer.length, tris: Pt[] = [];
  for (const q of ringOf(outer, inner)) for (const p of fan(q)) tris.push(p);
  ahead(m, X, mat, tris, d);
  const c: Pt = [outer.reduce((a, p) => a + p[0], 0) / n, outer.reduce((a, p) => a + p[1], 0) / n];
  for (const k of [1, -1]) for (let i = 0; i < n; i++) {
    const line = k > 0 ? outer : inner, a = line[i]!, b = line[(i + 1) % n]!, P = (p: Pt, q: number): Vec3 => [X(q), p[1], -p[0]];
    m.facets(mat, [P(a, d), P(b, d), P(b, d + t), P(a, d), P(b, d + t), P(a, d + t)], [0, k * ((a[1] + b[1]) / 2 - c[1]), -k * ((a[0] + b[0]) / 2 - c[0])]);
  }
}

// ---------------------------------------------------------------------------
// the signs' characters in a unit square, as strokes

const SIGNS: ReadonlyArray<readonly [string, ReadonlyArray<readonly Pt[]>]> = [
  ["ume", [[[0.02, 0.72], [0.38, 0.72]], [[0.2, 1], [0.2, 0]], [[0.2, 0.68], [0.03, 0.3]], [[0.22, 0.6], [0.36, 0.42]], [[0.55, 1], [0.44, 0.76]], [[0.5, 0.86], [0.96, 0.86]], [[0.54, 0.68], [0.9, 0.68], [0.86, 0.06], [0.7, 0.06]], [[0.54, 0.68], [0.5, 0.24], [0.9, 0.24]], [[0.42, 0.46], [1, 0.46]], [[0.7, 0.68], [0.68, 0.24]]]],
  ["ta", [[[0.1, 0.92], [0.9, 0.92], [0.9, 0.06], [0.1, 0.06], [0.1, 0.92]], [[0.5, 0.92], [0.5, 0.06]], [[0.1, 0.49], [0.9, 0.49]]]],
  ["toku", [[[0.1, 0.9], [0.04, 0.62]], [[0.06, 0.74], [0.4, 0.74]], [[0.22, 1], [0.22, 0]], [[0.02, 0.36], [0.42, 0.48]], [[0.5, 0.84], [0.92, 0.84]], [[0.71, 1], [0.71, 0.64]], [[0.44, 0.64], [0.99, 0.64]], [[0.44, 0.42], [0.99, 0.42]], [[0.82, 0.56], [0.82, 0.02], [0.68, 0.06]], [[0.54, 0.3], [0.64, 0.16]]]],
  ["kyuu", [[[0.38, 1], [0.12, 0.74]], [[0.3, 0.9], [0.66, 0.9], [0.56, 0.76]], [[0.18, 0.74], [0.82, 0.74], [0.82, 0.38], [0.14, 0.38]], [[0.18, 0.56], [0.82, 0.56]], [[0.1, 0.26], [0.03, 0.08]], [[0.28, 0.26], [0.34, 0.04], [0.68, 0.04], [0.72, 0.16]], [[0.5, 0.3], [0.56, 0.16]], [[0.82, 0.26], [0.97, 0.1]]]],
  ["takara", [[[0.5, 1], [0.5, 0.86]], [[0.06, 0.66], [0.06, 0.86], [0.94, 0.86], [0.94, 0.66]], [[0.2, 0.62], [0.8, 0.62]], [[0.5, 0.62], [0.5, 0.06]], [[0.24, 0.36], [0.76, 0.36]], [[0.06, 0.06], [0.94, 0.06]], [[0.66, 0.26], [0.78, 0.14]]]],
  ["zuka", [[[0.02, 0.66], [0.34, 0.66]], [[0.18, 0.94], [0.18, 0.2]], [[0.02, 0.14], [0.36, 0.26]], [[0.42, 0.72], [0.42, 0.92], [0.98, 0.92], [0.98, 0.72]], [[0.5, 0.74], [0.9, 0.74]], [[0.72, 0.74], [0.44, 0.48]], [[0.62, 0.64], [0.78, 0.4], [0.74, 0.04], [0.6, 0.06]], [[0.7, 0.46], [0.42, 0.24]], [[0.74, 0.3], [0.42, 0.04]], [[0.94, 0.62], [0.78, 0.46], [0.99, 0.12]]]],
  ["gyou", [[[0.3, 1], [0.06, 0.78]], [[0.36, 0.74], [0.02, 0.42]], [[0.22, 0.56], [0.22, 0]], [[0.48, 0.88], [0.94, 0.88]], [[0.42, 0.6], [1, 0.6]], [[0.76, 0.6], [0.76, 0.04], [0.58, 0.08]]]],
];
/** Characters by name in a row centred on u = 0, standing on v = 0: h tall, w wide, each `pitch` on. */
function signs(names: readonly string[], h: number, w: number, pitch: number, t: number): Pt[] {
  const out: Pt[] = [];
  names.forEach((name, i) => {
    const glyph = SIGNS.find((k) => k[0] === name);
    if (!glyph) throw new Error(`no character ${name}`);
    const u0 = (i - (names.length - 1) / 2) * pitch - w / 2;
    for (const p of bars(glyph[1].map((line) => line.map((q): Pt => [u0 + q[0] * w, q[1] * h])), t)) out.push(p);
  });
  return out;
}
const tris3 = (p: readonly Pt[]): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < p.length; i += 3) out.push([p[i]!, p[i + 1]!, p[i + 2]!]); return out; };
/** Triangles [u, y] as the viewer reads them, laid on the lobe of side s. */
const written = (m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], lift: number): void => lay(m, X, s, mat, tris3(tris.map((p): Pt => [s * p[0], p[1]])), lift);

// ---------------------------------------------------------------------------
// the lobes and the eave over them

function lobes(m: MeshBuilder, X: At): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right lobe" : "left lobe", () => {
    const foot = (i: number): number => (i + 1 === PLAN.length ? BODY.B : FOOT);
    for (let i = 0; i + 1 < PLAN.length; i++) {
      const P = (k: number, y: number): Vec3 => onSkin(X, s, i, PLAN[k]![0], y, 0);
      m.facets("body", [P(i, foot(i)), P(i + 1, foot(i + 1)), P(i + 1, HEAD[i + 1]!), P(i, foot(i)), P(i + 1, HEAD[i + 1]!), P(i, HEAD[i]!)], [OUT[i]![1] + 0.01, 0, -s * (OUT[i]![0] + 0.01)]);
      // the shade under the eave
      const q = (k: number, drop: number): Vec3 => onSkin(X, s, i, PLAN[k]![0], HEAD[k]! - drop, 0.002);
      if (i < 7) m.facets("bodyShade", [q(i, 0.045), q(i + 1, 0.045), q(i + 1, 0.001), q(i, 0.045), q(i + 1, 0.001), q(i, 0.001)], [OUT[i]![1] + 0.01, 0, -s * OUT[i]![0]]);
    }
    // the lobe's floor, and its cheek under the frame
    m.facets("under", fan([...PLAN.slice(0, -1).map((p): Pt => p), [BODY.W, JOIN], [0.45, JOIN]]).map((p): Vec3 => [X(p[1]), FOOT + (p[0] > 1.37 ? BODY.B - FOOT : 0), -s * p[0]]), [0, -1, 0]);
    const z = -s * PLAN[0]![0];
    m.facets("body", fan(rect(PLAN[0]![1], JOIN, FOOT, 1.05)).map((p): Vec3 => [X(p[0]), p[1], z]), [0, 0, s]);
  });
}

/** A lobe column's eave from the maroon's head out to the overhanging lip and up into the roof, [d, y, |z|] each. */
function eaveLine(i: number): Vec3[] {
  const p = PLAN[i]!, n = OUT[i]!, y = HEAD[i]!, r = ROOF_AT[i]!, w = SHARE[i]! * EAVE;
  const at = (lift: number, h: number): Vec3 => [p[1] - n[1] * lift, h, p[0] + n[0] * lift];
  const rise = (r[1] - y) * 0.72, shoulder = at(w * 0.25, y + rise);
  return [at(0, y), at(w, y - 0.006 * SHARE[i]!), at(w, y + 0.3 * rise), shoulder, [shoulder[0] + (JOIN - shoulder[0]) * 0.35, y + rise + (r[1] - y - rise) * 0.62, shoulder[2] + (r[0] - shoulder[2]) * 0.35], [JOIN, r[1], r[0]]];
}
function eave(m: MeshBuilder, X: At): void {
  const lines = PLAN.map((_, i) => eaveLine(i));
  for (const s of [1, -1]) for (let i = 0; i + 1 < lines.length; i++) for (let k = 0; k + 1 < lines[i]!.length; k++) {
    const P = (v: Vec3): Vec3 => [X(v[0]), v[1], -s * v[2]];
    const a = P(lines[i]![k]!), b = P(lines[i + 1]![k]!), c = P(lines[i + 1]![k + 1]!), e = P(lines[i]![k + 1]!);
    // the underside looks down, the lip ahead and out, the rest up
    const way: Vec3 = k === 0 ? [0, -1, 0] : k === 1 ? [OUT[i]![1] + 0.01, 0.1, -s * OUT[i]![0]] : [0.3, 1, -s * (i > 5 ? 1.5 : 0.2)];
    m.facets(k === 0 ? "roofShade" : "roofG", [a, b, c, a, c, e], way);
  }
}

// ---------------------------------------------------------------------------
// the frame, the headlamps' arch and the dome behind it

/** The frame's half outline above its foot, and the dome's section where the cover takes over, node for node. */
const ARCH: readonly Pt[] = [[0.45, 3.585], [0.439, 3.635], [0.405, 3.685], [0.335, 3.737], [0.23, 3.772], [0.115, 3.79], [0, 3.795]];
export const COVER: readonly Pt[] = [[0.9, 3.6], [0.885, 3.74], [0.82, 3.805], [0.62, 3.885], [0.4, 3.94], [0.2, 3.965], [0, 3.97]];
/** Where the dome has grown into the cover. */
export const DOME_END = 1.15;
/** The dome's rings: [d, how far from the arch to the cover]. */
const DOME: readonly Pt[] = [[0, 0], [0.05, 0.1], [0.18, 0.28], [0.38, 0.52], [0.6, 0.74], [0.78, 0.87], [0.96, 0.95], [DOME_END, 1]];
const DOOR_HOLE = { hw: 0.394, y: [1.15, 3.172], r: 0.09, depth: 0.07 } as const;

function frame(m: MeshBuilder, X: At): void {
  const { hw, y, r, depth } = DOOR_HOLE;
  m.scope("frame", () => {
    const corner: Pt[] = [0, 1, 2, 3].map((i): Pt => { const t = (i / 3) * (Math.PI / 2); return [hw - r + r * Math.cos(t), y[1] - r + r * Math.sin(t)]; });
    for (const s of [1, -1]) {
      const tris: Pt[] = [
        // the sill, the pillar, the corner and the arch
        ...fan(rect(0, hw, 1.05, y[0])), ...fan(rect(hw, 0.45, 1.05, y[0])), ...fan(rect(hw, 0.45, y[0], corner[0]![1])),
        ...fan([[0.45, corner[0]![1]], ARCH[0]!, corner[1]!, corner[0]!]), ...fan([corner[1]!, ARCH[0]!, ARCH[1]!, corner[2]!]),
        ...fan([corner[2]!, ARCH[1]!, ARCH[2]!, ARCH[3]!, corner[3]!]), ...fan([corner[3]!, ARCH[3]!, ARCH[4]!, [0, y[1]]]), ...fan([[0, y[1]], ARCH[4]!, ARCH[5]!, ARCH[6]!]),
      ];
      ahead(m, X, "stainless", tris.map((p): Pt => [s * p[0], p[1]]), 0);
      // the frame's outer cheek beside the lobe and the door's reveal
      const z = -s * 0.45;
      m.facets("stainless", fan(rect(0, 0.075, 1.05, ARCH[0]![1])).map((p): Vec3 => [X(p[0]), p[1], z]), [0, 0, -s]);
      const reveal: Pt[] = [[0, y[0]], [hw, y[0]], ...corner, [0, y[1]]];
      for (let i = 0; i + 1 < reveal.length; i++) {
        const a = reveal[i]!, b = reveal[i + 1]!, P = (p: Pt, d: number): Vec3 => [X(d), p[1], -s * p[0]];
        m.facets("frameShade", [P(a, 0), P(b, 0), P(b, depth), P(a, 0), P(b, depth), P(a, depth)], [0, i === 0 ? 1 : i > 1 ? -1 : 0, i === 1 || (i > 1 && i < 5) ? s : 0]);
      }
    }
    m.facets("under", fan(rect(0, JOIN, -0.45, 0.45)).map((p): Vec3 => [X(p[0]), 1.05, p[1]]), [0, -1, 0]);
    ahead(m, X, "under", fan(rect(-0.45, 0.45, FOOT, 1.05)), JOIN - 0.006);
  });
  m.scope("dome", () => {
    const at = (k: number, j: number): Vec3 => { const [d, t] = DOME[k]!, a = ARCH[j]!, b = COVER[j]!; return [d, a[1] + (b[1] - a[1]) * t, a[0] + (b[0] - a[0]) * t]; };
    const HOLLOW = 3.8;
    for (const s of [1, -1]) for (let k = 0; k + 1 < DOME.length; k++) for (let j = 0; j + 1 < ARCH.length; j++) {
      const P = (v: Vec3): Vec3 => [X(v[0]), v[1], -s * v[2]];
      const a = at(k, j), b = at(k + 1, j), c = at(k + 1, j + 1), e = at(k, j + 1), way: Vec3 = [0.3, 1, -s * (j < 2 ? 2 : 0.2)];
      // a round hollow in the crown holds the horn
      const open = (k === 4 || k === 5) && j >= 4;
      if (!open) { m.facets("roofG", [P(a), P(b), P(c), P(a), P(c), P(e)], way); continue; }
      const low = (v: Vec3): Vec3 => [v[0], HOLLOW, v[2]];
      const edge = (p: Vec3, q: Vec3): void => m.facets("roofShade", [P(p), P(q), P(low(q)), P(p), P(low(q)), P(low(p))], [(p[0] + q[0]) / 2 - 0.78 > 0 ? 1 : -1, 0, s * ((p[2] + q[2]) / 2 > 0.1 ? 1 : 0)]);
      const floor = (v: readonly Vec3[]): void => m.facets("hollow", v.map((p): Vec3 => P(low(p))), [0, 1, 0]);
      if (j === 4) {
        const front = k === 4;
        m.facets("roofG", front ? [P(a), P(b), P(e)] : [P(a), P(b), P(c)], way);
        if (front) { edge(b, e); floor([b, c, e]); } else { edge(a, c); floor([a, c, e]); }
      } else { if (k === 4) edge(a, e); else edge(b, c); floor([a, b, c, a, c, e]); }
    }
    const horn = (r: number): Ring => ngon(10, r, 0, X(0.77), -0.03);
    m.prism("vent", horn(0.075), HOLLOW - 0.01, 3.9);
    m.prism("grille", horn(0.045), 3.9, 3.995);
    m.rod("grille", [X(0.8), HOLLOW, 0.17], [X(0.8), 3.97, 0.17], 0.022, 6);
  });
}

function headlamps(m: MeshBuilder, X: At): void {
  m.scope("head lamps", () => {
    // a grey plate in a bright frame, its head a little arched; two square units of two lamps
    const box: Pt[] = [...rounded(-0.323, 0.323, 3.396, 3.69, 0.055).slice(0, 8), [0, 3.706], ...rounded(-0.323, 0.323, 3.396, 3.69, 0.055).slice(8)];
    rim(m, X, "chrome", box, 0.032, -0.035, 0.035);
    ahead(m, X, "lampPlate", fan(shrink(box, 0.03)), -0.006);
    for (const s of [1, -1]) {
      const c = s * 0.151;
      rim(m, X, "lampRim", rounded(c - 0.102, c + 0.102, 3.475, 3.615, 0.022, 2), 0.01, -0.02, 0.014);
      ahead(m, X, "lampBox", fan(rounded(c - 0.095, c + 0.095, 3.482, 3.608, 0.018, 2)), -0.01);
      for (const k of [-0.045, 0.045]) {
        plateAt(m, X, "lampRim", ngon(12, 0.041, 0, c + k, 3.545).map((p): Pt => [p[0], p[1]]), -0.017, 0.007);
        ahead(m, X, "lampHead", fan(ngon(12, 0.034, 0, c + k, 3.545).map((p): Pt => [p[0], p[1]])), -0.021);
      }
    }
  });
}

function door(m: MeshBuilder, X: At): void {
  const D = DOOR_HOLE.depth, hw = DOOR_HOLE.hw;
  m.scope("gangway door", () => {
    ahead(m, X, "body", fan(rect(-hw, hw, DOOR_HOLE.y[0], DOOR_HOLE.y[1])), D);
    // the leaf inside its rubber, the tall window in its bright frame
    ahead(m, X, "bodyShade", bars([[[-0.352, 1.24], [-0.352, 3.07], [-0.29, 3.13], [0.29, 3.13], [0.352, 3.07], [0.352, 1.24]]], 0.012), D - 0.003);
    const w = rounded(-0.303, 0.303, 1.778, 3.029, 0.085);
    rim(m, X, "chrome", w, 0.035, D - 0.03, 0.03);
    ahead(m, X, "screenGlass", fan(shrink(w, 0.03)), D - 0.008);
    for (const y of [1.395, 2.3, 2.86]) plateAt(m, X, "silver", rect(0.362, 0.38, y - 0.055, y + 0.055), D - 0.014, 0.014);
    m.rod("chrome", [X(D - 0.045), 1.83, 0.342], [X(D - 0.045), 1.94, 0.342], 0.013, 6);
    for (const y of [1.84, 1.93]) m.rod("chrome", [X(D), y, 0.342], [X(D - 0.045), y, 0.342], 0.009, 4);
    plateAt(m, X, "body", rect(-0.02, 0.045, 1.64, 1.73), D - 0.035, 0.035);
    // the tread plate folded up at the sill
    m.slab("tread9", [[X(D), 1.235, -0.375], [X(D - 0.11), 1.165, -0.36], [X(D - 0.11), 1.165, 0.36], [X(D), 1.235, 0.375]], [0, -0.02, 0]);
    // the drip rail bent over the door
    const drip: Pt[] = [[-0.41, 3.165], [-0.375, 3.205], [-0.25, 3.226], [0, 3.235], [0.25, 3.226], [0.375, 3.205], [0.41, 3.165]];
    for (let i = 0; i + 1 < drip.length; i++) m.rod("stainless", [X(-0.018), drip[i]![1], -drip[i]![0]], [X(-0.018), drip[i + 1]![1], -drip[i + 1]![0]], 0.016, 5);
  });
}

function lobeFittings(m: MeshBuilder, X: At, unit: Unit): void {
  const loop = SCREEN, inner = shrink(SCREEN, 0.034);
  for (const s of [1, -1]) m.scope(s > 0 ? "right windscreen" : "left windscreen", () => {
    lay(m, X, s, "screenGlass", [shrink(SCREEN, 0.028)], 0.006);
    lay(m, X, s, "chrome", ringOf(loop, inner), 0.024);
    wall(m, X, s, "chrome", loop, 0, 0.024, 1);
    wall(m, X, s, "chrome", inner, 0.006, 0.024, -1);
    // the thin hand rail under it
    m.rod("chrome", onSkin(X, s, 0, 0.53, 1.872, 0.04), onSkin(X, s, 3, 1.02, 1.872, 0.04), 0.009, 5);
    m.rod("chrome", onSkin(X, s, 3, 1.02, 1.872, 0.04), onSkin(X, s, 4, 1.2, 1.872, 0.04), 0.009, 5);
    for (const q of [[0, 0.54], [4, 1.19]] as ReadonlyArray<Pt>) m.rod("chrome", onSkin(X, s, q[0], q[1], 1.872, 0), onSkin(X, s, q[0], q[1], 1.872, 0.042), 0.012, 5);
  });
  m.scope("signs", () => {
    // behind the windscreens' heads: where to on the left, which train on the right
    const B = 0.0085, I = 0.011, at = (s: number, t: readonly Pt[], u: number, y: number): Pt[] => moved(t, s * u, y);
    const board = rounded(0.58, 1.095, 2.995, 3.262, 0.035, 2);
    lay(m, X, -1, "blind", [board], B);
    lay(m, X, 1, unit === "u9000" ? "signRed" : "signYellow", [board], B);
    const sign = (s: number, mat: string, names: readonly string[], under: string, w: number): void => written(m, X, s, mat, [...at(s, signs(names, 0.135, 0.145, 0.29, 0.022), 0.838, 3.095), ...at(s, letters(under, 0.05, w, 0.012, 0.009), 0.838, 3.022)], I);
    sign(-1, "white", unit === "u9000" ? ["ume", "ta"] : ["takara", "zuka"], unit === "u9000" ? "UMEDA" : "TAKARAZUKA", 0.03);
    sign(1, unit === "u9000" ? "white" : "signInk", unit === "u9000" ? ["toku", "kyuu"] : ["kyuu", "gyou"], unit === "u9000" ? "LIMITED EXP" : "EXPRESS", 0.03);
  });
  m.scope("tail lamps", () => {
    for (const s of [1, -1]) {
      // a shallow pocket in the maroon, the bright frame in it, two lenses side by side
      lay(m, X, s, "bodyShade", [rounded(0.625, 1.128, 1.325, 1.592, 0.04, 2)], 0.003);
      const w = rounded(0.669, 1.107, 1.37, 1.55, 0.035, 2), q = shrink(w, 0.02);
      lay(m, X, s, "chrome", ringOf(w, q), 0.022);
      wall(m, X, s, "chrome", w, 0.003, 0.022, 1);
      wall(m, X, s, "chrome", q, 0.006, 0.022, -1);
      lay(m, X, s, "lampBox", [shrink(w, 0.018)], 0.006);
      lay(m, X, s, unit === "u9000" ? "lampRed" : "lampRedLit", [rect(0.888, 1.055, 1.415, 1.508)], 0.0095);
      lay(m, X, s, unit === "u9000" ? "marker" : "markerOff", [rect(0.72, 0.882, 1.415, 1.508)], 0.0095);
    }
  });
  m.scope("number", () => written(m, X, -1, "white", moved(letters(unit === "u9000" ? "9000" : "9002", 0.135, 0.098, 0.042, 0.027), -0.882, 1.66), 0.006));
  m.scope("buffer bars", () => {
    // a flat bright bar across each lobe's foot, standing off on two brackets
    for (const s of [1, -1]) {
      const cut: readonly number[] = [0.57, 0.62, 0.8, 1, 1.15, 1.205];
      for (let i = 0; i + 1 < cut.length; i++) {
        const a = cut[i]!, b = cut[i + 1]!, P = (u: number, y: number, l: number): Vec3 => onSkin(X, s, i, u, y, l);
        const quad = (mat: string, y0: number, l0: number, y1: number, l1: number, way: Vec3): void => m.facets(mat, [P(a, y0, l0), P(b, y0, l0), P(b, y1, l1), P(a, y0, l0), P(b, y1, l1), P(a, y1, l1)], way);
        quad("chrome", 1.045, 0.055, 1.1, 0.055, [1, 0, 0]);
        quad("chrome", 1.1, 0.055, 1.1, 0.0, [0, 1, 0]);
        quad("under", 1.045, 0.055, 1.045, 0.0, [0, -1, 0]);
      }
      const end = (i: number, u: number, way: number): void => m.facets("chrome", fan([[1.045, 0], [1.1, 0], [1.1, 0.055], [1.045, 0.055]]).map((p): Vec3 => onSkin(X, s, i, u, p[0], p[1])), [0, 0, -s * way]);
      end(0, 0.57, -1); end(4, 1.205, 1);
    }
  });
  m.scope("wipers", () => {
    const D = DOOR_HOLE.depth, V = (u: number, y: number, d: number): Vec3 => [X(d), y, -u];
    // one hangs from the door's head across its window, one stands on the driver's screen
    m.rod("wiper", V(0.01, 3.07, D - 0.055), V(0.24, 2.77, D - 0.055), 0.011, 5);
    m.rod("wiper", V(0.06, 2.98, D - 0.045), V(0.285, 2.6, D - 0.045), 0.01, 4);
    plateAt(m, X, "wiper", rect(-0.02, 0.045, 3.04, 3.1), D - 0.05, 0.05);
    m.rod("wiper", onSkin(X, 1, 2, 0.9, 1.915, 0.055), onSkin(X, 1, 0, 0.6, 2.42, 0.055), 0.012, 5);
    m.rod("wiper", onSkin(X, 1, 2, 0.83, 2.07, 0.04), onSkin(X, 1, 0, 0.55, 2.62, 0.04), 0.01, 4);
    m.rod("wiper", onSkin(X, 1, 2, 0.9, 1.915, 0), onSkin(X, 1, 2, 0.9, 1.915, 0.065), 0.026, 7);
  });
}

// ---------------------------------------------------------------------------
// the skirt and the coupler

/** One cheek of the skirt, [u, y, d]: a flat upper plate, a lower facet tapering to the foot, the corner turned back along the side. */
function skirt(m: MeshBuilder, X: At): void {
  const top = FOOT - 0.012;
  m.scope("skirt", () => {
    for (const s of [1, -1]) {
      const P = (v: Vec3): Vec3 => [X(v[2]), v[1], -s * v[0]];
      const a: Vec3 = [0.657, top, 0.18], b: Vec3 = [1.16, top, 0.27], c: Vec3 = [1.18, 0.7, 0.275], e: Vec3 = [0.657, 0.18, 0.18], f: Vec3 = [1.144, 0.18, 0.33], g: Vec3 = [1.32, top, 0.46], h: Vec3 = [1.325, top, 1.0], i: Vec3 = [1.18, 0.18, 0.42];
      const front: Vec3 = [1, 0, 0], out: Vec3 = [0.6, -0.2, -s], sideways: Vec3 = [0.1, -0.1, -s];
      m.facets("skirtL", [a, b, c, a, c, e].map(P), front);
      m.facets("skirtLow", [e, c, f].map(P), front);
      m.facets("skirtL", [b, g, c].map(P), out);
      m.facets("skirtLow", [c, g, i, c, i, f].map(P), out);
      m.facets("skirtLow", [g, h, i].map(P), sideways);
      // its back in shade a centimetre behind, and the cheek beside the coupler
      const back = (v: Vec3): Vec3 => P([v[0] - 0.01, v[1], v[2] + 0.012]);
      m.facets("under", [a, b, c, a, c, e, e, c, f, b, g, c, c, g, i, c, i, f, g, h, i].map(back), [-1, 0, s * 0.5]);
      m.facets("skirtL", [a, e, [0.657, 0.18, 0.24], a, [0.657, 0.18, 0.24], [0.657, top, 0.24]].map((v): Vec3 => P(v as Vec3)), [0, 0, s]);
      // the seams of the two plates
      m.facets("under", bars([[[0.662, 0.395], [1.158, 0.45], [1.158, top]]], 0.008).map((p): Vec3 => P([p[0], p[1], 0.18 + ((p[0] - 0.657) / 0.503) * 0.09 - 0.004])), front);
    }
    // what hangs behind the cheeks' top edge, closing it against the sill
    for (const s of [1, -1]) block(m, "under", X(1.05), X(0.52), top - 0.03, BODY.B + 0.03, Math.min(s * 1.1, s * 1.305), Math.max(s * 1.1, s * 1.305));
    // the low bar under the coupler joins the cheeks
    const bar: Pt[] = [[0.655, 0.335], [-0.655, 0.335], [-0.655, 0.18], [0, 0.155], [0.655, 0.18]];
    plateAt(m, X, "skirtLow", bar, 0.185, 0.03);
  });
}

function coupler(m: MeshBuilder, X: At): void {
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, X(d1), X(d0), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  m.scope("coupler", () => {
    // the tight-lock head, the wide roller the emergency coupler rests on slung in a cradle under it
    box("coupler", 0, 1.1, 0.72, 0.86, -0.07, 0.07);
    box("coupler", -0.2, 0.05, 0.69, 0.93, -0.17, 0.17);
    box("couplerFace", -0.16, 0, 0.93, 0.965, -0.11, 0.11);
    m.slab("rust", [[X(-REACH), 0.72, 0.0], [X(-REACH), 0.9, 0.0], [X(-REACH), 0.9, 0.13], [X(-REACH), 0.72, 0.13]], [-0.07, 0, 0]);
    box("black", -0.204, -0.2, 0.72, 0.9, -0.14, -0.02);
    m.slab("couplerFace", [[X(-0.19), 0.69, -0.2], [X(-0.19), 0.69, 0.2], [X(-0.15), 0.56, 0.27], [X(-0.15), 0.56, -0.27]], [-0.08, 0, 0]);
    for (const s of [1, -1]) {
      box("couplerFace", -0.2, 0.02, 0.29, 0.56, s * 0.2, s * 0.245);
      box("under", -0.17, -0.02, 0.3, 0.52, s * 0.245, s * 0.33);
      box("couplerFace", -0.12, -0.06, 0.34, 0.57, s * 0.33, s * 0.35);
      // the brackets either side that keep the coupler from falling
      box("couplerFace", 0.1, 0.16, 0.62, 0.88, s * 0.5, s * 0.6);
      box("under", 0.07, 0.1, 0.6, 0.72, s * 0.52, s * 0.57);
      m.rod("couplerFace", [X(0.13), 0.66, s * 0.55], [X(0.02), 0.66, s * 0.2], 0.014, 5);
    }
    const roll = ngon(14, 0.093, 0, X(-0.11), 0.388);
    m.sweep("roller", "z", roll, -0.2, roll, 0.2);
  });
  m.scope("end frame", () => {
    box("under", 0.5, 0.68, 0.5, BODY.B - 0.004, -1.2, 1.2);
    box("under", 0.56, 0.66, 0.22, 0.5, -0.64, 0.64);
    for (const s of [1, -1]) { box("underSteel", 0.34, 0.5, 0.6, 0.88, s * 0.7, s * 0.98); m.rod("hose", [X(0.34), 0.8, s * 0.42], [X(0.2), 0.45, s * 0.46], 0.02, 5); m.rod("hose", [X(0.2), 0.45, s * 0.46], [X(0.5), 0.4, s * 0.5], 0.02, 5); }
  });
}

/** A driving end from its coupler over the join, X the place of d behind the frame (the car facing +X). */
export function drawNose(m: MeshBuilder, X: At, unit: Unit): void {
  m.scope("nose", () => {
    lobes(m, X);
    m.scope("eave", () => eave(m, X));
    frame(m, X);
    headlamps(m, X);
    door(m, X);
    lobeFittings(m, X, unit);
    skirt(m, X);
    coupler(m, X);
  });
}
