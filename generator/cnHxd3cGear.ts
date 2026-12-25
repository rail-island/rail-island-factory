// The HXD3C's (cnHxd3c.ts) lower half: what hangs under the cab's face - the dark beam plate set
// back under the lamp panel, the angle cocks and hoses, the coupler, the hung steps and the plough,
// a scoop whose wings sweep back round the rails - and along the engine the three-axle bogies and
// the boxes between them.
//
// Measured through cameras fitted together to HXD3C 0736, 0512, 0880 and 0679 (assets/cr-hxd3c/
// SOURCES.md; 2 - 3.5 px, about 6 cm), |x| from the middle: axles 7.285, 5.035, 3.035; beam plate
// 9.74, its foot 0.78 up; plough's top edge 9.27 at 0.6 - 0.69, its foot 9.9 at 0.13 between
// z = +-1, the wings back to 9.22 at z = 1.41; steps' treads at 0.36, z 1.04 - 1.42; cocks at 1.25,
// z +-0.95; on 0736's right side the transformer's box -0.22 - 1.02, 0.33 - 0.97 up, and the
// slant-faced silver boxes at 1.84 - 2.46 and -2.72 - -2.08.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { c, rect, sweepZ } from "./czElectricKit.ts";

/** Half the length over the couplers (20.846 m published). */
export const HXD3C_HALF = 20.846 / 2;
/** The bogies' centres (|x|); the axles off them, the longer half (2.25 m against 2.0 m) outboard. */
export const HXD3C_PIVOT = 5.16;
export const HXD3C_AXLES: readonly number[] = [2.125, -0.125, -2.125];
export const HXD3C_WHEEL_R = 0.625;
export const HXD3C_COUPLER_Y = 0.88;
/** The beam plate under the lamp panel: its face, and its half width at the front. */
export const HXD3C_BEAM = 9.74;
/** The skirt's foot along the engine and, a step lower, under the cabs. */
export const HXD3C_SKIRT_Y: readonly [number, number] = [1.02, 0.78];

export const HXD3C_GEAR_PALETTE: Record<string, MaterialSpec> = {
  gear: c("#3c3e41", 0.8),
  gearDark: c("#292b2d", 0.85),
  gearLight: c("#55585a", 0.65),
  boxGrey: c("#666b70", 0.6),
  boxPale: c("#7d8387", 0.5),
  tyre: c("#5a544e", 0.5),
  disc: c("#3d3a37", 0.75),
  capPale: c("#959b9c", 0.5),
  knuckle: c("#585049", 0.7),
  beam: c("#3b4146", 0.7),
  hose: c("#232426", 0.8),
  tube: c("#8c9192", 0.45),
  tread: c("#777b7b", 0.6),
  cock: c("#b0222a", 0.5),
  hazard: c("#d9a01f", 0.55),
  black: c("#1f2123", 0.75),
};

/** Rods from point to point. */
function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 4): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n);
}

// --- under the cab's face, drawn at the +x end ------------------------------------------------------

/** The coupler: its carrier under the shelf, the shank and the knuckle head reaching the coupling plane. */
function coupler(m: MeshBuilder): void {
  const y = HXD3C_COUPLER_Y, X = HXD3C_HALF;
  m.scope("carrier", () => {
    block(m, "beam", HXD3C_BEAM - 0.01, 9.98, 1.08, 1.17, -0.48, 0.48);
    for (const s of [-1, 1]) block(m, "beam", HXD3C_BEAM - 0.01, 9.93, 0.68, 1.08, ...side(s, 0.25, 0.32));
    block(m, "gearDark", HXD3C_BEAM - 0.01, 9.95, 0.66, 0.72, -0.25, 0.25);
    // the ribs over the shelf
    for (const z of [-0.36, -0.12, 0.12, 0.36]) sweepZ(m, "beam", [[HXD3C_BEAM - 0.01, 1.17], [9.95, 1.17], [HXD3C_BEAM + 0.03, 1.48], [HXD3C_BEAM - 0.01, 1.48]], [z - 0.012, z + 0.012]);
  });
  m.scope("head", () => {
    block(m, "knuckle", HXD3C_BEAM, X - 0.4, y - 0.1, y + 0.1, -0.12, 0.12);
    // a chamfered casting with the jaw open to one side and the knuckle in it
    const q: ReadonlyArray<readonly [number, number]> = [[0.44, -0.14], [0.34, -0.21], [0.1, -0.21], [0, -0.13], [0, -0.02], [0.1, 0.02], [0.1, 0.12], [0.34, 0.21], [0.44, 0.14]];
    const r = q.map(([d, z]): [number, number] => [X - d, -z]);
    m.prism("knuckle", r, y - 0.19, y + 0.19);
    m.cap("knuckle", r, y - 0.19, false);
    const k = ngon(8, 0.08, 0, X - 0.09, -0.13);
    m.prism("knuckle", k, y - 0.15, y + 0.15);
    m.cap("knuckle", k, y - 0.15, false);
  });
  // the uncoupling rod under the beam, bent up to the head
  pipe(m, "tube", [[9.83, 0.86, 1.17], [9.86, 0.7, 1.08], [9.95, 0.68, 0.7], [10.05, 0.6, 0.36], [10.08, 0.62, 0.05], [10.08, 0.72, 0.05]], 0.016);
}

