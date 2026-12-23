// What makes the CD 180 / 181 / 182 recognisable (assets/cd-181/SOURCES.md): the
// prototypes' silver panoramic frame with a corner pane at each side, three narrowing
// silver bars and lamps on pods; the later ones' two framed screens, the big roof lamp
// between two vents and the bar with the lamps and the number; closed sprung bogies and
// a wide plough under both.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { CD181_LIVERIES, cd181, cd181Lod } from "../generator/cd181.ts";
import { BAR, EAVES, LEDGE } from "../generator/cd181Body.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const ENDS = [["front-cab", 1], ["rear-cab", -1]] as const;

function look(livery: string) {
  const m = cd181({ livery });
  const nodes = leaves(m.sourceTree("x", "x").root);
  const of = (re: RegExp, material?: string) => nodes.filter((n) => n.min && re.test(n.id) && (!material || n.material === material));
  const box = (re: RegExp, material?: string) => {
    const g = of(re, material);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  return { m, of, box };
}

describe("CD 180, the prototypes", () => {
  const { of, box } = look("cd180");

  it("has a silver frame round the end with two front panes and a corner pane at each side", () => {
    for (const [end] of ENDS) {
      const frame = box(new RegExp(`body/${end}/skin/windscreen-frame/`), "silver");
      const left = box(new RegExp(`body/${end}/skin/windscreen-left-pane/`), "glass"), corner = box(new RegExp(`body/${end}/skin/corner-(left|right)-pane/`), "glass");
      expect(left.max[2]! - left.min[2]!).toBeGreaterThan(1);
      // the corner panes reach the car's full width and run back along its side
      expect(corner.max[2]).toBeGreaterThan(1.44);
      expect(corner.max[0]! - corner.min[0]!).toBeGreaterThan(0.4);
      expect(frame.max[0]! - frame.min[0]!).toBeGreaterThan(corner.max[0]! - corner.min[0]!);
    }
  });

  it("wears three narrowing silver bars over the number, between lamps on pods", () => {
    for (const [end] of ENDS) {
      const bars = box(new RegExp(`body/${end}/fittings/silver-bars/`), "silver"), number = box(new RegExp(`body/${end}/fittings/number-plate/`));
      expect(bars.max[2]! - bars.min[2]!).toBeGreaterThan(2);
      expect(number.max[1]).toBeLessThan(bars.min[1]!);
      expect(number.min[1]).toBeGreaterThan(LEDGE);
      const pod = box(new RegExp(`body/${end}/fittings/lamps/(left|right)/pod/`));
      expect(pod.max[0]! - pod.min[0]!).toBeGreaterThan(0.3);
    }
  });

  it("has a round lamp and two open scoops standing out of the roof's brow", () => {
    for (const [end] of ENDS) {
      expect(box(new RegExp(`body/${end}/fittings/roof-lamp/`), "lampHead").min[1]).toBeGreaterThan(EAVES);
      expect(box(new RegExp(`body/${end}/fittings/scoops/`), "louvre").min[1]).toBeGreaterThan(EAVES);
    }
  });

  it("has five divided windows on one side, eight louvre columns between two windows on the other", () => {
    const names = (side: string, kind: string) => new Set(of(new RegExp(`body/sides/${side}/${kind}-`)).map((n) => n.id.split("/")[3])).size;
    expect(names("right-side", "window")).toBe(5);
    expect(names("left-side", "window")).toBe(2);
    expect(names("left-side", "louvre")).toBe(8);
  });
});

describe("CD 181 and 182", () => {
  const { of, box } = look("cd181");

  it("has two framed screens, a vent strip beside each and no corner panes", () => {
    for (const [end] of ENDS) {
      const pane = box(new RegExp(`body/${end}/skin/windscreen-(left|right)-pane/`), "glass"), frame = box(new RegExp(`body/${end}/skin/windscreen-(left|right)-frame/`), "white");
      expect(frame.max[1]! - pane.max[1]!).toBeGreaterThan(0.05);
      expect(pane.max[2]).toBeLessThan(1.3);
      expect(box(new RegExp(`body/${end}/fittings/vent-strips/`)).max[2]).toBeGreaterThan(frame.max[2]!);
    }
    expect(of(/corner-(left|right)-pane/)).toHaveLength(0);
  });

  it("carries a big lamp on the roof between two vents, the other lamps and the number on a bar", () => {
    for (const [end] of ENDS) {
      const lamp = box(new RegExp(`body/${end}/fittings/roof-lamp/[^/]*$`), "lampHead");
      expect(lamp.max[1]! - lamp.min[1]!).toBeGreaterThan(0.35);
      expect(of(new RegExp(`body/${end}/fittings/roof-lamp/vent`), "louvre")).toHaveLength(2);
      const bar = box(new RegExp(`body/${end}/fittings/lamp-bar/`));
      for (const re of ["number-plate", "lamps/left/lens", "lamps/right/lens"]) {
        const b = box(new RegExp(`body/${end}/fittings/${re}/`));
        expect((b.min[1]! + b.max[1]!) / 2).toBeCloseTo(BAR.y, 1);
        expect(b.min[2]).toBeGreaterThan(bar.min[2]!);
        expect(b.max[2]).toBeLessThan(bar.max[2]!);
      }
    }
  });
});

describe("CD 180 / 181 / 182", () => {
  it.each(Object.keys(CD181_LIVERIES))("%s: a sprung, closed underframe, a plough joined to the casing, nothing open and nothing flickering", (livery) => {
    const { m, of, box } = look(livery);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    // two bogies, two outer axles, two sides: a box between two coil springs; a leaf spring over each middle axle
    expect(of(/bogies\/.*\/axle-box/, "boxLid").length).toBe(8);
    expect(new Set(of(/bogies\/.*\/springs(-\d)?\//, "spring").map((n) => `${n.min![0].toFixed(2)},${Math.sign(n.min![2])}`)).size).toBe(16);
    expect(of(/bogies\/.*\/leaf-spring/, "leaf").length).toBe(20);
    for (const end of ["front-end", "rear-end"]) {
      const blade = box(new RegExp(`body/${end}/plough/blade/`)), casing = box(new RegExp(`body/${end}/casing/`));
      expect(blade.max[1]).toBeGreaterThanOrEqual(casing.min[1]!);
      expect(blade.max[2]! - blade.min[2]!).toBeGreaterThan(2.8);
      expect(blade.min[1]).toBeLessThan(0.25);
    }
    const glb = m.toGlb("test"), lod = cd181Lod({ livery });
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(lod.toGlb("test"))).toEqual([]);
    expect(lod.triangleCount()).toBeLessThanOrEqual(100); // the build's own limit (lodBudget)
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    // the joints of thin tubes and the edges of the thin lines laid on the bow are no holes in the body
    const thin = of(/body\/(front|rear)-cab\/fittings\/(gutter|handrail|lining|wipers)\//).map((n) => ({ a: n.min!, b: n.max! }));
    const onThin = (p: readonly number[]) => thin.some(({ a, b }) => [0, 1, 2].every((i) => p[i]! >= a[i]! - 0.012 && p[i]! <= b[i]! + 0.012));
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1 && p[1]! < 3.95 && !onThin(p)), dir.join()).toEqual([]);
  });
});
