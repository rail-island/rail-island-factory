// The driving ends of JR East's E235 series (assets/jr-e235/SOURCES.md): the Yamanote line's set 01 and the
// Yokosuka line's F-12. Measured with cameras fitted to Kuha E235-1, Kuha E235-9 and F-12 (most marks within
// 3 px): heights above the rail, d metres behind the foremost edge of the face, u across it with the
// viewer's right positive (z = -u).
//
// The face is a flat upright panel 2.78 m wide set 0.11 m deep in a thick painted frame that runs round it
// at one width, its corners round above and below. From the top: the lit sign between the square lamps, the
// windscreen, the wipers' black band, the halftone fading from the black (on the 1000 subseries from a cream
// field) into the frame's colour, the sill. Under the frame a chin runs back to the hem, the coupler's
// opening in it, and the plough hangs on the bogie side of the coupler.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block } from "./vehicleParts.ts";
import { type At, bars, fan, letters, moved, rect, rounded, signs } from "./jnr103Nose.ts";

/** The two subseries: 0 on the Yamanote line, 1000 on the Yokosuka line. */
export type Sub = "s0" | "s1000";

/** The body: 2.95 m wide, upright from 1.85 m to the gutter, curving in below to the hem; roof 3.62 m. */
export const BODY = { W: 1.475, Y: 1.85, S: 3.33, C: 3.62, A: 1.13, wa: 1.394, B: 0.935, wl: 1.358 } as const;
export const ROOF: readonly Pt[] = [[1.462, 3.37], [1.41, 3.445], [1.3, 3.505], [1.1, 3.55], [0.8, 3.58], [0.4, 3.61]];
/** The frame's paint wraps 0.5 m back along the sides, where the coach body begins; the coupling plane stands 0.18 m ahead of the face. */
export const JOIN = 0.5;
export const REACH = 0.18;

/** The side's half width at a height under the gutter. */
export function skinZ(y: number): number {
  const { W, Y, A, wa, B, wl } = BODY;
  if (y >= Y) return W;
  return y >= A ? wa + ((W - wa) * (y - A)) / (Y - A) : wl + ((wa - wl) * (y - B)) / (A - B);
}

/** A convex polygon cut to the heights a..b. */
export function between(p: readonly Pt[], a: number, b: number): Pt[] {
  const cut = (q: readonly Pt[], y: number, up: number): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i < q.length; i++) {
      const s = q[i]!, t = q[(i + 1) % q.length]!, ins = (s[1] - y) * up, int = (t[1] - y) * up;
      if (ins >= 0) out.push(s);
      if ((ins > 1e-9 && int < -1e-9) || (ins < -1e-9 && int > 1e-9)) { const k = (y - s[1]) / (t[1] - s[1]); out.push([s[0] + (t[0] - s[0]) * k, y]); }
    }
    return out;
  };
  return cut(cut(p, a, 1), b, -1);
}

// ---------------------------------------------------------------------------
// the frame and the panel in it

const LEDGE: Pt = [1.285, 1.34];
const PANEL = 0.11;
/** How deep the panel lies at a height: upright, set back under the ledge, its sill sloping out to the lip. */
const depthAt = (y: number): number => (y >= LEDGE[1] ? PANEL : y >= LEDGE[0] ? PANEL + 0.03 : 0.05 + ((PANEL - 0.02) * (y - 1.186)) / (LEDGE[0] - 1.186));

/** Half a round-cornered opening from the middle of its foot to the middle of its head. */
function opening(hw: number, hwLow: number, foot: number, head: number, low: Pt, top: number, heights: readonly number[]): Pt[] {
  const out: Pt[] = [[0, foot]];
  const N = 6;
  for (let i = 0; i <= 10; i++) { const t = (i / 10) * (Math.PI / 2); out.push([hwLow - low[0] + low[0] * Math.sin(t), foot + low[1] - low[1] * Math.cos(t)]); }
  for (let i = 0; i <= N; i++) { const t = (i / N) * (Math.PI / 2); out.push([hw - top + top * Math.cos(t), head - top + top * Math.sin(t)]); }
  out.push([0, head]);
  // the points where the panel's depth changes
  for (const y of heights) {
    const k = out.findIndex((p, i) => i > 0 && p[1] > y && out[i - 1]![1] <= y), a = out[k - 1]!, b = out[k]!, t = (y - a[1]) / (b[1] - a[1]);
    out.splice(k, 0, [a[0] + (b[0] - a[0]) * t, y]);
  }
  return out;
}
/** From the waist down the opening draws in with the side and turns into its foot on an arc of half a metre, as the frame round it does. */
const HOLE = opening(1.39, 1.375, 1.186, 3.54, [0.47, 0.5], 0.4, [LEDGE[0], LEDGE[1], BODY.Y]).map((p): Pt => [p[1] >= BODY.Y && p[1] < 3.1 ? 1.39 : p[0], p[1]]);
/** The opening's half width at a height between its corners' ends. */
function holeAt(y: number): number {
  for (let i = 1; i + 2 < HOLE.length; i++) { const a = HOLE[i]!, b = HOLE[i + 1]!; if (y >= a[1] && y < b[1]) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); }
  return 0;
}
/** The frame narrows a little toward its front: [d, how far inside the silhouette]. */
const EDGE: ReadonlyArray<Pt> = [[0, 0.055], [0.022, 0.03], [0.12, 0.01], [0.3, 0]];
const ROUND = EDGE[0]![1];

