// The running gear and the draw gear of the CD Habbillns(s) (cdCargoHabbillns.ts): its
// Y25 Ls(s)d1 bogies from Tatravagonka Poprad, the rectangular OLEO buffers, the screw
// coupling and the brake hoses. Every part is a closed solid. Metres, +X forward, +Y up.
// See docs/models/cd-cargo-habbillns.md.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { chamferedRect } from "./meshCore.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";

/** What the gear is painted with. */
export const HABBILLNS_GEAR_PALETTE: Record<string, MaterialSpec> = {
  bogieFrame: { color: "#47413b", roughness: 0.82 },
  bogieEdge: { color: "#575049", roughness: 0.78 },
  bogieDark: { color: "#1d1b1a", roughness: 0.9 },
  coil: { color: "#5a5149", roughness: 0.7 },
  shoe: { color: "#37302c", roughness: 0.9 },
  tread: { color: "#6a645f", metallic: 0.35, roughness: 0.45 },
  wheelDisc: { color: "#3a2f2b", roughness: 0.85 },
  bufferHead: { color: "#514a46", metallic: 0.25, roughness: 0.55 },
  hook: { color: "#232323", metallic: 0.2, roughness: 0.6 },
  hose: { color: "#1b1b1c", roughness: 0.9 },
  cock: { color: "#b3261f", roughness: 0.55 },
};

const WHEEL_R = 0.46;
/** The axle's height: the 24-sided wheel stands on a flat. */
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / 24);

/** Two numbers, low first. */
const order = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

/** The convex outline (x, y) as a plate on side s, from |z| = a to b. */
function solid(m: MeshBuilder, mat: string, s: number, ring: Ring, a: number, b: number): void {
  const z = side(s, a, b);
  m.sweep(mat, "z", ring, z[0], ring, z[1]);
}

/**
 * The flange of thickness t under (t < 0) or over the open line `line` (x, y), |z| from a to b:
 * one convex piece a stretch, mitred, their joints left open inside.
 */
function flange(m: MeshBuilder, mat: string, s: number, line: Ring, t: number, a: number, b: number): void {
  const at = (p: [number, number], dy: number, z: number): Vec3 => [p[0], p[1] + dy, s * z];
  const last = line.length - 1;
  for (let i = 0; i < last; i++) {
    const p = line[i]!, q = line[i + 1]!;
    const quad = (k: Vec3[], n: Vec3) => m.facets(mat, [k[0]!, k[1]!, k[2]!, k[0]!, k[2]!, k[3]!], n);
    quad([at(p, 0, a), at(q, 0, a), at(q, 0, b), at(p, 0, b)], [0, -Math.sign(t), 0]);
    quad([at(p, t, a), at(q, t, a), at(q, t, b), at(p, t, b)], [0, Math.sign(t), 0]);
    quad([at(p, 0, b), at(q, 0, b), at(q, t, b), at(p, t, b)], [0, 0, s]);
    quad([at(p, 0, a), at(q, 0, a), at(q, t, a), at(p, t, a)], [0, 0, -s]);
  }
  for (const i of [0, last]) {
    const p = line[i]!;
    m.facets(mat, [at(p, 0, a), at(p, 0, b), at(p, t, b), at(p, 0, a), at(p, t, b), at(p, t, a)], [i === 0 ? -1 : 1, 0, 0]);
  }
}

/** A wheelset at x: the axle and two wheels, their treads bright, their discs dished dark. */
function wheelset(m: MeshBuilder, x: number): void {
  m.sweep("wheelDisc", "z", ngon(8, 0.09, 0, x, AXLE_Y), -0.67, ngon(8, 0.09, 0, x, AXLE_Y), 0.67, false);
  for (const s of [-1, 1]) {
    const rim = ngon(24, WHEEL_R, Math.PI / 24, x, AXLE_Y);
    solid(m, "tread", s, rim, 0.665, 0.8);
    const disc = ngon(16, WHEEL_R * 0.9, 0, x, AXLE_Y);
    const pts: Vec3[] = [];
    for (let i = 1; i < 15; i++) for (const k of [0, i, i + 1]) pts.push([disc[k]![0], disc[k]![1], s * 0.805]);
    m.facets("wheelDisc", pts, [0, 0, s]);
  }
}

