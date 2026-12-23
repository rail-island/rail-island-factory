// The CD 680 Pendolino's cab end (emu680.ts): the broad rounded nose, the raked
// windscreen in its black surround, the yellow band that carries the almond lamp
// units and climbs behind the tall triangular cab side window, the coupler cover
// and the curved skirt under it.
//
// Measured by fitting four cameras to 55 points seen on two to four of the
// photographs in assets/cd-680 at once (Pardubice 2010, Bohumin 2017, Ostrava,
// Kralupy; residuals of 5 pixels or less on 2,000 to 3,800 pixel wide pictures),
// the length tied to the published 27.7 m and the width to 2.8 m. Lengthways
// everything is `d`, metres behind the tip; heights are metres over the rail; on the
// front `lat` is metres from the centre line, the viewer's right positive seen from
// ahead (lat = -z). Side `s` is +1 at +z.
//
// The nose is one smooth surface as the ICE 1's (ice1Face.ts): at every height its
// plan is a superelliptic curve from the centre line (CENTRE) to where the flank
// reaches the body's full width (FULL). CabNose (cabNose.ts) paints it. No `node:`
// imports.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, type NoseLayer, type Pt } from "./cabNose.ts";
import { edgeAt } from "./seriesCab.ts";
import { emblem } from "./cd163.ts";
import { roundOutline, skinLine } from "./ice1Face.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** Where things stand on the end car, metres behind the tip and over the rail. */
export const CD680_FACE = {
  /** Where the painted nose ends and the body takes over: the window band's slanted front edge. */
  join: 5.11,
  /** The nose's underside, the body's lower edge over the bogie and the skirt's foot. */
  lip: 0.72, sill: 0.95, foot: 0.28,
  /** The windscreen's black surround: half widths and heights of its foot and head, and of the glass in it. */
  screen: { foot: [0.885, 1.945], head: [0.925, 2.97] } as const,
  glass: { foot: [0.8, 2.15], head: [0.865, 2.915] } as const,
  /** The cab side window's black field, [d, y], over the yellow band: foot, the raked front edge, the head. */
  side: [[1.15, 1.95], [1.17, 2.07], [1.38, 2.27], [1.6, 2.42], [1.98, 2.66], [2.27, 2.82], [2.5, 2.895]] as readonly Pt[],
  /** Its two panes behind each other. */
  panes: [
    [[1.42, 2.1], [2.08, 2.24], [2.23, 2.72], [2.02, 2.62], [1.69, 2.4], [1.42, 2.17]],
    [[2.18, 2.28], [2.4, 2.35], [2.55, 2.8], [2.33, 2.74]],
  ] as ReadonlyArray<readonly Pt[]>,
  /** One lamp unit's outline, [lat, y]: a pointed outer tip, a straighter inner edge. */
  lamp: [[0.495, 1.57], [0.49, 1.68], [0.505, 1.73], [0.545, 1.755], [0.66, 1.768], [0.8, 1.762], [0.91, 1.738], [0.97, 1.705], [0.985, 1.675], [0.97, 1.64], [0.9, 1.582], [0.77, 1.532], [0.62, 1.51], [0.54, 1.516], [0.507, 1.537]] as readonly Pt[],
  /** The coupler cover: half width at its foot and shoulder, the crown of its seam. */
  cover: { half: 0.69, top: 1.425 } as const,
  /** The cab door [d0, d1, y0, y1]. */
  door: [3.0, 3.78, 1.19, 2.86] as const,
  /** The roof fairing's rear tip at the roof's edge. */
  fairing: 6.05,
} as const;

/** The number the front carries (photo-pardubice-hlavni-nadrazi-jednotka-680-004-01.jpg). */
export const CD680_NUMBER = "681 004-8";

/** The upper half section, [z, y]: upright to the waist, leaning in for the tilt, a round shoulder, a low crown. */
export const PENDOLINO_HALF: readonly Pt[] = [[1.4, 0.95], [1.4, 1.9], [1.38, 2.2], [1.34, 2.53], [1.28, 2.93], [1.25, 3.06], [1.205, 3.14], [1.115, 3.21], [0.96, 3.265], [0.72, 3.31], [0.4, 3.345], [0, 3.36]];
/** The lower half: the body's sides below the sill, tucked in. */
export const PENDOLINO_LOWER: readonly Pt[] = [[1.2, 0.36], [1.26, 0.46], [1.35, 0.72]];
const HALF_BY_Y: Pt[] = [...PENDOLINO_LOWER, ...PENDOLINO_HALF].map(([z, y]): Pt => [y, z]);
/** The body's half width at height y. */
export const pendolinoHalf = (y: number): number => edgeAt(HALF_BY_Y, y);

