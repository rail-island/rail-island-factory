// What the CSD T 679.0 (csdT679.ts) stands on, measured through the solved cameras of its photographs
// (assets/csd-t679/SOURCES.md, "Measured on photographs"): the grey apron carried round the nose and cut
// back in a slant behind the corner, long rectangular buffer heads and two bowed guard rails; the pairs of
// tapered brackets that hang the body on its rubber springs; Co bogies with a deep frame, round axle box
// covers on trailing arms, an open coil at each end and brake cylinders with long levers; the bevelled tank.
//
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { lerpTable, rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { FOOT } from "./csdT679Body.ts";

/** Half the length over the buffers, the pivots (9.56 m apart), the axles from each pivot. */
export const BUFFERS = 9.0, PIVOT = 4.78, AXLES = [-2.0, 0, 2.0] as const;
/** The brackets' springs along each side, |x|; the tank's ends, x. */
export const HANGERS = [4.117, 5.512] as const;
export const TANK = [-1.612, 1.581] as const;

const span = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const onWall = (s: number, z: number): Place => (x, y, d) => [x, y, s * (z + d)];

/** A round boss on side s from z0 out to z1, its hidden back left out. */
function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, 0, x, y);
  m.sweep(mat, "z", q, s * z0, q, s * z1, false);
  surfaceDecal(m, mat, onWall(s, z1), [0, 0, s], [q], 0);
}

// --- the ends ------------------------------------------------------------------------

/** The apron's face on the centre line, its half width and the slanted edge behind the corner, by height. */
const APRON_X: ReadonlyArray<readonly [number, number]> = [[0.36, 8.55], [1.19, 8.625]];
const APRON_W: ReadonlyArray<readonly [number, number]> = [[0.36, 1.43], [1.19, 1.478]];
const APRON_BACK: ReadonlyArray<readonly [number, number]> = [[0.36, 8.1], [1.02, 7.87], [1.12, 7.76], [1.19, 7.5]];
const APRON_ROWS = [0.36, 1.02, 1.12, FOOT];

/** The apron's plan at height y, `t` inside its skin: [|x|, z] from the centre out to the slanted edge. */
function apronPlan(y: number, t: number): Array<[number, number]> {
  const x0 = lerpTable(APRON_X, y) - t, w = lerpTable(APRON_W, y) - t, a = w - 0.4, bow = 0.17, depth = 0.62 - t;
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= 3; i++) out.push([x0 - (bow * i * i) / 9, (a * i) / 3]);
  // the corner's quarter ellipse at the same angles in every row, cut where the slanted edge runs
  const back = lerpTable(APRON_BACK, y), end = Math.acos(Math.max(0, 1 - (x0 - bow - back) / depth));
  for (let i = 1; i <= 5; i++) { const q = Math.min(end, (Math.PI * i) / 10); out.push([x0 - bow - depth * (1 - Math.cos(q)), a + 0.4 * Math.sin(q)]); }
  out.push([Math.min(back, out[out.length - 1]![0]), out[out.length - 1]![1]]);
  return out;
}
const apronAt = (z: number, y: number): number => {
  const p = apronPlan(y, 0), a = Math.abs(z);
  for (let i = 1; i < p.length; i++) if (a <= p[i]![1]) return p[i - 1]![0] + ((a - p[i - 1]![1]) / Math.max(1e-6, p[i]![1] - p[i - 1]![1])) * (p[i]![0] - p[i - 1]![0]);
  return p[p.length - 1]![0];
};