/** A coil spring standing at (x, z) from y0 to y1, its turns as ridges. */
function coil(m: MeshBuilder, x: number, z: number, y0: number, y1: number, turns: number): void {
  const pitch = (y1 - y0) / turns;
  for (let k = 0; k < turns; k++) {
    const y = y0 + k * pitch;
    m.loft("coil", ngon(6, 0.064, 0, x, z), y, ngon(6, 0.106, 0, x, z), y + pitch * 0.42, false);
    m.loft("coil", ngon(6, 0.106, 0, x, z), y + pitch * 0.42, ngon(6, 0.064, 0, x, z), y + pitch, false);
  }
}

/**
 * The Y25 Ls(s)d1 at x = xc, measured at 347 px/m on photo-eanos-plzen3.jpg (the same maker's
 * bogie) and checked on photo-w2780000-3154: the welded side frame 3.0 m long, its top flange 0.80 m
 * over the rail at the ends and 0.87 m in the middle, its lower flange bowed down to 0.44 m between the axles,
 * two slots and a ribbed opening in its web; round axle box covers 0.34 m across, a free coil
 * spring outside and one under its damper cap inside with the Lenoir link, the keel under both, and the
 * brake hangers with their blocks at either side of each wheel.
 */
export function habbillnsBogie(m: MeshBuilder, xc: number, wb: number): void {
  const half = wb / 2;
  m.bogie(() => {
    for (const dx of [-half, half]) m.scope("wheelset", () => wheelset(m, xc + dx));
    for (const s of [-1, 1]) {
      const box = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, b: number) => block(m, mat, ...order(xc + x0, xc + x1), y0, y1, ...side(s, a, b));
      const at = (pts: Ring): Ring => pts.map((p): [number, number] => [xc + p[0], p[1]]);
      m.scope("side frame", () => {
        for (const e of [-1, 1]) {
          // the web over the axle box, then the strut below the slot down to the bowed middle
          solid(m, "bogieFrame", s, at([[e * 1.49, 0.66], [e * 0.56, 0.645], [e * 0.56, 0.855], [e * 0.69, 0.865], [e * 1.05, 0.833], [e * 1.49, 0.79]]), 1.0, 1.035);
          solid(m, "bogieFrame", s, at([[e * 0.57, 0.75], [e * 0.19, 0.625], [e * 0.19, 0.465], [e * 0.3, 0.51], [e * 0.5, 0.63], [e * 0.57, 0.675]]), 1.002, 1.033);
          // the stiffeners beside the slots and in the middle, and the frame's end plate
          box("bogieEdge", e * 0.69 - 0.013, e * 0.69 + 0.013, 0.66, 0.85, 1.02, 1.1);
          box("bogieEdge", e * 0.19 - 0.013, e * 0.19 + 0.013, 0.47, 0.85, 0.96, 1.085);
          box("bogieFrame", e * 1.47, e * 1.52, 0.64, 0.805, 0.95, 1.1);
        }
        box("bogieFrame", -0.58, 0.58, 0.765, 0.86, 1.003, 1.032);
        box("bogieFrame", -0.18, 0.18, 0.455, 0.6, 1.003, 1.032);
        // the dark of the inside behind the slots
        box("bogieDark", -0.55, 0.55, 0.52, 0.8, 0.9, 0.93);
        flange(m, "bogieEdge", s, at([[-1.5, 0.8], [-1.05, 0.836], [-0.69, 0.874], [0.69, 0.874], [1.05, 0.836], [1.5, 0.8]]), -0.024, 0.93, 1.115);
        flange(m, "bogieEdge", s, at([[-1.47, 0.655], [-0.72, 0.655], [-0.5, 0.635], [-0.3, 0.515], [-0.13, 0.45], [0.13, 0.45], [0.3, 0.515], [0.5, 0.635], [0.72, 0.655], [1.47, 0.655]]), -0.022, 0.94, 1.115);
      });
      for (const dx of [-half, half]) {
        const g = Math.sign(dx);
        const near = (pts: Ring): Ring => pts.map((p): [number, number] => [xc + dx + g * p[0], p[1]]);
        m.scope("axle box", () => {
          // u runs outward from the axle: the box, its arms over the springs, the round cover
          solid(m, "bogieFrame", s, near([[-0.18, 0.31], [0.18, 0.31], [0.19, 0.56], [0.1, 0.635], [-0.1, 0.635], [-0.19, 0.56]]), 0.84, 1.07);
          solid(m, "bogieEdge", s, ngon(12, 0.17, Math.PI / 12, xc + dx, AXLE_Y), 1.06, 1.115);
          solid(m, "bogieFrame", s, ngon(6, 0.06, 0, xc + dx, AXLE_Y), 1.11, 1.14);
          // the white mark painted on the cover
          m.facets("whiteMark", [[xc + dx - 0.02, 0.37, s * 1.144], [xc + dx + 0.02, 0.37, s * 1.144], [xc + dx + 0.02, 0.43, s * 1.144], [xc + dx - 0.02, 0.37, s * 1.144], [xc + dx + 0.02, 0.43, s * 1.144], [xc + dx - 0.02, 0.43, s * 1.144]], [0, 0, s]);
          // the wing both springs stand on, and the keel
          box("bogieFrame", dx - 0.5, dx + 0.5, 0.3, 0.332, 0.91, 1.11);
          solid(m, "bogieFrame", s, near([[-0.3, 0.225], [0.3, 0.225], [0.38, 0.31], [-0.38, 0.31]]), 0.985, 1.035);
          // the guide from the cover up to the frame, and its T-shaped head
          box("bogieEdge", dx - 0.033, dx + 0.033, 0.6, 0.78, 1.075, 1.108);
          box("bogieEdge", dx - 0.085, dx + 0.085, 0.77, 0.805, 1.03, 1.106);
        });
        m.scope("springs", () => {
          coil(m, xc + dx + g * 0.385, s * 1.01, 0.33, 0.6, 3);
          coil(m, xc + dx - g * 0.3, s * 1.01, 0.33, 0.53, 2);
          // the outer spring's seat under the frame, the inner one's damper cap and the link on it
          solid(m, "bogieFrame", s, near([[0.27, 0.58], [0.5, 0.58], [0.5, 0.67], [0.22, 0.67]]), 0.93, 1.1);
          solid(m, "bogieFrame", s, near([[-0.41, 0.51], [-0.19, 0.51], [-0.19, 0.67], [-0.41, 0.67]]), 0.93, 1.118);
          solid(m, "bogieEdge", s, near([[-0.24, 0.41], [-0.19, 0.43], [-0.245, 0.62], [-0.295, 0.6]]), 1.11, 1.138);
        });
        m.scope("brake blocks", () => {
          for (const k of [-1, 1]) {
            solid(m, "shoe", s, near([[k * 0.475, 0.28], [k * 0.55, 0.28], [k * 0.57, 0.6], [k * 0.49, 0.6]]), 0.68, 0.79);
            solid(m, "bogieFrame", s, near([[k * 0.5, 0.2], [k * 0.55, 0.2], [k * 0.66, 0.42], [k * 0.64, 0.64], [k * 0.52, 0.64]]), 0.8, 0.86);
          }
        });
      }
      m.scope("side bearer", () => box("bogieFrame", -0.15, 0.15, 0.72, 0.93, 0.7, 0.9));
    }
    m.scope("bolster", () => {
      block(m, "bogieFrame", xc - 0.24, xc + 0.24, 0.5, 0.74, -1.004, 1.004);
      m.prism("bogieFrame", ngon(8, 0.17, 0, xc, 0), 0.72, 0.95);
      for (const e of [-1, 1]) block(m, "bogieFrame", xc + e * 1.44 - 0.035, xc + e * 1.44 + 0.035, 0.68, 0.76, -0.955, 0.955);
      for (const dx of [-half, half])
        for (const k of [-1, 1]) block(m, "bogieDark", xc + dx + k * 0.6 - 0.03, xc + dx + k * 0.6 + 0.03, 0.41, 0.48, -0.83, 0.83);
      block(m, "bogieDark", xc - 0.34, xc + 0.34, 0.425, 0.465, 0.1, 0.16);
    });
  });
}

