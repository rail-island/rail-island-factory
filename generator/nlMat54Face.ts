// The cab end of the NS Mat '54 (nlMat54.ts), the "Hondekop": the broad blunt bonnet nearly as wide as the body,
// upright to the headlights and rounding over to the foot of the raked windscreen, three front panes and a slanted
// side window under the roof's edge, which dips down ahead of the cab's door, and the dark chin with its wide
// opening round the Scharfenberg coupler.
//
// Measured on the photographs in assets/ns-mat54/ (SOURCES.md): the side-on BDk of 790 (HUA-151720), whose nose on the
// centre line stands 1.4 m farther from the camera than its side (the depths are corrected for that), the head-on
// HUA-171803, the plan from a camera fitted to 766's sill. Lateral positions (viewer's right positive) and heights
// over the rail in m, d behind the tip (the bonnet's front).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { lerp, rounded, skin } from "./nlMat46Face.ts";

/** Where the face meets the body behind the tip, just ahead of the cab's door. */
export const JOIN = 2.9;
/** The coupling plane ahead of the tip, the coupler's centre. */
export const REACH = 0.3;
export const COUPLER_Y = 0.62;
/** The body's half width, its side's lean, the sill, the shoulder (the roof's edge) and the crown. */
export const HALF_W = 1.4;
export const LEAN = 0.98;
export const FOOT = 0.855;
export const SHOULDER = 3.2;
export const CROWN = 3.8;

/** The windscreen's foot and head on the centre line. */
export const SCREEN_Y = [2.79, 3.3] as const;
/** The centre line, [y, d]. */
export const PROFILE: Pt[] = [
  [FOOT, 0.02], [1.0, 0], [1.61, 0], [1.9, 0.05], [2.1, 0.13], [2.27, 0.25], [2.45, 0.45], [2.57, 0.67], [2.66, 0.92], [2.735, 1.28], [SCREEN_Y[0], 1.66],
  [SCREEN_Y[1], 2.07], [3.48, 2.24], [3.62, 2.44], [3.72, 2.64], [CROWN, JOIN],
];
/** The body's half width at height y. */
function halfAt(y: number): number {
  const w = HALF_W * LEAN;
  if (y > SHOULDER) { const v = Math.min(1, (y - SHOULDER) / (CROWN - SHOULDER)); return w * Math.sqrt(1 - v * v); }
  return HALF_W + ((Math.max(0.95, y) - 0.95) / (SHOULDER - 0.95)) * (w - HALF_W);
}
/** How far back the plan has come at the share q of the half width: 0 on the centre line, 1 at the side. A full, blunt superellipse. */
export const sweepBack = (q: number): number => 1 - (1 - Math.min(1, Math.max(0, q)) ** 3.2) ** (1 / 3.2);
/** The bonnet's top and the panes hang lower toward the sides. */
const droop = (q: number, y: number): number => 0.34 * q ** 5 * Math.max(0, Math.min(1, (3.5 - y) / 0.9));
/** The nose's depth behind the tip at a lateral position and height. */
export function depthAt(lat: number, y: number): number {
  const q = Math.min(1, Math.abs(lat) / Math.max(0.05, halfAt(y))), p = lerp(PROFILE, y + droop(q, y));
  return Math.min(JOIN, p + (JOIN - p) * sweepBack(q));
}
/** The half width of the nose where its skin stands d behind the tip at height y. */
export function latAt(d: number, y: number): number {
  let a = 0, b = halfAt(y);
  if (depthAt(b, y) < d) return b;
  for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (depthAt(c, y) < d) a = c; else b = c; }
  return (a + b) / 2;
}

// ---------------------------------------------------------------------------
// the panes

