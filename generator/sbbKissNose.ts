// The nose of SBB's RABe 511 "KISS" (assets/sbb-kiss/SOURCES.md): a tall, steep, rounded face under a
// high dark dome, measured with cameras fitted jointly to four photographs - Weinfelden, Tossmuhle,
// St. Margrethen and head-on at Ziegelbrucke - to about 1 px of 1280. Heights above the rail, d metres
// behind the coupling plane, z across; the width of 2.8 m and the 2.5 m wheelbase set the scale.
//
// The body is Stadler's KISS, as the WESTbahn's (atWestbahnKissNose.ts) but of the first series: its
// large windscreen widens upward between two red bands that run back over the shoulders, a low dark
// arch is the cab's side window, and the open coupler bay stands between two ribbed crash absorbers.
//
// Every height v has a plan curve: a nearly flat front, a deep corner and the straight side back to
// the join with the coach body. The paint lies on a flat chart (u, v) of it, u the way from the centre
// line along that curve, and is cut into the skin (atWestbahnKissPaint.ts), never laid on it.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { between, areaOf, curve, cutCell, fit, line, oval, type Field } from "./atWestbahnKissPaint.ts";

/** The coach body's section: half width, belly, shoulder, crown, the side's lean, the skirt's bottom and top (the wheel arches' height) with their half widths over W, the roof's power. */
export const BODY = { W: 1.4, Y: 1.2, S: 4.1, C: 4.6, lean: 0.925, B: 0.6, A: 1.1, wa: 1, wl: 0.985, roofPower: 1.6, arc: 6 } as const;
/** The nose's join with the coach body, behind the coupling plane. */
export const JOIN = 2.8;
/** The unit of the Weinfelden photograph. */
export const NUMBER = "511 044";
/** The navy's upper edge; the white's, under the slate roof sides. */
export const NAVY = 1.505;
export const SLATE = 3.68;

