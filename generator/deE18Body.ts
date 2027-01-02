// The DRG E 18's body (deE18.ts): its profile and plan, the cab ends with everything on them, the
// sides and the roof. Lengths along the side come from the dimensioned DR drawing (64.07 px/m);
// the rest from five cameras solved together (118 047, 218 019, E 18 08, E 18 26 and E 18 31, two
// of them from nearly straight ahead; 1 - 3 px, assets/drg-e18/SOURCES.md), W 1.47 m:
//
// - the cab end is one round of about 1.9 m radius in plan: the corners 0.75 m out stand
//   0.16 m behind the middle, at 1.2 m 0.53 m, and it meets the side 1.5 m back, at the cab door;
// - sill 1.54 - 1.60, belt 2.60, glass 2.66 - 3.35, black rim 3.44 - 3.50; from the belt up the
//   face leans back 0.21 m; the roof rounds over from 3.50 to 3.91 m and is set in all round;
// - side panes 0.30 - 0.95 m from the middle at the sill, 0.285 - 0.86 at the head, the
//   middle one +-0.20 and +-0.17; the black ledge 0.08 m out under them, to +-1.06 m;
// - lamps 0.85 m out at 1.85 m, lens 0.29 m, ring 0.38 m; number plate +0.35 to -0.25 m, 1.63 -
//   1.82; the top lamp 0.28 m wide at 3.64 m, its front at 7.62 m;
// - the raised roof: side sheets from 1.21 m out at 3.79 m to 1.0 m at 4.03 m, full height for
//   +-1.64 m, sloping down to +-2.68 m; vents and boards over it to 4.33 m; the line at 4.57 m.
//
// Every builder here draws the +x half; the -x half is the same turned about the middle
// (MeshCore.turned), as the locomotive is.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, surfacePanel, type Place } from "./czElectricKit.ts";
import { pipe, plug } from "./es269Body.ts";
import { letters, wordWidth } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Span = readonly [number, number];

/** Half the length over the buffers (16.92 m) and the body's end face, |x|. */
export const HALF = 8.46;
export const N = 7.805;
/** The body's half width. */
export const W = 1.47;
/** The side sill's foot, the lip over the black lower part, the light line on it, the belt, the glass, the rim under the roof. */
export const Y0 = 1.42;
export const LIP: Span = [1.53, 1.585];
export const LINE: Span = [1.585, 1.61];
export const BELT: Span = [2.565, 2.6];
export const SCREEN: Span = [2.66, 3.35];
export const RIM: Span = [3.44, 3.5];
export const CROWN = 3.91;

/** The end's centre line [y, |x|]: upright, the windows leaning back, the roof rounding over. */
export const TIP: Table = [
  [Y0, N], [2.6, N], [RIM[1], N - 0.21], [3.6, N - 0.27], [3.7, N - 0.37], [3.79, N - 0.52], [3.85, N - 0.69], [3.89, N - 1.05], [CROWN, N - 1.5],
];
/** The half width [y, hw]: upright to the rim, then the roof's arch. */
export const HW: Table = [[Y0, W], [RIM[1], W], [3.6, 1.42], [3.7, 1.32], [3.79, 1.21], [3.85, 1.08], [3.89, 0.8], [CROWN, 0.4]];

/** The end's plan at full width: [z, setback]. */
const PLAN: Table = [
  [0, 0], [0.25, 0.017], [0.5, 0.068], [0.72, 0.147], [0.92, 0.257], [1.1, 0.408], [1.26, 0.627], [1.38, 0.939], [1.44, 1.296], [W, 1.5],
];
/** The plan at half width w: the whole round scaled. */
export function endPlan(_y: number, w: number): ReadonlyArray<readonly [number, number]> {
  return PLAN.map(([z, b]) => [(z * w) / W, (b * w) / W] as const);
}