/** The silhouette above the chin on one side, [half width, y], and the outward direction there. */
const CHEEK = 1.6;
const OUTLINE: readonly Pt[] = [[skinZ(CHEEK), CHEEK], [BODY.W, BODY.Y], [BODY.W, 3.24], [1.466, 3.355], [1.42, 3.455], [1.345, 3.53], [1.23, 3.582], [1.08, 3.606], [0.4, 3.62], [0, BODY.C + 0.002]];
/** The coach roof behind it, point for point, lower at the shoulders. */
const BEHIND: readonly Pt[] = [[BODY.W, BODY.S], ...ROOF, [0, BODY.C]];
const OUTWARD: readonly Pt[] = OUTLINE.map((p, i): Pt => {
  if (i === 0) return [1, 0];
  if (i + 1 === OUTLINE.length) return [0, 1];
  const a = OUTLINE[i - 1]!, b = OUTLINE[i + 1]!;
  const n = (q: Pt, r: Pt): Pt => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[1] - q[1]) / l, (q[0] - r[0]) / l]; };
  const u = n(a, p), v = n(p, b), k = 1 + u[0] * v[0] + u[1] * v[1];
  return [(u[0] + v[0]) / k, (u[1] + v[1]) / k];
});
const inset = (i: number, by: number): Pt => [OUTLINE[i]![0] - OUTWARD[i]![0] * by, OUTLINE[i]![1] - OUTWARD[i]![1] * by];
/** The foot of the frame's front, where the chin turns back. */
const FOOT = 1.107;
/**
 * The front's lower outer corner, t from its foot (0) to the cheek (1): measured on set 09 and F-12 (185 and 140 px/m)
 * through 1.14 m at 1.16 m, 1.21 at 1.20, 1.29 at 1.28, 1.34 at 1.37, 1.37 at 1.46, an arc of 0.5 m radius.
 */
function creaseAt(t: number): Pt { const w = inset(0, ROUND)[0], a = (t * Math.PI) / 2, n = 2 / 2.15; return [w - 0.492 + 0.492 * Math.pow(Math.sin(a), n), CHEEK - (CHEEK - FOOT) * Math.pow(Math.max(0, Math.cos(a)), n)]; }
/** The hem in plan, [half width, d]: it sweeps back round the corner and meets the side only where the coach body begins. */
const HEM: readonly Pt[] = [[0.9, 0.12], [1, 0.13], [1.1, 0.155], [1.18, 0.19], [1.24, 0.235], [1.29, 0.295], [1.33, 0.375], [BODY.wl, 0.49]];
/** The side's foot over the hem, [y, d where the chin meets it]. */
const SIDE: readonly Pt[] = [[1.03, 0.47], [BODY.A, 0.44], [1.25, 0.4], [1.37, 0.36], [1.49, 0.32], [CHEEK, 0.3]];
function chinPosts(): Array<readonly [Pt, Pt, number, number]> {
  const out: Array<readonly [Pt, Pt, number, number]> = [];
  for (const u of [NOTCH[1]![0], 0.66]) out.push([[u, FOOT], [u, BODY.B], HEM[0]![1], 0]);
  HEM.forEach((h, i) => { const t = (0.6 * i) / (HEM.length - 1); out.push([creaseAt(t), [h[0], BODY.B], h[1], t]); });
  SIDE.forEach((q, i) => { const t = 0.6 + (0.4 * (i + 1)) / SIDE.length; out.push([creaseAt(t), [skinZ(q[0]), q[0]], q[1], t]); });
  return out;
}
/** The coupler's opening in the chin: half width and height at its head and at the hem. */
const NOTCH: ReadonlyArray<Pt> = [[0.35, 1.087], [0.43, BODY.B]];
/** The chin's posts from beside the opening round the corner up to the cheek: [front's edge, silhouette, its d, t of creaseAt]. */
const POSTS: ReadonlyArray<readonly [Pt, Pt, number, number]> = chinPosts();