/** The front panes' glass, [lat, y] counter-clockwise: the centre one and the viewer's right one. */
export const CENTRE_PANE: Pt[] = [[-0.45, 2.85], [0.45, 2.85], [0.47, 3.25], [-0.47, 3.25]];
export const SIDE_PANE: Pt[] = [[0.64, 2.84], [1.1, 2.755], [1.08, 3.14], [0.65, 3.235]];
/** The cab's side window, [d, y]: raked like the windscreen, its foot falling and its head falling back. */
export const SIDE_WINDOW: Pt[] = [[2.06, 2.73], [2.4, 2.54], [2.66, 3.0], [2.36, 3.13]];
const mirror = (p: readonly Pt[]): Pt[] => p.map(([u, y]): Pt => [-u, y]).reverse();
/** A convex counter-clockwise outline moved outward by t. */
export function grown(p: readonly Pt[], t: number): Pt[] {
  const n = p.length, off = p.map((a, i): [number, number, number] => { const b = p[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l; return [nx, ny, nx * a[0] + ny * a[1] + t]; });
  return off.map((e, i): Pt => { const f = off[(i + n - 1) % n]!, k = f[0] * e[1] - f[1] * e[0]; return [(f[2] * e[1] - f[1] * e[2]) / k, (f[0] * e[2] - f[2] * e[0]) / k]; });
}
const field = (mat: string, p: readonly Pt[], r: number, k = 2): { mat: string; pts: Pt[] } => ({ mat, pts: rounded(p, r, k) });
const inPoly = (x: number, y: number, p: readonly Pt[]): boolean => {
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false; }
  return true;
};
const spanY = (p: readonly Pt[]): readonly [number, number] => [Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];

/** The roof's lower edge over the cab, by d: over the front panes, then down behind the side window to the door's front edge. */
const EAVES: Pt[] = [[2.09, 3.345], [2.4, 3.235], [2.66, 3.09], [2.84, 2.96]];
const eaves = (d: number): number => lerp(EAVES, d);

function noseLayers(museum: boolean): NoseLayer[] {
  const side3 = (mat: string, name: string, t: number, r: number): NoseLayer => {
    const p = rounded(t ? grown(SIDE_WINDOW, t) : SIDE_WINDOW, r);
    return { mat, name, where: { y: spanY(p) }, inside: (q: NoseQuery) => Math.abs(q.lat) > 0.9 && inPoly(q.d, q.y, p) };
  };
  const roof = (mat: string, name: string, t: number): NoseLayer => ({ mat, name, where: { y: [2.9 - t, CROWN] }, inside: (q: NoseQuery) => q.y >= eaves(q.d) - t });
  return [
    ...(museum ? [roof("cream", "eaves line", 0.028)] : []), roof("roofG", "cab roof", 0),
    side3("paneRim", "side window rim", 0.045, 0.085), side3("cabGlass", "side window", 0, 0.05),
  ];
}

// ---------------------------------------------------------------------------
// what stands on the face

const disc = (r: number, k: number): Pt[] => Array.from({ length: k }, (_, j): Pt => [r * Math.cos((2 * Math.PI * j) / k), r * Math.sin((2 * Math.PI * j) / k)]);
/** The headlights in their round housings, the upper one on the bonnet, the marker lamps on the roof's edge. */
export const HEADLAMP = { lat: 0.7, y: 1.4, r: 0.2, d: -0.1 };
export const TOP_LAMP = { y: 2.17, r: 0.078, d: 0.05 };
export const MARKER = { lat: 0.42, y: 3.5, r: 0.105, d: 1.99 };
/** The oval horn plate between the headlights, wider at its foot. */
export const PLATE = { y: [1.12, 1.69] as const, r: [0.185, 0.15] as const };
const plateOutline = (g: number): Pt[] => {
  const [y0, y1] = PLATE.y, [r0, r1] = PLATE.r, out: Pt[] = [], k = 6;
  for (let i = 0; i <= k; i++) { const a = -Math.PI + (Math.PI * i) / k; out.push([(r0 + g) * Math.cos(a), y0 + r0 + (r0 + g) * Math.sin(a)]); }
  for (let i = 0; i <= k; i++) { const a = (Math.PI * i) / k; out.push([(r1 + g) * Math.cos(a), y1 - r1 + (r1 + g) * Math.sin(a)]); }
  return out;
};
const MID_Y = 1.4;

