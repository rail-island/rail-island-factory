// What makes the CD 842 recognisable (docs/models/cd-842.md, assets/cd-842/SOURCES.md): large windscreens in dark
// rubber close to the gangway door, one driver's door an end and only a narrow window on its other side, the wide
// curved plough, the lamp box faired into the dome, and what sets the two liveries apart.
import { describe, expect, it } from "vitest";
import { BODY_842, cd842 } from "../generator/cd842.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { expectEmittersOnMouths } from "./emitterCheck";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const ENDS = [["front-end", 1], ["rear-end", -1]] as const;

describe.each(["red", "cdBlue"] as const)("CD 842 %s", (livery) => {
  const m = cd842({ livery });
  const all = leaves(m.sourceTree("x", "x").root);
  const of = (re: RegExp, mat?: string): LeafNode[] => all.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, mat?: string): { min: number[]; max: number[] } => {
    const g = of(re, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };

  it.each(ENDS)("%s: large windscreens in thin dark rubber, close to the door", (end) => {
    for (const s of ["left", "right"]) {
      const g = box(new RegExp(`^${end}/cab/windscreens/windscreen-${s}/glass`), "glass"), r = box(new RegExp(`^${end}/cab/windscreens/windscreen-${s}/rubber`), "rubber");
      expect(g.max[1]! - g.min[1]!).toBeGreaterThan(0.9);
      expect(g.max[2]! - g.min[2]!).toBeGreaterThan(0.52);
      expect(r.max[2]! - r.min[2]! - (g.max[2]! - g.min[2]!)).toBeLessThan(0.08);
      const door = box(new RegExp(`^${end}/cab/gangway-door/seal`));
      expect(Math.min(Math.abs(r.min[2]!), Math.abs(r.max[2]!)) - door.max[2]!).toBeLessThan(0.2);
    }
  });

  it.each(ENDS)("%s: a driver's door on the left, a narrow window alone on the right", (end, e) => {
    const door = box(new RegExp(`^${end}/cab-door/joint`)), rails = box(new RegExp(`^${end}/cab-door/handrails`)), narrow = box(new RegExp(`^${end}/narrow-window/`));
    expect(Math.sign(door.min[2]!)).toBe(-e);
    expect(Math.sign(rails.min[2]!)).toBe(-e);
    expect(Math.sign(narrow.min[2]!)).toBe(e);
    expect(narrow.max[0]! - narrow.min[0]!).toBeLessThan(0.45);
  });

  it.each(ENDS)("%s: a wide plough curved back under the plate buffers", (end, e) => {
    const p = box(new RegExp(`^${end}/under/plough/`), "plough"), b = box(new RegExp(`^${end}/under/buffer-`));
    expect(p.max[2]! - p.min[2]!).toBeGreaterThan(2.4);
    expect(p.min[1]).toBeLessThan(0.2);
    expect(b.min[1]! - p.max[1]!).toBeGreaterThan(0.15);
    // it lies behind the end wall, the buffers before it
    expect(e > 0 ? p.max[0] : -p.min[0]!).toBeLessThan(BODY_842 / 2 - 0.2);
    expect(of(new RegExp(`^${end}/under/plough/`), "yellow").length > 0).toBe(livery === "cdBlue");
  });

  it.each(ENDS)("%s: the lamp box lies low in the dome", (end) => {
    const l = box(new RegExp(`^${end}/roof/lamp-box/`));
    expect(l.max[1]).toBeLessThan(3.8);
    expect(l.max[2]! - l.min[2]!).toBeLessThan(0.65);
    expect(l.max[0]! - l.min[0]!).toBeGreaterThan(0.4);
  });

  it("shows the livery's own lamps and roof", () => {
    const upper = livery === "red" ? "lampWhite" : "lampRed", lower = livery === "red" ? "lampRed" : "lampWhite";
    for (const [end] of ENDS) {
      expect(of(new RegExp(`^${end}/cab/lamps-.*/upper-lamp`), upper)).toHaveLength(2);
      expect(of(new RegExp(`^${end}/cab/lamps-.*/lower-lamp`), lower)).toHaveLength(2);
      expect(of(new RegExp(`^${end}/cab/.*/mirror/`)).length > 0).toBe(livery === "cdBlue");
    }
  });

  it("smokes from its exhaust's edge, not beside it", () => {
    expect(m.emitters().length).toBe(1);
    expectEmittersOnMouths(m.emitters(), m.positions(), livery);
  });

  it("reaches as far to one side as to the other", () => {
    const z = m.positions().filter((_, i) => i % 3 === 2).reduce((r, v) => [Math.min(r[0]!, v), Math.max(r[1]!, v)], [0, 0]);
    expect(z[0]).toBeCloseTo(-z[1]!, 5);
  });

  it("lays no face on another and stays under 15,000 triangles", () => {
    expect(findCoplanarOverlaps(m.toGlb("x"))).toEqual([]);
    expect(m.exteriorTriangleCount()).toBeLessThan(15_000);
  });
});
