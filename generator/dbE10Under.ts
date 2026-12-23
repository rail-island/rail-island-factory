// What the DB E 10.1 / 110 (dbE10.ts) stands on, measured on the same photographs (assets/db-e10/SOURCES.md): round
// buffers on square plates at the open foot of the front, with hoses, the coupling and the brake cocks' stirrups in the air
// under it; steps under the cab doors; Bo bogies with a deep frame, a rubber-ring spring standing out at the pivot and
// six-sided sand boxes at both ends; between them the transformer, a bank of cooling pipes on one side and a ribbed
// container on the other. Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { FOOT, LOW } from "./dbE10Body.ts";

export const BUFFERS = 16.49 / 2, PIVOT = 3.95, HALF_BASE = 1.7, WHEEL_R = 0.625;
/** The front's face at the buffers, their height. */
const FACE = 7.52, BUFFER_Y = 1.066;

export const UNDER_PALETTE: Record<string, MaterialSpec> = {
  under: { color: "#232527", roughness: 0.8 },
  bogie: { color: "#2f3133", roughness: 0.8 },
  bogieLight: { color: "#444749", roughness: 0.75 },
  spring: { color: "#5a5f61", roughness: 0.65 },
  buffer: { color: "#2a2c2e", roughness: 0.6 },
  tread: { color: "#b4b7b5", roughness: 0.6 },
  pipe: { color: "#7c8183", roughness: 0.5 },
  signalRed: { color: "#9a2a24", roughness: 0.5 },
};

type Q = ReadonlyArray<readonly [number, number]>;
const along = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** A round boss on side s, from z0 out to z1, its hidden back left out. */
function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, 0, x, y);
  if (s > 0) m.sweep(mat, "z", q, z0, q, z1, false); else m.sweep(mat, "z", q, -z1, q, -z0, false);
  surfaceDecal(m, mat, (u, v, d) => [u, v, s * (z1 + d)], [0, 0, s], [q], 0);
}

