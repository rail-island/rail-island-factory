// The running gear and the ends of the DRG E 94 (deE94.ts), measured on photographs through fitted cameras
// (assets/drg-e94/SOURCES.md): two three-axle bogies whose deep outside plate frames hide all but the feet of
// the wheels, four sandboxes a side, a drum-shaped cover on every axle with its spring over it, the air tank
// under the hood; the buffer beam with its two lamps and the guard bar over the rail.
// Metres, +X forward (the end the photographs number 2), +Y up, +Z right; e = +-1 the end, s = +-1 the side.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";

type Pt = readonly [number, number];

/** The bogie pivots, the axles' |x| (total wheelbase 13.70 m, 2.45 m and 2.15 m apart) and the wheels. */
export const PIVOT = 5.0;
export const AXLES = [6.85, 4.4, 2.25] as const;
export const WHEEL_R = 0.625;
/** The bogie frame's outer face, its top, and the sandboxes' middles along the bogie. */
export const FRAME_Z = 1.05;
export const FRAME_TOP = 1.2;
export const SANDBOXES = [7.36, 5.62, 3.36, 1.63] as const;

/** A box between two |x| at end e. */
export function box(m: MeshBuilder, mat: string, e: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  block(m, mat, e > 0 ? x0 : -x1, e > 0 ? x1 : -x0, y0, y1, z0, z1);
}
/** A flat polygon facing `n`. */
export function face(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  const t: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) t.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, t, n);
}

/** A lug on a side face: a block from |z| = z0 out to z1 without the face it stands on (`end` +-1: with that end only). */
export function lug(m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, y1: number, s: number, z0: number, z1: number, end = 0): void {
  const [i, o] = [s * z0, s * z1];
  face(m, mat, [[x0, y0, o], [x1, y0, o], [x1, y1, o], [x0, y1, o]], [0, 0, s]);
  face(m, mat, [[x0, y1, i], [x1, y1, i], [x1, y1, o], [x0, y1, o]], [0, 1, 0]);
  face(m, mat, [[x0, y0, i], [x1, y0, i], [x1, y0, o], [x0, y0, o]], [0, -1, 0]);
  if (end <= 0) face(m, mat, [[x0, y0, i], [x0, y1, i], [x0, y1, o], [x0, y0, o]], [-1, 0, 0]);
  if (end >= 0) face(m, mat, [[x1, y0, i], [x1, y1, i], [x1, y1, o], [x1, y0, o]], [1, 0, 0]);
}
/** A drum lying across the car: its rim and its outer face, open where it stands on the frame. */
function drumZ(m: MeshBuilder, mat: string, q: Ring, s: number, z0: number, z1: number, cx: number, cy: number): void {
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!, b = q[(i + 1) % q.length]!;
    face(m, mat, [[a[0], a[1], s * z0], [b[0], b[1], s * z0], [b[0], b[1], s * z1], [a[0], a[1], s * z1]], [(a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cy, 0]);
  }
  face(m, mat, q.map(([x, y]): Vec3 => [x, y, s * z1]), [0, 0, s]);
}

/** The frame's outline from its outer end inward, the lower edge: horn plates down over the three axles, arches between. */
const LOWER: readonly Pt[] = [
  [8.2, 0.74], [7.84, 0.68], [7.72, 0.53], [7.47, 0.53], [7.2, 0.34], [7.2, 0.24], [6.4, 0.24], [6.4, 0.35], [6.15, 0.5], [5.15, 0.5], [4.86, 0.35], [4.86, 0.24],
  [3.96, 0.24], [3.96, 0.35], [3.7, 0.5], [3.05, 0.5], [2.72, 0.35], [2.72, 0.24], [1.8, 0.24], [1.8, 0.36], [1.42, 0.5], [1.28, 0.7],
];