/** A smooth monotone curve through [x, v] points (Fritsch-Carlson slopes), held past its ends. */
function smooth(pts: readonly Pt[]): (x: number) => number {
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

/** The nose's centre line, [y, d]. */
export const CD680_CENTRE: readonly Pt[] = [
  [0.72, 0.13], [0.76, 0.07], [0.84, 0.02], [0.95, 0], [1.1, 0.005], [1.22, 0.03], [1.36, 0.09], [1.5, 0.18], [1.64, 0.29], [1.8, 0.45], [1.96, 0.62], [2.25, 1.02],
  [2.6, 1.5], [2.86, 1.87], [2.97, 2.04], [3.06, 2.2], [3.15, 2.4], [3.22, 2.62], [3.28, 2.9], [3.32, 3.2], [3.345, 3.55], [3.36, 3.9],
];
/** Where the front has turned into the flank, [y, d]. */
const FULL: readonly Pt[] = [[0.72, 0.75], [0.95, 0.85], [1.5, 1.15], [2.0, 1.75], [2.5, 2.3], [2.9, 2.75], [3.1, 3.05], [3.3, 3.5], [3.36, 3.9]];
/** From there the flanks flare out to the body's full width at FLARE behind the tip, by `TAPER` of it a metre. */
const FLARE = 3.95, TAPER = 0.032;
/** The skirt's under the lip: concave in front, its foot flaring forward, its lower corners round. */
const SKIRT_CENTRE: readonly Pt[] = [[0.28, 0.35], [0.36, 0.385], [0.46, 0.45], [0.56, 0.485], [0.66, 0.47], [0.735, 0.45]];
const SKIRT_FULL: readonly Pt[] = [[0.28, 2.16], [0.735, 2.46]];
const SKIRT_HALF: readonly Pt[] = [[0.28, 0.55], [0.295, 0.78], [0.33, 0.95], [0.39, 1.05], [0.48, 1.11], [0.6, 1.145], [0.735, 1.16]];
/** The plan's squareness: how flat the front is before it turns into the flank. */
const POWER = 4.6;

const centre = smooth(CD680_CENTRE);
const full = smooth(FULL);
/** The share of the body's half width the front has where it turns into the flank. */
const share = (y: number): number => 1 - TAPER * (FLARE - full(y));
/** The nose's depth behind the tip plane at (lat, y). */
export function noseDepth680(lat: number, y: number): number {
  const c = centre(y), f = full(y), k = Math.abs(lat) / Math.max(1e-6, pendolinoHalf(y)), h = share(y);
  if (k <= h) return c + (f - c) * (1 - Math.sqrt(1 - (k / h) ** POWER));
  return Math.min(FLARE, f + (k - h) / TAPER);
}
/** The same surface as the half width at d behind the tip and height y (the body's own behind the nose). */
export function flankHalf680(d: number, y: number): number {
  const c = centre(y), f = full(y);
  if (d >= f) return pendolinoHalf(y) * (1 - TAPER * Math.max(0, FLARE - d));
  if (d <= c) return 0;
  return pendolinoHalf(y) * share(y) * (1 - (1 - (d - c) / (f - c)) ** 2) ** (1 / POWER);
}
const skirtCentre = smooth(SKIRT_CENTRE);
/** The skirt's depth: pointed rounder than the nose, its flanks still closing at the bogie. */
function skirtDepth(lat: number, y: number): number {
  const c = skirtCentre(y), k = Math.min(1, Math.abs(lat) / edgeAt(SKIRT_HALF, y));
  return c + (edgeAt(SKIRT_FULL, y) - c) * (1 - Math.sqrt(1 - k ** 2.2));
}
/** The roof's height over (d, z): the nose's top there, the section's crown behind it. */
function topAt(d: number, z: number): number {
  let [lo, hi] = [2.0, 3.36];
  for (let i = 0; i < 40; i++) {
    const y = (lo + hi) / 2;
    if (Math.abs(z) <= pendolinoHalf(y) && noseDepth680(z, y) <= d) lo = y;
    else hi = y;
  }
  return lo;
}

/** The teal foot's upper edge, by d. */
export const tealHead = smooth([[0, 0.955], [0.5, 0.98], [0.95, 1.02], [1.3, 1.05], [1.65, 1.08], [1.95, 1.11], [2.2, 1.13], [2.6, 1.14]]);
/** The yellow band's lower and upper edge, by d: level across the front, climbing along the flank. */
export const yellowFoot = smooth([[0.14, 1.43], [0.2, 1.455], [0.4, 1.49], [0.56, 1.52], [0.8, 1.595], [1.0, 1.665], [1.33, 1.765], [1.8, 1.89], [2.3, 2.015], [2.64, 2.11]]);
export const yellowHead = smooth([[0.44, 1.815], [0.55, 1.83], [0.65, 1.845], [0.93, 1.9], [1.23, 1.985], [1.64, 2.09], [2.08, 2.195], [2.5, 2.285], [2.7, 2.32]]);
/** The yellow stripe standing up behind the side window: its front and rear edge, by y. */
const stripeFront = (y: number): number => edgeAt([[2.28, 2.5], [2.42, 2.575], [3.13, 2.83], [3.36, 2.91]], y);
const stripeRear = (y: number): number => edgeAt([[2.1, 2.62], [2.34, 2.725], [3.13, 2.955], [3.36, 3.02]], y);
/** Behind it the dark roof paint tapers over the cab door to the roof's edge, on a teal stripe. */
export const darkFoot: readonly Pt[] = [[2.65, 2.34], [3.55, 2.53], [4.59, 2.755], [5.7, 3.0], [6.05, 3.12]];
export const wedgeFoot: readonly Pt[] = [[2.55, 2.1], [3.53, 2.35], [4.57, 2.635], [5.72, 2.91], [5.9, 2.95]];

const ROWS = [0.72, 0.77, 0.94, 0.95, 1.15, 1.3, 1.42, 1.54, 1.68, 1.82, 1.98, 2.2, 2.36, 2.53, 2.93, 3.06, 3.14, 3.21, 3.265, 3.315, 3.36];
const JOIN_BACK: Pt[] = [[0.72, 2.46], [0.94, 2.64], [0.95, CD680_FACE.join], [3.36, CD680_FACE.join]];
const SKIRT_ROWS = [0.28, 0.295, 0.33, 0.39, 0.48, 0.56, 0.64, 0.735];
const SKIRT_BACK: Pt[] = [[0.28, 2.16], [0.735, 2.46]];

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

/** A symmetric trapezoid on the front with rounded corners, [lat, y]. */
function trapezoid(foot: readonly [number, number], head: readonly [number, number], r: number, n = 4): Pt[] {
  const c: Pt[] = [[-foot[0], foot[1]], [foot[0], foot[1]], [head[0], head[1]], [-head[0], head[1]]];
  return c.flatMap((p, i) => {
    const [a, b] = [c[(i + 3) % 4]!, c[(i + 1) % 4]!];
    const to = (q: Pt): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * r) / l, p[1] + ((q[1] - p[1]) * r) / l]; };
    const [u, v] = [to(a), to(b)];
    // a quadratic curve round the corner
    return Array.from({ length: n + 1 }, (_, k): Pt => { const t = k / n, w = 1 - t; return [w * w * u[0] + 2 * w * t * p[0] + t * t * v[0], w * w * u[1] + 2 * w * t * p[1] + t * t * v[1]]; });
  });
}
/** A lamp unit's outline drawn in to `k` of its size about its middle. */
const lampAt = (k: number): Pt[] => CD680_FACE.lamp.map(([a, y]): Pt => [0.73 + (a - 0.73) * (1 - (1 - k) * 0.62), 1.64 + (y - 1.64) * k]);

