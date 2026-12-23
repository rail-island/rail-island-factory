// The DB class 474's cab face and what stands on it: the apron, the coupler in its recess, the lamps, the
// lit destination display and the round headlight in the red brow. The original face of 1996 as it still
// ran in traffic red, not the rebuilt "474 Plus" one. See docs/models/db-474.md.
//
// Measured by fitting the cameras of four photographs together (photo-dbag-474-1, photo-neukloster-...,
// photo-phb-dt-8160-s-bahn, photo-27-06-15-stade-474-126-...; about 3 px of rest error at 960 px), checked
// on photo-s-bahn-blankenese-2010-1. Heights above the rail, lat to the viewer's right, d behind the tip:
//   the front panel's seams lat 1.206 low down, 1.04 at y 3.51; from them the red wings run back to the
//   body's side at d 0.7
//   grey band 0.863 - 1.03, white band to 1.285, red above; the recess lat 0.75 (y 1.374) to 0.71 (y 0.73)
//   windscreen foot y 1.955 lat 1.152, head y 3.355 lat 1.034 (d 0.16 further back); the red hump under it
//   reaches y 2.10, flat to lat 0.34, foot at lat 0.49
//   lamps y 1.733, lat 0.775 and 1.0; DB emblem centre y 1.755, 0.42 x 0.32; destination y 3.08 - 3.28
//   headlight centre y 3.655; the small dark horn beside it lat -0.34, y 3.53
//   apron from y 0.863 down to 0.275, its flat front out to lat 0.835, its foot's corner at lat 0.912, the
//   lower edge rising from there straight back to the body's foot at d 0.7

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { CabNose } from "./cabNose.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** The body's section: skirt foot, skirt top, white band's foot; shoulder's foot and top; crown; half width. */
export const BODY = { B: 0.866, A: 0.95, Y: 1.03, S: 3.24, C: 3.72, W: 1.504 } as const;
/** The slanted red shoulder's top edge, [z, y]: the grey roof starts there. */
export const SHOULDER: Pt = [1.115, 3.62];
/** The light band round the bottom ends here. */
export const RED_FOOT = 1.285;
/** Where the face meets the body (the cab door's front edge). */
export const JOIN = 0.7;
/** The coupler's head ahead of the tip. */
export const REACH = 0.3;
/** The windscreen's foot and head, and the top of the red hump rising into it. */
export const SCREEN = { foot: 1.955, head: 3.355, hump: 2.1 } as const;
/** The headlight in the brow. */
export const HEADLIGHT = { y: 3.66, r: 0.118 } as const;
/** The apron's top and foot. */
export const APRON: Pt = [0.863, 0.275];

const PROFILE: Pt[] = [[BODY.B, 0.03], [1.03, 0.02], [1.3, 0.008], [1.75, 0], [1.955, 0.004], [2.6, 0.075], [3.355, 0.165], [3.51, 0.185], [3.6, 0.2], [3.66, 0.225], [3.7, 0.28], [3.715, 0.42], [BODY.C, JOIN]];
const BULGE = 0.06;
/** The front panel's seam: lat by height. */
const SEAM: Pt[] = [[BODY.B, 1.206], [1.955, 1.187], [3.24, 1.072], [3.51, 1.04], [3.6, 0.99], [3.66, 0.72], [3.7, 0.36], [3.715, 0.1], [BODY.C, 0.03]];
/** The body's half width by height, as its section draws it. */
const HALF: Pt[] = [[BODY.B, BODY.W], [BODY.S, BODY.W], [SHOULDER[1], SHOULDER[0]], [3.665, 0.78], [3.707, 0.4], [BODY.C, 0.05]];
const cut = (y: number): number => edgeAt(HALF, y) - edgeAt(SEAM, y);

