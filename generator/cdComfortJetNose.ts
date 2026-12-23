// The cab end of the CD ComfortJet's driving trailer Afmpz (cdComfortJet.ts): its own face, not the
// OBB Nightjet control car's. A tall, nearly rectangular two-pane windscreen in a flat front over the
// white panel with the CD emblem and the number, the V-shaped louvred grille running into the tall lamp
// units round the corners, the dome with the head lamp's panel, and under it all the separate buffers,
// the screw coupling, the brake hoses and the yellow snowplough.
//
// Measured on 80-90 009-2 at Decin hl.n., 80-90 019-1 at InnoTrans 2024 and 80-90 0xx at Praha-Sedlec
// (assets/cd-comfortjet/SOURCES.md): the three cameras solved together (mean error under 3 px, 2 cm at
// the face), the features then read off the surface below on two photographs each. d is metres behind the
// buffer beam's front, lat the distance from the centre line (viewer's right positive), y over the rail.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { CD_EMBLEM, triangulate } from "./cdLogo.ts";

/** Where the dome has reached the full roof and the ribbed roof begins. */
export const JOIN = 3.25;
/** The buffer heads ahead of the beam's front. */
export const BUFFERS = 0.33;
/** The floor's fold line, the cab's lower edge. */
export const FOLD = 0.95;
/** The driving trailer's number. */
export const NUMBER = "80-90 009-2";

/** The CD emblem as triangles (u right, v up; height 1). */
export const EMBLEM_TRIS: Array<[Pt, Pt, Pt]> = CD_EMBLEM.flatMap((poly) => {
  const idx = triangulate(poly);
  const out: Array<[Pt, Pt, Pt]> = [];
  for (let i = 0; i < idx.length; i += 3) out.push([poly[idx[i]!]! as Pt, poly[idx[i + 1]!]! as Pt, poly[idx[i + 2]!]! as Pt]);
  return out;
});

// ---------------------------------------------------------------------------
// the painted skin

/** The front's paint ends where the navy sole begins, over the beam. */
const SOLE = 1.28;
/** The white band's edges: across the front by |lat|, round the corner and up the cab side by d, to the white line at the cant rail. */
const LOW_LAT: Pt[] = [[0, 1.845], [0.29, 1.85], [0.7, 1.92], [1.05, 1.945], [1.22, 2.0], [1.3, 2.04]];
const LOW_D: Pt[] = [[0.43, 2.04], [0.62, 2.17], [0.79, 2.33], [1.01, 2.65], [1.23, 2.97], [1.38, 3.14], [1.55, 3.23], [1.8, 3.27]];
const HIGH_LAT: Pt[] = [[0, 2.31], [1.1, 2.31], [1.24, 2.34], [1.3, 2.38]];
const HIGH_D: Pt[] = [[0.43, 2.38], [0.51, 2.44], [0.66, 2.64], [0.85, 2.93], [1.05, 3.17], [1.25, 3.32], [1.5, 3.39], [1.8, 3.42]];
/** The black field round the cab's side window: its lower edge rising steeply at the back. */
const FIELD_LOW: Pt[] = [[0.78, 2.42], [0.86, 2.34], [1.0, 2.31], [1.35, 2.31], [1.95, 2.36], [2.45, 2.44], [2.64, 2.5], [2.72, 2.6], [2.86, 2.86], [3.02, 3.27]];

const lowEdge = (q: NoseQuery): number => (Math.abs(q.lat) < 1.3 && q.d < 0.43 ? edgeAt(LOW_LAT, Math.abs(q.lat)) : edgeAt(LOW_D, q.d));
const highEdge = (q: NoseQuery): number => (Math.abs(q.lat) < 1.3 && q.d < 0.43 ? edgeAt(HIGH_LAT, Math.abs(q.lat)) : edgeAt(HIGH_D, q.d));

