// The nose of the WESTbahn's KISS 2 (assets/westbahn-kiss/SOURCES.md): a tall, nearly upright face
// under a domed roof, measured with cameras fitted jointly to four views - head-on in the rain, both
// front corners and Stuttgart - to 1 to 1.5 px (docs/models/austria-units.md). Heights above the rail,
// d metres behind the coupling plane, z across; the width of 2.8 m and the wheelbase set the scale.
//
// Every height v has a plan curve: a nearly flat front, a deep corner and the straight side back to
// the join with the coach body. The paint lies on a flat chart (u, v) of it, u the way from the centre
// line along that curve (atWestbahnKissPaint.ts).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { between, areaOf, curve, cutCell, fit, line, oval, rounded, type Field } from "./atWestbahnKissPaint.ts";

/** The coach body's section: half width, belly, shoulder, crown, the side's lean, the skirt's bottom and top (the wheel arches' height) with their half widths over W, the roof's power. */
export const BODY = { W: 1.4, Y: 1.2, S: 4.0, C: 4.6, lean: 0.94, B: 0.58, A: 1.02, wa: 1, wl: 0.985, roofPower: 1.8, arc: 8 } as const;
/** The nose's join with the coach body, behind the coupling plane. */
export const JOIN = 3.2;

/** The centre line, [v, d]: upright from the apron to the windscreen's foot, 20 degrees back over the screen, then the dome. */
const PROFILE: readonly Pt[] = [
  [BODY.B, 0.92], [0.75, 0.84], [1.02, 0.8], [1.38, 0.78], [1.95, 0.79], [2.2, 0.83], [2.6, 0.94], [3.0, 1.08], [3.24, 1.18], [3.4, 1.27], [3.6, 1.42], [3.74, 1.55], [3.98, 1.81],
  [4.12, 2.0], [4.25, 2.21], [4.36, 2.42], [4.46, 2.65], [4.54, 2.88], [BODY.C, 3.12],
];
/** The corner's depth along the car, [v, depth]: z 0.74, 0.95 and 1.21 m out stand 0.05, 0.11 and 0.26 m behind the centre at the lamps. */
const DEPTH: readonly Pt[] = [[BODY.B, 0.6], [1.0, 0.65], [2.4, 0.68], [3.4, 0.62], [3.7, 0.5], [4.0, 0.4], [4.25, 0.3], [4.46, 0.18], [BODY.C, 0.05]];
/** The lower edge, [d, y]: level round the apron, rising over the leading wheels. */
const HEM: readonly Pt[] = [[2.36, BODY.B], [2.46, 0.65], [2.61, 0.74], [2.75, 0.83], [2.9, 0.91], [3.05, 0.98], [JOIN, BODY.A]];

/** The half width by height: the coach body's own section, so that the nose meets it at the join. */
const HALF: readonly Pt[] = [
  [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W],
  ...Array.from({ length: BODY.arc + 1 }, (_, k): Pt => {
    const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
    return k === BODY.arc ? [BODY.C, 0] : [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q];
  }),
];

const heightAt = (v: number, d: number): number => { if (v >= BODY.A) return v; const h = edgeAt(HEM, d); return h + ((BODY.A - h) * (v - BODY.B)) / (BODY.A - BODY.B); };
const planHeight = (y: number, d: number): number => { if (y >= BODY.A) return Math.min(BODY.C, y); const h = edgeAt(HEM, d); return h > BODY.A - 1e-6 ? BODY.A : BODY.B + (Math.max(0, y - h) / (BODY.A - h)) * (BODY.A - BODY.B); };
/** The cab's section over the coaches': its shoulders are rounder, [v, share of the coach's half width], giving way to the coach's from 1.7 m back to the join. */
const ROUND: readonly Pt[] = [[3.3, 1], [3.5, 0.985], [3.76, 0.94], [4.0, 0.87], [4.28, 0.895], [4.45, 0.945], [BODY.C, 1]];
function pinch(v: number, d: number): number {
  const t = Math.max(0, Math.min(1, (d - 1.7) / (JOIN - 1.7)));
  return 1 - (1 - edgeAt(ROUND, v)) * (1 - t * t * (3 - 2 * t));
}
/** The plan curve at height v: half width, the corner's depth, the centre line's d. */
const plan = (v: number) => ({ hw: Math.max(0.02, edgeAt(HALF, v)), dep: edgeAt(DEPTH, v), d0: edgeAt(PROFILE, v) });
/** How far the corner has fallen back at share q of the half width. */
const fall = (q: number): number => 1 - Math.sqrt(Math.max(0, 1 - Math.min(1, q) ** 3));

