// The Mack Granite GU813's cab (docs/models/world-trucks-detail.md, "The Mack Granite"): the hood that
// falls forward between rounded shoulders into wide swept fenders, the grille surround under its waved
// cap, the lamps in the fenders, the grey flares, the day cab. Its body, wheels and running gear are in
// mackGraniteBody.ts. Metres, +X forward, +Z right; `u` is metres back from the bumper's front.
//
// Measured with cameras fitted to three photographs in assets/mack-granite-dump/ together (SOURCES.md):
// photo-mackdumptruck, photo-2011-mack-gu813 and photo-dump-truck-full-of-debris (tyres 1.06 m, tandem
// spread 1.37 m); the right side from photo-hwy-2024-06-11 and photo-walnut-st:
// - front axle u 1.38, tandem 5.87 and 7.25; bumper 0.72 to 1.02 m, flat to z 0.70, its ends back to u 0.33;
// - grille opening 1.15 to 1.83 m, 1.09 m wide, the wave dipping 7 cm at the middle; surround foot 1.10;
//   cap from 1.89 at the grille up to 2.00 on the hood; bulldog on its middle;
// - hood, middle line: 1.95 at u 0.48, 2.05 at 0.79, 2.11 at 1.10, 2.19 at 1.80; vents u 1.70 to 2.13;
// - lamps 1.15 to 1.33 m, from z 0.76 (u 0.40) round to z 1.24 (u 0.65); flare top 1.585, its opening 1.41;
// - cab u 2.28 to 3.50, sill 1.28, roof 2.97; screen 2.17 to 2.73; door 2.42 to 3.26.

import type { Vec3 } from "./meshCore.ts";
import { strokeText } from "./strokeFont.ts";
import { axleY, ord, sweepR, type CabPlace, type CabResult, type CabSpec, type Kit } from "./truckKit.ts";
import {
  bothSides, cabFrontSkin, capSkin, closeSkin, disc, offsetSkin, paintedSkin, raisedPanel, sideT,
  type CabFront, type Field, type Pt, type Skin,
} from "./truckSkin.ts";

type P3 = readonly [number, number, number];

// ---------------------------------------------------------------------------
// the hood

/**
 * The hood and fenders as a net of (u, y, z), a half from the middle line (column 0) over the crown's
 * crease, the shoulder and the valley to the fender's outer edge (column 7); the first row is the front
 * edge (the cap, the surround's side, the cheek's foot), the last the cowl.
 */
const NET: P3[][] = [
  [[0.35, 1.95, 0], [0.35, 1.97, 0.3], [0.38, 1.925, 0.585], [0.4, 1.77, 0.655], [0.38, 1.42, 0.665], [0.35, 1.05, 0.66], [0.41, 1.05, 0.95], [0.61, 1.05, 1.2]],
  [[0.52, 2.0, 0], [0.52, 2.0, 0.33], [0.55, 1.925, 0.62], [0.56, 1.77, 0.7], [0.52, 1.54, 0.72], [0.42, 1.37, 0.72], [0.47, 1.375, 0.96], [0.66, 1.37, 1.19]],
  [[0.79, 2.05, 0], [0.79, 2.035, 0.38], [0.79, 1.94, 0.66], [0.79, 1.79, 0.75], [0.76, 1.6, 0.79], [0.7, 1.5, 0.86], [0.72, 1.485, 1.02], [0.8, 1.45, 1.16]],
  [[1.08, 2.105, 0], [1.08, 2.09, 0.43], [1.08, 1.985, 0.7], [1.08, 1.82, 0.79], [1.07, 1.67, 0.82], [1.05, 1.6, 0.92], [1.05, 1.585, 1.05], [1.05, 1.555, 1.16]],
  [[1.38, 2.15, 0], [1.38, 2.135, 0.48], [1.38, 2.025, 0.74], [1.38, 1.86, 0.82], [1.38, 1.7, 0.86], [1.38, 1.635, 0.95], [1.38, 1.61, 1.07], [1.38, 1.585, 1.16]],
  [[1.68, 2.185, 0], [1.68, 2.17, 0.53], [1.68, 2.065, 0.79], [1.68, 1.91, 0.86], [1.68, 1.71, 0.9], [1.68, 1.61, 0.98], [1.68, 1.57, 1.07], [1.68, 1.535, 1.16]],
  [[1.93, 2.205, 0], [1.93, 2.19, 0.58], [1.95, 2.09, 0.84], [1.96, 1.93, 0.91], [1.96, 1.71, 0.95], [1.96, 1.53, 1.02], [1.96, 1.43, 1.08], [1.95, 1.34, 1.14]],
  [[2.12, 2.2, 0], [2.14, 2.19, 0.64], [2.21, 2.125, 0.91], [2.25, 1.96, 0.985], [2.27, 1.71, 1.03], [2.28, 1.5, 1.07], [2.285, 1.39, 1.09], [2.29, 1.28, 1.11]],
];
const EDGE = 7;

