// The AVE S-100's nose (esS100Shape.ts) with its paint and fittings: the full coupler cover with its
// centre seam, the two deep teardrop lamp glasses either side of the punched panel, the nose cap's seam,
// the low bands dipping round the front, the visor's fins under the two-pane windscreen, the quarter pane
// at the canopy's corner, the plough's lip. Two schemes: Renfe's AVE and the Avlo paint.
//
// Outlines cast from the photographs onto the surface (its header names them): from the side [d, y],
// from above [z, d], from ahead [z, y], the half on +Z. See docs/models/spain-trains.md.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { beyond, convex, cross, dot, drawPainted, grown, line, painted, placer, star, sub, type At, type Field, type Part, type View } from "./eurostar373Skin.ts";
import { BODY, halfAt, halfSkin, inner, JOIN, NOSE_END } from "./esS100Shape.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";

/** Whether the palette is the Avlo paint's. */
export const isAvlo = (m: MeshBuilder): boolean => m.materials()["teal"] !== undefined;

// ---------------------------------------------------------------------------
// outlines

/** The bands' edges by d: grey over white over purple over graphite; level along the body, dipping round the nose. */
export const BANDS = { grey: [1.21, 1.29], purple: [0.96, 1.13] } as const;
const GREY_TOP: readonly Pt[] = [[-0.1, 0.845], [0.1, 0.85], [0.41, 0.87], [0.69, 0.9], [0.95, 0.925], [1.35, 0.985], [1.83, 1.07], [2.46, 1.155], [3.1, 1.235], [NOSE_END, BANDS.grey[1]], [JOIN + 0.01, BANDS.grey[1]]];
const GREY_LOW: readonly Pt[] = [[-0.1, 0.8], [0.1, 0.805], [0.42, 0.815], [0.67, 0.84], [0.98, 0.87], [1.36, 0.925], [1.83, 1.0], [2.47, 1.08], [3.1, 1.155], [NOSE_END, BANDS.grey[0]], [JOIN + 0.01, BANDS.grey[0]]];
const PURPLE_TOP: readonly Pt[] = [[-0.1, 0.76], [0.1, 0.762], [0.41, 0.78], [0.66, 0.8], [1.01, 0.83], [1.39, 0.88], [1.9, 0.95], [2.47, 1.02], [3.1, 1.085], [NOSE_END, BANDS.purple[1]], [JOIN + 0.01, BANDS.purple[1]]];
const PURPLE_LOW: readonly Pt[] = [[-0.1, 0.68], [0.11, 0.683], [0.44, 0.7], [0.67, 0.71], [1.07, 0.725], [1.48, 0.755], [2.0, 0.805], [2.59, 0.86], [3.1, 0.91], [NOSE_END, BANDS.purple[0]], [JOIN + 0.01, BANDS.purple[0]]];

