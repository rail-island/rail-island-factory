// The roof of the CD 140 (cd140.ts), measured on the same photographs as the body (cd140Body.ts): the
// long equipment box between the cabs, louvred at its ends and plain in the middle, the walkway planks
// beside it, the red bus bar on its insulators along both edges, the grab hoops and the two red diamond
// pantographs with their drives. Metres over the rail and from the middle: the box to 5.22, 2.0 wide,
// 3.87 to 4.12; the pantographs' middles at 4.12, their knees folded 1.86 away at 4.46.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { liftable } from "./liftable.ts";
import { rect, surfaceDecal, surfacePanel } from "./czElectricKit.ts";
import { wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { roofAt } from "./cd140Body.ts";

export const PANTO = 4.12;
/** The equipment box: its ends, the louvred part's inner end, half its width, its top. */
export const BOX = { end: 5.22, louvre: 2.74, half: 0.97, top: 4.12 };
/** The pantographs' base, arms: the lower ones' hinge off the middle, the lengths of both. */
const BASE = 4.36, HINGE = 0.17, LOWER = 1.873, UPPER = 1.894;

/** A bell insulator: a tapering post with a wide shed. */
function bell(m: MeshBuilder, mat: string, x: number, z: number, y0: number, y1: number, r = 0.07): void {
  const ring = (k: number): Ring => ngon(6, r * k, 0, x, z), h = y1 - y0;
  m.loft(mat, ring(0.6), y0, ring(0.42), y1, false);
  m.loft(mat, ring(1.05), y0 + h * 0.34, ring(0.46), y0 + h * 0.66, false);
  m.cap(mat, ring(1.05), y0 + h * 0.34, false);
}

function equipmentBox(m: MeshBuilder): void {
  const { end: E, louvre: L, half: H, top: T } = BOX, foot = roofAt(H) - 0.03;
  const ring = (x: number, h: number): Ring => [[x, h], [x, -h], [-x, -h], [-x, h]];
  m.scope("housing", () => {
    // the ends slope; the lid stands over the sides
    m.loft("boxGrey", ring(E + 0.14, H), foot, ring(E, H), T - 0.03, false);
    m.loft("boxGrey", ring(E + 0.01, H + 0.045), T - 0.03, ring(E + 0.01, H + 0.045), T);
    m.cap("boxEdge", ring(E + 0.01, H + 0.045), T - 0.03, false);
  });
  for (const s of [-1, 1]) {
    const at = wallAt(s, H), n: Vec3 = [0, 0, s];
    m.scope(s > 0 ? "right louvres" : "left louvres", () => {
      for (const e of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const w = (E - L - 0.16) / 4, a = L + 0.08 + i * w, [x0, x1] = e > 0 ? [a, a + w - 0.07] : [-a - w + 0.07, -a];
          surfaceDecal(m, "louvreDark", at, n, [rect(x0, foot + 0.045, x1, T - 0.045)], 0.005);
          surfaceDecal(m, "boxGrey", at, n, [0.35, 0.7].map((k): Ring => { const y = foot + 0.045 + (T - foot - 0.09) * k; return rect(x0, y - 0.006, x1, y + 0.006); }), 0.01);
        }
    });
    m.scope(s > 0 ? "right panels" : "left panels", () => {
      for (const [x0, x1] of [[-L + 0.06, -0.93], [-0.9, 0.9], [0.93, L - 0.06]] as const) surfacePanel(m, "boxPale", at, n, rect(x0, foot + 0.02, x1, T - 0.034), 0, 0.01);
      // the pipes where the louvres end
      for (const e of [-1, 1]) for (const d of [0.02]) m.rod("boxEdge", [e * (L + d), foot, s * (H + 0.03)], [e * (L + d), T - 0.02, s * (H + 0.03)], 0.022, 4, false);
    });
    m.scope(s > 0 ? "right walkway" : "left walkway", () => {
      // a plank on the roof's shoulder beside each louvred part
      for (const e of [-1, 1]) {
        const [x0, x1] = e > 0 ? [3.9, 5.5] : [-5.5, -3.9], y = 3.82;
        block(m, "boxGrey", x0, x1, y, y + 0.07, ...side(s, 0.99, 1.2));
      }
    });
    m.scope(s > 0 ? "right hoops" : "left hoops", () => {
      for (const x of [-4.82, -2.14, 2.14, 4.82]) {
        const z = s * 0.9;
        m.rod("rail", [x - 0.28, T - 0.01, z], [x - 0.28, T + 0.205, z], 0.014, 4, false); m.rod("rail", [x + 0.28, T - 0.01, z], [x + 0.28, T + 0.205, z], 0.014, 4, false);
        m.rod("rail", [x - 0.293, T + 0.205, z], [x + 0.293, T + 0.205, z], 0.014, 4, false);
      }
    });
  }
  m.scope("lid", () => {
    // planks along the lid and its cross joints
    for (const z of [-0.3, 0.3]) block(m, "deck", -2.5, 2.5, T - 0.005, T + 0.025, z - 0.14, z + 0.14);
    for (const x of [-2.72, -0.915, 0.915, 2.72]) surfaceDecal(m, "boxEdge", (u, v, d) => [u, T + d, v], [0, 1, 0], [rect(x - 0.012, -H, x + 0.012, H)], 0.004);
  });
}

function busBar(m: MeshBuilder): void {
  // the red bar along each edge, held off the roof by bells; its breakers in the middle
  const y = 4.13, z = 1.1;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right bar" : "left bar", () => {
      m.rod("red", [-3.9, y, s * z], [3.9, y, s * z], 0.02, 6);
      const foot = roofAt(z) - 0.02;
      for (const x of [-3.76, 3.76]) { bell(m, "porcelain", x, s * z, foot, y - 0.1); block(m, "red", x - 0.08, x + 0.08, y - 0.1, y + 0.025, ...side(s, z - 0.04, z + 0.04)); }
      for (const [x, mat] of [[-1.45, "porcelainWhite"], [-1.24, "porcelain"], [-1.05, "porcelain"], [-0.84, "porcelain"], [-0.53, "porcelain"]] as const) {
        bell(m, mat, s * x, s * z, foot, y - 0.02, 0.066);
        if (x === -1.24 || x === -0.84) block(m, "redDark", s * x - 0.07, s * x + 0.07, y - 0.1, y + 0.022, ...side(s, z - 0.035, z + 0.035));
      }
      for (const e of [-1, 1]) {
        // up to the pantograph's frame by a bent cable over its insulator
        m.scope("lead", () => {
          const pts: Vec3[] = [[e * 3.8, y, s * z], [e * 3.88, 4.46, s * 0.95], [e * 3.72, BASE - 0.05, s * 0.6]];
          for (let i = 1; i < pts.length; i++) m.rod("cable", pts[i - 1]!, pts[i]!, 0.017, 4, false);
        });
      }
    });
}

