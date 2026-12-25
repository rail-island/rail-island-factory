// What makes the Mumbai suburban EMU itself (docs/models/india-trains.md, assets/ir-mumbai-emu/SOURCES.md): white
// corners round the yellow, wide oval headlamps at the front's edges, a slatted guard tucked under the buffer beam,
// two windscreens with a wide pillar - and the Medha rake's own front, doors and paint kept apart from it.
import { beforeAll, describe, expect, it } from "vitest";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { MUMBAI_EMU } from "../generator/inMumbaiEmu.ts";
import { BUFFER, MEDHA_PANES, SECTION, STD_PANE } from "../generator/inMumbaiEmuFace.ts";
import { BOGIE, DOOR_W, END_DOORS, PITCH } from "../generator/inMumbaiEmuCar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-ir-mumbai-emu";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the front's tip on a lone end car. */
const TIP = MUMBAI_EMU.endLength / 2 - BUFFER.reach;

describe("Mumbai suburban EMU, the fronts", () => {
  let std: LeafNode[], alt: LeafNode[];
  const car = (values: Record<string, string>) => leaves(DESIGNS.get(ID)!.build(values).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat?: string) => {
    const g = from.filter((n) => n.id.includes(part) && (!mat || n.material === mat) && n.min);
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { std = car({ unit: "endCar" }); alt = car({ unit: "endCar", livery: "alt" }); });

  it("keeps the yellow inside broad white corners", () => {
    for (const from of [std, alt]) {
      const y = box("cab-face/skin", from, "yellow");
      expect(y.max[2]!).toBeLessThan(SECTION.W - 0.22);
      expect(y.max[2]!).toBeGreaterThan(1.3);
      expect(y.min[1]!).toBeGreaterThan(1.4);
      expect(box("cab-face/skin", from, "white").max[2]!).toBeGreaterThan(SECTION.W - 0.02);
    }
  });

  it("sets one wide oval headlamp near each edge", () => {
    for (const from of [std, alt]) for (const side of ["right", "left"]) {
      const l = box(`headlamp-${side}/bezel`, from);
      const [a, b] = [Math.min(Math.abs(l.min[2]!), Math.abs(l.max[2]!)), Math.max(Math.abs(l.min[2]!), Math.abs(l.max[2]!))];
      expect(a).toBeGreaterThan(0.75);
      expect(b).toBeGreaterThan(1.1);
      expect(b - a).toBeGreaterThan(1.2 * (l.max[1]! - l.min[1]!));
    }
  });

  it("leaves a wide pillar between two windscreens; the Medha front has a shallow pane over each", () => {
    expect(2 * STD_PANE.lat[0]).toBeGreaterThan(0.45);
    const panes = (from: LeafNode[]) => new Set(from.filter((n) => /cab-face\/skin\/pane-\d/.test(n.id)).map((n) => n.id.match(/pane-\d/)![0]));
    expect(panes(std).size).toBe(2);
    expect(panes(alt).size).toBe(4);
    expect(MEDHA_PANES.upper.y[1] - MEDHA_PANES.upper.y[0]).toBeLessThan(0.4 * (MEDHA_PANES.main.y[1] - MEDHA_PANES.main.y[0]));
    expect(box("pane", std).max[1]!).toBeCloseTo(STD_PANE.y[1], 1);
  });

  it("tucks the raked guard under the buffer beam, behind the buffers", () => {
    for (const from of [std, alt]) {
      const slats = box("cattle-guard/slats", from), plate = box("cattle-guard/plate", from), heads = box("buffer-right", from);
      // under the front, never ahead of its tip; the plate closes the gap up to the front's foot
      expect(slats.max[0]!).toBeLessThan(TIP);
      expect(slats.max[0]! - slats.min[0]!).toBeGreaterThan(0.12);
      expect(plate.max[1]!).toBeGreaterThan(0.86);
      expect(plate.min[1]!).toBeLessThan(slats.max[1]! + 0.06);
      expect(slats.min[1]!).toBeLessThan(0.32);
      expect(heads.max[0]!).toBeCloseTo(MUMBAI_EMU.endLength / 2, 3);
    }
  });

  it("spaces four doorways as photographed and stands the bogies under the car", () => {
    expect(END_DOORS).toHaveLength(4);
    expect(END_DOORS[3]! - END_DOORS[0]!).toBeCloseTo(3 * PITCH, 6);
    expect(DOOR_W).toBeCloseTo(1.24, 3);
    const w = box("wheelset", std);
    expect(w.min[1]!).toBeCloseTo(0, 3);
    expect(w.max[2]!).toBeLessThan(0.93);
    expect(w.max[1]!).toBeCloseTo(2 * BOGIE.wheelR, 1);
  });

  it("keeps the two builds' fittings apart", () => {
    expect(std.some((n) => n.id.includes("ventilation-unit"))).toBe(true);
    expect(alt.some((n) => n.id.includes("ventilation-unit"))).toBe(false);
    expect(alt.some((n) => n.material === "magentaDoor")).toBe(true);
    expect(std.some((n) => n.material.startsWith("magenta"))).toBe(false);
  });

  it("is as wide on the left as on the right, in the budget and without overlapping faces", () => {
    for (const livery of ["std", "alt"]) for (const [unit, cars] of [["endCar", 1], ["middleCar", 1], ["train", 3]] as const) {
      const m = DESIGNS.get(ID)!.build({ unit, livery, cars: "3" });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * cars);
      expect(findCoplanarOverlaps(toGlb(ID, m)), `${livery} ${unit}`).toEqual([]);
    }
    // nothing on the sides past the loading gauge: the handrails and the doorways' poles once stood 3.37 m wide
    for (const from of [std, alt]) { const all = box("", from); expect(all.max[2]! - all.min[2]!).toBeLessThanOrEqual(3.3); }
    for (const from of [std, alt]) for (const part of ["body/", "cab-face/skin", "headlamps", "cattle-guard", "front-gear", "running-gear"]) {
      const all = box(part, from);
      expect(all.max[2]! + all.min[2]!, part).toBeCloseTo(0, 3);
    }
  });
});
