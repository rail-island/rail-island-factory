// What makes the CD Y coach recognisable (docs/models/recognisable-trains.md "cd-y-coach").

import { describe, expect, it } from "vitest";
import { cdYCoach, cdYCoachLod } from "../generator/cdYCoach";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

const ID = "proc-vehicle-cd-y-coach";
const VARIANTS = ["bcc", "beer", "bnb", "wrrm"] as const;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const built = Object.fromEntries(
  VARIANTS.map((variant) => {
    const m = cdYCoach({ variant });
    const glb = toGlb(ID, m);
    return [variant, { m, glb, tris: readTriangles(glb), nodes: leaves(m.sourceTree(ID, "CD Y Coach").root) }];
  }),
);
/** The bounds of every leaf under scope `id`. */
const bounds = (variant: string, id: string) => {
  const ns = built[variant]!.nodes.filter((n) => n.id === id || n.id.startsWith(`${id}/`));
  expect(ns.length, `${variant} ${id}`).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))), max: [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!))) };
};
const has = (variant: string, part: string) => built[variant]!.nodes.some((n) => n.id.includes(part));

describe("the CD Y coach's end and side", () => {
  it.each(VARIANTS)("%s: rubber rollers before the end wall, the plate up between them, lamps outside", (v) => {
    for (const end of ["front-end", "rear-end"]) {
      const roll = bounds(v, `${end}/gangway`);
      expect(roll.max[2]! - roll.min[2]!).toBeGreaterThan(1.7);
      expect(roll.max[1]!).toBeGreaterThan(3.3);
      const plate = bounds(v, `${end}/bridge-plate`);
      expect(plate.max[1]!).toBeGreaterThan(1.6);
      expect(plate.max[1]!).toBeLessThan(2);
      const lamp = bounds(v, `${end}/tail-lamps/lamp-2`);
      expect(lamp.min[2]!).toBeGreaterThan(0.85);
      expect(lamp.max[1]! - lamp.min[1]!).toBeGreaterThan(0.2);
      expect(has(v, `${end}/end-door/window-2`)).toBe(true);
    }
  });

  it("rounds the end wall's rim and arches the Y roof higher than the dining car's", () => {
    // the cap is drawn in all round from the body's outline
    const cap = triBounds(built.bcc!.tris.filter((t) => t.material === "blue" && t.p.every((p) => p[0] > 12.049 && p[0] < 12.051)));
    const wall = bounds("bcc", "front-end/end-wall");
    expect(wall.max[1]! - cap.max[1]!).toBeGreaterThan(0.05);
    expect(wall.max[2]! - cap.max[2]!).toBeGreaterThan(0.05);
    const roof = (v: string) => bounds(v, "body/roof-band").max[1]!;
    expect(roof("bcc")).toBeCloseTo(4.2, 2);
    expect(roof("wrrm")).toBeCloseTo(4.0, 2);
  });

  it("sinks the glass into rounded alloy frames and hangs the couchettes' and the dining room's curtains", () => {
    const frame = bounds("bcc", "body/right-side/window-3/frame");
    const glass = bounds("bcc", "body/right-side/window-3/glass");
    expect(frame.max[2]! - glass.max[2]!).toBeGreaterThan(0.01);
    expect(has("bcc", "window-2/curtain")).toBe(true);
    expect([1, 5, 6, 10].map((n) => has("wrrm", `right-side/window-${n}/curtain`))).toEqual([true, true, false, false]);
    expect(has("beer", "/curtain")).toBe(false);
  });

  it("cuts the body's foot higher under the entrances and hangs three steps there, one at the dining car's closed end", () => {
    const foot = Math.min(...built.bcc!.tris.filter((t) => t.material === "white").flatMap((t) => t.p.filter((p) => p[0] > 11).map((p) => p[1])));
    expect(foot).toBeCloseTo(1.04, 2);
    const treads = (v: string, end: string) => new Set(built[v]!.tris.filter((t) => t.material === (v === "wrrm" ? "tread" : "steel") && t.p.every((p) => (end === "front" ? p[0] > 11.7 : p[0] < -11.7) && Math.abs(p[2]) > 1.25 && p[1] < 0.95)).map((t) => Math.round(Math.max(...t.p.map((p) => p[1])) * 10))).size;
    expect(treads("wrrm", "front")).toBeGreaterThan(treads("wrrm", "rear"));
  });

  it("carries the Beer's dark blue and red over the roof, and leaves the doorways clear of paint", () => {
    const over = (mat: string) => built.beer!.tris.filter((t) => t.material === mat && t.p.some((p) => p[1] > 4.1 && Math.abs(p[0]) < 11.93));
    expect(over("navy").length).toBeGreaterThan(0);
    expect(over("red").length).toBeGreaterThan(0);
    for (const n of built.beer!.nodes.filter((q) => q.id.startsWith("body/right-side/paint")))
      expect(n.max![0]! - n.min![0]! < 24.6, n.id).toBe(true);
    const inDoor = built.beer!.nodes.filter((n) => n.id.startsWith("body/right-side/paint") && n.min![0]! > 10.8 && n.max![0]! < 11.7 && n.min![1]! > 1.2 && n.max![1]! < 3);
    expect(inDoor).toEqual([]);
  });

  it("shows ventilators, and the kitchen's cowls and louvres only on the dining car", () => {
    for (const v of VARIANTS) expect(has(v, "roof-equipment/roof-vents")).toBe(true);
    expect(VARIANTS.map((v) => has(v, "roof-cowls"))).toEqual([false, false, false, true]);
    expect(VARIANTS.map((v) => has(v, "side-louvre"))).toEqual([false, false, false, true]);
  });

  it.each(VARIANTS)("%s stays within the budget, without overlaps or holes", (v) => {
    const { m, glb, tris } = built[v]!;
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0.6, 0.4, -1], [1, 0.1, 0.05]] as Array<[number, number, number]>) expect(insideSeen(tris.map((t) => t.p), dir, 0.04)).toEqual([]);
    const low = cdYCoachLod({ variant: v });
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(toGlb(ID, low))).toEqual([]);
  });
});
