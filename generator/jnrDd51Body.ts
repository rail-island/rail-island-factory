// The JNR DD51's superstructure (jnrDd51.ts): the two hoods with their radiator ends, the cab,
// the low cabinets along the running board and the roofs. Everything is drawn for the +X half
// and turned by 180 degrees for the other: the locomotive is point-symmetric, so each cab side
// has its door toward the end on its right hand.
//
// Measured with seven photographs solved together as cameras (assets/jnr-dd51/SOURCES.md), the
// scale set by the 3.80 m cab roof and checked on the 2.2 m and 1.6 m wheelbases.
// Metres, +X toward the hood end "1", +Y up, +Z right, rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { onSide, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { endText, sideText } from "./usHoodKit.ts";
import type { Dd51Livery } from "./jnrDd51.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** The running board's top. */
export const DECK = 1.18;
/** The hood beside the engine, the radiator end, its face and the mesh in its sides. */
export const HOOD = { half: 0.99, x0: 2.03, x1: 6.47 };
export const NOSE = { half: 1.04, x0: 6.47, face: 8.35, meshX0: 6.69, meshX1: 7.95, meshY0: 1.37, meshY1: 2.66 };
/** The white line under the grey; it rises round the lamps and behind the number. */
export const LINE: readonly [number, number] = [2.42, 2.59];
const PLATE: readonly [number, number] = [2.635, 2.795];
/** The sealed-beam lamps' square housings in the face. */
export const LAMP = { z0: 0.498, z1: 0.809, y0: 2.457, y1: 2.762, r: 0.08 };
/** The cabinets on the running board: along the hoods, and narrower doors under the cab. */
export const CABINET = { x1: 5.48, out: 1.385, top: 1.64 };
export const CAB = { half: 2.05, w: 1.34, foot: 1.6, eave: 3.42, top: 3.8 };
/** Windscreens (z from the centre line), their foot resting just over the hood roof. */
export const SCREEN = { z0: 0.272, z1: 1.212, y0: 2.98, y1: 3.456 };
/** The cab side: the two windows at one end, the door at the other (+X on the right side). */
export const CAB_WINDOWS: ReadonlyArray<readonly [number, number]> = [[-1.48, -0.455], [-0.26, 0.49]];
export const WINDOW_Y: readonly [number, number] = [2.755, 3.385];
export const DOOR: readonly [number, number] = [1.01, 1.53];

const lerp = (t: Table, y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1]!, b = t[i]!;
    if (y <= b[0]) return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
  }
  return t[t.length - 1]![1];
};

// the hood roof: how far its skin stands in from the wall, by height
const ROLL: Table = [[DECK, 0], [2.795, 0], [2.86, 0.035], [2.915, 0.11], [2.955, 0.33], [2.975, 0.62]];
// the radiator end's upper edge, rolled back from the face
const BROW: Table = [[DECK, 0], [2.795, 0], [2.86, 0.03], [2.915, 0.09], [2.955, 0.2], [2.975, 0.34]];
// the face in plan: nearly flat over the doors, swept back past the lamps, round at the corners
const PLAN: Table = [[0, 0], [0.47, 0.008], [LAMP.z0, 0.012], [LAMP.z1, 0.072], [0.84, 0.084], [0.92, 0.135], [0.985, 0.205], [1.025, 0.285], [NOSE.half, 0.37]];
// the cab roof's section, walls included
const CAB_IN: Table = [[CAB.foot, 0], [CAB.eave, 0], [3.58, 0.17], [3.69, 0.35], [3.75, 0.675], [CAB.top, 1.1]];

export function hoodSpec(l: Dd51Livery): ShellSpec {
  return {
    heights: ROLL.map((p) => p[0]), xc: (HOOD.x0 + HOOD.x1) / 2, tip: () => (HOOD.x1 - HOOD.x0) / 2,
    hw: (y) => HOOD.half - lerp(ROLL, y), endPlan: (y) => [[0, 0], [HOOD.half - lerp(ROLL, y), 0]],
    side: l.hood, end: l.hood, corner: "end", roof: l.roof, ends: [],
  };
}
export function noseSpec(l: Dd51Livery): ShellSpec {
  const half = (NOSE.face - NOSE.x0) / 2;
  return {
    heights: ROLL.map((p) => p[0]), xc: NOSE.x0 + half, tip: (y) => half - lerp(BROW, y),
    hw: (y) => NOSE.half - lerp(ROLL, y),
    endPlan: (y) => PLAN.map(([z, b]) => [z * (NOSE.half - lerp(ROLL, y)) / NOSE.half, b] as [number, number]),
    side: l.hood, end: l.hood, corner: "end", roof: l.roof, ends: [1],
  };
}
export function cabSpec(l: Dd51Livery): ShellSpec {
  return {
    heights: CAB_IN.map((p) => p[0]), tip: () => CAB.half, hw: (y) => CAB.w - lerp(CAB_IN, y),
    endPlan: (y) => {
      const w = CAB.w - lerp(CAB_IN, y), r = Math.min(0.2, w * 0.5);
      return [[0, 0], [w - r, 0], [w - r * 0.5, r * 0.134], [w - r * 0.134, r * 0.5], [w, r]];
    },
    side: l.cab, end: l.cabEnd, corner: "side", roof: l.roof,
  };
}

// ---------------------------------------------------------------------------
// Small helpers