function apron(m: MeshBuilder, e: number): void {
  const P = (q: readonly [number, number], y: number, s: number): Vec3 => [e * q[0], y, s * q[1]];
  const same = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-6;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets(mat, same(a, b) ? [a, c, d] : same(c, d) ? [a, b, c] : [a, b, c, a, c, d], n);
  for (const s of [-1, 1]) {
    for (let r = 1; r < APRON_ROWS.length; r++) {
      const [y0, y1] = [APRON_ROWS[r - 1]!, APRON_ROWS[r]!];
      for (const t of [0, 0.045]) {
        const lo = apronPlan(y0, t), hi = apronPlan(y1, t);
        for (let i = 1; i < lo.length; i++) {
          const dx = lo[i]![0] - lo[i - 1]![0], dz = lo[i]![1] - lo[i - 1]![1], ux = hi[i]![0] - hi[i - 1]![0], uz = hi[i]![1] - hi[i - 1]![1], k = t ? -1 : 1;
          if (Math.hypot(dx, dz) < 1e-6 && Math.hypot(ux, uz) < 1e-6) continue;
          const [vx, vz] = Math.hypot(dx, dz) < 1e-6 ? [ux, uz] : [dx, dz], l = Math.hypot(vx, vz);
          quad(t ? "under" : "grey", P(lo[i - 1]!, y0, s), P(lo[i]!, y0, s), P(hi[i]!, y1, s), P(hi[i - 1]!, y1, s), [(k * e * vz) / l, 0, (-k * s * vx) / l]);
        }
      }
      const a = apronPlan(y0, 0), b = apronPlan(y1, 0), c = apronPlan(y0, 0.045), d = apronPlan(y1, 0.045), j = a.length - 1;
      quad("grey", P(a[j]!, y0, s), P(b[j]!, y1, s), P(d[j]!, y1, s), P(c[j]!, y0, s), [-e, -0.2, 0]);
    }
    const a = apronPlan(APRON_ROWS[0]!, 0), c = apronPlan(APRON_ROWS[0]!, 0.045);
    for (let i = 1; i < a.length; i++) quad("grey", P(a[i - 1]!, 0.36, s), P(a[i]!, 0.36, s), P(c[i]!, 0.36, s), P(c[i - 1]!, 0.36, s), [0, -1, 0]);
  }
}

