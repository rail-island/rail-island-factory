// The nose of the JR East E4 Max, from its tip to the joint ahead of the first window: the round
// low snout with its oval coupler cover, the cheeks that carry the lamps, the canopy round the wide
// windscreen running back to a point on the roof, and round it the tall full-width wall of the
// double-deck body. See docs/models/shinkansen.md, "The E4 Max".
//
// Measured with cameras fitted together to four photographs (assets/shinkansen-e4/SOURCES.md): P3 head
// on, P13 and P20 three-quarter, E453-113 from the side; 36 points, most within 3 px. The surface below
// was then fitted to the outlines, the edge of the line, the screen, the lamps and the cover in all four.
// d metres run back from the tip, y up from the rail, z out from the centre line. The real train is
// 3.38 m wide; the game's loading gauge lets 3.24 m stand, so z is the measured one times 0.9586.
//
// Each section is two superellipses about one axis, the canopy's (narrow, high) and the wall's (as wide
// as the train), joined smoothly; under the axis one more, cut off level at the nose's lower edge.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { type At, beyond, convex, cross, dot, type Field, grown, line, painted, type Part, placer, smooth, star, sub, type Tri } from "./eurostar373Skin.ts";

/** The body's section behind the nose: half width, belly, shoulder, crown, the roof's power, the lower body's foot. */
export const BODY = { W: 1.62, Y: 1.2, S: 3.72, C: 4.485, lean: 0.985, power: 3.6, A: 0.9, arc: 9 } as const;
/** Where the nose ends, the body's full section. */
export const JOIN = 11.5;
/** The leading bogie's centre behind the tip. */
export const NOSE_BOGIE = 4.86;
/** The front and rear walls of its bay. */
const BAY: Pt = [2.95, 6.7];
/** The skirt's lower edge, and the top of the hollow behind it. */
export const SKIRT = { y: 0.19, top: 1.0 } as const;

/** The game's width over the real one. */
const K = BODY.W / 1.69;
/** The lower body turning in under the side: its half width at height y (the skirt's too, shinkansenE4Car.ts). */
export const flankZ = (y: number): number => BODY.W * (1 - Math.max(0, (2 - y) / 2.25) ** 3.5) ** (1 / 3.5);

// ---------------------------------------------------------------------------
// the surface, in q = sqrt(d): the front is round

