// The Class 378 Capitalstar (Bombardier's Electrostar for London Overground) on the series kit
// (shinkansen.ts), with its own cab face (seriesCab.ts): the emergency door flat in the middle, the
// two halves of the glass swept back from it to the corners, the yellow panel with the angular lamp
// clusters under it, the domed cab roof with the headlight, the orange sweep down the cab side, and
// the deep blue valance round the coupler's pocket. Registered in ukUnits.ts. See
// docs/models/recognisable-trains.md, "br-class-378".
//
// Heights over the rail, d behind the tip (the emergency door's foot). The paint is unit 378 204's
// (photo-class-378-204-brondesbury-park.jpg); the face is measured on 378 146 head on (310 px/m), the
// sides on 38117 (photo-c-378017-...) and on the Battersea Bridge photograph (assets/br-class-378/).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { crownPane, halfSlice, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** The cab module's seam, where the face meets the body; the cars over the coupling planes; the kit's body of an intermediate car. */
const JOIN = 1.72;
const END_LENGTH = 20.4;
const MID_LENGTH = 20.1;
const MID_BODY = MID_LENGTH - 0.5;
/** The coupling plane ahead of the tip, and the end car's body behind the face. */
const REACH = 0.07;
const END_BODY = END_LENGTH - 0.25 - REACH - JOIN;

const NUMBER = "378 204";

/** The paint lines: the blue's top and the orange line over it, the window band's foot, the cantrail line. */
const BLUE = 1.4;
const LINE = 1.465;
const SILL = 1.89;
const RAIL: readonly [number, number] = [3.19, 3.24];
/** The body's bottom and the crown. */
const BOTTOM = 1.0;
const CROWN = 3.774;

// ---------------------------------------------------------------------------
// The cab face

/** The emergency door's half width; how far the face falls back from its edge, per metre out. */
const DOOR = 0.42;
const SWEEP = 0.42;
/** Nearly upright to the cantrail, then the cab roof's dome, full height at the seam. */
const PROFILE: Pt[] = [[BOTTOM, 0.03], [1.3, 0], [1.9, 0.02], [2.5, 0.06], [3.24, 0.14], [3.4, 0.2], [3.53, 0.3], [3.64, 0.5], [3.72, 0.85], [CROWN, JOIN]];

/** How far a point lies behind the face's centre line: across the door below zero, then back round the corner and along the cab side. */
const run = (q: NoseQuery): number => (Math.abs(q.lat) < DOOR ? (Math.abs(q.lat) - DOOR) * SWEEP : q.d - edgeAt(PROFILE, q.y));

/** The blue's top round the front; the orange sweep's lower and upper edge: heights by `run`. */
const BLUE_TOP: Pt[] = [[-0.18, 1.17], [0, 1.175], [0.2, 1.2], [0.36, 1.25], [0.55, 1.3], [0.9, 1.36], [1.25, BLUE]];
const SWEEP_LOW: Pt[] = [[-0.18, 1.17], [0, 1.18], [0.2, 1.225], [0.28, 1.25], [0.36, 1.3], [0.45, 1.38], [0.55, 1.5], [0.64, 1.7], [0.7, SILL], [0.85, 2.4], [1.0, 2.8], [1.15, 3.25], [1.2, 9]];
const SWEEP_TOP: Pt[] = [[-0.18, 1.25], [0, 1.262], [0.2, 1.29], [0.28, 1.315], [0.34, 1.365], [0.39, 1.5], [0.44, 1.72], [0.47, SILL], [0.6, 2.45], [0.72, 2.85], [0.82, 3.25], [0.86, 9]];
/** The side's orange line running out to a point ahead of the cab door. */
const TAPER: Pt[] = [[0.75, 0], [1.3, LINE - BLUE]];