function endGear(m: MeshBuilder, e: number): void {
  const X = (mat: string, q: Ring, a: number, b: number) => { const [x0, x1] = span(e, a, b); m.sweep(mat, "x", q, x0, q, x1); };
  const skin: Place = (z, y, d) => [e * (apronAt(z, y) + d), y, z];
  m.scope("apron", () => apron(m, e));
  m.scope("frame end", () => {
    block(m, "under", ...span(e, 7.75, 8.35), 0.62, FOOT - 0.01, -1.0, 1.0);
    block(m, "under", ...span(e, 7.35, 7.75), 0.8, FOOT - 0.01, -1.3, 1.3);
  });
  m.scope("apron openings", () => {
    surfaceDecal(m, "louvre", skin, [e, 0, 0], [rect(-0.12, 0.8, 0.12, 1.12), ...[-1, 1].map((s) => rect(s * 1.0 - 0.055, 0.53, s * 1.0 + 0.055, 0.62))], 0.006);
    // the foothold under the buffer on the viewer's right, -z at the +X end
    const z = -e * 0.84;
    surfaceDecal(m, "greyDark", skin, [e, 0, 0], [rect(z - 0.17, 0.58, z, 0.73), rect(z, 0.58, z + 0.17, 0.73)], 0.006);
    m.rod("under", skin(z - 0.13, 0.62, 0.02), skin(z + 0.13, 0.62, 0.02), 0.02, 4);
  });
  for (const z of [-0.875, 0.875])
    m.scope(z * e < 0 ? "left buffer" : "right buffer", () => {
      const y = 1.02, x0 = apronAt(z, y);
      X("grey", rect(z - 0.17, y - 0.17, z + 0.17, y + 0.15), x0 - 0.12, x0 + 0.07);
      for (const [mat, r, a, b] of [["under", 0.13, x0 + 0.07, 8.8], ["buffer", 0.105, 8.78, BUFFERS - 0.05]] as const) { const q = ngon(10, r, 0, z, y); m.sweep(mat, "x", q, e * a, q, e * b, false); }
      surfaceDecal(m, "under", (w, v, d) => [e * (8.8 + d), v, w], [e, 0, 0], [ngon(10, 0.13, 0, z, y)], 0);
      m.scope("head", () => X("buffer", roundRect(z - 0.315, z + 0.315, y - 0.175, y + 0.175, 0.05, 1), BUFFERS - 0.05, BUFFERS));
    });
  m.scope("coupling", () => {
    const x0 = 8.6;
    block(m, "under", ...span(e, x0 - 0.12, x0 + 0.05), 0.92, 1.13, -0.1, 0.1);
    block(m, "bogieEdge", ...span(e, x0 + 0.05, x0 + 0.27), 0.98, 1.07, -0.035, 0.035);
    block(m, "bogieEdge", ...span(e, x0 + 0.27, x0 + 0.33), 0.98, 1.14, -0.035, 0.035);
    for (const z of [-0.06, 0.06]) m.rod("bogieEdge", [e * (x0 + 0.17), 1.02, z], [e * (x0 + 0.13), 0.62, z], 0.02, 4, false);
    m.rod("bogieEdge", [e * (x0 + 0.13), 0.62, -0.1], [e * (x0 + 0.13), 0.62, 0.1], 0.042, 6);
    m.rod("bogieEdge", [e * (x0 + 0.13), 0.62, 0], [e * (x0 + 0.1), 0.38, 0], 0.028, 5);
  });
  m.scope("hoses", () => {
    for (const z of [-0.5, 0.5]) {
      const x = apronAt(z, 1.0), pts: Vec3[] = [[e * (x - 0.02), 1.06, z], [e * (x + 0.13), 1.04, z], [e * (x + 0.19), 0.82, z * 0.98], [e * (x + 0.14), 0.56, z * 0.92], [e * (x + 0.05), 0.46, z * 0.86]];
      m.rod("cockRed", pts[0]!, pts[1]!, 0.038, 4);
      m.rod("cockRed", [e * (x + 0.08), 1.06, z], [e * (x + 0.08), 1.15, z * 1.06], 0.014, 4, false);
      for (let i = 2; i < pts.length; i++) m.rod("black", pts[i - 1]!, pts[i]!, 0.026, 4);
      m.rod(z * e > 0 ? "cockRed" : "cockYellow", pts[4]!, [e * (x + 0.02), 0.41, z * 0.84], 0.036, 4);
    }
  });
  // the heating pipe's thick hose beside the hook, turned aside to its rest on the guard rail
  m.scope("heating hose", () => {
    const p = (z: number, y: number, o: number): Vec3 => skin(e * z, y, o), run = [p(0.3, 0.99, -0.02), p(0.3, 0.97, 0.13), p(0.31, 0.62, 0.14), p(0.45, 0.4, 0.12), p(0.86, 0.36, 0.1)];
    for (let i = 1; i < run.length; i++) m.rod(i === 1 ? "bogieEdge" : "under", run[i - 1]!, run[i]!, i === 1 ? 0.06 : 0.045, 5);
  });
  // two bowed guard rails under the apron, the lower one shorter
  m.scope("guard rails", () => {
    for (const [y0, y1, w, x] of [[0.255, 0.325, 1.12, 8.52], [0.1, 0.17, 0.95, 8.48]] as const) {
      const K = 6, at = (i: number, d: number): [number, number] => { const z = -w + (2 * w * i) / K; return [e * (x - 0.2 * (z / 1.1) * (z / 1.1) - d), z]; };
      for (let i = 0; i < K; i++) {
        const [a, b, c, d] = [at(i, 0), at(i + 1, 0), at(i + 1, 0.05), at(i, 0.05)];
        const v = (p: [number, number], y: number): Vec3 => [p[0], y, p[1]];
        const q = (p: Vec3, r: Vec3, s: Vec3, t: Vec3, n: Vec3) => m.facets("greyDark", [p, r, s, p, s, t], n);
        q(v(a, y0), v(b, y0), v(b, y1), v(a, y1), [e, 0, 0]);
        q(v(d, y0), v(c, y0), v(c, y1), v(d, y1), [-e, 0, 0]);
        q(v(a, y1), v(b, y1), v(c, y1), v(d, y1), [0, 1, 0]);
        q(v(a, y0), v(b, y0), v(c, y0), v(d, y0), [0, -1, 0]);
        if (i === 0) q(v(a, y0), v(d, y0), v(d, y1), v(a, y1), [0, 0, -1]);
        if (i === K - 1) q(v(b, y0), v(c, y0), v(c, y1), v(b, y1), [0, 0, 1]);
      }
    }
    for (const z of [-0.62, 0.62]) block(m, "under", ...span(e, 8.29, 8.39), 0.12, 0.72, z - 0.04, z + 0.04);
    block(m, "under", ...span(e, 8.25, 8.31), 0.3, 0.66, -0.98, 0.98);
  });
}

// --- under the sides -----------------------------------------------------------------

/** The steps under each door: a light frame with two treads. */
function steps(m: MeshBuilder, e: number, s: number): void {
  const [a, b] = span(e, 6.55, 7.13), z = 1.43;
  for (const x of [a + 0.02, b - 0.02]) m.scope("post", () => block(m, "grey", x - 0.02, x + 0.02, 0.44, FOOT - 0.005, ...side(s, z - 0.025, z + 0.025)));
  for (const y of [0.44, 0.84]) {
    block(m, "grey", a + 0.04, b - 0.04, y, y + 0.045, ...side(s, 1.24, z + 0.02));
  }
  block(m, "grey", a + 0.04, b - 0.04, 1.06, 1.09, ...side(s, z - 0.015, z + 0.015));
}

