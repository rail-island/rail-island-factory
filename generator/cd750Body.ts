// The carbody of the T 478.3 / T 478.4 "Brejlovec" (CD 750 / 753 / 754, and the CD Cargo
// 753.7 rebuilt from it): the shell, the cab's wrap-around windscreen frame -- the
// "spectacles" the type is named after --, the headlamp over it, the cab sides, the ribbed
// machine room with its portholes and tall louvres, and the raised hood over the engine.
// The running gear and the buffer beams are cd750Under.ts's, the liveries of the 750, 753
// and 754 cd750.ts's, the 753.7 is put together in cdCargo7537.ts.
//
// Measured on photographs (assets/cd-750/SOURCES.md): four cameras (750 330, 753 762,
// 754 016 and the square-on 753 759) and one cab were solved together from about eighty
// points, to 1.4 - 2.8 px rms. Metres, X = 0 between the pivots, cab 1 at -X; both cabs alike.
// `s` in comments is the distance from cab 1's end of the 15.3 m body, X = s - 7.65.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { bandAt, emblem } from "./cd163.ts";
import { DIESEL_PALETTE, along, lerpTable, paint, rect, roundRect, sideHandrail, type Band, type Wall } from "./dieselParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** A patch of paint on the machine room's side in (X, y), convex: the 750 liveries' yellow sweep. */
export interface Zone {
  mat: string;
  pts: Ring;
}

/** How a Brejlovec is painted and which class it is. */
export interface BrejlovecLivery {
  title: string;
  /** The vlakosimdb directory under db/train/loco/diesel the livery was first read from. */
  source?: string;
  /** The reference photograph the paint is read from (assets/cd-750/). */
  photo?: string;
  body: "brejlovec";
  /** 750 and 753: one exhaust box, flush fans; 754: two stacks and two fan domes. */
  cls: "750" | "753" | "754";
  number: string;
  numberSource: string;
  palette: Record<string, MaterialSpec>;
  /** Paint by height, 1.65 m to 3.5 m: the ends, the cabs' sides and the machine room's. */
  face: readonly Band[];
  cab: readonly Band[];
  side: readonly Band[];
  /** The cabs' roofs, the machine room's roof, the hood. */
  dome: string;
  roof: string;
  hood: string;
  /** The windscreen's frame, the paint inside it round the panes, the front of the lamp's fairing. */
  screen: string;
  field: string;
  fairing: string;
  frame: string;
  plough: string;
  ploughStripes?: string;
  /** The plough's foot strip, in one piece or in two either side of the coupling. */
  ploughFoot?: string;
  ploughFootSplit?: boolean;
  /** The yellow sweep of the 750s: low along the cabs, high along the machine room. */
  sweep?: string;
  /** The louvres by cab 2: open slats or closed shutters. */
  shutters: "open" | "shut";
  /** The CD emblem on the noses and the sides (none before it was applied), its paint on the noses where it differs, and the plain panel it sits on. */
  emblem?: string;
  noseEmblem?: string;
  /** The red lamps outside the clear ones (photographs; the native drawings where a photograph does not show it). */
  redOutside?: boolean;
  emblemPanel?: string;
  /** The plates' paint and figures; `sidePlate` false where the photographs show none. */
  plate: string;
  plateInk: string;
  sidePlate?: boolean;
  /** Bogies, tank and reservoirs; the light edge along the bogie frames' lower side. */
  gear: string;
  tank: string;
  bogieEdge?: string;
  /** Light strips on the buffer heads' upright edges. */
  bufferEdge?: string;
  /** The cabs' handrails (default: bright). */
  rails?: string;
  /** The round CKD badge on the cab doors. */
  badge?: string;
  /** The line along the machine room's gutter (default: the roof's paint). */
  gutter?: string;
  /** Lettering in white on the frame, side -Z and +Z. */
  frameText?: string;
  /** The operator's name after the side's emblem: capitals h high, the baseline at v. */
  wordmark?: { text: string; mat: string; h: number; v: number };
}

/** Materials every Brejlovec shares; a livery adds its paints. */
export const BREJLOVEC_PALETTE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  rim: paint("#c4c8ca", 0.4),
  seam: paint("#2a2c2e", 0.8),
  gearDark: paint("#46484a", 0.8),
  tankDark: paint("#54575a", 0.75),
  airTank: paint("#6d7173", 0.6),
};

// ---------------------------------------------------------------------------
// Measurements

/** Half the body's width, the heights of its foot, of the step under the cab's upper part, of the cab's and the machine room's eaves. */
export const HALF_WIDTH = 1.475;
const FOOT = 1.65;
export const PAINT_EDGE = 2.7;
const STEP: readonly [number, number] = [2.66, 2.72];
const EAVE = 3.5;
/** The seam between a cab and the machine room. */
export const JOINT = 5.77;