const rooted = (ds: readonly number[], vs: readonly number[], k = 1): ((d: number) => number) => { const f = smooth(ds.map((d, i): Pt => [Math.sqrt(d), vs[i]! * k])); return (d) => f(Math.sqrt(Math.max(0, d))); };
const D: readonly number[] = [0, 0.1, 0.25, 0.5, 0.9, 1.5, 2.3, 3.2, 4.2, 5.2, 6.4, 7.6, 8.8, 10.2, JOIN];
/** The axis: every section is seen whole from it. */
const axis = (d: number): number => 1.08 + 0.08 * d;
/** The wall: its half width, its height over the axis, its corners' power. */
const WALL_Z = rooted(D, [0.02, 0.3, 0.48, 0.86, 1.115, 1.352, 1.541, 1.625, 1.64, 1.652, 1.67, 1.685, 1.688, 1.688, 1.69], K);
const WALL_Y = rooted(D, [0.02, 0.161, 0.266, 0.366, 0.44, 0.572, 0.752, 0.92, 0.94, 0.93, 1.188, 1.65, 2.09, 2.39, 2.485]);
const WALL_P = rooted(D, [2, 2.09, 2.13, 2.05, 1.93, 1.86, 1.95, 2.65, 3.15, 3.15, 3.45, 4.08, 4.8, 5.58, 7]);
/** The canopy: narrower toward the roof, where it runs out. */
const HOOD_Z = rooted(D, [0.02, 0.292, 0.459, 0.784, 0.929, 0.985, 0.985, 1.02, 1.115, 1.17, 1.079, 0.902, 0.711, 0.422, 0.2], K);
const HOOD_Y = rooted(D, [0.02, 0.154, 0.266, 0.389, 0.49, 0.653, 0.793, 0.935, 1.185, 1.495, 2.02, 2.225, 2.29, 2.3, 1.9]);
const HOOD_P = rooted(D, [2, 2, 2, 2, 1.95, 1.93, 2.1, 2.4, 2.8, 2.95, 2.6, 2.25, 2.06, 2, 2]);
/** Under the axis: the depth and the power. */
const LOW_Y = rooted(D, [0.02, 0.309, 0.454, 0.706, 1.153, 1.401, 1.528, 1.56, 1.622, 1.731, 1.861, 1.96, 2.088, 2.2, 2.25]);
const LOW_P = rooted(D, [2, 2.1, 2.24, 2.35, 2.23, 2.2, 2.34, 2.5, 2.56, 2.7, 2.95, 3.05, 3.25, 3.415, 3.5]);
/** The lower edge: level over the plough, up over the leading bogie, then the skirt's. */
const EDGE: readonly Pt[] = [[0, 0.33], [1.7, 0.33], [2.5, 0.25], [BAY[0], 0.2], [3.1, 0.24], [3.63, 0.53], [3.85, 0.62], [5.5, 0.64], [5.88, 0.52], [6.31, 0.23], [6.5, SKIRT.y], [JOIN, SKIRT.y]];
const edgeY = (d: number): number => { for (let i = 0; i + 1 < EDGE.length; i++) { const [a, b] = [EDGE[i]!, EDGE[i + 1]!]; if (d <= b[0]) return a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]); } return SKIRT.y; };