/** The plan's outward normal at each of its nodes (from the middle out): [nx, nz]. */
const NORMALS: ReadonlyArray<readonly [number, number]> = PLAN.map((_, i) => {
  if (i === 0) return [1, 0] as const;
  if (i === PLAN.length - 1) return [0, 1] as const;
  const a = PLAN[i - 1]!, b = PLAN[i + 1]!;
  const dz = b[0] - a[0], dx = b[1] - a[1], l = Math.hypot(dz, dx);
  return [dz / l, dx / l] as const;
});
/** The setback and the outward normal at z on the full-width plan. */
function planAt(z: number): { back: number; nx: number; nz: number } {
  const a = Math.min(Math.abs(z), W);
  let i = 1;
  while (i < PLAN.length - 1 && a > PLAN[i]![0]) i++;
  const [z0, b0] = PLAN[i - 1]!, [z1, b1] = PLAN[i]!;
  const t = (a - z0) / (z1 - z0), p = NORMALS[i - 1]!, q = NORMALS[i]!;
  return { back: b0 + (b1 - b0) * t, nx: p[0] + (q[0] - p[0]) * t, nz: (z < 0 ? -1 : 1) * (p[1] + (q[1] - p[1]) * t) };
}

/** The point d off the +x face at z, height y, below the roof: lifted along a normal shared at every node, so layers never cross. */
export const onFace: Place = (z, y, d) => {
  const p = planAt(z);
  return [lerpTable(TIP, y) - p.back + p.nx * d, y, z + p.nz * d];
};
/** Where a panel on the face is split: the plan's nodes. */
const NODES: readonly number[] = PLAN.flatMap(([z]) => (z === 0 ? [0] : [-z, z])).sort((a, b) => a - b);
const LEAN: readonly number[] = [2.6];
const AHEAD: Vec3 = [1, 0, 0];

const panel = (m: MeshBuilder, mat: string, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, onFace, AHEAD, q, d0, d1, NODES, LEAN);
/** A point d off side s's wall. */
const onWall = (s: number): Place => (x, y, d) => [x, y, s * (W + d)];
const wall = (m: MeshBuilder, mat: string, s: number, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, onWall(s), [0, 0, s], q, d0, d1);

/** A flat strip d off side s's wall: a seam or a joint. */
function strip(m: MeshBuilder, mat: string, s: number, [x0, y0]: Span, [x1, y1]: Span, d: number): void {
  const at = onWall(s), q = [at(x0, y0, d), at(x1, y0, d), at(x1, y1, d), at(x0, y1, d)] as const;
  m.facets(mat, [q[0], q[1], q[2], q[0], q[2], q[3]], [0, 0, s]);
}

/**
 * A moulding round the +x half, from side to side over the face (or only to +-zEnd on the face): `d` proud
 * of the skin between two heights, its underside in `under`.
 */
function moulding(m: MeshBuilder, mat: string, under: string, [y0, y1]: Span, d: number, zEnd = 0, inner = -0.01): void {
  const zs = zEnd > 0 ? [-zEnd, ...NODES.filter((z) => Math.abs(z) < zEnd - 0.02), zEnd] : [...NODES];
  const at = (y: number, off: number): Vec3[] => {
    const pts = zs.map((z) => onFace(z, y, off));
    return zEnd > 0 ? pts : [[0, y, -W - off], ...pts, [0, y, W + off]];
  };
  const lo = at(y0, d), hi = at(y1, d), loIn = at(y0, inner), hiIn = at(y1, inner);
  // from -z to +z over the front: outward is to the right of the way
  for (let i = 0; i + 1 < lo.length; i++) {
    m.quad(mat, lo[i + 1]!, lo[i]!, hi[i]!, hi[i + 1]!);
    m.quad(mat, hi[i + 1]!, hi[i]!, hiIn[i]!, hiIn[i + 1]!);
    m.quad(under, loIn[i + 1]!, loIn[i]!, lo[i]!, lo[i + 1]!);
  }
  if (zEnd > 0) {
    const k = lo.length - 1;
    m.quad(mat, lo[0]!, loIn[0]!, hiIn[0]!, hi[0]!);
    m.quad(mat, loIn[k]!, lo[k]!, hi[k]!, hiIn[k]!);
  }
}

/** A round on the face, its axis along the skin's normal at (z, y). */
function disc(m: MeshBuilder, mat: string, z: number, y: number, r0: number, d0: number, r1: number, d1: number, cap = true, n = 16, dv = 0): void {
  const c = onFace(z, y, 0), p = planAt(z), l = Math.hypot(p.nx, p.nz), nx = p.nx / l, nz = p.nz / l;
  const ring = (r: number, d: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => {
    const a = ((i + 0.5) / n) * Math.PI * 2, u = r * Math.cos(a), v = dv + r * Math.sin(a);
    return [c[0] + nx * d - nz * u, c[1] + v, c[2] + nz * d + nx * u];
  });
  const a = ring(r0, d0), b = ring(r1, d1);
  if (cap) return plug(m, mat, a, b, [nx, 0, nz]);
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; m.facets(mat, [a[i]!, a[k]!, b[k]!, a[i]!, b[k]!, b[i]!], [nx, 0, nz]); }
}

