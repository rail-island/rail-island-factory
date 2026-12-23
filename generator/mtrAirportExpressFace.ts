// The cab bonnet of the MTR Airport Express (mtrAirportExpress.ts), one painted surface (cabNose.ts
// through busFace.ts `drawFaceOn`) from the skirt's foot to the crown and from the tip back past the cab
// door: `lat` is metres from the centre line (the viewer's right positive, seen from ahead), `d` metres
// behind the tip, `y` above the rail. The same on the K and the E car.
//
// Measured on assets/mtr-airport-express/:
// - head-on, photo-atraintclsun1.jpg (the Tung Chung line's sister, the same bonnet; 345 px/m at the
//   lamps): the black pillars 0.68 m out from the dome down to 1.10 m; the centre pane 0.5 m out, 1.78 to
//   3.07 m; the side panes 0.75 m out to the corner, 2.05 to 3.08 m; the red band 1.33 to 1.68 m; the lamp
//   glass 0.75 to 1.27 m out, the square head lamp inboard, the round tail lamp outboard; the bumper
//   panel 1.12 m out, its joint 1.07 m up, widening to 1.25 m at the foot; the emblem 0.37 m across.
// - side on, by the cameras of photo-k411 and photo-airport-express-train (mtrAirportExpressBody.ts): the
//   mask's edge on the side 0.66 m behind the tip at 1.68 m, 1.43 m at 3.3 m; the crown 1.35 m behind the
//   tip on the silhouette; the side window 1.0 to 2.28 m behind the tip, 1.6 to 3.08 m up, its rear foot
//   cut off aslant; the cab door 1.66 to 2.34 m, the two grilles 2.5 to 2.7 m, the body from 2.79 m.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { inRoundRect, type CabNose, type NoseLayer, type NoseQuery, type Pt } from "./cabNose.ts";
import { drawFaceOn, type BusFace } from "./busFace.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { halfSlice } from "./sliceBody.ts";
import { BOTTOM, CAB_JOIN, CROWN, FOOT, FOOT_W, profile, SEAM_W, SEAM_Y, SHOULDER } from "./mtrAirportExpressBody.ts";

/** The centre line [y, d]: the bumper standing out over a tucked-in chin, the raked mask, the dome. */
export const AEL_PROFILE: Pt[] = [
  [FOOT, 0.34], [0.5, 0.17], [0.62, 0.06], [0.78, 0.01], [0.9, 0], [1.07, 0.03], [1.33, 0.1], [1.68, 0.21], [2.05, 0.33], [2.5, 0.52], [2.9, 0.73], [SHOULDER, 0.98],
  [3.43, 1.12], [3.55, 1.33], [3.63, 1.6], [3.67, 1.95], [CROWN, CAB_JOIN],
];
/** The flat part's half width in plan, the corner's depth along the car and the bow of the flat part. */
export const AEL_PLAN = { flat: 0.92, depth: 0.4, bulge: 0.09 } as const;

/** The mask's edge on the side, d by height. */
const MASK_EDGE: Pt[] = [[1.33, 0.55], [1.68, 0.66], [2.2, 0.91], [2.8, 1.2], [SHOULDER, 1.43]];
export const MASK: [number, number] = [1.68, SHOULDER + 0.02];
/** The dome's foot by d: over the mask, then climbing over the cab door to the roof's edge. */
const DOME: Pt[] = [[0, SHOULDER + 0.02], [1.5, SHOULDER + 0.02], [1.75, 3.39], [CAB_JOIN, 3.4255]];
/** The red units' lower corner, rounded in along the skin: d by height. */
const RED_EDGE: Pt[] = [[1.33, 0.36], [1.35, 0.44], [1.39, 0.51], [1.45, 0.57], [1.54, 0.61], [1.68, 0.64]];
/** The side window's outline, [d, y]. */
export const SIDE_WINDOW: Pt[] = [[1.0, 1.8], [1.03, 1.66], [1.1, 1.61], [1.64, 1.61], [2.28, 2.3], [2.28, 3.08], [1.49, 3.08]];
const QUARTER: Pt[] = [[1.16, 2.02], [1.6, 2.02], [1.6, 3.01], [1.54, 3.01]];
const DOOR_PANE: Pt[] = [[1.73, 2.02], [1.94, 2.02], [2.21, 2.33], [2.21, 3.01], [1.73, 3.01]];

