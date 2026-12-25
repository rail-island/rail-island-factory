// The cab end of the NS DE-I "Blauwe Engel" (nlDe1.ts), the same at both ends: round in plan from the centre
// line to the cab door, three front panes in one white frame and a quarter pane and a cab side window in
// frames of their own, the red band under the white dome, the winged emblem over the red beak that widens
// into the low red band, the headlamps in their blue rings, the silver apron with its opening round the
// Scharfenberg coupler, and the cab door on the nose's flank.
//
// Measured with one body fitted to six photographs of units 41 and 21 at once, three of each end and from
// both sides (assets/ns-de1/SOURCES.md; the mean error is under a pixel). Lateral positions (viewer's right
// positive) and heights over the rail in m, d behind the tip (the front of the low red band).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { CabNose } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";
import { lerp, rounded, skin } from "./nlMat46Face.ts";

/** Where the nose has swept out to the full width and the body takes over, behind the tip. */
export const JOIN = 2.1;
/** The body's half width, its side's lean, its shoulder (the roof's edge) and its crown (3.45 m, published). */
export const HALF_W = 1.39;
export const LEAN = 0.991;
export const SHOULDER = 3.11;
export const CROWN = 3.45;
/** The body's foot, the low red band's; the belly, from where the side leans in. */
export const FOOT = 0.925;
export const BELLY = 0.985;
/** The low red band's head, the high one's foot, and where both end: the cab door's front edge. */
export const LOW_RED = 1.128;
export const HIGH_RED = 2.74;
export const CAB_DOOR: Pt = [1.47, 2.2];
/** The coupling plane ahead of the tip, the coupler's centre. */
export const REACH = 0.35;
export const COUPLER_Y = 0.61;

/** The dome: the crown's height over the centre line, d behind the tip; the crown is reached far behind the cab. */
const DOME = { y: 2.985, d: 0.345, len: 3.0, power: 2.3 };
export function crownAt(d: number): number {
  if (d >= DOME.d + DOME.len) return CROWN;
  const t = 1 - Math.max(0, d - DOME.d) / DOME.len;
  return DOME.y + (CROWN - DOME.y) * Math.sqrt(Math.max(0, 1 - t ** DOME.power));
}
export const CROWN_AT_JOIN = crownAt(JOIN);
/** The roof arc's segments, the body's and the nose's alike, so that their slices meet at the join. */
export const ARC = 5;
/** Where the dome's centre line has risen to height y. */
const domeAt = (y: number): number => DOME.d + DOME.len * (1 - (1 - ((y - DOME.y) / (CROWN - DOME.y)) ** 2) ** (1 / DOME.power));
const DOME_Y = [0, 1, 2, 3, 4].map((i) => SHOULDER + (CROWN_AT_JOIN - SHOULDER) * Math.sin((i / ARC) * (Math.PI / 2)));
/** The centre line, [y, d]. */
const PROFILE: Pt[] = [[FOOT, 0], [LOW_RED, 0], [1.5, 0.03], [1.7, 0.063], [2.0, 0.165], [2.65, 0.295], [HIGH_RED, 0.306], [DOME.y, DOME.d], ...DOME_Y.map((y): Pt => [y, domeAt(y)]), [CROWN_AT_JOIN, JOIN]];

/** The nose's half width at height y: the body's own section at the join. */
export function halfAt(y: number): number {
  const w = HALF_W * LEAN;
  if (y > SHOULDER) { const v = Math.min(1, (y - SHOULDER) / (CROWN_AT_JOIN - SHOULDER)); return w * Math.sqrt(1 - v * v); }
  return y < BELLY ? HALF_W : HALF_W + ((y - BELLY) / (SHOULDER - BELLY)) * (w - HALF_W);
}
/** How far back the plan has come at the share q of the half width, 0 at the centre and 1 at the side: one round sweep. */
export const sweepBack = (q: number): number => 1 - (1 - Math.min(1, Math.max(0, q)) ** 2.7) ** 0.82;
/** The share of the half width where the plan has come back by s. */
const sweepAt = (s: number): number => (1 - (1 - Math.min(1, Math.max(0, s))) ** (1 / 0.82)) ** (1 / 2.7);
/** The nose's depth at a lateral position, and its lateral position at a depth: on the side's plane from the join on. */
export const depthAt = (lat: number, y: number): number => { const d = lerp(PROFILE, y); return d + (JOIN - d) * sweepBack(lat / Math.max(0.05, halfAt(y))); };
export const latAt = (d: number, y: number): number => { const e = lerp(PROFILE, y); return halfAt(y) * sweepAt((d - e) / (JOIN - e)); };

