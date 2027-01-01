// What China Railway's C70 and P70 wagons (cnC70.ts, cnP70.ts) share: the K6 three-piece bogie, the
// knuckle couplers and the ends' gear, the ladders, the brake gear under the floor and the pressed
// sheet metal of their sides.
//
// The K6 bogie is measured on C70 1658252 (285 px/m on the wheelbase of 1.83 m) and P70 0201654: a
// cast side frame with a straight top, one window each side of the springs with a sloping outer edge,
// a small triangular opening under each pedestal, three coils abreast under the bolster's pocketed
// end, round bearing caps, and under the frame the two lugs that hold the rods crossing the bogie.
//
// Metres, +X forward, +Y up, +Z right. Side s is drawn in u, along the side as seen from outside it,
// left to right, and end e turned with it: (x, z) = (s * u, s * d), so nothing is ever mirrored.

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { orientedFace } from "./loadKit.ts";

/** The automatic couplers' centre height. */
const COUPLER_Y = 0.88;

/** A box on side s from u0 to u1, y0 to y1, and a to b out from the centre line. */
export function sideBlock(m: MeshBuilder, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, a: number, b: number): void {
  block(m, mat, s > 0 ? u0 : -u1, s > 0 ? u1 : -u0, y0, y1, ...side(s, a, b));
}

/** A box on end e from a to b ahead of the middle, y0 to y1, and from u0 to u1 to the right as seen from ahead of the end. */
export function endBlock(m: MeshBuilder, mat: string, e: number, a: number, b: number, y0: number, y1: number, u0: number, u1: number): void {
  block(m, mat, e > 0 ? a : -b, e > 0 ? b : -a, y0, y1, e > 0 ? -u1 : u0, e > 0 ? -u0 : u1);
}

/** A pressed brace on side s from (u0, y0) up to (u1, y1), w wide, from z = a out to z = b: its upper flank worn, its lower one in the shade. */
export function brace(m: MeshBuilder, s: number, u0: number, y0: number, u1: number, y1: number, w: number, a: number, b: number): void {
  const dx = u1 - u0, dy = y1 - y0, l = Math.hypot(dx, dy);
  // across the strip, towards its upper flank
  const k = (dx > 0 ? 1 : -1) * (w / 2) / l, nx = -dy * k, ny = dx * k;
  const P = (u: number, y: number, z: number): Vec3 => [s * u, y, s * z];
  const flank = (mat: string, g: number): void => orientedFace(m, mat, P(u0 + nx * g, y0 + ny * g, a), P(u1 + nx * g, y1 + ny * g, a), P(u1 + nx * g * 0.6, y1 + ny * g * 0.6, b), P(u0 + nx * g * 0.6, y0 + ny * g * 0.6, b), [s * nx * g, ny * g, 0]);
  flank("wgWorn", 1);
  flank("wgDark", -1);
  const e = 0.6;
  orientedFace(m, "wgEdge", P(u0 - nx * e, y0 - ny * e, b), P(u1 - nx * e, y1 - ny * e, b), P(u1 + nx * e, y1 + ny * e, b), P(u0 + nx * e, y0 + ny * e, b), [0, 0, s]);
  // the two ends
  orientedFace(m, "wgDark", P(u0 - nx, y0 - ny, a), P(u0 + nx, y0 + ny, a), P(u0 + nx * e, y0 + ny * e, b), P(u0 - nx * e, y0 - ny * e, b), [-s * dx, -dy, 0]);
  orientedFace(m, "wgEdge", P(u1 - nx, y1 - ny, a), P(u1 + nx, y1 + ny, a), P(u1 + nx * e, y1 + ny * e, b), P(u1 - nx * e, y1 - ny * e, b), [s * dx, dy, 0]);
}

/** A closed upright prism over the convex (x, z) ring, either winding. */
export function upright(m: MeshBuilder, mat: string, ring: Ring, y0: number, y1: number): void {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]!, q = ring[(i + 1) % ring.length]!;
    area += p[0] * q[1] - q[0] * p[1];
  }
  const r: Ring = area > 0 ? [...ring].reverse() : ring;
  m.prism(mat, r, y0, y1);
  m.cap(mat, r, y0, false);
}

