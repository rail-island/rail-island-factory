// The nose of the E259 "Narita Express" (assets/jr-e259/SOURCES.md): measured with cameras fitted
// to seven photographs of the end cars. Heights above the rail, d metres behind the tip (the middle
// of the gangway panel), z across.
//
// Two grids make the skin. The lower one stands on a plan curve at every height: the gangway panel,
// nearly flat, and the white corner running back to the join with the coach body; its top edge
// falls from the panel's corner to the cab window's front point and rises again to the coach's
// shoulder. The dome stands on that edge: four lines run back from it - the crown's middle, the
// inner and the outer edge of the white arch, the window's foot - with the windscreen and the black
// crown, the arch, the side window and the shoulder between them.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

/** The coach body's section: half width, belly, shoulder, crown, the side's lean, the hem and the kink over it with their half widths over W, the roof's power (nearly flat between tight corners) and its arc's pieces. */
export const BODY = { W: 1.473, Y: 1.3, S: 3.2, C: 3.655, lean: 0.975, B: 0.945, A: 1.05, wa: 0.965, wl: 0.95, roofPower: 2.7, arc: 8 } as const;
/** The nose's join with the coach body, behind the tip: between the crew door and the passenger door. */
export const JOIN = 3.22;

export type E259Livery = "nex" | "original";
/** The shoulders beside and behind the dome: white in 2009, silver like the panel since 2023. */
export const shoulderOf = (livery: E259Livery): string => (livery === "nex" ? "shoulderSilver" : "white");
type At = (d: number) => number;

/** The body's half width by height, hem to crown. */
export const HALF: Pt[] = [
  [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W],
  ...Array.from({ length: BODY.arc + 1 }, (_, k): Pt => {
    const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
    return k === BODY.arc ? [BODY.C, 0] : [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q];
  }),
];

// ---------------------------------------------------------------------------
// the lower grid: the gangway panel and the corners

/** The panel's half width, its middle's d, how far its edge falls back behind the middle, and the corner's depth, by height. */
const PANEL: Pt[] = [[0.945, 0.665], [1.9, 0.69], [2.8, 0.7], [3.28, 0.725]];
const MIDDLE: Pt[] = [[0.945, 0], [2.3, 0], [2.79, 0.02], [3.0, 0.05], [3.25, 0.118], [3.28, 0.125]];
const FALL: Pt[] = [[0.945, 0.07], [1.6, 0.03], [2.3, 0.015], [2.8, 0.04], [3.1, 0.1], [3.28, 0.15]];
/** Blunter below 1.2 m: the bumper line round the foot of the nose. */
const DEPTH: Pt[] = [[0.945, 1.4], [1.16, 1.45], [1.24, 1.75], [1.5, 1.9], [2.1, 2.3], [2.73, 2.75], [3.05, 2.9]];
const POWER = 1.6;

/** A point of the panel: t of its half width out from the middle. */
const panelPoint = (t: number, y: number): Vec3 => [edgeAt(MIDDLE, y) + edgeAt(FALL, y) * t ** 2.2, y, edgeAt(PANEL, y) * t];
/** A point of the corner and the side behind it: a = 0 at the panel's edge, 1 at the body's full width. */
function cornerPoint(a: number, y: number): Vec3 {
  const p = edgeAt(PANEL, y), hw = edgeAt(HALF, y);
  return [edgeAt(MIDDLE, y) + edgeAt(FALL, y) + edgeAt(DEPTH, y) * (1 - Math.sqrt(Math.max(0, 1 - a ** POWER))), y, p + (hw - p) * a];
}

/** The lines the dome stands on, station by station from its front edge back: [d, y] of the crown's middle, [d, y, z] of the arch's inner edge, its outer edge (the window's head) and the window's foot. */
const CROWN: Pt[] = [[0.118, 3.25], [0.16, 3.335], [0.22, 3.42], [0.36, 3.58], [0.55, 3.725], [0.78, 3.84], [1.06, 3.93], [1.35, 3.99], [1.61, 4.02], [1.93, 4.04], [2.26, 4.03], [2.65, 3.97], [3.0, 3.885], [3.22, 3.83], [3.5, 3.76], [3.87, 3.69], [4.25, 3.62]];
const ARCH_IN: Vec3[] = [[0.275, 3.28, 0.725], [0.3, 3.32, 0.73], [0.35, 3.385, 0.737], [0.47, 3.485, 0.752], [0.64, 3.585, 0.773], [0.85, 3.675, 0.798], [1.1, 3.76, 0.83], [1.35, 3.82, 0.853], [1.61, 3.855, 0.875], [1.93, 3.87, 0.9], [2.26, 3.865, 0.935], [2.65, 3.815, 0.99], [3.0, 3.745, 1.05], [3.22, 3.7, 1.09], [3.5, 3.62, 1.15], [3.87, 3.52, 1.225], [4.25, 3.54, 1.0]];
const ARCH_OUT: Vec3[] = [[0.214, 3.038, 0.806], [0.26, 3.16, 0.816], [0.32, 3.25, 0.826], [0.46, 3.375, 0.845], [0.64, 3.495, 0.862], [0.85, 3.605, 0.885], [1.1, 3.69, 0.91], [1.35, 3.755, 0.93], [1.61, 3.794, 0.95], [1.93, 3.807, 0.985], [2.26, 3.8, 1.025], [2.65, 3.76, 1.06], [3.0, 3.7, 1.1], [3.22, 3.655, 1.13], [3.5, 3.585, 1.18], [3.87, 3.5, 1.25]];
const FOOT: Vec3[] = [[0.214, 3.038, 0.806], [0.26, 3.055, 0.826], [0.32, 3.08, 0.846], [0.46, 3.135, 0.886], [0.64, 3.205, 0.933], [0.85, 3.29, 0.985], [1.1, 3.365, 1.03], [1.35, 3.42, 1.07], [1.61, 3.47, 1.095], [1.93, 3.51, 1.12], [2.26, 3.53, 1.135], [2.65, 3.545, 1.17], [3.0, 3.55, 1.2], [3.22, 3.545, 1.21], [3.5, 3.535, 1.23], [3.87, 3.5, 1.25]];
/** The station standing at the join; the sliding side pane's two posts. */
const AT_JOIN = 13, POST = 8, REAR_POST = 10;
/** The stations the windscreen's glass spans: over the wipers' strip up to the brow. */
const SCREEN: Pt = [1, 5];
/** The shoulder's lower edge, the lower grid's top, by d. */
const CREASE: Pt[] = [[0.214, 3.038], [0.5, 3.05], [1.0, 3.1], [1.5, 3.15], [2.2, 3.19], [2.9, BODY.S], [JOIN, BODY.S]];

