// The HHA DT4's cars behind the cab (hhaDt4Nose.ts): the layout of the sides, the opening windows'
// white bars, the footboards, the roof's hoods and numbers, the equipment under the floor and the
// bogies, from the photographs in assets/hha-dt4/SOURCES.md. The cab body is measured by d behind the
// bumper's front, the inner body by d behind its end beside the cab body (the front half's; the rear
// half's is turned). Measured spans were scaled by 0.98 to 0.99 to the kit's bodies, whose coupling
// gaps are 0.1 m wider than the real ones.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { extrude } from "./dieselParts.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { DT4_BODY, emblem, JOIN, sideW, textWidth, type At } from "./hhaDt4Nose.ts";

/** The windows' sill and head; the doors' sill and head, their leaves' width and rounded windows (sill, head, width). */
export const WINDOW_Y: Pt = [1.8, 2.88];
export const DOOR_Y: Pt = [0.95, 3.1];
export const LEAF = 0.79;
export const LEAF_GLASS = [1.79, 2.88, 0.41] as const;
/** Door centres and windows of the cab body (photo-hha-dt4-107-iii, photo-hamburg-rail-2018-2) and of the inner body (photo-u-bahn-hamburg-sommer2007). */
export const END_DOORS: readonly number[] = [3.16, 10.28];
export const END_WINDOWS: Pt[] = [[4.49, 5.72], [6.12, 7.4], [7.8, 9.08], [11.52, 12.78], [13.22, 14.48]];
export const MIDDLE_DOORS: readonly number[] = [4.45, 11.56];
export const MIDDLE_WINDOWS: Pt[] = [[0.24, 1.53], [1.9, 3.19], [5.66, 6.96], [7.36, 8.66], [9.06, 10.35], [12.78, 14.07]];
/** The windows with an opening upper part, by index. */
const END_VENTS: readonly number[] = [1, 3];
const MIDDLE_VENTS: readonly number[] = [1, 3];
/** The kit's bodies' ends, d. */
export const END_REAR = 14.8;
export const MIDDLE_REAR = 14.34;

const box = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];

function sides(m: MeshBuilder, X: At, e: number, end: boolean, turned: boolean, dt45: boolean): void {
  const at = (d: number): number => (turned ? MIDDLE_REAR - d : d);
  const windows = end ? END_WINDOWS : MIDDLE_WINDOWS, vents = end ? END_VENTS : MIDDLE_VENTS, doors = end ? END_DOORS : MIDDLE_DOORS;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side marks" : "left side marks", () => {
    const lay = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((t): Vec3 => [X(t[0]), t[1], s * (sideW(t[1]) + proud)]), [0, 0.05, s]);
    m.scope("opening windows", () => {
      for (const i of vents) {
        const w = windows[i]!, a = Math.min(at(w[0]), at(w[1])) + 0.05, b = Math.max(at(w[0]), at(w[1])) - 0.05, y0 = 2.56, y1 = 2.835;
        lay("frameWhite", [...box(a, b, y0, y0 + 0.045), ...box(a, b, y1 - 0.02, y1), ...box(a, a + 0.025, y0 + 0.045, y1 - 0.02), ...box(b - 0.025, b, y0 + 0.045, y1 - 0.02)], 0.017);
      }
    });
    m.scope("footboards", () => {
      // the light board under each door, a little wider than the opening
      for (const c of doors) { const d = at(c), z = side(s, DT4_BODY.W - 0.02, DT4_BODY.W + 0.03); block(m, "stepGrey", Math.min(X(d - 1.05), X(d + 1.05)), Math.max(X(d - 1.05), X(d + 1.05)), 0.862, 0.918, z[0], z[1]); }
    });
    m.scope("panel seams", () => {
      // the pockets the leaves slide past, a seam each side of a door from the footboard to the grey
      for (const c of doors) for (const k of [-1.12, 1.12]) { const d = at(c) + k; if (end && d < JOIN + 0.02) continue; lay("seamGrey", [...box(d - 0.004, d + 0.004, 0.94, DT4_BODY.Y), ...box(d - 0.004, d + 0.004, DT4_BODY.Y, 1.71)], 0.0025); }
    });
    if (!end) return;
    if (dt45) m.scope("company", () => {
      // the white name reading upward just ahead of the first door
      // the small emblem over it on the right side, under it on the left
      const h = 0.08, k = s * e, y0 = 1.94, w = textWidth("HOCHBAHN", 0.06, 0.023);
      lay("frameWhite", strokeText("HOCHBAHN", 0, 0, h, 0.06, 0.023, false, 0.017).map((t): Pt => [2.283 - k * (h / 2 - t[1]), y0 + t[0]]), 0.004);
      emblem((mat, tris, layer) => lay(mat, tris.map((t): Pt => [2.283 - k * t[0], t[1]]), 0.004 + layer * 0.003), 0, k > 0 ? y0 + w + 0.07 : y0 - 0.075, 0.047);
    });
    m.scope("roof number", () => {
      // the unit's number on the roof's slope over the first door
      const p = DT4_BODY.roof[0]!, q = DT4_BODY.roof[1]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Pt = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
      const text = dt45 ? "211" : "128", w = textWidth(text, 0.17, 0.06);
      m.facets("ink", strokeText(text, -w / 2, 0.015, l - 0.03, 0.17, 0.06, false, 0.042).map((t): Vec3 => {
        const f = t[1] / l;
        return [X(2.75 - s * e * t[0]), p[1] + (q[1] - p[1]) * f + n[1] * 0.004, s * (p[0] + (q[0] - p[0]) * f + n[0] * 0.004)];
      }), [0, n[1], s * n[0]]);
    });
  });
}

