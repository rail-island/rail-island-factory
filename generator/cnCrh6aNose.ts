// The CRH6A's nose: the surface, the canopy, the cab's window and door, the hatch and the skirt are the
// CRH6F's (cnCrh6fNose.ts) - both trains have one nose, proved by laying it on five photographs of the
// CRH6A (0407, 0403, 0427, 0425 and a set on the Guangshen line) with fitted cameras, within 2 cm. Its own
// are the coupler cover's joint, a rounded trapezoid closed all round, the lens strip a little higher over
// it, and the first sets' paint: the window band's point ahead of the cab door and the orange line diving
// under the cab window. Places are [d behind the tip, height] on the sides, [d, half width] on the crown.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { curve, smooth, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawCrh6fNose, HULL_ROWS, JOIN, noseParts, noseSurface } from "./cnCrh6fNose.ts";

/** The window band's foot and head, and the orange line over it, along every car. */
export const BAND: Pt = [1.965, 2.93];
export const LINE: Pt = [3.0, 3.088];

/** The surface on a finer mesh round the cover, so that its joint runs smooth, the cover's sides rounding over without a step. */
const LEAN = smooth([[0, 1], [0.25, 1], [0.5, 0.998], [0.75, 0.968], [1, 0.932], [1.35, 0.88], [1.7, 0.828], [2.1, 0.843], [2.6, 0.856], [3.1, 0.912], [3.8, 0.935], [4.6, 0.903], [JOIN, 0.903]]);
const ROWS: readonly number[] = [...HULL_ROWS.filter((d) => d < 0.4 || d > 0.6), 0.4, 0.46, 0.505, 0.55, 0.63].sort((a, b) => a - b);
const COLS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.4375, 0.5, 0.5625, 0.625, 0.75, 0.875, 1, 1.5, 2, 2.125, 2.25, 2.375, 2.5, 2.625, 2.75, 2.875, 3];
const HULL = noseSurface(ROWS, COLS, LEAN), PARTS = noseParts(HULL);
const facet = HULL.facet, sidePlace = HULL.sidePlace, crownPlace = HULL.crownPlace, laid = HULL.laid, onSide = HULL.onSide, onCrown = HULL.onCrown, ribbon = HULL.ribbon, disc = HULL.disc;

/** The chart place under the nose at d, z out from the middle. */
function bellyPlace(d: number, z: number): Pt {
  if (z <= 0) return [3 - z * 0.3, d];
  let a = 2, b = 3;
  for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (facet(1, c, d) > z) a = c; else b = c; }
  return [(a + b) / 2, d];
}

/** The cover's joint: over the crown [d, half width], down the sides [d, height], back together under the nose [d, half width]. */
const COVER_TOP: readonly Pt[] = curve([[0.45, -0.02], [0.45, 0.1], [0.461, 0.22], [0.476, 0.36], [0.49, 0.48]], 3);
const COVER_SIDE: readonly Pt[] = curve([[0.498, 1.8], [0.505, 1.68], [0.507, 1.56], [0.508, 1.43], [0.512, 1.3], [0.519, 1.18], [0.53, 1.06], [0.549, 0.95], [0.578, 0.85], [0.612, 0.76]], 3);
const COVER_FOOT: readonly Pt[] = curve([[0.638, 0.64], [0.642, 0.53], [0.632, 0.4], [0.603, 0.26], [0.565, 0.13], [0.552, -0.02]], 3);
const COVER: readonly Pt[] = [...COVER_TOP.map((p) => crownPlace(p[0], p[1])), ...COVER_SIDE.map((p) => sidePlace(p[0], p[1])), ...COVER_FOOT.map((p) => bellyPlace(p[0], p[1]))];
/** Its line, wider under the nose where the surface turns away. */
const joint = (): Field => {
  const w = (p: Pt): number => 0.008 + Math.max(0, Math.min(1, p[0] - 2)) * 0.012;
  return { mat: "seam", outline: [...COVER.map((p): Pt => [p[0], p[1] - w(p)]), ...[...COVER].reverse().map((p): Pt => [p[0], p[1] + w(p)])] };
};

