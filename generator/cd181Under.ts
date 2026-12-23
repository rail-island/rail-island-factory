// What the CD 180 / 181 / 182 (cd181.ts) stands on, measured on the same photographs
// (assets/cd-181/SOURCES.md, "Measurements"): the buffer beam's casing under the ledge
// with its riveted plate, broad buffers, coupling and hoses; the wide creased plough
// drawn back round the corners; ladders under the cab doors; two three-axle bogies in
// closed dark plate frames - round boxes between two coil springs at the outer axles,
// one big leaf spring in a hanging carrier over the middle one - and the reservoirs and
// boxes between them.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { coil } from "./cd163.ts";
import { rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { DOOR, FOOT, HALF, LEDGE, type CabLook } from "./cd181Body.ts";

export const BUFFERS = 9.4, PIVOT = 4.1, BASE = 2.4, WHEEL_R = 0.625;
/** The casing's front plane at the middle; the buffers' centres. */
export const BEAM = 8.94, BUFFER = { y: 1.06, z: 0.89 } as const;
/** A bogie frame's half length, its foot and top, its plates across. */
export const FRAME = { half: 3.12, y: [0.4, 0.97], z: [0.9, 1.0] } as const;
type Blade = ReadonlyArray<readonly [number, readonly [number, number], readonly [number, number], readonly [number, number]]>;
/** The first prototype's plough, its corners hardly cut. */
export const PLOUGH_EARLY: Blade = [
  [0, [9.0, 0.19], [8.8, 0.58], [8.76, 0.97]],
  [0.55, [8.98, 0.19], [8.78, 0.58], [8.74, 0.97]],
  [1.0, [8.86, 0.19], [8.68, 0.6], [8.64, 0.97]],
  [1.31, [8.56, 0.19], [8.45, 0.62], [8.42, 0.97]],
  [1.46, [8.38, 0.34], [8.22, 0.66], [8.16, 0.97]],
];
/** The plough from the middle out: half width, then [x, y] of its foot, crease and top. */
export const PLOUGH: Blade = [
  [0, [9.06, 0.19], [8.82, 0.56], [8.76, 0.97]],
  [0.55, [9.03, 0.19], [8.8, 0.56], [8.74, 0.97]],
  [1.06, [8.88, 0.19], [8.68, 0.57], [8.62, 0.97]],
  [1.32, [8.62, 0.37], [8.47, 0.6], [8.44, 0.97]],
  [1.46, [8.3, 0.52], [8.22, 0.66], [8.16, 0.97]],
];

const along = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

function casing(m: MeshBuilder, e: number, look: CabLook): void {
  const half: Array<[number, number]> = [[8.1, 1.45], [8.5, 1.4], [8.76, 1.27], [8.9, 1.08], [BEAM, 0.6]];
  const turn = (grow: number): Ring => {
    const h = half.map(([x, z], i): [number, number] => (i === 0 ? [x, z] : [x + grow, z + grow * 0.5]));
    const back = h.map(([x, z]): [number, number] => [x, -z]);
    back.reverse();
    return [...h, ...back].map(([x, z]): [number, number] => [e * x, e * z]);
  };
  m.scope("casing", () => {
    m.prism(look.foot, turn(0), FOOT - 0.03, LEDGE - 0.025, false);
    m.cap("underframe", turn(0), FOOT - 0.03, false);
    m.prism(look.foot, turn(0.04), LEDGE - 0.025, LEDGE);
    m.cap(look.foot, turn(0.04), LEDGE - 0.025, false);
  });
  const bx = (mat: string, q: Ring, a: number, b: number): void => { const [u, v] = along(e, a, b); m.sweep(mat, "x", q, u, q, v); };
  const at: Place = (z, y, d) => [e * (BEAM + 0.03 + d), y, z], n: Vec3 = [e, 0, 0];
  m.scope("drawgear plate", () => {
    bx(look.foot, roundRect(-0.4, 0.4, 0.93, 1.27, 0.05, 2), BEAM - 0.04, BEAM + 0.03);
    const bolts: Ring[] = [];
    for (let i = 0; i < 7; i++) for (const y of [0.965, 1.235]) bolts.push(ngon(4, 0.016, 0, -0.33 + 0.11 * i, y));
    for (const s of [-1, 1]) for (const y of [1.05, 1.15]) bolts.push(ngon(4, 0.016, 0, s * 0.36, y));
    surfaceDecal(m, "louvre", at, n, [...bolts, roundRect(-0.24, 0.24, 1.01, 1.19, 0.06, 3)], 0.004);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const z = s * BUFFER.z, y = BUFFER.y;
      bx("bufferDark", rect(z - 0.17, y - 0.15, z + 0.17, y + 0.15), 8.8, BEAM + 0.1);
      bx("bufferDark", ngon(12, 0.125, 0, z, y), BEAM + 0.1, BUFFERS - 0.05);
      // broad plates with cut corners; the first prototype's are narrower
      const w = look.early ? 0.235 : 0.31, r = look.early ? 0.1 : 0.07, h = 0.19;
      const [outer, inner] = [roundRect(z - w, z + w, y - h, y + h, r, look.early ? 1 : 2), roundRect(z - w + 0.05, z + w - 0.05, y - h + 0.05, y + h - 0.05, r * 0.8, look.early ? 1 : 2)];
      m.scope("head", () => {
        bx("bufferHead", outer, BUFFERS - 0.05, BUFFERS - 0.012);
        if (e > 0) m.sweep("bufferHead", "x", outer, BUFFERS - 0.012, inner, BUFFERS); else m.sweep("bufferHead", "x", inner, -BUFFERS, outer, 0.012 - BUFFERS);
      });
    });
  });
  const P = (d: number, y: number, z: number): Vec3 => [e * (BEAM + d), y, z];
  m.scope("coupling", () => {
    bx("bufferDark", rect(-0.05, 1.04, 0.05, 1.16), BEAM + 0.02, BEAM + 0.24);
    bx("bufferDark", rect(-0.04, 1.07, 0.04, 1.25), BEAM + 0.2, BEAM + 0.27);
    for (const z of [-0.07, 0.07]) m.rod("bufferDark", P(0.2, 1.1, z), P(0.17, 0.72, z), 0.022, 6);
    bx("bufferDark", rect(-0.11, 0.65, 0.11, 0.73), BEAM + 0.13, BEAM + 0.21);
    m.rod("bufferDark", P(0.17, 0.67, 0), P(0.14, 0.4, 0), 0.02, 5);
    bx("bufferDark", rect(-0.06, 0.34, 0.06, 0.41), BEAM + 0.1, BEAM + 0.18);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) for (const [z, dz, foot] of [[0.34, 0.03, 0.5], [0.52, -0.04, 0.42]] as const) {
      const pts: Vec3[] = [P(0.0, 0.94, s * z), P(0.1, 0.92, s * z), P(0.17, 0.76, s * (z + dz)), P(0.16, 0.6, s * (z + 2 * dz)), P(0.13, foot, s * (z + 2.5 * dz))];
      for (let k = 1; k < pts.length; k++) m.rod(k === pts.length - 1 ? "hoseRed" : "rubber", pts[k - 1]!, pts[k]!, k === pts.length - 1 ? 0.028 : 0.023, 4, k === pts.length - 1);
    }
  });
}

