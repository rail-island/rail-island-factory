// The SS8's roof (cnSs8.ts), placed through the cameras solved for cnSs8Body.ts: SS8 0077 from the side gives
// the places along the locomotive, SS8 0001 from above and SS8 0228 and 0156 from ahead those across it.
//
// - over each cab an air conditioner lying across the roof, 0.7 m long and 1.62 m wide, a barrel toward the
//   face, upright behind, louvred low in front, a mesh in its end; two horns and an aerial ahead of it;
// - a single-arm pantograph behind each, hinged 3.8 m from the middle, its knee toward its cab (5.85 m), the
//   rear one raised;
// - between them from the rear: the red-brown transformer, post insulators carrying the busbar, the two tall
//   insulators of the breaker, and right of the middle the louvred ventilator housing (1.53 - 3.33 m).

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { singleArm } from "./czElectricKit.ts";
import { CROWN, pipe } from "./cnSs8Body.ts";
import { block } from "./vehicleParts.ts";

/** The pantographs' bases' middle. */
export const PANTO_X = 4.3;
/** The ventilator housing: x and z at its foot, its top. */
export const HOUSING = { x: [1.53, 3.33], z: [0.04, 1.04], y: 4.46 } as const;
const DECK = CROWN - 0.03;

/** A post insulator: sheds on a core, a steel cap. */
function post(m: MeshBuilder, x: number, z: number, y1: number, r = 0.045, sheds = 3, mat = "insulator"): void {
  const y0 = DECK;
  m.prism(mat, ngon(5, r, 0, x, z), y0, y1, true);
  const step = (y1 - y0 - 0.06) / sheds;
  for (let i = 0; i < sheds; i++) {
    const y = y0 + 0.05 + step * i;
    m.loft(mat, ngon(7, r * 1.75, 0, x, z), y, ngon(7, r * 1.1, 0, x, z), y + step * 0.5, false);
    m.cap(mat, ngon(7, r * 1.75, 0, x, z), y, false);
  }
}

function airConditioner(m: MeshBuilder): void {
  // its section along the locomotive: upright behind, a barrel toward the face
  const q: Ring = [[6.45, 3.9], [6.45, 4.33], [6.6, 4.365], [6.8, 4.355], [6.98, 4.28], [7.1, 4.16], [7.15, 4.02], [7.15, 3.84]];
  const [z0, z1] = [-0.72, 0.9];
  m.scope("casing", () => m.sweep("ac", "z", q, z0, q, z1));
  m.scope("end mesh", () => {
    const at = (x: number, y: number, d: number): Vec3 => [x, y, z1 + d];
    const quad = (mat: string, x0: number, x1: number, y0: number, y1: number, d: number) => m.facets(mat, [at(x0, y0, d), at(x1, y0, d), at(x1, y1, d), at(x0, y0, d), at(x1, y1, d), at(x0, y1, d)], [0, 0, 1]);
    quad("louvre", 6.5, 6.9, 4.02, 4.28, 0.004);
    for (let i = 1; i < 7; i++) quad("ac", 6.5 + i * 0.057 - 0.008, 6.5 + i * 0.057 + 0.008, 4.02, 4.28, 0.007);
    for (let i = 1; i < 5; i++) quad("ac", 6.5, 6.9, 4.02 + i * 0.052 - 0.007, 4.02 + i * 0.052 + 0.007, 0.009);
  });
  m.scope("louvres", () => {
    // two long openings low in the barrel, on its upper curve and its upright foot
    const rows: ReadonlyArray<readonly [number, number, number, number]> = [[7.15, 3.92, 7.15, 4.0], [7.144, 4.04, 7.107, 4.142]];
    for (const [xa, ya, xb, yb] of rows) {
      const p = (t: number, z: number, d: number): Vec3 => [xa + (xb - xa) * t + d, ya + (yb - ya) * t, z];
      const quad = (mat: string, a: number, b: number, u0: number, u1: number, d: number) => m.facets(mat, [p(a, u0, d), p(b, u0, d), p(b, u1, d), p(a, u0, d), p(b, u1, d), p(a, u1, d)], [1, 0.2, 0]);
      quad("louvre", 0, 1, 0.04, 0.72, 0.006);
      for (let i = 1; i < 8; i++) quad("ac", 0, 1, 0.04 + i * 0.085 - 0.008, 0.04 + i * 0.085 + 0.008, 0.01);
    }
    m.scope("seam", () => block(m, "louvre", 6.46, 7.157, 4.008, 4.018, z0 - 0.006, z1 + 0.006));
  });
}

function cabRoof(m: MeshBuilder): void {
  m.scope("air conditioner", () => airConditioner(m));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right horn" : "left horn", () => {
      const z = s * 0.77, y = 3.93;
      block(m, "louvre", 7.2, 7.3, 3.82, y + 0.04, z - 0.05, z + 0.05);
      const r = (q: number): Ring => ngon(8, q, 0, z, y);
      m.sweep("louvre", "x", r(0.05), 7.16, r(0.045), 7.36);
      m.sweep("brass", "x", r(0.035), 7.36, r(0.085), 7.53);
      m.facets("louvre", ngon(6, 0.055, 0, z, y).flatMap(([a, b], i, all): Vec3[] => [[7.534, y, z], [7.534, b, a], [7.534, all[(i + 1) % 6]![1], all[(i + 1) % 6]![0]]]), [1, 0, 0]);
    });
  m.scope("aerial", () => {
    m.prism("louvre", ngon(5, 0.022, 0, 7.24, -0.3), 3.84, 4.24);
    m.prism("louvre", ngon(10, 0.1, 0, 7.24, -0.3), 3.99, 4.005);
    m.cap("louvre", ngon(10, 0.1, 0, 7.24, -0.3), 3.99, false);
  });
  m.scope("marker boxes", () => { for (const z of [-0.98, 0.5]) block(m, "louvre", 7.3, 7.39, 3.82, 3.98, z - 0.045, z + 0.045); });
  m.scope("arrester", () => {
    post(m, 5.72, -0.12, 4.24, 0.05, 3, "insulatorRed");
  });
}

