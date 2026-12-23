// What the DNT 184.5 (dnt184.ts) stands on, from the maker's type drawing and the running gear photographs
// (assets/dnt-184/SOURCES.md): the frame's ends with rectangular buffer plates cut at the inner upper corner, the
// hoses' coloured cocks and the split plough, grey above and yellow below; three equal bogies, each with a deep frame
// drawn down round the pivot, a pair of tall coil springs under the frame's bracket, two coils on every axle box beam,
// and a round brake cylinder beside every wheel. Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { rect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { FOOT, FRAME_X } from "./dnt184Body.ts";

/** Published: 20,346 mm over the buffers, pivots 2 x 5,500 mm apart, 3,200 mm in a bogie, wheels of 1,250 mm. */
export const BUFFERS = 20.346 / 2, PIVOTS: readonly number[] = [5.5, 0, -5.5], HALF_BASE = 1.6, WHEEL_R = 0.625;
const BUFFER_Y = 1.045;

export const UNDER_PALETTE: Record<string, MaterialSpec> = {
  black: { color: "#1b1c1d", roughness: 0.75 },
  bogie: { color: "#45413a", roughness: 0.85 },
  bogieLight: { color: "#6f695c", roughness: 0.8 },
  bracket: { color: "#8d8772", roughness: 0.75 },
  spring: { color: "#7a7364", roughness: 0.7 },
  buffer: { color: "#26282a", roughness: 0.6 },
  plough: { color: "#8f8c7c", roughness: 0.75 },
  yellow: { color: "#e3b51c", roughness: 0.6 },
  cockRed: { color: "#c8271d", roughness: 0.5 },
  cockYellow: { color: "#e6b61a", roughness: 0.5 },
};

/** A round boss on side s, from z0 out to z1, its hidden back left out. */
function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, 0, x, y);
  m.sweep(mat, "z", q, s * z0, q, s * z1, false);
  surfaceDecal(m, mat, (u, v, d) => [u, v, s * (z1 + d)], [0, 0, s], [q], 0);
}

/** The outboard half of a coil spring standing upright on side s: ribbed with `turns` turns; the frame hides the rest. */
function coil(m: MeshBuilder, x: number, s: number, z: number, y0: number, y1: number, r: number, turns: number, n: number): void {
  const steps = 2 * turns, at = (i: number, k: number): Vec3 => {
    const a = (-0.12 + (1.24 * k) / n) * Math.PI, q = i % 2 === 0 ? 0.76 * r : r;
    return [x + q * Math.cos(a), y0 + ((y1 - y0) * i) / steps, s * (z + q * Math.sin(a))];
  };
  for (let i = 0; i < steps; i++) for (let k = 0; k < n; k++) {
    const a = at(i, k), b = at(i, k + 1), c = at(i + 1, k + 1), d = at(i + 1, k);
    m.facets("spring", [a, b, c, a, c, d], [a[0] + b[0] - 2 * x, 0, a[2] + b[2] - 2 * s * z]);
  }
}

