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
const JOIN = 2.7;
/** The green skirt's head, the white rim's head, the dark gutter under the roof. */
const [SKIRT, RIM, GUTTER0, GUTTER1] = [0.38, 0.85, 2.975, 3.05];
const SECTION: P2[] = [[HW, 0.15], [HW, 2.98], [HW - 0.02, 3.07], [HW - 0.13, 3.22], [HW - 0.35, 3.35], [0.45, 3.4]];

/** The glass's rear edge, the green panel's, the cab side window's front edge: [y, d]. */
const GLASS: P2[] = [[1.29, 0.84], [1.55, 1.0], [1.85, 1.22], [2.15, 1.47], [2.45, 1.74], [2.72, 2.03], [2.95, 2.32], [3.1, 2.52], [3.3, 2.6]];
const PANEL: P2[] = [[0.85, 0.44], [0.94, 0.6], [1.1, 0.74], [1.29, 0.84]];
const SAIL: P2[] = [[1.17, 0.98], [1.24, 1.0], [1.5, 1.14], [1.85, 1.39], [2.21, 1.71], [2.55, 2.06], [2.76, 2.32], [2.92, 2.56]];
const FOOT = 1.27;

/** The desk seen through the glass. */
const desk = (lat: number): number => FOOT + 0.36 * Math.sqrt(Math.max(0, 1 - (lat / 0.92) ** 2));
/** The rim's foot, higher round the front. */
const rimFoot = (d: number): number => SKIRT + 0.12 * Math.max(0, 1 - d / 0.65);

const LAYERS: NoseLayer[] = [
  { mat: "skirt", name: "chin", where: { y: [SKIRT, 0.5] }, inside: (q) => q.y >= SKIRT && q.d < 0.65 && q.y <= rimFoot(q.d) },
  // the black slash through the rim, where the bumper ends
  { mat: "seal", name: "bumper joint", where: { y: [SKIRT, RIM] }, inside: (q) => q.y >= SKIRT && q.y <= RIM && Math.abs(q.d - (0.62 + (q.y - SKIRT) * 0.2)) <= 0.045 },
  { mat: "arch", name: "arch", where: { y: [RIM, 3.32] }, inside: (q) => q.y >= 1.1 && q.y <= 3.32 && q.d <= edgeAt(GLASS, q.y) + 0.055 },
  { mat: "panel", name: "lamp panel", where: { y: [RIM, FOOT] }, inside: (q) => q.y >= RIM && q.y <= FOOT && q.d <= edgeAt(PANEL, q.y) },
  { mat: "glass", name: "windscreen", where: { y: [FOOT, 3.34] }, inside: (q) => q.y >= FOOT && q.y <= 3.34 - 0.1 * q.lat * q.lat && q.d <= edgeAt(GLASS, q.y) },
  { mat: "desk", name: "desk", where: { face: true, y: [FOOT, 1.64] }, inside: (q) => Math.abs(q.lat) < 0.92 && q.y >= FOOT && q.y <= desk(q.lat) && q.d < 0.9 },
  { mat: "glass", name: "cab side window", where: { y: [1.17, 2.92] }, inside: (q) => q.y >= 1.17 && q.y <= 2.92 && q.d >= edgeAt(SAIL, q.y) && q.d <= 2.64 },
  { mat: "desk", name: "desk side", where: { y: [1.2, 1.46] }, inside: (q) => q.y >= 1.2 && q.y <= 1.46 - 0.22 * Math.max(0, q.d - 1.35) && q.d >= edgeAt(SAIL, q.y) + 0.05 && q.d <= 2.3 },
  // the lamp units: clear ovals in the green panel
  ...[-1, 1].map((s): NoseLayer => ({ mat: "lampGlass", name: "lamp unit", where: { face: true, y: [0.92, 1.08] }, inside: (q) => ((q.lat - s * 0.72) / 0.17) ** 2 + ((q.y - 1.0) / 0.075) ** 2 <= 1 })),
];

