// The nose of the CRH6F (CRRC Sifang, unit CRH6F-0475 of the Jinshan Railway), from its tip over the
// cab and the cab door to the joint with the car's own section, and the end car's skirt chart
// (docs/models/china-units-3.md). Measured with cameras fitted together to the five photographs in
// assets/cr-crh6f/ (SOURCES.md), the outlines traced in two of them and laid on this surface; the real
// 3.3 m width stands 3.24 m wide in the gauge (KZ on every half width).
//
// The hull is a chart of d (metres behind the tip) and u round the section: 0 the crown, 1 the shoulder,
// 2 the widest height, 3 the white side's foot on the grey skirt (under the coupler cover the centre
// line). The skirt is a chart of t along its plan - 0 its front's middle, d itself from 1.5 m back -
// and v down it: 0 the white side's foot, 1 the ledge (the front plate's top edge), 2 its lower edge.
// The paint is given as places [d, height] on the sides and [d, half width] on the crown.
// The CRH6A (cnCrh6aNose.ts) has the same nose, checked by laying this one on its photographs: it takes the
// surface, the canopy, the cab's window and door and the skirt from here and brings its own paint and seam.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { cross, curve, cutSkin, putSkin, smooth, sub, type At, type Chart, type Field } from "./cnCrh380clSkin.ts";

/** Half widths are drawn at this share of the real ones. */
export const KZ = 0.982;
/** The cars' section behind the nose: the kit's body ends at the grey skirt's top; the skirts under it are the model's own. */
export const BODY = { W: 1.62, Y: 1.3, S: 3.34, C: 3.86, lean: 0.903, B: 0.96, A: 1.027, wa: 0.97, wl: 0.966, roofPower: 2.4, arc: 8 } as const;
/** Where the nose ends: behind the cab door and the swoosh's tail. */
export const JOIN = 5.95;
/** The bogies' centres (d): the axles stand 3.02, 5.52, 20.6 and 23.18 m behind the tip. */
export const NOSE_BOGIE = 4.27, REAR_BOGIE = 21.85;

const TIP = 1.0, W = BODY.W / KZ;
/** By d: the top line (one slope from the cover's rounding to the cab roof), the lower line, half width, the lower line's half width. */
const TOP = smooth([[0, TIP], [0.02, 1.15], [0.065, 1.28], [0.124, 1.406], [0.192, 1.53], [0.267, 1.655], [0.344, 1.78], [0.43, 1.895], [0.55, 2.02], [0.76, 2.25], [1, 2.485], [1.3, 2.755], [1.63, 3.02], [2, 3.265], [2.38, 3.46], [2.8, 3.65], [3.3, 3.785], [3.8, 3.835], [4.6, BODY.C], [JOIN, BODY.C]]);
const LOW = smooth([[0, TIP], [0.025, 0.86], [0.08, 0.76], [0.16, 0.69], [0.28, 0.62], [0.38, 0.58], [0.66, 0.5], [0.9, 0.455], [1.25, 0.435], [2, 0.6], [JOIN, 0.6]]);
const HALF = smooth([[0, 0], [0.02, 0.18], [0.09, 0.42], [0.25, 0.644], [0.5, 0.862], [0.75, 1.03], [1, 1.125], [1.35, 1.248], [1.7, 1.345], [2.1, 1.44], [2.6, 1.54], [3.1, 1.585], [3.8, 1.62], [4.6, W], [JOIN, W]]);
const FOLD = smooth([[1.25, 0], [1.4, 0.7], [1.6, 1.05], [2, 1.32], [2.6, 1.46], [3.3, 1.55], [4, W * BODY.wa], [JOIN, W * BODY.wa]]);
const WAIST = smooth([[0, TIP], [0.5, 1.1], [1.4, 1.2], [3, BODY.Y], [4.6, BODY.Y], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, TIP], [0.25, 1.02], [0.5, 1.104], [0.75, 1.416], [1, 1.637], [1.35, 2.068], [1.7, 2.547], [2.1, 2.835], [2.6, 3.032], [3.1, 3.175], [3.8, BODY.S], [JOIN, BODY.S]]);
const LEAN = smooth([[0, 1], [0.25, 0.989], [0.5, 0.976], [0.75, 0.96], [1, 0.931], [1.35, 0.88], [1.7, 0.828], [2.1, 0.843], [2.6, 0.856], [3.1, 0.912], [3.8, 0.935], [4.6, BODY.lean], [JOIN, BODY.lean]]);
/** The crown's superellipse power: a round cover, square corners along the canopy's edges, the cars' roof. */
const CREST: readonly Pt[] = [[0, 2], [0.5, 2.08], [0.75, 1.98], [1, 2.15], [1.35, 3.1], [1.7, 4.3], [2.1, 4.4], [2.6, 3.5], [3.1, 2.64], [3.8, BODY.roofPower], [JOIN, BODY.roofPower]];
const BELLY: readonly Pt[] = [[0, 2], [0.5, 2.05], [0.66, 1.92], [0.92, 1.75], [1.25, 1.75], [1.42, 1.92], [1.55, 2.15], [2, 3], [JOIN, 3]];

