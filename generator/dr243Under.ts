// What the DR 243 (dr243.ts) stands on, measured on the same photographs (assets/dr-243/SOURCES.md): the black buffer beam
// set back in the open foot of the front, with round buffers, red cocks, hoses and two small separate ploughs in the air
// under it; Bo bogies whose light frames carry a row of three tall coil springs at the pivot beside a box-shaped bracket,
// and one fat coil spring at every axle next to its damper; the transformer and two tanks between them.
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { FOOT, HALF, OPENING, TIP } from "./dr243Body.ts";

export const BUFFERS = 16.64 / 2, HALF_BASE = 1.65, WHEEL_R = 0.625;
/** The buffer beam's face, set back in the opening; the buffers' height. */
export const BEAM = 7.5, BUFFER_Y = 1.06;

export const UNDER_PALETTE: Record<string, MaterialSpec> = {
  under: { color: "#1e2022", roughness: 0.8 },
  beam: { color: "#2a2c2e", roughness: 0.75 },
  buffer: { color: "#303234", roughness: 0.6 },
  bufferFace: { color: "#4a4b4a", roughness: 0.6 },
  hose: { color: "#3c3e40", roughness: 0.7 },
  link: { color: "#5f594f", roughness: 0.65 },
  cock: { color: "#c22a1e", roughness: 0.5 },
  plough: { color: "#55585a", roughness: 0.7 },
  well: { color: "#141516", roughness: 0.9 },
};

type Q = ReadonlyArray<readonly [number, number]>;
const along = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