function layers(): NoseLayer[] {
  const N = CD680_FACE;
  const box = (pts: readonly Pt[]) => { const ys = pts.map((p) => p[1]); return [Math.min(...ys), Math.max(...ys)] as const; };
  const front = (mat: string, name: string, pts: readonly Pt[]): NoseLayer => {
    const ls = pts.map((p) => p[0]), [l0, l1] = [Math.min(...ls), Math.max(...ls)];
    return { mat, name, where: { face: true, y: box(pts) }, inside: (q) => q.lat >= l0 && q.lat <= l1 && q.d < 3 && within(q.lat, q.y, pts) };
  };
  const flank = (mat: string, name: string, pts: readonly Pt[]): NoseLayer => ({ mat, name, where: { y: box(pts) }, inside: (q) => Math.abs(q.u) > 1 && within(q.d, q.y, pts) });
  const field: Pt[] = [...N.side, [2.79, 2.92], [2.66, 2.6], [2.5, 2.28], [1.75, 1.95]];
  return [
    { mat: "teal", name: "teal foot", where: { y: [0.72, 1.2] }, inside: (q) => q.y <= tealHead(q.d) },
    { mat: "teal", name: "teal wedge", where: { y: [2.05, 3.36] }, inside: (q) => q.d > stripeRear(q.y) - 0.05 && q.y > edgeAt(wedgeFoot, q.d) },
    { mat: "cap", name: "cab cap", where: { y: [1.8, 3.36] }, inside: (q) => (q.d < stripeRear(q.y) - 0.03 ? q.y > yellowHead(q.d) : q.y > edgeAt(darkFoot, q.d)) },
    flank("field", "side field", field),
    { mat: "yellow", name: "yellow band", where: { y: [1.4, 2.36] }, inside: (q) => q.d < stripeRear(q.y) && q.y >= yellowFoot(q.d) && q.y <= yellowHead(q.d) },
    { mat: "yellow", name: "yellow stripe", where: { y: [2.1, 3.12] }, inside: (q) => q.d >= stripeFront(q.y) && q.d <= stripeRear(q.y) && q.y > yellowFoot(q.d) },
    front("field", "screen surround", trapezoid(N.screen.foot, N.screen.head, 0.13)),
    front("cabGlass", "screen glass", trapezoid(N.glass.foot, N.glass.head, 0.1)),
    front("lampRim", "lamp rim right", N.lamp), front("lampRim", "lamp rim left", mirror(N.lamp)),
  ];
}