/** The corner's columns: the pillar's middle, then one under every station of the window's foot. */
const WINDOW_TIP = 0.145;
const cornerAt = (d: number): number => {
  const y = 3.05, x = (d - edgeAt(MIDDLE, y) - edgeAt(FALL, y)) / edgeAt(DEPTH, y);
  return x >= 0.98 ? 1 : (1 - (1 - x) ** 2) ** (1 / POWER);
};
const CORNERS: number[] = [0, WINDOW_TIP / 2, WINDOW_TIP, ...FOOT.slice(1, AT_JOIN).map((f) => cornerAt(f[0]))];

/** The coupler's pocket cuts the panel's foot: half its width and its top. */
const POCKET: Pt = [0.38, 1.077];
const LEVELS: readonly number[] = [BODY.B, BODY.A, POCKET[1], 1.16, 1.24, BODY.Y, 1.5, 1.8, 2.1, 2.4, 2.73];
const UPPER: readonly number[] = [0.35, 0.7, 1];
/** The panel's columns by shares of its half width; the third stands at the pocket's edge, of constant width so that the cheek is upright. */
const PANEL_SHARES: readonly number[] = [0, 0.33, 0.55, 0.8, 1];
const PANEL_COLUMNS = PANEL_SHARES.length;
const TOP = LEVELS.length + UPPER.length - 1;

type Grid = Vec3[][];
/** A column of the lower grid, hem to its top edge. */
function gridColumn(top: number, at: (y: number) => Vec3): Vec3[] {
  const last = LEVELS[LEVELS.length - 1]!;
  return [...LEVELS.map((y) => at(y)), ...UPPER.map((f) => at(last + (top - last) * f))];
}
/** The lower grid's columns from the middle of the panel to the join. */
const LOWER: Grid = [
  ...PANEL_SHARES.map((t, j) => gridColumn(3.25 + 0.03 * t * t, (y) => panelPoint(j === 2 ? POCKET[0] / edgeAt(PANEL, y) : t, y))),
  ...CORNERS.slice(1).map((a, j) => gridColumn(j === 0 ? 3.159 : edgeAt(CREASE, FOOT[j - 1]![0]), (y) => cornerPoint(a, y))),
  gridColumn(BODY.S, (y): Vec3 => [JOIN, y, edgeAt(HALF, y)]),
];

// ---------------------------------------------------------------------------
// drawing on the grids

interface Tri { mat: string; p: Vec3[]; n: Vec3 }
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const length = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A triangle in [d, y, z], its normal (in the same frame) facing out of the nose; none where it has no area. */
function outward(mat: string, a: Vec3, b: Vec3, c: Vec3, out: Tri[]): void {
  const q = cross(minus(b, a), minus(c, a)), l = length(q);
  if (l < 1e-7) return;
  const mid: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  // away from the axis inside: 1.6 m behind the tip at the front, level with the side, under the dome
  const w: Vec3 = [mid[0] - Math.max(1.6, mid[0]), mid[1] - Math.min(2.4, mid[1]), mid[2]];
  const k = q[0] * w[0] + q[1] * w[1] + q[2] * w[2] < 0 ? -1 / l : 1 / l;
  out.push({ mat, p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k] });
}
/** The grid's cells, each split along its shorter diagonal; `paint` names the cell's colour ("" leaves it open). */
function cells(g: Grid, paint: (i: number, j: number) => string): Tri[] {
  const out: Tri[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const mat = paint(i, j);
    if (mat === "") continue;
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!;
    if (length(minus(a, c)) <= length(minus(b, d))) { outward(mat, a, b, c, out); outward(mat, a, c, d, out); }
    else { outward(mat, a, b, d, out); outward(mat, b, c, d, out); }
  }
  return out;
}
/** Triangles drawn on side s. */
function put(m: MeshBuilder, X: At, e: number, tris: readonly Tri[], s: number): void {
  for (const t of tris) m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.n[0], t.n[1], s * t.n[2]]);
}

