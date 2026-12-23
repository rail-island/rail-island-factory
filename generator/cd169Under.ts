// What hangs under and stands before the body of 169 001 (cd169.ts): the buffer
// beam with its big black buffer plates, hoses and coupling, the bowed snow
// plough, the bogies and the equipment between them.
//
// From the type drawing: 2.50 m wheelbase, pivots at 4.35 m, 1.25 m wheels, buffer
// plates 0.95 to 1.31 m high, the air reservoirs across the frame behind the
// ploughs (x 7.57, y 0.55), the tub between the bogies down to 0.25 m. From the
// photographs: spoked wheels with white tyres, one large axle box a wheel
// between two coils, three tall coils a side over the bogie's middle.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { onEnd, rect, surfacePanel, sweepZ } from "./czElectricKit.ts";
import { SPEC } from "./cd169Body.ts";

export const PIVOT = 4.35;
const HALF = 1.25;
const R = 0.625;
const N = 20;
const AY = R * Math.cos(Math.PI / N);

// ---------------------------------------------------------------------------
// The ends

const BUFFER = 9.0;

function buffer(m: MeshBuilder, e: number, s: number): void {
  const casing = ngon(10, 0.15, 0, s * 0.875, 1.08), plunger = ngon(10, 0.1, 0, s * 0.875, 1.08);
  m.sweep("frame", "x", casing, e * 8.1, casing, e * 8.66);
  m.sweep("steel", "x", plunger, e * 8.66, plunger, e * 8.95);
  // the plate: its upper inner corner cut off, edged in white
  const head = (g: number): Ring => {
    const pts: Ring = [[0.56 + g, 0.92 + g], [1.21 - g, 0.92 + g], [1.21 - g, 1.3 - g], [0.73 + g * 0.7, 1.3 - g], [0.56 + g, 1.05 + g * 0.3]];
    return pts.map(([z, y]) => [s * z, y] as [number, number]);
  };
  m.scope("head", () => {
    m.sweep("frameWhite", "x", head(0), e * 8.945, head(0), e * (BUFFER - 0.008));
    m.sweep("black", "x", head(0.03), e * 8.96, head(0.03), e * BUFFER);
  });
}

function hose(m: MeshBuilder, e: number, z: number, cock: string): void {
  const x = (d: number) => e * (8.3 + d);
  m.rod(cock, [x(-0.04), 1.1, z], [x(0.14), 1.1, z], 0.04, 5);
  m.rod(cock, [x(0.1), 1.02, z], [x(0.1), 1.17, z], 0.045, 5);
  const run: Vec3[] = [[x(0.1), 1.03, z], [x(0.17), 0.82, z * 1.04], [x(0.15), 0.62, z * 1.05], [x(0.06), 0.52, z]];
  for (let i = 1; i < run.length; i++) m.rod("rubber", run[i - 1]!, run[i]!, 0.03, 5);
  m.rod(cock, [x(0.09), 0.53, z], [x(-0.12), 0.5, z], 0.036, 5);
}

