// What the OBB 1110 (atObb1110.ts) stands on and carries on its roof, measured with the same cameras as the body
// (atObb1110Body.ts). Metres over the rail and from the middle; both bogies are mirrored about the middle:
//
// - three axles a bogie at 2.25, 4.30 and 6.35 on 1,300 mm wheels, in an outside frame: round cast axle boxes, the outer
//   one with the generator's big drum and its bracket; between the axles the gabled leaf springs on their hangers, over
//   each the ribbed pillar that takes the body's weight at a pad on the skirt's foot; a third pad over the middle axle
//   with the damper beside it; the brake's rod and cylinder at the inner end; the sand box behind the cab's steps;
// - the equipment cupboard between the bogies (-0.90 to 0.87) with its hinge bar;
// - the head: buffer discs of 0.50 m close to the apron on short fat stocks, the screw coupling, one hose at the viewer's
//   left and two at the right, the heating cable's loop under the right buffer;
// - the roof as built: diamond pantographs at 4.45 on dished insulators and the line along the left side; the 1110.500's:
//   a resistor hood over each cab, a wire mesh in its sloping front and louvres in its sides, and single arms inside them.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { boss } from "./cd130Body.ts";
import { singleArm, sweepZ } from "./czElectricKit.ts";
import { liftable } from "./liftable.ts";
import { block, side } from "./vehicleParts.ts";
import { HOOD, NOSE, Y0, cone, disc, nub, roofAt } from "./atObb1110Body.ts";

type Pt = readonly [number, number];