const LAYERS: NoseLayer[] = [
  // the navy front over the white band, its cab roof
  { mat: "cap", name: "navy front", where: { y: [2.3, 5] }, inside: (q) => q.y >= highEdge(q) },
  { mat: "cabMask", name: "side window field", where: { y: [2.3, 3.28] }, inside: (q) => Math.abs(q.lat) > 1.3 && q.d >= 0.78 && q.d <= 3.02 && q.y >= edgeAt(FIELD_LOW, q.d) && q.y < Math.min(3.27, lowEdge(q) + 0.02) },
  { mat: "white", name: "white band", where: { y: [1.84, 3.43] }, inside: (q) => q.y >= lowEdge(q) && q.y < highEdge(q) },
];

const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];
const mirror = (pts: readonly Pt[]): Pt[] => pts.map((_, i): Pt => { const p = pts[pts.length - 1 - i]!; return [-p[0], p[1]]; });
const both = (mat: string, pts: Pt[]) => [{ mat, pts }, { mat, pts: mirror(pts) }];

/** The windscreen: the dark grey frame, 0.97 m tall and nearly rectangular, a pane either side of the pillar. */
const FRAME: Pt[] = [[-1.09, 2.505], [1.09, 2.505], [1.135, 3.485], [-1.135, 3.485]];
const PANE: Pt[] = [[0.045, 2.55], [1.045, 2.55], [1.09, 3.44], [0.045, 3.44]];
/** The tall lamp unit in the face's corner (viewer's right), wider at its head. */
const LAMP: Pt[] = [[1.03, 1.475], [1.3, 1.485], [1.335, 1.53], [1.335, 2.035], [1.08, 1.945]];
/** The head lamp's light panel over the windscreen. */
const ROOF_PANEL: Pt[] = [[-0.29, 3.5], [0.29, 3.5], [0.26, 3.76], [-0.26, 3.76]];