/** A hat-section post on side s about u: w wide on the sheet at z = a, its face narrower at z = b. */
export function hatPost(m: MeshBuilder, mat: string, s: number, u: number, w: number, y0: number, y1: number, a: number, b: number): void {
  upright(m, mat, [[s * (u - w / 2), s * a], [s * (u + w / 2), s * a], [s * (u + w * 0.34), s * b], [s * (u - w * 0.34), s * b]], y0, y1);
}

/** A long pressing standing d out of side s's sheet at z = zw: a shallow upper slope (`slope` of its height), which takes the light, and a steep lower edge. */
export function pressing(m: MeshBuilder, s: number, u0: number, u1: number, y0: number, y1: number, zw: number, d: number, slope = 0.32): void {
  const P = (u: number, y: number, z: number): Vec3 => [s * u, y, s * z];
  const z = zw + d, e = 0.05, h = y1 - y0;
  const f0 = y0 + h * 0.14, f1 = y1 - h * slope;
  const a = P(u0, y0, zw), b = P(u1, y0, zw), c = P(u1, y1, zw), g = P(u0, y1, zw);
  const A = P(u0 + e, f0, z), B = P(u1 - e, f0, z), C = P(u1 - e, f1, z), G = P(u0 + e, f1, z);
  m.quad("wgBody", A, B, C, G);
  m.quad("wgDust", G, C, c, g);
  m.quad("wgShade", a, b, B, A);
  m.quad("wgBody", b, c, C, B);
  m.quad("wgBody", g, a, A, G);
}

/** One step of a nested pressing: half the width and height, the corners' cut, how far out it stands, and the paint of the band from the step before it (`sunk`: shaded under its top edge, lit along its foot). */
export type NestStep = readonly [hw: number, hh: number, cut: number, z: number, mat: string];

/** A pressed plate on side s about (u, y): nested eight-cornered outlines at their own depths, the last one closed. */
export function nest(m: MeshBuilder, s: number, u: number, y: number, steps: readonly NestStep[]): void {
  const ring = (t: NestStep): Vec3[] => {
    const a = t[0], b = t[1], c = t[2];
    const q: Array<[number, number]> = [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]];
    return q.map((p): Vec3 => [s * (u + p[0]), y + p[1], s * t[3]]);
  };
  let prev = ring(steps[0]!);
  for (let k = 1; k < steps.length; k++) {
    const next = ring(steps[k]!);
    const mat = steps[k]![4];
    for (let i = 0; i < 8; i++) m.quad(mat !== "sunk" ? mat : i === 0 ? "wgWorn" : i > 2 && i < 6 ? "wgDark" : "wgShade", prev[i]!, prev[(i + 1) % 8]!, next[(i + 1) % 8]!, next[i]!);
    prev = next;
  }
  const last = steps[steps.length - 1]![4];
  for (let i = 1; i < 7; i++) m.tri(last, prev[0]!, prev[i]!, prev[i + 1]!);
}

/** A coil spring at (x, z): its turns as rings that swell and narrow. */
function coil(m: MeshBuilder, x: number, z: number, r: number, y0: number, y1: number): void {
  const turns = 4, h = (y1 - y0) / turns;
  const thin = ngon(5, r * 0.7, 0, x, z), wide = ngon(5, r, 0, x, z);
  for (let i = 0; i < turns; i++) {
    m.loft("spring", thin, y0 + i * h, wide, y0 + (i + 0.5) * h, false);
    m.loft("spring", wide, y0 + (i + 0.5) * h, thin, y0 + (i + 1) * h, false);
  }
}

/** A convex (x, y) ring at z as triangles. */
function disc(ring: Ring, z: number): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) for (const p of [ring[0]!, ring[i]!, ring[i + 1]!]) out.push([p[0], p[1], z]);
  return out;
}

/** The side frame's outline as convex pieces for its +X half: [x, y] from the bogie's centre. */
const FRAME: readonly Ring[] = [
  // the column beside the springs and the sill of the window
  [[0.23, 0.3], [0.29, 0.3], [0.29, 0.72], [0.23, 0.72]],
  [[0.29, 0.3], [0.42, 0.3], [0.42, 0.46], [0.29, 0.46]],
  // the diagonal under the window's sloping edge, up to the pedestal
  [[0.42, 0.3], [0.53, 0.3122], [0.7, 0.46], [0.7, 0.72], [0.58, 0.72], [0.42, 0.46]],
  // the pedestal over the bearing, its inner and outer legs
  [[0.7, 0.56], [1.17, 0.6], [1.19, 0.72], [0.7, 0.72]],
  [[0.7, 0.3311], [0.78, 0.34], [0.78, 0.5668], [0.7, 0.56]],
  [[1.06, 0.37], [1.15, 0.37], [1.17, 0.6], [1.06, 0.5906]],
  // the tie from the bottom chord to the inner leg
  [[0.36, 0.19], [0.78, 0.27], [0.78, 0.34], [0.42, 0.3]],
];

