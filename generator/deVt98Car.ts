// The Uerdingen railbus VT 98 between its two ends (deVt98.ts, deVt98End.ts): the four-leaf folding doors,
// the windows' bright upper lights, the mouldings, louvres and lettering of the sides, the roof, and the
// two wheelsets with the engines between them. Side places from the Kasbachtalbahn photograph's projective
// fit, heights and lettering from 798 752-2 (403 px/m at its first window on a 2.4x crop); the roof from both;
// the underframe from 798 752-2, its hidden side guessed (assets/db-vt98/SOURCES.md).
//
// d is measured behind the front tip; the car is 12.65 m long from tip to tip.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { doorLeaves, LEAF_GAP, openable } from "./doors.ts";
import { extrude } from "./dieselParts.ts";
import { crownPane, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { BLACK_TOP, FOOT, gutterSection, HALF, moulding, STRIP, stripSection, WIN, type Node, type Vt98Unit } from "./deVt98End.ts";

type At = (d: number) => number;
/** From tip to tip. */
export const TIPS = 12.65;
/** The folding door just behind each corner window, its sill and head. */
export const DOOR: Pt = [0.56, 1.435];
export const DOOR_Y: Pt = [0.62, 2.745];
/** Seven windows 1.285 m wide at a 1.375 m pitch between the doors. */
export const WINDOWS: readonly Pt[] = Array.from({ length: 7 }, (_, i): Pt => { const a = (TIPS - 6 * 1.375 - 1.285) / 2 + 1.375 * i; return [a, a + 1.285]; });
/** The transom under the top-hung lights. */
const TRANSOM = 2.505;
/** The axles stand 6.0 m apart on 0.9 m wheels. */
export const AXLES: Pt = [TIPS / 2 - 3, TIPS / 2 + 3];
export const WHEEL = 0.45;
/** The exhaust stacks behind both domes, and how far they rise over the crown. */
export const STACK = { d: 1.8, r: 0.13, h: 0.15 } as const;
const CROWN = 3.28;

const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];
/** A flat rectangle on the upright side s, `proud` off it. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void {
  const z = s * (HALF + proud);
  m.facets(mat, quad([X(d0), y0, z], [X(d1), y0, z], [X(d1), y1, z], [X(d0), y1, z]), [0, 0, s]);
}
/** A box against the side s, standing `proud` off it. */
const raised = (m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth = 0.012): void =>
  block(m, mat, X(d1), X(d0), y0, y1, ...side(s, HALF - depth, HALF + proud));
/** A word on the side, its middle at d. */
function word(m: MeshBuilder, X: At, s: number, text: string, d: number, y: number, h: number, stroke: number, w = h * 0.5, gap = h * 0.17): void {
  const t = strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false, stroke);
  m.facets("white", t.map((p): Vec3 => [X(d) + s * p[0], p[1], s * (HALF + 0.005)]), [0, 0, s]);
}
function rounded(a: number, b: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [], k: ReadonlyArray<readonly [number, number, number]> = [[b - r, y0 + r, -90], [b - r, y1 - r, 0], [a + r, y1 - r, 90], [a + r, y0 + r, 180]];
  for (const c of k) for (let i = 0; i <= 2; i++) { const t = ((c[2] + 45 * i) * Math.PI) / 180; out.push([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]); }
  return out;
}

// ---------------------------------------------------------------------------
// the doors

