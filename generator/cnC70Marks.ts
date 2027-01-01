// The lettering of China Railway's C70 and P70 wagons (cnC70.ts): the stencilled numbers, the small
// Chinese words of the load marks and the overhead line warning, and the railway's emblem, as
// triangles on a side or an end of the wagon.
//
// Stencil digits are heavy strokes with the gap that holds the stencil together, as on C70 1658252
// and P70 3817696; u runs to the right as the reader sees it, v up, both in a unit cell.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText } from "./strokeFont.ts";

type Line = ReadonlyArray<readonly [number, number]>;

/** The stencil's digits and letters: polylines in a unit cell, broken at the stencil's bridges. */
const STENCIL: Record<string, readonly Line[]> = {
  "0": [[[0.4, 1], [0.24, 1], [0.1, 0.86], [0.1, 0.14], [0.24, 0], [0.4, 0]], [[0.6, 1], [0.76, 1], [0.9, 0.86], [0.9, 0.14], [0.76, 0], [0.6, 0]]],
  "1": [[[0.3, 0.86], [0.55, 1], [0.55, 0]]],
  "2": [[[0.1, 0.78], [0.12, 0.88], [0.25, 1], [0.42, 1]], [[0.6, 1], [0.76, 1], [0.9, 0.87], [0.9, 0.66], [0.1, 0.16], [0.1, 0], [0.9, 0]]],
  "3": [[[0.1, 0.84], [0.24, 1], [0.42, 1]], [[0.6, 1], [0.76, 1], [0.9, 0.88], [0.9, 0.64], [0.74, 0.52], [0.9, 0.38], [0.9, 0.12], [0.76, 0], [0.6, 0]], [[0.42, 0], [0.24, 0], [0.1, 0.16]], [[0.42, 0.52], [0.74, 0.52]]],
  "5": [[[0.9, 1], [0.14, 1], [0.1, 0.58], [0.4, 0.58]], [[0.58, 0.62], [0.76, 0.6], [0.9, 0.46], [0.9, 0.14], [0.76, 0], [0.58, 0]], [[0.4, 0], [0.22, 0], [0.1, 0.14]]],
  "6": [[[0.4, 1], [0.24, 1], [0.1, 0.86], [0.1, 0.14], [0.24, 0], [0.4, 0]], [[0.6, 1], [0.76, 1], [0.9, 0.86]], [[0.34, 0.56], [0.76, 0.56], [0.9, 0.44], [0.9, 0.14], [0.76, 0], [0.6, 0]]],
  "7": [[[0.1, 1], [0.9, 1], [0.45, 0]]],
  "8": [[[0.42, 1], [0.24, 1], [0.12, 0.88], [0.12, 0.64], [0.24, 0.52], [0.1, 0.38], [0.1, 0.13], [0.24, 0], [0.42, 0]], [[0.58, 1], [0.76, 1], [0.88, 0.88], [0.88, 0.64], [0.76, 0.52], [0.9, 0.38], [0.9, 0.13], [0.76, 0], [0.58, 0]], [[0.24, 0.52], [0.42, 0.52]], [[0.58, 0.52], [0.76, 0.52]]],
  "9": [[[0.6, 0], [0.76, 0], [0.9, 0.14], [0.9, 0.86], [0.76, 1], [0.6, 1]], [[0.4, 0], [0.24, 0], [0.1, 0.14]], [[0.66, 0.44], [0.24, 0.44], [0.1, 0.56], [0.1, 0.86], [0.24, 1], [0.4, 1]]],
  C: [[[0.42, 1], [0.24, 1], [0.1, 0.86], [0.1, 0.14], [0.24, 0], [0.42, 0]], [[0.6, 1], [0.76, 1], [0.9, 0.86], [0.9, 0.72]], [[0.6, 0], [0.76, 0], [0.9, 0.14], [0.9, 0.28]]],
  P: [[[0.12, 0], [0.12, 1]], [[0.32, 1], [0.74, 1], [0.9, 0.87], [0.9, 0.58], [0.74, 0.45], [0.32, 0.45]]],
};