function ends(m: MeshBuilder): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const n: Vec3 = [e, 0, 0];
      const bx = (mat: string, q: Ring, a: number, b: number): void => { const [u, v] = along(e, a, b); m.sweep(mat, "x", q, u, q, v); };
      const P = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
      m.scope("buffers", () => {
        for (const z of [-0.875, 0.875])
          m.scope(z > 0 ? "right" : "left", () => {
            bx("under", roundRect(z - 0.2, z + 0.2, BUFFER_Y - 0.165, BUFFER_Y + 0.165, 0.04, 1), FACE - 0.1, FACE + 0.035);
            surfaceDecal(m, "bogieLight", (u, v, d) => P(FACE + 0.035 + d, v, u), n, [-0.165, 0.165].flatMap((u) => [-0.12, 0, 0.12].map((v) => rect(z + u - 0.016, BUFFER_Y + v - 0.016, z + u + 0.016, BUFFER_Y + v + 0.016))), 0.004);
            const cone = (r0: number, a: number, r1: number, b: number): void => { const q0 = ngon(10, r0, 0, z, BUFFER_Y), q1 = ngon(10, r1, 0, z, BUFFER_Y); if (e > 0) m.sweep("buffer", "x", q0, a, q1, b, false); else m.sweep("buffer", "x", q1, -b, q0, -a, false); };
            cone(0.135, FACE + 0.03, 0.122, 7.98);
            cone(0.105, 7.98, 0.105, BUFFERS - 0.09);
            cone(0.105, BUFFERS - 0.09, 0.19, BUFFERS - 0.04);
            surfaceDecal(m, "bogieLight", (u, v, d) => P(7.98 + d, v, u), n, [ngon(10, 0.122, 0, z, BUFFER_Y)], 0);
            m.scope("head", () => bx("buffer", ngon(20, 0.225, 0, z, BUFFER_Y), BUFFERS - 0.045, BUFFERS));
          });
      });
      m.scope("coupling", () => {
        bx("under", rect(-0.16, 0.94, 0.16, 1.21), FACE, 7.625);
        bx("bogieLight", rect(-0.05, 1.0, 0.05, 1.12), 7.62, BUFFERS - 0.3);
        block(m, "bogieLight", ...along(e, BUFFERS - 0.32, BUFFERS - 0.2), 0.98, 1.2, -0.05, 0.05);
        for (const z of [-0.085, 0.085]) m.rod("bogieLight", P(BUFFERS - 0.28, 1.06, z), P(BUFFERS - 0.32, 0.7, z), 0.02, 5);
        block(m, "bogieLight", ...along(e, BUFFERS - 0.36, BUFFERS - 0.28), 0.65, 0.72, -0.12, 0.12);
        m.rod("bogieLight", P(BUFFERS - 0.32, 0.69, 0), P(BUFFERS - 0.34, 0.45, 0), 0.02, 4);
      });
      m.scope("hoses", () => {
        for (const s of [-1, 1]) for (const [i, z] of [0.37, 0.53].entries()) {
          m.rod("signalRed", P(7.58, 0.96, s * z), P(7.62, 0.87, s * z), 0.02, 4);
          // the hose bows forward and down to its hook under the beam
          const w = z + 0.05 * (i === 0 ? -1 : 1);
          const pts: Vec3[] = [P(7.45, 0.86, s * z), P(7.64, 0.85, s * z), P(7.75, 0.74, s * w), P(7.78, 0.58, s * w), P(7.72, 0.42, s * w), P(7.5, 0.36, s * w)];
          for (let k = 1; k < pts.length; k++) m.rod(k < 2 ? "bogieLight" : "under", pts[k - 1]!, pts[k]!, k === 1 ? 0.034 : 0.026, 4, k === 1 || k === pts.length - 1);
        }
      });
      // the coupling cocks under the buffers, each in its stirrup with a light tread
      m.scope("brake cocks", () => {
        for (const s of [-1, 1]) {
          block(m, "bogie", ...along(e, 7.22, 7.44), 0.66, LOW + 0.005, ...side(s, 0.86, 1.08));
          for (const z of [0.87, 1.09]) block(m, "bogie", ...along(e, 7.4, 7.45), 0.42, 0.72, ...side(s, z - 0.014, z + 0.014));
          block(m, "bogie", ...along(e, 7.32, 7.46), 0.4, 0.43, ...side(s, 0.856, 1.104));
          surfaceDecal(m, "signalRed", (u, v, d) => P(7.46 + d, v, u), n, [rect(s > 0 ? 0.856 : -1.104, 0.402, s > 0 ? 1.104 : -0.856, 0.428)], 0.005);
          // the bent step round the corner
          block(m, "bogie", ...along(e, 7.02, 7.06), 0.45, LOW + 0.005, ...side(s, 1.17, 1.4));
          block(m, "bogie", ...along(e, 7.02, 7.2), 0.43, 0.46, ...side(s, 1.17, 1.4));
          surfaceDecal(m, "tread", (u, v, d) => P(7.2 + d, v, u), n, [rect(s > 0 ? 1.17 : -1.4, 0.432, s > 0 ? 1.4 : -1.17, 0.458)], 0.005);
        }
      });
      // what closes the space behind them: the draw gear's box, the rail guards and their tie
      m.scope("draw gear", () => { block(m, "under", ...along(e, 6.95, 7.32), 0.55, LOW + 0.005, -0.62, 0.62); });
      m.scope("rail guards", () => {
        for (const s of [-1, 1]) {
          block(m, "bogie", ...along(e, 6.98, 7.05), 0.16, 0.74, ...side(s, 0.71, 0.82));
          block(m, "bogieLight", ...along(e, 7.05, 7.075), 0.13, 0.36, ...side(s, 0.68, 0.85));
        }
        m.rod("bogieLight", P(7.02, 0.33, -0.7), P(7.02, 0.33, 0.7), 0.045, 6);
      });
    });
}

/** The two steps hung under each cab door. */
function steps(m: MeshBuilder): void {
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const x = e * 5.8;
    for (const d of [-0.27, 0.27]) block(m, "under", x + d - 0.018, x + d + 0.018, 0.5, e * d > 0 ? 1.06 : 1.1, ...side(s, 1.39, 1.44));
    for (const y of [0.52, 0.89]) {
      block(m, "under", x - 0.26, x + 0.26, y, y + 0.02, ...side(s, 1.27, 1.45));
      surfaceDecal(m, "tread", (u, v, d) => [u, v, s * (1.45 + d)], [0, 0, s], [rect(x - 0.265, y - 0.006, x + 0.265, y + 0.03)], 0.006);
    }
  }
}