/** The hull at (u, d): the height and the real half width. */
function hull(u: number, d: number, lean: number): Pt {
  const w = HALF(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / edgeAt(CREST, d), y0 = SHOULDER(d);
    return [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.max(0, Math.sin(a)) ** q];
  }
  const y = WAIST(d);
  if (u <= 2) { const y0 = SHOULDER(d); return [y0 + (y - y0) * (u - 1), w * (lean + (1 - lean) * (u - 1))]; }
  // the under-nose; behind it the skirt takes over at the fold, and by 4 m the cars' flat lower side has replaced the curve
  const n = 2 / edgeAt(BELLY, d), f = d <= 1.25 ? 0 : FOLD(d), a = (u - 2) * Math.acos(Math.min(1, f / Math.max(w, 1e-6)) ** (1 / n));
  const cy = y - (y - LOW(d)) * Math.max(0, Math.sin(a)) ** n, cz = w * Math.max(0, Math.cos(a)) ** n, k = Math.max(0, Math.min(1, (d - 2.6) / 1.4)), b = k * k * (3 - 2 * k);
  return [cy + (y - (y - BODY.A) * (u - 2) - cy) * b, cz + (w - (w - W * BODY.wa) * (u - 2) - cz) * b];
}

export const HULL_ROWS: readonly number[] = [0, 0.012, 0.045, 0.1, 0.18, 0.28, 0.4, 0.55, 0.72, 0.92, 1.1, 1.25, 1.33, 1.42, 1.55, 1.8, 2.1, 2.4, 2.7, 3.05, 3.45, 3.95, 4.6, JOIN];
export const HULL_COLS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.4375, 0.5, 0.5625, 0.625, 0.75, 0.875, 1, 1.5, 2, 2.25, 2.5, 2.75, 3];