/** The cab's plan (z, X) at the foot, under the step and above it: the lower nose's big corners against the square upper cab. */
const PLAN_TOP: Ring = [[0, 7.64], [0.5, 7.6], [0.95, 7.54], [1.15, 7.485], [1.3, 7.4], [1.4, 7.29], [1.455, 7.16], [1.475, 7.02]];
const PLAN_FOOT: Ring = [[0, 7.54], [0.5, 7.5], [0.95, 7.44], [1.15, 7.385], [1.3, 7.31], [1.4, 7.22], [1.455, 7.12], [1.475, 7.02]];
const PLAN_UPPER: Ring = [[0, 7.71], [0.5, 7.66], [0.95, 7.62], [1.25, 7.59], [1.36, 7.575], [1.42, 7.56], [1.46, 7.53], [1.475, 7.49]];
/** The roof's section at the same z: over the machine room, and at the brow behind the windscreen's frame. */
const ARCH = [4.16, 4.115, 3.985, 3.83, 3.74, 3.66, 3.58, EAVE];
const BROW = [3.73, 3.72, 3.69, 3.65, 3.61, 3.57, 3.53, EAVE];

/** The six portholes of each side: 0.47 m across their rings, a 1.464 m pitch. */
const PORTHOLES: readonly number[] = [-4.98, -3.516, -2.052, -0.588, 0.876, 2.34];
const PORTHOLE_Y = 2.98;
const PORTHOLE_R = 0.235;
/** The louvre's two panels by cab 2. */
export const LOUVRES: ReadonlyArray<readonly [number, number]> = [[3.13, 4.17], [4.27, 5.3]];
/** The hood over the engine, and its flat top. */
export const HOOD: readonly [number, number] = [-2.78, 3.03];
export const HOOD_TOP = 4.29;

/** The windscreen frame's front in plan: two flat halves meeting in a slight V. */
const frontX = (u: number): number => 7.8 - 0.115 * Math.max(0, Math.abs(u) - 0.04);
const SCREEN = { hw: 1.375, y0: 2.76, corner: 3.665, centre: 3.735, bar: 0.078 };

const WALL: Wall = { half: () => HALF_WIDTH, breaks: [] };

/** Triangles turned to face away from the body's axis. */
function skin(m: MeshBuilder, mat: string, pts: Vec3[]): void {
  for (let i = 0; i + 2 < pts.length; i += 3) {
    const a = pts[i]!, b = pts[i + 1]!, c = pts[i + 2]!;
    const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3;
    m.facets(mat, [a, b, c], [x - Math.max(-5.5, Math.min(5.5, x)), y - 2.6, z]);
  }
}

export const quadTris = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];

// ---------------------------------------------------------------------------
// The shell

/** The nose's half plan at height y. */
function planAt(y: number): Ring {
  const mix = (p: Ring, q: Ring, t: number): Ring => p.map((a, i): [number, number] => [a[0] + (q[i]![0] - a[0]) * t, a[1] + (q[i]![1] - a[1]) * t]);
  if (y <= STEP[0]) return mix(PLAN_FOOT, PLAN_TOP, (y - FOOT) / (STEP[0] - FOOT));
  if (y <= STEP[1]) return mix(PLAN_TOP, PLAN_UPPER, (y - STEP[0]) / (STEP[1] - STEP[0]));
  return PLAN_UPPER;
}

/** The nose's X at z and height y, below the step. */
export function noseX(z: number, y: number): number {
  return lerpTable(planAt(y), Math.abs(z));
}

export interface ShellPaint {
  face: readonly Band[];
  cab: readonly Band[];
  side: readonly Band[];
  dome: string;
  roof: string;
}

