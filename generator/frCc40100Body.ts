// The SNCF CC 40100 between its noses (frCc40100.ts, frCc40100Front.ts): walls, roof shell and roof equipment,
// measured through the same cameras (assets/sncf-cc40100/SOURCES.md). The two ends are alike and so are the
// sides, but for the roof's hood and the small fittings:
//
// - the wall from its foot at 1.09 m to the eave at 3.4 m; the belt's moulding at 2.75 m;
// - the fluted stainless panel (to 1.95 m, eleven ribs) and the red band over it (to 2.2 m); at both ends
//   the band turns down round the panel in a "D" (corners at 9.64 and 9.74 m, its foot at 9.19 m) in bright strips;
// - the long grille, 15.26 m by 0.59 m, in fourteen panels: twelve of 1.18 m and a half one at each end;
// - the cab door 8.47 - 9.06 m, its narrow window the cab's only side window, the long rails either side;
// - the roof rolling over from a deep visor at each cab to 3.88 m; a row of skylights along its shoulder
//   (-1.1 to 4.4 m), the rheostat's mesh hood over them;
// - four single-arm pantographs, back to back in two pairs: the outer ones hinged at 8.1 m, their knees over the
//   cabs' lamps, the inner ones hinged at 6.5 m, their knees toward the middle. Raised: the outer one at
//   the rear (40109 and the Etoile du Nord in service under 25 kV).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect, singleArm, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { nezCasseSkin } from "./frNezCasse.ts";
import { FOOT, HEAD_Y, NEZ, W } from "./frCc40100Front.ts";

/** The wall's foot, and where it drops under the cab to the headstock, [x, y]. */
export const SILL = 1.09;
const SLOPE: ReadonlyArray<readonly [number, number]> = [[9.1, SILL], [9.19, 1.06], [9.6, 0.94], [9.91, 0.905]];
/** The stainless panel's top and the red band's, with the bright strip over it. */
export const INOX_TOP = 1.95, RED_TOP = 2.2;
export const GRILLE = { x: 7.63, y: [2.81, 3.395], pitch: 1.184 } as const;
export const DOOR = { x: [8.47, 9.06], y: [1.35, 3.4], window: [8.575, 8.99, 2.855, 3.375] } as const;
/** The inner end of the strip under the door, where the panel runs down to the wall's foot. */
const STRIP = 8.35;
/** The roof: its crown, and the hood over the rheostat. */
export const CROWN = 3.88;
export const HOOD = { x: [-0.3, 3.97], z: 1.0, top: [-0.13, 3.55], zTop: 0.72, y: [4.06, 4.43] } as const;
/** The pantographs: the hinges of each end's outer and inner one. */
export const PANTO = { outer: 8.1, inner: 6.5 } as const;

/** Convex outlines closed across the middle from their +x half, bottom first. */
const across = (q: Ring): Ring => [...q, ...q.map(([x, y]): [number, number] => [-x, y]).reverse()];

function shell(m: MeshBuilder): void {
  const all = [[FOOT, HEAD_Y, "body"]] as const;
  nezCasseSkin(m, NEZ, { nose: all, cab: all, wall: all });
  m.scope("wall foot", () => {
    const line = [...SLOPE.map(([x, y]): [number, number] => [-x, y]).reverse(), ...SLOPE.map(([x, y]): [number, number] => [x, y])];
    for (const s of [-1, 1]) {
      const z = s * W, zi = s * (W - 0.05), out: Vec3[] = [], back: Vec3[] = [], under: Vec3[] = [];
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1]!, line[i]!];
        const q = (w: number): Vec3[] => [[a[0], a[1], w], [b[0], b[1], w], [b[0], FOOT, w], [a[0], a[1], w], [b[0], FOOT, w], [a[0], FOOT, w]];
        out.push(...q(z));
        back.push(...q(zi));
        under.push([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], zi], [a[0], a[1], z], [b[0], b[1], zi], [a[0], a[1], zi]);
      }
      m.facets("body", out, [0, 0, s]);
      m.facets("underframe", back, [0, 0, -s]);
      m.facets("underframe", under, [0, -1, 0]);
    }
    block(m, "underframe", -9.8, 9.8, 1.12, 1.4, -1.43, 1.43);
  });
}