/** A point of the nose at chart place (u, v): [d, y, z >= 0]. */
export function nosePoint(u: number, v: number): Vec3 {
  const { hw, dep, d0 } = plan(v);
  if (u >= hw + dep) { const d = d0 + u - hw; return [d, heightAt(v, d), hw * pinch(v, d)]; }
  let [lo, hi]: [number, number] = [0, 1];
  for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (hw * mid + dep * fall(mid) < u) lo = mid; else hi = mid; }
  const q = (lo + hi) / 2, d = d0 + dep * fall(q);
  return [d, heightAt(v, d), hw * q * pinch(v, d)];
}
/** The chart place of the point z across at height y (on the front and its corners). */
export function ofFront(z: number, y: number): Pt {
  let v = y, q = z;
  for (let k = 0; k < 8; k++) { const { hw, dep, d0 } = plan(v), d = d0 + dep * fall(q / hw); v = planHeight(y, d); q = Math.min(hw, z / pinch(v, d)); }
  const { hw, dep } = plan(v);
  return [q + dep * fall(q / hw), v];
}
/** The chart place of the point d behind the coupling plane at height y (on the corners and the sides). */
export function ofSide(d: number, y: number): Pt {
  const v = planHeight(y, d), { hw, dep, d0 } = plan(v), dd = Math.max(0, d - d0);
  if (dd >= dep) return [hw + dd, v];
  return [hw * (1 - (1 - dd / dep) ** 2) ** (1 / 3) + dd, v];
}
const fronts = (pts: readonly Pt[]): Pt[] => pts.map(([z, y]) => ofFront(z, y));
const sides = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]) => ofSide(d, y));

// ---------------------------------------------------------------------------
// the paint

/** The dark dome's edge: up the front, [z, y], from its foot over the lamps, widening to the roof's corner; then back along the roof, [d, y]. */
const MASK: readonly Pt[] = [[0.743, 1.95], [0.86, 2.3], [0.94, 2.65], [1.015, 3.04], [1.055, 3.38], [1.08, 3.72], [1.09, 3.9], [1.1, 4.05]];
const MASK_ROOF: readonly Pt[] = [[2.3, 4.078], [2.5, 4.09], [2.85, 4.095], [JOIN + 0.05, 4.085]];
/** The cab window's black wedge: from its point beside the lamps, lower edge [d, y] and the edge under the white pillar, [z, y] then [d, y]. */
const WEDGE_LOW: readonly Pt[] = [[1.62, 1.985], [2.1, 2.03], [2.58, 2.07], [2.66, 2.12]];
const WEDGE_BACK: readonly Pt[] = [[2.66, 2.12], [2.73, 2.29], [2.81, 2.6], [2.9, 2.79], [3.05, 2.94], [JOIN, 3.005]];
const WEDGE_FRONT: readonly Pt[] = [[0.948, 1.944], [1.06, 2.18], [1.16, 2.41], [1.25, 2.62], [1.315, 2.82]];
const WEDGE_TOP: readonly Pt[] = [[1.62, 3.03], [1.84, 3.13], [2.1, 3.21], [2.6, 3.29], [JOIN + 0.05, 3.36]];
/** The top edge of the light blue, over the apron and up the side: [z, y], then [d, y]. */
const BLUE_FRONT: readonly Pt[] = [[0, 1.505], [0.53, 1.505], [0.9, 1.525], [1.2, 1.555]];
const BLUE_SIDE: readonly Pt[] = [[1.6, 1.59], [2.01, 1.625], [2.43, 1.69], [2.85, 1.79], [JOIN + 0.05, 1.9]];
/** The lamp unit seen head-on, [z, y]: its inner edge, over it to the point and back under it. */
const LAMP: readonly Pt[] = [[0.53, 1.515], [0.635, 1.815], [0.95, 1.825], [1.12, 1.815], [1.2, 1.79], [1.21, 1.76], [1.15, 1.69], [1.03, 1.61], [0.84, 1.545]];
/** The coupler's opening, half of it: the pale hood's edges, then upright down to the hem. */
const OPENING: readonly Pt[] = [[0, 1.5], [0.53, 1.5], [0.655, 1.385], [0.655, 1.0], [0.655, 0.8], [0.655, BODY.B]];