export const AXLES: readonly number[] = [6.35, 4.3, 2.25];
export const WHEEL_R = 0.65;
/** Half the length over the buffers (17.86 m). */
export const HALF = 8.93;
export const BUFFER = { y: 1.05, z: 0.875, r: 0.25 } as const;

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** One bogie, the one at end e, every x given as the distance from the locomotive's middle. */
function bogie(m: MeshBuilder, e: number): void {
  // eighteen sides from 0 degrees on: the wheel stands on a flat
  const r = WHEEL_R, N = 18, ay = r * Math.cos(Math.PI / N);
  const X = (x: number): number => e * x;
  const box = (mat: string, x0: number, x1: number, y0: number, y1: number, z: [number, number]): void => block(m, mat, ...pair(e, x0, x1), y0, y1, ...z);
  const lug = (mat: string, x0: number, x1: number, y0: number, y1: number, s: number, z0: number, z1: number, under = false): void => nub(m, mat, ...pair(e, x0, x1), y0, y1, s, z0, z1, under);
  const poly = (mat: string, q: ReadonlyArray<Pt>, z: [number, number]): void => sweepZ(m, mat, q.map((p): [number, number] => [e * p[0], p[1]]), z);
  const bar = (mat: string, a: Vec3, b: Vec3, rr: number, n: number, ends = true): void => m.rod(mat, [e * a[0], a[1], a[2]], [e * b[0], b[1], b[2]], rr, n, ends);
  for (const ax of AXLES)
    m.scope("wheelset", () => {
      const x = X(ax), axle = ngon(6, 0.09, 0, x, ay);
      m.sweep("wheel", "z", axle, -0.68, axle, 0.68, false);
      for (const s of [-1, 1]) {
        const w = ngon(N, r, 0, x, ay), zz = side(s, 0.665, 0.8);
        m.sweep("steel", "z", w, zz[0], w, zz[1]);
        boss(m, "wheel", "z", ngon(12, 0.55, 0, x, ay), s * 0.79, s * 0.81);
      }
    });
  m.scope("axle boxes", () => {
    for (const ax of AXLES) for (const s of [-1, 1]) {
      const x = X(ax), g = (q: number): Ring => ngon(10, q, Math.PI / 10, x, ay), outer = ax > 6;
      // the cast housing with its arms to the spring hangers, the round cover
      poly("bogie", [[ax - 0.42, 0.5], [ax - 0.24, 0.4], [ax + 0.24, 0.4], [ax + 0.42, 0.5], [ax + 0.42, 0.68], [ax + 0.26, 0.9], [ax - 0.26, 0.9], [ax - 0.42, 0.68]], side(s, 1.0, 1.16));
      boss(m, "boxCover", "z", g(outer ? 0.2 : 0.23), s * 1.155, s * (outer ? 1.36 : 1.25));
      boss(m, outer ? "drum" : "boxCover", "z", g(outer ? 0.13 : 0.12), s * (outer ? 1.355 : 1.245), s * (outer ? 1.41 : 1.3));
      if (outer) {
        // the bracket over the drum and its foot
        lug("boxCover", ax - 0.19, ax + 0.33, 0.845, 0.91, s, 1.1, 1.38, true);
        lug("boxCover", ax - 0.15, ax + 0.3, 0.33, 0.4, s, 1.1, 1.36, true);
      } else for (const a of [0.6, 3.74]) {
        const cx = x + 0.19 * Math.cos(a), cy = ay + 0.19 * Math.sin(a);
        nub(m, "boxCover", cx - 0.025, cx + 0.025, cy - 0.025, cy + 0.025, s, 1.24, 1.272);
      }
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.9, 1.01);
      poly("bogie", [[1.4, 0.72], [7.2, 0.72], [7.2, 0.9], [6.9, 0.98], [1.4, 0.98]], z);
      for (const w of [[2.72, 3.83], [4.77, 5.88]] as const) poly("bogie", [[w[0] - 0.02, 0.72], [w[0] + 0.14, 0.42], [w[1] - 0.14, 0.42], [w[1] + 0.02, 0.72]], z);
      box("bogie", 1.4, 1.58, 0.42, 0.72, z);
      box("bogie", 7.02, 7.2, 0.42, 0.72, z);
    }
    for (const x of [1.48, 7.1]) box("bogie", x - 0.06, x + 0.06, 0.5, 0.9, [-0.95, 0.95]);
    for (const x of [3.05, 3.55, 5.1]) box("underframe", x - 0.3, x + 0.3, 0.26, 0.9, [-0.63, 0.63]);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right gear" : "left gear", () => {
    m.scope("springs", () => {
      for (const c of [3.28, 5.32]) {
        // leaves stepped up to the middle, the longest lowest, in the buckle
        for (let i = 0; i < 5; i++) {
          const h = 0.58 * (1 - i * 0.17), y = 0.47 + i * 0.05, up = 0.05 * (1 - i * 0.17);
          const a = X(c - h), b = X(c), d = X(c + h), mat = i % 2 ? "leafDark" : "leaf", z1 = s * (1.25 - (i % 2) * 0.012), z0 = s * 1.06, t = 0.044;
          m.facets(mat, [[a, y, z1], [b, y + up, z1], [b, y + up + t, z1], [a, y, z1], [b, y + up + t, z1], [a, y + t, z1], [b, y + up, z1], [d, y, z1], [d, y + t, z1], [b, y + up, z1], [d, y + t, z1], [b, y + up + t, z1]], [0, 0, s]);
          m.facets(mat, [[a, y + t, z0], [b, y + up + t, z0], [b, y + up + t, z1], [a, y + t, z0], [b, y + up + t, z1], [a, y + t, z1], [b, y + up + t, z0], [d, y + t, z0], [d, y + t, z1], [b, y + up + t, z0], [d, y + t, z1], [b, y + up + t, z1]], [0, 1, 0]);
          if (i === 0) m.facets(mat, [[a, y, z0], [b, y + up, z0], [b, y + up, z1], [a, y, z0], [b, y + up, z1], [a, y, z1], [b, y + up, z0], [d, y, z0], [d, y, z1], [b, y + up, z0], [d, y, z1], [b, y + up, z1]], [0, -1, 0]);
          for (const q of [[a, Math.sign(a - b)], [d, Math.sign(d - b)]] as const) m.facets(mat, [[q[0], y, z0], [q[0], y, z1], [q[0], y + t, z1], [q[0], y, z0], [q[0], y + t, z1], [q[0], y + t, z0]], [q[1], 0, 0]);
        }
        lug("bogie", c - 0.09, c + 0.09, 0.5, 0.84, s, 1.04, 1.29, true);
        // the hangers at its ends with their nuts
        for (const k of [-1, 1]) {
          const x = c + k * 0.53;
          box("boxCover", x - 0.07, x + 0.07, 0.4, 0.47, side(s, 1.05, 1.3));
          lug("bogie", x - 0.045, x + 0.045, 0.53, 0.66, s, 1.05, 1.28);
          bar("bogie", [x, 0.2, s * 1.2], [x, 0.76, s * 1.2], 0.028, 4, false);
        }
        // the pillar to the body's pad: two plates and the ribs between them
        for (const y of [0.72, 0.915]) lug("boxCover", c - 0.17, c + 0.17, y, y + 0.045, s, 1.12, 1.45, true);
        for (const d of [-0.11, 0, 0.11]) bar("boxCover", [c + d, 0.765, s * 1.4], [c + d, 0.915, s * 1.4], 0.03, 3, false);
        box("bogie", c - 0.08, c + 0.08, 0.765, 0.915, side(s, 1.14, 1.34));
      }
    });
    m.scope("damper", () => {
      // the bracket over the middle axle, the cylinder lying beside it, the brake's rod to its cylinder inside
      poly("bogie", [[4.14, 0.98], [4.52, 0.98], [4.4, 0.72], [4.26, 0.72]], side(s, 1.01, 1.36));
      const g = ngon(8, 0.075, Math.PI / 8, s * 1.33, 0.86);
      m.sweep("drum", "x", g, X(3.62), g, X(4.2));
      box("boxCover", 3.52, 3.64, 0.77, 0.95, side(s, 1.24, 1.42));
      bar("boxCover", [1.34, 0.86, s * 1.2], [1.95, 0.64, s * 1.24], 0.045, 6);
      bar("boxCover", [1.9, 0.66, s * 1.24], [2.05, 0.6, s * 1.25], 0.085, 7);
    });
    m.scope("brakes", () => {
      for (const x of [7.07, 1.53]) {
        poly("leafDark", [[x - 0.05, 0.3], [x + 0.05, 0.3], [x + 0.06, 0.66], [x - 0.02, 0.66]], side(s, 0.67, 0.79));
      }
    });
    m.scope("sand box", () => {
      box("boxCover", 7.16, 7.42, 0.5, 0.86, side(s, 0.98, 1.3));
      poly("bogie", [[7.18, 0.5], [7.4, 0.5], [7.32, 0.38], [7.24, 0.38]], side(s, 1.02, 1.26));
      bar("bogie", [7.28, 0.4, s * 1.12], [7.12, 0.12, s * 0.78], 0.025, 5);
      poly("bogie", [[7.34, 0.14], [7.46, 0.14], [7.5, 0.5], [7.36, 0.5]], side(s, 0.69, 0.84));
    });
  });
}