function faceFittings(m: MeshBuilder, n: CabNose, museum: boolean, number: string): void {
  const e = n.s.e, X = (d: number): number => e * (n.s.xTip - d), Z = (lat: number): number => -e * lat;
  /** A round body along the car's axis from d0 to d1, its radius and centre height at both. */
  const drum = (mat: string, lat: number, k: number, d0: number, y0: number, r0: number, d1: number, y1: number, r1: number): void =>
    m.sweep(mat, "x", ngon(k, r0, Math.PI / k, Z(lat), y0), X(d0), ngon(k, r1, Math.PI / k, Z(lat), y1), X(d1));
  /** A flat round face at d, seen from ahead. */
  const cap = (mat: string, lat: number, k: number, d: number, y: number, r: number): void => {
    const p = ngon(k, r, Math.PI / k, Z(lat), y), t: Vec3[] = [];
    for (let i = 1; i + 1 < k; i++) for (const q of [p[0]!, p[i]!, p[i + 1]!]) t.push([X(d), q[1], q[0]]);
    m.facets(mat, t, [e, 0, 0]);
  };
  const out = (lat: number, y: number, k: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * k, f.p[1] + f.n[1] * k, f.p[2] + f.n[2] * k]; };
  const line = (mat: string, pts: readonly Vec3[], r: number, k = 5): void => { for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, r, k); };
  m.scope("headlamps", () => {
    for (const s of [1, -1]) {
      const { lat, y, r, d } = HEADLAMP, l = s * lat;
      drum("lampFairing", l, 16, d + 0.05, y, r - 0.008, 0.42, y, r + 0.035);
      drum("lampRim", l, 16, d, y, r, d + 0.05, y, r);
      cap("recess", l, 14, d - 0.005, y, r - 0.04);
      cap("lampRing", l, 14, d - 0.01, y, r - 0.068);
      cap("lampHead", l, 14, d - 0.015, y, r - 0.082);
    }
  });
  m.scope("upper headlight", () => {
    const { y, r, d } = TOP_LAMP;
    drum("lampRing", 0, 12, d, y, r, 0.34, y, r);
    cap("lampHead", 0, 12, d - 0.006, y, r - 0.02);
  });
  m.scope("marker lamps", () => {
    for (const s of [1, -1]) {
      const { lat, y, r, d } = MARKER;
      drum("lampRim2", s * lat, 10, d - 0.02, y, r, d + 0.02, y, r);
      drum("roofG", s * lat, 10, d + 0.02, y, r, d + 0.3, y, r);
      drum("roofG", s * lat, 10, d + 0.3, y, r, d + 0.62, y + 0.07, r * 0.55);
      cap("lampTail", s * lat, 10, d - 0.026, y, r - 0.022);
    }
  });
  m.scope("horn plate", () => {
    const at = (p: readonly Pt[]): Pt[] => p.map(([u, y]): Pt => [u, y - MID_Y]);
    n.plate("plateRim", 0, MID_Y, at(plateOutline(0)), 0.06, 0.12);
    n.plate("plate", 0, MID_Y, at(plateOutline(-0.018)), 0.072, 0.03);
    const [yl, yu] = [PLATE.y[0] + PLATE.r[0], PLATE.y[1] - PLATE.r[1]];
    const ref = { lat: 0, y: MID_Y };
    n.plate("recess", 0, yl, disc(0.128, 14), 0.078, 0.02, ref);
    n.plate("recess", 0, yu, disc(0.1, 12), 0.078, 0.02, ref);
    const text = (t: string, y: number, h: number, w: number, st: number, mat: string): void => {
      const g = w * 0.22, tris = strokeText(t, -strokeWidth(t, w, g) / 2, -h / 2, h, w, g, false, st);
      for (let i = 0; i < tris.length; i += 3) {
        const x = X(-0.0795), a = tris.slice(i, i + 3).map(([u, v]): Vec3 => [x, y + v, Z(u)]);
        m.facets(mat, a, [e, 0, 0]);
      }
    };
    // the ring with the letters NS over the horn's grille, which carries the number on the green unit
    text("NS", yu, 0.105, 0.06, 0.013, "plateInk");
    if (museum) text(number, yl, 0.125, 0.068, 0.017, "plateInk");
    else for (const v of [-0.075, -0.045, -0.015, 0.015, 0.045, 0.075]) {
      const w = Math.sqrt(0.118 ** 2 - v * v);
      block(m, "grille", Math.min(X(-0.079), X(-0.083)), Math.max(X(-0.079), X(-0.083)), yl + v - 0.005, yl + v + 0.005, -w, w);
    }
    // the lifting eye under the plate
    m.sweep("lampRing", "x", [[-0.014, 0.95], [0.014, 0.95], [0.014, 1.1], [-0.014, 1.1]], X(0.04), [[-0.014, 0.95], [0.014, 0.95], [0.014, 1.1], [-0.014, 1.1]], X(-0.035));
  });
  if (!museum) m.scope("intercity emblem", () => {
    // two arrows passing each other in a ring
    const y = 1.9, ring: Pt[] = [], k = 20, r = 0.165;
    for (let i = 0; i < k; i++) {
      const a = (2 * Math.PI * i) / k, b = (2 * Math.PI * (i + 1)) / k, p = (t: number, q: number): Pt => [q * Math.cos(t), y + q * Math.sin(t)];
      ring.push(p(a, r), p(b, r), p(b, r - 0.018), p(a, r), p(b, r - 0.018), p(a, r - 0.018));
    }
    n.decal("logo", ring, 0.007);
    const arrow: Pt[] = [];
    for (const s of [1, -1]) {
      const q = (u: number, v: number): Pt => [s * u, y + s * v];
      arrow.push(q(-0.12, 0.025), q(0.085, 0.025), q(0.085, 0.05), q(-0.12, 0.025), q(0.085, 0.05), q(-0.12, 0.05));
      arrow.push(q(0.055, 0.0375), q(0.02, 0.095), q(0.06, 0.095), q(0.055, 0.0375), q(0.06, 0.095), q(0.115, 0.0375));
      arrow.push(q(0.055, 0.0375), q(0.115, 0.0375), q(0.09, 0.005), q(0.055, 0.0375), q(0.09, 0.005), q(0.04, 0.005));
    }
    n.decal("logo", arrow, 0.007);
  });
  m.scope("rain gutters", () => {
    // from the windscreen's foot out under the side window and down the cab's side
    for (const s of [1, -1]) {
      const pts: Vec3[] = [out(s * 0.7, 2.725, 0.03), out(s * 0.95, 2.695, 0.03), out(s * 1.12, 2.63, 0.025)];
      for (const [d, y] of [[2.2, 2.5], [2.33, 2.41], [2.35, 2.32], [2.35, 2.1]] as const) pts.push(out(s * latAt(d, y), y, 0.025));
      line("gutter", pts, 0.012, 4);
    }
  });
  m.scope("wipers", () => {
    const [p, q] = [out(-0.02, 3.4, 0.05), out(0.36, 2.98, 0.055)];
    line("lampRing", [p, q], 0.009);
    line("rubber", [out(0.18, 3.18, 0.035), out(0.42, 2.92, 0.035)], 0.011);
    m.rod("rubber", out(-0.02, 3.4, -0.02), p, 0.028, 6);
    for (const s of [1, -1]) {
      line("rubber", [out(s * 1.13, 2.74, 0.02), out(s * 1.065, 2.9, 0.045), out(s * 1.045, 3.1, 0.035)], 0.011);
      line("lampRing", [out(s * 1.135, 2.72, 0.03), out(s * 1.09, 2.85, 0.045)], 0.01);
    }
  });
  m.scope("battery boxes", () => {
    // the rounded sheet-metal box on the cab's side ahead of the door
    for (const s of [1, -1]) {
      const [a, b] = [Math.min(X(2.37), X(2.87)), Math.max(X(2.37), X(2.87))], p = rounded([[a, 1.82], [b, 1.82], [b, 2.3], [a, 2.3]], 0.06, 1);
      extrude(m, "boxPaint", "z", p, side(s, 1.3, 1.462));
      extrude(m, "boxPaint", "z", rounded([[a + 0.025, 1.845], [b - 0.025, 1.845], [b - 0.025, 2.275], [a + 0.025, 2.275]], 0.05, 1), side(s, 1.462, 1.475));
    }
  });
  if (museum) m.scope("ladders", () => {
    // a tubular ladder up each side of the bonnet, its rails bent over at the top
    for (const s of [1, -1]) {
      const at = (d: number, y: number, k: number): Vec3 => { const f = n.frameAt(s * latAt(d, Math.max(FOOT + 0.02, y)), Math.max(FOOT + 0.02, y)); return [X(d) + f.n[0] * k * 0.4, y, f.p[2] + Math.sign(f.p[2]) * k]; };
      const D = [0.76, 1.12] as const;
      for (const d of D) line("ladder", [at(d, 0.42, 0.1), at(d, 1.3, 0.12), at(d, 2.2, 0.14), at(d + 0.05, 2.4, 0.1), at(d + 0.08, 2.42, -0.01)], 0.017, 4);
      line("ladder", [at(D[0], 0.42, 0.1), at((D[0] + D[1]) / 2, 0.38, 0.1), at(D[1], 0.42, 0.1)], 0.017, 4);
      for (const y of [0.75, 1.16, 1.57, 1.98]) m.rod("ladder", at(D[0], y, 0.115), at(D[1], y, 0.115), 0.014, 4);
      for (const y of [1.0]) for (const d of D) m.rod("ladder", at(d, y, 0.12), at(d, y, -0.01), 0.012, 4);
    }
  });
}