function pantographAt(m: MeshBuilder, xc: number, lift: number): void {
  // folded the lower arms lie nearly level, the strips 0.35 m over their knees; raised, at the contact wire
  const folded = 0.4, h = folded + (RAIL_COLLECTOR_TOP - 0.05 - BASE - folded) * lift;
  const up = (h * h + LOWER * LOWER - UPPER * UPPER) / (2 * h), knee = HINGE + Math.sqrt(LOWER * LOWER - up * up), top = BASE + h;
  m.scope("base", () => {
    for (const z of [-0.56, 0.56]) block(m, "red", xc - 0.72, xc + 0.72, BASE - 0.09, BASE - 0.02, z - 0.035, z + 0.035);
    for (const d of [-0.62, 0.62]) block(m, "red", xc + d - 0.035, xc + d + 0.035, BASE - 0.085, BASE - 0.025, -0.53, 0.53);
    for (const d of [-HINGE, HINGE]) m.rod("red", [xc + d, BASE, -0.58], [xc + d, BASE, 0.58], 0.042, 6);
    // the drive's housing in the middle, a cone to either side
    for (const k of [-1, 1]) m.sweep("red", "x", [[-0.16, BASE - 0.05], [0.16, BASE - 0.05], [0.13, BASE + 0.1], [0.06, BASE + 0.3], [-0.06, BASE + 0.3], [-0.13, BASE + 0.1]], xc, [[-0.13, BASE - 0.04], [0.13, BASE - 0.04], [0.1, BASE + 0.06], [0.05, BASE + 0.12], [-0.05, BASE + 0.12], [-0.1, BASE + 0.06]], xc + k * 0.66);
  });
  m.scope("arms", () => {
    for (const k of [-1, 1]) {
      m.scope("lower arms", () => { for (const s of [-1, 1]) m.rod("red", [xc + k * HINGE, BASE, s * 0.51], [xc + k * knee, BASE + up, s * 0.56], 0.032, 6, false); });
      m.scope("upper arms", () => { for (const s of [-1, 1]) m.rod("red", [xc + k * knee, BASE + up, s * 0.56], [xc + k * HINGE, top, s * 0.46], 0.018, 5, false); });
      m.scope("knee", () => m.rod("cable", [xc + k * knee, BASE + up, -0.6], [xc + k * knee, BASE + up, 0.6], 0.028, 6));
      // a stay across each upper frame
      m.scope("stay", () => m.rod("red", [xc + k * knee, BASE + up, -0.52], [xc + k * HINGE, top, 0.42], 0.012, 4, false));
    }
  });
  m.scope("head", () => {
    for (const z of [-0.46, 0.46]) block(m, "redDark", xc - HINGE - 0.03, xc + HINGE + 0.03, top - 0.05, top - 0.01, z - 0.025, z + 0.025);
    for (const d of [-0.16, 0.16]) {
      block(m, "carbon", xc + d - 0.03, xc + d + 0.03, top, top + 0.05, -0.6, 0.6);
      // the horns, curved down in two bends
      for (const s of [-1, 1]) {
        const at = (z: number, y: number): Vec3 => [xc + d, top + y, s * z];
        m.rod("horn", at(0.59, 0.02), at(0.79, -0.06), 0.02, 4, false); m.rod("horn", at(0.785, -0.055), at(0.9, -0.27), 0.02, 4);
      }
    }
  });
}

export function cd140Roof(m: MeshBuilder): void {
  m.scope("equipment box", () => equipmentBox(m));
  m.scope("high voltage line", () => busBar(m));
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        m.scope("insulators", () => { for (const d of [-0.62, 0.62]) for (const z of [-0.56, 0.56]) bell(m, "porcelain", e * PANTO + d, z, BOX.top - 0.005, BASE - 0.085, 0.1); });
        if (e < 0) liftable(m, "pantograph", (mm, lift) => pantographAt(mm, e * PANTO, lift));
        else pantographAt(m, e * PANTO, 0);
      });
  });
}