function head(m: MeshBuilder, e: number, round: boolean): void {
  const { y, z: bz, r } = BUFFER;
  // the viewer's right is -z at the front
  const Z = (lat: number): number => -e * lat;
  const P = (x: number, h: number, lat: number): Vec3 => [e * x, h, Z(lat)];
  m.scope("buffers", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const z = s * bz, g = (q: number, n: number): Ring => ngon(n, q, Math.PI / n, z, y), K = 16;
      // the base plate with its bolts, the short fat stock, the disc with its rim turned in
      block(m, "ring", ...pair(e, 8.16, 8.38), y - 0.2, y + 0.19, z - 0.2, z + 0.2);
      for (const a of [-0.155, 0.155]) for (const b of [0.14]) block(m, "boxCover", ...pair(e, 8.375, 8.4), y + b - 0.025, y + b + 0.025, z + a - 0.025, z + a + 0.025);
      m.sweep("stock", "x", g(0.145, 12), e * 8.375, g(0.135, 12), e * 8.7, false);
      m.sweep("stock", "x", g(0.16, 12), e * 8.64, g(0.16, 12), e * 8.7);
      m.sweep("plunger", "x", g(0.11, 10), e * 8.7, g(0.12, 10), e * (HALF - 0.05), false);
      m.sweep("buffer", "x", g(r - 0.02, K), e * (HALF - 0.055), g(r, K), e * (HALF - 0.035), false);
      cone(m, "buffer", e, z, y, r, HALF - 0.035, y, r, HALF - 0.012, K);
      cone(m, "bufferFace", e, z, y, r, HALF - 0.012, y, r - 0.02, HALF, K);
      disc(m, "bufferFace", e, z, y, r - 0.02, HALF, K);
      const back = g(r - 0.02, K), q = back.slice(2).flatMap((p, i): Vec3[] => [back[0]!, back[i + 1]!, p].map((u): Vec3 => [e * (HALF - 0.055), u[1]!, u[0]!]));
      m.facets("buffer", q, [-e, 0, 0]);
      // the grip under the stock
      m.rod("boxCover", [e * 8.36, 0.9, z - s * 0.17], [e * 8.44, 0.77, z - s * 0.12], 0.014, 4, false);
      m.rod("boxCover", [e * 8.44, 0.77, z - s * 0.12], [e * 8.44, 0.77, z + s * 0.12], 0.014, 4);
    });
  });
  m.scope("coupling", () => {
    block(m, "ring", ...pair(e, 8.36, NOSE + 0.035), 0.9, 1.16, -0.19, 0.19);
    m.rod("plunger", P(8.42, 1.03, 0), P(8.66, 1.03, 0), 0.048, 6);
    m.rod("plunger", P(8.64, 1.02, 0), P(8.74, 1.13, 0), 0.042, 6);
    for (const k of [-0.07, 0.07]) { m.rod("plunger", P(8.6, 0.99, k), P(8.63, 0.74, k), 0.022, 4, false); m.rod("plunger", P(8.63, 0.74, k), P(8.65, 0.44, k * 0.6), 0.02, 4); }
    m.rod("plunger", P(8.63, 0.74, -0.13), P(8.63, 0.74, 0.13), 0.034, 6);
    m.rod("plunger", P(8.63, 0.74, -0.12), P(8.64, 0.4, -0.15), 0.016, 4, false);
    m.prism("plunger", ngon(6, 0.045, 0, e * 8.64, Z(-0.15)), 0.33, 0.42);
    m.rod("plunger", P(8.65, 0.44, -0.05), P(8.65, 0.44, 0.05), 0.024, 5);
  });
  m.scope("hoses", () => {
    // one at the viewer's left, two at the right; red on the brake pipe, yellow on the main reservoir's
    for (const [lat, mat] of [[-0.36, "red"], [0.36, "red"], [0.52, "yellow"]] as const) {
      const k = Math.sign(lat), q = ([[8.36, 0.93, 0], [8.5, 0.95, 0], [8.58, 0.83, 0.03], [8.6, 0.64, 0.05], [8.55, 0.48, 0.0]] as const).map((p): Vec3 => P(p[0], p[1], lat + k * p[2]));
      for (let i = 1; i < q.length; i++) m.rod(i === 1 ? "boxCover" : "rubber", q[i - 1]!, q[i]!, i === 1 ? 0.036 : 0.026, 4, i === q.length - 1);
      m.rod(mat, q[4]!, P(8.53, 0.41, lat), 0.036, 5);
      m.rod(mat, P(8.46, 0.95, lat - 0.02), P(8.48, 1.1, lat - 0.035), 0.012, 4);
    }
    // the heating: its socket in the apron at the left, the cable's loop from the box at the right
    block(m, "ring", ...pair(e, 8.24, 8.35), 0.64, 0.83, ...pair(Math.sign(Z(-1)), 0.72, 0.96));
    m.rod("boxCover", P(8.34, 0.75, -0.84), P(8.41, 0.72, -0.84), 0.035, 6);
    m.rod("red", P(8.4, 0.72, -0.84), P(8.42, 0.63, -0.82), 0.018, 4);
    const q = ([[8.3, 0.78, 0.72], [8.42, 0.7, 0.72], [8.48, 0.5, 0.78], [8.5, 0.36, 0.92], [8.48, 0.34, 1.04], [8.4, 0.44, 1.12], [8.28, 0.72, 1.14], [8.2, 0.86, 1.12]] as const).map((p): Vec3 => P(p[0], p[1], p[2]));
    for (let i = 1; i < q.length; i++) m.rod("rubber", q[i - 1]!, q[i]!, 0.021, 4, false);
  });
  if (round) m.scope("shunter's step", () => {
    // the bright tread under the right buffer and the signal bracket's post (1110.21)
    block(m, "drum", ...pair(e, 8.14, 8.46), 0.4, 0.425, ...pair(Math.sign(Z(1)), 0.72, 1.12));
    for (const lat of [0.76, 1.08]) m.rod("skirt", P(8.18, 0.41, lat), P(8.18, 0.62, lat), 0.016, 4, false);
    block(m, "ring", ...pair(e, NOSE - 0.11, NOSE + 0.015), 1.16, 1.4, ...pair(Math.sign(Z(1)), 0.5, 0.58));
  });
}