/** Inside a polygon. */
function inside(x: number, y: number, pts: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!, [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** A lamp cluster's black housing (viewer's right) and the reflector behind its glass, high at the corner and stepping down inward. */
const CLUSTER: Pt[] = [[0.57, 1.3], [1.14, 1.36], [1.19, 1.69], [1.05, 1.68], [0.93, 1.64], [0.82, 1.57], [0.64, 1.49]];
const REFLECTOR: Pt[] = [[0.625, 1.345], [1.1, 1.39], [1.14, 1.645], [1.05, 1.635], [0.95, 1.595], [0.84, 1.525], [0.675, 1.45]];
/** The headlight's housing in the cab roof. */
const HEADLIGHT: Pt[] = [[-0.24, 3.39], [0.24, 3.39], [0.26, 3.45], [0.2, 3.57], [0.1, 3.62], [-0.1, 3.62], [-0.2, 3.57], [-0.26, 3.45]];

const onFace = { face: true } as const;
const poly = (mat: string, name: string, pts: readonly Pt[]): NoseLayer => {
  const ys = pts.map((p) => p[1]);
  return { mat, name, where: { ...onFace, y: [Math.min(...ys), Math.max(...ys)] }, inside: (q) => Math.abs(q.u) <= 2 && inside(Math.abs(q.lat), q.y, pts) };
};

/** A windscreen's glass: from beside the door to the corner's start (edges on the grid's own columns, u), its corners cut by 5 cm. */
const FACE_COLS = 11;
const PANE = { u: [5 / FACE_COLS, 1], y: [2.12, 3.12] } as const;
const paneCut = (u: number): number => Math.max(0, 0.05 - Math.min(u - PANE.u[0], PANE.u[1] - u));

const LAYERS: NoseLayer[] = [
  { mat: "white", name: "white side", where: { y: [1.1, SILL] }, inside: (q) => q.y < SILL && q.y < edgeAt(SWEEP_LOW, run(q)) },
  { mat: "black", name: "black side", where: { y: [SILL, RAIL[0]] }, inside: (q) => q.y >= SILL && q.y < RAIL[0] && q.y < edgeAt(SWEEP_LOW, run(q)) },
  { mat: "blue", name: "blue", where: { y: [0, BLUE] }, inside: (q) => q.y < edgeAt(BLUE_TOP, run(q)) },
  { mat: "orange", name: "orange line", where: { side: true, y: [1.2, LINE] }, inside: (q) => { const r = run(q), y = edgeAt(BLUE_TOP, r); return r > 0.75 && q.y >= y && q.y < y + edgeAt(TAPER, r); } },
  { mat: "orange", name: "orange sweep", where: { y: [1.1, RAIL[0]] }, inside: (q) => { const r = run(q); return q.y < RAIL[0] && q.y >= edgeAt(SWEEP_LOW, r) && q.y < edgeAt(SWEEP_TOP, r); } },
  { mat: "orange", name: "cantrail line", where: { y: [RAIL[0], RAIL[1]] }, inside: (q) => q.y >= RAIL[0] && q.y < RAIL[1] },
  { mat: "dome", name: "dome", where: { y: [RAIL[1], 9] }, inside: (q) => q.y >= RAIL[1] },
  ...[-1, 1].map((s): NoseLayer => ({ mat: "screen", name: s < 0 ? "left screen" : "right screen", where: { ...onFace, y: PANE.y }, inside: (q) => q.u * s >= PANE.u[0] && q.u * s <= PANE.u[1] && q.y >= PANE.y[0] + paneCut(q.u * s) && q.y <= PANE.y[1] - paneCut(q.u * s) })),
  poly("cabMask", "lamp housings", CLUSTER),
  poly("reflector", "reflectors", REFLECTOR),
  poly("domePane", "headlight housing", HEADLIGHT),
  { mat: "seam", name: "cab seam", where: { side: true }, inside: (q) => q.d >= JOIN - 0.035 },
];

/** A strip from a to b, w wide, as triangles cut n times along it. */
function strip(a: Pt, b: Pt, w: number, n = 6): Pt[] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]], k = w / 2 / Math.hypot(dx, dy), [nx, ny] = [-dy * k, dx * k];
  const at = (t: number, s: number): Pt => [a[0] + dx * t + s * nx, a[1] + dy * t + s * ny];
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 1) / n];
    out.push(at(t0, 1), at(t0, -1), at(t1, -1), at(t0, 1), at(t1, -1), at(t1, 1));
  }
  return out;
}

const rect = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** A quad with its flat normal, facing the way `out` points. */
function quad(m: MeshBuilder, mat: string, p: readonly [Vec3, Vec3, Vec3, Vec3], out: Vec3): void {
  const u: Vec3 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]], v: Vec3 = [p[3][0] - p[1][0], p[3][1] - p[1][1], p[3][2] - p[1][2]];
  const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n);
  if (l < 1e-9) return;
  const k = (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1) / l;
  m.facets(mat, [p[0], p[1], p[2], p[0], p[2], p[3]], [n[0] * k, n[1] * k, n[2] * k]);
}