/** The roof's shell in rings: [height, the end's middle, the corner's radius in plan, half width]. */
const ROOF: ReadonlyArray<readonly [number, number, number, number]> = [
  [3.395, 10.575, 0.16, 1.515], [3.5, 10.59, 0.19, 1.512], [3.6, 10.57, 0.23, 1.472], [3.7, 10.5, 0.27, 1.38], [3.8, 10.35, 0.28, 1.2], [3.858, 10.12, 0.28, 0.95], [CROWN, 9.8, 0.2, 0.6],
];

function roofShell(m: MeshBuilder): void {
  const ring = ([, xm, r, w]: readonly [number, number, number, number]): Ring => {
    const q: Array<[number, number]> = [], flat = w - r, x = xm - NEZ.cabRake * flat;
    for (const a of [90, 60, 30, 0]) q.push([x - r * (1 - Math.cos((a * Math.PI) / 180)), flat + r * Math.sin((a * Math.PI) / 180)]);
    const half = [...q, [xm, 0] as [number, number], ...q.map(([u, z]): [number, number] => [u, -z]).reverse()];
    return [...half, ...half.map(([u, z]): [number, number] => [-u, -z])];
  };
  m.cap("roof", ring(ROOF[0]!), ROOF[0]![0], false);
  for (let i = 1; i < ROOF.length; i++) m.loft("roof", ring(ROOF[i - 1]!), ROOF[i - 1]![0], ring(ROOF[i]!), ROOF[i]![0], i === ROOF.length - 1);
}