const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
const decal = (m: MeshBuilder, mat: string, at: Place, n: Vec3, u0: number, u1: number, v0: number, v1: number, d = 0.004): void =>
  surfaceDecal(m, mat, at, n, [rect(Math.min(u0, u1), v0, Math.max(u0, u1), v1)], d);

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** A bent tube through the points, mitred at the bends; its ends stand in the parts they are fixed to, so they are open. */
export function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 5): void {
  let dir = unit(sub(pts[1]!, pts[0]!));
  // two axes square to the first stretch
  const ref: Vec3 = Math.abs(dir[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
  const k = dot(ref, dir);
  const e1 = unit([ref[0] - k * dir[0], ref[1] - k * dir[1], ref[2] - k * dir[2]]);
  const e2: Vec3 = [dir[1] * e1[2] - dir[2] * e1[1], dir[2] * e1[0] - dir[0] * e1[2], dir[0] * e1[1] - dir[1] * e1[0]];
  let ring: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const c = r * Math.cos((i / n) * Math.PI * 2), q = r * Math.sin((i / n) * Math.PI * 2), o = pts[0]!;
    ring.push([o[0] + c * e1[0] + q * e2[0], o[1] + c * e1[1] + q * e2[1], o[2] + c * e1[2] + q * e2[2]]);
  }
  for (let i = 1; i < pts.length; i++) {
    const at = pts[i]!;
    const on: Vec3 = i + 1 < pts.length ? unit(sub(pts[i + 1]!, at)) : dir;
    // the ring runs on along this stretch to the plane halving the bend
    const cut: Vec3 = [dir[0] + on[0], dir[1] + on[1], dir[2] + on[2]];
    const next: Vec3[] = [];
    for (const p of ring) {
      const t = dot(sub(at, p), cut) / dot(dir, cut);
      next.push([p[0] + t * dir[0], p[1] + t * dir[1], p[2] + t * dir[2]]);
    }
    for (let j = 0; j < n; j++) {
      const a = ring[j]!, b = ring[(j + 1) % n]!, c = next[(j + 1) % n]!, d = next[j]!, o = pts[i - 1]!;
      const mid: Vec3 = [(a[0] + b[0]) / 2 - o[0], (a[1] + b[1]) / 2 - o[1], (a[2] + b[2]) / 2 - o[2]];
      const along = dot(mid, dir);
      m.facets(mat, [a, b, c, a, c, d], [mid[0] - along * dir[0], mid[1] - along * dir[1], mid[2] - along * dir[2]]);
    }
    ring = next;
    dir = on;
  }
}

/** A round fitting on a face looking along +X: its barrel and its front, no back. */
export function stub(m: MeshBuilder, mat: string, ring: (r: number) => Ring, x0: number, r0: number, x1: number, r1: number): void {
  const a = ring(r0), b = ring(r1);
  m.sweep(mat, "x", a, x0, b, x1, false);
  const pts: Vec3[] = [];
  for (let i = 2; i < b.length; i++) pts.push([x1, b[0]![1], b[0]![0]], [x1, b[i - 1]![1], b[i - 1]![0]], [x1, b[i]![1], b[i]![0]]);
  m.facets(mat, pts, [1, 0, 0]);
}

/** A window in its rubber, rounded, on a wall. */
function pane(m: MeshBuilder, at: Place, n: Vec3, u0: number, u1: number, v0: number, v1: number, r: number, frame = "rubber"): void {
  const a = Math.min(u0, u1), b = Math.max(u0, u1);
  surfacePanel(m, frame, at, n, roundRect(a, b, v0, v1, r, 3), -0.01, 0.012);
  surfacePanel(m, "glass", at, n, roundRect(a + 0.026, b - 0.026, v0 + 0.026, v1 - 0.026, Math.max(0.01, r - 0.02), 3), -0.01, 0.018);
}

/** A point on the radiator end's face, d proud of it (z across, y up). */
const faceAt: Place = (z, y, d) => {
  const w = (NOSE.half - lerp(ROLL, y)) / NOSE.half;
  return [NOSE.face - lerp(BROW, y) - lerp(PLAN, Math.abs(z) / w) + d, y, z];
};
const noseZ = (k: number, y: number): number => (PLAN[k]![0] * (NOSE.half - lerp(ROLL, y))) / NOSE.half;

/** The paint of the face at (|z|, y): the line steps up round the lamps and runs behind the number. */
function facePaint(l: Dd51Livery, z: number, y: number): string {
  if (y > PLATE[1]) return l.brow;
  if (z < 0.47) return y > PLATE[0] ? l.line : l.body;
  if (y < LINE[0]) return l.body;
  if (z < 0.84 || y < LINE[1]) return l.line;
  return l.brow;
}

// ---------------------------------------------------------------------------
// The hoods

/** One half of the superstructure: the +X hood and the right side and +X end of the cab. */
export function bodyHalf(m: MeshBuilder, l: Dd51Livery): void {
  m.scope("hood", () => hood(m, l));
  m.scope("radiator end", () => nose(m, l));
  m.scope("cabinets", () => cabinets(m, l));
  m.scope("cab", () => cabHalf(m, l));
}

function hood(m: MeshBuilder, l: Dd51Livery): void {
  const hs = hoodSpec(l);
  m.scope("shell", () => shell(m, hs));
  for (const s of [-1, 1]) {
    const at = onSide(hs, s), n: Vec3 = [0, 0, s];
    m.scope(s > 0 ? "right side" : "left side", () => {
      // six louvred doors, two to a pair, and the two at the cab under the intake
      m.scope("doors", () => {
        for (const x of [5.99, 5.57, 5.07, 4.63, 4.18]) decal(m, l.seam, at, n, x - 0.007, x + 0.007, x < CABINET.x1 ? CABINET.top : DECK + 0.02, 2.74);
        for (const x of [3.4, 2.99, 2.59]) decal(m, l.seam, at, n, x - 0.007, x + 0.007, CABINET.top, 2.24);
        for (const x of [5.93, 5.02, 4.13, 2.94]) m.rod(l.seam, [x, 2.0, s * 1.005], [x - 0.02, 1.86, s * 1.02], 0.014, 4);
        for (const x of [5.57, 4.63]) for (const y of [1.78, 2.2]) decal(m, l.seam, at, n, x - 0.03, x + 0.03, y, y + 0.07, 0.008);
      });
      m.scope("louvres", () => {
        for (const xc of [6.205, 5.79, 5.29, 4.88, 4.385, 3.96])
          for (let k = 0; k < 7; k++) {
            const y = 2.325 + k * 0.043;
            decal(m, l.louvre, at, n, xc - 0.1, xc + 0.1, y, y + 0.019, 0.005);
          }
      });
      m.scope("intake", () => {
        surfacePanel(m, l.louvre, at, n, rect(2.245, 2.285, 3.29, 2.705), -0.01, 0.02);
        for (let k = 0; k < 9; k++) {
          const y = 2.3 + k * 0.045;
          decal(m, y > LINE[1] - 0.03 ? l.brow : y > LINE[0] - 0.03 ? l.line : l.body, at, n, 2.26, 3.275, y, y + 0.033, 0.024);
        }
        // the hold-downs over it and the two rungs beside it
        block(m, "ddSlot", 2.3, 3.24, 2.72, 2.745, ...side(s, 0.98, 1.05));
        for (const y of [1.93, 2.26]) pipe(m, l.seam, [[3.6, y, s * 0.985], [3.58, y - 0.02, s * 1.05], [3.42, y - 0.02, s * 1.05], [3.4, y, s * 0.985]], 0.012, 3);
      });
      // the rail along the roof's edge, in two lengths
      m.scope("gutter rail", () => {
        for (const [a, b] of [[2.14, 3.6], [3.76, 6.4]] as const) {
          m.rod(l.gutter, [a, 2.78, s * 1.045], [b, 2.78, s * 1.045], 0.017, 5);
          for (const x of [a + 0.08, (a + b) / 2, b - 0.08]) m.rod(l.gutter, [x, 2.78, s * 1.045], [x, 2.76, s * 0.98], 0.012, 3, false);
        }
      });
      m.scope("lifting eyes", () => { for (const x of [2.35, 3.05, 4.2, 5.6]) eye(m, l, x, s * 0.84); });
    });
  }
  // the hoops over the joints between the hood's covers
  m.scope("hoops", () => {
    for (const x of [3.68, 6.47]) {
      const sec = hoop(x > 6 ? 0.065 : 0.018);
      m.sweep(l.hoop, "x", sec, x - 0.035, sec, x + 0.035);
    }
  });
  m.scope("roof", () => {
    for (const x of [4.6, 5.55]) block(m, l.roofEdge, x - 0.012, x + 0.012, 2.965, 2.985, -0.36, 0.36);
    // the engine cover's filler and breather
    m.prism("ddDark", ngon(10, 0.1, 0, 5.1, 0), 2.97, 3.03);
    m.prism("ddDark", ngon(8, 0.06, 0, 4.1, 0.25), 2.97, 3.05);
  });
}
/** The hood's outline `d` proud of it, a closed section (z, y). */
function hoop(d: number): Ring {
  const half: Ring = ROLL.map(([y, b]): [number, number] => [HOOD.half - b + (y > 2.95 ? 0 : d), y + (y > 2.9 ? Math.min(d, 0.02) : 0)]);
  const left: Ring = [];
  for (let i = half.length - 1; i >= 0; i--) left.push([-half[i]![0], half[i]![1]]);
  return [...half, ...left];
}
/** A lifting eye at the roof's shoulder. */
function eye(m: MeshBuilder, l: Dd51Livery, x: number, z: number): void {
  pipe(m, l.brow, [[x - 0.05, 2.9, z], [x - 0.035, 3.015, z], [x + 0.035, 3.015, z], [x + 0.05, 2.9, z]], 0.013, 3);
}

// ---------------------------------------------------------------------------
// The radiator end

function nose(m: MeshBuilder, l: Dd51Livery): void {
  const ns = noseSpec(l);
  // sides and roof, from the joint with the hood to where the face's corner begins
  m.scope("sides", () => {
    const ys = [DECK, LINE[0], LINE[1], ROLL[1]![0], ROLL[2]![0], ROLL[3]![0], ROLL[4]![0], ROLL[5]![0]];
    const last = PLAN.length - 1;
    for (const s of [-1, 1])
      for (let i = 1; i < ys.length; i++) {
        const [ya, yb] = [ys[i - 1]!, ys[i]!];
        const a = faceAt(s * noseZ(last, ya), ya, 0), b = faceAt(s * noseZ(last, yb), yb, 0);
        quad(m, i === 1 ? l.body : i === 2 ? l.line : i > 4 ? l.roof : l.brow, [NOSE.x0, ya, a[2]], a, b, [NOSE.x0, yb, b[2]], i > 5 ? [0, 1, 0.1 * s] : [0, 0.1, s]);
      }
    const top = ROLL[5]![0], roof: Vec3[] = [];
    for (let k = -last + 1; k <= last; k++) {
      const P = (kk: number): Vec3 => faceAt(Math.sign(kk) * noseZ(Math.abs(kk), top), top, 0);
      const p = P(k - 1), q = P(k);
      roof.push([NOSE.x0, top, p[2]], p, q, [NOSE.x0, top, p[2]], q, [NOSE.x0, top, q[2]]);
    }
    m.facets(l.roof, roof, [0, 1, 0]);
  });
  m.scope("face", () => {
    const ys = [DECK, LINE[0], LAMP.y0, LINE[1], PLATE[0], LAMP.y1, PLATE[1], ROLL[2]![0], ROLL[3]![0], ROLL[4]![0], ROLL[5]![0]];
    for (const s of [-1, 1])
      for (let i = 1; i < ys.length; i++) {
        const [ya, yb] = [ys[i - 1]!, ys[i]!];
        for (let k = 1; k < PLAN.length; k++) {
          if (k === 3 && ya >= LAMP.y0 - 1e-6 && yb <= LAMP.y1 + 1e-6) continue; // the lamp's opening
          const p = (kk: number, y: number): Vec3 => faceAt(s * noseZ(kk, y), y, 0);
          quad(m, facePaint(l, (PLAN[k - 1]![0] + PLAN[k]![0]) / 2, (ya + yb) / 2), p(k - 1, ya), p(k, ya), p(k, yb), p(k - 1, yb), k > 6 ? [0.5, 0.1, s] : [1, 0.1, 0.2 * s]);
        }
      }
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right headlight" : "left headlight", () => headlight(m, l, s));
  m.scope("number", () => endText(m, l.numberMat, l.number, 1, NOSE.face + 0.008, 0, 2.652, 0.13, 0.074, l.number.length > 8 ? 0.018 : 0.03));
  m.scope("doors", () => {
    const n: Vec3 = [1, 0, 0];
    // two leaves on the centre line, 0.77 m wide, each with its hinges and a small louvre at the foot
    for (const z of [-0.384, 0, 0.384]) decal(m, l.seam, faceAt, n, z - 0.006, z + 0.006, DECK + 0.02, 2.56);
    decal(m, l.seam, faceAt, n, -0.384, 0.384, 2.555, 2.567);
    for (const z of [-0.36, -0.165, 0.165, 0.36]) decal(m, l.hinge, faceAt, n, z - 0.018, z + 0.018, 2.25, 2.34, 0.018);
    for (const z of [-0.36, -0.165, 0.165, 0.36]) decal(m, l.hinge, faceAt, n, z - 0.018, z + 0.018, 1.45, 1.54, 0.018);
    pipe(m, l.hinge, [[NOSE.face - 0.01, 1.92, -0.06], [NOSE.face + 0.03, 1.92, -0.06], [NOSE.face + 0.03, 1.83, -0.07], [NOSE.face - 0.01, 1.82, -0.07]], 0.011, 4);
    for (const z of [-0.265, 0.265])
      for (let k = 0; k < 7; k++) {
        decal(m, l.seam, faceAt, n, z - 0.052, z + 0.052, 1.37 + k * 0.038, 1.383 + k * 0.038, 0.006);
        decal(m, l.hinge, faceAt, n, z - 0.055, z + 0.055, 1.383 + k * 0.038, 1.4 + k * 0.038, 0.009);
      }
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right radiator" : "left radiator", () => {
      const at = onSide(ns, s), n: Vec3 = [0, 0, s];
      const { meshX0: a, meshX1: b, meshY0: y0, meshY1: y1 } = NOSE;
      // the wire mesh shows the paint behind it, darkened
      decal(m, l.mesh[0], at, n, a, b, y0, LINE[0], 0.006);
      decal(m, l.mesh[1], at, n, a, b, LINE[0], LINE[1], 0.006);
      decal(m, l.mesh[2], at, n, a, b, LINE[1], y1, 0.006);
m.scope("wires", () => {
        for (let k = 1; k < 16; k++) if (k % 5) decal(m, l.wire, at, n, a + k * 0.082 - 0.004, a + k * 0.082 + 0.004, y0, LINE[0], 0.01);
      });
      m.scope("frame", () => {
        for (const x of [a + 0.42, a + 0.88]) block(m, l.meshBar, x - 0.012, x + 0.012, y0, y1, ...side(s, 1.0, 1.055));
        block(m, l.body, a - 0.06, b + 0.05, y0 - 0.09, y0, ...side(s, 1.0, 1.06));
        for (const x of [a - 0.035, b + 0.025]) block(m, l.body, x - 0.025, x + 0.025, y0, LINE[0], ...side(s, 1.0, 1.052));
      });
      // three round peepholes over the mesh, under the rail
      for (const x of [6.79, 7.34, 7.9]) surfaceDecal(m, "ddSlot", at, n, [ngon(8, 0.032, 0, x, 2.715)], 0.006);
      m.rod(l.gutter, [6.62, 2.78, s * 1.085], [8.0, 2.78, s * 1.085], 0.019, 5);
      for (const x of [6.7, 7.3, 7.92]) m.rod(l.gutter, [x, 2.78, s * 1.085], [x, 2.76, s * 1.03], 0.012, 3, false);
      eye(m, l, 7.82, s * 0.85);
    });
  m.scope("roof", () => {
    // the cooling fan under its grille
    m.prism(l.roof, ngon(16, 0.56, 0, 7.2, 0), 2.965, 2.99);
    m.cap("ddDark", ngon(16, 0.49, 0, 7.2, 0), 2.996);
    for (const z of [-0.3, -0.1, 0.1, 0.3]) {
      const w = Math.sqrt(0.225 - z * z);
      quad(m, l.roof, [7.2 - w, 3.004, z - 0.018], [7.2 + w, 3.004, z - 0.018], [7.2 + w, 3.004, z + 0.018], [7.2 - w, 3.004, z + 0.018], [0, 1, 0]);
    }
    block(m, "ddDark", 6.56, 6.66, 2.97, 3.06, -0.06, 0.06);
  });
  if (l.headboard)
    m.scope("headboard", () => {
      const [disc, rim] = l.headboard!, y = 1.76;
      stub(m, rim, (r) => ngon(18, r, 0, 0, y), 8.44, 0.33, 8.47, 0.33);
      stub(m, disc, (r) => ngon(18, r, 0, 0, y), 8.465, 0.298, 8.478, 0.298);
      // the train's name, each character by its main strokes (u to the reader's right, v up)
      const pts: Vec3[] = [];
      for (const [u0, v0, u1, v1] of NAME) {
        const du = u1 - u0, dv = v1 - v0, k = 0.013 / Math.hypot(du, dv);
        const P = (u: number, v: number): Vec3 => [8.482, y + v, -u];
        const a = P(u0 - dv * k, v0 + du * k), b = P(u1 - dv * k, v1 + du * k), c = P(u1 + dv * k, v1 - du * k), d = P(u0 + dv * k, v0 - du * k);
        pts.push(a, b, c, a, c, d);
      }
      m.facets(rim, pts, [1, 0, 0]);
    });
}
/** "Hokutosei" in its three characters, as strokes [u0, v0, u1, v1]. */
const NAME: ReadonlyArray<readonly [number, number, number, number]> = [
  [-0.2, 0.09, -0.2, -0.09], [-0.25, 0.03, -0.2, 0.03], [-0.25, -0.06, -0.2, -0.03], [-0.14, 0.09, -0.14, -0.07], [-0.14, -0.07, -0.09, -0.07], [-0.14, 0.02, -0.09, 0.05],
  [-0.05, 0.07, -0.01, 0.05], [-0.05, 0.02, -0.01, 0], [-0.07, -0.05, 0.08, -0.02], [0.04, 0.1, 0.04, -0.1],
  [0.13, 0.09, 0.22, 0.09], [0.13, 0.02, 0.22, 0.02], [0.13, 0.09, 0.13, 0.02], [0.22, 0.09, 0.22, 0.02], [0.11, -0.02, 0.24, -0.02], [0.12, -0.055, 0.23, -0.055], [0.1, -0.09, 0.25, -0.09], [0.175, 0.01, 0.175, -0.09],
];

/** A sealed-beam lamp deep in its square housing: the frame round the opening, four walls sloping in, the lamp on the back. */
function headlight(m: MeshBuilder, l: Dd51Livery, s: number): void {
  const yc = 2.61, zc = s * 0.655, back = NOSE.face - 0.15, b = 0.1;
  const out: Vec3[] = [faceAt(s * LAMP.z0, LAMP.y0, 0), faceAt(s * LAMP.z1, LAMP.y0, 0), faceAt(s * LAMP.z1, LAMP.y1, 0), faceAt(s * LAMP.z0, LAMP.y1, 0)];
  const inn: Vec3[] = [[back, yc - b, zc - s * b], [back, yc - b, zc + s * b], [back, yc + b, zc + s * b], [back, yc + b, zc - s * b]];
  m.scope("housing", () => {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const n: Vec3 = i === 0 ? [0.3, 1, 0] : i === 1 ? [0.3, 0, -s] : i === 2 ? [0.3, -1, 0] : [0.3, 0, s];
      quad(m, i === 0 ? "ddHousingLit" : "ddHousing", out[i]!, out[j]!, inn[j]!, inn[i]!, n);
    }
    quad(m, "ddHousing", inn[0]!, inn[1]!, inn[2]!, inn[3]!, [1, 0, 0]);
  });
  m.scope("rim", () => {
    const e = 0.026, n: Vec3 = [1, 0, 0];
    surfaceDecal(m, l.lampRim, faceAt, n, [rectS(s, LAMP.z0 - e, LAMP.z1 + e, LAMP.y1 - 0.004, LAMP.y1 + e)], 0.008);
    surfaceDecal(m, l.lampRim, faceAt, n, [rectS(s, LAMP.z0 - e, LAMP.z1 + e, LAMP.y0 - e, LAMP.y0 + 0.004)], 0.008);
    surfaceDecal(m, l.lampRim, faceAt, n, [rectS(s, LAMP.z0 - e, LAMP.z0 + 0.004, LAMP.y0 + 0.004, LAMP.y1 - 0.004)], 0.008);
    surfaceDecal(m, l.lampRim, faceAt, n, [rectS(s, LAMP.z1 - 0.004, LAMP.z1 + e, LAMP.y0 + 0.004, LAMP.y1 - 0.004)], 0.008);
  });
  m.scope("lamp", () => {
    const ring = (r: number): Ring => ngon(12, r, 0, zc, yc);
    stub(m, "rubber", ring, back - 0.005, LAMP.r + 0.008, back + 0.05, LAMP.r + 0.008);
    stub(m, "lampHead", ring, back + 0.045, LAMP.r, back + 0.075, LAMP.r * 0.8);
  });
}
const rectS = (s: number, a: number, b: number, y0: number, y1: number): Ring => (s > 0 ? rect(a, y0, b, y1) : rect(-b, y0, -a, y1));

// ---------------------------------------------------------------------------
// The cabinets on the running board

function cabinets(m: MeshBuilder, l: Dd51Livery): void {
  const { x1, out, top } = CABINET;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const z0 = HOOD.half - 0.02;
      // along the hood a flat lid, one skin with the lockers under the cab
      // (the left one comes with the turned half)
      if (s > 0) block(m, l.body, -x1, x1, DECK - 0.01, top, z0, out);
      block(m, l.lid, CAB.half, x1 + 0.015, top, top + 0.012, ...side(s, HOOD.half - 0.01, out + 0.015));
      const at: Place = (x, y, d) => [x, y, s * (out + d)], n: Vec3 = [0, 0, s];
      if (l.boxMesh)
        m.scope("mesh panels", () => {
          const w = (x1 - 0.1 - (CAB.half + 0.05)) / 6;
          for (let i = 0; i < 6; i++) {
            const a = CAB.half + 0.08 + i * w;
            decal(m, l.mesh[0], at, n, a, a + w - 0.06, DECK + 0.05, top - 0.05, 0.005);
          }
          const face: Place = (z, y, d) => [x1 + d, y, z];
          decal(m, l.mesh[0], face, [1, 0, 0], s * (z0 + 0.06), s * (out - 0.05), DECK + 0.05, top - 0.06, 0.005);
        });
      else
        m.scope("seams", () => {
          for (const x of [2.45, 3.16, 3.88, 4.32]) decal(m, l.seam, at, n, x - 0.006, x + 0.006, DECK + 0.02, top - 0.02);
          const face: Place = (z, y, d) => [x1 + d, y, z];
          decal(m, l.seam, face, [1, 0, 0], s * 1.15, s * 1.25, 1.3, 1.4, 0.005);
        });
      m.scope("lockers", () => {
        // the turned half draws the rest: this half's stretch runs from the middle to the cab's end
        for (const x of [0.03, 0.43, 0.9, 1.7]) decal(m, l.seam, at, n, x - 0.006, x + 0.006, DECK + 0.02, top - 0.02);
        for (const x of [0.13, 0.33, 0.55, 0.78, 1.82, 1.98]) decal(m, l.hinge, at, n, x - 0.02, x + 0.02, top - 0.1, top - 0.03, 0.014);
      });
      if (s > 0)
        m.scope("step", () => {
          // the foothold and its two grab irons under the door
          surfacePanel(m, "ddSlot", at, n, rect(1.12, DECK + 0.03, 1.38, DECK + 0.13), -0.01, 0.006);
          for (const x of [0.84, 1.6]) pipe(m, l.doorRail, [[x, DECK + 0.05, s * (out - 0.01)], [x, DECK + 0.06, s * (out + 0.05)], [x, top - 0.07, s * (out + 0.05)], [x, top - 0.06, s * (out - 0.01)]], 0.016);
        });
    });
}