/** The centre line, [v, d]: upright to the windscreen's foot, 17 degrees back over the screen, then the dome. */
const PROFILE: readonly Pt[] = [
  [BODY.B, 0.54], [0.75, 0.46], [1.1, 0.415], [1.36, 0.38], [1.95, 0.37], [2.2, 0.4], [2.6, 0.51], [3.0, 0.63], [3.3, 0.72], [3.52, 0.81], [3.7, 0.94], [3.87, 1.1], [4.0, 1.24],
  [4.12, 1.39], [4.25, 1.58], [4.36, 1.78], [4.46, 2.02], [4.54, 2.3], [BODY.C, 2.72],
];
/** The corner's depth along the car, [v, depth]. */
const DEPTH: readonly Pt[] = [[BODY.B, 0.6], [1.0, 0.65], [2.4, 0.68], [3.4, 0.62], [3.7, 0.52], [4.0, 0.42], [4.25, 0.32], [4.46, 0.18], [BODY.C, 0.05]];
/** The lower edge, [d, y]: level round the apron, rising over the leading wheels. */
const HEM: readonly Pt[] = [[1.96, BODY.B], [2.08, 0.69], [2.22, 0.8], [2.36, 0.89], [2.5, 0.97], [2.65, 1.045], [JOIN, BODY.A]];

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
/** The cab's section over the coaches': its shoulders are rounder, [v, share of the coach's half width], giving way to the coach's from 1.4 m back to the join. */
const ROUND: readonly Pt[] = [[3.3, 1], [3.5, 0.995], [3.76, 0.975], [4.0, 0.95], [4.28, 0.94], [4.45, 0.96], [BODY.C, 1]];
function pinch(v: number, d: number): number {
  const t = Math.max(0, Math.min(1, (d - 1.4) / (JOIN - 1.4)));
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
// the paint, [z, y] on the front (ofFront) and [d, y] on the side (ofSide)

/** The coupler's opening, half of it, under the apron's cross piece. */
const BAY = { hw: 0.655, top: 1.355 } as const;
/** The windscreen's black frame: its foot and head, the half widths there. */
const SCREEN = { y: [2.235, 3.5], hw: [0.742, 0.998] } as const;
/** The dome's edge against the red: beside the display, over the shoulder, along the roof to the cab's joint. */
const DOME: readonly Pt[] = [[0.998, 3.5], [1.018, 3.8], [1.03, 4.0], [1.035, 4.12]];
const DOME_SIDE: readonly Pt[] = [[1.85, 4.2], [2.33, 4.255]];
/** The red's outer edge: from the lamp unit up beside the cab window, then back to the joint under the slate roof. */
const RED: readonly Pt[] = [[0.79, 1.925], [0.925, 2.38], [1.08, 2.88], [1.2, 3.23]];
const RED_SIDE: readonly Pt[] = [[1.08, 3.4], [1.22, 3.53], [1.41, 3.625], [1.65, 3.685], [1.92, 3.71]];
/** The lamp unit, [z, y]: its inner edge, over it to the point and back under it. */
const LAMP: readonly Pt[] = [[0.538, 1.632], [0.643, 1.93], [0.9, 1.94], [1.1, 1.937], [1.208, 1.927], [1.19, 1.875], [1.08, 1.775], [0.93, 1.7], [0.73, 1.65]];
/** The cab's side window: the arch from its point beside the lamp unit up to its rear corner. */
const ARCH: readonly Pt[] = [[1.028, 2.215], [1.157, 2.5], [1.275, 2.8]];
const ARCH_SIDE: readonly Pt[] = [[1.08, 2.985], [1.38, 3.12], [1.66, 3.195], [1.95, 3.225], [2.25, 3.225]];
/** The cab's joint: up the body side, hidden by the window's pillar, then over the red to the crown. */
const JOINT_LOW: readonly Pt[] = [[1.15, BODY.B], [1.15, NAVY], [1.26, 2.21]];
const JOINT_HIGH: readonly Pt[] = [[1.76, 3.21], [1.92, 3.71], [2.12, 3.98], [2.33, 4.255], [2.46, 4.45], [2.5, BODY.C]];

function fieldsOf(): Field[] {
  const f: Field[] = [];
  const add = (mat: string, parts: Pt[][]): void => { f.push({ mat, parts }); };
  const fan = (p: readonly Pt[]): Pt[][] => p.slice(1, -1).map((q, i): Pt[] => [p[0]!, q, p[i + 2]!]);
  /** Between two heights, half widths z0 at the foot and z1 at the head. */
  const trapeze = (z0: number, z1: number, y0: number, y1: number): Pt[][] => between(fronts([[0, y0], [z0 / 2, y0], [z0, y0]]), fronts([[0, y1], [z1 / 2, y1], [z1, y1]]));
  add("", [[ofFront(0, BODY.B - 0.01), ofFront(BAY.hw, BODY.B - 0.01), ofFront(BAY.hw, BAY.top), ofFront(0, BAY.top)]]);
  // joints: the apron's lid, the cab's, the ledge under the slate roof side
  add("seam", [
    ...line(fronts([[0.663, BAY.top], [0.663, NAVY]]), 0.013),
    ...line(sides(JOINT_LOW), 0.014), ...line(sides(JOINT_HIGH), 0.016),
    ...line(sides([[1.925, SLATE - 0.025], [JOIN + 0.05, SLATE - 0.025]]), 0.02),
  ]);
  // the lamp unit: the big round lamp of LEDs inside, the small one outside, on black
  const lamp = (mat: string, z: number, y: number, r: number, n: number): void => add(mat, [oval(ofFront(z, y), r, r, n)]);
  lamp("lampHead", 0.73, 1.81, 0.08, 14); lamp("lampRing", 0.73, 1.81, 0.095, 14);
  lamp("lampTail", 0.935, 1.838, 0.05, 10); lamp("lampRing", 0.935, 1.838, 0.068, 12);
  add("lampPod", fan(fronts(LAMP)));
  // the upper head lamp in its trapeze window, the mesh over it, the destination display
  add("lampHead", [oval([0, 3.985], 0.083, 0.083, 14)]);
  add("lampGlass", trapeze(0.225, 0.142, 3.9, 4.1));
  add("frameBlack", trapeze(0.262, 0.17, 3.87, 4.13));
  add("mesh", trapeze(0.15, 0.13, 4.18, 4.42));
  add("displayG", trapeze(0.685, 0.63, 3.585, 3.815));
  add("frameBlack", trapeze(0.765, 0.685, 3.54, 3.856));
  // the windscreen, wider at its head, and its frame
  add("screenGlass", trapeze(0.705, 0.932, SCREEN.y[0] + 0.05, SCREEN.y[1] - 0.12));
  add("frameBlack", trapeze(SCREEN.hw[0], SCREEN.hw[1], SCREEN.y[0], SCREEN.y[1]));
  // the slate dome, and the slate behind the cab's joint
  const up = curve(fronts(DOME), 2), back = [up[up.length - 1]!, ...sides(DOME_SIDE)];
  add("slate", [
    ...between(up, up.map((p): Pt => [0, p[1]])),
    ...between(back, back.map((p): Pt => [p[0], BODY.C + 0.01])), [[0, back[0]![1]], back[0]!, [back[0]![0], BODY.C + 0.01], [0, BODY.C + 0.01]],
    ...between(sides([[1.92, 3.71], [2.12, 3.98], [2.33, 4.255], [2.335, BODY.C + 0.01]]), sides([[JOIN + 0.05, SLATE], [JOIN + 0.05, 3.98], [JOIN + 0.05, 4.255], [JOIN + 0.05, BODY.C + 0.01]])),
  ]);
  // the red: the panel between the lamp units, and the band beside the screen and over the shoulder
  const inner = [...fronts([[0.643, 1.925], [0.76, 2.38], [0.85, 2.88], [0.94, 3.27]]), ...up.map((p): Pt => [p[0] - 0.06, p[1]]), ...back.slice(1).map((p): Pt => [p[0], p[1] + 0.05])];
  const outer = curve([...fronts(RED), ...sides(RED_SIDE)], 2);
  add("red", [...between(outer, inner), ...trapeze(0.538, 0.643, 1.632, 1.925), ...between(fronts([[0, 1.62], [0.3, 1.622], [0.538, 1.632]]), fronts([[0, 1.64], [0.3, 1.64], [0.538, 1.64]])), ...trapeze(0.7, 0.8, 1.92, 2.4)]);
  // the cab's side window: the quarter pane, the slanted black pillar, the tall pane with round corners
  add("cabGlass", [
    ...between(sides([[0.75, 2.25], [1.1, 2.25], [1.5, 2.25]]), sides([[0.87, 2.66], [1.32, 3.02], [1.72, 3.15]])),
    fronts([[1.085, 2.25], [1.17, 2.5], [1.21, 2.62], [1.27, 2.62], [1.26, 2.25]]),
    ...between(sides([[1.67, 2.27], [1.71, 2.25], [2.26, 2.25], [2.31, 2.31]]), sides([[1.88, 3.12], [1.93, 3.15], [2.3, 3.15], [2.35, 3.08]])),
  ]);
  const arch = curve([...fronts(ARCH), ...sides(ARCH_SIDE)], 2), foot = sides([[2.32, 2.2], [2.39, 2.29]]), rear = sides([[2.41, 3.15], [2.33, 3.215]]);
  add("frameBlack", [...between(arch, arch.map((p): Pt => [p[0], 2.2])), [arch[arch.length - 1]!, [arch[arch.length - 1]![0], 2.2], foot[0]!, foot[1]!, rear[0]!, rear[1]!]]);
  // the front section's navy, below one level edge
  add("navy", [[[-0.01, BODY.B - 0.01], [6, BODY.B - 0.01], [6, NAVY], [-0.01, NAVY]]]);
  return f;
}

const ROWS: readonly number[] = [BODY.B, 0.8, BODY.A, BODY.Y, 1.36, NAVY, 1.95, 2.2, 2.6, 3.0, 3.3, 3.52, 3.7, 3.87, 4.0, ...HALF.slice(3).map((p) => p[0])];
const SHARES: readonly number[] = [0, 0.28, 0.51, 0.67, 0.79, 0.88, 0.955];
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
      cutCell(t, fields, v0 >= 3.7 ? "slate" : "white", (mat, poly) => {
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
      const k = n[0] * ((a[0] + b[0] + c[0]) / 3 - X(2.5)) + n[1] * ((a[1] + b[1] + c[1]) / 3 - 1.8) + (n[2] * (a[2] + b[2] + c[2])) / 3 < 0 ? -1 : 1;
      m.facets(mat, [a, b, c], [n[0] * k, n[1] * k, n[2] * k]);
    }
  });
}