/** The height and half width of the roof's shoulder at t from 3.56 m up to 3.8 m, and the way out of it. */
const shoulder = (s: number): Place => {
  const [a, b] = [[3.6, 1.472], [3.8, 1.2]] as const, l = Math.hypot(b[0] - a[0], a[1] - b[1]);
  const [ny, nz] = [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
  // the skin bends between: the panel lies on the chord's outer side
  return (x, t, d) => [x, a[0] + (b[0] - a[0]) * t + ny * (d + 0.045), s * (a[1] + (b[1] - a[1]) * t + nz * (d + 0.045))];
};

/** The two walls' paint, strips and ribs on side s. */
function paint(m: MeshBuilder, s: number): void {
  const at = wallAt(s, W), n: Vec3 = [0, 0, s];
  const d = (mat: string, polys: readonly Ring[], k: number): void => surfaceDecal(m, mat, at, n, polys, k);
  // the "D" from outside in: its bright edge, the red, the panel's edge, the stainless steel
  m.scope("band", () => {
    d("bright", [across([[9.1, 1.08], [9.19, 1.08], [9.74, 2.055], [9.645, RED_TOP + 0.03]])], 0.004);
    d("red", [across([[9.17, 1.115], [9.7, 2.055], [9.625, RED_TOP]])], 0.008);
  });
  m.scope("stainless panel", () => {
    const edge: Ring = [[9.155, 1.185], [9.39, 1.815], [9.295, INOX_TOP + 0.03]];
    d("bright", [across(edge)], 0.012);
    d("inox", [across([[9.13, 1.215], [9.355, 1.815], [9.28, INOX_TOP]])], 0.016);
    d("inox", [rect(-STRIP, SILL + 0.002, STRIP, 1.215)], 0.016);
  });
  // eleven raised ribs, lit along their heads, a dark line between them
  m.scope("ribs", () => {
    const rib: Ring[] = [], head: Ring[] = [], end = (y: number): number => (y < 1.2 ? STRIP : y < 1.815 ? 9.13 + ((y - 1.215) * 0.225) / 0.6 : 9.355 - ((y - 1.815) * 0.075) / 0.135) - 0.03;
    for (let i = 0; i < 11; i++) {
      const y = 1.108 + i * 0.0765, a = end(y), b = end(y + 0.06);
      rib.push([[-a, y], [a, y], [b, y + 0.06], [-b, y + 0.06]]);
      const c = end(y + 0.046);
      head.push([[-c, y + 0.046], [c, y + 0.046], [b, y + 0.06], [-b, y + 0.06]]);
    }
    d("inoxRib", rib, 0.021);
    d("inoxHead", head, 0.025);
  });
}

function grille(m: MeshBuilder, s: number): void {
  const at = wallAt(s, W), n: Vec3 = [0, 0, s], { x, y: [y0, y1], pitch } = GRILLE;
  m.scope("frame", () => surfacePanel(m, "grilleRed", at, n, rect(-x, y0, x, y1), -0.004, 0.012));
  surfaceDecal(m, "louvreRed", at, n, [rect(-x + 0.06, y0 + 0.03, x - 0.06, y1 - 0.025)], 0.016);
  m.scope("slats", () => surfaceDecal(m, "slatRed", at, n, Array.from({ length: 11 }, (_, k) => rect(-x + 0.06, y0 + 0.048 + k * 0.0455, x - 0.06, y0 + 0.07 + k * 0.0455)), 0.021));
  m.scope("posts", () => surfaceDecal(m, "grilleRed", at, n, Array.from({ length: 13 }, (_, i) => rect((i - 6) * pitch - 0.03, y0 + 0.012, (i - 6) * pitch + 0.03, y1 - 0.012)), 0.027));
}

function door(m: MeshBuilder, s: number, e: number): void {
  const at = wallAt(s, W), n: Vec3 = [0, 0, s], r = (a: number, b: number, y0: number, y1: number): Ring => { const [p, q] = side(e, a, b); return rect(p, y0, q, y1); };
  const [a, b] = DOOR.x, [y0, y1] = DOOR.y, [w0, w1, v0, v1] = DOOR.window, g = 0.014;
  m.scope("seams", () => surfaceDecal(m, "groove", at, n, [r(a, a + g, y0, y1), r(b - g, b, y0, y1), r(a + g, b - g, y0, y0 + g)], 0.029));
  m.scope("window", () => {
    surfacePanel(m, "rubber", at, n, roundRect(...side(e, w0, w1), v0, v1, 0.06), 0, 0.012);
    surfaceDecal(m, "glass", at, n, [roundRect(...side(e, w0 + 0.025, w1 - 0.025), v0 + 0.025, v1 - 0.025, 0.045)], 0.018);
  });
  m.scope("step pocket", () => {
    surfacePanel(m, "bright", at, n, r(8.575, 8.925, 1.165, 1.335), 0.01, 0.034);
    surfaceDecal(m, "stepPocket", at, n, [r(8.6, 8.9, 1.19, 1.31)], 0.038);
  });
  m.scope("lock", () => {
    surfacePanel(m, "bright", at, n, ngon(10, 0.07, 0, e * 8.9, 1.76), 0.01, 0.032);
    surfaceDecal(m, "signalRed", at, n, [ngon(10, 0.05, 0, e * 8.9, 1.76)], 0.036);
    block(m, "rail", ...side(e, 8.88, 9.03), 2.4, 2.425, ...side(s, W, W + 0.045));
  });
  m.scope("rails", () => {
    for (const x of [8.4, 9.13]) bentRod(m, "rail", [[e * x, 1.16, s * (W + 0.01)], [e * x, 1.2, s * (W + 0.05)], [e * x, 2.8, s * (W + 0.05)], [e * x, 2.84, s * W]], 0.018, 4);
  });
  m.scope("cab side", () => {
    // the blank panel where a side window would be, pressed into the wall
    const q = (k: number): Ring => { const p: Ring = [[9.19 + k, 2.83 + k], [9.7 - k, 2.83 + k], [9.7 - k, 3.35 - k], [9.19 + k, 3.35 - k]]; return e > 0 ? p : p.map(([x, y]): [number, number] => [-x, y]).reverse(); };
    surfaceDecal(m, "seam", at, n, [q(0)], 0.003);
    surfaceDecal(m, "body", at, n, [q(0.012)], 0.006);
    // the short grip before the nose's corner, the step with its pocket under it
    const [g0, g1] = [[9.95, 1.87], [9.95, 2.15]] as const;
    m.rod("body", [e * g0[0], g0[1], s * (W + 0.04)], [e * g1[0], g1[1], s * (W + 0.04)], 0.028, 4);
    block(m, "body", ...side(e, 9.88, 9.95), 1.9, 2.12, ...side(s, W - 0.01, W + 0.03));
    block(m, "body", ...side(e, 9.48, 9.82), 1.425, 1.45, ...side(s, W - 0.01, W + 0.065));
    surfaceDecal(m, "hollow", at, n, [r(9.52, 9.78, 1.27, 1.41)], 0.005);
    surfacePanel(m, "body", at, n, r(9.52, 9.78, 1.24, 1.33), 0, 0.03);
    // the two flaps over the lifting points, hanging under the wall
    for (const [x0, x1, y] of [[9.58, 9.84, 0.89], [10.04, 10.28, 0.87]] as const) block(m, "body", ...side(e, x0, x1), y, y + 0.27, ...side(s, W - 0.04, W + 0.022));
    // the slotted rail on the wall's foot behind them
    surfaceDecal(m, "pocket", at, n, [r(9.16, 9.24, 1.11, 1.14)], 0.005);
  });
  m.scope("side box", () => {
    // the pale housing over the sand pipes' valves
    const prof: Ring = [[W - 0.01, 1.1], [W + 0.065, 1.1], [W + 0.065, 1.15], [W + 0.03, 1.235], [W - 0.01, 1.235]];
    const p = s > 0 ? prof : prof.map(([z, y]): [number, number] => [-z, y]).reverse(), [x0, x1] = side(e, 6.66, 7.5);
    m.sweep("body", "x", p, x0, p, x1);
  });
}

function walls(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const at = wallAt(s, W), n: Vec3 = [0, 0, s];
      paint(m, s);
      m.scope("grille", () => grille(m, s));
      for (const e of [-1, 1]) m.scope(e > 0 ? "front door" : "rear door", () => door(m, s, e));
      // the belt, carried on from the cabs (frCc40100Front.ts)
      m.scope("belt", () => {
        const X = NEZ.wallEnd, z = s * W, o = s * (W + 0.045), q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];
        m.facets("body", q([-X, 2.725, o], [X, 2.725, o], [X, 2.785, o], [-X, 2.785, o]), n);
        m.facets("body", q([-X, 2.7985, z], [X, 2.7985, z], [X, 2.785, o], [-X, 2.785, o]), [0, 1, 0]);
        m.facets("seam", q([-X, 2.725, z], [X, 2.725, z], [X, 2.725, o], [-X, 2.725, o]), [0, -1, 0]);
        surfaceDecal(m, "seam", at, n, [rect(-X, 2.712, X, 2.725)], 0.004);
      });
      surfaceDecal(m, "seam", at, n, [rect(-7.72, 3.383, -7.66, 3.395), rect(7.66, 3.383, 7.72, 3.395)], 0.004);
      // the hatch before the left side's nose corner (40110, the same at both ends)
      if (s < 0) for (const e of [-1, 1]) m.scope("hatch", () => {
        const [a, b] = side(e, 9.86, 10.06);
        surfacePanel(m, "body", at, n, rect(a, 2.25, b, 2.49), 0, 0.016);
        surfaceDecal(m, "seam", at, n, [rect(a + 0.02, 2.27, b - 0.02, 2.47)], 0.02);
        surfaceDecal(m, "body", at, n, [rect(a + 0.032, 2.282, b - 0.032, 2.458)], 0.024);
      });
    });
}