/** The outside frame of one side: the plate's outer and inner faces and its lower edge. */
function framePlate(m: MeshBuilder, e: number, s: number): void {
  const z = s * FRAME_Z, zi = s * (FRAME_Z - 0.05);
  for (let i = 1; i < LOWER.length; i++) {
    const a = LOWER[i - 1]!, b = LOWER[i]!;
    const drop = Math.abs(a[0] - b[0]) < 1e-6;
    if (!drop) {
      face(m, "gear", [[e * a[0], a[1], z], [e * b[0], b[1], z], [e * b[0], FRAME_TOP, z], [e * a[0], FRAME_TOP, z]], [0, 0, s]);
      face(m, "gear", [[e * a[0], a[1], zi], [e * b[0], b[1], zi], [e * b[0], FRAME_TOP, zi], [e * a[0], FRAME_TOP, zi]], [0, 0, -s]);
    }
    const n: Vec3 = drop ? [e * (b[1] < a[1] ? 1 : -1), 0, 0] : [e * (b[1] - a[1]) * -1, -Math.abs(a[0] - b[0]), 0];
    face(m, "gearDark", [[e * a[0], a[1], z], [e * b[0], b[1], z], [e * b[0], b[1], zi], [e * a[0], a[1], zi]], n);
  }
  face(m, "gear", [[e * 8.2, 0.74, z], [e * 8.2, 0.74, zi], [e * 8.2, FRAME_TOP, zi], [e * 8.2, FRAME_TOP, z]], [e, 0, 0]);
  face(m, "gear", [[e * 1.28, 0.7, z], [e * 1.28, 0.7, zi], [e * 1.28, FRAME_TOP, zi], [e * 1.28, FRAME_TOP, z]], [-e, 0, 0]);
  face(m, "gearDark", [[e * 8.2, FRAME_TOP, z], [e * 1.28, FRAME_TOP, z], [e * 1.28, FRAME_TOP, zi], [e * 8.2, FRAME_TOP, zi]], [0, 1, 0]);
}

/** A sandbox: the lid, the upright upper part and the hopper tapering down to its outlet. */
function sandbox(m: MeshBuilder, e: number, s: number, x: number, w: number): void {
  const cx = e * x, h = w / 2, zi = s * (FRAME_Z - 0.02);
  // half widths and outer faces from the outlet up to the lid; the outer corners are cut off
  const rows: ReadonlyArray<readonly [number, number, number]> = [[0.55, h * 0.55, 1.22], [0.84, h, 1.36], [1.03, h, 1.36], [1.065, h - 0.04, 1.32]];
  const ring = ([y, hx, z]: readonly [number, number, number]): Vec3[] => [[cx - hx, y, zi], [cx - hx, y, s * (z - 0.05)], [cx - hx + 0.05, y, s * z], [cx + hx - 0.05, y, s * z], [cx + hx, y, s * (z - 0.05)], [cx + hx, y, zi]];
  const dirs: Vec3[] = [[-1, 0, 0], [-1, 0, s], [0, 0, s], [1, 0, s], [1, 0, 0]];
  for (let i = 1; i < rows.length; i++) {
    const a = ring(rows[i - 1]!), b = ring(rows[i]!);
    for (let k = 0; k < 5; k++) face(m, "sand", [a[k]!, a[k + 1]!, b[k + 1]!, b[k]!], dirs[k]!);
  }
  face(m, "sand", ring(rows[3]!), [0, 1, 0]);
  face(m, "gearDark", ring(rows[0]!), [0, -1, 0]);
  // the filler's lid, the clamp down the front and the outlet's pipes toward the wheels
  lug(m, "gearLight", cx - 0.09, cx + 0.09, 1.06, 1.09, s, 1.12, 1.27);
  lug(m, "gearDark", cx - 0.018, cx + 0.018, 0.66, 0.99, s, 1.27, 1.372);
  lug(m, "gear", cx - h * 0.8, cx + h * 0.8, 0.52, 0.56, s, FRAME_Z - 0.01, 1.2);
  for (const d of [-1, 1]) m.rod("gear", [cx + d * h * 0.7, 0.54, s * 1.13], [cx + d * (h + 0.1), 0.27, s * 1.02], 0.024, 3);
}

