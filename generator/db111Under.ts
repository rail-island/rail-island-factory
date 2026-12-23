// What the DB class 111 (db111.ts) stands on, measured on the same photographs (assets/db-111/SOURCES.md):
// the black beam in the body's cut-out with treads over the buffers, hoses, brake cock boxes and a rail guard
// ahead of each wheel; steps hung under the entrances; Bo bogies with a deep box frame, two coils at every axle box
// and the pair of tall flexicoil springs at the pivot; between them the ribbed cooling pipes, a container and air tanks.
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { FOOT } from "./db111Body.ts";

export const BUFFERS = 16.75 / 2, PIVOT = 3.95, HALF_BASE = 1.7, WHEEL_R = 0.625;
/** The beam's face; the buffers' height. */
const BEAM = 7.69, BUFFER_Y = 1.05;

export const UNDER_PALETTE: Record<string, MaterialSpec> = {
  black: { color: "#1c1d1f", roughness: 0.75 },
  bogie: { color: "#2d2f31", roughness: 0.8 },
  bogieLight: { color: "#3e4143", roughness: 0.75 },
  spring: { color: "#565b5d", roughness: 0.65 },
  buffer: { color: "#26282a", roughness: 0.6 },
  tread: { color: "#a9adad", roughness: 0.6 },
  guard: { color: "#40474a", roughness: 0.7 },
  pipe: { color: "#6b7072", roughness: 0.55 },
  signalRed: { color: "#b8231f", roughness: 0.5 },
};

/** A round boss on side s, from z0 out to z1, its hidden back left out. */
function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, 0, x, y);
  m.sweep(mat, "z", q, s * z0, q, s * z1, false);
  surfaceDecal(m, mat, (u, v, d) => [u, v, s * (z1 + d)], [0, 0, s], [q], 0);
}

