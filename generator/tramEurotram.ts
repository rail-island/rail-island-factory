// The Strasbourg Eurotram (docs/models/recognisable-trams.md): the first, seven-section
// cars of 1994 (1003, 1004). Its nose is one great sheet of glass running from a green
// lamp panel up and back into the roof, in a thin light arch, over a white rim that
// goes round the whole car; a cab side window shaped like a sail stands behind the arch.
// Long sections of four tall bays, the outer two of them one-leaf doors, alternate with
// short sections of one. The model is about a tenth over the real 33.1 m and 3.0 m
// (its published size is kept), so the photographs are read at 163 px/m on the side view.
// d is metres back from the tip.

import type { BusFace } from "./busFace.ts";
import type { CabNose, NoseLayer } from "./cabNose.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { letter } from "./facePatch.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { wiperBar } from "./tramSkoda15t.ts";
import { block, side } from "./vehicleParts.ts";
import type { TramWindow, WorldTramSpec } from "./worldTramKit.ts";
import { arm, bogies, lay, lowFloor } from "./worldTramShapes.ts";

type P2 = [number, number];

/** Lettering on both flanks of a faced end, centred `d` behind its tip, its foot at y. */
export function flankLetters(m: MeshBuilder, n: CabNose, mat: string, text: string, d: number, y: number, h: number, hw: number): void {
  const [w, gap] = [h * 0.6, h * 0.18];
  const strokes = strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.15);
  const x = n.s.e * (n.s.xTip - d);
  for (const s of [-1, 1]) m.facets(mat, strokes.map(([u, v]): Vec3 => [x + s * u, v, s * (hw + 0.004)]), [0, 0, s]);
}

const HW = 1.2;
const JOIN = 2.4;
/** The green skirt's head, the white rim's head, the dark gutter under the roof. */
const [SKIRT, RIM, GUTTER0, GUTTER1] = [0.352, 0.764, 2.627, 2.693];
const SECTION: P2[] = [[HW, 0.15], [HW, 2.632], [HW - 0.02, 2.711], [HW - 0.13, 2.842], [HW - 0.35, 2.956], [0.45, 3]];

/** The glass's rear edge, the green panel's, the cab side window's front edge: [y, d]. */
const GLASS: P2[] = [[1.15, 0.756], [1.378, 0.9], [1.641, 1.098], [1.904, 1.323], [2.167, 1.566], [2.404, 1.827], [2.605, 2.088], [2.737, 2.268], [2.912, 2.34]];
const PANEL: P2[] = [[0.764, 0.396], [0.843, 0.54], [0.983, 0.666], [1.15, 0.756]];
const SAIL: P2[] = [[1.044, 0.882], [1.106, 0.9], [1.334, 1.026], [1.641, 1.251], [1.956, 1.539], [2.255, 1.854], [2.439, 2.088], [2.579, 2.304]];
const FOOT = 1.132;

/** The desk seen through the glass. */
const desk = (lat: number): number => FOOT + 0.32 * Math.sqrt(Math.max(0, 1 - (lat / 0.92) ** 2));
/** The rim's foot, higher round the front. */
const rimFoot = (d: number): number => SKIRT + 0.105 * Math.max(0, 1 - d / 0.585);

