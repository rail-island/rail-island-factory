// The cab end of the NS Mat '64 Plan V (nlPlanV.ts), the "Apekop": a short, broad nose, its lower half a
// tall bulge between rounded corners, with the raised lamp band across it that ends just past the outer
// lamps, the hood rolling back to three flat panes set in facets, a rounded quarter window behind a post
// on each corner, the coupler's bay cut through the yellow and the dark apron, and the dome of the roof.
//
// Measured with cameras solved together for eight photographs (assets/ns-plan-v/SOURCES.md) over ninety
// points of the face and the sides, the length fixed by the 26.05 m car: mean error 2 px. Lateral positions
// (viewer's right positive) and heights over the rail in m, d behind the tip (the lamp band's front).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import { NOSE_HOLE, type CabNose } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { block } from "./vehicleParts.ts";

/** Where the face meets the body, behind the tip: just ahead of the cab's door. */
export const JOIN = 2.2;
/** The body's half width, its shoulder and crown, and the crown over the face's join, still rising. */
export const HALF_W = 1.45;
export const SHOULDER = 3.44;
export const CROWN = 4.04;
const CROWN_AT_JOIN = 3.87;
/** The yellow's foot and the grey plinth's under it. */
export const FOOT = 1.0;
export const PLINTH = 0.92;

