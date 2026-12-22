import { describe, expect, it } from "vitest";
import { csdDsk, csdDskFar } from "../generator/csdDsk";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const mesh = csdDsk();
const nodes = leaves(mesh.sourceTree("proc-vehicle-csd-dsk", "CSD Dsk").root);
const at = (prefix: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && n.min);
  expect(ns.length, prefix).toBeGreaterThan(0);
  const [lo, hi] = [0, 1, 2].map((k) => [Math.min(...ns.map((n) => n.min![k]!)), Math.max(...ns.map((n) => n.max![k]!))]).reduce<[number[], number[]]>((a, [p, q]) => [[...a[0], p!], [...a[1], q!]], [[], []]);
  return { ns, lo, hi };
};

describe("CSD Dsk, the guard's van drawn from its photographs", () => {
  // regression: the framing was near black, which read as crosses dividing the side
  it("frames the side in the body's green, not in black", () => {
    for (const side of ["right", "left"]) {
      const mats = new Set(at(`body/${side}-side/framing/`).ns.map((n) => n.material));
      expect(mats).toEqual(new Set(["post", "brace"]));
    }
    const colors = mesh.sourceTree("x", "x");
    const hex = colors.colors[colors.materials.indexOf("post")]!;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    expect(g!).toBeGreaterThan(1.3 * r!);
    expect(g!).toBeGreaterThan(b!);
    expect(g!).toBeGreaterThan(60);
  });

  it("has the toilet window on the right side only, and a ducket on both", () => {
    const windows = (side: string) => new Set(nodes.filter((n) => n.id.startsWith(`body/${side}-side/window-`)).map((n) => n.id.split("/")[2])).size;
    expect([windows("right"), windows("left")]).toEqual([3, 2]);
    for (const side of ["right", "left"]) {
      const d = at(`body/duckets/${side}-side/`);
      expect(Math.max(-d.lo[2]!, d.hi[2]!)).toBeGreaterThan(1.5);
      expect(Math.max(-d.lo[2]!, d.hi[2]!)).toBeLessThanOrEqual(1.55);
    }
  });

  it("closes the platform with a thin black rail, rods to the roof and steps", () => {
    const rail = at("front-end/railings/");
    expect(new Set(rail.ns.map((n) => n.material))).toEqual(new Set(["iron", "signalRed"]));
    expect(rail.hi[1]).toBeCloseTo(3.3, 1);
    const steps = at("front-end/steps/");
    expect(steps.lo[1]).toBeLessThan(0.5);
    expect(steps.ns.filter((n) => n.material === "tread")).toHaveLength(4);
  });

  it("carries the stove's chimney, footboards at the doors and closed solids", () => {
    expect(at("body/roof-fittings/chimney/").hi[1]).toBeGreaterThan(4.3);
    expect(at("underframe/footboards/").ns.filter((n) => n.material === "tread")).toHaveLength(2);
    expect(mesh.exteriorTriangleCount()).toBeLessThan(16_000);
    const { json, bin } = parseGlb(mesh.toGlb("x"));
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0.6, 0.4, 1], [-0.6, 0.4, -1]] as Array<[number, number, number]>) expect(insideSeen(tris, dir, 0.08)).toEqual([]);
  });

  it("builds the distant model's solids to the full model's length of body and roof", () => {
    const far = leaves(csdDskFar().sourceTree("x", "x").root).filter((n) => n.material === "roof");
    const roof = at("body/roof/");
    expect(Math.min(...far.map((n) => n.min![0]!))).toBeCloseTo(roof.lo[0]!, 3);
    expect(Math.max(...far.map((n) => n.max![1]!))).toBeCloseTo(3.8, 3);
  });
});