/** Catmull-Rom between p1 and p2. */
const spline = (p0: number, p1: number, p2: number, p3: number, f: number): number =>
  p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));

/** The hood as a skin: `t` the signed column, the skin's second coordinate the row, front to back. */
export function graniteHood(ox: number): Skin {
  /** A net value past its ends carried on straight (across the middle line mirrored). */
  const net = (r: number, c: number, i: number): number => {
    if (r < 0) return 2 * net(0, c, i) - net(1, c, i);
    if (r > EDGE) return 2 * net(EDGE, c, i) - net(EDGE - 1, c, i);
    if (c > EDGE) return 2 * NET[r]![EDGE]![i]! - NET[r]![EDGE - 1]![i]!;
    return c < 0 ? NET[r]![-c]![i]! * (i === 2 ? -1 : 1) : NET[r]![c]![i]!;
  };
  const value = (c: number, r: number, i: number): number => {
    const c1 = Math.min(EDGE - 1, Math.max(0, Math.floor(c)));
    const r1 = Math.min(EDGE - 1, Math.max(0, Math.floor(r)));
    const row = (q: number): number => spline(net(q, c1 - 1, i), net(q, c1, i), net(q, c1 + 1, i), net(q, c1 + 2, i), c - c1);
    return spline(row(r1 - 1), row(r1), row(r1 + 1), row(r1 + 2), r - r1);
  };
  const right = [1, 1.5, 2, 2.5, 3, 4, 5, 5.5, 6, 6.5, 7];
  return {
    ts: [...right.map((t) => -t).reverse(), 0, ...right],
    ys: [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 6.5, 7],
    at: (t, v) => {
      const a = Math.abs(t);
      return [ox - value(a, v, 0), value(a, v, 1), (t < 0 ? -1 : 1) * value(a, v, 2)];
    },
  };
}

/** The hood's faces, each net cell split along the diagonal that lies nearer the curved surface: the valley over the fender twists. */
function hoodFaces(k: Kit, s: Skin): void {
  for (let i = 0; i + 1 < s.ts.length; i++) for (let j = 0; j + 1 < s.ys.length; j++) {
    const [t0, t1, y0, y1] = [s.ts[i]!, s.ts[i + 1]!, s.ys[j]!, s.ys[j + 1]!];
    const [a, b, c, d] = [s.at(t0, y0), s.at(t1, y0), s.at(t1, y1), s.at(t0, y1)];
    const m = s.at((t0 + t1) / 2, (y0 + y1) / 2);
    const off = (p: Vec3, q: Vec3): number => Math.hypot((p[0] + q[0]) / 2 - m[0], (p[1] + q[1]) / 2 - m[1], (p[2] + q[2]) / 2 - m[2]);
    if (off(a, c) <= off(b, d)) {
      k.m.tri("cab", a, c, b);
      k.m.tri("cab", a, d, c);
    } else {
      k.m.tri("cab", b, a, d);
      k.m.tri("cab", b, d, c);
    }
  }
}

// ---------------------------------------------------------------------------
// the grille

/** Half outlines (u, y, z) from the top's middle round to the foot's middle: the opening, the surround's front and rear. */
const OPENING: P3[] = [[0.215, 1.758, 0], [0.215, 1.795, 0.11], [0.215, 1.833, 0.27], [0.215, 1.833, 0.45], [0.215, 1.813, 0.515], [0.21, 1.753, 0.54], [0.2, 1.2, 0.525], [0.195, 1.152, 0.49], [0.195, 1.147, 0]];
const LIP: P3[] = [[0.18, 1.798, 0], [0.18, 1.833, 0.115], [0.18, 1.868, 0.275], [0.18, 1.868, 0.455], [0.185, 1.843, 0.545], [0.185, 1.763, 0.585], [0.175, 1.19, 0.57], [0.17, 1.118, 0.52], [0.17, 1.113, 0]];
const RIM: P3[] = [[0.2, 1.848, 0], [0.2, 1.883, 0.12], [0.2, 1.913, 0.28], [0.2, 1.908, 0.46], [0.22, 1.873, 0.59], [0.24, 1.773, 0.64], [0.22, 1.2, 0.635], [0.22, 1.1, 0.6], [0.22, 1.095, 0]];
const FLANK: P3[] = [[0.43, 1.75, 0.678], [0.42, 1.43, 0.69], [0.4, 1.04, 0.682]];
/** The cap over the surround: its front edge, its fold, its rear edge on the hood. */
const CAP: P3[][] = [
  [[0.188, 1.855, 0], [0.188, 1.891, 0.12], [0.188, 1.921, 0.28], [0.19, 1.917, 0.46], [0.21, 1.883, 0.597], [0.235, 1.783, 0.65]],
  [[0.24, 1.933, 0], [0.24, 1.963, 0.13], [0.24, 1.983, 0.29], [0.25, 1.973, 0.47], [0.29, 1.923, 0.612], [0.33, 1.803, 0.672]],
  [[0.4, 1.988, 0], [0.4, 2.003, 0.14], [0.4, 2.008, 0.3], [0.41, 1.988, 0.48], [0.43, 1.938, 0.608], [0.45, 1.833, 0.69]],
];

