// What makes the Wagons-Lits car recognisable (generator/frCiwl.ts, frCiwlParts.ts), as measured on the
// photographs in assets/ciwl-car: the vestibules set back under the roof's overhanging end, the doors' tall
// brass-edged ovals, the serif letterboard and the crest in brass, the swan-neck bogies with their white
// necks and wheel rims, each unit's own window rhythm.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { CIWL, ciwlCar, coachParams } from "../generator/worldCoaches";

const ID = "proc-vehicle-ciwl-car";
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const COMBOS = Object.keys(CIWL.types).flatMap((unit) => Object.keys(CIWL.liveries).map((livery) => ({ unit, livery })));
const build = (unit: string, livery: string) => {
  const mesh = ciwlCar({ unit, livery });
  const leaves = walk(mesh.sourceTree(ID, "Wagons-Lits car").root).filter((n) => n.min && n.max);
  const all = (re: RegExp, material?: string) => leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
  const bounds = (re: RegExp, material?: string) => {
    const own = all(re, material);
    expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
    const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
    const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
    return { min, max, size: max.map((v, k) => v - min[k]!) };
  };
  return { mesh, all, bounds };
};
const PULLMAN = build("pullman", "pullman"), SLEEPER = build("sleeping", "ciwlBlue");
const WALL = 11.1;

describe("Wagons-Lits car", () => {
  it("keeps its parameters", () => {
    expect(coachParams(CIWL).map((p) => [p.name, p.values.map((v) => v.value)])).toEqual([["unit", ["pullman", "sleeping"]], ["livery", ["pullman", "ciwlBlue"]]]);
  });

  it("carries the roof out over the end wall and the doors, with a dark underside", () => {
    for (const end of ["front-end", "rear-end"]) {
      const sign = end === "front-end" ? 1 : -1;
      const hood = PULLMAN.bounds(new RegExp(`^${end}/(right|left)-eave/`), "roofG");
      const tip = sign > 0 ? hood.max[0]! : -hood.min[0]!;
      // the crown leans 0.2 m out, and has fallen from the roof's own crown there
      expect(tip - WALL).toBeCloseTo(0.2, 2);
      expect(hood.max[1]).toBeCloseTo(4.32, 2);
      // the eave stands over the door, 0.1 m and more out of the side that is set back below it
      const soffit = PULLMAN.bounds(new RegExp(`^${end}/right-eave/`), "soffit"), leaf = PULLMAN.bounds(/^body\/right-side\/doors\/door-1\/leaf/, "blue");
      const outer = sign > 0 ? soffit.max[2]! : -soffit.min[2]!;
      expect(outer - leaf.max[2]!).toBeGreaterThan(0.08);
      expect(outer).toBeGreaterThan(1.4);
      expect(PULLMAN.all(new RegExp(`^${end}/right-eave/`), "soffit").length).toBeGreaterThan(8);
    }
  });

  it("has a tall oval window with a brass edge in each of its four doors", () => {
    for (const c of [PULLMAN, SLEEPER])
      for (const s of ["right", "left"]) for (const i of [1, 2]) {
        const pane = c.bounds(new RegExp(`^body/${s}-side/doors/door-${i}/glass/`), "glass");
        const edge = c.bounds(new RegExp(`^body/${s}-side/doors/door-${i}/leaf/facets`), "brass");
        expect(pane.size[1]! / pane.size[0]!).toBeGreaterThan(3.5);
        expect(pane.size[1]).toBeCloseTo(1.52, 1);
        expect(edge.size[0]! - pane.size[0]!).toBeCloseTo(0.052, 2);
      }
  });

  it("writes the company's name in brass along the letterboard, the crest in the middle of the lower side", () => {
    for (const c of [PULLMAN, SLEEPER])
      for (const s of ["right", "left"]) {
        const words = c.bounds(new RegExp(`^${s}-panel/letterboard/`), "brass");
        expect(words.size[0]).toBeCloseTo(16.45, 1);
        expect(words.size[1]).toBeCloseTo(0.14, 1);
        const crest = c.bounds(new RegExp(`^${s}-panel/crest/`), "brass");
        expect(crest.size[0]).toBeGreaterThan(0.75);
        expect(crest.min[1]).toBeGreaterThan(1.3);
        expect(crest.max[1]).toBeLessThan(2.1);
        expect(Math.abs((crest.min[0]! + crest.max[0]!) / 2)).toBeLessThan(0.6);
      }
  });

  it("gives each unit its own windows: seven wide saloon lights, or a corridor and a compartment side", () => {
    const glass = (c: typeof PULLMAN, s: string): LeafNode[] => c.all(new RegExp(`^body/${s}-side/windows-\\d+/`), "glass");
    expect(glass(PULLMAN, "right").length).toBe(7);
    expect(glass(PULLMAN, "left").length).toBe(7);
    expect(PULLMAN.all(/^right-panel\/leaded-ovals\//, "frost").length).toBe(2);
    expect(glass(SLEEPER, "right").length).toBe(15);
    expect(glass(SLEEPER, "left").length).toBe(20);
    expect(SLEEPER.all(/^body\/left-side\/windows-\d+\//, "frostWhite").length).toBe(6);
    // the compartment side's reader has the pair of frosted lights by the left end (+X)
    expect(SLEEPER.bounds(/^body\/left-side\/windows-\d+\//, "frostWhite").max[0]).toBeGreaterThan(9.3);
    // the wide pier between the two saloons
    const mids = glass(PULLMAN, "right").map((p) => (p.min![0]! + p.max![0]!) / 2).sort((a, b) => b - a);
    expect(mids[2]! - mids[3]!).toBeGreaterThan(2.45);
  });

  it("stands on swan-neck bogies: white necks, heavy boxes outside the wheels, white rims", () => {
    for (const s of ["right", "left"]) {
      const neck = PULLMAN.bounds(new RegExp(`^running-gear/truck-1/${s}-frame/swan-neck`), "neckWhite");
      expect(neck.size[1]).toBeGreaterThan(0.75);
      expect(neck.max[0]! - neck.min[0]!).toBeCloseTo(2.4, 1);
      const box = PULLMAN.bounds(new RegExp(`^running-gear/truck-1/${s}-frame/axle-box`), "gear");
      expect(Math.max(box.max[2]!, -box.min[2]!)).toBeGreaterThan(1.2);
    }
    expect(PULLMAN.all(/^running-gear\/truck-\d\/wheelset/, "tyreWhite").length).toBe(8);
    expect(PULLMAN.all(/^running-gear\/truck-\d\/.*axle-box/, "springG").length).toBeGreaterThan(8);
  });

  it.each(COMBOS)("$unit $livery: clean and within the budget", ({ unit, livery }) => {
    const { mesh } = build(unit, livery);
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(mesh.toGlb(ID))).toEqual([]);
  });
});