/** The centre line, [y, d]: upright past the band, the long roll of the hood, the panes leaning back 35 degrees, the dome. */
const PROFILE: Pt[] = [
  [PLINTH, 0.1], [1.3, 0.085], [1.85, 0.085], [2.04, 0.1], [2.2, 0.14], [2.35, 0.2], [2.5, 0.3], [2.62, 0.42], [2.72, 0.57], [2.8, 0.75], [2.85, 0.93], [2.885, 1.13],
  [2.915, 1.163], [3.44, 1.523], [3.585, 1.65], [3.68, 1.78], [3.77, 1.95], [3.83, 2.08], [CROWN_AT_JOIN, JOIN],
];
/** The plan's flat half ends at HALF_W less this. */
const CORNER: Pt[] = [[PLINTH, 0.75], [2.2, 0.75], [2.6, 0.85], [2.885, 0.97], [3.44, 0.95], [3.6, 0.9], [CROWN_AT_JOIN, 0.3]];
/** How far the front's edges lie behind its middle. */
const BULGE: Pt[] = [[2.2, 0.07], [2.8, 0.02], [2.9, 0]];
const lerp = (pts: readonly Pt[], y: number): number => {
  if (y <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    if (y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return pts[pts.length - 1]![1];
};
/** The corners' depth: round to the full width at the join, a little less on the cab. */
const DEPTH: Pt[] = PROFILE.map(([y, d]): Pt => [y, Math.max(0.02, Math.min(y > 2.88 ? 1.16 : 2.05, JOIN - d - lerp(BULGE, y)))]);

/** The panes' rubber outlines, [lat, y]: the centre one, a side one, both with their feet on one line. */
const CENTRE: Pt[] = [[-0.446, 2.912], [0.446, 2.912], [0.459, 3.44], [-0.459, 3.44]];
const SIDE: Pt[] = [[0.504, 2.898], [1.03, 2.896], [1.05, 3.322], [0.528, 3.425]];
/** The side pane's facet, from the post to the outer edge: flat in plan. */
const FACET: readonly [number, number] = [0.48, 1.085];
/**
 * The quarter window behind the corner post, a D lying on its flat side: [d behind the tip, head] of its
 * rubber from the upright front edge over the round back, down to the sill; the glass 35 mm inside it.
 */
const QUARTER_SILL = 2.897;
const QUARTER: Pt[] = [[1.478, 2.955], [1.5, 3.008], [1.55, 3.08], [1.62, 3.175], [1.69, 3.245], [1.75, 3.283], [1.81, 3.292], [1.865, 3.268], [1.915, 3.205], [1.95, 3.1], [1.963, 3.05], [1.972, 2.985]];
const QUARTER_GLASS: Pt[] = [[1.52, 2.972], [1.538, 3.012], [1.58, 3.07], [1.645, 3.155], [1.705, 3.213], [1.755, 3.247], [1.808, 3.257], [1.845, 3.24], [1.885, 3.185], [1.917, 3.09], [1.928, 3.05], [1.936, 2.995]];

/** The lamp band: half its length, its foot and head, its ends' radius (half its height). */
export const BAND = { lat: 1.045, y: [1.412, 1.802] as const, r: 0.195 };
const BAND_Y = (BAND.y[0] + BAND.y[1]) / 2;
/** The lamps on it: the head lamp and the tail lamp outside it, on the round end's centre. */
export const LAMPS = { head: 0.614, tail: 0.853, r: 0.094 };
/** The bay round the coupler: half width, foot and head. */
export const BAY = { hw: 0.72, y: [0.76, 1.27] as const };

/** The body's roof arc's own heights at the join, so that face and body meet without a step. */
const ROOF_ROWS = [1, 2, 3, 4, 5, 6, 7].map((k) => Math.round((SHOULDER + (CROWN_AT_JOIN - SHOULDER) * Math.sin((k * Math.PI) / 16)) * 1e4) / 1e4);

const mirror = (p: readonly Pt[]): Pt[] => p.map(([u, y]): Pt => [-u, y]).reverse();
/** A convex outline (counter-clockwise) with its corners rounded. */
function rounded(p: readonly Pt[], r: number, k = 3): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length]!, b = p[i]!, c = p[(i + 1) % p.length]!;
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ua: Pt = [(a[0] - b[0]) / la, (a[1] - b[1]) / la], uc: Pt = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc];
    const half = Math.acos(ua[0] * uc[0] + ua[1] * uc[1]) / 2, t = r / Math.tan(half);
    const s: Pt = [b[0] + ua[0] * t, b[1] + ua[1] * t], e: Pt = [b[0] + uc[0] * t, b[1] + uc[1] * t];
    // a quadratic round the corner
    for (let j = 0; j <= k; j++) { const q = j / k, w = 1 - q; out.push([w * w * s[0] + 2 * w * q * b[0] + q * q * e[0], w * w * s[1] + 2 * w * q * b[1] + q * q * e[1]]); }
  }
  return out;
}
/** A convex outline (counter-clockwise) moved inward by t. */
function inset(p: readonly Pt[], t: number): Pt[] {
  const n = p.length, line = (i: number): [number, number, number] => {
    const a = p[i]!, b = p[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    return [nx, ny, nx * a[0] + ny * a[1] + t];
  };
  return p.map((_, i): Pt => {
    const [a1, b1, c1] = line((i + n - 1) % n), [a2, b2, c2] = line(i), q = a1 * b2 - a2 * b1;
    return [(c1 * b2 - c2 * b1) / q, (a1 * c2 - a2 * c1) / q];
  });
}
/** The power of the band's round ends: seen on the corner they stay full. */
const ROUND = 2.5;
/** A rounded slot about (0, y): half length, half height (its ends' radius). */
const slot = (lat: number, y: number, r: number, k = 8): Pt[] => {
  const out: Pt[] = [];
  const q = (v: number): number => Math.sign(v) * Math.abs(v) ** (2 / ROUND);
  for (let j = 0; j <= k; j++) { const a = (j / k - 0.5) * Math.PI; out.push([lat - r + r * q(Math.cos(a)), y + r * q(Math.sin(a))]); }
  for (let j = 0; j <= k; j++) { const a = (j / k + 0.5) * Math.PI; out.push([-lat + r + r * q(Math.cos(a)), y + r * q(Math.sin(a))]); }
  return out;
};
const pane = (p: readonly Pt[]): Array<{ mat: string; pts: Pt[] }> => [{ mat: "rubber", pts: rounded(p, 0.085) }, { mat: "screen", pts: rounded(inset(p, 0.032), 0.06) }];
/** The rubber line round the head lamp's housing. */
const HOUSING: Pt[] = [[-0.215, 2.345], [0.215, 2.345], [0.13, 2.655], [-0.13, 2.655]];

const ROWS = [...new Set([...PROFILE.map(([y]) => y).filter((y) => y < 3.6), FOOT, BAY.y[1], 3.17, ...ROOF_ROWS, CROWN_AT_JOIN])].sort((a, b) => a - b);

/** What a livery changes on the face: the coupler's paint, and the jumper box by it. */
export interface PlanVEnd { redCoupler: boolean; jumper: boolean; quarterGlass: boolean }

export function planVFace(o: PlanVEnd): SeriesCabFace {
  return {
    dJoin: JOIN, dSide: 2.0, reach: 0.3, first: 3.5, roofFrom: SHOULDER, bulge: BULGE, tolerance: 0.018, cols: [3, 7, 1, 1],
    profile: PROFILE, corner: CORNER, cornerDepth: DEPTH, rows: ROWS,
    bands: () => [[0, FOOT, "skirtG"], [FOOT, 9, "yellow"]],
    lodBands: [[0, FOOT, "skirtG"], [FOOT, BAND.y[0], "yellow"], [BAND.y[0], BAND.y[1], "band"], [BAND.y[1], 9, "yellow"]],
    lodGlass: { hw: 1.2, y: [2.9, 3.4] },
    // the cab's side panes are flat: their facets' chords in place of the round corner
    reshape: (lat, y, d) => {
      if (y < 2.86 || y > 3.6 || lat <= FACET[0] || lat >= FACET[1]) return d;
      const r = lerp(CORNER, y), a = HALF_W - r, dF = lerp(PROFILE, y), s = Math.min(1, Math.max(0, (FACET[1] - a) / r));
      const end = lerp(DEPTH, y) * (1 - Math.sqrt(1 - s * s)), w = Math.min(1, (y - 2.86) / 0.03) * Math.min(1, (3.6 - y) / 0.15);
      return d + w * (dF + (end * (lat - FACET[0])) / (FACET[1] - FACET[0]) - d);
    },
    fields: [
      // the yellow over the panes: level over the middle one, then down over the side panes to the shoulder
      { mat: "yellow", pts: [[-1.44, 3.2], [1.44, 3.2], [1.24, 3.42], [0.5, 3.585], [-0.5, 3.585], [-1.24, 3.42]] },
      ...pane(CENTRE), ...pane(SIDE), ...pane(mirror(SIDE)),
      { mat: "rubber", pts: slot(BAND.lat + 0.022, BAND_Y, BAND.r + 0.022) },
      { mat: "rubber", pts: rounded(HOUSING, 0.11) }, { mat: "yellow", pts: rounded(inset(HOUSING, 0.022), 0.09) },
      { mat: NOSE_HOLE, pts: [[-BAY.hw, 0.5], [BAY.hw, 0.5], [BAY.hw, BAY.y[1]], [-BAY.hw, BAY.y[1]]] },
    ],
    panes: [],
    // no floor of the kit's across the coupler's bay
    wheelCut: { d: JOIN - 0.01, y: FOOT },
    decals: [
      // the drip strip along the middle pane's foot
      { mat: "stripDark", pts: [[-0.455, 2.862], [0.455, 2.862], [0.455, 2.89], [-0.455, 2.89]], fine: 2 },
    ],
    // the wipers hang from the head of the viewer's left and the middle pane; the right one's lies along its foot
    wipers: [[[-0.82, 3.47], [-1.0, 3.17]], [[-0.985, 3.3], [-0.94, 3.03]], [[-0.05, 3.5], [0.25, 3.18]], [[0.2, 3.32], [0.31, 3.0]], [[1.0, 2.955], [0.66, 2.93]]],
    fittings: (m, n) => { quarters(m, n, o.quarterGlass ? "cabGlass" : "yellow"); lampBand(m, n); headLamp(m, n); bay(m, n); apron(m, n); coupler(m, n, o.redCoupler); if (o.jumper) jumper(m, n); finial(m, n); },
  };
}

// ---------------------------------------------------------------------------
// what stands on the face

const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** A quad wound so that it faces `out`. */
function facing(m: MeshBuilder, mat: string, q: readonly [Vec3, Vec3, Vec3, Vec3], out: Vec3): void {
  const [a, b, c, d] = q, u = add(c, a, -1), v = add(d, b, -1);
  const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) m.quad(mat, d, c, b, a); else m.quad(mat, a, b, c, d);
}
/** A triangle wound so that it faces `out`. */
function triFacing(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, out: Vec3): void {
  const u = add(b, a, -1), v = add(c, a, -1);
  const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) m.tri(mat, a, c, b); else m.tri(mat, a, b, c);
}
/** Model x at d behind the tip. */
const xAt = (n: CabNose, d: number): number => n.s.e * (n.s.xTip - d);
const zAt = (n: CabNose, lat: number): number => -n.s.e * lat;