/** Index triples joining two open lines that run round the middle c: negative numbers count the outer line (-1 its first point). */
function strip(inner: readonly Pt[], outer: readonly Pt[], c: Pt): number[] {
  const turn = (p: Pt): number => Math.atan2(p[0] - c[0], c[1] - p[1]);
  const out: number[] = [];
  let i = 0, j = 0;
  while (i + 1 < inner.length || j + 1 < outer.length) {
    const step = j + 1 >= outer.length || (i + 1 < inner.length && turn(inner[i + 1]!) <= turn(outer[j + 1]!));
    if (step) { out.push(i, i + 1, -1 - j); i++; } else { out.push(i, -2 - j, -1 - j); j++; }
  }
  return out;
}

/** Triangles [u, y] facing forward at d behind the face. */
const ahead = (m: MeshBuilder, X: At, mat: string, tris: readonly Pt[], d: number): void => m.facets(mat, tris.map((p): Vec3 => [X(d), p[1], -p[0]]), [1, 0, 0]);
/** A convex plate [u, y] whose front stands at d, t thick. */
const plateAt = (m: MeshBuilder, X: At, mat: string, p: readonly Pt[], d: number, t: number): void => m.slab(mat, p.map((q): Vec3 => [X(d), q[1], -q[0]]), [-t, 0, 0]);

