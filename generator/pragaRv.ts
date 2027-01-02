// The Praga RV ("rychly vojensky", fast military), the Czechoslovak army's 6x4 lorry of 1935-1939, with the closed
// cab and the canvas tilt of the truck 4.171 in the museum at Lesany (docs/models/trucks.md).
// Metres, +X forward, +Y up, +Z right, the origin half way between the front and rear hooks.
//
// Measured on the maker's dimensioned drawing (assets/praga-rv/SOURCES.md; side view 269 px/m, plan 268 px/m, ends
// 270 px/m). Printed on it: wheelbase 3100 + 920, rear overhang 690 + 50 + 225 to the hook, length 5665 (5690 in the
// data sheet), width 1900 bumper, 1650 / 1850 cab front / back, 1930 bed, 2000 rear mudguards, track 1350 / 1500,
// tyres 6.00 x 20, bed 3050 long, its floor 1030, sides 600 + 250, cab roof 2090, tilt 2500, sill 550. Read off it:
// radiator 0.76 wide and 1.39 high, bonnet hinge 1.23, lamps 0.10 in radius at 0.94, screen 1.46 to 1.90, tilt bows
// 0.22, -0.62, -1.515 and -2.36, steering wheel on the right. From the photographs: the louvres, six holes a wheel,
// dished rear wheels, two-tier locker on the left, strapped cans on the right, foot holes and the dark number board
// in the sides, sagging canvas, search lamp on the right post, open door windows.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { blockPart, profileBody, sectionBody, truckLod } from "./lodRoad.ts";
import { rollWheels } from "./rolling.ts";
import { strokeText } from "./strokeFont.ts";
import { block, plate, side, steeredWheels } from "./vehicleParts.ts";

type P2 = readonly [number, number];

const PALETTE: Record<string, MaterialSpec> = {
  paint: { color: "#645f43", roughness: 0.55 },
  bed: { color: "#5f5a3f", roughness: 0.75 },
  rim: { color: "#5d583e", roughness: 0.6 },
  seam: { color: "#33342a", roughness: 0.9 },
  shade: { color: "#454129", roughness: 0.8 },
  cabin: { color: "#494a39", roughness: 0.9 },
  seat: { color: "#3b2f26", roughness: 0.9 },
  trim: { color: "#26282a", roughness: 0.8 },
  rubber: { color: "#2b2b2c", roughness: 1 },
  tread: { color: "#1d1d1e", roughness: 1 },
  grille: { color: "#665c40", roughness: 0.8 },
  canvas: { color: "#97815b", roughness: 1 },
  lining: { color: "#6b5d45", roughness: 1 },
  wood: { color: "#7d6a4a", roughness: 0.9 },
  can: { color: "#8f9078", roughness: 0.6 },
  hub: { color: "#4b4634", roughness: 0.7 },
  brass: { color: "#a08a52", metallic: 0.3, roughness: 0.4 },
  glass: { color: "#334d59", roughness: 0.2, metallic: 0.15, glass: true },
  light: { color: "#f5efd8", roughness: 0.2, lamp: { role: "head" } },
  red: { color: "#a52826", lamp: { role: "tail" } },
  // the search lamp's lens, the lettering and the corner ball: in the lamps' colours but never lit
  letter: { color: "#f2eede" },
  ball: { color: "#9a2f26" },
};

const FRONT = 2.16;
const REAR = [-0.94, -1.86] as const;
const WHEEL_R = 0.41;
const SIDES = 20;
/** Tread blocks round a tyre. */
const TREAD = 20;
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / SIDES);
/** The front tyre's and the rear pair's faces, |z|. */
const FRONT_TYRE: [number, number] = [0.595, 0.755];
const REAR_TYRES: ReadonlyArray<[number, number]> = [[0.585, 0.74], [0.785, 0.94]];

/** A convex polygon facing along `n`. */
function face(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, tris, n);
}

/** A strip of quads between two lines of points, each facing along its own `n`. */
function strip(m: MeshBuilder, mat: string, a: readonly Vec3[], b: readonly Vec3[], n: (i: number) => Vec3): void {
  for (let i = 0; i + 1 < a.length; i++) m.facets(mat, [a[i]!, a[i + 1]!, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!], n(i));
}

/** A cloth between two lines of points, wound the same way throughout: its front on the side the lines' order says, or its back. */
function cloth(m: MeshBuilder, mat: string, a: readonly Vec3[], b: readonly Vec3[], back: boolean): void {
  for (let i = 0; i + 1 < a.length; i++) {
    if (back) m.quad(mat, a[i]!, b[i]!, b[i + 1]!, a[i + 1]!);
    else m.quad(mat, a[i]!, a[i + 1]!, b[i + 1]!, b[i]!);
  }
}

/** A rectangle's outline with cut corners, two points a corner, from the lower left round. */
function pane(u0: number, u1: number, y0: number, y1: number, c: number): P2[] {
  return [[u0, y0 + c], [u0 + c, y0], [u1 - c, y0], [u1, y0 + c], [u1, y1 - c], [u1 - c, y1], [u0 + c, y1], [u0, y1 - c]];
}

/** The face between a four-cornered outline and a pane's eight points in it, mapped by `at`, facing `n`. */
function around(m: MeshBuilder, mat: string, out: readonly P2[], hole: readonly P2[], at: (p: P2) => Vec3, n: Vec3): void {
  for (let i = 0; i < 4; i++) {
    const c = at(out[i]!);
    const d = at(out[(i + 1) % 4]!);
    const b = at(hole[2 * i + 1]!);
    const a = at(hole[(2 * i + 2) % 8]!);
    m.facets(mat, [c, at(hole[2 * i]!), b, c, b, d, b, a, d], n);
  }
}

/** The walls through a hole from its outline to the same outline moved by `by`, facing into the hole. */
function reveal(m: MeshBuilder, mat: string, hole: readonly P2[], at: (p: P2) => Vec3, by: Vec3): void {
  const u = hole.reduce((s, p) => s + p[0], 0) / hole.length;
  const v = hole.reduce((s, p) => s + p[1], 0) / hole.length;
  const c = at([u, v]);
  hole.forEach((p, i) => {
    const a = at(p);
    const b = at(hole[(i + 1) % hole.length]!);
    const deep = (q: Vec3): Vec3 => [q[0] + by[0], q[1] + by[1], q[2] + by[2]];
    face(m, mat, [a, b, deep(b), deep(a)], [c[0] - (a[0] + b[0]) / 2, c[1] - (a[1] + b[1]) / 2, c[2] - (a[2] + b[2]) / 2]);
  });
}

/** A surface of revolution about x: rows [x, r] from front to back, round (y, z). */
function turnedX(m: MeshBuilder, mat: string, rows: readonly P2[], y: number, z: number, n: number): void {
  for (let i = 0; i + 1 < rows.length; i++) {
    const [p, q] = [rows[i]!, rows[i + 1]!];
    for (let j = 0; j < n; j++) {
      const [a, b] = [(j * 2 * Math.PI) / n, ((j + 1) * 2 * Math.PI) / n];
      const at = (r: P2, f: number): Vec3 => [r[0], y + r[1] * Math.sin(f), z + r[1] * Math.cos(f)];
      const h = (a + b) / 2;
      const out: Vec3 = [q[1] - p[1], (p[0] - q[0]) * Math.sin(h), (p[0] - q[0]) * Math.cos(h)];
      if (p[1] > 0) m.facets(mat, [at(p, a), at(p, b), at(q, b)], out);
      if (q[1] > 0) m.facets(mat, [at(p, a), at(q, b), at(q, a)], out);
    }
  }
}

// --- the wheels ------------------------------------------------------------------------------

interface Turn { d: number; r: number; mat: string }

/** A surface of revolution about a wheel's axle: rows from the face `zf` outwards by `d`, each band in its later row's material. */
function turnedZ(m: MeshBuilder, x: number, zf: number, s: number, rows: readonly Turn[], n: number): void {
  for (let i = 1; i < rows.length; i++) {
    const [p, q] = [rows[i - 1]!, rows[i]!];
    for (let j = 0; j < n; j++) {
      const [a, b] = [((j - 0.5) * 2 * Math.PI) / n, ((j + 0.5) * 2 * Math.PI) / n];
      const at = (t: Turn, f: number): Vec3 => [x + t.r * Math.cos(f), AXLE_Y + t.r * Math.sin(f), zf + s * t.d];
      const h = (a + b) / 2;
      const out: Vec3 = [(q.d - p.d) * Math.cos(h), (q.d - p.d) * Math.sin(h), s * (p.r - q.r)];
      if (p.r > 0) m.facets(q.mat, [at(p, a), at(p, b), at(q, b)], out);
      if (q.r > 0) m.facets(q.mat, [at(p, a), at(q, b), at(q, a)], out);
    }
  }
}

