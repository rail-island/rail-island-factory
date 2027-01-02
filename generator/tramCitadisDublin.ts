// Dublin's Citadis 402 (Luas Green Line; docs/models/recognisable-trams.md): a
// flat raked windscreen in lilac-silver pillars, a five-sided cab window behind
// each, an arched intake over it, two oval lamp units in a yellow swoop that
// runs on as the yellow line under the windows, a grey bumper with round red
// lamps. Read off assets/alstom-citadis (the two Dublin photographs); d is
// metres back from the tip.

import type { BusFace } from "./busFace.ts";
import type { NoseLayer } from "./cabNose.ts";
import { edgeAt } from "./seriesCab.ts";
import type { Citadis402 } from "./tramCitadis402.ts";
import { wiperBar } from "./tramSkoda15t.ts";
import { block, side } from "./vehicleParts.ts";

type P2 = [number, number];

const HW = 1.2;
const JOIN = 2.85;
/** The yellow line's foot and head, the roof's foot. */
const [LINE0, LINE1, CANT] = [1.0, 1.13, 2.8];

/** The cab side window's front and rear edges: [y, d]. */
const SIDE_F: P2[] = [[1.17, 0.52], [2.7, 1.14]];
const SIDE_R: P2[] = [[1.17, 2.02], [1.85, 2.42], [2.7, 2.42]];
/** The arched intake over it. */
const VENT: P2[] = [[1.42, 2.9], [1.6, 3.06], [1.85, 3.13], [2.15, 3.13], [2.36, 2.9]];
const ventHead = (d: number): number => edgeAt(VENT, d);

/** The windscreen's half width: a trapezoid. */
const screenHalf = (y: number): number => 0.97 - 0.085 * (y - 1.13);
/** The yellow swoop's foot, hanging under the lamps. */
const swoop = (lat: number): number => 0.78 + 0.2 * (lat / 0.95) ** 2;

const LAYERS: NoseLayer[] = [
  { mat: "bumper", name: "bumper", where: { y: [0.2, 0.52] }, inside: (q) => q.y <= 0.52 && Math.abs(q.lat) <= 1.02 && q.d < 0.9 },
  { mat: "line", name: "swoop", where: { y: [0.76, LINE1] }, inside: (q) => Math.abs(q.lat) <= 0.95 && q.d < 0.5 && q.y >= swoop(q.lat) && q.y <= 1.1 },
  { mat: "mask", name: "screen surround", where: { y: [1.1, 3.1] }, inside: (q) => q.d < 1.7 && Math.abs(q.lat) <= screenHalf(q.y) && q.y >= 1.12 && q.y <= 3.06 },
  { mat: "glass", name: "windscreen", where: { y: [1.1, 3.1] }, inside: (q) => q.d < 1.7 && Math.abs(q.lat) <= screenHalf(q.y) - 0.045 && q.y >= 1.17 && q.y <= 3.01 },
  { mat: "glass", name: "cab side window", where: { y: [1.17, 2.7] }, inside: (q) => Math.abs(q.lat) > screenHalf(q.y) + 0.04 && q.y >= 1.17 && q.y <= 2.7 && q.d >= edgeAt(SIDE_F, q.y) && q.d <= edgeAt(SIDE_R, q.y) },
  { mat: "gap402", name: "intake", where: { y: [2.86, 3.16] }, inside: (q) => Math.abs(q.lat) > 0.8 && q.d >= 1.42 && q.d <= 2.36 && q.y >= 2.87 && q.y <= ventHead(q.d) },
  { mat: "roof", name: "intake cover", where: { y: [2.86, 3.16] }, inside: (q) => Math.abs(q.lat) > 0.8 && q.d >= 1.52 && q.d <= 2.3 && q.y >= 2.9 && q.y <= ventHead(q.d) - 0.045 },
];

/** An oval on the face: [lat, y] corners round (lat, y). */
const oval = (lat: number, y: number, a: number, b: number): P2[] => Array.from({ length: 14 }, (_, k): P2 => [lat + a * Math.cos((k * Math.PI) / 7), y + b * Math.sin((k * Math.PI) / 7)]);