/** Between the elliptic corner the kit draws and a straight wing: the real one is nearly flat with a soft edge. */
function wing(lat: number, y: number, d: number): number {
  const l = Math.abs(lat), s = edgeAt(SEAM, y), w = edgeAt(HALF, y);
  if (l <= s || w - s < 1e-6) return d;
  const d0 = edgeAt(PROFILE, y) + BULGE, t = Math.min(1, (l - s) / (w - s));
  return 0.35 * d + 0.65 * (d0 + t * Math.max(0, JOIN - 0.02 - d0));
}

const mirror = (half: readonly Pt[]): Pt[] => {
  const out: Pt[] = half.map((p): Pt => [p[0], p[1]]);
  for (let i = half.length - 1; i >= 0; i--) out.push([-half[i]![0], half[i]![1]]);
  return out;
};
/** The glass's right half from the middle of the hump round to the middle of its head, grown by g. */
const glass = (g: number): Pt[] => [
  [0.31, SCREEN.hump - g], [0.36, SCREEN.hump - 0.02 - g], [0.46, SCREEN.foot + 0.025 - g], [0.52, SCREEN.foot - g],
  [1.11 + g, SCREEN.foot - g], [1.15 + g, SCREEN.foot + 0.04 - g], [1.037 + g, SCREEN.head - 0.03 + g], [1.01 + g, SCREEN.head + g],
];
/** The slim joint along the front panel's edge. */
const seam = (s: number): Pt[] => {
  const rows = SEAM.filter((p) => p[0] < 3.55), out: Pt[] = rows.map((p): Pt => [s * p[1], p[0]]);
  for (let i = rows.length - 1; i >= 0; i--) out.push([s * (rows[i]![1] - 0.012), rows[i]![0]]);
  return out;
};
/** A lamp housing, its inner edge slanting out toward its foot. */
const housing = (s: number, g: number): Pt[] => ([[0.7 - g, 1.62 - g], [1.08 + g, 1.62 - g], [1.12 + g, 1.66 - g], [1.12 + g, 1.82 + g], [1.09 + g, 1.848 + g], [0.63 - g, 1.848 + g], [0.62 - g, 1.82]] as Pt[]).map((p): Pt => [s * p[0], p[1]]);

const LAMPS: ReadonlyArray<readonly [number, number, string]> = [[-1.0, 0.105, "lampTail"], [-0.775, 0.1, "lampHead"], [0.775, 0.1, "lampHead"], [1.0, 0.105, "lampTail"]];
const LAMP_Y = 1.733;

const threes = (tris: readonly Pt[], k: number): Pt[] => {
  // long strokes cut across, so that they follow the bowed face
  const out: Pt[] = [];
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const a = tris[i]!, b = tris[i + 1]!, c = tris[i + 2]!;
    if (k < 2) { out.push(a, b, c); continue; }
    const p: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q: Pt = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], r: Pt = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    out.push(a, p, r, p, b, q, r, q, c, p, q, r);
  }
  return out;
};
const fan = (pts: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!); return out; };
const rect = (a: number, b: number, y0: number, y1: number): Pt[] => [[a, y0], [b, y0], [b, y1], [a, y1]];
/** Text centred at lat, its foot at y. */
const word = (text: string, lat: number, y: number, h: number, w: number, stroke: number): Pt[] => { const gap = w * 0.32; return strokeText(text, lat - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, stroke); };