/** The low air-conditioning hoods along the crown, their ends sloped, with louvred outlets. */
function roof(m: MeshBuilder, X: At, end: boolean): void {
  m.scope("roof equipment", () => {
    const hoods: Pt[] = end ? [[2.35, 7.1], [7.5, 13.9]] : [[0.9, 6.7], [7.6, 13.4]];
    const C = DT4_BODY.C, T = C + 0.06;
    const low: Ring = [[0.8, C - 0.06], [0.74, C - 0.03], [-0.74, C - 0.03], [-0.8, C - 0.06]], high: Ring = [[0.8, C - 0.06], [0.68, T], [-0.68, T], [-0.8, C - 0.06]];
    for (const h of hoods) {
      const x0 = Math.min(X(h[0]), X(h[1])), x1 = Math.max(X(h[0]), X(h[1])), r = 0.28;
      const ring = (g: Ring): Ring => [g[3]!, g[2]!, g[1]!, g[0]!].map((p): [number, number] => [p[0], p[1]]);
      m.sweep("roofG", "x", ring(low), x0, ring(high), x0 + r); m.sweep("roofG", "x", ring(high), x0 + r, ring(high), x1 - r); m.sweep("roofG", "x", ring(high), x1 - r, ring(low), x1);
      const mid = (x0 + x1) / 2;
      for (const x of [mid - 1.3, mid, mid + 1.3]) block(m, "seamGrey", x - 0.008, x + 0.008, T - 0.004, T + 0.004, -0.66, 0.66);
      for (const x of [mid - 0.65, mid + 0.65]) { m.prism("roofDark", ngon(12, 0.27, 0, x, 0), T - 0.02, T + 0.006); m.prism("seamGrey", ngon(8, 0.08, 0, x, 0), T, T + 0.014); }
    }
  });
}

/** The cases between the bogies, dark and deep, their lids and seams; the frame over the bogies. */
function underfloor(m: MeshBuilder, X: At, trucks: readonly number[]): void {
  const t0 = Math.min(trucks[0]!, trucks[1]!) + 1.95, t1 = Math.max(trucks[0]!, trucks[1]!) - 1.95, B = DT4_BODY.B;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("underfloor", () => {
    // the shares of the length each case takes, its depth, its paint
    const cases: ReadonlyArray<readonly [number, number, number, string]> = [[0, 0.3, 0.33, "caseDark"], [0.315, 0.52, 0.36, "caseGrey"], [0.55, 0.8, 0.33, "caseDark"], [0.815, 1, 0.4, "caseGrey"]];
    const L = t1 - t0;
    for (const s of [1, -1]) for (const q of cases) {
      const a = t0 + L * q[0], b = t0 + L * q[1], z = side(s, 0.35, 1.13), n = Math.max(2, Math.round((b - a) / 0.75));
      cube(q[3], a, b, q[2], B + 0.004, z[0], z[1]);
      const f = side(s, 1.125, 1.142);
      for (let i = 0; i < n; i++) { const w = (b - a) / n; cube(q[3], a + w * i + 0.02, a + w * (i + 1) - 0.02, q[2] + 0.04, B - 0.06, f[0], f[1]); }
      cube("under", a + 0.1, a + 0.16, B - 0.17, B - 0.12, ...side(s, 1.14, 1.155));
    }
    // the main beam and pipes along the middle
    cube("under", t0 - 0.3, t1 + 0.3, 0.62, B + 0.003, -0.3, 0.3);
  });
}

