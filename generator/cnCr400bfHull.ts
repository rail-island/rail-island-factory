// The nose of the Fuxing CR400BF (CRRC Changchun) as a surface, from its tip to the joint with the car's
// own section ahead of the first door (docs/models/china-units.md, "The CR400BF's body"). Measured with
// cameras fitted together to five photographs (assets/cr-cr400bf/SOURCES.md), the corners of the paint,
// the hatch, the lamps and the doors seen in two or more of them: they agree within 2 to 4 cm, the left side with the right. The real
// 3.36 m width is narrowed to 3.24 m in the gauge (KZ on every half width).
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
/** Where the nose ends: behind the second window, ahead of the first door. */
export const JOIN = 10.6;
/** The skirts' lower edge: its height and real half width. */
const EDGE: Pt = [0.3, 1.4];

const TIP = 0.76, W = BODY.W / KZ;
/** By d: the centre line's top, the lower edge, the half width and the lower edge's (none under the hatch). */
const TOP = smooth([[0, TIP], [0.01, 0.86], [0.04, 0.985], [0.11, 1.18], [0.22, 1.365], [0.3, 1.465], [0.37, 1.54], [0.54, 1.65], [0.91, 1.872], [1.12, 2.02], [1.36, 2.19], [1.71, 2.4], [2.2, 2.66], [2.9, 2.995], [3.6, 3.27], [4.52, 3.563], [5.06, 3.74], [5.7, 3.9], [6.4, 4.0], [7.2, 4.04], [8.4, BODY.C], [JOIN, BODY.C]]);
const LOW = smooth([[0, TIP], [0.01, 0.67], [0.04, 0.585], [0.1, 0.515], [0.2, 0.47], [0.39, 0.44], [0.9, 0.41], [1.65, 0.365], [2.5, 0.335], [4, 0.305], [6, EDGE[0]], [JOIN, EDGE[0]]]);
const HALF = smooth([[0, 0], [0.004, 0.1], [0.018, 0.2], [0.045, 0.3], [0.095, 0.4], [0.172, 0.5], [0.28, 0.6], [0.43, 0.7], [0.58, 0.785], [0.8, 0.875], [1.1, 0.97], [1.4, 1.055], [1.67, 1.13], [2.15, 1.215], [3.2, 1.385], [4.5, 1.505], [5.9, 1.59], [7.5, 1.645], [9, 1.67], [JOIN, W]]);
const FOOT = smooth([[0.39, 0], [0.45, 0.4], [0.6, 0.65], [0.9, 0.8], [1.3, 0.91], [1.65, 0.98], [2.5, 1.09], [4, 1.24], [6, 1.35], [8, EDGE[1]], [JOIN, EDGE[1]]]);
const GROOVE = smooth([[0, TIP], [0.3, 0.9], [0.8, 1.0], [1.5, BODY.A], [JOIN, BODY.A]]);
const SHOULDER = smooth([[0, TIP], [0.3, 1.0], [0.9, 1.15], [1.67, 1.3], [2.3, 1.5], [3.5, 1.85], [4.6, 2.15], [6.6, 2.6], [8.2, 2.88], [JOIN, BODY.S]]);
const LEAN = smooth([[0, 1], [2, 1], [6, 0.985], [JOIN, BODY.lean]]);
const CREST: readonly Pt[] = [[0, 2.4], [0.3, 2.3], [0.6, 2.2], [0.9, 2.2], [1.6, 3], [2.2, 3.4], [3.5, 3.9], [5, 3.7], [7, 3.4], [8.5, BODY.roofPower], [JOIN, BODY.roofPower]];
/**
 * The ridge the coloured outline of the canopy runs on, from the bonnet to beside the windscreen: its half
 * width and height. Inside it the bonnet is flat or slightly dished and the glass a low dome; outside it
 * the cheeks fall away steeply.
 */
const RIDGE_W = smooth([[0.3, 0.22], [0.4, 0.27], [0.5, 0.31], [0.75, 0.46], [1, 0.55], [1.4, 0.67], [1.6, 0.745], [2.04, 0.88], [2.3, 0.96], [2.78, 1.09], [3.3, 1.225], [3.9, 1.355], [4.5, 1.437], [5.2, 1.465], [6, 1.45], [7, 1.36]]);
const RIDGE_Y = smooth([[0.3, 1.58], [0.4, 1.655], [0.5, 1.705], [0.75, 1.785], [1, 1.875], [1.4, 2.005], [1.6, 2.085], [2.04, 2.245], [2.3, 2.34], [2.78, 2.5], [3.3, 2.675], [3.9, 2.87], [4.5, 3.07], [5.2, 3.26], [6, 3.52], [7, 3.78]]);
/** How much the section follows the ridge. */
const CREASE: readonly Pt[] = [[0.3, 0], [0.6, 1], [5.2, 1], [7.2, 0]];
const RIDGE_U = 0.6;
const BELLY: readonly Pt[] = [[0, 2.6], [0.4, 3.6], [0.9, 3], [1.65, 1.8], [JOIN, 1.65]];

/** The hull at (u, d): the height and the real half width. */
export function hull(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d), y0 = SHOULDER(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / edgeAt(CREST, d);
    const y = y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, z = w * lean * Math.sin(a) ** q, k = edgeAt(CREASE, d);
    if (k <= 0) return [y, z];
    const rw = RIDGE_W(d), ry = RIDGE_Y(d), t = u / RIDGE_U, b = (Math.max(0, u - RIDGE_U) / (1 - RIDGE_U)) * (Math.PI / 2);
    const yr = u <= RIDGE_U ? ry + (TOP(d) - ry) * (1 - t ** 1.6) : y0 + (ry - y0) * Math.max(0, Math.cos(b)) ** 1.15;
    const zr = u <= RIDGE_U ? rw * t : rw + (w * lean - rw) * Math.sin(b) ** 1.15;
    return [y + (yr - y) * k, z + (zr - z) * k];
  }
  const g = GROOVE(d);
  if (u <= 2) {
    // upright from the groove to the waist, leaning in above it
    const k = u - 1, y = y0 + (g - y0) * k, mid = g + (y0 - g) * ((BODY.Y - BODY.A) / (BODY.S - BODY.A));
    return [y, y > mid ? w * (lean + (1 - lean) * Math.min(1, (y0 - y) / Math.max(1e-6, y0 - mid))) : w];
  }
  const a = ((u - 2) * Math.PI) / 2, n = 2 / edgeAt(BELLY, d), f = d <= 0.39 ? 0 : FOOT(d);
  return [g - (g - LOW(d)) * Math.sin(a) ** n, f + (w - f) * Math.max(0, Math.cos(a)) ** n];
}
/** The hull's point on the right side; a little over the crown (u below 0) on the left. */
export const hullAt = (u: number, d: number): Vec3 => { const p = hull(Math.abs(u), d); return [d, p[0], p[1] * KZ * (u < 0 ? -1 : 1)]; };
/** The skirt as a chart of its own: v 0 at the groove, 2 at the lower edge. */
export const skirtAt = (v: number, d: number): Vec3 => hullAt(2 + v / 2, d);
export const topAt = TOP;
export const lowAt = LOW;