/** The apron: its flat front with the coupler's notch, the plates either side turning back under the body. */
function apron(m: MeshBuilder, X: (d: number) => number): void {
  const [top, foot] = APRON, back = X(1) - X(0);
  const P = (lat: number, y: number, d: number): Vec3 => [X(d), y, lat];
  const panel = (mat: string, pts: Vec3[], depth: number, inward = 0): void => m.slab(mat, pts, [back * depth, 0, -Math.sign(pts[0]![2]) * inward]);
  const d = (y: number): number => 0.045 + (0.05 * (top - y)) / (top - foot);
  m.scope("front", () => {
    m.slab("silver", [P(-0.71, 0.728, d(0.728)), P(0.71, 0.728, d(0.728)), P(0.835, foot, d(foot)), P(-0.835, foot, d(foot))], [back * 0.04, 0, 0]);
    for (const s of [1, -1]) {
      panel("silver", [P(s * 0.71, 0.728, d(0.728)), P(s * 0.835, foot, d(foot)), P(s * 0.824, top, d(top)), P(s * 0.715, top, d(top))], 0.04);
    }
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right plate" : "left plate", () => {
    const a = P(s * 0.832, top, d(top) + 0.003), b = P(s * 0.843, foot, d(foot) + 0.003), c = P(s * 0.912, foot, d(foot) + 0.012), e = P(s * 1.235, top, 0.115);
    const f = P(s * 1.31, 0.785, 0.17), g = P(s * (BODY.W - 0.004), top, JOIN + 0.02);
    for (const t of [[a, b, c], [a, c, e]]) panel("silver", t, 0.035);
    // behind the crease, in the shade
    for (const t of [[e, c, f], [e, f, g], [f, c, g]]) panel("silverLow", t, 0.02, 0.03);
    // the small white plates on its upper edge
    m.slab("white", [P(s * 0.93, 0.79, 0.056), P(s * 1.05, 0.79, 0.064), P(s * 1.05, 0.83, 0.064), P(s * 0.93, 0.83, 0.056)], [back * 0.02, 0, 0]);
  });
}

/** The recess and the Scharfenberg coupler in it, its head on the coupling plane REACH ahead of the tip. */
function coupler(m: MeshBuilder, X: (d: number) => number): void {
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => {
    const [a, b] = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
    m.slab(mat, [[a, y0, z1], [b, y0, z1], [b, y1, z1], [a, y1, z1]], [0, 0, z0 - z1]);
  };
  m.scope("recess", () => {
    // the open box behind the hole in the face: back, roof, floor and cheeks
    box("recess", 0.42, 0.46, 0.64, 1.4, -0.79, 0.79);
    box("recess", 0.022, 0.42, 1.376, 1.4, -0.45, 0.45);
    for (const s of [1, -1]) box("recess", 0.036, 0.42, 1.376, 1.4, Math.min(s * 0.45, s * 0.79), Math.max(s * 0.45, s * 0.79));
    box("recess", 0.1, 0.42, 0.868, 0.89, -0.75, 0.75);
    box("recess", 0.1, 0.42, 0.66, 0.7, -0.79, 0.79);
    // the cheeks' front edges follow the face and the apron leaning away from it
    for (const s of [1, -1]) m.slab("recess", [[X(0.036), 1.376, s * 0.79], [X(0.072), 0.7, s * 0.79], [X(0.42), 0.7, s * 0.79], [X(0.42), 1.376, s * 0.79]], [0, 0, -s * 0.035]);
  });
  m.scope("box", () => {
    box("couplerG", -0.06, 0.4, 0.9, 1.19, -0.46, 0.46);
    box("couplerDark", -0.09, 0.3, 1.19, 1.222, -0.49, 0.49);
    box("couplerDark", -0.08, -0.06, 0.92, 1.17, -0.44, -0.28); box("couplerDark", -0.08, -0.06, 0.92, 1.17, 0.28, 0.44);
    box("couplerDark", -0.12, 0.3, 0.76, 0.8, -0.3, 0.36);
    // the warning triangles
    for (const s of [1, -1]) m.slab("yellow", [[X(-0.082), 0.99, s * 0.36 - 0.045], [X(-0.082), 0.99, s * 0.36 + 0.045], [X(-0.082), 1.075, s * 0.36]], [X(0.004) - X(0), 0, 0]);
  });
  m.scope("head", () => {
    const at = (mat: string, z: number, y: number, r0: number, d0: number, r1: number, d1: number, n = 12): void => m.sweep(mat, "x", ngon(n, r0, Math.PI / n, z, y), X(d0), ngon(n, r1, Math.PI / n, z, y), X(d1));
    at("couplerG", 0, 1.04, 0.13, 0.2, 0.13, -0.1);
    // its round face plate, the cone on the viewer's left, the cup on the right
    at("steelLight", 0, 1.045, 0.165, -0.1, 0.16, -0.2, 14);
    at("steelLight", 0.075, 1.05, 0.075, -0.2, 0.045, -REACH);
    at("couplerDark", -0.085, 1.05, 0.082, -0.2, 0.08, -0.215);
    at("steelLight", -0.085, 1.05, 0.03, -0.2, 0.025, -0.235, 6);
    // the uncoupling lever hanging from it
    m.rod("couplerDark", [X(-0.16), 0.9, 0.02], [X(-0.2), 0.7, -0.07], 0.022, 6);
    m.rod("couplerDark", [X(-0.2), 0.7, -0.07], [X(-0.17), 0.53, -0.1], 0.018, 6);
    m.rod("couplerDark", [X(-0.17), 0.53, -0.1], [X(-0.2), 0.42, -0.17], 0.018, 6);
  });
}