// --- the roof -----------------------------------------------------------------------------------------

/** A ribbed insulator standing on the roof. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, k: number): void {
  const h = (y1 - y0) / k, wide = ngon(5, r, 0, x, z), core = ngon(5, r * 0.6, 0, x, z);
  for (let i = 0; i < k; i++) { m.loft("insulator", core, y0 + h * i, wide, y0 + h * (i + 0.35), false); m.loft("insulator", wide, y0 + h * (i + 0.35), core, y0 + h * (i + 1), i === k - 1); }
}

function hood(m: MeshBuilder): void {
  const { x: [x0, x1], z, top: [t0, t1], zTop, y: [y0, y1] } = HOOD;
  // the dark louvred plinth, drawn in under the mesh
  const ring = (a: number, b: number, w: number): Ring => [[b, w], [b, -w], [a, -w], [a, w]];
  m.scope("plinth", () => m.loft("hoodDark", ring(x0 + 0.1, x1 - 0.12, 0.93), 3.8, ring(x0 + 0.1, x1 - 0.12, 0.93), y0 + 0.01, false));
  m.scope("mesh hood", () => {
    block(m, "hoodRim", x0 - 0.02, x1 + 0.02, y0 - 0.02, y0 + 0.025, -z - 0.02, z + 0.02);
    m.loft("hoodMesh", ring(x0, x1, z), y0 + 0.025, ring(t0, t1, zTop), y1, false);
    m.cap("hoodRim", ring(t0, t1, zTop), y1);
  });
  // the apron from the mesh down to the roof at the front
  m.scope("apron", () => m.facets("roof", [[x1, 4.04, -0.9], [x1, 4.04, 0.9], [4.84, CROWN + 0.005, 0.8], [x1, 4.04, -0.9], [4.84, CROWN + 0.005, 0.8], [4.84, CROWN + 0.005, -0.8]], [0.2, 1, 0]));
  for (const s of [-1, 1]) m.scope("apron", () => m.facets("roof", [[x1, 4.04, s * 0.9], [x1, CROWN - 0.05, s * 0.9], [4.84, CROWN + 0.005, s * 0.8]], [0, 0, s]));
  const l = Math.hypot(y1 - y0, z - zTop);
  const flank = (s: number): Place => (x, t, d) => [x, y0 + (y1 - y0) * t + ((z - zTop) / l) * d, s * (z + (zTop - z) * t + ((y1 - y0) / l) * d)];
  const lo = (t: number): number => x0 + (t0 - x0) * t, hi = (t: number): number => x1 + (t1 - x1) * t;
  /** Expanded metal: two sets of slanting bars between t = a and b, and the posts of the frame. */
  const mesh = (at: Place, n: Vec3, from: (t: number) => number, to: (t: number) => number, count: number, frames: number): void => {
    const [a, b] = [0.14, 0.9], one: Ring[] = [], two: Ring[] = [], T = 0.016, lean = 0.3;
    for (let i = 0; i < count; i++) {
      const u = (t: number): number => from(t) + 0.05 + ((to(t) - from(t) - 0.1 - lean - T) * i) / (count - 1);
      one.push([[u(a), a], [u(a) + T, a], [u(b) + lean + T, b], [u(b) + lean, b]]);
      two.push([[u(a) + lean, a], [u(a) + lean + T, a], [u(b) + T, b], [u(b), b]]);
    }
    surfaceDecal(m, "hoodBar", at, n, one, 0.006);
    surfaceDecal(m, "hoodBar", at, n, two, 0.01);
    const rim: Ring[] = [];
    for (let i = 0; i <= frames; i++) { const u = (t: number): number => from(t) + ((to(t) - from(t) - 0.05) * i) / frames; rim.push([[u(0.07), 0.07], [u(0.07) + 0.05, 0.07], [u(0.99) + 0.05, 0.99], [u(0.99), 0.99]]); }
    rim.push([[from(0.9), 0.9], [to(0.9), 0.9], [to(0.99), 0.99], [from(0.99), 0.99]]);
    surfaceDecal(m, "hoodRim", at, n, rim.slice(0, -1), 0.014);
    surfaceDecal(m, "hoodRim", at, n, rim.slice(-1), 0.018);
  };
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right mesh" : "left mesh", () => {
      mesh(flank(s), [0, 0.5, s], lo, hi, 18, 4);
      // the box at the mesh's middle, the louvres' posts of the plinth
      block(m, "hoodRim", 1.4, 1.65, 4.1, 4.3, ...side(s, 0.86, 1.0));
      surfaceDecal(m, "hoodBar", wallAt(s, 0.93), [0, 0, s], [0.1, 0.8, 1.5, 2.2, 2.9, 3.6].map((x) => rect(x - 0.02, 3.86, x + 0.02, 4.03)), 0.004);
    });
  for (const e of [-1, 1]) {
    const run = e > 0 ? x1 - t1 : t0 - x0, k = Math.hypot(run, y1 - y0);
    const at: Place = (u, t, d) => [(e > 0 ? x1 - run * t : x0 + run * t) + (e * (y1 - y0) * d) / k, y0 + (y1 - y0) * t + (run * d) / k, u];
    m.scope(e > 0 ? "front mesh" : "rear mesh", () => mesh(at, [e, 0.5, 0], (t) => -z + (z - zTop) * t, (t) => z - (z - zTop) * t, 9, 2));
  }
}