function beam(m: MeshBuilder, e: number): void {
  const at = onEnd(SPEC, e);
  const n: Vec3 = [e, 0, 0];
  m.scope("beam", () => {
    surfacePanel(m, "frame", at, n, rect(-1.13, 0.935, 1.13, 1.275), -0.02, 0.03, [-0.62, 0, 0.62]);
    // its deeper middle, which carries the coupling
    const q: Ring = [[-0.3, 0.66], [0.3, 0.66], [0.72, 0.94], [-0.72, 0.94]];
    m.sweep("frame", "x", q, e * 7.95, q, e * 8.2);
  });
  m.scope("coupling", () => {
    const o = ngon(16, 0.25, 0, 0, 1.06), i = ngon(12, 0.14, 0, 0, 1.06);
    m.sweep("black", "x", o, e * 8.2, o, e * 8.35);
    m.sweep("frame", "x", i, e * 8.3, i, e * 8.52);
    const bolts: Vec3[] = [];
    for (let k = 0; k < 8; k++) {
      const a = (k + 0.5) * (Math.PI / 4), b = ngon(5, 0.026, 0, 0.2 * Math.cos(a), 1.06 + 0.2 * Math.sin(a));
      for (let j = 2; j < 5; j++) for (const q of [b[0]!, b[j - 1]!, b[j]!]) bolts.push([e * 8.356, q[1], q[0]]);
    }
    m.facets("spring", bolts, n);
    const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
    // the hook, and the screw coupling hanging from it
    const hook: Ring = [[8.5, 0.99], [8.7, 0.96], [8.78, 1.02], [8.78, 1.17], [8.72, 1.17], [8.66, 1.12], [8.5, 1.12]];
    m.sweep("bogie", "z", hook.map(([x, y]): [number, number] => [e * x, y]), -0.045, hook.map(([x, y]): [number, number] => [e * x, y]), 0.045);
    for (const s of [-1, 1]) m.rod("bogie", [e * 8.68, 1.05, s * 0.07], [e * 8.62, 0.74, s * 0.115], 0.027, 6);
    m.rod("bogie", [e * 8.62, 0.74, -0.17], [e * 8.62, 0.74, 0.17], 0.045, 6);
    block(m, "bogie", ...along(8.57, 8.67), 0.6, 0.76, -0.06, 0.06);
    m.rod("bogie", [e * 8.6, 0.6, -0.09], [e * 8.6, 0.6, 0.09], 0.035, 6);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      hose(m, e, s * 0.36, "hoseRed");
      hose(m, e, s * 0.52, "hoseYellow");
    }
  });
  m.scope("shunter's rail", () => {
    const p = (z: number, y: number, d: number): Vec3 => at(z, y, d);
    const zs = [-1.1, -0.62, 0, 0.62, 1.1];
    for (let i = 1; i < zs.length; i++) m.rod("red", p(zs[i - 1]!, 1.42, 0.09), p(zs[i]!, 1.42, 0.09), 0.013, 5);
    for (const z of [-1.1, -0.4, 0.4, 1.1]) m.rod("red", p(z, 1.42, 0.09), p(z, 1.29, 0.0), 0.012, 5);
  });
  m.scope("buffers", () => { for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => buffer(m, e, s)); });
}

/** The plough: a raked plate open in the middle, its wings swept back, white along the lower edge. */
function plough(m: MeshBuilder, e: number): void {
  const xf = (y: number) => 8.28 - (y - 0.27) * 0.42;
  const zf = (y: number) => 1.02 + (y - 0.27) * 0.2;
  const T = 0.035;
  const P = (z: number, y: number): Vec3 => [e * xf(y), y, z];
  const back: Vec3 = [-e * T, 0, 0];
  m.scope("plate", () => {
    m.slab("red", [P(-zf(0.27), 0.27), P(zf(0.27), 0.27), P(zf(0.5), 0.5), P(-zf(0.5), 0.5)], back);
    for (const s of [-1, 1]) m.slab("red", [P(s * 0.25, 0.5), P(s * zf(0.5), 0.5), P(s * zf(0.93), 0.93), P(s * 0.25, 0.93)], back);
  });
  m.scope("wings", () => {
    for (const s of [-1, 1]) {
      const foot = P(s * zf(0.27), 0.27), head = P(s * zf(0.93), 0.93);
      const heel: Vec3 = [e * 7.72, 0.66, s * 1.36], top: Vec3 = [e * 7.72, 0.93, s * 1.36];
      const inner: Vec3 = [-e * T * 0.5, 0, -s * T];
      m.slab("red", [foot, heel, head], inner);
      m.slab("red", [heel, top, head], inner);
      // white edging
      const out = (p: Vec3, up: number): Vec3 => [p[0] + e * 0.006, p[1] + up, p[2] + s * 0.006];
      m.slab("frameWhite", [out(foot, 0), out(heel, 0), out(heel, 0.04), out(foot, 0.04)], [-e * 0.012, 0, -s * 0.03]);
    }
    const w = zf(0.27);
    m.slab("frameWhite", [[e * (xf(0.262) + 0.006), 0.262, -w], [e * (xf(0.262) + 0.006), 0.262, w], [e * (xf(0.31) + 0.006), 0.31, w], [e * (xf(0.31) + 0.006), 0.31, -w]], [-e * 0.03, 0, 0]);
  });
  m.scope("stays", () => { for (const s of [-1, 1]) m.rod("underframe", [e * 7.72, 0.9, s * 0.55], [e * 8.14, 0.5, s * 0.55], 0.035, 6); });
  // the dark frame behind the opening
  block(m, "underframe", e > 0 ? 7.8 : -7.9, e > 0 ? 7.9 : -7.8, 0.3, 0.935, -0.45, 0.45);
  // the air reservoir across the frame behind it
  m.scope("reservoir", () => {
    const o = ngon(12, 0.26, 0, e * 7.5, 0.64), i = ngon(12, 0.16, 0, e * 7.5, 0.64);
    m.sweep("underframe", "z", o, -1.05, o, 1.05);
    for (const s of [-1, 1]) m.sweep("underframe", "z", s > 0 ? o : i, s > 0 ? 1.05 : -1.13, s > 0 ? i : o, s > 0 ? 1.13 : -1.05);
    for (const z of [-0.7, 0.7]) block(m, "underframe", e * 7.5 - 0.1, e * 7.5 + 0.1, 0.85, 0.94, z - 0.04, z + 0.04);
  });
}