export const COMFORTJET_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 1.32,
  // under the front the cab's sole stands back behind the beam's corner blocks; the front leans forward to 2.3 m, the windscreen back
  profile: [[FOLD, 0.8], [SOLE - 0.01, 0.8], [SOLE + 0.01, 0.27], [1.5, 0.24], [1.85, 0.21], [2.3, 0.17], [2.4, 0.19], [2.505, 0.21], [3.0, 0.42], [3.5, 0.69], [3.607, 0.81], [3.71, 0.97], [3.82, 1.2], [3.93, 1.5], [3.985, 1.72], [4.04, 2.1], [4.05, JOIN]],
  corner: [[SOLE - 0.01, 0.02], [SOLE + 0.01, 0.31], [2.3, 0.31], [2.51, 0.3], [3.0, 0.27], [3.48, 0.24], [3.7, 0.28], [3.9, 0.28], [4.05, 0.25]],
  cornerDepth: [[SOLE - 0.01, 0.02], [SOLE + 0.01, 0.53], [2.3, 0.53], [3.0, 0.62], [3.48, 0.75], [3.7, 0.8], [3.85, 0.75], [4.0, 0.4], [4.05, 0.03]],
  bulge: [[SOLE - 0.01, 0], [SOLE + 0.01, 0.08]],
  // from the shoulder up the rows are the body's own roof points, so that the dome meets the roof without a step
  rows: [FOLD, SOLE - 0.01, SOLE + 0.01, 1.85, 2.3, 2.505, 3.0, 3.42, 3.5, 3.71, 3.82, 3.93, 3.985, 4.04, 4.05],
  cols: [2, 3, 1, 1], tolerance: 0.05, rowCrossings: true,
  roofFrom: 3.42, wrap: true,
  bands: () => [[0, SOLE, "navy"], [SOLE, 9, "sky"]],
  lodBands: [[0, SOLE, "beam"], [SOLE, 1.9, "sky"], [1.9, 2.32, "white"], [2.32, 9, "cap"]],
  lod: {
    profile: [[FOLD, 0], [SOLE, 0], [SOLE + 0.01, 0.25], [2.4, 0.18], [3.5, 0.69], [3.806, 1.25], [4.05, JOIN]],
    corner: [[SOLE, 0.1], [SOLE + 0.01, 0.31], [3.5, 0.3], [4.05, 0.3]], cornerDepth: [[SOLE, 0.1], [SOLE + 0.01, 0.53], [3.5, 0.75], [4.05, 0.03]],
    rows: [0.44, SOLE, 2.32, 3.5, 4.05],
  },
  lodGlass: { hw: 1.09, y: [2.505, 3.485] },
  panes: [],
  layers: LAYERS,
  fittings: (m, n) => fittings(m, n),
};
// the frame, the panes, the lamp units and the head lamp's panel cut exactly into the skin, over the layers' paint
const inside = (pts: readonly Pt[]) => (q: NoseQuery): boolean => {
  let hit = false;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
    if (a[1] > q.y !== b[1] > q.y && q.lat < ((b[0] - a[0]) * (q.y - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit;
  }
  return hit;
};
for (const f of [{ mat: "frame", name: "windscreen frame", pts: FRAME }, ...both("screen", PANE).map((x) => ({ ...x, name: "windscreen" })), ...both("lampG", LAMP).map((x) => ({ ...x, name: "lamp unit" })), { mat: "lampPanel", name: "head lamp panel", pts: ROOF_PANEL }]) {
  const ys = f.pts.map((p) => p[1]);
  LAYERS.push({ mat: f.mat, name: f.name, where: { face: true, y: [Math.min(...ys), Math.max(...ys)] }, inside: inside(f.pts) });
}

// ---------------------------------------------------------------------------
// what stands on the skin

/** A point `proud` off the skin at (lat, y). */
function on(n: CabNose, lat: number, y: number, proud: number): Vec3 {
  const u = n.uAt(lat, y), p = n.at(u, y).p, v = n.normal(u, y);
  return [p[0] + v[0] * proud, p[1] + v[1] * proud, p[2] + v[2] * proud];
}
/** A convex panel standing `proud` off the skin, with its edges. */
function relief(m: MeshBuilder, n: CabNose, mat: string, poly: readonly Pt[], proud: number): void {
  const top = poly.map((p) => on(n, p[0], p[1], proud)), foot = poly.map((p) => on(n, p[0], p[1], -0.005));
  const cl = poly.reduce((a, p) => a + p[0], 0) / poly.length, cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
  const f = n.frameAt(cl, cy), pts: Vec3[] = [];
  for (let i = 1; i + 1 < top.length; i++) pts.push(top[0]!, top[i]!, top[i + 1]!);
  m.facets(mat, pts, f.n);
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length, a = poly[i]!, b = poly[j]!, el = b[1] - a[1], ey = a[0] - b[0];
    const k = el * ((a[0] + b[0]) / 2 - cl) + ey * ((a[1] + b[1]) / 2 - cy) < 0 ? -1 : 1;
    m.facets(mat, [top[i]!, top[j]!, foot[j]!, top[i]!, foot[j]!, foot[i]!], [k * (f.t[0] * el + f.b[0] * ey), k * (f.t[1] * el + f.b[1] * ey), k * (f.t[2] * el + f.b[2] * ey)]);
  }
}
/** A line of paint w wide along points on the skin, each leg cut into `cuts`. */
function line(n: CabNose, mat: string, pts: readonly Pt[], w: number, cuts: number, proud: number): void {
  const tris: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (-(b[1] - a[1]) / l) * (w / 2), y = ((b[0] - a[0]) / l) * (w / 2);
    for (let k = 0; k < cuts; k++) {
      const at = (t: number, s: number): Pt => [a[0] + (b[0] - a[0]) * t + s * x, a[1] + (b[1] - a[1]) * t + s * y], t0 = k / cuts, t1 = (k + 1) / cuts;
      tris.push(at(t0, -1), at(t1, -1), at(t1, 1), at(t0, -1), at(t1, 1), at(t0, 1));
    }
  }
  n.decal(mat, tris, proud);
}
const discTris = (lat: number, y: number, r: number, k: number): Pt[] => {
  const p = (i: number): Pt => [lat + r * Math.cos((2 * Math.PI * i) / k), y + r * Math.sin((2 * Math.PI * i) / k)], out: Pt[] = [];
  // round its centre: the disc follows the curved skin
  for (let i = 0; i < k; i++) out.push([lat, y], p(i), p((i + 1) % k));
  return out;
};