/** The folding door (the kit's `drawDoor`): two pairs of leaves, each leaf with its narrow round-ended window, a pair folding in against either jamb. */
export function drawVt98Door(m: MeshBuilder, X: At, s: number, d0: number, d1: number, blackFoot: boolean): boolean {
  const y0 = DOOR_Y[0] + 0.02, y1 = DOOR_Y[1] - 0.02, z = HALF - 0.01, k = 0.02;
  m.scope("frame", () => {
    for (const a of [d0, d1 - k]) raised(m, X, s, "rubber", a, a + k, DOOR_Y[0], DOOR_Y[1], 0.003, 0.03);
    for (const y of [DOOR_Y[0], y1]) raised(m, X, s, "rubber", d0 + k, d1 - k, y, y + k, 0.002, 0.03);
  });
  m.scope("sill", () => raised(m, X, s, "sill", d0, d1, DOOR_Y[0] - 0.03, DOOR_Y[0] - 0.002, 0.02, 0.1));
  const a = X(d1 - k - 0.003), b = X(d0 + k + 0.003);
  const leaves = doorLeaves(a, b, s, { kind: "fold", leaves: 4 });
  openable(m, (mm, o) => leaves.forEach((l, j) => mm.moved(l.move(o, s * z), () => {
    mm.scope("leaf", () => {
      const ys = [y0 + 0.002, BLACK_TOP, STRIP[0], STRIP[1], y1 - 0.002], mats = [blackFoot ? "black" : "redDoor", "redDoor", "stripDoor", "redDoor"];
      const face = (mat: string, v0: number, v1: number): void => mm.facets(mat, quad([l.x0, v0, s * z], [l.x1, v0, s * z], [l.x1, v1, s * z], [l.x0, v1, s * z]), [0, 0, s]);
      mats.forEach((mat, r) => face(mat, ys[r]!, ys[r + 1]!));
      // the leaf's body behind its painted face, the rubber at its edges showing in the seams
      block(mm, "rubber", j === 0 ? l.x0 - 0.004 : l.x0, j === 3 ? l.x1 + 0.004 : l.x1 + LEAF_GAP, y0 + 0.003, y1 - 0.003, ...side(s, z - 0.022, z - 0.001));
      const c = (l.x0 + l.x1) / 2, pane = (mat: string, w: number, v0: number, v1: number, proud: number): void => {
        const q = rounded(c - w, c + w, v0, v1, w - 0.001), t: Vec3[] = [];
        for (let n = 1; n + 1 < q.length; n++) for (const g of [0, n, n + 1]) t.push([q[g]![0], q[g]![1], s * (z + proud)]);
        mm.facets(mat, t, [0, 0, s]);
      };
      pane("rubber", 0.064, 1.96, 2.69, 0.002);
      pane("glass", 0.048, 1.976, 2.674, 0.004);
      // at the pairs' meeting edges: a bar on one, a loop handle on the other
      const h = (a0: number, v0: number, a1: number, v1: number): void => mm.rod("handle", [a0, v0, s * (z + 0.02)], [a1, v1, s * (z + 0.02)], 0.009, 4);
      if (j === 1) h(l.x1 - 0.035, 1.62, l.x1 - 0.035, 1.76);
      if (j === 2) { h(l.x0 + 0.03, 1.38, l.x0 + 0.03, 1.53); h(l.x0 + 0.03, 1.53, l.x0 + 0.13, 1.53); h(l.x0 + 0.13, 1.53, l.x0 + 0.13, 1.38); h(l.x0 + 0.13, 1.38, l.x0 + 0.03, 1.38); }
    });
  })));
  return true;
}

// ---------------------------------------------------------------------------
// the sides and the roof

