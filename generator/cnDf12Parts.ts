// Drawing helpers and the running gear of the China Railways DF12 (cnDf12.ts): flat walls in plan
// that paint, louvres and brush-stroke lettering are laid on, the "Dongfeng" script, the bogies,
// the battery and fuel box and the fittings under the frame.
//
// Metres, +X toward the short hood, +Y up, +Z right, rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, coil, extrude, side } from "./dieselParts.ts";

export type Pt = readonly [number, number];

/** An upright wall in plan: the point u along (tx, tz) from (x0, z0), d off it along (nx, nz). */
export interface Wall {
  x0: number;
  z0: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
}

/** The side s wall at |z| = half; u is x itself. */
export const sideWall = (s: number, half: number): Wall => ({ x0: 0, z0: s * half, tx: 1, tz: 0, nx: 0, nz: s });
/** The end wall at x facing e; u runs from the viewer's left to right about the middle. */
export const endWall = (e: number, x: number): Wall => ({ x0: x, z0: 0, tx: 0, tz: -e, nx: e, nz: 0 });

/** A wall from plan point a to b, facing away from the vehicle's middle line at x = 0, z = 0. */
export function wallFrom(a: Pt, b: Pt): Wall {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
  const f = -tz * a[0] + tx * a[1] > 0 ? 1 : -1;
  return { x0: a[0], z0: a[1], tx, tz, nx: -tz * f, nz: tx * f };
}

export const on = (w: Wall, u: number, y: number, d: number): Vec3 => [w.x0 + w.tx * u + w.nx * d, y, w.z0 + w.tz * u + w.nz * d];

/** A convex (u, y) outline painted d off the wall. */
export function patch(m: MeshBuilder, mat: string, w: Wall, q: readonly Pt[], d: number): void {
  const p = q.map(([u, y]): Vec3 => on(w, u, y, d));
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, pts, [w.nx, 0, w.nz]);
}

export const box4 = (u0: number, u1: number, y0: number, y1: number): Pt[] => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];

/** A plate standing from the wall to d off it. */
export function panel(m: MeshBuilder, mat: string, w: Wall, q: readonly Pt[], d: number, d0 = -0.01): void {
  m.slab(mat, q.map(([u, y]): Vec3 => on(w, u, y, d)), [-w.nx * (d - d0), 0, -w.nz * (d - d0)]);
}

/** Thin upright seams (door edges) in one wall. */
export function seams(m: MeshBuilder, mat: string, w: Wall, us: readonly number[], y0: number, y1: number, d = 0.002): void {
  for (const u of us) patch(m, mat, w, box4(u - 0.008, u + 0.008, y0, y1), d);
}

/** The stretches of u0..u1 at one height, each with its paint. */
export type SlatPaint = (u0: number, u1: number, y: number) => ReadonlyArray<readonly [number, number, string]>;

/**
 * A louvre: `n` pressed slats leaning out downward over a `back`, each slat's outer face in the
 * wall's own paint (`slat`, split where a stripe crosses it) and its under side in `under`.
 */
export function louvre(m: MeshBuilder, w: Wall, u0: number, u1: number, y0: number, y1: number, n: number, back: string, under: string, slat: SlatPaint, open = 0.3, reach = 0.02, d = 0.006): void {
  patch(m, back, w, box4(u0, u1, y0, y1), d);
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const lo = y0 + i * h + h * open, hi = y0 + (i + 1) * h;
    for (const [a, b, mat] of slat(u0, u1, (lo + hi) / 2)) {
      const p = [on(w, a, lo, d + reach), on(w, b, lo, d + reach), on(w, b, hi, d + 0.001), on(w, a, hi, d + 0.001)] as const;
      m.facets(mat, [p[0], p[1], p[2], p[0], p[2], p[3]], [w.nx, 0.3, w.nz]);
    }
    const q = [on(w, u0, lo, d + reach), on(w, u1, lo, d + reach), on(w, u1, lo, d + 0.001), on(w, u0, lo, d + 0.001)] as const;
    m.facets(under, [q[0], q[1], q[2], q[0], q[2], q[3]], [0, -1, 0]);
  }
}