/** The coupler pocket's half width and the valance's rows: height, its lean in at the corner, its fall back, its rear end's d. */
const POCKET = 0.5;
const VALANCE: ReadonlyArray<readonly [number, number, number, number]> = [
  [BOTTOM + 0.02, 0, 0, 1.56], [0.76, 0, 0, 1.4], [0.69, 0.03, 0.035, 1.34], [0.28, 0.13, 0.15, 1.08],
];

/** The valance: on either side of the pocket a shell following the face's plan round the corner, its rear end sloping forward to the foot; a sill under the coupler. */
function valance(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, xTip = n.s.xTip, y0 = BOTTOM + 0.001, thick = 0.06;
  const P = (lat: number, d: number, y: number): Vec3 => [e * (xTip - d), y, -e * lat];
  for (const s of [-1, 1])
    m.scope(s < 0 ? "left" : "right", () => {
      const plan: Pt[] = [n.uAt(POCKET, y0), 0.75, 1, 1.3, 1.6, 2].map((u): Pt => { const q = n.at(u, y0); return [q.lat, q.d]; });
      const hw = plan[plan.length - 1]![0];
      const rows = VALANCE.map(([y, lean, back, rear]) => {
        const pts = plan.map(([l, d]): Pt => [l - lean * ((l - POCKET) / (hw - POCKET)), d + back]);
        pts.push([hw - lean, Math.max(rear, pts[pts.length - 1]![1] + 0.05)]);
        // the inner skin, set in along the plan's normal
        const inner = pts.map((p, i): Pt => {
          const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!;
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          return [i === 0 ? p[0] : p[0] - ((b[1] - a[1]) / l) * thick, p[1] + ((b[0] - a[0]) / l) * thick];
        });
        return { y, pts, inner };
      });
      const V = (p: Pt, y: number) => P(s * p[0], p[1], y);
      const outward = (a: Pt, b: Pt): Vec3 => [e * (b[0] - a[0]), 0, -e * s * (b[1] - a[1])];
      for (let j = 0; j + 1 < rows.length; j++) {
        const [r, t] = [rows[j]!, rows[j + 1]!], k = r.pts.length;
        for (let i = 0; i + 1 < k; i++) {
          const o = outward(r.pts[i]!, r.pts[i + 1]!);
          quad(m, "blue", [V(r.pts[i]!, r.y), V(r.pts[i + 1]!, r.y), V(t.pts[i + 1]!, t.y), V(t.pts[i]!, t.y)], o);
          quad(m, "under", [V(r.inner[i]!, r.y), V(r.inner[i + 1]!, r.y), V(t.inner[i + 1]!, t.y), V(t.inner[i]!, t.y)], [-o[0], 0, -o[2]]);
        }
        quad(m, "blue", [V(r.pts[0]!, r.y), V(r.inner[0]!, r.y), V(t.inner[0]!, t.y), V(t.pts[0]!, t.y)], [0, 0, e * s]);
        quad(m, "blue", [V(r.pts[k - 1]!, r.y), V(r.inner[k - 1]!, r.y), V(t.inner[k - 1]!, t.y), V(t.pts[k - 1]!, t.y)], [-e, 0, 0]);
      }
      for (const [r, up] of [[rows[0]!, 1], [rows[rows.length - 1]!, -1]] as const)
        for (let i = 0; i + 1 < r.pts.length; i++) quad(m, "blue", [V(r.pts[i]!, r.y), V(r.pts[i + 1]!, r.y), V(r.inner[i + 1]!, r.y), V(r.inner[i]!, r.y)], [0, up, 0]);
    });
  const box = (mat: string, d0: number, d1: number, ya: number, yb: number, l0: number, l1: number) =>
    block(m, mat, Math.min(e * (xTip - d0), e * (xTip - d1)), Math.max(e * (xTip - d0), e * (xTip - d1)), ya, yb, l0, l1);
  m.scope("sill", () => {
    box("blue", 0.17, 0.25, 0.285, 0.37, -POCKET - 0.01, POCKET + 0.01);
    // the pocket's rounded lower corners
    for (const s of [-1, 1]) m.slab("blue", [P(s * (POCKET + 0.01), 0.165, 0.36), P(s * (POCKET - 0.13), 0.165, 0.36), P(s * (POCKET + 0.01), 0.15, 0.5)], [-e * 0.07, 0, 0]);
  });
  m.scope("pocket", () => box("under", 0.78, 0.84, 0.3, BOTTOM + 0.03, -1.04, 1.04));
  m.scope("pocket floor", () => box("under", 0.24, 0.8, 0.3, 0.325, -POCKET, POCKET));
}