/** All a car carries besides the kit's own body; XB the place of d behind its body's front end. */
export function dt4Fittings(m: MeshBuilder, XB: At, end: boolean, turned: boolean, trucks: readonly number[], dt45: boolean): void {
  const from = end ? JOIN : 0, X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1));
  sides(m, X, e, end, turned, dt45);
  roof(m, X, end);
  underfloor(m, X, trucks.map((d) => d + from));
}

// ---------------------------------------------------------------------------
// the bogies (photo-dt4-103, photo-hamburg-rail-2018-2): a welded frame outside the wheels, arched over
// the axle boxes and dropped between them, on two large rubber springs

export const HALF = 1.15;
export const WHEEL_R = 0.36;

export function bogie(m: MeshBuilder, xc: number): void {
  const N = 18, r = WHEEL_R, ay = r * Math.cos(Math.PI / N), B = DT4_BODY.B;
  for (const k of [-1, 1]) {
    const x = xc + k * HALF;
    m.scope("wheelset", () => {
      const axle = ngon(8, 0.075, 0, x, ay);
      m.sweep("steel", "z", axle, -0.95, axle, 0.95);
      for (const s of [-1, 1]) {
        extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.795));
        extrude(m, "wheelPlate", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.795, 0.812));
      }
    });
  }
  m.scope("frame", () => {
    const hi: readonly Pt[] = [[0, 0.5], [0.42, 0.52], [0.66, 0.79], [HALF + 0.44, 0.81]], lo: readonly Pt[] = [[HALF + 0.44, 0.47], [HALF + 0.27, 0.47], [HALF + 0.2, 0.575], [HALF - 0.22, 0.575], [0.52, 0.2], [0, 0.18]];
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.88, 1.08));
        const x = xc + k * HALF;
        // the axle box between its two rubber springs
        extrude(m, "bogieLight", "z", ngon(10, 0.13, 0, x, ay), side(s, 0.86, 1.13));
        block(m, "bogieLight", x - 0.27, x + 0.27, ay - 0.11, ay - 0.02, ...side(s, 0.9, 1.1));
        for (const j of [-0.2, 0.2]) m.prism("rubberSpring", ngon(8, 0.085, 0, x + j, s * 1.0), ay - 0.02, 0.575, false);
      }
      // the secondary rubber spring under its flat plate, the damper beside it
      const at = (q: number): Ring => ngon(12, q, 0, xc, s * 0.98);
      m.loft("rubberSpring", at(0.26), 0.5, at(0.2), 0.68, false);
      m.loft("rubberSpring", at(0.2), 0.68, at(0.27), B - 0.06, false);
      block(m, "bogieLight", xc - 0.32, xc + 0.32, B - 0.06, B - 0.006, ...side(s, 0.66, 1.2));
      m.rod("damper", [xc + 0.42, 0.42, s * 1.14], [xc + 0.42, B - 0.02, s * 1.14], 0.04, 8);
      // the collector's beam between the axle boxes with its shoe, touching the side rail from below
      block(m, "shoeBeam", xc - 0.55, xc + 0.55, 0.29, 0.37, ...side(s, 1.09, 1.16));
      block(m, "bogieLight", xc - 0.14, xc + 0.14, 0.2, 0.25, ...side(s, 1.1, 1.27));
      block(m, "shoeBeam", xc - 0.05, xc + 0.05, 0.22, 0.3, ...side(s, 1.105, 1.155));
    }
    for (const k of [-1, 1]) for (const s of [-1, 1]) block(m, "bogieLight", xc + k * (HALF + 0.52) - 0.07, xc + k * (HALF + 0.52) + 0.07, 0.24, 0.77, ...side(s, 0.93, 1.12));
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (HALF + 0.36) - 0.05, xc + k * (HALF + 0.36) + 0.05, 0.58, 0.76, -0.88, 0.88);
    block(m, "bogieFrame", xc - 0.3, xc + 0.3, 0.3, 0.49, -0.88, 0.88);
    // the motors lying across between the axles
    for (const k of [-1, 1]) { const c = ngon(10, 0.2, 0, xc + k * (HALF - 0.57), 0.46); m.sweep("caseDark", "z", c, -0.6, c, 0.6); }
  });
}
