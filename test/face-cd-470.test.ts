import { describe, expect, it } from "vitest";
import { cd470, cd470Lod, type Unit470 } from "../generator/emu470";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, LeafNode[]>();
const car = (unit: Unit470): LeafNode[] => {
  if (!cache.has(unit)) cache.set(unit, leaves(cd470({ unit }).sourceTree("x", "x").root).filter((n) => n.min));
  return cache.get(unit)!;
};
const at = (nodes: LeafNode[], prefix: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && (!mat || n.material === mat));
  expect(ns.length, prefix).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!), mid: hi.map((h, k) => (h + lo[k]!) / 2) };
};

describe("CD 470, drawn from its photographs", () => {
  // regression: the lamps were small dots on the yellow band
  it("has two large round lamps one over the other in dark pockets at each corner", () => {
    const m = car("motorCar"), field = at(m, "cab/mask/yellow-field", "yellow");
    for (const side of ["left", "right"]) {
      const [u, l] = ["upper", "lower"].map((n) => at(m, `cab/lamps/${side}/${n}/bezel`));
      for (const b of [u!, l!]) {
        expect(b.size[1]!).toBeGreaterThan(0.25);
        expect(Math.abs(b.mid[2]!)).toBeCloseTo(1.16, 1);
        expect(b.lo[1]!).toBeGreaterThan(field.lo[1]!);
        expect(b.hi[1]!).toBeLessThan(field.hi[1]!);
      }
      expect(u!.mid[1]! - l!.mid[1]!).toBeCloseTo(0.36, 1);
      expect(at(m, `cab/lamps/${side}/upper/housing`, "cabBlack").hi[0]!).toBeLessThan(u!.hi[0]!);
    }
  });

  // regression: the top lamp was a blank white rectangle
  it("has a double headlamp sunk in a dark recess over the windscreen", () => {
    const m = car("motorCar"), l = at(m, "cab/top-lamp/left/lens", "lampWhite"), r = at(m, "cab/top-lamp/right/lens", "lampWhite");
    expect(Math.abs(l.mid[2]! - r.mid[2]!)).toBeCloseTo(0.23, 2);
    expect(l.lo[1]!).toBeGreaterThan(at(m, "cab/windscreen/frame").hi[1]!);
    expect(at(m, "cab/top-lamp", "cabBlack").size[2]!).toBeGreaterThan(0.5);
  });

  // regression: the plough was two loose plates
  it("hangs two deep plough plates on the frame under the buffers", () => {
    const m = car("motorCar"), frame = at(m, "cab/headstock", "underframe");
    for (const side of ["left", "right"]) {
      const p = at(m, `cab/plough/${side}/`, "ploughOlive");
      expect(p.hi[1]!).toBeGreaterThanOrEqual(frame.lo[1]!);
      expect(p.lo[0]!).toBeLessThan(frame.hi[0]!);
      expect(at(m, `cab/plough/${side}/`, "ploughYellow").lo[1]!).toBeCloseTo(0.28, 2);
    }
  });

  // regression: the roof side was plain
  it("has rows of louvres along the cant of both sides", () => {
    for (const side of ["left-side", "right-side"]) {
      const g = at(car("motorCar"), `body/${side}/cant-louvres`, "louvreSlat");
      expect(g.size[0]!).toBeGreaterThan(19);
      expect(g.lo[1]!).toBeGreaterThan(3.3);
      expect(g.hi[1]!).toBeLessThan(3.8);
    }
  });

  it("puts the lockers behind the cab on the car's left side only, and the first door 0.85 m behind the old drawing's", () => {
    const m = car("motorCar"), box = (s: string) => at(m, `body/${s}/lockers`);
    expect(box("left-side").hi[0]! - box("right-side").hi[0]!).toBeGreaterThan(0.8);
    const front = at(m, "cab/buffers/buffers/left/head").hi[0]!;
    for (const s of ["left-side", "right-side"]) expect(front - at(m, `body/${s}/doors/door-1/outline`).hi[0]!).toBeCloseTo(7.25 * 1.0776, 1);
  });

  it("keeps each car and the distant models within their budgets", () => {
    for (const unit of ["motorCar", "trailer"] as const) {
      expect(cd470({ unit }).exteriorTriangleCount(), unit).toBeLessThanOrEqual(16_000);
      expect(cd470Lod({ unit }).triangleCount(), unit).toBeLessThanOrEqual(100);
    }
  });
});