/** The sides' fittings: +Z (the car's right) and -Z (798 752-2's photographed side). */
export function vt98Sides(m: MeshBuilder, X: At, u: Vt98Unit, number: string): void {
  const line = (s: number, d0: number, d1: number): Node[] => [{ x: X(d0), z: s * HALF, nx: 0, nz: s }, { x: X(d1), z: s * HALF, nx: 0, nz: s }];
  for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
    m.scope("gutter", () => moulding(m, line(s, 0.55, TIPS - 0.55), gutterSection()));
    m.scope("waist strip", () => moulding(m, line(s, DOOR[1] + 0.03, TIPS - DOOR[1] - 0.03), stripSection(u.ribbed), true));
    m.scope("upper lights", () => {
      for (const w of WINDOWS) {
        const a = w[0] + 0.03, b = w[1] - 0.03, top = WIN[1] - 0.03, c = (a + b) / 2, t = 0.02, p = 0.0135;
        flat(m, X, s, "frameSilver", a, b, TRANSOM - 0.018, TRANSOM + 0.014, p);
        flat(m, X, s, "frameSilver", a + 0.03, b - 0.03, top - t, top, p);
        for (const e of [[a, a + t], [c - 0.016, c + 0.016], [b - t, b]] as readonly Pt[]) flat(m, X, s, "frameSilver", e[0], e[1], TRANSOM + 0.014, e[0] === c - 0.016 ? top - t : top - 0.03, p);
        // the frame's cut upper corners
        for (const [x0, x1] of [[a, a + 0.03], [b, b - 0.03]] as readonly Pt[]) {
          const z = s * (HALF + p), i = Math.sign(x1 - x0) * t;
          m.facets("frameSilver", quad([X(x0), top - 0.03, z], [X(x0 + i), top - 0.03, z], [X(x1), top - t, z], [X(x1), top, z]), [0, 0, s]);
        }
      }
    });
    // the radiator's louvres under the middle window of the left side
    if (s < 0) m.scope("radiator", () => {
      const a = TIPS / 2 - 0.44, b = TIPS / 2 + 0.44, n = 11, h = 0.4 / n;
      raised(m, X, s, "redDeep", a, b, 1.375, 1.785, 0.004);
      for (const d of [a - 0.005, b - 0.015]) raised(m, X, s, "red", d, d + 0.02, 1.37, 1.79, 0.026, 0.02);
      for (let i = 0; i < n; i++) {
        // each slat slopes out to its lower edge over a dark slot
        const y = 1.38 + h * i, z0 = s * (HALF + 0.007), z1 = s * (HALF + 0.024);
        m.facets("red", quad([X(a + 0.015), y + h, z0], [X(b - 0.015), y + h, z0], [X(b - 0.015), y + 0.013, z1], [X(a + 0.015), y + 0.013, z1]), [0, 0.4, s]);
        m.facets("slot", quad([X(a + 0.015), y + 0.013, z1], [X(b - 0.015), y + 0.013, z1], [X(b - 0.015), y + 0.002, z0], [X(a + 0.015), y + 0.002, z0]), [0, -1, s * 0.5]);
      }
    });
    // the sheets' seam over the sill and the hatches under it
    m.scope("hatches", () => {
      const seam = (d0: number, d1: number, y0: number, y1: number): void => flat(m, X, s, "redDeep", d0, d1, y0, y1, 0.003);
      seam(DOOR[1] + 0.05, TIPS - DOOR[1] - 0.05, 1.005, 1.012);
      if (s < 0) { for (const d of [3.2, 4.05, 4.75, 5.55]) seam(d, d + 0.008, BLACK_TOP, 1.005); return; }
      // the right side's hatches and its one narrow louvre behind them
      for (const [d0, d1, top] of [[4.75, 5.05, 1.0], [6.05, 6.95, 1.06]] as ReadonlyArray<readonly [number, number, number]>) {
        seam(d0, d0 + 0.008, BLACK_TOP, top);
        seam(d1 - 0.008, d1, BLACK_TOP, top);
        if (top > 1.01) seam(d0, d1, top, top + 0.008);
      }
      for (let k = 0; k < 9; k++) flat(m, X, s, "slot", 7.55, 7.75, 0.8 + 0.035 * k, 0.814 + 0.035 * k, 0.004);
    });
    m.scope("class", () => { for (const d of [DOOR[1] + 0.3, TIPS - DOOR[1] - 0.3]) word(m, X, s, "2", d, 1.56, 0.21, 0.034, 0.105); });
    m.scope("number", () => {
      if (!u.ribbed) word(m, X, s, number, TIPS / 2 + 0.04, 0.87, 0.105, 0.019);
      else {
        // the DB's emblem over the number
        const d = s > 0 ? TIPS / 2 : TIPS / 2 - 2.06, w = 0.17, y = 1.42, t = 0.018;
        flat(m, X, s, "white", d - w, d + w, y - 0.12, y - 0.12 + t, 0.005);
        flat(m, X, s, "white", d - w, d + w, y + 0.12 - t, y + 0.12, 0.005);
        for (const e of [d - w, d + w - t]) flat(m, X, s, "white", e, e + t, y - 0.12 + t, y + 0.12 - t, 0.005);
        word(m, X, s, "DB", d, y - 0.065, 0.13, 0.022, 0.1, 0.03);
        word(m, X, s, number, d, 1.16, 0.085, 0.015);
      }
    });
    m.scope("sill lettering", () => {
      // along the black band: the length and the axles' distance by the front door, the small lines further back
      const at = (d: number): number => (s < 0 ? d : TIPS - d);
      word(m, X, s, "14.00 M", at(1.95), 0.69, 0.05, 0.009);
      word(m, X, s, "6.00 M", at(1.95), 0.62, 0.05, 0.009);
      for (const [d, w, y] of [[5.25, 0.14, 0.7], [5.25, 0.12, 0.66], [5.95, 0.13, 0.7], [5.95, 0.15, 0.66], [6.35, 0.1, 0.68], [7.0, 0.34, 0.68], [8.45, 0.26, 0.69], [9.35, 0.24, 0.69]] as ReadonlyArray<readonly [number, number, number]>)
        flat(m, X, s, "white", at(d) - w / 2, at(d) + w / 2, y, y + 0.022, 0.005);
      // the inspection frame ahead of the rear door
      const f = at(10.85);
      flat(m, X, s, "white", f - 0.2, f + 0.2, 0.645, 0.735, 0.004);
      flat(m, X, s, "black", f - 0.188, f + 0.188, 0.657, 0.723, 0.006);
      flat(m, X, s, "white", f - 0.16, f + 0.15, 0.678, 0.702, 0.008);
      flat(m, X, s, "white", at(11.13) - 0.035, at(11.13) + 0.035, 0.65, 0.735, 0.005);
    });
  });
}