/** The green unit's band through the headlights, tapering back to a point ahead of the cab's door, [y, d]. */
export const MOUSTACHE: { front: Pt[]; back: Pt[] } = { front: [[1.19, -9], [1.61, -9]], back: [[1.19, 0.62], [1.3, 0.95], [1.45, 1.55], [1.61, 2.45]] };
/** The yellow unit's grey band with its round ends, its half length and heights. */
export const GREY_BAND = { hw: 1.12, y: [1.18, 1.62] as const };

const ROWS = [...new Set([...PROFILE.map(([y]) => y), 2.88, 3.04, SHOULDER])].sort((a, b) => a - b);

/** The face of the green museum unit (`museum`) or of the yellow one. */
export function mat54Face(museum: boolean, number: string): SeriesCabFace {
  const rim = (p: Pt[]): Array<{ mat: string; pts: Pt[] }> => [field("paneRim", grown(p, 0.045), 0.08), field("cabGlass", p, 0.045)];
  return {
    dJoin: JOIN, dSide: JOIN - 0.03, reach: REACH, first: 3.2, roofFrom: 3.35, tolerance: 0.06, cols: [1, 8, 1, 1], wrap: true,
    profile: PROFILE,
    // one arc from the centre line to the side; its depth comes from `reshape`
    corner: [[FOOT, 9], [CROWN, 9]], cornerDepth: PROFILE.map(([y, d]): Pt => [y, Math.max(0.02, JOIN - d)]),
    reshape: (lat, y) => depthAt(lat, y),
    rows: ROWS,
    bands: (l) => l.front ?? l.bands,
    fields: [...rim(CENTRE_PANE), ...rim(SIDE_PANE), ...rim(mirror(SIDE_PANE))],
    layers: noseLayers(museum),
    panes: [],
    lodGlass: { hw: 1.12, y: [2.82, 3.24] },
    // from afar: the bonnet's upright front, its top, the windscreen and the cap, blunt in plan
    lod: { profile: [[FOOT, 0.1], [1.95, 0.2], [2.735, 1.45], [CROWN, 2.75]], corner: [[FOOT, 0.1], [CROWN, 0.1]], cornerDepth: [[FOOT, 0.1], [CROWN, 0.1]], rows: [FOOT, 1.95, 2.735, CROWN] },
    fittings: (m, n) => faceFittings(m, n, museum, number),
  };
}