/** The plain round tyre between |z| `a` and `b` on side `s`; `outer`: its outer wall, for the rim to sit in, is seen. */
function tyre(m: MeshBuilder, x: number, a: number, b: number, s: number, outer: boolean): void {
  const w = b - a;
  const rows: Turn[] = [{ d: 0, r: WHEEL_R * 0.84, mat: "rubber" }, { d: 0.028, r: WHEEL_R, mat: "tread" }, { d: w - 0.028, r: WHEEL_R, mat: "tread" }, { d: w, r: WHEEL_R * 0.84, mat: "rubber" }];
  if (outer) rows.push({ d: w - 0.032, r: 0.268, mat: "rubber" });
  turnedZ(m, x, s * a, s, rows, SIDES);
  // the wall towards the frame, or the gap between a pair
  const wall = (d: number, e: number): void => face(m, "rubber", Array.from({ length: SIDES }, (_, j): Vec3 => {
    const f = ((j - 0.5) * 2 * Math.PI) / SIDES;
    return [x + WHEEL_R * 0.84 * Math.cos(f), AXLE_Y + WHEEL_R * 0.84 * Math.sin(f), s * (a + d)];
  }), [0, 0, e * s]);
  wall(0, -1);
  if (!outer) wall(w, 1);
}

/**
 * What turns in a tyre: its steel disc with six round holes, hub and nuts, and the tread's blocks on the shoulder.
 * A front disc bulges out to the hub; a rear one is a deep dish with the holes at its bottom.
 */
function disc(m: MeshBuilder, x: number, a: number, b: number, s: number, name: string, rear: boolean): void {
  const f = s * b;
  m.spin(name, [x, AXLE_Y, (s * (a + b)) / 2], () => {
    const rows: Turn[] = rear
      ? [{ d: -0.03, r: 0.3, mat: "rim" }, { d: -0.006, r: 0.262, mat: "rim" }, { d: -0.085, r: 0.235, mat: "rim" }, { d: -0.11, r: 0.1, mat: "rim" }, { d: -0.06, r: 0.085, mat: "rim" }, { d: -0.06, r: 0.045, mat: "rim" }, { d: -0.02, r: 0.04, mat: "hub" }, { d: -0.02, r: 0, mat: "hub" }]
      : [{ d: -0.03, r: 0.3, mat: "rim" }, { d: -0.004, r: 0.265, mat: "rim" }, { d: -0.035, r: 0.245, mat: "rim" }, { d: 0.004, r: 0.12, mat: "rim" }, { d: 0.02, r: 0.115, mat: "rim" }, { d: 0.024, r: 0.055, mat: "rim" }, { d: 0.05, r: 0.042, mat: "hub" }, { d: 0.05, r: 0, mat: "hub" }];
    turnedZ(m, x, f, s, rows, 12);
    // the disc's slope carries the holes: [r, d] at its two ends
    const [r0, d0, r1, d1] = rear ? [0.1, -0.11, 0.235, -0.085] : [0.12, 0.004, 0.245, -0.035];
    const on = (r: number, t: number, by: number): Vec3 => {
      // a twelve-sided disc: the flat stands nearer the axle than its corners
      const step = Math.PI / 6;
      const c = Math.round(t / step) * step;
      const across = (r * Math.cos(t - c)) / Math.cos(Math.PI / 12);
      const d = d0 + ((d1 - d0) * (across - r0)) / (r1 - r0);
      return [x + r * Math.cos(t), AXLE_Y + r * Math.sin(t), f + s * (d + by)];
    };
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3;
      const c = rear ? 0.178 : 0.192;
      const pts = Array.from({ length: 8 }, (_, k): Vec3 => {
        const g = (k * Math.PI) / 4;
        return on(c + 0.037 * Math.cos(g), t + (0.037 * Math.sin(g)) / c, 0.003);
      });
      face(m, "tread", pts, [0, 0, s]);
      const u = t + Math.PI / 6;
      const [nx, ny, w] = [x + 0.088 * Math.cos(u), AXLE_Y + 0.088 * Math.sin(u), rear ? -0.07 : 0.018];
      const foot = [[nx - 0.018, ny - 0.012], [nx + 0.018, ny - 0.012], [nx, ny + 0.02]] as P2[];
      const tip: Vec3 = [nx, ny, f + s * (w + 0.024)];
      foot.forEach((p, k) => {
        const q = foot[(k + 1) % 3]!;
        face(m, "seam", [[p[0], p[1], f + s * w], [q[0], q[1], f + s * w], tip], [(p[0] + q[0]) / 2 - nx, (p[1] + q[1]) / 2 - ny, s * 0.005]);
      });
    }
    // the blocks of the cross-country tread, seen on the shoulder: ridges whose ends run into the tyre
    for (let i = 0; i < TREAD; i++) {
      const t = ((i + 0.5) * 2 * Math.PI) / TREAD;
      const [p, q] = [t - 0.062, t + 0.062];
      const P = (r: number, g: number, d: number): Vec3 => [x + WHEEL_R * r * Math.cos(g), AXLE_Y + WHEEL_R * r * Math.sin(g), f + s * d];
      const [A, B, C, D, E, F] = [P(0.845, p, -0.006), P(0.845, q, -0.006), P(0.935, p, -0.001), P(0.935, q, -0.001), P(0.975, p, -0.034), P(0.975, q, -0.034)];
      face(m, "tread", [A, B, D, C], [0, 0, s]);
      face(m, "tread", [C, D, F, E], [Math.cos(t), Math.sin(t), s]);
      face(m, "tread", [A, C, E], [Math.sin(t), -Math.cos(t), 0]);
      face(m, "tread", [B, D, F], [-Math.sin(t), Math.cos(t), 0]);
    }
  });
}

/** The rolling part of a rear wheel (rolling.ts). */
const rearSpin = (i: number, s: number): string => `wheel-rear-${i + 1}-${s < 0 ? "left" : "right"}`;
const frontSpin = (s: number): string => `wheel-front-${s < 0 ? "left" : "right"}-spin`;

// --- the chassis -----------------------------------------------------------------------------

function chassis(m: MeshBuilder): void {
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the rails: low under the engine, rising over the rear axles
      block(m, "trim", 1.28, 2.69, 0.4, 0.565, ...side(s, 0.265, 0.325));
      plate(m, "trim", [[1.3, 0.565], [-0.3, 0.565], [-0.62, 0.72], [-2.53, 0.72]], [[1.3, 0.4], [-0.33, 0.4], [-0.76, 0.54], [-2.53, 0.575]], ...side(s, 0.33, 0.39));
    }
    for (const x of [1.25, 0.1, -2.5]) block(m, "trim", x - 0.04, x + 0.04, x < -1 ? 0.6 : 0.42, x < -1 ? 0.7 : 0.55, -0.33, 0.33);
    // the engine's sump, the gearbox and the auxiliary box
    block(m, "trim", 1.54, 2.6, 0.54, 0.874, -0.3, 0.3);
    block(m, "trim", 1.72, 2.5, 0.34, 0.545, -0.2, 0.2);
    block(m, "trim", 0.72, 1.6, 0.4, 0.56, -0.15, 0.15);
    block(m, "trim", 0.16, 0.6, 0.36, 0.58, -0.17, 0.17);
    m.rod("trim", [0.2, 0.47, 0], [-1.9, 0.47, 0], 0.035, 6);
  });
  m.scope("independent front suspension", () => {
    for (const s of [-1, 1]) {
      m.rod("trim", [FRONT + 0.1, 0.33, s * 0.2], [FRONT, AXLE_Y - 0.05, s * 0.53], 0.028, 6);
      m.rod("trim", [FRONT - 0.18, 0.33, s * 0.2], [FRONT, AXLE_Y - 0.05, s * 0.53], 0.028, 6);
    }
  });
  m.scope("exhaust", () => {
    m.rod("can", [0.98, 0.48, -0.52], [0.5, 0.48, -0.52], 0.065, 8);
    m.rod("trim", [1.55, 0.47, -0.4], [0.97, 0.48, -0.52], 0.024, 5);
    m.rod("trim", [0.51, 0.48, -0.52], [-0.42, 0.46, -0.56], 0.024, 5);
  });
  m.scope("swinging half axles and springs", () => {
    for (const x of REAR) {
      m.sweep("trim", "z", octagon(x, 0.47, 0.13), -0.1, octagon(x, 0.47, 0.13), 0.1);
      for (const s of [-1, 1]) m.rod("trim", [x, 0.47, s * 0.08], [x, AXLE_Y, s * 0.79], 0.05, 6);
    }
    const mid = (REAR[0] + REAR[1]) / 2;
    for (const s of [-1, 1]) {
      const z = side(s, 0.43, 0.51);
      // the half-elliptic spring from axle to axle, hung at its middle
      plate(m, "trim", [[REAR[0] + 0.06, 0.5], [-1.15, 0.6], [mid, 0.645], [-1.65, 0.6], [REAR[1] - 0.06, 0.5]], [[REAR[0] + 0.06, 0.455], [-1.15, 0.53], [mid, 0.545], [-1.65, 0.53], [REAR[1] - 0.06, 0.455]], z[0], z[1]);
      block(m, "trim", mid - 0.09, mid + 0.09, 0.5, 0.7, ...side(s, 0.38, 0.54));
    }
  });
  m.scope("rear wheels", () => {
    REAR.forEach((x, i) => {
      for (const s of [-1, 1]) {
        tyre(m, x, REAR_TYRES[0]![0], REAR_TYRES[0]![1], s, false);
        tyre(m, x, REAR_TYRES[1]![0], REAR_TYRES[1]![1], s, true);
        disc(m, x, REAR_TYRES[1]![0], REAR_TYRES[1]![1], s, rearSpin(i, s), true);
      }
    });
  });
  m.scope("hooks and hitch", () => {
    for (const s of [-1, 1]) {
      // the open hooks on the rails' ends
      m.rod("trim", [2.66, 0.5, s * 0.295], [2.79, 0.48, s * 0.295], 0.022, 6);
      m.rod("trim", [2.785, 0.477, s * 0.295], [2.826, 0.515, s * 0.295], 0.02, 6);
      m.rod("trim", [2.82, 0.505, s * 0.295], [2.8, 0.56, s * 0.295], 0.016, 5);
    }
    block(m, "trim", -2.56, -2.52, 0.6, 0.77, -0.43, 0.43);
    m.rod("trim", [-2.54, 0.7, 0], [-2.72, 0.7, 0], 0.05, 8);
    m.rod("trim", [-2.7, 0.71, 0], [-2.77, 0.625, 0], 0.03, 6);
    m.rod("trim", [-2.76, 0.63, 0], [-2.825, 0.67, 0], 0.026, 6);
    m.rod("trim", [-2.82, 0.655, 0], [-2.8, 0.75, 0], 0.02, 5);
    m.rod("trim", [-2.68, 0.73, 0], [-2.73, 0.82, 0], 0.018, 5);
  });
}