/** The roof's white edge over the red, sinking from the body's eave to the front: its height at d. */
const ROOF_EDGE: Pt[] = [[0.33, DOME.y], [0.45, 3.01], [0.8, 3.04], [1.36, 3.078], [JOIN, SHOULDER]];

// ---------------------------------------------------------------------------
// the panes

const SILL = 1.985;
const HEAD = 2.65;
/** How far a white frame reaches past its glass. */
const FRAME = 0.038;
type Edge = readonly [number, number];
/** A quad between a left and a right edge, each given at the sill and at the head, drawn from y0 to y1 along the same slant. */
const quad = (l: Edge, r: Edge, y0 = SILL, y1 = HEAD): Pt[] => {
  const x = (e: Edge, y: number): number => e[0] + ((y - SILL) / (HEAD - SILL)) * (e[1] - e[0]);
  return [[x(l, y0), y0], [x(r, y0), y0], [x(r, y1), y1], [x(l, y1), y1]];
};
const moved = (e: Edge, t: number): Edge => [e[0] + t, e[1] + t];
/** The glass's edges at the sill and the head: the centre pane, its neighbour, the quarter pane slanted forward to its foot, the cab side window. */
export const PANES = {
  centre: { front: [-0.145, -0.205] as Edge, back: [0.145, 0.205] as Edge },
  side: { front: [0.199, 0.256] as Edge, back: [0.458, 0.605] as Edge },
  quarter: { front: [0.548, 0.707] as Edge, back: [0.898, 0.91] as Edge },
  cab: { front: [0.972, 0.965] as Edge, back: [1.143, 1.156] as Edge },
};
const mirror = (p: readonly Pt[]): Pt[] => p.map(([u, y]): Pt => [-u, y]).reverse();
/** The rounded outline of a pane, its frame's or its glass's: always as many points. */
const outline = (l: Edge, r: Edge, y0: number, y1: number, k: number): Pt[] => rounded(quad(l, r, y0, y1), k);
/** A white frame's outer and inner outline. */
export interface Frame { outer: Pt[]; inner: Pt[] }
const frame = (l: Edge, r: Edge, out: readonly [number, number], k: number): Frame => ({
  outer: outline(moved(l, -out[0]), moved(r, out[1]), SILL - FRAME, HEAD + FRAME, k + 0.022), inner: outline(l, r, SILL - 0.006, HEAD + 0.006, k),
});
/** The frame round the three front panes, the body's blue standing between them, and the frames of the quarter pane and the cab side window. */
export const FRAMES: readonly Frame[] = [
  frame(moved([-PANES.side.back[0], -PANES.side.back[1]], -0.012), moved(PANES.side.back, 0.012), [0.03, 0.03], 0.062),
  ...[frame(moved(PANES.quarter.front, -0.006), moved(PANES.quarter.back, 0.004), [0.03, 0.02], 0.06), frame(moved(PANES.cab.front, -0.003), moved(PANES.cab.back, 0.003), [0.018, 0.014], 0.05)]
    .flatMap((f): Frame[] => [f, { outer: mirror(f.outer), inner: mirror(f.inner) }]),
];
export const GLASS: ReadonlyArray<readonly Pt[]> = [
  outline(PANES.centre.front, PANES.centre.back, SILL, HEAD, 0.05),
  ...[outline(PANES.side.front, PANES.side.back, SILL, HEAD, 0.05), outline(PANES.quarter.front, PANES.quarter.back, SILL, HEAD, 0.055), outline(PANES.cab.front, PANES.cab.back, SILL, HEAD, 0.045)].flatMap((p) => [p, mirror(p)]),
];
/** A convex polygon cut by the lines u = k * step into strips narrow enough to follow the nose's curve, as triangles. */
export function strips(poly: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [], us = poly.map((p) => p[0]), hi = Math.max(...us);
  const cut = (ring: readonly Pt[], at: number, keep: number): Pt[] => {
    const res: Pt[] = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!, b = ring[(i + 1) % ring.length]!, da = keep * (a[0] - at), db = keep * (b[0] - at);
      if (da >= -1e-9) res.push(a);
      if ((da > 1e-9 && db < -1e-9) || (da < -1e-9 && db > 1e-9)) { const t = da / (da - db); res.push([at, a[1] + t * (b[1] - a[1])]); }
    }
    return res;
  };
  for (let k = Math.floor(Math.min(...us) / step + 1e-6); k * step < hi - 1e-6; k++) {
    const q = cut(cut(poly, k * step, 1), (k + 1) * step, -1);
    for (let i = 1; i + 1 < q.length; i++) out.push(q[0]!, q[i]!, q[i + 1]!);
  }
  return out;
}
/** The beak, laid on the skin row by row. */
function beak(m: MeshBuilder, n: CabNose): void {
  m.scope("beak", () => {
    for (let i = 0; i + 1 < BEAK.length; i++) {
      const [a, y0] = BEAK[i]!, [b, y1] = BEAK[i + 1]!;
      n.decal("red", strips([[-a, y0], [a, y0], [b, y1], [-b, y1]], 0.2), 0.005);
    }
  });
}
/** The panes and their frames, laid on the skin. */
function panes(m: MeshBuilder, n: CabNose): void {
  const step = 0.15;
  m.scope("panes", () => { for (const g of GLASS) n.decal("cabGlass", strips(g, step), 0.007); });
  m.scope("pane frames", () => {
    for (const { outer, inner } of FRAMES) for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length;
      n.decal("white", strips([outer[i]!, outer[j]!, inner[j]!, inner[i]!], step), 0.009);
    }
  });
}

