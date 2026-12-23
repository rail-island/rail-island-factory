// What makes the green CSD Y coach recognisable (docs/models/csd-coaches.md, assets/csd-classic-green/SOURCES.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { csdClassicGreenCoach, csdGreenCoachFar } from "../generator/csdGreenCoach";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

const ID = "proc-vehicle-csd-classic-green-coach";
const VARIANTS = ["classA", "classB"] as const;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const built = Object.fromEntries(
  VARIANTS.map((variant) => {
    const m = csdClassicGreenCoach({ variant });
    const glb = toGlb(ID, m);
    return [variant, { m, glb, tris: readTriangles(glb), nodes: leaves(m.sourceTree(ID, "CSD Classic Green Coach").root) }];
  }),
);
const under = (v: string, id: string) => built[v]!.nodes.filter((n) => n.id.startsWith(`${id}/`) && n.min);
const lo = (ns: LeafNode[], k: number) => Math.min(...ns.map((n) => n.min![k]!));
const hi = (ns: LeafNode[], k: number) => Math.max(...ns.map((n) => n.max![k]!));

describe("the green CSD coach", () => {
  // regression: the frames were 8 cm wide rectangles with sharp corners
  it.each(VARIANTS)("%s: every window has a thin frame with rounded corners", (v) => {
    const frames = built[v]!.tris.filter((t) => t.material === "frame");
    for (const s of ["right", "left"])
      for (let k = 1; k <= (v === "classA" ? 11 : 12); k++) {
        const [f, g] = [under(v, `body/${s}-side/window-${k}/frame`), under(v, `body/${s}-side/window-${k}/glass`)];
        expect(lo(g, 0) - lo(f, 0), `${s} ${k}`).toBeLessThan(0.06);
        // no frame vertex stands within 3 cm of the outline's corner
        const [x, y] = [lo(f, 0), lo(f, 1)];
        const near = frames.flatMap((t) => t.p).filter((p) => (s === "right" ? p[2] > 0 : p[2] < 0) && Math.hypot(p[0] - x, p[1] - y) < 0.03);
        expect(near, `${s} ${k}`).toEqual([]);
      }
  });

  // regression: the numerals were 0.55 m high; the photographed Ba's is 0.21 m, between the toilet and the next window
  it.each(VARIANTS)("%s: small class numerals, clear of the windows", (v) => {
    for (const s of ["right", "left"]) {
      const marks = under(v, `body/${s}-side/class-marks`);
      expect(marks).toHaveLength(2);
      for (const n of marks) {
        expect(n.max![1]! - n.min![1]!).toBeLessThan(0.25);
        for (let k = 1; k <= 12; k++) {
          const f = under(v, `body/${s}-side/window-${k}/frame`);
          if (f.length) expect(n.max![0]! < lo(f, 0) || n.min![0]! > hi(f, 0)).toBe(true);
        }
      }
    }
  });

  // regression: the yellow line ran round the whole coach, 2nd class too
  it("marks the first class alone with the yellow line, between the doors", () => {
    const line = (v: string) => built[v]!.tris.filter((t) => t.material === "yellow" && t.p.every((p) => p[1] > 3)).flatMap((t) => t.p.map((p) => p[0]));
    expect(line("classB")).toEqual([]);
    expect(Math.min(...line("classA"))).toBeCloseTo(-10.75, 2);
    expect(Math.max(...line("classA"))).toBeCloseTo(10.75, 2);
  });

  it.each(VARIANTS)("%s: a black sole bar from door to door, green ends up to the crown", (v) => {
    const sole = under(v, "body/sole-band");
    expect(hi(sole, 1)).toBeCloseTo(1.12, 2);
    const wall = built[v]!.tris.filter((t) => t.material === "green" && t.p.every((p) => Math.abs(p[0] - 12.05) < 1e-3));
    expect(Math.max(...wall.flatMap((t) => t.p.map((p) => p[1])))).toBeGreaterThan(4);
  });

  // regression: the bogies were thin bars with bare wheels
  it.each(VARIANTS)("%s: deep bogie beams, springs beside each axle box, dark wheels", (v) => {
    const tris = built[v]!.tris;
    const beam = tris.filter((t) => t.material === "bogie" && t.p.every((p) => Math.abs(Math.abs(p[2]) - 1.07) < 1e-3)).flatMap((t) => t.p).filter((p) => Math.abs(p[0] - 8.55) < 1e-3);
    expect(Math.max(...beam.map((p) => p[1])) - Math.min(...beam.map((p) => p[1]))).toBeCloseTo(0.2, 2);
    // the springs stand outside the wheels, on both sides of the axle at 9.8
    for (const x of [9.51, 10.09]) expect(tris.some((t) => t.material === "spring" && t.p.every((p) => Math.abs(p[0] - x) < 0.16 && p[2] > 0.82))).toBe(true);
  });

  it.each(VARIANTS)("%s stays within the budget, without overlaps or holes", (v) => {
    const { m, glb, tris } = built[v]!;
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0.6, 0.4, -1], [1, 0.1, 0.05]] as Array<[number, number, number]>)
      expect(insideSeen(tris.map((t) => t.p), dir, 0.04).filter((p) => p[1]! > 0.9)).toEqual([]);
    const low = csdGreenCoachFar({ variant: v });
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    const far = readTriangles(toGlb(ID, low));
    expect(new Set(far.map((t) => t.material)).has("yellow")).toBe(v === "classA");
    expect(findCoplanarOverlaps(toGlb(ID, low))).toEqual([]);
  });
});