function frame(m: MeshBuilder, X: At): void {
  const mid: Pt = [0, 2.3], n = OUTLINE.length;
  const lip = HOLE.map((p): Pt => [p[0] < 1e-9 ? 0 : p[0] + 0.014 * Math.min(1, p[0] / 1.2), p[1] + (p[1] > 2.3 ? 0.014 : p[1] < 1.6 ? -0.014 : 0)]);
  const rim: Pt[] = [[0, FOOT], ...POSTS.slice(0, -1).map((p) => p[0]), ...OUTLINE.map((_, i) => inset(i, ROUND))];
  m.scope("front", () => {
    const at = strip(lip, rim, mid).map((k) => (k >= 0 ? lip[k]! : rim[-1 - k]!));
    for (const s of [1, -1]) ahead(m, X, "frame", at.map((p): Pt => [s * p[0], p[1]]), 0);
  });
  m.scope("reveal", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < HOLE.length; i++) {
      const a = HOLE[i]!, b = HOLE[i + 1]!, p = lip[i]!, q = lip[i + 1]!, y = (a[1] + b[1]) / 2;
      // the depth seen from this stretch's own side of the ledge
      const dep = (h: number): number => depthAt(h + (y - h) * 1e-3);
      const P = (v: Pt, d: number): Vec3 => [X(d), v[1], s * v[0]];
      m.facets(y > LEDGE[1] ? "frameIn" : "frame", [P(p, 0), P(q, 0), P(b, dep(b[1])), P(p, 0), P(b, dep(b[1])), P(a, dep(a[1]))], [0.1, 2.3 - y > 0.9 ? 1 : y > 3.1 ? -1 : 0, -s * (y > 1.25 && y < 3.5 ? 1 : 0)]);
    }
  });
  m.scope("edge", () => {
    const rings: ReadonlyArray<Pt> = [...EDGE, [JOIN, 0]];
    for (const s of [1, -1]) for (let i = 0; i + 1 < n; i++) for (let k = 0; k + 1 < rings.length; k++) {
      const [d0, q0] = rings[k]!, [d1, q1] = rings[k + 1]!;
      const a = inset(i, q0), b = inset(i + 1, q0), c = inset(i + 1, q1), e = inset(i, q1);
      const P = (p: Pt, d: number): Vec3 => [X(d), p[1], s * p[0]];
      m.facets("frame", [P(a, d0), P(e, d1), P(c, d1), P(a, d0), P(c, d1), P(b, d0)], [k < 1 ? 0.8 : 0, OUTWARD[i]![1] + OUTWARD[i + 1]![1], s * (OUTWARD[i]![0] + OUTWARD[i + 1]![0])]);
    }
  });
  m.scope("shoulder", () => {
    // the frame's back standing over the coach roof
    for (const s of [1, -1]) for (let i = 2; i + 1 < n; i++) {
      const P = (p: Pt): Vec3 => [X(JOIN), p[1], s * p[0]], a = P(OUTLINE[i]!), b = P(OUTLINE[i + 1]!), c = P(BEHIND[i - 2]!), e = P(BEHIND[i - 1]!);
      m.facets("frameIn", [a, b, e, a, e, c], [-1, 0, 0]);
    }
  });
  m.scope("chin", () => {
    const [q, h] = [NOTCH[0]!, NOTCH[1]!], dq = 0.014, n3 = EDGE.length - 1;
    // ring k on a post: from the front's edge straight back to the silhouette, easing into the side's own edge at the cheek
    const at = (post: readonly [Pt, Pt, number, number], k: number): Vec3 => {
      const f = 1 - EDGE[k]![1] / ROUND, a = post[0], b = post[1], w = Math.max(0, (post[3] - 0.72) / 0.28);
      return [post[2] * Math.pow(f, 1 + 0.5 * post[3]) * (1 - w) + EDGE[k]![0] * w, a[1] + (b[1] - a[1]) * f, a[0] + (b[0] - a[0]) * f];
    };
    const dh = at(POSTS[0]!, n3)[0];
    for (const s of [1, -1]) {
      const V = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]], P = (w: number, y: number, d: number): Vec3 => [X(d), y, s * w];
      for (let i = 0; i + 1 < POSTS.length; i++) {
        for (let k = 0; k < n3; k++) { const a = V(at(POSTS[i]!, k)), b = V(at(POSTS[i + 1]!, k)), c = V(at(POSTS[i + 1]!, k + 1)), e = V(at(POSTS[i]!, k + 1)); m.facets("frame", [a, b, e, b, c, e], [0.5, -Math.cos((POSTS[i]![3] * Math.PI) / 2), s * Math.sin((POSTS[i]![3] * Math.PI) / 2)]); }
        // the cheek back to the join, the hem's underside
        const a = at(POSTS[i]!, n3), b = at(POSTS[i + 1]!, n3);
        if (b[1] > BODY.B + 1e-6) m.facets("frame", [V(a), V(b), P(b[2], b[1], JOIN), V(a), P(b[2], b[1], JOIN), P(a[2], a[1], JOIN)], [0, 0, s]);
        else m.facets("under", [V(a), V(b), P(b[2], b[1], JOIN), V(a), P(b[2], b[1], JOIN), P(a[2], a[1], JOIN)], [0, -1, 0]);
      }
      // over the coupler's opening and beside it
      m.facets("frame", [P(0, FOOT, 0), P(q[0], FOOT, 0), P(q[0], q[1], dq), P(0, FOOT, 0), P(q[0], q[1], dq), P(0, q[1], dq), P(q[0], q[1], dq), P(q[0], FOOT, 0), P(h[0], FOOT, 0)], [1, -0.3, 0]);
      for (let k = 0; k < n3; k++) m.facets("frame", [P(q[0], q[1], dq), V(at(POSTS[0]!, k)), V(at(POSTS[0]!, k + 1))], [1, -0.3, 0]);
      m.facets("under", [P(q[0], q[1], dq), P(h[0], h[1], dh), P(h[0], h[1], JOIN), P(q[0], q[1], dq), P(h[0], h[1], JOIN), P(q[0], q[1], JOIN)], [0, 0, -s]);
    }
    m.facets("under", fan(rect(dq, JOIN, -q[0], q[0])).map((p): Vec3 => [X(p[0]), q[1], p[1]]), [0, -1, 0]);
    ahead(m, X, "under", fan([[-h[0], h[1]], [h[0], h[1]], [q[0], q[1]], [-q[0], q[1]]]), JOIN - 0.006);
    // the slot over the coupler
    ahead(m, X, "black", fan(rect(-0.08, 0.08, 1.116, 1.134)), -0.003);
  });
}

