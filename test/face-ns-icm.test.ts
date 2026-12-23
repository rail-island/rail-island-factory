// What makes the NS ICM recognisable (docs/models/netherlands-trains.md, assets/ns-icm/SOURCES.md): the
// wide raked windscreen on the hump, the hood falling to the roof far behind the first door, the skirt
// scooped round an open coupler recess, close windows - and the rebuilt and the original state kept apart.
import { beforeAll, describe, expect, it } from "vitest";
import { ICM, icmSeries } from "../generator/nlIcm.ts";
import { END_DOORS, endWindows } from "../generator/nlIcmCar.ts";
import { REACH } from "../generator/nlIcmFace.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-ns-icm";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the gangway panel's front on an end car. */
const TIP = ICM.endLength / 2 - REACH;

describe("NS ICM", () => {
  let end: LeafNode[], built: LeafNode[];
  const car = (values: Record<string, string>) => leaves(DESIGNS.get(ID)!.build(values).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat: string) => {
    const g = from.filter((n) => n.id.includes(part) && n.material === mat && n.min);
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = car({ unit: "endCar" }); built = car({ unit: "endCar", livery: "yellowGrey" }); });

  it("rakes a wide windscreen back under a short visor", () => {
    const pane = box("windscreen", end, "cabGlass");
    expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(1.6);
    // as deep as it is high
    expect(pane.max[0]! - pane.min[0]!).toBeGreaterThan(0.45);
    expect(pane.max[1]! - pane.min[1]!).toBeLessThan(0.55);
  });

  it("lets the hood fall to the roof behind the passenger door", () => {
    const hood = box("hood/skin", end, "roofG");
    expect(TIP - hood.min[0]!).toBeGreaterThan(END_DOORS[0]![0] + 2);
    expect(hood.max[1]!).toBeCloseTo(4.65, 1);
  });

  it("opens a wide recess in the skirt round the coupler", () => {
    const recess = box("recess", end, "recess"), skirt = box("skirt", end, "skirtG");
    expect(recess.max[2]! - recess.min[2]!).toBeGreaterThan(1.3);
    // swept back toward the bogie, low at the front only
    expect(skirt.max[0]! - skirt.min[0]!).toBeGreaterThan(2);
  });

  it("sets the saloon windows close together", () => {
    for (const four of [false, true]) {
      const w = endWindows(four);
      expect(w).toHaveLength(8);
      for (let i = 1; i < w.length; i++) expect(w[i]![0] - w[i - 1]![1]).toBeLessThan(0.5);
    }
  });

  it("keeps the rebuilt and the original head apart", () => {
    // the rebuilt head's displays, the original's roller blind; each its own photographed number
    expect(end.some((n) => n.material === "display")).toBe(true);
    expect(built.some((n) => n.material === "display")).toBe(false);
    expect(icmSeries({ livery: "yellowBlue" })).not.toBe(icmSeries({ livery: "yellowGrey" }));
    expect(icmSeries({ livery: "yellowBlue" }).liveries["yellowBlue"]!.number).toBe("4011");
    expect(icmSeries({ livery: "yellowGrey" }).liveries["yellowGrey"]!.number).toBe("4064");
    // the crew's door is on the driver's side alone
    expect(end.filter((n) => n.id.includes("crew-door")).every((n) => n.min![2]! > 0)).toBe(true);
  });

  it("stays in the budget without overlapping faces", () => {
    for (const livery of ["yellowBlue", "yellowGrey"]) for (const unit of ["endCar", "middleCar"]) {
      const m = DESIGNS.get(ID)!.build({ unit, livery });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(toGlb(ID, m)), `${livery} ${unit}`).toEqual([]);
    }
  });
});
