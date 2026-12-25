// The cab end of the NS Mat '46 (nlMat46.ts), the "Muizenneus": a nose round in plan from the centre line to
// the cab's door, leaning back a little, its seven slanted panes in silver frames, a red band over them and
// one low across the front, the high silver dome over it, and the silver bowl under it with the opening for
// the Scharfenberg coupler.
//
// Measured with cameras solved together for five photographs of unit 273 (assets/ns-mat46/SOURCES.md) over
// some eighty points of the face and the sides. Lateral positions (viewer's right positive) and heights over
// the rail in m, d behind the tip (the front of the lower red band).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { CabNose } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";

/** Where the face meets the body, behind the tip: the cab door's front edge, where the red bands end. */
export const JOIN = 1.46;
/** The body's half width, its side's lean, its shoulder and crown, and the crown over the face's join, still rising. */
export const HALF_W = 1.47;
export const LEAN = 0.975;
export const SHOULDER = 3.27;
export const CROWN = 3.96;
export const CROWN_AT_JOIN = 3.765;
/** The silver hem's foot and head, the red line's head. */
export const FOOT = 0.93;
export const HEM = 1.03;
export const LINE = 1.09;
/** The coupling plane ahead of the tip, the coupler's centre. */
export const REACH = 0.4;
export const COUPLER_Y = 0.6;

export const LOW_RED = [1.01, 1.205] as const;
export const HIGH_RED = 2.89;

/** The centre line, [y, d]. */
const PROFILE: Pt[] = [
  [FOOT, 0.012], [LOW_RED[0], 0], [LOW_RED[1], 0.025], [1.56, 0.1], [2.03, 0.215], [2.45, 0.29], [2.87, 0.355], [3.1, 0.395], [3.2, 0.42], [SHOULDER, 0.455],
  [3.367, 0.54], [3.459, 0.665], [3.545, 0.84], [3.62, 1.02], [3.682, 1.185], [3.727, 1.31], [3.756, 1.41], [CROWN_AT_JOIN, JOIN],
];
export function lerp(pts: readonly Pt[], y: number): number {
  if (y <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    if (y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return pts[pts.length - 1]![1];
}
/** The nose's half width at height y: the body's own at the join. */
function halfAt(y: number): number {
  const w = HALF_W * LEAN;
  if (y > SHOULDER) { const v = Math.min(1, (y - SHOULDER) / (CROWN_AT_JOIN - SHOULDER)); return w * Math.sqrt(1 - v * v); }
  return y < HEM ? HALF_W : HALF_W + ((y - HEM) / (SHOULDER - HEM)) * (w - HALF_W);
}
/** How far back the plan has come at the share q of the half width, 0 at the centre and 1 at the side: one round sweep, no flat front. */
export const sweepBack = (q: number): number => 1 - (1 - Math.min(1, Math.max(0, q)) ** 2) ** 0.8;

/**
 * Panes, [lat, y]: the glass's sill and head, the silver FRAME round it. The photographs' body is narrower
 * for its length than the model's 2.94 m: the panes keep their place along the nose, so they spread with it.
 */
const SILL = 2.082;
const HEAD = 2.82;
const FRAME = 0.034;
/** A quad between a left and a right edge, each given at the sill and at the head, drawn from y0 to y1 along the same slant. */
const quad = (l: readonly [number, number], r: readonly [number, number], y0 = SILL, y1 = HEAD): Pt[] => {
  const x = (e: readonly [number, number], y: number): number => e[0] + ((y - SILL) / (HEAD - SILL)) * (e[1] - e[0]);
  return [[x(l, y0), y0], [x(r, y0), y0], [x(r, y1), y1], [x(l, y1), y1]];
};
type Edge = readonly [number, number];
const moved = (e: Edge, t: number): Edge => [e[0] + t, e[1] + t];
/** The posts between the front panes, their middles at the sill and the head: the outer ones lean out strongly toward the top. */
export const POSTS = { inner: [0.192, 0.25] as Edge, outer: [0.553, 0.712] as Edge };
/** The quarter pane's and the cab side window's glass edges, front and back; seen on the nose's flank their frames are narrower across. */
export const QUARTER = { front: moved(POSTS.outer, 0.055), back: [1.075, 1.068] as Edge };
export const SIDE_WINDOW = { front: [1.147, 1.142] as Edge, back: [1.352, 1.345] as Edge };

const mirror = (p: readonly Pt[]): Pt[] => p.map(([u, y]): Pt => [-u, y]).reverse();
/** A convex outline (counter-clockwise) with its corners rounded. */
export function rounded(p: readonly Pt[], r: number, k = 2): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length]!, b = p[i]!, c = p[(i + 1) % p.length]!;
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ua: Pt = [(a[0] - b[0]) / la, (a[1] - b[1]) / la], uc: Pt = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc];
    const half = Math.acos(ua[0] * uc[0] + ua[1] * uc[1]) / 2, t = r / Math.tan(half);
    const s: Pt = [b[0] + ua[0] * t, b[1] + ua[1] * t], e: Pt = [b[0] + uc[0] * t, b[1] + uc[1] * t];
    for (let j = 0; j <= k; j++) { const q = j / k, w = 1 - q; out.push([w * w * s[0] + 2 * w * q * b[0] + q * q * e[0], w * w * s[1] + 2 * w * q * b[1] + q * q * e[1]]); }
  }
  return out;
}
const field = (mat: string, p: readonly Pt[], r: number): { mat: string; pts: Pt[] } => ({ mat, pts: rounded(p, r) });
/** A pane of its own in its silver frame: how far the frame reaches past the glass in front and behind. */
const framed = (g: { front: Edge; back: Edge }, t0: number, t1: number, r: number): Array<{ mat: string; pts: Pt[] }> => [
  field("frameLight", quad(moved(g.front, -t0), moved(g.back, t1), SILL - FRAME, HEAD + FRAME), r + 0.012), field("screen", quad(g.front, g.back), r),
];
/** The three front panes share their posts: half a post beside each. */
const POST = 0.019;
const TRIO = quad(moved([-POSTS.outer[0], -POSTS.outer[1]], -POST), moved(POSTS.outer, POST), SILL - FRAME, HEAD + FRAME);
const CENTRE = quad(moved([-POSTS.inner[0], -POSTS.inner[1]], POST), moved(POSTS.inner, -POST));
const SIDE = quad(moved(POSTS.inner, POST), moved(POSTS.outer, -POST));
const OUTER = [...framed(QUARTER, 0.03, 0.02, 0.045), ...framed(SIDE_WINDOW, 0.024, 0.014, 0.045)];