/** The halftone between two heights: light squares growing down the dark ground until they meet, then dark ones shrinking on the light. */
function halftone(m: MeshBuilder, X: At, dark: string, light: string, top: number, foot: number): void {
  const ROWS = 14, pitch = 0.0725, step = (top - foot) / ROWS, mid = top - 7 * step;
  const whole: Pt[] = [...HOLE, ...HOLE.slice(1, -1).reverse().map((p): Pt => [-p[0], p[1]])];
  ahead(m, X, dark, fan(between(whole, mid, top)), PANEL);
  ahead(m, X, light, fan(between(whole, foot, mid)), PANEL);
  for (let k = 0; k < ROWS; k++) {
    const y = top - step * (k + 0.5), near = k < 7 ? (k + 1) / 7 : (ROWS - k) / 7, h = (step / 2) * (0.2 + 0.8 * near), shift = (k < 7 ? k : k + 1) % 2 ? 0.5 : 0;
    const out: Pt[] = [], edge = holeAt(y - h) - 0.006;
    for (let j = -20; j <= 20; j++) { const u = (j + shift) * pitch; if (Math.abs(u) + h < edge) out.push(...fan(rect(u - h, u + h, y - h, y + h))); }
    ahead(m, X, k < 7 ? light : dark, out, PANEL - 0.004);
  }
}

// ---------------------------------------------------------------------------
// the signs

/** The Yokosuka line's characters in a unit square, as strokes (the Yamanote line's are the 103's). */
const KANJI: ReadonlyArray<readonly [string, ReadonlyArray<readonly Pt[]>]> = [
  ["fu", [[[0.3, 1], [0.36, 0.86]], [[0.7, 1], [0.64, 0.86]], [[0.1, 0.84], [0.9, 0.84]], [[0.38, 0.84], [0.38, 0.5]], [[0.62, 0.84], [0.62, 0.5]], [[0.16, 0.74], [0.24, 0.56]], [[0.84, 0.74], [0.76, 0.56]], [[0.02, 0.49], [0.98, 0.49]], [[0.24, 0.38], [0.76, 0.38], [0.76, 0], [0.24, 0], [0.24, 0.38]], [[0.24, 0.19], [0.76, 0.19]]]],
  ["tsuu", [[[0.08, 0.94], [0.2, 0.8]], [[0.03, 0.58], [0.2, 0.58], [0.2, 0.2], [0.03, 0.05]], [[0.2, 0.16], [0.4, 0.03], [0.98, 0.03]], [[0.42, 0.95], [0.88, 0.95], [0.66, 0.8]], [[0.38, 0.14], [0.38, 0.74], [0.92, 0.74], [0.92, 0.16]], [[0.38, 0.54], [0.92, 0.54]], [[0.38, 0.35], [0.92, 0.35]], [[0.65, 0.74], [0.65, 0.14]]]],
  ["yoko", [[[0.02, 0.74], [0.36, 0.74]], [[0.19, 1], [0.19, 0]], [[0.18, 0.66], [0.03, 0.3]], [[0.21, 0.6], [0.35, 0.42]], [[0.42, 0.88], [0.96, 0.88]], [[0.56, 1], [0.56, 0.72]], [[0.82, 1], [0.82, 0.72]], [[0.38, 0.72], [1, 0.72]], [[0.45, 0.58], [0.93, 0.58], [0.93, 0.22], [0.45, 0.22], [0.45, 0.58]], [[0.45, 0.4], [0.93, 0.4]], [[0.69, 0.72], [0.69, 0.22]], [[0.56, 0.16], [0.42, 0]], [[0.82, 0.16], [0.97, 0]]]],
  ["su", [[[0.32, 0.98], [0.06, 0.74]], [[0.36, 0.7], [0.05, 0.42]], [[0.38, 0.42], [0.03, 0.04]], [[0.46, 0.95], [0.98, 0.95]], [[0.7, 0.95], [0.66, 0.8]], [[0.52, 0.8], [0.92, 0.8], [0.92, 0.22], [0.52, 0.22], [0.52, 0.8]], [[0.52, 0.61], [0.92, 0.61]], [[0.52, 0.41], [0.92, 0.41]], [[0.62, 0.18], [0.46, 0]], [[0.8, 0.18], [0.98, 0]]]],
  ["ga", [[[0.08, 0.88], [0.46, 0.88], [0.4, 0.6]], [[0.26, 1], [0.22, 0.76], [0.05, 0.6]], [[0.58, 0.9], [0.92, 0.9], [0.92, 0.64], [0.58, 0.64], [0.58, 0.9]], [[0.22, 0.52], [0.8, 0.52], [0.8, 0.16], [0.22, 0.16], [0.22, 0.52]], [[0.22, 0.4], [0.8, 0.4]], [[0.22, 0.28], [0.8, 0.28]], [[0.38, 0.13], [0.12, 0]], [[0.64, 0.13], [0.9, 0]]]],
];
function kanji(names: readonly string[], h: number, w: number, pitch: number, t: number): Pt[] {
  const out: Pt[] = [];
  names.forEach((name, i) => {
    const glyph = KANJI.find((k) => k[0] === name), u0 = (i - (names.length - 1) / 2) * pitch;
    const tris = glyph ? moved(bars(glyph[1].map((line) => line.map((q): Pt => [q[0] * w, q[1] * h])), t), -w / 2, 0) : signs([name], h, w, pitch, t);
    for (const p of moved(tris, u0, 0)) out.push(p);
  });
  return out;
}