/** A point of the skin on the cab's corner at d behind the tip, `off` above it: u found by halving. */
function skinAt(n: CabNose, s: number, d: number, y: number, off: number): Vec3 {
  let lo = 0.9, hi = HALF_W + 1.4;
  for (let i = 0; i < 26; i++) { const u = (lo + hi) / 2; if (n.at(s * u, y).d < d) lo = u; else hi = u; }
  return add(n.at(s * lo, y).p, n.normal(s * lo, y), off);
}
function quarters(m: MeshBuilder, n: CabNose, glass: string): void {
  for (const s of [-1, 1]) m.scope(s < 0 ? "quarter window left" : "quarter window right", () => {
    const patch = (mat: string, top: readonly Pt[], sill: number, off: number): void => {
      for (let i = 0; i + 1 < top.length; i++) {
        const [a, ya] = top[i]!, [b, yb] = top[i + 1]!, k = 2, out = n.normal(s * 1.7, 3.0);
        // the lower corners are round too: the first and last columns come to a point
        const foot = (j: number, y: number): number => { const c = Math.min(j, top.length - 1 - j); return c === 0 ? y : c === 1 ? sill + 0.024 : c === 2 ? sill + 0.005 : sill; }, fa = foot(i, ya), fb = foot(i + 1, yb);
        for (let j = 0; j < k; j++) {
          const q = (d: number, f: number, y: number, t: number): Vec3 => skinAt(n, s, d, f + ((y - f) * t) / k, off);
          if (fa === ya) triFacing(m, mat, q(a, fa, ya, 0), q(b, fb, yb, j), q(b, fb, yb, j + 1), out);
          else if (fb === yb) triFacing(m, mat, q(a, fa, ya, j), q(b, fb, yb, 0), q(a, fa, ya, j + 1), out);
          else facing(m, mat, [q(a, fa, ya, j), q(b, fb, yb, j), q(b, fb, yb, j + 1), q(a, fa, ya, j + 1)], out);
        }
      }
    };
    patch("rubber", QUARTER, QUARTER_SILL, 0.008);
    patch(glass, QUARTER_GLASS, QUARTER_SILL + 0.033, 0.014);
  });
}