/** The Dellner coupler: its shank, the square head with the cone and the cup side by side, the electric head's box under it. */
function dellner(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, x = (d: number) => e * (n.s.xTip - d);
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(x(d0), x(d1)), Math.max(x(d0), x(d1)), y0, y1, z0, z1);
  box("knuckle", 0.16, 0.8, COUPLER - 0.09, COUPLER + 0.09, -0.1, 0.1);
  box("couplerPlate", -0.045, 0.16, COUPLER - 0.165, COUPLER + 0.165, -0.23, 0.23);
  // the cone to the viewer's left, the cup to the right
  const disc = (z: number, r: number): Array<[number, number]> => Array.from({ length: 12 }, (_, i): [number, number] => [e * (z + r * Math.cos((2 * Math.PI * i) / 12)), COUPLER + r * Math.sin((2 * Math.PI * i) / 12)]);
  const along = (mat: string, z: number, r0: number, r1: number, d0: number, d1: number) => (e > 0 ? m.sweep(mat, "x", disc(z, r1), x(d1), disc(z, r0), x(d0)) : m.sweep(mat, "x", disc(z, r0), x(d0), disc(z, r1), x(d1)));
  m.scope("cone", () => along("knuckle", 0.11, 0.055, 0.095, -REACH, -0.04));
  m.scope("cup", () => along("under", -0.11, 0.1, 0.1, -0.05, -0.04));
  m.scope("electric head", () => { box("under", -0.03, 0.3, COUPLER - 0.33, COUPLER - 0.19, -0.27, 0.27); box("yellow", -0.036, -0.029, COUPLER - 0.3, COUPLER - 0.22, -0.045, 0.045); });
}
const COUPLER = 0.83;

/** Triangles in (d, y) laid on the cab side, side sd (+1 the viewer's right seen from ahead). */
function onCabSide(m: MeshBuilder, n: CabNose, sd: number, mat: string, tris: readonly Pt[], proud: number): void {
  const e = n.s.e;
  const at = (d: number, y: number): Vec3 => {
    // u from the corner's end to the join: d grows with it
    let [a, b] = [1, 4];
    for (let i = 0; i < 24; i++) { const u = (a + b) / 2; if (n.at(u, y).d < d) a = u; else b = u; }
    const u = (a + b) / 2, p = n.at(sd * u, y).p, nn = n.normal(sd * Math.min(3.9, u), y);
    return [p[0] + nn[0] * proud, p[1] + nn[1] * proud, p[2] + nn[2] * proud];
  };
  m.facets(mat, tris.map(([d, y]) => at(d, y)), [0, 0, -e * sd]);
}

function cabFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("emergency door", () => {
    const ys = [1.04, 1.3, SILL, 2.5, 3.24, 3.33];
    for (const s of [-1, 1]) for (let i = 1; i < ys.length; i++) n.plate("doorSeam", s * DOOR, (ys[i - 1]! + ys[i]!) / 2, rect(0.034, ys[i]! - ys[i - 1]!), 0.012, 0.03);
    n.decal("doorSeam", strip([-DOOR - 0.017, 3.33], [DOOR + 0.017, 3.33], 0.03, 1), 0.012);
    // the hatch in its foot and the two labels at its head
    const [a, b, y0, y1] = [-0.27, -0.06, 1.43, 1.86];
    for (const [p, q] of [[[a, y0], [a, y1]], [[b, y0], [b, y1]], [[a, y0], [b, y0]], [[a, y1], [b, y1]]] as Array<[Pt, Pt]>) n.decal("yellowSeam", strip(p, q, 0.01, 1), 0.006);
    for (const s of [-1, 1]) {
      n.decal("white", strip([s * 0.34, 3.115], [s * 0.34, 3.175], 0.065, 1), 0.008);
      n.decal("yellow", strip([s * 0.34, 3.055], [s * 0.34, 3.115], 0.065, 1), 0.008);
    }
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left" : "right", () => {
        m.scope("head", () => n.lamp(s * 1.0, 1.515, 0.112, "lampHead", "cabMask", 14, -0.015));
        m.scope("tail", () => n.lamp(s * 0.77, 1.435, 0.075, "lampRed", "cabMask", 12, -0.015));
      });
    // the marker light over the cluster, on one side only
    m.scope("marker", () => n.lamp(-0.72, 1.755, 0.105, "markerLens", "cabMask", 14, -0.01));
    m.scope("headlight", () => n.plate("lampHead", 0, 3.51, rect(0.27, 0.12), 0.012, 0.03));
  });
  m.scope("destination", () => {
    n.decal("cabMask", strip([-0.98, 2.98], [-0.62, 2.98], 0.15, 3), 0.005);
    n.decal("amber", strip([-0.94, 2.98], [-0.66, 2.98], 0.045, 3), 0.009);
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      n.decal("wiper", strip([s * 0.86, 2.02], [s * 0.55, 2.64], 0.02, 4), 0.025);
      n.decal("wiper", strip([s * 0.82, 2.02], [s * 0.52, 2.58], 0.014, 4), 0.022);
      n.decal("wiper", strip([s * 0.53, 2.3], [s * 0.54, 3.02], 0.022, 4), 0.028);
    }
  });
  m.scope("valance", () => valance(m, n));
  m.scope("coupler head", () => dellner(m, n));
  // the running number on the blue under the cab side, read from outside, and the blue cap behind it
  const h = 0.11, w = h * 0.58, gap = h * 0.18;
  for (const sd of [1, -1])
    m.scope(sd > 0 ? "number right" : "number left", () => {
      const tris = strokeText(NUMBER, 0, 1.18, h, w, gap, false, h * 0.15).map(([u, y]): Pt => [sd > 0 ? 0.82 + u : 1.42 - u, y]);
      onCabSide(m, n, sd, "silver", tris, 0.006);
      const disc: Pt[] = [];
      for (let i = 0; i < 12; i++) { const a = (2 * Math.PI * i) / 12, b = (2 * Math.PI * (i + 1)) / 12; disc.push([1.56, 1.24], [1.56 + 0.1 * Math.cos(a), 1.24 + 0.075 * Math.sin(a)], [1.56 + 0.1 * Math.cos(b), 1.24 + 0.075 * Math.sin(b)]); }
      onCabSide(m, n, sd, "blueCap", disc, 0.02);
    });
}

const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 1.0, reach: REACH, roofFrom: RAIL[1],
  profile: PROFILE,
  corner: [[BOTTOM, 0.3], [3.24, 0.3], [3.53, 0.25], [CROWN, 0.02]],
  cornerDepth: [[BOTTOM, 0.42], [3.24, 0.42], [3.53, 0.35], [CROWN, 0.02]],
  // flat across the emergency door, the glass on either side swept back from it
  reshape: (lat, _y, d) => d + SWEEP * Math.max(0, lat - DOOR),
  cols: [FACE_COLS, 4, 1, 2], tolerance: 0.02,
  rows: [BOTTOM, 1.12, 1.35, SILL, 2.5, 3.24, 3.33, 3.4, 3.47, 3.53, 3.59, 3.64, 3.68, 3.72, 3.75, CROWN],
  bands: () => [[0, SILL, "yellow"], [SILL, RAIL[1], "black"]],
  panes: [],
  lodGlass: { hw: 1.1, y: [2.1, 3.12] },
  layers: LAYERS,
  fittings: cabFittings,
  lod: {
    profile: [[BOTTOM, 0], [SILL, 0], [3.24, 0.14], [3.6, 0.45], [CROWN, JOIN]], rows: [BOTTOM, 1.2, SILL, 3.24, 3.6, CROWN], bulge: 0.28,
    corner: [[BOTTOM, 0.3], [3.24, 0.3], [CROWN, 0.02]], cornerDepth: [[BOTTOM, 0.42], [3.24, 0.42], [CROWN, 0.02]],
  },
  lodBands: [[0, 1.2, "blue"], [1.2, 1.27, "orange"], [1.27, SILL, "yellow"], [SILL, RAIL[1], "black"]],
};

// ---------------------------------------------------------------------------
// The sides, the roof and the underframe

