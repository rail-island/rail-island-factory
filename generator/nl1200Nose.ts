// The end of the NS 1200 (nl1200.ts): the "bulldog" nose, the raked cab front over it and the buffer beam.
// Measured by one camera fit over three photographs in assets/ns-1200 (1205 at Maastricht, 1201 in the museum and
// at Amersfoort; the points agree to 5 cm), in metres over the rail and from the middle:
// - the nose door 0.52 wide, 1.69 - 3.05, on a flat panel between two grab rails at 0.35; from the rails the face
//   sweeps back in two planes, 0.17 m a metre (a shallow vee), into corners of 0.3; the panel at 8.46 stands
//   almost over the beam's face at 8.50, the corners end at 8.0;
// - the face's top edge at 3.4, rising to the middle and to the cab, whose two windscreens lie in the same vee,
//   raked, 3.46 - 3.55 at the foot and 3.73 - 3.81 at the head;
// - headlights at 1.92 and 0.82 out, 0.29 over the rim; marker lamps above them at 2.99; since the 1970s two lamps
//   in an oval plate (1220);
// - the beam 0.87 - 1.66, red to 1.33, running back as a skirt to 7.89; buffer plates 0.73 by 0.35, 0.92 out,
//   their lower outer corner cut.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { onEnd, rect, roundRect, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** Half the length over the buffers (18.086 m), the beam's face, the nose's flat panel, the end of its sides. */
export const BUF = 9.043;
export const BEAM = 8.5;
export const FACE = 8.46;
export const NOSE_END = 6.8;
/** The body's bottom, its half width, the height where its sides begin to lean in, the beam's top. */
export const Y0 = 1.3;
export const W = 1.4;
export const WAIST = 2.95;
export const BEAM_TOP = 1.66;
const RED_TOP = 1.33, BEAM_FOOT = 0.87;
/** The flat panel's half width, and how far the face runs back a metre outside it. */
const FLAT = 0.36;
export const VEE = 0.17;
/** The corners: across and along. */
const CZ = 0.28, CX = 0.3;
/** The nose by height: its half width, how far its face is set back, the end of its sides (inside the cab's corner). */
const ROWS: ReadonlyArray<readonly [number, number, number, number]> = [
  [Y0, W, 0, NOSE_END], [BEAM_TOP, W, 0, NOSE_END], [WAIST, W, 0, NOSE_END], [3.08, 1.34, 0, 6.62], [3.16, 1.32, 0.015, 6.62],
  [3.24, 1.285, 0.045, 6.62], [3.31, 1.23, 0.095, 6.62], [3.36, 1.15, 0.165, 6.62], [3.39, 1.05, 0.24, 6.62], [3.4, 0.95, 0.33, 6.62],
];
const TOP = 3.4;

export interface Ns1200End {
  /** 1951's single headlights, marker lamps and emblem, or the paired lamps of the 1970s. */
  old: boolean;
  nose: string;
  /** The nose's sides under the waist. */
  noseSide: string;
  skirt: string;
  /** The beam's face: the lower and the upper field. */
  beam: readonly [string, string];
  buffer: string;
  rail: string;
  seam: string;
  number: string;
  /** The line round the nose (`old`): bottom, top. */
  line: readonly [number, number];
}

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** The nose's plan at a row, from the middle of the face round the corner and back: [x, z]. */
function plan(i: number): Array<readonly [number, number]> {
  const [, w, back, tail] = ROWS[i]!;
  const x0 = FACE - back, zc = w - CZ, xc = x0 - VEE * (zc - FLAT);
  const out: Array<readonly [number, number]> = [[x0, 0], [x0, FLAT], [xc, zc]];
  for (let k = 1; k <= 4; k++) {
    const a = (k * Math.PI) / 8;
    out.push([xc - VEE * CZ * Math.sin(a) - CX * (1 - Math.cos(a)), zc + CZ * Math.sin(a)]);
  }
  // lapped over the body's corner
  out.push([tail < NOSE_END ? tail : NOSE_END - 0.03, tail < NOSE_END ? w : w + 0.004]);
  return out;
}
/** The plan's points on the corner's end and the tail. */
const CORNER_END = 6;

/** The top's crown and its rise to the cab. */
function crowned(x: number, y: number, z: number): number {
  const t = Math.max(0, Math.min(1, (y - 3.08) / (TOP - 3.08)));
  return y + t * ((0.04 * (FACE - x)) / (FACE - NOSE_END) + 0.06 * Math.max(0, 1 - (z / 0.95) * (z / 0.95)));
}

