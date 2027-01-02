// The well car's load (usWellCar.ts): two 40 ft high-cube containers, one in the well and one on
// inter-box connectors on top of it. Drawn after assets/us-well-car/photo-double-stack.jpg
// (corrugation, castings, high-cube stripes, caution plates). Metres, +X forward, +Y up.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { decalX, decalZ } from "./usHoodKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { rectUV, type UV } from "./usCabooseParts.ts";
import { band } from "./usBoxcarPaint.ts";

/** An ISO 40 ft high-cube container: 12.19 by 2.44 by 2.9 m. */
export const CONTAINER = { len: 12.19, half: 1.22, h: 2.9 };
/** The gap the inter-box connectors hold between two containers. */
export const IBC = 0.02;

/** Upper-case text (the stroke font) centred at uc, leaning `slant` to the right a unit of height. */
export function wcText(text: string, uc: number, v0: number, h: number, w: number, gap: number, stroke = h * 0.15, slant = 0): UV[] {
  return strokeText(text, uc - strokeWidth(text, w, gap) / 2, v0, h, w, gap, false, stroke).map(([u, v]): UV => [u + (v - v0 - h / 2) * slant, v]);
}

/** The heavy letters' centre lines in a unit cell; a line ending where it starts is a closed loop. */
const BOLD: Record<string, UV[][]> = {
  "4": [[[0.7, 0], [0.7, 1], [0, 0.3], [1, 0.3]]],
  "0": [[[0.3, 0], [0.7, 0], [1, 0.2], [1, 0.8], [0.7, 1], [0.3, 1], [0, 0.8], [0, 0.2], [0.3, 0]]],
  R: [[[0, 0], [0, 1], [0.7, 1], [1, 0.85], [1, 0.6], [0.7, 0.45], [0, 0.45]], [[0.55, 0.45], [1, 0]]],
  I: [[[0.5, 0], [0.5, 1]]],
  X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]],
  U: [[[0, 1], [0, 0.25], [0.3, 0], [0.7, 0], [1, 0.25], [1, 1]]],
};

/** Heavy letters centred at uc with mitred corners, h high and w wide over their strokes. */
export function wcBold(text: string, uc: number, v0: number, h: number, w: number, gap: number, stroke: number): UV[] {
  const out: UV[] = [], u0 = uc - (text.length * w + (text.length - 1) * gap) / 2;
  [...text].forEach((c, i) => {
    for (const line of BOLD[c]!) {
      const loop = line.length > 3 && line[0]![0] === line[line.length - 1]![0] && line[0]![1] === line[line.length - 1]![1];
      // an open end is square on the line: it stops at the letter's edge, a bend half a stroke inside it
      const at = ([x, y]: UV, end: boolean): UV => [u0 + i * (w + gap) + stroke / 2 + x * (w - stroke), end && (y === 0 || y === 1) ? v0 + y * h : v0 + stroke / 2 + y * (h - stroke)];
      const pts = (loop ? line.slice(0, -1) : line).map((p, k) => at(p, !loop && (k === 0 || k === line.length - 1)));
      out.push(...band(pts, stroke, loop));
    }
  });
  return out;
}