// ---------------------------------------------------------------------------
// the chin under the bonnet and the coupler in it

/** The chin by height: how far its front stands behind the bonnet's, its half width, where its side ends over the bogie (d behind the tip). */
const CHIN: ReadonlyArray<readonly [number, number, number, number]> = [
  [FOOT, 0.03, 1.385, 2.15], [0.82, 0.035, 1.383, 1.8], [0.76, 0.045, 1.375, 1.56], [0.7, 0.06, 1.355, 1.42], [0.58, 0.09, 1.29, 1.25], [0.45, 0.14, 1.19, 1.13], [0.32, 0.22, 1.06, 1.06], [0.22, 0.31, 0.95, 1.03],
];
/** The opening's half width by height, from the second row to the seventh. */
const OPENING: Pt[] = [[0.32, 0.72], [0.45, 0.8], [0.58, 0.85], [0.7, 0.85], [0.76, 0.7]];

/** The chin's plan at row i for the share v: 0 on the centre line, 0.5 the opening's edge, 1 the side's end. */
function chinAt(i: number, v: number): Pt {
  const [y, back, hw, end] = CHIN[i]!, t = Math.min(0.999, (end - back) / (JOIN - back));
  const qe = (1 - (1 - t) ** 3.2) ** (1 / 3.2), o = Math.min(0.9, lerp(OPENING, y) / hw);
  const q = v <= 0.5 ? (v / 0.5) * o : Math.sin(Math.asin(o) + ((v - 0.5) / 0.5) * (Math.asin(qe) - Math.asin(o)));
  return [back + (JOIN - back) * sweepBack(q), hw * q];
}
/** Draws the chin, X the map from d behind the tip to model x. */
export function chin(m: MeshBuilder, X: (d: number) => number): void {
  const from = (p: Vec3): Vec3 => [X(2.2), Math.max(0.75, p[1]), 0];
  const V = [0.5, 0.6, 0.7, 0.8, 0.9, 1];
  const pts = (i: number, vs: readonly number[], s: number): Vec3[] => vs.map((v): Vec3 => { const [d, z] = chinAt(i, v); return [X(d), CHIN[i]![0], s * z]; });
  const all = CHIN.map((_, i) => i), last = CHIN.length - 1;
  m.scope("chin", () => {
    for (const s of [1, -1]) skin(m, "chinG", all.map((i) => pts(i, V, s)), from);
    const across = (i: number): Vec3[] => [-0.5, -0.25, 0, 0.25, 0.5].map((v): Vec3 => { const [d, z] = chinAt(i, Math.abs(v)); return [X(d), CHIN[i]![0], Math.sign(v) * z]; });
    skin(m, "chinG", [across(0), across(1), across(2)], from);
    skin(m, "chinG", [across(last - 1), across(last)], from);
  });
  m.scope("chin floor", () => {
    const low = pts(last, [0, 0.25, 0.5, 0.6, 0.7, 0.8, 0.9, 1], 1), y = CHIN[last]![0];
    skin(m, "chinG", [low, low.map((p): Vec3 => [p[0], y, -p[2]])], (p) => [p[0], y + 1, p[2]]);
    skin(m, "recess", [low, low.map((p): Vec3 => [p[0], y, -p[2]])].map((r) => r.map((p): Vec3 => [p[0], y + 0.006, p[2]])), (p) => [p[0], y - 1, p[2]]);
  });
  m.scope("chin inside", () => {
    // its dark inner side, seen through the opening and from behind the wheels
    for (const s of [1, -1]) skin(m, "recess", all.map((i) => pts(i, [0.5, 0.75, 1], s).map((p): Vec3 => [p[0] + (X(1) - X(0)) * 0.012, p[1] + 0.004, p[2] * 0.985])), (p) => [2 * p[0] - X(2.2), p[1], 2 * p[2]]);
    block(m, "recess", Math.min(X(1.0), X(1.04)), Math.max(X(1.0), X(1.04)), 0.222, FOOT - 0.004, -1.0, 1.0);
    for (const s of [1, -1]) block(m, "under", Math.min(X(0.6), X(1.0)), Math.max(X(0.6), X(1.0)), 0.5, 0.74, ...side(s, 0.36, 0.62));
  });
}