function ends(m: MeshBuilder, rail: string): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const n: Vec3 = [e, 0, 0];
      const bx = (mat: string, q: Ring, a: number, b: number): void => { const [u, v] = along(e, a, b); m.sweep(mat, "x", q, u, q, v); };
      const P = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
      const face = (x: number): Place => (u, v, d) => P(x + d, v, u);
      m.scope("beam", () => {
        const [w, top] = [OPENING.hw + 0.02, OPENING.y + 0.02];
        bx("beam", [[-w, 0.84], [-0.62, 0.84], [-0.5, 0.64], [0.5, 0.64], [0.62, 0.84], [w, 0.84], [w, top], [-w, top]], 6.96, BEAM);
        // the draw hook's square opening and the rivets along the plate
        surfaceDecal(m, "well", face(BEAM), n, [roundRect(-0.17, 0.17, 0.92, 1.18, 0.04, 1)], 0.004);
        const rivets: Ring[] = [];
        for (let i = -5; i <= 5; i++) { rivets.push(rect(i * 0.085 - 0.012, 0.69, i * 0.085 + 0.012, 0.714)); rivets.push(rect(i * 0.22 - 0.012, 1.28, i * 0.22 + 0.012, 1.304)); }
        surfaceDecal(m, "bufferFace", face(BEAM), n, rivets, 0.006);
      });
      m.scope("buffers", () => {
        for (const z of [-0.875, 0.875])
          m.scope(z > 0 ? "right" : "left", () => {
            bx("beam", roundRect(z - 0.19, z + 0.19, BUFFER_Y - 0.17, BUFFER_Y + 0.17, 0.04, 1), BEAM - 0.02, BEAM + 0.035);
            const cone = (r0: number, a: number, r1: number, b: number): void => { const q0 = ngon(12, r0, 0, z, BUFFER_Y), q1 = ngon(12, r1, 0, z, BUFFER_Y); if (e > 0) m.sweep("buffer", "x", q0, a, q1, b, false); else m.sweep("buffer", "x", q1, -b, q0, -a, false); };
            cone(0.14, BEAM + 0.03, 0.13, 7.98);
            cone(0.105, 7.98, 0.105, BUFFERS - 0.05);
            surfaceDecal(m, "bufferFace", face(7.98), n, [ngon(12, 0.13, 0, z, BUFFER_Y)], 0);
            m.scope("head", () => {
              bx("buffer", ngon(16, 0.225, 0, z, BUFFER_Y), BUFFERS - 0.05, BUFFERS - 0.004);
              surfaceDecal(m, "bufferFace", face(BUFFERS), n, [ngon(16, 0.15, 0, z, BUFFER_Y)], 0);
            });
          });
      });
      m.scope("coupling", () => {
        bx("link", rect(-0.045, 1.0, 0.045, 1.11), BEAM - 0.02, BEAM + 0.42);
        block(m, "link", ...along(e, BEAM + 0.36, BEAM + 0.5), 0.99, 1.2, -0.04, 0.04);
        for (const z of [-0.075, 0.075]) m.rod("link", P(BEAM + 0.42, 1.06, z), P(BEAM + 0.34, 0.72, z), 0.021, 5);
        block(m, "link", ...along(e, BEAM + 0.3, BEAM + 0.38), 0.66, 0.73, -0.11, 0.11);
        for (const z of [-0.05, 0.05]) m.rod("link", P(BEAM + 0.34, 0.69, z), P(BEAM + 0.3, 0.42, z * 0.6), 0.018, 4);
      });
      m.scope("hoses", () => {
        for (const s of [-1, 1]) for (const [i, z] of [0.36, 0.55].entries()) {
          // a red cock over the hose, which bows forward and down to its hook under the beam
          m.rod("cock", P(BEAM + 0.02, 1.13, s * z), P(BEAM + 0.05, 1.25, s * (z - 0.015)), 0.019, 4);
          const w = z + (i === 0 ? -0.03 : 0.05);
          const pts: Vec3[] = [P(BEAM - 0.01, 1.09, s * z), P(BEAM + 0.09, 1.07, s * z), P(BEAM + 0.2, 0.95, s * w), P(BEAM + 0.23, 0.78, s * w), P(BEAM + 0.05, 0.57, s * w)];
          for (let k = 1; k < pts.length; k++) m.rod(k < 2 ? "bufferFace" : "hose", pts[k - 1]!, pts[k]!, k === 1 ? 0.034 : 0.027, 4, k === 1 || k === pts.length - 1);
        }
        // the electric heating line's long loop at the viewer's right
        const loop: Vec3[] = [P(BEAM, 0.92, -e * 1.12), P(BEAM + 0.14, 0.86, -e * 1.2), P(BEAM + 0.17, 0.5, -e * 1.24), P(BEAM + 0.13, 0.3, -e * 1.14), P(BEAM + 0.1, 0.25, -e * 1.0), P(BEAM + 0.02, 0.42, -e * 0.82)];
        for (let k = 1; k < loop.length; k++) m.rod("hose", loop[k - 1]!, loop[k]!, 0.02, 4, k === 1 || k === loop.length - 1);
      });
      // what closes the space behind them, and the ploughs, one over each rail and nothing between them
      m.scope("draw gear", () => {
        block(m, "under", ...along(e, 6.8, 7.2), 0.5, FOOT, -0.7, 0.7);
        m.rod("under", P(7.24, 0.6, -1.0), P(7.24, 0.6, 1.0), 0.05, 6);
      });
      m.scope("ploughs", () => {
        for (const s of [-1, 1]) m.scope(s > 0 ? "right plough" : "left plough", () => {
          // a sheet leaning forward to its foot, its outer half turned back
          const [z0, z1, z2] = [0.44, 0.84, 1.08], [t, f] = [0.47, 0.11];
          const A = P(7.3, t, s * z0), B = P(7.3, t, s * z1), C = P(7.42, f, s * z1), D = P(7.46, f, s * z0), E = P(7.16, t, s * z2), F = P(7.26, f, s * z2);
          m.slab("plough", [A, B, C, D], [e * -0.03, -0.006, 0]);
          m.slab("plough", [B, E, F, C], [e * -0.026, -0.006, s * -0.012]);
          block(m, "under", ...along(e, 7.12, 7.24), 0.3, 0.72, ...side(s, 0.7, 0.8));
        });
      });
      // a bracket with the coupling dummies' trays under each buffer, and the light sheet down the corner
      m.scope("corners", () => {
        for (const s of [-1, 1]) {
          block(m, "bogieLight", ...along(e, 7.3, 7.52), 0.47, 0.5, ...side(s, 1.0, 1.32));
          block(m, "bogie", ...along(e, 7.32, 7.48), 0.5, 0.62, ...side(s, 1.06, 1.26));
          m.slab("bogieLight", [P(7.36, 0.86, s * 1.42), P(7.52, 0.86, s * 1.24), P(7.45, 0.46, s * 1.24), P(7.34, 0.46, s * 1.37)], [e * -0.03, 0, s * -0.03]);
        }
        // the shunter's grip: a long loop down the corner at the viewer's left
        m.scope("grip", () => {
          const z = e * 1.36, w = e * 1.1, X = TIP + 0.05;
          const loop: Vec3[] = [P(X - 0.06, 1.24, z), P(X, 1.2, z), P(X, 0.54, z), P(X, 0.5, z - e * 0.04), P(X, 0.5, w + e * 0.04), P(X, 0.54, w), P(X, 1.02, w), P(X - 0.07, 1.22, w + e * 0.1)];
          for (let k = 1; k < loop.length; k++) m.rod(rail, loop[k - 1]!, loop[k]!, 0.016, 4, k === 1 || k === loop.length - 1);
          m.rod(rail, P(X, 0.93, z), P(X, 0.93, w), 0.014, 4, false);
        });
      });
    });
}

