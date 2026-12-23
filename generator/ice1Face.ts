// The ICE 1 power car's own shell (class 401, ice1Cars.ts): the one smooth curve
// from the roof down to a rounded low tip, the dark one-piece windscreen, the
// triangular cab side window, the nose cover with its lamp units, intake slots and
// coupler hatch, and the red stripe dipping and narrowing towards the front.
// Measured from the photographs in assets/ice-1 (docs/models/recognisable-trains.md,
// "ice-1"). Lengthways everything is `d`, metres behind the nose's tip; heights are
// metres over the rail; on the front `lat` is metres from the centre line, the
// viewer's right positive seen from ahead (lat = -z). Side `s` is +1 at +z.
//
// At every height the nose's plan is one superelliptic curve from the centre line
// (CENTRE) to where the flank reaches the body's full width (FULL), so there is no
// edge anywhere: `noseDepth` is the surface, `flankHalf` the same surface as a half
// width by d. CabNose (cabNose.ts) paints it. No `node:` imports.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, type NoseLayer, type Pt } from "./cabNose.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** Where things stand on the power car, metres behind the tip and over the rail. */
export const ICE1_NOSE = {
  /** Where the painted nose ends and the body takes over; the apron's rear edge ahead of the bogie. */
  join: 4.02, apron: 2.43,
  /** The apron's underside, the body's lower edge (the panels under the sill line) and the sill line. */
  foot: 0.18, sill: 0.735, line: 0.965,
  /** The nose cover's seam, a plane across the nose. */
  cover: 0.47,
  /** The windscreen's surround: half widths and heights of its foot and head. */
  screen: { foot: [1.14, 2.41], head: [1.21, 3.14] } as const,
  /** The cab side window's corners [d, y]: front, rear foot, rear head, the clipped top. */
  side: [[2.06, 2.47], [2.96, 2.49], [2.96, 3.1], [2.83, 3.1]] as readonly Pt[],
  /** A lamp unit on one side: outer edge, inner edge at its foot and head, heights. */
  lamp: { outer: 1.07, foot: 0.545, head: 0.6, y: [1.25, 1.48] } as const,
  /** The coupler hatch in the cover: half width and foot. */
  hatch: { half: 1.09, foot: 0.51 } as const,
  /** Half the gap the DB logo stands in, in the stripe on the front. */
  gap: 0.2,
} as const;

/** The upper half section, [z, y]: upright to the crease over the stripe, leaning in, a round shoulder, a low crown. */
export const ICE1_HALF: readonly Pt[] = [[1.49, 0.735], [1.51, 0.965], [1.51, 1.79], [1.465, 2.6], [1.425, 3.05], [1.39, 3.22], [1.335, 3.37], [1.255, 3.49], [1.15, 3.585], [1.02, 3.66], [0.87, 3.715], [0.7, 3.755], [0.45, 3.787], [0, 3.8]];
/** The apron's, tucked in under the nose. */
const APRON_HALF: readonly Pt[] = [[0.86, 0.18], [1.06, 0.24], [1.2, 0.32], [1.32, 0.43], [1.41, 0.55], [1.465, 0.65]];
const HALF_BY_Y: Pt[] = [...APRON_HALF, ...ICE1_HALF].map(([z, y]): Pt => [y, z]);
/** The body's half width at height y. */
export const ice1Half = (y: number): number => edgeAt(HALF_BY_Y, y);