/** The headlight standing in the brow, its red hood running back into the roof, and the horn beside it. */
function headlight(m: MeshBuilder, X: (d: number) => number): void {
  const { y, r } = HEADLIGHT, n = 16;
  const ring = (rr: number, yy: number): [number, number][] => ngon(n, rr, Math.PI / n, 0, yy);
  m.scope("hood", () => {
    // flaring out into the brow either side
    m.sweep("body", "x", [[-0.27, 3.62], [0.27, 3.62], [0.11, 3.765], [-0.11, 3.765]], X(0.24), [[-0.16, 3.62], [0.16, 3.62], [0.07, 3.72], [-0.07, 3.72]], X(0.85));
    m.sweep("body", "x", ring(r + 0.028, y), X(0.16), ring(r + 0.028, y), X(0.36), true);
    m.sweep("body", "x", ring(r + 0.028, y), X(0.36), ring(0.06, y), X(0.85), false);
  });
  m.scope("rim", () => m.sweep("couplerDark", "x", ring(r, y), X(0.17), ring(r, y), X(0.145), true));
  m.scope("lens", () => m.sweep("lampHead", "x", ring(r * 0.86, y), X(0.15), ring(r * 0.78, y), X(0.125), true));
  m.scope("aerial", () => m.loft("white", ngon(8, 0.045, 0, X(0.95), 0), 3.7, ngon(8, 0.012, 0, X(0.97), 0), 3.84));
}