/** The grille: four dark slots a side falling toward the centre wedge; the slats between them and the wedge stand proud. */
const SLOTS_OUT = [1.945, 1.775, 1.615, 1.45], SLOTS_IN = [1.85, 1.722, 1.582, 1.437], SLOT = 0.05;
const outerAt = (y: number): number => 0.985 + (y - SOLE) * 0.115;
const innerAt = (y: number): number => 0.175 + (y - SOLE) * 0.2;

function grille(m: MeshBuilder, n: CabNose): void {
  m.scope("grille", () => {
    for (const k of [1, -1]) {
      const turn = (p: Pt[]): Pt[] => (k > 0 ? p : mirror(p));
      m.scope("recess", () => {
        const tris: Pt[] = [], cuts = 3;
        for (let i = 0; i < cuts; i++) {
          const at = (t: number, top: boolean): Pt => { const y0 = SOLE + 0.03, a = innerAt(y0), b = outerAt(y0), c = innerAt(SLOTS_IN[0]!), d = outerAt(SLOTS_OUT[0]!); return top ? [k * (c + (d - c) * t), SLOTS_IN[0]! + (SLOTS_OUT[0]! - SLOTS_IN[0]!) * t] : [k * (a + (b - a) * t), y0]; };
          const p = at(i / cuts, false), q = at((i + 1) / cuts, false), r = at((i + 1) / cuts, true), s = at(i / cuts, true);
          tris.push(p, q, r, p, r, s);
        }
        n.decal("slot", tris, 0.004);
      });
      m.scope("slats", () => {
        for (let i = 0; i < 4; i++) {
          const yo = SLOTS_OUT[i]! - SLOT, yi = SLOTS_IN[i]! - SLOT, bo = i < 3 ? SLOTS_OUT[i + 1]! : SOLE + 0.025, bi = i < 3 ? SLOTS_IN[i + 1]! : SOLE + 0.025;
          relief(m, n, "sky", turn([[innerAt(bi) + 0.012, bi], [outerAt(bo), bo], [outerAt(yo), yo], [innerAt(yi) + 0.012, yi]]), 0.026);
        }
      });
    }
    m.scope("wedge", () => relief(m, n, "sky", [[-innerAt(SOLE + 0.02), SOLE + 0.02], [innerAt(SOLE + 0.02), SOLE + 0.02], [innerAt(1.85), 1.85], [-innerAt(1.85), 1.85]], 0.034));
  });
}

/** The white panel's black outline, its four bolts, the emblem and the number. */
function panel(m: MeshBuilder, n: CabNose): void {
  m.scope("white panel", () => {
    line(n, "slot", [[-1.085, 2.272], [1.085, 2.272]], 0.016, 6, 0.004);
    for (const k of [1, -1]) line(n, "slot", [[k * 1.085, 2.272], [k * 1.052, 1.95], [k * 0.99, SOLE + 0.02]], 0.014, 1, 0.004);
    for (const l of [-1.02, -0.33, 0.35, 1.0]) n.decal("slot", discTris(l, 2.225, 0.018, 6), 0.005);
  });
  m.scope("emblem", () => { for (const tri of EMBLEM_TRIS) n.decal("navyText", tri.map(([u, v]): Pt => [-0.17 + u * 0.215, 1.96 + v * 0.215]), 0.005); });
  m.scope("number", () => {
    const h = 0.085, w = 0.043, gap = 0.0135;
    n.decal("navyText", strokeText(NUMBER, 1.005 - strokeWidth(NUMBER, w, gap), 2.095, h, w, gap, false, 0.0145).map((t): Pt => [t[0], t[1]]), 0.005);
  });
}