/** The hull as a mesh of rows (d) and columns (u), and where the photographs' places stand on its flat facets. */
export interface NoseSurface {
  rows: readonly number[];
  cols: readonly number[];
  at: (u: number, d: number) => Vec3;
  /** The hull's height (k 0) or half width (k 1) at (u, d) as its flat facets stand between two rows. */
  facet: (k: 0 | 1, u: number, d: number) => number;
  sidePlace: (d: number, y: number) => Pt;
  crownPlace: (d: number, z: number) => Pt;
  laid: (pts: readonly Pt[], closed?: boolean) => Pt[];
  onSide: (pts: readonly Pt[]) => Pt[];
  onCrown: (pts: readonly Pt[], step?: number) => Pt[];
  outlined: (mat: string, pts: readonly Pt[], w: number) => Field[];
  ribbon: (mat: string, a: readonly Pt[], b: readonly Pt[]) => Field;
  disc: (d: number, z: number, r: number, n?: number) => Pt[];
}
/** An outline's points with more between them, no two further apart than `step`: a straight line follows the facets. */
function dense(pts: readonly Pt[], step = 0.16, closed = true): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < (closed ? pts.length : pts.length - 1); i++) {
    const p = pts[i]!, q = pts[(i + 1) % pts.length]!, n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let k = 0; k < n; k++) out.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
  }
  if (!closed) out.push(pts[pts.length - 1]!);
  return out;
}
/** The hull's surface on its own mesh; `lean` the shoulder's half width over the widest (the CRH6A's cover has none of the CRH6F's small step). */
export function noseSurface(rows: readonly number[], cols: readonly number[], lean: (d: number) => number): NoseSurface {
  const at = (u: number, d: number): Vec3 => { const p = hull(Math.min(3, u), d, lean(d)); return [d, p[0], p[1] * KZ]; };
  /** The hull's height (k 0) or half width (k 1) at (u, d) as its flat facets stand between two rows. */
  function facet(k: 0 | 1, u: number, d: number): number {
    let i = 0, j = 0;
    while (i + 2 < rows.length && rows[i + 1]! < d) i++;
    while (j + 2 < cols.length && cols[j + 1]! < u) j++;
    const d0 = rows[i]!, d1 = rows[i + 1]!, u0 = cols[j]!, u1 = cols[j + 1]!, a = (d - d0) / (d1 - d0), b = (u - u0) / (u1 - u0);
    const p = hull(u0, d0, lean(d0))[k], q = hull(u1, d0, lean(d0))[k], v = hull(u1, d1, lean(d1))[k], w = hull(u0, d1, lean(d1))[k];
    // the cell's two triangles meet on its diagonal
    return b >= a ? p + b * (q - p) + a * (v - q) : p + a * (w - p) + b * (v - w);
  }
  /** The chart place of a point on the side at d, given by its height. */
  function sidePlace(d: number, y: number): Pt {
    let a = 0, b = 3;
    for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (facet(0, c, d) > y) a = c; else b = c; }
    return [(a + b) / 2, d];
  }
  /** The chart place of a point on the crown at d, given by its half width (negative past the centre line). */
  function crownPlace(d: number, z: number): Pt {
    if (z <= 0) return [z, d];
    let a = 0, b = 1;
    for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (facet(1, c, d) < z) a = c; else b = c; }
    return [(a + b) / 2, d];
  }
  /** A line of side points [d, y] in chart places, with a point more wherever the flat facets would bend it by 5 mm. */
  function laid(pts: readonly Pt[], closed = true): Pt[] {
    const out: Pt[] = [];
    const run = (p: Pt, a: Pt, q: Pt, b: Pt, depth: number): void => {
      let bent = 0;
      for (const t of [0.25, 0.5, 0.75]) bent = Math.max(bent, Math.abs(facet(0, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) - p[1] - (q[1] - p[1]) * t));
      if (bent < 0.005 || depth === 0) { out.push(a); return; }
      const m: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], c = sidePlace(m[0], m[1]);
      run(p, a, m, c, depth - 1);
      run(m, c, q, b, depth - 1);
    };
    const n = pts.length, at = pts.map((p) => sidePlace(p[0], p[1]));
    for (let i = 0; i < (closed ? n : n - 1); i++) run(pts[i]!, at[i]!, pts[(i + 1) % n]!, at[(i + 1) % n]!, 5);
    if (!closed) out.push(at[n - 1]!);
    return out;
  }
  const onSide = (pts: readonly Pt[]): Pt[] => laid(pts);
  const onCrown = (pts: readonly Pt[], step = 0.2): Pt[] => dense(pts, step).map((p) => crownPlace(p[0], p[1]));

  /** A closed outline drawn as a line w wide, piece by piece, each piece in chart places. */
  function outlined(mat: string, pts: readonly Pt[], w: number): Field[] {
    const n = pts.length, at = (i: number, k: number): Pt => {
      const p = pts[(i + n - 1) % n]!, q = pts[i % n]!, r = pts[(i + 1) % n]!;
      const a: Pt = [q[0] - p[0], q[1] - p[1]], b: Pt = [r[0] - q[0], r[1] - q[1]], la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]);
      const x = a[1] / la + b[1] / lb, y = -a[0] / la - b[0] / lb, l = (x * x + y * y) / 2 || 1;
      return [q[0] + (x / l) * k, q[1] + (y / l) * k];
    };
    return pts.map((_, i): Field => ({ mat, outline: onSide([at(i, w / 2), at(i + 1, w / 2), at(i + 1, -w / 2), at(i, -w / 2)]) }));
  }
  /** A ribbon between two edges [d, y] running the same way: one field for each stretch. */
  const ribbon = (mat: string, a: readonly Pt[], b: readonly Pt[]): Field => ({ mat, outline: [...laid(a, false), ...laid([...b].reverse(), false)] });

  /** A round lamp on the crown, r across the nose's slope. */
  const disc = (d: number, z: number, r: number, n = 8): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = ((i + 0.5) / n) * 2 * Math.PI; return crownPlace(d + Math.sin(a) * r * 0.7, z + Math.cos(a) * r); });
  return { rows, cols, at, facet, sidePlace, crownPlace, laid, onSide, onCrown, outlined, ribbon, disc };
}
/** The CRH6F's own. */
const F_SURFACE = noseSurface(HULL_ROWS, HULL_COLS, LEAN);
const facet = F_SURFACE.facet, sidePlace = F_SURFACE.sidePlace, crownPlace = F_SURFACE.crownPlace, laid = F_SURFACE.laid, onSide = F_SURFACE.onSide, onCrown = F_SURFACE.onCrown, ribbon = F_SURFACE.ribbon, disc = F_SURFACE.disc;

// ---------------------------------------------------------------------------
// the paint on the hull