function octagon(u: number, v: number, r: number): Ring {
  return Array.from({ length: 8 }, (_, i): [number, number] => [u + r * Math.cos(((i + 0.5) * Math.PI) / 4), v + r * Math.sin(((i + 0.5) * Math.PI) / 4)]);
}

// --- bonnet, radiator, front mudguards -------------------------------------------------------

const RAD_X = 2.68;
const BONNET_FRONT = 2.615;
const COWL = 1.671;
const CAB_X = 1.556;
/** The bonnet's half width: it widens from the radiator back to the cab. */
const bonnetHalf = (x: number): number => 0.385 + ((BONNET_FRONT - x) * (0.652 - 0.385)) / (BONNET_FRONT - COWL);
/** The bonnet's section at x from the left sill over the top: [z, y]. */
function bonnetSection(x: number, h: number, low: number, up: number): Vec3[] {
  const right: P2[] = [[0, 1.392], [h * 0.45, 1.383], [h - 0.11, 1.352], [h - 0.03, 1.3], [h, 1.235], [h, low]];
  const half = right.map(([z, y]): Vec3 => [x, y > 1 ? y + up : y, z]);
  return [...half.slice(1).reverse().map((p): Vec3 => [p[0], p[1], -p[2]]), ...half];
}

function bonnet(m: MeshBuilder): void {
  m.scope("bonnet", () => {
    const [a, b] = [bonnetSection(BONNET_FRONT, bonnetHalf(BONNET_FRONT), 0.87, -0.012), bonnetSection(COWL, bonnetHalf(COWL), 0.87, 0.004)];
    const out = (r: readonly Vec3[]) => (i: number): Vec3 => [0, (r[i]![1] + r[i + 1]![1]) / 2 - 1.15, (r[i]![2] + r[i + 1]![2]) * 1.2];
    strip(m, "paint", a, b, out(a));
    // the cowl, a hand's breadth of sheet flaring up to the screen
    const [c, d] = [bonnetSection(COWL, bonnetHalf(COWL) + 0.012, 0.87, 0.016), bonnetSection(CAB_X - 0.004, 0.71, 0.87, 0.052)];
    strip(m, "paint", c, d, out(c));
    strip(m, "seam", b, c, () => [1, 0, 0]);
    // hinges along the top and at the shoulders
    const line = (za: number, ya: number, zb: number, yb: number): void => m.rod("seam", [BONNET_FRONT - 0.005, ya, za], [COWL + 0.002, yb, zb], 0.009, 4);
    line(0, 1.381, 0, 1.397);
    for (const s of [-1, 1]) line(s * 0.386, 1.225, s * 0.653, 1.241);
    for (const s of [-1, 1]) {
      const zs = (x: number, by: number): number => s * (bonnetHalf(x) + by);
      const n: Vec3 = [0.28, 0, s];
      // the louvres, pressed out of the side, the sheet between them in their shade
      const field = ([[2.495, 0.994], [2.495, 1.181], [1.772, 1.181], [1.772, 0.994]] as P2[]).map(([x, y]): Vec3 => [x, y, zs(x, 0.003)]);
      m.slab("shade", field, [0, 0, -s * 0.01]);
      for (let i = 0; i < 13; i++) {
        const x = 2.47 - i * 0.056;
        const [x0, x1, xm] = [x - 0.021, x + 0.021, x - 0.004];
        const [A, B, C, D] = [[x0, 1.0, zs(x0, 0)], [x0, 1.175, zs(x0, 0)], [x1, 1.175, zs(x1, 0)], [x1, 1.0, zs(x1, 0)]] as [Vec3, Vec3, Vec3, Vec3];
        const [E, F]: [Vec3, Vec3] = [[xm, 1.015, zs(xm, 0.028)], [xm, 1.16, zs(xm, 0.028)]];
        face(m, "seam", [A, B, F, E], [-1, 0, s * 0.3]);
        face(m, "paint", [C, D, E, F], n);
        face(m, "paint", [B, C, F], [0, 1, 0]);
        face(m, "paint", [A, D, E], [0, -1, 0]);
      }
      // the toggles that hold the sides down
      for (const x of [1.74, 2.54]) {
        block(m, "trim", x - 0.008, x + 0.008, 0.9, 1.0, ...side(s, bonnetHalf(x) - 0.01, bonnetHalf(x) + 0.022));
        block(m, "trim", x - 0.032, x + 0.032, 0.985, 1.001, ...side(s, bonnetHalf(x) - 0.02, bonnetHalf(x) + 0.028));
      }
    }
  });
}

/** The radiator shell's outline, right half from the bottom of the apron to the crown: [z, y]. */
const SHELL: readonly P2[] = [[0, 0.275], [0.14, 0.295], [0.255, 0.38], [0.3, 0.5], [0.345, 0.6], [0.384, 0.72], [0.384, 1.2], [0.368, 1.285], [0.315, 1.345], [0.17, 1.378], [0, 1.392]];
const CORE_TOP: readonly P2[] = [[0.305, 1.225], [0.285, 1.275], [0.17, 1.305], [0.06, 1.3], [0, 1.275]];

