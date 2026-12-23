import { describe, expect, it } from "vitest";
import { BAM_NUMBER, csdBam, csdBamLod } from "../generator/csdBam";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const mesh = csdBam();
const nodes = leaves(mesh.sourceTree("proc-vehicle-csd-bam", "CSD Bam").root);
const { json, bin } = parseGlb(mesh.toGlb("x"));
const tris = collectTriangles(json, bin);
const at = (prefix: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && n.min && (!mat || n.material === mat));
  expect(ns.length, prefix).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { ns, lo, hi };
};
const ENDS = [["front-end", 1], ["rear-end", -1]] as const;

describe("CSD Bam, drawn from its photographs", () => {
  // regression: each end was a flat face with chamfered corners under a thin, flat-cut roof
  it("draws the sides in over the doors to a rounded end, the roof rounded down to it", () => {
    for (const [end, e] of ENDS) {
      const skin = tris.filter((t) => t.material === "red").flatMap((t) => t.p).filter((p) => p[0]! * e > 10 && p[0]! * e < 10.43);
      const reach = (lat: number) => Math.max(...skin.filter((p) => Math.abs(Math.abs(p[2]!) - lat) < 0.09).map((p) => p[0]! * e));
      expect(reach(0)).toBeGreaterThan(10.4);
      expect(reach(0) - reach(0.86)).toBeGreaterThan(0.05);
      expect(reach(0.86) - reach(1.19)).toBeGreaterThan(0.1);
      expect(Math.max(...skin.map((p) => Math.abs(p[2]!)))).toBeLessThan(1.25);
      const glass = at(`${end}/end-windows/window-1/glass`);
      expect(glass.hi[1]! - glass.lo[1]!).toBeCloseTo(0.81, 1);
      const roof = tris.filter((t) => t.material === "roof").flatMap((t) => t.p);
      const top = (x: number) => Math.max(...roof.filter((p) => p[0]! * e > x).map((p) => p[1]!));
      expect(top(8.5)).toBeCloseTo(3.72, 2);
      expect(top(10.2)).toBeLessThan(3.55);
    }
  });

  // regression: wheels and buffers stood exposed under a bare beam
  it("carries a grey apron round the end and under the doors, cut away over the bogie", () => {
    for (const [end, e] of ENDS) {
      const face = at(`${end}/skin/apron`);
      expect(face.lo[1]).toBeCloseTo(0.42, 2);
      expect(face.hi[1]).toBeGreaterThan(0.85);
      for (const side of ["right", "left"]) {
        const apron = at(`skirts/${e > 0 ? "front" : "rear"}-${side}/apron`, "apron");
        expect(apron.lo[1]).toBeCloseTo(0.42, 2);
        expect(Math.min(e * apron.lo[0]!, e * apron.hi[0]!)).toBeCloseTo(7.5, 2);
      }
      for (const i of [1, 2]) {
        const lamp = at(`${end}/lamps/lamp-${i}`, "lampRed");
        expect((lamp.lo[1]! + lamp.hi[1]!) / 2).toBeCloseTo(1.48, 2);
      }
    }
  });

  it("has twelve large windows a side between its doors, and its number", () => {
    for (const side of ["right", "left"]) for (let i = 1; i <= 12; i++) {
      const w = at(`body/${side}-side/window-${i}/frame`);
      expect(w.hi[0]! - w.lo[0]!).toBeCloseTo(0.96, 2);
      expect(w.hi[1]! - w.lo[1]!).toBeGreaterThan(0.8);
      expect(w.hi[1]).toBeGreaterThan(2.85);
    }
    expect(BAM_NUMBER.number).toBe("Bam 5159");
  });

  // regression: the paint's edge on a row of the skin left facets without area, whose nodes had no bounds
  it("draws no part without area", () => {
    expect(nodes.filter((n) => !n.max).map((n) => n.id)).toEqual([]);
  });

  it("keeps the end doors shut and stays in its gauge and budget with nothing open", () => {
    expect(mesh.animations().filter((c) => c.drive.drive === "door").every((c) => c.tracks.every((t) => !t.node.includes("end")))).toBe(true);
    expect(mesh.exteriorTriangleCount()).toBeLessThan(16_000);
    expect(Math.max(...tris.flatMap((t) => t.p).map((p) => Math.abs(p[2]!)))).toBeLessThan(1.55);
    for (const dir of [[0.6, 0.4, 1], [-0.6, 0.4, -1]] as Array<[number, number, number]>) expect(insideSeen(tris.map((t) => t.p), dir, 0.08).filter((p) => p[1]! > 1.1)).toEqual([]);
  });

  it("keeps the ends, the paint and the roof in the distant model", () => {
    const low = csdBamLod();
    const far = leaves(low.sourceTree("x", "x").root).filter((n) => n.min);
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(Math.max(...far.map((n) => n.max![0]!))).toBeGreaterThan(10.3);
    const mats = new Set(far.map((n) => n.material));
    for (const mat of ["red", "cream", "roof"]) expect(mats.has(mat), mat).toBe(true);
  });
});
