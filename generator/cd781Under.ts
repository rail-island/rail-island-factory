// What the CSD T 679.1 / CD 781 (cd781.ts) stands on, measured through the solved cameras of the photographs of
// 781 529 (assets/cd-781/SOURCES.md, "Measured on photographs"): the red skirt that carries the face down past the
// lamps and is cut back in a slant behind the corner, the plough hung under it, rectangular buffer heads, the row of
// red and yellow cocks; Co bogies with a deep plate frame, an arched equaliser over every axle box, leaf springs
// between them and coils under brackets; long air reservoirs and the panelled tank between the bogies.
//
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0; u runs from a bogie's pivot toward the locomotive's end.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { FOOT, PLAN, TIP } from "./cd781Body.ts";

/** Half the length over the buffers, the pivots (8.6 m apart), the axles from each pivot, the wheels' radius. */
export const BUFFERS = 8.775, PIVOT = 4.3, AXLES = [-2.1, 0, 2.1] as const, WHEEL = 0.525;
/** The tank between the bogies, x. */
export const TANK = [-1.65, 1.35] as const;

const span = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const onWall = (s: number, z: number): Place => (x, y, d) => [x, y, s * (z + d)];

/** A round boss on side s from z0 out to z1, its hidden back left out. */
function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, Math.PI / n, x, y);
  m.sweep(mat, "z", q, s * z0, q, s * z1, false);
  surfaceDecal(m, mat, onWall(s, z1), [0, 0, s], [q], 0);
}

// --- the ends ------------------------------------------------------------------------

/** The skirt's half width and the slanted edge behind its corner (|x|), by height; it is the plough's from PLOUGH down. */
const PLOUGH = 0.83;
const SKIRT_W: ReadonlyArray<readonly [number, number]> = [[0.17, 1.2], [0.5, 1.44], [PLOUGH, 1.468], [FOOT, 1.475]];
const SKIRT_BACK: ReadonlyArray<readonly [number, number]> = [[0.17, 7.86], [0.5, 7.7], [PLOUGH, 7.45], [FOOT, 6.967]];
const ROWS = [0.17, 0.5, PLOUGH, FOOT];
const SHEET = 0.04;

/** The skirt's plan at height y, `t` inside its skin: [|x|, z] from the centre out to the slanted edge. */
function skirtPlan(y: number, t: number): Array<[number, number]> {
  const x0 = TIP - t, w = lerpTable(SKIRT_W, y) - t, a = w - PLAN.corner, depth = PLAN.depth - t;
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= 3; i++) out.push([x0 - (PLAN.bow * i * i) / 9, (a * i) / 3]);
  // the corner at the same angles as the face's, cut where the slanted edge runs
  const back = lerpTable(SKIRT_BACK, y), end = Math.acos(Math.min(1, Math.max(0, 1 - (x0 - PLAN.bow - back) / depth)));
  for (let i = 1; i <= 3; i++) { const q = Math.min(end, (Math.PI * i) / 6); out.push([x0 - PLAN.bow - depth * (1 - Math.cos(q)), a + PLAN.corner * Math.sin(q)]); }
  const last = out[out.length - 1]!;
  out.push([Math.min(back, last[0]), last[1]]);
  return out;
}
const skirtAt = (z: number, y: number): number => {
  const p = skirtPlan(y, 0), a = Math.abs(z);
  for (let i = 1; i < p.length; i++) if (a <= p[i]![1]) return p[i - 1]![0] + ((a - p[i - 1]![1]) / Math.max(1e-6, p[i]![1] - p[i - 1]![1])) * (p[i]![0] - p[i - 1]![0]);
  return p[p.length - 1]![0];
};