/** A place on the nose's face at end e: u = z (under the rounding of its top). */
export const onFace = (e: number): Place => (z, y, d) => [e * (FACE - VEE * Math.max(0, Math.abs(z) - FLAT) + d), y, z];

function noseShell(m: MeshBuilder, p: Ns1200End, e: number): void {
  const face = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
    const n: Vec3 = [(a[0] + b[0] + c[0] + d[0]) / 4 - e * 7, (a[1] + b[1] + c[1] + d[1]) / 4 - 2.4, (a[2] + b[2] + c[2] + d[2]) / 4];
    m.facets(mat, [a, b, c, a, c, d], n);
  };
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const at = (q: readonly [number, number], y: number): Vec3 => [e * q[0], crowned(q[0], y, q[1]), s * q[1]];
      for (let i = 1; i < ROWS.length; i++) {
        const lo = plan(i - 1), hi = plan(i), [y0, y1] = [ROWS[i - 1]![0], ROWS[i]![0]];
        for (let j = 1; j < lo.length; j++)
          face(i === 1 ? p.skirt : i === 2 && j > CORNER_END ? p.noseSide : p.nose, at(lo[j - 1]!, y0), at(lo[j]!, y0), at(hi[j]!, y1), at(hi[j - 1]!, y1));
      }
      // the top, from its edge to the middle line
      const edge = plan(ROWS.length - 1), up: Vec3[] = [];
      for (let j = 1; j < edge.length; j++) {
        const [a, b] = [edge[j - 1]!, edge[j]!];
        const [ca, cb]: [Vec3, Vec3] = [at([a[0], 0], TOP), at([b[0], 0], TOP)];
        if (a[1] > 0) up.push(at(a, TOP), at(b, TOP), ca);
        if (a[0] - b[0] > 1e-6) up.push(at(b, TOP), cb, ca);
      }
      m.facets(p.nose, up, [0, 1, 0]);
    });
}

/** The line round the nose: from the headlight's ring round the corner to the cab. */
function line(m: MeshBuilder, e: number, s: number, y0: number, y1: number): void {
  const pts: Array<readonly [number, number]> = [[FACE - VEE * (0.98 - FLAT), 0.98], ...plan(1).slice(2)];
  const d = 0.004, off: Array<[number, number]> = [];
  for (let i = 0; i < pts.length; i++) {
    const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    off.push([pts[i]![0] + ((b[1] - a[1]) / l) * d, pts[i]![1] - ((b[0] - a[0]) / l) * d]);
  }
  const out: Vec3[] = [];
  for (let i = 1; i < off.length; i++) {
    const [a, b] = [off[i - 1]!, off[i]!];
    const q = (r: readonly [number, number], y: number): Vec3 => [e * r[0], y, s * r[1]];
    out.push(q(a, y0), q(b, y0), q(b, y1), q(a, y0), q(b, y1), q(a, y1));
  }
  m.facets("navy", out, [e, 0, s]);
}

/** A lamp: its housing's rim, the lens set in it. */
function lamp(m: MeshBuilder, at: Place, n: Vec3, z: number, y: number, rim: number, r: number, out: number, lens: string, rimMat = "rim"): void {
  m.scope("rim", () => surfacePanel(m, rimMat, at, n, ngon(12, rim, 0, z, y), -0.02, out));
  m.scope("lens", () => surfacePanel(m, lens, at, n, ngon(12, r, 0, z, y), out - 0.01, out + 0.008));
}