function lamps(m: MeshBuilder, n: CabNose): void {
  for (const k of [1, -1]) m.scope(k > 0 ? "lamps right" : "lamps left", () => {
    // the white cluster over the large red lamp behind one dark cover
    n.decal("lampRing", discTris(k * 1.2, 1.835, 0.085, 12), 0.004);
    n.decal("lampHead", discTris(k * 1.2, 1.835, 0.068, 12), 0.008);
    n.decal("lampRing", discTris(k * 1.185, 1.61, 0.092, 12), 0.004);
    n.decal("lampTail", discTris(k * 1.185, 1.61, 0.078, 12), 0.008);
    line(n, "frame", [[k * 1.06, 1.725], [k * 1.325, 1.735]], 0.01, 3, 0.004);
  });
  m.scope("upper head lamp", () => {
    n.decal("lampRing", discTris(0, 3.62, 0.08, 12), 0.006);
    n.decal("lampHead", discTris(0, 3.62, 0.062, 12), 0.01);
  });
  // the small warning triangles over the windscreen's corners
  m.scope("warnings", () => { for (const k of [1, -1]) n.decal("ploughYellow", [[k * 1.03, 3.515], [k * 1.12, 3.515], [k * 1.075, 3.575]], 0.005); });
}

/** The wipers on their motors' boxes, the grab rails under the windscreen and at the corners. */
function rails(m: MeshBuilder, n: CabNose): void {
  m.scope("grab rails", () => {
    for (const [a, b] of [[-1.07, -0.61], [-0.11, 0.2], [0.68, 1.1]] as const) {
      m.rod("railWhite", on(n, a, 2.415, 0.055), on(n, b, 2.415, 0.055), 0.014, 6);
      for (const l of [a + 0.02, b - 0.02]) m.rod("railWhite", on(n, l, 2.415, -0.01), on(n, l, 2.415, 0.05), 0.011, 5, false);
    }
  });
  for (const k of [1, -1]) m.scope("corner handrail", () => {
    // a corner of the cab side, off the skin by d: bent in at its head
    const at = (d: number, y: number, out: number): Vec3 => { const u = cornerU(n, d, y), p = n.at(k * u, y).p, v = n.normal(k * u, y); return [p[0] + v[0] * out, p[1] + v[1] * out, p[2] + v[2] * out]; };
    const run: Vec3[] = [at(0.56, 2.29, -0.01), at(0.57, 2.28, 0.04), at(0.63, 2.15, 0.04), at(0.7, 1.46, 0.04), at(0.71, 1.42, -0.01)];
    for (let i = 0; i + 1 < run.length; i++) m.rod("railWhite", run[i]!, run[i + 1]!, 0.016, 6, false);
    // the round socket behind it
    const c = at(0.79, 1.85, 0), c1 = at(0.79, 1.85, 0.02);
    m.rod("slot", [2 * c[0] - c1[0], c[1], 2 * c[2] - c1[2]], c1, 0.055, 10);
  });
  m.scope("wipers", () => {
    for (const [px, jx, jy, bt, bb, bx] of [[-0.53, -0.1, 3.06, 3.4, 2.66, -0.1], [0.62, 0.15, 3.04, 3.38, 2.63, 0.12]] as const) {
      const joint = on(n, jx, jy, 0.055);
      m.rod("wiper", on(n, px, 2.36, 0), on(n, px, 2.36, 0.07), 0.03, 6);
      m.rod("wiper", on(n, px, 2.37, 0.06), joint, 0.013, 4);
      m.rod("wiper", on(n, px + 0.075, 2.37, 0.06), on(n, jx + 0.03, jy - 0.04, 0.055), 0.011, 4);
      m.rod("wiper", on(n, bx, bb, 0.03), joint, 0.013, 4);
      m.rod("wiper", joint, on(n, bx + (px < 0 ? 0.03 : -0.03), bt, 0.03), 0.013, 4);
    }
    for (const l of [-0.27, 0.36]) {
      n.plate("cap", l, 2.4, box(-0.12, 0.12, -0.075, 0.075), 0.025, 0.04);
      n.plate("wiper", l + (l < 0 ? -0.02 : 0.03), 2.38, box(-0.06, 0.06, -0.07, 0.06), 0.09, 0.08);
      n.plate("hose", l + (l < 0 ? -0.02 : 0.03), 2.37, box(-0.035, 0.035, -0.03, 0.02), 0.094, 0.01);
    }
  });
}
/** u on the corner or the side where the skin at height y lies d behind the beam. */
function cornerU(n: CabNose, d: number, y: number): number {
  let a = 1, b = 4;
  for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (n.at(c, y).d < d) a = c; else b = c; }
  return (a + b) / 2;
}

