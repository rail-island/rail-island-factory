// What makes the CP 2500 (generator/cp2500.ts, cp2500Face.ts) recognisable: see docs/models/recognisable-trains.md "cp-2500".
import { describe, expect, it } from "vitest";
import { cp2500 } from "../generator/cp2500";
import { HALF, STRIPE_START, S_SIDE, TIP, X_SIDE, planAt } from "../generator/cp2500Face";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";

type P3 = [number, number, number];
const build = (livery: string) => {
  const g = parseGlb(cp2500({ livery }).toGlb(livery));
  return { tris: collectTriangles(g.json, g.bin) as Array<{ p: P3[]; material?: string; mat?: string }>, json: g.json };
};
const orange = build("orange");
const matOf = (t: unknown): string => {
  const x = t as { material?: unknown; mat?: unknown };
  const v = x.material ?? x.mat;
  return typeof v === "number" ? orange.json.materials![v]!.name! : String(v);
};
const of = (mat: string): P3[][] => orange.tris.filter((t) => matOf(t) === mat).map((t) => t.p);
/** Whether a triangle of `ps` covers (z, y) as seen from ahead of the +x end, or (x, y) from the side `sd`. */
const covers = (ps: P3[][], axis: 0 | 2, a: number, y: number, keep: (p: P3[]) => boolean): boolean =>
  ps.filter(keep).some((t) => {
    const s = [0, 1, 2].map((i) => { const [p, q] = [t[i]!, t[(i + 1) % 3]!]; return (q[axis] - p[axis]) * (y - p[1]) - (q[1] - p[1]) * (a - p[axis]); });
    return s.every((v) => v >= -1e-9) || s.every((v) => v <= 1e-9);
  });

describe("the CP 2500's face and sides", () => {
  it("creases on the centre line and sweeps deep corners back to the side", () => {
    const [mid, edge, side] = [planAt(0, 0), planAt(1, 0), planAt(2, 0)];
    expect(mid[0]).toBeCloseTo(TIP, 6);
    expect(mid[0] - edge[0]).toBeCloseTo(0.1, 2);
    expect(mid[0] - side[0]).toBeGreaterThan(0.6);
    // the dome closes over the brow: the crown is narrower than the wall, not a flat lid on a box
    expect(HALF[HALF.length - 1]![1]).toBeLessThan(1);
  });

  it("wraps glass round each corner, from the face onto the side", () => {
    for (const e of [-1, 1]) {
      const pane = of("glass").filter((t) => t.every((p) => p[0] > 6.5 && e * p[2] > 1.12)).flat();
      const n = pane.map((p) => p[0]);
      expect(Math.max(...n) - Math.min(...n)).toBeGreaterThan(0.35);
    }
  });

  it("runs the stripes unbroken over the corner to the cab door on one side, and stops them on the corner on the other", () => {
    const st = of("stripe").filter((t) => t[0]![0] > 0);
    // the viewer's right of the +x end is -z: white reaches the door at x = 5.36 there only
    expect(Math.min(...st.flat().filter((p) => p[2] < -1.4).map((p) => p[0]))).toBeLessThan(5.45);
    expect(Math.min(...st.flat().filter((p) => p[2] > 0).map((p) => p[0]))).toBeGreaterThan(X_SIDE);
    expect(-STRIPE_START).toBeLessThan(S_SIDE);
    // the same paint just ahead of the join and just behind it, at every height
    const wall = (p: P3[]) => p.every((q) => q[2] < -1.49);
    for (let y = 1.66; y < 2.9; y += 0.04) {
      const near = [6.465, 6.49].map((x) => covers(st, 0, x, y + (6.48 - x), wall));
      expect(near[0]).toBe(near[1]);
    }
  });

  it("carries the CP emblem at the reader's right of each side", () => {
    const e = of("emblem").flat();
    for (const sd of [-1, 1]) {
      const xs = e.filter((p) => sd * p[2] > 0).map((p) => sd * p[0]);
      expect(Math.min(...xs)).toBeGreaterThan(2.7);
      expect(Math.max(...xs)).toBeLessThan(4.4);
    }
  });

  it("shows no inside of a face in the body, in either livery", () => {
    for (const livery of ["orange", "original"]) {
      const tris = build(livery).tris.map((t) => t.p as [P3, P3, P3]);
      for (const dir of [[0, 0.4, 1], [0.6, 0.4, 1], [0.6, 0.6, -1], [1, 0.1, 0.05]] as P3[])
        // (a rail's joint or an insulator's edge may show a point or two; a hole in the skin shows a field of them)
        expect(insideSeen(tris, dir, 0.05).filter((p: number[]) => p[1]! > 1.1).length).toBeLessThan(12);
    }
  });
});
