// The head the ICE 2's two ends share (deIce2Car.ts): the class 402 power car's and the class 808 driving
// trailer's, one smooth curve from a blunt, full tip up to the roof. The two-pane windscreen with its lamp
// below, the triangular cab side window, the lamp units and slats over the split coupler flap, the seams of
// the flap and of the nose cover, the traffic-red stripe that dips and narrows towards the front.
//
// Measured in assets/db-ice2: 180 points picked on six photographs (402 021, 402 016 and four of the class
// 808) and solved together with the six cameras (about 2 px left over). Lengthways everything is `d`, metres
// behind the tip; heights are metres over the rail; on the front `lat` is metres from the centre line, the
// viewer's right positive seen from ahead (lat = -z). Side `s` is +1 at +z.
//
// At every height the plan is a superelliptic front that turns into a flank still widening slowly back to the
// join: `flankHalf` is the half width by d, `noseDepth` the same surface as a depth. CabNose paints it.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, type NoseLayer, type NoseScan, type Pt } from "./cabNose.ts";
import { buildCache } from "./buildCaches.ts";
import { NATIVE } from "./nativeTarget.ts";
import { edgeAt } from "./seriesCab.ts";
import { patch, skinLine, smooth } from "./ice1Face.ts";

/** The end a head belongs to: they differ in the panels under the sill line and in the crew's steps behind it. */
export type Ice2End = "powerCar" | "drivingTrailer";

/** Where things stand on the head, metres behind the tip and over the rail. */
export const ICE2_NOSE = {
  /** Where the painted nose ends and the body takes over; the apron's rear edge ahead of the bogie. */
  join: 4.02, apron: 2.45,
  /** The apron's underside, the body's lower edge and the line over the sill panels (behind the cover; ahead of it by end). */
  foot: 0.2, sill: 0.735, line: 0.93,
  lineAhead: { powerCar: 0.93, drivingTrailer: 0.99 } as Readonly<Record<Ice2End, number>>,
  /** The coupler flap's seam and the nose cover's, planes across the nose. */
  flap: 0.45, cover: 1.25,
  /** The windscreen's black surround: half widths and heights of its foot and head. */
  screen: { foot: [1.03, 2.49], head: [1.075, 3.2] } as const,
  /** The cab side window's corners [d, y]: front, rear foot, rear head, the clipped top. */
  side: [[2.12, 2.54], [3.02, 2.55], [3.02, 3.15], [2.89, 3.15]] as readonly Pt[],
  /** A lamp unit: outer edge, inner edge at its foot and head, heights. */
  lamp: { outer: 0.945, foot: 0.5, head: 0.545, y: [1.605, 1.8] } as const,
} as const;

/** The body's upper half section, [z, y]: upright to the crease over the stripe, leaning in to a full shoulder, a low crown. */
export const ICE2_HALF: readonly Pt[] = [[1.49, 0.735], [1.51, 0.965], [1.51, 1.79], [1.475, 2.6], [1.45, 3.05], [1.428, 3.25], [1.38, 3.39], [1.285, 3.505], [1.16, 3.592], [1.02, 3.66], [0.87, 3.715], [0.7, 3.755], [0.45, 3.787], [0, 3.8]];
const CROWN = 3.8;
/** The apron's, tucked in under the nose. */
const APRON_HALF: readonly Pt[] = [[0.8, 0.2], [1.03, 0.26], [1.19, 0.34], [1.32, 0.45], [1.41, 0.57], [1.465, 0.67]];
const HALF_BY_Y: Pt[] = [...APRON_HALF, ...ICE2_HALF].map(([z, y]): Pt => [y, z]);
/** The body's half width at height y. */
export const ice2Half = (y: number): number => edgeAt(HALF_BY_Y, y);

