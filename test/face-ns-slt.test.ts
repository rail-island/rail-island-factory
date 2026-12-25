// What makes the NS SLT recognisable (docs/models/netherlands-trains.md, assets/ns-slt/SOURCES.md): the
// dark bumper as one bowl round the open coupler bay with a grille on each corner, the blue along the
// roof's edge over a grey roof, the blue band's long point ahead of the cab door, the whole NS emblem.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { SLT_SERIES } from "../generator/nlSlt.ts";
import { MIDDLE_LENGTH, WELL } from "../generator/nlSltCar.ts";
import { BOTTOM, CROWN, JOIN, REACH, SHOULDER } from "../generator/nlSltFace.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-ns-slt";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the front's tip on an end car. */
const TIP = SLT_SERIES.endLength / 2 - REACH;

describe("NS SLT", () => {
  let end: LeafNode[], middle: LeafNode[];
  const car = (unit: string) => leaves(DESIGNS.get(ID)!.build({ unit }).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat: string, keep: (n: LeafNode) => boolean = () => true) => {
    const g = from.filter((n) => n.id.includes(part) && n.material === mat && keep(n));
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = car("endCar"); middle = car("middleCar"); });

  it("draws the bumper as one bowl from the white front to below the body, open round the coupler", () => {
    const bowl = box("skin/", end, "bumper");
    expect(bowl.min[1]!).toBeLessThan(0.25);
    expect(bowl.min[1]!).toBeLessThan(BOTTOM - 0.4);
    expect(bowl.max[1]!).toBeGreaterThan(1.5);
    // it wraps round both corners back to the cab door's seam
    expect(TIP - bowl.min[0]!).toBeGreaterThan(JOIN - 0.1);
    expect(bowl.max[2]!).toBeGreaterThan(1.38);
    expect(bowl.min[2]!).toBeCloseTo(-bowl.max[2]!, 2);
    // the coupler stands in the bay, its head just ahead of the front
    const head = box("fittings/coupler", end, "couplerPlate");
    expect(head.max[0]!).toBeGreaterThan(TIP);
    expect(head.max[0]!).toBeLessThanOrEqual(TIP + REACH + 1e-6);
    const louvres = box("fittings/grilles", end, "louvre");
    expect(louvres.max[2]!).toBeGreaterThan(1);
    expect(louvres.min[2]!).toBeCloseTo(-louvres.max[2]!, 2);
    expect(louvres.max[1]!).toBeLessThan(0.9);
  });

  it("keeps the blue on the roof to an arc along its edge, the roof grey behind the cap", () => {
    const arc = box("roof/blue-arc", end, "blue");
    // a point 8.4 m behind the tip, the crown left grey
    expect(TIP - arc.min[0]!).toBeGreaterThan(8);
    expect(TIP - arc.min[0]!).toBeLessThan(9);
    expect(arc.min[1]!).toBeGreaterThan(SHOULDER - 0.01);
    expect(arc.max[1]!).toBeLessThan(CROWN - 0.03);
    const cap = box("skin/", end, "capGrey");
    expect(cap.max[1]!).toBeCloseTo(CROWN, 2);
    expect(end.some((n) => n.id.includes("shell") && n.material === "roofG")).toBe(true);
  });

  it("starts the blue band in a long point ahead of the cab door", () => {
    const point = box("skin/band-point", end, "blue");
    expect(TIP - point.max[0]!).toBeGreaterThan(0.5);
    expect(TIP - point.max[0]!).toBeLessThan(0.85);
    // the door and its rails stand behind it
    const rail = box("right-paint/cab-door", end, "handrail");
    expect(point.max[0]! - rail.max[0]!).toBeGreaterThan(1.2);
    expect(rail.max[1]! - rail.min[1]!).toBeGreaterThan(1.35);
  });

  it("draws the whole NS emblem on the front and on both sides of every car", () => {
    const front = box("fittings/emblem", end, "logoGrey");
    expect((front.min[2]! + front.max[2]!) / 2).toBeCloseTo(0, 1);
    for (const from of [end, middle]) for (const side of ["right-paint", "left-paint"]) {
      const e = box(`${side}/emblem`, from, "logoBlue"), [w, h] = [e.max[0]! - e.min[0]!, e.max[1]! - e.min[1]!];
      expect(w).toBeGreaterThan(0.9);
      expect(w / h).toBeGreaterThan(1.8);
      expect(w / h).toBeLessThan(2.6);
      // clear of the blue band over it and the yellow line under it
      expect(e.max[1]!).toBeLessThan(1.6);
      expect(e.min[1]!).toBeGreaterThan(0.945);
    }
  });

  it("keeps the published 4.21 m over the roof, pantographs aside", () => {
    for (const from of [end, middle]) {
      const top = Math.max(...from.filter((n) => !/pantograph(?!-wells)/.test(n.id)).map((n) => n.max![1]!));
      expect(top).toBeLessThanOrEqual(4.211);
      expect(top).toBeGreaterThan(4.2);
    }
  });

  it("stands the pantographs in dark wells at the car's ends", () => {
    const floor = box("roof/pantograph-wells", middle, "wellDark");
    expect(floor.max[0]!).toBeLessThan(MIDDLE_LENGTH / 2 - WELL.d[0]);
    expect(WELL.floor).toBeLessThan(CROWN - 0.3);
    // only one car of a train has them
    const all = leaves(DESIGNS.get(ID)!.build({ unit: "train", cars: "6" }).sourceTree("x", "x").root).filter((n) => n.id.includes("pantograph-wells") && n.material === "wellDark");
    const wells = middle.filter((n) => n.id.includes("pantograph-wells") && n.material === "wellDark");
    expect(all.length).toBe(wells.length);
  });

  it("stays within its budget with no face lying on another", () => {
    for (const params of [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "6" }] as Array<Record<string, string>>) {
      const m = DESIGNS.get(ID)!.build(params);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * Math.max(1, m.rig?.sections?.length ?? 1));
      expect(findCoplanarOverlaps(toGlb(ID, m))).toEqual([]);
    }
  });
});
