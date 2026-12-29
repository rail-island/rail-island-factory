// The cab front of the AKN VTA on the series kit's cab face (seriesCab.ts): upright and nearly flat, a wide
// windscreen under a round-ended destination sign, a top lamp between two small red ones, square lamp units
// standing off the white panel and the coupler in a wide recess over a plough. Measured on
// assets/akn-vta/photo-29-03-17-elmshorn-vt2-62-33723499821.jpg (nearly head-on, 137 px/m on the face) and
// checked on photo-20230708-akn-66.jpg (288 px/m). Lateral positions are seen from ahead, the viewer's right
// positive; d metres behind the face's tip.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { NOSE_HOLE, type CabNose, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import type { Pt } from "./sliceLoft.ts";
import type { FaceRect, SeriesCabFace } from "./seriesCab.ts";
import { fan, grown, placed, rect, rounded, sorted, text, wiper, type At } from "./hhaDt3Face.ts";
import { strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** Half width of the body (3.03 m over the outside sliding doors), its underside, belly, shoulder and crown. */
export const VTA_BODY = { W: 1.43, B: 0.74, A: 0.76, Y: 0.8, S: 3.02, C: 3.55 };
/** The body's section over the shoulder, [half width, y]. */
export const VTA_ROOF: Pt[] = [[1.425, 3.18], [1.385, 3.3], [1.28, 3.37], [0.91, 3.46], [0.5, 3.525]];
/** Where the white below the windows ends and the red begins. */
export const VTA_WAIST = 1.91;
/** Where the face meets the body, and the coupler's head ahead of the tip. */
export const VTA_JOIN = 0.42;
export const VTA_REACH = 0.3;
export const VTA_SCREEN: FaceRect = { lat: [-1.27, 1.27], y: [2.02, 2.89], r: 0.1 };
export const VTA_SIGN: FaceRect = { lat: [-0.69, 0.69], y: [3.015, 3.19], r: 0.086 };
/** The lamp units: a square housing a side, the red lamp inside, the clear one outside. */
export const VTA_LAMPS = { lat: [0.81, 1.34] as const, y: [1.28, 1.635] as const, head: 1.18, tail: 0.92, at: 1.46 };
/** The coupler's recess: half width and head. */
export const VTA_RECESS = { hw: 0.785, top: 1.17 };
/** The cab's side window, d behind the tip, sill and head. */
export const VTA_CAB_WINDOW = { d: [0.57, 1.0] as const, y: [2.02, 2.92] as const };

const { B, A, S, C } = VTA_BODY;
const PROFILE: Pt[] = [[B, 0.03], [A, 0.025], [1.2, 0], [VTA_WAIST, 0], [2.9, 0.045], [3.2, 0.06], [3.37, 0.075], [3.46, 0.1], [3.525, 0.16], [C, VTA_JOIN]];

/** The livery's lines run from the lamp units round the corners: the lat they start at, their feet over the rail and height. */
export const VTA_LINES = { from: 1.33, h: 0.03, blue: [1.6, 1.545, 1.49], red: [1.395, 1.34, 1.285] } as const;
const lines = (mat: string, ys: readonly number[]): NoseLayer[] => ys.map((y, i): NoseLayer => ({
  mat, name: `${mat} ${i + 1}`, where: { y: [y, y + VTA_LINES.h] }, inside: (q: NoseQuery): boolean => Math.abs(q.lat) > VTA_LINES.from && q.y > y && q.y < y + VTA_LINES.h,
}));

/** The railway's block letters, drawn as solid shapes in a unit square. */
const LETTERS: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  [[[0, 0], [0.26, 0], [0.54, 1], [0.34, 1]], [[0.72, 0], [1, 0], [0.66, 1], [0.44, 1]], [[0.24, 0.17], [0.76, 0.17], [0.7, 0.37], [0.3, 0.37]]],
  [[[0, 0], [0.27, 0], [0.27, 1], [0, 1]], [[0.24, 0.36], [0.5, 0.4], [0.97, 1], [0.64, 1]], [[0.36, 0.56], [0.56, 0.7], [1, 0], [0.67, 0]]],
  [[[0, 0], [0.25, 0], [0.25, 1], [0, 1]], [[0.75, 0], [1, 0], [1, 1], [0.75, 1]], [[0, 1], [0.3, 1], [1, 0], [0.7, 0]]],
];
function emblem(n: CabNose): void {
  const w = 0.31, gap = 0.02, y = 1.365, h = 0.275;
  LETTERS.forEach((shapes, i) => {
    const x = -(3 * w + 2 * gap) / 2 + i * (w + gap);
    for (const p of shapes) n.decal("navy", fan(p.map(([u, v]): Pt => [x + u * w, y + v * h])), 0.006);
  });
  // the red line under them
  n.decal("stripeRed", [-3, -2, -1, 0, 1, 2].flatMap((k) => fan(rect(k * 0.162, (k + 1) * 0.162, 1.287, 1.327))), 0.005);
}

