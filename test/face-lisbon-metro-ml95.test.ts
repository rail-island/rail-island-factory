// What makes the Lisbon Metro ML95 recognisable (docs/models/lisbon-metro-ml95.md, assets/lisbon-metro-ml95/SOURCES.md):
// one windscreen over nearly the whole width down to just above the lamps, the black ribbed bumpers wrapping the
// corners, flush louvres, the cab door's tall window between two grab rails, and the three cars' own numbers.
import { beforeAll, describe, expect, it } from "vitest";
import { ML95, ML95_W } from "../generator/lisbonMetroMl95.ts";
import { CAB_DOOR } from "../generator/lisbonMetroMl95Car.ts";
import { BUMPER, faceD, JOIN, LAMP, PANE, REACH, sideW } from "../generator/lisbonMetroMl95Nose.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { readTriangles } from "../generator/renderGlbThumb.ts";
import { bogieCovers, offGap } from "./bogieGap";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-lisbon-metro-ml95";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the bumper's front on a lone motor car. */
const TIP = ML95.endLength / 2 - REACH;

describe("Lisbon Metro ML95", () => {
  let motor: LeafNode[], trailer: LeafNode[];
  const car = (values: Record<string, string>) => leaves(DESIGNS.get(ID)!.build(values).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat: string) => {
    const g = from.filter((n) => n.id.includes(part) && n.material === mat && n.min);
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { motor = car({ unit: "endCar" }); trailer = car({ unit: "middleCar" }); });

  it("has one upright windscreen over nine tenths of the width, down to just above the lamps", () => {
    const glass = box("windscreen", motor, "screenGlass"), lamp = box("lamps", motor, "chrome");
    expect((glass.max[2]! - glass.min[2]!) / (2 * ML95_W)).toBeGreaterThan(0.88);
    expect(glass.min[1]!).toBeCloseTo(1.585, 2);
    expect(glass.max[1]!).toBeCloseTo(3.28, 2);
    expect(glass.min[1]! - lamp.max[1]!).toBeLessThan(0.15);
    // its foot sags in the middle, its face stands within 5 cm of a plane
    expect(PANE.corner - PANE.low).toBeGreaterThan(0.05);
    expect(faceD(PANE.foot) - faceD(0)).toBeLessThan(0.05);
  });

  it("carries the white lamp outboard and the red one inboard, the destination behind the glass's head", () => {
    expect(box("lamps", motor, "lampHead").max[2]!).toBeGreaterThan(box("lamps", motor, "lampRed").max[2]! + 0.1);
    expect(LAMP.y).toBeLessThan(1.45);
    const sign = box("destination", motor, "display");
    expect(sign.min[1]!).toBeGreaterThan(2.9);
    expect(sign.max[2]! - sign.min[2]!).toBeGreaterThan(1);
  });

  it("wraps three black bumper ledges round the lower corners, over a red chin open for the coupler", () => {
    const b = box("bumper", motor, "bumper");
    expect(BUMPER.ledges).toHaveLength(3);
    expect(b.max[2]!).toBeGreaterThan(1.2);
    expect(b.max[1]! - b.min[1]!).toBeLessThan(0.2);
    expect(TIP - b.max[0]!).toBeCloseTo(0, 2);
    const chin = box("panel", motor, "red");
    expect(chin.min[1]!).toBeCloseTo(0.755, 3);
    expect(box("coupler", motor, "couplerPale").max[0]!).toBeCloseTo(ML95.endLength / 2, 2);
  });

  it("lays the louvres flush into the side under the roof's edge", () => {
    for (const from of [motor, trailer]) {
      const slot = box("louvres", from, "slot");
      expect(slot.max[2]!).toBeLessThan(sideW(slot.min[1]!) + 0.01);
      expect(slot.min[1]!).toBeGreaterThan(2.95);
    }
    // two openings ahead of the cover plate by the red moulding
    expect(TIP - box("louvres", motor, "slot").max[0]!).toBeLessThan(JOIN + 0.05);
  });

  it("gives the cab door a tall narrow rounded window reaching below its middle, and two grab rails", () => {
    const glass = box("cab-door", motor, "cabGlass"), [y0, y1] = CAB_DOOR.y;
    expect((glass.max[1]! - glass.min[1]!) / (glass.max[0]! - glass.min[0]!)).toBeGreaterThan(3.5);
    expect(glass.min[1]!).toBeLessThan((y0 + y1) / 2);
    const rail = box("cab-door", motor, "rail");
    expect(TIP - rail.max[0]!).toBeLessThan(CAB_DOOR.d[0]);
    expect(TIP - rail.min[0]!).toBeGreaterThan(CAB_DOOR.d[1]);
    expect(rail.min[1]!).toBeLessThan(1.25);
    expect(rail.max[1]!).toBeGreaterThan(1.9);
  });

  it("has ribs below the windows only, an emblem under each big window and a walled inner end", () => {
    for (const from of [motor, trailer]) {
      const rib = box("ribs", from, "rib");
      expect(rib.max[1]!).toBeLessThan(ML95.windows[0]![0]);
      const tile = box("emblems", from, "logo");
      expect(tile.max[1]! - tile.min[1]!).toBeCloseTo(0.36, 2);
      expect(from.some((n) => n.id.includes("end-wall") && n.material === "glass")).toBe(true);
    }
  });

  it("is as wide on the left as on the right, in the budget and without overlapping faces", () => {
    for (const [unit, cars] of [["endCar", 1], ["middleCar", 1], ["train", 3]] as const) {
      const m = DESIGNS.get(ID)!.build({ unit });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * cars);
      const glb = toGlb(ID, m), z = readTriangles(glb).flatMap((t) => t.p.map((p) => p[2]!));
      expect(findCoplanarOverlaps(glb), unit).toEqual([]);
      expect(z.reduce((a, b) => Math.max(a, b), 0) + z.reduce((a, b) => Math.min(a, b), 0)).toBeCloseTo(0, 3);
    }
  });

  it("leaves its bogies clear of the cases and the cab ladder", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const m = DESIGNS.get(ID)!.build({ unit });
      expect(bogieCovers(toGlb(ID, m), m.rig?.supports ?? []).filter(offGap), unit).toEqual([]);
    }
  });
});
