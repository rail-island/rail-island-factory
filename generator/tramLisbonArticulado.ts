// Carris 501 to 510, Lisbon's low-floor articulated trams of 1995 on route 15E
// (docs/models/recognisable-trams.md): three sections, the outer two on motor bogies, doors on the
// right only. Both ends wear one face: a tall, nearly flat screen leaning back in a yellow frame,
// framed lamp units in the black panel at its foot, a jutting grey bumper, a cab side window whose
// foot falls toward the front, and a pale roof rolled down over the yellow brow. Lengths come from
// a true side view (assets/lisbon-articulado, 0323) through a projective fit to the published
// 24.02 m; heights from it and from the head-on 502. d is metres back from the tip, u from the nose.

import type { BusFace } from "./busFace.ts";
import type { CabNose, NoseLayer } from "./cabNose.ts";
import { letter } from "./facePatch.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { edgeAt } from "./seriesCab.ts";
import { flankLetters } from "./tramEurotram.ts";
import { wiperBar } from "./tramSkoda15t.ts";
import { block } from "./vehicleParts.ts";
import type { TramCtx, TramWindow, WorldTramSpec } from "./worldTramKit.ts";
import { arm, lay, lowFloor } from "./worldTramShapes.ts";

type P2 = [number, number];

const HW = 1.2;
const JOIN = 1.47;
/** The underside, the grey skirt's head, the white cornice's foot and head (the roof's foot), the crown. */
const [FLOOR, SKIRT, WHITE, EAVE, H] = [0.17, 0.64, 2.43, 2.88, 3.2];
const SECTION: P2[] = [[HW, FLOOR], [HW, EAVE], [1.165, 3.0], [1.06, 3.11], [0.86, 3.18], [0.5, H]];
/** The screen's black panel: its foot, the glass's foot, its head. */
const [PANEL, GLASS, HEAD] = [0.83, 1.07, 2.62];
const NUMBER = "502";

/** The cab side window: its front edge by height, its foot falling from the rear edge to the front, its head. */
const QUARTER: P2[] = [[0.78, 0.22], [1.2, 0.31], [2.36, 0.57]];
const [QUARTER1, QUARTER_HEAD] = [1.25, 2.36];
const quarterFoot = (d: number): number => Math.min(1.05, 0.8 + (d - 0.22) * 0.27);
const screenHalf = (y: number): number => 0.92 - 0.035 * (y - PANEL);
/** The roof's front edge: over the brow at the middle, up to the eave along the side. */
const brow = (d: number): number => Math.min(EAVE, 2.79 + 0.12 * Math.max(0, d - 0.6));

const lampUnit = (s: number): NoseLayer => ({
  mat: "lampBox", name: "lamp units", where: { face: true, y: [0.88, 1.04] },
  inside: (q) => s * q.lat >= 0.47 && s * q.lat <= 0.87 && q.y >= 0.88 && q.y <= 1.04,
});
const LAYERS: NoseLayer[] = [
  { mat: "roof", name: "roof edge", where: { y: [2.7, EAVE] }, inside: (q) => q.y >= brow(q.d) && q.y <= EAVE },
  { mat: "mask", name: "screen panel", where: { face: true, y: [PANEL, HEAD] }, inside: (q) => Math.abs(q.lat) <= screenHalf(q.y) && q.y >= PANEL && q.y <= HEAD },
  { mat: "glass", name: "windscreen", where: { face: true, y: [GLASS, HEAD - 0.03] }, inside: (q) => Math.abs(q.lat) <= screenHalf(q.y) - 0.03 && q.y >= GLASS && q.y <= HEAD - 0.03 },
  lampUnit(-1), lampUnit(1),
  { mat: "glass", name: "cab side window", where: { y: [0.78, QUARTER_HEAD] }, inside: (q) => q.y >= quarterFoot(q.d) && q.y <= QUARTER_HEAD && q.d >= edgeAt(QUARTER, q.y) && q.d <= QUARTER1 && Math.abs(q.lat) > 0.95 },
];

/** A ring on the face as triangles: centre, radius, stroke. */
const ring = (lat: number, y: number, r: number, w: number, n = 14): P2[] => Array.from({ length: n }, (_, i): P2[] => {
  const at = (k: number, rr: number): P2 => [lat + rr * Math.cos((2 * Math.PI * k) / n), y + rr * Math.sin((2 * Math.PI * k) / n)];
  const [a, b, c, d] = [at(i, r - w), at(i, r), at(i + 1, r), at(i + 1, r - w)];
  return [a, b, c, a, c, d];
}).flat();

/** A flat polygon on the body's side: [u, y] corners, standing `proud` off it. */
function plate(m: MeshBuilder, X: (u: number) => number, mat: string, s: number, pts: readonly P2[], proud = 0.005): void {
  m.slab(mat, pts.map(([u, y]): Vec3 => [X(u), y, s * (HW + proud)]), [0, 0, -s * (proud + 0.02)]);
}
const box = (a: number, b: number, y0: number, y1: number): P2[] => [[a, y0], [b, y0], [b, y1], [a, y1]];

