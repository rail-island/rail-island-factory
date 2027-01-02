// What stands under the OBB 2043's body (atObb2043.ts), measured with the body (atObb2043Body.ts):
//
// - the sill 1.31 - 0.84 m, lowered to 0.75 m from 5.4 m outward; over each bogie two legs lean
//   inward from it to a tray that carries two rubber springs a side: the 2043's mark from the side;
// - the swept corners of the headstock, the buffers 1.75 m apart at 1.03 m, the reader's-left cock,
//   the hoses, the shunter's white handles;
// - the plough apart from the headstock: a hollow plate leaning forward to 0.15 m over the rail,
//   its lower corners cut off, a rail guard over each rail, turned back along the side;
// - B'B' bogies 8.0 m apart, wheelbase 2.5 m, wheels 950 mm: a round box at each axle between two
//   rubber springs on a yoke; the tank and its boxes between them.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { sweepZ } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { pipe } from "./atObb2043Body.ts";

type Pt = readonly [number, number];

export const BOGIE_X = 4.0;
const HALF_BASE = 1.25;
const WHEEL_R = 0.475;
/** The sill's plate ends 10 mm up behind the skin's foot, so no slit shows between them. */
const TOP = 1.32;
const WALL = 1.478;
/** The sill's lower edge, [x, y] on the front half. */
const SILL: ReadonlyArray<Pt> = [[0, 0.84], [5.05, 0.84], [5.4, 0.755], [6.88, 0.755]];
/** The beam's plate, set back between the swept corners. */
const BEAM_X = 7.16;
/** The headstock's plan on the reader's left and right: [x, |z|] from the side to the flat front. */
const HEAD: ReadonlyArray<Pt> = [[6.88, WALL], [7.05, 1.43], [7.18, 1.31], [7.24, 1.17], [BEAM_X, 1.165]];

export const BUFFER_Y = 1.03;
const BUFFER_Z = 0.875;

const quadPts = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];

/** A flat convex plate seen from one side only. */
function disc(m: MeshBuilder, mat: string, ring: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) pts.push(ring[0]!, ring[i]!, ring[i + 1]!);
  m.facets(mat, pts, n);
}

/** The sill: one plate a side with its lower edge, the steps' holes and the small signs. */
export function sill(m: MeshBuilder, ink: string): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const z = s * WALL, zi = s * (WALL - 0.07);
      for (const e of [-1, 1])
        for (let i = 0; i + 1 < SILL.length; i++) {
          const a = SILL[i]!, b = SILL[i + 1]!;
          m.facets("frameGrey", quadPts([e * a[0], a[1], z], [e * b[0], b[1], z], [e * b[0], TOP, z], [e * a[0], TOP, z]), [0, 0, s]);
          m.facets("underframe", quadPts([e * a[0], a[1], zi], [e * b[0], b[1], zi], [e * b[0], TOP, zi], [e * a[0], TOP, zi]), [0, 0, -s]);
          m.facets("frameGrey", quadPts([e * a[0], a[1], zi], [e * b[0], b[1], zi], [e * b[0], b[1], z], [e * a[0], a[1], z]), [0, -1, 0]);
        }
      const on = (mat: string, x0: number, x1: number, y0: number, y1: number, d: number) => m.facets(mat, quadPts([x0, y0, s * (WALL + d)], [x1, y0, s * (WALL + d)], [x1, y1, s * (WALL + d)], [x0, y1, s * (WALL + d)]), [0, 0, s]);
      for (const e of [-1, 1]) {
        on("recess", ...span(e, 5.74, 6.11), 0.96, 1.12, 0.004);
        block(m, "steel", ...span(e, 5.73, 6.12), 0.945, 0.97, ...side(s, WALL - 0.005, WALL + 0.02));
        // the brake's release ring by the cab and the jacking point over the bogie
        disc(m, "recess", ngon(12, 0.105, 0, e * 6.39, 1.17).map((p): Vec3 => [p[0], p[1], s * (WALL + 0.012)]), [0, 0, s]);
        disc(m, "frameGrey", ngon(12, 0.085, 0, e * 6.39, 1.17).map((p): Vec3 => [p[0], p[1], s * (WALL + 0.018)]), [0, 0, s]);
        disc(m, "recess", ngon(12, 0.075, 0, e * BOGIE_X, 1.08).map((p): Vec3 => [p[0], p[1], s * (WALL + 0.006)]), [0, 0, s]);
        disc(m, "frameGrey", ngon(12, 0.06, 0, e * BOGIE_X, 1.08).map((p): Vec3 => [p[0], p[1], s * (WALL + 0.011)]), [0, 0, s]);
        on(ink, e * BOGIE_X - 0.06, e * BOGIE_X + 0.06, 1.2, 1.212, 0.004);
        on(ink, e * BOGIE_X - 0.09, e * BOGIE_X + 0.09, 0.925, 0.94, 0.004);
        for (let i = 0; i < 3; i++) on(ink, e * 4.95 - 0.11 + i * 0.08, e * 4.95 - 0.06 + i * 0.08, 1.09, 1.14, 0.004);
      }
      // the length over the buffers
      const word = "15.76", h = 0.062, w = wordWidth(word, h);
      m.facets(ink, letters(word, s > 0 ? -w / 2 : w / 2, 1.09, h, s < 0).map((p): Vec3 => [p[0], p[1], s * (WALL + 0.004)]), [0, 0, s]);
      on(ink, -0.14, 0.14, 1.055, 1.066, 0.004);
    });
  // the floor over the running gear
  m.scope("floor", () => block(m, "underframe", -6.9, 6.9, 1.12, 1.2, -1.43, 1.43));
}