/** A point `proud` off the skin at chart place (u, v) on side s (u may run negative across the centre line). */
function off(X: At, u: number, v: number, s: number, proud: number): Vec3 {
  const q = Math.abs(u), sd = u < 0 ? -s : s, h = 0.02, p = nosePoint(q, v);
  const n = cross(sub(nosePoint(q + h, v), nosePoint(Math.max(0, q - h), v)), sub(nosePoint(q, Math.min(BODY.C, v + h)), nosePoint(q, v - h)));
  const l = Math.hypot(n[0], n[1], n[2]) || 1, k = ((n[0] * (p[0] - 2.5) + n[1] * (p[1] - 1.8) + n[2] * p[2] < 0 ? -1 : 1) / l) * proud;
  return [X(p[0] + n[0] * k), p[1] + n[1] * k, sd * (p[2] + n[2] * k)];
}

// ---------------------------------------------------------------------------
// what stands on the skin

/** An arm of the emblem's arrows, mirrored by s across and by v up. */
const arm = (s: number, v: number): Pt[] => [[s * 0.62, v * 0.1], [s * 0.92, 0], [s * 0.5, v * 0.5], [s * 0.22, v * 0.5]];
const EMBLEM_PARTS: Pt[][] = [
  [[-0.62, -0.1], [0.62, -0.1], [0.62, 0.1], [-0.62, 0.1]], [[-0.1, 0.1], [0.1, 0.1], [0.1, 0.5], [-0.1, 0.5]], [[-0.1, -0.5], [0.1, -0.5], [0.1, -0.1], [-0.1, -0.1]],
  arm(1, 1), arm(1, -1), arm(-1, 1), arm(-1, -1),
];
/** SBB's emblem, [u, v] about its middle, one high: a cross between two arrows (triangles). */
export const EMBLEM: Pt[] = EMBLEM_PARTS.flatMap((q) => [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!]);

