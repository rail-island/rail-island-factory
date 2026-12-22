// The Concord stagecoach's body and running gear (animalBuses.ts, docs/models/recognisable-buses.md),
// after the preserved coach No. 251 (assets/animal-bus-stagecoach): an egg-shaped red body, bellied
// along and up its sides, swung on leather thoroughbraces over a yellow undercarriage; a leather front
// boot under the driver's box behind a red toe board, a strapped leather boot at the rear.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type MaterialSpec, type Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import {
  BASE, archedRoof, axleY, bent, brush, ccw, coachLamp, hull, laid, letters, lodHull, opening, pane, panel, rearWheels, ringPlate, rods,
  type Pt, type Skin, type Wheel,
} from "./coachKit.ts";

export const SC_REAR: Wheel = { r: 0.775, sides: 20, z: 0.8, w: 0.065, spokes: 14, hub: 0.12 };
export const SC_FORE: Wheel = { r: 0.62, sides: 16, z: 0.8, w: 0.06, spokes: 12, hub: 0.1 };
export const SC_XR = -1.05;
export const SC_XF = 1.45;

export const SC_PALETTE: Record<string, MaterialSpec> = {
  ...BASE,
  body: { color: "#b3221b", roughness: 0.35 },
  panel: { color: "#c8281f", roughness: 0.4 },
  carriage: { color: "#e0b53a", roughness: 0.55 },
  roof: { color: "#2b2826", roughness: 0.8 },
  strap: { color: "#54382a", roughness: 0.7 },
  trunk: { color: "#7a4a2a", roughness: 0.8 },
  canvas: { color: "#cfc3a4", roughness: 0.95 },
};

const mirror = (p: readonly Pt[]): Pt[] => [...p.map(([x, y]): Pt => [-x, y]).reverse()];

/** The body's side: widest at the belt, tucked in below it and toward both ends. */
const EGG: Skin = {
  xs: [[-1.22, -0.08], [-1.05, -0.03], [-0.36, 0], [0.36, 0], [1.05, -0.03], [1.22, -0.08]],
  ys: [[0.98, 0.52], [1.1, 0.6], [1.28, 0.655], [1.55, 0.685], [2.05, 0.675], [2.33, 0.65]],
};
/** The front half of its outline, from the bottom's middle round to the roof's: the deep curve up to a nearly upright end. */
const FRONT: Pt[] = [[0.42, 0.98], [0.66, 1.015], [0.87, 1.1], [1.03, 1.235], [1.14, 1.42], [1.2, 1.64], [1.215, 1.9], [1.18, 2.27], [0.6, 2.315]];
const OUTLINE: Pt[] = [...FRONT, ...mirror(FRONT)];

/** The belt's line: level at the door, sweeping up to both ends. */
const belt = (x: number): number => 1.56 + 0.2 * Math.pow(Math.max(0, Math.abs(x) - 0.36) / 0.84, 1.5);
const QUARTER: Pt[] = [[0.68, 1.665], [0.85, 1.695], [0.98, 1.745], [1.035, 1.82], [1.03, 2.09], [0.66, 2.11], [0.655, 1.7]];
const DOOR: Pt[] = [[-0.35, 1.0], [0.35, 1.0], [0.35, 2.13], [-0.35, 2.13]];
const DOOR_WINDOW = pane(-0.265, 0.265, 1.64, 2.09, [0.05, 0.05, 0.02, 0.02], 1);