/** The centre line, [y, d]: the flap full and upright from 0.65 to 1.2 m, one line up over the windscreen, rounding into the roof. */
export const ICE2_CENTRE: readonly Pt[] = [
  [0.2, 0.86], [0.26, 0.6], [0.34, 0.39], [0.45, 0.2], [0.57, 0.09], [0.67, 0.04], [0.8, 0.008], [0.93, 0], [1.05, 0.003], [1.18, 0.024], [1.3, 0.07], [1.42, 0.155], [1.56, 0.3],
  [1.7, 0.465], [1.85, 0.625], [2.06, 0.845], [2.36, 1.17], [2.49, 1.335], [2.6, 1.46], [2.84, 1.755], [3.0, 1.965], [3.2, 2.24], [3.33, 2.46], [3.47, 2.74], [3.56, 2.96], [3.63, 3.19], [3.69, 3.42], [3.74, 3.64], [3.78, 3.86], [CROWN, 4.02],
];
const centre = smooth(ICE2_CENTRE);
/** How far behind the centre line the front has turned into the flank, by height. */
const TURN = smooth([[0.2, 0.9], [0.5, 1.4], [1.0, 1.75], [1.8, 1.75], [2.5, 1.5], [3.2, 1.2], [3.6, 0.7], [CROWN, 0.05]]);
/** The plan's squareness by height: flat across the flap, rounder over the windscreen. */
const POWER = smooth([[0.2, 3.5], [0.6, 5.5], [1.2, 7], [1.8, 6.2], [2.5, 6], [3.2, 4], [CROWN, 3]]);
/** The flank's width over the body's by d, low down; upwards it reaches the body's own sooner (`AMOUNT`). */
const TAPER = smooth([[0, 0.84], [0.45, 0.855], [1.25, 0.888], [2.45, 0.928], [3.2, 0.965], [4.02, 1]]);
const AMOUNT = smooth([[0.2, 1], [1.7, 1], [2.55, 0.5], [3.2, 0.2], [CROWN, 0.1]]);

