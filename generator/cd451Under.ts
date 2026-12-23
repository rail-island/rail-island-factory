// What hangs below the floor and stands on the roof of the CD 451 and its trailer (emu451.ts), from
// the photographs in assets/cd-451/SOURCES.md. The bogies (a refurbished one stands free at Prague
// Holesovice): between the wheels a deep U-shaped plate, its ends rising past the axle boxes to the
// frame's beam, a coil spring standing on each end of it, a leaf spring pack across the middle,
// round axle-box covers and brake rigging outside. Low equipment boxes between the bogies.
// Roof: the raised spine from the headlamp, the resistor canopy with an open mouth at each end and
// upright vents along its sides, the side boards and the diamond pantograph over the inner bogie.
// Places are Factory x; the motor car's u through cd451Face.ts mx.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { diamond } from "./czElectricKit.ts";
import { CUT_451, FOOT_451, mx } from "./cd451Face.ts";
import { block, side } from "./vehicleParts.ts";

type P3 = [number, number, number];
export const WHEELBASE_451 = { motor: 2.5, trailer: 2.4 };
export const WHEEL_451 = { motor: 0.5, trailer: 0.46 };
/** The resistor canopy's ends, u, and its top. */
export const CANOPY_451: readonly [number, number] = [4.55, 13.3];
export const CANOPY_TOP = 4.14;

/** A plate seen from the side, between a lower and an upper line of (x, y) at the same x, from z0 to z1. */
function plate(m: MeshBuilder, mat: string, rows: ReadonlyArray<readonly [x: number, lo: number, hi: number]>, z0: number, z1: number): void {
  const quad = (a: P3, b: P3, c: P3, d: P3, n: P3) => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < rows.length; i++) {
    const [xa, la, ha] = rows[i]!;
    const [xb, lb, hb] = rows[i + 1]!;
    if (xb - xa < 1e-6) continue;
    for (const [z, n] of [[z0, -1], [z1, 1]] as const) quad([xa, la, z], [xb, lb, z], [xb, hb, z], [xa, ha, z], [0, 0, n]);
    quad([xa, ha, z0], [xb, hb, z0], [xb, hb, z1], [xa, ha, z1], [ha - hb, xb - xa, 0]);
    quad([xa, la, z0], [xb, lb, z0], [xb, lb, z1], [xa, la, z1], [lb - la, xa - xb, 0]);
  }
  const first = rows[0]!, last = rows[rows.length - 1]!;
  for (const [r, n] of [[first, -1], [last, 1]] as const) quad([r[0], r[1], z0], [r[0], r[2], z0], [r[0], r[2], z1], [r[0], r[1], z1], [n, 0, 0]);
}

/** A coil spring on side s: rings bulging and drawing in, flat behind where the frame hides it. */
function spring(m: MeshBuilder, x: number, z: number, s: number, y0: number, y1: number, r: number, coils: number): void {
  const out = (k: number): Array<[number, number]> => [-1, -0.5, 0.5, 1].map((u): [number, number] => [x + u * k, s * (z + Math.sqrt(1 - u * u) * k)]);
  const quad = (a: P3, b: P3, c: P3, d: P3, n: P3) => m.facets("spring", [a, b, c, a, c, d], n);
  const n = coils * 2;
  for (let i = 0; i < n; i++) {
    const p = out(i % 2 ? r : r * 0.8), q = out(i % 2 ? r * 0.8 : r);
    const ya = y0 + ((y1 - y0) * i) / n, yb = y0 + ((y1 - y0) * (i + 1)) / n;
    for (let k = 0; k < 3; k++) quad([p[k]![0], ya, p[k]![1]], [p[k + 1]![0], ya, p[k + 1]![1]], [q[k + 1]![0], yb, q[k + 1]![1]], [q[k]![0], yb, q[k]![1]], [k - 1, 0, s]);
    quad([p[0]![0], ya, p[0]![1]], [p[3]![0], ya, p[3]![1]], [q[3]![0], yb, q[3]![1]], [q[0]![0], yb, q[0]![1]], [0, 0, -s]);
  }
}