const inPoly = (x: number, y: number, pts: readonly Pt[]): boolean => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!, [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const layer = (mat: string, name: string, y0: number, y1: number, inside: (l: number, y: number, d: number) => boolean): NoseLayer => ({
  mat, name, where: { y: [y0, y1] }, inside: (q: NoseQuery) => q.y >= y0 && q.y <= y1 && inside(Math.abs(q.lat), q.y, q.d),
});
/** A rounded rectangle l0..l1 out on both sides. */
const pair = (mat: string, name: string, l0: number, l1: number, y0: number, y1: number, r: number): NoseLayer =>
  layer(mat, name, y0, y1, (l, y) => inRoundRect(l, y, (l0 + l1) / 2, (y0 + y1) / 2, (l1 - l0) / 2, (y1 - y0) / 2, r));
/** A polygon on the cab's sides, [d, y]. */
const onSides = (mat: string, name: string, pts: readonly Pt[]): NoseLayer => {
  const ys = pts.map((p) => p[1]);
  return layer(mat, name, Math.min(...ys), Math.max(...ys), (l, y, d) => l > 1.15 && inPoly(d, y, pts));
};
/** The side panes' outer edge out from the centre line by height. */
const PANE_EDGE: Pt[] = [[2.05, 1.35], [2.5, 1.31], [3.08, 1.2]];

const LAYERS: NoseLayer[] = [
  { mat: "dome", name: "dome", where: { y: [SHOULDER, CROWN] }, inside: (q) => q.y >= edgeAt(DOME, q.d) },
  layer("mask", "mask", MASK[0] - 0.01, MASK[1], (_l, y, d) => d <= edgeAt(MASK_EDGE, y)),
  layer("rubber", "lamp unit edge", 1.305, 1.695, (l, y, d) => l >= 0.68 && d <= edgeAt(RED_EDGE, Math.max(1.33, y + 0.012)) + 0.022),
  layer("red", "band", 1.33, 1.68, (_l, y, d) => d <= edgeAt(RED_EDGE, y)),
  pair("lampBox", "lamp glass", 0.735, 1.3, 1.375, 1.64, 0.09),
  pair("lampRim", "head lamp rim", 0.79, 1.035, 1.405, 1.61, 0.04),
  pair("lampHead", "head lamp", 0.805, 1.02, 1.42, 1.595, 0.035),
  pair("lampRed", "tail lamp", 1.1, 1.24, 1.425, 1.59, 0.07),
  // the centre pane in its thin seal, the pale desk behind it, the side panes, the route number's box
  layer("rubber", "centre seal", 1.75, 3.1, (l, y) => l <= 0.535 && y > 0),
  pair("screen", "centre pane", -0.51, 0.51, 1.78, 3.07, 0.03),
  layer("desk", "desk", 2.27, 2.35, (l) => l <= 0.475),
  layer("screen", "side pane", 2.05, 3.08, (l, y) => l >= 0.755 && l <= edgeAt(PANE_EDGE, y) - 0.05 * Math.max(0, 1 - (y - 2.05) / 0.06) ** 2),
  layer("board", "route number", 1.79, 1.94, (l) => l >= 0.93 && l <= 1.22),
  layer("pillar", "pillars", 1.1, MASK[1] - 0.005, (l) => l >= 0.655 && l <= 0.705),
  onSides("rubber", "side window frame", SIDE_WINDOW),
  onSides("screen", "quarter light", QUARTER),
  onSides("screen", "door pane", DOOR_PANE),
];

// --- fittings -------------------------------------------------------------------------------

const disc = (r: number, n: number, ry = r): Pt[] => Array.from({ length: n }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / n), ry * Math.sin((2 * Math.PI * i) / n)]);