function fieldsOf(): Field[] {
  const f: Field[] = [];
  const add = (mat: string, parts: Pt[][]): void => { f.push({ mat, parts }); };
  const centre = (y: number): Pt => ofFront(0, y);
  const fan = (p: readonly Pt[]): Pt[][] => p.slice(1, -1).map((q, i): Pt[] => [p[0]!, q, p[i + 2]!]);
  add("", between(fronts(OPENING), [centre(1.5), centre(1.45), centre(1.385), centre(1.0), centre(0.8), centre(BODY.B - 0.01)]));
  // joints: over the apron and down the face's rear edge
  add("seam", [
    ...line([...fronts([[0.655, 1.395], [0.9, 1.395], [1.15, 1.395]]), ...sides([[1.35, 1.395], [1.56, 1.395]])], 0.022),
    ...line(sides([[1.6, BODY.B], [1.56, 0.72], [1.55, 1.38], [1.6, 1.97]]), 0.014),
    ...line(sides([[2.06, 3.22], [2.25, 3.49], [2.33, 3.8], [2.35, 4.06]]), 0.014),
    ...line(sides([[2.25, 3.49], [JOIN, 3.49]]), 0.018),
  ]);
  // the lamp unit: a lens of LEDs outside, a round lamp inside, on a pale plate in a dark joint
  const led: Pt[] = fronts([[0.87, 1.615], [0.99, 1.625], [1.085, 1.68], [1.09, 1.755], [0.88, 1.765]]);
  add("lampHead", [led]);
  add("lampRound", [oval(ofFront(0.742, 1.68), 0.078, 0.078, 14)]);
  add("lampRing", [oval(ofFront(0.742, 1.68), 0.1, 0.098, 14)]);
  add("podG", fan(fronts([[0.555, 1.53], [0.648, 1.8], [0.95, 1.81], [1.11, 1.8], [1.18, 1.78], [1.185, 1.76], [1.13, 1.695], [1.02, 1.625], [0.835, 1.56]])));
  add("seam", fan(fronts(LAMP)));
  // the roof lamp in its trapezoid glass, the grille over it
  add("lampHead", [oval([0, 3.85], 0.082, 0.082, 16)]);
  add("lampGlass", between(fronts([[0, 3.745], [0.247, 3.745]]), fronts([[0, 3.975], [0.156, 3.975]])));
  add("slot", between(fronts([[0, 4.04], [0.13, 4.04]]), fronts([[0, 4.24], [0.13, 4.24]])));
  // the windscreen: a rectangle in a black frame
  add("screenGlass", between(fronts([[0, 2.19], [0.3, 2.19], [0.61, 2.19]]), fronts([[0, 3.24], [0.3, 3.24], [0.62, 3.24]])));
  add("frameBlack", between(fronts([[0, 2.1], [0.35, 2.1], [0.7, 2.1]]), fronts([[0, 3.31], [0.35, 3.31], [0.7, 3.31]])));
  add("seam", line([centre(3.365), ...fronts([[0.5, 3.365], [1.04, 3.365]])], 0.02));
  // the dome round it
  const rim = curve([...fronts(MASK), ...sides(MASK_ROOF)], 3), foot = 3 * (MASK.length - 1), edge = rim.slice(0, foot + 1), last = edge[foot]!;
  const screen = edge.filter((p) => p[1] < 3.38);
  const lid = [...edge.slice(screen.length - 1)], top = rim.slice(foot);
  add("mask", between(screen, screen.map((p): Pt => [0, p[1]])));
  add("dome", [...between(lid, lid.map((p): Pt => [0, p[1]])), ...between(top, top.map((p): Pt => [p[0], BODY.C + 0.01])), [[0, last[1]], last, [last[0], BODY.C + 0.01], [0, BODY.C + 0.01]]]);
  // the cab's side window: the quarter pane and the tall sliding one in the black wedge
  add("cabGlass", [
    ...between(sides([[1.34, 2.13], [1.6, 2.13], [1.86, 2.13]]), sides([[1.52, 2.62], [1.68, 2.87], [1.99, 3.05]])),
    rounded(ofSide(2.22, 2.5)[0], ofSide(2.56, 2.5)[0], 2.17, 3.05, 0.06),
  ]);
  add("frameBlack", [rounded(ofSide(2.17, 2.5)[0], ofSide(2.61, 2.5)[0], 2.12, 3.1, 0.09)]);
  const low = [ofFront(0.948, 1.944), ...sides(WEDGE_LOW)], front = curve([...fronts(WEDGE_FRONT), ...sides(WEDGE_TOP)], 2);
  const back = curve(sides(WEDGE_BACK), 2);
  // from the point to the pillar's foot, then up the swept back edge
  add("wedge", between([...low, ...back.slice(1)], front));
  // light blue below its swooping edge, white above
  const blue = curve([...fronts(BLUE_FRONT), ...sides(BLUE_SIDE)], 2);
  add("blue", between(blue, blue.map((p): Pt => [p[0], BODY.B - 0.01])));
  return f;
}