/** The Chinese characters of the load marks and the warning, as strokes in a unit cell, by their reading. */
const HAN: Record<string, readonly Line[]> = {
  // the load marks: load, tare, volume, length factor
  zai: [[[0.05, 0.86], [0.6, 0.86]], [[0.3, 1], [0.3, 0.7]], [[0, 0.7], [0.98, 0.7]], [[0.08, 0.5], [0.56, 0.5]], [[0.3, 0.64], [0.3, 0]], [[0.04, 0.26], [0.58, 0.26]], [[0.68, 1], [0.76, 0.35], [0.98, 0.02]], [[0.94, 0.5], [0.6, 0.05]], [[0.82, 0.96], [0.94, 0.84]]],
  zhong: [[[0.15, 0.95], [0.85, 0.99]], [[0, 0.82], [1, 0.82]], [[0.14, 0.7], [0.86, 0.7], [0.86, 0.34], [0.14, 0.34], [0.14, 0.7]], [[0.14, 0.52], [0.86, 0.52]], [[0.5, 0.97], [0.5, 0.02]], [[0.1, 0.18], [0.9, 0.18]], [[0, 0.02], [1, 0.02]]],
  zi: [[[0.52, 1], [0.4, 0.84]], [[0.14, 0.82], [0.86, 0.82], [0.86, 0.02], [0.14, 0.02], [0.14, 0.82]], [[0.14, 0.56], [0.86, 0.56]], [[0.14, 0.29], [0.86, 0.29]]],
  rong: [[[0.5, 1], [0.5, 0.88]], [[0.04, 0.7], [0.06, 0.86], [0.94, 0.86], [0.96, 0.7]], [[0.38, 0.76], [0.2, 0.58]], [[0.62, 0.76], [0.8, 0.58]], [[0.5, 0.66], [0.02, 0.28]], [[0.5, 0.66], [0.98, 0.28]], [[0.26, 0.32], [0.74, 0.32], [0.74, 0.02], [0.26, 0.02], [0.26, 0.32]]],
  ji: [[[0.4, 0.96], [0.08, 0.88]], [[0, 0.68], [0.46, 0.68]], [[0.24, 0.9], [0.24, 0]], [[0.22, 0.6], [0.02, 0.26]], [[0.28, 0.56], [0.46, 0.38]], [[0.56, 0.9], [0.94, 0.9], [0.94, 0.4], [0.56, 0.4], [0.56, 0.9]], [[0.66, 0.26], [0.5, 0.02]], [[0.84, 0.26], [1, 0.02]]],
  huan: [[[0, 0.72], [0.38, 0.72]], [[0.2, 1], [0.2, 0.04], [0.08, 0.1]], [[0, 0.36], [0.38, 0.48]], [[0.62, 1], [0.44, 0.74]], [[0.56, 0.88], [0.84, 0.88], [0.76, 0.72]], [[0.5, 0.7], [0.94, 0.7], [0.94, 0.38]], [[0.5, 0.7], [0.5, 0.38]], [[0.4, 0.36], [1, 0.36]], [[0.72, 0.68], [0.7, 0.34], [0.42, 0]], [[0.72, 0.34], [1, 0]]],
  chang: [[[0.84, 0.94], [0.42, 0.66]], [[0, 0.52], [1, 0.52]], [[0.26, 1], [0.26, 0.04], [0.5, 0.18]], [[0.48, 0.5], [1, 0.02]]],
  // the warning: mind the overhead line when working here
  jie: [[[0, 0.72], [0.34, 0.72]], [[0.18, 1], [0.18, 0.04], [0.06, 0.1]], [[0, 0.36], [0.34, 0.48]], [[0.7, 1], [0.7, 0.88]], [[0.42, 0.86], [0.98, 0.86]], [[0.56, 0.8], [0.6, 0.64]], [[0.84, 0.8], [0.78, 0.64]], [[0.38, 0.6], [1, 0.6]], [[0.38, 0.38], [1, 0.38]], [[0.68, 0.56], [0.52, 0.24], [0.94, 0]], [[0.86, 0.38], [0.74, 0.14], [0.42, 0]]],
  chu: [[[0.2, 1], [0.02, 0.72]], [[0.14, 0.88], [0.36, 0.88], [0.3, 0.74]], [[0.08, 0.72], [0.44, 0.72], [0.44, 0], [0.36, 0.04]], [[0.08, 0.72], [0.08, 0.2], [0, 0]], [[0.08, 0.5], [0.44, 0.5]], [[0.08, 0.28], [0.44, 0.28]], [[0.54, 0.74], [0.96, 0.74], [0.96, 0.38], [0.54, 0.38], [0.54, 0.74]], [[0.75, 1], [0.75, 0.08]], [[0.5, 0.04], [0.98, 0.12]]],
  wang: [[[0.06, 0], [0.06, 0.94], [0.94, 0.94], [0.94, 0.02], [0.82, 0.06]], [[0.2, 0.76], [0.46, 0.2]], [[0.44, 0.78], [0.18, 0.2]], [[0.56, 0.76], [0.82, 0.2]], [[0.8, 0.78], [0.54, 0.2]]],
  xia: [[[0, 0.94], [1, 0.94]], [[0.48, 0.94], [0.48, 0]], [[0.52, 0.66], [0.84, 0.44]]],
  cao: [[[0, 0.72], [0.32, 0.72]], [[0.18, 1], [0.18, 0.04], [0.06, 0.1]], [[0, 0.36], [0.32, 0.48]], [[0.52, 0.98], [0.86, 0.98], [0.86, 0.8], [0.52, 0.8], [0.52, 0.98]], [[0.42, 0.7], [0.64, 0.7], [0.64, 0.5], [0.42, 0.5], [0.42, 0.7]], [[0.74, 0.7], [0.96, 0.7], [0.96, 0.5], [0.74, 0.5], [0.74, 0.7]], [[0.36, 0.36], [1, 0.36]], [[0.68, 0.48], [0.68, 0]], [[0.64, 0.34], [0.4, 0.04]], [[0.72, 0.34], [0.98, 0.04]]],
  zuo: [[[0.3, 1], [0.02, 0.52]], [[0.18, 0.74], [0.18, 0]], [[0.56, 1], [0.36, 0.62]], [[0.48, 0.8], [1, 0.8]], [[0.64, 0.8], [0.64, 0]], [[0.64, 0.54], [0.94, 0.54]], [[0.64, 0.28], [0.94, 0.28]]],
  zhu: [[[0.06, 0.94], [0.22, 0.82]], [[0, 0.64], [0.16, 0.52]], [[0.04, 0.02], [0.24, 0.36]], [[0.58, 1], [0.7, 0.86]], [[0.36, 0.78], [0.98, 0.78]], [[0.42, 0.44], [0.94, 0.44]], [[0.66, 0.78], [0.66, 0.03]], [[0.32, 0.03], [1, 0.03]]],
  yi: [[[0.5, 1], [0.5, 0.9]], [[0.1, 0.88], [0.9, 0.88]], [[0.32, 0.84], [0.36, 0.74]], [[0.68, 0.84], [0.64, 0.74]], [[0, 0.71], [1, 0.71]], [[0.2, 0.6], [0.8, 0.6], [0.8, 0.34], [0.2, 0.34], [0.2, 0.6]], [[0.2, 0.47], [0.8, 0.47]], [[0.1, 0.24], [0.02, 0.06]], [[0.3, 0.24], [0.32, 0.03], [0.72, 0.03], [0.74, 0.12]], [[0.5, 0.26], [0.58, 0.14]], [[0.84, 0.24], [0.98, 0.08]]],
  an: [[[0.5, 1], [0.5, 0.88]], [[0.04, 0.68], [0.06, 0.86], [0.94, 0.86], [0.96, 0.68]], [[0, 0.48], [1, 0.48]], [[0.46, 0.74], [0.24, 0.26], [0.92, 0]], [[0.74, 0.48], [0.56, 0.16], [0.06, 0]]],
  quan: [[[0.5, 1], [0, 0.56]], [[0.5, 1], [1, 0.56]], [[0.24, 0.56], [0.76, 0.56]], [[0.18, 0.3], [0.82, 0.3]], [[0.5, 0.56], [0.5, 0.03]], [[0.04, 0.03], [0.96, 0.03]]],
};