/** The walls from the frame's top to the eaves, one leaf per region and band. */
export function shell(m: MeshBuilder, l: ShellPaint): void {
  const cuts = (bands: readonly Band[]): number[] => {
    const ys = [FOOT, STEP[0], STEP[1], EAVE];
    for (const [a, b] of bands) for (const y of [a, b]) if (y > FOOT + 1e-6 && y < EAVE - 1e-6 && !ys.some((h) => Math.abs(h - y) < 1e-6)) ys.push(y);
    return ys.sort((a, b) => a - b);
  };
  const bandIndex = (bands: readonly Band[], y: number): number => {
    const i = bands.findIndex(([a, b]) => y >= a && y < b);
    return i >= 0 ? i : y < bands[0]![0] ? 0 : bands.length - 1;
  };
  const each = (bands: readonly Band[], ys: readonly number[], draw: (y0: number, y1: number) => Vec3[]) => {
    bands.forEach((band, k) => {
      const pts: Vec3[] = [];
      for (let i = 1; i < ys.length; i++) if (bandIndex(bands, (ys[i - 1]! + ys[i]!) / 2) === k) pts.push(...draw(ys[i - 1]!, ys[i]!));
      if (pts.length) m.scope(`band ${k}`, () => skin(m, band[2], pts));
    });
  };
  for (const e of [1, -1])
    m.scope(e > 0 ? "front" : "rear", () =>
      each(l.face, cuts(l.face), (y0, y1) => {
        const lo = planAt(y0), hi = planAt(y1);
        const out: Vec3[] = [];
        for (const s of [1, -1])
          for (let i = 1; i < lo.length; i++)
            out.push(...quadTris([e * lo[i - 1]![1], y0, s * lo[i - 1]![0]], [e * lo[i]![1], y0, s * lo[i]![0]], [e * hi[i]![1], y1, s * hi[i]![0]], [e * hi[i - 1]![1], y1, s * hi[i - 1]![0]]));
        return out;
      }));
  for (const s of [1, -1]) {
    const z = s * HALF_WIDTH;
    m.scope(s > 0 ? "side right" : "side left", () =>
      each(l.side, [FOOT, ...l.side.map((b) => b[1]).filter((y) => y < EAVE - 1e-6), EAVE], (y0, y1) => quadTris([-JOINT, y0, z], [JOINT, y0, z], [JOINT, y1, z], [-JOINT, y1, z])));
    m.scope(s > 0 ? "cab right" : "cab left", () =>
      each(l.cab, cuts(l.cab), (y0, y1) => {
        const a = planAt(y0)[7]![1], b = planAt(y1)[7]![1];
        return [...quadTris([JOINT, y0, z], [a, y0, z], [b, y1, z], [JOINT, y1, z]), ...quadTris([-JOINT, y0, z], [-a, y0, z], [-b, y1, z], [-JOINT, y1, z])];
      }));
  }
  m.scope("roof", () => {
    const strip = (at: (i: number, t: number) => Vec3, ts: readonly number[]): Vec3[] => {
      const out: Vec3[] = [];
      for (let k = 1; k < ts.length; k++) for (let i = 1; i < ARCH.length; i++) out.push(...quadTris(at(i - 1, ts[k - 1]!), at(i, ts[k - 1]!), at(i, ts[k]!), at(i - 1, ts[k]!)));
      return out;
    };
    m.scope("machine room", () => {
      for (const s of [1, -1]) skin(m, l.roof, strip((i, t) => [t, ARCH[i]!, s * PLAN_UPPER[i]![0]], [-JOINT, JOINT]));
    });
    for (const e of [1, -1])
      m.scope(e > 0 ? "front dome" : "rear dome", () => {
        for (const s of [1, -1]) {
          const at = (i: number, t: number): Vec3 => [e * (JOINT + (PLAN_UPPER[i]![1] - JOINT) * t), ARCH[i]! + (BROW[i]! - ARCH[i]!) * Math.pow(t, 1.3), s * PLAN_UPPER[i]![0]];
          skin(m, l.dome, strip(at, [0, 0.35, 0.7, 1]));
          // the brow's edge down to the eave, behind the windscreen's frame
          const edge: Vec3[] = [];
          for (let i = 1; i < BROW.length; i++) {
            const [z0, x0] = PLAN_UPPER[i - 1]!, [z1, x1] = PLAN_UPPER[i]!;
            edge.push(...quadTris([e * x0, EAVE, s * z0], [e * x1, EAVE, s * z1], [e * x1, BROW[i]!, s * z1], [e * x0, BROW[i - 1]!, s * z0]));
          }
          skin(m, l.dome, edge);
        }
      });
    // the raised seams over the roof at the cab joints
    m.scope("joints", () => {
      for (const e of [1, -1]) archBand(m, "seam", e * JOINT - 0.02, e * JOINT + 0.02, 0.012, FOOT);
    });
  });
}

/** A band standing `d` proud of the roof's section from side to side, its ends run down the walls to `foot`. */
function archBand(m: MeshBuilder, mat: string, x0: number, x1: number, d: number, foot = EAVE): void {
  const half: Vec3[] = ARCH.map((y, i): Vec3 => {
    const z = PLAN_UPPER[i]![0];
    const n = i === 0 ? 0 : Math.min(1, i / 5);
    return [0, y + d * (1 - 0.6 * n), z + d * n];
  });
  half.push([0, foot, HALF_WIDTH + d]);
  for (const s of [1, -1])
    for (let i = 1; i < half.length; i++) {
      const p = half[i - 1]!, q = half[i]!;
      const at = (x: number, v: Vec3, k: number): Vec3 => [x, v[1] - k * 0.05, s * (v[2] - (i > 4 ? k * 0.03 : 0))];
      skin(m, mat, quadTris(at(x0, p, 0), at(x1, p, 0), at(x1, q, 0), at(x0, q, 0)));
      m.facets(mat, quadTris(at(x0, p, 0), at(x0, q, 0), at(x0, q, 1), at(x0, p, 1)), [-1, 0, 0]);
      m.facets(mat, quadTris(at(x1, p, 0), at(x1, q, 0), at(x1, q, 1), at(x1, p, 1)), [1, 0, 0]);
    }
}

// ---------------------------------------------------------------------------
// The hood over the engine