const LAYERS: NoseLayer[] = [
  { mat: "skirt", name: "chin", where: { y: [SKIRT, 0.457] }, inside: (q) => q.y >= SKIRT && q.d < 0.585 && q.y <= rimFoot(q.d) },
  // the black slash through the rim, where the bumper ends
  { mat: "seal", name: "bumper joint", where: { y: [SKIRT, RIM] }, inside: (q) => q.y >= SKIRT && q.y <= RIM && Math.abs(q.d - (0.558 + (q.y - SKIRT) * 0.2)) <= 0.045 },
  { mat: "arch", name: "arch", where: { y: [RIM, 2.93] }, inside: (q) => q.y >= 0.983 && q.y <= 2.93 && q.d <= edgeAt(GLASS, q.y) + 0.055 },
  { mat: "panel", name: "lamp panel", where: { y: [RIM, FOOT] }, inside: (q) => q.y >= RIM && q.y <= FOOT && q.d <= edgeAt(PANEL, q.y) },
  { mat: "glass", name: "windscreen", where: { y: [FOOT, 2.947] }, inside: (q) => q.y >= FOOT && q.y <= 2.947 - 0.1 * q.lat * q.lat && q.d <= edgeAt(GLASS, q.y) },
  { mat: "desk", name: "desk", where: { face: true, y: [FOOT, 1.457] }, inside: (q) => Math.abs(q.lat) < 0.92 && q.y >= FOOT && q.y <= desk(q.lat) && q.d < 0.81 },
  { mat: "glass", name: "cab side window", where: { y: [1.044, 2.579] }, inside: (q) => q.y >= 1.044 && q.y <= 2.579 && q.d >= edgeAt(SAIL, q.y) && q.d <= 2.376 },
  { mat: "desk", name: "desk side", where: { y: [1.071, 1.299] }, inside: (q) => q.y >= 1.071 && q.y <= 1.299 - 0.22 * Math.max(0, q.d - 1.215) && q.d >= edgeAt(SAIL, q.y) + 0.05 && q.d <= 2.07 },
  // the lamp units: clear ovals in the green panel
  ...[-1, 1].map((s): NoseLayer => ({ mat: "lampGlass", name: "lamp unit", where: { face: true, y: [0.825, 0.966] }, inside: (q) => ((q.lat - s * 0.72) / 0.17) ** 2 + ((q.y - 0.895) / 0.07) ** 2 <= 1 })),
];

function face(front: boolean): BusFace {
  return {
    face: {
      dJoin: JOIN,
      dSide: 2.34,
      profile: [[0.15, 0.414], [0.352, 0.108], [0.457, 0.027], [0.58, 0], [0.685, 0.027], [0.755, 0.09], [0.948, 0.171], [1.132, 0.288], [1.422, 0.468], [1.685, 0.648], [1.948, 0.864], [2.211, 1.116], [2.43, 1.368], [2.632, 1.647], [2.781, 1.908], [2.895, 2.142], [2.965, 2.322], [3, JOIN]],
      corner: [[0.15, HW - 0.24], [2.649, HW - 0.24], [3, 0.4]],
      cornerDepth: [[0.15, 0.945], [0.58, 1.035], [1.158, 1.035], [1.948, 0.9], [2.43, 0.702], [2.632, 0.54], [2.781, 0.378], [2.895, 0.225], [2.965, 0.081], [3, 0.009]],
      bulge: 0.02,
      rows: [0.352, 0.457, 0.58, 0.755, 0.948, 1.132, 1.422, 1.948, 2.43, 2.781, 2.895, 2.965],
      cols: [2, 10, 1, 1],
      tolerance: 0.018,
      roofFrom: GUTTER1,
      panes: [],
      layers: LAYERS,
      lamps: front
        ? [[-0.77, 0.895, 0.05, "lampHead"], [0.77, 0.895, 0.05, "lampHead"], [0, 0.895, 0.055, "lampGlass"], [-1.16, 0.282, 0.035, "lampAmber"], [1.16, 0.282, 0.035, "lampAmber"]]
        : [[-0.77, 0.895, 0.05, "lampRed"], [0.77, 0.895, 0.05, "lampRed"], [0, 0.895, 0.055, "lampRed"], [-1.16, 0.282, 0.035, "lampAmber"], [1.16, 0.282, 0.035, "lampAmber"]],
      fittings: (m, n) => {
        const X = (d: number) => n.s.e * (n.s.xTip - d);
        const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
        m.scope("wiper", () => { wiperBar(m, n, [-0.72, 1.167], [0.02, 1.202]); wiperBar(m, n, [-0.66, 1.202], [-0.1, 1.229], 0.01); });
        if (front) m.scope("route", () => { letter(m, n, "route", "C", -0.55, 2.404, 0.125, 0.004, true); letter(m, n, "route", "ESPLANADE", 0.12, 2.404, 0.125, 0.004, true); });
        m.scope("number", () => flankLetters(m, n, "arch", "1004", 2.07, 0.834, 0.12, HW));
        // the rear view cameras behind the arch's head
        m.scope("mirrors", () => {
          for (const s of [-1, 1]) {
            m.rod("arch", [X(2.484), 2.526, s * (HW + 0.02)], [X(2.682), 2.509, s * (HW + 0.05)], 0.05, 8);
            m.rod("arch", [X(2.682), 2.509, s * (HW + 0.05)], [X(2.808), 2.505, s * (HW + 0.03)], 0.085, 8);
          }
        });
        m.scope("cab gutter", () => {
          // no dark gutter over the cab: a plate in the body's paint
          for (const s of [-1, 1]) block(m, "body", ...span(JOIN - 0.03, 3.13), GUTTER0 - 0.012, GUTTER1 + 0.004, ...side(s, HW - 0.06, HW + 0.004));
        });
        m.scope("roof vents", () => {
          for (const z of [-0.33, 0, 0.33]) for (const d of [2.54, 2.65, 2.76]) block(m, "seal", ...span(d, d + 0.05), 2.98, 3.006, z - 0.14, z + 0.14);
        });
      },
    },
    bands: [[0.15, SKIRT, "skirt"], [SKIRT, RIM, "band"], [RIM, GUTTER1, "body"]],
    roof: "roof",
  };
}