function skirt(m: MeshBuilder, e: number): void {
  const P = (q: readonly [number, number], y: number, s: number): Vec3 => [e * q[0], y, s * q[1]];
  const same = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-6;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => {
    if (same(a, b) && same(c, d)) return;
    m.facets(mat, same(a, b) ? [a, c, d] : same(c, d) ? [a, b, c] : [a, b, c, a, c, d], n);
  };
  for (const s of [-1, 1]) {
    for (let r = 1; r < ROWS.length; r++) {
      const y0 = ROWS[r - 1]!, y1 = ROWS[r]!, mat = r === 1 ? "ploughEdge" : r === 2 ? "plough" : "red";
      for (const t of [0, SHEET]) {
        const lo = skirtPlan(y0, t), hi = skirtPlan(y1, t), k = t ? -1 : 1;
        for (let i = 1; i < lo.length; i++) {
          const dx = lo[i]![0] - lo[i - 1]![0], dz = lo[i]![1] - lo[i - 1]![1], ux = hi[i]![0] - hi[i - 1]![0], uz = hi[i]![1] - hi[i - 1]![1];
          const flat = Math.hypot(dx, dz) < 1e-6, vx = flat ? ux : dx, vz = flat ? uz : dz, l = Math.hypot(vx, vz);
          if (l < 1e-6) continue;
          quad(t ? "under" : mat, P(lo[i - 1]!, y0, s), P(lo[i]!, y0, s), P(hi[i]!, y1, s), P(hi[i - 1]!, y1, s), [(k * e * vz) / l, 0, (-k * s * vx) / l]);
        }
      }
      const a = skirtPlan(y0, 0), b = skirtPlan(y1, 0), c = skirtPlan(y0, SHEET), d = skirtPlan(y1, SHEET), j = a.length - 1;
      quad(mat, P(a[j]!, y0, s), P(b[j]!, y1, s), P(d[j]!, y1, s), P(c[j]!, y0, s), [-e, -0.5, 0]);
    }
    const y = ROWS[0]!, a = skirtPlan(y, 0), c = skirtPlan(y, SHEET);
    for (let i = 1; i < a.length; i++) quad("ploughEdge", P(a[i - 1]!, y, s), P(a[i]!, y, s), P(c[i]!, y, s), P(c[i - 1]!, y, s), [0, -1, 0]);
  }
}