/** The Scharfenberg coupler: the black drum with its warning over it, the red head with its cone, the levers and hoses, the draw bar. */
export function coupler(m: MeshBuilder, X: (d: number) => number): void {
  const e = Math.sign(X(0) - X(1)), H = COUPLER_Y - 0.08;
  const along = (mat: string, r0: Ring, d0: number, r1: Ring, d1: number): void => m.sweep(mat, "x", r0, X(d0), r1, X(d1));
  const box = (hw: number, y0: number, y1: number, r: number): Ring => rounded([[-hw, y0], [hw, y0], [hw, y1], [-hw, y1]], r);
  m.scope("draw bar", () => along("couplerDark", ngon(8, 0.085, 0, 0, H), 1.0, ngon(8, 0.085, 0, 0, H), 0.1));
  m.scope("head", () => {
    along("couplerRed", box(0.27, H - 0.18, H + 0.18, 0.03), 0.12, box(0.27, H - 0.18, H + 0.18, 0.03), -0.14);
    const cz = e * 0.09;
    along("couplerRed", ngon(12, 0.135, 0, cz, H), -0.14, ngon(12, 0.125, 0, cz, H), -0.2);
    along("couplerRed", ngon(12, 0.125, 0, cz, H), -0.2, ngon(12, 0.06, 0, cz, H), -REACH);
    along("couplerDark", ngon(12, 0.09, 0, -e * 0.13, H + 0.02), -0.14, ngon(12, 0.09, 0, -e * 0.13, H + 0.02), -0.146);
    m.rod("couplerRed", [X(-0.16), H - 0.09, -e * 0.2], [X(-0.16), H + 0.12, -e * 0.2], 0.014, 5);
    // the uncoupling hook and its handle under the head
    along("couplerRed", box(0.07, H - 0.31, H - 0.18, 0.02), 0, box(0.07, H - 0.31, H - 0.18, 0.02), -0.16);
    m.rod("couplerPale", [X(-0.08), H - 0.27, -e * 0.05], [X(-0.16), H - 0.36, -e * 0.34], 0.018, 6);
  });
  m.scope("jumper drum", () => {
    // the electric coupler's roll-over cover between its two levers
    const y = H + 0.275, r = ngon(10, 0.075, Math.PI / 10, X(-0.06), y);
    m.sweep("couplerDark", "z", r, -0.29, r, 0.29);
    for (const v of [-0.022, 0.022]) block(m, "couplerPale", Math.min(X(-0.135), X(-0.139)), Math.max(X(-0.135), X(-0.139)), y + v - 0.009, y + v + 0.009, -0.23, 0.23);
    for (const s of [1, -1]) block(m, "couplerGrey", Math.min(X(0.02), X(-0.1)), Math.max(X(0.02), X(-0.1)), H - 0.14, y + 0.08, ...side(s, 0.3, 0.335));
  });
  m.scope("hoses", () => {
    for (const s of [1, -1]) {
      const h: Vec3[] = [[0.08, 0.72, 0.36], [-0.04, 0.6, 0.39], [-0.06, 0.4, 0.4], [0.02, 0.24, 0.38], [0.16, 0.24, 0.34], [0.3, 0.42, 0.3]].map(([d, y, z]): Vec3 => [X(d!), y!, s * z!]);
      for (let i = 0; i + 1 < h.length; i++) m.rod("hose", h[i]!, h[i + 1]!, 0.024, 4);
    }
  });
}