/** Words on a surface seen from outside; `flip` where the reader's right is -u. */
function words(m: MeshBuilder, mat: string, at: Place, n: Vec3, text: string, u: number, v: number, h: number, d: number, flip: boolean, weight = 0.15): void {
  const w = wordWidth(text, h, { weight });
  m.facets(mat, letters(text, flip ? u + w / 2 : u - w / 2, v, h, flip, { weight }).map(([a, b]) => at(a, b, d)), n);
}

// --- the cab end ---------------------------------------------------------------------

/** A trapezoid pane [z at the sill, z at the head]. */
const pane = (a: Span, b: Span, g: number): Ring => [[a[0] - g, SCREEN[0] - g], [a[1] + g, SCREEN[0] - g], [b[1] + g, SCREEN[1] + g], [b[0] - g, SCREEN[1] + g]];

/** The +x cab end: windows, ledge, mouldings, lamps and the number plate. */
export function face(m: MeshBuilder, number: string): void {
  m.scope("front windows", () => {
    const panes: ReadonlyArray<readonly [string, Span, Span]> = [
      ["left", [0.292, 0.945], [0.292, 0.86]], ["middle", [-0.2, 0.2], [-0.168, 0.168]], ["right", [-0.945, -0.292], [-0.86, -0.292]],
    ];
    for (const [name, a, b] of panes)
      m.scope(name, () => {
        panel(m, "gasket", pane(a, b, 0.018), -0.03, 0.006);
        panel(m, "glass", pane(a, b, 0), -0.01, 0.011);
      });
    // the joints of the window frames, on the pillars and outside the outer panes
    for (const s of [-1, 1]) for (const [lo, hi] of [[0.25, 0.227], [1.0, 0.91]] as const) {
      const at = (z: number, y: number): Vec3 => onFace(s * z, y, 0.004);
      const q = [at(lo - 0.005, 2.64), at(lo + 0.005, 2.64), at(hi + 0.005, 3.44), at(hi - 0.005, 3.44)] as const;
      m.facets("seam", [q[0], q[1], q[2], q[0], q[2], q[3]], AHEAD);
    }
    // the wipers: a motor at the sill, an arm up toward the middle and its blade
    for (const s of [-1, 1]) {
      const a = onFace(s * 0.62, 2.73, 0.04), b = onFace(s * 0.38, 3.03, 0.035);
      m.rod("gasket", a, b, 0.009, 4);
      m.rod("gasket", onFace(s * 0.5, 2.79, 0.022), onFace(s * 0.31, 3.11, 0.022), 0.012, 4);
      m.rod("gasket", onFace(s * 0.62, 2.73, -0.01), onFace(s * 0.62, 2.73, 0.055), 0.032, 6);
    }
  });
  m.scope("window ledge", () => moulding(m, "black", "shade", [2.598, 2.64], 0.085, 1.06));
  m.scope("mouldings", () => {
    moulding(m, "black", "shade", RIM, 0.035);
    moulding(m, "black", "shade", LIP, 0.03);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      disc(m, "black", s * 0.85, 1.845, 0.205, 0.002, 0.18, 0.016, false);
      disc(m, "rim", s * 0.85, 1.845, 0.18, 0.016, 0.147, 0.045, false);
      disc(m, "lampHead", s * 0.85, 1.845, 0.147, 0.045, 0.1, 0.056);
      // the red tail lamp set in the lens's upper half (E 18 31)
      disc(m, "lampTail", s * 0.85, 1.845, 0.046, 0.045, 0.043, 0.062, true, 8, 0.068);
    }
  });
  m.scope("number plate", () => {
    panel(m, "plate", rect(-0.25, 1.63, 0.35, 1.82), -0.004, 0.014);
    words(m, "letter", onFace, AHEAD, number, 0.05, 1.662, 0.128, 0.018, true, 0.16);
  });
  m.scope("fittings", () => {
    // the lamp socket under the ledge, the bracket over the plate, the handle under the sill
    panel(m, "black", rect(0.36, 2.37, 0.48, 2.46), 0.0, 0.05);
    panel(m, "black", rect(0.1, 1.95, 0.16, 2.05), 0.0, 0.04);
    panel(m, "black", rect(-0.1, 1.9, 0.14, 1.925), 0.0, 0.035);
    pipe(m, "black", [onFace(0.42, 1.52, 0.0), onFace(0.42, 1.47, 0.05), onFace(0.08, 1.47, 0.05), onFace(0.08, 1.52, 0.0)], 0.011, 5);
  });
  m.scope("top lamp", () => {
    const y = 3.645;
    const ring = (r: number): Ring => ngon(12, r, Math.PI / 12, 0, y);
    m.sweep("roof", "x", ring(0.13), N - 1.0, ring(0.13), N - 0.2, false);
    m.sweep("rim", "x", ring(0.14), N - 0.21, ring(0.14), N - 0.17);
    m.sweep("lampHead", "x", ring(0.108), N - 0.18, ring(0.098), N - 0.155);
  });
}

