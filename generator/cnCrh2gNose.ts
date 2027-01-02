// The CRH2G's nose on its hull (cnCrh2gHull.ts; docs/models/china-units-3.md, "The CRH2G's body"): the oval
// windscreen in its broad dark frame on the grey mask, the slanted lamp units, the coupler hatch's seam, the
// cab's side window, three strokes ahead of the window band, the blue stripe and the grey lower body running
// down into a low lip. Every outline was traced in two to four photographs and laid on the surface; the
// traces agree within 2 - 5 cm. The paint is cut into the skin's own triangles, so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { strokeText } from "./strokeFont.ts";
import { cross, curve, cutSkin, HOLE, putSkin, sub, type At, type Field } from "./cnCrh380clSkin.ts";
import { bends, BODY, CHART, flankAt, flat, FOOT_Y, GREY_FOLD, JOIN, K, nosePoint, NOSE_BOGIE, overAt, ROWS } from "./cnCrh2gHull.ts";

/** The running number of the photographed unit drawn. */
export const NUMBER = "CRH2G-2422";
/** The grey lower body's top, the blue stripe and the dark window band along the cars. */
export const GREY_TOP = GREY_FOLD[0];
export const STRIPE: Pt = [1.58, 1.69];
export const BAND: Pt = [1.87, 2.66];