function endGear(m: MeshBuilder, e: number): void {
  const X = (mat: string, q: Ring, a: number, b: number) => { const [x0, x1] = span(e, a, b); m.sweep(mat, "x", q, x0, q, x1); };
  const skin: Place = (z, y, d) => [e * (skirtAt(z, y) + d), y, z];
  m.scope("plough", () => skirt(m, e));
  m.scope("frame end", () => {
    // the headstock and the stays behind the skirt; nothing hangs in the open
    block(m, "under", ...span(e, 7.4, 7.86), 0.62, FOOT - 0.01, -1.05, 1.05);
    block(m, "under", ...span(e, 7.15, 7.4), 1.12, FOOT - 0.01, -1.3, 1.3);
    for (const z of [-0.6, 0.6]) block(m, "under", ...span(e, 7.62, 7.98), 0.24, 0.62, z - 0.03, z + 0.03);
  });
  m.scope("skirt fittings", () => {
    // the lap of the plough's sheet under the red one, its openings
    surfaceDecal(m, "louvre", skin, [e, 0, 0], [rect(-0.3, 0.69, 0, 0.824), rect(0, 0.69, 0.3, 0.824), ...[-1, 1].map((s) => rect(s * 0.56 - 0.12, 0.66, s * 0.56 + 0.12, 0.8))], 0.006);
    // the inspection table on the skirt's flank
    for (const s of [-1, 1]) {
      const x = e * 7.33, at = onWall(s, 1.473), q: Ring[] = [];
      for (let i = 0; i < 4; i++) q.push(rect(x - 0.08, 1.2 + i * 0.06, x + 0.08, 1.207 + i * 0.06), rect(x - 0.08 + i * 0.051, 1.2, x - 0.073 + i * 0.051, 1.38));
      surfaceDecal(m, "white", at, [0, 0, s], q.slice(0, 7), 0.005);
    }
  });
  for (const z of [-0.88, 0.88])
    m.scope(z * e < 0 ? "left buffer" : "right buffer", () => {
      const y = 1.055;
      m.scope("box", () => X("red", rect(z - 0.205, 0.86, z + 0.205, 1.215), 7.86, 8.13));
      const tube = (mat: string, r: number, a: number, b: number) => { const q = ngon(9, r, 0, z, y); m.sweep(mat, "x", q, e * a, q, e * b, false); surfaceDecal(m, mat, (w, v, d) => [e * (b + d), v, w], [e, 0, 0], [q], 0); };
      tube("bufferTube", 0.122, 8.13, 8.45);
      tube("buffer", 0.095, 8.45, BUFFERS - 0.05);
      surfaceDecal(m, "redShade", (w, h, d) => [e * (8.13 + d), h, w], [e, 0, 0], [-1, 1].flatMap((u) => [-1, 1].map((v) => ngon(5, 0.019, 0, z + u * 0.168, 1.037 + v * 0.142))), 0.004);
      m.scope("head", () => X("buffer", roundRect(z - 0.225, z + 0.225, y - 0.175, y + 0.175, 0.085, 2), BUFFERS - 0.05, BUFFERS));
    });
  m.scope("coupling", () => {
    // the red frame round the draw hook, its lips proud of the skirt
    const P = (q: Ring, a: number, b: number) => X("redLight", q, a, b);
    P(rect(-0.285, 0.9, 0.285, 0.97), 7.98, 8.13);
    P(rect(-0.285, 1.19, 0.285, 1.245), 7.98, 8.13);
    for (const z of [-0.25, 0.25]) P(rect(z - 0.035, 0.97, z + 0.035, 1.19), 7.98, 8.13);
    P(rect(-0.2, 1.13, 0.2, 1.19), 8.02, 8.2);
    surfaceDecal(m, "louvre", skin, [e, 0, 0], [rect(-0.215, 0.97, 0, 1.19), rect(0, 0.97, 0.215, 1.19)], 0.004);
    X("iron", rect(-0.045, 0.98, 0.045, 1.13), 8.02, 8.24);
    X("iron", rect(-0.045, 0.95, 0.045, 1.04), 8.24, 8.4);
    X("iron", rect(-0.045, 0.95, 0.045, 1.16), 8.4, 8.45);
    for (const z of [-0.075, 0.075]) m.rod("iron", [e * 8.3, 1.03, z], [e * 8.24, 0.62, z], 0.02, 4, false);
    m.rod("iron", [e * 8.3, 1.03, -0.1], [e * 8.3, 1.03, 0.1], 0.028, 4);
    m.rod("iron", [e * 8.24, 0.62, -0.12], [e * 8.24, 0.62, 0.12], 0.045, 5);
    m.rod("iron", [e * 8.24, 0.72, 0], [e * 8.2, 0.24, 0], 0.028, 4);
    m.rod("iron", [e * 8.21, 0.33, -0.1], [e * 8.21, 0.33, 0.1], 0.042, 5);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1])
      for (const [z, mat, o] of [[0.43, "cockRed", 0.29], [0.585, "cockYellow", 0.585]] as const) {
        const x = skirtAt(z, 0.95), h = (l: number, y: number, d: number): Vec3 => [e * (x + d), y, s * l];
        m.rod(mat, h(z, 0.94, -0.03), h(z, 0.91, 0.18), 0.045, 5);
        m.rod(mat, h(z, 0.95, 0.1), h(z + (o > 0.5 ? 0.07 : 0), 1.07, 0.08), 0.013, 4);
        m.rod(mat, h(z, 0.91, 0.16), h(z, 0.8, 0.18), 0.036, 4);
        m.rod("black", h(z, 0.8, 0.18), h((z * 2 + o) / 3, 0.55, 0.18), 0.027, 4);
        m.rod("black", h((z * 2 + o) / 3, 0.56, 0.18), h(o, 0.41, 0.1), 0.027, 4, false);
        m.rod(mat, h(o, 0.42, 0.11), h(o, 0.36, -0.03), 0.036, 4);
      }
  });
  // the footplates on the plough, their edges yellow
  m.scope("footplates", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.78, 1.18), x0 = skirtAt(0.98, 0.32) - 0.12;
      block(m, "bogieDark", ...span(e, x0, x0 + 0.27), 0.305, 0.33, z0, z1);
      block(m, "yellow", ...span(e, x0 + 0.27, x0 + 0.295), 0.295, 0.335, z0, z1);
    }
  });
}

// --- under the sides -----------------------------------------------------------------