/** The black lower face behind the lip, set in a little, down to the buffer beam. */
export function apron(m: MeshBuilder): void {
  const y0 = 1.15, d = -0.045, z1 = 1.27;
  const zs = NODES.filter((z) => Math.abs(z) <= z1 + 1e-6);
  m.scope("apron", () => {
    const lo = zs.map((z) => onFace(z, y0, d)), hi = zs.map((z) => onFace(z, Y0, d));
    for (let i = 0; i + 1 < zs.length; i++) m.quad("lower", lo[i + 1]!, lo[i]!, hi[i]!, hi[i + 1]!);
    const back = (p: Vec3): Vec3 => [6.95, p[1], p[2]];
    const k = zs.length - 1;
    m.quad("lower", lo[0]!, back(lo[0]!), back(hi[0]!), hi[0]!);
    m.quad("lower", back(lo[k]!), lo[k]!, hi[k]!, back(hi[k]!));
    m.quad("lower", back(lo[0]!), back(lo[k]!), back(hi[k]!), back(hi[0]!));
    // the floor of it, seen from the track
    for (let i = 0; i + 1 < zs.length; i++) m.quad("lower", lo[i]!, lo[i + 1]!, back(lo[i + 1]!), back(lo[i]!));
  });
}

// --- the sides -----------------------------------------------------------------------

/** The machine room's row on the +x half, [x0, x1], from the drawing. */
export const LOUVRES: readonly Span[] = [[4.68, 5.58], [2.82, 3.7], [1.83, 2.71]];
export const WINDOWS: readonly Span[] = [[3.82, 4.57], [0.86, 1.61]];
const ROW: Span = [2.67, 3.38];
export const LOWER_LOUVRE: readonly [Span, Span] = [[2.82, 3.7], [1.77, 2.5]];
export const DOOR: Span = [5.72, 6.29];

/** A louvred opening: the riveted frame, the dark behind, and slats leaning out at their foot. */
function louvre(m: MeshBuilder, s: number, x: Span, y: Span): void {
  wall(m, "panel", s, rect(x[0], y[0], x[1], y[1]), -0.004, 0.008);
  wall(m, "louvre", s, rect(x[0] + 0.05, y[0] + 0.04, x[1] - 0.05, y[1] - 0.04), 0.0, 0.0115);
  const a = x[0] + 0.055, b = x[1] - 0.055, y0 = y[0] + 0.045, n = Math.round((y[1] - y[0] - 0.08) / 0.062), p = (y[1] - y[0] - 0.09) / n;
  const at = onWall(s);
  for (let i = 0; i < n; i++) {
    const v = y0 + i * p;
    const q: [Vec3, Vec3, Vec3, Vec3] = [at(a, v, 0.03), at(b, v, 0.03), at(b, v + p * 0.56, 0.014), at(a, v + p * 0.56, 0.014)];
    m.facets("slat", [q[0], q[1], q[2], q[0], q[2], q[3]], [0, 0.3, s]);
  }
}

function machineWindow(m: MeshBuilder, s: number, x: Span): void {
  wall(m, "panel", s, rect(x[0], ROW[0], x[1], ROW[1]), -0.004, 0.008);
  wall(m, "gasket", s, rect(x[0] + 0.05, ROW[0] + 0.04, x[1] - 0.05, ROW[1] - 0.04), 0.0, 0.012);
  wall(m, "glass", s, rect(x[0] + 0.07, ROW[0] + 0.06, x[1] - 0.07, ROW[1] - 0.06), 0.0, 0.017);
}