/** The canopy's edge [d, half width]: from the lens strip's outer corner up the nose and back along the cab roof; it ends 3.7 m up on the cars' roof edge. */
const CANOPY: readonly Pt[] = [[0.83, 0.587], [0.94, 0.655], [1.12, 0.745], [1.3, 0.825], [1.52, 0.915], [1.73, 0.985], [2.0, 1.055], [2.3, 1.105], [2.64, 1.135], [2.97, 1.15], [3.5, 1.17], [4.3, 1.185], [JOIN, 1.19]];
/** The lens strip across the canopy's foot [d, half width], and the black rim closing the canopy under it. */
const LENS_TOP: readonly Pt[] = [[0.685, -0.02], [0.7, 0.2], [0.74, 0.4], [0.815, 0.575]];
const LENS_FOOT: readonly Pt[] = [[0.75, 0.558], [0.69, 0.53], [0.61, 0.465], [0.52, 0.32], [0.485, 0.14], [0.475, -0.02]];
const RIM_FOOT: readonly Pt[] = [[0.457, -0.02], [0.467, 0.145], [0.503, 0.33], [0.593, 0.482], [0.68, 0.55], [0.79, 0.592]];
/** The windscreen's black rim and its clear glass [d, half width]: a wide flat head, the sides drawing in to a rounded foot. */
const SCREEN_RIM: readonly Pt[] = [[2.58, -0.02], [2.565, 0.28], [2.535, 0.52], [2.5, 0.76], [2.43, 0.925], [2.2, 0.91], [1.97, 0.87], [1.6, 0.79], [1.35, 0.695], [1.21, 0.605], [1.11, 0.495], [1.01, 0.28], [0.97, 0.13], [0.96, -0.02]];
const SCREEN: readonly Pt[] = [[2.46, -0.02], [2.45, 0.38], [2.42, 0.62], [2.36, 0.825], [2.18, 0.83], [2.0, 0.8], [1.62, 0.725], [1.32, 0.63], [1.2, 0.54], [1.12, 0.4], [1.075, 0.2], [1.06, -0.02]];
/** The cab side window [d, y]: slanted along the canopy, its rear foot rounded. */
const CAB_WINDOW: readonly Pt[] = [[1.74, 2.455], [2.16, 2.46], [2.26, 2.475], [2.36, 2.52], [2.67, 2.68], [3.085, 2.91], [2.78, 3.137], [2.5, 3.0], [2.21, 2.83]];
/** The cab door [d, y]: 0.53 m by 1.84 m, its tall narrow window high in it. */
const DOOR: Pt = [3.99, 4.52], DOOR_Y: Pt = [1.32, 3.155];
const DOOR_PANE: Pt = [4.06, 4.395], DOOR_PANE_Y: Pt = [2.375, 2.87];

/** A rounded rectangle [d, y]. */
function rounded([d0, d1]: Pt, [y0, y1]: Pt, r: number, n = 2): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]] as const)
    for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}
/** The chevrons before the window band: orange outside, blue inside, a white line between their arms and before the band. */
const FAR: Pt = [3.77, 2.93];
const UP_OUT: readonly Pt[] = [FAR, [3.37, 2.885], [3.07, 2.795], [2.78, 2.635], [2.6, 2.51], [2.48, 2.432]];
const UP_MID: readonly Pt[] = [FAR, [3.3, 2.83], [3.0, 2.69], [2.83, 2.555], [2.695, 2.434]];
const UP_IN: readonly Pt[] = [FAR, [3.4, 2.78], [3.16, 2.635], [2.93, 2.436]];
const DOWN_OUT: readonly Pt[] = [[2.475, 2.385], [2.61, 2.28], [2.77, 2.185], [3.08, 2.04], [3.5, 1.935], [3.95, 1.867], [4.35, 1.842]];
const DOWN_MID: readonly Pt[] = [[2.705, 2.387], [2.9, 2.235], [3.23, 2.07], [3.62, 1.955], [4.0, 1.887], [4.35, 1.843]];
const DOWN_IN: readonly Pt[] = [[2.92, 2.39], [3.18, 2.23], [3.5, 2.105], [3.95, 1.99], [4.6, 1.912], [JOIN, 1.909]];
const BAND: readonly Pt[] = [[JOIN, 2.948], [4.6, 2.947], [3.86, 2.925], [3.38, 2.725], [3.15, 2.57], [2.965, 2.425], [3.24, 2.255], [3.56, 2.14], [4.0, 2.025], [4.6, 1.972], [JOIN, 1.972]];
/** The swoosh low on the nose [d, y]: blue over a thinner orange, both drawn out to points. */
const SWOOSH_TOP: readonly Pt[] = curve([[0.74, 1.28], [1, 1.37], [1.19, 1.425], [1.5, 1.53], [1.82, 1.592], [2.15, 1.622], [2.46, 1.622], [2.9, 1.587], [3.44, 1.517], [3.96, 1.46], [4.6, 1.415], [5.85, 1.38]], 3);
const SWOOSH_MID: readonly Pt[] = curve([[0.74, 1.28], [1, 1.355], [1.19, 1.398], [1.5, 1.487], [1.82, 1.541], [2.15, 1.563], [2.46, 1.559], [2.9, 1.527], [3.44, 1.472], [3.96, 1.429], [4.6, 1.403], [5.85, 1.38]], 3);
const SWOOSH_FOOT: readonly Pt[] = curve([[0.74, 1.28], [1, 1.345], [1.19, 1.382], [1.5, 1.46], [1.82, 1.51], [2.15, 1.527], [2.46, 1.52], [2.9, 1.49], [3.44, 1.445], [3.96, 1.41], [4.6, 1.395]], 3);