function grille(k: Kit, ox: number): void {
  const at = (p: P3, s: number): Vec3 => [ox - p[0], p[1], s * p[2]];
  /** The strip between two half outlines, both halves, looking along `n` (its z outwards). */
  const strip = (mat: string, a: readonly P3[], b: readonly P3[], n: Vec3): void => {
    for (const s of [-1, 1]) for (let i = 0; i + 1 < a.length; i++) {
      const p = at(a[i]!, s);
      const q = at(b[i + 1]!, s);
      k.m.facets(mat, [p, at(a[i + 1]!, s), q, p, q, at(b[i]!, s)], [n[0], n[1], s * n[2]]);
    }
  };
  k.m.scope("grille surround", () => {
    strip("alloy", OPENING, LIP, [1, 0, 0]);
    strip("steel", LIP, RIM, [1, 0.01, 0.01]);
    // the sides back to the hood, the flanges they end on
    strip("steel", [RIM[5]!, RIM[6]!, RIM[7]!], FLANK, [0.1, 0, 1]);
    const foot: P3[] = [RIM[7]!, RIM[8]!];
    strip("steel", foot, [[0.4, 1.04, 0.682], [0.4, 1.04, 0]], [0.3, -1, 0]);
  });
  k.m.scope("grille cap", () => {
    strip("art2", CAP[0]!, CAP[1]!, [1, 0.3, 0.1]);
    strip("art2", CAP[1]!, CAP[2]!, [0.3, 1, 0.3]);
    // its shadow line on the surround
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const [a, b] = [RIM[i]!, RIM[i + 1]!];
      const p: Vec3 = [ox - a[0] + 0.014, a[1] - 0.014, s * a[2]];
      const q: Vec3 = [ox - b[0] + 0.014, b[1] + 0.008, s * b[2]];
      k.m.facets("seam", [p, [ox - b[0] + 0.014, b[1] - 0.014, s * b[2]], q, p, q, [p[0], a[1] + 0.008, p[2]]], [1, 0, 0]);
    }
  });
  k.m.scope("grille insert", () => {
    const xb = ox - 0.27;
    for (const s of [-1, 1]) {
      const pts = OPENING.map((p): Vec3 => [xb, p[1] + (p[1] > 1.5 ? 0.02 : -0.02), s * p[2] * 1.04]);
      const mid: Vec3 = [xb, 1.45, 0];
      k.m.facets("grille", pts.slice(1).flatMap((q, i) => [mid, pts[i]!, q]), [1, 0, 0]);
    }
    // the walls of the opening back to the insert
    const back = OPENING.map((p): P3 => [0.272, p[1], p[2]]);
    for (const s of [-1, 1]) for (let i = 0; i + 1 < back.length; i++) {
      const [a, b] = [OPENING[i]!, OPENING[i + 1]!];
      const n: Vec3 = [0, 1.45 - (a[1] + b[1]) / 2, (-s * (a[2] + b[2])) / 2];
      const p = at(a, s);
      const q = at(back[i + 1]!, s);
      k.m.facets("grille", [p, at(b, s), q, p, q, at(back[i]!, s)], n);
    }
    /** A bar across the opening, its upper face catching the light. */
    const bar = (y: number, hw: number): void => {
      const s: Array<[number, number]> = [[ox - 0.255, y - 0.018], [ox - 0.215, y - 0.02], [ox - 0.215, y + 0.004], [ox - 0.255, y + 0.022]];
      k.m.sweep("chrome", "z", s, -hw, s, hw);
    };
    bar(1.745, 0.5);
    for (const y of [1.505, 1.42, 1.335, 1.25]) bar(y, 0.505);
    k.blk("seam", ox - 0.262, ox - 0.232, 1.55, 1.705, -0.495, 0.495);
  });
  k.m.scope("grille letters", () => {
    // plain capitals standing on the dark band, read from ahead
    const xl = ox - 0.212;
    const put = (mat: string, dx: number, dy: number): void =>
      k.m.facets(mat, strokeText("MACK", 0.4, 1.588, 0.08, 0.175, 0.034, true, 0.028).map(([z, y]): Vec3 => [xl + dx, y + dy, z]), [1, 0, 0]);
    put("hub", -0.012, -0.008);
    put("plate", 0, 0);
  });
  // the bulldog on the cap's middle
  k.m.scope("bulldog", () => {
    const x = ox - 0.39;
    k.blk("chrome", x - 0.06, x + 0.05, 1.98, 1.997, -0.03, 0.03);
    k.blk("chrome", x - 0.045, x + 0.02, 1.995, 2.055, -0.026, 0.026);
    k.blk("chrome", x - 0.005, x + 0.045, 2.037, 2.085, -0.022, 0.022);
    for (const z of [-0.017, 0.017]) k.blk("chrome", x + 0.012, x + 0.032, 1.99, 2.045, z - 0.009, z + 0.009);
  });
}