/** The two OLEO buffers of end e: rectangular heads 0.58 by 0.38 m with rounded corners, the ram and the brown casing. */
export function habbillnsBuffers(m: MeshBuilder, e: number, head: number, beam: number, y: number, casing: string): void {
  for (const [i, z] of [-0.875, 0.875].entries())
    m.scope(`buffer ${i + 1}`, () => {
      const H = chamferedRect(0.58, 0.38, 0.06, z, y), back = chamferedRect(0.36, 0.28, 0.05, z, y);
      const ram = ngon(10, 0.11, 0, z, y), tube = ngon(12, 0.15, 0, z, y), collar = ngon(12, 0.17, 0, z, y), base = chamferedRect(0.4, 0.36, 0.05, z, y);
      m.sweep("bufferHead", "x", H, e * head, H, e * (head - 0.03));
      m.sweep("bufferHead", "x", H, e * (head - 0.029), back, e * (head - 0.07));
      m.sweep("tread", "x", ram, e * (head - 0.06), ram, e * (head - 0.24), false);
      m.sweep(casing, "x", tube, e * (head - 0.2), tube, e * (beam - 0.01), false);
      m.sweep(casing, "x", collar, e * (head - 0.18), collar, e * (head - 0.24));
      m.sweep(casing, "x", base, e * (beam + 0.035), base, e * (beam - 0.022));
    });
}