function radiator(m: MeshBuilder): void {
  m.scope("radiator", () => {
    const back = BONNET_FRONT - 0.012;
    for (const s of [-1, 1]) {
      const P = (p: P2, x: number): Vec3 => [x, p[1], s * p[0]];
      // the shell's rounded edge: a bevel, then the side back to the bonnet
      const edge = (p: P2): P2 => [p[0] === 0 ? 0 : p[0] - 0.016, p[1] + (p[1] > 0.9 ? (p[1] > 1.25 ? -0.016 : 0) : p[1] < 0.55 ? 0.014 : 0)];
      const [A, B, C] = [SHELL.map((p) => P(edge(p), RAD_X)), SHELL.map((p) => P(p, RAD_X - 0.02)), SHELL.map((p) => P(p, back))];
      const n = (i: number): Vec3 => {
        const [p, q] = [SHELL[i]!, SHELL[i + 1]!];
        return [0.3, -(q[0] - p[0]), s * (q[1] - p[1])];
      };
      strip(m, "paint", A, B, n);
      strip(m, "paint", B, C, n);
      strip(m, "paint", C, C.map((p): Vec3 => [p[0], Math.min(1.3, Math.max(p[1], 0.5)), p[2] * 0.6]), () => [-1, 0, 0]);
      const E = (i: number): P2 => edge(SHELL[i]!);
      const f = (pts: readonly P2[]): void => face(m, "paint", pts.map((p) => P(p, RAD_X)), [1, 0, 0]);
      // the apron under the core, the side and the crown round it
      const foot: P2 = [0.305, 0.655];
      f([[0, 0.655], E(0), E(1), E(2), E(3), E(4), foot]);
      f([foot, E(4), E(5), E(6), CORE_TOP[0]!]);
      f([CORE_TOP[0]!, E(6), E(7), CORE_TOP[1]!]);
      f([CORE_TOP[1]!, E(7), E(8)]);
      f([CORE_TOP[1]!, E(8), E(9), CORE_TOP[2]!]);
      f([CORE_TOP[2]!, E(9), CORE_TOP[3]!]);
      f([CORE_TOP[3]!, E(9), E(10), CORE_TOP[4]!]);
      // the opening's edge
      const rim: P2[] = [[0, 0.655], foot, ...CORE_TOP];
      strip(m, "paint", rim.map((p) => P(p, RAD_X)), rim.map((p) => P(p, RAD_X - 0.045)), (i) => {
        const [p, q] = [rim[i]!, rim[i + 1]!];
        return [0, q[0] - p[0], -s * (q[1] - p[1])];
      });
      face(m, "tread", rim.map((p) => P(p, RAD_X - 0.045)), [1, 0, 0]);
    }
    // six elements bolted together, each with its own tank loop over it
    for (let i = 0; i < 6; i++) {
      const z = -0.25 + i * 0.1;
      const ring: Ring = [[RAD_X - 0.06, z - 0.05], [RAD_X - 0.028, z - 0.047], [RAD_X - 0.016, z], [RAD_X - 0.028, z + 0.047], [RAD_X - 0.06, z + 0.05]];
      const bar = ring.map(([x, w]): [number, number] => [x, w]);
      strip(m, "grille", bar.slice(1, 4).map(([x, w]): Vec3 => [x, 0.66, w]), bar.slice(1, 4).map(([x, w]): Vec3 => [x, 1.205, w]), (k) => [1, 0, k === 0 ? -0.15 : 0.15]);
      face(m, "grille", bar.slice(1, 4).concat([[RAD_X - 0.044, z]]).map(([x, w]): Vec3 => [x, 1.205, w]), [0, 1, 0]);
      const loop = Array.from({ length: 8 }, (_, k): [number, number] => [z + 0.04 * Math.cos((k * Math.PI) / 4), 1.235 + 0.04 * Math.sin((k * Math.PI) / 4)]);
      m.sweep("paint", "x", loop, RAD_X - 0.043, loop, RAD_X - 0.02, false);
      face(m, "paint", loop.map(([w, y]): Vec3 => [RAD_X - 0.02, y, w]), [1, 0, 0]);
      const eye = Array.from({ length: 5 }, (_, k): Vec3 => [RAD_X - 0.016, 1.235 + 0.018 * Math.sin(k * 1.2566), z + 0.018 * Math.cos(k * 1.2566)]);
      face(m, "tread", eye, [1, 0, 0]);
    }
    // the maker's shield and the filler cap
    m.slab("letter", [[RAD_X + 0.009, 1.372, -0.022], [RAD_X + 0.009, 1.372, 0.022], [RAD_X + 0.009, 1.335, 0.02], [RAD_X + 0.009, 1.312, 0], [RAD_X + 0.009, 1.335, -0.02]], [-0.02, 0, 0]);
    m.slab("ball", [[RAD_X + 0.013, 1.364, -0.013], [RAD_X + 0.013, 1.364, 0.013], [RAD_X + 0.013, 1.326, 0]], [-0.008, 0, 0]);
    const cap = (r: number): Ring => Array.from({ length: 10 }, (_, i): [number, number] => [2.635 + r * Math.cos((i * Math.PI) / 5), -r * Math.sin((i * Math.PI) / 5)]);
    m.prism("paint", cap(0.036), 1.36, 1.405);
    m.prism("paint", cap(0.046), 1.403, 1.43);
    m.cap("paint", cap(0.046), 1.403, false);
    // number plate, starting dog
    block(m, "tread", RAD_X - 0.01, RAD_X + 0.016, 0.395, 0.525, -0.205, 0.205);
    for (const [y0, y1, z0, z1] of [[0.4, 0.406, -0.2, 0.2], [0.514, 0.52, -0.2, 0.2], [0.406, 0.514, -0.2, -0.194], [0.406, 0.514, 0.194, 0.2]] as Array<[number, number, number, number]>) {
      face(m, "letter", [[RAD_X + 0.02, y0, z0], [RAD_X + 0.02, y0, z1], [RAD_X + 0.02, y1, z1], [RAD_X + 0.02, y1, z0]], [1, 0, 0]);
    }
    m.facets("letter", strokeText("4.171", 0.15, 0.422, 0.076, 0.048, 0.02, true, 0.013).map(([z, y]): Vec3 => [RAD_X + 0.02, y, z]), [1, 0, 0]);
    m.rod("trim", [RAD_X - 0.02, 0.335, 0], [RAD_X + 0.05, 0.335, 0], 0.024, 6);
  });
}

/** The front mudguard's line over the wheel, front to back: [x, y]. */
const GUARD: readonly P2[] = [[2.605, 0.545], [2.585, 0.68], [2.525, 0.81], [2.42, 0.915], [2.28, 0.975], [2.13, 0.99], [1.98, 0.955], [1.84, 0.875], [1.73, 0.755], [1.65, 0.59], [1.605, 0.38]];

/** A line moved inwards, towards (cx, cy), by `by`. */
const sunk = (line: readonly P2[], by: number, cx: number, cy: number): P2[] => line.map(([x, y]): P2 => {
  const l = Math.hypot(x - cx, y - cy);
  return [x - ((x - cx) * by) / l, y - ((y - cy) * by) / l];
});

/** A pressed mudguard on side `s`: its crown, its rolled outer edge, its underside; `inner` is its inner edge's |z| by point. */
function mudguard(m: MeshBuilder, s: number, line: readonly P2[], inner: (i: number) => number, z1: number, cx: number, cy: number, roll: number): void {
  const at = (l: readonly P2[], z: (i: number) => number): Vec3[] => l.map(([x, y], i): Vec3 => [x, y, s * z(i)]);
  const rows = [at(line, inner), at(line, () => z1 - roll), at(sunk(line, 0.022, cx, cy), () => z1 - roll * 0.35), at(sunk(line, 0.07, cx, cy), () => z1)];
  const up = (i: number): Vec3 => [(line[i]![0] + line[i + 1]![0]) / 2 - cx, (line[i]![1] + line[i + 1]![1]) / 2 - cy, 0];
  strip(m, "paint", rows[0]!, rows[1]!, up);
  strip(m, "paint", rows[1]!, rows[2]!, (i) => [up(i)[0], up(i)[1], s * 0.3]);
  strip(m, "paint", rows[2]!, rows[3]!, (i) => [up(i)[0] * 0.3, up(i)[1] * 0.3, s]);
  // the underside, and the edge between the two skins
  const low = sunk(line, 0.07, cx, cy);
  const under = [at(sunk(line, 0.012, cx, cy), inner), at(sunk(line, 0.042, cx, cy), () => z1 - roll * 0.5), at(low, () => z1 - 0.014)];
  for (let k = 0; k < 2; k++) strip(m, "trim", under[k]!, under[k + 1]!, (i) => [-up(i)[0], -up(i)[1], 0]);
  strip(m, "paint", rows[3]!, under[2]!, (i) => [-up(i)[0], -up(i)[1], 0]);
  strip(m, "trim", rows[0]!, under[0]!, () => [0, 0, -s]);
  for (const e of [0, line.length - 1]) {
    const n: Vec3 = e ? [-0.2, -1, 0] : [0.2, -1, 0];
    face(m, "paint", [rows[0]![e]!, rows[1]![e]!, under[1]![e]!, under[0]![e]!], n);
    face(m, "paint", [rows[1]![e]!, rows[2]![e]!, rows[3]![e]!, under[2]![e]!, under[1]![e]!], n);
  }
}