/** Where a mark is painted: (u right as read, v up) to the model. */
export type Wall = (u: number, v: number) => Vec3;

/** The wall of side s at z = s * zw, u along the side as seen from outside it. */
export function sideWall(s: number, zw: number): Wall {
  return (u, v) => [s * u, v, s * zw];
}

/** The wall of end e at x = e * xw, u to the right as seen from ahead of it. */
export function endWall(e: number, xw: number): Wall {
  return (u, v) => [e * xw, v, -e * u];
}

/** Polylines as bars t wide, from the cell's corner (u0, v0), w by h. */
function bars(m: MeshBuilder, mat: string, wall: Wall, lines: readonly Line[], u0: number, v0: number, w: number, h: number, t: number): void {
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]!, b = line[i]!;
      const ax = u0 + a[0] * w, ay = v0 + a[1] * h, bx = u0 + b[0] * w, by = v0 + b[1] * h;
      const l = Math.hypot(bx - ax, by - ay);
      const dx = ((bx - ax) / l) * (t / 2), dy = ((by - ay) / l) * (t / 2);
      // overrun only where the line goes on, so that the stencil's bridges stay open
      const p = i > 1 ? 0.7 : 0, q = i + 1 < line.length ? 0.7 : 0;
      m.quad(mat, wall(ax - dx * p + dy, ay - dy * p - dx), wall(bx + dx * q + dy, by + dy * q - dx), wall(bx + dx * q - dy, by + dy * q + dx), wall(ax - dx * p - dy, ay - dy * p + dx));
    }
}