/** An air reservoir lying along the side with its two straps and drain. */
function reservoir(m: MeshBuilder, a: number, b: number, s: number): void {
  const z = s * 1.24, y = 1.375, r = 0.152, q = ngon(7, r, Math.PI / 7, z, y), c = ngon(7, r * 0.72, Math.PI / 7, z, y);
  m.sweep("frame", "x", q, a + 0.05, q, b - 0.05, false);
  m.sweep("frame", "x", c, a, q, a + 0.05);
  m.sweep("frame", "x", q, b - 0.05, c, b);
  const h = ngon(7, r + 0.008, Math.PI / 7, z, y), x = z * a > 0 ? a + 0.34 : b - 0.34;
  m.sweep("frameDark", "x", h, x - 0.03, h, x + 0.03, false);
  m.rod("frameDark", [(a + b) / 2, 1.25, z], [(a + b) / 2, 1.16, z], 0.025, 4);
}

function tank(m: MeshBuilder): void {
  const [a, b] = TANK;
  m.scope("fuel tank", () => {
    m.sweep("tankPaint", "x", [[-1.38, 0.42], [-1.18, 0.24], [1.18, 0.24], [1.38, 0.42], [1.38, 1.2], [-1.38, 1.2]], a, [[-1.38, 0.42], [-1.18, 0.24], [1.18, 0.24], [1.38, 0.42], [1.38, 1.2], [-1.38, 1.2]], b);
  });
  m.scope("tank fittings", () => {
    for (const s of [-1, 1]) {
      const at = onWall(s, 1.38), n: Vec3 = [0, 0, s];
      // the battery box's lid with its pressed panel and latches, the welts of the tank under it
      surfacePanel(m, "tankPaint", at, n, rect(-1.32, 0.63, 1.02, 1.14), -0.01, 0.03);
      surfaceDecal(m, "frameDark", at, n, [rect(-1.22, 0.7, 0.92, 0.712), rect(-1.22, 1.06, 0.92, 1.072), rect(-1.22, 0.712, -1.208, 1.06), rect(0.908, 0.712, 0.92, 1.06), rect(-0.16, 0.712, -0.148, 1.06)], 0.034);
      surfaceDecal(m, "steel", at, n, [-0.95, -0.42, 0.16, 0.66].map((x) => rect(x - 0.03, 1.08, x + 0.03, 1.135)), 0.036);
      surfaceDecal(m, "frameDark", at, n, [rect(a + 0.02, 0.585, b - 0.02, 0.605)], 0.004);
      surfaceDecal(m, "white", at, n, [rect(-0.55, 0.5, -0.2, 0.518), rect(0.75, 0.5, 0.9, 0.518)], 0.005);
      // the filler and the drain pipe at the tank's end
      for (const x of [a + 0.09, b - 0.1]) m.rod("frameDark", [x, 0.4, s * 1.41], [x, 1.32, s * 1.41], 0.028, 4);
      boss(m, "frameDark", 8, 0.09, b - 0.2, 0.93, s, 1.38, 1.44);
    }
    block(m, "under", a - 0.3, b + 0.3, 1.19, FOOT - 0.006, -1.05, 1.05);
  });
}

