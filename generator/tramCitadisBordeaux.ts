// The Alstom Citadis 402 as built for Bordeaux (docs/models/recognisable-trams.md):
// 44 m in seven sections. Its nose is an egg: one great bowed windscreen running
// from a dark smile-shaped bumper with a single head lamp up into the roof, slate
// pillars sweeping back at its sides, a leaf-shaped cab side window behind each
// and an arch of slate paint rising round that window from the chin to the roof.
// The sides are silver below, black round the glass, with a slate cove over it.
// The sides are shared with its sisters (tramCitadis402.ts).
// Heights and lengths are read off assets/alstom-citadis (a true side view and a
// head-on one); d is metres back from the tip.

import type { BusFace } from "./busFace.ts";
import type { NoseLayer } from "./cabNose.ts";
import { edgeAt } from "./seriesCab.ts";
import { wiperBar } from "./tramSkoda15t.ts";
import type { Citadis402 } from "./tramCitadis402.ts";
import { block, side } from "./vehicleParts.ts";

type P2 = [number, number];

const JOIN = 2.85;
/** The sill's head, the stripe's foot, the glass ribbon's foot and head, the roof's foot. */
const [SILL, STRIPE, BELT, HEAD, CANT] = [0.28, 1.02, 1.1, 2.64, 2.9];

/** The slate arch's rear edge, the cab side window's front and rear edges: [y, d]. */
const ARCH: P2[] = [[0.48, 0.25], [0.54, 0.85], [0.64, 1.35], [0.8, 1.8], [1.1, 2.18], [1.5, 2.46], [2.0, 2.66], [2.5, 2.78], [2.95, JOIN], [3.3, JOIN]];
const LEAF_F: P2[] = [[0.62, 1.0], [1.0, 1.05], [1.39, 1.15], [2.1, 1.48], [2.5, 1.76], [2.75, 2.02], [2.95, 2.4]];
const LEAF_R: P2[] = [[0.62, 1.04], [0.74, 1.3], [0.95, 1.7], [1.25, 2.04], [1.6, 2.3], [2.0, 2.48], [2.39, 2.58], [2.95, 2.6]];

/** The dark surround's foot: a smile, by lateral position. */
const smile = (lat: number): number => 1.2 - 0.57 * Math.sqrt(Math.max(0, 1 - (lat / 1.0) ** 2));

/** The glass's foot: nearly level, lifted by the round boss of the single head lamp. */
const glassFoot = (lat: number): number => Math.max(1.1 + 0.07 * lat * lat, 0.9 + Math.sqrt(Math.max(0, 0.27 ** 2 - lat * lat)));

const LAYERS: NoseLayer[] = [
  { mat: "sill", name: "sill", where: { y: [0.2, SILL] }, inside: (q) => q.y <= SILL },
  { mat: "cant", name: "arch", inside: (q) => q.y >= ARCH[0]![0] && q.d <= edgeAt(ARCH, q.y) },
  { mat: "glass", name: "cab side window", where: { y: [LEAF_F[0]![0], LEAF_F[LEAF_F.length - 1]![0]] }, inside: (q) => q.y >= 0.62 && q.y <= 2.95 && q.d >= edgeAt(LEAF_F, q.y) && q.d <= edgeAt(LEAF_R, q.y) },
  { mat: "mask", name: "screen surround", where: { y: [0.6, 3.12] }, inside: (q) => Math.abs(q.lat) <= 1.0 - 0.035 * Math.max(0, q.y - 1.2) && q.y >= smile(q.lat) && q.y <= 3.12 && q.d < 2.2 },
  { mat: "glass", name: "windscreen", where: { y: [1.05, 3.07] }, inside: (q) => Math.abs(q.lat) <= 0.93 - 0.035 * Math.max(0, q.y - 1.2) && q.y >= glassFoot(q.lat) && q.y <= 3.07 && q.d < 2.2 },
];

const section = (hw: number): P2[] => [[hw, 0.22], [hw, 2.62], [hw - 0.05, 2.9], [hw - 0.2, 3.14], [hw - 0.38, 3.26], [0.5, 3.3]];