function front(m: MeshBuilder): void {
  m.scope("front mudguards", () => {
    for (const s of [-1, 1]) {
      const inner = GUARD.map(([x, y]) => (y > 0.85 ? bonnetHalf(x) - 0.014 : x > 2 ? 0.36 : 0.6));
      mudguard(m, s, GUARD, (i) => inner[i]!, 0.84, FRONT, AXLE_Y, 0.19);
      // the splash plate from the bonnet's sill in to the frame, over the turning wheel
      const xa = 2.56;
      face(m, "trim", [[xa, 0.872, s * 0.3], [xa, 0.872, s * (bonnetHalf(xa) - 0.004)], [COWL, 0.872, s * 0.648], [COWL, 0.872, s * 0.3]], [0, -1, 0]);
      face(m, "trim", [[xa, 0.874, s * 0.3], [xa, 0.874, s * (bonnetHalf(xa) - 0.004)], [COWL, 0.874, s * 0.648], [COWL, 0.874, s * 0.3]], [0, 1, 0]);
    }
  });
  m.scope("head lamps", () => {
    for (const s of [-1, 1]) {
      const [y, z] = [0.938, s * 0.58];
      turnedX(m, "trim", [[2.718, 0.094], [2.722, 0.107], [2.7, 0.108], [2.64, 0.09], [2.595, 0.05], [2.58, 0]], y, z, 10);
      turnedX(m, "light", [[2.73, 0], [2.726, 0.05], [2.717, 0.096]], y, z, 10);
      m.rod("trim", [2.64, 0.94, s * 0.37], [2.64, 0.94, s * 0.52], 0.019, 6);
      m.sweep("brass", "z", octagon(2.64, 0.94, 0.03), s * 0.382, octagon(2.64, 0.94, 0.03), s * 0.405);
    }
  });
  m.scope("tubular bumper", () => {
    const [x, y] = [2.775, 0.69];
    const tube = (r: number): Ring => octagon(x, y, r);
    m.sweep("paint", "z", tube(0.034), -0.83, tube(0.034), 0.83);
    for (const s of [-1, 1]) {
      m.sweep("paint", "z", tube(0.041), s * 0.33, tube(0.041), s * 0.355);
      const ends: Array<[number, number]> = [[0.82, 0.045], [0.85, 0.045], [0.872, 0.026]];
      for (let i = 0; i + 1 < ends.length; i++) m.sweep("paint", "z", tube(ends[i]![1]), s * ends[i]![0], tube(ends[i + 1]![1]), s * ends[i + 1]![0]);
      // its stays, and the wire feelers that show the driver its ends
      m.slab("paint", [[x + 0.012, y - 0.02, s * 0.35], [x - 0.03, y - 0.02, s * 0.35], [2.63, 0.42, s * 0.35], [2.68, 0.41, s * 0.35]], [0, 0, -s * 0.03]);
      const wire: Vec3[] = [[x, y + 0.03, s * 0.84], [x, 0.83, s * 0.85], [x, 0.895, s * 0.885], [x, 0.93, s * 0.935]];
      for (let i = 0; i + 1 < wire.length; i++) m.rod("trim", wire[i]!, wire[i + 1]!, 0.008, 4);
      m.sweep("trim", "z", octagon(x, 0.933, 0.017), s * 0.925, octagon(x, 0.933, 0.017), s * 0.952);
    }
  });
}

// --- the cab ---------------------------------------------------------------------------------

/** The cab front's x at a height: upright behind the bonnet, then raked with the screen. */
const cabFront = (y: number): number => (y <= 1.4 ? CAB_X : CAB_X - (y - 1.4) * 0.185);
const CAB_BACK = 0.512;
/** The cab's half width at x: wider towards the back. */
const cabHalf = (x: number): number => 0.925 - ((x - 0.62) * 0.1) / 0.88;
/** The corner post's end, where the flat side begins; the side's rear end. */
const POST = 0.1;
const SIDE_BACK = 0.6;
const CAB_Y = [0.56, 0.7, 1.4, 1.95] as const;
/** A door window's outline: its front edge leans back with the post. */
const doorPane = (x0: number, x1: number, y0: number, y1: number, c: number): P2[] => pane(x0, x1, y0, y1, c).map(([x, y]): P2 => [x > 1.1 ? x - (y - 1.485) * 0.17 : x, y]);
const DOOR_WINDOW = doorPane(0.74, 1.395, 1.485, 1.9, 0.045);

/** The cab's plan at height y from the front's middle round the right to the back's middle, drawn in by `t` (the roof's rows). */
function cabPlan(y: number, t: number): Vec3[] {
  const f = cabFront(Math.min(y, 1.95)) - t * 0.9;
  const b = CAB_BACK + t * 0.75;
  const h = (x: number): number => cabHalf(x) - t;
  const k = Math.max(0.2, 1 - t);
  return [[f, y, 0], [f, y, 0.745 * k], [f - 0.03, y, 0.795 * k], [f - POST, y, h(f - POST)], [SIDE_BACK + t * 0.6, y, h(SIDE_BACK)], [b + 0.022, y, h(SIDE_BACK) - 0.03], [b, y, h(SIDE_BACK) - 0.1], [b, y, 0]];
}