/** The coupler cover's edge from ahead, from the middle of its top round to the chin. */
const COVER: readonly Pt[] = [[0, 1.49], [0.25, 1.502], [0.42, 1.505], [0.6, 1.492], [0.72, 1.468], [0.84, 1.42], [0.915, 1.355], [0.95, 1.27], [0.968, 1.15], [0.962, 1.02], [0.945, 0.9], [0.895, 0.78], [0.82, 0.66], [0.71, 0.56], [0.57, 0.48], [0.4, 0.435], [0, 0.415]];
/** A lamp's glass: square against the panel, its lower edge rising to the round tip. */
const LAMP: readonly Pt[] = [[0.215, 1.565], [0.6, 1.562], [0.78, 1.572], [0.88, 1.605], [0.96, 1.66], [1.02, 1.725], [1.043, 1.775], [1.03, 1.81], [0.98, 1.83], [0.76, 1.84], [0.215, 1.838]];
const LAMP_MID: Pt = [0.6, 1.7];
/** The head lamp, large in its ring, and the tail lamp inboard of it. */
const HEAD: Pt = [0.855, 1.702], TAIL: Pt = [0.6, 1.7];
/** The glass lies this far behind the skin. */
const DEEP = 0.075;
/** The nose cap's seam: over the lamps from ahead, then down the side. */
const CAP: readonly Pt[] = [[0, 2.115], [0.35, 2.095], [0.71, 2.03], [0.97, 1.925], [1.1, 1.8], [1.16, 1.68]];
const CAP_SIDE: readonly Pt[] = [[1.29, 1.7], [1.335, 1.55], [1.36, 1.3], [1.35, 1.1], [1.33, 0.8], [1.33, 0.62]];
/** The hatch in the cab's side with the set's number on it, the round-cornered flap behind it. */
const HATCH: readonly Pt[] = [[1.465, 1.78], [1.48, 1.84], [1.54, 1.885], [2.02, 2.13], [2.1, 2.145], [2.165, 2.11], [2.2, 1.96], [2.12, 1.32], [2.08, 1.24], [2.0, 1.21], [1.55, 1.21], [1.485, 1.235], [1.465, 1.3]];
const FLAP: readonly Pt[] = [[2.86, 1.36], [2.9, 1.31], [3.04, 1.31], [3.09, 1.36], [3.09, 1.66], [3.04, 1.74], [2.93, 1.76], [2.87, 1.7]];
/** The canopy's lower edge along the side, from the visor under the quarter pane up to the gutter. */
const CANOPY: readonly Pt[] = [[2.3, 2.655], [2.73, 2.655], [3.01, 2.655], [3.18, 2.7], [3.38, 2.8], [3.57, 2.92], [3.76, 3.07], [3.92, 3.2], [4.03, 3.29], [4.15, 3.345], [4.35, BODY.S], [JOIN + 0.01, BODY.S]];
/** One windscreen pane from ahead; the quarter pane from the side. */
const PANE: readonly Pt[] = [[0.137, 2.715], [1.0, 2.715], [1.03, 3.18], [0.157, 3.18]];
const QUARTER: readonly Pt[] = [[3.06, 2.695], [3.27, 2.76], [3.5, 2.895], [3.68, 3.04], [3.8, 3.165], [3.805, 3.2], [3.7, 3.19], [3.6, 3.11], [3.36, 2.92]];
/** The roof lamp's glass over the windscreen [z, d]. */
const ROOF_LAMP: readonly Pt[] = [[-0.01, 3.88], [0.34, 3.89], [0.4, 3.95], [0.41, 4.17], [0.36, 4.25], [-0.01, 4.26]];
/** The round hatch beside the driver, closed as on most photographs. */
const PORT: readonly Pt[] = ngon(8, 1, Math.PI / 8).map(([a, b]): Pt => [4.31 + a * 0.09, 2.91 + b * 0.23]);
/** The leading bogie's opening: the skirt's slanted edge [d, y]. */
const ARCH: readonly Pt[] = [[2.77, 0.28], [3.1, 0.47], [3.36, 0.65], [3.72, 0.86], [3.88, BODY.A], [JOIN, BODY.A]];

/** The Avlo swashes along the side: [d, middle, width]. */
export const RIBBONS: ReadonlyArray<{ mat: string; run: ReadonlyArray<readonly [number, number, number]> }> = [
  { mat: "orange", run: [[3.62, 2.5, 0.05], [4.1, 2.32, 0.13], [5.0, 2.1, 0.17], [6.5, 1.88, 0.17], [8.5, 1.7, 0.15], [11, 1.53, 0.12], [13.5, 1.4, 0.06], [14.6, 1.34, 0.02]] },
  { mat: "teal", run: [[3.62, 2.12, 0.05], [4.1, 1.93, 0.12], [5.0, 1.69, 0.15], [6.2, 1.5, 0.13], [7.4, 1.38, 0.07], [8.2, 1.33, 0.02]] },
];
/** A ribbon's stretch between two d as convex pieces [d, y]. */
export function ribbon(run: ReadonlyArray<readonly [number, number, number]>, d0: number, d1: number): Pt[][] {
  const mid = run.map((p): Pt => [p[0], p[1]]), half = run.map((p): Pt => [p[0], p[2] / 2]), ds = [d0, ...run.map((p) => p[0]).filter((d) => d > d0 + 1e-6 && d < d1 - 1e-6), d1].filter((d) => d >= run[0]![0] - 1e-6 && d <= run[run.length - 1]![0] + 1e-6);
  const at = (d: number, k: number): Pt => [d, edgeAt(mid, d) + k * edgeAt(half, d)];
  return ds.slice(1).map((d, i): Pt[] => [at(ds[i]!, -1), at(d, -1), at(d, 1), at(ds[i]!, 1)]);
}