function face(front: boolean): BusFace {
  return {
    face: {
      dJoin: JOIN,
      dSide: 2.6,
      profile: [[0.15, 0.46], [0.38, 0.12], [0.5, 0.03], [0.64, 0], [0.76, 0.03], [0.84, 0.1], [1.06, 0.19], [1.27, 0.32], [1.6, 0.52], [1.9, 0.72], [2.2, 0.96], [2.5, 1.24], [2.75, 1.52], [2.98, 1.83], [3.15, 2.12], [3.28, 2.38], [3.36, 2.58], [3.4, JOIN]],
      corner: [[0.15, HW - 0.24], [3.0, HW - 0.24], [3.4, 0.4]],
      cornerDepth: [[0.15, 1.05], [0.64, 1.15], [1.3, 1.15], [2.2, 1.0], [2.75, 0.78], [2.98, 0.6], [3.15, 0.42], [3.28, 0.25], [3.36, 0.09], [3.4, 0.01]],
      bulge: 0.02,
      rows: [0.38, 0.5, 0.64, 0.84, 1.06, 1.27, 1.6, 2.2, 2.75, 3.15, 3.28, 3.36],
      cols: [2, 10, 1, 1],
      tolerance: 0.018,
      roofFrom: GUTTER1,
      panes: [],
      layers: LAYERS,
      lamps: front
        ? [[-0.77, 1.0, 0.05, "lampHead"], [0.77, 1.0, 0.05, "lampHead"], [0, 1.0, 0.055, "lampGlass"], [-1.16, 0.3, 0.035, "lampAmber"], [1.16, 0.3, 0.035, "lampAmber"]]
        : [[-0.77, 1.0, 0.05, "lampRed"], [0.77, 1.0, 0.05, "lampRed"], [0, 1.0, 0.055, "lampRed"], [-1.16, 0.3, 0.035, "lampAmber"], [1.16, 0.3, 0.035, "lampAmber"]],
      fittings: (m, n) => {
        const X = (d: number) => n.s.e * (n.s.xTip - d);
        const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
        m.scope("wiper", () => { wiperBar(m, n, [-0.72, 1.31], [0.02, 1.35]); wiperBar(m, n, [-0.66, 1.35], [-0.1, 1.38], 0.01); });
        if (front) m.scope("route", () => { letter(m, n, "route", "C", -0.55, 2.72, 0.14, 0.004, true); letter(m, n, "route", "ESPLANADE", 0.12, 2.72, 0.14, 0.004, true); });
        m.scope("number", () => flankLetters(m, n, "arch", "1004", 2.3, 0.93, 0.13, HW));
        // the rear view cameras behind the arch's head
        m.scope("mirrors", () => {
          for (const s of [-1, 1]) {
            m.rod("arch", [X(2.76), 2.86, s * (HW + 0.02)], [X(2.98), 2.84, s * (HW + 0.05)], 0.05, 8);
            m.rod("arch", [X(2.98), 2.84, s * (HW + 0.05)], [X(3.12), 2.835, s * (HW + 0.03)], 0.085, 8);
          }
        });
        m.scope("cab gutter", () => {
          // no dark gutter over the cab: a plate in the body's paint
          for (const s of [-1, 1]) block(m, "body", ...span(JOIN - 0.03, 3.43), GUTTER0 - 0.012, GUTTER1 + 0.004, ...side(s, HW - 0.06, HW + 0.004));
        });
        m.scope("roof vents", () => {
          for (const z of [-0.33, 0, 0.33]) for (const d of [2.82, 2.94, 3.06]) block(m, "seal", ...span(d, d + 0.05), 3.38, 3.406, z - 0.14, z + 0.14);
        });
      },
    },
    bands: [[0.15, SKIRT, "skirt"], [SKIRT, RIM, "band"], [RIM, GUTTER1, "body"]],
    roof: "roof",
  };
}

const FACES = { front: face(true), rear: face(false) };

/** Cab, long, short, long, short, long, cab. */
const SECTIONS = [3.45, 7.4, 2.5, 7.4, 2.5, 7.4, 3.45];
const COLORS = {
  skirt: "#173f38", band: "#eef0ef", body: "#a79f97", gutter: "#1d2422", roof: "#b3ada6", arch: "#d3d0cb",
  panel: "#12594f", desk: "#3c7d6b", seal: "#14211f", lampGlass: "#4a4f50", route: "#ee6a34", roofBox: "#7f7b76", grille: "#3b3f3e", bellows: "#1b2826",
};

export function eurotramSpec(): WorldTramSpec {
  const l = lay(SECTIONS, 0.4);
  const long = [1, 3, 5];
  const pane = (i: number, u0: number, u1: number): TramWindow => ({ u: [l.at(i, u0), l.at(i, u1)], y: [1.12, 2.74], frame: "seal", fw: 0.03, round: 0.14 });
  const windows = [...long.flatMap((i) => [pane(i, 2.08, 3.6), pane(i, 3.8, 5.32)]), ...[2, 4].map((i) => pane(i, 0.42, 2.08))];
  return lowFloor({
    sections: SECTIONS, width: 2 * HW, height: 3.4, front: "bulb",
    doors: long.flatMap((i): P2[] => [[l.at(i, 0.2), l.at(i, 1.9)], [l.at(i, 5.5), l.at(i, 7.2)]]),
    // a bogie under each cab and each short section, behind the skirt
    trucks: bogies(1.6, 2.15, l.mid(2), l.mid(4), l.at(6, 1.3)),
    collector: arm(l.at(1, 5.6)),
    colors: COLORS,
    paint: [[SKIRT, "skirt"], [RIM, "band"], [GUTTER0, "body"], [GUTTER1, "gutter"]],
    roofBoxes: [
      ...long.flatMap((i): Array<readonly [number, number, number, number, string]> => [[l.at(i, 1.6), l.at(i, 3.9), 0.42, 0.03, "grille"]]),
      ...[2, 4].map((i): readonly [number, number, number, number, string, number] => [l.at(i, 0.3), l.at(i, 2.2), 0.62, 0.13, "roof", 0.4]),
    ],
    over: {
      floor: 0.15, eave: GUTTER1, section: SECTION, faces: FACES, noCoupler: true, skirted: true,
      windows: [1.12, 2.74], sideWindows: () => windows,
      doorSill: 0.34, doorTop: 2.9, doorPaint: "bands", doorLeaves: 1, doorLights: { y: [[0.92, 2.74]], inset: 0.1, round: 0.14 },
      // the distant model
      frontShape: {
        plan: [[0, 0.24], [0.2, 0.6], [0.55, 0.87], [1.15, 1]],
        upper: [[0.2, 0.2], [0.7, 0.55], [1.4, 0.85], [2.2, 1]],
        top: [[0, 0], [0.32, 0.03], [0.96, 0.45], [1.52, 0.7], [2.12, 0.88], [2.7, 1]],
      },
      screen: [FOOT, 3.3], sign: 0,
    },
  });
}