const FACE: BusFace = {
  face: {
    dJoin: JOIN,
    dSide: 2.0,
    profile: [[0.22, 0.14], [0.4, 0.05], [0.6, 0], [0.9, 0.02], [1.12, 0.09], [2.0, 0.43], [2.8, 0.78], [3.05, 0.95], [3.18, 1.2], [3.27, 1.7], [3.3, 2.5]],
    corner: [[0.22, 0.5], [3.3, 0.5]],
    cornerDepth: [[0.22, 1.1], [0.6, 1.2], [1.12, 1.15], [2.8, 1.0], [3.05, 0.9], [3.2, 0.7], [3.3, 0.2]],
    bulge: 0.06,
    rows: [0.4, 0.52, 0.8, 1.0, 1.13, 1.6, 2.1, 2.6, 2.8, 3.06, 3.18, 3.27],
    cols: [4, 7, 1, 1],
    tolerance: 0.018,
    roofFrom: CANT,
    panes: [],
    layers: LAYERS,
    decals: [-1, 1].flatMap((s) => [{ mat: "lampBowl", pts: oval(s * 0.59, 0.985, 0.18, 0.105) }]),
    lamps: [
      [-0.64, 0.99, 0.078, "lampHead"], [0.64, 0.99, 0.078, "lampHead"], [-0.49, 0.98, 0.05, "lampRed"], [0.49, 0.98, 0.05, "lampRed"],
      [-0.68, 0.4, 0.07, "lampRed"], [0.68, 0.4, 0.07, "lampRed"],
    ],
    texts: [{ text: "SANDYFORD", lat: 0, y: 2.76, h: 0.13, mat: "route" }],
    fittings: (m, n) => {
      m.scope("wiper", () => {
        for (const [a, b] of [[[-0.05, 1.14], [-0.42, 1.78]], [[0.02, 1.14], [-0.38, 1.8]], [[-0.42, 1.36], [-0.4, 2.2]]] as Array<[P2, P2]>) wiperBar(m, n, a, b);
      });
      // the camera pods under the intakes, the amber repeaters on the post behind the cab window
      m.scope("cameras", () => {
        const at = (d: number): number => n.s.e * (n.s.xTip - d);
        for (const s of [-1, 1]) {
          block(m, "cant", Math.min(at(2.05), at(2.5)), Math.max(at(2.05), at(2.5)), 2.74, 2.85, ...side(s, HW - 0.06, HW + 0.05));
          for (const y of [1.0, 2.52]) block(m, "lampAmber", Math.min(at(2.58), at(2.63)), Math.max(at(2.58), at(2.63)), y, y + 0.13, ...side(s, HW - 0.01, HW + 0.02));
        }
      });
    },
  },
  bands: [[0.22, LINE0, "body"], [LINE0, LINE1, "line"], [LINE1, CANT, "body"]],
  roof: "cant",
};

/** Dublin: lilac silver with a yellow line, black-framed windows, doors of dark glass to the floor. */
export const DUBLIN: Citadis402 = {
  width: 2 * HW, face: FACE, eave: CANT,
  section: [[HW, 0.22], [HW, 2.72], [HW - 0.04, 2.9], [HW - 0.18, 3.12], [HW - 0.38, 3.25], [0.5, 3.3]],
  paint: [[LINE0, "body"], [LINE1, "line"], [CANT, "body"]],
  colors: { body: "#a39daa", line: "#e3a526", ribbon: "#1f2024", frame: "#2b2c2f", cant: "#aaa4b1", roof: "#b4b0ba", mask: "#24252a", bumper: "#6a6672", route: "#39d98a", bellows: "#3b3a40", seam402: "#716c78", gap402: "#1d1d20", lampBowl: "#8b8891", deck: "#98939f", grilleDark: "#35343a" },
  window: { y: [1.18, 2.6], fw: 0.045 }, doorPaint: "ribbon", doorLight: [0.45, 2.5],
  bogieCover: "notched", joints: { inset: 0.06, folds: 4, depth: 0.04, foot: 0.3 },
  frontShape: {
    plan: [[0, 0.62], [0.3, 0.86], [0.8, 0.96], [1.3, 1]],
    top: [[0, 0.02], [0.4, 0.45], [0.95, 0.9], [1.7, 1]],
  },
  screen: [1.15, 3.0],
};