function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  // facing the train the reader's right is z = -e; the lettering lies across the centre line
  const at = (r: number, y: number, proud: number): Vec3 => { const q = ofFront(Math.abs(r), y); return off(X, r < 0 ? -q[0] : q[0], q[1], -e, proud); };
  const face = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([r, y]) => at(r, y, proud)), [e, 0, 0]);
  const text = (t: string, h: number, w: number, gap: number, stroke: number, r: number, y: number): Pt[] => strokeText(t, 0, 0, h, w, gap, false, stroke).map(([u, v]): Pt => [r + u, y + v]);
  m.scope("emblem", () => face("mark", EMBLEM.map(([u, v]): Pt => [u * 0.165, 1.752 + v * 0.165]), 0.005));
  m.scope("number", () => face("ink", text(NUMBER, 0.072, 0.036, 0.014, 0.013, -0.168, 1.532), 0.005));
  m.scope("display text", () => {
// in strips, to follow the front's curve over the dark display
    for (const r of [-0.54, -0.45, -0.36]) face("displayLit", [[r, 3.61], [r + 0.09, 3.61], [r + 0.09, 3.79], [r, 3.61], [r + 0.09, 3.79], [r, 3.79]], 0.007);
    face("frameBlack", text("S30", 0.125, 0.056, 0.027, 0.013, -0.515, 3.637), 0.013);
    face("displayLit", text("Winterthur", 0.13, 0.05, 0.02, 0.019, -0.22, 3.635), 0.005);
  });
  // the lid under the windscreen the wiper stands on, a fine joint round it
  m.scope("lid", () => {
    const bar = (z0: number, z1: number, y0: number, y1: number): void => face("seamRed", [[z0, y0], [z1, y0], [z1, y1], [z0, y0], [z1, y1], [z0, y1]], 0.004);
    bar(-0.2, -0.19, 1.9, 2.17); bar(0.42, 0.43, 1.9, 2.17); bar(-0.19, 0.42, 1.9, 1.909); bar(-0.19, 0.42, 2.161, 2.17);
  });
  m.scope("wiper", () => {
    m.rod("wiper", at(0, 2.02, 0), at(0, 2.02, 0.09), 0.055, 8);
    m.rod("wiper", at(-0.02, 2.0, 0.075), at(0.36, 2.36, 0.075), 0.026, 5);
    m.rod("wiper", at(0.36, 2.36, 0.075), at(0.6, 2.82, 0.055), 0.022, 5);
    m.rod("wiper", at(0.07, 2.0, 0.07), at(0.42, 2.3, 0.07), 0.02, 4);
    m.rod("wiper", at(0.42, 2.3, 0.07), at(0.65, 2.78, 0.05), 0.017, 4);
    m.rod("wiper", at(0.6, 2.35, 0.022), at(0.6, 3.23, 0.022), 0.026, 4);
  });
  for (const s of [1, -1]) {
    m.scope("mirror", () => {
      const [x0, x1] = [Math.min(X(1.08), X(1.25)), Math.max(X(1.08), X(1.25))];
      m.rod("rail", [X(1.2), 2.32, s * 1.36], [X(1.17), 2.42, s * 1.43], 0.03, 5);
      m.rod("rail", [X(1.17), 2.42, s * 1.43], [X(1.17), 2.64, s * 1.43], 0.03, 5);
      block(m, "wiper", x0, x1, 2.6, 2.96, ...side(s, 1.385, 1.485));
    });
    // the apron's sockets: a cover, the green plug, two small ones
    m.scope("sockets", () => {
      for (const [mat, d, w, y0, y1] of [["bay", 0.83, 0.07, 1.16, 1.24], ["plug", 0.81, 0.13, 0.98, 1.05], ["bay", 0.81, 0.13, 0.88, 0.95]] as Array<[string, number, number, number, number]>) {
        const p = [ofSide(d, y0), ofSide(d + w, y0), ofSide(d + w, y1), ofSide(d, y1)].map((q) => off(X, q[0], q[1], s, 0.005));
        m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [e * 0.5, 0, s]);
      }
    });
    crashAbsorber(m, X, s, e);
  }
}