function noseFittings(m: MeshBuilder, p: Ns1200End, e: number): void {
  const at = onFace(e), n: Vec3 = [e, 0, 0];
  m.scope("door", () => {
    surfacePanel(m, p.seam, at, n, roundRect(-0.275, 0.275, 1.68, 3.065, 0.09), -0.005, 0.006);
    surfacePanel(m, p.nose, at, n, roundRect(-0.258, 0.258, 1.7, 3.048, 0.08), 0, 0.014);
    if (p.old) {
      // five louvres at the head of the door
      const q: Ring[] = [];
      for (let i = 0; i < 5; i++) { const y = 2.78 + i * 0.048; q.push(rect(-0.13, y, 0.13, y + 0.022)); }
      m.scope("louvres", () => surfaceDecal(m, p.seam, at, n, q, 0.018));
    }
  });
  if (p.old)
    m.scope("emblem", () => {
      // the maker's plate: a shield over two wings and a roundel
      surfacePanel(m, "brass", at, n, [[-0.23, 2.385], [0.23, 2.385], [0.262, 2.49], [-0.262, 2.49]], 0.01, 0.026);
      surfacePanel(m, "brass", at, n, rect(-0.062, 2.45, 0.062, 2.6), 0.01, 0.03);
      surfacePanel(m, "brass", at, n, ngon(14, 0.088, 0, 0, 2.375), 0.01, 0.034);
      surfaceDecal(m, "brassDark", at, n, [ngon(12, 0.06, 0, 0, 2.375)], 0.037);
      surfaceDecal(m, "brassDark", at, n, [rect(-0.21, 2.425, -0.1, 2.455), rect(0.1, 2.425, 0.21, 2.455)], 0.029);
    });
  else {
    m.scope("top lamp", () => lamp(m, at, n, 0, 3.17, 0.095, 0.072, 0.05, "lampHead"));
    m.scope("number", () => {
      const h = 0.18, w = wordWidth(p.number, h, { weight: 0.2 }), wide = 0.47 / w;
      m.facets("logo", letters(p.number, e > 0 ? w / 2 : -w / 2, 2, h, e > 0, { weight: 0.2 }).map(([u, v]) => at(u * wide, v, 0.017)), n);
    });
  }
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const nn: Vec3 = [e, 0, s * 0.17], z = s * 0.82;
      if (p.old) {
        m.scope("line", () => line(m, e, s, p.line[0], p.line[1]));
        m.scope("ring", () => surfaceDecal(m, "navy", at, nn, [ngon(20, 0.205, Math.PI / 20, z, 1.925)], 0.006));
        m.scope("headlight", () => lamp(m, at, nn, z, 1.92, 0.148, 0.108, 0.045, "lampHead", p.nose));
        m.scope("marker lamp", () => lamp(m, at, nn, z, 2.985, 0.098, 0.066, 0.025, "lampMarker", p.nose));
      } else {
        // two lamps in an oval plate: the red one over the white one
        m.scope("lamp plate", () => surfacePanel(m, p.nose, at, nn, roundRect(z - 0.15, z + 0.15, 1.75, 2.32, 0.15, 4), -0.01, 0.03));
        m.scope("tail lamp", () => lamp(m, at, nn, z, 2.17, 0.12, 0.096, 0.042, "lampTailDark", "rubber"));
        m.scope("headlight", () => lamp(m, at, nn, z, 1.9, 0.12, 0.096, 0.042, "lampHead", "rubber"));
      }
      m.scope("grab rail", () => {
        const x = e * (FACE + 0.075), zr = s * 0.35;
        m.rod(p.rail, [x, 1.58, zr], [x, 3.17, zr], 0.016, 6);
        m.rod(p.rail, [x, 3.17, zr], [e * (FACE - 0.03), 3.22, zr], 0.016, 6, false);
        m.rod(p.rail, [x, 1.58, zr], [e * (BEAM - 0.01), 1.52, zr], 0.016, 6, false);
      });
    });
}

/** The windscreens in the cab front's vee, their wipers hanging from the head. */
function windscreens(m: MeshBuilder, sp: ShellSpec, e: number): void {
  const at = onEnd(sp, e);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right windscreen" : "left windscreen", () => {
      const n: Vec3 = [e, 0.5, s * 0.17];
      const ring = (g: number): Ring => {
        const k = 0.05;
        const q: Array<[number, number]> = [
          [0.12 + g, 3.545 + g + k], [0.12 + g + k, 3.54 + g], [1.16 - g - k, 3.458 + g], [1.16 - g, 3.456 + g + k],
          [1.1 - g, 3.75 - g - k], [1.1 - g - k, 3.757 - g], [0.14 + g + k, 3.825 - g], [0.14 + g, 3.825 - g - k],
        ];
        return q.map(([z, y]): [number, number] => [s * z, y]);
      };
      m.scope("frame", () => surfacePanel(m, "rubber", at, n, ring(0), -0.01, 0.012));
      m.scope("glass", () => surfacePanel(m, "glass", at, n, ring(0.018), -0.005, 0.02));
      const a = at(s * 0.72, 3.8, 0.04), b = at(s * 0.86, 3.53, 0.035);
      m.scope("wiper", () => m.rod("rubber", a, b, 0.011, 4));
    });
}