/** The area between two lines [d, y] with the same number of points. */
const strip = (low: readonly Pt[], top: readonly Pt[]): Part[] => low.slice(1).map((b, i) => convex("side", [low[i]!, b, top[i + 1]!, top[i]!]));
const near = (parts: readonly Part[], d0: number, d1: number): Part[] => parts.map((p): Part => ({ view: p.view, poly: p.poly, d: [d0, d1] }));
const oval = (at: Pt, r: Pt, n: number): Pt[] => ngon(n, 1).map(([a, b]): Pt => [at[0] + a * r[0], at[1] + b * r[1]]);

/** The paints that lie behind the skin, in the lamps' wells. */
const WELL: readonly string[] = ["lampHead", "lampRed", "lampRing", "lampBowl"];

function fields(avlo: boolean): Field[] {
  const lamp = (mat: string, at: Pt, r: Pt, n: number): Field => ({ mat, parts: near([convex("front", oval(at, r, n))], 0, 1.7) });
  return [
    // the lamps in their dark wells, the rubber round them
    lamp("lampHead", HEAD, [0.072, 0.083], 14), lamp("lampRing", HEAD, [0.096, 0.108], 14), lamp("lampRed", TAIL, [0.068, 0.072], 12), lamp("lampRing", TAIL, [0.083, 0.087], 12),
    { mat: "lampBowl", parts: near(star("front", LAMP, LAMP_MID), 0, 1.7) },
    { mat: "rubber", parts: near(star("front", grown(LAMP, 0.013), LAMP_MID), 0, 1.7) },
    // the punched panel's edge, the cover's halves and its edge, the coupler lever's hole
    { mat: "seam", parts: near(line("front", [[-0.02, 1.848], [0.19, 1.848], [0.176, 1.556], [-0.02, 1.556]], 0.009), 0, 1.2) },
    { mat: "slot", parts: near([convex("front", [[-0.01, 0.8], [0.05, 0.8], [0.06, 0.87], [-0.01, 0.9]])], 0, 0.4) },
    { mat: "slot", parts: near([convex("front", [[-0.01, 0.42], [0.007, 0.42], [0.007, 1.49], [-0.01, 1.49]])], 0, 0.5) },
    { mat: "slot", parts: near(line("front", COVER, 0.011), 0, 1.05) },
    // the windscreen, the quarter panes and the roof lamp in the canopy
    { mat: "cabGlass", parts: near([convex("front", PANE)], 2.4, 3.9) },
    { mat: "frame", parts: near([convex("front", [[0.095, 2.68], [1.04, 2.68], [1.072, 3.215], [0.116, 3.215]])], 2.4, 4.0) },
    { mat: "cabGlass", parts: star("side", QUARTER, [3.56, 3.03]) },
    { mat: "rubber", parts: star("side", grown(QUARTER, 0.022), [3.56, 3.03]) },
    { mat: "lampHead", parts: [convex("top", oval([0, 4.07], [0.13, 0.1], 12))] },
    { mat: "roofLens", parts: [convex("top", ROOF_LAMP)] },
    { mat: "rubber", parts: [convex("top", grown(ROOF_LAMP, 0.02))] },
    { mat: "canopy", parts: [...near([convex("front", [[-0.02, 2.655], [1.25, 2.655], [1.25, BODY.S], [-0.02, BODY.S]])], 2.3, 3.0), ...beyond(CANOPY, 4.2)] },
    // the leading bogie's opening
    { mat: "", parts: [...ARCH.slice(1).map((b, i) => { const a = ARCH[i]!; return convex("side", [a, b, [b[0], 0.1], [a[0], 0.1]]); })] },
    // seams
    { mat: "seam", parts: near(line("front", CAP, 0.009), 0.5, 2.2) },
    { mat: "seam", parts: [...line("side", CAP_SIDE, 0.009), ...line("side", HATCH, 0.012, true), ...line("side", FLAP, 0.009, true), ...line("side", PORT, 0.01, true), ...line("side", [[4.0, 1.36], [4.58, 1.36], [4.58, 2.44], [4.0, 2.44]], 0.009, true)] },
    { mat: "seam", parts: [...line("side", [[NOSE_END + 0.02, BODY.A], [NOSE_END, 1.3], [NOSE_END, 2.62]], 0.012), ...line("side", [[NOSE_END, 2.625], [3.3, 2.62], [2.95, 2.625]], 0.01), ...line("side", [[4.12, 3.17], [4.6, 3.185]], 0.014)] },
    { mat: "slot", parts: [convex("side", [[2.36, 1.42], [2.38, 1.42], [2.38, 1.85], [2.36, 1.85]])] },
    // the swashes, the bands, the graphite foot, the plough's lip
    ...(avlo ? RIBBONS.map((r): Field => ({ mat: r.mat, parts: ribbon(r.run, 3.62, JOIN).map((p) => convex("side", p)) })) : []),
    { mat: "greyLine", parts: strip(GREY_LOW, GREY_TOP) },
    { mat: "purple", parts: strip(PURPLE_LOW, PURPLE_TOP) },
    { mat: "ploughG", parts: [convex("side", [[-0.1, 0.2], [2.9, 0.2], [2.9, 0.395], [-0.1, 0.395]])] },
    { mat: "skirtE", parts: beyond(PURPLE_LOW, 0.1) },
  ];
}