/** A K6 three-piece bogie at xc: 840 mm wheels 1.83 m apart. */
export function k6Bogie(m: MeshBuilder, xc: number): void {
  const R = 0.42, N = 20;
  const ay = R * Math.cos(Math.PI / N);
  const wb = 1.83 / 2;
  const across = (mat: string, q: Ring, s: number, a: number, b: number): void => {
    const z = side(s, a, b);
    const at = q.map((p): [number, number] => [xc + p[0], p[1]]);
    m.sweep(mat, "z", at, z[0], at, z[1]);
  };
  const turned = (q: Ring): Ring => q.map((p): [number, number] => [-p[0], p[1]]);
  m.bogie(() => {
    for (const dx of [-wb, wb])
      m.scope("wheelset", () => {
        const axle = ngon(8, 0.08, 0, dx, ay);
        across("wheel", axle, 1, -0.9, 0.9);
        for (const s of [-1, 1]) {
          // the wheel, its outer face in two: the dark web and the polished rim round it
          const tread = ngon(N, R, Math.PI / N, xc + dx, ay), z = side(s, 0.665, 0.79);
          m.sweep("wheel", "z", tread, z[0], tread, z[1], false);
          m.facets("wheel", disc(tread, s * 0.665), [0, 0, -s]);
          m.facets("wheel", disc(ngon(N, R * 0.87, Math.PI / N, xc + dx, ay), s * 0.79), [0, 0, s]);
          for (let i = 0; i < N; i++) {
            const t0 = Math.PI / N + (i / N) * Math.PI * 2, t1 = t0 + (Math.PI * 2) / N;
            const P = (r: number, t: number): Vec3 => [xc + dx + r * R * Math.cos(t), ay + r * R * Math.sin(t), s * 0.79];
            orientedFace(m, "tread", P(0.87, t0), P(1, t0), P(1, t1), P(0.87, t1), [0, 0, s]);
          }
          // the bearing with its cap and bolts
          across("k6", ngon(10, 0.135, 0, dx, ay), s, 0.86, 1.13);
          across("k6Edge", ngon(10, 0.1, 0, dx, ay), s, 1.13, 1.16);
          across("steel", ngon(6, 0.045, 0, dx, ay), s, 1.16, 1.18);
        }
      });
    m.scope("side frames", () => {
      for (const s of [-1, 1]) {
        const a = 0.99, b = 1.12;
        across("k6", [[-1.19, 0.72], [1.19, 0.72], [1.19, 0.76], [1.14, 0.8], [-1.14, 0.8], [-1.19, 0.76]], s, a, b);
        across("k6", [[-0.36, 0.19], [0.36, 0.19], [0.42, 0.3], [-0.42, 0.3]], s, a, b);
        // the flanges along the top and under the springs
        across("k6Edge", [[-1.13, 0.765], [1.13, 0.765], [1.13, 0.79], [-1.13, 0.79]], s, b - 0.01, b + 0.025);
        across("k6Edge", [[-0.37, 0.268], [0.37, 0.268], [0.38, 0.294], [-0.38, 0.294]], s, b - 0.01, b + 0.045);
        for (const e of [-1, 1]) {
          for (const q of FRAME) across("k6", e > 0 ? q : turned(q), s, a, b);
          const strip: Ring = [[0.52, 0.325], [0.69, 0.47], [0.69, 0.503], [0.5, 0.341]];
          across("k6Edge", e > 0 ? strip : turned(strip), s, b - 0.01, b + 0.02);
          // the adapter between the pedestal and the bearing
          const pad: Ring = [[0.8, 0.5], [1.04, 0.5], [1.05, 0.58], [0.79, 0.565]];
          across("k6Edge", e > 0 ? pad : turned(pad), s, a - 0.02, b + 0.03);
          // the lug of the crossing rods, its bolt outside
          const lug: Ring = [[0.385, 0.115], [0.55, 0.115], [0.57, 0.2], [0.51, 0.25], [0.4, 0.25], [0.37, 0.2]];
          across("k6", e > 0 ? lug : turned(lug), s, a - 0.03, b + 0.03);
          across("steel", ngon(6, 0.04, 0, e * 0.465, 0.18), s, b + 0.03, b + 0.045);
        }
        for (const dx of [-0.15, 0, 0.15]) coil(m, xc + dx, s * 1.065, 0.074, 0.3, 0.53);
        // the bolster's end over the springs: its shelf, the two pockets and the lip over them
        across("k6", [[-0.22, 0.53], [0.22, 0.53], [0.22, 0.56], [-0.22, 0.56]], s, 0.99, 1.14);
        across("k6Edge", [[-0.2, 0.655], [0.2, 0.655], [0.2, 0.69], [-0.2, 0.69]], s, 0.99, 1.15);
        for (const dx of [-0.185, 0, 0.185]) across("k6Edge", [[dx - 0.014, 0.56], [dx + 0.014, 0.56], [dx + 0.014, 0.655], [dx - 0.014, 0.655]], s, 1.0, 1.13);
      }
    });
    m.scope("bolster", () => {
      block(m, "k6", xc - 0.215, xc + 0.215, 0.532, 0.688, -1.04, 1.04);
      upright(m, "k6", ngon(10, 0.2, 0, xc, 0), 0.69, 0.735);
      for (const s of [-1, 1]) sideBlock(m, "k6", 1, xc - 0.12, xc + 0.12, 0.688, 0.745, ...side(s, 0.55, 0.75));
    });
    m.scope("crossing rods", () => {
      for (const s of [-1, 1]) m.rod("k6", [xc - 0.45, 0.18, -s * 0.97], [xc + 0.45, 0.18 + s * 0.022, s * 0.97], 0.022, 6, false);
    });
    m.scope("brake beams", () => {
      for (const e of [-1, 1]) {
        block(m, "k6", xc + e * 0.4 - 0.04, xc + e * 0.4 + 0.04, 0.35, 0.43, -0.9, 0.9);
        for (const s of [-1, 1]) {
          const shoe: Ring = [[0.43, 0.3], [0.5, 0.3], [0.48, 0.42], [0.5, 0.54], [0.43, 0.54]];
          // two convex halves, hollow towards the wheel
          const low: Ring = [shoe[0]!, shoe[1]!, shoe[2]!, [0.43, 0.42]], high: Ring = [[0.43, 0.42], shoe[2]!, shoe[3]!, shoe[4]!];
          for (const q of [low, high]) across("k6Edge", e > 0 ? q : turned(q), s, 0.68, 0.79);
        }
      }
    });
  });
}