// ---------------------------------------------------------------------------
// The cab

/** The cab's right side and its +X end; the shell is drawn whole with the first half. */
function cabHalf(m: MeshBuilder, l: Dd51Livery): void {
  const cs = cabSpec(l);
  const at = onSide(cs, 1), n: Vec3 = [0, 0, 1];
  const [d0, d1] = DOOR;
  m.scope("right side", () => {
    m.scope("windows", () => {
      CAB_WINDOWS.forEach(([a, b], i) => {
        if (i === 1 && l.shutter) {
          // a louvred shutter closes the second window
          surfacePanel(m, l.seam, at, n, rect(a, WINDOW_Y[0], b, WINDOW_Y[1]), -0.01, 0.008);
          for (let k = 0; k < 11; k++) decal(m, l.body, at, n, a + 0.04, b - 0.04, WINDOW_Y[0] + 0.03 + k * 0.054, WINDOW_Y[0] + 0.065 + k * 0.054, 0.018);
          for (const x of [a + 0.02, (a + b) / 2, b - 0.02]) decal(m, l.body, at, n, x - 0.02, x + 0.02, WINDOW_Y[0] + 0.01, WINDOW_Y[1] - 0.01, 0.022);
          return;
        }
        pane(m, at, n, a, b, WINDOW_Y[0], WINDOW_Y[1], 0.05, l.windowRim);
        if (i === 0) decal(m, l.windowRim, at, n, (a + b) / 2 - 0.018, (a + b) / 2 + 0.018, WINDOW_Y[0] + 0.03, WINDOW_Y[1] - 0.03, 0.022);
      });
      block(m, l.body, CAB_WINDOWS[0]![0] - 0.06, CAB_WINDOWS[1]![1] + 0.06, WINDOW_Y[0] - 0.03, WINDOW_Y[0] - 0.01, 1.33, 1.37);
    });
    m.scope("door", () => {
      for (const x of [d0, d1]) decal(m, l.seam, at, n, x - 0.01, x + 0.01, 1.73, 3.36);
      decal(m, l.seam, at, n, d0, d1, 3.35, 3.37);
      pane(m, at, n, 1.1, 1.43, 2.62, 3.27, 0.03);
      for (let k = 0; k < 8; k++) decal(m, l.seam, at, n, 1.3, 1.42, 1.9 + k * 0.057, 1.922 + k * 0.057, 0.006);
      decal(m, "ddDark", at, n, 1.08, 1.13, 2.44, 2.52, 0.008);
      for (const x of [d0 - 0.03, d1 + 0.03]) pipe(m, l.doorRail, [[x, 1.76, 1.33], [x, 1.77, 1.4], [x, 3.03, 1.4], [x, 3.04, 1.33]], 0.018);
    });
    m.scope("louvres", () => {
      for (const a of [-0.58, -0.15])
        for (let k = 0; k < 9; k++) {
          const y = 1.89 + k * 0.057;
          decal(m, l.seam, at, n, a, a + 0.37, y, y + 0.024, 0.005);
        }
    });
    // the number stands where the line stops short of the cab's end
    m.scope("number", () => sideText(m, l.numberSide, l.number, 1, CAB.w + 0.012, -0.9, 2.435, 0.14, l.number.length > 8 ? 0.082 : 0.092, 0.028));
    m.scope("maker's plate", () => surfacePanel(m, l.hinge, at, n, rect(-0.98, 1.94, -0.72, 2.08), -0.01, 0.01));
    m.scope("seams", () => decal(m, l.seam, at, n, -1.8, 1.8, CABINET.top + 0.06, CABINET.top + 0.075));
    m.scope("handrails", () => {
      pipe(m, l.doorRail, [[0.57, 2.66, 1.33], [0.56, 2.66, 1.395], [-1.95, 2.66, 1.395], [-2.1, 2.66, 1.28], [-2.1, 2.66, 1.02], [-2.04, 2.66, 1.01]], 0.016);
      pipe(m, l.doorRail, [[d1 + 0.03, 2.66, 1.395], [1.95, 2.66, 1.395], [2.1, 2.66, 1.28], [2.1, 2.66, 1.02]], 0.016);
    });
  });
  m.scope("end", () => {
    const face: Place = (z, y, d) => [CAB.half + d, y, z], fn: Vec3 = [1, 0, 0];
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right screen" : "left screen", () => {
        pane(m, face, fn, s * SCREEN.z0, s * SCREEN.z1, SCREEN.y0, SCREEN.y1, 0.075);
        if (l.clearView) {
          // the spinning clear-view disc of the snow country
          const q: Vec3[] = [], zc = s * 0.93, yc = 3.21, ri = 0.142, ro = 0.17;
          const ring = ngon(14, 1);
          for (let i = 0; i < 14; i++) {
            const a = ring[i]!, b = ring[(i + 1) % 14]!;
            const P = (p: readonly [number, number], r: number): Vec3 => [CAB.half + 0.022, yc + p[1] * r, zc + p[0] * r];
            q.push(P(a, ri), P(a, ro), P(b, ro), P(a, ri), P(b, ro), P(b, ri));
          }
          m.facets("ddWhite", q, fn);
          stub(m, "ddWhite", (r) => ngon(6, r, 0, zc, yc), CAB.half + 0.01, 0.025, CAB.half + 0.04, 0.025);
          decal(m, "ddWhite", face, fn, zc - 0.007, zc + 0.007, yc, yc + 0.145, 0.026);
        } else {
          m.rod("black", [CAB.half + 0.03, 3.5, s * 0.86], [CAB.half + 0.04, 3.28, s * 1.03], 0.01, 4);
          m.rod("black", [CAB.half + 0.03, 3.5, s * 0.82], [CAB.half + 0.04, 3.28, s * 0.99], 0.008, 4);
          m.rod("black", [CAB.half + 0.032, 3.34, s * 0.96], [CAB.half + 0.032, 3.1, s * 0.96], 0.009, 4);
        }
        // the little ledge under the screen
        if (s > 0) surfacePanel(m, l.seam, face, fn, rect(0.62, 2.79, 0.98, 2.8), -0.01, 0.008);
      });
    m.scope("exhaust column", () => {
      // the silencer's round casing between the screens, from the hood roof to the cab roof
      const ring = (xc: number, r: number): Ring => {
        const q: Ring = [];
        for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 10; q.push([xc + r * Math.cos(a), r * Math.sin(a)]); }
        q.push([CAB.half - 0.04, r], [CAB.half - 0.04, -r]);
        return flip(q);
      };
      m.loft(l.column, ring(2.33, 0.232), 2.95, ring(2.29, 0.222), 3.815);
      m.prism("ddSlot", ngon(12, 0.17, 0, 2.28, 0), 3.81, 3.822);
      m.emit("smoke", [2.28, 3.83, 0], 0.17);
      if (l.duct) {
        block(m, l.column, CAB.half - 0.01, 2.2, 2.96, 3.76, 0.245, 0.33);
        for (const y of [3.05, 3.3, 3.55]) block(m, "ddHousing", CAB.half, 2.206, y, y + 0.02, 0.24, 0.336);
      }
    });
  });
}