function between(m: MeshBuilder): void {
  m.scope("transformer", () => {
    const foot: Ring = [[1.3, 0.96], [1.3, -0.96], [-1.3, -0.96], [-1.3, 0.96]], head: Ring = [[1.45, 1.04], [1.45, -1.04], [-1.45, -1.04], [-1.45, 1.04]];
    m.loft("bogie", foot, 0.27, head, 0.5);
    m.prism("under", head, 0.48, FOOT, false);
    m.cap("under", foot, 0.27, false);
  });
  // the oil cooler: six flat turns of pipe, one over the other
  m.scope("cooling pipes", () => {
    for (let i = 0; i < 6; i++) {
      const y = 0.54 + i * 0.092, z = 1.39;
      m.rod("pipe", [-0.62, y, z], [0.2, y, z], 0.032, 5);
      for (const x of [-0.59, 0.17]) m.rod("pipe", [x, y, z], [x, y, 1.03], 0.029, 4, false);
    }
    for (const x of [-0.45, 0.05]) block(m, "bogieLight", x - 0.02, x + 0.02, 0.52, FOOT, 1.33, 1.352);
    m.rod("pipe", [0.2, 0.632, 1.36], [1.1, 0.632, 1.3], 0.022, 5);
    block(m, "bogie", -1.12, -0.74, 0.6, 1.0, 1.03, 1.36);
    block(m, "bogie", 0.42, 0.98, 0.72, FOOT, 1.03, 1.3);
  });
  m.scope("container", () => {
    const z: [number, number] = [-1.42, -1.03];
    block(m, "bogieLight", -1.0, 0.55, 0.62, 1.09, ...z);
    for (const y of [0.66, 0.82, 0.98]) block(m, "bogie", -1.0, 0.55, y, y + 0.03, -1.44, -1.42);
    for (const x of [-0.98, 0.5]) block(m, "bogie", x, x + 0.03, 0.62, FOOT, -1.443, -1.42);
    // an air tank beside it
    const a: Ring = ngon(8, 0.15, 0, -1.24, 0.88);
    m.sweep("bogieLight", "x", a, 0.62, a, 1.12);
    block(m, "bogie", 0.84, 0.88, 0.86, FOOT, -1.3, -1.2);
  });
}