/** The hood: a long side louvre with three dark slots under a slanted lid with a flat top, a rim round the roof at either end. */
export function hood(m: MeshBuilder, mat: string, rimMat: string): void {
  const [x0, x1] = HOOD;
  const zs = 1.49;
  m.scope("hatch", () => {
    // the upright sides: the louvre's box, 3.42 - 3.78 m
    for (const s of [1, -1]) {
      m.facets(mat, quadTris([x0, 3.42, s * zs], [x1, 3.42, s * zs], [x1, 3.8, s * zs], [x0, 3.8, s * zs]), [0, 0, s]);
      m.facets(mat, quadTris([x0, 3.42, s * zs], [x1, 3.42, s * zs], [x1, 3.42, s * 1.4], [x0, 3.42, s * 1.4]), [0, -1, 0]);
      for (const [x, n] of [[x0, -1], [x1, 1]] as const) m.facets(mat, quadTris([x, 3.42, s * zs], [x, 3.8, s * zs], [x, 3.8, s * 1.3], [x, 3.42, s * 1.3]), [n, 0, 0]);
      m.facets(mat, quadTris([x0, 3.8, s * zs], [x1, 3.8, s * zs], [x1, 3.8, s * 1.42], [x0, 3.8, s * 1.42]), [0, 1, 0]);
    }
    // the lid
    const lo: Ring = [[x0 + 0.06, -1.42], [x1 - 0.06, -1.42], [x1 - 0.06, 1.42], [x0 + 0.06, 1.42]];
    const hi: Ring = [[x0 + 0.16, -0.95], [x1 - 0.16, -0.95], [x1 - 0.16, 0.95], [x0 + 0.16, 0.95]];
    for (let i = 0; i < 4; i++) {
      const p = lo[i]!, q = lo[(i + 1) % 4]!, r = hi[(i + 1) % 4]!, t = hi[i]!;
      skin(m, mat, quadTris([p[0], 3.8, p[1]], [q[0], 3.8, q[1]], [r[0], HOOD_TOP - 0.03, r[1]], [t[0], HOOD_TOP - 0.03, t[1]]));
    }
    // the flat top's plates stand a little over the slope
    m.sweep(mat, "x", [[-0.99, HOOD_TOP - 0.03], [0.99, HOOD_TOP - 0.03], [0.99, HOOD_TOP], [-0.99, HOOD_TOP]], x0 + 0.13, [[-0.99, HOOD_TOP - 0.03], [0.99, HOOD_TOP - 0.03], [0.99, HOOD_TOP], [-0.99, HOOD_TOP]], x1 - 0.13);
  });
  m.scope("hood louvres", () => {
    for (const s of [1, -1]) {
      const slot: Vec3[] = [], slat: Vec3[] = [];
      for (let i = 0; i < 3; i++) {
        const y = 3.47 + i * 0.1;
        slot.push(...quadTris([x0 + 0.1, y, s * (zs + 0.004)], [x1 - 0.1, y, s * (zs + 0.004)], [x1 - 0.1, y + 0.07, s * (zs + 0.004)], [x0 + 0.1, y + 0.07, s * (zs + 0.004)]));
        // the slat under each slot leans out
        slat.push(...quadTris([x0 + 0.1, y - 0.03, s * (zs + 0.004)], [x1 - 0.1, y - 0.03, s * (zs + 0.004)], [x1 - 0.1, y + 0.002, s * (zs + 0.03)], [x0 + 0.1, y + 0.002, s * (zs + 0.03)]));
      }
      m.facets("louvre", slot, [0, 0, s]);
      m.facets(mat, slat, [0, 0, s]);
    }
  });
  m.scope("hood rims", () => {
    archBand(m, rimMat, x0 - 0.07, x0, 0.035);
    archBand(m, rimMat, x1, x1 + 0.07, 0.035);
  });
}

// ---------------------------------------------------------------------------
// The cab's front

type UV = [number, number];
/** A closed outline of the windscreen's frame inset by `d`: u to the viewer's right, the same point count for every inset. */
function screenOutline(d: number): UV[] {
  const hw = SCREEN.hw - d, y0 = SCREEN.y0 + d, r = 0.17 - 0.75 * d;
  const top = (u: number): number => SCREEN.corner - d + (SCREEN.centre - SCREEN.corner) * (1 - Math.min(1, (u / 1.2) * (u / 1.2)));
  const out: UV[] = [];
  for (const u of [-0.6, 0, 0.6]) out.push([u, y0]);
  for (let i = 0; i <= 3; i++) {
    const a = -Math.PI / 2 + (Math.PI / 2) * (i / 3);
    out.push([hw - r + r * Math.cos(a), y0 + r + r * Math.sin(a)]);
  }
  for (let i = 0; i <= 3; i++) {
    const a = (Math.PI / 2) * (i / 3);
    out.push([hw - r + r * Math.cos(a), SCREEN.corner - d - r + r * Math.sin(a)]);
  }
  for (const u of [0.85, 0.5, 0, -0.5, -0.85]) out.push([u, top(u)]);
  for (let i = 0; i <= 3; i++) {
    const a = Math.PI / 2 + (Math.PI / 2) * (i / 3);
    out.push([-hw + r + r * Math.cos(a), SCREEN.corner - d - r + r * Math.sin(a)]);
  }
  for (let i = 0; i <= 3; i++) {
    const a = Math.PI + (Math.PI / 2) * (i / 3);
    out.push([-hw + r + r * Math.cos(a), y0 + r + r * Math.sin(a)]);
  }
  return out;
}

/** A pane's outline inset by `d`: side k = +1 is the viewer's right; its top rises toward the middle. */
function paneOutline(k: number, d: number): UV[] {
  const [a, b, y0] = [0.048 + d, 1.252 - d, 2.868 + d];
  const top = (u: number) => 3.592 - 0.05 * (u / 1.25) - d;
  const r = 0.09 - 0.6 * d, q = 0.03;
  const pts: UV[] = [
    [a + q, y0], [b - r, y0], [b - 0.3 * r, y0 + 0.3 * r], [b, y0 + r],
    [b, top(b) - r], [b - 0.3 * r, top(b) - 0.3 * r], [b - r, top(b - r)], [a + q, top(a + q)], [a, top(a) - q], [a, y0 + q],
  ];
  return pts.map(([u, v]): UV => [k * u, v]);
}