/** The horns on their feet and the aerial on the dome. */
function dome(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, at = (d: number, y: number, lat: number): Vec3 => [e * (n.s.xTip - d), y, -e * lat];
  m.scope("horns", () => {
    for (const k of [1, -1]) {
      m.rod("cap", at(1.72, 3.86, k * 0.62), at(1.72, 4.03, k * 0.62), 0.055, 6);
      m.rod("horn", at(1.8, 4.08, k * 0.62), at(1.6, 4.08, k * 0.62), 0.035, 5);
      m.rod("horn", at(1.6, 4.08, k * 0.62), at(1.53, 4.08, k * 0.62), 0.075, 8);
      m.rod("horn", at(1.8, 4.07, k * 0.74), at(1.62, 4.07, k * 0.74), 0.04, 6);
    }
  });
  m.scope("aerial", () => {
    m.rod("horn", at(1.67, 3.9, 0), at(1.67, 3.96, 0), 0.07, 8);
    m.rod("horn", at(1.67, 3.96, 0), at(1.69, 4.27, 0), 0.03, 6);
  });
}

// ---------------------------------------------------------------------------
// under the front

/** The beam's corner blocks, treads and centre, the buffers, coupling, hoses, steps and snowplough. */
function gear(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, X = (d: number): number => e * (n.s.xTip - d), P = (d: number, y: number, lat: number): Vec3 => [X(d), y, -e * lat];
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, l0: number, l1: number): void => {
    const x0 = Math.min(X(d0), X(d1)), x1 = Math.max(X(d0), X(d1)), z0 = Math.min(-e * l0, -e * l1), z1 = Math.max(-e * l0, -e * l1);
    const r: Array<[number, number]> = [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];
    m.sweep(mat, "x", r, x0, r, x1);
  };
  /** A flat plate between two outlines apart along the car, [lat, y] seen from ahead. */
  const across = (mat: string, poly: readonly Pt[], d0: (lat: number) => number, thick: number): void => m.slab(mat, poly.map((p) => P(d0(p[0]), p[1], p[0])), [-e * thick, 0, 0]);
  for (const k of [1, -1]) {
    m.scope("beam corner", () => {
      // the side's outline, its lower rear corner cut
      const ring: Pt[] = [[0, 0.47], [0.6, 0.47], [0.79, 0.62], [0.79, 1.262], [0, 1.262]];
      m.slab("beam", ring.map((p) => P(p[0], p[1], k * 1.4)), [0, 0, e * k * 0.42]);
      const hole = (d0: number, d1: number, y0: number, y1: number): void => { const c = 0.03, q: Pt[] = [[d0 + c, y0], [d1 - c, y0], [d1, y0 + c], [d1, y1 - c], [d1 - c, y1], [d0 + c, y1], [d0, y1 - c], [d0, y0 + c]], t: Vec3[] = []; for (let i = 1; i + 1 < q.length; i++) for (const j of [0, i, i + 1]) t.push(P(q[j]![0], q[j]![1], k * 1.404)); m.facets("slot", t, [0, 0, -e * k]); };
      hole(0.2, 0.5, 0.88, 1.1); hole(0.2, 0.5, 0.53, 0.73); hole(0.07, 0.12, 1.08, 1.18); hole(0.07, 0.12, 0.76, 0.84);
      // the tread over it, the apron over the buffer
      cube("beamPale", -0.02, 0.36, 1.262, 1.28, k * 0.62, k * 1.4);
      m.slab("under", [P(0.02, 1.25, k * 0.58), P(0.02, 1.25, k * 1.16), P(-0.2, 1.225, k * 1.13), P(-0.2, 1.225, k * 0.62)], [0, -0.014, 0]);
      cube("beam", 0.04, 0.5, 0.72, 1.262, k * 0.56, k * 0.98);
    });
    m.scope("buffer", () => {
      const z = -e * k * 0.925, y = 1.0;
      m.rod("beam", P(0.05, y, k * 0.925), P(-0.12, y, k * 0.925), 0.16, 10);
      m.rod("steel", P(-0.12, y, k * 0.925), P(-0.28, y, k * 0.925), 0.115, 8, false);
      const ring = (hw: number, hh: number, c: number): Array<[number, number]> => {
        const r: Array<[number, number]> = [];
        for (const q of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let i = 0; i <= 2; i++) { const a = ((q[2]! + 45 * i) * Math.PI) / 180; r.push([z + q[0]! * (hw - c) + c * Math.cos(a), y + q[1]! * (hh - c) + c * Math.sin(a)]); }
        return r;
      };
      const plate = (mat: string, a: Array<[number, number]>, d0: number, b: Array<[number, number]>, d1: number): void => { if (X(d0) < X(d1)) m.sweep(mat, "x", a, X(d0), b, X(d1)); else m.sweep(mat, "x", b, X(d1), a, X(d0)); };
      plate("bufferPlate", ring(0.35, 0.19, 0.075), -0.275, ring(0.35, 0.19, 0.075), -0.305);
      plate("bufferPlate", ring(0.35, 0.19, 0.075), -0.305, ring(0.31, 0.155, 0.06), -0.326);
      // the greased middle
      plate("bufferWorn", ring(0.26, 0.125, 0.1), -0.324, ring(0.25, 0.115, 0.09), -BUFFERS);
    });
    m.scope("brake hoses", () => {
      cube("steel", 0.06, 0.1, 0.86, 1.02, k * 0.3, k * 0.64);
      for (const [l, foot, mat] of [[0.36, 0.42, "hoseRed"], [0.53, 0.68, "cockYellow"]] as const) {
        m.rod(mat, P(0.06, 0.9, k * l), P(-0.05, 0.86, k * l), 0.034, 6);
        m.rod(mat, P(-0.02, 0.9, k * l), P(-0.03, 1.02, k * (l + 0.03)), 0.014, 4);
        const run: Vec3[] = [P(-0.05, 0.86, k * l), P(-0.13, 0.74, k * (l + 0.02)), P(-0.13, 0.52, k * (foot + 0.03)), P(-0.06, 0.4, k * foot), P(0.03, 0.37, k * (foot - 0.12))];
        for (let i = 0; i + 1 < run.length; i++) m.rod("hose", run[i]!, run[i + 1]!, 0.03, 6, i === 3);
      }
    });
    m.scope("step", () => {
      for (const l of [0.8, 1.02]) m.rod("under", P(0.12, 0.75, k * l), P(0.1, 0.4, k * l), 0.014, 4, false);
      cube("under", 0.06, 0.18, 0.39, 0.41, k * 0.78, k * 1.04);
    });
    m.scope("snowplough", () => {
      const d = (lat: number): number => 0.12 + 0.16 * Math.abs(lat);
      across("ploughYellow", [[k * 0.15, 0.3], [k * 0.47, 0.3], [k * 0.47, 0.51], [k * 0.15, 0.51]], d, 0.02);
      across("ploughYellow", [[k * 0.47, 0.3], [k * 0.55, 0.22], [k * 1.08, 0.24], [k * 0.98, 0.51], [k * 0.47, 0.51]], d, 0.02);
      for (const l of [0.3, 0.85]) cube("under", d(l) + 0.02, 0.8, 0.44, 0.5, k * (l - 0.04), k * (l + 0.04));
    });
    m.scope("cab side skirt", () => {
      // the white plate hanging from the sole ahead of the leading bogie, its lock and label
      const plate: Pt[] = [[0.79, 0.62], [1.06, 0.62], [1.06, 0.575], [1.24, 0.575], [1.42, 0.72], [2.34, FOLD], [0.79, FOLD]];
      const w = 1.4;
      for (const p of [[plate[0]!, plate[1]!, [1.06, FOLD] as Pt, plate[6]!], [plate[2]!, plate[3]!, plate[4]!, plate[5]!, [1.06, FOLD] as Pt]]) m.slab("white", p.map((q) => P(q[0], q[1], k * w)), [0, 0, e * k * 0.03]);
      m.rod("steel", P(1.24, 0.82, k * w), P(1.24, 0.82, k * (w + 0.02)), 0.05, 8);
      m.facets("slot", [P(1.1, 0.62, k * (w + 0.004)), P(1.125, 0.62, k * (w + 0.004)), P(1.125, 0.78, k * (w + 0.004)), P(1.1, 0.62, k * (w + 0.004)), P(1.125, 0.78, k * (w + 0.004)), P(1.1, 0.78, k * (w + 0.004))], [0, 0, -e * k]);
    });
  }
  m.scope("beam centre", () => {
    // the recess between the buffers: the dark bulkhead, the shelf, the slotted headstock
    cube("under", 0.5, 0.785, 0.5, 1.25, -1.0, 1.0);
    cube("beam", 0.12, 0.5, 0.97, 1.19, -0.56, 0.56);
    cube("beamPale", 0.04, 0.4, 1.225, 1.25, -0.36, 0.36);
    for (const [a, b] of [[-0.46, -0.12], [0.12, 0.46]] as const) cube("slot", 0.114, 0.14, 1.09, 1.15, a, b);
    cube("under", 0.16, 0.5, 0.5, 0.97, -0.3, 0.3);
    // the plough's middle tab with its rib
    across("ploughYellow", [[-0.15, 0.15], [0.15, 0.15], [0.15, 0.51], [-0.15, 0.51]], () => 0.12, 0.02);
    cube("under", 0.1, 0.13, 0.27, 0.5, 0.0, 0.05);
  });
  m.scope("coupling", () => {
    // the draw hook, its shackle and the screw hanging from it
    cube("under", -0.1, 0.13, 0.95, 1.07, -0.035, 0.035);
    m.rod("under", P(-0.16, 0.99, 0), P(-0.16, 1.1, 0), 0.055, 8);
    m.rod("under", P(-0.11, 0.99, -0.1), P(-0.11, 0.99, 0.1), 0.03, 8);
    for (const l of [-0.09, 0.09]) m.rod("under", P(-0.11, 0.98, l), P(-0.06, 0.62, l * 0.9), 0.024, 5);
    m.rod("under", P(-0.06, 0.62, -0.13), P(-0.06, 0.62, 0.13), 0.045, 8);
    m.rod("steel", P(-0.05, 0.8, 0.0), P(-0.05, 0.62, 0.0), 0.025, 6);
  });
  m.scope("cab underframe", () => {
    // the floor behind the beam down to the bogie, the rail guards and the pipes
    cube("under", 0.805, 1.7, 0.6, FOLD + 0.01, -0.95, 0.95);
    for (const k of [1, -1]) cube("caseDark", 0.95, 1.35, 0.52, 0.62, k * 0.5, k * 1.0);
  });
}

function fittings(m: MeshBuilder, n: CabNose): void {
  grille(m, n);
  panel(m, n);
  lamps(m, n);
  rails(m, n);
  dome(m, n);
  m.scope("front gear", () => gear(m, n));
}