function ends(m: MeshBuilder, head: "round" | "rect"): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      const n: Vec3 = [e, 0, 0];
      const bx = (mat: string, q: Ring, a: number, b: number): void => { const [u, v] = along(a, b); m.sweep(mat, "x", q, u, q, v); };
      const face = (z: number, y: number, d: number): Vec3 => [e * (BEAM + d), y, z];
      m.scope("beam", () => {
        bx("black", rect(-1.03, 0.79, 1.03, 1.25), 7.3, BEAM);
        bx("bogie", rect(-0.27, 0.86, 0.27, 1.25), BEAM, BEAM + 0.03);
        surfaceDecal(m, "bogieLight", (z, y, d) => face(z, y, d), n, [-0.22, 0.22].flatMap((z) => [0.92, 1.06, 1.19].map((y) => ngon(4, 0.017, 0, z, y))), 0.034);
        for (const s of [-1, 1]) block(m, "bogie", ...along(6.75, 7.4), 0.72, 0.9, ...side(s, 0.7, 1.05));
      });
      m.scope("buffers", () => {
        for (const z of [-0.875, 0.875])
          m.scope(z > 0 ? "right" : "left", () => {
            bx("black", roundRect(z - 0.17, z + 0.17, BUFFER_Y - 0.17, BUFFER_Y + 0.17, 0.05, 1), BEAM - 0.02, BEAM + 0.035);
            bx("buffer", ngon(10, 0.13, 0, z, BUFFER_Y), BEAM + 0.03, BUFFERS - 0.24);
            bx("bogieLight", ngon(8, 0.1, 0, z, BUFFER_Y), BUFFERS - 0.24, BUFFERS - 0.05);
            const plate = head === "rect" ? roundRect(z - 0.245, z + 0.245, BUFFER_Y - 0.18, BUFFER_Y + 0.18, 0.07, 2) : ngon(16, 0.225, 0, z, BUFFER_Y);
            m.scope("head", () => bx("buffer", plate, BUFFERS - 0.05, BUFFERS));
            m.scope("tread", () => {
              const c = z > 0 ? 0.65 : -0.65;
              block(m, "bogie", ...along(BEAM - 0.02, BEAM + 0.24), 1.262, 1.282, c - 0.325, c + 0.325);
              block(m, "tread", ...along(BEAM + 0.24, BEAM + 0.262), 1.255, 1.29, c - 0.325, c + 0.325);
            });
          });
      });
      m.scope("coupling", () => {
        bx("black", rect(-0.05, 0.98, 0.05, 1.12), BEAM + 0.03, BUFFERS - 0.28);
        block(m, "bogieLight", ...along(BUFFERS - 0.32, BUFFERS - 0.2), 0.97, 1.19, -0.045, 0.045);
        for (const z of [-0.075, 0.075]) m.rod("bogieLight", [e * (BUFFERS - 0.27), 1.06, z], [e * (BUFFERS - 0.31), 0.71, z], 0.018, 5);
        block(m, "bogieLight", ...along(BUFFERS - 0.35, BUFFERS - 0.27), 0.66, 0.72, -0.105, 0.105);
        m.rod("bogieLight", [e * (BUFFERS - 0.31), 0.69, 0], [e * (BUFFERS - 0.33), 0.5, 0], 0.02, 4);
      });
      m.scope("hoses", () => {
        for (const s of [-1, 1]) for (const [i, z] of [0.38, 0.52].entries()) {
          m.rod("signalRed", face(s * z, 1.0, 0.03), face(s * z, 0.9, 0.08), 0.03, 4);
          const pts: Vec3[] = [face(s * z, 0.93, 0.0), face(s * z, 0.88, 0.1), face(s * (z + 0.03), 0.72, 0.15), face(s * (z - 0.01), 0.5, 0.12), face(s * (z - 0.07), 0.43, 0.02 - 0.05 * i)];
          for (let k = 1; k < pts.length; k++) m.rod("black", pts[k - 1]!, pts[k]!, k === 1 ? 0.034 : 0.026, 4, false);
        }
        // the heating cable, looping from its socket at the corner back under the beam
        const k = e, c = (y: number, z: number, x: number): Vec3 => [e * x, y, k * z];
        const loop: Vec3[] = [c(0.92, 1.2, 7.52), c(0.6, 1.21, 7.58), c(0.42, 1.1, 7.63), c(0.37, 0.95, 7.66), c(0.45, 0.8, 7.66), c(0.62, 0.72, 7.62), c(0.8, 0.7, 7.56)];
        for (let i = 1; i < loop.length; i++) m.rod("black", loop[i - 1]!, loop[i]!, 0.024, 4, false);
      });
      m.scope("brake cocks", () => {
        for (const s of [-1, 1]) {
          block(m, "bogie", ...along(7.36, 7.52), 0.5, 0.79, ...side(s, 0.88, 1.06));
          block(m, "tread", ...along(7.52, 7.525), 0.74, 0.76, ...side(s, 0.91, 1.03));
          block(m, "signalRed", ...along(7.52, 7.528), 0.51, 0.53, ...side(s, 0.9, 1.04));
        }
      });
      m.scope("cross beam", () => block(m, "black", ...along(6.88, 6.95), 0.36, 0.86, -0.95, 0.95));
      // the blade ahead of each leading wheel, its foot swept forward
      m.scope("rail guards", () => {
        for (const s of [-1, 1]) {
          const q: Vec3[] = [[e * 7.02, 0.4, s * 0.52], [e * 7.02, 0.4, s * 1.12], [e * 7.12, 0.14, s * 1.2], [e * 7.12, 0.14, s * 0.46]];
          m.slab("guard", q, [-e * 0.03, 0, 0]);
          block(m, "bogie", ...along(6.93, 7.01), 0.33, 0.9, ...side(s, 0.72, 0.86));
        }
      });
    });
}

/** The steps hung under each entrance, on both sides at both ends. */
function steps(m: MeshBuilder): void {
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const x = e * 5.6;
    for (const d of [-0.27, 0.27]) block(m, "black", x + d - 0.011, x + d + 0.011, 0.49, FOOT + 0.01, ...side(s, 1.425, 1.46));
    for (const y of [0.5, 0.94]) {
      block(m, "black", x - 0.26, x + 0.26, y, y + 0.02, ...side(s, 1.3, 1.475));
      block(m, "tread", x - 0.26, x + 0.26, y - 0.004, y + 0.026, ...side(s, 1.475, 1.495));
    }
  }
}

