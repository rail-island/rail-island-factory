// What makes the ZSR coaches recognisable (docs/models/czsk-coaches.md, assets/zsr-coach/SOURCES.md).

import { describe, expect, it } from "vitest";
import { zsrCoach, zsrCoachLod } from "../generator/zsrCoach";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

const ID = "proc-vehicle-zsr-coach";
const VARIANTS = ["a", "ab", "b", "bh", "bds", "bdmeer", "wrrm", "apee"] as const;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const built = Object.fromEntries(
  VARIANTS.map((variant) => {
    const m = zsrCoach({ variant });
    const glb = toGlb(ID, m);
    return [variant, { m, glb, tris: readTriangles(glb), nodes: leaves(m.sourceTree(ID, "ZSR Coach").root) }];
  }),
);
const under = (v: string, id: string) => built[v]!.nodes.filter((n) => n.id.startsWith(`${id}/`));
/** The centres along the car (source metres) of the side's window frames. */
const windows = (v: string, half: number): number[] => {
  const out: number[] = [];
  for (let k = 1; under(v, `body/right-side/window-${k}/frame`).length; k++) {
    const ns = under(v, `body/right-side/window-${k}/frame`);
    out.push((Math.min(...ns.map((n) => n.min![0]!)) + Math.max(...ns.map((n) => n.max![0]!))) / 2 + half);
  }
  return out;
};

describe("the ZSR coaches", () => {
  it.each(VARIANTS)("%s: the roof runs grey over the end, drawn in at its edge, above protruding rollers", (v) => {
    const half = v === "bdmeer" || v === "wrrm" ? 13.2 : 12.25;
    const wall = built[v]!.tris.filter((t) => t.p.every((p) => Math.abs(p[0] - (half - 0.2)) < 1e-3 && p[1] > 3.19) && t.p.some((p) => p[1] > 3.3));
    const roof = wall.filter((t) => t.material === "roof");
    expect(roof.length).toBeGreaterThan(0);
    expect(wall.some((t) => t.material === "red" || t.material === "white")).toBe(false);
    const height = (ts: typeof wall) => Math.max(...ts.flatMap((t) => t.p.map((p) => p[1])));
    expect(height(built[v]!.tris.filter((t) => t.material === "roof")) - height(roof)).toBeCloseTo(0.2, 2);
    expect(Math.max(...under(v, "front-end/gangway").map((n) => n.max![0]!))).toBeGreaterThan(half - 0.05);
  });

  it("lays out the windows of each type as photographed", () => {
    const pitch = (list: number[]) => (list[list.length - 1]! - list[0]!) / (list.length - 1);
    expect(windows("bh", 12.25)).toHaveLength(12);
    expect(pitch(windows("bh", 12.25).slice(0, 11))).toBeCloseTo(1.8, 2);
    expect(windows("apee", 12.25)).toHaveLength(11);
    expect(pitch(windows("apee", 12.25).slice(1, 10))).toBeCloseTo(2.1, 2);
    const bar = (n: number) => under("apee", `body/right-side/window-${n}/sash`).length > 0;
    expect([2, 3, 8, 9, 10].map(bar)).toEqual([false, true, false, true, false]);
  });

  it("gives the BDmeer and the Apee the later bogie and one-leaf doors, the others the Goerlitz V", () => {
    const later = (v: string) => built[v]!.tris.some((t) => t.material === "damper");
    expect(VARIANTS.filter(later)).toEqual(["bdmeer", "apee"]);
  });

  it("stands the BDs guard's bay off the side, within the gauge, and keeps the luggage doors shut", () => {
    for (const s of ["right", "left"]) {
      const z = under("bds", `body/${s}-side/lookout-bay`).flatMap((n) => [Math.abs(n.min![2]!), Math.abs(n.max![2]!)]);
      expect(Math.max(...z)).toBeGreaterThan(1.54);
      expect(Math.max(...z)).toBeLessThanOrEqual(1.55);
      expect(under("bds", `body/${s}-side/door-3/window-2/bars`).length).toBeGreaterThan(0);
    }
    expect(under("b", "body/right-side/lookout-bay")).toEqual([]);
  });

  it.each(VARIANTS)("%s stays within the budget, without overlaps or holes", (v) => {
    const { m, glb, tris } = built[v]!;
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0.6, 0.4, -1], [1, 0.1, 0.05]] as Array<[number, number, number]>)
      expect(insideSeen(tris.map((t) => t.p), dir, 0.04).filter((p) => p[1]! > 0.9)).toEqual([]);
    const low = zsrCoachLod({ variant: v });
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(toGlb(ID, low))).toEqual([]);
  });
});