function span(e: number, a: number, b: number): [number, number] {
  return e > 0 ? [a, b] : [-b, -a];
}

/** The legs, tray and rubber springs over one bogie, on both sides. */
export function cradle(m: MeshBuilder, xc: number): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const out0 = s * WALL, out1 = s * 1.26, y0 = 0.86, y1 = 0.3;
      for (const d of [-0.572, 0.572])
        m.scope("leg", () => {
          const a = xc + d - 0.115, b = xc + d + 0.115, back = -s * 0.1;
          m.slab("frameGrey", [[a, y0, out0], [b, y0, out0], [b, y1, out1], [a, y1, out1]], [0, 0, back]);
        });
      m.scope("tray", () => block(m, "frameGrey", xc - 0.46, xc + 0.46, 0.3, 0.38, ...side(s, 1.135, 1.262)));
      m.scope("springs", () => {
        for (const d of [-0.205, 0.205]) {
          const r: Ring = ngon(10, 0.155, 0, xc + d, s * 1.29);
          m.prism("spring", r, 0.37, 0.58);
          m.prism("rubber", ngon(10, 0.125, 0, xc + d, s * 1.29), 0.57, 0.765, false);
          m.prism("spring", r, 0.615, 0.75);
          m.cap("spring", r, 0.615, false);
        }
        // the seat under the sill's edge, and the tray's outer lip
        block(m, "frameGrey", xc - 0.45, xc + 0.45, 0.765, 0.8, ...side(s, 1.13, 1.46));
        block(m, "frameGrey", xc - 0.46, xc + 0.46, 0.33, 0.372, ...side(s, 1.255, 1.42));
      });
    });
}

/** The fuel tank and the boxes between the bogies, the steps under the doors and the sand pipes. */
export function equipment(m: MeshBuilder): void {
  m.scope("tank", () => {
    const sec: Ring = [[-1.15, 0.4], [1.15, 0.4], [1.455, 0.58], [1.455, 1.145], [-1.455, 1.145], [-1.455, 0.58]];
    m.sweep("tank", "x", sec, -1.05, sec, 0.34);
    m.sweep("tank", "x", sec, 0.4, sec, 2.0);
    const neck: Ring = [[-1.1, 0.44], [1.1, 0.44], [1.4, 0.61], [1.4, 1.15], [-1.4, 1.15], [-1.4, 0.61]];
    m.sweep("underframe", "x", neck, 0.33, neck, 0.41);
    for (const s of [-1, 1]) {
      block(m, "underframe", -0.3, -0.22, 0.6, 0.83, ...side(s, 1.45, 1.475));
      for (const x of [0.85, 1.45, 1.85]) block(m, "steel", x, x + 0.03, 0.7, 0.8, ...side(s, 1.45, 1.466));
    }
  });
  m.scope("battery boxes", () => {
    for (const s of [-1, 1]) {
      block(m, "tank", -3.02, -2.14, 0.69, 1.13, ...side(s, 1.0, 1.44));
      block(m, "tank", 2.2, 3.02, 0.69, 1.13, ...side(s, 1.0, 1.44));
      // the pipes' hanger and the air reservoir behind it
      block(m, "underframe", -1.34, -1.27, 0.36, 1.15, ...side(s, 1.28, 1.42));
      m.sweep("underframe", "x", ngon(10, 0.16, 0, s * 1.05, 0.62), -2.1, ngon(10, 0.16, 0, s * 1.05, 0.62), -1.38);
    }
  });
  m.scope("steps", () => {
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        for (const x of [5.72, 6.1]) block(m, "stirrup", ...span(e, x, x + 0.035), 0.53, 0.77, ...side(s, 1.43, 1.5));
        block(m, "stirrup", ...span(e, 5.72, 6.135), 0.505, 0.535, ...side(s, 1.24, 1.505));
      }
  });
  m.scope("sand pipes", () => {
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        const path: readonly Vec3[] = [[e * 6.44, 1.12, s * 1.2], [e * 6.42, 0.62, s * 1.15], [e * 6.25, 0.38, s * 0.95], [e * 5.86, 0.22, s * 0.78]];
        pipe(m, "underframe", path, 0.03, 5);
      }
  });
}