/** The coupler cover's seam: an upright egg in one plane 0.5 m behind the tip, its foot running back under the nose [d, y]. */
const COVER_TOP: readonly Pt[] = [[0.43, -0.02], [0.44, 0.12], [0.455, 0.24], [0.47, 0.35], [0.485, 0.44], [0.495, 0.52]];
const COVER_SIDE: readonly Pt[] = [[0.5, 1.73], [0.5, 1.6], [0.5, 1.45], [0.502, 1.3], [0.505, 1.15], [0.515, 1.02], [0.53, 0.93], [0.555, 0.845], [0.59, 0.765], [0.65, 0.695], [0.77, 0.635], [0.93, 0.58], [1.08, 0.53], [1.22, 0.49]];
const COVER: readonly Pt[] = [...COVER_TOP.map((p) => crownPlace(p[0], p[1])), ...COVER_SIDE.map((p) => sidePlace(p[0], p[1])), [3.05, 1.235]];
const coverSeam = (): Field => {
  const w = (d: number): number => 0.007 + Math.max(0, d - 0.55) * 0.02;
  return { mat: "seam", outline: [...COVER.map((p): Pt => [p[0], p[1] - w(p[1])]), ...[...COVER].reverse().map((p): Pt => [p[0], p[1] + w(p[1])])] };
};
/** The grey under the white side ahead of the skirt: from the cover's seam back, its top line rising to the skirt's. */
const GREY: readonly Pt[] = [...laid([[0.655, 0.69], [0.79, 0.715], [0.9, 0.755], [1.13, 0.83], [1.33, 0.885], [1.6, 0.935], [2, 0.965], [2.6, 0.99], [3.4, 1.01], [3.9, 1.03]], false), [3.05, 3.9], [3.05, 1.235], ...[...COVER_SIDE].reverse().filter((p) => p[0] > 0.66).map((p) => sidePlace(p[0], p[1]))];

/** An outline drawn in by w on every side. */
function shrink(pts: readonly Pt[], w: number): Pt[] {
  const n = pts.length;
  return pts.map((q, i): Pt => {
    const p = pts[(i + n - 1) % n]!, r = pts[(i + 1) % n]!, a: Pt = [q[0] - p[0], q[1] - p[1]], b: Pt = [r[0] - q[0], r[1] - q[1]], la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]);
    const x = -a[1] / la - b[1] / lb, y = a[0] / la + b[0] / lb, l = Math.max(0.6, (x * x + y * y) / 2);
    return [q[0] + (x / l) * w, q[1] + (y / l) * w];
  });
}