function header(m: MeshBuilder, X: At, sub: Sub): void {
  const on = (mat: string, tris: readonly Pt[], lift: number): void => ahead(m, X, mat, tris, PANEL - lift);
  m.scope("sign", () => {
    if (sub === "s0") {
      on("ledWhite", [...moved(kanji(["yama", "te", "sen"], 0.125, 0.118, 0.14, 0.0155), -0.345, 3.285), ...moved(letters("Yamanote Line", 0.092, 0.036, 0.0135, 0.0115), 0.2, 3.302)], 0.004);
      on("ledLine", fan(rect(-0.56, 0.52, 3.257, 3.271)), 0.004);
    } else {
      on("ledGreen", fan(rect(-0.57, -0.28, 3.265, 3.455)), 0.004);
      on("ledWhite", [...moved(kanji(["fu", "tsuu"], 0.105, 0.1, 0.118, 0.0115), -0.425, 3.342), ...moved(letters("Local", 0.058, 0.03, 0.013, 0.009), -0.425, 3.276)], 0.008);
      on("ledWhite", fan(rounded(-0.262, -0.14, 3.29, 3.42, 0.03, 2)), 0.004);
      on("ledBlue", bars([[[-0.248, 3.304], [-0.154, 3.304], [-0.154, 3.406], [-0.248, 3.406], [-0.248, 3.304]]], 0.012), 0.008);
      on("black", moved(letters("JO", 0.055, 0.026, 0.01, 0.009), -0.201, 3.328), 0.008);
      on("ledWhite", [...moved(kanji(["yoko", "su", "ga", "sen"], 0.1, 0.094, 0.106, 0.0105), 0.2, 3.35), ...moved(letters("Yokosuka Line", 0.056, 0.0275, 0.011, 0.0085), 0.2, 3.279)], 0.004);
      on("ledBlue", fan(rect(-0.27, 0.53, 3.25, 3.264)), 0.004);
    }
  });
  m.scope("head lamps", () => {
    // a square block of LEDs at each side of the sign, white to the front
    for (const s of [1, -1]) {
      plateAt(m, X, "lampRim", rect(s * 0.93 - 0.058, s * 0.93 + 0.058, 3.297, 3.413), PANEL - 0.006, 0.006);
      const tris: Pt[] = [];
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) tris.push(...fan(rect(s * 0.93 + a * 0.0345 - 0.0155, s * 0.93 + a * 0.0345 + 0.0155, 3.355 + b * 0.0345 - 0.0155, 3.355 + b * 0.0345 + 0.0155)));
      on("lampHead", tris, 0.011);
    }
  });
  // red upright bars between them and the sign, lit at a train's rear
  m.scope("tail lamps", () => { for (const s of [1, -1]) on("lampRed", fan(rect(s * 0.645 - 0.05, s * 0.645 + 0.05, 3.265, 3.465)), 0.004); });
}