/** The part of a convex polygon on the left of a - b. */
function clip(poly: readonly Pt[], a: Pt, b: Pt): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const f = dx * (p[1] - a[1]) - dy * (p[0] - a[0]), g = dx * (q[1] - a[1]) - dy * (q[0] - a[0]);
    if (f >= 0) out.push(p);
    if ((f > 0 && g < 0) || (f < 0 && g > 0)) out.push([p[0] + ((q[0] - p[0]) * f) / (f - g), p[1] + ((q[1] - p[1]) * f) / (f - g)]);
  }
  return out;
}
function areaOf(p: readonly Pt[]): number {
  let sum = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  return sum / 2;
}
const inPocket = (i: number, j: number): boolean => i < 2 && j < 2;
const SKIN: readonly Tri[] = cells(LOWER, (i, j) => (inPocket(i, j) ? "" : "white"));

/**
 * Convex polygons laid `proud` on the lower grid, cut along its folds: measured from ahead as [z, y]
 * (`ahead`; z on side s, the other half's z negative) or from the side as [d, y].
 */
function lay(m: MeshBuilder, X: At, e: number, s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number, ahead: boolean): void {
  for (const half of ahead ? [1, -1] : [1]) for (const t of SKIN) {
    const flat = t.p.map((p): Pt => (ahead ? [half * p[2], p[1]] : [p[0], p[1]]));
    const whole = areaOf(flat);
    if (Math.abs(whole) < 1e-6) continue;
    const u0 = Math.min(flat[0]![0], flat[1]![0], flat[2]![0]), u1 = Math.max(flat[0]![0], flat[1]![0], flat[2]![0]);
    const v0 = Math.min(flat[0]![1], flat[1]![1], flat[2]![1]), v1 = Math.max(flat[0]![1], flat[1]![1], flat[2]![1]);
    const turned: Pt[] = whole > 0 ? flat : [flat[0]!, flat[2]!, flat[1]!];
    for (const poly of polys) {
      if (poly.every((p) => p[0] <= u0) || poly.every((p) => p[0] >= u1) || poly.every((p) => p[1] <= v0) || poly.every((p) => p[1] >= v1)) continue;
      let q: Pt[] = poly.map((p) => p);
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, turned[k]!, turned[(k + 1) % 3]!);
      if (q.length < 3 || Math.abs(areaOf(q)) < 1e-6) continue;
      const up = q.map((p): Vec3 => {
        const k1 = areaOf([flat[0]!, p, flat[2]!]) / whole, k2 = areaOf([flat[0]!, flat[1]!, p]) / whole, k0 = 1 - k1 - k2;
        const a = t.p[0]!, b = t.p[1]!, c = t.p[2]!;
        return [
          X(a[0] * k0 + b[0] * k1 + c[0] * k2 + t.n[0] * proud),
          a[1] * k0 + b[1] * k1 + c[1] * k2 + t.n[1] * proud,
          s * half * (a[2] * k0 + b[2] * k1 + c[2] * k2 + t.n[2] * proud),
        ];
      });
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * half * t.n[2]]);
    }
  }
}
const box = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** Loose triangles as polygons. */
const threes = (t: readonly Pt[]): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
const disc = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);
/** A polygon drawn in toward its middle by a share. */
function shrunk(p: readonly Pt[], k: number): Pt[] {
  let u = 0, v = 0;
  for (const q of p) { u += q[0] / p.length; v += q[1] / p.length; }
  return p.map((q): Pt => [u + (q[0] - u) * k, v + (q[1] - v) * k]);
}

// ---------------------------------------------------------------------------
// the dome

/** A place on the crown: q of the half width out from the middle at station k. */
function crownPoint(k: number, q: number): Vec3 {
  const c = CROWN[k]!, a = ARCH_IN[k]!, w = Math.abs(q);
  return [c[0] + (a[0] - c[0]) * w ** 2.2, c[1] - (c[1] - a[1]) * w ** 2.1, a[2] * q];
}
/** The coach roof's height at half width z. */
function roofHeight(z: number): number {
  let lo: number = BODY.S, hi: number = BODY.C;
  for (let i = 0; i < 40; i++) { const y = (lo + hi) / 2; if (edgeAt(HALF, y) > z) lo = y; else hi = y; }
  return lo;
}

