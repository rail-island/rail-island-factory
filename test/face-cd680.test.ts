// What makes the CD 680 Pendolino recognisable (docs/models/czech-emus.md, assets/cd-680/SOURCES.md):
// the broad rounded nose, the almond lamps in the yellow band, the tall cab side window before
// the yellow stripe, the yellow line kinking down over the doors, and the lower roof with its covers.
import { beforeAll, describe, expect, it } from "vitest";
import { cd680 } from "../generator/emu680.ts";
import { CD680_NUMBER, flankHalf680, noseDepth680 } from "../generator/cd680Face.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { tractionCheckDigit } from "../generator/emuParts.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const TIP = 27.7 / 2;

describe("CD 680", () => {
  let nodes: LeafNode[];
  const of = (re: RegExp, from = nodes) => from.filter((n) => re.test(n.id));
  const box = (re: RegExp, from = nodes) => {
    const g = of(re, from);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const size = (b: ReturnType<typeof box>, i: number) => b.max[i]! - b.min[i]!;
  const car = (unit: string) => leaves(cd680({ unit }).sourceTree("x", "x").root);
  beforeAll(() => { nodes = car("endCar"); });

  it("rounds the nose in plan and rakes it back over the screen", () => {
    // flat across the coupler cover, turned well back at the corners
    expect(noseDepth680(0.6, 1.1) - noseDepth680(0, 1.1)).toBeLessThan(0.1);
    expect(noseDepth680(1.2, 1.1) - noseDepth680(0, 1.1)).toBeGreaterThan(0.3);
    expect(noseDepth680(0, 2.9) - noseDepth680(0, 1.1)).toBeGreaterThan(1.7);
    for (let d = 0.5; d < 4; d += 0.25) expect(flankHalf680(d + 0.25, 1.4)).toBeGreaterThanOrEqual(flankHalf680(d, 1.4));
  });

  it("sets each lamp unit within the yellow band, a lit lamp outside and the red one inside", () => {
    const band = box(/^cab\/nose\/yellow-band/);
    for (const i of [1, 2]) {
      const unit = box(new RegExp(`^cab/lamps/lamp-${i}/`));
      expect(unit.min[1]).toBeGreaterThan(band.min[1]!);
      expect(unit.max[1]).toBeLessThan(band.max[1]!);
      const [head, tail] = ["head", "tail"].map((k) => box(new RegExp(`^cab/lamps/lamp-${i}/${k}/`)));
      expect(Math.abs(head!.min[2]! + head!.max[2]!)).toBeGreaterThan(Math.abs(tail!.min[2]! + tail!.max[2]!));
    }
    expect(size(box(/^cab\/nose\/lamp-rim-right/), 2)).toBeGreaterThan(0.45);
  });

  it("has a tall dark cab side window before a yellow stripe up to the roof", () => {
    const stripe = box(/^cab\/nose\/yellow-stripe/), field = box(/^cab\/nose\/side-field/), pane = box(/^cab\/side-windows\//);
    expect(size(field, 1)).toBeGreaterThan(0.8);
    expect(size(field, 0)).toBeGreaterThan(1.3);
    expect(size(pane, 1)).toBeGreaterThan(0.6);
    expect(stripe.max[1]).toBeGreaterThan(3.05);
    expect(pane.min[0]).toBeGreaterThan(stripe.min[0]!);
    expect(of(/^cab\/side-windows\//).every((n) => n.material === "cabGlass")).toBe(true);
  });

  it("stands a skirt back under the nose's lip and carries the photographed number", () => {
    const skirt = box(/^cab\/plough\/skirt/);
    expect(skirt.max[0]).toBeLessThan(TIP - 0.3);
    expect(skirt.min[1]).toBeLessThan(0.35);
    expect(CD680_NUMBER).toBe("681 004-8");
    expect(tractionCheckDigit("681004")).toBe(8);
    for (const [cls, digit] of [["683", 6], ["685", 4], ["686", 3]] as const) expect(tractionCheckDigit(`${cls}004`)).toBe(digit);
  });

  it("lines nine even windows a side along the dark band, the yellow line dropping over the door", () => {
    for (const s of ["right", "left"]) {
      const at = Array.from({ length: 9 }, (_, i) => box(new RegExp(`^body/${s}-side/windows/window-${i + 1}/`)));
      for (const w of at) { expect(w.min[1]).toBeGreaterThan(1.74); expect(w.max[1]).toBeLessThan(2.53); }
      const yellow = of(new RegExp(`^body/${s}-side/(lines|doors)/`)).filter((n) => n.material === "yellow");
      expect(Math.min(...yellow.map((n) => n.min![1]!))).toBeLessThan(1.2);
    }
  });

  it("hangs its bogies 19.0 m apart in every car, the space over them filled", () => {
    for (const unit of ["endCar", "car683", "car685", "car686"]) {
      const own = car(unit), mid = (i: number) => { const b = box(new RegExp(`^running-gear/bogie-${i}/wheelset`), own); return (b.min[0]! + b.max[0]!) / 2; };
      expect(Math.abs(mid(1) - mid(2))).toBeCloseTo(19, 2);
      const gear = box(/^running-gear\/bogie-1\/(frame|tilt-gear)/, own);
      expect(gear.max[1]).toBeGreaterThan(0.88);
      expect(gear.min[1]).toBeLessThan(0.3);
      expect(box(/^roof-equipment\/roof-cover-1/, own).max[1]).toBeCloseTo(3.84, 2);
    }
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const unit of ["endCar", "car683", "car685", "car686"]) {
      const m = cd680({ unit });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
    }
  });
});