const ramp = (x: number, a: number, b: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const oval = (s: number, c: number, w: number, h: number, p: number): number => ((s / w) ** p + (c / h) ** p) ** (-1 / p);
const N = 8;
/** The body's half section behind the joint [z, y], the kit's own points from the belly up to the crown. */
const KIT: Pt[] = [[BODY.W, BODY.Y], [BODY.W * BODY.lean, BODY.S], ...Array.from({ length: BODY.arc }, (_, i): Pt => {
  const t = ((i + 1) / BODY.arc) * (Math.PI / 2), q = 2 / BODY.power;
  return i + 1 === BODY.arc ? [0, BODY.C] : [BODY.W * BODY.lean * Math.cos(t) ** q, BODY.S + (BODY.C - BODY.S) * Math.sin(t) ** q];
})];
/** The distance from the joint's axis to that section, looking along (s, c). */
function kitRadius(s: number, c: number): number {
  const y0 = axis(JOIN);
  for (let i = 0; i + 1 < KIT.length; i++) {
    const [a, b] = [KIT[i]!, KIT[i + 1]!], ka = a[0] * c - (a[1] - y0) * s, kb = b[0] * c - (b[1] - y0) * s;
    if (ka < -1e-9 || kb > 1e-9) continue;
    const t = ka - kb < 1e-12 ? 0 : ka / (ka - kb), z = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - y0;
    return z * s + y * c;
  }
  return BODY.W;
}
/** The half width of the lower body at the nose's lower edge, 0 where the snout closes above it. */
function footZ(d: number): number {
  const w = (HOOD_Z(d) ** N + WALL_Z(d) ** N) ** (1 / N), u = (axis(d) - edgeY(d)) / LOW_Y(d), p = LOW_P(d);
  return u >= 1 ? 0 : w * (1 - u ** p) ** (1 / p);
}
/** The surface at the angle `a` from the axis' upward direction, or below the last of them the lower edge. */
function around(a: number, d: number): Pt {
  const s = Math.sin(a), c = Math.cos(a), y0 = axis(d);
  let r: number;
  if (c >= 0) r = (oval(s, c, HOOD_Z(d), HOOD_Y(d), HOOD_P(d)) ** N + oval(s, c, WALL_Z(d), WALL_Y(d), WALL_P(d)) ** N) ** (1 / N);
  else r = oval(Math.max(0, s), -c, (HOOD_Z(d) ** N + WALL_Z(d) ** N) ** (1 / N), LOW_Y(d), LOW_P(d));
  const k = ramp(d, 9.7, JOIN);
  if (k > 0 && a <= BELLY + 1e-9) r += (kitRadius(s, c) - r) * k;
  return [Math.min(BODY.C, y0 + r * c), Math.max(0, r * s)];
}

const angle = (p: Pt): number => Math.atan2(p[0], p[1] - axis(JOIN));
const BELLY = angle(KIT[0]!);
const deg = (a: number): number => (a * Math.PI) / 180;
/** The columns down to the belly: the kit's own points at the joint, others between them where the cheeks and the canopy bend. */
const UPPER: readonly number[] = [0, deg(4.5), deg(9), ...KIT.slice(1, -1).reverse().map(angle), ...[49, 55, 61, 67, 73, 80, 87, 94, 102].map(deg), BELLY];
/** Below it in even steps to the lower edge, and in to the centre line. */
const LOWER: readonly number[] = [0.22, 0.42, 0.61, 0.8, 1];
const COLS = UPPER.length + LOWER.length + 1;
const FOOT = COLS - 2;

/** The surface's point in column j at d. */
function pointAt(j: number, d: number): Vec3 {
  if (d === 0) return [0, axis(0), 0];
  if (j < UPPER.length) { const [y, z] = around(UPPER[j]!, d); return [d, y, z]; }
  const zf = footZ(d), ye = zf > 0 ? edgeY(d) : axis(d) - LOW_Y(d);
  if (j > FOOT) return [d, ye, 0];
  if (j === FOOT) return [d, ye, zf];
  const af = Math.atan2(zf, ye - axis(d)), [y, z] = around(BELLY + (af - BELLY) * LOWER[j - UPPER.length]!, d);
  return [d, Math.max(ye, y), z];
}

const ROWS: readonly number[] = [0, 0.02, 0.08, 0.18, 0.32, 0.5, 0.72, 1, 1.3, 1.65, 2, 2.35, 2.65, BAY[0], 3.25, 3.63, 3.85, 4.25, 4.7, 5.1, 5.5, 5.88, 6.31, 6.5, BAY[1], 7.2, 7.7, 8.3, 8.9, 9.7, 10.6, JOIN];

const flat = (t: readonly Vec3[]): number => { const n = cross(sub(t[1]!, t[0]!), sub(t[2]!, t[0]!)); return Math.hypot(n[0], n[1], n[2]); };
/** The skin's own triangles on the +Z half: the painted ones, and the dark closing face at the lower edge, open under the bogie. */
function halfSkin(): { skin: Tri[]; under: Tri[] } {
  const skin: Tri[] = [], under: Tri[] = [];
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLS; j++) {
    const d0 = ROWS[i]!, d1 = ROWS[i + 1]!;
    if (j === FOOT && d0 >= BAY[0] - 1e-6 && d1 <= BAY[1] + 1e-6) continue;
    const a = pointAt(j, d0), b = pointAt(j + 1, d0), c = pointAt(j + 1, d1), e = pointAt(j, d1);
    // each facet pair split along the diagonal nearer the surface, so that neither its rounds nor its hollows show a zigzag
    const dm = (d0 + d1) / 2, off = (p: Vec3, q: Vec3): number => {
      const y = (p[1] + q[1]) / 2 - axis(dm), z = (p[2] + q[2]) / 2, at = around(Math.atan2(z, y), dm);
      return Math.abs(Math.hypot(at[0] - axis(dm), at[1]) - Math.hypot(y, z));
    };
    const two: Tri[] = off(a, c) <= off(b, e) ? [[a, b, c], [a, c, e]] : [[a, b, e], [b, c, e]];
    for (const t of two) if (flat(t) > 2e-7) (j === FOOT ? under : skin).push(t);
  }
  return { skin, under };
}