/** Between the body and one bogie on one side: the reservoirs, the brackets over the bearers, the junction box and the steps. */
function hangings(m: MeshBuilder, e: number, s: number): void {
  const p = e * PIVOT;
  m.scope("reservoirs", () => { for (const [u0, u1] of [[1.3, 2.75], [-2.6, -1.4]] as const) reservoir(m, Math.min(p + e * u0, p + e * u1), Math.max(p + e * u0, p + e * u1), s); });
  m.scope("bracket", () => {
    for (const u of [-1.08, 1.08]) {
      const o = Math.sign(u), x = p + u;
      // a plate wider at its head, with an oval hole, over the canvas round the bearer
      const q: Ring = [[x - 0.13, 1.24], [x + 0.13, 1.24], [x + 0.19, FOOT - 0.005], [x - 0.19, FOOT - 0.005]];
      sweepZ(m, "frame", q, side(s, 1.3, 1.34));
      surfaceDecal(m, "louvre", onWall(s, 1.34), [0, 0, s], [roundRect(x - 0.045, x + 0.045, 1.32, 1.43, 0.044, 2)], 0.004);
      m.loft("canvas", ngon(6, 0.22, Math.PI / 6, x + o * 0.02, s * 1.12), 1.04, ngon(6, 0.25, Math.PI / 6, x + o * 0.02, s * 1.12), 1.24);
      m.cap("canvas", ngon(6, 0.22, Math.PI / 6, x + o * 0.02, s * 1.12), 1.04, false);
    }
  });
  m.scope("junction box", () => {
    block(m, "frame", p - 0.36, p + 0.36, 1.33, FOOT - 0.005, ...side(s, 1.05, 1.4));
    // the motors' cables looping down to the frame
    for (const o of [-1, 1]) {
      const c = (u: number, y: number, z: number): Vec3 => [p + o * u, y, s * z];
      const run = [c(0.24, 1.34, 1.3), c(0.29, 1.2, 1.32), c(0.6, 0.99, 1.31), c(0.88, 0.95, 1.27), c(1.25, 1.03, 1.2)];
      for (let i = 1; i < run.length; i++) m.rod(i < 2 ? "bogieEdge" : "cable", run[i - 1]!, run[i]!, i < 2 ? 0.045 : 0.034, 4);
    }
  });
  // the loop of a step under the cab door, on the left side of the rear end under the inner door
  m.scope("steps", () => {
    const inner = s < 0 && e < 0, x = inner ? -3.6 : e * 6.15, z = s * 1.42, w = inner ? 0.3 : 0.36;
    for (const o of [-1, 1]) { m.rod("frameEdge", [x + o * w, FOOT, z], [x + o * w, 1.34, z], 0.016, 4, false); m.rod("frameEdge", [x + o * w, 1.34, z], [x + o * (w - 0.06), 1.3, z], 0.016, 4); }
    block(m, "frameEdge", x - w + 0.05, x + w - 0.05, 1.285, 1.31, ...side(s, 1.33, 1.44));
  });
}

/** The leaf spring between two axle boxes about x: longest at the foot, stepped at each end. */
const roundLeaves = (x: number): Ring => [[x - 0.62, 0.435], [x + 0.62, 0.435], [x + 0.62, 0.485], [x + 0.42, 0.5], [x + 0.36, 0.58], [x - 0.36, 0.58], [x - 0.42, 0.5], [x - 0.62, 0.485]];