/** The crash absorber before the apron on side s: a dark housing standing 0.3 m proud, seven ribs across its face and round its inner edge. */
function crashAbsorber(m: MeshBuilder, X: At, s: number, e: number): void {
  const ring = (a: number, b: number, y0: number, y1: number): Ring => { const q = side(s, a, b); return [[q[0], y0], [q[1], y0], [q[1], y1], [q[0], y1]]; };
  const sweep = (mat: string, r0: Ring, d0: number, r1: Ring, d1: number): void => { if (e > 0) m.sweep(mat, "x", r1, X(d1), r0, X(d0)); else m.sweep(mat, "x", r0, X(d0), r1, X(d1)); };
  m.scope("crash absorber", () => {
    sweep("crash", ring(0.668, 1.07, 0.93, 1.35), 0.21, ring(0.655, 1.17, 0.9, 1.385), 0.62);
    sweep("crash", ring(0.655, 1.17, 0.9, 1.385), 0.6201, ring(0.655, 1.2, 0.89, 1.39), 0.8);
    // each rib a lip: thin at its edge, thicker at its root
    for (let k = 0; k < 6; k++) { const y = 0.965 + k * 0.066; sweep("crashRib", ring(0.655, 1.075, y + 0.006, y + 0.022), 0.13, ring(0.655, 1.13, y - 0.012, y + 0.026), 0.3); }
  });
}