function skylights(m: MeshBuilder): void {
  // the row along each shoulder in its bright frame: seven panes of two widths (40110)
  const spans = [[-1.06, -0.5], [-0.46, 0.0], [0.04, 0.78], [0.86, 2.0], [2.16, 2.6], [2.66, 3.52], [3.62, 4.36]] as const;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      surfacePanel(m, "roof", shoulder(s), [0, 1, s], rect(-1.12, 0.02, 4.42, 0.98), -0.05, 0.006);
      surfaceDecal(m, "skylight", shoulder(s), [0, 1, s], spans.map(([a, b]) => rect(a, 0.12, b, 0.88)), 0.01);
      surfaceDecal(m, "bright", shoulder(s), [0, 1, s], [rect(-1.1, 0.04, 4.4, 0.09), rect(-1.1, 0.91, 4.4, 0.96)], 0.01);
    });
}

function pantographs(m: MeshBuilder): void {
  const y = 4.16;
  for (const e of [-1, 1])
    for (const outer of [true, false])
      m.scope(`${e > 0 ? "front" : "rear"} ${outer ? "outer" : "inner"} pantograph`, () => {
        // hinged back to back: the knee away over the cab, or in toward the hood
        const h = outer ? -e : e, xh = e * (outer ? PANTO.outer : PANTO.inner), xc = xh - h * 0.5;
        const [lower, upper] = outer ? [1.79, 2.38] : [1.75, 1.95];
        singleArm(m, { xc, ownInsulators: true, roofY: CROWN, baseY: y, h, raised: e < 0 && outer, lower, upper, armMat: "pantoArm" });
        for (const d of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) post(m, xc + d, z, CROWN - 0.03, y + 0.002, 0.12, 2);
        // the drive's drum lying across the base, the lifting springs beside the arm
        m.sweep("pantoArm", "z", ngon(6, 0.1, 0, xh - h * 0.16, y + 0.17), -0.3, ngon(6, 0.1, 0, xh - h * 0.16, y + 0.17), 0.3);
        if (outer) lying(m, xh - h * 0.3, xh - h * 0.85, 0.2, y + 0.13, 0.08);
      });
}