/** Both sides of the +x half; `letter` is the cab's. */
export function sides(m: MeshBuilder, letter: string): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("machine room", () => {
        for (const x of LOUVRES) louvre(m, s, x, ROW);
        louvre(m, s, LOWER_LOUVRE[0], LOWER_LOUVRE[1]);
        for (const x of WINDOWS) machineWindow(m, s, x);
        // the riveted joints between the panels
        for (const x of [0.68, 1.72, 4.62]) strip(m, "seam", s, [x - 0.006, LINE[1]], [x + 0.006, BELT[0]], 0.003);
      });
      m.scope("cab door", () => {
        const [a, b] = DOOR;
        // the dark joint round the leaf, its window in a frame, the sill plate and the handle
        for (const [p, q] of [[[a, 1.62], [a + 0.022, 3.43]], [[b - 0.022, 1.62], [b, 3.43]], [[a + 0.022, 1.62], [b - 0.022, 1.65]]] as const) strip(m, "gasket", s, p, q, 0.005);
        wall(m, "panel", s, rect(a + 0.05, 2.5, b - 0.05, 3.42), -0.004, 0.01);
        wall(m, "gasket", s, rect(a + 0.085, 2.545, b - 0.085, 3.39), 0.0, 0.014);
        wall(m, "glass", s, rect(a + 0.105, 2.565, b - 0.105, 3.37), 0.0, 0.019);
        wall(m, "seam", s, rect(a + 0.04, 1.68, b - 0.04, 1.74), 0.0, 0.012);
        const at = onWall(s);
        m.rod("rim", at(5.84, 2.28, 0.045), at(5.99, 2.33, 0.045), 0.012, 5);
        m.rod("rim", at(5.84, 2.28, 0.0), at(5.84, 2.28, 0.05), 0.02, 6);
        // the two tall handrails from the steps past the belt
        for (const x of [5.65, 6.38]) {
          m.rod("black", [x, 1.2, s * (W + 0.055)], [x, 2.97, s * (W + 0.055)], 0.02, 4);
          for (const y of [1.47, 2.95]) m.rod("black", [x, y, s * (W - 0.005)], [x, y, s * (W + 0.06)], 0.022, 4, false);
        }
      });
      words(m, "letter", onWall(s), [0, 0, s], letter, 6.72, 2.99, 0.21, 0.004, s < 0, 0.19);
      m.scope("plates", () => {
        wall(m, "plate", s, rect(5.3, 1.68, 5.54, 1.85), 0.0, 0.01);
        words(m, "letter", onWall(s), [0, 0, s], "AEG", 5.42, 1.735, 0.07, 0.013, s < 0, 0.16);
      });
      // the rain strip on the roof over the cab door
      m.scope("rain strip", () => block(m, "black", 5.18, 6.55, 3.5, 3.545, ...side(s, 1.4, 1.49)));
    });
}

/** What stands in the middle of a side: the middle louvre, the plates, the hatch (the right side; turned, the left). */
export function sideMiddle(m: MeshBuilder, number: string): void {
  m.scope("middle", () => {
    louvre(m, 1, [-0.45, 0.45], ROW);
    wall(m, "plate", 1, rect(-0.28, 2.47, 0.28, 2.53), 0.0, 0.008);
    wall(m, "plate", 1, rect(-0.42, 2.16, 0.42, 2.36), -0.002, 0.014);
    words(m, "letter", onWall(1), [0, 0, 1], number, 0, 2.195, 0.13, 0.018, false, 0.15);
    // the two-leaf hatch over the sill
    wall(m, "panel", 1, rect(-0.68, 1.625, 0.68, 2.08), -0.002, 0.008);
    for (const [p, q] of [[[-0.66, 2.05], [0.66, 2.062]], [[-0.006, 1.64], [0.006, 2.05]], [[-0.66, 1.64], [-0.648, 2.05]], [[0.648, 1.64], [0.66, 2.05]]] as const) strip(m, "gasket", 1, p, q, 0.0115);
    for (const x of [-0.34, 0.34]) wall(m, "seam", 1, rect(x - 0.2, 1.96, x + 0.2, 1.985), 0.002, 0.02);
  });
}