function fittings(m: MeshBuilder, n: CabNose, sign: string, place: string, line: string): void {
  const e = n.s.e, X = (d: number): number => e * (n.s.xTip - d);
  m.scope("apron", () => apron(m, X));
  m.scope("coupler", () => coupler(m, X));
  m.scope("headlight", () => headlight(m, X));
  const disc = (r: number, k: number): Pt[] => ngon(k, r, Math.PI / k).map((p): Pt => [p[0], p[1]]);
  m.scope("horn", () => { n.plate("couplerDark", -0.345, 3.53, disc(0.078, 12), 0.008, 0.02); n.plate("redDark", -0.345, 3.53, disc(0.058, 12), 0.011, 0.002); });
  m.scope("lamps", () => {
    for (const [lat, r, lens] of LAMPS) {
      n.plate("steelLight", lat, LAMP_Y, disc(r, 14), 0.014, 0.03);
      // a clear lens each; the outer one shines red at the tail
      const tail = lens === "lampTail";
      n.plate(tail ? "lampClear" : lens, lat, LAMP_Y, disc(r * 0.84, 14), 0.02, 0.005);
      n.plate(tail ? lens : "lampCore", lat, LAMP_Y, disc(r * (tail ? 0.6 : 0.36), 12), 0.024, 0.003);
    }
  });
  m.scope("display", () => {
    n.decal("signLit", threes(threes(fan(rect(-0.61, -0.32, 3.09, 3.285)), 2), 2), 0.004);
    n.decal("signLit", threes(threes(fan(rect(-0.18, 0.71, 3.09, 3.285)), 2), 2), 0.004);
    n.decal(line, threes(fan([[-0.545, 3.115], [-0.385, 3.115], [-0.35, 3.145], [-0.335, 3.1875], [-0.35, 3.23], [-0.385, 3.26], [-0.545, 3.26], [-0.58, 3.23], [-0.595, 3.1875], [-0.58, 3.145]]), 1), 0.007);
    n.decal("signLit", word(sign, -0.465, 3.142, 0.09, 0.056, 0.016), 0.01);
    n.decal("numInk", word(place, 0.265, 3.13, 0.12, 0.066, 0.018), 0.01);
  });
  m.scope("wipers", () => {
    // parked on the viewer's left half: the blade upright, its two arms slanting to the hump
    const w = 0.011;
    const bar = (a: Pt, b: Pt, t: number): Pt[] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (-(b[1] - a[1]) / l) * t, v = ((b[0] - a[0]) / l) * t; return [[a[0] - u, a[1] - v], [a[0] + u, a[1] + v], [b[0] + u, b[1] + v], [b[0] - u, b[1] - v]]; };
    for (const q of [bar([-0.6, 2.0], [-0.68, 2.9], w), bar([-0.36, 2.09], [-0.63, 2.42], w), bar([-0.42, 2.06], [-0.65, 2.36], w)]) n.decal("couplerDark", threes(fan(q), 2), 0.02);
  });
  m.scope("mark", () => {
    // the DB emblem: red frame and letters on white, a white line round it
    const plaque = (hw: number, hh: number, r: number): Pt[] => {
      const out: Pt[] = [];
      for (const [cx, cy, a0] of [[hw - r, hh - r, 0], [r - hw, hh - r, 1], [r - hw, r - hh, 2], [hw - r, r - hh, 3]]) for (let k = 0; k <= 2; k++) { const a = ((a0! + k / 2) * Math.PI) / 2; out.push([cx! + r * Math.cos(a), 1.755 + cy! + r * Math.sin(a)]); }
      return out;
    };
    const q = n.frameAt(0, 1.755);
    const flat = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((t): Vec3 => { const v = t[1] - 1.755; return [q.p[0] + q.n[0] * proud + q.t[0] * t[0] + q.b[0] * v, q.p[1] + q.n[1] * proud + q.t[1] * t[0] + q.b[1] * v, q.p[2] + q.n[2] * proud + q.t[2] * t[0] + q.b[2] * v]; }), q.n);
    flat("white", fan(plaque(0.212, 0.162, 0.045)), 0.004);
    flat("body", fan(plaque(0.2, 0.15, 0.036)), 0.0065);
    flat("white", fan(plaque(0.176, 0.126, 0.018)), 0.009);
    // the letters whole with their counters laid on them
    const yb = 1.665, yt = 1.845, ym = 1.758;
    flat("body", fan([[-0.15, yb], [-0.075, yb], [-0.035, yb + 0.02], [-0.016, yb + 0.055], [-0.016, yt - 0.055], [-0.035, yt - 0.02], [-0.075, yt], [-0.15, yt]]), 0.0115);
    flat("white", fan([[-0.112, yb + 0.032], [-0.08, yb + 0.032], [-0.055, yb + 0.06], [-0.055, yt - 0.06], [-0.08, yt - 0.032], [-0.112, yt - 0.032]]), 0.014);
    flat("body", fan([[0.014, yb], [0.11, yb], [0.14, yb + 0.018], [0.152, yb + 0.048], [0.146, yb + 0.078], [0.124, ym], [0.014, ym]]), 0.0115);
    flat("body", fan([[0.014, ym], [0.124, ym], [0.142, ym + 0.022], [0.144, yt - 0.036], [0.13, yt - 0.012], [0.105, yt], [0.014, yt]]), 0.0115);
    flat("white", fan([[0.052, yb + 0.03], [0.095, yb + 0.03], [0.111, yb + 0.048], [0.095, ym - 0.018], [0.052, ym - 0.018]]), 0.014);
    flat("white", fan([[0.052, ym + 0.014], [0.09, ym + 0.014], [0.104, ym + 0.036], [0.09, yt - 0.03], [0.052, yt - 0.03]]), 0.014);
    // "Partner im HVV", its line sweeping under the letters
    n.decal("white", word("HVV", 0.985, 1.478, 0.08, 0.062, 0.018).map((p): Pt => [p[0] + (p[1] - 1.478) * 0.3, p[1]]), 0.006);
    n.decal("white", fan([[0.71, 1.462], [1.1, 1.462], [1.1, 1.47], [0.71, 1.476]]), 0.006);
    n.decal("white", fan([[0.71, 1.495], [0.85, 1.495], [0.85, 1.515], [0.71, 1.515]]), 0.006);
  });
}

