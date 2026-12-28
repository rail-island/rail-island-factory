// The cab front of the Hamburg DT1 (hhaDt1.ts) on the series kit's cab face (seriesCab.ts): a bowed front of
// three windows with rounded corners, cream round the windows and red below, leaning back above the waist,
// two round lamps a side in red bezels (the red tail lamp over the head lamp), a dark sign let into the red
// roof dome and a black ribbed bumper. Measured on assets/hha-dt1/photo-u-bahn-hh-dt1-pa140179.jpg (about
// 200 px/m on the face), checked on photo-hha-dt1-9030-iii.jpg; the rake and the bow from
// photo-u-bahn-hh-dt1-pa140164.jpg. Lateral positions are seen from ahead, the viewer's right positive;
// d metres behind the face's tip. The coupler and the text helpers are the DT3's.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { CabNose } from "./cabNose.ts";
import type { Pt } from "./sliceLoft.ts";
import type { FaceRect, SeriesCabFace } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import { bumper, couplerHead, grown, placed, sorted, text, wiper, type At } from "./hhaDt3Face.ts";
import { strokeWidth } from "./strokeFont.ts";

/** The body's half width, the black sole bar's foot and top (the side's belly), the cream's edges, the shoulder and the crown. */
export const DT1_HALF_W = 1.275;
export const DT1_FOOT = 0.83;
export const DT1_BELLY = 1.04;
export const DT1_WAIST = 1.825;
export const DT1_SHOULDER = 2.97;
export const DT1_CROWN = 3.37;
/** Where the front ends and the body begins; the coupler's head ahead of the tip (27.91 m over the bodies, 28.43 m over the couplers). */
export const DT1_JOIN = 0.5;
export const DT1_REACH = 0.26;

/** The three windows inside their rubber: the windscreen and one a side of it. */
export const DT1_SCREEN: FaceRect = { lat: [-0.49, 0.49], y: [1.94, 2.79], r: 0.09 };
export const DT1_SIDE_PANE: Pt = [0.63, 1.1];
/** The destination's box in the roof dome. */
export const DT1_SIGN: FaceRect = { lat: [-0.45, 0.45], y: [3.02, 3.175], r: 0.07 };
/** The lamps, the red one over the clear one: their centres and lens radii. */
export const DT1_LAMPS = { lat: 0.88, head: { y: 1.185, r: 0.095 }, tail: { y: 1.425, r: 0.075 } };
/** The ribbed part of the bumper: half width and heights. */
export const DT1_BUMPER = { hw: 0.84, y: [0.845, 1.02] as const };

const PROFILE: Pt[] = [[DT1_FOOT, 0], [DT1_BELLY, 0], [DT1_WAIST, 0.03], [2.85, 0.135], [2.985, 0.155], [3.12, 0.185], [3.2, 0.215], [3.27, 0.26], [3.32, 0.32], [3.35, 0.39], [DT1_CROWN, DT1_JOIN]];

function lamps(n: CabNose): void {
  for (const s of [-1, 1]) for (const [k, l] of [["head", DT1_LAMPS.head], ["tail", DT1_LAMPS.tail]] as const) lamp(n, s * DT1_LAMPS.lat, l.y, l.r, k);
}
/** One round lamp: its red bezel standing off the front, a bright ring and the lens. */
function lamp(n: CabNose, lat: number, y: number, r: number, k: "head" | "tail"): void {
  const disc = (mat: string, q: number, proud: number, depth: number): void => n.plate(mat, lat, y, ngon(18, q, 0, 0, 0) as Pt[], proud, depth, { lat, y });
  disc("redDeep", r + 0.032, 0.035, 0.07);
  disc("sash", r + 0.01, 0.041, 0.03);
  disc(k === "head" ? "lampHead" : "lampRed", r, 0.047, 0.03);
}