/** One headstock at +x: the swept corners, the beam, buffers, coupling, hoses and the shunter's handles. */
export function headstock(m: MeshBuilder, half: number, redCock: boolean): void {
  const path: Pt[] = [];
  for (const p of HEAD) path.push([p[0], p[1]]);
  for (let i = HEAD.length - 1; i >= 0; i--) path.push([HEAD[i]![0], -HEAD[i]![1]]);
  const strip = (mat: string, d: number, y0: number, y1: number): void => {
    for (let i = 0; i + 1 < path.length; i++) {
      const a = path[i]!, b = path[i + 1]!, n: Vec3 = [a[1] - b[1], 0, b[0] - a[0]];
      const o = (p: Pt): Pt => [p[0] + (p[0] > 7 ? d : 0), p[1] + Math.sign(p[1]) * (Math.abs(p[1]) > 1.2 ? d : 0)];
      const p = o(a), q = o(b);
      m.facets(mat, quadPts([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]), n);
      if (d > 0) {
        m.facets("underframe", quadPts([a[0] - 0.01, y0, a[1]], [b[0] - 0.01, y0, b[1]], [b[0] - 0.01, y1, b[1]], [a[0] - 0.01, y1, a[1]]), [-n[0], 0, -n[2]]);
        m.facets(mat, quadPts([p[0], y1, p[1]], [q[0], y1, q[1]], [b[0] - 0.01, y1, b[1]], [a[0] - 0.01, y1, a[1]]), [0, 1, 0]);
        m.facets(mat, quadPts([p[0], y0, p[1]], [q[0], y0, q[1]], [b[0] - 0.01, y0, b[1]], [a[0] - 0.01, y0, a[1]]), [0, -1, 0]);
      }
    }
  };
  m.scope("beam", () => {
    strip("frameGrey", 0, 0.755, 1.3);
    strip("frameGrey", 0.018, 0.735, 0.79);
    for (const s of [-1, 1]) m.facets("frameGrey", quadPts([6.88, 0.735, s * (WALL + 0.018)], [6.87, 0.735, s * (WALL - 0.002)], [6.87, 0.79, s * (WALL - 0.002)], [6.88, 0.79, s * (WALL + 0.018)]), [-1, 0, 0]);
    // the ledge along its foot, closed below
    block(m, "frameGrey", 7.1, 7.235, 0.737, 0.787, -1.16, 1.16);
    const under: Vec3[] = [];
    for (let i = 0; i + 2 < HEAD.length; i++) {
      const a = HEAD[i]!, b = HEAD[i + 1]!, w = 1.16;
      for (const s of [-1, 1]) under.push(...quadPts([a[0], 0.756, s * w], [b[0], 0.756, s * w], [b[0], 0.756, s * b[1]], [a[0], 0.756, s * a[1]]));
    }
    under.push(...quadPts([6.88, 0.756, -1.16], [BEAM_X, 0.756, -1.16], [BEAM_X, 0.756, 1.16], [6.88, 0.756, 1.16]));
    m.facets("underframe", under, [0, -1, 0]);
    // over the set-back beam, under the tread plate
    m.facets("underframe", quadPts([BEAM_X - 0.01, 1.272, -1.17], [7.25, 1.272, -1.17], [7.25, 1.272, 1.17], [BEAM_X - 0.01, 1.272, 1.17]), [0, -1, 0]);
    block(m, "underframe", 6.8, 6.87, 0.76, 1.25, -1.46, 1.46);
    block(m, "frameGrey", BEAM_X - 0.01, 7.18, 0.86, 1.2, -0.42, -0.16);
    block(m, "frameGrey", BEAM_X - 0.01, 7.18, 0.86, 1.2, 0.16, 0.62);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "left" : "right", () => {
        const z = s * BUFFER_Z, y = BUFFER_Y;
        const tube = (mat: string, r0: number, x0: number, r1: number, x1: number, n: number, ends = false) => m.sweep(mat, "x", ngon(n, r0, Math.PI / n, z, y), x0, ngon(n, r1, Math.PI / n, z, y), x1, ends);
        block(m, "frameGrey", BEAM_X - 0.01, 7.262, y - 0.165, y + 0.165, z - 0.2, z + 0.2);
        for (const a of [-0.13, 0.13]) for (const b of [-0.165, 0.165]) m.sweep("steel", "x", ngon(4, 0.026, Math.PI / 4, z + b, y + a), 7.255, ngon(4, 0.022, Math.PI / 4, z + b, y + a), 7.285);
        tube("buffer", 0.145, 7.25, 0.13, 7.56, 12, true);
        tube("buffer", 0.112, 7.55, 0.112, half - 0.05, 12);
        m.scope("head", () => {
          tube("buffer", 0.11, half - 0.06, 0.222, half - 0.035, 18);
          tube("buffer", 0.222, half - 0.035, 0.226, half - 0.012, 18);
          tube("buffer", 0.226, half - 0.012, 0.19, half - 0.002, 18);
          // the worn disc in the middle touches first
          tube("buffer", 0.19, half - 0.002, 0.185, half, 18);
          disc(m, "bufferFace", ngon(18, 0.185, Math.PI / 18, z, y).map((p): Vec3 => [half, p[1], p[0]]), [1, 0, 0]);
        });
      });
  });
  m.scope("coupling", () => {
    const y = BUFFER_Y;
    block(m, "frameGrey", BEAM_X - 0.01, 7.275, y - 0.1, y + 0.16, -0.1, 0.1);
    block(m, "steel", 7.26, 7.5, y - 0.045, y + 0.045, -0.035, 0.035);
    const hook: Ring = [[7.44, y - 0.05], [7.56, y - 0.07], [7.62, y + 0.0], [7.6, y + 0.1], [7.55, y + 0.1], [7.54, y + 0.03], [7.44, y + 0.045]];
    m.sweep("steel", "z", [hook[0]!, hook[1]!, hook[5]!, hook[6]!], -0.03, [hook[0]!, hook[1]!, hook[5]!, hook[6]!], 0.03);
    m.sweep("steel", "z", [hook[1]!, hook[2]!, hook[3]!, hook[4]!, hook[5]!], -0.031, [hook[1]!, hook[2]!, hook[3]!, hook[4]!, hook[5]!], 0.031);
    // the screw hangs from the hook: two links, the spindle, the lower shackle
    for (const z of [-0.06, 0.06]) {
      m.rod("steel", [7.5, y, z], [7.46, 0.76, z], 0.016, 6);
      m.rod("steel", [7.46, 0.72, z], [7.44, 0.46, z * 0.9], 0.015, 6);
    }
    m.rod("steel", [7.46, 0.74, -0.09], [7.46, 0.74, 0.09], 0.028, 6);
    m.rod("steel", [7.44, 0.46, -0.07], [7.44, 0.46, 0.07], 0.017, 6);
    m.rod("steel", [7.47, 0.9, 0], [7.455, 0.6, 0], 0.022, 6);
  });
  m.scope("hoses", () => {
    // +z is on the reader's left: a cock and a short hose there, two hoses on the right
    const hose = (path: readonly Vec3[]): void => pipe(m, "rubber", path, 0.026, 6);
    hose([[7.23, 0.72, 0.5], [7.38, 0.66, 0.49], [7.44, 0.54, 0.47], [7.42, 0.45, 0.42], [7.34, 0.43, 0.37]]);
    hose([[7.23, 1.06, -0.42], [7.37, 1.0, -0.44], [7.45, 0.84, -0.47], [7.46, 0.64, -0.46], [7.41, 0.52, -0.41], [7.33, 0.5, -0.35]]);
    hose([[7.23, 1.02, -0.56], [7.35, 0.95, -0.57], [7.43, 0.78, -0.58], [7.42, 0.6, -0.55], [7.35, 0.55, -0.5]]);
    for (const p of [[7.33, 0.43, 0.36], [7.32, 0.5, -0.34], [7.34, 0.55, -0.49]] as const) m.rod("rim", [p[0], p[1], p[2]], [p[0] - 0.01, p[1] + 0.02, p[2] + (p[2] > 0 ? -0.08 : 0.08)], 0.024, 6);
    for (const z of [-0.42, -0.56]) block(m, "steel", 7.225, 7.29, 1.01, 1.1, z - 0.035, z + 0.035);
    m.scope("cock", () => {
      m.rod("underframe", [7.15, 0.64, 0.92], [7.33, 0.62, 0.92], 0.06, 8);
      m.rod(redCock ? "cock" : "steel", [7.33, 0.62, 0.92], [7.39, 0.6, 0.91], 0.05, 8);
      m.rod(redCock ? "cock" : "steel", [7.37, 0.6, 0.91], [7.38, 0.46, 0.9], 0.022, 6);
    });
  });
  m.scope("handles", () => {
    for (const s of [-1, 1]) {
      const path: readonly Vec3[] = [[7.2, 0.9, s * 1.13], [7.3, 0.87, s * 1.15], [7.31, 0.77, s * 1.14], [7.31, 0.745, s * 1.1], [7.31, 0.745, s * 0.72], [7.2, 0.76, s * 0.7]];
      pipe(m, "rail", path, 0.014, 5);
    }
  });
}