/** The coupler's bay behind the opening, the coupler on its shaft, the hoses beside it. */
function couplerBay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  m.scope("coupler bay", () => {
    block(m, "bay", ...span(1.32, 1.38), BODY.B + 0.004, 1.42, -0.66, 0.66);
    block(m, "bay", ...span(0.44, 1.32), BAY.top + 0.004, 1.42, -0.66, 0.66);
    for (const s of [1, -1]) block(m, "bay", ...span(0.5, 1.32), BODY.B + 0.004, BAY.top + 0.004, ...side(s, 0.662, 0.7));
    block(m, "bay", ...span(0.56, 1.32), 0.61, 0.65, -0.66, 0.66);
    // the bay's rear bulkhead with its ribs
    for (const z of [-0.42, 0.42]) block(m, "underLid", ...span(1.24, 1.32), 0.7, 1.34, z - 0.03, z + 0.03);
  });
  m.scope("coupler", () => {
    // the head: a deep plate with its cone and funnel, the horns either side, the electric head's silver tray under it
    block(m, "couplerG", ...span(0.12, 0.34), 1.02, 1.27, -0.2, 0.2);
    block(m, "couplerG", ...span(0.34, 0.52), 0.98, 1.3, -0.15, 0.15);
    for (const [z, mat, r0, r1, d] of [[0.1, "cover", 0.09, 0.045, 0.0], [-0.1, "bay", 0.085, 0.085, 0.112]] as Array<[number, string, number, number, number]>) {
      const a = ngon(12, r0, 0, z * e, 1.145), b = ngon(12, r1, 0, z * e, 1.145);
      if (e > 0) m.sweep(mat, "x", a, X(0.12), b, X(d)); else m.sweep(mat, "x", b, X(d), a, X(0.12));
    }
    for (const s of [1, -1]) {
      block(m, "cover", ...span(0.1, 0.4), 1.04, 1.12, ...side(s, 0.2, 0.25));
      block(m, "couplerG", ...span(0.24, 0.44), 1.2, 1.32, ...side(s, 0.151, 0.27));
    }
    block(m, "rail", ...span(0.08, 0.36), 0.93, 0.965, -0.21, 0.21);
    block(m, "cover", ...span(0.11, 0.4), 0.965, 1.02, -0.19, 0.19);
    block(m, "couplerG", ...span(0.52, 1.32), 1.03, 1.23, -0.11, 0.11);
    block(m, "underLid", ...span(0.7, 1.32), 0.84, 1.02, -0.24, 0.24);
    for (const s of [1, -1]) {
      m.rod("hose", [X(0.42), 1.2, s * 0.27], [X(0.66), 1.12, s * 0.42], 0.034, 6);
      m.rod("hose", [X(0.66), 1.12, s * 0.42], [X(0.9), 0.86, s * 0.5], 0.034, 6);
      m.rod("hose", [X(0.9), 0.86, s * 0.5], [X(1.32), 0.8, s * 0.5], 0.034, 6);
      m.rod("hose", [X(0.38), 0.95, s * 0.16], [X(0.62), 0.74, s * 0.3], 0.03, 6);
      m.rod("hose", [X(0.62), 0.74, s * 0.3], [X(1.32), 0.72, s * 0.34], 0.03, 6);
    }
  });
}

/** The dark plough under the apron, [y, front d at the middle, half width]: a wide shallow V, narrower at its foot. */
const PLOUGH: ReadonlyArray<readonly [number, number, number]> = [[0.598, 0.6, 1.33], [0.52, 0.68, 1.29], [0.27, 0.77, 0.98]];
function plough(m: MeshBuilder, X: At): void {
  m.scope("plough", () => {
    const ring = ([, f, hw]: readonly [number, number, number]): Ring => {
      const half: Pt[] = [[f, 0], [f + 0.1, hw * 0.5], [f + 0.24, hw * 0.84], [f + 0.46, hw * 0.97], [f + 0.8, hw], [1.95, hw]];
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
    block(m, "under", ...span(1.39, 1.94), 0.604, 1.09, -1.35, 1.35);
    block(m, "under", ...span(1.941, JOIN), 1.06, 1.096, -1.37, 1.37);
    for (const s of [1, -1]) {
      block(m, "under", ...span(1.942, 2.1), 0.71, 1.055, ...side(s, 0.61, 1.3));
      // the inner cheeks behind the crash absorbers
      block(m, "under", ...span(0.9, 1.385), 0.604, 0.64, ...side(s, 0.702, 1.24));
      // the sandbox and guard iron ahead of the leading wheel
      block(m, "boxLid", ...span(1.98, 2.2), 0.16, 0.42, ...side(s, 0.72, 0.98));
      block(m, "underLid", ...span(2.0, 2.14), 0.42, 0.7, ...side(s, 0.76, 0.92));
    }
    block(m, "under", ...span(1.945, 2.2), 0.5, 1.055, -0.6, 0.6);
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