/** The angle cocks in their guards, the small valves beside them and the hoses hanging from the beam. */
function cocks(m: MeshBuilder): void {
  const B = HXD3C_BEAM;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const z = s * 0.95;
      m.sweep("gearDark", "x", ngon(6, 0.06, 0, z, 1.25), B - 0.01, ngon(6, 0.06, 0, z, 1.25), 9.83, false);
      m.sweep("cock", "x", ngon(8, 0.1, 0, z, 1.25), 9.83, ngon(8, 0.075, 0, z, 1.24), 9.96);
      block(m, "tube", 9.9, 9.94, 1.24, 1.265, z - 0.142, z + 0.142);
      pipe(m, "tube", [[9.93, 1.24, z + 0.13], [9.98, 0.98, z + 0.13], [9.98, 0.98, z - 0.13], [9.93, 1.24, z - 0.13]], 0.011);
      // the sockets either side
      block(m, "gearLight", B - 0.01, 9.81, 1.24, 1.37, ...side(s, 1.16, 1.27));
      m.sweep("gearLight", "x", ngon(6, 0.05, 0, s * 0.62, 1.31), B - 0.01, ngon(6, 0.04, 0, s * 0.62, 1.31), 9.83);
      // the brake pipe's elbow and its hose
      const h = s * 0.8;
      m.rod("gearLight", [B - 0.01, 0.98, h], [9.88, 0.96, h], 0.05, 5);
      pipe(m, "gearLight", [[9.88, 0.96, h], [9.97, 0.8, h - s * 0.06]], 0.036);
      pipe(m, "hose", [[9.97, 0.8, h - s * 0.06], [10.06, 0.6, h - s * 0.1], [10.12, 0.42, h - s * 0.08], [10.1, 0.26, h - s * 0.04]], 0.026);
      m.rod("gearLight", [10.1, 0.26, h - s * 0.04], [10.06, 0.19, h - s * 0.02], 0.036, 5);
    });
  // the main reservoir's pipe, on one side only
  pipe(m, "tube", [[9.78, 0.86, -0.5], [9.92, 0.8, -0.46]], 0.045, 6);
  pipe(m, "hose", [[9.92, 0.8, -0.46], [10.05, 0.55, -0.36], [10.08, 0.3, -0.4]], 0.028);
}

/** The shunter's steps: a tread hung on two bent tubes at each corner, a bracket behind it. */
function steps(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      for (const z of [1.09, 1.36]) pipe(m, "tube", [[9.7, 0.82, s * z], [9.76, 0.66, s * z], [9.97, 0.37, s * z]], 0.02);
      block(m, "tread", 9.93, 10.19, 0.345, 0.372, ...side(s, 1.04, 1.42));
      block(m, "beam", HXD3C_BEAM - 0.01, 9.8, 0.7, 0.92, ...side(s, 0.99, 1.17));
    });
}