/** A spring lying along the roof in its rings. */
function lying(m: MeshBuilder, a: number, b: number, z: number, y: number, r: number): void {
  const k = 3, [x0, x1] = a < b ? [a, b] : [b, a], h = (x1 - x0) / k, wide = ngon(6, r, 0, z, y), core = ngon(6, r * 0.65, 0, z, y);
  for (let i = 0; i < k; i++) { m.sweep("insulator", "x", core, x0 + h * i, wide, x0 + h * (i + 0.5), i === 0); m.sweep("insulator", "x", wide, x0 + h * (i + 0.5), core, x0 + h * (i + 1), i === k - 1); }
}

function roofGear(m: MeshBuilder): void {
  m.scope("roof line", () => {
    // the line on its posts along the left of the hood, from one pair of pantographs to the other
    const z = -1.08, y = 4.1;
    for (const x of [-1.2, 0.35, 1.9, 3.5]) post(m, x, z, 3.8, y, 0.06, 2);
    bentRod(m, "bar", [[-5.0, 4.34, -0.5], [-2.0, 4.2, -0.9], [-1.2, y + 0.015, z], [3.5, y + 0.015, z], [5.0, 4.34, -0.5]], 0.022, 4);
    for (const e of [-1, 1]) bentRod(m, "bar", [[e * 6.9, 4.2, -0.5], [e * 7.1, 4.42, -0.56], [e * 7.35, 4.42, -0.56], [e * 7.6, 4.2, -0.5]], 0.02, 4);
  });
  m.scope("breakers", () => {
    // behind the hood the main breaker's pair of drums on their insulators, the transformer's bushing on its pale dish
    for (const [x, z] of [[-3.55, 0.35], [-3.0, 0.35], [-3.55, -0.35], [-3.0, -0.35]] as const) post(m, x, z, CROWN - 0.01, 4.2, 0.12, 2);
    for (const z of [-0.35, 0.35]) { const q = ngon(8, 0.14, Math.PI / 8, z, 4.33); m.sweep("breaker", "x", q, -3.75, q, -2.85); }
    m.prism("bright", ngon(12, 0.36, 0, -1.75, 0.35), CROWN - 0.01, 3.97);
    post(m, -1.75, 0.35, 3.97, 4.35, 0.15, 3);
    m.rod("bar", [-2.85, 4.33, 0.35], [-1.75, 4.37, 0.35], 0.022, 5);
    // at the front the dark box beside a bushing, before the inner pantograph's knee
    block(m, "hoodDark", 5.3, 5.55, CROWN - 0.03, 4.3, 0.55, 0.82);
    block(m, "hoodDark", 5.27, 5.58, 4.3, 4.34, 0.52, 0.85);
    post(m, 5.05, -0.2, CROWN - 0.01, 4.16, 0.11, 2);
  });
  m.scope("cab roofs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front" : "rear", () => {
        const X = (x: number): number => e * x;
        // two horns side by side, the low guard rail behind them, the aerial's post over the other side
        for (const [z, x0, x1] of [[0.62, 9.2, 9.62], [0.86, 9.28, 9.86]] as const) {
          const y = 3.94, tube = ngon(6, 0.032, 0, e * z, y), bell = ngon(6, 0.1, 0, e * z, y);
          m.sweep("roof", "x", tube, X(x0), tube, X(x1 - 0.14), false);
          m.sweep("roof", "x", tube, X(x1 - 0.14), bell, X(x1));
          surfaceDecal(m, "hollow", faceAt(e, x1), [e, 0, 0], [ngon(6, 0.078, 0, e * z, y)], 0.004);
          block(m, "roof", ...side(e, x0 + 0.02, x0 + 0.1), 3.78, y, e * z - 0.03, e * z + 0.03);
        }
        bentRod(m, "roof", [[X(7.3), 3.8, e * 1.05], [X(7.3), 3.98, e * 1.05], [X(9.0), 3.98, e * 1.05], [X(9.0), 3.8, e * 1.05]], 0.016, 4);
        for (const x of [7.9, 8.45]) m.rod("roof", [X(x), 3.8, e * 1.05], [X(x), 3.98, e * 1.05], 0.014, 4, false);
        m.prism("steel", ngon(6, 0.03, 0, X(9.5), -e * 0.95), 3.7, 4.13);
        // lifting hooks over the cab door
        for (const s of [-1, 1]) for (const x of [8.1]) block(m, "roof", X(x) - 0.02, X(x) + 0.02, 3.62, 3.7, ...side(s, 1.4, 1.5));
      });
  });
}

/** Everything of the body but its two fronts. */
export function cc40100Body(m: MeshBuilder): void {
  m.scope("shell", () => { shell(m); m.scope("roof", () => roofShell(m)); });
  walls(m);
}
export function cc40100Roof(m: MeshBuilder): void {
  m.scope("rheostat", () => hood(m));
  m.scope("skylights", () => skylights(m));
  m.scope("pantographs", () => pantographs(m));
  roofGear(m);
}