// ---------------------------------------------------------------------------
// the bumper

function bumper(k: Kit, ox: number): void {
  const [y0, y1] = [0.71, 1.02];
  const X = (u: number): number => ox - u;
  k.m.scope("bumper", () => {
    k.blk("chrome", X(0.07), X(0), y0, y1, -0.7, 0.7);
    for (const s of [-1, 1]) {
      const end: Array<[number, number]> = [[X(0), s * 0.699], [X(0.33), s * 1.16], [X(0.39), s * 1.12], [X(0.07), s * 0.66]];
      const ring = s > 0 ? [...end].reverse() : end;
      k.m.prism("chrome", ring, y0, y1);
      k.m.cap("chrome", ring, y0, false);
      // the tow hook's opening, the bolts beside it
      k.endPanel("seam", 1, X(0), ...ord(s * 0.36, s * 0.52), 0.81, 0.92, 0.006, 0.02);
      k.blk("hub", X(0.02), X(0) + 0.02, 0.835, 0.895, ...ord(s * 0.42, s * 0.46));
      for (const y of [0.79, 0.865, 0.94]) k.endPanel("hub", 1, X(0), ...ord(s * 0.6, s * 0.625), y, y + 0.025, 0.008, 0.02);
    }
    k.endPanel("plate", 1, X(0), -0.155, 0.155, 0.755, 0.91, 0.01, 0.02);
    k.m.facets("seam", strokeText("GU813", 0.125, 0.8, 0.065, 0.04, 0.012, true, 0.011).map(([z, y]): Vec3 => [X(0) + 0.013, y, z]), [1, 0, 0]);
    // the frame's horns behind it, the radiator's foot over them
    k.pair("chassis", X(0.6), X(0.06), 0.8, 0.96, 0.33, 0.42);
    k.blk("trim", X(0.62), X(0.29), 0.92, 1.16, -0.62, 0.62);
  });
  k.keep("chrome", X(0.3), X(0), y0, y1, -1.16, 1.16, 30);
}

// ---------------------------------------------------------------------------
// the flares and what is under the hood

/** The flare's outer edge on the fender and its opening, (u, y) from the cheek's foot over the wheel to the step. */
const FLARE_OUT: Pt[] = [[0.6, 1.045], [0.655, 1.365], [0.79, 1.455], [1.05, 1.56], [1.38, 1.59], [1.68, 1.54], [1.94, 1.35], [2.08, 1.13]];
const FLARE_IN: Pt[] = [[0.72, 1.045], [0.76, 1.19], [0.88, 1.295], [1.1, 1.385], [1.38, 1.41], [1.64, 1.375], [1.8, 1.25], [1.88, 1.12]];