function dome(m: MeshBuilder, X: At, e: number, livery: E259Livery): void {
  const shares: readonly number[] = [0, 0.3, 0.55, 0.76, 0.93, 1];
  const crown: Grid = CROWN.map((_, k) => shares.map((q) => crownPoint(k, q)));
  const n = ARCH_OUT.length, edge = (i: number): Vec3 => LOWER[i]![TOP]!;
  const tip = edge(PANEL_COLUMNS + 1);
  // the white arch, rounded across, tapering to the window's rear point
  const arch: Grid = ARCH_OUT.map((o, k): Vec3[] => {
    if (k === 0) return [edge(PANEL_COLUMNS - 1), edge(PANEL_COLUMNS), tip];
    const i = ARCH_IN[k]!, r = 0.013 * Math.min(1, (n - 1 - k) / 4);
    return [i, [(i[0] + o[0]) / 2 - (k < 5 ? 0.012 : 0), (i[1] + o[1]) / 2 + r, (i[2] + o[2]) / 2 + r], o];
  });
  // the side window from the arch down to its foot, a little bowed
  const pane: Grid = ARCH_OUT.map((o, k): Vec3[] => {
    if (k === 0) return [tip, tip, tip, tip];
    const f = FOOT[k]!, bow = 0.02 * Math.min(1, Math.min(k, n - 1 - k) / 3);
    return [0, 0.12, 0.86, 1].map((t): Vec3 => { const p = mix(o, f, t), b = 4 * t * (1 - t) * bow; return [p[0], p[1] + b * 0.4, p[2] + b]; });
  });
  // the shoulder, round like the coach's roof, from the window's foot to the lower grid's top edge
  const shoulder: Grid = FOOT.slice(0, AT_JOIN + 1).map((f0, k): Vec3[] => {
    const f = k === 0 ? tip : f0, g = edge(PANEL_COLUMNS + 1 + k), w = Math.hypot(g[1] - f[1], g[2] - f[2]) || 1;
    const ny = (g[2] - f[2]) / w, nz = (f[1] - g[1]) / w;
    return [0, 0.3, 0.65, 1].map((t): Vec3 => { const p = mix(f, g, t), b = 4 * t * (1 - t) * 0.17 * w; return [p[0], p[1] + ny * b, p[2] + nz * b]; });
  });
  // behind the join: the shoulder's last strip from the window's foot down to the coach roof's own skin
  const tail: Grid = [AT_JOIN, AT_JOIN + 1, AT_JOIN + 2].map((k): Vec3[] => {
    const f = FOOT[k]!;
    return [f, [f[0], roofHeight(f[2] + 0.05) + 0.004, f[2] + 0.054], [f[0], roofHeight(f[2] + 0.13) + 0.004, f[2] + 0.134]];
  });
  m.scope("dome", () => {
    for (const s of [1, -1]) {
      put(m, X, e, cells(crown, (k, j) => (k >= SCREEN[0] && k < SCREEN[1] && j < 4 ? "screenGlass" : "noseBlack")), s);
      put(m, X, e, cells(arch, () => "white"), s);
      put(m, X, e, cells(pane, (k, j) => (k > 0 && k < REAR_POST && j === 1 ? "cabGlass" : "noseBlack")), s);
      put(m, X, e, cells(shoulder, () => shoulderOf(livery)), s);
      put(m, X, e, cells(tail, () => shoulderOf(livery)), s);
      // the posts before and behind the sliding pane, the rail along the front pane's foot
      const bar = (a: Vec3, b: Vec3, r: number): void => m.rod("noseBlack", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], r, 4);
      for (const k of [POST, REAR_POST]) bar(pane[k]![0]!, pane[k]![3]!, 0.026);
      for (let k = 4; k < POST; k++) bar(pane[k]![2]!, pane[k + 1]![2]!, 0.012);
    }
  });
  m.scope("wipers", () => {
    // on the pane: a share q of its half width out from the middle, station k; +q is the side of the letters
    const on = (q: number, k: number, proud: number): Vec3 => {
      const i = Math.min(CROWN.length - 2, Math.floor(k)), p = mix(crownPoint(i, q), crownPoint(i + 1, q), k - i);
      return [X(p[0] - proud * 0.6), p[1] + proud * 0.8, e * p[2]];
    };
    // one stands up the pane by the arch, two lie across its foot: pivot, arm's end, blade's two ends as [q, k]
    const sweepers: ReadonlyArray<ReadonlyArray<Pt>> = [[[0.88, 0.7], [0.82, 2.6], [0.9, 1.5], [0.68, 4.4]], [[-0.66, 0.7], [-0.1, 1.55], [-0.5, 1.4], [0.4, 1.75]], [[-0.84, 0.8], [-0.42, 2.1], [-0.75, 1.9], [0.06, 2.4]]];
    for (const w of sweepers) {
      const [p, a, b, c] = [w[0]!, w[1]!, w[2]!, w[3]!], joint = on(a[0], a[1], 0.055);
      m.rod("wiper", on(p[0], p[1], 0.03), joint, 0.014, 4);
      m.rod("wiper", on(p[0] + (p[0] > 0 ? -0.06 : 0.06), p[1], 0.03), joint, 0.01, 4);
      m.rod("wiper", on(b[0], b[1], 0.028), on(c[0], c[1], 0.028), 0.014, 4);
    }
  });
}

// ---------------------------------------------------------------------------
// the front's paint and lamps

/** The lamp unit on each corner, [z, y]: slanted, cut to a point below, wide on its outer side. */
const LAMP: readonly Pt[] = [[0.83, 2.738], [0.846, 2.1], [0.9, 2.09], [0.99, 2.165], [1.064, 2.3], [1.052, 2.42], [0.99, 2.66], [0.962, 2.725], [0.93, 2.74]];