/** A smooth monotone curve through [x, v] points (Fritsch-Carlson slopes), held past its ends. */
export function smooth(pts: readonly Pt[]): (x: number) => number {
  const n = pts.length;
  const h = pts.slice(1).map((p, i) => p[0] - pts[i]![0]);
  const s = pts.slice(1).map((p, i) => (p[1] - pts[i]![1]) / h[i]!);
  const m = pts.map((_, i) => {
    if (i === 0) return s[0]!;
    if (i === n - 1) return s[n - 2]!;
    const [a, b] = [s[i - 1]!, s[i]!];
    if (a * b <= 0) return 0;
    const [w1, w2] = [2 * h[i]! + h[i - 1]!, h[i]! + 2 * h[i - 1]!];
    return (w1 + w2) / (w1 / a + w2 / b);
  });
  return (x) => {
    if (x <= pts[0]![0]) return pts[0]![1];
    if (x >= pts[n - 1]![0]) return pts[n - 1]![1];
    let i = 0;
    while (x > pts[i + 1]![0]) i++;
    const t = (x - pts[i]![0]) / h[i]!, u = 1 - t;
    return u * u * (1 + 2 * t) * pts[i]![1] + t * u * u * h[i]! * m[i]! + t * t * (3 - 2 * t) * pts[i + 1]![1] - t * t * u * h[i]! * m[i + 1]!;
  };
}

/** The centre line, [y, d]: the side photograph's silhouette (photo-401-584-side-offenburg-2007.jpg). */
export const ICE1_CENTRE: readonly Pt[] = [
  [0.18, 0.8], [0.24, 0.55], [0.3, 0.38], [0.38, 0.23], [0.46, 0.135], [0.55, 0.07], [0.66, 0.022], [0.78, 0], [0.85, 0], [0.9, 0.007], [1.0, 0.027], [1.1, 0.054], [1.22, 0.105], [1.35, 0.195], [1.48, 0.3],
  [1.65, 0.45], [1.85, 0.64], [2.06, 0.855], [2.36, 1.175], [2.6, 1.455], [2.84, 1.77], [3.0, 2.0], [3.14, 2.215], [3.33, 2.54], [3.47, 2.82], [3.55, 3.0], [3.63, 3.22], [3.69, 3.43], [3.74, 3.64], [3.78, 3.86], [3.8, 4.02],
];
/** Where the flank reaches the full width, [y, d]. */
const FULL: readonly Pt[] = [[0.18, 1.7], [0.45, 2.15], [1.0, 2.35], [1.8, 2.5], [2.5, 2.95], [3.1, 3.35], [3.4, 3.6], [3.6, 3.8], [3.72, 3.93], [3.8, 4.02]];
/** The plan's squareness: how flat the front is before it turns into the flank. */
const POWER = 5.5;
const centre = smooth(ICE1_CENTRE);
const full = smooth(FULL);

/** The nose's depth behind the tip plane at (lat, y). */
export function noseDepth(lat: number, y: number): number {
  const c = centre(y), k = Math.min(1, Math.abs(lat) / Math.max(1e-6, ice1Half(y)));
  return c + (full(y) - c) * (1 - Math.sqrt(Math.max(0, 1 - k ** POWER)));
}
/** The same surface as the half width at d behind the tip and height y (the body's own behind the nose). */
export function flankHalf(d: number, y: number): number {
  const c = centre(y), f = full(y);
  if (d >= f) return ice1Half(y);
  if (d <= c) return 0;
  return ice1Half(y) * (1 - (1 - (d - c) / (f - c)) ** 2) ** (1 / POWER);
}

/** The red stripe's lower and upper edge and the light grey line's over it, by d. */
export const stripeFoot = smooth([[0, 0.945], [0.12, 0.955], [0.3, 1.0], [0.48, 1.045], [1.0, 1.1], [1.42, 1.165], [1.85, 1.235], [2.25, 1.29], [2.75, 1.335], [3.3, 1.355]]);
export const stripeHead = smooth([[0, 1.1], [0.12, 1.105], [0.3, 1.14], [0.48, 1.185], [1.0, 1.32], [1.42, 1.445], [1.85, 1.54], [2.25, 1.605], [2.75, 1.65], [3.3, 1.67]]);
export const greyHead = smooth([[2.5, 1.632], [2.9, 1.705], [3.4, 1.77], [3.9, 1.79]]);