/** The roof: louvred vents over the cant (three on the left side, two on the right), seams, caps, and at each end a stack with its horn. */
export function vt98Roof(m: MeshBuilder, b: SliceBody, X: At, join: number): void {
  const B = (d: number): number => X(d + join);
  m.scope("vents", () => {
    for (const s of [1, -1]) for (const d of s > 0 ? [3.72, 8.35] : [3.72, 6.35, 8.35]) {
      crownPane(m, b, B, s, "redDeep", [d - join, d + 0.6 - join], [1.165, 1.4], 0.006);
      for (let k = 0; k < 5; k++) crownPane(m, b, B, s, "slot", [d + 0.04 - join, d + 0.56 - join], [1.19 + k * 0.042, 1.205 + k * 0.042], 0.011);
    }
    for (const s of [1, -1]) crownPane(m, b, B, s, "slot", [1.62 - join, 1.78 - join], [1.23, 1.34], 0.008);
  });
  // the raised sheets along the crown between the domes
  m.scope("seams", () => { for (const s of [1, -1]) for (const z of [0.2, 0.56, 0.92]) crownPane(m, b, B, s, "roofSeam", [1.5 - join, TIPS - 1.5 - join], [z, z + 0.022], 0.01); });
  m.scope("caps", () => {
    for (const d of [2.35, 4.6, TIPS - 4.6, TIPS - 2.35]) { const q = (r: number): Ring => ngon(10, r, 0, X(d), 0); m.loft("stack", q(0.17), CROWN - 0.03, q(0.16), CROWN + 0.03); m.loft("stack", q(0.16), CROWN + 0.03, q(0.09), CROWN + 0.055); }
    m.rod("stack", [X(3.1), CROWN - 0.04, 0.3], [X(3.1), CROWN + 0.16, 0.3], 0.024, 6);
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front stack" : "rear stack", () => {
    const x = X(e > 0 ? STACK.d : TIPS - STACK.d), ring = ngon(12, STACK.r, 0, x, 0), top = CROWN + STACK.h;
    m.prism("stack", ring, CROWN - 0.04, top);
    m.prism("exhaust", ngon(10, STACK.r - 0.035, 0, x, 0), top - 0.01, top + 0.004);
    m.emit("smoke", [x, top, 0], 0.09);
    // the horn on the stack's front, its mouth toward the end
    const y = CROWN + 0.085;
    m.sweep("horn", "x", ngon(10, 0.04, 0, 0, y), x + e * 0.1, ngon(10, 0.078, 0, 0, y), x + e * 0.25);
    m.sweep("slot", "x", ngon(8, 0.055, 0, 0, y), x + e * 0.24, ngon(8, 0.06, 0, 0, y), x + e * 0.253);
  });
}