/** The scoop's foot and top edge at the place t from the middle (0) to the wing's end (1): [x, y, z]. */
function ploughEdges(t: number): [Vec3, Vec3] {
  const k = Math.max(0, (t - 0.62) / 0.38);
  const z = t <= 0.62 ? t / 0.62 : 1 + 0.41 * k;
  return [[9.92 - 0.04 * Math.min(1, t / 0.62) - 0.66 * k, 0.12 + 0.24 * k, z], [9.27 - 0.06 * k, 0.6 + 0.09 * k, z * (t <= 0.62 ? 0.98 : 1)]];
}
/** The blade's face at t, v from the top edge (0) to the foot (1): a scoop, hollow toward the front. */
function ploughAt(t: number, v: number, s: number): Vec3 {
  const [foot, top] = ploughEdges(t);
  const a = v * v * (1.6 - 0.6 * v), b = 1 - (1 - v) * (1 - v) * (0.72 + 0.28 * (1 - v));
  return [top[0] + (foot[0] - top[0]) * a, top[1] + (foot[1] - top[1]) * b, s * (top[2] + (foot[2] - top[2]) * v)];
}
/** The yellow and black scoop: a yellow stripe in the middle, the others leaning out toward the foot. */
function plough(m: MeshBuilder): void {
  const n = 6, rows = [0, 0.34, 0.68, 1], lean = 0.075;
  // the stripes' edges: at the top edge, moved out by the lean at the foot, the outer end fixed
  const edge = (i: number, v: number): number => (i === 0 ? 0 : i === n ? 1 : Math.min(1, (i - 0.5) / (n - 0.5) - lean / 2 + lean * v));
  m.scope("blade", () => {
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++)
        for (let r = 1; r < rows.length; r++) {
          const [v0, v1] = [rows[r - 1]!, rows[r]!];
          // the bend stands at t = 0.62: a stripe across it is cut there
          const p = (j: number, v: number): Vec3 => ploughAt(edge(j, v), v, s);
          const q = [p(i, v0), p(i + 1, v0), p(i + 1, v1), p(i, v1)] as const;
          const tris: Vec3[] = [q[0], q[1], q[2], q[0], q[2], q[3]];
          m.facets(i % 2 === 0 ? "hazard" : "black", tris, [1, 0.6, s * 0.4]);
          m.facets("gearDark", tris.map(([x, y, z]): Vec3 => [x - 0.03, y - 0.012, z]), [-1, -0.6, -s * 0.4]);
        }
  });
  m.scope("rim", () => {
    // the plate's edge, all round
    for (const s of [-1, 1]) {
      const strip = (a: Vec3, b: Vec3, out: Vec3): void => {
        const [d, e] = [a, b].map(([x, y, z]): Vec3 => [x - 0.03, y - 0.012, z]) as [Vec3, Vec3];
        m.facets("gear", [a, b, e, a, e, d], out);
      };
      for (let i = 0; i < n; i++) {
        strip(ploughAt(edge(i, 0), 0, s), ploughAt(edge(i + 1, 0), 0, s), [0, 1, 0]);
        strip(ploughAt(edge(i, 1), 1, s), ploughAt(edge(i + 1, 1), 1, s), [0.2, -1, 0]);
      }
      for (let r = 1; r < rows.length; r++) strip(ploughAt(1, rows[r - 1]!, s), ploughAt(1, rows[r]!, s), [0, 0, s]);
    }
  });
  m.scope("hangers", () => {
    for (const s of [-1, 1]) {
      block(m, "gearDark", 9.08, 9.2, 0.5, HXD3C_SKIRT_Y[1] + 0.01, ...side(s, 0.98, 1.05));
    }
    block(m, "gearDark", 9.14, 9.22, 0.5, 0.58, -1.2, 1.2);
  });
}

export function hxd3cFront(m: MeshBuilder): void {
  m.scope("coupler", () => coupler(m));
  m.scope("cocks and hoses", () => cocks(m));
  m.scope("steps", () => steps(m));
  m.scope("plough", () => plough(m));
}

// --- the bogies ---------------------------------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number): void {
  const n = 16, R = HXD3C_WHEEL_R, ay = R * Math.cos(Math.PI / n);
  const axle = ngon(6, 0.1, 0, x, ay);
  m.sweep("gearDark", "z", axle, -0.67, axle, 0.67, false);
  for (const s of [-1, 1]) {
    sweepZ(m, "tyre", ngon(n, R, -Math.PI / 2 + Math.PI / n, x, ay), side(s, 0.665, 0.8));
    const fan = (mat: string, k: number, r: number, d: number): void => {
      const q = ngon(k, r, 0, x, ay), pts: Vec3[] = [];
      for (let i = 1; i + 1 < q.length; i++) for (const p of [q[0]!, q[i]!, q[i + 1]!]) pts.push([p[0], p[1], s * d]);
      m.facets(mat, pts, [0, 0, s]);
    };
    fan("disc", 14, R * 0.86, 0.803);
    // the brake disc's ring on the wheel's face
    fan("gearDark", 10, R * 0.56, 0.807);
  }
}

/** A plate of the convex (x, y) outline between |z| = z0 and z1 on side s; `x` runs outboard from the pivot. */
type Put = (mat: string, q: Ring, z0: number, z1: number) => void;