// ---------------------------------------------------------------------------
// the skin and what closes it

const SKIN = halfSkin();

/** Loose triangles facing away from a point (k 1) or toward it (-1). */
function away(m: MeshBuilder, X: At, mat: string, tris: readonly Vec3[], from: Vec3, k = 1): void {
  for (let i = 0; i < tris.length; i += 3) {
    const at = (p: Vec3): Vec3 => [X(p[0]), p[1], p[2]];
    const a = at(tris[i]!), b = at(tris[i + 1]!), c = at(tris[i + 2]!), n = cross(sub(b, a), sub(c, a));
    if (Math.hypot(n[0], n[1], n[2]) < 1e-7) continue;
    const s = dot(n, sub([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], at(from))) * k < 0 ? -1 : 1;
    m.facets(mat, [a, b, c], [n[0] * s, n[1] * s, n[2] * s]);
  }
}
const quads = (a: readonly Vec3[], b: readonly Vec3[]): Vec3[] => a.slice(1).flatMap((q, i): Vec3[] => [a[i]!, q, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!]);
const mirror = (p: Vec3): Vec3 => [p[0], p[1], -p[2]];

/** The paint cut into the skin; the lamps' wells sunk behind it, with their walls. */
function skin(m: MeshBuilder, X: At, on: Place): void {
  const found = painted(SKIN, fields(isAvlo(m)), "faceBase"), wells = new Map<string, Vec3[]>();
  found.delete("");
  for (const mat of WELL) {
    const list = found.get(mat);
    if (!list) continue;
    // the lamp over the windscreen stays on the skin
    const deep: Vec3[] = [], flush: Vec3[] = [];
    for (let i = 0; i < list.length; i += 3) for (let k = 0; k < 3; k++) { const p = list[i + k]!; if (list[i]![1] < 2.2) deep.push([p[0] + DEEP, p[1], p[2]]); else flush.push(p); }
    if (deep.length) wells.set(mat, deep);
    if (flush.length) found.set(mat, flush); else found.delete(mat);
  }
  m.scope("skin", () => drawPainted(m, X, found, inner));
  m.scope("lamp wells", () => {
    drawPainted(m, X, wells, inner);
    const e = Math.sign(X(0) - X(1)), n = LAMP.length, pts: Pt[] = [];
    for (let i = 0; i < n; i++) { const a = LAMP[i]!, b = LAMP[(i + 1) % n]!, k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.13)); for (let j = 0; j < k; j++) pts.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]); }
    pts.push(pts[0]!);
    for (const s of [1, -1]) {
      const rim = pts.map((p) => on("front", p, s, 0)), mid: Vec3 = [X(0.9), LAMP_MID[1], s * LAMP_MID[0]];
      for (let i = 0; i + 1 < rim.length; i++) {
        const a = rim[i]!, b = rim[i + 1]!, c: Vec3 = [b[0] - e * DEEP, b[1], b[2]], d: Vec3 = [a[0] - e * DEEP, a[1], a[2]];
        m.facets("lampBowl", [a, b, c, a, c, d], [0, mid[1] - (a[1] + b[1]) / 2, mid[2] - (a[2] + b[2]) / 2]);
      }
    }
  });
}