/** Paint, frame and running number colours of a cab's front. */
export interface FacePaint {
  screen: string;
  field: string;
  fairing: string;
  dome: string;
  /** The thin ring round each pane, and the grab rail under the frame. */
  paneRim: string;
  rail: string;
}

/** The windscreen: the frame standing round both panes and wrapped back to the cab, the field inside it, the panes, wipers, the rail under it. */
export function windscreen(m: MeshBuilder, e: number, l: FacePaint): void {
  const at = (u: number, v: number, d: number): Vec3 => [e * (frontX(u) + d), v, -e * u];
  const between = (mat: string, p: UV[], q: UV[], dp: number, dq: number, normal: (mid: UV) => Vec3) => {
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length;
      m.facets(mat, quadTris(at(p[i]![0], p[i]![1], dp), at(p[j]![0], p[j]![1], dp), at(q[j]![0], q[j]![1], dq), at(q[i]![0], q[i]![1], dq)), normal([(p[i]![0] + p[j]![0]) / 2, (p[i]![1] + p[j]![1]) / 2]));
    }
  };
  const front = (): Vec3 => [e, 0, 0];
  // away from (or toward) the middle of the screen
  const radial = (sign: number) => (mid: UV): Vec3 => [0, sign * (mid[1] - 3.2) * 3, -e * sign * mid[0]];
  m.scope("windscreen", () => {
    const outer = screenOutline(0), inner = screenOutline(SCREEN.bar);
    m.scope("surround", () => {
      between(l.screen, outer, inner, 0, 0, front);
      between(l.screen, outer, outer, 0, -0.15, radial(1));
      between(l.screen, inner, inner, 0, -0.045, radial(-1));
    });
    m.scope("field", () => {
      const pts: Vec3[] = [];
      for (let i = 0; i < inner.length; i++) {
        const p = inner[i]!, q = inner[(i + 1) % inner.length]!;
        pts.push(at(0, 3.2, -0.045), at(p[0], p[1], -0.045), at(q[0], q[1], -0.045));
      }
      m.facets(l.field, pts, front());
    });
    for (const k of [-1, 1])
      m.scope(k < 0 ? "left pane" : "right pane", () => {
        const rim = paneOutline(k, 0), pane = paneOutline(k, 0.022);
        m.scope("rubber", () => between(l.paneRim, rim, pane, -0.03, -0.03, front));
        m.scope("glass", () => {
          const pts: Vec3[] = [];
          for (let i = 1; i + 1 < pane.length; i++) pts.push(at(pane[0]![0], pane[0]![1], -0.034), at(pane[i]![0], pane[i]![1], -0.034), at(pane[i + 1]![0], pane[i + 1]![1], -0.034));
          m.facets("glass", pts, front());
        });
      });
    m.scope("wipers", () => {
      for (const k of [-1, 1]) {
        m.rod("black", at(k * 0.7, 2.84, 0.012), at(k * 0.36, 3.12, 0.0), 0.011, 4);
        m.rod("black", at(k * 0.52, 2.93, 0.0), at(k * 0.2, 3.27, -0.012), 0.009, 4);
      }
    });
  });
  m.scope("screen rail", () => {
    // the grab rail under the frame, from corner to corner
    const y = 2.695;
    const p = [-1.36, -1.2, 0, 1.2, 1.36].map((u): Vec3 => [e * (frontX(u) - (Math.abs(u) > 1.3 ? 0.17 : 0.06)), y, -e * u]);
    for (let i = 1; i < p.length; i++) m.rod(l.rail, p[i - 1]!, p[i]!, 0.014, 5, false);
  });
}