/** The one mirror, on the doors' side: a bracket on the cab's corner, a bent arm, the hanging head. */
function mirror(m: MeshBuilder, n: CabNose): void {
  const X = (d: number): number => n.s.e * (n.s.xTip - d);
  m.scope("mirrors", () => {
    const pts: Vec3[] = [[X(0.7), 2.56, 1.1], [X(0.56), 2.56, 1.24], [X(0.5), 2.5, 1.33], [X(0.5), 2.36, 1.33]];
    block(m, "body", X(0.76), X(0.64), 2.49, 2.63, 1.08, 1.15);
    for (let i = 1; i < pts.length; i++) m.rod("body", pts[i - 1]!, pts[i]!, 0.018, 6);
    block(m, "mask", X(0.55), X(0.45), 1.98, 2.38, 1.24, 1.42);
    block(m, "steel", X(0.556), X(0.55), 2.01, 2.35, 1.26, 1.4);
  });
}

function endOf(front: boolean): BusFace {
  return {
    face: {
      dJoin: JOIN,
      dSide: 1.42,
      profile: [[FLOOR, 0.07], [0.25, 0.01], [0.32, 0], [0.61, 0], [SKIRT, 0.055], [PANEL, 0.1], [GLASS, 0.14], [1.7, 0.27], [2.2, 0.385], [HEAD, 0.5], [2.79, 0.58], [EAVE, 0.64], [3.0, 0.78], [3.11, 1.0], [3.18, 1.24], [H, JOIN]],
      // a nearly flat face, its corner turning into sides that open slowly out to the body
      corner: [[FLOOR, 0.21], [EAVE, 0.2], [3.11, 0.2], [H, 0.1]],
      cornerDepth: [[FLOOR, 1.05], [1.07, 1.02], [2.2, 0.88], [HEAD, 0.76], [EAVE, 0.62], [3.0, 0.48], [3.11, 0.3], [3.18, 0.12], [H, 0.01]],
      bulge: 0.06,
      rows: [0.25, 0.32, 0.61, SKIRT, PANEL, GLASS, 1.7, 2.2, HEAD, 2.79, 3.0, 3.11, 3.18],
      cols: [4, 6, 1, 1],
      tolerance: 0.012,
      roofFrom: EAVE,
      panes: [],
      layers: LAYERS,
      lamps: [-1, 1].flatMap((s): Array<[number, number, number, string]> => [[s * 0.58, 0.96, 0.066, "lampHead"], [s * 0.77, 0.96, 0.062, "lampRed"]]),
      fittings: (m, n) => {
        m.scope("route", () => {
          letter(m, n, "displayLed", "15", front ? -0.36 : -0.05, 2.36, 0.145, 0.005, true);
          if (front) letter(m, n, "displayLed", "ALGES", 0.16, 2.365, 0.125, 0.005, true);
        });
        m.scope("emblem", () => {
          n.decal("emblemWhite", ring(-0.72, 0.735, 0.075, 0.024), 0.004);
          n.decal("emblemBlue", ring(-0.63, 0.735, 0.075, 0.024), 0.007);
          for (const lat of [-0.46, -0.33]) n.decal("lettering", ring(lat, 0.735, 0.055, 0.014, 12), 0.004);
        });
        m.scope("number", () => letter(m, n, "lettering", NUMBER, 0.72, 0.7, 0.085, 0.005));
        // and again on the cab's sides, under the window
        m.scope("side number", () => flankLetters(m, n, "lettering", NUMBER, 1.36, 0.72, 0.075, HW));
        m.scope("bumper seams", () => {
          for (const lat of [-0.62, 0.62]) n.plate("seam", lat, 0.44, [[-0.006, -0.17], [0.006, -0.17], [0.006, 0.17], [-0.006, 0.17]], 0.003, 0.012);
        });
        m.scope("aerials", () => {
          const X = (d: number): number => n.s.e * (n.s.xTip - d);
          for (const s of [-1, 1]) m.rod("rubber", [X(0.86), 3.0, s * 0.02], [X(0.8), 3.14, s * 0.1], 0.009, 5);
        });
        if (!front) return;
        m.scope("wiper", () => {
          wiperBar(m, n, [-0.33, 1.0], [-0.84, 1.62], 0.018);
          wiperBar(m, n, [0.33, 1.0], [0.84, 1.62], 0.018);
          wiperBar(m, n, [-0.8, 1.24], [-0.85, 1.98], 0.011);
          wiperBar(m, n, [0.8, 1.24], [0.85, 1.98], 0.011);
        });
        mirror(m, n);
      },
    },
    bands: [[FLOOR, SKIRT, "skirt"], [SKIRT, EAVE, "body"]],
    roof: "roof",
  };
}

const SECTIONS = [9.65, 3.62, 9.65];
const GAP = 0.55;
const L = 24.02;
/** The two doors of the front section; the rear one mirrors them. */
const DOORS: P2[] = [[4.4, 5.86], [7.6, 9.1]];
const [W0, W1] = [1.14, 2.39];