/** A wheelset: as the coach kit's, without the faces inside the wheels. */
function wheelset(m: MeshBuilder, x: number, r: number): void {
  const ay = r * Math.cos(Math.PI / 24);
  const axle = ngon(8, 0.08, 0, x, ay), wheel = ngon(24, r, Math.PI / 24, x, ay), disc = ngon(12, r * 0.78, 0, x, ay), hub = ngon(12, r * 0.4, 0, x, ay);
  m.sweep("wheel", "z", axle, -0.67, axle, 0.67, false);
  for (const s of [-1, 1]) {
    const [w0, w1] = side(s, 0.665, 0.8);
    m.sweep("steel", "z", wheel, w0, wheel, w1);
    m.facets("wheel", disc.flatMap((p, i): P3[] => { const j = (i + 1) % 12; return [[p[0], p[1], s * 0.803], [disc[j]![0], disc[j]![1], s * 0.803], [hub[j]![0], hub[j]![1], s * 0.84], [p[0], p[1], s * 0.803], [hub[j]![0], hub[j]![1], s * 0.84], [hub[i]![0], hub[i]![1], s * 0.84]]; }), [0, 0, s]);
    m.facets("wheel", hub.slice(1, -1).flatMap((p, i): P3[] => [[hub[0]![0], hub[0]![1], s * 0.84], [p[0], p[1], s * 0.84], [hub[i + 2]![0], hub[i + 2]![1], s * 0.84]]), [0, 0, s]);
  }
}

/** A round in the plane z. */
const flat = (g: Ring, z: number): P3[] => g.slice(1, -1).flatMap((v, i): P3[] => [[g[0]![0], g[0]![1], z], [v[0], v[1], z], [g[i + 2]![0], g[i + 2]![1], z]]);