/** The big headlamp standing over the frame: a round drum whose foot spreads into the frame's top, its casing run back into the roof, two horns. */
export function topLamp(m: MeshBuilder, e: number, l: FacePaint): void {
  const yc = 3.892, r = 0.232;
  const outline: UV[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = -0.32 + (Math.PI + 0.64) * (i / 12);
    outline.push([r * Math.cos(a), yc + r * Math.sin(a)]);
  }
  outline.push([-0.26, 3.75], [-0.36, 3.69], [0.36, 3.69], [0.26, 3.75]);
  const wall = (mat: string, x0: number, k0: number, x1: number, k1: number) => {
    for (let i = 0; i < outline.length; i++) {
      const p = outline[i]!, q = outline[(i + 1) % outline.length]!;
      const at = (v: UV, x: number, k: number): Vec3 => [e * x, v[1], -e * v[0] * k];
      m.facets(mat, quadTris(at(p, x0, k0), at(q, x0, k0), at(q, x1, k1), at(p, x1, k1)), [0, p[1] + q[1] - 2 * 3.8, -e * (p[0] + q[0])]);
    }
  };
  m.scope("headlight", () => {
    m.scope("fairing", () => {
      const pts: Vec3[] = [];
      for (let i = 0; i < outline.length; i++) {
        const p = outline[i]!, q = outline[(i + 1) % outline.length]!;
        pts.push([e * 7.81, yc, 0], [e * 7.81, p[1], -e * p[0]], [e * 7.81, q[1], -e * q[0]]);
      }
      m.facets(l.fairing, pts, [e, 0, 0]);
      wall(l.fairing, 7.81, 1, 7.66, 1);
    });
    m.scope("housing", () => wall(l.dome, 7.66, 1, 6.05, 0.9));
    const rim = ngon(16, 0.205, 0, 0, yc), lens = ngon(16, 0.172, 0, 0, yc);
    m.scope("rim", () => m.sweep("steel", "x", rim, e * 7.8, rim, e * 7.86));
    m.scope("lens", () => m.sweep("lampHead", "x", lens, e * 7.86, lens, e * 7.872));
    m.scope("horns", () => {
      for (const z of [-0.37, 0.37]) {
        const y = 3.99;
        const mouth = ngon(10, 0.092, 0, z, y), throat = ngon(10, 0.03, 0, z, y);
        m.sweep("gearDark", "x", throat, e * 7.44, mouth, e * 7.74);
        m.rod("gearDark", [e * 7.44, y, z], [e * 6.95, y, z], 0.022, 6);
        m.rod("gearDark", [e * 7.02, y, z], [e * 7.02, 3.8, z], 0.02, 5, false);
      }
    });
  });
}

/** Triangles read on the nose below the step, `d` off it: (u, v) with u to the viewer's right. */
export function onNose(m: MeshBuilder, mat: string, e: number, tris: readonly UV[], d: number): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => [e * (noseX(u, v) + d), v, -e * u]), [e, 0, 0]);
}

/** The CD emblem h tall, its lower edge at v0, centred on u = 0. */
export function centredEmblem(v0: number, h: number, flipU: boolean): UV[] {
  const tris = emblem(0, v0, h, flipU);
  const us = tris.map(([u]) => u);
  const mid = (Math.min(...us) + Math.max(...us)) / 2;
  return tris.map(([u, v]): UV => [u - mid, v]);
}

// ---------------------------------------------------------------------------
// The sides

/** A panel standing `d` proud of side s: its face and its edges, no back. */
export function sidePanel(m: MeshBuilder, mat: string, s: number, q: Ring, d: number, d0 = 0): void {
  const p = (v: readonly [number, number], k: number): Vec3 => [v[0], v[1], s * (HALF_WIDTH + k)];
  const cx = q.reduce((t, v) => t + v[0], 0) / q.length, cy = q.reduce((t, v) => t + v[1], 0) / q.length;
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!, b = q[(i + 1) % q.length]!;
    // the edge's outward direction, square to it
    let nx = b[1] - a[1], ny = a[0] - b[0];
    if (nx * (a[0] - cx) + ny * (a[1] - cy) < 0) {
      nx = -nx;
      ny = -ny;
    }
    m.facets(mat, quadTris(p(a, d), p(b, d), p(b, d0), p(a, d0)), [nx, ny, 0]);
  }
  decal(m, mat, s, [q], d);
}

/** Convex outlines painted `d` off side s. */
export function decal(m: MeshBuilder, mat: string, s: number, qs: readonly Ring[], d: number): void {
  const pts: Vec3[] = [];
  for (const q of qs) for (let i = 1; i + 1 < q.length; i++) for (const v of [q[0]!, q[i]!, q[i + 1]!]) pts.push([v[0], v[1], s * (HALF_WIDTH + d)]);
  m.facets(mat, pts, [0, 0, s]);
}

/** A round window: a bright ring standing off the wall, the pane inside it. */
export function porthole(m: MeshBuilder, s: number, x: number, rimMat: string): void {
  const n = 18, y = PORTHOLE_Y;
  const ring = (r: number) => ngon(n, r, 0, x, y);
  const outer = ring(PORTHOLE_R), inner = ring(PORTHOLE_R - 0.028);
  const p = (v: readonly [number, number], d: number): Vec3 => [v[0], v[1], s * (HALF_WIDTH + d)];
  m.scope("frame", () => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      m.facets(rimMat, quadTris(p(outer[i]!, 0.018), p(outer[j]!, 0.018), p(inner[j]!, 0.022), p(inner[i]!, 0.022)), [0, 0, s]);
      m.facets(rimMat, quadTris(p(outer[i]!, 0), p(outer[j]!, 0), p(outer[j]!, 0.018), p(outer[i]!, 0.018)), [outer[i]![0] - x, outer[i]![1] - y, 0]);
    }
  });
  m.scope("glass", () => decal(m, "glass", s, [inner], 0.02));
}

export function portholes(m: MeshBuilder, s: number, rimMat = "rim"): void {
  m.scope("windows", () => PORTHOLES.forEach((x, i) => m.scope(`window ${i + 1}`, () => porthole(m, s, x, rimMat))));
}