/** The red beak, half of it bottom up: from the low band's head it narrows concave to a slim stem under the emblem. */
export const BEAK: Pt[] = [[0.47, LOW_RED - 0.004], [0.38, 1.137], [0.3, 1.165], [0.22, 1.215], [0.157, 1.285], [0.115, 1.36], [0.083, 1.45], [0.058, 1.55], [0.04, 1.65], [0.032, 1.75]];

// ---------------------------------------------------------------------------
// the fittings on the skin

const disc = (r: number, k: number): Pt[] => Array.from({ length: k }, (_, j): Pt => [r * Math.cos((2 * Math.PI * (j + 0.5)) / k), r * Math.sin((2 * Math.PI * (j + 0.5)) / k)]);
export const HEADLAMP = { lat: 0.45, y: 1.475, r: 0.165 };
export const TOP_LAMP = { lat: 0.385, y: 2.868, r: 0.098 };

/** One wing of the emblem on the viewer's side sd: three feathers, each shorter and lower, curving up to the tip. */
const WING: ReadonlyArray<readonly Pt[]> = [
  [[0.1, 1.838], [0.2, 1.835], [0.33, 1.86], [0.475, 1.905], [0.42, 1.905], [0.3, 1.892], [0.2, 1.882], [0.1, 1.885]],
  [[0.1, 1.812], [0.2, 1.806], [0.32, 1.829], [0.418, 1.868], [0.33, 1.856], [0.2, 1.831], [0.1, 1.834]],
  [[0.1, 1.788], [0.19, 1.782], [0.29, 1.8], [0.37, 1.838], [0.32, 1.825], [0.2, 1.802], [0.1, 1.808]],
];

