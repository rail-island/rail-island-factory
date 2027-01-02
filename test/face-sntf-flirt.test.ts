// What makes the SNTF FLIRT its own train (docs/models/sntf-flirt.md, assets/sntf-flirt/SOURCES.md): the
// black panel with the white number, the stripe from the lamp over the cab window and down to the windows'
// heads, single framed windows, white doors - on SBB's body.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import type { ParamValues } from "../generator/design.ts";
import { SNTF_FLIRT, SNTF_UNITS, sntfFlirt, sntfFlirtLod, UNITS } from "../generator/sntfFlirt.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "cab-face/fittings/nose";
const car = (v: ParamValues): LeafNode[] => leaves(sntfFlirt(v).sourceTree("x", "x").root);
function box(re: RegExp, from: LeafNode[], mat: string): { min: number[]; max: number[] } {
  const g = from.filter((n) => re.test(n.id) && n.material === mat);
  expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
}

describe("SNTF FLIRT", () => {
  it("is offered as the four-car train it is, in its two liveries", () => {
    const d = SNTF_UNITS[0]!;
    expect(d.id).toBe("proc-vehicle-sntf-flirt");
    expect(d.params!.map((p) => p.name)).toEqual(["unit", "livery"]);
    expect(sntfFlirt({ unit: "train" }).rig!.sections).toHaveLength(4);
    expect(d.game!.maxspeed).toBe(120);
  });

  for (const livery of Object.keys(UNITS)) {
    it(`paints the ${livery} train's cab`, () => {
      const end = car({ unit: "endCar", livery });
      // the stripe climbs from the lamp to the roof's slope and meets the coach's at the joint
      const s = box(new RegExp(`^${NOSE}/pillar`), end, "stripe");
      expect(s.min[1]).toBeLessThan(2.3);
      expect(s.max[1]).toBeGreaterThan(3.5);
      expect(s.max[1]).toBeLessThan(3.7);
      // the number on the black panel under the windscreen
      const n = box(new RegExp(`^${NOSE}/front-number`), end, "signWhite");
      expect(n.max[1]! - n.min[1]!).toBeGreaterThan(0.15);
      expect(n.max[2]! + n.min[2]!).toBeCloseTo(0, 1);
      expect(box(new RegExp(`^${NOSE}/skin`), end, "base").max[1]).toBeCloseTo(1.38, 2);
      // nothing of SBB's is left
      expect(end.filter((l) => ["red", "grey", "yellow", "roofDark", "displayLit"].includes(l.material ?? "") && !/front-gear|coupler|roof-equipment/.test(l.id)).map((l) => `${l.id} ${l.material}`)).toEqual([]);
      expect(end.some((l) => l.material === "logoBlue")).toBe(UNITS[livery]!.logo);
    });
  }

  it("has two white double doors a side on every car", () => {
    for (const unit of ["endCar", "middleCar"]) expect(car({ unit }).filter((n) => /^body\/right-side\/doors\//.test(n.id) && n.material === "doorWhite")).toHaveLength(4);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(SNTF_FLIRT.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const livery of Object.keys(UNITS)) for (const unit of ["endCar", "middleCar", "train"]) {
      const m = sntfFlirt({ unit, livery }), far = sntfFlirtLod({ unit, livery }), n = unit === "train" ? 4 : 1;
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