/** The beam: a box with its skirts cut back to the rail, the painted face, steps, buffers, coupling, hoses. */
function beam(m: MeshBuilder, p: Ns1200End, e: number): void {
  const n: Vec3 = [e, 0, 0];
  m.scope("buffer beam", () => {
    const q: Ring = ([[7.84, BEAM_TOP], [7.84, Y0], [7.89, Y0], [8.21, BEAM_FOOT + 0.004], [BEAM - 0.03, BEAM_FOOT + 0.004], [BEAM - 0.03, BEAM_TOP]] as const).map(([x, y]): [number, number] => [e * x, y]);
    m.sweep(p.skirt, "z", q, -(W + 0.012), q, W + 0.012);
    block(m, p.beam[0], ...pair(e, BEAM - 0.04, BEAM), BEAM_FOOT, RED_TOP, -W, W);
    block(m, p.beam[1], ...pair(e, BEAM - 0.04, BEAM), RED_TOP, BEAM_TOP + 0.005, -W, W);
    if (p.old) {
      const h = 0.13, t = `NO ${p.number}`, w = wordWidth(t, h, { weight: 0.16 });
      m.scope("number", () => m.facets("white", letters(t, e > 0 ? w / 2 : -w / 2, 1.17, h, e > 0, { weight: 0.16 }).map(([u, v]): Vec3 => [e * (BEAM + 0.004), v, u]), n));
    }
  });
  m.scope("beam fittings", () => {
    // the treadplate under the nose door on its two gussets
    block(m, p.beam[1], ...pair(e, BEAM - 0.02, BEAM + 0.13), 1.635, 1.655, -0.32, 0.32);
    for (const z of [-0.2, 0.2]) m.slab(p.beam[1], [[e * (BEAM - 0.01), 1.4, z], [e * (BEAM + 0.12), 1.636, z], [e * (BEAM - 0.01), 1.636, z]], [0, 0, 0.02]);
    for (const s of [-1, 1]) {
      // the bent handrails at the beam's corners
      const z = s * (W - 0.03), x = e * (BEAM + 0.05);
      m.rod(p.beam[1], [x, 1.2, z], [x, 1.72, z], 0.013, 5, false);
      m.rod(p.beam[1], [x, 1.72, z], [e * (BEAM - 0.08), 1.76, z], 0.013, 5, false);
      m.rod(p.beam[1], [x, 1.2, z], [e * (BEAM - 0.02), 1.18, z], 0.013, 5, false);
      const xs = e * 8.13, zs = s * (W + 0.045);
      m.rod(p.beam[1], [xs, 1.2, zs], [xs, 1.7, zs], 0.013, 5, false);
      m.rod(p.beam[1], [xs, 1.7, zs], [e * 8.22, 1.75, s * (W - 0.02)], 0.013, 5, false);
      m.rod(p.beam[1], [xs, 1.2, zs], [xs, 1.18, s * W], 0.013, 5, false);
      // the shunter's step under the corner
      const [z0, z1] = side(s, 1.1, W);
      block(m, p.skirt, ...pair(e, BEAM - 0.035, BEAM - 0.005), 0.6, BEAM_FOOT + 0.01, z0, z1);
      block(m, p.skirt, ...pair(e, 8.13, 8.15), 0.6, BEAM_FOOT + 0.02, z0, z1);
      block(m, p.skirt, ...pair(e, 8.14, BEAM - 0.02), 0.6, 0.625, z0, z1);
      // the rail guard
      block(m, "bogie", ...pair(e, 8.26, 8.3), 0.1, BEAM_FOOT + 0.01, ...side(s, 0.68, 0.84));
    }
    m.rod("bogie", [e * 8.28, 0.34, -1.05], [e * 8.28, 0.34, 1.05], 0.035, 6);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const y = 1.05, z = s * 0.875;
        const tube = (mat: string, r: number, a: number, b: number) => m.sweep(mat, "x", ngon(10, r, 0, z, y), e * a, ngon(10, r, 0, z, y), e * b, r > 0.15);
        tube(p.buffer, 0.165, BEAM - 0.01, BEAM + 0.05);
        tube(p.buffer, 0.13, BEAM + 0.05, BEAM + 0.33);
        m.sweep("steel", "x", ngon(10, 0.13, 0, z, y), e * (BEAM + 0.33), ngon(10, 0.095, 0, z, y), e * (BUF - 0.04), false);
        const k = 0.03, o: Ring = ([[0.55, 0.87 + k], [0.55 + k, 0.87], [1.13, 0.87], [1.28, 1.0], [1.28, 1.22 - k], [1.28 - k, 1.22], [0.55 + k, 1.22], [0.55, 1.22 - k]] as const).map(([a, b]): [number, number] => [s * a, b]);
        m.scope("head", () => m.sweep(p.buffer, "x", o, e * (BUF - 0.04), o, e * BUF));
      });
  });
  m.scope("coupling", () => {
    const X = (d: number) => e * (BEAM + d);
    block(m, "underframe", ...pair(e, BEAM - 0.01, BEAM + 0.04), 0.93, 1.17, -0.17, 0.17);
    block(m, "underframe", ...pair(e, BEAM + 0.03, BEAM + 0.27), 1.0, 1.1, -0.045, 0.045);
    m.rod("underframe", [X(0.25), 1.05, 0], [X(0.33), 1.2, 0], 0.042, 6);
    for (const z of [-0.08, 0.08]) m.rod("underframe", [X(0.22), 1.04, z], [X(0.25), 0.68, z], 0.022, 5, false);
    m.rod("underframe", [X(0.25), 0.68, -0.12], [X(0.25), 0.68, 0.12], 0.03, 6);
    m.rod("underframe", [X(0.25), 0.68, 0], [X(0.24), 0.45, 0], 0.04, 6);
  });
  m.scope("hoses", () => {
    const run = (mat: string, r: number, pts: ReadonlyArray<readonly [number, number, number]>) => {
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1]!, pts[i]!];
        m.rod(mat, [e * a[0], a[1], a[2]], [e * b[0], b[1], b[2]], r, 4, false);
      }
    };
    for (const z of [-0.42, 0.42]) {
      block(m, "underframe", ...pair(e, BEAM - 0.01, BEAM + 0.07), 0.94, 1.02, z - 0.035, z + 0.035);
      run("rubber", 0.028, [[BEAM + 0.05, 0.98, z], [BEAM + 0.14, 0.86, z], [BEAM + 0.15, 0.62, z * 0.95], [BEAM + 0.06, 0.48, z * 0.8]]);
    }
    // the multiple-unit cable from under the treadplate, the heating cable at the viewer's right
    run("rubber", 0.028, [[BEAM - 0.02, 1.49, 0], [BEAM + 0.12, 1.4, e * 0.08], [BEAM + 0.13, 1.18, e * 0.28], [BEAM + 0.02, 1.04, e * 0.36]]);
    const z = -e * 0.86;
    m.prism(p.beam[1], ngon(6, 0.036, 0, e * (BEAM + 0.06), z), 1.36, 1.6);
    block(m, "underframe", ...pair(e, BEAM - 0.01, BEAM + 0.05), 1.42, 1.5, z - 0.03, z + 0.03);
    run("rubber", 0.02, [[BEAM + 0.06, 1.37, z], [BEAM + 0.2, 1.24, z], [BEAM + 0.2, 0.7, z], [BEAM + 0.17, 0.44, z * 0.9], [BEAM + 0.13, 0.5, z * 0.75], [BEAM + 0.03, 0.88, z * 0.66]]);
  });
}

