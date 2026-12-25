// What the CRH trains share (docs/models/china-units.md): the Velaro CN's size and running gear, the CRH livery's
// paint and the "Hexie hao" characters. The CRH3C itself is drawn by cnCrh3cTrain.ts, the CRH380B by cnCrh380b.ts.

import type { Pt } from "./sliceLoft.ts";
import { c } from "./seriesHelpers.ts";

/** The outline seen in a mirror across the middle. */
export const mirror = (pts: readonly Pt[]): Pt[] => pts.map(([l, y]): Pt => [-l, y]).reverse();
/** A polyline as thin quads, each counter-clockwise seen head-on. */
export const seam = (pts: readonly Pt[], t: number): Pt[][] => pts.slice(1).map((b, i): Pt[] => {
  const a = pts[i]!, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = (-(b[1] - a[1]) / len) * t, ny = ((b[0] - a[0]) / len) * t;
  const q: Pt[] = [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]];
  const area = q.reduce((s, p, k) => { const n = q[(k + 1) % 4]!; return s + p[0] * n[1] - n[0] * p[1]; }, 0);
  return area < 0 ? q.reverse() : q;
});

/**
 * The face's black "Hexie hao" (the three characters he, xie, hao), simplified strokes in a unit cell
 * (x right, y up).
 */
export const HEXIE: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  [[[0.38, 0.97], [0.08, 0.88]], [[0.04, 0.7], [0.46, 0.7]], [[0.25, 0.9], [0.25, 0.0]], [[0.24, 0.62], [0.04, 0.28]], [[0.27, 0.6], [0.44, 0.42]],
    [[0.56, 0.22], [0.56, 0.76], [0.94, 0.76], [0.94, 0.22], [0.56, 0.22]]],
  [[[0.06, 0.94], [0.16, 0.84]], [[0.02, 0.62], [0.15, 0.62], [0.15, 0.08], [0.26, 0.2]],
    [[0.4, 0.98], [0.4, 0.56], [0.6, 0.62]], [[0.4, 0.78], [0.56, 0.8]], [[0.72, 0.98], [0.72, 0.6], [0.97, 0.58]], [[0.88, 0.88], [0.74, 0.8]],
    [[0.42, 0.0], [0.42, 0.44], [0.9, 0.44], [0.9, 0.0], [0.42, 0.0]], [[0.42, 0.22], [0.9, 0.22]], [[0.68, 0.52], [0.62, 0.45]]],
  [[[0.26, 0.6], [0.26, 0.96], [0.74, 0.96], [0.74, 0.6], [0.26, 0.6]], [[0.04, 0.48], [0.96, 0.48]],
    [[0.36, 0.48], [0.28, 0.28], [0.86, 0.28], [0.8, 0.02], [0.58, 0.06]]],
];
/** The CRH livery's title and paint; the band's blue sampled in sunlight (photo-crh3c-hexie-emu.jpg). */
export const CRH_LIVERY = {
  title: "CRH blue", number: "CRH3-037C",
  palette: {
    white: c("#eff1f0"), blue: c("#1048a8"), navy: c("#1b2547"), lip: c("#b9bec2", 0.35), lens: c("#bfc6ca", 0.2), seam: c("#8d9396", 0.5),
    roofG: c("#dcdfe0", 0.55), skirtG: c("#d6d9da", 0.6), cabMask: c("#1d1f22", 0.3),
  },
};

/** The CRH3C's lengths over the couplers, running gear and game properties. */
export const CRH3C = {
  endLength: 25.675, midLength: 24.775, bogieCentres: 17.375, wheelR: 0.46, wheelbase: 2.5,
  weight: { end: 55, middle: 50 }, power: 1100, maxspeed: 350,
};