// ---------------------------------------------------------------------------
// the paint's outlines

const wide = (p: readonly Pt[]): Pt[] => p.map(([z, y]): Pt => [z * K, y]);
/** The line's upper and lower edge along the side [d, y]. */
const LINE_TOP = smooth([[0, 1.14], [0.45, 1.155], [0.7, 1.195], [1.1, 1.24], [1.5, 1.3], [2.2, 1.383], [2.75, 1.43], [3.4, 1.485], [3.9, 1.525], [4.8, 1.61], [5.65, 1.715], [6.4, 1.82], [7.2, 1.925], [7.9, 2.03], [8.78, 2.165], [9.43, 2.25], [10.1, 2.32], [10.8, 2.37], [JOIN, 2.39]]);
const LINE_FOOT = smooth([[0, 1.03], [0.6, 1.055], [1.5, 1.115], [2.6, 1.21], [3.45, 1.308], [3.97, 1.372], [4.85, 1.48], [5.7, 1.58], [6.45, 1.675], [7.2, 1.775], [7.9, 1.865], [8.78, 1.98], [9.43, 2.04], [10.1, 2.065], [10.8, 2.085], [JOIN, 2.09]]);
const RUN: readonly number[] = [0, 0.45, 0.7, 1.1, 1.6, 2.2, 2.75, 3.4, 4.1, 4.8, 5.65, 6.4, 7.2, 8, 8.78, 9.43, 10.1, 10.8, JOIN];
/** The windscreen from ahead [z, y]: a level foot, the ends rising to raised points, the head a little hollow between them. */
const SCREEN: readonly Pt[] = wide([[0, 2.515], [0.35, 2.52], [0.59, 2.53], [0.76, 2.555], [0.88, 2.61], [0.955, 2.7], [0.945, 2.83], [0.86, 2.98], [0.765, 3.06], [0.66, 2.985], [0.55, 2.955], [0.3, 2.945], [0, 2.945]]);
const PILLAR: readonly Pt[] = wide([[0.497, 2.49], [0.56, 2.99]]);
/** A headlamp unit from ahead [z, y]: an almond, round outside, its point turned to the screen. */
const LAMP: readonly Pt[] = wide([[0.93, 2.12], [1.03, 2.147], [1.13, 2.157], [1.27, 2.155], [1.355, 2.125], [1.398, 2.065], [1.392, 2.005], [1.35, 1.92], [1.28, 1.868], [1.19, 1.89], [1.08, 1.95], [0.985, 2.03], [0.94, 2.08]]);
/** The coupler cover's seam from ahead [z, y]. */
const COVER: readonly Pt[] = wide([[0, 1.65], [0.22, 1.63], [0.44, 1.592], [0.64, 1.53], [0.81, 1.445], [0.9, 1.365], [0.95, 1.28], [0.972, 1.17], [0.972, 0.98], [0.95, 0.87], [0.9, 0.8], [0.78, 0.755], [0.5, 0.735], [0, 0.73]]);
/** The two crew doors on each side [d, y], and their windows: a low one and a tall one, the other way round on the other side. */
const CREW: ReadonlyArray<readonly [number, number, number, number]> = [[8.0, 8.56, 1.3, 3.06], [9.26, 9.96, 1.255, 3.105]];
/** The grilles low on the sides, slanted: d0, d1 at the top, y0, y1. */
const GRILLES: ReadonlyArray<readonly [number, number, number, number]> = [[8.05, 8.42, 0.4, 0.71], [9.6, 10.85, 0.3, 0.76]];
const CREW_GLASS: ReadonlyArray<readonly [number, number, number]> = [[0.31, 2.32, 2.82], [0.4, 2.22, 2.92]];