/** What both trains' noses carry, on a surface: the windscreen in its rim; the canopy from the lens strip to the cab roof; the cab's side window and its door with the handrails' recesses; the small hatch low on the nose. */
export interface NoseParts { screen: readonly Field[]; canopy: Field; cab: readonly Field[]; hatch: readonly Field[] }
export function noseParts(f: NoseSurface): NoseParts {
  return {
    screen: [
      { mat: "screen", outline: f.onCrown(SCREEN) },
      { mat: "strip", outline: f.onCrown(SCREEN_RIM) },
    ],
    canopy: { mat: "cabMask", outline: [[-0.01, JOIN], f.sidePlace(JOIN, 3.7), ...dense([...CANOPY].reverse().slice(1), 0.12, false).map((p) => f.crownPlace(p[0], p[1])), f.crownPlace(0.79, 0.592), [-0.01, 0.6]] },
    cab: [
      { mat: "cabGlass", outline: f.onSide(shrink(CAB_WINDOW, 0.028)) },
      { mat: "rubber", outline: f.onSide(CAB_WINDOW) },
      // the cab door: its window in a light frame, the plate and the lock under it, its outline
      { mat: "cabGlass", outline: f.onSide(rounded(DOOR_PANE, DOOR_PANE_Y, 0.08)) },
      { mat: "frameSilver", outline: f.onSide(rounded([DOOR_PANE[0] - 0.03, DOOR_PANE[1] + 0.03], [DOOR_PANE_Y[0] - 0.03, DOOR_PANE_Y[1] + 0.03], 0.1)) },
      { mat: "frameSilver", outline: f.onSide([[4.05, 2.07], [4.18, 2.07], [4.18, 2.2], [4.05, 2.2]]) },
      { mat: "steel", outline: f.onSide([[4.05, 1.8], [4.18, 1.8], [4.18, 1.9], [4.05, 1.9]]) },
      ...f.outlined("rubber", rounded(DOOR, DOOR_Y, 0.09), 0.018),
      // the recesses behind the door's two handrails
      ...[3.755, 4.665].map((d): Field => ({ mat: "strip", outline: f.onSide([[d - 0.025, 1.41], [d + 0.025, 1.41], [d + 0.025, 2.6], [d - 0.025, 2.6]]) })),
    ],
    hatch: [
      ...f.outlined("seam", rounded([1.455, 1.63], [1.22, 1.39], 0.025, 1), 0.01),
      { mat: "seam", outline: f.onSide(rounded([1.575, 1.605], [1.29, 1.32], 0.01, 1)) },
    ],
  };
}
const PARTS = noseParts(F_SURFACE);
const HULL_FIELDS: readonly Field[] = [
  // six headlamps in the clear strip, the red tail lamps' line along its top
  ...[[0.59, 0.09], [0.61, 0.265], [0.675, 0.43]].map((p): Field => ({ mat: "lampHead", outline: disc(p[0]!, p[1]!, 0.052) })),
  { mat: "lampRed", outline: onCrown([...LENS_TOP.map((p): Pt => [p[0] - 0.012, p[1] - (p[1] > 0.5 ? 0.02 : 0)]), ...[...LENS_TOP].reverse().map((p): Pt => [p[0] - 0.035, p[1] - (p[1] > 0.5 ? 0.02 : 0)])]) },
  { mat: "lens", outline: onCrown([...LENS_TOP, ...LENS_FOOT]) },
  ...PARTS.screen,
  { mat: "strip", outline: [...onCrown([...LENS_TOP.map((p): Pt => [p[0] + 0.02, p[1]]), ...[...RIM_FOOT].reverse()])] },
  PARTS.canopy,
  ...PARTS.cab,
  ...PARTS.hatch,
  ribbon("blue", SWOOSH_TOP, SWOOSH_MID),
  ribbon("orange", SWOOSH_MID, SWOOSH_FOOT),
  ribbon("orange", UP_OUT, UP_MID),
  ribbon("blue", UP_MID, UP_IN),
  ribbon("orange", DOWN_OUT, DOWN_MID),
  { mat: "blue", outline: [...laid(DOWN_IN, false), ...laid([[JOIN, 1.841], [4.35, 1.841], ...[...DOWN_MID].reverse().slice(1)], false)] },
  { mat: "band", outline: onSide(BAND) },
  coverSeam(),
  { mat: "skirtG", outline: GREY },
];
// ---------------------------------------------------------------------------
// the skirt