/** The transformer in the middle with its ribbed side, an air tank before and behind it. */
function between(m: MeshBuilder): void {
  m.scope("transformer", () => {
    const foot: Ring = [[0.95, 0.98], [0.95, -0.98], [-0.95, -0.98], [-0.95, 0.98]], head: Ring = [[1.05, 1.16], [1.05, -1.16], [-1.05, -1.16], [-1.05, 1.16]];
    m.loft("bogie", foot, 0.24, head, 0.4, false);
    m.prism("bogie", head, 0.4, FOOT, false);
    m.cap("bogie", foot, 0.24, false);
    for (const s of [-1, 1]) {
      surfaceDecal(m, "bogieLight", (x, y, d) => [x, y, s * (1.16 + d)], [0, 0, s], Array.from({ length: 7 }, (_, i): Ring => rect(-0.86 + i * 0.27, 0.46, -0.76 + i * 0.27, FOOT - 0.06)), 0.03);
      block(m, "bogieLight", -0.94, 0.94, 0.41, 0.45, ...side(s, 1.15, 1.27));
    }
  });
  m.scope("tanks", () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      sweepZ(m, "bogieLight", ngon(8, 0.17, 0, e * 1.32, 0.66), side(s, 0.7, 1.24));
      block(m, "bogie", e * 1.32 - 0.02, e * 1.32 + 0.02, 0.82, FOOT, ...side(s, 1.05, 1.1));
    }
  });
}