const ROWS: readonly number[] = [BODY.B, 0.72, 0.87, BODY.A, BODY.Y, 1.385, 1.5, 1.7, 1.95, 2.2, 2.5, 2.8, 3.08, 3.36, 3.55, 3.72, 3.87, ...HALF.slice(3).map((p) => p[0])];
const SHARES: readonly number[] = [0, 0.25, 0.46, 0.6, 0.71, 0.8, 0.87, 0.93, 0.975];
const RUN: readonly number[] = [0, 0.3, 0.65, 1];
/** The chart place of column j on row v. */
function column(v: number, j: number): number {
  const { hw, dep, d0 } = plan(v);
  if (j < SHARES.length) return hw * SHARES[j]! + dep * fall(SHARES[j]!);
  return hw + dep + (JOIN - d0 - dep) * RUN[j - SHARES.length]!;
}
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
type At = (d: number) => number;

/** The skin: every grid triangle cut by the paint. */
function skin(m: MeshBuilder, X: At): void {
  const fields = fit(fieldsOf()), found = new Map<string, Vec3[]>(), cols = SHARES.length + RUN.length;
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < cols; j++) {
    const [v0, v1] = [ROWS[i]!, ROWS[i + 1]!];
    const a: Pt = [column(v0, j), v0], b: Pt = [column(v0, j + 1), v0], c: Pt = [column(v1, j + 1), v1], d: Pt = [column(v1, j), v1];
    for (const t of [[a, b, c], [a, c, d]] as Pt[][]) {
      const area = areaOf(t);
      if (area < 1e-7) continue;
      const P = t.map((q) => nosePoint(q[0], q[1]));
      // a chart place in this triangle, on its flat facet
      const at = (q: Pt): Vec3 => {
        const k1 = areaOf([t[0]!, q, t[2]!]) / area, k2 = areaOf([t[0]!, t[1]!, q]) / area, k0 = 1 - k1 - k2;
        return [P[0]![0] * k0 + P[1]![0] * k1 + P[2]![0] * k2, P[0]![1] * k0 + P[1]![1] * k1 + P[2]![1] * k2, P[0]![2] * k0 + P[1]![2] * k1 + P[2]![2] * k2];
      };
      cutCell(t, fields, "white", (mat, poly) => {
        if (mat === "") return;
        const list = found.get(mat) ?? [];
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
        found.set(mat, list);
      });
    }
  }
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const place = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]];
      const a = place(list[i]!), b = place(list[i + 1]!), c = place(list[i + 2]!), n = cross(sub(b, a), sub(c, a));
      const k = n[0] * ((a[0] + b[0] + c[0]) / 3 - X(2.8)) + n[1] * ((a[1] + b[1] + c[1]) / 3 - 1.8) + (n[2] * (a[2] + b[2] + c[2])) / 3 < 0 ? -1 : 1;
      m.facets(mat, [a, b, c], [n[0] * k, n[1] * k, n[2] * k]);
    }
  });
}

/** A point `proud` off the skin at chart place (u, v) on side s (u may run negative across the centre line). */
function off(X: At, u: number, v: number, s: number, proud: number): Vec3 {
  const q = Math.abs(u), sd = u < 0 ? -s : s, h = 0.02, p = nosePoint(q, v);
  const n = cross(sub(nosePoint(q + h, v), nosePoint(Math.max(0, q - h), v)), sub(nosePoint(q, Math.min(BODY.C, v + h)), nosePoint(q, v - h)));
  const l = Math.hypot(n[0], n[1], n[2]) || 1, k = ((n[0] * (p[0] - 2.8) + n[1] * (p[1] - 1.8) + n[2] * p[2] < 0 ? -1 : 1) / l) * proud;
  return [X(p[0] + n[0] * k), p[1] + n[1] * k, sd * (p[2] + n[2] * k)];
}