function cab(m: MeshBuilder): void {
  const sideN = (s: number): Vec3 => [0.11, 0, s];
  /** A point on the flat cab side, `by` out of it. */
  const onSide = (s: number, by: number) => (p: P2): Vec3 => [p[0], p[1], s * (cabHalf(p[0]) + by)];
  m.scope("cab shell", () => {
    for (const s of [-1, 1]) {
      const mir = (p: Vec3): Vec3 => [p[0], p[1], s * p[2]];
      for (let j = 0; j + 1 < CAB_Y.length; j++) {
        const [a, b] = [cabPlan(CAB_Y[j]!, 0), cabPlan(CAB_Y[j + 1]!, 0)];
        for (let i = 0; i + 1 < a.length; i++) {
          if (j === 2 && (i === 0 || i === 3)) continue;
          const n: Vec3 = i === 0 ? [1, 0, 0] : i === 1 ? [1, 0, s * 0.3] : i === 2 ? [0.5, 0, s] : i === 3 ? [0.1, 0, s] : i === 4 ? [-0.5, 0, s] : i === 5 ? [-1, 0, s * 0.5] : [-1, 0, 0];
          face(m, "paint", [mir(a[i]!), mir(a[i + 1]!), mir(b[i + 1]!), mir(b[i]!)], n);
        }
      }
      // the door window stands open, as on most photographs: the sheet round it, its depth, the lining
      const [f0, f1] = [cabFront(1.4) - POST, cabFront(1.95) - POST];
      const out: P2[] = [[SIDE_BACK, 1.4], [f0, 1.4], [f1, 1.95], [SIDE_BACK, 1.95]];
      around(m, "paint", out, DOOR_WINDOW, onSide(s, 0), sideN(s));
      reveal(m, "paint", DOOR_WINDOW, onSide(s, 0), [0, 0, -s * 0.045]);
      around(m, "cabin", [[0.58, 0.6], [1.52, 0.6], [1.43, 1.94], [0.58, 1.94]], DOOR_WINDOW, onSide(s, -0.045), [0, 0, -s]);
      face(m, "cabin", ([[1.52, 0.6, cabHalf(1.52) - 0.045], [cabFront(0.6) - 0.045, 0.6, 0.745], [cabFront(1.4) - 0.045, 1.4, 0.745], [1.466, 1.4, cabHalf(1.466) - 0.045]] as Vec3[]).map(mir), [-1, 0, -s]);
      face(m, "cabin", ([[1.466, 1.4, cabHalf(1.466) - 0.045], [cabFront(1.4) - 0.045, 1.4, 0.745], [cabFront(1.935) - 0.05, 1.935, 0.745], [1.43, 1.935, cabHalf(1.43) - 0.047]] as Vec3[]).map(mir), [-1, 0, -s]);
      // the pane let down to a hand's breadth over the sill
      m.slab("glass", ([[0.735, 1.478], [1.4, 1.478], [1.394, 1.52], [0.735, 1.52]] as P2[]).map(onSide(s, -0.02)), [0, 0, -s * 0.006]);
    }
  });
  m.scope("cab roof", () => {
    const rows: Array<[number, number]> = [[1.95, 0], [2.005, 0.03], [2.045, 0.085], [2.078, 0.2], [2.096, 0.38]];
    for (const s of [-1, 1]) {
      for (let j = 0; j + 1 < rows.length; j++) {
        const [a, b] = [cabPlan(rows[j]![0], rows[j]![1]), cabPlan(rows[j + 1]![0], rows[j + 1]![1])];
        strip(m, "paint", a.map((p): Vec3 => [p[0], p[1] + crown(p[2], rows[j]![1]), s * p[2]]), b.map((p): Vec3 => [p[0], p[1] + crown(p[2], rows[j + 1]![1]), s * p[2]]), (i) => {
          const q = a[i]!;
          const r = a[i + 1]!;
          return [(q[0] + r[0]) / 2 - 1.0, 0.25, s * (q[2] + r[2]) * 0.5];
        });
      }
      const top = cabPlan(2.096, 0.38).map((p): Vec3 => [p[0], p[1] + crown(p[2], 0.38), s * p[2]]);
      face(m, "paint", top, [0, 1, 0]);
      // the drip rail over the door
      m.slab("paint", ([[0.68, 1.945], [1.36, 1.945], [1.35, 1.965], [0.68, 1.965]] as P2[]).map(onSide(s, 0.02)), [0, 0, -s * 0.04]);
    }
  });
  m.scope("windscreen", () => {
    const at = (by: number) => (p: P2): Vec3 => [cabFront(p[1]) + by, p[1], p[0]];
    for (const s of [-1, 1]) {
      const hole = pane(s > 0 ? 0.03 : -0.715, s > 0 ? 0.715 : -0.03, 1.47, 1.895, 0.016);
      const out: P2[] = s > 0 ? [[0, 1.4], [0.745, 1.4], [0.745, 1.95], [0, 1.95]] : [[-0.745, 1.4], [0, 1.4], [0, 1.95], [-0.745, 1.95]];
      around(m, "paint", out, hole, at(0), [1, 0.18, 0]);
      reveal(m, "paint", hole, at(0), [-0.045, 0, 0]);
      around(m, "cabin", out, hole, at(-0.045), [-1, 0, 0]);
      const g = pane(s > 0 ? 0.025 : -0.72, s > 0 ? 0.72 : -0.025, 1.465, 1.9, 0.016);
      m.slab("glass", g.map(at(-0.018)), [-0.008, 0, 0]);
      // the pane's own frame, proud of the sheet
      const [z0, z1] = side(s, 0.022, 0.724);
      for (const [a0, a1, y0, y1] of [[z0, z1, 1.458, 1.476], [z0, z1, 1.89, 1.907], [z0, z0 + 0.016, 1.476, 1.89], [z1 - 0.016, z1, 1.476, 1.89]] as Array<[number, number, number, number]>) {
        m.slab("paint", ([[a0, y0], [a1, y0], [a1, y1], [a0, y1]] as P2[]).map(at(0.012)), [-0.02, 0, 0]);
      }
      // the wiper hangs from the roof's edge
      m.rod("trim", [cabFront(1.925) + 0.018, 1.925, s * 0.4], [cabFront(1.74) + 0.014, 1.74, s * 0.55], 0.006, 4);
      block(m, "trim", cabFront(1.93) - 0.02, cabFront(1.93) + 0.03, 1.915, 1.942, s * 0.4 - 0.016, s * 0.4 + 0.016);
    }
  });
  m.scope("doors", () => {
    for (const s of [-1, 1]) {
      const lay = (mat: string, pts: readonly P2[], by = 0.004): void => face(m, mat, pts.map(onSide(s, by)), sideN(s));
      // the gaps round the door
      const g = 0.0045;
      lay("seam", [[0.69 - g, 0.7], [0.69 + g, 0.7], [0.69 + g, 1.94], [0.69 - g, 1.94]]);
      lay("seam", [[1.44 - g, 0.7], [1.44 + g, 0.7], [1.44 + g, 1.4], [1.44 - g, 1.4]]);
      lay("seam", [[1.44 - g, 1.4], [1.44 + g, 1.4], [1.352 + g, 1.94], [1.352 - g, 1.94]]);
      lay("seam", [[0.69 + g, 0.7], [1.44 - g, 0.7], [1.44 - g, 0.709], [0.69 + g, 0.709]]);
      // the moulding under the window, the handle at its rear end, three hinges ahead
      m.slab("paint", ([[0.7, 1.325], [1.43, 1.325], [1.43, 1.39], [0.7, 1.39]] as P2[]).map(onSide(s, 0.016)), [0, 0, -s * 0.03]);
      block(m, "trim", 0.72, 0.83, 1.35, 1.368, ...side(s, 0.915, 0.958));
      for (const y of [0.8, 1.14, 1.42]) block(m, "paint", 1.43, 1.47, y, y + 0.06, ...side(s, 0.815, 0.852));
      // the brackets that hold the rolled-up tilt behind the cab
      for (const y of [1.2, 1.66]) block(m, "paint", 0.47, 0.6, y, y + 0.035, ...side(s, 0.9, 0.955));
      // the raised bead round the window
      const ring = doorPane(0.715, 1.415, 1.462, 1.922, 0.055);
      const bead = doorPane(0.735, 1.4, 1.48, 1.905, 0.047);
      around8(m, "paint", ring, bead, onSide(s, 0.01), sideN(s));
      reveal(m, "paint", bead, onSide(s, 0.01), [0, 0, -s * 0.012]);
      reveal8(m, "paint", ring, onSide(s, 0.01), [0, 0, -s * 0.015]);
    }
  });
  m.scope("cab fittings", () => {
    // the search lamp on the driver's post, the red ball on the other, the horn on the cowl
    m.rod("trim", [1.44, 1.56, 0.83], [1.53, 1.6, 0.93], 0.011, 5);
    turnedX(m, "can", [[1.5745, 0.053], [1.57, 0.062], [1.53, 0.055], [1.49, 0]], 1.63, 0.936, 8);
    turnedX(m, "letter", [[1.58, 0], [1.574, 0.055]], 1.63, 0.936, 8);
    m.rod("trim", [1.49, 1.4, -0.8], [1.49, 1.4, -0.87], 0.01, 5);
    turnedX(m, "ball", [[1.52, 0], [1.505, 0.022], [1.475, 0.022], [1.46, 0]], 1.42, -0.875, 6);
    m.rod("trim", [1.49, 1.4, 0.8], [1.49, 1.4, 0.87], 0.01, 5);
    turnedX(m, "trim", [[1.52, 0], [1.505, 0.022], [1.475, 0.022], [1.46, 0]], 1.42, 0.875, 6);
    turnedX(m, "trim", [[1.735, 0], [1.74, 0.036], [1.69, 0.018], [1.53, 0.01]], 1.466, 0.06, 8);
    block(m, "trim", 1.63, 1.66, 1.38, 1.46, 0.05, 0.07);
    for (const s of [-1, 1]) {
      // the folding step under the door
      block(m, "trim", 1.0, 1.52, 0.415, 0.435, ...side(s, 0.66, 0.88));
      for (const x of [1.0, 1.495]) block(m, "trim", x, x + 0.025, 0.433, 0.57, ...side(s, 0.66, 0.69));
      block(m, "trim", 1.0, 1.52, 0.433, 0.455, ...side(s, 0.865, 0.88));
    }
  });
  m.scope("cab floor and seats", () => {
    const ring = cabPlan(0.56, 0);
    const loop = [...ring, ...ring.slice(1, -1).reverse().map((p): Vec3 => [p[0], p[1], -p[2]])];
    face(m, "trim", loop, [0, -1, 0]);
    face(m, "cabin", [[0.55, 0.6, -0.88], [1.52, 0.6, -0.78], [1.52, 0.6, 0.78], [0.55, 0.6, 0.88]], [0, 1, 0]);
    face(m, "cabin", [[0.555, 0.6, -0.885], [0.555, 0.6, 0.885], [0.555, 1.94, 0.885], [0.555, 1.94, -0.885]], [1, 0, 0]);
    face(m, "cabin", [[0.555, 1.94, -0.885], [1.41, 1.94, -0.78], [1.41, 1.94, 0.78], [0.555, 1.94, 0.885]], [0, -1, 0]);
    // the dashboard and the firewall under it
    block(m, "cabin", 1.34, 1.5, 1.2, 1.42, -0.76, 0.76);
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.06, 0.8);
      block(m, "seat", 0.62, 1.1, 0.9, 1.06, z0, z1);
      m.slab("seat", [[0.57, 1.06, z0], [0.72, 1.06, z0], [0.66, 1.62, z0], [0.57, 1.62, z0]], [0, 0, z1 - z0]);
    }
    block(m, "cabin", 0.6, 1.04, 0.6, 0.9, -0.76, 0.76);
    // the steering wheel, on the right, on its raked column
    const c: Vec3 = [1.155, 1.545, 0.42];
    const [ca, sa] = [Math.cos(0.64), Math.sin(0.64)];
    const n = 10;
    const P = (r: number, f: number, h: number): Vec3 => [c[0] - r * Math.cos(f) * ca + h * sa * -1, c[1] + r * Math.cos(f) * sa * 1 + h * -ca, c[2] + r * Math.sin(f)];
    const rim: P2[] = [[0.207, 0], [0.195, 0.012], [0.183, 0], [0.195, -0.012]];
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
      const [f, g] = [(i * 2 * Math.PI) / n, ((i + 1) * 2 * Math.PI) / n];
      const [p, q] = [rim[k]!, rim[(k + 1) % 4]!];
      const mid = P((p[0] + q[0]) / 2, (f + g) / 2, (p[1] + q[1]) / 2);
      const core = P(0.195, (f + g) / 2, 0);
      face(m, "trim", [P(p[0], f, p[1]), P(p[0], g, p[1]), P(q[0], g, q[1]), P(q[0], f, q[1])], [mid[0] - core[0], mid[1] - core[1], mid[2] - core[2]]);
    }
    for (let i = 0; i < 3; i++) m.rod("trim", P(0, 0, 0.01), P(0.19, (i * 2 * Math.PI) / 3, 0), 0.008, 4, false);
    m.rod("trim", P(0, 0, -0.01), [1.42, 1.18, 0.42], 0.022, 6);
  });
}

