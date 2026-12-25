// What makes the Prague Metro M1 recognisable (docs/models/prague-metro-m1.md, assets/prague-metro-m1/SOURCES.md): the
// cab door's black glazed field with its slanted foot, the red pillar, the wide dark doors glazed over their whole width,
// the flush lamps under the windscreen's corners, the winged M in red on the front and in white on the sides.
import { beforeAll, describe, expect, it } from "vitest";
import { CAB_DOOR, FACE_EMBLEM, JOIN, lampUnit, REACH, RISE, sideW, STRIPE } from "../generator/pragueMetroM1Nose.ts";
import { END_DOORS, LEAF, MID_DOORS, OPENING } from "../generator/pragueMetroM1Car.ts";
import { PRAGUE_M1 } from "../generator/pragueMetroM1.ts";
import { edgeAt } from "../generator/seriesCab.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { readTriangles } from "../generator/renderGlbThumb.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-prague-metro-m1";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the emblem's plane on a lone cab car. */
const TIP = PRAGUE_M1.endLength / 2 - REACH;

describe("Prague Metro M1", () => {
  let end: LeafNode[], mid: LeafNode[];
  const car = (unit: string) => leaves(DESIGNS.get(ID)!.build({ unit }).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat: string) => {
    const g = from.filter((n) => n.id.includes(part) && n.material === mat && n.min);
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = car("endCar"); mid = car("middleCar"); });

  it("glazes the cab door's upper half in one field reaching the joint, its foot rising to the rear", () => {
    const field = box("cab-door-frame", end, "band"), glass = box("cab-door-window", end, "cabGlass");
    // from the red pillar back to the body's black band
    expect(TIP - field.min[0]!).toBeCloseTo(JOIN, 2);
    expect(TIP - field.max[0]!).toBeLessThan(0.65);
    // most of the field is glass
    expect((glass.max[0]! - glass.min[0]!) / (field.max[0]! - field.min[0]!)).toBeGreaterThan(0.75);
    expect(glass.max[1]! - glass.min[1]!).toBeGreaterThan(1.2);
    expect(edgeAt(RISE, JOIN) - edgeAt(RISE, CAB_DOOR.front[0]![1])).toBeGreaterThan(0.15);
    expect(field.min[1]!).toBeLessThan(1.72);
  });

  it("stands a red pillar between the windscreen and the cab door", () => {
    const p = box("pillar", end, "red");
    expect(p.min[1]!).toBeLessThan(1.7);
    expect(p.max[1]!).toBeCloseTo(3.05, 1);
    expect(box("windscreen", end, "cabGlass").max[2]!).toBeGreaterThan(1.2);
  });

  it("hangs wide leaves outside the body, dark glass over their whole width", () => {
    expect(2 * LEAF.w).toBeGreaterThan(OPENING.w + 0.25);
    const g = box("glass", end.filter((n) => n.id.includes("door-1")), "doorGlass");
    expect(g.max[0]! - g.min[0]!).toBeGreaterThan(0.65);
    expect(g.max[1]! - g.min[1]!).toBeGreaterThan(1.05);
    for (const doors of [END_DOORS, MID_DOORS]) {
      expect(doors.length).toBe(4);
      for (let i = 1; i < 4; i++) expect(doors[i]! - doors[i - 1]!).toBeCloseTo(4.6, 2);
    }
  });

  it("sets the lamps flush under the windscreen's corners, the headlamp outboard of the red one", () => {
    const [head, tail] = [box("lamps", end, "lampHead"), box("lamps", end, "lampRed")];
    expect(head.max[2]!).toBeGreaterThan(tail.max[2]!);
    // the frame's inner side slants, the unit wider at its foot
    expect(lampUnit(0)[3]![0] - lampUnit(0)[0]![0]).toBeGreaterThan(0.03);
    const frame = end.filter((n) => /field-[25]/.test(n.id) && n.material === "cabMask" && n.max);
    expect(frame.length).toBeGreaterThan(0);
    // painted on the face: nothing of the unit stands ahead of the emblem
    const ahead = box("emblem", end, "red").max[0]!;
    for (const x of [head.max[0]!, ...frame.map((n) => n.max![0]!)]) expect(x).toBeLessThan(ahead);
    expect(head.max[1]!).toBeLessThan(1.48);
  });

  it("wears the winged M in red on the front and in white on both sides of the end car only", () => {
    const e = box("emblem", end, "red");
    expect(e.max[2]! - e.min[2]!).toBeCloseTo(2 * FACE_EMBLEM.hw, 2);
    expect(e.max[1]!).toBeLessThan(STRIPE[0]);
    for (const s of ["right", "left"]) {
      const w = box(`${s}-side-marks`, end, "white");
      // the emblem and the number over it, on the black panel ahead of the first door
      expect(w.max[1]! - w.min[1]!).toBeGreaterThan(0.3);
      expect(TIP - w.min[0]!).toBeLessThan(END_DOORS[0]! - LEAF.w);
      expect(TIP - w.max[0]!).toBeGreaterThan(JOIN);
    }
    expect(mid.some((n) => n.material === "white")).toBe(false);
    expect(mid.some((n) => n.material === "markGrey")).toBe(true);
  });

  it("is as wide on the left as on the right, in the budget and without overlapping faces", () => {
    for (const [unit, cars] of [["endCar", 1], ["middleCar", 1], ["train", 5]] as const) {
      const m = DESIGNS.get(ID)!.build({ unit, cars: String(cars) });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * cars);
      const glb = toGlb(ID, m), z = readTriangles(glb).flatMap((t) => t.p.map((p) => p[2]!));
      expect(findCoplanarOverlaps(glb), unit).toEqual([]);
      expect(z.reduce((a, b) => Math.max(a, b), 0) + z.reduce((a, b) => Math.min(a, b), 0)).toBeCloseTo(0, 3);
    }
    expect(2 * sideW(1)).toBeCloseTo(2.712, 3);
  });
});