// ---------------------------------------------------------------------------
// what stands on the skin

/** The company's mark, [u, v] over its height: a blue chevron, then the lime one leaning over it. */
export const MARK: ReadonlyArray<{ mat: string; pts: Pt[] }> = [
  { mat: "markBlue", pts: [[0, 0.18], [0.42, 0.18], [0.42, 0.62], [0.12, 0.62]] },
  { mat: "green", pts: [[0.42, 0], [0.86, 0], [0.86, 1], [0.62, 0.9], [0.42, 0.62]] },
  { mat: "green", pts: [[0.86, 0.2], [1.08, 0.32], [1.34, 1], [0.86, 1]] },
];
/** The lower-case letters of the company's name, strokes on a cell one wide, x height 0.7 of the ascenders'. */
const E_: Pt[] = [[0.04, 0.38], [0.94, 0.38], [0.94, 0.56], [0.8, 0.7], [0.18, 0.7], [0.04, 0.56], [0.04, 0.14], [0.18, 0], [0.9, 0]];
const LETTERS: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  [[[0, 0.7], [0.1, 0], [0.4, 0], [0.55, 0.62], [0.62, 0], [0.92, 0], [1.1, 0.7]]],
  [E_],
  [[[0.94, 0.7], [0.18, 0.7], [0.06, 0.6], [0.06, 0.45], [0.18, 0.36], [0.82, 0.36], [0.94, 0.26], [0.94, 0.1], [0.82, 0], [0.04, 0]]],
  [[[0.24, 1], [0.24, 0.12], [0.4, 0], [0.84, 0]], [[0.04, 0.7], [0.84, 0.7]]],
  [[[0.06, 1], [0.06, 0], [0.8, 0], [0.94, 0.14], [0.94, 0.56], [0.8, 0.7], [0.06, 0.7]]],
  [[[0.1, 0.7], [0.8, 0.7], [0.94, 0.56], [0.94, 0], [0.18, 0], [0.06, 0.1], [0.06, 0.3], [0.18, 0.4], [0.94, 0.4]]],
  [[[0.06, 1], [0.06, 0]], [[0.06, 0.7], [0.8, 0.7], [0.94, 0.56], [0.94, 0]]],
  [[[0.06, 0], [0.06, 0.7], [0.8, 0.7], [0.94, 0.56], [0.94, 0]]],
];
/** The company's name, triangles [u, v] from its start: ascenders h tall, letters w wide, leaning forward. */
export const nameStrokes = (h: number, w: number, gap: number, stroke: number): Pt[] => LETTERS.flatMap((letter, i) => letter.flatMap((st) => line(st.map(([u, v]): Pt => [i * (w + gap) + u * w + v * h * 0.18, v * h]), stroke).flat()));

