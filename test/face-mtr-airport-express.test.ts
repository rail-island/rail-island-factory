// What tells the MTR Airport Express, measured on its photographs (docs/models/mtr-airport-express.md).
import { describe, expect, it } from "vitest";
import { AEL_NUMBERS, aelTrain, mtrAirportExpress } from "../generator/mtrAirportExpress";
import { layoutOf } from "../generator/mtrAirportExpressBody";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const build = (params?: Record<string, string>): LeafNode[] => leaves(mtrAirportExpress(params).sourceTree("m", "Airport Express").root);
/** The box round everything drawn under a scope. */
function box(all: LeafNode[], scope: string): { min: number[]; max: number[] } {
  const ns = all.filter((n) => n.id.startsWith(`${scope}/`) && n.min !== undefined);
  expect(ns.length, scope).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...ns.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...ns.map((n) => n.max![i]!))) };
}
const SKIN = "cab-end/face/skin";
/** The cab's tip: 24.6 m over the coupling planes, 0.12 m of it ahead of the tip. */
const TIP = 24.6 / 2 - 0.12;

describe("the luggage car, the default end car", () => {
  const all = build();
  it("has five wide door pairs a side and no window behind the cab", () => {
    expect(layoutOf("kCar").panes).toEqual([]);
    for (const s of ["right-side", "left-side"]) {
      expect(box(all, `body/${s}/doors/door-5`)).toBeDefined();
      expect(all.some((n) => n.id.startsWith(`body/${s}/`) && n.material === "pane")).toBe(false);
    }
    const door = box(all, "body/right-side/doors/door-2/seams");
    expect(door.max[0]! - door.min[0]!).toBeCloseTo(1.64, 2);
  });
  it("starts its stripe with a fan of white rays over the teal, behind the first door", () => {
    const rays = box(all, "body/right-side/fan/rays"), teal = box(all, "body/right-side/fan/teal");
    expect(rays.max[0]).toBeCloseTo(TIP - 5.39, 1);
    expect(rays.min[0]).toBeGreaterThan(TIP - 8.12);
    expect(teal.min[1]).toBeLessThan(0.76);
    // the triangle ahead of the gap and four rays
    const white = all.filter((n) => n.id.startsWith("body/right-side/fan/rays/"));
    expect(new Set(white.map((n) => n.material))).toEqual(new Set(["white"]));
    expect(white.length).toBeGreaterThanOrEqual(5);
  });
});

describe("the cab bonnet", () => {
  const all = build();
  it("carries a dark mask up to the dome, the centre pane taller than the side panes", () => {
    const mask = box(all, `${SKIN}/mask`), centre = box(all, `${SKIN}/centre-pane`), sides = box(all, `${SKIN}/side-pane`);
    expect(mask.max[1]).toBeGreaterThan(3.3);
    expect(mask.max[2]).toBeGreaterThan(1.35);
    expect(centre.min[1]).toBeLessThan(sides.min[1]! - 0.2);
    expect(centre.max[2]).toBeCloseTo(0.51, 2);
    expect(sides.max[2]).toBeGreaterThan(1.3);
  });
  it("has wide lamp units at the red band's ends, head lamp inboard and tail lamp outboard", () => {
    const glass = box(all, `${SKIN}/lamp-glass`), head = box(all, `${SKIN}/head-lamp`), tail = box(all, `${SKIN}/tail-lamp`), band = box(all, `${SKIN}/band`);
    expect(glass.max[2]).toBeCloseTo(1.3, 1);
    expect(head.max[2]).toBeLessThan(1.05);
    expect(tail.max[2]).toBeGreaterThan(1.2);
    expect(band.max[1]).toBeCloseTo(1.68, 2);
    expect(band.max[2]).toBeGreaterThan(1.35);
  });
  it("has the big slanted side window close behind the mask, and the cab door under it", () => {
    const w = box(all, `${SKIN}/side-window-frame`);
    expect(w.max[0]).toBeGreaterThan(TIP - 1.1);
    expect(w.max[0]! - w.min[0]!).toBeGreaterThan(1.2);
    expect(w.max[1]! - w.min[1]!).toBeGreaterThan(1.4);
  });
});

describe("the train", () => {
  it("leads with K401 and trails with the E car, whose windows sit in a dark band", () => {
    expect(aelTrain(8).map((x) => x.car)).toEqual(["kCar", ...Array<string>(6).fill("middleCar"), "eCar"]);
    expect([AEL_NUMBERS.kCar, AEL_NUMBERS.eCar]).toEqual(["K401", "E101"]);
    expect(layoutOf("eCar").panes).toHaveLength(10);
    expect(layoutOf("eCar").doors).toHaveLength(2);
    const all = build({ unit: "train", cars: "2" });
    const roofs = new Set(all.filter((n) => n.id.includes("/pantograph/")).map((n) => n.id.match(/car-\d/)?.[0]));
    expect(roofs).toEqual(new Set(["car-1", "car-2"]));
  });
});