function between(m: MeshBuilder): void {
  m.scope("transformer", () => {
    m.loft("bogie", [[1.42, 1.02], [1.42, -1.02], [-1.42, -1.02], [-1.42, 1.02]], 0.24, [[1.5, 1.08], [1.5, -1.08], [-1.5, -1.08], [-1.5, 1.08]], 0.52);
    m.prism("black", [[1.5, 1.08], [1.5, -1.08], [-1.5, -1.08], [-1.5, 1.08]], 0.5, FOOT, false);
    m.cap("black", [[1.42, 1.02], [1.42, -1.02], [-1.42, -1.02], [-1.42, 1.02]], 0.24, false);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      m.scope("cooling pipes", () => {
        // five flat turns, one over the other
        for (let i = 0; i < 5; i++) {
          const y = 0.62 + i * 0.09, z = s * 1.33;
          m.rod("pipe", [-0.23, y, z], [0.45, y, z], 0.034, 5);
          for (const x of [-0.2, 0.42]) m.rod("pipe", [x, y, z], [x, y, s * 1.09], 0.03, 4, false);
        }
        block(m, "bogie", -0.12, 0.34, 0.56, 1.1, ...side(s, 1.04, 1.25));
        block(m, "bogieLight", 0.085, 0.135, 0.56, FOOT, ...side(s, 1.24, 1.385));
      });
      m.scope("container", () => {
        block(m, "bogieLight", 0.58, 1.47, 0.56, 0.95, ...side(s, 1.03, 1.36));
        block(m, "bogie", 0.54, 1.54, 0.945, 1.0, ...side(s, 1.05, 1.39));
        const at: Place = (x, y, d) => [x, y, s * (1.36 + d)];
        surfaceDecal(m, "bogie", at, [0, 0, s], [rect(1.03, 0.58, 1.05, 0.93), rect(0.6, 0.74, 1.03, 0.755), rect(1.05, 0.74, 1.45, 0.755)], 0.004);
        for (const x of [0.68, 1.4]) block(m, "bogie", x - 0.03, x + 0.03, 0.99, FOOT, ...side(s, 1.1, 1.34));
      });
      m.scope("air tanks", () => {
        const q = ngon(10, 0.17, 0, 0, 0);
        const a: Ring = q.map(([u, v]) => [s * 1.24 + u, v + 0.86]);
        m.sweep("bogieLight", "x", a, -1.47, a, -0.42);
        for (const x of [-1.32, -0.62]) block(m, "bogie", x - 0.025, x + 0.025, 0.84, FOOT, ...side(s, 1.05, 1.42));
        m.rod("signalRed", [-1.44, 1.05, s * 1.36], [-1.36, 1.05, s * 1.36], 0.035, 6);
      });
    });
}