/** Everything under the body; the bogies turn, the heads, the pads and the cupboard stay with the body. */
export function obb1110Gear(m: MeshBuilder, round: boolean): void {
  m.scope("bogies", () => {
    m.scope("rear bogie", () => m.bogie(() => bogie(m, -1)));
    m.scope("front bogie", () => m.bogie(() => bogie(m, 1)));
  });
  m.scope("underframe", () => {
    block(m, "underframe", -7.3, 7.3, 1.0, Y0 - 0.004, -1.38, 1.38);
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      // the pads on the skirt's foot, a strap bent over each
      for (const c of [3.28, 4.33, 5.32]) {
        nub(m, "boxCover", ...pair(e, c - 0.22, c + 0.22), 0.985, 1.085, s, 1.3, 1.535);
        m.facets("underframe", [[c - 0.22, 1.3], [c + 0.22, 1.3], [c + 0.22, 1.535], [c - 0.22, 1.3], [c + 0.22, 1.535], [c - 0.22, 1.535]].map((q): Vec3 => [e * q[0]!, 0.985, s * q[1]!]), [0, -1, 0]);
        const S: Vec3[] = [], Q = (x: number, y: number): Vec3 => [e * (c + x), y, s * 1.497];
        for (const q of [[-0.175, 1.085, -0.15, 1.085, -0.13, 1.16, -0.155, 1.16], [0.175, 1.085, 0.15, 1.085, 0.13, 1.16, 0.155, 1.16], [-0.13, 1.142, 0.13, 1.142, 0.13, 1.16, -0.13, 1.16]] as const) { const g = [0, 2, 4, 6].map((i) => Q(q[i]!, q[i + 1]!)); S.push(g[0]!, g[1]!, g[2]!, g[0]!, g[2]!, g[3]!); }
        m.facets("drum", S, [0, 0, s]);
      }
      m.scope(e > 0 ? "front steps" : "rear steps", () => {
        // the ladder of two treads under the cab's door (1110 023, 529)
        for (const x of [6.93, 7.35]) m.rod("step", [e * x, 0.47, s * 1.43], [e * x, Y0 + 0.004, s * 1.43], 0.018, 4);
        for (const y of [0.48, 0.84]) block(m, "step", ...pair(e, 6.92, 7.36), y, y + 0.022, ...side(s, 1.27, 1.47));
      });
    }
  });
  m.scope("equipment cupboard", () => {
    block(m, "equipment", -0.9, 0.87, 0.46, 1.0, -1.38, 1.38);
    block(m, "underframe", -0.45, 1.25, 0.26, 0.46, -1.02, 1.02);
    for (const s of [-1, 1]) {
      // the door's frame, its hinge bar on three straps, the lip at its foot
      for (const q of [[-0.904, -0.865, 0.46, 1.03], [0.835, 0.874, 0.46, 1.03], [-0.908, 0.878, 0.44, 0.475]] as const) nub(m, "boxCover", q[0], q[1], q[2], q[3], s, 1.378, 1.42, true);
      m.rod("boxCover", [-0.78, 0.9, s * 1.41], [0.75, 0.9, s * 1.41], 0.014, 4);
      for (const x of [-0.72, -0.02, 0.68]) nub(m, "boxCover", x - 0.025, x + 0.025, 0.8, 1.02, s, 1.378, 1.402);
      block(m, "equipment", 1.0, 1.22, 0.62, 1.0, ...side(s, 1.05, 1.36));
    }
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front head" : "rear head", () => head(m, e, round));
}

// --- the roof's equipment --------------------------------------------------------------------------------

export const PANTO = 4.45;
/** The single arms' base between the resistor hood and the middle one. */
export const PANTO_ARM = 3.3;
const BASE = 4.4, FOOT = 0.32, ARM = 1.42, FOLD = 0.14;

/** A dished post insulator: a skirted foot, a narrow neck, a cap. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  const h = y1 - y0, K = 8, g = (r: number): Ring => ngon(K, r, 0, x, z);
  m.loft("insulator", g(0.14), y0, g(0.125), y0 + 0.03, false);
  m.loft("insulator", g(0.125), y0 + 0.03, g(0.06), y0 + h * 0.45, false);
  m.cap("insulatorDark", g(0.1), y0 + h * 0.55, false);
  m.loft("insulator", g(0.1), y0 + h * 0.55, g(0.045), y1, true);
}

/** The diamond: round knee shafts, lower arms in tubes, thin upper arms, the head of two strips with long horns. */
function diamond(m: MeshBuilder, xc: number, lift: number): void {
  const mat = "pantograph", h = FOLD + (RAIL_COLLECTOR_TOP - 0.05 - BASE - FOLD) * lift, top = BASE + h;
  const w = FOOT + Math.sqrt(ARM * ARM - (h / 2) * (h / 2)), ky = BASE + h / 2;
  m.scope("arms", () => {
    for (const k of [-1, 1]) {
      const foot = xc + k * FOOT, knee = xc + k * w;
      m.rod(mat, [knee, ky, -0.66], [knee, ky, 0.66], 0.03, 5);
      for (const s of [-1, 1]) {
        m.rod(mat, [foot, BASE, s * 0.48], [knee, ky, s * 0.6], 0.036, 5, false);
        m.rod(mat, [knee, ky, s * 0.56], [foot, top, s * 0.36], 0.02, 4, false);
      }
      m.rod(mat, [knee, ky, -k * 0.54], [foot, top, k * 0.32], 0.014, 3, false);
      m.rod(mat, [foot, top, -0.42], [foot, top, 0.42], 0.024, 4);
    }
  });
  m.scope("head", () => {
    for (const s of [-1, 1]) block(m, mat, xc - FOOT, xc + FOOT, top - 0.03, top - 0.002, ...side(s, 0.33, 0.39));
    for (const d of [-0.16, 0.16]) {
      block(m, "carbon", xc + d - 0.03, xc + d + 0.03, top - 0.001, top + 0.05, -0.6, 0.6);
      for (const s of [-1, 1]) {
        m.rod(mat, [xc + d, top + 0.02, s * 0.59], [xc + d, top - 0.03, s * 0.8], 0.02, 4, false);
        m.rod(mat, [xc + d, top - 0.03, s * 0.8], [xc + d * 0.95, top - 0.13, s * 0.96], 0.018, 4);
      }
    }
  });
}

function diamondBase(m: MeshBuilder, xc: number): void {
  m.scope("insulators", () => { for (const d of [-0.62, 0.62]) for (const z of [-0.56, 0.56]) post(m, xc + d, z, roofAt(z) - 0.03, BASE - 0.085); });
  m.scope("base", () => {
    for (const z of [-0.56, 0.56]) block(m, "pantograph", xc - 0.74, xc + 0.74, BASE - 0.09, BASE - 0.045, z - 0.035, z + 0.035);
    for (const d of [-FOOT, FOOT]) {
      m.rod("pantograph", [xc + d, BASE, -0.6], [xc + d, BASE, 0.6], 0.048, 6);
      block(m, "pantograph", xc + d - 0.045, xc + d + 0.045, BASE - 0.1, BASE - 0.05, -0.53, 0.53);
    }
    for (const z of [-0.2, 0.2]) m.rod("pantograph", [xc - 0.85, BASE - 0.03, z], [xc + 0.85, BASE - 0.03, z], 0.042, 6);
  });
}

/** A line of rods through points. */
function wire(m: MeshBuilder, q: readonly Vec3[], r: number, n = 4): void {
  for (let i = 1; i < q.length; i++) m.rod("copper", q[i - 1]!, q[i]!, r, n, i === 1 || i === q.length - 1);
}

/** As built: the diamonds, the line along the left of the roof and over the middle hood. */
function roofAsBuilt(m: MeshBuilder): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
    diamondBase(m, e * PANTO);
    if (e < 0) liftable(m, "pantograph", (mm, lift) => diamond(mm, -PANTO, lift));
    else diamond(m, PANTO, 0);
  });
  m.scope("high voltage line", () => {
    const z = -0.92, y = 4.3;
    for (const x of [5.45, 4.0, 2.6, -2.6, -3.9, -5.2]) post(m, x, z, roofAt(z) - 0.02, y - 0.015);
    for (const x of [-0.72, 0.72]) post(m, x, -0.5, HOOD.top - 0.005, 4.6);
    wire(m, [[5.55, y, z], [2.6, y, z], [1.3, 4.6, -0.62], [0.72, 4.615, -0.5], [-0.72, 4.615, -0.5], [-1.3, 4.6, -0.62], [-2.6, y, z], [-5.3, y, z]], 0.017);
    for (const e of [-1, 1]) wire(m, [[e * 3.95, y, z], [e * 3.83, BASE - 0.06, -0.56]], 0.015);
  });
}