/** Stencilled text from u0 to the right, its foot at v0, h tall, each character w wide. */
export function stencil(m: MeshBuilder, mat: string, wall: Wall, text: string, u0: number, v0: number, h: number, w: number, gap: number, t = h * 0.18): void {
  for (let i = 0; i < text.length; i++) {
    const g = STENCIL[text.charAt(i)];
    if (!g) throw new Error(`no stencil for "${text.charAt(i)}"`);
    bars(m, mat, wall, g, u0 + i * (w + gap), v0 + t / 2, w, h - t, t);
  }
}

/** Chinese characters, named by their readings, from u0 to the right, each h tall and wide. */
export function han(m: MeshBuilder, mat: string, wall: Wall, text: readonly string[], u0: number, v0: number, h: number, gap = h * 0.16): void {
  for (let i = 0; i < text.length; i++) {
    const g = HAN[text[i]!];
    if (!g) throw new Error(`no strokes for ${text[i]!}`);
    bars(m, mat, wall, g, u0 + i * (h + gap), v0, h, h, h * 0.1);
  }
}

/** A flat ring about (u, v), or part of one from angle a0 to a1. */
export function ringMark(m: MeshBuilder, mat: string, wall: Wall, u: number, v: number, ro: number, ri: number, n: number, a0 = 0, a1 = Math.PI * 2): void {
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n;
    const P = (r: number, t: number): Vec3 => wall(u + r * Math.cos(t), v + r * Math.sin(t));
    m.quad(mat, P(ri, a), P(ro, a), P(ro, b), P(ri, b));
  }
}

/** China Railway's emblem about (u, v), r to its outer edge: the wheel open at its foot round the rail's section. */
export function emblem(m: MeshBuilder, mat: string, wall: Wall, u: number, v: number, r: number): void {
  const box = (u0: number, u1: number, v0: number, v1: number): void =>
    m.quad(mat, wall(u + u0 * r, v + v0 * r), wall(u + u1 * r, v + v0 * r), wall(u + u1 * r, v + v1 * r), wall(u + u0 * r, v + v1 * r));
  ringMark(m, mat, wall, u, v, r, r * 0.78, 18, -0.9, Math.PI + 0.9);
  // the rail: its head, its web and its wide foot
  box(-0.36, 0.36, 0.08, 0.38);
  box(-0.1, 0.1, -0.84, 0.08);
  box(-0.6, 0.6, -1.06, -0.84);
}

/** The load marks' five lines (load, tare, volume, the inside measures, the length factor), h tall, each line's foot at its own height; each on its own wall, for the P70 paints them over a pressing. */
export function loadMarks(m: MeshBuilder, walls: readonly Wall[], u: number, feet: readonly number[], h: number, lines: readonly string[]): void {
  const names: ReadonlyArray<readonly string[]> = [["zai", "zhong"], ["zi", "zhong"], ["rong", "ji"], [], ["huan", "chang"]];
  for (let i = 0; i < lines.length; i++) {
    const wall = walls[i]!, v = feet[i]!, line = lines[i]!, name = names[i]!;
    const cw = name.length === 0 ? h * 0.5 : h * 0.62, gap = h * 0.18, u0 = name.length === 0 ? u : u + h * 2.9;
    if (name.length > 0) han(m, "wgInk", wall, name, u, v, h, h * 0.12);
    const pts = strokeText(line, u0, v, h, cw, gap, false, h * 0.15);
    for (let k = 0; k + 2 < pts.length; k += 3) {
      const a = pts[k]!, b = pts[k + 1]!, c = pts[k + 2]!;
      const ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) >= 0;
      m.tri("wgInk", wall(a[0], a[1]), ccw ? wall(b[0], b[1]) : wall(c[0], c[1]), ccw ? wall(c[0], c[1]) : wall(b[0], b[1]));
    }
    // cubic metres
    if (line.charAt(line.length - 1) === "m") m.quad("wgInk", wall(u0 + line.length * (cw + gap), v + h * 0.75), wall(u0 + line.length * (cw + gap) + h * 0.2, v + h * 0.75), wall(u0 + line.length * (cw + gap) + h * 0.2, v + h * 1.1), wall(u0 + line.length * (cw + gap), v + h * 1.1));
  }
}