/** The cab's walls and its roof, whole. */
export function cabShell(m: MeshBuilder, l: Dd51Livery): void {
  const cs = cabSpec(l);
  m.scope("shell", () => shell(m, cs));
  // the line stops short of the windows' end of each side, where the number stands on the body colour
  for (const s of [-1, 1]) m.scope("number field", () => l.numberField.forEach(([y0, y1, mat]) => decal(m, mat, onSide(cs, s), [0, 0, s], -s * (CAB.half - 0.2), -s * 0.33, y0 - 0.002, y1 + 0.002, 0.004)));
  m.scope("roof", () => cabRoof(m, l));
}

/** The roof skin: a shell following the section, its ends drawn out into a brow that is deepest in the middle. */
function cabRoof(m: MeshBuilder, l: Dd51Livery): void {
  const prof: Table = [[CAB.w + 0.025, 3.41], [1.18, 3.595], [1.0, 3.705], [0.675, 3.768], [0.24, 3.815], [0, 3.818]];
  const brow = [2.04, 2.12, 2.19, 2.27, 2.33, 2.33];
  const pts: Vec3[] = [];
  const pair: Array<[Vec3, Vec3]> = [];
  for (let i = 0; i < prof.length; i++) pair.push([[brow[i]!, prof[i]![1], prof[i]![0]], [brow[i]!, prof[i]![1] - 0.045, prof[i]![0]]]);
  for (let i = prof.length - 2; i >= 0; i--) pair.push([[brow[i]!, prof[i]![1], -prof[i]![0]], [brow[i]!, prof[i]![1] - 0.045, -prof[i]![0]]]);
  const back = (p: Vec3): Vec3 => [-p[0], p[1], p[2]];
  // (back past the rounded corners at the eaves)
  const inner = (p: Vec3): Vec3 => [Math.abs(p[2]) > 0.9 ? CAB.half - 0.24 : CAB.half - 0.01, p[1], p[2]];
  const edge: Vec3[] = [], under: Vec3[] = [], edgeB: Vec3[] = [], underB: Vec3[] = [];
  for (let i = 1; i < pair.length; i++) {
    const [a, au] = pair[i - 1]!, [b, bu] = pair[i]!;
    pts.push(a, b, back(b), a, back(b), back(a));
    edge.push(a, b, bu, a, bu, au);
    edgeB.push(back(a), back(b), back(bu), back(a), back(bu), back(au));
    under.push(au, bu, inner(bu), au, inner(bu), inner(au));
    underB.push(back(au), back(bu), back(inner(bu)), back(au), back(inner(bu)), back(inner(au)));
  }
  m.facets(l.roof, pts, [0, 1, 0]);
  m.facets(l.roofEdge, edge, [1, 0, 0]);
  m.facets(l.roofEdge, edgeB, [-1, 0, 0]);
  m.facets(l.body, under, [0, -1, 0]);
  m.facets(l.body, underB, [0, -1, 0]);
  for (const s of [-1, 1]) {
    const z = s * (CAB.w + 0.025);
    quad(m, l.roofEdge, [-2.04, 3.41, z], [2.04, 3.41, z], [2.04, 3.365, z], [-2.04, 3.365, z], [0, 0, s]);
    quad(m, l.roofEdge, [-2.04, 3.365, z], [2.04, 3.365, z], [2.04, 3.365, s * 1.1], [-2.04, 3.365, s * 1.1], [0, -1, 0]);
    for (const e of [-1, 1]) quad(m, l.roofEdge, [e * 2.04, 3.365, z], [e * 2.04, 3.41, z], [e * 2.04, 3.44, s * 1.1], [e * 2.04, 3.365, s * 1.1], [e, 0, 0]);
    // the ribbed walking strips on the roof's shoulders
    for (const x of [-1.1, 1.1]) m.slab("ddDark", [[x - 0.55, 3.668, s * 1.1], [x + 0.55, 3.668, s * 1.1], [x + 0.55, 3.735, s * 0.99], [x - 0.55, 3.735, s * 0.99]], [0, -0.04, 0]);
  }
}