function bogie(m: MeshBuilder, xc: number): void {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N);
  const P = (q: Q): Ring => q.map(([u, y]) => [xc + u, y]);
  const mirror = (q: Q): Array<[number, number]> => [...q].reverse().map(([u, y]): [number, number] => [-u, y]);
  for (const dx of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = Number((xc + dx).toFixed(3));
      const axle = ngon(6, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -0.92, axle, 0.92, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(14, WHEEL_R * 0.86, 0, x, ay)], 0.008);
        m.scope("axle box", () => {
          // the casting hung in the frame's horns, its round cover with a ring of bolts, the arms under both coils
          sweepZ(m, "bogieLight", P([[dx - 0.4, 0.42], [dx - 0.2, 0.36], [dx + 0.2, 0.36], [dx + 0.4, 0.42], [dx + 0.4, 0.49], [dx - 0.4, 0.49]]), side(s, 0.96, 1.27));
          sweepZ(m, "bogieLight", rect(x - 0.19, 0.48, x + 0.19, 0.84), side(s, 0.88, 1.2));
          boss(m, "bogieLight", 10, 0.185, x, ay, s, 1.19, 1.3);
          boss(m, "pipe", 6, 0.1, x, ay, s, 1.3, 1.325);
          for (const d of [-0.3, 0.3]) coil(m, "spring", x + d, s * 1.13, 0.49, 0.8, 0.1, 2, 4);
        });
        // the brake: blocks on both sides of the tread on their hangers
        m.scope("brake", () => {
          for (const k of [-1, 1]) {
            const q: Array<[number, number]> = [[0.655, 0.34], [0.74, 0.32], [0.74, 0.86], [0.61, 0.86]];
            sweepZ(m, "bogieLight", (k > 0 ? q : mirror(q)).map(([u, y]) => [x + u, y]), side(s, 0.69, 0.81));
          }
        });
      }
      const motor = ngon(8, 0.42, 0, x - Math.sign(dx) * 0.42, ay + 0.02);
      m.sweep("under", "z", motor, -0.6, motor, 0.6);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.93, 1.22);
      // a deep box, dropped in the middle between the wheels, a horn down beside each axle box
      sweepZ(m, "bogie", P([[-2.3, 0.79], [2.3, 0.79], [2.3, 0.97], [2.16, 1.05], [-2.16, 1.05], [-2.3, 0.97]]), z);
      sweepZ(m, "bogie", P([[-0.7, 0.33], [0.7, 0.33], [1.12, 0.8], [-1.12, 0.8]]), z);
      for (const k of [-1, 1]) {
        const horn: Array<[number, number]> = [[2.13, 0.3], [2.3, 0.3], [2.3, 0.8], [2.1, 0.8]];
        sweepZ(m, "bogie", P(k > 0 ? horn : mirror(horn)), z);
        // the splash sheet low between the wheel and the pivot
        const sheet: Array<[number, number]> = [[0.36, 0.2], [1.12, 0.2], [0.98, 0.42], [0.36, 0.42]];
        sweepZ(m, "bogieLight", P(k > 0 ? sheet : mirror(sheet)), side(s, 1.0, 1.05));
      }
      const at: Place = (x, y, d) => [x, y, s * (1.22 + d)];
      surfaceDecal(m, "bogieLight", at, [0, 0, s], [rect(xc - 2.2, 0.98, xc + 2.2, 1.0), rect(xc - 2.2, 0.8, xc + 2.2, 0.815)], 0.003);
    }
    for (const x of [-2.24, 2.24]) block(m, "bogie", xc + x - 0.055, xc + x + 0.055, 0.62, 0.97, -0.94, 0.94);
    block(m, "bogie", xc - 0.42, xc + 0.42, 0.36, 1.03, -0.94, 0.94);
  });
  // the body's rubber springs at the pivot: a box under the sill, the rings between their plates, the cup on the frame
  m.scope("pivot springs", () => {
    for (const s of [-1, 1]) {
      const c = s * 1.29, ring = (r: number, k = 8): Ring => ngon(k, r, 0, xc, c);
      block(m, "bogieLight", xc - 0.36, xc + 0.36, 0.9, FOOT, ...side(s, 1.1, 1.44));
      block(m, "bogie", xc - 0.385, xc + 0.385, 1.03, 1.06, ...side(s, 1.43, 1.452));
      for (const [y, r, h, mat] of [[0.855, 0.16, 0.05, "spring"], [0.775, 0.165, 0.05, "spring"], [0.692, 0.165, 0.053, "spring"]] as Array<[number, number, number, string]>) {
        const [rx, q] = [r * 1.75, ring(1)], el: Ring = q.map(([u, v]) => [xc + (u - xc) * rx, c + (v - c) * r]);
        m.prism(mat, el, y, y + h);
        m.cap(mat, el, y, false);
      }
      block(m, "under", xc - 0.22, xc + 0.22, 0.69, 0.91, ...side(s, 1.17, 1.41));
      block(m, "bogieLight", xc - 0.34, xc + 0.34, 0.52, 0.692, ...side(s, 1.1, 1.445));
      for (const d of [-0.47, 0.47]) { m.rod("pipe", [xc + d, 0.55, s * 1.33], [xc + d, 0.84, s * 1.33], 0.045, 5); m.rod("bogieLight", [xc + d, 0.83, s * 1.33], [xc + d, 1.1, s * 1.33], 0.028, 4, false); }
    }
  });
  m.scope("brake cylinders", () => {
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      const a: Ring = ngon(8, 0.11, 0, s * 1.32, 0.92);
      const [p0, p1] = k > 0 ? [xc + 0.72, xc + 1.06] : [xc - 1.06, xc - 0.72];
      m.sweep("bogieLight", "x", a, p0, a, p1);
      m.rod("under", [xc + k * 1.06, 0.92, s * 1.32], [xc + k * 1.28, 0.9, s * 1.3], 0.03, 4, false);
    }
  });
  // six-sided sand boxes ahead of and behind the wheels, with their lids and pipes
  m.scope("sand boxes", () => {
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      const x = xc + k * 2.55, w = 0.24, z = side(s, 1.0, 1.43);
      sweepZ(m, "bogieLight", [[x - w * 0.6, 0.5], [x + w * 0.6, 0.5], [x + w, 0.64], [x + w, 0.84], [x + w * 0.8, 0.87], [x - w * 0.8, 0.87], [x - w, 0.84], [x - w, 0.64]], z);
      surfaceDecal(m, "bogie", (u, v, d) => [u, v, s * (1.43 + d)], [0, 0, s], [rect(x - w * 0.9, 0.79, x + w * 0.9, 0.815)], 0.004);
      block(m, "bogie", ...(k > 0 ? [xc + 2.28, x - w * 0.9] : [x + w * 0.9, xc - 2.28]) as [number, number], 0.7, 0.82, ...side(s, 1.02, 1.2));
      m.rod("under", [x, 0.52, s * 1.05], [xc + k * 2.4, 0.13, s * 0.76], 0.022, 4, false);
    }
  });
}

/** The ends and what hangs from the body (scope "body" of the design); `dbE10Bogies` draws the bogies. */
export function dbE10Under(m: MeshBuilder): void {
  ends(m);
  m.scope("steps", () => steps(m));
  m.scope("underfloor", () => between(m));
}

export function dbE10Bogies(m: MeshBuilder): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT)));
}