/** One bogie at end e, its pivot `pivot` from the middle; u runs outward along the car from the pivot. */
function bogie(m: MeshBuilder, e: number, pivot: number): void {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N), xc = e * pivot;
  const X = (a: number, b: number): [number, number] => (e > 0 ? [xc + a, xc + b] : [xc - b, xc - a]);
  const R = (q: Q): Ring => { const r = q.map(([u, y]): [number, number] => [xc + e * u, y]); return e > 0 ? r : r.reverse(); };
  for (const d of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = Number((xc + e * d).toFixed(3)), k = Math.sign(d);
      const axle = ngon(6, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -0.95, axle, 0.95, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", (u, v, o) => [u, v, s * (0.8 + o)], [0, 0, s], [ngon(14, WHEEL_R * 0.86, 0, x, ay)], 0.008);
        const z = s * 1.17;
        m.scope("axle spring", () => {
          // one fat coil over the axle box, on the box's own tray, its cup under the frame
          coil(m, "spring", x, z, 0.36, 0.8, 0.165, 3, 7);
          m.prism("bogie", ngon(8, 0.18, 0, x, z), 0.79, 0.86, false);
          block(m, "bogieLight", x - 0.25, x + 0.25, 0.3, 0.365, ...side(s, 0.96, 1.33));
        });
        // the damper beside it toward the pivot, and the arm from the box to the frame
        m.scope("damper", () => {
          const u = d - k * 0.36, [a, b] = X(u - 0.055, u + 0.055), mid = (a + b) / 2;
          m.rod("bogieLight", [mid, 0.32, s * 1.32], [mid, 0.64, s * 1.32], 0.066, 6);
          m.rod("spring", [mid, 0.62, s * 1.32], [mid, 0.86, s * 1.32], 0.04, 5, false);
          block(m, "bogieLight", ...X(Math.min(u, d) - 0.07, Math.max(u, d) + 0.07), 0.27, 0.32, ...side(s, 1.24, 1.37));
          block(m, "bogie", mid - 0.09, mid + 0.09, 0.8, 0.88, ...side(s, 1.2, 1.38));
        });
        // the brake's round cylinder and lever between damper and pivot
        m.scope("brake", () => {
          const u = d - k * 0.62, [a] = X(u, u);
          sweepZ(m, "bogieLight", ngon(7, 0.125, 0, a, 0.62), side(s, 1.0, 1.27));
          sweepZ(m, "bogie", R([[u - 0.05, 0.24], [u + 0.05, 0.24], [u + 0.07, 0.72], [u - 0.07, 0.72]]), side(s, 1.27, 1.31));
        });
      }
      const motor = ngon(8, 0.4, 0, x - e * k * 0.42, ay + 0.02);
      m.sweep("under", "z", motor, -0.62, motor, 0.62);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // a deep box beam between the wheels, thinner arms out over both axles
      sweepZ(m, "bogie", R([[-2.12, 0.74], [-1.2, 0.74], [-0.8, 0.4], [0.8, 0.4], [1.2, 0.74], [2.12, 0.74], [2.12, 0.86], [-2.12, 0.86]]), side(s, 0.86, 1.1));
      const [a, b] = X(-2.1, 2.1);
      surfaceDecal(m, "bogieLight", (x, y, o) => [x, y, s * (1.1 + o)], [0, 0, s], [rect(a, 0.755, b, 0.78)], 0.004);
    }
    for (const u of [-2.1, 2.1]) block(m, "bogie", ...X(u - 0.05, u + 0.05), 0.66, 0.84, -0.87, 0.87);
    block(m, "bogie", ...X(-0.4, 0.4), 0.36, 0.85, -0.87, 0.87);
  });
  // the body's springs: three tall coils in a row on their tray, under a plate on the body's edge
  m.scope("pivot springs", () => {
    for (const s of [-1, 1]) {
      const z = s * 1.32;
      for (const u of [-0.24, 0, 0.24]) coil(m, "spring", xc + e * u, z, 0.36, FOOT - 0.02, 0.125, 4, 6);
      block(m, "bogieLight", ...X(-0.4, 0.4), 0.3, 0.362, ...side(s, 1.08, 1.46));
      block(m, "bogieLight", ...X(-0.4, 0.4), FOOT - 0.025, FOOT + 0.02, ...side(s, 1.15, HALF + 0.012));
    }
  });
  // the box-shaped bracket beside them toward the cab, with the yellowish marks of the steps on it
  m.scope("bracket", () => {
    for (const s of [-1, 1]) {
      sweepZ(m, "bogieLight", R([[0.42, 0.24], [0.8, 0.24], [0.8, 0.56], [0.42, 0.56]]), side(s, 1.1, 1.46));
      sweepZ(m, "bogieLight", R([[0.44, 0.5], [0.8, 0.5], [1.06, 0.74], [0.86, 0.88], [0.44, 0.62]]), side(s, 1.14, 1.36));
      surfaceDecal(m, "well", (x, y, o) => [x, y, s * (1.46 + o)], [0, 0, s], [R([[0.47, 0.3], [0.75, 0.3], [0.75, 0.5], [0.47, 0.5]])], 0.004);
    }
  });
  // the sand pipes ahead of the outer wheels, and the rail magnet between the wheels
  m.scope("sanding", () => {
    for (const s of [-1, 1]) {
      block(m, "bogieLight", ...X(2.16, 2.36), 0.5, 0.86, ...side(s, 1.08, 1.34));
      const p: Vec3[] = [[xc + e * 2.27, 0.52, s * 1.2], [xc + e * 2.32, 0.28, s * 0.95], [xc + e * 2.22, 0.12, s * 0.76]];
      m.rod("bogieLight", p[0]!, p[1]!, 0.024, 4);
      m.rod("bogieLight", p[1]!, p[2]!, 0.024, 4);
    }
  });
}

/** The ends and what hangs from the body (scope "body" of the design); `dr243Bogies` draws the bogies. */
export function dr243Under(m: MeshBuilder, rail: string): void {
  ends(m, rail);
  m.scope("underfloor", () => between(m));
}

export function dr243Bogies(m: MeshBuilder, pivot: number): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e, pivot)));
}