/** How far the band's front stands ahead of the skin: its middle full, falling away round its ends. */
const proud = (lat: number): number => {
  const a = Math.abs(lat);
  return lerp([[0, 0.085], [0.45, 0.085], [0.65, 0.082], [0.86, 0.06], [0.96, 0.038], [1.045, 0.004]], a);
};
/** A point of the band's front. */
function bandAt(n: CabNose, lat: number, y: number, more = 0): Vec3 {
  const p = n.at(n.uAt(lat, y), y).p;
  return [p[0] + n.s.e * (proud(lat) + more), y, p[2]];
}
function bandNormal(n: CabNose, lat: number): Vec3 {
  const a = bandAt(n, lat - 0.09, BAND_Y), b = bandAt(n, lat + 0.09, BAND_Y), t = add(b, a, -1), l = Math.hypot(t[0], t[2]);
  const s = n.s.e * t[2] < 0 ? -1 : 1;
  return [(s * t[2]) / l, 0, (-s * t[0]) / l];
}

function lampBand(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, lats = [0, 0.3, 0.45, 0.6, 0.73, BAND.lat - BAND.r, 0.915, 0.965, 1.005, 1.03, 1.041, BAND.lat];
  const half = (lat: number): number => { const k = Math.max(0, lat - (BAND.lat - BAND.r)); return BAND.r * Math.max(0, 1 - (k / BAND.r) ** ROUND) ** (1 / ROUND); };
  m.scope("lamp band", () => {
    for (const s of [-1, 1]) for (let i = 0; i + 1 < lats.length; i++) {
      const [a, b] = [s * lats[i]!, s * lats[i + 1]!], [ha, hb] = [half(lats[i]!), half(lats[i + 1]!)];
      const at = (lat: number, h: number, k: number): Vec3 => bandAt(n, lat, BAND_Y + k * h), back = (lat: number, h: number, k: number): Vec3 => add(at(lat, h, k), [-e * (proud(lat) + 0.03), 0, 0]);
      if (hb > 1e-6) facing(m, "band", [at(a, ha, -1), at(b, hb, -1), at(b, hb, 1), at(a, ha, 1)], [e, 0, 0]);
      else triFacing(m, "band", at(a, ha, -1), at(b, 0, 1), at(a, ha, 1), [e, 0, 0]);
      for (const k of [-1, 1]) facing(m, "band", [at(a, ha, k), at(b, hb, k), back(b, hb, k), back(a, ha, k)], [0, k, 0]);
    }
  });
  const disc = (mat: string, lat: number, r: number, off: number, depth: number, sides = 16): void => {
    const f = bandNormal(n, lat), t: Vec3 = [-f[2], 0, f[0]], c = add(bandAt(n, lat, BAND_Y), f, off);
    const ring = Array.from({ length: sides }, (_, i): Vec3 => { const a = (2 * Math.PI * i) / sides; return add(add(c, t, r * Math.cos(a)), [0, r * Math.sin(a), 0]); });
    m.slab(mat, ring, [-f[0] * depth, 0, -f[2] * depth]);
  };
  m.scope("lamps", () => {
    for (const s of [-1, 1]) for (const [lat, lens] of [[LAMPS.head, "lampHead"], [LAMPS.tail, "lampRed"]] as const) m.scope(`${lens} ${s < 0 ? "left" : "right"}`, () => {
      m.scope("bezel", () => disc("lampRim", s * lat, LAMPS.r + 0.018, 0.014, 0.05));
      m.scope("lens", () => disc(lens, s * lat, LAMPS.r, 0.021, 0.02));
    });
  });
  m.scope("grille", () => {
    const [w, y0, y1] = [0.287, 1.477, 1.727];
    const bar = (mat: string, hw: number, a: number, b: number, off: number, depth: number): void => m.slab(mat, ([[-hw, a], [hw, a], [hw, b], [-hw, b]] as Pt[]).map(([u, y]): Vec3 => { const p = bandAt(n, hw, y, off); return [p[0], y, zAt(n, u)]; }), [-e * depth, 0, 0]);
    bar("black", w + 0.02, y0 - 0.012, y1 + 0.012, 0.028, 0.04);
    for (let i = 0; i < 7; i++) { const y = y0 + (i * (y1 - y0)) / 7; bar("slat", w, y + 0.008, y + 0.026, 0.044, 0.012); }
  });
}