/** A cab side at end e: the sliding window pair, the door with its window, rails, the recessed step and the ladder. */
export function cabSide(m: MeshBuilder, s: number, e: number, frameMat: string, railMat: string, badge?: string): void {
  const span = (a: number, b: number): [number, number] => along(e, a, b);
  const box = (a: number, b: number, y0: number, y1: number): Ring => {
    const [x0, x1] = span(a, b);
    return rect(x0, y0, x1, y1);
  };
  const glazed = (a: number, b: number, y0: number, y1: number) => {
    const [x0, x1] = span(a, b);
    decal(m, "rim", s, [roundRect(x0, x1, y0, y1, 0.06)], 0.018);
    decal(m, "glass", s, [roundRect(x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, 0.045)], 0.022);
  };
  const [w0, w1] = span(6.62, 7.47);
  // a dark gasket round the pair in one frame; each pane in its own light rim
  m.scope("window frame", () => sidePanel(m, "rubber", s, roundRect(w0, w1, 2.8, 3.41, 0.075), 0.014));
  m.scope("window 1", () => glazed(7.11, 7.45, 2.818, 3.392));
  m.scope("window 2", () => glazed(6.64, 7.095, 2.818, 3.392));
  m.scope("window 3", () => {
    const [x0, x1] = span(5.955, 6.44);
    sidePanel(m, "rubber", s, roundRect(x0, x1, 2.79, 3.39, 0.075), 0.014);
    glazed(5.973, 6.422, 2.808, 3.372);
  });
  m.scope("door", () => {
    decal(m, "seam", s, [box(5.89, 5.905, 1.7, 3.44), box(6.485, 6.5, 1.7, 3.44), box(5.905, 6.485, 3.425, 3.44), box(5.905, 6.485, 1.7, 1.715)], 0.004);
    const [h0, h1] = span(6.38, 6.44);
    sidePanel(m, "handrail", s, rect(h0, 2.42, h1, 2.45), 0.03);
    if (badge) {
      const x = e * 6.2;
      decal(m, badge, s, [ngon(12, 0.13, 0, x, 2.35)], 0.004);
      decal(m, "white", s, [ngon(12, 0.1, 0, x, 2.35)], 0.007);
      decal(m, badge, s, [ngon(10, 0.065, 0, x, 2.35)], 0.01);
    }
  });
  m.scope("handrails", () => {
    for (const x of [5.82, 6.565]) {
      sideHandrail(m, WALL, s, e * x, 1.72, 2.98, railMat);
      sideHandrail(m, WALL, s, e * x, 1.3, 1.6, railMat);
    }
  });
  m.scope("steps", () => {
    // the recess in the frame over the ladder, and the ladder with its yellow treads
    decal(m, "louvre", s, [box(5.98, 6.38, 1.31, 1.48)], 0.031);
    sidePanel(m, "hazard", s, box(5.97, 6.39, 1.29, 1.325), 0.045, 0.02);
    for (const y of [0.5, 0.94]) {
      const [x0, x1] = span(5.92, 6.45);
      m.sweep("gearDark", "x", [[s * 1.24, y], [s * 1.46, y], [s * 1.46, y + 0.03], [s * 1.24, y + 0.03]], x0, [[s * 1.24, y], [s * 1.46, y], [s * 1.46, y + 0.03], [s * 1.24, y + 0.03]], x1);
      sidePanel(m, "hazard", s, rect(x0, y - 0.005, x1, y + 0.045), 0.0, -0.02);
    }
    for (const x of [5.9, 6.47]) {
      const [x0, x1] = span(x - 0.018, x + 0.018);
      m.sweep(frameMat, "x", [[s * 1.42, 0.47], [s * 1.47, 0.47], [s * 1.47, 1.24], [s * 1.42, 1.24]], x0, [[s * 1.42, 0.47], [s * 1.47, 0.47], [s * 1.47, 1.24], [s * 1.42, 1.24]], x1);
    }
  });
}

/** A stretch of one colour along X. */
interface PaintSpan {
  a: number;
  b: number;
  mat: string;
}

/** The machine room's paint along the line y: the band's colour, cut where a zone crosses it. */
function paintSpans(side: readonly Band[], zones: readonly Zone[], x0: number, x1: number, y: number): PaintSpan[] {
  const base = bandAt(side, y)[2];
  const spans: PaintSpan[] = [];
  for (const z of zones) {
    const xs: number[] = [];
    for (let i = 0; i < z.pts.length; i++) {
      const p = z.pts[i]!, q = z.pts[(i + 1) % z.pts.length]!;
      if ((p[1] - y) * (q[1] - y) < 0) xs.push(p[0] + ((y - p[1]) * (q[0] - p[0])) / (q[1] - p[1]));
    }
    if (xs.length < 2) continue;
    const a = Math.max(x0, Math.min(...xs)), b = Math.min(x1, Math.max(...xs));
    if (b - a > 0.01) spans.push({ a, b, mat: z.mat });
  }
  spans.sort((p, q) => p.a - q.a);
  const out: PaintSpan[] = [];
  let x = x0;
  for (const p of spans) {
    if (p.b <= x + 1e-6) continue;
    if (p.a > x + 0.01) out.push({ a: x, b: p.a, mat: base });
    const from = Math.max(p.a, x);
    const last = out[out.length - 1];
    if (last && last.mat === p.mat && from - last.b < 1e-6) last.b = p.b;
    else out.push({ a: from, b: p.b, mat: p.mat });
    x = p.b;
  }
  if (x1 - x > 0.01) out.push({ a: x, b: x1, mat: base });
  return out;
}