/** The skin to draw on: the front by (lat, y), a side by (d, y), `proud` off it; the tip at model x `tip`. */
export interface Skin680 {
  front: (lat: number, y: number, proud: number) => Vec3;
  side: (d: number, y: number, s: number, proud: number) => Vec3;
}
export function skin680(tip: number): Skin680 {
  const h = 1e-3;
  const lift = (p: Vec3, n: Vec3, by: number): Vec3 => { const l = Math.hypot(n[0], n[1], n[2]); return [p[0] + (n[0] / l) * by, p[1] + (n[1] / l) * by, p[2] + (n[2] / l) * by]; };
  return {
    front: (lat, y, proud) => {
      const D = noseDepth680, dl = (D(lat + h, y) - D(lat - h, y)) / (2 * h), dy = (D(lat, y + h) - D(lat, y - h)) / (2 * h);
      // nothing stands ahead of the tip: the published length is over it
      const p = lift([tip - D(lat, y), y, -lat], [1, dy, -dl], proud);
      return [Math.min(tip, p[0]), p[1], p[2]];
    },
    side: (d, y, s, proud) => {
      const F = flankHalf680, ld = (F(d + h, y) - F(d - h, y)) / (2 * h), ly = (F(d, y + h) - F(d, y - h)) / (2 * h);
      return lift([tip - d, y, s * F(d, y)], [ld, -ly, s], proud);
    },
  };
}

