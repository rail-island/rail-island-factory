// The body of the SBB IC 2000 double-deck coach (sbbIc2000.ts): its section, paint and the layout of a
// side. Measured with cameras solved together for three photographs in assets/sbb-ic2000: the near side of
// the B 26-94 068-1 (Chur), of the A 16-94 082-4 (Visp) and the whole A 16-94 055-0 (Bossiere); the
// neighbour cars give the 26.8 m pitch. The two near sides agree within 0.03 m.
//   ends 13.2 from the middle; upper windows 3.215 - 3.95 with their rubber, on a side that is upright to
//   2.95 and then leans in on one smooth curve (1.34 wide at 3.58, 1.12 at 4.08) to the crown at 4.60;
//   white to 3.58, the dark line 2.477 - 2.66, the dark foot up to 1.543; door strip 5.59 - 7.205, its blue
//   class strip to 5.314; lower windows 1.206 - 2.005; the end sections' side ends at 1.07, the panels
//   over the bogies hang to 0.72 and at the corner to 0.53.
//
// Both sides read alike from outside (the emblem at the reader's left end, the grilles at the right), so a
// side is drawn in the reader's own u, metres to the right of the car's middle; side s stands at z = s and
// its u is model x times s.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { carbody } from "./carbodyKit.ts";
import type { SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";

export type Ic2000Unit = "a" | "b";
export type Span = readonly [number, number];

/** Over the buffers, and the end of the sides and the roof (|x|). */
export const IC_LENGTH = 26.8;
export const IC_END = 13.2;
/** The well between the bogies ends here; the floor over the bogies. */
export const IC_WELL = 7.95;
export const IC_FLOOR = 1.07;
export const IC_LOW = 0.3;

/** Half the section, the low floor's edge to the crown: [half width, y]. */
export const IC_SECTION: readonly Pt[] = [
  [1.06, IC_LOW], [1.22, 0.39], [1.325, 0.54], [1.378, 0.72], [1.4, 0.95], [1.4, 2.95], [1.39, 3.2], [1.372, 3.4], [1.341, 3.58],
  [1.295, 3.74], [1.22, 3.93], [1.12, 4.08], [1.005, 4.19], [0.915, 4.262], [0.7, 4.4], [0.42, 4.525], [0, 4.6],
];
export const IC_TOP = 4.6;
/** The edges of the paint, bottom up: the grimy belly, the dark foot, white, the line, white, the dark brow, the grey roof. */
export const IC_GRIME = 0.54, IC_FOOT = 1.543, IC_LINE: Span = [2.477, 2.66], IC_WHITE = 3.58, IC_ROOF = 4.262;

export const IC_UPPER: Span = [3.215, 3.95];
export const IC_LOWER: Span = [1.206, 2.005];
/** The red strip, the leaf in it, the leaf's pane, the blue class strip beside it. */
export const IC_STRIP: Span = [5.59, 7.205];
export const IC_LEAF: Span = [5.63, 7.165];
export const IC_LEAF_Y: Span = [0.627, 2.655];
export const IC_PANE: Span = [5.96, 6.73];
export const IC_BLUE: Span = [5.314, 5.59];

const span = (c: number, w: number): Span => [c - w / 2, c + w / 2];
const mirrored = (list: readonly Span[]): Span[] => [...list.map(([a, b]): Span => [-b, -a]).reverse(), ...list];

export interface Ic2000Side {
  /** Windows of both decks by u, and which of the saloon's have a hopper at their head. */
  upper: Span[];
  lower: Span[];
  hoppers: { upper: readonly Span[]; lower: readonly Span[] };
  /** The dark panes in the equipment panels, the upright louvres, the square grilles (foot, head). */
  displays: ReadonlyArray<{ u: Span; y: Span }>;
  louvres: ReadonlyArray<{ u: Span; y: Span }>;
  grilles: ReadonlyArray<{ u: Span; y: Span }>;
  /** The oval cover on the blank panel beside the right door, or none. */
  cover: boolean;
}

/**
 * A side: thirteen windows upstairs in first class, the middle one of each end's three narrow, fourteen
 * alike in second; five downstairs in either, off the car's middle.
 */
export function ic2000Side(unit: Ic2000Unit): Ic2000Side {
  const grilles = [{ u: [11.53, 12.53] as Span, y: [1.765, 2.112] as Span }, { u: [11.53, 12.53] as Span, y: [1.378, 1.68] as Span }];
  if (unit === "a") {
    const mid = [-2, -1, 0, 1, 2].map((k) => span(k * 2.05, 1.29));
    const lower = [-2, -1, 0, 1, 2].map((k) => span(0.27 + k * 2.05, 1.31));
    return {
      upper: [...mirrored([[5.95, 6.82], [7.74, 9.01], [9.55, 10.42], [10.95, 12.22]]), ...mid], lower,
      hoppers: { upper: [mid[0]!, mid[3]!], lower: [lower[0]!, lower[3]!] },
      displays: [{ u: [8.98, 9.5], y: [1.867, 2.167] }, { u: [-12.08, -11.74], y: [1.815, 2.165] }],
      louvres: [{ u: [10.4, 10.69], y: [1.79, 2.217] }, { u: [-10.66, -10.39], y: [1.8, 2.2] }], grilles, cover: false,
    };
  }
  const mid = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((k) => span(0.03 + k * 1.825, 1.27));
  const lower = [-2, -1, 0, 1, 2].map((k) => span(-0.7 + k * 1.83, 1.285));
  return {
    upper: [...mirrored([[5.95, 6.8], [7.58, 8.8], [9.29, 10.51], [11.0, 12.22]]), ...mid], lower,
    hoppers: { upper: [mid[0]!, mid[4]!], lower: [lower[0]!, lower[4]!] },
    displays: [{ u: [8.92, 9.42], y: [1.876, 2.17] }],
    louvres: [{ u: [10.33, 10.62], y: [1.795, 2.217] }, { u: [-10.63, -10.37], y: [1.8, 2.207] }, { u: [-10.65, -10.3], y: [1.38, 1.667] }], grilles, cover: true,
  };
}

/** The outward normals at the section's nodes (z, y), shared by the facets on either side of each. */
const NORMALS: readonly Pt[] = IC_SECTION.map((_, i): Pt => {
  let [nz, ny] = [0, 0];
  for (const k of [i - 1, i]) {
    if (k < 0 || k + 1 >= IC_SECTION.length) continue;
    const [p, q] = [IC_SECTION[k]!, IC_SECTION[k + 1]!];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    nz += (q[1] - p[1]) / l;
    ny += (p[0] - q[0]) / l;
  }
  const l = Math.hypot(nz, ny);
  return [nz / l, ny / l];
});

/** The skin at height y: half width and outward normal. */
export function icSkin(y: number): { z: number; nz: number; ny: number } {
  let i = 0;
  while (i + 2 < IC_SECTION.length && IC_SECTION[i + 1]![1] < y) i++;
  const [a, b] = [IC_SECTION[i]!, IC_SECTION[i + 1]!];
  const t = Math.min(1, Math.max(0, (y - a[1]) / (b[1] - a[1])));
  const [p, q] = [NORMALS[i]!, NORMALS[i + 1]!];
  return { z: a[0] + (b[0] - a[0]) * t, nz: p[0] + (q[0] - p[0]) * t, ny: p[1] + (q[1] - p[1]) * t };
}

/** The point of side s at the reader's u and height y, `p` proud of the skin. */
export function icAt(s: number, u: number, y: number, p: number): Vec3 {
  const q = icSkin(y);
  return [s * u, y + q.ny * p, s * (q.z + q.nz * p)];
}

/** A convex polygon in (u, y) cut to y0..y1. */
function slice(pts: readonly Pt[], y0: number, y1: number): Pt[] {
  let out: Pt[] = [...pts];
  for (const [lim, k] of [[y0, 1], [y1, -1]] as const) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[i]!, b = src[(i + 1) % src.length]!;
      const da = k * (a[1] - lim), db = k * (b[1] - lim);
      if (da >= 0) out.push(a);
      if ((da > 0 && db < 0) || (da < 0 && db > 0)) out.push([a[0] + ((b[0] - a[0]) * da) / (da - db), lim]);
    }
  }
  return out;
}