function spiral(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, n: number): Pt[] {
  return Array.from({ length: n + 1 }, (_, i): Pt => { const [r, a] = [r0 + ((r1 - r0) * i) / n, ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180]; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
}

/** A curve from `a` to `c` drawn toward `b`. */
const sway = (a: Pt, b: Pt, c: Pt, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const t = i / n; return [0, 1].map((k) => (1 - t) ** 2 * a[k]! + 2 * t * (1 - t) * b[k]! + t * t * c[k]!) as Pt; });

/** The gold acanthus scroll of a lower quarter: a stem up along the curve of the body, curling both ways. */
const SCROLL: Pt[][] = [
  ...brush(sway([0.44, 1.1], [0.86, 1.08], [1.02, 1.54], 9), (t) => 0.012 + 0.04 * Math.sin(Math.PI * t)),
  ...brush(spiral(0.64, 1.31, 0.13, 0.03, -70, 330, 13), (t) => 0.036 - 0.018 * t),
  ...brush(spiral(0.875, 1.485, 0.095, 0.025, -50, 330, 11), (t) => 0.032 - 0.016 * t),
  ...brush(spiral(0.46, 1.21, 0.065, 0.02, -90, 230, 8), (t) => 0.026 - 0.012 * t),
  ...brush(sway([0.78, 1.19], [0.9, 1.2], [0.96, 1.31], 5), (t) => 0.034 * (1 - t) + 0.006),
  ...brush(sway([0.62, 1.12], [0.72, 1.07], [0.82, 1.12], 5), (t) => 0.03 * (1 - t) + 0.006),
];

export function concordBody(m: MeshBuilder): void {
  const holes = [DOOR_WINDOW, QUARTER, mirror(QUARTER)];
  m.scope("body", () => {
    hull(m, "body", EGG, OUTLINE, holes);
    archedRoof(m, "body", [[-1.25, 0.63, 2.285, 0.03], [-0.62, 0.7, 2.335, 0.06], [0, 0.71, 2.35, 0.07], [0.62, 0.7, 2.335, 0.06], [1.25, 0.63, 2.285, 0.03]], 0.035);
    archedRoof(m, "roof", [[-1.2, 0.59, 2.297, 0.03], [-0.62, 0.66, 2.35, 0.057], [0, 0.67, 2.366, 0.066], [0.62, 0.66, 2.35, 0.057], [1.2, 0.59, 2.297, 0.03]], 0.012);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("door", () => {
        panel(m, "panel", EGG, s, DOOR, 0.012, [DOOR_WINDOW]);
        opening(m, "panel", "shade", EGG, s, DOOR_WINDOW, 0.07, 0.012);
        laid(m, "lining", EGG, s, [...brush(pane(-0.29, 0.29, 1.1, 1.5, 0), 0.012, true), ...brush(pane(-0.31, 0.31, 1.6, 2.115, 0), 0.01, true)], 0.015);
        // the fringe over the open window, the seat back seen in it
        laid(m, "lining", EGG, s, [[[-0.26, 2.03], [0.26, 2.03], [0.26, 2.1], [-0.26, 2.1]]], -0.03);
        laid(m, "leather", EGG, s, [[[-0.26, 1.64], [0.26, 1.64], [0.26, 1.74], [-0.26, 1.74]]], -0.045);
        block(m, "brass", 0.24, 0.31, 1.535, 1.56, ...side(s, 0.69, 0.725));
        m.rod("iron", [-0.355, 1.12, s * 0.625], [-0.355, 1.2, s * 0.65], 0.012, 4);
      });
      for (const e of [-1, 1]) m.scope(e > 0 ? "front quarter" : "rear quarter", () => {
        const f = (p: readonly Pt[]): Pt[] => (e > 0 ? [...p] : mirror(p));
        opening(m, "body", "shade", EGG, s, f(QUARTER), 0.07);
        laid(m, "strap", EGG, s, [f([[0.69, 1.64], [1.02, 1.76], [1.02, 1.86], [0.67, 1.82]])], -0.04);
        // the raised belt sweeping up to the end, lined in gold above and below
        const run = [0.36, 0.55, 0.75, 0.95, 1.1, 1.19].map((x): Pt => [x, belt(x)]);
        for (const q of brush(run, 0.05)) laid(m, "panel", EGG, s, [f(q)], 0.008);
        laid(m, "lining", EGG, s, [...brush(run.map(([x, y]): Pt => [x, y + 0.03]), 0.01), ...brush(run.map(([x, y]): Pt => [x, y - 0.03]), 0.01)].map(f), 0.011);
        laid(m, "lining", EGG, s, SCROLL.map(f), 0.006);
        // the standing pillar: two gold panels and the small wood-framed pane between them; the end post's tall panel
        const boxes = [pane(0.43, 0.59, 2.0, 2.13, 0.02, 1), pane(0.43, 0.59, 1.62, 1.72, 0.02, 1), pane(1.085, 1.165, 1.78, 2.2, 0.02, 1)];
        laid(m, "lining", EGG, s, boxes.flatMap((b) => brush(b, 0.01, true)).map(f), 0.006);
        panel(m, "seatWood", EGG, s, f(pane(0.43, 0.59, 1.75, 1.97, 0)), 0.01);
        laid(m, "glass", EGG, s, [f(pane(0.455, 0.565, 1.78, 1.945, 0))], 0.014);
        // the leather curtain rolled up over the window on its two straps
        rods(m, "leather", [[e * 0.65, 2.125, s * 0.705], [e * 1.05, 2.105, s * 0.675]], 0.034, 6);
        for (const x of [0.74, 0.96]) laid(m, "strap", EGG, s, [f([[x, 2.05], [x + 0.03, 2.05], [x + 0.03, 2.19], [x, 2.19]])], 0.062);
      });
      letters(m, "lining", EGG, s, "STAGE LINE", 0, 2.185, 0.085, 1.55, 0.005, 0.2);
      laid(m, "lining", EGG, s, [-0.95, 0.95].flatMap((x) => brush([[x - 0.09, 2.215], [x, 2.235], [x + 0.09, 2.215]], (t) => 0.004 + 0.02 * Math.sin(Math.PI * t))), 0.005);
    });
  });
}