function noseOf(hw: number): BusFace {
  return {
    face: {
      dJoin: JOIN,
      dSide: 2.7,
      profile: [[0.22, 0.16], [0.4, 0.06], [0.7, 0], [1.05, 0], [1.39, 0.06], [1.84, 0.2], [2.28, 0.47], [2.62, 0.81], [2.9, 1.2], [3.05, 1.46], [3.2, 1.9], [3.3, 2.6]],
      // an ellipse in plan: the pillars stand 0.85 m behind the tip
      corner: [[0.22, hw - 0.2], [3.3, hw - 0.2]],
      cornerDepth: [[0.22, 1.9], [0.7, 2.15], [1.4, 2.3], [2.1, 2.2], [2.62, 1.95], [2.9, 1.63], [3.05, 1.35], [3.2, 0.9], [3.3, 0.2]],
      bulge: 0.02,
      rows: [0.28, 0.42, 0.7, 1.05, 1.39, 1.84, 2.28, 2.9, 3.05, 3.2],
      cols: [2, 12, 1, 1],
      tolerance: 0.018,
      roofFrom: CANT,
      panes: [],
      layers: LAYERS,
      lamps: [
        [0, 0.86, 0.1, "lampHead"],
        [-0.8, 0.56, 0.055, "lampRed"], [0.8, 0.56, 0.055, "lampRed"], [-0.94, 0.58, 0.05, "lampAmber"], [0.94, 0.58, 0.05, "lampAmber"],
      ],
      texts: [{ text: "C", lat: -0.56, y: 2.68, h: 0.13, mat: "route" }, { text: "GARE ST JEAN", lat: 0.08, y: 2.69, h: 0.105, mat: "route" }],
      fittings: (m, n) => {
        m.scope("wiper", () => {
          for (const [a, b] of [[[-0.09, 1.15], [-0.48, 1.66]], [[-0.02, 1.15], [-0.45, 1.68]], [[-0.49, 1.27], [-0.49, 1.98]]] as Array<[P2, P2]>) wiperBar(m, n, a, b);
        });
        // the camera pods behind the arch's head
        m.scope("cameras", () => {
          const x = n.s.e * (n.s.xTip - 2.62);
          for (const s of [-1, 1]) block(m, "cant", x - 0.1, x + 0.08, 2.62, 2.8, ...side(s, hw - 0.1, hw + 0.028));
        });
      },
    },
    bands: [[0.22, STRIPE, "body"], [STRIPE, BELT, "stripe"], [BELT, HEAD, "ribbon"], [HEAD, CANT, "cant"]],
    roof: "roof",
  };
}

/** Bordeaux: silver below, one black glass ribbon, a slate cove and roof. */
export const BORDEAUX: Citadis402 = {
  width: 2.4, section: section(1.2), face: noseOf(1.2), eave: CANT,
  paint: [[SILL, "sill"], [STRIPE, "body"], [BELT, "stripe"], [HEAD, "ribbon"], [CANT, "cant"]],
  colors: { body: "#9c9b97", sill: "#3c525f", stripe: "#9c9b97", ribbon: "#1b1c1f", frame: "#2b2c2f", cant: "#4d6f7e", roof: "#3f5867", mask: "#1e2839", route: "#c9d84e", bellows: "#8b8580", seam402: "#5f605e", deck: "#56707d", grilleDark: "#22282d", logoA: "#d8347f", logoB: "#5bb04a" },
  window: { y: [1.14, 2.56], fw: 0.06 }, doorPaint: "bands",
  bogieCover: "panel", joints: { inset: 0.025, folds: 5, depth: 0.035, foot: 0.3 },
  logo: true,
  frontShape: {
    plan: [[0, 0.3], [0.3, 0.62], [0.9, 0.85], [1.6, 0.97], [2.3, 1]],
    top: [[0, 0.12], [0.2, 0.36], [0.47, 0.55], [0.91, 0.75], [1.46, 0.9], [2.4, 1]],
  },
  screen: [1.1, 3.02],
};
