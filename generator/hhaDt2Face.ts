// The cab front of the Hamburg DT2-E on the series kit's cab face (seriesCab.ts): the one-piece red
// glass-fibre front of the 1984 - 1992 rebuild. Measured on assets/hha-dt2/photo-dt2e-hamburg-farmsen.jpg
// (nearly head-on, 206 px/m on the face) and checked on photo-hamburg-dt2-04.jpg (169 px/m); unit 770's sign
// from photo-hha-dt2-770-iii.jpg. Lateral positions are seen from ahead, the viewer's right positive; d metres
// behind the face's tip. The emblem, the lettering, the sign, the wiper and the coupler are the DT3's.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { CabNose } from "./cabNose.ts";
import type { Pt } from "./sliceLoft.ts";
import type { FaceRect, SeriesCabFace } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import { BELLY, bumper, couplerHead, CROWN, emblem, FOOT, grown, hvv, placed, REACH, ring, rounded, sign, sorted, wiper, type At } from "./hhaDt3Face.ts";

/** Where the red front ends and the stainless side begins. */
export const DT2_JOIN = 0.43;
/** The one wide windscreen, inside its rubber. */
export const DT2_SCREEN: FaceRect = { lat: [-0.835, 0.835], y: [1.955, 2.785], r: 0.075 };
/** The lit sign over it: the line's box and the destination in one long frame with round ends. */
export const DT2_SIGN: FaceRect = { lat: [-0.6, 0.6], y: [2.885, 3.045], r: 0.079 };
/** The lamp units: one oblong black housing a side, the clear lamp inside, the red tail lamp outside. */
export const DT2_LAMPS = { lat: [0.58, 0.945] as const, y: [1.205, 1.42] as const };
/** The ribbed black bumper under the red: half width and heights; the red cheeks reach down beside it. */
export const DT2_BUMPER = { hw: 0.86, y: [0.82, 1.03] as const };

const PROFILE: Pt[] = [[FOOT, 0.07], [BELLY, 0.035], [1.04, 0.01], [1.12, 0], [2.4, 0.012], [2.95, 0.03], [3.1, 0.042], [3.2, 0.062], [3.27, 0.1], [3.32, 0.17], [CROWN, DT2_JOIN]];

function lamps(n: CabNose): void {
  const [a, e] = DT2_LAMPS.lat, [y0, y1] = DT2_LAMPS.y, mid = (a + e) / 2;
  for (const s of [-1, 1]) {
    const plate = (mat: string, l0: number, l1: number, v0: number, v1: number, r: number, proud: number): void =>
      n.plate(mat, (s * (l0 + l1)) / 2, (v0 + v1) / 2, rounded((l0 - l1) / 2, (l1 - l0) / 2, (v0 - v1) / 2, (v1 - v0) / 2, r), proud, 0.03, { lat: s * mid, y: (y0 + y1) / 2 });
    plate("rubber", a, e, y0, y1, 0.04, 0.012);
    plate("lampHead", a + 0.035, e - 0.13, y0 + 0.035, y1 - 0.035, 0.03, 0.018);
    plate("lampRed", e - 0.12, e - 0.03, y0 + 0.035, y1 - 0.035, 0.025, 0.018);
  }
}

/** The two brown boxes under the front, a side of the coupler each, close behind the bumper. */
function boxes(m: MeshBuilder, P: At): void {
  for (const s of [-1, 1]) {
    const a = P(0.14, 0.3, s * 0.42), b = P(0.86, FOOT + 0.01, s * 1.0);
    block(m, "boxBrown", Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1], Math.min(a[2], b[2]), Math.max(a[2], b[2]));
    const p = P(0.45, 0.6, s * 0.98), q = P(0.51, 0.66, s * 1.008);
    block(m, "warnYellow", Math.min(p[0], q[0]), Math.max(p[0], q[0]), p[1], q[1], Math.min(p[2], q[2]), Math.max(p[2], q[2]));
  }
  const w0 = P(0.8, 0.5, -0.41), w1 = P(0.86, FOOT + 0.01, 0.41);
  block(m, "under", Math.min(w0[0], w1[0]), Math.max(w0[0], w1[0]), w0[1], w1[1], Math.min(w0[2], w1[2]), Math.max(w0[2], w1[2]));
}

export function dt2eFace(): SeriesCabFace {
  return {
    dJoin: DT2_JOIN, dSide: DT2_JOIN - 0.01, reach: REACH, first: 2.55, roofFrom: CROWN + 1, bulge: 0.035, tolerance: 0.006, cols: [2, 5, 1, 1],
    profile: PROFILE,
    // the upright corners roll round to the side in a wide curve, the screen flat between them
    corner: [[FOOT, 0.34], [1.2, 0.34], [2.9, 0.34], [3.15, 0.34], [CROWN, 0.2]],
    cornerDepth: [[FOOT, 0.32], [1.05, 0.38], [2.95, 0.38], [3.2, 0.3], [CROWN, 0]],
    rows: sorted([...PROFILE.map((p) => p[0]), 1.6, 1.92, 2.4, 2.82]),
    bands: () => [[0, 9, "red"]],
    wrap: true,
    lod: { profile: [[FOOT, 0.03], [3.0, 0.03], [3.2, 0.08], [CROWN, DT2_JOIN]], corner: [[FOOT, 0.3], [CROWN, 0.2]], rows: [FOOT, 3.0, 3.2, CROWN] },
    lodGlass: { hw: 0.85, y: [1.93, 2.81] },
    masks: [grown(DT2_SCREEN, 0.03, "rubber"), grown(DT2_SIGN, 0.026, "rubber")],
    panes: [DT2_SCREEN, { ...DT2_SIGN, mat: "signLit" }],
    wipers: [],
    fittings: (m, n) => {
      const P = placed(n);
      m.scope("sign text", () => sign(n, DT2_SIGN, "U3", "signOrange", "white", "Barmbek", "ink", 0.085));
      m.scope("emblem", () => { ring(n, "white", 0, 1.615, 0.124, 0.132, 0.005); emblem(n, 0, 1.61, 0.132, "white", "red", 0.005); });
      m.scope("hvv", () => hvv(n, "white", "white", 0.55, 1.465, 0.005));
      m.scope("lamps", () => lamps(n));
      m.scope("bumper", () => bumper(m, P, "bumperRib", "bumperGroove", DT2_BUMPER.hw, DT2_BUMPER.y[0], DT2_BUMPER.y[1], 0.055));
      // the arm's foot stands on the red under the glass, the blade leans to the viewer's right
      m.scope("wiper", () => wiper(m, P, 0.0, 1.85, 0.62, 2.46, 0.02));
      couplerHead(m, P);
      m.scope("boxes", () => boxes(m, P));
    },
  };
}