/** The roof's iron railing round the front roof seat and the luggage: a trunk, a carpet bag, the mail sack. */
export function concordRoof(m: MeshBuilder): void {
  m.scope("roof railing", () => {
    const [x0, x1, z] = [-1.08, 1.08, 0.58];
    const foot = 2.3;
    const top = (x: number): number => 2.52 + 0.05 * (1 - (x / 1.08) ** 2);
    const xs = [x0, -0.42, 0.42, x1];
    for (const s of [-1, 1]) {
      for (const x of xs) m.rod("iron", [x, foot, s * z], [x, top(x), s * z], 0.013, 5);
      for (const dy of [0, -0.09]) rods(m, "iron", xs.map((x): Vec3 => [x, top(x) + dy, s * z]), 0.012, 5);
    }
    for (const x of [x0, x1]) for (const y of [2.52, 2.43]) m.rod("iron", [x, y, -z], [x, y, z], 0.012, 5);
  });
  m.scope("luggage", () => {
    block(m, "leather", 0.5, 1.0, 2.33, 2.49, -0.53, 0.53);
    block(m, "trunk", -0.95, -0.42, 2.33, 2.66, -0.5, 0.08);
    for (const x of [-0.84, -0.53]) block(m, "strap", x - 0.02, x + 0.02, 2.335, 2.665, -0.505, 0.085);
    // the mail sack leaning on the trunk's end, tied at its neck; the carpet bag before it
    m.loft("canvas", ccw(ngon(8, 0.21, 0, -0.62, 0.33)), 2.35, ccw(ngon(8, 0.22, 0, -0.66, 0.32)), 2.55, false);
    m.loft("canvas", ccw(ngon(8, 0.22, 0, -0.66, 0.32)), 2.55, ccw(ngon(8, 0.09, 0, -0.74, 0.3)), 2.74, false);
    m.loft("canvas", ccw(ngon(8, 0.09, 0, -0.74, 0.3)), 2.74, ccw(ngon(8, 0.13, 0, -0.78, 0.29)), 2.78);
    m.loft("cushion", ccw([[-0.2, 0.12], [0.22, 0.12], [0.22, 0.42], [-0.2, 0.42]]), 2.38, ccw([[-0.17, 0.23], [0.19, 0.23], [0.19, 0.31], [-0.17, 0.31]]), 2.6);
    rods(m, "leather", [[-0.07, 2.59, 0.27], [-0.03, 2.67, 0.27], [0.06, 2.67, 0.27], [0.1, 2.59, 0.27]], 0.012, 4);
  });
}

/** The front boot's leather sides and the rear boot's bulging cover. */
const BOOT: Skin = { xs: [[1.1, 0], [1.5, 0.01], [1.95, -0.07]], ys: [[1.34, 0.6], [1.55, 0.645], [1.85, 0.65], [2.08, 0.63]] };
const TRUNK: Skin = { xs: [[-1.97, -0.08], [-1.6, 0], [-1.12, 0]], ys: [[1.2, 0.56], [1.45, 0.62], [1.8, 0.6], [2.26, 0.5]] };
const TRUNK_LINE: Pt[] = [[-1.955, 1.2], [-1.98, 1.3], [-1.83, 1.55], [-1.64, 1.82], [-1.42, 2.07], [-1.19, 2.24]];