/** One end at e: the nose, the windscreens (on the cab's shell `sp`), the beam. */
export function ns1200End(m: MeshBuilder, p: Ns1200End, sp: ShellSpec, e: number): void {
  m.scope("nose shell", () => noseShell(m, p, e));
  m.scope("nose fittings", () => noseFittings(m, p, e));
  windscreens(m, sp, e);
  beam(m, p, e);
}

/** The body's cab front by height, and its plan: upright and square inside the nose, a raked vee over it. */
export const CAB_TIP: Table = [[Y0, NOSE_END], [WAIST, NOSE_END], [3.08, 7.1], [3.4, 7.1], [3.84, 6.845], [3.88, 6.81], [3.93, 6.73], [3.98, 6.55], [4, 6.35]];
const ANGLES = [22.5, 45, 67.5, 90].map((a) => (a * Math.PI) / 180);
export function cabPlan(y: number, w: number): ReadonlyArray<readonly [number, number]> {
  const upper = y > WAIST + 1e-6, r = Math.min(upper ? 0.08 : 0.01, w * 0.5), k = upper ? VEE : 0, flat = w - r;
  return [[0, 0], [flat, k * flat], ...ANGLES.map((a) => [flat + r * Math.sin(a), k * (flat + r * Math.sin(a)) + r * (1 - Math.cos(a))] as const)];
}
/** The distant model's end: the nose and the cab front in one profile (forward a little: its face is cut flat across the vee). */
export const LOD_TIP: Table = [[Y0, FACE + 0.08], [3.16, FACE + 0.08], [3.36, FACE - 0.15], [3.45, FACE - 0.4], [3.5, 7.06], [3.82, 6.855], [3.93, 6.73], [4, 6.35]];
export function lodPlan(y: number, w: number): ReadonlyArray<readonly [number, number]> {
  const r = Math.min(y <= 3.5 + 1e-6 ? CZ : 0.08, w * 0.5), flat = w - r, back = 0.5 * VEE * flat;
  return [[0, 0], [flat, back], ...ANGLES.map((a) => [flat + r * Math.sin(a), back + r * (1 - Math.cos(a))] as const)];
}
