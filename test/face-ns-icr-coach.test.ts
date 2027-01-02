// What makes the NS Intercityrijtuig (generator/nlIcrCoachBody.ts) recognisable, as measured on the photographs
// in assets/ns-icr-coach: the wide door and the roof intake at the reader's left end of both sides, the narrow
// door and the toilet window at the right one, the ribbed crown with its ventilators, what the rebuild changed.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS } from "../generator/generate";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { ICR_NUMBERS } from "../generator/nlIcrCoach";

const ID = "proc-vehicle-ns-icr-coach";
const UNITS = ["a", "b"] as const;
const LIVERIES = ["yellowGrey", "yellowBlue"] as const;
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const build = (unit: string, livery: string) => {
  const mesh = DESIGNS.get(ID)!.build({ unit, livery });
  const leaves = walk(mesh.sourceTree(ID, "NS ICR coach").root).filter((n) => n.min && n.max);
  const has = (re: RegExp, material?: string) => leaves.some((l) => re.test(l.id) && (!material || l.material === material));
  const bounds = (re: RegExp, material?: string) => {
    const own = leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
    expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
    const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
    const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
    return { min, max, size: max.map((v, k) => v - min[k]!) };
  };
  return { mesh, leaves, has, bounds };
};
const CAR = Object.fromEntries(UNITS.flatMap((u) => LIVERIES.map((l) => [`${u} ${l}`, build(u, l)]))) as Record<string, ReturnType<typeof build>>;
const CASES = UNITS.flatMap((u) => LIVERIES.map((l) => `${u} ${l}`));

describe("NS ICR coach", () => {
  it("has the wide door and the roof intake at the reader's left end of each side, the toilet window at the right", () => {
    const { bounds } = CAR["b yellowBlue"]!;
    for (const [side, s] of [["right", 1], ["left", -1]] as const) {
      const slats = bounds(new RegExp(`^${side}-fittings/roof-intake/`), "louvreSlat");
      const mid = (slats.min[0]! + slats.max[0]!) / 2;
      expect(s * mid).toBeCloseTo(2.36 - 13.2, 1);
      expect(slats.min[1]).toBeGreaterThan(3.43);
      expect(slats.size[0]).toBeGreaterThan(1.4);
      const toilet = bounds(new RegExp(`^body/${side}-side/window-11/frame`));
      expect(s * (toilet.min[0]! + toilet.max[0]!) / 2).toBeCloseTo(25.135 - 13.2, 1);
      // the doors count from the -X end
      const [first, last] = [1, 2].map((k) => bounds(new RegExp(`^body/${side}-side/door-${k}/outline`)).size[0]!);
      expect(s > 0 ? first : last).toBeCloseTo(1.45, 2);
      expect(s > 0 ? last : first).toBeCloseTo(1.05, 2);
    }
  });

  it("has ten equal windows in the middle of each side", () => {
    const { bounds } = CAR["a yellowGrey"]!;
    const row = Array.from({ length: 10 }, (_, k) => bounds(new RegExp(`^body/right-side/window-${k + 1}/frame`)));
    for (const w of row) expect(w.size[0]).toBeCloseTo(1.568, 2);
    expect(row[0]!.min[0]! + row[9]!.max[0]!).toBeCloseTo(0, 2);
  });

  it("carries ventilators and ribs on the crown, the folding steps under the doors", () => {
    const { bounds } = CAR["b yellowBlue"]!;
    expect(bounds(/^ventilators/).max[1]).toBeGreaterThan(4.1);
    const ribs = bounds(/^roof-ribs/);
    expect(ribs.size[2]).toBeGreaterThan(1.7);
    expect(ribs.size[2]).toBeLessThan(2.1);
    expect(bounds(/^right-fittings\/steps-1\//).min[1]).toBeCloseTo(0.55, 1);
  });

  it("marks the rebuilt coach and the delivered one apart, and first class from second", () => {
    for (const u of UNITS) {
      const [old, icrm] = [CAR[`${u} yellowGrey`]!, CAR[`${u} yellowBlue`]!];
      expect(old.has(/^body\/right-side\/window-5\/frame/, "frameBright")).toBe(true);
      expect(icrm.has(/^body\//, "frameBright")).toBe(false);
      expect(old.has(/^right-fittings\/logo/, "logoDark")).toBe(true);
      expect(icrm.has(/^right-fittings\/logo/, "blue")).toBe(true);
      expect(icrm.has(/^body\/right-side\/door-1\//, "white")).toBe(true);
      expect(old.has(/^body\/right-side\/door-1\//, "white")).toBe(false);
    }
    for (const l of LIVERIES) {
      expect(CAR[`a ${l}`]!.has(/first-class-lines/)).toBe(true);
      expect(CAR[`b ${l}`]!.has(/first-class-lines/)).toBe(false);
    }
  });

  it("carries a number of its own per class and livery, check digits right", () => {
    const all = LIVERIES.flatMap((l) => UNITS.map((u) => ICR_NUMBERS[l][u]));
    expect(new Set(all).size).toBe(4);
    for (const number of all) {
      const digits = [...number.replace(/\D/g, "")].map(Number);
      const sum = digits.slice(0, 11).reduce((s, d, i) => s + [...String(d * (i % 2 ? 1 : 2))].reduce((a, c) => a + Number(c), 0), 0);
      expect((10 - (sum % 10)) % 10, number).toBe(digits[11]);
    }
  });

  it.each(CASES)("%s: 16,000 triangles at most, tail lamps, no face on another", (key) => {
    const { mesh, leaves } = CAR[key]!;
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(leaves.filter((l) => /\/tail-lamps\/lamp-\d+\//.test(l.id) && l.material === "tailLens").length).toBeGreaterThanOrEqual(4);
    expect(findCoplanarOverlaps(mesh.toGlb(ID))).toEqual([]);
  });
});