/** The original's "N'EX" reading upward, [z, y] with z toward the viewer's left: the letters in convex pieces. */
const NEX_LETTERS: ReadonlyArray<ReadonlyArray<Pt>> = [
  [[0.595, 2.669], [0.414, 2.486], [0.47, 2.429], [0.597, 2.557]], [[0.223, 2.668], [0.225, 2.556], [0.355, 2.428], [0.414, 2.486]],
  [[0.599, 2.305], [0.47, 2.429], [0.416, 2.376], [0.6, 2.191]], [[0.355, 2.428], [0.227, 2.304], [0.228, 2.189], [0.416, 2.376]],
  box(0.517, 0.598, 1.911, 2.189), box(0.375, 0.456, 1.911, 2.189), box(0.228, 0.311, 1.911, 2.189), box(0.228, 0.598, 1.827, 1.911),
  [[0.6, 1.803], [0.518, 1.725], [0.6, 1.725]],
  [[0.598, 1.697], [0.227, 1.696], [0.228, 1.634], [0.367, 1.613], [0.599, 1.613]], [[0.367, 1.613], [0.228, 1.634], [0.462, 1.406], [0.599, 1.385]], [[0.599, 1.385], [0.462, 1.406], [0.228, 1.401], [0.229, 1.322], [0.6, 1.323]],
];
const NEX_DIAMOND: Pt[] = [[0.414, 2.488], [0.353, 2.428], [0.415, 2.37], [0.475, 2.429]];
/** The aeroplane from the X across the panel's middle to its wings and tail. */
const NEX_PLANE: ReadonlyArray<ReadonlyArray<Pt>> = [
  [[0.543, 2.675], [-0.288, 2.74], [-0.289, 2.605]], [[-0.288, 2.74], [-0.597, 3.033], [-0.589, 2.849], [-0.493, 2.752]],
  [[-0.288, 2.74], [-0.493, 2.752], [-0.494, 2.58], [-0.289, 2.605]], [[-0.493, 2.752], [-0.59, 2.758], [-0.589, 2.576], [-0.494, 2.58]], [[-0.289, 2.605], [-0.494, 2.58], [-0.587, 2.487], [-0.593, 2.299]],
];

/** The renewed livery's block letters: bars [across from, to, up from, to] on a unit cell; "e" the figures' heavier E. */
const BLOCKS: Record<string, ReadonlyArray<ReadonlyArray<number>>> = {
  S: [[0, 1, 0.8, 1], [0, 0.28, 0.6, 0.8], [0, 1, 0.4, 0.6], [0.72, 1, 0.2, 0.4], [0, 1, 0, 0.2]],
  E: [[0, 0.24, 0, 1], [0.24, 1, 0.8, 1], [0.24, 1, 0.4, 0.6], [0.24, 1, 0, 0.2]],
  R: [[0, 0.24, 0, 1], [0.24, 1, 0.8, 1], [0.76, 1, 0.5, 0.8], [0.24, 0.86, 0.36, 0.5], [0.62, 0.86, 0, 0.36]],
  I: [[0, 1, 0, 1]],
  e: [[0, 0.24, 0, 1], [0.24, 1, 0.77, 1], [0.24, 1, 0.38, 0.61], [0.24, 1, 0, 0.21]],
  "2": [[0, 1, 0.77, 1], [0.76, 1, 0.61, 0.77], [0, 1, 0.38, 0.61], [0, 0.22, 0.21, 0.38], [0, 1, 0, 0.21]],
  "5": [[0, 1, 0.77, 1], [0, 0.24, 0.61, 0.77], [0, 1, 0.38, 0.61], [0.76, 1, 0.21, 0.38], [0, 1, 0, 0.21]],
  "9": [[0, 1, 0.77, 1], [0, 0.23, 0.61, 0.77], [0.76, 1, 0.61, 0.77], [0, 1, 0.38, 0.61], [0.76, 1, 0.21, 0.38], [0, 1, 0, 0.21]],
};
const barsOf = (ch: string, z0: number, z1: number, y0: number, y1: number): Pt[][] =>
  BLOCKS[ch]!.map((r) => box(z0 + (z1 - z0) * r[0]!, z0 + (z1 - z0) * r[1]!, y0 + (y1 - y0) * r[2]!, y0 + (y1 - y0) * r[3]!));