// ---------------------------------------------------------------------------
// The bogies

function wheelset(m: MeshBuilder, x: number): void {
  const axle = ngon(8, 0.09, 0, x, AY);
  m.sweep("bogie", "z", axle, -0.86, axle, 0.86);
  for (const s of [-1, 1]) {
    const tread = ngon(N, R, Math.PI / N, x, AY);
    sweepZ(m, "steel", tread, side(s, 0.665, 0.8));
    // white tyre, dark disc and spokes painted on the wheel's face
    const ring = (r: number, d: number, n: number): Vec3[] => ngon(n, r, Math.PI / n, x, AY).map(([a, b]): Vec3 => [a, b, s * d]);
    const o = ring(0.6, 0.806, N), i = ring(0.5, 0.806, N), tyre: Vec3[] = [], disc: Vec3[] = [];
    for (let k = 0; k < N; k++) { const j = (k + 1) % N; tyre.push(o[k]!, o[j]!, i[j]!, o[k]!, i[j]!, i[k]!); }
    for (let k = 2; k < N; k++) disc.push(i[0]!, i[k - 1]!, i[k]!);
    m.facets("tyre", tyre, [0, 0, s]);
    m.facets("wheelDark", disc, [0, 0, s]);
    const spokes: Vec3[] = [];
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2 + 0.14, c = Math.cos(a), d = Math.sin(a);
      const p = (r: number, w: number): Vec3 => [x + r * c - w * d, AY + r * d + w * c, s * 0.81];
      spokes.push(p(0.12, -0.045), p(0.5, -0.032), p(0.5, 0.032), p(0.12, -0.045), p(0.5, 0.032), p(0.12, 0.045));
    }
    m.facets("wheel", spokes, [0, 0, s]);
    sweepZ(m, "wheel", ngon(8, 0.17, 0, x, AY), side(s, 0.8, 0.85));
  }
}