const AHEAD: Vec3 = [1, 0.4, 0];
/** The part of a convex polygon with coordinate `axis` between lo and hi. */
function slab(poly: readonly Pt[], axis: 0 | 1, lo: number, hi: number): Pt[] {
  let out = [...poly];
  for (const [at, sign] of [[lo, 1], [hi, -1]] as const) {
    const from = out;
    out = [];
    from.forEach((p, i) => {
      const q = from[(i + 1) % from.length]!, [a, b] = [(p[axis] - at) * sign, (q[axis] - at) * sign];
      if (a >= 0) out.push(p);
      if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
  }
  return out;
}
/** A convex patch laid on the skin, cut into cells `step` wide and at the nose's rows so that it follows the curve. */
function patch(m: MeshBuilder, mat: string, poly: readonly Pt[], at: (a: number, y: number) => Vec3, out: Vec3, step: number): void {
  const [as, ys] = [poly.map((p) => p[0]), poly.map((p) => p[1])], a0 = Math.min(...as), a1 = Math.max(...as), n = Math.ceil((a1 - a0) / step);
  const rows = [Math.min(...ys), ...ROWS.filter((y) => y > Math.min(...ys) + 0.01 && y < Math.max(...ys) - 0.01), Math.max(...ys)];
  for (let i = 0; i < n; i++)
    for (let j = 0; j + 1 < rows.length; j++) {
      const cell = slab(slab(poly, 0, a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n), 1, rows[j]!, rows[j + 1]!).map((p) => at(...p));
      if (cell.length > 2) m.facets(mat, cell.slice(1, -1).flatMap((p, k) => [cell[0]!, p, cell[k + 2]!]), out);
    }
}
/** The sheet closing a nose's open back along its rear edge up to height `top`. */
function back(m: MeshBuilder, tip: number, rows: readonly number[], at: readonly Pt[], half: (y: number) => number, top: number): void {
  const P = (y: number, s: number): Vec3 => [tip - edgeAt(at, y), y, s * half(y)];
  const ys = rows.filter((y) => y <= top + 1e-6);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    m.facets("underframe", [P(a, -1), P(a, 1), P(b, 1), P(a, -1), P(b, 1), P(b, -1)], [-1, -0.5, 0]);
  }
}

/** Draws the cab end from the tip at model x `tip` back to the join, with everything standing on it. */
export function drawCd680Face(m: MeshBuilder, tip: number): void {
  const N = CD680_FACE;
  const cols: [number, number, number, number] = [2, 8, 1, 1];
  // under the sill the nose ends ahead of the bogie, where it has not yet flared out to the body's width
  const half = (y: number) => (y < CD680_FACE.sill ? pendolinoHalf(y) * (1 - TAPER * (FLARE - edgeAt(JOIN_BACK, y))) : pendolinoHalf(y));
  const inner = (y: number) => pendolinoHalf(y) * share(y);
  m.scope("nose", () => {
    new CabNose(m, {
      e: 1, xTip: tip, dJoin: N.join, joinBack: JOIN_BACK, dSide: FLARE,
      profile: ROWS.map((y): Pt => [y, centre(y)]), half: ROWS.map((y): Pt => [y, half(y)]),
      corner: ROWS.map((y): Pt => [y, 0.8 * inner(y)]), planInset: ROWS.map((y): Pt => [y, half(y) - inner(y)]),
      rows: ROWS, cols, tolerance: 0.035, rowCrossings: true, base: "light", layers: layers(), capTop: "cap", capBottom: "underframe",
      reshape: (lat, y) => noseDepth680(lat, y),
    }).draw();
    m.scope("arch", () => back(m, tip, ROWS, JOIN_BACK, half, 0.95));
  });
  const skin = skin680(tip);
  const F = (proud: number) => (lat: number, y: number) => skin.front(lat, y, proud);
  m.scope("side windows", () => {
    for (const s of [1, -1]) for (const p of N.panes) patch(m, "cabGlass", p, (d, y) => skin.side(d, y, s, 0.011), [0, 0.1, s], 0.12);
  });
  // the roof paint runs darker down the cab side behind the yellow stripe
  m.scope("cab side", () => {
    const line = (d: number) => edgeAt(darkFoot, d), foot = 2.725;
    for (const s of [1, -1]) patch(m, "capDark", [[foot, line(foot)], [3.55, line(3.55)], [4.59, line(4.59)], [N.join, line(N.join)], [N.join, 3.113], [stripeRear(3.113), 3.113]], (d, y) => skin.side(d, y, s, 0.005), [0, 0.1, s], 0.5);
  });
  // the coupler's opening, a little to the viewer's right
  m.scope("coupler opening", () => patch(m, "slot", [[0.02, 0.78], [0.0, 0.905], [0.02, 0.925], [0.13, 0.925], [0.15, 0.905], [0.16, 0.78]], F(0.003), [1, 0, 0], 1));
  m.scope("plough", () => {
    const h = (y: number) => edgeAt(SKIRT_HALF, y);
    m.scope("skirt", () => new CabNose(m, {
      e: 1, xTip: tip, dJoin: 2.46, joinBack: SKIRT_BACK, dSide: 0.5,
      profile: SKIRT_ROWS.map((y): Pt => [y, edgeAt(SKIRT_CENTRE, y)]), half: [...SKIRT_HALF],
      corner: SKIRT_ROWS.map((y): Pt => [y, 0.8 * h(y)]),
      rows: SKIRT_ROWS, cols: [2, 6, 1, 1], base: "teal", layers: [{ mat: "tealShade", name: "recess", where: { y: [0.6, 0.735] }, inside: (q) => q.y > 0.655 }], capTop: "tealShade", capBottom: "underframe",
      reshape: (lat, y) => skirtDepth(lat, y),
    }).draw());
    m.scope("arch", () => back(m, tip, SKIRT_ROWS, SKIRT_BACK, h, 0.735));
    // the seam down its middle
    skinLine(m, "tealSeam", (a, y) => [tip - skirtDepth(a, y) + 0.004, y, -a], [[0, 0.3], [0, 0.65]], AHEAD, 0.012, 0.09, 0.02);
  });
  m.scope("seams", () => {
    const { half: w, top } = N.cover;
    // the coupler cover: a flat arch over straight sides
    const side: Pt[] = [[w, 0.75], [w, 0.95], [w - 0.012, 1.15], [w - 0.035, 1.29], [w - 0.075, 1.37], [w - 0.14, 1.405], [0.3, 1.42]];
    skinLine(m, "seam", F(0.004), [...mirror(side), [0, top], ...[...side].reverse()], AHEAD, 0.012, 0.2);
    // the panel with the emblem between the lamps: a flat head, a bulging foot
    const D: Pt[] = [[0, 1.76], [0.36, 1.755], [0.405, 1.735], [0.4, 1.69], [0.36, 1.61], [0.27, 1.55], [0.14, 1.515], [0, 1.505]];
    skinLine(m, "yellowSeam", F(0.004), [...D, ...mirror(D).slice(0, -1).reverse()], AHEAD, 0.01, 0.2);
    // the nose cover: up each flank from the teal, over the lamps and across under the cap
    const S = (s: number) => (d: number, y: number) => skin.side(d, y, s, 0.007);
    for (const s of [1, -1]) {
      skinLine(m, "seam", S(s), [[0.475, 0.985], [0.5, 1.2], [0.545, 1.4], [0.575, 1.535]], [0.5, 0, s], 0.012, 0.2);
      const lat = (d: number, y: number) => flankHalf680(d, y);
      skinLine(m, "yellowSeam", F(0.004), ([[lat(0.575, 1.535), 1.535], [lat(0.585, 1.64), 1.64], [lat(0.56, 1.72), 1.72], [0.8, 1.785], [0.55, 1.797], [0, 1.8]] as Pt[]).map(([a, y]): Pt => [s * a, y]), AHEAD, 0.012, 0.2);
      // the hatch at each corner and its latch box
      const c: Pt[] = [[0.81, 0.85], [0.815, 1.1], [0.83, 1.31], [0.865, 1.35], [1.06, 1.33], [1.09, 1.3], [1.085, 0.9], [1.06, 0.84], [0.84, 0.815], [0.81, 0.85]];
      skinLine(m, "seam", F(0.007), c.map(([a, y]): Pt => [s * a, y]), [1, 0, -s], 0.009, 0.14);
      // the cap's panel lines beside the windscreen
      skinLine(m, "capSeam", F(0.004), [[s * 0.735, 1.835], [s * 0.735, 1.945]], AHEAD, 0.012, 0.2, 0.02);
      // the body's seam from the yellow stripe down to the sill
      skinLine(m, "seam", S(s), [[2.46, 2.27], [2.41, 2.06], [2.27, 1.8], [2.1, 1.42], [1.97, 1.125]], [0, 0, s], 0.012, 0.3);
      skinLine(m, "tealSeam", S(s), [[1.97, 1.125], [1.85, 0.78]], [0, 0, s], 0.012, 0.3);
      // the fairing's edge along the roof
      skinLine(m, "slot", S(s), [[2.93, 3.115], [3.4, 3.11], [N.join, 3.115], [N.fairing - 0.05, 3.128]], [0, 0.3, s], 0.022, 0.8, 0.02);
    }
  });
  m.scope("latches", () => {
    for (const s of [1, -1]) {
      const at = (a: number, y: number, p: number) => skin.front(s * a, y, p);
      const plate = (mat: string, a0: number, a1: number, y0: number, y1: number, p: number) => m.slab(mat, [at(a0, y0, p), at(a1, y0, p), at(a1, y1, p), at(a0, y1, p)], [-0.05, 0, 0]);
      plate("latch", 0.715, 0.775, 0.93, 1.09, 0.012);
      plate("latchLight", 0.722, 0.768, 0.965, 1.05, 0.026);
    }
  });
  m.scope("number", () => {
    const h = 0.105, w = 0.056, gap = 0.014;
    const tris = strokeText(CD680_NUMBER, 0, 0, h, w, gap, false, 0.02), total = strokeWidth(CD680_NUMBER, w, gap);
    // in italics, a little to the viewer's left (photographed)
    m.facets("teal", tris.map(([u, v]) => skin.front(u - total / 2 + 0.12 * (v - h / 2) - 0.02, 1.235 + v, 0.004)), AHEAD);
  });
  m.scope("emblem", () => {
    // the wide slanting emblem of the first livery, white edged
    const h = 0.12, t = emblem(0, 0, h, false), w = Math.max(...t.map((p) => p[0])), k = 0.255 / w;
    const put = (mat: string, by: number, proud: number) => m.facets(mat, t.map(([u, v]) => skin.front((u - w / 2) * k * (1 + by * 0.5) + 0.28 * (v - h / 2) + 0.01, 1.632 + (v - h / 2) * (1 + by), proud)), AHEAD);
    put("white", 0.14, 0.004);
    put("tealPale", 0, 0.008);
  });
  m.scope("lamps", () => {
    for (const [k, s] of [-1, 1].entries())
      m.scope(`lamp ${k + 1}`, () => {
        // the big round headlamp outside, the smaller lamp by the straight inner edge
        const lay = (mat: string, lat: number, y: number, r: number, proud: number) => {
          const ring = Array.from({ length: 14 }, (_, i): Pt => [s * lat + r * Math.cos((i * Math.PI) / 7), y + 0.93 * r * Math.sin((i * Math.PI) / 7)]).map((p) => F(proud)(...p));
          m.facets(mat, ring.slice(1, -1).flatMap((p, i) => [ring[0]!, p, ring[i + 2]!]), AHEAD);
        };
        m.scope("box", () => patch(m, "lampBox", s > 0 ? lampAt(0.8) : mirror(lampAt(0.8)), F(0.003), AHEAD, 0.09));
        m.scope("head", () => { lay("lampRing", 0.785, 1.65, 0.094, 0.006); lay("lampWhite", 0.785, 1.65, 0.08, 0.009); });
        // the clear inner cluster, its red lamp small in the middle
        m.scope("tail", () => { lay("lampRing", 0.605, 1.645, 0.066, 0.006); lay("lampClear", 0.605, 1.645, 0.056, 0.009); lay("lampRed", 0.605, 1.645, 0.026, 0.012); });
      });
  });
  m.scope("wipers", () => {
    // parked upright, both leaning the same way, on double arms (Pardubice)
    for (const z of [-0.22, 0.3]) {
      const P = (lat: number, y: number, o: number) => skin.front(lat + z, y, o);
      m.rod("wiper", P(-0.03, 2.01, -0.02), P(-0.03, 2.01, 0.06), 0.032, 5);
      m.rod("wiper", P(0.04, 2.01, -0.02), P(0.04, 2.01, 0.06), 0.032, 5);
      m.rod("wiper", P(-0.03, 2.01, 0.05), P(0.07, 2.52, 0.055), 0.011, 4);
      m.rod("wiper", P(0.04, 2.01, 0.05), P(0.13, 2.45, 0.055), 0.014, 4);
      m.rod("wiper", P(0.07, 2.52, 0.055), P(0.13, 2.45, 0.05), 0.014, 4);
      m.rod("wiper", P(0.03, 2.24, 0.03), P(0.17, 2.68, 0.03), 0.015, 4);
    }
  });
  m.scope("roof fairing", () => fairing(m, tip));
  for (const s of [1, -1]) m.scope(s > 0 ? "right cab door" : "left cab door", () => cabDoor(m, skin, s));
}

/** The low dome over the cab: the headlight glass at its front, a dark oval vent on each flank, tapering back onto the roof. */
function fairing(m: MeshBuilder, tip: number): void {
  // [d, lift over the roof, half width]
  const st = [[2.6, 0, 0.5], [2.66, 0.035, 0.54], [2.84, 0.135, 0.56], [3.0, 0.15, 0.6], [3.42, 0.135, 0.7], [3.9, 0.12, 0.78], [4.4, 0.12, 0.8], [4.9, 0.09, 0.8], [5.4, 0.05, 0.74], [5.95, 0, 0.6]] as const;
  const ks = [-1, -0.93, -0.82, -0.58, 0, 0.58, 0.82, 0.93, 1];
  const P = (i: number, k: number): Vec3 => {
    const [d, up, w] = st[i]!, z = ks[k]! * w;
    return [tip - d, topAt(d, z) + up * (1 - Math.abs(ks[k]!) ** 5) - (Math.abs(ks[k]!) === 1 || up === 0 ? 0.008 : 0), z];
  };
  for (let i = 0; i + 1 < st.length; i++)
    for (let k = 0; k + 1 < ks.length; k++) {
      const [a, b, c, d] = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)];
      const inner = Math.abs(ks[k]! + ks[k + 1]!) / 2 < 0.8;
      const mat = i === 1 && inner ? "lensGlass" : i >= 4 && i < 6 && Math.abs(ks[k]! + ks[k + 1]!) / 2 > 0.6 && Math.abs(ks[k]! + ks[k + 1]!) / 2 < 0.9 ? "slot" : "cap";
      m.facets(mat, [a, b, c, a, c, d], [0.05, 1, Math.sign(ks[k]! + ks[k + 1]!) * 0.3]);
    }
  m.scope("top lights", () => {
    for (const z of [-0.13, 0, 0.13]) {
      const ring = ngon(10, 0.05, 0, 0, 0).map(([u, v]): Vec3 => {
        const d = 2.755 + v * 1.1, t = (d - 2.66) / 0.18, up = 0.035 + 0.1 * t, w = 0.54 + 0.02 * t;
        return [tip - d, topAt(d, z + u) + up * (1 - Math.abs((z + u) / w) ** 5) + 0.008, z + u];
      });
      m.facets("lampWhite", ring.slice(1, -1).flatMap((p, i) => [ring[0]!, p, ring[i + 2]!]), [0.3, 1, 0]);
    }
  });
  m.rod("white", [tip - 4.95, 3.38, -0.25], [tip - 4.95, 3.62, -0.25], 0.028, 6);
}