function frontPaint(m: MeshBuilder, X: At, e: number, livery: E259Livery): void {
  // the viewer's left is the +Z side of a car facing +X
  const front = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, e, mat, polys, proud, true);
  m.scope("panel paint", () => {
    // the seam between the gangway door's two leaves, the joint round the panel
    front("seam", [box(-0.007, 0.007, POCKET[1], 3.24)], 0.006);
    const ys: readonly number[] = [0.95, 1.9, 2.8, 3.1, 3.27];
    for (const k of [1, -1]) front("seam", [0, 1, 2, 3].map((i): Pt[] => {
      const a = edgeAt(PANEL, ys[i]!), b = edgeAt(PANEL, ys[i + 1]!);
      return [[k * (a - 0.012), ys[i]!], [k * (a + 0.002), ys[i]!], [k * (b + 0.002), ys[i + 1]!], [k * (b - 0.012), ys[i + 1]!]];
    }), 0.005);
    if (livery === "original") {
      front("nexPlane", NEX_PLANE, 0.003);
      front("nexInk", NEX_LETTERS, 0.005);
      front("nexRed", [NEX_DIAMOND], 0.008);
    } else {
      const word: ReadonlyArray<readonly [string, number, number]> = [["S", 0.592, 0.504], ["E", 0.482, 0.394], ["R", 0.372, 0.283], ["I", 0.264, 0.242], ["E", 0.22, 0.134], ["S", 0.112, 0.026]];
      for (const w of word) front("seriesInk", barsOf(w[0], w[1], w[2], 2.8, 2.898), 0.004);
      const figures: ReadonlyArray<readonly [string, number, number]> = [["e", 0.591, 0.337], ["2", 0.28, 0.025], ["5", -0.03, -0.286], ["9", -0.345, -0.596]];
      for (const w of figures) front("seriesInk", barsOf(w[0], w[1], w[2], 2.471, 2.746), 0.004);
    }
    // the JR mark and the company's line under it, low on the other leaf
    const ink = livery === "original" ? "jrInk" : "seriesInk";
    front(ink, threes(strokeText("JR", 0, 0, 0.068, 0.062, 0.014, false, 0.017).map(([u, v]): Pt => [-0.462 - u, 1.362 + v])), 0.004);
    front(ink, [box(-0.6, -0.09, 1.322, 1.33)], 0.004);
  });
  for (const k of [1, -1]) m.scope(k > 0 ? "lamp unit right" : "lamp unit left", () => {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, k, mat, polys, proud, true);
    // one clear glass in a dark rim: the upper lamp small, the lower one with its bright reflector
    on("lampRim", [LAMP], 0.004);
    on("lampGlass", [shrunk(LAMP, 0.9)], 0.008);
    on("lampRing", [disc(0.922, 2.615, 0.05, 0.062, 12), disc(0.95, 2.36, 0.082, 0.1, 14)], 0.012);
    on("lampHead", [disc(0.922, 2.615, 0.037, 0.046, 12), disc(0.95, 2.36, 0.062, 0.076, 14)], 0.016);
    on("lampRed", [disc(0.912, 2.19, 0.03, 0.034, 8)], 0.012);
  });
}

// ---------------------------------------------------------------------------
// the crew door, on the nose just ahead of the join

function crewDoor(m: MeshBuilder, X: At, e: number): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "crew door right" : "crew door left", () => {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, mat, polys, proud, false);
    const d0 = 2.42, d1 = 3.02, y0 = 1.145, y1 = 3.03, w = 0.014;
    on("seam", [box(d0 - w, d0, y0, y1), box(d1, d1 + w, y0, y1), box(d0 - w, d1 + w, y1, y1 + w)], 0.0025);
    on("noseBlack", [box(2.525, 2.96, 2.205, 2.825)], 0.005);
    on("cabGlass", [box(2.55, 2.935, 2.23, 2.8)], 0.009);
    // the lock and the grip, a step under the leaf
    on("seam", [box(2.93, 2.99, 1.86, 1.93), box(2.93, 2.99, 1.52, 1.59)], 0.005);
    block(m, "stepGrey", Math.min(X(2.44), X(3.0)), Math.max(X(2.44), X(3.0)), 1.105, 1.14, ...side(s, 1.4, 1.472));
    // handrails on both sides, bent in at the foot
    for (const d of [2.33, 3.12]) {
      const z = (y: number): number => noseHalf(d, y) - 0.002;
      m.rod("rail", [X(d), 2.45, s * z(2.45)], [X(d), 1.42, s * z(1.42)], 0.014, 6);
      m.rod("rail", [X(d), 1.42, s * z(1.42)], [X(d - 0.03), 1.24, s * z(1.24)], 0.014, 6);
    }
  });
}

/** The nose's half width at d and height y on its lower grid (the coach's own behind the join). */
export function noseHalf(d: number, y: number): number {
  const hw = edgeAt(HALF, y), p = edgeAt(PANEL, y), x = Math.max(0, (d - edgeAt(MIDDLE, y) - edgeAt(FALL, y)) / edgeAt(DEPTH, y));
  return d >= JOIN || x >= 1 ? hw : p + (hw - p) * (1 - (1 - x) ** 2) ** (1 / POWER);
}

// ---------------------------------------------------------------------------
// the skirt and the coupler under the nose

