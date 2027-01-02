// Dubai's Citadis 402 (docs/models/recognisable-trams.md): a cut-gem nose - a
// prow at knee height, a black mask from the silver bumper over the lamps and the
// raked windscreen, folded back along the cab side to a slanting edge, and an
// anthracite hood over it - on a white and silver body with grey dunes along
// the skirt. Read off assets/alstom-citadis (photo-dubai-alstom-citadis-402.jpg)
// and assets/dubai-citadis; d is metres back from the tip.

import type { BusFace } from "./busFace.ts";
import type { NoseLayer } from "./cabNose.ts";
import { edgeAt } from "./seriesCab.ts";
import type { Citadis402 } from "./tramCitadis402.ts";
import { wiperBar } from "./tramSkoda15t.ts";

type P2 = [number, number];

const HW = 1.325;
const JOIN = 2.85;
/** The silver skirt's head, the roof's foot. */
const [BELT, CANT] = [1.1, 2.9];

/** The dark field's rear edge: forward along the chin, then leaning back up to the roof. */
const MASK: P2[] = [[0.5, 0.3], [0.62, 0.75], [1.15, 1.95], [1.5, 2.06], [3.0, 2.5], [3.3, 2.6]];
const SIDE_F: P2[] = [[1.2, 0.72], [2.62, 1.5]];
const SIDE_R: P2[] = [[1.2, 1.9], [2.62, 2.3]];
const screenHalf = (y: number): number => 0.98 - 0.12 * (y - 1.2);

const LAYERS: NoseLayer[] = [
  { mat: "mask", name: "mask", where: { y: [0.5, 3.3] }, inside: (q) => q.y >= 0.5 && q.d <= edgeAt(MASK, q.y) },
  { mat: "hood", name: "hood", where: { y: [2.7, 3.3] }, inside: (q) => q.y >= 2.72 && q.d <= edgeAt(MASK, q.y) },
  { mat: "glass", name: "windscreen", where: { y: [1.2, 2.66] }, inside: (q) => q.d < 1.9 && Math.abs(q.lat) <= screenHalf(q.y) && q.y >= 1.2 && q.y <= 2.66 },
  { mat: "glass", name: "cab side window", where: { y: [1.2, 2.62] }, inside: (q) => Math.abs(q.lat) > screenHalf(q.y) + 0.06 && q.y >= 1.2 && q.y <= 2.62 && q.d >= edgeAt(SIDE_F, q.y) && q.d <= edgeAt(SIDE_R, q.y) },
  // the red arrow of the operator's mark, on the white behind the mask
  { mat: "emblem", name: "emblem", where: { side: true, y: [1.3, 1.6] }, inside: (q) => q.d >= 2.16 && q.d <= 2.72 && q.y >= 1.36 && q.y <= 1.4 + 0.16 * (1 - Math.abs(q.d - 2.38) / 0.36) },
  { mat: "duneA", name: "dune", where: { side: true, y: [0.5, 1.1] }, inside: (q) => q.d >= 1.95 && q.y >= 0.55 + 0.22 * (q.d - 1.95) && q.y <= 1.08 - 0.2 * (q.d - 1.95) },
];

const FACE: BusFace = {
  face: {
    dJoin: JOIN,
    dSide: 2.1,
    profile: [[0.22, 0.3], [0.5, 0.18], [1.05, 0], [1.2, 0.07], [2.66, 1.0], [2.9, 1.3], [3.24, 1.95], [3.3, 2.25]],
    // cut corners: a short radius over a long depth reads as a folded plane
    corner: [[0.22, 0.62], [1.05, 0.55], [3.3, 0.6]],
    cornerDepth: [[0.22, 1.2], [1.05, 1.5], [2.66, 1.2], [2.9, 1.1], [3.2, 0.75], [3.3, 0.3]],
    bulge: 0.05,
    rows: [0.36, 0.5, 0.78, 1.05, 1.2, 1.7, 2.2, 2.66, 2.72, 2.9, 3.24],
    cols: [3, 5, 1, 1],
    tolerance: 0.018,
    roofFrom: CANT,
    panes: [],
    layers: LAYERS,
    lamps: [
      [0, 0.93, 0.07, "steel"],
      [-0.62, 0.8, 0.07, "lampHead"], [0.62, 0.8, 0.07, "lampHead"], [-0.8, 0.8, 0.055, "lampHead"], [0.8, 0.8, 0.055, "lampHead"],
      [-0.72, 0.97, 0.05, "lampRed"], [0.72, 0.97, 0.05, "lampRed"],
    ],
    texts: [{ text: "JBR", lat: 0.3, y: 2.45, h: 0.12, mat: "route" }],
    fittings: (m, n) => {
      m.scope("wiper", () => {
        for (const [a, b] of [[[-0.5, 1.2], [-0.78, 1.72]], [[-0.44, 1.2], [-0.74, 1.74]], [[-0.78, 1.36], [-0.72, 2.16]]] as Array<[P2, P2]>) wiperBar(m, n, a, b);
      });
    },
  },
  bands: [[0.22, BELT, "skirt"], [BELT, CANT, "body"]],
  roof: "cant",
};

/** Dubai: white over silver, black doors and window frames, grey dunes. */
export const DUBAI: Citadis402 = {
  width: 2 * HW, face: FACE, eave: CANT,
  section: [[HW, 0.22], [HW, 2.66], [HW - 0.05, 2.9], [HW - 0.2, 3.14], [HW - 0.4, 3.26], [0.5, 3.3]],
  paint: [[BELT, "skirt"], [CANT, "body"]],
  colors: { body: "#e4e6e7", skirt: "#b9bdc0", ribbon: "#1b1c1f", frame: "#2b2c2f", cant: "#dcdfe0", roof: "#c9cccd", mask: "#17181b", hood: "#46484d", route: "#39d98a", emblem: "#d3222a", bellows: "#3a3b3e", seam402: "#888c8f", deck: "#b4b8ba", grilleDark: "#3d4043", duneA: "#a3adb1", duneB: "#87949a" },
  window: { y: [1.18, 2.6], fw: 0.045 }, doorPaint: "ribbon", doorLight: [0.45, 2.5],
  bogieCover: "panel", coverPaint: "skirt", dunes: true, joints: { inset: 0.06, folds: 4, depth: 0.04, foot: 0.3 },
  frontShape: {
    plan: [[0, 0.5], [0.4, 0.74], [1.0, 0.92], [1.6, 1]],
    top: [[0, 0.02], [0.6, 0.45], [1.2, 0.85], [2.2, 1]],
  },
  screen: [1.2, 2.66],
};