function emblem(m: MeshBuilder, n: CabNose): void {
  m.scope("emblem", () => {
    // each feather a chain of quads between its lower and its upper edge, following the nose's curve
    for (const s of [1, -1]) for (const w of WING) {
      const k = w.length, long = Math.floor(k / 2), strip: Pt[] = [];
      for (let i = 0; i + 1 < long; i++) {
        const a = w[i]!, b = w[i + 1]!, c = w[k - 1 - i]!, e = w[k - 2 - i]!;
        strip.push(a, b, e, a, e, c);
      }
      n.decal("emblem", strip.map(([u, y]): Pt => [s * u, y]), 0.016);
    }
    // the shell under the letters, the foot's tongue over the beak, the letters standing off it
    n.plate("emblem", 0, 1.83, [[-0.05, -0.075], [0.05, -0.075], [0.12, -0.05], [0.17, 0], [0.12, 0.045], [-0.12, 0.045], [-0.17, 0], [-0.12, -0.05]], 0.022, 0.03);
    n.plate("emblem", 0, 1.78, [[-0.012, -0.09], [0.012, -0.09], [0.02, 0], [0.012, 0.165], [-0.012, 0.165], [-0.02, 0]], 0.03, 0.04);
    const letters = strokeText("NS", -strokeWidth("NS", 0.055, 0.045) / 2, 1.85, 0.085, 0.055, 0.045, false, 0.017);
    n.decal("blueDark", letters, 0.034);
  });
}