function plough(m: MeshBuilder, e: number, look: CabLook): void {
  const T = 0.03;
  const shape = look.early ? PLOUGH_EARLY : PLOUGH;
  const col = [...shape.slice(1).map((q) => ({ z: -q[0], q })), ...shape.map((q) => ({ z: q[0], q }))].sort((a, b) => a.z - b.z);
  const at = (i: number, k: number, back: number): Vec3 => { const { z, q } = col[i]!; const p = k === 0 ? q[1] : k === 1 ? q[2] : q[3]; return [e * (p[0] - back), p[1], z]; };
  const quad = (a: Vec3, b: Vec3, p: Vec3, q: Vec3): Vec3[] => [a, b, p, a, p, q];
  m.scope("blade", () => {
    for (let i = 0; i + 1 < col.length; i++) {
      for (let k = 0; k < 2; k++) {
        m.facets(look.plough, quad(at(i, k, 0), at(i + 1, k, 0), at(i + 1, k + 1, 0), at(i, k + 1, 0)), [e, 0, 0]);
        m.facets("underframe", quad(at(i, k, T), at(i + 1, k, T), at(i + 1, k + 1, T), at(i, k + 1, T)), [-e, 0, 0]);
      }
      m.facets(look.plough, quad(at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, 0, T), at(i, 0, T)), [0, -1, 0]);
    }
    for (const i of [0, col.length - 1]) for (let k = 0; k < 2; k++) m.facets(look.plough, quad(at(i, k, 0), at(i, k + 1, 0), at(i, k + 1, T), at(i, k, T)), [0, 0, i === 0 ? -1 : 1]);
  });
  /** A point of the lower (k 0) or upper (1) sheet between two columns, t up from its lower edge, `d` proud. */
  const on = (i: number, f: number, t: number, d: number, k = 0): Vec3 => {
    const mix = (u: number, v: number, w: number): number => u + (v - u) * w;
    const [a, b, c, g] = [at(i, k, 0), at(i + 1, k, 0), at(i, k + 1, 0), at(i + 1, k + 1, 0)];
    return [mix(mix(a[0], b[0], f), mix(c[0], g[0], f), t) + e * d, mix(mix(a[1], b[1], f), mix(c[1], g[1], f), t) + d * 0.4, mix(a[2], b[2], f)];
  };
  const patch = (mat: string, i: number, f0: number, f1: number, t0: number, t1: number, k: number): void =>
    m.facets(mat, quad(on(i, f0, t0, 0.005, k), on(i, f1, t0, 0.005, k), on(i, f1, t1, 0.005, k), on(i, f0, t1, 0.005, k)), [e, 0, 0]);
  const last = col.length - 2;
  m.scope("edge", () => {
    for (let i = 0; i <= last; i++) patch(look.edge, i, 0, 1, 0.01, 0.15, 0);
    // up the cut corners' rear edges
    for (const k of [0, 1]) {
      patch(look.edge, 0, 0, 0.28, k === 0 ? 0.15 : 0, k === 0 ? 1 : 0.7, k);
      patch(look.edge, last, 0.72, 1, k === 0 ? 0.15 : 0, k === 0 ? 1 : 0.7, k);
    }
  });
  // the shadowed joint under the casing
  m.scope("joint", () => { for (let i = 0; i <= last; i++) patch("louvre", i, 0, 1, 0.72, 0.99, 1); });
  m.scope("slots", () => {
    const mid = (col.length - 1) / 2;
    for (const s of [-1, 1]) for (const f of [0.25, 0.47, 0.69]) {
      const i = s > 0 ? mid : mid - 1, u = s > 0 ? f : 1 - f, w = 0.05;
      m.facets("louvre", quad(on(i, u - w, 0.32, 0.006), on(i, u + w, 0.32, 0.006), on(i, u + w + s * 0.03, 0.75, 0.006), on(i, u - w + s * 0.03, 0.75, 0.006)), [e, 0, 0]);
    }
  });
  // its stays back to the frame, and the shunter's step beside each buffer
  m.scope("stays", () => { for (const s of [-1, 1]) block(m, "underframe", ...along(e, 7.7, 8.66), 0.62, 0.9, ...side(s, 0.7, 0.76)); });
  if (!look.early) m.scope("steps", () => {
    for (const s of [-1, 1]) {
      m.rod("bufferDark", [e * 9.0, 0.95, s * 1.16], [e * 9.0, 0.5, s * 1.16], 0.016, 5);
      block(m, "bufferDark", ...along(e, 8.92, 9.09), 0.48, 0.505, ...side(s, 1.03, 1.29));
    }
  });
}