/** A bent rod through `pts`. */
export function bent(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 6): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n);
}

/** The draw hook, the screw coupling hanging from it, and on either side a red cock with its hose and the hose's hanging head. */
export function habbillnsDrawGear(m: MeshBuilder, e: number, head: number, beam: number, y: number): void {
  const X = (d: number) => e * d;
  m.scope("coupling", () => {
    block(m, "hook", ...order(X(beam - 0.02), X(beam + 0.04)), y - 0.16, y + 0.12, -0.17, 0.17);
    m.sweep("hook", "z", [[X(beam), y - 0.07], [X(head - 0.3), y - 0.07], [X(head - 0.2), y - 0.02], [X(head - 0.25), y + 0.04], [X(beam), y + 0.04]], -0.035, [[X(beam), y - 0.07], [X(head - 0.3), y - 0.07], [X(head - 0.2), y - 0.02], [X(head - 0.25), y + 0.04], [X(beam), y + 0.04]], 0.035);
    const tip: Ring = [[X(head - 0.27), y - 0.04], [X(head - 0.19), y - 0.02], [X(head - 0.2), y + 0.1], [X(head - 0.25), y + 0.11]];
    m.sweep("hook", "z", tip, -0.032, tip, 0.032);
    const xp = head - 0.33;
    m.rod("hook", [X(xp), y - 0.02, -0.1], [X(xp), y - 0.02, 0.1], 0.025, 6);
    for (const z of [-0.07, 0.07]) {
      m.rod("hook", [X(xp), y - 0.02, z], [X(xp + 0.02), y - 0.27, z], 0.02, 5, false);
      m.rod("hook", [X(xp + 0.02), y - 0.43, z], [X(xp + 0.03), y - 0.68, z * 0.8], 0.02, 5);
    }
    m.rod("hook", [X(xp + 0.02), y - 0.25, 0], [X(xp + 0.02), y - 0.45, 0], 0.03, 6, false);
    for (const dy of [-0.27, -0.43]) m.rod("hook", [X(xp + 0.02), y + dy, -0.095], [X(xp + 0.02), y + dy, 0.095], 0.028, 6);
    m.rod("hook", [X(xp + 0.02), y - 0.35, 0], [X(xp + 0.02), y - 0.37, 0.16], 0.014, 4);
    m.rod("hook", [X(xp + 0.03), y - 0.68, -0.07], [X(xp + 0.03), y - 0.68, 0.07], 0.022, 5);
  });
  m.scope("brake hoses", () => {
    for (const z of [-0.36, 0.36]) {
      m.rod("cock", [X(beam - 0.02), y - 0.02, z], [X(beam + 0.1), y - 0.02, z], 0.035, 6);
      m.rod("cock", [X(beam + 0.05), y, z], [X(beam + 0.05), y + 0.1, z * 0.9], 0.014, 4);
      bent(m, "hose", [[X(beam + 0.08), y - 0.02, z], [X(beam + 0.17), y - 0.16, z * 1.06], [X(beam + 0.18), y - 0.38, z * 1.14], [X(beam + 0.1), y - 0.54, z * 0.98], [X(beam + 0.05), y - 0.5, z * 0.78]], 0.027, 4);
      m.rod("cock", [X(beam + 0.05), y - 0.46, z * 0.76], [X(beam + 0.05), y - 0.58, z * 0.72], 0.036, 5);
    }
  });
}