/** What stands on the cab roof over the +X half. */
export function roofGear(m: MeshBuilder, l: Dd51Livery): void {
  if (l.ventilators) {
    // the low flat-topped covers and the flare tube
    const lo: Ring = [[0.68, -0.46], [0.68, 0.46], [1.8, 0.46], [1.8, -0.46]], hi: Ring = [[0.96, -0.26], [0.96, 0.26], [1.5, 0.26], [1.5, -0.26]];
    m.scope("ventilator", () => m.loft("ddDark", lo, 3.79, hi, 3.985));
    m.scope("flare tube", () => m.prism("ddDark", ngon(8, 0.055, 0, 1.78, 0.62), 3.72, 3.97));
  } else {
    m.scope("roof rack", () => {
      // the small open frame behind the column
      for (const z of [-0.16, 0.1, 0.34]) block(m, "ddDark", 1.74, 1.78, 3.79, 4.0, z - 0.015, z + 0.015);
      block(m, "ddDark", 1.74, 1.78, 3.975, 4.0, -0.145, 0.325);
      block(m, "ddDark", 1.56, 1.74, 3.79, 3.97, 0.32, 0.36);
    });
  }
  m.scope("whistle", () => {
    m.prism("ddDark", ngon(8, 0.035, 0, 1.9, 0.6), 3.74, 3.92);
    m.prism("ddDark", ngon(8, 0.055, 0, 1.9, 0.6), 3.82, 3.86);
    pipe(m, "ddDark", [[1.9, 3.8, 0.62], [1.9, 3.8, 0.86], [1.85, 3.72, 0.92]], 0.012, 4);
  });
  m.scope("horn", () => {
    m.sweep("ddDark", "x", ngon(8, 0.03, 0, -0.47, 3.88), 1.78, ngon(8, 0.06, 0, -0.47, 3.88), 1.98);
    block(m, "ddDark", 1.84, 1.88, 3.77, 3.87, -0.49, -0.45);
  });
}
const flip = (r: Ring): Ring => {
  const out: Ring = [];
  for (let i = r.length - 1; i >= 0; i--) out.push(r[i]!);
  return out;
};