const FACES = { front: face(true), rear: face(false) };

/** Cab, long, short, long, short, long, cab: 33.1 m over the ends, with the joints. */
const SECTIONS = [3.15, 6.65, 2.225, 6.65, 2.225, 6.65, 3.15];
const COLORS = {
  skirt: "#173f38", band: "#eef0ef", body: "#a79f97", gutter: "#1d2422", roof: "#b3ada6", arch: "#d3d0cb",
  panel: "#12594f", desk: "#3c7d6b", seal: "#14211f", lampGlass: "#4a4f50", route: "#ee6a34", roofBox: "#7f7b76", grille: "#3b3f3e", bellows: "#1b2826",
};

export function eurotramSpec(): WorldTramSpec {
  const l = lay(SECTIONS, 0.4);
  const long = [1, 3, 5];
  const pane = (i: number, u0: number, u1: number): TramWindow => ({ u: [l.at(i, u0), l.at(i, u1)], y: [1.001, 2.421], frame: "seal", fw: 0.03, round: 0.14 });
  const windows = [...long.flatMap((i) => [pane(i, 1.87, 3.24), pane(i, 3.41, 4.78)]), ...[2, 4].map((i) => pane(i, 0.37, 1.855))];
  return lowFloor({
    sections: SECTIONS, width: 2 * HW, height: 3.0, front: "bulb",
    doors: long.flatMap((i): P2[] => [[l.at(i, 0.2), l.at(i, 1.73)], [l.at(i, 4.92), l.at(i, 6.45)]]),
    // a bogie under each cab and each short section, behind the skirt
    trucks: bogies(1.6, 2.05, l.mid(2), l.mid(4), l.at(6, 1.1)),
    collector: arm(l.at(1, 5.0)),
    colors: COLORS,
    paint: [[SKIRT, "skirt"], [RIM, "band"], [GUTTER0, "body"], [GUTTER1, "gutter"]],
    roofBoxes: [
      ...long.flatMap((i): Array<readonly [number, number, number, number, string]> => [[l.at(i, 1.45), l.at(i, 3.5), 0.42, 0.03, "grille"]]),
      ...[2, 4].map((i): readonly [number, number, number, number, string, number] => [l.at(i, 0.27), l.at(i, 1.955), 0.62, 0.13, "roof", 0.4]),
    ],
    over: {
      floor: 0.15, eave: GUTTER1, section: SECTION, faces: FACES, noCoupler: true, skirted: true,
      windows: [1.001, 2.421], sideWindows: () => windows,
      doorSill: 0.32, doorTop: 2.562, doorPaint: "bands", doorLeaves: 1, doorLights: { y: [[0.825, 2.421]], inset: 0.1, round: 0.14 },
      // the distant model
      frontShape: {
        plan: [[0, 0.24], [0.2, 0.6], [0.55, 0.87], [1.15, 1]],
        upper: [[0.2, 0.2], [0.7, 0.55], [1.4, 0.85], [2.2, 1]],
        top: [[0, 0], [0.32, 0.03], [0.96, 0.45], [1.52, 0.7], [2.12, 0.88], [2.7, 1]],
      },
      screen: [FOOT, 2.912], sign: 0,
    },
  });
}