/** A Co bogie at end e. */
function bogie(m: MeshBuilder, e: number): void {
  const xc = e * PIVOT, R = WHEEL, N = 16, ay = R * Math.cos(Math.PI / N);
  const P = (u: number): number => xc + e * u;
  const X = (q: ReadonlyArray<readonly [number, number]>): Ring => { const out: Ring = q.map(([u, y]): [number, number] => [P(u), y]); return e > 0 ? out : out.slice().reverse(); };
  const B = (mat: string, u0: number, u1: number, y0: number, y1: number, z: readonly [number, number]) => block(m, mat, Math.min(P(u0), P(u1)), Math.max(P(u0), P(u1)), y0, y1, z[0], z[1]);
  for (const u of AXLES) {
    m.scope("wheelset", () => {
      const x = P(u);
      m.sweep("steel", "z", ngon(5, 0.09, 0, x, ay), -0.7, ngon(5, 0.09, 0, x, ay), 0.7, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", onWall(s, 0.8), [0, 0, s], [ngon(10, R * 0.92, 0, x, ay)], 0.004);
      }
    });
    for (const s of [-1, 1]) {
      const x = P(u), n: Vec3 = [0, 0, s];
      m.scope("axle box", () => {
        block(m, "boxPaint", x - 0.17, x + 0.17, ay - 0.19, ay + 0.17, ...side(s, 0.81, 1.2));
        boss(m, "boxPaint", 6, 0.15, x, ay - 0.01, s, 1.2, 1.255);
        boss(m, "frameEdge", 7, 0.085, x, ay - 0.02, s, 1.255, 1.33);
      });
      // the horn guides, spreading to their feet, and the keep under the box
      m.scope("guides", () => {
        for (const o of [-1, 1]) {
          const q: Array<[number, number]> = [[u + o * 0.195, 0.255], [u + o * 0.4, 0.255], [u + o * 0.5, 0.76], [u + o * 0.195, 0.76]];
          sweepZ(m, "boxPaint", X(o > 0 ? q : q.slice().reverse()), side(s, 1.0, 1.108));
          surfaceDecal(m, "frame", onWall(s, 1.108), n, [rect(P(u + o * 0.24) - 0.035, 0.28, P(u + o * 0.24) + 0.035, 0.7)], 0.006);
        }
        B("frame", u - 0.43, u + 0.43, 0.215, 0.255, side(s, 0.98, 1.17));
      });
      // the equaliser: an arch over the box, a shackle at each foot
      m.scope("equaliser", () => {
        const K = 6, z0 = s * 1.17, z1 = s * 1.225, out: Array<[number, number]> = [], inn: Array<[number, number]> = [];
        for (let i = 0; i <= K; i++) {
          const g = (Math.PI * i) / K, c = -Math.cos(g), h = Math.sin(g);
          out.push([u + 0.575 * c, 0.6 + 0.3 * h]);
          inn.push([u + 0.45 * c, 0.6 + 0.19 * h]);
        }
        const v = (q: readonly [number, number], z: number): Vec3 => [P(q[0]), q[1], z];
        for (let i = 1; i <= K; i++) {
          const [a, b, c, d] = [out[i - 1]!, out[i]!, inn[i]!, inn[i - 1]!], mid = (Math.PI * (i - 0.5)) / K, nn: Vec3 = [-e * Math.cos(mid), Math.sin(mid), 0];
          m.facets("frameEdge", [v(a, z1), v(b, z1), v(c, z1), v(a, z1), v(c, z1), v(d, z1)], n);
          m.facets("frameEdge", [v(a, z0), v(b, z0), v(b, z1), v(a, z0), v(b, z1), v(a, z1)], nn);
          m.facets("frameDark", [v(d, z0), v(c, z0), v(c, z1), v(d, z0), v(c, z1), v(d, z1)], [-nn[0], -nn[1], 0]);
        }
        for (const o of [-1, 1]) {
          sweepZ(m, "frameEdge", ngon(5, 0.076, Math.PI / 2, P(u + o * 0.512), 0.6), side(s, 1.13, 1.255));
          surfaceDecal(m, "bogieDark", onWall(s, 1.255), n, [ngon(5, 0.034, 0, P(u + o * 0.512), 0.6)], 0.006);
          if (u === 0 || o !== Math.sign(u)) {
            B("frameEdge", u + o * 0.512 - 0.045, u + o * 0.512 + 0.045, 0.42, 0.6, side(s, 1.235, 1.262));
            surfaceDecal(m, "bogieDark", onWall(s, 1.262), n, [ngon(5, 0.034, 0, P(u + o * 0.512), 0.455)], 0.006);
          }
        }
      });
    }
  }
  m.scope("springs", () => {
    for (const s of [-1, 1])
      for (const o of [-1, 1]) {
        const c = o * 1.05;
        // leaves, longest at the foot, between the two shackles; the coil under its gusseted bracket before them
        sweepZ(m, "spring", roundLeaves(P(c)), side(s, 1.13, 1.23));
        const z = s * 1.27;
        coil(m, "coilPaint", P(c), z, 0.35, 0.69, 0.125, 3, 5);
        m.cap("frameDark", ngon(5, 0.098, Math.PI / 5, P(c), z), 0.35, false);
        B("frameEdge", c - 0.2, c + 0.2, 0.69, 0.72, side(s, 1.06, 1.4));
        for (const g of [-0.1, 0.1]) {
          const x = P(c + g), w = 0.012;
          m.facets("frameEdge", [[x - w, 0.72, s * 1.1], [x - w, 0.72, s * 1.38], [x - w, 0.96, s * 1.1]], [-1, 0, 0]);
          m.facets("frameEdge", [[x + w, 0.72, s * 1.1], [x + w, 0.72, s * 1.38], [x + w, 0.96, s * 1.1]], [1, 0, 0]);
          m.facets("frameEdge", [[x - w, 0.72, s * 1.38], [x + w, 0.72, s * 1.38], [x + w, 0.96, s * 1.1], [x - w, 0.72, s * 1.38], [x + w, 0.96, s * 1.1], [x - w, 0.96, s * 1.1]], [0, 0.6, s * 0.5]);
        }
        // the end coil, held under the outer foot of the equaliser
        const k = o * 2.6;
        coil(m, "coilPaint", P(k), s * 1.2, 0.22, 0.5, 0.125, 2, 5);
        B("frameEdge", k - 0.14, k + 0.14, 0.17, 0.22, side(s, 1.08, 1.32));
      }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the deep plate between the outer axles, then the arms falling to the hooked ends
      sweepZ(m, "frame", X([[-1.95, 0.727], [1.95, 0.727], [1.95, 1.0], [-1.95, 1.0]]), side(s, 0.98, 1.1));
      surfaceDecal(m, "frameEdge", onWall(s, 1.1), [0, 0, s], [rect(xc - 1.93, 0.965, xc + 1.93, 0.995)], 0.005);
      for (const o of [-1, 1]) {
        const q: Array<[number, number]> = [[o * 1.95, 0.727], [o * 2.2, 0.727], [o * 2.62, 0.56], [o * 2.7, 0.4], [o * 2.96, 0.32], [o * 2.96, 0.55], [o * 2.72, 0.64], [o * 2.3, 0.98], [o * 1.95, 1.0]];
        const X1 = X(o > 0 ? q : q.slice().reverse());
        sweepZ(m, "frame", X1, side(s, 0.98, 1.1));
      }
      // the brake cylinders on the frame's shoulders, flanged at both ends, the rod outward
      for (const o of [-1, 1])
        m.scope("brake cylinder", () => {
          const y = 1.09, z = s * 1.2, c = (u: number) => P(o * u), drum = (mat: string, N: number, r: number, a: number, b: number, ends = true) => { const q = ngon(N, r, 0, z, y); m.sweep(mat, "x", q, c(a), q, c(b), ends); };
          drum("frame", 8, 0.125, 1.95, 2.35);
          drum("frameDark", 5, 0.07, 2.35, 2.52);
          B("frameDark", o * 2.14 - 0.14, o * 2.14 + 0.14, 0.955, 1.02, side(s, 1.0, 1.28));
          // the lever down to the shoe rigging at the wheel's outer face
          m.rod("frameDark", [c(2.5), 1.12, s * 1.16], [c(2.72), 0.62, s * 1.14], 0.026, 4);
        });
      // the pipe along the frame's top
      m.rod("bogieDark", [P(-1.9), 1.06, s * 1.13], [P(1.9), 1.06, s * 1.13], 0.018, 4, false);
      surfaceDecal(m, "white", onWall(s, 1.1), [0, 0, s], [rect(P(-0.72) - 0.1, 0.89, P(-0.72) + 0.1, 0.905), rect(P(0.72) - 0.1, 0.89, P(0.72) + 0.1, 0.905)], 0.004);
      // the step on the frame: two yellow treads in a pierced plate
      const inner = s < 0 && e < 0, a = inner ? -0.87 : 1.56, b = a + 0.38, z0 = side(s, 1.36, 1.39);
      m.scope("step", () => {
        B("frame", a, a + 0.05, 0.485, 0.9, z0);
        B("frame", b - 0.05, b, 0.485, 0.9, z0);
        for (const y of [0.46, 0.9]) B("yellow", a, b, y, y + 0.025, side(s, 1.29, 1.46));
        B("frameDark", a + 0.02, b - 0.02, 0.86, 0.899, side(s, 1.1, 1.3));
      });
    }
    // inside: motors and cross members close the view between the wheels
    B("under", -2.75, 2.75, 0.66, 1.092, [-0.62, 0.62]);
    for (const u of [-1.5, 1.5]) B("under", u - 0.36, u + 0.36, 0.2, 0.66, [-0.58, 0.58]);
    for (const u of [-1.05, 1.05]) B("under", u - 0.3, u + 0.3, 0.55, 1.0, [-0.98, 0.98]);
  });
}

export function cd781Under(m: MeshBuilder): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front end gear" : "rear end gear", () => endGear(m, e));
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e))); });
  m.scope("underframe", () => {
    tank(m);
    for (const e of [1, -1]) {
      m.scope("sole", () => block(m, "under", ...span(e, 1.6, 7.2), 1.1, FOOT - 0.008, -0.98, 0.98));
      for (const s of [-1, 1]) m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => hangings(m, e, s));
    }
  });
}
