// What makes the NS Plan V recognisable (docs/models/netherlands-trains.md, assets/ns-plan-v/SOURCES.md):
// three windscreen panes and a separate quarter window behind each corner post, the lamp band ending just
// past the outer lamps, the wide slanted stripes, the open NS emblem - and units 876 and 454 kept apart.
import { beforeAll, describe, expect, it } from "vitest";
import { PLAN_V, planVSeries } from "../generator/nlPlanV.ts";
import { STRIPES } from "../generator/nlPlanVCar.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-ns-plan-v";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the face's tip on a lone car. */
const TIP = PLAN_V.endLength / 2 - 0.3;

describe("NS Plan V", () => {
  let museum: LeafNode[], late: LeafNode[], train: LeafNode[];
  const car = (values: Record<string, string>) => leaves(DESIGNS.get(ID)!.build(values).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat: string) => {
    const g = from.filter((n) => n.id.includes(part) && n.material === mat && n.min);
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { museum = car({ unit: "endCar" }); late = car({ unit: "endCar", livery: "yellowBlue" }); train = car({ unit: "train" }); });

  it("has a windscreen of three small panes and a quarter window apart from it on each side", () => {
    const panes = box("skin", museum, "screen");
    expect(panes.max[2]!).toBeLessThan(1.05);
    expect(panes.max[2]! + panes.min[2]!).toBeCloseTo(0, 2);
    for (const side of ["left", "right"]) {
      const q = box(`quarter-window-${side}`, museum, "cabGlass");
      const near = Math.min(Math.abs(q.min[2]!), Math.abs(q.max[2]!));
      // a post of yellow between them, the quarter window lower than the panes and wholly on the corner
      expect(near).toBeGreaterThan(panes.max[2]! + 0.08);
      expect(q.max[1]!).toBeLessThan(panes.max[1]! - 0.1);
      expect(TIP - q.min[0]!).toBeLessThan(2.05);
    }
  });

  it("ends the lamp band just past the outer lamps", () => {
    const band = box("lamp-band", museum, "band"), lamps = box("lamps", museum, "lampRed");
    expect(band.max[2]! - lamps.max[2]!).toBeGreaterThan(0.02);
    expect(band.max[2]! - lamps.max[2]!).toBeLessThan(0.15);
    // nowhere near the crew's door
    expect(TIP - band.min[0]!).toBeLessThan(0.6);
  });

  it("slants three wide stripes toward the viewer's right on either side", () => {
    for (const s of [1, -1] as const) for (const [a, e, c, f] of STRIPES[s]) {
      expect(e - a).toBeGreaterThan(1.3);
      expect(f - c).toBeGreaterThan(1.3);
      expect((c - a) * s).toBeLessThan(-0.9);
    }
    const right = box("right-fittings/stripes", museum, "stripe");
    expect(right.max[1]! - right.min[1]!).toBeGreaterThan(2.2);
  });

  it("carries the open NS emblem", () => {
    // 0.45 as high as wide, about 1 m: not the closed hexagon
    const e = museum.filter((n) => n.id.includes("right-fittings/emblem"));
    expect(e).toHaveLength(2);
    for (const n of e) { expect(n.max![0]! - n.min![0]!).toBeCloseTo(1.0, 1); expect(n.max![1]! - n.min![1]!).toBeCloseTo(0.45, 1); }
  });

  it("keeps units 876 and 454 apart", () => {
    expect(planVSeries().liveries["yellowGrey"]!.number).toBe("876");
    expect(planVSeries({ livery: "yellowBlue" }).liveries["yellowBlue"]!.number).toBe("454");
    // 454's quarter windows are painted over, 876 has the luggage door on its rear car and no jumper box
    expect(late.some((n) => n.id.includes("quarter-window") && n.material === "cabGlass")).toBe(false);
    expect(train.some((n) => n.id.includes("luggage-door"))).toBe(true);
    expect(car({ unit: "train", livery: "yellowBlue" }).some((n) => n.id.includes("luggage-door"))).toBe(false);
    expect(museum.some((n) => n.id.includes("jumper-box"))).toBe(false);
    expect(late.some((n) => n.id.includes("jumper-box"))).toBe(true);
  });

  it("stays in the budget without overlapping faces", () => {
    for (const livery of ["yellowGrey", "yellowBlue"]) for (const [unit, cars] of [["endCar", 1], ["train", 2]] as const) {
      const m = DESIGNS.get(ID)!.build({ unit, livery });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * cars);
      expect(findCoplanarOverlaps(toGlb(ID, m)), `${livery} ${unit}`).toEqual([]);
    }
  });
});