function ends(m: MeshBuilder, bufferEdge: boolean): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      const bx = (mat: string, q: Ring, a: number, b: number): void => { const [u, v] = along(a, b); m.sweep(mat, "x", q, u, q, v); };
      /** The point d ahead of the frame at the viewer's lateral place, right positive. */
      const face = (lat: number, y: number, d: number): Vec3 => [e * (FRAME_X + d), y, -e * lat];
      m.scope("buffers", () => {
        for (const z of [-0.875, 0.875])
          m.scope(z > 0 ? "right" : "left", () => {
            const k = Math.sign(z);
            bx("bogie", rect(z - 0.2, BUFFER_Y - 0.17, z + 0.2, BUFFER_Y + 0.17), FRAME_X - 0.02, FRAME_X + 0.05);
            bx("bogieLight", ngon(8, 0.145, 0, z, BUFFER_Y), FRAME_X + 0.05, FRAME_X + 0.4);
            bx("buffer", ngon(8, 0.115, 0, z, BUFFER_Y), FRAME_X + 0.4, BUFFERS - 0.05);
            // the plate reaches further inboard at its foot
            const plate = (g: number): Ring => ([[1.145 - g, 0.875 + g], [1.145 - g, 1.205 - g], [0.665 + g * 0.8, 1.205 - g], [0.505 + g * 1.2, 0.95], [0.505 + g * 1.2, 0.875 + g]] as Ring).map(([a, y]): [number, number] => [k * a, y]);
            m.scope("head", () => bx(bufferEdge ? "white" : "buffer", plate(0), BUFFERS - 0.05, bufferEdge ? BUFFERS - 0.004 : BUFFERS));
            const at: Place = (u, y, d) => [e * (BUFFERS + d), y, u];
            if (bufferEdge) m.scope("pad", () => surfaceDecal(m, "buffer", at, [e, 0, 0], [plate(0.03)], 0));
          });
      });
      m.scope("coupling", () => {
        // the draw gear's plate below the frame's edge, its flange with bolts, the hook and the hanging links
        bx("green", rect(-0.62, 0.74, 0.62, FOOT + 0.02), FRAME_X - 0.06, FRAME_X - 0.002);
        bx("green", ngon(10, 0.2, 0, 0, 1.02), FRAME_X - 0.01, FRAME_X + 0.03);
        bx("green", ngon(8, 0.12, 0, 0, 1.02), FRAME_X + 0.03, FRAME_X + 0.09);
        const at: Place = (u, y, d) => [e * (FRAME_X + 0.03 + d), y, u];
        surfaceDecal(m, "bogie", at, [e, 0, 0], Array.from({ length: 10 }, (_, i): Ring => ngon(4, 0.018, 0, 0.165 * Math.cos((i * Math.PI) / 5), 1.02 + 0.165 * Math.sin((i * Math.PI) / 5))), 0.003);
        bx("black", rect(-0.045, 0.97, 0.045, 1.08), FRAME_X + 0.09, FRAME_X + 0.42);
        bx("black", rect(-0.05, 1.06, 0.05, 1.15), FRAME_X + 0.34, FRAME_X + 0.45);
        for (const z of [-0.07, 0.07]) m.rod("black", [e * (FRAME_X + 0.3), 1.04, z], [e * (FRAME_X + 0.26), 0.72, z], 0.018, 4, false);
        bx("black", rect(-0.11, 0.67, 0.11, 0.74), FRAME_X + 0.21, FRAME_X + 0.31);
        for (const z of [-0.05, 0.05]) m.rod("black", [e * (FRAME_X + 0.26), 0.7, z], [e * (FRAME_X + 0.22), 0.4, z], 0.017, 4, false);
      });
      m.scope("hoses", () => {
        for (const [lat, mat] of [[-0.49, "cockYellow"], [-0.35, "cockRed"], [0.35, "cockRed"], [0.49, "cockYellow"]] as Array<[number, string]>) {
          m.rod(mat, face(lat, 1.13, -0.01), face(lat, 1.03, 0.07), 0.035, 4);
          m.rod(mat, face(lat, 1.09, 0.03), face(lat + Math.sign(lat) * 0.02, 1.21, 0.05), 0.014, 3);
          const k = Math.sign(lat), pts: Vec3[] = [face(lat, 1.05, 0.06), face(lat, 0.88, 0.17), face(lat - 0.01 * k, 0.58, 0.16), face(lat - 0.07 * k, 0.42, 0.13)];
          for (let i = 1; i < pts.length; i++) m.rod("black", pts[i - 1]!, pts[i]!, 0.03, 3, false);
        }
        // the heating cable's loop under the buffer on the viewer's right
        const loop: Vec3[] = [face(1.24, 1.1, 0.02), face(1.26, 0.7, 0.08), face(1.2, 0.42, 0.12), face(1.08, 0.36, 0.14), face(0.96, 0.46, 0.12), face(0.92, 0.72, 0.05)];
        for (let i = 1; i < loop.length; i++) m.rod("black", loop[i - 1]!, loop[i]!, 0.03, 3, false);
        m.rod("cockRed", face(1.24, 1.12, 0.03), face(1.24, 0.9, 0.05), 0.035, 4);
      });
      m.scope("plough", () => {
        for (const k of [-1, 1]) {
          const q = (a: ReadonlyArray<readonly [number, number]>): Ring => a.map(([u, y]): [number, number] => [k * u, y]);
          // the grey sheet, the yellow blade under it with its outer corner cut, the hanger behind
          bx("plough", q([[0.27, 0.3], [1.12, 0.3], [1.12, 0.47], [0.27, 0.47]]), FRAME_X + 0.02, FRAME_X + 0.06);
          bx("yellow", q([[0.25, 0.1], [0.98, 0.1], [1.11, 0.2], [1.11, 0.31], [0.25, 0.31]]), FRAME_X + 0.05, FRAME_X + 0.09);
          const at: Place = (u, y, d) => [e * (FRAME_X + 0.09 + d), y, u];
          surfaceDecal(m, "bogie", at, [e, 0, 0], [0.4, 0.95].flatMap((u) => [0.18, 0.25].map((y): Ring => ngon(4, 0.024, 0, k * u, y))), 0.003);
          for (const u of [0.36, 1.0]) m.slab("bogieLight", [[e * (FRAME_X - 0.42), FOOT, k * (u - 0.03)], [e * (FRAME_X - 0.05), FOOT, k * (u - 0.03)], [e * (FRAME_X + 0.03), 0.3, k * (u - 0.03)], [e * (FRAME_X - 0.05), 0.24, k * (u - 0.03)]], [0, 0, k * 0.06]);
          bx("bogieLight", q([[0.8, 0.52], [0.98, 0.52], [0.98, 0.8], [0.8, 0.8]]), FRAME_X - 0.3, FRAME_X - 0.06);
        }
        // the sheet between the halves stands a little back
        bx("plough", rect(-0.27, 0.17, 0.27, 0.36), FRAME_X - 0.02, FRAME_X + 0.02);
        const t = ngon(8, 0.17, 0, FRAME_X - 0.26, 0.6).map(([x, y]): [number, number] => [e * x, y]);
        m.sweep("black", "z", t, -0.78, t, 0.78);
        // the shunter's tread on the viewer's left
        block(m, "bogie", ...along(FRAME_X - 0.32, FRAME_X + 0.08), 0.43, 0.455, ...side(e, 0.98, 1.34));
        block(m, "yellow", ...along(FRAME_X + 0.08, FRAME_X + 0.1), 0.42, 0.465, ...side(e, 0.98, 1.34));
        block(m, "bogieLight", ...along(FRAME_X - 0.28, FRAME_X - 0.2), 0.45, FOOT, ...side(e, 1.24, 1.3));
      });
      // the two air tanks lying across under the cab, the box behind them
      m.scope("air tanks", () => {
        for (const x of [8.86, 8.51]) { const t = ngon(8, 0.155, 0, e * x, 0.66); m.sweep("bogie", "z", t, -1.05, t, 1.05); }
        for (const s of [-1, 1]) block(m, "bogie", ...along(7.98, 8.3), 0.52, FOOT, ...side(s, 0.72, 1.12));
      });
      m.scope("ladders", () => {
        for (const s of [-1, 1]) {
          for (const x of [7.88, 8.34]) block(m, "bogieLight", ...along(x - 0.02, x + 0.02), 0.26, FOOT, ...side(s, 1.34, 1.4));
          for (const y of [0.28, 0.6]) {
            block(m, "bogie", ...along(7.88, 8.34), y, y + 0.03, ...side(s, 1.2, 1.44));
            surfaceDecal(m, "yellow", (u, v, d) => [u, v, s * (1.44 + d)], [0, 0, s], [e > 0 ? rect(7.86, y - 0.01, 8.36, y + 0.04) : rect(-8.36, y - 0.01, -7.86, y + 0.04)], 0.004);
          }
        }
      });
    });
}