/** The brake hoses' cocks and the dark frame behind the coupler. */
function underFront(mb: MeshBuilder, P: At): void {
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, l0: number, l1: number): void => {
    const a = P(d0, y0, l0), b = P(d1, y1, l1);
    block(mb, mat, Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[2], b[2]), Math.max(a[2], b[2]));
  };
  for (const s of [-1, 1]) {
    box("under", 0.2, 0.3, 0.56, DT1_FOOT + 0.01, s * 0.6, s * 0.72);
    mb.rod("bogieLight", P(0.17, 0.5, s * 0.66), P(0.17, 0.76, s * 0.66), 0.045, 8);
    mb.rod("bogieLight", P(0.17, 0.44, s * 0.66), P(0.17, 0.5, s * 0.66), 0.022, 6);
  }
  box("under", 0.95, 1.0, 0.5, DT1_FOOT + 0.01, -0.95, 0.95);
}

export function dt1Face(): SeriesCabFace {
  const side = (s: 1 | -1): FaceRect => ({ lat: s > 0 ? [DT1_SIDE_PANE[0], DT1_SIDE_PANE[1]] : [-DT1_SIDE_PANE[1], -DT1_SIDE_PANE[0]], y: DT1_SCREEN.y, r: 0.1 });
  const panes = [DT1_SCREEN, side(1), side(-1)];
  return {
    dJoin: DT1_JOIN, dSide: DT1_JOIN - 0.01, reach: DT1_REACH, first: 1.9, roofFrom: DT1_CROWN + 1, tolerance: 0.006, cols: [4, 4, 1, 1],
    // the whole front is bowed: its edges a hand behind its middle
    bulge: [[DT1_FOOT, 0.1], [2.985, 0.1], [3.2, 0.07], [DT1_CROWN, 0]],
    profile: PROFILE,
    corner: [[DT1_FOOT, 0.15], [2.985, 0.15], [3.2, 0.17], [DT1_CROWN, 0.15]],
    cornerDepth: [[DT1_FOOT, 0.15], [2.985, 0.15], [3.2, 0.12], [DT1_CROWN, 0]],
    rows: sorted([...PROFILE.map((p) => p[0]), 1.4, 2.35]),
    bands: () => [[0, DT1_BELLY, "sole"], [DT1_BELLY, DT1_WAIST, "red"], [DT1_WAIST, 2.985, "cream"], [2.985, 9, "red"]],
    wrap: true,
    lod: { profile: [[DT1_FOOT, 0.03], [DT1_WAIST, 0.05], [2.985, 0.19], [3.2, 0.25], [DT1_CROWN, DT1_JOIN]], corner: [[DT1_FOOT, 0.15], [DT1_CROWN, 0.15]], rows: [DT1_FOOT, DT1_BELLY, DT1_WAIST, 2.985, 3.2, DT1_CROWN] },
    lodGlass: { hw: 1.1, y: [1.94, 2.79] },
    lodPaint: [{ lat: [-0.6, -0.52], y: [1.94, 2.79], mat: "cream" }, { lat: [0.52, 0.6], y: [1.94, 2.79], mat: "cream" }],
    masks: [...panes.map((r) => grown(r, 0.025, "rubber")), grown(DT1_SIGN, 0.022, "rubber")],
    panes: [...panes, { ...DT1_SIGN, mat: "signDark" }],
    wipers: [],
    fittings: (mb, n) => {
      const P = placed(n), dest = "BARMBEK", w = 0.062;
      mb.scope("sign text", () => text(n, "signText", dest, -strokeWidth(dest, w, w * 0.28) / 2, 3.055, 0.085, w, 0.014, 0.006));
      mb.scope("lamps", () => lamps(n));
      mb.scope("bumper", () => bumper(mb, P, "bumperRib", "bumperGroove", DT1_BUMPER.hw, DT1_BUMPER.y[0], DT1_BUMPER.y[1], 0.05));
      // hung over the windscreen, the blade leaning to the viewer's right
      mb.scope("wiper", () => wiper(mb, P, 0.0, 2.84, 0.3, 2.38, 0.09));
      couplerHead(mb, P, false);
      mb.scope("under front", () => underFront(mb, P));
    },
  };
}