function headLamp(m: MeshBuilder, n: CabNose): void {
  const y = 2.492, front = 0.135, ring = (r: number, yy: number, k = 16): Ring => ngon(k, r, 0, 0, yy);
  const tube = (mat: string, r0: number, d0: number, r1: number, d1: number, y1 = y): void => {
    const [a, b] = [xAt(n, d0), xAt(n, d1)];
    if (a > b) m.sweep(mat, "x", ring(r1, y1), b, ring(r0, y), a); else m.sweep(mat, "x", ring(r0, y), a, ring(r1, y1), b);
  };
  m.scope("head lamp", () => {
    m.scope("housing", () => tube("yellow", 0.122, front + 0.012, 0.165, 0.6, y + 0.01));
    m.scope("bezel", () => tube("lampRim", 0.112, front + 0.004, 0.112, front + 0.05));
    m.scope("lens", () => tube("lampHead", 0.094, front, 0.094, front + 0.02));
  });
}

/** The bay's dark walls behind the opening: it is open below, as the ballast seen through it shows. */
function bay(m: MeshBuilder, n: CabNose): void {
  const B = (d0: number, d1: number, y0: number, y1: number, l0: number, l1: number): void => {
    const [a, b] = [xAt(n, d0), xAt(n, d1)], [p, q] = [zAt(n, l0), zAt(n, l1)];
    block(m, "black", Math.min(a, b), Math.max(a, b), y0, y1, Math.min(p, q), Math.max(p, q));
  };
  m.scope("coupler bay", () => {
    B(1.0, 1.05, 0.5, BAY.y[1] + 0.05, -BAY.hw - 0.05, BAY.hw + 0.05);
    B(0.25, 1.0, BAY.y[1] + 0.005, BAY.y[1] + 0.05, -BAY.hw - 0.05, BAY.hw + 0.05);
    for (const s of [-1, 1]) B(0.24, 1.0, 0.74, BAY.y[1] + 0.005, s * (BAY.hw + 0.005), s * (BAY.hw + 0.03));
    B(0.3, 1.0, 0.7, 0.74, -BAY.hw - 0.05, BAY.hw + 0.05);
  });
  // the face is open below for the bay: the cab's floor closes it round and behind
  m.scope("cab floor", () => {
    const y = PLINTH + 0.02, ds = [0.3, 0.5, 0.75, 1.0, 1.3, 1.7, JOIN - 0.012], out = (d: number): number => 0.685 + 0.75 * Math.sqrt(1 - (1 - Math.min(1, Math.max(0, d - 0.17) / 2.02)) ** 2);
    for (const s of [-1, 1]) for (let i = 0; i + 1 < ds.length; i++) {
      const [a, b] = [ds[i]!, ds[i + 1]!], q = a < 1 ? BAY.hw + 0.05 : 0;
      facing(m, "under", [[xAt(n, a), y, zAt(n, s * q)], [xAt(n, b), y, zAt(n, s * q)], [xAt(n, b), y, zAt(n, s * out(b))], [xAt(n, a), y, zAt(n, s * out(a))]], [0, -1, 0]);
    }
  });
}