/** The resistor hood over cab e: louvred sides, a sheet of wire mesh in the sloping front. */
function resistors(m: MeshBuilder, e: number): void {
  const B = 3.95, T = 4.59, x0 = 4.72, x1 = 6.62, t1 = 6.27, zb = 0.97, zt = 0.78;
  const P = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
  const q = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const zAt = (y: number): number => zb + ((zt - zb) * (y - B)) / (T - B), xAt = (y: number): number => x1 + ((t1 - x1) * (y - B)) / (T - B);
  m.scope("casing", () => {
    q("hood", P(x0, T, -zt), P(t1, T, -zt), P(t1, T, zt), P(x0, T, zt), [0, 1, 0]);
    q("hood", P(x1, B, -zb), P(x1, B, zb), P(t1, T, zt), P(t1, T, -zt), [e, 0.5, 0]);
    q("hoodDark", P(x0, B, -zb), P(x0, B, zb), P(x0, T, zt), P(x0, T, -zt), [-e, 0, 0]);
    for (const s of [-1, 1]) q("hood", P(x0, B, s * zb), P(x1, B, s * zb), P(t1, T, s * zt), P(x0, T, s * zt), [0, 0.3, s]);
  });
  m.scope("louvres", () => {
    for (const s of [-1, 1]) {
      const S = (x: number, y: number, d: number): Vec3 => P(x, y, s * (zAt(y) + d)), y0 = B + 0.07, y1 = T - 0.03, N = 13, a0 = x0 + 0.03;
      q("hoodDark", S(a0, y0, 0.004), S(5.86, y0, 0.004), S(6.08, y1, 0.004), S(a0, y1, 0.004), [0, 0, s]);
      for (let i = 0; i < N; i++) {
        // upright slats, each a sheet turned out to the front
        const k = (i + 0.5) / N, a = a0 + (5.84 - a0) * k, b = a0 + (6.06 - a0) * k;
        q("slatDark", S(a - 0.03, y0 + 0.01, 0.008), S(a + 0.03, y0 + 0.01, 0.028), S(b + 0.03, y1 - 0.01, 0.028), S(b - 0.03, y1 - 0.01, 0.008), [0, 0, s]);
      }
      // the small grating beside the front edge
      q("hoodDark", S(6.08, y0 + 0.06, 0.004), S(6.36, y0 + 0.06, 0.004), S(6.21, y1 - 0.06, 0.004), S(6.13, y1 - 0.06, 0.004), [0, 0, s]);
      for (const y of [4.16, 4.24, 4.32, 4.4]) q("hood", S(6.07, y, 0.01), S(6.35, y, 0.01), S(6.35, y + 0.025, 0.01), S(6.07, y + 0.025, 0.01), [0, 0, s]);
    }
  });
  m.scope("mesh", () => {
    const F = (z: number, y: number, d: number): Vec3 => P(xAt(y) + d, y, z), y0 = B + 0.09, y1 = T - 0.045, h = y1 - y0, zw = 0.61;
    q("hoodDark", F(-zw, y0, 0.004), F(zw, y0, 0.004), F(zw, y1, 0.004), F(-zw, y1, 0.004), [e, 0, 0]);
    // the wires cross in two layers, each cut at the frame
    for (const k of [-1, 1]) for (let i = -2; i <= 11; i++) {
      const c = -zw + (i * 2 * zw) / 10, w = 0.011, lo = Math.max(0, (-zw - c) / (0.45 * h)), hi = Math.min(1, (zw - c) / (0.45 * h));
      if (hi - lo < 0.05) continue;
      const A = (t: number, dz: number): Vec3 => F(k * Math.max(-zw, Math.min(zw, c + 0.45 * h * t + dz)), y0 + h * t, k > 0 ? 0.008 : 0.012);
      q("hood", A(lo, -w), A(lo, w), A(hi, w), A(hi, -w), [e, 0, 0]);
    }
    for (const s of [-1, 1]) q("hood", F(s * zw, y0 - 0.02, 0.016), F(s * (zw + 0.03), y0 - 0.02, 0.016), F(s * (zw + 0.03), y1 + 0.02, 0.016), F(s * zw, y1 + 0.02, 0.016), [e, 0, 0]);
  });
}