/** The nose's own surface, `proud` off it, at (d, y) on side s: the panels on its flank and the door's seams. */
type Skin = (d: number, y: number, proud: number, s: number) => Vec3;
export function flank(X: (d: number) => number): Skin {
  return (d, y, proud, s) => {
    const z = latAt(d, y), k = 0.02, dz = (latAt(Math.min(JOIN, d + k), y) - latAt(d - k, y)) / (d > JOIN - k ? k + Math.max(0, JOIN - d) : 2 * k);
    // outward: sideways, and forward where the plan falls back
    const l = Math.hypot(1, dz);
    return [X(d - (proud * dz) / l), y, s * (z + proud / l)];
  };
}
/** A panel on the nose's flank, subdivided along it. */
export function onFlank(m: MeshBuilder, X: (d: number) => number, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void {
  const at = flank(X), n = Math.max(1, Math.round((d1 - d0) / 0.2));
  const row = (y: number): Vec3[] => Array.from({ length: n + 1 }, (_, i) => at(d0 + ((d1 - d0) * i) / n, y, proud, s));
  skin(m, mat, [row(y0), row(y1)], (p) => [X(JOIN + 1), p[1], 0]);
}

/** The cab door on the nose's flank: its seams, hinges, handle, the bar across its window, the recessed step. */
function cabDoor(m: MeshBuilder, X: (d: number) => number, s: number): void {
  const [a, e] = CAB_DOOR, at = flank(X);
  const strip = (mat: string, d0: number, d1: number, y0: number, y1: number, proud = 0.005): void => onFlank(m, X, s, mat, d0, d1, y0, y1, proud);
  strip("seam", a - 0.006, a + 0.006, FOOT, 2.92);
  strip("seam", e - 0.005, e + 0.005, FOOT + 0.06, 2.92);
  strip("seam", a + 0.16, e - 0.1, 3.068, 3.08);
  const glass = strips(rounded([[CAB_WINDOW[0], WINDOW_Y[0]], [CAB_WINDOW[1], WINDOW_Y[0]], [CAB_WINDOW[1], WINDOW_Y[1]], [CAB_WINDOW[0], WINDOW_Y[1]]], 0.13), 0.19);
  for (let i = 0; i < glass.length; i += 3) skin(m, "cabGlass", [[glass[i]!, glass[i + 1]!].map(([d, y]) => at(d, y, 0.005, s)), [glass[i + 2]!, glass[i + 2]!].map(([d, y]) => at(d, y, 0.005, s))], (p) => [X(JOIN + 1), p[1], 0]);
  strip("white", CAB_WINDOW[0] + 0.012, CAB_WINDOW[1] - 0.012, 2.455, 2.482, 0.009);
  strip("white", 1.72, 1.93, 2.985, 3.012);
  for (const y of [1.25, 2.86]) {
    const p = at(a, y, 0.02, s);
    m.prism("blue", ngon(4, 0.034, 0, p[0], p[2]), y - 0.055, y + 0.055);
  }
  // the handle in the leaf, the grab rail with white tips behind the door
  m.rod("frameLight", at(2.08, 1.98, 0.03, s), at(2.1, 1.8, 0.03, s), 0.012, 4);
  m.rod("frameLight", at(2.08, 1.96, -0.01, s), at(2.08, 1.96, 0.035, s), 0.016, 4, false);
  // the step sunk in under the leaf over its white sill
  strip("blueDark", a + 0.01, e - 0.005, FOOT + 0.055, 1.13, 0.004);
  const sill = [a + 0.004, 1.7, 1.95, e];
  for (let i = 0; i + 1 < sill.length; i++) m.rod("white", at(sill[i]!, FOOT + 0.035, 0.0, s), at(sill[i + 1]!, FOOT + 0.035, 0.0, s), 0.022, 4, false);
}
/** The door's window: rounded, without a frame. */
export const CAB_WINDOW: Pt = [1.65, 2.03];
const WINDOW_Y = [2.05, 2.9] as const;
/** The leaf's blue behind the red bands: its front edge, the head rounded into the high red band. */
const LEAF: Pt[] = [[FOOT, CAB_DOOR[0]], [2.92, CAB_DOOR[0]], [3.03, CAB_DOOR[0] + 0.05], [3.078, CAB_DOOR[0] + 0.17], [3.079, JOIN]];

function fittings(m: MeshBuilder, n: CabNose): void {
  const { e, xTip } = n.s, X = (d: number): number => e * (xTip - d);
  /** A flat disc facing out of the skin at (lat, y), without a rim of its own. */
  const spot = (mat: string, lat: number, y: number, r: number, k: number, proud: number): void => {
    const f = n.frameAt(lat, y), q = disc(r, k).map(([a, b]): Vec3 => [f.p[0] + f.n[0] * proud + f.t[0] * a + f.b[0] * b, f.p[1] + f.n[1] * proud + f.t[1] * a + f.b[1] * b, f.p[2] + f.n[2] * proud + f.t[2] * a + f.b[2] * b]);
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < k; i++) tris.push(q[0]!, q[i]!, q[i + 1]!);
    m.facets(mat, tris, f.n);
  };
  m.scope("headlamps", () => {
    for (const s of [1, -1]) {
      const { lat, y, r } = HEADLAMP;
      n.plate("blue", s * lat, y, disc(r, 14), 0.022, 0.09);
      n.plate("blueRing", s * lat, y, disc(r - 0.02, 14), 0.055, 0.05);
      spot("lampHead", s * lat, y, r - 0.045, 14, 0.057);
      spot("lampBulb", s * lat, y, 0.05, 6, 0.059);
      // the clips that hold the lens's ring
      for (const t of [0.6, 2.54]) n.plate("blue", s * lat + (r - 0.012) * Math.cos(t), y + (r - 0.012) * Math.sin(t), disc(0.02, 4), 0.07, 0.06, { lat: s * lat, y });
    }
  });
  m.scope("top lamps", () => {
    for (const s of [1, -1]) {
      const { lat, y, r } = TOP_LAMP;
      n.plate("redRing", s * lat, y, disc(r, 14), 0.014, 0.05);
      spot("lampWhite", s * lat, y, r - 0.033, 14, 0.016);
      spot("lampTail", s * lat, y, 0.02, 5, 0.018);
    }
  });
  beak(m, n);
  panes(m, n);
  emblem(m, n);
  m.scope("wiper", () => {
    // the one wiper, hung from over the centre pane: its motor, two arms and the blade
    const out = (lat: number, y: number, k: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * k, f.p[1] + f.n[1] * k, f.p[2] + f.n[2] * k]; };
    n.plate("blueDark", 0.0, 2.705, [[-0.035, -0.022], [0.035, -0.022], [0.035, 0.022], [-0.035, 0.022]], 0.04, 0.05);
    m.rod("blueDark", out(-0.015, 2.7, 0.045), out(-0.07, 2.43, 0.035), 0.008, 4);
    m.rod("blueDark", out(0.02, 2.7, 0.045), out(-0.04, 2.43, 0.035), 0.008, 4);
    m.rod("frameLight", out(-0.075, 2.58, 0.022), out(-0.075, 2.27, 0.022), 0.007, 4);
  });
  m.scope("bracket", () => n.plate("red", 0, 1.0, [[-0.01, -0.075], [0.01, -0.075], [0.01, 0.075], [-0.01, 0.075]], 0.055, 0.07));
  for (const s of [1, -1]) m.scope(s > 0 ? "right cab door" : "left cab door", () => cabDoor(m, X, s));
}