/** The apron's outlines downward: height, front, the flat's half width and the elliptic corner's radius and depth, its back end. The top one follows the face. */
const APRON: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [PLINTH + 0.004, 0.104, BAY.hw, 0.72, 1.98, 1.5], [BAY.y[0], 0.135, BAY.hw, 0.6, 1.9, 1.36], [0.6, 0.27, 0.68, 0.46, 1.6, 1.22], [0.42, 0.45, 0.58, 0.32, 1.2, 1.05], [0.3, 0.6, 0.5, 0.2, 0.9, 0.95],
];
function apron(m: MeshBuilder, n: CabNose): void {
  // each outline from the middle of the front to its back end, on the +lat side
  const outline = (l: (typeof APRON)[number]): Array<[number, number]> => {
    const [, front, hw, r, depth, back] = l, out: Array<[number, number]> = [[0, front], [hw, front + 0.05]];
    const end = Math.acos(Math.max(0, 1 - (back - front - 0.05) / depth));
    for (let j = 1; j <= 7; j++) { const a = (j / 7) * end; out.push([hw + r * Math.sin(a), front + 0.05 + depth * (1 - Math.cos(a))]); }
    return out;
  };
  const rows = APRON.map(outline);
  const P = (s: number, i: number, j: number): Vec3 => { const q = rows[i]![j]!; return [xAt(n, q[1]), APRON[i]![0], zAt(n, s * q[0])]; };
  m.scope("apron", () => {
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i]!.length; j++) {
        // the bay is cut through the top strip
        if (i === 0 && j === 0) continue;
        const q: [Vec3, Vec3, Vec3, Vec3] = [P(s, i, j), P(s, i, j + 1), P(s, i + 1, j + 1), P(s, i + 1, j)];
        const mid = rows[i]![j]!, k = rows[i]![j + 1]!;
        facing(m, "skirtG", q, [n.s.e * (1.2 - (mid[1] + k[1]) / 2), -0.25, zAt(n, s * (mid[0] + k[0]))]);
      }
      // the sheet's back edge closed across to the middle, and its floor
      const L = rows[0]!.length - 1;
      for (let i = 0; i + 1 < rows.length; i++) {
        const [a, b] = [P(s, i, L), P(s, i + 1, L)];
        facing(m, "under", [a, b, [b[0], b[1], 0], [a[0], a[1], 0]], [-n.s.e, 0, 0]);
      }
      const f = rows.length - 1;
      for (let j = 0; j < L; j++) { const a = P(s, f, j), b = P(s, f, j + 1); facing(m, "skirtG", [a, b, [b[0], b[1], 0], [a[0], a[1], 0]], [0, -1, 0]); }
    }
  });
  m.scope("bay corners", () => {
    // the bay's lower corners are round
    for (const s of [-1, 1]) {
      const r = 0.12, x = xAt(n, 0.128), o = (a: number): Vec3 => [x, BAY.y[0] + r - r * Math.sin(a), zAt(n, s * (BAY.hw - r + r * Math.cos(a)))], c: Vec3 = [x, BAY.y[0], zAt(n, s * BAY.hw)];
      for (let j = 0; j < 3; j++) triFacing(m, "skirtG", c, o((j * Math.PI) / 6), o(((j + 1) * Math.PI) / 6), [n.s.e, 0, 0]);
    }
  });
}

