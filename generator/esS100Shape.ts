// The AVE S-100's nose surface (Renfe class 100, the TGV Atlantique's Spanish sister with a nose of its
// own): a full, upright cover over the coupler, the lamps' face leaning back over it, a high bonnet up to
// the visor, the two-pane windscreen and the canopy rounding into the roof. See esS100Nose.ts.
//
// Measured with cameras fitted together to five photographs in assets/renfe-s100/ (100 212 at Cordoba, the
// Santa Justa front, 216 at Barcelona Sants, 001 and 100 210 at Puertollano): 40 points met to about 5 cm,
// scaled to the 22.15 m power car (its rear joint and the next trailer's land on 21.9 and 43.9 m).
// d metres back from the tip, y over the rail, z out from the centre line:
//   coupler cover: centre line d 0 y 0.95 - 1.12, top d 0.26 y 1.49; its corner d 0.70 y 1.27 z 0.95
//   lamps: d 0.41 y 1.57 z 0.21, d 0.78 y 1.83 z 0.21, outer tip d 1.13 y 1.77 z 1.03
//   nose cap's seam: d 1.38 y 2.12 z 0, d 1.30 y 1.92 z 0.97, down the side at d 1.35
//   visor: y 2.53 - 2.66, d 2.42, z 0.84; windscreen d 2.51 y 2.71 z 0.14 to d 3.46 y 3.18 z 1.03
//   side pane: d 3.04 y 2.68, d 3.69 y 3.18, d 3.83 y 3.19; roof lamp d 3.88 y 3.52 to d 4.25 y 3.66
//   where the nose meets the straight body: d 3.60, half width 1.41

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { cross, sub, type Tri } from "./eurostar373Skin.ts";

/** The power car's section: half width, the paint's lowest edge, the upright side's top, the gutter (its half width), the skirt's top and foot. */
export const BODY = { W: 1.407, Y: 0.945, KNEE: 2.62, S: 3.37, GUTTER: 1.225, A: 0.93, B: 0.42, FOOT: 1.27 } as const;
/** Where the nose ends and the series' body begins: over the leading bogie, ahead of the cab's door. */
export const JOIN = 5.0;
/** Where the round nose runs out into the straight side. */
export const NOSE_END = 3.6;
/** The crown where the body begins; the roof's edge points over the gutter there, [half width, height]. */
export const JOIN_CROWN = 3.83;
export const JOIN_ROOF: readonly Pt[] = [[1.2, 3.42], [1.12, 3.6], [1.0, 3.7], [0.75, 3.77], [0.4, 3.815]];

/** [height, half width] of the outline seen from ahead. */
const HALF: readonly Pt[] = [[0.28, 1.1], [0.39, 1.12], [0.4, 1.16], [0.66, 1.3], [0.86, 1.39], [BODY.A, BODY.W], [BODY.KNEE, BODY.W], [BODY.S, BODY.GUTTER], ...JOIN_ROOF.map((p): Pt => [p[1], p[0]]), [JOIN_CROWN, 0]];
/** The centre line, [height, d]. */
const CENTRE: readonly Pt[] = [[0.28, 0.285], [0.39, 0.3], [0.4, 0.25], [0.47, 0.2], [0.56, 0.135], [0.66, 0.085], [0.76, 0.045], [0.86, 0.015], [0.97, 0], [1.08, 0], [1.18, 0.01], [1.28, 0.055], [1.38, 0.135], [1.49, 0.26], [1.57, 0.4], [1.7, 0.595], [1.83, 0.79], [1.97, 1.06], [2.12, 1.38], [2.26, 1.72], [2.4, 2.08], [2.52, 2.4], [2.6, 2.47], [2.7, 2.51], [3.18, 3.14], [BODY.S, 3.48], [3.5, 3.76], [3.6, 4.0], [3.7, 4.28], [3.77, 4.52], [3.815, 4.76], [JOIN_CROWN, JOIN]];
/** The outline from above at each height: the superellipse's power, and where it has run out into the side. */
const POWER: readonly Pt[] = [[0.28, 2.4], [1.25, 2.4], [1.75, 3], [2.2, 3], [2.62, 2], [4, 2]];
const RUN_OUT: readonly Pt[] = [[0.28, NOSE_END], [BODY.KNEE, NOSE_END], [3.18, 3.95], [BODY.S, 4.2], [3.6, 4.55], [3.7, 4.75], [3.77, 4.9], [JOIN_CROWN, JOIN]];

const ROWS: readonly number[] = [0.28, 0.39, 0.4, 0.5, 0.62, 0.76, 0.9, 1.03, 1.16, 1.28, 1.38, 1.49, 1.6, 1.83, 2.05, 2.3, 2.52, BODY.KNEE, 2.7, 2.94, 3.18, BODY.S, 3.42, 3.6, 3.7, 3.77, 3.815, JOIN_CROWN];
const STEPS = 10;

/** The surface at height y, a the share of the way round from the centre line (0) to the side (1). */
export function point(y: number, a: number): Vec3 {
  const q = (a * Math.PI) / 2, n = 2 / edgeAt(POWER, y), c = edgeAt(CENTRE, y), e = edgeAt(RUN_OUT, y);
  return [c + (e - c) * (1 - Math.max(0, Math.cos(q)) ** n), y, edgeAt(HALF, y) * Math.sin(q) ** n];
}
/** A point inside the nose by d. */
export const inner = (d: number): Pt => [d + 0.6, 1.5];

/** The skin's own triangles on the +Z half: round the nose row by row, then the straight side to the join. */
export function halfSkin(): Tri[] {
  const out: Tri[] = [], area = (t: Tri): number => { const c = cross(sub(t[1], t[0]), sub(t[2], t[0])); return Math.hypot(c[0], c[1], c[2]) / 2; };
  const row = (y: number): Vec3[] => { const p: Vec3[] = []; for (let k = 0; k <= STEPS; k++) p.push(point(y, k / STEPS)); p.push([JOIN, y, edgeAt(HALF, y)]); return p; };
  for (let i = 0; i + 1 < ROWS.length; i++) {
    const p = row(ROWS[i]!), q = row(ROWS[i + 1]!);
    for (let k = 0; k + 1 < p.length; k++) for (const t of [[p[k]!, p[k + 1]!, q[k + 1]!], [p[k]!, q[k + 1]!, q[k]!]] as Tri[]) if (area(t) > 1e-7) out.push(t);
  }
  return out;
}
/** The half width of the surface at (d, y), below the upright side's top. */
export function halfAt(d: number, y: number): number {
  let a = 0, b = 1;
  if (d >= NOSE_END) return edgeAt(HALF, y);
  for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (point(y, m)[0] < d) a = m; else b = m; }
  return point(y, a)[2];
}