export function concordBoots(m: MeshBuilder): void {
  m.scope("front boot", () => {
    hull(m, "leather", BOOT, [[1.1, 1.34], [1.73, 1.34], [1.965, 1.735], [1.66, 2.08], [1.1, 2.08]]);
    for (const s of [-1, 1]) {
      // the nailed hem and the two buckled straps
      laid(m, "strap", BOOT, s, [...brush([[1.12, 1.365], [1.72, 1.365]], 0.022), ...brush([[1.36, 2.06], [1.36, 1.88]], 0.045), ...brush([[1.6, 2.04], [1.57, 1.86]], 0.045)], 0.005);
      laid(m, "brass", BOOT, s, [pane(1.345, 1.375, 1.93, 1.96, 0), pane(1.57, 1.6, 1.91, 1.94, 0)], 0.009);
    }
    // the red seat box lined in gold, the cushion in its iron rail
    block(m, "panel", 1.16, 1.72, 2.055, 2.19, -0.66, 0.66);
    for (const s of [-1, 1]) laid(m, "lining", { xs: [[0, 0]], ys: [[0, 0.66]] }, s, brush(pane(1.19, 1.69, 2.08, 2.165, 0.015, 1), 0.01, true), 0.003);
    block(m, "leather", 1.2, 1.66, 2.185, 2.31, -0.62, 0.62);
    for (const s of [-1, 1]) {
      rods(m, "iron", [[1.68, 2.19, s * 0.64], [1.68, 2.37, s * 0.64], [1.22, 2.45, s * 0.64], [1.22, 2.19, s * 0.64]], 0.013, 5);
      m.rod("iron", [1.45, 2.19, s * 0.64], [1.45, 2.41, s * 0.64], 0.012, 5);
    }
    m.rod("iron", [1.22, 2.45, -0.64], [1.22, 2.45, 0.64], 0.013, 5);
    // the red toe board: up the boot's front and out, its tip turned up
    bent(m, "panel", [[1.71, 1.33, -0.63, 0.63], [1.965, 1.75, -0.62, 0.62], [2.08, 1.875, -0.6, 0.6], [2.2, 1.945, -0.57, 0.57]], 0.03);
    // the brake pedal's iron on the right
    rods(m, "iron", [[2.02, 1.82, 0.42], [2.03, 2.0, 0.42], [2.1, 2.08, 0.42]], 0.016, 5);
    block(m, "iron", 2.06, 2.14, 2.07, 2.095, 0.36, 0.48);
    for (const s of [-1, 1]) coachLamp(m, 1.26, 1.92, s * 0.78, s, 1.15);
  });
  m.scope("rear boot", () => {
    block(m, "carriage", -1.95, -1.05, 1.145, 1.205, -0.55, 0.55);
    hull(m, "leather", TRUNK, [[-1.12, 1.2], [-1.12, 2.26], ...[...TRUNK_LINE].reverse()]);
    // three straps down over it, each with its buckle, and the side stays
    for (const z of [-0.33, 0, 0.33]) {
      bent(m, "strap", TRUNK_LINE.map(([x, y], i) => [x - 0.014 + i * 0.001, y + 0.004 + i * 0.002, z - 0.03, z + 0.03] as const), 0.02);
      block(m, "brass", -1.955, -1.9, 1.47, 1.53, z - 0.04, z + 0.04);
    }
    for (const s of [-1, 1]) {
      laid(m, "strap", TRUNK, s, [...brush(sway([-1.27, 2.12], [-1.5, 1.66], [-1.6, 1.25], 5), 0.04), ...brush(sway([-1.24, 1.8], [-1.4, 1.5], [-1.78, 1.36], 5), 0.035)], 0.006);
      rods(m, "iron", [[-1.18, 2.24, s * 0.5], [-1.34, 2.16, s * 0.53]], 0.012, 4);
    }
  });
}