/** The gear of end e: the draft gear's pocket under the end sill at xf, the knuckle coupler to the face, the air hose and the uncoupling lever. */
export function endGear(m: MeshBuilder, e: number, xf: number, face: number, sill: number): void {
  const y = COUPLER_Y;
  const ring = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map((p): [number, number] => [e * (face + p[0]), e * p[1]]);
  const P = (a: number, h: number, u: number): Vec3 => [e * a, h, -e * u];
  m.scope(e > 0 ? "front coupler" : "rear coupler", () => {
    // the striker round the shank, as an open frame
    endBlock(m, "underframe", e, xf - 0.3, xf + 0.05, y + 0.105, y + 0.165, -0.24, 0.24);
    endBlock(m, "underframe", e, xf - 0.3, xf + 0.04, y - 0.2, y - 0.12, -0.24, 0.24);
    for (const u of [-0.24, 0.17]) endBlock(m, "underframe", e, xf - 0.3, xf + 0.045, y - 0.12, y + 0.105, u, u + 0.07);
    endBlock(m, "knuckle", e, xf - 0.5, face - 0.28, y - 0.08, y + 0.07, -0.08, 0.08);
    // the head, its guard arm and the knuckle
    upright(m, "knuckle", ring([[-0.32, -0.1], [-0.17, -0.18], [-0.06, -0.15], [-0.06, 0.08], [-0.18, 0.13], [-0.32, 0.1]]), y - 0.14, y + 0.15);
    upright(m, "knuckle", ring([[-0.17, -0.18], [-0.03, -0.24], [-0.005, -0.2], [-0.06, -0.15]]), y - 0.13, y + 0.14);
    upright(m, "coupler", ring([[-0.18, 0.13], [-0.06, 0.05], [-0.015, 0.06], [0, 0.11], [-0.02, 0.18], [-0.09, 0.22], [-0.17, 0.2]]), y - 0.17, y + 0.17);
    // the uncoupling lever along the end, its handle hanging at the corner on the left
    const a = xf + 0.1, h = sill - 0.05;
    m.rod("rail", P(a, h - 0.3, -1.3), P(a, h, -1.3), 0.016, 6);
    m.rod("rail", P(a, h, -1.3), P(a, h, -0.9), 0.016, 6);
    m.rod("rail", P(a, h, -0.9), P(a, y + 0.17, -0.34), 0.016, 6);
    m.rod("rail", P(a, y + 0.17, -0.34), P(face - 0.2, y + 0.17, 0), 0.016, 6);
    endBlock(m, "wgDark", e, xf - 0.01, a + 0.02, h - 0.03, sill + 0.04, -1.13, -1.08);
    // the air hose with its cock
    m.rod("wgDark", P(xf - 0.02, y - 0.04, 0.42), P(a + 0.06, y - 0.1, 0.42), 0.03, 6);
    m.rod("wgDark", P(a + 0.06, y - 0.1, 0.42), P(a + 0.1, y - 0.42, 0.36), 0.026, 6);
    m.rod("steel", P(a + 0.1, y - 0.42, 0.36), P(a + 0.13, y - 0.52, 0.33), 0.034, 6);
  });
}