function bogieSide(m: MeshBuilder, e: number, s: number): void {
  const X = (d: number): number => e * (HXD3C_PIVOT + d);
  const put: Put = (mat, q, z0, z1) => sweepZ(m, mat, q.map(([d, y]): [number, number] => [X(d), y]), side(s, z0, z1));
  const ay = 0.6;
  m.scope("frame", () => {
    // the box beam over the axle boxes, dropping deep between the wheels
    put("gear", rect(-2.75, 0.86, 2.75, 0.99), 0.9, 1.205);
    for (const [a, b] of [[-1.8, -0.45], [0.2, 1.8]] as const) {
      put("gear", [[a, 0.862], [a + 0.24, 0.48], [b - 0.24, 0.48], [b, 0.862]], 0.92, 1.17);
      put("gearLight", rect(a + 0.22, 0.45, b - 0.22, 0.485), 0.9, 1.22);
      // the gusset on its face
      put("gearLight", [[(a + b) / 2 - 0.2, 0.87], [(a + b) / 2 - 0.05, 0.5], [(a + b) / 2 + 0.05, 0.5], [(a + b) / 2 + 0.2, 0.87]], 1.16, 1.195);
    }
    for (const d of [-2.72, 2.72]) put("gear", [[d - 0.1, 0.862], [d - 0.08, 0.62], [d + 0.08, 0.62], [d + 0.1, 0.862]], 0.92, 1.17);
  });
  m.scope("secondary springs", () => {
    for (const d of [-1.12, 1.12]) coil(m, "gearLight", X(d), s * 1.32, 0.66, 1.03, 0.13, 2, 6);
    put("gear", rect(-1.32, 0.6, -0.9, 0.665), 1.15, 1.46);
    put("gear", rect(0.9, 0.6, 1.32, 0.665), 1.15, 1.46);
  });
  for (const [i, d] of HXD3C_AXLES.entries())
    m.scope(`axle box ${i + 1}`, () => {
      const x = X(d);
      // the casting: a round housing with a wing each side carrying a spring
      put("gear", [[d - 0.42, 0.6], [d - 0.24, 0.42], [d + 0.24, 0.42], [d + 0.42, 0.6]], 0.86, 1.2);
      sweepZ(m, "gear", ngon(8, 0.215, Math.PI / 8, x, ay), side(s, 0.84, 1.24));
      sweepZ(m, "capPale", ngon(6, 0.115, 0, x, ay), side(s, 1.235, 1.32));
      for (const k of [-0.31, 0.31]) coil(m, "gearLight", X(d + k), s * 1.05, 0.59, 0.87, 0.11, 2, 5);
      // the guide rod to the frame, toward the bogie's middle, and the damper outside the box
      const g = d > 1 ? -1 : 1;
      m.rod("gearLight", [X(d + g * 0.2), 0.55, s * 1.22], [X(d + g * 0.92), 0.55, s * 1.22], 0.05, 4);
      m.rod("gearLight", [X(d - g * 0.46), 0.5, s * 1.24], [X(d - g * 0.46), 0.97, s * 1.24], 0.04, 5);
    });
  m.scope("brakes", () => {
    // a pale cylinder hung between the outer axles
    m.prism("capPale", ngon(8, 0.085, 0, X(0.47), s * 1.36), 0.72, 0.99);
    m.cap("capPale", ngon(8, 0.085, 0, X(0.47), s * 1.36), 0.72, false);
    // the sand pipes at the outer and the inner wheel
    for (const [d, g] of [[2.125, 1], [-2.125, -1]] as const) pipe(m, "gearDark", [[X(d + g * 0.76), 0.88, s * 0.98], [X(d + g * 0.74), 0.45, s * 0.86], [X(d + g * 0.64), 0.14, s * 0.76]], 0.028, 4);
  });
  m.scope("step and sand box", () => {
    // under the cab door: an open step frame before the outer wheel, the sand box with its slanted end behind it
    const [a, b] = [2.35, 2.69];
    for (const d of [a, b - 0.05]) put("gearLight", rect(d, 0.37, d + 0.05, 0.86), 1.26, 1.45);
    for (const y of [0.35, 0.6, 0.835]) put("tread", rect(a + 0.012, y, b - 0.012, y + 0.03), 1.24, 1.46);
    put("boxGrey", [[b + 0.005, 0.42], [3.13, 0.37], [3.2, 0.8], [b + 0.005, 0.86]], 1.0, 1.42);
    put("gearDark", rect(b + 0.08, 0.84, 3.06, 0.95), 1.05, 1.3);
  });
}