/** A bar on the face along points [lat, y], `t` wide, cut into pieces that follow the skin. */
function strip(n: CabNose, mat: string, path: readonly Pt[], t: number, proud: number, step = 0.12): void {
  const tris: Pt[] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const [a, b] = [path[i]!, path[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.max(1, Math.ceil(l / step));
    const [qx, qy] = [(-(b[1] - a[1]) / l) * (t / 2), ((b[0] - a[0]) / l) * (t / 2)];
    for (let j = 0; j < k; j++) {
      const [ax, ay] = [a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k];
      const [bx, by] = [a[0] + ((b[0] - a[0]) * (j + 1)) / k, a[1] + ((b[1] - a[1]) * (j + 1)) / k];
      tris.push([ax + qx, ay + qy], [bx + qx, by + qy], [bx - qx, by - qy], [ax + qx, ay + qy], [bx - qx, by - qy], [ax - qx, ay - qy]);
    }
  }
  n.decal(mat, tris, proud);
}

/** The skin at d behind the tip on the cab's side s (+1 the viewer's right), at height y, `proud` off it. */
function onSkin(n: CabNose, s: number, d: number, y: number, proud: number): Vec3 {
  let lo = 1, hi = 4;
  for (let i = 0; i < 26; i++) {
    const mid = (lo + hi) / 2;
    if (n.at(mid, y).d < d) lo = mid;
    else hi = mid;
  }
  const u = s * Math.min(3.99, lo);
  const p = n.at(u, y).p, q = n.normal(u, y);
  return [p[0] + q[0] * proud, p[1] + q[1] * proud, p[2] + q[2] * proud];
}

/** Heights a patch on the cab's side is cut at, to lie on the skin's own facets. */
const CUTS = [0.95, 1.07, 1.33, 1.48, 1.68, 1.9, 2.2, 2.5, 2.9, 3.1, 3.3];

/** A quadrilateral on the cab's side, corners [d, y] in order (the first two its level foot). */
function sidePatch(n: CabNose, s: number, mat: string, q: readonly Pt[], proud: number): void {
  const [y0, y1] = [q[0]![1], q[3]![1]];
  const ys = [y0, ...CUTS.filter((y) => y > y0 + 0.02 && y < y1 - 0.02), y1];
  const at = (a: Pt, b: Pt, y: number): Vec3 => onSkin(n, s, a[0] + ((b[0] - a[0]) * (y - y0)) / (y1 - y0), y, proud);
  const tris: Vec3[] = [];
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [at(q[0]!, q[3]!, ys[i]!), at(q[1]!, q[2]!, ys[i]!)];
    const [e, g] = [at(q[1]!, q[2]!, ys[i + 1]!), at(q[0]!, q[3]!, ys[i + 1]!)];
    tris.push(a, b, e, a, e, g);
  }
  n.m.facets(mat, tris, [0, 0.02, -n.s.e * s]);
}

/** The MTR's mark at (0, y): a red boss with a rim, the white upright between two arcs. */
function roundel(n: CabNose, y: number, r: number): void {
  n.plate("bossRim", 0, y - 0.004, disc(r * 1.06, 20, r * 0.94), 0.012, 0.03);
  n.plate("boss", 0, y, disc(r, 20, r * 0.9), 0.024, 0.02);
  const f = n.frameAt(0, y);
  const at = (a: number, b: number): Vec3 => [f.p[0] + f.n[0] * 0.029 + f.t[0] * a + f.b[0] * b, f.p[1] + f.n[1] * 0.029 + f.t[1] * a + f.b[1] * b, f.p[2] + f.n[2] * 0.029 + f.t[2] * a + f.b[2] * b];
  const quad = (a: Pt, b: Pt, e: Pt, g: Pt): void => {
    const [p, q, u, v] = [at(a[0], a[1]), at(b[0], b[1]), at(e[0], e[1]), at(g[0], g[1])];
    n.m.facets("white", [p, q, u, p, u, v], f.n);
  };
  const [k, t] = [r / 0.1, 0.0105 * (r / 0.1)];
  quad([-t, -0.066 * k], [t, -0.066 * k], [t, 0.066 * k], [-t, 0.066 * k]);
  quad([-0.026 * k, -t * 0.8], [-t, -t * 0.8], [-t, t * 0.8], [-0.026 * k, t * 0.8]);
  quad([t, -t * 0.8], [0.026 * k, -t * 0.8], [0.026 * k, t * 0.8], [t, t * 0.8]);
  for (const e of [1, -1])
    for (const s of [1, -1])
      for (let i = 0; i < 4; i++) {
        const [g0, g1] = [(i / 4) * 1.35 + 0.2, ((i + 1) / 4) * 1.35 + 0.2];
        const pt = (rr: number, g: number): Pt => [s * rr * Math.sin(g), e * (0.066 * k - rr * Math.cos(g))];
        quad(pt(0.056 * k, g0), pt(0.056 * k, g1), pt(0.035 * k, g1), pt(0.035 * k, g0));
      }
}