function flares(k: Kit, p: CabPlace): void {
  const X = (u: number): number => p.ox - u;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => k.m.facets(mat, [a, b, c, a, c, d], n);
  for (const s of [-1, 1]) k.m.scope(s > 0 ? "right flare" : "left flare", () => {
    const P = (q: Pt, z: number): Vec3 => [X(q[0]), q[1], s * z];
    const mid = FLARE_OUT.map((a, i): Pt => { const b = FLARE_IN[i]!; return [a[0] * 0.62 + b[0] * 0.38, a[1] * 0.62 + b[1] * 0.38]; });
    for (let i = 0; i + 1 < FLARE_OUT.length; i++) {
      const [a, b, m, n, c, d] = [FLARE_OUT[i]!, FLARE_OUT[i + 1]!, mid[i]!, mid[i + 1]!, FLARE_IN[i]!, FLARE_IN[i + 1]!];
      const up: Vec3 = [X(a[0] + b[0] - c[0] - d[0]) - X(0), a[1] + b[1] - c[1] - d[1], 0];
      // its edge standing off the fender, the crown, the face, the lip back under the arch
      quad("bumper", P(a, 1.1), P(b, 1.1), P(b, 1.185), P(a, 1.185), up);
      quad("bumper", P(a, 1.185), P(b, 1.185), P(n, 1.235), P(m, 1.235), [up[0], up[1], s * 0.5]);
      quad("bumper", P(m, 1.235), P(n, 1.235), P(d, 1.245), P(c, 1.245), [0, 0, s]);
      quad("trim", P(c, 1.245), P(d, 1.245), P(d, 0.46), P(c, 0.46), [-up[0], -up[1], 0]);
      quad("trim", P(a, 1.1), P(b, 1.1), P(d, 0.46), P(c, 0.46), [0, 0, -s]);
      // the bolts in their dimples
      if (i > 0 && i < 6) k.m.facets("steel", [P([a[0] * 0.8 + c[0] * 0.2, a[1] * 0.8 + c[1] * 0.2], 1.221), P([a[0] * 0.72 + c[0] * 0.28 + 0.03, a[1] * 0.72 + c[1] * 0.28], 1.233), P([a[0] * 0.72 + c[0] * 0.28 - 0.03, a[1] * 0.72 + c[1] * 0.28], 1.233)], [0, 0, s]);
    }
    // its closed foot under the lamp
    quad("bumper", P(FLARE_OUT[0]!, 1.1), P(FLARE_OUT[0]!, 1.185), P(mid[0]!, 1.235), P(mid[0]!, 1.1), [0, -1, 0]);
    quad("bumper", P(mid[0]!, 1.1), P(mid[0]!, 1.235), P(FLARE_IN[0]!, 1.245), P(FLARE_IN[0]!, 1.1), [0, -1, 0]);
    // its hollow closed below at both ends
    for (const i of [0, FLARE_OUT.length - 1]) k.m.facets("trim", [P(FLARE_OUT[i]!, 1.1), P(FLARE_IN[i]!, 1.1), P(FLARE_IN[i]!, 0.46)], [0, -1, 0]);
    // the tail behind the wheel, its mud flap
    const tail: Pt[] = [[1.87, 1.135], [2.19, 1.135], [2.155, 0.58], [2.06, 0.6]];
    k.slab("bumper", tail.map((q) => P(q, 1.238)), [0, 0, -s * 0.1]);
    k.slab("trim", [P([1.9, 1.12], 1.14), P([2.17, 1.12], 1.14), P([2.13, 0.62], 1.14), P([2.07, 0.62], 1.14)], [0, 0, -s * 0.45]);
    k.blk("rubber", X(2.11), X(2.09), 0.33, 0.66, ...ord(s * 0.86, s * 1.2));
    // the hood's corner between the tail and the cab
    k.m.facets("cab", [P([1.95, 1.34], 1.14), P([2.08, 1.13], 1.13), P([2.29, 1.28], 1.11)], [0, 0, s]);
  });
  // the engine's sides between the wheels, the splash shields' foot
  const core = Math.min(0.46, p.zo - p.w / 2 - sweepR(p.r, p.w) - 0.02);
  k.blk("chassis", X(2.26), X(0.6), 0.66, 1.52, -core, core);
  k.blk("trim", X(2.2), X(0.95), 1.38, 1.44, -0.76, 0.76);
}

// ---------------------------------------------------------------------------
// the cab

const CAB: CabFront = {
  u: [[1.28, 2.26], [2.1, 2.08], [2.74, 2.245], [2.78, 2.23], [2.86, 2.31], [2.925, 2.5], [2.965, 2.8]],
  hw: [[1.28, 1.1], [2.1, 1.1], [2.74, 1.035], [2.86, 0.985], [2.925, 0.88], [2.965, 0.7]],
  round: [[1.28, 2.42], [2.1, 2.41], [2.74, 2.52], [2.86, 2.6], [2.925, 2.72], [2.965, 2.95]],
  back: 3.5, bow: 0.1, flat: 0.78, corner: 0.34, ys: [1.28, 2.1, 2.74, 2.78, 2.86, 2.925, 2.965],
};