/** The leading bogie's bay behind the skirt's slanted edge, and the floor under the chin. */
function bay(m: MeshBuilder, X: At): void {
  const top = 1.02, wall = ARCH[0]![0], z = (d: number, y: number): number => Math.min(halfAt(d, y) - 0.05, 1.25), foot = 0.281;
  m.scope("bogie bay", () => {
    const chin: Vec3[] = [];
    for (const k of [0, 0.1, 0.2, 0.32, 0.45, 0.6, 0.75, 0.88, 1]) { const d = 0.285 + (wall - 0.285) * k ** 1.6; chin.push([d, foot, k === 0 ? 0 : halfAt(d, 0.28)]); }
    away(m, X, "under", quads(chin, chin.map(mirror)), [1.5, 1.5, 0]);
    const w = z(wall, 0.28), w1 = z(wall, top);
    away(m, X, "under", quads([[wall, foot, w], [wall, top, w1]], [[wall, foot, -w], [wall, top, -w1]]), [1.5, 0.6, 0]);
    away(m, X, "under", quads([[wall, top, w1], [JOIN, top, 1.25]], [[wall, top, -w1], [JOIN, top, -1.25]]), [4, 3, 0]);
    for (const s of [1, -1]) {
      const edge = ARCH.map((p): Vec3 => [p[0], p[1], s * halfAt(p[0], p[1])]), hem = ARCH.map((p): Vec3 => [p[0], p[1], s * z(p[0], p[1])]);
      away(m, X, "under", quads(edge, hem), [4, 3, 0]);
      away(m, X, "under", quads(hem, ARCH.map((p): Vec3 => [p[0], top, s * z(p[0], top)])), [4, 0.7, 0], -1);
    }
  });
}

// ---------------------------------------------------------------------------
// what stands on the skin

type Place = (view: View, p: Pt, s: number, proud: number) => Vec3;

/** A flat outline laid on the skin. */
function plate(m: MeshBuilder, on: Place, mat: string, view: View, p: readonly Pt[], s: number, proud: number): void {
  const at = p.map((q) => on(view, q, s, proud)), pts: Vec3[] = [];
  for (let i = 1; i + 1 < at.length; i++) pts.push(at[0]!, at[i]!, at[i + 1]!);
  m.facets(mat, pts, sub(at[0]!, on(view, p[0]!, s, proud - 0.05)));
}