const ROWS = [...new Set([...PROFILE.map(([y]) => y), HIGH_RED, 1.35])].sort((a, b) => a - b);

/** Loose quads of a surface given by rows of points, every one turned away from the point `from(centre)`. */
export function skin(m: MeshBuilder, mat: string, rows: ReadonlyArray<readonly Vec3[]>, from: (p: Vec3) => Vec3): void {
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i]!.length; j++) {
    const q = [rows[i]![j]!, rows[i]![j + 1]!, rows[i + 1]![j + 1]!, rows[i + 1]![j]!];
    const c: Vec3 = [0, 0, 0];
    for (const p of q) for (let k = 0; k < 3; k++) c[k] = c[k]! + p[k]! / 4;
    const o = from(c), n: Vec3 = [c[0] - o[0], c[1] - o[1], c[2] - o[2]];
    for (const t of [[q[0]!, q[1]!, q[2]!], [q[0]!, q[2]!, q[3]!]] as const) {
      const [a, b, e] = t, u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: Vec3 = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
      if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-7) m.facets(mat, [a, b, e], n);
    }
  }
}

/** The headlamps: their place on the face. */
export const HEADLAMP = { lat: 0.475, y: 1.56, r: 0.158 };
export const TOP_LAMP = { lat: 0.43, y: 3.03, r: 0.078 };
/** The yellow units' twin-lamp panels, one on each side of the front. */
export const LAMP_PANEL = { lat: [0.36, 0.86] as const, y: [1.36, 1.7] as const };

const disc = (r: number, k: number): Pt[] => Array.from({ length: k }, (_, j): Pt => [r * Math.cos((2 * Math.PI * j) / k), r * Math.sin((2 * Math.PI * j) / k)]);