function ladders(m: MeshBuilder): void {
  const [a, b] = DOOR.steps;
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    for (const x of [a - 0.05, b + 0.01]) block(m, "underframe", ...along(e, x, x + 0.04), 0.43, FOOT + 0.01, ...side(s, HALF - 0.12, HALF - 0.02));
    for (const y of [0.45, 0.7]) block(m, "tread", ...along(e, a - 0.03, b + 0.03), y, y + 0.025, ...side(s, HALF - 0.2, HALF - 0.005));
  }
}

/** The boxes, reservoirs and pipes hung under the floor between the bogies. */
function floor(m: MeshBuilder): void {
  block(m, "underframe", -8.1, 8.1, 0.8, FOOT - 0.002, -0.88, 0.88);
  block(m, "bogieDark", -0.92, 0.92, 0.36, 0.82, -0.86, 0.86);
  for (const s of [-1, 1]) {
    const X = (x: number): number => s * x;
    m.rod("bogie", [X(-0.86), 0.66, s * 1.12], [X(0.12), 0.66, s * 1.12], 0.19, 12);
    for (const x of [-0.68, -0.08]) block(m, "bogieDark", X(x) - 0.025, X(x) + 0.025, 0.46, FOOT, ...side(s, 0.88, 1.33));
    block(m, "bogie", Math.min(X(0.24), X(0.84)), Math.max(X(0.24), X(0.84)), 0.42, 0.9, ...side(s, 0.84, 1.26));
    block(m, "spring", Math.min(X(0.31), X(0.77)), Math.max(X(0.31), X(0.77)), 0.5, 0.82, ...side(s, 1.25, 1.275));
    m.rod("bogie", [-0.9, 0.9, s * 1.3], [0.9, 0.9, s * 1.3], 0.025, 5);
  }
}