/** One bogie at x. */
function bogie(m: MeshBuilder, x: number, motor: boolean): void {
  const r = motor ? WHEEL_451.motor : WHEEL_451.trailer;
  const ay = r * Math.cos(Math.PI / 24), wb = (motor ? WHEELBASE_451.motor : WHEELBASE_451.trailer) / 2, top = CUT_451 - 0.006;
  for (const d of [-wb, wb]) m.scope("wheelset", () => wheelset(m, x + d, r));
  // the plate's inner opening, its uprights and the foot's round corners
  const half = wb - 0.24;
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const Z = (a: number, b: number) => side(s, a, b);
      const lower: Array<[number, number, number]> = [[-half, 0.4, top], [-half + 0.04, 0.24, top], [-half + 0.12, 0.17, top], [-half + 0.18, 0.15, top], [-half + 0.19, 0.147, 0.4], [-half + 0.24, 0.14, 0.36]];
      const rows = [...lower, ...lower.map(([a, b, h]): [number, number, number] => [-a, b, h]).reverse()].map(([a, b, h]): [number, number, number] => [x + a, b, h]);
      m.scope("u plate", () => plate(m, "bogieFrame", rows, ...Z(1.0, 1.1)));
      // the frame's beam over it, from end to end behind the body's edge
      m.scope("beam", () => {
        block(m, "bogieFrame", x - wb - 0.5, x + wb + 0.5, 0.62, top, ...Z(0.88, 0.998));
        for (const k of [-1, 1]) {
          // the horn over each axle box, and the brake rigging outside the wheel
          const A = x + k * wb;
          block(m, "bogieFrame", A - 0.25, A + 0.25, 0.61, top, ...Z(1.0, 1.08));
          block(m, "bogieFrame", A + k * 0.27 - 0.05, A + k * 0.27 + 0.05, 0.3, 0.62, ...Z(0.9, 1.05));
          block(m, "axleBox", A - 0.17, A + 0.17, 0.27, 0.31, ...Z(0.86, 1.1));
          m.rod("bogieFrame", [A + k * 0.42, 0.68, s * 1.0], [A + k * 0.46, 0.33, s * 1.0], 0.03, 4);
          m.rod("bogieFrame", [A + k * 0.22, 0.29, s * 1.03], [A + k * 0.56, 0.32, s * 1.03], 0.024, 4);
        }
      });
      m.scope("springs", () => {
        for (const k of [-1, 1]) {
          spring(m, x + k * (half - 0.33), 0.985, s, 0.37, top, 0.125, 3);
          block(m, "bogieFrame", x + k * (half - 0.33) - 0.14, x + k * (half - 0.33) + 0.14, 0.33, 0.372, ...Z(0.86, 1.115));
        }
        // the leaves across the car, their ends seen in the opening
        for (let i = 0; i < 2; i++) block(m, "spring", x - 0.32 + i * 0.03, x + 0.32 - i * 0.03, 0.52 - i * 0.06, 0.57 - i * 0.06, ...Z(0.5, 1.12 - i * 0.05));
        m.rod("axleBox", [x - 0.36, 0.41, s * 0.93], [x + 0.36, 0.41, s * 0.93], 0.045, 6);
      });
      m.scope("axle boxes", () => {
        for (const k of [-1, 1]) {
          const A = x + k * wb;
          block(m, "axleBox", A - 0.15, A + 0.15, ay - 0.13, ay + 0.15, ...Z(0.85, 1.07));
          const cap = ngon(10, 0.135, 0, A, ay), hub = ngon(6, 0.06, 0, A, ay);
          const [a, b] = Z(1.07, 1.15);
          m.sweep("axleBox", "z", cap, a, cap, b, false);
          m.facets("axleBox", flat(cap, s * 1.15), [0, 0, s]);
          m.facets("steel", flat(hub, s * 1.156), [0, 0, s]);
        }
        // the bolts through the plate's corners
        for (const k of [-1, 1]) { const g = ngon(6, 0.028, 0, x + k * (half - 0.27), 0.27); m.facets("steel", flat(g, s * 1.106), [0, 0, s]); }
      });
    }
    block(m, "bogieFrame", x - 0.36, x + 0.36, 0.36, top, -0.6, 0.6);
    block(m, "bogieFrame", x - 0.5, x + 0.5, 0.17, 0.3, -0.98, 0.98);
    for (const k of [-1, 1]) block(m, "bogieFrame", x + k * (wb + 0.55) - 0.04, x + k * (wb + 0.55) + 0.04, 0.56, top - 0.01, -0.99, 0.99);
  });
  if (motor)
    m.scope("traction motors", () => {
      for (const d of [-0.68, 0.68]) block(m, "motor", x + d - 0.27, x + d + 0.27, 0.22, 0.68, -0.6, 0.6);
    });
}

