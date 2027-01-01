// What makes the NS DDZ recognisable (docs/models/netherlands-trains.md, assets/ns-ddz/SOURCES.md): the
// one windscreen from corner to corner under the long blue dome, the wide lamp housings beside the
// louvred grille, the big buffer plates over the stepped plough and the open coupler, the blue field
// stepping down round the motor car's door, and the decks' rows of windows.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { DDZ } from "../generator/nlDdz.ts";
import { CROWN, domeAt, DOME_END, REACH } from "../generator/nlDdzFace.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-ns-ddz";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const build = (unit: string, livery: string): LeafNode[] => leaves(DESIGNS.get(ID)!.build({ unit, livery }).sourceTree("x", "x").root);
const box = (from: LeafNode[], part: string, mat: string, keep: (n: LeafNode) => boolean = () => true) => {
  const g = from.filter((n) => n.id.includes(part) && n.material === mat && keep(n));
  expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
};
const right = (n: LeafNode): boolean => n.min![2]! > 0;

describe("NS DDZ", () => {
  let motor: LeafNode[] = [], coach: LeafNode[] = [], old: LeafNode[] = [];
  beforeAll(() => { motor = build("endCar", "yellowBlue"); coach = build("middleCar", "yellowBlue"); old = build("endCar", "yellowGrey"); });

  it("has one windscreen from corner to corner, three panes and side panes as built", () => {
    const pane = box(motor, "skin/windscreen", "cabGlass");
    expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(2.3);
    expect(box(old, "skin/centre-pane", "cabGlass").max[2]!).toBeLessThan(0.6);
    expect(box(old, "skin/side-panes", "cabGlass", right).max[2]!).toBeGreaterThan(1.2);
  });

  it("raises the blue dome over the cab for more than three metres", () => {
    expect(domeAt(0.33, 0)).toBeLessThan(3.6);
    for (let d = 0.4; d < DOME_END; d += 0.2) expect(domeAt(d, 0)).toBeGreaterThan(domeAt(d - 0.1, 0));
    expect(domeAt(3.79, 0)).toBeCloseTo(CROWN, 1);
  });

  it("sets a head and a tail lamp in wide housings either side of the grille", () => {
    for (const car of [motor, old]) {
      const housing = box(car, "pods", "lampPod", right), head = box(car, "pods", "lampHead", right), tail = box(car, "pods", "lampRed", right);
      expect(housing.max[2]! - housing.min[2]!).toBeGreaterThan(0.5);
      expect(head.max[2]! - head.min[2]!).toBeGreaterThan(0.15);
      expect(tail.min[2]!).toBeGreaterThan(head.max[2]!);
      const grille = box(car, "fittings/grille", "grilleSlat");
      expect(grille.max[2]!).toBeLessThan(housing.min[2]!);
      expect(car.filter((n) => n.id.includes("fittings/grille") && n.material === "grilleSlat").length).toBeGreaterThanOrEqual(6);
    }
  });

  it("carries broad buffer plates, a coupler with hoses and a plough narrower than the body", () => {
    const plate = box(motor, "buffers", "buffer", right), plough = box(motor, "plough", "plough");
    expect(plate.max[2]! - plate.min[2]!).toBeGreaterThan(0.6);
    expect(plate.max[0]!).toBeCloseTo(DDZ.leadEnd!.endLength! / 2, 1);
    expect(plough.max[2]!).toBeLessThan(1.37);
    expect(plough.max[1]!).toBeLessThan(0.85);
    expect(box(motor, "coupler", "couplerYellow").max[0]! - plough.max[0]!).toBeGreaterThan(REACH / 2);
    expect(box(motor, "hoses", "hose").min[1]!).toBeLessThan(0.4);
  });

  it("steps the motor car's blue field down round its door", () => {
    // on the door's leaves the blue stands lower than along the windows, and its foot falls below theirs
    const door = box(motor, "door-1/leaf", "blue", right), window = box(motor, "windows-2", "glass");
    expect(door.max[1]!).toBeLessThan(window.max[1]! - 0.2);
    expect(door.min[1]!).toBeLessThan(window.min[1]! - 0.8);
    for (const part of ["logo", "class-figures", "door-buttons"]) for (const side of ["right-paint", "left-paint"]) expect(motor.some((n) => n.id.includes(`${side}/${part}`)), `${side} ${part}`).toBe(true);
    const logo = box(motor, "right-paint/logo", "blue");
    expect((logo.max[0]! - logo.min[0]!) / (logo.max[1]! - logo.min[1]!)).toBeCloseTo(2, 0);
  });

  it("gives the double-deck cars upright lower windows, the end ones narrow", () => {
    const panes = coach.filter((n) => n.id.includes("right-side/windows-1/") && n.material === "glass").map((n) => n.max![0]! - n.min![0]!);
    expect(panes.length).toBe(10);
    expect(Math.min(...panes)).toBeLessThan(0.7);
    expect(box(coach, "right-side/windows-1/", "glass").max[1]!).toBeLessThan(2.1);
  });

  it("stays within its budget with no face lying on another", () => {
    for (const livery of ["yellowBlue", "yellowGrey"]) for (const unit of ["endCar", "middleCar"]) {
      const m = DESIGNS.get(ID)!.build({ unit, livery });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(toGlb(ID, m))).toEqual([]);
    }
  });
});
