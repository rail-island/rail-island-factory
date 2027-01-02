// The end of the SBB IC 2000 (sbbIc2000.ts), the same at both ends: the side and roof end in a pale edge
// round a recessed dark wall; out of it, at the upper deck, comes the gangway, a bellows of three thick
// rolls round a closed grey door with a small window; under it the hooded recess with the stairs of the
// lower deck's end, hoses and cables, and the buffers under the body's corners. Read on the A 16-94 055-0's
// open end (Bossiere), on the rolls between the cars at Chur and Visp and the AD 86-94 029-0's end (Brig).
// Places across are given as v, metres to the right of whoever looks at the end; o metres out from |x| = 13.2.
// No photograph shows the tail lamps: their place is assumed.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import type { Pt } from "./sliceLoft.ts";
import { IC_END, IC_FLOOR, IC_FOOT, IC_LENGTH, IC_SECTION, icRounded } from "./sbbIc2000Shell.ts";

/** The coupling plane beyond the sides' end, the wall behind it. */
const OUT = IC_LENGTH / 2 - IC_END;
const WALL = -0.16;
/** The gangway's rolls: half the outline's width, its foot, and the door in it. */
export const IC_GANGWAY = { half: 1.08, foot: 1.98, head: 4.45, door: 0.74, doorFoot: 2.17, doorHead: 4.3 };