function bogie(m: MeshBuilder, end: number): void {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N), xc = end * PIVOT;
  for (const d of [-BASE, 0, BASE]) m.scope("wheelset", () => {
    const x = Number((xc + d).toFixed(3));
    const axle = ngon(6, 0.09, 0, x, ay);
    m.sweep("bogieDark", "z", axle, -0.98, axle, 0.98, false);
    for (const s of [-1, 1]) {
      sweepZ(m, "steel", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      surfaceDecal(m, "wheel", (u, v, k) => [u, v, s * (0.8 + k)], [0, 0, s], [ngon(12, WHEEL_R * 0.87, 0, x, ay)], 0.006);
      if (d !== 0) outerAxle(m, x, ay, s); else middleAxle(m, x, s);
    }
  });
  m.scope("frame", () => {
    const [y0, y1] = FRAME.y, [z0, z1] = FRAME.z, h = FRAME.half;
    for (const s of [-1, 1]) {
      m.scope("side plate", () => {
        // a closed plate, deep between the axles, its foot drawn up over each outer box
        const q: Ring = [[-h, 0.72], [-h + 0.3, 0.52], [-1.72, 0.52], [-1.5, y0], [1.5, y0], [1.72, 0.52], [h - 0.3, 0.52], [h, 0.72], [h, y1], [-h, y1]];
        sweepZ(m, "bogieDark", q.map(([x, y]): [number, number] => [xc + x, y]), side(s, z0, z1));
      });
      m.scope("ribs", () => {
        block(m, "bogie", xc - h, xc + h, y1 - 0.075, y1 - 0.02, ...side(s, z1 - 0.01, 1.07));
        for (const x of [-1.66, -1.02, 1.02, 1.66]) block(m, "bogie", xc + x - 0.03, xc + x + 0.03, 0.54, y1 - 0.07, ...side(s, z1 - 0.01, 1.06));
      });
    }
    for (const x of [-h + 0.02, -1.24, 1.14, h - 0.12]) block(m, "bogieDark", xc + x, xc + x + 0.1, 0.56, 0.92, -0.92, 0.92);
  });
  m.scope("pipes and cylinders", () => {
    for (const s of [-1, 1]) {
      // the sand pipes, down to the rail ahead of the outer wheels
      for (const x of [-BASE - 0.71, BASE + 0.71]) {
        const o = Math.sign(x);
        m.rod("bogie", [xc + x + o * 0.02, 0.9, s * 1.08], [xc + x, 0.5, s * 1.04], 0.022, 4, false); m.rod("bogie", [xc + x, 0.5, s * 1.04], [xc + x - o * 0.12, 0.12, s * 0.76], 0.022, 4);
      }
      // a brake cylinder over each gap between the axles
      for (const x of [-1.33, 1.33]) m.rod("bogie", [xc + x - 0.16, 0.76, s * 1.12], [xc + x + 0.16, 0.76, s * 1.12], 0.11, 8);
    }
  });
}