/** The roof's crown across: what it stands higher in the middle than over the sides. */
const crown = (z: number, t: number): number => Math.min(1, t / 0.2) * 0.03 * (1 - (z / 0.9) * (z / 0.9));

/** A flat ring between two panes' outlines. */
function around8(m: MeshBuilder, mat: string, out: readonly P2[], hole: readonly P2[], at: (p: P2) => Vec3, n: Vec3): void {
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    face(m, mat, [at(out[i]!), at(out[j]!), at(hole[j]!), at(hole[i]!)], n);
  }
}

/** The walls round a raised outline, facing out of it. */
function reveal8(m: MeshBuilder, mat: string, ring: readonly P2[], at: (p: P2) => Vec3, by: Vec3): void {
  const c = at([1.06, 1.69]);
  for (let i = 0; i < 8; i++) {
    const [a, b] = [at(ring[i]!), at(ring[(i + 1) % 8]!)];
    face(m, mat, [a, b, [b[0] + by[0], b[1] + by[1], b[2] + by[2]], [a[0] + by[0], a[1] + by[1], a[2] + by[2]]], [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1], 0]);
  }
}

// --- the bed ---------------------------------------------------------------------------------

const BED_FRONT = 0.453;
const BED_REAR = -2.588;
const BED_HALF = 0.965;
const FLOOR = 1.06;
const SIDE_TOP = 1.63;
/** The rear mudguard's line: [x, y]. */
const REAR_GUARD: readonly P2[] = [[-0.505, 0.62], [-0.535, 0.755], [-0.61, 0.875], [-0.72, 0.955], [-0.87, 0.992], [-1.93, 0.992], [-2.08, 0.965], [-2.21, 0.885], [-2.31, 0.76], [-2.375, 0.57]];

function bed(m: MeshBuilder): void {
  m.scope("bed boards", () => {
    block(m, "bed", BED_REAR, BED_FRONT, 1.012, FLOOR, -BED_HALF, BED_HALF);
    face(m, "wood", [[BED_REAR + 0.03, FLOOR + 0.004, -0.93], [BED_FRONT - 0.03, FLOOR + 0.004, -0.93], [BED_FRONT - 0.03, FLOOR + 0.004, 0.93], [BED_REAR + 0.03, FLOOR + 0.004, 0.93]], [0, 1, 0]);
    for (const x of [0.1, -0.45, -1.4, -2.45]) block(m, "trim", x - 0.035, x + 0.035, 0.7, 1.015, -0.42, 0.42);
    for (const s of [-1, 1]) {
      block(m, "bed", BED_REAR, BED_FRONT, FLOOR - 0.002, SIDE_TOP, ...side(s, BED_HALF - 0.032, BED_HALF));
      for (const y of [1.06, 1.2, 1.345]) block(m, "seam", BED_REAR + 0.01, BED_FRONT - 0.01, y - 0.005, y + 0.005, ...side(s, BED_HALF - 0.015, BED_HALF + 0.003));
      // the straps and bolts that divide the side into its four boards
      for (const x of [0.12, -1.03, -2.2]) {
        block(m, "bed", x - 0.016, x + 0.016, 1.03, 1.6, ...side(s, BED_HALF - 0.01, BED_HALF + 0.013));
        block(m, "trim", x - 0.022, x + 0.022, 1.0, 1.035, ...side(s, BED_HALF - 0.01, BED_HALF + 0.024));
      }
      // the dark number board, and the two foot holes with their ledges
      block(m, "trim", -0.28, 0.02, 1.13, 1.37, ...side(s, BED_HALF - 0.01, BED_HALF + 0.01));
      m.facets("letter", strokeText("4171", -0.13 - s * 0.1, 1.2, 0.1, 0.042, 0.02, s < 0, 0.015).map(([x, y]): Vec3 => [x, y, s * (BED_HALF + 0.014)]), [0, 0, s]);
      for (const x of [-0.56, -1.5]) {
        const hole = Array.from({ length: 6 }, (_, i): Vec3 => [x + 0.062 * Math.cos((i * Math.PI) / 5), 1.215 + 0.075 * Math.sin((i * Math.PI) / 5), s * (BED_HALF + 0.005)]);
        face(m, "tread", hole, [0, 0, s]);
        block(m, "bed", x - 0.085, x + 0.085, 1.185, 1.208, ...side(s, BED_HALF - 0.01, BED_HALF + 0.022));
      }
    }
    block(m, "bed", BED_FRONT - 0.034, BED_FRONT - 0.002, FLOOR - 0.002, 1.95, -BED_HALF + 0.032, BED_HALF - 0.032);
  });
  m.scope("tailboard", () => {
    const [x0, x1] = [BED_REAR + 0.002, BED_REAR + 0.034];
    block(m, "bed", x0, x1, FLOOR - 0.002, SIDE_TOP, -BED_HALF + 0.032, BED_HALF - 0.032);
    for (const y of [1.06, 1.2, 1.345, 1.49]) block(m, "seam", BED_REAR - 0.003, BED_REAR + 0.01, y - 0.005, y + 0.005, -0.955, 0.955);
    for (const s of [-1, 1]) {
      // strap hinges, the corner bolts, the chains' eyes
      block(m, "bed", BED_REAR - 0.013, BED_REAR + 0.01, 1.03, 1.58, s * 0.5 - 0.02, s * 0.5 + 0.02);
      block(m, "trim", BED_REAR - 0.028, BED_REAR + 0.01, 1.0, 1.04, s * 0.5 - 0.032, s * 0.5 + 0.032);
      block(m, "trim", BED_REAR - 0.026, BED_REAR + 0.01, 1.52, 1.56, ...side(s, 0.86, 0.95));
      // the tail lamps in their boxes on the mudguards' rear
      block(m, "trim", -2.49, -2.38, 0.7, 0.84, ...side(s, 0.63, 0.84));
      m.sweep("red", "x", octagon(s * 0.735, 0.77, 0.05), -2.505, octagon(s * 0.735, 0.77, 0.05), -2.47);
    }
    // the number plate on the left lamp's side
    block(m, "tread", -2.575, -2.56, 0.86, 0.99, -0.86, -0.46);
    m.facets("letter", strokeText("4.171", -0.81, 0.887, 0.076, 0.048, 0.02, false, 0.013).map(([z, y]): Vec3 => [-2.579, y, z]), [-1, 0, 0]);
  });
  m.scope("lockers and cans", () => {
    for (const s of [-1, 1]) {
      const z1 = 0.95;
      const lay = (x0: number, x1: number, y0: number, y1: number, z = z1): void => face(m, "seam", [[x0, y0, s * (z + 0.003)], [x1, y0, s * (z + 0.003)], [x1, y1, s * (z + 0.003)], [x0, y1, s * (z + 0.003)]], [0, 0, s]);
      const latch = (x: number, y: number, z = z1): void => {
        block(m, "trim", x - 0.011, x + 0.011, y - 0.075, y, ...side(s, z - 0.01, z + 0.02));
      };
      block(m, "bed", -0.475, 0.412, 0.735, 1.013, ...side(s, 0.42, z1));
      lay(0.208, 0.218, 0.735, 1.01);
      lay(-0.33, -0.32, 0.735, 1.01);
      latch(0.11, 0.99);
      latch(-0.06, 0.96);
      latch(-0.22, 0.99);
      if (s < 0) {
        // the left side's second tier
        block(m, "bed", -0.43, 0.39, 0.56, 0.737, ...side(s, 0.46, 0.925));
        lay(0.195, 0.205, 0.56, 0.735, 0.925);
        latch(-0.06, 0.73, 0.925);
        latch(-0.3, 0.63, 0.925);
      } else {
        // the right side's fuel cans in their straps
        for (const z of [0.56, 0.77]) m.sweep("can", "x", octagon(z, 0.6, 0.118), -0.28, octagon(z, 0.6, 0.118), 0.3);
        for (const x of [-0.14, 0.14]) for (const [a, b] of [[0.44, 0.9]] as P2[]) block(m, "trim", x - 0.02, x + 0.02, 0.475, 0.736, a, b);
        block(m, "trim", -0.3, 0.32, 0.455, 0.478, 0.42, 0.9);
      }
    }
  });
  m.scope("rear mudguards", () => {
    for (const s of [-1, 1]) {
      mudguard(m, s, REAR_GUARD, () => 0.56, 1, -1.4, 0.3, 0.06);
      block(m, "trim", -2.392, -2.372, 0.25, 0.585, ...side(s, 0.57, 0.985));
      for (const x of [-0.94, -1.86]) m.rod("trim", [x, 0.69, s * 0.36], [x, 0.955, s * 0.6], 0.016, 4);
    }
  });
}