const ROWS = PROFILE.map(([y]) => y);

export const DE1_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN - 0.03, reach: REACH, first: 3.2, roofFrom: SHOULDER, tolerance: 0.03, cols: [1, 9, 1, 1], wrap: true,
  profile: PROFILE,
  // one arc from the centre line to the side; its depth comes from `reshape`
  corner: [[FOOT, 9], [CROWN_AT_JOIN, 9]], cornerDepth: PROFILE.map(([y, d]): Pt => [y, Math.max(0.02, JOIN - d)]),
  reshape: (lat, y) => depthAt(lat, y),
  rows: ROWS,
  lodGlass: { hw: 1.2, y: [SILL, HEAD] },
  lod: { profile: PROFILE, corner: [[FOOT, 1.34], [SHOULDER, 1.33], [CROWN_AT_JOIN, 0.1]], cornerDepth: PROFILE.map(([y, d]): Pt => [y, Math.max(0.02, JOIN - d)]), rows: [FOOT, LOW_RED, SILL, HEAD, DOME.y, SHOULDER, CROWN_AT_JOIN] },
  paint: [
    { mat: "blue", front: LEAF, back: [[FOOT, 9], [3.079, 9], [3.0791, 0]] },
  ],
  layers: [{ mat: "roofG", name: "roof edge", where: { y: [DOME.y - 0.01, SHOULDER] }, inside: (q) => q.y <= SHOULDER && q.y > lerp(ROOF_EDGE, q.d) }],
  panes: [],
  fittings,
};

// ---------------------------------------------------------------------------
// the apron under the nose and the coupler in it

/** The apron by height: how far it stands inside the nose's plan, and where its raked rear edge is, d behind the tip. */
const APRON: ReadonlyArray<readonly [number, number, number]> = [
  [FOOT, 0, 1.47], [0.845, 0.006, 1.32], [0.8, 0.01, 1.24], [0.74, 0.016, 1.14], [0.66, 0.027, 1.01], [0.56, 0.044, 0.88], [0.42, 0.072, 0.73], [0.35, 0.09, 0.66], [0.28, 0.115, 0.6],
];
/** The opening round the coupler: its half width by height, from the second row to the seventh. */
export const OPENING: Pt[] = [[0.42, 0.765], [0.56, 0.785], [0.66, 0.745], [0.74, 0.645], [0.8, 0.51], [0.845, 0.38]];

/** The apron's point at row i and lateral position z. */
function apronAt(i: number, z: number): Pt {
  const [, back] = APRON[i]!, w = HALF_W - back;
  return [back + (JOIN - back) * sweepBack(z / w), z];
}
/** Where row i's rear edge lies, sideways. */
const apronEnd = (i: number): number => { const [, back, end] = APRON[i]!; return (HALF_W - back) * sweepAt((end - back) / (JOIN - back)); };