function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  // facing the train the reader's right is z = -e; the lettering lies across the centre line
  const face = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([r, y]) => { const q = ofFront(Math.abs(r), y); return off(X, r < 0 ? -q[0] : q[0], q[1], -e, proud); }), [e, 0, 0]);
  m.scope("name", () => {
    for (const { mat, pts } of MARK) face(mat, pts.slice(1, -1).flatMap((q, i) => [pts[0]!, q, pts[i + 2]!]).map(([u, v]): Pt => [-0.46 + u * 0.19, 1.555 + v * 0.19]), 0.006);
    face("ink", nameStrokes(0.105, 0.064, 0.017, 0.019).map(([u, v]): Pt => [-0.185 + u, 1.575 + v]), 0.006);
  });
  // the hatch under the windscreen, a fine joint round it
  m.scope("hatch", () => {
    const bar = (z0: number, z1: number, y0: number, y1: number): void => face("seam", [[z0, y0], [z1, y0], [z1, y1], [z0, y0], [z1, y1], [z0, y1]], 0.004);
    bar(-0.31, -0.3, 1.75, 1.94); bar(0.3, 0.31, 1.75, 1.94); bar(-0.3, 0, 1.75, 1.76); bar(0, 0.3, 1.75, 1.76);
  });
  m.scope("wiper", () => {
    const at = (r: number, y: number, proud: number): Vec3 => { const q = ofFront(Math.abs(r), y); return off(X, r < 0 ? -q[0] : q[0], q[1], -e, proud); };
    m.rod("wiper", at(-0.02, 1.9, 0), at(-0.02, 1.9, 0.09), 0.05, 8);
    m.rod("wiper", at(-0.02, 1.92, 0.07), at(0.4, 2.7, 0.08), 0.02, 4);
    m.rod("wiper", at(0.05, 1.92, 0.07), at(0.45, 2.66, 0.08), 0.016, 4);
    m.rod("wiper", at(0.46, 3.13, 0.03), at(0.38, 2.38, 0.03), 0.022, 4);
  });
  for (const s of [1, -1]) {
    m.scope("mirror", () => {
      const [x0, x1] = [Math.min(X(1.62), X(1.84)), Math.max(X(1.62), X(1.84))];
      m.rod("wiper", [X(1.74), 2.36, s * 1.36], [X(1.74), 2.5, s * 1.465], 0.02, 5);
      block(m, "frameBlack", x0, x1, 2.5, 2.88, ...side(s, 1.43, 1.53));
    });
    // the control sockets on the apron's side
    m.scope("sockets", () => {
      for (const [d, y0, y1] of [[1.32, 1.12, 1.22], [1.32, 0.96, 1.02], [1.32, 0.86, 0.93]] as Array<[number, number, number]>) {
        const p = [ofSide(d, y0), ofSide(d + 0.09, y0), ofSide(d + 0.09, y1), ofSide(d, y1)].map((q) => off(X, q[0], q[1], s, 0.005));
        m.facets("slot", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [e * 0.5, 0, s]);
      }
    });
    // the crash box before the apron on each side of the coupler: a deep housing, ribbed across its front and flank
    m.scope("crash box", () => {
      const ring = (a: number, b: number, y0: number, y1: number): Ring => { const q = side(s, a, b); return [[q[0], y0], [q[1], y0], [q[1], y1], [q[0], y1]]; };
      const sweep = (mat: string, r0: Ring, d0: number, r1: Ring, d1: number): void => { if (e > 0) m.sweep(mat, "x", r1, X(d1), r0, X(d0)); else m.sweep(mat, "x", r0, X(d0), r1, X(d1)); };
      sweep("crash", ring(0.7, 1.13, 0.82, 1.24), 0.64, ring(0.665, 1.2, 0.77, 1.28), 1.12);
      for (let k = 0; k < 5; k++) { const y = 0.845 + k * 0.083; sweep("crashRib", ring(0.72, 1.15, y, y + 0.035), 0.6, ring(0.7, 1.19, y, y + 0.035), 0.92); }
    });
  }
}

/** The coupler's bay behind the opening, the pale hood over it with the set's number, the coupler's housing and cover. */
function couplerBay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  m.scope("coupler bay", () => {
    block(m, "bay", ...span(1.7, 1.76), BODY.B + 0.004, 1.42, -0.66, 0.66);
    block(m, "bay", ...span(1.0, 1.7), 1.375, 1.41, -0.66, 0.66);
    for (const s of [1, -1]) block(m, "bay", ...span(0.86, 1.7), BODY.B + 0.004, 1.375, ...side(s, 0.662, 0.7));
    block(m, "bay", ...span(0.95, 1.7), 0.59, 0.63, -0.66, 0.66);
  });
  m.scope("hood", () => {
    // from the opening's upper edge down and back to the bay's roof
    const top = (z: number): Vec3 => { const q = ofFront(Math.abs(z), 1.5), p = nosePoint(q[0], q[1]); return [X(p[0] + 0.002), p[1], z]; };
    const [a, b, c, d]: [Vec3, Vec3, Vec3, Vec3] = [top(-0.53), top(0.53), [X(0.99), 1.4, 0.6], [X(0.99), 1.4, -0.6]];
    const mid = top(0);
    m.facets("hoodG", [a, mid, d, mid, c, d, mid, b, c], [e, 0.4, 0]);
    for (const s of [1, -1]) {
      const q = ofFront(0.655, 1.385), p = nosePoint(q[0], q[1]), t = s > 0 ? b : a, r = s > 0 ? c : d;
      m.facets("hoodDark", [t, [X(p[0]), p[1], s * 0.655], r], [e, 0, -s]);
    }
    // the set's number, as far as the Melk photograph shows it
    m.facets("ink", strokeText("08", 0, 0, 0.055, 0.045, 0.02, false, 0.012).map(([u, v]): Vec3 => [X(0.78 + (0.075 - v) * 2.1) + e * 0.007, 1.424 + v, -e * (u - 0.055)]), [e, 0.4, 0]);
  });
  m.scope("coupler housing", () => {
    block(m, "couplerG", ...span(0.5, 0.85), 0.82, 1.17, -0.25, 0.25);
    block(m, "couplerG", ...span(0.05, 0.499), 0.87, 1.13, -0.22, 0.22);
    // the automatic coupler's face: a cone beside a funnel
    for (const [z, mat, r0, r1, d] of [[0.115, "cover", 0.1, 0.045, 0.0], [-0.115, "bay", 0.105, 0.105, 0.044]] as Array<[number, string, number, number, number]>) {
      const a = ngon(12, r0, 0, z * e, 1.0), b = ngon(12, r1, 0, z * e, 1.0);
      if (e > 0) m.sweep(mat, "x", a, X(0.055), b, X(d)); else m.sweep(mat, "x", b, X(d), a, X(0.055));
    }
    block(m, "cover", ...span(0.5, 0.86), 1.2, 1.36, -0.31, 0.31);
    block(m, "couplerG", ...span(0.6, 1.72), 0.78, 0.98, -0.16, 0.16);
    for (const s of [1, -1]) {
      m.rod("hose", [X(0.7), 1.2, s * 0.34], [X(0.95), 1.0, s * 0.42], 0.03, 6);
      m.rod("hose", [X(0.95), 1.0, s * 0.42], [X(1.72), 1.05, s * 0.42], 0.03, 6);
      m.rod("hose", [X(0.55), 0.83, s * 0.2], [X(0.75), 0.68, s * 0.3], 0.025, 6);
    }
  });
}