/** Points given from the side [d, y]. */
const flank = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]): Pt => flankAt(d, y));
/** Metres to one unit of u and of d at a place. */
function metric([u, d]: Pt): Pt {
  const h = 0.06, a = nosePoint(Math.max(0, u - h), d), b = nosePoint(Math.min(7, u + h), d), c = nosePoint(u, Math.max(0, d - h)), e = nosePoint(u, d + h);
  return [Math.hypot(b[1] - a[1], b[2] - a[2]) / (Math.min(7, u + h) - Math.max(0, u - h)), Math.hypot(e[0] - c[0], e[1] - c[1], e[2] - c[2]) / (d + h - Math.max(0, d - h))];
}
/** The two edges of a line `w` metres wide to each side. */
function edges(line: readonly Pt[], w: number): [Pt[], Pt[]] {
  const left: Pt[] = [], right: Pt[] = [];
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, [su, sd] = metric(p), du = (b[0] - a[0]) * su, dd = (b[1] - a[1]) * sd, l = Math.hypot(du, dd) || 1;
    left.push([Math.max(0, p[0] - (dd / l) * (w / su)), p[1] + (du / l) * (w / sd)]);
    right.push([Math.max(0, p[0] + (dd / l) * (w / su)), p[1] - (du / l) * (w / sd)]);
  });
  return [left, right];
}
/** A line as an outline to cut into the skin. */
function ribbon(line: readonly Pt[], w: number): Pt[] { const [a, b] = edges(line, w); return [...a, ...b.reverse()]; }
/** A convex outline drawn in by w metres on every side. */
function inset(poly: readonly Pt[], w: number): Pt[] {
  const mid: Pt = [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length], [su, sd] = metric(mid);
  const q = poly.map(([u, d]): Pt => [u * su, d * sd]), n = q.length;
  const area = q.reduce((s, a, i) => { const b = q[(i + 1) % n]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0), turn = area > 0 ? 1 : -1;
  const line = (i: number): readonly [number, number, number] => { const a = q[i]!, b = q[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-turn * (b[1] - a[1])) / l, ny = (turn * (b[0] - a[0])) / l; return [nx, ny, nx * a[0] + ny * a[1] + w]; };
  return q.map((_, i): Pt => { const a = line((i + n - 1) % n), b = line(i), det = a[0] * b[1] - a[1] * b[0]; return [(a[2] * b[1] - b[2] * a[1]) / det / su, (a[0] * b[2] - b[0] * a[2]) / det / sd]; });
}
/** A disc of radius r metres round a place. */
function disc(at: Pt, r: number, n = 12): Pt[] { const [su, sd] = metric(at); return Array.from({ length: n }, (_, i): Pt => [at[0] + (r / su) * Math.cos((2 * Math.PI * i) / n), at[1] + (r / sd) * Math.sin((2 * Math.PI * i) / n)]); }

// ---------------------------------------------------------------------------
// the outlines [u, d]

/** The windscreen's frame round from the centre line below to the centre line above, and its pane. */
export const FRAME: readonly Pt[] = [[0, 2.6], [0.4, 2.6], [0.8, 2.68], [1.14, 2.8], [1.38, 2.97], [1.52, 3.2], [1.56, 3.52], [1.55, 3.96], [1.5, 4.5], [1.26, 4.7], [0.9, 4.78], [0.45, 4.84], [0, 4.86]];
export const PANE: readonly Pt[] = [[0, 2.69], [0.4, 2.7], [0.78, 2.76], [1.05, 2.88], [1.24, 3.04], [1.35, 3.24], [1.38, 3.52], [1.37, 3.94], [1.31, 4.34], [1.1, 4.52], [0.78, 4.62], [0.4, 4.68], [0, 4.7]];
/** The coupler hatch's seam: from the centre line above round to the centre line below. */
export const HATCH: readonly Pt[] = [[0, 0.64], [0.55, 0.655], [1.2, 0.69], [1.95, 0.8], [2.9, 0.815], [4.05, 0.815], [5.05, 0.82], [5.8, 0.8], [6.15, 0.75], [6.38, 0.72], [6.6, 0.71], [6.8, 0.705], [7, 0.7]];
const CORNER = 3;
/** The mask's point on the hatch, from its corner to the centre line. */
const POINT: readonly Pt[] = [[2, 0.81], [1.74, 0.68], [1.25, 0.55], [0.65, 0.475], [0, 0.45]];
/** A lamp unit: its tip, its inner rear corner, its long outer rear corner and the bulge of its outer edge. */
export const LAMP: readonly Pt[] = [[1.18, 1.24], [1.075, 2.3], [1.785, 2.94], [1.86, 2.2], [1.78, 1.6]];
/** The cab's side window [d, y]: straight head, pointed ends, a bowed sill. */
export const CAB_WINDOW: readonly Pt[] = [[4.53, 2.705], [5.53, 2.98], [6.03, 2.65], [5.74, 2.575], [5.5, 2.535], [5.28, 2.505], [5.08, 2.505], [4.9, 2.535], [4.72, 2.6]];
/** The band's slanted front end and the three strokes ahead of it [d, y]. */
const BAND_END: readonly Pt[] = [[JOIN, BAND[0]], [8.06, BAND[0]], [7.84, 2.04], [7.57, 2.28], [7.17, 2.615], [7.6, 2.642], [JOIN, BAND[1]]];
export const STROKES: ReadonlyArray<readonly Pt[]> = [
  [[6.93, 2.6], [7.38, 2.2], [7.62, 2.03], [7.79, 1.885], [7.38, 1.925], [6.94, 2.21], [6.43, 2.535]],
  [[6.22, 2.512], [6.6, 2.27], [6.88, 2.095], [7.08, 1.96], [6.65, 2.01], [6.25, 2.22], [5.85, 2.45]],
  [[5.71, 2.43], [6.07, 2.215], [6.35, 2.068], [5.85, 2.2], [5.32, 2.36]],
];
/** The blue stripe from its point over the crest down to the body's own [d, y]. */
const STRIPE_TOP: readonly Pt[] = [[1.38, 1.122], [1.8, 1.27], [2.23, 1.4], [2.98, 1.56], [3.5, 1.663], [4.1, 1.76], [4.7, 1.826], [5.3, 1.855], [5.9, 1.86], [6.4, 1.845], [6.9, 1.805], [7.4, 1.745], [7.85, 1.7], [JOIN, STRIPE[1]]];
const STRIPE_FOOT: readonly Pt[] = [[1.38, 1.118], [1.8, 1.245], [2.23, 1.355], [2.98, 1.505], [3.5, 1.592], [4.1, 1.682], [4.7, 1.743], [5.3, 1.77], [5.9, 1.77], [6.4, 1.748], [6.9, 1.7], [7.4, 1.635], [7.85, 1.59], [JOIN, STRIPE[0]]];
/** The grey's edge from the centre line under the tip back to the body's own [u, d] and [d, y]. */
const GREY: readonly Pt[] = [[0.8, 0.64], [1.2, 0.72], [1.55, 0.82], [2.2, 0.935], [2.67, 1.0], [3.17, 1.03], [3.9, 1.045], [4.8, 1.035], [6.0, 1.01], [7.1, GREY_TOP], [JOIN, GREY_TOP]];
const GREY_FRONT: readonly Pt[] = [[7, 0.085], [6.78, 0.1], [6.6, 0.2], [6.5, 0.34], [6.42, 0.52]];
/** The opening round the leading bogie [d, y], from the lip's rear edge over the wheels to the skirt behind, and for each place the dark box's behind it. */
const MOUTH: ReadonlyArray<readonly [Pt, Pt]> = [
  [[2.86, 0.14], [2.86, 0.14]], [[2.95, 0.3], [2.95, 0.3]], [[3.08, 0.45], [2.8, 0.5]], [[3.27, 0.55], [2.9, 0.87]], [[3.7, 0.61], [3.7, 0.87]], [[4.25, 0.63], [4.25, 0.87]], [[6.42, 0.63], [6.5, 0.87]], [[6.58, 0.4], [6.72, 0.5]], [[6.7, FOOT_Y], [6.7, FOOT_Y]],
];
/** The same with places between them wherever the skin's facets change, so that its edge follows the skin. */
const EDGE: ReadonlyArray<readonly [Pt, Pt]> = MOUTH.flatMap((a, i) => {
  if (i === 0 || i + 1 >= MOUTH.length) return [a];
  const b = MOUTH[i + 1]!;
  const cuts = new Set<number>([0]), [d0, y0] = a[0], [d1, y1] = b[0], n = Math.ceil(Math.abs(y1 - y0) / 0.06);
  for (let k = 1; k < n; k++) cuts.add(k / n);
  for (const d of ROWS) if (d > d0 + 0.01 && d < d1 - 0.01) cuts.add((d - d0) / (d1 - d0));
  const at = (p: Pt, q: Pt, k: number): Pt => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  return [...cuts].sort((p, q) => p - q).map((k): readonly [Pt, Pt] => [at(a[0], b[0], k), at(a[1], b[1], k)]);
});

/** The nose's paint, the first field over the later ones. */
function fields(): Field[] {
  const toCentre = (line: readonly Pt[]): Pt[] => [...line, [0, line[line.length - 1]![1]], [0, line[0]![1]]];
  const hatch = curve(HATCH, 2), hole = EDGE.map(([[d, y]], i): Pt => (i === 0 || i === EDGE.length - 1 ? [7.05, d] : flankAt(d, y)));
  const lens = inset(LAMP, 0.036);
  // the unit's inside: clear glass ahead of a line across it, the red lamp behind, the dark corner last
  const cut = (k0: number, k1: number): Pt[] => {
    const a = lens[1]!, b = lens[2]!, c = lens[3]!, t = (p: Pt, q: Pt, k: number): Pt => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    return [t(a, b, k0), t(a, b, k1), t(c, b, k1), t(c, b, k0)];
  };
  return [
    { mat: HOLE, outline: hole },
    { mat: "seam", outline: ribbon(hatch.slice(CORNER * 2), 0.008) },
    { mat: "gap", outline: ribbon(hatch.slice(0, CORNER * 2 + 1), 0.011) },
    { mat: "screenGlass", outline: toCentre(curve(PANE, 2)) },
    { mat: "frame", outline: toCentre(curve(FRAME, 2)) },
    { mat: "lampHead", outline: disc([1.42, 2.0], 0.085) },
    { mat: "lampHead", outline: disc([1.47, 1.66], 0.07) },
    { mat: "lampTail", outline: cut(0.02, 0.52) },
    { mat: "lensGlass", outline: [lens[0]!, lens[1]!, lens[3]!, lens[4]!] },
    { mat: "frame", outline: LAMP },
    { mat: "mask", outline: [...POINT, [0, JOIN], [2, JOIN]] },
    { mat: "cabGlass", outline: inset(flank(CAB_WINDOW), 0.02) },
    { mat: "frame", outline: flank(CAB_WINDOW) },
    ...[BAND_END, ...STROKES].map((p): Field => ({ mat: "band", outline: flank(p) })),
    { mat: "stripe", outline: [...flank(curve(STRIPE_TOP, 2)), ...flank(curve(STRIPE_FOOT, 2)).reverse()] },
    { mat: "grey", outline: [...GREY_FRONT, ...flank(curve(GREY, 2)), [7.01, JOIN], [7.01, 0.085]] },
  ];
}

// ---------------------------------------------------------------------------

/** A place `proud` off the surface at (u, d) on side s. */
export function off(X: At, [u, d]: Pt, s: number, proud: number): Vec3 {
  const h = 0.03, p = flat(u, d), a = nosePoint(Math.max(0, u - h), d), b = nosePoint(Math.min(7, u + h), d), c = nosePoint(u, Math.max(0, d - h)), f = nosePoint(u, Math.min(JOIN, d + h));
  const n = cross(sub(b, a), sub(f, c)), k = proud / (Math.hypot(n[0], n[1], n[2]) || 1);
  return [X(p[0] + n[0] * k), p[1] + n[1] * k, s * (p[2] + n[2] * k)];
}

/** The lip under the snout: its foot [half width real, d], the neck above it is the hull's own foot line. */
const LIP: readonly Pt[] = [[0, 1.0], [0.2, 1.17], [0.41, 1.4], [0.64, 1.7], [0.85, 2.05], [1.02, 2.42], [1.13, 2.86]];
const LIP_Y = 0.14;
const NECK: readonly number[] = [1.25, 1.29, 1.35, 1.45, 1.6, 1.8, 2.05, 2.3, 2.6, 2.95];

function underside(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  m.scope("lip", () => {
    const fine = curve(LIP, 6), n = fine.length - 1, neck = NECK.map((d): Vec3 => { const p = flat(7, d); return [d, p[1] + 0.004, p[2]]; });
    const foot = NECK.map((_, i): Vec3 => { const p = fine[Math.round((i * n) / (NECK.length - 1))]!; return [p[1], LIP_Y, p[0] * K]; });
    // hollow between them: the lip flares only low down
    const mid = neck.map((p, i): Vec3 => { const q = foot[i]!; return [p[0] * 0.68 + q[0] * 0.32, p[1] * 0.45 + q[1] * 0.55, p[2] * 0.68 + q[2] * 0.32]; }), rings = [neck, mid, foot];
    for (const s of [1, -1]) for (let k = 0; k < 2; k++) for (let i = 0; i + 1 < neck.length; i++) {
      const v = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]], a = v(rings[k]![i]!), b = v(rings[k]![i + 1]!), c = v(rings[k + 1]![i + 1]!), d = v(rings[k + 1]![i]!);
      for (const t of [[a, b, c], [a, c, d]] as Vec3[][]) { const o = cross(sub(t[1]!, t[0]!), sub(t[2]!, t[0]!)); m.facets("grey", t, [e * s * o[0], e * s * o[1], e * s * o[2]]); }
    }
    for (let i = 0; i + 1 < foot.length; i++) { const p = foot[i]!, q = foot[i + 1]!; quad("under", [X(p[0]), p[1], p[2]], [X(q[0]), q[1], q[2]], [X(q[0]), q[1], -q[2]], [X(p[0]), p[1], -p[2]], [0, -1, 0]); }
    const ends = rings.map((r) => r[r.length - 1]!);
    for (let k = 0; k < 2; k++) { const p = ends[k]!, q = ends[k + 1]!; quad("under", [X(p[0]), p[1], p[2]], [X(q[0]), q[1], q[2]], [X(q[0]), q[1], -q[2]], [X(p[0]), p[1], -p[2]], [-e, 0, 0]); }
  });
  m.scope("wheel box", () => {
    const T = 0.045, chart = ([d, y]: Pt): Pt => (y <= flat(7, d)[1] ? [7, d] : flankAt(d, y)), at = (r: Pt, s: number, t: number): Vec3 => { const d = r[0], p = flat(chart(r)[0], d); return [X(d), p[1], s * (p[2] - t)]; };
    for (const s of [1, -1]) for (let i = 1; i + 1 < EDGE.length; i++) {
      const [p, a] = EDGE[i]!, [q, b] = EDGE[i + 1]!;
      // the shell's edge, and its inside back to the box
      const skin = bends(chart(p), chart(q)).map((r): Vec3 => [X(r[0]), r[1], s * r[2]]), n: Vec3 = [-e * (q[1] - p[1]), -(q[0] - p[0]), 0], back = at(p, s, T);
      for (let k = 0; k + 1 < skin.length; k++) m.facets("under", [back, skin[k]!, skin[k + 1]!], n);
      m.facets("under", [back, skin[skin.length - 1]!, at(q, s, T)], n);
      quad("under", at(p, s, T), at(q, s, T), at(b, s, T), at(a, s, T), [0, 0, -s]);
    }
    // the box itself from side to side: front wall, ceiling, rear wall; and the floor back to the seam
    for (let i = 1; i + 1 < EDGE.length; i++) { const a = EDGE[i]![1], b = EDGE[i + 1]![1]; quad("under", at(a, 1, T), at(b, 1, T), at(b, -1, T), at(a, -1, T), [-e * (b[1] - a[1]), -(b[0] - a[0]), 0]); }
    // the lip's rear wall up to the box's front edge and the skin's, which stand a little over the foot line there
    const d = NECK[NECK.length - 1]!, foot = flat(7, d), top = at(EDGE[1]![1], 1, T), side = at(EDGE[1]![0], 1, 0), low: Vec3 = [X(d), foot[1] + 0.004, foot[2]];
    quad("under", low, top, [top[0], top[1], -top[2]], [low[0], low[1], -low[2]], [-e, 0, 0]);
    for (const s of [1, -1]) { const v = (r: Vec3): Vec3 => [r[0], r[1], s * r[2]]; m.facets("under", [v(low), v(side), v(top)], [-e, 0, 0]); }
    quad("under", at([6.7, FOOT_Y], 1, 0), at([JOIN, FOOT_Y], 1, 0), at([JOIN, FOOT_Y], -1, 0), at([6.7, FOOT_Y], -1, 0), [0, -1, 0]);
  });
}