/** The hull's height over its underside at d, z (real) out from the middle. */
function underside(d: number, z: number): number {
  let a = 2, b = 3;
  for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (facet(1, c, d) > z) a = c; else b = c; }
  return facet(0, (a + b) / 2, d);
}
type Line = ReadonlyArray<readonly [number, number, number, number]>;
/** The skirt's three lines by t: [t, d, y, half width]. Its flared front plate stands under the cover, 0.17 m over the rail; behind the leading bogie it is the cars' own. */
const TOP_T: Line = [...[[0, 0.95, 0], [0.3, 0.97, 0.25], [0.6, 1.02, 0.5], [0.9, 1.12, 0.76], [1.2, 1.29, 1.0], [1.5, 1.5, 1.15], [2, 2, 1.36], [2.6, 2.6, 1.478], [3.4, 3.4, 1.56]].map((p): [number, number, number, number] => [p[0]!, p[1]!, underside(p[1]!, p[2]!) + 0.02, p[2]!]), [4, 4, BODY.A, W * BODY.wa], [30, 30, BODY.A, W * BODY.wa]];
const LEDGE_T: Line = [[0, 0.84, 0.34, 0], [0.3, 0.88, 0.345, 0.22], [0.6, 1.0, 0.36, 0.4], [0.9, 1.13, 0.41, 0.56], [1.2, 1.29, 0.49, 0.75], [1.5, 1.5, 0.585, 0.97], [2, 2, 0.7, 1.25], [2.6, 2.6, 0.785, 1.44], [3.4, 3.4, 0.806, 1.55], [4, 4, 0.806, 1.59], [30, 30, 0.806, 1.59]];
const EDGE_T: Line = [[0, 0.77, 0.17, 0], [0.3, 0.81, 0.17, 0.2], [0.6, 0.95, 0.172, 0.35], [0.9, 1.1, 0.175, 0.47], [1.2, 1.28, 0.18, 0.59], [1.5, 1.5, 0.183, 0.715], [2, 2, 0.187, 0.92], [2.6, 2.6, 0.2, 1.1], [3.4, 3.4, 0.25, 1.3], [4, 4, 0.29, 1.42], [5.6, 5.6, 0.319, 1.52], [30, 30, 0.319, 1.52]];
const lineOf = (t: Line): ((x: number) => Vec3) => {
  const d = smooth(t.map((p): Pt => [p[0], p[1]])), y = smooth(t.map((p): Pt => [p[0], p[2]])), z = smooth(t.map((p): Pt => [p[0], p[3]]));
  return (x) => [d(x), y(x), z(x)];
};
const F = lineOf(TOP_T), L = lineOf(LEDGE_T), E = lineOf(EDGE_T);
/** The skirt at (v, t): d behind the tip, height, drawn half width. */
export function skirtAt(v: number, t: number): Vec3 {
  const a = v <= 1 ? F(t) : L(t), b = v <= 1 ? L(t) : E(t), k = v <= 1 ? v : v - 1;
  // behind the nose the flaps bulge a little; ahead the skirt curls in under the white side
  const out = v <= 1 ? -0.05 * 4 * k * (1 - k) * Math.max(0, Math.min(1, (2.4 - t) / 0.8)) * Math.min(1, t / 0.9) : 0.02 * 4 * k * (1 - k) * Math.max(0, Math.min(1, (t - 3) / 2));
  // its top edge stands a little inside the hull, so that no gap opens between them
  const tuck = Math.max(0, 1 - v * 8);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + tuck * 0.012, (a[2] + (b[2] - a[2]) * k + out - tuck * 0.02 * Math.min(1, t)) * KZ];
}
/** The skirt's rows ahead of the first car's constant section, and its columns. */
export const SKIRT_ROWS: readonly number[] = [0, 0.15, 0.3, 0.45, 0.6, 0.9, 1.2, 1.5, 1.75, 2, 2.3, 2.6, 3, 3.4, 4, 4.8, 5.6];
export const SKIRT_COLS: readonly number[] = [0, 0.33, 0.67, 1, 1.5, 2];
/** The opening round the leading bogie [v, t]: slanting down and forward to the skirt's edge ahead of it. */
export const NOSE_CUT: readonly Pt[] = [[2.06, 2.45], [1.9, 2.53], [1.6, 2.66], [1.32, 2.79], [1.24, 2.93], [1.28, 3.5], [1.35, 4.4], [1.36, 5.32], [1.4, 5.5], [1.53, 5.64], [1.79, 5.86], [2.06, 6.12]];
export const NOSE_BAY: Pt = [2.4, 6.2];

// ---------------------------------------------------------------------------
// what stands on the surface