/** An outer axle: the round box and its lid between two coil springs on a low boat-shaped tie. */
function outerAxle(m: MeshBuilder, x: number, y: number, s: number): void {
  m.scope("axle box", () => {
    sweepZ(m, "bogie", ngon(12, 0.215, 0, x, y), side(s, 0.98, 1.2));
    surfaceDecal(m, "boxLid", (u, v, k) => [u, v, s * (1.2 + k)], [0, 0, s], [ngon(12, 0.17, 0, x, y)], 0.004);
    surfaceDecal(m, "bogieDark", (u, v, k) => [u, v, s * (1.204 + k)], [0, 0, s], [ngon(8, 0.05, 0, x, y)], 0.004);
  });
  m.scope("tie", () => sweepZ(m, "bogie", [[x - 0.2, 0.21], [x + 0.2, 0.21], [x + 0.52, 0.41], [x + 0.52, 0.48], [x - 0.52, 0.48], [x - 0.52, 0.41]], side(s, 1.02, 1.18)));
  m.scope("springs", () => {
    for (const k of [-1, 1]) {
      const [u, z] = [x + k * 0.36, s * 1.1];
      coil(m, "spring", u, z, 0.5, 0.86, 0.095, 3, 4);
      m.prism("bogie", ngon(6, 0.115, 0, u, z), 0.86, 0.93);
      m.cap("bogie", ngon(6, 0.115, 0, u, z), 0.86, false);
    }
  });
}

/** The middle axle: a thick leaf spring in its carrier, hung on two links each side, a plank under it. */
function middleAxle(m: MeshBuilder, x: number, s: number): void {
  m.scope("leaf spring", () => {
    const leaves = [[0.44, 0.5], [0.52, 0.56], [0.6, 0.62], [0.67, 0.68], [0.7, 0.74]] as const;
    for (const [w, y] of leaves) block(m, "leaf", x - w, x + w, y, y + 0.042, ...side(s, 1.06, 1.24));
    block(m, "bogieDark", x - 0.5, x + 0.5, 0.48, 0.8, ...side(s, 0.99, 1.2));
    block(m, "bogie", x - 0.09, x + 0.09, 0.46, 0.82, ...side(s, 1.05, 1.27));
    block(m, "bogie", x - 0.34, x + 0.34, 0.8, 0.9, ...side(s, 1.0, 1.2));
  });
  m.scope("hangers", () => {
    for (const k of [-1, 1]) {
      for (const z of [1.09, 1.25]) m.rod("boxLid", [x + k * 0.84, 0.88, s * z], [x + k * 0.7, 0.46, s * z], 0.024, 4);
      sweepZ(m, "boxLid", ngon(6, 0.055, 0, x + k * 0.7, 0.46), side(s, 1.04, 1.29));
      sweepZ(m, "bogie", ngon(6, 0.05, 0, x + k * 0.84, 0.88), side(s, 0.99, 1.28));
    }
  });
  m.scope("plank", () => sweepZ(m, "bogie", [[x - 0.62, 0.33], [x + 0.62, 0.33], [x + 0.78, 0.43], [x - 0.78, 0.43]], side(s, 1.0, 1.26)));
}

/** Casing, plough, ladders and floor (scope "body" of the design); the bogies are drawn by `cd181Bogies`. */
export function cd181Under(m: MeshBuilder, look: CabLook): void {
  m.scope("floor equipment", () => floor(m));
  m.scope("ladders", () => ladders(m));
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => { casing(m, e, look); m.scope("plough", () => plough(m, e, look)); });
}

export function cd181Bogies(m: MeshBuilder): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e)));
}