/** Bogies at `pivots` (Factory x, front first), the floor's frame and the boxes between them. */
export function under451(c: Coach, motor: boolean, pivots: readonly [number, number]): void {
  const m = c.m;
  m.scope("running gear", () => {
    pivots.forEach((x, i) => m.scope(`bogie ${i + 1}`, () => m.bogie(() => bogie(m, x, motor))));
  });
  m.scope("underframe", () => {
    const [f, r] = pivots;
    const T = FOOT_451 - 0.004;
    const at = (t: number) => r + (f - r) * t;
    m.scope("frame", () => {
      block(m, "underframe", at(0.115), at(0.885), 0.44, T, -0.62, 0.62);
      for (const s of [-1, 1]) block(m, "underframe", at(0.115), at(0.885), 0.5, T, ...side(s, 1.2, 1.4));
      // the body's corners behind the inner bogies' ends
      for (const [e, x] of motor ? [[-1, r]] as const : [[-1, r], [1, f]] as const) block(m, "underframe", x + e * 1.95 - 0.06, x + e * 1.95 + 0.06, 0.4, CUT_451 - 0.004, -1.0, 1.0);
    });
    m.scope("equipment boxes", () => {
      const list: Array<[number, number, number, string]> = motor
        ? [[0.15, 0.24, 0.24, "boxDark"], [0.27, 0.42, 0.2, "boxGrey"], [0.45, 0.52, 0.28, "boxDark"], [0.55, 0.7, 0.2, "boxGrey"], [0.73, 0.84, 0.26, "boxDark"]]
        : [[0.2, 0.28, 0.3, "boxDark"], [0.36, 0.48, 0.26, "boxGrey"], [0.68, 0.78, 0.3, "boxDark"]];
      for (const s of [-1, 1])
        for (const [a, b, y, mat] of list) {
          // the other side mirrors them about the middle
          const [p, q] = s > 0 ? [a, b] : [1 - b, 1 - a];
          block(m, mat, at(p), at(q), y, T - 0.006, ...side(s, 0.5, 1.24));
          for (const t of [0.33, 0.67]) { const x = at(p + (q - p) * t); const [y0, y1, z] = [y + 0.02, T - 0.012, s * 1.247]; m.facets("underframe", [[x - 0.012, y0, z], [x + 0.012, y0, z], [x + 0.012, y1, z], [x - 0.012, y0, z], [x + 0.012, y1, z], [x - 0.012, y1, z]], [0, 0, s]); }
        }
      for (const s of [-1, 1]) {
        const x = at(s > 0 ? 0.6 : 0.4);
        if (!motor) m.rod("tank", [x - 0.9, 0.36, s * 0.95], [x + 0.9, 0.36, s * 0.95], 0.17, 12);
        m.rod("underframe", [at(0.13), 0.46, s * 1.32], [at(0.87), 0.46, s * 1.32], 0.022, 5);
      }
    });
  });
}