/** The hand brake on end e at xf: the wheel u to the left as seen from ahead (negative), the gearbox behind it, the chain and the rod down the end. */
export function brakeWheel(m: MeshBuilder, e: number, xf: number, u: number, y: number, foot: number): void {
  m.scope("hand brake", () => {
    const z = -e * u;
    const along = (a: number, b: number): [number, number] => (e > 0 ? [xf + a, xf + b] : [-xf - b, -xf - a]);
    const drum = (mat: string, n: number, r: number, a: number, b: number): void => {
      const q = ngon(n, r, 0, z, y), x = along(a, b);
      m.sweep(mat, "x", q, x[0], q, x[1]);
    };
    drum("wgBody", 12, 0.16, 0, 0.13);
    drum("wgDark", 8, 0.05, 0.13, 0.22);
    m.tube("wgWorn", "x", z, y, 0.21, 0.165, ...along(0.17, 0.21), 14);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3, x = e * (xf + 0.19);
      m.rod("wgWorn", [x, y, z], [x, y + Math.sin(a) * 0.18, z + Math.cos(a) * 0.18], 0.02, 5, false);
    }
    const mid = y - 0.95;
    m.rod("wgDark", [e * (xf + 0.1), y - 0.1, z], [e * (xf + 0.07), mid, z], 0.022, 5);
    m.rod("wgWorn", [e * (xf + 0.07), mid, z], [e * (xf + 0.05), foot, z], 0.014, 5);
    endBlock(m, "wgDark", e, xf, xf + 0.09, foot + 0.14, foot + 0.18, u - 0.05, u + 0.05);
  });
}

/** A side ladder on side s: flat rails from y0 to y1 held off the sheet by brackets at the heights `fix`, `n` rungs between them. */
export function ladder(m: MeshBuilder, s: number, u0: number, u1: number, y0: number, y1: number, n: number, zw: number, zOut: number, fix: readonly number[]): void {
  m.scope("ladder", () => {
    for (const u of [u0, u1]) {
      sideBlock(m, "wgEdge", s, u - 0.028, u + 0.028, y0, y1, zOut - 0.025, zOut);
      for (const y of fix) sideBlock(m, "wgDark", s, u - 0.03, u + 0.03, y - 0.03, y + 0.03, zw - 0.01, zOut - 0.025);
    }
    for (let i = 0; i < n; i++) {
      const y = y0 + 0.03 + ((y1 - y0 - 0.06) * i) / (n - 1);
      m.rod("wgWorn", [s * (u0 + 0.02), y, s * (zOut - 0.012)], [s * (u1 - 0.02), y, s * (zOut - 0.012)], 0.016, 6, false);
    }
  });
}