function panel(m: MeshBuilder, X: At, sub: Sub): void {
  const whole: Pt[] = [...HOLE, ...HOLE.slice(1, -1).reverse().map((p): Pt => [-p[0], p[1]])];
  m.scope("panel", () => {
    ahead(m, X, "cabMask", [...fan(between(whole, 1.935, 3.19)), ...fan(between(whole, 3.25, 3.54))], PANEL);
    ahead(m, X, "bar", fan(between(whole, 3.19, 3.25)), PANEL);
    // the field under the black, the ledge's shade, the sill sloping out to the lip
    if (sub === "s0") halftone(m, X, "cabMask", "field", 1.935, 1.452);
    else { ahead(m, X, "cream", fan(between(whole, 1.83, 1.935)), PANEL); halftone(m, X, "cream", "field", 1.83, 1.36); }
    ahead(m, X, "field", fan(between(whole, LEDGE[1], sub === "s0" ? 1.452 : 1.36)), PANEL);
    const foot = between(whole, LEDGE[0], LEDGE[1]), at = Math.max(...foot.filter((p) => p[1] > LEDGE[1] - 1e-6).map((p) => p[0]));
    m.facets("frameShade", fan(rect(PANEL, PANEL + 0.03, -at, at)).map((p): Vec3 => [X(p[0]), LEDGE[1], p[1]]), [0, -1, 0]);
    ahead(m, X, "frameShade", fan(foot), PANEL + 0.03);
    m.facets("frame", fan(between(whole, 1.18, LEDGE[0])).map((p): Vec3 => [X(depthAt(Math.min(p[1], LEDGE[0] - 1e-6))), p[1], -p[0]]), [1, 0.6, 0]);
  });
  m.scope("windscreen", () => {
    const g = 1.32, [y0, y1] = [2.17, 3.135];
    ahead(m, X, "screenGlass", fan(rect(-g, g, y0, y1)), PANEL - 0.004);
    ahead(m, X, "bezel", bars([[[-g, y1 + 0.006], [-g, y0], [g, y0], [g, y1 + 0.006]]], 0.014), PANEL - 0.008);
    // the numbers behind the glass: the train's over the set's
    const no = (text: string, h: number, w: number, u: number, y: number, t: number): void => ahead(m, X, "ledWhite", moved(letters(text, h, w, w * 0.36, t), u, y), PANEL - 0.009);
    if (sub === "s0") { no("1639G", 0.092, 0.052, -0.965, 2.988, 0.0115); no("01", 0.078, 0.046, -1.2, 2.232, 0.011); }
    else { no("1611S", 0.085, 0.052, -0.97, 2.988, 0.0115); no("F-12", 0.07, 0.04, -1.17, 2.235, 0.0095); }
  });
  m.scope("wipers", () => {
    // two parked along the screen's foot, one upright at the driver's side
    const arms: ReadonlyArray<readonly [Pt, Pt, Pt, Pt]> = [
      [[0.2, 2.06], [-0.28, 2.255], [-0.72, 2.32], [-0.08, 2.255]], [[0.81, 2.06], [0.2, 2.275], [-0.14, 2.3], [0.42, 2.265]], [[0.89, 2.06], [1.2, 2.5], [1.085, 2.3], [1.275, 2.68]],
    ];
    const V = (p: Pt, k: number): Vec3 => [X(PANEL - k), p[1], -p[0]];
    for (const w of arms) {
      m.rod("wiper", V(w[0], 0.04), V(w[1], 0.035), 0.01, 5);
      m.rod("wiper", V(w[2], 0.022), V(w[3], 0.022), 0.009, 4);
      plateAt(m, X, "wiper", rect(w[0][0] - 0.032, w[0][0] + 0.032, 2.035, 2.085), PANEL - 0.03, 0.03);
    }
    plateAt(m, X, "wiper", rect(0.38, 0.43, 2.04, 2.08), PANEL - 0.02, 0.02);
  });
}

// ---------------------------------------------------------------------------
// the gear under the face

/** The plough's plan on one side, [half width, d]. */
const PLOUGH: readonly Pt[] = [[0, 0.03], [0.42, 0.05], [0.62, 0.1], [1.15, 0.34], [1.24, 0.48], [1.26, 1.05]];
const ploughD = (w: number): number => { for (let i = 0; i + 1 < PLOUGH.length; i++) { const a = PLOUGH[i]!, b = PLOUGH[i + 1]!; if (w <= b[0] + 1e-9) return a[1] + ((b[1] - a[1]) * (w - a[0])) / (b[0] - a[0]); } return PLOUGH[PLOUGH.length - 1]![1]; };