const COLORS = {
  skirt: "#8c96a3", body: "#f7b60d", white: "#eef0f1", roof: "#cfd4d8", mask: "#15171a", frame: "#1b1d20", bellows: "#5b5a57", lampBox: "#b9bcbd",
  emblemWhite: "#f4f4f2", emblemBlue: "#28357e", lettering: "#33322c", displayLed: "#b6c84a", seam: "#5f6872", container: "#a9afb3", resistor: "#3c4043", marker: "#7d3a16",
};

/** Skirt hatches, the cab's edge, the marker lamps, vents and, on the middle section, the side display. */
function detail({ m, X }: TramCtx, i: number): void {
  const l = lay(SECTIONS, GAP);
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    const hatch = (a: number, b: number): void => {
      plate(m, X, "seam", s, box(a, b, 0.555, 0.567), 0.003);
      for (const u of [a, b]) plate(m, X, "seam", s, box(u - 0.006, u + 0.006, 0.24, 0.555), 0.003);
    };
    // the dark bar in the wide panes
    const bar = (u: number): void => plate(m, X, "frame", s, box(u - 0.025, u + 0.025, W0 + 0.01, W1 - 0.01), 0.004);
    if (i === 1) {
      bar(L / 2);
      for (const u of [11.16, 12.86]) hatch(u - 0.42, u + 0.42);
      if (s > 0) plate(m, X, "mask", s, box(l.at(1, 0.3), l.at(1, 1.75), 2.5, 2.76), 0.006);
      return;
    }
    const at = (u: number): number => (i === 0 ? u : L - u);
    const span = (a: number, b: number): P2 => [Math.min(at(a), at(b)), Math.max(at(a), at(b))];
    bar(at(2.9));
    hatch(...span(1.75, 3.85));
    // the yellow of the cab runs back over the cornice to the first window
    plate(m, X, "body", s, box(...span(JOIN - 0.012, JOIN + 0.1), WHITE - 0.01, EAVE - 0.005), 0.003);
    plate(m, X, "marker", s, box(...span(1.5, 1.56), 2.05, 2.2), 0.012);
    for (const u of [4.0, 7.2]) for (const k of [0, 1, 2]) plate(m, X, "seam", s, box(...span(u, u + 0.09), 2.6 + 0.05 * k, 2.625 + 0.05 * k), 0.004);
  });
}

export function lisbonArticuladoSpec(): WorldTramSpec {
  const pane = (a: number, b: number): TramWindow => ({ u: [a, b], y: [W0, W1], frame: "frame", fw: 0.03 });
  const mirrored = (w: TramWindow): TramWindow => ({ ...w, u: [L - w.u[1], L - w.u[0]] });
  const windows = (sd: 1 | -1): TramWindow[] => {
    const end = sd > 0 ? [pane(1.69, 4.14), pane(6.04, 7.4)] : [pane(1.69, 4.14), pane(4.32, 5.86), pane(6.04, 7.4), pane(7.6, 9.14)];
    return [...end, pane(10.42, 13.6), ...end.map(mirrored)];
  };
  return lowFloor({
    sections: SECTIONS, gap: GAP, width: 2 * HW, height: H, front: "flat", doubleEnded: false, gauge: 900, wheelRadius: 0.295,
    doors: [...DOORS, ...DOORS.map(([a, b]): P2 => [L - b, L - a])],
    trucks: [{ at: 3.04, kind: "bogie", wb: 1.8 }, { at: L / 2, kind: "bogie", wb: 1.7 }, { at: L - 3.04, kind: "bogie", wb: 1.8 }],
    collector: arm(12.3),
    colors: COLORS,
    paint: [[SKIRT, "skirt"], [WHITE, "body"], [EAVE, "white"]],
    // the resistors and inverters in low grey boxes, darker ones ahead
    roofBoxes: [[2.0, 4.85, 0.7, 0.13, "container"], [5.35, 7.6, 0.62, 0.17, "resistor"], [7.65, 9.1, 0.66, 0.19, "container"], [15.2, 17.55, 0.62, 0.13, "resistor"], [17.9, 19.45, 0.6, 0.1, "container"], [19.65, 22.0, 0.7, 0.19, "container"]],
    over: {
      floor: FLOOR, eave: EAVE, section: SECTION, faces: { front: endOf(true), rear: endOf(false) }, noCoupler: true, skirted: true,
      windows: [W0, W1], sideWindows: windows,
      doorSill: 0.3, doorTop: 2.42, doorPaint: "body", doorLeaves: 2, doorLights: { y: [[1.12, 2.27]], inset: 0.16 },
      joints: { inset: 0.04, folds: 6, depth: 0.035, foot: 0.2 },
      detail,
      // the distant model
      frontShape: { plan: [[0, 0.88], [0.4, 0.95], [1.1, 1]], top: [[0, -0.2], [0.14, 0], [0.5, 0.73], [0.78, 0.9], [1.45, 1]] },
      cabPaint: [[SKIRT, "skirt"], [EAVE, "body"]],
      screen: [GLASS, HEAD], sign: 0,
      lodFace: [[SKIRT, "skirt"], [GLASS, "body"], [HEAD, "glass"], [EAVE, "body"]],
    },
  });
}
