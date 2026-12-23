// What makes the OBB 4744 recognisable (docs/models/austria-units.md, assets/obb-4744/SOURCES.md): the round white
// shell rising steeply to the roof, the tall screen between nearly parallel red strips under a curved visor, the long
// dark window strip, the outlined brand, the paint's blend, one double door a side on an end car and two on the middle car.
import { beforeAll, describe, expect, it } from "vitest";
import { OBB4744, obb4744, obb4744Lod } from "../generator/atObb4744.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "cab-face/fittings/nose";
/** The coupler's face. */
const TIP = 25.18 / 2;

describe("OBB 4744", () => {
  let end: LeafNode[], middle: LeafNode[];
  const car = (unit: string) => leaves(obb4744({ unit }).sourceTree("x", "x").root);
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (!mat || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = car("endCar"); middle = car("middleCar"); });

  it("rises to the roof within 2.7 m of the coupler, wide at the top", () => {
    const shell = box(new RegExp(`^${NOSE}/shell`), end, "white");
    expect(shell.max[1]).toBeGreaterThan(3.8);
    expect(shell.min[0]).toBeGreaterThan(TIP - 2.75);
    expect(shell.max[2]! - shell.min[2]!).toBeGreaterThan(2.8);
  });

  it("keeps the red frame's strips nearly parallel under a curved visor", () => {
    const strips = of(new RegExp(`^${NOSE}/front`), end, "frameRed");
    const at = (y0: number, y1: number) => Math.max(...strips.filter((n) => n.max![1]! > y0 && n.min![1]! < y1).map((n) => n.max![2]!));
    expect(at(2.5, 2.7)).toBeGreaterThan(0.9);
    expect(at(3.6, 3.8)).toBeGreaterThan(0.9);
    const pane = box(new RegExp(`^${NOSE}/front`), end, "screenGlass");
    expect(pane.max[1]! - pane.min[1]!).toBeGreaterThan(0.75);
    const visor = box(new RegExp(`^${NOSE}/visor/`), end, "cowlG");
    expect(visor.max[1]).toBeGreaterThan(4.1);
    expect(visor.min[1]).toBeLessThan(3.85);
    expect(visor.max[2]! - visor.min[2]!).toBeGreaterThan(1.75);
  });

  it("runs one unbroken dark strip between the bogies on every car", () => {
    for (const [from, len] of [[end, 8.1], [middle, 7.9]] as const) for (const side of ["right", "left"]) {
      const low = of(new RegExp(`side-paint/${side}/window-fields`), from, "band").filter((n) => n.max![1]! < 2.5);
      const spans = low.map((n) => n.max![0]! - n.min![0]!);
      expect(Math.max(...spans)).toBeGreaterThan(len);
    }
  });

  it("carries the regional door layout: one doorway a side on an end car, two on the middle car", () => {
    expect(OBB4744.layout!.end.doors).toHaveLength(2);
    expect(OBB4744.layout!.middle.doors).toHaveLength(4);
  });

  it("writes the outlined brand on the end cars alone", () => {
    const right = box(/side-paint\/right\/letters/, end, "brandGrey");
    expect(right.max[0]! - right.min[0]!).toBeGreaterThan(3.0);
    expect(right.max[1]! - right.min[1]!).toBeGreaterThan(0.6);
    expect(of(/letters/, middle, "brandGrey")).toHaveLength(0);
    expect(of(/letters/, middle, "logoRed").length).toBeGreaterThan(0);
  });

  it("blends the red over orange in flat bands", () => {
    const b = OBB4744.liveries.cityjet!.bands;
    expect(b.map((q) => q[2])).toEqual(["skirt", "redLow", "orangeLow", "orange", "red", "white"]);
    for (let i = 1; i < b.length; i++) expect(b[i]![0]).toBe(b[i - 1]![1]);
  });

  it("raises one pantograph, on the leading end car", () => {
    const train = leaves(obb4744({ unit: "train" }).sourceTree("x", "x").root), arm = box(/pantograph/, train, "pantograph");
    expect(arm.min[0]).toBeGreaterThan(12.4);
    expect(arm.max[1]).toBeCloseTo(5.88, 1);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const [name, m] of Object.entries(OBB4744.liveries.cityjet!.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const unit of ["endCar", "middleCar", "train"]) {
      const v: ParamValues = { unit }, m = obb4744(v), n = unit === "train" ? 3 : 1, far = obb4744Lod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(100 * n);
    }
  });
});