/** One car end's half from the door to the end wall (offsets out from the door's outer edge): two narrow windows and a hopper. */
const TAIL: Array<readonly [number, number]> = [[0.32, 0.84], [1.12, 1.64], [1.92, 3.36]];
/** The doors' outer edge from an inner end wall, their width, and the 9.0 m between their centres. */
const DOOR_AT = 4.55;
const DOOR_W = 1.5;
const DOOR_PITCH = 9.0;
/** Between the doors, from their mid point: narrow, hopper, fixed, hopper, narrow (half widths). */
const MIDDLE: Array<readonly [number, number, boolean]> = [[-3.08, 0.29, false], [-1.86, 0.76, true], [0, 0.8, false], [1.86, 0.76, true], [3.08, 0.29, false]];

interface Row { doors: Array<readonly [number, number, number]>; windows: Array<readonly [number, number]>; hoppers: Array<readonly [number, number]>; mid: number }

/** The windows between the doors about `mid`, and the inner end's (`rear` the inner end wall's d). */
function row(mid: number, rear: number, front?: number): Row {
  const w = MIDDLE.map(([o, h]) => [mid + o - h, mid + o + h] as const);
  const hop = MIDDLE.flatMap(([o, h, k]) => (k ? [[mid + o - h, mid + o + h] as const] : []));
  const r = TAIL.map(([a, b]) => [rear - DOOR_AT + a, rear - DOOR_AT + b] as const);
  // the front section of an intermediate car mirrors the rear; the driving car has a narrow window and a hopper behind its cab door
  const f = front === undefined ? [[2.81 - JOIN, 4.12 - JOIN] as const, [4.35 - JOIN, 4.9 - JOIN] as const] : TAIL.map(([a, b]) => [front + DOOR_AT - b, front + DOOR_AT - a] as const).reverse();
  const c0 = mid - DOOR_PITCH / 2, c1 = mid + DOOR_PITCH / 2;
  return {
    mid, windows: [...f, ...w, ...r], hoppers: [f[0]!, ...hop, r[2]!],
    doors: [[c0 - DOOR_W / 2, c0 + DOOR_W / 2, 1], [c1 - DOOR_W / 2, c1 + DOOR_W / 2, -1]],
  };
}
const END = row(END_BODY - DOOR_AT - DOOR_W / 2 - DOOR_PITCH / 2, END_BODY);
const MID = row(MID_BODY / 2, MID_BODY, 0);

/** The half width of the open gangways' bellows. */
const GANGWAY = 1.02;

/** The roundel on the white under the middle window, centred at d. */
function roundel(m: MeshBuilder, b: SliceBody, X: (d: number) => number, sd: number, d: number): void {
  const y = 1.675, ring: Pt[] = [], k = 20;
  for (let i = 0; i < k; i++) {
    const [a, e] = [(2 * Math.PI * i) / k, (2 * Math.PI * (i + 1)) / k];
    const p = (r: number, t: number): Pt => [d + r * Math.cos(t), y + r * Math.sin(t)];
    ring.push(p(0.17, a), p(0.17, e), p(0.115, e), p(0.17, a), p(0.115, e), p(0.115, a));
  }
  sideDecal(m, b, X, sd, "orange", ring, 0.003);
  sideDecal(m, b, X, sd, "blue", [[d - 0.21, y - 0.035], [d + 0.21, y - 0.035], [d + 0.21, y + 0.035], [d - 0.21, y - 0.035], [d + 0.21, y + 0.035], [d - 0.21, y + 0.035]], 0.006);
}

/** An air conditioning module sunk in the roof from d0 to d1: its low raised cover, and the louvres along both its edges. */
function airCon(m: MeshBuilder, b: SliceBody, X: (d: number) => number, d0: number, d1: number): void {
  const [x0, x1] = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const top: Array<[number, number]> = [[-0.72, CROWN - 0.2], [0.72, CROWN - 0.2], [0.55, CROWN + 0.03], [0.25, CROWN + 0.06], [-0.25, CROWN + 0.06], [-0.55, CROWN + 0.03]];
  m.sweep("roofUnit", "x", top, x0, top, x1);
  const n = Math.round((d1 - d0) / 1.0);
  for (const sd of [1, -1]) for (let i = 0; i < n; i++) {
    const a = d0 + ((d1 - d0) * i) / n;
    crownPane(m, b, X, sd, "louvre", [a + 0.08, a + 0.92], [0.82, 0.98], 0.004);
  }
  for (const k of [0.25, 0.75]) block(m, "louvre", x0 + (x1 - x0) * k - 0.45, x0 + (x1 - x0) * k + 0.45, CROWN + 0.05, CROWN + 0.068, -0.22, 0.22);
}

function fittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const r = car.end ? END : MID, L = car.length;
  for (const sd of [1, -1])
    m.scope(sd > 0 ? "right fittings" : "left fittings", () => {
      m.scope("hoppers", () => { for (const [a, e] of r.hoppers) sidePanel(m, b, X, sd, "winFrame", a + 0.04, e - 0.04, 2.455, 2.5, 0.016, 0.006); });
      // the white jambs of the pocket doors
      m.scope("door jambs", () => { for (const [a, e] of r.doors) for (const d of [a - 0.05, e]) sidePanel(m, b, X, sd, "white", d, d + 0.05, SILL, 3.11, 0.003, 0.003); });
      // the seams of the end modules, and the cab door's
      const line = (d: number, y1 = RAIL[0]) => sidePanel(m, b, X, sd, "seam", d - 0.009, d + 0.009, 1.36, y1, 0.005, 0.005);
      m.scope("seams", () => { line(L - 0.9); if (car.end) line(2.56 - JOIN); else line(0.9); });
      m.scope("roundel", () => roundel(m, b, X, sd, r.mid));
      if (!car.end) return;
      m.scope("cab door", () => {
        const [a, e] = [1.84 - JOIN, 2.3 - JOIN];
        sidePanel(m, b, X, sd, "winFrame", a, e, 1.95, 2.98, 0.007, 0.03);
        for (const [y0, y1] of [[1.985, 2.37], [2.41, 2.945]] as const) sidePanel(m, b, X, sd, "glass", a + 0.035, e - 0.035, y0, y1, 0.012, 0.004);
        sidePanel(m, b, X, sd, "seam", (a + e) / 2 - 0.012, (a + e) / 2 + 0.012, 1.62, 1.76, 0.006, 0.004);
      });
      // the orange board over the windows behind the front door
      m.scope("board", () => sidePanel(m, b, X, sd, "orange", 8.6 - JOIN, 9.9 - JOIN, 2.85, 3.02, 0.005, 0.005));
    });
  m.scope("roof equipment", () => {
    if (car.end) { airCon(m, b, X, 2.15 - JOIN, 6.3 - JOIN); airCon(m, b, X, L - 6.0, L - 2.9); } else { airCon(m, b, X, 2.9, 6.0); airCon(m, b, X, L - 6.0, L - 2.9); }
  });
  // the inner ends: the grey end wall and the open gangway's wide bellows, as much of them as stands in front of it
  m.scope("gangways", () => {
    const wall = halfSlice(b, L / 2).slice(1).map(([z, y]): Pt => [z * 0.985, 2.3 + (y - 2.3) * 0.985]);
    const ring = [...wall, ...wall.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])];
    for (const d of car.end ? [L] : [0, L]) {
      const out = d === 0 ? 1 : -1, x = X(d);
      const slab = (mat: string, r: Pt[], x0: number, x1: number) => m.sweep(mat, "x", r, Math.min(x0, x1), r, Math.max(x0, x1));
      slab("endWall", ring, x - out * 0.01, x + out * 0.012);
      const hw = GANGWAY - 0.06, top = 3.3;
      const bellows: Pt[] = [[-hw, 1.12], [hw, 1.12], [hw, top - 0.2], [hw - 0.2, top], [-hw + 0.2, top], [-hw, top - 0.2]];
      const grown = bellows.map(([z, y]): Pt => [z * 1.03, 2.2 + (y - 2.2) * 1.03]);
      for (let i = 0; i < 3; i++) slab("bellowsDark", i % 2 ? bellows : grown, x + out * (0.01 + i * 0.045), x + out * (0.055 + i * 0.045));
    }
  });
  m.scope("underframe", () => {
    const L = car.length, [t0, t1] = car.trucks as [number, number], u = t0 + 2.1, v = t1 - 2.1, at = (k: number) => u + (v - u) * k;
    const span = (mat: string, a: number, e: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(a), X(e)), Math.max(X(a), X(e)), y0, y1, z0, z1);
    // the floor's underside, closing the body from below
    span("under", 0.01, L - 0.01, BOTTOM - 0.02, BOTTOM + 0.004, -1.285, 1.285);
    // the body's floor stands higher than the cab's: the cab's back wall between the two
    if (car.end) span("under", -0.012, 0.012, BOTTOM - 0.01, 1.15, -1.28, 1.28);
    span("under", u, v, 0.6, BOTTOM + 0.02, -0.85, 0.85);
    // the light grey equipment cases hung along both sides, a dark one between them
    for (const sd of [1, -1]) for (const [a, e, y0, mat] of [[0.02, 0.09, 0.42, "case"], [0.13, 0.32, 0.4, "case"], [0.34, 0.44, 0.36, "case"], [0.46, 0.6, 0.42, "caseDark"], [0.62, 0.83, 0.36, "case"], [0.86, 0.95, 0.42, "case"]] as const) {
      const [z0, z1] = sd > 0 ? [0.8, 1.17] : [-1.17, -0.8];
      span(mat, at(a), at(e), y0, 0.93, z0, z1);
    }
  });
}