/** A step on the cab's side: the wing-shaped tread standing out of the skin at d0..d1, height y, and the dark foothold over it. */
function step(m: MeshBuilder, n: CabNose, s: number, d0: number, d1: number, y: number, out: number, hold: [number, number] | null): void {
  const mid = (d0 + d1) / 2;
  const [a, b, e] = [onSkin(n, s, d0, y, -0.01), onSkin(n, s, d1, y, -0.01), onSkin(n, s, mid, y, out)];
  const w = (d1 - d0) * 0.22;
  const [e1, e2]: [Vec3, Vec3] = [[e[0] + n.s.e * w, e[1], e[2]], [e[0] - n.s.e * w, e[1], e[2]]];
  m.slab("chrome", [a, e1, e2, b].map((p): Vec3 => [p[0], y, p[2]]), [0, -0.045, 0]);
  if (hold) sidePatch(n, s, "rubber", [[hold[0], y + 0.01], [hold[1], y + 0.01], [hold[1] - 0.02, y + 0.13], [hold[0] + 0.02, y + 0.13]], 0.004);
}

function fittings(m: MeshBuilder, n: CabNose): void {
  m.scope("roundel", () => roundel(n, 1.5, 0.185));
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      n.plate("rubber", s * 0.87, 1.95, [[-0.075, -0.025], [0.075, -0.025], [0.075, 0.03], [-0.075, 0.03]], 0.035, 0.05);
      strip(n, "rubber", [[s * 0.9, 1.95], [s * 0.865, 2.62]], 0.018, 0.034, 0.25);
      strip(n, "rubber", [[s * 0.84, 1.95], [s * 0.84, 2.62]], 0.018, 0.038, 0.25);
      strip(n, "rubber", [[s * 0.86, 2.3], [s * 0.82, 2.95]], 0.026, 0.026, 0.25);
    }
  });
  // the panel under the band and the big bumper panel, drawn by their joints; its two hand holds
  m.scope("bumper joints", () => {
    strip(n, "seam", [[-0.7, 1.108], [0.7, 1.108]], 0.016, 0.004);
    strip(n, "seam", [[-1.2, FOOT + 0.03], [-1.17, 0.7], [-1.12, 0.93], [-1.08, 1.03], [-1.0, 1.062], [1.0, 1.062], [1.08, 1.03], [1.12, 0.93], [1.17, 0.7], [1.2, FOOT + 0.03]], 0.014, 0.004, 0.08);
    for (const s of [-1, 1]) n.decal("seam", [[s * 0.6, 0.97], [s * 0.79, 0.935], [s * 0.6, 0.9]], 0.004);
  });
  // the dome's joints run on from the pillars and across over the mask
  m.scope("dome joints", () => {
    strip(n, "louvre", [[-1.2, 3.337], [1.2, 3.337]], 0.02, 0.005, 0.1);
    // the row of bolts over the joint
    for (const l of [-1.05, -0.82, -0.45, -0.18, 0.18, 0.45, 0.82, 1.05]) n.decal("louvre", [[l - 0.022, 3.4], [l + 0.022, 3.4], [l, 3.43], [l - 0.022, 3.4], [l, 3.37], [l + 0.022, 3.4]], 0.005);
    for (const s of [-1, 1]) strip(n, "louvre", [[s * 0.68, 3.34], [s * 0.7, 3.5], [s * 0.78, 3.58]], 0.016, 0.005, 0.05);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "left cab side" : "right cab side", () => {
      const line = (d0: number, d1: number, y0: number, y1: number) => sidePatch(n, s, "seam", [[d0, y0], [d1, y0], [d1, y1], [d0, y1]], 0.012);
      m.scope("cab door", () => {
        line(1.655, 1.675, 1.0, 1.605);
        line(2.335, 2.35, 1.02, 3.2);
        line(1.655, 2.35, 0.99, 1.005);
        line(1.52, 2.35, 3.2, 3.213);
        // the window's post, the lighter rim down the pane's edge
        sidePatch(n, s, "strip", [[1.645, 1.64], [1.68, 1.64], [1.68, 3.05], [1.645, 3.05]], 0.005);
        sidePatch(n, s, "hairline", [[2.24, 1.42], [2.29, 1.42], [2.29, 1.5], [2.24, 1.5]], 0.004);
      });
      m.scope("grilles", () => {
        sidePatch(n, s, "grille", [[2.47, 2.66], [2.63, 2.66], [2.62, 3.0], [2.46, 3.0]], 0.004);
        sidePatch(n, s, "grille", [[2.5, 1.44], [2.66, 1.44], [2.64, 2.44], [2.48, 2.44]], 0.004);
      });
      m.scope("steps", () => {
        step(m, n, s, 1.45, 2.35, 0.7, 0.06, [1.72, 2.05]);
        step(m, n, s, 1.3, 2.4, FOOT + 0.05, 0.1, null);
      });
      line(CAB_JOIN - 0.02, CAB_JOIN - 0.004, SEAM_Y, 3.4);
    });
}