/** The step of its own under the sill below the ladder: two straps from the sill down to y0 and its treads. */
export function sillStep(m: MeshBuilder, s: number, u0: number, u1: number, y0: number, sill: number, zw: number): void {
  m.scope("sill step", () => {
    for (const u of [u0, u1]) sideBlock(m, "wgEdge", s, u - 0.025, u + 0.025, y0, sill + 0.06, zw + 0.001, zw + 0.03);
    for (const y of [y0 + 0.005, (y0 + sill) / 2]) sideBlock(m, "wgWorn", s, u0 + 0.025, u1 - 0.025, y, y + 0.03, zw - 0.06, zw + 0.028);
  });
}

/** A convex (z, y) ring at x as triangles. */
function fan(ring: Ring, x: number): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) for (const p of [ring[0]!, ring[i]!, ring[i + 1]!]) out.push([x, p[1], p[0]]);
  return out;
}

/** The underframe, its bolsters from `sill` up: the centre sill, the bolsters over the bogies, cross bearers and the brake gear hung between the bogies. */
export function underframe(m: MeshBuilder, half: number, hw: number, floor: number, centre: number, y0: number, sill: number): void {
  m.scope("underframe", () => {
    const top = floor - 0.05;
    block(m, "underframe", -half, half, 0.75, top, -0.2, 0.2);
    for (const e of [-1, 1]) {
      sideBlock(m, "underframe", 1, e * centre - 0.25, e * centre + 0.25, sill, top - 0.01, -hw + 0.06, hw - 0.06);
      for (const s of [-1, 1]) if (sill > 0.9) sideBlock(m, "underframe", s, e * centre - 0.14, e * centre + 0.14, 0.76, sill, 0.5, 0.8);
      endBlock(m, "underframe", e, half - 0.2, half, sill, top - 0.01, -hw + 0.06, hw - 0.06);
    }
    for (const k of [-0.62, -0.2, 0.2, 0.62]) block(m, "underframe", k * centre - 0.07, k * centre + 0.07, y0 + 0.06, top - 0.01, -hw + 0.06, hw - 0.06);
  });
  m.scope("brake gear", () => {
    const tank = (z: number, y: number, r: number, x0: number, x1: number): void => {
      const q = ngon(10, r, Math.PI / 10, z, y), cap = ngon(10, r * 0.72, Math.PI / 10, z, y);
      const ends: Array<[Ring, number]> = [[cap, x0 - 0.05], [q, x0], [q, x1], [cap, x1 + 0.05]];
      for (let i = 0; i < 3; i++) m.sweep("brake", "x", ends[i]![0], ends[i]![1], ends[i + 1]![0], ends[i + 1]![1], false);
      for (const i of [0, 3]) m.facets("brake", fan(cap, ends[i]![1]), [i === 0 ? -1 : 1, 0, 0]);
      // the straps that hold it to the floor
      for (const x of [x0 + 0.1, x1 - 0.1]) block(m, "underframe", x - 0.025, x + 0.025, y, floor - 0.06, z - r - 0.015, z + r + 0.015);
    };
    // the air reservoirs and the distributing valve towards side +Z, the brake cylinder towards -Z
    tank(0.78, 0.66, 0.17, -2.62, -2.08);
    tank(0.78, 0.68, 0.14, -1.9, -1.4);
    block(m, "brake", -1.12, -0.9, 0.56, floor - 0.07, 0.66, 0.88);
    m.sweep("brake", "x", ngon(8, 0.07, 0, 0.77, 0.62), -0.9, ngon(8, 0.05, 0, 0.77, 0.62), -0.76);
    tank(-0.72, 0.64, 0.19, 0.5, 1.05);
    // the cylinder's push rod, the lever across the sill and the rods to both bogies
    m.rod("brake", [0.45, 0.64, -0.72], [-0.1, 0.64, -0.72], 0.028, 6);
    block(m, "brake", -0.16, -0.09, 0.6, 0.64, -0.8, 0.34);
    const reach = centre - 0.9;
    m.rod("brake", [-0.12, 0.58, -0.3], [-reach, 0.5, -0.25], 0.02, 6);
    m.rod("brake", [-0.12, 0.58, 0.28], [reach, 0.5, 0.25], 0.02, 6);
    // the train pipe
    m.rod("brake", [-half + 0.1, 0.72, 0.3], [half - 0.1, 0.72, 0.3], 0.025, 6);
  });
}