/** The cab as a skin, its roof's rear edge rounded down. */
function cabSkin(ox: number): Skin {
  const s = cabFrontSkin(ox, CAB);
  return { ts: s.ts, ys: s.ys, at: (t, y) => {
    const q = s.at(t, y);
    return [Math.max(q[0], ox - CAB.back + 0.7 * Math.max(0, y - 2.74)), q[1], q[2]];
  } };
}

function cabShell(k: Kit, ox: number): void {
  const S = (u: number, y: number): Pt => [sideT(CAB, u, y), y];
  const skin = cabSkin(ox);
  const window: Pt[] = [S(2.49, 2.05), S(2.7, 2.01), S(2.82, 2.13), S(3.13, 2.14), S(3.165, 2.17), S(3.165, 2.58), S(3.13, 2.61), S(2.68, 2.61)];
  const grown: Pt[] = [S(2.45, 2.02), S(2.71, 1.975), S(2.84, 2.1), S(3.15, 2.105), S(3.2, 2.15), S(3.2, 2.61), S(3.15, 2.645), S(2.655, 2.645)];
  /** The window's outline is not convex at its notch: a field each for the front and the rear part. */
  const halves = (mat: string, w: Pt[]): Field[] => [
    ...bothSides(mat, [w[0]!, w[1]!, w[2]!, S(2.8, 2.61 + (w[7]![1] - 2.61)), w[7]!]),
    ...bothSides(mat, [w[2]!, w[3]!, w[4]!, w[5]!, w[6]!, S(2.8, 2.61 + (w[7]![1] - 2.61))]),
  ];
  const upright = (u0: number, u1: number, y0: number, y1: number): Field[] => [
    ...bothSides("seam", [S(u0 - 0.007, y0), S(u0 + 0.007, y0), S(u1 + 0.007, y1), S(u1 - 0.007, y1)]),
  ];
  const level = (u0: number, u1: number, y: number): Field[] => bothSides("seam", [S(u0, y - 0.006), S(u1, y - 0.006), S(u1, y + 0.006), S(u0, y + 0.006)]);
  k.m.scope("cab shell", () => {
    paintedSkin(k, skin, "cab", [
      // the screen in its rubber, split by the post
      { mat: "seam", pts: [[-0.93, 2.1], [0.93, 2.1], [0.93, 2.7], [0.89, 2.75], [-0.89, 2.75], [-0.93, 2.7]] },
      ...bothSides("glass", [[0.022, 2.12], [0.9, 2.12], [0.9, 2.68], [0.86, 2.725], [0.022, 2.725]]),
      // the doors: shut lines, the window with its dropped front corner
      ...upright(2.42, 2.42, 1.37, 2.12), ...upright(2.42, 2.63, 2.12, 2.7), ...upright(3.27, 3.27, 1.41, 2.64),
      ...upright(2.33, 2.33, 1.29, 2.09),
      ...level(2.42, 3.23, 1.365), ...level(2.65, 3.22, 2.7),
      ...upright(3.235, 3.27, 1.365, 1.41), ...upright(3.27, 3.23, 2.64, 2.7),
      ...halves("seam", grown), ...halves("glass", window),
      // the handle's recess; the low window of the right door
      ...bothSides("seam", [S(3.08, 1.56), S(3.2, 1.56), S(3.2, 1.68), S(3.08, 1.68)]),
      { mat: "seam", pts: [S(2.53, 1.5), S(2.79, 1.5), S(2.79, 1.99), S(2.53, 1.99)] },
      { mat: "glass", pts: [S(2.555, 1.53), S(2.765, 1.53), S(2.765, 1.96), S(2.555, 1.96)] },
    ]);
    capSkin(k, "trim", skin, 1.28, false);
    capSkin(k, "cab", skin, 2.965, true);
    closeSkin(k, "cab", skin);
  });
  const X = (u: number): number => ox - u;
  k.keep("cab", X(3.5), X(2.2), 1.28, 2.93, -1.08, 1.08);
  k.lastShell = k.boxes.length - 1;
  k.pane("front", [X(2.25), X(2.08)], [2.16, 2.75], [-0.9, 0.9]);
  k.pane("side", [X(3.16), X(2.6)], [2.05, 2.6], [-1.1, 1.1], 20);
  // the back window
  k.endPanel("seam", -1, X(3.5), -0.62, 0.62, 2.08, 2.68, 0.01, 0.02);
  k.endPanel("glass", -1, X(3.5), -0.58, 0.58, 2.12, 2.64, 0.018, 0.02);
  k.m.scope("wipers", () => {
    const o = offsetSkin(skin, 0.025);
    for (const t of [-0.62, 0.2]) {
      k.rod("trim", o.at(t + 0.36, 2.14), o.at(t + 0.12, 2.22), 0.01, 4);
      k.rod("trim", o.at(t - 0.08, 2.17), o.at(t + 0.4, 2.235), 0.009, 4);
    }
  });
  k.m.scope("roof", () => {
    // five clearance lamps, the two square-mouthed air horns between them
    for (const [z, u, y] of [[-0.8, 2.53, 2.88], [-0.22, 2.42, 2.905], [0, 2.41, 2.91], [0.22, 2.42, 2.905], [0.8, 2.53, 2.88]] as Array<[number, number, number]>) {
      const a: Array<[number, number]> = [[z - 0.05, y - 0.03], [z + 0.05, y - 0.03], [z + 0.05, y + 0.03], [z, y + 0.06], [z - 0.05, y + 0.03]];
      const b: Array<[number, number]> = [[z - 0.03, y], [z + 0.03, y], [z + 0.03, y + 0.03], [z, y + 0.045], [z - 0.03, y + 0.03]];
      k.m.sweep("marker", "x", b, X(u + 0.16), a, X(u));
    }
    for (const s of [-1, 1]) {
      const z = s * 0.52;
      const r = (w: number, h: number): Array<[number, number]> => [[z - w, 3.02 - h], [z + w, 3.02 - h], [z + w, 3.02 + h], [z - w, 3.02 + h]];
      k.m.sweep("chrome", "x", r(0.06, 0.04), X(2.56), r(0.095, 0.055), X(2.46));
      k.endPanel("steel", 1, X(2.46), z - 0.075, z + 0.075, 2.985, 3.055, 0.006, 0.02);
      k.cylX("chrome", X(3.1), X(2.54), 3.02, z, 0.022, 6);
      k.cylX("chrome", X(3.16), X(3.08), 3.02, z, 0.05, 8);
      for (const u of [2.56, 3.02]) k.blk("chrome", X(u + 0.02), X(u - 0.02), 2.88, 3.015, z - 0.015, z + 0.015);
    }
  });
}