/** The skirt's plan: the hem's own corner, raked back toward the rail; `inset` its inner face. */
function skirtPoint(z: number, y: number, inset: number): Vec3 {
  const p = 0.665, a = Math.max(0, Math.min(1, (z - p) / (BODY.W * BODY.wl - p)));
  return [0.06 * Math.min(1, z / p) ** 2 + 1.4 * (1 - Math.sqrt(Math.max(0, 1 - a ** POWER))) + Math.max(0, 0.36 - y) * 0.7 + inset * 0.7, y, Math.max(0, z - inset * Math.sqrt(a))];
}
/** A shell on that plan between two edges of [z, y], 4 cm thick. */
function shell(m: MeshBuilder, X: At, e: number, s: number, mat: string, top: readonly Pt[], low: readonly Pt[], inset = 0): void {
  const O = inset, T = inset + 0.04;
  const quad = (mt: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3): void => {
    const at = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]], n: Vec3 = [-e * out[0], out[1], s * out[2]];
    if (length(cross(minus(b, a), minus(c, a))) > 1e-7) m.facets(mt, [at(a), at(b), at(c)], n);
    if (length(cross(minus(c, a), minus(d, a))) > 1e-7) m.facets(mt, [at(a), at(c), at(d)], n);
  };
  const at = (p: Pt, depth: number): Vec3 => skirtPoint(p[0], p[1], depth);
  for (let i = 0; i + 1 < top.length; i++) {
    const t0 = top[i]!, t1 = top[i + 1]!, l0 = low[i]!, l1 = low[i + 1]!;
    quad(mat, at(t0, O), at(t1, O), at(l1, O), at(l0, O), [-1, 0, 0.9]);
    quad("under", at(t0, T), at(t1, T), at(l1, T), at(l0, T), [1, 0, -0.9]);
    quad(mat, at(t0, O), at(t1, O), at(t1, T), at(t0, T), [0, 1, 0]);
    quad(mat, at(l0, O), at(l1, O), at(l1, T), at(l0, T), [0, -1, 0]);
  }
  const z = top.length - 1;
  quad(mat, at(top[0]!, O), at(low[0]!, O), at(low[0]!, T), at(top[0]!, T), [0.1, 0, -1]);
  quad(mat, at(top[z]!, O), at(low[z]!, O), at(low[z]!, T), at(top[z]!, T), [1, 0, 0.3]);
}
/** The white corner fairings, the dark lip sweeping up under them, the white fins below it, by their upper and lower edges [z, y]. */
const FAIR_TOP: readonly Pt[] = [[0.572, 0.372], [0.648, 0.5], [0.668, 0.866], [0.8, 0.866], [0.95, 0.866], [1.1, 0.866], [1.23, 0.866], [1.345, 0.866]];
const FAIR_LOW: readonly Pt[] = [[0.572, 0.362], [0.648, 0.366], [0.668, 0.368], [0.8, 0.396], [0.95, 0.468], [1.1, 0.565], [1.23, 0.688], [1.345, 0.855]];
const LIP_TOP: readonly Pt[] = [[0, 0.36], [0.3, 0.36], [0.572, 0.358], [0.8, 0.392], [0.95, 0.464], [1.1, 0.561], [1.23, 0.684], [1.31, 0.773]];
const LIP_LOW: readonly Pt[] = [[0, 0.182], [0.3, 0.182], [0.572, 0.176], [0.8, 0.168], [0.95, 0.222], [1.1, 0.298], [1.23, 0.42], [1.31, 0.57]];
const FIN_TOP: readonly Pt[] = [[0.8, 0.166], [0.95, 0.22], [1.1, 0.296], [1.23, 0.418], [1.305, 0.565]];
/** The dark sill closing the slot between the hem and the fairings, inside both. */
const SILL_TOP: readonly Pt[] = [[0.668, 0.941], [0.8, 0.941], [0.95, 0.941], [1.1, 0.941], [1.23, 0.941], [1.345, 0.941]];
const SILL_LOW: readonly Pt[] = [[0.668, 0.8], [0.8, 0.8], [0.95, 0.8], [1.1, 0.8], [1.23, 0.8], [1.345, 0.82]];
const FIN_LOW: readonly Pt[] = [[0.8, 0.16], [0.95, 0.17], [1.065, 0.176], [1.2, 0.335], [1.305, 0.555]];