/** The Scharfenberg head in the bay, the contacts' ribbed cover over it, its hoses. */
function coupler(m: MeshBuilder, n: CabNose, red: boolean): void {
  const head = red ? "coverRed" : "carbon";
  const B = (mat: string, d0: number, d1: number, y0: number, y1: number, l0: number, l1: number): void => {
    const [a, b] = [xAt(n, d0), xAt(n, d1)], [p, q] = [zAt(n, l0), zAt(n, l1)];
    block(m, mat, Math.min(a, b), Math.max(a, b), y0, y1, Math.min(p, q), Math.max(p, q));
  };
  const tube = (mat: string, r0: number, d0: number, r1: number, d1: number, lat: number, y: number): void => {
    const [a, b] = [xAt(n, d0), xAt(n, d1)], g = (r: number): Ring => ngon(12, r, 0, zAt(n, lat), y);
    if (a > b) m.sweep(mat, "x", g(r1), b, g(r0), a); else m.sweep(mat, "x", g(r0), a, g(r1), b);
  };
  m.scope("coupler head", () => {
    B("carbon", 0.0, 1.0, 0.97, 1.13, -0.09, 0.09);
    B(head, -0.262, 0.03, 0.83, 1.235, -0.27, 0.2);
    // the cone beside the kit's face plate, which stands at the coupling plane (red too on 876: `knuckle`)
    tube("band", 0.1, -0.268, 0.1, -0.26, -0.21, 1.05); tube(head, 0.07, -0.298, 0.09, -0.264, -0.21, 1.05);
    B("band", -0.268, -0.26, 0.9, 1.12, 0.155, 0.18);
    // the uncoupling horn under it
    B(head, -0.27, -0.01, 0.69, 0.83, -0.075, 0.075);
    m.rod("rail", [xAt(n, -0.25), 0.74, zAt(n, 0.05)], [xAt(n, -0.28), 0.6, zAt(n, 0.12)], 0.02, 6);
  });
  m.scope("contact cover", () => {
    const c = ngon(10, 0.095, 0, 0, 0), y = 1.335, xc = xAt(n, -0.19), ring = c.map(([a, b]): [number, number] => [xc + a, y + b * 0.9]);
    m.sweep("coverDark", "z", ring, -0.29, ring, 0.29);
    if (!red) for (let i = 0; i < 4; i++) B("rib", -0.29, -0.27, 1.275 + i * 0.035, 1.287 + i * 0.035, -0.29, 0.29);
    for (const s of [-1, 1]) B("carbon", -0.17, 0.2, 1.12, 1.35, s * 0.295, s * 0.32);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      const p = (d: number, y: number, l: number): Vec3 => [xAt(n, d), y, zAt(n, s * l)];
      m.rod("rubber", p(0.0, 1.15, 0.33), p(0.15, 0.93, 0.47), 0.022, 6); m.rod("rubber", p(0.15, 0.93, 0.47), p(0.6, 1.0, 0.55), 0.022, 6);
    }
  });
}

