// What makes the SBB Roter Pfeil recognisable (docs/models/switzerland-trains.md, assets/sbb-roter-pfeil/SOURCES.md):
// the low bonnet with a blunt, full-width front under its dome, the round lamps standing out of it and looking
// ahead, the buffers' thick red housings, the skirt low over the wheels, the vee of four panes under the roof's
// brow with two lamps on it, the aluminium doors and the diamond pantograph over the rear cab.
import { beforeAll, describe, expect, it } from "vitest";
import { sbbRoterPfeil } from "../generator/roterPfeil.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** The model's x of the bonnet's tip: 21.5 m over the bonnets. */
const TIP = 21.5 / 2;
const CAB = "^cab-face/fittings/";

describe("SBB Roter Pfeil", () => {
  let car: LeafNode[];
  /** Every corner of the front cab's skin, [metres behind the tip, y, z, material]. */
  let skin: Array<readonly [number, number, number, string]>;
  const of = (re: RegExp, mat?: string) => car.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, mat?: string) => {
    const g = of(re, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = sbbRoterPfeil();
    car = leaves(m.sourceTree("x", "x").root);
    skin = [];
    for (const [mat, g] of (m as unknown as { groups: Map<string, { pos: number[] }> }).groups)
      if (mat === "red" || mat === "skirtP" || mat === "roofS") for (let i = 0; i < g.pos.length; i += 3) skin.push([TIP - g.pos[i]!, g.pos[i + 1]!, g.pos[i + 2]!, mat]);
  });
  /** How wide the red body stands within `d` of the tip, between two heights, the buffers' housings left out. */
  const widthAt = (d: number, y0: number, y1: number) => Math.max(...skin.filter((p) => p[3] === "red" && p[0] >= 0 && p[0] <= d && p[1] >= y0 && p[1] <= y1).map((p) => Math.abs(p[2])));

  it("has a blunt bonnet: a tall front, over half the car's width in its first 0.3 m, full width in 1.5 m", () => {
    expect(widthAt(0.33, 0.66, 0.74)).toBeGreaterThan(0.75);
    expect(widthAt(1.45, 1.5, 1.63)).toBeGreaterThan(1.25);
    // the dome stands 1.9 m high within 0.65 m of the tip and 2.1 m under the panes
    expect(Math.max(...skin.filter((p) => p[3] === "red" && p[0] >= 0 && p[0] < 0.65 && Math.abs(p[2]) < 0.3).map((p) => p[1]))).toBeGreaterThan(1.85);
    expect(Math.max(...skin.filter((p) => p[3] === "red" && p[0] > 1.5 && p[0] < 1.98 && Math.abs(p[2]) < 0.4).map((p) => p[1]))).toBeGreaterThan(2.08);
  });

  it("carries its skirt low across the front and over the wheels", () => {
    const low = skin.filter((p) => p[3] === "skirtP" && p[0] >= 0 && p[0] < 4);
    expect(Math.min(...low.map((p) => p[0]))).toBeLessThan(0.02);
    const edge = box(new RegExp(`${CAB}skin`), "skirtP");
    expect(edge.min[1]).toBeCloseTo(0.385, 3);
    expect(edge.max[1]).toBeCloseTo(0.66, 3);
  });

  it("sets round lamps out of the bonnet over the buffers, looking ahead", () => {
    for (const [side, s] of [["right", 1], ["left", -1]] as const) {
      const lens = box(new RegExp(`${CAB}${side}/head-lamp`), "lampHead"), house = box(new RegExp(`${CAB}${side}/head-lamp`), "red");
      expect(s * (lens.min[2]! + lens.max[2]!) / 2).toBeCloseTo(0.8, 2);
      // a disc across the car, not one lying on the side
      expect(lens.max[0]! - lens.min[0]!).toBeLessThan(0.04);
      expect(lens.max[2]! - lens.min[2]!).toBeGreaterThan(0.18);
      // 0.1 m and more ahead of the red face behind it (0.5 m behind the tip there)
      expect(TIP - lens.max[0]!).toBeLessThan(0.36);
      expect(house.max[0]! - house.min[0]!).toBeGreaterThan(0.4);
      expect(lens.min[1]).toBeGreaterThan(box(new RegExp(`${CAB}${side}/buffer`), "bufferDark").max[1]! - 0.05);
    }
  });

  it("fairs the buffers into thick red housings with dark heads 0.45 m ahead of the tip", () => {
    for (const side of ["right", "left"]) {
      const house = box(new RegExp(`${CAB}${side}/buffer/housing`), "red"), head = box(new RegExp(`${CAB}${side}/buffer/head`), "bufferDark");
      expect(head.max[0]).toBeCloseTo(TIP + 0.45, 3);
      expect(head.max[1]! - head.min[1]!).toBeGreaterThan(0.42);
      expect(house.max[1]! - house.min[1]!).toBeGreaterThan(0.4);
      // next to nothing bare between the housing and the head
      expect(head.min[0]! - house.max[0]!).toBeLessThan(0.06);
    }
  });

  it("looks out through a vee of four raked panes, the wide ones' sills falling to the side, and one side window", () => {
    for (const side of ["right", "left"]) {
      const inner = box(new RegExp(`${CAB}${side}/inner-windscreen`), "cabGlass"), wide = box(new RegExp(`${CAB}${side}/wide-windscreen`), "cabGlass"), flank = box(new RegExp(`${CAB}${side}/cab-side-window`), "cabGlass");
      expect(inner.max[0]! - wide.max[0]!).toBeGreaterThan(0.1);
      expect(wide.max[0]! - wide.min[0]!).toBeGreaterThan(0.7);
      expect(inner.min[1]! - wide.min[1]!).toBeGreaterThan(0.1);
      expect(flank.max[0]! - flank.min[0]!).toBeGreaterThan(0.8);
    }
  });

  it("hangs the roof's brow out over the panes, dark underneath", () => {
    const under = box(new RegExp(`${CAB}brow-underside`), "eaveShade"), wall = box(new RegExp(`${CAB}right/inner-windscreen`));
    // ahead of the panes' upper edge, which the rake sets back behind 2.1 m from the tip
    expect(TIP - under.max[0]!).toBeCloseTo(2.1, 2);
    const top = skin.filter((p) => p[3] === "red" && p[1] > 2.83 && p[1] < 2.85 && p[0] > 1.9 && p[0] < 4);
    expect(Math.min(...top.map((p) => p[0])) - (TIP - under.max[0]!)).toBeGreaterThan(0.05);
    expect(under.min[1]).toBeGreaterThan(wall.max[1]! + 0.05);
    // and along the car, past the side
    expect(Math.max(...skin.filter((p) => p[3] === "roofS" && p[0] > 4 && p[0] < 17).map((p) => Math.abs(p[2])))).toBeGreaterThan(1.455 + 0.025);
  });

  it("stacks a white lamp over a hooded red one on the brow", () => {
    const white = box(new RegExp(`${CAB}top-lamps/top-head-lamp`), "lampHead"), red = box(new RegExp(`${CAB}top-lamps/top-tail-lamp`), "lampTail"), hood = box(new RegExp(`${CAB}top-lamps/hood`));
    expect(white.min[1]).toBeGreaterThan(red.max[1]!);
    expect(hood.max[0]).toBeGreaterThan(red.max[0]! + 0.05);
    expect(white.max[2]! + white.min[2]!).toBeCloseTo(0, 2);
  });

  it("is alike at both ends but for the diamond pantograph over the rear cab", () => {
    const rear = (id: string) => box(new RegExp(`^rear-${CAB.slice(1)}${id}`)), front = (id: string) => box(new RegExp(`${CAB}${id}`));
    for (const id of ["skin", "right/buffer", "top-lamps"]) expect(rear(id).min[0]).toBeCloseTo(-front(id).max[0]!, 3);
    const p = box(/^pantograph/);
    expect((p.min[0]! + p.max[0]!) / 2).toBeCloseTo(4.2 - TIP, 1);
    expect(findCoplanarOverlaps(sbbRoterPfeil().toGlb("x", "x"))).toEqual([]);
  });
});
