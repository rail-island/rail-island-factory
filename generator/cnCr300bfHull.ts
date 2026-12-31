// The nose of the Fuxing CR300BF (CRRC Changchun) as a surface, from its tip to the joint with the car's
// own section ahead of the passenger door (docs/models/china-units-2.md, "The CR300BF's body"). Measured
// with cameras fitted together to five photographs (assets/cr-cr300bf/SOURCES.md: 5038 from above, 5020
// from above on the other side, 5038 side-on at Jiaozuo, two whole trains): the edge of the canopy, the
// wing, the cab window, the hatch and the seams traced in two of them at a time lie within 1 cm of a
// common line in space. The real 3.36 m width is narrowed to 3.24 m in the gauge (KZ on every half width).
//
// The hull is a chart of d (metres behind the tip) and u round the section: 0 the crown, 1 the shoulder,
// 2 the groove over the skirts, 3 the skirt's lower edge (under the coupler hatch the centre line).

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { smooth } from "./cnCrh380clSkin.ts";

/** Half widths are drawn at this share of the real ones. */
export const KZ = 1.62 / 1.68;
/** The cars' section: the kit's body ends at the groove 1.02 m up, the skirts under it are the model's own. */
export const BODY = { W: 1.62, Y: 1.6, S: 2.95, C: 4.05, lean: 0.972, B: 0.99, A: 1.02, wa: 1, wl: 0.99, roofPower: 3.2, arc: 9 } as const;
/** Where the nose ends: just ahead of the passenger door. */
export const JOIN = 8.3;
/** The skirts' lower edge: its height and real half width. */
const EDGE: Pt = [0.27, 1.36];

const TIP = 1.16, W = BODY.W / KZ;
/** By d: the centre line's top (the bonnet, the ledge 1.3 to 1.7 m back, the glass, the cab roof), the lower edge, the half width and the lower edge's (none under the hatch). */
const TOP = smooth([[0, TIP], [0.01, 1.235], [0.035, 1.315], [0.1, 1.41], [0.22, 1.505], [0.38, 1.61], [0.54, 1.718], [0.86, 1.925], [1.09, 2.055], [1.26, 2.15], [1.36, 2.26], [1.47, 2.375], [1.58, 2.42], [1.9, 2.45], [2.06, 2.507], [2.28, 2.608], [2.53, 2.73], [2.97, 2.935], [3.31, 3.097], [3.65, 3.25], [4, 3.39], [4.4, 3.527], [4.8, 3.645], [5.2, 3.742], [5.6, 3.83], [6, 3.905], [6.4, 3.965], [7.2, 4.03], [7.9, BODY.C], [JOIN, BODY.C]]);
const LOW = smooth([[0, TIP], [0.01, 1.06], [0.045, 0.94], [0.1, 0.85], [0.2, 0.755], [0.33, 0.67], [0.46, 0.605], [0.62, 0.55], [0.95, 0.47], [1.42, 0.39], [2.2, 0.32], [3.4, 0.285], [5, EDGE[0]], [JOIN, EDGE[0]]]);
const HALF = smooth([[0, 0], [0.004, 0.1], [0.018, 0.2], [0.045, 0.295], [0.095, 0.39], [0.17, 0.48], [0.28, 0.565], [0.43, 0.65], [0.64, 0.745], [1, 0.89], [1.4, 1.025], [1.68, 1.13], [2, 1.23], [2.5, 1.37], [3, 1.48], [3.5, 1.55], [4, 1.595], [4.7, 1.645], [5.5, 1.675], [6.2, W], [JOIN, W]]);
const FOOT = smooth([[0.62, 0], [0.7, 0.3], [0.85, 0.48], [1.1, 0.64], [1.5, 0.78], [2, 0.92], [2.7, 1.08], [3.7, 1.22], [5, 1.32], [6.5, EDGE[1]], [JOIN, EDGE[1]]]);
const GROOVE = smooth([[0, TIP], [0.3, 1.08], [0.8, 1.03], [1.5, BODY.A], [JOIN, BODY.A]]);
const SHOULDER = smooth([[0, TIP], [0.3, 1.2], [0.9, 1.35], [1.67, 1.55], [2.3, 1.68], [3.5, 2.0], [4.6, 2.33], [5.6, 2.62], [7, 2.88], [JOIN, BODY.S]]);
const LEAN = smooth([[0, 1], [2, 1], [5, 0.985], [JOIN, BODY.lean]]);
const CREST: readonly Pt[] = [[0, 2.4], [0.3, 2.3], [0.9, 2.3], [1.6, 3], [2.2, 3.3], [4, 3.4], [7, BODY.roofPower], [JOIN, BODY.roofPower]];
/**
 * The ridge where the blue cheeks meet the canopy's gold border, from the hatch to beside the cab's
 * roof: its half width and height. Inside it the bonnet is flat and the glass a dome; outside it the
 * cheeks fall away steeply.
 */