const fieldBox = (d0: number, d1: number, y0: number, y1: number): Part => convex("side", [[d0, y0], [d1, y0], [d1, y1], [d0, y1]]);
/** A rounded rectangle [d, y]. */
export function roundRect(d0: number, d1: number, y0: number, y1: number, r: number, n = 3): Pt[] {
  const out: Pt[] = [];
  for (const [cd, cy, a0] of [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]] as const)
    for (let k = 0; k <= n; k++) { const a = deg(a0 + (90 * k) / n); out.push([cd + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

/** The nose's paint on one side, the first field over the later ones; `order` which window each crew door has. */
function fieldsOf(order: readonly [number, number], green: boolean): Field[] {
  const at = (s: readonly Pt[], d: readonly [number, number]) => star("front", s, [s.reduce((q, p) => q + p[0], 0) / s.length, s.reduce((q, p) => q + p[1], 0) / s.length]).map((p) => ({ ...p, d }));
  const seam = (view: "side" | "front", p: readonly Pt[], w: number, d: readonly [number, number], closed = false) => line(view, p, w, closed).map((q) => ({ ...q, d }));
  const SCREEN_D = [3.2, 6.6] as const, LAMP_D = [2.2, 3.8] as const, TIP_D = [0, 1.6] as const, lower = (f: (d: number) => number): Pt[] => RUN.map((d): Pt => [d, f(d)]);
  const top = lower(LINE_TOP), foot = lower(LINE_FOOT);
  return [
    { mat: "paneFrame", parts: seam("front", PILLAR, 0.05, SCREEN_D) },
    { mat: "paneFrame", parts: seam("front", SCREEN, 0.045, SCREEN_D) },
    { mat: "cabGlass", parts: at(SCREEN, SCREEN_D) },
    { mat: "lampLens", parts: at(LAMP, LAMP_D) },
    { mat: "lampRim", parts: at(grown(LAMP, 0.02), LAMP_D) },
    { mat: "slot", parts: seam("front", COVER, 0.013, TIP_D) },
    { mat: "glass", parts: CREW.flatMap(([a, b], i) => { const [w, y0, y1] = CREW_GLASS[order[i]!]!, m = (a + b) / 2; return [convex("side", roundRect(m - w / 2, m + w / 2, y0, y1, order[i] ? 0.17 : 0.09))]; }) },
    { mat: "paneFrame", parts: CREW.flatMap(([a, b], i) => { const [w, y0, y1] = CREW_GLASS[order[i]!]!, m = (a + b) / 2; return [convex("side", roundRect(m - w / 2 - 0.03, m + w / 2 + 0.03, y0 - 0.03, y1 + 0.03, order[i] ? 0.2 : 0.12))]; }) },
    { mat: "doorFrame", parts: CREW.flatMap(([a, b, y0, y1]) => line("side", roundRect(a, b, y0, y1, 0.09, 2), 0.036, true)) },
    // the green car's mark (the rear end car's upper deck), the slanted grilles low behind the leading bogie
    { mat: "greenMark", parts: green ? [fieldBox(10.88, 11.15, 3.2, 3.49)] : [] },
    { mat: "louvre", parts: GRILLES.flatMap(([a, b, y0, y1]) => [0, 1, 2, 3, 4].map((k) => { const h = (y1 - y0) / 5, u = y1 - k * h, v = u - h * 0.55, o = (y: number): number => ((y1 - y) / (y1 - y0)) * 0.16; return convex("side", [[a + o(u), u], [b + o(u), u], [b + o(v), v], [a + o(v), v]]); })) },
    { mat: "slot", parts: [fieldBox(4.48, 4.74, 0.91, 0.97), fieldBox(5.11, 5.25, 0.85, 0.97), fieldBox(8.2, 8.37, 0.73, 0.83), fieldBox(8.77, 8.9, 2.89, 3.03)] },
    { mat: "seam", parts: [
      ...line("side", [[4.22, 0.8], [5.15, 0.79], [5.22, 0.7], [5.4, 0.7], [5.47, 0.785], [6.45, 0.78]], 0.018), ...line("side", [[6.55, 0.95], [8.84, 0.93], [10.09, 0.92]], 0.022),
      ...line("side", roundRect(10.25, 10.66, 1.28, 1.53, 0.03, 1), 0.012, true),
      ...[6.72, 9.1, 11.2].flatMap((d) => line("side", [[d, SKIRT.y - 0.05], [d, 0.94]], 0.014)),
      ...line("side", [[2.62, 0.2], [2.68, 0.7], [2.6, 1.0]], 0.012),
    ] },
    { mat: "line", parts: top.slice(1).map((b, i) => convex("side", [top[i]!, b, foot[i + 1]!, foot[i]!])) },
    { mat: "blue", parts: beyond(foot, -1) },
    { mat: "seam", parts: seam("front", [[0, 1.13], [0, 1.65]], 0.012, TIP_D) },
  ];
}

// ---------------------------------------------------------------------------
// what stands on the skin and under it

/** One painted half on side s, its faces turned out from the axis. */
function drawSide(m: MeshBuilder, X: At, found: ReadonlyMap<string, readonly Vec3[]>, s: number): void {
  for (const [mat, list] of found) m.scope(mat, () => {
    for (let i = 0; i < list.length; i += 3) {
      const at = (k: number): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; };
      const a = at(0), b = at(1), c = at(2), n = cross(sub(b, a), sub(c, a)), d = (list[i]![0] + list[i + 1]![0] + list[i + 2]![0]) / 3;
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.7), (a[1] + b[1] + c[1]) / 3 - axis(d), (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}

const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);

/** The leading bogie's bay: its ceiling, end walls and the skirt's inner faces. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), rows = ROWS.filter((d) => d >= BAY[0] - 1e-6 && d <= BAY[1] + 1e-6), T = 0.05, top = SKIRT.top;
  m.scope("bogie bay", () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!], [ya, yb] = [edgeY(a), edgeY(b)], [za, zb] = [footZ(a), footZ(b)], [oa, ob] = [za - T, zb - T];
      quad(m, "under", [X(a), top, oa], [X(b), top, ob], [X(b), top, -ob], [X(a), top, -oa], [0, -1, 0]);
      for (const s of [1, -1]) {
        quad(m, "under", [X(a), top, s * oa], [X(b), top, s * ob], [X(b), yb, s * ob], [X(a), ya, s * oa], [0, 0, -s]);
        quad(m, "blue", [X(a), ya, s * oa], [X(b), yb, s * ob], [X(b), yb, s * zb], [X(a), ya, s * za], [0, -1, 0]);
      }
    }
    for (const [d, n] of [[BAY[0], -e], [BAY[1], e]] as const) { const y = edgeY(d), w = footZ(d) - T; quad(m, "under", [X(d), top, w], [X(d), top, -w], [X(d), y, -w], [X(d), y, w], [n, 0, 0]); }
  });
}

/** The plough under the snout: a plate folded to a point, from the centre back to the corners ahead of the bogie. */
function plough(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), corner = 1.23 * K, lo = 0.17, hi = 0.34;
  m.scope("plough", () => {
    for (const s of [1, -1]) {
      const at = (d: number, z: number, y: number): Vec3 => [X(d), y, s * z];
      quad(m, "blue", at(0.56, 0, lo), at(2.9, corner, lo), at(2.9, corner, hi - 0.1), at(0.66, 0, hi), [e, 0.05, s * 1.9]);
      m.facets("under", [at(0.56, 0, lo), at(2.9, corner, lo), at(2.9, 0, lo)], [0, -1, 0]);
    }
    quad(m, "under", [X(2.9), lo, corner], [X(2.9), lo, -corner], [X(2.9), hi - 0.1, -corner], [X(2.9), hi - 0.1, corner], [-e, 0, 0]);
  });
}

/** The lamps in their units, the wiper, the set's number in the screen, the crew doors' rails and strips. */
function details(m: MeshBuilder, X: At, tris: readonly Tri[], set: string): void {
  const e = Math.sign(X(0) - X(1)), on = placer(X, tris);
  const disc = (mat: string, s: number, c: Pt, r: Pt, proud: number, n = 12): void => {
    const at = (i: number): Vec3 => on("front", [c[0] + r[0] * Math.cos((i / n) * 2 * Math.PI), c[1] + r[1] * Math.sin((i / n) * 2 * Math.PI)], s, proud), mid = on("front", c, s, proud), out: Vec3[] = [];
    for (let i = 0; i < n; i++) out.push(mid, at(i), at(i + 1));
    m.facets(mat, out, [e, 1, 0]);
  };
  m.scope("headlights", () => {
    for (const s of [1, -1]) {
      disc("lampBowl", s, [1.275 * K, 2.01], [0.1, 0.1], 0.008);
      disc("lampHead", s, [1.275 * K, 2.01], [0.07, 0.07], 0.018);
      disc("lampBowl", s, [1.095 * K, 2.045], [0.065, 0.065], 0.008, 10);
      disc("lampHead", s, [1.095 * K, 2.045], [0.045, 0.045], 0.018, 10);
    }
  });
  m.scope("wiper", () => {
    // to the left of the centre as the driver sits, on the right seen from ahead
    const at = (z: number, y: number, h: number): Vec3 => on("front", [z * K, y], 1, h);
    m.rod("wiper", at(-0.36, 2.4, -0.01), at(-0.36, 2.4, 0.05), 0.035, 6);
    m.rod("wiper", at(-0.3, 2.4, 0.03), at(-0.43, 2.405, 0.03), 0.02, 4);
    m.rod("wiper", at(-0.36, 2.4, 0.045), at(-0.46, 2.57, 0.05), 0.016, 4);
    m.rod("wiper", at(-0.44, 2.535, 0.04), at(-0.56, 2.8, 0.03), 0.013, 4);
  });
  // white, inside the windscreen's upper corner, read from ahead
  m.scope("set number", () => m.facets("setNumber", strokeText(set, 0, 2.845, 0.075, 0.062, 0.022, false, 0.017).map(([u, v]) => on("front", [e * (0.42 * K - u), v], 1, 0.004)), [e, 1, 0]));
  for (const s of [1, -1]) m.scope(s > 0 ? "right crew doors" : "left crew doors", () => {
    const at = (d: number, y: number, h: number): Vec3 => on("side", [d, y], s, h);
    CREW.forEach(([a, b, , y1], i) => {
      // the rain strip over the door
      const [a1, b1, y] = [a - 0.07, b + 0.07, y1 + 0.055];
      m.rod("doorFrame", at(a1, y, 0.006), at(b1, y, 0.006), 0.013, 4);
      if (i === 0) for (const d of [a - 0.02, b + 0.02]) {
        for (const v of [1.5, 2.42]) m.rod("rail", at(d, v, -0.01), at(d, v, 0.014), 0.012, 4);
        const ys = [1.4, 1.95, 2.52];
        for (let k = 0; k < 2; k++) m.rod("rail", at(d, ys[k]!, 0.014), at(d, ys[k + 1]!, 0.014), 0.014, 6);
      }
    });
  });
}

/** The nose from its tip to the joint, X the place of d behind the tip; `set` the train set's number, `rear` the other end's car. */
export function drawNose(m: MeshBuilder, X: At, set: string, rear: boolean): void {
  const { skin, under } = halfSkin();
  m.scope("nose", () => {
    // the crew doors' windows: the low one ahead on the leading car's left side and on the rear car's right one
    const low = rear ? 1 : -1;
    for (const s of [1, -1]) m.scope(s > 0 ? "right skin" : "left skin", () => drawSide(m, X, painted(skin, fieldsOf(s === low ? [0, 1] : [1, 0], rear), "white"), s));
    m.scope("floor", () => { for (const t of under) for (const s of [1, -1]) m.facets("under", t.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [0, -1, 0]); });
    bay(m, X);
    plough(m, X);
    details(m, X, skin, set);
  });
}