/** The motor car's roof. */
export function roof451(m: MeshBuilder, pantographX: number): void {
  const across = (h: Array<[number, number]>): Ring => [...h, ...h.map(([z, y]): [number, number] => [-z, y]).reverse()];
  const quad = (mat: string, a: P3, b: P3, c: P3, d: P3, n: P3) => m.facets(mat, [a, b, c, a, c, d], n);
  m.scope("roof equipment", () => {
    m.scope("spine", () => {
      const wide = across([[0.29, 3.82], [0.29, 3.95], [0.27, 3.96]]), lamp = across([[0.3, 3.76], [0.26, 3.94], [0.24, 3.948]]);
      m.sweep("canopyPale", "x", wide, mx(CANOPY_451[0] + 0.5), wide, mx(0.2));
      m.sweep("canopyPale", "x", wide, mx(0.2), lamp, mx(-1.62));
    });
    m.scope("ventilator", () => {
      // the canopy: a shallow vault on upright sides, open at both ends, its mouths leaning out over the roof
      const [uf, ur] = CANOPY_451;
      const vault: Array<[number, number]> = [[1.03, 3.63], [1.0, 3.88], [0.93, 3.98], [0.72, 4.07], [0.4, 4.12], [0, CANOPY_TOP]];
      const ring = [...vault, ...vault.slice(0, -1).map(([z, y]): [number, number] => [-z, y]).reverse()];
      const inner = ring.map(([z, y]): [number, number] => [z * 0.955, y - 0.035]);
      // the mouths' planes: further out at the top
      const lean = (y: number): number => Math.max(0, y - 3.63) * 0.8;
      const front = (y: number, back: number): number => mx(uf + 0.4) + lean(y) - back;
      const rear = (y: number, back: number): number => mx(ur - 0.25) - lean(y) * 0.5 + back;
      const vaulted = (mat: string, r: Array<[number, number]>, xa: (y: number) => number, xb: (y: number) => number, k: number) => {
        for (let i = 0; i + 1 < r.length; i++) {
          const p = r[i]!, q = r[i + 1]!;
          quad(mat, [xa(p[1]), p[1], p[0]], [xb(p[1]), p[1], p[0]], [xb(q[1]), q[1], q[0]], [xa(q[1]), q[1], q[0]], [0, k * ((p[1] + q[1]) / 2 - 3.5), (k * (p[0] + q[0])) / 2]);
        }
      };
      vaulted("canopy", ring, (y) => rear(y, 0), (y) => front(y, 0), 1);
      for (const [mouth, e] of [[front, 1], [rear, -1]] as Array<[(y: number, back: number) => number, number]>) {
        vaulted("roofGap", inner, (y) => mouth(y, 0.75), (y) => mouth(y, 0), -1);
        for (let i = 0; i + 1 < ring.length; i++) { const p = ring[i]!, q = ring[i + 1]!, u = inner[i]!, v = inner[i + 1]!; quad("canopy", [mouth(p[1], 0), p[1], p[0]], [mouth(q[1], 0), q[1], q[0]], [mouth(v[1], 0), v[1], v[0]], [mouth(u[1], 0), u[1], u[0]], [e, 0, 0]); }
        // the resistors' dark front inside the mouth
        const W = (q: [number, number]): P3 => [mouth(q[1], 0.75), q[1], q[0]];
        m.facets("roofGap", inner.slice(1, -1).flatMap((v, i): P3[] => [W(inner[0]!), W(v), W(inner[i + 2]!)]), [e, 0, 0]);
      }
      const over = ring.map(([z, y]): [number, number] => [z * 1.004, y + 0.004]);
      for (let i = 1; i < 6; i++) { const x = mx(uf + 0.4 + (i * (ur - uf - 0.65)) / 6); vaulted("roofLip", over, () => x - 0.012, () => x + 0.012, 1); }
      // the plates over the middle
      block(m, "canopyPale", mx(12.2), mx(6.4), 4.1, 4.155, -0.3, 0.3);
      m.scope("louvres", () => {
        for (const s of [-1, 1])
          for (let i = 0; i < 14; i++) {
            const a = mx(5.55 + i * 0.52 + 0.36), b = mx(5.55 + i * 0.52);
            const P = (x: number, t: number, out: number): P3 => [x, 3.69 + t * 0.19, s * (1.0229 - t * 0.0229 + out)];
            // a round-shouldered slot under its hood
            const [c0, c1] = [a + 0.07, b - 0.07];
            m.facets("roofGap", [P(a, 0, 0.006), P(b, 0, 0.006), P(b, 0.65, 0.006), P(a, 0, 0.006), P(b, 0.65, 0.006), P(c1, 1, 0.006), P(a, 0, 0.006), P(c1, 1, 0.006), P(c0, 1, 0.006), P(a, 0, 0.006), P(c0, 1, 0.006), P(a, 0.65, 0.006)], [0, 0, s]);
            for (const t of [0.35, 0.68]) { const x = a + (b - a) * t; quad("canopy", P(x - 0.02, 0, 0.012), P(x + 0.02, 0, 0.012), P(x + 0.02, 0.96, 0.012), P(x - 0.02, 0.96, 0.012), [0, 0, s]); }
          }
      });
    });
    m.scope("side boards", () => {
      for (const s of [-1, 1]) block(m, "roofLip", mx(20.0), mx(CANOPY_451[1] - 0.02), 3.58, 3.8, ...side(s, 1.0, 1.04));
      for (const u of [14.4, 16.0]) block(m, "roofLip", mx(u) - 0.03, mx(u) + 0.03, 3.68, 3.89, -0.995, 0.995);
      block(m, "canopyPale", mx(16.1), mx(14.3), 3.86, 3.91, -0.4, 0.4);
    });
    m.scope("pantographs", () => m.scope("pantograph", () => diamond(m, { xc: pantographX, roofY: 3.86, baseY: 4.12, raised: true, arm: 1.5 })));
    m.scope("pantograph drive", () => m.rod("tank", [pantographX - 0.5, 4.07, 0], [pantographX + 0.5, 4.07, 0], 0.13, 10));
    m.scope("roof line", () => { m.rod("insulator", [pantographX + 0.85, 3.78, 0.55], [pantographX + 0.85, 4.15, 0.55], 0.05, 8); m.rod("tank", [pantographX + 0.85, 4.13, 0.55], [mx(CANOPY_451[1] - 0.05), 4.0, 0.55], 0.014, 4); });
  });
}