const RIDGE_W = smooth([[0.15, 0.25], [0.25, 0.36], [0.44, 0.49], [0.55, 0.56], [0.71, 0.635], [0.88, 0.71], [1.14, 0.79], [1.4, 0.86], [1.62, 0.92], [1.89, 0.975], [2.37, 1.05], [2.69, 1.09], [3.08, 1.16], [3.75, 1.265], [4.4, 1.36], [4.93, 1.415], [5.56, 1.44], [6.43, 1.415], [7, 1.37]]);
const RIDGE_Y = smooth([[0.15, 1.345], [0.25, 1.42], [0.44, 1.52], [0.55, 1.6], [0.71, 1.695], [0.88, 1.79], [1.14, 1.92], [1.4, 2.05], [1.62, 2.155], [1.89, 2.27], [2.37, 2.455], [2.69, 2.585], [3.08, 2.745], [3.75, 2.99], [4.4, 3.195], [4.93, 3.335], [5.56, 3.45], [6.43, 3.61], [7, 3.76]]);
/** How much the section follows the ridge. */
const CREASE: readonly Pt[] = [[0.12, 0], [0.4, 1], [5, 1], [7.2, 0]];
export const RIDGE_U = 0.6;
const BELLY: readonly Pt[] = [[0, 2.3], [0.3, 2.4], [0.7, 2], [1.2, 1.7], [2, 1.55], [JOIN, 1.6]];

/** The hull at (u, d): the height and the real half width. */
export function hull(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d), y0 = SHOULDER(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / edgeAt(CREST, d);
    const y = y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, z = w * lean * Math.sin(a) ** q, k = edgeAt(CREASE, d);
    if (k <= 0) return [y, z];
    const rw = RIDGE_W(d), ry = RIDGE_Y(d), t = u / RIDGE_U, b = (Math.max(0, u - RIDGE_U) / (1 - RIDGE_U)) * (Math.PI / 2);
    const yr = u <= RIDGE_U ? ry + (TOP(d) - ry) * (1 - t ** 2) : y0 + (ry - y0) * Math.max(0, Math.cos(b)) ** 1.15;
    const zr = u <= RIDGE_U ? rw * t : rw + (w * lean - rw) * Math.sin(b) ** 1.15;
    return [y + (yr - y) * k, z + (zr - z) * k];
  }
  const g = GROOVE(d);
  if (u <= 2) {
    // upright from the groove to the waist, leaning in above it
    const k = u - 1, y = y0 + (g - y0) * k, mid = g + (y0 - g) * ((BODY.Y - BODY.A) / (BODY.S - BODY.A));
    return [y, y > mid ? w * (lean + (1 - lean) * Math.min(1, (y0 - y) / Math.max(1e-6, y0 - mid))) : w];
  }
  const a = ((u - 2) * Math.PI) / 2, n = 2 / edgeAt(BELLY, d), f = d <= 0.62 ? 0 : FOOT(d);
  return [g - (g - LOW(d)) * Math.sin(a) ** n, f + (w - f) * Math.max(0, Math.cos(a)) ** n];
}
/** The hull's point on the right side; a little over the crown (u below 0) on the left. */
export const hullAt = (u: number, d: number): Vec3 => { const p = hull(Math.abs(u), d); return [d, p[0], p[1] * KZ * (u < 0 ? -1 : 1)]; };
/** The skirt as a chart of its own: v 0 at the groove, 2 at the lower edge. */
export const skirtAt = (v: number, d: number): Vec3 => hullAt(2 + v / 2, d);
export const topAt = TOP;
export const lowAt = LOW;