/** A convex outline laid on the side, bent with it: cut at every kink of the section, `p` proud of it; `inward` faces it into the car. */
export function icShape(m: MeshBuilder, mat: string, s: number, pts: readonly Pt[], p: number, inward = false): void {
  const ys = pts.map((q) => q[1]);
  const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
  const cuts = [lo, ...IC_SECTION.map((q) => q[1]).filter((y) => y > lo + 1e-6 && y < hi - 1e-6), hi];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const q = slice(pts, cuts[i]!, cuts[i + 1]!);
    if (q.length < 3) continue;
    const v = q.map(([u, y]) => icAt(s, u, y, p));
    const n = icSkin((cuts[i]! + cuts[i + 1]!) / 2);
    const tris: Vec3[] = [];
    for (let k = 1; k + 1 < v.length; k++) tris.push(v[0]!, v[k]!, v[k + 1]!);
    m.facets(mat, tris, inward ? [0, -n.ny, -s * n.nz] : [0, n.ny, s * n.nz]);
  }
}
export function icField(m: MeshBuilder, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, p = 0.004): void {
  icShape(m, mat, s, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], p);
}
/** A flat panel standing `p` off the side, sunk `sink` into it. */
export function icPanel(m: MeshBuilder, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, p: number, sink = 0.015): void {
  const q = icSkin((y0 + y1) / 2);
  // on the upright part straight in, so the backs of stacked panels meet as their faces do
  const ny = q.ny < 0.06 && q.ny > -0.06 ? 0 : q.ny;
  m.slab(mat, [icAt(s, u0, y0, p), icAt(s, u1, y0, p), icAt(s, u1, y1, p), icAt(s, u0, y1, p)], [0, -ny * (p + sink), -s * q.nz * (p + sink)]);
}
/** Strokes as letters.ts gives them (read from outside), on the side. */
export function icStrokes(m: MeshBuilder, mat: string, s: number, tris: readonly Pt[], p = 0.006): void {
  m.facets(mat, tris.map(([u, y]) => icAt(s, u, y, p)), [0, 0, s]);
}
/** A rounded rectangle in (u, y), four points a corner. */
export function icRounded(u0: number, u1: number, y0: number, y1: number, r: number, n = 3): Pt[] {
  const out: Pt[] = [];
  const corners: ReadonlyArray<readonly [number, number, number]> = [[u0 + r, y0 + r, 2], [u1 - r, y0 + r, 3], [u1 - r, y1 - r, 0], [u0 + r, y1 - r, 1]];
  for (const [cu, cy, q] of corners)
    for (let k = 0; k <= n; k++) {
      const a = (q + k / n) * (Math.PI / 2);
      out.push([cu + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  return out;
}
/** A hairline along a path in (u, y), `w` wide. */
export function icLine(m: MeshBuilder, mat: string, s: number, pts: readonly Pt[], w = 0.012, p = 0.004): void {
  const tris: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [du, dy] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
    tris.push([a[0] + du, a[1] + dy], [b[0] + du, b[1] + dy], [b[0] - du, b[1] - dy], [a[0] + du, a[1] + dy], [b[0] - du, b[1] - dy], [a[0] - du, a[1] - dy]);
  }
  icStrokes(m, mat, s, tris, p);
}

/** The body as the slice kit sees it, for the cabin behind the doors. */
export const icBody = (): SliceBody => carbody({
  length: 2 * IC_END, W: 1.4, Y: 0.95, S: 2.95, C: IC_TOP, lean: 1, arc: 8, roofPoints: IC_SECTION.filter((p) => p[1] > 2.96 && p[1] < IC_TOP), B: 0.4, wl: 1.22, A: 0.94, wa: 1.398,
  cuts: [[0, IC_END - IC_WELL], [IC_END + IC_WELL, 2 * IC_END]], foldLower: true, edges: [], step: 2.0,
});

/** The paint of the side at the reader's u and height y. */
export function icPaint(u: number, y: number): string {
  const a = Math.abs(u);
  if (y > IC_ROOF) return "icRoof";
  if (y > IC_WHITE) return "icDark";
  if (y < IC_GRIME) return "icGrime";
  if (a > IC_STRIP[0] && a < IC_STRIP[1]) return "icRed";
  if (y > IC_LINE[0] && y < IC_LINE[1]) return "icLine";
  if (y < IC_FOOT) return "icDark";
  return a > IC_BLUE[0] && a < IC_BLUE[1] ? "icBlue" : "icWhite";
}

/** The shell: both sides and the roof in their paint with the four doorways open, the low floor and its ends. */
export function icShell(m: MeshBuilder): void {
  const half = [IC_BLUE[0], IC_STRIP[0], IC_LEAF[0], IC_LEAF[1], IC_STRIP[1], IC_WELL, IC_END];
  const us = [...[...half].reverse().map((u) => -u), 0, ...half];
  const ys = [...new Set([...IC_SECTION.map((p) => p[1]), IC_FLOOR, IC_FOOT, ...IC_LINE, ...IC_LEAF_Y])].sort((a, b) => a - b);
  m.scope("sides and roof", () => {
    for (const s of [1, -1])
      for (let i = 0; i + 1 < us.length; i++) {
        const [a, b] = [us[i]!, us[i + 1]!];
        const c = (a + b) / 2, w = Math.abs(c);
        for (let k = 0; k + 1 < ys.length; k++) {
          const [y0, y1] = [ys[k]!, ys[k + 1]!];
          const y = (y0 + y1) / 2;
          if (w > IC_WELL && y < IC_FLOOR) continue;
          if (w > IC_LEAF[0] && w < IC_LEAF[1] && y > IC_LEAF_Y[0] && y < IC_LEAF_Y[1]) continue;
          const n = icSkin(y);
          const [p, q, r, t] = [icAt(s, a, y0, 0), icAt(s, b, y0, 0), icAt(s, b, y1, 0), icAt(s, a, y1, 0)];
          m.facets(icPaint(c, y), [p, q, r, p, r, t], [0, n.ny, s * n.nz]);
        }
      }
  });
  m.scope("low floor", () => {
    const low = IC_SECTION.filter((p) => p[1] < 1);
    const prof: Pt[] = [...low, [1.4, IC_FLOOR]];
    for (const e of [1, -1]) {
      const x = e * IC_WELL;
      for (let k = 0; k + 1 < prof.length; k++) {
        const [[za, ya], [zb, yb]] = [prof[k]!, prof[k + 1]!];
        m.facets("icUnder", [[x, ya, -za], [x, ya, za], [x, yb, zb], [x, ya, -za], [x, yb, zb], [x, yb, -zb]], [e, 0, 0]);
      }
      m.facets("icUnder", [[x, IC_FLOOR, -1.4], [x, IC_FLOOR, 1.4], [e * IC_END, IC_FLOOR, 1.4], [x, IC_FLOOR, -1.4], [e * IC_END, IC_FLOOR, 1.4], [e * IC_END, IC_FLOOR, -1.4]], [0, -1, 0]);
    }
    for (let i = 0; i + 1 < us.length; i++) {
      const [a, b] = [us[i]!, us[i + 1]!];
      if (Math.abs(a + b) / 2 > IC_WELL) continue;
      const z = low[0]![0];
      m.facets("icUnder", [[a, IC_LOW, -z], [a, IC_LOW, z], [b, IC_LOW, z], [a, IC_LOW, -z], [b, IC_LOW, z], [b, IC_LOW, -z]], [0, -1, 0]);
    }
  });
}