const box = (m: MeshBuilder, P: At, mat: string, d0: number, d1: number, y0: number, y1: number, l0: number, l1: number): void => {
  const a = P(d0, y0, l0), b = P(d1, y1, l1);
  block(m, mat, Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[2], b[2]), Math.max(a[2], b[2]));
};

function recess(m: MeshBuilder, P: At): void {
  const { hw, top } = VTA_RECESS;
  // shallow: the body's own front wall stands at the join
  m.scope("recess", () => {
    box(m, P, "recess", 0.36, 0.4, B + 0.024, top + 0.05, -hw - 0.05, hw + 0.05);
    box(m, P, "recess", 0.06, 0.36, top + 0.006, top + 0.05, -hw - 0.05, hw + 0.05);
    // over the face's own underside, which runs on across the recess
    box(m, P, "recess", 0.015, 0.4, B - 0.012, B + 0.02, -hw + 0.004, hw - 0.004);
    for (const s of [1, -1]) box(m, P, "recess", 0.07, 0.36, B + 0.024, top + 0.006, Math.min(s * (hw + 0.006), s * (hw + 0.05)), Math.max(s * (hw + 0.006), s * (hw + 0.05)));
  });
}

/** The Scharfenberg coupler: the head with its cone and cup, the electric couplers' boxes beside it, hoses and the release handle. */
function coupler(m: MeshBuilder, P: At): void {
  const f = -VTA_REACH, y = 0.93;
  m.scope("coupler", () => {
    box(m, P, "coupler", f + 0.03, f + 0.2, y - 0.17, y + 0.17, -0.2, 0.2);
    box(m, P, "coupler", f + 0.2, 0.36, y - 0.09, y + 0.09, -0.1, 0.1);
    m.rod("couplerLight", P(f + 0.04, y, -0.09), P(f, y, -0.09), 0.085, 12);
    m.rod("recess", P(f + 0.04, y, 0.1), P(f + 0.018, y, 0.1), 0.085, 12);
    box(m, P, "couplerLight", f + 0.08, f + 0.3, y + 0.17, y + 0.205, -0.37, 0.37);
    for (const s of [-1, 1]) box(m, P, "coupler", f + 0.08, f + 0.3, y - 0.13, y + 0.17, Math.min(s * 0.24, s * 0.36), Math.max(s * 0.24, s * 0.36));
    m.rod("couplerLight", P(f + 0.1, y - 0.15, 0.03), P(f + 0.02, y - 0.36, -0.12), 0.018, 6);
    for (const [a, e] of [[0.32, 0.36], [-0.32, -0.36], [0.44, 0.42]] as const) {
      const p: Vec3[] = [P(0.3, 1.0, a), P(0.05, 0.72, e), P(0.1, 0.5, e * 0.9), P(0.4, 0.44, a * 0.8)];
      for (let i = 0; i + 1 < p.length; i++) m.rod("rubber", p[i]!, p[i + 1]!, 0.018, 5);
    }
  });
}

/** The plough: a dark blade in three fields, its wings higher than its middle and swept back. */
function plough(m: MeshBuilder, P: At): void {
  m.scope("plough", () => {
    const back = P(0, 0, 0)[0] - P(0.03, 0, 0)[0];
    const plate = (pts: ReadonlyArray<readonly [number, number, number]>): void => m.slab("plough", pts.map(([d, y, l]): Vec3 => P(d, y, l)), [-back, 0, 0]);
    plate([[0.2, 0.17, -0.36], [0.2, 0.17, 0.36], [0.3, 0.33, 0.36], [0.3, 0.33, -0.36]]);
    for (const s of [1, -1]) {
      const w: Array<readonly [number, number, number]> = [[0.2, 0.17, s * 0.36], [0.45, 0.17, s * 1.12], [0.55, 0.53, s * 1.14], [0.3, 0.33, s * 0.36]];
      plate(s > 0 ? w : w.reverse());
      // the arm that carries it from the underframe
      box(m, P, "under", 0.5, 0.6, 0.3, B + 0.04, Math.min(s * 0.68, s * 0.78), Math.max(s * 0.68, s * 0.78));
    }
  });
}

