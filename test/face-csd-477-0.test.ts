// What makes the CSD 477.0 "Papousek" recognisable (docs/models/recognisable-steam.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { csd477Spec, CSD477_NUMBER } from "../generator/csd477";
import { designTree, toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type TreeNode } from "../generator/sourceTree";
import { csd477, csd477Lod } from "../generator/steamLocos";
import { insideSeen, type V3 } from "./collision";

type Range = [number, number];
const side = (s: number, r: Range): Range => (s > 0 ? r : [-r[1], -r[0]]);

describe("the CSD 477.0", () => {
  const glb = toGlb("proc-vehicle-csd-477-0", csd477());
  const tris = readTriangles(glb);
  const H = 17.49 / 2;
  /** Triangles of a material wholly inside a box of source metres: x behind the front buffers, y, z. */
  const on = (mat: string, x: Range, y: Range, z: Range = [-9, 9]) =>
    tris.filter((t) => t.material === mat && t.p.every((q) => H - q[0] >= x[0] && H - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));
  const box = (t: typeof tris) => { const { min, max } = triBounds(t); return { x0: H - max[0], x1: H - min[0], y0: min[1], y1: max[1], z0: min[2], z1: max[2] }; };

  it("folds its lined deflectors in over the smokebox", () => {
    for (const s of [-1, 1]) {
      const plate = on("paint", [0.6, 3.3], [2.85, 4.12], side(s, [1.12, 1.55]));
      const b = box(plate);
      expect(b.x0).toBeCloseTo(0.7, 1);
      expect(b.x1).toBeCloseTo(3.23, 1);
      expect(b.y0).toBeCloseTo(2.88, 1);
      expect(b.y1).toBeCloseTo(4.1, 1);
      const reach = (lo: number, hi: number) => Math.max(...plate.flatMap((t) => t.p).filter((q) => q[1] > lo && q[1] < hi).map((q) => Math.abs(q[2])));
      expect(reach(3, 3.7)).toBeCloseTo(1.49, 1);
      expect(reach(4.08, 4.12)).toBeLessThan(1.25);
      expect(on("bronze", [1.2, 1.65], [3.2, 3.7], side(s, [1.45, 1.55])).length).toBeGreaterThan(30);
      expect(on("lining", [0.7, 3.23], [2.88, 4.1], side(s, [1.2, 1.55])).length).toBeGreaterThan(15);
    }
  });

  it("carries the headlight on a blue door, the plate under it and no star", () => {
    const door = box(on("door", [1.4, 1.8], [2.3, 4.4]));
    expect(door.z1 - door.z0).toBeCloseTo(1.76, 1);
    const lens = box(on("lampHead", [0.85, 1], [3, 3.6]));
    expect(lens.z1 - lens.z0).toBeGreaterThan(0.33);
    const plate = box(on("plate", [0.9, 1.1], [2.8, 3.2]));
    expect(plate.z1 - plate.z0).toBeCloseTo(0.57, 1);
    expect(plate.y1).toBeLessThan(lens.y0);
    expect(tris.filter((t) => /star/i.test(t.material))).toEqual([]);
    // the white strap on the engine's left, a slim rail on its right
    const strap = box(on("white", [1.3, 1.8], [2.8, 3.9], [-1.05, -0.4]));
    const rail = box(on("white", [1.3, 1.8], [2.8, 3.9], [0.4, 1.05]));
    expect(strap.z1 - strap.z0).toBeGreaterThan(0.3);
    expect(rail.z1 - rail.z0).toBeLessThan(0.06);
    for (const s of [-1, 1]) expect(on("lampHead", [0.7, 0.85], [1.3, 1.6], side(s, [0.7, 1])).length).toBeGreaterThan(4);
  });

  it("bows a striped guard under both beams", () => {
    for (const x of [[0.6, 1.1], [16.4, 16.95]] as Range[]) {
      const red = box(on("guardRed", x, [0.05, 0.8]));
      expect(red.z1 - red.z0).toBeGreaterThan(1.3);
      expect(red.x1 - red.x0).toBeGreaterThan(0.15);
      expect(on("white", x, [0.05, 0.8], [-0.8, 0.8]).length).toBeGreaterThan(15);
    }
  });

  it("runs one flat crown from the chimney over the cab into the bunker", () => {
    const crown = (x: Range) => box(on("paint", x, [3.9, 4.6], [-1, 1])).y1;
    expect(crown([4.5, 11.3])).toBeCloseTo(4.42, 1);
    expect(crown([11.1, 13.9])).toBeCloseTo(4.43, 1);
    expect(crown([13.4, 16.4])).toBeCloseTo(4.43, 1);
  });

  it("stops the side tanks behind the smokebox and drops the bunker lower than them", () => {
    for (const s of [-1, 1]) {
      const tank = box(on("paint", [3.8, 11.28], [1.9, 3.04], side(s, [0.7, 1.52])));
      expect(tank.x0).toBeCloseTo(3.92, 1);
      expect(tank.y1).toBeCloseTo(3.03, 1);
      expect(on("lining", [3.95, 11.27], [1.95, 3], side(s, [1.49, 1.53])).length).toBeGreaterThanOrEqual(8);
      expect(on("inside", [10.6, 11.1], [1.9, 2.9], side(s, [1.49, 1.53])).length).toBe(6);
      expect(on("plateText", [11.7, 12.5], [2.4, 2.7], side(s, [1.4, 1.54])).length).toBeGreaterThan(20);
      expect(on("lampHead", [16.7, 16.95], [1.35, 1.75], side(s, [0.7, 1.05])).length).toBeGreaterThan(4);
    }
    const edge = (x: Range) => box(on("white", x, [1.2, 2], [-1.51, 1.51])).y0;
    expect(edge([13.4, 16.6])).toBeCloseTo(1.28, 1);
    // the hipped top stands back from the rear wall and carries the plate
    expect(box(on("paint", [13.4, 16.45], [3.02, 4.45], [-1.1, 1.1])).x1).toBeCloseTo(16.3, 1);
    expect(on("plate", [16.25, 16.4], [3.9, 4.35]).length).toBeGreaterThan(0);
    expect(CSD477_NUMBER).toBe("477.043");
  });

  it("is as wide on the left as on the right", () => {
    const { z0, z1 } = box(tris);
    expect(z0).toBeCloseTo(-z1, 5);
    expect(z1 - z0).toBeLessThanOrEqual(3.1);
  });

  it("draws something in every part of its source tree", () => {
    const empty: string[] = [];
    const walk = (n: TreeNode): void => { if (isLeaf(n)) { if (!n.max) empty.push(n.id); } else n.children.forEach(walk); };
    walk(designTree("proc-vehicle-csd-477-0").root);
    expect(empty).toEqual([]);
  });

  it("stands on the published wheelbase, 2'D2'", () => {
    const { wheels } = csd477Spec().gear;
    expect(wheels.map((w) => w.x)).toEqual([1.67, 3.97, 5.47, 7.37, 9.27, 11.27, 13.37, 15.67]);
    expect(wheels.map((w) => w.d)).toEqual([0.88, 0.88, 1.625, 1.625, 1.625, 1.625, 0.88, 0.88]);
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    expect(tris.length).toBeLessThanOrEqual(16000);
    const b = box(tris);
    expect(b.x1 - b.x0).toBeCloseTo(17.49, 2);
    expect(b.z1 - b.z0).toBeLessThanOrEqual(3.1);
    expect(b.y1).toBeLessThanOrEqual(4.7);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const lod = readTriangles(toGlb("lod", csd477Lod()));
    expect(lod.length).toBeGreaterThanOrEqual(50);
    expect(lod.length).toBeLessThanOrEqual(100);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${dir}`).toEqual([]);
  });
});
