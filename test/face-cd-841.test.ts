// What makes the CD 840 / 841 RegioSpider (Stadler RS1) recognisable (docs/models/cd-841.md,
// assets/cd-841/SOURCES.md): the face raked far back over a rounded nose, the windscreen wider at its head,
// the skirt round the flush front panel, the light blue front, the fairings growing out of the roof.
import { beforeAll, describe, expect, it } from "vitest";
import { CD841, cd841, cd841Lod } from "../generator/cd841.ts";
import { BODY, MASK, skin } from "../generator/rs1Nose.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const LIVERIES = ["cd841", "cd840", "hzl"] as const;
/** The coupling plane. */
const FRONT = 12.75;

describe("CD 840 / 841 RegioSpider", () => {
  const cars = new Map<string, LeafNode[]>();
  const box = (livery: string, re: RegExp, mat?: string) => {
    const g = cars.get(livery)!.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
    expect(g.length, `${livery} ${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { for (const livery of LIVERIES) cars.set(livery, leaves(cd841({ livery }).sourceTree("x", "x").root)); });

  it("leans the windscreen back over a nose that bulges below it", () => {
    // on the centre line: hardly any lean from the lamps to the glass's foot, 0.65 m over the glass
    expect(Math.abs(skin(0, 1.8)[0] - skin(0, 1.4)[0])).toBeLessThan(0.03);
    expect(skin(0, 3.3)[0] - skin(0, 1.8)[0]).toBeGreaterThan(0.6);
    // the skirt stands foremost, and each part over the glass's foot leans further back than the one below
    expect(skin(0, 0.75)[0]).toBeLessThan(skin(0, 1.4)[0]);
    let last = 0;
    for (let y = 1.8; y < 3.5; y += 0.3) { const step = skin(0, y + 0.3)[0] - skin(0, y)[0]; expect(step, `at ${y}`).toBeGreaterThan(last - 0.03); last = step; }
    // the corner rounds over a metre along the side
    expect(skin(11, 1.4)[0] - skin(4, 1.4)[0]).toBeGreaterThan(0.9);
  });

  it("widens the windscreen toward its head", () => {
    const at = (y: number) => Math.max(...MASK.filter((p) => Math.abs(p[1] - y) < 0.04).map((p) => p[0]));
    expect(at(3.3) - at(1.82)).toBeGreaterThan(0.1);
  });

  it("keeps the front light blue between the dark blue corners", () => {
    // no dark blue within the recess's width; it stays beside it and along the side
    for (const livery of ["cd841", "cd840"]) {
      expect(box(livery, /^cab-face\/nose\/skin\/dkBlue/i).min[1]).toBeCloseTo(1.19, 2);
      expect(box(livery, /^cab-face\/nose\/skin\/blue/i).min[1]).toBeCloseTo(1.371, 2);
    }
  });

  it("wraps the skirt round the front panel, flush with it", () => {
    for (const livery of ["cd841", "cd840"]) {
      const panel = box(livery, /^cab-face\/nose\/skin\/panelGrey/i), white = box(livery, /^cab-face\/nose\/skin\/white/i);
      expect(Math.abs(panel.max[0]! - white.max[0]!)).toBeLessThan(0.09);
      expect(white.min[1]).toBeLessThan(0.3);
      expect(box(livery, /^cab-face\/nose\/skin\/yellow/i).max[1]).toBeCloseTo(0.33, 2);
    }
    expect(box("hzl", /^cab-face\/nose\/skin\/red/i).min[1]).toBeLessThan(0.3);
  });

  it("stands the flat buffers 0.65 m wide on the coupling plane", () => {
    const b = box("cd841", /^cab-face\/nose\/buffers/, "bufferPlate");
    expect(b.max[0]).toBeCloseTo(FRONT, 3);
    expect(b.max[2]! - 0.875).toBeCloseTo(0.327, 2);
  });

  it("grows the roof fairings out of the roof", () => {
    const f = box("cd841", /^roof\/fairings\/cooler/, "fairing");
    // its foot lies in the roof's surface, not on a wall of its own
    expect(f.max[2]).toBeCloseTo(1.16, 2);
    expect(f.max[1]! - BODY.C).toBeLessThan(0.18);
    expect(cars.get("cd841")!.some((n) => /grille/.test(n.material) && n.min![1]! > 3.5)).toBe(false);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(CD841.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$|^screen$|^display$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget in every livery", () => {
    for (const livery of LIVERIES) {
      const m = cd841({ livery }), far = cd841Lod({ livery });
      expect(m.exteriorTriangleCount(), livery).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(m.toGlb("test")), livery).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far")), livery).toEqual([]);
      expect(far.triangleCount(), livery).toBeLessThanOrEqual(100);
    }
  });
});