/** An axle's cover: the drum with its flat foot, the bolted lid, the ribs of the guides beside it, the spring over it. */
function axleCover(m: MeshBuilder, e: number, s: number, x: number, drive: boolean): void {
  const y = 0.59, cx = e * x, r = 0.25;
  const drum: Ring = [];
  for (let i = 0; i <= 8; i++) {
    const a = -0.42 + (i / 8) * (Math.PI + 0.84);
    drum.push([cx + r * Math.cos(a), y + r * Math.sin(a)]);
  }
  drum.push([cx - 0.2, y - 0.26], [cx + 0.2, y - 0.26]);
  drumZ(m, "cover", drum, s, FRAME_Z - 0.01, 1.2, cx, y);
  drumZ(m, "coverLid", ngon(8, 0.185, 0, cx, y), s, 1.2, 1.235, cx, y);
  if (drive) {
    drumZ(m, "cover", ngon(8, 0.09, 0, cx, y), s, 1.235, 1.3, cx, y);
    m.rod("gear", [cx - e * 0.06, y, s * 1.27], [e * (x - 0.72), y, s * 1.27], 0.018, 5);
  }
  for (const d of [-1, 1])
    for (let k = 0; k < 3; k++) lug(m, "gear", Math.min(cx + d * 0.2, cx + d * 0.34), Math.max(cx + d * 0.2, cx + d * 0.34), 0.43 + k * 0.12, 0.5 + k * 0.12, s, FRAME_Z - 0.01, 1.13, d);
  // the leaf spring, its buckle and its two hangers
  const [zi, zo] = [s * (FRAME_Z - 0.01), s * 1.11], leaves: readonly Pt[] = [[-0.6, 0.985], [-0.26, 0.88], [0.26, 0.88], [0.6, 0.985]];
  face(m, "spring", [...leaves, [0.6, 1.03] as Pt, [-0.6, 1.03] as Pt].map(([u, v]): Vec3 => [cx + u, v, zo]), [0, 0, s]);
  for (let i = 1; i < leaves.length; i++) {
    const a = leaves[i - 1]!, b = leaves[i]!;
    face(m, "spring", [[cx + a[0], a[1], zi], [cx + b[0], b[1], zi], [cx + b[0], b[1], zo], [cx + a[0], a[1], zo]], [0, -1, 0]);
  }
  face(m, "spring", [[cx - 0.6, 1.03, zi], [cx + 0.6, 1.03, zi], [cx + 0.6, 1.03, zo], [cx - 0.6, 1.03, zo]], [0, 1, 0]);
  for (const d of [-0.6, 0.6]) face(m, "spring", [[cx + d, 0.985, zi], [cx + d, 1.03, zi], [cx + d, 1.03, zo], [cx + d, 0.985, zo]], [d, 0, 0]);
  lug(m, "gear", cx - 0.06, cx + 0.06, 0.82, 1.05, s, FRAME_Z - 0.01, 1.13);
  for (const d of [-0.62, 0.62]) {
    lug(m, "gearLight", cx + d - 0.022, cx + d + 0.022, 0.64, 1.1, s, FRAME_Z - 0.01, 1.12);
    lug(m, "gear", cx + d - 0.07, cx + d + 0.07, 0.54, 0.66, s, FRAME_Z - 0.01, 1.14);
  }
}

