// The SNCF X 3800 "Picasso"'s sides, roof and running gear (frX3800.ts): the driver's door behind each
// front corner, the sliding luggage door on its rails, the recessed double door of the central platform,
// the windows that stand on one side only, the radiator box and exhaust beside the turret, the ventilators,
// and the inside-framed bogies whose bare wheels show under the red sides.
//
// Spans are t, metres behind the front's tip, from camera fits of four photographs (assets/sncf-x3800/): X 3817
// (right side), X 3853 (left side) and X 4042 agree within 0.05 m, and with the drawing of X 3896.

import { ngon } from "./meshCore.ts";
import type { Vec3 } from "./meshCore.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import { add, mul, type Pt } from "./sliceLoft.ts";
import { halfSlice, sideAt, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { roundedOutline, type CarDef } from "./usTransit.ts";
import { openable, plugMove } from "./doors.ts";
import { block } from "./vehicleParts.ts";
import { EDGE, JOIN, picassoEnds, S } from "./frX3800Ends.ts";
import { picassoTurret } from "./frX3800Turret.ts";

/** A distance behind the turret end's tip as the body's d. */
export const T = (t: number): number => t - JOIN;
/** The side windows' sill and head. */
export const WIN: readonly [number, number] = [1.66, 2.48];
/** The driver's door, on both sides: its span, sill and head; its window and the louvres under it. */
const CAB_DOOR = { t: [0.44, 1.09] as const, y: [0.96, 2.68] as const, glass: [0.53, 1.0, 1.66, 2.46] as const, grille: [0.53, 1.0, 1.04, 1.5] as const };
/** The sliding luggage door and its window, its top and bottom rails. */
const LUGGAGE = { t: [4.33, 5.58] as const, glass: [4.46, 5.37] as const, rail: [3.13, 5.77] as const };
/** The cab's big window, the engine room's louvred one, the front saloon's three, the rear saloon's four (both sides). */
export const T_CAB: readonly [number, number] = [1.41, 2.4];
export const T_LOUVRE: readonly [number, number] = [6.26, 6.9];
export const T_FRONT: Array<readonly [number, number]> = [[7.35, 8.39], [8.85, 9.86], [10.33, 11.37]];
export const T_REAR: Array<readonly [number, number]> = [[15.15, 15.77], [16.25, 17.3], [17.78, 18.82], [19.31, 19.98]];
/** The narrow window before the platform: clear on the right, the toilet's frosted pane on the left; the cab's second window, on the left alone. */
const T_NARROW: readonly [number, number] = [11.87, 12.46];
const T_LEFT: readonly [number, number] = [2.98, 3.57];
/** The central platform's double door: its opening, sill, head, and its leaves' narrow windows. */
export const T_DOOR: readonly [number, number] = [13.24, 14.74];
export const DOOR_Y: readonly [number, number, number, number] = [0.64, 2.68, WIN[0], WIN[1] - 0.02];
const LEAF_GLASS = 0.36;
/** How deep the leaves stand in the side. */
const RECESS = 0.034;
/** How far the leaves come out before they slide: clear of the grab rails beside the doorway (0.048 off the side). */
const LEAF_OUT = 0.1;

type Side = { m: MeshBuilder; b: SliceBody; X: (d: number) => number };

/** A rounded pane laid on the side: t span, heights, corner radius. */
function pane(s: Side, sd: number, mat: string, t0: number, t1: number, y0: number, y1: number, r: number, proud: number): void {
  const o = roundedOutline(T(t0), T(t1), y0, y1, r), tris: Pt[] = [];
  for (let k = 1; k + 1 < o.length; k++) tris.push(o[0]!, o[k]!, o[k + 1]!);
  sideDecal(s.m, s.b, s.X, sd, mat, tris, proud);
}
const panel = (s: Side, sd: number, mat: string, t0: number, t1: number, y0: number, y1: number, proud: number, depth: number): void =>
  sidePanel(s.m, s.b, s.X, sd, mat, T(t0), T(t1), y0, y1, proud, depth);
/** The outline of a rectangle in thin bars. */
function outline(s: Side, sd: number, mat: string, t0: number, t1: number, y0: number, y1: number, w: number, proud: number): void {
  const tris: Pt[] = [];
  const bar = (a: number, e: number, ya: number, yb: number) => tris.push([T(a), ya], [T(e), ya], [T(e), yb], [T(a), ya], [T(e), yb], [T(a), yb]);
  bar(t0, t0 + w, y0, y1); bar(t1 - w, t1, y0, y1); bar(t0 + w, t1 - w, y1 - w, y1); bar(t0 + w, t1 - w, y0, y0 + w);
  sideDecal(s.m, s.b, s.X, sd, mat, tris, proud);
}
/** A point standing `out` off the side. */
const off = (s: Side, sd: number, t: number, y: number, out: number): Vec3 => {
  const q = sideAt(s.b, T(t), y, sd);
  return add([s.X(T(t)), y, q.z], mul(q.n, out));
};
/** An upright grab rail on two feet. */
function grab(s: Side, sd: number, t: number, y0: number, y1: number): void {
  s.m.scope("grab rail", () => {
    s.m.rod("chrome", off(s, sd, t, y0, 0.034), off(s, sd, t, y1, 0.034), 0.014, 5);
    for (const y of [y0 + 0.02, y1 - 0.02]) s.m.rod("chrome", off(s, sd, t, y, -0.01), off(s, sd, t, y, 0.034), 0.012, 4, false);
  });
}
/** Louvres pressed in the red: slats standing off a darker field. */
function louvres(s: Side, sd: number, t0: number, t1: number, y0: number, y1: number, n: number): void {
  pane(s, sd, "redDark", t0, t1, y0, y1, 0.01, 0.019);
  const p = (y1 - y0) / n;
  for (let k = 0; k < n; k++) panel(s, sd, "red", t0 + 0.01, t1 - 0.01, y0 + (k + 0.3) * p, y0 + (k + 0.85) * p, 0.032, 0.014);
}

/** What stands on the two sides besides the kit's windows and the platform's doors. */
function picassoSides(m: MeshBuilder, b: SliceBody, X: (d: number) => number): void {
  const s: Side = { m, b, X };
  for (const sd of [1, -1]) m.scope(sd > 0 ? "right fittings" : "left fittings", () => {
    m.scope("drivers door", () => {
      const [t0, t1] = CAB_DOOR.t, [y0, y1] = CAB_DOOR.y;
      // the leaf a little proud in its dark joint: red below, cream above
      outline(s, sd, "joint", t0 - 0.008, t1 + 0.008, y0 - 0.008, y1 + 0.008, 0.025, 0.006);
      panel(s, sd, "red", t0 + 0.01, t1 - 0.01, y0 + 0.01, EDGE, 0.014, 0.01);
      panel(s, sd, "cream", t0 + 0.01, t1 - 0.01, EDGE, y1 - 0.01, 0.014, 0.01);
      const [g0, g1, h0, h1] = CAB_DOOR.glass;
      pane(s, sd, "rubber", g0, g1, h0, h1, 0.07, 0.019);
      pane(s, sd, "glass", g0 + 0.025, g1 - 0.025, h0 + 0.025, h1 - 0.025, 0.05, 0.024);
      louvres(s, sd, ...CAB_DOOR.grille, 9);
      panel(s, sd, "chrome", t1 - 0.07, t1 + 0.05, 1.555, 1.585, 0.05, 0.03);
      // the gutter bent over the door's head
      const g: Array<readonly [number, number]> = [[t0 - 0.06, 2.6], [t0 - 0.04, 2.7], [t0 + 0.04, 2.735], [t1 - 0.04, 2.735], [t1 + 0.04, 2.7], [t1 + 0.06, 2.6]];
      for (let k = 0; k + 1 < g.length; k++) m.rod("cream", off(s, sd, g[k]![0], g[k]![1], 0.016), off(s, sd, g[k + 1]![0], g[k + 1]![1], 0.016), 0.016, 5, false);
      grab(s, sd, t0 - 0.05, 1.25, 2.3);
      grab(s, sd, t1 + 0.1, 1.25, 2.3);
      // the footstep let into the red under it
      pane(s, sd, "recess", 0.62, 0.86, 0.7, 0.83, 0.02, 0.008);
      panel(s, sd, "redDark", 0.6, 0.88, 0.67, 0.695, 0.03, 0.03);
    });
    m.scope("grilles", () => { for (const t of [1.47, 1.8, 2.13]) louvres(s, sd, t, t + 0.26, 1.27, 1.57, 6); });
    m.scope("luggage door", () => {
      const [t0, t1] = LUGGAGE.t, [r0, r1] = LUGGAGE.rail;
      outline(s, sd, "joint", t0 - 0.015, t1 + 0.03, 1.07, 2.63, 0.03, 0.006);
      panel(s, sd, "red", t0, t1, 1.1, EDGE, 0.03, 0.03);
      panel(s, sd, "cream", t0, t1, EDGE, 2.62, 0.03, 0.03);
      pane(s, sd, "rubber", LUGGAGE.glass[0], LUGGAGE.glass[1], WIN[0], WIN[1], 0.07, 0.036);
      pane(s, sd, "glass", LUGGAGE.glass[0] + 0.03, LUGGAGE.glass[1] - 0.03, WIN[0] + 0.03, WIN[1] - 0.03, 0.05, 0.042);
      panel(s, sd, "chrome", t1 - 0.06, t1 - 0.02, 1.5, 1.72, 0.05, 0.03);
      // the housing of its top rollers, the rail it runs on, the steps let into the red below
      panel(s, sd, "cream", r0, r1, 2.625, 2.71, 0.052, 0.06);
      panel(s, sd, "redDark", r0, r1, 1.04, 1.09, 0.05, 0.05);
      pane(s, sd, "redDark", 4.72, 5.56, 0.6, 1.0, 0.02, 0.006);
      panel(s, sd, "tread", 4.74, 5.54, 0.84, 0.87, 0.03, 0.03);
      panel(s, sd, "tread", 4.74, 5.54, 0.62, 0.65, 0.05, 0.05);
      grab(s, sd, t1 + 0.14, 1.2, 2.25);
    });
    m.scope("own windows", () => {
      // the narrow window before the platform; on the left the toilet's blind pane, and the cab's second window
      const [t0, t1] = T_NARROW;
      pane(s, sd, "rubber", t0, t1, WIN[0], WIN[1], 0.06, 0.006);
      pane(s, sd, sd > 0 ? "glass" : "frosted", t0 + 0.04, t1 - 0.04, WIN[0] + 0.04, WIN[1] - 0.04, 0.04, 0.012);
      if (sd < 0) {
        pane(s, sd, "rubber", T_LEFT[0], T_LEFT[1], WIN[0], WIN[1], 0.06, 0.006);
        pane(s, sd, "glass", T_LEFT[0] + 0.04, T_LEFT[1] - 0.04, WIN[0] + 0.04, WIN[1] - 0.04, 0.04, 0.012);
      }
    });
    m.scope("window bars", () => {
      // the sashes' bright bar at mid height (the last window of each saloon and the left one are fixed), the engine room's slats
      for (const [t0, t1] of [T_CAB, ...T_FRONT, ...(sd > 0 ? [T_NARROW] : []), ...T_REAR.slice(0, 3)]) panel(s, sd, "sash", t0 + 0.04, t1 - 0.04, 2.055, 2.085, 0.022, 0.012);
      for (let k = 0; k < 6; k++) panel(s, sd, "sash", T_LOUVRE[0] + 0.04, T_LOUVRE[1] - 0.04, WIN[0] + 0.1 + k * 0.115, WIN[0] + 0.125 + k * 0.115, 0.022, 0.012);
    });
    m.scope("platform", () => {
      // the raised surround of the platform's doorway, its rounded gutter, grab rails and footboard
      const [t0, t1] = T_DOOR, y1 = DOOR_Y[1];
      for (const [a, e] of [[t0 - 0.03, t0 - 0.002], [t1 + 0.002, t1 + 0.03]] as const) {
        panel(s, sd, "red", a, e, DOOR_Y[0], EDGE, 0.022, 0.03);
        panel(s, sd, "cream", a, e, EDGE, y1, 0.022, 0.03);
      }
      panel(s, sd, "cream", t0 - 0.03, t1 + 0.03, y1, y1 + 0.03, 0.03, 0.035);
      for (const t of [t0 - 0.1, t1 + 0.1]) grab(s, sd, t, 1.1, 2.3);
      panel(s, sd, "tread", t0 + 0.02, t1 - 0.02, 0.6, 0.635, 0.05, 0.06);
    });
    m.scope("drip moulding", () => panel(s, sd, "seam", JOIN + 0.01, b.length + JOIN - 0.01, S - 0.012, S - 0.001, 0.012, 0.02));
    m.scope("number", () => {
      // white on the red, as X 3853 shows them: behind the driver's door and by the saloon end's corner
      for (const t of [1.95, 19.0]) sideLettering(m, b, X, sd, "X 3817", T(t), 1.05, 0.1, "lettering", 0.005);
      sideLettering(m, b, X, sd, "SNCF", T(1.95), 1.17, 0.06, "lettering", 0.005);
    });
    // the filler flaps behind the luggage door
    m.scope("flaps", () => { for (const t of [6.55, 6.95]) outline(s, sd, "redDark", t, t + 0.2, 1.05, 1.2, 0.015, 0.005); });
  });
}

/** One leaf of the platform's double door, standing back in its doorway (drawn in place of the kit's). */
export const platformLeaf: NonNullable<CarDef["drawDoor"]> = (m, b, X, sd, d0, d1, i) => {
  const s: Side = { m, b, X }, slide = i === 0 ? -1 : 1, dx = X(d0 + slide * (d1 - d0)) - X(d0);
  const [y0, y1] = [DOOR_Y[0] + 0.004, DOOR_Y[1] - 0.004];
  openable(m, (mm, o) => mm.moved(plugMove(o, sd, dx, LEAF_OUT), () => {
    const P = (mat: string, a: number, e: number, ya: number, yb: number, proud: number, depth: number) => sidePanel(mm, b, X, sd, mat, a, e, ya, yb, proud - RECESS, depth);
    mm.scope("leaf", () => {
      P("red", d0 + 0.002, d1 - 0.002, y0, EDGE, 0, 0.008);
      P("cream", d0 + 0.002, d1 - 0.002, EDGE, y1, 0, 0.008);
      // the rubber down the leaves' meeting edge, carried by the front leaf over the other
      if (slide < 0) P("rubber", d1 - 0.02, d1 + 0.02, y0, y1, 0.005, 0.01);
    });
    mm.scope("glass", () => {
      const c = (d0 + d1) / 2;
      pane({ ...s, m: mm }, sd, "rubber", c + JOIN - LEAF_GLASS / 2 - 0.025, c + JOIN + LEAF_GLASS / 2 + 0.025, DOOR_Y[2] - 0.025, DOOR_Y[3] + 0.025, 0.06, 0.004 - RECESS);
      pane({ ...s, m: mm }, sd, "glass", c + JOIN - LEAF_GLASS / 2, c + JOIN + LEAF_GLASS / 2, DOOR_Y[2], DOOR_Y[3], 0.04, 0.009 - RECESS);
      const h = slide < 0 ? d1 - 0.12 : d0 + 0.08;
      P("chrome", h, h + 0.04, 1.42, 1.62, 0.03, 0.03);
    });
  }));
  // the joint round the leaf's outer edges
  const k = 0.02;
  m.scope("outline", () => {
    const a = slide < 0 ? d0 : d1 - k;
    sidePanel(m, b, X, sd, "joint", a, a + k, DOOR_Y[0], DOOR_Y[1], 0.003, 0.042);
    sidePanel(m, b, X, sd, "joint", slide < 0 ? d0 + k : d0, slide < 0 ? d1 : d1 - k, DOOR_Y[1] - k, DOOR_Y[1], 0.003, 0.042);
    sidePanel(m, b, X, sd, "joint", slide < 0 ? d0 + k : d0, slide < 0 ? d1 : d1 - k, DOOR_Y[0], DOOR_Y[0] + k, 0.003, 0.042);
  });
  return true;
};

/** The roof: its sheets' joints, the radiator box with its fan and the exhaust, the horns and the ventilators. */
function picassoRoof(m: MeshBuilder, b: SliceBody, X: (d: number) => number): void {
  const C = b.C(1);
  const blk = (mat: string, t0: number, t1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, X(T(t1)), X(T(t0)), y0, y1, z0, z1);
  m.scope("roof", () => {
    m.scope("sheet joints", () => {
      const h = halfSlice(b, 2), k0 = h.findIndex(([, y]) => y >= S - 1e-6);
      for (const t of [1.1, 5.4, 6.9, 8.4, 9.9, 11.4, 12.9, 14.9, 16.1, 17.5, 19.0])
        for (const sd of [1, -1]) for (let k = k0; k + 1 < h.length; k++) {
          const [p, q] = [h[k]!, h[k + 1]!], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Vec3 = [0, (p[0] - q[0]) / l, (sd * (q[1] - p[1])) / l];
          const at = (tt: number, [z, y]: Pt): Vec3 => [X(T(tt)), y + n[1] * 0.006, sd * z + n[2] * 0.006];
          const [a, c, d, e] = [at(t, p), at(t + 0.022, p), at(t + 0.022, q), at(t, q)];
          m.facets("seam", [a, c, d, a, d, e], n);
        }
    });
    m.scope("radiator box", () => {
      // left of the turret, over the engine: cream sides, its rear face a dark grille, the fan's cowl on top
      blk("roofG", 1.2, 3.0, C - 0.2, 3.34, -0.68, 0.26);
      blk("louvre", 2.995, 3.015, C - 0.02, 3.31, -0.62, 0.2);
      for (let k = 0; k < 4; k++) blk("roofBox", 3.015, 3.025, 3.07 + k * 0.06, 3.09 + k * 0.06, -0.62, 0.2);
      m.scope("fan", () => {
        const x = X(T(2.25));
        m.loft("fanCowl", ngon(14, 0.34, 0, x, -0.21), 3.33, ngon(14, 0.27, 0, x, -0.21), 3.43, false);
        m.cap("louvre", ngon(14, 0.27, 0, x, -0.21), 3.43);
      });
      m.scope("exhaust", () => {
        // the exhaust comes up through the front of the box, a short pipe on a flared foot
        const x = X(T(1.45)), z = 0.03;
        m.loft("roofG", ngon(10, 0.15, 0, x, z), 3.33, ngon(10, 0.1, 0, x, z), 3.42);
        m.loft("exhaustPipe", ngon(10, 0.07, 0, x, z), 3.41, ngon(10, 0.07, 0, x, z), 3.58);
        m.emit("smoke", [x, 3.58, z], 0.06);
      });
    });
    m.scope("horns", () => {
      const horn = (mat: string, e: number, t: number, z: number, y: number) => m.scope("horn", () => {
        const x = X(T(t)), q = (r: number): Pt[] => ngon(8, r, 0, z, y).map(([p, v]): Pt => [p, v]);
        m.sweep(mat, "x", q(0.025), x - e * 0.18, q(0.035), x + e * 0.1);
        m.sweep(mat, "x", q(0.035), x + e * 0.1, q(0.085), x + e * 0.2);
        blk(mat, t - 0.02, t + 0.02, y - 0.17, y - 0.02, z - 0.02, z + 0.02);
      });
      // the pair over the turret end, the pair behind the radiator box looking back
      horn("horn", 1, 0.78, -0.52, 3.16); horn("horn", 1, 0.88, -0.28, 3.19);
      horn("exhaustPipe", -1, 3.4, -0.02, 3.21); horn("exhaustPipe", -1, 3.4, 0.2, 3.21);
    });
    for (const t of [10.77, 13.3, 14.24, 16.78, 18.3]) m.scope("ventilator", () => {
      const x = X(T(t));
      m.prism("vent", ngon(10, 0.15, 0, x, 0), C - 0.03, C + 0.08, false);
      m.prism("vent", ngon(12, 0.2, 0, x, 0), C + 0.08, C + 0.16);
      m.cap("vent", ngon(12, 0.2, 0, x, 0), C + 0.08, false);
    });
  });
}

/**
 * A bogie at xc: its frame inside the wheels, so that their whole faces show; the brake rods running past
 * them at axle height with their hangers, the shoes on the treads, the swing bolster's spring plank hung
 * between the two wheels.
 */
export function picassoBogie(m: MeshBuilder, xc: number): void {
  const N = 20, R = 0.43, ay = R * Math.cos(Math.PI / N), H = 1.3;
  const z2 = (s: number, a: number, e: number): [number, number] => (s > 0 ? [a, e] : [-e, -a]);
  const disc = (mat: string, x: number, r: number, n: number, s: number, a: number, e: number) => { const q = ngon(n, r, Math.PI / n, x, ay); const [p, t] = z2(s, a, e); m.sweep(mat, "z", q, p, q, t); };
  for (const dx of [-H, H]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.075, 0, x, ay);
    m.sweep("gearDark", "z", axle, -0.68, axle, 0.68, false);
    for (const s of [-1, 1]) {
      disc("tyre", x, R, N, s, 0.665, 0.8);
      disc("wheelFace", x, R * 0.84, 16, s, 0.8, 0.812);
      disc("gearDark", x, R * 0.62, 14, s, 0.812, 0.818);
      disc("wheelFace", x, 0.11, 10, s, 0.818, 0.87);
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const side: Pt[] = [[xc - 1.85, 0.5], [xc - 0.75, 0.46], [xc - 0.55, 0.3], [xc + 0.55, 0.3], [xc + 0.75, 0.46], [xc + 1.85, 0.5], [xc + 1.85, 0.68], [xc + 0.6, 0.72], [xc - 0.6, 0.72], [xc - 1.85, 0.68]];
      const [a, e] = z2(s, 0.46, 0.58);
      // in three convex lengths
      m.sweep("gear", "z", [side[0]!, side[1]!, side[8]!, side[9]!], a, [side[0]!, side[1]!, side[8]!, side[9]!], e);
      m.sweep("gear", "z", [side[1]!, side[2]!, side[3]!, side[4]!, side[7]!, side[8]!], a, [side[1]!, side[2]!, side[3]!, side[4]!, side[7]!, side[8]!], e);
      m.sweep("gear", "z", [side[4]!, side[5]!, side[6]!, side[7]!], a, [side[4]!, side[5]!, side[6]!, side[7]!], e);
      for (const dx of [-H, H]) m.scope("axle box", () => block(m, "gear", xc + dx - 0.16, xc + dx + 0.16, ay - 0.16, ay + 0.2, ...z2(s, 0.44, 0.64)));
    }
    for (const dx of [-1.78, 1.78]) block(m, "gear", xc + dx - 0.07, xc + dx + 0.07, 0.5, 0.64, -0.46, 0.46);
    for (const dx of [-0.42, 0.42]) block(m, "gear", xc + dx - 0.08, xc + dx + 0.08, 0.34, 0.6, -0.46, 0.46);
  });
  m.scope("final drives", () => {
    for (const k of [-1, 1]) { const q = ngon(10, 0.24, 0, xc + k * (H - 0.18), ay + 0.02); m.sweep("gearDark", "z", q, -0.3, q, 0.3); }
  });
  m.scope("swing bolster", () => {
    block(m, "gear", xc - 0.3, xc + 0.3, 0.5, 0.74, -0.85, 0.85);
    for (const s of [-1, 1]) {
      // the spring plank's keel-shaped cheek, its hangers and the coil springs on it
      const cheek: Pt[] = [[xc - 0.5, 0.52], [xc - 0.47, 0.42], [xc - 0.26, 0.31], [xc + 0.26, 0.31], [xc + 0.47, 0.42], [xc + 0.5, 0.52]];
      m.scope("spring plank", () => m.sweep("plank", "z", cheek, z2(s, 0.86, 1.0)[0], cheek, z2(s, 0.86, 1.0)[1]));
      for (const dx of [-0.56, 0.56]) m.rod("gearDark", [xc + dx, 0.4, s * 0.93], [xc + dx * 0.95, 0.8, s * 0.93], 0.03, 6);
      for (const dx of [-0.4, 0.4]) for (const y of [0.52, 0.6, 0.68]) m.prism("gearDark", ngon(8, 0.085, 0, xc + dx, s * 0.93), y, y + 0.045, true);
    }
  });
  m.scope("brake gear", () => {
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      const x = xc + k * H;
      // the pull rod past the wheel's face, its hangers and the shoes on the tread
      m.rod("gearDark", [x - 0.72, 0.41, s * 0.9], [x + 0.72, 0.43, s * 0.9], 0.018, 5);
      for (const q of [-1, 1]) {
        m.rod("gear", [x + q * 0.56, 0.3, s * 0.88], [x + q * 0.53, 0.74, s * 0.88], 0.02, 5);
        const shoe: Pt[] = [[x + q * 0.445, 0.28], [x + q * 0.53, 0.26], [x + q * 0.53, 0.58], [x + q * 0.445, 0.56]];
        const [a, e] = z2(s, 0.67, 0.85);
        m.sweep("gear", "z", shoe, a, shoe, e);
      }
    }
  });
  m.scope("guard irons", () => { for (const s of [-1, 1]) for (const k of [-1, 1]) m.rod("gear", [xc + k * 1.84, 0.56, s * 0.72], [xc + k * 1.9, 0.14, s * 0.72], 0.025, 5); });
}

/** Everything the kit does not draw, called as the series' fittings. */
export function picassoFittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number, trucks: readonly number[]): void {
  picassoEnds(m, b, X);
  picassoSides(m, b, X);
  picassoTurret(m, (t) => X(T(t)));
  picassoRoof(m, b, X);
  m.scope("underfloor", () => {
    // under the red sides between the bogies: the gearbox and its shaft behind the motor bogie, the tanks and battery boxes
    const [f, r] = [trucks[0]!, trucks[1]!];
    const blk = (d0: number, d1: number, y0: number, hw: number) => block(m, "under", X(d1), X(d0), y0, 0.57, -hw, hw);
    blk(f + 2.2, f + 4.3, 0.38, 0.6);
    blk(f + 4.8, f + 7.0, 0.44, 0.9);
    blk(r - 4.9, r - 2.3, 0.44, 0.9);
    m.rod("gearDark", [X(f + 1.5), 0.44, 0], [X(f + 2.2), 0.46, 0], 0.06, 6);
  });
}