/** The undercarriage: the axle beds, three reaches, the iron jacks and the leather thoroughbraces the body hangs on. */
export function concordGear(m: MeshBuilder): void {
  m.scope("running gear", () => {
    const ayR = axleY(SC_REAR);
    rearWheels(m, SC_XR, SC_REAR);
    block(m, "carriage", SC_XR - 0.07, SC_XR + 0.07, ayR + 0.02, ayR + 0.15, -0.68, 0.68);
    block(m, "carriage", SC_XF - 0.1, SC_XF + 0.1, 0.835, 0.95, -0.5, 0.5);
    ringPlate(m, ngon(12, 0.34, Math.PI / 12, SC_XF, 0), 0.82, 0.835);
    for (const z of [-0.26, 0, 0.26]) block(m, "carriage", SC_XR, SC_XF - 0.09 - Math.abs(z), 0.802, 0.86, z - 0.035, z + 0.035);
    for (const s of [-1, 1]) m.rod("carriage", [SC_XR, ayR + 0.08, s * 0.62], [0.1, 0.83, s * 0.24], 0.03, 5);
    block(m, "carriage", 0.98, 1.06, 0.79, 0.87, -0.32, 0.32);
    m.scope("thoroughbraces", () => {
      for (const s of [-1, 1]) {
        const z = s * 0.45;
        // the jacks: curved standards and their stays, the braces' shackles across their heads
        for (const [x, x0, y0] of [[SC_XF + 0.12, SC_XF + 0.06, 0.94], [SC_XR - 0.4, SC_XR - 0.04, ayR + 0.14]] as const) {
          const e = x > 0 ? 1 : -1;
          rods(m, x > 0 ? "carriage" : "iron", [[x0, y0, z], [x + e * 0.05, (y0 + 1.2) / 2, z], [x, 1.2, z]], 0.03, 6);
          m.rod("iron", [x0 - e * 0.18, y0 - 0.02, z], [x, 1.18, z], 0.02, 5);
          m.rod("iron", [x, 1.2, z - 0.07], [x, 1.2, z + 0.07], 0.04, 6);
        }
        // the braces: layers of leather sagging under the body, gathered by iron loops
        const line = [[-1.45, 1.2], [-1.08, 1.06], [-0.76, 0.985], [-0.45, 0.955], [0.45, 0.955], [0.76, 0.985], [1.08, 1.06], [1.57, 1.2]] as const;
        [0.052, 0.045, 0.052].forEach((w, i) => bent(m, i === 1 ? "strap" : "leather", line.map(([x, y]) => [x, y - 0.026 * i, z - w, z + w] as const), 0.025));
        for (const x of [-0.42, 0.42]) block(m, "iron", x - 0.02, x + 0.02, 0.87, 0.985, z - 0.06, z + 0.06);
      }
    });
    // the step under each door on its irons
    for (const s of [-1, 1]) {
      block(m, "iron", -0.13, 0.13, 0.6, 0.62, ...side(s, 0.6, 0.76));
      for (const x of [-0.09, 0.09]) rods(m, "iron", [[x, 0.61, s * 0.66], [x, 0.8, s * 0.62], [x, 1.0, s * 0.5]], 0.013, 4);
    }
  });
}

export function concordLod(m: MeshBuilder): void {
  const low = (p: readonly Pt[]): Pt[] => [p[0]!, p[2]!, p[4]!, p[6]!, p[7]!];
  lodHull(m, "body", [...low(FRONT), ...mirror(low(FRONT))], 0.67);
  for (const s of [-1, 1]) {
    const k: Skin = { xs: [[0, 0]], ys: [[0, 0.67]] };
    laid(m, "shade", k, s, [[[-0.27, 1.64], [0.27, 1.64], [0.27, 2.09], [-0.27, 2.09]], [[0.66, 1.67], [1.03, 1.78], [1.03, 2.09], [0.66, 2.1]], [[-1.03, 1.78], [-0.66, 1.67], [-0.66, 2.1], [-1.03, 2.09]]], 0.012);
    laid(m, "lining", k, s, [[[-0.78, 2.17], [0.78, 2.17], [0.78, 2.25], [-0.78, 2.25]]], 0.012);
  }
  lodHull(m, "leather", [[1.18, 1.34], [1.73, 1.34], [1.96, 1.74], [1.66, 2.3], [1.18, 2.3]], 0.63);
  lodHull(m, "leather", [[-1.2, 1.18], [-1.2, 2.22], [-1.69, 1.84], [-1.96, 1.18]], 0.58);
  lodHull(m, "trunk", [[-0.95, 2.28], [1.0, 2.28], [1.0, 2.49], [-0.42, 2.49], [-0.95, 2.49]], 0.5);
  lodHull(m, "carriage", [[SC_XR, 0.8], [SC_XF, 0.8], [SC_XF, 0.95], [SC_XR, 0.95]], 0.45);
}