// ---------------------------------------------------------------------------
// the running gear

/** One wheelset at xc in its horn guides, on leaf springs slung under the axle boxes, with its brake rigging. */
export function drawVt98Axle(m: MeshBuilder, xc: number): void {
  const n = 18, ay = WHEEL * Math.cos(Math.PI / n);
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.08, 0, xc, ay);
    m.sweep("steel", "z", axle, -0.84, axle, 0.84, false);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(n, WHEEL, 0, xc, ay), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(14, WHEEL * 0.84, 0, xc, ay), side(s, 0.8, 0.82));
      extrude(m, "gear", "z", ngon(8, 0.13, Math.PI / 8, xc, ay), side(s, 0.82, 1.06));
      extrude(m, "gearLight", "z", ngon(8, 0.09, Math.PI / 8, xc, ay), side(s, 1.06, 1.09));
    }
  });
  const cut = (mat: string, s: number, q: readonly Pt[], z0: number, z1: number): void => extrude(m, mat, "z", q.map((p): Pt => [xc + p[0], p[1]]), side(s, z0, z1));
  m.scope("horn guides", () => {
    for (const s of [-1, 1]) {
      // the plate's two legs and the tie across their feet
      for (const k of [-1, 1]) cut("gear", s, [[k * 0.16, 0.25], [k * 0.27, 0.25], [k * 0.44, 0.63], [k * 0.16, 0.63]], 0.9, 0.95);
      cut("gear", s, [[-0.3, 0.215], [0.3, 0.215], [0.3, 0.252], [-0.3, 0.252]], 0.895, 0.955);
    }
  });
  m.scope("springs", () => {
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const h = 0.6 - 0.16 * k, y = 0.262 - 0.03 * k;
        for (const e of [-1, 1]) cut(k % 2 ? "gearLight" : "gear", s, [[0, y], [e * h, y + 0.11 * (h / 0.6) ** 2], [e * h, y + 0.022 + 0.11 * (h / 0.6) ** 2], [0, y + 0.024]], 0.97, 1.06);
      }
      cut("gearLight", s, [[-0.055, 0.15], [0.055, 0.15], [0.055, 0.31], [-0.055, 0.31]], 0.96, 1.075);
      // the links from the spring's ends up to the frame
      for (const e of [-1, 1]) m.rod("gear", [xc + e * 0.585, 0.38, s * 1.015], [xc + e * 0.63, 0.6, s * 1.015], 0.022, 5);
    }
  });
  m.scope("brakes", () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      cut("gearLight", s, [[e * 0.462, 0.3], [e * 0.52, 0.3], [e * 0.52, 0.56], [e * 0.43, 0.56]], 0.68, 0.785);
      m.rod("gear", [xc + e * 0.53, 0.25, s * 0.73], [xc + e * 0.5, 0.61, s * 0.73], 0.022, 5);
    }
    for (const e of [-1, 1]) m.rod("gear", [xc + e * 0.53, 0.27, -0.76], [xc + e * 0.53, 0.27, 0.76], 0.024, 5);
  });
  // the axle drive in its casing
  m.scope("axle drive", () => { extrude(m, "under", "z", ngon(8, 0.21, Math.PI / 8, xc, ay), [-0.22, 0.2]); });
}