/** The clear strip over the lamps and its black rim [d, half width]. */
const LENS_TOP: readonly Pt[] = [[0.745, -0.02], [0.757, 0.2], [0.79, 0.4], [0.845, 0.575]];
const LENS_FOOT: readonly Pt[] = [[0.785, 0.562], [0.725, 0.53], [0.67, 0.465], [0.6, 0.32], [0.568, 0.14], [0.558, -0.02]];
const RIM_FOOT: readonly Pt[] = [[0.538, -0.02], [0.548, 0.145], [0.582, 0.33], [0.652, 0.482], [0.72, 0.55], [0.805, 0.594]];

/** The band's front [d, height]: a point ahead of the cab door, its edge falling back across the door to the foot. */
const BAND_FRONT: readonly Pt[] = [[JOIN, BAND[1]], [4.9, BAND[1]], [4.5, 2.92], [3.93, 2.878], [3.37, 2.745], [3.9, 2.39], [4.2, 2.24], [4.5, 2.125], [4.88, 2.03], [5.35, 1.975], [JOIN, BAND[0]]];
/** The orange line over the band: level behind the cab door, then down past the cab window's lower corner to its point. */
const DIVE_TOP: readonly Pt[] = curve([[JOIN, LINE[1]], [5.2, LINE[1]], [4.5, 3.087], [3.94, 3.05], [3.66, 3.005], [3.33, 2.915], [3.03, 2.8], [2.77, 2.665], [2.5, 2.512], [2.27, 2.358], [2.04, 2.183], [1.83, 2.015], [1.66, 1.88]], 2);
const DIVE_FOOT: readonly Pt[] = curve([[JOIN, LINE[0]], [5.2, LINE[0]], [4.5, 3.0], [3.94, 2.965], [3.66, 2.92], [3.33, 2.832], [3.03, 2.716], [2.77, 2.578], [2.5, 2.425], [2.27, 2.275], [2.04, 2.118], [1.83, 1.98], [1.66, 1.88]], 2);
/** The grey under the white: from the cover's foot back, rising to the skirt's top. */
const GREY: readonly Pt[] = [...([[0.76, -0.02], [0.8, 0.12], [0.91, 0.27], [1.07, 0.52], [1.28, 0.76], [1.54, 1.0]] as const).map((p) => bellyPlace(p[0], p[1])), ...laid([[1.82, 0.7], [2.17, 0.79], [2.55, 0.882], [3.15, 0.95], [3.5, 0.985], [3.9, 1.03]], false), [3.05, 3.9]];

const FIELDS: readonly Field[] = [
  // six headlamps, the red tail lamps' line along the strip's top
  ...[[0.63, 0.09], [0.65, 0.27], [0.71, 0.44]].map((p): Field => ({ mat: "lampHead", outline: disc(p[0]!, p[1]!, 0.052) })),
  { mat: "lampRed", outline: onCrown([...LENS_TOP.map((p): Pt => [p[0] - 0.012, p[1] - (p[1] > 0.5 ? 0.02 : 0)]), ...[...LENS_TOP].reverse().map((p): Pt => [p[0] - 0.035, p[1] - (p[1] > 0.5 ? 0.02 : 0)])]) },
  { mat: "lens", outline: onCrown([...LENS_TOP, ...LENS_FOOT]) },
  ...PARTS.screen,
  { mat: "strip", outline: onCrown([...LENS_TOP.map((p): Pt => [p[0] + 0.02, p[1]]), ...[...RIM_FOOT].reverse()]) },
  PARTS.canopy,
  ...PARTS.cab,
  ...PARTS.hatch,
  ribbon("orange", DIVE_TOP, DIVE_FOOT),
  { mat: "band", outline: onSide(BAND_FRONT) },
  joint(),
  { mat: "skirtG", outline: GREY },
];

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawCrh6aNose(m: MeshBuilder, X: At): void { drawCrh6fNose(m, X, HULL, FIELDS, [0.45, 0.56]); }
