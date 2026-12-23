// The Eurostar e300's nose: its surface. Measured with cameras fitted to seven photographs in
// assets/eurostar-373/ (3308 twice, 3015, 3210, 3211, 3216, 3101): d behind the tip, y over the rail,
// z from the centre line, met to within 6 cm. The coupler hatch bulges at the tip between 0.75 and
// 1.48 m; over it the lamps' face leans back, then the bonnet climbs to the visor's lip (1.85 m back,
// 2.4 m up) and the cap's dome goes on to the crown behind the joint. See eurostar373Nose.ts.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { smooth, sub, cross, type Tri } from "./eurostar373Skin.ts";

/** The power car's section behind the nose (the series' own): half width, belly, shoulder, crown. */
export const BODY = { W: 1.39, Y: 1.3, S: 3.38, C: 3.95, lean: 0.95, A: 1.05, B: 0.8 } as const;
/** Where the nose ends and the series' body begins: the cap's rear seam. */
export const JOIN = 5.05;
/** The front edge of the leading bogie's opening, and the sill over it. */
export const CUT = 2.95;
export const SILL = 1.05;

/** The crown still rises behind the joint: [d behind the joint, height]. */
export const CROWN: Pt[] = [[0, 3.87], [2, BODY.C]];
const TIP = 1.0;
const TOP = smooth([[0, TIP], [0.02, 1.11], [0.07, 1.2], [0.17, 1.31], [0.3, 1.405], [0.42, 1.475], [0.57, 1.585], [0.92, 1.84], [1.3, 2.075], [1.6, 2.255], [1.85, 2.41], [2.2, 2.67], [2.6, 2.965], [3.0, 3.235], [3.3, 3.42], [3.66, 3.595], [4.0, 3.71], [4.4, 3.8], [4.75, 3.845], [JOIN, CROWN[0]![1]]]);
const BOTTOM = smooth([[0, TIP], [0.02, 0.9], [0.06, 0.85], [0.12, 0.8], [0.25, 0.755], [0.5, 0.725], [1, 0.72], [2, 0.75], [CUT, 0.8]]);
const HALF = smooth([[0, 0], [0.02, 0.19], [0.07, 0.36], [0.17, 0.54], [0.3, 0.69], [0.5, 0.85], [0.76, 0.985], [1, 1.055], [1.3, 1.1], [1.6, 1.13], [2.3, 1.235], [3, 1.33], [3.8, 1.38], [4.5, BODY.W], [JOIN, BODY.W]]);
const WAIST = smooth([[0, TIP], [0.5, 1.0], [1, 1.02], [2, 1.15], [3, 1.28], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, TIP], [0.3, 1.08], [0.6, 1.18], [0.9, 1.33], [1.3, 1.55], [1.6, 1.78], [2.3, 2.15], [3.0, 2.6], [3.8, 3.05], [4.5, 3.3], [JOIN, BODY.S]]);
const CREST = smooth([[0, 2.1], [0.3, 2.35], [0.6, 2.5], [1.3, 2.6], [1.8, 2.55], [2.5, 2.35], [3.3, 2.1], [4.4, 2], [JOIN, 2]]);
const BELLY = smooth([[0, 2.2], [0.3, 2.8], [1, 3.4], [CUT, 3.4]]);
const LEAN = smooth([[0, 1], [0.3, 0.98], [0.76, 0.97], [1.3, 0.95], [1.6, 0.945], [2.3, 0.95], [3, 0.96], [JOIN, BODY.lean]]);

/** The surface at (u, d): the height and the half width; `aft` behind the bogie's cut. */
export function section(u: number, d: number, aft: boolean): Pt {
  const w = HALF(d), lean = LEAN(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / CREST(d), y0 = SHOULDER(d);
    return [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) { const y = SHOULDER(d); return [y + (WAIST(d) - y) * (u - 1), w * (lean + (1 - lean) * (u - 1))]; }
  const y = WAIST(d);
  if (aft) return u <= 3 ? [y + (SILL - y) * (u - 2), w * (1 - 0.03 * (u - 2))] : [SILL, w * 0.97 * (4 - u)];
  const n = 2 / BELLY(d), y0 = BOTTOM(d), b = ((u <= 3 ? (u - 2) * 0.62 : 0.62 + 0.38 * (u - 3)) * Math.PI) / 2;
  return [y - (y - y0) * Math.sin(b) ** n, w * Math.max(0, Math.cos(b)) ** n];
}
export const point = (u: number, d: number, aft: boolean): Vec3 => { const [y, z] = section(u, d, aft); return [d, y, z]; };
/** A point inside the nose by d. */
export const inner = (d: number): Pt => [d + 0.6, WAIST(d)];

const ROWS: readonly number[] = [0, 0.015, 0.05, 0.1, 0.17, 0.26, 0.4, 0.58, 0.8, 1.08, 1.4, 1.75, 2.1, 2.5, CUT, 3.35, 3.8, 4.35, JOIN];
const COLUMNS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.5, 2, 2.2, 2.4, 2.6, 2.8, 3, 3.4, 4];
/** The skin's own triangles on the +Z half. */
export function halfSkin(): Tri[] {
  const out: Tri[] = [], area = (t: Tri): number => { const c = cross(sub(t[1], t[0]), sub(t[2], t[0])); return Math.hypot(c[0], c[1], c[2]) / 2; };
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const d0 = ROWS[i]!, d1 = ROWS[i + 1]!, u0 = COLUMNS[j]!, u1 = COLUMNS[j + 1]!, aft = d0 >= CUT - 1e-6;
    const a = point(u0, d0, aft), b = point(u1, d0, aft), c = point(u1, d1, aft), e = point(u0, d1, aft);
    for (const t of [[a, b, c], [a, c, e]] as Tri[]) if (area(t) > 1e-7) out.push(t);
  }
  return out;
}