// --- the roof ------------------------------------------------------------------------

/** The raised roof's side sheets, [half length, y, half width]: its foot and its edge. */
const FOOT: readonly [number, number, number] = [2.68, 3.77, 1.225];
export const EDGE: readonly [number, number, number] = [1.64, 4.03, 1.0];

/** The roof on the +x half: seams, the raised middle's half, its vents and boards, the low vents, the hood over the cab. */
export function roofHalf(m: MeshBuilder): void {
  m.scope("roof seams", () => {
    // the cross seams, a hair proud of the arch, and the line along the edge of the walkway
    const ys = [3.5, 3.6, 3.7, 3.79];
    for (const s of [-1, 1]) {
      for (const x of [3.2, 4.5, 5.75])
        for (let i = 0; i + 1 < ys.length; i++) {
          const [a, b] = [ys[i]!, ys[i + 1]!], [wa, wb] = [lerpTable(HW, a) + 0.004, lerpTable(HW, b) + 0.004];
          const q: [Vec3, Vec3, Vec3, Vec3] = [[x - 0.008, a + 0.003, s * wa], [x + 0.008, a + 0.003, s * wa], [x + 0.008, b + 0.003, s * wb], [x - 0.008, b + 0.003, s * wb]];
          m.facets("roofSeam", [q[0], q[1], q[2], q[0], q[2], q[3]], [0, 1, s]);
        }
      block(m, "roofSeam", FOOT[0], 6.0, 3.775, 3.805, ...side(s, 1.16, 1.215));
    }
  });
  m.scope("raised roof", () => {
    const [xf, yf, wf] = FOOT, [xe, ye, we] = EDGE;
    for (const s of [-1, 1]) {
      const A: Vec3 = [0, yf, s * wf], B: Vec3 = [xf, yf, s * wf], C: Vec3 = [xe, ye, s * we], D: Vec3 = [0, ye, s * we];
      m.facets("roof", [A, B, C, A, C, D], [0, 1, s]);
      // its dark edge and the seams across it
      m.rod("roofSeam", [0, ye, s * we], [xe, ye, s * we], 0.014, 4);
      m.rod("roofSeam", C, B, 0.014, 4);
      for (const x of [0.4, 1.2]) {
        const q: [Vec3, Vec3, Vec3, Vec3] = [[x - 0.008, yf + 0.004, s * (wf + 0.004)], [x + 0.008, yf + 0.004, s * (wf + 0.004)], [x + 0.008, ye + 0.004, s * (we + 0.004)], [x - 0.008, ye + 0.004, s * (we + 0.004)]];
        m.facets("roofSeam", [q[0], q[1], q[2], q[0], q[2], q[3]], [0, 1, s]);
      }
    }
    m.facets("roof", [[0, ye, -we], [0, ye, we], [xe, ye, we], [0, ye, -we], [xe, ye, we], [xe, ye, -we]], [0, 1, 0]);
    m.facets("roof", [[xe, ye, -we], [xe, ye, we], [xf, yf, wf], [xe, ye, -we], [xf, yf, wf], [xf, yf, -wf]], [0.3, 1, 0]);
  });
  m.scope("roof vents", () => {
    // the dark openings along the top, the light brackets between them, the boards over them
    block(m, "vent", 0, 1.56, 4.02, 4.25, -0.78, 0.78);
    for (const s of [-1, 1]) {
      block(m, "board", 0, 1.68, 4.25, 4.325, ...side(s, 0.5, 0.9));
      m.rod("board", [0, 4.13, s * 0.9], [1.66, 4.13, s * 0.9], 0.018, 5);
      for (const x of [0.27, 0.82, 1.37]) block(m, "board", x - 0.03, x + 0.03, 4.03, 4.26, ...side(s, 0.77, 0.87));
      // the boards' rails running down the slope
      m.rod("board", [1.66, 4.28, s * 0.84], [2.72, 3.95, s * 0.84], 0.022, 5);
      m.rod("board", [1.66, 4.13, s * 0.9], [2.55, 3.87, s * 0.9], 0.016, 5);
      for (const x of [2.0, 2.4]) { const y = 4.28 - ((x - 1.66) * 0.33) / 1.06; m.rod("board", [x, y - 0.25, s * 0.84], [x, y, s * 0.84], 0.016, 5); }
    }
    block(m, "board", 1.56, 1.66, 4.02, 4.28, -0.8, 0.8);
    // the low vents before the pantograph
    block(m, "board", 2.84, 4.12, 3.84, 3.965, -0.92, 0.92);
    for (const s of [-1, 1]) for (const [a, b] of [[2.92, 3.44], [3.52, 4.04]] as const) block(m, "vent", a, b, 3.875, 3.945, ...side(s, 0.9, 0.926));
  });
  m.scope("hood", () => {
    // the narrow housing behind the top lamp: a rounded top, its front edge the highest light in the face
    const sec = (w: number, top: number): Ring => [[-w, 3.7], [w, 3.7], [w, top - 0.1], [w * 0.8, top - 0.03], [w * 0.4, top], [-w * 0.4, top], [-w * 0.8, top - 0.03], [-w, top - 0.1]];
    m.sweep("roof", "x", sec(0.15, 4.33), 6.42, sec(0.15, 4.2), 7.2, false);
    m.sweep("roof", "x", sec(0.15, 4.2), 7.2, sec(0.125, 4.13), 7.3);
    const r = sec(0.15, 4.33);
    m.facets("roof", r.slice(1, -1).flatMap((_, i): Vec3[] => [[6.42, r[0]![1], r[0]![0]], [6.42, r[i + 1]![1], r[i + 1]![0]], [6.42, r[i + 2]![1], r[i + 2]![0]]]), [-1, 0, 0]);
  });
}

