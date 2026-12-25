// What makes the NS DE-I the "Blauwe Engel" (docs/models/netherlands-trains.md, assets/ns-de1/SOURCES.md):
// the same nose at both ends, round in plan under a domed roof, panes in white frames of their own, the red
// beak under the winged emblem, the skirt bulging out between open bogies.
import { beforeAll, describe, expect, it } from "vitest";
import { DE1 } from "../generator/nlDe1.ts";
import { CAB_DOOR, CROWN, crownAt, depthAt, FRAMES, GLASS, halfAt, JOIN, latAt, PANES, SHOULDER } from "../generator/nlDe1Face.ts";
import { BOGIE, SKIRT_END, SKIRT_SECTION, TIPS } from "../generator/nlDe1Car.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-ns-de1";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("NS DE-I Blauwe Engel", () => {
  let car: LeafNode[];
  const box = (part: RegExp, mat?: string) => {
    const g = car.filter((n) => part.test(n.id) && (!mat || n.material === mat) && n.min);
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { car = leaves(DESIGNS.get(ID)!.build().sourceTree("x", "x").root); });

  it("carries the same cab at both ends, each with its lamps, panes, beak and coupler", () => {
    for (const [mat, part] of [["cabGlass", "panes"], ["red", "beak"], ["lampHead", "headlamps"], ["lampTail", "top-lamps"], ["emblem", "emblem"]] as const) {
      const a = box(new RegExp(`^cab-face/.*${part}`), mat), b = box(new RegExp(`^rear-cab-face/.*${part}`), mat);
      expect(a.max[0]!, part).toBeCloseTo(-b.min[0]!, 3);
      expect(a.min[0]!, part).toBeCloseTo(-b.max[0]!, 3);
    }
    const c = box(/coupler/, "couplerRed");
    expect(c.max[0]!).toBeCloseTo(27.05 / 2, 3);
    expect(c.min[0]!).toBeCloseTo(-27.05 / 2, 3);
  });

  it("sweeps round in plan from the centre line to the cab door, with no flat front and no corner", () => {
    const y = 1.6;
    // every tenth of the width falls further back than the one before it
    let last = 0;
    for (let q = 0.1; q < 0.95; q += 0.1) {
      const step = depthAt(q * halfAt(y), y) - depthAt((q - 0.1) * halfAt(y), y);
      expect(step, `at ${q}`).toBeGreaterThan(last);
      last = step;
    }
    // the nose is still narrowing at the cab door
    expect(halfAt(y) - latAt(CAB_DOOR[0], y)).toBeGreaterThan(0.08);
  });

  it("domes the roof: over the red band it rises back over three metres", () => {
    expect(crownAt(0.345)).toBeLessThan(SHOULDER - 0.1);
    expect(crownAt(1)).toBeLessThan(CROWN - 0.1);
    expect(crownAt(JOIN)).toBeLessThan(CROWN - 0.01);
    expect(crownAt(3.4)).toBe(CROWN);
  });

  it("frames the panes apart: three in front behind one white frame, a slanted quarter pane, a narrower side window", () => {
    expect(GLASS).toHaveLength(7);
    expect(FRAMES).toHaveLength(5);
    // the quarter pane's front edge slants, the side window stands upright
    expect(PANES.quarter.front[1] - PANES.quarter.front[0]).toBeGreaterThan(0.12);
    expect(Math.abs(PANES.cab.front[1] - PANES.cab.front[0])).toBeLessThan(0.02);
    // blue shows between the quarter pane and the side window
    expect(PANES.cab.front[1] - PANES.quarter.back[1]).toBeGreaterThan(0.04);
    // rounded corners: more than the four of a plain quad
    for (const f of FRAMES) expect(f.outer.length).toBeGreaterThanOrEqual(12);
  });

  it("bulges the skirt out between the bogies, its upper edge curving down beside them", () => {
    const z = SKIRT_SECTION.map((p) => p[1]);
    const widest = z.indexOf(Math.max(...z));
    expect(widest).toBeGreaterThan(0);
    expect(z[0]!).toBeLessThan(z[widest]!);
    expect(z[z.length - 1]!).toBeLessThan(z[widest]! - 0.25);
    // the edge stands nearest the bogie half way up, further from it at its head and its foot
    const e = SKIRT_END.map((p) => p[1]);
    expect(e[e.length - 1]! - Math.min(...e)).toBeGreaterThan(0.25);
    expect(e[0]! - Math.min(...e)).toBeGreaterThan(0.25);
    expect(Math.min(...e)).toBeGreaterThan(BOGIE + 2);
    expect(DE1.bogieCentres).toBeCloseTo(18.35, 6);
    expect(TIPS).toBeCloseTo(26.35, 6);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const [name, m] of Object.entries(DE1.liveries.blue!.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    const d = DESIGNS.get(ID)!, m = d.build(), far = d.buildLod();
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
    expect(findCoplanarOverlaps(toGlb(ID, m))).toEqual([]);
    expect(findCoplanarOverlaps(toGlb(ID, far))).toEqual([]);
    expect(far.triangleCount()).toBeLessThanOrEqual(100);
  });
});