/** Grab rails, the C-shaped mirror tubes with their square and round glasses, the round mirrors on the fenders. */
function fittings(k: Kit, ox: number, hood: Skin): void {
  const X = (u: number): number => ox - u;
  for (const s of [-1, 1]) {
    k.m.scope(s > 0 ? "right mirrors" : "left mirrors", () => {
      const zt = 1.46;
      const pts: Vec3[] = [[X(2.74), 2.69, s * 1.02], [X(2.6), 2.69, s * (zt - 0.06)], [X(2.56), 2.63, s * zt], [X(2.56), 2.12, s * zt], [X(2.62), 2.03, s * (zt - 0.05)], [X(2.84), 1.79, s * 1.09]];
      for (let i = 0; i + 1 < pts.length; i++) k.rod("chrome", pts[i]!, pts[i + 1]!, 0.017, 5);
      k.blk("trim", X(2.92), X(2.7), 2.665, 2.715, ...ord(s * 1.0, s * 1.08));
      k.blk("trim", X(2.92), X(2.76), 1.76, 1.82, ...ord(s * 1.08, s * 1.14));
      // the head: chrome behind its glass, narrowing forward
      const zc = zt - 0.075;
      const ring: Array<[number, number]> = [[X(2.7), s * (zc - 0.095)], [X(2.7), s * (zc + 0.095)], [X(2.62), s * (zc + 0.095)], [X(2.58), s * (zc + 0.05)], [X(2.58), s * (zc - 0.05)], [X(2.62), s * (zc - 0.095)]];
      const r = s > 0 ? ring : [...ring].reverse();
      k.m.prism("chrome", r, 2.17, 2.6);
      k.m.cap("chrome", r, 2.17, false);
      k.endPanel("glass", -1, X(2.7), ...ord(s * (zc - 0.08), s * (zc + 0.08)), 2.19, 2.58, 0.006, 0.02);
      k.cylX("chrome", X(2.7), X(2.655), 2.06, s * zc, 0.08, 10);
    });
    k.m.scope(s > 0 ? "right fender mirror" : "left fender mirror", () => {
      const foot: Vec3 = [X(1.0), 1.545, s * 1.12];
      const top: Vec3 = [X(1.04), 2.08, s * 1.12];
      k.rod("chrome", foot, top, 0.012, 5);
      k.rod("chrome", hood.at(s * 3, 2.7), [X(1.03), 1.96, s * 1.12], 0.011, 5);
      k.rod("chrome", hood.at(s * 5.6, 4.2), [X(1.03), 1.94, s * 1.12], 0.011, 5);
      k.rod("chrome", top, [X(1.1), 2.12, s * 1.19], 0.012, 5);
      k.m.sweep("chrome", "x", Array.from({ length: 12 }, (_, i): [number, number] => [s * 1.19 + 0.1 * Math.cos((i * Math.PI) / 6), 2.12 + 0.1 * Math.sin((i * Math.PI) / 6)]), X(1.15),
        Array.from({ length: 12 }, (_, i): [number, number] => [s * 1.19 + 0.045 * Math.cos((i * Math.PI) / 6), 2.12 + 0.045 * Math.sin((i * Math.PI) / 6)]), X(1.09));
      k.m.facets("glass", Array.from({ length: 10 }, (_, i) => [0, i + 1, i + 2].map((j): Vec3 => [X(1.153), 2.12 + 0.088 * Math.sin((j * Math.PI) / 6), s * 1.19 + 0.088 * Math.cos((j * Math.PI) / 6)])).flat(), [-1, 0, 0]);
    });
    // the grab rail behind the door, the hood's rubber latch
    k.rod("chrome", [X(3.37), 1.42, s * 1.145], [X(3.37), 2.38, s * 1.125], 0.016, 6);
    for (const y of [1.42, 2.38]) k.blk("chrome", X(3.39), X(3.35), y - 0.03, y + 0.03, ...ord(s * 1.05, s * 1.155));
    k.rod("trim", [X(2.17), 1.62, s * 1.045], [X(2.38), 1.42, s * 1.125], 0.022, 5);
  }
}