/** The narrow cab door behind the yellow stripe: its outline, light, rails, handle and rain strip. */
function cabDoor(m: MeshBuilder, skin: Skin680, s: number): void {
  const [d0, d1, y0, y1] = CD680_FACE.door;
  const S = (proud: number) => (d: number, y: number) => skin.side(d, y, s, proud);
  const out: Vec3 = [0, 0.1, s];
  const paint = (mat: string, pts: readonly Pt[], proud: number) => { const q = pts.map((p) => S(proud)(...p)); m.facets(mat, q.slice(1, -1).flatMap((p, i) => [q[0]!, p, q[i + 2]!]), out); };
  const rect = (a: number, b: number, c: number, d: number): Pt[] => [[a, c], [b, c], [b, d], [a, d]];
  m.scope("outline", () => skinLine(m, "seam", S(0.01), roundOutline(d0, d1, y0, y1, 0.12, 2), out, 0.014, 0.8, 0.02));
  m.scope("light", () => paint("cabGlass", roundOutline(3.2, 3.58, 2.565, 2.81, 0.06, 2).slice(0, -1), 0.012));
  m.scope("rails", () => {
    for (const d of [d0 - 0.05, d1 + 0.05]) {
      const R = (y: number): Vec3 => skin.side(d, y, s, 0.03);
      m.rod("steel", R(1.2), R(1.95), 0.016, 4);
      m.rod("steel", R(1.95), R(2.38), 0.016, 4);
      for (const y of [1.21, 2.37]) m.rod("steel", skin.side(d, y, s, -0.01), R(y), 0.016, 4);
    }
  });
  m.scope("handle", () => {
    paint("latch", rect(3.58, 3.7, 1.6, 1.9), 0.005);
    paint("slot", rect(3.6, 3.68, 1.66, 1.84), 0.008);
    paint("latchLight", rect(3.38, 3.47, 1.68, 1.82), 0.005);
  });
  m.scope("sticker", () => { paint("green", rect(3.93, 4.02, 1.22, 1.42), 0.005); paint("white", rect(3.955, 3.995, 1.25, 1.39), 0.008); });
  m.scope("rain strip", () => {
    const [a, b] = [skin.side(2.95, 2.9, s, 0.012), skin.side(3.9, 2.9, s, 0.012)];
    m.rod("slot", a, b, 0.022, 6);
  });
}