export function apron(m: MeshBuilder, X: (d: number) => number): void {
  const from = (p: Vec3): Vec3 => [X(1.8), Math.max(0.8, p[1]), 0], last = APRON.length - 1;
  const pt = (i: number, z: number, s: number, inset = 0): Vec3 => { const [d, q] = apronAt(i, z); return [X(d + inset), APRON[i]![0], s * (q - inset * 0.6)]; };
  /** Row i's lateral positions from the opening's edge to the rear edge. */
  const flankOf = (i: number): number[] => { const a = lerp(OPENING, APRON[i]![0]), e = apronEnd(i); return [a, ...[0.62, 0.8, 0.95, 1.08, 1.19].map((z) => Math.min(e, Math.max(a, z))), e]; };
  const rows = APRON.map((_, i) => i);
  m.scope("apron", () => {
    for (const s of [1, -1]) skin(m, "silver", rows.map((i) => flankOf(i).map((z) => pt(i, z, s))), from);
    // the strip over the opening and the one under it
    const across = (i: number): Vec3[] => { const a = lerp(OPENING, APRON[i]![0]); return [-1, -0.5, 0, 0.5, 1].map((t) => pt(i, Math.abs(t) * a, t < 0 ? -1 : 1)); };
    skin(m, "silver", [across(0), across(1)], from);
    skin(m, "silver", [across(last - 2), across(last - 1), across(last)], from);
  });
  m.scope("apron inside", () => {
    // its dark inner side, seen from behind and through the opening, the shelf behind the lower strip, the wall behind it all
    for (const s of [1, -1]) skin(m, "recess", rows.map((i) => flankOf(i).map((z) => pt(i, z, s, 0.045))), (p) => [2 * p[0] - X(1.8), p[1], 2 * p[2]]);
    // the sheet's edges round the opening and along the raked rear
    const rim = (s: number, k: number): void => skin(m, "silverDark", rows.map((i) => { const z = flankOf(i)[k]!; return [pt(i, z, s), pt(i, z, s, 0.045)]; }), (p) => [k ? X(0.3) : p[0], k ? p[1] + 0.6 : p[1], s * (k ? 0.6 : 1.3)]);
    for (const s of [1, -1]) { rim(s, 0); rim(s, 6); }
    const lip = [-1, -0.5, 0, 0.5, 1].map((t): Vec3 => pt(last - 2, Math.abs(t) * 0.765, t < 0 ? -1 : 1));
    skin(m, "silverDark", [lip, lip.map((p): Vec3 => [X(0.72), p[1], p[2]])], (p) => [p[0], p[1] - 1, p[2]]);
    const foot = [-1, -0.6, -0.3, 0, 0.3, 0.6, 1].map((t): Vec3 => pt(last, Math.abs(t) * apronEnd(last), t < 0 ? -1 : 1));
    skin(m, "silverDark", [foot, foot.map((p): Vec3 => [X(0.72), p[1], p[2]])], (p) => [p[0], p[1] + 1, p[2]]);
    const wall: Pt[] = [[-0.8, 0.29], [0.8, 0.29], [0.92, 0.62], [0.92, FOOT - 0.004], [-0.92, FOOT - 0.004], [-0.92, 0.62]];
    m.slab("recess", wall.map(([z, y]): Vec3 => [X(0.72), y, z]), [X(0.76) - X(0.72), 0, 0]);
  });
}