function bogie(m: MeshBuilder, xc: number): void {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N);
  const P = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([u, y]) => [xc + u, y]);
  const mirror = (q: ReadonlyArray<readonly [number, number]>): Array<[number, number]> => [...q].reverse().map(([u, y]) => [-u, y]);
  for (const dx of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = xc + dx;
      const axle = ngon(8, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -0.92, axle, 0.92);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        boss(m, "wheel", 14, WHEEL_R * 0.86, x, ay, s, 0.8, 0.822);
        m.scope("axle box", () => {
          // the casting under both coils, its round cover, the guide pins in the coils
          sweepZ(m, "bogieLight", P([[dx - 0.42, 0.4], [dx - 0.2, 0.36], [dx + 0.2, 0.36], [dx + 0.42, 0.4], [dx + 0.42, 0.47], [dx - 0.42, 0.47]]), side(s, 0.98, 1.24));
          sweepZ(m, "bogieLight", rect(x - 0.17, 0.46, x + 0.17, 0.83), side(s, 0.88, 1.16));
          boss(m, "bogieLight", 10, 0.17, x, ay, s, 1.15, 1.25);
          boss(m, "pipe", 7, 0.09, x, ay, s, 1.25, 1.28);
        });
        m.scope("axle box springs", () => { for (const d of [-0.31, 0.31]) coil(m, "spring", x + d, s * 1.11, 0.47, 0.78, 0.105, 2, 5); });
        m.scope("brake", () => {
          for (const d of [-0.72, 0.72]) if (Math.abs(dx + d) < 1.2 || Math.abs(dx + d) > 2.2) {
            const k = Math.sign(d);
            sweepZ(m, "bogieLight", P(k > 0 ? [[dx + 0.66, 0.36], [dx + 0.73, 0.36], [dx + 0.71, 0.86], [dx + 0.6, 0.86]] : mirror([[-dx + 0.66, 0.36], [-dx + 0.73, 0.36], [-dx + 0.71, 0.86], [-dx + 0.6, 0.86]])), side(s, 0.7, 0.8));
          }
        });
      }
      const motor = ngon(10, 0.42, 0, x - Math.sign(dx) * 0.42, ay + 0.02);
      m.sweep("black", "z", motor, -0.6, motor, 0.6);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.93, 1.21);
      // a deep box, dropped in the middle between the wheels
      sweepZ(m, "bogie", P([[-2.18, 0.78], [2.18, 0.78], [2.18, 0.95], [2.06, 1.02], [-2.06, 1.02], [-2.18, 0.95]]), z);
      sweepZ(m, "bogie", P([[-0.62, 0.36], [0.62, 0.36], [1.02, 0.79], [-1.02, 0.79]]), z);
      for (const k of [-1, 1]) {
        const q: Array<[number, number]> = [[2.04, 0.5], [2.18, 0.5], [2.18, 0.79], [2.0, 0.79]];
        sweepZ(m, "bogie", P(k > 0 ? q : mirror(q)), z);
      }
      // ribs along the frame's upper edge
      const at: Place = (x, y, d) => [x, y, s * (1.21 + d)];
      surfaceDecal(m, "bogieLight", at, [0, 0, s], [rect(xc - 2.1, 0.965, xc + 2.1, 0.985), rect(xc - 2.1, 0.8, xc + 2.1, 0.812)], 0.003);
    }
    for (const x of [-2.12, 2.12]) block(m, "bogie", xc + x - 0.055, xc + x + 0.055, 0.7, 0.96, -0.94, 0.94);
    block(m, "bogie", xc - 0.4, xc + 0.4, 0.4, 0.98, -0.94, 0.94);
  });
  m.scope("flexicoil springs", () => {
    for (const s of [-1, 1]) {
      // two tall coils side by side on their cups, up to the body
      for (const d of [-0.235, 0.235]) {
        coil(m, "spring", xc + d, s * 1.33, 0.62, 1.1, 0.135, 4, 6);
        m.prism("bogieLight", ngon(8, 0.175, 0, xc + d, s * 1.33), 0.47, 0.625);
      }
      block(m, "bogieLight", xc - 0.42, xc + 0.42, 0.42, 0.5, ...side(s, 1.18, 1.46));
      block(m, "bogie", xc - 0.45, xc + 0.45, 1.085, FOOT, ...side(s, 1.12, 1.47));
      // dampers: one upright beside the coils, one lying to the frame
      m.rod("pipe", [xc - 0.62, 0.5, s * 1.32], [xc - 0.62, 0.8, s * 1.32], 0.05, 6);
      m.rod("bogieLight", [xc - 0.62, 0.79, s * 1.32], [xc - 0.62, 1.1, s * 1.32], 0.032, 5, false);
      m.rod("pipe", [xc + 0.62, 0.9, s * 1.31], [xc + 1.0, 0.9, s * 1.31], 0.045, 6);
      m.rod("bogieLight", [xc + 0.99, 0.9, s * 1.31], [xc + 1.4, 0.9, s * 1.31], 0.026, 5, false);
      for (const x of [0.6, 1.4]) block(m, "bogieLight", xc + x - 0.04, xc + x + 0.04, 0.84, 0.955, ...side(s, 1.2, 1.35));
    }
  });
  m.scope("brake cylinders", () => {
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      const q = ngon(8, 0.105, 0, 0, 0), a: Ring = q.map(([u, v]) => [s * 1.29 + u, v + 0.62]);
      const [p0, p1] = k > 0 ? [xc + 0.72, xc + 1.0] : [xc - 1.05, xc - 0.77];
      m.sweep("bogieLight", "x", a, p0, a, p1);
    }
  });
  m.scope("sand boxes", () => {
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      const x = xc + k * 2.27;
      block(m, "bogieLight", x - 0.11, x + 0.11, 0.62, 0.95, ...side(s, 1.0, 1.3));
      
      m.rod("black", [x, 0.64, s * 1.05], [xc + k * 2.16, 0.12, s * 0.76], 0.022, 4, false);
    }
  });
}

/** The beams and what hangs from the body (scope "body" of the design); `db111Bogies` draws the bogies. */
export function db111Under(m: MeshBuilder, head: "round" | "rect"): void {
  ends(m, head);
  m.scope("steps", () => steps(m));
  m.scope("underfloor", () => between(m));
}

export function db111Bogies(m: MeshBuilder): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT)));
}