function skirt(m: MeshBuilder, X: At, e: number): void {
  const x0 = (a: number, b: number): number => Math.min(X(a), X(b)), x1 = (a: number, b: number): number => Math.max(X(a), X(b));
  m.scope("skirt", () => {
    for (const s of [1, -1]) {
      m.scope("fairing", () => shell(m, X, e, s, "white", FAIR_TOP, FAIR_LOW));
      m.scope("lip", () => shell(m, X, e, s, "skirtG", LIP_TOP, LIP_LOW));
      m.scope("fin", () => shell(m, X, e, s, "white", FIN_TOP, FIN_LOW));
      // the frame behind the fairings up to the hem, the resistor's cooler behind them
      m.scope("skirt frame", () => {
        shell(m, X, e, s, "under", SILL_TOP, SILL_LOW, 0.045);
        block(m, "under", x0(0.64, 1.3), x1(0.64, 1.3), 0.4, BODY.B - 0.006, ...side(s, 0.61, 1.02));
        block(m, "under", x0(0.14, 0.64), x1(0.14, 0.64), 0.375, BODY.B - 0.006, ...side(s, 0.56, 0.65));
        block(m, "caseDark", x0(1.3, 1.95), x1(1.3, 1.95), 0.5, BODY.B - 0.006, ...side(s, 0.55, 1.1));
        block(m, "cooler", x0(1.42, 1.86), x1(1.42, 1.86), 0.26, 0.86, ...side(s, 1.02, 1.13));
      });
    }
    m.scope("pocket", () => {
      block(m, "pocket", x0(0.62, 0.8), x1(0.62, 0.8), 0.3, POCKET[1] + 0.03, -0.6, 0.6);
      // the pocket's roof out to the panel's lower edge
      const lip = [0, 1, 2, 3, 4].map((i): Vec3 => panelPoint((i / 4) * (POCKET[0] / edgeAt(PANEL, POCKET[1])), POCKET[1]));
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
        const p = lip[i]!, q = lip[i + 1]!, y = POCKET[1] + 0.004;
        m.facets("pocket", [[X(p[0]), y, s * p[2]], [X(q[0]), y, s * q[2]], [X(0.1), y, s * q[2]], [X(p[0]), y, s * p[2]], [X(0.1), y, s * q[2]], [X(0.1), y, s * p[2]]], [0, -1, 0]);
      }
      block(m, "pocket", x0(0.022, 0.62), x1(0.022, 0.62), POCKET[1] - 0.002, POCKET[1] + 0.03, -0.37, 0.37);
      block(m, "pocket", x0(0.06, 0.62), x1(0.06, 0.62), POCKET[1], POCKET[1] + 0.028, -0.44, 0.44);
      for (const s of [1, -1]) block(m, "pocket", x0(0.03, 0.62), x1(0.03, 0.62), BODY.B - 0.004, POCKET[1], ...side(s, POCKET[0], POCKET[0] + 0.05));
      block(m, "under", x0(0.1, 0.8), x1(0.1, 0.8), 0.25, 0.298, -0.58, 0.58);
    });
  });
  m.scope("coupler", () => {
    const y = 0.88, bar = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, x0(a, b), x1(a, b), y0, y1, z0, z1);
    // the tight-lock head: a square block, its wedge and the guide beside it, the shank back into the pocket
    bar("couplerSteel", -0.04, 0.2, y - 0.16, y + 0.17, -0.2, 0.2);
    bar("couplerSteel", -0.18, -0.04, y - 0.13, y + 0.13, -0.17, -0.02);
    bar("couplerDark", -0.1, -0.04, y - 0.13, y + 0.13, 0.0, 0.17);
    bar("couplerRust", -0.02, 0.16, y + 0.17, y + 0.2, -0.13, 0.13);
    bar("couplerDark", 0.2, 0.64, y - 0.09, y + 0.09, -0.1, 0.1);
    // the electric coupler under it, its lid's pins on top
    const ring = (hw: number, y0: number, y1: number): Array<[number, number]> => [[-hw + 0.03, y0], [hw - 0.03, y0], [hw, y0 + 0.05], [hw, y1], [-hw, y1], [-hw, y0 + 0.05]];
    const front = ring(0.23, 0.46, 0.67), back = ring(0.25, 0.44, 0.69), xf = X(-0.06), xb = X(0.34);
    if (xf < xb) m.sweep("electricBox", "x", front, xf, back, xb); else m.sweep("electricBox", "x", back, xb, front, xf);
    for (const z of [-0.1, -0.02]) m.prism("couplerSteel", ngon(6, 0.018, 0, X(0.02), z), 0.67, 0.735);
    // the hoses beside the head
    for (const z of [-0.29, 0.29]) {
      m.rod("couplerDark", [X(0.64), 0.92, z], [X(0.12), 0.82, z], 0.03, 6);
      m.rod("couplerDark", [X(0.12), 0.82, z], [X(0.05), 0.62, z * 1.03], 0.025, 6);
    }
  });
}

/** The nose from its tip over the join to the dome's end on the coach's roof, X the place of d behind the tip. */
export function drawE259Nose(m: MeshBuilder, X: At, livery: E259Livery): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => {
      const skin = cells(LOWER, (i, j) => (inPocket(i, j) ? "" : i < PANEL_COLUMNS - 1 ? "facePanel" : "white"));
      for (const s of [1, -1]) {
        put(m, X, e, skin, s);
        // the floor under it, out from the pocket's cheek
        for (let i = 2; i + 1 < LOWER.length; i++) {
          const p = LOWER[i]![0]!, q = LOWER[i + 1]![0]!, z = 0.38;
          const a: Vec3 = [X(p[0]), p[1], s * p[2]], b: Vec3 = [X(q[0]), q[1], s * q[2]], c: Vec3 = [X(q[0]), q[1], s * z], d: Vec3 = [X(p[0]), p[1], s * z];
          m.facets("under", i === 2 ? [a, b, c] : [a, b, c, a, c, d], [0, -1, 0]);
        }
      }
      m.facets("under", [[X(0.62), BODY.B, 0.38], [X(JOIN), BODY.B, 0.38], [X(JOIN), BODY.B, -0.38], [X(0.62), BODY.B, 0.38], [X(JOIN), BODY.B, -0.38], [X(0.62), BODY.B, -0.38]], [0, -1, 0]);
    });
    dome(m, X, e, livery);
    frontPaint(m, X, e, livery);
    crewDoor(m, X, e);
    skirt(m, X, e);
  });
}
