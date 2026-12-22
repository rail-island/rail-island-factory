// The Alstom Citadis 402 as built for Bordeaux (docs/models/recognisable-trams.md):
// 44 m in seven sections. Its nose is an egg: one great bowed windscreen running
// from a dark smile-shaped bumper with a single head lamp up into the roof, slate
// pillars sweeping back at its sides, a leaf-shaped cab side window behind each
// and an arch of slate paint rising round that window from the chin to the roof.
// The sides are silver below, black round the glass, with a slate cove over it.
// Heights and lengths are read off assets/alstom-citadis (a true side view and a
// head-on one); d is metres back from the tip.

import type { BusFace } from "./busFace.ts";
import type { NoseLayer } from "./cabNose.ts";
import { edgeAt } from "./seriesCab.ts";
import { wiperBar } from "./tramSkoda15t.ts";
import { arm, bogies, lay, lowFloor } from "./worldTramShapes.ts";
import type { TramWindow, WorldTramSpec } from "./worldTramKit.ts";
import { block, side } from "./vehicleParts.ts";

type P2 = [number, number];

const JOIN = 2.85;
/** The sill's head, the stripe's foot, the glass ribbon's foot and head, the roof's foot. */
const [SILL, STRIPE, BELT, HEAD, CANT] = [0.28, 1.02, 1.1, 2.64, 2.9];

/** The slate arch's rear edge, the cab side window's front and rear edges: [y, d]. */
const ARCH: P2[] = [[0.48, 0.25], [0.54, 0.85], [0.64, 1.35], [0.8, 1.8], [1.1, 2.18], [1.5, 2.46], [2.0, 2.66], [2.5, 2.78], [2.95, JOIN], [3.3, JOIN]];
const LEAF_F: P2[] = [[0.7, 1.02], [1.0, 1.06], [1.39, 1.16], [2.1, 1.52], [2.5, 1.8], [2.75, 2.06], [2.95, 2.46]];
const LEAF_R: P2[] = [[0.7, 1.06], [0.84, 1.42], [1.05, 1.72], [1.34, 1.99], [1.67, 2.24], [2.0, 2.41], [2.39, 2.52], [2.95, 2.56]];

/** The dark surround's foot: a smile, by lateral position. */
const smile = (lat: number): number => 1.2 - 0.57 * Math.sqrt(Math.max(0, 1 - (lat / 1.0) ** 2));

/** The glass's foot: nearly level, lifted by the round boss of the single head lamp. */
const glassFoot = (lat: number): number => Math.max(1.1 + 0.07 * lat * lat, 0.9 + Math.sqrt(Math.max(0, 0.27 ** 2 - lat * lat)));

const LAYERS: NoseLayer[] = [
  { mat: "sill", name: "sill", where: { y: [0.2, SILL] }, inside: (q) => q.y <= SILL },
  { mat: "cant", name: "arch", inside: (q) => q.y >= ARCH[0]![0] && q.d <= edgeAt(ARCH, q.y) },
  { mat: "glass", name: "cab side window", where: { y: [LEAF_F[0]![0], LEAF_F[LEAF_F.length - 1]![0]] }, inside: (q) => q.y >= 0.7 && q.y <= 2.95 && q.d >= edgeAt(LEAF_F, q.y) && q.d <= edgeAt(LEAF_R, q.y) },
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

const NOSES: Readonly<Record<string, BusFace>> = { "2.4": noseOf(1.2), "2.65": noseOf(1.325) };

const SECTIONS = [7.55, 5.9, 4.4, 5.9, 4.4, 5.9, 7.55];
const GAP = 0.4;
const L = 44;

// the lettering is Bordeaux's: dark on the dark glass in the others (a livery changes colours only)
const LIVERIES: Readonly<Record<string, Record<string, string>>> = {
  bordeaux: { body: "#a5a19a", sill: "#4c5f6b", stripe: "#a5a19a", ribbon: "#1b1c1f", frame: "#2b2c2f", cant: "#66838f", roof: "#4c6475", mask: "#1e2839", route: "#c9d84e" },
  // Dublin's lilac silver and yellow line (its own cars have another nose)
  dublin: { body: "#a59fa8", sill: "#6b6670", stripe: "#eeb021", ribbon: "#1b1c1f", frame: "#2b2c2f", cant: "#aea8b2", roof: "#a59fa8", mask: "#26252b", route: "#26323c" },
  dubai: { body: "#dde0e2", sill: "#5c6064", stripe: "#dde0e2", ribbon: "#1b1c1f", frame: "#2b2c2f", cant: "#8f9498", roof: "#d3d6d8", mask: "#1a1b1e", route: "#26323c" },
};

export function bordeauxCitadisSpec(livery: string): WorldTramSpec {
  const width = livery === "dubai" ? 2.65 : 2.4;
  const l = lay(SECTIONS, GAP);
  const pane = (u0: number, u1: number): TramWindow => ({ u: [u0, u1], y: [1.14, 2.56], frame: "ribbon", fw: 0.06, round: 0.06 });
  const cab = [pane(4.0, 5.55), pane(5.62, 7.2)];
  const wide = [1, 5].map((i) => pane(l.at(i, 2.0), l.at(i, 3.9)));
  const middle = [pane(l.at(3, 0.35), l.at(3, 2.15)), pane(l.at(3, 3.75), l.at(3, 5.55))];
  const carried = [2, 4].flatMap((i) => [pane(l.at(i, 0.5), l.at(i, 2.17)), pane(l.at(i, 2.23), l.at(i, 3.9))]);
  const windows = [...cab, ...wide, ...middle, ...carried, ...cab.map((w): TramWindow => ({ ...w, u: [L - w.u[1], L - w.u[0]] }))];
  return lowFloor({
    sections: SECTIONS, gap: GAP, width, height: 3.3, front: "modern",
    // a single leaf behind each cab, two double doors in the second and sixth sections, one in the fourth
    doors: [[2.95, 3.85], ...[1, 5].flatMap((i): P2[] => [[l.at(i, 0.5), l.at(i, 1.8)], [l.at(i, 4.1), l.at(i, 5.4)]]), [l.at(3, 2.3), l.at(3, 3.6)], [L - 3.85, L - 2.95]],
    trucks: bogies(1.6, 5.45, l.mid(2), l.mid(4), L - 5.45),
    collector: arm(l.mid(4)),
    colors: { bellows: "#77736f", ...LIVERIES[livery]! },
    paint: [[STRIPE, "body"], [BELT, "stripe"], [HEAD, "ribbon"], [CANT, "cant"]],
    over: {
      eave: CANT, section: section(width / 2), faces: { front: NOSES[String(width)]! }, noCoupler: true,
      // the doors' lights start at 0.4 m under `windows` (the panes themselves are listed)
      windows: [1.55, 2.56], doorTop: 2.62, doorPaint: "bands", sideWindows: () => windows,
      // the distant model
      frontShape: {
        plan: [[0, 0.3], [0.3, 0.62], [0.9, 0.85], [1.6, 0.97], [2.3, 1]],
        top: [[0, 0.12], [0.2, 0.36], [0.47, 0.55], [0.91, 0.75], [1.46, 0.9], [2.4, 1]],
      },
      screen: [1.1, 3.02], sign: 0,
    },
  });
}
