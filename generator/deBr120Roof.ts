// The roof of the DB class 120 (deBr120.ts): the bolted ledge along the chamfers, the joints of the removable covers, the two
// single-arm pantographs each on one post near the cab and a pair toward the middle, the twin busbars on their row of
// ribbed posts beside the centre line, the lying vacuum breaker and the whistles. Places are triangulated from
// photographs of both sides (120 134 from the left, 120 149 from the right; assets/db-120/SOURCES.md).
// Metres, +X forward, +Y up, +Z right. No `node:` imports.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { singleArm } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { CROWN, drawRoof, pipe, roofTop, roofY } from "./deBr120Skin.ts";

/** The pantographs' middles (|x|), their bases' height; the rear one (-X) is raised. */
export const PANTOGRAPH = { x: 5.75, baseY: 4.155 } as const;
/** The busbars' posts, front to rear: x, z. */
export const POSTS: ReadonlyArray<readonly [number, number]> = [[3.46, 0], [1.56, -0.25], [1.04, -0.25], [0.57, -0.25], [0.08, -0.25], [-0.42, -0.25], [-1.02, -0.25], [-3.45, 0]];
const BUS = 4.255;

/** A ribbed post insulator: a core between double-coned sheds. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, sheds: number, n = 6): void {
  const h = (y1 - y0) / sheds, ring = (q: number): Ring => ngon(n, q, 0, x, z);
  for (let i = 0; i < sheds; i++) {
    const a = y0 + i * h;
    m.loft("insulator", ring(r * 0.58), a, ring(r), a + h * 0.4, false);
    m.loft("insulator", ring(r), a + h * 0.4, ring(r * 0.58), a + h, false);
  }
  m.prism("postCap", ring(r * 0.62), y1 - 0.012, y1 + 0.03);
}

export function br120Roof(m: MeshBuilder): void {
  m.scope("cover", () => drawRoof(m, "roof"));
  m.scope("ledges", () => {
    for (const s of [-1, 1]) {
      const [a, b] = side(s, 0.975, 1.06);
      block(m, "ledge", -6.06, 6.06, 3.838, 3.92, a, b);
      const pts: Vec3[] = [], z = s * 1.0635;
      for (let i = 0; i < 18; i++) { const x = -5.78 + i * 0.68, w = 0.026; pts.push([x - w, 3.872, z], [x + w, 3.872, z], [x + w, 3.908, z], [x - w, 3.872, z], [x + w, 3.908, z], [x - w, 3.908, z]); }
      m.facets("ledgeBolt", pts, [0, 0, s]);
    }
  });
  m.scope("joints", () => {
    for (const s of [-1, 1]) for (const x of [-6.1, -4.15, -2.42, 0.3, 2.34, 4.15, 6.09]) {
      const y = (z: number): number => roofY(z) + 0.004, z1 = s * 0.96;
      m.facets("roofSeam", [[x, y(0), 0], [x + 0.014, y(0), 0], [x + 0.014, y(z1), z1], [x, y(0), 0], [x + 0.014, y(z1), z1], [x, y(z1), z1]], [0, 1, 0]);
    }
  });
  for (const e of [1, -1]) {
    const raised = e < 0, { x, baseY } = PANTOGRAPH;
    m.scope(raised ? "rear pantograph" : "front pantograph", () => {
      singleArm(m, { xc: e * x, roofY: CROWN, baseY, h: -e, raised, ownInsulators: true, lower: 1.7, upper: 1.42 });
      // the bed's long beam runs out to the single post near the cab
      const v = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      block(m, "pantograph", ...v(5.2, 6.78), baseY - 0.055, baseY + 0.035, -0.075, 0.075);
      m.rod("pantograph", [e * 6.74, baseY - 0.01, 0], [e * 7.0, baseY + 0.055, 0], 0.03, 5);
      for (const s of [-1, 1]) m.rod("pantograph", [e * 6.35, baseY + 0.01, s * 0.42], [e * 6.72, baseY - 0.01, s * 0.05], 0.028, 5);
      m.scope("posts", () => {
        post(m, e * 7.0, 0, roofTop(7.0) - 0.01, baseY + 0.03, 0.105, 4);
        for (const s of [-1, 1]) post(m, e * 5.2, s * 0.45, roofY(0.45) - 0.01, baseY - 0.02, 0.1, 3);
      });
    });
    m.scope(e > 0 ? "front whistle" : "rear whistle", () => {
      const y = 3.975, z = e * 0.5, x0 = e * 6.45;
      m.rod("whistle", [x0, y, z], [e * 6.62, y, z], 0.03, 8);
      const a = ngon(8, 0.03, 0, z, y), b = ngon(8, 0.075, 0, z, y);
      if (e > 0) m.sweep("whistle", "x", a, 6.6, b, 6.74); else m.sweep("whistle", "x", b, -6.74, a, -6.6);
      block(m, "whistle", Math.min(x0, e * 6.52), Math.max(x0, e * 6.52), roofTop(6.5) - 0.03, y, z - 0.02, z + 0.02);
    });
  }
  m.scope("roof line", () => {
    for (const [x, z] of POSTS) post(m, x, z, roofY(z) - 0.01, BUS - 0.045, 0.1, 3, 5);
    m.scope("bushing", () => {
      // the main transformer's big bushing, its stepped head
      post(m, 2.88, 0, CROWN - 0.01, 4.17, 0.25, 2, 12);
      m.loft("insulator", ngon(10, 0.15, 0, 2.88, 0), 4.195, ngon(10, 0.1, 0, 2.88, 0), 4.3);
    });
    const run = (r: number, pts: readonly Vec3[]): void => pipe(m, "bus", pts, r, 4);
    for (const d of [-0.045, 0.045])
      run(0.02, [[5.2, 4.2, d - 0.2], [4.3, BUS, d], [3.46, BUS, d], [2.5, BUS, d], [1.62, BUS, d - 0.25], [-1.1, BUS, d - 0.25], [-1.95, BUS, d]]);
    run(0.022, [[-3.05, 4.33, 0], [-3.45, BUS + 0.01, 0], [-4.3, BUS, 0.1], [-5.2, 4.2, 0.2]]);
    run(0.018, [[2.88, 4.3, 0], [2.7, 4.42, 0], [2.4, 4.36, -0.02], [2.3, BUS, -0.08]]);
  });
  m.scope("main breaker", () => {
    // a lying red vessel between two stands of ribbed posts
    for (const x of [-2.1, -2.95]) post(m, x, 0, CROWN - 0.01, 4.27, 0.14, 3);
    post(m, -2.52, 0.3, roofY(0.3) - 0.01, 4.16, 0.1, 2);
    block(m, "postCap", -3.05, -2.0, 4.285, 4.325, -0.06, 0.06);
    const q = (r: number): Ring => ngon(8, r, Math.PI / 8, 0, 4.42);
    m.sweep("breaker", "x", q(0.06), -3.02, q(0.105), -2.9);
    m.sweep("breaker", "x", q(0.105), -2.9, q(0.105), -2.62);
    m.sweep("postCap", "x", q(0.075), -2.62, q(0.075), -2.48, false);
    m.sweep("breaker", "x", q(0.105), -2.48, q(0.105), -2.16);
    m.sweep("breaker", "x", q(0.105), -2.16, q(0.055), -2.04);
    m.rod("bus", [-2.52, 4.17, 0.3], [-2.55, 4.34, 0.05], 0.02, 5);
  });
}