export function icEnd(m: MeshBuilder, e: number): void {
  const X = (o: number): number => e * (IC_END + o);
  const z = (v: number): number => -e * v;
  const P = (v: number, y: number, o: number): Vec3 => [X(o), y, z(v)];
  const box = (mat: string, v0: number, v1: number, y0: number, y1: number, o0: number, o1: number): void =>
    block(m, mat, Math.min(X(o0), X(o1)), Math.max(X(o0), X(o1)), y0, y1, Math.min(z(v0), z(v1)), Math.max(z(v0), z(v1)));
  const push = (mat: string, q: readonly Pt[], o0: number, o1: number): void => {
    const ring = q.map(([v, y]): Pt => [z(v), y]);
    m.sweep(mat, "x", ring, Math.min(X(o0), X(o1)), ring, Math.max(X(o0), X(o1)));
  };
  const disc = (mat: string, v: number, y: number, r: number, o0: number, o1: number, n = 12): void => push(mat, ngon(n, r, Math.PI / n, v, y), o0, o1);
  const pipe = (mat: string, r: number, pts: ReadonlyArray<readonly [number, number, number]>): void => {
    for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, P(pts[i]![0], pts[i]![1], pts[i]![2]), P(pts[i + 1]![0], pts[i + 1]![1], pts[i + 1]![2]), r, 5);
  };
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);

  const skin: Pt[] = [[1.4, IC_FLOOR], [1.4, IC_FOOT], ...IC_SECTION.filter((p) => p[1] > 2)];
  const rim = skin.map(([w, y]): Pt => [Math.max(0, w - 0.045), y > 3.5 ? y - 0.045 * Math.min(1, (y - 3.5) / 0.9) : y]);

  m.scope("edge", () => {
    for (const k of [1, -1])
      for (let i = 0; i + 1 < skin.length; i++) {
        const [a, b, c, d] = [skin[i]!, skin[i + 1]!, rim[i + 1]!, rim[i]!];
        const V = (p: Pt, o: number): Vec3 => P(k * p[0], p[1], o);
        quad(a[1] > 3.5 || a[1] < IC_FOOT ? "icEdgeDark" : "icEdge", V(a, 0), V(b, 0), V(c, 0), V(d, 0), [e, 0, 0]);
        // and turns back to the wall
        quad("icEndWall", V(d, 0), V(c, 0), V(c, WALL), V(d, WALL), [0, -Math.abs(c[0] - d[0]) - 1e-4, e * k * Math.abs(c[1] - d[1])]);
      }
    quad("icDark", P(-1.355, IC_FLOOR, 0), P(1.355, IC_FLOOR, 0), P(1.355, IC_FLOOR + 0.05, 0), P(-1.355, IC_FLOOR + 0.05, 0), [e, 0, 0]);
    quad("icEndWall", P(-1.355, IC_FLOOR + 0.05, 0), P(1.355, IC_FLOOR + 0.05, 0), P(1.355, IC_FLOOR + 0.05, WALL), P(-1.355, IC_FLOOR + 0.05, WALL), [0, 1, 0]);
  });
  m.scope("wall", () => {
    for (let i = 0; i + 1 < rim.length; i++) {
      const [a, b] = [rim[i]!, rim[i + 1]!];
      const A = (p: Pt, k: number): Vec3 => P(k * p[0], p[1], WALL);
      if (b[0] < 1e-9) m.facets("icEndWall", [A(a, -1), A(a, 1), A(b, 1)], [e, 0, 0]);
      else quad("icEndWall", A(a, -1), A(a, 1), A(b, 1), A(b, -1), [e, 0, 0]);
    }
  });

  const g = IC_GANGWAY;
  m.scope("gangway", () => {
    // the rolls: one outline swelling three times on its way out
    const half: Pt[] = [[1.06, g.foot], [g.half, 2.06], [g.half, 3.35], [1.05, 3.66], [0.96, 3.94], [0.82, 4.15], [0.6, 4.31], [0.32, 4.41], [0, g.head]];
    const line: Pt[] = [...half, ...[...half].slice(0, -1).reverse().map(([v, y]): Pt => [-v, y])];
    const grow = (k: number): Pt[] => line.map(([v, y]): Pt => [v * (1 - k / g.half), y > 3 ? y - k : y < 2.02 ? y + k : y]);
    const steps: ReadonlyArray<readonly [number, number]> = [[WALL - 0.01, 0.06], [-0.13, 0.015], [-0.07, 0], [-0.025, 0.02], [-0.008, 0.075], [0.01, 0.02], [0.04, 0], [0.085, 0.015], [0.105, 0.075], [0.12, 0.02], [0.145, 0], [0.165, 0.02], [0.178, 0.08]];
    for (let i = 0; i + 1 < steps.length; i++) {
      const [[o0, k0], [o1, k1]] = [steps[i]!, steps[i + 1]!];
      const [p, q] = [grow(k0), grow(k1)];
      for (let j = 0; j < line.length; j++) {
        const t = (j + 1) % line.length;
        const [a, b, c, d] = [P(p[j]![0], p[j]![1], o0), P(p[t]![0], p[t]![1], o0), P(q[t]![0], q[t]![1], o1), P(q[j]![0], q[j]![1], o1)];
        // outward of the outline, tilted with the roll
        const [v, y] = [(line[j]![0] + line[t]![0]) / 2, (line[j]![1] + line[t]![1]) / 2 - 3.2];
        quad("icRoll", a, b, c, d, [e * (k1 - k0) * 6, t === 0 ? -1 : y > 0.1 ? y : 0, z(v) * (t === 0 ? 0 : 1)]);
      }
    }
    // the face round the door and the shut door, with its window and pull
    const face = grow(0.08);
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < face.length; i++) tris.push(P(face[0]![0], face[0]![1], 0.178), P(face[i]![0], face[i]![1], 0.178), P(face[i + 1]![0], face[i + 1]![1], 0.178));
    m.facets("icRollDark", tris, [e, 0, 0]);
    push("icEndDoor", icRounded(-g.door, g.door, g.doorFoot, g.doorHead, 0.08, 1), 0.16, OUT - 0.006);
    push("icRollDark", icRounded(-0.23, 0.2, 3.64, 4.05, 0.05, 1), 0.19, OUT - 0.003);
    const pane = icRounded(-0.2, 0.17, 3.67, 4.02, 0.04, 1).map(([v, y]) => P(v, y, OUT));
    const glass: Vec3[] = [];
    for (let i = 1; i + 1 < pane.length; i++) glass.push(pane[0]!, pane[i]!, pane[i + 1]!);
    m.facets("glass", glass, [e, 0, 0]);
    box("icRollDark", -0.4, 0.4, 3.0, 3.07, 0.19, OUT - 0.002);
    for (const v of [-0.55, -0.1, 0.35]) box("icRollDark", v - 0.06, v + 0.06, 2.3, 2.38, 0.19, OUT - 0.002);
  });

  m.scope("lower wall", () => {
    // the field under the gangway: two posts, the kicking plate, sockets
    box("icEndPanel", -1.3, -0.62, 1.15, 1.93, WALL - 0.01, WALL + 0.03);
    box("icEndPanel", 0.62, 1.3, 1.15, 1.93, WALL - 0.01, WALL + 0.03);
    box("icSlot", -0.56, 0.56, 1.15, 1.93, WALL - 0.01, WALL + 0.02);
    for (const k of [1, -1]) {
      box("icEndDoor", k * 0.56, k * 0.62, 1.14, 1.96, WALL - 0.01, WALL + 0.12);
      box("icEndPanel", k * 1.13, k * 1.25, 2.2, 3.25, WALL - 0.01, WALL + 0.02);
      pipe("icSteel", 0.016, [[k * 1.24, 2.42, WALL], [k * 1.24, 2.42, WALL + 0.09], [k * 1.24, 3.05, WALL + 0.09], [k * 1.24, 3.05, WALL]]);
      // the sockets of the heating line and the control cable, a cable hanging from each
      box("icBox", k * 0.9, k * 1.06, 1.62, 1.8, WALL, WALL + 0.12);
      pipe("icRollDark", 0.026, [[k * 0.98, 1.62, WALL + 0.07], [k * 0.94, 1.38, WALL + 0.12], [k * 0.7, 1.25, WALL + 0.14], [k * 0.46, 1.34, WALL + 0.1], [k * 0.4, 1.56, WALL + 0.02]]);
    }
  });
  m.scope("tail lamps", () => {
    for (const k of [1, -1]) {
      disc("icRollDark", k * 1.18, 1.5, 0.085, WALL, WALL + 0.06, 12);
      disc("icTail", k * 1.18, 1.5, 0.062, WALL + 0.05, WALL + 0.075, 12);
    }
  });

  m.scope("headstock", () => {
    box("icUnder", -1.25, 1.25, 0.84, IC_FLOOR - 0.004, -0.5, -0.24);
    box("icUnder", -0.3, 0.3, 0.72, 0.9, -0.52, -0.22);
    for (const k of [1, -1]) {
      // the buffer under the corner: its box, stem and broad plate
      disc("icBuffer", k * 0.875, 0.95, 0.115, -0.25, -0.02, 12);
      disc("icSteelDark", k * 0.875, 0.95, 0.08, -0.03, OUT - 0.045, 12);
      push("icBuffer", icRounded(k * 0.875 - 0.3, k * 0.875 + 0.3, 0.79, 1.11, 0.07, 1), OUT - 0.05, OUT - 0.012);
      push("icGrease", icRounded(k * 0.875 - 0.2, k * 0.875 + 0.2, 0.83, 1.07, 0.06, 1), OUT - 0.02, OUT);
      // the brake pipes with their cocks
      box("icRed", k * 0.33, k * 0.38, 0.86, 0.94, -0.24, -0.15);
      pipe("icRollDark", 0.027, [[k * 0.355, 0.9, -0.16], [k * 0.37, 0.72, -0.03], [k * 0.4, 0.48, -0.06], [k * 0.44, 0.42, -0.16]]);
      pipe("icRollDark", 0.024, [[k * 0.5, 0.88, -0.24], [k * 0.52, 0.6, -0.1], [k * 0.56, 0.5, -0.2]]);
    }
    // the draw hook and the hanging screw coupling
    box("icSteelDark", -0.05, 0.05, 0.88, 1.0, -0.24, 0.06);
    box("icSteelDark", -0.045, 0.045, 0.94, 1.1, 0.04, 0.12);
    for (const k of [1, -1]) pipe("icSteelDark", 0.02, [[k * 0.075, 0.94, 0.0], [k * 0.075, 0.66, 0.05]]);
    pipe("icSteelDark", 0.03, [[-0.12, 0.66, 0.05], [0.12, 0.66, 0.05]]);
    pipe("icSteelDark", 0.02, [[-0.05, 0.66, 0.05], [-0.05, 0.45, 0.03], [0.05, 0.45, 0.03], [0.05, 0.66, 0.05]]);
  });
}