// --- the tilt --------------------------------------------------------------------------------

const BOWS = [0.223, -0.62, -1.515, -2.358] as const;
/** Stations along the tilt: x, how far the canvas sags between bows (0..1), its top there. */
interface Station { x: number; sag: number; top: number; fold: number }
function stations(): Station[] {
  const out: Station[] = [{ x: 0.455, sag: 0, top: 2.2, fold: 0 }, { x: 0.33, sag: 0.12, top: 2.395, fold: 0 }];
  BOWS.forEach((x, i) => {
    out.push({ x, sag: 0, top: 2.5 - i * 0.012, fold: 0 });
    const next = BOWS[i + 1];
    if (next === undefined) return;
    for (let k = 1; k < 4; k++) {
      const f = k / 4;
      const sag = Math.pow(4 * f * (1 - f), 0.8);
      out.push({ x: x + (next - x) * f, sag, top: 2.494 - i * 0.012, fold: (k % 2 ? 1 : -1) * (i % 2 ? 1 : -1) });
    }
  });
  out.push({ x: -2.48, sag: 0.1, top: 2.27, fold: 0 }, { x: -2.593, sag: 0, top: 1.95, fold: 0 });
  return out;
}

/** How far inside the sagging cloth its lining is drawn. */
const LINING = 0.075;
/** The canvas at a station, from the left hem over the top: [z, y] in 3D, `by` inside the cloth. */
function canvasAt(st: Station, by: number): Vec3[] {
  const t = st.top - 0.055 * st.sag - by;
  const h = 0.992 - by;
  const low = by ? 1.47 : 1.47 - 0.03 * st.sag;
  const shoulder = Math.max(1.72, t - 0.3);
  const right: P2[] = [
    [0, t], [0.5, t - 0.012], [0.83 - by * 0.5, t - 0.05], [0.945 - by * 0.9 - 0.02 * st.sag, t - 0.125],
    [h - 0.008 - 0.024 * st.sag, shoulder], [h - 0.014 * st.sag + 0.007 * st.fold, (shoulder + low) / 2], [h - 0.004, low],
  ];
  const half = right.map(([z, y]): Vec3 => [st.x, y, z]);
  return [...half.slice(1).reverse().map((p): Vec3 => [p[0], p[1], -p[2]]), ...half];
}

function tilt(m: MeshBuilder): void {
  const all = stations();
  m.scope("canvas tilt", () => {
    for (let k = 0; k + 1 < all.length; k++) {
      const [a, b] = [canvasAt(all[k]!, 0), canvasAt(all[k + 1]!, 0)];
      cloth(m, "canvas", a, b, true);
    }
    // the front closes behind the cab
    const f = canvasAt(all[0]!, 0);
    face(m, "canvas", f, [1, 0, 0]);
    face(m, "lining", canvasAt(all[0]!, LINING).map((p): Vec3 => [p[0] - 0.02, p[1], p[2]]), [-1, 0, 0]);
    // the lining, bow to bow
    const inside = all.filter((s) => s.sag < 0.05 && s !== all[1]);
    for (let k = 0; k + 1 < inside.length; k++) {
      const [a, b] = [canvasAt(inside[k]!, LINING), canvasAt(inside[k + 1]!, LINING)];
      cloth(m, "lining", a, b, false);
    }
  });
  m.scope("rear opening", () => {
    const last = canvasAt(all[all.length - 1]!, 0);
    const lined = canvasAt(all[all.length - 1]!, LINING);
    strip(m, "canvas", last, lined, () => [-1, 0, 0]);
    // the curtains tied back either side, the flap rolled up under the edge
    for (const s of [-1, 1]) {
      const x = BED_REAR - 0.006;
      m.slab("canvas", [[x, 1.5, s * 0.975], [x, 1.5, s * 0.85], [x, 1.68, s * 0.74], [x, 1.9, s * 0.52], [x, 1.925, s * 0.5], [x, 1.88, s * 0.84], [x, 1.82, s * 0.93]], [0.018, 0, 0]);
      block(m, "trim", BED_REAR - 0.018, BED_REAR + 0.01, 1.67, 1.69, ...side(s, 0.72, 0.985));
    }
    const roll = octagon(0, 0, 0.045).map(([a, b]): P2 => [-2.575 + a, 1.89 + b]);
    const ring = roll.map(([a, b]): [number, number] => [a, b]);
    m.sweep("canvas", "z", ring, -0.72, ring, 0.72);
    for (const z of [-0.4, 0.4]) m.sweep("trim", "z", octagon(-2.575, 1.89, 0.05), z - 0.012, octagon(-2.575, 1.89, 0.05), z + 0.012);
  });
  m.scope("hem hooks", () => {
    for (const s of [-1, 1]) for (const x of [0.38, ...BOWS]) {
      block(m, "trim", x - 0.02, x + 0.02, 1.42, 1.5, ...side(s, 0.955, 1.0));
    }
  });
  m.scope("benches", () => {
    for (const s of [-1, 1]) {
      block(m, "wood", -2.5, 0.38, 1.44, 1.47, ...side(s, 0.56, 0.87));
      for (const x of [-2.4, 0.25]) block(m, "wood", x - 0.02, x + 0.02, 1.07, 1.442, ...side(s, 0.62, 0.66));
      // the slats over the sides, which the men lean on, seen from inside
      for (const y of [1.68, 1.8]) block(m, "bed", -2.55, 0.4, y, y + 0.06, ...side(s, 0.875, 0.895));
    }
  });
}

export function pragaRv(): MeshBuilder {
  const m = new MeshBuilder({ ...PALETTE });
  m.part("body", [0, 0, 0], () => {
    chassis(m);
    bonnet(m);
    radiator(m);
    front(m);
    cab(m);
    bed(m);
    tilt(m);
  });
  // a steered wheel steers its node and rolls a child of it, so the two turns never meet
  const nodes = steeredWheels(m, "body", FRONT, AXLE_Y, (s) => m.scope("front wheel", () => {
    tyre(m, FRONT, FRONT_TYRE[0], FRONT_TYRE[1], s, true);
    disc(m, FRONT, FRONT_TYRE[0], FRONT_TYRE[1], s, frontSpin(s), false);
  }), FRONT_TYRE);
  m.rig = { steer: { axles: [{ nodes, wheelbase: FRONT - (REAR[0] + REAR[1]) / 2 }], track: FRONT_TYRE[0] + FRONT_TYRE[1], maxAngleDeg: 40 } };
  rollWheels(m, [frontSpin(-1), frontSpin(1), ...REAR.flatMap((_, i) => [rearSpin(i, -1), rearSpin(i, 1)])], 2 * WHEEL_R);
  return m;
}

// --- from afar (lodRoad.ts truckLod) ---------------------------------------------------------

export function pragaRvLod(): MeshBuilder {
  const cabSide: Ring = [[CAB_BACK, 0.56], [CAB_X, 0.56], [CAB_X, 1.4], [1.43, 2.0], [1.22, 2.1], [CAB_BACK, 2.06]];
  const hood: Ring = [[-0.5, 0.5], [0.5, 0.5], [0.5, 1.37], [-0.5, 1.37]];
  const load: Ring = [[-0.98, 0.99], [0.98, 0.99], [0.98, 2.3], [0.8, 2.46], [-0.8, 2.46], [-0.98, 2.3]];
  return truckLod({
    palette: { ...PALETTE },
    cab: {
      body: profileBody(cabSide, 0.88, { side: [[0.56, 2.1, "paint"]], roof: "paint" }),
      windscreen: { half: 0.72, y: [1.46, 1.9] },
      sideWindows: [{ x: [0.74, 1.39], y: [1.48, 1.9] }],
    },
    masses: [
      { name: "bonnet", body: sectionBody(hood, CAB_X, RAD_X, { side: [[0.5, 1.37, "paint"]], roof: "paint", ends: [1] }), rects: [{ end: 1, u: [-0.305, 0.305], y: [0.66, 1.28], mat: "tread" }] },
      { name: "bed and tilt", body: sectionBody(load, BED_REAR, 0.45, { side: [[0.99, 1.47, "bed"], [1.47, 2.46, "canvas"]], roof: "canvas" }) },
    ],
    parts: [
      blockPart("mudguards and bumper", "paint", [1.58, 2.82], [0.62, 0.97], [-0.84, 0.84], { optional: 17 }),
      blockPart("chassis", "trim", [-2.585, 1.55], [0.45, 0.99], [-0.56, 0.56], { top: false }),
    ],
    wheels: { mat: "trim", r: WHEEL_R, axles: [FRONT, ...REAR].map((x) => ({ x, z: x === FRONT ? 0.86 : 0.99 })) },
  }, 100);
}