/** A pair of tapered brackets on the body with the rubber spring and its bolt between them. */
function hanger(m: MeshBuilder, x: number, s: number): void {
  const T = FOOT - 0.005;
  for (const o of [-1, 1]) {
    // the outer edge slants in downward, the inner edge stands
    const q: Ring = [[x + o * 0.6, T], [x + o * 0.215, T], [x + o * 0.215, 0.7], [x + o * 0.35, 0.7]];
    sweepZ(m, "grey", o > 0 ? [...q].reverse() : q, side(s, 1.4, 1.45));
    block(m, "greyDark", x + o * 0.215 - 0.015, x + o * 0.215 + 0.015, 0.72, T, ...side(s, 1.24, 1.4));
  }
  block(m, "grey", x - 0.37, x + 0.37, 0.635, 0.72, ...side(s, 1.27, 1.455));
  block(m, "greyDark", x - 0.17, x + 0.17, 0.72, 0.8, ...side(s, 1.27, 1.43));
  const z = s * 1.35;
  // the ball on its stem, the rubber cup under the bracket
  m.loft("bogieEdge", ngon(6, 0.11, 0, x, z), 0.96, ngon(6, 0.07, 0, x, z), 1.12);
  m.cap("bogieEdge", ngon(6, 0.11, 0, x, z), 0.96, false);
  m.cap("spring", ngon(6, 0.05, 0, x, z), 0.42, false);
  m.prism("spring", ngon(5, 0.05, 0, x, z), 0.8, 0.96, false);
  m.loft("spring", ngon(6, 0.05, 0, x, z), 0.42, ngon(6, 0.11, 0, x, z), 0.5);
  m.prism("spring", ngon(6, 0.11, 0, x, z), 0.5, 0.635, false);
}

function tank(m: MeshBuilder): void {
  const [a, b] = TANK;
  m.scope("fuel tank", () => {
    const q: Ring = [[-1.45, 0.5], [-1.0, 0.27], [1.0, 0.27], [1.45, 0.5], [1.45, 1.1], [-1.45, 1.1]];
    m.sweep("grey", "x", q, a, q, b);
  });
  m.scope("tank fittings", () => {
    for (const s of [-1, 1]) {
      surfaceDecal(m, "greyDark", onWall(s, 1.45), [0, 0, s], [rect(-0.02, 0.52, 0.02, 1.09)], 0.004);
      surfaceDecal(m, "white", onWall(s, 1.45), [0, 0, s], [rect(a + 0.08, 1.02, a + 0.25, 1.04), rect(b - 0.25, 1.02, b - 0.08, 1.04)], 0.004);
      for (const x of [-0.75, 0.55]) boss(m, "bogieEdge", 8, 0.065, x, 1.13, s, 1.3, 1.49);
    }
    // the floor and pipes close the view between the bogies
    block(m, "under", a - 0.5, b + 0.5, 0.8, FOOT - 0.006, -1.05, 1.05);
  });
}