// --- lettering --------------------------------------------------------------------------------------------

/** A polyline of brush width t as mitred quads. */
function stroke(line: readonly Pt[], t: number): Pt[][] {
  const n = line.length;
  const normal = (i: number): Pt => {
    const [a, b] = [line[i]!, line[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  const left: Pt[] = [], right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p = normal(Math.max(0, i - 1)), q = normal(Math.min(n - 2, i));
    const k = Math.max(0.45, 1 + p[0] * q[0] + p[1] * q[1]);
    const o: Pt = [((p[0] + q[0]) / k) * (t / 2), ((p[1] + q[1]) / k) * (t / 2)];
    left.push([line[i]![0] + o[0], line[i]![1] + o[1]]);
    right.push([line[i]![0] - o[0], line[i]![1] - o[1]]);
  }
  const out: Pt[][] = [];
  for (let i = 1; i < n; i++) out.push([left[i - 1]!, right[i - 1]!, right[i]!, left[i]!]);
  return out;
}

// The two characters "Dong Feng" as Ziyang writes them on the hood ends, traced from DF12 0059
// in millimetres from the character's own lower left corner.
const DONG: ReadonlyArray<readonly Pt[]> = [
  [[133, 487], [120, 418], [90, 290], [77, 195], [87, 121], [144, 208], [160, 268]],
  [[198, 472], [204, 428], [143, 348], [0, 215]],
  [[139, 268], [152, 190], [162, 55]],
  [[98, 100], [53, 26], [77, 0]],
  [[230, 213], [253, 191], [198, 88]],
];
const FENG: ReadonlyArray<readonly Pt[]> = [
  [[55, 165], [40, 93], [0, 38]],
  [[104, 201], [138, 165], [85, 85], [103, 27]],
  [[136, 226], [209, 283], [316, 325], [324, 286], [212, 166], [160, 60], [172, 21], [298, 55], [292, 95], [218, 164]],
];

/** "Dong Feng" on wall w: each character's lower left corner given, `k` times the hood end's size. */
export function dongfeng(m: MeshBuilder, mat: string, w: Wall, dong: Pt, feng: Pt, k: number, t: number, d: number): void {
  for (const [glyph, at] of [[DONG, dong], [FENG, feng]] as const)
    for (const line of glyph)
      for (const q of stroke(line.map(([a, b]): Pt => [at[0] + (a / 1000) * k, at[1] + (b / 1000) * k]), t)) patch(m, mat, w, q, d);
}

/** Free strokes on a wall (the angle brackets beside the "12"). */
export function strokes(m: MeshBuilder, mat: string, w: Wall, lines: ReadonlyArray<readonly Pt[]>, t: number, d: number): void {
  for (const line of lines) for (const q of stroke(line, t)) patch(m, mat, w, q, d);
}

// --- running gear --------------------------------------------------------------------------------------------

/** Axles 1.8 m apart, 1.05 m wheels (published). */
const AXLES = [-1.8, 0, 1.8] as const;
const WHEEL_R = 0.525;

/**
 * The DF4 family's three-axle bogie: a box-section frame over the axle boxes, each box on a coil
 * outward of it with its thrust link and brake hanger on the other side, the round brake cylinders
 * level with the frame, upright dampers at the end axles and the traction motors between the wheels.
 */
export function df12Bogie(m: MeshBuilder, xc: number): void {
  m.bogie(() => {
    const N = 20;
    const ay = WHEEL_R * Math.cos(Math.PI / N);
    for (const dx of AXLES)
      m.scope("wheelset", () => {
        const x = xc + dx;
        const axle = ngon(8, 0.09, 0, x, ay);
        m.sweep("gearDark", "z", axle, -0.7, axle, 0.7, false);
        for (const s of [-1, 1]) {
          extrude(m, "tyre", "z", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
          patch(m, "wheelDisc", sideWall(s, 0.8), ngon(16, WHEEL_R * 0.88, 0, x, ay), 0.004);
          m.scope("axle box", () => {
            extrude(m, "gear", "z", ngon(10, 0.2, Math.PI / 10, x, ay), side(s, 0.82, 1.18));
            extrude(m, "gearLight", "z", ngon(8, 0.14, Math.PI / 8, x, ay), side(s, 1.18, 1.24));
            // the arms the coil and the link stand on
            extrude(m, "gear", "z", [[x - 0.6, ay - 0.2], [x + 0.6, ay - 0.2], [x + 0.6, ay - 0.13], [x + 0.18, ay + 0.02], [x - 0.18, ay + 0.02], [x - 0.6, ay - 0.13]], side(s, 0.94, 1.14));
          });
        }
      });
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        extrude(m, "gear", "z", [[xc - 2.45, 0.86], [xc - 2.3, 0.8], [xc + 2.3, 0.8], [xc + 2.45, 0.86], [xc + 2.45, 1.02], [xc - 2.45, 1.02]], side(s, 0.92, 1.16));
        // the pedestals between the axles, the frame's ends
        for (const dx of [-0.9, 0.9]) extrude(m, "gear", "z", [[xc + dx - 0.1, 0.42], [xc + dx + 0.1, 0.42], [xc + dx + 0.26, 0.8], [xc + dx - 0.26, 0.8]], side(s, 0.9, 1.08));
      }
      for (const dx of [-2.38, -0.9, 0.9, 2.38]) block(m, "gearDark", xc + dx - 0.07, xc + dx + 0.07, 0.72, 1.0, -0.92, 0.92);
    });
    m.scope("springs", () => {
      for (const s of [-1, 1])
        for (const dx of AXLES) {
          const out = dx === 0 ? s : Math.sign(dx);
          coil(m, "gearLight", xc + dx + out * 0.42, s * 1.06, ay - 0.13, 0.8, 0.135, 3, 8);
          m.rod("gear", [xc + dx - out * 0.5, 0.42, s * 1.08], [xc + dx - out * 0.42, 0.82, s * 1.08], 0.055, 6);
          // the brake block on its hanger beside the wheel's tread
          extrude(m, "gearDark", "z", [[xc + dx - out * 0.6, 0.3], [xc + dx - out * 0.52, 0.3], [xc + dx - out * 0.55, 0.72], [xc + dx - out * 0.65, 0.72]], side(s, 0.68, 0.98));
        }
    });
    m.scope("dampers", () => {
      for (const s of [-1, 1])
        for (const dx of [-1.62, 1.62]) {
          m.prism("gearDark", ngon(8, 0.065, 0, xc + dx, s * 1.24), 0.62, 0.98);
          m.cap("gearDark", ngon(8, 0.065, 0, xc + dx, s * 1.24), 0.62, false);
          m.prism("gear", ngon(8, 0.08, 0, xc + dx, s * 1.24), 0.82, 0.96);
          m.cap("gear", ngon(8, 0.08, 0, xc + dx, s * 1.24), 0.82, false);
        }
    });
    m.scope("brake cylinders", () => {
      for (const s of [-1, 1])
        for (const dx of [-2.1, -0.95, 0.95, 2.1]) {
          extrude(m, "gear", "z", ngon(8, 0.13, Math.PI / 8, xc + dx, 0.98), side(s, 1.0, 1.26));
          patch(m, "gearDark", sideWall(s, 1.26), ngon(8, 0.07, 0, xc + dx, 0.98), 0.004);
        }
    });
    m.scope("traction motors", () => {
      for (const dx of AXLES) {
        const motor = ngon(10, 0.3, 0, xc + dx + (dx > 0.1 ? -0.55 : 0.55), ay + 0.05);
        m.sweep("gearDark", "z", motor, -0.55, motor, 0.55);
      }
    });
  });
}