/** The snow plough at +x: a hollow plate 18 mm thick, its feet forward, and the two rail guards. */
export function plough(m: MeshBuilder, mat: string): void {
  // columns from the reader's right (-z) to the left: z, the head's x, how far the foot stands forward, the foot's height
  const half: ReadonlyArray<readonly [number, number, number, number]> = [[0, 7.2, 0.22, 0.16], [0.55, 7.2, 0.22, 0.16], [1.12, 7.19, 0.2, 0.175], [1.34, 7.1, 0.13, 0.34], [1.45, 6.99, 0.07, 0.45], [1.475, 6.74, 0, 0.5]];
  const cols: Array<readonly [number, number, number, number]> = [];
  for (let i = half.length - 1; i > 0; i--) cols.push([-half[i]![0], half[i]![1], half[i]![2], half[i]![3]]);
  for (const h of half) cols.push(h);
  const ROWS = 4, head = 0.735;
  const point = (c: readonly [number, number, number, number], j: number, back: number): Vec3 => {
    const t = j / ROWS, y = head + (c[3] - head) * t;
    // hollow: upright at the head, thrown forward at the foot
    return [c[1] + c[2] * t * t - 0.02 * t * (1 - t) - back, y, c[0] - Math.sign(c[0]) * (Math.abs(c[0]) > 1.4 ? back : 0)];
  };
  m.scope("blade", () => {
    for (let i = 0; i + 1 < cols.length; i++) {
      const a = cols[i]!, b = cols[i + 1]!, n: Vec3 = [b[0] - a[0], 0, a[1] - b[1]];
      for (let j = 0; j < ROWS; j++) {
        m.facets(mat, quadPts(point(a, j, 0), point(b, j, 0), point(b, j + 1, 0), point(a, j + 1, 0)), n);
        m.facets("underframe", quadPts(point(a, j, 0.018), point(b, j, 0.018), point(b, j + 1, 0.018), point(a, j + 1, 0.018)), [-n[0], 0, -n[2]]);
      }
      m.facets(mat, quadPts(point(a, ROWS, 0), point(b, ROWS, 0), point(b, ROWS, 0.018), point(a, ROWS, 0.018)), [0, -1, 0]);
    }
    for (const c of [cols[0]!, cols[cols.length - 1]!]) for (let j = 0; j < ROWS; j++) m.facets(mat, quadPts(point(c, j, 0), point(c, j + 1, 0), point(c, j + 1, 0.018), point(c, j, 0.018)), [-1, 0, 0]);
  });
  m.scope("rail guards", () => {
    for (const s of [-1, 1]) m.slab(mat, [[7.345, 0.34, s * 0.55], [7.345, 0.34, s * 0.82], [7.462, 0.06, s * 0.82], [7.462, 0.06, s * 0.55]], [-0.03, 0, 0]);
  });
  m.scope("stays", () => {
    for (const s of [-1, 1]) m.rod("underframe", [7.17, 0.42, s * 0.9], [6.84, 0.95, s * 0.9], 0.035, 6);
  });
  m.scope("tail board", () => block(m, "hoseYellow", 7.47, 7.53, 0.5, 0.56, -1.44, -1.2));
  m.scope("tail board stay", () => m.rod("underframe", [7.25, 0.62, -0.95], [7.49, 0.53, -1.22], 0.016, 5));
}