function housing(m: MeshBuilder): void {
  const { x: [x0, x1], z: [z0, z1], y } = HOUSING;
  const ring = (d: number): Ring => [[x0 + d, z0 + d], [x0 + d, z1 - d], [x1 - d, z1 - d], [x1 - d, z0 + d]];
  const low = ring(0), high = ring(0.05);
  m.scope("casing", () => m.loft("ventilator", low, DECK, high, y));
  m.scope("lid", () => block(m, "ventilator", x0 + 0.03, x1 - 0.03, y - 0.005, y + 0.02, z0 + 0.03, z1 - 0.03));
  // two bays of slats in the face that looks out over the side
  m.scope("louvres", () => {
    const face = (v: number): number => z1 - (0.05 * (v - DECK)) / (y - DECK);
    for (const [a, b] of [[x0 + 0.1, (x0 + x1) / 2 - 0.03], [(x0 + x1) / 2 + 0.03, x1 - 0.1]] as const) {
      const quad = (mat: string, v0: number, d0: number, v1: number, d1: number) => m.facets(mat, [[a, v0, face(v0) + d0], [b, v0, face(v0) + d0], [b, v1, face(v1) + d1], [a, v0, face(v0) + d0], [b, v1, face(v1) + d1], [a, v1, face(v1) + d1]], [0, 0.1, 1]);
      quad("louvre", 4.0, 0.004, 4.42, 0.004);
      for (let i = 0; i < 8; i++) quad("slat", 4.005 + i * 0.052, 0.03, 4.043 + i * 0.052, 0.008);
    }
  });
}

export function roof(m: MeshBuilder): void {
  m.scope("roof equipment", () => {
    m.scope("front cab roof", () => cabRoof(m));
    m.scope("rear cab roof", () => m.turned(0, () => cabRoof(m)));
    m.scope("pantographs", () => {
      for (const e of [-1, 1])
        m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
          for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) post(m, e * PANTO_X + dx, z, 4.385, 0.055);
          singleArm(m, { xc: e * PANTO_X, roofY: DECK, baseY: 4.38, h: -e, raised: e < 0, lower: 2.05, upper: 1.95, ownInsulators: true });
        });
    });
    m.scope("transformer", () => {
      block(m, "transformer", -2.86, -2.34, DECK, 4.58, -0.34, 0.24);
      block(m, "transformer", -2.9, -2.3, 4.57, 4.61, -0.38, 0.28);
      for (const z of [-0.2, 0.08]) for (const [a, b, r] of [[-2.35, -2.17, 0.09], [-2.18, -2.02, 0.06]] as const) m.rod("insulatorRed", [a, 4.42, z], [b, 4.42, z], r, 8);
      m.rod("louvre", [-2.6, 4.2, 0.23], [-2.6, 4.2, 0.27], 0.1, 8);
    });
    m.scope("busbar", () => {
      const z = -0.38, y = 4.43;
      for (const x of [-3.3, -1.3, -0.97, -0.72, 0.62, 1.04, 1.3, 2.1, 2.9]) post(m, x, z, y - 0.01);
      m.rod("conductor", [-3.72, y, z], [-0.72, y, z], 0.016, 5);
      pipe(m, "conductor", [[-0.72, y, z], [-0.62, 4.5, -0.25], [-0.45, 4.67, 0]], 0.016, 5);
      pipe(m, "conductor", [[0.06, 4.59, 0], [0.25, 4.56, -0.15], [0.62, y, z]], 0.016, 5);
      m.rod("conductor", [0.62, y, z], [3.72, y, z], 0.016, 5);
    });
    m.scope("breaker", () => {
      block(m, "louvre", -0.64, 0.3, DECK, CROWN + 0.05, -0.2, 0.2);
      for (const [x, top, r] of [[-0.45, 4.64, 0.085], [0.06, 4.56, 0.08]] as const) {
        post(m, x, 0, top, r, 6, "insulatorRed");
        m.prism("steel", ngon(8, r * 0.9, 0, x, 0), top - 0.01, top + 0.04);
      }
      m.rod("insulatorRed", [-0.42, 4.55, 0], [0.04, 4.5, 0], 0.03, 6);
      // the earthing switch's blade beside it
      m.rod("conductor", [-0.2, 4.05, 0.32], [-0.2, 4.34, 0.55], 0.014, 5);
      post(m, -0.2, 0.3, 4.2, 0.04, 2);
    });
    m.scope("ventilator housing", () => housing(m));
    m.scope("deck covers", () => {
      // low bolted covers over the machine room
      for (const [a, b, z0, z1] of [[-2.1, -1.5, 0.45, 1.05], [-1.3, -0.3, 0.72, 1.1], [1.55, 3.3, -1.08, -0.58], [-1.1, 1.0, -1.1, -0.62]] as const) block(m, "roofPanel", a, b, DECK - 0.05, CROWN + 0.03, z0, z1);
    });
  });
}