/** The 1110.500: both hoods, the single arms between them and the middle hood, the whistle and the aerial. */
function roofRebuilt(m: MeshBuilder): void {
  for (const e of [-1, 1]) {
    m.scope(e > 0 ? "front resistor hood" : "rear resistor hood", () => resistors(m, e));
    m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
      const xc = e * PANTO_ARM, baseY = 4.27;
      for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) post(m, xc + dx, z, roofAt(z) - 0.03, baseY + 0.002);
      singleArm(m, { xc, roofY: 4.1, baseY, h: e, raised: e < 0, lower: 1.5, upper: 1.28, ownInsulators: true });
    });
    m.scope("whistle", () => {
      const x = e * 6.95, z = e * 0.72, y = roofAt(0.72) - 0.02, g = (r: number): Ring => ngon(6, r, 0, x, z);
      m.prism("brass", g(0.035), y, y + 0.1, false);
      m.loft("brass", g(0.065), y + 0.1, g(0.065), y + 0.2, true);
      m.loft("brass", g(0.05), y + 0.2, g(0.02), y + 0.26, true);
      m.cap("brass", g(0.065), y + 0.1, false);
    });
    m.scope("aerial", () => m.loft("roof", ngon(6, 0.035, 0, e * 7.45, 0.02), 3.98, ngon(6, 0.012, 0, e * 7.45, 0.02), 4.17));
  }
  m.scope("high voltage line", () => {
    const z = -0.3;
    for (const x of [-0.72, 0.72]) post(m, x, z, HOOD.top - 0.005, 4.6);
    wire(m, [[2.66, 4.3, -0.45], [1.75, 4.5, z], [0.72, 4.615, z], [-0.72, 4.615, z], [-1.75, 4.5, z], [-2.66, 4.3, -0.45]], 0.017);
  });
}

export const obb1110RoofGear = (m: MeshBuilder, rebuilt: boolean): void => (rebuilt ? roofRebuilt(m) : roofAsBuilt(m));
