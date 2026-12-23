// The HXD2's (cnHxd2.ts) lower half, drawn in one section's own frame (the cab at +x): the open
// recess under the lamps with its shelf, gussets, coupler, brake hoses, corner steps and the shallow
// plough; the skirt plates, the bogies, and the boxes between them.
//
// Every length is `d`, metres behind the section's coupler face, read off photographs through
// cameras fitted together to HXD2 0001, 0021, 0045, 0051, 0053, 0068 and 0163 (assets/cr-hxd2/
// SOURCES.md): wheels at 3.37, 5.97, 13.36, 15.96; skirt plate 0.62 - 1.8, its foot at 0.68, cut up
// to 1.1 at 2.55, the inner one 16.5 - 18.13; frame holes +-0.38 from the bogie's centre at 0.66;
// coupler 0.7 - 1.07; corner step boxes from 0.07, 1.0 - 1.35 out, 0.62 - 1.05; plough 0.08 - 0.58.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { c, rect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";

/** Half a section's length over its couplers (19.025 m, two of them 38.05 m). */
export const HXD2_HALF = 19.025 / 2;
/** Local x of a point `d` m behind the section's coupler face (the photographs' measure). */
export const at = (d: number): number => HXD2_HALF - d;
/** Bogie centres (d), half the wheelbase; 1.25 m wheels. */
export const HXD2_BOGIES: readonly number[] = [4.67, 14.66];
export const HXD2_HALF_BASE = 1.3;
export const HXD2_WHEEL_R = 0.625;
export const HXD2_COUPLER_Y = 0.88;
/** The body's bottom, and the face's lower edge over the recess. */
export const HXD2_Y0 = 1.1;
export const HXD2_FACE_Y0 = 1.47;
/** The recess's back wall and the flat inner end (d). */
export const HXD2_APRON = 1.02;
export const HXD2_INNER = 18.58;
/** The side wall's half width. */
export const HXD2_W = 1.43;

export const HXD2_GEAR_PALETTE: Record<string, MaterialSpec> = {
  gear: c("#504e49", 0.8),
  gearDark: c("#2c2c2c", 0.85),
  gearLight: c("#66645d", 0.7),
  apron: c("#3a3e41", 0.75),
  tread: c("#6a7074", 0.6),
  tank: c("#7d8589", 0.6),
  tyre: c("#6f675e", 0.5),
  knuckle: c("#403834", 0.7),
  hose: c("#232426", 0.8),
  hoseEnd: c("#7f8484", 0.5),
  hazard: c("#c58a30", 0.55),
  black: c("#26282a", 0.75),
  cream: c("#9a907a", 0.7),
};

const FRONT: Vec3 = [1, 0, 0];

/** A box between d0 < d1 behind the coupler face. */
export function bx(m: MeshBuilder, mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void {
  const s: Ring = [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];
  m.sweep(mat, "x", s, at(d1), s, at(d0));
}
/** A plate of the convex (d, y) outline between |z| = z0 and z1 on side s. */
export function plate(m: MeshBuilder, mat: string, q: Ring, s: number, z0: number, z1: number): void {
  sweepZ(m, mat, q.map(([d, y]): [number, number] => [at(d), y]), side(s, z0, z1));
}
/** A rod between two (d, y, z) points. */
export const rd = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n = 6): void => m.rod(mat, [at(a[0]), a[1], a[2]], [at(b[0]), b[1], b[2]], r, n);
/** A hose or pipe: rods from (d, y, z) point to point. */
export function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 6): void {
  for (let i = 1; i < pts.length; i++) rd(m, mat, pts[i - 1]!, pts[i]!, r, n);
}

// --- under the cab's face ----------------------------------------------------------------------

