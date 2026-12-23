import { describe, expect, it } from "vitest";
import { BALM_NUMBER, csdBalm, csdBalmLod } from "../generator/csdBalm";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const mesh = csdBalm();
const nodes = leaves(mesh.sourceTree("proc-vehicle-csd-balm", "CSD Balm").root);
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

describe("CSD Balm, drawn from its photographs", () => {
  // regression: each end was a flat box with chamfered corners and flat corner windows
  it("rounds each end in plan, one curved pane filling each corner", () => {
    for (const [end, e] of ENDS) {
      const skin = tris.filter((t) => t.material === "red").flatMap((t) => t.p).filter((p) => p[0]! * e > 8.05 && p[0]! * e < 9.1 && Math.abs(p[1]! - 1.1) < 0.01);
      const reach = (lat: number) => Math.max(...skin.filter((p) => Math.abs(Math.abs(p[2]!) - lat) < 0.13).map((p) => p[0]! * e));
      expect(reach(0)).toBeGreaterThan(9.05);
      expect(reach(0) - reach(1.4)).toBeGreaterThan(0.3);
      for (const i of [1, 2]) {
        const glass = at(`${end}/skin/corner-window-${i}-glass`);
        const [a, b] = [Math.abs(glass.lo[2]!), Math.abs(glass.hi[2]!)].sort((p, q) => p - q) as [number, number];
        expect(a).toBeLessThan(0.45);
        expect(b).toBeGreaterThan(1.45);
        expect(glass.hi[0]! - glass.lo[0]!).toBeGreaterThan(0.5);
        expect(glass.hi[1]! - glass.lo[1]!).toBeCloseTo(0.83, 1);
      }
      expect(at(`${end}/roof-dome/`).hi[1]).toBeCloseTo(3.7, 2);
    }
  });

  // regression: the red ended high over a black block, with flat white discs for lamps
  it("draws the red down round the buffers, its lamps in domed housings just over them", () => {
    for (const [end, e] of ENDS) {
      expect(at(`${end}/skin/red`).lo[1]).toBeCloseTo(0.545, 2);
      expect(at(`${end}/skin/skirt-edge`, "cream").lo[1]).toBeLessThan(0.6);
      for (const i of [1, 2]) {
        const lens = at(`${end}/lamp-${i}/lens/`), housing = at(`${end}/lamp-${i}/housing/`, "red"), head = at(`${end}/buffers/buffer-${i}/head/`);
        const y = (lens.lo[1]! + lens.hi[1]!) / 2;
        expect(y).toBeCloseTo(1.49, 1);
        expect(housing.hi[1]! - housing.lo[1]!).toBeGreaterThan(0.2);
        expect(y - (head.lo[1]! + head.hi[1]!) / 2).toBeLessThan(0.5);
        expect(Math.max(e * head.lo[0]!, e * head.hi[0]!)).toBeCloseTo(9.55, 3);
        expect(head.hi[2]! - head.lo[2]!).toBeGreaterThan(head.hi[1]! - head.lo[1]! + 0.08);
      }
    }
  });

  it("keeps the end doors shut: no animation moves them", () => {
    for (const [end] of ENDS) expect(at(`${end}/end-door/leaf-1/`).lo[1]).toBeCloseTo(1.17, 2);
    expect(mesh.animations().filter((c) => c.drive.drive === "door").every((c) => c.tracks.every((t) => !t.node.includes("end")))).toBe(true);
  });

  it("has ten windows a side, the toilet's on the +Z side only, and its number", () => {
    for (const side of ["right", "left"]) expect(new Set(nodes.filter((n) => new RegExp(`^body/${side}-side/window-\\d+/glass`).test(n.id)).map((n) => n.id.split("/")[2])).size).toBe(10);
    const toilet = nodes.filter((n) => n.material === "toiletGlass" && n.min);
    expect(toilet.length).toBeGreaterThan(0);
    expect(toilet.every((n) => n.id.startsWith("body/right-side/window-3/"))).toBe(true);
    expect(BALM_NUMBER.number).toBe("70 54 28-05 676-0");
  });

  it("stays in its budget with nothing open behind the skirts", () => {
    expect(mesh.exteriorTriangleCount()).toBeLessThan(16_000);
    for (const dir of [[0.6, 0.4, 1], [-0.6, 0.4, -1]] as Array<[number, number, number]>) expect(insideSeen(tris.map((t) => t.p), dir, 0.08).filter((p) => p[1]! > 1.1 && p[1]! < 3.6)).toEqual([]);
  });

  it("keeps the ends, the paint and the skirt in the distant model", () => {
    const low = csdBalmLod();
    const far = leaves(low.sourceTree("x", "x").root).filter((n) => n.min);
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(Math.max(...far.map((n) => n.max![0]!))).toBeGreaterThan(8.9);
    expect(new Set(far.map((n) => n.material))).toEqual(expect.objectContaining(new Set(["red", "cream"])));
  });
});