/** The grid's rows, finer where the profile turns. */
const ROWS = [0.18, 0.24, 0.32, 0.43, 0.55, 0.65, 0.735, 0.74, 0.85, 0.965, 1.05, 1.14, 1.24, 1.36, 1.49, 1.64, 1.79, 1.95, 2.12, 2.29, 2.45, 2.6, 2.76, 2.91, 3.05, 3.16, 3.26, 3.36, 3.44, 3.51, 3.58, 3.63, 3.68, 3.72, 3.755, 3.785, 3.8];
const JOIN_BACK: Pt[] = [[0.18, 2.1], [0.32, 2.36], [0.55, ICE1_NOSE.apron], [0.735, ICE1_NOSE.apron], [0.74, ICE1_NOSE.join], [3.8, ICE1_NOSE.join]];

/** Inside a polygon (ray casting). */
function within(x: number, y: number, pts: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!, [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const mirror = (pts: readonly Pt[]): Pt[] => pts.map(([a, y]): Pt => [-a, y]);

function layers(): NoseLayer[] {
  const N = ICE1_NOSE;
  /** Paint over a polygon of the front, [lat, y]. */
  const front = (mat: string, name: string, pts: readonly Pt[]): NoseLayer => {
    const ys = pts.map((p) => p[1]), ls = pts.map((p) => p[0]);
    const [y0, y1, l0, l1] = [Math.min(...ys), Math.max(...ys), Math.min(...ls), Math.max(...ls)];
    return { mat, name, where: { face: true, y: [y0, y1] }, inside: (q) => q.lat >= l0 && q.lat <= l1 && q.d < 3 && within(q.lat, q.y, pts) };
  };
  /** Paint over a polygon of both flanks, [d, y]. */
  const flank = (mat: string, name: string, pts: readonly Pt[], one = 0): NoseLayer => {
    const ys = pts.map((p) => p[1]);
    return { mat, name, where: { y: [Math.min(...ys), Math.max(...ys)] }, inside: (q) => Math.abs(q.u) > 1 && (one === 0 || q.lat * one > 0) && within(q.d, q.y, pts) };
  };
  const { foot, head } = N.screen;
  const surround: Pt[] = [[-foot[0], foot[1]], [foot[0], foot[1]], [head[0], head[1]], [-head[0], head[1]]];
  const e = 0.055;
  // one pane each side of the dark centre pillar
  const pane: Pt[] = [[0.075, foot[1] + e], [foot[0] - e * 1.1, foot[1] + e], [head[0] - e * 1.2, head[1] - e], [0.06, head[1] - e]];
  const [a, b, c, d] = N.side as readonly [Pt, Pt, Pt, Pt];
  const slope = (y: number) => a[0] + ((y - a[1]) / (d[1] - a[1])) * (d[0] - a[0]);
  const w = 0.03, mull = 2.42;
  const L = N.lamp, r = 0.022;
  const lampRim: Pt[] = [[L.foot, L.y[0]], [L.outer - 0.02, L.y[0]], [L.outer, L.y[1]], [L.head, L.y[1]]];
  const lampBox: Pt[] = [[L.foot + r * 1.4, L.y[0] + r], [L.outer - 0.02 - r, L.y[0] + r], [L.outer - r, L.y[1] - r], [L.head + r, L.y[1] - r]];
  return [
    { mat: "underframe", name: "apron foot", where: { y: [N.foot, 0.241] }, inside: (q) => q.y < 0.24 },
    { mat: "red", name: "red stripe", where: { y: [0.9, 1.7] }, inside: (q) => q.y >= stripeFoot(q.d) && q.y <= stripeHead(q.d) && Math.abs(q.lat) > N.gap },
    { mat: "pale", name: "grey line", where: { y: [1.6, 1.8] }, inside: (q) => q.d > 2.5 && q.y > stripeHead(q.d) && q.y <= greyHead(q.d) },
    // the scoop sunk into the stripe, on the left side only (the side photograph; the right side has none)
    flank("redDark", "scoop", [[1.38, 1.4], [1.86, 1.36], [1.86, 1.53]], 1),
    front("lampRim", "lamp rim right", lampRim), front("lampRim", "lamp rim left", mirror(lampRim)),
    front("lampBox", "lamp box right", lampBox), front("lampBox", "lamp box left", mirror(lampBox)),
    front("screenRim", "screen surround", surround),
    front("cabGlass", "pane right", pane), front("cabGlass", "pane left", mirror(pane)),
    flank("screenRim", "side surround", [a, b, c, d]),
    flank("cabGlass", "side pane front", [[slope(a[1] + w) + 0.1, a[1] + w], [mull - 0.015, a[1] + w + 0.004], [mull - 0.015, a[1] + ((mull - 0.015 - 0.06 - a[0]) / (d[0] - a[0])) * (d[1] - a[1])]]),
    flank("cabGlass", "side pane rear", [[mull + 0.015, a[1] + w + 0.005], [b[0] - w, b[1] + w], [c[0] - w, c[1] - w], [d[0] + 0.008, d[1] - w], [mull + 0.015, a[1] + ((mull + 0.015 - 0.06 - a[0]) / (d[0] - a[0])) * (d[1] - a[1])]]),
  ];
}

// ---------------------------------------------------------------------------
// drawing on the skin

/** The car's skin to draw on: its tip at model x `tip`. */
export interface Ice1Skin {
  /** A point of the front (lat, y), `proud` off the skin. */
  front: (lat: number, y: number, proud: number) => Vec3;
  /** A point of side s (d, y), on the nose's flank or the body behind it, `proud` off the skin. */
  side: (d: number, y: number, s: number, proud: number) => Vec3;
}

export function ice1Skin(tip: number): Ice1Skin {
  const h = 1e-3;
  const lift = (p: Vec3, n: Vec3, by: number): Vec3 => { const l = Math.hypot(n[0], n[1], n[2]); return [p[0] + (n[0] / l) * by, p[1] + (n[1] / l) * by, p[2] + (n[2] / l) * by]; };
  return {
    front: (lat, y, proud) => {
      const dl = (noseDepth(lat + h, y) - noseDepth(lat - h, y)) / (2 * h), dy = (noseDepth(lat, y + h) - noseDepth(lat, y - h)) / (2 * h);
      return lift([tip - noseDepth(lat, y), y, -lat], [1, dy, -dl], proud);
    },
    side: (d, y, s, proud) => {
      const ld = (flankHalf(d + h, y) - flankHalf(d - h, y)) / (2 * h), ly = (flankHalf(d, y + h) - flankHalf(d, y - h)) / (2 * h);
      return lift([tip - d, y, s * flankHalf(d, y)], [ld, -ly, s], proud);
    },
  };
}

/** A patch through four corners given in skin coordinates, cut n across, on the skin `at`, its edges sunk to `low`. */
export function patch(m: MeshBuilder, mat: string, at: (a: number, y: number) => Vec3, q: readonly [Pt, Pt, Pt, Pt], out: Vec3, n: number, low: (a: number, y: number) => Vec3): void {
  const P = (i: number, j: number, on = at): Vec3 => {
    const [t, v] = [i / n, j];
    const mix = (c: 0 | 1) => (q[0][c] * (1 - t) + q[1][c] * t) * (1 - v) + (q[3][c] * (1 - t) + q[2][c] * t) * v;
    return on(mix(0), mix(1));
  };
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, o: Vec3) => m.facets(mat, [a, b, c, a, c, d], o);
  for (let i = 0; i < n; i++) quad(P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1), out);
  // its edges down to `low`, inside the skin
  const mid = P(n / 2, 0.5, low);
  const wall = (i0: number, j0: number, i1: number, j1: number) => {
    const [a, b] = [P(i0, j0), P(i1, j1)];
    quad(a, b, P(i1, j1, low), P(i0, j0, low), [(a[0] + b[0]) / 2 - mid[0], (a[1] + b[1]) / 2 - mid[1], (a[2] + b[2]) / 2 - mid[2]]);
  };
  for (let i = 0; i < n; i++) { wall(i, 0, i + 1, 0); wall(i, 1, i + 1, 1); }
  wall(0, 0, 0, 1);
  wall(n, 0, n, 1);
}

