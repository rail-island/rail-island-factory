import { describe, expect, it } from "vitest";
import { M240_NUMBER, m240, m240Lod } from "../generator/dmuM240";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const mesh = m240();
const tree = mesh.sourceTree("proc-vehicle-csd-m240", "CSD M 240.0");
const nodes = leaves(tree.root);
const at = (prefix: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && n.min && (!mat || n.material === mat));
  expect(ns.length, prefix).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { ns, lo, hi };
};
const rgb = (mat: string) => { const h = tree.colors[tree.materials.indexOf(mat)]!; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]; };

describe("CSD M 240.0, drawn from its photographs", () => {
  // regression: each end was a flat facetted box with a full-height framed red door
  it("rounds each end like half an ellipse, its windscreens wrapping to the sides", () => {
    for (const [end, e] of [["front-end", 1], ["rear-end", -1]] as const) {
      const skin = at(`${end}/skin/`);
      expect(Math.max(e * skin.lo[0]!, e * skin.hi[0]!)).toBeCloseTo(8.81, 1);
      expect(Math.min(e * skin.lo[0]!, e * skin.hi[0]!)).toBeCloseTo(7.84, 1);
      for (const i of [1, 2]) {
        const glass = at(`${end}/skin/windscreen-${i}-glass`);
        const [a, b] = [Math.abs(glass.lo[2]!), Math.abs(glass.hi[2]!)].sort((p, q) => p - q) as [number, number];
        expect(a).toBeLessThan(0.48);
        expect(b).toBeGreaterThan(1.4);
        expect(glass.hi[1]! - glass.lo[1]!).toBeGreaterThan(0.8);
        expect(glass.hi[0]! - glass.lo[0]!).toBeGreaterThan(0.4);
      }
      const middle = at(`${end}/skin/middle-window-glass`);
      expect(middle.hi[2]! - middle.lo[2]!).toBeCloseTo(0.45, 1);
      expect(middle.lo[1]).toBeGreaterThan(2.4);
    }
  });

  it("has round lamps in domed red housings and a round headlight on the roof", () => {
    for (const end of ["front-end", "rear-end"]) {
      for (const i of [1, 2]) {
        const lens = at(`${end}/lamp-${i}/lens/`), dome = at(`${end}/lamp-${i}/housing/`);
        expect(lens.hi[1]! - lens.lo[1]!).toBeCloseTo(0.2, 1);
        expect(lens.hi[1]! - lens.lo[1]!).toBeCloseTo(lens.hi[2]! - lens.lo[2]!, 1);
        expect(dome.hi[1]! - dome.lo[1]!).toBeGreaterThan(0.33);
        expect(new Set(dome.ns.map((n) => n.material))).toEqual(new Set(["red"]));
      }
      const top = at(`${end}/top-lamp/rim/`);
      expect(top.hi[1]! - top.lo[1]!).toBeGreaterThan(0.32);
      expect((top.hi[1]! + top.lo[1]!) / 2).toBeCloseTo(3.3, 1);
    }
  });

  // regression: a greenish cream covered the lower front over a dark maroon
  it("is warm ivory over bright red, the red reaching the front's bottom edge", () => {
    const [r, g, b] = rgb("cream");
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
    const red = rgb("red");
    expect(red[0]).toBeGreaterThan(180);
    expect(red[1]).toBeLessThan(40);
    expect(at("front-end/skin/red").lo[1]).toBeCloseTo(0.545, 2);
    expect(at("front-end/skin/red").hi[1]).toBeCloseTo(1.785, 2);
    expect(M240_NUMBER).toBe("M 240.0113");
  });

  it("gives each side one cab door and only the +Z side the toilet window", () => {
    const right = at("body/right-side/doors/door-1/"), left = at("body/left-side/doors/door-1/");
    expect(right.hi[0]).toBeLessThan(-7.2);
    expect(left.lo[0]).toBeGreaterThan(7.2);
    expect(nodes.filter((n) => n.material === "toiletGlass").every((n) => n.id.startsWith("body/right-side/"))).toBe(true);
  });

  it("hangs full skirts with step wells, and bogies with nothing open behind them", () => {
    expect(at("skirts/", "cream").lo[1]).toBeCloseTo(0.41, 2);
    expect(at("skirts/left-skirt/step-wells/").lo[1]).toBeLessThan(0.5);
    expect(mesh.exteriorTriangleCount()).toBeLessThan(16_000);
    const { json, bin } = parseGlb(mesh.toGlb("x"));
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0.6, 0.4, 1], [-0.6, 0.4, -1]] as Array<[number, number, number]>) expect(insideSeen(tris, dir, 0.08).filter((p) => p[1]! > 0.8)).toEqual([]);
  });

  it("keeps the ends, the paint and the skirt in the distant model", () => {
    const far = leaves(m240Lod().sourceTree("x", "x").root).filter((n) => n.min);
    expect(m240Lod().triangleCount()).toBeLessThanOrEqual(100);
    expect(Math.max(...far.map((n) => n.max![0]!))).toBeGreaterThan(8.6);
    expect(new Set(far.map((n) => n.material))).toEqual(expect.objectContaining(new Set(["red", "cream", "roofCream"])));
  });
});