/** One bogie: it turns as one, drawn in the frame of its end. */
export function e94Bogie(m: MeshBuilder, e: number): void {
  m.bogie(() => {
    const N = 18, ay = WHEEL_R * Math.cos(Math.PI / N);
    for (const ax of AXLES)
      m.scope("wheelset", () => {
        const x = e * ax;
        const axle = ngon(6, 0.09, 0, x, ay);
        m.sweep("gearDark", "z", axle, -1.02, axle, 1.02, false);
        for (const s of [-1, 1]) {
          const q = ngon(N, WHEEL_R, 0, x, ay);
          drumZ(m, "tyre", q, s, 0.665, 0.8, x, ay);
          face(m, "wheel", q.map(([a, b]): Vec3 => [a, b, s * 0.665]), [0, 0, -s]);
          face(m, "wheel", ngon(12, WHEEL_R * 0.88, 0, x, ay).map(([a, b]): Vec3 => [a, b, s * 0.808]), [0, 0, s]);
        }
      });
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        framePlate(m, e, s);
        // the brake block and its hanger before the outer wheel
        box(m, "gearDark", e, 7.47, 7.56, 0.3, 0.82, s * 0.74 - 0.08, s * 0.74 + 0.08);
      }
      // the motors and the frame's cross members: no daylight through the bogie
      box(m, "gearDark", e, 1.5, 7.75, 0.42, 1.14, -0.62, 0.62);
      for (const x of [1.36, 3.35, 5.62, 7.9]) box(m, "gearDark", e, x - 0.07, x + 0.07, 0.78, 1.16, -1.0, 1.0);
      box(m, "gearDark", e, 0.14, 1.36, 0.42, 0.62, -0.16, 0.16);
      box(m, "gearDark", e, 1.28, 1.5, 0.42, 0.9, -0.16, 0.16);
    });
    m.scope("axle covers", () => { for (const s of [-1, 1]) for (const x of AXLES) m.scope(s > 0 ? "right" : "left", () => axleCover(m, e, s, x, x === 2.25)); });
    m.scope("sandboxes", () => { for (const s of [-1, 1]) for (const [i, x] of SANDBOXES.entries()) m.scope(s > 0 ? `right ${i + 1}` : `left ${i + 1}`, () => sandbox(m, e, s, x, i === 3 ? 0.4 : 0.48)); });
    m.scope("pipes", () => {
      for (const s of [-1, 1]) {
        m.rod("gear", [e * 1.5, 0.3, s * 1.0], [e * 7.3, 0.3, s * 1.0], 0.02, 4);
      }
    });
  });
}

/** What hangs under the hood's plank on one side: the air tank; the pipe coil on the left at the front end, the oil separator on the right. */
export function underHood(m: MeshBuilder, e: number, s: number): void {
  const near = e * s < 0;
  const [x0, x1] = near ? [5.79, 6.72] : [6.25, 7.17];
  const drum = (r: number): Ring => ngon(8, r, Math.PI / 8, s * 1.16, 1.16);
  const [a, b] = e > 0 ? [x0, x1] : [-x1, -x0];
  m.scope("air tank", () => {
    m.sweep("tank", "x", drum(0.13), a, drum(0.13), b);
    m.sweep("tank", "x", drum(0.18), a + 0.05, drum(0.18), b - 0.05);
  });
  if (e > 0 && s < 0)
    m.scope("cooling coil", () => {
      // six rows of pipe bent round the corner beside the buffer beam
      for (let i = 0; i < 6; i++) {
        const y = 0.72 + i * 0.1, z = -1.25;
        m.rod("coil", [7.66, y, z], [8.2, y, z], 0.032, 4);
        m.rod("coil", [8.2, y, z], [8.33, y, z + 0.14], 0.032, 4, false);
        m.rod("coil", [8.33, y, z + 0.14], [8.33, y, z + 0.34], 0.032, 4);
      }
      for (const x of [7.78, 8.12]) block(m, "gear", x - 0.02, x + 0.02, 0.68, 1.33, -1.3, -1.2);
    });
  else
    m.scope("oil separator", () => {
      m.prism("tank", ngon(8, 0.13, 0, e * 8.1, s * 1.18), 0.88, 1.1);
      m.cap("tank", ngon(8, 0.13, 0, e * 8.1, s * 1.18), 0.88, false);
      m.prism("tank", ngon(8, 0.08, 0, e * 8.1, s * 1.18), 1.1, 1.33);
    });
  m.scope("pipes", () => {
    for (const y of [1.18, 1.26]) m.rod("gearLight", [e * 4.9, y, s * 1.2], [e * (x0 - 0.02), y - 0.05, s * 1.18], 0.022, 4);
  });
}

/** The beam's face, the buffer heads' faces, the lamps at the hood's foot. */
export const BEAM = 8.66;
export const BUFFERS = 9.3;
export const LAMP = { x: 8.72, y: 1.5, z: 0.87, r: 0.125 } as const;