/** A hairline `w` wide along a polyline of skin coordinates, each piece at most `step` long. */
export function skinLine(m: MeshBuilder, mat: string, at: (a: number, y: number) => Vec3, pts: readonly Pt[], out: Vec3, w = 0.012, step = 0.16, deep = 0): void {
  const fine: Pt[] = [pts[0]!];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 1; k <= n; k++) fine.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  const P = fine.map((q) => at(...q)), last = P.length - 1;
  const closed = Math.hypot(...sub(P[0]!, P[last]!)) < 1e-6;
  // at each point the two edges, square to the line's mean direction along the skin, so the pieces meet
  const rails = P.map((a, i) => {
    const [prev, next] = [i > 0 ? P[i - 1]! : closed ? P[last - 1]! : a, i < last ? P[i + 1]! : closed ? P[1]! : a];
    const [g, h] = [fine[i]!, 1e-3];
    let n = unit(cross(sub(at(g[0] + h, g[1]), a), sub(at(g[0], g[1] + h), a)));
    if (dot(n, out) < 0) n = [-n[0], -n[1], -n[2]];
    const o = unit(cross(sub(next, prev), n));
    const q = (k: number, down: number): Vec3 => [a[0] + (k * o[0] * w) / 2 - n[0] * down, a[1] + (k * o[1] * w) / 2 - n[1] * down, a[2] + (k * o[2] * w) / 2 - n[2] * down];
    return { l: q(-1, 0), r: q(1, 0), dl: q(-1, deep), dr: q(1, deep), o };
  });
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i < last; i++) {
    const [a, b] = [rails[i]!, rails[i + 1]!];
    quad(a.l, b.l, b.r, a.r, out);
    // its edges down into the skin, so nothing shows behind it
    if (deep) {
      quad(a.r, b.r, b.dr, a.dr, a.o);
      quad(a.l, b.l, b.dl, a.dl, [-a.o[0], -a.o[1], -a.o[2]]);
    }
  }
  if (deep && !closed) for (const [e, f] of [[0, 1], [last, last - 1]] as const) quad(rails[e]!.l, rails[e]!.r, rails[e]!.dr, rails[e]!.dl, sub(P[e]!, P[f]!));
}
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A rounded rectangle's outline, closed, n steps a corner. */
export function roundOutline(x0: number, x1: number, y0: number, y1: number, r: number, n = 3): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180], [x1 - r, y0 + r, 270]] as const)
    for (let k = 0; k <= n; k++) { const a = ((a0 + (90 * k) / n) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return [...out, out[0]!];
}

/** The DB logo on a skin: a white field, the red frame and the letters; `run` +1 when the coordinate grows to the reader's right. */
export function dbLogo(m: MeshBuilder, at: (a: number, y: number, proud: number) => Vec3, ca: number, y0: number, w: number, h: number, run: number, out: Vec3): void {
  const r = 0.16 * h, t = 0.075 * h;
  const plate: Pt[] = roundOutline(-w / 2, w / 2, 0, h, r, 2).slice(0, -1);
  const put = (mat: string, tris: Pt[], proud: number) => m.facets(mat, tris.map(([u, v]) => at(ca + run * u, y0 + v, proud)), out);
  const fan = (p: Pt[]): Pt[] => p.slice(1, -1).flatMap((q, i) => [p[0]!, q, p[i + 2]!]);
  put("white", fan(plate), 0.01);
  const inner = roundOutline(-w / 2 + t, w / 2 - t, t, h - t, r * 0.7, 2).slice(0, -1);
  put("red", plate.flatMap((p, i) => { const j = (i + 1) % plate.length; return [p, plate[j]!, inner[j]!, p, inner[j]!, inner[i]!]; }), 0.013);
  const lw = w * 0.32, gap = w * 0.05, lh = h * 0.52;
  put("red", strokeText("DB", -strokeWidth("DB", lw, gap) / 2, h * 0.24, lh, lw, gap, false, h * 0.1), 0.013);
}

/** Draws the nose from the tip at model x `tip` back to the join, with everything standing on it. */
export function drawIce1Nose(m: MeshBuilder, tip: number): void {
  const N = ICE1_NOSE;
  const n = new CabNose(m, {
    e: 1, xTip: tip, dJoin: N.join, joinBack: JOIN_BACK, dSide: 0.5,
    profile: ROWS.map((y): Pt => [y, centre(y)]), half: HALF_BY_Y,
    corner: ROWS.map((y): Pt => [y, 0.8 * ice1Half(y)]), cornerDepth: ROWS.map((y): Pt => [y, full(y) - centre(y)]),
    rows: ROWS, cols: [2, 9, 1, 1], tolerance: 0.012, base: "white", layers: layers(), capTop: "white", capBottom: "underframe",
    reshape: (lat, y) => noseDepth(lat, y),
  });
  m.scope("skin", () => n.draw());
  // the apron's back and the ceiling over the bogie
  m.scope("arch", () => {
    const at = (y: number, s: number): Vec3 => [tip - edgeAt(JOIN_BACK, y), y, s * ice1Half(y)];
    const ys = ROWS.filter((y) => y <= 0.7401);
    for (let i = 0; i + 1 < ys.length; i++) {
      const [a, b] = [ys[i]!, ys[i + 1]!];
      m.facets("underframe", [at(a, -1), at(a, 1), at(b, 1), at(a, -1), at(b, 1), at(b, -1)], [-1, -0.5, 0]);
    }
  });
  const skin = ice1Skin(tip);
  const F = (proud: number) => (lat: number, y: number) => skin.front(lat, y, proud);
  const A: Vec3 = [1, 0.4, 0];
  m.scope("nose cover", () => {
    // the cover's seam, a plane N.cover behind the tip: up one flank, over the slope and down the other
    for (const s of [1, -1]) {
      const top = (() => { let [lo, hi] = [1.2, 2.2]; for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (centre(mid) < N.cover) lo = mid; else hi = mid; } return lo; })();
      const pts: Pt[] = [];
      for (let k = 0; k <= 16; k++) {
        // even steps round the arch
        const y = 0.31 + (top - 0.31) * Math.sin(((k / 16) * Math.PI) / 2);
        pts.push([k === 16 ? 0 : s * flankHalf(N.cover, y), y]);
      }
      skinLine(m, "seam", F(0.004), pts, [1, 0, -s], 0.014, 0.4, 0.025);
    }
    // the coupler hatch: down from each lamp unit's corner and across under the stripe
    const H = N.hatch, r = 0.06;
    skinLine(m, "seam", F(0.004), [[-H.half - 0.02, N.lamp.y[1] + 0.03], [-H.half - 0.02, 1.2], [-H.half, H.foot + r], [-H.half + r, H.foot], [H.half - r, H.foot], [H.half, H.foot + r], [H.half + 0.02, 1.2], [H.half + 0.02, N.lamp.y[1] + 0.03]], A, 0.01, 0.12, 0.025);
    // over the lamps, stepping down round the middle intake
    for (const s of [1, -1]) skinLine(m, "seam", F(0.004), ([[H.half + 0.02, 1.51], [0.36, 1.51], [0.3, 1.235], [0, 1.235]] as Pt[]).map(([a, y]): Pt => [s * a, y]), A, 0.01, 0.16, 0.025);
    for (const s of [1, -1]) {
      const at = F(0.006);
      const ring = Array.from({ length: 8 }, (_, i): Pt => [s * 0.54 + 0.03 * Math.cos((i * Math.PI) / 4), 0.57 + 0.03 * Math.sin((i * Math.PI) / 4)]);
      m.facets("slot", ring.slice(1, -1).flatMap((p, i) => [at(...ring[0]!), at(...p), at(...ring[i + 2]!)]), A);
    }
  });
  m.scope("intake", () => {
    const rows = [[1.268, 1.318], [1.34, 1.39], [1.412, 1.462]] as const;
    const lean = (y: number) => ((y - 1.25) / 0.23) * 0.035;
    for (const [y0, y1] of rows) {
      patch(m, "slot", F(0.006), [[-0.245 - lean(y0), y0], [0.245 + lean(y0), y0], [0.245 + lean(y1), y1], [-0.245 - lean(y1), y1]], A, 4, F(-0.02));
      for (const s of [1, -1]) patch(m, "slot", F(0.006), [[s * (0.325 + lean(y0)), y0], [s * (0.47 + lean(y0)), y0], [s * (0.47 + lean(y1)), y1], [s * (0.325 + lean(y1)), y1]], A, 2, F(-0.02));
    }
  });
  m.scope("lamps", () => {
    const disc = (lat: number, y: number, r: number): Pt[] => Array.from({ length: 12 }, (_, i): Pt => [lat + r * Math.cos((i * Math.PI) / 6), y + 0.86 * r * Math.sin((i * Math.PI) / 6)]);
    // a disc with its edge sunk into the skin
    const lay = (mat: string, ring: Pt[], proud: number) => {
      const [top, low] = [ring.map((p) => F(proud)(...p)), ring.map((p) => F(-0.02)(...p))];
      m.facets(mat, top.slice(1, -1).flatMap((p, i) => [top[0]!, p, top[i + 2]!]), A);
      const mid = F(-0.02)(ring.reduce((t, p) => t + p[0], 0) / ring.length, ring.reduce((t, p) => t + p[1], 0) / ring.length);
      top.forEach((p, i) => { const j = (i + 1) % top.length; m.facets(mat, [p, top[j]!, low[j]!, p, low[j]!, low[i]!], [p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]]); });
    };
    for (const [k, s] of [-1, 1].entries())
      m.scope(`lamp ${k + 1}`, () => {
        m.scope("head", () => { lay("lampRim", disc(s * 0.935, 1.365, 0.098), 0.005); lay("lampYellow", disc(s * 0.935, 1.365, 0.082), 0.009); });
        m.scope("tail", () => { lay("lampRim", disc(s * 0.71, 1.365, 0.09), 0.005); lay("lampDark", disc(s * 0.71, 1.365, 0.076), 0.009); lay("lampRed", disc(s * 0.71, 1.365, 0.028), 0.013); });
      });
    // the third headlight behind its trapezoid pane under the windscreen
    m.scope("top light", () => {
      const q = (g: number): [Pt, Pt, Pt, Pt] => [[-0.075 - g, 2.2 - g], [0.075 + g, 2.2 - g], [0.115 + g, 2.34 + g], [-0.115 - g, 2.34 + g]];
      patch(m, "lampRim", F(0.006), q(0.022), A, 2, F(-0.02));
      patch(m, "lampBox", F(0.009), q(0.004), A, 2, F(-0.02));
      patch(m, "lampYellow", F(0.012), [[-0.045, 2.215], [0.045, 2.215], [0.06, 2.325], [-0.06, 2.325]], A, 2, F(-0.02));
    });
  });
  m.scope("logo", () => dbLogo(m, (a, y, p) => skin.front(a, y, p), 0, 0.945, 0.225, 0.155, 1, A));
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      const P = (lat: number, y: number, o: number) => skin.front(s * lat, y, o);
      m.rod("wiper", P(0.68, 2.355, -0.02), P(0.68, 2.355, 0.07), 0.035, 6);
      m.rod("wiper", P(0.7, 2.36, 0.05), P(0.13, 2.8, 0.05), 0.014, 5);
      m.rod("wiper", P(0.62, 2.35, 0.05), P(0.13, 2.7, 0.05), 0.01, 5);
      m.rod("wiper", P(0.15, 2.95, 0.035), P(0.12, 2.5, 0.035), 0.016, 5);
    }
  });
  for (const s of [1, -1])
    m.scope(s > 0 ? "right flank" : "left flank", () => {
      const S = (d: number, y: number) => skin.side(d, y, s, 0.008);
      // the sill line over the apron and on to the body, the apron's front seam is the cover's
      skinLine(m, "seam", S, [[N.cover, N.line], [N.join, N.line]], [0, 0, s], 0.014, 0.3, 0.02);
      skinLine(m, "seam", S, [[N.apron, N.line], [N.apron, N.sill + 0.004]], [0, 0, s], 0.012, 0.16, 0.02);
    });
}