/** What hangs under the frame: the centre brackets, the battery and fuel box, the sand and air vessels. */
export function df12Underframe(m: MeshBuilder, foot: number): void {
  m.scope("frame beams", () => {
    for (const s of [-1, 1]) block(m, "gearDark", -8.9, 8.9, 1.03, 1.5, ...side(s, 0.84, 1.1));
    for (const x of [-7.35, -3.2, 3.2, 7.35]) block(m, "gearDark", x - 0.15, x + 0.15, foot - 0.12, 1.5, -0.84, 0.84);
  });
  // the brackets the bogies' side links hang from: a plate with a lifting eye and an arm to one side
  m.scope("bogie brackets", () => {
    for (const [s, x, dir] of [[1, 5.02, 1], [1, -5.42, -1], [-1, 6.78, -1], [-1, -4.92, -1]] as const)
      m.scope(`${x > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
        const q = (pts: Ring): Ring => pts.map(([u, y]) => [x + dir * u, y]);
        const z = side(s, 1.2, 1.42);
        extrude(m, "gearLight", "z", q([[0, foot], [0, 0.95], [0.13, 0.83], [0.6, 0.83], [0.6, foot]]), z);
        extrude(m, "gearLight", "z", q([[0.6, foot], [0.6, 1.0], [0.72, 1.12], [1.2, 1.16], [1.2, foot]]), z);
        extrude(m, "gear", "z", q([[0.16, 0.83], [0.32, 0.6], [0.42, 0.6], [0.56, 0.83]]), side(s, 1.24, 1.38));
        const eye = sideWall(s, 1.42);
        patch(m, "gearDark", eye, ngon(12, 0.085, 0, x + dir * 0.3, 1.07), 0.004);
        patch(m, "gear", eye, ngon(10, 0.05, 0, x + dir * 0.3, 1.07), 0.008);
      });
  });
  m.scope("battery and fuel box", () => {
    const sec: Ring = [[-0.95, 0.21], [0.95, 0.21], [1.36, 0.42], [1.36, 1.02], [-1.36, 1.02], [-1.36, 0.42]];
    m.sweep("tank", "x", sec, -2.02, sec, 2.02);
    const end: Ring = sec.map(([z, y]): [number, number] => [z * 0.84, y < 0.3 ? 0.27 : y]);
    m.sweep("tank", "x", end, -2.45, sec, -2.02);
    m.sweep("tank", "x", sec, 2.02, end, 2.45);
    for (const s of [-1, 1]) {
      const w = sideWall(s, 1.36);
      seams(m, "gearDark", w, [-1.9, -1.3, -0.68, -0.05, 0.58, 1.2, 1.82], 0.44, 0.94, 0.003);
      for (const x of [-1.6, -0.98, -0.36, 0.27, 0.89, 1.51]) {
        block(m, "latch", x - 0.025, x + 0.025, 0.76, 0.93, ...side(s, 1.35, 1.385));
        for (const y of [0.6, 0.65, 0.7]) patch(m, "gearDark", w, box4(x - 0.06, x + 0.06, y, y + 0.018), 0.003);
      }
      block(m, "gearLight", -2.0, 2.0, 0.95, 0.99, ...side(s, 1.35, 1.4));
    }
  });
  // the round vessels ahead of and behind each bogie, their bottoms drawn in
  m.scope("vessels", () => {
    for (const s of [-1, 1])
      for (const x of [-8.3, -2.95, 2.95, 8.3]) {
        const r = Math.abs(x) > 5 ? 0.4 : 0.42;
        const ring = (k: number): Ring => ngon(12, r * k, 0, x, s * 0.92);
        m.loft("vessel", ring(1), 0.45, ring(1), 0.77);
        m.loft("gear", ring(0.62), 0.32, ring(1), 0.45, false);
        m.cap("gear", ring(0.62), 0.32, false);
        block(m, "gearDark", x - 0.1, x + 0.1, 0.77, foot, ...side(s, 0.8, 1.0));
      }
  });
}