function faceFittings(m: MeshBuilder, n: CabNose, museum: boolean): void {
  if (museum) {
    m.scope("headlamps", () => {
      for (const s of [1, -1]) {
        const { lat, y, r } = HEADLAMP;
        n.plate("lampRim", s * lat, y, disc(r, 18), 0.03, 0.09);
        n.plate("frameLight", s * lat, y, disc(r - 0.024, 18), 0.042, 0.02);
        n.plate("lampHead", s * lat, y, disc(r - 0.044, 18), 0.05, 0.02);
        // the reflector's upright bar behind the ribbed lens
        n.plate("lampBar", s * lat, y, [[-0.008, -r + 0.05], [0.008, -r + 0.05], [0.008, r - 0.05], [-0.008, r - 0.05]], 0.053, 0.004);
      }
    });
    m.scope("top lamps", () => {
      for (const s of [1, -1]) {
        const { lat, y, r } = TOP_LAMP;
        n.plate("lampRing", s * lat, y, disc(r, 14), 0.016, 0.05);
        n.plate("lampWhite", s * lat, y, disc(r - 0.016, 14), 0.022, 0.02);
        n.plate("lampTail", s * lat, y, disc(0.026, 8), 0.026, 0.006);
      }
    });
  } else m.scope("lamp panels", () => {
    for (const s of [1, -1]) {
      const [u0, u1] = LAMP_PANEL.lat, [y0, y1] = LAMP_PANEL.y, mid = (u0 + u1) / 2, h = (y1 - y0) / 2, w = 0.29;
      n.plate("lampRim", s * mid, (y0 + y1) / 2, rounded([[-w, -h], [w, -h], [w, h], [-w, h]], 0.05), 0.045, 0.12);
      for (const [k, mat] of [[-1, "lampHead"], [1, "lampTail"]] as const) {
        n.plate("frameLight", s * (mid + k * 0.14), (y0 + y1) / 2, disc(0.115, 14), 0.056, 0.02, { lat: s * mid, y: (y0 + y1) / 2 });
        n.plate(mat, s * (mid + k * 0.14), (y0 + y1) / 2, disc(0.097, 14), 0.062, 0.02, { lat: s * mid, y: (y0 + y1) / 2 });
      }
    }
  });
  m.scope("wiper", () => {
    // the driver's wiper on the centre pane: its post and motor on the frame, the arm and the blade parked upright
    const lat = -0.13;
    n.plate("frameLight", lat, 2.17, [[-0.014, -0.15], [0.014, -0.15], [0.014, 0.18], [-0.014, 0.18]], 0.045, 0.025);
    n.plate("grille", lat - 0.02, 2.035, disc(0.03, 8), 0.05, 0.06);
    n.plate("grille", lat - 0.075, 2.2, [[0.035, -0.17], [0.055, -0.17], [-0.035, 0.17], [-0.055, 0.17]], 0.04, 0.012);
  });
  m.scope("mirror posts", () => {
    // the slim bar with the mirror's bracket between the quarter pane and the side window
    for (const s of [1, -1]) {
      const p = n.frameAt(s * 1.108, 2.2), q = n.frameAt(s * 1.108, 2.58), out = (f: { p: Vec3; n: Vec3 }, k: number): Vec3 => [f.p[0] + f.n[0] * k, f.p[1] + f.n[1] * k, f.p[2] + f.n[2] * k];
      m.rod("frameLight", out(p, 0.045), out(q, 0.045), 0.011, 5);
      for (const f of [p, q]) m.rod("frameLight", out(f, -0.01), out(f, 0.045), 0.011, 5, false);
    }
  });
}