/** The face with its running number and the train's destination, both photographed, and the line's colour. */
export function db474Face(number = "4554", place = "Poppenb.", sign = "S 1", line = "signGreen"): SeriesCabFace {
  const ys = [BODY.B, 1.03, RED_FOOT, 1.374, 1.6, 1.755, SCREEN.foot, SCREEN.hump, 2.6, 3.24, 3.3, SCREEN.head, 3.43, 3.51, 3.6, 3.66, 3.7, 3.715, BODY.C];
  return {
    dJoin: JOIN, dSide: JOIN - 0.01, reach: REACH, first: 2.9, roofFrom: BODY.C + 1, bulge: BULGE, tolerance: 0.012, cols: [3, 4, 1, 1],
    profile: PROFILE, rows: ys,
    corner: ys.map((y): Pt => [y, Math.max(0.02, cut(y))]),
    cornerDepth: ys.map((y): Pt => [y, Math.max(0.01, JOIN - 0.02 - BULGE - edgeAt(PROFILE, y))]),
    reshape: wing,
    bands: () => [[0, BODY.Y, "skirtG"], [BODY.Y, RED_FOOT, "stripe"], [RED_FOOT, 9, "body"]],
    wrap: true,
    fields: [
      { mat: "seal", pts: mirror(glass(0.028)) }, { mat: "cabGlass", pts: mirror(glass(0)) },
      // the grey desk behind the glass
      { mat: "deskGlass", pts: mirror([[0.33, SCREEN.hump + 0.13], [0.5, SCREEN.hump + 0.12], [0.8, SCREEN.hump + 0.04], [0.86, SCREEN.foot + 0.005], [0.5, SCREEN.foot + 0.005], [0.45, SCREEN.foot + 0.03], [0.36, SCREEN.hump - 0.02], [0.31, SCREEN.hump]]) },
      ...[1, -1].map((s) => ({ mat: "lampBox", pts: housing(s, 0) })),
      // the front panel's seams
      ...[1, -1].map((s) => ({ mat: "seam", pts: seam(s) })),
      { mat: "seam", pts: [[-1.04, 3.392], [1.04, 3.392], [1.04, 3.4], [-1.04, 3.4]] },
      { mat: "__hole__", pts: [[-0.75, 1.374], [0.75, 1.374], [0.715, BODY.B - 0.01], [-0.715, BODY.B - 0.01]] },
    ],
    panes: [],
    lodGlass: { hw: 1.08, y: [SCREEN.foot + 0.06, SCREEN.head] },
    texts: [{ text: number, lat: -1.09, y: 1.08, h: 0.045, mat: "numInk" }],
    fittings: (m, n) => fittings(m, n, sign, place, line),
  };
}