/** The shelf under the lamp panel, the apron at the back of the recess, the beam and the gussets between them. */
function apron(m: MeshBuilder): void {
  const y1 = HXD2_FACE_Y0;
  m.scope("shelf", () => bx(m, "apron", 0.52, HXD2_APRON, y1 - 0.035, y1 - 0.004, -1.1, 1.1));
  m.scope("plate", () => bx(m, "apron", HXD2_APRON, HXD2_APRON + 0.08, 0.72, y1 - 0.004, -1.1, 1.1));
  m.scope("beam", () => {
    bx(m, "apron", 0.72, HXD2_APRON, 1.06, 1.17, -1.09, 1.09);
    bx(m, "tread", 0.705, 0.74, 1.17, 1.185, -1.08, 1.08);
    bx(m, "apron", 0.62, 0.75, 1.08, 1.26, -0.22, 0.12);
  });
  m.scope("gussets", () => {
    for (const s of [-1, 1]) {
      plate(m, "apron", [[0.58, y1 - 0.035], [HXD2_APRON, y1 - 0.035], [HXD2_APRON, 1.17], [0.92, 1.17]], s, 0.34, 0.37);
      plate(m, "apron", [[0.58, y1 - 0.035], [HXD2_APRON, y1 - 0.035], [HXD2_APRON, 1.17], [0.92, 1.17]], s, 0.92, 0.95);
      rd(m, "apron", [0.6, y1 - 0.06, s * 0.97], [0.78, 1.18, s * 1.06], 0.022, 5);
    }
  });
}

/** The coupler: its pocket under the beam, the shank and the knuckle head reaching the coupling plane. */
function coupler(m: MeshBuilder): void {
  const y = HXD2_COUPLER_Y;
  m.scope("pocket", () => {
    for (const s of [-1, 1]) plate(m, "apron", rect(0.6, 0.66, 1.05, 1.07), s, 0.27, 0.33);
    bx(m, "gearDark", 0.62, 1.03, 0.66, 0.73, -0.27, 0.27);
  });
  bx(m, "knuckle", 0.4, 1.03, y - 0.1, y + 0.1, -0.12, 0.12);
  // a chamfered casting with the jaw open to one side and the knuckle in it
  const head: ReadonlyArray<readonly [number, number]> = [[0.44, -0.14], [0.34, -0.21], [0.1, -0.21], [0, -0.13], [0, -0.02], [0.1, 0.02], [0.1, 0.12], [0.34, 0.21], [0.44, 0.14]];
  m.scope("head", () => {
    const r = head.map(([d, z]): [number, number] => [at(d), -z]);
    m.prism("knuckle", r, y - 0.19, y + 0.19);
    m.cap("knuckle", r, y - 0.19, false);
    const k = ngon(8, 0.08, 0, at(0.09), -0.13);
    m.prism("knuckle", k, y - 0.15, y + 0.15);
    m.cap("knuckle", k, y - 0.15, false);
  });
  // the uncoupling rod
  rd(m, "tread", [0.5, 1.22, 0.05], [0.5, 1.22, -1.02], 0.014, 5);
  rd(m, "tread", [0.5, 1.22, 0.05], [0.36, y + 0.18, 0.05], 0.014, 5);
}

/** The brake hoses hanging from the beam: a pair a side, each swinging back to the plough. */
function hoses(m: MeshBuilder): void {
  for (const [i, [z, out]] of ([[0.68, 1], [0.36, 1], [-0.36, -1], [-0.6, -1]] as const).entries())
    m.scope(`hose ${i + 1}`, () => {
      bx(m, "gearDark", 0.56, 0.72, 0.8, 1.07, z - 0.035, z + 0.035);
      rd(m, "gearDark", [0.6, 0.86, z], [0.42, 0.79, z], 0.045, 6);
      rd(m, "hoseEnd", [0.42, 0.79, z], [0.37, 0.72, z], 0.034, 6);
      pipe(m, "hose", [[0.37, 0.72, z], [0.33, 0.56, z + out * 0.02], [0.36, 0.38, z + out * 0.05], [0.5, 0.3, z + out * 0.11]], 0.026, 5);
    });
}

