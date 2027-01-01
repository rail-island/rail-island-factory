// The SNCF X 3800 "Picasso"'s two ends (frX3800.ts): the turret end with four windows (two big ones on
// the flat centre panel between two raised seams, a narrow one on each outer panel) and the saloon end
// with three (one in the middle, two broad ones beside it) and a plough under it. Both: the cream coming
// down to a point between the lamps, the lamps in long red fairings that grow out of the rounded corners,
// and under them the buffer beam's box, wider and sharper-cornered than the face above it, its flat top a
// shelf; buffers with big rectangular heads, the screw coupling and the brake hoses.
//
// Measured (assets/sncf-x3800/, camera fits over known points): X 3998 head-on gives the big windows
// 0.06 - 0.66 m and the narrow ones 0.85 - 1.12 m off the middle, 1.69 - 2.50 m high, the seams at
// 0.75 m, the lamps at 1.29 m and 1.47 m high, the shelf at 1.21 m, the box's foot at 0.55 m and 1.38 m
// half wide, the heads 0.50 by 0.37 m; X 4042's other end the middle window 0.56 m wide, the outer ones
// 0.58 - 1.12 m off it. Heights over the rail, d behind the face's tip.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshCore.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { bodyHalf, drawCabFace, type FacePaint, type SeriesCabFace } from "./seriesCab.ts";
import type { SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";

/** Where the end's dome reaches the crown, behind the face. */
export const JOIN = 0.4;
/** Half width over the body, the crown, the roof's edge, the belly, the skirt's top and the red side's foot. */
export const W = 1.495;
export const C = 3.05;
export const S = 2.74;
export const Y = 0.62;
export const A = 0.6;
export const B = 0.55;
/** The red/cream edge along the sides. */
export const EDGE = 1.62;
/** The coupling plane (the buffer heads) ahead of the face. */
export const REACH = 0.65;
/** The seam where the roof dome meets the end. */
const DOME = 2.78;
const PANE: readonly [number, number] = [1.69, 2.5];
const SHELF = 1.21;
const V_POINT = 1.2;

const PROFILE: Pt[] = [[B, 0], [DOME, 0], [2.86, 0.03], [2.93, 0.09], [2.99, 0.18], [3.03, 0.29], [C, JOIN]];
const ROWS = [...new Set([...PROFILE.map(([y]) => y), SHELF, 1.42, EDGE, PANE[0], PANE[1]])].sort((a, b) => a - b);

/** A face from its panes' lateral spans (viewer's right positive) and the seams of its centre panel. */
function face(panes: ReadonlyArray<readonly [number, number]>, seams: readonly number[], bulge: number): SeriesCabFace {
  return {
    dJoin: JOIN, dSide: 0.38, first: 2.4, roofFrom: DOME, bulge, tolerance: 0.025, cols: [4, 4, 1, 1],
    profile: PROFILE,
    // the corners rounded 0.3 m into the sides, closing to the crown over the dome
    corner: [[B, 0.3], [DOME, 0.3], [2.93, 0.27], [3.0, 0.18], [C, 0.05]],
    rows: ROWS,
    bands: () => [[0, EDGE, "red"], [EDGE, 9, "cream"]],
    masks: panes.map(([a, e]) => ({ lat: [a - 0.025, e + 0.025] as const, y: [PANE[0] - 0.025, PANE[1] + 0.025] as const, r: 0.09, mat: "rubber" })),
    panes: panes.map(([a, e]) => ({ lat: [a, e] as const, y: [PANE[0], PANE[1]] as const, r: 0.07 })),
    // the cream's point: from the lamps down to the shelf, its edges bowed
    fields: [{ mat: "cream", pts: [[-1.16, EDGE + 0.001], [-0.75, 1.545], [-0.38, 1.41], [0, V_POINT], [0.38, 1.41], [0.75, 1.545], [1.16, EDGE + 0.001]] }],
    decals: [
      ...seams.map((s) => ({ mat: "seam", pts: [[s - 0.009, SHELF + 0.03], [s + 0.009, SHELF + 0.03], [s + 0.009, DOME - 0.02], [s - 0.009, DOME - 0.02]] as Pt[], fine: 4 })),
      // the drip moulding under the dome
      { mat: "seam", pts: [[-1.19, DOME - 0.018], [1.19, DOME - 0.018], [1.19, DOME + 0.004], [-1.19, DOME + 0.004]], fine: 6 },
    ],
  };
}

/** The turret end's four windows. */
const FRONT_PANES: Array<readonly [number, number]> = [[-1.12, -0.85], [-0.66, -0.06], [0.06, 0.66], [0.85, 1.12]];
/** The saloon end's three. */
const REAR_PANES: Array<readonly [number, number]> = [[-1.12, -0.58], [-0.28, 0.28], [0.58, 1.12]];

/** The turret end: the series' face (its distant model's ends); the grid itself is drawn by `picassoEnds`. */
export const FRONT: SeriesCabFace = {
  ...face(FRONT_PANES, [-0.75, 0.75], 0.08),
  number: { lat: -0.19, y: 1.455, h: 0.095, mat: "faceInk" },
  wipers: [[[-0.34, PANE[0] + 0.03], [-0.52, 2.28]], [[0.34, PANE[0] + 0.03], [0.52, 2.28]]],
};
export const REAR: SeriesCabFace = face(REAR_PANES, [], 0.08);

const PAINT: FacePaint = { sides: [[0, EDGE, "red"], [EDGE, 9, "cream"]], face: [[0, EDGE, "red"], [EDGE, 9, "cream"]], roof: "roofG", skirt: "red", S, A, number: "X 3817" };

/** The buffer heads: half width, half height, corner radius. */
const HEAD = { hw: 0.25, hh: 0.185, r: 0.07, y: 1.05 };

/** One end's fittings, e the end, `at` a distance ahead of the face's tip as model x. */
function endFittings(m: MeshBuilder, e: number, xTip: number): void {
  const at = (a: number): number => e * (xTip + a);
  const blk = (mat: string, a0: number, a1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(at(a0), at(a1)), Math.max(at(a0), at(a1)), y0, y1, z0, z1);
  m.scope("buffer beam", () => {
    // the box: its front ahead of the face, its sharp corners outside the face's round ones, running back into the sides
    const ring = ([[0.1, -1.39], [0.1, 1.39], [-0.38, W - 0.012], [-0.38, -(W - 0.012)]] as Pt[]).map(([a, z]): Pt => [at(a), z]);
    const q = e > 0 ? [...ring].reverse() : ring;
    m.loft("red", q, B - 0.015, q, SHELF);
    m.cap("red", q, B - 0.015, false);
    // the slanted step bar on each corner
    for (const s of [1, -1]) m.rod("redDark", [at(-0.2), SHELF - 0.05, s * 1.45], [at(0.02), 0.86, s * 1.415], 0.022, 5);
    // the lamp brackets on the shelf
    for (const s of [1, -1]) m.scope("lamp bracket", () => {
      blk("red", -0.02, 0.05, SHELF, 1.44, s * 0.97 - 0.025, s * 0.97 + 0.025);
      blk("red", 0.05, 0.07, 1.36, 1.46, s * 0.97 - 0.045, s * 0.97 + 0.045);
    });
  });
  m.scope("lamps", () => {
    // the headlamp at the mouth of a red fairing that swells out of the rounded corner
    for (const s of [1, -1]) m.scope("lamp", () => {
      const circle = (z: number, y: number, r: number): Pt[] => ngon(14, r, 0, s * z, y).map(([p, q]): Pt => [p, q]);
      m.scope("fairing", () => {
        m.sweep("red", "x", circle(1.28, 1.47, 0.16), at(0.1), circle(1.285, 1.47, 0.172), at(-0.1), false);
        m.sweep("red", "x", circle(1.285, 1.47, 0.172), at(-0.1), circle(1.305, 1.465, 0.182), at(-0.4), false);
      });
      m.scope("rim", () => m.tube("chrome", "x", s * 1.28, 1.47, 0.168, 0.14, at(0.09), at(0.145), 14));
      const disc = (mat: string, r: number, a: number) => {
        const p = ngon(12, r, 0, s * 1.28, 1.47).map(([z, y]): Vec3 => [at(a), y, z]);
        m.facets(mat, p.slice(1, -1).flatMap((v, i) => [p[0]!, v, p[i + 2]!]), [e, 0, 0]);
      };
      // one clear lens shining white, its core red at the tail (the red screen swung in behind the glass)
      m.scope("lens", () => disc("lampHead", 0.143, 0.12));
      m.scope("tail lens", () => disc("lampTail", 0.06, 0.126));
    });
  });
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) m.scope("buffer", () => {
      const sq = (h: number): Pt[] => [[z - h, HEAD.y - h], [z + h, HEAD.y - h], [z + h, HEAD.y + h], [z - h, HEAD.y + h]];
      m.sweep("bufferIron", "x", sq(0.155), at(0.1), sq(0.155), at(0.13));
      const c = (r: number): Pt[] => ngon(10, r, Math.PI / 10, z, HEAD.y).map(([p, q]): Pt => [p, q]);
      m.sweep("bufferIron", "x", c(0.15), at(0.13), c(0.115), at(0.3), false);
      m.sweep("bufferIron", "x", c(0.115), at(0.3), c(0.115), at(0.42));
      m.sweep("steel", "x", c(0.085), at(0.42), c(0.085), at(REACH - 0.05), false);
      const head: Pt[] = [];
      for (const [sz, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]] as const)
        for (const k of [0, 45, 90]) { const a = ((a0 + k) * Math.PI) / 180; head.push([z + sz * (HEAD.hw - HEAD.r) + HEAD.r * Math.cos(a), HEAD.y + sy * (HEAD.hh - HEAD.r) + HEAD.r * Math.sin(a)]); }
      m.sweep("bufferHead", "x", head, at(REACH - 0.05), head, at(REACH));
    });
  });
  m.scope("coupling", () => {
    // the drawhook through its plate, the screw coupling hanging from it
    blk("bufferIron", 0.1, 0.125, 1.02, 1.14, -0.2, 0.2);
    blk("bufferIron", 0.125, 0.34, 1.045, 1.115, -0.035, 0.035);
    blk("bufferIron", 0.34, 0.4, 1.045, 1.17, -0.035, 0.035);
    for (const z of [-0.07, 0.07]) m.rod("steel", [at(0.3), 1.07, z], [at(0.22), 0.74, z], 0.016, 5);
    m.rod("bufferIron", [at(0.22), 0.74, -0.13], [at(0.22), 0.74, 0.13], 0.032, 6);
    m.rod("steel", [at(0.22), 0.72, 0], [at(0.19), 0.42, 0], 0.016, 5);
  });
  m.scope("hoses", () => {
    // the brake and air pipes: elbows out of the beam, the rubber hoses bending down to their dummies
    const hoses = e > 0 ? [-0.34, -0.56] : [-0.42, 0.42];
    for (const z of hoses) m.scope("hose", () => {
      m.rod("bufferIron", [at(0.11), 0.78, z + 0.07], [at(0.13), 1.08, z + 0.07], 0.022, 5);
      const pts: Vec3[] = [[at(0.13), 1.08, z + 0.07], [at(0.2), 1.13, z + 0.02], [at(0.25), 1.0, z - 0.06], [at(0.22), 0.8, z - 0.08], [at(0.13), 0.7, z - 0.02]];
      for (let i = 0; i + 1 < pts.length; i++) m.rod("rubber", pts[i]!, pts[i + 1]!, 0.03, 6);
    });
  });
  if (e < 0) m.scope("plough", () => {
    // the saloon end's plough: two plates under the beam, leaning forward, their wings running back
    const ring = (a: number, h: number): Pt[] => { const r: Pt[] = [[at(a), -h], [at(a), h], [at(-0.42), h + 0.05], [at(-0.42), -(h + 0.05)]]; return r; };
    m.loft("red", ring(0.15, 1.02), 0.19, ring(0.115, 1.02), 0.74);
    m.cap("red", ring(0.15, 1.02), 0.19, false);
    m.rod("redDark", [at(0.155), 0.2, 0], [at(0.12), 0.73, 0], 0.012, 4);
  });
}

/** Both ends of the car: the painted faces joined to the body's section, and what stands on them. */
export function picassoEnds(m: MeshBuilder, b: SliceBody, X: (d: number) => number): void {
  const half = bodyHalf(b, 0), xf = X(-JOIN), xr = -X(b.length + JOIN);
  m.scope("cab face", () => drawCabFace(m, FRONT, 1, xf, half, PAINT));
  m.scope("front fittings", () => endFittings(m, 1, xf));
  m.scope("rear cab face", () => drawCabFace(m, REAR, -1, xr, half, PAINT));
  m.scope("rear fittings", () => endFittings(m, -1, xr));
}
