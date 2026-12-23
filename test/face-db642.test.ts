// What makes the DB 642 recognisable (docs/models/germany-trains.md, assets/db-642/SOURCES.md): the red arch
// sweeping over a cab window that runs to a low front point, the wide windscreen under a deep grey dome, the lamp panel
// with the DB sign, the slim red pillar, the first class at one end only, and the two units' own marks.
import { beforeAll, describe, expect, it } from "vitest";
import { BR642, db642, db642Lod } from "../generator/deBr642.ts";
import { DE_UNITS } from "../generator/deUnits.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "cab-face/fittings/nose";

describe("DB 642", () => {
  let regio: LeafNode[], erz: LeafNode[];
  const tree = (livery: string, unit = "endCar") => leaves(db642({ unit, livery }).sourceTree("x", "x").root);
  const of = (re: RegExp, from: LeafNode[], mat: string) => from.filter((n) => re.test(n.id) && n.material === mat);
  const box = (re: RegExp, from: LeafNode[], mat: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { regio = tree("dbRegio"); erz = tree("erzgebirgsbahn"); });

  it("spreads the windscreen across the front under a deep grey dome", () => {
    const pane = box(new RegExp(`^${NOSE}/front`), regio, "screenGlass"), dome = box(new RegExp(`^${NOSE}/front`), regio, "capG");
    expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(2.1);
    expect(dome.max[1]! - pane.max[1]!).toBeGreaterThan(0.5);
    expect(dome.max[0]! - dome.min[0]!).toBeGreaterThan(1.8);
  });

  it("closes the cab window in one arch from a low front point to the window band", () => {
    for (const l of [regio, erz]) for (const w of ["cab-side-window", "cab-side-window-2"]) {
      const re = new RegExp(`^${NOSE}/${w}/`), g = of(re, l, "band"), b = box(re, l, "band");
      expect(b.min[1]).toBeCloseTo(2.05, 1);
      expect(b.max[1]).toBeGreaterThan(3.0);
      const front = g.filter((n) => n.min![0]! > b.max[0]! - 0.3);
      expect(Math.max(...front.map((n) => n.max![1]!))).toBeLessThan(2.65);
      expect(box(re, l, "cabGlass").max[0]! - box(re, l, "cabGlass").min[0]!).toBeGreaterThan(1.3);
    }
  });

  it("puts the white stripe over the grey skirt from the recess to the joint", () => {
    const stripe = box(new RegExp(`^${NOSE}/flank/`), regio, "white"), red = box(new RegExp(`^${NOSE}/flank/`), regio, "red");
    expect(stripe.min[1]).toBeCloseTo(0.91, 2);
    expect(stripe.max[1]).toBeCloseTo(1.1, 2);
    expect(red.max[1]).toBeGreaterThan(3.5);
  });

  it("lights the outer lamp of each pair white and red", () => {
    for (const [scope, s] of [["lamp-right", 1], ["lamp-left", -1]] as const) {
      const re = new RegExp(`^${NOSE}/${scope}/`), head = box(re, regio, "lampHead"), tail = box(re, regio, "lampRed"), clear = box(re, regio, "lampClear");
      expect(s * (head.min[2]! + head.max[2]!)).toBeGreaterThan(s * (clear.min[2]! + clear.max[2]!));
      expect(tail.min[2]).toBeGreaterThan(head.min[2]!);
      expect(tail.max[2]).toBeLessThan(head.max[2]!);
    }
  });

  it("marks the first class behind one cab only", () => {
    const line = (l: LeafNode[]) => of(/first-class-line/, l, "signYellow");
    expect(line(regio).length).toBeGreaterThan(0);
    expect(line(erz)).toHaveLength(0);
    expect(Math.min(...line(tree("dbRegio", "train")).map((n) => n.min![0]!))).toBeGreaterThan(0);
    expect(Math.max(...line(tree("erzgebirgsbahn", "train")).map((n) => n.max![0]!))).toBeLessThan(0);
  });

  it("keeps the livery keys and the photographed numbers, each with its own marks", () => {
    expect(Object.keys(BR642.liveries)).toEqual(["dbRegio", "erzgebirgsbahn"]);
    expect(BR642.liveries.dbRegio!.number).toBe("642 620");
    expect(BR642.liveries.erzgebirgsbahn!.number).toBe("642 055-8");
    expect(of(/cab-marks/, regio, "signBlue").length).toBeGreaterThan(0);
    expect(of(/cab-marks/, erz, "armsGreen").length).toBeGreaterThan(0);
    // the large name stands on the car's left side only
    const width = (side: string): number => { const b = box(new RegExp(`side-paint/${side}/operator`), erz, "signWhite"); return b.max[0]! - b.min[0]!; };
    expect(width("left")).toBeGreaterThan(3.5);
    expect(of(/side-paint\/right\/operator/, erz, "signWhite")).toHaveLength(0);
    expect(DE_UNITS.some((d) => d.id === "proc-vehicle-db-642" && d.build === db642)).toBe(true);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(BR642.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const livery of ["dbRegio", "erzgebirgsbahn"]) for (const unit of ["endCar", "train"]) {
      const v: ParamValues = { unit, livery }, m = db642(v), n = unit === "train" ? 2 : 1, far = db642Lod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(100 * n);
    }
  });
});