function lampUnits(n: CabNose): void {
  const [a, e] = VTA_LAMPS.lat, [y0, y1] = VTA_LAMPS.y, lat = (a + e) / 2, y = (y0 + y1) / 2;
  const disc = (r: number, k = 16): Pt[] => ngon(k, r, 0, 0, 0) as Pt[];
  for (const s of [-1, 1]) {
    const ref = { lat: s * lat, y };
    // the housing stands off the panel, a dark joint round it
    n.plate("seam", s * lat, y, rounded(-(e - a) / 2 - 0.008, (e - a) / 2 + 0.008, -(y1 - y0) / 2 - 0.008, (y1 - y0) / 2 + 0.008, 0.03), 0.012, 0.04, ref);
    n.plate("white", s * lat, y, rounded(-(e - a) / 2, (e - a) / 2, -(y1 - y0) / 2, (y1 - y0) / 2, 0.025), 0.045, 0.06, ref);
    n.plate("chrome", s * VTA_LAMPS.head, VTA_LAMPS.at, disc(0.125), 0.06, 0.04, ref);
    n.plate("lampHead", s * VTA_LAMPS.head, VTA_LAMPS.at, disc(0.098), 0.068, 0.02, ref);
    n.plate("rubber", s * VTA_LAMPS.tail, VTA_LAMPS.at, disc(0.108), 0.052, 0.03, ref);
    n.plate("lampRed", s * VTA_LAMPS.tail, VTA_LAMPS.at, disc(0.09), 0.06, 0.02, ref);
  }
}

/** The louvred covers beside the recess: a box with four ribs. */
function louvres(n: CabNose): void {
  const lat = 1.045, y = 0.925, hw = 0.25, h = 0.2;
  for (const s of [-1, 1]) {
    const ref = { lat: s * lat, y };
    n.plate("whiteShade", s * lat, y, rounded(-hw, hw, -h / 2, h / 2, 0.01), 0.02, 0.05, ref);
    for (let i = 0; i < 4; i++) n.plate("white", s * lat, y - h / 2 + (h * (i + 0.56)) / 4, rounded(-hw - 0.004, hw + 0.004, -h * 0.082, h * 0.082, 0.005), 0.06, 0.05, ref);
  }
}

export function vtaFace(): SeriesCabFace {
  return {
    dJoin: VTA_JOIN, dSide: VTA_JOIN - 0.02, reach: VTA_REACH, first: 2.25, roofFrom: C + 1, bulge: 0.03, tolerance: 0.008, cols: [3, 5, 1, 1],
    profile: PROFILE,
    // upright corners of a small radius, the roof's edge sharp over them
    corner: [[B, 0.13], [S, 0.13], [3.37, 0.12], [C, 0.04]],
    cornerDepth: [[B, 0.15], [S, 0.15], [3.37, 0.1], [C, 0.01]],
    rows: sorted([...PROFILE.map((p) => p[0]), VTA_RECESS.top, 1.6, 2.45, S]),
    bands: () => [[0, VTA_WAIST, "white"], [VTA_WAIST, 9, "red"]],
    wrap: true,
    lod: { profile: [[B, 0.02], [VTA_WAIST, 0], [3.37, 0.07], [C, VTA_JOIN]], corner: [[B, 0.12], [C, 0.1]], rows: [B, VTA_WAIST, 3.37, C] },
    lodGlass: { hw: 1.28, y: [2.02, 2.89] },
    masks: [grown(VTA_SCREEN, 0.045, "rubber"), grown(VTA_SIGN, 0.028, "rubber")],
    panes: [VTA_SCREEN, { ...VTA_SIGN, mat: "signDark" }],
    fields: [{ mat: NOSE_HOLE, pts: [[-VTA_RECESS.hw, VTA_RECESS.top], [VTA_RECESS.hw, VTA_RECESS.top], [VTA_RECESS.hw, B - 0.01], [-VTA_RECESS.hw, B - 0.01]] }],
    layers: [...lines("stripeBlue", VTA_LINES.blue), ...lines("stripeRed", VTA_LINES.red)],
    wipers: [],
    fittings: (m, n) => {
      const P = placed(n);
      m.scope("sun blind", () => n.decal("blind", [-4, -3, -2, -1, 0, 1, 2, 3].flatMap((k) => fan(rect(k * 0.29, (k + 1) * 0.29, 2.66, 2.86))), 0.004));
      m.scope("sign text", () => {
        const t = "A2 NORDERSTEDT MITTE", w = 0.044;
        text(n, "signText", t, -strokeWidth(t, w, w * 0.28) / 2, 3.055, 0.09, w, 0.011, 0.006);
      });
      m.scope("top lamp", () => {
        const disc = (r: number): Pt[] => ngon(16, r, 0, 0, 0) as Pt[];
        n.plate("chrome", 0, 3.405, disc(0.118), 0.06, 0.12);
        n.plate("lampHead", 0, 3.405, disc(0.092), 0.068, 0.02);
        for (const s of [-1, 1]) {
          n.plate("rubber", s * 0.275, 3.375, disc(0.062), 0.012, 0.03);
          n.plate("lampDark", s * 0.275, 3.375, disc(0.045), 0.02, 0.02);
        }
      });
      m.scope("emblem", () => emblem(n));
      m.scope("lamps", () => lampUnits(n));
      m.scope("louvres", () => louvres(n));
      m.scope("wiper", () => wiper(m, P, 0.02, 1.86, 0.62, 2.55, 0.035));
      recess(m, P);
      coupler(m, P);
      plough(m, P);
    },
  };
}