/** The buffer beam with buffers, coupling, hoses, the lamps on it and the guard bar under it. */
export function bufferEnd(m: MeshBuilder, e: number): void {
  const drum = (mat: string, r: number, z: number, y: number, x0: number, x1: number, n = 12): void => {
    const q = ngon(n, r, 0, z, y);
    m.sweep(mat, "x", q, Math.min(e * x0, e * x1), q, Math.max(e * x0, e * x1));
  };
  /** A lamp's white ring and the lens in it. */
  const lens = (z: number, y: number, x: number, r: number): void => {
    const disc = (mat: string, q: number, d: number): void => face(m, mat, ngon(12, q, 0, z, y).map(([a, b]): Vec3 => [e * (x + d), b, a]), [e, 0, 0]);
    disc("lampRim", r, 0.006);
    m.scope("lens", () => disc("lampHead", r * 0.74, 0.014));
  };
  m.scope("buffer beam", () => {
    box(m, "beam", e, 8.4, BEAM, 0.86, 1.2, -1.12, 1.12);
    box(m, "beam", e, 8.36, BEAM + 0.03, 1.2, 1.225, -1.14, 1.14);
    box(m, "beam", e, 8.2, 8.42, 1.0, 1.33, -1.1, 1.1);
    for (const z of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6]) box(m, "beam", e, 8.4, 8.54, 1.22, 1.31, z - 0.02, z + 0.02);
  });
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875])
      m.scope(z > 0 ? "right" : "left", () => {
        box(m, "beam", e, BEAM - 0.01, BEAM + 0.03, 0.88, 1.18, z - 0.16, z + 0.16);
        drum("bufferCase", 0.12, z, 1.035, BEAM, 9.04, 10);
        drum("gearLight", 0.075, z, 1.035, 9.04, 9.26, 5);
        m.scope("head", () => drum("bufferHead", 0.215, z, 1.035, 9.255, BUFFERS, 16));
      });
  });
  m.scope("coupling", () => {
    box(m, "gear", e, BEAM - 0.01, 8.98, 0.98, 1.1, -0.045, 0.045);
    box(m, "gear", e, 8.92, 9.04, 1.0, 1.17, -0.035, 0.035);
    for (const z of [-0.07, 0.07]) m.rod("gearLight", [e * 8.86, 1.0, z], [e * 8.86, 0.62, z], 0.02, 5);
    box(m, "gearLight", e, 8.82, 8.9, 0.57, 0.62, -0.12, 0.12);
    for (const z of [-0.42, 0.42]) {
      m.rod("hose", [e * BEAM, 1.0, z], [e * 8.8, 0.86, z * 1.06], 0.028, 6);
      m.rod("hose", [e * 8.8, 0.86, z * 1.06], [e * 8.79, 0.55, z * 0.9], 0.028, 6);
      box(m, "red", e, BEAM, BEAM + 0.06, 1.0, 1.12, z - 0.02, z + 0.02);
    }
  });
  m.scope("headlights", () => {
    for (const z of [-LAMP.z, LAMP.z])
      m.scope(z > 0 ? "right" : "left", () => {
        box(m, "beam", e, 8.5, 8.68, 1.22, 1.38, z - 0.06, z + 0.06);
        drum("beam", 0.12, z, LAMP.y, 8.4, 8.56, 8);
        drum("beam", 0.158, z, LAMP.y, 8.55, LAMP.x, 12);
        lens(z, LAMP.y, LAMP.x, LAMP.r);
      });
    // the third lamp stands on the hood's front edge
    m.scope("hood lamp", () => {
      box(m, "beam", e, 8.12, 8.18, 2.68, 2.84, -0.03, 0.03);
      drum("beam", 0.15, 0, 2.84, 8.1, 8.24);
      lens(0, 2.84, 8.24, 0.125);
    });
  });
  m.scope("guard bar", () => {
    for (const z of [-0.94, 0.94]) {
      box(m, "gear", e, 8.42, 8.5, 0.14, 0.88, z - 0.05, z + 0.05);
      m.rod("gear", [e * 8.46, 0.22, z], [e * 7.95, 0.8, z], 0.03, 4);
    }
    box(m, "gear", e, 8.43, 8.5, 0.18, 0.27, -0.94, 0.94);
    // the shunter's step under the buffer
    for (const z of [-0.72, 0.72]) { box(m, "gear", e, 8.56, 8.6, 0.5, 0.88, z - 0.025, z + 0.025); box(m, "gearLight", e, 8.54, 8.8, 0.47, 0.5, z - 0.13, z + 0.13); }
  });
}
