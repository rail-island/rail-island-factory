// What makes the Hamburg DT3 itself (docs/models/hha-dt3.md, assets/hha-dt3/SOURCES.md): the red front with square
// lamps on a raised box, a lit sign and windows round the corners, the ribbed sides, wheels behind deep bogie
// frames - and the DT3-E's white panel kept apart from it.
import { beforeAll, describe, expect, it } from "vitest";
import { DT3_END_LENGTH } from "../generator/hhaDt3.ts";
import { BUMPER, HALF_W, LAMPS, LAMPS_E, LEDGE, PANEL, REACH, SIGN } from "../generator/hhaDt3Face.ts";
import { RIBS, WHEEL_R } from "../generator/hhaDt3Car.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-hha-dt3";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the face's tip on a lone car. */
const TIP = DT3_END_LENGTH / 2 - REACH;

describe("HHA DT3", () => {
  let red: LeafNode[], rebuilt: LeafNode[];
  const car = (values: Record<string, string>) => leaves(DESIGNS.get(ID)!.build(values).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat?: string) => {
    const g = from.filter((n) => n.id.includes(part) && (!mat || n.material === mat) && n.min);
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { red = car({ unit: "endCar" }); rebuilt = car({ unit: "endCar", livery: "dt3e" }); });

  it("carries square lamps in pairs on a box standing off the red face", () => {
    const head = box("head-lamp", red, "lampHead"), tail = box("tail-lamp", red, "lampRed");
    expect(head.max[1]! - head.min[1]!).toBeCloseTo(LAMPS.size - 0.012, 2);
    expect(head.max[2]!).toBeLessThan(tail.max[2]! - 0.15);
    expect(box("lamp-box/box", red, "red").max[0]!).toBeGreaterThan(TIP + 0.05);
    expect(LEDGE.hw).toBeGreaterThan(LAMPS.tail + 0.15);
  });

  it("has a ribbed bumper under the box and a lit sign with the line over the screen", () => {
    const b = box("bumper", red, "bumperRib");
    expect(b.max[1]!).toBeLessThan(LEDGE.y[0]);
    expect(b.max[0]!).toBeCloseTo(TIP + BUMPER.proud, 2);
    const line = box("sign-text", red, "signRed");
    // the line's box at the viewer's left
    expect(line.min[2]!).toBeGreaterThan(0.2);
    expect(line.max[1]!).toBeLessThan(SIGN.y[1]);
    expect(box("sign-text", red, "ink").max[2]!).toBeLessThan(line.min[2]!);
  });

  it("ribs the lower side only", () => {
    const r = box("/ribs", red, "rib");
    expect(r.min[1]!).toBeCloseTo(RIBS.y0, 2);
    expect(r.max[1]!).toBeLessThan(1.9);
    expect(r.max[2]!).toBeGreaterThan(HALF_W + 0.005);
  });

  it("keeps the wheels behind deep bogie frames, inside the body", () => {
    const w = box("wheelset", red, "tyre"), f = box("frame", red, "bogie");
    expect(w.max[2]!).toBeLessThan(0.85);
    expect(w.max[1]!).toBeCloseTo(2 * WHEEL_R, 1);
    expect(f.max[2]!).toBeGreaterThan(w.max[2]! + 0.2);
    expect(f.max[2]!).toBeLessThan(HALF_W);
  });

  it("keeps the DT3-E's white panel and lamp housings apart from the red front", () => {
    // the panel widens toward the foot
    expect(PANEL[0]![1]).toBeGreaterThan(PANEL[PANEL.length - 1]![1] + 0.15);
    const lamps = box("lamps", rebuilt, "lampFrame");
    expect(lamps.max[2]!).toBeCloseTo(LAMPS_E.lat[1], 1);
    expect(rebuilt.some((n) => n.id.includes("lamp-box"))).toBe(false);
    expect(red.some((n) => n.id.includes("hood"))).toBe(false);
  });

  it("is as wide on the left as on the right, in the budget and without overlapping faces", () => {
    for (const livery of ["dt3", "dt3e"]) for (const [unit, cars] of [["endCar", 1], ["middleCar", 1], ["train", 3]] as const) {
      const m = DESIGNS.get(ID)!.build({ unit, livery });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * cars);
      expect(findCoplanarOverlaps(toGlb(ID, m)), `${livery} ${unit}`).toEqual([]);
    }
    const all = box("", red);
    expect(all.max[2]! + all.min[2]!).toBeCloseTo(0, 3);
  });
});