/** The jumper's yellow box on the viewer's right of the bay (441, 454 and the unit at Utrecht; not on the museum's 876). */
function jumper(m: MeshBuilder, n: CabNose): void {
  const f = n.frameAt(1.04, 1.1), k = Math.hypot(0.85, 0.5), o: Vec3 = [(n.s.e * 0.85) / k, 0, (Math.sign(f.p[2]) * 0.5) / k], t: Vec3 = [-o[2], 0, o[0]];
  const at = (u: number, y: number, off: number): Vec3 => add(add([f.p[0], y, f.p[2]], t, u), o, off);
  m.scope("jumper box", () => {
    m.slab("yellow", [at(-0.17, 0.97, 0.04), at(0.17, 0.97, 0.04), at(0.17, 1.2, 0.04), at(-0.17, 1.2, 0.04)], [-o[0] * 0.2, 0, -o[2] * 0.2]);
    const ring = Array.from({ length: 12 }, (_, i): Vec3 => { const a = (2 * Math.PI * i) / 12; return at(0.1 * Math.cos(a), 1.075 + 0.1 * Math.sin(a), 0.16); });
    m.slab("yellow", ring, [-o[0] * 0.14, 0, -o[2] * 0.14]);
    m.slab("yellow", [at(-0.03, 0.82, 0.12), at(0.03, 0.82, 0.12), at(0.05, 0.975, 0.12), at(-0.05, 0.975, 0.12)], [-o[0] * 0.05, 0, -o[2] * 0.05]);
  });
}

/** The small finial on the dome, and the two lifting studs on each cheek. */
function finial(m: MeshBuilder, n: CabNose): void {
  const x = xAt(n, 3.04);
  m.scope("finial", () => {
    m.prism("roofG", ngon(8, 0.1, 0, x, 0), CROWN - 0.06, CROWN + 0.035);
    m.prism("grille", ngon(6, 0.035, 0, x, 0), CROWN + 0.035, CROWN + 0.1);
  });
  m.scope("studs", () => {
    for (const s of [-1, 1]) for (const d of [0.73, 1.01]) {
      const p = skinAt(n, s, d, 2.043, -0.01), q = skinAt(n, s, d, 2.043, 0.035);
      m.rod("seam", p, q, 0.016, 6);
    }
  });
}