/** Two step brackets at the corners, ahead of the recess: a face plate on open arms, a tread above and below. */
function cornerSteps(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      bx(m, "apron", 0.1, 0.13, 0.64, 1.03, ...side(s, 1.02, 1.21));
      bx(m, "tread", 0.08, 0.72, 1.03, 1.05, ...side(s, 1.0, 1.23));
      bx(m, "tread", 0.08, 0.62, 0.62, 0.64, ...side(s, 1.0, 1.23));
      // the arms back to the skirt, the upper one gusseted
      plate(m, "apron", [[0.13, 0.9], [0.95, 0.9], [0.95, 1.029], [0.13, 1.029]], s, 1.03, 1.055);
      plate(m, "apron", [[0.13, 0.641], [0.95, 0.641], [0.95, 0.72], [0.13, 0.72]], s, 1.03, 1.055);
      plate(m, "apron", [[0.5, 0.721], [0.95, 0.721], [0.95, 0.899], [0.72, 0.899]], s, 1.03, 1.055);
      bx(m, "gearDark", 0.3, 0.95, 0.76, 0.88, ...side(s, 1.08, 1.17));
      // the air pipe round the corner
      pipe(m, "hose", [[0.66, 1.4, s * 1.2], [0.5, 1.2, s * 1.26], [0.46, 1.04, s * 1.25]], 0.02, 5);
    });
}

/** The plough: a shallow blade folded in the middle, striped below, its lifting plates and the foot steps at its ends. */
function plough(m: MeshBuilder): void {
  const y0 = 0.09, y1 = 0.57;
  // the blade's face (d) at |z|: a slight fold in the middle
  const face = (z: number): number => 0.72 + 0.16 * (Math.abs(z) / 1.08);
  m.scope("blade", () => {
    for (const s of [-1, 1])
      m.slab("black", [[at(face(0)), y0, 0], [at(face(1.08)), y0, s * 1.08], [at(face(1.08)), y1, s * 1.08], [at(face(0)), y1, 0]], [-0.03, 0, 0]);
  });
  m.scope("stripes", () => {
    const pl: Place = (z, y, d) => [at(face(z)) + d, y, z];
    // the outer stripes lean toward the middle, where two meet in a wedge
    const polys: Ring[] = [];
    for (const s of [-1, 1]) {
      polys.push([[0, y0 + 0.01], [s * 0.06, y0 + 0.01], [s * 0.17, 0.44], [0, 0.44]]);
      for (const [a, top] of [[0.3, 0.41], [0.63, 0.35], [0.9, 0.27]] as const) {
        const lean = (top - y0) * 0.42;
        polys.push([[s * a, y0 + 0.01], [s * Math.min(1.07, a + 0.15), y0 + 0.01], [s * Math.min(1.07, a + 0.15 + lean), top], [s * (a + lean), top]]);
      }
    }
    surfaceDecal(m, "hazard", pl, FRONT, polys, 0.004);
  });
  for (const s of [-1, 1]) {
    // the hangers up to the beam; the foot step beside the blade
    plate(m, "gearDark", [[0.86, 0.4], [1.0, 0.5], [1.0, 1.06], [0.86, 1.06]], s, 0.55, 0.6);
    plate(m, "gearDark", [[0.91, 0.2], [1.3, 0.3], [1.3, 1.1], [1.1, 1.1], [0.91, 0.72]], s, 1.02, 1.06);
    bx(m, "tread", 0.8, 1.05, 0.2, 0.225, ...side(s, 1.09, 1.36));
  }
  bx(m, "gearDark", 1.3, 1.34, 0.4, HXD2_Y0, -1.05, 1.05);
}

/** Everything under the cab's face. */
export function hxd2Front(m: MeshBuilder): void {
  m.scope("apron", () => apron(m));
  m.scope("coupler", () => coupler(m));
  m.scope("brake hoses", () => hoses(m));
  m.scope("corner steps", () => cornerSteps(m));
  m.scope("plough", () => plough(m));
}

// --- the bogies ----------------------------------------------------------------------------------

function wheelset(m: MeshBuilder, d: number): void {
  const n = 18, R = HXD2_WHEEL_R, x = at(d), ay = R * Math.cos(Math.PI / n);
  const axle = ngon(6, 0.09, 0, x, ay);
  m.sweep("gearDark", "z", axle, -0.67, axle, 0.67, false);
  for (const s of [-1, 1]) {
    sweepZ(m, "tyre", ngon(n, R, 0, x, ay), side(s, 0.665, 0.795));
    // the dark disc on the tyre's face and the hub
    const disc = ngon(14, R * 0.9, 0, x, ay), pts: Vec3[] = [];
    for (let i = 1; i + 1 < disc.length; i++) for (const p of [disc[0]!, disc[i]!, disc[i + 1]!]) pts.push([p[0], p[1], s * 0.797]);
    m.facets("gearDark", pts, [0, 0, s]);
    sweepZ(m, "gear", ngon(8, 0.2, 0, x, ay), side(s, 0.795, 0.86));
  }
}