/** The face of the museum unit (`museum`) or of a yellow one, whose round lamps gave way to dark twin-lamp panels. */
export function mat46Face(museum: boolean): SeriesCabFace {
  return {
    dJoin: JOIN, dSide: JOIN - 0.03, reach: REACH, first: 3.2, roofFrom: SHOULDER, tolerance: 0.014, cols: [1, 9, 1, 1], wrap: true,
    profile: PROFILE,
    // one arc from the centre line to the side; its depth comes from `reshape`
    corner: [[FOOT, 9], [CROWN_AT_JOIN, 9]], cornerDepth: PROFILE.map(([y, d]): Pt => [y, Math.max(0.02, JOIN - d)]),
    reshape: (lat, y) => { const d = lerp(PROFILE, y); return d + (JOIN - d) * sweepBack(lat / Math.max(0.05, halfAt(y))); },
    rows: ROWS,
    bands: (l) => l.front ?? l.bands,
    lodGlass: { hw: 1.3, y: [SILL, HEAD] },
    lod: { profile: PROFILE, corner: [[FOOT, 1.42], [SHOULDER, 1.4], [CROWN_AT_JOIN, 0.1]], cornerDepth: PROFILE.map(([y, d]): Pt => [y, Math.max(0.02, JOIN - d)]), rows: [FOOT, LOW_RED[1], SILL, HEAD, SHOULDER, CROWN_AT_JOIN] },
    fields: [
      field("frameLight", TRIO, 0.08), field("screen", CENTRE, 0.045), field("screen", SIDE, 0.045), field("screen", mirror(SIDE), 0.045),
      ...OUTER, ...OUTER.map((f) => ({ mat: f.mat, pts: mirror(f.pts) })),
    ],
    panes: [],
    fittings: (m, n) => faceFittings(m, n, museum),
  };
}

// ---------------------------------------------------------------------------
// the bowl under the nose and the coupler in it

/** The bowl by height: how far its front stands inside the nose's plan, its half width, and where its side ends, d behind the tip. */
const BOWL: ReadonlyArray<readonly [number, number, number, number]> = [
  [FOOT, 0.012, HALF_W, 2.55], [0.86, 0.022, 1.462, 2.2], [0.78, 0.045, 1.44, 1.9], [0.66, 0.1, 1.37, 1.56], [0.6, 0.14, 1.315, 1.43], [0.54, 0.19, 1.25, 1.3], [0.45, 0.31, 1.1, 1.1], [0.4, 0.45, 0.92, 0.98],
];
/** The opening round the coupler: its half width by height, from the second row to the sixth. */
const OPENING: Pt[] = [[0.54, 0.99], [0.6, 1.02], [0.66, 1.02], [0.78, 0.99], [0.86, 0.84]];

/** The bowl's plan at row i: the point at the share v of its outline, 0 on the centre line, 1 on the side, 2 at the side's end. */
function bowlAt(i: number, v: number): Pt {
  const [y, back, hw, end] = BOWL[i]!;
  const depth = Math.min(JOIN, end - 0.02) - back;
  if (v > 1) { const d1 = back + depth; return [d1 + (v - 1) * (end - d1), hw]; }
  const o = i > 0 && i < 6 ? Math.asin(lerp(OPENING, y) / hw) : Math.asin(Math.min(0.99, 0.7 / hw));
  // v up to 0.5 the opening, from there the arc round to the side
  const th = v <= 0.5 ? (v / 0.5) * o : o + ((v - 0.5) / 0.5) * (Math.PI / 2 - o);
  return [back + depth * sweepBack(Math.sin(th)), hw * Math.sin(th)];
}

/** Draws the bowl, X the map from d behind the tip to model x. */
export function bowl(m: MeshBuilder, X: (d: number) => number): void {
  const from = (p: Vec3): Vec3 => [X(1.6), Math.max(0.75, p[1]), 0];
  const V = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 2];
  const pts = (i: number, vs: readonly number[], s: number): Vec3[] => vs.map((v): Vec3 => { const [d, z] = bowlAt(i, v); return [X(d), BOWL[i]![0], s * z]; });
  const all = BOWL.map((_, i) => i);
  m.scope("bowl", () => {
    for (const s of [1, -1]) skin(m, "silver", all.map((i) => pts(i, V, s)), from);
    // the strip over the opening and the lip under it
    const front = [-0.5, -0.25, 0, 0.25, 0.5];
    const across = (i: number): Vec3[] => front.map((v): Vec3 => { const [d, z] = bowlAt(i, Math.abs(v)); return [X(d), BOWL[i]![0], Math.sign(v) * z]; });
    skin(m, "silver", [across(0), across(1)], from);
    skin(m, "silver", [across(5), across(6), across(7)], from);
  });
  m.scope("bowl floor", () => {
    // the shelf inside the lip, and the bowl's underside back to its lowest edge
    const low = pts(7, [0, 0.25, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 2], 1), y = BOWL[7]![0];
    skin(m, "silverDark", [low, low.map((p): Vec3 => [p[0], y, -p[2]])], (p) => [p[0], y + 1, p[2]]);
    const lip = pts(5, [0, 0.25, 0.5], 1);
    skin(m, "under", [[...lip, [X(0.92), BOWL[5]![0], 0.95]], [...lip, [X(0.92), BOWL[5]![0], 0.95]].map((p): Vec3 => [p[0]!, p[1]!, -p[2]!])], (p) => [p[0], y, p[2]]);
  });
  m.scope("bowl inside", () => {
    // its dark inner side, seen through the opening and from behind the wheels
    for (const s of [1, -1]) skin(m, "recess", all.map((i) => pts(i, [0.5, 0.75, 1, 2], s).map((p): Vec3 => [p[0], p[1] + 0.004, p[2] * 0.975])), (p) => [2 * p[0] - X(1.6), p[1], 2 * p[2]]);
    const [a, e] = [Math.min(X(0.93), X(0.96)), Math.max(X(0.93), X(0.96))];
    block(m, "recess", a, e, 0.44, FOOT - 0.004, -1.0, 1.0);
  });
}