/** One bogie of the B'B' pair. */
export function bogie(m: MeshBuilder, xc: number): void {
  m.bogie(() => {
    const n = 20, ay = WHEEL_R * Math.cos(Math.PI / n);
    for (const d of [-HALF_BASE, HALF_BASE])
      m.scope("wheelset", () => {
        const x = xc + d;
        m.sweep("steel", "z", ngon(8, 0.08, 0, x, ay), -0.95, ngon(8, 0.08, 0, x, ay), 0.95);
        for (const s of [-1, 1]) {
          sweepZ(m, "steel", ngon(n, WHEEL_R, Math.PI / n, x, ay), side(s, 0.665, 0.8));
          sweepZ(m, "wheel", ngon(14, 0.38, 0, x, ay), side(s, 0.8, 0.825));
          m.scope("axle box", () => {
            sweepZ(m, "bogie", ngon(10, 0.165, 0, x, ay), side(s, 0.82, 1.1));
            sweepZ(m, "boxCover", ngon(10, 0.13, 0, x, ay), side(s, 1.1, 1.125));
            // the yoke under it, its springs either side of the box
            const yoke: Ring = [[x - 0.45, 0.3], [x + 0.45, 0.3], [x + 0.45, 0.37], [x + 0.2, 0.37], [x - 0.2, 0.37], [x - 0.45, 0.37]];
            sweepZ(m, "bogie", yoke, side(s, 0.86, 1.09));
            sweepZ(m, "bogie", [[x - 0.19, 0.25], [x + 0.19, 0.25], [x + 0.26, 0.31], [x - 0.26, 0.31]], side(s, 0.87, 1.08));
            for (const q of [-0.315, 0.315]) {
              const r = ngon(6, 0.122, 0, x + q, s * 0.975);
              m.prism("spring", r, 0.36, 0.465);
              m.prism("spring", r, 0.49, 0.59, false);
              m.prism("rubber", ngon(6, 0.095, 0, x + q, s * 0.975), 0.46, 0.5, false);
            }
          });
        }
        // the axle drive
        m.sweep("bogie", "z", ngon(10, 0.24, 0, x - Math.sign(d) * 0.08, ay + 0.03), -0.3, ngon(10, 0.24, 0, x - Math.sign(d) * 0.08, ay + 0.03), 0.3);
      });
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const top = 0.82, low = 0.585;
        sweepZ(m, "bogie", [[xc - 1.72, low], [xc + 1.72, low], [xc + 1.78, low + 0.06], [xc + 1.78, top], [xc - 1.78, top], [xc - 1.78, low + 0.06]], side(s, 0.87, 1.07));
        sweepZ(m, "bogie", [[xc - 0.75, low + 0.02], [xc - 0.6, 0.42], [xc + 0.6, 0.42], [xc + 0.75, low + 0.02]], side(s, 0.88, 1.06));
      }
      for (const d of [-1.72, 1.72]) block(m, "bogie", xc + d - 0.05, xc + d + 0.05, 0.62, 0.8, -0.88, 0.88);
      block(m, "bogie", xc - 0.22, xc + 0.22, 0.5, 0.8, -0.88, 0.88);
      m.sweep("bogie", "x", ngon(8, 0.06, 0, 0, 0.5), xc - 1.0, ngon(8, 0.06, 0, 0, 0.5), xc + 1.0);
    });
    m.scope("brakes", () => {
      for (const s of [-1, 1])
        for (const d of [-0.72, 0.72]) {
          block(m, "spring", xc + d - 0.035, xc + d + 0.035, 0.28, 0.58, ...side(s, 0.68, 0.79));
          m.rod("steel", [xc + d, 0.3, s * 0.84], [xc + d, 0.72, s * 0.84], 0.02, 5);
        }
    });
  });
}