/** The visor: the finned slot across the bonnet's head, the fairings running back to the quarter panes. */
function visor(m: MeshBuilder, X: At, on: Place): void {
  // [z, d, foot, head] of its front edge
  const edge: ReadonlyArray<readonly [number, number, number, number]> = [[0, 2.4, 2.53, 2.675], [0.42, 2.4, 2.53, 2.675], [0.84, 2.415, 2.53, 2.675], [1.0, 2.62, 2.56, 2.685], [1.13, 2.9, 2.61, 2.695]];
  m.scope("visor", () => {
    for (const s of [1, -1]) {
      const at = (i: number, y: number): Vec3 => [edge[i]![1], y, s * edge[i]![0]], row = (y: (i: number) => number, n0: number, n1: number): Vec3[] => { const p: Vec3[] = []; for (let i = n0; i <= n1; i++) p.push(at(i, y(i))); return p; };
      const back = (y: (i: number) => number): Vec3[] => edge.map((q, i): Vec3 => { const p = on("front", [q[0], y(i)], s, -0.01); return [(p[0] - X(0)) / (X(1) - X(0)), p[1], p[2]]; });
      const low = (i: number): number => edge[i]![2], high = (i: number): number => edge[i]![3], from: Vec3 = [3.4, 2.6, 0];
      away(m, X, "slot", quads(row(() => 2.55, 0, 2), row(() => 2.652, 0, 2)), from);
      for (const [y0, y1] of [[2.53, 2.55], [2.652, 2.675]] as const) away(m, X, "canopy", quads(row(() => y0, 0, 2), row(() => y1, 0, 2)), from);
      away(m, X, "canopy", quads(row(low, 2, 4), row(high, 2, 4)), from);
      away(m, X, "canopy", quads(row(high, 0, 4), back(high)), [2.6, 1, 0]);
      away(m, X, "canopy", quads(row(low, 0, 4), back(low)), [2.6, 9, 0]);
      for (const z of [0.005, 0.28, 0.55]) if (s > 0 || z > 0.1) {
        const [a, b] = [X(2.385), X(2.44)];
        m.slab("canopy", [[a, 2.545, s * z + 0.011], [b, 2.545, s * z + 0.011], [b, 2.66, s * z + 0.011], [a, 2.66, s * z + 0.011]], [0, 0, -0.022]);
      }
    }
  });
}