/** One side of a bogie centred at d = dc: the bent frame with its two tube holes, the sprung axle boxes in their cradles. */
function bogieSide(m: MeshBuilder, dc: number, s: number): void {
  const hb = HXD2_HALF_BASE;
  m.scope("frame", () => {
    // deep and flat between the wheels, sloping up over them: three convex plates and the beam above
    plate(m, "gear", [[dc - 0.58, 0.42], [dc + 0.58, 0.42], [dc + 0.92, 0.78], [dc - 0.92, 0.78]], s, 0.92, 1.1);
    plate(m, "gear", [[dc - 1.85, 0.8], [dc - 1.75, 0.78], [dc + 1.75, 0.78], [dc + 1.85, 0.8], [dc + 1.85, 0.93], [dc - 1.85, 0.93]], s, 0.92, 1.12);
    plate(m, "gearLight", rect(dc - 0.6, 0.4, dc + 0.6, 0.43), s, 0.94, 1.18);
    for (const e of [-1, 1]) {
      // the lip under the sloping part
      m.slab("gearLight", [[at(dc + e * 0.6), 0.4, s * 0.94], [at(dc + e * 0.6), 0.4, s * 1.18], [at(dc + e * 0.98), 0.79, s * 1.18], [at(dc + e * 0.98), 0.79, s * 0.94]], [0, 0.03, 0]);
      const x = at(dc + e * 0.38);
      sweepZ(m, "gearLight", ngon(10, 0.17, 0, x, 0.65), side(s, 1.09, 1.17));
      const hole = ngon(9, 0.13, 0, x, 0.65), pts: Vec3[] = [];
      for (let i = 1; i + 1 < hole.length; i++) for (const p of [hole[0]!, hole[i]!, hole[i + 1]!]) pts.push([p[0], p[1], s * 1.174]);
      m.facets("black", pts, [0, 0, s]);
    }
    plate(m, "gearLight", rect(dc - 0.14, 0.6, dc + 0.14, 0.76), s, 1.09, 1.2);
    // the secondary springs' pads up to the body
    for (const e of [-1, 1]) sweepZ(m, "gearDark", rect(at(dc + e * 0.42) - 0.16, 0.92, at(dc + e * 0.42) + 0.16, 1.09), side(s, 0.93, 1.16));
    rd(m, "gearLight", [dc - 0.42, 0.88, s * 1.24], [dc + 0.75, 0.88, s * 1.24], 0.022, 5);
    rd(m, "gearLight", [dc - 0.3, 0.6, s * 1.23], [dc - 0.3, 1.09, s * 1.23], 0.03, 6);
  });
  for (const e of [-1, 1]) {
    const d = dc + e * hb, x = at(d), ay = 0.62;
    m.scope(e < 0 ? "axle box front" : "axle box rear", () => {
      sweepZ(m, "gear", ngon(8, 0.21, 0, x, ay), side(s, 0.86, 1.2));
      sweepZ(m, "gearLight", ngon(8, 0.15, 0, x, ay), side(s, 1.2, 1.27));
      // the cradle under the box with a spring on each arm
      plate(m, "gear", [[d - 0.5, 0.29], [d - 0.44, 0.26], [d + 0.44, 0.26], [d + 0.5, 0.29], [d + 0.5, 0.37], [d - 0.5, 0.37]], s, 0.98, 1.24);
      plate(m, "gear", [[d - 0.14, 0.36], [d + 0.14, 0.36], [d + 0.1, 0.5], [d - 0.1, 0.5]], s, 1.0, 1.2);
      for (const k of [-0.34, 0.34]) coil(m, "gearLight", at(d + k), s * 1.12, 0.365, 0.785, 0.115, 2, 6);
      // the damper outside the outer spring, the guide link inside
      rd(m, "gearLight", [d + e * 0.52, 0.36, s * 1.2], [d + e * 0.52, 0.9, s * 1.2], 0.04, 5);
      plate(m, "gear", rect(d - 0.2, 0.8, d + 0.2, 0.99), s, 1.1, 1.22);
    });
    m.scope(e < 0 ? "brake front" : "brake rear", () => {
      // the brake unit behind the frame against the wheel's inner side, and the sand pipe outside it
      plate(m, "gearDark", [[d - e * 0.72 - 0.1, 0.32], [d - e * 0.72 + 0.1, 0.32], [d - e * 0.72 + 0.14, 0.8], [d - e * 0.72 - 0.14, 0.8]], s, 0.66, 0.9);
      pipe(m, "gearDark", [[d + e * 0.78, 0.95, s * 0.95], [d + e * 0.78, 0.5, s * 0.9], [d + e * 0.66, 0.2, s * 0.8]], 0.03, 4);
    });
  }
}