/** The Scharfenberg coupler at a cab end: the black jumper box over it, the red head with its cone and hook, the hoses, the draw bar. */
export function coupler(m: MeshBuilder, X: (d: number) => number): void {
  const e = Math.sign(X(0) - X(1));
  const along = (mat: string, ring0: Ring, d0: number, ring1: Ring, d1: number): void => m.sweep(mat, "x", ring0, X(d0), ring1, X(d1));
  const box = (hw: number, y0: number, y1: number, r: number): Ring => rounded([[-hw, y0], [hw, y0], [hw, y1], [-hw, y1]], r);
  const hook = rounded([[-0.05, 0.27], [0.05, 0.27], [0.1, 0.41], [-0.1, 0.41]], 0.015);
  const cone = (r: number): Ring => ngon(12, r, 0, e * 0.075, COUPLER_Y - 0.01);
  m.scope("draw bar", () => along("couplerDark", ngon(8, 0.085, 0, 0, COUPLER_Y), 0.93, ngon(8, 0.085, 0, 0, COUPLER_Y), 0.02));
  m.scope("head", () => {
    along("couplerDark", box(0.2, 0.42, 0.79, 0.05), 0.06, box(0.2, 0.42, 0.79, 0.05), -0.1);
    along("couplerRed", box(0.225, 0.41, 0.8, 0.03), -0.1, box(0.225, 0.41, 0.8, 0.03), -0.25);
    along("couplerRed", cone(0.125), -0.25, cone(0.115), -0.31);
    along("couplerRed", cone(0.115), -0.31, cone(0.06), -0.4);
    // the hook and its handle under the head
    along("couplerRed", hook, -0.1, hook, -0.2);
    m.rod("frameLight", [X(-0.15), 0.31, 0], [X(-0.24), 0.21, -e * 0.09], 0.014, 6);
    m.rod("couplerRed", [X(-0.262), 0.56, -e * 0.13], [X(-0.262), 0.72, -e * 0.13], 0.013, 5);
  });
  m.scope("jumper box", () => {
    along("couplerDark", box(0.27, 0.805, 0.975, 0.045), 0.03, box(0.27, 0.805, 0.975, 0.045), -0.2);
    for (const y of [0.845, 0.925]) block(m, "couplerPale", Math.min(X(-0.2), X(-0.206)), Math.max(X(-0.2), X(-0.206)), y, y + 0.022, -0.21, 0.21);
  });
  m.scope("hoses", () => {
    for (const s of [1, -1]) {
      block(m, "couplerGrey", Math.min(X(0.5), X(0.08)), Math.max(X(0.5), X(0.08)), 0.56, 0.74, ...side(s, 0.24, 0.38));
      const h: Vec3[] = [[0.02, 0.76, 0.3], [-0.09, 0.66, 0.31], [-0.1, 0.46, 0.33], [0.0, 0.3, 0.35], [0.14, 0.33, 0.37], [0.22, 0.52, 0.36]].map(([d, y, z]): Vec3 => [X(d!), y!, s * z!]);
      for (let i = 0; i + 1 < h.length; i++) m.rod("hose", h[i]!, h[i + 1]!, 0.024, 6);
    }
  });
}