/** London Overground, unit 378 204: blue, the orange line, white, black from the window sills to the orange cantrail line, orange doors. */
const OVERGROUND: ShinkansenLivery = {
  title: "London Overground", number: NUMBER,
  palette: {
    blue: c("#1433a8"), blueCap: c("#2450cf"), orange: c("#f2691c"), white: c("#ecedeb"), black: c("#17191b", 0.3), yellow: c("#f5c81e"), dome: c("#1c2028", 0.3),
    roofG: c("#b3b8bb", 0.55), roofUnit: c("#a3a8ab", 0.6), louvre: c("#3f4447", 0.7), cabMask: c("#131517", 0.35), screen: { ...c("#4b565c", 0.12), glass: true }, reflector: c("#8d9396", 0.4), domePane: c("#454b51", 0.3),
    seam: c("#0e1011", 0.5), doorSeam: c("#33383c", 0.5), yellowSeam: c("#a8860f"), markerLens: c("#565d61", 0.3), amber: c("#d98a24"), wiper: c("#0d0f10", 0.5), silver: c("#cdd3d9", 0.4),
    winFrame: c("#4d555a", 0.4), case: c("#a5a9a8", 0.6), endWall: c("#a3a8ab", 0.6), bellowsDark: c("#2b2d30", 0.9), caseDark: c("#4a4e50", 0.7), couplerPlate: c("#a9adae", 0.5), lettering: c("#24272a"),
  },
  bands: [[0, BLUE, "blue"], [BLUE, LINE, "orange"], [LINE, SILL, "white"], [SILL, RAIL[0], "black"], [RAIL[0], RAIL[1], "orange"], [RAIL[1], 9, "roofG"]],
  doors: [[0, 9, "orange"]],
  roof: "roofG", skirt: "blue",
};

/** The Class 378: driving cars 20.4 m and intermediate cars 20.1 m over the couplers, 2.8 m wide, two pocket doors a side, up to five cars. */
export const C378: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W: 1.394, Y: 1.35, S: RAIL[1], C: CROWN, lean: 0.96, B: BOTTOM, A: 1.13, tiltSection: { wa: 0.975, wl: 0.92, roofPower: 1.65 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: [[1.95, 2.77]], windowW: 1.5, pitch: 1.86, windowCornerR: 0.07, windowFrameMat: "winFrame",
  door: [1.15, 3.11, 1.97, 2.97], doorW: DOOR_W, doorGlassW: 0.38, doorGlassPair: 0.76,
  layout: { end: { doors: END.doors, windows: END.windows }, middle: { doors: MID.doors, windows: MID.windows } },
  // the bogies 14.173 m apart, the inner ones 2.96 m from the coupling planes
  bogieCentres: 14.173, endBogies: [END_BODY - 2.713 - 14.173, END_BODY - 2.713], midBogies: [MID_BODY / 2 - 14.173 / 2, MID_BODY / 2 + 14.173 / 2],
  wheelR: 0.42, wheelbase: 2.6, couplerY: COUPLER, cars: [3, 4, 5], numberAt: [7.9, 1.62, 0.12],
  // one open saloon: bellows nearly as wide as the cars
  jointShroudProfile: [[-GANGWAY, 1.05], [GANGWAY, 1.05], [GANGWAY, 3.18], [GANGWAY - 0.2, 3.4], [-GANGWAY + 0.2, 3.4], [-GANGWAY, 3.18]],
  fittings,
  lodEndPatches: [{ d: [0.2, 1.3], hw: 1.14, y: [0.3, BOTTOM], mat: "blue" }],
  liveries: { overground: OVERGROUND },
  weight: { end: 45.5, middle: 40.7 }, power: 480, maxspeed: 121,
};