/** A bell insulator with its sheds, dark. */
function bell(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r = 0.085): void {
  const h = y1 - y0, n = 3;
  for (let i = 0; i < n; i++) {
    const a = y0 + (h * i) / n, b = a + h / n, ring = (k: number): Ring => ngon(6, k, 0, x, z);
    m.loft("insulator", ring(r), a + 0.005, ring(r * 0.55), b, i === n - 1);
    m.cap("insulator", ring(r), a + 0.005, false);
  }
}

/** The pantographs' mounts: four bells each and the long spring drums of the red base frame. */
export function pantographMount(m: MeshBuilder, xc: number, baseY: number): void {
  m.scope("insulators", () => {
    for (const d of [-0.68, 0.68]) for (const z of [-0.5, 0.5]) bell(m, xc + d, z, 3.85, baseY - 0.05);
  });
  m.scope("spring drums", () => {
    for (const d of [-0.68, 0.68]) block(m, "pantograph", xc + d - 0.035, xc + d + 0.035, baseY - 0.055, baseY - 0.005, -0.55, 0.55);
    for (const z of [-0.2, 0.2]) {
      const drum = (r: number): Ring => ngon(6, r, 0, z, baseY + 0.055);
      m.sweep("pantograph", "x", drum(0.045), xc - 0.68, drum(0.045), xc + 0.68);
      for (const x of [-0.5, 0.18]) m.sweep("insulator", "x", drum(0.07), xc + x, drum(0.07), xc + x + 0.32);
    }
  });
}

/** What the roof carries once: the red line on its bells and the main switch at the V end. */
export function roofLine(m: MeshBuilder): void {
  const z = 0.6;
  m.scope("roof line", () => {
    for (const x of [1.12, -0.97]) bell(m, x, z, 4.31, 4.56);
    for (const [x, y0] of [[3.0, 3.96], [-3.0, 3.96], [-3.85, 3.96]] as const) bell(m, x, z, y0, 4.2);
    pipe(m, "pantograph", [[4.5, 4.28, 0.5], [4.1, 4.28, z], [3.0, 4.22, z], [2.65, 4.22, z], [1.95, 4.575, z], [-1.82, 4.575, z], [-2.55, 4.22, z], [-3.85, 4.22, z], [-4.5, 4.28, 0.5]], 0.02, 4);
  });
  m.scope("main switch", () => {
    for (const x of [2.95, 3.3]) bell(m, x, 0, 3.96, 4.32, 0.1);
    m.sweep("roofSeam", "x", ngon(10, 0.075, 0, 0, 4.39), 2.85, ngon(10, 0.075, 0, 0, 4.39), 3.42);
    m.sweep("roofSeam", "x", ngon(10, 0.075, 0, 0, 4.39), 3.42, ngon(10, 0.02, 0, 0, 4.4), 3.56);
    m.rod("pantograph", [2.9, 4.38, 0], [2.9, 4.24, z], 0.016, 5);
  });
}