/** A Co bogie; u runs from the pivot toward the locomotive's end. */
function bogie(m: MeshBuilder, e: number): void {
  const xc = e * PIVOT, R = 0.5, N = 16, ay = R * Math.cos(Math.PI / N);
  const X = (q: Ring): Ring => {
    const out: Ring = q.map(([u, y]): [number, number] => [xc + e * u, y]);
    return e > 0 ? out : [...out].reverse();
  };
  const B = (mat: string, u0: number, u1: number, y0: number, y1: number, z: readonly [number, number]) => {
    const [a, b] = [xc + e * u0, xc + e * u1];
    block(m, mat, Math.min(a, b), Math.max(a, b), y0, y1, z[0], z[1]);
  };
  for (const u of AXLES)
    m.scope("wheelset", () => {
      const x = xc + e * u;
      m.sweep("steel", "z", ngon(6, 0.08, 0, x, ay), -0.7, ngon(6, 0.08, 0, x, ay), 0.7, false);
      const o = u === 0 ? -1 : Math.sign(u);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", onWall(s, 0.8), [0, 0, s], [ngon(16, R * 0.93, 0, x, ay)], 0.004);
        m.scope("axle box", () => {
          boss(m, "bogie", 9, 0.19, x, ay, s, 0.806, 1.15);
          boss(m, "bogieEdge", 9, 0.145, x, ay, s, 1.15, 1.185);
          surfaceDecal(m, "bogie", onWall(s, 1.185), [0, 0, s], [ngon(6, 0.06, 0, x, ay)], 0.005);
        });
        // the trailing arm from its round pivot to the box, the shoe under the coil beyond it
        m.scope("arm", () => {
          const q: Ring = [[u - o * 0.86, 0.37], [u - o * 0.12, 0.31], [u - o * 0.02, 0.33], [u - o * 0.02, 0.67], [u - o * 0.12, 0.68], [u - o * 0.86, 0.64]];
          sweepZ(m, "bogieEdge", X(o > 0 ? q : [...q].reverse()), side(s, 1.0, 1.12));
          boss(m, "bogie", 8, 0.1, xc + e * (u - o * 0.8), 0.5, s, 1.12, 1.16);
          if (u !== 0) {
            const shoe: Ring = [[u + o * 0.1, 0.29], [u + o * 0.52, 0.27], [u + o * 0.5, 0.36], [u + o * 0.2, 0.42], [u + o * 0.1, 0.42]];
            sweepZ(m, "bogieEdge", X(o > 0 ? shoe : [...shoe].reverse()), side(s, 0.95, 1.16));
          }
        });
        if (u !== 0)
          m.scope("coil", () => {
            coil(m, "spring", xc + e * (u + o * 0.35), s * 1.07, 0.34, 0.84, 0.13, 3, 5);
            B("bogieEdge", u + o * 0.35 - 0.16, u + o * 0.35 + 0.16, 0.84, 0.89, side(s, 0.93, 1.21));
          });
      }
    });
  m.scope("frame", () => {
    // a deep plate that drops between the axles and arches over each box
    for (const s of [-1, 1]) {
      const z = side(s, 0.97, 1.06);
      const parts: Ring[] = [
        [[-2.72, 0.89], [-2.3, 0.83], [-1.72, 0.72], [-1.72, 1.1], [-2.6, 1.1], [-2.72, 1.04]],
        [[-1.72, 0.72], [-1.5, 0.36], [-0.5, 0.36], [-0.28, 0.72], [-0.28, 1.1], [-1.72, 1.1]],
        [[-0.28, 0.72], [0.28, 0.72], [0.28, 1.1], [-0.28, 1.1]],
        [[0.28, 0.72], [0.5, 0.36], [1.5, 0.36], [1.72, 0.72], [1.72, 1.1], [0.28, 1.1]],
        [[1.72, 0.72], [2.3, 0.83], [2.72, 0.89], [2.72, 1.04], [2.6, 1.1], [1.72, 1.1]],
      ];
      for (const q of parts) sweepZ(m, "bogie", X(q), z);
      // the brake cylinder over the end coil, its rod and the long lever down to the shoes
      for (const o of [-1, 1]) {
        const c = (u: number) => xc + e * o * u, y = 1.0, zz = s * 1.17;
        m.sweep("bogieEdge", "x", ngon(8, 0.105, 0, zz, y), c(1.98), ngon(8, 0.105, 0, zz, y), c(2.36));
        m.rod("steel", [c(2.36), y, zz], [c(2.7), y, zz], 0.028, 4, false);
        const q: Ring = [[o * 2.74, 0.36], [o * 2.84, 0.34], [o * 2.88, 0.42], [o * 2.78, 1.05], [o * 2.66, 1.05]];
        sweepZ(m, "grey", X(o > 0 ? q : [...q].reverse()), side(s, 1.12, 1.18));
      }
    }
    // inside: motors and cross members close the view between the wheels
    B("under", -2.7, 2.7, 0.64, 1.09, [-0.62, 0.62]);
    for (const u of [-1.45, -0.55, 1.45]) B("under", u - 0.36, u + 0.36, 0.22, 0.64, [-0.58, 0.58]);
    for (const u of [-1, 1]) B("bogie", u - 0.14, u + 0.14, 0.42, 1.08, [-0.97, 0.97]);
    for (const u of [-2.68, 2.68]) B("bogie", u - 0.04, u + 0.04, 0.72, 1.03, [-0.97, 0.97]);
  });
}

export function csdT679Under(m: MeshBuilder): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front end gear" : "rear end gear", () => endGear(m, e));
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e))); });
  m.scope("underframe", () => {
    m.scope("brackets", () => { for (const e of [1, -1]) for (const s of [-1, 1]) for (const x of HANGERS) hanger(m, e * x, s); });
    m.scope("steps", () => { for (const e of [1, -1]) for (const s of [-1, 1]) steps(m, e, s); });
    tank(m);
  });
}