/** The eight pressed ribs under the machine room's windows, a 0.132 m pitch, drawn between the gaps' ends. */
export function ribs(m: MeshBuilder, s: number, side: readonly Band[], zones: readonly Zone[], runs: ReadonlyArray<readonly [number, number, number, number]>): void {
  m.scope("ribs", () => {
    for (let i = 0; i < 8; i++) {
      const y = 1.705 + i * 0.132;
      for (const [x0, x1, ya, yb] of runs) {
        if (y < ya || y > yb) continue;
        for (const { a, b, mat } of paintSpans(side, zones, x0, x1, y)) {
          const p = (x: number, v: number, d: number): Vec3 => [x, v, s * (HALF_WIDTH + d)];
          m.facets(mat, quadTris(p(a, y + 0.026, 0), p(b, y + 0.026, 0), p(b, y + 0.01, 0.022), p(a, y + 0.01, 0.022)), [0, 1, s]);
          m.facets(mat, quadTris(p(a, y + 0.01, 0.022), p(b, y + 0.01, 0.022), p(b, y - 0.02, 0), p(a, y - 0.02, 0)), [0, -1, s]);
        }
      }
    }
  });
}

/** A louvred panel painted like the wall it is in: dark gaps between slats that lean out, a stile at either end. */
export function louvre(m: MeshBuilder, s: number, side: readonly Band[], zones: readonly Zone[], x0: number, x1: number, y0: number, y1: number, n: number, kind: "open" | "shut"): void {
  const p = (x: number, v: number, d: number): Vec3 => [x, v, s * (HALF_WIDTH + d)];
  m.scope("recess", () => decal(m, "louvre", s, [rect(x0, y0, x1, y1)], 0.006));
  const pitch = (y1 - y0) / n, h = pitch * (kind === "open" ? 0.62 : 0.86);
  m.scope("slats", () => {
    for (let i = 0; i < n; i++) {
      const y = y0 + pitch * i + (pitch - h) / 2;
      const mid = paintSpans(side, zones, x0 + 0.03, x1 - 0.03, y + h / 2);
      // a slanted edge of a zone is cut along its slope across the slat
      const lo = paintSpans(side, zones, x0 + 0.03, x1 - 0.03, y), hi = paintSpans(side, zones, x0 + 0.03, x1 - 0.03, y + h);
      const alike = (o: readonly PaintSpan[]): boolean => o.length === mid.length && o.every((v, k) => v.mat === mid[k]!.mat);
      const slope = alike(lo) && alike(hi);
      for (let k = 0; k < mid.length; k++) {
        const { a, b, mat } = slope ? lo[k]! : mid[k]!;
        const up = slope ? hi[k]! : mid[k]!;
        m.facets(mat, quadTris(p(a, y, 0.034), p(b, y, 0.034), p(up.b, y + h, 0.012), p(up.a, y + h, 0.012)), [0, 0.2, s]);
        if (kind === "open") m.facets(mat, quadTris(p(a, y, 0.034), p(b, y, 0.034), p(b, y, 0.008), p(a, y, 0.008)), [0, -1, 0]);
      }
    }
  });
  m.scope("stiles", () => {
    for (const [a, b] of [[x0, x0 + 0.03], [x1 - 0.03, x1]] as const)
      for (const [ya, yb, mat] of side) {
        const lo = Math.max(ya, y0), hi = Math.min(yb, y1);
        if (hi - lo > 0.01) sidePanel(m, mat, s, rect(a, lo, b, hi), 0.04);
      }
    sidePanel(m, bandAt(side, y1 - 0.01)[2], s, rect(x0, y1, x1, y1 + 0.03), 0.04);
    sidePanel(m, bandAt(side, y0 - 0.01)[2], s, rect(x0, y0 - 0.03, x1, y0), 0.04);
  });
}

/** A number plate on side s centred at xc: a light border, the plate, its figures. */
export function sidePlate(m: MeshBuilder, s: number, text: string, xc: number, y: number, plate: string, ink: string): void {
  const h = 0.15, w = 0.072, gap = 0.02;
  const tw = strokeWidth(text, w, gap), hw = tw / 2 + 0.05;
  sidePanel(m, ink, s, rect(xc - hw - 0.012, y - 0.012, xc + hw + 0.012, y + h + 0.082), 0.03);
  decal(m, plate, s, [rect(xc - hw, y, xc + hw, y + h + 0.07)], 0.033);
  m.facets(ink, strokeText(text, s < 0 ? xc + tw / 2 : xc - tw / 2, y + 0.035, h, w, gap, s < 0).map(([x, v]): Vec3 => [x, v, s * (HALF_WIDTH + 0.037)]), [0, 0, s]);
}

/** The gutter along the machine room's eave. */
export function gutter(m: MeshBuilder, s: number, mat: string, y0: number, y1: number): void {
  m.scope("gutter", () => {
    for (const [a, b] of [[-JOINT + 0.03, HOOD[0] - 0.08], [HOOD[0], HOOD[1]], [HOOD[1] + 0.08, JOINT - 0.03]] as const) sidePanel(m, mat, s, rect(a, y0, b, y1), 0.022);
  });
}