function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  /** A line laid on the flank, its places close enough to follow the skin. */
  const line = (mat: string, s: number, pts: readonly Pt[], w: number, proud = 0.004): void => {
    const [a, b] = edges(pts, w);
    for (let i = 0; i + 1 < pts.length; i++) { const p = off(X, a[i]!, s, proud), q = off(X, a[i + 1]!, s, proud), r = off(X, b[i + 1]!, s, proud), t = off(X, b[i]!, s, proud); m.facets(mat, [p, q, r, p, r, t], [0, 0, s]); }
  };
  const steps = (a: number, b: number, n: number, y: (d: number) => number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const d = a + ((b - a) * i) / n; return flankAt(d, y(d)); });
  // the hatch's two leaves and the windscreen's two panes meet on the centre line
  const split = (mat: string, u: number, ds: readonly number[], w: number): void => m.scope("centre line", () => {
    const at = (d: number, s: number): Vec3 => { const p = flat(u, d); return [X(p[0] - 0.003), p[1] + (u > 3 ? -0.003 : 0.003), s * w]; };
    for (let i = 0; i + 1 < ds.length; i++) { const a = ds[i]!, b = ds[i + 1]!; m.facets(mat, [at(a, 1), at(b, 1), at(b, -1), at(a, 1), at(b, -1), at(a, -1)], [e, u > 3 ? -0.6 : 0.6, 0]); }
  });
  split("seam", 0, [0, 0.012, 0.04, 0.09, 0.16, 0.26, 0.38, 0.52, 0.63], 0.005);
  split("seam", 7, [0, 0.012, 0.04, 0.09, 0.16, 0.26, 0.38, 0.52, 0.69], 0.005);
  split("frame", 0, [2.69, 2.9, 3.2, 3.55, 3.9, 4.25, 4.6, 4.69], 0.005);
  // "Hexie hao" between the lamps, read from the front: the viewer's left is +z
  m.scope("bonnet lettering", () => {
    const h = 0.15, w = 0.17, t = 0.0085, tris: Vec3[] = [];
    HEXIE.forEach((glyph, i) => { for (const stroke of glyph) for (let k = 0; k + 1 < stroke.length; k++) {
      const p = (q: Pt): Pt => [(i - 1) * 0.34 + (q[0] - 0.5) * w, 2.12 + q[1] * h], a = p(stroke[k]!), b = p(stroke[k + 1]!), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const ux = ((b[0] - a[0]) / l) * t, uy = ((b[1] - a[1]) / l) * t, v = (x: number, d: number): Vec3 => off(X, overAt(d, Math.max(1e-4, Math.abs(x))), x * e > 0 ? -1 : 1, 0.005);
      const c0 = v(a[0] - ux - uy, a[1] - uy + ux), c1 = v(b[0] + ux - uy, b[1] + uy + ux), c2 = v(b[0] + ux + uy, b[1] + uy - ux), c3 = v(a[0] - ux + uy, a[1] - uy - ux);
      tris.push(c0, c1, c2, c0, c2, c3);
    } });
    m.facets("whiteInk", tris, [e, 1, 0]);
  });
  // one wiper on a linked arm, its foot on the centre line under the pane, leaning to the left side
  m.scope("wiper", () => {
    const s = -1, at = (z: number, d: number, proud: number): Vec3 => off(X, overAt(d, Math.abs(z)), z < 0 ? -s : s, proud);
    m.rod("wiperArm", at(0.02, 2.55, -0.01), at(0.02, 2.55, 0.075), 0.045, 8);
    m.rod("wiperArm", at(-0.09, 2.53, 0.02), at(0.13, 2.53, 0.02), 0.022, 6);
    for (const o of [-0.035, 0.035]) { m.rod("wiperArm", at(0.02 + o, 2.56, 0.07), at(0.25 + o, 3.05, 0.075), 0.013, 6); m.rod("wiperArm", at(0.25 + o, 3.05, 0.075), at(0.47, 3.42 + o, 0.06), 0.012, 6); }
    m.rod("wiperArm", at(0.47, 3.42, 0.065), at(0.47, 3.42, 0.02), 0.02, 6);
    for (const [a, b] of [[[0.5, 2.96], [0.485, 3.2]], [[0.485, 3.2], [0.47, 3.45]], [[0.47, 3.45], [0.45, 3.82]]] as Pt[][]) m.rod("wiperArm", at(a![0], a![1], 0.022), at(b![0], b![1], 0.022), 0.016, 6);
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right marks" : "left marks", () => {
    // seen from outside the +Z side reads toward the nose
    const run = s * e > 0, put = (mat: string, pts: readonly Pt[], proud = 0.006): void => m.facets(mat, flank(pts).map((q) => off(X, q, s, proud)), [0, 0, s]);
    const box = (mat: string, a: number, b: number, y0: number, y1: number, proud = 0.006): void => put(mat, [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]], proud);
    put("lettering", strokeText(NUMBER, run ? 6.96 : 6.12, 1.34, 0.135, 0.062, 0.022, run, 0.019).map((q): Pt => [q[0], q[1]]));
    // the lifting point with its sign, the slot beside it
    box("slot", 5.16, 5.3, 0.87, 0.975); box("slot", 4.52, 4.8, 0.9, 0.935);
    put("slot", [[5.19, 1.065], [5.27, 1.065], [5.245, 1.15], [5.19, 1.065], [5.245, 1.15], [5.215, 1.15]]);
    // the skirt's joint, its panel over the bogie, the faint edge running on down to the snout
    line("seam", s, steps(4.25, JOIN, 8, () => 0.79), 0.005);
    line("seam", s, [flankAt(4.25, 0.785), flankAt(4.25, 0.71), flankAt(4.25, 0.635)], 0.005);
    line("seam", s, [flankAt(6.34, 0.785), flankAt(6.38, 0.71), flankAt(6.42, 0.635)], 0.005);
    line("greyEdge", s, curve([[6.3, 4.24], [6.27, 3.6], [6.26, 3], [6.27, 2.45], [6.3, 1.93], [6.37, 1.55], [6.46, 1.2]], 2), 0.004);
    line("seam", s, [flankAt(7.87, 0.785), flankAt(7.87, 0.6), flankAt(7.87, 0.4), flankAt(7.87, 0.22)], 0.005);
    for (const d of [4.5, 5.05, 5.6, 6.15, 6.7, 7.25, 7.8]) box("slot", d - 0.012, d + 0.012, 0.73, 0.754, 0.004);
  });
}

/** The nose from its tip to the seam, X the place of d behind the tip. */
export function drawCrh2gNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => putSkin(m, X, cutSkin(CHART, "white", fields()), (d) => Math.min(1.6, 0.8 + d * 0.2)));
    underside(m, X);
    details(m, X);
  });
}

export { BODY, JOIN, K, NOSE_BOGIE };