/** The cab, for the truck spec's `ownCab`. */
export function mackGraniteCab(k: Kit, _c: CabSpec, p: CabPlace): CabResult {
  const ox = p.ox;
  const X = (u: number): number => ox - u;
  if (axleY(p.r) + sweepR(p.r, p.w) > 1.36) throw new Error("mack granite: the steered wheels reach the flares");
  const hood = graniteHood(ox);
  k.m.scope("hood", () => hoodFaces(k, hood));
  k.m.scope("lamps", () => {
    // one housing a side from beside the grille round the fender's corner: two round lamps, the amber indicator outboard
    const outline: Pt[] = [[5.28, 0.4], [5.36, 0.31], [6.95, 0.25], [6.98, 0.8], [6.6, 0.89], [5.75, 0.89], [5.42, 0.76]];
    for (const s of [-1, 1]) {
      const m = (pts: readonly Pt[]): Pt[] => pts.map(([t, v]): Pt => [s * t, v]);
      raisedPanel(k, hood, "seam", m(outline), 0.012, 0.03, [
        { mat: "lampAmber", pts: m([[6.58, 0.36], [6.9, 0.34], [6.92, 0.75], [6.58, 0.82]]) },
        ...[5.72, 6.24].flatMap((t): Field[] => [disc("steel", s * t, 0.59, 0.25, 10), disc("lampHead", s * t, 0.59, 0.18, 8)]),
      ]);
    }
  });
  // the flare carried on forward under the lamp's outer half
  k.m.scope("flare toes", () => {
    for (const s of [-1, 1]) raisedPanel(k, hood, "bumper", [[s * 6.05, 0.02], [s * 6.99, 0.02], [s * 6.99, 0.23], [s * 6.6, 0.2]], 0.007, 0.02);
  });
  k.m.scope("hood vents", () => {
    for (const s of [-1, 1]) {
      const m = (pts: readonly Pt[]): Pt[] => pts.map(([t, v]): Pt => [s * t, v]);
      const slot = (v: number): Field => ({ mat: "seam", pts: m([[3.95, v], [3.95, v + 0.24], [3.17, v + 0.33], [3.17, v + 0.1]]) });
      raisedPanel(k, hood, "bumper", m([[4.08, 5.0], [4.06, 6.4], [3.02, 6.52], [3.04, 5.18]]), 0.012, 0.03, [slot(5.12), slot(5.54), slot(5.95)]);
    }
  });
  grille(k, ox);
  bumper(k, ox);
  flares(k, p);
  cabShell(k, ox);
  fittings(k, ox, hood);
  k.keep("cab", X(2.2), X(0.4), 1.36, 2.1, -0.8, 0.8, 28);
  k.keep("bumper", X(2.1), X(0.45), 1.05, 1.5, -1.22, 1.22, 27);
  k.keep("grille", X(0.6), X(0.2), 1.1, 1.9, -0.6, 0.6, 25);
  return { back: X(3.5), top: 2.965, hw: 1.1, front: X(0.3), steps: X(3.7), roof: X(2.8) };
}