function hxd2Bogie(m: MeshBuilder, dc: number): void {
  m.bogie(() => {
    for (const e of [-1, 1]) m.scope("wheelset", () => wheelset(m, dc + e * HXD2_HALF_BASE));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => bogieSide(m, dc, s));
    m.scope("middle", () => {
      for (const e of [-1, 1]) {
        const [a, b] = side(e, 0.32, 1.02);
        bx(m, "gearDark", dc + a, dc + b, 0.28, 0.9, -0.64, 0.64);
        const [p, q] = side(e, 1.72, 1.85);
        bx(m, "gear", dc + p, dc + q, 0.74, 0.92, -0.92, 0.92);
      }
      bx(m, "gear", dc - 0.28, dc + 0.28, 0.5, 0.92, -0.92, 0.92);
    });
  });
}

// --- between the bogies and the ends ---------------------------------------------------------------

/** The transformer across the middle and what hangs beside it; the two sides differ. */
function equipment(m: MeshBuilder): void {
  bx(m, "gearDark", 7.6, 12.0, 0.4, 1.05, -0.95, 0.95);
  bx(m, "gearDark", 8.2, 11.4, 0.26, 0.41, -0.7, 0.7);
  /** An open frame of four bars round a dark box. */
  const cage = (s: number, d0: number, d1: number, y0: number, y1: number): void => {
    bx(m, "gearDark", d0 + 0.03, d1 - 0.03, y0 + 0.03, y1 - 0.03, ...side(s, 0.94, 1.21));
    for (const y of [y0, y1 - 0.035]) bx(m, "gearLight", d0, d1, y, y + 0.035, ...side(s, 1.2, 1.3));
    for (const d of [d0, d1 - 0.035]) bx(m, "gearLight", d, d + 0.035, y0 + 0.035, y1 - 0.035, ...side(s, 1.2, 1.3));
  };
  m.scope("left", () => {
    const s = -1;
    // the pale tank, the framed box, the lower tanks with their tapered end, the pipes
    bx(m, "tank", 9.78, 11.42, 0.68, 0.9, ...side(s, 0.94, 1.32));
    cage(s, 9.02, 9.66, 0.52, 0.82);
    plate(m, "gearLight", [[7.55, 0.55], [7.85, 0.31], [8.35, 0.31], [8.35, 0.6]], s, 0.94, 1.28);
    bx(m, "gear", 8.35, 8.46, 0.27, 0.63, ...side(s, 0.94, 1.3));
    bx(m, "gearLight", 9.2, 10.1, 0.28, 0.44, ...side(s, 0.7, 1.24));
    bx(m, "gear", 8.5, 9.15, 0.32, 0.5, ...side(s, 0.7, 1.15));
    pipe(m, "gearLight", [[8.1, 0.66, s * 1.2], [8.8, 0.68, s * 1.2], [9.02, 0.76, s * 1.2]], 0.03, 5);
    pipe(m, "gearLight", [[10.3, 0.52, s * 1.1], [10.8, 0.5, s * 1.15], [11.2, 0.62, s * 1.15]], 0.045, 6);
    pipe(m, "hose", [[11.25, 0.5, s * 1.15], [11.6, 0.34, s * 1.15], [12.1, 0.34, s * 1.1]], 0.022, 5);
  });
  m.scope("right", () => {
    const s = 1;
    // two plain cabinets either side of the frame and the flat box
    for (const [a, b] of [[7.45, 8.55], [11.85, 12.75]] as const) {
      bx(m, "gear", a, b, 0.46, 1.04, ...side(s, 0.8, 1.32));
      for (const d of [a + 0.15, (a + b) / 2, b - 0.15]) sweepZ(m, "gearLight", ngon(6, 0.035, 0, at(d), 0.77), side(s, 1.32, 1.335));
    }
    cage(s, 10.35, 11.15, 0.5, 0.94);
    bx(m, "gear", 8.62, 10.25, 0.68, 0.94, ...side(s, 0.94, 1.28));
    bx(m, "gear", 8.9, 10.9, 0.3, 0.44, ...side(s, 0.7, 1.05));
  });
}