/** Under the floor: an engine with its gearbox and shaft toward each axle, tanks, boxes and pipes. */
export function vt98Underfloor(m: MeshBuilder, X: At): void {
  const top = FOOT + 0.02;
  for (const e of [1, -1]) m.scope(e > 0 ? "front engine" : "rear engine", () => {
    // drawn for the front half; the rear half is the same turned round
    const at = (d: number): number => X(e > 0 ? d : TIPS - d);
    const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void =>
      block(m, mat, Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), y0, y1, Math.min(e * z0, e * z1), Math.max(e * z0, e * z1));
    const tank = (mat: string, d0: number, d1: number, y: number, z: number, r: number): void => {
      const q = ngon(10, r, 0, e * z, y), p = ngon(10, r * 0.75, 0, e * z, y), [a, b] = [Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1))];
      m.sweep(mat, "x", p, a, q, a + 0.05);
      m.sweep(mat, "x", q, a + 0.05, q, b - 0.05, false);
      m.sweep(mat, "x", q, b - 0.05, p, b);
    };
    // the crankcase and the ribbed sump hanging under it
    box("under", 4.75, 6.05, 0.306, top, -0.75, 0.55);
    const sump: Ring = [[-e * 0.95, 0.3], [-e * 0.15, 0.3], [-e * 0.2, 0.13], [-e * 0.9, 0.13]];
    m.sweep("gearLight", "x", sump, Math.min(at(5.0), at(5.9)), sump, Math.max(at(5.0), at(5.9)));
    for (let k = 0; k < 7; k++) box("under", 5.06 + k * 0.12, 5.085 + k * 0.12, 0.14, 0.305, -0.965, -0.3);
    box("gear", 4.96, 5.94, 0.3, 0.335, -0.99, -0.1);
    for (const d of [5.1, 5.8]) box("gear", d - 0.03, d + 0.03, 0.33, top, -0.93, -0.87);
    // the gearbox, its pan and the shaft to the axle
    box("under", 4.1, 4.76, 0.31, top, -0.42, 0.3);
    m.sweep("gearLight", "z", [[at(4.25), 0.3], [at(4.85), 0.34], [at(4.8), 0.2], [at(4.4), 0.19]], -0.5, [[at(4.25), 0.3], [at(4.85), 0.34], [at(4.8), 0.2], [at(4.4), 0.19]], 0.1);
    m.rod("steel", [at(4.12), 0.44, -e * 0.05], [at(AXLES[0] + 0.15), 0.44, 0], 0.045, 6);
    // the two bright tanks behind the wheels, on one side; a box on the other
    tank("tank", 1.55, 2.4, 0.43, 0.98, 0.135);
    tank("tank", 1.1, 1.46, 0.45, 1.02, 0.1);
    box("gear", 1.75, 1.82, 0.28, top, 0.84, 1.125);
    box("gear", 2.18, 2.25, 0.28, top, 0.84, 1.125);
    box("under", 1.55, 2.45, 0.36, top, -1.15, -0.5);
    // the battery box beside the engine
    box("gear", 4.45, 5.75, 0.3, top, 0.72, 1.2);
    for (const d of [4.5, 5.13]) box("gearLight", d, d + 0.57, 0.34, 0.54, 1.19, 1.212);
    m.rod("gear", [at(2.6), 0.5, e * 1.12], [at(6.3), 0.5, e * 1.16], 0.018, 5);
    m.rod("gear", [at(3.9), 0.49, -e * 1.14], [at(6.3), 0.47, -e * 1.14], 0.02, 5);
  });
  m.scope("frames", () => {
    for (const s of [-1, 1]) block(m, "under", X(TIPS - 1.0), X(1.0), 0.47, top + 0.005, ...side(s, 0.56, 0.63));
    for (const d of [2.55, TIPS / 2 - 0.1, TIPS - 2.55]) block(m, "under", X(d + 0.08), X(d), 0.44, top + 0.01, -1.1, 1.1);
  });
}