/** Loose triangles of a pen stroke through points, w wide, its corners closed. */
function stroke(p: readonly Pt[], w: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, b = p[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * (w / 2), ny = ((b[0] - a[0]) / l) * (w / 2);
    out.push([a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [a[0] + nx, a[1] + ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]);
  }
  return out;
}
/** "AVE" one high and 2.95 wide, and the bird over its V. */
const AVE: readonly Pt[] = [...stroke([[0.08, 0], [0.5, 0.93]], 0.17), ...stroke([[0.5, 0.93], [0.92, 0]], 0.17), ...stroke([[0.28, 0.27], [0.72, 0.27]], 0.13), ...stroke([[1.02, 1], [1.45, 0.08]], 0.17), ...stroke([[1.45, 0.08], [1.68, 0.57]], 0.17), ...stroke([[2.13, 0], [2.13, 1]], 0.17), ...stroke([[2.2, 0.92], [2.9, 0.92]], 0.15), ...stroke([[2.2, 0.5], [2.8, 0.5]], 0.15), ...stroke([[2.2, 0.08], [2.9, 0.08]], 0.15)];
const BIRD: ReadonlyArray<{ mat: string; tris: readonly Pt[] }> = [
  { mat: "birdBlue", tris: [[0.9, 1.85], [1.33, 1.45], [1.56, 0.8], [1.56, 0.8], [1.33, 1.45], [2.4, 1.78]] },
  { mat: "birdGold", tris: [[1.18, 1.15], [1.24, 0.72], [1.5, 0.84]] },
];

/** The names on the bonnet and the cab's side, the set's number on its hatch. */
function names(m: MeshBuilder, X: At, on: Place): void {
  const e = Math.sign(X(0) - X(1)), avlo = isAvlo(m);
  m.scope("bonnet name", () => {
    // read from ahead: the viewer's right is -Z where the car looks along +X
    const ahead = (mat: string, tris: readonly Pt[], from: number, k: number, y: number, h: number): void => {
      if (tris.length) m.facets(mat, tris.map((q) => on("front", [-e * (from + q[0] * k), y + q[1] * h], 1, 0.006)), [e, 1.6, 0]);
    };
    ahead("noseBrand", renfeLetters(0.27, 1), -0.76, 1.27 / RENFE_WIDTH, 2.225, 0.09);
    if (avlo) return;
    ahead("noseLogo", AVE, 0.13, 0.255, 1.885, 0.09);
    for (const b of BIRD) ahead(b.mat, b.tris, 0.13, 0.255, 1.885, 0.09);
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right side names" : "left side names", () => {
    const run = s * e < 0;
    const ink = (mat: string, tris: readonly Pt[], d0: number, d1: number, y: number, k: number, h: number): void => m.facets(mat, tris.map((q) => on("side", [run ? d0 + q[0] * k : d1 - q[0] * k, y + q[1] * h], s, 0.007)), [0, 0, s]);
    if (!avlo) {
      ink("noseBrand", renfeLetters(0.24, 1), 2.7, 3.5, 1.99, 0.8 / RENFE_WIDTH, 0.14);
      ink("noseLogo", AVE, 3.12, 3.08, 1.78, 0.149, 0.1);
      ink("birdBlue", BIRD[0]!.tris, 3.12, 3.08, 1.78, 0.149, 0.1);
    }
    plate(m, on, avlo ? "noseLogo" : "purple", "side", oval([1.93, 1.43], [0.135, 0.14], 14), s, 0.005);
    ink("faceBase", strokeText("1", 0, 0, 1, 0.5, 0.1, false, 0.17), 1.89, 1.98, 1.355, 0.15, 0.15);
  });
}

/** The panel's punched holes, the bolts, the coupler's lever, the wipers. */
function details(m: MeshBuilder, X: At, on: Place): void {
  m.scope("punched panel", () => {
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) plate(m, on, "slot", "front", oval([(-0.1375 + k * 0.055) * (0.93 + r * 0.035), 1.612 + r * 0.061], [0.02, 0.022], 6), 1, 0.004);
  });
  m.scope("bolts", () => {
    for (const s of [1, -1]) {
      for (const p of [[0.45, 1.2], [0.88, 1.2], [0.16, 1.876], [0.88, 1.9]] as const) plate(m, on, "slot", "front", oval([p[0], p[1]], [0.011, 0.011], 5), s, 0.004);
      for (const p of [[1.6, 1.42], [1.6, 1.72]] as const) plate(m, on, "slot", "side", [[p[0] - 0.05, p[1] - 0.014], [p[0] + 0.05, p[1] - 0.014], [p[0] + 0.05, p[1] + 0.014], [p[0] - 0.05, p[1] + 0.014]], s, 0.004);
      for (const p of [[1.22, 1.45], [1.22, 1.62]] as const) plate(m, on, "greyLine", "side", [[p[0] - 0.045, p[1] - 0.03], [p[0] + 0.045, p[1] - 0.03], [p[0] + 0.045, p[1] + 0.03], [p[0] - 0.045, p[1] + 0.03]], s, 0.004);
    }
  });
  m.scope("coupler lever", () => m.rod("rubber", [X(0.03), 0.86, 0], [X(-0.03), 0.74, 0.02 * Math.sign(X(0) - X(1))], 0.02, 6));
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      const at = (z: number, y: number, h: number): Vec3 => on("front", [z, y], s, h);
      m.rod("rubber", at(0.6, 2.7, -0.01), at(0.6, 2.7, 0.06), 0.028, 6);
      m.rod("rubber", at(0.6, 2.71, 0.05), at(0.86, 2.97, 0.045), 0.016, 5);
      m.rod("rubber", at(0.83, 2.8, 0.022), at(0.9, 3.14, 0.022), 0.012, 4);
    }
  });
}

/** The nose from its tip to the join behind the cab, X the place of d behind the tip. */
export function drawS100Nose(m: MeshBuilder, X: At): void {
  const on = placer(X, SKIN);
  m.scope("nose", () => {
    skin(m, X, on);
    bay(m, X);
    visor(m, X, on);
    names(m, X, on);
    details(m, X, on);
  });
}