/** The head's half width at d behind the tip and height y (the body's own behind the join). */
export function flankHalf(d: number, y: number): number {
  if (d >= ICE2_NOSE.join) return ice2Half(y);
  const c = centre(y);
  if (d <= c) return 0;
  const f = Math.min(1, (d - c) / Math.max(0.02, Math.min(TURN(y), ICE2_NOSE.join - c)));
  return ice2Half(y) * (1 - AMOUNT(y) * (1 - TAPER(d))) * (1 - (1 - f) ** 2) ** (1 / POWER(y));
}
/** The same surface as the depth behind the tip plane at (lat, y). */
export function noseDepth(lat: number, y: number): number {
  const z = Math.abs(lat), c = centre(y);
  let lo = c, hi: number = ICE2_NOSE.join;
  if (z < 1e-9) return lo;
  const half = ice2Half(y);
  if (z >= half) return hi;
  // flankHalf(mid, y) with what depends on y alone worked out once, not at each of the 32 halvings
  const amount = AMOUNT(y), turn = Math.max(0.02, Math.min(TURN(y), ICE2_NOSE.join - c)), power = 1 / POWER(y);
  for (let k = 0; k < 32; k++) {
    const mid = (lo + hi) / 2;
    const w = mid >= ICE2_NOSE.join ? half : mid <= c ? 0 : half * (1 - amount * (1 - TAPER(mid))) * (1 - (1 - Math.min(1, (mid - c) / turn)) ** 2) ** power;
    if (w < z) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The red stripe's lower and upper edge and the pale line's over it, by d. */
export const ICE2_STRIPE: readonly [number, number] = [1.355, 1.67];
export const PALE = 1.79;
const stripeFoot = smooth([[0, 1.045], [0.2, 1.058], [0.45, 1.09], [1.25, 1.18], [1.9, 1.27], [2.5, 1.325], [3.3, ICE2_STRIPE[0]]]);
const stripeHead = smooth([[0, 1.178], [0.2, 1.195], [0.45, 1.238], [1.25, 1.425], [1.9, 1.57], [2.5, 1.645], [3.3, ICE2_STRIPE[1]]]);
const paleHead = smooth([[1.9, 1.5], [2.4, 1.625], [2.9, 1.725], [3.4, 1.775], [3.9, PALE]]);

/** The grid's rows, finer where the profile turns. */
const ROWS = [0.2, 0.26, 0.34, 0.45, 0.57, 0.67, 0.735, 0.86, 0.965, 1.08, 1.2, 1.31, 1.43, 1.56, 1.67, 1.79, 1.95, 2.12, 2.29, 2.45, 2.6, 2.76, 2.91, 3.05, 3.16, 3.25, 3.34, 3.42, 3.495, 3.565, 3.625, 3.68, 3.72, 3.755, 3.782, CROWN];
/** The apron's rear edge, [y, d]: upright, curving forward at its foot. */
const APRON_BACK: Pt[] = [[0.2, 2.05], [0.26, 2.25], [0.34, 2.38], [0.45, ICE2_NOSE.apron], [ICE2_NOSE.sill, ICE2_NOSE.apron]];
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
  const N = ICE2_NOSE;
  /** Paint over a polygon of the front, [lat, y]. */
  const front = (mat: string, name: string, pts: readonly Pt[]): NoseLayer => {
    const ys = pts.map((p) => p[1]), ls = pts.map((p) => p[0]);
    const [y0, y1, l0, l1] = [Math.min(...ys), Math.max(...ys), Math.min(...ls), Math.max(...ls)];
    return { mat, name, where: { face: true, y: [y0, y1] }, inside: (q) => q.lat >= l0 && q.lat <= l1 && q.d < 3 && within(q.lat, q.y, pts) };
  };
  const { foot, head } = N.screen;
  const surround: Pt[] = [[-foot[0], foot[1]], [foot[0], foot[1]], [head[0], head[1]], [-head[0], head[1]]];
  const e = 0.045;
  // one pane each side of the dark centre bar
  const pane: Pt[] = [[0.05, foot[1] + e], [foot[0] - e, foot[1] + e], [head[0] - e * 1.1, head[1] - e], [0.05, head[1] - e]];
  const L = N.lamp, r = 0.018;
  const rim: Pt[] = [[L.foot, L.y[0]], [L.outer, L.y[0]], [L.outer + 0.005, L.y[1] - 0.05], [L.outer - 0.03, L.y[1]], [L.head, L.y[1]]];
  const box: Pt[] = [[L.foot + r * 1.6, L.y[0] + r], [L.outer - r, L.y[0] + r], [L.outer - r, L.y[1] - 0.057], [L.outer - 0.04, L.y[1] - r], [L.head + r, L.y[1] - r]];
  return [
    { mat: "red", name: "red stripe", where: { y: [1.03, 1.7] }, inside: (q) => q.y >= stripeFoot(q.d) && q.y <= stripeHead(q.d) },
    { mat: "pale", name: "pale line", where: { y: [1.6, 1.8] }, inside: (q) => q.y > stripeHead(q.d) && q.y <= paleHead(q.d) },
    front("lampRim", "lamp rim right", rim), front("lampRim", "lamp rim left", mirror(rim)),
    front("lampBox", "lamp box right", box), front("lampBox", "lamp box left", mirror(box)),
    front("screenRim", "screen surround", surround),
    front("cabGlass", "pane right", pane), front("cabGlass", "pane left", mirror(pane)),
  ];
}

// ---------------------------------------------------------------------------
// drawing on the skin

/** The car's skin to draw on: its tip at model x `tip`. */
export interface Ice2Skin {
  /** A point of the front (lat, y), `proud` off the skin. */
  front: (lat: number, y: number, proud: number) => Vec3;
  /** A point of side s (d, y), on the head's flank or the body behind it, `proud` off the skin. */
  side: (d: number, y: number, s: number, proud: number) => Vec3;
}

export function ice2Skin(tip: number): Ice2Skin {
  const h = 2e-3;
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

/** The coupler flap's outline on one half, [lat, y]: flat under the lamps, round shoulders, down the flank and round under. */
const FLAP: readonly Pt[] = [[0, 1.558], [0.45, 1.556], [0.74, 1.55], [0.86, 1.527], [0.95, 1.483], [1.03, 1.415], [1.09, 1.33]];
const FLAP_FOOT: readonly Pt[] = [[1.02, 0.56], [0.9, 0.45], [0.72, 0.375], [0.45, 0.335], [0, 0.32]];
/** The nose cover's outline over the lamps, from under the windscreen to where it runs down the flank. */
const COVER: readonly Pt[] = [[0, 2.435], [0.45, 2.41], [0.72, 2.36], [0.93, 2.285], [1.08, 2.185], [1.19, 2.07], [1.265, 1.94], [1.31, 1.83]];

/** The cab side window: a sheet standing just off the flank, its sill level, its front edge up the windscreen's slope, two panes in it. */
function sideWindow(m: MeshBuilder, skin: Ice2Skin, s: number): void {
  const [a, b, c, d] = ICE2_NOSE.side as readonly [Pt, Pt, Pt, Pt], out: Vec3 = [0, 0, s];
  const at = (proud: number) => (x: number, y: number) => skin.side(x, y, s, proud);
  const slope = (d[1] - a[1]) / (d[0] - a[0]), sill = (x: number) => a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  // a sheet from x0 to x1, `g` inside the outline
  const sheet = (mat: string, x0: number, x1: number, g: number, proud: number) => {
    const head = (x: number) => Math.min(c[1] - g, a[1] + (x - a[0]) * slope - g * Math.hypot(1, slope));
    const bend = d[0] + (g * (Math.hypot(1, slope) - 1)) / slope, xs = [x0, ...(x1 > bend + 0.01 && x0 < bend - 0.01 ? [bend] : []), x1];
    for (let i = 0; i + 1 < xs.length; i++) {
      const [p, q] = [xs[i]!, xs[i + 1]!];
      patch(m, mat, at(proud), [[p, sill(p) + g], [q, sill(q) + g], [q, Math.max(sill(q) + g + 0.004, head(q))], [p, Math.max(sill(p) + g + 0.004, head(p))]], out, i === 0 ? 3 : 1, at(-0.03));
    }
  };
  const g = 0.026, mull = 2.45;
  sheet("screenRim", a[0] + 0.004, b[0], 0, 0.018);
  sheet("cabGlass", a[0] + 0.075, mull - 0.012, g, 0.023);
  sheet("cabGlass", mull + 0.012, b[0] - g, g, 0.023);
}

/** The head's and the apron's scans: the two ends differ in neither, only in where their tip stands (cabNose.ts, NoseScan). */
const SCANS = buildCache<string, NoseScan>();
function scanOf(key: string): NoseScan {
  let scan = SCANS.get(key);
  if (!scan) SCANS.set(key, (scan = { memo: new Map(), scanCols: new Map() }));
  return scan;
}

/** Draws the head of `end` from the tip at model x `tip` back to the join, with everything standing on it. */
export function drawIce2Nose(m: MeshBuilder, tip: number, end: Ice2End): void {
  const N = ICE2_NOSE;
  // two bodies meeting at the sill: the head back to the join, under it the apron back to the bogie
  const part = (rows: number[], half: Pt[], joinBack: Pt[] | undefined, paint: NoseLayer[]): CabNose => new CabNose(m, {
    ...(NATIVE ? {} : { shared: scanOf(joinBack ? "apron" : "head") }),
    e: 1, xTip: tip, dJoin: joinBack ? N.apron : N.join, ...(joinBack ? { joinBack } : {}), dSide: 0.5,
    profile: rows.map((y): Pt => [y, centre(y)]), half,
    corner: rows.map((y): Pt => [y, (0.3 + 0.5 * AMOUNT(y)) * edgeAt(half, y)]), cornerDepth: rows.map((y): Pt => [y, (joinBack ? edgeAt(joinBack, y) : N.join) - centre(y)]),
    rows, cols: [2, 10, 1, 1], tolerance: 0.02, rowCrossings: true, base: "white", layers: paint, capTop: "white", capBottom: "underframe",
    // the apron a hair inside the head over it, so their meeting shows no slits
    reshape: (lat, y) => (joinBack ? noseDepth(lat, y) + 0.006 : noseDepth(lat, y)),
  });
  const low = ROWS.filter((y) => y <= N.sill);
  m.scope("skin", () => part(ROWS.filter((y) => y >= N.sill), HALF_BY_Y.filter(([y]) => y >= N.sill), undefined, layers()).draw());
  m.scope("apron", () => part(low, low.map((y): Pt => [y, flankHalf(edgeAt(APRON_BACK, y), y) - 0.006]), APRON_BACK, [{ mat: "underframe", name: "foot", where: { y: [N.foot, 0.261] }, inside: (q) => q.y < 0.26 }]).draw());
  // the apron's back
  m.scope("arch", () => {
    const at = (y: number, s: number): Vec3 => { const d = edgeAt(APRON_BACK, y); return [tip - d, y, s * (flankHalf(d, y) - 0.006)]; };
    for (let i = 0; i + 1 < low.length; i++) {
      const [a, b] = [low[i]!, low[i + 1]!];
      m.facets("underframe", [at(a, -1), at(a, 1), at(b, 1), at(a, -1), at(b, 1), at(b, -1)], [-1, -0.5, 0]);
    }
  });
  const skin = ice2Skin(tip);
  const F = (proud: number) => (lat: number, y: number) => skin.front(lat, y, proud);
  const A: Vec3 = [1, 0.4, 0];
  m.scope("coupler flap", () => {
    // its gap, open and black: over the top and down one shoulder, the flank in the plane N.flap, round under
    for (const s of [1, -1]) {
      const over = FLAP.map(([a, y]): Pt => [s * a, y]), under = FLAP_FOOT.map(([a, y]): Pt => [s * a, y]);
      const down = [1.24, 1.12, 0.98, 0.84, 0.7].map((y): Pt => [s * flankHalf(N.flap, y), y]);
      skinLine(m, "gap", F(0.004), [...over, ...down, ...under], [1, 0, -s], 0.018, 0.3, 0.025);
    }
    // the two halves meeting down the middle, the notch at their head
    skinLine(m, "gap", F(0.006), [[0, 0.325], [0, 1.55]], A, 0.012, 0.12, 0.025);
    patch(m, "slot", F(0.007), [[-0.032, 1.535], [0.032, 1.535], [0.032, 1.562], [-0.032, 1.562]], A, 2, F(-0.02));
    // the hole the coupler's guide horn reaches out of
    patch(m, "slot", F(0.006), [[-0.012, 0.7], [0.15, 0.7], [0.14, 0.81], [-0.012, 0.815]], A, 2, F(-0.02));
    m.rod("horn", skin.front(0.05, 0.75, -0.03), [tip + 0.13, 0.635, -0.19], 0.02, 6);
  });
  m.scope("nose cover", () => {
    // its seam arches under the windscreen and runs down each flank in the plane N.cover
    for (const s of [1, -1]) {
      const foot = [1.75, 1.6, 1.4, 1.2, 1.0, 0.8, 0.62, 0.5, 0.4, 0.33].map((y): Pt => [s * flankHalf(N.cover, y), y]);
      skinLine(m, "seam", F(0.008), [...COVER.map(([a, y]): Pt => [s * Math.min(a, flankHalf(N.cover, y)), y]), ...foot], [1, 0, -s], 0.01, 0.3, 0.03);
    }
  });
  m.scope("slats", () => {
    const lean = (y: number) => (1.72 - y) * 0.32;
    for (const y of [1.602, 1.662, 1.722]) {
      const [y0, y1] = [y - 0.017, y + 0.017], q = 0.275 - lean(y);
      patch(m, "slot", F(0.006), [[-q, y0], [q, y0], [q, y1], [-q, y1]], A, 2, F(-0.02));
      for (const s of [1, -1]) patch(m, "slot", F(0.006), [[s * (0.335 - lean(y)), y0], [s * (0.48 - lean(y)), y0], [s * (0.48 - lean(y)), y1], [s * (0.335 - lean(y)), y1]], A, 2, F(-0.02));
    }
  });
  m.scope("lamps", () => {
    const disc = (lat: number, y: number, r: number): Pt[] => Array.from({ length: 12 }, (_, i): Pt => [lat + r * Math.cos((i * Math.PI) / 6), y + 0.8 * r * Math.sin((i * Math.PI) / 6)]);
    // a disc with its edge sunk into the skin
    const lay = (mat: string, ring: Pt[], proud: number) => {
      const top = ring.map((p) => F(proud)(p[0], p[1])), low = ring.map((p) => F(-0.02)(p[0], p[1]));
      m.facets(mat, top.slice(1, -1).flatMap((p, i) => [top[0]!, p, top[i + 2]!]), A);
      const mid = F(-0.02)(ring.reduce((t, p) => t + p[0], 0) / ring.length, ring.reduce((t, p) => t + p[1], 0) / ring.length);
      top.forEach((p, i) => { const j = (i + 1) % top.length; m.facets(mat, [p, top[j]!, low[j]!, p, low[j]!, low[i]!], [p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]]); });
    };
    for (const [k, s] of [-1, 1].entries())
      m.scope(`lamp ${k + 1}`, () => {
        m.scope("head", () => { lay("lampDark", disc(s * 0.845, 1.7, 0.084), 0.005); lay("lampYellow", disc(s * 0.845, 1.7, 0.072), 0.009); });
        m.scope("tail", () => { lay("lampRim", disc(s * 0.65, 1.7, 0.078), 0.005); lay("lampDark", disc(s * 0.65, 1.7, 0.068), 0.009); lay("lampRed", disc(s * 0.65, 1.7, 0.034), 0.013); });
      });
    // the third headlight behind its trapezoid pane under the windscreen
    m.scope("top light", () => {
      const q = (g: number): [Pt, Pt, Pt, Pt] => [[-0.075 - g, 2.245 - g], [0.075 + g, 2.245 - g], [0.112 + g, 2.4 + g], [-0.112 - g, 2.4 + g]];
      patch(m, "lampRim", F(0.006), q(0.02), A, 2, F(-0.02));
      patch(m, "lampBox", F(0.009), q(0.004), A, 2, F(-0.02));
      lay("lampYellow", disc(0, 2.33, 0.066), 0.013);
    });
  });
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      const P = (lat: number, y: number, o: number) => skin.front(s * lat, y, o);
      m.rod("wiper", P(0.61, 2.455, -0.02), P(0.61, 2.455, 0.075), 0.034, 6);
      m.rod("wiper", P(0.62, 2.46, 0.055), P(0.15, 2.87, 0.055), 0.013, 5);
      m.rod("wiper", P(0.54, 2.455, 0.055), P(0.14, 2.82, 0.055), 0.01, 5);
      m.rod("wiper", P(0.135, 3.0, 0.035), P(0.125, 2.6, 0.035), 0.015, 5);
    }
  });
  for (const s of [1, -1])
    m.scope(s > 0 ? "right flank" : "left flank", () => {
      m.scope("side window", () => sideWindow(m, skin, s));
      // the air scoop in the stripe, on the left side only: a ramp running in to its mouth
      if (s < 0)
        m.scope("scoop", () => {
          const R = (proud: number) => (d: number, y: number) => skin.side(d, y, s, proud);
          patch(m, "redDark", R(0.01), [[1.47, 1.45], [1.84, 1.41], [1.84, 1.552], [1.47, 1.47]], [0, 0, s], 3, R(-0.02));
          patch(m, "slot", R(0.012), [[1.8, 1.415], [1.98, 1.395], [1.98, 1.58], [1.8, 1.545]], [0, 0, s], 1, R(-0.02));
        });
      const S = (d: number, y: number) => skin.side(d, y, s, 0.006), out: Vec3 = [0, 0, s];
      // the line over the sill panels, stepping down at the cover's seam on the driving trailer
      const ahead = N.lineAhead[end];
      skinLine(m, "gap", S, [[N.flap, ahead], [N.cover, ahead]], out, 0.011, 0.3, 0.02);
      skinLine(m, "gap", S, [[N.cover, N.line], [N.join, N.line]], out, 0.011, 0.3, 0.02);
      skinLine(m, "seam", S, [[N.apron, N.line], [N.apron, N.sill + 0.004]], out, 0.012, 0.16, 0.02);
      skinLine(m, "seam", S, [[3.42, N.line], [3.42, N.sill + 0.004]], out, 0.012, 0.16, 0.02);
      // the panels' fasteners
      for (const [d, y] of [[0.68, ahead + 0.035], [0.98, ahead + 0.035], [1.42, N.line - 0.035], [1.75, N.line - 0.035], [2.2, N.line - 0.035]] as const)
        m.facets("gap", [0, 1, 2, 3].flatMap((i) => [skin.side(d, y, s, 0.005), ...[i, i + 1].map((k) => skin.side(d + 0.014 * Math.cos((k * Math.PI) / 2), y + 0.014 * Math.sin((k * Math.PI) / 2), s, 0.005))]), out);
    });
}