function bogie(m: MeshBuilder, xc: number): void {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N);
  const P = (q: ReadonlyArray<readonly [number, number]>, k = 1): Ring => (k > 0 ? q.map(([u, y]): [number, number] => [xc + u, y]) : [...q].reverse().map(([u, y]): [number, number] => [xc - u, y]));
  for (const dx of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -0.92, axle, 0.92);
      for (const s of [-1, 1]) {
        const tread = ngon(N, WHEEL_R, Math.PI / N, x, ay);
        sweepZ(m, "steel", tread, side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(12, WHEEL_R * 0.86, 0, x, ay)], 0.004);
        m.scope("axle box", () => {
          // the beam under the axle carries a coil at each end, the round box in its middle
          sweepZ(m, "bogieLight", P([[dx - 0.48, 0.5], [dx - 0.12, 0.4], [dx + 0.12, 0.4], [dx + 0.48, 0.5], [dx + 0.48, 0.63], [dx - 0.48, 0.63]]), side(s, 1.0, 1.2));
          boss(m, "bogieLight", 8, 0.165, x, ay, s, 1.0, 1.26);
          surfaceDecal(m, "bogie", (u, v, d) => [u, v, s * (1.26 + d)], [0, 0, s], [ngon(6, 0.09, 0, x, ay)], 0.004);
        });
        m.scope("axle box springs", () => { for (const d of [-0.36, 0.36]) coil(m, x + d, s, 1.1, 0.62, 0.86, 0.115, 2, 4); });
        m.scope("brake blocks", () => {
          for (const k of [-1, 1]) m.slab("bogieLight", [[x + k * 0.62, 0.42, s * 0.82], [x + k * 0.76, 0.42, s * 0.82], [x + k * 0.8, 0.84, s * 0.82], [x + k * 0.66, 0.84, s * 0.82]], [0, 0, -s * 0.12]);
        });
      }
      const motor = ngon(6, 0.42, 0, x - Math.sign(dx) * 0.44, ay + 0.02);
      m.sweep("black", "z", motor, -0.62, motor, 0.62, false);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the longitudinal box, and the leg either side of the pivot down to the underslung beam
      sweepZ(m, "bogie", P([[-2.3, 0.84], [2.3, 0.84], [2.3, 0.98], [2.2, 1.04], [-2.2, 1.04], [-2.3, 0.98]]), side(s, 0.93, 1.2));
      for (const k of [-1, 1]) {
        sweepZ(m, "bogie", P([[0.42, 0.34], [0.6, 0.16], [0.86, 0.12], [0.98, 0.84], [0.42, 0.84]], k), side(s, 0.95, 1.14));
        sweepZ(m, "bogieLight", P([[0.5, 0.12], [0.96, 0.12], [0.96, 0.17], [0.5, 0.2]], k), side(s, 1.14, 1.26));
        sweepZ(m, "bogie", P([[2.2, 0.4], [2.3, 0.4], [2.3, 0.85], [2.16, 0.85]], k), side(s, 0.93, 1.05));
      }
    }
    for (const x of [-2.26, 2.26]) block(m, "bogie", xc + x - 0.05, xc + x + 0.05, 0.7, 0.98, -0.94, 0.94);
    block(m, "bogie", xc - 0.45, xc + 0.45, 0.24, 0.98, -0.96, 0.96);
  });
  m.scope("pivot springs", () => {
    for (const s of [-1, 1]) {
      // two tall coils side by side between their cups and the bracket under the body's frame
      for (const d of [-0.2, 0.2]) {
        coil(m, xc + d, s, 1.29, 0.24, 0.64, 0.17, 4, 5);
      }
      sweepZ(m, "bogieLight", P([[-0.36, 0.14], [0.36, 0.14], [0.46, 0.25], [-0.46, 0.25]]), side(s, 1.02, 1.44));
      block(m, "bogieLight", xc + 0.4, xc + 0.44, 0.16, 0.64, ...side(s, 1.34, 1.42));
      block(m, "bracket", xc - 0.42, xc + 0.42, 0.63, 0.785, ...side(s, 1.06, 1.475));
      block(m, "green", xc - 0.36, xc + 0.36, 0.78, FOOT + 0.005, ...side(s, 1.2, 1.468));
    }
  });
  m.scope("brake cylinders", () => {
    // beside every wheel, on its rear side: the round pot and the upright adjuster
    for (const s of [-1, 1]) for (const dx of [-HALF_BASE, HALF_BASE]) {
      const x = xc + dx - 0.74;
      boss(m, "bogieLight", 10, 0.215, x, 0.6, s, 1.14, 1.34);
      surfaceDecal(m, "bracket", (u, v, d) => [u, v, s * (1.34 + d)], [0, 0, s], [ngon(8, 0.16, 0, x, 0.6)], 0.004);
      surfaceDecal(m, "bogie", (u, v, d) => [u, v, s * (1.34 + d)], [0, 0, s], [ngon(6, 0.055, 0, x, 0.6)], 0.008);
      m.prism("bogieLight", ngon(5, 0.08, 0, x - 0.25, s * 1.33), 0.36, FOOT, false);
      m.cap("bogieLight", ngon(5, 0.08, 0, x - 0.25, s * 1.33), 0.36, false);
    }
  });
  m.scope("pipes", () => {
    for (const s of [-1, 1]) for (const dx of [-HALF_BASE, HALF_BASE]) {
      const x = xc + dx, z = (o: number): number => s * o;
      // the air pipe sagging from the pot across the wheel, the brake rod low before it, the sand pipe to the rail
      const p: Vec3[] = [[x - 0.6, 0.72, z(1.36)], [x - 0.4, 0.52, z(1.38)], [x + 0.4, 0.43, z(1.36)], [x + 0.64, FOOT, z(1.32)]];
      for (let i = 1; i < p.length; i++) m.rod("bogieLight", p[i - 1]!, p[i]!, 0.034, 3, false);
      m.rod("bogieLight", [x - 0.78, 0.33, z(1.2)], [x + 0.72, 0.27, z(1.2)], 0.024, 4, false);
      const k = Math.sign(dx);
      m.rod("bogie", [x + k * 0.82, 0.5, z(1.0)], [x + k * 0.6, 0.12, z(0.76)], 0.03, 3, false);
    }
  });
}

/** The ends of the frame and what hangs from the cabs' floor; `dnt184Bogies` draws the bogies. */
export function dnt184Under(m: MeshBuilder, bufferEdge: boolean): void {
  ends(m, bufferEdge);
}

export function dnt184Bogies(m: MeshBuilder): void {
  PIVOTS.forEach((x, i) => m.scope(["front bogie", "middle bogie", "rear bogie"][i]!, () => m.bogie(() => bogie(m, x))));
}