/** The section's frame, the skirt plates at both ends, the cab door's ladders, the equipment, bogies and the inner end. */
export function hxd2Underframe(m: MeshBuilder): void {
  const Y = HXD2_Y0, W = HXD2_W;
  m.scope("frame", () => {
    bx(m, "gearDark", HXD2_APRON + 0.1, HXD2_INNER - 0.04, 1.03, Y - 0.002, -1.34, 1.34);
    for (const s of [-1, 1]) bx(m, "tank", 7.1, 12.2, 0.97, Y - 0.004, ...side(s, 1.34, 1.41));
  });
  m.scope("skirt plates", () => {
    for (const s of [-1, 1]) {
      // under the cab's corner, and the big plate behind it cut up over the first wheel
      plate(m, "cnGrey", [[0.62, 0.68], [1.05, 0.68], [1.05, 1.18], [0.62, 1.18]], s, W - 0.04, W);
      plate(m, "cnGrey", [[1.056, 0.68], [1.8, 0.68], [2.55, Y - 0.001], [1.056, Y - 0.001]], s, W - 0.04, W);
      bx(m, "gearDark", 0.66, 0.7, 0.7, Y, ...side(s, 1.06, W - 0.04));
      bx(m, "gearDark", 1.7, 1.74, 0.72, Y, ...side(s, 0.9, W - 0.04));
      // the inner end's plate and the corner over it
      plate(m, "cnGrey", [[17.12, 0.68], [18.13, 0.68], [18.13, Y - 0.001], [16.5, Y - 0.001]], s, W - 0.04, W);
      bx(m, "gearDark", 18.05, 18.09, 0.7, Y, ...side(s, 0.9, W - 0.04));
      bx(m, "cream", 17.3, 17.62, 0.42, 0.62, ...side(s, 1.1, 1.34));
      bx(m, "gearDark", 17.36, 17.56, 0.62, 1.04, ...side(s, 1.15, 1.28));
      pipe(m, "gearLight", [[17.62, 0.52, s * 1.24], [17.74, 0.36, s * 1.24], [17.5, 0.28, s * 1.24], [17.2, 0.36, s * 1.24], [16.6, 0.56, s * 1.2]], 0.022, 5);
    }
  });
  m.scope("ladders", () => {
    for (const s of [-1, 1]) {
      for (const d of [2.8, 3.2]) plate(m, "gearDark", rect(d, 0.45, d + 0.03, Y - 0.002), s, 1.2, 1.4);
      for (const y of [0.45, 0.78]) bx(m, "gearLight", 2.83, 3.2, y, y + 0.03, ...side(s, 1.2, 1.4));
      bx(m, "gearDark", 2.83, 3.2, 0.48, Y - 0.002, ...side(s, 1.24, 1.26));
    }
  });
  m.scope("equipment", () => equipment(m));
  m.scope("bogies", () => { for (const [i, dc] of HXD2_BOGIES.entries()) m.scope(i === 0 ? "front bogie" : "rear bogie", () => hxd2Bogie(m, dc)); });
  m.scope("inner end", () => {
    const y = HXD2_COUPLER_Y, d = HXD2_INNER;
    bx(m, "gearDark", d - 0.5, d - 0.02, 0.62, 1.03, -0.5, 0.5);
    bx(m, "knuckle", d - 0.1, 2 * HXD2_HALF, y - 0.11, y + 0.11, -0.13, 0.13);
    for (const s of [-1, 1]) pipe(m, "hose", [[d - 0.1, 0.95, s * 0.85], [d + 0.08, 0.7, s * 0.85], [d + 0.3, 0.6, s * 0.85]], 0.03, 6);
  });
}