/** A container from y0: corrugated sides and blind end, the door end at -x with its locking bars, corner castings, its marks. */
export function container(m: MeshBuilder, y0: number, mat: string, owner: string, number: string): void {
  const { len, half, h } = CONTAINER;
  const [x0, x1, y1] = [-len / 2, len / 2, y0 + h];
  const post = 0.17, d = 0.036;
  // the body behind the panels, the roof, the top and bottom side rails, the corner posts
  block(m, mat, x0 + 0.03, x1 - 0.05, y0 + 0.02, y1 - 0.02, -(half - 0.05), half - 0.05);
  block(m, mat, x0 + post, x1 - post, y1 - 0.04, y1 - 0.012, -(half - 0.05), half - 0.05);
  // the roof's shallow ridges across, running into the top rails
  for (let i = 0; i < 21; i++) {
    const x = x0 + 0.5 + i * ((len - 1.0) / 20), [ya, yb, zr] = [y1 - 0.012, y1 - 0.002, half - 0.062];
    const P = (d: number, y: number, z: number): Vec3 => [x + d, y, z * zr];
    m.quad(mat, P(-0.06, ya, -1), P(-0.06, ya, 1), P(0, yb, 1), P(0, yb, -1));
    m.quad(mat, P(0, yb, -1), P(0, yb, 1), P(0.06, ya, 1), P(0.06, ya, -1));
  }
  for (const s of [-1, 1]) {
    block(m, mat, x0, x1, y0, y0 + 0.16, ...side(s, half - 0.06, half));
    block(m, mat, x0, x1, y1 - 0.11, y1, ...side(s, half - 0.06, half));
    for (const x of [x0, x1 - post]) block(m, mat, x, x + post, y0, y1, ...side(s, half - post, half));
  }
  for (const x of [x0, x1 - 0.12]) {
    block(m, mat, x, x + 0.12, y0, y0 + 0.14, -(half - post), half - post);
    block(m, mat, x, x + 0.12, y1 - 0.2, y1, -(half - post), half - post);
  }
  // the corrugations: trapezoids pressed in, 0.278 m pitch
  const corr = (a: number, b: number): Array<[number, number]> => {
    const n = Math.round((b - a) / 0.278), p = (b - a) / n, out: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) { const q = a + i * p; out.push([q, 0], [q + p * 0.26, 0], [q + p * 0.38, d], [q + p * 0.88, d], [q + p, 0]); }
    return out;
  };
  const [ya, yb] = [y0 + 0.16, y1 - 0.11];
  for (const s of [-1, 1]) {
    const pts = corr(x0 + post, x1 - post);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [[ua, da], [ub, db]] = [pts[i]!, pts[i + 1]!];
      if (ua === ub && da === db) continue;
      const P = (u: number, dd: number, y: number): Vec3 => [u, y, s * (half - dd)];
      if (s > 0) m.quad(mat, P(ua, da, ya), P(ub, db, ya), P(ub, db, yb), P(ua, da, yb));
      else m.quad(mat, P(ub, db, ya), P(ua, da, ya), P(ua, da, yb), P(ub, db, yb));
    }
  }
  {
    // the blind end at +x: corrugated across
    const pts = corr(-(half - post), half - post);
    const [yc, yd] = [y0 + 0.14, y1 - 0.2];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [[ua, da], [ub, db]] = [pts[i]!, pts[i + 1]!];
      if (ua === ub && da === db) continue;
      const P = (u: number, dd: number, y: number): Vec3 => [x1 - dd, y, -u];
      m.quad(mat, P(ua, da, yc), P(ub, db, yc), P(ub, db, yd), P(ua, da, yd));
    }
  }
  m.scope("doors", () => {
    // two leaves set in the frame, the hinges, four locking bars with their keepers and handles
    const [yc, yd] = [y0 + 0.14, y1 - 0.2];
    for (const s of [-1, 1]) {
      const [za, zb] = side(s, 0.005, half - post);
      block(m, mat, x0 + 0.03, x0 + 0.06, yc, yd, za, zb);
      for (const y of [yc + 0.25, yc + 0.95, yd - 0.95, yd - 0.25]) block(m, "steel", x0 - 0.015, x0, y - 0.06, y + 0.06, ...side(s, half - post - 0.06, half - post + 0.04));
      for (const zc of [0.32, 0.82]) {
        const z = s * zc;
        m.rod("steel", [x0 - 0.035, yc + 0.02, z], [x0 - 0.035, yd - 0.02, z], 0.019, 5, false);
        for (const y of [yc + 0.03, yd - 0.03]) block(m, "steel", x0 - 0.06, x0, y - 0.04, y + 0.04, z - 0.04, z + 0.04);
        for (const y of [yc + 0.4, yd - 0.4]) block(m, "steel", x0 - 0.05, x0, y - 0.02, y + 0.02, z - 0.035, z + 0.035);
        m.rod("steel", [x0 - 0.035, y0 + 1.15, z], [x0 - 0.06, y0 + 1.0, z - s * 0.28], 0.014, 4);
      }
    }
  });
  m.scope("corner castings", () => {
    // the eight castings standing a little proud, their apertures on the side, end and top faces
    for (const [xa, ex] of [[x0, -1], [x1, 1]] as const)
      for (const [ya2, ey] of [[y0, -1], [y1, 1]] as const)
        for (const s of [-1, 1]) {
          const xc = xa - ex * 0.089, yc = ya2 - ey * 0.059, zc = s * (half - 0.081);
          block(m, mat, xc - 0.095, xc + 0.095, yc - 0.064, yc + 0.064, zc - 0.087, zc + 0.087);
          decalZ(m, "black", s * (half + 0.009), s, xc - 0.06, xc + 0.06, yc - 0.03, yc + 0.03);
          decalX(m, "black", xa + ex * 0.009, ex, zc - 0.03, zc + 0.03, yc - 0.03, yc + 0.03);
        }
  });
  m.scope("marks", () => {
    // on each side, u from the viewer's left: the owner's code in large letters, the number and size code at the
    // top right, the high-cube stripes at the top corners, the caution plate
    const zw = half + 0.003;
    for (const s of [-1, 1]) {
      const put = (mt: string, tris: UV[], dz = 0): void => m.facets(mt, tris.map(([u, v]): Vec3 => [s * u, v, s * (zw + dz)]), [0, 0, s]);
      put("cWhite", wcBold(owner, -2.6, y1 - 1.55, 0.62, 0.5, 0.14, 0.13));
      put("cWhite", wcText(number, 4.85, y1 - 0.38, 0.13, 0.075, 0.028, 0.02));
      put("cWhite", wcText("45G1", 5.23, y1 - 0.58, 0.13, 0.095, 0.03, 0.018));
      put("hazard", rectUV(5.05, 5.42, y1 - 1.05, y1 - 0.8));
      put("black", [...rectUV(5.09, 5.38, y1 - 0.87, y1 - 0.83), ...rectUV(5.1, 5.37, y1 - 0.935, y1 - 0.915), ...rectUV(5.13, 5.34, y1 - 1.0, y1 - 0.985)], 0.003);
      for (const c of [-1, 1])
        for (let i = 0; i < 4; i++) {
          // leaning stripes along the top rail beside each casting
          const a = c > 0 ? 5.5 + i * 0.1 : -5.9 + i * 0.1, [v0, v1] = [y1 - 0.105, y1 - 0.008];
          put(i % 2 ? "black" : "hazard", [[a, v0], [a + 0.1, v0], [a + 0.15, v1], [a, v0], [a + 0.15, v1], [a + 0.05, v1]]);
        }
    }
    // the blind end: the number down the right, the caution plate, the stripes; the door end: the number and the data on the right leaf
    const blind = (mt: string, tris: UV[], dx = 0): void => m.facets(mt, tris.map(([u, v]): Vec3 => [x1 + 0.003 + dx, v, -u]), [1, 0, 0]);
    blind("cWhite", wcText(number, 0.42, y1 - 0.5, 0.13, 0.065, 0.025, 0.02));
    blind("hazard", rectUV(0.2, 0.56, y0 + 0.5, y0 + 0.72));
    blind("black", [...rectUV(0.24, 0.52, y0 + 0.64, y0 + 0.68), ...rectUV(0.27, 0.49, y0 + 0.56, y0 + 0.58)], 0.003);
    for (const c of [-1, 1]) for (let i = 0; i < 4; i++) {
      const a = c > 0 ? 0.6 + i * 0.1 : -1.05 + i * 0.1;
      blind(i % 2 ? "black" : "hazard", [[a, y1 - 0.1], [a + 0.1, y1 - 0.1], [a + 0.15, y1 - 0.01], [a, y1 - 0.1], [a + 0.15, y1 - 0.01], [a + 0.05, y1 - 0.01]]);
    }
    m.facets("cWhite", [...wcText(number.slice(5), 0.57, y1 - 0.47, 0.11, 0.032, 0.012, 0.012), ...rectUV(0.42, 0.73, y1 - 0.66, y1 - 0.64), ...rectUV(0.42, 0.73, y1 - 0.72, y1 - 0.7), ...rectUV(0.42, 0.73, y1 - 0.78, y1 - 0.76)].map(([u, v]): Vec3 => [x0 + 0.012, v, u]), [-1, 0, 0]);
  });
}

/** Inter-box connectors between the lower box's top castings and the upper's bottom ones. */
export function wcIbcs(m: MeshBuilder, y: number): void {
  for (const ex of [-1, 1]) for (const s of [-1, 1]) block(m, "black", ex * (CONTAINER.len / 2 - 0.089) - 0.07, ex * (CONTAINER.len / 2 - 0.089) + 0.07, y, y + IBC, s * (CONTAINER.half - 0.081) - 0.06, s * (CONTAINER.half - 0.081) + 0.06);
}