function bogie(m: MeshBuilder, xc: number): void {
  for (const d of [-HALF, HALF]) {
    const x = xc + d;
    m.scope("wheelset", () => wheelset(m, x));
    for (const s of [-1, 1])
      m.scope("axle box", () => {
        sweepZ(m, "bogie", ngon(10, 0.215, Math.PI / 10, x, AY), side(s, 0.86, 1.2));
        sweepZ(m, "spring", ngon(8, 0.15, Math.PI / 8, x, AY), side(s, 1.19, 1.24));
        // its arms carry a coil on either side
        sweepZ(m, "bogie", [[x - 0.52, 0.46], [x - 0.5, 0.38], [x - 0.22, 0.33], [x + 0.22, 0.33], [x + 0.5, 0.38], [x + 0.52, 0.46]], side(s, 0.92, 1.18));
        for (const k of [-0.36, 0.36]) coil(m, "coil", x + k, s * 1.06, 0.45, 0.8, 0.115, 2, 6);
      });
    const dir = Math.sign(d);
    const motor = ngon(12, 0.36, 0, x - dir * 0.66, AY);
    m.scope("motor", () => m.sweep("bogie", "z", motor, -0.6, motor, 0.6));
    // brake blocks hung on the wheels' outer sides
    m.scope("brakes", () => {
      for (const s of [-1, 1]) {
        const bx = x + dir * 0.69;
        block(m, "underframe", bx - 0.05, bx + 0.05, 0.42, 0.8, ...side(s, 0.66, 0.82));
        m.rod("underframe", [bx, 0.8, s * 0.74], [bx - dir * 0.06, 1.0, s * 0.74], 0.03, 6);
      }
    });
  }
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // a box beam over the axle boxes, deep in the middle
      const X = [-1.86, -1.7, -0.78, -0.62, 0.62, 0.78, 1.7, 1.86];
      const lo = [0.82, 0.78, 0.78, 0.44, 0.44, 0.78, 0.78, 0.82];
      plate(m, "bogie", X.map((d): [number, number] => [xc + d, 0.98]), X.map((d, i): [number, number] => [xc + d, lo[i]!]), ...side(s, 0.94, 1.14));
      for (const d of [-0.62, 0.62]) m.rod("spring", [xc + d * 1.16, 0.5, s * 1.2], [xc + d * 1.16, 0.96, s * 1.2], 0.04, 6);
      for (const d of [-0.62, 0.62]) m.rod("steel", [xc + d * 1.16, 0.44, s * 1.2], [xc + d * 1.16, 0.52, s * 1.2], 0.022, 6);
    }
    for (const d of [-1.92, 1.92]) block(m, "bogie", xc + d - 0.05, xc + d + 0.05, 0.8, 0.96, -1.12, 1.12);
    block(m, "bogie", xc - 0.22, xc + 0.22, 0.42, 0.9, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      for (const d of [-0.3, 0, 0.3]) coil(m, "coil", xc + d, s * 1.3, 0.46, 1.11, 0.125, 3, 7);
      block(m, "bogie", xc - 0.52, xc + 0.52, 0.36, 0.46, ...side(s, 1.0, 1.42));
      // the yoke under the springs
      const q: Ring = [[xc - 0.46, 0.36], [xc - 0.36, 0.2], [xc + 0.36, 0.2], [xc + 0.46, 0.36]];
      sweepZ(m, "bogie", q, side(s, 1.0, 1.24));
    }
  });
}

function middle(m: MeshBuilder): void {
  m.scope("equipment", () => {
    const tub: Ring = [[-1.05, 0.25], [1.05, 0.25], [1.05, 1.0], [-1.05, 1.0]];
    sweepZ(m, "underframe", tub, [-1.1, 1.1]);
    for (const e of [-1, 1]) {
      const wing: Ring = [[e * 1.04, 0.36], [e * 1.35, 0.36], [e * 1.58, 0.46], [e * 1.71, 0.68], [e * 1.73, 1.0], [e * 1.04, 1.0]];
      sweepZ(m, "underframe", e > 0 ? wing : [...wing].reverse(), [-1.2, 1.2]);
      block(m, "underframe", e > 0 ? 1.72 : -2.4, e > 0 ? 2.4 : -1.72, 0.72, 1.1, -0.9, 0.9);
    }
    for (const s of [-1, 1]) {
      for (const x of [-0.7, 0, 0.7]) block(m, "frame", x - 0.3, x + 0.3, 0.33, 0.78, ...side(s, 1.09, 1.13));
      m.rod("spring", [-1.0, 0.3, s * 1.14], [1.0, 0.3, s * 1.14], 0.022, 6);
    }
  });
}

/** Everything below the body's lower edge, and what stands before the ends. */
export function cd169Under(m: MeshBuilder): void {
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      beam(m, e);
      m.scope("plough", () => plough(m, e));
    });
  m.scope("bogies", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT)));
  });
  m.scope("underframe", () => middle(m));
}