/** The Scharfenberg coupler: the blue warning board, the red plate with its big cone and the hook under it, the hoses at its side, the white uncoupling lever. */
export function coupler(m: MeshBuilder, X: (d: number) => number): void {
  const e = Math.sign(X(0) - X(1));
  // `at` a lateral position seen from ahead (viewer's right positive) as the model's z
  const at = (lat: number): number => -e * lat;
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, a: number, b: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(at(a), at(b)), Math.max(at(a), at(b)));
  const along = (mat: string, ring0: Ring, d0: number, ring1: Ring, d1: number): void => m.sweep(mat, "x", ring0, X(d0), ring1, X(d1));
  const cone = (r: number): Ring => ngon(12, r, 0, at(-0.09), COUPLER_Y);
  m.scope("draw bar", () => { along("couplerDark", ngon(8, 0.08, 0, 0, COUPLER_Y), 0.74, ngon(8, 0.08, 0, 0, COUPLER_Y), 0); box("couplerDark", 0.06, -0.12, 0.48, 0.73, -0.17, 0.17); });
  m.scope("head", () => {
    box("couplerRed", -0.12, -0.18, 0.42, 0.745, -0.26, 0.26);
    along("couplerRed", cone(0.142), -0.18, cone(0.138), -0.27);
    along("couplerRed", cone(0.138), -0.27, cone(0.112), -REACH);
    const hook = (w: number): Ring => { const p: Pt[] = [[at(-0.03) - w, 0.29], [at(-0.03) + w, 0.29], [at(-0.03) + 2 * w, 0.42], [at(-0.03) - 2 * w, 0.42]]; return p; };
    along("couplerRed", hook(0.055), -0.1, hook(0.055), -0.17);
    box("couplerDark", -0.181, -0.184, 0.5, 0.66, 0.12, 0.15);
    for (const y of [0.7, 0.47]) along("couplerRed", ngon(8, 0.028, 0, at(0.02), y), -0.18, ngon(8, 0.028, 0, at(0.02), y), -0.2);
  });
  m.scope("lever", () => {
    m.rod("white", [X(-0.17), 0.4, at(0.06)], [X(-0.2), 0.37, at(-0.05)], 0.016, 5);
    m.rod("white", [X(-0.2), 0.37, at(-0.05)], [X(-0.27), 0.2, at(-0.1)], 0.016, 5);
  });
  m.scope("board", () => {
    // the board, bowed forward over the plate, two lines of white print on it
    const r: Ring = [[X(-0.1), 0.885], [X(-0.16), 0.89], [X(-0.205), 0.855], [X(-0.215), 0.8], [X(-0.195), 0.765], [X(-0.1), 0.765]];
    m.sweep("plate", "z", r, -0.27, r, 0.27);
    const face = (y: number): number => X(-0.205 - (0.855 - y) * (0.01 / 0.055) - 0.002);
    for (const [y, h, half, k] of [[0.826, 0.018, 0.22, 9], [0.806, 0.012, 0.235, 12]] as const)
      for (let i = 0; i < k; i++) {
        const a = -half + (2 * half * i) / k, b = a + ((2 * half) / k) * 0.72;
        const q: Vec3[] = [[face(y), y, at(a)], [face(y), y, at(b)], [face(y + h), y + h, at(b)], [face(y), y, at(a)], [face(y + h), y + h, at(b)], [face(y + h), y + h, at(a)]];
        m.facets("white", q, [e, 0, 0]);
      }
    for (const s of [1, -1]) box("couplerPale", 0, -0.17, 0.73, 0.765, s * 0.28, s * 0.3);
  });
  m.scope("jumpers", () => {
    // the grey cable head and valves on the viewer's right, the hoses hanging in the opening
    box("couplerPale", -0.02, -0.15, 0.8, 0.9, 0.31, 0.38);
    box("couplerGrey", 0.1, -0.05, 0.52, 0.72, 0.3, 0.45);
    m.rod("couplerPale", [X(-0.1), 0.8, at(0.335)], [X(-0.1), 0.45, at(0.335)], 0.016, 5);
    for (const [z, low] of [[0.33, 0.33], [0.4, 0.4]] as const) {
      const h: Vec3[] = [[-0.09, 0.8, z], [-0.1, 0.52, z], [-0.04, low + 0.04, z + 0.03], [0.1, low, z + 0.06], [0.22, low + 0.12, z + 0.08], [0.3, 0.66, z + 0.06]].map(([d, y, q]): Vec3 => [X(d!), y!, at(q!)]);
      for (let i = 0; i + 1 < h.length; i++) m.rod("hose", h[i]!, h[i + 1]!, 0.02, 4, false);
    }
  });
}
