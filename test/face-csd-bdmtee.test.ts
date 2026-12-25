// What makes the CSD Bdmtee recognisable (docs/models/csd-coaches.md, assets/csd-bdmtee/SOURCES.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { csdBdmtee, csdBdmteeFar } from "../generator/csdBdmtee";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

const ID = "proc-vehicle-csd-bdmtee";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const mesh = csdBdmtee();
const glb = toGlb(ID, mesh);
const tris = readTriangles(glb);
const nodes = leaves(mesh.sourceTree(ID, "CSD Bdmtee").root);
const under = (id: string) => nodes.filter((n) => n.id.startsWith(`${id}/`) && n.min);
const lo = (ns: LeafNode[], k: number) => Math.min(...ns.map((n) => n.min![k]!));
const hi = (ns: LeafNode[], k: number) => Math.max(...ns.map((n) => n.max![k]!));
const SIDES = ["right", "left"];

describe("the CSD Bdmtee", () => {
  // regression: the frames were 7 cm wide rectangles with sharp corners, every one of them split
  it("has round-cornered window frames, three panes a side undivided", () => {
    for (const s of SIDES) {
      const whole: number[] = [];
      for (let k = 1; k <= 14; k++) {
        const w = `body/${s}-side/window-${k}`;
        const [x, y] = [lo(under(`${w}/frame`), 0), lo(under(`${w}/frame`), 1)];
        const near = tris.filter((t) => t.material === "frame").flatMap((t) => t.p).filter((p) => (s === "right" ? p[2] > 0 : p[2] < 0) && Math.hypot(p[0] - x, p[1] - y) < 0.03);
        expect(near, `${s} ${k}`).toEqual([]);
        if (!under(`${w}/sash`).length) whole.push(k);
      }
      expect(whole).toEqual([2, 7, 13]);
    }
  });

  // regression: the panes were 0.5 m wide and 0.6 m apart
  it("has tall wide door panes close to the joint of the leaves", () => {
    for (const s of SIDES)
      for (const d of [1, 2]) {
        const [a, b] = [1, 2].map((k) => under(`body/${s}-side/door-${d}/window-${k}/frame`));
        const [first, second] = lo(a!, 0) < lo(b!, 0) ? [a!, b!] : [b!, a!];
        expect(lo(second, 0) - hi(first, 0)).toBeLessThan(0.4);
        for (const p of [first, second]) {
          expect(hi(p, 0) - lo(p, 0)).toBeGreaterThan(0.55);
          expect(hi(p, 1) - lo(p, 1)).toBeGreaterThan(1.05);
        }
      }
  });

  // regression: the bogies were one thin beam with bare pale wheels
  it("has springs outside the wheels, dampers and red-capped axle boxes on its bogies", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const at = (mat: string) => tris.filter((t) => t.material === mat && t.p.every((p) => p[0] * e > 7 && p[2] * s > 0.8 && p[1] < 1));
        for (const mat of ["spring", "damper", "lampCock"]) expect(at(mat).length, mat).toBeGreaterThan(0);
        const beam = at("bogie").flatMap((t) => t.p.map((p) => p[1]));
        expect(Math.max(...beam) - Math.min(...beam)).toBeGreaterThan(0.6);
      }
  });

  it("stays CSD green, lettered in yellow, without the CD emblem", () => {
    const mats = new Set(nodes.map((n) => n.material));
    expect(mats.has("green") && mats.has("marking")).toBe(true);
    expect(mats.has("white")).toBe(false);
    for (const s of SIDES) {
      expect(under(`body/${s}-side/class-marks`)).toHaveLength(2);
      expect(under(`body/${s}-side/emblem`)).toEqual([]);
    }
  });

  it("is centred across, within the budget, without overlaps or holes", () => {
    const z = tris.flatMap((t) => t.p.map((p) => p[2]));
    expect(z.reduce((a, b) => Math.max(a, b)) + z.reduce((a, b) => Math.min(a, b))).toBeCloseTo(0, 5);
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0.6, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as Array<[number, number, number]>)
      expect(insideSeen(tris.map((t) => t.p), dir, 0.04)).toEqual([]);
    const far = csdBdmteeFar();
    expect(far.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(toGlb(ID, far))).toEqual([]);
  });
});