/** The cab door's handrails and gutter, the wiper before the driver, the seam between the cover's two halves. */
function details(m: MeshBuilder, X: At, f: NoseSurface, split: Pt): void {
  const { facet, sidePlace, crownPlace } = f;
  const e = Math.sign(X(0) - X(1));
  const on = (d: number, y: number, s: number, lift: number): Vec3 => { const u = sidePlace(d, y)[0], z = facet(1, u, d) * KZ; return [X(d), y, s * (z + lift)]; };
  m.scope("handrails", () => {
    for (const s of [1, -1]) for (const d of [3.755, 4.665]) m.rod("steel", on(d, 1.44, s, 0.012), on(d, 2.57, s, 0.012), 0.014, 5);
  });
  m.scope("gutter", () => {
    for (const s of [1, -1]) {
      const a = on(3.86, 3.185, s, 0), b = on(4.62, 3.185, s, 0), up = (p: Vec3, y: number, z: number): Vec3 => [p[0], p[1] + y, p[2] + s * z];
      m.facets("steel", [up(a, 0, 0.035), up(b, 0, 0.035), up(b, 0.02, -0.004), up(a, 0, 0.035), up(b, 0.02, -0.004), up(a, 0.02, -0.004)], [0, 1, s]);
      m.facets("seam", [up(a, 0, 0.035), up(b, 0, 0.035), up(b, -0.004, -0.004), up(a, 0, 0.035), up(b, -0.004, -0.004), up(a, -0.004, -0.004)], [0, -1, 0]);
    }
  });
  // two blades on one foot in the middle, standing up the glass on the driver's far side
  m.scope("wiper", () => {
    const g = (d: number, z: number, lift: number): Vec3 => { const p = f.at(crownPlace(d, Math.abs(z))[0], d); return [X(p[0] - lift * 0.6), p[1] + lift * 0.8, -z * e]; };
    m.rod("strip", g(0.98, 0.04, 0.03), g(1.24, 0.3, 0.05), 0.016, 5);
    m.rod("strip", g(1.24, 0.3, 0.05), g(1.55, 0.47, 0.045), 0.013, 5);
    m.rod("strip", g(1.12, 0.3, 0.02), g(1.92, 0.58, 0.02), 0.013, 4);
    m.prism("strip", ngon(8, 0.045, 0, g(0.98, 0.04, 0)[0], g(0.98, 0.04, 0)[2]), TOP(0.98) - 0.04, TOP(0.98) + 0.035);
  });
  m.scope("cover split", () => {
    const line: Vec3[] = [...[...f.rows].filter((d) => d < split[0]).reverse().map((d): Vec3 => [d, TOP(d), 0]), ...f.rows.filter((d) => d > 0 && d < split[1]).map((d): Vec3 => [d, LOW(d), 0])];
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i]!, b = line[i + 1]!, t = sub(b, a), l = Math.hypot(t[0], t[1]), n: Vec3 = [t[1] / l, -t[0] / l, 0], f = n[0] > 0 ? -1 : 1;
      const p = (q: Vec3, z: number): Vec3 => [X(q[0] + n[0] * f * 0.005), q[1] + n[1] * f * 0.005, z];
      m.facets("seam", [p(a, 0.004), p(b, 0.004), p(b, -0.004), p(a, 0.004), p(b, -0.004), p(a, -0.004)], [-n[0] * f * e, n[1] * f, 0]);
    }
  });
  // the canopy's one-piece foot over the lamps: a fine joint curving across it
  m.scope("canopy joint", () => {
    for (const s of [1, -1]) {
      const pts = [[0.87, 0], [0.875, 0.12], [0.885, 0.25], [0.9, 0.38], [0.915, 0.49], [0.945, 0.6]].map((p): [Vec3, Vec3] => [0, 1].map((k): Vec3 => { const d = p[0]! + k * 0.012, q = crownPlace(d, p[1]!)[0]; return [X(d - 0.004), facet(0, q, d) + 0.005, s * p[1]! * KZ]; }) as [Vec3, Vec3]);
      for (let i = 0; i + 1 < pts.length; i++) { const p = pts[i]!, q = pts[i + 1]!, n = cross(sub(q[0], p[0]), sub(p[1], p[0])), f = n[1] < 0 ? -1 : 1; m.facets("strip", [p[0], q[0], q[1], p[0], q[1], p[1]], [n[0] * f, n[1] * f, n[2] * f]); }
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip, painted with `fields`, the seam between the cover's halves within `split` [top, foot]; the skirt under it is drawn with the car's (cnCrh6fCar.ts). */
export function drawCrh6fNose(m: MeshBuilder, X: At, f: NoseSurface = F_SURFACE, fields: readonly Field[] = HULL_FIELDS, split: Pt = [0.42, 1]): void {
  const chart: Chart = { rows: f.rows, cols: () => f.cols, at: f.at };
  m.scope("nose", () => {
    m.scope("hull", () => putSkin(m, X, cutSkin(chart, "white", fields), WAIST));
    details(m, X, f, split);
  });
}

/** What the skirt under the nose carries, as fields of its chart [v, t]: the ledge's joint fading out forward, the slot, hatch and flap over the leading bogie. */
export const NOSE_MARKS: readonly Field[] = [
  { mat: "seam", outline: [[1.0, 1.95], [0.975, 2.4], [0.97, JOIN], [1.03, JOIN], [1.025, 2.4]] },
  { mat: "louvreDark", outline: [[0.3, 4.2], [0.36, 4.14], [0.46, 4.14], [0.52, 4.2], [0.52, 4.4], [0.46, 4.46], [0.36, 4.46], [0.3, 4.4]] },
  { mat: "louvreDark", outline: [[0.08, 4.8], [0.08, 4.97], [0.76, 4.97], [0.76, 4.8]] },
  { mat: "louvreDark", outline: [[1.1, 4.15], [1.1, 4.33], [1.36, 4.33], [1.36, 4.15]] },
  { mat: "louvreDark", outline: [[1.06, 4.83], [1.06, 5.27], [1.13, 5.27], [1.13, 4.83]] },
];
