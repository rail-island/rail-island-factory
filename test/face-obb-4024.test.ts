// What makes the OBB 4024 Talent recognisable (docs/models/austria-units.md, assets/obb-4024/SOURCES.md):
// the tall hood with its slotted flanks, the triangular cab window with the body's paint behind it, the
// mask that nearly fills the front, the short red cab section and each car's own doors, windows and roof box.
import { beforeAll, describe, expect, it } from "vitest";
import { OBB_4024, obb4024, obb4024Lod } from "../generator/atObb4024.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** The nose's tip on a lone end car: the coupling plane lies 0.35 m ahead of it. */
const TIP = 18.685 / 2 - 0.35;

describe("OBB 4024 Talent", () => {
  let end: LeafNode[], cityjet: LeafNode[], train: LeafNode[];
  const tree = (v: ParamValues) => leaves(obb4024(v).sourceTree("x", "x").root);
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    end = tree({ unit: "endCar", livery: "obb" });
    cityjet = tree({ unit: "endCar", livery: "cityjet" });
    train = tree({ unit: "train", cars: "4", livery: "obb" });
  });

  it("stands a tall hood with a slot of lamps on the cab roof, its flanks falling back", () => {
    const hood = box(/\/nose\/hood(-\d+)?\//, end, "hoodG"), flank = box(/\/nose\/hood-flank/, end, "finG");
    expect(hood.max[1]).toBeGreaterThan(4.05);
    expect(hood.max[1]! - hood.min[1]!).toBeGreaterThan(0.6);
    expect(hood.max[2]! - hood.min[2]!).toBeGreaterThan(2.2);
    expect(of(/\/nose\/hood-grille/, end, "lampPlate").length).toBeGreaterThan(0);
    expect(flank.max[1]).toBeGreaterThan(4.0);
    expect(TIP - flank.min[0]!).toBeGreaterThan(6.0);
  });

  it("fills the front with one mask, the lamps far apart under the windscreen", () => {
    const mask = box(/\/nose\/front-screen/, end, "maskBlack"), screen = box(/\/nose\/windscreen/, end, "screenGlass"), lamps = box(/\/nose\/lamp-panel/, end, "lampHead");
    expect(mask.max[2]! - mask.min[2]!).toBeGreaterThan(2.05);
    expect(mask.min[1]).toBeLessThan(1.72);
    expect(mask.max[1]).toBeGreaterThan(3.65);
    expect(screen.max[2]! - screen.min[2]!).toBeGreaterThan(1.5);
    expect(lamps.max[2]! - lamps.min[2]!).toBeGreaterThan(1.4);
    expect(lamps.max[1]).toBeLessThan(screen.min[1]!);
  });

  it("closes the cab's side window ahead of a pillar", () => {
    const b = box(/\/nose\/cab-side-pane/, end, "cabGlass");
    // from 1.27 to 2.55 m behind the tip; the body's first window starts 4.08 m behind it
    expect(TIP - b.max[0]!).toBeGreaterThan(1.1);
    expect(TIP - b.min[0]!).toBeLessThan(2.7);
    expect(of(/\/nose\/cab-side/, end, "cabPost").length).toBeGreaterThan(0);
    const paint = (v: "obb" | "cityjet") => OBB_4024.liveries[v]!.palette;
    expect(paint("cityjet").cabPost!.color).toBe(paint("cityjet").white!.color);
  });

  it("ends the delivery paint's red just behind the cab", () => {
    const b = box(/side-paint\/right\/bands/, end, "red"), front = of(/side-paint\/right\/bands/, end, "red").filter((n) => n.min![0]! > 0);
    expect(b.max[1]).toBeGreaterThan(2.9);
    const back = TIP - Math.min(...front.map((n) => n.min![0]!));
    expect(back).toBeGreaterThan(5);
    expect(back).toBeLessThan(6.1);
  });

  it("gives each car its own doors, windows and roof box", () => {
    const boxes = [1, 2, 3, 4].map((k) => { const g = of(new RegExp(`/car-${k}/roof/roof-box/`), train, "roofBox"); expect(g.length).toBeGreaterThan(0); return (Math.min(...g.map((n) => n.min![0]!)) + Math.max(...g.map((n) => n.max![0]!))) / 2; });
    // the boxes of the intermediate cars stand toward each other
    expect(boxes[1]! - boxes[2]!).toBeLessThan(10);
    expect(boxes[0]! - boxes[1]!).toBeGreaterThan(15);
    const L = OBB_4024.layout!;
    expect(L.end.doors).toHaveLength(2);
    expect(L.middle.doors).toHaveLength(4);
    expect(L.end.rows!.map((r) => r?.length)).toEqual([3, 4]);
    expect(L.middle.rows![0]).toHaveLength(6);
  });

  it("puts photographed numbers on both liveries", () => {
    expect(OBB_4024.liveries.obb!.number).toBe("4024 103-6");
    expect(OBB_4024.liveries.cityjet!.number).toBe("4024 039-1");
    expect(of(/\/nose\/cab-marks/, cityjet, "cabLetters").length).toBeGreaterThan(0);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(OBB_4024.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/(glass|Pane)$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const livery of ["obb", "cityjet"]) for (const v of [{ unit: "endCar", livery }, { unit: "middleCar", livery }, { unit: "train", cars: "3", livery }, { unit: "train", cars: "4", livery }] as ParamValues[]) {
      const m = obb4024(v), n = v.unit === "train" ? Number(v.cars) : 1, far = obb4024Lod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