/** The black plough under the apron, [y, front d at the middle, half width]. */
const PLOUGH: ReadonlyArray<readonly [number, number, number]> = [[0.57, 0.95, 1.34], [0.36, 0.86, 1.28], [0.17, 0.82, 1.08]];
function plough(m: MeshBuilder, X: At): void {
  m.scope("plough", () => {
    const ring = ([, f, hw]: readonly [number, number, number]): Ring => {
      const half: Pt[] = [[f, 0], [f + 0.04, hw * 0.45], [f + 0.16, hw * 0.74], [f + 0.42, hw * 0.94], [f + 0.75, hw], [2.35, hw]];
      const pts: Pt[] = [...half.slice(1).map(([d, z]): Pt => [X(d), z]).reverse(), [X(half[0]![0]), 0], ...half.slice(1).map(([d, z]): Pt => [X(d), -z])];
      return pts;
    };
    const rings = PLOUGH.map(ring);
    // counter-clockwise from above, whichever way the car faces
    const turn = areaOf(rings[0]!) > 0 ? -1 : 1, wound = rings.map((r): Ring => (turn < 0 ? [...r].reverse() : r));
    m.loft("plough", wound[1]!, PLOUGH[1]![0], wound[0]!, PLOUGH[0]![0], true);
    m.loft("plough", wound[2]!, PLOUGH[2]![0], wound[1]!, PLOUGH[1]![0], false);
    m.cap("plough", wound[2]!, PLOUGH[2]![0], false);
  });
}

/** The cab's floor and frame from the bay back to the join. */
function frame(m: MeshBuilder, X: At): void {
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  m.scope("nose frame", () => {
    block(m, "under", ...span(1.77, 2.34), 0.584, 1.02, -1.35, 1.35);
    block(m, "under", ...span(2.341, JOIN), 0.98, 1.016, -1.37, 1.37);
    block(m, "under", ...span(2.342, 2.5), 0.69, 0.975, ...side(1, 0.61, 1.3));
    block(m, "under", ...span(2.342, 2.5), 0.69, 0.975, ...side(-1, 0.61, 1.3));
    block(m, "under", ...span(2.345, 2.6), 0.5, 0.975, -0.6, 0.6);
    // the inner cheeks behind the crash boxes
    for (const s of [1, -1]) block(m, "under", ...span(1.25, 1.765), 0.584, 0.62, ...side(s, 0.702, 1.24));
  });
}

/** The nose from the coupling plane to the join, X the place of d behind that plane. */
export function drawKissNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    details(m, X);
    couplerBay(m, X);
    plough(m, X);
    frame(m, X);
  });
}