function bogie(m: MeshBuilder, e: number): void {
  const X = (d: number): number => e * (HXD3C_PIVOT + d);
  m.bogie(() => {
    for (const d of HXD3C_AXLES) m.scope("wheelset", () => wheelset(m, X(d)));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => bogieSide(m, e, s));
    m.scope("middle", () => {
      // the traction motors and the transoms between the side frames
      const across = (mat: string, d0: number, d1: number, y0: number, y1: number, z: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, -z, z);
      across("gearDark", 0.62, 1.4, 0.26, 0.86, 0.64);
      across("gearDark", -0.6, -1.35, 0.26, 0.86, 0.64);
      across("gear", 0.33, 0.61, 0.5, 0.95, 0.915);
      across("gear", 2.68, 2.76, 0.66, 0.95, 0.915);
      across("gear", -2.68, -2.76, 0.66, 0.95, 0.915);
    });
  });
}

// --- between the bogies ---------------------------------------------------------------------------------

/** What hangs beside the transformer on side s, as on 0736's right side; the left side is taken to be the same turned round. */
function equipment(m: MeshBuilder, s: number): void {
  const put: Put = (mat, q, z0, z1) => sweepZ(m, mat, q.map(([x, y]): [number, number] => [s * x, y]), side(s, z0, z1));
  const top = HXD3C_SKIRT_Y[0] + 0.012;
  m.scope("cooler", () => {
    put("boxGrey", rect(-0.22, 0.325, 1.02, top), 0.9, 1.42);
    put("gearLight", rect(1.02, 0.36, 1.1, 0.95), 1.0, 1.36);
    put("gear", rect(1.18, 0.36, 1.24, 0.96), 1.0, 1.36);
    put("gearDark", rect(1.1, 0.45, 1.5, top - 0.004), 0.94, 1.25);
  });
  m.scope("pumps", () => {
    // the oil pump lying before the cooler, its flanges and the pipes up into the floor
    const y = 0.6, z = s * 1.18;
    const tube = (r: number, x0: number, x1: number, mat: string): void => { const q = ngon(7, r, 0, z, y); m.sweep(mat, "x", q, Math.min(s * x0, s * x1), q, Math.max(s * x0, s * x1)); };
    tube(0.11, -1.45, -0.35, "gear");
    tube(0.17, -0.42, -0.3, "gearLight");
    tube(0.15, -1.5, -1.38, "gearLight");
    m.rod("gear", [s * -0.7, 0.6, z], [s * -0.7, top, z], 0.08, 6);
    m.rod("gear", [s * -1.2, 0.6, z], [s * -1.2, top, z], 0.06, 6);
  });
  // the silver boxes: an upright front with a slanted lid leaning in over it
  for (const [n, a, b] of [["outer box", 1.84, 2.46], ["inner box", -2.72, -2.08]] as const)
    m.scope(n, () => {
      const [x0, x1] = [Math.min(s * a, s * b), Math.max(s * a, s * b)];
      const q: Ring = [[s * 0.95, 0.48], [s * 1.4, 0.48], [s * 1.45, 0.53], [s * 1.45, 0.72], [s * 1.24, 0.9], [s * 0.95, 0.9]];
      m.sweep("boxPale", "x", q, x0, q, x1);
      block(m, "gearDark", x0 + 0.06, x1 - 0.06, 0.88, top, ...side(s, 1.0, 1.2));
      // the clamp on the lid
      m.slab("black", [[x0 + 0.2, 0.74, s * 1.434], [x1 - 0.2, 0.74, s * 1.434], [x1 - 0.2, 0.86, s * 1.294], [x0 + 0.2, 0.86, s * 1.294]], [0, -0.02, s * -0.02]);
      m.rod("capPale", [(x0 + x1) / 2, 0.72, s * 1.47], [(x0 + x1) / 2, 0.88, s * 1.285], 0.022, 5);
    });
}

/** The transformer hanging across the middle, the equipment on both sides and the two bogies. */
export function hxd3cUnderframe(m: MeshBuilder): void {
  m.scope("equipment", () => {
    block(m, "gearDark", -1.75, 1.75, 0.3, HXD3C_SKIRT_Y[0] + 0.01, -0.93, 0.93);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => equipment(m, s));
  });
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e)); });
}