function gear(m: MeshBuilder, X: At, sub: Sub): void {
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, X(d1), X(d0), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  m.scope("plough", () => {
    // one plate dipped under the coupler; the 1000 subseries' two cheeks stand clear of its electric coupler
    const heights: ReadonlyArray<Vec3> = sub === "s0"
      ? [[0, 0.235, 0.465], [0.42, 0.225, 0.465], [0.62, 0.22, 0.655], [1.15, 0.205, 0.655], [1.24, 0.3, 0.655], [1.26, 0.32, 0.655]]
      : [[0.45, 0.2, 0.21], [0.62, 0.2, 0.645], [1.15, 0.2, 0.645], [1.24, 0.29, 0.645], [1.26, 0.32, 0.645]];
    for (const s of [1, -1]) for (let i = 0; i + 1 < heights.length; i++) {
      const a = heights[i]!, b = heights[i + 1]!, side = a[0] > 1.23;
      const V = (w: number, y: number): Vec3 => [X(side ? (w > 1.25 ? 1.05 : 0.48) : ploughD(w) + (0.655 - y) * 0.06), y, s * w];
      // two triangular plates: the edges' lean differs from post to post
      const t: Vec3 = side ? [0, 0, -s * 0.03] : [-0.03, 0, 0];
      m.slab("skirtG", [V(a[0], a[1]), V(b[0], b[1]), V(b[0], b[2])], t);
      m.slab("skirtG", [V(a[0], a[1]), V(b[0], b[2]), V(a[0], a[2])], t);
    }
    // the stays that carry it
    for (const s of [1, -1]) { box("under", 0.42, 0.52, 0.5, BODY.B - 0.004, s * 0.72, s * 0.84); box("under", 0.5, 0.56, 0.3, BODY.B - 0.004, s * 1.09, s * 1.15); }
  });
  m.scope("coupler", () => {
    // the tight-lock coupler: a square head with its guide horn and pocket in a bracket, the draft gear behind it
    const y = 0.885;
    box("coupler", 0.02, 1.1, y - 0.075, y + 0.075, -0.08, 0.08);
    box("couplerFace", -0.13, 0.04, y - 0.13, y + 0.13, -0.2, 0.2);
    box("coupler", -0.1, 0.02, y + 0.13, y + 0.165, -0.15, 0.15);
    m.slab("couplerFace", [[X(-REACH), y - 0.09, 0.03], [X(-REACH), y + 0.07, 0.03], [X(-REACH), y + 0.07, 0.15], [X(-REACH), y - 0.09, 0.15]], [-0.05, 0, 0]);
    box("black", -0.134, -0.13, y - 0.1, y + 0.08, -0.16, -0.02);
    for (const s of [1, -1]) box("coupler", -0.12, 0.1, y - 0.16, y + 0.1, s * 0.215, s * 0.25);
    box("underSteel", 0.16, 0.4, y - 0.22, y + 0.03, -0.36, 0.36);
    if (sub === "s1000") {
      // the electric coupler slung under it, its contacts behind two round covers
      box("case", -0.11, 0.14, 0.285, 0.69, -0.265, 0.265);
      for (const at of [0.575, 0.385]) { m.rod("coverGrey", [X(-0.11), at, -0.17], [X(-0.11), at, 0.17], 0.062, 10); m.rod("couplerFace", [X(-0.11), at, 0.17], [X(-0.11), at, 0.215], 0.032, 8); }
    }
  });
  m.scope("end frame", () => {
    box("under", 0.52, 0.72, 0.5, BODY.B - 0.004, -1.2, 1.2);
    box("under", 0.6, 0.7, 0.28, 0.5, -0.62, 0.62);
    for (const s of [1, -1]) {
      // the stabilising pads beside the coupler, cases, pipes and cocks
      box("underSteel", 0.14, 0.4, 0.66, 0.9, s * 0.47, s * 0.65);
      box("coupler", 0.1, 0.16, 0.71, 0.86, s * 0.51, s * 0.61);
      box("underSteel", 0.3, 0.53, 0.66, 0.92, s * 0.8, s * 0.98);
      m.rod("pipe", [X(0.5), 0.58, s * 0.38], [X(0.02), 0.57, s * 0.38], 0.022, 6);
      box("underSteel", -0.03, 0.05, 0.53, 0.61, s * 0.34, s * 0.42);
      box("underSteel", 0.54, 1.0, 0.68, 0.9, s * 1.1, s * 1.27);
      const hose: ReadonlyArray<Pt> = [[0.44, 0.84], [0.47, 0.62], [0.58, 0.55], [0.7, 0.62], [0.74, 0.84]];
      for (let i = 0; i + 1 < hose.length; i++) { const a = hose[i]!, b = hose[i + 1]!; m.rod("hose", [X(0.24), a[1], s * a[0]], [X(0.24), b[1], s * b[0]], 0.017, 5); }
    }
    m.rod("pipe", [X(0.48), 0.56, -1.05], [X(0.48), 0.56, 1.05], 0.022, 6);
  });
}

/** A driving end from its coupler to the join, X the place of d behind the face (the car facing +X). */
export function drawNose(m: MeshBuilder, X: At, sub: Sub): void {
  m.scope("nose", () => {
    frame(m, X);
    panel(m, X, sub);
    m.scope("header", () => header(m, X, sub));
    gear(m, X, sub);
  });
}