// --- the surface ----------------------------------------------------------------------------

/** The bonnet's cross-section at its join: the body's own, the skirt under it. */
const section = (): Pt[] => [[FOOT_W, FOOT], ...halfSlice(profile("kCar"), CAB_JOIN).slice(2)];

const FACE: BusFace = (() => {
  const s: SeriesCabFace = {
    dJoin: CAB_JOIN, dSide: 1.6,
    profile: AEL_PROFILE,
    corner: section().map(([z, y]): Pt => [y, Math.max(0.05, z - AEL_PLAN.flat)]),
    cornerDepth: [[FOOT, AEL_PLAN.depth], [SHOULDER, AEL_PLAN.depth], [3.55, 0.3], [CROWN, 0.02]],
    bulge: [[FOOT, AEL_PLAN.bulge], [SHOULDER, AEL_PLAN.bulge], [CROWN, 0]],
    cols: [5, 5, 1, 1],
    rowCrossings: true,
    tolerance: 0.012,
    rows: [0.5, 0.62, 0.78, 0.95, 1.07, 1.33, 1.68, 2.05, 2.5, 2.9, 3.3, 3.55, 3.63, 3.67],
    roofFrom: CROWN + 1,
    panes: [],
    layers: LAYERS,
    fittings,
  };
  return { face: s, bands: [[0, CROWN + 1, "blue"]], roof: "dome" };
})();

/** Draws a cab car's front, its tip at model x X(0), the car facing +X. */
export function drawFront(m: MeshBuilder, X: (d: number) => number): void {
  m.scope("face", () => drawFaceOn(m, FACE, 1, X(0), section()));
  // the bulkhead behind the bonnet's foot, under the body's floor
  m.scope("bulkhead", () => {
    const [a, b] = [Math.min(X(CAB_JOIN), X(CAB_JOIN - 0.05)), Math.max(X(CAB_JOIN), X(CAB_JOIN - 0.05))];
    // a plate the bonnet's own outline wide, a hair inside its skin
    const [lo, hi] = [FOOT + 0.01, BOTTOM + 0.02];
    const ring: Array<[number, number]> = [[FOOT_W - 0.01, lo], [SEAM_W - 0.035, hi], [0.035 - SEAM_W, hi], [0.01 - FOOT_W, lo]];
    m.sweep("under", "x", ring, a, ring, b);
  });
}
