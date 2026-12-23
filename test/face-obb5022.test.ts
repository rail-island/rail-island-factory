// What makes the OBB 5022 recognisable (docs/models/austria-units.md, assets/obb-5022/SOURCES.md): the red arch
// sweeping over a pointed cab window, the wide windscreen under a deep dome, the lamps behind the panel's glass,
// the open coupler, the window band running on from the cab, and the two paints.
import { beforeAll, describe, expect, it } from "vitest";
import { OBB5022, obb5022, obb5022Lod } from "../generator/atObb5022.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "cab-face/fittings/nose";
/** The coupler's face. */
const TIP = 20.85 / 2;

describe("OBB 5022", () => {
  let obb: LeafNode[], cityjet: LeafNode[];
  const car = (livery: string) => leaves(obb5022({ unit: "endCar", livery }).sourceTree("x", "x").root);
  const of = (re: RegExp, from: LeafNode[], mat: string) => from.filter((n) => re.test(n.id) && n.material === mat);
  const box = (re: RegExp, from: LeafNode[], mat: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { obb = car("obb"); cityjet = car("cityjet"); });

  it("spreads the windscreen across the front under a deep dome", () => {
    const pane = box(new RegExp(`^${NOSE}/front`), obb, "screenGlass"), dome = box(new RegExp(`^${NOSE}/front`), obb, "capG");
    expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(2.1);
    expect(pane.max[1]! - pane.min[1]!).toBeGreaterThan(0.8);
    expect(dome.max[1]! - pane.max[1]!).toBeGreaterThan(0.45);
    expect(dome.max[0]! - dome.min[0]!).toBeGreaterThan(1.8);
  });

  it("closes the cab window in one dark arch rising from a point to the window band", () => {
    for (const [livery, foot] of [[obb, 2.05], [cityjet, 1.77]] as const) for (const w of ["cab-side-window", "cab-side-window-2"]) {
      const re = new RegExp(`^${NOSE}/${w}/`), g = of(re, livery, "band"), b = box(re, livery, "band");
      expect(b.min[1]).toBeCloseTo(foot, 1);
      expect(b.max[1]).toBeGreaterThan(3.0);
      const front = g.filter((n) => n.min![0]! > b.max[0]! - 0.3);
      expect(Math.max(...front.map((n) => n.max![1]!))).toBeLessThan(foot + 0.6);
      // two panes in the arch: the fixed quarter pane, the drop window
      expect(box(re, livery, "cabGlass").max[0]! - box(re, livery, "cabGlass").min[0]!).toBeGreaterThan(1.3);
    }
    // the delivery paint's band goes on from the arch to the door without a gap
    const band = of(/side-paint\/right\/window-bands/, obb, "band"), long = band.find((n) => n.max![0]! > 0)!;
    expect(long.max![0]).toBeGreaterThan(TIP - 3.67);
    expect(long.max![0]! - long.min![0]!).toBeGreaterThan(6.5);
  });

  it("carries the red over the cab window up to the dome and ends it in a slant", () => {
    const flank = box(new RegExp(`^${NOSE}/flank/`), obb, "red"), front = of(/side-paint\/right\/red-front/, obb, "red");
    expect(flank.max[1]).toBeGreaterThan(3.5);
    const low = Math.min(...front.map((n) => n.min![0]!)), high = Math.min(...front.filter((n) => n.min![1]! > 3).map((n) => n.min![0]!));
    expect(high - low).toBeGreaterThan(1.0);
  });

  it("sets a large headlight and a tail light behind the panel on either side", () => {
    for (const l of [obb, cityjet]) for (const [scope, s] of [["lamp-right", 1], ["lamp-left", -1]] as const) {
      const re = new RegExp(`^${NOSE}/${scope}/`), head = box(re, l, "lampHead"), tail = box(re, l, "lampRed"), unit = box(re, l, "lampUnit");
      expect(head.max[1]! - head.min[1]!).toBeGreaterThan(0.15);
      expect(s * (head.min[2]! + head.max[2]!)).toBeGreaterThan(s * (tail.min[2]! + tail.max[2]!));
      expect(unit.max[2]! - unit.min[2]!).toBeGreaterThan(0.45);
    }
  });

  it("opens the front round the coupler", () => {
    const plate = box(new RegExp(`^${NOSE}/coupler/`), obb, "couplerPlate"), recess = box(new RegExp(`^${NOSE}/coupler-recess/`), obb, "recess");
    expect(recess.max[2]! - recess.min[2]!).toBeGreaterThan(1.5);
    expect(plate.max[0]).toBeGreaterThan(TIP - 0.05);
    expect(recess.min[0]).toBeLessThan(TIP - 1.0);
  });

  it("numbers each paint as its photographed unit, on the front or on the red flank", () => {
    expect(OBB5022.liveries.obb!.number).toBe("5022 007-8");
    expect(OBB5022.liveries.cityjet!.number).toBe("5022 056-3");
    expect(of(new RegExp(`^${NOSE}/number`), obb, "signWhite").length).toBeGreaterThan(0);
    expect(of(new RegExp(`^${NOSE}/number`), cityjet, "signWhite")).toHaveLength(0);
    expect(of(new RegExp(`^${NOSE}/cab-marks`), cityjet, "flankInk").length).toBeGreaterThan(0);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(OBB5022.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const livery of ["obb", "cityjet"]) for (const unit of ["endCar", "train"]) {
      const v: ParamValues = { unit, livery }, m = obb5022(v), n = unit === "train" ? 2 : 1, far = obb5022Lod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(100 * n);
    }
  });
});
